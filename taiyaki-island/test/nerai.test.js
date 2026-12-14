const NR=require('../js/logic/nerai.js'), A=require('assert');
A.ok(Math.abs(NR.pos(0,1,.5,1)-.5)<1e-9); A.ok(Math.abs(NR.pos(.4,1,.5,1)-.9)<1e-9); A.ok(Math.abs(NR.pos(.6,1,.5,1)-.7)<1e-9);
for(let i=0;i<500;i++){ const l=NR.lineup(); A.equal(l.length,3); A.ok(new Set(l).size>1); }
// 着く時刻が ねらいから σ秒ずれる人（お客さんが線を通る瞬間をねらう）
const gauss=()=>{ let u=0,v=0; while(!u) u=Math.random(); v=Math.random(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };
const N=4e5;
for(const sig of [.07,.1,.14]){ const line=[]; for(const k of NR.KEYS){ const T=NR.TYPES[k]; let o=0; for(let i=0;i<N;i++){ const x=.5+gauss()*sig*T.v; if(NR.hit(x,k)) o+=T.mult; } const r=o/N; line.push(`${T.name} ${(r*100).toFixed(1)}%`); if(sig===.1) A.ok(r>.87&&r<.97,k); } console.log(`σ${sig*1000}ms`,line.join(' / ')); }
console.log('ok');
