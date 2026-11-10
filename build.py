"""Build dist/index.html by injecting curriculum.md into src/template.html."""
import json, re
from pathlib import Path

ROOT = Path(__file__).parent
TIER_HEADINGS = ["**Intro**", "**Intermediate**", "**Advanced**"]

def parse_curriculum(path):
    domains, current, tier = [], None, None
    for line in path.read_text().splitlines():
        heading = re.match(r"## (\d+)\. (.+)", line)
        if heading:
            current = {"name": heading.group(2), "tiers": [[], [], []]}
            domains.append(current)
            tier = None
        elif line.strip() in TIER_HEADINGS:
            tier = TIER_HEADINGS.index(line.strip())
        elif line.startswith("- ") and current is not None and tier is not None:
            current["tiers"][tier].append(line[2:])
    return domains

def main():
    domains = parse_curriculum(ROOT / "curriculum.md")
    html = (ROOT / "src" / "template.html").read_text().replace("__DATA__", json.dumps(domains))
    out = ROOT / "dist" / "index.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(html)
    print(f"Built {out} with {len(domains)} domains")

if __name__ == "__main__":
    main()
