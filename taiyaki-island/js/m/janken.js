/* ゲームコーナー：たい焼きじゃんけん
   勝つと賭けたあんこが2倍。続けて勝つほど倍になり、5連勝で32倍。いつでも「もらう」で終われる */
(function(){
const HAND={
  gu:`<svg viewBox="0 0 100 100"><g fill="#ffe2bd" stroke="#5a1e00" stroke-width="4" stroke-linejoin="round"><circle cx="30" cy="40" r="11"/><circle cx="45" cy="35" r="11"/><circle cx="60" cy="35" r="11"/><circle cx="74" cy="40" r="10"/><path d="M19 46h66v16c0 18-14 26-33 26s-33-8-33-26z"/><path d="M22 58c6-8 18-8 24-2" fill="none"/></g></svg>`,
  choki:`<svg viewBox="0 0 100 100"><g fill="#ffe2bd" stroke="#5a1e00" stroke-width="4" stroke-linejoin="round"><rect x="30" y="8" width="15" height="48" rx="7.5" transform="rotate(-14 37 50)"/><rect x="55" y="8" width="15" height="48" rx="7.5" transform="rotate(14 62 50)"/><circle cx="66" cy="58" r="10"/><circle cx="76" cy="64" r="9"/><path d="M22 54h52v12c0 16-12 24-27 24s-27-8-27-24z"/><path d="M25 66c6-7 16-7 21-1" fill="none"/></g></svg>`,
  pa:`<svg viewBox="0 0 100 100"><g fill="#ffe2bd" stroke="#5a1e00" stroke-width="4" stroke-linejoin="round"><rect x="27" y="14" width="12" height="40" rx="6" transform="rotate(-12 33 50)"/><rect x="40" y="6" width="12" height="46" rx="6" transform="rotate(-3 46 50)"/><rect x="53" y="7" width="12" height="45" rx="6" transform="rotate(5 59 50)"/><rect x="65" y="16" width="11" height="38" rx="5.5" transform="rotate(14 70 50)"/><rect x="8" y="44" width="12" height="32" rx="6" transform="rotate(-48 14 60)"/><path d="M22 48h58v14c0 18-13 28-29 28s-29-10-29-28z"/></g></svg>`,
};
const NAME={gu:'グー',choki:'チョキ',pa:'パー'}, KEYS=['gu','choki','pa'];
const BEAT={gu:'choki',choki:'pa',pa:'gu'};
const LADDER=[2,4,8,16,32];
let st,bet,pot=0,streak=0,busy=false,base=0;
function css(){ if($('#jkCss')) return; document.head.appendChild(h(`<style id="jkCss">
.jk .paper{height:clamp(220px,40vh,290px);display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:10px 8px}
.jk .opp{display:flex;align-items:center;gap:8px;width:100%;justify-content:center}
.jk .opp img{width:clamp(80px,15vh,110px);filter:drop-shadow(0 4px 4px #0004);animation:bob 1.2s ease-in-out infinite}
.jk .bub{position:relative;background:#fff;border:3px solid #5a1e00;border-radius:16px;padding:6px 12px;font-family:"Dela Gothic One";font-size:18px;color:#5a1e00;white-space:nowrap}
.jk .bub::before{content:"";position:absolute;left:-12px;top:50%;margin-top:-8px;border:8px solid transparent;border-right-color:#5a1e00}
.jk .vs{display:flex;align-items:center;justify-content:center;gap:10px;width:100%}
.jk .slotH{width:clamp(78px,13vh,96px);aspect-ratio:1;border-radius:18px;background:#fff8ea;box-shadow:inset 0 0 0 3px #e2b46a,0 3px 0 #c98a2a;display:flex;align-items:center;justify-content:center;position:relative}
.jk .slotH svg{width:84%;height:84%}
.jk .slotH .who{position:absolute;bottom:-18px;font-size:10px;font-weight:800;color:#8a4b0f;white-space:nowrap}
.jk .slotH.win{box-shadow:inset 0 0 0 4px #ffd23f,0 0 18px #ffd23f;animation:pop .5s infinite}
.jk .slotH.lose{filter:grayscale(.7);opacity:.6}
.jk .vsT{font-family:"Dela Gothic One";font-size:26px;color:#c8102e;-webkit-text-stroke:1px #fff;paint-order:stroke}
.jk .lad{display:flex;gap:6px;justify-content:center;margin-top:20px}
.jk .lad span{font-family:"Dela Gothic One";font-size:13px;padding:3px 8px;border-radius:10px;background:#e9d3a8;color:#a07a40}
.jk .lad span.on{background:linear-gradient(180deg,#fff1b8,#ffc23a);color:#6d0a1e;box-shadow:0 0 10px #ffd23f}
.jk .lad span.next{outline:2px dashed #c8102e;color:#c8102e}
.jk .pill svg{width:34px;height:34px}
.jk .potBox{display:none}
</style>`)); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine jk">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper">
      <div class="opp"><img data-face src="${IMG('t03')}"><div class="bub" data-bub>勝負だ！</div></div>
      <div class="vs"><div class="slotH" data-opp><span class="who">たい焼き大将</span></div><div class="vsT">VS</div><div class="slotH" data-me><span class="who">あなた</span></div></div>
      <div class="lad">${LADDER.map(x=>`<span>x${x}</span>`).join('')}</div>
    </div></div>`)}
    <div class="msg" data-msg>手をえらんで勝負！</div>
    <div class="pills" data-hands>${KEYS.map(k=>`<button class="pill mint" data-k="${k}">${HAND[k]}${NAME[k]}</button>`).join('')}</div>
    <div class="controls" style="margin-top:6px"><span data-betslot style="flex:1;display:flex"></span><button class="sideBtn on" data-take style="display:none">もらう<small data-takev></small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('janken',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>play(b.dataset.k));
  m.querySelector('[data-take]').onclick=take;
  upd();
}
const q=s=>st.querySelector(s);
function upd(){
  q('[data-bet]').textContent=fmt(base||bet.get());
  q('[data-take]').style.display=pot>0?'':'none'; q('[data-betslot]').style.display=pot>0?'none':'flex';
  q('[data-takev]').textContent=pot>0?`${fmt(pot)} あんこ`:'';
  q('.lad').querySelectorAll('span').forEach((s,i)=>{ s.className=i<streak?'on':(pot>0&&i===streak?'next':''); });
}
function setFace(k,bub){ q('[data-face]').src=IMG(k); if(bub) q('[data-bub]').textContent=bub; }
async function play(k){
  if(busy) return; Snd.click();
  if(pot===0){ const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; } base=b; pot=b; q('[data-win]').textContent='0'; }
  busy=true; st.querySelectorAll('[data-k]').forEach(b=>b.disabled=true); q('[data-take]').disabled=true;
  const me=q('[data-me]'), op=q('[data-opp]'); [me,op].forEach(e=>e.classList.remove('win','lose'));
  me.innerHTML=HAND[k]+'<span class="who">あなた</span>';
  setFace('t28','じゃん…'); setMsg('');
  for(let i=0;i<9;i++){ op.innerHTML=HAND[KEYS[i%3]]+'<span class="who">たい焼き大将</span>'; Snd.tick(); await sleep(70+i*12); if(i===4) q('[data-bub]').textContent='けん…'; }
  const o=KEYS[ri(3)]; op.innerHTML=HAND[o]+'<span class="who">たい焼き大将</span>'; q('[data-bub]').textContent='ぽん！'; Snd.stop();
  await sleep(350);
  if(o===k){ setFace('t10','あいこでしょ！'); setMsg('あいこ！もう一度えらんでね'); Snd.reach(); }
  else if(BEAT[k]===o){
    me.classList.add('win'); op.classList.add('lose'); streak++; pot*=2; setFace('t15','まいった…');
    if(streak>=LADDER.length){ busy=false; upd(); await take(true); return; }
    celebrate(0,1,me); setMsg(`かった！ ${fmt(pot)} あんこ。もらう？それとも続ける？`,true); banner(`${streak}連勝`, 'gold small');
  } else {
    op.classList.add('win'); me.classList.add('lose'); setFace('t04','わはは！'); Snd.lose(); shake();
    setMsg(streak?`まけ… ${streak}連勝で終わり`:'まけ…'); pot=0; streak=0; base=0;
  }
  busy=false; st.querySelectorAll('[data-k]').forEach(b=>b.disabled=false); q('[data-take]').disabled=false; upd();
}
async function take(full){
  if(busy||pot<=0) return; const w=pot, b=base;
  gain(w); q('[data-win]').textContent=fmt(w); celebrate(w,b,q('.paper'));
  if(full) setFace('t39','おみごと！');
  setMsg(full?`5連勝！ ${fmt(w)} あんこ！`:`${fmt(w)} あんこ もらった！`,true);
  pot=0; streak=0; base=0; upd();
}
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
TI.add({id:'janken',area:'mini',name:'たい焼きじゃんけん',
  mount(s){ st=s; css(); pot=0; streak=0; base=0; busy=false; render(); },
  unmount(){ if(pot>0){ gain(pot); pot=0; } },
  busy:()=>busy,
});
})();
