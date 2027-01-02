// ストップスロットを押す人の型。l07.test.js と settei.test.js で使う。sd は押すタイミングのずれ（コマ。1コマ＝約59ミリ秒）
const M=require('../js/logic/l07.js'), {N,STRIPS,mod}=M;
const SLOW=.6; // リーチのとき3本目がゆっくりになる倍率（js/v2/l07.js と同じ）
module.exports=function(seed){
  const rnd=()=>{ seed=(seed+0x6D2B79F5)|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  const gauss=()=>{ let u=0; for(let i=0;i<12;i++) u+=rnd(); return u-6; };
  const POS=STRIPS.map(s=>Object.fromEntries('JGHMCK'.split('').map(k=>[k,s.map((x,i)=>x===k?i:-1).filter(i=>i>=0)])));
  const near=(c,k,sd)=>{ const p=POS[c][k]; return mod(Math.floor(p[Math.floor(rnd()*p.length)]-.5+gauss()*sd+.5)); }; // 絵が窓の上からまん中に来たところ
  // 狙う人：1本目はグラサンのあたり、2本目は見えた絵を下の段から順に、3本目はリーチの絵をねらう
  function stops(f,sd){ const T=[null,null,null]; if(sd==null){ for(let c=0;c<3;c++) T[c]=M.stop(T,c,Math.floor(rnd()*N),f); return T; }
    T[0]=M.stop(T,0,near(0,'G',sd),f); let k='G'; for(const r of [2,1,0]){ const v=M.at(0,T[0],r); if('JGHMCK'.includes(v)){ k=v; break; } }
    T[1]=M.stop(T,1,near(1,k,sd),f); const R=M.reach(T); T[2]=M.stop(T,2,near(2,R.length?R[0].k:'K',sd*(R.length?SLOW:1)),f); return T; }
  // 1回分。st は続けて使う。返り値は入れた額・もらった額（BET 1）
  function spin(st,set,sd){ const fr=M.free(st), f=M.draw(st,set,rnd()); M.lever(st); const T=stops(f,sd), r=M.settle(st,T,1,[rnd(),rnd(),rnd(),rnd()]); return {in:fr?0:1,out:r.pay,f,r}; }
  return {rnd,stops,spin};
};
