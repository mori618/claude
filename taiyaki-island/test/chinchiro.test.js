const CC=require('../js/logic/chinchiro.js'), A=require('assert');
A.equal(CC.hand([1,1,1]).id,'pin'); A.equal(CC.hand([6,4,5]).id,'shigoro'); A.equal(CC.hand([3,1,2]).id,'hifumi'); A.equal(CC.hand([2,2,5]).r,5); A.equal(CC.hand([1,3,5]),null);
A.equal(CC.parentDecides(CC.hand([1,1,1])),-5); A.equal(CC.parentDecides(CC.hand([2,2,5])),null);
A.equal(CC.compare(CC.hand([2,2,5]),CC.hand([1,1,6])),1); A.equal(CC.compare(CC.hand([2,2,5]),CC.hand([3,3,3])),3);
let paid=0,got=0; const n=2000000;
for(let i=0;i<n;i++){ paid+=1; const O=CC.rollSet().hd; let p=CC.parentDecides(O); if(p===null){ const M=CC.rollSet().hd; p=CC.compare(O,M); }
  const m=CC.money(p,1); got+=m.back-m.extra; }
console.log(`戻り ${(got/paid*100).toFixed(1)}%`);
A.ok(got/paid>.94&&got/paid<.995);
console.log('ok');
