/* ころころ落としのルール（画面なし）。ブラウザでは window.PY、node では module.exports
   上の5か所から落とす場所を選ぶ。くぎ8段を転がって、下の9つのポケットのどれかに入る。
   ポケットはまんなかから x5 / x0 / x0.8 / x1 / x1.2（BET込み）。
   どこから落としても平均の戻りは約92%。変わるのはふり幅だけ：
   端から落とすと、ほとんど x0.8〜x1.2。まんなかから落とすと、x5 か x0 になりやすい */
(function(root){
const ROWS=8, W=8;                   // 位置 h は半マス単位。ポケットは h=-8..8 の偶数（9こ）
const SPOTS=[-8,-4,0,4,8];           // 落とす場所（5か所）
const POCKET=[5,0,.8,1,1.2];         // まんなかからの距離 k=|h|/2 ごとの倍率
// 落とす場所（|h0|）ごとに、どのポケット（k）に入るかの確率
const PLAN={0:[.14,.62,.14,.07,.03], 4:[.04,.20,.36,.28,.12], 8:[0,.12,.16,.37,.35]};
const SAME_SIDE={0:.5, 4:.85, 8:1};  // 落とした側のポケットに入る確率
function pickK(h0,rnd){ let r=rnd(); const p=PLAN[Math.abs(h0)]; for(let k=0;k<p.length;k++){ if((r-=p[k])<0) return k; } return p.length-1; }
// 1こ落とす。道すじ（各段の h）と、入った場所
function fall(h0,rnd=Math.random){
  const k=pickK(h0,rnd), sgn=h0<0?-1:h0>0?1:(rnd()<.5?-1:1);
  let side=rnd()<SAME_SIDE[Math.abs(h0)]?sgn:-sgn, to=k===0?0:side*2*k;
  if(Math.abs(to-h0)>ROWS){ side=-side; to=-to; }   // とどかない側なら、落とした側へ
  const ups=(ROWS+(to-h0))/2;
  for(let t=0;t<60;t++){ const steps=[]; for(let i=0;i<ROWS;i++) steps.push(i<ups?1:-1);
    for(let i=steps.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); [steps[i],steps[j]]=[steps[j],steps[i]]; }
    const path=[h0]; let h=h0, ok=true; for(const s of steps){ h+=s; if(Math.abs(h)>W){ ok=false; break; } path.push(h); }
    if(ok) return {path,h:to,k}; }
  const path=[h0]; let h=h0; for(let i=0;i<ROWS;i++){ h+=h<to?1:h>to?-1:(i%2?1:-1); h=Math.max(-W,Math.min(W,h)); path.push(h); } return {path,h:to,k};
}
const pocket=res=>({m:POCKET[res.k],k:res.k});
const ev=h0=>PLAN[Math.abs(h0)].reduce((a,p,k)=>a+p*POCKET[k],0);
const api={ROWS,W,SPOTS,POCKET,PLAN,fall,pocket,ev};
if(typeof module!=='undefined') module.exports=api; else root.PY=api;
})(typeof window!=='undefined'?window:globalThis);
