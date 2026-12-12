/* たい焼きパチンコのルール（画面なし）。ブラウザでは window.PB、node では module.exports
   玉の動き（くぎ・液晶・ポケット）と、へそに入ったときの液晶の抽選。
   大当たりのあと半分の確率で「アツアツモード」（次の大当たりまで当たりやすい）になり、連チャンをねらえる */
(function(root){

  const W=300,H=380,R=4,PR=2.6,G=420,WARP=.3;
  const LCD={x:95,y:70,w:110,h:96};
  const pins=[];
  for(let row=0;row<15;row++){ const y=40+row*21, off=row%2?11:0;
    for(let x=18+off;x<=W-18;x+=22){ if(x>LCD.x-8&&x<LCD.x+LCD.w+8&&y>LCD.y-10&&y<LCD.y+LCD.h+8) continue; if(y>330) continue; pins.push({x,y}); } }
  // へその上の「命釘」2本と、ステージから落ちる道
  pins.push({x:138,y:300},{x:162,y:300});
  const POCK=[{id:'heso',x:150,w:16,y:318},{id:'L',x:40,w:14,y:300},{id:'R',x:260,w:14,y:300}];
  function launch(str){ // str 0..1 → 盤の上のどこから落ちるか
    const x=30+str*240+(Math.random()-.5)*14; return {x,y:14,vx:(Math.random()-.5)*40,vy:20,alive:true}; }
  function step(b,dt){
    b.vy+=G*dt; b.x+=b.vx*dt; b.y+=b.vy*dt;
    if(b.x<R+4){ b.x=R+4; b.vx=Math.abs(b.vx)*.5; } if(b.x>W-R-4){ b.x=W-R-4; b.vx=-Math.abs(b.vx)*.5; }
    // 液晶のふち（上に乗ったら左右に転がる、横はね返る）
    if(b.x>LCD.x-R&&b.x<LCD.x+LCD.w+R&&b.y>LCD.y-R&&b.y<LCD.y+LCD.h+R){
      const cx=LCD.x+LCD.w/2; if(b.y<LCD.y+6){ b.y=LCD.y-R; b.vy=-Math.abs(b.vy)*.25; b.vx+=(b.x<cx?-1:1)*30; }
      else { if(Math.random()<WARP&&!b.w){ b.w=1; b.x=150+(Math.random()-.5)*10; b.y=LCD.y+LCD.h+10; b.vx=(Math.random()-.5)*20; b.vy=30; b.warp=1; } else { b.x=b.x<cx?LCD.x-R:LCD.x+LCD.w+R; b.vx=-b.vx*.4; } } }
    for(const p of pins){ const dx=b.x-p.x, dy=b.y-p.y, d2=dx*dx+dy*dy, rr=R+PR; if(d2<rr*rr){ const d=Math.sqrt(d2)||1, nx=dx/d, ny=dy/d;
      b.x=p.x+nx*rr; b.y=p.y+ny*rr; const vn=b.vx*nx+b.vy*ny; if(vn<0){ b.vx-=1.55*vn*nx; b.vy-=1.55*vn*ny; } b.vx+=(Math.random()-.5)*18; } }
    for(const k of POCK){ if(Math.abs(b.x-k.x)<k.w/2&&b.y>k.y&&b.y<k.y+10&&b.vy>0){ b.alive=false; return k.id; } }
    if(b.y>H){ b.alive=false; return 'out'; }
    return null;
  }

// 液晶の抽選
const SYMS=['t00','t02','t07','t29','t33','t36','t08'];
const P_JACK=1/90, P_JACK_HOT=1/9, JACK=160, POCKPAY={heso:3,L:2,R:2}, STOCK=4, HOT_RATE=.5, ROUNDS=10;
// 当たり・はずれのときに、どのリーチを見せるか（スーパーリーチは当たりのときに出やすい）
const REACH={win:{none:0,normal:.3,super:.7},lose:{none:.76,normal:.2,super:.04}};
function pickReach(win,r=Math.random()){ const t=REACH[win?'win':'lose']; if((r-=t.none)<0) return 'none'; if((r-=t.normal)<0) return 'normal'; return 'super'; }
// 1回の抽選。hot=アツアツモード中か。res は液晶の3つの絵（番号）
function lotto(hot,rnd=Math.random){
  const win=rnd()<(hot?P_JACK_HOT:P_JACK), reach=pickReach(win,rnd());
  const n=SYMS.length, a=Math.floor(rnd()*n);
  let res;
  if(win) res=[a,a,a];
  else if(reach!=='none'){ let c=(a+1+Math.floor(rnd()*(n-1)))%n; res=[a,a,c]; }
  else { let b=Math.floor(rnd()*n); if(b===a) b=(b+1)%n; res=[a,b,Math.floor(rnd()*n)]; }
  const goHot=win&&rnd()<HOT_RATE;
  return {win,reach,res,goHot};
}
// 抽選1回にかかるおよその秒数（テストで払い戻しを計算するのに使う。画面の演出もこれに合わせる）
const DUR={none:1.4,normal:3.6,super:6.2,jack:7,hotNone:.8};
const api={W,H,R,PR,LCD,pins,POCK,launch,step,SYMS,P_JACK,P_JACK_HOT,JACK,POCKPAY,STOCK,HOT_RATE,ROUNDS,REACH,pickReach,lotto,DUR};
if(typeof module!=='undefined') module.exports=api; else root.PB=api;
})(this);
