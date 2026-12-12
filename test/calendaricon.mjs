// Calendar icon shows the live date (month + day) and updates at midnight.
import {boot,sfx} from "./h.mjs";
const which=process.argv[2]||"chromium";const S=sfx(which);const res=[];
const ok=(n,p,d="")=>{res.push(!!p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const {b,ctx,page,errs}=await boot(which,{ctx:{timezoneId:"America/Chicago"}});
await page.waitForTimeout(800);
const src=await page.evaluate(()=>{const i=document.querySelector('#dock .dock-item[data-app=calendar] img');return i?i.src.slice(0,30):null;});
ok("Dock calendar icon is generated (data URL)",/^data:image\/png/.test(src||""),src);
const shot=await page.evaluate(()=>{const i=document.querySelector('#dock .dock-item[data-app=calendar] img');const c=document.createElement("canvas");c.width=256;c.height=256;c.getContext("2d").drawImage(i,0,0);return c.toDataURL();});
const fs=await import("fs");fs.writeFileSync("/workspace/macweb/shots/calendar-icon-live"+S+".png",Buffer.from(shot.split(",")[1],"base64"));
const px=await page.evaluate(()=>{const i=document.querySelector('#dock .dock-item[data-app=calendar] img');const c=document.createElement("canvas");c.width=256;c.height=256;const g=c.getContext("2d");g.drawImage(i,0,0);const d=g.getImageData(0,0,256,256).data;let white=0,dark=0;for(let y=40;y<86;y++)for(let x=60;x<196;x++){const k=(y*256+x)*4;if(d[k]>235&&d[k+1]>235&&d[k+2]>235)white++;}for(let y=110;y<200;y++)for(let x=60;x<196;x++){const k=(y*256+x)*4;if(d[k]<90&&d[k+3]>200)dark++;}return {white,dark};});
ok("Month text (white) and day number (dark) are drawn",px.white>80&&px.dark>300,JSON.stringify(px));
await page.evaluate(()=>OS.launchpad(true));await page.waitForTimeout(900);
const lp=await page.evaluate(()=>{const i=[...document.querySelectorAll("#launchpad img")].find(i=>/calendar/.test(i.src)||i.dataset.calLive);return i?{live:!!i.dataset.calLive,src:i.src.slice(0,22)}:null;});
ok("Launchpad calendar icon is live too",lp&&lp.live,JSON.stringify(lp));
await page.evaluate(()=>OS.launchpad(false));
// midnight rollover: fake clock to 23:59:50 on Dec 12, then advance past midnight
// midnight rollover
const p2=await ctx.newPage();await p2.clock.install({time:new Date("2026-12-12T23:59:30-06:00")});
await p2.goto("http://localhost:3030/?noboot&clean");await p2.waitForFunction(()=>window.Icons&&Icons.liveCalendar&&Icons.liveCalendar(),null,{timeout:20000});
const before=await p2.evaluate(()=>Icons.liveCalendar());
await p2.clock.runFor(120000);await p2.waitForTimeout(500);
const after=await p2.evaluate(()=>Icons.liveCalendar());
ok("Icon updates at midnight (Dec 12 -> Dec 13)",before!==after);
const day=await p2.evaluate(()=>{const i=document.querySelector('#dock .dock-item[data-app=calendar] img');return i&&i.src===Icons.liveCalendar();});
ok("Dock image uses the refreshed icon after midnight",day);
fs.writeFileSync("/workspace/macweb/shots/calendar-icon-after-midnight"+S+".png",Buffer.from(after.split(",")[1],"base64"));
console.log(which+": "+res.filter(Boolean).length+"/"+res.length+" passed");await b.close();process.exit(res.every(Boolean)?0:1);
