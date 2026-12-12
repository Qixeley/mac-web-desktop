/* Google account on the desktop (Google Identity Services). The OAuth Web Client ID is NEVER hardcoded: it comes from Settings
   (localStorage "mw.settings".googleClientId) or the optional GOOGLE_CLIENT_ID env var on the server (/api/config). */
(function(){
const A={user:Store.get("gAccount",null),error:"",serverId:"",inited:""};
window.Account=A;
const subs=[];A.on=f=>subs.push(f);
const emit=()=>{subs.forEach(f=>{try{f();}catch(e){}});try{OS.emit("account");OS.emit("profile");}catch(e){}};
A.emit=emit;
const b64=s=>{s=s.replace(/-/g,"+").replace(/_/g,"/");s+="=".repeat((4-s.length%4)%4);const bin=atob(s);const u8=Uint8Array.from(bin,c=>c.charCodeAt(0));return new TextDecoder().decode(u8);};
A.decode=jwt=>JSON.parse(b64(String(jwt).split(".")[1]));   // client-side decode only (display name/avatar); not a verified session
A.cid=()=>String((window.OS&&OS.settings&&OS.settings.googleClientId)||A.serverId||"").trim();
A.fromServer=()=>!(window.OS&&OS.settings&&OS.settings.googleClientId)&&!!A.serverId;
A.fetchConfig=async()=>{
  try{const base=(window.SafariProxy&&SafariProxy.state&&SafariProxy.state.base)||"";
    const r=await fetch(base+"/api/config",{cache:"no-store"});if(r.ok){const j=await r.json();A.serverId=String(j.googleClientId||"");}}catch(e){}
  return A.serverId;
};
A.loadGsi=()=>A._load||(A._load=new Promise((res,rej)=>{
  if(window.google&&google.accounts&&google.accounts.id)return res();
  const s=document.createElement("script");s.src="https://accounts.google.com/gsi/client";s.async=true;
  s.onload=()=>res();s.onerror=()=>{A._load=null;rej(new Error("Could not load https://accounts.google.com/gsi/client (offline or blocked)"));};
  document.head.append(s);}));
A.init=async()=>{
  const id=A.cid();if(!id)throw new Error("Enter an OAuth Client ID first.");
  await A.loadGsi();
  if(A.inited!==id){google.accounts.id.initialize({client_id:id,callback:A.onCred,auto_select:false,cancel_on_tap_outside:true,use_fedcm_for_prompt:true});A.inited=id;}
};
A.onCred=r=>{
  try{const p=A.decode(r.credential);
    A.user={name:p.name||p.email||"Google User",given:p.given_name||String(p.name||"").split(" ")[0]||"",email:p.email||"",picture:p.picture||"",sub:p.sub||"",at:Date.now()};
    Store.set("gAccount",A.user);A.error="";emit();
    OS.notify({title:"Signed in with Google",body:A.user.name+(A.user.email?" · "+A.user.email:""),icon:"settings",sound:false,timeout:3000});
  }catch(e){A.error="Could not read the Google credential: "+e.message;emit();}
};
A.button=async(el)=>{el.innerHTML="";try{await A.init();google.accounts.id.renderButton(el,{type:"standard",theme:"outline",size:"large",text:"signin_with",shape:"pill",logo_alignment:"left",width:260});A.error="";}catch(e){A.error=e.message;el.textContent=e.message;}};
A.prompt=async()=>{try{await A.init();google.accounts.id.prompt();}catch(e){A.error=e.message;OS.notify({title:"Sign in with Google",body:e.message,icon:"settings",sound:false,timeout:3500});}};
A.signOut=()=>{const dis=()=>{try{google.accounts.id.disableAutoSelect();}catch(e){}};if(window.google&&google.accounts&&google.accounts.id)dis();else if(A.cid())A.loadGsi().then(dis).catch(()=>{});A.user=null;Store.set("gAccount",null);emit();};
A.first=()=>A.user?(A.user.given||A.user.name):"";
A.avatar=(cls)=>{const d=document.createElement("div");d.className="set-avatar "+(cls||"");
  if(A.user&&A.user.picture){const i=document.createElement("img");i.src=A.user.picture;i.alt="";i.referrerPolicy="no-referrer";i.draggable=false;i.onerror=()=>{i.remove();d.insertAdjacentHTML("beforeend",A.silhouette);};d.append(i);}
  else d.innerHTML=A.silhouette;return d;};
A.silhouette='<svg viewBox="0 0 40 40"><circle cx="20" cy="15" r="7.5" fill="#fff"/><path d="M5 38c1-9 7-13 15-13s14 4 15 13z" fill="#fff"/></svg>';
A.startup=async()=>{await A.fetchConfig();if(A.user||!A.cid()||(OS.settings.googleOneTap===false))return;A.prompt();};
addEventListener("load",()=>setTimeout(()=>{A.startup();},2500));
})();
