// 台選びの店内。どの台の前にも、入口と地図の行き先から歩いて行けて、近づくとその台が選ばれる
const F=require('../js/logic/floor.js'), assert=require('assert');
assert.strictEqual(F.UNITS.length,35); assert.strictEqual(new Set(F.UNITS.map(u=>u.key)).size,35);
// 台どうしが重ならず、間を通れるか
for(const a of F.UNITS) for(const b of F.UNITS) if(a!==b) assert(Math.abs(a.x-b.x)>=(a.w+b.w)/2+.1||Math.abs(a.z-b.z)>=(a.d+b.d)/2+2,a.key+b.key);
// 幅優先でつながりを確かめる（0.25刻み）
const S=.25, key=(x,z)=>Math.round(x/S)+','+Math.round(z/S), dist=new Map(), q=[[F.START.x,F.START.z,0]]; dist.set(key(F.START.x,F.START.z),0);
while(q.length){ const [x,z,d]=q.shift(); for(const [a,b] of [[S,0],[-S,0],[0,S],[0,-S],[S,S],[S,-S],[-S,S],[-S,-S]]){ const X=x+a,Z=z+b,k=key(X,Z); if(dist.has(k)||F.hit(X,Z)) continue; dist.set(k,d+Math.hypot(a,b)); q.push([X,Z,d+Math.hypot(a,b)]); } }
let far=0; for(const u of F.UNITS){ const f=F.front(u), d=dist.get(key(f.x,f.z)); assert(d!=null,u.key+'の前に行けない'); assert.strictEqual(F.near(f).key,u.key); far=Math.max(far,d); }
for(const [a,s] of Object.entries(F.SPOT)){ assert(!F.hit(s.x,s.z)&&dist.has(key(s.x,s.z)),a+'の行き先'); }
// 台や壁に押しつけても、めりこまない
let r=9; const rnd=()=>((r=(r*48271)%2147483647)/2147483647); const p={...F.START}; for(let i=0,a=0;i<60000;i++){ if(i%25===0) a=rnd()*7; F.step(p,Math.cos(a),Math.sin(a),1/30); assert(!F.hit(p.x,p.z)); }
console.log('入口からいちばん遠い台まで',(far/F.SPEED).toFixed(1)+'秒'); console.log('floor ok');
