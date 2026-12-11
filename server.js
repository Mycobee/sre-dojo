import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, normalize, extname } from "node:path";
import { pathToFileURL } from "node:url";

const DIST = join(import.meta.dirname, "dist");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 40;
const MAX_BODY = 1_000_000;

// ponytail: per-instance memory; move to Valkey/Redis if you scale past one instance.
const hits = new Map();
export function allow(ip, now = Date.now()) {
  const h = hits.get(ip);
  if (!h || now - h.start > WINDOW_MS) {
    hits.set(ip, { start: now, n: 1 });
    return true;
  }
  return ++h.n <= MAX_PER_WINDOW;
}
setInterval(() => {
  for (const [ip, h] of hits) if (Date.now() - h.start > WINDOW_MS) hits.delete(ip);
}, WINDOW_MS).unref();

const send = (res, status, text) => res.writeHead(status, { "content-type": "text/plain" }).end(text);
// App Platform's load balancer passes the real client address in this header.
const clientIp = (req) => req.headers["do-connecting-ip"] || req.socket.remoteAddress;

async function proxy(req, res) {
  if (!allow(clientIp(req))) return send(res, 429, "Too many requests. Try again in a few minutes.");
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > MAX_BODY) return send(res, 413, "Request too large");
  }
  let system, messages;
  try {
    ({ system, messages } = JSON.parse(body));
  } catch {
    return send(res, 400, "Bad JSON");
  }
  if (typeof system !== "string" || !Array.isArray(messages)) return send(res, 400, "Expected system and messages");
  // Model and max_tokens are fixed here so callers can't pick a pricier config.
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 2000, system, messages }),
  });
  res.writeHead(r.status, { "content-type": "application/json" }).end(await r.text());
}

async function serveStatic(pathname, res) {
  const file = normalize(join(DIST, pathname));
  if (!file.startsWith(DIST)) return send(res, 403, "Forbidden");
  try {
    const data = await readFile(file);
    const cache = pathname.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache";
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream", "cache-control": cache }).end(data);
  } catch {
    res.writeHead(200, { "content-type": TYPES[".html"], "cache-control": "no-cache" }).end(await readFile(join(DIST, "index.html")));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("ANTHROPIC_API_KEY is not set");
    process.exit(1);
  }
  const port = process.env.PORT || 8080;
  createServer(async (req, res) => {
    try {
      const { pathname } = new URL(req.url, "http://localhost");
      if (pathname === "/api/messages" && req.method === "POST") return await proxy(req, res);
      if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "Method not allowed");
      await serveStatic(decodeURIComponent(pathname), res);
    } catch (e) {
      console.error(e);
      if (!res.headersSent) send(res, 500, "Server error");
    }
  }).listen(port, () => console.log(`SRE Dojo on http://localhost:${port}`));
}
