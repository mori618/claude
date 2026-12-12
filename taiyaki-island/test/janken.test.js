// node test/janken.test.js
const JK=require('../js/logic/janken.js'); const assert=require('assert');
assert.equal(JK.judge('gu','choki'),1); assert.equal(JK.judge('gu','pa'),-1); assert.equal(JK.judge('pa','pa'),0);
assert.equal(JK.WINNER_OF('gu'),'pa'); assert.equal(JK.bestReply('sunao','gu'),'pa'); assert.equal(JK.bestReply('usotsuki','gu'),'choki');
assert.equal(JK.bestReply('kimagure',null,'choki'),'gu');
// 戻り率：k連勝でやめる。読む人と、でたらめに出す人
function run(stopAt,smart){
  let st=0,last=JK.KEYS[Math.floor(Math.random()*3)];
  while(true){
    const id=JK.stageOpp(st); const h=JK.hint(id); let r;
    do{ const op=JK.throwHand(id,h,last); const me=smart&&JK.bestReply(id,h,last)||JK.KEYS[Math.floor(Math.random()*3)]; if(id==='kimagure') last=op; r=JK.judge(me,op); }while(r===0);
    if(r<0) return 0; st++; if(st>=stopAt) return JK.LADDER[st-1];
  }
}
const N=200000;
for(const smart of [true,false]){ const row=[]; for(let k=1;k<=5;k++){ let s=0; for(let i=0;i<N;i++) s+=run(k,smart); row.push((s/N*100).toFixed(1)+'%'); } console.log(smart?'読む人':'でたらめ',row.join(' ')); }
console.log('ok');
