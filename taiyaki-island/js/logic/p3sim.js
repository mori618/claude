/* 3Dプッシャーの物理。画面を使わないので Node でも動く（test/p3sim.test.js）。
   座標: x=左右、y=高さ、z=手前が＋。手前のふちが z=0、床の上が y=0、メダルの直径が1。
   奥の台（前後に動く）が、床に積もったメダルを手前へ押す。奥の壁で止まったメダルは台の前へ落ちる。
   手前のふちから落ちたメダルが paid、横の壁が切れた所から落ちたメダルが lost。 */
(function(root){
const DEF={
  R:.5, H:.2, W:4.3,                              // メダルの半径・厚み、盤の半幅
  OPEN:-1.2,                                      // 横の壁が切れる z（ここから手前は、横にも落ちる）
  PH:.62, WALL:-6.6, MID:-4.25, AMP:.95, T:3.4,    // 奥の台: 高さ、奥の壁の z、前面の z の中心と振れ幅、1往復の秒数
  G:28, CF:.32, BF:.5, PF:.55, REST:.05,         // 重力、摩擦（メダル・床・奥の台の上）、はね返り
  AD:.6, DT:1/60, IT:4, DROPY:2.1, DROPZ:-5.35,    // 回転の減衰、1コマの秒数、投入口の高さと z
  LAY:1,                                          // 立ったまま挟まったメダルを寝かせる強さ
  TRAY:-1.5, TRAYZ:1.75,                           // 受け皿の高さと手前の端
};
function create(R,opt={}){
  const P={...DEF,...opt}, w=new R.World({x:0,y:-P.G,z:0});
  w.timestep=P.DT; w.numSolverIterations=P.IT;
  const fix=w.createRigidBody(R.RigidBodyDesc.fixed());
  const box=(hx,hy,hz,x,y,z,fr,b=fix)=>w.createCollider(R.ColliderDesc.cuboid(hx,hy,hz).setTranslation(x,y,z).setFriction(fr).setRestitution(P.REST),b);
  box(P.W,1.2,6,0,-1.2,-6,P.BF);                                   // 床
  box(P.W+1,5,.5,0,5,P.WALL-.5,.1);                                // 奥の壁
  const L=(P.OPEN-P.WALL+1)/2;
  for(const s of [-1,1]) box(.5,5,L,s*(P.W+.5),5,P.OPEN-L,.1);     // 横の壁
  // 受け皿（手前に落ちたメダルが見える所にたまる）
  box(P.W,.5,P.TRAYZ/2,0,P.TRAY-.5,P.TRAYZ/2,.6);
  box(P.W,1,.25,0,P.TRAY-.35,P.TRAYZ+.25,.3);
  for(const s of [-1,1]) box(.25,1.2,P.TRAYZ/2,s*(P.W+.25),P.TRAY-.2,P.TRAYZ/2,.3);
  const PL=6, pb=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  box(P.W-.01,P.PH/2,PL/2,0,P.PH/2,-PL/2,P.PF,pb);
  let t=opt.t||0; const front=tt=>P.MID-P.AMP*Math.cos(tt*2*Math.PI/P.T);
  pb.setTranslation({x:0,y:0,z:front(t)},true);
  const coins=[];
  function add(x,y,z,q,v,av){
    const d=R.RigidBodyDesc.dynamic().setTranslation(x,y,z).setAngularDamping(P.AD).setCcdEnabled(false);
    if(q) d.setRotation(q); if(v) d.setLinvel(v.x,v.y,v.z); if(av) d.setAngvel(av);
    const b=w.createRigidBody(d);
    w.createCollider(R.ColliderDesc.cylinder(P.H/2,P.R).setDensity(1).setFriction(P.CF).setRestitution(P.REST),b);
    const c={b,out:0,age:0,new:true}; coins.push(c); return c;
  }
  const yaw=a=>({x:0,y:Math.sin(a/2),z:0,w:Math.cos(a/2)});
  /* 投入口から1枚。x は投入口の位置。落ち方は毎回少し違う */
  function drop(x,rnd=Math.random){ const m=P.W-P.R-.12; x=Math.max(-m,Math.min(m,x)); const r=()=>rnd()-.5;
    return add(x+r()*.1,P.DROPY,P.DROPZ+r()*.1,yaw(rnd()*6.28),{x:r()*2.4,y:-1,z:.4+rnd()*1.8},{x:1+r()*5,y:0,z:r()*5}); }
  /* 1コマ進める。paid / lost は、この1コマでふちより下に落ちたメダル */
  function step(){
    const ev={paid:[],lost:[]};
    // 立ったまま挟まったメダルを、ゆっくり寝かせる
    if(P.LAY) for(const c of coins){ if(c.out) continue; const q=c.b.rotation(), ny=1-2*(q.x*q.x+q.z*q.z); if(Math.abs(ny)>.8) continue; const p=c.b.translation(); if(p.y>1.9) continue;
      const nx=2*(q.x*q.y-q.w*q.z), nz=2*(q.y*q.z+q.w*q.x), k=P.LAY*(ny<0?-1:1)*P.DT, l=Math.hypot(nx,nz)||1; c.b.applyTorqueImpulse({x:-nz/l*k,y:0,z:nx/l*k},true); }
    t+=P.DT; pb.setNextKinematicTranslation({x:0,y:0,z:front(t)}); w.step();
    for(let i=coins.length-1;i>=0;i--){ const c=coins[i], p=c.b.translation();
      if(!c.out&&p.y<-.45){ c.out=p.z>0&&Math.abs(p.x)<P.W+.2?1:2; (c.out===1?ev.paid:ev.lost).push(c); }
      if(c.out) c.age++;
      if(p.y<-7||(c.out&&c.age>P.KEEP*60)) remove(i); }
    return ev;
  }
  function remove(i){ w.removeRigidBody(coins[i].b); coins.splice(i,1); }
  /* 盤の上のメダルと台の位置を文字にする／戻す。落ちたあとのメダル（もう払った分）は入れない */
  function pack(){
    const a=coins.filter(c=>!c.out), v=new Int16Array(2+a.length*7);
    v[0]=Math.round(((t%P.T)/P.T)*30000); v[1]=a.length;
    a.forEach((c,i)=>{ const p=c.b.translation(), q=c.b.rotation(); [p.x*3000,p.y*3000,p.z*3000,q.x*32000,q.y*32000,q.z*32000,q.w*32000].forEach((n,k)=>v[2+i*7+k]=Math.round(n)); });
    const u=new Uint8Array(v.buffer); let s=''; for(const x of u) s+=String.fromCharCode(x); return btoa(s);
  }
  function unpack(str){
    try{ const s=atob(str), u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i);
      const v=new Int16Array(u.buffer), n=v[1]; if(n<0||n>P.MAX||v.length!==2+n*7) return false;
      while(coins.length) remove(coins.length-1);
      t=v[0]/30000*P.T; pb.setTranslation({x:0,y:0,z:front(t)},true);
      for(let i=0;i<n;i++){ const g=k=>v[2+i*7+k]; add(g(0)/3000,g(1)/3000,g(2)/3000,{x:g(3)/32000,y:g(4)/32000,z:g(5)/32000,w:g(6)/32000}); }
      return true; }catch(e){ return false; }
  }
  return {P,w,coins,add,drop,step,pack,unpack,yaw,front:()=>front(t),get t(){ return t; },free(){ w.free(); }};
}
DEF.KEEP=1.6; DEF.MAX=260;   // 受け皿に残す秒数、盤に置ける上限
const api={create,DEF};
if(typeof module!=='undefined') module.exports=api; else root.P3Sim=api;
})(this);
