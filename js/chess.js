/* Chess — simple local board */
(function(){
  const PIECES = {K:'♔',Q:'♕',R:'♖',B:'♗',N:'♘',P:'♙',k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
  function start(){return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'.split('/').map(r=>{const a=[];for(const c of r){if(/\d/.test(c))a.push(...Array(+c).fill('.'));else a.push(c);}return a;});}
  WM.register({id:"chess",name:"Chess",w:520,h:580,toolbar:true,cat:"Games",
  mount(w){
    const board=start(); let sel=null;
    const wrap=h("div",{style:"display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;background:#1c1c1e;color:#fff;font-family:system-ui"});
    const grid=h("div",{style:"display:grid;grid-template-columns:repeat(8,1fr);width:min(440px,80vmin);aspect-ratio:1;border-radius:10px;overflow:hidden;box-shadow:0 10px 30px #0008"});
    const status=h("div",{style:"margin-top:12px;font-size:13px;opacity:.8"},"White to move · click to select, click again to move");
    wrap.append(grid,status); w.body.append(wrap);
    function render(){
      grid.innerHTML="";
      for(let y=0;y<8;y++) for(let x=0;x<8;x++){
        const sq=h("div",{style:`background:${(x+y)%2?'#b58863':'#f0d9b5'};display:flex;align-items:center;justify-content:center;font-size:clamp(32px,7vmin,52px);cursor:pointer;${sel&&sel[0]===x&&sel[1]===y?'outline:3px solid #4da3ff;outline-offset:-3px':''}`});
        const p=board[y][x]; if(p&&p!=='.') sq.textContent=PIECES[p]||p;
        sq.onclick=()=>{
          if(sel){ const [sx,sy]=sel; if(sx!==x||sy!==y){board[y][x]=board[sy][sx];board[sy][sx]='.';} sel=null; }
          else if(board[y][x]!=='.') sel=[x,y];
          render();
        };
        grid.append(sq);
      }
    }
    render();
  }});
})();
