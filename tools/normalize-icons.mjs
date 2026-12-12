// Normalize every PNG in assets/icons/ to Apple's macOS icon grid:
//   1024 canvas, 824x824 squircle centered (100px padding), drop shadow kept.
// Full-bleed squircles/squares are masked to the macOS squircle first. Output: assets/icons/<name>.png (256) and assets/icons/512/<name>.png (512).
// Usage: node tools/normalize-icons.mjs [--src DIR] [--dry]
import sharp from "sharp";
import fs from "fs";
import path from "path";

const args=process.argv.slice(2);
const SRC=args.includes("--src")?args[args.indexOf("--src")+1]:"/workspace/iconwork/icons-orig";
const OUT=path.resolve("assets/icons");
const CANVAS=1024, BODY=824, OFF=(CANVAS-BODY)/2;
const RADIUS=Math.round(BODY*185/824); // ~185/824

// macOS squircle mask (superellipse n≈5 approximates Apple's continuous corner; plain rounded-rect radius 185/824 is close)
function squircleMask(size,inset=0){
  const m=Buffer.alloc(size*size);const n=5;const a=(size-2*inset)/2;const c=size/2;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    // 4x4 supersampling
    let cov=0;
    for(let sy=0;sy<4;sy++)for(let sx=0;sx<4;sx++){
      const px=Math.abs(x+(sx+.5)/4-c)/a, py=Math.abs(y+(sy+.5)/4-c)/a;
      if(Math.pow(px,n)+Math.pow(py,n)<=1)cov++;
    }
    m[y*size+x]=Math.round(cov/16*255);
  }
  return m;
}

async function raw(file){const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});return {data,w:info.width,h:info.height};}
function bbox(d,w,h,thr,box){
  let x0=w,y0=h,x1=-1,y1=-1;
  const [bx0,by0,bx1,by1]=box||[0,0,w,h];
  for(let y=by0;y<by1;y++)for(let x=bx0;x<bx1;x++){if(d[(y*w+x)*4+3]>thr){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}}
  return x1<0?null:{x0,y0,x1:x1+1,y1:y1+1,w:x1+1-x0,h:y1+1-y0};
}
const A=(d,w,x,y)=>d[(y*w+x)*4+3];

function applyMask(d,w,h,mask,mw,ox,oy){ // multiply alpha by mask placed at ox,oy
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const mx=x-ox,my=y-oy;let mv=0;
    if(mx>=0&&my>=0&&mx<mw&&my<mw)mv=mask[my*mw+mx];
    const i=(y*w+x)*4+3;d[i]=Math.round(d[i]*mv/255);
  }
}

// Sources: every PNG in SRC, except *-user-ref.png. A user-supplied <name>-user-ref.png kept in assets/icons/ is the source of truth for <name>.png
// (it is read from OUT, never overwritten or deleted, and replaces the SRC version of that icon).
const refs=new Map(fs.readdirSync(OUT).filter(f=>/-user-ref\.png$/.test(f)).map(f=>[f.replace(/-user-ref\.png$/,".png"),path.join(OUT,f)]));
const names=new Set(fs.readdirSync(SRC).filter(f=>f.endsWith(".png")&&!/-user-ref\.png$/.test(f)));
for(const k of refs.keys())names.add(k);
const files=[...names].sort();
const srcPath=f=>refs.get(f)||path.join(SRC,f);
fs.mkdirSync(path.join(OUT,"512"),{recursive:true});
const maskBody=squircleMask(BODY);
const report=[];
for(const f of files){
  const {data,w,h}=await raw(srcPath(f));
  const solid=bbox(data,w,h,128);
  if(!solid){console.log("skip empty",f);continue;}
  // full-bleed: opaque pixels reach the canvas edges (mid-edge alpha high)
  const edge=Math.max(A(data,w,0,h>>1),A(data,w,w-1,h>>1),A(data,w,w>>1,0),A(data,w,w>>1,h-1));
  const fullBleed=edge>100&&solid.w>=w*0.97&&solid.h>=h*0.97;
  let img=Buffer.from(data), W=w, H=h;
  let body;
  if(fullBleed){
    // mask to squircle inscribed in the image (square sources)
    const side=Math.min(w,h);const m=squircleMask(side);
    applyMask(img,w,h,m,side,Math.round((w-side)/2),Math.round((h-side)/2));
    body={x0:Math.round((w-side)/2),y0:Math.round((h-side)/2),w:side,h:side};
  }else{
    body=solid;
  }
  // scale so the body maps onto the 824 grid (uniform; body may be non-square -> fit the larger side)
  const scale=BODY/Math.max(body.w,body.h);
  const scaledW=Math.max(1,Math.round(W*scale)), scaledH=Math.max(1,Math.round(H*scale));
  const resized=await sharp(img,{raw:{width:W,height:H,channels:4}}).resize(scaledW,scaledH,{kernel:"lanczos3",fit:"fill"}).raw().toBuffer();
  // body centre in scaled coords
  const bcx=(body.x0+body.w/2)*scale, bcy=(body.y0+body.h/2)*scale;
  let left=Math.round(CANVAS/2-bcx), top=Math.round(CANVAS/2-bcy);
  // compose onto transparent 1024 canvas (crop if scaled image extends outside)
  const canvas=Buffer.alloc(CANVAS*CANVAS*4);
  for(let y=0;y<scaledH;y++){const ty=y+top;if(ty<0||ty>=CANVAS)continue;
    for(let x=0;x<scaledW;x++){const tx=x+left;if(tx<0||tx>=CANVAS)continue;
      const s=(y*scaledW+x)*4,t=(ty*CANVAS+tx)*4;canvas[t]=resized[s];canvas[t+1]=resized[s+1];canvas[t+2]=resized[s+2];canvas[t+3]=resized[s+3];}}
  if(fullBleed){
    // add a soft drop shadow like the macOS template (the source had none)
    const sh=Buffer.alloc(CANVAS*CANVAS*4);
    for(let y=0;y<BODY;y++)for(let x=0;x<BODY;x++){const a=maskBody[y*BODY+x];const t=((y+OFF+10)*CANVAS+(x+OFF))*4;sh[t]=0;sh[t+1]=0;sh[t+2]=0;sh[t+3]=Math.round(a*0.30);}
    const blurred=await sharp(sh,{raw:{width:CANVAS,height:CANVAS,channels:4}}).blur(9).raw().toBuffer();
    // shadow under the icon
    for(let i=0;i<CANVAS*CANVAS;i++){const t=i*4;const sa=blurred[t+3]/255,ia=canvas[t+3]/255;const oa=ia+sa*(1-ia);
      if(oa>0){for(let k=0;k<3;k++)canvas[t+k]=Math.round((canvas[t+k]*ia+0*sa*(1-ia))/oa);}
      canvas[t+3]=Math.round(oa*255);}
  }
  const base=sharp(canvas,{raw:{width:CANVAS,height:CANVAS,channels:4}});
  const name=f;
  await base.clone().resize(512,512,{kernel:"lanczos3"}).png({compressionLevel:9}).toFile(path.join(OUT,"512",name));
  await base.clone().resize(256,256,{kernel:"lanczos3"}).png({compressionLevel:9}).toFile(path.join(OUT,name));
  report.push({f,fullBleed,body:[body.w,body.h]});
}
for(const r of report)console.log(r.f.padEnd(24),r.fullBleed?"full-bleed -> masked":"",r.body.join("x"));
console.log(report.length,"icons normalized");
