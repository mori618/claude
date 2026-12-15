const V=require('../js/logic/pushers.js');
let seed=11; const rnd=()=>{ seed=(seed*1103515245+12345)%2147483648; return seed/2147483648; };
const assert=(c,m)=>{ if(!c) throw new Error(m||'assert'); }, eq=(a,b)=>assert(a===b,`${a}!==${b}`);
// 初期配置
{ const a=V.P02.fresh(rnd), b=V.P03.fresh(rnd), c=V.P04.fresh(rnd); eq(a.cols[1][0],'k'); eq(b.cols[3][0],'t'); eq(c.cols[2][0],'f'); eq(a.next.kouji===2,false); }
// P02：鍵の利用で次の3投は全幅・工事なし。3投とも落下で+15
{ const s=V.P02.fresh(rnd); s.choice={kind:'key'}; V.P02.choose(s,'use'); eq(s.wide,3); eq(s.next.kouji,-1);
  s.cols=s.cols.map(()=>Array(8).fill('m')); let b=0; for(let k=0;k<3;k++){ const r=V.P02.throwAt(s,0,rnd); assert(r.front); b+=r.bonus; } eq(b,15); eq(s.wide,0); }
// P03：連結ランプ時は左右とも正面
{ const s=V.P03.fresh(rnd); s.cols=s.cols.map(()=>Array(8).fill('m')); s.choice={c:2,link:true,t:{left:0,kouji:0}}; const r=V.P03.choose(s,'use'); eq(r.pay,20); }
{ const s=V.P03.fresh(rnd); s.cols=s.cols.map(()=>Array(8).fill('m')); s.choice={c:0,link:false,t:{left:2,kouji:-1}}; const r=V.P03.choose(s,'use'); eq(r.falls.length,1); eq(r.pay,0); }
// P04：同じ列は1枚、異なる3列で選択
{ const s=V.P04.fresh(rnd); eq(V.P04.petal(s,1),0); eq(V.P04.petal(s,1),10); V.P04.petal(s,3); eq(s.choice,null); V.P04.petal(s,4); eq(s.choice.kind,'bloom'); const r=V.P04.choose(s,'take'); eq(r.pay,30); eq(s.marks.length,0); }
// 長く回して壊れないか・還元の目安（列は毎回ランダム、選択は交互）
for(const P of [V.P02,V.P03,V.P04]){ for(const strat of ['rand','use','take']){ const s=P.fresh(rnd); let i=0;
  for(let k=0;k<60000;k++){ P.throwAt(s,ri(5),rnd); while(s.choice){ P.choose(s,strat==='rand'?(i++%2?'take':'use'):strat); } for(const c of s.cols) assert(c.length<=8); }
  if(process.env.SHOW) console.log(P.ID,strat,(s.out/s.in*100).toFixed(1)+'%'); } }
function ri(n){ return Math.floor(rnd()*n); }
console.log('pushers ok');
