// カジノ（ハイ＆ロー・チンチロ・バカラ）の数字ときまり
const A=require('assert'), C=require('../js/logic/v2c.js'), BC=require('../js/logic/baccarat.js');
const near=(x,y)=>Math.abs(x-y)<1e-9;
A.strictEqual(C.payOf(3000,19),5700);
// C04 ハイ＆ロー
{ const H=C.HL; A.strictEqual(H.n(7,1),6); A.ok(near(H.next(100,7,1),198)); A.ok(near(H.next(100,2,1),100*.99*12/11));
  A.ok(!H.can(9000,7,1,100)); A.ok(H.can(5000,7,1,100));
  for(let i=0;i<2000;i++){ const b=H.base(); A.ok(b>1&&b<13); A.notStrictEqual(H.draw(b),b); }
  // 1回の期待払出は 0.99 倍
  for(let b=2;b<=12;b++) for(const dir of [1,-1]){ let e=0; for(let v=1;v<=13;v++) if(v!==b&&H.hit(b,v,dir)) e+=H.next(1,b,dir)/12; A.ok(near(e,.99)); } }
// C08 チンチロの役
{ const r=C.ccRank; A.strictEqual(r([1,1,1]),100); A.ok(r([6,6,6])>r([2,2,2])&&r([2,2,2])>r([4,5,6])&&r([6,5,4])>r([3,3,6])&&r([3,3,6])>r([1,2,2])&&r([1,2,2])>r([1,3,5])&&r([1,3,5])>r([3,2,1]));
  A.strictEqual(r([2,5,2]),15); A.strictEqual(C.ccPay10(15,15),10); A.strictEqual(C.ccPay10(16,15),19); A.strictEqual(C.ccPay10(-1,0),0);
  for(let i=0;i<500;i++){ const s=C.ccSet(); A.ok(s.tries.length>=1&&s.tries.length<=3); if(s.tries.length<3) A.notStrictEqual(s.rank,0); } }
// C07 バカラ（8組）：払出の倍率
A.deepStrictEqual(BC.MULT,{p:2,b:1.95,t:10}); A.strictEqual(BC.payout('b','b',100),195); A.strictEqual(BC.payout('p','t',100),100);
console.log('v2c ok');
