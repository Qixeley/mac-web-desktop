/* Desktop icons, desktop context menu, widget board + Edit Widgets gallery, dock icon context menu. */
(function(){
const S=(k,d)=>Store.get(k,d), W=(k,v)=>Store.set(k,v);
const desktop=document.getElementById("desktop");
const MB=26;
const TAGS=[["red","#ff453a"],["orange","#ff9f0a"],["yellow","#ffd60a"],["green","#30d158"],["blue","#0a84ff"],["purple","#bf5af2"],["gray","#8e8e93"]];
const appName=id=>(WM.apps[id]&&WM.apps[id].name)||id;
const kindOf=it=>it.kind==="folder"?"Folder":it.alias?"Alias":"Application";

/* ======================= desktop icons ======================= */
let icons=S("deskIcons",[]); if(!Array.isArray(icons))icons=[];
let sel=null, clip=null;
const layer=h("div",{id:"desk-icons"}); desktop.append(layer);
const CW=92, CH=98, TOP=MB+8;
function save(){W("deskIcons",icons);}
function gridSlots(){
  const dockTop=(()=>{const d=document.getElementById("dock");return d?d.getBoundingClientRect().top-6:innerHeight-80;})();
  const rows=Math.max(1,Math.floor((dockTop-TOP)/CH));
  const out=[];
  for(let c=0;c<40;c++)for(let r=0;r<rows;r++){const x=innerWidth-14-CW*(c+1);if(x<0)return out;out.push({x,y:TOP+r*CH});}
  return out;
}
function freeSlot(){
  for(const s of gridSlots()){ if(!icons.some(i=>Math.abs(i.x-s.x)<CW-8&&Math.abs(i.y-s.y)<CH-8)) return s; }
  return {x:innerWidth-14-CW,y:TOP};
}
function snap(x,y){
  const col=Math.round((innerWidth-14-CW-x)/CW), row=Math.round((y-TOP)/CH);
  return {x:innerWidth-14-CW-col*CW, y:TOP+row*CH};
}
function clampPos(p){return {x:Math.max(0,Math.min(innerWidth-CW,p.x)), y:Math.max(TOP-4,Math.min(innerHeight-90,p.y))};}
function render(){
  layer.innerHTML="";
  icons.forEach(it=>{
    const el=h("div",{class:"di"+(sel===it.id?" sel":"")+(it.kind==="folder"?" folder":""),"data-id":it.id,tabindex:"-1"});
    el.style.left=it.x+"px"; el.style.top=it.y+"px";
    const ic=h("div",{class:"di-ic"});
    if(it.kind==="folder") ic.innerHTML='<svg viewBox="0 0 64 64" width="64" height="64"><defs><linearGradient id="fg'+it.id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff"/><stop offset="1" stop-color="#3aa0f0"/></linearGradient></defs><path d="M4 14a6 6 0 0 1 6-6h14l6 6h24a6 6 0 0 1 6 6v4H4z" fill="#5fb8f7"/><rect x="4" y="18" width="56" height="38" rx="7" fill="url(#fg'+it.id+')"/></svg>';
    else ic.innerHTML=Icons.app(it.app);
    if(it.alias) ic.append(h("i",{class:"di-alias"},"↗"));
    const lb=h("div",{class:"di-lb"},it.tag?h("i",{class:"di-tag",style:"background:"+((TAGS.find(t=>t[0]===it.tag)||[])[1])}):null,h("span",null,it.name));
    el.append(ic,lb);
    wireIcon(el,it);
    layer.append(el);
  });
}
function select(id){sel=id;layer.querySelectorAll(".di").forEach(e=>e.classList.toggle("sel",e.dataset.id===id));}
function openItem(it){ if(it.kind==="folder"){OS.notify({title:it.name,body:(it.items||[]).length+" items",icon:"finder"});return;} WM.open(it.app); }
function wireIcon(el,it){
  el.addEventListener("pointerdown",e=>{
    if(e.button!==0)return;
    e.stopPropagation(); select(it.id);
    const sx=e.clientX, sy=e.clientY, ox=it.x, oy=it.y; let moved=false;
    const mv=ev=>{const dx=ev.clientX-sx, dy=ev.clientY-sy; if(!moved&&Math.hypot(dx,dy)<4)return; moved=true; el.classList.add("drag");
      const p=clampPos({x:ox+dx,y:oy+dy}); it.x=p.x; it.y=p.y; el.style.left=p.x+"px"; el.style.top=p.y+"px";};
    const up=()=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up);el.classList.remove("drag");
      if(moved){
        const s=snap(it.x,it.y); if(Math.abs(s.x-it.x)<14&&Math.abs(s.y-it.y)<14){const c=clampPos(s);it.x=c.x;it.y=c.y;}
        save(); render(); select(it.id);} };
    addEventListener("pointermove",mv); addEventListener("pointerup",up);
  });
  el.addEventListener("dblclick",e=>{e.stopPropagation();openItem(it);});
  el.addEventListener("contextmenu",e=>{e.preventDefault();e.stopPropagation();select(it.id);iconMenu(it,e.clientX,e.clientY);});
}
desktop.addEventListener("pointerdown",e=>{if(!e.target.closest(".di")&&!e.target.closest(".dw")){select(null);}});
function addIcon(app,opts){
  opts=opts||{};
  const it={id:"d"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),app,kind:opts.kind||"app",name:opts.name||appName(app),alias:!!opts.alias,tag:null};
  const s=freeSlot(); it.x=s.x; it.y=s.y; icons.push(it); save(); render(); return it;
}
function trash(it){
  const el=layer.querySelector('.di[data-id="'+it.id+'"]');
  const tr=document.querySelector('.dock-item[data-app="trash"]');
  const done=()=>{icons=icons.filter(i=>i!==it);if(sel===it.id)sel=null;save();render();};
  if(el&&tr){const a=el.getBoundingClientRect(), b=tr.getBoundingClientRect();
    el.style.transition="transform .45s cubic-bezier(.5,0,.8,.4), opacity .45s";el.style.transformOrigin="50% 50%";
    el.style.transform="translate("+(b.left+b.width/2-a.left-a.width/2)+"px,"+(b.top+b.height/2-a.top-a.height/2)+"px) scale(.1)";el.style.opacity="0";
    setTimeout(done,460);} else done();
}
function rename(it){
  const el=layer.querySelector('.di[data-id="'+it.id+'"] .di-lb span'); if(!el)return;
  el.contentEditable="true"; el.focus(); const r=document.createRange(); r.selectNodeContents(el); const s=getSelection(); s.removeAllRanges(); s.addRange(r);
  const fin=()=>{el.contentEditable="false";const v=el.textContent.trim();if(v)it.name=v;save();render();};
  el.addEventListener("blur",fin,{once:true});
  el.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Enter"){e.preventDefault();el.blur();}if(e.key==="Escape"){el.textContent=it.name;el.blur();}});
}
function getInfo(it){
  OS.notify({title:it.name+" Info",body:kindOf(it)+(it.kind!=="folder"?" · "+it.app:"")+(it.tag?" · tag: "+it.tag:""),icon:it.kind==="folder"?"finder":it.app,timeout:5000});
}
function tagRow(it){
  const row=h("div",{class:"mi-tags"},h("div",{class:"mi-tags-hd"},"Tags…"));
  const dots=h("div",{class:"mi-dots"});
  TAGS.forEach(([n,c])=>{const d=h("button",{class:"mi-dot"+(it.tag===n?" on":""),title:n,style:"--c:"+c,"data-tag":n,onclick:e=>{e.stopPropagation();it.tag=it.tag===n?null:n;save();render();select(it.id);closeM();}});dots.append(d);});
  row.append(dots); return {node:row};
}
function closeM(){document.body.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}));}
function iconMenu(it,x,y){
  const items=[
    {label:"Open",fn:()=>openItem(it)},
    {label:"Move to Trash",fn:()=>trash(it)},
    "-",
    {label:"Get Info",fn:()=>getInfo(it)},
    {label:"Rename",fn:()=>setTimeout(()=>rename(it),50)},
    {label:"Duplicate",fn:()=>{const c=addIcon(it.app,{kind:it.kind,name:it.name+" copy",alias:it.alias});c.tag=it.tag;save();render();}},
    {label:"Make Alias",fn:()=>addIcon(it.app,{name:it.name+" alias",alias:true})},
    {label:"Quick Look",fn:()=>openItem(it)},
    "-",
    {label:"Copy",fn:()=>{clip=Object.assign({},it);try{navigator.clipboard&&navigator.clipboard.writeText(it.name);}catch(e){}}},
    {label:"Share…",fn:()=>{if(navigator.share)navigator.share({title:it.name,text:it.name}).catch(()=>{});else OS.notify({title:"Share",body:"Sharing "+it.name,icon:it.app||"finder"});}},
    "-",
    tagRow(it),
  ];
  OS.showMenu(null,items,{x,y},{cls:"desk-menu"});
}
addEventListener("keydown",e=>{
  if(!sel)return; const t=e.target; if(t&&(t.isContentEditable||/input|textarea/i.test(t.tagName)))return;
  if(document.querySelector(".window.focused"))return;
  if(e.key==="Delete"||e.key==="Backspace"){const it=icons.find(i=>i.id===sel);if(it){e.preventDefault();trash(it);}}
  if(e.key==="Enter"){const it=icons.find(i=>i.id===sel);if(it)rename(it);}
});
addEventListener("resize",()=>{icons.forEach(i=>{const p=clampPos(i);i.x=p.x;i.y=p.y;});render();});

/* ======================= desktop context menu ======================= */
function cleanUp(){
  const slots=gridSlots();
  icons.forEach((it,i)=>{const s=slots[i]||slots[slots.length-1];it.x=s.x;it.y=s.y;});
  save();render();
}
function sortBy(mode){
  icons=icons.slice().sort((a,b)=>mode==="kind"?kindOf(a).localeCompare(kindOf(b))||a.name.localeCompare(b.name):mode==="tag"?(a.tag||"zz").localeCompare(b.tag||"zz")||a.name.localeCompare(b.name):a.name.localeCompare(b.name,undefined,{sensitivity:"base"}));
  cleanUp();
}
function newFolder(){const n=icons.filter(i=>i.kind==="folder").length+1;addIcon(null,{kind:"folder",name:n>1?"untitled folder "+n:"untitled folder"});}
function desktopMenu(x,y){
  const items=[
    {label:"New Folder",fn:newFolder},
    {label:"Paste Item",disabled:!clip,fn:()=>{if(clip){const c=addIcon(clip.app,{kind:clip.kind,name:clip.name,alias:clip.alias});c.tag=clip.tag;save();render();}}},
    {label:"Get Info",fn:()=>OS.notify({title:"Desktop Info",body:icons.length+" items on the desktop",icon:"finder"})},
    "-",
    {label:"Change Wallpaper…",fn:()=>WM.open("settings",{pane:"wallpaper"})},
    "-",
    {label:"Edit Widgets…",fn:()=>Widgets.edit(true)},
    "-",
    {label:"Use Stacks",fn:()=>sortBy("kind")},
    {label:"Sort By",sub:[{label:"Name",fn:()=>sortBy("name")},{label:"Kind",fn:()=>sortBy("kind")},{label:"Tags",fn:()=>sortBy("tag")}]},
    {label:"Clean Up",fn:cleanUp},
    {label:"Clean Up By",sub:[{label:"Name",fn:()=>sortBy("name")},{label:"Kind",fn:()=>sortBy("kind")}]},
    "-",
    {label:"Show View Options",fn:()=>OS.notify({title:"View Options",body:"Desktop icons: 64 px, grid snap on",icon:"finder"})},
    {label:"Import from iPhone",sub:[{label:"Take Photo",disabled:true},{label:"Scan Documents",disabled:true}]},
  ];
  OS.showMenu(null,items,{x,y},{cls:"desk-menu"});
}
desktop.addEventListener("contextmenu",e=>{
  if(e.target.closest(".di"))return;
  if(e.target.closest(".window,.dw,#widgets"))return;
  if(e.target.id==="desktop"||e.target.id==="windows"||e.target.id==="wallpaper"||e.target===layer||e.target.id==="desk-widgets"){e.preventDefault();desktopMenu(e.clientX,e.clientY);}
});

/* ======================= Launchpad: drag to desktop / context menu ======================= */
let lpDrag=null, lpOverLP=false;
document.addEventListener("dragstart",e=>{
  const it=e.target.closest&&e.target.closest("#launchpad .lp-item"); if(!it)return;
  const id=it.dataset.id; if(!id||id[0]==="@")return; lpDrag=id; lpOverLP=true;
  document.documentElement.classList.add("lp-dragging");
},true);
document.addEventListener("dragend",e=>{
  document.documentElement.classList.remove("lp-dragging");
  if(lpDrag&&!lpOverLP){const id=lpDrag;lpDrag=null;const x=e.clientX,y=e.clientY;
    if(x>0&&y>MB&&y<innerHeight-60){OS.launchpad(false);const it=addIcon(id);const c=clampPos(snap(x-CW/2,y-20));it.x=c.x;it.y=c.y;save();render();}}
  lpDrag=null;
},true);
document.addEventListener("dragover",e=>{if(lpDrag){lpOverLP=!!(e.target.closest&&e.target.closest("#launchpad .lp-item, #launchpad .lp-folder, #launchpad input, #launchpad .lp-fpanel, #apps-panel"));e.preventDefault();}},true);
document.addEventListener("drop",e=>{if(lpDrag)e.preventDefault();},true);
document.addEventListener("contextmenu",e=>{
  const it=e.target.closest&&e.target.closest("#launchpad .lp-item"); if(!it)return;
  const id=it.dataset.id; if(!id||id[0]==="@")return;
  e.preventDefault(); e.stopPropagation();
  OS.showMenu(null,[
    {label:"Open",fn:()=>{OS.launchpad(false);WM.open(id);}},
    {label:"Add to Desktop",fn:()=>{addIcon(id);OS.notify({title:appName(id),body:"Added to Desktop",icon:id,timeout:2500});}},
    "-",
    {label:OS.dockHas(id)?"Remove from Dock":"Keep in Dock",fn:()=>OS.setDockHas(id,!OS.dockHas(id))},
  ],{x:e.clientX,y:e.clientY},{cls:"desk-menu"});
},true);

/* ======================= dock icon context menu ======================= */
function placeAbove(d){const r=d.getBoundingClientRect();const m=document.querySelector(".menu.dock-menu");if(!m)return;
  m.style.left=Math.max(8,Math.min(innerWidth-m.offsetWidth-8,r.left+r.width/2-m.offsetWidth/2))+"px";
  m.style.top=Math.max(30,r.top-m.offsetHeight-12)+"px";
  m.style.setProperty("--tail-x",(r.left+r.width/2-parseFloat(m.style.left))+"px");m.classList.add("tail");}
document.addEventListener("contextmenu",e=>{
  const d=e.target.closest&&e.target.closest("#dock .dock-item"); if(!d)return;
  e.preventDefault(); e.stopPropagation();
  const id=d.dataset.app; if(d.dataset.min)return;
  if(id==="trash"||id==="downloads"){
    OS.showMenu(null,[{label:"Open",fn:()=>d.click()}],{x:0,y:0},{above:true,cls:"dock-menu"});
    placeAbove(d); return;
  }
  const inDock=OS.dockHas(id);
  const running=WM.byApp(id).length>0;
  const items=[
    {label:"New Window",fn:()=>WM.open(id,{fresh:true})},
    {label:"Options",sub:[
      {label:inDock?"Remove from Dock":"Keep in Dock",fn:()=>OS.setDockHas(id,!inDock)},
      {label:"Show in Launchpad",fn:()=>OS.launchpad(true)},
      {label:"Add to Desktop",fn:()=>addIcon(id)}]},
    {label:"Show All Windows",disabled:!running,fn:()=>WM.byApp(id).forEach(w=>w.minimized&&WM.restore(w))},
    "-",
    {label:"Hide",disabled:!running,fn:()=>WM.byApp(id).forEach(w=>WM.minimize(w))},
    {label:"Quit",disabled:!running,fn:()=>WM.byApp(id).forEach(w=>WM.close(w))},
  ];
  const r=d.getBoundingClientRect();
  OS.showMenu(null,items,{x:r.left,y:r.top},{above:true,cls:"dock-menu"});
  placeAbove(d);
});

/* ======================= widgets ======================= */
const Widgets=(()=>{
  const SIZE={s:[158,158],m:[330,158],l:[330,330]};
  const DEFS={
    calendar:{name:"Calendar",cat:"Calendar",sizes:["s","m","l"]},
    weather:{name:"Weather",cat:"Weather",sizes:["s","m","l"]},
    photo:{name:"Photos",cat:"Photos",sizes:["s","m","l"]},
    clock:{name:"Clock",cat:"Clock",sizes:["s","m"]},
    reminders:{name:"Reminders",cat:"Reminders",sizes:["s","m","l"]},
    notes:{name:"Notes",cat:"Notes",sizes:["s","m","l"]},
    battery:{name:"Batteries",cat:"Batteries",sizes:["s","m"]},
    music:{name:"Now Playing",cat:"Music",sizes:["s","m"]},
    stocks:{name:"Stocks",cat:"Stocks",sizes:["s","m","l"]},
    worldclock:{name:"World Clock",cat:"Clock",sizes:["s","m","l"]},
    uptime:{name:"Screen Time",cat:"Screen Time",sizes:["s","m"]},
    shortcuts:{name:"Shortcuts",cat:"Shortcuts",sizes:["s","m"]},
  };
  const DEF=[{id:"w1",type:"calendar",size:"s",x:18,y:42},{id:"w2",type:"weather",size:"s",x:190,y:42},{id:"w3",type:"photo",size:"m",x:18,y:214}];
  let list=S("widgetsLayout2",null); if(!Array.isArray(list))list=DEF.map(o=>Object.assign({},o));
  const old=document.getElementById("widgets"); if(old)old.style.display="none";
  const board=h("div",{id:"desk-widgets"}); desktop.append(board);
  const save=()=>W("widgetsLayout2",list);
  let editing=false, stocksOK=null;
  const pad=n=>String(n).padStart(2,"0");

  function monthGrid(){
    const d=new Date(),y=d.getFullYear(),mo=d.getMonth(),first=new Date(y,mo,1).getDay(),dim=new Date(y,mo+1,0).getDate();
    let g="";"SMTWTFS".split("").forEach(c=>g+='<span class="dow">'+c+'</span>');
    for(let i=0;i<first;i++)g+="<span></span>";
    for(let i=1;i<=dim;i++)g+='<span class="'+(i===d.getDate()?"today":"")+'">'+i+'</span>';
    return '<div class="hd"><span class="month">'+d.toLocaleDateString("en-US",{month:"long"})+'</span><span class="yr">'+y+'</span></div><div class="cal-grid">'+g+'</div>';
  }
  const RAYS=(()=>{let s="";for(let i=0;i<8;i++){const a=i*Math.PI/4;s+='<line x1="'+(16+10*Math.sin(a)).toFixed(1)+'" y1="'+(16-10*Math.cos(a)).toFixed(1)+'" x2="'+(16+13.5*Math.sin(a)).toFixed(1)+'" y2="'+(16-13.5*Math.cos(a)).toFixed(1)+'"/>';}return s;})();
  const CLOUD='<path d="M9.5 25a5.6 5.6 0 0 1-.7-11.15A7.3 7.3 0 0 1 22.9 12 6.5 6.5 0 0 1 23 25z" fill="#fff"/>';
  const wsvg=b=>'<svg viewBox="0 0 32 32" class="wxi">'+b+'</svg>';
  const WXI={
    sun:wsvg('<circle cx="16" cy="16" r="6.2" fill="#FFD60A"/><g stroke="#FFD60A" stroke-width="2.2" stroke-linecap="round">'+RAYS+'</g>'),
    moon:wsvg('<path d="M21.5 20.5A9 9 0 0 1 11.5 6.8a9 9 0 1 0 10 13.7z" fill="#F5F1C9"/>'),
    part:wsvg('<g transform="translate(-3 -4) scale(.75)"><circle cx="16" cy="16" r="6.2" fill="#FFD60A"/><g stroke="#FFD60A" stroke-width="2.2" stroke-linecap="round">'+RAYS+'</g></g><g transform="translate(3 3) scale(.9)">'+CLOUD+'</g>'),
    cloud:wsvg('<g transform="translate(0 -1)">'+CLOUD+'</g>'),
    rain:wsvg('<g transform="translate(0 -4)">'+CLOUD+'</g><g stroke="#8fd0ff" stroke-width="2" stroke-linecap="round"><line x1="11" y1="23" x2="9.5" y2="27"/><line x1="16.5" y1="23" x2="15" y2="27"/><line x1="22" y1="23" x2="20.5" y2="27"/></g>'),
    snow:wsvg('<g transform="translate(0 -4)">'+CLOUD+'</g><g fill="#fff"><circle cx="10" cy="25" r="1.6"/><circle cx="16" cy="27" r="1.6"/><circle cx="22" cy="25" r="1.6"/></g>'),
    storm:wsvg('<g transform="translate(0 -4)"><path d="M9.5 25a5.6 5.6 0 0 1-.7-11.15A7.3 7.3 0 0 1 22.9 12 6.5 6.5 0 0 1 23 25z" fill="#d7dbe2"/></g><path d="M17 19l-4.5 6h3.5l-1.5 5 6-7.5h-3.8z" fill="#FFD60A"/>'),
    fog:wsvg('<g stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"><line x1="6" y1="12" x2="26" y2="12"/><line x1="4" y1="17" x2="24" y2="17"/><line x1="8" y1="22" x2="28" y2="22"/></g>')
  };
  function wxDesc(c,day){c=c||0;
    if(c===0)return day?["Sunny",WXI.sun]:["Clear",WXI.moon];
    if(c<=2)return ["Partly Cloudy",WXI.part]; if(c===3)return ["Cloudy",WXI.cloud]; if(c===45||c===48)return ["Foggy",WXI.fog];
    if(c>=51&&c<=67)return ["Rain",WXI.rain]; if(c>=71&&c<=77)return ["Snow",WXI.snow]; if(c>=80&&c<=82)return ["Showers",WXI.rain]; if(c>=95)return ["Thunderstorm",WXI.storm]; return ["Cloudy",WXI.cloud];}
  function miniGrid(){
    const d=new Date(),y=d.getFullYear(),mo=d.getMonth(),first=new Date(y,mo,1).getDay(),dim=new Date(y,mo+1,0).getDate();
    let g="";"SMTWTFS".split("").forEach(c=>g+='<span class="dow">'+c+'</span>');
    for(let i=0;i<first;i++)g+="<span></span>";
    for(let i=1;i<=dim;i++)g+='<span class="'+(i===d.getDate()?"today":"")+'">'+i+'</span>';
    return '<div class="cs-g">'+g+'</div>';
  }
  function wxData(){return Store.get("wx",null);}
  let hourly=null, hourlyAt=0;
  async function loadHourly(){
    if(hourly&&Date.now()-hourlyAt<1800000)return hourly;
    try{
      const loc=Store.get("wxloc",null)||{lat:32.5421,lon:-97.3208};
      const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude="+loc.lat+"&longitude="+loc.lon+"&hourly=temperature_2m,weather_code,is_day&forecast_days=2&temperature_unit=fahrenheit&timezone=auto");
      const j=await r.json(); const H=j.hourly; const now=Date.now();
      const out=[];
      for(let i=0;i<H.time.length&&out.length<6;i++){ if(new Date(H.time[i]).getTime()>=now-3600000) out.push({t:new Date(H.time[i]),temp:H.temperature_2m[i],code:H.weather_code[i],day:!!H.is_day[i]}); }
      hourly=out; hourlyAt=Date.now(); return out;
    }catch(e){return null;}
  }
  async function stocksFetch(){
    try{
      const r=await fetch("/api/stocks/chart?symbol=AAPL&range=1d&interval=5m"); if(!r.ok)throw 0; const j=await r.json();
      const m=j.chart.result[0].meta; stocksOK=true;
      return {sym:m.symbol,price:m.regularMarketPrice,prev:m.chartPreviousClose||m.previousClose};
    }catch(e){ if(stocksOK===null)stocksOK=false; return null; }
  }
  let photoURL=null, photoTried=false;
  async function loadPhoto(){
    if(photoTried)return photoURL; photoTried=true;
    try{ const all=await DB.all("photos"); const p=all&&all.find(x=>x.blob||x.thumb);
      if(p){ const b=p.blob||p.thumb; photoURL=typeof b==="string"?b:URL.createObjectURL(b); } }catch(e){}
    return photoURL;
  }
  function usageToday(){
    const u=Store.get("usage",{})||{}; const d=new Date(); const k=d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
    const day=u[k]||{total:0,apps:{}}; return day;
  }
  function fmtHM(sec){sec=Math.round(sec||0);const h=Math.floor(sec/3600),m=Math.floor(sec/60)%60;return h?h+"h "+pad(m)+"m":m+"m";}
  function analogSVG(){
    const d=new Date(),hh=d.getHours()%12,mm=d.getMinutes(),ss=d.getSeconds();
    const P=(a,r)=>[(50+r*Math.sin(a)).toFixed(2),(50-r*Math.cos(a)).toFixed(2)];
    let nums="";
    for(let i=1;i<=12;i++){const [x,y]=P(i/12*2*Math.PI,38);nums+='<text x="'+x+'" y="'+(+y+3.2)+'" text-anchor="middle" font-size="9" font-weight="500" fill="#111" font-family="-apple-system,Helvetica,Arial">'+i+'</text>';}
    const [hx,hy]=P((hh+mm/60)/12*2*Math.PI,22),[mx,my]=P(mm/60*2*Math.PI,32),[sx,sy]=P(ss/60*2*Math.PI,38),[bx,by]=P(ss/60*2*Math.PI+Math.PI,9);
    return '<svg viewBox="0 0 100 100" class="dw-analog"><circle cx="50" cy="50" r="48" fill="#fff" stroke="#e3e3e6"/>'+nums+
      '<line x1="50" y1="50" x2="'+hx+'" y2="'+hy+'" stroke="#111" stroke-width="4" stroke-linecap="round"/><line x1="50" y1="50" x2="'+mx+'" y2="'+my+'" stroke="#111" stroke-width="3" stroke-linecap="round"/>'+
      '<line x1="'+bx+'" y1="'+by+'" x2="'+sx+'" y2="'+sy+'" stroke="#ff3b30" stroke-width="1.4" stroke-linecap="round"/><circle cx="50" cy="50" r="2.2" fill="#111"/><circle cx="50" cy="50" r="1" fill="#ff3b30"/></svg>';
  }
  function miniClock(z){
    const now=new Date();
    const parts=new Intl.DateTimeFormat("en-US",{hour:"numeric",minute:"numeric",second:"numeric",hour12:false,timeZone:z}).formatToParts(now);
    const g=t=>+(parts.find(p=>p.type===t)||{value:0}).value;
    const hh=g("hour")%12,mm=g("minute");
    const P=(a,r)=>[(50+r*Math.sin(a)).toFixed(2),(50-r*Math.cos(a)).toFixed(2)];
    let ticks="";for(let i=0;i<12;i++){const a=i/12*2*Math.PI;const [x1,y1]=P(a,44),[x2,y2]=P(a,i%3?40:37);ticks+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#bbb" stroke-width="'+(i%3?1:1.8)+'"/>';}
    const [hx,hy]=P((hh+mm/60)/12*2*Math.PI,22),[mx,my]=P(mm/60*2*Math.PI,32);
    return '<svg viewBox="0 0 100 100" class="dw-mini">'+'<circle cx="50" cy="50" r="48" fill="#fff"/>'+ticks+'<line x1="50" y1="50" x2="'+hx+'" y2="'+hy+'" stroke="#111" stroke-width="5" stroke-linecap="round"/><line x1="50" y1="50" x2="'+mx+'" y2="'+my+'" stroke="#111" stroke-width="3.5" stroke-linecap="round"/><circle cx="50" cy="50" r="2.5" fill="#ff9500"/></svg>';
  }
  function renderW(el,w){
    const sz=w.size, t=w.type;
    el.className=(el.className.includes("wg-pvw")?"wg-pvw ":"")+"dw glass"+" dw-"+t+" sz-"+sz+(t==="weather"?" w-weather":"")+(t==="calendar"&&sz!=="s"?" w-cal":"")+(t==="photo"?" w-photo":"");
    const [ww,hh]=SIZE[sz]; el.style.width=ww+"px"; el.style.height=hh+"px";
    let body=el.querySelector(".dw-in"); if(!body){body=h("div",{class:"dw-in"});el.append(body);}
    const today=new Date();
    if(t==="calendar"){
      el.classList.remove("glass");
      if(sz==="s"){
        body.innerHTML='<div class="cs"><div class="cs-mon">'+today.toLocaleDateString("en-US",{month:"long"}).toUpperCase()+'</div>'+miniGrid()+'</div>';
      }else{
        body.innerHTML='<div class="cal-m"><div class="cal-ml"><div class="cal-wd">'+today.toLocaleDateString("en-US",{weekday:"long"}).toUpperCase()+'</div><div class="cal-dn sm">'+today.toLocaleDateString("en-US",{month:"long",day:"numeric"})+'</div><div class="cal-ev">No Events</div></div><div class="cal-mr w-cal">'+monthGrid()+'</div></div>';
      }
    }
    else if(t==="weather"){
      const s=wxData()||{name:"Burleson",temp:null,code:0,day:true,hi:null,lo:null};el.classList.remove("glass");el.classList.toggle("night",s.day===false);
      const desc=wxDesc(s.code,s.day);
      if(sz==="s"){
        body.innerHTML='<div class="city">'+esc(s.name||"Burleson")+'</div><div class="temp">'+(s.temp==null?"--":Math.round(s.temp))+'°</div><div class="ico">'+desc[1]+'</div><div class="cond">'+desc[0]+'</div><div class="hl">'+(s.hi!=null?"H:"+Math.round(s.hi)+"°  L:"+Math.round(s.lo)+"°":"")+'</div>';
      }else{
        const hrs=(hourly||[]).map((x,i)=>'<div class="wf-h"><span>'+(i===0?"Now":x.t.toLocaleTimeString([], {hour:"numeric"}).replace(" ",""))+'</span><b>'+wxDesc(x.code,x.day)[1]+'</b><em>'+Math.round(x.temp)+'°</em></div>').join("");
        body.innerHTML='<div class="wf-top"><div><div class="city">'+esc(s.name||"Burleson")+'</div><div class="temp">'+(s.temp==null?"--":Math.round(s.temp))+'°</div></div><div class="wf-r"><div class="ico">'+desc[1]+'</div><div class="cond">'+desc[0]+'</div><div class="hl">'+(s.hi!=null?"H:"+Math.round(s.hi)+"°  L:"+Math.round(s.lo)+"°":"")+'</div></div></div><div class="wf-row">'+(hrs||'<span class="dw-sub" style="color:#fff">Loading hourly forecast…</span>')+'</div>';
        if(!hourly)loadHourly().then(o=>{if(o&&el.isConnected)renderW(el,w);});
      }
    }
    else if(t==="photo"){
      el.classList.remove("glass");
      el.style.backgroundImage='url('+(photoURL||"assets/photos/pink-flowers.jpg")+')'; body.innerHTML="";
      if(!photoTried)loadPhoto().then(u=>{if(u&&el.isConnected)el.style.backgroundImage='url('+u+')';});
    }
    else if(t==="clock"){
      if(sz==="m"||w.digital) body.innerHTML='<div class="dw-dig">'+today.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})+'</div><div class="dw-sub" style="text-align:center">'+today.toLocaleDateString([], {weekday:"long",month:"long",day:"numeric"})+'</div>';
      else body.innerHTML=analogSVG();
    }
    else if(t==="reminders"){
      const all=(Store.get("reminders",null)||[]); const rs=all.filter(r=>!r.d&&!r.done);
      body.innerHTML='<div class="rem-hd"><span>Reminders</span><b>'+rs.length+'</b></div>'+(rs.length?rs.slice(0,sz==="s"?4:sz==="m"?4:9).map(r=>'<div class="dw-li"><i></i>'+esc(r.t||r.title||r.text||"")+'</div>').join(""):'<div class="dw-sub">No Reminders</div>');
    }
    else if(t==="notes"){
      const ns=(Store.get("notes",null)||[]).filter(n=>(n.text||"").trim());
      body.innerHTML='<div class="notes-hd">Notes</div><div class="notes-bd">'+(ns.length?ns.slice(0,sz==="s"?3:sz==="m"?3:8).map(n=>'<div class="dw-li">'+esc((n.title||n.text||"New Note").split(String.fromCharCode(10))[0])+'</div>').join(""):'<div class="dw-sub">No Notes</div>')+'</div>';
      body.style.padding="0";
    }
    else if(t==="battery"){
      body.innerHTML='<div class="dw-hd">Batteries</div><div class="bat-rings"><div class="bat-ring" style="--p:0"><span>…</span></div></div>';
      if(navigator.getBattery)navigator.getBattery().then(b=>{const p=Math.round(b.level*100);
        body.innerHTML='<div class="dw-hd">Batteries</div><div class="bat-rings"><div class="bat-ring" style="--p:'+p+'"><span>'+p+'%</span></div>'+(sz!=="s"?'<div class="bat-meta"><b>This Device</b><span>'+(b.charging?"Charging":"On Battery")+'</span></div>':"")+'</div>'+(sz==="s"?'<div class="dw-sub" style="text-align:center">This Device</div>':"");}).catch(()=>{});
      else body.innerHTML='<div class="dw-hd">Batteries</div><div class="dw-sub">Battery status not available in this browser</div>';
    }
    else if(t==="music"){
      let info=null; try{info=window.Media&&Media.info&&Media.info();}catch(e){}
      body.innerHTML='<div class="dw-hd mus">Music</div><div class="dw-np">'+(info?esc(info.title||"Playing"):"Not Playing")+'</div><div class="dw-sub">'+(info?esc(info.artist||""):"")+'</div>';
    }
    else if(t==="stocks"){
      body.innerHTML='<div class="dw-hd stk">Stocks</div><div class="dw-sub">Loading…</div>';
      stocksFetch().then(q=>{if(!q){body.innerHTML='<div class="dw-hd stk">Stocks</div><div class="dw-sub">Unavailable</div>';return;}
        const ch=q.prev?q.price-q.prev:0, pc=q.prev?ch/q.prev*100:0;
        body.innerHTML='<div class="dw-hd stk">'+esc(q.sym)+'</div><div class="dw-big">'+q.price.toFixed(2)+'</div><div class="dw-chg '+(ch>=0?"up":"dn")+'">'+(ch>=0?"+":"")+pc.toFixed(2)+'%</div>';});
    }
    else if(t==="worldclock"){
      const zones=[["Burleson","America/Chicago"],["New York","America/New_York"],["London","Europe/London"],["Tokyo","Asia/Tokyo"]];
      const list2=sz==="s"?zones.slice(0,1):zones;
      el.classList.add("wc-dark");
      body.innerHTML='<div class="wc-row">'+list2.map(([n,z])=>'<div class="wc-c">'+miniClock(z)+'<span>'+n+'</span><small>'+new Date().toLocaleTimeString([], {hour:"numeric",minute:"2-digit",timeZone:z})+'</small></div>').join("")+'</div>';
    }
    else if(t==="uptime"){
      const day=usageToday(); const apps=Object.entries(day.apps||{}).sort((a,b)=>b[1]-a[1]).slice(0,sz==="s"?4:7);
      const total=day.total||apps.reduce((a,x)=>a+x[1],0)||Math.floor(performance.now()/1000);
      const mx=Math.max(1,...apps.map(a=>a[1]));
      body.innerHTML='<div class="dw-hd up">Screen Time</div><div class="dw-big">'+fmtHM(total)+'</div><div class="st-bars">'+(apps.length?apps.map(([id,s])=>'<div class="st-b" title="'+esc(appName(id))+'"><i style="height:'+Math.max(6,s/mx*100)+'%"></i><span>'+esc((appName(id)||id).slice(0,6))+'</span></div>').join(""):'<div class="dw-sub">No usage yet today</div>')+'</div>';
    }
    else if(t==="shortcuts"){
      const tiles=[["safari","Safari","#0a84ff"],["notes","New Note","#ffd60a"],["calendar","Calendar","#ff3b30"],["settings","Settings","#8e8e93"]];
      body.innerHTML='<div class="sc-grid">'+tiles.map(([id,n,c])=>'<button class="sc-t" data-app="'+id+'" style="--c:'+c+'"><span class="sc-ic">'+Icons.app(id)+'</span><small>'+n+'</small></button>').join("")+'</div>';
      body.querySelectorAll(".sc-t").forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();if(!editing)WM.open(b.dataset.app);}));
    }
  }
  function render(){
    board.innerHTML="";
    list.forEach(w=>{
      if(!DEFS[w.type])return;
      const el=h("div",{"data-id":w.id,"data-type":w.type});
      el.style.left=w.x+"px"; el.style.top=w.y+"px";
      renderW(el,w);
      if(editing){
        el.append(h("button",{class:"dw-rm",title:"Remove",onclick:e=>{e.stopPropagation();list=list.filter(x=>x!==w);save();render();}},"–"));
        if(DEFS[w.type].sizes.length>1)el.append(h("button",{class:"dw-size",title:"Change size",onclick:e=>{e.stopPropagation();const ss=DEFS[w.type].sizes;w.size=ss[(ss.indexOf(w.size)+1)%ss.length];save();render();}},w.size.toUpperCase()));
      }
      wireWidget(el,w);
      board.append(el);
    });
    Glass.syncAll&&setTimeout(()=>Glass.syncAll(),30);
  }
  function snapX(v){return 18+Math.round((v-18)/172)*172;}function snapY(v){return 42+Math.round((v-42)/172)*172;}
  function wireWidget(el,w){
    el.addEventListener("pointerdown",e=>{
      if(!editing||e.button!==0||e.target.closest("button"))return;
      e.preventDefault();e.stopPropagation();
      const sx=e.clientX,sy=e.clientY,ox=w.x,oy=w.y; el.classList.add("drag");
      const mv=ev=>{w.x=Math.max(0,Math.min(innerWidth-el.offsetWidth,snapX(ox+ev.clientX-sx)));w.y=Math.max(MB+4,Math.min(innerHeight-el.offsetHeight-70,snapY(oy+ev.clientY-sy)));el.style.left=w.x+"px";el.style.top=w.y+"px";Glass.sync&&Glass.sync(el);};
      const up=()=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up);el.classList.remove("drag");save();};
      addEventListener("pointermove",mv);addEventListener("pointerup",up);
    });
    el.addEventListener("dblclick",()=>{ if(editing)return; const map={calendar:"calendar",weather:"weather",photo:"photos",clock:"clock",reminders:"reminders",notes:"notes",music:"music",stocks:"stocks"}; const a=map[w.type]; if(a&&WM.apps[a])WM.open(a);});
    el.addEventListener("contextmenu",e=>{ if(!editing)return; e.preventDefault();e.stopPropagation();
      OS.showMenu(null,[{label:"Remove Widget",fn:()=>{list=list.filter(x=>x!==w);save();render();}},{label:"Small",fn:()=>{w.size="s";save();render();}},{label:"Medium",fn:()=>{w.size="m";save();render();}},{label:"Large",fn:()=>{w.size="l";save();render();}}],{x:e.clientX,y:e.clientY});});
  }
  function freeSpot(sz){
    const [ww,hh]=SIZE[sz];
    for(let y=42;y<innerHeight-hh-100;y+=172)for(let x=18;x<innerWidth-ww-10;x+=172){
      if(!list.some(o=>{const [ow,oh]=SIZE[o.size];return x<o.x+ow+6&&x+ww+6>o.x&&y<o.y+oh+6&&y+hh+6>o.y;}))return {x,y};
    }
    return {x:18,y:42};
  }
  function add(type,size,at){
    const p=at||freeSpot(size);
    const w={id:"w"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),type,size,x:Math.round(p.x),y:Math.round(p.y)};
    list.push(w);save();render();return w;
  }
  /* gallery */
  let gal=null, cat="All";
  const CATS=[["All","All Widgets",null],["Batteries","Batteries",null],["Calendar","Calendar","calendar"],["Clock","Clock","clock"],["Contacts","Contacts","contacts"],["Find My","Find My","findmy"],["Home","Home","home"],["Music","Music","music"],["Notes","Notes","notes"],["Photos","Photos","photos"],["Podcasts","Podcasts","podcasts"],["Reminders","Reminders","reminders"],["Screen Time","Screen Time","screentime"],["Shortcuts","Shortcuts",null],["Stocks","Stocks","stocks"],["Weather","Weather","weather"]];
  function buildGallery(){
    gal=h("div",{id:"wg-gallery",class:"glass"});
    const search=h("input",{class:"wg-search",placeholder:"Search Widgets",spellcheck:"false"});
    const side=h("div",{class:"wg-side"});
    const grid=h("div",{class:"wg-grid"});
    const done=h("button",{class:"wg-done",onclick:()=>edit(false)},"Done");
    function drawSide(){side.innerHTML="";
      CATS.forEach(([k,n,ic])=>{
        if(k==="Stocks"&&stocksOK===false)return;
        const row=h("div",{class:"wg-cat"+(k===cat?" on":"")});
        const ico=h("span",{class:"wg-cat-ic"});
        if(ic&&WM.apps[ic])ico.innerHTML=Icons.app(ic); else ico.innerHTML='<i class="wg-gen wg-gen-'+k.toLowerCase().replace(/\s/g,"")+'"></i>';
        row.append(ico,h("span",null,n));
        row.onclick=()=>{cat=k;drawSide();drawGrid();};
        side.append(row);});}
    function card(type,d,sz){
      const [ww,hh]=SIZE[sz]; const EH=hh; const k=Math.min(150/ww,100/EH);
      const c=h("div",{class:"wg-card","data-type":type,"data-size":sz,title:d.name+" ("+sz+")"});
      const pv=h("div",{class:"wg-prev"}); pv.style.width=(ww*k)+"px"; pv.style.height=(EH*k)+"px";
      const inner=h("div",{}); renderW(inner,{type,size:sz});
      inner.style.transform="scale("+k+")"; inner.style.transformOrigin="0 0"; inner.style.position="absolute"; inner.style.left="0"; inner.style.top="0";
      inner.classList.add("wg-pvw");
      pv.append(inner);
      c.append(pv,h("div",{class:"wg-name"},d.name),h("div",{class:"wg-sz"},{s:"Small",m:"Medium",l:"Large"}[sz]));
      c.addEventListener("click",()=>add(type,sz));
      c.draggable=true;
      c.addEventListener("dragstart",e=>{galDrag={type,size:sz};try{e.dataTransfer.setData("text/plain",type);}catch(x){}});
      c.addEventListener("dragend",e=>{if(galDrag&&e.clientY<gal.getBoundingClientRect().top){add(galDrag.type,galDrag.size,{x:Math.max(0,e.clientX-60),y:Math.max(MB+4,e.clientY-60)});}galDrag=null;});
      return c;
    }
    function drawGrid(){
      grid.innerHTML="";const q=search.value.trim().toLowerCase();
      const entries=Object.entries(DEFS).filter(([type,d])=>(cat==="All"||d.cat===cat)&&(!q||d.name.toLowerCase().includes(q)||d.cat.toLowerCase().includes(q))&&!(type==="stocks"&&stocksOK===false));
      if(!entries.length){grid.append(h("div",{class:"wg-empty"},"No Widgets"));return;}
      if(cat==="All"&&!q){
        const sug=h("div",{class:"wg-sec"},h("div",{class:"wg-sec-hd"},"Suggestions"));
        const row=h("div",{class:"wg-row"});
        [["weather","m"],["calendar","s"],["clock","s"],["reminders","m"],["battery","s"],["shortcuts","s"]].forEach(([t,s])=>{if(DEFS[t]&&!(t==="stocks"&&stocksOK===false))row.append(card(t,DEFS[t],s));});
        sug.append(row);grid.append(sug);
      }
      const byCat={};
      entries.forEach(e=>{(byCat[e[1].cat]=byCat[e[1].cat]||[]).push(e);});
      Object.entries(byCat).forEach(([c,es])=>{
        const sec=h("div",{class:"wg-sec"},h("div",{class:"wg-sec-hd"},c));
        const row=h("div",{class:"wg-row"});
        es.forEach(([type,d])=>d.sizes.forEach(sz=>row.append(card(type,d,sz))));
        sec.append(row);grid.append(sec);
      });
    }
    search.addEventListener("input",drawGrid);
    gal.append(h("div",{class:"wg-top"},h("div",{class:"wg-searchwrap"},search)),h("div",{class:"wg-body"},side,grid),
      h("div",{class:"wg-foot"},h("span",null,"Drag a widget to place it on the desktop or Notification Center, or click to add it."),done));
    document.body.append(gal); drawSide(); drawGrid();
    stocksFetch().then(()=>{if(gal){drawSide();drawGrid();}});
  }
  let galDrag=null;
  function edit(on){
    editing=!!on; document.documentElement.classList.toggle("wg-edit",editing);
    if(editing&&!gal)buildGallery();
    if(!editing&&gal){gal.remove();gal=null;}
    render();
  }
  setInterval(()=>{ if(document.hidden)return; board.querySelectorAll(".dw").forEach(el=>{const w=list.find(x=>x.id===el.dataset.id); if(w&&["clock","worldclock","uptime","calendar","weather"].includes(w.type))renderW(el,w);}); },1000);
  addEventListener("resize",()=>{list.forEach(w=>{const [ww]=SIZE[w.size];w.x=Math.max(0,Math.min(innerWidth-ww,w.x));});render();});
  render();
  return {edit,add,list:()=>list,render,isEditing:()=>editing,remove:id=>{list=list.filter(x=>x.id!==id);save();render();}};
})();

render();
window.Desktop={add:addIcon,icons:()=>icons,menu:desktopMenu,cleanUp,sortBy,render,Widgets};
})();
