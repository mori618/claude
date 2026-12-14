/* ゲームコーナー：ねらい投げ
   楽しさ：行き来するお客さんの動きを読んで、ちょうどいい瞬間に投げる。ゆっくりの子どもは手がたく、速い大食いは一発ねらい。
   投げてから着くまで0.45秒。お客さんが真ん中の線に来る少し前に投げる。ルールは js/logic/nerai.js */
(function(){
let st,bet,busy=false,phase='idle',raf=0,lanes=[],sel=-1,unit=0,tBase=0;
function css(){ if($('#nrCss')) return; document.head.appendChild(h(`<style id="nrCss">
.nr .paper{display:flex;flex-direction:column;padding:32px 8px 6px}
.nr .field{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;gap:4px}
.nr .field::before{content:"";pointer-events:none;position:absolute;left:50%;top:0;bottom:0;margin-left:-1px;border-left:2px dashed #c8102e88;z-index:1}
.nr .lane{position:relative;flex:1;min-height:0;border-radius:12px;background:linear-gradient(180deg,#f7e5c2,#ecd3a3);box-shadow:inset 0 -4px 0 #d9b98a,inset 0 0 0 2px #c9a46a;cursor:pointer}
.nr .lane:nth-child(1){background:linear-gradient(180deg,#f3e8d4,#e6d6b6)}
.nr .lane.sel{box-shadow:inset 0 -4px 0 #d9b98a,0 0 0 3px #c8102e,0 0 12px #ff6a3a;background:linear-gradient(180deg,#fff4d8,#ffe2a0)}
.nr .lane .lb{position:absolute;left:4px;top:3px;z-index:3;font-family:"Dela Gothic One";font-size:clamp(11px,3.3cqw,14px);color:#8a4b0f;background:#fff8eaee;border-radius:8px;padding:1px 6px;line-height:1.2;pointer-events:none}
.nr .lane .lb b{font-weight:400;color:#c8102e}
.nr .lane.sel .lb{background:#c8102e;color:#fff}.nr .lane.sel .lb b{color:#ffe98a}
.nr .cust{position:absolute;top:21px;bottom:5px;translate:-50% 0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;z-index:2;pointer-events:none}
.nr .cust img{height:calc((100% - 6px) * var(--cs));max-height:64px;filter:drop-shadow(0 3px 2px #0005)}
.nr .cust .pl{flex:none;height:9px;margin-top:-4px;border-radius:50%;background:radial-gradient(ellipse,#fff 0 40%,#ffd23f 60%,#c98a3e);box-shadow:0 1px 0 #8a4b0f}
.nr .cust.eat img{animation:nrEat .5s ease-in-out 2}
@keyframes nrEat{50%{transform:scale(1.25) rotate(-8deg)}}
.nr .cust.miss img{animation:nrMiss .4s}
@keyframes nrMiss{50%{transform:translateX(6px) rotate(10deg)}}
.nr .lane.big .cust img{animation:nrBob .25s ease-in-out infinite alternate}
@keyframes nrBob{to{transform:translateY(-6%)}}
.nr .thrower{position:relative;flex:none;height:min(15cqh,64px);display:flex;align-items:flex-end;justify-content:center}
.nr .thrower img.hand{height:100%;filter:drop-shadow(0 3px 3px #0005)}
.nr .fly{position:absolute;left:50%;width:min(10cqw,10cqh);translate:-50% -50%;z-index:6;pointer-events:none;filter:drop-shadow(0 3px 2px #0006)}
.nr .say{position:absolute;right:4px;bottom:4px;max-width:42%;font-family:"Dela Gothic One";font-size:clamp(11px,3.2cqw,13px);color:#5a1e00;background:#fff;border:3px solid #5a1e00;border-radius:12px;padding:3px 8px;line-height:1.25}
.nr .say.pop{animation:pop .3s}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function say(t){ const b=q('[data-say]'); b.textContent=t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine nr">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper">
      <div class="nHud c"><span>ねらい投げ</span></div>
      <div class="field" data-field>${[0,1,2].map(i=>`<div class="lane" data-l="${i}"><div class="lb" data-lb></div><div class="cust"><img><div class="pl"></div></div></div>`).join('')}</div>
      <div class="thrower"><img class="hand" src="${IMG('t03')}"><div class="say" data-say>ねらうお客さんをタップ</div></div>
    </div></div>`)}
    <div class="msg" data-msg>お客さんを選んで なげる</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t00')}"><span>なげる</span></button><button class="sideBtn" data-how>あそびかた<small data-best></small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('nerai',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el);
  bet.onchange=()=>{ labels(); q('[data-bet]').textContent=fmt(bet.get()); };
  m.querySelector('[data-go]').onpointerdown=e=>{ e.preventDefault(); Snd.init(); throw_(); };
  st.querySelectorAll('[data-l]').forEach(l=>l.onpointerdown=e=>{ e.preventDefault(); pick(+l.dataset.l); });
  m.querySelector('[data-how]').onclick=()=>howTo('ねらい投げ',`3つのレーンを、お客さんが左右に行き来しています。ねらうお客さんを<b>タップ</b>して、<b>なげる</b>。<br>たい焼きは真ん中の赤い線にそって飛び、<b>0.45秒</b>でレーンに着きます。そのときお客さんのお皿が線の上にあれば当たり。<table class="payTbl">${NR.KEYS.map(k=>`<tr><td>${NR.TYPES[k].name}</td><td>x${NR.TYPES[k].mult}</td></tr>`).join('')}</table>子どもはゆっくり、おとなはふつう、大食いはすばやい。お客さんは1回投げるごとに入れかわります。`);
  q('[data-bet]').textContent=fmt(bet.get()); newLineup(); best();
  cancelAnimationFrame(raf); tBase=performance.now(); raf=requestAnimationFrame(loop);
}
function best(){ q('[data-best]').textContent=`さいこう ${rec('nerai','best')?'x'+rec('nerai','best'):'まだ'}`; }
function newLineup(){ const ks=NR.lineup(); lanes=ks.map((k,i)=>({k,start:NR.LEFT+Math.random()*(NR.RIGHT-NR.LEFT),dir:Math.random()<.5?1:-1,t0:performance.now()}));
  st.querySelectorAll('[data-l]').forEach((l,i)=>{ const T=NR.TYPES[lanes[i].k]; l.className='lane'+(lanes[i].k==='big'?' big':''); const c=l.querySelector('.cust'); c.className='cust'; c.querySelector('img').src=IMG(T.img); c.style.setProperty('--cs',(T.size/1.2).toFixed(2)); });
  // お皿の幅はレーンの幅に合わせる（cqwは紙全体なので、レーン基準で入れなおす）
  st.querySelectorAll('[data-l] .pl').forEach((p,i)=>{ const w=q('[data-l="0"]').clientWidth; p.style.width=(NR.TYPES[lanes[i].k].hw*2*w)+'px'; });
  sel=-1; labels(); q('[data-go]').disabled=true; }
function labels(){ const b=bet.get(); st.querySelectorAll('[data-l]').forEach((l,i)=>{ const T=NR.TYPES[lanes[i].k]; l.querySelector('[data-lb]').innerHTML=`${T.name} <b>x${T.mult}</b> ${fmt(Math.floor(b*T.mult))}`; l.classList.toggle('sel',i===sel); }); }
const xAt=(i,now)=>{ const L=lanes[i], T=NR.TYPES[L.k]; return NR.pos((now-L.t0)/1000,T.v,L.start,L.dir); };
function loop(now){ if(!st.isConnected) return; st.querySelectorAll('[data-l] .cust').forEach((c,i)=>{ if(!c.classList.contains('stay')) c.style.left=(xAt(i,performance.now())*100)+'%'; }); raf=requestAnimationFrame(loop); }
function pick(i){ if(busy) return; Snd.init(); Snd.click(); sel=i; labels(); q('[data-go]').disabled=false; const T=NR.TYPES[lanes[i].k];
  say(lanes[i].k==='kid'?'子どもはゆっくり。ねらいやすいよ':lanes[i].k==='adult'?'おとなは ふつうの速さ':'大食いはすばやい！ 当たれば x6'); setMsg(`${T.name}をねらう。線に来る少し前に なげる`,true); }
async function throw_(){
  if(busy||sel<0) return; const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; unit=b; bet.el.disabled=true; q('[data-go]').disabled=true; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0';
  st.querySelectorAll('[data-l]').forEach(l=>l.onpointerdown=null);
  const i=sel, lane=q(`[data-l="${i}"]`), f=q('[data-field]'), fr=f.getBoundingClientRect(), lr=lane.getBoundingClientRect(), pr=q('.paper').getBoundingClientRect();
  const y0=(q('.thrower').getBoundingClientRect().top-pr.top), y1=(lr.top+lr.height*.55-pr.top);
  const fly=h(`<img class="fly" src="${IMG('t00')}" style="top:${y0}px">`); q('.paper').appendChild(fly);
  Snd.tone(500,.08,'triangle',.06);
  const tThrow=performance.now();
  fly.animate([{top:y0+'px',transform:'rotate(0) scale(1)'},{top:y1+'px',transform:'rotate(540deg) scale(.8)'}],{duration:NR.FLY*1000,easing:'cubic-bezier(.2,.6,.4,1)',fill:'forwards'});
  await sleep(NR.FLY*1000); const x=xAt(i,tThrow+NR.FLY*1000);
  const c=lane.querySelector('.cust'), k=lanes[i].k, T=NR.TYPES[k];
  if(NR.hit(x,k)){ c.classList.add('stay','eat'); c.style.left=(x*100)+'%'; fly.remove(); const w=Math.floor(unit*T.mult); gain(w); q('[data-win]').textContent=fmt(w);
    setRec('nerai','best',T.mult); celebrate(w,unit,c); if(k==='big') banner('大食いに命中！','gold small');
    say(['ナイス！','おいしそうに食べてる！','いい投げっぷり！'][ri(3)]); setMsg(`${T.name}に当たり！ x${T.mult} ${fmt(w)} あんこ`,true); }
  else { c.classList.add('miss'); fly.animate([{top:y1+'px',opacity:1},{top:(y1+40)+'px',opacity:0}],{duration:450,fill:'forwards'}); Snd.lose();
    say(x<.5?'ちょっと早かった！':'ちょっとおそかった！'); setMsg('はずれ… 賭けたあんこはなくなった'); await sleep(450); fly.remove(); }
  await sleep(1300);
  busy=false; bet.el.disabled=false; best(); st.querySelectorAll('[data-l]').forEach(l=>l.onpointerdown=e=>{ e.preventDefault(); pick(+l.dataset.l); });
  newLineup(); say('ねらうお客さんをタップ'); setMsg('お客さんを選んで なげる');
}
TI.add({id:'nerai',area:'mini',name:'ねらい投げ',
  mount(s){ st=s; css(); busy=false; render(); },
  unmount(){ cancelAnimationFrame(raf); busy=false; },
  busy:()=>busy,
});
})();
