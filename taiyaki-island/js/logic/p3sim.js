/* 3Dプッシャーの物理。画面を使わないので Node でも動く（test/p3sim.test.js）。
   座標: x=左右、y=高さ、z=手前が＋。手前のふちが z=0、下の段の床の上が y=0。
   上の段・坂・下の段を押す面は1つの動く台で、前後に往復する。上の段の奥には動かない壁があり、台が引くと、上の段のメダルが壁で止められて手前のふちから坂へあふれる。
   坂には貝が3つあり、左から順番に1つずつ開く。開いている口の上を通ったメダルだけが中に入る（eaten）。閉じている貝は、ふたの上をすべって下の段へ行く。
   台が出るときは、押す面が下の段の山を手前へ押す。手前から落ちたものが paid、手前の両端の穴に落ちたものが lost。
   下の段のふちの先には見えない短い棚（LEDGE）があり、はみ出したメダルが少し踏みとどまる。1枚落ちると、となりのはみ出したメダル（z>RIPE）も続いて落ちる。 */
(function(root){
const DEF={
  R:.43, H:.15, W:5.2, OPEN:-3.15, GUT:.5,          // メダルの半径・厚み、盤の半幅、横の壁が切れる z、横の穴の幅
  YU:3.4, ZU:-10, ANG:.72, SL:3.7, BACK:-13.9,    // 上の段の高さ・ふちの z（往復の真ん中のとき）、坂の角度と長さ、動かない壁の z
  AMP:1, T:2,                                   // 台の振れ幅と1往復の秒数
  SX:[-3.13,0,3.13], SD:1.3, SRX:.98, SRZ:.74, RIM:.08, SH:.34, LIDA:.95, HOLD:2, MOVE:.3,   // 貝の x、ふちからの距離、口の半径（横・坂の向き）、貝のふちの幅（となりや壁との間はメダル1枚より広くする。せまいとつかえる）、閉じたふたの高さ、1つが開いている往復の数、開け閉めの秒数、開いたふたの角度
  G:42, CF:.45, BF:.15, UF:.05, SF:0, REST:.12, AD:.5, DT:1/60, IT:3, LAY:1,      // 重力、摩擦（メダル・下の段・上の段・坂）、はね返り、回転の減衰、1コマの秒数
  GX:5.2, GY:.95, GZ:.55, GL:1.75,              // 発射口（台の手前の右の角に1つ）: 首を振る支点の位置、筒の長さ
  GT:1, GDY:.55, GDZ:-13.3, GSX:.2, GSZ:.2, GTI:.9, RW:26, RD:.12, GAP:.12,   // 飛んでいる秒数（どこを狙っても同じ）、落とす所の高さ（上の段の床から）と z、1枚ごとのばらつき（左右・手前へ）と落ちるときの傾き（同じ所へまっすぐ積み上がらないように）、狙いへ動く速さ（毎秒、盤の x で）、山に当たったときに残す勢い、続けて撃つときの最短の間の秒数
  LEDGE:.42, RIPE:-.1, CH:1.3, CHT:4, SV:2.6, ST:20, SW:.7, PZ:1.4, SY:-1, HP:9,  // 棚の長さ、連鎖で落ちるはみ出しの量、連鎖が届く距離、伝わるまでのコマ数、奥のメダルを引く速さと届く深さ
  TRAY:-1.1, TRAYZ:1.5, KEEP:1.6, MAX:500,        // 受け皿の高さと手前の端、受け皿に残す秒数、盤に置ける上限
  PAYX:4.9, PAYY:2, PAYZ:-5.2, PAYV:7,            // 当たりのメダルを出す左右の口
};
function create(R,opt={}){
  const P={...DEF,...opt}, w=new R.World({x:0,y:-P.G,z:0}); w.timestep=P.DT; w.numSolverIterations=P.IT;
  const fix=w.createRigidBody(R.RigidBodyDesc.fixed()), rnd=()=>(P.rnd||Math.random)(), r0=()=>rnd()-.5, sin=Math.sin(P.ANG), cos=Math.cos(P.ANG);
  const box=(hx,hy,hz,x,y,z,fr,b=fix)=>w.createCollider(R.ColliderDesc.cuboid(hx,hy,hz).setTranslation(x,y,z).setFriction(fr).setRestitution(P.REST),b);
  const LOOSE=(1<<16)|0xfffd, IN=(1<<16)|0xfffb;          // 棚（組2）に当たらない、坂と貝（組4）に当たらない
  box(P.W,1.2,8,0,-1.2,-8,P.BF);                          // 下の段の床
  w.createCollider(R.ColliderDesc.cuboid(P.W,.05,P.LEDGE/2).setTranslation(0,-.05,P.LEDGE/2).setFriction(P.BF).setRestitution(0).setCollisionGroups((2<<16)|0xffff),fix);
  box(P.W+1,6,2,0,P.YU+5,P.BACK-2,.05);               // 上の段の奥の動かない壁。すき間から下へ押し込まれないように、上の段の床より下まである
  const L=(P.OPEN-P.BACK+1)/2; for(const s of [-1,1]) box(.5,9,L,s*(P.W+.5),9,P.OPEN-L,.05);
  box(P.W,.5,P.TRAYZ/2,0,P.TRAY-.5,P.TRAYZ/2,.5); box(P.W,1,.25,0,P.TRAY-.55,P.TRAYZ+.25,.2);
  for(const s of [-1,1]) box(.06,1,P.TRAYZ/2,s*(P.W+.02),P.TRAY-.3,P.TRAYZ/2,.05);
  for(const s of [-1,1]) box(.1,4,(P.TRAYZ-P.OPEN)/2,s*(P.W+P.GUT+.1),1.5,(P.TRAYZ+P.OPEN)/2,.05);
  box(P.W+P.GUT+.2,6,.1,0,3.5,P.TRAYZ+.65,.05);

  // 動く台。位置 0 が往復の真ん中
  const pb=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()), qa={x:Math.sin(P.ANG/2),y:0,z:0,w:Math.cos(P.ANG/2)};
  const sl=(x,d,h=0)=>({x,y:P.YU-sin*d+cos*h,z:P.ZU+cos*d+sin*h}), RZ=P.ZU+cos*P.SL, RY=P.YU-sin*P.SL;        // 坂の上の点、押す面の z と高さ
  box(P.W-.01,.5,4,0,P.YU-.5,P.ZU-4,P.UF,pb);
  { const c=sl(0,P.SL/2,-.3); w.createCollider(R.ColliderDesc.cuboid(P.W-.01,.3,P.SL/2).setTranslation(c.x,c.y,c.z).setRotation(qa).setFriction(P.SF).setRestitution(0).setCollisionGroups((4<<16)|0xffff),pb); }
  box(P.W-.01,RY/2+.2,1.5,0,RY/2-.2,RZ-1.5,.3,pb);
  const shells=P.SX.map(x=>{ const pts=[]; for(let i=0;i<=5;i++) for(let j=0;j<14;j++){ const u=i/5*Math.PI/2, v=j/14*Math.PI*2; pts.push(Math.cos(u)*Math.cos(v)*(P.SRX+P.RIM),Math.sin(u)*P.SH,Math.cos(u)*Math.sin(v)*(P.SRZ+P.RIM)); }
    const c=sl(x,P.SD,0), g=(4<<16)|0xffff, dome=w.createCollider(R.ColliderDesc.convexHull(new Float32Array(pts)).setTranslation(c.x,c.y,c.z).setRotation(qa).setFriction(0).setFrictionCombineRule(R.CoefficientCombineRule.Min).setRestitution(0).setCollisionGroups(g),pb);
    const an=P.ANG+P.LIDA, h=sl(x,P.SD+P.SRZ+P.RIM,0), hl=.8, lid=w.createCollider(R.ColliderDesc.cuboid(P.SRX,hl,.05).setTranslation(x,h.y+Math.cos(an)*hl,h.z+Math.sin(an)*hl).setRotation({x:Math.sin(an/2),y:0,z:0,w:Math.cos(an/2)}).setFriction(.1).setRestitution(0).setCollisionGroups(g),pb);
    return {x,dome,lid,on:null}; });

  const LOOP=P.T*P.HOLD*P.SX.length; let t=opt.t||0, lastOff=0;
  const off=tt=>-P.AMP*Math.cos(tt*2*Math.PI/P.T);
  /* 貝 k の開きぐあい 0〜1。順番に1つずつで、前の貝が閉じきってから次が開く */
  const open=(k,tt=t)=>{ const n=P.SX.length, u=((tt/(P.T*P.HOLD)-k)%n+n)%n*P.T*P.HOLD, e=P.T*P.HOLD; return u<P.MOVE?u/P.MOVE:u<e-P.MOVE?1:u<e?(e-u)/P.MOVE:0; };
  const setShells=()=>shells.forEach((s,k)=>{ const o=open(k)>=.5; if(o!==s.on){ s.on=o; s.dome.setEnabled(!o); s.lid.setEnabled(o); } });
  pb.setTranslation({x:0,y:0,z:off(t)},true); setShells();

  const coins=[]; let pay=0, payT=0, side=1;
  function add(x,y,z,q,v,av,kind=0){
    const d=R.RigidBodyDesc.dynamic().setTranslation(x,y,z).setAngularDamping(P.AD); if(q) d.setRotation(q); if(v) d.setLinvel(v.x,v.y,v.z); if(av) d.setAngvel(av);
    const b=w.createRigidBody(d); w.createCollider(R.ColliderDesc.cylinder(P.H/2,P.R).setDensity(1).setFriction(P.CF).setRestitution(P.REST),b);
    const c={b,kind,out:0,age:0,loose:0}; coins.push(c); return c; }
  const yaw=a=>({x:0,y:Math.sin(a/2),z:0,w:Math.cos(a/2)}), lim=()=>P.W-P.R-.1;
  /* 発射口。手前の右の角に1つあり、ダイヤルで選んだ x に落ちるように首を振る。メダルは筒の先から山なりに飛び、上の段の奥に落ちる。
     飛んでいる間は放物線の式で動かし、落ちる直前に剛体にする。そのため、空中でほかのメダルとぶつかって散ることも、貝に触れることもない */
  const gun={x:0,to:0,wait:[],air:[],cd:0};      // x はいまの向きで落ちる所。to へ向かって動く。wait は撃つ前、air は飛んでいるメダル
  /* 落とす所が x のときの、筒の向き（f は進む向き、yaw は左右、el は上向きの角度）、先の位置と初速 */
  function pose(x,z=P.GDZ){ const T=P.GT, k=P.GL-P.R; let f=[-.5,.7,-.5], p, v; for(let i=0;i<12;i++){ p=[P.GX+f[0]*k,P.GY+f[1]*k,P.GZ+f[2]*k]; v=[(x-p[0])/T,(P.YU+P.GDY-p[1])/T+P.G*T/2,(z-p[2])/T]; const l=Math.hypot(...v); f=v.map(n=>n/l); }
    const h=Math.hypot(f[0],f[2]); return {f,p,v,el:Math.atan2(f[1],h),yaw:Math.atan2(-f[0],-f[2]),n:[-f[2]/h,0,f[0]/h]}; }
  const flip=(o,a)=>{ const u=Math.sin(a/2), c=Math.cos(a/2), y=Math.sin(o.yaw/2), w=Math.cos(o.yaw/2), n=o.n; return {x:u*n[0]*w-u*n[2]*y,y:c*y,z:u*n[2]*w+u*n[0]*y,w:c*w}; };      // 横の軸で a だけ起こした向き。a=0 で水平
  /* 撃って t 秒後の位置・向き・速さ。前へ1回転半して、少し傾いて落ちる */
  function fly(o,t){ const s=(o.el+3*Math.PI-(o.ti||0))/P.GT, v=[o.v[0],o.v[1]-P.G*t,o.v[2]]; return {x:o.p[0]+v[0]*t,y:o.p[1]+(o.v[1]-P.G*t/2)*t,z:o.p[2]+v[2]*t,v,q:flip(o,o.el-s*t),w:o.n.map(n=>-n*s)}; }
  function aim(x){ const m=lim(); gun.to=Math.max(-m,Math.min(m,x)); }
  function drop(x){ aim(x); const m={x:gun.to,t:0}; gun.wait.push(m); return m; }
  function stepGun(){ const k=P.RW*P.DT; gun.x+=Math.max(-k,Math.min(k,gun.to-gun.x)); gun.cd-=P.DT;
    if(gun.wait.length&&gun.cd<=0&&Math.abs(gun.to-gun.x)<.3){ const m=gun.wait.shift(); m.x=gun.x; m.o=pose(m.x+r0()*2*P.GSX,P.GDZ+rnd()*P.GSZ); m.o.ti=r0()*2*P.GTI; gun.air.push(m); gun.cd=P.GAP; }
    for(const m of gun.air) m.t+=P.DT;
    while(gun.air.length&&gun.air[0].t>P.GT*.7&&fly(gun.air[0].o,gun.air[0].t).y<P.YU+2.4){ const m=gun.air.shift(), a=fly(m.o,m.t); m.c=add(a.x,a.y,a.z,a.q,{x:a.v[0],y:a.v[1],z:a.v[2]},{x:a.w[0],y:0,z:a.w[2]}); m.c.fly=a.v[1]; } }
  /* 当たりの n 枚を、左右の口から下の段の奥へ交互に出す */
  function payout(n){ pay+=n; }
  function free(c,n,vz){ c.loose=1; c.n=n; c.b.collider(0).setCollisionGroups(LOOSE); const v=c.b.linvel(); c.b.setLinvel({x:v.x,y:v.y,z:Math.max(v.z,vz)},true); }

  function step(){
    const ev={paid:[],lost:[],eaten:[],hits:0,chain:0,pay:0};
    for(const c of coins){ if(c.out) continue; const q=c.b.rotation(), ny=1-2*(q.x*q.x+q.z*q.z); if(Math.abs(ny)>.75) continue; const p=c.b.translation(); if(p.y>P.YU+1.2) continue;      // 立ったまま挟まったメダルを寝かせる
      const nx=2*(q.x*q.y-q.w*q.z), nz=2*(q.y*q.z+q.w*q.x), k=P.LAY*(ny<0?-1:1)*P.DT*P.G/28, l=Math.hypot(nx,nz)||1; c.b.applyTorqueImpulse({x:-nz/l*k,y:0,z:nx/l*k},true); }
    t+=P.DT; setShells(); const o=off(t); pb.setNextKinematicTranslation({x:0,y:0,z:o});
    if(pay>0&&(payT-=P.DT)<=0&&coins.length<P.MAX+60){ payT=.028; pay--; side=-side; ev.pay++; add(side*P.PAYX,P.PAYY+r0()*.2,P.PAYZ+r0()*.9,yaw(rnd()*6.28),{x:-side*P.PAYV*(.4+rnd()*1.2),y:3+rnd()*3,z:r0()*2},{x:r0()*4,y:0,z:r0()*4}); }
    stepGun(); w.step();
    for(const c of coins) c.p=c.b.translation();
    for(const c of coins) if(c.fly){ const v=c.b.linvel(); if(v.y>c.fly+.5&&c.p.y<P.YU+1.8){ c.fly=0; c.b.setLinvel({x:v.x*P.RD,y:v.y*P.RD,z:v.z*P.RD},true); const a=c.b.angvel(); c.b.setAngvel({x:a.x*P.RD,y:a.y*P.RD,z:a.z*P.RD},true); } else if(c.p.y<P.YU+.8&&v.y<-8) c.b.setLinvel({x:v.x,y:c.fly=-8,z:v.z},true); else c.fly=v.y; }      // 山に当たったら勢いを落とす（狙った列から転がって離れないように）
    // 開いている貝の口の上を通ったメダルは、中へ落ちる
    for(const c of coins){ if(c.out) continue; const p=c.p, dy=P.YU-p.y, dz=p.z-o-P.ZU; if(dz<.3||dz>2.6||dy<-.4) continue; const d=dy*sin+dz*cos, h=dz*sin-dy*cos; if(h>.45||h<-.3) continue;
      const v0=c.b.linvel(), slow=Math.hypot(v0.x,v0.y,v0.z-(o-lastOff)/P.DT)<1.2;
      for(let k=0;k<shells.length;k++){ if(!shells[k].on) continue; const dx=p.x-shells[k].x, e=(dx/P.SRX)**2+((d-P.SD)/P.SRZ)**2; if(e>=.8&&slow&&e>=1.5&&e<2.6) c.b.setLinvel({x:v0.x+Math.sign(dx)*1.5,y:v0.y,z:v0.z},true);     // 口のふちで止まったメダルは、口に近ければ中へ、遠ければ横へよける
        if(e<.8||slow&&e<1.5){ c.out=3; c.k=k; c.b.collider(0).setCollisionGroups(IN); c.b.collider(0).setSensor(true); const v=c.b.linvel(); c.b.setLinvel({x:v.x*.3,y:Math.min(v.y,-3),z:v.z*.2},true); ev.eaten.push(c); break; } } }
    lastOff=o;
    for(const c of coins){ if(c.out||c.p.z<-3) continue; const p=c.p;
      if(!c.loose){ if(p.z>P.LEDGE||p.z>0&&p.y<-.05) free(c,1,.6); continue; }
      if(++c.loose!==P.CHT+1) continue;
      const up=[]; for(const d of coins){ if(d.out||d.loose||d===c||d.p.z<-3) continue; const a=d.p, l=Math.hypot(a.x-p.x,(a.z-Math.min(p.z,.4))*.8);
        if(a.z>P.RIPE&&l<=P.CH){ free(d,c.n+1,1.1); ev.chain=Math.max(ev.chain,c.n+1); } else if(!d.slide&&a.y>P.SY&&a.z>-P.PZ&&Math.abs(a.x-p.x)<P.SW) up.push(d); }
      if(up.length>=P.HP||c.big) for(const d of up){ d.slide=P.ST; d.n=c.n; d.big=1; d.b.collider(0).setFriction(0); } }
    for(const c of coins) if(c.slide){ if(--c.slide===0){ c.big=0; if(!c.out) c.b.collider(0).setFriction(P.CF); } else if(!c.loose&&!c.out){ const v=c.b.linvel(); if(v.z<P.SV) c.b.setLinvel({x:v.x,y:v.y,z:Math.min(P.SV,v.z+.5)},true); } }
    for(let i=coins.length-1;i>=0;i--){ const c=coins[i], p=c.p, v=c.b.linvel();
      if(c.vy<-5&&v.y>-2) ev.hits=Math.max(ev.hits,Math.min(1,-c.vy/16)); c.vy=v.y;
      if(!c.out&&p.z>P.OPEN&&Math.abs(p.x)>P.W+.02&&p.y<.4){ c.out=2; c.b.collider(0).setSensor(true); ev.lost.push(c); }
      if(!c.out&&p.y<(p.z>.3?-.25:-.6)){ c.out=p.z>0&&Math.abs(p.x)<P.W+.05?1:2; (c.out===1?ev.paid:ev.lost).push(c); }
      if(c.out) c.age++; if(c.out&&c.age===Math.round(P.KEEP*60)-16) c.b.collider(0).setSensor(true);
      if(p.y<-8||c.out===3&&c.age>24||c.out&&c.age>P.KEEP*60) remove(i); }
    return ev;
  }
  function remove(i){ w.removeRigidBody(coins[i].b); coins.splice(i,1); }
  const live=()=>coins.filter(c=>!c.out);
  /* 盤の上のものと台の位置を文字にする／戻す。落ちたあとのもの（もう払った分）は入れない */
  function pack(){ const a=live(), g=gun.wait.concat(gun.air).map(m=>m.x);      // 撃つ前と飛んでいる分は、落ちる場所の上に置いて残す
    g.forEach((x,i)=>a.push({kind:0,b:{translation:()=>({x,y:P.YU+1.6+i*.2,z:P.BACK+1}),rotation:()=>yaw(0)}})); const v=new Int16Array(2+a.length*8); v[0]=Math.round(t%LOOP/LOOP*30000); v[1]=a.length;
    a.forEach((c,i)=>{ const p=c.b.translation(), q=c.b.rotation(); [p.x*2000,p.y*2000,p.z*2000,q.x*32000,q.y*32000,q.z*32000,q.w*32000,c.kind].forEach((n,k)=>v[2+i*8+k]=Math.round(n)); });
    const u=new Uint8Array(v.buffer); let s=''; for(const x of u) s+=String.fromCharCode(x); return btoa(s); }
  function unpack(str){
    try{ const s=atob(str), u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i); const v=new Int16Array(u.buffer), n=v[1]; if(!(n>=0&&n<=P.MAX+200)||v.length!==2+n*8) return false;
      while(coins.length) remove(coins.length-1); gun.wait=[]; gun.air=[]; t=v[0]/30000*LOOP; pb.setTranslation({x:0,y:0,z:off(t)},true); setShells();
      for(let i=0;i<n;i++){ const g=k=>v[2+i*8+k]; add(g(0)/2000,g(1)/2000,g(2)/2000,{x:g(3)/32000,y:g(4)/32000,z:g(5)/32000,w:g(6)/32000}); }
      return true; }catch(e){ return false; } }
  function speed(k){ P.DT=w.timestep=k/60; }
  return {P,w,coins,speed,add,drop,payout,step,pack,unpack,yaw,lim,open,gun,pose,fly,aim,sl,off:()=>off(t),RZ,RY,LOOP,get t(){ return t; }, get pay(){ return pay; }, set pay(n){ pay=n; }, get push(){ return Math.max(0,Math.sin(t*2*Math.PI/P.T)); }, count:()=>coins.reduce((n,c)=>n+(c.out?0:1),0)+gun.wait.length+gun.air.length, free(){ w.free(); }};
}
const api={create,DEF};
if(typeof module!=='undefined') module.exports=api; else root.P3Sim=api;
})(this);
