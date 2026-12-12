/* ゲームコーナー：たい焼きたたき
   楽しさ：テンポよくたたくリズムと、こげをまちがえずに見分ける緊張。
   続けてたたくとコンボで点が伸び、残り5秒はラストスパート（出る数が倍）。ルールは js/logic/whack.js */
(function(){
let st,bet,busy=false,timers=[],curBet=0,run=false,S=null;
const MALLET=`<svg viewBox="0 0 100 100"><g stroke="#5a1e00" stroke-width="4" stroke-linejoin="round"><rect x="44" y="38" width="12" height="58" rx="5" fill="#d9a066"/><rect x="14" y="8" width="72" height="36" rx="12" fill="#c8102e"/><rect x="14" y="8" width="16" height="36" rx="6" fill="#ffd23f"/><rect x="70" y="8" width="16" height="36" rx="6" fill="#ffd23f"/></g></svg>`;
function css(){ if($('#wkCss')) return; document.head.appendChild(h(`<style id="wkCss">
.wk .paper{position:relative;padding:34px 10px 14px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:6px 8px}
.wk .field{position:absolute;left:0;right:0;top:27px;bottom:0;z-index:0;background:
  radial-gradient(circle at 20% 30%,#ffffff18 0 2px,transparent 3px) 0 0/34px 30px,
  linear-gradient(180deg,#8fd16a 0%,#5fb04a 60%,#3f8a36 100%);box-shadow:inset 0 10px 12px -6px #0004}
.wk .hole{z-index:1}
.wk .hole{position:relative;overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent}
.wk .hole::after{content:"";position:absolute;left:4%;right:4%;bottom:4%;height:30%;border-radius:50%;background:radial-gradient(ellipse at 50% 40%,#2a1206 0 52%,#5a3410 53% 66%,#a8743a 67% 80%,#7a4a1e 81%);z-index:2;pointer-events:none;box-shadow:0 4px 0 #2a5a22}
.wk .hole .pit{position:absolute;left:0;right:0;top:0;bottom:19%;overflow:hidden;z-index:1;pointer-events:none}
.wk .hole .ty{position:absolute;left:50%;bottom:-9%;width:min(84%,22cqh);transform:translate(-50%,115%);transition:transform .14s ease-out;z-index:1;filter:drop-shadow(0 3px 2px #0004)}
.wk .hole .lip{position:absolute;left:4%;right:4%;bottom:4%;height:15%;border-radius:0 0 50% 50%/0 0 100% 100%;background:linear-gradient(180deg,#a8743a,#7a4a1e);z-index:3;pointer-events:none}
.wk .hole.up .ty{transform:translate(-50%,8%)}
.wk .hole.hit .ty{transform:translate(-50%,40%) scaleY(.7);filter:brightness(1.3);transition:transform .06s}
.wk .hole .pt{position:absolute;left:0;right:0;top:0;text-align:center;font-family:"Dela Gothic One";font-size:20px;color:#c8102e;-webkit-text-stroke:1px #fff;paint-order:stroke;z-index:4;animation:ptUp .7s forwards;pointer-events:none}
.wk .hole .pt.neg{color:#555}
.wk .hole .mal{position:absolute;right:-4%;top:-6%;width:56%;z-index:5;transform-origin:70% 90%;animation:bonk .22s ease-in forwards;pointer-events:none}
@keyframes bonk{0%{transform:rotate(-50deg)}60%{transform:rotate(18deg)}100%{transform:rotate(0);opacity:0}}
@keyframes ptUp{to{transform:translateY(-26px);opacity:0}}
.wk .tbar{position:absolute;z-index:4;left:0;bottom:0;height:6px;background:linear-gradient(90deg,#ffc23a,#e03030);transition:width .25s linear}
.wk .cover{position:absolute;left:7%;right:7%;top:50%;bottom:auto;transform:translateY(-50%);padding:16px 10px;border-radius:20px;background:rgba(255,248,234,.95);box-shadow:0 0 0 3px #8a4b0f,0 6px 0 3px #5a2a08,0 12px 24px #0006;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:rgba(255,248,234,.86);font-family:"Dela Gothic One";color:#8a4b0f;text-align:center;font-size:14px}
.wk .cover .host{display:flex;align-items:center;gap:8px;text-align:left}
.wk .cover .host img{width:min(64px,16cqh)}
.wk .cover .big{font-size:clamp(26px,10cqw,42px);color:#c8102e;line-height:1}
.wk .cover small{font-family:"M PLUS Rounded 1c";font-weight:800;font-size:11px}
.wk .combo{position:absolute;left:0;right:0;top:44%;z-index:6;text-align:center;font-family:"Dela Gothic One";font-size:clamp(22px,9cqw,40px);color:#fff;text-shadow:0 3px 0 #2a5a22,0 0 10px #2a5a22;pointer-events:none;opacity:0}
.wk .combo small{display:block;font-size:.45em}
.wk .combo.on{opacity:1;animation:pop .25s}
.wk.spurt .field{background:linear-gradient(180deg,#ffb36b 0%,#e0603a 60%,#a8301a 100%)}
.wk .sp{position:absolute;left:50%;top:32px;transform:translateX(-50%);z-index:6;font-family:"Dela Gothic One";font-size:clamp(14px,5cqw,22px);color:#fff;background:#c8102e;border-radius:12px;padding:1px 12px;box-shadow:0 0 0 2px #fff;display:none;animation:blink .3s steps(2) infinite}
.wk.spurt .sp{display:block}
.wk .cover .row{display:flex;gap:14px;font-size:13px}
.wk .cover .row span{display:flex;flex-direction:column;align-items:center}
.wk .cover .row img{width:min(54px,14cqh)}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function cover(html){ const c=q('[data-cover]'); c.innerHTML=html; c.style.display=''; }
function intro(){ cover(`<div class="host"><img src="${IMG('t06')}"><div>顔を出したたい焼きを、ポンッとたたいてくれ！<br><small>こげはたたくな。最後の5秒はラストスパート</small></div></div>
  <div class="row"><span><img src="${IMG('t00')}">+1</span><span><img src="${IMG('t08')}">+2</span><span><img src="${IMG('t29')}">+3 すぐ消える</span><span><img src="${IMG('t23')}">-3 こげ</span></div>
  <small>さいこう ${rec('whack','score')}点</small>`); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine wk">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper"><div class="field"></div>
      <div class="nHud"><span>点数<b data-sc>0</b></span><span data-next></span><span>のこり<b data-tm>${WK.TIME}</b></span></div>
      ${Array.from({length:9},(_,i)=>`<div class="hole" data-i="${i}"><div class="pit"><img class="ty" src="${IMG('t00')}"></div><div class="lip"></div></div>`).join('')}
      <div class="tbar" style="width:100%"></div><div class="combo" data-combo></div><div class="sp">ラストスパート！</div>
      <div class="cover" data-cover></div>
    </div></div>`)}
    <div class="msg" data-msg>BETして START</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go>${MALLET}<span>START</span></button><button class="sideBtn" data-how>あそびかた<small>${WK.TIME}秒</small></button></div>
  </div>`);
  st.appendChild(m);
  const gs=m.querySelector('[data-go] svg'); gs.style.cssText='width:56%;height:auto';
  bet=betCtl('whack',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onclick=go;
  m.querySelector('[data-how]').onclick=()=>howTo('たい焼きたたき',`穴から顔を出したたい焼きをタップしてたたきます（${WK.TIME}秒）。<br>ふつう +1、あまあま +2、抹茶 +3（すぐ引っこむ）。こげをたたくと -3 でコンボも切れます。<br>続けてたたくと<b>コンボ</b>。6コンボで点が1.5倍、12コンボで2倍。たたけずに引っこむとコンボが切れます。<br>残り${WK.SPURT}秒は<b>ラストスパート</b>で、出てくる数が倍。<br><br>点数で BET の何倍もらえるか決まります。<br>${WK.STEPS.map(([n,x])=>`${n}点〜 x${x}`).join('<br>')}`);
  st.querySelectorAll('.hole').forEach(el=>el.onpointerdown=()=>hit(el));
  q('[data-bet]').textContent=fmt(bet.get()); nextGoal(0); intro();
}
function nextGoal(sc){ const g=WK.STEPS.slice().reverse().find(([n])=>sc<n); q('[data-next]').innerHTML=!g?'さいこう倍率！':g[1]<1?`<b>${g[0]}点</b>でBETの${Math.round(g[1]*100)}%もどる`:`<b>${g[0]}点</b>で x${g[1]}！`; }
function later(fn,ms){ const t=setTimeout(fn,ms); timers.push(t); return t; }
function showCombo(c){ const e=q('[data-combo]'); if(c<3){ e.classList.remove('on'); return; } const m=WK.comboMult(c);
  e.innerHTML=`${c}コンボ<small>${m>1?'点 x'+m:'あと'+(6-c)+'で x1.5'}</small>`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function popOne(el,elapsed){
  const k=WK.pick(); el._k=k; el._hit=false; el.querySelector('.ty').src=IMG(k.img); el.classList.remove('hit'); el.classList.add('up');
  el._t=later(()=>{ el.classList.remove('up'); if(run&&!el._hit){ WK.escape(S,k); if(k.p>0) showCombo(0); } },WK.stay(elapsed,k)*1000);
}
function hit(el){
  if(!run||!el.classList.contains('up')||el._hit) return;
  el._hit=true; clearTimeout(el._t); const k=el._k, pts=WK.hit(S,k); q('[data-sc]').textContent=S.score; nextGoal(S.score);
  el.classList.add('hit'); el.appendChild(h(MALLET.replace('<svg','<svg class="mal"')));
  el.appendChild(h(`<div class="pt ${pts<0?'neg':''}">${pts>0?'+':''}${pts}</div>`));
  if(pts<0){ Snd.lose(); shake(); showCombo(0); } else { if(k.p>1){ Snd.win(); const r=el.getBoundingClientRect(); burst(r.left+r.width/2,r.top+r.height/2,8); } else Snd.stop(); showCombo(S.combo); }
  later(()=>{ el.classList.remove('up','hit'); el.querySelectorAll('.mal,.pt').forEach(x=>x.remove()); },420);
}
async function go(){
  if(busy) return; Snd.init(); const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; curBet=b; S={score:0,combo:0,best:0}; q('[data-sc]').textContent='0'; nextGoal(0); q('[data-go]').disabled=true; bet.el.disabled=true; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0';
  q('[data-cover]').style.display='none'; setMsg('');
  await countdown();
  run=true; const root=q('.wk'), holes=[...st.querySelectorAll('.hole')], t0=performance.now(); let sp=false;
  await new Promise(done=>{
    const tick=()=>{
      const el=(performance.now()-t0)/1000, left=Math.max(0,WK.TIME-el);
      q('[data-tm]').textContent=Math.ceil(left); q('.tbar').style.width=(left/WK.TIME*100)+'%';
      if(left<=0){ done(); return; }
      if(!sp&&WK.isSpurt(el)){ sp=true; root.classList.add('spurt'); Snd.reach(); flash('#ffb36b'); }
      const free=holes.filter(x=>!x.classList.contains('up'));
      for(let i=0;i<WK.popCount(el)&&free.length;i++) popOne(free.splice(ri(free.length),1)[0],el);
      later(tick,WK.popGap(el)*1000);
    };
    tick();
  });
  run=false; timers.forEach(clearTimeout); timers=[]; holes.forEach(x=>x.classList.remove('up','hit')); root.classList.remove('spurt'); showCombo(0);
  const mul=WK.payMult(S.score), w=Math.floor(curBet*mul); gain(w); q('[data-win]').textContent=fmt(w);
  Snd.drum(10,.07); banner(`${S.score}点`,'gold'); await sleep(800);
  const nb=setRec('whack','score',S.score);
  if(w>curBet) celebrate(w,curBet,q('.paper')); else if(w>0) Snd.coin(); else Snd.lose();
  if(nb&&S.score>=30) setTimeout(()=>banner('新記録！','gold small'),900);
  setMsg(w>0?`${S.score}点 x${mul}！ ${fmt(w)} あんこ`:`${S.score}点…ざんねん`,w>0);
  const face=mul>=1.1?'t04':mul>=.95?'t02':mul>0?'t28':'t15';
  const line=mul>=1.15?'いい腕だ！ リズムがばっちり':mul>=1.05?'やるな！ 元よりふえたぞ':mul>=.95?'ほぼ元どおり。おしい！':mul>0?'コンボをつなげると点がのびるぞ':'こげに気をつけて、もう一回！';
  cover(`<div class="host"><img src="${IMG(face)}"><div>${line}</div></div><div class="big">${S.score}点</div>
    <small>最大${S.best}コンボ</small><small>x${mul}　${fmt(w)} あんこ　／　さいこう ${rec('whack','score')}点</small>`);
  busy=false; curBet=0; q('[data-go]').disabled=false; bet.el.disabled=false;
}
TI.add({id:'whack',area:'mini',name:'たい焼きたたき',
  mount(s){ st=s; css(); busy=false; run=false; render(); },
  unmount(){ run=false; timers.forEach(clearTimeout); timers=[]; },
  busy:()=>busy,
});
})();
