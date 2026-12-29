/* 店内の配置と歩き方（画面なし）。ブラウザでは window.FLOOR、node では module.exports
   カメラはいつも奥（−z）を向く。長さの単位は、たい焼き約1匹ぶん。 */
(function(root){
const HALL={x0:-12,x1:12,z0:-22,z1:14,h:6.4}, R=.42, SPEED=6.5, REACH=1.6, STOOL=.24;
/* 配置（2026-12-29 森さん「もっとゲームセンター、カジノって感じがいいな」「整列しすぎてるとダメ」）
   実物のカジノの記事と写真では、長いまっすぐな列をやめ、柱を囲む丸い固まりや3〜4台のまとまりにして、間を曲がって歩かせていた。曲げるときは外側に向ける。
   → 台は柱のまわりに、外を向けて丸く置く。固まりの大きさと位置はそろえない。通り道は固まりをよけて曲がる。いちばん高い大観覧車は、奥の目印。
   手前がミニゲーム、間がスロットとプッシャー、奥がカジノの卓（森さん「配置は手前がミニゲームで奥にカジノね」）。
   固まりは [区画, 柱x, 柱z, [台, 向き（度。0が手前、+が右）, 柱からの距離]…] */
const PODS=[
  ['S',-6.8,5,['S31',-62,3.5],['S11',-20,3.5],['S42',22,3.6],['S41',64,3.6]],
  ['S',6.9,4.2,['S48',-81,3.15],['S02',-44,3.1],['S12',-11,3],['S24',22,3.05],['S01',56,3]],
  ['L',-.6,-2,['L07',-54,2.55],['L07',-18,2.55],['L07',18,2.55],['L07',54,2.55]],
  ['L',-7.9,-4.6,['L06',-52,1.82],['L05',0,1.82],['L04',52,1.82]],
  ['L',-4.4,-9.4,['L03',-58,1.75],['L02',0,1.75],['L01',58,1.75]],
  ['P',6.6,-7,['P02',-60,3.35],['P01',-18,3.5],['P03',24,3.5],['P04',65,3.45]],
  ['C',-6.2,-17,['C04',-74,3.1],['C05',-33,3.6],['C06',12,3.7],['C07',58,3.6]],
  ['C',5.9,-17.2,['C09',-56,3.1],['C21',0,3.2],['C08',50,2.9]]];
// 壁ぎわや奥に1台ずつ置くもの [区画, 台, x, z, 向き, 地図での名前]
const LONE=[['G','G01',-10.7,11.7,40,'ならべ'],['G','G02',10.5,11.3,-44,'ラン'],['J','J08',-10.5,2.2,62,'雲海レース'],['J','J10',10.4,.2,-58,'メダル中央駅'],['J','J01',-.4,-20.6,0,'大観覧車']];
// 通り道の床。入口からカジノの奥の大観覧車まで、固まりをよけて曲がる。もう1本は右まわり
const PATHS=[[[0,18],[.3,10.4],[-2.7,4.4],[-3.8,-.8],[-2.9,-6],[.9,-8],[-.6,-12.6],[-.3,-18]],[[.2,10],[2.4,4],[2.9,-.8],[2.3,-5.6],[.9,-8]]];
// 台の幅・奥行・高さ。形は js/v2/floorparts.js
const SIZE={L:[1.25,.9,2.45],S01:[1.25,.9,2.65],S02:[1.6,.8,2.4],S11:[1.75,1.2,1.5],S12:[1.44,1.1,1.75],S24:[1.42,1.05,2.45],S31:[1.76,.92,1.35],S41:[1.9,1.4,1.3],S42:[1.8,1.35,1.2],S48:[1.76,1.1,2.35],
  C04:[1.5,1.5,2.15],C05:[2.2,1.35,1.8],C06:[2.3,1.4,1.8],C07:[2.2,1.45,1.8],C08:[1.7,1.4,1.75],C09:[2.5,1.35,1.85],C21:[2.2,1.5,1.4],P:[1.98,1.5,2.4],G01:[1.26,1,2.42],G02:[1.36,1.6,2.3],J01:[2.4,1.3,4.2],J08:[2.4,1.3,2.3],J10:[2.4,1.3,2.9]};
const UNITS=[], POSTS=[]; let no=0;
function put(a,id,x,z,deg,pod){ const [w,d,h]=SIZE[id]||SIZE[a], r=deg*Math.PI/180, n=id==='L07'?++no:0; UNITS.push({key:n?id+'-'+n:id,id,no:n,a,x,z,r,s:Math.sin(r),c:Math.cos(r),w,d,h,pod}); }
PODS.forEach(([a,x,z,...l],i)=>{ POSTS.push({a,x,z,r:.42}); for(const [id,deg,q] of l) put(a,id,x+Math.sin(deg*Math.PI/180)*q,z+Math.cos(deg*Math.PI/180)*q,deg,i); });
LONE.forEach(([a,id,x,z,deg],i)=>put(a,id,x,z,deg,PODS.length+i));
// 台の向きでの位置（x=右、z=手前）と、その逆
const loc=(u,p)=>{ const dx=p.x-u.x, dz=p.z-u.z; return {x:dx*u.c-dz*u.s,z:dx*u.s+dz*u.c}; }, wld=(u,x,z)=>({x:u.x+x*u.c+z*u.s,z:u.z-x*u.s+z*u.c});
// いす：スロットは正面に1つ、カジノの卓は両わきに2つ
const seats=u=>u.a==='L'?[wld(u,0,u.d/2+.5)]:u.id==='C04'?[wld(u,-.72,.72),wld(u,.72,.72)]:/^C0[5679]/.test(u.id)?[wld(u,-.82,u.d/2+.24),wld(u,.82,u.d/2+.24)]:[];
const STOOLS=UNITS.flatMap(u=>seats(u).map(p=>({...p,u})));
const front=u=>wld(u,0,u.d/2+(u.a==='L'?1.28:.8));
const START={x:.2,z:11.2}, DOOR={x:.2,z:12.7};
// 地図で飛ぶ先（固まりの手前）
const SPOT=PODS.map(([a,x,z],i)=>{ const q=Math.max(...UNITS.filter(u=>u.pod===i).map(u=>u.z+u.d/2)); return {a,x,z:q+1.55}; }); LONE.forEach(([a,id,,,,name])=>{ const f=front(UNITS.find(u=>u.id===id)); SPOT.push({a,name,x:f.x,z:f.z}); });
// 半径 r の丸が、どこかに食いこんでいるか
function hit(x,z,r=R){ if(x<HALL.x0+r||x>HALL.x1-r||z<HALL.z0+r||z>HALL.z1-r) return true; for(const u of UNITS){ const q=loc(u,{x,z}), dx=Math.max(0,Math.abs(q.x)-u.w/2), dz=Math.max(0,Math.abs(q.z)-u.d/2); if(dx*dx+dz*dz<r*r) return true; } for(const c of [...STOOLS,...POSTS]){ const k=r+(c.r||STOOL); if((x-c.x)**2+(z-c.z)**2<k*k) return true; } return false; }
// 食いこんだぶんだけ外へ押し出す。斜めの台でも、なぞるようにすべって進む
function push(p){ for(let i=0;i<6;i++){ let m=false; for(const u of UNITS){ const q=loc(u,p), cx=Math.max(-u.w/2,Math.min(u.w/2,q.x)), cz=Math.max(-u.d/2,Math.min(u.d/2,q.z)); let dx=q.x-cx, dz=q.z-cz, d=Math.hypot(dx,dz); if(d>=R) continue; m=true; if(d<1e-6){ const e=[[u.w/2-q.x,1,0],[u.w/2+q.x,-1,0],[u.d/2-q.z,0,1],[u.d/2+q.z,0,-1]].sort((a,b)=>a[0]-b[0])[0]; const g=wld(u,q.x+e[1]*(e[0]+R+1e-4),q.z+e[2]*(e[0]+R+1e-4)); p.x=g.x; p.z=g.z; } else { const k=(R+1e-4)/d, g=wld(u,cx+dx*k,cz+dz*k); p.x=g.x; p.z=g.z; } }
    for(const c of [...STOOLS,...POSTS]){ const k=R+(c.r||STOOL), dx=p.x-c.x, dz=p.z-c.z, d=Math.hypot(dx,dz); if(d<k){ m=true; const f=d<1e-6?[0,1]:[dx/d,dz/d]; p.x=c.x+f[0]*(k+1e-4); p.z=c.z+f[1]*(k+1e-4); } }
    const x=Math.max(HALL.x0+R,Math.min(HALL.x1-R,p.x)), z=Math.max(HALL.z0+R,Math.min(HALL.z1-R,p.z)); if(x!==p.x||z!==p.z){ p.x=x; p.z=z; m=true; } if(!m) return true; } return false; }
function step(p,vx,vz,dt){ const n=Math.max(1,Math.ceil(Math.hypot(vx,vz)*SPEED*dt/.2)); for(let i=0;i<n;i++){ const q={x:p.x+vx*SPEED*dt/n,z:p.z+vz*SPEED*dt/n}; if(push(q)){ p.x=q.x; p.z=q.z; } } return p; }
// いま遊べる台：正面にいるいちばん近い台
function near(p){ let b=null,bd=REACH; for(const u of UNITS){ if(loc(u,p).z<u.d/2) continue; const f=front(u), d=Math.hypot(p.x-f.x,p.z-f.z); if(d<bd){ bd=d; b=u; } } return b; }
// 店長と店員の歩く道。0.5刻みの升目でいちばん近い道を探し、曲がり角だけ残す
const G=.5, free={}, ok=(i,j)=>free[i+','+j]??(free[i+','+j]=!hit(i*G,j*G,.36));
function clear(a,b){ const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.15); for(let i=0;i<=n;i++) if(hit(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,.3)) return false; return true; }
function route(from,to){ if(clear(from,to)) return [to]; const near2=p=>{ let b=null,bd=9; for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++){ const a=Math.round(p.x/G)+i,c=Math.round(p.z/G)+j, d=Math.hypot(a*G-p.x,c*G-p.z); if(d<bd&&ok(a,c)&&clear(p,{x:a*G,z:c*G})){ bd=d; b=[a,c]; } } return b; }, s=near2(from), e=near2(to); if(!s||!e) return [to];
  const dist=new Map([[s+'',0]]), prev=new Map(), q=[[0,s]]; while(q.length){ let m=0; for(let i=1;i<q.length;i++) if(q[i][0]<q[m][0]) m=i; const [,c]=q.splice(m,1)[0]; if(c[0]===e[0]&&c[1]===e[1]) break; const d0=dist.get(c+''); for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){ const n=[c[0]+a,c[1]+b]; if(!ok(n[0],n[1])||(a&&b&&!(ok(c[0]+a,c[1])&&ok(c[0],c[1]+b)))) continue; const d=d0+Math.hypot(a,b); if(d<(dist.get(n+'')??1e9)){ dist.set(n+'',d); prev.set(n+'',c); q.push([d+Math.hypot(n[0]-e[0],n[1]-e[1]),n]); } } }
  const all=[to]; for(let c=e;c;c=prev.get(c+'')) all.unshift({x:c[0]*G,z:c[1]*G}); const out=[]; let a=from,i=0; while(i<all.length){ let j=all.length-1; while(j>i&&!clear(a,all[j])) j--; out.push(all[j]); a=all[j]; i=j+1; } return out; }
const PATROL=[[.3,9.6],[-3.8,2.4],[3.1,1.4],[-3.6,-5.6],[1.2,-7.6],[-.6,-12.4],[-7.4,-11.2],[9.5,1.6],[.2,6]];
const api={PODS,PATHS,POSTS,STOOLS,HALL,UNITS,START,SPOT,DOOR,PATROL,R,SPEED,REACH,hit,step,near,front,loc,wld,route};
if(typeof module!=='undefined') module.exports=api; else root.FLOOR=api;
})(this);
