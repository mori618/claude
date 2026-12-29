/* 3Dのメダルプッシャー「真珠の入り江」
   2026-12-28 森さん「プッシャーなら、3Dで作らなきゃ」／12-29「1メダル50あんこにして」／12-29「貝殻目掛けて落とすゲームに見えますが」→ 貝・スロット・ルーレットを外し、山を押して崩す遊びに作り直した（前の形は 9f515ec）。
   山に乗った数字つきの大きいメダルを手前へ押し落とすと、その枚数の塔が出る。しくみは js/logic/p3game.js。
   場所を選んでメダルを落とす → 奥の台が、その場所の山を手前へ押す → ふちからはみ出したメダルが1枚落ちると、となりと上に積もった分がまとめて崩れる。
   物理は js/logic/p3sim.js（Rapier）、描画は three.js。ライブラリは台を開いたときに初めて読み込み、離れたら片付ける。 */
(function(){
const COST=50, BASE=document.currentScript.src.replace(/v2\/p3d\.js.*$/,'vendor/');
let libs=null;
const load=()=>libs||(libs=Promise.all([import(BASE+'three.module.min.js'),import(BASE+'rapier3d.es.js').then(async m=>{ const R=m.default||m; await R.init(); return R; })])
  .then(([T,R])=>({T,R})).catch(e=>{ libs=null; throw e; }));
v2css('p3dCss',`
.p3d .felt{background:#07282d;display:flex;flex-direction:column}.p3d .felt::before,.p3d .felt::after{display:none}
.p3d .cab{margin-top:18px;position:relative}
.p3d .v3{position:relative;flex:1;min-height:0;overflow:hidden;border-radius:0 0 12px 12px}
.p3d .v3>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.p3d .wait{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font-weight:800;font-size:15px;color:#cff7f2}
.p3d .wait[hidden]{display:none}
.p3d .sum{position:absolute;z-index:7;left:50%;top:14px;transform:translateX(-50%) scale(var(--k,1));transform-origin:50% 0;font-family:"Dela Gothic One";font-size:30px;line-height:1.1;white-space:nowrap;color:var(--gold);-webkit-text-stroke:6px #3a1400;paint-order:stroke fill;pointer-events:none;opacity:0;transition:transform .14s cubic-bezier(.2,1.8,.4,1),opacity .3s}
.p3d .sum.on{opacity:1}
@media(max-height:640px){.p3d .sum{font-size:19px;top:3px;-webkit-text-stroke-width:4px}}
.p3d .nx{position:absolute;z-index:8;left:50%;top:-13px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;height:34px;padding:0 14px 0 4px;border-radius:17px;background:#06282a;box-shadow:0 0 0 2px #ffd23f,0 3px 6px #0007;white-space:nowrap}.p3d .nx[hidden]{display:none}
.p3d .nx b{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;box-shadow:inset 0 0 0 2px #ffd23f;font:400 13px/1 "Dela Gothic One";color:#fff}
.p3d .nx span{width:64px;height:8px;border-radius:4px;background:#0c4a4c;overflow:hidden}.p3d .nx i{display:block;height:100%;background:#ffc23a}
.p3d .nx em{min-width:62px;font-style:normal;font-weight:800;font-size:13px;color:#fff}
.p3d .aim{position:relative;flex:none;width:100%;height:52px;touch-action:none;margin-top:auto}
.p3d .aim::before{content:"";position:absolute;left:4px;right:4px;top:50%;height:14px;margin-top:-7px;border-radius:7px;background:#06282a;box-shadow:inset 0 2px 3px #0008,0 0 0 2px #3fa8a0}
.p3d .aim i{position:absolute;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;background:#ffc23a;box-shadow:inset 0 0 0 4px #ffe58a,inset 0 0 0 6px #b8780f,0 3px 6px #0008}
.p3d .aim i::before,.p3d .aim i::after{content:"";position:absolute;top:50%;width:9px;height:9px;margin-top:-5px;border:solid #6d3a00;border-width:3px 3px 0 0;border-radius:1px}
.p3d .aim i::before{left:12px;transform:rotate(-135deg)}.p3d .aim i::after{right:12px;transform:rotate(45deg)}
.p3d .ctl{margin-top:0}
.p3d .ctl .go{flex-direction:row;gap:12px;touch-action:none}
.p3d .ctl .go em{display:flex;align-items:center;gap:4px;font-style:normal;font-size:20px}.p3d .ctl .go em img{width:28px}
`);

/* メダルの絵。たい焼きの線を浮き彫りの色にする。返り値は [色, でこぼこ] の canvas */
function coinArt(img){
  const S=256, mk=()=>{ const c=document.createElement('canvas'); c.width=c.height=S; return c; };
  const t=mk(), tx=t.getContext('2d',{willReadFrequently:true}); tx.drawImage(img,S*.17,S*.17,S*.66,S*.66);
  const src=tx.getImageData(0,0,S,S).data, col=mk(), bmp=mk(), cx=col.getContext('2d'), bx=bmp.getContext('2d');
  const a=cx.createImageData(S,S), b=bx.createImageData(S,S);
  for(let i=0;i<S*S;i++){ const k=i*4, x=(i%S)/S*2-1, y=(i/S|0)/S*2-1, r=Math.hypot(x,y), al=src[k+3]/255, lum=(src[k]+src[k+1]+src[k+2])/765;
    const line=al*Math.max(0,1-lum*2.2), body=al*(1-line);
    let R=255,G=184,B=30, hgt=.45;                                       // 地の金
    if(r>.8){ R=255;G=196;B=48; hgt=1; }                                 // ふち
    R+=(255-R)*body; G+=(206-G)*body; B+=(70-B)*body; hgt+=body*.4;     // たい焼き
    R+=(150-R)*line; G+=(82-G)*line; B+=(8-B)*line; hgt-=line*.5;        // 線
    if(r>.75&&r<=.8){ R=200;G=130;B=20; hgt=.25; }                       // ふちの内側のみぞ
    a.data[k]=R;a.data[k+1]=G;a.data[k+2]=B;a.data[k+3]=255; b.data[k]=b.data[k+1]=b.data[k+2]=Math.max(0,Math.min(1,hgt))*255; b.data[k+3]=255; }
  cx.putImageData(a,0,0); bx.putImageData(b,0,0); return [col,bmp];
}


/* メダルの音。金属の高い音をその場で作って鳴らす（ファイルなし、音の種類は Snd と同じ ambient） */
const Clink={bufs:null,last:0,n:0,
  make(c){ const sr=c.sampleRate; this.bufs=[2450,2900,3380].map((f,j)=>{ const L=Math.floor(sr*.22), b=c.createBuffer(1,L,sr), d=b.getChannelData(0), ps=[[1,1,26],[1.48,.7,34],[2.09,.55,44],[2.83,.35,60],[3.9,.2,80]];
    for(let i=0;i<L;i++){ const t=i/sr; let v=0; for(const [m,a,k] of ps) v+=a*Math.sin(6.2832*f*m*t+j)*Math.exp(-k*t); d[i]=v*.3+(t<.004?(Math.random()-.5)*.5*(1-t/.004):0); } return b; }); },
  play(vol,rate=1,when=0){ const c=Snd.ctx; if(!Snd.on||!c||c.state!=='running') return; const now=c.currentTime; if(now-this.last>.05){ this.last=now; this.n=0; } if(++this.n>4) return; if(!this.bufs) this.make(c);
    const s=c.createBufferSource(), g=c.createGain(); s.buffer=this.bufs[ri(3)]; s.playbackRate.value=rate*(.94+Math.random()*.12); g.gain.value=vol; s.connect(g).connect(c.destination); s.start(now+when); },
  rumble(d=1.5){ const c=Snd.ctx; if(!Snd.on||!c) return; for(let i=0;i<d*14;i++) Snd.tone(52+(i%3)*9,.12,'triangle',.11,i/14); },
};

const BIGC={5:['#1a8f5a','#07402a'],10:['#d8283f','#6d0a1a'],20:['#7a3fc0','#37146a'],50:['#1d1a2b','#000']};   // 大きいメダルの地の色と縁
/* 3Dの画面。sim を描くだけ */
function view(T,box,P,C,coinImg){
  const cv=document.createElement('canvas'); box.prepend(cv);
  const r=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
  r.shadowMap.enabled=true; r.shadowMap.type=T.PCFSoftShadowMap; r.toneMapping=T.ACESFilmicToneMapping; r.toneMappingExposure=1;
  const sc=new T.Scene(), trash=[]; const keep=x=>(trash.push(x),x);
  sc.background=new T.Color(C.back);
  const mat=(color,o={})=>keep(new T.MeshStandardMaterial({color,roughness:.7,metalness:0,envMapIntensity:.35,...o}));
  const geo=(w,h,d)=>keep(new T.BoxGeometry(w,h,d));
  const put=(g,m,x,y,z,sh=1,to=sc)=>{ const o=new T.Mesh(g,m); o.position.set(x,y,z); o.receiveShadow=true; o.castShadow=!!(sh&2); to.add(o); return o; };
  // 金の映りこみ用の部屋（上に明るい面、まわりは暗め）
  { const rm=new T.Scene(), g=new T.BoxGeometry(1,1,1), ms=[];
    const pl=(c,i,x,y,z,a,b,d)=>{ const m=new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}); ms.push(m); const o=new T.Mesh(g,m); o.position.set(x,y,z); o.scale.set(a,b,d); rm.add(o); };
    pl('#6a4a28',.8,0,0,0,20,14,20); pl('#ffffff',2.6,0,6.4,-1,9,.2,4); pl('#ffe9b0',6,-6,6.2,4,2,.2,8); pl('#ffe9b0',6,6,6.2,4,2,.2,8); pl('#ffdca0',2,0,3,9.6,14,4,.2); pl('#2a7a80',1.6,0,1,-9.6,16,8,.2);
    const pm=new T.PMREMGenerator(r), rt=pm.fromScene(rm,.02); sc.environment=rt.texture; keep(rt); pm.dispose(); g.dispose(); ms.forEach(m=>m.dispose()); }
  const sun=new T.DirectionalLight('#fff4e0',2.4); sun.position.set(-3.5,12,3.5); sun.target.position.set(0,0,-3); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-6,near:2,far:24}); sun.shadow.bias=-.0006; sun.shadow.normalBias=.03; sc.add(sun,sun.target);
  sc.add(new T.HemisphereLight('#ffffff',C.back,.5));
  const W=P.W, gold=mat('#ffc53a',{metalness:.75,roughness:.32,envMapIntensity:1.25});
  put(geo(W*2,2.4,9),mat(C.floor,{roughness:.45}),0,-1.2,-4.5);
  const tex=(w,h,f)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d'),w,h); const t=keep(new T.CanvasTexture(c)); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; return t; };
  const PL=4, side=mat(C.pusher,{roughness:.4}), face=mat('#ffffff',{roughness:.45,map:tex(1024,76,(x,w,h)=>{ x.fillStyle=C.face; x.fillRect(0,0,w,h); x.fillStyle='#ffd23f'; x.fillRect(0,0,w,9); x.fillRect(0,h-9,w,9); for(let i=0;i<9;i++) x.drawImage(coinImg,w*(i+.5)/9-27,11,54,54); })});
  const push=put(geo(W*2-.04,P.PH,PL),[side,side,mat(C.pusher,{roughness:.35}),side,face,side],0,P.PH/2,0,3);
  put(geo(W*2+1,9,.3),mat('#ffffff',{roughness:.9,map:tex(1024,960,(x,w,h)=>{ // 海の中。奥に光のすじと、下にサンゴ
    const g=x.createLinearGradient(0,h*.4,0,h); g.addColorStop(0,C.wall[0]); g.addColorStop(1,C.wall[1]); x.fillStyle=g; x.fillRect(0,0,w,h);
    x.fillStyle='#ffffff22'; for(const [a,b] of [[120,90],[330,60],[560,110],[820,80]]){ x.beginPath(); x.moveTo(a,h*.3); x.lineTo(a+b,h*.3); x.lineTo(a+b*2-60,h); x.lineTo(a-90,h); x.fill(); }
    const coral=(cx,k,c)=>{ x.strokeStyle=c; x.lineCap='round'; const br=(X,Y,a,l,wd)=>{ if(l<14) return; const X2=X+Math.sin(a)*l, Y2=Y-Math.cos(a)*l; x.lineWidth=wd; x.beginPath(); x.moveTo(X,Y); x.lineTo(X2,Y2); x.stroke(); br(X2,Y2,a-.42,l*.72,wd*.74); br(X2,Y2,a+.38,l*.72,wd*.74); }; br(cx,h+10,0,64*k,24*k); };
    coral(90,1.25,'#ff7d8e'); coral(232,.8,'#ffb14a'); coral(940,1.3,'#ff7d8e'); coral(800,.85,'#ffb14a'); })}),0,4.5+P.PH,P.WALL-.15); put(geo(W*2+1,14,.3),mat(C.wall[0],{roughness:.9}),0,16+P.PH,P.WALL-.16,0);
  const glass=mat('#bff5f0',{transparent:true,opacity:.13,roughness:.1,depthWrite:false}), gl=P.OPEN-P.WALL;
  for(const s of [-1,1]){ put(geo(.12,2.2,gl),glass,s*(W+.06),1.1,P.OPEN-gl/2,0); put(geo(.2,.14,gl),gold,s*(W+.08),2.26,P.OPEN-gl/2); put(geo(.2,2.3,.2),gold,s*(W+.08),1.15,P.OPEN,3); }
  // 手前のふちと受け皿。横の切れ目の下は暗い穴
  put(geo(W*2,.1,.14),gold,0,-.05,-.07); if(P.LIP) put(geo(W*2-.1,P.LIP,.12),gold,0,P.LIP/2,P.LIPZ,0);
  const tray=mat(C.tray,{roughness:.6,envMapIntensity:.1}), tz=P.TRAYZ;
  const TW=P.TW; put(geo(TW*2,.2,tz),tray,0,P.TRAY-.1,tz/2); put(geo(W*2+.5,1.12,.25),gold,0,P.TRAY,tz+.12,3); put(geo(W*2+.1,.56,.02),mat('#3a0a18',{roughness:.8}),0,P.TRAY-.2,tz+.26,0);
  for(const s of [-1,1]) { put(geo(.12,.75,tz),gold,s*(TW+.05),P.TRAY+.2,tz/2,3); put(geo(W-TW,.02,tz),keep(new T.MeshBasicMaterial({color:'#02090b'})),s*(W+TW)/2,P.TRAY,tz/2,0); }
  // 横のみぞ。ここへ落ちた分はもらえないので、底の見えない暗い穴にする
  { const dk=keep(new T.MeshBasicMaterial({color:'#02090b'})), gm0=mat('#0e5a60',{roughness:.6}), G=P.GUT, z0=P.OPEN, L=tz-z0; for(const s of [-1,1]){ put(geo(G,.02,L),dk,s*(W+G/2),P.TRAY,z0+L/2,0); put(geo(.16,1.75,L),gm0,s*(W+G+.08),-.72,z0+L/2,3); put(geo(.2,.12,L),gold,s*(W+G+.08),.2,z0+L/2,2); put(geo(G+.2,1.75,.16),gm0,s*(W+G/2+.1),-.72,tz+.08,3); put(geo(G+.3,.12,.2),gold,s*(W+G/2+.1),.2,tz+.08,2); put(geo(.02,1.5,-z0),dk,s*(W+.012),-.76,z0/2,0); } }
  // 受け皿の前の電球。当たると順番に光る
  const NB=15, bulbs=new T.InstancedMesh(keep(new T.SphereGeometry(.13,12,8)),keep(new T.MeshBasicMaterial()),NB), BC=[new T.Color('#7a4a12'),new T.Color('#fff2b0'),new T.Color('#ff5a6e')]; let glow=0, gt=0;
  for(let i=0;i<NB;i++){ bulbs.setMatrixAt(i,new T.Matrix4().makeTranslation((i/(NB-1)*2-1)*(W-.05),P.TRAY+.34,tz+.26)); bulbs.setColorAt(i,BC[0]); } sc.add(bulbs);
  // 投入口。中に次の1枚が見える
  const chute=new T.Group(); sc.add(chute); const bar=put(keep(new T.CylinderGeometry(.08,.08,W*2+1,12)),gold,0,P.DROPY+.7,P.DROPZ,2); bar.rotation.z=Math.PI/2;
  { const m=mat(C.chute,{roughness:.35}); put(geo(.14,.8,.95),m,-.55,.25,0,3,chute); put(geo(.14,.8,.95),m,.55,.25,0,3,chute); put(geo(1.24,.8,.1),m,0,.25,-.45,3,chute); put(geo(1.24,.3,.14),gold,0,.58,.42,3,chute); chute.position.set(0,P.DROPY,P.DROPZ); }
  // メダル。ふちが丸い1つの形を何枚も描く
  const [ca,cb]=coinArt(coinImg), ct=keep(new T.CanvasTexture(ca)), bt=keep(new T.CanvasTexture(cb)); ct.colorSpace=T.SRGBColorSpace; ct.anisotropy=8; bt.anisotropy=4;
  const R=P.R, H=P.H/2, pr=[[.001,H-.014],[R*.78,H-.014],[R*.83,H],[R*.93,H],[R,H-.03],[R,-H+.03],[R*.93,-H],[R*.83,-H],[R*.78,-H+.014],[.001,-H+.014]].map(a=>new T.Vector2(a[0],a[1]));
  const cg=keep(new T.LatheGeometry(pr.reverse(),26)); { const p=cg.attributes.position, uv=cg.attributes.uv; for(let i=0;i<p.count;i++) uv.setXY(i,.5+p.getX(i)/R*.485,.5-p.getZ(i)/R*.485*(p.getY(i)>0?1:-1)); }
  const cm=keep(new T.MeshStandardMaterial({map:ct,bumpMap:bt,bumpScale:1.4,metalness:.7,roughness:.27,envMapIntensity:1.35})), MAXI=P.MAX+120, im=new T.InstancedMesh(cg,cm,MAXI);
  // 枚数の書かれた大きいメダル
  const bigArt=n=>tex(256,256,x=>{ const [c0,c1]=BIGC[n]||BIGC[10]; x.fillStyle='#ffd23f'; x.fillRect(0,0,256,256); x.fillStyle=c1; x.beginPath(); x.arc(128,128,102,0,7); x.fill(); x.fillStyle=c0; x.beginPath(); x.arc(128,128,94,0,7); x.fill(); x.textAlign='center'; x.lineJoin='round'; x.fillStyle='#fff'; x.strokeStyle=c1; x.lineWidth=12; x.font='104px "Dela Gothic One"'; x.strokeText(n,128,156); x.fillText(n,128,156); x.font='34px "Dela Gothic One"'; x.lineWidth=8; x.strokeText('枚',128,200); x.fillText('枚',128,200); });
  const ibs={}; for(const n of Object.keys(P3Sim.BIG)) ibs[n]=new T.InstancedMesh(cg,keep(new T.MeshStandardMaterial({map:bigArt(+n),metalness:.25,roughness:.35,envMapIntensity:.9})),8);
  // メダルの下に埋もれても、どこにあるか分かるように、うすく透かして重ねる
  const ghs={}; for(const n in ibs){ ghs[n]=new T.InstancedMesh(cg,keep(new T.MeshBasicMaterial({map:ibs[n].material.map,transparent:true,opacity:.42,depthTest:false,depthWrite:false})),8); ghs[n].renderOrder=5; ghs[n].frustumCulled=false; ghs[n].count=0; ghs[n].instanceMatrix=ibs[n].instanceMatrix; sc.add(ghs[n]); }
  for(const m of [im,...Object.values(ibs)]){ m.castShadow=m.receiveShadow=true; m.frustumCulled=false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.count=0; sc.add(m); }
  const M=new T.Matrix4(), V=new T.Vector3(), Q=new T.Quaternion(), S1=new T.Vector3(1,1,1), S2=new T.Vector3(), Q2=new T.Quaternion(), XA=new T.Vector3(1,0,0), CO=new T.Color(), UP=new T.Euler(.55,0,0);
  const cam=new T.PerspectiveCamera(30,1,1,60), home=new T.Vector3(), flying=[]; let dpr=Math.min(2,devicePixelRatio||1), w=0, h=0, shk=0;
  const DIR=new T.Vector3(), mid=new T.Vector3();
  /* 投入口から受け皿までが、画面の縦横どちらにも収まるようにカメラを置く。縦長の画面ほど上から見下ろして、余りを出さない */
  function fit(){
    const nw=box.clientWidth, nh=box.clientHeight; if(!nw||!nh) return; w=nw; h=nh; r.setPixelRatio(dpr); r.setSize(w,h,false); cam.aspect=w/h;
    const pts=[]; for(const s of [-1,1]) pts.push([s*(W+P.GUT+.1),.2,0],[s*(W+P.GUT*.8),.2,tz],[s*(W+.2),P.TRAY-.54,tz+.24],[s*(W+.2),P.TRAY+.5,tz+.24],[s*(W-.6),P.DROPY+.8,P.DROPZ]);
    let lo,hi;
    const test=d=>{ for(let k=0;k<6;k++){ cam.position.copy(mid).addScaledVector(DIR,d); cam.lookAt(mid); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        let y0=9,y1=-9,x1=0; for(const p of pts){ V.set(...p).project(cam); y0=Math.min(y0,V.y); y1=Math.max(y1,V.y); x1=Math.max(x1,Math.abs(V.x)); }
        if(k===5) return [x1,(y1-y0)/2]; V.set(0,1,0).transformDirection(cam.matrixWorld); mid.addScaledVector(V,(y0+y1)/2*d*Math.tan(cam.fov*Math.PI/360)); } };
    const best=a=>{ DIR.set(0,Math.sin(a),Math.cos(a)); mid.set(0,0,-2); lo=8; hi=70; for(let i=0;i<16;i++){ const m=(lo+hi)/2; Math.max(...test(m))>.985?lo=m:hi=m; } return test(hi); };
    let a0=.75,a1=1.12; for(let i=0;i<7;i++){ const a=(a0+a1)/2, [x,y]=best(a); y<x-.01?a0=a:a1=a; } const y=best((a0+a1)/2)[1];
    // それでも縦が余ったら、受け皿を下に寄せて、余りは奥の壁に回す
    if(y<.97){ V.set(0,1,0).transformDirection(cam.matrixWorld); cam.position.addScaledVector(V,(.985-y)*.8*cam.position.distanceTo(mid)*Math.tan(cam.fov*Math.PI/360)); }
    home.copy(cam.position); cam.updateMatrixWorld();
  }
  fit(); const ro=new ResizeObserver(fit); ro.observe(box);
  return {
    cv, shake(v){ shk=Math.max(shk,v); }, at(x,y,z){ V.set(x,y,z).project(cam); return [(V.x*.5+.5)*w,(.5-V.y*.5)*h]; }, light(t){ glow=Math.max(glow,t); },
    /* 押し落とした大きいメダルを、手前へ浮かせて見せる */
    lift(c){ const p=c.b.translation(), q=c.b.rotation(); flying.push({n:c.kind,p:new T.Vector3(p.x,p.y,p.z),q:new T.Quaternion(q.x,q.y,q.z,q.w),t:0}); c.gone=1; },
    draw(sim,aim,held){
      let k=0; const kb={}; for(const n in ibs) kb[n]=0; const put1=(m,i,p,q,s=S1)=>m.setMatrixAt(i,M.compose(p,q,s));
      for(const c of sim.coins){ const p=c.b.translation(), q=c.b.rotation(); V.set(p.x,p.y,p.z); Q.set(q.x,q.y,q.z,q.w);
        const s=S1; if(c.kind){ if(!c.gone&&kb[c.kind]<8){ const [br,bh]=P3Sim.BIG[c.kind]; put1(ibs[c.kind],kb[c.kind]++,V,Q,S2.set(br/P.R,bh/P.H,br/P.R)); } } else if(k<MAXI){
          // はみ出したメダルは少しおじぎをさせて明るく、狙っている列は少し明るく見せる
          const o=c.out||c.loose?0:Math.max(0,Math.min(1,(p.z+.1)/(P.LEDGE+.1))); if(o){ Q2.setFromAxisAngle(XA,o*(.24+.1*Math.sin(gt*22+p.x*9)*sim.push)); Q.premultiply(Q2); V.y-=.03*o; }
          { const h=c.out?.8:Math.min(1,Math.max(0,p.y-.08)/.75), a=Math.abs(p.x-aim)<P.R*1.05&&!c.out?1.12:1; CO.setRGB(.62+.6*h,.5+.72*h,.4+.75*h).multiplyScalar(a).addScalar(o?o*(.35+.25*Math.sin(gt*8)):0); }   // 高く積もった所ほど明るい
          im.setColorAt(k,CO); put1(im,k++,V,Q,s); } }
      if(held){ V.set(aim,P.DROPY,P.DROPZ); Q.identity(); CO.setScalar(1.1); im.setColorAt(k,CO); put1(im,k++,V,Q); }
      for(let i=flying.length-1;i>=0;i--){ const f=flying[i]; f.t+=1/60; if(f.t>.6){ flying.splice(i,1); continue; } const e=1-Math.pow(1-Math.min(1,f.t/.25),3), [br,bh]=P3Sim.BIG[f.n], z=(br/P.R)*(1+.3*e)*(f.t>.45?Math.max(.01,1-(f.t-.45)/.15):1);
        V.copy(f.p); V.y+=2.6*e; V.x*=1-.15*e; Q2.setFromEuler(UP); Q.copy(f.q).slerp(Q2,e); if(kb[f.n]<8) put1(ibs[f.n],kb[f.n]++,V,Q,S2.set(z,bh/P.H,z)); }
      im.count=k; for(const n in ibs){ ibs[n].count=ghs[n].count=kb[n]; ibs[n].instanceMatrix.needsUpdate=true; } if(im.instanceColor) im.instanceColor.needsUpdate=true; im.instanceMatrix.needsUpdate=true; push.position.z=sim.front()-PL/2; chute.position.x=aim;
      gt+=1/60; glow=Math.max(0,glow-1/60); for(let i=0;i<NB;i++) bulbs.setColorAt(i,BC[glow>0?((Math.floor(gt*14)+i)%3?0+((Math.floor(gt*14)+i)%3===1):2):(i+Math.floor(gt*1.2))%2]); bulbs.instanceColor.needsUpdate=true;
      shk*=.88; cam.position.copy(home); if(shk>.004){ cam.position.x+=(Math.random()-.5)*shk; cam.position.y+=(Math.random()-.5)*shk; }
      r.render(sc,cam);
    },
    /* 重い端末では、描く細かさ→影の順に落とす */
    lighter(){ if(dpr>1.3){ dpr=1.25; fit(); return true; } if(r.shadowMap.enabled){ r.shadowMap.enabled=false; sc.traverse(o=>{ if(o.material) [].concat(o.material).forEach(m=>m.needsUpdate=true); }); return true; } return false; },
    info:()=>r.info,
    free(){ ro.disconnect(); trash.forEach(x=>x.dispose()); im.dispose(); for(const n in ibs){ ibs[n].dispose(); ghs[n].dispose(); } bulbs.dispose(); sun.shadow.map&&sun.shadow.map.dispose(); r.dispose(); r.forceContextLoss(); cv.remove(); },
  };
}

function add(o){
  const ID=o.id, key='p7_'+ID, C={back:'#08303a',floor:'#137a80',pusher:'#2fbdb4',face:'#d8283f',wall:['#0a4f86','#2cc6c0'],tray:'#a3182f',chute:'#d8283f',...o.colors};
  let st,cc,sim,gm,vw,raf=0,live=0,aim=0,cool=0,hold=0,acc=0,last=0,slow=0,nf=0,sum=0,sumT=0,sumL=0,nk='',go=null,slowT=0;
  const q=x=>st.querySelector(x);
  const save=()=>{ TI.S.last[key]=gm.state(); };
  const limit=()=>sim?sim.lim(0):3.7;
  function setAim(v){ aim=Math.max(-limit(),Math.min(limit(),v)); TI.S.last[key+'x']=Math.round(aim*100)/100; const k=q('.aim i'); if(k) k.style.left=(aim/limit()*.5+.5)*(q('.aim').clientWidth-48)+24+'px'; }
  const how=()=>howTo(o.name,`落とす場所を決めて、メダルを落とします。奥の台が、その場所の山を手前へ押します。<br>
      ふちからはみ出したメダルが1枚落ちると、となりのはみ出したメダルと、上に積もったメダルもいっしょに崩れます。<br>
      数字の書かれた大きいメダルを手前に押し落とすと、その枚数の塔が出て、手前へ倒れます。<br>
      手前に落ちたメダルが、1枚${COST}あんこになります。両端の穴に落ちた分はもらえません。<br>台の上に出ている数だけ投入すると、次の大きいメダルが降ってきます。盤に乗るのは3枚までです。<br>投入は、押したままで続けて落とせます。`);
  function render(){
    st.innerHTML='';
    const m=h(`<div class="machine p3d">${cabinet('t-pier',`<div class="screen"><div class="felt">
        <div class="v3"><div class="wait"><span>台を出しています</span></div><div class="sum"></div></div></div></div><div class="nx" hidden><b></b><span><i></i></span><em></em></div>`)}
      <div class="aim" role="slider" aria-label="投入口の位置"><i></i></div></div>`);
    cc=creditCtl({id:ID,fixed:COST,go:'投入',onHow:how,onGo:()=>{ hold=1; tryDrop(); }});
    m.append(cc.ctl,cc.ctl2); st.appendChild(m); go=q('[data-go]'); go.append(h(`<em><img src="${IMG('t00')}">${COST}</em>`)); cc.draw();
    const a=q('.aim'), mv=e=>{ const r=a.getBoundingClientRect(); setAim(((e.clientX-r.left-24)/(r.width-48)-.5)*2*limit()); };
    a.onpointerdown=e=>{ e.preventDefault(); Snd.init(); a.setPointerCapture(e.pointerId); mv(e); }; a.onpointermove=e=>{ if(a.hasPointerCapture(e.pointerId)) mv(e); };
    for(const n of ['pointerup','pointercancel','pointerleave']) go.addEventListener(n,()=>hold=0);
    setAim(TI.S.last[key+'x']??1.4);
  }
  function tryDrop(){
    if(!sim||cool>0) return;
    if(TI.S.hand<COST){ hold=0; return; }
    if(sim.count()>=sim.P.MAX) return;
    cool=.24; gm.insert(aim); save();           // 盤とあんこは同じ保存に入れる（途中で閉じてもずれない）
    hand(-COST); TI.tally(ID,COST,0); Clink.play(.10,1.5);
  }
  const hand=v=>{ setAnko.tok=(setAnko.tok||0)+1; setAnko(TI.S.hand+v,v>=COST*5); };   // 1枚ごとの増減では、手持ちの枠をはずませない
  /* 次に降る大きいメダルと、それまでの枚数 */
  function drawNext(){ const n=gm.s.next, l=gm.need()-gm.s.m, k=n+'_'+l; if(k===nk) return; nk=k; const e=q('.nx'), [c0]=BIGC[n]; e.hidden=false; e.children[0].textContent=n; e.children[0].style.background=c0; e.children[1].firstChild.style.width=(1-l/gm.need())*100+'%'; e.children[2].textContent=l?'あと'+l+'枚':'次に落ちます'; }
  function on(k,v){
    if(!vw) return;
    if(k==='big'){ vw.lift(v); vw.light(1.6); vw.shake(.12); Snd.coin(); Clink.play(.3,.6); }
    else if(k==='spawn'){ Snd.tone(988,.2,'sine',.1); Snd.tone(1480,.3,'sine',.08,.09); }
    else if(k==='tower'){ Clink.rumble(v.n>=20?1:.6); vw.shake(v.n>=20?.2:.1); vw.light(1.5); }
  }
  function got(cs){
    const n=cs.length; save(); hand(n*COST); TI.tally(ID,0,n*COST);
    const e=q('.sum'); if(!sum) sumL=0; if(!sumL||aim*sumL<0&&Math.abs(aim)>.7){ sumL=aim>0?1:-1; e.style.left=sumL>0?'26%':'74%'; } sum+=n; sumT=.75; e.textContent='+'+fmt(sum*COST); e.style.setProperty('--k',Math.min(sum>=20?1.2:1.35,1+sum/40)); e.classList.add('on');
    for(let i=0;i<Math.min(n,3);i++) Clink.play(.2+Math.min(.12,sum/100),1+Math.min(.5,sum/40),i*.028);
    if(sum>=6) vw.light(.8); if(sum>=10&&sum-n<10){ slowT=.45; Snd.coin(); vw.shake(.12); } if(sum>=20&&sum-n<20){ Snd.win(); vw.shake(.25); } if(sum>=35&&sum-n<35){ Snd.big(); vw.shake(.35); }
  }
  function step(){
    const dt=sim.P.DT, e=gm.step(), ps=e.paid.filter(c=>!c.kind); if(ps.length) got(ps); if(e.lost.length||e.paid.length){ save(); TI.save(); }
    if(e.tip){ slowT=e.tip>=20?.6:.35; Snd.tone(70,.5,'triangle',.2); } drawNext();
    if(e.hits) Clink.play(.05+e.hits*.09,1.15);
    if(cool>0) cool-=dt; if(hold&&cool<=0) tryDrop();
    if(sumT>0&&(sumT-=dt)<=0){ sum=0; q('.sum').classList.remove('on'); }
  }
  function tick(now){
    if(!sim||!st.isConnected) return; raf=requestAnimationFrame(tick);
    const d=Math.min(.1,(now-last)/1000||0); last=now; if(slowT>0) slowT-=d; sim.speed(slowT>0?.38:1);
    acc=Math.min(acc+d,.1);
    if(Math.abs(d-1/60)<.003) acc=1/60;        // 60コマで動いているときは1コマずつ、ずれをためない
    let n=0; while(acc>=1/60-1e-4&&n<4){ acc-=1/60; n++; step(); }
    vw.draw(sim,aim,cool<=.08);
    if(d>.045) slow++; if(++nf>=90){ if(slow>45) vw.lighter(); slow=nf=0; }
  }
  const onHide=()=>{ hold=0; if(sim){ save(); TI.save(); } };
  async function open(){
    const my=++live; let L; const img=new Image();
    try{ img.src=IMG('t00'); [L]=await Promise.all([load(),img.decode(),document.fonts.load('40px "Dela Gothic One"','0123456789枚').catch(()=>{})]); }catch(e){ if(my===live&&st.isConnected){ q('.wait').innerHTML=''; q('.wait').append(h('<span>読み込めませんでした</span>'),h('<button class="pill">もう一度読み込む</button>')); q('.wait button').onclick=()=>{ q('.wait').innerHTML='<span>台を出しています</span>'; open(); }; } return; }
    if(my!==live||!st.isConnected) return;     // 読み込みのあいだに台を離れた
    for(const k of ['p3_','p4_','p5_','p6_']){ delete TI.S.last[k+ID]; delete TI.S.last[k+ID+'x']; }   // しくみのちがう前の盤
    sim=P3Sim.create(L.R,o.sim); const s=TI.S.last[key]; const ok=s&&s.b&&sim.unpack(s.b); if(!ok) sim.unpack(o.start); vw=null; gm=P3Game.create(sim,ok?s:{},on);
    try{ vw=view(L.T,q('.v3'),sim.P,C,img); }catch(e){ sim.free(); sim=null; q('.v3>canvas')?.remove(); q('.wait').textContent='このブラウザでは3Dの台を表示できません'; return; }
    q('.wait').hidden=true; setAim(aim); last=performance.now(); acc=0; raf=requestAnimationFrame(tick);
  }
  TI.add({id:ID,no:ID,area:'P',name:o.name,img:o.img,sec:0,kind:'skill',prices:[COST],maxPay:'変動',
    mount(x){ st=x; cool=hold=slow=nf=sum=sumT=slowT=0; nk=''; render(); addEventListener('pagehide',onHide); document.addEventListener('visibilitychange',onHide); open(); },
    unmount(){ live++; cancelAnimationFrame(raf); removeEventListener('pagehide',onHide); document.removeEventListener('visibilitychange',onHide);
      if(sim){ save(); TI.save(); } vw&&vw.free(); sim&&sim.free(); vw=sim=gm=null; TI.closeTally(ID); },
    busy:()=>false,
    dev:()=>({sim,vw,gm}),
  });
}
window.P3D={add,view,load};
})();
