import { chromium, webkit } from "playwright";
export async function boot(which, opts={}){
  const b=await (which==="webkit"?webkit:chromium).launch({args:opts.args||[]});
  const ctx=await b.newContext({viewport:{width:1440,height:900},geolocation:{latitude:32.5421,longitude:-97.3208},permissions:["geolocation"],...opts.ctx});
  const page=await ctx.newPage();const errs=[];
  page.on("pageerror",e=>errs.push("PAGEERR "+String(e).slice(0,300)));
  page.on("console",m=>{if(m.type()==="error")errs.push("CONSOLE "+m.text().slice(0,200)+" @"+(m.location().url||"").split("/").pop()+":"+m.location().lineNumber);});
  if(opts.pre)await opts.pre(page,ctx);
  await page.goto((opts.base||"http://localhost:3030")+"/?noboot"+(opts.clean===false?"":"&clean"));
  await page.waitForFunction(()=>window.WM&&window.Glass&&window.Siri&&document.querySelector(".glass-bg"),null,{timeout:20000});
  await page.waitForTimeout(800);
  return {b,ctx,page,errs};
}
export const sfx=w=>w==="webkit"?"-webkit":"";
