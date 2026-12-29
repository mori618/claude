/* 真珠の入り江の発射口が、向きを変えながらの連射でもメダルをずらさないかの点検。node test/p3gun.test.js
   ダイヤルをいろいろな速さで端から端まで往復させながら撃ち続け、1コマごとに次を見る。
   空中のメダルどうしが重ならない・盤のメダルに触れない・貝の上を高く越える・狙った所の近くで上の段に乗る・壁や床に沈まない・乗るまでの時間 */
const S=require('../js/logic/p3sim.js'), fs=require('fs'), assert=(c,m)=>{ if(!c) throw new Error(m); };
let seed=5; const rnd=()=>{ seed=(seed+0x6D2B79F5)|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
(async()=>{
  const R=(await import('../js/vendor/rapier3d.es.js')).default; await R.init(); const s=S.create(R,{rnd}), P=s.P, L=s.lim(), st=fs.readFileSync(__dirname+'/../js/v2/p01.js','utf8').match(/start:'([^']+)'/)[1];
  // 向き: 右を狙うほど右を向き、変わり方がなめらか。飛んだ先は狙った x
  let q=s.pose(-L), da=0; for(let x=-L+.05;x<=L;x+=.05){ const o=s.pose(x), e=s.fly(o,P.GT); assert(o.yaw<=q.yaw+1e-9,'右へ回したのに左を向く '+x.toFixed(2)); da=Math.max(da,q.yaw-o.yaw); assert(Math.abs(e.x-x)<1e-6&&Math.abs(e.z-P.GDZ)<1e-6,'狙った所へ飛ばない '+x.toFixed(2)); q=o; }
  const deg=x=>(s.pose(x).yaw*180/Math.PI).toFixed(0)+'度', V=.05; console.log(`左右の向き 左端${deg(-L)} 真ん中${deg(0)} 右端${deg(L)}、狙い ${V} あたりの変化は最大 ${(da*180/Math.PI).toFixed(2)}度`);
  let n=0, bad=0, near=99, body=99, over=99, slow=0, off=0; const T=[], D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  for(const W of [240,90,40,20]){ s.unpack(st); s.pay=0;
    for(let f=0;f<600;f++){ const u=(f%W)/W, x=(u<.5?1-4*u:4*u-3)*L; s.aim(x); if(f%15===0){ T.push({m:s.drop(x),f,W}); n++; } s.step(); const A=s.gun.air.map(m=>s.fly(m.o,m.t));
      A.forEach((a,i)=>{ for(let j=0;j<i;j++) near=Math.min(near,D(a,A[j])); if(a.z>P.ZU-P.AMP&&a.z<P.ZU+P.AMP+3) over=Math.min(over,a.y-P.YU); }); if(A.length) for(const c of s.coins) if(!c.out) for(const a of A) body=Math.min(body,D(a,c.p||c.b.translation()));
      for(const a of T){ const c=a.m.c; if(a.W!==W||!c||a.end) continue; if(!a.hit&&!c.fly){ a.hit=f; slow=Math.max(slow,(f-a.f)/60); } if(a.hit&&f-a.hit===30){ a.end=1; const p=c.b.translation(); if(c.out||p.y<P.YU+.02||p.z<P.BACK) bad++; off=Math.max(off,Math.abs(p.x-a.m.x)); } } } }
  assert(near>P.R*2,'空中のメダルどうしが重なった '+near); assert(body>P.R*2,'空中で盤のメダルに触れた '+body); assert(over>1,'貝の上を低く通った '+over); assert(!bad,'上の段に乗らない '+bad); assert(slow<1.7,'乗るまでが長い '+slow);
  console.log(`p3gun ok 向きを変えながら${n}枚。空中どうしの間は最小 ${near.toFixed(2)}、盤のメダルとは ${body.toFixed(2)}（直径 ${(P.R*2).toFixed(2)}）、貝の上は上の段より ${over.toFixed(1)} 以上高い、乗るまで最長 ${slow.toFixed(2)}秒、狙いからのずれは最大 ${off.toFixed(2)}、乗らない ${bad}枚`);
})().catch(e=>{ console.error(e); process.exit(1); });
