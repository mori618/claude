/* 店内の配置と歩き方（画面なし）。ブラウザでは window.FLOOR、node では module.exports
   カメラはいつも奥（−z）を向くので、台はどれも手前（+z）を向けて並べる。実物のカジノの写真でも、同じ向きの列が通路をはさんで並んでいた。
   長さの単位は、たい焼き約1匹ぶん。 */
(function(root){
const HALL={x0:-13,x1:13,z0:-19,z1:17,h:7.5}, R=.42, SPEED=6.5, REACH=1.55;
// 区画ごとの列。x は列のまん中、dx は台と台の間
const ROWS=[
  {a:'L',ids:['L07','L07','L07','L07'],x:-6.3,z:4.5,dx:1.85},
  {a:'L',ids:['L01','L02','L03','L04','L05','L06'],x:-7.45,z:-1.5,dx:1.68},
  {a:'C',ids:['C04','C05','C06','C07'],x:6.9,z:4.5,dx:2.35},
  {a:'C',ids:['C08','C09','C21'],x:6,z:-1.5,dx:2.45},
  {a:'S',ids:['S01','S02','S11','S12','S24'],x:-7.1,z:-7.5,dx:1.85},
  {a:'S',ids:['S31','S41','S42','S48'],x:-6.3,z:-13.5,dx:2},
  {a:'P',ids:['P01','P02','P03','P04'],x:6.9,z:-7.5,dx:2.3},
  {a:'G',ids:['G01','G02'],x:4.9,z:-13.5,dx:2.3},
  {a:'J',ids:['J01','J08','J10'],x:0,z:-17.6,dx:2.7}];
const SIZE={L:[1.25,.8,2.15],S:[1.25,.8,1.75],P:[1.75,1.2,2.15],C:[1.75,1.15,2.1],J:[2.1,.9,3.2],G:[1.3,.8,2.15]}; // 幅・奥行・高さ
const UNITS=[]; for(const r of ROWS){ let no=0; r.ids.forEach((id,i)=>{ const [w,d,h]=SIZE[r.a]; UNITS.push({key:id==='L07'?id+'-'+(++no):id,id,no,a:r.a,x:r.x+(i-(r.ids.length-1)/2)*r.dx,z:r.z,w,d,h}); }); }
const START={x:0,z:14.5};
// 地図で飛ぶ先（区画の最初の列の前）
const SPOT={}; for(const r of ROWS) if(!SPOT[r.a]) SPOT[r.a]={x:r.a==='J'?0:r.x-Math.sign(r.x)*1.2,z:r.z+2.6};
const hit=(x,z)=>x<HALL.x0+R||x>HALL.x1-R||z<HALL.z0+R||z>HALL.z1-R||UNITS.some(u=>Math.abs(x-u.x)<u.w/2+R&&Math.abs(z-u.z)<u.d/2+R);
// 1歩。台や壁に当たったら、当たらない向きだけ進む
function step(p,vx,vz,dt){ const n=Math.max(1,Math.ceil(Math.hypot(vx,vz)*SPEED*dt/.25)); for(let i=0;i<n;i++){ const x=p.x+vx*SPEED*dt/n, z=p.z+vz*SPEED*dt/n; if(!hit(x,p.z)) p.x=x; if(!hit(p.x,z)) p.z=z; } return p; }
const front=u=>({x:u.x,z:u.z+u.d/2+.75});
// いま遊べる台：正面にいるいちばん近い台
function near(p){ let b=null,bd=REACH; for(const u of UNITS){ if(p.z<u.z+u.d/2) continue; const f=front(u), d=Math.hypot(p.x-f.x,(p.z-f.z)*.8); if(d<bd){ bd=d; b=u; } } return b; }
const api={HALL,ROWS,UNITS,START,SPOT,R,SPEED,REACH,hit,step,near,front};
if(typeof module!=='undefined') module.exports=api; else root.FLOOR=api;
})(this);
