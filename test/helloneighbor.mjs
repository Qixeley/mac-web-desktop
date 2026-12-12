// Hello Neighbor (embedded WASM port): dock after Slime Rancher, Launchpad, Spotlight, 16:9 stage, direct iframe loads, proxy fallback loads
import { chromium, webkit } from "playwright";
const which=process.argv[2]||"chromium";const B={chromium,webkit}[which];const S=which==="webkit"?"-webkit":"";
const b=await B.launch();const p=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
await p.goto("http://localhost:3030/?noboot&clean");await p.waitForTimeout(1200);
const dock=await p.evaluate(()=>[...document.querySelectorAll("#dock .dock-item")].map(e=>e.dataset.app||e.getAttribute("data-id")||e.title));
const i=dock.indexOf("helloneighbor");ok("dock: Hello Neighbor right after Slime Rancher",i>0&&dock[i-1]==="slimerancher",dock.slice(i-2,i+2).join(","));
await p.evaluate(()=>OS.launchpad(true));await p.locator('#launchpad .lp-item[data-id="@games"]').click();await p.waitForTimeout(500);const lp=await p.locator(".lp-fgrid .lp-item").allTextContents();await p.keyboard.press("Escape");await p.evaluate(()=>OS.launchpad(false));
ok("Launchpad Games folder lists Hello Neighbor",lp.some(t=>/Hello Neighbor/.test(t)));
await p.evaluate(()=>OS.spotlight());await p.waitForTimeout(200);await p.keyboard.type("hello neighbor");await p.waitForTimeout(400);
ok("Spotlight finds Hello Neighbor",await p.evaluate(()=>/Hello Neighbor/.test(document.querySelector("#spotlight")?.innerText||"")));
await p.keyboard.press("Escape");
await p.evaluate(()=>WM.open("helloneighbor"));await p.waitForTimeout(6000);
const m=await p.evaluate(()=>{const w=WM.focused;const f=w.hn.frame;const r=f.getBoundingClientRect();return {mode:w.hn.mode,ratio:r.width/r.height,allow:f.getAttribute("allow"),src:f.src,fs:!!w.el.querySelector(".sr-fs")};});
ok("direct iframe used (site is frameable)",m.mode==="direct"&&/hellowebassembly\.pages\.dev\/\?carriers=1/.test(m.src),m.mode);
ok("16:9 stage, fullscreen button, allow=fullscreen; pointer-lock; autoplay; gamepad",Math.abs(m.ratio-16/9)<0.03&&m.fs&&m.allow==="fullscreen; pointer-lock; autoplay; gamepad",m.ratio.toFixed(3));
const fr=p.frames().find(f=>/hellowebassembly/.test(f.url()));let info=null;try{info=fr&&await fr.evaluate(()=>({t:document.title,c:!!document.getElementById("canvas")}));}catch(e){}
ok("embedded game page loaded (title + canvas)",!!info&&/Hello Neighbor/.test(info.t)&&info.c,JSON.stringify(info));
await p.screenshot({path:"/workspace/macweb/shots/helloneighbor-window"+S+".png"});
await p.evaluate(()=>WM.focused.el.querySelector(".sr-mode").click());await p.waitForTimeout(9000);
const px=await p.evaluate(()=>({mode:WM.focused.hn.mode,src:WM.focused.hn.frame.src}));
const sj=p.frames().find(f=>/\/~\/sj\//.test(f.url()));let t2="";try{t2=sj?await sj.evaluate(()=>document.title):"";}catch(e){}
ok("Scramjet fallback also loads the page",px.mode==="proxy"&&/Hello Neighbor/.test(t2),px.mode+" / "+t2);
console.log(which+": "+pass+"/"+(pass+fail)+" passed");await b.close();process.exit(fail?1:0);
