/* C07 たい焼きバカラ（2026-12-28 作り直し。森さん「1個1個演出とか、遊びのやり方とか、流れとかなんも楽しくない」）
   チップを置く → 配る → 自分の札と、勝負を決める札は指でめくる → チップが戻る → すぐ次。
   引き方と払い方は logic/baccarat.js のまま。結果は配る前に決めて保存するので、めくり方では変わらない。
   勝った回は、勝ち分をのせたまま同じ場所にもう1回賭けられる（前の「勝ち分だけで延長」の窓の代わり） */
(function(){
const ID='C07', CAP=1000, RIDE=8000, CHIPS=[100,500,1000];
const NM={p:'プレイヤー',b:'バンカー',t:'同点'}, RATE={p:'2倍',b:'1.95倍',t:'10倍'};
const HISTO={key:v=>v,cls:v=>v,tie:v=>v==='t'};
const CHIP={100:'t00',500:'t07',1000:'t29',5000:'t03'};
v2css('c07Css',`
.c07 .felt{gap:8px;padding:8px 6px 6px}
.c07 .dealer{left:50%;right:auto;top:2px;width:44px;margin-left:-22px}
.c07 .sides{display:grid;grid-template-columns:1fr 1fr;gap:14px;width:100%;flex:none;--cw:min(14cqw,56px)}
.c07 .side{display:flex;flex-direction:column;gap:5px}
.c07 .side .hd{display:flex;align-items:center;justify-content:space-between;height:36px;padding:0 22px 0 2px}
.c07 .side.b .hd{flex-direction:row-reverse;padding:0 2px 0 22px}
.c07 .side .nm{font-family:"Dela Gothic One";font-size:clamp(10px,3.7cqw,13px);white-space:nowrap;color:#fff;padding:2px 6px;border-radius:8px}
.c07 .side.p .nm{background:#1c5cab}.c07 .side.b .nm{background:#b01c34}
.c07 .side .tot{padding:0;box-shadow:none;background:none;border-radius:0;font-family:"Dela Gothic One";font-weight:400;font-size:34px;line-height:1;color:#fff;min-width:24px;text-align:center}
.c07 .side .hand{display:flex;justify-content:center;gap:3px;min-height:calc(var(--cw)*1.42)}
.c07 .side .hand .card{--w:var(--cw);margin:0;transition:none}
.c07 .side .hand .card.gone{visibility:hidden}
.c07 .side.lost{opacity:.45}
.c07 .side.won .card{box-shadow:0 0 0 3px var(--gold),0 4px 8px rgba(0,0,0,.45)}
.c07 .side.won .tot{color:var(--gold)}
.c07 .hist{margin-top:auto}
.c07 .hist:empty{display:block;background:none}
.c07 .spots{display:grid;grid-template-columns:1fr .76fr 1fr;gap:6px;width:100%;flex:none}
.c07 .spot{position:relative;height:80px;border-radius:14px;border:2px solid #fff6;padding:6px 4px 0;color:#fff;display:flex;flex-direction:column;align-items:center;font-family:"Dela Gothic One";font-size:clamp(10px,3.7cqw,13px);line-height:1.1;white-space:nowrap}
.c07 .spot small{font-size:.85em;margin-left:3px}
.c07 .spot.p{background:#1c5cab}.c07 .spot.b{background:#b01c34}.c07 .spot.t{background:#1f7a4c}
.c07 .spot.on{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold)}
.c07 .spot:active{transform:translateY(2px)}
.c07 .spot .on1{display:flex;align-items:flex-end;justify-content:center;gap:5px;position:absolute;left:0;right:0;bottom:6px;pointer-events:none}
.c07 .spot .on1 b{font-weight:400;font-size:clamp(13px,4.7cqw,17px);color:#fff;line-height:1.6}
.c07 .spot.t .on1{gap:2px}.c07 .spot.t .on1 b{font-size:clamp(11px,3.8cqw,13px);line-height:2}
.bcPile{position:relative;width:28px;height:28px;flex:none}
.bcPile .bcChip{position:absolute;left:0;--c:28px}
.bcChip{--c:52px;--k:#e07a10;position:relative;display:flex;align-items:center;justify-content:center;width:var(--c);height:var(--c);border-radius:50%;flex:none;
  background:repeating-conic-gradient(from -11deg,#fff6e2 0 22deg,var(--k) 22deg 60deg);box-shadow:0 0 0 1px #0007,0 2px 0 1px #0007}
.bcChip.c500{--k:#d8456f}.bcChip.c1000{--k:#4d8a12}.bcChip.c5000{--k:#3a3140}
.bcChip::before{content:"";position:absolute;inset:14%;border-radius:50%;background:#fff6e2;box-shadow:0 0 0 1px #0004}
.bcChip img{position:relative;width:58%}
.c07 .bcCtl{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:10px;flex:none;margin-top:auto;height:68px}
.c07 .tray{display:flex;align-items:center;justify-content:space-between;gap:2px}
.c07 .tray button{position:relative;flex:1;height:100%;border:none;background:none;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-family:"Dela Gothic One";font-size:12px;line-height:1;color:#e8c9b0}
.c07 .tray button .bcChip{--c:44px;opacity:.6}
.c07 .tray button.sel{color:#fff}.c07 .tray button.sel .bcChip{opacity:1;box-shadow:0 0 0 1px #0007,0 0 0 4px var(--gold)}
.c07 .tray button:disabled{opacity:.3}
.c07 .bcCtl .big{border:none;border-radius:16px;font-family:"Dela Gothic One";font-size:clamp(15px,4.8vw,20px);line-height:1.2;white-space:nowrap;background:#ffb81c;color:#4a1a00;padding:0 4px}
.c07 .bcCtl .big small{display:block;font-size:15px}
.c07 .bcCtl .big.ride{background:#3a1d4a;color:#fff}.c07 .bcCtl .big.ride small{color:var(--gold)}
.c07 .bcCtl .big:active{transform:translateY(2px)}
.c07 .bcCtl .big:disabled{opacity:.4;pointer-events:none}
.c07.busy .bcCtl{opacity:.35;pointer-events:none}
.bcFly{position:fixed;z-index:39;pointer-events:none;margin:0}
/* 大きい札をめくる面 */
.c07{position:relative}
.bcPeel{position:absolute;left:-10px;right:-10px;bottom:-8px;z-index:20;display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 10px 0;touch-action:none;background:linear-gradient(#0a2417e6,#0a2417e6);border-radius:16px 16px 0 0;animation:endIn .12s}
.bcPeel.hot{background:#07140eF7}
.bcPeel .ttl{font-family:"Dela Gothic One";font-size:15px;line-height:1.2;color:#fff;flex:none}
.bcPeel .cand{display:flex;gap:4px;justify-content:center;width:100%;flex:none}
.bcPeel .cand i{flex:1;max-width:32px;aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-family:"Dela Gothic One";font-size:15px;color:#ffffffb0;background:#ffffff1c;transition:opacity .12s,transform .12s}
.bcPeel .cand i.w{background:var(--gold);color:#4a1a00}.bcPeel .cand i.t{background:#2fa86c;color:#fff}
.bcPeel .cand i.out{opacity:.13;transform:scale(.72)}
.bcPeel canvas{flex:none;transform-origin:0 0;will-change:transform}
.bcPeel .tip{position:absolute;left:0;right:0;bottom:8px;text-align:center;font-weight:800;font-size:13px;color:#ffe9d6;pointer-events:none;text-shadow:0 1px 2px #000}
@media (max-height:700px){.c07 .bcCtl{height:58px}.c07 .tray button .bcChip{--c:38px}.c07 .hist.runs{height:120px}.c07 .spot{height:74px}}
@media (max-height:600px){.c07 .hist.runs{height:92px}.c07 .hcol i{width:17px;height:17px}.c07 .hcol em{font-size:13px}.c07 .felt{gap:5px;padding-top:5px}.c07 .spot{height:66px}}
`);

/* ===== 音（チップ・札） ===== */
function noise(d,f,vol,q=1,when=0){ if(!Snd.on||!Snd.ctx) return; const c=Snd.ctx,t=c.currentTime+when,n=Math.max(1,Math.floor(c.sampleRate*d)),b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0);
  for(let i=0;i<n;i++) a[i]=(Math.random()*2-1)*(1-i/n); const s=c.createBufferSource(),l=c.createBiquadFilter(),g=c.createGain(); s.buffer=b; l.type='bandpass'; l.frequency.value=f; l.Q.value=q; g.gain.value=vol; s.connect(l).connect(g).connect(c.destination); s.start(t); }
const SE={ chip(){ noise(.03,4200,.5,2); noise(.04,3100,.35,2,.035); }, card(){ noise(.09,2200,.22,.7); }, turn(){ noise(.05,1500,.4,.8); Snd.tone(210,.05,'triangle',.05); },
  peel(){ noise(.05,3200,.1,.6); }, beat(){ Snd.tone(74,.11,'sine',.22); Snd.tone(62,.12,'sine',.16,.13); } };

/* ===== チップ ===== */
const chipHtml=v=>`<i class="bcChip c${v}"><img src="${IMG(CHIP[v])}"></i>`;
function pileEl(n){ const a=[]; let r=n; for(const v of [5000,1000,500,100]) while(r>=v&&a.length<12){ a.push(v); r-=v; } if(!a.length) a.push(100);
  const el=h(`<div class="bcPile">${a.map(chipHtml).join('')}</div>`); [...el.children].forEach((c,i)=>c.style.bottom=i*4+'px'); return el; }
const rectOf=e=>e.getBoundingClientRect();
// チップの山を a から b へ飛ばす
async function fly(n,a,b,ms){ const A=rectOf(a), B=rectOf(b), el=pileEl(n); el.classList.add('bcFly'); el.style.left=A.left+A.width/2-14+'px'; el.style.top=A.top+A.height/2-14+'px'; document.body.appendChild(el);
  const dx=B.left+B.width/2-A.left-A.width/2, dy=B.top+B.height/2-A.top-A.height/2;
  await el.animate([{transform:'none'},{transform:`translate(${dx*.5}px,${dy*.5-18}px)`,offset:.5},{transform:`translate(${dx}px,${dy}px)`}],{duration:ms,easing:'ease-in-out'}).finished.catch(()=>{}); el.remove(); }

/* ===== 札の絵（めくる大きい札。隅に数字を書かず、たい焼きの数で見せる） ===== */
const pic={}; const load=k=>pic[k]||(pic[k]=new Promise(r=>{ const i=new Image(); i.onload=()=>r(i); i.onerror=()=>r(null); i.src=IMG(k); }));
const SC=['#d9730a','#d8456f','#5a8a12','#7a3b10'];
const rr=(x,a,b,w,hh,r)=>x.roundRect?x.roundRect(a,b,w,hh,r):x.rect(a,b,w,hh); // 古いiPhoneには角丸の命令がない
function sheet(W,H,d,f){ const c=document.createElement('canvas'); c.width=W*d; c.height=H*d; const x=c.getContext('2d'); x.scale(d,d); x.beginPath(); rr(x,0,0,W,H,W*.08); x.clip(); f(x); return c; }
function put(x,im,cx,cy,w,hh){ if(!im) return; const k=Math.min(w/im.width,hh/im.height); x.drawImage(im,cx-im.width*k/2,cy-im.height*k/2,im.width*k,im.height*k); }
async function sheets(card,W,H,d){
  const pip=await load(SUITS[card.s].img), face=FACE_IMG[RANKS[card.r-1]], fi=face&&await load(face), t0=await load('t00');
  const front=no=>sheet(W,H,d,x=>{ x.fillStyle=face?'#ffe9bd':'#fffaf0'; x.fillRect(0,0,W,H);
    if(face){ x.strokeStyle=SC[card.s]; x.lineWidth=3; x.strokeRect(W*.1,H*.05,W*.8,H*.9); x.lineWidth=1.2; x.strokeRect(W*.135,H*.075,W*.73,H*.85); put(x,fi,W/2,H/2,W*.66,H*.6); put(x,pip,W*.24,H*.13,W*.17,W*.17); put(x,pip,W*.76,H*.87,W*.17,W*.17); }
    else for(const [px,py] of BC.PIP[card.r]) put(x,pip,W*px,H*py,W*(card.r===1?.56:.27),H*(card.r===1?.5:.17));
    x.strokeStyle='#d9b06a'; x.lineWidth=3; x.beginPath(); rr(x,0,0,W,H,W*.08); x.stroke();
    if(no){ const t=RANKS[card.r-1]; const mid=card.r>1&&card.r<=10, ty=mid?H*.52:H*.17; x.font=`${W*(mid?.5:.34)}px "Dela Gothic One"`; x.textAlign='center'; x.textBaseline='middle'; x.lineWidth=W*(mid?.09:.055); x.lineJoin='round'; x.strokeStyle='#fffaf0'; x.fillStyle=SC[card.s]; x.strokeText(t,W/2,ty); x.fillText(t,W/2,ty); } });
  const back=sheet(W,H,d,x=>{ const g=x.createLinearGradient(0,0,W*.4,H); g.addColorStop(0,'#e0263f'); g.addColorStop(1,'#7a0c22'); x.fillStyle=g; x.fillRect(0,0,W,H);
    x.strokeStyle='#ffd23f'; x.lineWidth=5; x.beginPath(); rr(x,0,0,W,H,W*.08); x.stroke(); x.lineWidth=1.5; x.beginPath(); rr(x,W*.08,W*.08,W*.84,H-W*.16,W*.05); x.stroke(); put(x,t0,W/2,H/2,W*.54,H*.4); });
  const sd=document.createElement('canvas'); sd.width=(W+28)*d; sd.height=(H+28)*d; const sx=sd.getContext('2d'); sx.scale(d,d); sx.shadowColor='#000a'; sx.shadowBlur=9*d; sx.shadowOffsetY=3*d; sx.fillStyle='#000'; sx.beginPath(); rr(sx,14,14,W,H,W*.08); sx.fill();
  return {front:front(false),open:front(true),back,sd};
}

/* ===== めくる =====
   下の端をつまんで上へ引くと、紙が丸まって裏の絵が上の行から見える。見えた所までで合わない数は、上の並びから消える */
function peel(card,o){ return new Promise(async done=>{
  const m=o.root, top=o.top, d=Math.min(3,devicePixelRatio||1);
  const box=h(`<div class="bcPeel${o.hot?' hot':''}"><div class="ttl">${o.title}</div><div class="cand">${o.cand.map((c,v)=>`<i class="${c}">${v}</i>`).join('')}</div></div>`);
  box.style.top=top-rectOf(m).top+'px'; m.appendChild(box);
  const room=rectOf(box).height-12-18-8-rectOf(box.children[1]).height-8-34, H=Math.round(Math.min(330,room)), W=Math.round(H/1.42), R=Math.max(10,H*.06), P=14;
  const cv=h(`<canvas width="${(W+P*2)*d}" height="${(H+P*2)*d}" style="width:${W+P*2}px;height:${H+P*2}px;margin-top:-6px"></canvas>`); box.appendChild(cv);
  const learned=TI.S.last.bcPeel||0; if(learned<4) box.appendChild(h('<div class="tip">上へ引いてめくる</div>'));
  const x=cv.getContext('2d'), S=await sheets(card,W,H,d).catch(()=>null); if(!box.isConnected) return done(false);
  if(!S){ box.remove(); return done(true); } // 絵が作れなければ、めくらずに開く
  // lift: つまんで持ち上げた長さ（0〜H）
  let lift=0, shown=false, over=false;
  function draw(L){
    x.setTransform(d,0,0,d,0,0); x.clearRect(0,0,W+P*2,H+P*2);
    const c=H-L, flat=L-Math.PI*R, tip=c-flat, sh=flat>0&&tip<0?-tip:0;
    x.translate(P,P+sh);
    if(L<H*.5) x.drawImage(S.sd,0,0,S.sd.width,(c+14)*d,-14,-14,W+28,c+14); if(c>0) x.drawImage(S.back,0,0,W*d,c*d,0,0,W,c);
    if(L<=0){ x.drawImage(S.sd,0,0,S.sd.width,S.sd.height,-14,-14,W+28,H+28); x.drawImage(S.back,0,0,W,H); return; }
    // めくれた紙の影
    const st=flat>0?tip:c-R*.2; if(st>0&&c>0){ const g=x.createLinearGradient(0,Math.max(0,st-16),0,st); g.addColorStop(0,'#0000'); g.addColorStop(1,'#0007'); x.fillStyle=g; x.fillRect(0,Math.max(0,st-16),W,Math.min(16,st)); }
    const row=(im,sy,y,z,sd)=>{ const k=1+z*.0011, w=W*k; x.drawImage(im,0,Math.max(0,Math.min(H*d-d,sy*d)),W*d,d*1.2,(W-w)/2,y,w,1.8); if(sd>0){ x.fillStyle=`rgba(20,8,0,${sd})`; x.fillRect((W-w)/2,y,w,1.8); } };
    for(let s=0;s<Math.min(L,Math.PI*R);s+=.8){ const a=s/R, y=c+R*Math.sin(a), z=R*(1-Math.cos(a)); if(a<Math.PI/2) row(S.back,c+s,y,z,.45*a/(Math.PI/2)); }
    for(let s=Math.PI*R/2;s<Math.min(L,Math.PI*R);s+=.5){ const a=s/R, y=c+R*Math.sin(a), z=R*(1-Math.cos(a)); row(S.front,H-c-s,y,z,.42*Math.pow(1-(a-Math.PI/2)/(Math.PI/2),1.4)); }
    if(flat>0){ const k=1+2*R*.0011, w=W*k; x.drawImage(S.front,0,0,W*d,flat*d,(W-w)/2,tip,w,flat+.6); }
  }
  const seen=()=>Math.max(0,(lift-Math.PI*R*.72)/H);
  const cs=[...box.querySelectorAll('.cand i')]; let n=10, told=false;
  function sync(){ const r=BC.rest(card.r,seen()); if(r.size===n) return; n=r.size; cs.forEach((e,i)=>e.classList.toggle('out',!r.has(i)));
    Snd.tick(); if(!told&&o.hot){ const k=new Set([...r].map(v=>o.cand[v])); if(k.size===1){ told=true; if(k.has('w')) Snd.reach(); else if(k.has('l')) Snd.tone(196,.3,'triangle',.07,0,.7); } } }
  const REST=R*.9;
  const run=(to,ms)=>new Promise(r=>{ const a=lift,t0=performance.now(); (function f(){ const t=Math.min(1,(performance.now()-t0)/ms); lift=a+(to-a)*t; draw(lift); t<1&&box.isConnected?requestAnimationFrame(f):r(); })(); });
  draw(0);
  // 伏せた札を手札の場所から持ってくる
  const A=rectOf(o.slot), B=rectOf(cv), k0=A.height/(H); o.slot.classList.add('gone');
  await cv.animate([{transform:`translate(${A.left-B.left-P*k0}px,${A.top-B.top-P*k0}px) scale(${k0})`},{transform:'none'}],{duration:o.fast()?90:170,easing:'ease-out'}).finished.catch(()=>{});
  if(!box.isConnected) return done(false);
  await run(REST,90);
  async function open(ms){ if(over) return; over=true; clearInterval(hb); box.querySelector('.tip')?.remove(); SE.turn();
    cs.forEach((e,i)=>e.classList.toggle('out',i!==(card.r>=10?0:card.r)));
    await run(H,ms); if(!box.isConnected) return done(false);
    x.setTransform(d,0,0,d,0,0); x.clearRect(0,0,W+P*2,H+P*2); x.drawImage(S.sd,P-14,P-14,W+28,H+28); x.drawImage(S.open,P,P,W,H);
    await sleep(o.hot?300:130);
    const C=rectOf(o.slot); box.style.background='none'; box.style.pointerEvents='none'; box.querySelector('.ttl').style.opacity=0; box.querySelector('.cand').style.opacity=0;
    await cv.animate([{transform:'none'},{transform:`translate(${C.left-B.left-P*k0}px,${C.top-B.top-P*k0}px) scale(${k0})`}],{duration:170,easing:'ease-in',fill:'forwards'}).finished.catch(()=>{});
    box.remove(); done(true); }
  // 決め手の札だけ、めくっている間に鼓動を鳴らす。見えるほど速くなる
  let down=null, moved=0, t0=0, lastS=0, beatAt=0;
  const hb=setInterval(()=>{ if(!box.isConnected){ clearInterval(hb); return; } if(o.hot&&down!==null&&performance.now()-beatAt>760-seen()*600){ beatAt=performance.now(); SE.beat(); } },40);
  box.onpointerdown=e=>{ e.preventDefault(); if(over) return; try{ box.setPointerCapture(e.pointerId); }catch(_){} down=e.clientY; moved=0; t0=performance.now(); };
  box.onpointermove=e=>{ if(down===null||over) return; const dy=down-e.clientY; down=e.clientY; moved+=Math.abs(dy); lift=Math.max(REST,Math.min(H,lift+dy*1.35)); draw(lift); if(Math.abs(lift-lastS)>9){ lastS=lift; SE.peel(); } sync();
    if(seen()>=.7){ TI.S.last.bcPeel=Math.min(9,(TI.S.last.bcPeel||0)+1); open(120); } };
  box.onpointerup=()=>{ if(down===null) return; down=null; if(moved<8&&performance.now()-t0<350){ TI.S.last.bcPeel=(TI.S.last.bcPeel||0)+.25; open(240); } };
  box.onpointercancel=()=>{ down=null; };
}); }

/* ===== 台 ===== */
let st, busy=false, chip=100, side='p', last=0, won=0, base=0, quick=false, fx=null, tok=0;
const q=s=>st.querySelector(s);
const msg=(t,hl)=>{ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); };
const here=t=>t===tok&&st&&st.isConnected;
const wait=async ms=>{ const t=tok, end=performance.now()+ms; while(performance.now()<end&&!(quick&&performance.now()>end-ms*.75)) await sleep(16); return here(t); };
function render(){
  st.innerHTML='';
  const hand=k=>`<div class="side ${k}" data-side="${k}"><div class="hd"><span class="nm">${NM[k]}</span><b class="tot"></b></div><div class="hand"></div></div>`;
  const spot=k=>`<button class="spot ${k}" data-s="${k}"><span>${NM[k]}<small>${RATE[k]}</small></span><div class="on1"></div></button>`;
  const m=h(`<div class="machine ck c07">${cabinet('t-casino',`<div class="screen"><div class="felt"><div class="ring"></div><img class="dealer" src="${IMG('t30')}">
    <div class="sides">${hand('p')}${hand('b')}</div>${HIST(HISTO)}
    <div class="spots">${spot('p')}${spot('t')}${spot('b')}</div></div></div>`)}
    <div class="msg" data-msg></div><div class="bcCtl" data-ctl></div>
    <div class="ctl2"><button data-how>あそびかた</button><button data-back hidden>あんこを戻す</button></div></div>`);
  st.appendChild(m);
  m.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>place(b.dataset.s));
  q('[data-back]').onclick=()=>{ if(busy) return; Snd.click(); refundCredit(); draw(); };
  q('[data-how]').onclick=()=>howTo('たい焼きバカラ',`<b>プレイヤー</b>と<b>バンカー</b>、合計が9に近いほうが勝ち。どちらが勝つか、同点かに賭けます。<br><br>合計は下1けただけ（7と8なら15で5）。Aは1、10と絵札は0。<br>2枚で足りないときは、きまりで3枚目が配られます。<br><br>プレイヤー 2倍、バンカー 1.95倍、同点 10倍。同点のとき、プレイヤーとバンカーに賭けた分は戻ります。<br>1回に賭けられるのは${fmt(CAP)}まで。勝ったら、もらった分を同じ場所に全部賭けられます（${fmt(RIDE)}まで）。<br><br>札は上へ引くと少しずつ、タップするとすぐめくれます。札は配る前に決まっていて、めくり方では変わりません。`);
  m.addEventListener('pointerdown',()=>{ if(busy) quick=true; });
  TI.creditDraw=()=>{ if(m.isConnected&&!busy) draw(); };
  q('[data-hist]').innerHTML=histHtml(histGet(ID),HISTO);
  draw(); if(!creditGet(ID)) msg('賭ける所をタップ');
}
const sideEl=k=>q(`[data-side=${k}]`), spotEl=k=>q(`[data-s=${k}]`);
function pile(k,n){ const e=spotEl(k).querySelector('.on1'); e.innerHTML=''; if(n>0) e.append(pileEl(n),h(`<b>${fmt(n)}</b>`)); }
function draw(){
  if(!st||!q('[data-ctl]')) return;
  const v=creditGet(ID), hand=TI.S.hand, ctl=q('[data-ctl]'); q('.machine').classList.toggle('busy',busy);
  if(!busy) for(const k of ['p','b','t']) pile(k,k===side?v:0);
  for(const k of ['p','b','t']) spotEl(k).classList.toggle('on',k===side&&(busy||v>0||last>0));
  q('[data-back]').hidden=busy||v<=0;
  if(busy) return;
  while(chip>100&&chip>hand+0&&v<CAP) chip=CHIPS[CHIPS.indexOf(chip)-1];
  ctl.innerHTML='';
  const ride=!v&&won>0&&won<=RIDE&&hand>=won&&side!=='t', again=!v&&last>0&&hand>=last;
  if(ride) ctl.appendChild(btn('big ride',`そのまま賭ける<small>${fmt(won)}</small>`,()=>play(won,true)));
  else { const t=h(`<div class="tray">${CHIPS.map(c=>`<button data-c="${c}" class="${c===chip?'sel':''}" ${hand<c||v>=CAP?'disabled':''}>${chipHtml(c)}${fmt(c)}</button>`).join('')}</div>`);
    t.onclick=e=>{ const b=e.target.closest('[data-c]'); if(!b||b.disabled) return; SE.chip(); chip=+b.dataset.c; TI.S.last.bcChip=chip; TI.save(); draw(); }; ctl.appendChild(t); }
  const go=again?btn('big',`もう1回<small>${fmt(last)}</small>`,()=>play(last,false)):btn('big','配る',()=>play(0,false)); go.disabled=!again&&v<=0; go.dataset.go=''; ctl.appendChild(go);
}
function btn(c,html,f){ const b=h(`<button class="${c}">${html}</button>`); b.onpointerdown=e=>{ e.preventDefault(); Snd.init(); if(!b.disabled&&!busy) f(); }; return b; }
function clearTable(){ fx&&fx.remove(); fx=null; for(const k of ['p','b']){ const e=sideEl(k); e.classList.remove('won','lost'); e.querySelector('.hand').innerHTML=''; e.querySelector('.tot').textContent=''; } }
// 賭ける場所をタップ：選んだチップを1枚置く。別の場所をタップしたら、置いた山ごと動かす
async function place(k){
  if(busy) return; Snd.init(); clearTable(); won=0; msg('');
  const v=creditGet(ID);
  if(v>0&&k!==side){ const from=spotEl(side).querySelector('.on1'); fly(v,from,spotEl(k),160); side=k; TI.S.last.bcSide=k; SE.chip(); draw(); return; }
  const add=Math.min(chip,CAP-v,Math.floor(TI.S.hand/100)*100); if(add<=0){ msg(v>=CAP?`ここまで（${fmt(CAP)}）`:'あんこが足りないよ'); return; }
  side=k; TI.S.last.bcSide=k; setAnko(TI.S.hand-add); creditSet(ID,v+add); draw(); SE.chip();
  const p=spotEl(k).querySelector('.bcPile'); p.lastElementChild.animate([{transform:'translateY(-26px)'},{transform:'none'}],{duration:130,easing:'ease-in'});
}
// 当たりの大きさは、最初に置いた額の何倍になったかで決める（のせて勝ち続けるほど派手になる）。札が出るので文字の帯は出さない
function cheer(m,el){ const c=centerOf(el);
  if(m>=10){ Snd.big(); flash('#ffd23f'); shake(true); party(2500); burst(c.x,c.y,26); rain(50); }
  else if(m>=3){ Snd.win(); flash(); shake(); burst(c.x,c.y,16); }
  else { Snd.coin(); burst(c.x,c.y,7); } }
/* 1回の勝負。n=0 なら置いたチップで、n>0 なら手持ちからその額を同じ場所に置いて配る。ride は勝ち分をのせた回 */
async function play(n,ride){
  if(busy) return;
  let bet=n; if(!n){ bet=creditGet(ID); if(bet<=0) return; TI.S.cr=null; TI.S.hand+=bet; }
  if(!TI.begin(ID,bet)){ if(!n){ TI.S.hand-=bet; creditSet(ID,bet); } msg('あんこが足りないよ'); return; }
  busy=true; quick=false; const t=++tok;
  if(!n){ setAnko.tok=(setAnko.tok||0)+1; const el=$('#ankoV'); if(el) el.textContent=fmt(TI.S.hand); $('#ankoBox')?.classList.remove('up','down'); }
  if(!ride){ base=bet; last=bet; }
  // 札と払いは先に決めて保存する（途中で閉じても、この結果で精算される）
  const deck=newDeck(8), r=BC.deal(()=>deck.pop()), pay=BC.payout(side,r.res,bet);
  TI.S.pend.res={pay}; histPush(ID,r.res); TI.save();
  clearTable(); FX.parts=[]; draw(); msg('');
  if(n){ fly(n,$('#ankoBox'),spotEl(side),200).then(()=>{ if(here(t)&&busy){ pile(side,n); SE.chip(); } }); } else pile(side,bet);
  // 4枚を伏せて配る
  const H={p:r.P,b:r.B}, up={p:[],b:[]}, hand={p:sideEl('p').querySelector('.hand'),b:sideEl('b').querySelector('.hand')}, D=rectOf(q('.dealer'));
  const giveOne=k=>{ const e=cardEl(null,{back:true}); hand[k].appendChild(e); const R=rectOf(e); e.animate([{transform:`translate(${D.left-R.left}px,${D.top-R.top}px) scale(.6)`},{transform:'none'}],{duration:150,easing:'ease-out'}); SE.card(); return e; };
  for(const k of ['p','b','p','b']){ giveOne(k); if(!await wait(85)) return; }
  if(!await wait(120)) return;
  const tot=k=>{ const e=sideEl(k).querySelector('.tot'); e.textContent=BC.pts(up[k]); e.animate([{transform:'scale(1.25)'},{transform:'none'}],{duration:140}); };
  const show=(k,i)=>{ up[k].push(H[k][i]); const e=cardEl(H[k][i]); hand[k].children[i].replaceWith(e); tot(k); return e; };
  const flip=(k,i)=>{ const e=show(k,i); e.animate([{transform:'rotateY(85deg)'},{transform:'none'}],{duration:130}); SE.turn(); };
  // 開く順：相手の2枚 → 自分の1枚目 →（指で）自分の2枚目 → 3枚目。同点に賭けた回はバンカー側を自分で開く
  const own=side==='p'?'p':'b', opp=own==='p'?'b':'p';
  const seq=[[opp,0],[opp,1],[own,0],[own,1]]; if(r.P[2]) seq.push(['p',2]); if(r.B[2]) seq.push(['b',2]);
  for(const [k,i] of seq){
    if(i===2){ if(!await wait(160)) return; giveOne(k); if(!await wait(170)) return; }
    // この札がどの数だと勝ち・負け・同点・まだ続くか
    const res=Array.from({length:10},(_,v)=>BC.after(up.p,up.b,k,v)), cand=res.map(x=>x===null?'':x===side?'w':x==='t'?'t':'l');
    // hot: この札で決まりそうで、勝つ数もそうでない数も残っている（出やすさは13枚中の枚数で数える）
    const n=f=>res.reduce((a,x,v)=>a+(f(x)?v?1:4:0),0), win=n(x=>x===side), hot=n(x=>x!==null)>=7&&win>0&&win<=11;
    // 自分の札はいつも指で。相手の札は、勝負がかかっているときだけ指で
    if(i>0&&k===own||hot){
      quick=false; const ok=await peel(H[k][i],{root:q('.machine'),top:rectOf(q('.sides')).bottom+8,slot:hand[k].children[i],title:`${NM[k]}の${i+1}枚目`,cand,hot,fast:()=>quick});
      if(!ok||!here(t)) return; show(k,i); if(!await wait(60)) return;
    } else { flip(k,i); if(!await wait(i===2?260:i===1?190:150)) return; }
  }
  // 決着
  quick=false;
  if(r.res==='t') ['p','b'].forEach(k=>sideEl(k).classList.add('won')); else { sideEl(r.res).classList.add('won'); sideEl(r.res==='p'?'b':'p').classList.add('lost'); }
  msg(r.res==='t'?`${r.p}対${r.b}で同点`:`${Math.max(r.p,r.b)}対${Math.min(r.p,r.b)}で${NM[r.res]}の勝ち`,pay>bet);
  q('[data-hist]').innerHTML=histHtml(histGet(ID),HISTO);
  const sp=spotEl(side).querySelector('.on1');
  if(pay>bet){
    // もらう分のチップが隣に並び、まとめて手持ちへ戻る
    await fly(pay-bet,q('.dealer'),sp,230); if(!here(t)) return; SE.chip(); pile(side,pay);
    cheer(pay/base,spotEl(side)); fx=endFx(q('.screen'),pay); const f=fx; setTimeout(()=>{ f.remove(); if(fx===f) fx=null; },1300);
    if(!await wait(260)) return; pile(side,0); fly(pay,spotEl(side),$('#ankoBox'),300);
    won=pay;
  } else if(pay>0){ if(!await wait(200)) return; pile(side,0); SE.chip(); fly(pay,spotEl(side),$('#ankoBox'),260); won=0; }
  else { Snd.tone(196,.16,'triangle',.06,0,.8); pile(side,0); fly(bet,spotEl(side),q('.dealer'),260); won=0; if(!await wait(150)) return; }
  TI.finish(ID,bet,pay,{});
  busy=false; draw();
  if(TI.S.hand<100) checkBroke();
}
TI.add({id:ID,no:ID,area:'C',name:'たい焼きバカラ',img:'t30',sec:8,kind:'luck',prices:[100,CAP],maxPay:'10倍',
  mount(s){ st=s; busy=false; tok++; won=0; last=0; side=TI.S.last.bcSide||'p'; chip=CHIPS.includes(TI.S.last.bcChip)?TI.S.last.bcChip:100; ['t00','t07','t29','t23','t37','t32','t03'].forEach(load); render(); },
  unmount(){ busy=false; tok++; fx&&fx.remove(); fx=null; document.querySelectorAll('.bcFly').forEach(e=>e.remove()); },
  busy:()=>busy,
});
// 並びは今までどおり C06 と C08 の間
{ const a=TI.machines, i=a.findIndex(m=>m.id==='C08'); if(i>=0) a.splice(i,0,a.pop()); }
})();
