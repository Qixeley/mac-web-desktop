import { boot } from "./h.mjs";
import fs from "fs";
fs.mkdirSync("shots",{recursive:true});
const {b,page,errs}=await boot("chromium",{args:["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"],ctx:{viewport:{width:1366,height:768},permissions:["geolocation","camera"]}});
await page.evaluate(()=>{localStorage.setItem("mw.wx",JSON.stringify({name:"Burleson",temp:68,code:0,day:true,hi:75,lo:58}));Desktop.Widgets.render();});
await page.waitForTimeout(600);
await page.screenshot({path:"shots/desktop-widgets-dock-1366.png"});
// Safari + menu
await page.evaluate(()=>WM.open("safari"));
await page.waitForTimeout(3500);
await page.click(".sf-menu-btn");
await page.waitForTimeout(400);
await page.screenshot({path:"shots/safari-page-menu.png"});
await page.evaluate(()=>{document.querySelector(".sf-menu .sf-mi:nth-child(3)").click();});
await page.waitForTimeout(300);
await page.screenshot({path:"shots/safari-notify-me.png"});
await page.evaluate(()=>{WM.list().filter(w=>w.id==="safari").forEach(w=>WM.close(w));});
// Chess
await page.evaluate(()=>WM.open("chess"));
await page.waitForTimeout(600);
const ok=await page.evaluate(()=>{const w=WM.list().find(x=>x.id==="chess");return ["e2-e4","e7-e5","g1-f3","b8-c6","f1-b5","a7-a6"].map(m=>w.chess.play(m.slice(0,2),m.slice(3)));});
console.log("moves ok",ok.join(","));
await page.evaluate(()=>{const w=WM.list().find(x=>x.id==="chess");w.chess.toggleEngine();});
await page.waitForTimeout(2500);
await page.screenshot({path:"shots/chess-midgame.png"});
console.log(JSON.stringify(await page.evaluate(()=>WM.list().find(x=>x.id==="chess").chess.state())));
await page.evaluate(()=>{WM.list().filter(w=>w.id==="chess").forEach(w=>WM.close(w));});
// dark icons + Photo Booth
await page.evaluate(()=>{OS.setIconStyle("dark");WM.open("photobooth");});
await page.waitForTimeout(2500);
await page.screenshot({path:"shots/desktop-dark-icons-photobooth.png"});
console.log("ERRS",JSON.stringify(errs.slice(0,12)));
await b.close();
