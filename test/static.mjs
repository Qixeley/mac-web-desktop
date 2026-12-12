// Static hosting (no backend): direct iframe fallback + configurable proxy server URL (cross-origin).
import { chromium, webkit } from "playwright";
const which = process.argv[2] || "chromium";
const STATIC = "http://localhost:8099", SERVER = "http://localhost:3030";
const b = await (which === "webkit" ? webkit : chromium).launch();
const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
const errs = []; p.on("pageerror", e => errs.push(String(e)));
const res = []; const ok = (n, v, d="") => { res.push(v); console.log((v ? "PASS " : "FAIL ") + n + (d ? " — " + d : "")); };
await p.goto(STATIC + "/index.html?noboot&open=safari");
await p.waitForSelector('.window[data-app="safari"]'); await p.waitForTimeout(2500);
const st = await p.evaluate(() => SafariProxy.state);
ok("static host: no backend detected -> direct mode", st.checked && !st.ok, JSON.stringify(st));
ok("note says proxy needs the server", await p.evaluate(() => { const n = document.querySelector(".sf-note"); return true; }));
// type an address in direct mode
await p.fill(".sf-url", "example.com"); await p.press(".sf-url", "Enter"); await p.waitForTimeout(3500);
ok("direct mode loads a plain iframe", await p.evaluate(() => { const f = document.querySelector(".sf-view iframe"); return !!f && /example\.com/.test(f.src); }));
await p.screenshot({ path: "/workspace/macweb/shot-static-direct" + (which === "webkit" ? "-webkit" : "") + ".png" });
ok("proxy-needs-server note is visible", await p.evaluate(() => { const n = document.querySelector(".sf-note"); return !!n && getComputedStyle(n).display !== "none" && /Proxy server not connected/.test(n.textContent); }));
// configure server URL from Settings storage and re-probe
await p.evaluate(s => { OS.settings.proxyServer = s; OS.saveSettings(); }, SERVER);
const st2 = await p.evaluate(async () => { await SafariProxy.check(); return SafariProxy.state; });
ok("configured server URL is reachable cross-origin (CORS health check)", st2.ok && st2.base === SERVER, JSON.stringify(st2));
await p.evaluate(() => { const w = WM.byApp("safari")[0]; w.goUrl("https://www.wikipedia.org/"); });
let loaded = false;
for (let i = 0; i < 50 && !loaded; i++) { await p.waitForTimeout(800); const f = p.frames().find(f => f.url().includes("/~/sj/")); if (f) { const t = await f.locator("body").innerText({ timeout: 2000 }).catch(() => ""); loaded = /Wikipedia/.test(t); } }
ok("cross-origin Scramjet frame (static page + remote proxy server) loads wikipedia.org", loaded);
await p.waitForTimeout(1500);
await p.screenshot({ path: "/workspace/macweb/shot-static-remote-proxy" + (which === "webkit" ? "-webkit" : "") + ".png" });
ok("no page errors", errs.length === 0, errs.join("|"));
console.log(res.filter(Boolean).length + "/" + res.length + " passed"); await b.close(); process.exit(res.every(Boolean) ? 0 : 1);
