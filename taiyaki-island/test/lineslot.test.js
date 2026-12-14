const LS=require('../js/logic/lineslot.js'), A=require('assert');
A.equal(LS.match3(['wild','basic','basic']),'basic'); A.equal(LS.match3(['wild','wild','wild']),'wild'); A.equal(LS.match3(['basic','smile','wild']),null);
// 全部の止まり方（20×20×20）で戻り率を出す
for(const n of [1,3,5]){ let o=0,hit=0,multi=0,all=0; const N=LS.L**3;
  for(let a=0;a<LS.L;a++)for(let b=0;b<LS.L;b++)for(let c=0;c<LS.L;c++){ const r=LS.evaluate(LS.grid([a,b,c]),n); o+=r.mult; if(r.hits.length) hit++; if(r.hits.length>=2) multi++; if(r.allSame) all++; }
  const rtp=o/N/n; console.log(`${n}ライン 戻り率 ${(rtp*100).toFixed(1)}% 当たる回 ${(hit/N*100).toFixed(1)}% 2本以上 ${(multi/N*100).toFixed(2)}% 全部同じ ${all}回`);
  A.ok(rtp>.92&&rtp<.99,'戻り率が目安から外れている'); }
console.log('ok');
