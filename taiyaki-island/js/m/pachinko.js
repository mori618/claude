/* スロット：たい焼きパチンコ
   楽しさ：玉の流れを眺める気持ちよさと、液晶のリーチのドキドキ、大当たりのあとの連チャン。
   ボタンを押しているあいだ玉がとぶ。強さで落とす場所を変えられる（ねらいどころがある）。
   へそに入ると液晶の抽選。大当たりのあと半分でアツアツモード（次の大当たりまで当たりやすい）。
   ルールと玉の動きは js/logic/pachinko.js。1玉＝BETのあんこ */
(function(){

const SYMS=PB.SYMS, POCKPAY=PB.POCKPAY;
const FACE={idle:'t00',reach:'t09',super:'t03',win:'t04',lose:'t28',hot:'t06'};
const PS=()=>TI.S.pc||(TI.S.pc={hot:false});
let chain=0,chainWon=0,st,bet,unit=1,cv,cx,raf=0,balls=[],firing=false,lastShot=0,str=.3,stock=[],lotto=false,jack=false,won=0,shotAcc=0;
function css(){ if($('#pcCss')) return; document.head.appendChild(h(`<style id="pcCss">
.pc .screen{container-type:size;align-items:center;justify-content:center}
.pc .board{position:relative;height:min(100cqh,calc(100cqw*${PB.H/PB.W}));aspect-ratio:${PB.W}/${PB.H};margin:0 auto;border-radius:12px;overflow:hidden;container-type:inline-size}
.pc canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
.pc .lcd{position:absolute;border-radius:10px;background:linear-gradient(180deg,#1a0a2a,#3a1050);box-shadow:0 0 0 3px var(--gold),0 0 0 5px #6d0a1e,0 0 16px rgba(255,80,160,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;overflow:hidden}
.pc .lcd::before{content:"";position:absolute;inset:0;background:url(img/bg-pattern.png) center/60px;opacity:.12}
.pc .lr{position:relative;display:flex;gap:3px}
.pc .lr div{width:10.5cqw;aspect-ratio:1;border-radius:8px;background:#fff8ea;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 2px #e2b46a}
.pc .lr img{width:88%}
.pc .lr div.spin img{animation:lspin .12s linear infinite}
@keyframes lspin{0%{transform:translateY(-60%);opacity:.3}50%{opacity:1}100%{transform:translateY(60%);opacity:.3}}
.pc .lr div.hot{box-shadow:inset 0 0 0 3px #ff2b5a,0 0 12px #ff2b5a}
.pc .lr div.win{box-shadow:inset 0 0 0 3px var(--gold),0 0 14px #ffd23f;animation:pop .4s infinite}
.pc .lt{position:relative;font-family:"Dela Gothic One";font-size:max(11px,3.6cqw);color:#ffd9c2;min-height:14px;letter-spacing:1px}
.pc .lt.rch{color:#ff6b8b;animation:blink .3s steps(2) infinite}
.pc .stk{position:absolute;display:flex;gap:4px;justify-content:center}
.pc .stk i{width:9px;height:9px;border-radius:50%;background:#0004;box-shadow:inset 0 0 0 1px #ffffff55}
.pc .stk i.on{background:radial-gradient(circle at 35% 30%,#fff,#9cc8ff 60%,#2f6fd6);box-shadow:0 0 6px #9cc8ff}
.pc .pw{flex:1;display:flex;flex-direction:column;gap:2px;align-items:stretch}
.pc .pw label{font-size:10px;font-weight:800;color:#ffb27a;display:flex;justify-content:space-between}
.pc input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:16px;border-radius:8px;background:linear-gradient(90deg,#2a1033,#c8102e 50%,#2a1033);box-shadow:inset 0 0 0 2px #ffd23f66}
.pc input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff6c8,#ffc23a 55%,#e07a10);box-shadow:0 2px 0 #7a3b06}
.pc input[type=range]::-moz-range-thumb{width:30px;height:30px;border-radius:50%;border:none;background:radial-gradient(circle at 35% 30%,#fff6c8,#ffc23a 55%,#e07a10)}
.pc .lh{position:absolute;right:2px;bottom:2px;width:22%;z-index:2;filter:drop-shadow(0 2px 2px #0008);transition:transform .2s}
.pc .lcd.sup .lh{width:62%;right:19%;bottom:auto;top:2%;animation:pop .4s}
.pc .lcd.sup{box-shadow:0 0 0 3px #ff2b5a,0 0 0 5px #ffd23f,0 0 26px #ff2b5a}
.pc .lcd.sup .lr{margin-top:38%}
.pc .lcd.hot{background:linear-gradient(180deg,#5a0a1a,#c8102e)}
.pc .lcd.hot::after{content:"アツアツ";position:absolute;left:3px;top:3px;font-family:"Dela Gothic One";font-size:max(9px,2.8cqw);color:#ffd23f;animation:blink .5s steps(2) infinite}
.pc .bigBtn.fire{animation:hotGlow .2s ease-in-out infinite alternate}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
const pins=PB.pins, imgB=new Image(); imgB.src=IMG('bg-pattern');
function render(){
  st.innerHTML='';
  const L=PB.LCD, pct=(v,t)=>`${v/t*100}%`;
  const m=h(`<div class="machine pc">${infoRow()}
    ${cabinet('',`<div class="screen" style="padding:5px"><div class="board"><canvas></canvas>
      <div class="lcd" style="left:${pct(L.x,PB.W)};top:${pct(L.y,PB.H)};width:${pct(L.w,PB.W)};height:${pct(L.h,PB.H)}">
        <img class="lh" src="${IMG('t00')}"><div class="lt" data-lt>たい焼きパチンコ</div><div class="lr">${[0,1,2].map(i=>`<div><img src="${IMG(SYMS[[6,6,6][i]])}"></div>`).join('')}</div></div>
      <div class="stk" style="left:${pct(L.x,PB.W)};width:${pct(L.w,PB.W)};top:${pct(L.y+L.h+3,PB.H)}">${'<i></i>'.repeat(4)}</div>
    </div></div>`)}
    <div class="msg" data-msg>強さを決めて、ボタンを押しているあいだ玉がとぶ</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span>
      <div class="pw"><label><span>よわい</span><span>強さ</span><span>つよい</span></label><input type="range" min="0" max="100" data-str></div>
      <button class="bigBtn" data-go><img src="${IMG('t30')}"><span>うつ</span></button><button class="sideBtn" style="flex:none;width:44px" data-how>?<small>きまり</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('pachinko',[1,2,5,10,20],1); m.querySelector('[data-betslot]').appendChild(bet.el); bet.el.querySelector('small').textContent='1玉のあんこ';
  const sl=q('[data-str]'); sl.value=Math.round((TI.S.last.pcStr??.3)*100); str=sl.value/100;
  sl.oninput=()=>{ str=sl.value/100; TI.S.last.pcStr=str; TI.save(); };
  const go=q('[data-go]');
  const on=e=>{ e.preventDefault(); Snd.init(); firing=true; go.classList.add('fire'); }, off=()=>{ firing=false; go.classList.remove('fire'); };
  go.onpointerdown=on; go.onpointerup=off; go.onpointerleave=off; go.onpointercancel=off; go.oncontextmenu=e=>e.preventDefault();
  m.querySelector('[data-how]').onclick=()=>howTo('たい焼きパチンコ',`下のバーで強さを決めて、<b>うつ</b>を押しているあいだ玉がとびます（1玉ごとにBETのあんこ）。<br><table class="payTbl"><tr><td>まん中の「へそ」</td><td>3玉＋抽選</td></tr><tr><td>左右のポケット</td><td>2玉</td></tr><tr><td>大当たり（たい焼き3つそろい）</td><td>${PB.JACK}玉（${PB.ROUNDS}ラウンド）</td></tr></table><br>へそに入ると液晶のたい焼きが回ります。回るのを待っている分は4つまでたまります（青い玉）。<br>液晶の横の壁に当たった玉は、ときどきワープしてへその真上に落ちます。液晶の左上か右上をねらうのがコツ。強さによって、へそへの入りやすさがかなり変わります。<br><br>2つそろうとリーチ。<b>たい焼き大将</b>が出てくるスーパーリーチは当たりやすい。<br>大当たりのあと半分の確率で<b>アツアツモード</b>。次の大当たりまで約10回に1回当たるので、連チャンをねらえます。`);
  cv=q('canvas'); fit(); paintStock(); hotLook();
  cancelAnimationFrame(raf); let last=performance.now();
  const frame=now=>{ const dt=Math.min(.04,(now-last)/1000); last=now; tick(dt,now); draw(); raf=requestAnimationFrame(frame); };
  raf=requestAnimationFrame(frame);
}
function fit(){ const r=cv.getBoundingClientRect(), d=Math.min(2,devicePixelRatio||1); cv.width=r.width*d; cv.height=r.height*d; cx=cv.getContext('2d'); cx.setTransform(cv.width/PB.W,0,0,cv.height/PB.H,0,0); }
function shoot(){ unit=bet.get(); if(!pay(unit)){ firing=false; q('[data-go]').classList.remove('fire'); setMsg('あんこが足りないよ'); return; } balls.push(PB.launch(str)); q('[data-bet]').textContent=fmt(unit); }
function tick(dt,now){
  if(firing&&now-lastShot>190){ lastShot=now; shoot(); }
  const sub=4, h2=dt/sub;
  for(const b of balls){ for(let i=0;i<sub&&b.alive;i++){ const r=PB.step(b,h2); if(r) hit(r,b); } }
  balls=balls.filter(b=>b.alive);
  bet.el.disabled=balls.length>0||firing;
}
function hit(id,b){
  if(id==='out') return;
  const n=POCKPAY[id]; gain(n*unit); won+=n*unit; q('[data-win]').textContent=fmt(won); Snd.coin();
  const r=cv.getBoundingClientRect(); burst(r.left+b.x/PB.W*r.width,r.top+b.y/PB.H*r.height,id==='heso'?6:3);
  if(id==='heso'){ if(stock.length<PB.STOCK){ stock.push(1); paintStock(); } if(!lotto) runLotto(); }
}
function paintStock(){ st.querySelectorAll('.stk i').forEach((e,i)=>e.classList.toggle('on',i<stock.length)); }
function face(k){ q('.lh').src=IMG(FACE[k]||k); }
function hotLook(){ q('.lcd').classList.toggle('hot',!!PS().hot); q('.cab').classList.toggle('lit',!!PS().hot); if(PS().hot) face('hot'); }
async function runLotto(){
  lotto=true;
  while(stock.length){
    stock.shift(); paintStock();
    const hot=!!PS().hot, r=PB.lotto(hot), res=r.res, lcd=q('.lcd');
    const cells=[...st.querySelectorAll('.lr div')], lt=q('[data-lt]');
    cells.forEach(c=>c.classList.remove('hot','win')); lt.className='lt'; lt.textContent=hot?'アツアツモード':''; face(hot?'hot':'idle');
    cells.forEach(c=>c.classList.add('spin')); Snd.roll();
    const stopAt=i=>{ cells[i].classList.remove('spin'); cells[i].querySelector('img').src=IMG(SYMS[res[i]]); Snd.stop(); };
    const fast=hot&&r.reach==='none';
    await sleep(fast?350:700); stopAt(0); await sleep(fast?200:350); stopAt(1);
    if(r.reach!=='none'){
      lt.textContent='リーチ！'; lt.className='lt rch'; cells[0].classList.add('hot'); cells[1].classList.add('hot'); Snd.reach(); face('reach');
      if(r.reach==='super'){ await sleep(500); lcd.classList.add('sup'); face('super'); lt.textContent='スーパーリーチ！'; banner('スーパーリーチ！','gold'); flash('#ff2b5a'); shake(); q('.cab').classList.add('hot'); Snd.drum(20,.1);
        setMsg('たい焼き大将が来た！ そろえ…！',true); await sleep(1200); }
      else banner('リーチ！','gold small');
      const steps=r.reach==='super'?18:14;
      for(let k=0;k<steps;k++){ cells[2].querySelector('img').src=IMG(SYMS[(res[2]+(steps-k)*3)%SYMS.length]); await sleep(110+k*k*(r.reach==='super'?3.2:2.5)); Snd.tick(); }
    } else await sleep(fast?150:350);
    stopAt(2); lcd.classList.remove('sup'); q('.cab').classList.remove('hot');
    if(r.win){ cells.forEach(c=>c.classList.add('win')); face('win'); await jackpot(r.goHot); }
    else { lt.className='lt'; lt.textContent=r.reach!=='none'?'おしい…':(hot?'アツアツモード':''); if(r.reach!=='none'){ face('lose'); setMsg(r.reach==='super'?'うわー、大将でもだめだった…':'おしい！ 次こそ'); } await sleep(400); face(PS().hot?'hot':'idle'); }
  }
  lotto=false;
}
async function jackpot(goHot){
  jack=true; const lt=q('[data-lt]'); const u=unit, per=PB.JACK/PB.ROUNDS;
  chain++; const was=PS().hot;
  flash('#ffd23f'); shake(true); party(4000); banner(chain>1?`${chain}連チャン！`:'大当たり！','gold'); Snd.big(); rain(40);
  for(let r=1;r<=PB.ROUNDS;r++){ lt.className='lt rch'; lt.textContent=`ROUND ${r} / ${PB.ROUNDS}`;
    for(let k=0;k<3;k++){ const n=Math.round(per*u/3); gain(n); won+=n; chainWon+=n; q('[data-win]').textContent=fmt(won); Snd.coin(); await sleep(150); }
    await sleep(160); }
  // 半分の確率でアツアツモード（次の大当たりまで当たりやすい）
  lt.className='lt'; lt.textContent='アツアツモードに入るか…？'; Snd.drum(14,.08); await sleep(1400);
  PS().hot=goHot; TI.save(); hotLook();
  if(goHot){ banner('アツアツモード突入！','gold'); flash('#ff2b5a'); Snd.big(); lt.textContent='アツアツモード'; setMsg(`${chain}連チャン中！ 次の大当たりまで当たりやすいぞ`,true); }
  else {
    const nb=setRec('pachinko','chain',chain), nm=setRec('pachinko','max',chainWon);
    banner(chain>1?`${chain}連チャン 合計 ${fmt(chainWon)}`:`大当たり ${fmt(chainWon)}`,'gold');
    if(nb&&chain>1||nm) setTimeout(()=>banner('新記録！','gold small'),1100);
    lt.textContent=was?'アツアツモード終了':'おめでとう！'; setMsg(`${chain>1?chain+'連チャン、':''}合計 ${fmt(chainWon)} あんこ（さいこう ${rec('pachinko','chain')||1}連チャン）`,true);
    chain=0; chainWon=0; face('idle'); }
  jack=false; await sleep(600);
}
function draw(){
  const c=cx; if(!c) return; const W=PB.W,H=PB.H;
  const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#fff3d6'); g.addColorStop(1,'#f3d39a'); c.fillStyle=g; c.fillRect(0,0,W,H);
  if(imgB.complete){ c.globalAlpha=.08; for(let y=0;y<H;y+=60) for(let x=0;x<W;x+=60) c.drawImage(imgB,x,y,60,60); c.globalAlpha=1; }
  // 盤のふち（レール）
  // 強さのめやす
  const ax=30+str*240; c.fillStyle='rgba(200,16,46,.25)'; c.beginPath(); c.moveTo(ax-7,2); c.lineTo(ax+7,2); c.lineTo(ax,12); c.fill();
  // くぎ
  c.fillStyle='#b08a3a'; for(const p of pins){ c.beginPath(); c.arc(p.x,p.y,PB.PR,0,7); c.fill(); }
  c.fillStyle='#fff6'; for(const p of pins){ c.beginPath(); c.arc(p.x-.8,p.y-.8,1,0,7); c.fill(); }
  // ポケット
  for(const k of PB.POCK){ const heso=k.id==='heso';
    c.fillStyle=heso?'#c8102e':'#2f6fd6'; c.beginPath(); c.moveTo(k.x-k.w/2-4,k.y-6); c.lineTo(k.x+k.w/2+4,k.y-6); c.lineTo(k.x+k.w/2,k.y+8); c.lineTo(k.x-k.w/2,k.y+8); c.closePath(); c.fill();
    c.fillStyle='#fff'; c.font='bold 7px sans-serif'; c.textAlign='center'; c.fillText(heso?'へそ':'2玉',k.x,k.y+4); }
  // 玉
  for(const b of balls){ const rg=c.createRadialGradient(b.x-1.3,b.y-1.3,.5,b.x,b.y,PB.R); rg.addColorStop(0,'#fff'); rg.addColorStop(.5,'#c9ced6'); rg.addColorStop(1,'#6a707a');
    c.fillStyle=rg; c.beginPath(); c.arc(b.x,b.y,PB.R,0,7); c.fill(); }
}
TI.add({id:'pachinko',area:'slot',name:'たい焼きパチンコ',
  mount(s){ st=s; css(); balls=[]; firing=false; won=0; chain=0; chainWon=0; render(); addEventListener('resize',fit); },
  unmount(){ cancelAnimationFrame(raf); firing=false; removeEventListener('resize',fit); cx=null; },
  busy:()=>balls.length>0||lotto||jack||firing,
});
})();
