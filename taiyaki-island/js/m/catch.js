/* ゲームコーナー：たい焼きひろい
   楽しさ：反射でつかむ爽快感と、おぼんの上にたい焼きが積み上がっていく見た目。
   続けて受けるとコンボで点が伸び、10コンボでフィーバー（あまあまだけが降る）。ルールは js/logic/catch.js */
(function(){
let st,bet,busy=false,raf=0,curBet=0;
const imgs={}; CT.KIND.forEach(k=>{ const i=new Image(); i.src=IMG(k.img); imgs[k.img]=i; });
function css(){ if($('#ctCss')) return; document.head.appendChild(h(`<style id="ctCss">
.ct .paper{position:relative;padding:0;overflow:hidden;touch-action:none}
.ct .sky{position:absolute;left:0;right:0;top:27px;bottom:0;background:linear-gradient(180deg,#ffb36b 0%,#ffd99a 30%,#fff1d0 70%,#f3dcb0 100%);transition:filter .3s}
.ct .sky::before{content:"";position:absolute;left:-5%;right:-5%;top:6px;height:30px;border-top:2px solid #5a1e00;border-radius:50%/0 0 100% 100%}
.ct .sky i{position:absolute;top:12px;width:20px;height:26px;border-radius:45%;background:radial-gradient(circle at 40% 35%,#ff9a6a,#e0263f 55%,#8a0a1e);box-shadow:0 0 12px #ff6a3a99;animation:sway 2.4s ease-in-out infinite;transform-origin:50% -6px}
.ct .sky i:nth-child(odd){animation-delay:-1.2s;background:radial-gradient(circle at 40% 35%,#fff2a8,#ffc23a 55%,#c97a10)}
.ct .sky::after{content:"";position:absolute;left:0;right:0;bottom:0;height:18%;background:linear-gradient(180deg,#c98a3e,#8a5a22);box-shadow:inset 0 6px 0 #e8a84e}
.ct.fever .sky{filter:hue-rotate(-40deg) saturate(1.6) brightness(1.08)}
.ct.fever .sky i{animation:lamp .3s steps(1) infinite}
@keyframes sway{50%{transform:rotate(6deg)}}
.ct canvas{position:absolute;left:0;top:27px;width:100%;height:calc(100% - 27px)}
.ct .tbar{position:absolute;left:0;bottom:0;height:5px;background:linear-gradient(90deg,#ffc23a,#e03030);transition:width .2s linear}
.ct .combo{position:absolute;left:0;right:0;top:34%;text-align:center;font-family:"Dela Gothic One";font-size:clamp(22px,9cqw,40px);color:#c8102e;text-shadow:0 3px 0 #fff,0 0 12px #fff;pointer-events:none;opacity:0}
.ct .combo small{display:block;font-size:.45em;color:#8a4b0f}
.ct .combo.on{opacity:1;animation:pop .25s}
.ct .fv{position:absolute;left:50%;top:22%;transform:translateX(-50%);font-family:"Dela Gothic One";font-size:clamp(18px,7cqw,30px);color:#fff;background:linear-gradient(180deg,#ff86a8,#d8456f);border-radius:14px;padding:2px 14px;box-shadow:0 0 0 3px #fff,0 0 20px #ff86a8;display:none;animation:blink .4s steps(2) infinite}
.ct.fever .fv{display:block}
.ct .goal{position:absolute;right:6px;top:32px;z-index:2;display:flex;flex-direction:column;align-items:flex-end;gap:2px;font-family:"Dela Gothic One";font-size:11px}
.ct .goal span{padding:1px 6px;border-radius:6px;background:#fff8;color:#8a4b0f}
.ct .goal span.on{background:#ffd23f;color:#6d0a1e;box-shadow:0 0 8px #ffd23f}
.ct .cover{position:absolute;left:7%;right:7%;top:50%;transform:translateY(-50%);z-index:3;display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 10px;border-radius:20px;background:rgba(255,248,234,.96);box-shadow:0 0 0 3px #8a4b0f,0 6px 0 3px #5a2a08,0 12px 24px #0006;font-family:"Dela Gothic One";color:#8a4b0f;text-align:center;font-size:14px}
.ct .cover .host{display:flex;align-items:center;gap:8px;text-align:left}
.ct .cover .host img{width:min(64px,16cqh)}
.ct .cover .row{display:flex;gap:10px;font-size:12px}
.ct .cover .row span{display:flex;flex-direction:column;align-items:center}
.ct .cover .row img{width:min(44px,11cqh)}
.ct .cover .big{font-size:clamp(26px,10cqw,42px);color:#c8102e;line-height:1}
.ct .cover small{font-family:"M PLUS Rounded 1c";font-weight:800;font-size:11px}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
const goalHtml=()=>CT.STEPS.slice().reverse().map(([n,m])=>`<span data-g="${n}">${n}点 x${m}</span>`).join('');
function cover(html){ const c=q('[data-cover]'); c.innerHTML=html; c.style.display=''; }
function intro(){ cover(`<div class="host"><img src="${IMG('t02')}"><div>落ちてくるたい焼きを、おぼんで受けてね！<br><small>続けて受けるとコンボ、10コンボでフィーバー</small></div></div>
  <div class="row"><span><img src="${IMG('t00')}">+1</span><span><img src="${IMG('t08')}">+3</span><span><img src="${IMG('t29')}">+5 はやい</span><span><img src="${IMG('t23')}">-3 こげ</span></div>
  <small>さいこう ${rec('catch','score')}点</small>`); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine ct">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper"><div class="sky">${[8,27,46,65,84].map(x=>`<i style="left:${x}%"></i>`).join('')}</div><canvas></canvas>
      <div class="nHud"><span>点数<b data-sc>0</b></span><span>のこり<b data-tm>${CT.TIME}</b></span></div><div class="tbar" style="width:100%"></div>
      <div class="goal">${goalHtml()}</div><div class="combo" data-combo></div><div class="fv">フィーバー！</div>
      <div class="cover" data-cover></div>
    </div></div>`)}
    <div class="msg" data-msg>BETして START</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t00')}"><span>START</span></button><button class="sideBtn" data-how>あそびかた<small>${CT.TIME}秒</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('catch',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onclick=go;
  m.querySelector('[data-how]').onclick=()=>howTo('たい焼きひろい',`画面をなぞるか、タップしておぼんを動かします。${CT.TIME}秒間、落ちてくるたい焼きを受け止めます。<br>ふつう +1、あまあま +3、抹茶 +5（落ちるのが速い）、こげ -3（コンボも切れる）。<br>続けて受けると<b>コンボ</b>。5コンボで点が1.5倍、10コンボで2倍。10コンボごとに${CT.FEVER_TIME}秒の<b>フィーバー</b>で、あまあまだけが降ってきます。<br><br>点数で BET の何倍もらえるか決まります。<br>${CT.STEPS.map(([n,m])=>`${n}点〜 x${m}`).join('<br>')}`);
  q('[data-bet]').textContent=fmt(bet.get()); intro();
}
function showCombo(c,mul){ const e=q('[data-combo]'); if(c<3){ e.classList.remove('on'); return; } e.innerHTML=`${c}コンボ<small>${mul>1?'点 x'+mul:'あと'+(5-c)+'で x1.5'}</small>`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function goalMark(score){ st.querySelectorAll('.goal span').forEach(e=>e.classList.toggle('on',score>=+e.dataset.g)); }
async function go(){
  if(busy) return; Snd.init(); const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; curBet=b; q('[data-go]').disabled=true; bet.el.disabled=true; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0';
  q('[data-cover]').style.display='none'; setMsg(''); q('[data-sc]').textContent='0'; goalMark(0);
  const root=q('.ct'), paper=q('.paper'), cv=q('canvas'), dpr=Math.min(2,devicePixelRatio||1);
  const W=cv.clientWidth, H=cv.clientHeight; cv.width=W*dpr; cv.height=H*dpr; const c=cv.getContext('2d'); c.scale(dpr,dpr);
  const trayW=Math.max(80,W*.28), trayY=H-H*.11, sz=Math.min(W*.15,H*.12);
  const s={score:0,combo:0,best:0,feverLeft:0,fevers:0};
  let tx=W/2, target=W/2, items=[], fx=[], stack=[], next=0, t0, last;
  const mv=e=>{ const r=cv.getBoundingClientRect(); const x=(e.touches?e.touches[0].clientX:e.clientX)-r.left; target=Math.max(trayW/2,Math.min(W-trayW/2,x)); };
  paper.onpointerdown=mv; paper.onpointermove=e=>{ if(e.buttons||e.pointerType==='touch') mv(e); }; paper.ontouchmove=e=>{ mv(e); e.preventDefault(); };
  function drawTray(){
    c.save(); c.translate(tx,trayY);
    // 積み上がったたい焼き（下から、少しずつずらして）
    stack.forEach((k,i)=>{ const row=Math.floor(i/3), col=i%3; const w=sz*.8; c.save(); c.translate((col-1)*w*.55+(row%2?w*.25:0),-6-row*w*.42); c.rotate((col-1)*.12); c.drawImage(imgs[k],-w/2,-w/2,w,w); c.restore(); });
    c.fillStyle='#7a4a1e'; c.beginPath(); c.ellipse(0,10,trayW/2,10,0,0,Math.PI*2); c.fill();
    const g=c.createLinearGradient(0,-6,0,12); g.addColorStop(0,'#e8a84e'); g.addColorStop(1,'#b5743a');
    c.fillStyle=g; c.beginPath(); c.ellipse(0,4,trayW/2,10,0,0,Math.PI*2); c.fill(); c.restore();
  }
  c.clearRect(0,0,W,H); drawTray();
  await countdown();
  t0=performance.now(); last=t0;
  await new Promise(done=>{
    const frame=now=>{
      const dt=Math.min(.05,(now-last)/1000); last=now; const el=(now-t0)/1000, left=Math.max(0,CT.TIME-el);
      const fever=s.feverLeft>0; if(fever){ s.feverLeft-=dt; if(s.feverLeft<=0) root.classList.remove('fever'); }
      tx+=(target-tx)*Math.min(1,dt*14);
      if(el>=next&&left>.6){ const k=CT.pick(fever); items.push({k,x:rand(sz/2,W-sz/2),y:-sz,vy:(rand(120,165)+el*8)*H/320*(k.fast||1),r:rand(-.3,.3),vr:rand(-2,2)}); next=el+CT.interval(el,fever); }
      c.clearRect(0,0,W,H);
      for(const it of items){
        it.y+=it.vy*dt; it.r+=it.vr*dt;
        const top=trayY-8-Math.min(4,Math.floor(stack.length/3))*sz*.3;
        if(!it.done&&it.y+sz*.3>top&&it.y<trayY+6&&Math.abs(it.x-tx)<trayW/2+sz*.2){
          it.done=true; const r=CT.take(s,it.k), cr=cv.getBoundingClientRect();
          fx.push({x:it.x,y:top-14,t:0,txt:(r.pts>0?'+':'')+r.pts,col:r.pts>0?'#c8102e':'#555'});
          if(r.pts<0){ Snd.lose(); shake(); stack=stack.slice(0,Math.max(0,stack.length-3)); showCombo(0); }
          else { stack.push(it.k.img); if(stack.length>15) stack.shift(); if(it.k.p>1){ Snd.win(); burst(cr.left+it.x,cr.top+trayY,8); } else Snd.coin(); showCombo(s.combo,CT.comboMult(s.combo)); }
          if(r.fever){ root.classList.add('fever'); flash('#ff86a8'); Snd.big(); }
          q('[data-sc]').textContent=s.score; goalMark(s.score);
        }
        if(!it.done&&it.y>H+sz){ it.done=true; CT.miss(s,it.k); if(it.k.p>0) showCombo(0); }
        if(!it.done){ c.save(); c.translate(it.x,it.y); c.rotate(it.r); c.drawImage(imgs[it.k.img],-sz/2,-sz/2,sz,sz); c.restore(); }
      }
      items=items.filter(it=>!it.done);
      drawTray();
      for(const f of fx){ f.t+=dt; c.globalAlpha=Math.max(0,1-f.t); c.fillStyle=f.col; c.font='bold 22px "Dela Gothic One"'; c.textAlign='center'; c.fillText(f.txt,f.x,f.y-f.t*40); }
      c.globalAlpha=1; fx=fx.filter(f=>f.t<1);
      q('[data-tm]').textContent=Math.ceil(left); q('.tbar').style.width=(left/CT.TIME*100)+'%';
      if(left<=0){ done(); return; }
      raf=requestAnimationFrame(frame);
    };
    raf=requestAnimationFrame(frame);
  });
  paper.onpointerdown=paper.onpointermove=paper.ontouchmove=null; root.classList.remove('fever'); showCombo(0);
  const mul=CT.payMult(s.score), w=Math.floor(curBet*mul); gain(w); q('[data-win]').textContent=fmt(w);
  Snd.drum(10,.07); banner(`${s.score}点`,'gold'); await sleep(800);
  const nb=setRec('catch','score',s.score);
  if(w>curBet) celebrate(w,curBet,cv); else if(w>0) Snd.coin(); else Snd.lose();
  if(nb&&s.score>=30) setTimeout(()=>banner('新記録！','gold small'),900);
  setMsg(w>0?`${s.score}点 x${mul}！ ${fmt(w)} あんこ`:`${s.score}点…ざんねん`,w>0);
  const face=mul>=1.1?'t08':mul>=.95?'t02':mul>0?'t28':'t15';
  const line=mul>=1.25?'すごい！ おぼんがいっぱい！':mul>=1.05?'じょうず！ 元よりふえたね':mul>=.95?'ほぼ元どおり。おしい！':mul>0?'もうちょっと！ コンボをつなげてみて':'こげに気をつけて、もう一回！';
  cover(`<div class="host"><img src="${IMG(face)}"><div>${line}</div></div><div class="big">${s.score}点</div>
    <small>最大${s.best}コンボ${s.fevers?`　フィーバー${s.fevers}回`:''}</small><small>x${mul}　${fmt(w)} あんこ　／　さいこう ${rec('catch','score')}点</small>`);
  busy=false; curBet=0; q('[data-go]').disabled=false; bet.el.disabled=false;
}
TI.add({id:'catch',area:'mini',name:'たい焼きひろい',
  mount(s){ st=s; css(); busy=false; render(); },
  unmount(){ cancelAnimationFrame(raf); },
  busy:()=>busy,
});
})();
