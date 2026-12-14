/* ゲームコーナー：たい焼きじゃんけん
   楽しさ：相手のクセを読み当てる心理戦と、連勝を積むか降りるかの判断。
   ルールは js/logic/janken.js（相手のクセ・倍率）。ここは画面と流れだけ */
(function(){
const HAND={
  gu:`<svg viewBox="0 0 100 100"><g fill="#ffe2bd" stroke="#5a1e00" stroke-width="4" stroke-linejoin="round"><circle cx="30" cy="40" r="11"/><circle cx="45" cy="35" r="11"/><circle cx="60" cy="35" r="11"/><circle cx="74" cy="40" r="10"/><path d="M19 46h66v16c0 18-14 26-33 26s-33-8-33-26z"/><path d="M22 58c6-8 18-8 24-2" fill="none"/></g></svg>`,
  choki:`<svg viewBox="0 0 100 100"><g fill="#ffe2bd" stroke="#5a1e00" stroke-width="4" stroke-linejoin="round"><rect x="30" y="8" width="15" height="48" rx="7.5" transform="rotate(-14 37 50)"/><rect x="55" y="8" width="15" height="48" rx="7.5" transform="rotate(14 62 50)"/><circle cx="66" cy="58" r="10"/><circle cx="76" cy="64" r="9"/><path d="M22 54h52v12c0 16-12 24-27 24s-27-8-27-24z"/><path d="M25 66c6-7 16-7 21-1" fill="none"/></g></svg>`,
  pa:`<svg viewBox="0 0 100 100"><g fill="#ffe2bd" stroke="#5a1e00" stroke-width="4" stroke-linejoin="round"><rect x="27" y="14" width="12" height="40" rx="6" transform="rotate(-12 33 50)"/><rect x="40" y="6" width="12" height="46" rx="6" transform="rotate(-3 46 50)"/><rect x="53" y="7" width="12" height="45" rx="6" transform="rotate(5 59 50)"/><rect x="65" y="16" width="11" height="38" rx="5.5" transform="rotate(14 70 50)"/><rect x="8" y="44" width="12" height="32" rx="6" transform="rotate(-48 14 60)"/><path d="M22 48h58v14c0 18-13 28-29 28s-29-10-29-28z"/></g></svg>`,
};
const NAME={gu:'グー',choki:'チョキ',pa:'パー'};
const LINES={
  sunao:{hint:['つぎは {h} を出すよ！','{h} でいくね！','ぼくは {h}！'],lose:['まけたー！','つよいなあ…'],win:['やったー！','ぼくの勝ち！'],tie:'あいこだ！'},
  kimagure:{hint:['どれにしよっかな～','きぶんしだい！','うふふ、ひみつ'],lose:['えー！','うそー！'],win:['わーい！','かっちゃった！'],tie:'いっしょだね！'},
  usotsuki:{hint:['オレは {h} を出す。ほんとだぜ','{h} だ。信じろよ？','{h} しか出さないぜ'],lose:['バレてたか…','くっ、読まれた'],win:['だまされたな！','ふっ、甘いぜ'],tie:'ちっ、あいこか'},
  taisho:{hint:['わしは {h} じゃ','{h} で勝負じゃ！','ふふ、{h} かもしれんぞ'],lose:['む、むむっ…！','見事じゃ…'],win:['まだまだじゃ！','わっはっは！'],tie:'あいこでしょ！'},
};
const one=a=>a[ri(a.length)];
let st,bet, run=null, busy=false, cur=null, hintH=null;
const lastOf={}, hist={};   // 相手ごとの、前に出した手
function css(){ if($('#jkCss')) return; document.head.appendChild(h(`<style id="jkCss">
.jk .paper{display:flex;flex-direction:column;padding:30px 8px 10px;gap:2cqh}
.jk .lad{display:flex;gap:4px;justify-content:center;flex:none}
.jk .lad span{flex:1;max-width:64px;text-align:center;font-family:"Dela Gothic One";font-size:clamp(12px,3.6cqw,16px);padding:4px 0 3px;border-radius:10px;background:#ecd8b0;color:#a07a40;box-shadow:inset 0 -3px 0 #d9b98a}
.jk .lad span small{display:block;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:9px;opacity:.8}
.jk .lad span.on{background:linear-gradient(180deg,#fff1b8,#ffc23a);color:#6d0a1e;box-shadow:inset 0 -3px 0 #d98a00,0 0 10px #ffd23f}
.jk .lad span.next{background:#fff;color:#c8102e;box-shadow:0 0 0 2px #c8102e;animation:pop .8s ease-in-out infinite}
.jk .opp{flex:1 1 0;min-height:0;display:grid;grid-template-columns:40% 1fr;grid-template-rows:minmax(0,1fr);align-items:center;gap:6px;overflow:hidden}
.jk .face{position:relative;height:100%;min-height:0;display:flex;align-items:center;justify-content:center}
.jk .face img{max-width:100%;max-height:100%;filter:drop-shadow(0 6px 6px #0004);animation:bob 1.4s ease-in-out infinite}
.jk .face.in img{animation:oppIn .5s cubic-bezier(.2,1.6,.4,1) both}
.jk .face.hit img{animation:oppHit .6s ease-out both}
.jk .face.joy img{animation:oppJoy .5s ease-in-out 2}
.jk .face.think img{animation:oppThink .25s ease-in-out infinite alternate}
@keyframes oppIn{from{transform:translateX(120%) rotate(20deg);opacity:0}}
@keyframes oppHit{20%{transform:translateX(-10px) rotate(-12deg)}40%{transform:translateX(10px) rotate(8deg)}100%{transform:rotate(-6deg) translateY(6px)}}
@keyframes oppJoy{50%{transform:translateY(-18%) scale(1.08)}}
@keyframes oppThink{to{transform:rotate(6deg)}}
.jk .who{display:flex;flex-direction:column;gap:6px;min-width:0}
.jk .np{align-self:flex-start;font-family:"Dela Gothic One";font-size:clamp(14px,4.6cqw,20px);color:#fff;background:#c8102e;border-radius:10px;padding:2px 10px;box-shadow:0 3px 0 #6d0a1e}
.jk .tr{font-size:clamp(11px,3.2cqw,13px);font-weight:800;color:#8a4b0f;background:#fff6dd;border:2px dashed #e2b46a;border-radius:10px;padding:3px 8px}
.jk .tr b{color:#c8102e}
.jk .bub{position:relative;background:#fff;border:3px solid #5a1e00;border-radius:16px;padding:6px 10px;font-family:"Dela Gothic One";font-size:clamp(14px,4.4cqw,19px);color:#5a1e00;box-shadow:0 4px 0 #5a1e0033;display:flex;align-items:center;gap:4px;min-height:2.6em;flex-wrap:wrap}
.jk .bub::before{content:"";position:absolute;left:-14px;top:18px;border:8px solid transparent;border-right-color:#5a1e00}
.jk .bub svg{width:1.8em;height:1.8em;flex:none}
.jk .bub.pop{animation:pop .3s}
.jk .hs{display:flex;align-items:center;gap:4px;font-size:11px;font-weight:800;color:#8a4b0f;flex-wrap:wrap}
.jk .hs i{width:28px;height:28px;border-radius:8px;background:#fff;box-shadow:inset 0 0 0 2px #e2b46a;display:flex;align-items:center;justify-content:center}
.jk .hs i:first-of-type{box-shadow:inset 0 0 0 2px #c8102e}
.jk .hs i svg{width:24px;height:24px}
.jk .arena{flex:none;height:min(30cqh,38cqw);display:flex;align-items:center;justify-content:center;gap:2cqw;margin-top:8px}
.jk .hd{position:relative;height:100%;aspect-ratio:1;border-radius:22px;background:radial-gradient(circle at 50% 35%,#fff,#fff1d6);box-shadow:inset 0 0 0 4px #e2b46a,inset 0 -8px 0 #f3dcb0,0 5px 0 #c98a2a,0 8px 14px #8a4b0f33;display:flex;align-items:center;justify-content:center}
.jk .hd>svg{width:84%;height:84%}
.jk .hd.op>svg{transform:scaleY(-1)}
.jk .hd .lb{position:absolute;top:-10px;left:50%;transform:translateX(-50%);font-size:11px;font-weight:800;color:#fff;background:#8a4b0f;border-radius:8px;padding:0 8px;white-space:nowrap;z-index:1}
.jk .hd .q{font-family:"Dela Gothic One";font-size:min(15cqh,18cqw);color:#e9c98a}
.jk .hd.shake>svg{animation:fist .18s ease-in-out infinite alternate}
.jk .hd.op.shake>svg{animation:fistO .18s ease-in-out infinite alternate}
@keyframes fist{to{transform:translateY(-14%)}}
@keyframes fistO{from{transform:scaleY(-1)}to{transform:scaleY(-1) translateY(14%)}}
.jk .hd.show>svg{animation:handIn .25s cubic-bezier(.2,1.8,.4,1)}
@keyframes handIn{from{transform:scale(.3)}}
.jk .hd.op.show>svg{animation:handInO .25s cubic-bezier(.2,1.8,.4,1)}
@keyframes handInO{from{transform:scaleY(-1) scale(.3)}to{transform:scaleY(-1)}}
.jk .hd.win{box-shadow:inset 0 0 0 5px #ffd23f,0 0 24px #ffd23f;animation:pop .5s 3}
.jk .hd.lose{filter:grayscale(.8);opacity:.55}
.jk .call{font-family:"Dela Gothic One";font-size:min(8cqh,10cqw);color:#c8102e;-webkit-text-stroke:3px #fff;paint-order:stroke fill;filter:drop-shadow(0 3px 0 #6d0a1e);min-width:2.4em;text-align:center;white-space:nowrap}
.jk .call.big{animation:pop .25s}
.jk .hands{display:flex;gap:8px;width:100%}
.jk .hands .pill{height:66px;flex-direction:column;gap:0;font-size:14px}
.jk .hands .pill svg{width:40px;height:40px}
.jk .take{flex:1.3;height:56px;border:none;border-radius:16px;font-family:"Dela Gothic One";font-size:16px;color:#6d0a1e;background:linear-gradient(180deg,#fff7c2,#ffd23f 55%,#e89a00);box-shadow:0 4px 0 #7a4a00,0 0 18px rgba(255,210,63,.8);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}
.jk .take small{font-family:"M PLUS Rounded 1c";font-weight:800;font-size:11px}
.jk .take:active{transform:translateY(3px)}
.jk .nHud .best{font-size:11px}
@container (max-height:420px){
.jk .paper{padding:28px 6px 6px;gap:1.4cqh}
.jk .lad span{font-size:12px;padding:2px 0 1px}.jk .lad span small{font-size:8px}
.jk .opp{grid-template-columns:32% 1fr}
.jk .who{gap:3px}
.jk .np{font-size:14px;padding:1px 8px}
.jk .tr{font-size:10.5px;padding:2px 6px;line-height:1.3}
.jk .bub{font-size:13px;min-height:2.3em;padding:3px 8px;border-width:2px}
.jk .bub::before{top:12px}
.jk .hs i{width:22px;height:22px}.jk .hs i svg{width:18px;height:18px}
.jk .arena{height:min(25cqh,34cqw);margin-top:6px}
.jk .call{font-size:min(7cqh,9cqw)}
}
@media (max-height:760px){.jk .hands .pill{height:54px}.jk .hands .pill svg{width:30px;height:30px}.jk .take{height:46px}}
</style>`)); }
const q=s=>st.querySelector(s);
const stage=()=>run?run.stage:0;
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine jk">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper">
      <div class="nHud"><span>ステージ<b data-stg>1</b>/5</span><span class="best">さいこう<b data-best>0</b>連勝</span></div>
      <div class="lad">${JK.LADDER.map((x,i)=>`<span>x${x}<small>${i+1}勝</small></span>`).join('')}</div>
      <div class="opp"><div class="face" data-facebox><img data-face></div>
        <div class="who"><div class="np" data-name></div><div class="tr" data-trait></div><div class="bub" data-bub></div><div class="hs" data-hs></div></div></div>
      <div class="arena"><div class="hd op" data-opp></div><div class="call" data-call>VS</div><div class="hd me" data-me></div></div>
    </div></div>`)}
    <div class="msg" data-msg></div>
    <div class="hands" data-hands>${JK.KEYS.map(k=>`<button class="pill mint" data-k="${k}">${HAND[k]}${NAME[k]}</button>`).join('')}</div>
    <div class="controls" style="margin-top:6px"><span data-betslot style="flex:1;display:flex"></span><button class="take" data-take style="display:none"></button><button class="sideBtn" data-how style="flex:.8">あそびかた<small>相手のクセ</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('janken',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el); bet.onchange=()=>upd();
  m.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>play(b.dataset.k));
  m.querySelector('[data-take]').onclick=()=>take(false);
  m.querySelector('[data-how]').onclick=()=>howTo('たい焼きじゃんけん',`相手のたい焼きには<b>クセ</b>があります。セリフとクセを読んで手をえらぼう。<br><br>
    ${Object.values(JK.OPP).map(o=>`<b>${o.name}</b>：${o.trait}`).join('<br>')}<br><br>
    勝つと次の相手へ。勝つほど倍率が上がります（${JK.LADDER.map(x=>'x'+x).join(' → ')}）。<br>負けると賭けたあんこはなくなります。<b>もらう</b>でいつでも終われます。あいこはもう一度。`);
  q('[data-best]').textContent=rec('janken','streak');
  meet(stage(),false); upd();
}
function upd(){
  const s=stage(), playing=!!run;
  q('[data-bet]').textContent=fmt(run?run.base:bet.get());
  q('[data-stg]').textContent=Math.min(5,s+1);
  q('.lad').querySelectorAll('span').forEach((e,i)=>e.className=i<s?'on':(i===s?'next':''));
  const tk=q('[data-take]'); tk.style.display=playing&&s>0?'':'none';
  if(playing&&s>0) tk.innerHTML=`もらう<small>${fmt(run.base*JK.LADDER[s-1])} あんこ</small>`;
  q('[data-betslot]').style.display=playing?'none':'flex';
  q('[data-how]').style.display=playing&&s>0?'none':'';
}
const hand=k=>HAND[k];
function setFace(kind,anim){ const o=JK.OPP[cur], fb=q('[data-facebox]'); q('[data-face]').src=IMG(o.face[kind]); fb.className='face'; void fb.offsetWidth; if(anim) fb.classList.add(anim); }
function say(html){ const b=q('[data-bub]'); b.innerHTML=html; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
function sayHint(){
  const L=LINES[cur];
  if(hintH){ const t=one(L.hint).split('{h}'); say(`${t[0]}${hand(hintH)}${NAME[hintH]}${t[1]}`); }
  else say(one(L.hint));
}
function drawHist(){
  const a=hist[cur]||[];
  q('[data-hs]').innerHTML=`前の手 ${a.length?a.map(k=>`<i>${hand(k)}</i>`).join(''):'<span style="opacity:.6">まだなし</span>'}`;
}
function resetArena(){
  for(const k of ['opp','me']){ const e=q(`[data-${k}]`); e.className=`hd ${k==='opp'?'op':'me'}`; e.innerHTML=`<span class="lb">${k==='opp'?JK.OPP[cur].name:'あなた'}</span><span class="q">?</span>`; }
  q('[data-call]').textContent='VS';
}
// 相手を出す（ステージが変わったときは横から入ってくる）
function meet(s,slide){
  cur=JK.stageOpp(s); const o=JK.OPP[cur];
  if(o.kind==='repeat'&&!lastOf[cur]){ lastOf[cur]=JK.KEYS[ri(3)]; hist[cur]=[lastOf[cur]]; }   // きまぐれちゃんは前の手が見えるところから
  q('[data-name]').textContent=o.name; q('[data-trait]').innerHTML=`クセ：<b>${o.trait}</b>`;
  hintH=JK.hint(cur); setFace('idle',slide?'in':''); sayHint(); drawHist(); resetArena();
  if(slide) Snd.tone(660,.08,'triangle',.05);
  setMsg(run?`${s+1}人目 ${o.name}。勝てば x${JK.LADDER[s]}`:'セリフとクセを読んで、手をえらんで勝負！');
}
function lock(b){ st.querySelectorAll('[data-k]').forEach(e=>e.disabled=b); const t=q('[data-take]'); if(t) t.disabled=b; }
async function play(k){
  if(busy) return; Snd.init(); Snd.click();
  if(!run){ const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; } run={base:b,stage:0}; q('[data-win]').textContent='0'; upd(); }
  busy=true; lock(true);
  const me=q('[data-me]'), op=q('[data-opp]'), call=q('[data-call]');
  resetArena();
  me.innerHTML=`<span class="lb">あなた</span>${hand('gu')}`; op.innerHTML=`<span class="lb">${JK.OPP[cur].name}</span>${hand('gu')}`;
  me.classList.add('shake'); op.classList.add('shake'); setFace('think','think'); setMsg('');
  for(const [t,f] of [['じゃん',520],['けん',620]]){ call.textContent=t; call.classList.remove('big'); void call.offsetWidth; call.classList.add('big'); Snd.voice(f); await sleep(480); }
  const o=JK.throwHand(cur,hintH,lastOf[cur]);
  lastOf[cur]=o; (hist[cur]=hist[cur]||[]).unshift(o); hist[cur].length=Math.min(3,hist[cur].length);
  me.classList.remove('shake'); op.classList.remove('shake');
  me.innerHTML=`<span class="lb">あなた</span>${hand(k)}`; op.innerHTML=`<span class="lb">${JK.OPP[cur].name}</span>${hand(o)}`;
  me.classList.add('show'); op.classList.add('show');
  call.textContent='ぽん！'; call.classList.remove('big'); void call.offsetWidth; call.classList.add('big'); Snd.voice(880); Snd.stop();
  await sleep(450); drawHist();
  const r=JK.judge(k,o), L=LINES[cur];
  if(r===0){
    call.textContent='あいこ'; setFace('idle','joy'); say(L.tie); Snd.reach();
    await sleep(900);
    hintH=JK.hint(cur); sayHint(); resetArena(); setMsg('あいこ！もう一度えらんでね');
    busy=false; lock(false); return;
  }
  if(r>0){
    me.classList.add('win'); op.classList.add('lose'); setFace('lose','hit'); say(one(L.lose)); call.textContent='かち！'; shake();
    run.stage++; const s=run.stage, w=run.base*JK.LADDER[s-1];
    q('[data-win]').textContent=fmt(w); upd();
    const nb=setRec('janken','streak',s); q('[data-best]').textContent=rec('janken','streak');
    if(s>=JK.LADDER.length){ await sleep(500); busy=false; await take(true); return; }
    celebrate(w*.3,run.base,me); banner(`${s}連勝！`,'gold small'); if(nb&&s>1) setTimeout(()=>banner('新記録！','gold small'),900);
    setMsg(`勝ち！ ${fmt(w)} あんこ。もらう？それとも次の相手と勝負？`,true);
    await sleep(1400);
    meet(s,true); setMsg(`次は ${JK.OPP[cur].name}（勝てば x${JK.LADDER[s]}）。やめるなら「もらう」`);
  } else {
    op.classList.add('win'); me.classList.add('lose'); setFace('win','joy'); say(one(L.win)); call.textContent='まけ'; Snd.lose(); shake(true);
    const s=run.stage; run=null; q('[data-win]').textContent='0';
    setMsg(s?`負け… ${s}連勝で終わり。賭けたあんこはなくなった`:'負け… 賭けたあんこはなくなった');
    upd(); await sleep(1600);
    meet(0,true);
  }
  busy=false; lock(false); upd();
}
async function take(full){
  if(busy||!run||run.stage<1) return; busy=true; lock(true);
  const s=run.stage, w=Math.floor(run.base*JK.LADDER[s-1]), b=run.base; run=null;
  gain(w); q('[data-win]').textContent=fmt(w);
  if(full){ setFace('lose','hit'); say('完敗じゃ… おぬし、やるのう'); celebrate(w,b,q('.paper')); banner('5連勝 制覇！','gold'); }
  else celebrate(w,b,q('[data-me]'));
  setMsg(full?`全員に勝った！ ${fmt(w)} あんこ！`:`${fmt(w)} あんこ もらった！`,true);
  upd(); await sleep(full?2400:1200);
  meet(0,true); busy=false; lock(false); upd();
}
function setMsg(t,hl){ const m=q('[data-msg]'); if(!m) return; m.textContent=t; m.classList.toggle('hl',!!hl); }
TI.add({id:'janken',area:'mini',name:'たい焼きじゃんけん',
  mount(s){ st=s; css(); run=null; busy=false; render(); },
  unmount(){ if(run&&run.stage>0) gain(Math.floor(run.base*JK.LADDER[run.stage-1])); run=null; },
  busy:()=>busy,
});
})();
