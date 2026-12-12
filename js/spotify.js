/* Spotify: "Web Player" (open.spotify.com through the Scramjet proxy frame) and "Player" (official embed + iFrame API). */
(function(){
const FEATURED=[["Today's Top Hits","37i9dQZF1DXcBWIGoYBM5M"],["RapCaviar","37i9dQZF1DX0XUsuxWHRQd"],["Rock Classics","37i9dQZF1DWXRqgorJj26U"],["Hot Country","37i9dQZF1DX1lVhptIYRda"],["All Out 2010s","37i9dQZF1DX5Ejj0EkURtP"],["Chill Hits","37i9dQZF1DX4WYpdgoIcn6"]];
function parse(s){
  s=String(s||"").trim();let m;
  if((m=s.match(/^spotify:(track|album|playlist|artist|episode|show):([A-Za-z0-9]+)/)))return{type:m[1],id:m[2]};
  if((m=s.match(/open\.spotify\.com\/(?:embed\/)?(?:intl-[a-z-]+\/)?(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]+)/)))return{type:m[1],id:m[2]};
  return null;
}
const uriOf=p=>"spotify:"+p.type+":"+p.id, urlOf=p=>"https://open.spotify.com/"+p.type+"/"+p.id;
const meta={};
async function oembed(p){
  const key=p.type+p.id;if(meta[key])return meta[key];
  const u="https://open.spotify.com/oembed?url="+encodeURIComponent(urlOf(p));
  let j=null;try{const r=await fetch(u);if(r.ok)j=await r.json();}catch(e){}
  if(!j&&/^https?:$/.test(location.protocol)){try{const r=await fetch("/api/proxy-json?u="+encodeURIComponent(u));if(r.ok)j=await r.json();}catch(e){}}
  meta[key]=j?{title:j.title,thumb:j.thumbnail_url}:{title:p.type[0].toUpperCase()+p.type.slice(1)+" "+p.id.slice(0,6),thumb:""};
  return meta[key];
}
/* shared controller state (survives window close so Control Center keeps working) */
const SP={api:null,ctrl:null,cur:null,playing:false,pos:0,dur:0,loading:null,host:null};
function loadApi(){
  if(SP.api)return Promise.resolve(SP.api);
  if(SP.loading)return SP.loading;
  SP.loading=new Promise((res,rej)=>{
    window.onSpotifyIframeApiReady=api=>{SP.api=api;res(api);};
    const s=document.createElement("script");s.src="https://open.spotify.com/embed/iframe-api/v1";s.async=true;s.onerror=()=>{SP.loading=null;rej(new Error("Couldn't load the Spotify iFrame API"));};document.head.append(s);
    setTimeout(()=>{if(!SP.api){SP.loading=null;rej(new Error("Spotify iFrame API timed out"));}},15000);
  });
  return SP.loading;
}
async function embed(host,p,autoplay){
  const api=await loadApi();SP.cur=Object.assign({},p);oembed(p).then(m=>{SP.cur.title=m.title;SP.cur.thumb=m.thumb;Media.emit();});
  if(SP.ctrl&&SP.host===host&&host.isConnected){SP.ctrl.loadUri(uriOf(p));if(autoplay)setTimeout(()=>SP.ctrl.play(),400);return;}
  host.innerHTML="";const slot=h("div");host.append(slot);
  await new Promise(res=>api.createController(slot,{uri:uriOf(p),width:"100%",height:Math.max(352,host.clientHeight-4)},c=>{
    SP.ctrl=c;SP.host=host;
    c.addListener("playback_update",e=>{const d=e.data||{};const was=SP.playing;SP.playing=!d.isPaused&&!d.isBuffering||(!d.isPaused);SP.pos=d.position||0;SP.dur=d.duration||0;if(SP.playing&&!was)Media.claim("spotify");else Media.emit();});
    c.addListener("ready",()=>{if(autoplay)c.play();});
    res();}));
}
Media.register("spotify",{
  info(){return SP.cur?{title:SP.cur.title||"Spotify",artist:"Spotify",art:SP.cur.thumb,source:"Spotify"}:null;},
  playing:()=>SP.playing,pause:()=>{if(SP.ctrl)SP.ctrl.pause();SP.playing=false;},resume:()=>{if(SP.ctrl)SP.ctrl.resume();},toggle:()=>{if(SP.ctrl)SP.ctrl.togglePlay();else WM.open("spotify");},next:()=>{},prev:()=>{if(SP.ctrl)SP.ctrl.seek(0);}});
window.SpotifyApp={state:SP,parse,oembed};

WM.register({id:"spotify",name:"Spotify",w:1020,h:680,toolbar:true,mount(w,opts){
  let mode=Store.get("spotifyMode","player");
  const bW=h("button",{class:"sg-b",onclick:()=>set("web")},"Web Player"),bP=h("button",{class:"sg-b",onclick:()=>set("player")},"Player");
  const seg=h("div",{class:"seg sg"},bW,bP);
  w.custom.style.justifyContent="center";w.custom.append(seg);
  const body=h("div",{class:"sp-body"});w.body.style.flexDirection="column";w.body.append(body);
  const onMsg=e=>{const d=e.data;if(!d||d.mw!==true||d.tab!=="sp")return;if(d.type==="url"&&urlLbl)urlLbl.textContent=d.url;if(d.type==="error")note.textContent="Proxy error: "+d.message;};
  addEventListener("message",onMsg);w.onclose=()=>removeEventListener("message",onMsg);
  let urlLbl=null,note=null;
  function set(m){mode=m;Store.set("spotifyMode",m);render();}
  function render(){
    bW.classList.toggle("on",mode==="web");bP.classList.toggle("on",mode==="player");body.innerHTML="";
    if(mode==="web")web();else player();
  }
  /* ---- Web Player (through Scramjet) ---- */
  async function web(){
    urlLbl=h("span",{class:"sp-url"},"https://open.spotify.com/");
    note=h("div",{class:"sp-note"},h("span",null,"Playback through the proxy is blocked by Spotify's DRM. Use Player mode."),h("button",{class:"btn",onclick:()=>set("player")},"Use Player"));
    const view=h("div",{class:"sp-view"});
    body.append(h("div",{class:"sp-bar"},urlLbl),view,note);
    await SafariProxy.check().catch(()=>{});
    let f;
    if(SafariProxy.state.ok){const b=SafariProxy.state.base||location.origin;f=h("iframe",{allow:"fullscreen; clipboard-write; autoplay; encrypted-media",referrerpolicy:"no-referrer",src:b+"/proxy-frame.html?url="+encodeURIComponent("https://open.spotify.com/")+"#sp"});}
    else{f=h("iframe",{allow:"autoplay; encrypted-media",src:"https://open.spotify.com/"});note.firstChild.textContent="Proxy server not connected, so Spotify can't be framed here. Start the server (npm start) or use Player mode.";}
    view.append(f);
  }
  /* ---- Player (official embed + iFrame API) ---- */
  function player(){
    const links=()=>Store.get("spotifyLinks",[]);
    const inp=h("input",{class:"input",placeholder:"Paste a Spotify link or URI (track, album, playlist, artist, episode)",spellcheck:"false"});
    const err=h("small",{style:"color:#d70015;display:none"},"That doesn't look like a Spotify link.");
    const go=h("button",{class:"btn primary",onclick:()=>load(inp.value,true)},"Load");
    inp.addEventListener("keydown",e=>{if(e.key==="Enter")load(inp.value,true);});
    const host=h("div",{class:"sp-embed"},h("div",{class:"empty"},"Choose a playlist or paste a link to start listening."));
    const feat=h("div",{class:"sp-grid"}),mine=h("div",{class:"sp-grid"});
    const left=h("div",{class:"sp-left"},h("div",{class:"row",style:"gap:8px"},inp,go),err,
      h("p",{class:"muted",style:"font-size:12px;margin:6px 0 12px;line-height:1.4"},"Log in to Spotify in this browser for full tracks; otherwise the embed plays 30-second previews."),
      h("h4",{class:"sp-h"},"Featured"),feat,h("h4",{class:"sp-h"},"My Links"),mine);
    body.append(h("div",{class:"sp-split"},left,host));
    function card(p,label){
      const c=h("div",{class:"sp-card",title:label||"",onclick:()=>load(urlOf(p),true,true)},h("div",{class:"sp-art"}),h("b",null,label||"…"),h("small",null,p.type));
      oembed(p).then(m=>{if(m.thumb)c.firstChild.style.backgroundImage="url("+m.thumb+")";c.children[1].textContent=m.title||label||p.id;});
      return c;}
    FEATURED.forEach(([n,id])=>feat.append(card({type:"playlist",id},n)));
    function drawMine(){mine.innerHTML="";const l=links();if(!l.length)mine.append(h("small",{class:"muted"},"Links you paste are saved here."));l.forEach(p=>{const c=card(p);const x=h("span",{class:"sp-x",title:"Remove",onclick:e=>{e.stopPropagation();Store.set("spotifyLinks",links().filter(y=>y.id!==p.id));drawMine();}},"✕");c.append(x);mine.append(c);});}
    drawMine();
    function load(s,save,noSave){
      const p=parse(s);if(!p){err.style.display="";return;}err.style.display="none";
      if(save&&!noSave&&!links().some(y=>y.id===p.id))Store.set("spotifyLinks",[p].concat(links()).slice(0,24)),drawMine();
      embed(host,p,true).catch(e=>{host.innerHTML="";host.append(h("div",{class:"empty"},"The Spotify player couldn't load ("+e.message+"). Check your connection."));});
    }
    w.loadLink=load;
    if(SP.cur&&SP.ctrl&&SP.host&&!SP.host.isConnected){embed(host,SP.cur,false).catch(()=>{});}
  }
  w.onopen=o=>{if(o&&o.link){mode="player";render();w.loadLink&&w.loadLink(o.link,true);}};
  render();
  if(opts&&opts.link){mode="player";render();w.loadLink(opts.link,true);}
}});
})();
