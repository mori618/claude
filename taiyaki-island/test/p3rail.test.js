/* 真珠の入り江の投入レールが、伸び縮みの途中でもメダルをずらさないかの点検。node test/p3rail.test.js
   つまみをいろいろな速さで端から端まで往復させながら投入し続け、1コマごとに次を見る。
   転がっているメダルがレールの先より前に出ない・前後のメダルと重ならない・長さと向きが飛ばない・先から落ちたメダルが上の段に乗る */
const S=require('../js/logic/p3sim.js'), fs=require('fs'), assert=(c,m)=>{ if(!c) throw new Error(m); };
let seed=5; const rnd=()=>{ seed=(seed+0x6D2B79F5)|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
(async()=>{
  const R=(await import('../js/vendor/rapier3d.es.js')).default; await R.init(); const s=S.create(R,{rnd}), P=s.P, L=s.lim(), st=fs.readFileSync(__dirname+'/../js/v2/p01.js','utf8').match(/start:'([^']+)'/)[1];
  // 表そのもの: 右ほど向きが奥・長さが短い、となりとの差がなめらか
  let q=s.pose(-L), dl=0, da=0; for(let x=-L+.05;x<=L;x+=.05){ const p=s.pose(x); assert(p.yaw>=q.yaw&&p.len<=q.len,'右へ動かしたのに縮まない '+x.toFixed(2)); dl=Math.max(dl,q.len-p.len); da=Math.max(da,p.yaw-q.yaw); q=p; }
  console.log(`長さ 左端${s.pose(-L).len.toFixed(2)} 真ん中${s.pose(0).len.toFixed(2)} 右端${s.pose(L).len.toFixed(2)}、つまみ .05 あたりの変化は最大 長さ${dl.toFixed(3)} 向き${da.toFixed(3)}`);
  let n=0, bad=0, over=0, near=9, far=-9; const fly=[];
  for(const T of [240,90,40,20]){ s.unpack(st); s.pay=0; let was=[];
    for(let f=0;f<600;f++){ const u=(f%T)/T, x=(u<.5?1-4*u:4*u-3)*L; s.aim(x); if(f%15===0){ const m=s.drop(x); n++; fly.push([m,f,T]); } s.step(); const r=s.rail.roll, len=s.pose(s.rail.x).len;
      r.forEach((m,i)=>{ assert(m.k<len,'レールの先より前に出た'); if(i) near=Math.min(near,r[i-1].k-m.k); });
      for(const m of was) if(m.c&&!m.seen){ m.seen=1; over=Math.max(over,m.k-len); } was=r.slice();
      for(const a of fly) if(a[0].c&&!a[3]){ a[3]=1; a[4]=f; } else if(a[3]===1&&a[2]===T&&f-a[4]===40){ a[3]=2; const p=a[0].c.b.translation(); if(a[0].c.out||p.y<P.YU) bad++; far=Math.max(far,p.z-s.off()-P.ZU); } } }
  assert(near>=P.R*2,'転がるメダルどうしが重なった '+near); assert(over<P.R*1.6,'縮んだときに、先から離れた所で落ちた '+over); assert(!bad,'上の段に乗らない '+bad);
  console.log(`p3rail ok つまみを動かしながら${n}枚。前後の間は最小 ${near.toFixed(2)}（直径 ${(P.R*2).toFixed(2)}）、縮んだときに先から離れて落ちた分は最大 ${over.toFixed(2)}、上の段に乗らない ${bad}枚、ふちまで最小 ${(-far).toFixed(2)}`);
})().catch(e=>{ console.error(e); process.exit(1); });
