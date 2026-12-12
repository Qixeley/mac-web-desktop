// Takes the feature screenshots into /workspace/macweb/shots/  Usage: node test/shots.mjs [chromium|webkit]
import {boot,sfx} from "./h.mjs";
import fs from "node:fs";
const which=process.argv[2]||"chromium";const S=sfx(which);
fs.mkdirSync("/workspace/macweb/shots",{recursive:true});
const {b,page,errs}=await boot(which);
const shot=async n=>{await page.waitForTimeout(900);await page.screenshot({path:"/workspace/macweb/shots/"+n+S+".png"});console.log("shot",n);};
const clean=()=>page.evaluate(()=>{document.querySelectorAll(".banner").forEach(x=>x.remove());});
const closeAll=()=>page.evaluate(()=>{WM.list().forEach(w=>WM.close(w));OS.spotlight(false);document.querySelectorAll(".menu,.pop").forEach(x=>x.remove());});
await clean();
/* Settings */
await page.evaluate(()=>WM.open("settings"));await shot("settings");
await page.evaluate(()=>WM.byApp("settings")[0].show("wallpaper"));await shot("settings-wallpaper");
await page.evaluate(()=>WM.byApp("settings")[0].show("siri"));await shot("settings-siri");
/* Screen Time with demo history for earlier days (real data for today is recorded live) */
await page.evaluate(()=>{const d=new Date();const k=n=>{const x=new Date();x.setDate(d.getDate()-n);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");};
  Usage.data[k(6)]={total:5400,apps:{safari:3000,music:1800,messages:600}};Usage.data[k(5)]={total:9000,apps:{safari:5000,notes:2400,music:1600}};Usage.data[k(4)]={total:3600,apps:{messages:1800,safari:1800}};Usage.data[k(3)]={total:14400,apps:{safari:9000,music:3000,settings:2400}};Usage.data[k(2)]={total:7200,apps:{finder:2000,safari:5200}};Usage.data[k(1)]={total:10800,apps:{safari:6000,music:4800}};Usage.save();});
await page.evaluate(()=>{const w=WM.byApp("settings")[0];w.show("screentime");});await page.waitForTimeout(3000);
await page.evaluate(()=>WM.byApp("settings")[0].show("screentime"));await shot("screentime");
await closeAll();
/* Apple menu / wifi */
await page.click("#mb-apple");await shot("apple-menu");await page.keyboard.press("Escape");await closeAll();
await page.click("#mb-wifi");await shot("wifi-dropdown");await page.mouse.click(700,500);await closeAll();
/* Control Center light + dark */
await page.click("#mb-cc");await shot("control-center-light");await page.keyboard.press("Escape");
await page.evaluate(()=>OS.setTheme("dark"));await page.click("#mb-cc");await shot("control-center-dark");await page.keyboard.press("Escape");
await page.evaluate(()=>OS.setTheme("light"));
/* Spotlight / Search or Ask */
await page.keyboard.press("Control+Space");await page.waitForTimeout(300);await page.keyboard.type("note");await shot("spotlight");await page.keyboard.press("Escape");
/* Music */
await page.evaluate(()=>WM.open("music"));await page.waitForFunction(()=>document.querySelectorAll(".mu-pick").length>3,null,{timeout:20000}).catch(()=>{});await shot("music-home");
await page.click('.mu-it[data-v="search"]');await shot("music-search");
await page.click('.mu-it[data-v="home"]');await page.waitForTimeout(500);
await page.locator(".mu-pick").first().click();await page.waitForSelector(".mu-albhead");await page.waitForTimeout(1500);await shot("music-album");
await closeAll();await page.evaluate(()=>Player.pause&&Player.pause());
/* Spotify */
await page.evaluate(()=>WM.open("spotify"));await page.waitForTimeout(500);await page.locator(".sg-b:text-is('Player')").click();await page.waitForTimeout(4000);await page.locator(".sp-card").first().click();await page.waitForTimeout(7000);console.log("spotify embed iframe:",await page.evaluate(()=>!!document.querySelector(".sp-embed iframe")));await shot("spotify-player");
await closeAll();
/* Siri chat */
await page.evaluate(()=>WM.open("siri"));await page.waitForTimeout(500);
for(const q of ["what time is it","what's the weather","set a timer for 5 minutes"]){await page.fill(".sr-in",q);await page.keyboard.press("Enter");await page.waitForTimeout(2500);}
await clean();await shot("siri-chat");
await page.evaluate(()=>{const w=WM.byApp("siri")[0];w.newC();});await shot("siri-empty");
await closeAll();
/* compact panel */
await page.evaluate(()=>Siri.panelAsk("what time is it"));await page.waitForTimeout(1500);await shot("siri-compact");
await page.evaluate(()=>Siri.closePanel());
/* Search or Ask bar */
await page.click("#mb-sp");await page.waitForTimeout(500);await shot("search-or-ask-pill");await page.keyboard.type("what is the capital of france");await shot("search-or-ask");
await page.keyboard.press("Enter");await page.waitForTimeout(2500);await shot("search-or-ask-enter");
console.log("errors:",errs);await b.close();
