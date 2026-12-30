// 台選びの店内。どの台の前にも歩いて行けて、近づくとその台が選ばれ、たい焼きが背の高い台に隠れない
const F=require('../js/logic/floor.js'), assert=require('assert');
assert.strictEqual(F.UNITS.length,35); assert.strictEqual(new Set(F.UNITS.map(u=>u.key)).size,35);
const bad=[], ck=(c,t)=>{ if(!c) bad.push(t); };
// 台どうしが重ならない（斜めの箱どうし）
const cor=u=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>F.wld(u,a*u.w/2,b*u.d/2)), sep=(a,b)=>{ let g=-9; for(const u of [a,b]) for(const [x,z] of [[u.c,-u.s],[u.s,u.c]]){ const r=c=>{ const v=c.map(p=>p.x*x+p.z*z); return [Math.min(...v),Math.max(...v)]; }, A=r(cor(a)),B=r(cor(b)); g=Math.max(g,A[0]-B[1],B[0]-A[1]); } return g; };
F.UNITS.forEach((a,i)=>F.UNITS.slice(i+1).forEach(b=>ck(sep(a,b)>=.05,'重なる '+a.key+' '+b.key+' '+sep(a,b).toFixed(2))));
for(const u of F.UNITS){ ck(cor(u).every(p=>p.x>F.HALL.x0&&p.x<F.HALL.x1&&p.z>F.HALL.z0&&p.z<F.HALL.z1),u.key+' が壁に入る'); for(const c of F.STOOLS) if(c.u!==u){ const q=F.loc(u,c), d=Math.hypot(Math.max(0,Math.abs(q.x)-u.w/2),Math.max(0,Math.abs(q.z)-u.d/2)); ck(d>.24,'いすが重なる '+c.u.key+' '+u.key); } }
// 入口からの道のり（0.25刻み、まっすぐと斜め）
const S=.25, key=(x,z)=>x+','+z, D=new Map(), s0=[Math.round(F.START.x/S),Math.round(F.START.z/S)], q=[[...s0,0]]; D.set(key(...s0),0);
while(q.length){ let m=0; for(let i=1;i<q.length;i++) if(q[i][2]<q[m][2]) m=i; const [x,z,d]=q.splice(m,1)[0]; if(d>D.get(key(x,z))) continue; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){ const k=key(x+a,z+b),e=d+Math.hypot(a,b)*S; if(F.hit((x+a)*S,(z+b)*S)||e>=(D.get(k)??1e9)) continue; D.set(k,e); q.push([x+a,z+b,e]); } }
const at=p=>Math.min(...[-1,0,1].flatMap(i=>[-1,0,1].map(j=>D.get(key(Math.round(p.x/S)+i,Math.round(p.z/S)+j))??1e9)));
const sec=F.UNITS.map(u=>{ const f=F.front(u); ck(!F.hit(f.x,f.z)&&at(f)<1e9,u.key+' の前に行けない'); ck(F.near(f)===u,u.key+' の前で '+F.near(f)?.key); return [u.key,at(f)/F.SPEED]; }).sort((a,b)=>b[1]-a[1]);
F.SPOT.forEach((s,i)=>ck(!F.hit(s.x,s.z)&&at(s)<1e9,'地図の行き先 '+i+s.a));
// となりの台と取り違えない：正面から左右に台の幅の3割ずれても、その台のまま
for(const u of F.UNITS) for(const s of [-1,1]){ const f=F.front(u), l=F.loc(u,f), p=F.wld(u,s*u.w*.3,l.z); ck(F.near(p)===u,u.key+' の横で '+F.near(p)?.key); }
// カメラ（x*.95, 5.3, z+9）から、たい焼きの足・まん中・頭が見えるか。卓と平たい台は、上の細い名札を除いた高さで見る
const LOW={C:1.15,S41:.95,S42:.8,S11:1.45,C21:1.1}, H=u=>LOW[u.id]||LOW[u.a]||u.h;
const seen=p=>[.2,.6,1].filter(y=>{ const c=[p.x*.95,5.3,p.z+9]; for(let i=1;i<50;i++){ const t=i/60, x=p.x+(c[0]-p.x)*t, Y=y+(c[1]-y)*t, z=p.z+(c[2]-p.z)*t; if(F.UNITS.some(u=>{ if(Y>=H(u)) return false; const l=F.loc(u,{x,z}); return Math.abs(l.x)<u.w/2&&Math.abs(l.z)<u.d/2; })) return false; } return true; }).length;
for(const u of F.UNITS) ck(seen(F.front(u))>=2,u.key+' の前で、たい焼きが隠れる '+seen(F.front(u)));
let n=0,hid=0; for(const k of D.keys()){ const [a,b]=k.split(',').map(v=>v*S); n++; if(!seen({x:a,z:b})) hid++; }
// 台や壁に押しつけても、めりこまない
let r=9; const rnd=()=>((r=(r*48271)%2147483647)/2147483647); const p={...F.START}; for(let i=0,a=0;i<60000;i++){ if(i%25===0) a=rnd()*7; F.step(p,Math.cos(a),Math.sin(a),1/30); if(F.hit(p.x,p.z,F.R-.02)){ ck(false,`めりこむ ${p.x.toFixed(2)},${p.z.toFixed(2)}`); break; } }
// 店長と店員の道：見回りの場所どうし、入口、ストップスロットの前を行き来しても台にぶつからない
{ const L=F.UNITS.filter(u=>u.id==='L07').map(u=>F.wld(u,.62,u.d/2+.75)), P=F.PATROL.map(([x,z])=>({x,z})), A=[...L,...P,F.DOOR]; A.forEach((a,i)=>ck(!F.hit(a.x,a.z,.3),'店の人の場所 '+i)); for(const a of A) for(const b of A){ let q=a; for(const t of F.route(a,b)){ for(let i=0;i<=40;i++) if(F.hit(q.x+(t.x-q.x)*i/40,q.z+(t.z-q.z)*i/40,.25)){ ck(false,'店の人の道 '+JSON.stringify([a,b])); break; } q=t; } } }
console.log('入口から（秒）',sec.map(([k,s])=>k+' '+s.toFixed(1)).join(' / ')); console.log('歩ける所のうち、たい焼きが全部隠れる所',(hid/n*100).toFixed(1)+'%');
if(bad.length){ console.log([...new Set(bad)].join('\n')); process.exit(1); } console.log('floor ok');
