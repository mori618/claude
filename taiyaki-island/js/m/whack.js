/* ゲームコーナー：たい焼きたたき
   穴から顔を出すたい焼きを、木づちでたたく（20秒）。
   ふつう +1、あまあま +3、こげはたたくと -3。20点で BET と同じ、最大 BET x3 */
(function(){
let st,bet,busy=false,timers=[],curBet=0,score=0,run=false;
const KIND=[{img:'t00',p:1,w:42},{img:'t33',p:1,w:18},{img:'t36',p:1,w:12},{img:'t08',p:3,w:10},{img:'t23',p:-3,w:18}];
const PER=20, CAP=3, TIME=20;
const MALLET=`<svg viewBox="0 0 100 100"><g stroke="#5a1e00" stroke-width="4" stroke-linejoin="round"><rect x="44" y="38" width="12" height="58" rx="5" fill="#d9a066"/><rect x="14" y="8" width="72" height="36" rx="12" fill="#c8102e"/><rect x="14" y="8" width="16" height="36" rx="6" fill="#ffd23f"/><rect x="70" y="8" width="16" height="36" rx="6" fill="#ffd23f"/></g></svg>`;
function css(){ if($('#wkCss')) return; document.head.appendChild(h(`<style id="wkCss">
.wk .paper{position:relative;padding:34px 10px 14px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:6px 8px}
.wk .field{position:absolute;left:0;right:0;top:27px;bottom:0;z-index:0;background:
  radial-gradient(circle at 20% 30%,#ffffff18 0 2px,transparent 3px) 0 0/34px 30px,
  linear-gradient(180deg,#8fd16a 0%,#5fb04a 60%,#3f8a36 100%);box-shadow:inset 0 10px 12px -6px #0004}
.wk .hole{z-index:1}
.wk .hole{position:relative;overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent}
.wk .hole::after{content:"";position:absolute;left:4%;right:4%;bottom:4%;height:30%;border-radius:50%;background:radial-gradient(ellipse at 50% 40%,#2a1206 0 52%,#5a3410 53% 66%,#a8743a 67% 80%,#7a4a1e 81%);z-index:2;pointer-events:none;box-shadow:0 4px 0 #2a5a22}
.wk .hole .ty{position:absolute;left:50%;bottom:12%;width:min(84%,22cqh);transform:translate(-50%,115%);transition:transform .14s ease-out;z-index:1;filter:drop-shadow(0 3px 2px #0004)}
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
.wk .cover>img{width:min(72px,18cqh)}
.wk .cover .row{display:flex;gap:14px;font-size:13px}
.wk .cover .row span{display:flex;flex-direction:column;align-items:center}
.wk .cover .row img{width:min(54px,14cqh)}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine wk">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper"><div class="field"></div>
      <div class="nHud"><span>点数<b data-sc>0</b></span><span>のこり<b data-tm>${TIME}</b></span></div>
      ${Array.from({length:9},(_,i)=>`<div class="hole" data-i="${i}"><img class="ty" src="${IMG('t00')}"><div class="lip"></div></div>`).join('')}
      <div class="tbar" style="width:100%"></div>
      <div class="cover" data-cover>顔を出したたい焼きをたたこう
        <div class="row"><span><img src="${IMG('t00')}">+1</span><span><img src="${IMG('t08')}">+3</span><span><img src="${IMG('t23')}">たたくと -3</span></div>
        <span style="font-size:12px">${PER}点で BET と同じだけもらえる（最大 x${CAP}）</span></div>
    </div></div>`)}
    <div class="msg" data-msg>BETして START</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go>${MALLET}<span>START</span></button><button class="sideBtn" data-how>あそびかた<small>${TIME}秒</small></button></div>
  </div>`);
  st.appendChild(m);
  const gs=m.querySelector('[data-go] svg'); gs.style.cssText='width:56%;height:auto';
  bet=betCtl('whack',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onclick=go;
  m.querySelector('[data-how]').onclick=()=>howTo('たい焼きたたき',`穴から顔を出したたい焼きをタップしてたたきます。<br>ふつう +1点、あまあま（ハート）+3点。こげをたたくと -3点。<br>${TIME}秒で終わり。${PER}点で BET と同じあんこ、最大 ${CAP}倍。`);
  st.querySelectorAll('.hole').forEach(el=>el.onpointerdown=()=>hit(el));
  q('[data-bet]').textContent=fmt(bet.get());
}
function later(fn,ms){ const t=setTimeout(fn,ms); timers.push(t); return t; }
function popOne(el,stay){
  const r=Math.random()*100; let k=KIND[0], a=r; for(const x of KIND){ if((a-=x.w)<0){ k=x; break; } }
  el._k=k; el._hit=false; el.querySelector('.ty').src=IMG(k.img); el.classList.remove('hit'); el.classList.add('up');
  el._t=later(()=>el.classList.remove('up'),stay);
}
function hit(el){
  if(!run||!el.classList.contains('up')||el._hit) return;
  el._hit=true; clearTimeout(el._t); const k=el._k; score+=k.p; q('[data-sc]').textContent=score;
  el.classList.add('hit'); el.appendChild(h(MALLET.replace('<svg','<svg class="mal"')));
  el.appendChild(h(`<div class="pt ${k.p<0?'neg':''}">${k.p>0?'+':''}${k.p}</div>`));
  if(k.p<0){ Snd.lose(); shake(); } else if(k.p>1){ Snd.win(); const r=el.getBoundingClientRect(); burst(r.left+r.width/2,r.top+r.height/2,8); } else Snd.stop();
  later(()=>{ el.classList.remove('up','hit'); el.querySelectorAll('.mal,.pt').forEach(x=>x.remove()); },420);
}
async function go(){
  if(busy) return; Snd.init(); const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; curBet=b; score=0; q('[data-sc]').textContent='0'; q('[data-go]').disabled=true; bet.el.disabled=true; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0';
  q('[data-cover]').style.display='none'; setMsg('');
  await countdown();
  run=true; const holes=[...st.querySelectorAll('.hole')], t0=performance.now();
  await new Promise(done=>{
    const tick=()=>{
      const el=(performance.now()-t0)/1000, left=Math.max(0,TIME-el);
      q('[data-tm]').textContent=Math.ceil(left); q('.tbar').style.width=(left/TIME*100)+'%';
      if(left<=0){ done(); return; }
      const free=holes.filter(x=>!x.classList.contains('up'));
      const n=el>12?2:1;
      for(let i=0;i<n&&free.length;i++) popOne(free.splice(ri(free.length),1)[0],Math.max(520,1100-el*28));
      later(tick,Math.max(330,720-el*20));
    };
    tick();
  });
  run=false; timers.forEach(clearTimeout); timers=[]; holes.forEach(x=>x.classList.remove('up','hit'));
  const w=Math.min(curBet*CAP,scorePay(curBet,score,PER)); gain(w); q('[data-win]').textContent=fmt(w);
  banner(`${score}点`,'gold'); await sleep(700);
  if(w>curBet) celebrate(w,curBet,q('.paper')); else if(w>0) Snd.coin(); else Snd.lose();
  setMsg(w>0?`${score}点！ ${fmt(w)} あんこ`:`${score}点…ざんねん`,w>0);
  const cov=q('[data-cover]'); cov.innerHTML=`<img src="${IMG(w>curBet?'t08':w>0?'t02':'t14')}">${score}点<br><span style="font-size:12px">もう一回あそぶなら START</span>`; cov.style.display='';
  busy=false; curBet=0; q('[data-go]').disabled=false; bet.el.disabled=false;
}
TI.add({id:'whack',area:'mini',name:'たい焼きたたき',
  mount(s){ st=s; css(); busy=false; run=false; render(); },
  unmount(){ run=false; timers.forEach(clearTimeout); timers=[]; },
  busy:()=>busy,
});
})();
