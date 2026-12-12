// Device linking with a code: two browser contexts (phone + desktop) over the PeerJS cloud broker
import { chromium, webkit } from "playwright";
import fs from "fs";
const which=process.argv[2]||"chromium";const B={chromium,webkit}[which];const S=which==="webkit"?"-webkit":"";
const SH="/workspace/macweb/shots/";
const b=await B.launch();
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const URL_="http://localhost:3030/?noboot&clean";
const mk=async(vw,vh)=>{const c=await b.newContext({viewport:{width:vw,height:vh}});const p=await c.newPage();p.on("pageerror",e=>console.log("pageerror",e.message.slice(0,120)));return p;};
const phone=await mk(430,932),desk=await mk(1280,800),third=await mk(1280,800);
const NOTES=[{id:111,text:"Linked note one",ts:1},{id:112,text:"Second note",ts:2}];
await phone.addInitScript(function(n){if(localStorage.getItem("mw.gAccount"))return;
  localStorage.setItem("mw.gAccount",JSON.stringify({name:"Qyxeley Test",given:"Qyxeley",email:"qyx@example.test",picture:"",sub:"sub-1",at:1}));
  localStorage.setItem("mw.notes",JSON.stringify(n));localStorage.setItem("mw.siriConvs",JSON.stringify([{id:1,title:"Weather",msgs:[{r:"u",t:"hi siri"}]}]));
  localStorage.setItem("mw.settings",JSON.stringify({name:"Phone Name",googleClientId:"123-secret.apps.googleusercontent.com",turnCredential:"TURNSECRET",accent:"#ff2d55"}));},NOTES);
await phone.goto(URL_);await desk.goto(URL_);await third.goto(URL_);
await phone.waitForTimeout(1500);
await phone.evaluate(function(){WM.open("settings",{pane:"account"});});await phone.waitForSelector("#link-show");
// bundle hygiene (what would be sent)
const bundle=await phone.evaluate(function(){return JSON.stringify(Link.collect());});
ok("bundle has profile, notes, siri, settings",/qyx@example.test/.test(bundle)&&/Linked note one/.test(bundle)&&/hi siri/.test(bundle)&&/Phone Name/.test(bundle));
ok("bundle has NO Google client ID / TURN credential / tokens",!/googleClientId|googleusercontent|TURNSECRET|access_token|refresh_token|id_token|AIza/i.test(bundle));
// crypto unit checks
const cr=await phone.evaluate(async function(){const nr=new Uint8Array(16).fill(1),np=new Uint8Array(16).fill(2);const k=await Link._key("123456",nr,np),k2=await Link._key("123457",nr,np);
  const ct=await Link._enc(k,{a:"secret payload"});let wrong=false;try{await Link._dec(k2,ct);}catch(e){wrong=true;}const okd=(await Link._dec(k,ct)).a==="secret payload";return {wrong,okd,plain:atob(ct).indexOf("secret payload")>=0};});
ok("payload AES-GCM: right code decrypts, wrong code fails, ciphertext has no plaintext",cr.okd&&cr.wrong&&!cr.plain);
await phone.click("#link-show");await phone.waitForSelector("#link-code",{timeout:30000});
const code=(await phone.textContent("#link-code")).replace(/\D/g,"");
ok("phone shows a 6-digit code + QR",/^\d{6}$/.test(code)&&(await phone.locator("#link-qr svg").count())===1,code);
const ttl=await phone.evaluate(function(){return Link.host.expires-Date.now();});
ok("code expires in 5 minutes",ttl>295000&&ttl<=300000,Math.round(ttl/1000)+" s");
await phone.addStyleTag({content:".window .set-side{display:none!important}"});await phone.evaluate(function(){var w=WM.focused;if(w){Object.assign(w.el.style,{left:"8px",top:"34px",width:"414px",height:"780px"});}var m=document.querySelector(".set-main");if(m)m.scrollTop=0;});await phone.waitForTimeout(300);
await phone.screenshot({path:SH+"link-code-phone"+S+".png"});
await phone.locator("#link-qr").screenshot({path:"/tmp/linkqr"+S+".png"});
// wrong code first: no such device -> clear error; 3 bad attempts -> lockout
await desk.evaluate(function(){WM.open("settings",{pane:"account"});});await desk.waitForSelector("#link-input");
const wrongCode=code==="000000"?"111111":"000000";
await desk.fill("#link-input",wrongCode);await desk.click("#link-go");
await desk.waitForFunction(function(){var e=document.getElementById("link-status");return e&&/No device|Enter/.test(e.textContent);},null,{timeout:30000});
ok("wrong/expired code gives a clear error",/No device is showing that code/.test(await desk.textContent("#link-status")));
if(which==="webkit"){console.log("SKIP connection steps: headless WebKit (WPE) cannot open any WebRTC data channel, even a local loopback pair; the flow is covered in Chromium");console.log(which+": "+pass+"/"+(pass+fail)+" passed (+ connection steps skipped)");await b.close();process.exit(fail?1:0);}
// enter the right code
await desk.fill("#link-input",code.slice(0,3)+" "+code.slice(3));
await desk.screenshot({path:SH+"link-enter-code"+S+".png"});
await desk.click("#link-go");
await phone.waitForSelector("#link-sheet",{timeout:30000});
const sheet=await phone.textContent("#link-sheet");
ok("phone asks Allow <device> to sign in?",/Allow .* to sign in\?/.test(sheet),sheet.slice(0,60));
ok("desktop shows waiting for approval",/Waiting for approval/.test(await desk.textContent("#link-status")));
await phone.screenshot({path:SH+"link-approve"+S+".png"});
const before=await desk.evaluate(function(){return !!Account.user;});
await phone.click("#link-allow");
await desk.waitForFunction(function(){return Account.user&&Account.user.linked;},null,{timeout:30000});
await desk.waitForTimeout(600);
const got=await desk.evaluate(function(){return {u:Account.user,notes:Store.get("notes",[]),siri:Store.get("siriConvs",null),st:OS.settings,dev:Store.get("linkedDevices",[]),all:JSON.stringify(localStorage)};});
ok("desktop was signed out before",before===false);
ok("desktop signed in as the phone's account, marked Linked from phone",got.u.email==="qyx@example.test"&&got.u.name==="Qyxeley Test"&&got.u.linked===true);
ok("Notes + Siri history + preferences arrived",got.notes.length===2&&got.notes[0].text==="Linked note one"&&JSON.stringify(got.siri).includes("hi siri")&&got.st.name==="Phone Name"&&got.st.accent==="#ff2d55");
ok("NO Google client ID / TURN credential on the receiving device",!/googleusercontent|TURNSECRET|123-secret/.test(got.all)&&!got.st.googleClientId);
ok("linked device recorded on both sides",got.dev.length===1&&(await phone.evaluate(function(){return Store.get("linkedDevices",[]).length;}))===1);
await desk.waitForSelector("#link-linked");
ok("Settings shows Linked from phone + Sign Out",/Linked from phone/.test(await desk.textContent("#link-linked"))&&/Sign Out/.test(await desk.textContent(".g-acc")));
await desk.screenshot({path:SH+"link-done"+S+".png"});
// single use
await third.evaluate(function(){WM.open("settings",{pane:"account"});});await third.waitForSelector("#link-input");
await third.fill("#link-input",code);await third.click("#link-go");
await third.waitForFunction(function(){var e=document.getElementById("link-status");return e&&/No device|busy|locked/.test(e.textContent);},null,{timeout:30000});
ok("code is single use (reusing it fails)",await third.evaluate(function(){return !Account.user;}));
// rate limit
for(let i=0;i<3;i++){await third.fill("#link-input","90000"+i);await third.click("#link-go");await third.waitForFunction(function(){var e=document.getElementById("link-status");return e&&e.style.color;},null,{timeout:30000});await third.waitForTimeout(300);}
await third.fill("#link-input","900009");await third.click("#link-go");await third.waitForTimeout(800);
ok("attempts are rate-limited (lockout after 3 failures)",/Too many attempts/.test(await third.textContent("#link-status")));
// sign out
await desk.evaluate(function(){Account.signOut();});await desk.waitForTimeout(300);
ok("Sign out clears the linked account",await desk.evaluate(function(){return !Account.user;}));
console.log(which+": "+pass+"/"+(pass+fail)+" passed");await b.close();process.exit(fail?1:0);
