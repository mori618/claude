/* 3Dプッシャーの物理。画面を使わないので Node でも動く（test/p3sim.test.js）。
   座標: x=左右、y=高さ、z=手前が＋。手前のふちが z=0、床の上が y=0。
   奥の台（前後に動く）が、床に積もったメダルを手前へ押す。奥の壁で止まったメダルは台の前へ落ちる。
   手前のふちから落ちたものが paid、横の壁が切れた所から落ちたものが lost。
   奥の壁の前を左右に動く貝の口に、上から落ちてきたメダルが入ると eaten（盤には出ない）。
   kind: 0=メダル、1=真珠。塔はメダルを積んだもので、床の下からせり上がる。 */
(function(root){
const DEF={
  R:.43, H:.15, W:3.8, PR:.56,                    // メダルの半径・厚み、盤の半幅、真珠の半径
  OPEN:-1.033,                                      // 横の壁が切れる z（ここから手前は、横にも落ちる）
  LIP:.18,                                       // 手前のふちの低い段。ここで山が厚くなってから、まとめて崩れる
  PH:.6, WALL:-5.4, MID:-3.5, AMP:.8, T:2.5, EXT:.8, EVERY:4,    // 奥の台: 高さ、奥の壁の z、前面の z の中心と振れ幅、1往復の秒数、EVERY 回に1回だけ余分に押し出す長さ
  G:42, CF:.17, BF:.4, PF:.42, REST:.12,          // 重力、摩擦（メダル・床・奥の台の上）、はね返り
  AD:.5, DT:1/60, IT:4, LAY:.6,                   // 回転の減衰、1コマの秒数、立ったまま挟まったメダルを寝かせる強さ
  DROPY:2.2, DROPZ:-4.65, DROPV:-7,               // 投入口の高さと z、落とす速さ
  CLAMY:1.1, CLAMW:.52, MIDW:.24, CLAMA:2.5, CLAMT:5.6,    // 貝の口の高さ、口の半幅、真ん中の半幅、左右の振れ幅、1往復の秒数
  TRAY:-1.1, TRAYZ:1.25, KEEP:1.3, MAX:260,       // 受け皿の高さと手前の端、受け皿に残す秒数、盤に置ける上限
  RISE:.8, HOLD:.55, TIP:2.3,                    // 塔: せり上がる秒数、立っている秒数、手前へ倒れる速さ（ラジアン毎秒）
  GUT:.5, PACC:1.6, PUSHW:2.6, PUSHY:2.2, PUSHZ:3.4, STEP:.021, STEPM:.1, PV:.4,                                 // 横のみぞの幅、真珠が手前へ転がる強さ、倒れた塔が真珠を押す幅と強さ、投入1枚で真珠が進む距離とその速さ
};
function create(R,opt={}){
  const P={...DEF,...opt}, w=new R.World({x:0,y:-P.G,z:0});
  w.timestep=P.DT; w.numSolverIterations=P.IT;
  const fix=w.createRigidBody(R.RigidBodyDesc.fixed()), rnd=()=>(P.rnd||Math.random)(), r0=()=>rnd()-.5;
  const box=(hx,hy,hz,x,y,z,fr,b=fix)=>w.createCollider(R.ColliderDesc.cuboid(hx,hy,hz).setTranslation(x,y,z).setFriction(fr).setRestitution(P.REST),b);
  box(P.W,1.2,6,0,-1.2,-6,P.BF);                                   // 床
  if(P.LIP) w.createCollider(R.ColliderDesc.roundCuboid(P.W-.1,.09,.05,.05).setTranslation(0,P.LIP-.14,-.12).setFriction(P.BF).setRestitution(0),fix);   // 手前のふちの低い段
  box(P.W+1,9,.5,0,9,P.WALL-.5,.05);                               // 奥の壁
  const L=(P.OPEN-P.WALL+1)/2;
  for(const s of [-1,1]) box(.5,9,L,s*(P.W+.5),9,P.OPEN-L,.05);    // 横の壁
  box(P.W,.5,P.TRAYZ/2,0,P.TRAY-.5,P.TRAYZ/2,.5);                  // 受け皿
  box(P.W,1,.25,0,P.TRAY-.55,P.TRAYZ+.25,.2);
  for(const s of [-1,1]) box(.06,1,P.TRAYZ/2,s*(P.W+.02),P.TRAY-.3,P.TRAYZ/2,.05);
  for(const s of [-1,1]) box(.1,4,(P.TRAYZ-P.OPEN)/2,s*(P.W+P.GUT+.1),1.5,(P.TRAYZ+P.OPEN)/2,.05);   // 横のみぞの外側
  box(P.W+P.GUT+.2,6,.1,0,3.5,P.TRAYZ+.65,.05);                    // 受け皿の手前（見えない）。はねたメダルを外へ出さない
  const PL=6, pb=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  box(P.W-.01,P.PH/2+.4,PL/2,0,P.PH/2-.4,-PL/2,P.PF,pb);
  let t=opt.t||0;
  const front=tt=>{ const c=(1-Math.cos(tt*2*Math.PI/P.T))/2; return P.MID-P.AMP+2*P.AMP*c+(Math.floor(tt/P.T+1e-6)%P.EVERY===P.EVERY-1?P.EXT*c*c:0); },   // EVERY 回に1回は、いつもより EXT だけ前まで押し出す
     clam=tt=>P.CLAMA*Math.sin(tt*2*Math.PI/P.CLAMT);
  pb.setTranslation({x:0,y:0,z:front(t)},true);
  // 貝。閉じているあいだはメダルが上で滑って、盤に落ちる
  const cb=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  { const v=[]; for(let i=0;i<14;i++){ const a=i/14*6.2832; v.push(Math.sin(a)*(P.CLAMW+.2),0,Math.cos(a)*.66); } for(let i=0;i<8;i++){ const a=i/8*6.2832; v.push(Math.sin(a)*P.CLAMW*.62,.4,Math.cos(a)*.36-.1); } v.push(-.5,.62,-.6,.5,.62,-.6);
    w.createCollider(R.ColliderDesc.convexHull(new Float32Array(v)).setFriction(0).setRestitution(.35),cb); }   // 見た目の殻と同じ大きさ。奥を高くして、当たったメダルは手前へすべり落ちる
  cb.setTranslation({x:clam(t),y:P.CLAMY,z:P.DROPZ},true);
  const coins=[], rising=[]; let shut=false, adv=0, roll=false; const near=()=>coins.some(c=>c.kind&&!c.out&&c.b.translation().z>-.8);   // adv=投入した枚数ぶん、真珠を手前へ進める残りの距離
  function add(x,y,z,q,v,av,kind=0){
    const d=R.RigidBodyDesc.dynamic().setTranslation(x,y,z).setAngularDamping(kind?2.5:P.AD).setLinearDamping(kind?.25:0);
    if(q) d.setRotation(q); if(v) d.setLinvel(v.x,v.y,v.z); if(av) d.setAngvel(av);
    const b=w.createRigidBody(d);
    w.createCollider(kind?R.ColliderDesc.ball(P.PR).setDensity(1.4).setFriction(.5).setRestitution(.25)
      :R.ColliderDesc.cylinder(P.H/2,P.R).setDensity(1).setFriction(P.CF).setRestitution(P.REST),b);
    const c={b,kind,out:0,age:0,fresh:0,hit:0}; coins.push(c); return c;
  }
  const yaw=a=>({x:0,y:Math.sin(a/2),z:0,w:Math.cos(a/2)}), lim=k=>P.W-(k?P.PR:P.R)-.1;
  /* 投入口から1枚。fresh=1 のあいだだけ、貝の口に入る */
  function drop(x){ const m=lim(0); x=Math.max(-m,Math.min(m,x));
    const c=add(x+r0()*.06,P.DROPY,P.DROPZ+r0()*.06,yaw(rnd()*6.28),{x:r0()*.5,y:P.DROPV,z:0},{x:r0()*3,y:0,z:r0()*3}); c.fresh=1; adv=Math.min(near()?.5:P.STEPM,adv+P.STEP); return c; }
  function pearl(){ return add(r0()*4,5,P.DROPZ+1.5,null,{x:r0(),y:-3,z:0},null,1); }   // 貝に当たらない、奥の台の前寄りに出す
  /* 塔: n枚を3本（30枚までは2本、10枚は1本）に積んで、床の下からせり上げる */
  function tower(n){
    const at=[-2.1,0,2.1].map(x=>[x,rising.some(r=>r.x===x)?99:0,x]); coins.forEach(c=>{ const p=c.b.translation(); if(!c.out) at.forEach(a=>{ if(Math.abs(p.x-a[0])<1.1&&p.y>.7&&p.z>-3) a[1]++; }); });
    at.sort((a,b)=>a[1]-b[1]||rnd()-.5); const x=at[0][0], z=-1.5, m=n>30?3:n>10?2:1, rows=Math.ceil(n/m), h=rows*(P.H+.004), cs=[], r=m>1?P.R*(m>2?1.16:1.01):0;
    for(let i=0;i<n;i++){ const k=i%m, l=Math.floor(i/m), a=(m>2?k*2.0944:k*3.1416+1.5708)+(l%2)*.12, y=-h+l*(P.H+.004)+P.H/2;
      const c=add(x+Math.sin(a)*r,y,z+Math.cos(a)*r,yaw(rnd()*6.28)); c.b.setBodyType(R.RigidBodyType.KinematicPositionBased,true); c.up=1; cs.push([c,y]); }
    // せり上がる場所のメダルを、まわりへはね上げて空ける
    for(const c of coins){ if(c.up||c.out) continue; const p=c.b.translation(), dx=p.x-x, dz=p.z-z, l=Math.hypot(dx,dz)||.1; if(l>1.5||p.y>2||p.z<-3.4) continue; const k=(1.7-l)*(c.kind?.4:1); c.b.setLinvel({x:dx/l*3.2*k+r0(),y:Math.min(5,4.5*k),z:dz/l*2.2*k-.6},true); c.b.setAngvel({x:r0()*8,y:0,z:r0()*8},true); }
    rising.push({x,z,h,t:0,cs}); return x;
  }
  /* 1コマ進める */
  function step(room=99){   // room=貝に入れる残りの枚数
    const ev={paid:[],lost:[],eaten:[],tip:[],hits:0,up:rising.length};
    for(const c of coins){ if(c.out||c.up) continue; if(c.kind){ c.b.applyImpulse({x:0,y:0,z:c.b.mass()*P.PACC*P.DT},true); continue; } const q=c.b.rotation(), ny=1-2*(q.x*q.x+q.z*q.z); if(Math.abs(ny)>.8) continue; const p=c.b.translation(); if(p.y>1.8) continue;
      const nx=2*(q.x*q.y-q.w*q.z), nz=2*(q.y*q.z+q.w*q.x), k=P.LAY*(ny<0?-1:1)*P.DT*P.G/28, l=Math.hypot(nx,nz)||1; c.b.applyTorqueImpulse({x:-nz/l*k,y:0,z:nx/l*k},true); }
    t+=P.DT; pb.setNextKinematicTranslation({x:0,y:0,z:front(t)}); const cx=clam(t); cb.setNextKinematicTranslation({x:cx,y:P.CLAMY,z:P.DROPZ});
    for(let i=rising.length-1;i>=0;i--){ const g=rising[i]; g.t+=P.DT; const k=Math.min(1,g.t/P.RISE), y=g.h*k*k*(3-2*k);
      for(const [c,y0] of g.cs){ const p=c.b.translation(); c.b.setNextKinematicTranslation({x:p.x,y:y0+y,z:p.z}); }
      // 少し立ってから、根もとを軸に手前へ倒れる。上のメダルほど速い
      if(g.t>=P.RISE+P.HOLD){ const n=g.cs.length; g.cs.forEach(([c,y0])=>{ const y=y0+g.h, u=P.TIP*(.9+rnd()*.2); c.up=0; c.b.setBodyType(R.RigidBodyType.Dynamic,true); c.b.setLinvel({x:r0()*.5*y,y:-.1*y,z:u*y},true); c.b.setAngvel({x:u*.8,y:r0()*2,z:r0()},true); }); ev.tip.push({n,x:g.x}); rising.splice(i,1);
        // 倒れた塔は、近くの真珠も手前へ押し出す
        for(const c of coins) if(c.kind&&!c.out){ const p=c.b.translation(), k=Math.max(0,1-Math.abs(p.x-g.x)/P.PUSHW); if(k&&p.z>g.z-.6) c.b.applyImpulse({x:0,y:c.b.mass()*P.PUSHY*Math.sqrt(k),z:c.b.mass()*P.PUSHZ*Math.sqrt(k)*Math.min(1,n/30+.35)},true); } } }
    // 口が開いているときに、口の上まで来たメダルを食べる
    if(!shut) for(let i=coins.length-1;i>=0&&ev.eaten.length<room;i--){ const c=coins[i]; if(!c.fresh) continue; const p=c.b.translation(), v=c.b.linvel().y;
      if(p.y<P.CLAMY+.75&&p.y+v*P.DT<P.CLAMY+.45&&Math.abs(p.x-cx)<P.CLAMW+.08){ ev.eaten.push({x:p.x,y:p.y,z:p.z,mid:Math.abs(p.x-cx)<P.MIDW}); remove(i); } }
    if(near()?roll||adv>.42:adv>0&&Math.sin(t*2*Math.PI/P.T)>.2){ roll=near()&&adv>0; let k=0; for(const c of coins) if(c.kind&&!c.out){ const v=c.b.linvel(); k=1; if(v.z<P.PV) c.b.setLinvel({x:v.x,y:v.y,z:P.PV},true); } if(k) adv-=P.PV*P.DT; } else roll=false;   // 台が押し出すあいだだけ進む。ふちの段の手前では、ためてから一気に越える
    w.step();
    for(let i=coins.length-1;i>=0;i--){ const c=coins[i], p=c.b.translation(), v=c.b.linvel();
      if(c.fresh&&p.y<P.CLAMY) c.fresh=0;
      if(c.vy<-5&&v.y>-2){ ev.hits=Math.max(ev.hits,Math.min(1,-c.vy/16)); } c.vy=v.y;
      if(c.kind&&!c.out&&p.z>P.OPEN&&Math.abs(p.x)>P.W){ c.out=2; c.b.collider(0).setSensor(true); ev.lost.push(c); }      // 真珠はみぞより大きいので、のったらそのまま落とす
      if(!c.out&&!c.up&&!c.kind&&p.z>P.OPEN&&Math.abs(p.x)>P.W+.02&&p.y<.4){ c.out=2; c.b.collider(0).setSensor(true); ev.lost.push(c); }   // 横のみぞへ。みぞは細く見せて、メダルは壁に当てない
      if(!c.out&&!c.up&&p.y<(c.kind&&p.z>.6?.1:p.z>.3?-.25:-.6)){ c.out=p.z>0&&Math.abs(p.x)<P.W+.05?1:2; (c.out===1?ev.paid:ev.lost).push(c); }
      if(!c.out&&!c.up&&!c.kind&&p.z>0&&p.y<P.LIP&&p.y>-.25&&Math.abs(v.y)<.6){ if((c.stk=(c.stk||0)+1)>20){ c.stk=0; c.b.setTranslation({x:p.x,y:p.y,z:p.z+.12},true); c.b.setLinvel({x:0,y:-1,z:2},true); } } else c.stk=0;   // ふちの外に引っかかって止まったメダルは落とす
      if(c.out) c.age++;
      if(p.y<-8||(c.out&&c.age>P.KEEP*60)) remove(i); }
    return ev;
  }
  function remove(i){ w.removeRigidBody(coins[i].b); coins.splice(i,1); }
  const live=()=>coins.filter(c=>!c.out&&!c.up);
  /* 盤の上のものと台の位置を文字にする／戻す。落ちたあとのもの（もう払った分）と、せり上がり中の塔は入れない */
  function pack(){
    const a=live(), v=new Int16Array(3+a.length*8);
    v[0]=Math.round((t/P.T%P.EVERY)/P.EVERY*30000); v[1]=a.length; v[2]=Math.round(((t%P.CLAMT)/P.CLAMT)*30000);
    a.forEach((c,i)=>{ const p=c.b.translation(), q=c.b.rotation(); [p.x*3000,p.y*3000,p.z*3000,q.x*32000,q.y*32000,q.z*32000,q.w*32000,c.kind].forEach((n,k)=>v[3+i*8+k]=Math.round(n)); });
    const u=new Uint8Array(v.buffer); let s=''; for(const x of u) s+=String.fromCharCode(x); return btoa(s);
  }
  function unpack(str){
    try{ const s=atob(str), u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i);
      const v=new Int16Array(u.buffer), n=v[1]; if(!(n>=0&&n<=P.MAX+60)||v.length!==3+n*8) return false;
      while(coins.length) remove(coins.length-1); rising.length=0;
      // 台と貝の周期がちがうので、両方の位置が合う時刻をさがす
      const T4=P.T*P.EVERY, a=v[0]/30000*T4, b=v[2]/30000*P.CLAMT; let best=9, bt=a; for(let k=0;k<200;k++){ const x=a+k*T4, d=Math.abs(((x-b)%P.CLAMT+P.CLAMT*1.5)%P.CLAMT-P.CLAMT/2); if(d<best){ best=d; bt=x; } }
      t=bt; pb.setTranslation({x:0,y:0,z:front(t)},true); cb.setTranslation({x:clam(t),y:P.CLAMY,z:P.DROPZ},true);
      for(let i=0;i<n;i++){ const g=k=>v[3+i*8+k]; add(g(0)/3000,g(1)/3000,g(2)/3000,{x:g(3)/32000,y:g(4)/32000,z:g(5)/32000,w:g(6)/32000},null,null,g(7)?1:0); }
      return true; }catch(e){ return false; }
  }
  /* 進む速さ。1=ふつう、小さいほどゆっくり */
  function speed(k){ P.DT=w.timestep=k/60; }
  return {P,w,coins,rising,speed,add,drop,pearl,tower,step,pack,unpack,yaw,lim,front:()=>front(t),clam:()=>clam(t),
    get t(){ return t; }, get shut(){ return shut; }, set shut(v){ shut=v; }, count:()=>coins.reduce((n,c)=>n+(c.out?0:1),0), pearls:()=>coins.reduce((n,c)=>n+(c.kind&&!c.out?1:0),0), free(){ w.free(); }};
}
const api={create,DEF};
if(typeof module!=='undefined') module.exports=api; else root.P3Sim=api;
})(this);
