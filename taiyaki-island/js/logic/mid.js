/* 中型 M02〜M05 の数字ときまり（統合仕様書2.3 第04章）。画面を持たない。node でテストする。
   1回300で遊び、得点ごとに決まった数を払う（300に仕様書の率を掛けた数。2026-12-27 入れた額で配当を変えない決まりに合わせた）。 */
(function(root){
const R=Math.random, ri=(n,rnd=R)=>Math.floor(rnd()*n);
const RATE={
  M02:[0,10,30,45,65,80,100,110,120,140],
  M03:[0,20,45,70,85,100,110,120,140],
  M04:[0,10,25,40,55,70,85,100,105,110,120,140],
  M05:[0,10,20,30,40,55,70,85,100,110,120,140]};
const PRICE=300;
function pay(id,bet,pt){ const r=RATE[id]; return Math.floor(PRICE*r[Math.max(0,Math.min(r.length-1,pt))]/100); }

/* ===== M02 地下街の停電を救え =====
   向きはビット N1 E2 S4 W8。タップで時計回りに90度。中央は四方向固定の電源、四隅は店（電気を先へ流さない） */
const N=1,E=2,S=4,W=8, DIR=[[N,-1,0],[E,0,1],[S,1,0],[W,0,-1]];
const opp=d=>d===N?S:d===S?N:d===E?W:E;
const rot=(m,k)=>{ k=((k%4)+4)%4; for(let i=0;i<k;i++) m=((m<<1)&15)|(m>>3); return m; };
const BASE={I:N|S,L:N|E,T:N|E|S}, PER={I:2,L:4,T:4};
const SHOPS=[[0,0],[0,4],[4,0],[4,4]], SHOPM=[E|S,W|S,N|E,N|W];
const M02={SIZE:5,MAXT:12,BONUST:8,SEC:60,SHOPS,
  mask(c){ return c.k==='c'?15:c.k==='s'?c.m:rot(BASE[c.t],c.r); },
  // 中央から各店への道（縦横の片方ずつ進む）を重ねた木を正解にし、道の外は適当な配線で埋める
  fresh(rnd=R){
    for(let tries=0;tries<200;tries++){
      const g=Array.from({length:5},(_,r)=>Array.from({length:5},(_,c)=>({k:'p',t:'ILT'[ri(3,rnd)],r:ri(4,rnd),sol:-1})));
      g[2][2]={k:'c'}; SHOPS.forEach(([r,c],i)=>g[r][c]={k:'s',m:SHOPM[i],i});
      const need=Array.from({length:5},()=>Array(5).fill(0));
      SHOPS.forEach(t=>{ let r=2,c=2; while(r!==t[0]||c!==t[1]){ const mr=r!==t[0],mc=c!==t[1]; let nr=r,nc=c;
        if(mr&&(!mc||rnd()<.5)) nr+=Math.sign(t[0]-r); else nc+=Math.sign(t[1]-c);
        const d=DIR.find(x=>x[1]===nr-r&&x[2]===nc-c)[0]; need[r][c]|=d; need[nr][nc]|=opp(d); r=nr; c=nc; } });
      const path=[];
      for(let r=0;r<5;r++) for(let c=0;c<5;c++){ const cell=g[r][c]; if(cell.k!=='p'||!need[r][c]) continue;
        const m=need[r][c], n=[1,2,4,8].filter(b=>m&b).length;
        const t=n===3?'T':(m===5||m===10)?'I':'L';
        let rr=0; while(rot(BASE[t],rr)!==m) rr++;
        cell.t=t; cell.r=rr; cell.sol=rr; path.push(cell); }
      // 崩す：直すのに要る回転の合計を8〜10にする（6〜8だと最短4〜8手で、いつも追加点まで届いた。2026-12-27）
      const goal=8+ri(3,rnd); let sum=0, guard=0;
      while(sum<goal&&guard++<100){ const cell=path[ri(path.length,rnd)]; const off=(cell.sol-cell.r+PER[cell.t]*4)%PER[cell.t];
        if(off+1>=PER[cell.t]) continue; cell.r=(cell.r+PER[cell.t]-1)%PER[cell.t]; sum++; }
      if(sum!==goal) continue;
      const s={g,taps:0,lit:[],order:[],fix:goal};
      this.update(s);
      if(s.lit.length<=1) return s;
    }
    throw new Error('M02 fresh');
  },
  // 直すのに最低限要る回転（正解の向きまで）
  fixLeft(s){ let n=0; s.g.forEach(row=>row.forEach(c=>{ if(c.k==='p'&&c.sol>=0) n+=(c.sol-(c.r%PER[c.t])+PER[c.t]*4)%PER[c.t]; })); return n; },
  power(g){
    const on=g.map(r=>r.map(()=>false)), lit=[], q=[[2,2]]; on[2][2]=true;
    while(q.length){ const [r,c]=q.shift(), m=this.mask(g[r][c]);
      for(const [d,dr,dc] of DIR){ if(!(m&d)) continue; const nr=r+dr,nc=c+dc; if(nr<0||nc<0||nr>4||nc>4||on[nr][nc]) continue;
        const nb=g[nr][nc]; if(!(this.mask(nb)&opp(d))) continue; on[nr][nc]=true;
        if(nb.k==='s') lit.push(nb.i); else q.push([nr,nc]); } }
    // 途切れた場所：通電した配線の口のうち、先がつながっていないもの
    const br=[];
    for(let r=0;r<5;r++) for(let c=0;c<5;c++){ if(!on[r][c]||g[r][c].k==='s') continue; const m=this.mask(g[r][c]);
      for(const [d,dr,dc] of DIR){ if(!(m&d)) continue; const nr=r+dr,nc=c+dc;
        if(nr<0||nc<0||nr>4||nc>4) continue; // 外周の行き止まりは示さない
        if(!(this.mask(g[nr][nc])&opp(d))) br.push([r,c,d]); } }
    return {on,lit,br};
  },
  update(s){ const p=this.power(s.g); s.on=p.on; s.br=p.br; const prev=s.lit; s.lit=p.lit;
    p.lit.forEach(i=>{ if(!s.order.includes(i)) s.order.push(i); }); s.order=s.order.filter(i=>p.lit.includes(i)); return {now:p.lit,lost:prev.filter(i=>!p.lit.includes(i))}; },
  tap(s,r,c){ const cell=s.g[r][c]; if(cell.k!=='p'||s.taps>=this.MAXT) return null; cell.r=(cell.r+1)%4; s.taps++; return this.update(s); },
  score(s){ return s.lit.length*2+(s.lit.length===4&&s.taps<=this.BONUST?1:0); },
};

/* ===== M03 峠の郵便列車 ===== */
const M03={LEN:100,V:5,VX:10,EX:8,SEC:20,DL:[17,18,18],TOL:2,
  // 1区間の判定。pos: 止めた位置(m)、t: 区間開始からの秒
  judge(i,pos,t){ const err=pos-this.LEN, ok=Math.abs(err)<=this.TOL; return {err,ok,inTime:ok&&t<=this.DL[i],pt:ok?(t<=this.DL[i]?2:1):0}; },
  // 区間ごとの結果 [{mode:'auto'|'man',ok,pt}] と残り急行（秒）から合計
  total(res,exLeft){ let s=res.reduce((a,b)=>a+b.pt,0);
    if(res.length===3&&res.every(r=>r.mode==='man'&&r.ok)&&exLeft>=1-1e-9) s+=2; return s; },
  // 期限に間に合わせるのに要る急行の秒数（普通5m/s、急行10m/s、100m）
  needEx(i){ return Math.max(0,this.LEN/this.V-this.DL[i]); },
};

/* ===== M04 深海調査の帰り道 ===== */
const M04={LV:5,COL:3,O2:12,SEC:45,
  site(rnd){ return {cost:1+ri(3,rnd),val:1+ri(2,rnd)}; },
  // 帰れる経路のうち最高の合計（化石を除く）。from: 列(-1は水面、中央の上)
  best(map,o2=this.O2,d=0,col=-1){
    let b=0;
    for(const c of this.next(col)){ const s=map[d]?.[c]; if(!s) continue; if(o2-s.cost<d+1) continue;
      b=Math.max(b,s.val+this.best(map,o2-s.cost,d+1,c)); }
    return b; },
  next(col){ return col<0?[0,1,2]:[col-1,col,col+1].filter(c=>c>=0&&c<3); },
  // 価値の高い方を取り続ける素直な潜り方の合計
  greedy(map){ let o2=this.O2,col=-1,s=0;
    for(let d=0;d<this.LV;d++){ const opts=this.next(col).filter(c=>o2-map[d][c].cost>=d+1).sort((a,b)=>map[d][b].val-map[d][a].val||map[d][a].cost-map[d][b].cost);
      if(!opts.length) break; const c=opts[0]; o2-=map[d][c].cost; s+=map[d][c].val; col=c; } return s; },
  // 最低6点の帰還経路を保証し、素直に高い試料を取ると損をする配置にする
  fresh(rnd=R){
    for(let k=0;k<500;k++){ const map=Array.from({length:this.LV},()=>Array.from({length:3},()=>this.site(rnd)));
      const b=this.best(map); if(b<6||b>9) continue; if(this.greedy(map)>=b) continue; return map; }
    throw new Error('M04 fresh'); },
  canMove(map,st,c){ const d=st.depth, s=map[d]?.[c]; if(!s||!this.next(st.col).includes(c)) return false; return st.o2-s.cost>=d+1; },
  move(map,st,c){ const s=map[st.depth][c]; st.o2-=s.cost; st.depth++; st.col=c; st.pt+=s.val; st.path.push(c); return st; },
  start(){ return {o2:this.O2,depth:0,col:-1,pt:0,path:[]}; },
  fossil(win){ return win?5:0; }, // 3だと試料を取るより期待値が低く、賭ける意味がなかった（2026-12-27）
};

/* ===== M05 百鬼夜市の屋台番 ===== */
const FOOD=['kushi','imo','dango'];
const M05={ROUNDS:5,SEC:15,T:{kushi:4,imo:8,dango:6},NAME:{kushi:'串焼き',imo:'焼き芋',dango:'団子'},FOOD,
  // 満点を取れる注文列か。各回の焼き時間は反応の遅れを見て14秒までで数える
  feasible(ords,cap=14){
    let states=new Set(['']);
    for(let r=0;r<ords.length;r++){ const nx=new Set();
      for(const carry of states){ const need=ords[r].slice(); if(carry){ const j=need.indexOf(carry); if(j>=0) need.splice(j,1); }
        const t=need.reduce((a,f)=>a+this.T[f],0); if(t>cap) continue; nx.add('');
        if(r+1<ords.length) for(const x of new Set(ords[r+1])) if(t+this.T[x]<=cap) nx.add(x); }
      states=nx; if(!states.size) return false; }
    return true; },
  // 各回にぴったり焼くだけでは足りず、作り置きが要る回を必ず混ぜる
  orders(rnd=R){
    for(let k=0;k<2000;k++){ const o=Array.from({length:this.ROUNDS},()=>[FOOD[ri(3,rnd)],FOOD[ri(3,rnd)]]);
      const tight=o.filter(p=>this.T[p[0]]+this.T[p[1]]>14).length;
      if(tight<1||tight>2) continue; if(this.feasible(o)) return o; }
    throw new Error('M05 orders'); },
  // 回の終わりに残す1品：次の回の注文に合うものを優先
  keep(shelf,nextOrd){ if(!shelf.length) return null; return shelf.find(f=>nextOrd&&nextOrd.includes(f))||shelf[0]; },
  // 最後の回の点：個別は1品1点、セットは2品そろえば3点
  last(n,set){ return set?(n===2?3:0):n; },
};

const api={RATE,pay,M02,M03,M04,M05,rot,BASE,PER};
if(typeof module!=='undefined') module.exports=api; else { root.V2M=api; if(root.V2) Object.assign(root.V2.MRATE,RATE); }
})(this);
