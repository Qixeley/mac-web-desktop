/* Safari: tabs + address bar + viewport in Liquid Glass containers.
   - Proxy mode (Scramjet): the viewport is {server}/proxy-frame.html, which runs Scramjet's controller + service worker.
   - Direct mode (static hosting, e.g. raw.githack.com): plain iframe, with a note that many sites block embedding. */
(function(){
const P={DEFAULT_SERVER:"https://mac-web-desktop.onrender.com",state:{ok:false,base:null,checked:false,checking:false,detail:"Not checked"}};
function cleanBase(s){s=String(s||"").trim();if(!s)return"";if(!/^https?:\/\//i.test(s))s=(/^(localhost|127\.|192\.168\.|10\.)/.test(s)?"http://":"https://")+s;return s.replace(/\/+$/,"");}
async function probe(base){
  const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),base?20000:3500);
  try{const r=await fetch(base+"/api/health",{cache:"no-store",signal:ctl.signal,mode:"cors"});if(!r.ok)return false;const j=await r.json();return !!(j&&j.proxy==="scramjet");}catch(e){return false;}finally{clearTimeout(to);}
}
P.check=async function(){
  if(P.state.checking)return P.state;
  P.state.checking=true;
  // Static copies (e.g. raw.githack.com) use the hosted Render backend by default; a proxy server set in Settings overrides it.
  const cfg=cleanBase(OS.settings.proxyServer)||P.DEFAULT_SERVER;
  let res={ok:false,base:null,detail:"No proxy server found"};
  if(/^https?:$/.test(location.protocol)&&await probe("")){res={ok:true,base:"",detail:"Using this server ("+location.origin+")"};}
  else if(cfg){
    if(location.protocol==="https:"&&/^http:\/\//.test(cfg)&&!/^http:\/\/(localhost|127\.0\.0\.1)/.test(cfg))res={ok:false,base:null,detail:"This page is HTTPS, so the browser blocks an http:// proxy server ("+cfg+"). Use https:// or http://localhost."};
    else if(await probe(cfg))res={ok:true,base:cfg,detail:"Connected to "+cfg};
    else res={ok:false,base:null,detail:"Could not reach "+cfg+" (is it running? try the /api/health URL)"};
  }
  Object.assign(P.state,res,{checked:true,checking:false});
  P.emit&&P.emit();return P.state;
};
const subs=[];P.onChange=f=>subs.push(f);P.emit=()=>subs.forEach(f=>f());
window.SafariProxy=P;

const DEFAULT_URL="https://macosicons.com/";
const FAVS=[["macOS Icons","https://macosicons.com/","M","#ff7a59"],["Spotify Web","https://open.spotify.com/","S","#1db954"],["Wikipedia","https://www.wikipedia.org/","W","#6b6f7a"],["Example","https://example.com/","E","#0a84ff"],["DuckDuckGo","https://duckduckgo.com/","D","#ff6a1a"],["Hacker News","https://news.ycombinator.com/","Y","#ff6600"],["MDN","https://developer.mozilla.org/","M","#2d2d33"],["OpenStreetMap","https://www.openstreetmap.org/","O","#2fa84f"]];
function normalize(input,proxied){
  const s=String(input||"").trim();if(!s)return"";
  if(/^[a-z][a-z0-9+.-]*:\/\//i.test(s))return s;
  if(/^(localhost|(\d{1,3}\.){3}\d{1,3})(:\d+)?(\/|$)/i.test(s))return "http://"+s;
  if(/^[^\s]+\.[a-z]{2,}([:/?#].*)?$/i.test(s))return "https://"+s;
  return proxied?"https://duckduckgo.com/?q="+encodeURIComponent(s):"https://en.wikipedia.org/w/index.php?search="+encodeURIComponent(s);
}

const STAR='<path d="M8 1.8l1.9 4 4.3.5-3.2 3 .9 4.3L8 11.4 4.1 13.6 5 9.3 1.8 6.3l4.3-.5z"/>';
function ic(d,s){return '<svg viewBox="0 0 16 16" width="'+(s||16)+'" height="'+(s||16)+'" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';}
WM.register({id:"safari",name:"Safari",w:1020,h:660,toolbar:true,bare:true,mount(w,opts){
  let tabs=[],active=null;window.__sfTid=window.__sfTid||0;
  const back=h("button",{class:"ib",html:Icons.sym("back",16,1.8),title:"Back",onclick:()=>nav("back")}),fwd=h("button",{class:"ib",html:Icons.sym("fwd",16,1.8),title:"Forward",onclick:()=>nav("fwd")});
  const sbBtn=h("button",{class:"ib sf-sb",title:"Show Sidebar",html:Icons.sym("sidebar",17,1.5)+ic('<path d="M4 6l4 4 4-4"/>',9),onclick:()=>{side.classList.toggle("on");}});
  const navPill=h("div",{class:"sf-pill sf-navp"},back,fwd);
  const url=h("input",{class:"sf-url",placeholder:"Search or enter website name",spellcheck:"false",autocomplete:"off",style:"background:transparent"});
  const fav=h("span",{class:"sf-favi"},"");
  const status=h("button",{class:"ib",title:"Proxy status",html:'<span class="sf-dot"></span>',onclick:()=>{pop.classList.toggle("on");buildPop();}});
  const reload=h("button",{class:"ib",html:Icons.sym("reload",14,1.7),title:"Reload",onclick:()=>nav("reload")});
  const menuBtn=h("button",{class:"ib sf-menu-btn",title:"Page Menu",html:ic('<path d="M3 4.5h10M3 8h10M3 11.5h10"/>',15),onclick:e=>{e.stopPropagation();openMenu("page");}});
  const urlPill=h("div",{class:"sf-pill glass sf-addr"},fav,url,status,reload,menuBtn);
  const shareBtn=h("button",{class:"ib sf-ext",html:Icons.sym("share",16,1.6),title:"Share / Open in a real browser tab",onclick:()=>openReal()});
  const newTab=h("button",{class:"ib",html:Icons.sym("plus",17,1.8),title:"New Tab",onclick:()=>addTab()});
  const ovBtn=h("button",{class:"ib",html:ic('<rect x="2.5" y="4.5" width="9" height="9" rx="2"/><path d="M5 2.5h7a1.5 1.5 0 0 1 1.5 1.5v7"/>',16),title:"Show Tab Overview",onclick:e=>{e.stopPropagation();openMenu("tabs");}});
  const tabbar=h("div",{class:"sf-tabs"});
  const rightPill=h("div",{class:"sf-rbtns"},shareBtn,newTab,ovBtn);
  w.custom.style.gap="8px";w.custom.append(sbBtn,navPill,tabbar,urlPill,rightPill);
  w.custom.style.color="var(--fg)";
  const view=h("div",{class:"sf-view"});
  const note=h("div",{class:"sf-note glass"});
  const gnote=h("div",{class:"sf-note sf-gnote glass",style:"display:none;bottom:auto;top:12px"});
  const side=h("div",{class:"sf-side"},h("b",{style:"font-size:12px;opacity:.6"},"Favorites"),FAVS.map(f=>h("div",{class:"sf-mi",onclick:()=>go(T(),f[1])},f[0])));
  const frame=h("div",{class:"sf-frame glass"},side,view,note,gnote);
  const pop=h("div",{class:"sf-pop glass"});
  const menu=h("div",{class:"sf-menu glass"});
  w.body.append(frame,pop,menu);
  let zoom=100;
  function applyZoom(){tabs.forEach(t=>{if(t.iframe)t.iframe.style.zoom=String(zoom/100);});}
  function openMenu(kind){
    if(menu.classList.contains("on")&&menu.dataset.kind===kind){menu.classList.remove("on");return;}
    menu.dataset.kind=kind;menu.innerHTML="";
    const done=f=>()=>{menu.classList.remove("on");f();};
    const item=(label,f)=>h("div",{class:"sf-mi",onclick:done(f)},label);
    if(kind==="tabs"){
      tabs.forEach(t=>menu.append(item(t.title||"Start Page",()=>{active=t.id;renderTabs();showTab();})));
      menu.append(h("div",{class:"sf-sep"}),item("New Tab",()=>addTab()));
    }else{
      const zl=h("span",null,"Zoom "+zoom+"%");
      const zb=(t,d)=>h("button",{class:"sf-zb",onclick:e=>{e.stopPropagation();zoom=Math.max(50,Math.min(200,zoom+d));zl.textContent="Zoom "+zoom+"%";applyZoom();}},t);
      menu.append(
        item("Hide Distracting Items…",()=>OS.notify({title:"Hide Distracting Items",body:"No distracting items found on this page.",icon:"safari",sound:false})),
        item("Describe Extension…",()=>describeDialog()),
        item("Notify Me…",()=>notifyDialog()),
        h("div",{class:"sf-sep"}),
        h("div",{class:"sf-mi"},zl,h("span",{class:"sf-zc"},zb("−",-10),zb("+",10))),
        item("Find on Page…",()=>{const t=T(),q=prompt("Find on Page");if(!q)return;let ok=false;try{ok=t.iframe.contentWindow.find(q);}catch(e){}if(!ok)OS.notify({title:"Find on Page",body:"Nothing found, or this page can't be searched.",icon:"safari",sound:false});}),
        item("Website Settings…",()=>{const t=T();OS.notify({title:"Website Settings",body:t&&t.url?hostOf(t.url):"No website open",icon:"safari",sound:false});})
      );
    }
    menu.classList.add("on");
  }
  const outside=e=>{if(!w.el.isConnected){document.removeEventListener("pointerdown",outside);return;}if(!e.target.closest(".sf-menu,.sf-menu-btn,.sf-ov"))menu.classList.remove("on");};
  document.addEventListener("pointerdown",outside);
  function dialog(icon,title,text,body,onDone,doneLabel){
    const ov=h("div",{class:"sf-ov",onpointerdown:e=>{if(e.target===ov)ov.remove();}});
    const dlg=h("div",{class:"sf-dlg"},h("div",{class:"sf-dic",html:icon}),h("h3",null,title),text?h("p",null,text):null,body,
      h("div",{class:"sf-dbtn"},h("button",{class:"sf-b",onclick:()=>ov.remove()},"Cancel"),h("button",{class:"sf-b sf-blue",onclick:()=>{onDone();ov.remove();}},doneLabel||"Done")));
    ov.append(dlg);w.body.append(ov);const i=dlg.querySelector("input");if(i)setTimeout(()=>i.focus(),30);return ov;
  }
  function notifyDialog(){
    const t=T(),inp=h("input",{class:"sf-fld",placeholder:"What should Safari look for?",spellcheck:"false"});
    dialog(ic('<path d="M8 2.2a3.7 3.7 0 0 0-3.7 3.7c0 3-1.3 4-1.3 4h10s-1.3-1-1.3-4A3.7 3.7 0 0 0 8 2.2z"/><path d="M6.6 12.4a1.5 1.5 0 0 0 2.8 0"/>',44),"Notify Me","Safari can let you know when a website updates content you're interested in.",
      h("div",{class:"sf-form"},inp,h("div",{class:"sf-row"},h("span",null,"Check daily at 10:00 AM"))),
      ()=>{try{const k="mw.safari.notify";const l=JSON.parse(localStorage.getItem(k)||"[]");l.push({url:t&&t.url||"",host:t&&t.url?hostOf(t.url):"",look:inp.value.trim(),time:"10:00",created:Date.now()});localStorage.setItem(k,JSON.stringify(l));}catch(e){}});
  }
  function describeDialog(){
    let sel="Boost Productivity";const cats=["Boost Productivity","Improve Focus","Get Creative","Develop & Design"];
    const rows=cats.map(c=>h("div",{class:"sf-cat"+(c===sel?" on":""),onclick:()=>{sel=c;rows.forEach(r=>r.classList.toggle("on",r.dataset.c===c));}},c));rows.forEach((r,i)=>r.dataset.c=cats[i]);
    const inp=h("input",{class:"sf-fld",placeholder:"Describe the extension you're looking for",spellcheck:"false"});
    dialog(ic('<path d="M6 2.5h4v2.2a1.3 1.3 0 1 1 0 2.6V9.5H6.6a1.3 1.3 0 1 0-2.6 0H2.5v-4H4.7"/><path d="M2.5 9.5v4h7"/>',44),"Describe Extension","Pick a category and tell Safari what you want an extension to do.",h("div",{class:"sf-form"},h("div",{class:"sf-cats"},rows),inp),()=>{});
  }
  function setFav(t){const hst=t&&t.url?hostOf(t.url):"";fav.textContent=hst?hst[0].toUpperCase():"";fav.style.background=hst?(FAVS.find(f=>hostOf(f[1])===hst)||[0,0,0,"hsl("+([...hst].reduce((a,c)=>a+c.charCodeAt(0),0)%360)+",60%,55%)"])[3]:"rgba(0,0,0,.15)";fav.style.display=hst?"grid":"none";}
  w.body.style.flexDirection="column";w.body.style.position="relative";

  const T=()=>tabs.find(t=>t.id===active);
  function proxied(){return P.state.ok;}
  function addTab(goto){
    const t={id:"t"+(++window.__sfTid),url:"",title:"Start Page",history:[],hi:-1,iframe:null,mode:null};
    tabs.push(t);active=t.id;renderTabs();showTab();if(goto)go(t,goto);else{url.value="";setTimeout(()=>url.focus(),30);}
    return t;
  }
  function closeTab(id){
    const i=tabs.findIndex(t=>t.id===id);if(i<0)return;const t=tabs[i];t.iframe&&t.iframe.remove();tabs.splice(i,1);
    if(!tabs.length){addTab();return;}
    if(active===id)active=(tabs[i]||tabs[i-1]).id;renderTabs();showTab();
  }
  function renderTabs(){
    tabbar.innerHTML="";
    tabs.forEach(t=>tabbar.append(h("div",{class:"sf-tab"+(t.id===active?" on":""),"data-id":t.id,onpointerdown:e=>tabDown(e,t.id)},h("span",{class:"st",html:ic(STAR,11)}),h("span",{class:"t"},t.title||"Start Page"),h("span",{class:"x",onclick:e=>{e.stopPropagation();closeTab(t.id);}},"✕"))));
  }

  /* ---- tab adoption between windows (tear-off / move) ---- */
  function adoptTab(t,index){
    t.iframe&&t.iframe.remove();t.iframe=null;t.ready=false;t.adopted=true;
    if(index==null||index>tabs.length||index<0)index=tabs.length;
    tabs.splice(index,0,t);active=t.id;renderTabs();
    if(t.url)load(t,t.url);else showTab();
  }
  function detachTab(id){
    const i=tabs.findIndex(x=>x.id===id);if(i<0)return null;const t=tabs[i];
    t.iframe&&t.iframe.remove();t.iframe=null;t.ready=false;tabs.splice(i,1);
    if(tabs.length){if(active===id)active=(tabs[i]||tabs[i-1]).id;renderTabs();showTab();}
    return t;
  }
  const reg=window.__sfWins||(window.__sfWins=new Set());
  const me={w,tabbar,adopt:adoptTab,detach:detachTab,count:()=>tabs.length,tabs:()=>tabs,addTab};reg.add(me);w.sf=me;
  tabbar.addEventListener("dblclick",e=>{if(e.target===tabbar)addTab();}); // double-click empty tab-bar space = new tab
  /* ---- drag tabs: reorder with sliding neighbours, tear off into a new window, drop onto another Safari window ---- */
  function tabDown(e,id){
    if(e.button!==0||e.target.closest(".x"))return;
    if(active!==id){active=id;renderTabs();showTab();}
    const el=tabbar.querySelector('[data-id="'+id+'"]');if(!el)return;
    const sx=e.clientX,sy=e.clientY;let z0=null,on=false,els,rects,idx,slot,newIdx,ghost=null,hover=null,mode="reorder",gap=6;
    try{el.setPointerCapture(e.pointerId);}catch(x){}
    const clearShift=list=>list.forEach(o=>{o.style.transform="";});
    function start(){
      on=true;els=[...tabbar.children];rects=els.map(o=>o.getBoundingClientRect());idx=els.indexOf(el);newIdx=idx;
      gap=els.length>1?Math.max(0,rects[1].left-rects[0].right):6;slot=rects[idx].width+gap;
      els.forEach(o=>{o.style.transition=o===el?"none":"transform .2s cubic-bezier(.2,.8,.2,1)";});
      el.classList.add("dragging");tabbar.classList.add("sf-dragging");document.body.classList.add("dragging");
    }
    function setHover(sf,ins){
      if(hover&&hover.sf!==sf){clearShift([...hover.sf.tabbar.children]);hover.sf.tabbar.classList.remove("sf-drop");hover=null;}
      if(!sf)return;
      const kids=[...sf.tabbar.children];sf.tabbar.classList.add("sf-drop");
      const w0=kids.length?kids[0].getBoundingClientRect().width:rects[idx].width;
      kids.forEach((k,i)=>{k.style.transition="transform .2s cubic-bezier(.2,.8,.2,1)";k.style.transform=i>=ins?"translateX("+(w0+gap)+"px)":"";});
      hover={sf,ins};
    }
    function hitOther(x,y){
      for(const sf of reg){if(sf===me)continue;const r=sf.tabbar.getBoundingClientRect();
        if(x>=r.left-20&&x<=r.right+20&&y>=r.top-14&&y<=r.bottom+14){const top=document.elementsFromPoint(x,y).find(n=>!w.el.contains(n)&&!n.classList.contains("sf-ghost")&&n.closest(".window"));if(top&&sf.w.el.contains(top)){
          const kids=[...sf.tabbar.children];let ins=0;kids.forEach(k=>{const kr=k.getBoundingClientRect();if(x>kr.left+kr.width/2)ins++;});return {sf,ins};}}}
      return null;
    }
    function update(ev){
      const bar=tabbar.getBoundingClientRect();const x=ev.clientX,y=ev.clientY,dx=x-sx;
      const oth=hitOther(x,y);
      const inside=y>=bar.top-26&&y<=bar.bottom+26&&x>=bar.left-60&&x<=bar.right+60;
      mode=oth?"other":inside?"reorder":"tear";
      if(mode==="reorder"){if(z0!=null){w.el.style.zIndex=z0;z0=null;}}else if(z0==null){z0=w.el.style.zIndex;w.el.style.zIndex=1;}
      if(mode==="reorder"){
        if(ghost){ghost.remove();ghost=null;el.style.opacity="";}setHover(null);
        const r0=rects[idx],cl=Math.min(bar.right-r0.right,Math.max(bar.left-r0.left,dx));
        el.style.transform="translateX("+cl+"px)";
        const c=r0.left+r0.width/2+cl;newIdx=0;rects.forEach((r,i)=>{if(i!==idx&&r.left+r.width/2<c)newIdx++;});
        els.forEach((o,i)=>{if(o===el)return;let sh=0;if(idx<newIdx&&i>idx&&i<=newIdx)sh=-slot;else if(idx>newIdx&&i>=newIdx&&i<idx)sh=slot;o.style.transform=sh?"translateX("+sh+"px)":"";});
      }else{
        if(!ghost){ghost=el.cloneNode(true);ghost.classList.add("sf-ghost");ghost.classList.remove("dragging");ghost.style.cssText="width:"+rects[idx].width+"px;transition:none";document.body.append(ghost);el.style.opacity="0";}
        ghost.style.left=(x-rects[idx].width/2)+"px";ghost.style.top=(y-15)+"px";
        els.forEach((o,i)=>{if(o===el)return;o.style.transform=i>idx?"translateX("+(-slot)+"px)":"";});
        el.style.transform="";
        if(mode==="other")setHover(oth.sf,oth.ins);else setHover(null);
        if(mode==="other")ghost.classList.add("over");else ghost.classList.remove("over");
      }
    }
    function finish(ev,cancel){
      el.removeEventListener("pointermove",mv);el.removeEventListener("pointerup",upH);el.removeEventListener("pointercancel",cnH);
      if(!on)return;
      document.body.classList.remove("dragging");tabbar.classList.remove("sf-dragging");
      if(z0!=null){w.el.style.zIndex=z0;z0=null;}
      const x=ev.clientX,y=ev.clientY;const h0=hover;const m=cancel?"cancel":mode;
      if(ghost){ghost.remove();ghost=null;}setHover(null);
      els.forEach(o=>{o.style.transition="";o.style.transform="";o.style.opacity="";o.style.zIndex="";o.classList.remove("dragging");});
      if(m==="reorder"&&newIdx!==idx){const t=tabs.splice(idx,1)[0];tabs.splice(newIdx,0,t);}
      else if(m==="other"&&h0){const last=tabs.length===1;const t=detachTab(id);if(t){h0.sf.adopt(t,h0.ins);WM.focus(h0.sf.w);if(last)WM.close(w);}return;}
      else if(m==="tear"){
        if(tabs.length===1){const l=w.el.offsetLeft+(x-sx),t0=w.el.offsetTop+(y-sy);w.el.style.left=l+"px";w.el.style.top=Math.max(26,t0)+"px";Glass.sync(w.el);}
        else{const t=detachTab(id);if(t){WM.spawn("safari",{adopt:t,at:{left:x-120,top:y-62},size:{w:w.el.offsetWidth,h:w.el.offsetHeight}});}return;}
      }
      renderTabs();
    }
    const mv=ev=>{if(!on){if(Math.hypot(ev.clientX-sx,ev.clientY-sy)<5)return;start();}update(ev);};
    const upH=ev=>finish(ev,false),cnH=ev=>finish(ev,true);
    el.addEventListener("pointermove",mv);el.addEventListener("pointerup",upH);el.addEventListener("pointercancel",cnH);
  }
  function showTab(){
    const t=T();
    tabs.forEach(x=>{if(x.iframe)x.iframe.style.display=x===t?"block":"none";});
    let st=$(".start",view);
    if(!t.url){if(!st){st=h("div",{class:"start sf-start"},h("h2",null,"Favorites"),h("div",{class:"sf-fav"},FAVS.map(f=>h("a",{onclick:()=>go(T(),f[1])},h("i",{style:"background:linear-gradient(135deg,"+f[3]+","+f[3]+"cc)"},f[2]),f[0]))),
      h("p",{class:"muted sf-hint",style:"margin-top:28px;max-width:520px;line-height:1.5"}));view.append(st);}}
    else if(st)st.remove();
    const hint=$(".sf-hint",view);if(hint)hint.textContent=proxied()?"Pages load through the Scramjet proxy running on your server, so sites that block iframes still work.":(P.state.checked?"Direct mode: pages load in a plain iframe. Sites that forbid embedding (Google, YouTube, GitHub…) will show blank — connect the proxy server for those.":"Checking for a proxy server…");
    url.value=document.activeElement===url?(t.url||""):(t.url?hostOf(t.url):"");setFav(t);applyZoom();
    back.disabled=!(t.hi>0);fwd.disabled=!(t.hi<t.history.length-1);
    updateNote();updateGnote();
  }
  function ensureFrame(t){
    const wantProxy=proxied();
    if(t.iframe&&t.mode===(wantProxy?"proxy":"direct"))return t.iframe;
    t.iframe&&t.iframe.remove();
    const f=h("iframe",{allow:"fullscreen; clipboard-write; autoplay","data-tab":t.id,referrerpolicy:"no-referrer"});
    f.style.display="none";view.append(f);t.iframe=f;t.mode=wantProxy?"proxy":"direct";t.ready=false;return f;
  }
  function go(t,input,keepHistory){
    const u=normalize(input,proxied());if(!u)return;
    if(!/^https?:/i.test(u)){OS.notify({title:"Unsupported address",body:u,icon:"safari",sound:false});return;}
    if(!keepHistory){t.history=t.history.slice(0,t.hi+1);t.history.push(u);t.hi=t.history.length-1;}
    load(t,u);
  }
  function load(t,u){
    t.url=u;t.title=hostOf(u);t.loading=true;
    const f=ensureFrame(t);const st=$(".start",view);if(st)st.remove();
    if(t.mode==="proxy"){
      const base=P.state.base||location.origin;const b=base||location.origin;
      if(!t.ready&&!f.src){f.style.colorScheme=OS.schemeDark()?"dark":"light";f.src=OS.schemeURL(b+"/proxy-frame.html?url="+encodeURIComponent(u))+"#"+t.id;t.origin=new URL(b,location.href).origin;}
      else post(t,{mw:"go",url:u});
    }else{f.src=u;}
    renderTabs();showTab();
  }
  function post(t,m){try{t.iframe.contentWindow.postMessage(m,t.origin||"*");}catch(e){}}
  function nav(kind){
    const t=T();if(!t||!t.url)return;
    if(kind==="reload"){if(t.mode==="proxy")post(t,{mw:"reload"});else t.iframe.src=t.url;return;}
    if(t.mode==="proxy"&&!t.adopted){post(t,{mw:kind==="back"?"back":"forward"});return;}
    const ni=t.hi+(kind==="back"?-1:1);if(ni<0||ni>=t.history.length)return;t.hi=ni;load(t,t.history[ni]);
  }
  function openReal(){const t=T();const u=t&&t.url;if(!u){OS.notify({title:"Open in New Tab",body:"Nothing to open yet.",icon:"safari",sound:false});return;}window.open(u,"_blank","noopener,noreferrer");}
  const AUTH=/(^|\.)(accounts\.google\.com|accounts\.youtube\.com|appleid\.apple\.com|login\.live\.com|login\.microsoftonline\.com)$/i;
  function updateGnote(){
    const t=T();const hst=t&&t.url?hostOf(t.url):"";const show=!!t&&t.mode==="proxy"&&AUTH.test(hst);
    gnote.style.display=show?"flex":"none";gnote.innerHTML="";
    if(show)gnote.append(h("span",{style:"flex:1;line-height:1.4"},"Sign-in pages can refuse a proxied browser (Google shows \u201CThis browser or app may not be secure\u201D). If that happens, finish signing in in a normal tab."),h("button",{class:"btn primary",onclick:openReal},"Open in New Tab"),h("button",{class:"btn",onclick:()=>{gnote.dataset.dismiss=hst;gnote.style.display="none";}},"Dismiss"));
    if(show&&gnote.dataset.dismiss===hst)gnote.style.display="none";
  }
  function hostOf(u){try{return new URL(u).hostname.replace(/^www\./,"");}catch(e){return u;}}
  url.addEventListener("keydown",e=>{if(e.key==="Enter"){go(T(),url.value);url.blur();}});
  url.addEventListener("focus",()=>{const t=T();if(t&&t.url)url.value=t.url;setTimeout(()=>url.select(),0);});
  url.addEventListener("blur",()=>{const t=T();url.value=t&&t.url?hostOf(t.url):"";});
  function onMsg(e){
    const d=e.data;if(!d||d.mw!==true)return;const t=tabs.find(x=>x.id===d.tab);if(!t||!t.iframe||e.source!==t.iframe.contentWindow)return;
    if(d.type==="ready"){t.ready=true;}
    else if(d.type==="url"){
      const u=d.url;t.loading=false;
      if(u!==t.history[t.hi]){
        if(t.history[t.hi-1]===u)t.hi--;else if(t.history[t.hi+1]===u)t.hi++;else{t.history=t.history.slice(0,t.hi+1);t.history.push(u);t.hi=t.history.length-1;}
      }
      t.url=u;if(!t.title||t.title===hostOf(t.url))t.title=hostOf(u);if(t.id===active)showTab();
    }else if(d.type==="title"&&d.title){t.title=d.title;renderTabs();}
    else if(d.type==="error"){OS.notify({title:"Proxy error",body:String(d.message).slice(0,140),icon:"safari",sound:false});}
  }
  addEventListener("message",onMsg);
  w.onclose=()=>{removeEventListener("message",onMsg);reg.delete(me);};
  function updateNote(){
    const dot=$(".sf-dot",status);dot.classList.toggle("ok",P.state.ok);
    status.title=P.state.ok?"Scramjet proxy connected":"Direct mode — proxy not connected";
    note.style.display=P.state.ok||!P.state.checked||(T()&&!T().url)?"none":"flex";
    note.innerHTML="";
    if(note.style.display!=="none")note.append(h("span",{class:"sf-dot"}),h("span",{style:"flex:1"},"Proxy server not connected — showing pages in a plain iframe; many sites block that. Run the server and set its URL."),h("button",{class:"btn",onclick:()=>{pop.classList.add("on");buildPop();}},"Set server…"),h("button",{class:"btn",onclick:()=>{note.style.display="none";}},"Dismiss"));
  }
  function buildPop(){
    pop.innerHTML="";const s=P.state;
    const inp=h("input",{class:"input",placeholder:"http://localhost:3030",value:OS.settings.proxyServer||"",spellcheck:"false"});
    const stat=h("div",{class:"muted",style:"margin:8px 0;font-size:12px;line-height:1.4"},s.checking?"Checking…":(s.ok?"✅ ":"⚠️ ")+(s.detail||""));
    const run=async()=>{OS.settings.proxyServer=inp.value.trim();OS.saveSettings();stat.textContent="Checking…";await P.check();tabs.forEach(t=>{if(t.url){t.iframe&&t.iframe.remove();t.iframe=null;load(t,t.url);}});buildPop();showTab();};
    pop.append(h("b",null,"Scramjet proxy server"),h("div",{class:"muted",style:"font-size:12px;margin:4px 0 8px"},"URL of a running server.js (npm start). Leave blank when this page is already served by it."),inp,stat,h("div",{class:"row"},h("button",{class:"btn primary",onclick:run},"Save & test"),h("button",{class:"btn",onclick:()=>pop.classList.remove("on")},"Close")));
  }
  P.onChange(()=>{if(w.el.isConnected){showTab();}});
  if(opts&&opts.adopt){adoptTab(opts.adopt,0);P.check().then(()=>{showTab();});return;}
  addTab();
  P.check().then(()=>{tabs.forEach(t=>{if(t.url&&t.mode!==(P.state.ok?"proxy":"direct"))load(t,t.url);});showTab();go(T(),(opts&&opts.go)||DEFAULT_URL);});
  if(!(opts&&opts.go)){}else{ /* navigated after the proxy probe resolves */ }
  w.onopen=o=>{if(o&&o.go)go(T(),o.go);};w.addNewTab=addTab;w.goUrl=u=>go(T(),u);w.getTabs=()=>tabs;
}});
})();
