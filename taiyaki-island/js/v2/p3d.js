/* 3Dのメダルプッシャー（2026-12-28 森さん「プッシャーなら、3Dで作らなきゃ」）
   奥の台が前後に動いて、積もったメダルを押す。手前に落ちた分がもらえる。1枚10あんこ。
   物理は js/logic/p3sim.js（Rapier）、描画は three.js。どちらも台を開いたときに初めて読み込み、離れたら片付ける。
   台は P3D.add({id,name,img,start,colors}) で登録する。 */
(function(){
const COST=10, BASE=document.currentScript.src.replace(/v2\/p3d\.js.*$/,'vendor/');
let libs=null;
const load=()=>libs||(libs=Promise.all([import(BASE+'three.module.min.js'),import(BASE+'rapier3d.es.js').then(async m=>{ const R=m.default||m; await R.init(); return R; })])
  .then(([T,R])=>({T,R})).catch(e=>{ libs=null; throw e; }));

v2css('p3dCss',`
.p3d .felt{background:#0a3338}.p3d .felt::before,.p3d .felt::after{display:none}
.p3d canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.p3d .wait{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font-weight:800;font-size:15px;color:#cff7f2}
.p3d .wait[hidden]{display:none}
.p3d .got{position:absolute;z-index:3;transform:translate(-50%,-50%);font-family:"Dela Gothic One";font-size:20px;color:var(--gold);-webkit-text-stroke:4px #3a1400;paint-order:stroke fill;pointer-events:none;animation:p3dGot .8s ease-out forwards}
@keyframes p3dGot{0%{opacity:0;margin-top:8px}20%{opacity:1;margin-top:0}70%{opacity:1}100%{opacity:0;margin-top:-26px}}
.p3d .aim{position:relative;flex:none;width:100%;height:52px;touch-action:none;margin-top:auto}
.p3d .aim::before{content:"";position:absolute;left:4px;right:4px;top:50%;height:14px;margin-top:-7px;border-radius:7px;background:#06282a;box-shadow:inset 0 2px 3px #0008,0 0 0 2px #3fa8a0}
.p3d .aim i{position:absolute;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;background:#ffc23a;box-shadow:inset 0 0 0 4px #ffe58a,inset 0 0 0 6px #b8780f,0 3px 6px #0008}
.p3d .aim i::before,.p3d .aim i::after{content:"";position:absolute;top:50%;width:9px;height:9px;margin-top:-5px;border:solid #6d3a00;border-width:3px 3px 0 0;border-radius:1px}
.p3d .aim i::before{left:12px;transform:rotate(-135deg)}.p3d .aim i::after{right:12px;transform:rotate(45deg)}
.p3d .ctl{margin-top:0}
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

/* 3Dの画面。sim を描くだけ。aim はこの位置に投入口を出す */
function view(T,box,P,C,coinImg){
  const cv=document.createElement('canvas'); box.prepend(cv);
  const r=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
  r.shadowMap.enabled=true; r.shadowMap.type=T.PCFSoftShadowMap; r.toneMapping=T.ACESFilmicToneMapping; r.toneMappingExposure=.95;
  const sc=new T.Scene(), trash=[]; const keep=x=>(trash.push(x),x);
  sc.background=new T.Color(C.back);
  const mat=(color,o={})=>keep(new T.MeshStandardMaterial({color,roughness:.7,metalness:0,envMapIntensity:.35,...o}));
  const geo=(w,h,d)=>keep(new T.BoxGeometry(w,h,d));
  const put=(g,m,x,y,z,sh=1)=>{ const o=new T.Mesh(g,m); o.position.set(x,y,z); o.receiveShadow=true; o.castShadow=!!(sh&2); sc.add(o); return o; };
  // 金の映りこみ用の部屋（上に明るい面、まわりは暗め）
  { const rm=new T.Scene(), g=new T.BoxGeometry(1,1,1), ms=[];
    const pl=(c,i,x,y,z,a,b,d)=>{ const m=new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}); ms.push(m); const o=new T.Mesh(g,m); o.position.set(x,y,z); o.scale.set(a,b,d); rm.add(o); };
    pl('#7a5a38',.8,0,0,0,20,14,20); pl('#ffffff',5.5,0,6.4,-1,7,.2,3); pl('#fff0d0',5,-6,6.2,4,2.5,.2,8); pl('#fff0d0',5,6,6.2,4,2.5,.2,8); pl('#ffe9c8',2.2,0,3,9.6,14,4,.2);
    const pm=new T.PMREMGenerator(r), rt=pm.fromScene(rm,.03); sc.environment=rt.texture; keep(rt); pm.dispose(); g.dispose(); ms.forEach(m=>m.dispose()); }
  const sun=new T.DirectionalLight('#fff4e0',2.4); sun.position.set(-3.5,11,3.5); sun.target.position.set(0,0,-3); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-6,near:2,far:22}); sun.shadow.bias=-.0006; sun.shadow.normalBias=.03; sc.add(sun,sun.target);
  sc.add(new T.HemisphereLight('#ffffff',C.back,.5));
  const W=P.W, gold=mat('#ffc53a',{metalness:.75,roughness:.32,envMapIntensity:1.25});
  // 床・奥の台・壁
  put(geo(W*2,2.4,9),mat(C.floor,{roughness:.45}),0,-1.2,-4.5);
  const tex=(w,h,f)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d'),w,h); const t=keep(new T.CanvasTexture(c)); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; return t; };
  const PL=4, side=mat(C.pusher,{roughness:.4}), face=mat('#ffffff',{roughness:.45,map:tex(1024,76,(x,w,h)=>{ x.fillStyle=C.face; x.fillRect(0,0,w,h); x.fillStyle='#ffd23f'; x.fillRect(0,0,w,9); x.fillRect(0,h-9,w,9); for(let i=0;i<9;i++) x.drawImage(coinImg,w*(i+.5)/9-27,11,54,54); })});
  const top=mat(C.pusher,{roughness:.35});
  const push=put(geo(W*2-.04,P.PH,PL),[side,side,top,side,face,side],0,P.PH/2,0,3);
  put(geo(W*2+1,6,.3),mat('#ffffff',{roughness:.9,map:tex(1024,680,(x,w,h)=>{ const g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,C.wall[0]); g.addColorStop(1,C.wall[1]); x.fillStyle=g; x.fillRect(0,0,w,h); })}),0,3+P.PH,P.WALL-.15);
  const glass=mat('#bff5f0',{transparent:true,opacity:.13,roughness:.1,depthWrite:false}), gl=P.OPEN-P.WALL;
  for(const s of [-1,1]){ put(geo(.12,2.6,gl),glass,s*(W+.06),1.3,P.OPEN-gl/2,0); put(geo(.2,.14,gl),gold,s*(W+.08),2.66,P.OPEN-gl/2); put(geo(.2,2.7,.2),gold,s*(W+.08),1.35,P.OPEN,3); }
  // 手前のふちと受け皿。横の切れ目の下は暗い穴
  put(geo(W*2,.1,.14),gold,0,-.05,.02);
  const tray=mat(C.tray,{roughness:.6,envMapIntensity:.1}), tz=P.TRAYZ;
  put(geo(W*2,.2,tz),tray,0,P.TRAY-.1,tz/2); put(geo(W*2+.5,.75,.25),gold,0,P.TRAY+.2,tz+.12,3);
  for(const s of [-1,1]) put(geo(.25,1.1,tz),gold,s*(W+.13),P.TRAY+.4,tz/2,3);
  // 投入口。中に次の1枚が見える
  const chute=new T.Group(); sc.add(chute); const bar=put(keep(new T.CylinderGeometry(.09,.09,W*2+1,12)),gold,0,P.DROPY+.85,P.DROPZ,2); bar.rotation.z=Math.PI/2;
  { const m=mat(C.chute,{roughness:.35}), a=(g,x,y,z,k=m)=>{ const o=new T.Mesh(g,k); o.position.set(x,y,z); o.castShadow=true; chute.add(o); };
    a(geo(.16,1.05,1.1),-.64,.35,0); a(geo(.16,1.05,1.1),.64,.35,0); a(geo(1.44,1.05,.12),0,.35,-.52); a(geo(1.44,.34,.16),0,.8,.5,gold); chute.position.set(0,P.DROPY+.1,P.DROPZ); }
  // メダル。ふちが丸い1つの形を何枚も描く
  const [ca,cb]=coinArt(coinImg), ct=keep(new T.CanvasTexture(ca)), bt=keep(new T.CanvasTexture(cb)); ct.colorSpace=T.SRGBColorSpace; ct.anisotropy=8; bt.anisotropy=4;
  const R=P.R, H=P.H/2, pr=[[.001,H-.018],[R*.78,H-.018],[R*.83,H],[R*.93,H],[R,H-.035],[R,-H+.035],[R*.93,-H],[R*.83,-H],[R*.78,-H+.018],[.001,-H+.018]].map(a=>new T.Vector2(a[0],a[1]));
  const cg=keep(new T.LatheGeometry(pr.reverse(),30)); { const p=cg.attributes.position, uv=cg.attributes.uv; for(let i=0;i<p.count;i++) uv.setXY(i,.5+p.getX(i)/R*.485,.5-p.getZ(i)/R*.485*(p.getY(i)>0?1:-1)); }
  const cm=keep(new T.MeshStandardMaterial({map:ct,bumpMap:bt,bumpScale:1.6,metalness:.6,roughness:.3,envMapIntensity:1.25})), MAXI=P.MAX+40, im=new T.InstancedMesh(cg,cm,MAXI);
  im.castShadow=im.receiveShadow=true; im.frustumCulled=false; im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.count=0; sc.add(im);
  const M=new T.Matrix4(), V=new T.Vector3(), Q=new T.Quaternion(), S1=new T.Vector3(1,1,1), S2=new T.Vector3();
  const cam=new T.PerspectiveCamera(30,1,1,60); let dpr=Math.min(2,devicePixelRatio||1), w=0, h=0;
  const DIR=new T.Vector3(), mid=new T.Vector3();
  /* 投入口から受け皿までが、画面の縦横どちらにも収まるようにカメラを置く。縦長の画面ほど上から見下ろして、余りを出さない */
  function fit(){
    const nw=box.clientWidth, nh=box.clientHeight; if(!nw||!nh) return; w=nw; h=nh; r.setPixelRatio(dpr); r.setSize(w,h,false); cam.aspect=w/h;
    const pts=[]; for(const s of [-1,1]) pts.push([s*(W+.28),P.TRAY-.1,tz+.24],[s*(W+.28),P.TRAY+.5,tz+.24],[s*(W+.1),P.DROPY+.95,P.DROPZ]);
    let lo,hi;
    const test=d=>{ for(let k=0;k<6;k++){ cam.position.copy(mid).addScaledVector(DIR,d); cam.lookAt(mid); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        let y0=9,y1=-9,x1=0; for(const p of pts){ V.set(...p).project(cam); y0=Math.min(y0,V.y); y1=Math.max(y1,V.y); x1=Math.max(x1,Math.abs(V.x)); }
        if(k===5) return [x1,(y1-y0)/2]; V.set(0,1,0).transformDirection(cam.matrixWorld); mid.addScaledVector(V,(y0+y1)/2*d*Math.tan(cam.fov*Math.PI/360)); } };
    const best=a=>{ DIR.set(0,Math.sin(a),Math.cos(a)); mid.set(0,0,-2); lo=8; hi=70; for(let i=0;i<16;i++){ const m=(lo+hi)/2; Math.max(...test(m))>.985?lo=m:hi=m; } return test(hi); };
    let a0=.78,a1=1.02; for(let i=0;i<7;i++){ const a=(a0+a1)/2, [x,y]=best(a); y<x-.01?a0=a:a1=a; } const y=best((a0+a1)/2)[1];
    // それでも縦が余ったら、受け皿を下に寄せて、余りは奥の壁に回す
    if(y<.97){ V.set(0,1,0).transformDirection(cam.matrixWorld); const d=V.multiplyScalar((.985-y)*.8*cam.position.distanceTo(mid)*Math.tan(cam.fov*Math.PI/360)); cam.position.add(d); cam.updateMatrixWorld(); }
  }
  fit(); const ro=new ResizeObserver(fit); ro.observe(box);
  return {
    cv,
    draw(sim,aim,held){
      let k=0; const put1=(p,q,s=S1)=>{ if(k<MAXI) im.setMatrixAt(k++,M.compose(p,q,s)); };
      for(const c of sim.coins){ const p=c.b.translation(), q=c.b.rotation(); V.set(p.x,p.y,p.z); Q.set(q.x,q.y,q.z,q.w);
        const e=c.out===1?Math.min(1,(P.KEEP*60-c.age)/12):1; put1(V,Q,e<1?S2.setScalar(Math.max(.01,e)):S1); }
      if(held){ V.set(aim,P.DROPY+.1,P.DROPZ); Q.identity(); put1(V,Q); }
      im.count=k; im.instanceMatrix.needsUpdate=true; push.position.z=sim.front()-PL/2; chute.position.x=aim; r.render(sc,cam);
    },
    /* 盤の上の点が、画面のどこに見えるか（0〜1） */
    at(x,y,z){ V.set(x,y,z).project(cam); return {x:(V.x+1)/2,y:(1-V.y)/2}; },
    /* 重い端末では、描く細かさ→影の順に落とす */
    lighter(){ if(dpr>1.3){ dpr=1.25; fit(); return true; } if(r.shadowMap.enabled){ r.shadowMap.enabled=false; sc.traverse(o=>{ if(o.material) [].concat(o.material).forEach(m=>m.needsUpdate=true); }); return true; } return false; },
    info:()=>r.info, renderer:r, scene:sc, cam,
    free(){ ro.disconnect(); trash.forEach(x=>x.dispose()); im.dispose(); sun.shadow.map&&sun.shadow.map.dispose(); r.dispose(); r.forceContextLoss(); cv.remove(); },
  };
}

function add(o){
  const ID=o.id, key='p3_'+ID, C={back:'#0a3338',floor:'#12696b',pusher:'#27a39f',face:'#d8283f',wall:['#0d4a52','#1c8a8a'],tray:'#0b4a4e',chute:'#d8283f',...o.colors};
  let st,cc,sim,vw,raf=0,live=0,aim=0,cool=0,hold=0,acc=0,last=0,gotN=0,gotX=0,gotT=0,slow=0,nf=0;
  const q=x=>st.querySelector(x), msg=t=>{ const m=q('[data-msg]'); if(m) m.textContent=t; };
  const save=()=>{ TI.S.last[key]=sim.pack(); };
  const limit=()=>sim?sim.P.W-sim.P.R-.12:3.7;
  function setAim(v){ aim=Math.max(-limit(),Math.min(limit(),v)); TI.S.last[key+'x']=Math.round(aim*100)/100; const k=q('.aim i'); if(k) k.style.left=(aim/limit()*.5+.5)*(q('.aim').clientWidth-48)+24+'px'; }
  function render(){
    st.innerHTML='';
    const m=h(`<div class="machine p3d">${cabinet('t-pier',`<div class="screen"><div class="felt"><div class="wait"><span>台を出しています</span></div></div></div>`)}
      <div class="msg" data-msg></div><div class="aim" role="slider" aria-label="投入口の位置"><i></i></div></div>`);
    cc=creditCtl({id:ID,fixed:COST,go:'投入',onGo:()=>{ hold=1; tryDrop(); },
      onHow:()=>howTo(o.name,'メダルは1枚10あんこ。下の丸を左右に動かすと、落とす場所が変わります。<b>投入</b>は押したままでも続けて落とせます。<br>手前の金の受け皿に落ちたメダルが、1枚10あんこでもらえます。手前の左右のすきまから落ちた分はもらえません。')});
    m.prepend(cc.credit); m.append(cc.ctl,cc.ctl2); st.appendChild(m); cc.draw();
    const a=q('.aim'), go=q('[data-go]'), mv=e=>{ const r=a.getBoundingClientRect(); setAim(((e.clientX-r.left-24)/(r.width-48)-.5)*2*limit()); };
    a.onpointerdown=e=>{ e.preventDefault(); Snd.init(); a.setPointerCapture(e.pointerId); mv(e); }; a.onpointermove=e=>{ if(a.hasPointerCapture(e.pointerId)) mv(e); };
    for(const n of ['pointerup','pointercancel','pointerleave']) go.addEventListener(n,()=>hold=0);
    setAim(TI.S.last[key+'x']??0);
  }
  function tryDrop(){
    if(!sim||cool>0) return;
    if(TI.S.hand<COST){ hold=0; msg('あんこが足りないよ'); return; }
    if(sim.coins.length>=sim.P.MAX) return;
    cool=.26; sim.drop(aim); save();           // 盤とあんこは同じ保存に入れる（途中で閉じてもずれない）
    pay(COST); TI.tally(ID,COST,0); msg(''); Snd.tone(1900,.05,'triangle',.05);
  }
  function got(cs){
    save(); const n=cs.length*COST; gain(n); TI.tally(ID,0,n);
    cs.forEach((c,i)=>Snd.tone(1320+(i%4)*220,.09,'square',.04,i*.05)); 
    const x=cs.reduce((a,c)=>a+c.b.translation().x,0)/cs.length; gotX=(gotX*gotN+x*cs.length)/(gotN+cs.length); gotN+=cs.length; if(!gotT) gotT=.22;
  }
  function showGot(){ const p=vw.at(gotX,-.6,1.2), g=h(`<div class="got" style="left:${Math.max(10,Math.min(90,p.x*100))}%;top:${p.y*100}%">+${gotN*COST}</div>`); q('.felt').appendChild(g); setTimeout(()=>g.remove(),820); gotN=0; gotX=0; gotT=0; }
  function step(){
    const e=sim.step(), dt=sim.P.DT; if(e.paid.length) got(e.paid); else if(e.lost.length){ save(); TI.save(); }
    if(cool>0&&(cool-=dt)<=0&&hold) tryDrop();
    if(gotT&&(gotT-=dt)<=0) showGot();
    for(const c of sim.coins) if(c.new&&c.b.translation().y<1.6&&c.b.linvel().y>-1.5){ c.new=false; if(c.dropped) Snd.tone(2500,.05,'triangle',.03); }
  }
  function tick(now){
    if(!sim||!st.isConnected) return; raf=requestAnimationFrame(tick);
    const d=Math.min(.1,(now-last)/1000||0); last=now; acc=Math.min(acc+d,.1);
    if(Math.abs(d-1/60)<.003) acc=1/60;        // 60コマで動いているときは1コマずつ、ずれをためない
    let n=0; while(acc>=1/60-1e-4&&n<4){ acc-=1/60; n++; step(); }
    vw.draw(sim,aim,cool<=.08);
    if(d>.024) slow++; if(++nf>=90){ if(slow>45) vw.lighter(); slow=nf=0; }
  }
  const onHide=()=>{ hold=0; if(sim){ save(); TI.save(); } };
  async function open(){
    const my=++live; let L,img=new Image();
    try{ img.src=IMG('t00'); [L]=await Promise.all([load(),img.decode()]); }catch(e){ if(my===live&&st.isConnected){ q('.wait').innerHTML=''; q('.wait').append(h('<span>読み込めませんでした</span>'),h('<button class="pill">もう一度読み込む</button>')); q('.wait button').onclick=()=>{ q('.wait').innerHTML='<span>台を出しています</span>'; open(); }; } return; }
    if(my!==live||!st.isConnected) return;     // 読み込みのあいだに台を離れた
    sim=P3Sim.create(L.R,o.sim); if(!(TI.S.last[key]&&sim.unpack(TI.S.last[key]))) sim.unpack(o.start);
    sim.coins.forEach(c=>c.new=false); const d0=sim.drop; sim.drop=x=>{ const c=d0(x); c.dropped=1; return c; };
    try{ vw=view(L.T,q('.felt'),sim.P,C,img); }catch(e){ sim.free(); sim=null; st.querySelector('.felt canvas')?.remove(); q('.wait').textContent='このブラウザでは3Dの台を表示できません'; return; }
    q('.wait').hidden=true; setAim(aim); last=performance.now(); acc=0; raf=requestAnimationFrame(tick);
  }
  TI.add({id:ID,no:ID,area:'P',name:o.name,img:o.img,sec:0,kind:'skill',prices:[COST],maxPay:'変動',
    mount(x){ st=x; cool=hold=gotN=gotT=slow=nf=0; render(); addEventListener('pagehide',onHide); document.addEventListener('visibilitychange',onHide); open(); },
    unmount(){ live++; cancelAnimationFrame(raf); removeEventListener('pagehide',onHide); document.removeEventListener('visibilitychange',onHide);
      if(sim){ save(); TI.save(); } vw&&vw.free(); sim&&sim.free(); vw=sim=null; TI.closeTally(ID); },
    busy:()=>false,
    dev:()=>({sim,vw}),
  });
}
window.P3D={add,view,load};
})();
