// Mac Web Desktop – static site + Scramjet web proxy backend.
// Follows the official Scramjet "create-proxy-app" template:
//   @mercuryworkshop/proxy-bootstrap serves the service worker, the Scramjet bundle,
//   the controller, the libcurl transport client, and the Wisp websocket (wisp-js/server).
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { WebSocketServer } from "ws";
import { bootstrap } from "@mercuryworkshop/proxy-bootstrap";
import { server as wisp } from "@mercuryworkshop/wisp-js/server";

const root = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3030;

// Wisp (the websocket tunnel the browser uses to reach the internet) refuses private/loopback targets by default so
// visitors cannot reach your LAN. Some sandboxes/VPNs resolve every public host to a private range (198.18.x.x);
// set WISP_ALLOW_PRIVATE=1 there. Leave it unset on a normal public server.
if (process.env.WISP_ALLOW_PRIVATE === "1") wisp.options.allow_private_ips = true;
// Local development/testing only: also let the proxy reach 127.0.0.1/localhost (e.g. to proxy a site on another local port).
if (process.env.WISP_ALLOW_LOOPBACK === "1") wisp.options.allow_loopback_ips = true;

// Downloads/unpacks the pinned Scramjet + controller + utils + transport packages (needs internet on first start).
const { routeRequest, routeUpgrade } = await bootstrap({ transport: "libcurl" });

const app = express();
app.disable("x-powered-by");

// CORS so a statically hosted copy of the desktop (e.g. raw.githack.com) can probe/embed this server.
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// Proxy runtime files (sw.js, /scram/*, /controller/*, /clients/*, /bootstrap-init.js).
app.use((req, res, next) => {
  if (routeRequest(req, res)) return;
  next();
});


// ---- JSON helpers (CORS-free proxy for a few public metadata APIs; allowlisted) ----
const JSON_ALLOW = [/^https:\/\/itunes\.apple\.com\/(search|lookup)\?/, /^https:\/\/rss\.marketingtools\.apple\.com\/api\/v2\//, /^https:\/\/open\.spotify\.com\/oembed\?/, /^https:\/\/gutendex\.com\/books\/\?[\w=&%.,+-]*$/];
app.get("/api/proxy-json", async (req, res) => {
  const u = String(req.query.u || "");
  if (!JSON_ALLOW.some((r) => r.test(u))) return res.status(400).json({ error: "url not allowed" });
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(u, { headers: { accept: "application/json" }, redirect: "follow", signal: AbortSignal.timeout(/gutendex\.com/.test(u) ? 30000 : 8000) });
      if (r.status >= 500 && attempt < 2) continue;
      return res.status(r.status).type("application/json").send(await r.text());
    } catch (e) { lastErr = e; }
  }
  res.status(502).json({ error: String((lastErr && lastErr.message) || lastErr) });
});


// ---- Real-app data proxies (Podcasts feeds, Books text, Stocks charts). No keys are used or stored. ----
import dnsP from "node:dns/promises";
import netM from "node:net";
const isPrivateIp = (ip) => {
  if (netM.isIPv6(ip)) { const l = ip.toLowerCase(); return l === "::1" || l === "::" || l.startsWith("fc") || l.startsWith("fd") || l.startsWith("fe80") || (l.startsWith("::ffff:") && isPrivateIp(l.slice(7))); }
  const p = ip.split(".").map(Number); if (p.length !== 4) return true;
  return p[0] === 10 || p[0] === 127 || p[0] === 0 || (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168) || (p[0] === 100 && p[1] >= 64 && p[1] <= 127);
};
async function safeGet(u, { maxBytes = 6e6, hosts = null, accept = "*/*", timeout = 12000 } = {}) {
  let url = new URL(u);
  for (let hop = 0; hop < 5; hop++) {
    if (!/^https?:$/.test(url.protocol)) throw Object.assign(new Error("protocol not allowed"), { status: 400 });
    if (hosts && !hosts.some((h) => url.hostname === h || url.hostname.endsWith("." + h))) throw Object.assign(new Error("host not allowed"), { status: 400 });
    const addrs = netM.isIP(url.hostname) ? [{ address: url.hostname }] : await dnsP.lookup(url.hostname, { all: true });
    if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) throw Object.assign(new Error("address not allowed"), { status: 400 });
    const r = await fetch(url, { redirect: "manual", headers: { accept, "user-agent": "Mozilla/5.0 (macweb)" }, signal: AbortSignal.timeout(timeout) });
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) { url = new URL(r.headers.get("location"), url); continue; }
    const buf = new Uint8Array(await r.arrayBuffer());
    if (buf.length > maxBytes) throw Object.assign(new Error("too large"), { status: 413 });
    return { status: r.status, type: r.headers.get("content-type") || "text/plain", buf };
  }
  throw Object.assign(new Error("too many redirects"), { status: 502 });
}
const proxyGet = (route, opts, build) => app.get(route, async (req, res) => {
  try { const u = build(req); if (!u) return res.status(400).json({ error: "bad request" });
    const r = await safeGet(u, typeof opts === "function" ? opts(req) : opts);
    res.status(r.status).setHeader("cache-control", "public, max-age=60"); res.type(r.type).send(Buffer.from(r.buf));
  } catch (e) { res.status(e.status || 502).json({ error: String(e.message || e) }); }
});
proxyGet("/api/feed", { maxBytes: 8e6, accept: "application/rss+xml, application/xml, text/xml, */*" }, (req) => String(req.query.u || ""));
proxyGet("/api/book-text", { maxBytes: 12e6, hosts: ["gutenberg.org"], accept: "text/plain, */*" }, (req) => String(req.query.u || ""));
proxyGet("/api/stocks/chart", { maxBytes: 2e6, hosts: ["finance.yahoo.com"], accept: "application/json" }, (req) => {
  const s = String(req.query.symbol || ""), r = String(req.query.range || "1d"), i = String(req.query.interval || "5m");
  if (!/^[A-Za-z0-9.^=\-]{1,15}$/.test(s) || !/^(1d|5d|1mo|3mo|6mo|1y|5y)$/.test(r) || !/^(1m|2m|5m|15m|30m|60m|1h|1d|1wk)$/.test(i)) return "";
  return "https://query1.finance.yahoo.com/v8/finance/chart/" + encodeURIComponent(s) + "?range=" + r + "&interval=" + i;
});
proxyGet("/api/stocks/search", { maxBytes: 1e6, hosts: ["finance.yahoo.com"], accept: "application/json" }, (req) => {
  const q = String(req.query.q || "").slice(0, 40); return q ? "https://query1.finance.yahoo.com/v1/finance/search?quotesCount=6&newsCount=0&q=" + encodeURIComponent(q) : "";
});

// ---- Gemini (server key). The key is read from the GEMINI_API_KEY environment variable ONLY; never commit it. ----
function sameOrigin(req) {
  const o = req.headers.origin;
  if (!o) return true;
  try { return new URL(o).host === req.headers.host; } catch { return false; }
}
app.get("/api/gemini/status", (req, res) => res.json({ hasKey: !!process.env.GEMINI_API_KEY }));
app.post("/api/gemini", express.json({ limit: "1mb" }), async (req, res) => {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: { message: "GEMINI_API_KEY is not set on the server" } });
  if (!sameOrigin(req)) return res.status(403).json({ error: { message: "cross-origin use of the server key is not allowed" } });
  const { model, ...payload } = req.body || {};
  if (!/^[a-z0-9][a-z0-9.\-]{2,60}$/.test(String(model || ""))) return res.status(400).json({ error: { message: "bad model" } });
  try {
    const up = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":streamGenerateContent?alt=sse", {
      method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(payload),
    });
    res.status(up.status).setHeader("content-type", up.headers.get("content-type") || "text/event-stream");
    res.setHeader("cache-control", "no-store");
    const ac = new AbortController();
    req.on("close", () => ac.abort());
    for await (const chunk of up.body) res.write(chunk);
    res.end();
  } catch (e) { if (!res.headersSent) res.status(502).json({ error: { message: String(e.message || e) } }); else res.end(); }
});

// Optional default Google OAuth Web Client ID (set GOOGLE_CLIENT_ID in the environment; never commit it). A client ID is public by design, but it is configured, not hardcoded.
app.get("/api/config", (req, res) => { res.setHeader("cache-control", "no-store"); res.json({ googleClientId: process.env.GOOGLE_CLIENT_ID || "" }); });
app.get("/api/health", (req, res) => res.json({ ok: true, name: "mac-web-desktop", proxy: "scramjet", transport: "libcurl" }));

// Only expose the website itself, never server internals.
app.get("/", (req, res) => res.sendFile(path.join(root, "index.html")));
app.get("/index.html", (req, res) => res.sendFile(path.join(root, "index.html")));
app.get("/proxy-frame.html", (req, res) => res.sendFile(path.join(root, "proxy-frame.html")));
// Unity WebGL builds ship *.gz / *.br files: send them with the right Content-Encoding and the inner file's Content-Type
app.use("/games", (req, res, next) => {
  const m = /\.(js|wasm|data|framework\.js|symbols\.json)\.(gz|br)$/.exec(req.path);
  if (m) {
    res.setHeader("Content-Encoding", m[2] === "br" ? "br" : "gzip");
    res.type(m[1] === "wasm" ? "application/wasm" : /js$/.test(m[1]) ? "application/javascript" : m[1] === "data" ? "application/octet-stream" : "application/json");
  }
  next();
});
for (const dir of ["css", "js", "assets", "games"]) app.use("/" + dir, express.static(path.join(root, dir)));

const server = http.createServer(app);
// ---- iPhone Mirroring / RemotePlay signaling (same JSON protocol as github.com/Qixeley/remoteplay-web server/server.js) ----
// WebSocket at /rp (also /ws): {type:"pair",code,role} -> {type:"paired",code,peers}; max 2 peers per 6-digit room; peer-joined / peer-left;
// offer / answer / ice (and pending / denied) are relayed verbatim to the other peer. No data is stored.
const rpRooms = new Map();
const rpWss = new WebSocketServer({ noServer: true, maxPayload: 256 * 1024 });
const rpSend = (ws, o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
function rpLeave(ws) {
  const set = ws.code && rpRooms.get(ws.code); if (!set) return;
  set.delete(ws); for (const o of set) rpSend(o, { type: "peer-left" });
  if (!set.size) rpRooms.delete(ws.code); ws.code = null;
}
rpWss.on("connection", (ws) => {
  ws.alive = true; ws.on("pong", () => (ws.alive = true));
  ws.on("message", (raw) => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.type === "pair") {
      const code = String(m.code || "");
      if (!/^\d{6}$/.test(code)) return rpSend(ws, { type: "error", error: "bad-code" });
      rpLeave(ws);
      let set = rpRooms.get(code); if (!set) rpRooms.set(code, (set = new Set()));
      if (set.size >= 2) return rpSend(ws, { type: "error", error: "room-full" });
      ws.code = code; ws.role = m.role || "unknown";
      for (const o of set) rpSend(o, { type: "peer-joined", role: ws.role });
      set.add(ws);
      rpSend(ws, { type: "paired", code, peers: set.size - 1 });
      if (set.size === 2) rpSend(ws, { type: "peer-joined" });
      return;
    }
    if (["offer", "answer", "ice", "pending", "denied", "bye"].includes(m.type) && ws.code) for (const o of rpRooms.get(ws.code) || []) if (o !== ws) rpSend(o, m);
  });
  ws.on("close", () => rpLeave(ws));
});
setInterval(() => rpWss.clients.forEach((w) => { if (!w.alive) return w.terminate(); w.alive = false; w.ping(); }), 30000).unref();
app.get("/rp/health", (req, res) => res.json({ ok: true, rooms: rpRooms.size }));

server.on("upgrade", (req, socket, head) => {
  const p = (req.url || "").split("?")[0];
  if (p === "/rp" || p === "/ws") return rpWss.handleUpgrade(req, socket, head, (ws) => rpWss.emit("connection", ws, req));
  if (!routeUpgrade(req, socket, head)) socket.destroy();
});
server.listen(PORT, "0.0.0.0", () => console.log("Mac Web Desktop + Scramjet proxy listening on 0.0.0.0:" + PORT));
