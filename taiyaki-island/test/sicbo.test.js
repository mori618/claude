const SB=require('../js/logic/sicbo.js'), A=require('assert');
A.equal(SB.wins('big',[4,4,4]),false); A.equal(SB.wins('small',[1,2,3]),true); A.equal(SB.wins('s10',[1,4,5]),true); A.equal(SB.wins('t6',[6,6,6]),true); A.equal(SB.wins('any',[2,2,2]),true);
A.equal(SB.payout({big:100,s12:10},[3,4,5]),200+85);
// 全部の出目（216とおり）で、賭けごとの戻り率を出す
const r={}; for(const k of SB.KEYS){ let o=0; for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let c=1;c<=6;c++) if(SB.wins(k,[a,b,c])) o+=SB.mult(k); r[k]=o/216; }
console.log(Object.entries(r).map(([k,v])=>k+' '+(v*100).toFixed(1)+'%').join(' / '));
for(const v of Object.values(r)) A.ok(v>.94&&v<=1,'戻り率が目安から外れている');
console.log('ok');
