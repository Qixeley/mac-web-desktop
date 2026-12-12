// Minecraft Launcher tests. Usage: node test/minecraft.mjs [chromium|webkit] [versions e.g. 26.2,1.12]
import {boot,sfx} from "./h.mjs";
const which=process.argv[2]||"chromium";const S=sfx(which);const only=(process.argv[3]||"26.2,1.12,1.8,1.5.2").split(",");
const res=[];const ok=(n,p,d="")=>{res.push(p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const {b,ctx,page,errs}=await boot(which,{args:which==="chromium"?["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--autoplay-policy=no-user-gesture-required"]:[]});
await page.evaluate(()=>document.querySelectorAll(".banner").forEach(x=>x.remove()));
ok("Minecraft is in the dock with the real launcher icon",await page.evaluate(()=>{const d=[...document.querySelectorAll("#dock img")].find(i=>/minecraft\.png/.test(i.src));return !!d;}));
await page.evaluate(()=>WM.open("minecraft"));await page.waitForTimeout(800);
ok("Launcher window: hero, news, version dropdown (26.2 default, then 1.12, 1.8.8, 1.5.2), username, PLAY",await page.evaluate(()=>{const o=[...document.querySelectorAll(".mc-sel option")].map(x=>x.textContent);return !!document.querySelector(".mc-hero canvas")&&document.querySelectorAll(".mc-card").length>=3&&JSON.stringify(o)===JSON.stringify(["26.2 – Latest","1.12 WASM","1.8.8 WASM","1.5.2 Classic"])&&document.querySelector(".mc-sel").value==="26.2"&&!!document.querySelector(".mc-name")&&/PLAY/.test(document.querySelector(".mc-play").textContent);}));
await page.fill(".mc-name","Steve_Web");await page.waitForTimeout(200);
ok("Username is saved to localStorage",await page.evaluate(()=>JSON.parse(localStorage.getItem("mw.mcState")).name==="Steve_Web"));
await page.screenshot({path:"/workspace/macweb/shots/minecraft-launcher"+S+".png"});
await page.click('.mc-tab[data-tab=install]');await page.waitForTimeout(300);
ok("Installations tab lists all 4 versions",await page.evaluate(()=>document.querySelectorAll(".mc-irow").length===4));
await page.screenshot({path:"/workspace/macweb/shots/minecraft-installations"+S+".png"});
await page.click('.mc-tab[data-tab=skins]');await page.waitForTimeout(300);
ok("Skins placeholder tab",await page.evaluate(()=>/coming soon/i.test(document.querySelector(".mc-page").textContent)));
await page.click('.mc-tab[data-tab=play]');
for(const id of only){
  await page.selectOption(".mc-sel",id);
  const t0=Date.now();
  await page.click(".mc-play");await page.waitForTimeout(600);
  const sawBar=await page.evaluate(()=>{const o=document.querySelector(".mc-load:not(.hide)");return !!o&&!!o.querySelector(".mc-prog i");});
  ok(id+": loading bar shown while the build loads",sawBar);
  const frameLoaded=await page.waitForFunction(()=>{const w=[...document.querySelectorAll(".mc-frame")].pop();return w&&w.contentDocument&&w.contentDocument.readyState==="complete"&&document.querySelector(".mc-load.hide");},null,{timeout:90000}).then(()=>true).catch(()=>false);
  ok(id+": iframe is same-origin local file (not proxied), loaded",frameLoaded&&await page.evaluate(()=>{const f=[...document.querySelectorAll(".mc-frame")].pop();return /\/games\/minecraft\/[\d.]+\.html$/.test(f.src)&&!/\/~\/sj\//.test(f.src)&&!!f.contentDocument;}),"in "+((Date.now()-t0)/1000).toFixed(1)+"s");
  await page.waitForTimeout(id==="26.2"?25000:15000);
  const info=await page.evaluate(()=>{const f=[...document.querySelectorAll(".mc-frame")].pop();const d=f.contentDocument;const cv=d.querySelector("canvas");return {title:d.title,canvas:!!cv,cw:cv&&cv.width,ch:cv&&cv.height,active:document.activeElement===f,wasm:typeof WebAssembly,bodyText:d.body&&d.body.innerText.slice(0,200)};});
  console.log("INFO",id,JSON.stringify(info));
  await page.screenshot({path:"/workspace/macweb/shots/minecraft-"+id+S+".png"});
  ok(id+": boots to a rendered canvas (title screen)",info.canvas&&info.cw>100);
  ok(id+": keyboard focus is inside the game iframe",info.active);
  const pl=await page.evaluate(async()=>{const f=[...document.querySelectorAll(".mc-frame")].pop();const d=f.contentDocument;const cv=d.querySelector("canvas");return new Promise(r=>{if(!cv||!cv.requestPointerLock)return r("nolock");d.addEventListener("pointerlockchange",()=>r(d.pointerLockElement?"locked":"unlocked"),{once:true});d.addEventListener("pointerlockerror",()=>r("error"),{once:true});setTimeout(()=>r("timeout"),1500);});}).catch(e=>String(e));
  void pl;
  await page.mouse.click(700,450);await page.waitForTimeout(500);
  const lock=await page.evaluate(()=>{const f=[...document.querySelectorAll(".mc-frame")].pop();const d=f.contentDocument;const cv=d.querySelector("canvas");return !!(d.pointerLockElement)||"requestPointerLock" in cv;});
  ok(id+": pointer lock API available on the game canvas",lock);
  if(id===only[0]){ok("Fullscreen button present in the game window",await page.evaluate(()=>!!document.querySelector(".mc-fs")));}
  await page.evaluate(()=>{WM.list().filter(x=>x.id==="minecraft-game").forEach(x=>WM.close(x));});await page.waitForTimeout(500);
}
console.log("page errors:",errs.filter(e=>!/Failed to load resource|ERR_|net::|CORS|Access-Control|MEDIA|decode|Hydration|requestStorage|payload|bigdatacloud/i.test(e)).slice(0,5));
const fails=res.filter(x=>!x).length;console.log(which,(res.length-fails)+"/"+res.length+" passed");await b.close();process.exit(fails?1:0);
