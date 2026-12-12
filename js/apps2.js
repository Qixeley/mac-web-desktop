/* Mail, Maps, Photos, Calendar, Contacts, Reminders, TV, Music, App Store — small, genuinely working apps. */
(function(){
const side=(title,items,cur,pick)=>{const s=h("div",{class:"sidebar"},h("h5",null,title));items.forEach(([id,label,ic])=>s.append(h("div",{class:"sb-item"+(id===cur?" sel":""),"data-id":id,onclick:()=>pick(id)},h("span",null,ic||""),label)));return s;};
const PHOTOS=[["assets/photos/pink-flowers.jpg","Pink flowers"],["assets/photos/pink-dahlia.jpg","Pink dahlia"],["assets/photos/cherry-blossom.jpg","Cherry blossom"],["assets/wallpapers/golden-gate-baker-beach.jpg","Golden Gate"],["assets/wallpapers/baker-beach-rocks.jpg","Rocky shore"],["assets/wallpapers/golden-gate-dusk.jpg","Dusk"]];

/* ---------- Mail ---------- */
WM.register({id:"mail",name:"Mail",w:860,h:540,mount(w){
  let box="inbox";const boxes=[["inbox","Inbox","📥"],["flag","Flagged","🚩"],["draft","Drafts","📝"],["sent","Sent","📤"],["trash","Trash","🗑️"]];
  const list=h("div",{class:"ml-list"}),main=h("div",{class:"ml-main"});
  const comp=h("button",{class:"btn",html:Icons.sym("compose",15,1.6),title:"New Message",onclick:()=>{location.href="mailto:";}});w.tools.append(comp);
  const sb=side("Mailboxes",boxes,box,id=>{box=id;render();});
  w.body.append(sb,list,main);
  function render(){$$(".sb-item",sb).forEach(s=>s.classList.toggle("sel",s.dataset.id===box));
    list.innerHTML="";list.append(h("div",{class:"ml-h"},boxes.find(b=>b[0]===box)[1]),h("div",{class:"empty"},"No messages"));
    main.innerHTML="";main.append(h("div",{class:"empty"},"No Message Selected",h("br"),h("small",null,"Mail opens your default mail app to compose.")));}
  render();
}});

/* ---------- Maps ---------- */
WM.register({id:"maps",name:"Maps",w:900,h:580,mount(w){
  let lat=32.5421,lon=-97.3208,label="Burleson, Texas";
  const q=h("input",{class:"input",placeholder:"Search Maps",style:"width:260px",spellcheck:"false"});
  const f=h("iframe",{style:"flex:1;border:0;width:100%;height:100%",title:"Map",loading:"lazy"});
  w.tools.append(q);w.body.append(f);
  function show(){const d=.06;f.src="https://www.openstreetmap.org/export/embed.html?bbox="+[lon-d*1.6,lat-d,lon+d*1.6,lat+d].map(x=>x.toFixed(5)).join("%2C")+"&layer=mapnik&marker="+lat+"%2C"+lon;}
  q.addEventListener("keydown",async e=>{if(e.key!=="Enter"||!q.value.trim())return;
    try{const r=await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q="+encodeURIComponent(q.value));const j=await r.json();if(j[0]){lat=+j[0].lat;lon=+j[0].lon;label=j[0].display_name;show();}else OS.notify({title:"Maps",body:"No results for “"+q.value+"”.",icon:"maps",sound:false,timeout:3000});}catch(err){OS.notify({title:"Maps",body:"Search needs an internet connection.",icon:"maps",sound:false,timeout:3000});}});
  show();
}});

/* ---------- Photos ---------- */
WM.register({id:"photos",name:"Photos",w:880,h:560,mount(w){
  const grid=h("div",{class:"ph-grid"}),view=h("div",{class:"ph-view"});
  const sb=side("Library",[["all","All Photos","🖼️"],["fav","Favorites","♡"]],"all",()=>{});
  w.body.append(sb,h("div",{style:"flex:1;position:relative;min-width:0"},grid,view));
  let bUrls=[];const loadBooth=async()=>{bUrls.forEach(u=>URL.revokeObjectURL(u));bUrls=[];grid.querySelectorAll(".ph-booth").forEach(e=>e.remove());const all=(await DB.all("photos")).sort((x,y)=>x.ts-y.ts);
    all.forEach(pr=>{const u=URL.createObjectURL(pr.blob);bUrls.push(u);const el=h("div",{class:"ph-th ph-booth",title:pr.name,style:"background-image:url("+u+")",onclick:()=>{view.innerHTML="";view.append(h("img",{src:u}),h("button",{class:"btn",onclick:()=>view.classList.remove("on")},"Back"));view.classList.add("on");}});grid.prepend(el);});};
  OS.on("photos",()=>{if(w.el.isConnected)loadBooth();});w.onclose=()=>bUrls.forEach(u=>URL.revokeObjectURL(u));
  PHOTOS.forEach(([src,name])=>grid.append(h("div",{class:"ph-th",title:name,style:"background-image:url("+src+")",onclick:()=>{view.innerHTML="";view.append(h("img",{src}),h("button",{class:"btn",onclick:()=>view.classList.remove("on")},"Back"));view.classList.add("on");}})));
  loadBooth();
}});

/* ---------- Calendar ---------- */
WM.register({id:"calendar",name:"Calendar",w:860,h:580,mount(w){
  const now=new Date();let y=now.getFullYear(),m=now.getMonth();
  const ttl=h("div",{style:"font-size:20px;font-weight:700;padding:14px 18px 6px;display:flex;align-items:baseline;gap:8px"}),grid=h("div",{class:"cal-big"});
  const prev=h("button",{class:"btn",html:Icons.sym("back",14,1.8),onclick:()=>{m--;if(m<0){m=11;y--;}render();}}),next=h("button",{class:"btn",html:Icons.sym("fwd",14,1.8),onclick:()=>{m++;if(m>11){m=0;y++;}render();}}),today=h("button",{class:"btn",onclick:()=>{y=now.getFullYear();m=now.getMonth();render();}},"Today");
  w.tools.append(prev,today,next);w.body.style.flexDirection="column";w.body.append(ttl,grid);
  function render(){
    const first=new Date(y,m,1).getDay(),dim=new Date(y,m+1,0).getDate(),pd=new Date(y,m,0).getDate();
    ttl.innerHTML="";ttl.append(h("span",null,new Date(y,m,1).toLocaleDateString("en-US",{month:"long"})),h("span",{style:"color:#ff3b30"},String(y)));
    grid.innerHTML="";["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].forEach(d=>grid.append(h("div",{class:"dw"},d)));
    for(let i=0;i<42;i++){const n=i-first+1;let t=n,out=false;if(n<1){t=pd+n;out=true;}else if(n>dim){t=n-dim;out=true;}
      const isT=!out&&y===now.getFullYear()&&m===now.getMonth()&&n===now.getDate();
      grid.append(h("div",{class:"dc"+(out?" out":"")},h("span",{class:isT?"today":""},String(t))));}
  }
  render();
}});

/* ---------- Contacts ---------- */
WM.register({id:"contacts",name:"Contacts",w:720,h:480,mount(w){
  let cs=Store.get("contacts",[]),cur=null;
  const list=h("div",{class:"ml-list",style:"width:240px"}),card=h("div",{class:"ml-main",style:"padding:24px"});
  const add=h("button",{class:"btn",html:Icons.sym("plus",15,1.8),title:"New Contact",onclick:()=>{const n={id:Date.now(),name:"New Contact",phone:"",id2:"",email:""};cs.push(n);cur=n.id;save();render();}});w.tools.append(add);
  w.body.append(list,card);
  const save=()=>Store.set("contacts",cs);
  function field(c,k,label){return h("label",{style:"display:block;margin-bottom:10px"},h("small",{class:"muted"},label),h("input",{class:"input",value:c[k]||"",oninput:e=>{c[k]=e.target.value;save();if(k==="name")renderList();}}));}
  function renderList(){list.innerHTML="";const me=h("div",{class:"cv-it"+(cur==null?" sel":""),onclick:()=>{cur=null;render();}},h("b",null,(OS.settings.name||"Me")),h("div",{class:"muted"},"My Card"));list.append(me);
    cs.slice().sort((a,b)=>a.name.localeCompare(b.name)).forEach(c=>list.append(h("div",{class:"cv-it"+(c.id===cur?" sel":""),onclick:()=>{cur=c.id;render();}},h("b",null,c.name||"Unnamed"),h("div",{class:"muted"},c.phone||c.email||""))));}
  function render(){renderList();card.innerHTML="";
    if(cur==null){card.append(h("h2",{style:"margin:0 0 12px"},OS.settings.name||"My Card"),h("div",{class:"kv"},h("span",null,"Messages / FaceTime / Phone ID"),h("b",{style:"font-family:ui-monospace,monospace"},window.Comms&&Comms.myId||"…")));return;}
    const c=cs.find(x=>x.id===cur);if(!c)return;
    card.append(field(c,"name","Name"),field(c,"phone","Phone"),field(c,"email","Email"),field(c,"id2","Messages ID"),h("button",{class:"btn red",onclick:()=>{cs=cs.filter(x=>x.id!==c.id);cur=null;save();render();}},"Delete Contact"));}
  render();
}});

/* ---------- Reminders ---------- */
WM.register({id:"reminders",name:"Reminders",w:560,h:520,mount(w){
  let rs=Store.get("reminders",[{id:1,t:"Try the Liquid Glass slider",d:false}]);
  const list=h("div",{class:"rm-list"}),inp=h("input",{class:"input",placeholder:"New Reminder",style:"margin:12px"});
  w.body.style.flexDirection="column";w.body.append(h("h2",{style:"margin:16px 18px 0;color:#0a84ff"},"Reminders"),inp,list);
  const save=()=>Store.set("reminders",rs);
  inp.addEventListener("keydown",e=>{if(e.key==="Enter"&&inp.value.trim()){rs.push({id:Date.now(),t:inp.value.trim(),d:false});inp.value="";save();render();}});
  function render(){list.innerHTML="";if(!rs.length)list.append(h("div",{class:"empty"},"No reminders"));
    rs.forEach(r=>list.append(h("div",{class:"rm-it"+(r.d?" done":"")},h("i",{class:"rm-c",onclick:()=>{r.d=!r.d;save();render();}}),h("span",{style:"flex:1"},r.t),h("button",{class:"btn",html:Icons.sym("trashc",13,1.6),onclick:()=>{rs=rs.filter(x=>x.id!==r.id);save();render();}}))));}
  render();
}});

/* ---------- TV ---------- */
WM.register({id:"tv",name:"TV",w:820,h:520,mount(w){
  const url=h("input",{class:"input",placeholder:"Paste a video URL (.mp4, .webm)",style:"width:320px"});
  const v=h("video",{controls:true,style:"width:100%;height:100%;background:#000;display:none"});
  const empty=h("div",{class:"empty"},h("div",{style:"font-size:22px;font-weight:700;color:var(--fg);margin-bottom:6px"},"Watch Now"),"Nothing is queued up. Open a video file or paste a link above.");
  const pick=h("input",{type:"file",accept:"video/*",style:"display:none",onchange:e=>{const f=e.target.files[0];if(f)play(URL.createObjectURL(f));}});
  const open=h("button",{class:"btn",onclick:()=>pick.click()},"Open File…");
  w.tools.append(url,open);w.body.append(empty,v,pick);
  function play(src){empty.style.display="none";v.style.display="block";v.src=src;v.play().catch(()=>{});}
  url.addEventListener("keydown",e=>{if(e.key==="Enter"&&url.value.trim())play(url.value.trim());});
}});

/* ---------- App Store ---------- */
WM.register({id:"appstore",name:"App Store",w:840,h:540,mount(w){
  const cards=[["macOS Icons","Icon gallery for your Mac","https://macosicons.com/","#ff7a59"],["Excalidraw","Virtual whiteboard","https://excalidraw.com/","#6965db"],["Photopea","Photo editor in the browser","https://www.photopea.com/","#18a497"],["Wikipedia","The free encyclopedia","https://www.wikipedia.org/","#6b6f7a"],["DuckDuckGo","Private search","https://duckduckgo.com/","#ff6a1a"],["Hacker News","Tech news","https://news.ycombinator.com/","#ff6600"]];
  w.body.style.flexDirection="column";w.body.style.padding="22px";
  w.body.append(h("h2",{style:"margin:0 0 4px"},"Discover"),h("div",{class:"muted",style:"margin-bottom:16px"},"Web apps that open in Safari"),
    h("div",{class:"as-grid"},cards.map(c=>h("div",{class:"as-card"},h("i",{style:"background:"+c[3]},c[0][0]),h("div",{style:"flex:1;min-width:0"},h("b",null,c[0]),h("div",{class:"muted"},c[1])),h("button",{class:"btn primary",onclick:()=>WM.open("safari",{go:c[2]})},"Open")))));
}});
})();
