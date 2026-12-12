/* Window manager + shared helpers */
(function(){
const $=(s,r)=> (r||document).querySelector(s), $$=(s,r)=>Array.from((r||document).querySelectorAll(s));
const Store={get(k,d){try{const v=localStorage.getItem("mw."+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem("mw."+k,JSON.stringify(v));}catch(e){}}};
function h(tag,attrs,...kids){const e=document.createElement(tag);if(attrs)for(const k in attrs){const v=attrs[k];if(k==="class")e.className=v;else if(k==="html")e.innerHTML=v;else if(k.startsWith("on"))e.addEventListener(k.slice(2),v);else if(v!==false&&v!=null)e.setAttribute(k,v===true?"":v);}
  for(const c of kids.flat())if(c!=null&&c!==false)e.append(c.nodeType?c:document.createTextNode(c));return e;}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

const apps={}, wins=new Map(); let zTop=10, focused=null, cascade=0;
const listeners={focus:[],change:[]};
function emit(ev,a){listeners[ev].forEach(f=>f(a));}
const layer=()=>$("#windows");
const MB=26;
function dockH(){const d=$("#dock");return d?d.offsetHeight+16:90;}

function register(def){apps[def.id]=def;}
function open(id,opts){
  const def=apps[id]; if(!def)return null;
  let w=wins.get(id);
  if(w&&!def.multi){ if(w.minimized)restore(w); focus(w); if(w.onopen)w.onopen(opts||{}); return w; }
  w=create(def,opts||{}); return w;
}
/* Keep a freshly opened window inside the viewport, between the menu bar and the dock. */
function fitInView(el){
  const vw=innerWidth,vh=innerHeight,top0=MB+4,bot=vh-dockH()-4;
  let W=el.offsetWidth,H=el.offsetHeight;
  if(W>vw-16){W=vw-16;el.style.width=W+"px";}
  if(H>bot-top0){H=Math.max(120,bot-top0);el.style.height=H+"px";}
  let L=el.offsetLeft,T=el.offsetTop;
  L=Math.min(Math.max(8,L),Math.max(8,vw-8-W));
  T=Math.min(Math.max(top0,T),Math.max(top0,bot-H));
  el.style.left=Math.round(L)+"px";el.style.top=Math.round(T)+"px";
}
function create(def,opts){
  const vw=innerWidth, vh=innerHeight;
  const W=Math.min(def.w||720,vw-24), H=Math.min(def.h||480,vh-MB-dockH()-10);
  const n=(cascade++%6);
  const left=Math.max(8,Math.round((vw-W)/2+(n-2)*26)), top=Math.max(MB+6,Math.round((vh-H)/2-24+(n-2)*22));
  const el=h("div",{class:"window "+(def.frameless?"frameless":"glass"),"data-app":def.id,style:"left:"+left+"px;top:"+top+"px;width:"+W+"px;height:"+H+"px;z-index:"+(++zTop)});
  const lights=h("div",{class:"lights"},h("i",{class:"c",title:"Close"}),h("i",{class:"m",title:"Minimize"}),h("i",{class:"z",title:"Zoom"}));
  const title=h("div",{class:"title"},def.name);
  const tools=h("div",{class:"tb-tools"});
  const tb=h("div",{class:"titlebar"+(def.leftTitle?" left-title":"")},lights,def.toolbar?h("div",{class:"tb-custom",style:"flex:1;min-width:0;display:flex;align-items:center;gap:8px"}):title,tools);
  const body=h("div",{class:"win-body"+(def.bare?" bare":"")});
  el.append(tb,body);
  ["n","s","e","w","ne","nw","se","sw"].forEach(d=>el.append(h("div",{class:"rz "+d,"data-d":d})));
  if(opts.at){el.style.left=Math.round(opts.at.left)+"px";el.style.top=Math.max(MB,Math.round(opts.at.top))+"px";}
  if(opts.size){el.style.width=opts.size.w+"px";el.style.height=opts.size.h+"px";}
  layer().append(el);
  fitInView(el);
  const w={id:def.id,def,el,body,tb,title,tools,custom:$(".tb-custom",tb),minimized:false,maxed:false,prev:null,onclose:null,onfocus:null};
  wins.set(def.id+((def.multi||opts.spawn)?Math.random():""),w); w.key=[...wins.keys()].pop();
  wireWindow(w); def.mount(w,opts); focus(w); emit("change"); Glass.sync(el);
  return w;
}
function wireWindow(w){
  const {el,tb}=w;
  el.addEventListener("pointerdown",()=>focus(w),true);
  $(".lights .c",el).addEventListener("click",e=>{e.stopPropagation();close(w);});
  $(".lights .m",el).addEventListener("click",e=>{e.stopPropagation();minimize(w);});
  $(".lights .z",el).addEventListener("click",e=>{e.stopPropagation();zoom(w);});
  tb.addEventListener("dblclick",e=>{if(e.target.closest("button,input,.lights,.seg,select"))return;zoom(w);});
  /* ---- drag: title bar, any empty toolbar area, Safari's tab-bar gaps. Edge tiling with a glass preview. ---- */
  const NODRAG="button,input,select,.lights,textarea,a,.sf-tab,.seg,[data-nodrag],.sf-pill .ib";
  function startDrag(e,src){
    if(e.button!==0||(e.pointerType==="mouse"&&e.buttons&&e.buttons!==1))return;
    if(e.target.closest(NODRAG))return;
    const sx=e.clientX,sy=e.clientY;let ox=el.offsetLeft,oy=el.offsetTop,moved=false,mode=null,raf=0;
    try{src.setPointerCapture(e.pointerId);}catch(_){}
    const mv=ev=>{
      if(!moved){if(Math.hypot(ev.clientX-sx,ev.clientY-sy)<3)return;moved=true;document.body.classList.add("dragging");
        if(w.maxed){ // dragging a zoomed / tiled window restores its previous size, keeping the grab point proportional
          const p=w.prev||{w:Math.min(720,innerWidth-40),h:Math.min(480,innerHeight-120)},cw=el.offsetWidth,fx=(sx-ox)/cw;
          el.classList.remove("max");w.maxed=false;w.tiled=null;
          el.style.width=p.w+"px";el.style.height=p.h+"px";ox=Math.round(sx-fx*p.w);oy=el.offsetTop;w.onresize&&w.onresize();
        }
        w.dragRestore={ox:ox,oy:oy};
      }
      const dx=ev.clientX-sx,dy=ev.clientY-sy,W=el.offsetWidth;
      const nx=Math.min(innerWidth-80,Math.max(80-W,ox+dx)),ny=Math.min(innerHeight-40,Math.max(MB,oy+dy));
      el.style.left=nx+"px";el.style.top=ny+"px";
      const m=ev.clientY<=MB?"full":ev.clientX<=EDGE?"l":ev.clientX>=innerWidth-EDGE?"r":null;
      if(m!==mode){mode=m;showTile(w,m);}
      if(!raf)raf=requestAnimationFrame(()=>{raf=0;Glass.sync(el);});
    };
    const up=()=>{src.removeEventListener("pointermove",mv);src.removeEventListener("pointerup",up);src.removeEventListener("pointercancel",up);
      document.body.classList.remove("dragging");
      if(moved&&mode){const pr={l:el.offsetLeft,t:el.offsetTop,w:el.offsetWidth,h:el.offsetHeight};hideTile();tile(w,mode,pr);}else hideTile();
      Glass.sync(el);};
    src.addEventListener("pointermove",mv);src.addEventListener("pointerup",up);src.addEventListener("pointercancel",up);
  }
  tb.addEventListener("pointerdown",e=>startDrag(e,tb));
  el.addEventListener("pointerdown",e=>{if(e.target.matches(".sf-tabs,[data-wdrag]"))startDrag(e,e.target);});
  $$(".rz",el).forEach(r=>r.addEventListener("pointerdown",e=>{
    e.preventDefault();e.stopPropagation();focus(w);
    const d=r.dataset.d,sx=e.clientX,sy=e.clientY,L=el.offsetLeft,T=el.offsetTop,Wd=el.offsetWidth,Hd=el.offsetHeight;let raf=0;
    const minW=parseInt(getComputedStyle(el).minWidth)||260,minH=parseInt(getComputedStyle(el).minHeight)||160;
    document.body.classList.add("dragging");r.setPointerCapture(e.pointerId);el.classList.remove("max");w.maxed=false;
    const mv=ev=>{const dx=ev.clientX-sx,dy=ev.clientY-sy;let l=L,t=T,wd=Wd,ht=Hd;
      if(d.includes("e"))wd=Math.max(minW,Wd+dx);
      if(d.includes("s"))ht=Math.max(minH,Hd+dy);
      if(d.includes("w")){wd=Math.max(minW,Wd-dx);l=L+(Wd-wd);}
      if(d.includes("n")){ht=Math.max(minH,Hd-dy);t=Math.max(MB,T+(Hd-ht));ht=Hd-(t-T);}
      if(w.def.aspect){const A=typeof w.def.aspect==="function"?w.def.aspect():w.def.aspect,CT=w.def.chromeTop||0;if(d==="n"||d==="s"){wd=Math.max(minW,(ht-CT)*A);ht=wd/A+CT;}else{ht=Math.max(minH,wd/A+CT);}if(d.includes("w"))l=L+(Wd-wd);if(d.includes("n"))t=Math.max(MB,T+(Hd-ht));}
      el.style.left=l+"px";el.style.top=t+"px";el.style.width=wd+"px";el.style.height=ht+"px";
      if(!raf)raf=requestAnimationFrame(()=>{raf=0;Glass.sync(el);w.onresize&&w.onresize();});};
    const up=()=>{r.removeEventListener("pointermove",mv);r.removeEventListener("pointerup",up);r.removeEventListener("pointercancel",up);document.body.classList.remove("dragging");Glass.sync(el);};
    r.addEventListener("pointermove",mv);r.addEventListener("pointerup",up);r.addEventListener("pointercancel",up);
  }));
}
const EDGE=10;let tp=null;
function area(){const t=MB+6,b=innerHeight-dockH()-6;return {t:t,b:b,h:b-t};}
function tileRect(m,w){const a=area(),vw=innerWidth,hw=Math.floor((vw-18)/2);
  const r=m==="l"?{l:6,t:a.t,w:hw,h:a.h}:m==="r"?{l:12+hw,t:a.t,w:hw,h:a.h}:{l:8,t:a.t,w:vw-16,h:a.h};
  if(w&&w.def.aspect){const A=typeof w.def.aspect==="function"?w.def.aspect():w.def.aspect,CT=w.def.chromeTop||0,hh=Math.min(r.h-CT,r.w/A),ww=hh*A;return {l:Math.round(r.l+(r.w-ww)/2),t:Math.round(r.t+(r.h-(hh+CT))/2),w:Math.round(ww),h:Math.round(hh+CT)};}
  return r;}
function showTile(w,m){
  if(!m){if(tp){tp.style.opacity="0";}return;}
  if(!tp){tp=h("div",{id:"tile-preview",class:"glass"});document.body.append(tp);const r=tileRect(m,w);
    tp.style.cssText="left:"+(innerWidth/2)+"px;top:"+r.t+"px;width:0;height:"+r.h+"px;opacity:0";void tp.offsetWidth;}
  const r=tileRect(m,w);tp.style.zIndex=Math.max(1,(+w.el.style.zIndex||zTop)-1);
  tp.style.left=r.l+"px";tp.style.top=r.t+"px";tp.style.width=r.w+"px";tp.style.height=r.h+"px";tp.style.opacity="1";tp.dataset.mode=m;
  if(window.Glass){Glass.sync(tp);setTimeout(()=>Glass.sync(tp),120);setTimeout(()=>Glass.sync(tp),260);}
}
function hideTile(){if(tp)tp.style.opacity="0";}
function tile(w,m,prev){
  const el=w.el,r=tileRect(m,w);
  w.prev=prev||(w.maxed?w.prev:{l:el.offsetLeft,t:el.offsetTop,w:el.offsetWidth,h:el.offsetHeight});
  el.classList.add("max");el.style.left=r.l+"px";el.style.top=r.t+"px";el.style.width=r.w+"px";el.style.height=r.h+"px";w.maxed=true;w.tiled=m;
  const f=()=>{Glass.sync(el);w.onresize&&w.onresize();};[60,130,250].forEach(ms=>setTimeout(f,ms));
}
function focus(w){
  if(!w||w.el.classList.contains("hidden"))return;
  wins.forEach(o=>o.el.classList.toggle("inactive",o!==w));
  w.el.style.zIndex=++zTop; focused=w; w.onfocus&&w.onfocus(); emit("focus",w);
}
function close(w){
  if(w.onclose&&w.onclose()===false)return;
  w.el.style.transition="transform .16s,opacity .16s";w.el.style.transform="scale(.92)";w.el.style.opacity="0";
  setTimeout(()=>{w.el.remove();wins.delete(w.key);if(focused===w){focused=null;const top=[...wins.values()].filter(x=>!x.minimized).sort((a,b)=>(+b.el.style.zIndex)-(+a.el.style.zIndex))[0];if(top)focus(top);else emit("focus",null);}emit("change");},160);
}
function minimize(w){
  if(w.minimized)return;
  const di=document.querySelector('.dock-item[data-app="'+w.id+'"]');
  const r=w.el.getBoundingClientRect(), t=di?di.getBoundingClientRect():{left:innerWidth/2,top:innerHeight,width:40,height:40};
  const dx=t.left+t.width/2-(r.left+r.width/2), dy=t.top+t.height/2-(r.top+r.height/2);
  w.el.classList.add("minimizing");
  w.el.style.transform="translate("+dx+"px,"+dy+"px) scale(.08)";w.el.style.opacity="0";w.minimized=true;
  setTimeout(()=>{w.el.classList.add("hidden");w.el.classList.remove("minimizing");emit("change");},380);
  const next=[...wins.values()].filter(x=>!x.minimized).sort((a,b)=>(+b.el.style.zIndex)-(+a.el.style.zIndex))[0];
  if(next)focus(next);else{focused=null;emit("focus",null);}
}
function restore(w){
  if(!w.minimized)return;
  w.el.classList.remove("hidden");w.el.classList.add("minimizing");
  void w.el.offsetWidth; w.el.style.transform="";w.el.style.opacity="";w.minimized=false;
  setTimeout(()=>{w.el.classList.remove("minimizing");Glass.sync(w.el);emit("change");},390);
  focus(w);
}
function zoom(w){
  const el=w.el;
  if(w.maxed){const p=w.prev;el.classList.add("max");el.style.left=p.l+"px";el.style.top=p.t+"px";el.style.width=p.w+"px";el.style.height=p.h+"px";w.maxed=false;w.tiled=null;setTimeout(()=>{el.classList.remove("max");Glass.sync(el);w.onresize&&w.onresize();},240);return;}
  tile(w,"full");
}
function setTitle(w,t){const te=$(".title",w.tb);if(te)te.textContent=t;w.def.title=t;}
function spawn(id,opts){const def=apps[id];if(!def)return null;return create(def,Object.assign({},opts||{},{spawn:true}));}
const api={spawn,tile:(w,m)=>tile(w,m),apps,wins,register,open,focus,close,minimize,restore,zoom,setTitle,on:(ev,f)=>listeners[ev].push(f),get focused(){return focused;},
  list:()=>[...wins.values()],byApp:id=>[...wins.values()].filter(w=>w.id===id)};
window.clear=el=>{Array.from(el.childNodes).forEach(n=>{if(!(n.classList&&(n.classList.contains("glass-bg")||n.classList.contains("glass-tint"))))n.remove();});};
window.WM=api;window.$=$;window.$$=$$;window.h=h;window.Store=Store;window.esc=esc;
addEventListener("resize",()=>{wins.forEach(w=>{if(w.maxed&&w.tiled){const r=tileRect(w.tiled,w);w.el.style.left=r.l+"px";w.el.style.top=r.t+"px";w.el.style.width=r.w+"px";w.el.style.height=r.h+"px";}});Glass.syncAll();
  requestAnimationFrame(()=>{wins.forEach(w=>{const el=w.el;if(w.maxed||w.minimized||el.classList.contains("max"))return;fitInView(el);});});});
})();
