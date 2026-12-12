/* Finder, Notes, Calculator, Settings, Launchpad */
(function(){
/* ---------- fake file system ---------- */
const f=(name,kind,extra)=>Object.assign({name,kind:kind||"file"},extra);
const FSroot={name:"Macintosh HD",kind:"dir",kids:[
 f("Applications","dir",{kids:[]}),
 f("Users","dir",{kids:[f("you","dir",{kids:[
   f("Desktop","dir",{kids:[f("Welcome.txt","file",{text:"Welcome to macOS Web Desktop!\n\nOpen Messages, FaceTime or Phone, share your ID with a friend, and call them peer-to-peer."}),f("Screenshot.png","image")]}),
   f("Documents","dir",{kids:[f("Trip plan.txt","file",{text:"Day 1: Golden Gate\nDay 2: Big Sur drive"}),f("Budget.numbers"),f("Projects","dir",{kids:[f("website","dir",{kids:[f("index.html")]}),f("todo.txt","file",{text:"- ship it"})]})]}),
   f("Downloads","dir",{kids:[f("installer.dmg"),f("photo-001.jpg","image"),f("notes.pdf")]}),
   f("Pictures","dir",{kids:[f("Golden Gate.jpg","image"),f("Beach.jpg","image"),f("Friends.png","image")]}),
   f("Music","dir",{kids:[f("Playlist.m3u")]})]})]}),
 f("System","dir",{kids:[]}),f("Library","dir",{kids:[]})]};
window.FS={root:FSroot,
  get(path){const parts=path.split("/").filter(Boolean);let n=FSroot;for(const p of parts){const k=(n.kids||[]).find(x=>x.name===p);if(!k)return null;n=k;}return n;},
  search(q){const out=[];(function walk(n,p){(n.kids||[]).forEach(k=>{const kp=p+"/"+k.name;if(k.name.toLowerCase().includes(q))out.push({name:k.name,path:kp,dir:k.kind==="dir",parent:p||"/"});walk(k,kp);});})(FSroot,"");return out.slice(0,6);}};
const HOME="/Users/you";

WM.register({id:"finder",name:"Finder",w:820,h:520,toolbar:true,mount(w,opts){
  let path=(opts&&opts.path)||HOME+"/Documents",hist=[path],hi=0,sel=null;
  const grid=h("div",{class:"fin-grid"}),crumb=h("div",{class:"fin-path"});
  const places=[["Recents","/Users/you/Downloads","🕘"],["Applications","__apps","🅰️"],["Desktop",HOME+"/Desktop","🖥️"],["Documents",HOME+"/Documents","📄"],["Downloads",HOME+"/Downloads","⬇️"],["Pictures",HOME+"/Pictures","🖼️"],["Music",HOME+"/Music","🎵"]];
  const side=h("div",{class:"sidebar"},h("h5",null,"Favorites"),places.map(p=>h("div",{class:"sb-item","data-p":p[1],onclick:()=>goto(p[1])},h("span",null,p[2]),p[0])),h("h5",null,"Locations"),h("div",{class:"sb-item",onclick:()=>goto("/")},h("span",null,"💽"),"Macintosh HD"));
  const back=h("button",{class:"btn",html:Icons.sym("back",14,1.8),onclick:()=>{if(hi>0){hi--;path=hist[hi];render();}}}),fwd=h("button",{class:"btn",html:Icons.sym("fwd",14,1.8),onclick:()=>{if(hi<hist.length-1){hi++;path=hist[hi];render();}}});
  const ttl=h("div",{class:"title",style:"font-weight:600"},"Documents");
  w.custom.append(back,fwd,ttl);w.custom.style.gap="8px";
  w.body.append(side,h("div",{class:"fin-main"},crumb,grid));
  function goto(p){path=p;hist=hist.slice(0,hi+1);hist.push(p);hi=hist.length-1;render();}
  function render(){
    const apps=Object.values(WM.apps).filter(a=>a.id!=="launchpad");
    const isApps=path==="__apps";const node=isApps?{kids:apps.map(a=>({name:a.name,kind:"app",id:a.id}))}:FS.get(path);
    const name=isApps?"Applications":(path==="/"?"Macintosh HD":path.split("/").pop());ttl.textContent=name;
    crumb.textContent=isApps?"Applications":(path==="/"?"Macintosh HD":"Macintosh HD ▸ "+path.split("/").filter(Boolean).join(" ▸ "));
    $$(".sb-item",side).forEach(s=>s.classList.toggle("sel",s.dataset.p===path));
    back.disabled=hi<=0;fwd.disabled=hi>=hist.length-1;
    grid.innerHTML="";
    if(!node||!node.kids||!node.kids.length){grid.append(h("div",{class:"empty",style:"grid-column:1/-1"},"This folder is empty"));return;}
    node.kids.forEach(k=>{
      const ic=k.kind==="app"?Icons.app(k.id):k.kind==="dir"?Icons.app("folder"):k.kind==="image"?Icons.app("image"):Icons.app("file");
      const it=h("div",{class:"fin-it"},h("div",{html:ic,style:"width:54px;height:54px"}),k.name);
      it.addEventListener("click",()=>{$$(".fin-it",grid).forEach(x=>x.classList.remove("sel"));it.classList.add("sel");});
      it.addEventListener("dblclick",()=>{
        if(k.kind==="app")WM.open(k.id);else if(k.kind==="dir")goto((path==="/"?"":path)+"/"+k.name);
        else if(k.kind==="image"||/\.pdf$/i.test(k.name)){const WP=OS.WALLPAPERS||[];const fp=/\.pdf$/i.test(k.name)?"assets/docs/notes.pdf":(/Golden/i.test(k.name)&&WP[0]?WP[0].file:["assets/photos/pink-flowers.jpg","assets/photos/pink-dahlia.jpg","assets/photos/cherry-blossom.jpg"][Math.abs([...k.name].reduce((x,c)=>x+c.charCodeAt(0),0))%3]);window.PreviewApp?PreviewApp.open(fp,k.name):0;}
        else if(k.text!=null){const n=Store.get("notes",[]);n.unshift({id:Date.now(),text:k.name.replace(/\.txt$/,"")+"\n"+k.text,ts:Date.now()});Store.set("notes",n);WM.open("notes");OS.emit("notes");}
        else OS.notify({title:k.name,body:"Quick Look isn't available for this file.",icon:"finder",sound:false,timeout:2500});});
      grid.append(it);});
  }
  w.goto=goto;w.onopen=o=>{if(o&&o.path)goto(o.path);};
  render();
}});

/* ---------- Notes ---------- */
WM.register({id:"notes",name:"Notes",w:760,h:500,mount(w){
  let notes=Store.get("notes",null);if(!notes||!notes.length)notes=[{id:1,text:"Welcome to Notes\nNotes are saved in this browser (localStorage). Try the Liquid Glass slider in System Settings › Appearance.",ts:Date.now()}];
  let cur=notes[0].id;
  const list=h("div",{class:"nt-list"}),ed=h("textarea",{class:"nt-ed",placeholder:"Start typing…",spellcheck:"false"});
  const save=()=>Store.set("notes",notes);
  const add=h("button",{class:"btn",html:Icons.sym("compose",15,1.6),title:"New note",onclick:()=>{const n={id:Date.now(),text:"",ts:Date.now()};notes.unshift(n);cur=n.id;save();render();ed.focus();}});
  const del=h("button",{class:"btn",html:Icons.sym("trashc",15,1.6),title:"Delete",onclick:()=>{notes=notes.filter(n=>n.id!==cur);if(!notes.length)notes=[{id:Date.now(),text:"",ts:Date.now()}];cur=notes[0].id;save();render();}});
  w.tools.append(del,add);w.def.title="Notes";
  const ttl=$(".title",w.tb);
  w.body.append(list,ed);
  function render(){list.innerHTML="";notes.sort((a,b)=>b.ts-a.ts).forEach(n=>{const lines=n.text.split("\n");list.append(h("div",{class:"nt-it"+(n.id===cur?" sel":""),onclick:()=>{cur=n.id;render();}},h("b",null,lines[0]||"New Note"),h("span",null,new Date(n.ts).toLocaleDateString()+" "+(lines[1]||"No additional text"))));});
    const n=notes.find(x=>x.id===cur);ed.value=n?n.text:"";}
  ed.addEventListener("input",()=>{const n=notes.find(x=>x.id===cur);if(!n)return;n.text=ed.value;n.ts=Date.now();save();const it=$(".nt-it.sel",list);if(it){const lines=n.text.split("\n");it.firstChild.textContent=lines[0]||"New Note";it.lastChild.textContent=new Date(n.ts).toLocaleDateString()+" "+(lines[1]||"No additional text");}});
  OS.on("notes",()=>{if(w.el.isConnected){notes=Store.get("notes",notes);cur=notes[0].id;render();}});
  render();
}});

/* ---------- Calculator ---------- */
WM.register({id:"calculator",name:"Calculator",w:300,h:470,bare:true,mount(w){
  w.el.style.minWidth="260px";
  let cur="0",acc=null,op=null,fresh=true;
  const disp=h("div",{class:"disp"},"0");
  const fmt=n=>{if(!isFinite(n))return"Error";let s=String(+n.toPrecision(12));if(s.includes("e"))return s;const[a,b]=s.split(".");return a.replace(/\B(?=(\d{3})+(?!\d))/g,",")+(b?"."+b:"");};
  const show=()=>{const t=cur==="Error"?cur:fmt(parseFloat(cur.replace(/,/g,"")))+(cur.endsWith(".")?".":"");disp.textContent=cur.includes(".")&&!cur.endsWith(".")&&/0$/.test(cur)?cur:t;disp.style.fontSize=(disp.textContent.length>9?32:46)+"px";};
  const calc=(a,b,o)=>o==="+"?a+b:o==="−"?a-b:o==="×"?a*b:o==="÷"?(b===0?NaN:a/b):b;
  const press=k=>{
    if(/\d/.test(k)){if(fresh||cur==="0"||cur==="Error"){cur=k;fresh=false;}else if(cur.replace(/[-.]/g,"").length<12)cur+=k;}
    else if(k==="."){if(fresh){cur="0.";fresh=false;}else if(!cur.includes("."))cur+=".";}
    else if(k==="AC"){cur="0";acc=null;op=null;fresh=true;}
    else if(k==="±"){cur=cur.startsWith("-")?cur.slice(1):(cur==="0"?cur:"-"+cur);}
    else if(k==="%"){cur=String(parseFloat(cur)/100);fresh=true;}
    else if("+−×÷".includes(k)){const v=parseFloat(cur);if(op&&!fresh){acc=calc(acc,v,op);cur=String(acc);}else acc=v;op=k;fresh=true;}
    else if(k==="="){if(op!==null){const v=parseFloat(cur);acc=calc(acc,v,op);cur=isFinite(acc)?String(acc):"Error";op=null;fresh=true;}}
    show();
    ab.textContent=cur==="0"&&acc===null?"AC":"C";
  };
  const ab=h("button",{class:"fn"},"AC");
  const keys=[[ab,"AC"],["±","fn"],["%","fn"],["÷","op"],"7","8","9",["×","op"],"4","5","6",["−","op"],"1","2","3",["+","op"],["0","z"],".",["=","op"]];
  const pad=h("div",{class:"calc"},disp);
  keys.forEach(k=>{let b;if(Array.isArray(k)){if(k[0] instanceof Node){b=k[0];}else b=h("button",{class:k[1]},k[0]);}else b=h("button",null,k);if(!b.onclick)b.addEventListener("click",()=>press(b.textContent));pad.append(b);});
  ab.addEventListener("click",()=>press("AC"));
  w.body.append(pad);
  w.el.addEventListener("keydown",e=>{const m={"*":"×","/":"÷","-":"−","Enter":"=","Escape":"AC"};const k=m[e.key]||e.key;if(/^[\d.+%=]$|^[×÷−]$|^AC$/.test(k)){e.preventDefault();press(k);}});
  w.el.tabIndex=0;
}});

WM.register({id:"launchpad",name:"Launchpad",w:300,h:200,mount(w){setTimeout(()=>{WM.close(w);OS.launchpad(true);},0);}});
})();
