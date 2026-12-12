const RL=require('../js/logic/roulette.js'), A=require('assert');
A.equal(RL.ORDER.length,37); A.equal(new Set(RL.ORDER).size,37);
A.equal(RL.payout({n7:100},7),3600); A.equal(RL.payout({red:100},7),200); A.equal(RL.payout({red:100,even:100},0),0);
A.equal(RL.payout({d1:100,odd:100},3),500); A.deepEqual(RL.neighbors(0),[26,32]);
// 期待値：どの置き方でも 36/37
for(const b of [{n17:1},{red:1},{d2:1},{n0:1,black:1,d3:1}]){ let t=0,w=0; for(let n=0;n<=36;n++){ t+=Object.values(b).reduce((a,c)=>a+c,0); w+=RL.payout(b,n); } A.ok(Math.abs(w/t-36/37)<1e-9); }
let w=0,N=2e5; for(let i=0;i<N;i++) w+=RL.payout({red:1},RL.spin().n); console.log(`赤に置きつづけ ${(w/N*100).toFixed(1)}% / 理論 ${(3600/37).toFixed(1)}%`);
console.log('ok');
