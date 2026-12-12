/* Launchpad (paged 7-column grid, drag-reorder, live search, Utilities folder), the Applications panel (Apps), and the extra apps/utilities.
   Loaded after shell.js: it replaces OS.launchpad and registers the apps that Launchpad lists. */
(function(){
const A=id=>Icons.app(id);
const CATS={social:"Social",creativity:"Creativity",prod:"Productivity & Finance",util:"Utilities",other:"Other"};
const CATOF={messages:"social",facetime:"social",mail:"social",phone:"social",contacts:"social",findmy:"social",
  photos:"creativity",photobooth:"creativity",freeform:"creativity",music:"creativity",podcasts:"creativity",tv:"creativity",imagecapture:"creativity",preview:"creativity",quicktime:"creativity",voicememos:"creativity",
  calendar:"prod",reminders:"prod",notes:"prod",textedit:"prod",stocks:"prod",calculator:"prod",books:"prod",dictionary:"prod",shortcuts:"prod",automator:"prod",appstore:"prod"};
const UTILS=[["activitymonitor","Activity Monitor"],["audiomidi","Audio MIDI Setup"],["btexchange","Bluetooth File Exchange"],["colorsync","ColorSync Utility"],["console","Console"],["digitalcolor","Digital Color Meter"],["diskutility","Disk Utility"],["grapher","Grapher"],["magnifier","Magnifier"],["migration","Migration Assistant"],["printcenter","Print Center"],["screensharing","Screen Sharing"],["screenshot","Screenshot"],["scripteditor","Script Editor"],["sysinfo","System Information"],["terminal","Terminal"],["voiceover","VoiceOver Utility"]];
const NAMES={findmy:"Find My",photobooth:"Photo Booth",preview:"Preview",podcasts:"Podcasts",voicememos:"Voice Memos",weather:"Weather",stocks:"Stocks",books:"Books",dictionary:"Dictionary",freeform:"Freeform",home:"Home",clock:"Clock",automator:"Automator",apps:"Apps",screentime:"Screen Time",textedit:"TextEdit",shortcuts:"Shortcuts",fontbook:"Font Book",imagecapture:"Image Capture",quicktime:"QuickTime Player",missioncontrol:"Mission Control"};
const DESC={findmy:"Locate your devices and friends.",photobooth:"Take photos with your camera.",preview:"View images and PDFs.",podcasts:"Listen to your favorite shows.",stocks:"Market quotes and news.",books:"Read books and audiobooks.",home:"Control your smart home accessories.",automator:"Build workflows that automate repetitive tasks.",shortcuts:"Create shortcuts for everyday tasks.",fontbook:"Browse and install fonts.",imagecapture:"Import pictures from cameras and scanners.",quicktime:"Play and record movies and audio.",missioncontrol:"See all of your open windows and spaces.",
  audiomidi:"Configure audio and MIDI devices.",btexchange:"Send and receive files over Bluetooth.",colorsync:"Manage color profiles and devices.",grapher:"Create 2D and 3D graphs of equations.",migration:"Move your data from another Mac or PC.",printcenter:"Manage printers and print jobs.",screensharing:"View and control another computer’s screen.",voiceover:"Configure the VoiceOver screen reader."};
const stubApp=(id,name,desc,extra)=>WM.register({id,name,w:520,h:350,mount(w){w.body.style.flexDirection="column";w.body.append(h("div",{class:"stub"},h("div",{class:"stub-ic",html:A(id)}),h("h2",null,name),h("p",null,desc),extra?extra(w):null,h("small",null,"This is a simple stand-in window in the web edition.")));}});

/* ---------- functional apps ---------- */
// Terminal: a fake shell with a tiny virtual file system
const user=()=>(OS.userName?OS.userName():"user").replace(/\s+/g,"").toLowerCase()||"user";
function mkfs(){const u=user();return {"/":{Applications:{},Library:{},System:{},Users:{[u]:{Desktop:{},Documents:{"notes.txt":"Hello from the web desktop!\n"},Downloads:{},Music:{},Pictures:{},"readme.txt":"Type help to see the available commands.\n"}}}};}
WM.register({id:"terminal",name:"Terminal",w:640,h:400,mount(w){
  const fs=mkfs();let cwd=["Users",user()];const hist=[];let hi=-1;
  const root=fs["/"];const node=p=>p.reduce((n,k)=>n&&typeof n==="object"?n[k]:undefined,root);
  const path=p=>"/"+p.join("/");const resolve=s=>{let p=s.startsWith("/")?[]:cwd.slice();if(s==="~"||s.startsWith("~/")){p=["Users",user()];s=s.slice(2);}s.split("/").forEach(x=>{if(!x||x===".")return;if(x==="..")p.pop();else p.push(x);});return p;};
  const out=h("div",{class:"tm-out"}),inp=h("input",{class:"tm-in",spellcheck:"false",autocomplete:"off",autocapitalize:"off"});
  const prompt=()=>user()+"@macweb "+(cwd.length===2&&cwd[0]==="Users"?"~":cwd[cwd.length-1]||"/")+" % ";
  const pl=h("span",{class:"tm-pl"},prompt());
  w.body.style.flexDirection="column";w.body.append(h("div",{class:"tm",onclick:()=>inp.focus()},out,h("div",{class:"tm-line"},pl,inp)));
  const print=(t,c)=>{out.append(h("div",{class:c||""},t));out.parentNode.scrollTop=1e9;};
  const CMDS={
    help:()=>"Commands: help, ls [dir], cd [dir], pwd, echo [text], cat [file], mkdir [dir], touch [file], whoami, date, uname, history, clear",
    ls:a=>{const p=a[0]?resolve(a[0]):cwd;const n=node(p);if(n===undefined)return "ls: "+a[0]+": No such file or directory";if(typeof n==="string")return a[0];return Object.keys(n).map(k=>typeof n[k]==="object"?k+"/":k).join("  ");},
    cd:a=>{const p=a[0]?resolve(a[0]):["Users",user()];const n=node(p);if(n===undefined)return "cd: no such file or directory: "+a[0];if(typeof n==="string")return "cd: not a directory: "+a[0];cwd=p;pl.textContent=prompt();},
    pwd:()=>path(cwd),echo:a=>a.join(" "),whoami:()=>user(),date:()=>new Date().toString(),uname:()=>"Darwin macweb 27.0.0 (web edition) "+navigator.platform,
    cat:a=>{if(!a[0])return "usage: cat file";const n=node(resolve(a[0]));return n===undefined?"cat: "+a[0]+": No such file or directory":typeof n==="string"?n.replace(/\n$/,""):"cat: "+a[0]+": Is a directory";},
    mkdir:a=>{const p=resolve(a[0]||"");const par=node(p.slice(0,-1));if(!a[0]||typeof par!=="object")return "mkdir: cannot create directory";par[p[p.length-1]]={};},
    touch:a=>{const p=resolve(a[0]||"");const par=node(p.slice(0,-1));if(!a[0]||typeof par!=="object")return "touch: cannot create file";if(par[p[p.length-1]]===undefined)par[p[p.length-1]]="";},
    history:()=>hist.map((c,i)=>(i+1)+"  "+c).join("\n"),clear:()=>{out.innerHTML="";}
  };
  print("Last login: "+new Date().toDateString()+" on ttys000");print("Type 'help' for the list of commands.");
  inp.addEventListener("keydown",e=>{
    if(e.key==="Enter"){const line=inp.value;inp.value="";print(prompt()+line,"tm-cmd");const t=line.trim();if(t){hist.push(t);hi=hist.length;const [c,...a]=t.split(/\s+/);const f=CMDS[c];if(!f)print("zsh: command not found: "+c);else{const r=f(a);if(r)print(r);}}}
    else if(e.key==="ArrowUp"){if(hist.length){hi=Math.max(0,hi-1);inp.value=hist[hi]||"";}e.preventDefault();}
    else if(e.key==="ArrowDown"){hi=Math.min(hist.length,hi+1);inp.value=hist[hi]||"";e.preventDefault();}
    else if(e.key==="l"&&e.ctrlKey){out.innerHTML="";e.preventDefault();}
  });
  setTimeout(()=>inp.focus(),50);
}});
// Activity Monitor: live JS memory, FPS, DOM nodes, open windows
WM.register({id:"activitymonitor",name:"Activity Monitor",w:700,h:460,mount(w){
  const hdr=h("div",{class:"am-hdr"}),tbl=h("div",{class:"am-tbl"});const cv=h("canvas",{width:640,height:70,class:"am-cv"});
  w.body.style.flexDirection="column";w.body.append(h("div",{class:"am"},hdr,cv,tbl));
  const fps=[];let last=performance.now(),frames=0,cur=0,raf;const tick=t=>{frames++;if(t-last>=500){cur=Math.round(frames*1000/(t-last));frames=0;last=t;fps.push(cur);if(fps.length>80)fps.shift();}raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);
  const mb=n=>(n/1048576).toFixed(1)+" MB";
  const draw=()=>{const m=performance.memory;const nodes=document.getElementsByTagName("*").length;
    hdr.innerHTML="";[["FPS",cur+" fps"],["JS heap used",m?mb(m.usedJSHeapSize):"n/a (not exposed by this browser)"],["JS heap limit",m?mb(m.jsHeapSizeLimit):"n/a"],["DOM nodes",nodes],["Windows",WM.list().length],["Cores",navigator.hardwareConcurrency||"?"]].forEach(([k,v])=>hdr.append(h("div",{class:"am-stat"},h("small",null,k),h("b",null,String(v)))));
    const g=cv.getContext("2d");g.clearRect(0,0,640,70);g.strokeStyle="#30d158";g.lineWidth=2;g.beginPath();fps.forEach((v,i)=>{const x=i*8,y=70-Math.min(60,v)/60*62-4;i?g.lineTo(x,y):g.moveTo(x,y);});g.stroke();
    tbl.innerHTML="";tbl.append(h("div",{class:"am-r hd"},h("span",null,"Process / Window"),h("span",null,"DOM nodes"),h("span",null,"State")));
    WM.list().forEach(x=>{const el=x.el;tbl.append(h("div",{class:"am-r"},h("span",null,x.def.name),h("span",null,String(el?el.getElementsByTagName("*").length:0)),h("span",null,x.minimized?"Minimized":"Running")));});};
  draw();const iv=setInterval(draw,1000);w.onclose=()=>{clearInterval(iv);cancelAnimationFrame(raf);};
}});
// Screenshot: hands off to Control Center's capture overlay
WM.register({id:"screenshot",name:"Screenshot",w:300,h:120,mount(w){setTimeout(()=>{WM.close(w);if(window.CC)CC.capture();},0);}});
// Magnifier: a loupe that follows the pointer (uses a one-off snapshot of the desktop)
WM.register({id:"magnifier",name:"Magnifier",w:340,h:150,mount(w){
  w.body.style.flexDirection="column";
  const zoom=h("input",{type:"range",min:1.5,max:6,step:0.5,value:3,style:"flex:1"});
  const btn=h("button",{class:"btn primary",onclick:()=>start()},"Start loupe");
  w.body.append(h("div",{class:"stub",style:"padding:14px"},h("b",null,"Magnifier"),h("small",null,"Moves with your pointer. Press Esc or click the loupe to stop."),h("div",{class:"row",style:"gap:8px;margin-top:10px;align-items:center"},h("span",null,"Zoom"),zoom,btn)));
  async function start(){
    stop();btn.disabled=true;btn.textContent="Capturing…";
    const lens=h("div",{id:"loupe"});document.body.append(lens);w._lens=lens;
    let cv=null;try{cv=await (await h2c())(document.body,{backgroundColor:null,useCORS:true,logging:false,scale:1,ignoreElements:e=>e.tagName==="IFRAME"||e.id==="loupe"});}catch(e){}
    btn.disabled=false;btn.textContent="Restart loupe";if(!lens.isConnected)return;
    const url=cv?cv.toDataURL():"";const S=()=>+zoom.value;
    const mv=e=>{lens.style.left=e.clientX-90+"px";lens.style.top=e.clientY-90+"px";if(url){lens.style.backgroundImage="url("+url+")";lens.style.backgroundSize=innerWidth*S()+"px "+innerHeight*S()+"px";lens.style.backgroundPosition=(-(e.clientX*S()-90))+"px "+(-(e.clientY*S()-90))+"px";}};
    w._mv=mv;addEventListener("pointermove",mv);lens.addEventListener("click",stop);w._esc=e=>{if(e.key==="Escape")stop();};addEventListener("keydown",w._esc);
  }
  function stop(){if(w._lens){w._lens.remove();w._lens=null;}if(w._mv)removeEventListener("pointermove",w._mv);if(w._esc)removeEventListener("keydown",w._esc);w._mv=w._esc=null;}
  w.onclose=stop;
}});
const h2c=async()=>{if(!window.html2canvas){await new Promise((res,rej)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js";s.onload=res;s.onerror=()=>rej(new Error("html2canvas failed to load"));document.head.append(s);});}return window.html2canvas;};
// Digital Color Meter: EyeDropper API where available, otherwise click a snapshot
WM.register({id:"digitalcolor",name:"Digital Color Meter",w:360,h:250,mount(w){
  const sw=h("div",{class:"dc-sw"}),hex=h("b",null,"#------"),rgb=h("small",null,"Pick a color from anywhere on the screen");
  const show=c=>{const m=c.match(/#?([0-9a-f]{6})/i);if(!m)return;const n=parseInt(m[1],16);sw.style.background="#"+m[1];hex.textContent="#"+m[1].toUpperCase();rgb.textContent="rgb("+(n>>16)+", "+((n>>8)&255)+", "+(n&255)+")";};
  const pick=async()=>{
    if(window.EyeDropper){try{const r=await new EyeDropper().open();show(r.sRGBHex);}catch(e){}return;}
    try{const cv=await (await h2c())(document.body,{backgroundColor:null,useCORS:true,logging:false,scale:1,ignoreElements:e=>e.tagName==="IFRAME"});const ov=h("div",{id:"dc-ov"},h("div",{class:"dc-hint"},"EyeDropper isn’t available in this browser — click anywhere to sample (Esc cancels)"));document.body.append(ov);
      const g=cv.getContext("2d");const off=()=>{ov.remove();removeEventListener("keydown",esc,true);};const esc=e=>{if(e.key==="Escape"){e.stopPropagation();off();}};addEventListener("keydown",esc,true);
      ov.onclick=e=>{const d=g.getImageData(Math.round(e.clientX),Math.round(e.clientY),1,1).data;show("#"+[d[0],d[1],d[2]].map(v=>v.toString(16).padStart(2,"0")).join(""));off();};}catch(e){rgb.textContent="Could not sample: "+e.message;}
  };
  w.body.style.flexDirection="column";w.body.append(h("div",{class:"stub dc"},sw,hex,rgb,h("button",{class:"btn primary",onclick:pick},"Pick Color"),h("small",null,window.EyeDropper?"Uses the browser’s EyeDropper.":"EyeDropper API unavailable here; using a snapshot sampler.")));
}});
// System Information: real values from the browser
WM.register({id:"sysinfo",name:"System Information",w:560,h:420,mount(w){
  const rows=[["Browser",navigator.userAgent.replace(/^Mozilla\/5.0 /,"")],["Platform",navigator.platform||"?"],["Language",navigator.language],["CPU cores",navigator.hardwareConcurrency||"?"],["Memory (approx.)",navigator.deviceMemory?navigator.deviceMemory+" GB":"not exposed"],["Screen",screen.width+" × "+screen.height+" @"+devicePixelRatio+"x"],["Viewport",innerWidth+" × "+innerHeight],["Color scheme",matchMedia("(prefers-color-scheme: dark)").matches?"Dark":"Light"],["Online",navigator.onLine?"Yes":"No"],["Touch points",navigator.maxTouchPoints||0],["Time zone",Intl.DateTimeFormat().resolvedOptions().timeZone]];
  w.body.style.flexDirection="column";w.body.append(h("div",{class:"sysinfo-body"},rows.map(r=>h("div",{class:"si-r"},h("b",null,r[0]),h("span",null,String(r[1]))))));
}});
// Disk Utility: browser storage estimate
WM.register({id:"diskutility",name:"Disk Utility",w:520,h:340,mount(w){
  const bar=h("i"),txt=h("small",null,"Reading browser storage…");w.body.style.flexDirection="column";
  w.body.append(h("div",{class:"stub"},h("div",{class:"stub-ic",html:A("diskutility")}),h("h2",null,"Macintosh HD (browser storage)"),h("div",{class:"du-bar"},bar),txt));
  (navigator.storage&&navigator.storage.estimate?navigator.storage.estimate():Promise.reject()).then(e=>{const u=e.usage||0,q=e.quota||1;bar.style.width=Math.max(1,u/q*100)+"%";txt.textContent=(u/1048576).toFixed(1)+" MB used of "+(q/1073741824).toFixed(1)+" GB available to this site";}).catch(()=>{txt.textContent="Storage estimate not available.";});
}});
// Console: captured console output
const CLOG=[];["log","info","warn","error"].forEach(k=>{const o=console[k].bind(console);console[k]=(...a)=>{try{CLOG.push([k,new Date().toLocaleTimeString(),a.map(x=>typeof x==="string"?x:(()=>{try{return JSON.stringify(x);}catch(e){return String(x);}})()).join(" ")]);if(CLOG.length>300)CLOG.shift();}catch(e){}o(...a);};});
WM.register({id:"console",name:"Console",w:680,h:420,mount(w){
  const list=h("div",{class:"cn-list"});w.body.style.flexDirection="column";w.body.append(h("div",{class:"cn"},list));
  const draw=()=>{list.innerHTML="";CLOG.slice(-200).forEach(l=>list.append(h("div",{class:"cn-l "+l[0]},h("span",null,l[1]),h("b",null,l[0]),h("code",null,l[2]))));if(!CLOG.length)list.append(h("div",{class:"muted",style:"padding:14px"},"No console messages yet."));list.scrollTop=1e9;};draw();const iv=setInterval(draw,1500);w.onclose=()=>clearInterval(iv);
}});
// Script Editor: run JavaScript in a sandboxed function
WM.register({id:"scripteditor",name:"Script Editor",w:600,h:420,mount(w){
  const ta=h("textarea",{class:"se-ta",spellcheck:"false"},"// JavaScript for the desktop, e.g.\nOS.notify({title:'Hello',body:'From Script Editor'});\nreturn 6*7;");const out=h("pre",{class:"se-out"},"Result appears here.");
  w.body.style.flexDirection="column";w.body.append(h("div",{class:"se"},h("div",{class:"se-bar"},h("button",{class:"btn primary",onclick:()=>{try{const r=new Function("OS","WM",ta.value)(OS,WM);out.textContent="=> "+(typeof r==="object"?JSON.stringify(r):String(r));}catch(e){out.textContent="Error: "+e.message;}}},"Run ▶")),ta,out));
}});
// Clock, Weather, Dictionary, Freeform, TextEdit, Voice Memos, Screen Time
WM.register({id:"clock",name:"Clock",w:560,h:300,mount(w){
  const zones=[["Cupertino","America/Los_Angeles"],["Burleson","America/Chicago"],["New York","America/New_York"],["London","Europe/London"],["Tokyo","Asia/Tokyo"]];const wrap=h("div",{class:"ck"});w.body.style.flexDirection="column";w.body.append(wrap);
  const draw=()=>{wrap.innerHTML="";zones.forEach(([n,z])=>{const d=new Date();const t=d.toLocaleTimeString("en-US",{timeZone:z,hour:"numeric",minute:"2-digit",second:"2-digit"});const parts=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:z,hour:"numeric",minute:"numeric",second:"numeric",hour12:false}).formatToParts(d).map(p=>[p.type,+p.value]));const hr=(parts.hour%12)*30+parts.minute/2,mn=parts.minute*6+parts.second/10,sc=parts.second*6;
    wrap.append(h("div",{class:"ck-c"},h("div",{class:"ck-face",html:'<i class="hh" style="transform:rotate('+hr+'deg)"></i><i class="mm" style="transform:rotate('+mn+'deg)"></i><i class="ss" style="transform:rotate('+sc+'deg)"></i>'}),h("b",null,n),h("small",null,t)));});};
  draw();const iv=setInterval(draw,1000);w.onclose=()=>clearInterval(iv);
}});
WM.register({id:"weather",name:"Weather",w:420,h:340,mount(w){
  const s=Store.get("wx",null);w.body.style.flexDirection="column";
  w.body.append(h("div",{class:"stub wx2"},s?[h("small",null,"Burleson, TX"),h("div",{class:"big"},(s.temp==null?"--":Math.round(s.temp))+"°"),h("small",null,"Latest reading from the desktop weather widget")]:[h("div",{class:"stub-ic",html:A("weather")}),h("h2",null,"Weather"),h("p",null,"No reading yet — the desktop weather widget will fill this in once it loads.")],h("button",{class:"btn",onclick:()=>Siri&&Siri.panelAsk("What's the weather?")},"Ask Siri for the forecast")));
}});
WM.register({id:"dictionary",name:"Dictionary",w:560,h:440,mount(w){
  const inp=h("input",{class:"input",placeholder:"Look up a word",style:"width:100%"}),out=h("div",{class:"dict-out"},"Type a word and press Return.");
  inp.addEventListener("keydown",async e=>{if(e.key!=="Enter"||!inp.value.trim())return;out.textContent="Looking up…";try{const r=await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/"+encodeURIComponent(inp.value.trim()));if(!r.ok)throw 0;const j=await r.json();out.innerHTML="";j.slice(0,1).forEach(en=>{out.append(h("h2",null,en.word),h("small",null,en.phonetic||""));en.meanings.forEach(m=>{out.append(h("h4",null,m.partOfSpeech));m.definitions.slice(0,3).forEach((d,i)=>out.append(h("p",null,(i+1)+". "+d.definition)));});});}catch(x){out.textContent="No definition found (or the dictionary service is unreachable).";}});
  w.body.style.flexDirection="column";w.body.append(h("div",{class:"dict"},inp,out));setTimeout(()=>inp.focus(),50);
}});
WM.register({id:"freeform",name:"Freeform",w:760,h:520,mount(w){
  const cv=h("canvas",{class:"ff-cv"});const col=h("input",{type:"color",value:"#0a84ff"});const clr=h("button",{class:"btn",onclick:()=>{const g=cv.getContext("2d");g.clearRect(0,0,cv.width,cv.height);}},"Clear");
  w.body.style.flexDirection="column";w.body.append(h("div",{class:"ff"},h("div",{class:"ff-bar"},col,clr),cv));
  const fit=()=>{const r=cv.getBoundingClientRect();if(r.width&&(cv.width!==Math.round(r.width)||cv.height!==Math.round(r.height))){const g=cv.getContext("2d"),img=cv.width?g.getImageData(0,0,cv.width,cv.height):null;cv.width=Math.round(r.width);cv.height=Math.round(r.height);if(img)g.putImageData(img,0,0);}};
  setTimeout(fit,50);const ro=window.ResizeObserver?new ResizeObserver(fit):null;if(ro)ro.observe(cv);w.onclose=()=>ro&&ro.disconnect();
  let drawing=false,lx=0,ly=0;cv.addEventListener("pointerdown",e=>{fit();drawing=true;const r=cv.getBoundingClientRect();lx=e.clientX-r.left;ly=e.clientY-r.top;cv.setPointerCapture(e.pointerId);});
  cv.addEventListener("pointermove",e=>{if(!drawing)return;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,g=cv.getContext("2d");g.strokeStyle=col.value;g.lineWidth=3;g.lineCap="round";g.beginPath();g.moveTo(lx,ly);g.lineTo(x,y);g.stroke();lx=x;ly=y;});
  cv.addEventListener("pointerup",()=>drawing=false);
}});
WM.register({id:"textedit",name:"TextEdit",w:620,h:440,mount(w){
  const ta=h("textarea",{class:"te-ta",spellcheck:"true",oninput:()=>Store.set("textedit",ta.value)});ta.value=Store.get("textedit","");w.body.style.flexDirection="column";w.body.append(ta);setTimeout(()=>ta.focus(),50);
}});
WM.register({id:"voicememos",name:"Voice Memos",w:420,h:300,mount(w){
  const b=h("button",{class:"btn primary",onclick:()=>{if(window.CC)CC.action("voice");setTimeout(()=>{b.textContent=window.CC&&CC.isOn&&CC.isOn("voice")?"Stop recording":"Record";},400);}},"Record");
  w.body.style.flexDirection="column";w.body.append(h("div",{class:"stub"},h("div",{class:"stub-ic",html:A("voicememos")}),h("h2",null,"Voice Memos"),h("p",null,"Records with your microphone (browser permission required). Finished recordings are added to the Music library."),b));
}});
WM.register({id:"screentime",name:"Screen Time",w:300,h:120,mount(w){setTimeout(()=>{WM.close(w);WM.open("settings",{pane:"screentime"});},0);}});
// Plain stand-ins
Object.keys(DESC).forEach(id=>{if(!WM.apps[id]){const n=NAMES[id]||(UTILS.find(u=>u[0]===id)||[0,id])[1];stubApp(id,n,DESC[id]);}});
["home","apps"].forEach(id=>{if(!WM.apps[id])stubApp(id,NAMES[id],id==="apps"?"The Applications panel.":"Control your smart home accessories.");});
WM.register({id:"apps",name:"Apps",w:300,h:120,mount(w){setTimeout(()=>{WM.close(w);OS.appsPanel(true);},0);}});
if(WM.apps.home)WM.apps.home.name="Home";
Object.keys(CATOF).forEach(id=>{if(WM.apps[id])WM.apps[id].cat=CATOF[id];});
UTILS.forEach(([id,n])=>{if(WM.apps[id]){WM.apps[id].cat="util";WM.apps[id].name=n;}});
Object.keys(NAMES).forEach(id=>{if(WM.apps[id])WM.apps[id].name=NAMES[id];});
WM.apps.tv&&(WM.apps.tv.name="Videos");
const catOf=id=>{const a=WM.apps[id];return a&&a.cat||"other";};
OS.catOf=catOf;OS.CATS=CATS;

/* ---------- Launchpad ---------- */
const PAGE1=["appstore","safari","mail","contacts","calendar","reminders","notes","facetime","messages","maps","findmy","photobooth","photos","preview","music","podcasts","tv","voicememos","weather","stocks","books","dictionary","calculator","freeform","home","clock","siri","settings","phone","automator","apps","@utilities","@games"];
const PER=32;
function defaultOrder(){
  const known=new Set(PAGE1);const gm=new Set(gamesIds());const rest=Object.values(WM.apps).filter(a=>!a.hidden&&a.id!=="launchpad"&&a.cat!=="util"&&!known.has(a.id)&&!gm.has(a.id)).map(a=>a.id);
  const pref=["discord","spotify","minecraft","doom","slimerancher","helloneighbor","iphone-mirroring","screentime"];const r2=pref.filter(x=>rest.includes(x)).concat(rest.filter(x=>!pref.includes(x)));
  return PAGE1.filter(x=>x[0]==="@"||WM.apps[x]).concat(r2);
}
function order(){
  const def=defaultOrder();const st=Store.get("lpOrder",null);if(!Array.isArray(st))return def;
  const ok=st.filter(x=>def.includes(x));const missing=def.filter(x=>!ok.includes(x));return ok.concat(missing);
}
const gamesIds=()=>Object.values(WM.apps).filter(a=>!a.hidden&&a.cat==="Games"&&a.id!=="minecraft").map(a=>a.id);
const label=id=>id==="@utilities"?"Utilities":id==="@games"?"Games":(WM.apps[id]?WM.apps[id].name:id);
const icon=id=>{if(id[0]!=="@")return A(id);const L=id==="@games"?gamesIds().slice(0,9):UTILS.slice(0,9).map(u=>u[0]);return '<div class="lp-fold">'+L.map(x=>'<span>'+A(x)+'</span>').join("")+'</div>';};
let page=0,query="",folderOpen=false,dragId=null;
const LP=()=>document.getElementById("launchpad");
function launch(id){closeLP();if(id[0]==="@")return;WM.open(id);}
function item(id,extra){
  const el=h("div",Object.assign({class:"lp-item","data-id":id,draggable:"true"},extra||{}),h("div",{class:"lp-ic",html:icon(id)}),h("span",{class:"lp-lbl"},label(id)));
  el.addEventListener("click",e=>{e.stopPropagation();if(id[0]==="@")openFolder(id);else launch(id);});
  el.addEventListener("dragstart",e=>{dragId=id;el.classList.add("drag");try{e.dataTransfer.setData("text/plain",id);e.dataTransfer.effectAllowed="move";}catch(x){}});
  el.addEventListener("dragend",()=>{dragId=null;el.classList.remove("drag");});
  el.addEventListener("dragover",e=>{if(dragId&&dragId!==id){e.preventDefault();el.classList.add("over");}});
  el.addEventListener("dragleave",()=>el.classList.remove("over"));
  el.addEventListener("drop",e=>{e.preventDefault();e.stopPropagation();el.classList.remove("over");if(!dragId||dragId===id)return;const o=order().filter(x=>x!==dragId);const i=o.indexOf(id);const from=order().indexOf(dragId),to=order().indexOf(id);o.splice(from<to?i+1:i,0,dragId);Store.set("lpOrder",o);dragId=null;render();});
  return el;
}
function render(){
  const lp=LP();if(!lp)return;const keep=lp.querySelector(".lp-search input");const had=keep&&document.activeElement===keep;
  lp.innerHTML="";
  const inp=h("input",{placeholder:"Search Applications",spellcheck:"false",value:query,oninput:e=>{query=e.target.value;page=0;renderGrid();}});
  const more=h("button",{class:"lp-more",title:"More",html:'<svg width="14" height="14" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="5" cy="8" r="1" fill="currentColor"/><circle cx="8" cy="8" r="1" fill="currentColor"/><circle cx="11" cy="8" r="1" fill="currentColor"/></svg>',onclick:e=>{e.stopPropagation();OS.showMenu(more,[{label:"Reset Layout",fn:()=>{Store.set("lpOrder",null);page=0;render();}},{label:"Open Applications Panel",fn:()=>{closeLP();OS.appsPanel(true);}}]);}});
  const sb=h("div",{class:"lp-search glass",onclick:e=>e.stopPropagation()},h("span",{class:"lp-mag",html:'<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="7" cy="7" r="4.6"/><path d="M10.5 10.5L14 14"/></svg>'}),inp,more);
  const grid=h("div",{class:"lp-area"}),dots=h("div",{class:"lp-dots"});
  lp.append(sb,grid,dots);lp._grid=grid;lp._dots=dots;
  renderGrid();if(had||!keep)setTimeout(()=>inp.focus(),20);
}
function filtered(){const q=query.trim().toLowerCase();if(!q)return null;return Object.values(WM.apps).filter(a=>!a.hidden&&a.id!=="launchpad"&&a.id!=="apps"&&a.name.toLowerCase().includes(q)).map(a=>a.id);}
function renderGrid(){
  const lp=LP();const grid=lp._grid,dots=lp._dots;grid.innerHTML="";dots.innerHTML="";
  const f=filtered();
  if(f){const pg=h("div",{class:"lp-page one"});f.forEach(id=>pg.append(item(id)));if(!f.length)pg.append(h("div",{class:"lp-none"},"No results for “"+query+"”"));grid.append(pg);return;}
  const o=order();const n=Math.max(1,Math.ceil(o.length/PER));page=Math.min(page,n-1);
  const track=h("div",{class:"lp-track",style:"transform:translateX(-"+page*100+"%)"});
  for(let p=0;p<n;p++){const pg=h("div",{class:"lp-page","data-page":p});o.slice(p*PER,(p+1)*PER).forEach(id=>pg.append(item(id)));track.append(pg);}
  grid.append(track);lp._track=track;
  for(let p=0;p<n;p++)dots.append(h("i",{class:"lp-dot"+(p===page?" on":""),"data-dot":p,onclick:e=>{e.stopPropagation();go(p);}}));
}
function go(p){const lp=LP();const n=Math.max(1,Math.ceil(order().length/PER));page=Math.max(0,Math.min(n-1,p));if(lp._track)lp._track.style.transform="translateX(-"+page*100+"%)";lp.querySelectorAll(".lp-dot").forEach((d,i)=>d.classList.toggle("on",i===page));}
function openFolder(kind){kind=kind||"@utilities";
  const lp=LP();closeFolder();folderOpen=true;
  const g=h("div",{class:"lp-fgrid"});(kind==="@games"?gamesIds().map(x=>[x,WM.apps[x].name]):UTILS).forEach(([id,n])=>{const it=h("div",{class:"lp-item","data-id":id,onclick:e=>{e.stopPropagation();launch(id);}},h("div",{class:"lp-ic",html:A(id)}),h("span",{class:"lp-lbl"},n));g.append(it);});
  const fo=h("div",{class:"lp-folder",onclick:e=>{if(e.target===fo){e.stopPropagation();closeFolder();}}},h("h2",null,kind==="@games"?"Games":"Utilities"),h("div",{class:"lp-fpanel glass",onclick:e=>e.stopPropagation()},g));
  lp.append(fo);Glass&&Glass.syncAll&&Glass.syncAll();
}
function closeFolder(){const f=LP()&&LP().querySelector(".lp-folder");if(f)f.remove();folderOpen=false;}
function closeLP(){const lp=LP();if(!lp)return;lp.classList.remove("on");document.documentElement.classList.remove("lp-open");closeFolder();}
OS.launchpad=function(show){
  const lp=LP();
  if(show===false||(show===undefined&&lp.classList.contains("on"))){closeLP();return;}
  query="";page=0;folderOpen=false;render();lp.classList.add("on");document.documentElement.classList.add("lp-open");
  lp.onclick=e=>{if(folderOpen){closeFolder();return;}closeLP();};
  Glass&&Glass.syncAll&&Glass.syncAll();
};
OS.lpEsc=()=>{const ap=document.getElementById("apps-panel");if(ap&&ap.classList.contains("on")){OS.appsPanel(false);return true;}if(folderOpen){closeFolder();return true;}return false;};
let wheelT=0;
addEventListener("wheel",e=>{const lp=LP();if(!lp||!lp.classList.contains("on")||query||folderOpen)return;const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(Math.abs(d)<30||Date.now()-wheelT<450)return;wheelT=Date.now();go(page+(d>0?1:-1));},{passive:true});
addEventListener("keydown",e=>{
  const lp=LP();
  if(lp&&lp.classList.contains("on")&&!folderOpen&&!query){if(e.key==="ArrowRight"){go(page+1);e.preventDefault();}else if(e.key==="ArrowLeft"){go(page-1);e.preventDefault();}}
},true);

/* ---------- Applications panel ---------- */
const SUGG=["safari","siri","stocks","settings","tv","voicememos","weather"];
let appsCat=null;
OS.appsPanel=function(show){
  let p=document.getElementById("apps-panel");
  if(show===false||(show===undefined&&p&&p.classList.contains("on"))){if(p)p.classList.remove("on");return;}
  if(!p){p=h("div",{id:"apps-panel",class:"glass"});document.body.append(p);}
  appsCat=null;drawApps(p);p.classList.add("on");if(OS.int&&OS.int.closeMenus)OS.int.closeMenus();Glass&&Glass.syncAll&&Glass.syncAll();
  if(!OS._apDoc){OS._apDoc=true;document.addEventListener("pointerdown",e=>{const q=document.getElementById("apps-panel");if(q&&q.classList.contains("on")&&!e.target.closest("#apps-panel,.menu,.pop,#dock-wrap"))q.classList.remove("on");},true);}
};
function drawApps(p){
  p.innerHTML="";
  const all=Object.values(WM.apps).filter(a=>!a.hidden&&a.id!=="launchpad"&&a.id!=="apps");
  const head=h("div",{class:"ap-head"},h("span",{class:"ap-ic",html:A("apps")}),h("h2",null,"Applications"),h("button",{class:"ap-more",title:"More",onclick:e=>{e.stopPropagation();OS.showMenu(e.currentTarget,[{label:"Open Launchpad",fn:()=>{p.classList.remove("on");OS.launchpad(true);}},{label:"Close",fn:()=>p.classList.remove("on")}]);}},"⋯"));
  const pills=h("div",{class:"ap-pills"},Object.keys(CATS).map(k=>h("button",{class:"ap-pill"+(appsCat===k?" on":""),"data-cat":k,onclick:()=>{appsCat=appsCat===k?null:k;drawApps(p);}},CATS[k])));
  const body=h("div",{class:"ap-body"});
  const cell=a=>h("div",{class:"ap-it",onclick:()=>{p.classList.remove("on");WM.open(a.id);}},h("div",{class:"ap-i",html:A(a.id)}),h("span",null,a.name));
  if(!appsCat){body.append(h("div",{class:"ap-grid sugg"},SUGG.map(id=>WM.apps[id]).filter(Boolean).map(cell)),h("hr"));}
  Object.keys(CATS).filter(k=>!appsCat||appsCat===k).forEach(k=>{const l=all.filter(a=>catOf(a.id)===k).sort((a,b)=>a.name.localeCompare(b.name));if(!l.length)return;body.append(h("h4",{class:"ap-h","data-sec":k},CATS[k]),h("div",{class:"ap-grid"},l.map(cell)));});
  p.append(head,pills,h("hr"),body);
}
})();
