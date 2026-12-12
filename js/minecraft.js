/* Minecraft Launcher: a launcher UI + game windows that load the bundled single-file Eaglercraft builds (games/minecraft/*.html)
   as same-origin iframes (NOT through the Scramjet proxy), so pointer lock, keyboard focus and fullscreen work. */
(function(){
const VERS=[
  {id:"26.2",label:"26.2 – Latest",file:"26.2.html",size:"77 MB",type:"Release · WASM-GC",desc:"Eaglercraft 26.2 (zeus/master) — the newest build. Large download."},
  {id:"1.12",label:"1.12 WASM",file:"1.12.html",size:"23 MB",type:"Release · WASM-GC",desc:"EaglercraftX 1.12 with WebAssembly GC."},
  {id:"1.8",label:"1.8.8 WASM",file:"1.8.html",size:"17 MB",type:"Release · WASM-GC",desc:"EaglercraftX 1.8.8 with WebAssembly GC."},
  {id:"1.5.2",label:"1.5.2 Classic",file:"1.5.2.html",size:"23 MB",type:"Classic · JavaScript",desc:"Eaglercraft 1.5.2 offline build (no WebAssembly needed)."}
];
const DEFAULT="26.2";
const ver=id=>VERS.find(v=>v.id===id)||VERS[0];
const NEWS=[
  ["Eaglercraft 26.2 joins the launcher","The latest build is now the default install. It is a big file (≈77 MB), so the first launch shows a loading bar.","Launcher"],
  ["WebAssembly GC builds","1.8.8 and 1.12 use WebAssembly GC. Current Chrome, Edge and Firefox run them; some Safari/WebKit versions may not.","Tech"],
  ["Pointer lock & fullscreen","Click inside the game to capture the mouse. Use the fullscreen button in the window toolbar; press Esc to release the mouse.","Tips"],
  ["Skins","Skins are managed inside each Eaglercraft build. A skin library for the launcher is coming soon.","Coming soon"]
];
function hero(){
  const c=document.createElement("canvas");c.width=96;c.height=36;c.className="mc-herocv";const g=c.getContext("2d");
  const sky=g.createLinearGradient(0,0,0,36);sky.addColorStop(0,"#5aa9f0");sky.addColorStop(1,"#bfe3ff");g.fillStyle=sky;g.fillRect(0,0,96,36);
  g.fillStyle="#fff";[[8,5,10],[40,8,14],[70,4,12]].forEach(([x,y,w])=>{g.fillRect(x,y,w,2);g.fillRect(x+2,y-1,w-4,1);g.fillRect(x+1,y+2,w-3,1);});
  g.fillStyle="#ffe45c";g.fillRect(80,6,5,5);
  for(let x=0;x<96;x++){const t=Math.round(24+4*Math.sin(x/9)+3*Math.sin(x/4.3));g.fillStyle="#58a83c";g.fillRect(x,t,1,1);g.fillStyle="#7bd356";g.fillRect(x,t-1,1,1);g.fillStyle="#8a5a35";g.fillRect(x,t+1,1,4);g.fillStyle="#7d7d7d";g.fillRect(x,t+5,1,36);if((x*7)%11===0){g.fillStyle="#666";g.fillRect(x,t+8,1,1);}}
  [[14,0],[62,2]].forEach(([x,o])=>{const t=Math.round(24+4*Math.sin(x/9)+3*Math.sin(x/4.3));g.fillStyle="#6b4a2b";g.fillRect(x,t-8,2,8);g.fillStyle="#2f8a2f";g.fillRect(x-3,t-13,8,5);g.fillRect(x-2,t-15,6,2);});
  return c;
}
function block(){return h("span",{class:"mc-block"});}
function fmtAgo(t){if(!t)return"Never played";const d=Math.round((Date.now()-t)/60000);return d<1?"Just now":d<60?d+" min ago":d<1440?Math.round(d/60)+" h ago":Math.round(d/1440)+" d ago";}

WM.register({id:"minecraft",name:"Minecraft Launcher",w:940,h:620,toolbar:false,bare:false,
mount(w,opts){
  const icon=h("img",{src:"assets/icons/minecraft.png",class:"mc-tbicon",alt:"",draggable:"false"});
  try{const te=$(".title",w.tb);if(te)te.prepend(icon);}catch(e){}
  let tab="play";const st=()=>Store.get("mcState",{ver:DEFAULT,name:"",last:{}});
  const s0=st();if(!VERS.some(v=>v.id===s0.ver)){s0.ver=DEFAULT;}
  const save=o=>Store.set("mcState",Object.assign(st(),o));
  const root=h("div",{class:"mc-app"});w.body.style.flexDirection="column";w.body.append(root);
  const side=h("div",{class:"mc-side"});const main=h("div",{class:"mc-main"});root.append(side,main);
  const sel=h("select",{class:"mc-sel",onchange:e=>{save({ver:e.target.value});render();}},VERS.map(v=>h("option",{value:v.id,selected:s0.ver===v.id},v.label)));
  const nm=h("input",{class:"mc-name",placeholder:"Username",maxlength:"16",spellcheck:"false",value:s0.name||"",oninput:e=>save({name:e.target.value.replace(/[^\w]/g,"").slice(0,16)})});
  function play(id){const v=ver(id||st().ver);const last=Object.assign({},st().last);last[v.id]=Date.now();save({last,ver:v.id});WM.open("minecraft-game",{ver:v.id,name:st().name});if(tab==="install")render();}
  w.playVersion=play;
  function tabs(){side.innerHTML="";
    side.append(h("div",{class:"mc-logo"},h("img",{src:"assets/icons/minecraft.png",alt:"",draggable:"false"}),h("b",null,"MINECRAFT"),h("small",null,"Eaglercraft Edition")));
    [["play","Play","▶"],["install","Installations","▤"],["skins","Skins","☻"]].forEach(([id,l,ic])=>side.append(h("div",{class:"mc-tab"+(tab===id?" on":""),"data-tab":id,onclick:()=>{tab=id;render();}},h("i",null,ic),l)));
    side.append(h("div",{class:"mc-foot"},"Runs locally in your browser"));
  }
  function playBar(){
    return h("div",{class:"mc-bar"},
      h("label",{class:"mc-fld"},h("small",null,"VERSION"),sel),
      h("label",{class:"mc-fld grow"},h("small",null,"USERNAME"),nm),
      h("button",{class:"mc-play",onclick:()=>play()},h("b",null,"PLAY"),h("small",null,()=>"")||"",h("span",{class:"mc-pv"},ver(st().ver).label)));
  }
  function render(){
    tabs();main.innerHTML="";sel.value=st().ver;
    if(tab==="play"){
      const hb=h("div",{class:"mc-hero"},hero(),h("div",{class:"mc-herotxt"},h("h1",null,"Minecraft"),h("p",null,"Eaglercraft Edition · "+ver(st().ver).label)));
      const news=h("div",{class:"mc-news"},h("h3",null,"Latest news"),h("div",{class:"mc-newsgrid"},NEWS.map(n=>h("div",{class:"mc-card"},h("span",{class:"mc-tag"},n[2]),h("b",null,n[0]),h("p",null,n[1])))));
      main.append(hb,news,playBar());
    }else if(tab==="install"){
      main.append(h("div",{class:"mc-page"},h("h2",null,"Installations"),h("div",{class:"mc-inst"},VERS.map(v=>h("div",{class:"mc-irow"+(st().ver===v.id?" sel":""),"data-ver":v.id,onclick:()=>{save({ver:v.id});render();}},block(),h("div",{class:"mc-imeta"},h("b",null,v.label),h("small",null,v.type+" · "+v.size+" · "+fmtAgo(st().last[v.id]))),h("small",{class:"mc-idesc"},v.desc),h("button",{class:"mc-ibtn",onclick:e=>{e.stopPropagation();play(v.id);}},"Play"))))),playBar());
    }else{
      main.append(h("div",{class:"mc-page"},h("h2",null,"Skins"),h("div",{class:"mc-skins"},h("div",{class:"mc-steve"},h("i",{class:"hd"}),h("i",{class:"bd"}),h("i",{class:"ar l"}),h("i",{class:"ar r"}),h("i",{class:"lg l"}),h("i",{class:"lg r"})),h("div",null,h("b",null,"Skin library — coming soon"),h("p",null,"Skins are set inside each Eaglercraft build for now (Options → Skin / Profile). A launcher skin library is on the way."),h("button",{class:"mc-ibtn",disabled:true},"Upload skin")))),playBar());
    }
  }
  render();
}});

WM.register({id:"minecraft-game",name:"Minecraft",hidden:true,multi:true,w:1000,h:640,toolbar:true,
mount(w,opts){
  const v=ver(opts&&opts.ver);
  try{WM.setTitle(w,"Minecraft · "+v.label);const te=$(".title",w.tb);if(te)te.prepend(h("img",{src:"assets/icons/minecraft.png",class:"mc-tbicon",alt:"",draggable:"false"}));}catch(e){}
  const fsb=h("button",{class:"ib mc-fs",title:"Fullscreen (Esc to leave)",html:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/></svg>',onclick:()=>full()});
  w.custom.style.justifyContent="flex-end";w.custom.style.gap="8px";w.custom.append(h("span",{class:"mc-ttl"},v.label),fsb);
  w.body.style.flexDirection="column";w.body.style.background="#000";w.body.style.position="relative";
  const fr=h("iframe",{class:"mc-frame",title:"Minecraft "+v.label,tabindex:"0",allow:"fullscreen; autoplay; clipboard-read; clipboard-write; gamepad; keyboard-map; pointer-lock; microphone"});
  const bar=h("i"),pct=h("span",null,"Starting…");
  const ov=h("div",{class:"mc-load"},h("img",{src:"assets/icons/minecraft.png",alt:"",draggable:"false"}),h("b",null,"Loading Minecraft "+v.label),h("div",{class:"mc-prog"},bar),h("small",null,"Downloading "+v.size+" from this server… "),pct);
  w.body.append(fr,ov);
  // a smooth loading bar (an iframe does not report download progress): eases toward 92% and completes on the iframe load event.
  let p=0,t0=Date.now(),done=false;const est=v.id==="26.2"?9000:3500;
  const iv=setInterval(()=>{if(done)return;p+=(0.92-p)*Math.min(0.08,120/est);bar.style.width=(p*100).toFixed(1)+"%";pct.textContent=Math.round(p*100)+"%";},120);
  const focusGame=()=>{try{fr.focus();fr.contentWindow&&fr.contentWindow.focus();}catch(e){}};
  fr.addEventListener("load",()=>{if(!fr.src||fr.src==="about:blank")return;done=true;clearInterval(iv);bar.style.width="100%";pct.textContent="100% · starting engine";setTimeout(()=>{ov.classList.add("hide");focusGame();w.loaded=true;},900);setTimeout(focusGame,1500);});
  function full(){const e=fr;(e.requestFullscreen||e.webkitRequestFullscreen||function(){}).call(e);setTimeout(focusGame,200);}
  w.fullscreen=full;w.frame=fr;
  fr.src="games/minecraft/"+v.file;
  w.el.addEventListener("pointerdown",()=>setTimeout(focusGame,0),true);
  w.onclose=()=>{clearInterval(iv);try{fr.src="about:blank";}catch(e){}};
}});
})();
