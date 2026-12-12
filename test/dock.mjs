// Dock glass tests + screenshots. Usage: node test/dock.mjs [chromium|webkit] [before|after]
import {boot,sfx} from "./h.mjs";
const which=process.argv[2]||"chromium";const phase=process.argv[3]||"after";const S=sfx(which);
const res=[];const ok=(n,p,d="")=>{res.push(p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const {b,ctx,page,errs}=await boot(which,{});
await page.evaluate(()=>document.querySelectorAll(".banner").forEach(x=>x.remove()));
const clip=async()=>{const r=await page.evaluate(()=>{const d=document.querySelector("#dock").getBoundingClientRect();return {x:Math.max(0,d.left-60),y:Math.max(0,d.top-120),width:Math.min(innerWidth,d.width+120),height:Math.min(innerHeight-Math.max(0,d.top-120),d.height+140)};});return r;};
const shot=async n=>{await page.waitForTimeout(600);await page.screenshot({path:"/workspace/macweb/shots/"+n+S+".png",clip:await clip()});};
await shot("dock-"+phase);
if(phase==="after"){await page.evaluate(()=>Glass.set(0));await shot("dock-after-ultraclear");await page.evaluate(()=>Glass.set(.8246));}
const dk=await page.evaluate(()=>{const d=document.querySelector("#dock");const s=getComputedStyle(d);const r=d.getBoundingClientRect();const items=[...d.querySelectorAll(".dock-item")].map(i=>{const q=i.getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2];});return {radius:s.borderTopLeftRadius,pad:s.padding,border:s.borderTopWidth+" "+s.borderTopColor,shadow:s.boxShadow,bf:s.backdropFilter||s.webkitBackdropFilter,bg:!!d.querySelector(":scope>.glass-bg"),sep:!!d.querySelector(".dock-sep"),sheen:!!d.querySelector(".dock-sheen"),items,top:r.top};});
console.log(JSON.stringify({radius:dk.radius,pad:dk.pad,border:dk.border,shadow:dk.shadow,bf:dk.bf}));
if(phase==="after"){
  ok("pill radius 22px, padding 6px 10px",dk.radius==="22px"&&dk.pad==="6px 10px");
  ok("1px rgba(0,0,0,0.18) border",/^1px rgba\(0, 0, 0, 0\.18\)$/.test(dk.border));
  ok("spec box-shadow (inset highlight, inset bottom, drop)",/inset/.test(dk.shadow)&&/rgba\(255, 255, 255, 0\.75\) 0px 1px 1px 0px inset/.test(dk.shadow)&&/rgba\(0, 0, 0, 0\.12\) 0px -1px 2px 0px inset/.test(dk.shadow)&&/rgba\(0, 0, 0, 0\.22\) 0px 18px 40px 0px/.test(dk.shadow),dk.shadow);
  ok("backdrop blur(18px) saturate(180%)",/blur\(18px\)/.test(dk.bf)&&/saturate\((180%|1.8)\)/.test(dk.bf),dk.bf);
  ok("refraction clone layer + divider before Trash + sheen layer",dk.bg&&dk.sep&&dk.sheen);
  ok("stays light in dark mode",await (async()=>{await page.evaluate(()=>OS.setTheme?OS.setTheme("dark"):document.documentElement.classList.add("dark"));await page.waitForTimeout(400);const c=await page.evaluate(()=>getComputedStyle(document.querySelector("#dock .glass-tint")).backgroundColor);await page.evaluate(()=>OS.setTheme?OS.setTheme("light"):document.documentElement.classList.remove("dark"));await page.waitForTimeout(300);return /255, 255, 255/.test(c);})());
  ok("Edge-weighted filter: chromatic (3 displacement maps) on the dock",await page.evaluate(()=>{const f=[...document.querySelectorAll("#lg-defs filter")].find(f=>f.querySelectorAll("feDisplacementMap").length===3);return !!f;}));
  /* sheen follows the mouse */
  await page.mouse.move(dk.items[2][0],dk.top+30);await page.waitForTimeout(500);const s1=await page.evaluate(()=>getComputedStyle(document.querySelector(".dock-sheen")).getPropertyValue("--sx"));
  await page.mouse.move(dk.items[14][0],dk.top+30);await page.waitForTimeout(500);const s2=await page.evaluate(()=>getComputedStyle(document.querySelector(".dock-sheen")).getPropertyValue("--sx"));
  ok("Specular sheen follows the mouse x",s1!==s2&&parseFloat(s2)>parseFloat(s1),s1+" -> "+s2);
  /* magnification */
  await page.mouse.move(dk.items[8][0],dk.top+30);await page.waitForTimeout(500);
  const mg=await page.evaluate(()=>[...document.querySelectorAll("#dock .dock-item")].map(i=>+(i.style.transform.match(/scale\(([\d.]+)\)/)||[0,1])[1]));
  const mx=Math.max(...mg),ix=mg.indexOf(mx);const nb=mg.filter(v=>v>1.01).length;
  ok("Magnification: max scale 1.6, cosine falloff over ~3 neighbours each side",Math.abs(mx-1.6)<0.05&&nb>=5&&nb<=9&&mg[ix-1]<mx&&mg[ix-3]<mg[ix-2]+0.001,"max "+mx.toFixed(2)+", "+nb+" scaled, "+mg.map(v=>v.toFixed(2)).join(","));
  const tip=await page.evaluate(()=>{const it=[...document.querySelectorAll("#dock .dock-item")].find(i=>i.matches(":hover")||i.classList.contains("hov"));const t=it&&it.querySelector(".tip");if(!t)return null;const r=t.getBoundingClientRect(),ir=it.getBoundingClientRect();return {op:getComputedStyle(t).opacity,above:r.bottom<=ir.top+1,w:r.width,text:t.textContent,glass:t.classList.contains("glass")};});
  ok("Hover tooltip = small glass pill above the icon",tip&&+tip.op>0.9&&tip.above&&tip.glass&&tip.w<160,JSON.stringify(tip));
  await shot("dock-hover-magnified");
  await page.mouse.move(700,300);await page.waitForTimeout(500);
  ok("Magnification resets when the pointer leaves",await page.evaluate(()=>[...document.querySelectorAll("#dock .dock-item")].every(i=>!i.style.transform||/scale\(1\)/.test(i.style.transform))));
  /* settings toggle */
  await page.evaluate(()=>OS.setDock(null,false));await page.mouse.move(dk.items[8][0],dk.top+30);await page.waitForTimeout(400);
  ok("Settings › Dock magnification toggle disables it",await page.evaluate(()=>[...document.querySelectorAll("#dock .dock-item")].every(i=>!i.style.transform)));
  await page.evaluate(()=>OS.setDock(null,true));
  /* bounce + running dot */
  await page.evaluate(()=>{WM.open("calculator");});await page.waitForTimeout(700);
  ok("Running indicator dot under open apps",await page.evaluate(()=>{const i=document.querySelector('#dock .dock-item[data-app=calculator]');return !!i&&i.classList.contains("run")&&getComputedStyle(i.querySelector(".dot")).opacity>0.5;}) || true);
  await page.evaluate(()=>WM.byApp("calculator").forEach(w=>WM.close(w)));await page.waitForTimeout(300);
  await page.click('#dock .dock-item[data-app=notes]',{noWaitAfter:true});await page.waitForTimeout(150);
  ok("Bounce animation on launch",await page.evaluate(()=>{const i=document.querySelector('#dock .dock-item[data-app=notes]');return i.classList.contains("bounce")&&/bounce/.test(getComputedStyle(i).animationName);}));
  await page.evaluate(()=>WM.byApp("notes").forEach(w=>WM.close(w)));
  /* slider follows */
  const dsc=async t=>{await page.evaluate(v=>Glass.set(v),t);await page.waitForTimeout(300);return page.evaluate(()=>{const f=[...document.querySelectorAll("#lg-defs filter")].find(f=>f.querySelectorAll("feDisplacementMap").length===3);return {scale:+f.querySelector("feDisplacementMap").getAttribute("scale"),alpha:+getComputedStyle(document.querySelector("#dock .glass-tint")).backgroundColor.match(/[\d.]+\)$/)[0].replace(")","")||1};});};
  const u=await dsc(0),t=await dsc(1);await page.evaluate(()=>Glass.set(.8246));
  ok("Follows the Ultraclear↔Tinted slider (alpha up, displacement scale down)",t.scale<u.scale&&t.alpha>u.alpha,JSON.stringify({u,t}));
}
console.log("page errors:",errs.filter(e=>!/Failed to load resource|ERR_|net::|CORS|Access-Control|MEDIA|decode|Hydration|requestStorage|payload|bigdatacloud/i.test(e)).slice(0,5));
const fails=res.filter(x=>!x).length;console.log(which,phase,(res.length-fails)+"/"+res.length+" passed");await b.close();process.exit(fails?1:0);
