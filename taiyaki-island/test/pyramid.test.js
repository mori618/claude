const PY=require('../js/logic/pyramid.js'), A=require('assert');
for(const s of PY.SPOTS){ const p=PY.PLAN[Math.abs(s)]; A.ok(Math.abs(p.reduce((a,b)=>a+b,0)-1)<1e-9); }
const N=2e5;
for(const s of PY.SPOTS){ let o=0,o2=0,zero=0;
  for(let i=0;i<N;i++){ const r=PY.fall(s); A.equal(r.path.length,PY.ROWS+1); A.equal(r.path[r.path.length-1],r.h);
    for(let j=1;j<r.path.length;j++){ A.equal(Math.abs(r.path[j]-r.path[j-1]),1); A.ok(Math.abs(r.path[j])<=PY.W); }
    const m=PY.pocket(r).m; o+=m; o2+=m*m; if(!m) zero++; }
  const ev=o/N, sd=Math.sqrt(o2/N-ev*ev);
  console.log(`場所${s}: 戻り ${(ev*100).toFixed(1)}%  ふり幅 ${sd.toFixed(2)}  0になる ${(zero/N*100).toFixed(0)}%`);
  A.ok(ev>.88&&ev<.96,'戻り'); }
const sd=s=>{ const p=PY.PLAN[Math.abs(s)], e=PY.ev(s); return Math.sqrt(p.reduce((a,q,k)=>a+q*(PY.POCKET[k]-e)**2,0)); };
A.ok(sd(0)>sd(4)&&sd(4)>sd(8),'まんなかほどふり幅が大きい');
console.log('ok');
