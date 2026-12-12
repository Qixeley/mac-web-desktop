/* Control Center: registry of controls, layout editor ("All Controls" gallery), extra controls. Layout persists in localStorage (mw.ccLayout / mw.ccMenubar / mw.ccAlt). */
(function(){
const S=()=>OS.settings, I=()=>OS.int;
const svg=(p,s)=>'<svg width="'+(s||16)+'" height="'+(s||16)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
const CG={
 user:'<circle cx="12" cy="8" r="3.6"/><path d="M4.500 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/>',
 dispsleep:'<rect x="3" y="4.500" width="18" height="12" rx="2.500"/><path d="M8 20h8M12 16.500V20"/><path d="M14.500 8.200a3 3 0 1 1-3.300 3.500" />',
 saver:'<rect x="3" y="4.500" width="18" height="12" rx="2.500"/><path d="M8 20h8M12 16.500V20M7 13l3-3 2 2 3-3 2 2.500"/>',
 dock:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M6.500 16.500h11"/>',
 kb:'<rect x="2.500" y="6.500" width="19" height="11" rx="2.500"/><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M7.500 14h9"/>',
 tileL:'<rect x="3" y="4.500" width="18" height="15" rx="2.500"/><path d="M12 4.500v15"/><path d="M3 4.500h9v15H3z" fill="currentColor"/>',
 tileR:'<rect x="3" y="4.500" width="18" height="15" rx="2.500"/><path d="M12 4.500v15"/><path d="M12 4.500h9v15h-9z" fill="currentColor"/>',
 alarm:'<circle cx="12" cy="13" r="7"/><path d="M12 9.500V13l2.500 1.500M4.500 5.500L7 3.500M19.500 5.500L17 3.500"/>',
 stopwatch:'<circle cx="12" cy="13.500" r="7.500"/><path d="M12 13.500l3-3.500M9.500 3h5M12 3v3"/>',
 qnote:'<path d="M5 3.500h10l4 4v13H5z"/><path d="M14 3.500v5h5M8.500 13h7M8.500 16.500h5"/>',
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
 shazam:'<circle cx="12" cy="12" r="9"/><path d="M9.500 14.500c2.200 1 4-.2 3.500-2s-2.300-2.500-1.500-4.500c.500-1.200 2-1.700 3.500-1M14.500 9.500c-2.200-1-4 .2-3.500 2"/>',
 rec:'<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.600" fill="currentColor"/>',
 battery:'<rect x="3" y="7.500" width="16" height="9" rx="2.500"/><path d="M21 10.500v3"/><rect x="5" y="9.500" width="8" height="5" rx="1" fill="currentColor"/>',
 home:'<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>'
};
const gl=(n,s)=>CG[n]?svg(CG[n],s):OS.glyph(n,s);

/* ---------- registry ---------- */
const DEF={
 wifi:{name:"Wi-Fi",cat:"Connectivity",size:"pill",g:"wifi"},
 np:{name:"Now Playing",cat:"Now Playing",size:"np",g:"note"},
 bt:{name:"Bluetooth",cat:"Connectivity",size:"circle",g:"bluetooth",alt:1},
 airdrop:{name:"AirDrop",cat:"Connectivity",size:"circle",g:"airdrop",alt:1},
 focus:{name:"Focus",cat:"Focus",size:"pill",g:"moon"},
 stage:{name:"Stage Manager",cat:"Stage Manager",size:"circle",g:"stage"},
 mirror:{name:"Screen Mirroring",cat:"Display & Brightness",size:"circle",g:"mirror"},
 display:{name:"Display",cat:"Display & Brightness",size:"wide",g:"sunL"},
 sound:{name:"Sound",cat:"Sounds",size:"wide",g:"spkL"},
 dark:{name:"Dark Mode",cat:"Display & Brightness",size:"circle",g:"half"},
 calc:{name:"Calculator",cat:"Shortcuts",size:"circle",g:"calc"},
 timer:{name:"Timer",cat:"Clock",size:"circle",g:"timer"},
 shot:{name:"Screenshot",cat:"Screenshot",size:"circle",g:"shot"},
 battery:{name:"Battery",cat:"Battery",size:"circle",g:"battery"},
 alarm:{name:"Alarm",cat:"Clock",size:"circle",g:"alarm"},
 stopwatch:{name:"Stopwatch",cat:"Clock",size:"circle",g:"stopwatch"},
 lock:{name:"Lock Screen",cat:"Lock Screen",size:"circle",g:"lock"},
 user:{name:"Fast User Switching",cat:"Fast User Switching",size:"circle",g:"user"},
 dispsleep:{name:"Put Display to Sleep",cat:"Desktop & Finder",size:"circle",g:"dispsleep"},
 saver:{name:"Start Screen Saver",cat:"Desktop & Finder",size:"circle",g:"saver"},
 dockhide:{name:"Automatically Hide and Show the Dock",short:"Dock",cat:"Desktop & Finder",size:"pill",g:"dock"},
 tiling:{name:"Left & Right Tiling",cat:"Desktop & Finder",size:"pill",g:"tileL"},
 kbbright:{name:"Keyboard Brightness",cat:"Keyboards",size:"wide",g:"kb"},
 qnote:{name:"Quick Note",cat:"Notes",size:"circle",g:"qnote"},
 voice:{name:"Voice Memo",cat:"Sounds",size:"circle",g:"mic"},
 shazam:{name:"Music Recognition",cat:"Sounds",size:"circle",g:"shazam"},
 screenrec:{name:"Screen Recording",cat:"Screenshot",size:"circle",g:"rec"}
};
const DEFAULT=["wifi","np","bt","airdrop","focus","stage","mirror","display","sound","dark","calc","timer","shot"];
const CATS=["Battery","Clock","Connectivity","Desktop & Finder","Display & Brightness","Fast User Switching","Focus","Home","Keyboards","Lock Screen","Notes","Now Playing","Screenshot","Shortcuts","Sounds","Stage Manager"];
const CATG={"Battery":["battery","#30d158"],"Clock":["timer","#ff9f0a"],"Connectivity":["wifi","#0a84ff"],"Desktop & Finder":["dock","#0a84ff"],"Display & Brightness":["sunL","#5e5ce6"],"Fast User Switching":["user","#8e8e93"],"Focus":["moon","#5e5ce6"],"Home":["home","#ff9f0a"],"Keyboards":["kb","#8e8e93"],"Lock Screen":["lock","#1c1c1e"],"Notes":["qnote","#ffd60a"],"Now Playing":["note","#ff3b30"],"Screenshot":["shot","#8e8e93"],"Shortcuts":["calc","#5e5ce6"],"Sounds":["spkL","#ff3b30"],"Stage Manager":["stage","#0a84ff"]};

/* ---------- persistence ---------- */
const layout=()=>{let l=Store.get("ccLayout",null);if(!Array.isArray(l)){const hid=new Set(Store.get("ccHidden",[]));l=DEFAULT.filter(x=>!hid.has(x));}return l.filter(id=>DEF[id]);};
const setLayout=l=>Store.set("ccLayout",l);
const menubarIds=()=>Store.get("ccMenubar",[]).filter(id=>DEF[id]);
const alt=()=>!!Store.get("ccAlt",false);

/* ---------- state for extra controls ---------- */
const ST={sw:{run:false,base:0,t0:0,laps:[]},alarm:Store.get("alarm",0),alarmTid:0,rec:null,scr:null,shaz:false};
function armAlarm(){clearTimeout(ST.alarmTid);if(ST.alarm>Date.now())ST.alarmTid=setTimeout(()=>{ST.alarm=0;Store.set("alarm",0);OS.beep([880,988,1175,988],.2);OS.notify({title:"Alarm",body:"Your alarm is going off.",icon:"settings",force:true,sound:false,timeout:10000});OS.emit("cc");},ST.alarm-Date.now());}
armAlarm();
const fmtSW=ms=>{const t=Math.floor(ms/10),cs=t%100,s=Math.floor(t/100)%60,m=Math.floor(t/6000);return String(m).padStart(2,"0")+":"+String(s).padStart(2,"0")+"."+String(cs).padStart(2,"0");};
const swNow=()=>ST.sw.base+(ST.sw.run?performance.now()-ST.sw.t0:0);

/* ---------- actions (used by tiles and menu bar items) ---------- */
function startSaver(){
  if($("#saver"))return;const el=h("div",{id:"saver"},h("div",{class:"sv-a"}),h("div",{class:"sv-b"}));document.body.append(el);
  const off=()=>{el.remove();removeEventListener("keydown",off,true);};el.addEventListener("pointerdown",off);setTimeout(()=>addEventListener("keydown",off,true),300);
}
function tileWin(side){
  const w=WM.focused||WM.list().slice(-1)[0];if(!w){OS.notify({title:"Tiling",body:"Open a window first.",icon:"settings",sound:false,timeout:2200});return;}
  const el=w.el,W=innerWidth,H=innerHeight-26-84;el.classList.remove("max");
  el.style.left=(side==="L"?0:W/2)+"px";el.style.top="28px";el.style.width=(W/2)+"px";el.style.height=H+"px";Glass.syncAll();
}
async function toggleVoice(){
  if(ST.rec){ST.rec.stop();return;}
  try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});const chunks=[];const mr=new MediaRecorder(stream);ST.rec=mr;
    mr.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    mr.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());ST.rec=null;const d=new Date();const name="Voice Memo "+d.toLocaleTimeString("en-US").replace(/:/g,".")+"."+((mr.mimeType||"audio/webm").includes("mp4")?"m4a":"webm");const f=new File(chunks,name,{type:mr.mimeType||"audio/webm"});let n=0;try{n=await MusicLib.add([f]);}catch(e){}OS.notify({title:"Voice Memo saved",body:n?name+" was added to your Music library.":name,icon:"music",sound:false,timeout:4000});OS.emit("cc");};
    mr.start();OS.emit("cc");
  }catch(e){OS.notify({title:"Voice Memo",body:"Microphone unavailable ("+(e&&e.name||"blocked")+").",icon:"settings",sound:false,timeout:3500});}
}
async function toggleScreenRec(){
  if(ST.scr){ST.scr.stop();return;}
  try{const stream=await navigator.mediaDevices.getDisplayMedia({video:true});const chunks=[];const mr=new MediaRecorder(stream);ST.scr=mr;
    mr.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    stream.getVideoTracks()[0].addEventListener("ended",()=>{try{mr.stop();}catch(e){}});
    mr.onstop=()=>{stream.getTracks().forEach(t=>t.stop());ST.scr=null;const blob=new Blob(chunks,{type:mr.mimeType||"video/webm"});const d=new Date();const a=h("a",{href:URL.createObjectURL(blob),download:"Screen Recording "+d.toLocaleTimeString("en-US").replace(/:/g,".")+".webm"});document.body.append(a);a.click();a.remove();OS.notify({title:"Screen Recording saved",body:"Downloaded as a .webm file.",icon:"photos",sound:false,timeout:3500});OS.emit("cc");};
    mr.start();OS.emit("cc");
  }catch(e){OS.notify({title:"Screen Recording",body:"Couldn't start ("+(e&&e.name||"cancelled")+").",icon:"settings",sound:false,timeout:3500});}
}
async function recognize(){
  if(ST.shaz)return;ST.shaz=true;OS.emit("cc");
  try{const s=await navigator.mediaDevices.getUserMedia({audio:true});await new Promise(r=>setTimeout(r,4000));s.getTracks().forEach(t=>t.stop());OS.notify({title:"Music Recognition",body:"No match found. (Recognition needs an audio-fingerprint service that isn't available in the web edition.)",icon:"music",sound:false,timeout:5000});}
  catch(e){OS.notify({title:"Music Recognition",body:"Microphone unavailable.",icon:"settings",sound:false,timeout:3000});}
  ST.shaz=false;OS.emit("cc");
}
function quickNote(){WM.open("notes");setTimeout(()=>{const b=document.querySelector('.window[data-app="notes"] .btn[title="New note"]');if(b)b.click();const t=document.querySelector('.window[data-app="notes"] [contenteditable],.window[data-app="notes"] textarea');if(t)t.focus();},250);}
function popTime(a,kind){
  if(kind==="alarm"){const inp=h("input",{type:"time",class:"input",value:"07:30"});const st=h("small",{class:"muted"},ST.alarm>Date.now()?"Set for "+new Date(ST.alarm).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}):"No alarm set");
    const set=h("button",{class:"btn primary",onclick:()=>{const [hh,mm]=inp.value.split(":").map(Number);const d=new Date();d.setHours(hh,mm,0,0);if(d<=Date.now())d.setDate(d.getDate()+1);ST.alarm=d.getTime();Store.set("alarm",ST.alarm);armAlarm();st.textContent="Set for "+d.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});OS.emit("cc");}},"Set");
    const clr=h("button",{class:"btn",onclick:()=>{ST.alarm=0;Store.set("alarm",0);armAlarm();st.textContent="No alarm set";OS.emit("cc");}},"Clear");
    return OS.popover(a,"mini-pop cc-pop",[h("div",{class:"pp-head"},h("b",null,"Alarm")),h("div",{class:"row",style:"gap:8px;align-items:center"},inp,set,clr),st]);}
  const disp=h("div",{class:"sw-t"},fmtSW(swNow())),laps=h("div",{class:"sw-laps"},ST.sw.laps.map((l,i)=>h("div",null,"Lap "+(i+1)+"  "+fmtSW(l))));
  const bs=h("button",{class:"btn primary",onclick:()=>{if(ST.sw.run){ST.sw.base=swNow();ST.sw.run=false;}else{ST.sw.t0=performance.now();ST.sw.run=true;}bs.textContent=ST.sw.run?"Stop":"Start";OS.emit("cc");}},ST.sw.run?"Stop":"Start");
  const bl=h("button",{class:"btn",onclick:()=>{if(ST.sw.run){ST.sw.laps.push(swNow());laps.append(h("div",null,"Lap "+ST.sw.laps.length+"  "+fmtSW(swNow())));}else{ST.sw.base=0;ST.sw.laps=[];laps.innerHTML="";disp.textContent=fmtSW(0);}}},"Lap / Reset");
  const pop=OS.popover(a,"mini-pop cc-pop",[h("div",{class:"pp-head"},h("b",null,"Stopwatch")),disp,h("div",{class:"row",style:"gap:8px;justify-content:center;margin:6px 0"},bs,bl),laps]);
  if(pop){const iv=setInterval(()=>{if(!pop.isConnected){clearInterval(iv);return;}disp.textContent=fmtSW(swNow());},40);}
  return pop;
}
const ACT={
  wifi:()=>{S().wifi=!S().wifi;I().save();OS.emit("wifi");},
  bt:()=>{S().bluetooth=S().bluetooth===false;I().save();OS.emit("bluetooth");},
  airdrop:()=>{S().airdrop=S().airdrop===false;I().save();},
  focus:()=>{S().dnd=!S().dnd;I().save();OS.emit("focus");},
  stage:()=>{S().stage=!S().stage;I().save();},
  mirror:()=>{S().mirror=!S().mirror;I().save();OS.notify({title:"Screen Mirroring",body:S().mirror?"Looking for displays… none found (browsers can't mirror).":"Off",icon:"settings",sound:false,timeout:2500});},
  dark:()=>OS.toggleDark(),
  calc:()=>{I().ccClose();WM.open("calculator");},
  timer:(a)=>I().timerPop(a),
  shot:()=>{I().ccClose();CC.capture();},
  battery:()=>WM.open("settings",{pane:"battery"}),
  alarm:a=>popTime(a,"alarm"),
  stopwatch:a=>popTime(a,"sw"),
  lock:()=>{I().ccClose();setTimeout(()=>OS.lock(),120);},
  user:a=>OS.popover(a,"mini-pop cc-pop",[h("div",{class:"pp-head"},h("b",null,"Fast User Switching")),h("div",{class:"pp-net"},h("i",{class:"pp-wf",html:gl("user",15)}),h("span",null,(OS.accountName?OS.accountName():S().name)||"User")),h("hr"),h("div",{class:"pp-item",onclick:()=>{I().closeMenus();I().ccClose();OS.logout();}},"Login Window…"),h("div",{class:"pp-item",onclick:()=>{I().closeMenus();WM.open("settings",{pane:"users"});}},"Users & Groups Settings…")]),
  dispsleep:()=>{I().ccClose();setTimeout(()=>OS.sleep(),120);},
  saver:()=>{I().ccClose();setTimeout(startSaver,120);},
  dockhide:()=>{OS.setAutohide(!S().autohide);},
  tiling:()=>tileWin("L"),
  qnote:()=>{I().ccClose();quickNote();},
  voice:()=>toggleVoice(),
  shazam:()=>recognize(),
  screenrec:()=>toggleScreenRec()
};
const isOn=id=>({wifi:S().wifi,bt:S().bluetooth!==false,airdrop:S().airdrop!==false,focus:!!S().dnd,stage:!!S().stage,mirror:!!S().mirror,dark:document.documentElement.classList.contains("dark"),timer:OS.timer.end>Date.now(),dockhide:!!S().autohide,voice:!!ST.rec,screenrec:!!ST.scr,shazam:ST.shaz,alarm:ST.alarm>Date.now(),stopwatch:ST.sw.run}[id]);

/* ---------- panel ---------- */
let panel=null;
const CC={DEF,CATS,layout,glyph:gl,def:id=>DEF[id],action:(id,a)=>ACT[id]&&ACT[id](a)};
window.CC=CC;
CC.build=function(c){
  hook();panel=c;clear(c);const edit=c.classList.contains("edit");const lay=layout();
  const grid=h("div",{class:"cc-grid"});
  const refresh=()=>CC.build(c);
  const ic=(n,on)=>h("i",{class:"cc-ic"+(on?" on":""),html:gl(n,22)});
  const tx=(a,b)=>h("div",{class:"cc-tx"},h("b",null,a),h("small",null,b));
  const mk=(id,cls,on,kids,click)=>{
    const t=h("div",{class:"cc-t glass "+cls+(on?" on":""),"data-cc":id,title:DEF[id].name},kids);
    t.addEventListener("click",e=>{if(c.classList.contains("edit")){if(DEF[id].alt){Store.set("ccAlt",!alt());refresh();}return;}if(click)click(e,t);});
    if(edit){
      t.append(h("b",{class:"cc-bd",title:"Remove",onclick:e=>{e.stopPropagation();setLayout(layout().filter(x=>x!==id));refresh();CC.refreshGallery();}},"−"));
      t.draggable=true;
      t.addEventListener("dragstart",e=>{e.dataTransfer.setData("text/cc-move",id);});
      t.addEventListener("dragover",e=>{if(e.dataTransfer.types.includes("text/cc-move")||e.dataTransfer.types.includes("text/cc-id"))e.preventDefault();});
      t.addEventListener("drop",e=>{e.preventDefault();e.stopPropagation();const mv=e.dataTransfer.getData("text/cc-move"),nw=e.dataTransfer.getData("text/cc-id");let l=layout();
        if(mv&&mv!==id){l=l.filter(x=>x!==mv);l.splice(l.indexOf(id),0,mv);}else if(nw&&!l.includes(nw)){l.splice(l.indexOf(id),0,nw);}setLayout(l);refresh();CC.refreshGallery();});
    }
    return t;};
  const slider=(id,label,key,min,l,r,fn,extra)=>{const inp=h("input",{type:"range",class:"cc-range",min,max:100,value:S()[key]==null?50:S()[key]});
    const fill=()=>inp.style.setProperty("--p",((inp.value-min)/(100-min)*100)+"%");fill();
    inp.addEventListener("input",()=>{fill();fn(+inp.value);});
    inp.addEventListener("click",e=>e.stopPropagation());
    const t=mk(id,"cc-slider",false,[h("b",null,label),h("div",{class:"cc-sl"},h("span",{class:"si-l",html:gl(l,14)}),inp,h("span",{class:"si-r",html:gl(r,22)}),extra||null)]);
    const sync=()=>{if(!inp.isConnected)return;inp.value=S()[key];fill();};if(key==="volume")OS.on("volume",sync);if(key==="brightness")OS.on("brightness",sync);return t;};
  const BUILD={
    wifi:()=>mk("wifi","cc-pill",S().wifi,[ic("wifi",S().wifi),tx("Wi-Fi",S().wifi?(S().wifiName||"Home"):"Off")],ACT.wifi),
    bt:()=>{const on=S().bluetooth!==false;return alt()?mk("bt","cc-pill",on,[ic("bluetooth",on),tx("Bluetooth",on?"On":"Off")],()=>{ACT.bt();refresh();}):mk("bt","cc-circle solid",on,[h("span",{class:"gl",html:gl("bluetooth",26)})],()=>{ACT.bt();refresh();});},
    airdrop:()=>{const on=S().airdrop!==false;return alt()?mk("airdrop","cc-pill",on,[ic("airdrop",on),tx("AirDrop",on?"Contacts Only":"Off")],()=>{ACT.airdrop();refresh();}):mk("airdrop","cc-circle solid",on,[h("span",{class:"gl",html:gl("airdrop",26)})],()=>{ACT.airdrop();refresh();});},
    focus:()=>mk("focus","cc-pill",S().dnd,[ic("moon",S().dnd),tx("Focus",S().dnd?"Do Not Disturb":"Off")],()=>{ACT.focus();refresh();}),
    np:()=>{
      const info=Media.info();
      const art=h("div",{class:"np-art"+(info&&info.art?"":" ph"),style:info&&info.art?"background-image:url("+info.art+")":""},info&&info.art?null:h("span",{html:gl("note",26)}));
      const ttl=h("b",{class:"np-t"},info?info.title:"Not Playing"),ar=h("small",{class:"np-a"},info?(info.artist||""):"Music");
      const pp=h("button",{class:"np-b",html:gl(Media.playing()?"pause":"play",22),title:"Play/Pause",onclick:e=>{e.stopPropagation();Media.toggle();}});
      const np=mk("np","cc-np",false,[art,ttl,ar,h("div",{class:"np-ctl"},h("button",{class:"np-b",html:gl("prev",20),title:"Previous",onclick:e=>{e.stopPropagation();Media.prev();}}),pp,h("button",{class:"np-b",html:gl("next",20),title:"Next",onclick:e=>{e.stopPropagation();Media.next();}}))]);
      const upd=()=>{if(!np.isConnected)return;const i=Media.info();ttl.textContent=i?i.title:"Not Playing";ar.textContent=i?(i.artist||""):"Music";art.style.backgroundImage=i&&i.art?"url("+i.art+")":"";art.classList.toggle("ph",!(i&&i.art));pp.innerHTML=gl(Media.playing()?"pause":"play",22);};Media.on(upd);return np;},
    stage:()=>mk("stage","cc-circle",S().stage,[h("span",{class:"gl",html:gl("stage",26)})],()=>{ACT.stage();refresh();}),
    mirror:()=>mk("mirror","cc-circle",S().mirror,[h("span",{class:"gl",html:gl("mirror",26)})],()=>{ACT.mirror();refresh();}),
    display:()=>slider("display","Display","brightness",20,"sunS","sunL",v=>OS.setBrightness(v)),
    sound:()=>slider("sound","Sound","volume",0,"spkS","spkL",v=>OS.setVolume(v),h("button",{class:"cc-air",html:gl("airplay",18),title:"AirPlay",onclick:e=>{e.stopPropagation();OS.notify({title:"AirPlay",body:"No AirPlay devices found.",icon:"settings",sound:false,timeout:2500});}})),
    kbbright:()=>slider("kbbright","Keyboard Brightness","kbBright",0,"kb","kb",v=>{S().kbBright=v;I().save();}),
    battery:()=>{const b=I().batInfo();return mk("battery","cc-circle",false,[h("span",{class:"gl",html:gl("battery",26)}),h("small",{class:"cc-pct"},Math.round(b.pct)+"%")],ACT.battery);},
    dockhide:()=>mk("dockhide","cc-pill",S().autohide,[ic("dock",S().autohide),tx("Dock","Auto-hide "+(S().autohide?"On":"Off"))],()=>{ACT.dockhide();refresh();}),
    tiling:()=>{const t=mk("tiling","cc-pill",false,[h("button",{class:"cc-half",html:gl("tileL",24),title:"Tile Left",onclick:e=>{e.stopPropagation();tileWin("L");}}),h("button",{class:"cc-half",html:gl("tileR",24),title:"Tile Right",onclick:e=>{e.stopPropagation();tileWin("R");}})]);return t;}
  };
  const circ=id=>()=>{const d=DEF[id];const on=!!isOn(id);return mk(id,"cc-circle",on,[h("span",{class:"gl",html:gl(d.g,26)})],(e,t)=>{const r=ACT[id](t);if(["dark","voice","screenrec","shazam"].includes(id))setTimeout(refresh,60);return r;});};
  ["dark","calc","timer","shot","alarm","stopwatch","lock","user","dispsleep","saver","qnote","voice","shazam","screenrec"].forEach(id=>{BUILD[id]=circ(id);});
  lay.forEach(id=>{const t=BUILD[id]&&BUILD[id]();if(t)grid.append(t);});
  if(edit){for(let i=0;i<4;i++)grid.append(h("div",{class:"cc-ghost"}));}
  c.ondragover=e=>{if(c.classList.contains("edit")&&e.dataTransfer.types.includes("text/cc-id"))e.preventDefault();};
  c.ondrop=e=>{const id=e.dataTransfer.getData("text/cc-id");if(id){e.preventDefault();CC.add(id);}};
  c.append(grid,h("div",{class:"cc-edit glass",onclick:()=>{const on=!c.classList.contains("edit");c.classList.toggle("edit",on);if(on)CC.openGallery();else CC.closeGallery();CC.build(c);}},edit?"Done":"Edit Controls"));
  Glass.syncAll();
};
let hooked=false;
const hook=()=>{if(hooked)return;hooked=true;OS.on("cc",()=>{const c=$("#ctrl");if(c&&c.classList.contains("on")&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest("#ctrl input")))CC.build(c);});};
CC.add=id=>{if(!DEF[id])return;const l=layout();if(!l.includes(id)){l.push(id);setLayout(l);}if(panel)CC.build(panel);CC.refreshGallery();};
CC.addMenubar=id=>{const l=menubarIds();if(!l.includes(id)){l.push(id);Store.set("ccMenubar",l);}I().renderMenubar();CC.refreshGallery();};
CC.removeMenubar=id=>{Store.set("ccMenubar",menubarIds().filter(x=>x!==id));I().renderMenubar();CC.refreshGallery();};
CC.menubarIds=menubarIds;
CC.isOn=isOn;

/* ---------- "All Controls" gallery ---------- */
let gal=null,galCat="All Controls",galQ="";
CC.closeGallery=()=>{if(gal){gal.remove();gal=null;}};
CC.openGallery=function(){
  CC.closeGallery();galCat="All Controls";galQ="";
  const search=h("input",{class:"set-search",placeholder:"Search Controls",spellcheck:"false",oninput:e=>{galQ=e.target.value.toLowerCase();CC.refreshGallery();}});
  const list=h("div",{class:"set-list"}),main=h("div",{class:"set-main gl-main"});
  const done=h("button",{class:"btn primary",onclick:()=>{const c=$("#ctrl");c.classList.remove("edit");CC.closeGallery();CC.build(c);}},"Done");
  gal=h("div",{id:"cc-gallery",class:"glass"},
    h("div",{class:"gl-title"},h("span",{class:"gl-tl"},h("i",{class:"c"}),h("i",{class:"m"}),h("i",{class:"z"})),h("b",null,"All Controls")),
    h("div",{class:"gl-body"},h("div",{class:"set-side"},search,list),main),
    h("div",{class:"gl-foot"},h("span",null,"Drag a control to place it in Control Center or Menu Bar…"),done),h("i",{class:"gl-spacer"}));
  gal._list=list;gal._main=main;document.body.append(gal);CC.refreshGallery();Glass.syncAll();
};
CC.refreshGallery=function(){
  if(!gal)return;const list=gal._list,main=gal._main;list.innerHTML="";
  const mkSide=cat=>h("div",{class:"set-it"+(galCat===cat?" sel":""),onclick:()=>{galCat=cat;CC.refreshGallery();}},cat==="All Controls"?h("i",{class:"si",style:"background:#8e8e93",html:svg('<rect x="4" y="4" width="6" height="6" rx="1.500"/><rect x="14" y="4" width="6" height="6" rx="1.500"/><rect x="4" y="14" width="6" height="6" rx="1.500"/><rect x="14" y="14" width="6" height="6" rx="1.500"/>',14)}):h("i",{class:"si",style:"background:"+CATG[cat][1],html:gl(CATG[cat][0],14)}),h("span",null,cat));
  list.append(h("div",{class:"set-grp"},mkSide("All Controls")),h("div",{class:"set-grp"},CATS.map(mkSide)));
  main.innerHTML="";const inL=new Set(layout()),inM=new Set(menubarIds());
  const cats=galCat==="All Controls"?CATS:[galCat];let any=false;
  cats.forEach(cat=>{
    const items=Object.keys(DEF).filter(id=>DEF[id].cat===cat&&(!galQ||DEF[id].name.toLowerCase().includes(galQ)));
    if(!items.length){if(galCat!=="All Controls"&&!galQ)main.append(h("h4",{class:"set-h"},cat),h("div",{class:"muted",style:"padding:6px 4px"},"No controls are available in this category."));return;}
    any=true;main.append(h("h4",{class:"set-h"},cat));
    main.append(h("div",{class:"gl-grid"},items.map(id=>{const d=DEF[id];
      const plus=h("b",{class:"gl-plus",title:"Add",onclick:e=>{e.stopPropagation();OS.popover(plus,"mini-pop cc-pop",[h("div",{class:"pp-item",onclick:()=>{I().closeMenus();CC.add(id);}},"Add to Control Center"+(inL.has(id)?" ✓":"")),h("div",{class:"pp-item",onclick:()=>{I().closeMenus();CC.addMenubar(id);}},"Add to Menu Bar"+(inM.has(id)?" ✓":""))]);}},"+");
      return h("div",{class:"gl-it"+(inL.has(id)||inM.has(id)?" used":""),draggable:"true","data-cc":id,ondragstart:e=>{e.dataTransfer.setData("text/cc-id",id);}},
        h("div",{class:"gl-c"+(d.size==="circle"?"":" wide"),html:gl(d.g,26)},plus),h("small",null,d.short||d.name));})));
  });
  if(!any&&galQ)main.append(h("div",{class:"muted",style:"padding:30px;text-align:center"},"No controls match “"+galQ+"”."));
};

/* ---------- screenshot capture overlay ---------- */
CC.capture=function(){
  if($("#cc-capture"))return;
  const ov=h("div",{id:"cc-capture"}),sel=h("div",{class:"cap-sel"});let mode="sel",sx=0,sy=0,drag=false;
  const close=()=>{ov.remove();removeEventListener("keydown",kd,true);};
  const kd=e=>{if(e.key==="Escape"){e.stopPropagation();close();}};addEventListener("keydown",kd,true);
  const go=async crop=>{ov.style.visibility="hidden";await new Promise(r=>setTimeout(r,80));close();await I().screenshot(crop);};
  const bModeS=h("button",{class:"cap-b on",title:"Capture Selected Portion",html:svg('<path d="M4 8V5.500A1.500 1.500 0 0 1 5.500 4H8M16 4h2.500A1.500 1.500 0 0 1 20 5.500V8M20 16v2.500a1.500 1.500 0 0 1-1.500 1.500H16M8 20H5.500A1.500 1.500 0 0 1 4 18.500V16" stroke-dasharray="2 2.500"/>',22),onclick:()=>{mode="sel";bModeS.classList.add("on");bModeE.classList.remove("on");}});
  const bModeE=h("button",{class:"cap-b",title:"Capture Entire Screen",html:svg('<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 20h8"/>',22),onclick:()=>{mode="all";bModeE.classList.add("on");bModeS.classList.remove("on");}});
  const tb=h("div",{class:"cap-bar glass"},h("button",{class:"cap-b",title:"Cancel",html:svg('<path d="M6 6l12 12M18 6L6 18"/>',18),onclick:close}),h("span",{class:"cap-sep"}),bModeE,bModeS,h("span",{class:"cap-sep"}),h("button",{class:"btn primary cap-go",onclick:()=>go(mode==="all"?null:null)},"Capture"));
  tb.querySelector(".cap-go").onclick=()=>{if(mode==="all")go(null);else{const r=sel.style.width?{x:+sel.dataset.x,y:+sel.dataset.y,w:+sel.dataset.w,h:+sel.dataset.h}:null;go(r&&r.w>4?r:null);}};
  ov.append(sel,tb,h("div",{class:"cap-hint"},"Drag to select a portion, or press Capture for the entire screen"));
  ov.addEventListener("pointerdown",e=>{if(e.target.closest(".cap-bar")||mode!=="sel")return;drag=true;sx=e.clientX;sy=e.clientY;sel.style.display="block";upd(e);});
  const upd=e=>{const x=Math.min(sx,e.clientX),y=Math.min(sy,e.clientY),w=Math.abs(e.clientX-sx),hh=Math.abs(e.clientY-sy);Object.assign(sel.style,{left:x+"px",top:y+"px",width:w+"px",height:hh+"px"});Object.assign(sel.dataset,{x,y,w,h:hh});};
  ov.addEventListener("pointermove",e=>{if(drag)upd(e);});
  ov.addEventListener("pointerup",e=>{if(!drag)return;drag=false;const w=+sel.dataset.w,hh=+sel.dataset.h;if(w>8&&hh>8)go({x:+sel.dataset.x,y:+sel.dataset.y,w,h:hh});});
  document.body.append(ov);Glass.syncAll();
};
})();
