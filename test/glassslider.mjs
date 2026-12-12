// Live glass slider: drives :root vars on every drag step, persists, windows/dock/menus/CC follow. Shots: glass-slider-ultraclear.png / -tinted.png
import {boot,sfx} from "./h.mjs";
const which=process.argv[2]||"chromium";const S=sfx(which);const res=[];
const ok=(n,p,d="")=>{res.push(!!p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const {b,page,errs}=await boot(which,{});
await page.evaluate(()=>document.querySelectorAll(".banner").forEach(x=>x.remove()));
const OUT="/workspace/macweb/shots/";
await page.evaluate(()=>{WM.open("notes");WM.open("finder");});await page.waitForTimeout(900);
await page.evaluate(()=>{const n=document.querySelector(".window[data-app=notes]"),f=document.querySelector(".window[data-app=finder]");n.style.left="90px";n.style.top="80px";f.style.left="420px";f.style.top="190px";Glass.syncAll();});
await page.evaluate(()=>WM.open("settings",{pane:"appearance"}));await page.waitForTimeout(900);
await page.evaluate(()=>{const e=document.querySelector(".window[data-app=settings]");e.style.left="600px";e.style.top="330px";});
const vars=()=>page.evaluate(()=>{const s=getComputedStyle(document.documentElement);const f=[...document.querySelectorAll("#lg-defs filter[id^='lg-']")].find(f=>f.querySelectorAll("feDisplacementMap").length===1);
  const win=getComputedStyle(document.querySelector(".window[data-app=notes] > .glass-tint")).backgroundColor;const dock=getComputedStyle(document.querySelector("#dock>.glass-tint")).backgroundColor;
  return {alpha:+(+s.getPropertyValue("--glass-alpha")).toFixed(3),blur:s.getPropertyValue("--glass-blur").trim(),disp:+(+s.getPropertyValue("--disp-scale")).toFixed(1),dm:+f.querySelector("feDisplacementMap").getAttribute("scale"),win,dock,ls:localStorage.getItem("mw.glass")||Object.entries(localStorage).filter(([k])=>/glass/i.test(k)).map(([k,v])=>k+"="+v).join(";")};});
const slide=async v=>{await page.locator("#glass-range").evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event("input",{bubbles:true}));},v);};
await slide(0);await page.waitForTimeout(500);const u=await vars();
ok("Ultraclear = alpha .25, disp scale 45, blur 18px",u.alpha===0.25&&u.disp===45&&u.dm===45&&u.blur==="18.00px",JSON.stringify(u));
await page.evaluate(()=>{document.querySelector(".window[data-app=settings]").style.display="none";});await page.screenshot({path:OUT+"glass-slider-ultraclear"+S+".png"});await page.evaluate(()=>{document.querySelector(".window[data-app=settings]").style.display="";});
await slide(500);await page.waitForTimeout(400);const m=await vars();
ok("Middle setting interpolates (alpha ~.535, blur ~21px)",Math.abs(m.alpha-.535)<.01&&/^21/.test(m.blur),JSON.stringify(m));
await page.evaluate(()=>{const w=document.querySelector(".window[data-app=settings]");w.style.left="120px";w.style.top="60px";});await page.waitForTimeout(300);await page.evaluate(()=>document.querySelector("#glass-range").scrollIntoView({block:"center"}));await page.waitForTimeout(300);await page.screenshot({path:OUT+"settings-glass-slider"+S+".png"});await page.evaluate(()=>{const w=document.querySelector(".window[data-app=settings]");w.style.left="600px";w.style.top="330px";});await page.screenshot({path:OUT+"glass-slider-middle"+S+".png"});
/* live while dragging: step the slider with the real mouse */
await page.evaluate(()=>{const w=document.querySelector(".window[data-app=settings]");w.style.left="120px";w.style.top="60px";document.querySelector("#glass-range").scrollIntoView({block:"center"});});await page.waitForTimeout(300);const box=await page.locator("#glass-range").boundingBox();const seen=[];
await page.mouse.move(box.x+box.width*.5,box.y+box.height/2);await page.mouse.down();
for(let i=0;i<=8;i++){await page.mouse.move(box.x+box.width*(.5+i*.06),box.y+box.height/2);seen.push((await vars()).alpha);}
await page.mouse.up();
ok("Values change live on every drag step (monotonic, >=6 distinct)",new Set(seen).size>=6&&seen.every((v,i)=>!i||v>=seen[i-1]),seen.join(","));
await slide(1000);await page.waitForTimeout(600);const t=await vars();
ok("Tinted = alpha .82, blur 24px, weak displacement",t.alpha===0.82&&t.blur==="24.00px"&&t.disp<u.disp/2&&t.dm<u.dm/2,JSON.stringify(t));
ok("Window tint, dock tint follow (more opaque at Tinted)",parseFloat(t.win.match(/[\d.]+\)$/)[0])>parseFloat(u.win.match(/[\d.]+\)$/)[0])+.3&&parseFloat(t.dock.match(/[\d.]+\)$/)[0])>parseFloat(u.dock.match(/[\d.]+\)$/)[0])+.2,u.win+" -> "+t.win+" | dock "+u.dock+" -> "+t.dock);
await page.evaluate(()=>{document.querySelector(".window[data-app=settings]").style.display="none";});await page.screenshot({path:OUT+"glass-slider-tinted"+S+".png"});await page.evaluate(()=>{document.querySelector(".window[data-app=settings]").style.display="";});
/* menus + control centre follow */
const mv=async v=>{await slide(v);await page.waitForTimeout(250);return page.evaluate(()=>{const a=sel=>{const e=document.querySelector(sel);return e?parseFloat(getComputedStyle(e).backgroundColor.match(/[\d.]+\)$/)[0]):null;};return {menu:a(".menu > .glass-tint")};});};
await page.evaluate(()=>OS.showMenu(document.querySelector("#menubar"),[{label:"One"},{label:"Two"}],{x:200,y:30}));await page.waitForTimeout(250);
const mu=await mv(0),mt=await mv(1000);ok("Menus follow the slider",mu.menu!=null&&mt.menu>mu.menu+.3,JSON.stringify([mu,mt]));
await page.evaluate(()=>OS.closeMenus&&OS.closeMenus());
const cc=async v=>{await slide(v);await page.waitForTimeout(250);return page.evaluate(()=>{const e=document.querySelector("#ctrl .cc-t:not(.on) > .glass-tint")||document.querySelector("#ctrl > .glass-tint");return e?parseFloat(getComputedStyle(e).backgroundColor.match(/[\d.]+\)$/)[0]):null;});};
await page.evaluate(()=>{try{OS.int.ccToggle?OS.int.ccToggle():document.querySelector("#mb-cc, .mb-cc")&&document.querySelector("#mb-cc, .mb-cc").click();}catch(e){}});await page.waitForTimeout(500);
const c0=await cc(0),c1=await cc(1000);ok("Control Center follows the slider",c0!=null&&c1>c0+.15,c0+" -> "+c1);
await page.evaluate(()=>OS.int.ccClose&&OS.int.ccClose());
/* persistence */
await slide(300);await page.waitForTimeout(200);const ls=await page.evaluate(()=>Object.entries(localStorage).filter(([k])=>/glass/i.test(k)).map(([k,v])=>[k,v]));
await page.reload();await page.waitForTimeout(1500);await page.evaluate(()=>WM.open("settings",{pane:"appearance"}));await page.waitForTimeout(900);const after=await page.evaluate(()=>({t:Glass.get(),r:+document.getElementById("glass-range").value}));
ok("Value persists to localStorage and restores on reload",Math.abs(after.t-.3)<.01&&after.r===300,JSON.stringify([ls,after]));
ok("Corner slider removed from the desktop",await page.evaluate(()=>!document.getElementById("glass-ctl")));
console.log("page errors:",errs.filter(e=>!/Failed to load resource|ERR_|net::|CORS|Access-Control|MEDIA|decode|requestStorage|payload|bigdatacloud/i.test(e)).slice(0,5));
const f=res.filter(x=>!x).length;console.log(which,(res.length-f)+"/"+res.length+" passed");await b.close();process.exit(f?1:0);
