const SH=require('../js/logic/shell.js'); const assert=require('assert');
assert.equal(SH.follow(0,[{a:0,b:2},{a:1,b:2}]),1);
assert.equal(SH.follow(0,[{a:0,b:2,fake:true}]),0);
for(let r=0;r<SH.ROUNDS.length;r++){ const p=SH.plan(r); assert.equal(p.length,SH.ROUNDS[r].swaps); for(const s of p){ assert(s.a!==s.b); assert(s.a<SH.ROUNDS[r].bags&&s.b<SH.ROUNDS[r].bags); } }
// 当てられる率の見込み（目で追える人：1回目90% 2回目85% 3回目75% 4回目60% 5回目50%）での戻り率
const P=[.9,.85,.75,.6,.5]; let c=1; const row=[];
SH.ROUNDS.forEach((R,i)=>{ c*=P[i]; row.push(`${i+1}回目でやめる ${(c*R.mult*100).toFixed(0)}%`); });
console.log(row.join(' / ')); console.log('ok');
