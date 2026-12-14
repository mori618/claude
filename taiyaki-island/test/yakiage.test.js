const YK=require('../js/logic/yakiage.js'), A=require('assert');
A.equal(YK.needle(0,1,0,1),0); A.ok(Math.abs(YK.needle(.5,1,0,1)-.5)<1e-9); A.ok(Math.abs(YK.needle(1.5,1,0,1)-.5)<1e-9); A.ok(Math.abs(YK.needle(.25,1,.5,-1)-.25)<1e-9);
for(let i=0;i<1000;i++){ const z=.08,c=YK.zonePos(z); A.ok(c-z>=.2-1e-9&&c+z<=.8+1e-9); }
// 押すタイミングが ねらいからσ秒ずれる人。帯の真ん中をねらう
const gauss=()=>{ let u=0,v=0; while(!u) u=Math.random(); v=Math.random(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };
const hit=(s,sig)=>Math.abs(gauss()*sig*s.v)<=s.z;
const N=4e5, sig=.06;
for(const k of [1,2,3]){ let o=0; for(let i=0;i<N;i++) if(hit(YK.setting(0,k),sig)) o+=YK.POT[0]; const r=o/N/k; console.log(`${k}口 はじめの一枚の戻り ${(r*100).toFixed(1)}%`); A.ok(r>.88&&r<.96); }
for(let lv=1;lv<=4;lv++){ let c=0; for(let i=0;i<N;i++) if(hit(YK.setting(lv,2),sig)) c++; const r=c/N*YK.POT[lv]/YK.POT[lv-1]; console.log(`${lv}回目のもう一枚 ${(r*100).toFixed(1)}%`); A.ok(r>.88&&r<.96); }
// うまい人（σ 40ms）とにがてな人（σ 90ms）
for(const s2 of [.04,.09]){ let o=0; for(let i=0;i<N;i++) if(hit(YK.setting(0,2),s2)) o+=4; console.log(`σ${s2*1000}ms 2口`,(o/N/2*100).toFixed(0)+'%'); }
console.log('ok');
