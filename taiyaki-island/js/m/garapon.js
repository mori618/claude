/* ゲームコーナー：色えらびガラポン
   楽しさ：回す前に色を選ぶ。手堅く白（x1.5）か、ときどきの赤（x6）か、めったに出ない金（x45）の一発か。
   ハンドルを回して、ころんと出てくる玉の色を見る一瞬。ルールは js/logic/garapon.js */
(function(){
let st,bet,busy=false,hist=[],pick='white';
const HOST={idle:'t39',joy:'t04',big:'t03',sad:'t40',hmm:'t28'};
const ballHtml=(id,cls='')=>`<i class="gb b-${id} ${cls}"></i>`;
function css(){ if($('#gpCss')) return; document.head.appendChild(h(`<style id="gpCss">
.gp .paper{display:flex;flex-direction:column;padding:30px 8px 8px;gap:6px}
.gp .gb{display:inline-block;width:22px;height:22px;border-radius:50%;flex:none;box-shadow:inset -3px -4px 0 #0002,inset 3px 3px 0 #fff8,0 2px 2px #0004}
.gp .b-white{background:radial-gradient(circle at 35% 30%,#fff,#e8e2d4)}
.gp .b-red{background:radial-gradient(circle at 35% 30%,#ff9aa6,#e0263f 55%,#9a0a20)}
.gp .b-blue{background:radial-gradient(circle at 35% 30%,#a8c8ff,#2a6ad8 55%,#123a8a)}
.gp .b-gold{background:radial-gradient(circle at 35% 30%,#fffbe0,#ffd23f 45%,#c98a0a);box-shadow:0 0 10px #ffd23f,inset -3px -4px 0 #0002}
.gp .b-rainbow{background:conic-gradient(#ff5a6a,#ffb02a,#ffe24a,#5ad86a,#4ab0ff,#a86aff,#ff5a6a);box-shadow:0 0 12px #fff,0 0 4px #ff86a8}
.gp .hrow{display:flex;align-items:center;gap:6px}
.gp .hrow img{width:min(54px,14cqh);flex:none;filter:drop-shadow(0 3px 3px #0004);animation:bob 1.3s ease-in-out infinite}
.gp .hrow.joy img{animation:gpJoy .45s ease-in-out 3}.gp .hrow.sad img{animation:none;transform:rotate(-8deg) translateY(3px)}
@keyframes gpJoy{50%{transform:translateY(-16%) rotate(-6deg)}}
.gp .bub{flex:1;position:relative;background:#fff;border:3px solid #5a1e00;border-radius:14px;padding:5px 10px;font-family:"Dela Gothic One";font-size:clamp(12px,3.8cqw,16px);color:#5a1e00;line-height:1.3;min-height:2.4em;display:flex;align-items:center}
.gp .bub::before{content:"";position:absolute;left:-13px;top:50%;margin-top:-7px;border:7px solid transparent;border-right-color:#5a1e00}
.gp .mid{flex:1;min-height:0;display:flex;align-items:center;gap:8px}
.gp .rig{position:relative;flex:1;height:100%;min-height:0;display:flex;align-items:center;justify-content:center}
.gp .drumWrap{position:relative;width:min(100%,52cqh);aspect-ratio:1}
.gp .stand{position:absolute;left:8%;right:8%;bottom:0;height:46%;background:linear-gradient(180deg,#a8743a,#7a4a1e);clip-path:polygon(18% 0,82% 0,100% 100%,84% 100%,50% 22%,16% 100%,0 100%);filter:drop-shadow(0 3px 0 #4a2a0a)}
.gp .drum{position:absolute;left:12%;top:6%;width:76%;aspect-ratio:1;clip-path:polygon(29% 0,71% 0,100% 29%,100% 71%,71% 100%,29% 100%,0 71%,0 29%);
  background:radial-gradient(circle at 50% 50%,#fff3 0 18%,transparent 19%),repeating-conic-gradient(from 22.5deg,#e0263f 0 45deg,#c8102e 45deg 90deg);transition:filter .3s}
.gp .drum::before{content:"";position:absolute;inset:7%;clip-path:inherit;background:repeating-conic-gradient(from 22.5deg,#ffd23f 0 2deg,transparent 2deg 45deg)}
.gp .drum img{position:absolute;left:28%;top:28%;width:44%;filter:drop-shadow(0 2px 2px #0006)}
.gp .drum.spin{animation:gpSpin .5s linear infinite}
.gp .drum.slow{animation:gpSpin 1.2s cubic-bezier(.2,.6,.4,1) 1}
@keyframes gpSpin{to{transform:rotate(360deg)}}
.gp .drum.glow{filter:drop-shadow(0 0 10px #ffd23f) drop-shadow(0 0 20px #ffd23f) brightness(1.15)}
.gp .axle{position:absolute;left:46%;top:40%;width:8%;aspect-ratio:1;border-radius:50%;background:#5a2a08;box-shadow:0 0 0 3px #ffd23f}
.gp .crank{position:absolute;left:50%;top:44%;width:30%;height:5px;margin-top:-2.5px;transform-origin:0 50%;background:#5a2a08;border-radius:3px}
.gp .crank::after{content:"";position:absolute;right:-8px;top:-7px;width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff2a8,#e0a020);box-shadow:0 2px 0 #5a2a08}
.gp .drum.spin~.crank{animation:gpSpin .5s linear infinite}
.gp .chute{position:absolute;left:4%;bottom:14%;width:24%;height:9%;background:linear-gradient(180deg,#d9a066,#a8743a);border-radius:4px;transform:rotate(18deg);box-shadow:0 2px 0 #5a2a08}
.gp .out{position:absolute;left:18%;bottom:22%;width:12%;aspect-ratio:1;z-index:3;opacity:0}
.gp .out .gb{width:100%;height:100%}
.gp .out.go{animation:gpOut .9s cubic-bezier(.3,.6,.5,1) forwards}
@keyframes gpOut{0%{opacity:1;transform:translate(0,0)}40%{transform:translate(-40%,60%)}70%{transform:translate(-80%,120%)}85%{transform:translate(-80%,105%)}100%{opacity:1;transform:translate(-80%,120%)}}
.gp .board{flex:none;width:min(46%,170px);display:flex;flex-direction:column;gap:3px;padding:6px;border-radius:10px;background:linear-gradient(180deg,#5a1e00,#3a1206);box-shadow:0 0 0 2px #ffd23f,inset 0 2px 6px #0008}
.gp .board .ttl{font-family:"Dela Gothic One";font-size:11px;color:#ffd23f;text-align:center;letter-spacing:2px}
.gp .board .r{display:flex;align-items:center;gap:6px;padding:5px 6px;border-radius:8px;border:0;background:#ffffff14;font-family:"Dela Gothic One";font-size:clamp(12px,3.6cqw,15px);color:#ffe9d6;text-align:left;line-height:1.1}
.gp .board .r .gb{width:18px;height:18px}
.gp .board .r b{margin-left:auto;font-weight:400;color:#fff}
.gp .board .r small{display:block;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:9px;color:#ffd9a8}
.gp .board .r.sel{background:linear-gradient(180deg,#fff1b8,#ffc23a);color:#6d0a1e;box-shadow:0 0 0 2px #fff,0 0 12px #ffd23f}.gp .board .r.sel b,.gp .board .r.sel small{color:#6d0a1e}
.gp .board .r.on{animation:pop .3s 3;box-shadow:0 0 0 3px #ff2b8a,0 0 16px #ffd23f}
.gp .board .r:disabled{opacity:1}
.gp .board .nb{display:flex;align-items:center;gap:6px;padding:0 6px;font-family:"Dela Gothic One";font-size:11px;color:#ffd9a8}
.gp .board .nb .gb{width:14px;height:14px}
.gp .board .nb.on{color:#fff;animation:pop .3s 3}
.gp .tray{flex:none;display:flex;align-items:center;gap:4px;padding:5px 8px;border-radius:12px;background:linear-gradient(180deg,#7a4a1e,#5a2a08);box-shadow:inset 0 3px 6px #0008;min-height:32px;overflow:hidden}
.gp .tray .lb{font-family:"Dela Gothic One";font-size:10px;color:#ffd9a8;flex:none}
.gp .tray .gb{animation:pop .3s}
.gp .wm{flex:none;display:flex;align-items:center;gap:6px;font-family:"Dela Gothic One";font-size:11px;color:#8a4b0f}
.gp .wm .seg{flex:1;display:flex;gap:2px}
.gp .wm .seg i{flex:1;height:12px;border-radius:6px;background:#e8d4ac;box-shadow:inset 0 1px 2px #0003}
.gp .wm .seg i.on{background:radial-gradient(circle at 35% 30%,#fff,#e8e2d4);box-shadow:0 0 0 1px #c9a46a}
.gp .wm.full .seg i{background:#ffd23f;animation:lamp .3s steps(1) infinite}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function say(face,t,anim){ q('.hrow img').src=IMG(HOST[face]||face); q('[data-bub]').textContent=t; q('.hrow').className='hrow'+(anim?' '+anim:''); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine gp">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper">
      <div class="nHud c"><span>色えらびガラポン</span></div>
      <div class="hrow"><img src="${IMG('t39')}"><div class="bub" data-bub>出てほしい色を選んでから回してね！</div></div>
      <div class="mid">
        <div class="rig"><div class="drumWrap"><div class="stand"></div><div class="chute"></div><div class="drum"><img src="${IMG('t00')}"></div><div class="axle"></div><div class="crank"></div><div class="out"></div></div></div>
        <div class="board"><div class="ttl">色をえらぶ</div>${GP.PICKS.map(b=>`<button class="r" data-r="${b.id}">${ballHtml(b.id)}<span>${b.name}<small>${b.how}</small></span><b>x${b.m}</b></button>`).join('')}<div class="nb" data-r="blue">${ballHtml('blue')}青はみんなはずれ</div></div>
      </div>
      <div class="tray" data-tray><span class="lb">出た玉</span></div>
    </div></div>`)}
    <div class="msg" data-msg>色を選んで、ボタンを押しているあいだ回る</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t39')}"><span>回す</span></button><button class="sideBtn" data-how>あそびかた<small>色と倍率</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('irogara',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el);
  const go=m.querySelector('[data-go]'); go.onpointerdown=e=>{ e.preventDefault(); hold(); };
  m.querySelectorAll('button[data-r]').forEach(b=>b.onclick=()=>{ if(busy) return; Snd.click(); pick=b.dataset.r; TI.S.gpPick=pick; TI.save(); selPick(); });
  m.querySelector('[data-how]').onclick=()=>howTo('色えらびガラポン',`回す前に、<b>出てほしい玉の色</b>を1つ選びます。ボタンを<b>押しているあいだハンドルが回り</b>、離すと玉が1つ出てきます。選んだ色が出たら当たり。<table class="payTbl">${GP.BALLS.map(b=>`<tr><td>${b.name}（${b.how}）</td><td>${b.m?'BETの x'+b.m:'0'}</td></tr>`).join('')}</table>どの色を選んでも、平均でもどってくるあんこはほぼ同じです。手堅く白で回すか、金の一発をねらうか。`);
  pick=TI.S.gpPick||'white'; q('[data-bet]').textContent=fmt(bet.get()); selPick(); drawTray();
}
function selPick(){ st.querySelectorAll('button[data-r]').forEach(b=>b.classList.toggle('sel',b.dataset.r===pick)); const p=GP.byId(pick);
  if(!busy) say('idle',pick==='gold'?'金をねらうのかい！ 出たら x45 だよ':pick==='red'?'赤だね。出たら x6！':'白は よく出るよ。出たら x1.5'); }
function drawTray(){ const t=q('[data-tray]'); t.querySelectorAll('.gb').forEach(e=>e.remove()); hist.slice(-12).forEach(id=>t.insertAdjacentHTML('beforeend',ballHtml(id))); }
async function hold(){
  if(busy) return; Snd.init(); const b=bet.get(), my=GP.byId(pick);
  if(!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; bet.el.disabled=true; st.querySelectorAll('button[data-r]').forEach(e=>e.disabled=true); q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0';
  st.querySelectorAll('.board [data-r]').forEach(r=>r.classList.remove('on'));
  const g=q('[data-go]'), drum=q('.drum'), out=q('.out'); out.className='out'; out.innerHTML='';
  drum.classList.remove('slow','glow'); drum.classList.add('spin'); say('idle',`がらがらがら… ${my.name}、出ろ〜！`); setMsg('離すと玉が出るよ',true);
  const t0=performance.now(); let tm=setInterval(()=>Snd.tick(),120);
  await new Promise(done=>{ const up=()=>{ removeEventListener('pointerup',up); removeEventListener('pointercancel',up); done(); }; addEventListener('pointerup',up); addEventListener('pointercancel',up); });
  const held=performance.now()-t0; if(held<700) await sleep(700-held);
  const ball=GP.draw(), mult=GP.payout(pick,ball), big=mult>=10, glow=ball.id==='gold'?Math.random()<.7:Math.random()<.05;
  clearInterval(tm); g.disabled=true;
  if(glow){ drum.classList.add('glow'); say('hmm','…ん！？ 光った！？','ree'); Snd.reach(); }
  else if(pick!=='white'&&Math.random()<.3){ say('hmm',`${my.name}、来い…！`,'ree'); }
  drum.classList.remove('spin'); void drum.offsetWidth; drum.classList.add('slow');
  for(let i=0;i<6;i++){ Snd.tick(); await sleep(90+i*40); }
  out.innerHTML=ballHtml(ball.id); void out.offsetWidth; out.classList.add('go'); Snd.draw(); await sleep(big?1100:800);
  Snd.stop(); drum.classList.remove('glow');
  hist.push(ball.id); drawTray(); q(`[data-r="${ball.id}"]`).classList.add('on');
  const w=Math.floor(b*mult);
  if(!mult){ Snd.lose(); const miss=ball.id==='blue'?'青だ…はずれ':`${ball.name}が出た…選んだのは${my.name}`;
    say('sad',ball.id==='gold'?'金が出たのに…！ 金を選んでいれば':miss,'sad'); setMsg(`${ball.name}の玉。はずれ`); }
  else { gain(w); q('[data-win]').textContent=fmt(w);
    if(big){ const p=centerOf(q('.drumWrap')); ringBell(); say('big','金の玉！ 大当たり〜！','joy'); flash('#ffd23f'); shake(true); party(3000); burst(p.x,p.y,24); rain(60); banner(`金玉 x${mult}！`,'gold'); q('.cab').classList.add('hot'); setTimeout(()=>q('.cab')&&q('.cab').classList.remove('hot'),2800); }
    else { celebrate(w,b,q('.drumWrap')); say('joy',ball.id==='red'?'赤！ x6 だよ':'白！ x1.5','joy'); }
    setMsg(`${ball.name}の玉！ ${fmt(w)} あんこ`,true);
    if(setRec('irogara','best',mult)&&mult>=6) setTimeout(()=>banner('新記録！','gold small'),1400); }
  busy=false; g.disabled=false; bet.el.disabled=false; st.querySelectorAll('button[data-r]').forEach(e=>e.disabled=false);
}
function ringBell(){ for(let i=0;i<10;i++){ Snd.tone(1568,.12,'triangle',.06,i*.11); Snd.tone(2093,.1,'triangle',.04,i*.11+.05); } }
TI.add({id:'irogara',area:'mini',name:'色えらびガラポン',
  mount(s){ st=s; css(); busy=false; render(); },
  unmount(){},
  busy:()=>busy,
});
})();
