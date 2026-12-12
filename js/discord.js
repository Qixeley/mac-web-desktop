/* Discord: https://discord.com/app loaded through Scramjet (proxy-frame.html) in its own slim window. Discord blocks plain iframes.
   Login may be rejected by the proxy or ask for a captcha: "Open in new tab" opens the real site outside the proxy (same fallback idea as Google sign-in).
   Discord's own QR-code login is shown on its login page when the proxy lets it render. No credentials are ever entered or stored here. */
(function(){
const URL_="https://discord.com/app";
WM.register({id:"discord",name:"Discord",w:1040,h:700,toolbar:true,cat:"Social",mount(w){
  w.body.style.cssText="flex-direction:column;background:#313338;position:relative;overflow:hidden";
  const note=h("div",{class:"dc-note",id:"dc-note"},"Loading Discord through the proxy\u2026");
  const real=()=>window.open(URL_,"_blank","noopener,noreferrer");
  const bReload=h("button",{class:"btn",id:"dc-reload",title:"Reload",onclick:()=>load()},"Reload"),bNew=h("button",{class:"btn",id:"dc-newtab",title:"Open Discord in a real browser tab, outside the proxy (use this if login is rejected or shows a captcha)",onclick:real},"Open in new tab");
  w.tools.append(bReload,bNew);
  const stage=h("div",{style:"position:absolute;inset:0"});w.body.append(stage,note);
  let fr=null,loaded=false;
  async function load(){
    if(fr){fr.remove();fr=null;}loaded=false;note.style.display="flex";note.className="dc-note";note.textContent="Loading Discord through the proxy\u2026";
    try{await SafariProxy.check();}catch(e){}
    if(!(SafariProxy.state&&SafariProxy.state.ok)){note.className="dc-note err";note.innerHTML="";note.append(h("b",null,"Discord needs the desktop server\u2019s proxy"),h("span",null,"Discord can\u2019t be framed directly. Start the server (npm start) or open it in a new tab."),h("button",{class:"btn primary",onclick:real},"Open in new tab"));return;}
    const b=SafariProxy.state.base||location.origin;
    fr=h("iframe",{class:"dc-frame",title:"Discord",allow:"fullscreen; clipboard-read; clipboard-write; autoplay; microphone; camera; display-capture; encrypted-media",src:b+"/proxy-frame.html?url="+encodeURIComponent(URL_)+"#discord"});
    stage.append(fr);w.dc.frame=fr;
    setTimeout(()=>{if(!loaded){note.className="dc-note";note.textContent="Still loading\u2026 if Discord never appears, use \u201COpen in new tab\u201D.";}},20000);
  }
  const onMsg=e=>{const d=e.data;if(!d||d.mw!==true||d.tab!=="discord")return;
    if(d.type==="ready"||d.type==="url"||d.type==="title"){loaded=true;note.style.display="none";w.dc.last=d;try{if(d.type==="title"&&d.title)w.dc.title=d.title;}catch(x){}}
    else if(d.type==="error"){note.style.display="flex";note.className="dc-note err";note.innerHTML="";note.append(h("b",null,"The proxy couldn\u2019t load Discord"),h("span",null,String(d.message||"")),h("button",{class:"btn primary",onclick:real},"Open in new tab"));w.dc.error=String(d.message||"");}};
  window.addEventListener("message",onMsg);w.onclose=()=>{window.removeEventListener("message",onMsg);try{if(fr)fr.src="about:blank";}catch(e){}};
  w.dc={frame:null,reload:load,openReal:real};load();
}});
})();
