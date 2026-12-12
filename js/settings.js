/* System Settings (macOS 27 style). Every control persists through OS.settings (localStorage). */
(function(){
const SV={
 wifi:'<path d="M1.5 6a9.5 9.5 0 0 1 13 0M3.7 8.5a6.4 6.4 0 0 1 8.6 0M6 11a3.2 3.2 0 0 1 4 0"/><circle cx="8" cy="13" r=".7" fill="#fff"/>',
 bluetooth:'<path d="M4.5 5l7 6-3.5 3V2l3.5 3-7 6"/>',
 network:'<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c2.5 2.5 2.5 9.5 0 12M8 2c-2.5 2.5-2.5 9.5 0 12"/>',
 battery:'<rect x="1.5" y="5" width="11" height="6" rx="1.6"/><path d="M14 7v2"/><rect x="3" y="6.5" width="5" height="3" fill="#fff" stroke="none"/>',
 general:'<circle cx="8" cy="8" r="2.2"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"/>',
 accessibility:'<circle cx="8" cy="3.2" r="1.4"/><path d="M2.5 5.5l5.5 1 5.5-1M8 6.5V10M5.5 14.5L8 10l2.5 4.5"/>',
 appearance:'<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5a5.5 5.5 0 0 1 0 11z" fill="#fff"/>',
 siri:'<path d="M2 8h1.5M4.5 5v6M7 3v10M9.5 5.5v5M12 4v8M14 8h-.5"/>',
 dock:'<rect x="1.5" y="3" width="13" height="10" rx="2"/><path d="M4 11h8"/>',
 displays:'<rect x="1.5" y="2.5" width="13" height="8.5" rx="1.5"/><path d="M5.5 14h5M8 11v3"/>',
 menubar:'<rect x="1.5" y="2.5" width="13" height="11" rx="2"/><path d="M1.5 5.5h13"/>',
 spotlight:'<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/>',
 wallpaper:'<rect x="1.5" y="2.5" width="13" height="11" rx="2"/><circle cx="5.5" cy="6" r="1.2"/><path d="M2 12l4-3.5 3 2.5 2-1.5 3 2.5"/>',
 glass:'<path d="M8 1.8C5 6 3.5 8 3.5 10.2a4.5 4.5 0 0 0 9 0C12.5 8 11 6 8 1.8z"/>',
 notifications:'<path d="M4 11V7a4 4 0 0 1 8 0v4l1 1.5H3zM6.5 14a1.6 1.6 0 0 0 3 0"/>',
 sound:'<path d="M2.5 6.5h2.5L8.5 3v10L5 9.5H2.5zM11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.8a6 6 0 0 1 0 8.4"/>',
 focus:'<path d="M12.5 9.5A5.5 5.5 0 0 1 6.5 3.5a5.5 5.5 0 1 0 6 6z"/>',
 screentime:'<path d="M4 2h8M4 14h8M5 2c0 4 6 4 6 6s-6 2-6 6M11 2c0 4-6 4-6 6s6 2 6 6"/>',
 lock:'<rect x="3.5" y="7" width="9" height="6.5" rx="1.6"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>',
 privacy:'<path d="M8 1.8l5 2v4c0 3-2 5-5 6.4C5 13.2 3 11 3 7.8v-4z"/>',
 users:'<circle cx="6" cy="5.5" r="2.3"/><path d="M1.8 13c.4-2.4 2-3.6 4.2-3.6s3.8 1.2 4.2 3.6"/><circle cx="11.5" cy="6" r="1.8"/><path d="M11 9.5c1.8 0 3 1 3.3 3"/>',
 messages:'<path d="M8 2.5c-3.3 0-6 2-6 4.5 0 1.4.8 2.6 2 3.4-.1 1-.6 1.8-1.3 2.4 1.5-.1 2.6-.6 3.3-1.2.6.1 1.2.2 2 .2 3.3 0 6-2 6-4.8S11.3 2.5 8 2.5z"/>',
 about:'<circle cx="8" cy="8" r="6"/><path d="M8 7.2V11M8 5v.1"/>',
 update:'<path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.5V5h-2.5"/>',
 storage:'<rect x="2" y="4" width="12" height="8" rx="2"/><path d="M4.5 9h2"/>',
 airdrop:'<circle cx="8" cy="8" r="2"/><path d="M4.6 4.6a4.800 4.800 0 0 0 0 6.800M11.400 4.600a4.800 4.800 0 0 1 0 6.800"/>',
 autofill:'<rect x="2" y="3" width="12" height="10" rx="2"/><circle cx="6" cy="8" r="1.500"/><path d="M9 7h3M9 9.500h3"/>',
 clock:'<circle cx="8" cy="8" r="6"/><path d="M8 4.500V8l2.500 1.500"/>',
 language:'<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c2 2.500 2 9.500 0 12"/>',
 login:'<rect x="2" y="3" width="12" height="10" rx="2"/><path d="M6 8h5M9 6l2 2-2 2"/>'
};
const sv=(n,sz,sw)=>'<svg viewBox="0 0 16 16" width="'+(sz||15)+'" height="'+(sz||15)+'" fill="none" stroke="#fff" stroke-width="'+(sw||1.4)+'" stroke-linecap="round" stroke-linejoin="round">'+(SV[n]||SV.general)+'</svg>';
const GROUPS=[
 [["wifi","Wi-Fi","#0a84ff"],["bluetooth","Bluetooth","#0a84ff"],["network","Network","#0a84ff"],["battery","Battery","#30d158"]],
 [["general","General","#8e8e93"],["accessibility","Accessibility","#0a84ff"],["appearance","Appearance","#1c1c1e"],["siri","Apple Intelligence & Siri","#bf5af2"],["dock","Desktop & Dock","#1c1c1e"],["displays","Displays","#0a84ff"],["menubar","Menu Bar","#0a84ff"],["spotlight","Spotlight","#8e8e93"],["wallpaper","Wallpaper","#30b0c7"],["glass","Liquid Glass","#5ac8fa"]],
 [["notifications","Notifications","#ff3b30"],["sound","Sound","#ff3b30"],["focus","Focus","#5e5ce6"],["screentime","Screen Time","#5e5ce6"]],
 [["lock","Lock Screen","#1c1c1e"],["privacy","Privacy & Security","#0a84ff"],["users","Users & Groups","#0a84ff"],["messages","FaceTime & Messages","#30d158"]]];
const FLAT=GROUPS.flat();
const DESC={
 general:"Manage your overall setup and preferences for macOS Web, such as software updates, device language, and more.",
 accessibility:"Zoom, display and motion options. Use your browser's zoom (Ctrl/⌘ +) to scale this desktop.",
 siri:"Siri isn't available in a browser, but Spotlight (Ctrl+Space) searches apps and Settings pages.",
 spotlight:"Spotlight searches apps and System Settings pages. Press Ctrl+Space or click the magnifier in the menu bar.",
 screentime:"See how you use this desktop. Usage data never leaves your browser.",
 privacy:"Camera, microphone and location are requested by your browser only when a feature needs them (FaceTime, Phone, Weather).",
 notifications:"Notification banners appear at the top right. Focus (Do Not Disturb) silences them.",
 lock:"Lock the screen with Ctrl+⌘+Q or from the Apple menu. There is no password — click or press Enter to unlock."};
const GEN=[[["about","About","Information about this desktop","about"],["update","Software Update","Your Mac is up to date","update"],["storage","Storage","Browser storage used by this desktop","storage"]],[["airdrop","AirDrop & Continuity","","airdrop"]],[["autofill","AutoFill & Passwords","","autofill"],["datetime","Date & Time","","clock"],["language","Language & Region","","language"],["login","Login Items & Extensions","","login"]]];
const ACCENTS=[["#0a84ff","Blue"],["#bf5af2","Purple"],["#ff6482","Pink"],["#ff453a","Red"],["#ff9f0a","Orange"],["#ffd60a","Yellow"],["#30d158","Green"],["#98989d","Graphite"]];
window.SettingsPages=FLAT.map(p=>({id:p[0],name:p[1],color:p[2],html:'<i class="si" style="background:'+p[2]+'">'+sv(p[0])+'</i>'}));
const si=(n,c)=>h("i",{class:"si",style:"background:"+c,html:sv(n)});

WM.register({id:"settings",name:"System Settings",w:960,h:700,toolbar:true,bare:true,mount(w,opts){
  const S=OS.settings;let hist=[],hi=-1,cur="general";
  const back=h("button",{class:"ib",html:Icons.sym("back",16,1.8),title:"Back",onclick:()=>{if(hi>0){hi--;show(hist[hi],false);}}}),fwd=h("button",{class:"ib",html:Icons.sym("fwd",16,1.8),title:"Forward",onclick:()=>{if(hi<hist.length-1){hi++;show(hist[hi],false);}}});
  const capsule=h("div",{class:"sf-pill glass",style:"width:72px;justify-content:space-around"},back,fwd);
  const title=h("div",{class:"set-title"});
  w.custom.append(h("div",{style:"width:158px;flex:none"}),capsule,title);w.custom.style.gap="12px";
  /* sidebar */
  const search=h("input",{class:"set-search",placeholder:"Search",spellcheck:"false",oninput:()=>buildList()});
  const nameIn=h("input",{class:"set-name",value:S.name||"",spellcheck:"false",title:"Click to edit your name",oninput:e=>{S.name=e.target.value;OS.saveSettings();OS.emit("profile");}});
  const profAv=h("div",{style:"display:contents"}),profSub=h("small",{style:"cursor:pointer",onclick:()=>show("account")});
  const profile=h("div",{class:"set-profile"},profAv,h("div",{style:"min-width:0"},nameIn,profSub));
  function drawProf(){profAv.innerHTML="";profAv.append(Account.avatar());const u=Account.user;profSub.textContent=u?(u.email||"Google Account"):"Sign in with Google";profSub.style.color=u?"":"#0a84ff";nameIn.readOnly=!!u;nameIn.value=u?u.name:(S.name||"");}
  setTimeout(drawProf,0);
  const list=h("div",{class:"set-list"});
  const side=h("div",{class:"set-side"},search,profile,list);
  const pane=h("div",{class:"set-main"});
  w.body.append(side,pane);
  function buildList(){
    const q=search.value.trim().toLowerCase();list.innerHTML="";
    GROUPS.forEach(g=>{const items=g.filter(p=>!q||p[1].toLowerCase().includes(q));if(!items.length)return;
      list.append(h("div",{class:"set-grp"},items.map(p=>h("div",{class:"set-it"+(cur.split("/")[0]===p[0]?" sel":""),"data-p":p[0],onclick:()=>show(p[0])},si(p[0],p[2]),h("span",null,p[1])))));});
  }
  /* helpers */
  const tg=(get,set)=>{const i=h("input",{type:"checkbox",checked:!!get(),onchange:e=>{set(e.target.checked);OS.saveSettings();}});return h("label",{class:"tg"},i,h("i"));};
  const row=(o)=>h("div",{class:"set-row"+(o.onclick?" click":""),onclick:o.onclick},o.icon?si(o.icon,o.color||"#8e8e93"):null,h("div",{class:"lbl"},h("b",null,o.label),o.sub?h("small",null,o.sub):null),o.right||null,o.chev?h("span",{class:"chev",html:Icons.sym("fwd",12,1.8)}):null);
  const grp=(...rows)=>h("div",{class:"set-card"},rows);
  const hero=(icon,t,d)=>h("div",{class:"set-hero"},h("div",{class:"big",html:sv(icon,44,1.2)}),h("h1",null,t),h("p",null,d));
  const sec=t=>h("h4",{class:"set-h"},t);
  const sel=(opts,get,set)=>{const s=h("select",{class:"set-sel",onchange:e=>{set(e.target.value);OS.saveSettings();}},opts.map(o=>h("option",{value:o,selected:get()===o},o)));return s;};
  const slider=(min,max,get,set,left,right)=>h("div",{class:"set-slider"},left?h("span",{html:left}):null,h("input",{type:"range",min,max,value:get(),oninput:e=>set(+e.target.value)}),right?h("span",{html:right}):null);

  const P={};
  P.general=(sub)=>{
    if(sub)return P["general/"+sub]&&P["general/"+sub]()||generic(sub);
    const f=document.createDocumentFragment();
    f.append(hero("general","General",DESC.general));
    GEN.forEach(g=>f.append(grp(...g.map(r=>row({icon:r[3],color:"#8e8e93",label:r[1],sub:r[2],chev:true,onclick:()=>show("general/"+r[0])})))));
    return f;};
  const generic=(id)=>{const f=document.createDocumentFragment();const r=GEN.flat().find(x=>x[0]===id)||[id,id,"",""];f.append(hero(r[3]||"general",r[1],r[2]||"This area has no adjustable options in the web edition."));return f;};
  P["general/about"]=()=>{const f=document.createDocumentFragment();f.append(hero("about","About","macOS Web"));
    const ua=navigator.userAgent;const b=(ua.match(/(Firefox|Edg|Chrome|Version)\/[\d.]+/)||["unknown"])[0].replace("Version","Safari");
    f.append(grp(row({label:"Name",right:h("span",{class:"val"},(S.name||"Mac")+"’s Mac")}),row({label:"macOS Web",right:h("span",{class:"val"},"27.0 (Liquid Glass)")}),row({label:"Browser",right:h("span",{class:"val"},b)}),row({label:"Screen",right:h("span",{class:"val"},innerWidth+" × "+innerHeight)}),row({label:"Scramjet proxy",right:h("span",{class:"val"},SafariProxy.state.ok?"Connected":"Not connected")})));return f;};
  P["general/update"]=()=>{const f=document.createDocumentFragment();f.append(hero("update","Software Update","macOS Web is up to date."));return f;};
  P["general/storage"]=()=>{const f=document.createDocumentFragment();f.append(hero("storage","Storage","Browser storage used by this desktop."));const r=h("span",{class:"val"},"…");
    if(navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(e=>{r.textContent=(e.usage/1048576).toFixed(1)+" MB of "+Math.round(e.quota/1073741824)+" GB";}).catch(()=>{});
    f.append(grp(row({label:"Used by this desktop",right:r}),row({label:"Clear local data…",chev:true,onclick:()=>{if(confirm("Delete all messages, calls, notes, settings and music saved in this browser?")){localStorage.clear();indexedDB.deleteDatabase("macweb");location.reload();}}})));return f;};
  P.wifi=()=>{const f=document.createDocumentFragment();f.append(sec("Wi-Fi"),grp(row({icon:"wifi",color:"#0a84ff",label:"Wi-Fi",right:tg(()=>S.wifi,v=>{S.wifi=v;OS.emit("wifi");})})));
    f.append(sec("Known Network"),grp(row({icon:"wifi",color:"#0a84ff",label:S.wifiName||"Home",sub:S.wifi?"Connected":"Off",right:h("span",{class:"lockg",html:Icons.sym("lock",13,1.6)})})));
    f.append(sec("Other Networks"),grp(...["Guest","Cafe Free WiFi","Neighbor 5G"].map(n=>row({icon:"wifi",color:"#8e8e93",label:n,right:h("span",{class:"lockg",html:Icons.sym("lock",13,1.6)})}))));return f;};
  P.bluetooth=()=>{const f=document.createDocumentFragment();f.append(grp(row({icon:"bluetooth",color:"#0a84ff",label:"Bluetooth",sub:"Browsers can't list nearby devices; this is a visual toggle.",right:tg(()=>S.bluetooth!==false,v=>{S.bluetooth=v;OS.emit("bluetooth");})})));return f;};
  P.network=()=>{const f=document.createDocumentFragment();f.append(hero("network","Network","Web proxy server used by Safari and Spotify."),proxyCard());return f;};
  function proxyCard(){const Pr=SafariProxy;const inp=h("input",{class:"input",placeholder:"http://localhost:3030",value:S.proxyServer||"",spellcheck:"false"});const st=h("div",{class:"muted",style:"margin-top:8px;line-height:1.45;font-size:12px"});
    const upd=()=>{const s=Pr.state;st.textContent=s.checking?"Checking…":s.checked?((s.ok?"Scramjet proxy connected — ":"Direct iframe mode — ")+s.detail):"Not checked yet.";};upd();Pr.onChange(()=>{if(st.isConnected)upd();});
    return h("div",{class:"set-card pad"},h("b",null,"Scramjet proxy server"),h("div",{class:"muted",style:"font-size:12px;margin:4px 0 8px;line-height:1.45"},"Run ",h("code",null,"npm start")," in the repo and enter its address. Leave blank when this page is served by that server."),inp,st,h("div",{style:"margin-top:10px;display:flex;gap:8px"},h("button",{class:"btn primary",onclick:async()=>{S.proxyServer=inp.value.trim();OS.saveSettings();st.textContent="Checking…";await Pr.check();upd();}},"Save & test")));}
  P.battery=()=>{const f=document.createDocumentFragment();const lv=h("span",{class:"val"},"100%"),ch=h("span",{class:"val"},"—");
    if(navigator.getBattery)navigator.getBattery().then(b=>{const u=()=>{lv.textContent=Math.round(b.level*100)+"%";ch.textContent=b.charging?"Charging":"On battery";};u();b.addEventListener("levelchange",u);b.addEventListener("chargingchange",u);}).catch(()=>{});else ch.textContent="Not reported by this browser";
    f.append(hero("battery","Battery","Shows your device’s real battery level when your browser reports it."),grp(row({label:"Battery level",right:lv}),row({label:"Power source",right:ch}),row({label:"Low Power Mode",right:tg(()=>S.lowPower,v=>S.lowPower=v)})));return f;};
  const tintRow=()=>["clear","tinted"].includes(S.iconStyle)?grp(h("div",{class:"set-pad"},h("b",null,"Tint color"),h("div",{class:"acc-row",style:"margin-top:8px"},["#5e8fd6","#7cc4a4","#e0a3c0","#e2b56a","#b3a4e0","#d9d9de","#8e8e93"].map(c=>h("i",{class:"acc"+((S.iconTint||"#5e8fd6")===c?" sel":""),style:"background:"+c,title:"Tint color",onclick:()=>{OS.setIconTint(c);show("appearance",false);}}))))):null;
  P.appearance=()=>{const f=document.createDocumentFragment();const iopt=(m,l,bg)=>h("div",{class:"ap-opt"+((S.iconStyle||"light")===m?" sel":""),onclick:()=>{OS.setIconStyle(m);show("appearance",false);}},h("i",{style:"background:"+bg}),l);const opt=(m,l,bg)=>h("div",{class:"ap-opt"+(S.theme===m?" sel":""),onclick:()=>{OS.setTheme(m);show("appearance",false);}},h("i",{style:"background:"+bg}),l);
    f.append(grp(h("div",{class:"set-pad"},h("b",null,"Appearance"),h("div",{class:"ap-opts"},opt("light","Light","linear-gradient(135deg,#fff,#dfe3ea)"),opt("dark","Dark","linear-gradient(135deg,#3a3d46,#17181c)"),opt("auto","Auto","linear-gradient(90deg,#fff 50%,#2a2c33 50%)")))),
      grp(h("div",{class:"set-pad"},h("b",null,"Icon style"),h("div",{class:"ap-opts"},iopt("light","Default","linear-gradient(135deg,#fff,#dfe3ea)"),iopt("clear","Clear","linear-gradient(135deg,rgba(255,255,255,.9),rgba(200,210,225,.45))"),iopt("tinted","Tinted","linear-gradient(135deg,#9dbbe6,#5e8fd6)")))),
      tintRow()||"",
      grp(h("div",{class:"set-pad"},h("b",null,"Accent color"),h("div",{class:"acc-row"},ACCENTS.map(a=>h("i",{class:"acc"+((S.accent||"#0a84ff")===a[0]?" sel":""),title:a[1],style:"background:"+a[0],onclick:()=>{OS.setAccent(a[0]);show("appearance",false);}}))))),
      sec("Liquid Glass"),glassCard());return f;};
  function glassCard(){
    const lab=t=>t<-.96?"Ultra Clear":Math.abs(t)<.04?"Ultraclear":t>.96?"Tinted":Math.round((t+1)*50)+"%";
    const val=h("span",{class:"gl-val"},lab(Glass.get()));
    const r=h("input",{id:"glass-range","data-glass":"",class:"gl-range",type:"range",min:-1000,max:1000,step:1,value:Math.round(Glass.get()*1000),"aria-label":"Liquid Glass",style:"--p:"+((Glass.get()+1)*50).toFixed(1)+"%",oninput:e=>{Glass.set(e.target.value/1000);val.textContent=lab(Glass.get());}});
    return grp(h("div",{class:"set-pad gl-row"},h("div",{class:"gl-top"},h("b",null,"Liquid Glass"),val),r,h("div",{class:"gl-labels",style:"justify-content:space-between"},h("span",null,"Ultra Clear"),h("span",null,"Ultraclear"),h("span",null,"Tinted")),
      h("p",{class:"muted",style:"font-size:12px;margin:10px 0 0;line-height:1.45"},"Changes windows, the Dock, menus and Control Center as you drag. Ultra Clear: alpha 0.08, 3px blur, strongest refraction. Ultraclear: glass alpha 0.25 with strong edge refraction. Tinted: alpha 0.82 and 24px blur.")));}
  P.glass=()=>{const f=document.createDocumentFragment();f.append(hero("glass","Liquid Glass","Tune the glass material used by the menu bar, dock, windows and widgets."),glassCard(),grp(row({label:"Glass layers on screen",right:h("span",{class:"val"},String(Glass.count()))}),row({label:"Refraction",right:h("span",{class:"val"},Glass.canvasOK?"SVG feDisplacementMap":"Unavailable (blur only)")})));return f;};
  P.dock=()=>{const f=document.createDocumentFragment();f.append(hero("dock","Desktop & Dock","Size, magnification and hiding of the Dock."),
    grp(row({label:"Size",right:slider(32,72,()=>S.dockSize,v=>OS.setDock(v))}),row({label:"Magnification",right:tg(()=>S.magnify,v=>OS.setDock(null,v))}),row({label:"Automatically hide and show the Dock",right:tg(()=>S.autohide,v=>OS.setAutohide(v))})));return f;};
  P.displays=()=>{const f=document.createDocumentFragment();f.append(hero("displays","Displays","Brightness dims the whole desktop with an overlay."),grp(row({label:"Brightness",right:slider(20,100,()=>S.brightness,v=>{OS.setBrightness(v);OS.emit("brightness");},'<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="#777" stroke-width="1.6"><circle cx="8" cy="8" r="3"/></svg>','<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#777" stroke-width="1.4"><circle cx="8" cy="8" r="3.4"/></svg>')})));return f;};
  P.sound=()=>{const f=document.createDocumentFragment();f.append(hero("sound","Sound","Output volume for Music, FaceTime and Phone ringtones."),grp(row({label:"Output volume",right:slider(0,100,()=>S.volume,v=>{OS.setVolume(v);})}),row({label:"Play test sound",chev:true,onclick:()=>OS.beep([660,880])})));return f;};
  P.focus=()=>{const f=document.createDocumentFragment();f.append(hero("focus","Focus","Do Not Disturb hides notification banners and call alerts."),grp(row({icon:"focus",color:"#5e5ce6",label:"Do Not Disturb",right:tg(()=>S.dnd,v=>{S.dnd=v;OS.emit("focus");})})));return f;};
  P.notifications=()=>{const f=document.createDocumentFragment();f.append(hero("notifications","Notifications",DESC.notifications),grp(row({label:"Allow notifications",right:tg(()=>S.notifications!==false,v=>S.notifications=v)}),row({label:"Do Not Disturb",right:tg(()=>S.dnd,v=>{S.dnd=v;OS.emit("focus");})}),row({label:"Send test notification",chev:true,onclick:()=>OS.notify({title:"Notification",body:"This is how banners look.",icon:"settings"})})));return f;};
  P.lock=()=>{const f=document.createDocumentFragment();f.append(hero("lock","Lock Screen",DESC.lock),grp(row({label:"Lock Screen now",chev:true,onclick:()=>OS.lock()})));return f;};
  P.users=()=>{const f=document.createDocumentFragment();f.append(hero("users","Users & Groups","Your name is shown on the lock screen, in the Apple menu and in Messages."),grp(row({label:"Name",right:h("input",{class:"input",style:"width:220px;text-align:right",value:S.name||"",oninput:e=>{S.name=e.target.value;OS.saveSettings();nameIn.value=e.target.value;OS.emit("profile");}})})));return f;};
  P.messages=()=>{const f=document.createDocumentFragment();f.append(hero("messages","FaceTime & Messages","Peer-to-peer calls and messages over WebRTC."),grp(row({label:"My ID",sub:"Share this so friends can reach you",right:h("b",{class:"val",style:"font-family:ui-monospace,monospace;user-select:text"},window.Comms&&Comms.myId||"…")}),row({label:"Status",right:h("span",{class:"val"},window.Comms?Comms.statusText:"")})),proxyCard());return f;};
  P.menubar=()=>{const f=document.createDocumentFragment();const M=()=>S.menubar;
    const items=[["clock","Clock","clock"],["wifi","Wi-Fi","wifi"],["bluetooth","Bluetooth","bluetooth"],["battery","Battery","battery"],["sound","Sound","sound"],["weather","Weather","general"],["nowplaying","Now Playing","sound"],["controlcenter","Control Center","menubar"],["spotlight","Spotlight","spotlight"]];
    f.append(hero("menubar","Menu Bar","Choose which items appear in the menu bar."),sec("Menu Bar Items"),
      grp(...items.slice(0,5).map(i=>row({icon:i[2],color:"#0a84ff",label:i[1],right:h("div",{style:"display:flex;gap:12px;align-items:center"},sel(["Show When Active","Always Show"],()=>M()[i[0]+"Mode"]||"Always Show",v=>M()[i[0]+"Mode"]=v),tg(()=>M()[i[0]]!==false,v=>OS.setMenubarItem(i[0],v)))}))),
      sec("Allow in the Menu Bar"),grp(...items.slice(5).map(i=>row({icon:i[2],color:"#8e8e93",label:i[1],right:tg(()=>M()[i[0]]!==false,v=>OS.setMenubarItem(i[0],v))}))));return f;};
  P.wallpaper=()=>{const f=document.createDocumentFragment();const cur=OS.currentWallpaper();
    f.append(h("div",{class:"set-card pad wp-prev"},h("div",{class:"wp-pv",style:"background-image:url("+cur.file+")"}),h("div",{style:"flex:1"},h("small",{class:"muted"},"Current wallpaper"),h("h3",{style:"margin:2px 0 10px"},cur.name),h("div",{class:"row",style:"justify-content:space-between"},h("span",null,"Show on all Spaces"),tg(()=>S.spaces,v=>S.spaces=v)))));
    const rows=[["Golden Gate","mac27"]];
    rows.forEach(([t,c])=>{const items=OS.WALLPAPERS.filter(x=>x.cat===c);const rw=h("div",{class:"wp-row"});const head=h("div",{class:"wp-head"},h("b",null,t),h("a",{class:"showall",onclick:()=>{rw.classList.toggle("all");a.textContent=rw.classList.contains("all")?"Show Less":"Show All";}},"Show All"));const a=head.lastChild;
      items.forEach(x=>rw.append(thumb(x)));f.append(h("div",{class:"wp-sec"},head,rw));});
    return f;};
  function thumb(x){const on=S.wallpaper===x.id;return h("div",{class:"wp-th"+(on?" sel":""),style:(x.thumb||x.file)?"background-image:url("+(x.thumb||x.file)+")":"",onclick:()=>{OS.setWallpaper(x.id);show("wallpaper",false);}},h("span",{class:"cap"},x.name));}

  Object.assign(SV,{
    hour:'<circle cx="8" cy="8" r="6"/><path d="M8 4.500V8l2.500 1.500"/>',
    person:'<circle cx="8" cy="5.500" r="2.500"/><path d="M3 14c.5-3 2.500-4.500 5-4.500s4.500 1.500 5 4.500"/>',
    apps:'<rect x="2" y="2" width="5" height="5" rx="1.200"/><rect x="9" y="2" width="5" height="5" rx="1.200"/><rect x="2" y="9" width="5" height="5" rx="1.200"/><rect x="9" y="9" width="5" height="5" rx="1.200"/>',
    contacts:'<circle cx="6" cy="6" r="2.500"/><path d="M1.500 13c.5-2.500 2.200-3.800 4.500-3.800S10 10.500 10.500 13M11 3.500a2.500 2.500 0 0 1 0 5M12.500 10c1.200.6 1.800 1.600 2 3"/>',
    check:'<circle cx="8" cy="8" r="6"/><path d="M5 8.200l2 2 4-4.200"/>',
    cal:'<rect x="2" y="3" width="12" height="11" rx="2"/><path d="M2 6.500h12M5.500 1.800v2.500M10.500 1.800v2.500"/>',
    hand:'<circle cx="8" cy="8" r="6"/><path d="M5.500 8h5"/>',
    shield:'<path d="M8 1.800l5 1.800v4c0 3-2 5-5 6.500C5 12.600 3 10.600 3 7.600v-4z"/>',
    chat:'<path d="M2 3.500h12v7H8.500L5 13.500v-3H2z"/>',
    gear:'<circle cx="8" cy="8" r="2.200"/><path d="M8 1.500v2M8 12.500v2M1.500 8h2M12.500 8h2"/>'});
  /* ---- Screen Time: tracks real usage (Usage in services.js -> localStorage "mw.usage") ---- */
  P.screentime=()=>{
    const f=document.createElement("div");f.className="st-wrap";
    const U=window.Usage;const days=U.days(7);const today=days[days.length-1];
    const withData=days.filter(d=>d.total>0);const avg=withData.length?Math.round(withData.reduce((a,d)=>a+d.total,0)/withData.length):0;
    const left=h("div",{class:"st-left"});
    left.append(h("div",{class:"st-prof"},h("div",{class:"set-avatar big",html:'<svg viewBox="0 0 40 40"><circle cx="20" cy="15" r="7.500" fill="#fff"/><path d="M5 38c1-9 7-13 15-13s14 4 15 13z" fill="#fff"/></svg>'}),h("div",null,h("b",null,S.name||"Mac User"),h("small",null,"Age "+(S.age||"18+")))));
    const rows=[["person","Personal Information","#8e8e93"],["apps","Apps & Websites","#0a84ff"],["contacts","Allowed Contacts","#0a84ff"],["check","Always Allowed","#30d158"],["cal","Screen Time Schedule","#ff9f0a"],["hour","Time Allowances","#5e5ce6"],["hand","Content & Privacy Restrictions","#ff3b30"],["chat","Communication Safety","#30b0c7"],["gear","Manage Screen Time","#8e8e93"]];
    left.append(h("div",{class:"set-card st-rows"},rows.map(r=>row({icon:r[0],color:r[2],label:r[1],chev:true,onclick:()=>OS.notify({title:"Screen Time",body:r[1]+" isn’t adjustable in the web edition.",icon:"settings",sound:false,timeout:2500})}))));
    const right=h("div",{class:"st-right"});
    right.append(h("div",{class:"st-me"},h("div",{class:"set-avatar huge",html:'<svg viewBox="0 0 40 40"><circle cx="20" cy="15" r="7.500" fill="#fff"/><path d="M5 38c1-9 7-13 15-13s14 4 15 13z" fill="#fff"/></svg>'}),h("h2",null,S.name||"Mac User")));
    const act=(ic,t,sub,fn)=>h("div",{class:"st-act",onclick:fn},si(ic,"#0a84ff"),h("div",null,h("b",null,t),h("small",null,sub)));
    right.append(h("div",{class:"set-card st-acts"},act("hand","Pause Device Use","Take a break from this desktop",()=>{OS.lock();}),act("check","Allow Unlimited Use","No limits on this desktop",()=>OS.notify({title:"Screen Time",body:"Unlimited use is allowed.",icon:"settings",sound:false,timeout:2500})),act("cal","Change Schedule","Set Downtime and App Limits",()=>OS.notify({title:"Screen Time",body:"Schedules are not enforced in the web edition.",icon:"settings",sound:false,timeout:2500}))));
    /* chart */
    const mx=Math.max(1,...days.map(d=>d.total),avg);const steps=[60,300,600,1800,3600,3*3600,6*3600,12*3600,24*3600];const top=steps.find(s=>s>=mx)||24*3600;
    const fmtAx=s=>s<=0?"0s":s<60?s+"s":s<3600?Math.round(s/60)+"m":(s/3600)+"h";
    const W=520,H=190,pl=6,pr=44,pt=14,pb=26,cw=W-pl-pr,ch=H-pt-pb,bw=cw/7;
    const Y=v=>pt+ch-ch*Math.min(1,v/top);
    let svg='<svg viewBox="0 0 '+W+' '+H+'" class="st-chart">';
    [0,.5,1].forEach(fr=>{const y=pt+ch-ch*fr;svg+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y+'" y2="'+y+'" stroke="rgba(120,120,128,.35)" stroke-width="1"/><text x="'+(W-pr+6)+'" y="'+(y+4)+'" class="ax">'+fmtAx(Math.round(top*fr))+'</text>';});
    days.forEach((d,i)=>{const x=pl+i*bw+bw*.2,bh=Math.max(d.total>0?3:0,ch*Math.min(1,d.total/top));svg+='<rect x="'+x+'" y="'+(pt+ch-bh)+'" width="'+(bw*.6)+'" height="'+bh+'" rx="4" fill="var(--accent,#0a84ff)"><title>'+d.label+": "+U.fmt(d.total)+'</title></rect><text x="'+(x+bw*.3)+'" y="'+(H-7)+'" text-anchor="middle" class="ax">'+d.letter+'</text>';});
    if(avg>0)svg+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+Y(avg)+'" y2="'+Y(avg)+'" stroke="#8e8e93" stroke-dasharray="3 3"/><text x="'+(W-pr+6)+'" y="'+(Y(avg)+4)+'" class="ax">avg</text>';
    svg+='</svg>';
    const apps=Object.entries(today.apps||{}).sort((a,b)=>b[1]-a[1]).slice(0,5);
    right.append(h("div",{class:"set-card st-avg"},h("small",{class:"muted"},"Daily Average"),h("div",{class:"st-big"},U.fmt(avg)),h("div",{html:svg}),
      h("div",{class:"st-top"},h("b",null,"Today · "+U.fmt(today.total)),apps.length?apps.map(([id,sec])=>h("div",{class:"st-app"},h("span",{class:"i",html:id==="desktop"?"":Icons.app(id)}),h("span",{class:"n"},id==="desktop"?"Desktop":(WM.apps[id]?WM.apps[id].name:id)),h("span",{class:"t"},U.fmt(sec)))):h("small",{class:"muted"},"No app activity recorded yet.")),
      h("small",{class:"muted",style:"display:block;margin-top:8px"},"Recorded in this browser only while the desktop tab is visible.")));
    right.append(h("div",{style:"text-align:center;margin:6px 0 4px"},h("button",{class:"btn primary st-done",onclick:()=>show("general")},"Done")));
    f.append(left,right);return f;};
  /* ---- Apple Intelligence & Siri ---- */
  P.siri=()=>{
    const f=document.createDocumentFragment();const c=Siri.cfg.get();
    f.append(hero("siri","Apple Intelligence & Siri","Siri understands your desktop locally and uses Google Gemini for everything else."));
    const status=h("span",{class:"val"},"Checking…");
    const refresh=()=>Siri.mode().then(m=>{status.textContent=m==="client"?"Using your key in this browser":m==="server"?"Using the server’s key":"Not set up";});refresh();
    const keyIn=h("input",{type:"password",class:"set-sel key",placeholder:"Paste Gemini API key",value:c.key,autocomplete:"off",spellcheck:"false",oninput:e=>{Siri.cfg.set({key:e.target.value.trim()});refresh();}});
    const eye=h("a",{class:"showall",onclick:()=>{keyIn.type=keyIn.type==="password"?"text":"password";eye.textContent=keyIn.type==="password"?"Show":"Hide";}},"Show");
    const srvVal=h("span",{class:"muted"},"");Siri.serverStatus(true).then(ok=>{srvVal.textContent=ok?"Server has a key":"No server key";});
    f.append(grp(row({label:"Status",right:status})),
      sec("Gemini"),grp(
        row({label:"API key",sub:"Stored only in this browser (localStorage). Never sent anywhere except Google.",right:h("div",{style:"display:flex;gap:10px;align-items:center"},keyIn,eye)}),
        row({label:"Get a key",sub:"Free keys from Google AI Studio",right:h("a",{class:"showall",href:"https://aistudio.google.com/apikey",target:"_blank",rel:"noopener noreferrer"},"aistudio.google.com/apikey")}),
        row({label:"Model",right:h("select",{class:"set-sel",onchange:e=>Siri.cfg.set({model:e.target.value})},Siri.MODELS.map(m=>h("option",{value:m,selected:c.model===m},m)))}),
        row({label:"Use server key",sub:"Use GEMINI_API_KEY from the server instead of a key in this browser",right:h("div",{style:"display:flex;gap:10px;align-items:center"},srvVal,tg(()=>c.useServer,v=>{Siri.cfg.set({useServer:v});refresh();}))})),
      sec("Siri"),grp(
        row({label:"Speak responses",sub:"Read answers aloud with speech synthesis",right:tg(()=>S.siriSpeak,v=>{S.siriSpeak=v;})}),
        row({label:"Open Siri",chev:true,onclick:()=>WM.open("siri")}),
        row({label:"Compact Siri panel",chev:true,onclick:()=>Siri.openPanel()}),
        row({label:"Clear conversation history",chev:true,onclick:()=>{if(confirm("Delete all Siri conversations?")){localStorage.removeItem("mw.siriConvs");location.reload();}}})));
    return f;};
  ["accessibility","spotlight","privacy"].forEach(id=>{P[id]=()=>{const f=document.createDocumentFragment();const g=FLAT.find(p=>p[0]===id);f.append(hero(id,g[1],DESC[id]));return f;};});


  /* ---- Google account (Google Identity Services). Client ID lives in localStorage via OS.settings.googleClientId; never hardcoded. ---- */
  P.account=()=>{
    const A=Account,f=document.createDocumentFragment();const wrap=h("div",{class:"g-acc"});f.append(wrap);
    const big=A.avatar("huge");
    wrap.append(h("div",{class:"set-hero"},big,h("h1",null,A.user?A.user.name:"Sign in with Google"),h("p",null,A.user?(A.user.email||"Google Account"):"Use your Google account for your name and picture on the lock screen, in the Apple menu and in Siri.")));
    wrap.append(Link.panel());
    if(A.user){
      wrap.append(grp(row({label:"Name",right:h("span",{class:"val"},A.user.name)}),row({label:"Email",right:h("span",{class:"val"},A.user.email||"—")}),row({label:"Siri greets you as",right:h("span",{class:"val"},A.first())})));
      wrap.append(grp(row({label:"Sign Out",sub:"Removes your Google name and picture from this desktop",chev:true,onclick:()=>A.signOut()})));
    }else{
      const host=h("div",{class:"g-btn",id:"g-btn"});const st=h("small",{class:"g-err"},A.error||"");
      wrap.append(h("div",{class:"set-card pad g-signin"},h("b",null,"Sign in with Google"),h("div",{class:"muted",style:"font-size:12px;margin:4px 0 10px"},A.cid()?"Use the button below, or One Tap.":"Add an OAuth Client ID below to enable Google sign-in."),host,st,
        h("div",{class:"row",style:"margin-top:10px;gap:8px"},h("button",{class:"btn",onclick:()=>A.prompt()},"Use One Tap"),tg(()=>S.googleOneTap!==false,v=>{S.googleOneTap=v;}),h("span",{class:"muted",style:"font-size:12px"},"Offer One Tap when the desktop starts"))));
      setTimeout(async()=>{await A.fetchConfig();if(A.cid()){await A.button(host);st.textContent=A.error||"";}else host.textContent="No Client ID set";},30);
    }
    const inp=h("input",{class:"input",placeholder:"123456789-abc….apps.googleusercontent.com",value:S.googleClientId||"",spellcheck:"false",autocomplete:"off"});
    const info=h("div",{class:"muted",style:"font-size:12px;margin-top:6px;line-height:1.45"},A.fromServer()?"Using the Client ID provided by the server (GOOGLE_CLIENT_ID). Enter one here to override it.":(S.googleClientId?"Saved in this browser (localStorage).":"Stored only in this browser (localStorage); it is never written into the code."));
    wrap.append(h("div",{class:"set-card pad"},h("b",null,"OAuth Client ID"),h("div",{class:"row",style:"gap:8px;margin-top:8px"},inp,h("button",{class:"btn primary",onclick:()=>{S.googleClientId=inp.value.trim();OS.saveSettings();A.inited="";A.emit();show("account",false);}},"Save"),S.googleClientId?h("button",{class:"btn",onclick:()=>{S.googleClientId="";OS.saveSettings();A.inited="";A.emit();}},"Clear"):null),info));
    const origins=[location.origin,"https://raw.githack.com"];
    const oi=o=>h("div",{class:"g-origin"},h("code",null,o),h("button",{class:"btn",onclick:e=>{try{navigator.clipboard.writeText(o);e.target.textContent="Copied";setTimeout(()=>e.target.textContent="Copy",1200);}catch(x){}}},"Copy"));
    wrap.append(h("div",{class:"set-card pad g-how"},h("b",null,"How to get a Client ID"),
      h("ol",null,h("li",null,"Open ",h("a",{href:"https://console.cloud.google.com/apis/credentials",target:"_blank",rel:"noopener"},"Google Cloud Console → APIs & Services → Credentials"),"."),
        h("li",null,"Configure the OAuth consent screen if asked (External is fine; add yourself as a test user)."),
        h("li",null,"Create Credentials → OAuth client ID → Application type: ",h("b",null,"Web application"),"."),
        h("li",null,"Under ",h("b",null,"Authorized JavaScript origins"),", add every origin you load this desktop from:"),
        h("li",{style:"list-style:none;margin-left:-18px"},origins.map(oi)),
        h("li",null,"Copy the Client ID (ends in ",h("code",null,".apps.googleusercontent.com"),") and paste it above. A client secret is not needed."),
        h("li",null,"Server owners can instead set the ",h("code",null,"GOOGLE_CLIENT_ID")," environment variable before ",h("code",null,"npm start"),".")),
      h("div",{class:"muted",style:"font-size:11.5px;line-height:1.4"},"The sign-in returns an ID token that this page decodes in the browser to show your name and picture; no server session is created.")));
    return f;};

  function show(id,push){
    if(push!==false){hist=hist.slice(0,hi+1);hist.push(id);hi=hist.length-1;}
    cur=id;const [base,sub]=id.split("/");const g=FLAT.find(p=>p[0]===base);
    title.textContent=sub?(GEN.flat().find(r=>r[0]===sub)||[0,sub])[1]:(g?g[1]:(base==="account"?"Google Account":""));
    pane.innerHTML="";const fn=P[id]||P[base];pane.append(fn(sub));pane.scrollTop=0;
    back.disabled=hi<=0;fwd.disabled=hi>=hist.length-1;buildList();
  }
  w.onopen=o=>{if(o&&o.pane)show(o.pane);};w.show=show;
  buildList();show((opts&&opts.pane)||"general");
  OS.on("profile",()=>{drawProf();});OS.on("account",()=>{if(w.el.isConnected&&cur==="account")show("account",false);});
}});
})();
