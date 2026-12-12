const WK=require('../js/logic/whack.js'), A=require('assert');
const S=()=>({score:0,combo:0,best:0});
let s=S(); for(let i=0;i<5;i++) WK.hit(s,WK.KIND[0]); A.equal(s.score,5); WK.hit(s,WK.KIND[0]); A.equal(s.score,7);
WK.hit(s,WK.KIND[4]); A.equal(s.combo,0); A.equal(s.score,4);
A.equal(WK.popCount(3),1); A.equal(WK.popCount(12),2); A.equal(WK.popCount(17),3);
A.equal(WK.payMult(0),0); A.equal(WK.payMult(999),1.5);
// good=よいものをたたける確率（抹茶は少し下がる）、avoid=こげをたたかない確率
function play(good,avoid){ const s=S(); let t=0;
  while(t<WK.TIME){ for(let i=0;i<WK.popCount(t);i++){ const k=WK.pick();
      if(k.p<0){ if(Math.random()>avoid) WK.hit(s,k); } else if(Math.random()<(k.quick?good*.75:good)) WK.hit(s,k); else WK.escape(s,k); }
    t+=WK.popGap(t); }
  return s.score; }
function sim(g,a,N=4e4){ let o=0,sc=0; for(let i=0;i<N;i++){ const x=play(g,a); sc+=x; o+=WK.payMult(x); } return {rtp:o/N,avg:sc/N}; }
const r=[['うまい人',.9,.9],['ふつう',.75,.75],['にがて',.55,.6]].map(([n,g,a])=>[n,sim(g,a)]);
console.log(r.map(([n,x])=>`${n} 平均${x.avg.toFixed(0)}点 ${(x.rtp*100).toFixed(1)}%`).join(' / '));
A.ok(r[0][1].rtp>1&&r[0][1].rtp<1.15,'うまい人'); A.ok(r[1][1].rtp>.82&&r[1][1].rtp<.97,'ふつう');
console.log('ok');
