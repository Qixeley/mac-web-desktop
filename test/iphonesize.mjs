// iPhone Mirroring: window sized to the connected phone (model + stream aspect), borderless look, hover controls.
// Loopback: a second page plays the phone with a canvas stream at the model's resolution and a hello name/size. Usage: node test/iphonesize.mjs [chromium|webkit]
import {boot,sfx} from "./h.mjs";
const which=process.argv[2]||"chromium";const S=sfx(which);const res=[];
const ok=(n,p,d="")=>{res.push(!!p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const {b,ctx,page,errs}=await boot(which,{});
await page.evaluate(()=>document.querySelectorAll(".banner").forEach(x=>x.remove()));
const OUT="/workspace/macweb/shots/";const win='.window[data-app=iphone-mirroring]';
const geo=()=>page.evaluate(()=>{const e=document.querySelector('.window[data-app=iphone-mirroring]');const r=e.getBoundingClientRect();const v=e.querySelector("video").getBoundingClientRect();const cs=getComputedStyle(e);
  const tb=e.querySelector(".titlebar");const tcs=getComputedStyle(tb);const lights=[...e.querySelectorAll(".lights i")].map(i=>+getComputedStyle(i.parentElement.parentElement).opacity);
  return {l:r.left,t:r.top,w:r.width,h:r.height,vw:v.width,vh:v.height,radius:parseFloat(cs.borderTopLeftRadius),shadow:cs.boxShadow,tbOp:+tcs.opacity,tbBottom:tb.getBoundingClientRect().bottom,model:e.dataset.model||"",
    video:[e.querySelector("video").videoWidth,e.querySelector("video").videoHeight],cls:e.className};});
const work=()=>page.evaluate(()=>{const d=document.getElementById("dock").getBoundingClientRect();return {t:34,b:d.top-8,h:d.top-8-34,iw:innerWidth};});
await page.evaluate(()=>WM.open("iphone-mirroring"));await page.waitForTimeout(800);
let g=await geo();const W0=await work();
ok("Default window is centered on the desktop",Math.abs((g.l+g.w/2)-W0.iw/2)<3,JSON.stringify([g.l,g.w,W0.iw]));
ok("At rest: no visible title bar / traffic lights",g.tbOp===0,String(g.tbOp));
ok("No thick dark bezel: shadow is a thin light rim + soft shadow",/rgba\(255, 255, 255/.test(g.shadow)&&!/0px 0px 0px 7px/.test(g.shadow),g.shadow.slice(0,160));
const menu0=await page.evaluate(()=>[...document.querySelectorAll("#menubar .mb-item, #menubar .mb-title, .menubar .mb-item")].map(e=>e.textContent.trim()).filter(Boolean));
ok("Menu bar shows iPhone Mirroring with File, Edit, View, Window, Help",menu0[0]==="iPhone Mirroring"&&["File","Edit","View","Window","Help"].every(m=>menu0.includes(m))&&!menu0.includes("Go"),menu0.join("|"));

// phone simulator
console.log("pages",ctx.pages().length);const phone=await ctx.newPage();phone.on("console",m=>console.log("PHONE LOG",m.text().slice(0,150)));phone.on("crash",()=>console.log("PHONE CRASH"));phone.on("close",()=>console.log("PHONE CLOSED"));await phone.goto(page.url().split("?")[0].replace(/\/$/,"")+"/api/health").catch(e=>console.log("GOTO ERR",e.message.slice(0,200)));console.log("phone url",phone.url(),phone.isClosed());try{await phone.evaluate(()=>{window.startPhone=1;});console.log("probe ok",phone.isClosed());}catch(e){console.log("probe err",e.message.slice(0,200));}
try{await phone.evaluate(()=>{
  window.startPhone=(code,name,cw,ch)=>new Promise(res=>{
    const cv=document.createElement("canvas");cv.width=cw;cv.height=ch;document.body.append(cv);const g=cv.getContext("2d");let f=0;
    const draw=()=>{f++;const W=cv.width,H=cv.height;const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,"#1f7ae0");gr.addColorStop(1,"#7b3fe4");g.fillStyle=gr;g.fillRect(0,0,W,H);
      const u=Math.min(W,H)/360;
      g.fillStyle="#fff";g.font="600 "+Math.round(17*u)+"px sans-serif";g.fillText("9:41",22*u,34*u);g.textAlign="right";g.fillText("●●● ▮",W-18*u,34*u);g.textAlign="left";
      if(H>W){g.fillStyle="#000";g.beginPath();g.arc(W/2,24*u,9*u,0,7);g.fill();}
      g.fillStyle="#fff";g.font="700 "+Math.round(30*u)+"px sans-serif";g.textAlign="center";g.fillText(name,W/2,H*0.2);g.font=Math.round(15*u)+"px sans-serif";g.fillText(cw+"×"+ch+" loopback",W/2,H*0.2+26*u);g.textAlign="left";
      for(let i=0;i<16;i++){g.fillStyle=["#ff5f57","#febc2e","#28c840","#0a84ff"][i%4];const s=Math.min(W,H)*0.17;g.beginPath();g.roundRect(W*0.08+(i%4)*W*0.225,H*0.32+Math.floor(i/4)*H*0.12,s,s,12);g.fill();}
      g.fillStyle="rgba(255,255,255,.45)";g.beginPath();g.roundRect(W*0.33,H-16*u,W*0.34,5*u,3);g.fill();};
    draw();setInterval(draw,33);
    const ws=new WebSocket("ws://"+location.host+"/rp");const pc=new RTCPeerConnection({iceServers:[]});window.__pc=pc;
    const stream=cv.captureStream(30);console.log("captured");stream.getTracks().forEach(t=>pc.addTrack(t,stream));
    console.log("before dc");const dc=pc.createDataChannel("input"),fast=pc.createDataChannel("input-fast",{ordered:false,maxRetransmits:0});window.__dc=dc;window.__rx=[];
    dc.onmessage=e=>{try{window.__rx.push(JSON.parse(e.data));}catch(x){}};
    dc.onopen=()=>{console.log("dc open");dc.send(JSON.stringify({t:"hello",name,codecs:["h264"],w:cw,h:ch,rot:0}));setInterval(()=>{if(dc.readyState==="open")dc.send(JSON.stringify({t:"stats",fps:60,bitrate:22000000,tempC:36,battery:88,w:cv.width,h:cv.height,rot:0}));},700);res(true);};
    pc.onicecandidate=e=>{if(e.candidate)ws.send(JSON.stringify({type:"ice",candidate:e.candidate.toJSON()}));};
    console.log("before ws");ws.onopen=()=>ws.send(JSON.stringify({type:"pair",code,role:"phone"}));
    ws.onmessage=async e=>{console.log("ws msg",e.data.slice(0,80));const m=JSON.parse(e.data);
      if(m.type==="peer-joined"&&!window.__offered){window.__offered=1;await pc.setLocalDescription(await pc.createOffer());ws.send(JSON.stringify({type:"offer",sdp:pc.localDescription.sdp}));}
      else if(m.type==="answer")await pc.setRemoteDescription({type:"answer",sdp:m.sdp});
      else if(m.type==="ice"&&m.candidate)try{await pc.addIceCandidate(m.candidate);}catch(x){}};
    window.rotatePhone=()=>{const c=document.createElement("canvas");}; 
  });
});}catch(e){console.log("DEFINE ERR",e.message.slice(0,300),phone.isClosed());}
console.log("after define",phone.isClosed(),JSON.stringify(await phone.evaluate(()=>[window.__mark,typeof window.startPhone,location.href]).catch(e=>"ERR "+e.message.slice(0,80))));
async function connectAs(code,name,cw,ch){console.log("connectAs enter",phone.isClosed());
  await phone.evaluate(()=>{window.__offered=0;}).catch(e=>console.log("OFFERED ERR",e.message.slice(0,200)));console.log("after offered",phone.isClosed());
  phone.evaluate(([c,n,w,h])=>window.startPhone(c,n,w,h),[code,name,cw,ch]).catch(e=>console.log("START ERR",e.message.slice(0,300)));await page.waitForTimeout(700);
  await page.evaluate(c=>{const w=WM.byApp("iphone-mirroring")[0];w.ipm.save({sig:"own",ws:"",localOnly:true});w.ipm.connect(c);},code);
  await page.waitForFunction(()=>{const v=document.querySelector('.window[data-app=iphone-mirroring] video');return v&&v.videoWidth>0&&!v.paused;},null,{timeout:20000}).catch(()=>{});
  await page.waitForTimeout(1200);
}
const results={};
if(which==="webkit"){
  console.log("webkit: loopback WebRTC stream not testable (Playwright WebKit crashes on canvas.captureStream encoding); geometry checks skipped");
}else{
  await connectAs("515151","Galaxy S26",540,1170);
  const s26=await geo();results.s26=s26;const wa=await work();
  await page.mouse.move(5,400);await page.waitForTimeout(400);
  await page.screenshot({path:OUT+"remoteplay-s26"+S+".png"});
  ok("S26 detected from the phone name",s26.model==="Galaxy S26",s26.model);
  ok("S26 window matches the stream aspect (540x1170)",Math.abs(s26.w/s26.h-540/1170)<.012,JSON.stringify([s26.w,s26.h,s26.w/s26.h]));
  ok("Stream fills the window edge to edge",Math.abs(s26.vw-s26.w)<2&&Math.abs(s26.vh-s26.h)<2,JSON.stringify([s26.vw,s26.vh,s26.w,s26.h]));
  ok("S26 window is centered",Math.abs(s26.l+s26.w/2-wa.iw/2)<3&&s26.t>=wa.t-1,JSON.stringify([s26.l,s26.t]));
  ok("At rest while streaming: hover strip hidden",s26.tbOp===0,String(s26.tbOp));
  // hover
  await page.mouse.move(s26.l+s26.w/2,s26.t+10);await page.waitForTimeout(450);
  const hv=await geo();
  ok("Hover near the top edge shows the glass control strip ABOVE the screen",hv.tbOp>.9&&hv.tbBottom<=hv.t+1,JSON.stringify([hv.tbOp,hv.tbBottom,hv.t]));
  const ctl=await page.evaluate(()=>[...document.querySelectorAll('.window[data-app=iphone-mirroring] .titlebar .ipm-btn')].map(b=>b.title));
  ok("Hover strip has traffic lights + Home / App Switcher / rotate",await page.evaluate(()=>document.querySelectorAll('.window[data-app=iphone-mirroring] .lights i').length===3)&&ctl.some(t=>/Home/.test(t))&&ctl.some(t=>/Switcher/.test(t))&&ctl.some(t=>/Rotate/.test(t)),ctl.join("|"));
  await page.screenshot({path:OUT+"remoteplay-hover"+S+".png"});
  // drag from hover zone strip
  const before=await geo();const gx=await page.evaluate(()=>{const tb=document.querySelector(".window[data-app=iphone-mirroring] .titlebar");const r=tb.getBoundingClientRect();for(let x=r.left+4;x<r.right-4;x+=3){const e=document.elementFromPoint(x,r.top+r.height/2);if(e&&!e.closest("button,.lights"))return x;}return r.left+r.width/2;});await page.mouse.move(gx,hv.t-24);await page.mouse.down();await page.mouse.move(gx+90,hv.t-24+20,{steps:8});await page.mouse.up();await page.waitForTimeout(300);
  const dragged=await geo();
  ok("Dragging from the hover strip moves the window",Math.abs(dragged.l-before.l-90)<5,JSON.stringify([before.l,dragged.l]));
  await page.mouse.move(5,400);await page.waitForTimeout(500);
  ok("Strip hides again after the pointer leaves",((await geo()).tbOp)===0);

  // switch to S26 Ultra: disconnect and reconnect
  const recon=async(code,name,cw,ch)=>{await page.evaluate(()=>WM.byApp("iphone-mirroring")[0].ipm.disconnect());await page.waitForTimeout(400);await phone.evaluate(()=>{try{window.__pc.close();}catch(e){}});await connectAs(code,name,cw,ch);};
  await recon("525252","Galaxy S26 Ultra",720,1560);
  const ult=await geo();results.ultra=ult;
  await page.mouse.move(5,400);await page.waitForTimeout(400);
  await page.screenshot({path:OUT+"remoteplay-s26-ultra"+S+".png"});
  ok("S26 Ultra detected",ult.model==="Galaxy S26 Ultra",ult.model);
  ok("S26 Ultra window is bigger than the S26 (height ratio ~6.9/6.3)",ult.h>s26.h*1.05&&Math.abs(ult.h/s26.h-6.9/6.3)<.04,JSON.stringify([s26.h,ult.h,ult.h/s26.h]));
  ok("S26 Ultra height is ~80-85% of the work area",ult.h/(wa.h)>=.78&&ult.h/wa.h<=.87,String((ult.h/wa.h).toFixed(3)));
  ok("S26 Ultra window matches its stream aspect",Math.abs(ult.w/ult.h-720/1560)<.012,String(ult.w/ult.h));
  ok("Corner radius scales with the window and stays large",ult.radius>=30&&ult.radius>s26.radius*.9,JSON.stringify([s26.radius,ult.radius]));
  // manual resize keeps aspect
  const se=await page.evaluate(()=>{const r=document.querySelector('.window[data-app=iphone-mirroring] .rz.se').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];});
  await page.mouse.move(se[0],se[1]);await page.mouse.down();await page.mouse.move(se[0]-30,se[1]-60,{steps:6});await page.mouse.up();await page.waitForTimeout(300);
  const mr=await geo();ok("Manual resize stays locked to the aspect ratio",mr.h<ult.h-20&&Math.abs(mr.w/mr.h-720/1560)<.015,JSON.stringify([mr.w,mr.h]));
  // rotation -> landscape
  await page.evaluate(()=>WM.byApp("iphone-mirroring")[0].ipm.rotate());await page.waitForTimeout(700);
  const ls=await geo();await page.mouse.move(5,400);await page.waitForTimeout(400);
  await page.screenshot({path:OUT+"remoteplay-landscape"+S+".png"});
  ok("Rotating re-fits the window to landscape (aspect inverted, fits the work area)",ls.w>ls.h&&Math.abs(ls.w/ls.h-1560/720)<.03&&ls.h<=wa.h+2&&ls.t>=wa.t-1,JSON.stringify([ls.w,ls.h]));
  await page.evaluate(()=>WM.byApp("iphone-mirroring")[0].ipm.rotate());await page.waitForTimeout(700);
  const pr=await geo();ok("Rotating back restores portrait",pr.h>pr.w,JSON.stringify([pr.w,pr.h]));
  // unknown model fallback: aspect from stream + default size
  await recon("535353","Pixel Unknown X",600,1280);
  const un=await geo();
  ok("Unknown model: falls back to the stream aspect ratio and a default size",Math.abs(un.w/un.h-600/1280)<.012&&un.h>300&&un.model==="",JSON.stringify([un.w,un.h,un.model]));
  // receiver tuning
  const rx=await page.evaluate(()=>{const w=WM.byApp("iphone-mirroring")[0];const v=document.querySelector('.window[data-app=iphone-mirroring] video');return {hint:"playoutDelayHint" in RTCRtpReceiver.prototype,jbt:"jitterBufferTarget" in RTCRtpReceiver.prototype,pip:v.disablePictureInPicture,muted:v.defaultMuted||v.hasAttribute("muted"),auto:v.autoplay,inline:v.hasAttribute("playsinline"),qm:null};});
  ok("Video element: playsinline, muted, autoplay, disablePictureInPicture",rx.pip&&rx.muted&&rx.auto&&rx.inline,JSON.stringify(rx));
  const q=await phone.evaluate(()=>window.__rx.filter(m=>m.t==="quality"));
  ok("Quality request sent to the phone carries fps 60 and a bitrate",q.length>0&&q[0].fps===60&&q[0].bitrate>0,JSON.stringify(q[0]));
}
const ee=errs.filter(e=>!/Failed to load resource|ERR_|net::|CORS|Access-Control|MEDIA|decode|requestStorage|payload|bigdatacloud|same origin|scramjet|service worker|Cannot load/i.test(e));
ok("No page errors",!ee.length,ee.slice(0,2).join("|"));
console.log(which+": "+res.filter(Boolean).length+"/"+res.length+" passed");await b.close();process.exit(res.every(Boolean)?0:1);
