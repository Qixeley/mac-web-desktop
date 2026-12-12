/* Books (Gutendex + Project Gutenberg text) and Podcasts (iTunes Search API + RSS feeds). No API keys. */
(function(){
/* ---- shared network helper: use the Node server's proxies when it is reachable (own origin or the configured proxy server) ---- */
const Net=window.Net={
  async base(){try{await SafariProxy.check();}catch(e){}const s=window.SafariProxy&&SafariProxy.state;return s&&s.ok?(s.base||location.origin):null;},
  async api(path){const b=await Net.base();if(!b)throw new Error("noserver");const r=await fetch(b+path,{cache:"no-store"});if(!r.ok){let m="";try{m=(await r.json()).error||"";}catch(e){}throw new Error("HTTP "+r.status+(m?" ("+m+")":""));}return r;}
};
const esc2=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const css=(el,s)=>{el.style.cssText=s;return el;};

/* ================= Books ================= */
const GX="https://gutendex.com/books/";
async function gx(u){try{return await (await Net.api("/api/proxy-json?u="+encodeURIComponent(u))).json();}catch(e){}const r=await fetch(u);if(!r.ok)throw new Error("HTTP "+r.status);return r.json();}
const SHELVES=[["Popular","?languages=en"],["More to Read","?languages=en&page=2"],["Classics","?languages=en&page=3"]];
WM.register({id:"books",name:"Books",w:940,h:600,toolbar:true,mount(w){
  w.body.style.cssText="flex-direction:column;background:#f6f4ef;position:relative;color:#222";
  const S={theme:Store.get("bookTheme","light"),font:Store.get("bookFont",19)};
  const prog=()=>Store.get("bookProgress",{});
  const lib=h("div",{class:"bk-lib"}),reader=h("div",{class:"bk-reader",style:"display:none"});w.body.append(lib,reader);
  const search=h("input",{class:"input bk-search",id:"bk-search",placeholder:"Search Project Gutenberg",onkeydown:e=>{if(e.key==="Enter")doSearch(search.value.trim());}});
  const bLib=h("button",{class:"btn",id:"bk-lib",onclick:()=>showLib()},"Library");
  const bA1=h("button",{class:"btn",id:"bk-aminus",title:"Smaller text",onclick:()=>setFont(S.font-1)},"A\u2212"),bA2=h("button",{class:"btn",id:"bk-aplus",title:"Larger text",onclick:()=>setFont(S.font+1)},"A+");
  const themes=h("div",{class:"seg"},...["light","sepia","dark"].map(t=>h("button",{class:"sg-b bk-t","data-t":t,onclick:()=>setTheme(t)},t[0].toUpperCase()+t.slice(1))));
  w.tools.append(bLib,search,bA1,bA2,themes);
  function setTheme(t){S.theme=t;Store.set("bookTheme",t);w.el.dataset.bkTheme=t;$$(".bk-t",themes).forEach(b=>b.classList.toggle("on",b.dataset.t===t));}
  function setFont(n){S.font=Math.max(12,Math.min(32,n));Store.set("bookFont",S.font);if(cur)paginate(cur.frac());}
  setTheme(S.theme);
  const coverOf=b=>(b.formats&&b.formats["image/jpeg"])||"";
  const who=b=>(b.authors&&b.authors[0]?b.authors[0].name.split(",").reverse().join(" ").trim():"Unknown");
  const card=b=>h("div",{class:"bk-card","data-id":b.id,title:b.title,onclick:()=>openBook(b)},h("div",{class:"bk-cv",style:coverOf(b)?"background-image:url("+coverOf(b)+")":""},coverOf(b)?null:h("span",null,b.title)),h("div",{class:"bk-t1"},b.title),h("div",{class:"bk-t2"},who(b)));
  const err=(el,e)=>{el.innerHTML="";el.append(h("div",{class:"bk-err"},"Couldn\u2019t load books ("+(e&&e.message||e)+"). Check your connection."));};
  async function shelf(name,q,into){const row=h("div",{class:"bk-row"},h("div",{class:"muted"},"Loading\u2026"));into.append(h("h3",{class:"bk-h"},name),row);
    try{const j=await gx(GX+q);row.innerHTML="";j.results.slice(0,20).forEach(b=>row.append(card(b)));w.bk.shelves=(w.bk.shelves||0)+1;}catch(e){err(row,e);}}
  function showLib(){reader.style.display="none";lib.style.display="";cur=null;lib.innerHTML="";
    const p=prog(),keys=Object.keys(p).sort((a,b)=>p[b].t-p[a].t);
    if(keys.length){lib.append(h("h3",{class:"bk-h"},"Continue Reading"));lib.append(h("div",{class:"bk-row",id:"bk-continue"},...keys.slice(0,10).map(k=>{const e=p[k];return h("div",{class:"bk-card",onclick:()=>openBook(e.book)},h("div",{class:"bk-cv",style:coverOf(e.book)?"background-image:url("+coverOf(e.book)+")":""}),h("div",{class:"bk-t1"},e.book.title),h("div",{class:"bk-t2"},Math.round(e.frac*100)+"% read"));})));}
    lib.append(h("h3",{class:"bk-h bk-feat"},"Featured"));
    SHELVES.forEach(([n,q],i)=>{const sec=h("div");lib.append(sec);shelf(i===0?"Popular":n,q,sec);});
  }
  async function doSearch(q){if(!q)return showLib();reader.style.display="none";lib.style.display="";cur=null;lib.innerHTML="";const sec=h("div");lib.append(sec);
    const row=h("div",{class:"bk-grid"},h("div",{class:"muted"},"Searching\u2026"));sec.append(h("h3",{class:"bk-h"},"Results for \u201C"+q+"\u201D"),row);
    try{const j=await gx(GX+"?search="+encodeURIComponent(q));row.innerHTML="";if(!j.results.length)row.append(h("div",{class:"muted"},"No books found."));j.results.forEach(b=>row.append(card(b)));w.bk.results=j.results.length;}catch(e){err(row,e);}}
  /* ---- reader ---- */
  let cur=null;
  const textUrl=b=>{const f=b.formats||{};return f["text/plain; charset=utf-8"]||f["text/plain; charset=us-ascii"]||f["text/plain"]||Object.keys(f).filter(k=>/^text\/plain/.test(k)).map(k=>f[k])[0]||"";};
  async function fetchText(u){let lastErr;
    try{const r=await Net.api("/api/book-text?u="+encodeURIComponent(u));return await r.text();}catch(e){lastErr=e;}
    try{const r=await fetch(u);if(r.ok)return await r.text();}catch(e){lastErr=lastErr&&lastErr.message!=="noserver"?lastErr:e;}
    throw new Error(lastErr&&lastErr.message==="noserver"?"Reading needs the desktop server proxy (Project Gutenberg blocks direct browser requests); open it on gutenberg.org instead":(lastErr&&lastErr.message)||"download failed");}
  function clean(t){t=t.replace(/\r/g,"");const a=t.search(/\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG[^\n]*\n/i);if(a>=0)t=t.slice(t.indexOf("\n",a)+1);const z=t.search(/\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG/i);if(z>=0)t=t.slice(0,z);
    return t.split(/\n\s*\n/).map(p=>p.replace(/\s*\n\s*/g," ").trim()).filter(Boolean);}
  async function openBook(b){
    lib.style.display="none";reader.style.display="";reader.innerHTML="";
    const head=h("div",{class:"bk-rh"},h("b",null,b.title),h("span",null," \u2014 "+who(b)));
    const clip=h("div",{class:"bk-clip"}),flow=h("div",{class:"bk-flow"});clip.append(flow);
    const foot=h("div",{class:"bk-foot"}),prev=h("button",{class:"btn",id:"bk-prev",onclick:()=>go(-1)},"\u2039 Prev"),next=h("button",{class:"btn",id:"bk-next",onclick:()=>go(1)},"Next \u203A"),lab=h("span",{id:"bk-pg"},"");
    foot.append(prev,lab,next);
    const stat=h("div",{class:"bk-load"},"Downloading from Project Gutenberg\u2026");reader.append(head,stat,clip,foot);clip.style.display="none";
    let paras;try{const u=textUrl(b);if(!u)throw new Error("this book has no plain-text edition");paras=clean(await fetchText(u));if(!paras.length)throw new Error("empty text");}
    catch(e){stat.className="bk-err";stat.innerHTML="";stat.append(h("div",null,"Couldn\u2019t open this book: "+(e&&e.message||e)),h("a",{href:"https://www.gutenberg.org/ebooks/"+b.id,target:"_blank",rel:"noopener"},"Open on gutenberg.org"));w.bk.error=String(e&&e.message||e);return;}
    stat.remove();clip.style.display="";flow.innerHTML="";paras.forEach(t=>flow.append(h("p",null,t)));
    let page=0,pages=1,cw=0,gap=0;
    const state=cur={book:b,frac:()=>pages>1?page/(pages-1):0,go:n=>{page=Math.max(0,Math.min(pages-1,n));draw();},pages:()=>pages,page:()=>page};
    function draw(){flow.style.transform="translateX("+(-page*(cw+gap))+"px)";lab.textContent="Page "+(page+1)+" of "+pages+" \u00B7 "+Math.round(state.frac()*100)+"%";prev.disabled=page===0;next.disabled=page>=pages-1;
      const p=prog();p[b.id]={book:{id:b.id,title:b.title,authors:b.authors,formats:{"image/jpeg":coverOf(b)}},frac:state.frac(),t:Date.now()};Store.set("bookProgress",p);w.bk.page=page;w.bk.pages=pages;}
    function go(d){state.go(page+d);}
    paginate=(frac)=>{const W=clip.clientWidth,Hh=clip.clientHeight;if(!W||!Hh)return;gap=48;cw=Math.min(W,560+0);cw=Math.max(240,Math.min(cw,W));
      clip.style.width=cw+"px";flow.style.cssText="height:"+Hh+"px;width:"+cw+"px;column-width:"+cw+"px;column-gap:"+gap+"px;font-size:"+S.font+"px;line-height:1.55;transition:transform .25s ease";
      pages=Math.max(1,Math.round((flow.scrollWidth+gap)/(cw+gap)));page=Math.max(0,Math.min(pages-1,Math.round((frac||0)*(pages-1))));draw();};
    const saved=prog()[b.id];requestAnimationFrame(()=>paginate(saved?saved.frac:0));
    new ResizeObserver(()=>{if(cur===state)paginate(state.frac());}).observe(clip);
    w.bk.state=state;
  }
  let paginate=()=>{};
  const key=e=>{if(!cur||WM.focused!==w)return;if(e.key==="ArrowRight"||e.key==="PageDown"||e.key===" "){cur.go(cur.page()+1);e.preventDefault();}else if(e.key==="ArrowLeft"||e.key==="PageUp"){cur.go(cur.page()-1);e.preventDefault();}};
  window.addEventListener("keydown",key);w.onclose=()=>window.removeEventListener("keydown",key);
  w.bk={openBook,showLib,doSearch,setFont,setTheme,S,textUrl};
  showLib();
}});

/* ================= Podcasts ================= */
const IT=()=>window.ITunes;
const A=new Audio();A.preload="none";
const PD={cur:null,queue:Store.get("podQueue",[]),subs:Store.get("podSubs",[]),prog:Store.get("podProgress",{}),subsF:[],speed:1,
  save(){Store.set("podQueue",this.queue);Store.set("podSubs",this.subs);},
  emit(){this.subsF.forEach(f=>{try{f();}catch(e){}});Media.emit();}};
window.PodcastsApp=PD;
Media.register("podcasts",{info(){const e=PD.cur;return e?{title:e.title,artist:e.show,art:e.art,source:"Podcasts"}:null;},
  playing:()=>!A.paused&&!!A.src,pause:()=>A.pause(),resume:()=>{A.play().catch(()=>{});},toggle:()=>{if(!A.src){WM.open("podcasts");return;}A.paused?A.play().catch(()=>{}):A.pause();},
  next:()=>PD.next(),prev:()=>{A.currentTime=Math.max(0,A.currentTime-15);}});
PD.play=function(ep){if(!ep||!ep.src)return;PD.cur=ep;A.src=ep.src;A.playbackRate=PD.speed;const at=PD.prog[ep.src];A.addEventListener("loadedmetadata",()=>{if(at&&at>5&&at<A.duration-10)A.currentTime=at;},{once:true});
  const p=A.play();if(p&&p.catch)p.catch(()=>{});Media.claim("podcasts");PD.emit();};
PD.next=function(){const n=PD.queue.shift();PD.save();if(n)PD.play(n);else{A.pause();PD.emit();}};
A.addEventListener("ended",()=>PD.next());A.addEventListener("play",()=>{Media.claim("podcasts");PD.emit();});A.addEventListener("pause",()=>PD.emit());
let lastSave=0;A.addEventListener("timeupdate",()=>{PD.emit();if(PD.cur&&Date.now()-lastSave>3000){lastSave=Date.now();PD.prog[PD.cur.src]=A.currentTime;Store.set("podProgress",PD.prog);}});

const tx=(el,sel)=>{const n=el.getElementsByTagName(sel)[0];return n?n.textContent.trim():"";};
function parseFeed(xml,show){const d=new DOMParser().parseFromString(xml,"text/xml");if(d.querySelector("parsererror")||!d.querySelector("channel"))throw new Error("not an RSS feed");
  const ch=d.querySelector("channel"),chImg=(ch.getElementsByTagNameNS("*","image")[0]||{}).getAttribute&&ch.getElementsByTagNameNS("*","image")[0].getAttribute("href")||show.art||"";
  const items=[...d.querySelectorAll("item")].map(it=>{const en=it.querySelector("enclosure");if(!en||!en.getAttribute("url"))return null;
    const du=it.getElementsByTagNameNS("*","duration")[0],im=it.getElementsByTagNameNS("*","image")[0];let dur=du?du.textContent.trim():"";
    if(/^\d+:\d+/.test(dur)){const p=dur.split(":").map(Number);dur=p.reduce((a,x)=>a*60+x,0);}else dur=+dur||0;
    return {title:tx(it,"title"),src:en.getAttribute("url").replace(/^http:/,"https:"),date:tx(it,"pubDate"),dur,show:show.name,art:(im&&im.getAttribute("href"))||chImg||show.art,desc:tx(it,"description").replace(/<[^>]+>/g,"").slice(0,300),showId:show.id};}).filter(Boolean);
  return {title:tx(ch,"title"),items};}
async function loadFeed(show){
  const u=show.feedUrl;if(!u)throw new Error("this show has no feed URL");
  const tries=[async()=>(await Net.api("/api/feed?u="+encodeURIComponent(u))).text(),async()=>{const r=await fetch(u);if(!r.ok)throw new Error("HTTP "+r.status);return r.text();},
    async()=>{const r=await fetch("https://api.allorigins.win/raw?url="+encodeURIComponent(u));if(!r.ok)throw new Error("HTTP "+r.status);return r.text();}];
  let last;for(const t of tries){try{return parseFeed(await t(),show);}catch(e){last=e;}}
  throw new Error("Could not load the feed ("+(last&&last.message||last)+"). Static hosting needs a CORS-enabled feed or the desktop server.");}
const fmtT=s=>{s=Math.max(0,s|0);const h_=s/3600|0,m=(s%3600)/60|0,x=s%60;return (h_?h_+":"+String(m).padStart(2,"0"):m)+":"+String(x).padStart(2,"0");};
const mapShow=r=>({id:r.collectionId,name:r.collectionName,artist:r.artistName,art:(r.artworkUrl600||r.artworkUrl100||"").replace(/100x100/,"600x600"),feedUrl:r.feedUrl,count:r.trackCount});

WM.register({id:"podcasts",name:"Podcasts",w:960,h:640,toolbar:true,mount(w){
  w.body.style.cssText="flex-direction:column;background:#fbfbfd;color:#1d1d1f;position:relative";
  const row=h("div",{style:"flex:1;display:flex;min-height:0"}),main=h("div",{class:"pd-main"}),bar=h("div",{class:"pd-bar"});
  const nav=h("div",{class:"sidebar pd-nav"},h("h5",null,"Podcasts"));
  const NAVS=[["discover","Discover"],["library","Library"],["queue","Up Next"]];
  NAVS.forEach(([id,l])=>nav.append(h("div",{class:"sb-item","data-id":id,onclick:()=>go(id)},l)));
  row.append(nav,main);w.body.append(row,bar);
  const search=h("input",{class:"input",id:"pd-search",placeholder:"Search podcasts",style:"width:220px",onkeydown:e=>{if(e.key==="Enter")doSearch(search.value.trim());}});w.tools.append(search);
  let view="discover";
  const go=v=>{view=v;$$(".sb-item",nav).forEach(x=>x.classList.toggle("sel",x.dataset.id===v));if(v==="discover")discover();else if(v==="library")library();else queueView();};
  const tile=s=>h("div",{class:"pd-tile","data-id":s.id,title:s.name,onclick:()=>showView(s)},h("div",{class:"pd-art",style:"background-image:url("+(s.art||"")+")"}),h("div",{class:"pd-t1"},s.name),h("div",{class:"pd-t2"},s.artist||""));
  const msg=(m,cls)=>h("div",{class:cls||"muted",style:"padding:20px"},m);
  async function discover(){main.innerHTML="";main.append(h("h2",{class:"pd-h"},"Top Shows"));const g=h("div",{class:"pd-grid"},msg("Loading\u2026"));main.append(g);
    try{const j=await IT().getJSON("https://rss.marketingtools.apple.com/api/v2/us/podcasts/top/20/podcasts.json");g.innerHTML="";
      j.feed.results.forEach(r=>g.append(tile({id:r.id,name:r.name,artist:r.artistName,art:(r.artworkUrl100||"").replace(/\d+x\d+bb/,"400x400bb")})));w.pd.top=j.feed.results.length;}
    catch(e){g.innerHTML="";g.append(msg("Couldn\u2019t load the top charts ("+(e&&e.message||e)+").","pd-err"));}}
  async function doSearch(q){if(!q)return go("discover");view="search";$$(".sb-item",nav).forEach(x=>x.classList.remove("sel"));main.innerHTML="";main.append(h("h2",{class:"pd-h"},"Results for \u201C"+q+"\u201D"));const g=h("div",{class:"pd-grid"},msg("Searching\u2026"));main.append(g);
    try{const j=await IT().getJSON("https://itunes.apple.com/search?term="+encodeURIComponent(q)+"&media=podcast&entity=podcast&limit=24");g.innerHTML="";if(!j.results.length)g.append(msg("No podcasts found."));j.results.map(mapShow).forEach(s=>g.append(tile(s)));w.pd.results=j.results.length;}
    catch(e){g.innerHTML="";g.append(msg("Search failed ("+(e&&e.message||e)+").","pd-err"));}}
  function library(){main.innerHTML="";main.append(h("h2",{class:"pd-h"},"Library"));if(!PD.subs.length){main.append(msg("Subscribe to a show and it appears here."));return;}const g=h("div",{class:"pd-grid",id:"pd-libgrid"});PD.subs.forEach(s=>g.append(tile(s)));main.append(g);}
  function queueView(){main.innerHTML="";main.append(h("h2",{class:"pd-h"},"Up Next"));if(!PD.queue.length){main.append(msg("Nothing queued. Use \u201CUp Next\u201D on an episode."));return;}
    PD.queue.forEach((e,i)=>main.append(h("div",{class:"pd-ep"},h("div",{style:"flex:1;min-width:0"},h("div",{class:"pd-t1"},e.title),h("div",{class:"pd-t2"},e.show)),h("button",{class:"btn",onclick:()=>{PD.queue.splice(i,1);PD.save();queueView();}},"Remove"),h("button",{class:"btn",onclick:()=>{PD.queue.splice(i,1);PD.save();PD.play(e);queueView();}},"Play"))));}
  async function showView(s){view="show";main.innerHTML="";const subbed=()=>PD.subs.some(x=>String(x.id)===String(s.id));
    const sub=h("button",{class:"btn primary",id:"pd-sub",onclick:()=>{if(subbed())PD.subs=PD.subs.filter(x=>String(x.id)!==String(s.id));else PD.subs.push({id:s.id,name:s.name,artist:s.artist,art:s.art,feedUrl:s.feedUrl});PD.save();sub.textContent=subbed()?"Subscribed \u2713":"Subscribe";}},subbed()?"Subscribed \u2713":"Subscribe");
    main.append(h("div",{class:"pd-show"},h("div",{class:"pd-art big",style:"background-image:url("+(s.art||"")+")"}),h("div",null,h("h2",{class:"pd-h",style:"margin:0"},s.name),h("div",{class:"pd-t2"},s.artist||""),h("div",{style:"margin-top:10px"},sub))));
    const list=h("div",{class:"pd-eps",id:"pd-eps"},msg("Loading episodes\u2026"));main.append(list);
    try{if(!s.feedUrl){const j=await IT().getJSON("https://itunes.apple.com/lookup?id="+s.id);const r=j.results[0];if(!r||!r.feedUrl)throw new Error("no feed for this show");Object.assign(s,mapShow(r));sub.onclick=sub.onclick;}
      const f=await loadFeed(s);list.innerHTML="";f.items.slice(0,40).forEach(e=>{e.art=e.art||s.art;list.append(h("div",{class:"pd-ep","data-src":e.src},h("button",{class:"pd-play",title:"Play",onclick:()=>PD.play(e)},"\u25B6"),
        h("div",{style:"flex:1;min-width:0"},h("div",{class:"pd-t1"},e.title),h("div",{class:"pd-t2"},[e.date&&new Date(e.date).toLocaleDateString(),e.dur&&fmtT(e.dur)].filter(Boolean).join(" \u00B7 ")),h("div",{class:"pd-t3"},e.desc)),
        h("button",{class:"btn",onclick:ev=>{PD.queue.push(e);PD.save();ev.target.textContent="Queued \u2713";}},"Up Next")));});
      if(!f.items.length)list.append(msg("No episodes found."));w.pd.episodes=f.items.length;w.pd.feed=f;}
    catch(e){list.innerHTML="";list.append(msg(e&&e.message||String(e),"pd-err"));w.pd.error=String(e&&e.message||e);}}
  /* ---- player bar ---- */
  const art=h("div",{class:"pd-barart"}),ttl=h("div",{class:"pd-t1",id:"pd-now"},"Not Playing"),sh=h("div",{class:"pd-t2"});
  const pp=h("button",{class:"pd-pp",id:"pd-pp",onclick:()=>Media.sources.podcasts.toggle()},"\u25B6"),b15=h("button",{class:"btn",onclick:()=>{A.currentTime=Math.max(0,A.currentTime-15);}},"\u21BA15"),f30=h("button",{class:"btn",onclick:()=>{A.currentTime=Math.min(A.duration||1e9,A.currentTime+30);}},"30\u21BB");
  const seek=h("input",{type:"range",min:"0",max:"1000",value:"0",class:"pd-seek",oninput:()=>{if(A.duration)A.currentTime=seek.value/1000*A.duration;}}),tm=h("span",{class:"pd-t2",style:"min-width:90px;text-align:right"},"0:00");
  const sp=h("button",{class:"btn",id:"pd-speed",onclick:()=>{const L=[1,1.25,1.5,2,.75];PD.speed=L[(L.indexOf(PD.speed)+1)%L.length];A.playbackRate=PD.speed;sp.textContent=PD.speed+"\u00D7";}},"1\u00D7");
  bar.append(art,h("div",{style:"width:200px;min-width:0"},ttl,sh),b15,pp,f30,seek,tm,sp);
  const upd=()=>{if(!bar.isConnected)return;const e=PD.cur;ttl.textContent=e?e.title:"Not Playing";sh.textContent=e?e.show:"";art.style.backgroundImage=e&&e.art?"url("+e.art+")":"";pp.textContent=(!A.paused&&A.src)?"\u275A\u275A":"\u25B6";
    if(A.duration&&isFinite(A.duration)){seek.value=Math.round(A.currentTime/A.duration*1000);tm.textContent=fmtT(A.currentTime)+" / "+fmtT(A.duration);}else tm.textContent=e?fmtT(A.currentTime):"0:00";};
  PD.subsF.push(upd);w.onclose=()=>{const i=PD.subsF.indexOf(upd);if(i>=0)PD.subsF.splice(i,1);};
  w.pd={go,doSearch,showView,play:PD.play,audio:A,top:0};go("discover");upd();
}});
})();
