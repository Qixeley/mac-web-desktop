import {boot,sfx} from "./h.mjs";
const which=process.argv[2]||"chromium";const S=sfx(which);const res=[];
const ok=(n,p,d="")=>{res.push(!!p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const {b,page,errs}=await boot(which,{});
await page.evaluate(()=>document.querySelectorAll(".banner").forEach(x=>x.remove()));
const OUT="/workspace/macweb/shots/";
const dock=await page.evaluate(()=>[...document.querySelectorAll("#dock .dock-item")].map(e=>e.dataset.app));
ok("Dock lists DOOM next to Minecraft",dock.indexOf("doom")===dock.indexOf("minecraft")+1,dock.join(","));
await page.screenshot({path:OUT+"doom-dock"+S+".png",clip:{x:0,y:790,width:1440,height:110}});
await page.evaluate(()=>WM.open("doom"));
await page.waitForTimeout(6000);
const st=await page.evaluate(()=>{const w=document.querySelector('.window[data-app=doom]');const f=w.querySelector("iframe");let c=null,info={};try{c=f.contentDocument.getElementById("screen");const d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let nz=0;for(let i=0;i<d.length;i+=40)if(d[i]+d[i+1]+d[i+2]>30)nz++;info={cw:c.width,ch:c.height,drawn:nz,render:getComputedStyle(c).imageRendering,css:[c.style.width,c.style.height]};}catch(e){info.err=String(e);}
  const r=w.getBoundingClientRect();return {glass:w.classList.contains("glass"),win:[Math.round(r.width),Math.round(r.height)],info};});
ok("DOOM opens in a glass window",st.glass,JSON.stringify(st.win));
ok("Game canvas is 640x400 (16:10) and has rendered frames",st.info.cw===640&&st.info.ch===400&&st.info.drawn>100,JSON.stringify(st.info));
ok("Canvas scales with pixelated rendering",/pixelated|crisp/.test(st.info.render||""),st.info.render);
// click inside to focus + pointer lock
const fr=await page.evaluate(()=>{const r=document.querySelector('.window[data-app=doom] iframe').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};});
await page.mouse.click(fr.x,fr.y);await page.waitForTimeout(800);
const lockEl=()=>page.evaluate(()=>{const d=document.querySelector('.window[data-app=doom] iframe').contentDocument;const el=d.pointerLockElement||document.pointerLockElement;return el?(el.id||el.tagName):null;});
const lk=await lockEl();
ok("Clicking the game grabs the mouse (pointer lock)",!!lk,String(lk));
// get into gameplay: Enter through the menus, then start a new game
for(let i=0;i<3;i++){await page.keyboard.press("Enter");await page.waitForTimeout(700);}
await page.keyboard.press("Enter");await page.waitForTimeout(2500);
await page.screenshot({path:OUT+"doom-window"+S+".png"});
await page.keyboard.press("Escape");await page.waitForTimeout(500);
const lk2=await lockEl();
ok("Esc releases the mouse",!lk2,String(lk2));
// keyboard reaches the game: press Enter/Escape and see canvas change
const hash=()=>page.evaluate(()=>{const c=document.querySelector('.window[data-app=doom] iframe').contentDocument.getElementById("screen");const d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let s=0;for(let i=0;i<d.length;i+=16)s=(s*31+d[i])>>>0;return s;});
await page.mouse.click(fr.x,fr.y);await page.waitForTimeout(300);
const h1=await hash();await page.keyboard.press("Enter");await page.waitForTimeout(900);const h2=await hash();
await page.keyboard.press("Escape");await page.waitForTimeout(300);
ok("Keyboard input reaches the game (screen changes after Enter)",h1!==h2,h1+" -> "+h2);
// spotlight
await page.evaluate(()=>{WM.close(WM.byApp("doom")[0]);});await page.waitForTimeout(300);
await page.keyboard.press("Meta+Space").catch(()=>{});
await page.evaluate(()=>OS.spotlight(true));await page.waitForTimeout(300);
await page.keyboard.type("doom");await page.waitForTimeout(600);
const sp=await page.evaluate(()=>document.querySelector("#spotlight")?.textContent||"");
ok("Spotlight finds DOOM",/DOOM/i.test(sp),sp.slice(0,80));
await page.keyboard.press("Enter");await page.waitForTimeout(800);
ok("Spotlight Enter opens DOOM",await page.evaluate(()=>WM.byApp("doom").length===1));
await page.evaluate(()=>{WM.close(WM.byApp("doom")[0]);});
const siri=await page.evaluate(async()=>{try{const r=await Siri.ask?null:null;}catch(e){}return null;});
console.log("page errors:",errs.filter(e=>!/Failed to load resource|ERR_|net::|CORS|pointer|Pointer/i.test(e)).slice(0,3));
console.log(which+": "+res.filter(Boolean).length+"/"+res.length+" passed");await b.close();process.exit(res.every(Boolean)?0:1);
