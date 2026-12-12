/* Chess: HIARCS-style desktop chess. Wood board with coordinates, record/notation, engine line, clock, simple engine. */
(function(){
const G={k:'\u265A',q:'\u265B',r:'\u265C',b:'\u265D',n:'\u265E',p:'\u265F'};
const VAL={p:100,n:320,b:330,r:500,q:900,k:0};
const FILES="abcdefgh";
const isW=c=>c!=='.'&&c===c.toUpperCase();
const inb=(x,y)=>x>=0&&x<8&&y>=0&&y<8;
const sq=(x,y)=>FILES[x]+(8-y);
function startPos(){return {b:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'.split('/').map(r=>{const a=[];for(const c of r){if(/\d/.test(c))a.push(...Array(+c).fill('.'));else a.push(c);}return a;}),side:'w',c:{K:1,Q:1,k:1,q:1},ep:null};}
const cp=s=>({b:s.b.map(r=>r.slice()),side:s.side,c:Object.assign({},s.c),ep:s.ep});
const KN=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],DIRS=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function attacked(b,x,y,byW){
  const py=y+(byW?1:-1),P=byW?'P':'p';
  for(const dx of[-1,1])if(inb(x+dx,py)&&b[py][x+dx]===P)return true;
  const N=byW?'N':'n';for(const [dx,dy] of KN)if(inb(x+dx,y+dy)&&b[y+dy][x+dx]===N)return true;
  const K=byW?'K':'k';for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if((dx||dy)&&inb(x+dx,y+dy)&&b[y+dy][x+dx]===K)return true;
  const R=byW?'R':'r',B=byW?'B':'b',Q=byW?'Q':'q';
  for(const [dx,dy] of DIRS){let cx=x+dx,cy=y+dy;while(inb(cx,cy)){const c=b[cy][cx];if(c!=='.'){if(c===Q||((dx===0||dy===0)?c===R:c===B))return true;break;}cx+=dx;cy+=dy;}}
  return false;
}
function kingPos(b,w){const k=w?'K':'k';for(let y=0;y<8;y++)for(let x=0;x<8;x++)if(b[y][x]===k)return[x,y];return null;}
function inCheck(s,w){const k=kingPos(s.b,w);return !!k&&attacked(s.b,k[0],k[1],!w);}
function pseudo(s){
  const out=[],b=s.b,w=s.side==='w';
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){
    const c=b[y][x];if(c==='.'||isW(c)!==w)continue;const t=c.toLowerCase();
    const add=(tx,ty,ex)=>out.push(Object.assign({fx:x,fy:y,tx,ty,p:c},ex||{}));
    if(t==='p'){
      const d=w?-1:1,sy=w?6:1;
      if(inb(x,y+d)&&b[y+d][x]==='.'){add(x,y+d);if(y===sy&&b[y+2*d][x]==='.')add(x,y+2*d,{dbl:1});}
      for(const dx of[-1,1]){if(!inb(x+dx,y+d))continue;const tc=b[y+d][x+dx];
        if(tc!=='.'&&isW(tc)!==w)add(x+dx,y+d,{cap:tc});
        else if(s.ep&&s.ep[0]===x+dx&&s.ep[1]===y+d)add(x+dx,y+d,{cap:w?'p':'P',epc:1});}
    }else if(t==='n'||t==='k'){
      const ds=t==='n'?KN:DIRS;
      for(const [dx,dy] of ds){const tx=x+dx,ty=y+dy;if(!inb(tx,ty))continue;const tc=b[ty][tx];if(tc==='.')add(tx,ty);else if(isW(tc)!==w)add(tx,ty,{cap:tc});}
      if(t==='k'){const ry=w?7:0;
        if(y===ry&&x===4&&!attacked(b,4,ry,!w)){
          if(s.c[w?'K':'k']&&b[ry][7]===(w?'R':'r')&&b[ry][5]==='.'&&b[ry][6]==='.'&&!attacked(b,5,ry,!w)&&!attacked(b,6,ry,!w))add(6,ry,{castle:'K'});
          if(s.c[w?'Q':'q']&&b[ry][0]===(w?'R':'r')&&b[ry][1]==='.'&&b[ry][2]==='.'&&b[ry][3]==='.'&&!attacked(b,3,ry,!w)&&!attacked(b,2,ry,!w))add(2,ry,{castle:'Q'});}}
    }else{
      const ds=t==='r'?DIRS.slice(0,4):t==='b'?DIRS.slice(4):DIRS;
      for(const [dx,dy] of ds){let tx=x+dx,ty=y+dy;while(inb(tx,ty)){const tc=b[ty][tx];if(tc==='.')add(tx,ty);else{if(isW(tc)!==w)add(tx,ty,{cap:tc});break;}tx+=dx;ty+=dy;}}
    }
  }
  return out;
}
function apply(s,m){
  const n=cp(s),b=n.b,w=s.side==='w';
  b[m.fy][m.fx]='.';
  let pc=m.p;if(m.p.toLowerCase()==='p'&&(m.ty===0||m.ty===7)){pc=w?'Q':'q';m.promo=1;}
  b[m.ty][m.tx]=pc;
  if(m.epc)b[m.fy][m.tx]='.';
  if(m.castle){const ry=m.ty;if(m.castle==='K'){b[ry][7]='.';b[ry][5]=w?'R':'r';}else{b[ry][0]='.';b[ry][3]=w?'R':'r';}}
  if(m.p==='K'){n.c.K=0;n.c.Q=0;}if(m.p==='k'){n.c.k=0;n.c.q=0;}
  const hit=(x,y)=>(m.fx===x&&m.fy===y)||(m.tx===x&&m.ty===y);
  if(hit(0,7))n.c.Q=0;if(hit(7,7))n.c.K=0;if(hit(0,0))n.c.q=0;if(hit(7,0))n.c.k=0;
  n.ep=m.dbl?[m.fx,(m.fy+m.ty)/2]:null;n.side=w?'b':'w';return n;
}
function legal(s){const w=s.side==='w';return pseudo(s).filter(m=>!inCheck(apply(s,Object.assign({},m)),w));}
function san(s,m,L){
  if(m.castle)return (m.castle==='K'?'O-O':'O-O-O')+suffix(s,m);
  const t=m.p.toLowerCase();let o="";
  if(t==='p'){if(m.cap)o+=FILES[m.fx]+'x';o+=sq(m.tx,m.ty);if(m.ty===0||m.ty===7)o+='=Q';}
  else{o+=t.toUpperCase();
    const oth=L.filter(x=>x.p===m.p&&x.tx===m.tx&&x.ty===m.ty&&(x.fx!==m.fx||x.fy!==m.fy));
    if(oth.length){if(!oth.some(x=>x.fx===m.fx))o+=FILES[m.fx];else if(!oth.some(x=>x.fy===m.fy))o+=(8-m.fy);else o+=sq(m.fx,m.fy);}
    if(m.cap)o+='x';o+=sq(m.tx,m.ty);}
  return o+suffix(s,m);
}
function suffix(s,m){const n=apply(s,Object.assign({},m));const w=n.side==='w';if(!inCheck(n,w))return "";return legal(n).length?"+":"#";}
/* ---- tiny engine: material + centre/advancement, alpha-beta ---- */
function evalPos(s){let v=0;for(let y=0;y<8;y++)for(let x=0;x<8;x++){const c=s.b[y][x];if(c==='.')continue;const t=c.toLowerCase(),w=isW(c);
  let p=VAL[t];const cen=4-Math.max(Math.abs(x-3.5),Math.abs(y-3.5));
  if(t==='n'||t==='b')p+=cen*6;else if(t==='p'){p+=cen*3+(w?6-y:y-1)*4;}else if(t==='q')p+=cen*2;else if(t==='k')p+=((w?y>=6:y<=1)?8:-cen*4);
  v+=w?p:-p;}return v;}
function nega(s,d,a,b){
  if(d===0){const e=evalPos(s);return s.side==='w'?e:-e;}
  const L=legal(s);if(!L.length)return inCheck(s,s.side==='w')?-30000-d:0;
  L.sort((p,q)=>(q.cap?VAL[q.cap.toLowerCase()]:0)-(p.cap?VAL[p.cap.toLowerCase()]:0));
  for(const m of L){const sc=-nega(apply(s,Object.assign({},m)),d-1,-b,-a);if(sc>=b)return b;if(sc>a)a=sc;}return a;
}
function search(s,d){
  const L=legal(s);if(!L.length)return null;let best=null,bs=-1e9;
  L.sort((p,q)=>(q.cap?1:0)-(p.cap?1:0));
  for(const m of L){const sc=-nega(apply(s,Object.assign({},m)),d-1,-1e9,1e9)+Math.random()*3;if(sc>bs){bs=sc;best=m;}}
  return {m:best,score:bs,L};
}
const OPEN=[
 ["e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O","C88: Ruy Lopez, Closed"],["e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7","C84: Ruy Lopez, Closed"],
 ["e4 e5 Nf3 Nc6 Bb5 a6 Ba4","C70: Ruy Lopez, Morphy Defence"],["e4 e5 Nf3 Nc6 Bb5 a6","C70: Ruy Lopez, Morphy Defence"],["e4 e5 Nf3 Nc6 Bb5","C60: Ruy Lopez"],
 ["e4 e5 Nf3 Nc6 Bc4 Bc5","C50: Italian Game, Giuoco Piano"],["e4 e5 Nf3 Nc6 Bc4","C50: Italian Game"],["e4 e5 Nf3 Nc6 d4","C44: Scotch Game"],["e4 e5 Nf3 Nc6","C44: King's Knight Opening"],
 ["e4 e5 Nf3 Nf6","C42: Petrov's Defence"],["e4 e5 Nf3","C40: King's Knight Opening"],["e4 e5 f4","C30: King's Gambit"],["e4 e5","C20: King's Pawn Game"],
 ["e4 c5 Nf3 d6","B50: Sicilian Defence"],["e4 c5 Nf3 Nc6","B30: Sicilian Defence"],["e4 c5","B20: Sicilian Defence"],["e4 e6","C00: French Defence"],["e4 c6","B10: Caro-Kann Defence"],["e4 d5","B01: Scandinavian Defence"],["e4 d6","B07: Pirc Defence"],["e4","B00: King's Pawn Opening"],
 ["d4 d5 c4 e6","D30: Queen's Gambit Declined"],["d4 d5 c4","D06: Queen's Gambit"],["d4 Nf6 c4 g6","E60: King's Indian Defence"],["d4 Nf6 c4 e6","E00: Queen's Pawn Game"],["d4 d5","D00: Queen's Pawn Game"],["d4","A40: Queen's Pawn Game"],
 ["c4","A10: English Opening"],["Nf3","A04: Réti Opening"],["f4","A02: Bird's Opening"],["g3","A00: Hungarian Opening"]
].map(([m,n])=>[m.split(" "),n]);
function opening(sans){const clean=sans.map(x=>x.replace(/[+#]/g,""));let best="";for(const [mv,n] of OPEN){if(mv.length<=clean.length&&mv.every((x,i)=>x===clean[i])){best=n;break;}}return best||(sans.length?"A00: Uncommon Opening":"Starting position");}
const fmt=sec=>String(Math.floor(sec/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0");
if(!document.getElementById("chess-css")){const st=document.createElement("style");st.id="chess-css";st.textContent=
".ch{--sq:clamp(34px,calc((100vh - 230px)/8.7),60px);display:flex;flex-direction:column;height:100%;background:#f5f5f7;color:#1d1d1f;font-family:'SF Pro Display',-apple-system,'Helvetica Neue',Arial,sans-serif;font-size:13px}"+
".ch-main{flex:1;min-height:0;display:flex;gap:14px;padding:14px;overflow:auto}"+
".ch-left{display:grid;grid-template-columns:18px calc(var(--sq)*8);grid-template-rows:calc(var(--sq)*8) 18px;flex:none;align-self:flex-start}"+
".ch-rk{display:grid;grid-template-rows:repeat(8,1fr);text-align:center;color:#6e6e73;font-size:12px;font-weight:600;align-items:center}"+
".ch-fl{grid-column:2;display:grid;grid-template-columns:repeat(8,1fr);text-align:center;color:#6e6e73;font-size:12px;font-weight:600;align-items:center}"+
".ch-board{isolation:isolate;background:#EBD0A4;-webkit-backdrop-filter:none;backdrop-filter:none;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));grid-template-rows:repeat(8,minmax(0,1fr));aspect-ratio:1;border-radius:6px;overflow:hidden;box-shadow:0 0 0 1px rgba(0,0,0,.35),0 8px 22px rgba(0,0,0,.25)}"+
".ch-sq{min-width:0;min-height:0;overflow:hidden;aspect-ratio:1;opacity:1;-webkit-backdrop-filter:none;backdrop-filter:none;background-color:#EBD0A4;position:relative;display:flex;align-items:center;justify-content:center;font-size:calc(var(--sq)*.8);line-height:1;cursor:pointer;user-select:none}"+
".ch-sq.l{background-color:#EBD0A4;background:repeating-linear-gradient(94deg,rgba(150,100,40,.06) 0 2px,rgba(255,255,255,0) 2px 7px),linear-gradient(135deg,#F4E2BE,#EBD0A4)}"+
".ch-sq.d{background-color:#C08F55;background:repeating-linear-gradient(94deg,rgba(90,50,10,.09) 0 2px,rgba(255,255,255,0) 2px 6px),linear-gradient(135deg,#CFA066,#C08F55)}"+
".ch-sq.last::after{content:'';position:absolute;inset:0;background:rgba(255,214,10,.38)}.ch-sq.sel::after{content:'';position:absolute;inset:0;background:rgba(10,132,255,.42)}"+
".ch-sq.ch-tg::before{content:'';position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);aspect-ratio:1;width:30%;height:auto;border-radius:50%;background:rgba(0,0,0,.24);z-index:2}.ch-sq.ch-tg.cap::before{width:86%;height:86%;background:none;border:4px solid rgba(0,0,0,.25)}"+
".ch-p{position:relative;z-index:1;font-family:'Segoe UI Symbol','Noto Sans Symbols 2','DejaVu Sans','Arial Unicode MS',serif;font-variant-emoji:text}"+
".ch-p.w{color:#fff;-webkit-text-stroke:1.2px #2a2118;text-shadow:0 1px 2px rgba(0,0,0,.35)}.ch-p.b{color:#17130e;-webkit-text-stroke:.6px #000;text-shadow:0 1px 1px rgba(255,255,255,.25)}"+
".ch-right{flex:1;min-width:250px;display:flex;flex-direction:column;gap:10px}"+
".ch-card{background:#fff;border:1px solid rgba(0,0,0,.12);border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,.06);padding:10px 12px}"+
".ch-cap{font-size:11px;font-weight:600;color:#6e6e73;text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px}"+
".ch-title{font-size:20px;font-weight:600}.ch-open{color:#6e6e73;margin-top:2px}"+
".ch-rec{flex:1;min-height:70px;overflow:auto;line-height:1.75;font-size:14px}.ch-rec .ch-n{color:#8e8e93;margin:0 3px 0 8px}.ch-rec .mv{white-space:nowrap;padding:1px 5px;border-radius:5px;cursor:pointer}.ch-rec .mv:hover{background:rgba(0,0,0,.06)}.ch-rec .mv.on{background:#0a84ff;color:#fff}"+
".ch-eng{font-variant-numeric:tabular-nums}.ch-ev{font-size:20px;font-weight:600}.ch-pv{color:#444;margin-top:3px;min-height:18px}"+
".ch-clk{display:flex;align-items:center;gap:12px}.ch-clk .ch-pc{font-size:34px;line-height:1;font-family:'Segoe UI Symbol','Noto Sans Symbols 2','DejaVu Sans',serif}.ch-clk .ch-pc.w{color:#fff;-webkit-text-stroke:1.2px #2a2118}.ch-clk .ch-pc.b{color:#17130e}.ch-clk .ck-tm{font-size:26px;font-weight:300;font-variant-numeric:tabular-nums}.ch-clk small{display:block;color:#6e6e73;font-size:11px}"+
".ch-btns{display:flex;gap:8px;flex-wrap:wrap}.ch-b{height:28px;padding:0 14px;border-radius:14px;border:1px solid rgba(0,0,0,.14);background:#fff;font:inherit;font-size:13px;color:#1d1d1f;cursor:pointer}.ch-b:hover{background:#f1f1f3}.ch-b.on{background:#0a84ff;border-color:#0a84ff;color:#fff}.ch-b:disabled{opacity:.4}"+
".ch-status{flex:none;padding:7px 16px;border-top:1px solid rgba(0,0,0,.1);background:#fff;color:#3c3c43;font-size:12px}";
document.head.append(st);}
WM.register({id:"chess",name:"Chess",w:900,h:660,cat:"Games",
mount(w){
  let snaps=[startPos()],moves=[],cur=0,sel=null,targets=[],engineOn=false,over=null,wt=0,bt=0,evalTxt="",pv="";const PLAYER='w';
  w.body.style.cssText="flex-direction:column;background:#f5f5f7";
  const boardEl=h("div",{class:"ch-board"}),rk=h("div",{class:"ch-rk"}),fl=h("div",{class:"ch-fl"});
  for(let i=0;i<8;i++){rk.append(h("span",null,String(8-i)));fl.append(h("span",null,FILES[i]));}
  const left=h("div",{class:"ch-left"},rk,boardEl,fl);
  const title=h("div",{class:"ch-title"},"New game"),open=h("div",{class:"ch-open"},"Starting position");
  const rec=h("div",{class:"ch-rec"}),evl=h("div",{class:"ch-ev"},"—"),pvl=h("div",{class:"ch-pv"}),clkPc=h("span",{class:"ch-pc w"}),clkTm=h("div",{class:"ck-tm"},"00:00"),clkSm=h("small",null,"");
  const bBack=h("button",{class:"ch-b",onclick:()=>go(cur-1)},"Back"),bFwd=h("button",{class:"ch-b",onclick:()=>go(cur+1)},"Forward"),bEnd=h("button",{class:"ch-b",onclick:()=>go(moves.length)},"End game");
  const bEng=h("button",{class:"ch-b",onclick:()=>toggleEngine()},"Start engine"),bNew=h("button",{class:"ch-b",onclick:()=>reset()},"New game");
  const right=h("div",{class:"ch-right"},
    h("div",{class:"ch-card"},title,open),
    h("div",{class:"ch-card",style:"flex:1;display:flex;flex-direction:column;min-height:90px"},h("div",{class:"ch-cap"},"Record"),rec),
    h("div",{class:"ch-card ch-eng"},h("div",{class:"ch-cap"},"Evaluation"),evl,pvl),
    h("div",{class:"ch-card ch-clk"},clkPc,h("div",null,h("div",{class:"ch-cap",style:"margin:0"},"Clock"),clkTm,clkSm)),
    h("div",{class:"ch-btns"},bBack,bFwd,bEnd,bEng,bNew));
  const status=h("div",{class:"ch-status"},"");
  w.body.append(h("div",{class:"ch"},h("div",{class:"ch-main"},left,right),status));
  const S=()=>snaps[cur],last=()=>cur===moves.length;
  function lastMove(){return cur>0?moves[cur-1]:null;}
  function go(i){cur=Math.max(0,Math.min(moves.length,i));sel=null;targets=[];render();}
  function reset(){snaps=[startPos()];moves=[];cur=0;sel=null;targets=[];over=null;wt=bt=0;evalTxt="";pv="";render();}
  function checkOver(){const s=snaps[moves.length],L=legal(s);if(!L.length){over=inCheck(s,s.side==='w')?(s.side==='w'?"Checkmate. Black wins.":"Checkmate. White wins."):"Stalemate. Draw.";}else over=null;}
  function play(m){
    const s=snaps[cur];const L=legal(s);const mm=Object.assign({},m);
    const sn=san(s,mm,L);const ns=apply(s,mm);
    snaps=snaps.slice(0,cur+1);moves=moves.slice(0,cur);snaps.push(ns);moves.push({fx:mm.fx,fy:mm.fy,tx:mm.tx,ty:mm.ty,san:sn,p:mm.p});cur=moves.length;sel=null;targets=[];
    checkOver();render();analyse();maybeEngine();
  }
  function click(x,y){
    if(over||!last())return;const s=S();
    if(engineOn&&s.side!==PLAYER)return;
    const L=legal(s);
    if(sel){const m=L.find(o=>o.fx===sel[0]&&o.fy===sel[1]&&o.tx===x&&o.ty===y);if(m)return play(m);}
    const c=s.b[y][x];
    if(c!=='.'&&isW(c)===(s.side==='w')){sel=[x,y];targets=L.filter(o=>o.fx===x&&o.fy===y);}else{sel=null;targets=[];}
    render();
  }
  let timer=0;
  function maybeEngine(){
    clearTimeout(timer);if(!engineOn||over||!last())return;const s=S();if(s.side===PLAYER)return;
    timer=setTimeout(()=>{if(!engineOn||over||!last())return;const r=search(S(),3);if(r&&r.m)play(r.m);},450);
  }
  function analyse(){
    if(!engineOn||over){return;}
    setTimeout(()=>{if(!w.el.isConnected||!engineOn)return;const s=S(),r=search(s,3);if(!r){return;}
      const sc=(s.side==='w'?r.score:-r.score)/100;evalTxt=(sc>=0?"+":"")+sc.toFixed(2)+"/3";
      const line=[];let t=s,m=r.m;for(let i=0;i<3&&m;i++){const L=legal(t);line.push(san(t,Object.assign({},m),L));t=apply(t,Object.assign({},m));const rr=i<2?search(t,3-i-1>0?3-i-1:1):null;m=rr&&rr.m;}
      let out="";line.forEach((x,i)=>{const ply=cur+i;if(ply%2===0)out+=(ply/2+1)+". ";else if(i===0)out+=((ply-1)/2+1)+"... ";out+=x+" ";});
      pv=out.trim();paint();},30);
  }
  function toggleEngine(){engineOn=!engineOn;bEng.classList.toggle("on",engineOn);bEng.textContent=engineOn?"Stop engine":"Start engine";if(engineOn){analyse();maybeEngine();}else{clearTimeout(timer);evalTxt="";pv="";}render();}
  function paint(){evl.textContent=engineOn?(evalTxt||"…"):"Engine stopped";pvl.textContent=engineOn?pv:"";}
  function render(){
    const s=S(),lm=lastMove();boardEl.innerHTML="";
    for(let y=0;y<8;y++)for(let x=0;x<8;x++){
      const c=s.b[y][x],t=targets.find(m=>m.tx===x&&m.ty===y);
      const el=h("div",{class:"ch-sq "+((x+y)%2?"d":"l")+(lm&&((lm.fx===x&&lm.fy===y)||(lm.tx===x&&lm.ty===y))?" last":"")+(sel&&sel[0]===x&&sel[1]===y?" sel":"")+(t?" ch-tg"+(t.cap?" cap":""):""),"data-sq":sq(x,y),onclick:()=>click(x,y)});
      if(c!=='.')el.append(h("span",{class:"ch-p "+(isW(c)?"w":"b")},G[c.toLowerCase()]+"\uFE0E"));
      boardEl.append(el);
    }
    rec.innerHTML="";
    rec.append(h("span",{class:"mv"+(cur===0?" on":""),onclick:()=>go(0)},"New game"));
    moves.forEach((m,i)=>{rec.append(" ");if(i%2===0)rec.append(h("span",{class:"ch-n"},(i/2+1)+"."));rec.append(" ");rec.append(h("span",{class:"mv"+(cur===i+1?" on":""),"data-i":i+1,onclick:()=>go(i+1)},m.san));});
    const on=rec.querySelector(".mv.on");if(on&&on.scrollIntoView)on.scrollIntoView({block:"nearest"});
    open.textContent=opening(moves.slice(0,cur).map(m=>m.san));
    bBack.disabled=cur===0;bFwd.disabled=cur===moves.length;bEnd.disabled=cur===moves.length;
    const gs=snaps[moves.length];clkPc.textContent=G.k+"\uFE0E";clkPc.className="ch-pc "+gs.side;
    paint();tick(true);
    const sd=s.side==='w'?"White":"Black";const who=(engineOn&&s.side!==PLAYER)?"Engine":"Player";
    status.textContent=over?over:(last()?sd+" ("+who+") to move."+(inCheck(s,s.side==='w')?" Check.":""):"Viewing move "+cur+" of "+moves.length+".");
  }
  function tick(noInc){
    const gs=snaps[moves.length];if(!noInc&&!over&&w.el.isConnected&&moves.length>0){if(gs.side==='w')wt++;else bt++;}
    clkTm.textContent=fmt(gs.side==='w'?wt:bt);clkSm.textContent="White "+fmt(wt)+" · Black "+fmt(bt);
  }
  const iv=setInterval(()=>tick(),1000);
  w.onclose=()=>{clearInterval(iv);clearTimeout(timer);};
  w.chess={play:(a,b)=>{const f=a.charCodeAt(0)-97,fr=8-(+a[1]),t=b.charCodeAt(0)-97,tr=8-(+b[1]);const m=legal(S()).find(o=>o.fx===f&&o.fy===fr&&o.tx===t&&o.ty===tr);if(m)play(m);return !!m;},toggleEngine,state:()=>({moves:moves.map(m=>m.san),cur,over})};
  render();
}});
})();
