/* DOOM (shareware DOOM1.WAD, linuxdoom-1.10 -> WebAssembly) from https://github.com/kmadsdev/doom, served from games/doom/doom.html */
(function(){
const FILE="games/doom/doom.html";
WM.register({id:"doom",name:"DOOM",w:976,h:610+28,toolbar:true,cat:"Games",
mount(w){
  w.body.style.cssText="flex-direction:column;background:#000;position:relative;overflow:hidden";
  const fr=h("iframe",{class:"doom-frame",title:"DOOM",tabindex:"0",allow:"fullscreen; autoplay; pointer-lock"});
  const hint=h("div",{class:"doom-hint"},"Click to play · mouse turns · Esc releases the mouse");
  const stage=h("div",{class:"doom-stage"},fr,hint);
  w.body.append(stage);
  let locked=false,mouseDX=0;
  const cw=()=>{try{return fr.contentWindow;}catch(e){return null;}};
  const canvas=()=>{try{return fr.contentDocument.getElementById("screen");}catch(e){return null;}};
  function focusGame(){try{fr.focus();fr.contentWindow.focus();const c=canvas();c&&c.focus();}catch(e){}}
  // fit the 640x400 (16:10) canvas crisply, hide the page chrome of the bundled page
  function fit(){
    const d=fr.contentDocument;if(!d)return;const c=d.getElementById("screen");if(!c)return;
    if(!d.getElementById("mw-doom-style")){const s=d.createElement("style");s.id="mw-doom-style";
      s.textContent="#title,#subtitle,#controls,#loading{display:none!important}html,body{background:#000!important;width:100%!important;height:100%!important;display:flex!important;align-items:center!important;justify-content:center!important;overflow:hidden!important;margin:0!important}#screen{border:0!important;box-shadow:none!important;image-rendering:pixelated!important;image-rendering:crisp-edges!important;display:block!important;outline:none!important}";
      d.head.append(s);}
    const W=stage.clientWidth,H=stage.clientHeight;const k=Math.min(W/640,H/400);
    c.style.width=Math.floor(640*k)+"px";c.style.height=Math.floor(400*k)+"px";
  }
  new ResizeObserver(()=>fit()).observe(stage);
  fr.addEventListener("load",()=>{if(!fr.src||fr.src==="about:blank")return;fit();const iv=setInterval(fit,500);setTimeout(()=>clearInterval(iv),15000);hookFrame();});
  fr.src=FILE;

  /* ---- keyboard: capture while the window is focused, forward into the game canvas ---- */
  const KEYMAP={Escape:27};
  function sendKey(type,e){
    const c=canvas();if(!c)return;
    const ev=new KeyboardEvent(type,{key:e.key,code:e.code,keyCode:e.keyCode,which:e.keyCode,bubbles:true,cancelable:true,shiftKey:e.shiftKey,ctrlKey:e.ctrlKey,altKey:e.altKey});
    c.dispatchEvent(ev);
  }
  const inDoom=()=>WM.focused===w;
  function onKey(e,type){
    if(!inDoom())return;
    if(e.key==="Escape"){ // releases pointer lock (browser does it too) and is passed to the game as its menu key
      if(locked){try{fr.contentDocument.exitPointerLock();}catch(x){}try{document.exitPointerLock();}catch(x){}}
    }
    const t=e.target;if(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"))return;
    // if the iframe already has focus, the game receives keys itself
    let inner=false;try{inner=document.activeElement===fr;}catch(x){}
    if(!inner||locked){sendKey(type,e);}
    if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," ","Tab","Enter"].includes(e.key))e.preventDefault();
    e.stopPropagation();
  }
  const kd=e=>onKey(e,"keydown"),ku=e=>onKey(e,"keyup");
  window.addEventListener("keydown",kd,true);window.addEventListener("keyup",ku,true);

  /* ---- mouse: click grabs pointer lock; movement turns; buttons fire / use ---- */
  function lock(){const c=canvas()||fr;try{const p=(c.requestPointerLock||fr.requestPointerLock).call(c);if(p&&p.catch)p.catch(()=>{});}catch(e){}}
  function hookFrame(){
    const d=fr.contentDocument;if(!d||d.__mwHooked)return;d.__mwHooked=true;
    d.addEventListener("mousedown",e=>{focusGame();if(!locked)lock();else mouseButton(e,true);e.preventDefault();});
    d.addEventListener("mouseup",e=>{if(locked)mouseButton(e,false);});
    d.addEventListener("contextmenu",e=>e.preventDefault());
    d.addEventListener("pointerlockchange",onLockChange);
    // keys while pointer-locked are delivered to the iframe only: Esc releases the mouse there
    d.addEventListener("keydown",e=>{if(e.key==="Escape"&&locked){try{d.exitPointerLock();}catch(x){}}},true);
  }
  function onLockChange(){
    let el=null;try{el=document.pointerLockElement;}catch(e){}
    let inner=null;try{inner=fr.contentDocument.pointerLockElement;}catch(e){}
    locked=!!inner||(!!el&&el===fr);
    w.el.classList.toggle("doom-locked",locked);hint.classList.toggle("hide",locked);
  }
  document.addEventListener("pointerlockchange",onLockChange);
  // synthetic keys for mouse: movement -> left/right arrows (turn), left button -> Ctrl (fire), right button -> Space (use)
  function synth(type,keyCode,key){const c=canvas();if(!c)return;c.dispatchEvent(new KeyboardEvent(type,{key,code:key,keyCode,which:keyCode,bubbles:true,cancelable:true}));}
  function mouseButton(e,down){if(e.button===0)synth(down?"keydown":"keyup",17,"Control");else if(e.button===2)synth(down?"keydown":"keyup",32," ");}
  const held={l:false,r:false};
  document.addEventListener("mousemove",e=>{
    if(!locked)return;mouseDX+=e.movementX;
    const step=6;
    while(mouseDX>=step){mouseDX-=step;synth("keydown",39,"ArrowRight");synth("keyup",39,"ArrowRight");}
    while(mouseDX<=-step){mouseDX+=step;synth("keydown",37,"ArrowLeft");synth("keyup",37,"ArrowLeft");}
  });
  stage.addEventListener("mousedown",()=>{focusGame();});
  w.el.addEventListener("pointerdown",()=>setTimeout(focusGame,0),true);
  w.onclose=()=>{window.removeEventListener("keydown",kd,true);window.removeEventListener("keyup",ku,true);document.removeEventListener("pointerlockchange",onLockChange);try{if(locked)fr.contentDocument.exitPointerLock();}catch(e){}try{fr.src="about:blank";}catch(e){}};
  w.doom={frame:fr,locked:()=>locked};
}});
})();
