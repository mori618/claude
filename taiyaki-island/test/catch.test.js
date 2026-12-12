const CT=require('../js/logic/catch.js'), A=require('assert');
const S=()=>({score:0,combo:0,best:0,feverLeft:0,fevers:0});
let s=S(); for(let i=0;i<4;i++) CT.take(s,CT.KIND[0]); A.equal(s.score,4); CT.take(s,CT.KIND[0]); A.equal(s.score,6);
CT.take(s,CT.KIND[4]); A.equal(s.combo,0); A.equal(s.score,3);
s=S(); for(let i=0;i<10;i++) CT.take(s,CT.KIND[0]); A.equal(s.feverLeft,CT.FEVER_TIME);
A.equal(CT.payMult(0),0); A.equal(CT.payMult(30),.95); A.equal(CT.payMult(999),1.5);
// 1回分を時間で進めて遊ぶ。good=よいものを受ける確率、avoid=こげをよける確率
function play(good,avoid){ const s=S(); let t=0,next=0; const dt=.02;
  while(t<CT.TIME){ const fever=s.feverLeft>0; if(t>=next&&CT.TIME-t>.6){ const k=CT.pick(fever);
      const g=k.fast?good*.8:good;
      if(k.p<0){ if(Math.random()>avoid) CT.take(s,k); } else if(Math.random()<g) CT.take(s,k); else CT.miss(s,k);
      next=t+CT.interval(t,fever); }
    if(s.feverLeft>0) s.feverLeft-=dt; t+=dt; }
  return s; }
function sim(good,avoid,N=2e4){ let out=0,sc=0; for(let i=0;i<N;i++){ const s=play(good,avoid); sc+=s.score; out+=CT.payMult(s.score); } return {rtp:out/N,avg:sc/N}; }
const r=[['うまい人',.9,.9],['ふつう',.75,.75],['にがて',.55,.6]].map(([n,g,a])=>{ const x=sim(g,a); return [n,x]; });
console.log(r.map(([n,x])=>`${n} 平均${x.avg.toFixed(0)}点 ${(x.rtp*100).toFixed(1)}%`).join(' / '));
A.ok(r[0][1].rtp>1&&r[0][1].rtp<1.15,'うまい人'); A.ok(r[1][1].rtp>.82&&r[1][1].rtp<.97,'ふつう');
console.log('ok');
