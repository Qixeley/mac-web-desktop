// iPhone Mirroring: window chrome, connect UI, and a LOOPBACK WebRTC stream: a second page plays the phone (canvas.captureStream sender,
// offer + data channels per PROTOCOL.md) and signals through the server's own /rp WebSocket.  Usage: node test/iphone.mjs [chromium|webkit]
import {boot,sfx} from "./h.mjs";
const which=process.argv[2]||"chromium";const S=sfx(which);const res=[];
const ok=(n,p,d="")=>{res.push(!!p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const {b,ctx,page,errs}=await boot(which,{});
await page.evaluate(()=>document.querySelectorAll(".banner").forEach(x=>x.remove()));
const OUT="/workspace/macweb/shots/";const hz=()=>page.evaluate(()=>{const r=document.querySelector('.window[data-app=iphone-mirroring]').getBoundingClientRect();return [r.left+r.width/2,r.top+8];});const win='.window[data-app=iphone-mirroring]';
const R=sel=>page.evaluate(s=>{const e=document.querySelector(s);const r=e.getBoundingClientRect();return {l:Math.round(r.left),t:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)};},sel);
/* --- launch points --- */
const dockIt=await page.evaluate(()=>{const i=document.querySelector('#dock .dock-item[data-app="iphone-mirroring"]');return !!i&&!!i.querySelector("img")&&/iphone-mirroring\.png/.test(i.querySelector("img").src);});
ok("Dock shows iPhone Mirroring with the user's icon",dockIt);
const lp=await page.evaluate(()=>{OS.launchpad&&OS.launchpad(true);return new Promise(r=>setTimeout(()=>{const t=[...document.querySelectorAll("#launchpad .lp-item,#launchpad [data-app]")].find(e=>(e.dataset.app||e.textContent).includes("iphone-mirroring")||/iPhone Mirroring/.test(e.textContent));r(!!t);},700));});
ok("Launchpad lists iPhone Mirroring",lp);
await page.keyboard.press("Escape");await page.waitForTimeout(400);
await page.evaluate(()=>{document.querySelector("#dock .dock-item[data-app=iphone-mirroring]").click();});await page.waitForTimeout(900);
ok("Dock click opens the window",await page.evaluate(()=>!!document.querySelector('.window[data-app="iphone-mirroring"]')));
/* --- chrome --- */
const geo=await R(win);const A=geo.w/geo.h;const A0=geo.w/(geo.h-28);
ok("Phone-shaped aspect ratio (~iPhone 17 Pro 0.46)",Math.abs(A-1206/2622)<.02,JSON.stringify(geo));
const ch=await page.evaluate(()=>{const e=document.querySelector('.window[data-app="iphone-mirroring"]');const cs=getComputedStyle(e);return {radius:cs.borderTopLeftRadius,lights:e.querySelectorAll(".lights i").length,tb:!!e.querySelector(".titlebar"),rz:e.querySelectorAll(".rz").length,island:!!e.querySelector(".ipm-island"),btns:[...e.querySelectorAll(".ipm-btn")].map(x=>x.title).slice(0,3)};});
ok("macOS chrome: traffic lights, titlebar, 8 resize handles, rounded bezel, Dynamic Island",ch.lights===3&&ch.tb&&ch.rz===8&&parseInt(ch.radius)>=14&&ch.island,JSON.stringify(ch));
ok("Hover title bar has Back / Home / App Switcher",ch.btns.join()==="Back,Home,App Switcher",ch.btns.join());
const lockUI=await page.evaluate(()=>{const e=document.querySelector('.window[data-app="iphone-mirroring"]');return {title:e.querySelector(".ipm-title").textContent,code:!!e.querySelector(".ipm-code"),btn:e.querySelector(".ipm-go").textContent,clock:!!e.querySelector(".ipm-clock").textContent};});
ok("Lock screen: 'iPhone Mirroring' + code field + Connect",lockUI.title==="iPhone Mirroring"&&lockUI.code&&lockUI.btn==="Connect"&&lockUI.clock,JSON.stringify(lockUI));
await page.mouse.move(geo.l+geo.w/2,geo.t+20);await page.waitForTimeout(400);
await page.screenshot({path:OUT+"remoteplay-lock"+S+".png"});
/* drag + resize keep aspect */
await page.mouse.move(geo.l+geo.w/2,geo.t+8);await page.waitForTimeout(350);await page.mouse.move(geo.l+geo.w*0.7,geo.t-24);await page.mouse.down();await page.mouse.move(geo.l+geo.w*0.7+120,geo.t-4,{steps:8});await page.mouse.up();await page.waitForTimeout(200);
const g2=await R(win);ok("Window drags by its (hover) title bar",Math.abs(g2.l-geo.l-120)<5,JSON.stringify([geo,g2]));
const se=await R(win+" .rz.se");await page.mouse.move(se.l+se.w/2,se.t+se.h/2);await page.mouse.down();await page.mouse.move(se.l+se.w/2-40,se.t+se.h/2-10,{steps:6});await page.mouse.up();await page.waitForTimeout(200);
const g3=await R(win);ok("Resizing keeps the phone aspect ratio",Math.abs(g3.w/(g3.h-28)-A0)<.02&&g3.w<g2.w,JSON.stringify(g3));
/* validation */
await page.evaluate(()=>{const w=WM.byApp("iphone-mirroring")[0];w.ipm.save({sig:"own",ws:"",localOnly:true});w.ipm.connect("12");});await page.waitForTimeout(200);
ok("Rejects a code that is not 6 digits",await page.evaluate(()=>/6-digit/.test(document.querySelector(".ipm-status").textContent)));
/* --- the phone simulator --- */
const phone=await ctx.newPage();await phone.goto(page.url().split("?")[0].replace(/\/$/,"")+"/api/health");
await phone.evaluate(()=>{
  window.__rx=[];window.__st={};
  window.startPhone=code=>new Promise(res=>{
    const cv=document.createElement("canvas");cv.width=360;cv.height=780;document.body.append(cv);const g=cv.getContext("2d");let f=0;
    const draw=()=>{f++;const gr=g.createLinearGradient(0,0,360,780);gr.addColorStop(0,"#1f7ae0");gr.addColorStop(1,"#7b3fe4");g.fillStyle=gr;g.fillRect(0,0,360,780);
      g.fillStyle="#fff";g.font="600 22px sans-serif";g.fillText("9:41",150,48);g.font="700 40px sans-serif";g.fillText("RemotePlay",64,150);g.font="20px sans-serif";g.fillText("loopback test stream",84,184);
      for(let i=0;i<16;i++){g.fillStyle=["#ff5f57","#febc2e","#28c840","#0a84ff"][i%4];g.beginPath();g.roundRect(30+(i%4)*80,260+Math.floor(i/4)*100,60,60,14);g.fill();}
      g.fillStyle="#fff";g.beginPath();g.arc(180+Math.sin(f/20)*110,690,16,0,7);g.fill();g.fillText("frame "+f,130,740);};
    draw();setInterval(draw,33);
    const ws=new WebSocket("ws://"+location.host+"/rp");const pc=new RTCPeerConnection({iceServers:[]});window.__pc=pc;
    const stream=cv.captureStream(30);stream.getTracks().forEach(t=>pc.addTrack(t,stream));
    const dc=pc.createDataChannel("input"),fast=pc.createDataChannel("input-fast",{ordered:false,maxRetransmits:0});window.__dc=dc;
    const on=e=>{let m;try{m=JSON.parse(e.data);}catch(x){return;}window.__rx.push(m);if(m.t==="ka")dc.send(JSON.stringify({t:"ka",ts:Date.now()}));};dc.onmessage=on;fast.onmessage=on;
    dc.onopen=()=>{dc.send(JSON.stringify({t:"hello",name:"Loopback iPhone",codecs:["h264"],w:360,h:780,rot:0}));setInterval(()=>{if(dc.readyState==="open")dc.send(JSON.stringify({t:"stats",fps:30,bitrate:8200000,tempC:44,battery:81,w:360,h:780,rot:0}));},700);res(true);};
    pc.onicecandidate=e=>{if(e.candidate)ws.send(JSON.stringify({type:"ice",candidate:e.candidate.toJSON()}));};
    ws.onopen=()=>ws.send(JSON.stringify({type:"pair",code,role:"phone"}));
    ws.onmessage=async e=>{const m=JSON.parse(e.data);window.__st.last=m.type;
      if(m.type==="peer-joined"&&!window.__offered){window.__offered=1;await pc.setLocalDescription(await pc.createOffer());ws.send(JSON.stringify({type:"offer",sdp:pc.localDescription.sdp}));}
      else if(m.type==="answer")await pc.setRemoteDescription({type:"answer",sdp:m.sdp});
      else if(m.type==="ice"&&m.candidate)try{await pc.addIceCandidate(m.candidate);}catch(x){}};
  });
});
await page.evaluate(()=>{const w=WM.byApp("iphone-mirroring")[0];w.ipm.save({sig:"own",ws:"",localOnly:true});w.ipm.connect("424242");});
await page.waitForTimeout(700);
ok("Connecting state shows progress text",await page.evaluate(()=>/signaling server|Waiting for your phone|Phone found/.test(document.querySelector(".ipm-status").textContent)),await page.evaluate(()=>document.querySelector(".ipm-status").textContent));
const LOOP=which!=="webkit"; // Playwright's Linux WebKit (WPE) crashes its web process as soon as a canvas.captureStream track is encoded, so the loopback stream is Chromium-only
if(LOOP)await phone.evaluate(()=>window.startPhone("424242"));else console.log("SKIP loopback stream in WebKit (WPE web process crashes on captureStream encode); UI + signaling-connect states still tested");
let up=false;for(let i=0;i<(LOOP?40:0)&&!up;i++){await page.waitForTimeout(500);up=await page.evaluate(()=>WM.byApp("iphone-mirroring")[0].ip.state==="up");}
if(LOOP)ok("WebRTC loopback connects (offer/answer/ICE through /rp) and data channels open",up,await page.evaluate(()=>WM.byApp("iphone-mirroring")[0].ip.state+" | "+document.querySelector(".ipm-status").textContent));
if(up){
  await page.waitForTimeout(1500);
  const vid=await page.evaluate(()=>{const v=document.querySelector('.window[data-app="iphone-mirroring"] video');const t0=v.currentTime;return new Promise(r=>setTimeout(()=>r({w:v.videoWidth,h:v.videoHeight,adv:v.currentTime>t0,paused:v.paused}),900));});
  ok("Video stream plays inside the phone frame (360×780)",vid.w===360&&vid.h===780&&vid.adv,JSON.stringify(vid));
  const hud=await page.evaluate(()=>document.querySelector(".ipm-hud").textContent);
  ok("Stats HUD shows fps / bitrate / resolution / battery / heat warning",/\d+ fps/.test(hud)&&/[\d.]+ Mbps/.test(hud)&&/ms/.test(hud)&&/360×780/.test(hud)&&/81%/.test(hud)&&/44°C/.test(hud),hud);
  const rx=()=>phone.evaluate(()=>window.__rx.slice());
  let m=await rx();
  ok("Quality message sent on connect (preset/fps/width)",m.some(x=>x.t==="quality"&&x.width>=0&&x.fps>=30),JSON.stringify(m.find(x=>x.t==="quality")));
  ok("Audio state + keepalive sent",m.some(x=>x.t==="audio")&&(await (async()=>{await page.waitForTimeout(2300);return (await rx()).some(x=>x.t==="ka");})()));
  /* pointer mapping: click the centre of the picture */
  const st=await R(win+" .ipm-stage");const cx=st.l+st.w/2,cy=st.t+st.h/2;
  await phone.evaluate(()=>{window.__rx.length=0;});
  await page.mouse.move(cx,cy);await page.mouse.down();await page.mouse.move(cx+20,cy+60,{steps:6});await page.mouse.up();await page.waitForTimeout(400);
  m=await rx();const tdown=m.find(x=>x.t==="touch"&&x.a==="down"),tup=m.find(x=>x.t==="touch"&&x.a==="up"),tm=m.filter(x=>x.t==="touch"&&x.a==="move");
  ok("Mouse drag -> touch down/move/up with 0..1 coords, id 0, seq",tdown&&tup&&tm.length>=1&&tdown.id===0&&tdown.seq===1&&tdown.x>.2&&tdown.x<.8&&tup.y>tdown.y,JSON.stringify({down:tdown,up:tup,moves:tm.length}));
  /* correct mapping on a letterboxed picture: stage is the phone window, stream aspect .4615 vs 360/780 = .4615 so edges map to 0/1 */
  await phone.evaluate(()=>{window.__rx.length=0;});
  await page.mouse.click(st.l+12,st.t+100);await page.waitForTimeout(300);
  m=await rx();const edge=m.find(x=>x.t==="touch"&&x.a==="down");ok("Left edge of the window maps to x~0 of the stream",edge&&edge.x<.09&&edge.y>.05&&edge.y<.35,JSON.stringify(edge));
  /* wheel */
  await phone.evaluate(()=>{window.__rx.length=0;});await page.mouse.move(cx,cy);await page.mouse.wheel(0,200);await page.waitForTimeout(500);
  m=await rx();const wd=m.find(x=>x.t==="touch"&&x.id===50&&x.a==="down"),wu=m.find(x=>x.t==="touch"&&x.id===50&&x.a==="up");
  ok("Wheel -> scroll gesture on touch id 50 (swipe up)",wd&&wu&&wu.y<wd.y,JSON.stringify([wd&&wd.y,wu&&wu.y]));
  /* right click = Back, middle = Home, buttons */
  await phone.evaluate(()=>{window.__rx.length=0;});
  await page.mouse.click(cx,cy,{button:"right"});await page.mouse.click(cx,cy,{button:"middle"});
  await page.mouse.move(geo.l+200,g3.t+20);await page.waitForTimeout(300);
  await page.evaluate(()=>{const e=document.querySelector('.window[data-app="iphone-mirroring"]');[...e.querySelectorAll(".ipm-btn")].find(x=>x.title==="App Switcher").click();[...e.querySelectorAll(".ipm-btn")].find(x=>x.title==="Home").click();[...e.querySelectorAll(".ipm-btn")].find(x=>x.title==="Back").click();});
  await page.waitForTimeout(400);m=await rx();const keys=m.filter(x=>x.t==="key"&&x.a==="down").map(x=>x.code);
  ok("Right-click=BrowserBack, middle=BrowserHome, App Switcher=ContextMenu, Home/Back buttons",["BrowserBack","BrowserHome","ContextMenu"].every(k=>keys.includes(k))&&keys.filter(k=>k==="BrowserHome").length>=2&&keys.filter(k=>k==="BrowserBack").length>=2,keys.join());
  /* keyboard */
  await phone.evaluate(()=>{window.__rx.length=0;});await page.mouse.click(cx,cy);await page.keyboard.press("KeyH");await page.waitForTimeout(300);m=await rx();
  ok("Keyboard keys forwarded as {t:'key',code,key}",m.some(x=>x.t==="key"&&x.a==="down"&&x.code==="KeyH")&&m.some(x=>x.t==="key"&&x.a==="up"&&x.code==="KeyH"));
  /* blackout, mute, rotate */
  await phone.evaluate(()=>{window.__rx.length=0;});
  await page.evaluate(()=>{const e=document.querySelector('.window[data-app="iphone-mirroring"]');[...e.querySelectorAll(".ipm-btn")].find(x=>x.title==="Settings").click();});await page.waitForTimeout(200);
  await page.evaluate(()=>{const e=document.querySelector('.window[data-app="iphone-mirroring"]');[...e.querySelectorAll(".ipm-btn")].find(x=>/Blackout/.test(x.title)).click();[...e.querySelectorAll(".ipm-btn")].find(x=>/Phone sound/.test(x.title)).click();});
  await page.waitForTimeout(300);m=await rx();ok("Blackout + sound toggles sent",m.some(x=>x.t==="blackout"&&x.on===true)&&m.some(x=>x.t==="audio"&&x.on===false));
  await page.evaluate(()=>{const e=document.querySelector('.window[data-app="iphone-mirroring"]');[...e.querySelectorAll(".ipm-btn")].find(x=>/Blackout/.test(x.title)).click();[...e.querySelectorAll(".ipm-btn")].find(x=>/Phone sound/.test(x.title)).click();});
  await page.evaluate(()=>{const e=document.querySelector('.window[data-app="iphone-mirroring"]');[...e.querySelectorAll(".ipm-btn")].find(x=>/Rotate/.test(x.title)).click();});await page.waitForTimeout(250);
  ok("Rotate view applies a CSS rotation",await page.evaluate(()=>/rotate\(90deg\)/.test(document.querySelector(".ipm-rot").style.transform)));
  await page.evaluate(()=>{const e=document.querySelector('.window[data-app="iphone-mirroring"]');[...e.querySelectorAll(".ipm-btn")].find(x=>/Rotate/.test(x.title)).click();[...e.querySelectorAll(".ipm-btn")].find(x=>/Rotate/.test(x.title)).click();[...e.querySelectorAll(".ipm-btn")].find(x=>/Rotate/.test(x.title)).click();});
  /* settings -> quality message */
  await phone.evaluate(()=>{window.__rx.length=0;});
  await page.evaluate(()=>{const s=document.querySelector(".ipm-sheet .ipm-sel");s.value="1440";s.dispatchEvent(new Event("change",{bubbles:true}));});await page.waitForTimeout(300);
  m=await rx();ok("Settings: quality change re-sends {t:'quality',preset:'qhd',width:1440}",m.some(x=>x.t==="quality"&&x.width===1440&&x.preset==="qhd"),JSON.stringify(m.find(x=>x.t==="quality")));
  await page.evaluate(()=>{document.querySelector(".ipm-sheet .ib").click();});
  ok("Phone saved to localStorage (code + name)",await page.evaluate(()=>{const c=JSON.parse(localStorage.getItem("mw.iphone"));return c.code==="424242"&&c.saved.some(d=>d.code==="424242"&&d.name==="Loopback iPhone");}));
  await page.mouse.move(geo.l+200,g3.t+20);await page.waitForTimeout(500);
  await page.screenshot({path:OUT+"remoteplay-window"+S+".png"});
  /* reconnect: kill the phone's data channel */
  await phone.evaluate(()=>{window.__dc.close();});
  let rc=false;for(let i=0;i<10&&!rc;i++){await page.waitForTimeout(300);rc=await page.evaluate(()=>/reconnect/i.test(WM.byApp("iphone-mirroring")[0].ip.state));}
  ok("Dropped link -> 'Reconnecting…' state (re-pairs, gives up after 30 s)",rc);
  await page.screenshot({path:OUT+"remoteplay-reconnecting"+S+".png"});
  await page.evaluate(()=>WM.byApp("iphone-mirroring")[0].ipm.disconnect());await page.waitForTimeout(300);
  ok("Disconnect returns to the lock screen",await page.evaluate(()=>WM.byApp("iphone-mirroring")[0].ip.state==="idle"&&!document.querySelector(".ipm-lock").classList.contains("off")));
}
if(!LOOP)await page.evaluate(()=>WM.byApp("iphone-mirroring")[0].ipm.disconnect());
/* Spotlight + Siri launch */
await page.evaluate(()=>{WM.byApp("iphone-mirroring").forEach(w=>WM.close(w));});await page.waitForTimeout(500);
await page.evaluate(()=>OS.spotlight(true));await page.waitForTimeout(300);await page.keyboard.type("iphone mir");await page.waitForTimeout(400);
const spr=await page.evaluate(()=>[...document.querySelectorAll("#sp-res .it")].map(e=>e.textContent));
ok("Spotlight finds iPhone Mirroring (with icon) and Enter launches it",spr.some(x=>/iPhone Mirroring/.test(x)));
await page.keyboard.press("Enter");await page.waitForTimeout(800);
ok("...window opened from Spotlight",await page.evaluate(()=>WM.byApp("iphone-mirroring").length===1));
await page.evaluate(()=>{WM.byApp("iphone-mirroring").forEach(w=>WM.close(w));});await page.waitForTimeout(500);
await page.evaluate(()=>Siri.panelAsk("open iPhone Mirroring"));await page.waitForTimeout(2500);
ok("Siri 'open iPhone Mirroring' launches it",await page.evaluate(()=>WM.byApp("iphone-mirroring").length===1));
await page.evaluate(()=>{const p=document.querySelector("#siri-panel");p&&p.classList.remove("on");});
/* zoom button / tiling keep aspect */
await page.mouse.move(...(await hz()));await page.waitForTimeout(350);await page.click(win+" .lights .z");await page.waitForTimeout(500);const zz=await R(win);ok("Green button zooms but keeps the phone shape",Math.abs(zz.w/zz.h-A)<.03&&zz.h>500,JSON.stringify(zz));
console.log("page errors:",errs.filter(e=>!/Failed to load resource|ERR_|net::|CORS|Access-Control|MEDIA|decode|requestStorage|payload|bigdatacloud/i.test(e)).slice(0,5));
const f=res.filter(x=>!x).length;console.log(which,(res.length-f)+"/"+res.length+" passed");await b.close();process.exit(f?1:0);
