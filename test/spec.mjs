// Spec self-check. Usage: node test/spec.mjs [chromium|webkit] [baseUrl]
import { chromium, webkit } from "playwright";
const which = process.argv[2] || "chromium";
const BASE = process.argv[3] || "http://localhost:3030";
const OUT = "/workspace/macweb/";
const sfx = which === "webkit" ? "-webkit" : "";
const results = [];
const ok = (n, p, d="") => { results.push({n,p}); console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:"")); };
const browser = await (which === "webkit" ? webkit : chromium).launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, geolocation: { latitude: 32.5421, longitude: -97.3208 }, permissions: ["geolocation"] });
const page = await ctx.newPage();
const errors = []; const badImg = [];
page.on("pageerror", e => errors.push(String(e).slice(0,200)));
page.on("response", r => { if (r.request().resourceType()==="image" && r.status()>=400) badImg.push(r.status()+" "+r.url().slice(0,100)); });
page.on("console", m => { if (m.type()==="error" && /CORS|cross-origin|Access-Control/i.test(m.text())) errors.push("CORS: "+m.text().slice(0,150)); });
await page.goto(BASE + "/?noboot");
await page.waitForFunction(() => window.WM && window.Glass && document.querySelector(".glass-bg"));
// ---- proxy status + default Safari tab
await page.waitForFunction(() => SafariProxy.state.checked, null, { timeout: 15000 });
const proxyOn = await page.evaluate(() => SafariProxy.state.ok);
console.log("proxy ok:", proxyOn);
ok("Safari window opens by default", await page.evaluate(() => WM.byApp("safari").length === 1));
let tabUrl = "";
for (let i=0;i<40;i++){ tabUrl = await page.evaluate(() => (WM.byApp("safari")[0].getTabs()[0]||{}).url||""); if (/macosicons\.com/.test(tabUrl)) break; await page.waitForTimeout(500); }
ok("default tab URL is https://macosicons.com/", /^https:\/\/macosicons\.com\/?/.test(tabUrl), tabUrl);
const inner = () => page.frames().find(f => f.url().includes("/~/sj/"));
let iconImgs = 0, modeTxt = "";
if (proxyOn) {
  for (let i=0;i<60 && iconImgs<3;i++){ await page.waitForTimeout(1000); const f = inner(); if (f) iconImgs = await f.evaluate(() => [...document.images].filter(im => im.complete && im.naturalWidth>0).length).catch(()=>0); }
  ok("Safari shows macosicons.com through Scramjet (icons loaded)", iconImgs>=3, iconImgs+" images decoded");
  ok("no CORS errors / failed images", !errors.some(e=>/^CORS/.test(e)) && badImg.length===0, errors.filter(e=>/^CORS/.test(e)).join(";")+badImg.slice(0,3).join(";"));
} else {
  modeTxt = await page.evaluate(() => (document.querySelector(".sf-note")||{}).textContent||"");
  ok("direct mode: iframe loads macosicons.com and proxy note is shown", /Proxy server not connected/.test(modeTxt), modeTxt.slice(0,60));
}
await page.waitForTimeout(1500);
await page.screenshot({ path: OUT + "shot-full" + sfx + ".png" });
// ---- menu bar
const mb = await page.evaluate(() => { const m=document.getElementById("menubar"), cs=getComputedStyle(m), it=getComputedStyle(m.querySelector(".mb-item.app")); return { h:m.offsetHeight, bg:cs.backgroundColor, color:cs.color, shadow:cs.textShadow, names:[...m.querySelectorAll(".mb-left .mb-item")].map(e=>e.textContent.trim()).filter(Boolean), clock:document.getElementById("mb-clock").textContent, app:it.fontWeight }; });
ok("menu bar 26px, transparent, white text w/ shadow", mb.h===26 && /rgba\(0, 0, 0, 0\)|transparent/.test(mb.bg) && mb.color==="rgb(255, 255, 255)" && /0\.35/.test(mb.shadow), JSON.stringify([mb.h,mb.bg,mb.color,mb.shadow]));
ok("menus: <bold app name>, File Edit View Go Window Help", mb.names.slice(1).join(",")==="File,Edit,View,Go,Window,Help" && +mb.app>=600, mb.names.join(","));
ok("clock like 'Sat Dec 12  1:06 AM'", /^[A-Z][a-z]{2} [A-Z][a-z]{2} \d{1,2}  \d{1,2}:\d{2} (AM|PM)$/.test(mb.clock), JSON.stringify(mb.clock));
// ---- widgets
const wd = await page.evaluate(() => { const r = s => { const b=document.querySelector("#desk-widgets "+s).getBoundingClientRect(); return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height)}; };
  return { cal:r(".dw-calendar"), wx:r(".w-weather"), ph:r(".w-photo"), calTxt:document.querySelector("#desk-widgets .dw-calendar").textContent, wxTxt:document.querySelector("#desk-widgets .w-weather").innerText, today:document.querySelector("#desk-widgets .cal-dn").textContent, radius:getComputedStyle(document.querySelector("#desk-widgets .dw-calendar")).borderRadius, all:document.body.innerText }; });
console.log(JSON.stringify(wd.cal), JSON.stringify(wd.wx), JSON.stringify(wd.ph));
ok("widgets top-left at top:42px,left:18px", wd.cal.x===18 && wd.cal.y===42);
ok("calendar + weather same size, side by side, photo below spanning both", wd.cal.w===wd.wx.w && wd.cal.h===wd.wx.h && wd.wx.x>wd.cal.x && wd.ph.y>=wd.cal.y+wd.cal.h && wd.ph.w===wd.wx.x+wd.wx.w-wd.cal.x, JSON.stringify([wd.cal,wd.wx,wd.ph]));
ok("calendar small shows weekday + today's date", /DAY/i.test(wd.calTxt) && +wd.today===new Date().getDate(), wd.calTxt.slice(0,30));
ok("weather: city, temp °, condition, H/L; ~16px corners", /Burleson|[A-Z]/.test(wd.wxTxt) && /\d+°/.test(wd.wxTxt) && /H:\s*\d+°\s+L:\s*\d+°/.test(wd.wxTxt) && wd.radius==="20px", wd.wxTxt.replace(/\n/g," | "));
ok('no "DEMO" and no 2025 anywhere on screen', !/demo/i.test(wd.all) && !/2025/.test(wd.all));
// ---- dock
const dk = await page.evaluate(() => { const d=document.getElementById("dock"), cs=getComputedStyle(d), sep=getComputedStyle(d.querySelector(".dock-sep")); const items=[...d.querySelectorAll(".dock-item")];
  const imgs=items.every(i=>i.querySelector("img")&&i.querySelector("img").complete&&i.querySelector("img").naturalWidth>0);
  const names=items.map(i=>i.dataset.app); const r=d.getBoundingClientRect(); const dr=r.left+r.width/2;
  return { radius:cs.borderRadius, pad:cs.padding, border:cs.borderTopWidth+" "+cs.borderTopColor, sepL:sep.borderLeftWidth+" "+sep.borderLeftColor, imgs, names, rect:{l:r.left,r:r.right,t:r.top,b:r.bottom}, centerOff:Math.abs(dr-innerWidth/2), sepIdx:[...d.children].findIndex(c=>c.classList.contains("dock-sep")), childCount:d.children.length, bs:cs.boxShadow, bf:cs.backdropFilter||cs.webkitBackdropFilter, running:items.filter(i=>i.classList.contains("run")).map(i=>i.dataset.app) }; });
console.log(JSON.stringify({names:dk.names,running:dk.running}));
ok("dock: pill radius 22px, padding 6px 10px, centered", dk.radius==="22px" && dk.pad==="6px 10px" && dk.centerOff<2, dk.radius+" "+dk.pad);
ok("dock icons all real PNGs (decoded) in order incl. FaceTime+Phone; divider then Downloads, Trash", dk.imgs && dk.names.join(",")==="finder,launchpad,siri,safari,messages,discord,mail,maps,photos,facetime,phone,calendar,contacts,reminders,notes,tv,music,spotify,minecraft,doom,slimerancher,helloneighbor,iphone-mirroring,appstore,settings,downloads,trash", dk.names.join(","));
ok("dock divider 1px solid rgba(0,0,0,0.18)", /^1px rgba\(0, 0, 0, 0\.18\)$/.test(dk.sepL), dk.sepL);
ok("dock running dots for open apps (Safari)", dk.running.includes("safari"));
ok("dock glass: outer border + inset rim + backdrop blur(18px) saturate(180%)", /^1px rgba\(0, 0, 0, 0\.18\)$/.test(dk.border) && /inset/.test(dk.bs) && /blur\(\d+(\.\d+)?px\) saturate\(1\.8\)|saturate\(180%\)/.test(dk.bf), dk.border+" | "+dk.bf);
ok("bottom-right slider is gone from the desktop (no #glass-ctl / no corner slider)", await page.evaluate(()=>!document.getElementById("glass-ctl")&&!document.querySelector("body > input[type=range]")));
await page.evaluate(()=>WM.open("settings",{pane:"appearance"}));await page.waitForTimeout(800);
// ---- glass look + slider
const g = await page.evaluate(() => { const el=document.getElementById("dock"); const cs=getComputedStyle(el); const bg=el.querySelector(":scope>.glass-bg"); return { hasClone:!!bg, filter:bg&&getComputedStyle(bg).filter, outer:cs.borderTopColor, shadow:cs.boxShadow, defs:document.querySelectorAll('#lg-defs filter[id^="lg-"]').length, imgOK:!!document.querySelector('#lg-defs feImage[href^="data:image/png"]') }; });
ok("glass layers: cloned wallpaper + SVG feDisplacementMap filter + dual-rim shadow", g.hasClone && /url\(/.test(g.filter) && g.defs>3 && g.imgOK && /rgba\(255, 255, 255, 0\.75\) 0px 1px 1px 0px inset/.test(g.shadow) && /rgba\(0, 0, 0, 0\.12\)/.test(g.shadow) && /18px 40px/.test(g.shadow), g.shadow);
const setT = async v => { await page.locator("#glass-range").evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event("input",{bubbles:true}));},v); await page.waitForTimeout(500); };
const vars = () => page.evaluate(() => { const s=getComputedStyle(document.documentElement); return { alpha:+(+s.getPropertyValue("--glass-alpha")).toFixed(3), blur:s.getPropertyValue("--glass-blur").trim(), scale:+[...document.querySelectorAll("#lg-defs filter[id^='lg-']")].find(f=>f.querySelectorAll("feDisplacementMap").length===1).querySelector("feDisplacementMap").getAttribute("scale"), tint:getComputedStyle(document.querySelector("#dock>.glass-tint")).backgroundColor }; });
await setT(0); const u = await vars(); await page.screenshot({ path: OUT + "shot-ultraclear" + sfx + ".png" });
await setT(1000); const t = await vars(); await page.screenshot({ path: OUT + "shot-tinted" + sfx + ".png" });
ok("Ultraclear: alpha 0.25, blur 18px, displacement scale 45", u.alpha===0.25 && u.scale===45 && u.blur==="18.00px", JSON.stringify(u));
ok("Tinted: alpha 0.82, blur 24px", t.alpha===0.82 && t.blur==="24.00px", JSON.stringify(t));
// slider is 0..1000
await setT(500); const m = await vars(); ok("slider interpolates (mid)", m.alpha>0.25 && m.alpha<0.82 && m.scale<45 && m.scale>8, JSON.stringify(m));
await setT(825); const d = await vars(); ok("default chrome ≈ rgba(255,255,255,0.72)", Math.abs(d.alpha-0.72)<0.02, d.alpha+"");
await page.screenshot({ path: OUT + "shot-default" + sfx + ".png" });
// Safari chrome + content surface
const sf = await page.evaluate(() => { const w=WM.byApp("safari")[0]; const view=w.el.querySelector(".sf-view"); const win=getComputedStyle(w.el); return { tint:getComputedStyle(w.el.querySelector(":scope>.glass-tint")).backgroundColor, view:getComputedStyle(view).backgroundColor, border:win.borderTopColor }; });
ok("Safari chrome light translucent white + pure #FFFFFF content surface", /rgba\(255, 255, 255, 0\.7\d*\)/.test(sf.tint) && sf.view==="rgb(255, 255, 255)", JSON.stringify(sf));
ok("no uncaught page errors", errors.filter(e=>!/^CORS/.test(e)).length===0, errors.slice(0,3).join(" | "));
const failed = results.filter(r=>!r.p);
console.log("\n"+which+": "+(results.length-failed.length)+"/"+results.length+" passed");
await browser.close(); process.exit(failed.length?1:0);
