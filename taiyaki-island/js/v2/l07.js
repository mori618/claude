/* L07 目押しスロット：レバーで回し、3つのSTOPで1本ずつ自分で止める（2026-12-14 の試作をもとに 12-28 島の台に）。
   ルールは js/logic/l07.js。4台あり、台ごとの設定（当たりやすさ）は js/logic/settei.js。座っている台は TI.S.seat7（1〜4）。かける額は無印・2と同じで、決めた額をレバーのたびに払う。
   途中で閉じても、同じ当たり・止めたリールのまま続きから始まる（pend.mo）。 */
(function(){
const M=L07, ID='L07', SPEED=17, RAMP=.22; // 1秒17コマ。回り始めてから RAMP 秒で最高速
const BETS=V2.LPRICES;
const LINE_COL=['#ffd23f','#ff5a8a','#5ad6ff','#7dff6a','#b86bff']; // 無印の線の色。右上がりだけ、オレンジの絵に重なっても見える紫
v2css('l07Css',`
.m7{justify-content:flex-end;gap:0}
.m7>.cab{flex:none;margin:auto 0 14px;padding:14px 10px 14px}
.m7 .pb{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin-bottom:8px}
.m7 .pb div{display:flex;flex-direction:column;align-items:center;border-radius:8px;background:#3a0612;padding:1px 0 2px}
.m7 .pb img{height:26px;width:34px;object-fit:contain}
.m7 .pb b{font-family:"Dela Gothic One","M PLUS Rounded 1c";font-weight:400;font-size:13px;line-height:1.1;color:#ffe9b0;white-space:nowrap}
.m7 .pb div:first-child img{border-radius:6px;background:linear-gradient(180deg,#ffe889,#ffc21f)}
.m7 .pb div.on{background:var(--gold)}.m7 .pb div.on b{color:#6d0a1e}
.m7 .screen{flex:none;padding:7px}
.m7 .reels{position:relative;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.m7 .reel{position:relative;height:calc(var(--h)*3);overflow:hidden;border-radius:10px;
  background:linear-gradient(180deg,#f3dcb0 0%,var(--cream) 18%,#fffdf6 50%,var(--cream) 82%,#f3dcb0 100%)}
.m7 .reel::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:10px;box-shadow:inset 0 14px 14px -8px rgba(60,20,0,.45),inset 0 -14px 14px -8px rgba(60,20,0,.45)}
.m7 .strip{position:absolute;left:0;top:0;width:100%;will-change:transform}
.m7 .cell{height:var(--h);display:flex;align-items:center;justify-content:center}
.m7 .cell img{width:88%;height:88%;object-fit:contain;pointer-events:none}
.m7 .cell.G{background:linear-gradient(180deg,#ffe889,#ffc21f)}
.m7 .cell.hit img{filter:drop-shadow(0 0 7px #ffb400) drop-shadow(0 0 3px #fff);animation:m7hit .4s ease-in-out infinite alternate}
@keyframes m7hit{to{transform:scale(1.14) rotate(-4deg)}}
.m7 .dimmed .cell:not(.hit){opacity:.3}
.m7 .cell{transition:opacity .15s}
.m7 svg.ln{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:2}
.m7 svg.ln polyline{fill:none;stroke-width:6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:14 8;animation:m7dash .5s linear infinite;filter:drop-shadow(0 0 3px #6d0a1e)}
@keyframes m7dash{to{stroke-dashoffset:-22}}
.m7amt{position:fixed;z-index:41;display:flex;align-items:center;justify-content:center;pointer-events:none;
  font-family:"Dela Gothic One","M PLUS Rounded 1c";font-size:58px;line-height:1;color:var(--gold);-webkit-text-stroke:7px #6d0a1e;paint-order:stroke fill;animation:m7amt .3s cubic-bezier(.2,1.7,.4,1) both}
.m7amt.out{animation:m7out .2s ease-in forwards}
@keyframes m7amt{from{transform:scale(.3);opacity:0}}
@keyframes m7out{to{transform:translateY(-24px);opacity:0}}
.m7 .stops{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:0 7px;margin-top:10px}
.m7 .stop{height:var(--sh,66px);border:none;border-radius:18px;font-family:"Dela Gothic One","M PLUS Rounded 1c";font-size:19px;letter-spacing:1px;
  background:#4a1420;color:#a06a6a;box-shadow:0 6px 0 #24060c;touch-action:none}
.m7 .stop.on{background:radial-gradient(circle at 50% 30%,#ffe58a,#ffb21a 60%,#e07a00);color:#6d0a1e;box-shadow:0 6px 0 #7a3b06}
.m7 .stop.down{transform:translateY(5px);box-shadow:0 1px 0 #24060c}
.m7 .deck{width:100%;flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 4px}
.m7 .bet{display:flex;align-items:center;gap:6px}
.m7 .bet button{width:56px;height:56px;border:none;border-radius:16px;background:#4a2a5a;color:#fff;box-shadow:0 4px 0 #1c0c26;display:flex;align-items:center;justify-content:center}
.m7 .bet button svg{width:22px;height:22px;stroke:currentColor;stroke-width:4;stroke-linecap:round;fill:none}
.m7 .bet button:active{transform:translateY(3px);box-shadow:0 1px 0 #1c0c26}
.m7 .bet button:disabled{opacity:.35;pointer-events:none}
.m7 .bet div{width:84px;text-align:center;line-height:1.1}
.m7 .bet small{display:block;font-weight:800;font-size:12px;color:#e8c9b0}
.m7 .bet b{font-family:"Dela Gothic One","M PLUS Rounded 1c";font-weight:400;font-size:26px;color:var(--gold)}
.m7 .lever{position:relative;flex:none;width:116px;height:92px;border:none;background:none;touch-action:none}
.m7 .lever .slot{position:absolute;left:50%;top:6px;bottom:2px;width:46px;margin-left:-23px;border-radius:23px;background:linear-gradient(180deg,#8a4b0f,#5a2a08);box-shadow:inset 0 0 0 3px var(--gold)}
.m7 .lever .slot::after{content:"";position:absolute;left:50%;top:14px;bottom:12px;width:12px;margin-left:-6px;border-radius:6px;background:#1a0608}
.m7 .lever .knob{position:absolute;left:50%;top:0;width:62px;height:62px;margin-left:-31px;border-radius:50%;
  background:radial-gradient(circle at 35% 28%,#ffc0b4 0 6%,#f0402e 34%,#b3121c 75%,#7a0812);box-shadow:0 5px 8px rgba(0,0,0,.55);transition:transform .26s cubic-bezier(.3,1.9,.5,1)}
.m7 .lever.down .knob{transform:translateY(28px);transition:transform .05s ease-in}
.m7 .lever.off .knob{filter:brightness(.55) saturate(.7)}
@media (max-width:360px){.m7 .deck{gap:4px}.m7 .bet{gap:3px}.m7 .bet button{width:52px}.m7 .bet div{width:76px}.m7 .lever{width:84px}}
`);
/* 音。無印の「レバー」「止まる」「当たり」と同じ作りの音を、島の音のしくみで鳴らす */
function noise(d,vol,hp){ if(!Snd.on||!Snd.ctx) return; const c=Snd.ctx, t=c.currentTime, n=c.sampleRate*d|0;
  if(!noise.b||noise.n<n){ noise.n=n; noise.b=c.createBuffer(1,n,c.sampleRate); const a=noise.b.getChannelData(0); for(let i=0;i<n;i++) a[i]=Math.random()*2-1; }
  const s=c.createBufferSource(), f=c.createBiquadFilter(), g=c.createGain(); s.buffer=noise.b; f.type='highpass'; f.frequency.value=hp;
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+d); s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t+d); }
const SE={
  lever(){ Snd.tone(220,.08,'square',.07); Snd.tone(660,.12,'square',.045,.04); noise(.05,.07,1500); },
  press(){ noise(.025,.12,2500); },
  land(){ Snd.tone(150,.13,'sine',.26,0,.5); noise(.04,.06,1200); },
  reach(){ for(let i=0;i<5;i++) Snd.tone(520+i*110,.09,'square',.04,.05+i*.055); },
  win(t){ const s=[523,659,784,1047,1319,1568,2093], n=[3,4,6,7][t]; for(let i=0;i<n;i++) Snd.tone(s[i],.18,'square',.06,i*.08);
    if(t>=2) for(let i=0;i<n;i++) Snd.tone(s[i]*1.5,.22,'triangle',.05,.5+i*.07);
    if(t>=3) [784,784,784,1047,988,1047,1319,1568].forEach((f,i)=>Snd.tone(f,.2,'sawtooth',.045,1.1+i*.13)); },
};
/* 曲（島の無印と同じ曲）。島の音ボタンに合わせ、台を離れるか画面を閉じたら止める */
const BGM={src:null,g:null,buf:null,want:false,
  async start(){ this.want=true; const c=Snd.ctx; if(!c||this.src) return;
    try{ if(!this.buf){ const r=await fetch('slot1/sound/bgm.mp3'); const a=await r.arrayBuffer(); this.buf=await new Promise((ok,ng)=>c.decodeAudioData(a,ok,ng)); } }catch(e){ return; }
    if(!this.want||this.src) return;
    this.g=c.createGain(); this.g.gain.value=0; this.g.connect(c.destination); this.src=c.createBufferSource(); this.src.buffer=this.buf; this.src.loop=true; this.src.connect(this.g); this.src.start(); this.vol(); },
  vol(){ if(this.g) this.g.gain.setTargetAtTime(Snd.on&&!document.hidden?.22:0,Snd.ctx.currentTime,.15); },
  stop(){ this.want=false; if(this.src){ try{ this.src.stop(); }catch(e){} this.src=this.g=null; } } };

let st=null, root=null, H=80, bet=100, state='idle', flag=null, tops=[], reels=[], raf=0, last=0, t0=0, timers=[];
const q=s=>root.querySelector(s), qa=s=>[...root.querySelectorAll(s)];
const later=(f,ms)=>timers.push(setTimeout(f,ms));
const TOPS=()=>TI.S.last.L07pos||(TI.S.last.L07pos=[8,14,20]); // 前に止まった位置（開き直しても同じ絵で待つ）

function render(){
  const cells=c=>Array.from({length:M.N+4},(_,i)=>{ const k=M.at(c,0,i); return `<div class="cell ${k}" data-k="${i%M.N}"><img src="${IMG(M.SYM[k])}" alt=""></div>`; }).join('');
  st.innerHTML='';
  root=h(`<div class="machine m7">
    ${cabinet('',`<div class="pb">${Object.keys(M.PAY).reverse().map(k=>`<div data-p="${k}"><img src="${IMG(M.SYM[k])}" alt="${M.NAME[k]}"><b></b></div>`).join('')}</div>
      <div class="screen"><div class="reels">${[0,1,2].map(c=>`<div class="reel"><div class="strip">${cells(c)}</div></div>`).join('')}<svg class="ln"></svg></div></div>
      <div class="stops">${[0,1,2].map(c=>`<button class="stop" data-c="${c}">STOP</button>`).join('')}</div>`)}
    <div class="deck"><div class="bet"><button data-d="-1" aria-label="BETを下げる"><svg viewBox="0 0 20 20"><path d="M3 10h14"/></svg></button><div><small>BET</small><b data-b></b></div><button data-d="1" aria-label="BETを上げる"><svg viewBox="0 0 20 20"><path d="M3 10h14M10 3v14"/></svg></button></div>
      <button class="lever" aria-label="レバー"><span class="slot"></span><span class="knob"></span></button></div>
  </div>`);
  st.appendChild(root);
  reels=qa('.strip').map((el,c)=>({el,pos:TOPS()[c],mode:'stop'}));
  q('.lever').addEventListener('pointerdown',e=>{ e.preventDefault(); pull(); });
  qa('.stop').forEach((b,c)=>b.addEventListener('pointerdown',e=>{ e.preventDefault(); press(c); }));
  qa('.bet button').forEach(b=>b.onclick=()=>changeBet(+b.dataset.d));
}
/* コマの高さを画面に合わせる。整数にして、止まったときに絵がずれないようにする */
function layout(){
  if(!root||!root.isConnected) return;
  const w=q('.reel').clientWidth, full=Math.floor(w*.9); if(!w) return;
  root.style.setProperty('--sh','66px'); root.style.setProperty('--h',full+'px');
  const lampRoom=14, used=q('.cab').offsetHeight+14+lampRoom+q('.deck').offsetHeight, room=root.clientHeight-used;
  H=Math.max(44,Math.min(full,full+Math.floor(room/3))); root.style.setProperty('--h',H+'px');
  if(room>0) root.style.setProperty('--sh',Math.min(92,66+Math.floor(room*.5))+'px');
  else if(H<70){ root.style.setProperty('--sh','56px'); H+=3; root.style.setProperty('--h',H+'px'); } // 背の低い画面はリールを優先
  draw();
}
const draw=()=>reels.forEach(r=>{ r.el.style.transform=`translate3d(0,${-M.mod(r.pos)*H}px,0)`; });

/* ===== 動き =====
   mode: spin（回転）→ slide（止まる位置まで同じ速さ）→ land（小さく行きすぎて戻る）→ stop */
function advance(now){
  const dt=Math.min(.05,Math.max(0,(now-last)/1000))/SLOW; last=now;
  let moving=false;
  reels.forEach((r,c)=>{
    if(r.mode==='spin'){ r.t+=dt; r.pos=M.mod(r.pos-SPEED*Math.min(1,r.t/RAMP)*dt);
      if(!r.ready&&r.t>=RAMP){ r.ready=true; ui(); if(r.queued) r.fire=true; } moving=true; }
    else if(r.mode==='slide'){ r.d-=SPEED*dt; if(r.d<=0){ r.mode='land'; r.t=0; r.pos=r.to; SE.land(); landed(); } else r.pos=M.mod(r.to+r.d); moving=true; }
    if(r.mode==='land'){ r.t+=dt; const k=r.t; r.pos=M.mod(r.to-.17*Math.sin(k*34)*Math.exp(-k*17)); if(k>=.26){ r.mode='stop'; r.pos=r.to; } moving=true; }
  });
  return moving;
}
function loop(){
  const moving=advance(performance.now()); draw();
  reels.forEach((r,c)=>{ if(r.fire){ r.fire=false; press(c); } });
  raf=moving?requestAnimationFrame(loop):0;
}
function run(){ last=performance.now(); if(!raf) raf=requestAnimationFrame(loop); }

/* ===== 操作 ===== */
function pull(){
  Snd.init(); BGM.start();
  if(state!=='idle'||$('#ask').classList.contains('show')) return;
  if(TI.S.hand<bet){ checkBroke(); return; }
  state='spin'; clearWin();
  if(!TI.begin(ID,bet)){ state='idle'; return; }
  flag=M.draw(ri(10000),TI.set7().m[TI.seat7()-1].s); const dev=TI.DEV&&TI.DEV.lk; if(dev&&dev in M.PAY) flag=dev;
  tops=[null,null,null]; TI.S.pend.mo={f:flag,t:tops}; TI.save();
  const lv=q('.lever'); lv.classList.add('down'); later(()=>lv.classList.remove('down'),140); SE.lever();
  reels.forEach(spinUp); ui(); run();
}
const spinUp=r=>{ r.mode='spin'; r.t=0; r.ready=false; r.queued=false; r.fire=false; };
function press(c){
  const r=reels[c], b=qa('.stop')[c]; if(state!=='spin'||r.mode!=='spin') return;
  b.classList.add('down'); later(()=>b.classList.remove('down'),110);
  if(!r.ready){ r.queued=true; return; } // 回り始めに押した分は、最高速になったところで止める
  advance(performance.now()); // 押したその瞬間の位置から数える（1つ前の描画の位置ではなく）
  if(r.mode!=='spin') return;
  const base=Math.floor(r.pos), t=M.stop(tops,c,base,flag);
  tops[c]=t; r.to=t; r.d=M.mod(r.pos-t); r.mode='slide'; SE.press();
  const left=tops.filter(x=>x==null).length;
  // 最後の1本を押したら、払う額を先に保存する（止まるまでの間に閉じても同じ額で精算）
  if(!left) TI.S.pend.res={pay:M.mult(tops)*TI.S.pend.bet};
  TI.S.pend.mo={f:flag,t:tops}; TI.S.last.L07pos=reels.map((x,i)=>tops[i]??TOPS()[i]); TI.save();
  ui();
}
function landed(){
  const run=reels.filter(r=>r.mode==='spin'||r.mode==='slide').length;
  if(run===1&&reels.some(r=>r.mode==='spin')&&M.lines(tops).some(w=>'MHG'.includes(w.k))) SE.reach(); // ねらう絵があと1つでそろう
  if(!run) later(settle,90);
}
function settle(){
  if(state!=='spin'||!root.isConnected) return;
  const p=TI.S.pend, w=M.lines(tops), m=M.mult(tops), paid=p.bet, win=m*paid;
  state='idle'; TI.finish(ID,paid,win,{});
  if(win){ setRec(ID,'max',m); showWin(w,m,win); }
  ui(); if(!win) checkBroke();
}
function clearWin(){ timers.forEach(clearTimeout); timers=[]; if(!root) return; qa('.stop').forEach(b=>b.classList.remove('down')); q('.lever').classList.remove('down');
  q('.reels').classList.remove('dimmed'); q('.ln').innerHTML=''; q('.cab').classList.remove('hot'); qa('.hit,.pb .on').forEach(e=>e.classList.remove('hit','on')); document.querySelectorAll('.m7amt').forEach(e=>e.remove());
  FX.parts.length=0; document.body.classList.remove('party'); } // 飛んでいるたい焼きが次のリールを隠さないように消す
/* 当たり：そろったラインを引き、絵をはずませ、額を大きく出す。次のレバーでいつでも切り上げられる */
function showWin(w,m,win){
  const tier=m>=60?3:m>=15?2:m>=5?1:0, wrap=q('.reels'), W=wrap.clientWidth, cw=q('.reel').clientWidth, x=c=>c*(cw+6)+cw/2, y=r=>(r+.5)*H;
  const svg=q('.ln'); svg.setAttribute('viewBox',`0 0 ${W} ${H*3}`);
  svg.innerHTML=w.map(l=>{ const L=M.LINES[l.i], s=(L[2]-L[0])/2*H/(cw+6), e=cw*.46;
    return `<polyline stroke="${LINE_COL[l.i]}" points="${x(0)-e},${y(L[0])-s*e} ${x(0)},${y(L[0])} ${x(1)},${y(L[1])} ${x(2)},${y(L[2])} ${x(2)+e},${y(L[2])+s*e}"/>`; }).join('');
  w.forEach(l=>{ M.LINES[l.i].forEach((r,c)=>reels[c].el.querySelectorAll(`[data-k="${M.mod(tops[c]+r)}"]`).forEach(e=>e.classList.add('hit'))); q(`[data-p="${l.k}"]`).classList.add('on'); });
  wrap.classList.add('dimmed'); SE.win(tier); if(tier) q('.cab').classList.add('hot');
  // 先にそろったラインを見せてから、額とたい焼きを出す
  const am=h(`<div class="m7amt">+${fmt(win)}</div>`); if(win>=10000) am.style.fontSize='46px';
  if(tier===3) flash('#ffd23f'); else if(tier===2) flash();
  later(()=>{ if(!wrap.isConnected) return; const b=wrap.getBoundingClientRect(), p=centerOf(wrap);
    Object.assign(am.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px'}); document.body.appendChild(am);
    burst(p.x,p.y,[4,9,18,34][tier]); if(tier>=2){ shake(tier===3); rain(tier===3?60:20); } if(tier===3) party(3000); },tier?480:300);
  later(()=>am.classList.add('out'),[1300,1700,2600,3600][tier]);
  later(()=>{ am.remove(); q('.cab').classList.remove('hot'); },[1500,1900,2800,3800][tier]);
}
function changeBet(d){ if(state!=='idle') return; const i=BETS.indexOf(bet)+d; if(!(BETS[i]<=Math.max(TI.S.hand,BETS[0]))) return; bet=BETS[i]; TI.S.last[ID]=bet; TI.save(); Snd.init(); Snd.click(); ui(); }
function ui(){
  if(!root||!root.isConnected) return;
  if(state==='idle') while(bet>TI.S.hand&&bet>BETS[0]) bet=BETS[BETS.indexOf(bet)-1];
  const i=BETS.indexOf(bet), bs=qa('.bet button');
  q('[data-b]').textContent=fmt(bet); bs[0].disabled=state!=='idle'||i<=0; bs[1].disabled=state!=='idle'||!(BETS[i+1]<=TI.S.hand);
  for(const k in M.PAY) q(`[data-p="${k}"] b`).textContent=fmt(M.PAY[k]*bet);
  qa('.stop').forEach((b,c)=>b.classList.toggle('on',state==='spin'&&reels[c].mode==='spin'&&!!reels[c].ready));
  q('.lever').classList.toggle('off',state==='idle'&&TI.S.hand<bet);
}
const keys=e=>{ if(e.repeat||$('#ask').classList.contains('show')) return; const c={ArrowLeft:0,ArrowDown:1,ArrowRight:2}[e.key];
  if(e.key===' '){ e.preventDefault(); pull(); } else if(c!=null){ e.preventDefault(); press(c); } };
const vis=()=>BGM.vol(), relayout=()=>layout();
TI.add({id:ID,no:ID,area:'L',name:'目押しスロット',img:'t30',sec:5,kind:'skill',prices:BETS,maxPay:60*BETS[BETS.length-1],resume:true,
  mount(s){ st=s; state='idle'; timers=[]; bet=BETS.includes(TI.S.last[ID])?TI.S.last[ID]:100;
    const p=TI.S.pend, mo=p&&p.id===ID&&!p.res&&p.mo; if(mo) bet=p.bet;
    render(); addEventListener('keydown',keys); addEventListener('resize',relayout); document.addEventListener('visibilitychange',vis); $('#sndBtn').addEventListener('click',vis);
    TI.creditDraw=()=>ui(); // 開店準備や銀行で手持ちが変わったとき
    ui(); layout(); document.fonts&&document.fonts.ready.then(layout);
    if(mo){ state='spin'; flag=mo.f; tops=mo.t.slice(); reels.forEach((r,c)=>{ if(tops[c]==null) spinUp(r); else r.pos=tops[c]; }); ui(); run(); }
  },
  unmount(){ timers.forEach(clearTimeout); cancelAnimationFrame(raf); raf=0; BGM.stop(); document.body.classList.remove('party'); document.querySelectorAll('.m7amt').forEach(e=>e.remove());
    removeEventListener('keydown',keys); removeEventListener('resize',relayout); document.removeEventListener('visibilitychange',vis); $('#sndBtn').removeEventListener('click',vis); root=null; },
  busy:()=>state==='spin' });
})();
