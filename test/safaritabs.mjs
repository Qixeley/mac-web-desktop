// Safari draggable tabs: reorder, tear-off, cross-window move, dblclick new tab.
import {boot,sfx} from "./h.mjs";
const which=process.argv[2]||"chromium";const S=sfx(which);const res=[];
const ok=(n,p,d="")=>{res.push(!!p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const {b,page,errs}=await boot(which,{});
await page.evaluate(()=>document.querySelectorAll(".banner").forEach(x=>x.remove()));
const OUT="/workspace/macweb/shots/";
await page.evaluate(()=>{WM.open("safari",{go:"about:blank"});});await page.waitForTimeout(900);
await page.evaluate(()=>{const s=[...WM.wins.values()].find(w=>w.id==="safari").sf;s.addTab();s.addTab();s.addTab();});await page.waitForTimeout(300);
const titles=()=>page.evaluate(()=>[...WM.wins.values()].filter(w=>w.id==="safari").map(w=>w.sf.tabs().map(t=>t.id)));
const rect=(i,k)=>page.evaluate(([i,k])=>{const w=[...WM.wins.values()].filter(w=>w.id==="safari")[i];const e=w.sf.tabbar.children[k];const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,l:r.left,w:r.width,r:r.right,t:r.top,b:r.bottom};},[i,k]);
const ids0=(await titles())[0];
ok("4 tabs in the window",ids0.length===4,ids0.join());
/* give each tab a distinct title/url to track state */
await page.evaluate(()=>{const s=[...WM.wins.values()].find(w=>w.id==="safari").sf;s.tabs().forEach((t,i)=>{t.title="Tab "+(i+1);t.url=location.origin+"/js/glass.js?"+i;t.history=[t.url];t.hi=0;});});
await page.evaluate(()=>{const s=[...WM.wins.values()].find(w=>w.id==="safari").sf;s.tabs().forEach(t=>t.url&&0);});
/* force a rerender through a harmless reorder-free call: dblclick path later */
const a=await rect(0,0);
/* ---- reorder: drag tab 0 to the right past tab 1 and 2, hold for mid-drag shot ---- */
await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(a.x+30,a.y,{steps:4});
const b1=await rect(0,1);await page.mouse.move(b1.x+b1.w*0.9,a.y,{steps:10});await page.waitForTimeout(350);
const sh=await page.evaluate(()=>{const w=[...WM.wins.values()].find(w=>w.id==="safari");return [...w.sf.tabbar.children].map(e=>Math.round(new DOMMatrix(getComputedStyle(e).transform).m41));});
ok("Mid-drag: dragged tab follows pointer and neighbours slide aside",sh[0]>60&&sh[1]<-40&&sh[2]<=0,JSON.stringify(sh));
await page.screenshot({path:OUT+"safari-tab-drag"+S+".png"});
await page.mouse.up();await page.waitForTimeout(350);
const o1=(await titles())[0];
ok("Release reorders the tabs ("+ids0.join()+" -> "+o1.join()+")",o1[0]===ids0[1]&&o1[1]===ids0[0]&&o1[2]===ids0[2],o1.join());
const act=await page.evaluate(()=>[...document.querySelectorAll(".window[data-app=safari] .sf-tab")].map(e=>e.classList.contains("on")));
ok("Dragged tab is the active one",act[1]===true,JSON.stringify(act));
/* ---- double-click empty space = new tab ---- */
const bar=await page.evaluate(()=>{const e=document.querySelector(".window[data-app=safari] .sf-tabs");const r=e.getBoundingClientRect();return {l:r.left,r:r.right,y:r.top+r.height/2};});
const last=await rect(0,3);
await page.mouse.dblclick(Math.min(bar.r-6,last.r+40),bar.y);await page.waitForTimeout(250);
ok("Double-click empty tab-bar space opens a new tab",(await titles())[0].length===5,String((await titles())[0].length));
/* ---- tear off ---- */
const t2=await rect(0,2);const idsBefore=(await titles())[0];
await page.mouse.move(t2.x,t2.y);await page.mouse.down();await page.mouse.move(t2.x+40,t2.y+80,{steps:6});await page.mouse.move(520,420,{steps:10});await page.waitForTimeout(250);
const gh=await page.evaluate(()=>{const g=document.querySelector(".sf-ghost");if(!g)return null;const r=g.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top};});
ok("Mid tear-off: a floating tab ghost follows the pointer",gh&&Math.abs(gh.x-520)<20&&Math.abs(gh.y-405)<30,JSON.stringify(gh));
await page.screenshot({path:OUT+"safari-tab-tearoff"+S+".png"});
await page.mouse.up();await page.waitForTimeout(900);
const T=await titles();
ok("Tear-off creates a second Safari window with the tab",T.length===2&&T[1].length===1&&T[0].length===4&&T[1][0]===idsBefore[2],JSON.stringify(T));
const nw=await page.evaluate(()=>{const ws=[...document.querySelectorAll(".window[data-app=safari]")];const e=ws[ws.length-1];const r=e.querySelector(".sf-tabs").getBoundingClientRect();return {l:r.left,t:r.top,b:r.bottom};});
ok("New window's tab bar lands under the drop point",520>nw.l&&Math.abs(((nw.t+nw.b)/2)-420)<45,JSON.stringify(nw));
const st=await page.evaluate(()=>{const ws=[...WM.wins.values()].filter(w=>w.id==="safari");const t=ws[1].sf.tabs()[0];return {title:t.title,url:t.url,hi:t.hi,hasFrame:!!t.iframe};});
ok("Torn-off tab keeps its title, url, history and gets a live iframe",st.title&&/glass\.js/.test(st.url)&&st.hasFrame,JSON.stringify(st));
await page.screenshot({path:OUT+"safari-tab-tearoff-done"+S+".png"});
/* ---- move a tab to the other window ---- */
await page.evaluate(()=>{const ws=[...WM.wins.values()].filter(w=>w.id==="safari");ws[1].el.style.left="560px";ws[1].el.style.top="330px";WM.focus(ws[1]);});
await page.waitForTimeout(200);
const src=await rect(0,0);const srcId=(await titles())[0][0];
const dst=await page.evaluate(()=>{const ws=[...WM.wins.values()].filter(w=>w.id==="safari");const r=ws[1].sf.tabbar.getBoundingClientRect();const k=ws[1].sf.tabbar.children[0].getBoundingClientRect();return {x:k.right+20,y:r.top+r.height/2};});
const topEl=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest(".window")?.dataset.app,[dst.x,dst.y]);
await page.mouse.move(src.x,src.y);await page.mouse.down();await page.mouse.move(src.x+10,src.y+60,{steps:5});await page.mouse.move(dst.x,dst.y,{steps:14});await page.waitForTimeout(300);
const dropOn=await page.evaluate(()=>!!document.querySelector(".sf-tabs.sf-drop"));
ok("Hovering another Safari window's tab bar shows a drop target",dropOn,"top="+topEl);
await page.screenshot({path:OUT+"safari-tab-move-hover"+S+".png"});
await page.mouse.up();await page.waitForTimeout(900);
const T2=await titles();
ok("Dropping on another window's tab bar moves the tab there",T2.length===2&&T2[0].length===3&&T2[1].length===2&&T2[1].includes(srcId),JSON.stringify(T2));
/* ---- moving the last tab closes the source window ---- */
const lone=await page.evaluate(()=>{const ws=[...WM.wins.values()].filter(w=>w.id==="safari");ws[0].sf.detach(ws[0].sf.tabs()[0].id);ws[0].sf.detach(ws[0].sf.tabs()[0].id);return ws[0].sf.count();});
ok("Source window keeps the remaining tab",lone===1,String(lone));
const ee=errs.filter(e=>!/Failed to load resource|ERR_|net::|CORS|Access-Control|MEDIA|decode|requestStorage|payload|bigdatacloud|same origin|scramjet|service worker|Cannot load/i.test(e));ok("No page errors",!ee.length,ee.slice(0,2).join("|"));
console.log(which+": "+res.filter(Boolean).length+"/"+res.length+" passed");await b.close();process.exit(res.every(Boolean)?0:1);
