"""End-to-end smoke test with mocked Claude responses.
Setup: pip install playwright && playwright install chromium
Run:   python build.py && python tests/e2e_mock.py
"""
import asyncio, json
from pathlib import Path
from playwright.async_api import async_playwright

APP = (Path(__file__).parent.parent / "dist" / "index.html").resolve().as_uri()

def reply(body):
    system, msgs = body["system"], body["messages"]
    turns = len([m for m in msgs if m["role"] == "user"])
    if "teaching engine" in system:
        if turns <= 3:
            ph = {"phase": "teach", "part": turns, "parts": 3, "status": "new", "note": ""}
            text = f"Part {turns}. Some teaching.\n\nQuestions, or on to the next part?"
        elif turns <= 5:
            ph = {"phase": "quiz", "part": 3, "parts": 3, "status": "shaky", "note": "gap"}
            text = "Quiz question?"
        else:
            ph = {"phase": "done", "part": 3, "parts": 3, "status": "solid", "note": ""}
            text = "Wrap-up."
        text += "\n<progress>" + json.dumps(ph) + "</progress>"
    elif "write katas" in system:
        text = '{"question":"Why does the resolver still say NXDOMAIN?"}'
    elif "evaluate katas" in system:
        text = '{"status":"solid","feedback":"Right idea.","note":""}'
    else:  # sparring
        if msgs[-1]["content"].startswith("MITIGATION:"):
            text = json.dumps({"output": "", "ran": "", "say": "Errors drop to 0%.", "hypotheses": [], "ended": True,
                               "debrief": {"result": "win", "summary": "Found it.", "strong": ["a"], "missed": ["b"], "shaky": ["2-2-1"], "lesson": "Lower TTLs."}})
        else:
            text = json.dumps({"output": "payments-db.internal A 10.0.4.17", "ran": "dig payments-db.internal", "say": "",
                               "hypotheses": [{"text": "Stale DNS", "state": "open"}], "ended": False, "debrief": None})
    return {"content": [{"type": "text", "text": text}]}

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={"width": 390, "height": 844})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))

        async def handle(route):
            await route.fulfill(status=200, content_type="application/json",
                                body=json.dumps(reply(json.loads(route.request.post_data))))
        await page.route("https://api.anthropic.com/**", handle)
        await page.add_init_script("localStorage.setItem('sre-dojo-api-key', 'test')")

        await page.goto(APP)
        await page.click("#hive >> text=Networking")
        await page.click("#dom-body [data-lesson='2-1-0']")
        await page.wait_for_timeout(300)
        await page.click("[data-chip='Next part']"); await page.wait_for_timeout(300)
        await page.click("[data-chip='Next part']"); await page.wait_for_timeout(300)
        await page.click("[data-chip='Quiz me']"); await page.wait_for_timeout(300)
        for answer in ["six", "yes"]:
            await page.fill("#les-input", answer); await page.press("#les-input", "Enter"); await page.wait_for_timeout(300)
        assert await page.inner_text("#les-status") == "Solid"
        await page.click("#p-lesson [data-close]"); await page.click("#p-domain [data-close]")

        await page.click("nav >> text=Sparring")
        await page.click("[data-spar='failover-dns']")
        await page.fill("#spar-input", "check DNS from a pod"); await page.click("#spar-send"); await page.wait_for_timeout(300)
        await page.fill("#spar-input", "flush node-local-dns and roll payments-api"); await page.click("#spar-mit"); await page.wait_for_timeout(300)
        assert "Match won" in await page.inner_text("#spar-chat")

        assert not errors, errors
        print("OK")
        await browser.close()

asyncio.run(main())
