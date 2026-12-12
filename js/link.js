/* Device linking with a code. A signed-in "phone" shows a 6-digit code + QR (5 min, single use, 5 attempts); another device types it, the phone
   asks "Allow <device> to sign in?", then sends the SITE account bundle (profile, preferences, glass level, dock/Control Center layout, Notes, Siri history)
   over a PeerJS data channel (PeerJS cloud broker, or OS.settings.peerHost = "host[:port][/path]"). The payload is AES-GCM encrypted with a key derived
   from the code by HKDF-SHA256 on top of DTLS. NO Google OAuth tokens, client IDs or API keys are ever part of the bundle. */
(function(){
const PFX="macweb-link-",SALT="macweb-link-v1:",MAX_ATTEMPTS=5,TTL=300000;
const te=new TextEncoder(),td=new TextDecoder(),subtle=crypto.subtle;
const ev={};const on=(e,f)=>(ev[e]=ev[e]||[]).push(f),emit=(e,a)=>(ev[e]||[]).forEach(f=>{try{f(a);}catch(x){console.error(x);}});
const b64=u=>{let s="";const a=new Uint8Array(u);for(let i=0;i<a.length;i+=0x8000)s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000));return btoa(s);};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const cat=(a,b)=>{const o=new Uint8Array(a.length+b.length);o.set(a);o.set(b,a.length);return o;};
const L=window.Link={on,emit,host:null,join:null,MAX_ATTEMPTS,TTL};
const SECRET=/key|token|secret|client|passw|turn|cred|auth|proxy|peer|custom|oauth/i;
L.deviceName=()=>{const u=navigator.userAgent;const os=/iPhone/.test(u)?"iPhone":/iPad/.test(u)?"iPad":/Android/.test(u)?"Android":/Mac OS X/.test(u)?"Mac":/Windows/.test(u)?"Windows PC":/Linux/.test(u)?"Linux PC":"device";
  const br=/Edg\//.test(u)?"Edge":/Firefox\//.test(u)?"Firefox":/Chrome\//.test(u)?"Chrome":/Safari\//.test(u)?"Safari":"Browser";return br+" on "+os;};
L.codeId=async code=>{const d=new Uint8Array(await subtle.digest("SHA-256",te.encode(SALT+code)));return PFX+Array.from(d.slice(0,10),x=>x.toString(16).padStart(2,"0")).join("");};
const key=async(code,nr,np)=>{const km=await subtle.importKey("raw",te.encode(code),"HKDF",false,["deriveKey"]);
  return subtle.deriveKey({name:"HKDF",hash:"SHA-256",salt:cat(nr,np),info:te.encode("macweb-link-aes-gcm")},km,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);};
const enc=async(k,o)=>{const iv=rnd(12);return b64(cat(iv,new Uint8Array(await subtle.encrypt({name:"AES-GCM",iv},k,te.encode(JSON.stringify(o))))));};
const dec=async(k,s)=>{const u=unb64(s);return JSON.parse(td.decode(await subtle.decrypt({name:"AES-GCM",iv:u.slice(0,12)},k,u.slice(12))));};
L._enc=enc;L._dec=dec;L._key=key;
const peerOpts=()=>{const s=String((window.OS&&OS.settings&&OS.settings.peerHost)||"").trim();if(!s)return {};const m=/^(?:(https?):\/\/)?([^:\/]+)(?::(\d+))?(\/.*)?$/.exec(s);if(!m)return {};
  return {host:m[2],port:+m[3]||(m[1]==="http"?80:443),path:m[4]||"/",secure:m[1]!=="http"};};
const newCode=()=>{let n;do{n=new Uint32Array(1);crypto.getRandomValues(n);}while(n[0]>=4294000000);return String(n[0]%1000000).padStart(6,"0");};
const openPeer=(id)=>new Promise((res,rej)=>{if(typeof Peer==="undefined")return rej(new Error("PeerJS failed to load (offline?)"));
  let p;try{p=new Peer(id,Object.assign({debug:0},peerOpts()));}catch(e){return rej(e);}
  const t=setTimeout(()=>{try{p.destroy();}catch(e){}rej(new Error("Could not reach the PeerJS broker."));},15000);
  p.on("open",()=>{clearTimeout(t);res(p);});p.on("error",e=>{clearTimeout(t);try{p.destroy();}catch(x){}const er=new Error(e.type==="unavailable-id"?"id-taken":(e.message||String(e)));er.type=e.type;rej(er);});});

/* ---------- the bundle (site data only) ---------- */
L.collect=()=>{
  const u=window.Account&&Account.user;if(!u)throw new Error("Not signed in");
  const settings={};Object.keys(OS.settings).forEach(k=>{if(SECRET.test(k))return;const v=OS.settings[k];if(typeof v==="function")return;
    if(k==="wallpaper"&&String(v).startsWith("custom:"))return;settings[k]=v;});
  return {v:1,profile:{name:u.name||"",given:u.given||"",email:u.email||"",picture:u.picture||"",sub:u.sub||""},settings,
    glass:localStorage.getItem("mw.glass2"),
    cc:{ccLayout:Store.get("ccLayout",null),ccAlt:Store.get("ccAlt",null),ccMenubar:Store.get("ccMenubar",null),lpOrder:Store.get("lpOrder",null)},
    notes:Store.get("notes",[]),siri:Store.get("siriConvs",null)};
};
L.apply=(b,from,fromId)=>{
  if(!b||b.v!==1||!b.profile)throw new Error("Unrecognised account bundle");
  const p=b.profile;Account.user={name:p.name,given:p.given,email:p.email,picture:p.picture,sub:p.sub,at:Date.now(),linked:true,linkedFrom:from,linkedAt:Date.now()};
  Store.set("gAccount",Account.user);
  Object.keys(b.settings||{}).forEach(k=>{if(!SECRET.test(k))OS.settings[k]=b.settings[k];});OS.saveSettings();
  if(b.glass)localStorage.setItem("mw.glass2",b.glass);
  const cc=b.cc||{};Object.keys(cc).forEach(k=>{if(cc[k]!=null)Store.set(k,cc[k]);});
  if(Array.isArray(b.notes))Store.set("notes",b.notes);if(b.siri!=null)Store.set("siriConvs",b.siri);
  L.addDevice(fromId,from,"phone");
  try{OS.setWallpaper(OS.settings.wallpaper);OS.setTheme(OS.settings.theme);OS.setDock();OS.setAccent(OS.settings.accent);}catch(e){}
  Account.emit();
};
L.devices=()=>Store.get("linkedDevices",[]);
L.addDevice=(id,name,kind)=>{if(!id)return;const a=L.devices().filter(d=>d.id!==id);a.push({id,name,kind,at:Date.now()});Store.set("linkedDevices",a);emit("devices");};

/* ---------- phone side: show a code ---------- */
const setH=(patch)=>{if(L.host)Object.assign(L.host,patch);emit("host");};
L.stop=(status)=>{const H=L.host;if(!H)return;clearTimeout(H.timer);clearInterval(H.tick);try{H.peer&&H.peer.destroy();}catch(e){}H.peer=null;H.active=false;if(status)H.status=status;H.code=status==="waiting"?H.code:H.code;emit("host");};
L.start=async()=>{
  L.stop();const H=L.host={code:"",qr:"",expires:0,attempts:0,status:"starting",pending:null,busy:false,active:true,peer:null,error:""};emit("host");
  let peer=null,code="";
  for(let i=0;i<6&&!peer;i++){code=newCode();try{peer=await openPeer(await L.codeId(code));}catch(e){if(e.type==="id-taken")continue;H.status="error";H.error=e.message;H.active=false;emit("host");return;}}
  if(!peer){H.status="error";H.error="Could not reserve a code. Try again.";H.active=false;emit("host");return;}
  H.peer=peer;H.code=code;H.expires=Date.now()+TTL;H.status="waiting";
  const url=new URL(location.href);url.search="";url.hash="";url.searchParams.set("link",code);H.url=url.toString();
  try{H.qr=QR.svg(H.url,{scale:5,border:2});}catch(e){H.qr="";}
  H.timer=setTimeout(()=>{if(H.active&&H.status!=="approve")L.stop("expired");},TTL);H.tick=setInterval(()=>emit("host"),1000);
  peer.on("connection",conn=>serve(H,conn));
  emit("host");
};
function serve(H,conn){
  const reject=(t)=>{conn.on("open",()=>{try{conn.send({t});}catch(e){}setTimeout(()=>{try{conn.close();}catch(e){}},300);});};
  if(!H.active)return reject("closed");
  if(H.attempts>=MAX_ATTEMPTS){reject("locked");return;}
  H.attempts++;
  if(H.busy){reject("busy");if(H.attempts>=MAX_ATTEMPTS)L.stop("locked");return;}
  H.busy=true;let k=null,np=null;
  const fail=(t)=>{try{conn.send({t});}catch(e){}H.busy=false;H.pending=null;setTimeout(()=>{try{conn.close();}catch(e){}},300);if(H.attempts>=MAX_ATTEMPTS)L.stop("locked");else emit("host");};
  conn.on("open",()=>{});
  conn.on("data",async m=>{
    try{
      if(!m||!H.active)return;
      if(m.t==="hello"&&!k){np=rnd(16);k=await key(H.code,unb64(m.n),np);conn.send({t:"challenge",n:b64(np)});}
      else if(m.t==="req"&&k&&!H.pending){
        let d;try{d=await dec(k,m.ct);}catch(e){return fail("bad");}
        if(!d||d.cmd!=="link")return fail("bad");
        H.pending={name:String(d.name||"Unknown device").slice(0,60),devId:String(d.devId||"").slice(0,40),conn,k};H.status="approve";emit("host");L.sheet(H);
      }
    }catch(e){fail("bad");}
  });
  conn.on("close",()=>{if(!H.pending){H.busy=false;}});
}
L.allow=async()=>{const H=L.host;if(!H||!H.pending)return;const P=H.pending;
  try{const ct=await enc(P.k,{ok:true,bundle:L.collect(),devId:(window.Comms&&Comms.myId)||"",name:L.deviceName()});P.conn.send({t:"result",ct});
    L.addDevice(P.devId,P.name,"device");H.pending=null;H.sentTo=P.name;L.stop("done");}catch(e){H.error=e.message;L.stop("error");}
  L.closeSheet();};
L.deny=()=>{const H=L.host;if(!H||!H.pending)return;try{H.pending.conn.send({t:"denied"});}catch(e){}H.pending=null;L.stop("denied");L.closeSheet();};
L.sheet=H=>{L.closeSheet();const el=h("div",{class:"link-sheet glass",id:"link-sheet"},h("b",null,"Allow \u201C"+H.pending.name+"\u201D to sign in?"),
  h("p",null,"It will receive your name, email, picture, preferences, Notes and Siri history. Google sign-in tokens are never shared."),
  h("div",{class:"row"},h("button",{class:"btn",id:"link-deny",onclick:()=>L.deny()},"Don\u2019t Allow"),h("button",{class:"btn primary",id:"link-allow",onclick:()=>L.allow()},"Allow")));
  document.body.append(el);};
L.closeSheet=()=>{const e=document.getElementById("link-sheet");if(e)e.remove();};

/* ---------- other device: type the code ---------- */
const fails=[];let lockedUntil=0;
L.joinWithCode=async(code)=>{
  code=String(code||"").replace(/\D/g,"");
  const J=L.join={status:"connecting",error:"",from:""};emit("join");
  const finish=(status,error)=>{J.status=status;J.error=error||"";emit("join");};
  if(!/^\d{6}$/.test(code)){finish("error","Enter the 6-digit code.");return false;}
  if(Date.now()<lockedUntil){finish("error","Too many attempts. Try again in "+Math.ceil((lockedUntil-Date.now())/1000)+" s.");return false;}
  const bad=(why)=>{const n=Date.now();fails.push(n);while(fails.length&&n-fails[0]>60000)fails.shift();if(fails.length>=3){lockedUntil=n+30000;fails.length=0;}finish("error",why);return false;};
  let peer=null;
  try{
    peer=await openPeer();const conn=peer.connect(await L.codeId(code),{reliable:true,serialization:"json"});
    const inbox=[];let wake=null;conn.on("data",m=>{inbox.push(m);if(wake)wake();});
    const next=(ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>{wake=null;rej(new Error("timeout"));},ms);const chk=()=>{if(inbox.length){clearTimeout(t);wake=null;res(inbox.shift());}};wake=chk;chk();});
    await new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error("nodevice")),12000);conn.on("open",()=>{clearTimeout(t);res();});conn.on("error",()=>rej(new Error("nodevice")));peer.on("error",e=>{if(e.type==="peer-unavailable"){clearTimeout(t);rej(new Error("nodevice"));}});});
    const nr=rnd(16);conn.send({t:"hello",n:b64(nr)});
    const ch=await next(8000);if(ch.t==="locked")return bad("That code is locked after too many attempts. Show a new code on the other device.");
    if(ch.t==="busy"||ch.t==="closed")return bad("The other device is busy. Try again.");
    if(ch.t!=="challenge")return bad("Unexpected reply.");
    const k=await key(code,nr,unb64(ch.n));
    conn.send({t:"req",ct:await enc(k,{cmd:"link",name:L.deviceName(),devId:(window.Comms&&Comms.myId)||""})});
    J.status="waiting";emit("join");
    const r=await next(120000);
    if(r.t==="denied"){finish("denied","The other device declined.");return false;}
    if(r.t==="bad")return bad("Wrong code.");
    if(r.t==="locked")return bad("That code is locked.");
    if(r.t!=="result")return bad("Unexpected reply.");
    const d=await dec(k,r.ct);if(!d||!d.ok)return bad("Link failed.");
    L.apply(d.bundle,d.name||"phone",d.devId);J.from=d.name||"phone";finish("done");return true;
  }catch(e){return bad(e.message==="nodevice"?"No device is showing that code. It may have expired.":e.message==="timeout"?"The other device didn\u2019t answer.":(e.message||"Could not link."));}
  finally{setTimeout(()=>{try{peer&&peer.destroy();}catch(e){}},1500);}
};

/* ---------- Settings panel (self-updating) ---------- */
const fmt=c=>c.slice(0,3)+" "+c.slice(3);
L.panel=()=>{
  const box=h("div",{class:"link-panel"});
  const draw=()=>{if(!box.isConnected&&box.__drawn)return;box.__drawn=true;box.innerHTML="";const A=Account,H=L.host,J=L.join;
    if(A.user&&A.user.linked){box.append(h("div",{class:"set-card pad link-card"},h("b",null,"Linked from "+(A.user.linkedFrom||"phone")),h("div",{class:"muted",id:"link-linked",style:"font-size:12px;margin-top:4px"},"Linked from phone \u00B7 "+new Date(A.user.linkedAt||Date.now()).toLocaleString()+". Sign out below removes this account from this device.")));return;}
    if(A.user){
      const c=h("div",{class:"set-card pad link-card"},h("b",null,"Link another device"),h("div",{class:"muted",style:"font-size:12px;margin:4px 0 10px"},"Show a code, then enter it on the other device\u2019s Settings \u203A sign in screen. Your name, preferences, Notes and Siri history move over; Google tokens never do."));
      if(!H||!H.active&&H.status!=="done"&&H.status!=="expired"&&H.status!=="locked"&&H.status!=="denied"&&H.status!=="error")c.append(h("button",{class:"btn primary",id:"link-show",onclick:()=>L.start()},"Show Code"));
      else if(H.status==="starting")c.append(h("div",{class:"muted"},"Connecting\u2026"));
      else if(H.status==="waiting"||H.status==="approve"){const left=Math.max(0,Math.round((H.expires-Date.now())/1000));
        const qr=h("div",{class:"link-qr",id:"link-qr"});qr.innerHTML=H.qr;
        c.append(h("div",{class:"link-code-row"},h("div",null,h("div",{class:"link-code",id:"link-code"},fmt(H.code)),h("div",{class:"muted",id:"link-exp",style:"font-size:12px"},H.status==="approve"?"Waiting for your approval\u2026":"Expires in "+Math.floor(left/60)+":"+String(left%60).padStart(2,"0")),
          h("button",{class:"btn",style:"margin-top:8px",onclick:()=>L.stop("cancelled")},"Cancel")),qr));}
      else{const msg={done:"Linked \u2014 sent to "+(H.sentTo||"the other device")+".",expired:"The code expired.",locked:"Locked after too many attempts.",denied:"You declined.",error:H.error||"Something went wrong.",cancelled:"Cancelled."}[H.status]||"";
        c.append(h("div",{class:"muted",id:"link-result"},msg),h("button",{class:"btn",style:"margin-top:8px",onclick:()=>L.start()},"Show a new code"));}
      box.append(c);return;}
    const inp=h("input",{class:"input",id:"link-input",placeholder:"123456",inputmode:"numeric",maxlength:"7",autocomplete:"one-time-code",value:L.prefill||""});
    const st=h("div",{class:"muted",id:"link-status",style:"font-size:12px;margin-top:8px"},J?(J.status==="connecting"?"Connecting\u2026":J.status==="waiting"?"Waiting for approval on the other device\u2026":J.status==="done"?"Signed in.":J.error):"");
    if(J&&J.error)st.style.color="#d33";
    const go=()=>{L.prefill=inp.value;L.joinWithCode(inp.value);};
    inp.addEventListener("keydown",e=>{if(e.key==="Enter")go();});
    box.append(h("div",{class:"set-card pad link-card"},h("b",null,"Sign in with a code from another device"),h("div",{class:"muted",style:"font-size:12px;margin:4px 0 10px"},"On your signed-in phone open Settings \u203A account \u203A Link another device, then type the 6-digit code here."),
      h("div",{class:"row",style:"gap:8px"},inp,h("button",{class:"btn primary",id:"link-go",onclick:go},"Connect")),st));
  };
  const f=()=>{if(box.__drawn&&!box.isConnected){const i=subs.indexOf(f);if(i>=0)subs.splice(i,1);return;}draw();};
  const subs=[];on("host",f);on("join",f);OS.on("account",f);subs.push(f);draw();
  return box;
};
// opened from the QR code: ?link=123456
try{const c=new URLSearchParams(location.search).get("link");if(/^\d{6}$/.test(c||"")){L.prefill=c;
  const go=()=>WM.open("settings",{pane:"account"});if(window.OS&&OS.on)OS.on("booted",()=>setTimeout(go,300));else addEventListener("load",()=>setTimeout(go,2500));}}catch(e){}
})();
