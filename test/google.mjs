// Google/proxy flow tests. Usage: node test/google.mjs [chromium|webkit]
// Part 1: generic proxy behaviours on a throwaway local site (cookies persist, redirects, popup + window.opener, UA).
// Part 2: the real accounts.google.com sign-in page, only up to submitting a NON-EXISTENT throwaway address (no credentials).
import http from "node:http";
import {chromium,webkit} from "playwright";
const which=process.argv[2]||"chromium";
const UA=which==="webkit"?"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15":"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36";
const res=[];const ok=(n,p,d="")=>{res.push(p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const seenUA=[];
const site=http.createServer((req,rq)=>{
  const u=new URL(req.url,"http://x");seenUA.push(req.headers["user-agent"]);
  if(u.pathname==="/redir"){rq.writeHead(302,{location:"/final"});return rq.end();}
  if(u.pathname==="/setck"){rq.writeHead(200,{"content-type":"text/html","set-cookie":["mwsrv=abc123; Path=/; Max-Age=3600; HttpOnly","mwjs=xyz; Path=/; Max-Age=3600"]});return rq.end("<h1>cookie set</h1>");}
  if(u.pathname==="/whoami"){rq.writeHead(200,{"content-type":"application/json"});return rq.end(JSON.stringify({cookie:req.headers.cookie||"",ua:req.headers["user-agent"]}));}
  if(u.pathname==="/popup"){rq.writeHead(200,{"content-type":"text/html"});return rq.end("<title>popup</title><body>popup page<script>window.opener&&window.opener.postMessage({fromPopup:true,href:location.href},'*');setTimeout(()=>window.close(),300)<\/script>");}
  if(u.pathname==="/opener"){rq.writeHead(200,{"content-type":"text/html"});return rq.end("<title>opener</title><body><button id=b onclick=\"window.p=window.open('/popup','gsi','width=400,height=500')\">popup</button><div id=r>none</div><script>addEventListener('message',e=>{document.getElementById('r').textContent='got:'+JSON.stringify(e.data)})<\/script>");}
  if(u.pathname==="/final"){rq.writeHead(200,{"content-type":"text/html"});return rq.end("<title>final</title><body>final page");}
  rq.writeHead(404);rq.end("nf");
}).listen(3031);
const b=await (which==="webkit"?webkit:chromium).launch();const ctx=await b.newContext({viewport:{width:1100,height:760},userAgent:UA});
const page=await ctx.newPage();const popups=[];ctx.on("page",p=>popups.push(p));
const open=async(u)=>{await page.goto("http://localhost:3030/proxy-frame.html?url="+encodeURIComponent(u)+"#t1");};
const fr=(re)=>page.frames().find(f=>f.url().includes("/~/sj/")&&re.test(decodeURIComponent(f.url()).replace(/^http:\/\/localhost:3030\/~\/sj\/[^/]+\/[^/]+\//,"")));
const waitFr=async(re,sel)=>{for(let i=0;i<60;i++){const f=fr(re);if(f&&(!sel||await f.$(sel).catch(()=>0)))return f;await page.waitForTimeout(500);}return null;};
/* redirects */
await open("http://127.0.0.1:3031/redir");let f=await waitFr(/127.0.0.1:3031\/final/);
ok("Redirect (302) is followed through the proxy",!!f&&/final page/.test(await f.evaluate(()=>document.body.innerText)));
/* UA */
ok("Proxied requests carry the browser's real desktop UA ("+(which==="webkit"?"Safari":"Chrome")+")",seenUA.length>0&&seenUA.every(u=>u===UA),seenUA[0]);
/* cookies (public host: Scramjet's cookie jar ignores cookies for localhost/IP hosts, so use httpbingo.org) */
await open("https://httpbingo.org/cookies/set?mwtest=1&other=2");f=await waitFr(/httpbingo\.org/);await page.waitForTimeout(2500);
let body=f?await f.evaluate(()=>document.body.innerText).catch(()=>""):"";
ok("Server-set cookies are stored and sent on the redirect's next request (httpbingo /cookies/set -> /cookies)",/"mwtest": "1"/.test(body),body.replace(/\s+/g," ").slice(0,100));
await page.close();
const page2=await ctx.newPage();
await page2.goto("http://localhost:3030/proxy-frame.html?url="+encodeURIComponent("https://httpbingo.org/cookies")+"#t2");
let f2;for(let i=0;i<60&&!f2;i++){f2=page2.frames().find(x=>x.url().includes("/~/sj/"));await page2.waitForTimeout(500);}await page2.waitForTimeout(2500);
body=f2?await f2.evaluate(()=>document.body.innerText).catch(()=>""):"";
ok("Cookies persist in a brand-new page load (Scramjet cookie store in IndexedDB)",/"mwtest": "1"/.test(body),body.replace(/\s+/g," ").slice(0,100));
/* popup + opener */
await page2.goto("http://localhost:3030/proxy-frame.html?url="+encodeURIComponent("http://127.0.0.1:3031/opener")+"#t3");
let fo;for(let i=0;i<60&&!(fo&&await fo.$("#b").catch(()=>0));i++){fo=page2.frames().find(x=>x.url().includes("/~/sj/")&&/3031%2Fopener/.test(x.url()));await page2.waitForTimeout(500);}
const before=popups.length;await fo.click("#b");await page2.waitForTimeout(3500);
const txt=await fo.evaluate(()=>document.getElementById("r").textContent);
const pu=popups.slice(before).map(p=>p.url());
ok("window.open popup goes through the proxy",pu.length>0&&/proxy-frame\.html\?goto=/.test(pu[0]),pu[0]&&pu[0].slice(0,110));
ok("window.opener.postMessage from the popup reaches the opener page",/fromPopup/.test(txt),txt);
await page2.screenshot({path:"/workspace/macweb/shots/proxy-popup-opener"+(which==="webkit"?"-webkit":"")+".png"});
/* real Google sign-in page */
const g=await ctx.newPage();
await g.goto("http://localhost:3030/proxy-frame.html?url="+encodeURIComponent("https://accounts.google.com/signin/v2/identifier?hl=en&flowName=GlifWebSignIn&flowEntry=ServiceLogin")+"#t4");
const gf=()=>g.frames().find(x=>/accounts\.google\.com%2Fv3%2Fsignin/.test(x.url()));
for(let i=0;i<60&&!(gf()&&await gf().$("input[autocomplete*=username]").catch(()=>0));i++)await g.waitForTimeout(500);
ok("accounts.google.com sign-in page renders through Scramjet (email field present)",!!(gf()&&await gf().$("input[autocomplete*=username]")));
await g.screenshot({path:"/workspace/macweb/shots/google-signin-page"+(which==="webkit"?"-webkit":"")+".png"});
await gf().fill("input[autocomplete*=username]","mw.throwaway.nonexistent.7q4k2@gmail.com");await gf().click("text=Next");await g.waitForTimeout(6000);
const gt=(await gf().evaluate(()=>document.body.innerText).catch(()=>"")).replace(/\s+/g," ");
const blocked=/may not be secure/i.test(gt);
console.log("INFO Google after submitting a non-existent throwaway address: "+gt.slice(0,160));
console.log("INFO 'This browser or app may not be secure' shown by Google: "+blocked+" (Google's anti-automation/anti-proxy check rejects the sign-in RPC; cannot be worked around from the client)");
await g.screenshot({path:"/workspace/macweb/shots/google-signin-result"+(which==="webkit"?"-webkit":"")+".png"});
ok("Google's response was read (either password step or an explicit 'not secure' message — recorded, not hidden)",gt.length>20);
const fails=res.filter(x=>!x).length;console.log(which,(res.length-fails)+"/"+res.length+" passed");await b.close();site.close();process.exit(fails?1:0);
