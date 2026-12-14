/* ゲームコーナー：たい焼きストッパー
   楽しさ：ぐるぐる回る光を止めて、ゆっくりになっていく光が「チャンス」の前で止まるかを見守る。
   チャンスに入ると x4 から、止めるたびに x8→x20→x50 と上がっていく。ルールは js/logic/stopper.js */
(function(){
let st,bet,busy=false,phase='idle',pos=0,timer=0,curBet=0,step=0,pressed=null;
const HOST={idle:'t02',ree:'t09',joy:'t04',big:'t03',sad:'t15',hmm:'t28'};
const label=c=>c==='ch'?'チャンス':c==='up'?'UP':c==='end'?'おわり':c?'x'+c:'';
function css(){ if($('#spCss')) return; document.head.appendChild(h(`<style id="spCss">
.sp .paper{display:flex;align-items:center;justify-content:center;padding:28px 6px 6px}
.sp .ring{--rs:min(100cqw - 12px,100cqh - 40px);position:relative;flex:none;width:var(--rs);height:var(--rs)}
.sp .ring::before{content:"";position:absolute;inset:6%;border-radius:50%;background:radial-gradient(circle,#fff8e6 0 52%,#f1d7a6 53% 60%,#c98a3e 61% 64%,transparent 65%)}
.sp .sc{position:absolute;width:13.5%;aspect-ratio:1;margin:-6.75% 0 0 -6.75%;border-radius:50%;display:flex;align-items:center;justify-content:center;
  background:radial-gradient(circle at 40% 35%,#fff,#e8d4ac);box-shadow:0 0 0 2px #8a4b0f,0 3px 0 #5a2a08;font-family:"Dela Gothic One";font-size:min(11px,2.8cqmin);color:#8a4b0f;line-height:1;text-align:center;transition:transform .08s}
.sp .sc img{width:62%;opacity:.35}
.sp .sc.v1{background:radial-gradient(circle at 40% 35%,#fff,#ffe9a8)}
.sp .sc.v2{background:radial-gradient(circle at 40% 35%,#e2ffe9,#7fe0a6);color:#0b3322}
.sp .sc.v5{background:radial-gradient(circle at 40% 35%,#e0ecff,#6a9aff);color:#0b1f5a}
.sp .sc.vch{background:radial-gradient(circle at 40% 35%,#fff,#ffd23f 50%,#ff6a3a);color:#6d0a1e;font-size:min(9px,2.3cqmin);box-shadow:0 0 0 2px #c8102e,0 0 10px #ffb02a,0 3px 0 #5a2a08;animation:lamp .6s steps(1) infinite}
.sp .sc.vup{background:radial-gradient(circle at 40% 35%,#fff,#ffd23f 50%,#ff6a3a);color:#6d0a1e}
.sp .sc.vend{background:radial-gradient(circle at 40% 35%,#eee,#a8a8b8);color:#3a3a4a;font-size:min(9px,2.3cqmin)}
.sp .sc.on{transform:scale(1.22);box-shadow:0 0 0 3px #fff,0 0 14px 4px #ff2b8a,0 0 26px 8px #ffd23f;z-index:2;filter:brightness(1.15)}
.sp .sc.hit{animation:spHit .25s ease-in-out 6}
@keyframes spHit{50%{transform:scale(1.35)}}
.sp .ctr{position:absolute;left:24%;top:24%;width:52%;height:52%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center}
.sp .ctr img{width:46%;filter:drop-shadow(0 3px 3px #0004);animation:bob 1.3s ease-in-out infinite}
.sp .ctr.ree img{animation:shk .12s linear infinite}.sp .ctr.joy img{animation:gpJoy .45s ease-in-out 3}.sp .ctr.sad img{animation:none;transform:rotate(-8deg)}
@keyframes shk{50%{transform:translateX(3px) rotate(3deg)}}@keyframes gpJoy{50%{transform:translateY(-16%) rotate(-6deg)}}
.sp .ctr .t{font-family:"Dela Gothic One";font-size:min(13px,3.4cqmin);color:#8a4b0f;line-height:1.25;min-height:2.5em}
.sp .ctr .big{font-family:"Dela Gothic One";font-size:min(30px,8cqmin);color:#c8102e;line-height:1;-webkit-text-stroke:1px #fff;paint-order:stroke}
.sp .lad{display:flex;gap:3px}
.sp .lad span{font-family:"Dela Gothic One";font-size:min(11px,2.8cqmin);padding:1px 5px;border-radius:6px;background:#e8d4ac;color:#8a4b0f}
.sp .lad span.on{background:#c8102e;color:#fff;box-shadow:0 0 8px #ff6a3a;animation:pop .3s}
.sp .lad span.done{background:#ffd23f;color:#6d0a1e}
.sp.chance .ring::before{background:radial-gradient(circle,#fff3d6 0 52%,#ffd23f 53% 60%,#c8102e 61% 64%,transparent 65%)}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function say(face,t,anim){ q('.ctr img').src=IMG(HOST[face]||face); q('[data-t]').textContent=t; q('.ctr').className='ctr'+(anim?' '+anim:''); }
function cells(arr){ const r=q('.ring'); r.querySelectorAll('.sc').forEach(e=>e.remove());
  arr.forEach((v,i)=>{ const a=(i/arr.length)*Math.PI*2-Math.PI/2, x=50+43*Math.cos(a), y=50+43*Math.sin(a);
    r.appendChild(h(`<div class="sc v${v}" data-i="${i}" style="left:${x}%;top:${y}%">${v===0?`<img src="${IMG('t00')}">`:label(v)}</div>`)); }); }
function light(i){ st.querySelectorAll('.sp .sc.on').forEach(e=>e.classList.remove('on')); q(`.sc[data-i="${i}"]`)?.classList.add('on'); }
function ladder(){ const l=q('[data-lad]'); l.innerHTML=SP.LADDER.map((m,i)=>`<span class="${i===step?'on':i<step?'done':''}">x${m}</span>`).join(''); l.style.visibility=phase==='chance'?'':'hidden'; }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine sp">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper">
      <div class="nHud c"><span>たい焼きストッパー</span></div>
      <div class="ring"><div class="ctr"><img src="${IMG('t02')}"><div class="t" data-t>光を止めてね！<br>チャンスで大きくなるよ</div><div class="big" data-big></div><div class="lad" data-lad></div></div></div>
    </div></div>`)}
    <div class="msg" data-msg>BETして START</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t02')}"><span>START</span></button><button class="sideBtn" data-how>あそびかた<small>チャンスのこと</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('stopper',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onpointerdown=e=>{ e.preventDefault(); press(); };
  m.querySelector('[data-how]').onclick=()=>howTo('たい焼きストッパー',`STARTで光が回り出します。<b>STOP</b>を押すと、光は少しすべってから止まります。止まったマスの倍率で、あんこがもらえます。<br><b>チャンス</b>に止まると x${SP.LADDER[0]} からチャンスが始まります。もう一度光を止めて「UP」なら ${SP.LADDER.slice(1).map(x=>'x'+x).join('→')} と上がり、「おわり」ならそこまでの倍率をもらえます。`);
  cells(SP.RING); light(pos); ladder(); q('[data-bet]').textContent=fmt(bet.get());
}
function run(arr){ clearInterval(timer); timer=setInterval(()=>{ pos=(pos+1)%arr.length; light(pos); Snd.tone(1200,.02,'square',.015); },46); }
async function slideTo(arr){ clearInterval(timer); const r=SP.land(pos); const n=r.slide;
  for(let k=1;k<=n;k++){ pos=(pos+1)%arr.length; light(pos); Snd.tick(); const left=n-k;
    if(left===3&&arr[(pos+3)%arr.length]===('ch')||left===2&&['ch','up'].includes(arr[(pos+2)%arr.length])) say('ree','とまれ…！','ree');
    await sleep(46+Math.pow(k/n,2.4)*330); }
  return arr[pos]; }
function press(){ if(pressed){ const f=pressed; pressed=null; f(); return; } if(!busy) start(); }
const waitPress=label=>{ q('[data-go] span').textContent=label; return new Promise(r=>pressed=r); };
async function start(){
  Snd.init(); const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; curBet=b; bet.el.disabled=true; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0'; q('[data-big]').textContent='';
  phase='main'; step=0; st.querySelector('.sp').classList.remove('chance'); cells(SP.RING); ladder();
  say('idle','回ってる回ってる…いまだ！'); setMsg('STOPで止める',true); run(SP.RING);
  await waitPress('STOP'); q('[data-go]').disabled=true; Snd.stop();
  let c=await slideTo(SP.RING); q(`.sc[data-i="${pos}"]`).classList.add('hit');
  let mult=0;
  if(c==='ch'){ mult=await chance(); }
  else { mult=c; await sleep(300); }
  const w=Math.floor(curBet*mult); gain(w); q('[data-win]').textContent=fmt(w); q('[data-big]').textContent=mult?'x'+mult:'';
  if(mult>=10){ celebrate(w,curBet,q('.ring')); say('big',`x${mult}！ やったな！`,'joy'); }
  else if(mult>1){ celebrate(w,curBet,q('.ring')); say('joy',`x${mult}！ いいね`,'joy'); }
  else if(mult===1){ Snd.coin(); say('idle','x1。もとどおり！'); }
  else { Snd.lose(); const near=[-1,1,-2,2].map(d=>SP.RING[(pos+d+24)%24]).some(v=>v==='ch'||v>=5); say('sad',near?'あ〜っ、おしい！ となりが大きかった':'はずれ…つぎこそ','sad'); }
  setMsg(mult?`x${mult}！ ${fmt(w)} あんこ`:'はずれ…もう一回',mult>0);
  if(mult>=8&&setRec('stopper','best',mult)) setTimeout(()=>banner('新記録！','gold small'),1300);
  phase='idle'; busy=false; q('[data-go]').disabled=false; q('[data-go] span').textContent='START'; bet.el.disabled=false;
}
async function chance(){
  flash('#ffd23f'); banner('チャンス！','gold'); Snd.big(); q('.cab').classList.add('hot'); await sleep(1200); q('.cab').classList.remove('hot');
  phase='chance'; step=0; st.querySelector('.sp').classList.add('chance'); cells(SP.CH_RING); pos=ri(24); light(pos); ladder();
  q('[data-big]').textContent='x'+SP.LADDER[0];
  for(;;){
    say('ree',`いま x${SP.LADDER[step]}！ UPで x${SP.LADDER[step+1]}`); setMsg('STOPで止める（UPなら倍率アップ）',true);
    q('[data-go]').disabled=false; run(SP.CH_RING); await waitPress('STOP'); q('[data-go]').disabled=true; Snd.stop();
    const c=await slideTo(SP.CH_RING), r=SP.chance(step,c); q(`.sc[data-i="${pos}"]`).classList.add('hit');
    if(c==='up'){ step=r.step; ladder(); q('[data-big]').textContent='x'+SP.LADDER[step]; Snd.win(); flash(); banner(`x${SP.LADDER[step]}！`,'gold small'); burst(...Object.values(centerOf(q('.ctr'))),10); await sleep(900); }
    else { Snd.stop(); await sleep(500); }
    if(r.end) break;
  }
  return SP.LADDER[step];
}
TI.add({id:'stopper',area:'mini',name:'たい焼きストッパー',
  mount(s){ st=s; css(); busy=false; pressed=null; phase='idle'; render(); },
  unmount(){ clearInterval(timer); pressed=null; },
  busy:()=>busy,
});
})();
