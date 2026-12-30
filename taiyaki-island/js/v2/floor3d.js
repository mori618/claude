/* 台選びの店内（3D）。2026-12-29 森さん「3Dで、たい焼きを操作して遊びたい台を選ぶ」→ 案1、「たい焼きは2Dのままね」「ゲームセンターとか、カジノっぽい場所」「広い空間で」
   配置と歩き方は js/logic/floor.js、設定と店の人は js/logic/settei.js。three.js は開いたときに読む。
   動かない物は、色・黒いふち・文字と画面・足もとの影の4つにまとめて描く（描く命令を減らすため）。 */
(function(){
const BASE=document.currentScript.src.replace(/v2\/floor3d\.js.*$/,'vendor/');
const ATLAS=['L01','L02','L07','L03','L04','L05','L06','S01','S02','S11','S12','S24','S31','S41','S42','S48','P01','P02','P03','P04','C04','C05','C06','C07','C08','C09','C21','J01','J08','J10','G01','G02'];
const SIGN={L01:'たい焼きスロット',L02:'たい焼きスロット2',L07:'ストップスロット',S24:'空中配達',S42:'潮干狩り',S48:'ひとくち屋台',P02:'時計塔の落とし物',P03:'連結トロッコ',P04:'さくら橋',C04:'ハイ＆ロー',C05:'ブラックジャック',C06:'ポーカー',C07:'バカラ',C08:'チンチロ',C21:'たい焼きレース',J01:'大観覧車',J08:'雲海レース'};
const COL={L:0xd42a3c,S:0x2ea56a,P:0x2b8fb8,C:0x6a3aa8,J:0xe0a020,G:0xe8792b}, DARK={L:'#9c1428',S:'#176f45',P:'#175f7e',C:'#45207a',J:'#9a6206',G:'#a84c0e'}, INK=0x24140f;
let libs=null; const load=()=>libs||(libs=import(BASE+'three.module.min.js').catch(e=>{ libs=null; throw e; }));
const img=src=>new Promise((ok,ng)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=ng; i.src=src; });

/* ===== 店内を組む ===== */
async function build(T,canvas){
  const F=FLOOR, H=F.HALL, S=new T.Scene(), M=FloorParts.maker(T), W=H.x1-H.x0, D=H.z1-H.z0, cz=(H.z0+H.z1)/2;
  // 店の色：暗い店内に金の明かり（2026-12-29 森さん「カジノ寄り」）
  const LK={bg:0x140709,fog:0x2a0e12,sky:0xffe0b8,gnd:0x5a2430,hemi:1.75,sun:0xffd9a0,sunI:1.1,edge:0xffc24a,crown:0x3a0d18,post:[0x7a4a1c,0xffd98a],seat:0x8f1526};
  S.background=new T.Color(LK.bg); S.fog=new T.Fog(LK.fog,20,62);
  S.add(new T.HemisphereLight(LK.sky,LK.gnd,LK.hemi)); const sun=new T.DirectionalLight(LK.sun,LK.sunI); sun.position.set(-4,10,9); S.add(sun);
  const ramp=new T.DataTexture(new Uint8Array([170,218,255]),3,1,T.RedFormat); ramp.needsUpdate=true;
  const srgb=(t,rx,ry)=>{ t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; if(rx){ t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(rx,ry); } return t; };
  const cv=(w,h,f)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d'),w,h); return c; };
  const flat=(w,d,map,x,y,z,down)=>{ const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map})); m.rotation.x=down?Math.PI/2:-Math.PI/2; m.position.set(x,y,z); S.add(m); return m; };
  // 床：全面のじゅうたん。通り道だけ色を変え、固まりの間を曲がって通す。重ねる順を決めて描き、奥行きは比べない
  const wrap=(x,N,X,Y,r,f)=>{ for(const a of [-N,0,N]) for(const b of [-N,0,N]) if(X+a>-r&&X+a<N+r&&Y+b>-r&&Y+b<N+r){ x.save(); x.translate(X+a,Y+b); f(x); x.restore(); } };
  const carpet=cv(512,512,(x)=>{ { x.fillStyle='#3d0f1b'; x.fillRect(0,0,512,512); const vine=(X,Y,a,s,c,w)=>wrap(x,512,X,Y,190*s,g=>{ g.rotate(a); g.scale(s,s); g.strokeStyle=c; g.lineWidth=w; g.lineCap='round'; g.beginPath(); g.moveTo(-120,30); g.bezierCurveTo(-60,-70,20,-60,40,0); g.bezierCurveTo(52,40,0,56,-6,18); g.stroke(); g.beginPath(); g.moveTo(-40,-34); g.bezierCurveTo(-20,-100,50,-104,60,-64); g.stroke(); g.fillStyle=c; for(const [a,b,q] of [[-92,-8,.6],[-14,-66,-.5],[36,34,1.8],[62,-60,.9]]){ g.save(); g.translate(a,b); g.rotate(q); g.beginPath(); g.ellipse(0,0,19,8,0,0,7); g.fill(); g.restore(); } }); [[70,90,0],[330,60,1.9],[200,260,3.6],[440,300,.8],[90,420,5],[330,450,2.7]].forEach(([X,Y,a],i)=>vine(X,Y,a,1,i%2?'#a8682a':'#7a2a34',9));
      const fl=(X,Y,r,c1,c2,c3)=>wrap(x,512,X,Y,r*1.2,g=>{ for(let i=0;i<6;i++){ g.save(); g.rotate(i*PI2/6); g.fillStyle=c1; g.beginPath(); g.ellipse(0,-r*.62,r*.36,r*.44,0,0,7); g.fill(); g.fillStyle=c2; g.beginPath(); g.ellipse(0,-r*.55,r*.2,r*.3,0,0,7); g.fill(); g.restore(); } g.fillStyle=c3; g.beginPath(); g.arc(0,0,r*.26,0,7); g.fill(); }); const PI2=Math.PI*2; fl(128,170,66,'#d98a2f','#f3c56a','#5a1420'); fl(400,410,66,'#d98a2f','#f3c56a','#5a1420'); fl(390,150,40,'#c23a3f','#e8785a','#f3c56a'); fl(130,430,40,'#c23a3f','#e8785a','#f3c56a'); fl(262,300,26,'#e8c48a','#fff0cf','#a8682a'); fl(500,268,26,'#e8c48a','#fff0cf','#a8682a'); } });
  const layer=(m,o)=>{ Object.assign(m.material,{depthTest:false,depthWrite:false}); m.renderOrder=o; return m; };
  layer(flat(W,D+8,srgb(new T.CanvasTexture(carpet),W/4.4,(D+8)/4.4),0,0,cz+4),-9);
  const lane=cv(256,256,(x)=>{ x.fillStyle='#5e1526'; x.fillRect(0,0,256,256); x.fillStyle='#74203a'; for(let i=0;i<4;i++) for(let j=0;j<4;j++){ x.save(); x.translate(i*64+(j%2)*32,j*64+32); x.rotate(Math.PI/4); x.fillRect(-7,-7,14,14); x.restore(); } });
  const curve=P=>{ const o=[]; for(let i=0;i<P.length-1;i++){ const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)]; for(let k=0;k<12;k++){ const t=k/12,f=q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t); o.push([f(0),f(1)]); } } o.push(P[P.length-1]); return o; };
  const ribbon=(w,mat,o)=>{ const P=[],U=[]; for(const path of F.PATHS){ const c=curve(path).map((p,i,a)=>{ const q=a[Math.max(0,i-1)],r=a[Math.min(a.length-1,i+1)],l=Math.hypot(r[0]-q[0],r[1]-q[1]); return [p,[-(r[1]-q[1])/l*w/2,(r[0]-q[0])/l*w/2]]; }); for(let i=0;i<c.length-1;i++){ const [a,m]=c[i],[b,n]=c[i+1], A=[a[0]-m[0],a[1]-m[1]],B=[a[0]+m[0],a[1]+m[1]],C=[b[0]+n[0],b[1]+n[1]],E=[b[0]-n[0],b[1]-n[1]]; for(const v of [A,B,C,A,C,E]){ P.push(v[0],.01,v[1]); U.push(v[0]/2.4,v[1]/2.4); } } } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('uv',new T.Float32BufferAttribute(U,2)); mat.side=T.DoubleSide; const m=layer(new T.Mesh(g,mat),o); S.add(m); };
  ribbon(2.25,new T.MeshBasicMaterial({color:LK.edge}),-8); ribbon(2.1,new T.MeshBasicMaterial({map:srgb(new T.CanvasTexture(lane),1,1)}),-7);
  // 天井
  const ceil=cv(512,512,(x)=>{ { x.fillStyle='#3a1a12'; x.fillRect(0,0,512,512); x.fillStyle='#1f0d0a'; x.fillRect(0,0,512,22); x.fillRect(0,0,22,512); const e=(a,b)=>{ x.beginPath(); x.ellipse(267,267,a,b,0,0,7); }; x.fillStyle='#a8682a'; e(206,176); x.fill(); const g=x.createRadialGradient(267,267,30,267,267,196); g.addColorStop(0,'#ffe9b0'); g.addColorStop(.55,'#f2b24a'); g.addColorStop(1,'#b06a20'); x.fillStyle=g; e(192,162); x.fill(); x.fillStyle='#4a2214'; e(120,94); x.fill(); x.strokeStyle='#ffd98a'; x.lineWidth=5; e(120,94); x.stroke(); x.fillStyle='#fff3cf'; for(const [a,b] of [[60,60],[474,60],[60,474],[474,474]]){ x.beginPath(); x.arc(a,b,10,0,7); x.fill(); } } });
  flat(W,D+8,srgb(new T.CanvasTexture(ceil),4,Math.round((D+8)/W*4)),0,H.h,cz+4,true);
  // 壁
  const wall=cv(512,256,(x)=>{ { x.fillStyle='#4a121e'; x.fillRect(0,0,512,256); x.fillStyle='#5e1a28'; for(let i=0;i<16;i+=2) x.fillRect(i*32,0,32,196); for(const X of [0,256]){ x.fillStyle='#7a4a1c'; x.fillRect(X,0,40,256); x.fillStyle='#c98a35'; x.fillRect(X+8,0,24,256); const g=x.createRadialGradient(X+148,84,4,X+148,84,84); g.addColorStop(0,'#ffe9b0'); g.addColorStop(.25,'#f2a24acc'); g.addColorStop(1,'#f2a24a00'); x.fillStyle=g; x.fillRect(X+60,0,180,180); x.fillStyle='#fff3cf'; x.beginPath(); x.ellipse(X+148,84,13,22,0,0,7); x.fill(); } x.fillStyle='#2a120c'; x.fillRect(0,196,512,60); x.fillStyle='#ffc24a'; x.fillRect(0,190,512,7); } });
  const wm=(w,rep,x,z,ry)=>{ const m=new T.Mesh(new T.PlaneGeometry(w,H.h),new T.MeshBasicMaterial({map:srgb(new T.CanvasTexture(wall),rep,1)})); m.position.set(x,H.h/2,z); m.rotation.y=ry; S.add(m); };
  wm(W,3,0,H.z0,0); wm(D+8,5,H.x0,cz+4,Math.PI/2); wm(D+8,5,H.x1,cz+4,-Math.PI/2);

  // 文字と画面を1枚の絵にまとめる
  await document.fonts.load('20px "Dela Gothic One"',Object.values(SIGN).join('')+TI.machines.map(m=>m.name).join('')+Object.values(TI.AREAS).map(a=>a.name).join('')+'0123456789');
  const scr=await img('img/floor/screens.webp'), AW=2048, AH=2048, uv=(x,y,w,h)=>[x/AW,1-(y+h)/AH,(x+w)/AW,1-y/AH], at={};
  const atlas=cv(AW,AH,(x)=>{ x.drawImage(scr,0,0); ATLAS.forEach((k,i)=>at[k]=uv((i%8)*192+1,(i>>3)*236+1,190,234)); x.textAlign='center'; x.textBaseline='middle';
    const text=(k,t,X,Y,w,h,fg,bg)=>{ x.fillStyle=bg; x.fillRect(X,Y,w,h); let s=h*.66; x.font=`${s}px "Dela Gothic One"`; const tw=x.measureText(t).width; if(tw>w*.92){ s*=w*.92/tw; x.font=`${s}px "Dela Gothic One"`; } x.fillStyle=fg; x.fillText(t,X+w/2,Y+h*.54); at[k]=uv(X+1,Y+1,w-2,h-2); };
    ATLAS.forEach((k,i)=>text('n'+k,SIGN[k]||TI.machines.find(m=>m.id===k)?.name||k,(i%6)*340,960+(i/6|0)*70,336,66,'#fff',DARK[k[0]]));
    Object.entries(TI.AREAS).forEach(([k,a],i)=>text('a'+k,a.name,(i%3)*680,1400+(i/3|0)*140,676,136,'#fff',DARK[k]));
    for(let i=1;i<=4;i++) text('#'+i,i+'',(i-1)*130,1700,126,126,'#5a1e00','#ffd23f');
    x.fillStyle='#1c8a56'; x.fillRect(600,1700,300,196); x.strokeStyle='#ffd98a'; x.lineWidth=5; x.strokeRect(614,1714,272,168); x.fillStyle='#fff6e2'; for(let i=0;i<3;i++) x.fillRect(668+i*58,1766,42,62); at.felt=uv(601,1701,298,194); });
  // 台：形は js/v2/floorparts.js
  await FloorParts.paint(atlas.getContext('2d'),uv,at,img,IMG);
  const K=FloorParts.kit(M,at); for(const u of F.UNITS) M.at(u.x,0,u.z,{y:u.r},()=>{ M.shadow(u.w+.9,u.d+.9,.06,.06); FloorParts.SHAPE[u.id](K,u,at); FloorParts.lights(K,u); });
  for(const c of F.STOOLS) FloorParts.stool(K,c.x,c.z,LK.seat);

  const atlasMat=new T.MeshBasicMaterial({map:srgb(new T.CanvasTexture(atlas)),alphaTest:.5,fog:false});
  S.add(new T.Mesh(M.solid(),new T.MeshToonMaterial({vertexColors:true,gradientMap:ramp})), new T.Mesh(M.ink(),new T.MeshBasicMaterial({color:INK})), new T.Mesh(M.tex(),atlasMat));
  S.add(new T.Mesh(M.glow(),new T.MeshBasicMaterial({vertexColors:true,fog:false})));
  const soft=new T.CanvasTexture(cv(128,128,(x)=>{ const g=x.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,'rgba(255,255,255,.62)'); g.addColorStop(.5,'rgba(255,255,255,.24)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,128,128); })); const pm0=new T.Mesh(M.pool(),new T.MeshBasicMaterial({map:soft,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending})); pm0.renderOrder=1; S.add(pm0);
  const gl=new T.Mesh(M.glass(),new T.MeshBasicMaterial({color:0xd8f2ff,transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false})); gl.renderOrder=3; S.add(gl);
  const blur=new T.CanvasTexture(cv(128,128,(x)=>{ x.filter='blur(11px)'; x.fillStyle='rgba(20,4,8,.72)'; x.fillRect(24,24,80,80); })); const shMat=new T.MeshBasicMaterial({map:blur,transparent:true,depthWrite:false}); const sm=new T.Mesh(M.shade(),shMat); sm.renderOrder=1; S.add(sm);

  // たい焼き：まあちゃんの平らな絵のまま。カメラは向きを変えないので、いつも正面を向く
  const cache={}; async function fish(k,h){ const t=cache[k]||(cache[k]=srgb(new T.Texture(await img(IMG(k))))); t.needsUpdate=true; const g=new T.Group(), m=new T.Mesh(new T.PlaneGeometry(h,h),new T.MeshBasicMaterial({map:t,alphaTest:.5,side:T.DoubleSide})); m.position.y=h*.46; const s=new T.Mesh(new T.PlaneGeometry(h*1.05,h*.6),shMat); s.rotation.x=-Math.PI/2; s.position.y=.03; s.renderOrder=2; g.add(s,m); g.body=m; g.h=h; S.add(g); return g; }
  // いま遊べる台の足もとの枠
  const pick=new T.Group(), pm=new T.MeshBasicMaterial({color:0xffe14a}), pg=new T.PlaneGeometry(1,1); for(let i=0;i<4;i++){ const m=new T.Mesh(pg,pm); m.rotation.x=-Math.PI/2; pick.add(m); } pick.visible=false; S.add(pick);
  const ring=new T.Mesh(new T.RingGeometry(.5,.62,40),new T.MeshBasicMaterial({color:0xffe14a})); ring.rotation.x=-Math.PI/2; ring.position.y=.028; S.add(ring);
  // 店の人が開けている台の扉
  const door=new T.Group(); S.add(door); door.visible=false; { const K=FloorParts.maker(T); K.box(1.08,1.16,.06,0x1a1210,0,0,0,{ink:0,c:.01}); K.box(.34,.28,.05,0x9aa3ad,-.24,.28,.04,{ink:0,c:.02}); K.box(.34,.28,.05,0xffd98a,.22,.3,.04,{ink:0,c:.02}); K.box(.5,.3,.05,0x5fae6a,0,-.2,.04,{ink:0,c:.02}); const a=new T.Mesh(K.solid(),new T.MeshBasicMaterial({vertexColors:true})); const L=FloorParts.maker(T); L.box(1.12,1.22,.08,COL.L,.56,0,0); const b=new T.Group(); b.add(new T.Mesh(L.solid(),new T.MeshToonMaterial({vertexColors:true,gradientMap:ramp})),new T.Mesh(L.ink(),new T.MeshBasicMaterial({color:INK}))); b.position.set(-.56,0,.05); b.rotation.y=-1.9; door.add(a,b); }
  const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}); R.setPixelRatio(Math.min(2,devicePixelRatio||1));
  const cam=new T.PerspectiveCamera(58,1,.3,90);
  const signMat=new T.MeshBasicMaterial({vertexColors:true});
  const sign=(g,a,w,y,z)=>{ const t=new T.PlaneGeometry(w,w*.2), u=at['a'+a]; t.attributes.uv.setXY(0,u[0],u[3]); t.attributes.uv.setXY(1,u[2],u[3]); t.attributes.uv.setXY(2,u[0],u[1]); t.attributes.uv.setXY(3,u[2],u[1]); t.translate(0,y,z); g.add(new T.Mesh(t,atlasMat)); };
  // 柱と、その上の丸い看板。カメラのすぐ前に来たら消す
  const signs=F.POSTS.map(({a,x,z},n)=>{ const y=[3.55,3.8,3.45,3.95,3.4,3.7,3.3,4][n]; const g=new T.Group(), k=FloorParts.maker(T), big=[1.55,1.7,1.6,1.4,1.55,1.15,1.05,1.75][n], o={ink:0,seg:28}; k.neon(()=>{ for(let i=0;i<8;i++){ const q=i/8*Math.PI*2; k.at(Math.sin(q)*.34,H.h/2,Math.cos(q)*.34,{y:q},()=>k.box(.3,H.h,.03,i%2?LK.post[1]:LK.post[0],0,0,0,{ink:0,flat:1})); } k.cyl(big,big*.94,.62,LK.crown,0,y,0,o); k.cyl(big+.05,big+.05,.08,LK.edge,0,y+.35,0,o); k.cyl(big+.01,big+.01,.08,LK.edge,0,y-.34,0,o); for(let i=0;i<22;i++){ const q=i/22*Math.PI*2; k.box(.09,.09,.09,0xfff0b8,Math.sin(q)*(big+.05),y+.35,Math.cos(q)*(big+.05),{ink:0,flat:1}); } }); g.add(new T.Mesh(k.glow(),signMat)); sign(g,a,big*1.62,y,big+.03); g.position.set(x,0,z); S.add(g); return g; });
  // シャンデリア
  { const k=FloorParts.maker(T); k.neon(()=>{ k.cyl(.03,.03,.5,0xc98a35,0,1.15,0,{ink:0,seg:6}); for(const [r,y,n] of [[.85,.35,12],[.55,.62,9],[.26,.86,6]]){ k.lathe([[r-.03,-.02],[r+.03,-.02],[r+.03,.02],[r-.03,.02],[r-.03,-.02]],0xc98a35,0,y,0,{ink:0,seg:20}); for(let i=0;i<n;i++){ const q=i/n*Math.PI*2; k.lathe([[.05,0],[.1,.02],[.06,.2],[0,.21]],i%2?0xfff3cf:0xffe2a0,Math.sin(q)*r,y,Math.cos(q)*r,{ink:0,seg:7}); k.box(.03,.14,.03,0xfff8e6,Math.sin(q)*r,y-.12,Math.cos(q)*r,{ink:0,flat:1}); } } }); const g=k.glow(); for(const [x,z] of [[-3.4,3],[3.3,-1.8],[-7.4,-.4],[7.6,-1.6],[1.2,-9.2],[-1.6,-13.6],[7,-12.2],[-8.6,-13.4],[-.2,-17.8]]){ const m=new T.Mesh(g,signMat); m.position.set(x,H.h-1.42,z); S.add(m); signs.push(m); } }
  // さっき開けた人の札
  const badge={}; async function tag(k,face){ const u=F.UNITS.find(q=>q.key===k); let b=badge[k]; if(b){ S.remove(b); delete badge[k]; } if(!face) return; b=new T.Group(); const c=new T.Mesh(new T.CircleGeometry(.34,28),new T.MeshBasicMaterial({color:0xfff6e2})), o=new T.Mesh(new T.CircleGeometry(.375,28),new T.MeshBasicMaterial({color:INK})); const t=cache[face]||(cache[face]=srgb(new T.Texture(await img(IMG(face))))); t.needsUpdate=true; const p=new T.Mesh(new T.PlaneGeometry(.58,.58),new T.MeshBasicMaterial({map:t,alphaTest:.5})); o.position.z=-.01; p.position.z=.01; b.add(o,c,p); { const q=F.wld(u,0,.2); b.position.set(q.x,u.h+.3,q.z); } S.add(b); badge[k]=b; }
  return {S,R,cam,at,atlas,fish,pick,ring,door,tag,size(w,h){ R.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); },
    look(p){ cam.position.set(p.x*.95,5.3,p.z+9); cam.lookAt(p.x*.95,.72,p.z-3); for(const g of signs) g.visible=g.position.z<p.z+2.2; },
    mark(u){ pick.visible=!!u; if(u){ const w=u.w+.36, d=u.d+.36, t=.13; [[0,d/2,w,t],[0,-d/2,w,t],[-w/2,0,t,d+t],[w/2,0,t,d+t]].forEach(([x,z,a,b],i)=>{ const m=pick.children[i]; m.position.set(x,.035,z); m.scale.set(a,b,1); }); pick.position.set(u.x,0,u.z); pick.rotation.y=u.r; } },
    open(u){ door.visible=!!u; if(u){ const q=F.wld(u,0,u.d/2+.04); door.position.set(q.x,1.45,q.z); door.rotation.y=u.r; } },
    draw(){ R.render(S,cam); }, free(){ S.traverse(o=>{ o.geometry?.dispose(); if(o.material){ o.material.map?.dispose(); o.material.dispose(); } }); R.dispose(); }};
}
/* ===== 画面と操作 ===== */
v2css('floorCss',`
body[data-view=floor] #bottom,body[data-view=floor] #nav{display:none!important}
body[data-view=floor] #homeBtn{display:none}
body[data-view=floor] #stage{position:static;margin:0}
body[data-view=floor] #top{position:relative;z-index:4}
.fl canvas{position:fixed;inset:0;width:100%;height:100%;z-index:0;touch-action:none;display:block}
.fl .wait{position:fixed;inset:0;z-index:1;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;background:#1c0f14}
.fl .ui{position:fixed;z-index:3;left:0;right:0;bottom:0;max-width:480px;margin:0 auto;padding:0 14px calc(env(safe-area-inset-bottom) + 14px);pointer-events:none}
.fl .who{display:flex;justify-content:center;height:58px;margin-bottom:12px;visibility:hidden}.fl .who.on{visibility:visible}
.fl .who>div{display:flex;align-items:center;gap:12px;background:#1d0b1bee;border-radius:16px;padding:0 18px}
.fl .who b{font-family:"Dela Gothic One","M PLUS Rounded 1c";font-weight:400;font-size:18px;white-space:nowrap}
.fl .who small{font-size:13px;font-weight:800;color:#ffcf8a;line-height:1.35;white-space:nowrap}
.fl .row{display:flex;align-items:flex-end;justify-content:space-between}
.fl .pad{width:122px;height:122px;border-radius:50%;background:#1d0b1b99;border:3px solid #ffffff8c;position:relative;pointer-events:auto;touch-action:none}
.fl .pad i{position:absolute;left:31px;top:31px;width:54px;height:54px;border-radius:50%;background:#fff}
.fl .mapB{pointer-events:auto;border:none;width:76px;height:60px;border-radius:16px;background:#2e1236;box-shadow:0 4px 0 #14061a;font-weight:800;font-size:15px;color:#fff}
.fl .play{pointer-events:auto;border:none;width:122px;height:122px;border-radius:50%;background:#ffb81f;box-shadow:0 5px 0 #8a4a00;color:#5a1e00;font-family:"Dela Gothic One","M PLUS Rounded 1c";font-size:27px}
.fl .play:active,.fl .mapB:active{transform:translateY(3px)}.fl .play:disabled{background:#6b5a5e;color:#b9a9ac;box-shadow:0 5px 0 #3b2f32}
@media (max-height:620px){.fl .who{height:50px;margin-bottom:8px}.fl .pad,.fl .play{width:104px;height:104px}.fl .pad i{left:24px;top:24px;width:50px;height:50px}.fl .play{font-size:23px}.fl .mapB{height:52px}}
.dlg .btns.two{display:grid;grid-template-columns:1fr 1fr;margin:12px 0 10px}.dlg .btns.two .pill{width:auto;min-width:0}
.fmap{width:100%}.fmap svg{width:100%;display:block}.fmap text{font-family:"Dela Gothic One","M PLUS Rounded 1c";fill:#fff;text-anchor:middle;dominant-baseline:central;pointer-events:none}.fmap g{cursor:pointer}
`);
const $f=(r,s)=>r.querySelector(s);
let V=null, building=null, raf=0, root=null, me=null, men={}, crew=[], p=null, cur=null, face=1, act=null, stick=[0,0], keys=new Set(), last=0, bob=0;
const SET=()=>{ if(!SETTEI.ok(TI.S.set7)){ TI.S.set7=SETTEI.fresh(Math.floor(Math.random()*2**31)); TI.save(); } return TI.S.set7; };
TI.set7=SET; TI.seat7=()=>Math.min(4,Math.max(1,TI.S.seat7||1));
/* どの台でも、遊ぶたびに1回と数える。メダルを1枚ずつ入れるプッシャーは15枚で1回 */
const tick=(w)=>{ const seat=TI.cur&&TI.cur.id==='L07'?TI.seat7()-1:-1; SETTEI.play(SET(),seat,w); TI.save(); };
{ const f=TI.finish; TI.finish=function(...a){ const r=f.apply(this,a); tick(1); return r; }; const g=TI.tally; TI.tally=function(id,bet,...a){ const r=g.call(this,id,bet,...a); if(bet) tick(1/15); return r; };
  const y=window.TI_syncAnko; window.TI_syncAnko=(v,id)=>{ const b=TI.S.hand; y(v,id); if(id&&TI.S.hand<b) tick(1); }; }
const unitName=u=>(TI.machines.find(m=>m.id===u.id)?.name||'')+(u.no?' '+u.no:'');
const openedTxt=i=>{ const a=SETTEI.ago(SET(),i); return a?`${a.who.name}が開けた<br>${a.n?a.n+'回前':'たった今'}`:''; };
const seatOf=k=>+k.slice(4)-1, unitOf=i=>FLOOR.UNITS.find(u=>u.key==='L07-'+(i+1));

let my=null;
async function show(st){
  // 1度組んだ店内は、台で遊ぶ間も取っておき、戻ったらすぐ出す
  if(V&&my){ root=my; st.appendChild(root); enter(); return; }
  const el=my=root=h(`<div class="fl"><canvas></canvas><div class="wait">店を開けています</div><div class="ui" hidden><div class="who"><div><b></b><small></small></div></div><div class="row"><div class="pad"><i></i></div><button class="mapB">地図</button><button class="play" disabled>遊ぶ</button></div></div></div>`);
  st.appendChild(root);
  const T=await load(); if(root!==el) return;
  const cv=$f(el,'canvas'); const v=await build(T,cv), a=await v.fish('t37',1.15), cs=[], b=await v.fish(SETTEI.WHO.b.imgs[0],1.6); for(const k of SETTEI.WHO.c.imgs) cs.push(await v.fish(k,1.3));
  if(root!==el){ v.free(); return; }
  V=v; me=a; { const m=a.body, g=m.clone(); g.material=m.material.clone(); Object.assign(g.material,{transparent:true,opacity:.55,depthFunc:T.GreaterDepth,depthWrite:false}); g.position.set(0,0,0); g.scale.set(1,1,1); g.renderOrder=5; m.add(g); } men={c:cs[0],b}; crew=cs; men.c.p={x:0,z:2};
  cv.addEventListener('webglcontextlost',e=>{ e.preventDefault(); if(my!==el) return; const on=root===el; drop(); if(on) setTimeout(()=>{ if(document.body.dataset.view==='floor'&&!root) goFloor(); },400); });
  $f(el,'.wait').remove(); $f(el,'.ui').hidden=false; bind(); enter();
}
function enter(){
  const s=TI.S.floor; p=s&&Number.isFinite(s.x)&&!FLOOR.hit(s.x,s.z)?{x:s.x,z:s.z}:{...FLOOR.START};
  { const o=men.c; crew.forEach((m,i)=>{ m.visible=SETTEI.WHO.c.imgs[i]===SETTEI.face('c',SET().q.c); if(m.visible) men.c=m; }); men.c.p=o.p; } // 店内に入るたびに、次に台を開ける店員が歩いている
  men.c.to=null; men.b.p=men.b.out=null; men.b.visible=false; act=null; V.open(null); stick=[0,0]; keys.clear(); $f(root,'.pad i').style.transform='';
  for(let i=0;i<4;i++){ const a=SETTEI.ago(SET(),i); V.tag('L07-'+(i+1),a&&a.img); }
  addEventListener('resize',size); addEventListener('keydown',kd); addEventListener('keyup',ku);
  size(); mark(true); last=performance.now(); cancelAnimationFrame(raf); loop(last);
}
function hide(){ if(!root) return; cancelAnimationFrame(raf); raf=0; if(p){ TI.S.floor={x:+p.x.toFixed(2),z:+p.z.toFixed(2)}; TI.save(); }
  removeEventListener('resize',size); removeEventListener('keydown',kd); removeEventListener('keyup',ku); if(root) root.remove(); if(!V) my=null; root=null; act=null; }
function drop(){ hide(); const v=V; V=null; my=null; if(v) v.free(); }
function size(){ if(V) V.size(innerWidth,innerHeight); }
/* 店の人：番が来たら台まで歩き、鍵を開けて（ここで設定が変わる）、閉めて離れる。店員はふだん通路を見回り、店長は開けるときだけ入ってくる */
const SPOTS=FLOOR.PATROL;
function go(m,t,sp,dt){ const dx=t.x-m.p.x, dz=t.z-m.p.z, d=Math.hypot(dx,dz); if(d<=sp*dt+1e-4){ m.p.x=t.x; m.p.z=t.z; return true; } m.p.x+=dx/d*sp*dt; m.p.z+=dz/d*sp*dt; if(Math.abs(dx)>.05) m.body.scale.x=dx>0?-1:1; m.walk=true; return false; }
const route=FLOOR.route;
function finishVisit(){ const d=SETTEI.take(SET(),act.k,-1); TI.save(); return d; }
function staff(dt){
  const s=SET(); men.c.walk=men.b.walk=false;
  if(!act&&s.due.length){ const k=s.due[0].k, m=men[k]; if(k==='b'&&!m.p){ m.p={...FLOOR.DOOR}; m.visible=true; } const peek=JSON.parse(JSON.stringify(s)), i=SETTEI.take(peek,k,-1).i, u=unitOf(i), f=FLOOR.wld(u,.62,u.d/2+.75); act={k,i,u,st:'go',path:route(m.p,f),t:0,done:false}; }
  if(act){ const m=men[act.k]; if(act.st==='go'){ if(go(m,act.path[0],act.k==='b'?3.6:3.4,dt)){ act.path.shift(); if(!act.path.length){ act.st='open'; act.t=0; finishVisit(); act.done=true; m.body.scale.x=1; V.open(act.u); V.tag(act.u.key,null); Snd.tone(520,.05,'square',.03); mark(true); } } }
    else if(act.st==='open'){ act.t+=dt; if(act.t>2.6){ V.open(null); V.tag(act.u.key,SETTEI.ago(SET(),seatOf(act.u.key)).img); Snd.tone(300,.06,'square',.03); m.to=null; if(act.k==='b'){ m.out=route(m.p,{...FLOOR.DOOR}); } act=null; mark(true); } } }
  const c=men.c; if(!(act&&act.k==='c')){ c.rest=(c.rest||0)-dt; if(!c.to&&c.rest<=0){ const q=SPOTS[Math.floor(Math.random()*SPOTS.length)]; c.to=route(c.p,{x:q[0],z:q[1]}); } if(c.to&&go(c,c.to[0],1.7,dt)){ c.to.shift(); if(!c.to.length){ c.to=null; c.rest=1.5+Math.random()*3; } } }
  const b=men.b; if(b.out){ if(act&&act.k==='b') b.out=null; else if(go(b,b.out[0],3,dt)){ b.out.shift(); if(!b.out.length){ b.out=null; b.p=null; b.visible=false; } } }
  for(const k in men){ const m=men[k]; if(!m.p) continue; m.bob=m.walk?(m.bob||0)+dt*11:0; m.position.set(m.p.x,0,m.p.z); m.body.position.y=m.h*.46+Math.abs(Math.sin(m.bob))*.1; }
}
function mark(force){ const u=FLOOR.near(p); if(u===cur&&!force) return; cur=u; const busy=u&&act&&act.st==='open'&&act.u===u; V.mark(u); const w=$f(root,'.who'); w.classList.toggle('on',!!u); $f(root,'.play').disabled=!u||!!busy; if(!u) return;
  const m=TI.machines.find(x=>x.id===u.id); w.querySelector('b').textContent=unitName(u); w.querySelector('small').innerHTML=busy?`${SETTEI.WHO[act.k].name}が<br>開けています`:(u.no&&openedTxt(u.no-1))||`${priceTxt(m)||0}あんこ`; }
function loop(now){ if(!V||!root) return; raf=requestAnimationFrame(loop); const dt=Math.max(0,Math.min(.05,(now-last)/1000))/SLOW; last=now; tickFrame(dt); }
function tickFrame(dt){
  let x=stick[0], z=stick[1]; if(keys.size){ x=(keys.has('r')?1:0)-(keys.has('l')?1:0); z=(keys.has('d')?1:0)-(keys.has('u')?1:0); const n=Math.hypot(x,z)||1; x/=n; z/=n; }
  const mv=Math.hypot(x,z)>.08; if(mv){ FLOOR.step(p,x,z,dt); if(Math.abs(x)>.12) face=x>0?-1:1; bob+=dt*13; } else bob=0;
  me.position.set(p.x,0,p.z); me.body.scale.x=face; me.body.position.y=me.h*.46+Math.abs(Math.sin(bob))*.12; V.ring.position.x=p.x; V.ring.position.z=p.z; V.look(p); staff(dt); mark(); V.draw(); }
function playIt(){ if(!cur||(act&&act.st==='open'&&act.u===cur)||$('#ask').classList.contains('show')) return; if(cur.no) TI.S.seat7=cur.no; openMachine(cur.id); }
const KEY2={ArrowLeft:'l',a:'l',ArrowRight:'r',d:'r',ArrowUp:'u',w:'u',ArrowDown:'d',s:'d'};
const kd=e=>{ if($('#ask').classList.contains('show')) return; const k=KEY2[e.key]; if(k){ keys.add(k); e.preventDefault(); } else if((e.key===' '||e.key==='Enter')&&!e.repeat){ e.preventDefault(); playIt(); } }, ku=e=>keys.delete(KEY2[e.key]);
function bind(){
  const pad=$f(root,'.pad'), dot=$f(pad,'i'); let id=null; const set=e=>{ const r=pad.getBoundingClientRect(), R=r.width/2; let x=(e.clientX-r.left-R)/(R*.72), y=(e.clientY-r.top-R)/(R*.72); const n=Math.hypot(x,y); if(n>1){ x/=n; y/=n; } stick=[x,y]; dot.style.transform=`translate(${x*34}px,${y*34}px)`; };
  pad.onpointerdown=e=>{ e.preventDefault(); id=e.pointerId; try{ pad.setPointerCapture(id); }catch(_){} set(e); }; pad.onpointermove=e=>{ if(e.pointerId===id) set(e); }; pad.onpointerup=pad.onpointercancel=e=>{ if(e.pointerId!==id) return; id=null; stick=[0,0]; dot.style.transform=''; };
  $f(root,'.play').onclick=playIt; $f(root,'.mapB').onclick=()=>{ Snd.click(); map(); };
}
/* 地図：区画を押すと、その前へ移る */
function map(){ const F=FLOOR,H=F.HALL, col={L:'#d42a3c',S:'#1f8a55',P:'#2380a6',C:'#6a3aa8',J:'#b8790a',G:'#c9631c'}, X=x=>(x-H.x0)*10, Z=z=>(z-H.z0)*10;
  const blob=F.SPOT.map((q,i)=>{ const l=F.UNITS.filter(u=>u.pod===i), b=f=>[Math.min(...l.map(u=>u[f]))-1,Math.max(...l.map(u=>u[f]))+1], [x0,x1]=b('x'),[y0,y1]=b('z'); const w=Math.max(58,(x1-x0)*10); return {i,a:q.a,name:q.name||TI.AREAS[q.a].name,x:Math.min(X(H.x1)-w-3,Math.max(3,X((x0+x1)/2)-w/2)),y:Z(y0),w,h:(y1-y0)*10}; });
  const a=$('#ask'); a.innerHTML=''; const d=h(`<div class="dlg"><div class="fmap"><svg viewBox="0 0 ${X(H.x1)} ${Z(H.z1)}"><rect width="${X(H.x1)}" height="${Z(H.z1)}" rx="10" fill="#4a1622"/>${F.PATHS.map(l=>`<polyline points="${l.map(([x,z])=>X(x)+','+Z(z)).join(' ')}" fill="none" stroke="#d9a446" stroke-width="22" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}${blob.map(b=>{ const n=b.name; return `<g data-go="${b.i}"><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${Math.min(b.w,b.h)*.42}" fill="${col[b.a]}"/><text x="${b.x+b.w/2}" y="${b.y+b.h/2}" font-size="${Math.min(14,(b.w-10)/n.length)}">${n}</text></g>`; }).join('')}<circle cx="${X(p.x)}" cy="${Z(p.z)}" r="7" fill="#ffd23f" stroke="#24140f" stroke-width="2.5"/></svg></div><div class="btns two"><button class="pill dark" data-l>一覧</button><button class="pill dark" data-k>記録帳</button></div><div class="btns"><button class="pill" data-x>とじる</button></div></div>`);
  const close=()=>{ Snd.click(); a.classList.remove('show'); };
  d.querySelectorAll('[data-go]').forEach(e=>e.onclick=()=>{ close(); const s=F.SPOT[e.dataset.go]; p={x:s.x,z:s.z}; mark(true); });
  $f(d,'[data-x]').onclick=close; $f(d,'[data-l]').onclick=()=>{ close(); renderIsland(); }; $f(d,'[data-k]').onclick=()=>{ close(); showLedger(); };
  a.appendChild(d); a.classList.add('show'); }
window.Floor3D={load,show,hide,drop,get on(){ return !!root; },dev:()=>({V,p,men,act,cur,me,tickFrame,set(o){ Object.assign(p,o); mark(true); },stop(){ cancelAnimationFrame(raf); raf=0; }})};
})();
