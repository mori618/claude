const GP=require('../js/logic/garapon.js'), A=require('assert');
A.equal(GP.TOTAL,1000);
A.deepEqual(GP.addWhite(9),{n:0,free:true}); A.deepEqual(GP.addWhite(3),{n:4,free:false});
// 戻り率：おまけ回はBETなしで回す
let paid=0,out=0,white=0,free=0,cnt={}; const N=2e6;
for(let i=0;i<N;i++){ if(free>0) free--; else paid++;
  const b=GP.draw(); out+=b.m; cnt[b.id]=(cnt[b.id]||0)+1;
  if(b.id==='white'){ const r=GP.addWhite(white); white=r.n; if(r.free) free++; } }
const rtp=out/paid; console.log('戻り率',(rtp*100).toFixed(1)+'%',Object.entries(cnt).map(([k,v])=>k+' '+(v/N*100).toFixed(2)+'%').join(' / '));
A.ok(rtp>.86&&rtp<.95,'戻り率が目安から外れている'); console.log('ok');
