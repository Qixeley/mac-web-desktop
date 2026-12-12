/* Shared services: IndexedDB, global now-playing registry (Media), audio engine (Player), iTunes Search API client. */
(function(){
/* ---------- IndexedDB ---------- */
const DB={_p:null,
  open(){if(!this._p)this._p=new Promise((res,rej)=>{const q=indexedDB.open("macweb",2);q.onupgradeneeded=()=>{const d=q.result;["tracks","wallpapers","photos"].forEach(s=>{if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:"id"});});};q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});return this._p;},
  async tx(store,mode,fn){const d=await this.open();return new Promise((res,rej)=>{const t=d.transaction(store,mode),s=t.objectStore(store);const r=fn(s);t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error);});},
  /* Blobs are stored as ArrayBuffers: some engines (e.g. WebKit in ephemeral/private mode) cannot put Blob/File values in IndexedDB. */
  async enc(v){if(v&&v.blob instanceof Blob){const c=Object.assign({},v);c.bbuf=await v.blob.arrayBuffer();c.btype=v.blob.type||"";delete c.blob;return c;}return v;},
  dec(v){if(v&&v.bbuf){const c=Object.assign({},v);c.blob=new Blob([c.bbuf],{type:c.btype||""});delete c.bbuf;return c;}return v;},
  async put(s,v){v=await this.enc(v);return this.tx(s,"readwrite",o=>o.put(v));},async get(s,k){return this.dec(await this.tx(s,"readonly",o=>o.get(k)));},async all(s){return (await this.tx(s,"readonly",o=>o.getAll())).map(x=>this.dec(x));},del(s,k){return this.tx(s,"readwrite",o=>o.delete(k));}
};
window.DB=DB;

/* ---------- Media: one "now playing" registry shared by Music, Spotify, Control Center, menu bar, media keys ---------- */
const Media={sources:{},active:null,subs:[],
  register(id,api){this.sources[id]=api;},
  on(f){this.subs.push(f);},
  emit(){this.subs.forEach(f=>{try{f();}catch(e){}});},
  claim(id){this.active=id;Object.keys(this.sources).forEach(k=>{const s=this.sources[k];if(k!==id&&s.playing&&s.playing()){try{s.pause();}catch(e){}}});this.emit();},
  cur(){return this.sources[this.active]||null;},
  info(){const s=this.cur();return s&&s.info?s.info():null;},
  playing(){const s=this.cur();return !!(s&&s.playing&&s.playing());},
  toggle(){const s=this.cur();if(s)s.toggle();else if(window.WM)WM.open("music");},
  next(){const s=this.cur();if(s&&s.next)s.next();},
  prev(){const s=this.cur();if(s&&s.prev)s.prev();}
};
window.Media=Media;

/* ---------- Player: queue, shuffle, repeat, seek, volume ---------- */
const A=new Audio();A.preload="auto";
const vol=()=>((window.OS&&OS.settings?OS.settings.volume:70)/100);
const P={audio:A,queue:[],idx:-1,shuffle:false,repeat:"off",subs:[],err:"",
  get cur(){return this.queue[this.idx]||null;},
  on(f){this.subs.push(f);},emit(t){this.subs.forEach(f=>{try{f(t);}catch(e){}});Media.emit();},
  get playing(){return !A.paused&&!A.ended&&!!A.src;},
  async urlFor(t){
    if(t.local){if(t._url)return t._url;const rec=await DB.get("tracks",t.id);if(!rec)return null;t._url=URL.createObjectURL(rec.blob);return t._url;}
    return t.src;
  },
  async playQueue(list,i){this.queue=list.slice();this.idx=i||0;return this.start();},
  async start(){
    const t=this.cur;if(!t)return;Media.claim("music");this.err="";
    const u=await this.urlFor(t);if(!u){this.err="Track unavailable";this.emit("state");return;}
    A.src=u;A.volume=vol();
    this.emit("track");this.session();this.hist(t);
    if(window.OS&&OS.notify&&!(OS.settings&&OS.settings.dnd))OS.notify({title:t.title,body:t.artist+(t.album?" — "+t.album:""),icon:"music",sound:false,timeout:3500});
    try{await A.play();}catch(e){this.err=String(e&&e.message||e);this.emit("state");}
  },
  hist(t){try{const h=JSON.parse(localStorage.getItem("mw.history")||"[]").filter(x=>x.id!==t.id);const c=Object.assign({},t);delete c._url;h.unshift(c);localStorage.setItem("mw.history",JSON.stringify(h.slice(0,20)));}catch(e){}},
  toggle(){if(!A.src){return;}A.paused?A.play().catch(()=>{}):A.pause();},
  pause(){A.pause();},resume(){if(A.src)A.play().catch(()=>{});},
  next(auto){
    if(!this.queue.length)return;
    if(this.repeat==="one"&&auto){A.currentTime=0;A.play().catch(()=>{});return;}
    let n=this.idx+1;
    if(this.shuffle&&this.queue.length>1){do{n=Math.floor(Math.random()*this.queue.length);}while(n===this.idx);}
    if(n>=this.queue.length){if(this.repeat==="all")n=0;else{A.pause();A.currentTime=0;this.emit("state");return;}}
    this.idx=n;this.start();
  },
  prev(){if(A.currentTime>3||this.idx<=0){A.currentTime=0;return;}this.idx--;this.start();},
  seek(t){if(isFinite(t))A.currentTime=t;},
  setVolume(v){A.volume=Math.max(0,Math.min(1,v/100));},
  enqueue(t,next){if(!this.queue.length){this.playQueue([t],0);return;}if(next)this.queue.splice(this.idx+1,0,t);else this.queue.push(t);this.emit("queue");},
  session(){
    if(!("mediaSession" in navigator))return;const t=this.cur;if(!t)return;
    try{navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist,album:t.album||"",artwork:t.art?[{src:t.art,sizes:"600x600"}]:[]});}catch(e){}
  }
};
A.addEventListener("play",()=>{Media.active="music";P.emit("state");if("mediaSession" in navigator)navigator.mediaSession.playbackState="playing";});
A.addEventListener("pause",()=>{P.emit("state");if("mediaSession" in navigator)navigator.mediaSession.playbackState="paused";});
A.addEventListener("ended",()=>P.next(true));
A.addEventListener("timeupdate",()=>P.emit("time"));
A.addEventListener("loadedmetadata",()=>P.emit("state"));
A.addEventListener("error",()=>{P.err="This preview can't be played in this browser.";P.emit("state");});
window.Player=P;
if("mediaSession" in navigator){
  const set=(a,f)=>{try{navigator.mediaSession.setActionHandler(a,f);}catch(e){}};
  set("play",()=>{const s=Media.cur();if(s&&s.resume)s.resume();else Media.toggle();});set("pause",()=>{const s=Media.cur();if(s&&s.pause)s.pause();});
  set("previoustrack",()=>Media.prev());set("nexttrack",()=>Media.next());
  set("seekto",d=>{if(d&&d.seekTime!=null)P.seek(d.seekTime);});
}
Media.register("music",{
  info(){const t=P.cur;return t?{title:t.title,artist:t.artist,art:t.art,source:"Music"}:null;},
  playing:()=>P.playing,pause:()=>P.pause(),resume:()=>P.resume(),toggle:()=>{if(P.cur)P.toggle();else WM.open("music");},next:()=>P.next(),prev:()=>P.prev()});
Media.active="music";

/* ---------- iTunes Search API (30-second previews) ---------- */
const jsonp=url=>new Promise((res,rej)=>{const cb="itcb"+Math.random().toString(36).slice(2);const s=document.createElement("script");const to=setTimeout(()=>{cleanup();rej(new Error("jsonp timeout"));},12000);function cleanup(){clearTimeout(to);delete window[cb];s.remove();}
  window[cb]=d=>{cleanup();res(d);};s.onerror=()=>{cleanup();rej(new Error("jsonp error"));};s.src=url+(url.includes("?")?"&":"?")+"callback="+cb;document.head.append(s);});
async function getJSON(url){
  const direct=()=>fetch(url).then(r=>{if(!r.ok)throw 0;return r.json();});
  const viaServer=()=>(/^https?:$/.test(location.protocol)?fetch("/api/proxy-json?u="+encodeURIComponent(url)).then(r=>{if(!r.ok)throw 0;return r.json();}):Promise.reject());
  const tries=[
    ...(/rss\.marketingtools/.test(url)?[viaServer,direct]:[direct,viaServer]),
    ()=>(/itunes\.apple\.com/.test(url)?jsonp(url):Promise.reject())];
  let last;for(const t of tries){try{return await t();}catch(e){last=e;}}
  throw last||new Error("network");
}
const art=(u,s)=>u?u.replace(/\/\d+x\d+(bb)?(-\d+)?\.(jpg|png|webp)$/,"/"+(s||600)+"x"+(s||600)+"bb.jpg"):"";
const fromSong=r=>({id:"it:"+r.trackId,title:r.trackName,artist:r.artistName,album:r.collectionName||"",albumId:r.collectionId,art:art(r.artworkUrl100,600),src:r.previewUrl,dur:30,fullDur:(r.trackTimeMillis||0)/1000,genre:r.primaryGenreName,year:(r.releaseDate||"").slice(0,4),trackNo:r.trackNumber,preview:true});
const fromAlbum=r=>({id:r.collectionId,title:r.collectionName,artist:r.artistName,art:art(r.artworkUrl100,600),genre:r.primaryGenreName,year:(r.releaseDate||"").slice(0,4),count:r.trackCount});
const IT={
  art,fromSong,fromAlbum,
  async songs(term,limit){const j=await getJSON("https://itunes.apple.com/search?term="+encodeURIComponent(term)+"&media=music&entity=song&limit="+(limit||25));return j.results.filter(r=>r.previewUrl).map(fromSong);},
  async albums(term,limit){const j=await getJSON("https://itunes.apple.com/search?term="+encodeURIComponent(term)+"&media=music&entity=album&limit="+(limit||25));return j.results.map(fromAlbum);},
  async album(id){const j=await getJSON("https://itunes.apple.com/lookup?id="+id+"&entity=song");const a=j.results.find(r=>r.wrapperType==="collection");return{album:a?fromAlbum(a):null,tracks:j.results.filter(r=>r.wrapperType==="track"&&r.previewUrl).map(fromSong)};},
  async lookupSong(id){const j=await getJSON("https://itunes.apple.com/lookup?id="+id);return j.results.filter(r=>r.previewUrl).map(fromSong);},
  async chart(kind,n){const j=await getJSON("https://rss.marketingtools.apple.com/api/v2/us/music/most-played/"+(n||25)+"/"+kind+".json");return j.feed.results.map(r=>({id:r.id,title:r.name,artist:r.artistName,art:art(r.artworkUrl100,600),genre:(r.genres&&r.genres[0]&&r.genres[0].name)||""}));}
};
IT.getJSON=getJSON;window.ITunes=IT;
})();

/* Screen Time: real usage per day / per app, stored in localStorage "mw.usage" as {"YYYY-MM-DD":{total,apps:{id:seconds}}} */
(function(){
const key=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const U={
  data:Store.get("usage",{}),
  fmt(s){s=Math.round(s);if(s<60)return s+"s";if(s<3600)return Math.floor(s/60)+"m "+(s%60?s%60+"s":"").trim();return Math.floor(s/3600)+"h "+Math.floor((s%3600)/60)+"m";},
  days(n){const out=[],L="SMTWTFS";for(let i=n-1;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=key(d),e=U.data[k]||{total:0,apps:{}};out.push({date:k,letter:L[d.getDay()],label:d.toDateString().slice(0,10),total:e.total,apps:e.apps});}return out;},
  save(){const ks=Object.keys(U.data).sort();while(ks.length>60)delete U.data[ks.shift()];Store.set("usage",U.data);},
  tick(){
    if(document.visibilityState!=="visible"||(window.OS&&OS.asleep))return;
    const k=key(new Date());const e=U.data[k]||(U.data[k]={total:0,apps:{}});
    const f=window.WM&&WM.focused&&!WM.focused.minimized?WM.focused.id:"desktop";
    e.total++;e.apps[f]=(e.apps[f]||0)+1;if(e.total%5===0)U.save();
  }
};
window.Usage=U;
setInterval(()=>U.tick(),1000);
addEventListener("pagehide",()=>U.save());document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")U.save();});
})();
