const V=require('../js/logic/mid.js');
let seed=7; const rnd=()=>{ seed=(seed*1103515245+12345)%2147483648; return seed/2147483648; };
const assert=(c,m)=>{ if(!c) throw new Error(m||'assert'); }, eq=(a,b,m)=>assert(a===b,`${m||''} ${a}!==${b}`);
// 率：仕様書の表
eq(V.pay('M02',500,9),420); eq(V.pay('M02',100,6),300); eq(V.pay('M02',150,1),30);
eq(V.pay('M03',500,5),300); eq(V.pay('M03',500,8),420); eq(V.pay('M04',500,7),300); eq(V.pay('M04',500,11),420);
eq(V.pay('M05',500,8),300); eq(V.pay('M05',500,11),420); eq(V.pay('M05',150,1),30); eq(V.pay('M04',100,99),420);
// M02：8回以内で直せるように崩してあり、正解に戻すと4軒とも点く
for(let k=0;k<300;k++){ const s=V.M02.fresh(rnd); const f=V.M02.fixLeft(s); assert(f>=8&&f<=10,'fix '+f); assert(s.lit.length<=1);
  let taps=0; s.g.forEach((row,r)=>row.forEach((c,cc)=>{ if(c.k==='p'&&c.sol>=0) while(c.r%V.PER[c.t]!==c.sol){ V.M02.tap(s,r,cc); taps++; } }));
  eq(taps,f); eq(s.lit.length,4,'all lit'); eq(V.M02.score(s),taps<=8?9:8); eq(s.br.length>=0,true); }
// 12回まで。全灯でも9手以上なら8点
{ const s=V.M02.fresh(rnd); for(let i=0;i<12;i++) assert(V.M02.tap(s,0,1)||s.g[0][1].k!=='p'); eq(V.M02.tap(s,0,1),null); }
// M03：期限に間に合う急行は3・2・2秒で合計7、残り1秒で全駅ボーナス
eq(V.M03.needEx(0),3); eq(V.M03.needEx(1),2); eq(V.M03.needEx(2),2);
{ const j=V.M03.judge(0,101.5,16.9); eq(j.pt,2); eq(V.M03.judge(0,97.9,10).pt,0); eq(V.M03.judge(1,100,18.5).pt,1);
  const man=[{mode:'man',ok:true,pt:2},{mode:'man',ok:true,pt:2},{mode:'man',ok:true,pt:2}];
  eq(V.M03.total(man,1),8); eq(V.M03.total(man,.5),6);
  eq(V.M03.total([{mode:'auto',ok:true,pt:1},...man.slice(1)],3),5); }
// M04：帰れる最高は6〜9点で、素直に高い試料を取るより良い道がある。帰れない移動は選べない
for(let k=0;k<300;k++){ const m=V.M04.fresh(rnd); const b=V.M04.best(m); assert(b>=6&&b<=9); assert(V.M04.greedy(m)<b);
  const st=V.M04.start(); while(st.depth<5){ const ok=[0,1,2].filter(c=>V.M04.canMove(m,st,c)); if(!ok.length) break; V.M04.move(m,st,ok[0]); assert(st.o2>=st.depth); } }
// M05：満点の取れる注文列だけ。作り置きが要る回が1〜2回
for(let k=0;k<300;k++){ const o=V.M05.orders(rnd); eq(o.length,5); assert(V.M05.feasible(o)); const t=o.filter(p=>V.M05.T[p[0]]+V.M05.T[p[1]]>14).length; assert(t>=1&&t<=2); }
assert(!V.M05.feasible([['imo','imo'],['imo','imo'],['imo','imo'],['imo','imo'],['imo','imo']]));
eq(V.M05.keep(['kushi','imo'],['imo','dango']),'imo'); eq(V.M05.last(2,true),3); eq(V.M05.last(1,true),0); eq(V.M05.last(1,false),1);
console.log('mid ok');
