// S12 焼きたてたい焼き: 段階・のぞける回数・火の予定・100でも2000に届くこと
const S=require('../js/logic/s12.js'), {play,SK}=require('./s12people.js'), assert=require('assert'); const eq=assert.strictEqual;
eq(S.pay(0),50); S.END.forEach((e,i)=>{ eq(S.pay(e-.001),S.PAY[i]); eq(S.pay(e),S.PAY[i+1]||0); assert(!i||e>S.END[i-1]); });
eq(S.IMG.length,S.PAY.length); eq(S.END.length,S.PAY.length);
[100,200,300,400].forEach((b,i)=>eq(S.looks(b),i+1));
let sd=7; const rnd=()=>((sd=(sd*16807)%2147483647)/2147483647); const bases=[];
for(let k=0;k<300;k++){ const f=S.fire(rnd); let h=0,t=0; while(h<S.END[4]&&t<89){ const r=S.rate(f,t); assert(r>=S.R[0]-1e-9&&r<=S.R[1]+1e-9); h+=r*.05; t+=.05; } bases.push(t); }
bases.sort((a,b)=>a-b); assert(bases[270]/bases[30]>1.6,'回ごとに焼ける時間が変わる'); assert(bases[299]<40);
let hit=0; for(let i=0;i<1500;i++) if(play(1,SK['上手'],3,.45)===2000) hit++; assert(hit>0,'100でも2000に届く');
console.log('s12 ok  こげるまでの秒 早い1割',bases[30].toFixed(1),'まん中',bases[150].toFixed(1),'遅い1割',bases[270].toFixed(1),' 100で2000',(hit/15).toFixed(1)+'%');
