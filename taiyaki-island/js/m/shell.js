/* ゲームコーナー：たい焼き当て
   楽しさ：袋を目で追う集中と、「ここだ」が当たる気持ちよさ。当て続けるほど袋が増えて速くなり、倍率が伸びる。
   入れかえは本当にその通りに動く（ルールは js/logic/shell.js） */
(function(){
let st,bet,busy=false,phase='idle',run=null,pos=[],hit=0;
const HOST={idle:'t03',show:'t04',watch:'t28',win:'t15',lose:'t04',big:'t35'};
function css(){ if($('#shCss')) return; document.head.appendChild(h(`<style id="shCss">
.sh .paper{position:relative}
.sh .lad{position:absolute;top:32px;left:8px;right:8px;display:flex;gap:4px;justify-content:center;z-index:4}
.sh .lad span{flex:1;max-width:64px;text-align:center;font-family:"Dela Gothic One";font-size:clamp(12px,3.6cqw,16px);padding:4px 0 3px;border-radius:10px;background:#ecd8b0;color:#a07a40;box-shadow:inset 0 -3px 0 #d9b98a}
.sh .lad span small{display:block;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:9px;opacity:.8}
.sh .lad span.on{background:linear-gradient(180deg,#fff1b8,#ffc23a);color:#6d0a1e;box-shadow:inset 0 -3px 0 #d98a00,0 0 10px #ffd23f}
.sh .lad span.next{background:#fff;color:#c8102e;box-shadow:0 0 0 2px #c8102e;animation:pop .8s ease-in-out infinite}
.sh .host{position:absolute;left:6%;top:calc(32px + 46px);right:6%;display:flex;align-items:center;gap:8px;z-index:3}
.sh .host img{width:min(30cqh,34cqw);filter:drop-shadow(0 4px 4px #0004);animation:bob 1.3s ease-in-out infinite}
.sh .host.joy img{animation:oppJoy .5s ease-in-out 2}
.sh .host.hit img{animation:oppHit .6s ease-out both}
.sh .host .bub{position:relative;flex:1;background:#fff;border:3px solid #5a1e00;border-radius:16px;padding:8px 12px;font-family:"Dela Gothic One";font-size:clamp(14px,4.6cqw,20px);color:#5a1e00;box-shadow:0 4px 0 #5a1e0033}
.sh .host .bub::before{content:"";position:absolute;left:-14px;top:50%;margin-top:-8px;border:8px solid transparent;border-right-color:#5a1e00}
.sh .host .bub.pop{animation:pop .3s}
@keyframes oppHit{20%{transform:translateX(-10px) rotate(-12deg)}40%{transform:translateX(10px) rotate(8deg)}100%{transform:rotate(-6deg) translateY(6px)}}
@keyframes oppJoy{50%{transform:translateY(-18%) scale(1.08)}}
.sh .cup{position:absolute;bottom:23%;width:var(--bw);aspect-ratio:.8;translate:-50% 0;z-index:2}
.sh .cup .ty{position:absolute;left:4%;bottom:4%;width:92%;opacity:0}
.sh .cup.show .ty{opacity:1}
.sh .cup.drop .ty{animation:tyDrop .55s cubic-bezier(.5,0,.8,1)}
@keyframes tyDrop{from{transform:translateY(-220%) rotate(-30deg)}}
.sh .bag{position:absolute;inset:0;border-radius:10px 10px 14px 14px;transition:transform .35s cubic-bezier(.3,1.4,.5,1);
  background:linear-gradient(90deg,#b98a4e 0%,#d9ac6c 30%,#e8c288 55%,#c99a5a 80%,#a87a3e 100%);box-shadow:0 6px 0 #6a4a1e,0 10px 16px rgba(60,30,0,.35),inset 0 -8px 0 rgba(0,0,0,.08)}
.sh .bag::before{content:"";position:absolute;left:0;right:0;top:0;height:16%;border-radius:10px 10px 0 0;background:repeating-linear-gradient(90deg,#c99a5a 0 8px,#b5854a 8px 10px);box-shadow:0 3px 0 rgba(0,0,0,.12)}
.sh .bag img{position:absolute;left:22%;top:32%;width:56%;filter:sepia(1) saturate(2.5) hue-rotate(-20deg) brightness(.55) contrast(1.4);opacity:.55;mix-blend-mode:multiply}
.sh .bag span{position:absolute;left:0;right:0;bottom:8%;text-align:center;font-family:"Dela Gothic One";font-size:clamp(10px,3cqw,14px);color:#6a3a0a;opacity:.7;letter-spacing:1px}
.sh .cup.lift .bag{transform:translateY(-70%) rotate(-6deg)}
.sh .cup.pickable{cursor:pointer}.sh .cup.pickable .bag{animation:wob 1s ease-in-out infinite}
.sh .cup.pickable:nth-child(odd) .bag{animation-delay:.25s}
@keyframes wob{50%{transform:translateY(-6px)}}
.sh .cup.pickable:hover .bag{box-shadow:0 6px 0 #6a4a1e,0 0 0 3px #ffd23f}
.sh .cup.right .bag{box-shadow:0 6px 0 #6a4a1e,0 0 28px #ffd23f}
.sh .cup.right .ty{filter:drop-shadow(0 0 10px #ffd23f)}
.sh .cup.wrong{filter:grayscale(.6) brightness(.8)}
.sh .cup.in{animation:cupIn .45s cubic-bezier(.2,1.6,.4,1)}
@keyframes cupIn{from{opacity:0;transform:translateY(-60%)}}
.sh .steam{position:absolute;left:50%;top:-10%;width:60%;translate:-50% 0;height:40%;pointer-events:none}
.sh .steam i{position:absolute;bottom:0;width:22%;height:100%;border-radius:50%;background:radial-gradient(circle,#ffffffcc,#fff0 70%);animation:steam 1.4s ease-out infinite}
.sh .steam i:nth-child(1){left:10%}.sh .steam i:nth-child(2){left:40%;animation-delay:.4s}.sh .steam i:nth-child(3){left:70%;animation-delay:.8s}
@keyframes steam{from{transform:translateY(40%) scale(.6);opacity:0}30%{opacity:1}to{transform:translateY(-80%) scale(1.3);opacity:0}}
.sh .shelf{position:absolute;left:0;right:0;bottom:0;height:24%;background:linear-gradient(180deg,#e8a84e 0,#c98a3e 10%,#b5743a 11%,#9a5e2a 100%);box-shadow:0 -4px 0 #6a3a0a inset}
.sh .shelf::before{content:"";position:absolute;left:0;right:0;top:0;height:12px;background:linear-gradient(180deg,#f4c47a,#d99a4a);box-shadow:0 4px 6px #0003}
.sh .shelf::after{content:"";position:absolute;inset:18px 0 0;background:repeating-linear-gradient(90deg,transparent 0 46px,#0000001a 46px 48px)}
.sh .sign{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);z-index:3;padding:3px 14px;border-radius:8px;background:#fff6e2;box-shadow:0 0 0 3px #6a3a0a,0 3px 0 4px #3a1e08;font-family:"Dela Gothic One";font-size:13px;color:#c8102e;white-space:nowrap;letter-spacing:2px}
.sh .spd{position:absolute;left:50%;bottom:calc(24% + var(--bw)*1.25 + 14px);translate:-50% 0;z-index:3;font-family:"Dela Gothic One";font-size:13px;color:#fff;background:#c8102e;border-radius:10px;padding:2px 10px;opacity:0;transition:opacity .2s}
.sh .spd.on{opacity:1;animation:blink .3s steps(2) infinite}
.sh .take{flex:1.2;height:56px;border:none;border-radius:16px;font-family:"Dela Gothic One";font-size:16px;color:#6d0a1e;background:linear-gradient(180deg,#fff7c2,#ffd23f 55%,#e89a00);box-shadow:0 4px 0 #7a4a00,0 0 18px rgba(255,210,63,.8);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}
.sh .take small{font-family:"M PLUS Rounded 1c";font-weight:800;font-size:11px}
.sh .take:active{transform:translateY(3px)}
@container (max-height:440px){.sh .host{top:calc(30px + 42px)}.sh .host img{width:min(22cqh,26cqw)}.sh .host .bub{padding:5px 10px;font-size:14px;border-width:2px}}
.sh .controls{justify-content:center}
</style>`)); }
const q=s=>st.querySelector(s);
const R=()=>SH.ROUNDS;
function say(face,t,anim){ const hb=q('[data-host]'); q('[data-face]').src=IMG(HOST[face]||face); const b=q('[data-bub]'); b.textContent=t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); hb.className='host'; void hb.offsetWidth; if(anim) hb.classList.add(anim); }
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
const slotX=(p,n)=>((p+.5)/n*100);
function bags(n,anim){
  const pp=q('.paper'); st.querySelectorAll('.cup').forEach(c=>c.remove());
  pp.style.setProperty('--bw',`min(${n<=3?27:n===4?21:17}%,${n<=3?36:30}cqh)`);
  pos=[]; for(let i=0;i<n;i++){ pos.push(i);
    const c=h(`<div class="cup ${anim?'in':''}" data-i="${i}" style="left:${slotX(i,n)}%;animation-delay:${i*.08}s"><img class="ty" src="${IMG('t04')}"><div class="bag"><img src="${IMG('t00')}"><span>たいやき</span></div></div>`);
    c.onclick=()=>pick(i); pp.insertBefore(c,q('.shelf')); }
}
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine sh">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper">
      <div class="nHud"><span>ラウンド<b data-rd>1</b>/5</span><span style="font-size:11px">さいこう<b data-best>0</b></span></div>
      <div class="lad">${R().map((r,i)=>`<span>x${r.mult}<small>${i+1}回目</small></span>`).join('')}</div>
      <div class="host" data-host><img data-face src="${IMG('t03')}"><div class="bub" data-bub></div></div>
      <div class="spd" data-spd>はやい！</div>
      <div class="shelf"></div><div class="sign">たい焼き当て</div>
    </div></div>`)}
    <div class="msg" data-msg></div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="take" data-take style="display:none"></button><button class="bigBtn" data-go><img src="${IMG('t04')}"><span data-gol>START</span></button><button class="sideBtn" data-how>あそびかた<small>倍率</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('shell',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el); bet.onchange=()=>upd();
  m.querySelector('[data-go]').onclick=go;
  m.querySelector('[data-take]').onclick=()=>take(false);
  m.querySelector('[data-how]').onclick=()=>howTo('たい焼き当て',`店主がたい焼きを紙袋に入れて、袋をまぜます。<b>どの袋に入っているか</b>当ててください。袋は本当にその通りに動いています。<br><br>
    当てるたびに「もらう」か「つぎへ」を選べます。つぎへ進むと袋が増えて速くなり、倍率が上がります。<br>${R().map((r,i)=>`${i+1}回目：袋${r.bags}つ　x${r.mult}`).join('<br>')}<br><br>外れると賭けたあんこはなくなります。`);
  q('[data-best]').textContent=rec('shell','round');
  bags(3,false); idle();
}
function upd(){
  const r=run?run.r:0;
  q('[data-bet]').textContent=fmt(run?run.base:bet.get());
  q('[data-rd]').textContent=Math.min(5,r+1);
  q('.lad').querySelectorAll('span').forEach((e,i)=>e.className=i<r?'on':(i===r&&run?'next':''));
  const tk=q('[data-take]'), choice=phase==='choice';
  tk.style.display=choice?'':'none'; if(choice) tk.innerHTML=`もらう<small>${fmt(Math.floor(run.base*R()[r-1].mult))} あんこ</small>`;
  q('[data-betslot]').style.display=run?'none':'flex'; q('[data-how]').style.display=run?'none':'';
  q('[data-gol]').textContent=choice?'つぎへ':'START';
  q('[data-go]').disabled=!(phase==='idle'||phase==='choice');
}
function idle(){ phase='idle'; say('idle','いらっしゃい！ どの袋か当ててごらん'); setMsg('BETして START'); upd(); }
const wait=ms=>sleep(ms);
// 1回の入れかえ。袋は弧をえがいてすれちがう
async function swap(s,n){
  const ca=[...st.querySelectorAll('.cup')].find(c=>pos[+c.dataset.i]===s.a), cb=[...st.querySelectorAll('.cup')].find(c=>pos[+c.dataset.i]===s.b);
  const xa=slotX(s.a,n), xb=slotX(s.b,n), mid=(xa+xb)/2, d=s.ms;
  const o={duration:d,easing:'ease-in-out'};
  if(s.fake){
    const k=(xb-xa)*.35;
    ca.animate([{left:xa+'%'},{left:xa+k+'%'},{left:xa+'%'}],o); cb.animate([{left:xb+'%'},{left:xb-k+'%'},{left:xb+'%'}],o);
    Snd.tone(300,.05,'triangle',.03); await wait(d+30); return;
  }
  ca.animate([{left:xa+'%',transform:'translateY(0) scale(1)'},{left:mid+'%',transform:'translateY(-28%) scale(1.06)',offset:.5},{left:xb+'%',transform:'translateY(0) scale(1)'}],o);
  cb.animate([{left:xb+'%',transform:'translateY(0) scale(1)'},{left:mid+'%',transform:'translateY(6%) scale(.94)',offset:.5},{left:xa+'%',transform:'translateY(0) scale(1)'}],o);
  ca.style.zIndex=3; cb.style.zIndex=2;
  pos[+ca.dataset.i]=s.b; pos[+cb.dataset.i]=s.a;
  Snd.tick(); await wait(d*.55); ca.style.left=xb+'%'; cb.style.left=xa+'%'; await wait(d*.45+25);
}
async function go(){
  if(busy) return; Snd.init();
  if(phase==='idle'){ const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; } run={base:b,r:0}; q('[data-win]').textContent='0'; }
  else if(phase!=='choice') return;
  busy=true; phase='shuffle'; upd(); Snd.click();
  const r=run.r, RD=R()[r], n=RD.bags;
  if(n!==st.querySelectorAll('.cup').length || r>0){ bags(n,true); await wait(500); }
  // 店主がたい焼きを入れる
  setMsg('袋をよーく見て！'); hit=ri(n); const cups=[...st.querySelectorAll('.cup')];
  say('show', r?`${r+1}回目！ こんどは袋${n}つだよ`:'このたい焼きを入れるよ。よーく見てな！');
  cups[hit].classList.add('lift'); await wait(380);
  cups[hit].classList.add('show','drop'); Snd.tone(700,.08,'triangle',.06); await wait(800);
  cups[hit].classList.remove('lift'); await wait(450); cups[hit].classList.remove('show','drop');
  setMsg('目をはなさないで！');
  const steps=SH.plan(r);
  say('watch','それっ！');
  for(let i=0;i<steps.length;i++){
    if(i===Math.floor(steps.length*.6)) q('[data-spd]').classList.add('on');
    await swap(steps[i],n);
  }
  q('[data-spd]').classList.remove('on');
  hit=pos[hit];   // 当たりの袋がいまいる位置
  phase='pick'; busy=false; upd();
  say('idle','さあ、どーれだ？'); setMsg('たい焼きが入っている袋をタップ！',true);
  st.querySelectorAll('.cup').forEach(c=>c.classList.add('pickable'));
}
async function pick(i){
  if(phase!=='pick') return; phase='reveal'; busy=true; Snd.click(); upd();
  const cups=[...st.querySelectorAll('.cup')], n=cups.length;
  cups.forEach(c=>c.classList.remove('pickable'));
  const chosen=cups[i], p=pos[i];
  say('watch','どれどれ…'); Snd.drum(8,.06); await wait(600);
  const ok=p===hit;
  if(ok) chosen.classList.add('show');
  chosen.classList.add('lift'); await wait(380);
  const right=cups.find(c=>pos[+c.dataset.i]===hit);
  if(ok){
    chosen.classList.add('right'); chosen.appendChild(h(`<div class="steam"><i></i><i></i><i></i></div>`));
    run.r++; const r=run.r, w=Math.floor(run.base*R()[r-1].mult);
    q('[data-win]').textContent=fmt(w);
    const nb=setRec('shell','round',r); q('[data-best]').textContent=rec('shell','round');
    if(r>=R().length){ busy=false; await take(true); return; }
    say('win',r>=3?'うそだろ…見えてるのか！？':'やるなあ！','hit'); celebrate(w*.3,run.base,chosen);
    banner(r>1?`${r}回 連続あたり！`:'あたり！','gold small'); if(nb&&r>1) setTimeout(()=>banner('新記録！','gold small'),900);
    phase='choice'; busy=false; upd();
    setMsg(`あたり！ もらう？ つぎ（袋${R()[r].bags}つ）に当てれば x${R()[r].mult}`,true);
  } else {
    chosen.classList.add('wrong'); Snd.lose(); await wait(350);
    right.classList.add('show','lift','right'); say('lose','ざんねん！ こっちでした','joy'); shake();
    const r=run.r; run=null; q('[data-win]').textContent='0';
    setMsg(r?`ざんねん… ${r}回で終わり。賭けたあんこはなくなった`:'ざんねん… 賭けたあんこはなくなった');
    await wait(1800); busy=false; bags(3,true); idle();
  }
}
async function take(full){
  if(!run||run.r<1||busy) return; busy=true;
  const r=run.r, b=run.base, w=Math.floor(b*R()[r-1].mult); run=null; phase='done'; upd();
  gain(w); q('[data-win]').textContent=fmt(w);
  if(full){ say('big','ま、まいった…ぜんぶ当てられた！','hit'); celebrate(w,b,q('.paper')); banner('5回 全部当てた！','gold'); }
  else { say('idle','またおいで！'); celebrate(w,b,q('[data-take]')); }
  setMsg(full?`全部当てた！ ${fmt(w)} あんこ！`:`${fmt(w)} あんこ もらった！`,true);
  await wait(full?2400:1300); busy=false; bags(3,true); idle();
}
TI.add({id:'shell',area:'mini',name:'たい焼き当て',
  mount(s){ st=s; css(); busy=false; run=null; render(); },
  unmount(){ if(run&&run.r>0&&phase==='choice') gain(Math.floor(run.base*R()[run.r-1].mult)); run=null; },
  busy:()=>busy||phase==='pick',
});
})();
