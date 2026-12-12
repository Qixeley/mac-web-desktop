// Window manager: drag, toolbar drag, edge tiling + preview, restore on drag-away, zoom, resize handles, z-order, iframe shield, menubar clamp.
import {boot,sfx} from "./h.mjs";
const which=process.argv[2]||"chromium";const S=sfx(which);const res=[];
const ok=(n,p,d="")=>{res.push(!!p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const {b,page,errs}=await boot(which,{});
await page.evaluate(()=>document.querySelectorAll(".banner").forEach(x=>x.remove()));
const OUT="/workspace/macweb/shots/";
const R=sel=>page.evaluate(s=>{const e=document.querySelector(s);const r=e.getBoundingClientRect();return {l:Math.round(r.left),t:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)};},sel);
const [VW,VH]=await page.evaluate(()=>[innerWidth,innerHeight]);
const drag=async(x0,y0,x1,y1,{hold=false,steps=12}={})=>{await page.mouse.move(x0,y0);await page.mouse.down();await page.mouse.move(x1,y1,{steps});if(!hold)await page.mouse.up();};
await page.evaluate(()=>{WM.open("notes");});await page.waitForTimeout(500);
const win='.window[data-app=notes]';
let r0=await R(win);const tbPt=async()=>{const t=await R(win+" .titlebar");return [t.l+t.w/2+60,t.t+12];};
let [tx,ty]=await tbPt();
await drag(tx,ty,tx+140,ty+90);await page.waitForTimeout(300);
let r1=await R(win);
ok("Drag by the title bar moves the window",Math.abs(r1.l-r0.l-140)<4&&Math.abs(r1.t-r0.t-90)<4,JSON.stringify([r0,r1]));
/* menu bar clamp */
[tx,ty]=await tbPt();await drag(tx,ty,tx,0,{steps:20});await page.waitForTimeout(250);
const rc=await R(win);ok("Cannot be dragged under the menu bar (top >= 26px)",rc.t>=26&&rc.t<40,JSON.stringify(rc));
/* iframe shield */
await page.evaluate(()=>{const f=document.createElement("iframe");f.id="shield";f.src="about:blank";document.querySelector(".window[data-app=notes] .win-body").append(f);});
[tx,ty]=await tbPt();await page.mouse.move(tx,ty);await page.mouse.down();await page.mouse.move(tx+30,ty+30,{steps:5});
const pe=await page.evaluate(()=>getComputedStyle(document.getElementById("shield")).pointerEvents);await page.mouse.up();
ok("iframes get pointer-events:none while dragging",pe==="none",pe);
const pe2=await page.evaluate(()=>getComputedStyle(document.getElementById("shield")).pointerEvents);ok("...and get them back afterwards",pe2!=="none",pe2);
await page.evaluate(()=>document.getElementById("shield").remove());
/* tile left with preview */
let before=await R(win);[tx,ty]=await tbPt();
await drag(tx,ty,3,300,{hold:true,steps:15});await page.waitForTimeout(450);
const pv=await page.evaluate(()=>{const p=document.getElementById("tile-preview");if(!p)return null;const r=p.getBoundingClientRect();return {op:+getComputedStyle(p).opacity,l:Math.round(r.left),w:Math.round(r.width),glass:p.classList.contains("glass"),bg:!!p.querySelector(".glass-bg")};});
ok("Glass tile preview appears at the left edge (left half)",pv&&pv.op>.9&&pv.l<=8&&Math.abs(pv.w-(VW-18)/2)<4&&pv.glass,JSON.stringify(pv));
await page.screenshot({path:OUT+"wm-tile-preview"+S+".png"});
await page.mouse.up();await page.waitForTimeout(500);
let tl=await R(win);ok("Release tiles to the left half",tl.l<=8&&Math.abs(tl.w-(VW-18)/2)<4&&tl.h>500,JSON.stringify(tl));
await page.screenshot({path:OUT+"wm-tiled-left"+S+".png"});
/* drag away restores size */
[tx,ty]=await tbPt();await drag(tx,ty,tx+260,ty+60,{hold:true});await page.waitForTimeout(250);
const ra=await R(win);ok("Dragging a tiled window away restores its previous size",Math.abs(ra.w-before.w)<4&&Math.abs(ra.h-before.h)<4,JSON.stringify({before,ra}));
await page.screenshot({path:OUT+"wm-drag-restore"+S+".png"});await page.mouse.up();await page.waitForTimeout(200);
/* right half */
[tx,ty]=await tbPt();await drag(tx,ty,VW-2,300,{steps:15});await page.waitForTimeout(500);
let tr=await R(win);ok("Drag to the right edge tiles to the right half",tr.l>VW/2-10&&Math.abs(tr.w-(VW-18)/2)<4,JSON.stringify(tr));
/* top edge fills */
[tx,ty]=await tbPt();await drag(tx,ty,640,2,{hold:true,steps:15});await page.waitForTimeout(400);
const pm=await page.evaluate(()=>document.getElementById("tile-preview").dataset.mode);await page.mouse.up();await page.waitForTimeout(500);
let tf=await R(win);ok("Drag to the top edge fills the screen (preview + result)",pm==="full"&&tf.w>=VW-20&&tf.t<=40,pm+" "+JSON.stringify(tf));
await page.screenshot({path:OUT+"wm-tiled-full"+S+".png"});
/* dblclick title zoom (restores), green button fills */
[tx,ty]=await tbPt();await page.mouse.dblclick(tx,ty);await page.waitForTimeout(500);
let dz=await R(win);ok("Double-clicking the title bar un-zooms a zoomed window",dz.w<tf.w-40,JSON.stringify(dz));
[tx,ty]=await tbPt();await page.mouse.dblclick(tx,ty);await page.waitForTimeout(500);
dz=await R(win);ok("Double-clicking the title bar zooms (fills the work area)",dz.w>=VW-20&&dz.h>600,JSON.stringify(dz));
await page.click(win+" .lights .z");await page.waitForTimeout(500);dz=await R(win);ok("Green button toggles back",dz.w<VW-60,JSON.stringify(dz));
await page.click(win+" .lights .z");await page.waitForTimeout(500);dz=await R(win);ok("Green button fills the screen",dz.w>=VW-20&&dz.h>600,JSON.stringify(dz));
await page.click(win+" .lights .z");await page.waitForTimeout(500);
/* resize handles */
const handles=["n","s","e","w","ne","nw","se","sw"],cursors={n:"ns-resize",s:"ns-resize",e:"ew-resize",w:"ew-resize",ne:"nesw-resize",sw:"nesw-resize",nw:"nwse-resize",se:"nwse-resize"};
await page.evaluate(()=>{const e=document.querySelector(".window[data-app=notes]");e.style.left="300px";e.style.top="150px";e.style.width="600px";e.style.height="420px";});
for(const d of handles){
  const a=await R(win);const hr=await R(win+" .rz."+d);const cur=await page.evaluate(s=>getComputedStyle(document.querySelector(s)).cursor,win+" .rz."+d);
  const dx=d.includes("e")?40:d.includes("w")?-40:0,dy=d.includes("s")?30:d.includes("n")?-30:0;
  await drag(hr.l+hr.w/2,hr.t+hr.h/2,hr.l+hr.w/2+dx,hr.t+hr.h/2+dy,{steps:6});await page.waitForTimeout(120);
  const c=await R(win);
  const exp={w:a.w+(d.includes("e")?40:d.includes("w")?40:0),h:a.h+(d.includes("s")?30:d.includes("n")?30:0)};
  ok("Resize from "+d.toUpperCase()+" edge/corner ("+cur+")",cur===cursors[d]&&Math.abs(c.w-exp.w)<3&&Math.abs(c.h-exp.h)<3&&(!d.includes("w")||Math.abs(c.l-(a.l-40))<3)&&(!d.includes("n")||Math.abs(c.t-(a.t-30))<3),JSON.stringify({a,c}));
}
/* click to front */
await page.evaluate(()=>{WM.open("calculator");});await page.waitForTimeout(500);
const zs=()=>page.evaluate(()=>({n:+document.querySelector(".window[data-app=notes]").style.zIndex,c:+document.querySelector(".window[data-app=calculator]").style.zIndex}));
let z0=await zs();const nr=await R(win);const cr=await R(".window[data-app=calculator]");
let px=nr.l+10,py=nr.t+nr.h-10;
const covered=await page.evaluate(([x,y])=>document.elementFromPoint(x,y).closest(".window").dataset.app,[px,py]);
if(covered==="notes"){await page.mouse.click(px,py);await page.waitForTimeout(150);}else{await page.mouse.click(nr.l+nr.w-12,nr.t+nr.h/2);}
await page.evaluate(()=>{});z0=await zs();
ok("Clicking a window brings it to the front",z0.n>z0.c,JSON.stringify(z0));
/* Safari toolbar drag */
await page.evaluate(()=>{WM.open("safari");});await page.waitForTimeout(1200);
const sw='.window[data-app=safari]';const s0=await R(sw);const tb=await R(sw+" .titlebar");
const gap=await page.evaluate(()=>{const t=document.querySelector(".window[data-app=safari] .titlebar").getBoundingClientRect();const pills=[...document.querySelectorAll(".window[data-app=safari] .sf-pill")].map(p=>p.getBoundingClientRect());for(let x=t.left+90;x<t.right-20;x+=4){const y=t.top+23;if(!pills.some(p=>x>=p.left&&x<=p.right)&&!document.elementFromPoint(x,y).closest("button,input"))return x;}return null;});
let sd=null;
if(gap!=null){await drag(gap,tb.t+23,gap+80,tb.t+83);await page.waitForTimeout(250);const s1=await R(sw);sd=s1.l-s0.l;ok("Safari toolbar: dragging empty toolbar space moves the window",Math.abs(sd-80)<4&&Math.abs(s1.t-s0.t-60)<4,JSON.stringify([s0,s1]));}
else ok("Safari toolbar has an empty gap to grab",false);
const s2=await R(sw);const tab=await R(sw+" .sf-tabs");
await drag(tab.l+tab.w-30,tab.t+tab.h/2,tab.l+tab.w-30,tab.t+tab.h/2+70);await page.waitForTimeout(250);const s3=await R(sw);
ok("Safari tab bar: dragging empty tab-bar space moves the window",Math.abs(s3.t-s2.t-70)<4,JSON.stringify([s2,s3]));
await page.screenshot({path:OUT+"wm-safari-windows"+S+".png"});
console.log("page errors:",errs.filter(e=>!/Failed to load resource|ERR_|net::|CORS|Access-Control|MEDIA|decode|requestStorage|payload|bigdatacloud/i.test(e)).slice(0,5));
const f=res.filter(x=>!x).length;console.log(which,(res.length-f)+"/"+res.length+" passed");await b.close();process.exit(f?1:0);
