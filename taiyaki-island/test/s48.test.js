// S48 ひとくち屋台: 型の数・来る顔ぶれ・渡す相手・売り上げ・100でも4個の注文に届くこと
const S=require('../js/logic/s48.js'), {play,SK}=require('./s48people.js'), assert=require('assert'); const eq=assert.strictEqual;
[100,200,300,400].forEach((b,i)=>eq(S.molds(b),3+i));
let sd=7; const rnd=()=>((sd=(sd*16807)%2147483647)/2147483647);
for(let k=0;k<200;k++){ const s=S.make(3+k%4,rnd); eq(s.cust.map(c=>c.n).sort().join(),'1,2,3'); const came=s.cust.map(c=>c.n); // だれにも渡さないとき、来る顔ぶれは型の数によらず同じ
  const T=S.TIME; S.TIME=1e9; while(came.length<12){ s.step(.1).forEach(([e,i])=>e==='come'&&came.push(s.cust[i].n)); } S.TIME=T; eq(came.slice(0,12).sort().join(),S.DECK.join()); }
{ const s=S.make(3,rnd); const w=(...f)=>({n:f.length,val:S.VAL[f.length],full:9,wait:9,want:f.map(x=>({f:x,got:false}))});
  s.cust=[w(0),w(0,1),w(1)]; s.cust[2].wait=5; s.sel=1; eq(s.bake(0),0); eq(s.bake(1),1); eq(s.bake(2),2); eq(s.bake(0),-1); eq(s.give(0),null);
  for(let t=0;t<S.COOK+.05;t+=.05) s.cust.forEach(c=>c&&(c.wait=9)),s.step(.05); s.cust[2].wait=5;
  s.cust[1].wait=8; let r=s.give(0); eq(r.to,1); eq(r.done,false); eq(s.give(2),null); eq(s.molds[2].f,2); s.pick(2); r=s.give(1); eq(r.to,2); eq(r.done,true); eq(s.sum,10); eq(s.sold,1); eq(s.sel,1); }
for(const n of [3,6]) for(let i=0;i<300;i++){ const by={}, s=play(n,SK['ふつう'],by); eq(s.sum,Object.entries(by).reduce((a,[k,c])=>a+S.VAL[k]*c,0)); assert(s.over); }
const hit=n=>{ let c=0; for(let i=0;i<1500;i++){ const by={}; play(n,SK['ふつう'],by); if(by[4]) c++; } return c/15; }; const a=[3,4,5,6].map(hit);
assert(a[0]>1,'100でも4個の注文に届く'); assert(a[0]<a[1]&&a[1]<a[2]&&a[2]<a[3],'多く入れるほど届きやすい');
console.log('s48 ok  ふつうの人が300の注文を1回でも売り切る見こみ 100〜400:',a.map(x=>x.toFixed(0)+'%').join(' '));
