// 目押しスロット4台の設定。店員と店長の割合・来る回数・全体の戻り・店長の台だけ追ったときの戻り
const S=require('../js/logic/settei.js'), M=require('../js/logic/l07.js'), assert=require('assert');
const {N,STRIPS,mod}=M; let seed=11; const rnd=()=>((seed=(seed*48271)%2147483647)/2147483647);
const gauss=()=>{ let u=0; for(let i=0;i<12;i++) u+=rnd(); return u-6; }, gold=STRIPS.map(s=>s.indexOf('G'));
const spin=(set,sd)=>{ const f=M.draw(Math.floor(rnd()*10000),set), T=[null,null,null]; for(let i=0;i<3;i++){ const b=sd==null?Math.floor(rnd()*N):mod(Math.floor(gold[i]-.5+gauss()*sd+.5)); T[i]=M.stop(T,i,b,f); } return M.mult(T); };
// 段階ごとの戻り
const SK=[['適当',null],['おおまか',2],['狙う',1.3],['かなり上手',.7]];
const R=SK.map(([n,sd])=>[0,1,2].map(set=>{ let o=0; const K=3e5; for(let i=0;i<K;i++) o+=spin(set,sd); return o/K*100; }));
SK.forEach(([n],i)=>console.log('戻り',n,'低・中・高',R[i].map(x=>x.toFixed(1)).join(' / ')));
assert(R[2][0]>84&&R[2][0]<90&&R[2][1]>92&&R[2][1]<98&&R[2][2]>100&&R[2][2]<107);
// 台の選び方ごとの戻り。30回から60回ごとに選び直す人で、設定の割合を長く数える
function run(pick,every,K=4e5,sd0=5){ const s=S.fresh(sd0), cnt=[0,0,0], by={c:[0,0,0],b:[0,0,0]}, vis={c:0,b:0}; let seat=0;
  for(let i=0;i<K;i++){ if(i%every===0) seat=pick(s,seat); cnt[s.m[seat].s]++; const b=s.m[seat].by; if(b) by[b][s.m[seat].s]++; S.play(s,seat).forEach(d=>vis[d.k]++); }
  return {p:cnt.map(x=>x/K),vis,K}; }
const boss=s=>{ const c=[0,1,2,3].filter(i=>s.m[i].by==='b'); return c.length?c.sort((a,b)=>s.m[b].at-s.m[a].at)[0]:-1; };
const PICK={'でたらめに座る':()=>Math.floor(rnd()*4),'同じ台に座り続ける':(s,i)=>i,'店長の台だけ追う':(s,i)=>{ const b=boss(s); return b<0?i:b; },'店長の台を避ける':s=>{ const c=[0,1,2,3].filter(i=>s.m[i].by!=='b'); return c[Math.floor(rnd()*c.length)]; }};
for(const [n,f] of Object.entries(PICK)){ const a=[1,2,3,4,5,6].map(q=>run(f,40,1e5,q*97)), p=[0,1,2].map(i=>a.reduce((x,r)=>x+r.p[i],0)/a.length), back=SK.map((_,i)=>p.reduce((x,v,k)=>x+v*R[i][k],0));
  console.log(n,'低中高',p.map(v=>(v*100).toFixed(0)+'%').join('・'),'戻り 適当/おおまか/狙う/上手',back.map(x=>x.toFixed(1)).join(' / '));
  if(n==='店長の台だけ追う') assert(back[2]<100,'店長の台だけで必ず得になる'); if(n==='でたらめに座る') assert(back[2]>90&&back[2]<98); }
{ const r=run((s,i)=>Math.floor(rnd()*4),40,1e5); console.log('来る間隔 店員',(r.K/r.vis.c).toFixed(1),'回に1度、店長',(r.K/r.vis.b).toFixed(1),'回に1度'); assert(r.K/r.vis.b>r.K/r.vis.c*3); }
// 遊んでいる台は開けない。保存して読み直しても同じ結果
{ const a=S.fresh(77); let b=JSON.parse(JSON.stringify(a)); for(let i=0;i<3000;i++){ const seat=i%200<150?i%4===9?0:2:-1, o=S.play(a,seat); b=JSON.parse(JSON.stringify(b)); const o2=S.play(b,seat); assert.deepStrictEqual(o,o2); o.forEach(d=>assert(d.i!==seat)); } assert.deepStrictEqual(a,b); assert(S.ok(a)); }
console.log('settei ok');
