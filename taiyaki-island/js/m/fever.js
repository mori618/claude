/* スロット：たい焼きフィーバー（演出もりもりのパチンコ）
   盤と玉の動き・当たりやすさ・配当は「たい焼きパチンコ」と同じ（js/logic/pachinko.js）。
   ちがいは演出。人気のパチンコ台でおなじみの予告を、たい焼きで入れた（どれを出すかは js/logic/fever.js）。
   - 保留の色（白 < 青 < 緑 < 赤 < 金 < 虹）と、自分の番での保留変化
   - ステップアップ予告（段が進むほど熱い）
   - 群予告（たい焼きの群れ。出たらリーチ）
   - セリフの色
   - 役物落下（ジャンボたい焼きが盤に落ちてくる）
   - スーパーリーチの最後のボタン（ふつう < 大きい < 金 < 虹）
   - 違和感（保留がほんの少し大きい）＝当たり
   当たりやすさの数字は画面に出さない。色と大きさだけで伝える。 */
(function(){

const SYMS=PB.SYMS, POCKPAY=PB.POCKPAY, C=FV.COLORS;
const FACE={idle:'t00',reach:'t09',super:'t03',win:'t04',lose:'t28',hot:'t06'};
const SERIF=['そろうかな？','いけるかも…','これは来るぞ','アツいぞ！','激アツ！！'];
const PS=()=>TI.S.fv||(TI.S.fv={hot:false});
let chain=0,chainWon=0,st,bet,unit=1,cv,cx,raf=0,balls=[],firing=false,lastShot=0,str=.3,stock=[],lotto=false,jack=false,won=0;
function css(){ if($('#fvCss')) return; document.head.appendChild(h(`<style id="fvCss">
.fv .screen{container-type:size;align-items:center;justify-content:center}
.fv .board{position:relative;height:min(100cqh,calc(100cqw*${PB.H/PB.W}));aspect-ratio:${PB.W}/${PB.H};margin:0 auto;border-radius:12px;overflow:hidden;container-type:inline-size}
.fv canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
.fv .lcd{position:absolute;border-radius:10px;background:linear-gradient(180deg,#06213a,#0b4a6e);box-shadow:0 0 0 3px var(--gold),0 0 0 5px #0a3050,0 0 16px rgba(80,200,255,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;overflow:hidden}
.fv .lcd::before{content:"";position:absolute;inset:0;background:url(img/bg-pattern.png) center/60px;opacity:.12}
.fv .lr{position:relative;display:flex;gap:3px;z-index:1}
.fv .lr div{width:10.5cqw;aspect-ratio:1;border-radius:8px;background:#fff8ea;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 2px #e2b46a}
.fv .lr img{width:88%}
.fv .lr div.spin img{animation:fvspin .12s linear infinite}
@keyframes fvspin{0%{transform:translateY(-60%);opacity:.3}50%{opacity:1}100%{transform:translateY(60%);opacity:.3}}
.fv .lr div.hot{box-shadow:inset 0 0 0 3px #ff2b5a,0 0 12px #ff2b5a}
.fv .lr div.win{box-shadow:inset 0 0 0 3px var(--gold),0 0 14px #ffd23f;animation:pop .4s infinite}
.fv .lt{position:relative;z-index:1;font-family:"Dela Gothic One";font-size:max(11px,3.6cqw);color:#cfeeff;min-height:14px;letter-spacing:1px}
.fv .lt.rch{color:#ff6b8b;animation:blink .3s steps(2) infinite}
.fv .lh{position:absolute;right:2px;bottom:2px;width:22%;z-index:2;filter:drop-shadow(0 2px 2px #0008)}
.fv .lcd.sup .lh{width:52%;right:24%;bottom:auto;top:1%;animation:pop .4s}
.fv .lcd.sup{box-shadow:0 0 0 3px #ff2b5a,0 0 0 5px #ffd23f,0 0 26px #ff2b5a}
.fv .lcd.sup .lr{margin-top:34%}
.fv .lcd.hot{background:linear-gradient(180deg,#5a0a1a,#c8102e)}
.fv .lcd.hot::after{content:"アツアツ";position:absolute;left:3px;top:3px;font-family:"Dela Gothic One";font-size:max(9px,2.8cqw);color:#ffd23f;animation:blink .5s steps(2) infinite}
/* 保留（色つき）と、いま抽選している保留 */
.fv .stk{position:absolute;display:flex;gap:5px;justify-content:center;align-items:center}
.fv .hd{width:10px;height:10px;border-radius:50%;background:#0003;box-shadow:inset 0 0 0 1px #ffffff55;transition:transform .2s}
.fv .hd.c0{background:radial-gradient(circle at 35% 30%,#fff,#dfe6ee 60%,#9aa6b3)}
.fv .hd.c1{background:radial-gradient(circle at 35% 30%,#fff,#5aa8ff 55%,#1d55c2);box-shadow:0 0 6px #5aa8ff}
.fv .hd.c2{background:radial-gradient(circle at 35% 30%,#fff,#45dd7e 55%,#138a3e);box-shadow:0 0 6px #45dd7e}
.fv .hd.c3{background:radial-gradient(circle at 35% 30%,#fff,#ff4b62 55%,#a8001b);box-shadow:0 0 8px #ff2b4a}
.fv .hd.c4{background:radial-gradient(circle at 35% 30%,#fff,#ffd23f 50%,#c07a00);box-shadow:0 0 10px #ffd23f}
.fv .hd.c5{background:conic-gradient(#ff4b62,#ffd23f,#45dd7e,#5aa8ff,#c77dff,#ff4b62);box-shadow:0 0 12px #fff;animation:pop .5s infinite}
.fv .hd.odd{transform:scale(1.22)}
.fv .now{position:absolute;left:4px;top:4px;z-index:2;width:16px;height:16px}
.fv .now.chg{animation:chg .5s ease-out}
@keyframes chg{0%{transform:scale(1)}40%{transform:scale(2.4)}100%{transform:scale(1)}}
/* ステップアップ */
.fv .sup5{position:absolute;left:0;right:0;top:50%;z-index:3;display:flex;align-items:center;justify-content:center;gap:2px;pointer-events:none}
.fv .sup5 b{width:15%;aspect-ratio:1;border-radius:8px;display:flex;align-items:center;justify-content:center;animation:pop .25s;box-shadow:0 0 0 2px #fff}
.fv .sup5 b img{width:86%}
.fv .s1{background:#dfe6ee}.fv .s2{background:#5aa8ff}.fv .s3{background:#45dd7e}.fv .s4{background:#ff4b62}.fv .s5{background:linear-gradient(135deg,#fff3a8,#ffd23f,#c07a00)}
/* セリフ */
.fv .bub{position:absolute;z-index:3;left:6%;top:6%;max-width:70%;padding:3px 8px;border-radius:10px;font-weight:800;font-size:max(10px,3.2cqw);animation:pop .3s;box-shadow:0 2px 0 #0006}
.fv .bub.c0{background:#fff;color:#333}.fv .bub.c1{background:#5aa8ff;color:#fff}.fv .bub.c2{background:#2fbf63;color:#fff}
.fv .bub.c3{background:#e8142e;color:#fff}.fv .bub.c4{background:linear-gradient(135deg,#fff3a8,#ffd23f,#d08a00);color:#6d0a1e}
/* 群予告と役物 */
.fv .mure{position:absolute;inset:0;z-index:4;pointer-events:none;overflow:hidden}
.fv .mure img{position:absolute;width:13%;animation:mure 1.6s linear both}
@keyframes mure{from{transform:translateX(0)}to{transform:translateX(-140cqw)}}
.fv .yaku{position:absolute;z-index:5;left:0;right:0;top:0;display:flex;justify-content:center;pointer-events:none}
.fv .yaku img{width:24%;margin:0 -3%;filter:drop-shadow(0 4px 4px #0008);animation:drop .55s cubic-bezier(.5,0,.8,1.4) both}
.fv .yaku img:nth-child(2){animation-delay:.12s}.fv .yaku img:nth-child(3){animation-delay:.24s}
@keyframes drop{from{transform:translateY(-120%)}to{transform:translateY(5%)}}
/* 最後のボタン */
.fv .push{position:absolute;z-index:6;left:0;right:0;margin:0 auto;bottom:8%;border:none;border-radius:50%;font-family:"Dela Gothic One";color:#fff;letter-spacing:0;white-space:nowrap;
  width:30%;aspect-ratio:1;font-size:max(11px,3.6cqw);background:radial-gradient(circle at 40% 30%,#fff,#9aa6b3 60%,#4a5360);box-shadow:0 4px 0 #222;animation:pop .5s infinite}
.fv .push.c3{width:44%;background:radial-gradient(circle at 40% 30%,#fff,#ff4b62 55%,#8a0014);font-size:max(14px,4.8cqw)}
.fv .push.c4{width:48%;color:#6d0a1e;background:radial-gradient(circle at 40% 30%,#fff,#ffd23f 50%,#c07a00);box-shadow:0 4px 0 #7a3b06,0 0 24px #ffd23f;font-size:max(14px,5cqw)}
.fv .push.c5{width:52%;background:conic-gradient(#ff4b62,#ffd23f,#45dd7e,#5aa8ff,#c77dff,#ff4b62);box-shadow:0 0 30px #fff;font-size:max(15px,5.4cqw);text-shadow:0 2px 0 #0008}
.fv .cab.h3{box-shadow:0 0 0 4px #ff2b4a,0 0 30px rgba(255,40,70,.8)}
.fv .cab.h4{animation:hotGlow .3s ease-in-out infinite alternate}
.fv input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:16px;border-radius:8px;background:linear-gradient(90deg,#2a1033,#c8102e 50%,#2a1033);box-shadow:inset 0 0 0 2px #ffd23f66}
.fv input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff6c8,#ffc23a 55%,#e07a10);box-shadow:0 2px 0 #7a3b06}
.fv input[type=range]::-moz-range-thumb{width:30px;height:30px;border-radius:50%;border:none;background:radial-gradient(circle at 35% 30%,#fff6c8,#ffc23a 55%,#e07a10)}
.fv .pw{flex:1;display:flex;flex-direction:column;gap:2px;align-items:stretch}
.fv .pw label{font-size:10px;font-weight:800;color:#ffb27a;display:flex;justify-content:space-between}
.fv .bigBtn.fire{animation:hotGlow .2s ease-in-out infinite alternate}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
const pins=PB.pins, imgB=new Image(); imgB.src=IMG('bg-pattern');
function render(){
  st.innerHTML='';
  const L=PB.LCD, pct=(v,t)=>`${v/t*100}%`;
  const m=h(`<div class="machine fv">${infoRow()}
    ${cabinet('',`<div class="screen" style="padding:5px"><div class="board"><canvas></canvas>
      <div class="lcd" style="left:${pct(L.x,PB.W)};top:${pct(L.y,PB.H)};width:${pct(L.w,PB.W)};height:${pct(L.h,PB.H)}">
        <i class="hd now" style="visibility:hidden"></i>
        <img class="lh" src="${IMG('t00')}"><div class="lt" data-lt>たい焼きフィーバー</div><div class="lr">${[0,1,2].map(()=>`<div><img src="${IMG(SYMS[6])}"></div>`).join('')}</div></div>
      <div class="stk" style="left:${pct(L.x,PB.W)};width:${pct(L.w,PB.W)};top:${pct(L.y+L.h+4,PB.H)}">${'<i class="hd"></i>'.repeat(4)}</div>
      <div class="yaku"></div>
    </div></div>`)}
    <div class="msg" data-msg>強さを決めて、ボタンを押しているあいだ玉がとぶ</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span>
      <div class="pw"><label><span>よわい</span><span>強さ</span><span>つよい</span></label><input type="range" min="0" max="100" data-str></div>
      <button class="bigBtn" data-go><img src="${IMG('t30')}"><span>うつ</span></button><button class="sideBtn" style="flex:none;width:44px" data-how>?<small>きまり</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('fever',[1,2,5,10,20],1); m.querySelector('[data-betslot]').appendChild(bet.el); bet.el.querySelector('small').textContent='1玉';
  const sl=q('[data-str]'); sl.value=Math.round((TI.S.last.fvStr??.3)*100); str=sl.value/100;
  sl.oninput=()=>{ str=sl.value/100; TI.S.last.fvStr=str; TI.save(); };
  const go=q('[data-go]');
  const on=e=>{ e.preventDefault(); Snd.init(); firing=true; go.classList.add('fire'); }, off=()=>{ firing=false; go.classList.remove('fire'); };
  go.onpointerdown=on; go.onpointerup=off; go.onpointerleave=off; go.onpointercancel=off; go.oncontextmenu=e=>e.preventDefault();
  m.querySelector('[data-how]').onclick=()=>howTo('たい焼きフィーバー',`玉の打ち方と配当は「たい焼きパチンコ」と同じです。<table class="payTbl"><tr><td>まん中の「へそ」</td><td>3玉＋抽選</td></tr><tr><td>左右のポケット</td><td>2玉</td></tr><tr><td>大当たり</td><td>${PB.JACK}玉</td></tr></table><br>この台は<b>予告</b>がいっぱい。色は<b>白 → 青 → 緑 → 赤 → 金 → 虹</b>の順にアツくなります。<br>・へその下にたまる<b>保留</b>の色。自分の番に色が変わることも<br>・<b>ステップアップ</b>は段が進むほどアツい<br>・<b>たい焼きの群れ</b>が横切ったらリーチ<br>・<b>ジャンボたい焼き</b>が落ちてきたら大チャンス<br>・スーパーリーチの最後は<b>ボタン</b>。大きいほど、金色ほどアツい<br>虹色が出たら……？<br><br>大当たりのあと半分の確率で<b>アツアツモード</b>（次の大当たりまで当たりやすい）。`);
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
  if(id==='heso'&&stock.length<PB.STOCK){
    // へそに入った瞬間に当たり・はずれと演出が決まる（本物と同じ）
    const r2=PB.lotto(!!PS().hot); stock.push({r:r2,o:FV.plan(r2)}); paintStock();
    if(stock.at(-1).o.hold>=3) Snd.tone(stock.at(-1).o.hold>=4?1568:1175,.15,'square',.05);
    if(!lotto) runLotto();
  }
}
const hcls=(c,odd)=>`hd ${c>=0?'c'+c:''} ${odd?'odd':''}`;
function paintStock(){ st.querySelectorAll('.stk i').forEach((e,i)=>{ const s=stock[i]; e.className=s?hcls(s.o.hold,s.o.odd):'hd'; }); }
function face(k){ q('.lh').src=IMG(FACE[k]||k); }
function hotLook(){ q('.lcd').classList.toggle('hot',!!PS().hot); q('.cab').classList.toggle('lit',!!PS().hot); if(PS().hot) face('hot'); }
function heatCab(n){ const c=q('.cab'); c.classList.remove('h3','h4'); if(n>=3) c.classList.add(n>=4?'h4':'h3'); }
async function runLotto(){
  lotto=true;
  while(stock.length){
    const {r,o}=stock.shift(); paintStock();
    const hot=!!PS().hot, res=r.res, lcd=q('.lcd');
    const cells=[...st.querySelectorAll('.lr div')], lt=q('[data-lt]'), now=q('.now');
    cells.forEach(c=>c.classList.remove('hot','win')); lt.className='lt'; lt.textContent=hot?'アツアツモード':''; face(hot?'hot':'idle'); heatCab(0);
    now.className=hcls(o.hold,o.odd)+' now'; now.style.visibility='';
    // 保留変化（自分の番に色が上がる）
    let col=o.hold;
    if(o.change){ await sleep(250); col=o.change; now.className=hcls(col,o.odd)+' now chg'; Snd.tone(880,.08,'square',.05); Snd.tone(1320+col*120,.2,'square',.06,.08);
      if(col>=4) flash(col===5?'#fff':'#ffd23f'); await sleep(500); }
    heatCab(col);
    cells.forEach(c=>c.classList.add('spin')); Snd.roll();
    const stopAt=i=>{ cells[i].classList.remove('spin'); cells[i].querySelector('img').src=IMG(SYMS[res[i]]); Snd.stop(); };
    const fast=hot&&r.reach==='none'&&o.step<2&&!o.change;
    // ステップアップ予告
    if(o.step>=2){ const box=h(`<div class="sup5"></div>`); q('.board').appendChild(box);
      const imgs=['t00','t33','t29','t07','t08'];
      for(let s=1;s<=o.step;s++){ box.appendChild(h(`<b class="s${s}"><img src="${IMG(imgs[s-1])}"></b>`)); Snd.tone(500+s*160,.12,'square',.05); if(s>=4) shake(); await sleep(380); }
      if(o.step>=5){ flash('#ffd23f'); Snd.win(); } await sleep(350); box.remove(); heatCab(Math.max(col,o.step>=5?4:o.step>=4?3:0)); }
    // 群予告（たい焼きの群れ）
    if(o.mure){ const mu=h(`<div class="mure"></div>`); q('.board').appendChild(mu);
      for(let i=0;i<16;i++){ const im=h(`<img src="${IMG(FACES[ri(FACES.length)])}">`); im.style.left=(100+rand(0,40))+'%'; im.style.top=rand(5,80)+'%'; im.style.animationDelay=rand(0,.4)+'s'; mu.appendChild(im); }
      Snd.roll(); Snd.roll(); setMsg('たい焼きの群れだ！',true); await sleep(2000); mu.remove(); }
    await sleep(fast?350:700); stopAt(0); await sleep(fast?200:350); stopAt(1);
    if(r.reach!=='none'){
      lt.textContent='リーチ！'; lt.className='lt rch'; cells[0].classList.add('hot'); cells[1].classList.add('hot'); Snd.reach(); face('reach');
      // セリフ予告
      if(o.serif>=0){ const b=h(`<div class="bub c${o.serif}">${SERIF[o.serif]}</div>`); lcd.appendChild(b); Snd.voice(400+o.serif*120); setTimeout(()=>b.remove(),1600); if(o.serif>=3) heatCab(o.serif); }
      if(r.reach==='super'){ await sleep(700);
        // 役物落下（ジャンボたい焼き）
        if(o.drop){ const y=q('.yaku'); y.innerHTML=['t25','t26','t27'].map(k=>`<img src="${IMG(k)}">`).join(''); Snd.drum(8,.05); await sleep(650); shake(true); flash('#ffd23f'); Snd.big(); setMsg('ジャンボたい焼きが落ちてきた！',true); heatCab(4); await sleep(700); }
        lcd.classList.add('sup'); face('super'); lt.textContent='スーパーリーチ！'; banner('スーパーリーチ！','gold'); flash('#ff2b5a'); shake(); Snd.drum(20,.1);
        if(!o.drop) setMsg('たい焼き大将が来た！',true); await sleep(1000); }
      else { banner('リーチ！','gold small'); await sleep(o.serif>=0?900:0); }
      const steps=r.reach==='super'?14:14;
      for(let k=0;k<steps;k++){ cells[2].querySelector('img').src=IMG(SYMS[(res[2]+(steps-k)*3)%SYMS.length]); await sleep(110+k*k*2.5); Snd.tick(); }
      // 最後のボタン
      if(o.button>=0) await pushBtn(o.button);
    } else await sleep(fast?150:350);
    stopAt(2); lcd.classList.remove('sup'); q('.yaku').innerHTML=''; now.style.visibility='hidden';
    if(r.win){ cells.forEach(c=>c.classList.add('win')); face('win'); if(o.hold===5||o.button===5||o.odd) banner('プレミア！','gold small'); await jackpot(r.goHot); }
    else { lt.className='lt'; lt.textContent=r.reach!=='none'?'おしい…':(hot?'アツアツモード':''); if(r.reach!=='none'){ face('lose'); setMsg(r.reach==='super'?'うわー、あれでもだめだった…':'おしい！ 次こそ'); } heatCab(0); await sleep(400); face(PS().hot?'hot':'idle'); }
  }
  lotto=false;
}
// ボタンの大きさ・色が期待度。押すか、少し待つと自動で押す
function pushBtn(c){
  return new Promise(res=>{
    const lab=['おせ','おせ','おせ','おせ！','おせ！！','おせ！！'][c];
    const b=h(`<button class="push c${c}">${lab}</button>`); q('.lcd').appendChild(b);
    if(c>=3){ flash(c===5?'#fff':c===4?'#ffd23f':'#ff2b4a'); shake(c>=4); } Snd.reach();
    let done=false; const fin=()=>{ if(done) return; done=true; Snd.click(); Snd.tone(220,.3,'sawtooth',.06,0,.4); b.remove(); setTimeout(res,350); };
    b.onpointerdown=e=>{ e.stopPropagation(); fin(); }; setTimeout(fin,4000);
  });
}
async function jackpot(goHot){
  jack=true; const lt=q('[data-lt]'); const u=unit, per=PB.JACK/PB.ROUNDS;
  chain++; const was=PS().hot;
  flash('#ffd23f'); shake(true); party(4000); banner(chain>1?`${chain}連チャン！`:'大当たり！','gold'); Snd.big(); rain(40);
  for(let r=1;r<=PB.ROUNDS;r++){ lt.className='lt rch'; lt.textContent=`ROUND ${r} / ${PB.ROUNDS}`;
    for(let k=0;k<3;k++){ const n=Math.round(per*u/3); gain(n); won+=n; chainWon+=n; q('[data-win]').textContent=fmt(won); Snd.coin(); await sleep(150); }
    await sleep(160); }
  lt.className='lt'; lt.textContent='アツアツモードに入るか…？'; Snd.drum(14,.08); await sleep(1400);
  PS().hot=goHot; TI.save(); hotLook();
  if(goHot){ banner('アツアツモード突入！','gold'); flash('#ff2b5a'); Snd.big(); lt.textContent='アツアツモード'; setMsg(`${chain}連チャン中！ 次の大当たりまで当たりやすいぞ`,true); }
  else {
    const nb=setRec('fever','chain',chain), nm=setRec('fever','max',chainWon);
    banner(chain>1?`${chain}連チャン 合計 ${fmt(chainWon)}`:`大当たり ${fmt(chainWon)}`,'gold');
    if(nb&&chain>1||nm) setTimeout(()=>banner('新記録！','gold small'),1100);
    lt.textContent=was?'アツアツモード終了':'おめでとう！'; setMsg(`${chain>1?chain+'連チャン、':''}合計 ${fmt(chainWon)} あんこ（さいこう ${rec('fever','chain')||1}連チャン）`,true);
    chain=0; chainWon=0; face('idle'); }
  jack=false; await sleep(600);
}
function draw(){
  const c=cx; if(!c) return; const W=PB.W,H=PB.H;
  const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#e6f6ff'); g.addColorStop(1,'#b9dcf0'); c.fillStyle=g; c.fillRect(0,0,W,H);
  if(imgB.complete){ c.globalAlpha=.08; for(let y=0;y<H;y+=60) for(let x=0;x<W;x+=60) c.drawImage(imgB,x,y,60,60); c.globalAlpha=1; }
  const ax=30+str*240; c.fillStyle='rgba(200,16,46,.3)'; c.beginPath(); c.moveTo(ax-7,2); c.lineTo(ax+7,2); c.lineTo(ax,12); c.fill();
  c.fillStyle='#8a7a5a'; for(const p of pins){ c.beginPath(); c.arc(p.x,p.y,PB.PR,0,7); c.fill(); }
  c.fillStyle='#fff8'; for(const p of pins){ c.beginPath(); c.arc(p.x-.8,p.y-.8,1,0,7); c.fill(); }
  for(const k of PB.POCK){ const heso=k.id==='heso';
    c.fillStyle=heso?'#c8102e':'#2f6fd6'; c.beginPath(); c.moveTo(k.x-k.w/2-4,k.y-6); c.lineTo(k.x+k.w/2+4,k.y-6); c.lineTo(k.x+k.w/2,k.y+8); c.lineTo(k.x-k.w/2,k.y+8); c.closePath(); c.fill();
    c.fillStyle='#fff'; c.font='bold 7px sans-serif'; c.textAlign='center'; c.fillText(heso?'へそ':'2玉',k.x,k.y+4); }
  for(const b of balls){ const rg=c.createRadialGradient(b.x-1.3,b.y-1.3,.5,b.x,b.y,PB.R); rg.addColorStop(0,'#fff'); rg.addColorStop(.5,'#c9ced6'); rg.addColorStop(1,'#6a707a');
    c.fillStyle=rg; c.beginPath(); c.arc(b.x,b.y,PB.R,0,7); c.fill(); }
}
TI.add({id:'fever',area:'slot',name:'たい焼きフィーバー',
  mount(s){ st=s; css(); balls=[]; stock=[]; firing=false; won=0; chain=0; chainWon=0; lotto=false; jack=false; render(); addEventListener('resize',fit); },
  unmount(){ cancelAnimationFrame(raf); firing=false; removeEventListener('resize',fit); cx=null; },
  busy:()=>balls.length>0||lotto||jack||firing,
});
})();
