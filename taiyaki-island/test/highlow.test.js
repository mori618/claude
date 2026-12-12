const HL=require('../js/logic/highlow.js'), A=require('assert');
A.equal(HL.judge(5,9,1),'win'); A.equal(HL.judge(5,2,1),'lose'); A.equal(HL.judge(5,5,-1),'tie');
A.equal(HL.mult(13,1),0); A.equal(HL.mult(1,1),1); A.equal(HL.mult(7,1),1.97); A.ok(Math.abs(HL.mult(12,1)-11.88)<.011);
A.equal(HL.better(3),1); A.equal(HL.better(11),-1);
// 戻り率：当たりやすい側を選び続け、k回当てたらもらう
const card=()=>1+Math.floor(Math.random()*13);
function sim(k,N=4e5){ let out=0; for(let n=0;n<N;n++){ let c=card(),pot=1,w=0;
  while(w<k){ const d=HL.better(c), m=HL.mult(c,d), x=card(), j=HL.judge(c,x,d); c=x;
    if(j==='win'){ pot*=m; w++; if(w===HL.MAXN) pot*=HL.BONUS; } else if(j==='lose'){ pot=0; break; } }
  out+=pot; } return out/N; }
const line=[1,2,3,5,10].map(k=>{ const r=sim(k); A.ok(r>.85&&r<1.0,k+'回で '+r); return k+'回でもらう '+(r*100).toFixed(1)+'%'; });
console.log(line.join(' / ')); console.log('ok');
