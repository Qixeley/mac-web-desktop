import { chromium, webkit } from "playwright";
const which=process.argv[2]||"chromium";
const b=await (which==="webkit"?webkit:chromium).launch(); const p=await b.newPage({viewport:{width:1280,height:800}});
const bad=[]; p.on("console",m=>{if(m.type()==="error")bad.push("console: "+m.text().slice(0,200));}); p.on("pageerror",e=>bad.push("pageerror: "+String(e).slice(0,200)));
p.on("requestfailed",r=>bad.push("reqfailed: "+r.url().slice(0,150)+" "+r.failure()?.errorText));
await p.goto("http://localhost:3030/proxy-frame.html?url=https://macosicons.com/#t1");
let n=0,loaded=0;
for(let i=0;i<40;i++){await p.waitForTimeout(1500); const f=p.frames().find(f=>f.url().includes("/~/sj/")); if(f){ const r=await f.evaluate(()=>({imgs:[...document.images].filter(i=>/macosicons/.test(i.src||"")).length, ok:[...document.images].filter(i=>i.naturalWidth>0).length, title:document.title})).catch(()=>null); if(r){n=r.imgs;loaded=r.ok; if(i%5==0)console.log(i,JSON.stringify(r)); if(r.ok>10)break;}}}
console.log("imgs",n,"loaded",loaded); await p.screenshot({path:"/tmp/mi-proxy-"+which+".png"});
console.log(bad.slice(0,15).join("\n")); await b.close();