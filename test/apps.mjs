// Real apps: Photo Booth, Preview, Books, Podcasts, Stocks (needs the server + internet). Find My: test/findmy.mjs
import { chromium, webkit } from "playwright";
import fs from "fs";
const which=process.argv[2]||"chromium";const B={chromium,webkit}[which];const S=which==="webkit"?"-webkit":"";
const SH="/workspace/macweb/shots/";
const b=await B.launch(which==="chromium"?{args:["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]}:{});
const ctx=await b.newContext({viewport:{width:1280,height:800},permissions:which==="chromium"?["camera"]:[]});const p=await ctx.newPage();
const errs=[];p.on("pageerror",e=>errs.push(e.message.slice(0,140)));
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
await p.goto("http://localhost:3030/?noboot&clean");await p.waitForTimeout(1500);
const open=async id=>{await p.evaluate(i=>{WM.open(i);},id);await p.waitForTimeout(400);};
const sel=(s)=>p.locator(".window:last-child "+s);
/* ---------- Photo Booth ---------- */
await open("photobooth");
if(which==="chromium"){
  await p.waitForFunction(()=>WM.focused&&WM.focused.pb&&WM.focused.pb.live,null,{timeout:15000}).catch(()=>{});
  const live=await p.evaluate(()=>WM.focused.pb.live);ok("Photo Booth: webcam preview is live",live===true,live?"":String(await p.evaluate(()=>WM.focused.pb.error)));
  await p.waitForTimeout(600);
  const f0=await p.evaluate(()=>WM.focused.pb.frames);await p.waitForTimeout(500);ok("preview canvas is rendering frames",(await p.evaluate(()=>WM.focused.pb.frames))>f0);
  const sig=async()=>p.evaluate(()=>{const c=document.querySelector(".window:last-child .pb-cv");const d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let s=0;for(let i=0;i<d.length;i+=997)s=(s*31+d[i])|0;return s;});
  const seen=new Set();
  for(const fx of ["normal","sepia","bw","comic","thermal","mirror","bulge","xray"]){await sel('.pb-fxb[data-fx="'+fx+'"]').click();await p.waitForTimeout(250);seen.add(await sig());}
  ok("8 effects change the picture",seen.size>=6,seen.size+" distinct renders");
  await sel('.pb-fxb[data-fx="sepia"]').click();
  await p.evaluate(()=>{WM.focused.pb.tick=150;});
  const before=await p.evaluate(()=>DB.all("photos").then(a=>a.length));
  await sel(".pb-shutter").click();
  await p.waitForTimeout(100);const cdShown=await sel(".pb-cd").evaluate(e=>e.textContent);
  await p.waitForFunction(n=>WM.focused.pb.shots>=1,null,{timeout:15000});await p.waitForTimeout(400);
  ok("3-2-1 countdown shown",/^[123]$/.test(cdShown),cdShown);
  const after=await p.evaluate(()=>DB.all("photos").then(a=>a.map(x=>({n:x.name,s:x.blob.size,t:x.blob.type}))));
  ok("photo saved to the Photos library (IndexedDB)",after.length===before+1&&after[after.length-1].s>2000&&/jpeg/.test(after[after.length-1].t),JSON.stringify(after.slice(-1)));
  ok("filmstrip shows it",(await sel(".pb-th").count())>=1);
  await p.screenshot({path:SH+"photobooth.png"});
  await p.evaluate(()=>WM.close(WM.focused));await open("photos");await p.waitForTimeout(600);
  ok("Photos app shows the Photo Booth picture",(await sel(".ph-booth").count())>=1);
  await p.evaluate(()=>WM.close(WM.focused));
}else{
  await p.waitForTimeout(1500);
  const e=await p.evaluate(()=>WM.focused.pb.error||"");ok("Photo Booth: opens; shows a clear camera state (no camera in headless WebKit)",await sel(".pb-msg").isVisible()||e==="");console.log("   camera state: "+e);
  await p.screenshot({path:SH+"photobooth"+S+".png"});await p.evaluate(()=>WM.close(WM.focused));
}
/* ---------- Preview ---------- */
await open("preview");
await p.setInputFiles(".window:last-child #pv-file","/workspace/macweb/test/fixtures/sample.pdf");
await p.waitForFunction(()=>WM.focused.pv&&WM.focused.pv.rendered>=1,null,{timeout:20000}).catch(()=>{});
const pdf=await p.evaluate(()=>({n:WM.focused.pv.doc&&WM.focused.pv.doc.n,kind:WM.focused.pv.doc&&WM.focused.pv.doc.kind,z:WM.focused.pv.zoom}));
ok("Preview opens a PDF (pdf.js), 2 pages, page sidebar",pdf.kind==="pdf"&&pdf.n===2&&(await sel(".pv-th").count())===2,JSON.stringify(pdf));
await sel("#pv-zi").click();await p.waitForTimeout(400);const z2=await p.evaluate(()=>WM.focused.pv.zoom);ok("zoom in works",z2>pdf.z,pdf.z.toFixed(2)+" -> "+z2.toFixed(2));
await sel("#pv-rot").click();await p.waitForTimeout(400);ok("rotate works",(await p.evaluate(()=>WM.focused.pv.rot))===90);
await sel(".pv-th >> nth=1").click();await p.waitForTimeout(400);ok("sidebar selects page 2",(await p.evaluate(()=>WM.focused.pv.page))===1);
await p.screenshot({path:SH+"preview.png"});
await p.setInputFiles(".window:last-child #pv-file","/workspace/macweb/assets/photos/pink-flowers.jpg");await p.waitForTimeout(800);
ok("opens an image",(await p.evaluate(()=>WM.focused.pv.doc.kind))==="image");
const [dl]=await Promise.all([p.waitForEvent("download",{timeout:8000}),sel("#pv-exp").click()]);
const path=await dl.path();const sz=fs.statSync(path).size;ok("Export as PNG downloads a PNG",/\.png$/.test(dl.suggestedFilename())&&sz>1000&&fs.readFileSync(path).slice(1,4).toString()==="PNG",dl.suggestedFilename()+" "+sz+" B");
await p.evaluate(()=>WM.close(WM.focused));
await p.evaluate(()=>{WM.open("finder");});await p.waitForTimeout(500);await p.locator(".sb-item",{hasText:"Pictures"}).first().click();await p.waitForTimeout(300);await p.locator(".fin-it").first().dblclick();await p.waitForTimeout(1500);
ok("Finder double-click opens an image in Preview",(await p.locator(".pv-main .pv-page").count())>=1);
await p.evaluate(()=>{document.querySelectorAll(".window").forEach(w=>{});});
/* ---------- Books ---------- */
await open("books");
await p.waitForFunction(()=>WM.focused.bk&&WM.focused.bk.shelves>=1,null,{timeout:30000}).catch(()=>{});
ok("Books: featured shelves load from Gutendex",(await sel(".bk-card").count())>=8,(await sel(".bk-card").count())+" books");
await sel("#bk-search").fill("pride and prejudice");await sel("#bk-search").press("Enter");
await p.waitForFunction(()=>WM.focused.bk.results>0||document.querySelector(".window:last-child .bk-err"),null,{timeout:60000}).catch(()=>{});
const nres=await p.evaluate(()=>WM.focused.bk.results||0);
ok("search returns results (or shows a clear error when Gutendex search is slow)",nres>0||(await sel(".bk-err").count())>0,nres+" results");
await p.evaluate(()=>WM.focused.bk.showLib());await p.waitForFunction(()=>document.querySelectorAll(".window:last-child .bk-card").length>3,null,{timeout:40000}).catch(()=>{});
await p.screenshot({path:SH+"books-library.png"});
await sel(".bk-card >> nth=0").evaluate(e=>e.click());
await p.waitForFunction(()=>WM.focused.bk.pages>0||WM.focused.bk.error,null,{timeout:40000}).catch(()=>{});
const bk=await p.evaluate(()=>({pages:WM.focused.bk.pages,err:WM.focused.bk.error}));
ok("reader opens a book and paginates",bk.pages>5,JSON.stringify(bk));
if(bk.pages>5){
  await sel("#bk-next").evaluate(e=>e.click());await sel("#bk-next").evaluate(e=>e.click());await p.waitForTimeout(300);ok("next page works",(await p.evaluate(()=>WM.focused.bk.page))===2);
  const pg=await p.evaluate(()=>WM.focused.bk.pages);await sel("#bk-aplus").evaluate(e=>e.click());await sel("#bk-aplus").evaluate(e=>e.click());await p.waitForTimeout(500);ok("font size changes the pagination",(await p.evaluate(()=>WM.focused.bk.pages))>pg,pg+" -> "+await p.evaluate(()=>WM.focused.bk.pages));
  await sel('.bk-t[data-t="sepia"]').evaluate(e=>e.click());ok("Sepia theme",(await p.evaluate(()=>document.querySelector(".window:last-child").dataset.bkTheme))==="sepia");
  const prog=await p.evaluate(()=>Object.values(Store.get("bookProgress",{}))[0]);ok("progress saved to localStorage",prog&&prog.frac>0);
}
await p.screenshot({path:SH+"books.png"});await p.evaluate(()=>WM.close(WM.focused));
/* ---------- Podcasts ---------- */
await open("podcasts");
await p.waitForFunction(()=>WM.focused.pd&&WM.focused.pd.top>0,null,{timeout:30000}).catch(()=>{});
ok("Podcasts: top charts load",(await sel(".pd-tile").count())>=10,(await sel(".pd-tile").count())+" shows");
await sel("#pd-search").fill("This American Life");await sel("#pd-search").press("Enter");
await p.waitForFunction(()=>WM.focused.pd.results>0,null,{timeout:30000}).catch(()=>{});
ok("iTunes podcast search works",(await p.evaluate(()=>WM.focused.pd.results||0))>0);
await sel(".pd-tile >> nth=0").evaluate(e=>e.click());
await p.waitForFunction(()=>WM.focused.pd.episodes>0||WM.focused.pd.error,null,{timeout:40000}).catch(()=>{});
const pe=await p.evaluate(()=>({n:WM.focused.pd.episodes,e:WM.focused.pd.error}));
ok("RSS feed fetched through the proxy and parsed",pe.n>0,JSON.stringify(pe));
if(pe.n>0){
  await sel("#pd-sub").evaluate(e=>e.click());ok("Subscribe saved",(await p.evaluate(()=>Store.get("podSubs",[]).length))===1);
  await sel(".pd-ep .btn >> nth=0").evaluate(e=>e.click());await sel(".pd-ep .btn >> nth=1").evaluate(e=>e.click());ok("Up Next queue saved",(await p.evaluate(()=>Store.get("podQueue",[]).length))>=1);
  await sel(".pd-play >> nth=0").evaluate(e=>e.click());await p.waitForTimeout(1500);
  const pl=await p.evaluate(()=>({src:WM.focused.pd.audio.src,now:Media.info()&&Media.info().title,active:Media.active,paused:WM.focused.pd.audio.paused,rs:WM.focused.pd.audio.readyState,err:WM.focused.pd.audio.error&&WM.focused.pd.audio.error.code}));
  ok("<audio> plays the episode and the shared now-playing registry has it",/^https?:/.test(pl.src)&&pl.active==="podcasts"&&!!pl.now,JSON.stringify(pl).slice(0,200));
}
await p.screenshot({path:SH+"podcasts.png"});await p.evaluate(()=>WM.close(WM.focused));
/* ---------- Stocks ---------- */
await open("stocks");
await p.waitForFunction(()=>WM.focused.stk&&WM.focused.stk.loaded>=3,null,{timeout:40000}).catch(()=>{});
const st=await p.evaluate(()=>({loaded:WM.focused.stk.loaded,rows:document.querySelectorAll(".window:last-child .st-row").length,list:WM.focused.stk.list.join(",")}));
ok("Stocks: default watchlist AAPL,MSFT,NVDA,TSLA,SPY with live quotes",st.rows===5&&st.loaded>=4&&st.list==="AAPL,MSFT,NVDA,TSLA,SPY",JSON.stringify(st));
const px=await sel('.st-row[data-sym="AAPL"] .st-px').textContent();ok("price shown is a real number",/^[\d,]+\.\d\d$/.test(px),px);
for(const r of ["1W","1M","1Y","1D"]){await sel('.st-r[data-r="'+r+'"]').evaluate(e=>e.click());await p.waitForFunction(x=>WM.focused.stk.range===x,r,{timeout:20000}).catch(()=>{});}
ok("detail chart for 1D/1W/1M/1Y",(await p.evaluate(()=>WM.focused.stk.points))>10,(await p.evaluate(()=>WM.focused.stk.points))+" points");
await sel("#st-add").fill("AMZN");await sel("#st-add").press("Enter");await p.waitForTimeout(2500);ok("add a symbol",(await p.evaluate(()=>WM.focused.stk.list.includes("AMZN"))));
await sel('.st-row[data-sym="AMZN"] .st-del').evaluate(e=>e.click());ok("remove a symbol",!(await p.evaluate(()=>WM.focused.stk.list.includes("AMZN"))));
await p.screenshot({path:SH+"stocks.png"});
// static / no-proxy state: block the API and show an honest unavailable state
await p.evaluate(()=>WM.close(WM.focused));
await p.route("**/api/stocks/**",r=>r.abort());await p.evaluate(()=>{});
await p.evaluate(()=>{window.Net.base=async()=>null;});await open("stocks");await p.waitForTimeout(1500);
ok("no proxy -> clear 'Data unavailable' state, no invented prices",(await sel("#st-unavail").count())===1&&(await sel(".st-px").allTextContents()).every(t=>!/\d\d\.\d\d/.test(t)));
await p.screenshot({path:SH+"stocks-unavailable.png"});
ok("no page errors",errs.length===0,errs.slice(0,3).join(" | "));
console.log(which+": "+pass+"/"+(pass+fail)+" passed");await b.close();process.exit(fail?1:0);
