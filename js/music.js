/* Music app: iTunes previews (30 s) + local files in IndexedDB, playlists, favorites, album pages. Uses the global Player. */
(function(){
const ACC="#fa233b";
const IC={
 search:'<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/>',home:'<path d="M2.5 7.5L8 2.5l5.5 5V13a.8.8 0 0 1-.8.8H3.3a.8.8 0 0 1-.8-.8z"/>',
 grid:'<rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="9" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="2.5" y="9" width="4.5" height="4.5" rx="1"/><rect x="9" y="9" width="4.5" height="4.5" rx="1"/>',
 radio:'<circle cx="8" cy="8" r="1.6"/><path d="M4.8 4.8a4.6 4.6 0 0 0 0 6.4M11.2 4.8a4.6 4.6 0 0 1 0 6.4M2.7 2.7a7.600 7.600 0 0 0 0 10.600M13.3 2.7a7.600 7.600 0 0 1 0 10.600"/>',
 clock:'<circle cx="8" cy="8" r="5.500"/><path d="M8 4.800V8l2.200 1.400"/>',mic:'<rect x="5.500" y="1.500" width="5" height="8" rx="2.500"/><path d="M3 8a5 5 0 0 0 10 0M8 13v2"/>',
 album:'<rect x="2.500" y="2.500" width="11" height="11" rx="2"/><circle cx="8" cy="8" r="2.500"/>',note:'<path d="M6 12V4l7-1.500V10"/><circle cx="4.500" cy="12" r="1.600"/><circle cx="11.500" cy="10" r="1.600"/>',
 dl:'<circle cx="8" cy="8" r="5.800"/><path d="M8 4.500v5M5.800 8L8 10.200 10.200 8"/>',list:'<path d="M2.500 4.500h11M2.500 8h11M2.500 11.500h6"/>',star:'<path d="M8 1.800l1.900 4 4.300.5-3.200 3 .9 4.300L8 11.400l-3.900 2.200.9-4.300-3.200-3 4.300-.5z"/>',
 plus:'<path d="M8 3v10M3 8h10"/>'};
const ico=(n,c)=>'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="'+(c||ACC)+'" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">'+IC[n]+'</svg>';
const CATS=[["Hits","#ff375f"],["Pop","#ff9f0a"],["Hip-Hop","#bf5af2"],["Country","#a2845e"],["Rock","#ff453a"],["Dance","#30b0c7"],["R&B","#5e5ce6"],["Latin","#ff6482"],["K-Pop","#ff2d92"],["Classic Rock","#8e5a2b"],["Metal","#48484a"],["Oldies","#d4a017"],["Charts","#0a84ff"],["Alternative","#34c759"]];
const fmt=s=>{s=Math.max(0,Math.round(s||0));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");};

/* ---------- library (IndexedDB) ---------- */
const Lib={tracks:[],ready:null,subs:[],
  on(f){this.subs.push(f);},emit(){this.subs.forEach(f=>f());},
  load(){if(!this.ready)this.ready=DB.all("tracks").then(a=>{this.tracks=a.map(r=>{const t=Object.assign({},r);delete t.blob;return t;});this.emit();}).catch(()=>{});return this.ready;},
  search(q){q=q.toLowerCase();return this.tracks.filter(t=>(t.title+" "+t.artist+" "+t.album).toLowerCase().includes(q));},
  async tags(file){
    if(!window.jsmediatags){await new Promise(res=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/jsmediatags@3.9.7/dist/jsmediatags.min.js";s.onload=res;s.onerror=res;document.head.append(s);});}
    return new Promise(res=>{if(!window.jsmediatags)return res({});try{window.jsmediatags.read(file,{onSuccess:t=>{const g=t.tags||{};let art="";if(g.picture){try{const b=new Uint8Array(g.picture.data);let s="";for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));art="data:"+g.picture.format+";base64,"+btoa(s);}catch(e){}}res({title:g.title,artist:g.artist,album:g.album,genre:g.genre,year:g.year,art});},onError:()=>res({})});}catch(e){res({});}});
  },
  dur(file){return new Promise(res=>{const a=new Audio(),u=URL.createObjectURL(file);a.preload="metadata";a.onloadedmetadata=()=>{res(a.duration||0);URL.revokeObjectURL(u);};a.onerror=()=>{res(0);URL.revokeObjectURL(u);};a.src=u;});},
  async add(files){
    await this.load();let n=0;
    for(const f of files){
      if(!/^audio\//.test(f.type)&&!/\.(mp3|m4a|wav|flac|ogg|aac|opus)$/i.test(f.name))continue;
      const id="loc:"+f.name+":"+f.size+":"+f.lastModified;if(this.tracks.some(t=>t.id===id))continue;
      const tg=await this.tags(f),d=await this.dur(f);const base=f.name.replace(/\.[^.]+$/,"");
      const rec={id,local:true,title:tg.title||base,artist:tg.artist||"Unknown Artist",album:tg.album||"Unknown Album",genre:tg.genre||"",year:tg.year||"",art:tg.art||"",dur:d,added:Date.now(),blob:f};
      await DB.put("tracks",rec);const m=Object.assign({},rec);delete m.blob;this.tracks.push(m);n++;
    }
    this.emit();return n;
  },
  async remove(id){await DB.del("tracks",id);this.tracks=this.tracks.filter(t=>t.id!==id);this.emit();}
};
window.MusicLib=Lib;Lib.load();

/* ---------- playlists / favorites ---------- */
const PL={all:()=>Store.get("playlists",[]),save:l=>Store.set("playlists",l),
  favs:()=>Store.get("favs",[]),
  isFav:t=>PL.favs().some(x=>x.id===t.id),
  toggleFav:t=>{let f=PL.favs();if(f.some(x=>x.id===t.id))f=f.filter(x=>x.id!==t.id);else f.unshift(slim(t));Store.set("favs",f);},
  create:n=>{const l=PL.all();const p={id:"pl"+Date.now(),name:n||"New Playlist",tracks:[]};l.push(p);PL.save(l);return p;},
  add:(pid,t)=>{const l=PL.all(),p=l.find(x=>x.id===pid);if(p&&!p.tracks.some(x=>x.id===t.id)){p.tracks.push(slim(t));PL.save(l);}}};
function slim(t){const c=Object.assign({},t);delete c._url;if(c.local){c.art="";}return c;}
const resolve=t=>t.local?(Lib.tracks.find(x=>x.id===t.id)||t):t;

/* ---------- helpers ---------- */
async function dominant(src){
  return new Promise(res=>{const i=new Image();i.crossOrigin="anonymous";i.onload=()=>{try{const c=document.createElement("canvas");c.width=c.height=16;const g=c.getContext("2d");g.drawImage(i,0,0,16,16);const d=g.getImageData(0,0,16,16).data;let r=0,gg=0,b=0,n=0;for(let k=0;k<d.length;k+=4){const m=Math.max(d[k],d[k+1],d[k+2]),l=Math.min(d[k],d[k+1],d[k+2]);if(m>235&&l>225||m<25)continue;r+=d[k];gg+=d[k+1];b+=d[k+2];n++;}res(n?[r/n|0,gg/n|0,b/n|0]:null);}catch(e){res(null);}};i.onerror=()=>res(null);i.src=src;});
}
const artEl=(t,cls)=>h("div",{class:"mu-art "+(cls||""),style:t&&t.art?"background-image:url("+t.art+")":""},t&&t.art?null:h("span",{html:ico("note","#fff")}));

WM.register({id:"music",name:"Music",w:1060,h:690,toolbar:true,bare:true,
 menus:(w,base)=>({File:[{label:"New Window",fn:()=>WM.open("music")},{label:"Add Music…",key:"⌘O",fn:()=>w&&w.addMusic&&w.addMusic()},{label:"New Playlist",fn:()=>w&&w.newPlaylist&&w.newPlaylist()},"-",{label:"Close Window",fn:()=>w&&WM.close(w),key:"⌘W"}]}),
 mount(w,opts){
  let view="home",hist=[];const S=OS.settings;
  const main=h("div",{class:"mu-main"});
  const search=h("input",{class:"set-search",placeholder:"Search",spellcheck:"false",onkeydown:e=>{if(e.key==="Enter"&&search.value.trim())go("results:"+search.value.trim());}});
  const side=h("div",{class:"set-side mu-side"},search,h("div",{class:"set-list",id:"mu-nav"}),h("div",{class:"set-profile mu-user"},h("div",{class:"set-avatar",html:'<svg viewBox="0 0 40 40"><circle cx="20" cy="15" r="7.5" fill="#fff"/><path d="M5 38c1-9 7-13 15-13s14 4 15 13z" fill="#fff"/></svg>'}),h("b",{class:"mu-uname"},S.name||"User")));
  const stage=h("div",{class:"mu-stage"},main);
  w.body.append(side,stage);
  /* file pickers */
  const fi=h("input",{type:"file",accept:"audio/*,.mp3,.m4a,.wav,.flac,.ogg,.aac",multiple:true,style:"display:none",onchange:async e=>{const n=await Lib.add([...e.target.files]);e.target.value="";OS.notify({title:"Music",body:n+" song"+(n===1?"":"s")+" added to your library.",icon:"music",sound:false,timeout:3000});}});
  const fd=h("input",{type:"file",multiple:true,webkitdirectory:true,style:"display:none",onchange:async e=>{const n=await Lib.add([...e.target.files]);e.target.value="";OS.notify({title:"Music",body:n+" song"+(n===1?"":"s")+" added from folder.",icon:"music",sound:false,timeout:3000});}});
  w.addMusic=()=>fi.click();w.newPlaylist=()=>newPl();
  w.tools.append(h("button",{class:"btn",onclick:()=>fi.click(),id:"mu-add"},"Add Music…"),h("button",{class:"btn",title:"Add a folder",onclick:()=>fd.click()},"Folder…"),fi,fd);
  w.onopen=o=>{if(o&&o.search)go("results:"+o.search);};
  const backB=h("button",{class:"ib",html:Icons.sym("back",16,1.8),onclick:()=>{if(hist.length){view=hist.pop();render(true);}}});w.custom.append(backB);
  const ctitle=h("div",{class:"title",style:"font-weight:700"},"Music");w.custom.append(ctitle);
  /* nav */
  const NAV=[["Apple Music",[["search","Search","search"],["home","Home","home"],["grid","New","new"],["radio","Radio","radio"]]],["Library",[["clock","Recently Added","recent"],["mic","Artists","artists"],["album","Albums","albums"],["note","Songs","songs"],["dl","Downloaded","downloaded"]]]];
  function nav(){
    const el=$("#mu-nav",side)||side.querySelector(".set-list");el.innerHTML="";
    NAV.forEach(([t,items])=>{el.append(h("h5",{class:"mu-sec"},t));items.forEach(([ic,l,v])=>el.append(h("div",{class:"mu-it"+(view===v?" sel":""),"data-v":v,onclick:()=>go(v)},h("i",{html:ico(ic)}),l)));});
    el.append(h("h5",{class:"mu-sec"},"Playlists"));
    [["list","All Playlists","playlists"],["star","Favorite Songs","favs"]].forEach(([ic,l,v])=>el.append(h("div",{class:"mu-it"+(view===v?" sel":""),"data-v":v,onclick:()=>go(v)},h("i",{html:ico(ic)}),l)));
    PL.all().forEach(p=>{const r=h("div",{class:"mu-it"+(view==="pl:"+p.id?" sel":""),"data-v":"pl:"+p.id,onclick:()=>go("pl:"+p.id),ondblclick:()=>rename(p)},h("i",{html:ico("list")}),p.name);
      r.addEventListener("dragover",e=>{e.preventDefault();r.classList.add("drop");});r.addEventListener("dragleave",()=>r.classList.remove("drop"));
      r.addEventListener("drop",e=>{e.preventDefault();r.classList.remove("drop");try{const t=JSON.parse(e.dataTransfer.getData("text/mw-track"));PL.add(p.id,t);OS.notify({title:"Added to "+p.name,body:t.title,icon:"music",sound:false,timeout:2000});}catch(err){}});
      el.append(r);});
  }
  function go(v){if(v!==view)hist.push(view);view=v;render(true);}
  function newPl(){const n=prompt("Name for the new playlist:","New Playlist");if(n===null)return;const p=PL.create(n.trim()||"New Playlist");go("pl:"+p.id);}
  function rename(p){const n=prompt("Rename playlist:",p.name);if(n&&n.trim()){const l=PL.all();l.find(x=>x.id===p.id).name=n.trim();PL.save(l);render();}}
  /* track menu */
  function trackMenu(e,t,ctx){
    e.stopPropagation();const pls=PL.all();
    OS.showMenu(null,[{label:"Play Next",fn:()=>Player.enqueue(t,true)},{label:"Add to Queue",fn:()=>Player.enqueue(t)},"-",{label:PL.isFav(t)?"Remove from Favorites":"Favorite",fn:()=>{PL.toggleFav(t);render();}},
      {label:"Add to Playlist",sub:pls.length?pls.map(p=>({label:p.name,fn:()=>{PL.add(p.id,t);OS.notify({title:"Added to "+p.name,body:t.title,icon:"music",sound:false,timeout:2000});}})):[{label:"No playlists yet",disabled:true}]},
      ...(t.local?["-",{label:"Delete from Library",fn:()=>Lib.remove(t.id)}]:[]),
      ...(ctx&&ctx.pl?["-",{label:"Remove from Playlist",fn:()=>{const l=PL.all(),p=l.find(x=>x.id===ctx.pl);p.tracks=p.tracks.filter(x=>x.id!==t.id);PL.save(l);render();}}]:[])],{x:e.clientX,y:e.clientY});
  }
  /* components */
  function rows(list,o){
    o=o||{};const box=h("div",{class:"mu-list"});
    list.forEach((t0,i)=>{const t=resolve(t0);
      const r=h("div",{class:"mu-row"+(Player.cur&&Player.cur.id===t.id?" now":""),draggable:"true",ondblclick:()=>Player.playQueue(list.map(resolve),i)},
        h("span",{class:"n"},o.numbered?String(i+1):""),(o.noart?null:artEl(t,"sm")),h("div",{class:"tt"},h("b",null,t.title),h("small",null,t.artist+(o.album?"":(t.album?" — "+t.album:"")))),
        t.preview?h("em",{class:"pv"},"Preview"):null,h("span",{class:"d"},fmt(t.dur||t.fullDur)),
        h("button",{class:"btn mu-dots",title:"More",onclick:e=>trackMenu(e,t,o)},"…"));
      r.addEventListener("click",e=>{if(e.target.closest(".mu-dots"))return;$$(".mu-row",box).forEach(x=>x.classList.remove("sel"));r.classList.add("sel");});
      r.addEventListener("dragstart",e=>{e.dataTransfer.setData("text/mw-track",JSON.stringify(slim(t)));});
      box.append(r);});
    return box;
  }
  const empty=(msg,btn)=>h("div",{class:"empty"},msg,btn?h("div",{style:"margin-top:12px"},btn):null);
  const addBtn=()=>h("button",{class:"btn primary",onclick:()=>fi.click()},"Add Music…");
  const title=t=>h("h1",{class:"mu-h1"},t);
  const sq=(t,fn,big)=>h("div",{class:"mu-sq"+(big?" big":""),onclick:fn},artEl(t),h("b",null,t.title),h("small",null,t.artist));
  const strip=(t,items)=>h("div",{class:"mu-strip-w"},h("h2",{class:"mu-h2"},t,h("span",{class:"chev"}," ›")),h("div",{class:"mu-strip"},items));
  async function safe(p,el,msg){try{return await p;}catch(e){el.innerHTML="";el.append(empty(msg||"Couldn’t reach the iTunes catalog. Check your connection."));return null;}}
  /* views */
  const V={};
  V.home=async()=>{
    const f=document.createDocumentFragment();f.append(title("Home"));
    const picks=h("div",{class:"mu-strip"},h("div",{class:"muted",style:"padding:10px"},"Loading…")),rec=h("div",{class:"mu-strip"});
    f.append(h("div",{class:"mu-strip-w"},h("h2",{class:"mu-h2"},"Top Picks for You"),picks),h("div",{class:"mu-strip-w"},h("h2",{class:"mu-h2"},"Recently Played",h("span",{class:"chev"}," ›")),rec));
    const hist=JSON.parse(localStorage.getItem("mw.history")||"[]");
    if(hist.length){hist.slice(0,10).forEach(t=>rec.append(sq(resolve(t),()=>Player.playQueue(hist.map(resolve),hist.indexOf(t)))));}
    ITunes.chart("albums",12).then(a=>{picks.innerHTML="";a.forEach(x=>picks.append(h("div",{class:"mu-pick",onclick:()=>go("album:"+x.id)},h("div",{class:"mu-pa",style:"background-image:url("+x.art+")"}),h("b",null,x.title),h("small",null,x.artist))));
      if(!hist.length){ITunes.chart("songs",10).then(s=>ITunes.lookupSong(s.map(x=>x.id).join(",")).then(ts=>{ts.forEach((t,i)=>rec.append(sq(t,()=>Player.playQueue(ts,i))));})).catch(()=>{});}
    }).catch(()=>{picks.innerHTML="";picks.append(empty("Couldn’t reach the iTunes catalog. Check your connection."));});
    if(Lib.tracks.length)f.append(strip("From Your Library",Lib.tracks.slice(-10).reverse().map((t,i,a)=>sq(t,()=>Player.playQueue(a,i)))));
    return f;};
  V.search=()=>{const f=document.createDocumentFragment();f.append(title("Search"),h("h2",{class:"mu-h2"},"Browse Categories"),h("div",{class:"mu-cats"},CATS.map(([n,c])=>h("div",{class:"mu-cat",style:"background:linear-gradient(135deg,"+c+","+c+"aa)",onclick:()=>go("results:"+n)},n))));return f;};
  V.new=async()=>{const f=document.createDocumentFragment();f.append(title("New"));const g=h("div",{class:"mu-strip wrap"});f.append(g);const a=await safe(ITunes.chart("albums",25),g);if(a)a.forEach(x=>g.append(h("div",{class:"mu-pick",onclick:()=>go("album:"+x.id)},h("div",{class:"mu-pa",style:"background-image:url("+x.art+")"}),h("b",null,x.title),h("small",null,x.artist))));return f;};
  V.radio=()=>{const f=document.createDocumentFragment();f.append(title("Radio"),h("div",{class:"mu-cats"},["Hits","Pop","Rock","Hip-Hop","Country","Dance"].map((n,i)=>h("div",{class:"mu-cat",style:"background:linear-gradient(135deg,"+CATS[i][1]+","+CATS[i][1]+"aa)",onclick:async()=>{const l=await ITunes.songs(n,25).catch(()=>[]);if(l.length)Player.playQueue(l.sort(()=>Math.random()-.5),0);}},n+" Radio"))));return f;};
  V.results=async(q)=>{const f=document.createDocumentFragment();f.append(title(q));const sl=h("div"),al=h("div");f.append(h("h2",{class:"mu-h2"},"Songs · Preview"),sl,h("h2",{class:"mu-h2"},"Albums"),al);
    const loc=Lib.search(q);if(loc.length)sl.append(rows(loc));
    const s=await safe(ITunes.songs(q,25),sl);if(s){sl.append(rows(s));}
    ITunes.albums(q,12).then(a=>{const st=h("div",{class:"mu-strip"});a.forEach(x=>st.append(h("div",{class:"mu-pick sm",onclick:()=>go("album:"+x.id)},h("div",{class:"mu-pa",style:"background-image:url("+x.art+")"}),h("b",null,x.title),h("small",null,x.artist))));al.append(st);}).catch(()=>{});return f;};
  V.recent=()=>{const f=document.createDocumentFragment();f.append(title("Recently Added"));const l=Lib.tracks.slice().sort((a,b)=>b.added-a.added);f.append(l.length?rows(l):empty("No songs yet. Add music from this computer.",addBtn()));return f;};
  V.songs=()=>{const f=document.createDocumentFragment();f.append(title("Songs"));const l=Lib.tracks.slice().sort((a,b)=>a.title.localeCompare(b.title));f.append(l.length?rows(l):empty("Your library is empty. Add MP3, M4A, WAV or FLAC files.",addBtn()));return f;};
  V.downloaded=()=>{const f=document.createDocumentFragment();f.append(title("Downloaded"),h("p",{class:"muted"},"Songs stored in this browser (IndexedDB) and available offline."));f.append(Lib.tracks.length?rows(Lib.tracks):empty("Nothing downloaded yet.",addBtn()));return f;};
  const groupBy=(k)=>{const m=new Map();Lib.tracks.forEach(t=>{const n=t[k]||"Unknown";if(!m.has(n))m.set(n,[]);m.get(n).push(t);});return m;};
  V.albums=()=>{const f=document.createDocumentFragment();f.append(title("Albums"));const m=groupBy("album");if(!m.size)f.append(empty("No albums yet.",addBtn()));const g=h("div",{class:"mu-strip wrap"});m.forEach((l,n)=>g.append(h("div",{class:"mu-pick sm",onclick:()=>go("lalbum:"+n)},artEl(l[0],"sq"),h("b",null,n),h("small",null,l[0].artist))));f.append(g);return f;};
  V.artists=()=>{const f=document.createDocumentFragment();f.append(title("Artists"));const m=groupBy("artist");if(!m.size)f.append(empty("No artists yet.",addBtn()));const g=h("div",{class:"mu-strip wrap"});m.forEach((l,n)=>g.append(h("div",{class:"mu-pick sm",onclick:()=>go("lartist:"+n)},artEl(l[0],"sq round"),h("b",null,n),h("small",null,l.length+" song"+(l.length>1?"s":"")))));f.append(g);return f;};
  V.favs=()=>{const f=document.createDocumentFragment();f.append(title("Favorite Songs"));const l=PL.favs();f.append(l.length?rows(l):empty("Favorite songs with ♡ from the … menu or the player."));return f;};
  V.playlists=()=>{const f=document.createDocumentFragment();f.append(title("Playlists"),h("button",{class:"btn primary",onclick:newPl},"New Playlist"));const g=h("div",{class:"mu-strip wrap",style:"margin-top:16px"});PL.all().forEach(p=>g.append(h("div",{class:"mu-pick sm",onclick:()=>go("pl:"+p.id)},artEl(resolve(p.tracks[0]||{}),"sq"),h("b",null,p.name),h("small",null,p.tracks.length+" songs"))));f.append(g);return f;};
  V.pl=(id)=>{const p=PL.all().find(x=>x.id===id);const f=document.createDocumentFragment();if(!p){f.append(empty("Playlist not found."));return f;}
    f.append(h("div",{class:"mu-albhead"},artEl(resolve(p.tracks[0]||{}),"huge"),h("div",null,h("h1",{class:"mu-h1"},p.name),h("small",{class:"muted"},p.tracks.length+" songs"),h("div",{class:"mu-btns"},playBtns(p.tracks.map(resolve)),h("button",{class:"btn",onclick:()=>rename(p)},"Rename"),h("button",{class:"btn red",onclick:()=>{PL.save(PL.all().filter(x=>x.id!==id));go("playlists");}},"Delete")))));
    f.append(p.tracks.length?rows(p.tracks,{pl:id,numbered:true}):empty("Add songs with the … menu or drag them onto this playlist in the sidebar."));return f;};
  function playBtns(list){return [h("button",{class:"btn mu-play",onclick:()=>list.length&&Player.playQueue(list,0)},"▶ Play"),h("button",{class:"btn mu-play2",onclick:()=>{if(list.length){Player.shuffle=true;Player.playQueue(list.slice(),Math.floor(Math.random()*list.length));}}},"⇄ Shuffle")];}
  async function albumPage(f,al,tracks){
    const head=h("div",{class:"mu-albhead"},artEl(al,"huge"),h("div",null,h("h1",{class:"mu-h1"},al.title),h("div",{class:"mu-artist"},al.artist),h("small",{class:"muted"},[al.genre,al.year].filter(Boolean).join(" · ")),h("div",{class:"mu-btns"},playBtns(tracks))));
    f.append(head,rows(tracks,{numbered:true,album:true,noart:true}));
    if(al.art){const c=await dominant(al.art);if(c)main.style.background="linear-gradient(180deg,rgba("+c.join(",")+",.42),#fff 420px)";}
  }
  V.album=async(id)=>{const f=document.createDocumentFragment();const box=h("div");f.append(box);const r=await safe(ITunes.album(id),box);if(r&&r.album)await albumPage(box,r.album,r.tracks);return f;};
  V.lalbum=(n)=>{const f=document.createDocumentFragment();const l=Lib.tracks.filter(t=>t.album===n);albumPage(f,{title:n,artist:l[0]?l[0].artist:"",genre:l[0]&&l[0].genre,year:l[0]&&l[0].year,art:l[0]&&l[0].art},l);return f;};
  V.lartist=(n)=>{const f=document.createDocumentFragment();f.append(title(n),rows(Lib.tracks.filter(t=>t.artist===n)));return f;};
  async function render(keep){
    const [k,...r]=view.split(":");const arg=r.join(":");
    main.style.background="";main.scrollTop=0;main.innerHTML="";nav();
    ctitle.textContent="Music";
    const fn=V[k]||V.home;const out=await fn(arg);if(out)main.append(out);
  }
  Lib.on(()=>{if(w.el.isConnected&&["recent","songs","albums","artists","downloaded"].includes(view.split(":")[0]))render();});
  OS.on("profile",()=>{const u=$(".mu-uname",side);if(u)u.textContent=OS.userName();});
  /* mini player */
  const mp={shuf:h("button",{class:"mb2",title:"Shuffle",html:OS.glyph("prev",1)}),};
  const art=h("div",{class:"mu-mart"}),ttl=h("b"),sub=h("small"),bar=h("input",{type:"range",min:0,max:1000,value:0,class:"mu-bar"}),tm=h("small",{class:"mu-time"},"0:00");
  const B=(svg,title,fn,cls)=>h("button",{class:"mb2 "+(cls||""),title,html:svg,onclick:fn});
  const shuf=B('<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h3c5 0 7 10 12 10h3M3 17h3c1.800 0 3.200-1 4.300-2.400M21 7h-3c-1.800 0-3.200 1-4.300 2.400M18 4l3 3-3 3M18 14l3 3-3 3"/></svg>',"Shuffle",()=>{Player.shuffle=!Player.shuffle;upd();});
  const rep=B('<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/></svg>',"Repeat",()=>{Player.repeat=Player.repeat==="off"?"all":Player.repeat==="all"?"one":"off";upd();});
  const prev=B(OS.glyph("prev",19),"Previous",()=>Player.prev()),next=B(OS.glyph("next",19),"Next",()=>Player.next());
  const pp=B(OS.glyph("play",22),"Play/Pause",()=>{if(Player.cur)Player.toggle();else if(Lib.tracks.length)Player.playQueue(Lib.tracks,0);else go("home");},"pp");
  const vol=h("input",{type:"range",min:0,max:100,value:S.volume,class:"mu-vol",title:"Volume",oninput:e=>OS.setVolume(+e.target.value)});
  const dots=B("…","More",e=>{if(Player.cur)trackMenu(e,Player.cur);},"txt"),lyr=B('<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5h16v11H9l-5 4z"/></svg>',"Lyrics",()=>OS.notify({title:"Lyrics",body:"Lyrics aren’t available for previews or local files.",icon:"music",sound:false,timeout:2500})),
   que=B('<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h9"/></svg>',"Up Next",e=>{OS.popover(e.currentTarget,"queue-pop",[h("div",{class:"pp-head"},h("b",null,"Up Next")),...Player.queue.slice(Math.max(0,Player.idx)).slice(0,30).map((t,i)=>h("div",{class:"pp-item",onclick:()=>{Player.idx=Player.idx+i;Player.start();}},t.title+" — "+t.artist)),(Player.queue.length?null:h("div",{class:"pp-sec"},"Nothing queued"))]);},"") ,
   air=B(OS.glyph("airplay",17),"AirPlay",()=>OS.notify({title:"AirPlay",body:"No AirPlay devices found.",icon:"music",sound:false,timeout:2200}));
  const mini=h("div",{class:"mu-mini glass"},h("div",{class:"mm-l"},shuf,prev,pp,next,rep),h("div",{class:"mm-c"},art,h("div",{class:"mm-t"},ttl,sub,h("div",{class:"mm-p"},bar,tm))),h("div",{class:"mm-r"},dots,lyr,que,air,vol));
  stage.append(mini);
  bar.addEventListener("input",()=>{const a=Player.audio;if(a.duration)Player.seek(a.duration*bar.value/1000);});
  function upd(){
    if(!mini.isConnected)return;const t=Player.cur;
    ttl.textContent=t?t.title:"Not Playing";sub.textContent=t?(t.artist+(t.album?" — "+t.album:"")+(t.preview?" · Preview":"")):"Choose a song";
    art.style.backgroundImage=t&&t.art?"url("+t.art+")":"";pp.innerHTML=OS.glyph(Player.playing?"pause":"play",22);
    shuf.classList.toggle("on",Player.shuffle);rep.classList.toggle("on",Player.repeat!=="off");rep.title="Repeat: "+Player.repeat;
    const a=Player.audio;if(a.duration&&document.activeElement!==bar)bar.value=Math.round(a.currentTime/a.duration*1000);tm.textContent=fmt(a.currentTime)+" / "+fmt(a.duration||0);
    bar.style.setProperty("--p",(bar.value/10)+"%");
    $$(".mu-row",main).forEach(r=>{});
  }
  Player.on(()=>upd());OS.on("volume",()=>{vol.value=S.volume;});
  upd();render();
 }});
})();
