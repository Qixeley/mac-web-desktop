// Icon grid: every dock + Launchpad icon's opaque bounding box (alpha>128) must be within 3% of the median.
import {boot,sfx} from "./h.mjs";
const which=process.argv[2]||"chromium";const S=sfx(which);const res=[];
const ok=(n,p,d="")=>{res.push(!!p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const {b,page,errs}=await boot(which,{});
await page.evaluate(()=>document.querySelectorAll(".banner").forEach(x=>x.remove()));
const measure=sel=>page.evaluate(async sel=>{
  const imgs=[...document.querySelectorAll(sel)].filter(i=>i.tagName==="IMG"&&i.naturalWidth>=128&&i.getBoundingClientRect().width>30);const out=[];
  for(const im of imgs){await im.decode().catch(()=>{});
    const c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext("2d");g.drawImage(im,0,0);
    const d=g.getImageData(0,0,c.width,c.height).data;let x0=c.width,y0=c.height,x1=-1,y1=-1;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){if(d[(y*c.width+x)*4+3]>128){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}}
    const r=im.getBoundingClientRect();const cs=getComputedStyle(im);
    out.push({src:im.src.split("/").pop(),nw:c.width,bw:(x1+1-x0)/c.width,bh:(y1+1-y0)/c.height,rw:Math.round(r.width),rh:Math.round(r.height),fit:cs.objectFit});}
  return out;},sel);
const check=(label,list)=>{
  const med=a=>{const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)];};
  list.forEach(i=>i.big=Math.max(i.bw,i.bh));const mw=med(list.map(i=>i.big)),mh=mw;
  const bad=list.filter(i=>Math.abs(i.big-mw)/mw>.03);
  ok(label+": "+list.length+" icons, larger side of the opaque bbox within 3% of median ("+mw.toFixed(3)+")",list.length>5&&!bad.length,bad.map(i=>i.src+" "+i.big.toFixed(3)).join(", "));
  const boxes=new Set(list.map(i=>i.rw+"x"+i.rh));
  ok(label+": all rendered in identically sized boxes with object-fit: contain",boxes.size===1&&list.every(i=>i.fit==="contain"),[...boxes].join(",")+" "+[...new Set(list.map(i=>i.fit))].join(","));
};
const dock=await measure("#dock .dock-item img");
check("Dock",dock);
await page.screenshot({path:"/workspace/macweb/shots/dock-after"+S+".png",clip:{x:0,y:790,width:1440,height:110}});
await page.screenshot({path:"/workspace/macweb/shots/doom-dock"+S+".png",clip:{x:0,y:790,width:1440,height:110}});
await page.evaluate(()=>OS.launchpad(true));await page.waitForTimeout(900);
const lp=await measure("#launchpad .lp-ic img");
check("Launchpad",lp);
await page.screenshot({path:"/workspace/macweb/shots/launchpad-grid"+S+".png"});
console.log(which+": "+res.filter(Boolean).length+"/"+res.length+" passed");await b.close();process.exit(res.every(Boolean)?0:1);
