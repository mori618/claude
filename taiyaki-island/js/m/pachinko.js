/* スロット：たい焼きパチンコ
   ボタンを押しているあいだ玉がとぶ。強さで落とす場所を変えられる。
   まん中の「へそ」に入ると液晶のたい焼きが回って、3つそろうと大当たり（10ラウンドで300玉）。
   液晶の横の壁に当たった玉はときどきワープして、へその真上に落ちる。1玉＝BETのあんこ */
(function(){
/*PHYS*/
const PB=(()=>{
  const W=300,H=380,R=4,PR=2.6,G=420,WARP=.3;
  const LCD={x:95,y:70,w:110,h:96};
  const pins=[];
  for(let row=0;row<15;row++){ const y=40+row*21, off=row%2?11:0;
    for(let x=18+off;x<=W-18;x+=22){ if(x>LCD.x-8&&x<LCD.x+LCD.w+8&&y>LCD.y-10&&y<LCD.y+LCD.h+8) continue; if(y>330) continue; pins.push({x,y}); } }
  // へその上の「命釘」2本と、ステージから落ちる道
  pins.push({x:138,y:300},{x:162,y:300});
  const POCK=[{id:'heso',x:150,w:16,y:318},{id:'L',x:40,w:14,y:300},{id:'R',x:260,w:14,y:300}];
  function launch(str){ // str 0..1 → 盤の上のどこから落ちるか
    const x=30+str*240+(Math.random()-.5)*14; return {x,y:14,vx:(Math.random()-.5)*40,vy:20,alive:true}; }
  function step(b,dt){
    b.vy+=G*dt; b.x+=b.vx*dt; b.y+=b.vy*dt;
    if(b.x<R+4){ b.x=R+4; b.vx=Math.abs(b.vx)*.5; } if(b.x>W-R-4){ b.x=W-R-4; b.vx=-Math.abs(b.vx)*.5; }
    // 液晶のふち（上に乗ったら左右に転がる、横はね返る）
    if(b.x>LCD.x-R&&b.x<LCD.x+LCD.w+R&&b.y>LCD.y-R&&b.y<LCD.y+LCD.h+R){
      const cx=LCD.x+LCD.w/2; if(b.y<LCD.y+6){ b.y=LCD.y-R; b.vy=-Math.abs(b.vy)*.25; b.vx+=(b.x<cx?-1:1)*30; }
      else { if(Math.random()<WARP&&!b.w){ b.w=1; b.x=150+(Math.random()-.5)*10; b.y=LCD.y+LCD.h+10; b.vx=(Math.random()-.5)*20; b.vy=30; b.warp=1; } else { b.x=b.x<cx?LCD.x-R:LCD.x+LCD.w+R; b.vx=-b.vx*.4; } } }
    for(const p of pins){ const dx=b.x-p.x, dy=b.y-p.y, d2=dx*dx+dy*dy, rr=R+PR; if(d2<rr*rr){ const d=Math.sqrt(d2)||1, nx=dx/d, ny=dy/d;
      b.x=p.x+nx*rr; b.y=p.y+ny*rr; const vn=b.vx*nx+b.vy*ny; if(vn<0){ b.vx-=1.55*vn*nx; b.vy-=1.55*vn*ny; } b.vx+=(Math.random()-.5)*18; } }
    for(const k of POCK){ if(Math.abs(b.x-k.x)<k.w/2&&b.y>k.y&&b.y<k.y+10&&b.vy>0){ b.alive=false; return k.id; } }
    if(b.y>H){ b.alive=false; return 'out'; }
    return null;
  }
  return {W,H,R,PR,LCD,pins,POCK,launch,step};
})();
/*END*/
const SYMS=['t00','t02','t07','t29','t33','t36','t08'];
const P_JACK=1/80, JACK=300, POCKPAY={heso:3,L:2,R:2};
let st,bet,unit=1,cv,cx,raf=0,balls=[],firing=false,lastShot=0,str=.3,stock=[],lotto=false,jack=false,won=0,shotAcc=0;
function css(){ if($('#pcCss')) return; document.head.appendChild(h(`<style id="pcCss">
.pc .board{position:relative;width:100%;aspect-ratio:${PB.W}/${PB.H};max-height:calc(100vh - 330px);margin:0 auto;border-radius:12px;overflow:hidden}
.pc canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
.pc .lcd{position:absolute;border-radius:10px;background:linear-gradient(180deg,#1a0a2a,#3a1050);box-shadow:0 0 0 3px var(--gold),0 0 0 5px #6d0a1e,0 0 16px rgba(255,80,160,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;overflow:hidden}
.pc .lcd::before{content:"";position:absolute;inset:0;background:url(img/bg-pattern.png) center/60px;opacity:.12}
.pc .lr{position:relative;display:flex;gap:3px}
.pc .lr div{width:clamp(26px,9vw,40px);aspect-ratio:1;border-radius:8px;background:#fff8ea;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 2px #e2b46a}
.pc .lr img{width:88%}
.pc .lr div.spin img{animation:lspin .12s linear infinite}
@keyframes lspin{0%{transform:translateY(-60%);opacity:.3}50%{opacity:1}100%{transform:translateY(60%);opacity:.3}}
.pc .lr div.hot{box-shadow:inset 0 0 0 3px #ff2b5a,0 0 12px #ff2b5a}
.pc .lr div.win{box-shadow:inset 0 0 0 3px var(--gold),0 0 14px #ffd23f;animation:pop .4s infinite}
.pc .lt{position:relative;font-family:"Dela Gothic One";font-size:11px;color:#ffd9c2;min-height:14px;letter-spacing:1px}
.pc .lt.rch{color:#ff6b8b;animation:blink .3s steps(2) infinite}
.pc .stk{position:absolute;display:flex;gap:4px;justify-content:center}
.pc .stk i{width:9px;height:9px;border-radius:50%;background:#0004;box-shadow:inset 0 0 0 1px #ffffff55}
.pc .stk i.on{background:radial-gradient(circle at 35% 30%,#fff,#9cc8ff 60%,#2f6fd6);box-shadow:0 0 6px #9cc8ff}
.pc .pw{flex:1;display:flex;flex-direction:column;gap:2px;align-items:stretch}
.pc .pw label{font-size:10px;font-weight:800;color:#ffb27a;display:flex;justify-content:space-between}
.pc input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:16px;border-radius:8px;background:linear-gradient(90deg,#2a1033,#c8102e 50%,#2a1033);box-shadow:inset 0 0 0 2px #ffd23f66}
.pc input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff6c8,#ffc23a 55%,#e07a10);box-shadow:0 2px 0 #7a3b06}
.pc input[type=range]::-moz-range-thumb{width:30px;height:30px;border-radius:50%;border:none;background:radial-gradient(circle at 35% 30%,#fff6c8,#ffc23a 55%,#e07a10)}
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
        <div class="lt" data-lt>たい焼きパチンコ</div><div class="lr">${[0,1,2].map(i=>`<div><img src="${IMG(SYMS[[6,6,6][i]])}"></div>`).join('')}</div></div>
      <div class="stk" style="left:${pct(L.x,PB.W)};width:${pct(L.w,PB.W)};top:${pct(L.y+L.h+3,PB.H)}">${'<i></i>'.repeat(4)}</div>
    </div></div>`)}
    <div class="msg" data-msg>強さを決めて、ボタンを押しているあいだ玉がとぶ</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span>
      <div class="pw"><label><span>よわい</span><span>強さ</span><span>つよい</span></label><input type="range" min="0" max="100" data-str></div>
      <button class="bigBtn" data-go><img src="${IMG('t30')}"><span>うつ</span></button></div>
    <div style="display:flex;gap:8px;width:100%"><button class="sideBtn" data-how>あそびかた<small>へそとワープ</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('pachinko',[1,2,5,10,20],1); m.querySelector('[data-betslot]').appendChild(bet.el); bet.el.querySelector('small').textContent='1玉のあんこ';
  const sl=q('[data-str]'); sl.value=Math.round((TI.S.last.pcStr??.3)*100); str=sl.value/100;
  sl.oninput=()=>{ str=sl.value/100; TI.S.last.pcStr=str; TI.save(); };
  const go=q('[data-go]');
  const on=e=>{ e.preventDefault(); Snd.init(); firing=true; go.classList.add('fire'); }, off=()=>{ firing=false; go.classList.remove('fire'); };
  go.onpointerdown=on; go.onpointerup=off; go.onpointerleave=off; go.onpointercancel=off; go.oncontextmenu=e=>e.preventDefault();
  m.querySelector('[data-how]').onclick=()=>howTo('たい焼きパチンコ',`下のバーで強さを決めて、<b>うつ</b>を押しているあいだ玉がとびます（1玉ごとにBETのあんこ）。<br><table class="payTbl"><tr><td>まん中の「へそ」</td><td>3玉＋抽選</td></tr><tr><td>左右のポケット</td><td>2玉</td></tr><tr><td>大当たり（たい焼き3つそろい）</td><td>${JACK}玉</td></tr></table><br>へそに入ると液晶のたい焼きが回ります。回るのを待っている分は4つまでたまります（青い玉）。<br>液晶の横の壁に当たった玉は、ときどきワープしてへその真上に落ちます。液晶の左上か右上をねらうのがコツ。`);
  cv=q('canvas'); fit(); paintStock();
  cancelAnimationFrame(raf); let last=performance.now();
  const frame=now=>{ const dt=Math.min(.04,(now-last)/1000); last=now; tick(dt,now); draw(); raf=requestAnimationFrame(frame); };
  raf=requestAnimationFrame(frame);
}
function fit(){ const r=cv.getBoundingClientRect(), d=Math.min(2,devicePixelRatio||1); cv.width=r.width*d; cv.height=r.height*d; cx=cv.getContext('2d'); cx.setTransform(cv.width/PB.W,0,0,cv.height/PB.H,0,0); }
function shoot(){ unit=bet.get(); if(!pay(unit)){ firing=false; q('[data-go]').classList.remove('fire'); setMsg('あんこが足りないよ'); return; } balls.push(PB.launch(str)); }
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
  if(id==='heso'){ if(stock.length<4){ stock.push(Math.random()<P_JACK); paintStock(); } if(!lotto) runLotto(); }
}
function paintStock(){ st.querySelectorAll('.stk i').forEach((e,i)=>e.classList.toggle('on',i<stock.length)); }
async function runLotto(){
  lotto=true;
  while(stock.length){
    const win=stock.shift(); paintStock();
    const cells=[...st.querySelectorAll('.lr div')], lt=q('[data-lt]');
    cells.forEach(c=>c.classList.remove('hot','win')); lt.className='lt'; lt.textContent='';
    let res; if(win){ const k=ri(SYMS.length); res=[k,k,k]; } else { const a=ri(SYMS.length); const reach=Math.random()<.22; let b2=reach?a:ri(SYMS.length), c=ri(SYMS.length); if(b2===a&&c===a) c=(c+1+ri(SYMS.length-1))%SYMS.length; res=[a,b2,c]; }
    cells.forEach(c=>c.classList.add('spin')); Snd.roll();
    const stopAt=async(i)=>{ cells[i].classList.remove('spin'); cells[i].querySelector('img').src=IMG(SYMS[res[i]]); Snd.stop(); };
    await sleep(700); await stopAt(0); await sleep(350); await stopAt(1);
    if(res[0]===res[1]){ lt.textContent='リーチ！'; lt.className='lt rch'; cells[0].classList.add('hot'); cells[1].classList.add('hot'); Snd.reach(); banner('リーチ！','gold small'); q('.cab').classList.add('hot');
      for(let k=0;k<14;k++){ cells[2].querySelector('img').src=IMG(SYMS[(res[2]+k*3)%SYMS.length]); await sleep(110+k*k*2.5); Snd.tick(); } }
    else await sleep(350);
    await stopAt(2); q('.cab').classList.remove('hot');
    if(win){ cells.forEach(c=>c.classList.add('win')); await jackpot(); }
    else { lt.className='lt'; lt.textContent=res[0]===res[1]?'おしい…':''; await sleep(400); }
  }
  lotto=false;
}
async function jackpot(){
  jack=true; const lt=q('[data-lt]'); const u=unit;
  flash('#ffd23f'); shake(true); party(4000); banner('大当たり！','gold'); Snd.big(); rain(40);
  for(let r=1;r<=10;r++){ lt.className='lt rch'; lt.textContent=`ROUND ${r} / 10`; const n=JACK/10;
    for(let k=0;k<3;k++){ gain(n/3*u); won+=n/3*u; q('[data-win]').textContent=fmt(won); Snd.coin(); await sleep(150); }
    await sleep(160); }
  setMsg(`大当たり！ ${fmt(JACK*u)} あんこ`,true); lt.className='lt'; lt.textContent='おめでとう！'; jack=false; await sleep(600);
}
function draw(){
  const c=cx; if(!c) return; const W=PB.W,H=PB.H;
  const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#fff3d6'); g.addColorStop(1,'#f3d39a'); c.fillStyle=g; c.fillRect(0,0,W,H);
  if(imgB.complete){ c.globalAlpha=.08; for(let y=0;y<H;y+=60) for(let x=0;x<W;x+=60) c.drawImage(imgB,x,y,60,60); c.globalAlpha=1; }
  // 盤のふち（レール）
  c.strokeStyle='#c98a2a'; c.lineWidth=3; c.beginPath(); c.arc(W/2,H*.62,W*.62,Math.PI*1.07,Math.PI*1.93); c.stroke();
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
  mount(s){ st=s; css(); balls=[]; firing=false; won=0; render(); addEventListener('resize',fit); },
  unmount(){ cancelAnimationFrame(raf); firing=false; removeEventListener('resize',fit); cx=null; },
  busy:()=>balls.length>0||lotto||jack||firing,
});
})();
