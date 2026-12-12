import { chromium } from "playwright";
const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const errs=[];p.on("console",m=>{if(m.type()==="error")errs.push(m.text().slice(0,160))});p.on("pageerror",e=>errs.push("PE "+String(e).slice(0,200)));
await p.goto("http://localhost:3030/?noboot");await p.waitForTimeout(3000);
await p.screenshot({path:"/tmp/s1.png"});
console.log(errs.join("\n"));await b.close();