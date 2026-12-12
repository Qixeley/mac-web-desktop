/* Messages, FaceTime and Phone over WebRTC (PeerJS public cloud server for signalling only).
   Everything between two browsers (chat data, audio, video) is peer-to-peer. */
(function(){
const PFX="mwd-";
const ev={};const on=(e,f)=>(ev[e]=ev[e]||[]).push(f), emit=(e,a)=>(ev[e]||[]).forEach(f=>{try{f(a);}catch(err){console.error(err);}});
const norm=s=>String(s||"").toLowerCase().replace(/^mwd-/,"").replace(/[^a-z0-9]/g,"").slice(0,16);
const rand=()=>{const a="abcdefghjkmnpqrstuvwxyz23456789";let s="";crypto.getRandomValues(new Uint8Array(6)).forEach(x=>s+=a[x%a.length]);return s;};
const C={on,emit,norm,peer:null,myId:Store.get("peerId",null)||null,status:"offline",statusText:"Connecting…",conns:new Map(),call:null,activeConvo:null,msgs:Store.get("msgs",{}),calls:Store.get("calls",[]),unread:Store.get("unread",{})};
window.Comms=C;
const name=()=>(OS.settings.name||"").trim()||C.myId||"Guest";
C.name=name;
const saveMsgs=()=>Store.set("msgs",C.msgs);

/* ---------- peer lifecycle ---------- */
let tries=0,retryT=0;
C.init=function(preferred){
  clearTimeout(retryT);
  if(typeof Peer==="undefined"){C.status="bad";C.statusText="PeerJS failed to load (offline?)";emit("status");retryT=setTimeout(()=>C.init(),8000);return;}
  if(C.peer){try{C.peer.destroy();}catch(e){}C.peer=null;}
  C.conns.clear();
  const id=norm(preferred||C.myId)||rand(); C.myId=id; Store.set("peerId",id);
  C.status="connecting";C.statusText="Connecting…";emit("status");
  let peer;
  try{peer=new Peer(PFX+id,{debug:0});}catch(e){C.status="bad";C.statusText=String(e.message||e);emit("status");return;}
  C.peer=peer;
  peer.on("open",()=>{tries=0;C.status="ok";C.statusText="Online";emit("status");});
  peer.on("connection",setupConn);
  peer.on("call",incomingCall);
  peer.on("disconnected",()=>{if(C.peer!==peer)return;C.status="connecting";C.statusText="Reconnecting…";emit("status");setTimeout(()=>{try{peer.reconnect();}catch(e){}},1500);});
  peer.on("close",()=>{if(C.peer===peer){C.status="bad";C.statusText="Closed";emit("status");}});
  peer.on("error",err=>{
    if(C.peer!==peer)return;
    if(err.type==="unavailable-id"){ // someone else has this ID: pick a fresh one
      tries++;const nid=rand();C.statusText="ID taken, using "+nid;try{peer.destroy();}catch(e){}C.peer=null;C.init(nid);return;}
    if(err.type==="peer-unavailable"){const m=/mwd-([a-z0-9]+)/.exec(err.message||"");const who=m?m[1]:null;if(who)failPending(who,"not-online");C.lastError="peer-unavailable";return;}
    if(["network","server-error","socket-error","socket-closed"].includes(err.type)){C.status="bad";C.statusText="Offline — retrying…";emit("status");clearTimeout(retryT);retryT=setTimeout(()=>C.init(),6000);return;}
    console.warn("peer error",err);
  });
};
C.setMyId=function(v){const n=norm(v);if(n.length<3){OS.notify({title:"ID too short",body:"Use 3–16 letters or numbers.",icon:"messages",sound:false});return false;}if(n===C.myId)return true;C.init(n);return true;};

/* ---------- data connections ---------- */
const pending=new Map(); // short id -> [reject fns]
function failPending(id,why){(pending.get(id)||[]).forEach(f=>f(why));pending.delete(id);}
const short=p=>String(p).replace(PFX,"");
function setupConn(conn){
  const id=short(conn.peer);
  conn.on("open",()=>{C.conns.set(id,conn);});
  conn.on("data",d=>{if(d&&d.fm){emit("fm",{id,d,conn});return;}handleData(id,d);});
  conn.on("close",()=>{if(C.conns.get(id)===conn)C.conns.delete(id);});
  conn.on("error",()=>{if(C.conns.get(id)===conn)C.conns.delete(id);});
  if(conn.open)C.conns.set(id,conn);
}
C.getConn=id=>getConn(id);
function getConn(id){
  return new Promise((res,rej)=>{
    const ex=C.conns.get(id);if(ex&&ex.open)return res(ex);
    if(!C.peer||C.status!=="ok")return rej("offline");
    const conn=C.peer.connect(PFX+id,{reliable:true,metadata:{name:name()}});
    let done=false;const fin=(f,v)=>{if(done)return;done=true;clearTimeout(to);const a=pending.get(id)||[];pending.set(id,a.filter(x=>x!==fail));f(v);};
    const fail=why=>fin(rej,why);
    pending.set(id,(pending.get(id)||[]).concat(fail));
    const to=setTimeout(()=>fail("timeout"),9000);
    conn.on("open",()=>{setupConn(conn);fin(res,conn);});
    conn.on("error",()=>fail("error"));
  });
}
C.signal=async function(id,obj){try{const c=await getConn(id);c.send(obj);return true;}catch(e){return false;}};

/* ---------- messages ---------- */
function addMsg(id,m){(C.msgs[id]=C.msgs[id]||[]).push(m);if(C.msgs[id].length>400)C.msgs[id].shift();saveMsgs();emit("msgs",id);}
C.convos=()=>Object.keys(C.msgs).map(id=>({id,last:C.msgs[id][C.msgs[id].length-1],unread:C.unread[id]||0})).filter(c=>c.last).sort((a,b)=>b.last.ts-a.last.ts);
C.markRead=id=>{if(C.unread[id]){C.unread[id]=0;Store.set("unread",C.unread);OS.badge("messages",totalUnread());emit("msgs",id);}};
const totalUnread=()=>Object.values(C.unread).reduce((a,b)=>a+b,0);
C.sendMessage=async function(id,text){
  id=norm(id);text=String(text).trim();if(!id||!text)return;
  const m={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),from:"me",text,ts:Date.now(),st:"sending"};addMsg(id,m);
  try{const c=await getConn(id);c.send({type:"msg",id:m.id,text,ts:m.ts,name:name()});m.st="sent";}catch(e){m.st="failed";}
  saveMsgs();emit("msgs",id);
};
C.retry=function(id,mid){const arr=C.msgs[id]||[];const i=arr.findIndex(x=>x.id===mid);if(i<0)return;const t=arr[i].text;arr.splice(i,1);saveMsgs();C.sendMessage(id,t);};
function handleData(from,d){
  if(!d||typeof d!=="object")return;
  if(d.type==="msg"){
    addMsg(from,{id:d.id,from:"them",text:String(d.text).slice(0,4000),ts:Date.now(),st:"ok",name:d.name});
    const c=C.conns.get(from);try{c&&c.send({type:"ack",id:d.id});}catch(e){}
    const viewing=C.activeConvo===from&&WM.focused&&WM.focused.id==="messages";
    if(!viewing){C.unread[from]=(C.unread[from]||0)+1;Store.set("unread",C.unread);OS.badge("messages",totalUnread());
      OS.notify({title:d.name&&d.name!==from?d.name+" ("+from+")":from,body:String(d.text).slice(0,120),icon:"messages",onclick:()=>{WM.open("messages",{convo:from});}});}
  }else if(d.type==="ack"){const arr=C.msgs[from]||[];const m=arr.find(x=>x.id===d.id);if(m){m.st="delivered";saveMsgs();emit("msgs",from);}}
  else if(d.type==="decline"||d.type==="busy"){if(C.call&&C.call.dir==="out"&&C.call.peerId===from)endCall(d.type==="busy"?"Busy":"Declined");}
  else if(d.type==="cancel"){if(C.call&&C.call.dir==="in"&&C.call.peerId===from&&C.call.status==="ringing")endCall("Missed call");}
}

/* ---------- calls ---------- */
let ringIv=0,ringBanner=null,ringTo=0,tickIv=0;
function logCall(c,result){C.calls.unshift({peer:c.peerId,kind:c.kind,dir:c.dir,ts:Date.now(),dur:c.startedAt?Math.round((Date.now()-c.startedAt)/1000):0,result});C.calls=C.calls.slice(0,40);Store.set("calls",C.calls);}
function stopRing(){clearInterval(ringIv);clearTimeout(ringTo);ringIv=0;if(ringBanner){ringBanner.close();ringBanner=null;}}
async function getMedia(kind){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error("This browser has no camera/microphone API (needs HTTPS).");
  try{return await navigator.mediaDevices.getUserMedia({audio:true,video:kind==="video"?{width:{ideal:1280},height:{ideal:720}}:false});}
  catch(e){if(kind==="video"){try{const s=await navigator.mediaDevices.getUserMedia({audio:true,video:false});OS.notify({title:"No camera",body:"Joining with audio only.",icon:"facetime",sound:false});return s;}catch(e2){throw e2;}}throw e;}
}
C.startCall=async function(id,kind){
  id=norm(id);kind=kind||"video";
  if(!id)return OS.notify({title:"Enter a friend ID",body:"Ask your friend for the ID shown in their My ID field.",icon:kind==="video"?"facetime":"phone",sound:false});
  if(id===C.myId)return OS.notify({title:"That's your own ID",body:"Open the site in a second browser or device and call that ID.",icon:"phone",sound:false});
  if(C.call)return OS.notify({title:"Already in a call",icon:"phone",sound:false});
  if(!C.peer||C.status!=="ok")return OS.notify({title:"Not connected",body:"Waiting for the PeerJS server ("+C.statusText+").",icon:"phone",sound:false});
  let stream;try{stream=await getMedia(kind);}catch(e){return OS.notify({title:"Can't access "+(kind==="video"?"camera/microphone":"microphone"),body:String(e.message||e.name),icon:kind==="video"?"facetime":"phone",timeout:7000});}
  const call={dir:"out",kind,peerId:id,status:"ringing",local:stream,remote:null,muted:false,camOff:false,startedAt:0};C.call=call;
  const mc=C.peer.call(PFX+id,stream,{metadata:{kind,name:name()}});call.mc=mc;
  if(!mc){endCall("Failed");return;}
  pending.set(id,(pending.get(id)||[]).concat(why=>{if(C.call===call&&call.status==="ringing")endCall(why==="not-online"?id+" isn't online":"Failed");}));
  mc.on("stream",rs=>{call.remote=rs;if(call.status!=="active"){call.status="active";call.startedAt=Date.now();stopRing();startTick();}emit("call");});
  mc.on("close",()=>{if(C.call===call)endCall(call.status==="active"?"Ended":"No answer");});
  mc.on("error",()=>{if(C.call===call)endCall("Failed");});
  ringTo=setTimeout(()=>{if(C.call===call&&call.status==="ringing"){C.signal(id,{type:"cancel"});endCall("No answer");}},45000);
  WM.open(kind==="video"?"facetime":"phone");emit("call");
};
function incomingCall(mc){
  const from=short(mc.peer),kind=(mc.metadata&&mc.metadata.kind)||"video",nm=(mc.metadata&&mc.metadata.name)||from;
  if(C.call){C.signal(from,{type:"busy"});try{mc.close();}catch(e){}return;}
  const call={dir:"in",kind,peerId:from,peerName:nm,status:"ringing",local:null,remote:null,mc,muted:false,camOff:false,startedAt:0};C.call=call;
  mc.on("stream",rs=>{call.remote=rs;emit("call");});
  mc.on("close",()=>{if(C.call===call)endCall(call.status==="active"?"Ended":"Missed call");});
  mc.on("error",()=>{if(C.call===call)endCall("Failed");});
  const ring=()=>OS.beep([784,988,784],.14);ring();ringIv=setInterval(ring,2200);
  ringBanner=OS.notify({title:(kind==="video"?"FaceTime Video":"Phone Audio")+" · "+nm,body:from+" is calling…",icon:kind==="video"?"facetime":"phone",sticky:true,sound:false,force:true,
    actions:[{label:"Decline",cls:"red",fn:()=>C.decline()},{label:"Accept",cls:"green",fn:()=>C.answer()}]});
  ringTo=setTimeout(()=>{if(C.call===call&&call.status==="ringing")endCall("Missed call");},45000);
  emit("call");
}
C.answer=async function(){
  const call=C.call;if(!call||call.dir!=="in"||call.status!=="ringing")return;
  stopRing();call.status="connecting";emit("call");
  let stream=null;try{stream=await getMedia(call.kind);}catch(e){OS.notify({title:"No microphone access",body:"Answering listen-only. "+String(e.message||e.name),icon:"phone",timeout:6000});}
  if(C.call!==call)return;
  call.local=stream;try{call.mc.answer(stream||undefined);}catch(e){endCall("Failed");return;}
  call.status="active";call.startedAt=Date.now();startTick();WM.open(call.kind==="video"?"facetime":"phone");emit("call");
};
C.decline=function(){const call=C.call;if(!call||call.dir!=="in")return;C.signal(call.peerId,{type:"decline"});endCall("Declined",true);};
C.hangup=function(){const call=C.call;if(!call)return;if(call.status==="ringing"&&call.dir==="out")C.signal(call.peerId,{type:"cancel"});endCall("Ended",true);};
C.toggleMute=function(){const c=C.call;if(!c||!c.local)return;c.muted=!c.muted;c.local.getAudioTracks().forEach(t=>t.enabled=!c.muted);emit("call");};
C.toggleCam=function(){const c=C.call;if(!c||!c.local)return;c.camOff=!c.camOff;c.local.getVideoTracks().forEach(t=>t.enabled=!c.camOff);emit("call");};
function startTick(){clearInterval(tickIv);tickIv=setInterval(()=>emit("tick"),1000);}
function endCall(reason,silent){
  const call=C.call;if(!call||call.status==="ended")return;
  stopRing();clearInterval(tickIv);
  call.status="ended";call.reason=reason;
  try{call.mc&&call.mc.close();}catch(e){}
  if(call.local)call.local.getTracks().forEach(t=>t.stop());
  logCall(call,reason);
  if(call.dir==="in"&&/Missed/.test(reason))OS.notify({title:"Missed "+(call.kind==="video"?"FaceTime":"call"),body:"from "+(call.peerName||call.peerId),icon:call.kind==="video"?"facetime":"phone",force:true});
  else if(call.dir==="out"&&/Declined|Busy|No answer|online|Failed/.test(reason))OS.notify({title:call.kind==="video"?"FaceTime":"Phone",body:reason,icon:call.kind==="video"?"facetime":"phone",sound:false});
  emit("call");
  setTimeout(()=>{if(C.call===call){C.call=null;emit("call");}},1600);
}
const fmt=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");};
C.fmt=fmt;

/* ---------- shared UI ---------- */
function initials(id){return (id||"?").slice(0,2).toUpperCase();}
function myIdField(){
  const inp=h("input",{value:C.myId||"",spellcheck:"false",title:"Your ID — share this with a friend. Edit and press Enter to choose your own."});
  const st=h("span",{class:"st"});
  const copy=h("button",{title:"Copy",html:Icons.sym("copy",12,1.6),onclick:()=>{navigator.clipboard&&navigator.clipboard.writeText(C.myId).then(()=>OS.notify({title:"ID copied",body:C.myId,icon:"messages",sound:false,timeout:1800})).catch(()=>{inp.select();document.execCommand("copy");});}});
  const el=h("div",{class:"myid"},h("label",null,"My ID"),inp,st,copy);
  const upd=()=>{if(document.activeElement!==inp)inp.value=C.myId||"";st.className="st "+(C.status==="ok"?"ok":C.status==="bad"?"bad":"");st.title=C.statusText;};
  inp.addEventListener("keydown",e=>{if(e.key==="Enter"){C.setMyId(inp.value);inp.blur();}});inp.addEventListener("blur",()=>{inp.value=C.myId||"";});
  on("status",upd);upd();return el;
}
C.myIdField=myIdField;

/* CallView: the in-call stage shared by FaceTime and Phone */
function callView(w,kind){
  const stage=h("div",{class:"call-stage"});
  const remoteV=kind==="video"?h("video",{class:"remote",autoplay:true,playsinline:true}):h("audio",{autoplay:true});
  const localV=kind==="video"?h("video",{class:"local",autoplay:true,muted:true,playsinline:true}):null; if(localV)localV.muted=true;
  const av=h("div",{class:"avatar"}),nm=h("div",{class:"nm"}),stt=h("div",{class:"stt"});
  const info=h("div",{class:"call-info"},av,nm,stt);
  const bMute=h("button",{title:"Mute",onclick:C.toggleMute}),bCam=kind==="video"?h("button",{title:"Camera",onclick:C.toggleCam}):null,bEnd=h("button",{class:"end",title:"End",html:Icons.sym("end",24,1.6),onclick:C.hangup});
  const bAcc=h("button",{class:"end",style:"background:var(--green)",title:"Accept",html:Icons.sym("phoneic",22),onclick:C.answer});
  const bar=h("div",{class:"call-bar glass"},bMute,bCam,bEnd);
  [remoteV,localV,info,bar].forEach(x=>x&&stage.append(x));
  function update(){
    const c=C.call; if(!c||c.kind!==kind){return false;}
    nm.textContent=c.peerName||c.peerId;av.textContent=initials(c.peerId);
    const act=c.status==="active";
    stt.textContent=c.status==="ringing"?(c.dir==="out"?"Calling…":"Incoming "+(kind==="video"?"video":"audio")+" call"):c.status==="connecting"?"Connecting…":c.status==="ended"?(c.reason||"Ended"):fmt((Date.now()-c.startedAt)/1000);
    if(remoteV.srcObject!==c.remote)remoteV.srcObject=c.remote||null;
    if(localV&&localV.srcObject!==c.local)localV.srcObject=c.local||null;
    if(remoteV.play)remoteV.play&&remoteV.play().catch(()=>{});
    const showInfo=!(kind==="video"&&c.remote&&act);info.style.display=showInfo?"":"none";
    if(localV)localV.style.display=c.local&&!c.camOff?"":"none";
    bMute.innerHTML=Icons.sym(c.muted?"micoff":"mic",22,1.5);bMute.classList.toggle("off",c.muted);
    if(bCam){bCam.innerHTML=Icons.sym(c.camOff?"videooff":"video",22,1.5);bCam.classList.toggle("off",c.camOff);}
    bar.style.display=c.status==="ended"?"none":"";
    bMute.style.display=c.local?"":"none";if(bCam)bCam.style.display=c.local?"":"none";
    return true;
  }
  return{el:stage,update};
}

/* ---------- Messages app ---------- */
WM.register({id:"messages",name:"Messages",w:860,h:560,mount(w,opts){
  let cur=opts&&opts.convo||(C.convos()[0]&&C.convos()[0].id)||null,composing=!cur;
  const list=h("div",{class:"scroll",style:"flex:1;overflow:auto"});
  const side=h("div",{class:"sidebar",style:"width:250px"},C.myIdField(),h("div",{class:"row",style:"justify-content:space-between;padding:4px 6px 8px"},h("b",{style:"font-size:15px"},"Messages"),h("button",{class:"btn",title:"New message",html:Icons.sym("compose",15,1.6),onclick:()=>{composing=true;cur=null;render();}})),list);
  const head=h("div",{class:"msg-head"}),log=h("div",{class:"msg-log"}),inp=h("input",{class:"input",placeholder:"Message",autocomplete:"off"}),send=h("button",{class:"btn primary",onclick:go},"Send");
  const foot=h("div",{class:"msg-in"},inp,send);
  const main=h("div",{class:"pane"},head,log,foot);
  w.body.append(side,main);
  function go(){const t=inp.value.trim();if(!t)return;if(!cur){const to=$("input.to",head);if(to){cur=C.norm(to.value);composing=false;}}if(!cur)return;inp.value="";C.sendMessage(cur,t);C.activeConvo=cur;render();}
  inp.addEventListener("keydown",e=>{if(e.key==="Enter")go();});
  function render(){
    C.activeConvo=cur;if(cur&&WM.focused===w)C.markRead(cur);
    list.innerHTML="";const cs=C.convos();
    if(cur&&!cs.find(c=>c.id===cur))cs.unshift({id:cur,last:{text:"New conversation",ts:Date.now()},unread:0});
    cs.forEach(c=>list.append(h("div",{class:"cv-it"+(c.id===cur?" sel":""),onclick:()=>{cur=c.id;composing=false;render();}},h("div",{class:"avatar"},initials(c.id)),h("div",{class:"meta"},h("b",null,c.id),h("span",{class:"muted"},(c.last.from==="me"?"You: ":"")+c.last.text)),c.unread?h("div",{class:"unread"}):null)));
    if(!cs.length)list.append(h("div",{class:"empty"},"No conversations yet.",h("br"),"Tap the compose button and enter a friend's ID."));
    head.innerHTML="";
    if(composing||!cur){head.append(h("span",{class:"muted"},"To:"),h("input",{class:"input to",placeholder:"Friend's ID (e.g. k7q2xm)",style:"max-width:260px",onkeydown:e=>{if(e.key==="Enter"){const v=C.norm(e.target.value);if(v){cur=v;composing=false;render();inp.focus();}}}}));setTimeout(()=>{const t=$("input.to",head);t&&t.focus();},10);
      log.innerHTML="";log.append(h("div",{class:"empty"},h("b",{style:"font-size:16px"},"New Message"),h("br"),"Type your friend's ID above and press Enter.",h("br"),"They need this site open to receive it."));return;}
    head.append(h("div",{class:"avatar",style:"width:26px;height:26px;font-size:11px"},initials(cur)),h("span",null,cur),
      h("button",{class:"btn",title:"FaceTime video",html:Icons.sym("video",16,1.5),onclick:()=>C.startCall(cur,"video")}),h("button",{class:"btn",title:"Audio call",html:Icons.sym("phoneic",15),onclick:()=>C.startCall(cur,"audio")}));
    const atBottom=log.scrollHeight-log.scrollTop-log.clientHeight<60||!log.childElementCount;
    log.innerHTML="";const arr=C.msgs[cur]||[];let lastTs=0;
    if(!arr.length)log.append(h("div",{class:"empty"},"Say hi to "+cur+" 👋"));
    arr.forEach((m,i)=>{
      if(m.ts-lastTs>15*60*1000)log.append(h("div",{class:"bub-time"},new Date(m.ts).toLocaleString([],{weekday:"short",hour:"numeric",minute:"2-digit"})));lastTs=m.ts;
      log.append(h("div",{class:"bub "+(m.from==="me"?"me":"them")+(m.st==="failed"?" fail":""),onclick:m.st==="failed"?()=>C.retry(cur,m.id):null},m.text));
      if(m.from==="me"&&i===arr.length-1)log.append(h("div",{class:"bub-st"},m.st==="sending"?"Sending…":m.st==="failed"?"Not Delivered — tap to retry (is "+cur+" online?)":m.st==="delivered"?"Delivered":"Sent"));
    });
    if(atBottom)log.scrollTop=log.scrollHeight;
  }
  on("msgs",render);w.onfocus=()=>{if(cur)C.markRead(cur);};
  w.onopen=o=>{if(o&&o.convo){cur=C.norm(o.convo);composing=false;render();}};
  w.onclose=()=>{C.activeConvo=null;};
  render();setTimeout(()=>inp.focus(),50);
}});

/* ---------- FaceTime app ---------- */
WM.register({id:"facetime",name:"FaceTime",w:780,h:520,mount(w){
  const friend=h("input",{class:"input",placeholder:"Friend's ID",style:"text-align:center;font-size:16px",autocomplete:"off"});
  const vbtn=h("button",{class:"btn green",style:"padding:9px 18px",onclick:()=>C.startCall(friend.value,"video"),html:Icons.sym("video",17,1.6)+" &nbsp;Video Call"});
  friend.addEventListener("keydown",e=>{if(e.key==="Enter")C.startCall(friend.value,"video");});
  const recent=h("div",{class:"scroll",style:"flex:1;overflow:auto"});
  const side=h("div",{class:"sidebar",style:"width:230px"},C.myIdField(),h("h5",null,"Recents"),recent);
  const home=h("div",{class:"ft-home"},
    h("div",{html:Icons.app("facetime"),style:"width:88px;height:88px"}),h("div",{class:"ft-hero"},"FaceTime"),
    h("div",{class:"muted",style:"max-width:360px"},"Call a friend over an encrypted peer-to-peer connection. Share your ID, enter theirs, and both keep this page open."),
    h("div",{class:"ft-card glass"},friend,h("div",{style:"height:10px"}),vbtn));
  const stageHost=h("div",{style:"position:absolute;inset:0;display:none"});
  const main=h("div",{class:"pane"},home,stageHost);
  w.body.append(side,main);
  let cv=null;
  function renderRecent(){recent.innerHTML="";const r=C.calls.filter(c=>c.kind==="video");if(!r.length)recent.append(h("div",{class:"empty",style:"font-size:12px"},"No recent video calls"));
    r.slice(0,12).forEach(c=>recent.append(h("div",{class:"cv-it",onclick:()=>{friend.value=c.peer;}},h("div",{class:"avatar"},initials(c.peer)),h("div",{class:"meta"},h("b",{style:c.result==="Missed call"?"color:var(--red)":""},c.peer),h("span",{class:"muted"},(c.dir==="in"?"Incoming · ":"Outgoing · ")+c.result+(c.dur?" · "+C.fmt(c.dur):""))))));}
  function sync(){
    const c=C.call;
    if(c&&c.kind==="video"){if(!cv){cv=callView(w,"video");stageHost.innerHTML="";stageHost.append(cv.el);}stageHost.style.display="block";cv.update();}
    else{stageHost.style.display="none";cv=null;stageHost.innerHTML="";}
    renderRecent();
    if(c&&c.kind==="audio")vbtn.disabled=true;else vbtn.disabled=false;
  }
  const f=()=>{if(!w.el.isConnected)return;sync();};
  on("call",f);on("tick",()=>{if(cv&&w.el.isConnected)cv.update();});sync();
}});

/* ---------- Phone app ---------- */
WM.register({id:"phone",name:"Phone",w:420,h:620,mount(w){
  let mode="id",num="";
  const seg=h("div",{class:"seg"},h("button",{class:"on",onclick:()=>setMode("id")},"Friend ID"),h("button",{onclick:()=>setMode("pad")},"Keypad"));
  const body=h("div",{class:"ph-main"}),stageHost=h("div",{style:"position:absolute;inset:0;display:none"});
  const pane=h("div",{class:"pane",style:"overflow:hidden"},h("div",{style:"padding:10px 14px 0;display:flex;justify-content:center;flex-direction:column;gap:8px;align-items:center;width:100%"},C.myIdField().cloneNode?null:null),body,stageHost);
  pane.firstChild.remove();
  const idRow=h("div",{style:"width:100%;padding:10px 14px 0"},C.myIdField());
  pane.prepend(idRow);
  w.body.append(pane);
  function setMode(m){mode=m;$$("button",seg).forEach((b,i)=>b.classList.toggle("on",(i===0)===(m==="id")));renderBody();}
  function renderBody(){
    body.innerHTML="";body.append(seg);
    if(mode==="id"){
      const f=h("input",{class:"input",placeholder:"Friend's ID",style:"text-align:center;font-size:18px;margin-top:14px",autocomplete:"off"});
      f.addEventListener("keydown",e=>{if(e.key==="Enter")C.startCall(f.value,"audio");});
      body.append(h("div",{class:"muted",style:"text-align:center;margin-top:10px"},"Audio call over WebRTC. Your friend needs this site open."),f,
        h("button",{class:"btn green",style:"padding:10px 26px;margin-top:6px",html:Icons.sym("phoneic",16)+" &nbsp;Call",onclick:()=>C.startCall(f.value,"audio")}));
    }else{
      const disp=h("div",{class:"dial-num"},num||" ");
      const keys=[["1",""],["2","ABC"],["3","DEF"],["4","GHI"],["5","JKL"],["6","MNO"],["7","PQRS"],["8","TUV"],["9","WXYZ"],["*",""],["0","+"],["#",""]];
      const pad=h("div",{class:"dial"},keys.map(k=>h("button",{onclick:()=>{num+=k[0];disp.textContent=num;}},k[0],k[1]?h("small",null,k[1]):null)));
      const call=h("button",{class:"btn green",style:"width:70px;height:70px;border-radius:50%;margin:4px auto 0;display:grid;place-items:center",html:Icons.sym("phoneic",26),title:"Call with your phone app (tel:)",onclick:()=>{if(!num)return;const a=h("a",{href:"tel:"+num.replace(/[^\d+*#]/g,"")});document.body.append(a);a.click();a.remove();}});
      const del=h("button",{class:"btn",style:"position:absolute;right:30px;margin-top:-52px",onclick:()=>{num=num.slice(0,-1);disp.textContent=num||" ";}},"⌫");
      body.append(disp,pad,call,h("div",{class:"muted",style:"font-size:11px;text-align:center"},"Dials real phone numbers by opening your device's tel: handler (FaceTime / Phone app on your phone or Mac)."));
    }
    const r=C.calls.filter(c=>c.kind==="audio");
    if(r.length){const rc=h("div",{class:"recent"},h("h5",{class:"muted",style:"margin:8px 0 2px;font-size:11px"},"Recents"));r.slice(0,6).forEach(c=>rc.append(h("div",{class:"r"},h("span",null,c.peer),h("span",{class:"muted"},c.result+(c.dur?" · "+C.fmt(c.dur):"")))));body.append(rc);}
  }
  let cv=null;
  function sync(){const c=C.call;
    if(c&&c.kind==="audio"){if(!cv){cv=callView(w,"audio");stageHost.innerHTML="";stageHost.append(cv.el);}stageHost.style.display="block";cv.update();}
    else{if(cv){renderBody();}stageHost.style.display="none";cv=null;stageHost.innerHTML="";}}
  on("call",()=>{if(w.el.isConnected)sync();});on("tick",()=>{if(cv&&w.el.isConnected)cv.update();});
  renderBody();sync();
}});

// start signalling as soon as the desktop loads so incoming messages/calls work even with no app open
addEventListener("load",()=>{C.init();OS.badge("messages",totalUnread());});
})();
