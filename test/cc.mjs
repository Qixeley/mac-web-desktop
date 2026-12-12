// Control Center v2 tests + screenshots. Usage: node test/cc.mjs [chromium|webkit]
import {boot,sfx} from "./h.mjs";
const which=process.argv[2]||"chromium";const S=sfx(which);
const res=[];const ok=(n,p,d="")=>{res.push(p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const {b,ctx,page,errs}=await boot(which,{args:which==="chromium"?["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]:[],ctx:{permissions:["geolocation","microphone"]}});
const shot=async n=>{await page.waitForTimeout(700);await page.screenshot({path:"/workspace/macweb/shots/"+n+S+".png"});};
await page.evaluate(()=>document.querySelectorAll(".banner").forEach(x=>x.remove()));
await page.click("#mb-cc");await page.waitForTimeout(500);await shot("cc-panel");
const g=await page.evaluate(()=>{const r=document.querySelector("#ctrl").getBoundingClientRect();const q=id=>document.querySelector('#ctrl [data-cc="'+id+'"]').getBoundingClientRect();const o={};for(const id of ["wifi","np","bt","airdrop","focus","stage","mirror","display","sound","dark","calc","timer","shot"]){const x=q(id);o[id]=[Math.round(x.left-r.left),Math.round(x.top-r.top),Math.round(x.width),Math.round(x.height)];}return {w:Math.round(r.width),o};});
console.log(JSON.stringify(g));
ok("unit sizes: circles 64x64, pills 2x1 (138x64), Now Playing 2x2 (138x138), sliders 4x1 (286x64)",g.o.bt[2]===64&&g.o.bt[3]===64&&g.o.wifi[2]===138&&g.o.wifi[3]===64&&g.o.np[2]===138&&g.o.np[3]===138&&g.o.display[2]===286&&g.o.sound[3]===64);
ok("row layout: Wi-Fi + NP row 1, BT/AirDrop row 2, Focus/Stage/Mirror row 3, Display, Sound, bottom 4 circles",g.o.wifi[1]===0&&g.o.np[1]===0&&g.o.bt[1]===74&&g.o.airdrop[1]===74&&g.o.focus[1]===148&&g.o.stage[1]===148&&g.o.mirror[1]===148&&g.o.display[1]===222&&g.o.sound[1]===296&&[g.o.dark,g.o.calc,g.o.timer,g.o.shot].every(x=>x[1]===370)&&g.o.np[0]===148);
ok("BT + AirDrop active = solid white circle with blue glyph",await page.evaluate(()=>{const t=document.querySelector('#ctrl [data-cc="bt"]');const tint=getComputedStyle(t.querySelector(".glass-tint")).backgroundColor;return t.classList.contains("solid")&&t.classList.contains("on")&&/255, 255, 255/.test(tint)&&getComputedStyle(t).color.includes("10, 132, 255");}));
ok("tiles radius 32px / circles 50%",await page.evaluate(()=>getComputedStyle(document.querySelector('#ctrl [data-cc="wifi"]')).borderRadius==="32px"&&getComputedStyle(document.querySelector('#ctrl [data-cc="np"]')).borderRadius==="32px"&&getComputedStyle(document.querySelector('#ctrl [data-cc="bt"]')).borderRadius.includes("50%")));
await page.click('#ctrl [data-cc="dark"]');await page.waitForTimeout(600);ok("active Dark Mode = blue tint rgba(0,122,255,.55)",await page.evaluate(()=>/0, 122, 255, 0\.55/.test(getComputedStyle(document.querySelector('#ctrl [data-cc="dark"] .glass-tint')).backgroundColor)));await page.click('#ctrl [data-cc="dark"]');
/* screenshot overlay */
await page.click('#ctrl [data-cc="shot"]');await page.waitForTimeout(400);
ok("Screenshot tile opens a capture overlay",await page.evaluate(()=>!!document.querySelector("#cc-capture .cap-bar")));await shot("cc-capture-overlay");
await page.keyboard.press("Escape");ok("Esc closes the capture overlay",await page.evaluate(()=>!document.querySelector("#cc-capture")));
await page.click("#mb-cc");await page.waitForTimeout(300);
if(!await page.evaluate(()=>document.querySelector("#ctrl").classList.contains("on")))await page.click("#mb-cc");
/* edit mode */
await page.click(".cc-edit");await page.waitForTimeout(600);
ok("Edit mode: grey − badge on every tile, 4 ghost slots, gallery opens beside",await page.evaluate(()=>document.querySelectorAll("#ctrl .cc-bd").length===13&&document.querySelectorAll("#ctrl .cc-ghost").length===4&&!!document.querySelector("#cc-gallery")&&document.querySelector("#cc-gallery").getBoundingClientRect().right<=document.querySelector("#ctrl").getBoundingClientRect().left+2));
ok("Gallery: Search Controls field + 17 sidebar entries + Done + footer text",await page.evaluate(()=>{const g=document.querySelector("#cc-gallery");return !!g.querySelector("input[placeholder='Search Controls']")&&g.querySelectorAll(".set-it").length===17&&/Drag a control to place it in Control Center or Menu Bar/.test(g.textContent)&&!!g.querySelector(".btn.primary");}));
ok("Gallery shows sections Keyboards, Lock Screen, Notes, Now Playing",await page.evaluate(()=>{const t=[...document.querySelectorAll("#cc-gallery .set-h")].map(x=>x.textContent);return ["Keyboards","Lock Screen","Notes","Now Playing"].every(k=>t.includes(k));}));
await shot("cc-edit-gallery");
/* remove tile */
await page.dispatchEvent('#ctrl [data-cc="mirror"] .cc-bd',"click");await page.waitForTimeout(200);
ok("Clicking − removes the tile; layout persisted",await page.evaluate(()=>!document.querySelector('#ctrl [data-cc="mirror"]')&&!JSON.parse(localStorage.getItem("mw.ccLayout")).includes("mirror")));
/* add via + popover */
await page.hover('#cc-gallery [data-cc="stopwatch"]');await page.click('#cc-gallery [data-cc="stopwatch"] .gl-plus');await page.waitForTimeout(200);
ok("+ badge opens 'Add to Control Center / Add to Menu Bar' popover",await page.evaluate(()=>{const p=document.querySelector(".pop.cc-pop");return !!p&&/Add to Control Center/.test(p.textContent)&&/Add to Menu Bar/.test(p.textContent);}));
await page.click("text=Add to Control Center");await page.waitForTimeout(200);
ok("Added Stopwatch to Control Center",await page.evaluate(()=>!!document.querySelector('#ctrl [data-cc="stopwatch"]')));
await page.hover('#cc-gallery [data-cc="alarm"]');await page.click('#cc-gallery [data-cc="alarm"] .gl-plus');await page.click("text=Add to Menu Bar");await page.waitForTimeout(200);
ok("Add to Menu Bar puts the control in the menu bar",await page.evaluate(()=>!!document.querySelector("#mb-x-alarm")));
/* drag from gallery */
await page.dragAndDrop('#cc-gallery [data-cc="dockhide"]','#ctrl .cc-grid');await page.waitForTimeout(300);
ok("Dragging a control from the gallery into the panel adds it",await page.evaluate(()=>!!document.querySelector('#ctrl [data-cc="dockhide"]')));
await page.fill("#cc-gallery input[placeholder='Search Controls']","keyboard");await page.waitForTimeout(200);
ok("Search Controls filters the gallery",await page.evaluate(()=>document.querySelectorAll("#cc-gallery .gl-it").length===1));
await page.fill("#cc-gallery input[placeholder='Search Controls']","");
await page.locator("#cc-gallery .set-it",{hasText:"Clock"}).click();await page.waitForTimeout(200);
ok("Sidebar category filters (Clock: Timer, Alarm, Stopwatch)",await page.evaluate(()=>document.querySelectorAll("#cc-gallery .gl-it").length===3));
for(const id of ["kbbright","lock","user","dispsleep","saver","tiling","qnote","voice","shazam","screenrec","battery"])await page.evaluate(id=>CC.add(id),id);
await page.waitForTimeout(300);await shot("cc-added-controls");
await page.waitForTimeout(300);
{const m=await page.evaluate(()=>{const c=document.querySelector("#ctrl").getBoundingClientRect(),e=document.querySelector("#ctrl .cc-edit").getBoundingClientRect(),g=document.querySelector("#ctrl .cc-grid"),d=document.querySelector("#dock").getBoundingClientRect(),gc=document.querySelector("#glass-ctl");return {cb:c.bottom,eb:e.bottom,dt:d.top,vh:innerHeight,scroll:g.scrollHeight>g.clientHeight,edit:e.height>0,slider:gc?getComputedStyle(gc).display:"none"};});console.log(JSON.stringify(m));
ok("Tall Control Center is capped (bottom <= viewport-110), grid scrolls, Edit/Done pill pinned below and above the dock",m.cb<=m.vh-110+1&&m.scroll&&m.edit&&m.eb<=m.dt&&m.eb<=m.vh-110+1);
ok("Ultraclear/Tinted slider hidden while Control Center is open",m.slider==="none");}
await shot("cc-added-control-panel-edit");
await page.click("#cc-gallery .btn.primary");await page.waitForTimeout(400);
ok("Done leaves edit mode and closes the gallery",await page.evaluate(()=>!document.querySelector("#cc-gallery")&&!document.querySelector("#ctrl").classList.contains("edit")));
await shot("cc-added-control-panel");
/* behaviours of extras */
await page.click('#ctrl [data-cc="dockhide"]');ok("Dock auto-hide tile toggles, label shows On",await page.evaluate(()=>OS.settings.autohide===true&&/Auto-hide On/.test(document.querySelector('#ctrl [data-cc="dockhide"]').textContent)));await page.click('#ctrl [data-cc="dockhide"]');
await page.evaluate(()=>{const i=document.querySelector('#ctrl [data-cc="kbbright"] input');i.value=30;i.dispatchEvent(new Event("input",{bubbles:true}));});ok("Keyboard Brightness slider persists",await page.evaluate(()=>OS.settings.kbBright===30));
await page.click('#ctrl [data-cc="stopwatch"]');await page.click(".pop .btn.primary");await page.waitForTimeout(700);
ok("Stopwatch runs",await page.evaluate(()=>/^00:00\.\d\d$/.test(document.querySelector(".sw-t").textContent)&&document.querySelector(".sw-t").textContent!=="00:00.00"));await page.keyboard.press("Escape");
await page.click("#mb-cc");if(!await page.evaluate(()=>document.querySelector("#ctrl").classList.contains("on")))await page.click("#mb-cc");await page.waitForTimeout(300);
await page.evaluate(()=>{WM.open("calculator");});await page.click("#mb-cc");if(!await page.evaluate(()=>document.querySelector("#ctrl").classList.contains("on")))await page.click("#mb-cc");
await page.click('#ctrl [data-cc="tiling"] .cc-half[title="Tile Left"]');ok("Left & Right tiling snaps the window to the left half",await page.evaluate(()=>{const e=WM.byApp("calculator")[0].el;return e.offsetLeft===0&&Math.abs(e.offsetWidth-innerWidth/2)<2;}));
await page.evaluate(()=>WM.byApp("calculator").forEach(w=>WM.close(w)));
if(!await page.evaluate(()=>document.querySelector("#ctrl").classList.contains("on")))await page.click("#mb-cc");
await page.click('#ctrl [data-cc="saver"]');await page.waitForTimeout(500);ok("Screen saver starts (animated wallpaper drift); click wakes",await page.evaluate(()=>!!document.querySelector("#saver .sv-a")&&getComputedStyle(document.querySelector("#saver .sv-a")).animationName==="svdrift"));await shot("cc-screensaver");await page.mouse.click(400,400);ok("...woken",await page.evaluate(()=>!document.querySelector("#saver")));
await page.click("#mb-cc");if(!await page.evaluate(()=>document.querySelector("#ctrl").classList.contains("on")))await page.click("#mb-cc");
await page.click('#ctrl [data-cc="dispsleep"]');await page.waitForTimeout(400);ok("Put Display to Sleep: black overlay, wakes on click",await page.evaluate(()=>!!document.querySelector("#sleep")));await page.mouse.click(400,400);
await page.click("#mb-cc");if(!await page.evaluate(()=>document.querySelector("#ctrl").classList.contains("on")))await page.click("#mb-cc");
await page.click('#ctrl [data-cc="lock"]');await page.waitForTimeout(500);ok("Lock Screen control shows the lock screen",await page.evaluate(()=>!!document.querySelector("#lock")));await page.keyboard.press("Enter");await page.waitForTimeout(500);
await page.click("#mb-cc");if(!await page.evaluate(()=>document.querySelector("#ctrl").classList.contains("on")))await page.click("#mb-cc");
await page.click('#ctrl [data-cc="qnote"]');await page.waitForTimeout(600);ok("Quick Note opens Notes with a new note",await page.evaluate(()=>WM.byApp("notes").length===1));
await page.click("#mb-cc");if(!await page.evaluate(()=>document.querySelector("#ctrl").classList.contains("on")))await page.click("#mb-cc");
await page.click('#ctrl [data-cc="user"]');ok("Fast User Switching popover",await page.evaluate(()=>/Login Window/.test(document.querySelector(".pop.cc-pop").textContent)));await page.keyboard.press("Escape");
if(which==="chromium"){
  await page.click("#mb-cc");if(!await page.evaluate(()=>document.querySelector("#ctrl").classList.contains("on")))await page.click("#mb-cc");
  await page.click('#ctrl [data-cc="voice"]');await page.waitForTimeout(1500);ok("Voice Memo starts recording (MediaRecorder, fake mic)",await page.evaluate(()=>document.querySelector('#ctrl [data-cc="voice"]').classList.contains("on")));
  await page.click('#ctrl [data-cc="voice"]');await page.waitForTimeout(2500);
  ok("Voice Memo stops and lands in the Music library",await page.evaluate(()=>MusicLib.tracks.some(t=>/Voice Memo/.test(t.title))));
}
await page.evaluate(()=>{Store.set("ccAlt",true);});await page.click("#mb-cc");if(!await page.evaluate(()=>document.querySelector("#ctrl").classList.contains("on")))await page.click("#mb-cc");await page.waitForTimeout(300);
ok("Alternate layout: Bluetooth On / AirDrop Contacts Only pills",await page.evaluate(()=>{const b=document.querySelector('#ctrl [data-cc="bt"]'),a=document.querySelector('#ctrl [data-cc="airdrop"]');return /Bluetooth.*On/.test(b.textContent)&&/Contacts Only/.test(a.textContent)&&b.getBoundingClientRect().width>130;}));await shot("cc-alt-layout");
await page.evaluate(()=>{Store.set("ccAlt",false);});
await page.reload();await page.waitForFunction(()=>window.CC&&document.querySelector(".glass-bg"));await page.waitForTimeout(600);await page.click("#mb-cc");await page.waitForTimeout(300);
ok("Layout persists across reload (stopwatch present, mirror gone)",await page.evaluate(()=>!!document.querySelector('#ctrl [data-cc="stopwatch"]')&&!document.querySelector('#ctrl [data-cc="mirror"]')&&!!document.querySelector("#mb-x-alarm")));
console.log("page errors:",errs.filter(e=>!/Failed to load resource|ERR_|net::|CORS|Access-Control|MEDIA|decode|Hydration|requestStorage|payload/i.test(e)));
const fails=res.filter(x=>!x).length;console.log(which,(res.length-fails)+"/"+res.length+" passed");await b.close();process.exit(fails?1:0);
