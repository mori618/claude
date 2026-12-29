/* 台選びの店内（3D）。2026-12-29 森さん「3Dで、たい焼きを操作して遊びたい台を選ぶ」→ 案1、「たい焼きは2Dのままね」「ゲームセンターとか、カジノっぽい場所」「広い空間で」
   配置と歩き方は js/logic/floor.js、設定と店の人は js/logic/settei.js。three.js は開いたときに読む。
   動かない物は、色・黒いふち・文字と画面・足もとの影の4つにまとめて描く（描く命令を減らすため）。 */
(function(){
const BASE=document.currentScript.src.replace(/v2\/floor3d\.js.*$/,'vendor/');
const ATLAS=['L01','L02','L07','L03','L04','L05','L06','S01','S02','S11','S12','S24','S31','S41','S42','S48','P01','P02','P03','P04','C04','C05','C06','C07','C08','C09','C21','J01','J08','J10','G01','G02'];
const SIGN={L01:'たい焼きスロット',L02:'たい焼きスロット2',L07:'目押しスロット',S24:'空中配達',S42:'潮干狩り',S48:'ひとくち屋台',P02:'時計塔の落とし物',P03:'連結トロッコ',P04:'さくら橋',C04:'ハイ＆ロー',C05:'ブラックジャック',C06:'ポーカー',C07:'バカラ',C08:'チンチロ',C21:'たい焼きレース',J01:'大観覧車',J08:'雲海レース'};
const COL={L:0xd42a3c,S:0x2ea56a,P:0x2b8fb8,C:0x6a3aa8,J:0xe0a020,G:0xe8792b}, DARK={L:'#9c1428',S:'#176f45',P:'#175f7e',C:'#45207a',J:'#9a6206',G:'#a84c0e'}, INK=0x24140f;
let libs=null; const load=()=>libs||(libs=import(BASE+'three.module.min.js').catch(e=>{ libs=null; throw e; }));
const img=src=>new Promise((ok,ng)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=ng; i.src=src; });

/* ===== 形をためて1つにまとめる ===== */
function maker(T){
  const solid={p:[],n:[],c:[]}, ink={p:[]}, tex={p:[],uv:[]}, shade={p:[],uv:[]}, col=new T.Color();
  // 角を落とした箱。w,h,d は外寸、x,y,z はまん中
  function box(w,h,d,color,x,y,z,o={}){ const c=Math.min(o.c??.05,w/2.2,h/2.2,d/2.2), H=[w/2,h/2,d/2]; col.setHex(color); const tri=(a,b,e)=>{ const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=e[0]-a[0],vy=e[1]-a[1],vz=e[2]-a[2]; let n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx]; const m=[a[0]+b[0]+e[0],a[1]+b[1]+e[1],a[2]+b[2]+e[2]]; const l=Math.hypot(...n)||1; if(n[0]*m[0]+n[1]*m[1]+n[2]*m[2]<0){ [b,e]=[e,b]; n=n.map(v=>-v); }
      for(const v of [a,b,e]){ solid.p.push(v[0]+x,v[1]+y,v[2]+z); solid.n.push(n[0]/l,n[1]/l,n[2]/l); solid.c.push(col.r,col.g,col.b); } };
    const V=(ax,s)=>{ const v=[0,1,2].map(i=>s[i]*(H[i]-(i===ax?0:c))); return v; }, S=[-1,1];
    for(let ax=0;ax<3;ax++){ const b=(ax+1)%3,e=(ax+2)%3; for(const s of S){ const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{ const g=[0,0,0]; g[ax]=s; g[b]=i; g[e]=j; return V(ax,g); }); tri(q[0],q[1],q[2]); tri(q[0],q[2],q[3]); }
      for(const i of S) for(const j of S){ const g=k=>{ const r=[0,0,0]; r[ax]=k; r[b]=i; r[e]=j; return r; }; const A=V(b,g(-1)),B=V(b,g(1)),C=V(e,g(1)),D=V(e,g(-1)); tri(A,B,C); tri(A,C,D); } }
    for(const i of S) for(const j of S) for(const k of S) tri(V(0,[i,j,k]),V(1,[i,j,k]),V(2,[i,j,k]));
    if(o.ink!==0){ const t=o.ink??.03, a=H.map(v=>v+t), P=[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]], q=[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]].map(s=>[x+s[0]*a[0],y+s[1]*a[1],z+s[2]*a[2]]); for(const f of P) for(const i of [0,2,1,0,3,2]) ink.p.push(...q[f[i]]); } }
  // 手前向きの絵。uv は [u0,v0,u1,v1]。up=true は上向き
  function pic(w,h,uv,x,y,z,up){ const a=up?[[-w/2,0,h/2],[w/2,0,h/2],[w/2,0,-h/2],[-w/2,0,-h/2]]:[[-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0]], t=[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]]; for(const i of [0,1,2,0,2,3]){ tex.p.push(a[i][0]+x,a[i][1]+y,a[i][2]+z); tex.uv.push(...t[i]); } }
  function shadow(w,d,x,z){ const a=[[-1,1],[1,1],[1,-1],[-1,-1]]; for(const i of [0,1,2,0,2,3]){ shade.p.push(x+a[i][0]*w/2,.02,z+a[i][1]*d/2); shade.uv.push((a[i][0]+1)/2,(a[i][1]+1)/2); } }
  const geo=o=>{ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(o.p,3)); if(o.n) g.setAttribute('normal',new T.Float32BufferAttribute(o.n,3)); if(o.c) g.setAttribute('color',new T.Float32BufferAttribute(o.c,3)); if(o.uv) g.setAttribute('uv',new T.Float32BufferAttribute(o.uv,2)); return g; };
  return {box,pic,shadow,solid:()=>geo(solid),ink:()=>geo(ink),tex:()=>geo(tex),shade:()=>geo(shade)};
}

/* ===== 店内を組む ===== */
async function build(T,canvas){
  const F=FLOOR, H=F.HALL, S=new T.Scene(), M=maker(T), W=H.x1-H.x0, D=H.z1-H.z0, cz=(H.z0+H.z1)/2;
  S.background=new T.Color(0x1c0f14); S.fog=new T.Fog(0x3a1f1c,26,62);
  S.add(new T.HemisphereLight(0xfff0dc,0x9a6a5a,2.3)); const sun=new T.DirectionalLight(0xffe2b8,1.5); sun.position.set(-4,10,9); S.add(sun);
  const ramp=new T.DataTexture(new Uint8Array([170,218,255]),3,1,T.RedFormat); ramp.needsUpdate=true;
  const srgb=(t,rx,ry)=>{ t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; if(rx){ t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(rx,ry); } return t; };
  const cv=(w,h,f)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d'),w,h); return c; };
  const flat=(w,d,map,x,y,z,down)=>{ const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map})); m.rotation.x=down?Math.PI/2:-Math.PI/2; m.position.set(x,y,z); S.add(m); return m; };
  // 床：台のある所は模様のじゅうたん、まん中と横の通路は明るい床
  const carpet=cv(256,256,(x)=>{ x.fillStyle='#6b1a2b'; x.fillRect(0,0,256,256); const dia=(cx,cy,r,c)=>{ x.fillStyle=c; x.beginPath(); x.moveTo(cx,cy-r); x.lineTo(cx+r,cy); x.lineTo(cx,cy+r); x.lineTo(cx-r,cy); x.fill(); }; for(const [a,b] of [[64,64],[192,192]]){ dia(a,b,58,'#7f2335'); dia(a,b,40,'#c08a35'); dia(a,b,32,'#5a1424'); dia(a,b,12,'#d9a446'); } for(const [a,b] of [[192,64],[64,192]]){ dia(a,b,22,'#8d2b3c'); dia(a,b,9,'#c08a35'); } });
  flat(W,D,srgb(new T.CanvasTexture(carpet),W/3,D/3),0,0,cz);
  const tile=cv(256,256,(x)=>{ x.fillStyle='#e7cfa4'; x.fillRect(0,0,256,256); x.fillStyle='#dcc094'; x.fillRect(0,0,128,128); x.fillRect(128,128,128,128); });
  const aisle=(w,d,x,z)=>flat(w,d,srgb(new T.CanvasTexture(tile),w/2,d/2),x,.01,z);
  aisle(4.2,D-5.6,0,H.z0+1+(D-5.6)/2); aisle(W,14.6,0,H.z1+2.7);
  for(const s of [-1,1]) M.box(.12,.05,D-5.6,0xc08a35,s*2.16,.02,H.z0+1+(D-5.6)/2,{ink:0,c:.01});
  // 天井：格子と、並んだ丸い照明
  const ceil=cv(256,256,(x)=>{ x.fillStyle='#8a5a34'; x.fillRect(0,0,256,256); x.fillStyle='#5a3420'; x.fillRect(18,18,220,220); const g=x.createRadialGradient(128,128,20,128,128,108); g.addColorStop(0,'#ffcf8a'); g.addColorStop(.35,'#a8683a'); g.addColorStop(1,'#5a3420'); x.fillStyle=g; x.fillRect(22,22,212,212); x.fillStyle='#fff6dc'; x.beginPath(); x.arc(128,128,34,0,7); x.fill(); });
  flat(W,D,srgb(new T.CanvasTexture(ceil),W/3.25,D/3.25),0,H.h,cz,true);
  // 壁
  const wall=cv(256,256,(x)=>{ x.fillStyle='#7a2432'; x.fillRect(0,0,256,256); x.fillStyle='#8a2c3b'; x.fillRect(16,20,224,150); x.fillStyle='#4a2418'; x.fillRect(0,196,256,60); x.fillStyle='#c08a35'; x.fillRect(0,190,256,8); });
  const wm=(w,rep,x,z,ry)=>{ const m=new T.Mesh(new T.PlaneGeometry(w,H.h),new T.MeshBasicMaterial({map:srgb(new T.CanvasTexture(wall),rep,1)})); m.position.set(x,H.h/2,z); m.rotation.y=ry; S.add(m); };
  wm(W,6,0,H.z0,0); wm(D,9,H.x0,cz,Math.PI/2); wm(D,9,H.x1,cz,-Math.PI/2);

  // 文字と画面を1枚の絵にまとめる
  await document.fonts.load('20px "Dela Gothic One"',Object.values(SIGN).join('')+TI.machines.map(m=>m.name).join('')+Object.values(TI.AREAS).map(a=>a.name).join('')+'0123456789');
  const scr=await img('img/floor/screens.webp'), AW=2048, AH=2048, uv=(x,y,w,h)=>[x/AW,1-(y+h)/AH,(x+w)/AW,1-y/AH], at={};
  const atlas=cv(AW,AH,(x)=>{ x.drawImage(scr,0,0); ATLAS.forEach((k,i)=>at[k]=uv((i%8)*192+1,(i>>3)*236+1,190,234)); x.textAlign='center'; x.textBaseline='middle';
    const text=(k,t,X,Y,w,h,fg,bg)=>{ x.fillStyle=bg; x.fillRect(X,Y,w,h); let s=h*.66; x.font=`${s}px "Dela Gothic One"`; const tw=x.measureText(t).width; if(tw>w*.92){ s*=w*.92/tw; x.font=`${s}px "Dela Gothic One"`; } x.fillStyle=fg; x.fillText(t,X+w/2,Y+h*.54); at[k]=uv(X+1,Y+1,w-2,h-2); };
    ATLAS.forEach((k,i)=>text('n'+k,SIGN[k]||TI.machines.find(m=>m.id===k)?.name||k,(i%6)*340,960+(i/6|0)*70,336,66,'#fff',DARK[k[0]]));
    Object.entries(TI.AREAS).forEach(([k,a],i)=>text('a'+k,a.name,(i%3)*680,1400+(i/3|0)*140,676,136,'#fff',DARK[k]));
    for(let i=1;i<=4;i++) text('#'+i,i+'',(i-1)*130,1700,126,126,'#5a1e00','#ffd23f');
    x.fillStyle='#1c8a56'; x.fillRect(600,1700,300,196); x.strokeStyle='#ffd98a'; x.lineWidth=5; x.strokeRect(614,1714,272,168); x.fillStyle='#fff6e2'; for(let i=0;i<3;i++) x.fillRect(668+i*58,1766,42,62); at.felt=uv(601,1701,298,194); });
  const cut=(u,a,b,c,d)=>[u[0]+(u[2]-u[0])*a,u[1]+(u[3]-u[1])*b,u[0]+(u[2]-u[0])*c,u[1]+(u[3]-u[1])*d];

  // 台
  for(const u of F.UNITS){ const {a,x,z,w,d,h}=u, c=COL[a], f=z+d/2; M.shadow(w+.9,d+.9,x+.08,z+.08);
    if(a==='C'){ M.box(1.55,.75,1,0x5a3418,x,.375,z); M.box(1.75,.13,1.15,c,x,.81,z); M.pic(1.55,.98,at.felt,x,.882,z,true); M.box(1.55,1.2,.12,c,x,1.5,z-.55); M.pic(1.4,.8,cut(at[u.id],0,.32,1,.78),x,1.34,z-.48); M.pic(1.4,.26,at['n'+u.id],x,1.92,z-.48); continue; }
    const sh=h-1.02; M.box(w,h,d,c,x,h/2,z,{c:.07}); M.box(w*.98,.14,.5,0xffd98a,x,.72,f+.12,{c:.05}); M.box(w*.9,sh+.08,.02,INK,x,.86+sh/2,f+.005,{ink:0,c:.005}); M.pic(w*.84,sh,cut(at[u.id],0,a==='J'?0:Math.max(0,.5-sh/(w*.84)*.41),1,a==='J'?1:Math.min(1,.5+sh/(w*.84)*.41)),x,.86+sh/2,f+.02);
    M.box(w*1.06,.32,d*.7,c,x,h+.1,z+d*.14,{c:.05}); M.pic(w*.98,.25,at['n'+u.id],x,h+.1,z+d*.49+.004);
    if(u.id==='L07'){ M.box(.05,.4,.05,0x999999,x+w/2+.04,1.1,f+.1,{ink:.02,c:.01}); M.box(.2,.2,.2,0xe02020,x+w/2+.04,1.34,f+.1,{ink:.025,c:.07}); for(let i=-1;i<2;i++) M.box(.2,.06,.16,0xe02020,x+i*.3,.81,f+.16,{ink:.015,c:.02}); M.pic(.36,.36,at['#'+u.no],x-w*.28,.36,f+.004+.03); }
    else M.box(.26,.07,.2,0xff8a1a,x,.81,f+.16,{ink:.015,c:.03}); }
  // 区画の看板（天井からつる）
  const seen={}; for(const r of F.ROWS){ if(seen[r.a]) continue; seen[r.a]=1; const x=r.a==='J'?0:r.x-Math.sign(r.x)*1.4, w=r.a==='S'?3.4:2.7, y=5.35, z=r.z+(r.a==='J'?.6:-.2); M.box(w,.72,.16,COL[r.a],x,y,z); M.pic(w*.94,.56,at['a'+r.a],x,y,z+.09); for(const s of [-1,1]) M.box(.04,H.h-y-.4,.04,INK,x+s*w*.4,(H.h+y+.4)/2,z,{ink:0,c:.005}); }

  S.add(new T.Mesh(M.solid(),new T.MeshToonMaterial({vertexColors:true,gradientMap:ramp})), new T.Mesh(M.ink(),new T.MeshBasicMaterial({color:INK})), new T.Mesh(M.tex(),new T.MeshBasicMaterial({map:srgb(new T.CanvasTexture(atlas))})));
  const blur=new T.CanvasTexture(cv(128,128,(x)=>{ x.filter='blur(11px)'; x.fillStyle='rgba(20,4,8,.72)'; x.fillRect(24,24,80,80); })); const shMat=new T.MeshBasicMaterial({map:blur,transparent:true,depthWrite:false}); const sm=new T.Mesh(M.shade(),shMat); sm.renderOrder=1; S.add(sm);

  // たい焼き：まあちゃんの平らな絵のまま。カメラは向きを変えないので、いつも正面を向く
  const cache={}; async function fish(k,h){ const t=cache[k]||(cache[k]=srgb(new T.Texture(await img(IMG(k))))); t.needsUpdate=true; const g=new T.Group(), m=new T.Mesh(new T.PlaneGeometry(h,h),new T.MeshBasicMaterial({map:t,alphaTest:.5,side:T.DoubleSide})); m.position.y=h*.46; const s=new T.Mesh(new T.PlaneGeometry(h*1.05,h*.6),shMat); s.rotation.x=-Math.PI/2; s.position.y=.03; s.renderOrder=2; g.add(s,m); g.body=m; g.h=h; S.add(g); return g; }
  // いま遊べる台の光る枠
  const pick=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xffe14a,side:T.BackSide,fog:false})); pick.visible=false; S.add(pick);
  const ring=new T.Mesh(new T.RingGeometry(.5,.62,40),new T.MeshBasicMaterial({color:0xffe14a})); ring.rotation.x=-Math.PI/2; ring.position.y=.028; S.add(ring);
  // 店の人が開けている台の扉
  const door=new T.Group(); S.add(door); door.visible=false; { const K=maker(T); K.box(1.08,1.16,.06,0x1a1210,0,0,0,{ink:0,c:.01}); K.box(.34,.28,.05,0x9aa3ad,-.24,.28,.04,{ink:0,c:.02}); K.box(.34,.28,.05,0xffd98a,.22,.3,.04,{ink:0,c:.02}); K.box(.5,.3,.05,0x5fae6a,0,-.2,.04,{ink:0,c:.02}); const a=new T.Mesh(K.solid(),new T.MeshBasicMaterial({vertexColors:true})); const L=maker(T); L.box(1.12,1.22,.08,COL.L,.56,0,0); const b=new T.Group(); b.add(new T.Mesh(L.solid(),new T.MeshToonMaterial({vertexColors:true,gradientMap:ramp})),new T.Mesh(L.ink(),new T.MeshBasicMaterial({color:INK}))); b.position.set(-.56,0,.05); b.rotation.y=-1.9; door.add(a,b); }
  const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}); R.setPixelRatio(Math.min(2,devicePixelRatio||1));
  const cam=new T.PerspectiveCamera(58,1,.3,90);
  // さっき開けた人の札
  const badge={}; async function tag(k,face){ const u=F.UNITS.find(q=>q.key===k); let b=badge[k]; if(b){ S.remove(b); delete badge[k]; } if(!face) return; b=new T.Group(); const c=new T.Mesh(new T.CircleGeometry(.34,28),new T.MeshBasicMaterial({color:0xfff6e2})), o=new T.Mesh(new T.CircleGeometry(.375,28),new T.MeshBasicMaterial({color:INK})); const t=cache[face]||(cache[face]=srgb(new T.Texture(await img(IMG(face))))); t.needsUpdate=true; const p=new T.Mesh(new T.PlaneGeometry(.58,.58),new T.MeshBasicMaterial({map:t,alphaTest:.5})); o.position.z=-.01; p.position.z=.01; b.add(o,c,p); b.position.set(u.x,u.h+.66,u.z+.12); S.add(b); badge[k]=b; }
  return {S,R,cam,fish,pick,ring,door,tag,size(w,h){ R.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); },
    look(p){ cam.position.set(p.x*.95,5.3,p.z+9); cam.lookAt(p.x*.95,.72,p.z-3); },
    mark(u){ pick.visible=!!u; if(u){ const h=u.a==='C'?2.15:u.h+.28; pick.scale.set(u.w+.3,h+.14,u.d+.2); pick.position.set(u.x,h/2,u.z-.05); } },
    open(u){ door.visible=!!u; if(u) door.position.set(u.x,1.45,u.z+u.d/2+.04); },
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
let V=null, building=null, raf=0, root=null, me=null, men={}, p=null, cur=null, face=1, act=null, stick=[0,0], keys=new Set(), last=0, bob=0;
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
  const cv=$f(el,'canvas'); const v=await build(T,cv), a=await v.fish('t37',1.15), c=await v.fish(SETTEI.WHO.c.img,1.3), b=await v.fish(SETTEI.WHO.b.img,1.6);
  if(root!==el){ v.free(); return; }
  V=v; me=a; men={c,b}; men.c.p={x:0,z:2};
  cv.addEventListener('webglcontextlost',e=>{ e.preventDefault(); if(my!==el) return; const on=root===el; drop(); if(on) setTimeout(()=>{ if(document.body.dataset.view==='floor'&&!root) goFloor(); },400); });
  $f(el,'.wait').remove(); $f(el,'.ui').hidden=false; bind(); enter();
}
function enter(){
  const s=TI.S.floor; p=s&&Number.isFinite(s.x)&&!FLOOR.hit(s.x,s.z)?{x:s.x,z:s.z}:{...FLOOR.START};
  men.c.to=null; men.b.p=men.b.out=null; men.b.visible=false; act=null; V.open(null); stick=[0,0]; keys.clear(); $f(root,'.pad i').style.transform='';
  for(let i=0;i<4;i++){ const a=SETTEI.ago(SET(),i); V.tag('L07-'+(i+1),a&&a.who.img); }
  addEventListener('resize',size); addEventListener('keydown',kd); addEventListener('keyup',ku);
  size(); mark(true); last=performance.now(); cancelAnimationFrame(raf); loop(last);
}
function hide(){ if(!root) return; cancelAnimationFrame(raf); raf=0; if(p){ TI.S.floor={x:+p.x.toFixed(2),z:+p.z.toFixed(2)}; TI.save(); }
  removeEventListener('resize',size); removeEventListener('keydown',kd); removeEventListener('keyup',ku); if(root) root.remove(); if(!V) my=null; root=null; act=null; }
function drop(){ hide(); const v=V; V=null; my=null; if(v) v.free(); }
function size(){ if(V) V.size(innerWidth,innerHeight); }
/* 店の人：番が来たら台まで歩き、鍵を開けて（ここで設定が変わる）、閉めて離れる。店員はふだん通路を見回り、店長は開けるときだけ入ってくる */
const SPOTS=[[0,2],[-2.2,1.8],[2.2,7.2],[-3,-4.4],[3,-4.4],[0,-10.4],[0,9]];
function go(m,t,sp,dt){ const dx=t.x-m.p.x, dz=t.z-m.p.z, d=Math.hypot(dx,dz); if(d<=sp*dt+1e-4){ m.p.x=t.x; m.p.z=t.z; return true; } m.p.x+=dx/d*sp*dt; m.p.z+=dz/d*sp*dt; if(Math.abs(dx)>.05) m.body.scale.x=dx>0?-1:1; m.walk=true; return false; }
// 列にぶつからないよう、いったん通路に出てから横へ動く
function route(from,to){ const a=[]; const la=z=>[7.4,1.6,-4.4,-10.4,-15].reduce((b,v)=>Math.abs(v-z)<Math.abs(b-z)?v:b,14); if(Math.abs(from.z-to.z)>1){ a.push({x:from.x,z:la(from.z)},{x:0,z:la(from.z)},{x:0,z:to.z}); } a.push(to); return a; }
function finishVisit(){ const d=SETTEI.take(SET(),act.k,-1); TI.save(); return d; }
function staff(dt){
  const s=SET(); men.c.walk=men.b.walk=false;
  if(!act&&s.due.length){ const k=s.due[0].k, m=men[k]; if(k==='b'&&!m.p){ m.p={x:0,z:15.8}; m.visible=true; } const peek=JSON.parse(JSON.stringify(s)), i=SETTEI.take(peek,k,-1).i, u=unitOf(i), f=FLOOR.front(u); act={k,i,u,st:'go',path:route(m.p,{x:f.x+.55,z:f.z}),t:0,done:false}; }
  if(act){ const m=men[act.k]; if(act.st==='go'){ if(go(m,act.path[0],act.k==='b'?3.6:3.4,dt)){ act.path.shift(); if(!act.path.length){ act.st='open'; act.t=0; finishVisit(); act.done=true; m.body.scale.x=1; V.open(act.u); V.tag(act.u.key,null); Snd.tone(520,.05,'square',.03); mark(true); } } }
    else if(act.st==='open'){ act.t+=dt; if(act.t>2.6){ V.open(null); V.tag(act.u.key,SETTEI.WHO[act.k].img); Snd.tone(300,.06,'square',.03); m.to=null; if(act.k==='b'){ m.out=route(m.p,{x:0,z:15.8}); } act=null; mark(true); } } }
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
  const g={}; F.UNITS.forEach(u=>{ const b=g[u.a]=g[u.a]||[1e9,1e9,-1e9,-1e9]; b[0]=Math.min(b[0],u.x-u.w/2); b[1]=Math.min(b[1],u.z-u.d/2); b[2]=Math.max(b[2],u.x+u.w/2); b[3]=Math.max(b[3],u.z+u.d/2); });
  const a=$('#ask'); a.innerHTML=''; const d=h(`<div class="dlg"><div class="fmap"><svg viewBox="0 0 260 ${Z(H.z1)}"><rect width="260" height="${Z(H.z1)}" rx="10" fill="#4a1622"/><rect x="109" y="24" width="42" height="${Z(H.z1)-24}" fill="#d9bf90"/><rect y="${Z(H.z1)-46}" width="260" height="46" fill="#d9bf90"/>${Object.entries(g).map(([k,b])=>{ const x=X(b[0])-5,y=Z(b[1])-6,w=X(b[2])-x+5,hh=Math.max(34,Z(b[3])-y+6), n=TI.AREAS[k].name; return `<g data-go="${k}"><rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="8" fill="${col[k]}"/><text x="${x+w/2}" y="${y+hh/2}" font-size="${Math.min(17,(w-8)/n.length)}">${n}</text></g>`; }).join('')}<circle cx="${X(p.x)}" cy="${Z(p.z)}" r="7" fill="#ffd23f" stroke="#24140f" stroke-width="2.5"/></svg></div><div class="btns two"><button class="pill dark" data-l>一覧</button><button class="pill dark" data-k>記録帳</button></div><div class="btns"><button class="pill" data-x>とじる</button></div></div>`);
  const close=()=>{ Snd.click(); a.classList.remove('show'); };
  d.querySelectorAll('[data-go]').forEach(e=>e.onclick=()=>{ close(); const s=F.SPOT[e.dataset.go]; p={...s}; mark(true); });
  $f(d,'[data-x]').onclick=close; $f(d,'[data-l]').onclick=()=>{ close(); renderIsland(); }; $f(d,'[data-k]').onclick=()=>{ close(); showLedger(); };
  a.appendChild(d); a.classList.add('show'); }
window.Floor3D={load,show,hide,drop,get on(){ return !!root; },dev:()=>({V,p,men,act,cur,me,tickFrame,set(o){ Object.assign(p,o); mark(true); },stop(){ cancelAnimationFrame(raf); raf=0; }})};
})();
