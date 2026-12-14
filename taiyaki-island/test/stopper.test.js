const SP=require('../js/logic/stopper.js'), A=require('assert');
A.equal(SP.RING.length,24); A.equal(SP.CH_RING.length,24);
A.deepEqual(SP.chance(0,'up'),{step:1,end:false}); A.deepEqual(SP.chance(2,'up'),{step:3,end:true}); A.deepEqual(SP.chance(1,'end'),{step:1,end:true});
const v=i=>SP.cellMult(SP.RING[((i%24)+24)%24]);
const span=SP.SLIDE_MAX-SP.SLIDE_MIN+1;
const at=(p,err)=>{ let s=0,n=0; for(let e=-err;e<=err;e++) for(let k=SP.SLIDE_MIN;k<=SP.SLIDE_MAX;k++){ s+=v(p+e+k); n++; } return s/n; };
const normal=[...Array(24).keys()].reduce((a,i)=>a+v(i),0)/24;
const skilled=Math.max(...[...Array(24).keys()].map(p=>at(p,1)));
console.log('チャンスの平均',SP.chanceEV().toFixed(2)+'倍','ふつう',(normal*100).toFixed(1)+'%','ねらう人',(skilled*100).toFixed(1)+'%');
// 実際に回して確かめる（ふつう）
let o=0; const N=1e6; for(let i=0;i<N;i++){ const c=SP.RING[SP.land(Math.floor(Math.random()*24)).to];
  if(c==='ch'){ let st=0; for(;;){ const r=SP.chance(st,SP.CH_RING[Math.floor(Math.random()*24)]); st=r.step; if(r.end) break; } o+=SP.LADDER[st]; } else o+=c; }
console.log('回した戻り率',(o/N*100).toFixed(1)+'%');
A.ok(normal>.85&&normal<.95,'ふつう'); A.ok(skilled>.95&&skilled<1.12,'ねらう人'); A.ok(Math.abs(o/N-normal)<.02);
console.log('ok');
