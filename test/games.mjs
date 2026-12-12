// Games: shared GameWin component, wasm.rip ports + Vice City embedded by URL, Launchpad "Games" folder, Minecraft stays in the dock
import { chromium, webkit } from "playwright";
const which=process.argv[2]||"chromium";const B={chromium,webkit}[which];const S=which==="webkit"?"-webkit":"";
const SH="/workspace/macweb/shots/";
const b=await B.launch(which==="chromium"?{args:["--use-gl=swiftshader","--enable-unsafe-swiftshader"]}:{});
const p=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
await p.goto("http://localhost:3030/?noboot&clean");await p.waitForTimeout(1500);
const dock=await p.evaluate(()=>[...document.querySelectorAll("#dock .dock-item")].map(e=>e.dataset.app||e.getAttribute("data-id")||e.title));
ok("Minecraft stays in the dock",dock.includes("minecraft"));
ok("Discord is in the dock next to Messages",dock.indexOf("discord")===dock.indexOf("messages")+1,dock.join(","));
const gm=await p.evaluate(()=>{OS.launchpad(true);const top=[...document.querySelectorAll("#launchpad .lp-item")].map(e=>e.dataset.id);return top;});
ok("Launchpad has a Games folder; ports are not loose in the grid",gm.includes("@games")&&!gm.includes("peak")&&!gm.includes("doom")&&gm.includes("minecraft"),"folder item present: "+gm.includes("@games"));
await p.locator('#launchpad .lp-item[data-id="@games"]').click();await p.waitForTimeout(700);
const inF=await p.evaluate(()=>[...document.querySelectorAll(".lp-fgrid .lp-item")].map(e=>e.dataset.id));
const need=["doom","slimerancher","helloneighbor","amongus","peak","cuphead","stardew","papersplease","superflight","gta3","bendy","lethal","rocketleague","vicecity"];
ok("Games folder holds DOOM, Slime Rancher, Hello Neighbor + all ports (and not Minecraft)",need.every(n=>inF.includes(n))&&!inF.includes("minecraft"),inF.length+" games");
const broken=await p.evaluate(()=>[...document.querySelectorAll(".lp-fgrid .lp-item img")].filter(i=>!i.complete||i.naturalWidth===0).length);
ok("every game icon loads",broken===0,broken+" broken");
await p.screenshot({path:SH+"games-folder"+S+".png"});
await p.keyboard.press("Escape");await p.evaluate(()=>OS.launchpad(false));
for(const id of ["amongus","peak","vicecity"]){
  await p.evaluate(i=>WM.open(i),id);await p.waitForTimeout(500);
  const m=await p.evaluate(()=>{const w=WM.focused;const f=w.gw.frame;return f?{mode:w.gw.mode,src:f.src.slice(0,80),allow:f.getAttribute("allow"),fs:!!w.el.querySelector(".sr-fs")}:null;});
  ok(id+": opens in a game window (direct iframe, fullscreen button, allow list)",!!m&&m.mode==="direct"&&m.fs&&m.allow==="fullscreen; pointer-lock; autoplay; gamepad",JSON.stringify(m));
  if(id==="peak"||id==="vicecity"){
    let got=null;for(let i=0;i<16&&!got;i++){await p.waitForTimeout(3000);for(const f of p.frames()){if(f===p.mainFrame())continue;try{const c=await f.evaluate(()=>[...document.querySelectorAll("canvas")].map(c=>c.width+"x"+c.height));if(c.length)got={u:f.url().slice(0,60),c:c.slice(0,2)};}catch(e){}}}
    ok(id+": game page reaches a canvas",!!got,JSON.stringify(got));
    if(id==="peak"){await p.waitForTimeout(6000);await p.screenshot({path:SH+"wasmrip-port"+S+".png"});}
  }
  await p.evaluate(()=>WM.close(WM.focused));
}
console.log(which+": "+pass+"/"+(pass+fail)+" passed");await b.close();process.exit(fail?1:0);
