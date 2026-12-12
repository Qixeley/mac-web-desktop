/* Official Apple web apps: Maps, Music, TV, App Store and the iCloud apps load the real Apple sites
   through the same Scramjet proxy Safari uses, in a chromeless webview (window titlebar only). */
(function(){
const SITES={
  maps:"https://maps.apple.com/search?center=32.729740%2C-97.325777&span=0.033390%2C0.023306",
  music:"https://music.apple.com/",
  tv:"https://tv.apple.com/",
  appstore:"https://apps.apple.com/",
  mail:"https://www.icloud.com/mail",
  contacts:"https://www.icloud.com/contacts",
  calendar:"https://www.icloud.com/calendar",
  photos:"https://www.icloud.com/photos",
  notes:"https://www.icloud.com/notes",
  reminders:"https://www.icloud.com/reminders",
  findmy:"https://www.icloud.com/find"
};
let seq=0;
for(const id in SITES){
  const old=WM.apps[id]; if(!old) continue;
  const url=SITES[id];
  WM.register(Object.assign({},old,{toolbar:false,bare:true,appleWeb:url,mount(w){
    const tab="aw"+(++seq);
    w.body.style.cssText="position:relative;background:#fff;overflow:hidden";
    const view=h("div",{style:"position:absolute;inset:0"});
    const msg=h("div",{style:"position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:#fff;color:#1d1d1f;font-size:14px;text-align:center;padding:24px;z-index:2"});
    w.body.append(view,msg);
    let frame=null,alive=true,timer=0;
    function fallback(text){
      msg.innerHTML="";
      msg.append(h("div",null,text),h("a",{href:url,target:"_blank",rel:"noopener noreferrer",class:"btn primary",style:"text-decoration:none"},"Open in new tab"));
      msg.style.display="flex";
    }
    function onMsg(e){
      const d=e.data; if(!d||d.mw!==true||d.tab!==tab||!frame||e.source!==frame.contentWindow) return;
      if(d.type==="ready") clearTimeout(timer);
      else if(d.type==="error") fallback("This page could not be loaded through the proxy.");
    }
    addEventListener("message",onMsg);
    (async()=>{
      const P=window.SafariProxy;
      let st=P&&P.state;
      if(P&&!st.checked){try{st=await P.check();}catch(e){}}
      if(!alive)return;
      if(!P||!st.ok){fallback("The proxy server is not connected, so the official "+old.name+" site cannot be shown here.");return;}
      const base=st.base||location.origin;
      frame=h("iframe",{allow:"fullscreen; clipboard-write; autoplay; geolocation; encrypted-media",referrerpolicy:"no-referrer",style:"position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff"});
      frame.style.colorScheme=OS.schemeDark()?"dark":"light";view.style.colorScheme=frame.style.colorScheme;frame.src=OS.schemeURL(base+"/proxy-frame.html?url="+encodeURIComponent(url))+"#"+tab;
      view.append(frame);
      timer=setTimeout(()=>{if(alive&&msg.style.display==="none"&&!frame.dataset.ok)fallback("The official "+old.name+" site is taking too long to load.");},25000);
    })();
    const prevClose=w.onclose;
    w.onclose=()=>{alive=false;clearTimeout(timer);removeEventListener("message",onMsg);if(prevClose)prevClose();};
  }}));
}
})();
