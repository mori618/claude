/* 真珠の入り江の遊びのしくみ。画面を使わないので Node でも動く（test/p3sim.test.js）。
   坂の貝に入る → スロットが1回まわる → そろうと、その枚数のメダルが下の段に出る（押す山になる）。
   当たりは貝に入った瞬間に決めて保存する（読み直しで引き直せないように）。払うのは、手前に落ちたメダルだけ。 */
(function(root){
const TABLE=[ // 印、1万回あたりの件数、出る枚数
  {k:'tai',  w:350,n:15},
  {k:'anko', w:150,n:30},
  {k:'heart',w:80, n:60},
  {k:'sun',  w:28, n:150},
];
const SYMS=[...TABLE.map(x=>x.k),'step'];               // step は絵合わせ用（そろわない）
const BIG=['heart','sun'], QMAX=10, MISS=30;            // リーチを長く見せる印、待ちを画面に並べる数（それより多くても回す）、外れがこれだけ続いたら次は必ず当たり
const WIN=Object.fromEntries(TABLE.map(x=>[x.k,x.n]));
function draw(rnd){ let a=rnd()*10000; for(const r of TABLE) if((a-=r.w)<0) return r.k; return ''; }
function pick(s,rnd){ const k=draw(rnd)||(s.miss>=MISS?'tai':''); s.miss=k?0:s.miss+1; return k; }
/* 見せる3つの絵。外れで2つそろう（リーチ）のは、枚数の多い2つの印だけ */
function reels(k,rnd){
  const n=SYMS.length, any=()=>SYMS[Math.floor(rnd()*n)]; if(k) return [k,k,k];
  if(rnd()<.05){ const a=rnd()<.7?'heart':'sun'; let c; do c=any(); while(c===a); return [a,a,c]; }
  const a=any(); let b; do b=any(); while(b===a); return [a,b,any()];
}
const fresh=()=>({q:[],cur:null,miss:0,pay:0});
/* s=保存する状態、sim=物理、on(名前,値)=画面への知らせ */
function create(sim,s,on=()=>{},rnd=Math.random){
  s={...fresh(),...s}; sim.pay=s.pay||0;
  const reach=c=>c.r[0]===c.r[1]&&BIG.includes(c.r[0]);
  const spinLen=c=>reach(c)?(c.k?2.6:1.6):c.k?1.6:s.q.length>=4?.3:s.q.length>=2?.45:s.q.length?.6:.9;
  function step(dt){
    const ev=sim.step();
    for(const c of ev.eaten){ const k=pick(s,rnd); s.q.push({k,r:reels(k,rnd)}); on('eat',c); }
    if(s.cur){ const c=s.cur, L=c.len||(c.len=spinLen(c)), was=c.t; c.t+=dt;
      if(was<L&&c.t>=L){ if(c.k) sim.payout(WIN[c.k]); on('stop',c); }
      if(c.t>=L+(c.k?s.q.length>=3?.8:1.2:s.q.length>=3?.08:.2)) s.cur=null; }
    else if(s.q.length){ s.cur={...s.q.shift(),t:0}; on('spin',s.cur); }
    return ev;
  }
  const state=()=>({...s,pay:sim.pay,b:sim.pack()});
  return {s,insert:x=>sim.drop(x),step,state,reach,idle:()=>!s.cur&&!s.q.length&&!sim.pay};
}
const api={create,fresh,TABLE,SYMS,WIN,BIG,QMAX,MISS,pick,reels};
if(typeof module!=='undefined') module.exports=api; else root.P3Game=api;
})(this);
