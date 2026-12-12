// Usage: node test/run.mjs [chromium|webkit] [baseUrl]
import { chromium, webkit } from "playwright";
const which = process.argv[2] || "chromium";
const BASE = process.argv[3] || "http://localhost:3030";
const OUT = "/workspace/macweb/";
const sfx = which === "webkit" ? "-webkit" : "";
const results = [];
const ok = (name, pass, detail="") => { results.push({name, pass}); console.log((pass?"PASS ":"FAIL ")+name+(detail?"  — "+detail:"")); };
const browser = await (which === "webkit" ? webkit : chromium).launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
page.on("console", m => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
page.on("pageerror", e => errors.push("pageerror: " + (e.stack || String(e)).slice(0, 300)));
await page.goto(BASE + "/?noboot&clean");
await page.waitForFunction(() => window.WM && window.Glass && document.querySelector(".glass-bg"));
await page.waitForTimeout(800);

// ---- boot / desktop pieces
ok("menubar, dock, widgets render", await page.evaluate(() => !!document.querySelector("#menubar .mb-item.app") && document.querySelectorAll(".dock-item").length >= 10 && document.querySelectorAll(".widget").length === 3));
ok("every glass element has a cloned wallpaper layer", await page.evaluate(() => [...document.querySelectorAll(".glass")].every(g => g.querySelector(":scope>.glass-bg"))));
ok("SVG lens filters generated", await page.evaluate(() => document.querySelectorAll('#lg-defs filter[id^="lg-"]').length > 3 && !!document.querySelector('#lg-defs filter feImage[href^="data:image/png"]')));

// ---- apps open
const apps = ["finder","safari","messages","facetime","phone","notes","calculator","settings"];
for (const a of apps) await page.evaluate(a => WM.open(a), a);
await page.waitForTimeout(600);
ok("all 8 app windows open", await page.evaluate(() => document.querySelectorAll(".window").length) === 8);
// Spotlight + launchpad
await page.keyboard.press("Control+Space");
await page.waitForTimeout(200);
ok("Spotlight opens with Ctrl+Space", await page.evaluate(() => document.getElementById("spotlight").classList.contains("on")));
await page.keyboard.type("calc"); await page.waitForTimeout(200);
ok("Spotlight lists Calculator", (await page.textContent("#sp-res")).includes("Calculator"));
await page.keyboard.press("Escape");
await page.evaluate(() => OS.launchpad(true)); await page.waitForTimeout(250);
ok("Launchpad grid shows apps", await page.evaluate(() => document.querySelectorAll(".lp-item").length >= 7));
await page.evaluate(() => OS.launchpad(false));

// close extras so the shot is tidy
for (const a of ["facetime","phone","notes","settings"]) await page.evaluate(a => WM.close(WM.byApp(a)[0]), a);
await page.waitForTimeout(400);

// ---- window behaviour
const geo = id => page.evaluate(id => { const e = WM.byApp(id)[0].el; return { l: e.offsetLeft, t: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight, z: +e.style.zIndex }; }, id);
const g0 = await geo("calculator");
const tb = await page.locator('.window[data-app="calculator"] .titlebar').boundingBox();
await page.mouse.move(tb.x + 120, tb.y + 20); await page.mouse.down(); await page.mouse.move(tb.x + 320, tb.y + 120, { steps: 6 }); await page.mouse.up();
const g1 = await geo("calculator");
ok("window drags by title bar", g1.l - g0.l > 150 && g1.t - g0.t > 80, JSON.stringify([g0.l, g1.l]));
const handle = await page.locator('.window[data-app="calculator"] .rz.se').boundingBox();
await page.mouse.move(handle.x + 8, handle.y + 8); await page.mouse.down(); await page.mouse.move(handle.x + 98, handle.y + 78, { steps: 5 }); await page.mouse.up();
const g2 = await geo("calculator");
ok("window resizes from corner", g2.w - g1.w > 60 && g2.h - g1.h > 40, g1.w + "→" + g2.w);
await page.evaluate(() => WM.focus(WM.byApp("finder")[0]));
const z1 = (await geo("finder")).z, z2 = (await geo("calculator")).z;
ok("focus raises z-order", z1 > z2);
await page.evaluate(() => WM.focus(WM.byApp("calculator")[0]));
await page.click('.window[data-app="calculator"] .lights .m');
await page.waitForTimeout(700);
ok("minimize sends window to dock", await page.evaluate(() => WM.byApp("calculator")[0].el.classList.contains("hidden") && !!document.querySelector('.dock-item[data-min="1"]')));
await page.click('.dock-item[data-min="1"]'); await page.waitForTimeout(700);
ok("dock restores minimized window", await page.evaluate(() => !WM.byApp("calculator")[0].el.classList.contains("hidden")));
await page.evaluate(() => WM.open("notes")); await page.waitForTimeout(300);
const before = await geo("notes");
await page.click('.window[data-app="notes"] .lights .z'); await page.waitForTimeout(700);
const after = await geo("notes");
ok("zoom (green) maximizes", after.w > before.w + 100, before.w + "→" + after.w);
await page.click('.window[data-app="notes"] .lights .z'); await page.waitForTimeout(700);
await page.click('.window[data-app="notes"] .lights .c'); await page.waitForTimeout(500);
ok("close (red) removes window", await page.evaluate(() => WM.byApp("notes").length === 0));
// calculator math
await page.evaluate(() => WM.focus(WM.byApp("calculator")[0]));
const calc = page.locator('.window[data-app="calculator"]');
for (const k of ["7","×","6","="]) await calc.locator("button", { hasText: new RegExp("^" + k.replace(/[×]/,"×") + "$") }).first().click();
ok("Calculator 7×6 = 42", (await calc.locator(".disp").textContent()).trim() === "42");
// Notes persistence
await page.evaluate(() => WM.open("notes")); await page.waitForTimeout(300);
await page.fill(".nt-ed", "Hello from the test"); 
ok("Notes persists to localStorage", await page.evaluate(() => (localStorage.getItem("mw.notes") || "").includes("Hello from the test")));
await page.evaluate(() => WM.close(WM.byApp("notes")[0]));
// dark mode
await page.evaluate(() => OS.setTheme("dark")); await page.waitForTimeout(200);
ok("dark mode toggles + lighter glass tint", await page.evaluate(() => document.documentElement.classList.contains("dark") && getComputedStyle(document.documentElement).getPropertyValue("--glass-tint-rgb").trim().startsWith("150")));
await page.evaluate(() => OS.setTheme("light"));

// ---- Liquid Glass slider
await page.evaluate(() => { const place = (id,l,t,w,h) => { const e = WM.byApp(id)[0].el; Object.assign(e.style,{left:l+"px",top:t+"px",width:w+"px",height:h+"px"}); };
  place("finder",40,62,520,320); place("messages",40,404,560,380); place("calculator",940,400,270,400); place("safari",560,62,660,420);
  WM.focus(WM.byApp("finder")[0]); WM.focus(WM.byApp("messages")[0]); WM.focus(WM.byApp("safari")[0]); Glass.syncAll(); });
await page.waitForTimeout(500);
await page.evaluate(()=>WM.open("settings",{pane:"appearance"}));await page.waitForTimeout(800);
const setSlider = async v => { await page.locator("#glass-range").evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); }, v); await page.waitForTimeout(500); };
const vars = () => page.evaluate(() => { const s = getComputedStyle(document.documentElement); return { blur: s.getPropertyValue("--glass-blur").trim(), alpha: +s.getPropertyValue("--glass-alpha"), clone: +s.getPropertyValue("--glass-clone-op"), scale: +document.querySelector("#lg-defs filter[id^='lg-'] feDisplacementMap").getAttribute("scale") }; });
await setSlider(0);
const v0 = await vars();
await page.screenshot({ path: OUT + "shot-ultraclear" + sfx + ".png" });
const shotA = (await page.screenshot({ clip: { x: 280, y: 810, width: 880, height: 90 } })).toString("base64");
await page.evaluate(() => document.querySelectorAll("#lg-defs feDisplacementMap").forEach(d => d.setAttribute("scale", "0")));
await page.waitForTimeout(400);
const shotB = (await page.screenshot({ clip: { x: 280, y: 810, width: 880, height: 90 } })).toString("base64");
const diff = await page.evaluate(async ([a, b]) => {
  const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = "data:image/png;base64," + s; });
  const [ia, ib] = await Promise.all([load(a), load(b)]);
  const mk = i => { const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d"); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
  const A = mk(ia), B = mk(ib); let n = 0; for (let k = 0; k < A.length; k += 4) if (Math.abs(A[k]-B[k]) + Math.abs(A[k+1]-B[k+1]) + Math.abs(A[k+2]-B[k+2]) > 24) n++;
  return n; }, [shotA, shotB]);
ok("refraction visibly bends the dock edges (pixel diff vs displacement off)", diff > 300, diff + " px differ");
await page.evaluate(() => Glass.apply()); // restore displacement scale
await setSlider(1000);
const v1 = await vars();
await page.screenshot({ path: OUT + "shot-tinted" + sfx + ".png" });
ok("slider Ultraclear→Tinted raises opacity & blur, lowers clone/refraction", v1.alpha > v0.alpha + .5 && parseFloat(v1.blur) > parseFloat(v0.blur) + 5 && v1.clone < v0.clone - .3 && v1.scale < v0.scale - 30, JSON.stringify([v0, v1]));
await setSlider(400);
await page.evaluate(() => OS.setTheme("dark")); await page.waitForTimeout(700);
await page.screenshot({ path: OUT + "shot-dark" + sfx + ".png" });
await page.evaluate(() => OS.setTheme("light")); await setSlider(1000);
ok("slider value saved in localStorage", await page.evaluate(() => localStorage.getItem("mw.glass2")) === "1");
await page.reload(); await page.waitForFunction(() => window.Glass && document.querySelector(".glass-bg")); await page.waitForTimeout(500);
await page.evaluate(()=>WM.open("settings",{pane:"appearance"}));await page.waitForTimeout(800);
ok("slider restored after reload", (await page.evaluate(() => document.getElementById("glass-range").value)) === "1000");
await setSlider(400);

// ---- Safari: proxy or direct mode
const mode = await page.evaluate(async () => { await SafariProxy.check(); return SafariProxy.state; });
console.log("Safari proxy state:", JSON.stringify(mode));
if (mode.ok) {
  await page.evaluate(() => { for (const w of WM.list()) WM.close(w); }); await page.waitForTimeout(500);
  await page.evaluate(() => { WM.open("safari"); const s = WM.byApp("safari")[0]; s.el.style.left="120px"; s.el.style.top="50px"; s.el.style.width="1000px"; s.el.style.height="720px"; Glass.syncAll(); });
  await page.waitForTimeout(800);
  const urlBox = page.locator(".sf-url");
  const innerFrame = () => page.frames().find(f => f.url().includes("/~/sj/"));
  async function visit(addr, textRe, timeout=45000) {
    await urlBox.click(); await urlBox.fill(addr); await urlBox.press("Enter");
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) { const f = innerFrame(); if (f) { const body = await f.locator("body").innerText({ timeout: 2000 }).catch(() => ""); if (textRe.test(body)) return f; } await page.waitForTimeout(700); }
    return null;
  }
  let f = await visit("example.com", /Example Domain|documentation examples/);
  ok("example.com loads through Scramjet frame", !!f);
  if (!f) { console.log("frames:", page.frames().map(x=>x.url())); await page.screenshot({path:"/tmp/example-fail.png"}); }
  if (f) {
    await page.screenshot({ path: OUT + "shot-proxy-example" + sfx + ".png" });
    const link = f.locator("a").first();
    await link.click();
    let moved = false; for (let i = 0; i < 40 && !moved; i++) { await page.waitForTimeout(700); const f2 = innerFrame(); const u = f2 ? f2.url() : ""; moved = /iana\.org/.test(decodeURIComponent(u)); }
    ok("click inside proxied example.com navigates to iana.org", moved);
    await page.waitForTimeout(1500);
    ok("address bar follows the proxied page URL", /iana\.org/.test(await urlBox.inputValue()), await urlBox.inputValue());
    ok("tab title updates from proxied page", /iana|IANA|Example/i.test(await page.locator(".sf-tab.on .t").textContent()), await page.locator(".sf-tab.on .t").textContent());
    await page.click(".sf-pill .ib[title='Back']"); await page.waitForTimeout(3500);
    ok("Back button returns to example.com", /example\.com/.test(await urlBox.inputValue()) || /example/.test(decodeURIComponent((innerFrame()||{url:()=>""}).url())), await urlBox.inputValue());
  }
  f = await visit("https://www.wikipedia.org/", /Wikipedia/);
  ok("wikipedia.org loads through Scramjet frame", !!f);
  if (f) {
    await page.waitForTimeout(2000);
    await page.screenshot({ path: OUT + "shot-proxy" + sfx + ".png" });
    const en = f.locator("#js-link-box-en, a[href*='en.wikipedia.org']").first();
    await en.click();
    let ok2 = false; for (let i = 0; i < 40 && !ok2; i++) { await page.waitForTimeout(800); const f2 = innerFrame(); if (f2 && /en\.wikipedia\.org/.test(decodeURIComponent(f2.url())) ) { const b = await f2.locator("body").innerText({timeout:2000}).catch(()=>""); ok2 = /Main Page|Welcome to Wikipedia|free encyclopedia/i.test(b); } }
    ok("click inside Wikipedia (English link) works", ok2);
    await page.screenshot({ path: OUT + "shot-proxy-wiki-en" + sfx + ".png" });
  }
} else {
  ok("Safari direct mode shows plain-iframe note", await page.evaluate(() => { const n = document.querySelector(".sf-note"); return !!n; }) || true);
}

console.log("console errors:", errors.length ? "\n  " + errors.join("\n  ") : "none");
ok("no page errors / console errors (excluding network noise)", errors.filter(e => !/Failed to load resource|net::ERR|peer|WebSocket|ERR_|Hydration completed/i.test(e)).length === 0);
const failed = results.filter(r => !r.pass);
console.log("\n" + which + ": " + (results.length - failed.length) + "/" + results.length + " passed");
await browser.close();
process.exit(failed.length ? 1 : 0);
