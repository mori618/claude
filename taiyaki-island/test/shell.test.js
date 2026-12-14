const SH=require('../js/logic/shell.js'), A=require('assert');
const st=SH.plan(); A.equal(st.length,SH.SWAPS); st.forEach(s=>{ A.ok(s.a!==s.b); A.ok(s.a>=0&&s.a<3&&s.b>=0&&s.b<3); });
A.equal(SH.follow(0,[{a:0,b:2}]),2); A.equal(SH.follow(0,[{a:0,b:2,fake:true}]),0);
A.equal(SH.payout([1],1),2.7); A.equal(SH.payout([0,1],1),1.35); A.equal(SH.payout([0],1),0);
// 当てずっぽうの戻り
const N=6e5; let o1=0,o2=0; for(let i=0;i<N;i++){ const hit=Math.floor(Math.random()*3); o1+=SH.payout([Math.floor(Math.random()*3)],hit); const x=Math.floor(Math.random()*3); o2+=SH.payout([x,(x+1)%3],hit); }
console.log('1つ選ぶ',(o1/N*100).toFixed(1)+'%','2つ選ぶ',(o2/N*100).toFixed(1)+'%');
A.ok(Math.abs(o1/N-.9)<.02&&Math.abs(o2/N-.9)<.02);
// 目で追えて7割当てられる人
const p=.7; console.log('7割追える人: 1つ',(p*2.7*100).toFixed(0)+'%','2つ',((p+(1-p)/2)*1.35*100).toFixed(0)+'%');
console.log('ok');
