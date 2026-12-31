const PK=require('../js/logic/poker.js'), A=require('assert');
const C=s=>s.split(' ').map(x=>({r:{A:1,T:10,J:11,Q:12,K:13}[x[0]]||+x[0],s:'shdc'.indexOf(x[1])}));
const cat=s=>PK.rank(C(s)).cat, cmp=(a,b)=>PK.compare(C(a),C(b));
A.equal(cat('As Ks Qs Js Ts'),9); A.equal(cat('9s Ks Qs Js Ts'),8); A.equal(cat('As 2s 3s 4s 5s'),8); A.equal(cat('9s 9h 9d 9c Ts'),7); A.equal(cat('9s 9h 9d Tc Ts'),6);
A.equal(cat('2s 5s 9s Js Ks'),5); A.equal(cat('As 2h 3d 4c 5s'),4); A.equal(cat('As Kh Qd Jc Ts'),4); A.equal(cat('Ks Ah 2d 3c 4s'),0); A.equal(cat('9s 9h 9d Tc 2s'),3); A.equal(cat('9s 9h Td Tc 2s'),2); A.equal(cat('9s 9h 3d 4c 5s'),1); A.equal(cat('9s 7h 3d 4c 5s'),0);
A.deepEqual(cmp('9s 9h 3d 4c 5s','8s 8h Ad Kc Qs'),{w:1,by:9}); A.deepEqual(cmp('9s 9h 3d 4c 5s','9d 9c 3s 4h Ks'),{w:-1,by:13}); A.deepEqual(cmp('9s 9h 3d 4c 5s','9d 9c 3s 4h 5c'),{w:0,by:0});
A.equal(cmp('As 2h 3d 4c 5s','2s 3h 4d 5c 6s').w,-1); A.equal(cmp('3s 3h 3d 2c 2s','2d 2h Ad Ac As').w,-1); A.equal(cmp('Ks Kh 2d 2c 3s','Qs Qh Jd Jc As').w,1);
A.deepEqual(PK.makers(C('9s 9h 3d 3c Ks')),[0,1,2,3]); A.deepEqual(PK.keep(C('9s 9h 3d 4c Ks')),[true,true,false,false,false]); A.deepEqual(PK.keep(C('9s 2s 3s 4c Ks')),[true,true,true,false,true]); A.deepEqual(PK.keep(C('9s 8h 7d 6c Ks')),[true,true,true,true,false]); A.deepEqual(PK.keep(C('As 8h 2d 6c Ks')),[true,false,false,false,true]);
// 戻り: ペア以上なら勝負、いつも勝負
const D=[]; for(let s=0;s<4;s++) for(let r=1;r<=13;r++) D.push({s,r});
function play(n,go){ let got=0,put=0; for(let i=0;i<n;i++){ for(let j=0;j<20;j++){ const x=j+Math.floor(Math.random()*(52-j)); [D[j],D[x]]=[D[x],D[j]]; } let k=10; const hand=o=>{ const h=D.slice(o,o+5); PK.keep(h).forEach((x,q)=>{ if(!x) h[q]=D[k++]; }); return h; }, p=hand(0), b=hand(5);
  if(!go(p)){ put+=1; continue; } put+=2; got+=!PK.calls(b)?3:[0,2,4][PK.compare(p,b).w+1]; } return got/put; }
const pair=play(400000,PK.calls), all=play(400000,()=>true);
console.log(`ペア以上で勝負 ${(pair*100).toFixed(1)}% / いつも勝負 ${(all*100).toFixed(1)}%`);
A.ok(pair>.95&&pair<.985,'戻り'); A.ok(all<pair-.01,'おりる意味がある');
console.log('ok');
