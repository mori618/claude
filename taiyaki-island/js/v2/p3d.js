/* 3Dのメダルプッシャー「真珠の入り江」
   2026-12-29 森さん「直接狙えるなら意味無いでしょ」「メダルゲームの台も小さい」「画面の構造から見直して」→ 二段の台に作り直した（案1）。「貝殻開いたり閉まったりするようにしたら楽しいのでは」→ 坂の貝が順番に開く。
   12-29「レールじゃなくて、メダル射出パターンにしよか」「右下から、山なりにメダルを発射する」→ 投入口は手前の右の角の発射口。「なんか回す感じの動かし方がいい」→ 向きはダイヤルで変える。
   発射口から上の段へメダルを飛ばす → 上の段の山が押され、ふちからあふれる → 坂をすべる → 開いている貝に入るとスロット、入らなければ下の段へ → 下の段の山が押されて、手前に落ちた分がもらえる。
   遊びのしくみは js/logic/p3game.js、物理は js/logic/p3sim.js（Rapier）、描画は three.js。ライブラリは台を開いたときに初めて読み込み、離れたら片付ける。 */
(function(){
const COST=50, BASE=document.currentScript.src.replace(/v2\/p3d\.js.*$/,'vendor/');
let libs=null;
const load=()=>libs||(libs=Promise.all([import(BASE+'three.module.min.js'),import(BASE+'rapier3d.es.js').then(async m=>{ const R=m.default||m; await R.init(); return R; })])
  .then(([T,R])=>({T,R})).catch(e=>{ libs=null; throw e; }));
v2css('p3dCss',`
body.p3full #nav,body.p3full #bottom,body.p3full #bankBox{display:none}
body.p3full #bg{background:#0a3b45}body.p3full #bgPattern{display:none}
body.p3full #top{position:relative;z-index:3;justify-content:space-between;gap:8px}
body.p3full #top .iconBtn{order:0;width:44px;height:44px;min-width:0;padding:0;font-size:0;gap:0;border-radius:50%;background:#06282acc;box-shadow:none;color:#fff}body.p3full #top .iconBtn svg{width:22px;height:22px;stroke-width:2.2}
body.p3full #homeBtn{margin-right:52px}
body.p3full #ankoBox{flex:none;display:flex;align-items:center;gap:6px;height:44px;padding:0 16px 0 10px;border:none;border-radius:22px;background:#06282acc;box-shadow:none}
body.p3full #ankoBox .lb{font-size:0;gap:0}body.p3full #ankoBox .lb img{width:30px}body.p3full #ankoBox .v{font-size:22px;line-height:1}body.p3full #ankoBox .v,body.p3full #ankoBox.up .v,body.p3full #ankoBox.down .v{color:var(--gold);text-shadow:none}
body.p3full #sndBtn{margin-left:0}
body.p3full #stage{position:static;margin-top:0}
.p3d{position:static;gap:0}
.p3d .v3{position:fixed;inset:0;z-index:0}
.p3d .v3>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.p3d .wait{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font-weight:800;font-size:15px;color:#cff7f2}
.p3d .wait[hidden]{display:none}
.p3d .slot{position:relative;z-index:2;flex:none;width:276px;max-width:78vw;margin-top:6px}
.p3d .reels{display:block;width:100%;height:62px}
.p3d .q{display:flex;justify-content:center;gap:5px;height:9px;margin-top:5px}
.p3d .q i{width:9px;height:9px;border-radius:50%;background:#2a6b76}.p3d .q i.on{background:#ffd23f}
.p3d .area{flex:1;min-height:0;width:100%;pointer-events:none}
.p3d .spark{position:fixed;z-index:4;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:#ffd23f;box-shadow:inset 0 0 0 2px #b8780f;pointer-events:none}
.p3d .sum{position:absolute;z-index:2;transform:translate(-50%,-50%) scale(var(--k,1));font-family:"Dela Gothic One";font-size:26px;line-height:1;white-space:nowrap;color:var(--gold);-webkit-text-stroke:6px #3a1400;paint-order:stroke fill;pointer-events:none;opacity:0;transition:transform .14s cubic-bezier(.2,1.8,.4,1),opacity .12s}
.p3d .sum.on{opacity:1}
.p3d .hit{position:absolute;z-index:3;transform:translate(-50%,-50%);font-family:"Dela Gothic One";font-size:40px;line-height:1;white-space:nowrap;color:#fff;-webkit-text-stroke:8px #c01838;paint-order:stroke fill;pointer-events:none;animation:p3hit 1.5s both}
@keyframes p3hit{0%{transform:translate(-50%,-50%) scale(.3)}12%{transform:translate(-50%,-50%) scale(1.15)}20%,85%{transform:translate(-50%,-50%);opacity:1}100%{transform:translate(-50%,-50%);opacity:0}}
.p3d .turn{position:relative;z-index:2;flex:none;display:flex;align-items:center;gap:14px;width:100%;height:118px;margin-bottom:6px}
.p3d .dial{position:relative;flex:none;height:100%;aspect-ratio:138/118;touch-action:none;cursor:grab}.p3d .dial::before{content:"";position:absolute;inset:-16px -12px -20px -8px}.p3d .dial:active{cursor:grabbing}
.p3d .dial svg{display:block;width:100%;height:100%;overflow:visible}
.p3d .go{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:10px;height:74px;border:none;border-radius:16px;background:#ffb81f;color:#3a1400;font:400 20px/1 "Dela Gothic One","M PLUS Rounded 1c";touch-action:none}
.p3d .go img{width:28px;margin-right:-6px}.p3d .go:active{background:#f0a400}.p3d .go:disabled{opacity:.5}
@media(max-height:700px){.p3d .turn{height:102px;margin-bottom:2px}.p3d .go{height:66px}.p3d .reels{height:52px}.p3d .slot{margin-top:4px;width:236px}}
@media(max-height:600px){body.p3full #top .iconBtn{width:38px;height:38px}body.p3full #ankoBox{height:38px}.p3d .reels{height:42px}.p3d .slot{width:196px}.p3d .turn{height:98px}.p3d .go{height:60px}}
@media(max-width:350px){body.p3full #homeBtn{margin-right:0}body.p3full #ankoBox .v{font-size:19px}}
`);

const FACE={tai:'t02',anko:'t21',heart:'t08',sun:'t30',step:'t23'}, CARD={tai:'#fff3dc',anko:'#cfe6ff',heart:'#ffe1ea',sun:'#d8283f',step:'#b9aca0'};   // 絵と、絵ごとの地の色（似た絵を見分けやすく）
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

/* スロットの3つの窓。1本に印の列を並べて、下へ流す */
function reelView(cv,imgs){
  const x=cv.getContext('2d'), S=P3Game.SYMS, strip=[0,1,2].map(j=>Array.from({length:12},(_,i)=>S[(i*(j*2+1)+j*2)%S.length])); let W=0,H=0,d=1, flash=0;
  const size=()=>{ d=Math.min(2,devicePixelRatio||1); W=cv.clientWidth; H=cv.clientHeight; cv.width=W*d; cv.height=H*d; };
  const NUM=P3Game.WIN, sym=(k,cx,cy,s,w,hit,sp)=>{ x.fillStyle=hit?'#ffe27a':CARD[k]; x.fillRect(cx-w/2,cy-s*.547,w,s*1.094); if(imgs[k].complete) x.drawImage(imgs[k],cx-s/2,cy-s/2,s,s);
    if(!sp&&NUM[k]){ x.font=Math.round(s*.29)+'px "Dela Gothic One"'; x.textAlign='right'; x.lineJoin='round'; x.lineWidth=4; x.strokeStyle='#5a0a1c'; x.fillStyle='#fff'; const tx=NUM[k]+'枚'; x.strokeText(tx,cx+w/2-3,cy+s*.5-3); x.fillText(tx,cx+w/2-3,cy+s*.5-3); } };
  let still=['tai','anko','heart'];
  return {
    /* c: 今のスロット {r,t,len,k}。なければ前の絵のまま。q: 待っている回数 */
    draw(c,q){
      if(W!==cv.clientWidth||!W) size(); x.setTransform(d,0,0,d,0,0); x.clearRect(0,0,W,H);
      const g=4, w=(W-g*2)/3, L=c?c.len||9:0, at=c?[L*.34,L*.6>.8?.8:L*.6,L]:[], win=c&&c.k&&c.t>=L; if(c&&c.t>=L) still=c.r;
      for(let j=0;j<3;j++){ const X=j*(w+g); x.save(); x.beginPath(); x.roundRect(X,0,w,H,7); x.fillStyle=win&&Math.floor(c.t*12)%2?'#ffe27a':'#fffaf0'; x.fill(); x.clip();
        if(c&&c.t<at[j]){ const left=at[j]-c.t, slow=j===2&&c.r[0]===c.r[1]&&c.t>at[1], sp=(j===2&&c.r[0]===c.r[1]&&c.t>at[1])?5+left*3:15, pos=left<.18?left/.18*.9:c.t*sp, n=Math.floor(pos), f=pos-n;
            const a=left<.18?(i=>i===0?c.r[j]:strip[j][i%12]):(i=>strip[j][(n+i)%12]); const o=left<.18?-pos*H:f*H-H; 
            if(left<.18){ sym(c.r[j],X+w/2,H/2-left/.18*H*.9,H*.96,w); sym(strip[j][3],X+w/2,H/2+H*1.05-left/.18*H*.9,H*.96,w); }
            else for(let i=0;i<3;i++) sym(strip[j][(99-n+i)%12],X+w/2,H/2+(i-1)*H*1.05+f*H*1.05,H*.96,w,0,1); if(!slow){ x.fillStyle='#fffaf099'; x.fillRect(X,0,w,H); } }
        else sym(c?c.r[j]:still[j],X+w/2,H/2,H*.96,w,win&&Math.floor(c.t*12)%2);
        x.restore();
        if(c&&j===2&&c.t<L&&c.t>at[1]&&c.r[0]===c.r[1]){ x.strokeStyle='#ffd23f'; x.lineWidth=3; x.beginPath(); x.roundRect(X+1.5,1.5,w-3,H-3,6); x.stroke(); } }
    } };
}


/* 3Dの画面。sim を描くだけ。area=盤を収める場所（DOM） */
function view(T,box,area,P,C,coinImg,sim0){
  const cv=document.createElement('canvas'); box.prepend(cv);
  const r=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
  r.shadowMap.enabled=true; r.shadowMap.type=T.PCFSoftShadowMap; r.toneMapping=T.ACESFilmicToneMapping; r.toneMappingExposure=1;
  r.localClippingEnabled=true; const sc=new T.Scene(), trash=[]; const keep=x=>(trash.push(x),x);
  sc.background=new T.Color(C.back);
  const mat=(color,o={})=>keep(new T.MeshStandardMaterial({color,roughness:.5,metalness:0,envMapIntensity:.35,...o}));
  const geo=(w,h,d)=>keep(new T.BoxGeometry(w,h,d));
  const put=(g,m,x,y,z,sh=1,to=sc)=>{ const o=new T.Mesh(g,m); o.position.set(x,y,z); o.receiveShadow=true; o.castShadow=!!(sh&2); to.add(o); return o; };
  // 金の映りこみ用の部屋（上に明るい面、まわりは暗め）
  { const rm=new T.Scene(), g=new T.BoxGeometry(1,1,1), ms=[];
    const pl=(c,i,x,y,z,a,b,d)=>{ const m=new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}); ms.push(m); const o=new T.Mesh(g,m); o.position.set(x,y,z); o.scale.set(a,b,d); rm.add(o); };
    pl('#6a4a28',.8,0,0,0,20,14,20); pl('#ffffff',2.6,0,6.4,-1,9,.2,4); pl('#ffe9b0',6,-6,6.2,4,2,.2,8); pl('#ffe9b0',6,6,6.2,4,2,.2,8); pl('#ffdca0',2,0,3,9.6,14,4,.2); pl('#2a7a80',1.6,0,1,-9.6,16,8,.2);
    const pm=new T.PMREMGenerator(r), rt=pm.fromScene(rm,.02); sc.environment=rt.texture; keep(rt); pm.dispose(); g.dispose(); ms.forEach(m=>m.dispose()); }
  const sun=new T.DirectionalLight('#fff4e0',2.5); sun.position.set(-6,18,4); sun.target.position.set(0,0,-6); sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536); Object.assign(sun.shadow.camera,{left:-9,right:9,top:11,bottom:-9,near:2,far:36}); sun.shadow.bias=-.0006; sun.shadow.normalBias=.03; sc.add(sun,sun.target);
  sc.add(new T.HemisphereLight('#ffffff',C.back,.55));
  const W=P.W, a=P.ANG, gold=mat('#ffc53a',{metalness:.75,roughness:.32,envMapIntensity:1.25}), red=mat(C.face), dark=keep(new T.MeshBasicMaterial({color:'#02090b'})), cos=Math.cos(a), sin=Math.sin(a), RZ=P.ZU+cos*P.SL, RY=P.YU-sin*P.SL;
  const sl=(x,d,h=0)=>[x,P.YU-sin*d+cos*h,P.ZU+cos*d+sin*h];
  put(geo(W*2,2,9),mat(C.floor),0,-1,-4.5); put(geo(W*2,.1,.12),gold,0,-.04,-.05);
  // 動く台: 上の段・坂・下の段を押す赤い面
  const pf=new T.Group(); sc.add(pf);
  put(geo(W*2-.03,.3,8),mat(C.pusher,{clippingPlanes:[new T.Plane(new T.Vector3(0,0,1),-P.BACK)]}),0,P.YU-.15,P.ZU-4,1,pf); put(geo(W*2-.03,.12,.1),gold,0,P.YU-.055,P.ZU-.02,1,pf);
  { const sh=new T.Shape(); sh.moveTo(-W+.015,0); sh.lineTo(W-.015,0); sh.lineTo(W-.015,-P.SL); sh.lineTo(-W+.015,-P.SL); sh.closePath(); for(const x of P.SX){ const h=new T.Path(); h.absellipse(x,-P.SD,P.SRX*.98,P.SRZ*.98,0,Math.PI*2); sh.holes.push(h); }      // 貝の口は本当の穴にして、入ったメダルが中へ落ちるのを見せる
    const o=put(keep(new T.ShapeGeometry(sh,24)),mat(C.slope,{roughness:.6}),...sl(0,0,0),1,pf); o.rotation.x=a-Math.PI/2; }
  put(geo(W*2-.03,RY+.02,.3),red,0,RY/2,RZ-.15,1,pf);
  // 奥の動かない壁と、横の仕切り
  put(geo(W*2+.4,2,.3),mat(C.wall,{roughness:.8}),0,P.YU+1,P.BACK-.15,1); put(geo(W*2+.5,.14,.36),gold,0,P.YU+2.05,P.BACK-.15,2);
  const glass=mat('#bff5f0',{transparent:true,opacity:.16,depthWrite:false}), zs=P.ZU-.2, l1=P.OPEN+7.6, l2=zs-P.BACK;
  for(const s of [-1,1]){ put(geo(.12,1.4,l1),glass,s*(W+.08),.7,P.OPEN-l1/2,0); put(geo(.2,.18,l1),gold,s*(W+.1),1.4,P.OPEN-l1/2,2); put(geo(.2,1.5,.2),gold,s*(W+.1),.7,P.OPEN,2);
    put(geo(.12,1.4,l2),glass,s*(W+.08),P.YU+.7,zs-l2/2,0); put(geo(.2,.18,l2),gold,s*(W+.1),P.YU+1.4,zs-l2/2,2); }
  // 受け皿と、横のみぞ。みぞへ落ちた分はもらえないので、底の見えない暗い穴にする
  const tz=P.TRAYZ, tray=mat(C.tray,{roughness:.7}), G=P.GUT;
  put(geo(W*2,.2,tz),tray,0,P.TRAY-.1,tz/2); put(geo(W*2+.6,1.1,.3),gold,0,P.TRAY-.1,tz+.15,2); for(const s of [-1,1]) put(geo(.16,1,tz),gold,s*(W+.02),P.TRAY+.1,tz/2,2);
  for(const s of [-1,1]){ const L=tz-P.OPEN; put(geo(G,.02,L),dark,s*(W+G/2),P.TRAY,P.OPEN+L/2,0); put(geo(.02,1.2,-P.OPEN),dark,s*(W+.012),-.62,P.OPEN/2,0); put(geo(.14,1.3,L),mat('#0e5a60'),s*(W+G+.07),-.5,P.OPEN+L/2,1); put(geo(.18,.12,L),gold,s*(W+G+.07),.18,P.OPEN+L/2,2); put(geo(G+.2,1.3,.14),mat('#0e5a60'),s*(W+G/2+.1),-.5,tz+.07,1); put(geo(G+.26,.12,.18),gold,s*(W+G/2+.1),.18,tz+.07,2); }
  // 当たりのメダルが出る左右の口
  for(const s of [-1,1]){ const z=P.PAYZ, y=P.PAYY; for(const t of [-1,1]){ put(geo(.34,.1,1.7),gold,s*(W+.02),y+t*.45,z,2); put(geo(.34,1,.1),gold,s*(W+.02),y,z+t*.8,2); } put(geo(.04,.8,1.5),dark,s*(W+.17),y,z,0); }
  // 貝。閉じたふたは坂の上の低いお椀、開くと手前へ倒れて受け口が出る。当たり判定（p3sim.js の dome と lid）と同じ大きさ
  const bw=P.SRX+P.RIM, bl=(P.SRZ+P.RIM)*2, halfG=inn=>{ const g=keep(new T.SphereGeometry(1,40,12,0,Math.PI*2,0,Math.PI/2)), p=g.attributes.position;
    for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i), an=Math.atan2(x,1.03-z), k=inn?.94:1+.05*Math.cos(an*15)*(1-y*.6); p.setXYZ(i,x*k*bw,y*k*(P.SH+.03)+(inn?-.01:0),(z*k-1)*bl/2); } g.computeVertexNormals(); return g; };
  const gO=halfG(0), gI=halfG(1), cOut=mat(C.clam,{side:T.DoubleSide}), cIn=mat('#fff0f2',{roughness:.3,envMapIntensity:.7,side:T.DoubleSide}), deep=mat('#5e1a30',{roughness:.9}), bowl=keep(new T.CylinderGeometry(1,.8,1.1,36,1,true).translate(0,-.55,0)), floor=keep(new T.CircleGeometry(.82,36).rotateX(-Math.PI/2).translate(0,-1.08,0)), ring=keep(new T.RingGeometry(.96,1.07,120,1)); { const p=ring.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), l=Math.hypot(x,y); if(l>1.03){ const k=1+.035*Math.cos(Math.atan2(x,y)*15); p.setXY(i,x*k,y*k); } } }
  const shells=P.SX.map(x=>{ const g=new T.Group(); pf.add(g); g.position.set(...sl(x,P.SD,.015)); g.rotation.x=a;
    const m=mat('#c9607c',{roughness:.9,side:T.BackSide,emissive:'#ffc020',emissiveIntensity:0}), d=put(bowl,m,0,0,0,1,g); d.scale.set(P.SRX,1,P.SRZ); put(floor,deep,0,0,0,1,g).scale.set(P.SRX,1,P.SRZ); const e=put(ring,cIn,0,.012,0,1,g); e.rotation.x=-Math.PI/2; e.scale.set(P.SRX,P.SRZ,1);
    const lid=new T.Group(); lid.position.set(0,.05,bl/2); g.add(lid); put(gO,cOut,0,0,0,2,lid); put(gI,cIn,0,0,0,0,lid); return {lid,g,bite:0,m}; });
  // 発射口。手前の右の角の柱に載り、狙う所へ首を振る。上のあいたみぞで、次のメダルが並んで見える
  const steel=mat('#c3d0d6',{metalness:.35,roughness:.38,envMapIntensity:.8}), gun=new T.Group(), gw=P.R*2+.06, gl=P.GL+.5; sc.add(gun); gun.position.set(P.GX,P.GY,P.GZ); gun.rotation.order='YXZ';
  put(geo(gw+.1,.06,gl),mat('#6f828b',{metalness:.35,roughness:.5,envMapIntensity:.6}),0,-.14,.5-gl/2,2,gun); for(const t of [-1,1]) put(geo(.05,.34,gl),steel,t*(gw/2+.025),.03,.5-gl/2,2,gun); put(geo(gw+.16,.12,.14),gold,0,-.2,-P.GL+.07,2,gun); for(const t of [-1,1]) put(geo(.08,.44,.14),gold,t*(gw/2+.04),.02,-P.GL+.07,2,gun);
  put(keep(new T.CylinderGeometry(.16,.16,gw+.16,20).rotateZ(Math.PI/2)),gold,0,-.32,0,2,gun);
  { const y0=-.4, y1=P.GY-.2; put(keep(new T.CylinderGeometry(.2,.24,y1-y0,28)),gold,P.W+P.GUT/2,(y0+y1)/2,P.GZ,2); }
  // メダル。ふちが丸い1つの形を何枚も描く
  const [ca,cb]=coinArt(coinImg), ct=keep(new T.CanvasTexture(ca)), bt=keep(new T.CanvasTexture(cb)); ct.colorSpace=T.SRGBColorSpace; ct.anisotropy=8; bt.anisotropy=4;
  const R=P.R, H=P.H/2, pr=[[.001,H-.014],[R*.78,H-.014],[R*.83,H],[R*.93,H],[R,H-.03],[R,-H+.03],[R*.93,-H],[R*.83,-H],[R*.78,-H+.014],[.001,-H+.014]].map(a=>new T.Vector2(a[0],a[1]));
  const cg=keep(new T.LatheGeometry(pr.reverse(),24)); { const p=cg.attributes.position, uv=cg.attributes.uv; for(let i=0;i<p.count;i++) uv.setXY(i,.5+p.getX(i)/R*.485,.5-p.getZ(i)/R*.485*(p.getY(i)>0?1:-1)); }
  const cm=keep(new T.MeshStandardMaterial({map:ct,bumpMap:bt,bumpScale:1.4,metalness:.7,roughness:.27,envMapIntensity:1.35})), MAXI=P.MAX+200, im=new T.InstancedMesh(cg,cm,MAXI);
  im.castShadow=im.receiveShadow=true; im.frustumCulled=false; im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.count=0; sc.add(im);
  const M=new T.Matrix4(), V=new T.Vector3(), Q=new T.Quaternion(), S1=new T.Vector3(1,1,1), Q2=new T.Quaternion(), XA=new T.Vector3(1,0,0), CO=new T.Color();
  const cam=new T.PerspectiveCamera(26,1,1,90), home=new T.Vector3(), mid=new T.Vector3(0,.8,-5.5); let dpr=Math.min(2,devicePixelRatio||1), w=0, h=0, shk=0, gt=0;
  const pts=[]; for(const s of [-1,1]) pts.push([s*(W+.3),P.TRAY-.6,tz+.3],[s*(W+G+.15),.2,tz+.1],[s*(W+G+.15),.2,P.OPEN],[s*(W+.2),1.45,P.OPEN],[s*(W+.2),P.YU+1.5,zs],[s*W,P.YU+2.3,P.BACK],[s*W,P.YU+2.93,P.BACK+.5]);
  /* 盤が area の中に収まるようにカメラを置く。幅いっぱいを先に決め、縦の余りは見下ろす角度で合わせる */
  function fit(){
    const nw=box.clientWidth, nh=box.clientHeight; if(!nw||!nh) return; w=nw; h=nh; r.setPixelRatio(dpr); r.setSize(w,h,false); cam.aspect=w/h;
    const b=box.getBoundingClientRect(), e=area.getBoundingClientRect(), y0=e.top-b.top+3, y1=e.bottom-b.top-1, aw=Math.min(e.width+16,nw), half=aw/nw*.99, tall=(y1-y0)/nh;
    const place=(an,d)=>{ cam.position.set(0,Math.sin(an),Math.cos(an)).multiplyScalar(d).add(mid); cam.lookAt(mid); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); let x=0,a0=9,a1=-9; for(const p of pts){ V.set(...p).project(cam); x=Math.max(x,Math.abs(V.x)); a0=Math.min(a0,V.y); a1=Math.max(a1,V.y); } return [x,a0,a1]; };
    const best=an=>{ let lo=10,hi=110,o; for(let i=0;i<20;i++){ const d=(lo+hi)/2; o=place(an,d); o[0]>half?lo=d:hi=d; } return [hi,...place(an,hi)]; };
    let a0=.58,a1=1.12,o; for(let i=0;i<12;i++){ const m=(a0+a1)/2; o=best(m); (o[3]-o[2])/2<tall?a0=m:a1=m; }
    if((o[3]-o[2])/2>tall*1.01){ let lo=o[0], hi=140; for(let i=0;i<18;i++){ const d=(lo+hi)/2, q=place(a0,d); (q[2]-q[1])/2>tall?lo=d:hi=d; } o=[hi,...place(a0,hi)]; }      // 背の低い画面では、縦に合わせて全体を小さくする
    cam.projectionMatrix.elements[9]=(o[2]+o[3])/2-(1-(y0+y1)/nh); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); home.copy(cam.position);
  }
  fit(); const ro=new ResizeObserver(fit); ro.observe(box); ro.observe(area);
  return {
    cv, fit, shake(v){ shk=Math.max(shk,v); }, at(x,y,z){ V.set(x,y,z).project(cam); return [(V.x*.5+.5)*w,(.5-V.y*.5)*h]; }, bite(k){ shells[k].bite=1; }, shellAt(k){ shells[k].g.getWorldPosition(V); return this.at(V.x,V.y,V.z); },
    draw(sim,aim){
      const off=sim.off(); pf.position.z=off; let k=0;
      for(const c of sim.coins){ if(k>=MAXI) break; const p=c.b.translation(), q=c.b.rotation(); if(c.out&&(c.out===3?p.y<P.YU-2.4:p.y<P.TRAY)) continue; V.set(p.x,p.y,p.z); Q.set(q.x,q.y,q.z,q.w);
        // はみ出したメダルは少しおじぎをさせて明るくする
        const o=c.out||c.loose||p.z<-.1?0:Math.min(1,(p.z+.1)/(P.LEDGE+.1)); if(o){ Q2.setFromAxisAngle(XA,o*(.24+.1*Math.sin(gt*22+p.x*9)*sim.push)); Q.premultiply(Q2); V.y-=.03*o; }
        const up=p.z<P.ZU+off+.2?P.YU:0, hi=c.out?.8:p.y>P.YU+1.6?1:Math.min(1,Math.max(0,p.y-up-.08)/1.1); CO.setRGB(.66+.5*hi,.56+.6*hi,.46+.62*hi).multiplyScalar(up===P.YU&&Math.abs(p.x-aim)<R*1.05?1.12:1); if(o) CO.addScalar(o*(.35+.25*Math.sin(gt*8)));      // 高く積もった所ほど明るい
        im.setColorAt(k,CO); im.setMatrixAt(k++,M.compose(V,Q,S1)); }
      { const o=sim.pose(sim.gun.x), c=(x,y,z,q)=>{ if(k>=MAXI) return; V.set(x,y,z); Q.set(q.x,q.y,q.z,q.w); CO.setScalar(1.15); im.setColorAt(k,CO); im.setMatrixAt(k++,M.compose(V,Q,S1)); };
        gun.rotation.y=o.yaw; gun.rotation.x=o.el; const up=sim.fly(o,0).q, d=R*2+.04, sl=Math.max(0,sim.gun.cd)/P.GAP*d;      // 1枚撃つと、次の1枚が先へすべり出る
        for(let n=0;n<3;n++){ const e=n*d+sl; if(e<gl-R*2) c(o.p[0]-o.f[0]*e,o.p[1]-o.f[1]*e,o.p[2]-o.f[2]*e,up); }
        for(const m of sim.gun.air){ const a=sim.fly(m.o,m.t); c(a.x,a.y,a.z,a.q); } }
      im.count=k; if(im.instanceColor) im.instanceColor.needsUpdate=true; im.instanceMatrix.needsUpdate=true; gt+=1/60;
      shells.forEach((s,i)=>{ const u=sim.open(i); s.lid.rotation.x=u*u*(3-2*u)*(Math.PI/2+P.LIDA); s.bite=Math.max(0,s.bite-.045); s.m.emissiveIntensity=s.bite*1.6; s.g.scale.setScalar(1+.12*Math.sin(Math.min(1,s.bite*2)*Math.PI)); });
      shk*=.88; cam.position.copy(home); if(shk>.004){ cam.position.x+=(Math.random()-.5)*shk; cam.position.y+=(Math.random()-.5)*shk; }
      r.render(sc,cam);
    },
    /* 重い端末では、描く細かさ→影の順に落とす */
    lighter(){ if(dpr>1.3){ dpr=1.25; fit(); return true; } if(r.shadowMap.enabled){ r.shadowMap.enabled=false; sc.traverse(o=>{ if(o.material) [].concat(o.material).forEach(m=>m.needsUpdate=true); }); return true; } return false; },
    info:()=>r.info,
    free(){ ro.disconnect(); trash.forEach(x=>x.dispose()); im.dispose(); sun.shadow.map&&sun.shadow.map.dispose(); r.dispose(); r.forceContextLoss(); cv.remove(); },
  };
}

function add(o){
  const ID=o.id, key='p8_'+ID, C={back:'#0a3b45',floor:'#137a80',pusher:'#2fbdb4',slope:'#ffe7b8',face:'#d8283f',wall:'#0e5a60',tray:'#a3182f',clam:'#ff8fa8',...o.colors};
  let st,sim,gm,vw,rl,imgs,raf=0,live=0,aim=0,cool=0,hold=0,acc=0,last=0,slow=0,nf=0,sum=0,sumT=0,go=null,qn=-1;
  const q=x=>st.querySelector(x);
  const save=()=>{ TI.S.last[key]=gm.state(); };
  const limit=()=>sim?sim.lim():4.67;
  /* 発射口の向きのダイヤル。左右に TURN 度ずつ回り、回した分だけ落とす所が動く（右へ回すと右）。上半分だけで端から端まで回せる */
  const TURN=90, DW=138, DH=118, DY=65, TR=62;      // DW・DH は絵の大きさ、DY は上から中心まで、TR は矢印の線の半径
  function setAim(v){ aim=Math.max(-limit(),Math.min(limit(),v)); TI.S.last[key+'x']=Math.round(aim*100)/100; if(sim) sim.aim(aim); q('[data-knob]')?.setAttribute('transform',`rotate(${(aim/limit()*TURN).toFixed(1)})`); }
  const arc=a=>[Math.sin(a*Math.PI/180)*TR,-Math.cos(a*Math.PI/180)*TR].map(n=>n.toFixed(1)).join(' '), tip=s=>`<path d="M-7 -6L0 0L-7 6" transform="translate(${arc(s*TURN)}) rotate(${s>0?TURN:180-TURN})"/>`;
  const DIAL=`<svg viewBox="${-DW/2} ${-DY} ${DW} ${DH}"><g></g></svg>`.replace('<g></g>',()=>{ let d=''; for(let i=0;i<=96;i++){ const a=i/96*Math.PI*2, r=49+2*Math.cos(a*16); d+=(i?'L':'M')+(Math.sin(a)*r).toFixed(2)+' '+(-Math.cos(a)*r).toFixed(2); }
    return `<g fill="none" stroke="#3fa8a0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" data-track><path d="M${arc(-TURN)}A${TR} ${TR} 0 0 1 ${arc(TURN)}"/>${tip(1)}${tip(-1)}</g><g data-knob><path d="${d}Z" fill="#d98f12"/><circle r="41" fill="#ffc23a"/><path d="M0 -36V-14" stroke="#6d3a00" stroke-width="9" stroke-linecap="round"/></g>`; });
  const how=()=>howTo(o.name,`ダイヤルを回すと、発射口の向きが変わります。メダルは山なりに飛んで、上の段に落ちます。<br>上の段からあふれたメダルが、坂をすべります。開いている貝に入ると、スロットが1回まわります。貝は左から順番に開きます。<br>
      そろうと、その枚数のメダルが下の段に出ます。<br>手前に落ちたメダルは、1枚${COST}あんこになります。両端に落ちた分はもらえません。<br><br>バージョン ${VERSION}`);
  /* 手持ちの桁が増えても上の並びが画面に収まるように、先に左のすきま、足りなければ数字の大きさを詰める。桁の数か画面の幅が変わったときだけ測る */
  let topN='', topO=null;
  function fitTop(force){
    const t=$('#top'), a=$('#homeBtn'), v=$('#ankoV'); if(!t||!v) return; const n=v.textContent.length+'/'+t.clientWidth; if(force!==true&&n===topN) return; topN=n;
    a.style.marginRight=v.style.fontSize=''; let o=t.scrollWidth-t.clientWidth; if(o<=0) return; const m=parseFloat(getComputedStyle(a).marginRight)||0; a.style.marginRight=Math.max(0,m-o)+'px';
    o=t.scrollWidth-t.clientWidth; if(o>0){ const f=parseFloat(getComputedStyle(v).fontSize), w=v.getBoundingClientRect().width; v.style.fontSize=Math.max(12,Math.floor(f*(w-o-1)/w*2)/2)+'px'; }
  }
  function render(){
    st.innerHTML=''; document.body.classList.add('p3full');
    const m=h(`<div class="machine p3d"><div class="v3"><div class="wait"><span>台を出しています</span></div></div>
      <div class="slot"><canvas class="reels"></canvas><div class="q" aria-label="スロットの残り回数">${'<i></i>'.repeat(P3Game.QMAX)}</div></div>
      <div class="area"></div><div class="turn"><button class="go" data-go><span>投入</span><img src="${IMG('t00')}">${COST}</button><div class="dial" role="slider" aria-label="発射口の向き">${DIAL}</div></div><div class="sum"></div></div>`);
    st.appendChild(m); go=q('[data-go]');
    if(!$('#p3how')){ const b=h('<button class="iconBtn" id="p3how" aria-label="あそびかた"><svg viewBox="0 0 24 24"><path d="M8.6 9a3.4 3.4 0 116 2.2c-1 1-2.6 1.6-2.6 3.3"/><path d="M12 18.6v.2"/></svg></button>'); $('#sndBtn').before(b); b.onclick=()=>{ Snd.click(); how(); }; }
    topO?.disconnect(); topO=new MutationObserver(fitTop); topO.observe($('#ankoV'),{childList:true,characterData:true,subtree:true}); addEventListener('resize',fitTop); document.fonts.ready.then(()=>{ if(topO) fitTop(true); }); fitTop(true);
    /* 向きの操作は2つ。くるっと回すと、指が中心のまわりを回った角度だけ回る。横へ滑らせると、どこから始めても滑らせた方へ回り、SW（絵の幅 DW に対する長さ）で端から端まで届く。触れた所へ急に向くことはない。
       左右のふちを上下になぞり始めたら回す操作、それ以外は横スライドとして始める。下のふちの横スライドは回す操作と向きが逆なので、足し合わせずにどちらか一方だけを使う。
       横スライドの途中で、指の進む向きが中心のまわりを回るように曲がったら、回す操作に切り替える */
    const a=q('.dial'), SW=100, deg=v=>v*180/Math.PI, turn=(x,y,u,v)=>deg(Math.atan2(x*v-y*u,x*u+y*v));      // turn は (x,y) から (u,v) までの角度。右回りが＋
    let id=null, k=1, ox=0, oy=0, cx=0, cy=0, px=0, py=0, mode=0, tr=[], h0=null;      // ox・oy はダイヤルの中心、cx・cy は回す中心、px・py は指の位置、mode は 0 まだ・1 横スライド・2 回す、tr は指の跡、h0 は滑らせ始めた向き
    const grip=()=>{ if(Math.hypot(px-cx,py-cy)<20*k){ cx=px; cy=py+40*k; } };      // 中心の近くは少し動いただけで角度が大きく変わるので、ダイヤルの上側を持ったものとして扱う
    a.onpointerdown=e=>{ e.preventDefault(); Snd.init(); a.setPointerCapture(e.pointerId); id=e.pointerId; const r=a.getBoundingClientRect(); k=r.width/DW; cx=ox=r.left+r.width/2; cy=oy=r.top+DY*k; px=e.clientX; py=e.clientY; mode=0; h0=null; tr=[[px,py]]; };
    a.onpointermove=e=>{ if(e.pointerId!==id||!a.hasPointerCapture(id)) return; const dx=(e.clientX-px), dy=(e.clientY-py), n=Math.ceil(Math.hypot(dx,dy)/4); let d=0;
      for(let i=0;i<n;i++){ const x=px-cx, y=py-cy; px+=dx/n; py+=dy/n;
        if(!mode){ const [sx,sy]=tr[0], u=px-sx, v=py-sy, l=Math.hypot(u,v), r=Math.hypot(sx-ox,sy-oy); if(l<5) continue;
          mode=r>20*k&&Math.abs(v)>Math.abs(u)*.84&&Math.abs((sx-ox)*v-(sy-oy)*u)>.7*l*r?2:1; tr=[[px,py]]; grip(); continue; }
        if(mode===1){ d+=dx/n/(SW*k)*2*TURN; tr.push([px,py]); let j=tr.length-1; while(j&&Math.hypot(px-tr[j][0],py-tr[j][1])<14) j--; const u=px-tr[j][0], v=py-tr[j][1]; if(tr.length>12) tr.shift();
          if(Math.hypot(u,v)>=14){ const c=h0?turn(...h0,u,v):180, X=px-ox, Y=py-oy, w=X*v-Y*u; if(Math.abs(c)>120) h0=[u,v]; else if(Math.abs(c)>25&&c*w>0&&Math.hypot(X,Y)>20*k&&Math.abs(w)>.7*Math.hypot(X,Y)*Math.hypot(u,v)){ mode=2; cx=ox; cy=oy; } } }
        else d+=turn(x,y,px-cx,py-cy);
        grip(); }
      if(d) setAim(aim+d/TURN*limit()); };
    go.onpointerdown=e=>{ e.preventDefault(); Snd.init(); hold=1; tryDrop(); };
    for(const n of ['pointerup','pointercancel','pointerleave']) go.addEventListener(n,()=>hold=0);
    setAim(TI.S.last[key+'x']??0);
  }
  function tryDrop(){
    if(!sim||cool>0) return;
    if(TI.S.hand<COST){ hold=0; return; }
    if(sim.count()>=sim.P.MAX) return;
    cool=.24; gm.insert(aim); save();           // 盤とあんこは同じ保存に入れる（途中で閉じてもずれない）
    hand(-COST); TI.tally(ID,COST,0); Clink.play(.10,1.5);
  }
  const hand=v=>{ setAnko.tok=(setAnko.tok||0)+1; setAnko(TI.S.hand+v,v>=COST*5); };   // 1枚ごとの増減では、手持ちの枠をはずませない
  function got(cs){
    const n=cs.length; save(); hand(n*COST); TI.tally(ID,0,n*COST);
    const e=q('.sum'); if(!sum){ const a=vw.at(0,-.9,1.8); e.style.left=a[0]+'px'; e.style.top=a[1]+'px'; } sum+=n; sumT=.8; e.textContent='+'+fmt(sum*COST); e.style.setProperty('--k',Math.min(1.2,1+sum/80)); e.classList.add('on');
    for(let i=0;i<Math.min(n,3);i++) Clink.play(.2+Math.min(.12,sum/100),1+Math.min(.5,sum/40),i*.028);
    if(sum>=10&&sum-n<10) Snd.coin(); if(sum>=20&&sum-n<20){ Snd.win(); vw.shake(.2); } if(sum>=35&&sum-n<35){ Snd.big(); vw.shake(.35); }
  }
  /* スロットまわりの知らせ */
  function on(k,v){
    if(k==='eat'){ vw.bite(v.k); const a=vw.shellAt(v.k), t=q('.q').children[Math.min(P3Game.QMAX,gm.s.q.length)-1].getBoundingClientRect(), e=h('<div class="spark"></div>'); q('.p3d').append(e);
      e.animate([{left:a[0]+'px',top:a[1]+'px',transform:'scale(1.3)'},{left:t.left+t.width/2+'px',top:t.top+t.height/2+'px',transform:'scale(.6)'}],{duration:380,easing:'ease-in-out',fill:'forwards'}); setTimeout(()=>e.remove(),380); Snd.tone(520,.12,'triangle',.12,0,1.6); }
    else if(k==='spin'){ if(gm.reach(v)) setTimeout(()=>{ if(gm&&gm.s.cur===v) Snd.reach(); },740); }
    else if(k==='stop'){ if(!v.k){ Snd.stop(); return; } P3Game.BIG.includes(v.k)?Snd.big():Snd.win(); q('.hit')?.remove(); const a=vw.at(0,.8,-4.2), e=h(`<div class="hit" style="left:${a[0]}px;top:${a[1]}px">${P3Game.WIN[v.k]}枚</div>`); e.onanimationend=()=>e.remove(); q('.p3d').append(e); }
  }
  function step(){
    const dt=sim.P.DT, e=gm.step(dt); if(e.paid.length) got(e.paid); if(e.lost.length||e.paid.length||e.eaten.length||e.pay){ save(); TI.save(); }
    if(e.hits) Clink.play(.04+e.hits*.07,1.15); if(e.pay) Clink.play(.12,1.3);
    if(cool>0) cool-=dt; if(hold&&cool<=0) tryDrop();
    if(sumT>0&&(sumT-=dt)<=0){ sum=0; q('.sum').classList.remove('on'); }
  }
  function tick(now){
    if(!sim||!st.isConnected) return; raf=requestAnimationFrame(tick);
    const d=Math.min(.1,(now-last)/1000||0); last=now;
    acc=Math.min(acc+d,.1);
    if(Math.abs(d-1/60)<.003) acc=1/60;        // 60コマで動いているときは1コマずつ、ずれをためない
    let n=0; while(acc>=1/60-1e-4&&n<3){ acc-=1/60; n++; step(); }
    if(go.disabled!==TI.S.hand<COST) go.disabled=TI.S.hand<COST;
    vw.draw(sim,aim); rl.draw(gm.s.cur,gm.s.q.length); if(gm.s.q.length!==qn){ qn=gm.s.q.length; st.querySelectorAll('.q i').forEach((e,i)=>e.classList.toggle('on',i<qn)); }
    if(d>.045) slow++; if(++nf>=90){ if(slow>45) vw.lighter(); slow=nf=0; }
  }
  const onHide=()=>{ hold=0; if(sim){ save(); TI.save(); } };
  async function open(){
    const my=++live; let L; const img=new Image(); imgs=Object.fromEntries(Object.entries(FACE).map(([k,v])=>{ const i=new Image(); i.src=IMG(v); return [k,i]; }));
    try{ img.src=IMG('t00'); [L]=await Promise.all([load(),img.decode(),...Object.values(imgs).map(i=>i.decode())]); }catch(e){ if(my===live&&st.isConnected){ q('.wait').innerHTML=''; q('.wait').append(h('<span>読み込めませんでした</span>'),h('<button class="pill">もう一度読み込む</button>')); q('.wait button').onclick=()=>{ q('.wait').innerHTML='<span>台を出しています</span>'; open(); }; } return; }
    if(my!==live||!st.isConnected) return;     // 読み込みのあいだに台を離れた
    for(const k of ['p3_','p4_','p5_','p6_','p7_']){ delete TI.S.last[k+ID]; delete TI.S.last[k+ID+'x']; }   // しくみのちがう前の盤
    sim=P3Sim.create(L.R,o.sim); const {b,...s}=TI.S.last[key]||{}; if(!(b&&sim.unpack(b))) sim.unpack(o.start); gm=P3Game.create(sim,s,on);
    try{ vw=view(L.T,q('.v3'),q('.area'),sim.P,C,img,sim); }catch(e){ console.error(e); sim.free(); sim=gm=null; q('.v3>canvas')?.remove(); q('.wait').textContent='このブラウザでは3Dの台を表示できません'; return; }
    rl=reelView(q('.reels'),imgs); q('.wait').hidden=true; setAim(aim); sim.gun.x=sim.gun.to; last=performance.now(); acc=0; qn=-1; raf=requestAnimationFrame(tick);
  }
  TI.add({id:ID,no:ID,area:'P',name:o.name,img:o.img,sec:0,kind:'skill',prices:[COST],maxPay:'変動',
    mount(x){ st=x; cool=hold=slow=nf=sum=sumT=0; render(); addEventListener('pagehide',onHide); document.addEventListener('visibilitychange',onHide); open(); },
    unmount(){ live++; cancelAnimationFrame(raf); removeEventListener('pagehide',onHide); document.removeEventListener('visibilitychange',onHide); document.body.classList.remove('p3full'); $('#p3how')?.remove(); topO?.disconnect(); topO=null; removeEventListener('resize',fitTop); $('#homeBtn').style.marginRight=$('#ankoV').style.fontSize='';
      if(sim){ save(); TI.save(); } vw&&vw.free(); sim&&sim.free(); vw=sim=gm=null; TI.closeTally(ID); },
    busy:()=>false,
    dev:()=>({sim,gm,vw}),
  });
}
window.P3D={add,view,load};
})();
