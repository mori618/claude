/* 3Dプッシャーの物理。画面を使わないので Node でも動く（test/p3sim.test.js）。
   座標: x=左右、y=高さ、z=手前が＋。手前のふちが z=0、床の上が y=0。
   投入したメダルは奥の台に落ち、台が引くときに奥の壁で止められて床へ落ち、次に台が出るときに、その場所の山を手前へ押す。
   手前のふちの下には見えない短い棚（LEDGE）があり、ふちから半分はみ出したメダルも、棚の先を越えるまでは落ちない。
   1枚が落ちると、となりのはみ出したメダル（z>RIPE）も棚から外れて次々に落ちる。はみ出していなければ、そこで止まる。
   手前から落ちたものが paid、手前の両端の壁が切れた所から横へ落ちたものが lost。受け皿は盤より狭く（TW）、両端は穴。ここに落ちた分も lost。
   kind: 0=メダル、5・10・20・50=枚数の書かれた大きいメダル（大きい数ほど大きく重い）。塔は床の下からせり上がって手前へ倒れる */
(function(root){
const DEF={
  R:.43, H:.15, W:3.4, TW:2.75,                   // メダルの半径・厚み、盤の半幅、受け皿の半幅
  OPEN:-.35,                                      // 横の壁が切れる z（ここから手前は、横にも落ちる）
  PH:1.05, WALL:-4.1, MID:-2.95, AMP:.8, T:2,     // 奥の台: 高さ、奥の壁の z、前面の z の中心と振れ幅、1往復の秒数
  G:42, CF:.9, BF:1.6, PF:.42, REST:.12,          // 重力、摩擦（メダル・床・奥の台の上）、はね返り
  AD:.5, DT:1/60, IT:4, LAY:1,                   // 回転の減衰、1コマの秒数、立ったまま挟まったメダルを寝かせる強さ
  DROPY:2.6, DROPZ:-3.55, DROPV:-7,               // 投入口の高さと z、落とす速さ
  LIP:0, LIPZ:-.2, LEDGE:.42, RIPE:-.1, CH:1.3, CHT:4, SV:2.6, ST:20, SW:.7, PZ:1.4, SY:-1, HP:9,     // 棚の長さ、連鎖で落ちるはみ出しの量、連鎖が届く距離、伝わるまでのコマ数、奥のメダルを引く速さと届く深さ
  TRAY:-1.1, TRAYZ:1.25, KEEP:2.4, MAX:260, GUT:.5, RISE:.6, HOLD:.35, TIP:2.3, BX:2.1, FAR:1.85, LEAN:.9,       // 受け皿の高さと手前の端、受け皿に残す秒数、盤に置ける上限、横のみぞの幅、塔（せり上がる秒数・立つ秒数・倒れる速さ）、大きいメダルが降る範囲と、落としている場所から離す距離、塔が真ん中へ寄る強さ
};
const BIG={5:[.54,.18],10:[.6,.2],20:[.68,.22],50:[.8,.27]};      // 大きいメダルの半径と厚み
function create(R,opt={}){
  const P={...DEF,...opt}, w=new R.World({x:0,y:-P.G,z:0});
  w.timestep=P.DT; w.numSolverIterations=P.IT;
  const fix=w.createRigidBody(R.RigidBodyDesc.fixed()), rnd=()=>(P.rnd||Math.random)(), r0=()=>rnd()-.5;
  const box=(hx,hy,hz,x,y,z,fr,b=fix)=>w.createCollider(R.ColliderDesc.cuboid(hx,hy,hz).setTranslation(x,y,z).setFriction(fr).setRestitution(P.REST),b);
  const LOOSE=(1<<16)|0xfffd;                                      // 棚（組2）にだけ当たらない
  box(P.W,1.2,6,0,-1.2,-6,P.BF);                                   // 床
  w.createCollider(R.ColliderDesc.cuboid(P.W,.05,P.LEDGE/2).setTranslation(0,-.05,P.LEDGE/2).setFriction(P.BF).setRestitution(0).setCollisionGroups((2<<16)|0xffff),fix);   // ふちの先の見えない棚
  if(P.LIP) w.createCollider(R.ColliderDesc.roundCuboid(P.W-.05,.05,.03,.05).setTranslation(0,P.LIP-.1,P.LIPZ).setFriction(P.BF).setRestitution(0),fix);   // 手前のふちの低い段
  box(P.W+1,9,.5,0,9,P.WALL-.5,.05);                               // 奥の壁
  const L=(P.OPEN-P.WALL+1)/2;
  for(const s of [-1,1]) box(.5,9,L,s*(P.W+.5),9,P.OPEN-L,.05);    // 横の壁
  box(P.TW,.5,P.TRAYZ/2,0,P.TRAY-.5,P.TRAYZ/2,.5);                 // 受け皿
  box(P.TW,1,.25,0,P.TRAY-.55,P.TRAYZ+.25,.2);
  for(const s of [-1,1]) box(.05,.7,P.TRAYZ/2,s*(P.TW+.05),P.TRAY-.3,P.TRAYZ/2,.05);
  for(const s of [-1,1]) box(.1,4,(P.TRAYZ-P.OPEN)/2,s*(P.W+P.GUT+.1),1.5,(P.TRAYZ+P.OPEN)/2,.05);   // 横のみぞの外側
  box(P.W+P.GUT+.2,6,.1,0,3.5,P.TRAYZ+.65,.05);                    // 受け皿の手前（見えない）。はねたメダルを外へ出さない
  const PL=6, pb=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  box(P.W-.01,P.PH/2+.4,PL/2,0,P.PH/2-.4,-PL/2,P.PF,pb);
  let t=opt.t||0;
  const front=tt=>P.MID-P.AMP*Math.cos(tt*2*Math.PI/P.T);
  pb.setTranslation({x:0,y:0,z:front(t)},true);
  const coins=[];
  function add(x,y,z,q,v,av,kind=0){
    const [rr,hh]=BIG[kind]||[P.R,P.H], d=R.RigidBodyDesc.dynamic().setTranslation(x,y,z).setAngularDamping(P.AD);
    if(q) d.setRotation(q); if(v) d.setLinvel(v.x,v.y,v.z); if(av) d.setAngvel(av);
    const b=w.createRigidBody(d); w.createCollider(R.ColliderDesc.cylinder(hh/2,rr).setDensity(kind?1.3:1).setFriction(P.CF).setRestitution(P.REST),b);
    const c={b,kind,r:rr,out:0,age:0,loose:0}; coins.push(c); return c;
  }
  const yaw=a=>({x:0,y:Math.sin(a/2),z:0,w:Math.cos(a/2)}), lim=k=>P.W-(k?BIG[k][0]:P.R)-.1, rising=[];
  function drop(x){ const m=lim(0); x=Math.max(-m,Math.min(m,x));
    return add(x+r0()*.06,P.DROPY,P.DROPZ+r0()*.06,yaw(rnd()*6.28),{x:r0()*.3,y:P.DROPV,z:0},{x:r0()*2,y:0,z:r0()*2}); }
  /* 大きいメダルを、山へ上から置く。大きい数ほど奥。x を渡さないときは、最近メダルを落としている場所（far）とほかの大きいメダルから離れた所を探し、なければ null */
  function big(n,x,far=0){
    if(x==null){ const b=coins.filter(c=>c.kind&&!c.out).map(c=>c.b.translation().x); for(let k=0;k<16&&x==null;k++){ const a=r0()*2*P.BX; if(Math.abs(a-far)>=P.FAR&&b.every(v=>Math.abs(v-a)>=1)) x=a; } if(x==null) return null; }
    return add(x,3.4,n<10?-1:n<20?-1.4:-1.7,yaw(r0()*.5),{x:0,y:-3,z:0},null,n); }
  /* n枚の塔を x の床の下からせり上げる */
  function tower(n,x){
    const m=n>30?3:n>20?2:1, rows=Math.ceil(n/m), h=rows*(P.H+.004), z=-.95, cs=[], r=m>1?P.R*(m>2?1.16:1.01):0; x=Math.max(-1.6,Math.min(1.6,x));
    for(let i=0;i<n;i++){ const k=i%m, l=Math.floor(i/m), a=(m>2?k*2.0944:k*3.1416+1.5708)+(l%2)*.12, y=-h+l*(P.H+.004)+P.H/2, c=add(x+Math.sin(a)*r,y,z+Math.cos(a)*r,yaw(rnd()*6.28)); c.b.setBodyType(R.RigidBodyType.KinematicPositionBased,true); c.up=1; cs.push([c,y]); }
    for(const c of coins){ if(c.up||c.out) continue; const p=c.b.translation(), dx=p.x-x, dz=p.z-z, l=Math.hypot(dx,dz)||.1; if(l>1.4||p.y>2) continue; const k=(1.6-l)*(c.kind?.4:1); c.b.setLinvel({x:dx/l*3*k,y:Math.min(5,4*k),z:dz/l*2*k},true); }   // せり上がる場所を空ける
    rising.push({x,h,t:0,cs}); return x; }
  /* 棚から外す。n=何番目に外れたか（連鎖の長さ） */
  function free(c,n,vz){ c.loose=1; c.n=n; c.b.collider(0).setCollisionGroups(LOOSE); const v=c.b.linvel(); c.b.setLinvel({x:v.x,y:v.y,z:Math.max(v.z,vz)},true); }
  function step(){
    const ev={paid:[],lost:[],hits:0,chain:0,tip:0,up:rising.length};
    for(const c of coins){ if(c.out||c.up) continue; const q=c.b.rotation(), ny=1-2*(q.x*q.x+q.z*q.z); if(Math.abs(ny)>.8) continue; const p=c.b.translation(); if(p.y>1.8) continue;
      const nx=2*(q.x*q.y-q.w*q.z), nz=2*(q.y*q.z+q.w*q.x), k=P.LAY*(ny<0?-1:1)*P.DT*P.G/28, l=Math.hypot(nx,nz)||1; c.b.applyTorqueImpulse({x:-nz/l*k*(c.kind?6:1),y:0,z:nx/l*k*(c.kind?6:1)},true); }
    t+=P.DT; pb.setNextKinematicTranslation({x:0,y:0,z:front(t)});
    for(let i=rising.length-1;i>=0;i--){ const g=rising[i]; g.t+=P.DT; const k=Math.min(1,g.t/P.RISE), y=g.h*k*k*(3-2*k);
      for(const [c,y0] of g.cs){ const p=c.b.translation(); c.b.setNextKinematicTranslation({x:p.x,y:y0+y,z:p.z}); }
      if(g.t>=P.RISE+P.HOLD){ for(const [c,y0] of g.cs){ const v=y0+g.h, u=P.TIP*(.9+rnd()*.2); c.up=0; c.b.setBodyType(R.RigidBodyType.Dynamic,true); c.b.setLinvel({x:(r0()*.5-P.LEAN*g.x/1.6)*v,y:-.1*v,z:u*v},true); c.b.setAngvel({x:u*.8,y:r0()*2,z:r0()},true); } ev.tip=g.cs.length; rising.splice(i,1); } }   // 上のメダルほど速く、手前の、少し真ん中寄りへ倒れる
    w.step();
    for(const c of coins) c.p=c.b.translation();
    // 棚の先を越えたら外れる。外れたメダルは、少しおくれて、となりのはみ出したメダルも外す
    for(const c of coins){ if(c.out||c.up) continue; const p=c.p;
      if(!c.loose){ if(p.z>P.LEDGE||p.z>0&&p.y<-.05) free(c,1,.6); continue; }
      if(++c.loose!==P.CHT+1) continue;
      const up=[];
      for(const d of coins){ if(d.out||d.up||d.loose||d===c) continue; const a=d.p, l=Math.hypot(a.x-p.x,(a.z-Math.min(p.z,.4))*.8); if(a.z>P.RIPE&&l<=P.CH*(d.kind?1.2:1)){ free(d,c.n+1,1.1); ev.chain=Math.max(ev.chain,c.n+1); }
        else if(!d.slide&&a.y>P.SY&&a.z>-P.PZ&&Math.abs(a.x-p.x)<P.SW)up.push(d); }
      if(up.length>=P.HP||c.big) for(const d of up){ d.slide=P.ST; d.n=c.n; d.big=1; d.b.collider(0).setFriction(0); } }   // 薄い所では、1枚落ちても続かない
    // 上に積もったメダルは、下が崩れると手前へすべる
    for(const c of coins) if(c.slide){ if(--c.slide===0){ c.big=0; if(!c.out) c.b.collider(0).setFriction(P.CF); } else if(!c.loose&&!c.out){ const v=c.b.linvel(); if(v.z<P.SV) c.b.setLinvel({x:v.x,y:v.y,z:Math.min(P.SV,v.z+.5)},true); } }
    for(let i=coins.length-1;i>=0;i--){ const c=coins[i], p=c.p, v=c.b.linvel();
      if(c.vy<-5&&v.y>-2){ ev.hits=Math.max(ev.hits,Math.min(1,-c.vy/16)); } c.vy=v.y;
      if(!c.out&&!c.up&&p.z>P.OPEN&&Math.abs(p.x)>P.W+(c.kind?0:.02)&&p.y<.4){ c.out=2; c.b.collider(0).setSensor(true); ev.lost.push(c); }   // 横のみぞへ。みぞは細く見せて、メダルは壁に当てない
      if(c.kind&&!c.out&&c.loose&&p.z>.42){ c.out=Math.abs(p.x)<P.TW?1:2; (c.out===1?ev.paid:ev.lost).push(c); c.b.collider(0).setSensor(true); }   // 大きいメダルは受け皿につかえるので、ふちを越えたら落ちたことにする
      if(!c.out&&!c.up&&p.y<(p.z>.3?-.45:-.6)){ c.out=p.z>0&&Math.abs(p.x)<P.TW?1:2; (c.out===1?ev.paid:ev.lost).push(c); }
      if(c.out&&++c.age===Math.round(P.KEEP*60)-16) c.b.collider(0).setSensor(true);      // 受け皿の底へ沈めてから消す
      if(p.y<-8||(c.out&&c.age>P.KEEP*60)) remove(i); }
    return ev;
  }
  function remove(i){ w.removeRigidBody(coins[i].b); coins.splice(i,1); }
  const live=()=>coins.filter(c=>!c.out&&!c.up);
  /* 盤の上のものと台の位置を文字にする／戻す。落ちたあとのもの（もう払った分）と、せり上がり中の塔は入れない */
  function pack(){
    const a=live(), v=new Int16Array(2+a.length*8);
    v[0]=Math.round(t%P.T/P.T*30000); v[1]=a.length;
    a.forEach((c,i)=>{ const p=c.b.translation(), q=c.b.rotation(); [p.x*3000,p.y*3000,p.z*3000,q.x*32000,q.y*32000,q.z*32000,q.w*32000,c.kind].forEach((n,k)=>v[2+i*8+k]=Math.round(n)); });
    const u=new Uint8Array(v.buffer); let s=''; for(const x of u) s+=String.fromCharCode(x); return btoa(s);
  }
  function unpack(str){
    try{ const s=atob(str), u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i);
      const v=new Int16Array(u.buffer), n=v[1]; if(!(n>=0&&n<=P.MAX+60)||v.length!==2+n*8) return false;
      while(coins.length) remove(coins.length-1); rising.length=0;
      t=v[0]/30000*P.T; pb.setTranslation({x:0,y:0,z:front(t)},true);
      for(let i=0;i<n;i++){ const g=k=>v[2+i*8+k]; add(g(0)/3000,g(1)/3000,g(2)/3000,{x:g(3)/32000,y:g(4)/32000,z:g(5)/32000,w:g(6)/32000},null,null,BIG[g(7)]?g(7):0); }
      return true; }catch(e){ return false; }
  }
  /* 進む速さ。1=ふつう、小さいほどゆっくり */
  function speed(k){ P.DT=w.timestep=k/60; }
  return {P,w,coins,rising,speed,add,drop,big,tower,step,pack,unpack,yaw,lim,front:()=>front(t),
    get t(){ return t; }, get push(){ return Math.max(0,Math.sin(t*2*Math.PI/P.T)); }, count:()=>coins.reduce((n,c)=>n+(c.out?0:1),0), bigs:()=>coins.filter(c=>c.kind&&!c.out).map(c=>c.kind), free(){ w.free(); }};
}
const api={create,DEF,BIG};
if(typeof module!=='undefined') module.exports=api; else root.P3Sim=api;
})(this);
