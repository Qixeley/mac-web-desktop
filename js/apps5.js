/* Stocks (Yahoo chart data via the server proxy; never fabricated) and Find My (Geolocation + linked devices over PeerJS, Leaflet/OSM). */
(function(){
/* ================= Stocks ================= */
const DEF=["AAPL","MSFT","NVDA","TSLA","SPY"];
const cache=new Map();
async function chart(sym,range,interval){
  const k=sym+"|"+range+"|"+interval,c=cache.get(k);if(c&&Date.now()-c.t<60000)return c.v;
  const base=await Net.base();
  if(!base)throw Object.assign(new Error("Live quotes need the desktop server (npm start): Yahoo Finance blocks direct browser requests, and there is no free key-less CORS source, so this statically hosted copy shows no prices rather than fake ones."),{static:true});
  const r=await fetch(base+"/api/stocks/chart?symbol="+encodeURIComponent(sym)+"&range="+range+"&interval="+interval,{cache:"no-store"});
  if(!r.ok)throw new Error("Quote service returned HTTP "+r.status);
  const j=await r.json();const res=j.chart&&j.chart.result&&j.chart.result[0];
  if(!res){const e=j.chart&&j.chart.error;throw new Error(e&&e.description||"No data for "+sym);}
  const q=res.indicators.quote[0],ts=res.timestamp||[],pts=[];ts.forEach((t,i)=>{if(q.close[i]!=null)pts.push({t:t*1000,c:q.close[i]});});
  const v={sym,meta:res.meta,pts};cache.set(k,{t:Date.now(),v});return v;
}
const money=n=>n==null?"\u2014":n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const RANGES=[["1D","1d","5m"],["1W","5d","30m"],["1M","1mo","1d"],["1Y","1y","1d"]];
function spark(cv,pts,up){const dpr=Math.min(2,devicePixelRatio||1),W=cv.clientWidth||90,H=cv.clientHeight||30;cv.width=W*dpr;cv.height=H*dpr;const g=cv.getContext("2d");g.scale(dpr,dpr);
  if(pts.length<2)return;const mn=Math.min(...pts.map(p=>p.c)),mx=Math.max(...pts.map(p=>p.c)),sp=mx-mn||1;g.strokeStyle=up?"#30b455":"#ff453a";g.lineWidth=1.5;g.beginPath();
  pts.forEach((p,i)=>{const x=i/(pts.length-1)*(W-2)+1,y=H-3-((p.c-mn)/sp)*(H-6);i?g.lineTo(x,y):g.moveTo(x,y);});g.stroke();}
WM.register({id:"stocks",name:"Stocks",w:900,h:600,toolbar:true,mount(w){
  w.body.style.cssText="background:#fbfbfd;color:#1d1d1f;position:relative";
  let list=Store.get("stocks",DEF.slice()),sel=list[0],rangeI=0,rows={},data={};
  const side=h("div",{class:"st-side"}),listEl=h("div",{class:"st-list"}),det=h("div",{class:"st-det"});
  const inp=h("input",{class:"input",id:"st-add",placeholder:"Add symbol or company",autocomplete:"off"}),sug=h("div",{class:"st-sug"});
  side.append(h("div",{class:"st-addrow"},inp),sug,listEl,h("div",{class:"st-note",id:"st-upd"},""));
  w.body.append(side,det);
  const save=()=>Store.set("stocks",list);
  let sT=0;inp.addEventListener("input",()=>{clearTimeout(sT);const q=inp.value.trim();if(!q){sug.innerHTML="";return;}sT=setTimeout(async()=>{
    try{const b=await Net.base();if(!b)throw 0;const j=await (await fetch(b+"/api/stocks/search?q="+encodeURIComponent(q))).json();sug.innerHTML="";
      (j.quotes||[]).filter(x=>x.symbol).slice(0,6).forEach(x=>sug.append(h("div",{class:"st-sg","data-sym":x.symbol,onclick:()=>add(x.symbol)},h("b",null,x.symbol),h("span",null,x.shortname||x.longname||""))));}catch(e){sug.innerHTML="";}},250);});
  inp.addEventListener("keydown",e=>{if(e.key==="Enter"&&inp.value.trim())add(inp.value.trim().toUpperCase().replace(/[^A-Z0-9.^=\-]/g,""));});
  function add(s){s=String(s).toUpperCase();inp.value="";sug.innerHTML="";if(!s||list.includes(s)){sel=s||sel;draw();return;}list.push(s);save();sel=s;draw();refreshAll();}
  function remove(s){list=list.filter(x=>x!==s);save();if(sel===s)sel=list[0];draw();}
  function draw(){listEl.innerHTML="";rows={};
    list.forEach(s=>{const sp=h("canvas",{class:"st-spark"}),px=h("div",{class:"st-px"},"\u2026"),pc=h("div",{class:"st-pc"}),nm=h("div",{class:"st-nm"},"");
      const r=h("div",{class:"st-row"+(s===sel?" sel":""),"data-sym":s,onclick:()=>{sel=s;draw();},oncontextmenu:e=>{e.preventDefault();OS.showMenu&&OS.showMenu(e,[{label:"Remove "+s,fn:()=>remove(s)}]);}},
        h("div",{style:"flex:1;min-width:0"},h("b",null,s),nm),sp,h("div",{style:"text-align:right;min-width:74px"},px,pc),h("button",{class:"st-del",title:"Remove",onclick:e=>{e.stopPropagation();remove(s);}},"\u00D7"));
      listEl.append(r);rows[s]={r,sp,px,pc,nm};paintRow(s);});
    paintDetail();}
  function paintRow(s){const R=rows[s],d=data[s];if(!R)return;if(!d){R.px.textContent="\u2026";return;}
    if(d.err){R.px.textContent="n/a";R.pc.textContent="";R.pc.title=d.err;return;}
    const m=d.meta,price=m.regularMarketPrice,prev=m.chartPreviousClose!=null?m.chartPreviousClose:m.previousClose,ch=price-prev,pct=prev?ch/prev*100:0,up=ch>=0;
    R.nm.textContent=m.shortName||m.longName||"";R.px.textContent=money(price);R.pc.textContent=(up?"+":"")+pct.toFixed(2)+"%";R.pc.className="st-pc "+(up?"up":"dn");R.pc.dataset.pct=pct.toFixed(4);spark(R.sp,d.pts,up);}
  async function refreshAll(){let any=false,errs=[];
    await Promise.all(list.map(async s=>{try{const v=await chart(s,"1d","5m");data[s]=v;any=true;}catch(e){data[s]={err:e.message,static:e.static};errs.push(e);}paintRow(s);}));
    w.stk.loaded=Object.keys(data).filter(k=>data[k]&&!data[k].err).length;
    const u=$("#st-upd",w.el);if(u)u.textContent=any?"Updated "+new Date().toLocaleTimeString():"";paintDetail();}
  async function paintDetail(){det.innerHTML="";const s=sel;if(!s){det.append(h("div",{class:"st-empty"},"Add a symbol to get started"));return;}
    const d0=data[s];
    if(d0&&d0.err){det.append(h("div",{class:"st-unavail",id:"st-unavail"},h("b",null,"Data unavailable"),h("span",null,d0.err)));return;}
    const [lab,rg,iv]=RANGES[rangeI];const tabs=h("div",{class:"seg"},...RANGES.map((r,i)=>h("button",{class:"sg-b st-r"+(i===rangeI?" on":""),"data-r":r[0],onclick:()=>{rangeI=i;paintDetail();}},r[0])));
    const head=h("div",{class:"st-head"},h("div",null,h("h2",{style:"margin:0"},s),h("div",{class:"muted"},(d0&&d0.meta&&(d0.meta.longName||d0.meta.shortName))||"")),tabs);
    const px=h("div",{class:"st-big",id:"st-big"},"\u2026"),chg=h("div",{class:"st-chg"}),cv=h("canvas",{class:"st-cv",id:"st-cv"}),tip=h("div",{class:"st-tip"}),stats=h("div",{class:"st-stats"});
    det.append(head,px,chg,h("div",{class:"st-cvwrap"},cv,tip),stats);
    let v;try{v=await chart(s,rg,iv);}catch(e){det.innerHTML="";det.append(h("div",{class:"st-unavail",id:"st-unavail"},h("b",null,"Data unavailable"),h("span",null,e.message)));return;}
    if(sel!==s||!det.isConnected)return;const pts=v.pts;if(pts.length<2){det.innerHTML="";det.append(h("div",{class:"st-unavail"},h("b",null,"Data unavailable"),h("span",null,"No price points for this range (market closed?).")));return;}
    const first=lab==="1D"&&v.meta.chartPreviousClose!=null?v.meta.chartPreviousClose:pts[0].c,last=lab==="1D"||true?v.meta.regularMarketPrice:pts[pts.length-1].c,ch=last-first,pct=ch/first*100,up=ch>=0;
    px.textContent=money(last);chg.textContent=(up?"+":"")+money(ch)+" ("+(up?"+":"")+pct.toFixed(2)+"%) "+lab;chg.className="st-chg "+(up?"up":"dn");
    const m=v.meta;[["High",m.regularMarketDayHigh],["Low",m.regularMarketDayLow],["52w High",m.fiftyTwoWeekHigh],["52w Low",m.fiftyTwoWeekLow],["Prev close",m.chartPreviousClose!=null?m.chartPreviousClose:m.previousClose],["Currency",m.currency]].forEach(([k,x])=>stats.append(h("div",null,h("span",null,k),h("b",null,typeof x==="number"?money(x):(x||"\u2014")))));
    const paint=(hover)=>{const dpr=Math.min(2,devicePixelRatio||1),W=cv.clientWidth,H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;const g=cv.getContext("2d");g.scale(dpr,dpr);
      const mn=Math.min(...pts.map(p=>p.c)),mx=Math.max(...pts.map(p=>p.c)),pad=(mx-mn)*.08||1,lo=mn-pad,hi=mx+pad,L=8,R=58,T=8,B=22,X=i=>L+(i/(pts.length-1))*(W-L-R),Y=c=>T+(1-(c-lo)/(hi-lo))*(H-T-B);
      g.font="11px -apple-system,system-ui,sans-serif";g.fillStyle="#86868b";g.strokeStyle="rgba(0,0,0,.07)";g.lineWidth=1;
      for(let i=0;i<=4;i++){const c=lo+(hi-lo)*i/4,y=Y(c);g.beginPath();g.moveTo(L,y);g.lineTo(W-R,y);g.stroke();g.fillText(money(c),W-R+6,y+4);}
      for(let i=0;i<=4;i++){const k=Math.round(i/4*(pts.length-1)),d=new Date(pts[k].t);g.fillText(lab==="1D"||lab==="1W"?d.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"}):d.toLocaleDateString([],{month:"short",day:"numeric"}),Math.min(W-R-30,Math.max(L,X(k)-16)),H-6);}
      const col=up?"#30b455":"#ff453a";g.beginPath();pts.forEach((p,i)=>{i?g.lineTo(X(i),Y(p.c)):g.moveTo(X(i),Y(p.c));});g.strokeStyle=col;g.lineWidth=1.8;g.stroke();
      g.lineTo(X(pts.length-1),H-B);g.lineTo(X(0),H-B);g.closePath();const gr=g.createLinearGradient(0,T,0,H-B);gr.addColorStop(0,up?"rgba(48,180,85,.25)":"rgba(255,69,58,.25)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fill();
      if(hover!=null){const i=hover,x=X(i),y=Y(pts[i].c);g.strokeStyle="rgba(0,0,0,.3)";g.beginPath();g.moveTo(x,T);g.lineTo(x,H-B);g.stroke();g.fillStyle=col;g.beginPath();g.arc(x,y,4,0,7);g.fill();
        tip.style.display="block";tip.style.left=Math.min(W-R-110,Math.max(4,x-50))+"px";tip.textContent=money(pts[i].c)+" \u00B7 "+new Date(pts[i].t).toLocaleString([],{month:"short",day:"numeric",hour:lab==="1D"||lab==="1W"?"numeric":undefined,minute:lab==="1D"||lab==="1W"?"2-digit":undefined});}else tip.style.display="none";};
    paint();cv.addEventListener("pointermove",e=>{const r=cv.getBoundingClientRect(),W=r.width,x=e.clientX-r.left,i=Math.round((x-8)/(W-8-58)*(pts.length-1));if(i>=0&&i<pts.length)paint(i);});cv.addEventListener("pointerleave",()=>paint());
    w.stk.range=lab;w.stk.points=pts.length;w.stk.price=last;
  }
  w.stk={add,remove,refresh:refreshAll,get list(){return list.slice();},loaded:0};
  const iv=setInterval(()=>{if(!w.el.isConnected){clearInterval(iv);return;}cache.clear();refreshAll();},60000);w.onclose=()=>clearInterval(iv);
  draw();refreshAll();
}});

/* ================= Find My ================= */
let leafP=null;
const loadLeaflet=()=>leafP||(leafP=new Promise((res,rej)=>{if(window.L&&L.map)return res(L);const l=document.createElement("link");l.rel="stylesheet";l.href="assets/vendor/leaflet/leaflet.css";document.head.append(l);
  const s=document.createElement("script");s.src="assets/vendor/leaflet/leaflet.js";s.onload=()=>res(window.L);s.onerror=()=>{leafP=null;rej(new Error("Leaflet failed to load"));};document.head.append(s);}));
const FM={locs:Store.get("fmLocs",{}),subs:[],beeps:0,share:()=>!!Store.get("fmShare",false),emit(){FM.subs.forEach(f=>{try{f();}catch(e){}});}};
window.FindMyApp=FM;
const linked=()=>(window.Link?Link.devices():[]);
const isLinked=id=>linked().some(d=>d.id===id);
FM.here=()=>new Promise((res,rej)=>{if(!navigator.geolocation)return rej(new Error("Geolocation isn't available in this browser"));navigator.geolocation.getCurrentPosition(p=>res({lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy,ts:Date.now()}),e=>rej(new Error(e.code===1?"Location permission was denied":"Couldn't get a location ("+e.message+")")),{enableHighAccuracy:false,timeout:10000,maximumAge:60000});});
FM.beep=()=>{FM.beeps++;try{const ac=FM.ac||(FM.ac=new (window.AudioContext||window.webkitAudioContext)());ac.resume&&ac.resume();for(let i=0;i<4;i++){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=i%2?880:1175;g.gain.value=.25;o.connect(g);g.connect(ac.destination);o.start(ac.currentTime+i*.35);o.stop(ac.currentTime+i*.35+.22);}}catch(e){}};
FM.send=async(id,msg)=>{const c=await Comms.getConn(id);c.send(Object.assign({fm:1},msg));};
if(window.Comms)Comms.on("fm",async({id,d,conn})=>{
  if(!isLinked(id))return;   // only devices linked with a code can talk to Find My
  try{
    if(d.t==="req"){if(!FM.share()){conn.send({fm:1,t:"denied"});return;}try{const p=await FM.here();conn.send({fm:1,t:"loc",name:(OS.settings.name||"This device"),lat:p.lat,lng:p.lng,acc:p.acc,ts:p.ts});}catch(e){conn.send({fm:1,t:"denied",why:e.message});}}
    else if(d.t==="loc"){FM.locs[id]={lat:d.lat,lng:d.lng,acc:d.acc,ts:d.ts,name:d.name};Store.set("fmLocs",FM.locs);FM.emit();}
    else if(d.t==="denied"){FM.locs[id]=Object.assign({},FM.locs[id],{denied:true,pending:false,why:d.why||"Location sharing is off on that device",ts:Date.now()});FM.emit();}
    else if(d.t==="ping"){FM.beep();OS.notify({title:"Find My",body:"Playing a sound on this device",icon:"findmy",sound:false,timeout:4000});conn.send({fm:1,t:"pinged"});}
    else if(d.t==="pinged"){FM.pinged=(FM.pinged||0)+1;FM.emit();}
  }catch(e){console.warn("findmy",e);}
});
WM.register({id:"findmy",name:"Find My",w:940,h:620,toolbar:true,mount(w){
  w.body.style.cssText="background:#f5f5f7;color:#1d1d1f;position:relative";
  const side=h("div",{class:"fm-side"}),mapEl=h("div",{class:"fm-map",id:"fm-map"}),note=h("div",{class:"fm-note"},"Loading map\u2026");
  w.body.append(side,h("div",{style:"flex:1;position:relative;min-width:0"},mapEl,note));
  let map=null,markers={},me=null,meErr="",meLoading=false;
  const tog=h("input",{type:"checkbox",id:"fm-share",checked:FM.share()?"":null,onchange:()=>{Store.set("fmShare",tog.checked);}});if(FM.share())tog.checked=true;
  async function locateMe(){meLoading=true;meErr="";drawSide();try{me=await FM.here();}catch(e){me=null;meErr=e.message;}meLoading=false;drawSide();drawMarkers(true);}
  function dev(id){return linked().find(d=>d.id===id);}
  async function ask(id){try{FM.locs[id]=Object.assign({},FM.locs[id],{pending:true});drawSide();await FM.send(id,{t:"req"});setTimeout(()=>{if(FM.locs[id]&&FM.locs[id].pending){FM.locs[id].pending=false;FM.locs[id].why="No answer. Is Find My open on that device?";drawSide();}},8000);}
    catch(e){FM.locs[id]=Object.assign({},FM.locs[id],{pending:false,why:"That device isn't online right now"});drawSide();}}
  async function sound(id,btn){try{await FM.send(id,{t:"ping"});btn.textContent="Sound sent \u2713";setTimeout(()=>btn.textContent="Play Sound",2500);}catch(e){btn.textContent="Device offline";setTimeout(()=>btn.textContent="Play Sound",2500);}}
  function drawSide(){side.innerHTML="";side.append(h("h5",{class:"fm-h"},"Devices"));
    side.append(h("div",{class:"fm-dev",id:"fm-this"},h("div",{class:"fm-ic"},"\uD83D\uDCBB"),h("div",{style:"flex:1;min-width:0"},h("b",null,(OS.settings.name||"This device")+" (This device)"),h("div",{class:"fm-sub",id:"fm-this-sub"},meLoading?"Locating\u2026":me?"Located \u00B7 \u00B1"+Math.round(me.acc)+" m":meErr||"Location off")),h("button",{class:"btn",id:"fm-locate",onclick:locateMe},me?"Refresh":"Locate")));
    const L2=linked().filter(d=>d.id);
    if(!L2.length)side.append(h("div",{class:"fm-empty"},"No linked devices yet. In Settings \u203A account, use \u201CLink another device\u201D to link one with a code."));
    L2.forEach(d=>{const l=FM.locs[d.id]||{};const sb=h("button",{class:"btn",onclick:e=>sound(d.id,e.target)},"Play Sound");
      side.append(h("div",{class:"fm-dev","data-id":d.id},h("div",{class:"fm-ic"},d.kind==="phone"?"\uD83D\uDCF1":"\uD83D\uDCBB"),h("div",{style:"flex:1;min-width:0"},h("b",null,d.name||d.id),h("div",{class:"fm-sub"},l.pending?"Asking\u2026":l.lat!=null&&!l.denied?"Located "+new Date(l.ts).toLocaleTimeString():l.why||"Tap Locate")),
        h("div",{class:"fm-btns"},h("button",{class:"btn fm-loc",onclick:()=>ask(d.id)},"Locate"),sb)));});
    side.append(h("div",{class:"fm-opt"},h("label",null,tog,h("span",null," Share my location with linked devices")),h("div",{class:"fm-sub"},"Off by default. Linked devices can only ask while Find My is available on both.")));
    side.append(h("div",{class:"fm-sub",style:"margin-top:8px"},"Map data \u00A9 OpenStreetMap contributors"));}
  function drawMarkers(fit){if(!map)return;const L=window.L,pts=[];
    const put=(k,lat,lng,label,cls,acc)=>{if(markers[k]){markers[k].setLatLng([lat,lng]);}else markers[k]=L.marker([lat,lng],{icon:L.divIcon({className:"fm-pin "+cls,html:"<i></i><span>"+label.replace(/[<>&]/g,"")+"</span>",iconSize:[0,0]})}).addTo(map);
      if(markers[k+"-acc"]){markers[k+"-acc"].setLatLng([lat,lng]).setRadius(acc||0);}else if(acc)markers[k+"-acc"]=L.circle([lat,lng],{radius:acc,weight:1,color:"#0a84ff",fillOpacity:.1}).addTo(map);pts.push([lat,lng]);};
    if(me)put("me",me.lat,me.lng,"This device","me",me.acc);
    linked().forEach(d=>{const l=FM.locs[d.id];if(l&&l.lat!=null&&!l.denied)put("d"+d.id,l.lat,l.lng,d.name||d.id,"dev",l.acc);});
    w.fm.markers=Object.keys(markers).filter(k=>!/-acc$/.test(k));
    if(fit&&pts.length)map.fitBounds(pts,{maxZoom:15,padding:[60,60]});}
  const onLoc=()=>{if(!w.el.isConnected){const i=FM.subs.indexOf(onLoc);if(i>=0)FM.subs.splice(i,1);return;}drawSide();drawMarkers(true);};FM.subs.push(onLoc);
  OS.on&&OS.on("account",()=>{if(w.el.isConnected)drawSide();});if(window.Link)Link.on("devices",()=>{if(w.el.isConnected)drawSide();});
  w.onclose=()=>{const i=FM.subs.indexOf(onLoc);if(i>=0)FM.subs.splice(i,1);try{map&&map.remove();}catch(e){}};
  w.fm={locateMe,ask,drawSide,markers:[],map:null};
  drawSide();
  loadLeaflet().then(L=>{map=L.map(mapEl,{zoomControl:true,attributionControl:false}).setView([39.8,-98.6],4);L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"\u00A9 OpenStreetMap"}).addTo(map);w.fm.map=map;note.style.display="none";
    new ResizeObserver(()=>map.invalidateSize()).observe(mapEl);drawMarkers(true);}).catch(e=>{note.textContent="Map unavailable: "+e.message;});
  locateMe();
}});
})();
