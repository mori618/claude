/* 3Dのメダルプッシャー「真珠の入り江」
   2026-12-28 森さん「プッシャーなら、3Dで作らなきゃ」／12-29「物理部分だけ」「爽快でない」「ゲームとしてはなんにもない」「1メダル50あんこにして」→ 動きと遊びの両方を作り直した。
   貝の口をねらってメダルを落とす → スロットがまわる → 当たるとメダルの塔か真珠が盤に出て、山を押し流す → 真珠を7つ落とすと真珠ルーレット。
   物理は js/logic/p3sim.js（Rapier）、遊びのしくみは js/logic/p3game.js、描画は three.js。ライブラリは台を開いたときに初めて読み込み、離れたら片付ける。 */
(function(){
const COST=50, BASE=document.currentScript.src.replace(/v2\/p3d\.js.*$/,'vendor/');
let libs=null;
const load=()=>libs||(libs=Promise.all([import(BASE+'three.module.min.js'),import(BASE+'rapier3d.es.js').then(async m=>{ const R=m.default||m; await R.init(); return R; })])
  .then(([T,R])=>({T,R})).catch(e=>{ libs=null; throw e; }));
// スロットの絵。pearl だけは描く
const CARD={tai:'#fff3dc',green:'#e6f7c0',heart:'#ffe1ea',sun:'#d8283f',pearl:'#e4d8f7',step:'#b9aca0'};   // 絵ごとの地の色（2つの抹茶などを見分けやすく）
const ART={tai:'t02',green:'t29',heart:'t08',sun:'t30',step:'t23'};

v2css('p3dCss',`
.p3d .felt{background:#07282d;display:flex;flex-direction:column}.p3d .felt::before,.p3d .felt::after{display:none}
.p3d .cab{margin-top:14px}
.p3d .disp{flex:none;position:relative;z-index:2;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,57%);grid-template-rows:56px 24px;align-items:center;column-gap:8px;row-gap:3px;padding:6px 8px 3px;background:#3a0a18;border-bottom:3px solid #d9a83a}
.p3d .reels{display:block;width:100%;height:56px;border-radius:8px}.p3d .reels.w{box-shadow:0 0 0 3px #ff5f9a}
.p3d .wt{grid-column:1/3;display:flex;align-items:center;justify-content:space-between;height:24px;font-weight:800;font-size:15px;white-space:nowrap;color:#ffe9d6}.p3d .wt.on span{color:var(--gold)}.p3d .wt span b{margin:0 2px;font-family:"Dela Gothic One";font-weight:400;font-size:20px;line-height:24px;color:var(--gold);vertical-align:-1px}
.p3d .wt div{display:flex;gap:4px}.p3d .wt i{width:12px;height:12px;border-radius:50%;background:#1c040b}.p3d .wt i.y{background:var(--gold)}.p3d .wt i.w{background:#ff5f9a}
.p3d .prl{display:flex;gap:3px;justify-content:center;margin-top:6px}
.p3d .prl i{flex:none;width:15px;height:15px;border-radius:50%;background:#1c040b;box-shadow:inset 0 2px 3px #000a}
.p3d .prl i.on{background:radial-gradient(circle at 38% 32%,#fff 0 10%,#ffe9f0 34%,#d5c2f2 66%,#8d79c4 100%);box-shadow:none;animation:pop .35s}
.p3d .jp{text-align:center;line-height:1;white-space:nowrap;color:#ffe9d6;font-weight:800;font-size:13px}
.p3d .jp b{margin-left:3px;font-family:"Dela Gothic One";font-weight:400;font-size:24px;color:var(--gold)}
.p3d .jp b small{font-size:13px}
@media(max-width:350px){.p3d .disp{grid-template-rows:46px 22px;row-gap:2px;padding:5px 6px 2px}.p3d .reels{height:46px}.p3d .prl{gap:2px}.p3d .prl i{width:12px;height:12px}.p3d .jp{font-size:11px}.p3d .jp b{font-size:20px;margin-left:1px}.p3d .jp b small{font-size:11px}.p3d .wt{height:22px;font-size:14px}}
.p3d .fly{position:absolute;z-index:5;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:radial-gradient(circle at 38% 32%,#fff 0 10%,#ffe9f0 34%,#d5c2f2 66%,#8d79c4 100%);box-shadow:0 0 0 3px #ffd23f;pointer-events:none}
.p3d .hit.mid{font-size:20px;-webkit-text-stroke:5px #b3104e;animation-duration:.8s}
.p3d .spark{position:absolute;z-index:5;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:#fff6c8;box-shadow:0 0 0 4px #ffd23f;pointer-events:none}.p3d .spark.w{background:#ffd3e4;box-shadow:0 0 0 4px #ff5f9a}
.p3d .ctl .go.rest{filter:brightness(.5)}.p3d .ctl .go.stop em{display:none}
.p3d .v3{position:relative;flex:1;min-height:0;overflow:hidden;border-radius:0 0 12px 12px}
.p3d .v3>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.p3d .wait{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font-weight:800;font-size:15px;color:#cff7f2}
.p3d .wait[hidden]{display:none}
.p3d .sum{position:absolute;z-index:7;left:50%;bottom:3px;transform:translateX(-50%) scale(var(--k,1));transform-origin:50% 100%;font-family:"Dela Gothic One";font-size:21px;line-height:1;white-space:nowrap;color:var(--gold);-webkit-text-stroke:4px #3a1400;paint-order:stroke fill;pointer-events:none;opacity:0;transition:transform .12s cubic-bezier(.2,1.8,.4,1),opacity .25s}
.p3d .sum.on{opacity:1}.p3d .sum.big{color:#fff}
.p3d .hit{position:absolute;z-index:7;left:50%;top:30%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:6px;font-family:"Dela Gothic One";font-size:30px;line-height:1;white-space:nowrap;color:#fff;-webkit-text-stroke:6px #5a0a1c;paint-order:stroke fill;pointer-events:none;animation:p3hit 1.5s both}
.p3d .hit.max{font-size:44px;color:var(--gold);-webkit-text-stroke-width:9px;top:78%}
@keyframes p3hit{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}14%{opacity:1;transform:translate(-50%,-50%) scale(1.18)}24%,80%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-80%) scale(1)}}
.p3d .whl{position:absolute;inset:0;z-index:8;display:flex;align-items:center;justify-content:center;background:#04161acc;opacity:0;transition:opacity .25s;pointer-events:none}
.p3d .whl.on{opacity:1}
.p3d .whl canvas{height:min(92%,300px);aspect-ratio:1}
.p3d .whl b{position:absolute;font-family:"Dela Gothic One";font-weight:400;font-size:46px;color:var(--gold);-webkit-text-stroke:8px #3a1400;paint-order:stroke fill;animation:pop .35s}
.p3d .aim{position:relative;flex:none;width:100%;height:52px;touch-action:none;margin-top:auto}
.p3d .aim::before{content:"";position:absolute;left:4px;right:4px;top:50%;height:14px;margin-top:-7px;border-radius:7px;background:#06282a;box-shadow:inset 0 2px 3px #0008,0 0 0 2px #3fa8a0}
.p3d .aim i{position:absolute;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;background:#ffc23a;box-shadow:inset 0 0 0 4px #ffe58a,inset 0 0 0 6px #b8780f,0 3px 6px #0008}
.p3d .aim i::before,.p3d .aim i::after{content:"";position:absolute;top:50%;width:9px;height:9px;margin-top:-5px;border:solid #6d3a00;border-width:3px 3px 0 0;border-radius:1px}
.p3d .aim i::before{left:12px;transform:rotate(-135deg)}.p3d .aim i::after{right:12px;transform:rotate(45deg)}
.p3d .ctl{margin-top:0}
.p3d .ctl .go{flex-direction:row;gap:12px;touch-action:none}
.p3d .ctl .go em{display:flex;align-items:center;gap:4px;font-style:normal;font-size:20px}.p3d .ctl .go em img{width:28px}
.p3dHow{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;align-items:center;margin:10px 0}.p3dHow img,.p3dHow canvas{width:44px;height:36px;object-fit:contain}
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


const PEARL=(x,cx,cy,r)=>{ const g=x.createRadialGradient(cx-r*.3,cy-r*.35,r*.05,cx,cy,r); g.addColorStop(0,'#fff'); g.addColorStop(.45,'#f6eefc'); g.addColorStop(1,'#bda8de'); x.fillStyle=g; x.beginPath(); x.arc(cx,cy,r,0,7); x.fill(); x.lineWidth=r*.09; x.strokeStyle='#5b4a78'; x.stroke(); };

/* メダルの音。金属の高い音をその場で作って鳴らす（ファイルなし、音の種類は Snd と同じ ambient） */
const Clink={bufs:null,last:0,n:0,
  make(c){ const sr=c.sampleRate; this.bufs=[2450,2900,3380].map((f,j)=>{ const L=Math.floor(sr*.22), b=c.createBuffer(1,L,sr), d=b.getChannelData(0), ps=[[1,1,26],[1.48,.7,34],[2.09,.55,44],[2.83,.35,60],[3.9,.2,80]];
    for(let i=0;i<L;i++){ const t=i/sr; let v=0; for(const [m,a,k] of ps) v+=a*Math.sin(6.2832*f*m*t+j)*Math.exp(-k*t); d[i]=v*.3+(t<.004?(Math.random()-.5)*.5*(1-t/.004):0); } return b; }); },
  play(vol,rate=1,when=0){ const c=Snd.ctx; if(!Snd.on||!c||c.state!=='running') return; const now=c.currentTime; if(now-this.last>.05){ this.last=now; this.n=0; } if(++this.n>4) return; if(!this.bufs) this.make(c);
    const s=c.createBufferSource(), g=c.createGain(); s.buffer=this.bufs[ri(3)]; s.playbackRate.value=rate*(.94+Math.random()*.12); g.gain.value=vol; s.connect(g).connect(c.destination); s.start(now+when); },
  rumble(d=1.5){ const c=Snd.ctx; if(!Snd.on||!c) return; for(let i=0;i<d*14;i++) Snd.tone(52+(i%3)*9,.12,'triangle',.11,i/14); },
};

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
    coral(90,1.25,'#ff7d8e'); coral(232,.8,'#ffb14a'); coral(940,1.3,'#ff7d8e'); coral(800,.85,'#ffb14a'); })}),0,4.5+P.PH,P.WALL-.15);
  const glass=mat('#bff5f0',{transparent:true,opacity:.13,roughness:.1,depthWrite:false}), gl=P.OPEN-P.WALL;
  for(const s of [-1,1]){ put(geo(.12,2.2,gl),glass,s*(W+.06),1.1,P.OPEN-gl/2,0); put(geo(.2,.14,gl),gold,s*(W+.08),2.26,P.OPEN-gl/2); put(geo(.2,2.3,.2),gold,s*(W+.08),1.15,P.OPEN,3); }
  // 手前のふちと受け皿。横の切れ目の下は暗い穴
  put(geo(W*2,.1+P.LIP,.14),gold,0,P.LIP/2-.05,-.07);
  const tray=mat(C.tray,{roughness:.6,envMapIntensity:.1}), tz=P.TRAYZ;
  put(geo(W*2,.2,tz),tray,0,P.TRAY-.1,tz/2); put(geo(W*2+.5,1.12,.25),gold,0,P.TRAY,tz+.12,3); put(geo(W*2+.1,.56,.02),mat('#3a0a18',{roughness:.8}),0,P.TRAY-.2,tz+.26,0);
  for(const s of [-1,1]) put(geo(.14,1,tz),gold,s*(W+.02),P.TRAY+.1,tz/2,3);
  // 横のみぞ。ここへ落ちた分はもらえないので、底の見えない暗い穴にする
  { const dk=keep(new T.MeshBasicMaterial({color:'#02090b'})), gm0=mat('#0e5a60',{roughness:.6}), G=P.GUT, z0=P.OPEN, L=tz-z0; for(const s of [-1,1]){ put(geo(G,.02,L),dk,s*(W+G/2),P.TRAY,z0+L/2,0); put(geo(.16,1.75,L),gm0,s*(W+G+.08),-.72,z0+L/2,3); put(geo(.2,.12,L),gold,s*(W+G+.08),.2,z0+L/2,2); put(geo(G+.2,1.75,.16),gm0,s*(W+G/2+.1),-.72,tz+.08,3); put(geo(G+.3,.12,.2),gold,s*(W+G/2+.1),.2,tz+.08,2); put(geo(.02,1.5,-z0),dk,s*(W+.012),-.76,z0/2,0); } }
  // 受け皿の前の電球。当たると順番に光る
  const NB=15, bulbs=new T.InstancedMesh(keep(new T.SphereGeometry(.13,12,8)),keep(new T.MeshBasicMaterial()),NB), BC=[new T.Color('#7a4a12'),new T.Color('#fff2b0'),new T.Color('#ff5a6e')]; let glow=0, gt=0;
  for(let i=0;i<NB;i++){ bulbs.setMatrixAt(i,new T.Matrix4().makeTranslation((i/(NB-1)*2-1)*(W-.05),P.TRAY+.34,tz+.26)); bulbs.setColorAt(i,BC[0]); } sc.add(bulbs);
  // 投入口。中に次の1枚が見える
  const chute=new T.Group(); sc.add(chute); const bar=put(keep(new T.CylinderGeometry(.08,.08,W*2+1,12)),gold,0,P.DROPY+.7,P.DROPZ,2); bar.rotation.z=Math.PI/2;
  { const m=mat(C.chute,{roughness:.35}); put(geo(.14,.8,.95),m,-.55,.25,0,3,chute); put(geo(.14,.8,.95),m,.55,.25,0,3,chute); put(geo(1.24,.8,.1),m,0,.25,-.45,3,chute); put(geo(1.24,.3,.14),gold,0,.58,.42,3,chute); chute.position.set(0,P.DROPY,P.DROPZ); }
  // 貝。口が開いているときだけメダルを食べる
  const shell=(inn)=>{ const g=keep(new T.SphereGeometry(1,40,14,0,Math.PI*2,0,Math.PI/2)), p=g.attributes.position; // 半分のお椀。すじを付ける
    for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i), z=p.getZ(i), a=Math.atan2(x,z+1.02), k=1+.06*Math.cos(a*17)*(inn?0:1); p.setXYZ(i,x*k*(P.CLAMW+.16),y*.42*k,(z+1)*.62*k); } g.computeVertexNormals(); return g; };
  const clam=new T.Group(); sc.add(clam); const cOut=mat(C.clam,{roughness:.5,side:T.DoubleSide}), cIn=mat('#fff0f2',{roughness:.3,envMapIntensity:.7,side:T.DoubleSide}), cDark=mat('#5a1226',{roughness:.9});
  const low=new T.Group(), up=new T.Group(); clam.add(low,up);
  for(const [gp,f] of [[low,-1],[up,1]]){ const a=put(shell(0),cOut,0,0,0,2,gp); a.scale.y=f; const b=put(shell(1),cIn,0,0,.04,0,gp); b.scale.set(.93,f*.8,.93); }
  { const d=put(keep(new T.CircleGeometry(1,32)),cDark,0,-.1,.62,0,low); d.rotation.x=-Math.PI/2; d.scale.set(P.CLAMW*.92,.5,1); }
  clam.position.set(0,P.CLAMY+.12,P.DROPZ-.62); let open=1, bite=0;
  { const rail=put(keep(new T.CylinderGeometry(.06,.06,W*2+1,12)),gold,0,P.CLAMY-.02,P.WALL+.04,0); rail.rotation.z=Math.PI/2; put(geo(.9,.2,.2),cOut,0,0,-.02,0,clam); }
  // メダル。ふちが丸い1つの形を何枚も描く
  const [ca,cb]=coinArt(coinImg), ct=keep(new T.CanvasTexture(ca)), bt=keep(new T.CanvasTexture(cb)); ct.colorSpace=T.SRGBColorSpace; ct.anisotropy=8; bt.anisotropy=4;
  const R=P.R, H=P.H/2, pr=[[.001,H-.014],[R*.78,H-.014],[R*.83,H],[R*.93,H],[R,H-.03],[R,-H+.03],[R*.93,-H],[R*.83,-H],[R*.78,-H+.014],[.001,-H+.014]].map(a=>new T.Vector2(a[0],a[1]));
  const cg=keep(new T.LatheGeometry(pr.reverse(),26)); { const p=cg.attributes.position, uv=cg.attributes.uv; for(let i=0;i<p.count;i++) uv.setXY(i,.5+p.getX(i)/R*.485,.5-p.getZ(i)/R*.485*(p.getY(i)>0?1:-1)); }
  const cm=keep(new T.MeshStandardMaterial({map:ct,bumpMap:bt,bumpScale:1.4,metalness:.7,roughness:.27,envMapIntensity:1.35})), MAXI=P.MAX+120, im=new T.InstancedMesh(cg,cm,MAXI);
  const mc=document.createElement('canvas'); mc.width=mc.height=128; { const x=mc.getContext('2d'), rg=(cx,cy,r1,st)=>{ const g=x.createRadialGradient(cx,cy,0,cx,cy,r1); st.forEach(([a,c])=>g.addColorStop(a,c)); x.fillStyle=g; x.fillRect(0,0,128,128); };
    x.fillStyle='#b9a0e0'; x.fillRect(0,0,128,128); rg(52,46,80,[[0,'#fffaf4'],[.4,'#ffe3ee'],[.68,'#cdb8f0'],[.86,'#7f6bb8'],[1,'#5a4a92']]); rg(88,96,34,[[0,'#a8f0e8cc'],[1,'#a8f0e800']]); rg(28,84,30,[[0,'#ffc6dccc'],[1,'#ffc6dc00']]); { const g=x.createLinearGradient(0,66,0,122); g.addColorStop(0,'#7a4a1000'); g.addColorStop(.6,'#a8702e70'); g.addColorStop(1,'#5a3a18d0'); x.fillStyle=g; x.fillRect(0,0,128,128); } rg(46,34,15,[[0,'#fff'],[.5,'#fffffff0'],[1,'#ffffff00']]); }
  const mt=keep(new T.CanvasTexture(mc)); mt.colorSpace=T.SRGBColorSpace; const pm=keep(new T.MeshMatcapMaterial({matcap:mt,toneMapped:false})), ip=new T.InstancedMesh(keep(new T.SphereGeometry(P.PR,28,20)),pm,16);
  for(const m of [im,ip]){ m.castShadow=m.receiveShadow=true; m.frustumCulled=false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.count=0; sc.add(m); }
  const M=new T.Matrix4(), V=new T.Vector3(), Q=new T.Quaternion(), S1=new T.Vector3(1,1,1), S2=new T.Vector3();
  const cam=new T.PerspectiveCamera(30,1,1,60), home=new T.Vector3(); let dpr=Math.min(2,devicePixelRatio||1), w=0, h=0, shk=0;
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
    let a0=.7,a1=1; for(let i=0;i<7;i++){ const a=(a0+a1)/2, [x,y]=best(a); y<x-.01?a0=a:a1=a; } const y=best((a0+a1)/2)[1];
    // それでも縦が余ったら、受け皿を下に寄せて、余りは奥の壁に回す
    if(y<.97){ V.set(0,1,0).transformDirection(cam.matrixWorld); cam.position.addScaledVector(V,(.985-y)*.8*cam.position.distanceTo(mid)*Math.tan(cam.fov*Math.PI/360)); }
    home.copy(cam.position); cam.updateMatrixWorld();
  }
  fit(); const ro=new ResizeObserver(fit); ro.observe(box);
  return {
    cv, bite(){ bite=1; }, shake(v){ shk=Math.max(shk,v); }, at(x,y,z){ V.set(x,y,z).project(cam); return [(V.x*.5+.5)*w,(.5-V.y*.5)*h]; }, light(t){ glow=Math.max(glow,t); },
    draw(sim,aim,held){
      let k=0, kp=0; const put1=(m,i,p,q,s=S1)=>m.setMatrixAt(i,M.compose(p,q,s));
      for(const c of sim.coins){ const p=c.b.translation(), q=c.b.rotation(); V.set(p.x,p.y,p.z); Q.set(q.x,q.y,q.z,q.w);
        const e=c.out===1?Math.min(1,(P.KEEP*60-c.age)/10):1, s=e<1?S2.setScalar(Math.max(.01,e)):S1; if(c.kind){ if(kp<16) put1(ip,kp++,V,Q,s); } else if(k<MAXI) put1(im,k++,V,Q,s); }
      if(held){ V.set(aim,P.DROPY,P.DROPZ); Q.identity(); put1(im,k++,V,Q); }
      im.count=k; ip.count=kp; im.instanceMatrix.needsUpdate=ip.instanceMatrix.needsUpdate=true; push.position.z=sim.front()-PL/2; chute.position.x=aim;
      bite=Math.max(0,bite-.09); open+=((sim.shut?0:1)-open)*.2; const o=open*(1-Math.sin(bite*Math.PI)); clam.position.x=sim.clam(); up.rotation.x=-1.15*o-.04; low.rotation.x=.16*o; clam.scale.setScalar(1+.1*Math.sin(bite*Math.PI));
      gt+=1/60; glow=Math.max(0,glow-1/60); for(let i=0;i<NB;i++) bulbs.setColorAt(i,BC[glow>0?((Math.floor(gt*14)+i)%3?0+((Math.floor(gt*14)+i)%3===1):2):(i+Math.floor(gt*1.2))%2]); bulbs.instanceColor.needsUpdate=true;
      shk*=.88; cam.position.copy(home); if(shk>.004){ cam.position.x+=(Math.random()-.5)*shk; cam.position.y+=(Math.random()-.5)*shk; }
      r.render(sc,cam);
    },
    /* 重い端末では、描く細かさ→影の順に落とす */
    lighter(){ if(dpr>1.3){ dpr=1.25; fit(); return true; } if(r.shadowMap.enabled){ r.shadowMap.enabled=false; sc.traverse(o=>{ if(o.material) [].concat(o.material).forEach(m=>m.needsUpdate=true); }); return true; } return false; },
    info:()=>r.info,
    free(){ ro.disconnect(); trash.forEach(x=>x.dispose()); im.dispose(); ip.dispose(); bulbs.dispose(); sun.shadow.map&&sun.shadow.map.dispose(); r.dispose(); r.forceContextLoss(); cv.remove(); },
  };
}

/* スロットの3つの窓。1本に印の列を並べて、下へ流す */
function reelView(cv,imgs){
  const x=cv.getContext('2d'), S=P3Game.SYMS, strip=[0,1,2].map(j=>Array.from({length:12},(_,i)=>S[(i*(j*2+1)+j*2)%S.length])); let W=0,H=0,d=1, flash=0;
  const size=()=>{ d=Math.min(2,devicePixelRatio||1); W=cv.clientWidth; H=cv.clientHeight; cv.width=W*d; cv.height=H*d; };
  const NUM={tai:15,green:30,heart:40,sun:60}, sym=(k,cx,cy,s,w,hit,sp)=>{ x.fillStyle=hit?'#ffe27a':CARD[k]; x.fillRect(cx-w/2,cy-s*.547,w,s*1.094); if(k==='pearl') PEARL(x,cx,cy,s*.4); else if(imgs[k].complete) x.drawImage(imgs[k],cx-s/2,cy-s/2,s,s);
    if(!sp&&NUM[k]){ x.font=Math.round(s*.29)+'px "Dela Gothic One"'; x.textAlign='right'; x.lineJoin='round'; x.lineWidth=4; x.strokeStyle='#5a0a1c'; x.fillStyle='#fff'; const tx=NUM[k]*(x2?2:1)+'枚'; if(x2) x.strokeStyle='#d01860'; x.strokeText(tx,cx+w/2-3,cy+s*.5-3); x.fillText(tx,cx+w/2-3,cy+s*.5-3); } };
  let still=['tai','heart','pearl'], x2=0;
  return {
    /* c: 今のスロット {r,t,len,k}。なければ前の絵のまま。q: 待っている回数 */
    draw(c,q){
      if(W!==cv.clientWidth||!W) size(); x.setTransform(d,0,0,d,0,0); x.clearRect(0,0,W,H);
      const g=4, w=(W-g*2)/3, L=c?c.len||9:0, at=c?[L*.34,L*.6>.8?.8:L*.6,L]:[], win=c&&c.k&&c.t>=L; if(c) x2=c.x2; if(c&&c.t>=L) still=c.r;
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

/* 真珠ルーレット。p=進んだマスの数 */
function wheelView(cv,Wl){
  const x=cv.getContext('2d'), N=Wl.length, S=600; cv.width=cv.height=S; const col=v=>v==='JP'?'#ffd23f':v>=120?'#d8283f':v>=80?'#27a39f':'#fff3dc', ink=v=>v==='JP'||v<80?'#5a1e00':'#fff';
  return {
    draw(p,jp){ const c=S/2, R=c-34, a=p*Math.PI*2/N-Math.PI/2; x.clearRect(0,0,S,S); x.save(); x.translate(c,c); x.fillStyle='#8a4b0f'; x.beginPath(); x.arc(0,0,R+22,0,7); x.fill(); x.fillStyle='#ffd23f'; x.beginPath(); x.arc(0,0,R+14,0,7); x.fill();
      for(let k=0;k<N;k++){ const v=Wl[k], b=a+k*Math.PI*2/N; x.fillStyle=col(v); x.beginPath(); x.moveTo(0,0); x.arc(0,0,R,b,b+Math.PI*2/N); x.fill(); x.strokeStyle='#5a1e00'; x.lineWidth=5; x.stroke();
        x.save(); x.rotate(b+Math.PI/N+Math.PI/2); x.textAlign='center'; x.fillStyle=ink(v); const tx=''+(v==='JP'?jp:v); x.font=(tx.length>2?52:66)+'px "Dela Gothic One"'; x.fillText(tx,0,-R+82); x.font='800 28px "M PLUS Rounded 1c"'; x.fillText('枚',0,-R+116); x.restore(); }
      PEARL(x,0,0,86); x.restore(); x.fillStyle='#fff'; x.strokeStyle='#5a1e00'; x.lineWidth=7; x.beginPath(); x.moveTo(c-30,8); x.lineTo(c+30,8); x.lineTo(c,72); x.closePath(); x.fill(); x.stroke(); } };
}

function add(o){
  const ID=o.id, key='p6_'+ID, C={back:'#08303a',floor:'#137a80',pusher:'#2fbdb4',face:'#d8283f',wall:['#0a4f86','#2cc6c0'],tray:'#a3182f',chute:'#d8283f',clam:'#ff8fa8',...o.colors};
  let st,cc,sim,gm,vw,rl,wh,raf=0,live=0,aim=0,cool=0,hold=0,acc=0,last=0,slow=0,nf=0,sum=0,sumT=0,lastDeg=0,wt='',wtl='',go=null,slowT=0;
  const q=x=>st.querySelector(x);
  const save=()=>{ TI.S.last[key]=gm.state(); };
  const limit=()=>sim?sim.lim(0):3.7;
  function setAim(v){ aim=Math.max(-limit(),Math.min(limit(),v)); TI.S.last[key+'x']=Math.round(aim*100)/100; const k=q('.aim i'); if(k) k.style.left=(aim/limit()*.5+.5)*(q('.aim').clientWidth-48)+24+'px'; }
  const how=()=>{ howTo(o.name,`<b>貝の口</b>にメダルを落とすと、スロットが1回まわります。そろうと、メダルや真珠が盤に出ます。貝の<b>真ん中</b>に入れると、当たりが2倍になります。
      <div class="p3dHow">${[['tai','15枚の塔'],['green','30枚の塔'],['heart','40枚の塔'],['sun','60枚の塔']].map(([k,t])=>`<img src="${IMG(ART[k])}"><span>${t}</span>`).join('')}<canvas width="88" height="72"></canvas><span>真珠1つ</span></div>
      はずれが34回つづくと、次は必ず15枚の塔です。<br>手前に落ちたメダルが、1枚50あんこになります。左右のみぞに落ちた分はもらえません。<br><b>真珠を7つ</b>手前に落とすと、真珠ルーレットがまわります。<b>止める</b>を押した瞬間に、針が指していたマスの枚数がもらえます。<br>投入は、押したままで続けて落とせます。`);
    const c=document.querySelector('#ask .p3dHow canvas'); PEARL(c.getContext('2d'),44,36,28); };
  function render(){
    st.innerHTML='';
    const m=h(`<div class="machine p3d">${cabinet('t-pier',`<div class="screen"><div class="felt">
        <div class="disp"><div><div class="jp">最大<b><span data-jp>${P3Game.JP0}</span><small>枚</small></b></div><div class="prl" aria-label="落とした真珠">${'<i></i>'.repeat(P3Game.NEED)}</div></div><canvas class="reels"></canvas><div class="wt"><div>${'<i></i>'.repeat(P3Game.QMAX)}</div><span></span></div></div>
        <div class="v3"><div class="wait"><span>台を出しています</span></div><div class="sum"></div><div class="whl"><canvas></canvas></div></div></div></div>`)}
      <div class="aim" role="slider" aria-label="投入口の位置"><i></i></div></div>`);
    cc=creditCtl({id:ID,fixed:COST,go:'投入',onHow:how,onGo:()=>{ if(gm&&gm.s.ch){ gm.stopWheel(); return; } hold=1; tryDrop(); }});
    m.append(cc.ctl,cc.ctl2); st.appendChild(m); go=q('[data-go]'); go.append(h(`<em><img src="${IMG('t00')}">${COST}</em>`)); cc.draw();
    const a=q('.aim'), mv=e=>{ const r=a.getBoundingClientRect(); setAim(((e.clientX-r.left-24)/(r.width-48)-.5)*2*limit()); };
    a.onpointerdown=e=>{ e.preventDefault(); Snd.init(); a.setPointerCapture(e.pointerId); mv(e); }; a.onpointermove=e=>{ if(a.hasPointerCapture(e.pointerId)) mv(e); };
    for(const n of ['pointerup','pointercancel','pointerleave']) go.addEventListener(n,()=>hold=0);
    setAim(TI.S.last[key+'x']??0);
  }
  /* ルーレットのあいだだけ、投入のボタンを「止める」にする */
  function goText(t){ go.querySelector('span').textContent=t||'投入'; go.classList.toggle('stop',!!t); if(!t) cc.draw(); }
  function tryDrop(){
    if(!sim||cool>0||gm.s.ch) return;      // ルーレットのあいだは盤が隠れるので、投入を止める
    if(TI.S.hand<COST){ hold=0; return; }
    if(sim.count()>=sim.P.MAX) return;
    cool=.26; gm.insert(aim); save();           // 盤とあんこは同じ保存に入れる（途中で閉じてもずれない）
    hand(-COST); TI.tally(ID,COST,0); Clink.play(.10,1.5);
  }
  const hand=v=>{ setAnko.tok=(setAnko.tok||0)+1; setAnko(TI.S.hand+v,v>=COST*5); };   // 1枚ごとの増減では、手持ちの枠をはずませない
  /* 盤の上の場所 a から、上の表示 to へ飛ばす */
  function fly(a,to,cls,ms,done){ const b=q('.v3').getBoundingClientRect(), f=q('.felt').getBoundingClientRect(), t=to.getBoundingClientRect(), e=h(`<div class="${cls}"></div>`), X=a[0]+b.left-f.left, Y=a[1]+b.top-f.top, end={left:t.left+t.width/2-f.left+'px',top:t.top+t.height/2-f.top+'px'};
    q('.felt').append(e); e.animate([{left:X+'px',top:Y+'px',transform:'scale(1)'},...(done?[{left:X+'px',top:Y-60+'px',transform:'scale(1.5)',offset:.35}]:[]),{...end,transform:'scale(.6)'}],{duration:ms,easing:'ease-in-out',fill:'forwards'});
    setTimeout(()=>{ e.remove(); if(done&&st.isConnected&&gm) done(); },ms); }
  const drawPearls=()=>st.querySelectorAll('.prl i').forEach((e,i)=>e.classList.toggle('on',i<gm.s.pearls));
  const drawJp=()=>{ q('[data-jp]').textContent=gm.s.jp; };
  const HIT={tai:'15枚の塔',green:'30枚の塔',heart:'40枚の塔',sun:'60枚の塔',pearl:'真珠'};
  const HIT2={green:'60枚の塔',heart:'80枚の塔',sun:'120枚の塔',pearl:'真珠2つ'};
  const say=(t,at,c='')=>{ q(c==='mid'?'.hit.mid':'.hit:not(.mid)')?.remove(); const e=h(`<div class="hit ${c}">${t}</div>`); if(at){ e.style.left=Math.max(100,Math.min(q('.v3').clientWidth-100,at[0]))+'px'; e.style.top=Math.max(26,Math.min(q('.v3').clientHeight-54,at[1]))+'px'; } e.onanimationend=()=>e.remove(); q('.v3').append(e); };
  function on(k,v){
    if(k==='eat'){ vw.bite(); fly(vw.at(v.x,v.y,v.z),q('.wt').querySelectorAll('i')[Math.min(P3Game.QMAX,gm.s.q.length)-1],v.mid?'spark w':'spark',330); Snd.tone(v.mid?520:300,.12,'triangle',.12,0,2.2); if(v.mid){ Snd.tone(1320,.18,'sine',.09,.06); say('枚数2倍',vw.at(v.x,sim.P.CLAMY-.75,v.z+.6),'mid'); } }
    else if(k==='pearl'){ const p=v.b.translation(), a=vw.at(p.x,p.y,p.z); v.age=1e4; vw.light(1.5); vw.shake(.12); fly(a,q('.prl').children[Math.min(P3Game.NEED,gm.s.pearls)-1],'fly',850,drawPearls); Snd.tone(1047,.3,'sine',.12); Snd.tone(1568,.5,'sine',.1,.1); }
    else if(k==='stop'){ if(v.k){ vw.light(1.5); v.k==='heart'||v.k==='sun'?Snd.big():Snd.win(); } else Snd.stop(); }
    else if(k==='spin'){ if(v.r[0]===v.r[1]&&P3Game.BIG.includes(v.r[0])) setTimeout(()=>{ if(gm&&gm.s.cur===v){ Snd.reach(); vw.light(1.5); } },740); }
    else if(k==='tower'){ const b=v.n>=30; Clink.rumble(b?1.1:.6); if(b) vw.shake(.22); vw.light(b?1.5:.7); if(v.say) say(v.say+'枚の塔',vw.at(v.x,-.75,.1)); for(let i=0;i<4;i++) Clink.play(.16,.9,i*.05); }
    else if(k==='tip'){ slowT=v.n>30?.75:.3; vw.shake(.1); Snd.tone(70,.5,'triangle',.2); }
    else if(k==='wheel'){ hold=0; drawPearls(); drawJp(); lastDeg=0; Snd.reach(); goText('止める'); go.disabled=false; }
    else if(k==='wheelPress'){ go.classList.add('rest'); Snd.click(); save(); TI.save(); }
    else if(k==='wheelStop'){ v.jp||v.win>=50?Snd.big():Snd.win(); q('.whl').append(h(`<b>${v.win}枚</b>`)); if(v.jp){ flash('#ffd23f'); shake(true); party(3000); rain(40); } }
    else if(k==='wheelEnd'){ q('.whl b')?.remove(); vw.light(2); goText(''); drawJp(); }
  }
  function got(cs){
    const n=cs.filter(c=>!c.kind).length; if(!n){ save(); TI.save(); return; }
    save(); hand(n*COST); TI.tally(ID,0,n*COST);
    sum+=n; sumT=.8; const e=q('.sum'); e.textContent='+'+fmt(sum*COST); e.style.setProperty('--k',Math.min(1.45,1+sum/60)); e.classList.add('on');
    for(let i=0;i<Math.min(n,3);i++) Clink.play(.2+Math.min(.12,sum/150),1+Math.min(.5,sum/60),i*.028);
    if(sum>=8) vw.light(.8); if(sum>=15&&sum-n<15) Snd.coin(); if(sum>=30&&sum-n<30){ Snd.win(); vw.shake(.25); } if(sum>=60&&sum-n<60){ Snd.big(); vw.shake(.4); }
  }
  function step(){
    const dt=sim.P.DT, e=gm.step(dt); if(e.paid.length) got(e.paid); if(e.lost.length||e.eaten.length){ save(); TI.save(); }
    if(e.hits) Clink.play(.05+e.hits*.09,1.15);
    if(e.up) vw.shake(.05);
    if(cool>0) cool-=dt; if(hold&&cool<=0) tryDrop();
    if(sumT>0&&(sumT-=dt)<=0){ if(sum>=25){ say('+'+fmt(sum*COST),null,'max'); q('.sum').textContent=''; Snd.big(); vw.light(1.5); } sum=0; q('.sum').classList.remove('on'); }
  }
  function tick(now){
    if(!sim||!st.isConnected) return; raf=requestAnimationFrame(tick);
    const d=Math.min(.1,(now-last)/1000||0); last=now; if(slowT>0) slowT-=d; sim.speed(slowT>0?.38:1);      // 塔が倒れる瞬間だけ、ゆっくり見せる
    acc=Math.min(acc+d,.1);
    if(Math.abs(d-1/60)<.003) acc=1/60;        // 60コマで動いているときは1コマずつ、ずれをためない
    let n=0; while(acc>=1/60-1e-4&&n<4){ acc-=1/60; n++; step(); }
    vw.draw(sim,aim,cool<=.08); const s=gm.s; rl.draw(s.cur,s.q.length); if(n) drawJp(); { const c=s.cur, re=c&&c.r[0]===c.r[1]&&P3Game.BIG.includes(c.r[0])&&c.t<c.len&&c.t>Math.min(.8,c.len*.6), t=re?'そろうと'+(c.x2?HIT2:HIT)[c.r[0]]:'', left=c?c.left>0?`塔まで<b>${c.left}</b>回`:c.left===0?'次は必ず塔':'':wtl, k=t+left+s.q.map(x=>x.x2)+(c&&c.x2&&1); wtl=left; if(k!==wt){ wt=k; const e=q('.wt'); e.querySelector('span').innerHTML=t||left; e.classList.toggle('on',!!re); e.querySelectorAll('i').forEach((x,i)=>{ x.className=i<s.q.length?s.q[i].x2?'w':'y':''; }); q('.reels').classList.toggle('w',!!(c&&c.x2)); } }
    go.classList.toggle('rest',!!s.ch&&s.ch.st!=null);
    const W=q('.whl'); W.classList.toggle('on',!!s.ch); if(s.ch){ const p=P3Game.wheelPos(s.ch,s.cht); wh.draw(p,s.ch.top); const a=Math.floor(p); if(a!==lastDeg){ lastDeg=a; Snd.tick(); } }
    if(d>.045) slow++; if(++nf>=90){ if(slow>45) vw.lighter(); slow=nf=0; }
  }
  const onHide=()=>{ hold=0; if(sim){ save(); TI.save(); } };
  async function open(){
    const my=++live; let L,img=new Image(); const imgs={};
    try{ img.src=IMG('t00'); for(const k in ART) imgs[k]=Object.assign(new Image(),{src:IMG(ART[k])}); [L]=await Promise.all([load(),img.decode()]); }catch(e){ if(my===live&&st.isConnected){ q('.wait').innerHTML=''; q('.wait').append(h('<span>読み込めませんでした</span>'),h('<button class="pill">もう一度読み込む</button>')); q('.wait button').onclick=()=>{ q('.wait').innerHTML='<span>台を出しています</span>'; open(); }; } return; }
    if(my!==live||!st.isConnected) return;     // 読み込みのあいだに台を離れた
    for(const k of ['p3_','p4_','p5_']){ delete TI.S.last[k+ID]; delete TI.S.last[k+ID+'x']; }   // 大きさのちがう前の盤
    sim=P3Sim.create(L.R,o.sim); let s=TI.S.last[key]; if(!(s&&s.b&&sim.unpack(s.b))){ s=null; sim.unpack(o.start); }
    if(s){ s=JSON.parse(JSON.stringify(s)); delete s.b; }
    gm=P3Game.create(sim,s||{},on);
    try{ vw=view(L.T,q('.v3'),sim.P,C,img); }catch(e){ sim.free(); sim=gm=null; q('.v3>canvas')?.remove(); q('.wait').textContent='このブラウザでは3Dの台を表示できません'; return; }
    rl=reelView(q('.reels'),imgs); wh=wheelView(q('.whl canvas'),P3Game.WHEEL); drawPearls(); drawJp(); if(gm.s.ch) goText('止める');
    q('.wait').hidden=true; setAim(aim); last=performance.now(); acc=0; raf=requestAnimationFrame(tick);
  }
  TI.add({id:ID,no:ID,area:'P',name:o.name,img:o.img,sec:0,kind:'skill',prices:[COST],maxPay:'変動',
    mount(x){ st=x; cool=hold=slow=nf=sum=sumT=slowT=0; wt=''; render(); addEventListener('pagehide',onHide); document.addEventListener('visibilitychange',onHide); open(); },
    unmount(){ live++; cancelAnimationFrame(raf); removeEventListener('pagehide',onHide); document.removeEventListener('visibilitychange',onHide);
      if(sim){ save(); TI.save(); } vw&&vw.free(); sim&&sim.free(); vw=sim=gm=null; TI.closeTally(ID); },
    busy:()=>false,
    dev:()=>({sim,vw,gm}),
  });
}
window.P3D={add,view,load};
})();
