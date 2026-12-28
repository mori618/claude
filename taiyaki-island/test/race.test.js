// たい焼きレースの走りと倍率（約20秒）。数字は SPEC.md の「たい焼きレース」
const A=require('assert'), R=require('../js/logic/race.js');
// 同じ種なら、絵のための記録を取っても取らなくても同じレース
for(let s=1;s<200;s++){ const c=R.draw(R.rng(s)), rec=[], a=R.run(c,s*7), b=R.run(c,s*7,rec); A.deepStrictEqual(a,b); A.strictEqual(new Set(a.order).size,6); A.ok(a.T.every(v=>v>8&&v<32)); A.ok(rec[rec.length-1].every(v=>v>=R.LEN[c.co.len])); }
A.strictEqual(R.pay({1:3000},[9,2.3,4,5,6,7],1),6900); A.strictEqual(R.pay({1:3000},[9,2.3,4,5,6,7],0),0);
// 調子と相性は本当に効く。ほかを同じにして、調子だけ・得意だけを変える
{ const L=()=>R.ROSTER.slice(0,6).map(x=>({...x,v:0,st:1,g:'',b:'',cond:0})), co={len:'m',hill:'end',rain:false}, p=f=>{ const l=L(); f(l[0]); return R.chance({co,L:l},3000,5)[0]; }, n=p(()=>{});
  const up=p(x=>x.cond=2), dn=p(x=>x.cond=-2), g=p(x=>x.g='h'), b=p(x=>x.b='h'); console.log('1着の割合 ふつう',n.toFixed(2),'絶好調',up.toFixed(2),'不調',dn.toFixed(2),'坂得意',g.toFixed(2),'坂苦手',b.toFixed(2));
  A.ok(up>n*1.6&&dn<n*.55&&g>n*1.3&&b<n*.75); }
// どう賭けても長い目で増えない。読む人はでたらめより当たる
{ let rnd=[0,0],fav=[0,0],read=[0,0],best=[0,0],n=0; const M=130,K=40;
  for(let s=0;s<M;s++){ const c=R.make(7e6+s*17), F=c.L.filter(x=>x.st===0).length, top=f=>c.L.map((_,i)=>i).sort((a,b)=>f(b)-f(a))[0];
    const f=top(i=>-c.odds[i]), r=top(i=>-Math.log(c.odds[i])+.22*c.L[i].cond+.28*R.fit(c.L[i],c.co)+(c.L[i].st===0?(F===1?.2:F>=3?-.2:0):0)), b=top(i=>c.p[i]*c.odds[i]);
    for(let k=0;k<K;k++){ const w=R.run(c,s*1000+k*31+3).order[0]; n++; for(let i=0;i<6;i++) if(i===w){ rnd[0]+=1/6; rnd[1]+=c.odds[i]/6; } for(const [a,i] of [[fav,f],[read,r],[best,b]]) if(i===w){ a[0]++; a[1]+=c.odds[i]; } } }
  const P=a=>`当たり${(a[0]/n*100).toFixed(1)}% 戻り${(a[1]/n*100).toFixed(1)}%`; console.log('でたらめ',P(rnd),'／人気どおり',P(fav),'／よく読む',P(read),'／全部計算で知っている',P(best));
  A.ok(read[0]>rnd[0]*1.8); A.ok(best[1]/n<1.06&&read[1]/n<1.02); }
console.log('race ok');
