// Find My: Geolocation for this device, a linked device (linked with a code) shares its location over PeerJS, Play Sound beeps on it
import { chromium } from "playwright";
const b=await chromium.launch();let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const mk=async(geo)=>{const c=await b.newContext({viewport:{width:1280,height:800},geolocation:geo,permissions:geo?["geolocation"]:[]});const p=await c.newPage();return p;};
const phone=await mk({latitude:32.5421,longitude:-97.3208,accuracy:25}),desk=await mk({latitude:32.7767,longitude:-96.797,accuracy:40});
await phone.addInitScript(function(){if(localStorage.getItem("mw.gAccount"))return;localStorage.setItem("mw.gAccount",JSON.stringify({name:"Phone User",given:"Phone",email:"p@example.test",picture:"",sub:"s",at:1}));localStorage.setItem("mw.settings",JSON.stringify({name:"Test Phone"}));});
await desk.addInitScript(function(){if(localStorage.getItem("mw.settings"))return;localStorage.setItem("mw.settings",JSON.stringify({name:"Test Desk"}));});
await phone.goto("http://localhost:3030/?noboot&clean");await desk.goto("http://localhost:3030/?noboot&clean");
for(const p of [phone,desk])await p.waitForFunction(()=>window.Comms&&Comms.status==="ok",null,{timeout:40000});
// link them with a code
await phone.evaluate(()=>Link.start());await phone.waitForFunction(()=>Link.host&&Link.host.code,null,{timeout:30000});
const code=await phone.evaluate(()=>Link.host.code);
desk.evaluate(c=>Link.joinWithCode(c),code);
await phone.waitForFunction(()=>Link.host&&Link.host.pending,null,{timeout:30000});await phone.evaluate(()=>Link.allow());
await desk.waitForFunction(()=>Account.user&&Account.user.linked,null,{timeout:30000});
ok("devices linked with a code",(await desk.evaluate(()=>Link.devices().length))===1);
// phone: opt in to sharing, open Find My
await phone.evaluate(()=>{Store.set("fmShare",true);WM.open("findmy");});
await desk.evaluate(()=>WM.open("findmy"));
await desk.waitForSelector("#fm-this-sub",{timeout:20000});
await desk.waitForFunction(()=>/Located/.test(document.getElementById("fm-this-sub").textContent),null,{timeout:20000}).catch(()=>{});
ok("This device located with the browser's Geolocation",/Located/.test(await desk.textContent("#fm-this-sub")),await desk.textContent("#fm-this-sub"));
await desk.waitForFunction(()=>window.L&&WM.focused.fm.map,null,{timeout:20000}).catch(()=>{});
ok("Leaflet/OSM map is up",await desk.evaluate(()=>!!(WM.focused.fm.map&&document.querySelector(".leaflet-container"))));
ok("linked device listed with Locate + Play Sound",(await desk.locator(".fm-dev[data-id] .fm-loc").count())===1&&(await desk.locator('.fm-dev[data-id] button:has-text("Play Sound")').count())===1);
await desk.locator(".fm-dev[data-id] .fm-loc").evaluate(e=>e.click());
await desk.waitForFunction(()=>Object.values(FindMyApp.locs).some(l=>l.lat!=null),null,{timeout:25000}).catch(()=>{});
const loc=await desk.evaluate(()=>Object.values(FindMyApp.locs)[0]);
ok("linked device shared its real location over PeerJS",!!loc&&Math.abs(loc.lat-32.5421)<.01&&Math.abs(loc.lng+97.3208)<.01,JSON.stringify(loc));
await desk.waitForTimeout(800);
ok("map shows both pins",(await desk.evaluate(()=>WM.focused.fm.markers.length))>=2,(await desk.evaluate(()=>WM.focused.fm.markers.join(","))));
await desk.locator('.fm-dev[data-id] button:has-text("Play Sound")').evaluate(e=>e.click());
await phone.waitForFunction(()=>FindMyApp.beeps>0,null,{timeout:20000}).catch(()=>{});
ok("Play Sound beeps on the other device",(await phone.evaluate(()=>FindMyApp.beeps))>0);
// sharing off -> denied
await phone.evaluate(()=>Store.set("fmShare",false));await desk.evaluate(()=>{FindMyApp.locs={};});
await desk.locator(".fm-dev[data-id] .fm-loc").evaluate(e=>e.click());await desk.waitForTimeout(2500);
ok("with sharing off the other device is not located",/off|denied/i.test(await desk.locator(".fm-dev[data-id] .fm-sub").textContent()),await desk.locator(".fm-dev[data-id] .fm-sub").textContent());
await desk.evaluate(()=>{Store.set("fmShare",false);});
await phone.evaluate(()=>Store.set("fmShare",true));await desk.locator(".fm-dev[data-id] .fm-loc").evaluate(e=>e.click());await desk.waitForTimeout(3000);
await desk.screenshot({path:"/workspace/macweb/shots/findmy.png"});
console.log("findmy: "+pass+"/"+(pass+fail)+" passed");await b.close();process.exit(fail?1:0);
