const BC=require('../js/logic/baccarat.js'), A=require('assert');
const C=r=>({s:0,r});
A.equal(BC.pts([C(7),C(8)]),5); A.equal(BC.pts([C(13),C(9)]),9);
A.ok(BC.bankerDraws(3,9)); A.ok(!BC.bankerDraws(3,8)); A.ok(BC.bankerDraws(6,7)); A.ok(!BC.bankerDraws(6,5)); A.ok(!BC.bankerDraws(6,null));
A.equal(BC.payout('t','p',100),0); A.equal(BC.payout('p','t',100),100); A.equal(BC.payout('b','b',100),195);
function shoe(){ const d=[]; for(let k=0;k<8;k++) for(let s=0;s<4;s++) for(let r=1;r<=13;r++) d.push({s,r}); for(let i=d.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [d[i],d[j]]=[d[j],d[i]]; } return d; }
let sh=shoe(); const dr=()=>{ if(sh.length<20) sh=shoe(); return sh.pop(); };
const n=1500000, got={p:0,b:0,t:0}, cnt={p:0,b:0,t:0};
for(let i=0;i<n;i++){ const r=BC.deal(dr); cnt[r.res]++; for(const s of ['p','b','t']) got[s]+=BC.payout(s,r.res,100)/100; }
const f=s=>(got[s]/n*100).toFixed(1)+'%';
console.log(`プレイヤー ${f('p')} / バンカー ${f('b')} / タイ ${f('t')}（タイが出る ${(cnt.t/n*100).toFixed(1)}%）`);
A.ok(got.p/n>.98&&got.p/n<.995); A.ok(got.b/n>.98&&got.b/n<1); A.ok(got.t/n>.8);
console.log('ok');
