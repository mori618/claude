const PY=require('../js/logic/pyramid.js'), A=require('assert');
A.deepEqual(PY.pocket({out:true}),{m:0,bonus:false,k:-1});
A.equal(PY.pocket({out:false,h:0}).bonus,true); A.equal(PY.pocket({out:false,h:0},true).m,1); A.equal(PY.pocket({out:false,h:10}).m,5);
// どこから落としても戻り率が近いこと
const N=4e5, res=[];
for(const s of PY.SPOTS){ let o=0,big=0; for(let i=0;i<N;i++){ const p=PY.pocket(PY.fall(s)); o+=p.m; if(p.m>=5) big++;
  if(p.bonus) for(let b=0;b<PY.BONUS_BALLS;b++){ const q=PY.pocket(PY.fall(PY.bonusSpot()),true); o+=q.m; if(q.m>=5) big++; } }
  res.push([s,o/N,big/N]); }
console.log(res.map(([s,r,b])=>`${s/2}: ${(r*100).toFixed(1)}% x5 ${(b*100).toFixed(1)}%`).join(' / '));
for(const [,r] of res) A.ok(r>.86&&r<.96,'戻り率が目安から外れている');
console.log('ok');
