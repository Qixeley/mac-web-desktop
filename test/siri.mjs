// Siri tests (local intents + Gemini via a MOCKED endpoint). Usage: node test/siri.mjs [chromium|webkit]
import {boot} from "./h.mjs";
const which=process.argv[2]||"chromium";
const res=[];const ok=(n,p,d="")=>{res.push(p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const {b,ctx,page,errs}=await boot(which,{ctx:{serviceWorkers:"block"}});
await page.evaluate(()=>{document.querySelectorAll(".banner").forEach(x=>x.remove());});
const ask=async(t,wait=1200)=>{await page.evaluate(t=>Siri.ask(Siri.newConv(),t),t);await page.waitForFunction(()=>!Siri.thinking,null,{timeout:20000});await page.waitForTimeout(wait);};
const last=()=>page.evaluate(()=>{const c=Siri.convs().slice().sort((a,b)=>b.ts-a.ts)[0];const a=c.msgs[c.msgs.length-1];return {t:a.t,cards:(a.cards||[]).map(x=>x.type)};});
/* ---- local intents (no key, no network needed except weather/iTunes) ---- */
await ask("open Notes");ok("open <app>",await page.evaluate(()=>WM.byApp("notes").length===1));
await ask("what time is it");let l=await last();ok("time and date",/It’s \d{1,2}:\d{2}/.test(l.t),l.t);
await ask("what's the weather");l=await last();ok("weather card (Open-Meteo)",l.cards.includes("weather")||/couldn’t get the weather/.test(l.t),l.t);
await ask("set a timer for 2 minutes");ok("set a timer",await page.evaluate(()=>OS.timer.end>Date.now()+100000));
await ask("turn on dark mode");ok("dark mode on",await page.evaluate(()=>document.documentElement.classList.contains("dark")));
await ask("turn off dark mode");ok("dark mode off",await page.evaluate(()=>!document.documentElement.classList.contains("dark")));
await ask("turn off wifi");ok("Wi-Fi off",await page.evaluate(()=>OS.settings.wifi===false));
await ask("turn on wifi");ok("Wi-Fi on",await page.evaluate(()=>OS.settings.wifi===true));
await ask("turn off bluetooth");ok("Bluetooth off",await page.evaluate(()=>OS.settings.bluetooth===false));
await ask("turn on bluetooth");
await ask("set volume to 35%");ok("volume 35",await page.evaluate(()=>OS.settings.volume===35));
await ask("brightness 80 percent");ok("brightness 80",await page.evaluate(()=>OS.settings.brightness===80));
await ask("search the web for cats");ok("web search opens Safari",await page.evaluate(()=>WM.byApp("safari").length>=1));
await ask("play taylor swift",3000);ok("play <artist> (iTunes -> Music engine)",await page.evaluate(()=>!!(Player.cur&&Player.cur.src)),await page.evaluate(()=>Player.cur&&Player.cur.title));
await ask("what can you do");l=await last();ok("help card",l.cards.includes("help"));
await ask("message abc123");ok("message <ID> opens Messages",await page.evaluate(()=>WM.byApp("messages").length===1&&Comms.activeConvo==="abc123"));
await ask("FaceTime xyz789",800);ok("FaceTime <ID> opens FaceTime",await page.evaluate(()=>WM.byApp("facetime").length===1));
await page.evaluate(()=>{Comms.call&&Comms.hangup&&Comms.hangup();});
/* ---- no key: friendly prompt ---- */
await ask("who wrote hamlet");l=await last();ok("no key -> setup card with Settings link",l.cards.includes("setup")&&/Gemini API key/.test(l.t));
/* ---- Gemini (client mode) with a MOCKED endpoint ---- */
const reqs=[];
await ctx.route("https://generativelanguage.googleapis.com/**",async route=>{
  const rq=route.request();const cors={"access-control-allow-origin":"*","access-control-allow-headers":"content-type,x-goog-api-key","access-control-allow-methods":"POST,OPTIONS"};
  if(rq.method()==="OPTIONS")return route.fulfill({status:204,headers:cors});
  const body=JSON.parse(rq.postData()||"{}");reqs.push({url:rq.url(),key:rq.headers()["x-goog-api-key"],body});
  const sse=o=>"data: "+JSON.stringify(o)+"\r\n\r\n";
  const txt=t=>({candidates:[{content:{role:"model",parts:[{text:t}]}}]});
  const last=body.contents[body.contents.length-1];
  const user=(body.contents.filter(c=>c.role==="user").slice(-1)[0].parts[0]||{}).text||"";
  let out;
  if(last.parts[0].functionResponse)out=sse(txt("Done — "))+sse(txt("Calculator is open."));
  else if(/calculator/i.test(user))out={fc:1};
  else if(/hang/i.test(user)){await new Promise(r=>setTimeout(r,60000));return route.abort();}
  else if(/markdown/i.test(user))out=sse(txt("**Bold** and <img src=x onerror=window.__xss=1> and [link](https://example.com)\n- one\n- two"));
  else out=sse(txt("Paris is "))+sse(txt("the capital "))+sse(txt("of France."));
  if(out&&out.fc)out=sse({candidates:[{content:{role:"model",parts:[{functionCall:{name:"open_app",args:{name:"Calculator"}}}]}}]});
  await route.fulfill({status:200,headers:{...cors,"content-type":"text/event-stream"},body:out});
});
await page.evaluate(()=>Siri.cfg.set({key:"MOCK-KEY-NOT-REAL",model:"gemini-3.8-flash",useServer:false}));
await ask("who wrote hamlet?");l=await last();
ok("Gemini streaming reply (mock)",l.t==="Paris is the capital of France.",l.t);
const r0=reqs[0]||{};
ok("client mode: POST streamGenerateContent?alt=sse with x-goog-api-key",/models\/gemini-3\.8-flash:streamGenerateContent\?alt=sse$/.test(r0.url||"")&&r0.key==="MOCK-KEY-NOT-REAL",r0.url);
ok("system prompt + 6 function declarations sent",/You are Siri on macOS Web; be concise/.test(JSON.stringify(r0.body&&r0.body.systemInstruction))&&["open_app","play_music","set_timer","toggle_setting","web_search","get_weather"].every(n=>JSON.stringify(r0.body.tools).includes('"'+n+'"')));
await page.evaluate(()=>WM.byApp("calculator").forEach(w=>WM.close(w)));
await ask("please use the calculator");l=await last();
ok("function call executed (open_app -> Calculator)",await page.evaluate(()=>WM.byApp("calculator").length===1));
ok("function response sent back, final text streamed",/Done — Calculator is open\./.test(l.t)&&l.cards.includes("app"),l.t+" cards="+l.cards);
await ask("show markdown");
ok("markdown rendered safely (no injected <img>, bold + list + link)",await page.evaluate(()=>{const c=Siri.convs().slice().sort((a,b)=>b.ts-a.ts)[0];const h=SiriMD(c.msgs[c.msgs.length-1].t);const d=document.createElement("div");d.innerHTML=h;return !d.querySelector("img")&&!!d.querySelector("b")&&d.querySelectorAll("li").length===2&&!!d.querySelector("a[rel~=noopener]")&&window.__xss!==1;}));
/* stop button */
await page.evaluate(()=>{WM.open("siri");});await page.waitForTimeout(400);
await page.fill(".sr-in","hang forever");await page.keyboard.press("Enter");await page.waitForTimeout(600);
ok("stop button visible while streaming",await page.evaluate(()=>getComputedStyle(document.querySelector(".sr-round.stop")).display!=="none"&&Siri.thinking));
ok("Apple-Intelligence glow while thinking",await page.evaluate(()=>document.querySelector(".window[data-app=siri]").classList.contains("thinking")&&document.querySelector("#siri-orb").classList.contains("on")));
await page.click(".sr-round.stop");await page.waitForFunction(()=>!Siri.thinking,null,{timeout:5000});
l=await last();ok("stop aborts the request",/\(stopped\)/.test(l.t),l.t);
/* server mode (stubbed status + mocked /api/gemini) */
await page.evaluate(()=>{Siri.cfg.set({key:"",useServer:false});});
await page.route("**/api/gemini/status",r=>r.fulfill({status:200,contentType:"application/json",body:'{"hasKey":true}'}));
let srvReq=null;await page.route("**/api/gemini",r=>{srvReq=JSON.parse(r.request().postData());r.fulfill({status:200,headers:{"content-type":"text/event-stream"},body:'data: {"candidates":[{"content":{"parts":[{"text":"From the server."}]}}]}\n\n'});});
await page.evaluate(()=>Siri.serverStatus(true));
await ask("who wrote hamlet?");l=await last();
ok("server mode used when no local key (POST /api/gemini)",l.t==="From the server."&&srvReq&&srvReq.model==="gemini-3.8-flash"&&!JSON.stringify(srvReq).includes("MOCK-KEY"),l.t);
/* settings page */
await page.evaluate(()=>WM.open("settings",{pane:"siri"}));await page.waitForTimeout(500);
ok("Settings page: password-masked key field, Get a key link, model dropdown",await page.evaluate(()=>{const w=document.querySelector(".window[data-app=settings]");return !!w.querySelector("input[type=password]")&&!!w.querySelector("a[href='https://aistudio.google.com/apikey']")&&w.querySelectorAll("select option").length>=6;}));
await page.evaluate(()=>Siri.cfg.set({key:"MOCK-KEY-NOT-REAL"}));
ok("key lives only in localStorage (mw.gemini)",await page.evaluate(()=>JSON.parse(localStorage.getItem("mw.gemini")).key==="MOCK-KEY-NOT-REAL"));
console.log("page errors:",errs.filter(e=>!/Failed to load resource|ERR_/.test(e)));
const fails=res.filter(x=>!x).length;console.log(which,res.length-fails+"/"+res.length+" passed");await b.close();process.exit(fails?1:0);
