/* Icons drawn from scratch with SVG gradients (no Apple artwork). */
(function(){
let uid=0;
const grads={
  blue:["#74d0ff","#1473e6"], green:["#7af58f","#0fb23a"], gray:["#e4e7ee","#8c92a3"], dark:["#5b5f6b","#17181d"],
  yellow:["#fff2a8","#ffc928"], orange:["#ffb347","#ff6a1a"], red:["#ff8b84","#e5342b"], purple:["#c38bff","#6a3de8"], trash:["#f4f6fa","#a9aebb"]
};
function gear(cx,cy,ro,ri,n){let p=[];for(let i=0;i<n*2;i++){const a=i*Math.PI/n,r=i%2?ri:ro;const a2=a-Math.PI/(n*2)*0;p.push((cx+r*Math.cos(a)).toFixed(1)+","+(cy+r*Math.sin(a)).toFixed(1));}return p.join(" ");}
function gearPath(cx,cy){const n=8,pts=[];for(let i=0;i<n;i++){const a=i*2*Math.PI/n,w=.17,h=.22;[[a-w-h,34],[a-w,40],[a+w,40],[a+w+h,34]].forEach(([aa,r])=>pts.push((cx+r*Math.cos(aa)).toFixed(1)+","+(cy+r*Math.sin(aa)).toFixed(1)));}return pts.join(" ");}
const glyph={
 finder:()=>'<rect x="4" y="4" width="46" height="92" rx="22" fill="#e9f5ff"/><rect x="28" y="4" width="22" height="92" fill="#e9f5ff"/><path d="M50 4v92" stroke="#0d4c9c" stroke-opacity=".5" stroke-width="2"/><path d="M36 34v16M66 34v16" stroke="#0b2a55" stroke-width="5" stroke-linecap="round"/><path d="M27 66q23 18 46 0" fill="none" stroke="#0b2a55" stroke-width="4.5" stroke-linecap="round"/>',
 launchpad:()=>{let s="";const c=["#ff5e57","#ffbd2e","#27c93f","#1fb6ff","#a45bff","#ff6ab0","#ff9f0a","#34c759","#5e5ce6"];for(let i=0;i<9;i++){s+='<rect x="'+(20+(i%3)*22)+'" y="'+(20+Math.floor(i/3)*22)+'" width="17" height="17" rx="5" fill="'+c[i]+'"/>';}return s;},
 safari:()=>'<circle cx="50" cy="50" r="38" fill="#fff" fill-opacity=".92"/><circle cx="50" cy="50" r="38" fill="none" stroke="#1473e6" stroke-width="2" stroke-opacity=".5"/>'+Array.from({length:12},(_,i)=>'<line x1="50" y1="14" x2="50" y2="'+(i%3?18:21)+'" stroke="#1473e6" stroke-width="'+(i%3?1.2:2)+'" transform="rotate('+i*30+' 50 50)"/>').join("")+'<g transform="rotate(45 50 50)"><path d="M50 18l9 32-9 4-9-4z" fill="#ff3b30"/><path d="M50 82l-9-32 9-4 9 4z" fill="#f2f2f7"/></g><circle cx="50" cy="50" r="3" fill="#fff"/>',
 messages:()=>'<path d="M50 20C30 20 15 32 15 47c0 8 4 15 11 20-1 6-4 10-8 14 8-1 14-4 18-7 4 1 7 2 14 2 20 0 35-12 35-29S70 20 50 20z" fill="#fff"/>',
 facetime:()=>'<rect x="14" y="30" width="48" height="40" rx="11" fill="#fff"/><path d="M68 44l20-12v36L68 56z" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>',
 phone:()=>'<path d="M30 21c-4 0-8 3-8 8 0 26 23 49 49 49 5 0 8-4 8-8v-7c0-2-1-4-3-5l-10-3c-2-1-4 0-5 1l-4 5c-9-3-16-10-19-19l5-4c2-1 2-3 2-5l-3-10c-1-2-3-3-5-3z" fill="#fff"/>',
 notes:()=>'<rect x="4" y="4" width="92" height="24" rx="22" fill="#ffd634"/><rect x="4" y="16" width="92" height="12" fill="#ffd634"/><path d="M18 44h64M18 58h64M18 72h64M18 86h40" stroke="#c8c8cf" stroke-width="2.6" stroke-linecap="round"/>',
 calculator:()=>'<rect x="20" y="18" width="60" height="20" rx="5" fill="#2a2d35"/><text x="75" y="34" font-size="15" fill="#fff" text-anchor="end" font-family="Helvetica,Arial" font-weight="300">42</text>'+(()=>{let s="";for(let i=0;i<12;i++){const x=20+(i%4)*16,y=46+Math.floor(i/4)*16,c=i%4==3?"#ff9f0a":(i<3?"#9a9ea9":"#5a5e69");s+='<rect x="'+x+'" y="'+y+'" width="13" height="13" rx="4" fill="'+c+'"/>';}return s;})(),
 settings:()=>'<polygon points="'+gearPath(50,50)+'" fill="#e9ebf1" stroke="#555a66" stroke-width="2" stroke-linejoin="round"/><circle cx="50" cy="50" r="30" fill="#d7dae3" stroke="#555a66" stroke-width="2"/><circle cx="50" cy="50" r="12" fill="#6a6f7d"/>',
 trash:()=>'<path d="M30 30h40l-4 50q-1 6-7 6H41q-6 0-7-6z" fill="#fff" fill-opacity=".5" stroke="#fff" stroke-opacity=".8" stroke-width="2"/><rect x="26" y="22" width="48" height="8" rx="4" fill="#fff" fill-opacity=".85"/><path d="M42 36l1 42M50 36v42M58 36l-1 42" stroke="#7b8090" stroke-opacity=".6" stroke-width="2.4" stroke-linecap="round"/>',
 file:()=>'<path d="M24 8h36l18 18v62q0 4-4 4H24q-4 0-4-4V12q0-4 4-4z" fill="#fff" stroke="#c4c8d2" stroke-width="2"/><path d="M60 8v14q0 4 4 4h14" fill="#e6e8ef" stroke="#c4c8d2" stroke-width="2"/><path d="M30 46h40M30 56h40M30 66h28" stroke="#b6bac6" stroke-width="3" stroke-linecap="round"/>',
 folder:()=>'<path d="M8 28q0-6 6-6h22l8 8h34q6 0 6 6v44q0 6-6 6H14q-6 0-6-6z" fill="#5ab8ff"/><path d="M8 40q0-6 6-6h72q6 0 6 6v36q0 6-6 6H14q-6 0-6-6z" fill="#8fd2ff"/>',
 image:()=>'<rect x="10" y="18" width="80" height="64" rx="8" fill="#9fe0ff"/><circle cx="34" cy="40" r="8" fill="#fff"/><path d="M10 74l24-22 18 16 14-12 24 22v-4q0 8-8 8H18q-8 0-8-8z" fill="#3a9a5c"/>',
};
const bgFor={finder:"blue",launchpad:"gray",safari:"blue",messages:"green",facetime:"green",phone:"green",notes:"yellow",calculator:"dark",settings:"gray",trash:"trash"};
const PNG=new Set(['chess','amongus','peak','cuphead','stardew','papersplease','superflight','gta3','bendy','lethal','rocketleague','discord','vicecity','doom','slimerancher','helloneighbor','iphone-mirroring','finder','launchpad','safari','messages','mail','maps','photos','facetime','phone','calendar','contacts','reminders','notes','tv','music','appstore','settings','downloads','trash','calculator','spotify','siri','minecraft','findmy','photobooth','preview','podcasts','voicememos','weather','stocks','books','dictionary','freeform','home','clock','automator','apps','utilities','screentime','activitymonitor','audiomidi','btexchange','colorsync','console','digitalcolor','diskutility','grapher','magnifier','migration','screensharing','screenshot','scripteditor','sysinfo','terminal','voiceover','fontbook','imagecapture','quicktime','missioncontrol','shortcuts','textedit','printcenter']);

function clockIcon(){
  const d=new Date(),s=d.getSeconds(),m=d.getMinutes()+s/60,hr=(d.getHours()%12)+m/60;
  return '<span class="ic-clock"><img src="assets/icons/clock-face.png" alt="" draggable="false"><svg viewBox="0 0 256 256">'+
   '<g class="ck-h" style="transform:rotate('+(hr*30)+'deg)"><line x1="128" y1="140" x2="128" y2="74" stroke="#1d1d1f" stroke-width="10" stroke-linecap="round"/></g>'+
   '<g class="ck-m" style="transform:rotate('+(m*6)+'deg)"><line x1="128" y1="140" x2="128" y2="46" stroke="#1d1d1f" stroke-width="7" stroke-linecap="round"/></g>'+
   '<circle cx="128" cy="128" r="7" fill="#1d1d1f"/>'+
   '<g class="ck-s" data-a="'+(s*6)+'" style="transform:rotate('+(s*6)+'deg)"><line x1="128" y1="154" x2="128" y2="40" stroke="#ff9500" stroke-width="2.6" stroke-linecap="round"/><circle cx="128" cy="128" r="3.6" fill="#ff9500"/></g></svg></span>';
}
(function(){ /* one shared 1s timer drives every live clock icon (Launchpad, desktop, dock) */
  function tick(){
    if(document.hidden)return;const els=document.querySelectorAll(".ic-clock");if(!els.length)return;
    const d=new Date(),s=d.getSeconds(),m=d.getMinutes()+s/60,hr=(d.getHours()%12)+m/60;
    els.forEach(e=>{
      const H=e.querySelector(".ck-h"),M=e.querySelector(".ck-m"),S=e.querySelector(".ck-s");if(!H)return;
      H.style.transform="rotate("+hr*30+"deg)";M.style.transform="rotate("+m*6+"deg)";
      let a=parseFloat(S.dataset.a||"0");const t=s*6;a+=((t-(a%360))+360)%360;S.dataset.a=a;S.style.transform="rotate("+a+"deg)";
    });
  }
  (function loop(){tick();setTimeout(loop,1000-(Date.now()%1000)+8);})();
})();
window.DARK_ICONS=new Set();/* dark icons dropped */const _unusedDark=new Set(["finder","launchpad","safari","messages","mail","maps","photos","facetime","phone","contacts","reminders","notes","music","appstore","settings","terminal","calculator","discord","spotify","siri","preview","textedit","weather","findmy","chess","minecraft"]);
function useDark(){return false;const st=(window.OS&&OS.settings&&OS.settings.iconStyle)||"auto";return st==="dark"||(st==="auto"&&document.documentElement.classList.contains("wp-dark"));}
function app(name,opts){
  if(name==="clock")return clockIcon();
  if(PNG.has(name)){
        const src = (useDark() && window.DARK_ICONS && window.DARK_ICONS.has(name))
      ? "assets/icons/"+name+".png"
      : "assets/icons/"+name+".png";
    return '<img src="'+src+'" alt="" draggable="false">';
  }
  const id="ig"+(++uid), g=grads[(opts&&opts.grad)||bgFor[name]||"gray"];
  if(name==="file"||name==="folder"||name==="image") return '<svg viewBox="0 0 100 100">'+glyph[name]()+'</svg>';
  const trash=name==="trash";
  return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+g[0]+'"/><stop offset="1" stop-color="'+g[1]+'"/></linearGradient>'+
  '<linearGradient id="'+id+'s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".45"/></linearGradient>'+
  '<linearGradient id="'+id+'h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>'+
  '<rect x="3" y="3" width="94" height="94" rx="23" fill="url(#'+id+')" '+(trash?'fill-opacity=".55"':'')+'/>'+
  (name==="finder"?'<g clip-path="url(#'+id+'c)"><clipPath id="'+id+'c"><rect x="3" y="3" width="94" height="94" rx="23"/></clipPath>'+glyph.finder()+'</g>':(glyph[name]?glyph[name]():'<circle cx="50" cy="50" r="22" fill="#fff"/>'))+
  '<rect x="3" y="3" width="94" height="46" rx="23" fill="url(#'+id+'h)" opacity=".55"/>'+
  '<rect x="4" y="4" width="92" height="92" rx="22" fill="none" stroke="url(#'+id+'s)" stroke-width="2"/>'+
  '<rect x="2.5" y="2.5" width="95" height="95" rx="23.5" fill="none" stroke="#000" stroke-opacity=".18"/></svg>';
}
// small line symbols (SF-Symbols-like)
const S={
 back:'<path d="M10 3L5 8l5 5" />', fwd:'<path d="M6 3l5 5-5 5"/>', reload:'<path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.5V5h-2.5"/>', plus:'<path d="M8 3v10M3 8h10"/>',
 share:'<path d="M8 10V2M5 4.5L8 2l3 2.5M4 7H3.5v7h9V7H12"/>', sidebar:'<rect x="2" y="3" width="12" height="10" rx="2"/><path d="M6 3v10"/>',
 mic:'<rect x="5.5" y="1.5" width="5" height="8" rx="2.5"/><path d="M3 8a5 5 0 0 0 10 0M8 13v2"/>', micoff:'<rect x="5.5" y="1.5" width="5" height="8" rx="2.5"/><path d="M3 8a5 5 0 0 0 10 0M8 13v2M2 2l12 12"/>',
 video:'<rect x="1.5" y="4" width="9" height="8" rx="2"/><path d="M10.5 7l4-2.2v6.4L10.5 9z"/>', videooff:'<rect x="1.5" y="4" width="9" height="8" rx="2"/><path d="M10.5 7l4-2.2v6.4L10.5 9zM2 2l12 12"/>',
 end:'<path d="M2 9.5c3.5-3 8.5-3 12 0l-1.2 2-2.6-.8V9.4c-1.4-.5-2.8-.5-4.4 0v1.3l-2.6.8z" fill="currentColor"/>', search:'<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/>',
 wifi:'<path d="M1.5 6a9.5 9.5 0 0 1 13 0M3.7 8.5a6.4 6.4 0 0 1 8.6 0M6 11a3.2 3.2 0 0 1 4 0"/><circle cx="8" cy="13" r=".6" fill="currentColor"/>',
 sliders:'<path d="M2 5h12M2 11h12"/><circle cx="6" cy="5" r="1.8" fill="#fff"/><circle cx="10" cy="11" r="1.8" fill="#fff"/>',
 moon:'<path d="M12.5 9.5A5.5 5.5 0 0 1 6.5 3.5a5.5 5.5 0 1 0 6 6z" fill="currentColor"/>', full:'<path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/>',
 compose:'<path d="M9 3H4.5A1.5 1.5 0 0 0 3 4.5v7A1.5 1.5 0 0 0 4.5 13h7A1.5 1.5 0 0 0 13 11.5V7M7 9l.3-2.2L12 2l2 2-4.7 4.7z"/>',
 lock:'<rect x="3.5" y="7" width="9" height="6.5" rx="1.6"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>', trashc:'<path d="M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"/>', copy:'<rect x="5.5" y="5.5" width="8" height="8" rx="1.6"/><path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"/>',
 star:'<path d="M8 1.8l1.9 4 4.3.5-3.2 3 .9 4.3L8 11.4l-3.9 2.2.9-4.3-3.2-3 4.3-.5z"/>', phoneic:'<path d="M4 2.5l2 .6.8 2.4-1.2 1c.8 1.6 2 2.8 3.6 3.6l1-1.2 2.4.8.6 2c0 .8-.6 1.4-1.4 1.4C6.6 13 3 9.4 2.6 3.9c0-.8.6-1.4 1.4-1.4z" fill="currentColor"/>'
};
function sym(name,size,sw){return '<svg viewBox="0 0 16 16" width="'+(size||16)+'" height="'+(size||16)+'" fill="none" stroke="currentColor" stroke-width="'+(sw||1.5)+'" stroke-linecap="round" stroke-linejoin="round">'+(S[name]||"")+'</svg>';}
function battery(pct,charging){const w=Math.max(2,Math.round(16*pct/100));return '<svg width="26" height="12" viewBox="0 0 26 12"><rect x=".5" y=".5" width="21" height="11" rx="3.2" fill="none" stroke="#fff" stroke-opacity=".7"/><rect x="2" y="2" width="'+w+'" height="8" rx="1.8" fill="'+(pct<=20?"#ff453a":"#fff")+'"/><path d="M23.2 4v4c.9-.3 1.4-1.1 1.4-2s-.5-1.7-1.4-2z" fill="#fff" fill-opacity=".6"/>'+(charging?'<path d="M11.5 2.3L8 6.6h2.6l-.6 3.1 3.6-4.5H11z" fill="#111" stroke="#fff" stroke-width=".4"/>':'')+'</svg>';}
window.Icons={app,sym,battery,useDark,names:Array.from(PNG)};
})();

/* Live Calendar icon: draws today's weekday + day on the blank calendar tile (assets/icons/calendar-blank.png), refreshed at midnight. */
(function(){
  let blank=null,url=null,dayKey="",timer=0;
  const MON=["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
  function render(){
    const d=new Date();dayKey=d.toDateString();
    const c=document.createElement("canvas");c.width=256;c.height=256;const g=c.getContext("2d");
    g.drawImage(blank,0,0,256,256);
    g.textAlign="center";g.textBaseline="middle";
    g.fillStyle="#fff";g.font='700 27px "SF Pro Display",-apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif';
    try{g.letterSpacing="1px";}catch(e){}
    g.fillText(MON[d.getMonth()],129,62);
    try{g.letterSpacing="0px";}catch(e){}
    g.fillStyle="#1d1d1f";g.font='300 92px "SF Pro Display",-apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif';
    g.fillText(String(d.getDate()),128,160);
    try{url=c.toDataURL("image/png");}catch(e){return;} /* tainted canvas on hosts that serve images without CORS: keep the static tile */
    apply(document);
  }
  function apply(root){
    if(!url)return;
    root.querySelectorAll('img[src$="icons/calendar.png"],img[data-cal-live]').forEach(im=>{if(im.src!==url){im.dataset.calLive="1";im.src=url;}});
  }
  function schedule(){
    clearTimeout(timer);const n=new Date(),m=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1,0,0,2);
    timer=setTimeout(()=>{render();schedule();},Math.max(1000,m-n));
  }
  function start(){
    blank=new Image();blank.crossOrigin="anonymous";blank.onload=()=>{render();schedule();
      new MutationObserver(ms=>{for(const m of ms){for(const n of m.addedNodes){if(n.nodeType===1){if(n.matches&&n.matches("img"))apply(n.parentNode||document);else apply(n);}}}}).observe(document.documentElement,{childList:true,subtree:true});
      setInterval(()=>{if(new Date().toDateString()!==dayKey)render();apply(document);},30000);
    };
    blank.src="assets/icons/calendar-blank.png";
  }
  window.Icons.liveCalendar=()=>url;
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();

window.Icons.refresh=function(){
  document.querySelectorAll(".dock-item img, .lp-ic img, .desk-ic img, .fi-ic img").forEach(img=>{
    const m = img.src.match(/icons\/([^.]+)\.png/);
    if(m){ const name=m[1]; img.src = (Icons.useDark() && window.DARK_ICONS && window.DARK_ICONS.has(name))
      ? "assets/icons/"+name+".png" : "assets/icons/"+name+".png"; }
  });
};
