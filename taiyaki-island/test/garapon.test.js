const GP=require('../js/logic/garapon.js'), A=require('assert');
A.equal(GP.TOTAL,100);
for(const p of GP.PICKS){ const ev=p.m*p.w/GP.TOTAL; console.log(`${p.name}: 出る ${p.w}%  x${p.m}  戻り ${(ev*100).toFixed(1)}%`); A.ok(ev>.88&&ev<.93); }
let o={white:0,red:0,gold:0}; const N=1e6; for(let i=0;i<N;i++){ const b=GP.draw(); for(const k in o) o[k]+=GP.payout(k,b); }
for(const k in o){ console.log(k,'回した戻り',(o[k]/N*100).toFixed(1)+'%'); A.ok(Math.abs(o[k]/N-.9)<.03); }
A.equal(GP.payout('red',GP.byId('white')),0); A.equal(GP.payout('gold',GP.byId('gold')),45);
console.log('ok');
