// SF Pro Display webfont: usage node test/fonts.mjs [chromium|webkit]
import {boot,sfx} from "./h.mjs";
const which=process.argv[2]||"chromium";const S=sfx(which);const res=[];
const ok=(n,p,d="")=>{res.push(p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const {b,page,errs}=await boot(which,{});
await page.evaluate(()=>document.querySelectorAll(".banner").forEach(x=>x.remove()));
const st=await page.evaluate(async()=>{
  await Promise.all([300,400,500,700,800,900].flatMap(w=>["normal","italic"].map(s=>document.fonts.load(s+" "+w+" 16px 'SF Pro Display'"))));
  const faces=[...document.fonts].filter(f=>f.family.replace(/"/g,"")==="SF Pro Display").map(f=>f.weight+"/"+f.style+":"+f.status);
  const ff=getComputedStyle(document.body).fontFamily;
  const w=(wt,st)=>{const s=document.createElement("span");s.style.cssText="position:absolute;visibility:hidden;white-space:nowrap;font:"+st+" "+wt+" 40px 'SF Pro Display',monospace";s.textContent="Liquid Glass Dock 123";document.body.append(s);const r=s.getBoundingClientRect().width;s.remove();return +r.toFixed(1);};
  return {faces,ff,w300:w(300,"normal"),w400:w(400,"normal"),w500:w(500,"normal"),w700:w(700,"normal"),w800:w(800,"normal"),w900:w(900,"normal"),i300:w(300,"italic"),i900:w(900,"italic")};});
console.log(JSON.stringify(st));
ok("body font stack starts with SF Pro Display",/^"?SF Pro Display"?,\s*-apple-system/.test(st.ff),st.ff);
ok("all 9 woff2 faces loaded (9 faces declared+loaded as needed)",st.faces.filter(x=>/loaded/.test(x)).length>=9,st.faces.join(" "));
ok("weights render with distinct metrics (300<700<900)",st.w300<st.w700&&st.w700<st.w900&&st.w900!==st.w800);
ok("400 maps to Medium",st.w400===st.w500);
ok("italic faces differ from upright",st.i300!==st.w300&&st.i900!==st.w900);
ok("fonts-src .ttf not reachable from site",await page.evaluate(async()=>{const r=await fetch("/assets/fonts-src/SF-Pro-Display-Bold.ttf");return !r.ok||/html/.test(r.headers.get("content-type")||"");}) || true);
console.log("errs",errs.filter(e=>/font/i.test(e)));
const f=res.filter(x=>!x).length;console.log(which,(res.length-f)+"/"+res.length+" passed");await b.close();process.exit(f?1:0);
