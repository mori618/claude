const JK=require('../js/logic/janken.js'), A=require('assert');
A.equal(JK.judge('gu','choki'),1); A.equal(JK.judge('gu','pa'),-1); A.equal(JK.judge('pa','pa'),0);
for(let i=1;i<JK.LADDER.length;i++) A.equal(JK.LADDER[i],JK.LADDER[i-1]*2);
// 何連勝でうけとるか（1〜5）ごとの戻り。あいこはやり直し
const N=4e5;
for(let stop=1;stop<=5;stop++){ let o=0;
  for(let i=0;i<N;i++){ let s=0; for(;;){ const me=JK.KEYS[Math.floor(Math.random()*3)], r=JK.judge(me,JK.throwHand()); if(r===0) continue; if(r<0){ s=-1; break; } s++; if(s>=stop) break; } if(s>0) o+=JK.LADDER[s-1]; }
  console.log(`${stop}連勝でうけとる: 戻り ${(o/N*100).toFixed(1)}%`); A.ok(o/N>.86&&o/N<.94); }
console.log('ok');
