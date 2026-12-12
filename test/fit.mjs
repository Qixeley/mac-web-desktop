import pw from "/workspace/macweb/node_modules/playwright/index.mjs";
let fails=0;const ok=(n,p,d="")=>{if(!p)fails++;console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const b=await pw.chromium.launch();
for(const [w,h] of [[1366,768],[1280,720],[1024,600],[1920,1080],[1093,614]]){
const tag=w+"x"+h;
const p=await (await b.newContext({viewport:{width:w,height:h}})).newPage();
const errs=[];p.on("pageerror",e=>errs.push(e.message));
await p.goto("http://localhost:3030/?noboot&clean");await p.waitForTimeout(1800);
await p.evaluate(()=>document.querySelectorAll(".banner").forEach(x=>x.remove()));
const d=await p.evaluate(()=>{const r=document.getElementById("dock").getBoundingClientRect();const items=[...document.querySelectorAll("#dock .dock-item")].map(i=>i.getBoundingClientRect());
return {l:r.left,r:r.right,b:r.bottom,t:r.top,px:OS.dockPx,il:Math.min(...items.map(x=>x.left)),ir:Math.max(...items.map(x=>x.right)),sw:document.documentElement.scrollWidth,bw:document.body.scrollWidth}});
ok(tag+" dock fully visible",d.l>=0&&d.r<=w&&d.il>=0&&d.ir<=w&&d.b<=h,"dock "+d.l.toFixed(1)+".."+d.r.toFixed(1)+" icon "+d.px+"px");
ok(tag+" no horizontal overflow",d.sw<=w&&d.bw<=w,"scrollWidth "+d.sw);
// magnification at both ends
let mL=1e9,mR=-1e9;
for(const x of [d.l+12,(d.l+d.r)/2,d.r-12]){await p.mouse.move(x,d.t+15);await p.waitForTimeout(250);
 const m=await p.evaluate(()=>{let L=1e9,R=-1e9;document.querySelectorAll(".dock-item").forEach(i=>{const r=i.getBoundingClientRect();L=Math.min(L,r.left);R=Math.max(R,r.right)});return{L,R}});
 mL=Math.min(mL,m.L);mR=Math.max(mR,m.R);}
await p.mouse.move(w/2,h/2);await p.waitForTimeout(300);
ok(tag+" magnified dock stays inside viewport",mL>=0&&mR<=w,"hover extent "+mL.toFixed(1)+".."+mR.toFixed(1));
if(w===1366)await p.screenshot({path:"/workspace/macweb/shots/fit-1366.png"});
if(w===1024)await p.screenshot({path:"/workspace/macweb/shots/fit-1024x600.png"});
// menu bar
const mb=await p.evaluate(()=>{const m=document.getElementById("menubar");const L=m.querySelector(".mb-left").getBoundingClientRect(),R=m.querySelector(".mb-right").getBoundingClientRect();return{lr:L.right,rl:R.left,rr:R.right}});
ok(tag+" menu bar status items fit",mb.rl>=mb.lr&&mb.rr<=w,JSON.stringify(mb));
// windows
const wins=await p.evaluate(async()=>{for(const id of ["finder","settings","safari","mail","photos","music","calendar","notes"]){WM.open(id);await new Promise(r=>setTimeout(r,120));}
await new Promise(r=>setTimeout(r,300));
const dt=document.getElementById("dock").getBoundingClientRect().top;const bad=[];
for(const el of document.querySelectorAll(".window")){const r=el.getBoundingClientRect();if(r.left<-0.5||r.right>innerWidth+0.5||r.top<25.5||r.bottom>dt+0.5)bad.push(el.dataset.app+":"+[r.left,r.top,r.right,r.bottom].map(Math.round));}
return {bad,dt:Math.round(dt),n:document.querySelectorAll(".window").length}});
ok(tag+" windows open within viewport minus menu bar/dock",wins.bad.length===0,wins.n+" windows, dockTop "+wins.dt+(wins.bad.length?" bad "+wins.bad.join(" "):""));
await p.evaluate(()=>{WM.list().forEach(x=>WM.close(x));});await p.waitForTimeout(300);
// launchpad + games folder
await p.evaluate(()=>OS.launchpad(true));await p.waitForTimeout(800);
const lp=await p.evaluate(()=>{const its=[...document.querySelectorAll("#launchpad .lp-page[data-page='0'] .lp-item")];return{n:its.length,bad:its.filter(e=>{const r=e.getBoundingClientRect();return r.right>innerWidth+1||r.left<-1||r.bottom>innerHeight+1}).length,sw:document.documentElement.scrollWidth}});
ok(tag+" Launchpad page 1 grid fits",lp.bad===0&&lp.sw<=w,lp.n+" items, "+lp.bad+" outside");
await p.evaluate(()=>{const f=document.querySelector('#launchpad .lp-item[data-id="@games"]');f&&f.click();});await p.waitForTimeout(700);
const fo=await p.evaluate(()=>{const g=document.querySelector(".lp-fpanel");if(!g)return null;const r=g.getBoundingClientRect();const its=[...g.querySelectorAll(".lp-item")].map(e=>e.getBoundingClientRect());return{rect:[r.left,r.top,r.right,r.bottom].map(Math.round),bad:its.filter(x=>x.bottom>innerHeight+1||x.right>innerWidth+1||x.left<-1||x.top<-1).length,n:its.length}});
ok(tag+" Games folder fits",fo&&fo.bad===0&&fo.rect[0]>=0&&fo.rect[2]<=w&&fo.rect[3]<=h,JSON.stringify(fo));
await p.keyboard.press("Escape");await p.evaluate(()=>OS.launchpad(false));await p.waitForTimeout(400);
// control center
await p.evaluate(()=>document.getElementById("mb-cc").click());await p.waitForTimeout(900);
const cc=await p.evaluate(()=>{const c=document.getElementById("ctrl");const ks=[...c.querySelectorAll("*")].map(e=>e.getBoundingClientRect()).filter(x=>x.width&&x.height);const r=c.getBoundingClientRect();
return{open:c.classList.contains("on"),l:Math.min(r.left,...ks.map(k=>k.left)),t:r.top,r:Math.max(r.right,...ks.map(k=>k.right)),b:Math.max(r.bottom,...ks.map(k=>k.bottom))}});
ok(tag+" Control Center fits on screen",cc.open&&cc.l>=0&&cc.r<=w&&cc.b<=h&&cc.t>=0,JSON.stringify(cc));
ok(tag+" no page errors",errs.length===0,errs.slice(0,2).join(" | "));
await p.close();}
// resize recompute
const p=await (await b.newContext({viewport:{width:1920,height:1080}})).newPage();
await p.goto("http://localhost:3030/?noboot&clean");await p.waitForTimeout(1500);
const a1=await p.evaluate(()=>OS.dockPx);await p.setViewportSize({width:1024,height:600});await p.waitForTimeout(500);
const a2=await p.evaluate(()=>{const r=document.getElementById("dock").getBoundingClientRect();return{px:OS.dockPx,l:r.left,r:r.right}});
await p.setViewportSize({width:1920,height:1080});await p.waitForTimeout(500);const a3=await p.evaluate(()=>OS.dockPx);
ok("resize recomputes dock size",a1===50&&a2.px<50&&a2.l>=0&&a2.r<=1024&&a3===50,a1+" -> "+a2.px+" -> "+a3);
await b.close();
console.log(fails?fails+" FAILED":"ALL PASSED");
