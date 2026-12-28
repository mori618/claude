/* 真珠の入り江の遊びのしくみ。画面を使わないので Node でも動く（test/p3sim.test.js）。
   貝の口に入る → スロットが1回まわる → そろうと、メダルの雨・塔・真珠が盤に出る。
   真珠を手前に5つ落とす → 真珠ルーレット → 止まった枚数が、塔と雨で盤に出る。
   初めて口に入れた1回だけは、必ず30枚の塔（何を狙う台かを最初に見せる）。
   当たりは口に入った瞬間に決めて保存する（読み直しで引き直せないように）。払うのは、手前に落ちたメダルだけ。 */
(function(root){
const TABLE=[ // [印, 1万回あたりの件数]。出るもの: 雨の枚数 rain、塔の枚数 tower、真珠 pearl
  {k:'tai',  w:700, rain:5},
  {k:'green',w:250, rain:10},
  {k:'pearl',w:100, pearl:1},
  {k:'heart',w:100, tower:30},
  {k:'sun',  w:25, tower:60, rain:20},
];
const SYMS=TABLE.map(x=>x.k).concat('step');           // step は絵合わせ用（そろわない）
const WHEEL=[40,50,40,60,40,'JP',40,50,40,60];          // 真珠ルーレットの10マス（枚数）
const JP0=200, JPMAX=300, JPEVERY=200, JPUP=10, QMAX=6, NEED=5;
function draw(rnd){ let a=rnd()*10000; for(const r of TABLE){ if((a-=r.w)<0) return r.k; } return ''; }
/* 見せる3つの絵。外れのうち約2割は、2つそろってから外れる */
function reels(k,rnd){
  const n=SYMS.length, any=()=>SYMS[Math.floor(rnd()*n)]; if(k) return [k,k,k];
  if(rnd()<.2){ const a=SYMS[Math.floor(rnd()*(n-1))]; let c; do c=any(); while(c===a); return [a,a,c]; }
  const a=any(); let b; do b=any(); while(b===a); return [a,b,any()];
}
const fresh=()=>({q:[],cur:null,rain:0,tower:[],drop:0,pearls:2,first:1,ch:null,jp:JP0,n:0});
/* s=保存する状態、sim=物理、on(名前,値)=画面への知らせ */
function create(sim,s,on=()=>{},rnd=Math.random){
  s={...fresh(),...s}; let rt=0;
  // ルーレットのあいだは台も止める（かくれて見えないところで落ちないように）
  const need=k=>TABLE.find(x=>x.k===k);
  function give(o){ if(o.rain) s.rain+=o.rain; if(o.tower) s.tower.push(o.tower); if(o.pearl) s.drop+=o.pearl; }
  const spinLen=c=>c.r[0]===c.r[1]?(s.q.length>=3?1.2:1.9):s.q.length>=3?.3:s.q.length?.5:.85;
  function insert(x){ s.n++; if(s.n%JPEVERY===0&&s.jp<JPMAX) s.jp+=JPUP; return sim.drop(x); }
  function step(dt){
    sim.shut=s.q.length>=QMAX;
    const ev=s.ch?{paid:[],lost:[],eaten:[],hits:0,up:0}:sim.step(QMAX-s.q.length);
    for(const e of ev.eaten){ const k=s.first?'heart':draw(rnd); s.first=0; s.q.push({k,r:reels(k,rnd)}); on('eat',e); }
    for(const c of ev.paid) if(c.kind){ s.pearls++; on('pearl',c); }
    for(const c of ev.lost) if(c.kind) s.drop++;                          // 横に落ちた真珠は、もう一度盤に出す
    // スロット。ルーレットのあいだは止めて待つ
    if(s.pearls>=NEED&&!s.ch) s.pw=(s.pw||0)+dt;        // 最後の1つがともるのを見せてから回す
    if(!s.cur&&!s.ch&&s.pearls>=NEED&&s.pw>.9){ s.pw=0; s.pearls-=NEED; const i=Math.floor(rnd()*WHEEL.length); s.ch={i,win:WHEEL[i]==='JP'?s.jp:WHEEL[i],jp:WHEEL[i]==='JP'}; if(s.ch.jp) s.jp=JP0; s.cht=0; on('wheel',s.ch); }
    if(s.ch){ const was=s.cht||0; s.cht=was+dt; if(was<3.8&&s.cht>=3.8) on('wheelStop',s.ch);
      if(s.cht>=4.7){ let n=s.ch.win; const c=s.ch, gave=n; s.ch=null; s.cht=0; while(n>=60){ s.tower.push(60); n-=60; } if(n>=30){ s.tower.push(30); n-=30; } s.rain+=n; on('wheelEnd',{...c,win:gave}); } }
    else if(s.cur){ const c=s.cur, L=c.len||(c.len=spinLen(c)), was=c.t; c.t+=dt;
      if(was<L&&c.t>=L){ const o=need(c.k); if(o) give(o); on('stop',c); }
      if(c.t>=L+(c.k?.8:s.q.length>=3?.06:.14)) s.cur=null; }
    else if(s.q.length&&s.pearls<NEED){ s.cur={...s.q.shift(),t:0}; on('spin',s.cur); }
    if(!s.drop&&sim.pearls()<1) s.drop=1;                                 // 次の真珠。いつも1つは台の上にある
    // 盤に出す
    rt-=dt;
    if(rt<=0&&sim.count()<sim.P.MAX){
      if(s.drop){ s.drop--; sim.pearl(); on('pearlDrop'); rt=.3; }
      else if(s.tower.length&&!sim.rising.length&&sim.count()+s.tower[0]<sim.P.MAX+40){ const n=s.tower.shift(); on('tower',{n,x:sim.tower(n)}); rt=1.7; }
      else if(s.rain){ s.rain--; sim.rain(); on('rain'); rt=.05; } }
    return ev;
  }
  /* 保存する形。せり上がり中の塔は、まだ出していない塔として残す */
  const state=()=>({...s,tower:[...sim.rising.map(r=>r.cs.length),...s.tower],b:sim.pack()});
  return {s,insert,step,state,idle:()=>!s.cur&&!s.q.length&&!s.rain&&!s.tower.length&&!s.drop&&!s.ch&&!sim.rising.length&&s.pearls<NEED};
}
const api={create,fresh,TABLE,SYMS,WHEEL,JP0,JPMAX,QMAX,NEED,draw,reels};
if(typeof module!=='undefined') module.exports=api; else root.P3Game=api;
})(this);
