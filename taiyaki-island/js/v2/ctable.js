/* カジノの新しい枠（2026-12-28）。バカラ（c07.js）の流れを、ほかの台でも使えるように分けたもの
   チップを置く → 1回遊ぶ → チップが動く → 「もう1回」か「そのまま賭ける」ですぐ次。
   台ごとに書くのは、絵（scene）と1回分の進み方（round）だけ。結果は動かす前に g.hold で保存する */
const CT=(function(){
// 1,000・5,000・10,000（2026-12-28 森さん）。50,000 は置いた山と勝った山の絵だけに使う
const CHIPS=[1000,5000,10000], MIN=CHIPS[0], CHIP={1000:'t00',5000:'t07',10000:'t29',50000:'t03'};
v2css('ctableCss',`
.bcPile{position:relative;width:28px;height:28px;flex:none}
.bcPile .bcChip{position:absolute;left:0;--c:28px}
.bcChip{--c:52px;--k:#e07a10;position:relative;display:flex;align-items:center;justify-content:center;width:var(--c);height:var(--c);border-radius:50%;flex:none;
  background:repeating-conic-gradient(from -11deg,#fff6e2 0 22deg,var(--k) 22deg 60deg);box-shadow:0 0 0 1px #0007,0 2px 0 1px #0007}
.bcChip.c5000{--k:#d8456f}.bcChip.c10000{--k:#4d8a12}.bcChip.c50000{--k:#3a3140}
.bcChip::before{content:"";position:absolute;inset:14%;border-radius:50%;background:#fff6e2;box-shadow:0 0 0 1px #0004}
.bcChip img{position:relative;width:58%}
.bcFly{position:fixed;z-index:39;pointer-events:none;margin:0}
.endFx.lose.soft{background:none}.endFx.lose.soft img{width:25%}
.endFx.lose.ctLose img{animation:ctDrop .42s ease-in}
@keyframes ctDrop{0%{transform:translateY(-130%);opacity:0}55%{transform:none;opacity:1}72%{transform:translateY(-14%) rotate(-5deg)}100%{transform:none}}
.endFx.back b{font-family:"Dela Gothic One";font-weight:400;font-size:24px;line-height:1;padding:12px 18px;border-radius:14px;background:#2a1a3ce8;color:#fff;animation:endIn .15s}
.bcCtl{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:10px;flex:none;margin-top:auto;height:68px}
.bcCtl .tray{display:flex;align-items:center;justify-content:space-between;gap:2px}
.bcCtl .tray button{position:relative;flex:1;height:100%;border:none;background:none;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-family:"Dela Gothic One";font-size:clamp(10px,2.95vw,12px);letter-spacing:-.3px;line-height:1;color:#e8c9b0}
.bcCtl .tray button .bcChip{--c:44px;opacity:.6}
.bcCtl .tray button.sel{color:#fff}.bcCtl .tray button.sel .bcChip{opacity:1;box-shadow:0 0 0 1px #0007,0 0 0 4px var(--gold)}
.bcCtl .tray button:disabled{opacity:.3}
.bcCtl .big{border:none;border-radius:16px;font-family:"Dela Gothic One";font-size:clamp(15px,4.8vw,20px);line-height:1.2;white-space:nowrap;background:#ffb81c;color:#4a1a00;padding:0 4px}
.bcCtl .big small{display:block;font-size:15px}
.bcCtl .big.ride{background:#3a1d4a;color:#fff}.bcCtl .big.ride small{color:var(--gold)}
.bcCtl .big:active{transform:translateY(2px)}
.bcCtl .big:disabled{opacity:.4;pointer-events:none}
/* ここから下は新しい枠の台だけ */
.ct .hand{display:flex;justify-content:center}
.ct .tot{font-family:"Dela Gothic One";font-weight:400;font-size:34px;line-height:1;color:#fff;text-align:center}
.ct.ck .felt{gap:8px;padding:8px 6px 6px}
.ct .tray.drop button{color:#fff}.ct .tray.drop button .bcChip{opacity:1}
.ct .bcCtl.n1{grid-template-columns:1fr}.ct .bcCtl.n3{grid-template-columns:1fr 1fr 1fr;gap:8px}
.ct .bcCtl.n3 .big{font-size:clamp(14px,4.4vw,18px)}.ct .bcCtl.n3 .big small{font-size:14px}
.ct.busy:not(.asking) .bcCtl{opacity:.35;pointer-events:none}
.ct .ctSpot{display:flex;align-items:center;justify-content:center;gap:7px;height:44px;min-width:128px;padding:0 14px;border-radius:22px;border:2px solid #fff6;flex:none;color:#fff;font-family:"Dela Gothic One";font-size:18px;line-height:1;background:#0003}
.ct .ctSpot[hidden]{display:none}
.ct .ctSpot b{font-weight:400}.ct .ctSpot.on{border-color:var(--gold)}
.ct .ctCand{display:flex;gap:4px;justify-content:center;flex:none;height:30px}
.ct .ctCand i{width:min(30px,8.1cqw);height:min(30px,8.1cqw);border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-family:"Dela Gothic One";font-size:14px;color:#fff;background:#ffffff33;transition:opacity .12s,transform .12s}
.ct .ctCand i.w{background:var(--gold);color:#4a1a00}.ct .ctCand i.t{background:#2fa86c}
.ct .ctCand i.l{color:#ffffff90;background:#0006}.ct .ctCand i.out{opacity:.13;transform:scale(.72)}
.ct .ctCand i.hit{transform:scale(1.18);opacity:1}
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
@media (max-height:700px){.bcCtl{height:58px}.bcCtl .tray button .bcChip{--c:38px}}
`);
// 手持ちがいちばん小さいチップに足りず、何も押せないときの理由
const POOR=()=>`チップは${fmt(MIN)}から。あと${fmt(MIN-TI.S.hand)}足りません`;
/* ===== 音（チップ・札） ===== */
function noise(d,f,vol,q=1,when=0){ if(!Snd.on||!Snd.ctx) return; const c=Snd.ctx,t=c.currentTime+when,n=Math.max(1,Math.floor(c.sampleRate*d)),b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0);
  for(let i=0;i<n;i++) a[i]=(Math.random()*2-1)*(1-i/n); const s=c.createBufferSource(),l=c.createBiquadFilter(),g=c.createGain(); s.buffer=b; l.type='bandpass'; l.frequency.value=f; l.Q.value=q; g.gain.value=vol; s.connect(l).connect(g).connect(c.destination); s.start(t); }
const SE={ chip(){ noise(.03,4200,.5,2); noise(.04,3100,.35,2,.035); }, card(){ noise(.09,2200,.22,.7); }, turn(){ noise(.05,1500,.4,.8); Snd.tone(210,.05,'triangle',.05); },
  peel(){ noise(.05,3200,.1,.6); }, beat(){ Snd.tone(74,.11,'sine',.22); Snd.tone(62,.12,'sine',.16,.13); }, dice(v=.4){ noise(.025,2600,v,1.4); noise(.03,900,v*.6,1); },
  lose(soft){ (soft?[262,208]:[294,247,185]).forEach((f,i,a)=>Snd.tone(f,i<a.length-1?.12:.3,'triangle',soft?.05:.08,i*.13)); } };
/* ===== チップ ===== */
const chipHtml=v=>`<i class="bcChip c${v}"><img src="${IMG(CHIP[v])}"></i>`;
function pileEl(n,max=12){ const a=[]; let r=n; for(const v of [50000,10000,5000,1000]) while(r>=v&&a.length<max){ a.push(v); r-=v; } if(!a.length) a.push(MIN);
  const el=h(`<div class="bcPile">${a.map(chipHtml).join('')}</div>`); [...el.children].forEach((c,i)=>c.style.bottom=i*4+'px'); return el; }
const rectOf=e=>e.getBoundingClientRect();
// チップの山を a から b へ飛ばす
async function fly(n,a,b,ms){ if(!a||!b) return; const A=rectOf(a), B=rectOf(b), el=pileEl(n); el.classList.add('bcFly'); el.style.left=A.left+A.width/2-14+'px'; el.style.top=A.top+A.height/2-14+'px'; document.body.appendChild(el);
  const dx=B.left+B.width/2-A.left-A.width/2, dy=B.top+B.height/2-A.top-A.height/2;
  await el.animate([{transform:'none'},{transform:`translate(${dx*.5}px,${dy*.5-18}px)`,offset:.5},{transform:`translate(${dx}px,${dy}px)`}],{duration:ms,easing:'ease-in-out'}).finished.catch(()=>{}); el.remove(); }
// 当たりの大きさは、最初に置いた額の何倍になったかで決める（のせて勝ち続けるほど派手になる）。札が出るので文字の帯は出さない
function cheer(m,el){ const c=centerOf(el);
  if(m>=10){ Snd.big(); flash('#ffd23f'); shake(true); party(2500); burst(c.x,c.y,26); rain(50); }
  else if(m>=3){ Snd.win(); flash(); shake(); burst(c.x,c.y,16); }
  else { Snd.coin(); burst(c.x,c.y,7); } }

/* ===== 結果の見せ方（2027-01-02 森さん「カジノ台全部勝利演出と、ハズレ演出見直して」）=====
   勝ち: 「あんこ +額」の札と、飛び出すたい焼き。最初の額の3倍からは光ってゆれ、10倍からはたい焼きが降る（endFx と cheer）
   外れ: 泣くたい焼きが台に落ちてきて、音が下がる。大将のいる台は、大将が笑う。soft は小さく、台も暗くしない
   戻るだけ（引き分け、一部だけ当たって増えなかったとき）: 額の小さい札だけ。勝ちにも外れにも見せない
   どれも次の1回のボタンを待たせない。次を始めたら消える */
const scrOf=st=>st.querySelector('.screen,.bjS,.pkS');
function gone(f,ms){ setTimeout(()=>f.remove(),ms); return f; }
// mid: 台のどの高さを真ん中にして出すか（数字の台などを隠さないとき）
const low=(f,mid)=>{ if(mid){ f.style.boxSizing='border-box'; f.style[mid>.5?'paddingTop':'paddingBottom']=parseFloat(f.style.height)*Math.abs(mid*2-1)+'px'; } return f; };
function lose(st,o={}){ SE.lose(o.soft); const f=low(endFx(scrOf(st),0),o.mid); f.classList.add('ctLose'); if(o.soft) f.classList.add('soft'); if(o.img) f.firstElementChild.src=IMG(o.img); return gone(f,1100); }
function back(st,pay,o={}){ const f=low(endFx(scrOf(st),0),o.mid); f.className='endFx back'; f.innerHTML=`<b>${fmt(pay)} もどる</b>`; return gone(f,1100); }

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
   下の端をつまんで上へ引くと、紙が丸まって裏の絵が上の行から見える。見えた所までで合わない数は、上の並びから消える
   o={root,top,slot,title,cand[0〜9の札の色],names[丸の文字],hot,fast(),cls,side(わきに置くもの)} */
function peel(card,o){ return new Promise(async done=>{
  const m=o.root, top=o.top, d=Math.min(3,devicePixelRatio||1);
  const box=h(`<div class="bcPeel${o.hot?' hot':''} ${o.cls||''}">${o.title?`<div class="ttl">${o.title}</div>`:''}<div class="cand">${o.cand.map((c,v)=>`<i class="${c}">${o.names?o.names[v]:v}</i>`).join('')}</div></div>`);
  box.style.top=top-rectOf(m).top+'px'; if(o.side) box.appendChild(o.side); m.appendChild(box);
  const room=rectOf(box).height-12-18-8-rectOf(box.querySelector('.cand')).height-8-34, H=Math.round(Math.min(330,room)), W=Math.round(H/1.42), R=Math.max(10,H*.06), P=14;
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
    Snd.tick(); if(!told&&o.hot){ const k=new Set([...r].map(v=>o.cand[v])); if(k.size===1){ told=true; if(k.has('w')) Snd.reach(); else if((k.has('l')||k.has('b'))) Snd.tone(196,.3,'triangle',.07,0,.7); } } }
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
    const C=rectOf(o.slot); box.style.background='none'; box.style.pointerEvents='none'; box.querySelectorAll('.ttl,.cand,.side').forEach(e=>e.style.opacity=0);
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

/* ===== 台 =====
   o={id,name,img,sec,maxPay,cap,ride,go,how,scene(),idle(g),round(g,bet)→{pay,said,win,big（祝い方の大きさ。なければ最初の額の何倍か）},spots,hist}
   spots がある台（ルーレット）は、選んだチップを [data-s] に何か所でも置ける。ない台は、チップを押すとそのまま置かれる
   spots の台の置いたチップの絵は pile(g,要素,額)。置いたあとは placed、終わったあとは done が呼ばれる
   bare は台の枠なしで場面を全面に出す。大将の顔は .dealer、払いが出てくる山は [data-bank]。win(g,払い,賭けた額) があれば、共通の札の代わりに台で見せる
   ride は「そのまま賭ける」の上限（0なら出さない）。canRide(bets) で止めることもできる */
function table(o){
  const ID=o.id, CAP=o.cap||10000;
  let st, busy=false, chip=MIN, bets={}, last=null, won=0, base=0, quick=false, fx=null, tok=0, pick=null, tap0=0, tap1=0;
  const q=s=>st.querySelector(s), sum=b=>b?Object.values(b).reduce((a,x)=>a+x,0):0;
  const here=t=>t===tok&&st&&st.isConnected;
  const g={ q, data:{}, get st(){ return st; }, get bets(){ return bets; }, get quick(){ return quick; }, get busy(){ return busy; }, get asking(){ return !!pick; },
    calm(){ quick=false; },
    msg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); },
    // 待つ。台をタップしたら早く進む。離れたら false
    async wait(ms){ const t=tok, end=performance.now()+ms; while(performance.now()<end&&!(quick&&performance.now()>end-ms*.75)) await sleep(16); return here(t); },
    // f(0〜1) を毎コマ呼ぶ。タップで早送り。離れたら false
    run(ms,f){ const t=tok; return new Promise(r=>{ let k=0, p=performance.now(); (function s(){ if(!here(t)) return r(false); const n=performance.now(); k=Math.min(1,k+(n-p)/ms*(quick?3.5:1)); p=n; f(k); k<1?requestAnimationFrame(s):r(true); })(); }); },
    // 下のボタンで選んでもらう。l=[{v,label,sub,cls,off}]。bare はボタンを出さず、盤の上の choose だけで選ぶ
    acts(l,bare){ const c=q('[data-ctl]'); c.innerHTML=''; c.className='bcCtl n'+l.length; q('.machine').classList.add('asking'); const t=tok;
      return new Promise(res=>{ pick=v=>{ if(!pick||!here(t)) return; const b=l.find(x=>x.v===v); if(!b||b.off) return; pick=null; quick=false; q('.machine').classList.remove('asking'); res(v); };
        if(!bare) for(const b of l){ const e=btn('big '+(b.cls||''),`${b.label}${b.sub?`<small>${b.sub}</small>`:''}`,()=>pick&&pick(b.v)); e.disabled=!!b.off; e.dataset.a=b.v; c.appendChild(e); } }); },
    rested:()=>tap1-tap0>=300, // 連打の続きで触ったのではないとき
    end(){ pick=null; quick=false; q('.machine').classList.remove('asking'); }, // 盤の上で終わったとき、出したボタンを引っこめる
    choose(v){ if(pick){ pick(v); return !pick; } return false; }, // 盤の上の指の動きから選ぶとき
    label(v,t,sub){ const e=q(`[data-a="${v}"]`); if(e) e.innerHTML=t+(sub?`<small>${sub}</small>`:''); return e; },
    hold(p){ if(TI.S.pend){ TI.S.pend.res={pay:Math.floor(p)}; TI.save(); } },
    more(n){ if(!TI.S.pend||!pay(n)) return false; TI.S.pend.bet+=n; TI.save(); return true; },
    spot, pile, cand(l){ const e=q('[data-cand]'); e.innerHTML=l.map(x=>`<i class="${x.c||''}">${x.t}</i>`).join(''); return [...e.children]; },
    histPush(v){ histPush(ID,v); }, hist(){ const e=q('[data-hist]'); if(e) e.innerHTML=histHtml(histGet(ID),o.hist); },
    place(k){ place(k,chip); }, go(){ const b=q('[data-go]'); if(b&&!b.disabled&&!busy) b.onpointerdown(new Event('x')); },
    from(e,el,ms=170){ const R=rectOf(e), D=rectOf(el||q('.dealer')); SE.card(); return e.animate([{transform:`translate(${D.left-R.left}px,${D.top-R.top}px) scale(.6)`},{transform:'none'}],{duration:quick?ms*.4:ms,easing:'ease-out'}).finished.catch(()=>{}); },
  };
  function spot(k='x'){ return q(`[data-s="${k}"]`); }
  function pile(k,n){ const e=spot(k); if(!e) return; e.classList.toggle('on',n>0); if(o.pile) return o.pile(g,e,n); const w=e.querySelector('.on1')||e; w.innerHTML=''; if(n>0) w.append(pileEl(n),h(`<b>${fmt(n)}</b>`)); }
  const piles=()=>o.spots?st.querySelectorAll('[data-s]').forEach(e=>pile(e.dataset.s,bets[e.dataset.s]||0)):pile('x',sum(bets));
  function btn(c,html,f){ const b=h(`<button class="${c}">${html}</button>`); b.onpointerdown=e=>{ e.preventDefault(); e.stopPropagation(); Snd.init(); if(!b.disabled) f(); }; return b; }
  function render(){
    st.innerHTML='';
    const m=h(`<div class="machine ck ct ${ID.toLowerCase()}">${o.bare?o.scene(g):cabinet('t-casino',`<div class="screen"><div class="felt"><div class="ring"></div><img class="dealer" src="${IMG(o.img)}">${o.scene(g)}</div></div>`)}
      <div class="msg" data-msg></div><div class="bcCtl" data-ctl></div>
      <div class="ctl2"><button data-how>あそびかた</button><button data-back hidden>あんこを戻す</button></div></div>`);
    st.appendChild(m);
    q('[data-back]').onclick=()=>{ if(busy) return; Snd.click(); refundCredit(); bets={}; draw(); };
    q('[data-how]').onclick=()=>howTo(o.name,o.how);
    m.addEventListener('pointerdown',()=>{ tap0=tap1; tap1=performance.now(); },true);
    m.addEventListener('pointerdown',e=>{ if(busy&&(!pick||g.data.skip&&!e.target.closest('[data-ctl],.plc,.hold'))) quick=true; });
    if(o.spots) m.addEventListener('click',e=>{ const b=e.target.closest('[data-s]'); if(b) place(b.dataset.s,chip); });
    TI.creditDraw=()=>{ if(m.isConnected&&!busy) draw(); };
    g.hist(); o.idle(g); draw(); if(!creditGet(ID)) g.msg(TI.S.hand<MIN?POOR():o.spots?'賭ける所をタップ':'チップを置いて 始める');
  }
  function draw(){
    if(!st||!q('[data-ctl]')) return;
    const m=q('.machine'); m.classList.toggle('busy',busy); m.classList.remove('asking');
    let v=creditGet(ID), hand=TI.S.hand; const ctl=q('[data-ctl]'); if(!v&&!busy) bets={};
    q('[data-back]').hidden=busy||v<=0; if(busy) return;
    piles();
    while(chip>MIN&&chip>hand&&v<CAP) chip=CHIPS[CHIPS.indexOf(chip)-1];
    ctl.innerHTML=''; ctl.className='bcCtl';
    const L=sum(last), ride=!v&&won>0&&o.ride&&won<=o.ride&&hand>=won&&(!o.canRide||o.canRide(last)), again=!v&&L>0&&hand>=L;
    if(ride) ctl.appendChild(btn('big ride',`そのまま賭ける<small>${fmt(won)}</small>`,()=>play({[Object.keys(last)[0]]:won},true)));
    else { const t=h(`<div class="tray${o.spots?'':' drop'}">${CHIPS.map(c=>`<button data-c="${c}" class="${o.spots&&c===chip?'sel':''}" ${hand<c||v+(o.spots?1:c)>CAP?'disabled':''}>${chipHtml(c)}${fmt(c)}</button>`).join('')}</div>`);
      t.onclick=e=>{ const b=e.target.closest('[data-c]'); if(!b||b.disabled) return; chip=+b.dataset.c; if(o.spots){ SE.chip(); TI.S.last.bcChip=chip; TI.save(); draw(); } else place('x',chip); }; ctl.appendChild(t); }
    const go=again?btn('big',`もう1回<small>${fmt(L)}</small>`,()=>play(last,false)):btn('big',o.go||'配る',()=>play(null,false)); go.disabled=!again&&v<=0; go.dataset.go=''; ctl.appendChild(go);
  }
  function clear(){ fx&&fx.remove(); fx=null; o.idle(g); }
  function place(k,c){
    if(busy) return; Snd.init(); if(won||g.data.done){ clear(); g.data.done=false; } won=0; g.msg('');
    const v=creditGet(ID), add=Math.min(c,CAP-v,Math.floor(TI.S.hand/MIN)*MIN); if(add<=0){ g.msg(v>=CAP?`ここまで（${fmt(CAP)}）`:'あんこが足りないよ'); return; }
    const nb=v?{...bets}:{}; nb[k]=(nb[k]||0)+add; setAnko(TI.S.hand-add); creditSet(ID,v+add); bets=nb; draw(); SE.chip(); o.placed&&o.placed(g,bets);
    const p=spot(k)?.querySelector('.bcPile'); p&&p.lastElementChild.animate([{transform:'translateY(-26px)'},{transform:'none'}],{duration:130,easing:'ease-in'});
  }
  /* 1回遊ぶ。nb があれば手持ちからその置き方で、なければ置いてあるチップで始める。ride は勝ち分をのせた回 */
  async function play(nb,ride){
    if(busy) return;
    const fresh=!nb, put={...bets}; let bet; if(fresh){ bet=creditGet(ID); if(bet<=0) return; TI.S.cr=null; TI.S.hand+=bet; } else { bet=sum(nb); nb={...nb}; }
    if(!TI.begin(ID,bet)){ if(fresh){ TI.S.hand-=bet; creditSet(ID,bet); } g.msg('あんこが足りないよ'); return; }
    TI.S.pend.res={pay:0};
    bets=fresh?put:nb; // 引くときに画面が描き直されて、置き方が消えることがある
    busy=true; quick=false; const t=++tok;
    if(fresh){ setAnko.tok=(setAnko.tok||0)+1; const el=$('#ankoV'); if(el) el.textContent=fmt(TI.S.hand); $('#ankoBox')?.classList.remove('up','down'); }
    if(!ride){ base=bet; last={...bets}; }
    clear(); FX.parts=[]; draw(); g.msg('');
    piles();
    if(!fresh){ const e=spot(Object.keys(bets)[0]); fly(bet,$('#ankoBox'),e,190).then(()=>{ if(here(t)) SE.chip(); }); }
    const r=await o.round(g,bet); if(!here(t)||!r) return;
    // 決着
    quick=false; pick=null; const total=TI.S.pend?TI.S.pend.bet:bet, up=r.pay>total, D=q('.dealer');
    const W=r.win||(r.pay>0?Object.keys(bets):[]), L=Object.keys(bets).filter(k=>!W.includes(k)), A=e=>e&&(e.querySelector('.bcPile')||e);
    g.msg(r.said||'',up); g.hist(); g.data.done=true;
    for(const k of L){ if(!r.gone) fly(o.spots?bets[k]:total,A(spot(k)),D,260); pile(k,0); }
    if(r.pay>0){ const s=spot(W[0]);
      if(up){ if(!r.piled){ await fly(r.pay-total,q('[data-bank]')||D,s,210); if(!here(t)) return; SE.chip(); pile(W[0],r.pay); }
        cheer(r.big||r.pay/base,o.bare?D:s); if(o.win) o.win(g,r.pay,total); else { fx=low(endFx(q('.screen'),r.pay),o.mid); const f=fx; setTimeout(()=>{ f.remove(); if(fx===f) fx=null; },1300); } }
      else if(o.back) o.back(g,r.pay); else fx=back(st,r.pay,{mid:o.mid});
      if(!await g.wait(up?260:160)) return; const a=A(s); for(const k of W) pile(k,0); fly(r.pay,a.isConnected?a:s,$('#ankoBox'),280); SE.chip(); won=up?r.pay:0; }
    else { won=0; if(typeof o.lose==='function'){ SE.lose(); o.lose(g,r); } else if(o.lose!=='own') fx=lose(st,{soft:o.lose==='soft',img:o.loseImg,mid:o.mid}); if(!await g.wait(170)) return; }
    TI.finish(ID,total,r.pay,{});
    busy=false; draw(); o.done&&o.done(g);
    if(TI.S.hand<MIN){ setTimeout(()=>{ if(here(t)&&!busy&&!creditGet(ID)) g.msg(POOR()); },1400); checkBroke(); }
  }
  TI.add({id:ID,no:ID,area:'C',name:o.name,img:o.img,sec:o.sec,kind:'luck',prices:[MIN,CAP],maxPay:o.maxPay,
    mount(s){ st=s; busy=false; tok++; won=0; last=null; bets={}; pick=null; g.data={}; chip=CHIPS.includes(TI.S.last.bcChip)?TI.S.last.bcChip:MIN; render(); },
    unmount(){ busy=false; tok++; pick=null; fx&&fx.remove(); fx=null; o.leave&&o.leave(g); document.querySelectorAll('.bcFly').forEach(e=>e.remove()); },
    busy:()=>busy,
  });
  return g;
}
return {CHIPS,CHIP,MIN,POOR,noise,SE,chipHtml,pileEl,rectOf,fly,cheer,lose,back,load,peel,table};
})();
