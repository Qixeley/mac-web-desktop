/* Photo Booth (webcam + effects, photos saved to the Photos library in IndexedDB) and Preview (images + PDFs via a vendored pdf.js). */
(function(){
const FX=[["normal","Normal"],["sepia","Sepia"],["bw","B&W"],["comic","Comic"],["thermal","Thermal"],["mirror","Mirror"],["bulge","Bulge"],["xray","X-Ray"]];
const lut=(()=>{const st=[[0,0,0,0],[.2,20,20,160],[.4,150,20,170],[.6,230,40,40],[.8,255,200,40],[1,255,255,230]],o=new Uint8Array(768);
  for(let i=0;i<256;i++){const t=i/255;let a=st[0],b=st[1];for(let k=0;k<st.length-1;k++){if(t>=st[k][0]){a=st[k];b=st[k+1];}}const u=(t-a[0])/(b[0]-a[0]||1);for(let c=0;c<3;c++)o[i*3+c]=a[c+1]+(b[c+1]-a[c+1])*Math.min(1,u);}return o;})();
const bulgeMap=(W,H)=>{const m=new Int32Array(W*H),cx=W/2,cy=H/2,R=Math.min(W,H)/2;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=x-cx,dy=y-cy,r=Math.hypot(dx,dy)/R;let sx=x,sy=y;if(r<1&&r>0){const k=(0.45+0.55*r);sx=cx+dx*k;sy=cy+dy*k;}m[y*W+x]=(Math.max(0,Math.min(H-1,sy|0))*W+Math.max(0,Math.min(W-1,sx|0)))*4;}return m;};
function applyFx(name,id,tmp){const d=id.data,n=d.length;
  if(name==="sepia"){for(let i=0;i<n;i+=4){const r=d[i],g=d[i+1],b=d[i+2];d[i]=Math.min(255,r*.393+g*.769+b*.189);d[i+1]=Math.min(255,r*.349+g*.686+b*.168);d[i+2]=Math.min(255,r*.272+g*.534+b*.131);}}
  else if(name==="bw"){for(let i=0;i<n;i+=4){const l=d[i]*.299+d[i+1]*.587+d[i+2]*.114;d[i]=d[i+1]=d[i+2]=l;}}
  else if(name==="xray"){for(let i=0;i<n;i+=4){const l=255-(d[i]*.299+d[i+1]*.587+d[i+2]*.114);d[i]=l*.8;d[i+1]=l*.95;d[i+2]=Math.min(255,l*1.1);}}
  else if(name==="thermal"){for(let i=0;i<n;i+=4){const l=(d[i]*.299+d[i+1]*.587+d[i+2]*.114)|0;d[i]=lut[l*3];d[i+1]=lut[l*3+1];d[i+2]=lut[l*3+2];}}
  else if(name==="comic"){const W=id.width,H=id.height,L=new Uint8Array(W*H);for(let i=0,p=0;i<n;i+=4,p++)L[p]=d[i]*.299+d[i+1]*.587+d[i+2]*.114;
    for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const p=y*W+x,e=Math.abs(L[p+1]-L[p-1])+Math.abs(L[p+W]-L[p-W]),i=p*4;
      if(e>48){d[i]=d[i+1]=d[i+2]=0;}else{d[i]=((d[i]>>6)<<6)+32;d[i+1]=((d[i+1]>>6)<<6)+32;d[i+2]=((d[i+2]>>6)<<6)+32;}}}
  else if(name==="mirror"){const W=id.width,H=id.height;for(let y=0;y<H;y++)for(let x=0;x<W/2;x++){const a=(y*W+x)*4,b=(y*W+(W-1-x))*4;d[b]=d[a];d[b+1]=d[a+1];d[b+2]=d[a+2];}}
  else if(name==="bulge"){const m=tmp.map;const s=new Uint8ClampedArray(d);for(let p=0,i=0;i<n;i+=4,p++){const j=m[p];d[i]=s[j];d[i+1]=s[j+1];d[i+2]=s[j+2];}}
}
WM.register({id:"photobooth",name:"Photo Booth",w:760,h:620,mount(w){
  const W=640,H=360;
  w.body.style.cssText="flex-direction:column;background:#fff;color:#111;position:relative;overflow:hidden";
  const cv=h("canvas",{class:"pb-cv",width:W,height:H}),ctx=cv.getContext("2d",{willReadFrequently:true});
  const vid=document.createElement("video");vid.muted=true;vid.playsInline=true;vid.setAttribute("playsinline","");
  const msg=h("div",{class:"pb-msg"},"Starting camera\u2026"),cd=h("div",{class:"pb-cd"}),flash=h("div",{class:"pb-flash"});
  const stage=h("div",{class:"pb-stage"},cv,msg,cd,flash);
  let fx="normal",stream=null,raf=0,busy=false,live=false,frames=0;const tmp={map:bulgeMap(W,H)};
  const fxBar=h("div",{class:"pb-fx"});
  const fxBtns=FX.map(([id,label])=>{const b=h("button",{class:"pb-fxb"+(id===fx?" on":""),"data-fx":id,onclick:()=>setFx(id)},label);fxBar.append(b);return b;});
  function setFx(id){fx=id;fxBtns.forEach(b=>b.classList.toggle("on",b.dataset.fx===id));w.pb.fx=id;}
  const shutter=h("button",{class:"pb-shutter",title:"Take Photo",onclick:()=>snap()},h("span",null));
  const strip=h("div",{class:"pb-strip"});
  w.body.append(stage,fxBar,h("div",{class:"pb-bar"},h("div",{style:"flex:1"}),shutter,h("div",{style:"flex:1;text-align:right;font-size:11px;opacity:.6;padding-right:12px"},"Photos are saved to Photos")),strip);
  function frame(){raf=requestAnimationFrame(frame);
    if(!live||vid.readyState<2)return;
    ctx.save();ctx.translate(W,0);ctx.scale(-1,1);ctx.drawImage(vid,0,0,W,H);ctx.restore();
    if(fx!=="normal"){const id=ctx.getImageData(0,0,W,H);applyFx(fx,id,tmp);ctx.putImageData(id,0,0);}frames++;w.pb.frames=frames;}
  async function start(){
    try{
      if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error("this browser/origin has no camera API (needs https or localhost)");
      stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720}},audio:false});
      vid.srcObject=stream;await vid.play();live=true;msg.style.display="none";w.pb.live=true;
    }catch(e){live=false;shutter.disabled=true;{const nm=e&&e.name;msg.textContent=nm==="NotAllowedError"?"Camera access was denied. Allow camera access for this site in your browser settings, then reopen Photo Booth.":nm==="NotFoundError"?"No camera was found on this device.":"Camera unavailable: "+(e&&e.message||e);}msg.classList.add("err");w.pb.error=String(e&&e.message||e);}
    frame();
  }
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  async function snap(count){
    if(busy||!live)return;busy=true;shutter.disabled=true;
    const n=count==null?3:count;for(let i=n;i>=1;i--){cd.textContent=String(i);cd.classList.add("on");await wait(w.pb.tick||1000);}
    cd.classList.remove("on");cd.textContent="";flash.classList.add("on");setTimeout(()=>flash.classList.remove("on"),180);
    const blob=await new Promise(r=>cv.toBlob(r,"image/jpeg",.92));const ts=Date.now(),d=new Date(ts);
    const rec={id:"pb-"+ts,name:"Photo Booth "+d.toLocaleDateString("en-US",{month:"short",day:"numeric"})+" at "+d.toLocaleTimeString("en-US"),ts,src:"photobooth",blob};
    await DB.put("photos",rec);OS.emit("photos");w.pb.shots=(w.pb.shots||0)+1;await refresh();busy=false;shutter.disabled=!live;return rec;
  }
  let urls=[];
  async function refresh(){urls.forEach(u=>URL.revokeObjectURL(u));urls=[];strip.innerHTML="";
    const all=(await DB.all("photos")).filter(p=>p.src==="photobooth").sort((a,b)=>b.ts-a.ts);
    all.slice(0,12).forEach(p=>{const u=URL.createObjectURL(p.blob);urls.push(u);
      strip.append(h("div",{class:"pb-th",title:p.name,style:"background-image:url("+u+")",onclick:()=>{if(window.PreviewApp)PreviewApp.open(p.blob,p.name+".jpg");}},
        h("button",{class:"pb-dl",title:"Download",onclick:e=>{e.stopPropagation();const a=document.createElement("a");a.href=u;a.download=p.name+".jpg";document.body.append(a);a.click();a.remove();}},"\u2193"),h("button",{class:"pb-x",title:"Delete",onclick:async e=>{e.stopPropagation();await DB.del("photos",p.id);OS.emit("photos");refresh();}},"\u00D7")));});
    if(!all.length)strip.append(h("div",{class:"pb-empty"},"Your photos appear here"));w.pb.count=all.length;}
  w.pb={fx,snap,setFx,refresh,live:false,tick:1000,shots:0};
  w.onclose=()=>{cancelAnimationFrame(raf);live=false;if(stream)stream.getTracks().forEach(t=>t.stop());urls.forEach(u=>URL.revokeObjectURL(u));};
  refresh();start();
}});

/* ---------------- Preview ---------------- */
let pdfLoad=null;
const loadPdf=()=>pdfLoad||(pdfLoad=new Promise((res,rej)=>{if(window.pdfjsLib)return res(window.pdfjsLib);const s=document.createElement("script");s.src="assets/vendor/pdfjs/pdf.min.js";
  s.onload=()=>{pdfjsLib.GlobalWorkerOptions.workerSrc=new URL("assets/vendor/pdfjs/pdf.worker.min.js",document.baseURI).href;res(window.pdfjsLib);};s.onerror=()=>{pdfLoad=null;rej(new Error("pdf.js failed to load"));};document.head.append(s);}));
WM.register({id:"preview",name:"Preview",w:860,h:620,toolbar:true,mount(w,opts){
  w.body.style.cssText="background:#e9e9ee;position:relative";
  let doc=null,page=0,zoom=1,rot=0,fit=true,token=0;
  const side=h("div",{class:"pv-side"}),main=h("div",{class:"pv-main"}),empty=h("div",{class:"pv-empty"},h("b",null,"Open an image or PDF"),h("span",null,"Choose a file, or drop one on this window")),status=h("div",{class:"pv-status"});
  const inp=h("input",{type:"file",accept:"image/*,application/pdf,.pdf",multiple:"",style:"display:none",id:"pv-file"});
  inp.addEventListener("change",()=>{[...inp.files].forEach(f=>open(f,f.name));inp.value="";});
  const B=(t,title,fn,id)=>h("button",{class:"btn",title,id,onclick:fn},t);
  w.tools.append(B("Open\u2026","Open a file",()=>inp.click(),"pv-open"),B("\u2212","Zoom out",()=>setZoom(zoom/1.25),"pv-zo"),B("+","Zoom in",()=>setZoom(zoom*1.25),"pv-zi"),B("Fit","Zoom to fit",()=>{fit=true;render();},"pv-fit"),B("\u21BB","Rotate",()=>{rot=(rot+90)%360;render();},"pv-rot"),B("Export as PNG","Export the current page as PNG",()=>exportPng(),"pv-exp"));
  w.body.append(inp,side,main,empty,status);
  const setZoom=z=>{fit=false;zoom=Math.max(.1,Math.min(8,z));render();};
  const isPdf=(src,name)=>/pdf/i.test(src&&src.type||"")||/\.pdf($|\?)/i.test(name||(typeof src==="string"?src:""));
  async function open(src,name){
    name=name||(typeof src==="string"?src.split("/").pop():"Image");
    try{
      if(isPdf(src,name)){const lib=await loadPdf();const buf=typeof src==="string"?await (await fetch(src)).arrayBuffer():await src.arrayBuffer();
        const pdf=await lib.getDocument({data:buf}).promise;doc={kind:"pdf",name,pdf,n:pdf.numPages,items:[]};page=0;}
      else{const url=typeof src==="string"?src:URL.createObjectURL(src);
        const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error("Could not read that image"));i.src=url;});
        if(!doc||doc.kind!=="image")doc={kind:"image",name,items:[]};doc.items.push({name,url,img});doc.n=doc.items.length;doc.name=doc.n>1?doc.n+" images":name;page=doc.n-1;}
      rot=0;fit=true;empty.style.display="none";w.pv.doc=doc;try{w.setTitle&&w.setTitle("Preview \u2014 "+doc.name);}catch(e){}
      buildSide();render();
    }catch(e){status.textContent="Could not open "+name+": "+(e&&e.message||e);status.classList.add("on");setTimeout(()=>status.classList.remove("on"),4000);}
  }
  let sideTok=0;
  async function buildSide(){side.innerHTML="";const t=++sideTok;
    for(let i=0;i<doc.n;i++){const c=h("canvas",{class:"pv-th"+(i===page?" sel":""),"data-i":i,onclick:()=>{page=i;rot=0;fit=true;[...side.children].forEach((x,k)=>x.classList.toggle("sel",k===i));render();}});side.append(c);
      const g=c.getContext("2d");
      if(doc.kind==="image"){const im=doc.items[i].img,k=Math.min(110/im.naturalWidth,80/im.naturalHeight);c.width=Math.max(1,im.naturalWidth*k|0);c.height=Math.max(1,im.naturalHeight*k|0);g.drawImage(im,0,0,c.width,c.height);}
      else{const p=await doc.pdf.getPage(i+1);if(t!==sideTok)return;const v=p.getViewport({scale:1}),k=110/v.width,vv=p.getViewport({scale:k});c.width=vv.width|0;c.height=vv.height|0;p.render({canvasContext:g,viewport:vv});}}
  }
  let cur=null;
  async function render(){
    if(!doc)return;const t=++token;main.innerHTML="";
    const avail={w:main.clientWidth-40||600,h:main.clientHeight-40||400};
    if(doc.kind==="image"){const it=doc.items[page],im=it.img,sw=rot%180?im.naturalHeight:im.naturalWidth,sh=rot%180?im.naturalWidth:im.naturalHeight;
      if(fit)zoom=Math.min(avail.w/sw,avail.h/sh,1);
      const c=h("canvas",{class:"pv-page"});c.width=Math.round(sw*zoom);c.height=Math.round(sh*zoom);const g=c.getContext("2d");g.translate(c.width/2,c.height/2);g.rotate(rot*Math.PI/180);g.scale(zoom,zoom);g.drawImage(im,-im.naturalWidth/2,-im.naturalHeight/2);
      main.append(c);cur=c;status.textContent=it.name+" \u00B7 "+im.naturalWidth+"\u00D7"+im.naturalHeight+" \u00B7 "+Math.round(zoom*100)+"%";}
    else{const p=await doc.pdf.getPage(page+1);if(t!==token)return;const v0=p.getViewport({scale:1,rotation:rot});if(fit)zoom=Math.min(avail.w/v0.width,2);
      const dpr=Math.min(2,devicePixelRatio||1),v=p.getViewport({scale:zoom*dpr,rotation:rot});const c=h("canvas",{class:"pv-page"});c.width=v.width|0;c.height=v.height|0;c.style.width=(v.width/dpr)+"px";c.style.height=(v.height/dpr)+"px";
      await p.render({canvasContext:c.getContext("2d"),viewport:v}).promise;if(t!==token)return;main.append(c);cur=c;status.textContent=doc.name+" \u00B7 page "+(page+1)+" of "+doc.n+" \u00B7 "+Math.round(zoom*100)+"%";}
    w.pv.zoom=zoom;w.pv.rot=rot;w.pv.page=page;w.pv.rendered=(w.pv.rendered||0)+1;
  }
  function exportPng(){if(!cur)return;cur.toBlob(b=>{const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=(doc.name||"Preview").replace(/\.[a-z0-9]+$/i,"")+(doc.kind==="pdf"?"-page"+(page+1):"")+".png";document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);w.pv.exported=a.download;},"image/png");}
  ["dragover","dragenter"].forEach(ev=>w.el.addEventListener(ev,e=>{e.preventDefault();}));
  w.el.addEventListener("drop",e=>{e.preventDefault();[...(e.dataTransfer&&e.dataTransfer.files||[])].forEach(f=>open(f,f.name));});
  new ResizeObserver(()=>{if(doc&&fit)render();}).observe(main);
  w.pv={open,exportPng,doc:null};
  const take=o=>{if(o&&o.src)open(o.src,o.name);};w.onopen=take;take(opts);
}});
window.PreviewApp={open:(src,name)=>WM.open("preview",{src,name})};
})();
