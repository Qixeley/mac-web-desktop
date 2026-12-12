/* Desktop shell: boot, menu bar, dock, widgets, notifications, Spotlight, Launchpad, Control Center */
(function(){
const root=document.documentElement;const HOME_P="/Users/you";
const WALLPAPERS=[
  {id:"mac27-light",name:"Golden Gate Light",cat:"mac27",file:"assets/wallpapers/macos27-light-hd.webp",small:"assets/wallpapers/macos27-light-hd-1920.webp",thumb:"assets/wallpapers/macos27-light-thumb.jpg",w:3840,h:2647},
  {id:"mac27-dark",name:"Golden Gate Dark",cat:"mac27",file:"assets/wallpapers/macos27-dark-hd.webp",small:"assets/wallpapers/macos27-dark-hd-1920.webp",thumb:"assets/wallpapers/macos27-dark-thumb.jpg",w:3840,h:2647,dark:true,dark:true},
  {id:"mac27-auto",name:"Golden Gate Automatic",cat:"mac27",auto:true,file:"assets/wallpapers/macos27-light-hd.webp",small:"assets/wallpapers/macos27-light-hd-1920.webp",w:3840,h:2647}];
const defaults={wallpaper:"mac27-light",iconStyle:"light",theme:"light",dockSize:48,magnify:true,autohide:false,brightness:100,volume:70,dnd:false,name:"Qyxeley",proxyServer:"",wifi:true,wifiName:"Home",bluetooth:true,airdrop:true,accent:"#0a84ff",menubar:{},customWallpapers:[],notifications:true};
const settings=Object.assign({},defaults,Store.get("settings",{}));
if(settings.wallpaper==="bakerbeach")settings.wallpaper="mac27-light"; /* old bridge-photo wallpaper was removed */
if(settings.dockSize===50)settings.dockSize=48;
if(!["light","clear","tinted"].includes(settings.iconStyle))settings.iconStyle="light"; /* saved auto/dark -> Default */
const save=()=>Store.set("settings",settings);
const OS={settings,WALLPAPERS,saveSettings:save};
window.OS=OS;

/* ---------- appearance ---------- */
function absUrl(p){return new URL(p,document.baseURI).href;}
let wpObj=null;
OS.autoIsNight=()=>{const h=new Date().getHours();return h<7||h>=19;};
OS.resolveWallpaper=w=>w&&w.auto?WALLPAPERS.find(x=>x.id===(OS.autoIsNight()?"mac27-dark":"mac27-light")):w;
OS.currentWallpaper=function(){const w=OS.resolveWallpaper(WALLPAPERS.find(x=>x.id===settings.wallpaper));return w||WALLPAPERS[0];};
OS.setWallpaper=async function(id){
  let w=OS.resolveWallpaper(WALLPAPERS.find(x=>x.id===id));
  if(!w)w=WALLPAPERS.find(x=>x.id==="mac27-light")||WALLPAPERS[0]; /* removed/unknown choice -> Golden Gate Light */
  settings.wallpaper=(id==="mac27-auto")?"mac27-auto":w.id;save();
  root.classList.toggle("wp-dark",!!w.dark);
  root.style.setProperty("--wp",w.file.startsWith("blob:")?'url("'+w.file+'")':(w.small?'image-set(url("'+absUrl(w.small)+'") 1x, url("'+absUrl(w.file)+'") 2x)':'url("'+absUrl(w.file)+'")'));
  Glass.setWallpaperSize(w.w||1600,w.h||900);Glass.syncAll();OS.emit("wallpaper");if(window.Icons&&Icons.refresh)Icons.refresh();OS.applyScheme&&OS.applyScheme();
};
OS.applyIconStyle=function(){const st=settings.iconStyle||"light";root.classList.toggle("icon-clear",st==="clear");root.classList.toggle("icon-tinted",st==="tinted");root.style.setProperty("--icon-tint",settings.iconTint||"#5e8fd6");};
OS.setIconTint=function(c){settings.iconTint=c;save();OS.applyIconStyle();};
OS.schemeDark=()=>root.classList.contains("wp-dark");
OS.applyScheme=function(){const dark=OS.schemeDark();document.querySelectorAll("iframe").forEach(f=>{f.style.colorScheme=dark?"dark":"light";try{f.contentWindow&&f.contentWindow.postMessage({mw:"scheme",dark},"*");}catch(e){}});};
OS.schemeURL=u=>u+(u.includes("?")?"&":"?")+"scheme="+(OS.schemeDark()?"dark":"light");
OS.setIconStyle=function(v){settings.iconStyle=v;save();OS.applyIconStyle();if(window.Icons&&Icons.refresh)Icons.refresh();};
OS.addCustomWallpaper=async function(file){
  const url=URL.createObjectURL(file);
  const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url;});
  const c=document.createElement("canvas");const k=240/img.naturalWidth;c.width=240;c.height=Math.round(img.naturalHeight*k);c.getContext("2d").drawImage(img,0,0,c.width,c.height);
  const id="custom:"+Date.now();
  await DB.put("wallpapers",{id,blob:file});
  settings.customWallpapers=(settings.customWallpapers||[]).concat([{id,name:file.name.replace(/\.[^.]+$/,""),w:img.naturalWidth,h:img.naturalHeight,thumb:c.toDataURL("image/jpeg",.7)}]);
  URL.revokeObjectURL(url);save();return OS.setWallpaper(id);
};
OS.setAccent=function(c){settings.accent=c;save();root.style.setProperty("--accent",c);};
OS.setTheme=function(mode){settings.theme=mode;save();const dark=mode==="dark"||(mode==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches);root.classList.toggle("dark",dark);Glass.apply();OS.emit("theme");};
OS.toggleDark=()=>OS.setTheme(root.classList.contains("dark")?"light":"dark");
OS.dockPx=50;
OS.setDock=function(size,mag){if(size!=null)settings.dockSize=size;if(mag!=null)settings.magnify=mag;save();
  /* Fit: icon size from the available width (viewport minus margins) and the real item count; min ~28px, never above the chosen size. */
  const d=$("#dock");const n=d?Math.max(1,d.querySelectorAll(".dock-item").length):27;const seps=d?d.querySelectorAll(".dock-sep").length:1;
  const margin=innerWidth<700?4:8;const avail=innerWidth-margin*2;
  let gap=6,padX=10;
  let px=Math.min(settings.dockSize,Math.floor((avail-(n+seps-1)*gap-seps*7-padX*2-2)/n));
  if(px<28){gap=3;padX=6;px=Math.min(settings.dockSize,Math.floor((avail-(n+seps-1)*gap-seps*7-padX*2-2)/n));}
  if(px<24){gap=2;padX=4;px=Math.floor((avail-(n+seps-1)*gap-seps*7-padX*2-2)/n);}
  px=Math.max(16,px);
  OS.dockPx=px;
  root.style.setProperty("--dock-size",px+"px");
  if(d){d.style.gap=gap+"px";d.style.paddingLeft=d.style.paddingRight=padX+"px";}
  setTimeout(()=>Glass.syncAll(),80);};
addEventListener("resize",()=>{OS.setDock();fitMenubar();});
OS.setAutohide=function(v){settings.autohide=!!v;save();root.classList.toggle("autohide",!!v);};
OS.setBrightness=function(v){settings.brightness=v;save();$("#dim").style.opacity=((100-v)/100*.7).toFixed(2);};
OS.setVolume=function(v){settings.volume=v;save();if(window.Player)Player.setVolume(v);OS.emit("volume");};
OS.setMenubarItem=function(k,v){settings.menubar[k]=v;save();renderMenubar();};
const evs={};OS.on=(e,f)=>(evs[e]=evs[e]||[]).push(f);OS.emit=(e,a)=>(evs[e]||[]).forEach(f=>f(a));

/* ---------- fullscreen ---------- */
OS.isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
OS.toggleFullscreen=function(){
  const d=document,el=d.documentElement;
  if(OS.isFull()){(d.exitFullscreen||d.webkitExitFullscreen).call(d);}
  else{const f=el.requestFullscreen||el.webkitRequestFullscreen;if(f){try{const p=f.call(el,{navigationUI:"hide"});p&&p.catch&&p.catch(()=>OS.notify({title:"Full screen blocked",body:"Your browser refused full screen. Press F11 instead.",icon:"settings"}));}catch(e){}}else OS.notify({title:"Full screen unavailable",body:"This browser has no Fullscreen API. Press F11.",icon:"settings"});}
};
["fullscreenchange","webkitfullscreenchange"].forEach(e=>document.addEventListener(e,()=>OS.emit("fullscreen")));

/* ---------- notifications ---------- */
let audioCtx=null;
OS.beep=function(freqs,dur){try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();const g=audioCtx.createGain();g.gain.value=.08*(settings.volume/100);g.connect(audioCtx.destination);let t=audioCtx.currentTime;(freqs||[880]).forEach(f=>{const o=audioCtx.createOscillator();o.type="sine";o.frequency.value=f;o.connect(g);o.start(t);o.stop(t+(dur||.12));t+=(dur||.12)+.03;});}catch(e){}};
OS.notify=function(o){
  if((settings.dnd||settings.notifications===false)&&!o.force)return{close(){}};
  const ic=h("div",{class:"ic",html:Icons.app(o.icon||"settings")});
  const el=h("div",{class:"banner glass"},ic,h("div",{class:"tx"},h("b",null,o.title||""),o.body?h("span",null,o.body):null,
    o.actions?h("div",{class:"acts"},o.actions.map(a=>h("button",{class:"btn "+(a.cls||""),onclick:e=>{e.stopPropagation();a.fn&&a.fn();close();}},a.label))):null));
  let closed=false;function close(){if(closed)return;closed=true;el.classList.add("out");setTimeout(()=>el.remove(),320);o.onclose&&o.onclose();}
  el.addEventListener("click",()=>{o.onclick&&o.onclick();if(!o.actions)close();});
  $("#notifs").append(el);
  if(!o.sticky)setTimeout(close,o.timeout||5500);
  if(o.sound!==false)OS.beep(o.ring?[660,880]:[988]);
  return{close,el};
};
OS.badges={};
OS.badge=function(app,n){OS.badges[app]=n;const b=$('.dock-item[data-app="'+app+'"] .badge');if(b){b.textContent=n>99?"99+":n;b.classList.toggle("on",n>0);}};

/* ---------- boot / sleep / lock ---------- */
function bootScreen(el,done,dur){
  const bar=$("#boot-bar",el);let p=0,fin=false;
  const skip=()=>{if(fin)return;fin=true;clearInterval(iv);bar.style.width="100%";el.classList.add("out");setTimeout(()=>el.remove(),700);done&&done();};
  const iv=setInterval(()=>{p+=Math.random()*18+6;bar.style.width=Math.min(p,100)+"%";if(p>=100)skip();},dur||170);
  el.addEventListener("click",skip);return skip;
}
function newBoot(){const old=$("#boot");if(old)old.remove();const el=h("div",{id:"boot"},h("div",{class:"orb"}),h("div",{class:"bar"},h("i",{id:"boot-bar"})),h("small",null,"Click anywhere to skip"));document.body.append(el);return el;}
function boot(){
  const el=$("#boot");const quick=/[?&]noboot/.test(location.search);
  const skip=bootScreen(el,()=>OS.emit("booted"));if(quick)skip();
}
function closeAll(){WM.list().slice().forEach(x=>WM.close(x));}
OS.restart=function(){closeAll();OS.lock(false);bootScreen(newBoot(),()=>{},90);};
OS.shutdown=function(){closeAll();OS.lock(false);const el=newBoot();bootScreen(el,()=>{const off=h("div",{id:"off",title:"Click to turn on"},h("small",null,"Click to turn on"));document.body.append(off);off.addEventListener("click",()=>{off.remove();bootScreen(newBoot(),()=>{},90);});},60);};
OS.sleep=function(){const s=h("div",{id:"sleep"});document.body.append(s);const wake=()=>{s.remove();removeEventListener("keydown",wake,true);};s.addEventListener("pointerdown",wake);addEventListener("keydown",wake,true);};
let lockTimer=0;
OS.lock=function(on){
  let el=$("#lock");
  if(on===false){if(el)el.remove();clearInterval(lockTimer);return;}
  if(el)return;
  const clk=h("div",{class:"lk-time"}),dt=h("div",{class:"lk-date"});
  el=h("div",{id:"lock",tabindex:"0"},h("div",{class:"lk-bg"}),dt,clk,h("div",{class:"lk-user"},window.Account?Account.avatar("big"):h("div",{class:"set-avatar big"}),h("b",null,OS.userName()),h("small",null,"Click or press Enter to unlock")));
  const t=()=>{const d=new Date();dt.textContent=d.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"});clk.textContent=d.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}).replace(/\s?[AP]M/,"");};
  t();lockTimer=setInterval(t,5000);
  const un=()=>{el.classList.add("out");setTimeout(()=>el.remove(),350);clearInterval(lockTimer);removeEventListener("keydown",kd,true);};
  const kd=e=>{if(e.key==="Enter"){e.preventDefault();un();}};
  el.addEventListener("click",un);addEventListener("keydown",kd,true);document.body.append(el);el.focus();
};
OS.logout=function(){closeAll();OS.lock();};

/* ---------- menus ---------- */
let openMenu=null;
function closeMenus(){$$(".menu.sub").forEach(x=>x.remove());if(openMenu){openMenu.el.remove();openMenu.anchor&&openMenu.anchor.classList.remove("open");openMenu=null;}}
function openSub(row,items){
  $$(".menu.sub").forEach(x=>x.remove());
  const m=h("div",{class:"menu sub glass"});items.forEach(it=>{m.append(h("div",{class:"mi"+(it.disabled?" dis":""),onclick:e=>{e.stopPropagation();if(it.disabled)return;closeMenus();it.fn&&it.fn();}},h("span",null,it.label)));});
  document.body.append(m);const r=row.getBoundingClientRect();m.style.left=Math.min(r.right-4,innerWidth-m.offsetWidth-8)+"px";m.style.top=(r.top-5)+"px";
}
OS.showMenu=function(anchor,items,pos,opt){opt=opt||{};
  if(anchor&&openMenu&&openMenu.anchor===anchor){closeMenus();return;}
  closeMenus();
  const m=h("div",{class:"menu glass"});
  items.forEach(it=>{if(it==="-")m.append(h("hr"));else if(it.node){m.append(it.node);}else{
    const row=h("div",{class:"mi"+(it.disabled?" dis":""),onclick:e=>{e.stopPropagation();if(it.disabled)return;if(it.sub){openSub(row,it.sub);return;}closeMenus();it.fn&&it.fn();}},h("span",{class:it.avatar!==undefined?"mi-acc":""},it.avatar!==undefined?(it.avatar?h("img",{class:"mi-av",src:it.avatar,referrerpolicy:"no-referrer",draggable:false}):h("i",{class:"mi-av"})):null,it.label),it.key?h("span",{class:"k"},it.key):(it.sub?h("span",{class:"k"},"›"):null));
    if(it.sub)row.addEventListener("pointerenter",()=>openSub(row,it.sub));else row.addEventListener("pointerenter",()=>$$(".menu.sub").forEach(x=>x.remove()));
    m.append(row);}});
  document.body.append(m);
  const r=anchor?anchor.getBoundingClientRect():{left:pos.x,bottom:pos.y};
  m.classList.add("ctx");
  if(opt.cls)m.classList.add(opt.cls);
  let top=r.bottom+(anchor?4:0);
  if(opt.above){top=r.top-m.offsetHeight-12;m.classList.add("tail");}
  else if(top+m.offsetHeight>innerHeight-8)top=Math.max(30,anchor?innerHeight-8-m.offsetHeight:pos.y-m.offsetHeight);
  top=Math.max(30,Math.min(top,innerHeight-m.offsetHeight-8));
  let left=Math.min(r.left,innerWidth-m.offsetWidth-8);
  if(opt.above){left=Math.max(8,Math.min(innerWidth-m.offsetWidth-8,r.left+r.width/2-m.offsetWidth/2));m.style.setProperty("--tail-x",(r.left+r.width/2-left)+"px");}
  m.style.left=Math.max(8,left)+"px";m.style.top=top+"px";
  anchor&&anchor.classList.add("open");openMenu={el:m,anchor};
};
/* frosted popover anchored under a menu bar item (Wi-Fi, sound, battery…) */
OS.popover=function(anchor,cls,content){
  if(openMenu&&openMenu.anchor===anchor){closeMenus();return null;}
  closeMenus();const m=h("div",{class:"pop glass "+cls},content);document.body.append(m);
  const r=anchor.getBoundingClientRect();m.style.top=(r.bottom+6)+"px";m.style.left=Math.max(8,Math.min(innerWidth-m.offsetWidth-8,r.right-m.offsetWidth+6))+"px";
  anchor.classList.add("open");openMenu={el:m,anchor};return m;
};
document.addEventListener("pointerdown",e=>{if(openMenu&&!e.target.closest(".menu,.mb-item,.pop"))closeMenus();if(!e.target.closest("#ctrl,#mb-cc,.pop,.menu,#cc-gallery,#cc-capture"))ccClose();},true);

function menusFor(w){
  const def=w&&w.def, name=def?def.name:"Finder";
  const fs=OS.isFull();
  const base={
    File:[{label:"New Window",fn:()=>w?WM.open(w.id,{fresh:true}):WM.open("finder"),key:"⌘N"},"-",{label:"Close Window",fn:()=>w&&WM.close(w),key:"⌘W",disabled:!w}],
    Edit:[{label:"Undo",fn:()=>document.execCommand("undo"),key:"⌘Z"},{label:"Redo",fn:()=>document.execCommand("redo"),key:"⇧⌘Z"},"-",{label:"Cut",fn:()=>document.execCommand("cut"),key:"⌘X"},{label:"Copy",fn:()=>document.execCommand("copy"),key:"⌘C"},{label:"Paste",fn:()=>{navigator.clipboard&&navigator.clipboard.readText&&navigator.clipboard.readText().then(t=>document.execCommand("insertText",false,t)).catch(()=>document.execCommand("paste"));},key:"⌘V"},{label:"Select All",fn:()=>document.execCommand("selectAll"),key:"⌘A"}],
    View:[{label:fs?"Exit Full Screen":"Enter Full Screen",fn:OS.toggleFullscreen,key:"⌃⌘F"},"-",{label:root.classList.contains("dark")?"Switch to Light Mode":"Switch to Dark Mode",fn:OS.toggleDark},{label:"Launchpad",fn:()=>OS.launchpad(true)}],
    Go:[["Home",HOME_P],["Desktop",HOME_P+"/Desktop"],["Documents",HOME_P+"/Documents"],["Downloads",HOME_P+"/Downloads"],["Pictures",HOME_P+"/Pictures"],["Applications","__apps"]].map(p=>({label:p[0],fn:()=>WM.open("finder",{path:p[1]})})),
    Window:[{label:"Minimize",fn:()=>w&&WM.minimize(w),key:"⌘M",disabled:!w},{label:"Zoom",fn:()=>w&&WM.zoom(w),disabled:!w},"-",...WM.list().map(x=>({label:x.def.name+(x.minimized?" (minimized)":""),fn:()=>{x.minimized?WM.restore(x):WM.focus(x);}}))],
    Help:[{label:"Search (Spotlight)",fn:()=>OS.spotlight(true),key:"⌘Space"},{label:"About "+name,fn:()=>OS.alert("About "+name,"Part of the macOS Web Desktop — plain HTML/CSS/JS, no Apple assets.")}]};
  if(def&&def.menus){const m=def.menus(w,base);if(m.__order){const o={};m.__order.forEach(k=>{o[k]=m[k]||base[k];});return o;}Object.assign(base,m);}
  return base;
}
OS.alert=function(t,b){OS.notify({title:t,body:b,icon:"settings",timeout:6500});};
const SVG=(p,s)=>'<svg width="'+(s||16)+'" height="'+(s||16)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
const G={
 wifi:'<path d="M2 9a14 14 0 0 1 20 0M5 12.5a9.5 9.5 0 0 1 14 0M8.3 16a5 5 0 0 1 7.4 0"/><circle cx="12" cy="19.5" r="1.1" fill="currentColor"/>',
 wifioff:'<path d="M2 9a14 14 0 0 1 20 0M5 12.5a9.5 9.5 0 0 1 14 0M8.3 16a5 5 0 0 1 7.4 0M3 3l18 18"/>',
 bluetooth:'<path d="M7 7l10 10-5 4V3l5 4L7 17"/>',
 airdrop:'<circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M7.600 7.600a6.200 6.200 0 0 0 0 8.800M16.400 7.600a6.200 6.200 0 0 1 0 8.800M4.800 4.800a10.200 10.200 0 0 0 0 14.400M19.200 4.800a10.200 10.200 0 0 1 0 14.400"/>',
 moon:'<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>',
 stage:'<rect x="3" y="5" width="18" height="14" rx="3"/><rect x="8" y="8.500" width="9" height="7" rx="1.500"/><path d="M5.800 9v6"/>',
 mirror:'<rect x="3" y="5" width="13" height="10" rx="2"/><rect x="9" y="9" width="12" height="10" rx="2" fill="rgba(255,255,255,.0)"/>',
 sunS:'<circle cx="12" cy="12" r="3.500"/>',
 sunL:'<circle cx="12" cy="12" r="4.200"/><path d="M12 2.500v2.300M12 19.200v2.300M2.500 12h2.300M19.200 12h2.300M5.300 5.300l1.600 1.600M17.100 17.100l1.600 1.600M5.300 18.700l1.600-1.600M17.100 6.900l1.600-1.600"/>',
 spkS:'<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/>',
 spkL:'<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4zM15.500 8.500a5 5 0 0 1 0 7M18.300 5.800a9 9 0 0 1 0 12.400"/>',
 airplay:'<path d="M6 17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-1"/><path d="M12 14l5 6H7z" fill="currentColor"/>',
 half:'<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor"/>',
 calc:'<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8.500 7.500h7M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01" stroke-width="2.200"/>',
 timer:'<circle cx="12" cy="13.500" r="7.500"/><path d="M12 13.500V9M9.500 3h5M12 3v3"/>',
 shot:'<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><rect x="7.500" y="8.500" width="9" height="7" rx="1.500"/><circle cx="12" cy="12" r="1.600"/>',
 prev:'<path d="M18 5v14L9 12zM6 5v14" fill="currentColor"/>',
 next:'<path d="M6 5v14l9-7zM18 5v14" fill="currentColor"/>',
 play:'<path d="M7 4.500v15l12.500-7.500z" fill="currentColor"/>',
 pause:'<path d="M7 4.500v15M17 4.500v15" stroke-width="4.200"/>',
 note:'<path d="M9 18V5l11-2v13" /><circle cx="6.500" cy="18" r="2.500" fill="currentColor"/><circle cx="17.500" cy="16" r="2.500" fill="currentColor"/>',
 lock:'<rect x="5" y="10.500" width="14" height="10" rx="2.500"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>'
};
OS.glyph=(n,s)=>SVG(G[n],s);
const gl=OS.glyph;
const mbOn=k=>settings.menubar[k]!==false;
const recent=()=>Store.get("recent",[]);
function appleItems(){
  const name=OS.userName();
  const acc=window.Account&&Account.user?[{label:Account.user.name,avatar:Account.user.picture||"",sub:[{label:Account.user.email||"Google Account",disabled:true},{label:"Google Account Settings…",fn:()=>WM.open("settings",{pane:"account"})},{label:"Sign Out of Google",fn:()=>Account.signOut()}]},"-"]:[];
  const rec=recent().filter(id=>WM.apps[id]).slice(0,8).map(id=>({label:WM.apps[id].name,fn:()=>WM.open(id)}));
  return [
    ...acc,
    {label:"About This Mac",fn:()=>WM.open("settings",{pane:"general/about"})},
    {label:"System Settings…",fn:()=>WM.open("settings")},
    {label:"App Store",fn:()=>WM.open("appstore")},
    "-",
    {label:"Recent Items",sub:rec.length?rec:[{label:"No recent items",disabled:true}]},
    {label:"Force Quit…",key:"⌥⌘⎋",fn:()=>{const ws=WM.list();OS.showMenu(null,ws.length?ws.map(x=>({label:"Quit "+x.def.name,fn:()=>WM.byApp(x.id).forEach(y=>WM.close(y))})):[{label:"No applications open",disabled:true}],{x:14,y:30});}},
    "-",
    {label:"Sleep",fn:OS.sleep},
    {label:"Restart…",fn:OS.restart},
    {label:"Shut Down…",fn:OS.shutdown},
    "-",
    {label:"Lock Screen",key:"^⌘Q",fn:()=>OS.lock()},
    {label:"Log Out "+name+"…",key:"⇧⌘Q",fn:OS.logout}];
}
function wxMini(){const s=Store.get("wx",null);if(!s)return null;const ic=wxDescribe(s.code,s.day)[1];return{t:s.temp==null?"--":Math.round(s.temp),svg:wxIcons[ic].replace(/width="\d+" height="\d+"/,'width="15" height="15"')};}
function tgl(get,set){const i=h("input",{type:"checkbox",checked:!!get(),onchange:e=>set(e.target.checked)});return h("label",{class:"tg"},i,h("i"));}
function popItem(label,fn){return h("div",{class:"pp-item",onclick:()=>{closeMenus();fn();}},label);}
function wifiPop(a){
  const t=tgl(()=>settings.wifi,v=>{settings.wifi=v;save();OS.emit("wifi");wifiPop(a);wifiPop(a);});
  return OS.popover(a,"wifi-pop",[h("div",{class:"pp-head"},h("b",null,"Wi-Fi"),t),
    settings.wifi?h("div",null,h("div",{class:"pp-sec"},"Known Network"),h("div",{class:"pp-net"},h("i",{class:"pp-wf",html:gl("wifi",15)}),h("span",null,settings.wifiName||"Home"),h("span",{class:"pp-lock",html:gl("lock",14)})),h("div",{class:"pp-row",onclick:()=>{closeMenus();WM.open("settings",{pane:"wifi"});}},h("span",null,"Other Networks"),h("span",null,"›"))):null,
    h("hr"),popItem("Network Settings…",()=>WM.open("settings",{pane:"network"})),popItem("Wi-Fi Settings…",()=>WM.open("settings",{pane:"wifi"}))]);
}
function soundPop(a){const r=h("input",{type:"range",min:0,max:100,value:settings.volume,oninput:e=>OS.setVolume(+e.target.value)});return OS.popover(a,"mini-pop",[h("div",{class:"pp-head"},h("b",null,"Sound")),h("div",{class:"pp-slide"},h("span",{html:gl("spkS",15)}),r,h("span",{html:gl("spkL",18)})),h("hr"),popItem("Sound Settings…",()=>WM.open("settings",{pane:"sound"}))]);}
function btPop(a){return OS.popover(a,"mini-pop",[h("div",{class:"pp-head"},h("b",null,"Bluetooth"),tgl(()=>settings.bluetooth!==false,v=>{settings.bluetooth=v;save();OS.emit("bluetooth");})),h("hr"),popItem("Bluetooth Settings…",()=>WM.open("settings",{pane:"bluetooth"}))]);}
function batPop(a){return OS.popover(a,"mini-pop",[h("div",{class:"pp-head"},h("b",null,"Battery")),h("div",{class:"pp-sec"},(batInfo.known?Math.round(batInfo.pct)+"%"+(batInfo.charging?" · Charging":""):"100% · Power source reported by your browser")),h("hr"),popItem("Battery Settings…",()=>WM.open("settings",{pane:"battery"}))]);}
function wxPop(a){const s=Store.get("wx",null);const d=s?wxDescribe(s.code,s.day)[0]:"Loading…";return OS.popover(a,"mini-pop",[h("div",{class:"pp-head"},h("b",null,s?s.name:"Weather")),h("div",{class:"pp-sec"},s?Math.round(s.temp)+"°F · "+d+" · H "+Math.round(s.hi)+"° L "+Math.round(s.lo)+"°":d)]);}
function npPop(a){const i=Media.info()||{title:"Not Playing",artist:""};return OS.popover(a,"mini-pop",[h("div",{class:"pp-head"},h("b",null,i.title)),h("div",{class:"pp-sec"},i.artist||""),h("div",{class:"pp-ctl"},h("button",{class:"btn",html:gl("prev",16),onclick:()=>Media.prev()}),h("button",{class:"btn",html:gl(Media.playing()?"pause":"play",16),onclick:()=>{Media.toggle();closeMenus();}}),h("button",{class:"btn",html:gl("next",16),onclick:()=>Media.next()}))]);}
let mbNp=false;
/* Narrow viewports: hide the least important menu bar status items (weather, sound, Bluetooth, battery) until the status area no longer runs into the app menus. */
function fitMenubar(){
  const mb=$("#menubar"),L=mb.querySelector(".mb-left"),R=mb.querySelector(".mb-right");if(!L||!R)return;
  const order=["mb-wx","mb-snd","mb-bt","mb-bat"];
  order.forEach(id=>{const e=document.getElementById(id);if(e)e.style.display="";});
  for(const id of order){
    if(R.getBoundingClientRect().left>=L.getBoundingClientRect().right+12&&R.getBoundingClientRect().right<=innerWidth-2)break;
    const e=document.getElementById(id);if(e)e.style.display="none";
  }
}
function renderMenubar(){
  const mb=$("#menubar");const w=WM.focused;const name=w?w.def.name:"Finder";
  clear(mb);
  const left=h("div",{class:"mb-left"});
  const logo=h("div",{class:"mb-item",id:"mb-apple",html:'<svg width="15" height="15" viewBox="0 0 16 16"><defs><linearGradient id="mbl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#bcd7ff"/></linearGradient></defs><rect x="1.5" y="1.5" width="13" height="13" rx="4" fill="none" stroke="url(#mbl)" stroke-width="1.6"/><circle cx="8" cy="8" r="2.6" fill="url(#mbl)"/></svg>',onclick:()=>OS.showMenu(logo,appleItems())});
  left.append(logo,h("div",{class:"mb-item app",onclick:e=>OS.showMenu(e.currentTarget,[{label:"About "+name,fn:()=>OS.alert("About "+name,"Version 1.0")},"-",{label:"Hide "+name,fn:()=>w&&WM.minimize(w),disabled:!w},{label:"Quit "+name,fn:()=>WM.byApp(w?w.id:"").forEach(x=>WM.close(x)),key:"⌘Q",disabled:!w}])},name));
  const menus=menusFor(w);
  Object.keys(menus).forEach(k=>{const it=h("div",{class:"mb-item",onclick:e=>OS.showMenu(it,menus[k]),onpointerenter:()=>{if(openMenu&&openMenu.anchor&&openMenu.anchor!==it&&openMenu.anchor.closest(".mb-left"))OS.showMenu(it,menusFor(WM.focused)[k]);}},k);left.append(it);});
  const right=h("div",{class:"mb-right"});
  const ext=(id,html,fn,title)=>{const e=h("div",{class:"mb-item",id,html,title,onclick:ev=>fn(ev.currentTarget)});right.append(e);return e;};
  mbNp=!!Media.info();
  if(mbOn("nowplaying")&&mbNp)ext("mb-np",gl("note",15),npPop,"Now Playing");
  if(mbOn("weather")){const m=wxMini();ext("mb-wx",m?m.svg+'<span>'+m.t+'°</span>':'<span>--°</span>',wxPop,"Weather");}
  if(mbOn("sound"))ext("mb-snd",gl("spkL",16),soundPop,"Sound");
  if(mbOn("bluetooth"))ext("mb-bt",gl("bluetooth",15),btPop,"Bluetooth");
  if(mbOn("battery"))right.append(h("div",{class:"mb-item",id:"mb-bat",onclick:ev=>batPop(ev.currentTarget)}));
  if(mbOn("wifi"))ext("mb-wifi",gl(settings.wifi?"wifi":"wifioff",16),wifiPop,"Wi-Fi");
  if(mbOn("spotlight"))ext("mb-sp",Icons.sym("search",15,1.8),()=>OS.spotlight(true),"Spotlight");
  if(window.CC)CC.menubarIds().forEach(id=>{const d=CC.def(id);ext("mb-x-"+id,CC.glyph(d.g,16),el=>CC.action(id,el),d.name);});
  if(mbOn("controlcenter"))ext("mb-cc",Icons.sym("sliders",16,1.6),()=>ccToggle(),"Control Center");
  if(mbOn("clock"))right.append(h("div",{class:"mb-item",id:"mb-clock"}));
  mb.append(left,right);tick();updateBattery();
  if($("#ctrl").classList.contains("on")&&$("#mb-cc"))$("#mb-cc").classList.add("open");
  fitMenubar();
}
OS.on("wifi",()=>renderMenubar());OS.on("bluetooth",()=>{});OS.on("weather",()=>renderMenubar());OS.on("profile",()=>{});
Media.on(()=>{if(!!Media.info()!==mbNp)renderMenubar();});
let batInfo={pct:100,charging:false,known:false};
function updateBattery(){const b=$("#mb-bat");if(!b)return;b.innerHTML=(batInfo.known?'<span>'+Math.round(batInfo.pct)+'%</span>':'<span>100%</span>')+Icons.battery(batInfo.pct,batInfo.charging);}
if(navigator.getBattery)navigator.getBattery().then(bt=>{const f=()=>{batInfo={pct:bt.level*100,charging:bt.charging,known:true};updateBattery();};f();bt.addEventListener("levelchange",f);bt.addEventListener("chargingchange",f);}).catch(()=>{});
function tick(){const c=$("#mb-clock");if(!c)return;const d=new Date(),L="en-US";c.textContent=d.toLocaleDateString(L,{weekday:"short"})+" "+d.toLocaleDateString(L,{month:"short"})+" "+d.getDate()+"  "+d.toLocaleTimeString(L,{hour:"numeric",minute:"2-digit"});}
setInterval(tick,5000);

/* ---------- Control Center (individually floating Liquid Glass tiles) ---------- */
function ccClose(){const c=$("#ctrl");if(!c)return;c.classList.remove("on","edit");if(window.CC)CC.closeGallery();document.documentElement.classList.remove("cc-open");const b=$("#mb-cc");if(b)b.classList.remove("open");}
function ccToggle(){const c=$("#ctrl");if(c.classList.contains("on")){ccClose();return;}closeMenus();c.classList.remove("edit");buildCtrl();c.classList.add("on");document.documentElement.classList.add("cc-open");const b=$("#mb-cc");if(b)b.classList.add("open");Glass.syncAll();}
OS.timer={end:0,total:0};
let html2cv=null;
async function screenshot(crop){
  const c=$("#ctrl"),nt=$("#notifs");c.style.visibility="hidden";nt.style.visibility="hidden";
  try{
    if(!window.html2canvas){await new Promise((res,rej)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js";s.onload=res;s.onerror=rej;document.head.append(s);});}
    let cv=await window.html2canvas(document.body,{backgroundColor:null,useCORS:true,logging:false,scale:1,ignoreElements:el=>el.tagName==="IFRAME"||el.id==="cc-capture"||el.id==="cc-gallery"});
    const d=new Date(),p=n=>String(n).padStart(2,"0");const name="Screenshot "+d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+" at "+p(d.getHours())+"."+p(d.getMinutes())+"."+p(d.getSeconds())+".png";
    if(crop){const o=document.createElement("canvas");o.width=Math.round(crop.w);o.height=Math.round(crop.h);o.getContext("2d").drawImage(cv,crop.x,crop.y,crop.w,crop.h,0,0,o.width,o.height);cv=o;}const blob=await new Promise(r=>cv.toBlob(r,"image/png"));const a=h("a",{href:URL.createObjectURL(blob),download:name});document.body.append(a);a.click();a.remove();
    c.style.visibility="";nt.style.visibility="";OS.notify({title:"Screenshot saved",body:name,icon:"photos",sound:false,timeout:3500});
  }catch(e){c.style.visibility="";nt.style.visibility="";OS.notify({title:"Screenshot failed",body:"Couldn't capture the desktop ("+(e&&e.message||"offline")+").",icon:"photos",sound:false});}
}
function timerPop(anchor){
  const left=h("div",{class:"tm-left"}),inp=h("input",{type:"number",min:1,max:180,value:5,class:"input",style:"width:70px;text-align:center"});
  const btn=h("button",{class:"btn primary"},"Start");
  const draw=()=>{const run=OS.timer.end>Date.now();btn.textContent=run?"Cancel":"Start";left.textContent=run?(()=>{const s=Math.ceil((OS.timer.end-Date.now())/1000);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");})():"Timer";inp.style.display=run?"none":"";};
  btn.addEventListener("click",()=>{if(OS.timer.end>Date.now()){OS.timer.end=0;clearTimeout(OS.timer.tid);}else{const m=Math.max(1,+inp.value||1);OS.timer.end=Date.now()+m*60000;clearTimeout(OS.timer.tid);OS.timer.tid=setTimeout(()=>{OS.timer.end=0;OS.beep([880,988,1175],.18);OS.notify({title:"Timer",body:"Time's up.",icon:"settings",force:true,sound:false,timeout:8000});},m*60000);}draw();});
  const pop=OS.popover(anchor,"timer-pop",[left,inp,btn]);if(!pop)return;draw();
  const iv=setInterval(()=>{if(!pop.isConnected){clearInterval(iv);return;}draw();},500);
}
function buildCtrl(){CC.build($("#ctrl"));}
OS.userName=()=>(window.Account&&Account.user&&Account.user.name)||settings.name||"User";
OS.accountName=()=>window.Account&&Account.user?Account.user.name:null;
OS.int={gl,save,settings,ccClose,timerPop,screenshot,closeMenus,renderMenubar,batInfo:()=>batInfo};

/* ---------- Dock ---------- */
const DOCK=["finder","launchpad","safari","messages","mail","maps","photos","facetime","phone","calendar","contacts","reminders","notes","tv","music","photobooth","appstore","settings"];
function iconName(id){return id;}
OS.dockList=function(){if(Store.get("dockVer",0)<2){Store.set("dockApps",null);Store.set("dockVer",2);}const saved=Store.get("dockApps",null);const base=Array.isArray(saved)?saved.filter(id=>WM.apps[id]):DOCK.slice();return base;};
OS.dockHas=id=>OS.dockList().includes(id);
OS.setDockHas=function(id,on){let l=OS.dockList().slice();if(on&&!l.includes(id))l.push(id);if(!on)l=l.filter(x=>x!==id);Store.set("dockApps",l);buildDock();};
function buildDock(){
  const d=$("#dock");clear(d);d.append(h("div",{class:"dock-sheen"}));
  const add=(id,label,opts)=>{opts=opts||{};
    const it=h("div",{class:"dock-item"+(opts.min?" min":""),"data-app":opts.min?opts.min.id:id,"data-min":opts.min?"1":null},
      h("div",{class:"tip glass"},label),h("div",{html:Icons.app(id==="trash"?"trash":(opts.min?opts.min.id:id)),style:"width:100%;height:100%"}),h("div",{class:"dot"}),h("div",{class:"badge"}));
    it.addEventListener("click",()=>opts.min?WM.restore(opts.min):dockClick(id,it));
    d.append(it);return it;};
  OS.dockList().forEach(id=>{const a=WM.apps[id];if(a)add(id,a.name);});
  const mins=WM.list().filter(w=>w.minimized);
  d.append(h("div",{class:"dock-sep"}));
  add("downloads","Downloads");
  mins.forEach(w=>add(w.id,w.def.name,{min:w}));
  const tr=add("trash","Trash");tr.dataset.app="trash";
  updateDock();OS.setDock();
}
function updateDock(){
  $$(".dock-item",$("#dock")).forEach(it=>{if(it.dataset.min)return;const id=it.dataset.app;const run=WM.byApp(id).length>0;it.classList.toggle("run",run);const n=OS.badges[id]||0;const b=$(".badge",it);if(b){b.textContent=n;b.classList.toggle("on",n>0);}});
}
function dockClick(id,it){
  if(id==="launchpad")return OS.launchpad(true);
  if(id==="downloads")return WM.open("finder",{path:HOME_P+"/Downloads"});
  if(id==="trash")return OS.notify({title:"Trash",body:"The Trash is empty.",icon:"trash",sound:false,timeout:2500});
  const ex=WM.byApp(id);
  if(!ex.length){it.classList.add("bounce");setTimeout(()=>it.classList.remove("bounce"),1100);}
  WM.open(id);
}
function setupMagnify(){
  const d=$("#dock");let raf=0,mx=null;
  const apply=()=>{raf=0;
    const items=$$(".dock-item",d),base=OS.dockPx;
    if(mx==null||!settings.magnify){items.forEach(i=>{i.style.transform="";i.classList.remove("mag");});return;}
    const sc=[],cx=[];let extra=0;
    items.forEach(i=>{const r=i.getBoundingClientRect(),w=i.offsetWidth;const c=r.left+r.width/2-parseFloat((i.style.transform.match(/translateX\(([-\d.]+)px/)||[0,0])[1]);cx.push(c);const dist=Math.abs(mx-c),R=(base+6)*3.4;const s=dist<R?1+.6*(Math.cos(dist/R*Math.PI)+1)/2:1;sc.push(s);extra+=(s-1)*w;});
    /* Keep the magnified icons inside the viewport: first reduce how far the row spreads sideways (icons overlap a little
       instead), and only if that is not enough scale the magnification itself down. */
    let kk=1;
    if(items.length){
      const dr=d.getBoundingClientRect(),cs=getComputedStyle(d);
      const pad=(parseFloat(cs.borderLeftWidth)||0)+(parseFloat(cs.paddingLeft)||0);
      const firstL=dr.left+pad, rowW=Math.max(0,dr.width-2*pad), lastR=firstL+rowW;
      const room=Math.max(0,2*Math.min(firstL-2,innerWidth-2-lastR));
      const ends=()=>((sc[0]-1)+(sc[sc.length-1]-1))*base/2;
      if(extra>room){
        const e0=ends();
        if(room>=e0&&extra>e0) kk=Math.max(0,(room-e0)/(extra-e0));
        else {const f=e0>0?room/e0:0;for(let q=0;q<sc.length;q++)sc[q]=1+(sc[q]-1)*Math.min(1,f);extra=sc.reduce((a,v)=>a+(v-1)*base,0);kk=0;}
      }
    }
    let acc=0;const txs=[];
    items.forEach((it,q)=>{const e=(sc[q]-1)*base;txs.push(kk*(acc+e/2-extra/2));acc+=e;});
    items.forEach((it,q)=>{it.classList.add("mag");it.style.setProperty("--s",sc[q].toFixed(3));it.style.transform="translateX("+txs[q].toFixed(1)+"px) scale("+sc[q].toFixed(3)+")";});
    /* Tooltip: CSS :hover can go stale when magnified icons move under a resting pointer, so mark the icon under the pointer explicitly. */
    let best=null,bd=1e9;items.forEach(i=>{const r=i.getBoundingClientRect();if(mx>=r.left-3&&mx<=r.right+3){const dd=Math.abs(mx-(r.left+r.width/2));if(dd<bd){bd=dd;best=i;}}});
    items.forEach(i=>i.classList.toggle("hov",i===best));
  };
  d.addEventListener("pointermove",e=>{mx=e.clientX;const sh=$(".dock-sheen",d);if(sh)sh.style.setProperty("--sx",(e.clientX-d.getBoundingClientRect().left)+"px");if(!raf)raf=requestAnimationFrame(apply);});
  d.addEventListener("pointerleave",()=>{mx=null;items=null;const sh=$(".dock-sheen",d);if(sh)sh.style.setProperty("--sx","50%");$$(".dock-item",d).forEach(i=>{i.classList.remove("mag","hov");i.style.transform="";});});
  let items;
}

/* ---------- Widgets ---------- */
const WX_DEFAULT={lat:32.5421,lon:-97.3208,name:"Burleson"};
const wxIcons={
  sun:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffd60a" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.6" fill="#ffd60a"/><path d="M12 2v2.6M12 19.4V22M2 12h2.6M19.4 12H22M4.9 4.9l1.9 1.9M17.2 17.2l1.9 1.9M4.9 19.1l1.9-1.9M17.2 6.8l1.9-1.9"/></svg>',
  moon:'<svg width="24" height="24" viewBox="0 0 24 24"><path d="M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5z" fill="#fff6c8"/></svg>',
  pcloud:'<svg width="26" height="24" viewBox="0 0 26 24"><circle cx="9" cy="9" r="4.6" fill="#ffd60a"/><path d="M8 21h11a4.5 4.5 0 0 0 .6-9 6 6 0 0 0-11.4 1.6A3.7 3.7 0 0 0 8 21z" fill="#fff"/></svg>',
  cloud:'<svg width="26" height="24" viewBox="0 0 26 24"><path d="M7 20h12a5 5 0 0 0 .6-9.96A6.5 6.5 0 0 0 7 12.2 4 4 0 0 0 7 20z" fill="#fff"/></svg>',
  rain:'<svg width="26" height="24" viewBox="0 0 26 24"><path d="M7 15h12a4.5 4.5 0 0 0 .6-8.96A6 6 0 0 0 7.4 8.2 3.4 3.4 0 0 0 7 15z" fill="#e6efff"/><path d="M8 18l-1 3M13 18l-1 3M18 18l-1 3" stroke="#9fd0ff" stroke-width="2" stroke-linecap="round"/></svg>',
  snow:'<svg width="26" height="24" viewBox="0 0 26 24"><path d="M7 15h12a4.5 4.5 0 0 0 .6-8.96A6 6 0 0 0 7.4 8.2 3.4 3.4 0 0 0 7 15z" fill="#e6efff"/><g fill="#fff"><circle cx="8" cy="19" r="1.5"/><circle cx="13" cy="21" r="1.5"/><circle cx="18" cy="19" r="1.5"/></g></svg>',
  storm:'<svg width="26" height="24" viewBox="0 0 26 24"><path d="M7 15h12a4.5 4.5 0 0 0 .6-8.96A6 6 0 0 0 7.4 8.2 3.4 3.4 0 0 0 7 15z" fill="#cfd8ea"/><path d="M13 15l-3 5h3l-1 4 4-6h-3z" fill="#ffd60a"/></svg>',
  fog:'<svg width="26" height="24" viewBox="0 0 26 24"><path d="M4 9h18M6 13h16M4 17h18" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>'};
function wxDescribe(c,day){
  if(c===0)return day?["Sunny","sun"]:["Clear","moon"];
  if(c<=2)return["Partly Cloudy","pcloud"];if(c===3)return["Cloudy","cloud"];if(c===45||c===48)return["Foggy","fog"];
  if((c>=51&&c<=67)||(c>=80&&c<=82))return["Rain","rain"];if((c>=71&&c<=77)||c===85||c===86)return["Snow","snow"];if(c>=95)return["Thunderstorms","storm"];return["Fair","sun"];
}
function buildWidgets(){
  const w=$("#widgets");
  const calBox=h("div",{class:"widget rim w-cal"});
  const wxBox=h("div",{class:"widget glass w-weather"}),wx=h("div",{class:"in",style:"position:relative;z-index:1"});wxBox.append(wx);
  const ph=h("div",{class:"widget rim w-photo",style:"background-image:url(assets/photos/pink-flowers.jpg)",title:"Photos",onclick:()=>WM.open("photos")});
  w.append(calBox,wxBox,ph);
  function calBuild(){
    const d=new Date(),y=d.getFullYear(),mo=d.getMonth(),first=new Date(y,mo,1).getDay(),dim=new Date(y,mo+1,0).getDate();
    let g="";"SMTWTFS".split("").forEach(c=>g+='<span class="dow">'+c+'</span>');
    for(let i=0;i<first;i++)g+="<span></span>";
    for(let i=1;i<=dim;i++)g+='<span class="'+(i===d.getDate()?"today":"")+'">'+i+'</span>';
    calBox.innerHTML='<div class="hd"><span class="month">'+d.toLocaleDateString("en-US",{month:"long"})+'</span><span class="yr">'+y+'</span></div><div class="cal-grid">'+g+'</div>';
  }
  function wxRender(s){
    const [cond,ic]=wxDescribe(s.code,s.day);
    wx.innerHTML='<div class="city">'+esc(s.name)+'</div><div class="temp">'+(s.temp==null?"--":Math.round(s.temp))+'°</div><div class="ico">'+wxIcons[ic]+'</div><div class="cond">'+cond+'</div><div class="hl">H:'+Math.round(s.hi)+'°  L:'+Math.round(s.lo)+'°</div>';
    wxBox.dataset.ready="1";OS.emit("weather");
  }
  async function wxLoad(loc){
    try{
      const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude="+loc.lat+"&longitude="+loc.lon+"&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&timezone=auto&forecast_days=1");
      const j=await r.json();
      const s={name:loc.name,temp:j.current.temperature_2m,code:j.current.weather_code,day:!!j.current.is_day,hi:j.daily.temperature_2m_max[0],lo:j.daily.temperature_2m_min[0]};
      Store.set("wx",s);wxRender(s);
    }catch(e){}
  }
  async function cityName(lat,lon){
    try{const r=await fetch("https://api.bigdatacloud.net/data/reverse-geocode-client?latitude="+lat+"&longitude="+lon+"&localityLanguage=en");const j=await r.json();return j.locality||j.city||j.principalSubdivision||"My Location";}catch(e){return "My Location";}
  }
  const cached=Store.get("wx",null);
  wxRender(cached||{name:WX_DEFAULT.name,temp:null,code:0,day:true,hi:0,lo:0});
  if(!cached)wx.innerHTML='<div class="city">'+WX_DEFAULT.name+'</div><div class="temp">--°</div><div class="ico">'+wxIcons.sun+'</div><div class="cond">Loading…</div><div class="hl">H:--°  L:--°</div>';
  wxLoad(WX_DEFAULT);                       /* default: Burleson, Texas */
  if(navigator.geolocation)navigator.geolocation.getCurrentPosition(async p=>{const lat=p.coords.latitude,lon=p.coords.longitude;wxLoad({lat,lon,name:await cityName(lat,lon)});},()=>{},{timeout:6000,maximumAge:3600000});
  calBuild();setInterval(calBuild,60000);setInterval(()=>wxLoad(Store.get("wxloc",WX_DEFAULT)),1800000);
}

/* ---------- Launchpad ---------- */
OS.launchpad=function(show){
  const lp=$("#launchpad");
  if(show===false||(show===undefined&&lp.classList.contains("on"))){lp.classList.remove("on");return;}
  lp.innerHTML="";
  const inp=h("input",{class:"input search",placeholder:"Search"});const grid=h("div",{class:"lp-grid"});lp.append(inp,grid);
  const list=Object.values(WM.apps).filter(a=>a.id!=="launchpad"&&!a.hidden);
  const fill=q=>{grid.innerHTML="";list.filter(a=>a.name.toLowerCase().includes(q.toLowerCase())).forEach(a=>grid.append(h("div",{class:"lp-item",onclick:e=>{e.stopPropagation();lp.classList.remove("on");WM.open(a.id);}},h("div",{html:Icons.app(a.id)}),a.name)));};
  fill("");inp.addEventListener("input",()=>fill(inp.value));
  lp.onclick=e=>{if(e.target===lp||e.target===grid)lp.classList.remove("on");};
  lp.classList.add("on");setTimeout(()=>inp.focus(),30);
};

/* ---------- Spotlight ---------- */
let spSel=0,spItems=[],spCat="All";
const SP_CATS=["All","Applications","Settings","Music","Files"];
OS.spotlight=function(show){
  const sp=$("#spotlight"),inp=$("#sp-input");
  if(show===false||(show===undefined&&sp.classList.contains("on"))){sp.classList.remove("on");return;}
  closeMenus();sp.classList.add("on");inp.value="";spCat="All";spChips();spRender();setTimeout(()=>inp.focus(),20);Glass.syncAll();
};
function spChips(){$$(".sp-chips .chip").forEach(c=>c.classList.toggle("on",c.textContent===spCat));}
function spRender(){
  const q=$("#sp-input").value.trim(),res=$("#sp-res");res.innerHTML="";spItems=[];
  $("#spotlight .box").classList.toggle("has-q",!!q);
  const lq=q.toLowerCase();
  if(/^[\d\s+\-*/().%^x×÷]+$/.test(q)&&/[+\-*/^x×÷%]/.test(q)){try{const v=Function('"use strict";return ('+q.replace(/[x×]/g,"*").replace(/÷/g,"/").replace(/\^/g,"**")+')')();if(isFinite(v))spItems.push({cat:"All",label:String(+v.toFixed(10)),sub:"Calculator",ic:Icons.app("calculator"),fn:()=>WM.open("calculator")});}catch(e){}}
  Object.values(WM.apps).forEach(a=>{if(a.hidden)return;if(!lq||a.name.toLowerCase().includes(lq))spItems.push({cat:"Applications",label:a.name,sub:"Application",ic:Icons.app(a.id),fn:()=>a.id==="launchpad"?OS.launchpad(true):WM.open(a.id)});});
  if(lq)(window.SettingsPages||[]).forEach(p=>{if(p.name.toLowerCase().includes(lq))spItems.push({cat:"Settings",label:p.name,sub:"System Settings",ic:p.html,fn:()=>WM.open("settings",{pane:p.id})});});
  if(lq&&window.MusicLib)MusicLib.search(lq).slice(0,6).forEach(t=>spItems.push({cat:"Music",label:t.title,sub:t.artist+" · Song",ic:t.art?'<img src="'+t.art+'" style="border-radius:7px">':Icons.app("music"),fn:()=>{WM.open("music");Player.playQueue([t],0);}}));
  if(lq&&window.FS)FS.search(lq).forEach(f=>spItems.push({cat:"Files",label:f.name,sub:f.path,ic:Icons.app(f.dir?"folder":"file"),fn:()=>WM.open("finder",{path:f.dir?f.path:f.parent})}));
  if(q&&window.Siri){const ask={cat:"All",label:'Ask Siri: "'+q+'"',sub:"Siri",ic:Icons.app("siri"),fn:()=>Siri.panelAsk(q)};if(isQuestion(q))spItems.unshift(ask);else spItems.push(ask);}
  if(q)spItems.push({cat:"All",label:'Search the web for "'+q+'"',sub:"Safari",ic:Icons.app("safari"),fn:()=>WM.open("safari",{go:q})});
  let list=spItems.filter(i=>spCat==="All"||i.cat===spCat||(spCat==="Settings"&&i.cat==="Settings"));
  if(!lq&&spCat==="Settings")list=(window.SettingsPages||[]).map(p=>({cat:"Settings",label:p.name,sub:"System Settings",ic:p.html,fn:()=>WM.open("settings",{pane:p.id})}));
  if(!lq&&spCat==="All")list=list.slice(0,6);
  spItems=list;spSel=0;
  if(!list.length){res.append(h("div",{class:"sp-none"},"No results"));return;}
  list.slice(0,9).forEach((it,i)=>res.append(h("div",{class:"it"+(i===0?" sel":""),onclick:()=>spRun(i),onpointermove:()=>{spSel=i;$$("#sp-res .it").forEach((r,k)=>r.classList.toggle("sel",k===i));}},h("div",{class:"ico",html:it.ic}),h("span",null,it.label),h("small",null,it.sub))));
}
const isQuestion=q=>/\?\s*$/.test(q)||(/^(who|what|whats|what's|when|where|why|how|can|could|is|are|do|does|will|should|tell|explain|write|give|translate|define|summari[sz]e)\b/i.test(q)&&q.split(/\s+/).length>=3);
function spRun(i){const it=spItems[i];if(!it)return;$("#spotlight").classList.remove("on");it.fn();}
function setupSpotlight(){
  const box=$("#spotlight .box");box.innerHTML="";
  const inp=h("input",{id:"sp-input",placeholder:"Search or Ask",autocomplete:"off",spellcheck:"false"});
  const micB=h("button",{class:"sp-mic",title:"Dictate",html:'<svg viewBox="0 0 16 16" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="5.500" y="1.500" width="5" height="8" rx="2.500"/><path d="M3 8a5 5 0 0 0 10 0M8 13v2"/></svg>',onclick:e=>{e.stopPropagation();if(window.Siri)Siri.listen((t,fin)=>{inp.value=t;spRender();if(fin&&t){OS.spotlight(false);Siri.panelAsk(t);}});}});
  const field=h("div",{class:"sp-field"},h("span",{html:Icons.sym("search",24,1.6)}),inp,micB);
  const chips=h("div",{class:"sp-chips"},SP_CATS.map(c=>h("button",{class:"chip"+(c==="All"?" on":""),onclick:()=>{spCat=c;spChips();spRender();inp.focus();}},c)));
  box.append(field,chips,h("div",{class:"res",id:"sp-res"}));
  inp.addEventListener("input",spRender);
  inp.addEventListener("keydown",e=>{
    const rows=$$("#sp-res .it");
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();spSel=(spSel+(e.key==="ArrowDown"?1:-1)+rows.length)%Math.max(rows.length,1);rows.forEach((r,i)=>r.classList.toggle("sel",i===spSel));}
    else if(e.key==="Enter"){const q=inp.value.trim();if(q&&window.Siri&&isQuestion(q)){OS.spotlight(false);Siri.panelAsk(q);}else spRun(spSel);}
    else if(e.key==="Escape"){OS.spotlight(false);}
  });
  $("#spotlight").addEventListener("pointerdown",e=>{if(e.target.id==="spotlight")OS.spotlight(false);});
}

/* ---------- keyboard ---------- */
addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&e.code==="Space"){e.preventDefault();OS.spotlight();}
  else if(e.ctrlKey&&e.metaKey&&e.key.toLowerCase()==="f"){e.preventDefault();OS.toggleFullscreen();}
  else if(e.ctrlKey&&e.metaKey&&e.key.toLowerCase()==="q"){e.preventDefault();OS.lock();}
  else if(e.key==="Escape"){if(OS.lpEsc&&OS.lpEsc())return;OS.launchpad(false);OS.spotlight(false);closeMenus();ccClose();}
},true);

/* ---------- init ---------- */
function init(){
  setInterval(()=>{if(settings.wallpaper==="mac27-auto"){const want=OS.autoIsNight();if(want!==root.classList.contains("wp-dark"))OS.setWallpaper("mac27-auto");}},60000);
  OS.applyIconStyle();OS.setWallpaper(settings.wallpaper);OS.setTheme(settings.theme);OS.setDock();OS.setBrightness(settings.brightness);OS.setAccent(settings.accent);OS.setAutohide(settings.autohide);if(window.Player)Player.setVolume(settings.volume);
  {const z=h('div',{id:'dock-zone'});document.body.append(z);z.addEventListener('pointerenter',()=>root.classList.add('dock-peek'));$('#dock-wrap').addEventListener('pointerleave',()=>root.classList.remove('dock-peek'));}
  Glass.init();
  buildWidgets();renderMenubar();buildDock();setupMagnify();setupSpotlight();
  WM.on("focus",()=>{renderMenubar();const f=WM.focused;if(f){let r=Store.get("recent",[]).filter(x=>x!==f.id);r.unshift(f.id);Store.set("recent",r.slice(0,10));}});
  WM.on("change",()=>{updateDock();if($$(".dock-item[data-min]").length!==WM.list().filter(w=>w.minimized).length)buildDock();});
  OS.on("fullscreen",()=>{renderMenubar();});
  OS.on("theme",()=>renderMenubar());OS.on("profile",()=>renderMenubar());
  matchMedia("(prefers-color-scheme: dark)").addEventListener&&matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{if(settings.theme==="auto")OS.setTheme("auto");});
  $("#desktop").addEventListener("contextmenu",e=>{if(window.Desktop&&Desktop.menu)return;if(e.target.id==="desktop"||e.target.id==="windows"){e.preventDefault();OS.showMenu(null,[{label:"New Finder Window",fn:()=>WM.open("finder")},{label:"Change Wallpaper…",fn:()=>WM.open("settings",{pane:"wallpaper"})},{label:OS.isFull()?"Exit Full Screen":"Enter Full Screen",fn:OS.toggleFullscreen}],{x:e.clientX,y:e.clientY});}});
  const q=new URLSearchParams(location.search);
  OS.on("booted",()=>{
    if(q.get("open"))q.get("open").split(",").forEach(a=>WM.open(a));
    else if(!q.has("clean")){
      const sf=WM.open("safari");   /* default: Safari on macosicons.com (through the proxy when the server is running) */
      if(sf){const W=Math.min(980,innerWidth-400),H=Math.min(640,innerHeight-26-90-24);Object.assign(sf.el.style,{left:Math.max(380,innerWidth-W-24)+"px",top:"44px",width:W+"px",height:H+"px"});Glass.syncAll();}
      setTimeout(()=>OS.notify({title:"Welcome to macOS Web",body:"Press Ctrl+Space for Spotlight. Use the slider (bottom right) to tune Liquid Glass.",icon:"finder",sound:false,timeout:5000}),500);
    }
    else setTimeout(()=>OS.notify({title:"Welcome to macOS Web",body:"Press Ctrl+Space for Spotlight. Use the slider (bottom right) to tune Liquid Glass.",icon:"finder",sound:false,timeout:7000}),500);
  });
  boot();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
