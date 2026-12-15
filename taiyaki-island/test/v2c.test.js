// カジノ20卓の確率と払出を、全組み合わせを数えて仕様書2.3 第07章とくらべる
const A=require('assert'), C=require('../js/logic/v2c.js'), BC=require('../js/logic/baccarat.js');
const {T}=C;
const cards=[]; for(let s=0;s<4;s++) for(let r=1;r<=13;r++) cards.push({s,r});
const D=[1,2,3,4,5,6], d2=[], d3=[]; for(const a of D) for(const b of D){ d2.push([a,b]); for(const c of D) d3.push([a,b,c]); }
const coins=[]; for(let i=0;i<16;i++) coins.push([0,1,2,3].map(k=>i>>k&1));
const comb=(n,k)=>{ const o=[]; const f=(s,a)=>{ if(a.length===k){ o.push(a); return; } for(let i=s;i<n;i++) f(i+1,[...a,i]); }; f(0,[]); return o; };
const outs={C01:cards,C02:cards,C03:cards,C10:[...Array(37).keys()],C11:[...Array(37).keys()],C12:d2,C13:d3,C14:d3,C15:d2,C16:d3,C17:coins,
  C18:comb(10,3),C19:comb(10,3).map(a=>a.map(v=>v+1)),C20:[...Array(100).keys()]};
// 卓ごとに、予想ごとの 当たり別の数 を数える
function count(id,p){ const m={}; for(const o of outs[id]){ const v=T[id].pay10(p,o); m[v]=(m[v]||0)+1; } return m; }
const rtp=(id,p)=>{ const m=count(id,p), n=outs[id].length; let s=0; for(const k in m) s+=k*m[k]; return s/n/10; };
const near=(x,y)=>Math.abs(x-y)<1e-9;
// 各卓の行（分子/分母と払出）が数え上げと一致する
for(const id in T){ const t=T[id], ps=t.picks==null?[null]:t.picks==='two'?[[0,1],[3,8]]:t.picks==='three'?[[1,2,3],[4,7,10]]:t.picks==='code'?[0,37,99]:t.picks;
  for(const p of ps){ const m=count(id,p), n=outs[id].length;
    for(const [name,a,b,pay] of t.rows(p)){ A.ok(near((m[pay]||0)/n,a/b),`${id} ${JSON.stringify(p)} ${name} ${m[pay]}/${n} != ${a}/${b}`); }
    const paid=Object.keys(m).filter(k=>+k>0).map(Number).sort((a,b)=>a-b), want=t.rows(p).map(r=>r[3]).sort((a,b)=>a-b);
    A.deepStrictEqual(paid,want,`${id} 払出の種類`); } }
// 理論還元率
const R={C01:.95,C02:.95,C03:.9692,C10:.973,C11:.973,C12:.95,C13:.9722,C14:.9583,C15:.9722,C16:.95,C17:.95,C18:.96,C19:.95,C20:.96};
for(const id in R){ const t=T[id], p=t.picks==null?null:t.picks==='two'?[2,5]:t.picks==='three'?[1,5,9]:t.picks==='code'?42:t.picks[0];
  A.ok(Math.abs(rtp(id,p)-R[id])<6e-5,`${id} 還元 ${rtp(id,p)}`); }
// 検収例
A.strictEqual(T.C13.pay10('s',[2,2,2]),0);
A.strictEqual(T.C16.pay10(3,[3,3,3]),57);
{ let paid=0; for(const b of outs.C19) paid+=T.C19.pay10([1,2,3],b); A.strictEqual(paid,1140); A.strictEqual(outs.C19.length,120); }
A.strictEqual(C.payOf(300,360),10800);
// 延長：C01で10枚が19枚 → 10枚か28枚。C20の500枚が完全一致 → 500枚か59,500枚
A.strictEqual(C.extend(100,190,true),280); A.strictEqual(C.extend(100,190,false),100);
A.strictEqual(C.maxWithExt(5000,600),595000);
for(const k in C.EXT){ const e=C.EXT[k]; let w=0; const N=200000; for(let i=0;i<N;i++) if(e.win(0,e.draw())) w++; A.ok(Math.abs(w/N-.5)<.01,`延長 ${k}`); }
A.strictEqual(C.EXT.card.win(0,{s:1,r:5}),true); A.strictEqual(C.EXT.wheel.win(1,36),true); A.strictEqual(C.EXT.dice.win(1,4),true);
// C11 両端はつながる
A.ok(C.near(0,36)&&C.near(0,35)&&!C.near(0,34)&&C.near(36,1));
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
