/* iPhone Mirroring — a RemotePlay web client in a phone-shaped window.
   Protocol source of truth: github.com/Qixeley/remoteplay-web (PROTOCOL.md): the phone creates the WebRTC offer, this app answers; the 6-digit code is
   the room id; data channels "input" (reliable) + "input-fast" (unordered). Signaling is either the public ntfy.sh relay (default) or an own WebSocket
   server (this repo's server.js exposes one at /rp with the same JSON protocol as remoteplay-web/server). Nothing secret is stored in the repo: the room
   code, server URLs and any TURN credential live only in this browser's localStorage. */
(function(){
const ID="iphone-mirroring";
const RATIO=1206/2622;let curAspect=RATIO;
/* ---- phone models: screen diagonal (in) and display corner radius ----
   diag/px: GSMArena spec pages (S26 6.3" 1080x2340, S26+ 6.7" 1440x3120, S26 Ultra 6.9" 1440x3120) and Apple tech specs via yado.house (iPhones).
   rad: display corner radius as a fraction of the SHORT screen side. iPhone values are the community-measured displayCornerRadius (kylebshr/ScreenCorners, points / width in points);
   models not in that table and all Android models use an estimate (Samsung publishes no radius; the S26 series shares one corner radius per GadgetMatch). */
const STRIP=0;           // the window IS the phone screen: no titlebar strip inside it (controls float above on hover)
const BASE_DIAG=6.3;     // reference phone
const ULTRA_FILL=0.83;   // an Ultra-class (6.9") phone fills ~83% of the work-area height; others scale by real screen height
const PHONES=[
 // re: name match, diag (in), rad (fraction of short side), est: radius is an estimate
 {re:/s\s?26\s?(ultra)/i,name:"Galaxy S26 Ultra",diag:6.9,rad:0.105,est:true},
 {re:/s\s?26\s?(\+|plus)/i,name:"Galaxy S26+",diag:6.7,rad:0.105,est:true},
 {re:/s\s?26(\s|$|[^+\w])/i,name:"Galaxy S26",diag:6.3,rad:0.105,est:true},
 {re:/s\s?25\s?ultra/i,name:"Galaxy S25 Ultra",diag:6.9,rad:0.075,est:true},
 {re:/s\s?25\s?(\+|plus)/i,name:"Galaxy S25+",diag:6.7,rad:0.105,est:true},
 {re:/s\s?25(\s|$|[^+\w])/i,name:"Galaxy S25",diag:6.2,rad:0.105,est:true},
 {re:/iphone\s?(1[678])\s?pro\s?max/i,name:"iPhone Pro Max",diag:6.9,rad:55/402,est:true},
 {re:/iphone\s?(1[678])\s?pro/i,name:"iPhone Pro",diag:6.3,rad:55/402,est:true},
 {re:/iphone\s?air/i,name:"iPhone Air",diag:6.5,rad:55/402,est:true},
 {re:/iphone\s?1[78]e/i,name:"iPhone e",diag:6.1,rad:47.33/390,est:true},
 {re:/iphone\s?17/i,name:"iPhone 17",diag:6.3,rad:55/402,est:true},
 {re:/iphone\s?16\s?plus/i,name:"iPhone 16 Plus",diag:6.7,rad:55/430,est:true},
 {re:/iphone\s?16/i,name:"iPhone 16",diag:6.1,rad:55/393,est:true},
 {re:/iphone\s?15\s?pro\s?max/i,name:"iPhone 15 Pro Max",diag:6.7,rad:55/430},
 {re:/iphone\s?15\s?pro/i,name:"iPhone 15 Pro",diag:6.1,rad:55/393},
 {re:/iphone\s?15\s?plus/i,name:"iPhone 15 Plus",diag:6.7,rad:55/430},
 {re:/iphone\s?15/i,name:"iPhone 15",diag:6.1,rad:55/393},
 {re:/iphone\s?14\s?pro/i,name:"iPhone 14 Pro",diag:6.1,rad:55/393},
 {re:/iphone\s?14/i,name:"iPhone 14",diag:6.1,rad:47.33/390},
 {re:/iphone\s?1[23]\s?(pro\s?)?max|iphone\s?14\s?plus/i,name:"iPhone Pro Max (12-14)",diag:6.7,rad:53.33/428},
 {re:/iphone\s?1[23]\s?mini/i,name:"iPhone mini",diag:5.4,rad:44/375},
 {re:/iphone\s?1[23]/i,name:"iPhone 12/13",diag:6.1,rad:47.33/390},
 {re:/pixel\s?9\s?pro\s?xl|pixel\s?10\s?pro\s?xl/i,name:"Pixel Pro XL",diag:6.8,rad:0.11,est:true},
 {re:/pixel\s?(9|10)\s?pro\s?fold|pixel\s?fold/i,name:"Pixel Fold",diag:8.0,rad:0.08,est:true},
 {re:/pixel\s?9\s?pro|pixel\s?10\s?pro/i,name:"Pixel Pro",diag:6.3,rad:0.11,est:true},
 {re:/pixel\s?9a|pixel\s?10a/i,name:"Pixel a",diag:6.3,rad:0.11,est:true},
 {re:/pixel\s?(9|10)/i,name:"Pixel",diag:6.3,rad:0.11,est:true},
 {re:/pixel\s?8\s?pro/i,name:"Pixel 8 Pro",diag:6.7,rad:0.11,est:true},
 {re:/pixel\s?8/i,name:"Pixel 8",diag:6.2,rad:0.11,est:true}
];
function phoneModel(name){name=String(name||"");for(const p of PHONES)if(p.re.test(name))return p;return null;}

const DEF={code:"",sig:"ntfy",ntfy:"https://ntfy.sh",ws:"",stun:"stun:stun.l.google.com:19302",turn:"",tu:"",tc:"",localOnly:false,
  quality:"auto",fps:60,mbps:0,lowLat:false,codec:"auto",fit:"fit",orient:"auto",rot:0,volume:1,muted:false,stats:true,ptrLock:false,liteBg:true,saved:[]};
const cfg=()=>Object.assign({},DEF,Store.get("iphone",{}));
const save=o=>{const c=Object.assign(cfg(),o);Store.set("iphone",c);return c;};
const rnd=n=>{const a=new Uint8Array(n);crypto.getRandomValues(a);return [...a].map(b=>b.toString(16).padStart(2,"0")).join("");};
function browserId(){let id=Store.get("iphoneBid","");if(!/^[0-9a-f]{16}$/i.test(id)){id=rnd(8);Store.set("iphoneBid",id);}return id;}
function browserLabel(){const ua=navigator.userAgent||"";const b=/Edg\//.test(ua)?"Edge":/Firefox\//.test(ua)?"Firefox":/Chrome\//.test(ua)?"Chrome":/Safari\//.test(ua)?"Safari":"Browser";
  const os=/CrOS/.test(ua)?"ChromeOS":/Android/.test(ua)?"Android":/iPhone|iPad/.test(ua)?"iPhone":/Mac OS X/.test(ua)?"Mac":/Windows/.test(ua)?"Windows":/Linux/.test(ua)?"Linux":"";return b+(os?" on "+os:"");}

/* ---------------- Signaling (PROTOCOL.md section 1) ---------------- */
class Signal{
  constructor(code,cfgv,onmsg,onstate){this.code=code;this.c=cfgv;this.onmsg=onmsg;this.onstate=onstate;this.open();}
  open(){
    this.closed=false;
    if(this.c.sig==="own"){this.ownQueue=this.ownUrls();this.tryOwn();return;}
    this.base=(this.c.ntfy||"https://ntfy.sh").replace(/\/$/,"");this.topic="rplay-"+this.code;
    this.gotPeer=false;this.parts={};this.seen=new Set();this.lastId=null;this.transport=null;this.since=Math.floor(Date.now()/1000);
    this.listenWs();this.wsTimer=setTimeout(()=>{if(!this.closed&&this.transport!=="ws")this.fallbackFromWs();},4000);
    this.hello();this.helloT=setInterval(()=>{if(!this.closed&&!this.gotPeer)this.hello();},4000);
  }
  sinceParam(){return this.lastId||String(this.since);}
  listenWs(){
    const url=this.base.replace(/^http/,"ws")+"/"+this.topic+"/ws?since="+encodeURIComponent(this.sinceParam());
    try{this.ws=new WebSocket(url);}catch(e){this.fallbackFromWs();return;}
    this.ws.onopen=()=>{if(this.closed){try{this.ws.close();}catch(e){}return;}this.transport="ws";clearTimeout(this.wsTimer);this.onstate("open",{transport:"ws"});};
    this.ws.onmessage=e=>{let env;try{env=JSON.parse(e.data);}catch(x){return;}this.handleEnv(env);};
    this.ws.onclose=()=>{if(this.closed)return;if(this.transport==="ws"){this.transport=null;this.listenSse();}else if(this.transport!=="sse"&&this.transport!=="poll")this.fallbackFromWs();};
  }
  fallbackFromWs(){
    if(this.closed||["ws","sse","poll"].includes(this.transport))return;clearTimeout(this.wsTimer);
    try{if(this.ws){this.ws.onclose=this.ws.onerror=this.ws.onmessage=this.ws.onopen=null;this.ws.close();}}catch(e){}this.ws=null;this.listenSse();
  }
  listenSse(){
    if(this.closed||["ws","sse","poll"].includes(this.transport))return;
    try{this.es=new EventSource(this.base+"/"+this.topic+"/sse?since="+encodeURIComponent(this.sinceParam()));}catch(e){this.listenPoll();return;}
    this.sseTimer=setTimeout(()=>{if(!this.closed&&this.transport!=="sse"){this.dropSse();this.listenPoll();}},4000);
    this.es.onopen=()=>{if(this.closed){this.dropSse();return;}clearTimeout(this.sseTimer);this.transport="sse";this.onstate("open",{transport:"sse"});};
    this.es.onmessage=e=>{let env;try{env=JSON.parse(e.data);}catch(x){return;}this.handleEnv(env);};
    this.es.onerror=()=>{if(this.closed)return;if(this.transport!=="sse"){clearTimeout(this.sseTimer);this.dropSse();this.listenPoll();}else if(this.es&&this.es.readyState===2){this.dropSse();this.listenPoll();}};
  }
  dropSse(){clearTimeout(this.sseTimer);try{if(this.es)this.es.close();}catch(e){}this.es=null;if(this.transport==="sse")this.transport=null;}
  listenPoll(){
    if(this.closed||this.transport==="ws"||this.transport==="sse")return;
    if(this.transport!=="poll"){this.transport="poll";this.onstate("open",{transport:"poll"});}
    const tick=async()=>{if(this.closed)return;
      try{const r=await fetch(this.base+"/"+this.topic+"/json?poll=1&since="+encodeURIComponent(this.sinceParam()));if(!r.ok)throw new Error("HTTP "+r.status);
        for(const line of (await r.text()).split("\n")){if(!line.trim())continue;let env;try{env=JSON.parse(line);}catch(x){continue;}this.handleEnv(env);}}
      catch(e){if(!this.closed)this.onstate("error",{error:e.message||String(e)});}
      if(!this.closed)this.pollT=setTimeout(tick,1000);};tick();
  }
  handleEnv(env){
    if(!env||typeof env!=="object")return;
    if(env.id){if(this.seen.has(env.id))return;this.seen.add(env.id);this.lastId=env.id;if(this.seen.size>300){const it=this.seen.values();for(let i=0;i<50;i++)this.seen.delete(it.next().value);}}
    if(env.event!=="message")return;let m;try{m=JSON.parse(env.message);}catch(e){return;}
    if(!m||m.from!=="phone")return;
    if(m.type==="bye"){this.gotPeer=false;clearInterval(this.helloT);this.hello();this.helloT=setInterval(()=>{if(!this.closed&&!this.gotPeer)this.hello();},4000);this.onmsg({type:"peer-left"});return;}
    if(m.type==="pending"||m.type==="denied"){this.gotPeer=true;clearInterval(this.helloT);this.helloT=null;this.onmsg({type:m.type});return;}
    if(!this.gotPeer){this.gotPeer=true;clearInterval(this.helloT);this.helloT=null;}
    if(m.type==="pair")return;
    if(m.type==="offer"){
      if(m.n>1){const p=this.parts[m.cid]=this.parts[m.cid]||[];p[m.i]=m.sdp;if(p.filter(x=>x!=null).length<m.n)return;delete this.parts[m.cid];this.onmsg({type:"offer",sdp:p.join("")});}
      else this.onmsg({type:"offer",sdp:m.sdp});
    }else if(m.type==="ice"&&m.candidate)this.onmsg({type:"ice",candidate:m.candidate});
  }
  repair(){
    if(this.closed)return;
    if(this.c.sig==="own"){if(!this.ws||this.ws.readyState>1){this.ownQueue=this.ownUrls();this.tryOwn();}else this.send({type:"pair",code:this.code,role:"web",bid:browserId(),ua:browserLabel()});return;}
    this.gotPeer=false;clearInterval(this.helloT);this.hello();this.helloT=setInterval(()=>{if(!this.closed&&!this.gotPeer)this.hello();},4000);
  }
  hello(){this.pub({type:"pair",role:"web",bid:browserId(),ua:browserLabel()});}
  pub(o){
    const post=async b=>{const r=await fetch(this.base+"/"+this.topic,{method:"POST",body:JSON.stringify(Object.assign({from:"web"},b))});if(!r.ok)throw new Error("HTTP "+r.status);};
    return (async()=>{try{
      if(o.sdp&&o.sdp.length>2800){const cid=rnd(4),n=Math.ceil(o.sdp.length/2800);for(let i=0;i<n;i++)await post({type:o.type,cid,i,n,sdp:o.sdp.slice(i*2800,(i+1)*2800)});}
      else await post(o);
    }catch(e){if(!this.closed)this.onstate("error",{error:e.message||String(e)});}})();
  }
  ownUrls(){
    const proto=location.protocol==="https:"?"wss://":"ws://";let u=(this.c.ws||"").trim();
    if(!u)return [proto+location.host+"/rp",proto+location.host+"/ws"];
    if(!/^wss?:\/\//i.test(u))u=proto+u.replace(/^\/+/,"");
    if(/^wss?:\/\/[^/]+\/.+/i.test(u))return [u];
    u=u.replace(/\/$/,"");return [u+"/rp",u+"/ws",u+"/"];
  }
  tryOwn(){
    const url=this.ownQueue.shift();if(!url){this.onstate("error",{error:"No signaling WebSocket reachable"});return;}
    this.ownOpened=false;try{this.ws=new WebSocket(url);}catch(e){this.tryOwn();return;}
    this.ws.onopen=()=>{this.ownOpened=true;this.send({type:"pair",code:this.code,role:"web",bid:browserId(),ua:browserLabel()});for(const q of (this.outq||[]).splice(0))this.ws.send(JSON.stringify(q));this.onstate("open",{transport:"ws-own"});};
    this.ws.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch(x){return;}this.onmsg(m);};
    this.ws.onclose=()=>{if(this.closed)return;if(!this.ownOpened&&this.ownQueue.length)return this.tryOwn();this.onstate(this.ownOpened?"closed":"error",{error:"Signaling server unreachable"});};
  }
  send(m){
    if(this.c.sig==="own"){if(this.ws&&this.ws.readyState===1)this.ws.send(JSON.stringify(m));else if(m.type!=="pair"){(this.outq=this.outq||[]).push(m);if(this.outq.length>300)this.outq.shift();}return;}
    if(m.type==="answer"||m.type==="ice")this.pub(m);
  }
  close(){this.closed=true;this.ownQueue=[];clearInterval(this.helloT);clearTimeout(this.wsTimer);clearTimeout(this.sseTimer);clearTimeout(this.pollT);
    try{if(this.ws)this.ws.close();}catch(e){}try{if(this.es)this.es.close();}catch(e){}this.ws=null;this.es=null;}
}

/* quality message (remoteplay-web qualityMessage, trimmed to the documented fields) */
function qualityMessage(c,lowLat){
  const sel=c.quality||"auto";let res,preset,fps;
  if(sel==="auto"){res=1080;preset="balanced";fps=60;}
  else if(sel==="720"){res=720;preset="balanced";fps=60;}
  else if(sel==="1080"){res=1080;preset="hd";fps=60;}
  else if(sel==="1440"){res=1440;preset="qhd";fps=60;}
  else if(sel==="native"){res=0;preset="max";fps=60;}
  else{res=1080;preset="smooth120";fps=120;}
  if(+c.fps)fps=+c.fps;
  const m={t:"quality",preset,fps,res,width:res,mode:lowLat?"lowlat":"smooth",latency:lowLat?"low":"smooth",wired:false};
  const fpsScale=(fps||60)>=60?1:0.6;
  const defMbps={auto:12,"720":8,"1080":12,"1440":22,native:25,smooth120:16}[sel]||12;
  const mbps=+c.mbps>0?+c.mbps:defMbps*fpsScale;   // default targets: 1440p60 ~22 Mbps, scaled down for lower presets / 30 fps
  m.maxKbps=Math.round(mbps*1000);m.bitrate=m.maxKbps*1000;
  if(lowLat)m.touchSmooth="off";
  if(sel==="auto"){m.auto=true;m.remember=false;}
  return m;
}

/* ---------------- icons ---------------- */
const IC={back:'<path d="m15 18-6-6 6-6"/>',home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  sw:'<rect x="5" y="6" width="14" height="14" rx="2.5"/><path d="M8 3h8"/>',rot:'<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  vol:'<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',mute:'<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6m0-6 6 6"/>',
  moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',full:'<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
  gear:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  power:'<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/>',chart:'<path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 5-7"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  kbd:'<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>'};
const svg=(n,s=17)=>'<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+IC[n]+'</svg>';

/* ---------------- the window ---------------- */
WM.register({id:ID,name:"iPhone Mirroring",w:292,h:635,aspect:()=>curAspect,frameless:true,toolbar:true,bare:true,menus:(w,base)=>({__order:["File","Edit","View","Window","Help"],View:[...base.View,"-",{label:"Rotate",fn:()=>w.ipm&&w.ipm.rotate&&w.ipm.rotate()},{label:"Home Screen",fn:()=>w.ipm&&w.ipm.nav("home")},{label:"App Switcher",fn:()=>w.ipm&&w.ipm.nav("recents")}]}),mount(w){
  const sbtn=(ic,title,fn,cls)=>h("button",{class:"ib ipm-btn "+(cls||""),title,html:svg(ic),onclick:e=>{e.stopPropagation();fn(e);}});
  const video=h("video",{class:"ipm-video",playsinline:"",autoplay:"",muted:""});video.muted=true;video.disablePictureInPicture=true;video.setAttribute("disablepictureinpicture","");
  const rotBox=h("div",{class:"ipm-rot"},video);
  const stage=h("div",{class:"ipm-stage",tabindex:"0"},rotBox);
  const hud=h("div",{class:"ipm-hud"}),toast=h("div",{class:"ipm-toast"}),chip=h("div",{class:"ipm-chip"}),island=h("div",{class:"ipm-island"});
  const homebar=h("div",{class:"ipm-homebar",title:"Home",onclick:()=>nav("home")});
  const lock=h("div",{class:"ipm-lock"}),sheet=h("div",{class:"ipm-sheet"});
  const screen=h("div",{class:"ipm-screen"},lock,stage,hud,chip,toast,sheet,island,homebar);
  w.body.append(screen);w.body.style.padding="0";
  {const d=document.getElementById("dock");const dh=d?d.offsetHeight+16:90;const t0=34,b0=innerHeight-dh-8;const W0=w.el.offsetWidth,H0=w.el.offsetHeight;
   w.el.style.left=Math.round((innerWidth-W0)/2)+"px";w.el.style.top=Math.round(t0+(b0-t0-H0)/2)+"px";}
  const bBack=sbtn("back","Back",()=>nav("back")),bHome=sbtn("home","Home",()=>nav("home")),bSw=sbtn("sw","App Switcher",()=>nav("recents"));
  const bRot=sbtn("rot","Rotate view (Alt+R)",()=>rotate());
  const bMute=sbtn("vol","Phone sound (Alt+M)",()=>setMuted(!C.muted));
  const bBlk=sbtn("moon","Blackout phone screen (Alt+B)",()=>setBlackout(!S.blackout));
  const bStats=sbtn("chart","Stats",()=>{save({stats:!cfg().stats});renderHud();});
  const bFull=sbtn("full","Full screen",()=>fullscreen());
  const bSet=sbtn("gear","Settings",()=>toggleSheet());
  const bOff=sbtn("power","Disconnect",()=>disconnect());
  w.custom.style.cssText="flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:2px";
  const grp=(...b)=>h("div",{class:"ipm-grp"},...b);
  w.custom.append(grp(bBack,bHome,bSw,bRot),h("span",{class:"ipm-sp"}),grp(bFull,bSet));

  let C=cfg();
  const S={state:"idle",msg:"",code:"",sig:null,pc:null,dc:null,fast:null,sess:null,pending:[],pw:0,ph:0,rot:0,up:false,lastRx:0,stale:false,reconn:false,
    seq:{},ptrs:new Map(),blackout:false,stats:{},info:{},kaT:0,statT:0,discT:0,wheel:null,bytes:0,bytesT:0,transport:"",badge:"",keys:new Set(),first:new Set(),rx:null};
  w.ip=S;
  const say=(msg,ms)=>{toast.textContent=msg;toast.classList.add("on");clearTimeout(say.t);say.t=setTimeout(()=>toast.classList.remove("on"),ms||2600);};
  const setState=(st,msg)=>{S.state=st;w.el.dataset.ipm=st;screen.dataset.state=st;if(msg!=null)S.msg=msg;renderLock();renderChip();};
  const iceServers=()=>{if(C.localOnly)return [];const s=[{urls:C.stun||"stun:stun.l.google.com:19302"}];if(C.turn)s.push({urls:C.turn,username:C.tu,credential:C.tc});return s;};

  /* --- lock screen: pairing / connect UI --- */
  const stopKeys=i=>{["keydown","keyup"].forEach(k=>i.addEventListener(k,e=>e.stopPropagation()));return i;};
  const codeIn=stopKeys(h("input",{class:"ipm-code",inputmode:"numeric",maxlength:"6",placeholder:"000000",autocomplete:"off",spellcheck:"false",value:C.code||"","aria-label":"Room code"}));
  codeIn.addEventListener("input",()=>{codeIn.value=codeIn.value.replace(/\D/g,"").slice(0,6);});
  codeIn.addEventListener("keydown",e=>{if(e.key==="Enter")connect();});
  const sel=(opts,val,fn)=>{const s=h("select",{class:"ipm-sel",onchange:e=>fn(e.target.value)},opts.map(o=>h("option",{value:o[0]},o[1])));s.value=String(val);return s;};
  const inp=(ph,val,fn,type)=>stopKeys(h("input",{class:"ipm-in",placeholder:ph,value:val||"",type:type||"text",spellcheck:"false",autocomplete:"off",oninput:e=>fn(e.target.value.trim())}));
  const statusEl=h("div",{class:"ipm-status"}),savedEl=h("div",{class:"ipm-saved"});
  const connectBtn=h("button",{class:"ipm-go",onclick:()=>connect()},"Connect");
  const adv=h("div",{class:"ipm-adv"});
  const row=(l,el)=>h("label",{class:"ipm-row"},h("span",null,l),el);
  function renderAdv(){
    adv.innerHTML="";C=cfg();
    adv.append(
      row("Signaling",sel([["ntfy","Public relay (ntfy.sh)"],["own","Own server (WebSocket)"]],C.sig,v=>{save({sig:v});renderAdv();})),
      C.sig==="own"?row("Server URL",inp("ws://host:8787 or wss://host/rp",C.ws,v=>save({ws:v}))):row("ntfy URL",inp("https://ntfy.sh",C.ntfy,v=>save({ntfy:v||"https://ntfy.sh"}))),
      row("STUN",inp("stun:stun.l.google.com:19302",C.stun,v=>save({stun:v}))),
      row("TURN URL",inp("turn:host:3478 (optional)",C.turn,v=>save({turn:v}))),
      row("TURN user",inp("username",C.tu,v=>save({tu:v}))),
      row("TURN credential",inp("credential",C.tc,v=>save({tc:v}),"password")),
      row("Local-only ICE",sel([["0","Off"],["1","On (no STUN)"]],C.localOnly?1:0,v=>save({localOnly:v==="1"}))),
      row("Orientation",sel([["auto","Auto"],["portrait","Portrait"],["landscape","Landscape"]],C.orient,v=>{save({orient:v});applyView();})));
  }
  function renderSaved(){
    savedEl.innerHTML="";C=cfg();
    (C.saved||[]).slice(0,4).forEach(d=>savedEl.append(h("div",{class:"ipm-dev",onclick:()=>{codeIn.value=d.code;connect();}},h("i",{html:svg("kbd",14)}),h("span",null,(d.name||"Phone")+" · "+d.code),h("b",{title:"Forget",onclick:e=>{e.stopPropagation();save({saved:cfg().saved.filter(x=>x.code!==d.code)});renderSaved();}},"✕"))));
  }
  const clock=h("div",{class:"ipm-clock"}),date=h("div",{class:"ipm-date"});
  const tickClock=()=>{const d=new Date();clock.textContent=d.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"}).replace(/\s?[AP]M/i,"");date.textContent=d.toLocaleDateString([],{weekday:"long",month:"long",day:"numeric"});};
  tickClock();const clockT=setInterval(tickClock,15000);
  lock.append(date,clock,
    h("div",{class:"ipm-card"},h("div",{class:"ipm-ic",html:svg("lock",20)}),h("div",{class:"ipm-title"},"iPhone Mirroring"),
      h("div",{class:"ipm-sub"},"Open RemotePlay on your phone, then enter the 6-digit code it shows."),
      codeIn,connectBtn,
      h("div",{class:"ipm-rowbtns"},h("button",{class:"ipm-link",onclick:()=>{codeIn.value=String(100000+Math.floor(Math.random()*900000));}},"Random code"),h("button",{class:"ipm-link",onclick:()=>adv.classList.toggle("on")},"Server & options")),
      statusEl,savedEl),adv);
  renderAdv();renderSaved();
  function renderLock(){
    const st=S.state,busy=["connecting","pending","reconnecting"].includes(st);
    lock.classList.toggle("off",st==="up");statusEl.className="ipm-status "+(st==="denied"||st==="error"?"bad":busy?"busy":"");
    statusEl.textContent=S.msg||"";connectBtn.textContent=busy?"Cancel":(st==="denied"||st==="error"?"Retry":"Connect");
    connectBtn.classList.toggle("cancel",busy);codeIn.disabled=busy;
  }
  function renderChip(){
    const show=S.state==="reconnecting"||(S.state==="up"&&S.stale);
    chip.textContent=S.state==="reconnecting"?"Reconnecting…":S.stale?"Connection stale…":"";chip.classList.toggle("on",!!show);
  }

  /* --- connect / disconnect --- */
  function connect(){
    if(["connecting","pending","reconnecting"].includes(S.state)){disconnect(true);return;}
    C=cfg();const code=codeIn.value.replace(/\D/g,"");
    if(!/^\d{6}$/.test(code)){setState("idle","Enter the 6-digit code from your phone.");codeIn.focus();return;}
    save({code});teardown();S.code=code;
    setState("connecting",C.sig==="own"?"Contacting the signaling server…":"Waiting for your phone…");
    startPeer();
  }
  function disconnect(silent){
    try{if(S.dc&&S.dc.readyState==="open")S.dc.send(JSON.stringify({t:"bye"}));}catch(e){}
    teardown();setState("idle",silent===true?"":"Disconnected.");if(sheet.classList.contains("on"))renderSheet();
  }
  function teardown(){
    releaseAll();clearInterval(S.kaT);clearInterval(S.statT);clearInterval(S.rep);clearTimeout(S.discT);clearTimeout(S.mediaT);clearTimeout(S.giveUp);
    if(S.sig)S.sig.close();S.sig=null;
    const pc=S.pc;if(pc){pc.onconnectionstatechange=pc.oniceconnectionstatechange=pc.onicecandidate=pc.ondatachannel=pc.ontrack=null;try{pc.close();}catch(e){}}
    S.pc=null;S.dc=null;S.fast=null;S.up=false;S.stale=false;S.reconn=false;S.sess=null;S.pending=[];S.pw=S.ph=0;S.blackout=false;S.info={};S.stats={};S.seq={};S.rx=null;S.badge="";
    video.srcObject=null;S.stream=null;stage.classList.remove("on");renderHud();renderChip();bBlk.classList.remove("act");FS.fitted=false;FS.manual=false;FS.key="";
  }
  const NOVIDEO="Connected to the phone but the video link failed. This network may block WebRTC — add a TURN server under Server & options.";
  function makePc(){
    const pc=new RTCPeerConnection({iceServers:iceServers()});S.pc=pc;
    pc.ontrack=e=>{const st=e.streams[0]||(S.stream||(S.stream=new MediaStream()));if(!e.streams[0])st.addTrack(e.track);S.stream=st;video.srcObject=st;
      try{if(e.track.kind==="video")e.track.contentHint="motion";}catch(x){}
      try{const rv=e.receiver;if(rv&&e.track.kind==="video"){if("playoutDelayHint" in rv)rv.playoutDelayHint=0;if("jitterBufferTarget" in rv)rv.jitterBufferTarget=0;S.lowLatencyRx=true;}}catch(x){}
      try{const tr=e.transceiver;if(tr&&tr.sender&&e.track.kind==="video"){const pr=tr.sender.getParameters();if(pr&&"degradationPreference" in pr){pr.degradationPreference="maintain-framerate";tr.sender.setParameters(pr).catch(()=>{});}}}catch(x){}applyAudio();video.play().catch(()=>{});};
    pc.ondatachannel=e=>{if(S.pc!==pc)return;
      if(e.channel.label==="input")bindChannel(e.channel);
      else if(e.channel.label==="input-fast"){S.fast=e.channel;e.channel.onclose=()=>{if(S.fast===e.channel)S.fast=null;};e.channel.onmessage=ev=>{try{onPhone(JSON.parse(ev.data));}catch(x){}};}};
    pc.onicecandidate=e=>{if(e.candidate&&S.sig)S.sig.send({type:"ice",candidate:e.candidate.toJSON()});};
    pc.onconnectionstatechange=()=>{if(S.pc!==pc)return;const st=pc.connectionState;
      if(st==="connected"){clearTimeout(S.discT);if(S.up&&S.reconn)resumed();}
      if(st==="disconnected"){if(S.up)onDrop("disconnected");else S.discT=setTimeout(()=>{if(S.pc===pc&&pc.connectionState!=="connected")failed(NOVIDEO);},10000);}
      if(st==="failed"){if(S.up)onDrop("failed");else failed(NOVIDEO);}};
    return pc;
  }
  function adopt(){const old=S.pc;if(old){old.onconnectionstatechange=old.oniceconnectionstatechange=old.onicecandidate=old.ondatachannel=old.ontrack=null;try{old.close();}catch(e){}}
    for(const k of ["dc","fast"]){const c=S[k];if(c){c.onopen=c.onclose=c.onmessage=null;try{c.close();}catch(e){}}S[k]=null;}S.pending=[];return makePc();}
  function startPeer(){
    makePc();
    S.sig=new Signal(S.code,cfg(),async m=>{
      try{
        if(m.type==="offer"){
          const sdpStr=typeof m.sdp==="string"?m.sdp:((m.sdp&&m.sdp.sdp)||"");const sess=(/^o=\S+ (\d+) /m.exec(sdpStr)||[])[1]||null;
          let pc=S.pc;if(!pc||pc.connectionState==="closed"||(S.sess&&sess&&sess!==S.sess))pc=adopt();if(sess)S.sess=sess;
          await pc.setRemoteDescription(typeof m.sdp==="string"?{type:"offer",sdp:m.sdp}:m.sdp);
          if(!S.up&&!S.reconn)setState("connecting","Connecting…");
          for(const t of pc.getTransceivers())if(t.receiver&&t.receiver.track&&t.receiver.track.kind==="video")preferCodecs(t);
          for(const c of S.pending.splice(0)){try{await pc.addIceCandidate(c);}catch(e){}}
          await pc.setLocalDescription(await pc.createAnswer());
          S.sig&&S.sig.send({type:"answer",sdp:pc.localDescription.sdp});
          clearTimeout(S.mediaT);if(!S.up)S.mediaT=setTimeout(()=>{if(S.pc===pc&&!S.up)failed("Video link did not come up. Check the network or add a TURN server.");},25000);
        }else if(m.type==="ice"){
          const c=m.candidate&&m.candidate.candidate===""?null:m.candidate;
          if(S.pc&&S.pc.remoteDescription){try{await S.pc.addIceCandidate(c);}catch(e){}}else S.pending.push(c);
        }else if(m.type==="pending")setState("pending","Approve on your phone (tap Allow)…");
        else if(m.type==="denied"){teardown();setState("denied","The phone declined or the request timed out. Tap Retry.");}
        else if(m.type==="peer-left"){if(S.up)onDrop("phone left");}
        else if(m.type==="paired"){if(S.state==="connecting")setState("connecting",(m.peers>0?"Phone found — connecting…":"Waiting for your phone…")+" (code "+S.code+")");}
        else if(m.type==="error"){teardown();setState("error",m.error==="room-full"?"That code is already in use.":m.error==="bad-code"?"Invalid code.":"Signaling error: "+m.error);}
      }catch(e){failed("Connection error: "+(e.message||e));}
    },(ev,d)=>{
      if(ev==="error"&&!S.up&&S.state!=="idle")failed(S.sig&&S.sig.c.sig==="own"?"Can't reach the signaling server. Check the Server URL under Server & options.":"Can't reach the pairing relay: "+((d&&d.error)||"network error"));
      if(ev==="open"){S.transport=d&&d.transport||"";if(!S.up&&S.state==="connecting")setState("connecting",S.sig.c.sig==="own"?"Connected to the signaling server — waiting for your phone…":"Waiting for your phone… ("+S.transport+")");}
    });
  }
  function failed(msg){if(S.state==="idle")return;teardown();setState("error",msg);}
  function preferCodecs(t){
    try{const caps=RTCRtpReceiver.getCapabilities("video");if(!caps||!t.setCodecPreferences)return;const mime=c=>String(c.mimeType||"").toLowerCase();
      const high=c=>/^64/.test(((String(c.sdpFmtpLine||"").match(/profile-level-id=([0-9a-f]{2})/i)||[])[1]||""));
      const rank=c=>{const m=mime(c);if(/rtx|red$|ulpfec|flexfec/.test(m))return 100;
        if(C.codec==="best"){const o=["video/av1","video/h265","video/vp9","video/h264"];const k=o.indexOf(m);return k<0?40:k;}
        if(m==="video/h264")return high(c)?0:1;          // H.264 High first (hardware)
        if(m==="video/av1")return 2;if(m==="video/vp9")return 3;if(m==="video/h265")return 4;return 10;};
      t.setCodecPreferences(caps.codecs.slice().sort((a,b)=>rank(a)-rank(b)));}catch(e){}
  }
  function bindChannel(dc){
    S.dc=dc;dc.onopen=()=>onOpen();dc.onclose=()=>{if(S.dc===dc&&S.up)onDrop("data channel closed");};
    dc.onmessage=e=>{try{onPhone(JSON.parse(e.data));}catch(x){}};if(dc.readyState==="open")onOpen();
  }
  function onOpen(){
    if(S.up&&!S.reconn)return;const was=S.reconn;S.up=true;S.reconn=false;S.stale=false;S.lastRx=performance.now();
    clearTimeout(S.mediaT);clearTimeout(S.giveUp);clearInterval(S.rep);setState("up","");stage.classList.add("on");
    sendQuality();send({t:"audio",on:!cfg().muted});if(S.blackout)send({t:"blackout",on:true});
    clearInterval(S.kaT);S.kaT=setInterval(keepalive,2000);clearInterval(S.statT);S.statT=setInterval(pollStats,1000);
    remember();
    say(was?"Reconnected":"Connected",1600);renderHud();applyView();renderChip();
  }
  function remember(){const cur=cfg();save({code:S.code,saved:[{code:S.code,name:S.info.name||"Phone",last:Date.now()}].concat((cur.saved||[]).filter(x=>x.code!==S.code)).slice(0,6)});renderSaved();}
  function resumed(){if(S.dc&&S.dc.readyState==="open")onOpen();}
  function onDrop(why){
    if(S.state==="idle"||S.reconn)return;S.reconn=true;S.up=false;releaseAll();setState("reconnecting","Reconnecting…");
    S.sig&&S.sig.repair();clearTimeout(S.giveUp);clearInterval(S.rep);
    S.rep=setInterval(()=>{if(S.reconn&&S.sig)S.sig.repair();else clearInterval(S.rep);},8000);
    S.giveUp=setTimeout(()=>{clearInterval(S.rep);if(S.reconn)failed("Lost the connection to your phone ("+why+"). Tap Retry.");},30000);
  }
  function keepalive(){
    send({t:"ka"});const idle=performance.now()-S.lastRx;
    if(idle>12000&&S.up){onDrop("no keepalive");return;}
    const stale=idle>6000;if(stale!==S.stale){S.stale=stale;if(stale)releaseAll();renderChip();}
  }
  function send(m,fast){
    const ch=fast&&S.fast&&S.fast.readyState==="open"?S.fast:S.dc;if(!ch||ch.readyState!=="open")return false;
    try{ch.send(JSON.stringify(m));return true;}catch(e){return false;}
  }
  function onPhone(m){
    S.lastRx=performance.now();if(S.stale){S.stale=false;renderChip();}
    if(m.type==="blackout"){S.blackout=!!m.on;bBlk.classList.toggle("act",S.blackout);}
    switch(m.t){
      case "hello":S.info=Object.assign(S.info,m);remember();if(m.w&&m.h){S.pw=m.w;S.ph=m.h;}applyView();refit();renderHud();break;
      case "stats":S.stats=m;if(m.w&&m.h&&(m.w!==S.pw||m.h!==S.ph)){S.pw=m.w;S.ph=m.h;applyView();}
      refit();renderHud();break;
      case "clip":if(m.text&&navigator.clipboard)navigator.clipboard.writeText(m.text).then(()=>say("Phone clipboard copied")).catch(()=>{});break;
      case "blackout":S.blackout=!!m.on;bBlk.classList.toggle("act",S.blackout);break;
      case "audio":if(m.available===false)say("Sound not available on the phone (allow Microphone, or this app blocks recording)",4000);break;
      case "pending":setState("pending","Approve on your phone (tap Allow)…");break;
      case "denied":teardown();setState("denied","The phone declined. Tap Retry.");break;
      case "file":files.set(m.id,{name:m.name||"file",mime:m.mime||"application/octet-stream",parts:[]});break;
      case "filechunk":{const f=files.get(m.id);if(f)try{const bin=atob(m.data),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);f.parts[m.i]=u;}catch(e){}break;}
      case "fileend":{const f=files.get(m.id);if(f){files.delete(m.id);const url=URL.createObjectURL(new Blob(f.parts,{type:f.mime}));const a=h("a",{href:url,download:f.name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);say("Received "+f.name);}break;}
    }
  }
  const files=new Map();
  async function sendFile(file){
    const id=rnd(4);if(!send({t:"file",id,name:file.name,size:file.size,mime:file.type||"application/octet-stream"}))return;
    const buf=new Uint8Array(await file.arrayBuffer());let i=0;
    for(let o=0;o<buf.length;o+=9000,i++){let s="";const part=buf.subarray(o,o+9000);for(let k=0;k<part.length;k++)s+=String.fromCharCode(part[k]);
      while(S.dc&&S.dc.bufferedAmount>1e6)await new Promise(r=>setTimeout(r,20));send({t:"filechunk",id,i,data:btoa(s)});}
    send({t:"fileend",id});say("Sent "+file.name);
  }
  stage.addEventListener("dragover",e=>{if(S.up)e.preventDefault();});
  stage.addEventListener("drop",e=>{if(!S.up)return;e.preventDefault();[...e.dataTransfer.files].forEach(sendFile);});


  /* --- size the window to the connected phone --- */
  const FS={manual:false,key:"",fitted:false};
  function phoneDims(){const vw=video.videoWidth||S.pw,vh=video.videoHeight||S.ph;return vw&&vh?{vw,vh}:null;}
  function modelOf(){const i=S.info||{};return phoneModel([i.model,i.device,i.name].filter(Boolean).join(" "));}
  function workArea(){const d=document.getElementById("dock");const dh=d?d.offsetHeight+16:90;return {t:26+8,b:innerHeight-dh-8,l:10,r:innerWidth-10};}
  function dispAspect(){ // displayed width/height of the stream, after the view rotation
    const p=phoneDims();if(!p)return RATIO;const r=effRot();const swap=r===90||r===270;return swap?p.vh/p.vw:p.vw/p.vh;}
  function fitPhone(force){
    const p=phoneDims();if(!p||FS.manual&&!force){applyRadius();return;}
    const m=modelOf();const diag=m?m.diag:BASE_DIAG;
    const A=dispAspect();curAspect=A;w.def.aspect=()=>curAspect;
    // real screen height (portrait) = diagonal * long / hypot(short,long); an Ultra-class 6.9" 19.5:9 screen maps to ULTRA_FILL of the work area
    const wa=workArea();const workH=wa.b-wa.t;
    const pShort=Math.min(p.vw,p.vh),pLong=Math.max(p.vw,p.vh);
    const realH=diag*pLong/Math.hypot(pShort,pLong),refH=6.9*3120/Math.hypot(1440,3120);
    const k0=ULTRA_FILL*workH/refH;
    let bw,bh;const portraitH=realH*k0;
    if(A>=1){bw=portraitH;bh=portraitH/A;}else{bh=portraitH;bw=portraitH*A;}
    const maxH=workH-STRIP,maxW=wa.r-wa.l;
    const k=Math.min(1,maxH/bh,maxW/bw);bw=Math.round(bw*k);bh=Math.round(bh*k);
    const W=bw,H=bh+STRIP;const el=w.el;
    let l=Math.round((innerWidth-W)/2),t=Math.round(wa.t+(workH-H)/2);
    l=Math.max(wa.l,Math.min(l,wa.r-W));t=Math.max(wa.t,Math.min(t,wa.b-H));
    el.classList.add("ipm-fit");el.style.left=l+"px";el.style.top=t+"px";el.style.width=W+"px";el.style.height=H+"px";
    setTimeout(()=>el.classList.remove("ipm-fit"),320);
    FS.fitted=true;FS.key=fitKey();applyRadius();applyView();Glass.sync(el);
  }
  function fitKey(){const p=phoneDims();return [p?p.vw:0,p?p.vh:0,effRot(),(modelOf()||{}).name||"",innerWidth,innerHeight].join("|");}
  function refit(){if(!phoneDims())return;if(fitKey()!==FS.key){FS.manual=false;fitPhone(true);}}
  function applyRadius(){
    const m=modelOf();const p=phoneDims();const f=m?m.rad:0.12;
    const bw=w.body.clientWidth||w.el.clientWidth;const short=Math.min(bw,w.body.clientHeight||bw);
    const r=Math.max(14,Math.round(f*short));
    w.el.style.setProperty("--ipm-r",r+"px");w.el.dataset.model=m?m.name:"";
  }
  w.el.querySelectorAll(".rz").forEach(rz=>rz.addEventListener("pointerdown",()=>{FS.manual=true;}));
  video.addEventListener("resize",()=>refit());
  /* optional pointer lock for games: relative mouse motion moves a virtual touch (id 0) */
  const PL={x:.5,y:.5,down:false};
  function plOn(){return !!cfg().ptrLock&&S.up;}
  stage.addEventListener("mousedown",e=>{if(plOn()&&document.pointerLockElement!==stage&&e.button===0){stage.requestPointerLock&&stage.requestPointerLock();}});
  stage.addEventListener("pointermove",e=>{
    if(!plOn()||document.pointerLockElement!==stage)return;
    const r=stage.getBoundingClientRect();PL.x=Math.min(1,Math.max(0,PL.x+e.movementX/r.width));PL.y=Math.min(1,Math.max(0,PL.y+e.movementY/r.height));
    if(PL.down)touch("move",PL.x,PL.y,0,true);
  });
  stage.addEventListener("pointerdown",e=>{if(plOn()&&document.pointerLockElement===stage&&e.button===0){PL.down=true;touch("down",PL.x,PL.y,0);e.stopPropagation();}},true);
  stage.addEventListener("pointerup",e=>{if(PL.down){PL.down=false;touch("up",PL.x,PL.y,0);}},true);
  function updateLite(){
    const on=!!(cfg().liteBg&&S.up&&WM.focused===w);const root=document.documentElement;
    if(on&&!root.classList.contains("ipm-lite")){root.classList.add("ipm-lite");}
    else if(!on&&root.classList.contains("ipm-lite")&&!document.querySelector(".window.frameless[data-ipm=up]")){root.classList.remove("ipm-lite");}
  }
  WM.on&&WM.on("focus",()=>setTimeout(updateLite,0));
  setInterval(updateLite,700);
  /* hover controls: a glass strip floats ABOVE the screen while the pointer is near the top edge (or on the strip) */
  let hoverT=0;
  const setHover=on=>{clearTimeout(hoverT);if(on)w.el.classList.add("ipm-hover");else hoverT=setTimeout(()=>w.el.classList.remove("ipm-hover"),260);};
  addEventListener("pointermove",e=>{
    const r=w.el.getBoundingClientRect();if(!r.width)return;
    const inX=e.clientX>=r.left-24&&e.clientX<=r.right+24;
    const near=inX&&e.clientY>=r.top-46&&e.clientY<=r.top+Math.min(64,r.height*0.12);
    const onStrip=!!(e.target.closest&&e.target.closest(".titlebar")&&w.el.contains(e.target));
    if(near||onStrip)setHover(true);else if(w.el.classList.contains("ipm-hover"))setHover(false);
  },{passive:true});
  w.el.addEventListener("pointerleave",()=>setHover(false));
  addEventListener("resize",()=>{if(FS.fitted){FS.manual=false;fitPhone(true);}});
  /* --- view: aspect, rotation, fit --- */
  function effRot(){
    let r=cfg().rot||0;const o=cfg().orient;const land=S.pw&&S.ph&&S.pw>S.ph;
    if(o==="portrait"&&land)r+=90;else if(o==="landscape"&&S.pw&&!land)r+=90;
    return ((r%360)+360)%360;
  }
  function applyView(){
    C=cfg();const r=effRot();S.rot=r;const sw=stage.clientWidth||w.body.clientWidth,sh=stage.clientHeight||w.body.clientHeight;
    const swap=r===90||r===270;rotBox.style.width=(swap?sh:sw)+"px";rotBox.style.height=(swap?sw:sh)+"px";
    rotBox.style.transform="translate(-50%,-50%) rotate("+r+"deg)";
    video.style.objectFit=C.fit==="fill"?"cover":C.fit==="stretch"?"fill":"contain";
  }
  function rotate(){save({rot:(cfg().rot+90)%360});applyView();FS.manual=false;fitPhone(true);say("Rotated "+effRot()+"°",1200);}
  w.onresize=()=>applyView();
  new ResizeObserver(()=>applyView()).observe(w.body);
  function pictureRect(LW,LH){
    const fit=cfg().fit;const vw=video.videoWidth||S.pw||LW,vh=video.videoHeight||S.ph||LH;
    if(fit==="stretch"||!vw||!vh)return {x:0,y:0,w:LW,h:LH};
    const sc=fit==="fill"?Math.max(LW/vw,LH/vh):Math.min(LW/vw,LH/vh);const pw=vw*sc,ph=vh*sc;return {x:(LW-pw)/2,y:(LH-ph)/2,w:pw,h:ph};
  }
  function norm(e){
    const r=stage.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;const dx=e.clientX-cx,dy=e.clientY-cy;
    const a=-S.rot*Math.PI/180,ux=dx*Math.cos(a)-dy*Math.sin(a),uy=dx*Math.sin(a)+dy*Math.cos(a);
    const swap=S.rot===90||S.rot===270,LW=swap?r.height:r.width,LH=swap?r.width:r.height;const p=pictureRect(LW,LH);
    const x=(ux+LW/2-p.x)/p.w,y=(uy+LH/2-p.y)/p.h;
    return {x:Math.min(1,Math.max(0,x)),y:Math.min(1,Math.max(0,y)),px:p.h};
  }
  /* --- pointer -> touch (ids: mouse 0, extra fingers 1..9; wheel gesture 50); seq/ts/pts per PROTOCOL 7.1 --- */
  const T=()=>+performance.now().toFixed(1);
  function touch(a,x,y,id,fast,extra){
    if(a==="down")S.seq[id]=(S.seq[id]||0)+1;
    const m=Object.assign({t:"touch",a,x:+x.toFixed(4),y:+y.toFixed(4),id,seq:S.seq[id]||0},extra||{});
    if(a==="move"){const first=S.first.has(id);S.first.delete(id);return send(m,fast&&!first);}
    if(a==="down")S.first.add(id);
    return send(m);
  }
  const freeId=()=>{const u=new Set([...S.ptrs.values()].map(p=>p.id));for(let i=1;i<10;i++)if(!u.has(i))return i;return -1;};
  stage.addEventListener("contextmenu",e=>e.preventDefault());
  stage.addEventListener("pointerdown",e=>{
    if(!S.up||S.stale)return;e.preventDefault();stage.focus({preventScroll:true});
    if(document.pointerLockElement===stage)return;
    const mouse=e.pointerType==="mouse"||!e.pointerType;
    if(mouse&&e.button===2){key("down","BrowserBack","GoBack");key("up","BrowserBack","GoBack");return;}
    if(mouse&&e.button===1){key("down","BrowserHome","GoHome");key("up","BrowserHome","GoHome");return;}
    if(mouse&&e.button!==0)return;
    const id=mouse?0:freeId();if(id<0)return;
    try{stage.setPointerCapture(e.pointerId);}catch(x){}
    const p=norm(e);S.ptrs.set(e.pointerId,{id,last:p});touch("down",p.x,p.y,id);
  });
  stage.addEventListener("pointermove",e=>{
    const ent=S.ptrs.get(e.pointerId);if(!ent)return;e.preventDefault();
    let evs=[e];try{if(e.getCoalescedEvents){const c=e.getCoalescedEvents();if(c&&c.length)evs=c;}}catch(x){}
    const pts=evs.map(norm),q=pts[pts.length-1];ent.last=q;
    const extra={ts:T()};if(pts.length>1)extra.pts=pts.slice(-17,-1).map(p=>[+p.x.toFixed(4),+p.y.toFixed(4)]);
    touch("move",q.x,q.y,ent.id,true,extra);
  });
  const up=e=>{const ent=S.ptrs.get(e.pointerId);if(!ent)return;S.ptrs.delete(e.pointerId);const p=e.type==="pointercancel"?ent.last:norm(e);touch("move",p.x,p.y,ent.id,false,{ts:T()});touch("up",p.x,p.y,ent.id);};
  stage.addEventListener("pointerup",up);stage.addEventListener("pointercancel",up);
  stage.addEventListener("wheel",e=>{
    if(!S.up)return;e.preventDefault();const p=norm(e);let ws=S.wheel;
    const dy=e.deltaMode===1?e.deltaY*16:e.deltaMode===2?e.deltaY*400:e.deltaY,dx=e.deltaMode===1?e.deltaX*16:e.deltaX;
    if(!ws){ws=S.wheel={x:p.x,y:p.y};touch("down",ws.x,ws.y,50);}
    ws.y=Math.min(.97,Math.max(.03,ws.y-dy/(p.px||600)));ws.x=Math.min(.97,Math.max(.03,ws.x-dx/(p.px||600)));
    touch("move",ws.x,ws.y,50,false,{ts:T()});clearTimeout(ws.t);ws.t=setTimeout(()=>{touch("up",ws.x,ws.y,50);S.wheel=null;},110);
  },{passive:false});
  function releaseAll(){
    for(const [,ent] of S.ptrs)touch("up",ent.last.x,ent.last.y,ent.id);S.ptrs.clear();
    if(S.wheel){touch("up",S.wheel.x,S.wheel.y,50);S.wheel=null;}
    for(const c of [...S.keys])send({t:"key",a:"up",code:c,key:c});S.keys.clear();
  }
  /* --- navigation + keyboard --- */
  function key(a,code,k,extra){return send(Object.assign({t:"key",a,code,key:k||code},extra||{}));}
  function nav(kind){
    if(!S.up){say("Connect to your iPhone first");return;}
    const m={back:["BrowserBack","GoBack"],home:["BrowserHome","GoHome"],recents:["ContextMenu","Recents"]}[kind];
    key("down",m[0],m[1]);setTimeout(()=>key("up",m[0],m[1]),40);
  }
  const editable=t=>t&&(t.isContentEditable||/^(input|textarea|select)$/i.test(t.tagName));
  function onKey(e){
    if(!S.up||WM.focused!==w||editable(e.target)||sheet.contains(e.target))return;
    const down=e.type==="keydown";
    if(down&&e.altKey&&!e.ctrlKey&&!e.metaKey){
      if(e.code==="KeyR"){e.preventDefault();rotate();return;}
      if(e.code==="KeyM"){e.preventDefault();setMuted(!cfg().muted);return;}
      if(e.code==="KeyB"){e.preventDefault();setBlackout(!S.blackout);return;}}
    if(e.metaKey||(e.ctrlKey&&["KeyR","KeyW","KeyT","KeyL","KeyQ","KeyN","KeyV"].includes(e.code)))return;
    if(e.code==="Escape"){if(document.fullscreenElement)return;if(down){e.preventDefault();e.stopPropagation();nav("back");}return;}
    if(/^F(5|11|12)$/.test(e.code))return;
    e.preventDefault();e.stopPropagation();
    if(down){if(e.repeat&&!S.keys.has(e.code))return;S.keys.add(e.code);key("down",e.code,e.key,e.ctrlKey?{ctrl:true}:null);}
    else{S.keys.delete(e.code);key("up",e.code,e.key);}
  }
  addEventListener("keydown",onKey,true);addEventListener("keyup",onKey,true);addEventListener("blur",releaseAll);
  const onPaste=e=>{if(!S.up||WM.focused!==w||editable(e.target))return;const t=e.clipboardData&&e.clipboardData.getData("text");if(t){send({t:"clip",text:t});say("Clipboard sent to phone");}};
  addEventListener("paste",onPaste);

  /* --- sound, blackout, quality, stats --- */
  function applyAudio(){C=cfg();video.muted=!!C.muted;video.volume=Math.min(1,Math.max(0,C.volume));bMute.innerHTML=svg(C.muted||C.volume===0?"mute":"vol");bMute.classList.toggle("act",!C.muted);}
  function setMuted(m){save({muted:m});applyAudio();send({t:"audio",on:!m});if(!m)video.play().catch(()=>{});say(m?"Phone sound off":"Phone sound on",1200);}
  function setBlackout(on){S.blackout=on;bBlk.classList.toggle("act",on);const ro=S.info&&S.info.caps&&S.info.caps.rootOpts;
    if(ro&&ro.some(o=>o.id==="screenoff"))send({t:"root",id:"screenoff",on});else send({t:"blackout",on});say(on?"Phone screen dimmed":"Phone screen restored",1200);}
  function sendQuality(){C=cfg();send(qualityMessage(C,C.lowLat));}
  function fullscreen(){const el=w.el;if(document.fullscreenElement)document.exitFullscreen();else if(el.requestFullscreen)el.requestFullscreen().catch(()=>say("Full screen is not available"));}
  async function pollStats(){
    const pc=S.pc;if(!pc||!S.up)return;
    try{const st=await pc.getStats();let pair=null,inb=null;const cands={};
      st.forEach(r=>{if(r.type==="inbound-rtp"&&r.kind==="video")inb=r;if(r.type==="local-candidate"||r.type==="remote-candidate")cands[r.id]=r;if(r.type==="candidate-pair"&&r.state==="succeeded"&&(r.nominated||r.selected))pair=r;});
      const now=performance.now();let kbps=0;if(inb){if(S.bytesT)kbps=(inb.bytesReceived-S.bytes)*8/(now-S.bytesT);S.bytes=inb.bytesReceived;S.bytesT=now;}
      let jb=null;if(inb&&inb.jitterBufferEmittedCount){const d=inb.jitterBufferDelay-(S.jbD||0),n=inb.jitterBufferEmittedCount-(S.jbN||0);if(n>0)jb=d/n*1000;S.jbD=inb.jitterBufferDelay;S.jbN=inb.jitterBufferEmittedCount;}
      const rtt=pair&&pair.currentRoundTripTime?pair.currentRoundTripTime*1000:null;
      S.rx={fps:inb&&inb.framesPerSecond?Math.round(inb.framesPerSecond):0,mbps:kbps/1000,rtt:rtt!=null?Math.round(rtt):null,jb:jb!=null?Math.round(jb):null,
        lat:rtt!=null||jb!=null?Math.round((rtt||0)/2+(jb||0)):null,w:inb&&inb.frameWidth||video.videoWidth||0,h:inb&&inb.frameHeight||video.videoHeight||0,codec:null};
      if(pair){const l=cands[pair.localCandidateId],r=cands[pair.remoteCandidateId];const t=[l&&l.candidateType,r&&r.candidateType];
        S.badge=t.includes("relay")?"Relayed":(t.every(x=>x==="host")?"Wired/LAN direct":"Direct");}
      renderHud();}catch(e){}
  }
  function renderHud(){
    const on=S.up&&cfg().stats;hud.classList.toggle("on",!!on);bStats.classList.toggle("act",cfg().stats);if(!on){hud.textContent="";return;}
    const s=S.stats||{},rx=S.rx||{};const bits=[];
    const rw=rx.w||video.videoWidth||S.pw,rh=rx.h||video.videoHeight||S.ph;if(rw)bits.push(rw+"×"+rh);
    bits.push((rx.fps||s.fps||0)+" fps");const br=rx.mbps||(s.bitrate?(s.bitrate>1e5?s.bitrate/1e6:s.bitrate/1e3):0);if(br)bits.push(br.toFixed(1)+" Mbps");
    if(rx.lat!=null)bits.push(rx.lat+" ms"+(rx.jb!=null?" (jb "+rx.jb+")":""));if(S.badge)bits.push(S.badge);if(s.battery!=null)bits.push("🔋"+Math.round(s.battery)+"%");
    const warm=s.tempC>=42;hud.classList.toggle("hot",warm);hud.textContent=(warm?"🌡 "+s.tempC+"°C · ":"")+bits.join(" · ");
  }

  /* --- settings sheet --- */
  function toggleSheet(){sheet.classList.toggle("on");if(sheet.classList.contains("on"))renderSheet();}
  function renderSheet(){
    C=cfg();sheet.innerHTML="";
    const rng=h("input",{type:"range",min:"0",max:"1",step:"0.05",value:String(C.volume),class:"ipm-rng",oninput:e=>{save({volume:+e.target.value,muted:+e.target.value===0});applyAudio();send({t:"audio",on:+e.target.value>0});}});
    const tog=(k,l)=>row(l,sel([["0","Off"],["1","On"]],C[k]?1:0,v=>{save({[k]:v==="1"});if(k==="lowLat")sendQuality();renderHud();}));
    const q=(b,l)=>h("div",{class:"ipm-q"},b,h("span",null,l));
    sheet.append(h("div",{class:"ipm-sh-h"},h("b",null,"iPhone"),h("button",{class:"ib",onclick:()=>sheet.classList.remove("on"),html:"✕"})),
      h("div",{class:"ipm-quick"},q(bRot,"Rotate"),q(bMute,"Sound"),q(bBlk,"Blackout"),q(bStats,"Stats"),q(bOff,"Disconnect")),
      h("div",{class:"ipm-sh-b"},
      row("Quality",sel([["auto","Auto"],["720","720p"],["1080","1080p"],["1440","1440p"],["native","Native"],["smooth120","Smooth 120"]],C.quality,v=>{save({quality:v});sendQuality();})),
      row("Frame rate",sel([["0","Auto"],["30","30"],["60","60"],["90","90"],["120","120"]],C.fps,v=>{save({fps:+v});sendQuality();})),
      row("Max bitrate",sel([["0","Auto"],["4","4 Mbps"],["8","8 Mbps"],["15","15 Mbps"],["30","30 Mbps"],["50","50 Mbps"]],C.mbps,v=>{save({mbps:+v});sendQuality();})),
      tog("lowLat","Low latency"),
      row("Codec",sel([["auto","Auto (H.264 first)"],["best","Best available"],["h264","H.264 only"]],C.codec,v=>save({codec:v}))),
      row("Picture",sel([["fit","Fit"],["fill","Fill"],["stretch","Stretch"]],C.fit,v=>{save({fit:v});applyView();})),
      row("Orientation",sel([["auto","Auto"],["portrait","Portrait"],["landscape","Landscape"]],C.orient,v=>{save({orient:v});applyView();})),
      row("Phone volume",rng),tog("stats","Show stats"),tog("ptrLock","Pointer lock for games (click the screen, Esc releases)"),tog("liteBg","Lighten background effects while mirroring"),
      h("div",{class:"ipm-btns"},h("button",{class:"btn",onclick:()=>{send({t:"touchreset"});releaseAll();say("Touch reset");}},"Reset touch"),
        h("button",{class:"btn",onclick:()=>{const t=prompt("Text to send to the phone clipboard:");if(t)send({t:"clip",text:t});}},"Send clipboard"),
        h("button",{class:"btn",onclick:()=>{const i=h("input",{type:"file",multiple:"",onchange:()=>[...i.files].forEach(sendFile)});i.click();}},"Send file…")),
      h("div",{class:"ipm-info"},S.up?("Connected · code "+S.code+(S.badge?" · "+S.badge:"")+(S.transport?" · signaling "+S.transport:"")+(S.info.name?" · "+S.info.name:"")):"Not connected")));
  }
  applyAudio();renderHud();setState("idle","");
  const q=new URLSearchParams(location.search);if(/^\d{6}$/.test(q.get("rpcode")||""))codeIn.value=q.get("rpcode");
  w.onclose=()=>{teardown();clearInterval(clockT);removeEventListener("keydown",onKey,true);removeEventListener("keyup",onKey,true);removeEventListener("blur",releaseAll);removeEventListener("paste",onPaste);};
  w.ipm={rotate:()=>rotate(),fit:()=>fitPhone(true),model:()=>modelOf(),phones:PHONES,connect:code=>{if(code)codeIn.value=code;connect();},disconnect,send,S,nav,cfg,save};
}});
})();
