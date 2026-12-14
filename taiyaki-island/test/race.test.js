const RC=require('../js/logic/race.js'), A=require('assert');
const b=[0,0,0,0,0]; A.equal(RC.add(b,0),null); A.equal(RC.add(b,1),null); A.equal(RC.add(b,2),'two'); for(let i=0;i<8;i++) RC.add(b,0); A.equal(RC.total(b),10); A.equal(RC.add(b,1),'max');
const N=3e5;
// 調子を見ずに、強さ順でk番目に1口
for(let r=0;r<5;r++){ let o=0; for(let i=0;i<N;i++){ const L=RC.card(); const lane=L.findIndex(x=>x.rank===r); const w=RC.winner(L); if(w===lane) o+=L[lane].odds; } const v=o/N; console.log(`x${RC.ODDS[r]}に賭ける ${(v*100).toFixed(1)}%`); A.ok(v>.87&&v<.97); }
// 表示の調子を信じて、(もとの強さ x 調子) x オッズ が一番いいのに賭ける人
let o=0; for(let i=0;i<N;i++){ const L=RC.card(); let bi=0,bv=-1; L.forEach((x,j)=>{ const v=RC.BASE[x.rank]*RC.COND[x.shown].f*x.odds; if(v>bv){bv=v;bi=j;} }); if(RC.winner(L)===bi) o+=L[bi].odds; }
console.log('調子を読む人',(o/N*100).toFixed(1)+'%'); A.ok(o/N<1.04);
// 2匹に5口ずつ（本命と対抗）
let o2=0; for(let i=0;i<N;i++){ const L=RC.card(); const a=L.findIndex(x=>x.rank===0), c=L.findIndex(x=>x.rank===1); const w=RC.winner(L); const bets=[0,0,0,0,0]; bets[a]=5; bets[c]=5; o2+=RC.payout(bets,L,w)/10; }
console.log('本命と対抗に分ける',(o2/N*100).toFixed(1)+'%');
console.log('ok');
