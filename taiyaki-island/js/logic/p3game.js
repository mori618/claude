/* 真珠の入り江の遊びのしくみ。画面を使わないので Node でも動く（test/p3sim.test.js）。
   貝の口に入る → スロットが1回まわる → そろうと、メダルの塔か真珠が盤に出る。
   真珠を手前に7つ落とす → 真珠ルーレット（自分で止める。押した瞬間に針が指していたマスで決まる）→ その枚数が、塔で盤に出る。
   貝の真ん中に入ったメダルの当たりは2倍。外れが MISS 回つづくと、次は必ず15枚の塔。
   初めて口に入れた1回だけは、必ず30枚か40枚の塔（何を狙う台かを最初に見せる）。
   当たりは口に入った瞬間に決めて保存する（読み直しで引き直せないように）。払うのは、手前に落ちたメダルだけ。 */
(function(root){
const TABLE=[ // [印, 1万回あたりの件数]。出るもの: 塔の枚数 tower、真珠 pearl
  {k:'tai',  w:12, tower:15},
  {k:'green',w:10, tower:30},
  {k:'pearl',w:40, pearl:1},
  {k:'heart',w:10, tower:40},
  {k:'sun',  w:8, tower:60},
];
const SYMS=TABLE.map(x=>x.k).concat('step');           // step は絵合わせ用（そろわない）
const WHEEL=[60,80,60,120,60,'JP',60,80,150,80];          // 真珠ルーレットの10マス（枚数）
const JP0=250, JPMAX=350, JPEVERY=200, JPUP=10, QMAX=6, NEED=7, MISS=34;
const SPD=24, RUN=20, STOPT=2.2;   // ルーレット: 1秒に進むマス、押してから進むマス（ちょうど2周なので、押した瞬間のマスに止まる）、止まるまでの秒数
const wheelPos=(c,t)=>{ if(c.st==null) return c.a+SPD*t; const p=c.a+SPD*c.st, run=RUN-p-Math.floor(-p)-.5, k=Math.max(0,Math.min(1,(t-c.st)/STOPT)); return p+run*(1-Math.pow(1-k,SPD*STOPT/run)); };   // 押したマスの真ん中に止める（境目で止まるとどちらか迷うため）
const wheelAt=p=>{ const N=WHEEL.length; return ((Math.floor(-p)%N)+N)%N; };      // 針が指しているマス
function draw(rnd){ let a=rnd()*10000; for(const r of TABLE){ if((a-=r.w)<0) return r.k; } return ''; }
function pick(s,rnd){ const k=s.first?rnd()<.5?'heart':'green':draw(rnd)||(s.miss>=MISS?'tai':''); s.first=0; s.miss=k?0:s.miss+1; return k; }
/* 見せる3つの絵。2つそろってから外れる（リーチ）のは、30枚以上の塔と真珠だけ。外れのリーチに出すのは40枚と60枚の塔と真珠だけ */
const BIG=['green','heart','sun','pearl'];
function reels(k,rnd){
  const n=SYMS.length, any=()=>SYMS[Math.floor(rnd()*n)]; if(k) return [k,k,k];
  const u=rnd(); if(u<.04){ const a=u<.022?'heart':u<.031?'sun':'pearl'; let c; do c=any(); while(c===a); return [a,a,c]; }
  const a=any(); let b; do b=any(); while(b===a); return [a,b,any()];
}
const fresh=()=>({q:[],cur:null,miss:0,tower:[],drop:0,pearls:5,first:1,ch:null,jp:JP0,n:0});
/* s=保存する状態、sim=物理、on(名前,値)=画面への知らせ */
function create(sim,s,on=()=>{},rnd=Math.random){
  s={...fresh(),...s}; let rt=0;
  // ルーレットのあいだは台も止める（かくれて見えないところで落ちないように）
  const need=k=>TABLE.find(x=>x.k===k);
  function give(o,x2){ const m=x2?2:1; if(o.tower) build(o.tower*m); if(o.pearl) s.drop+=o.pearl*m; }        // 真ん中に入ったメダルの当たりは2倍
  function build(n){ s.say=n; while(n>0){ const m=Math.min(60,n); s.tower.push(m); n-=m; } }            // 60枚ごとの塔に分ける。say=画面に1回だけ出す合計の枚数
  const spinLen=c=>c.r[0]===c.r[1]&&BIG.includes(c.r[0])?(c.k?2.6:1.5):s.q.length>=4?.24:s.q.length>=2?.36:s.q.length?.5:.8;
  /* ルーレットを止める。出はじめの0.5秒は受けない（投入の続きで押してしまわないように） */
  function stopWheel(){ const c=s.ch; if(!c||c.st!=null||s.cht<.5) return false; c.st=s.cht; c.i=wheelAt(wheelPos(c,c.st)); c.jp=WHEEL[c.i]==='JP'; c.win=c.jp?s.jp:WHEEL[c.i]; if(c.jp) s.jp=JP0; on('wheelPress',c); return true; }
  function insert(x){ s.n++; if(s.n%JPEVERY===0&&s.jp<JPMAX) s.jp+=JPUP; return sim.drop(x); }
  function step(dt){
    sim.shut=s.q.length>=QMAX;
    const ev=s.ch?{paid:[],lost:[],eaten:[],tip:[],hits:0,up:0}:sim.step(QMAX-s.q.length);
    for(const e of ev.eaten){ const m=s.first?0:s.miss, k=pick(s,rnd); s.q.push({k,r:reels(k,rnd),x2:e.mid?1:0,left:MISS-m}); on('eat',e); }
    for(const t of ev.tip) on('tip',t);
    for(const c of ev.paid) if(c.kind){ s.pearls++; on('pearl',c); }
    for(const c of ev.lost) if(c.kind) s.drop++;                          // 横に落ちた真珠は、もう一度盤に出す
    // スロット。ルーレットのあいだは止めて待つ
    if(s.pearls>=NEED&&!s.ch) s.pw=(s.pw||0)+dt;        // 最後の1つがともるのを見せてから回す
    if(!s.cur&&!s.ch&&s.pearls>=NEED&&s.pw>.9){ s.pw=0; s.pearls-=NEED; s.ch={a:rnd()*WHEEL.length,auto:4+rnd(),top:s.jp}; s.cht=0; on('wheel',s.ch); }
    if(s.ch){ const was=s.cht||0; s.cht=was+dt; if(s.ch.st==null){ if(s.cht>=s.ch.auto) stopWheel(); }          // 押さなければ、しばらくして止まる
      else if(was<s.ch.st+STOPT&&s.cht>=s.ch.st+STOPT) on('wheelStop',s.ch);
      if(s.ch.st!=null&&s.cht>=s.ch.st+STOPT+.8){ const c=s.ch, n=c.win; s.ch=null; s.cht=0; build(n); on('wheelEnd',{...c,win:n}); } }
    else if(s.cur){ const c=s.cur, L=c.len||(c.len=spinLen(c)), was=c.t; c.t+=dt;
      if(was<L&&c.t>=L){ const o=need(c.k); if(o) give(o,c.x2); on('stop',c); }
      if(c.t>=L+(c.k?.8:s.q.length>=3?.06:.14)) s.cur=null; }
    else if(s.q.length&&s.pearls<NEED){ s.cur={...s.q.shift(),t:0}; on('spin',s.cur); }
    if(!s.drop&&sim.pearls()<1) s.drop=1;                                 // 次の真珠。いつも1つは台の上にある
    // 盤に出す
    rt-=dt;
    if(rt<=0&&sim.count()<sim.P.MAX){
      if(s.drop){ s.drop--; sim.pearl(); on('pearlDrop'); rt=.3; }
      else if(s.tower.length&&sim.rising.length<3&&sim.count()+s.tower[0]<sim.P.MAX+40){ const n=s.tower.shift(); on('tower',{n,x:sim.tower(n),say:s.say||0}); s.say=0; rt=.3; } }
    return ev;
  }
  /* 保存する形。せり上がり中の塔は、まだ出していない塔として残す */
  const state=()=>({...s,tower:[...sim.rising.map(r=>r.cs.length),...s.tower],b:sim.pack()});
  return {s,insert,stopWheel,step,state,idle:()=>!s.cur&&!s.q.length&&!s.tower.length&&!s.drop&&!s.ch&&!sim.rising.length&&s.pearls<NEED};
}
const api={create,fresh,TABLE,SYMS,WHEEL,BIG,JP0,JPMAX,QMAX,NEED,MISS,wheelPos,wheelAt,pick,reels};
if(typeof module!=='undefined') module.exports=api; else root.P3Game=api;
})(this);
