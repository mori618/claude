// L07 目押しスロット。止まり方のきまりと、適当に押す人・狙う人の戻り
const M=require('../js/logic/l07.js'), assert=require('assert');
const {N,STRIPS,mod}=M, KEYS='TKCMHG';
let seed=7; const rnd=()=>((seed=(seed*48271)%2147483647)/2147483647);
const gauss=()=>{ let u=0; for(let i=0;i<12;i++) u+=rnd(); return u-6; };
STRIPS.forEach(s=>{ assert.strictEqual(s.length,N); assert.deepStrictEqual([...KEYS].map(k=>s.filter(x=>x===k).length),[5,5,5,3,2,1]); });
// どの順番でどこを押しても：決まった絵のほかはそろわない。T・K・C はかならずそろう。すべりは4コマまで
const ORD=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
for(const f of [null,...KEYS]) for(const o of ORD) for(let a=0;a<N;a++) for(let b=0;b<N;b++) for(let c=0;c<N;c++){
  const P=[a,b,c], T=[null,null,null]; for(const i of o){ T[i]=M.stop(T,i,P[i],f); assert(mod(P[i]-T[i])<=M.SLIP); }
  const w=M.lines(T); assert(w.every(x=>x.k===f)); if('TKC'.includes(f||'-')) assert(w.length>0); }
// 長く回したときの戻り。sd は押すタイミングのずれ（コマ。1コマ＝約59ミリ秒）
// 狙う人は、グラサンが窓のまん中あたりに来たところで押す（上の段に入ってから1コマ半ほど）
const gold=STRIPS.map(s=>s.indexOf('G'));
function run(n,sd){ let out=0,hit=0; const by={}; for(let g=0;g<n;g++){ const f=M.draw(Math.floor(rnd()*10000)), T=[null,null,null];
  for(let i=0;i<3;i++){ const base=sd==null?Math.floor(rnd()*N):mod(Math.floor(gold[i]-.5+gauss()*sd+.5)); T[i]=M.stop(T,i,base,f); }
  const m=M.mult(T); if(m){ hit++; by[f]=(by[f]||0)+1; } out+=m; } return {rate:out/n*100,hit:hit/n*100,by}; }
for(const [name,sd,lo,hi] of [['適当に押す',null,76,84],['おおまかに狙う（ずれ約120ミリ秒）',2,84,96],['狙う（ずれ約75ミリ秒）',1.3,92,100],['かなり上手（ずれ約40ミリ秒）',.7,96,105]]){
  const r=run(5e5,sd); console.log(name,'戻り',r.rate.toFixed(1)+'%','当たり',r.hit.toFixed(1)+'%',Object.entries(r.by).map(([k,v])=>M.NAME[k]+' 1/'+(5e5/v).toFixed(0)).join(' '));
  assert(r.rate>lo&&r.rate<hi,name+r.rate); }
console.log('l07 ok');
