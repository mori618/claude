/* ゲームコーナー：どっちの袋
   楽しさ：袋を目で追う集中と、「自分の目を信じるか」の賭け。1つに絞れば x2.7、2つ選べば x1.35。
   入れかえは本当にその通りに動く（ルールは js/logic/shell.js） */
(function(){
let st,bet,busy=false,phase='idle',pos=[],hit=0,sel=[],curBet=0;
const HOST={idle:'t03',show:'t04',watch:'t28',win:'t15',lose:'t04',big:'t35'};
function css(){ if($('#shCss')) return; document.head.appendChild(h(`<style id="shCss">
.sh .paper{position:relative}
.sh .lad{position:absolute;top:32px;left:8px;right:8px;display:flex;gap:4px;justify-content:center;z-index:4}
.sh .lad span{flex:1;max-width:120px;text-align:center;font-family:"Dela Gothic One";font-size:clamp(12px,3.6cqw,16px);padding:4px 0 3px;border-radius:10px;background:#ecd8b0;color:#a07a40;box-shadow:inset 0 -3px 0 #d9b98a}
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
.sh .cup .mk{position:absolute;left:50%;top:-14%;translate:-50% 0;z-index:4;font-family:"Dela Gothic One";font-size:clamp(11px,3.4cqw,14px);color:#fff;background:#c8102e;border-radius:8px;padding:1px 8px;white-space:nowrap;box-shadow:0 2px 0 #6d0a1e;display:none}
.sh .cup.sel .mk{display:block;animation:pop .25s}
.sh .cup.sel .bag,.sh .cup.pickable.sel:hover .bag{box-shadow:0 6px 0 #6a4a1e,0 0 0 4px #c8102e,0 0 16px #ff6a3a}
.sh .lad span.dim{opacity:.45}
@container (max-height:440px){.sh .host{top:calc(30px + 42px)}.sh .host img{width:min(22cqh,26cqw)}.sh .host .bub{padding:5px 10px;font-size:14px;border-width:2px}}
.sh .controls{justify-content:center}
</style>`)); }
const q=s=>st.querySelector(s);
function say(face,t,anim){ const hb=q('[data-host]'); q('[data-face]').src=IMG(HOST[face]||face); const b=q('[data-bub]'); b.textContent=t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); hb.className='host'; void hb.offsetWidth; if(anim) hb.classList.add(anim); }
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
const slotX=(p,n)=>((p+.5)/n*100);
function bags(n,anim){
  const pp=q('.paper'); st.querySelectorAll('.cup').forEach(c=>c.remove());
  pp.style.setProperty('--bw',`min(27%,36cqh)`);
  pos=[]; for(let i=0;i<n;i++){ pos.push(i);
    const c=h(`<div class="cup ${anim?'in':''}" data-i="${i}" style="left:${slotX(i,n)}%;animation-delay:${i*.08}s"><span class="mk">えらんだ</span><img class="ty" src="${IMG('t04')}"><div class="bag"><img src="${IMG('t00')}"><span>たいやき</span></div></div>`);
    c.onclick=()=>toggle(i); pp.insertBefore(c,q('.shelf')); }
}
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine sh">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper">
      <div class="nHud"><span>どっちの袋</span><span style="font-size:11px">連続あたり さいこう<b data-best>0</b></span></div>
      <div class="lad"><span data-n="1">x${SH.MULT[1]}<small>1つに しぼる</small></span><span data-n="2">x${SH.MULT[2]}<small>2つ えらぶ</small></span></div>
      <div class="host" data-host><img data-face src="${IMG('t03')}"><div class="bub" data-bub></div></div>
      <div class="spd" data-spd>はやい！</div>
      <div class="shelf"></div><div class="sign">どっちの袋</div>
    </div></div>`)}
    <div class="msg" data-msg></div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t04')}"><span data-gol>START</span></button><button class="sideBtn" data-how>あそびかた<small>倍率</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('dotchi',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onclick=go;
  m.querySelector('[data-how]').onclick=()=>howTo('どっちの袋',`店主がたい焼きを紙袋に入れて、3つの袋をまぜます。袋は本当にその通りに動いています。<br><br>まぜ終わったら、たい焼きが入っていそうな袋を選んで<b>あける</b>。<br><b>1つだけ</b>選ぶと、当たれば BET の <b>x${SH.MULT[1]}</b>。<br><b>2つ</b>選ぶと、当たりやすいけれど <b>x${SH.MULT[2]}</b>。<br><br>当てずっぽうなら、どちらも平均でもどってくるあんこは同じ。目で追えた自信があるなら、1つにしぼるほうが得です。`);
  q('[data-best]').textContent=rec('dotchi','streak');
  bags(SH.BAGS,false); idle();
}
function upd(){
  q('[data-bet]').textContent=fmt(phase==='idle'?bet.get():curBet);
  const n=sel.length; st.querySelectorAll('.lad span').forEach(e=>{ const k=+e.dataset.n; e.className=phase==='pick'?(k===n?'on':n?'dim':''):''; });
  q('[data-gol]').textContent=phase==='pick'?'あける':'START';
  q('[data-go]').disabled=!(phase==='idle'||(phase==='pick'&&n>0));
  q('[data-how]').disabled=phase!=='idle';
}
function idle(){ phase='idle'; sel=[]; say('idle','いらっしゃい！ どの袋に入るか、よーく見てな'); setMsg('BETして START'); upd(); }
const wait=ms=>sleep(ms);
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
  if(phase==='pick'){ open_(); return; }
  if(phase!=='idle') return;
  const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; }
  curBet=b; busy=true; phase='shuffle'; bet.el.disabled=true; q('[data-win]').textContent='0'; upd(); Snd.click();
  const n=SH.BAGS; bags(n,true); await wait(500);
  setMsg('袋をよーく見て！'); hit=ri(n); const cups=[...st.querySelectorAll('.cup')];
  say('show','このたい焼きを入れるよ。よーく見てな！');
  cups[hit].classList.add('lift'); await wait(380);
  cups[hit].classList.add('show','drop'); Snd.tone(700,.08,'triangle',.06); await wait(800);
  cups[hit].classList.remove('lift'); await wait(450); cups[hit].classList.remove('show','drop');
  setMsg('目をはなさないで！');
  const steps=SH.plan();
  say('watch','それっ！');
  for(let i=0;i<steps.length;i++){
    if(i===Math.floor(steps.length*.6)) q('[data-spd]').classList.add('on');
    await swap(steps[i],n);
  }
  q('[data-spd]').classList.remove('on');
  hit=pos[hit];
  phase='pick'; busy=false; sel=[]; upd();
  say('idle','さあ、どーれだ？ 1つでも2つでもいいよ'); setMsg(`袋をタップ。1つなら x${SH.MULT[1]}、2つなら x${SH.MULT[2]}`,true);
  st.querySelectorAll('.cup').forEach(c=>c.classList.add('pickable'));
}
function toggle(i){
  if(phase!=='pick') return; Snd.click();
  const k=sel.indexOf(i); if(k>=0) sel.splice(k,1); else { if(sel.length>=2) sel.shift(); sel.push(i); }
  st.querySelectorAll('.cup').forEach(c=>c.classList.toggle('sel',sel.includes(+c.dataset.i)));
  const n=sel.length;
  setMsg(n?`${n}つ選んだ。当たれば ${fmt(Math.floor(curBet*SH.MULT[n]))} あんこ。「あける」で勝負`:`袋をタップ。1つなら x${SH.MULT[1]}、2つなら x${SH.MULT[2]}`,n>0);
  if(n===1) say('watch','1つにしぼるのかい。自信あるね？'); else if(n===2) say('idle','2つなら当たりやすいけど、x1.35 だよ');
  upd();
}
async function open_(){
  if(phase!=='pick'||!sel.length) return; phase='reveal'; busy=true; Snd.click(); upd();
  const cups=[...st.querySelectorAll('.cup')];
  cups.forEach(c=>c.classList.remove('pickable'));
  const picks=sel.map(i=>pos[i]), mult=SH.payout(picks,hit);
  say('watch','どれどれ…'); Snd.drum(8,.06); await wait(600);
  const right=cups.find(c=>pos[+c.dataset.i]===hit);
  const chosen=sel.map(i=>cups[i]);
  if(mult){
    right.classList.add('show','lift','right'); chosen.filter(c=>c!==right).forEach(c=>c.classList.add('lift','wrong'));
    right.appendChild(h(`<div class="steam"><i></i><i></i><i></i></div>`)); await wait(380);
    const w=Math.floor(curBet*mult); gain(w); q('[data-win]').textContent=fmt(w);
    const r=TI.S.shStreak=(TI.S.shStreak||0)+1; TI.save(); const nb=setRec('dotchi','streak',r); q('[data-best]').textContent=rec('dotchi','streak');
    if(sel.length===1){ say('win',r>=3?'うそだろ…見えてるのか！？':'1つで当てた！ やるなあ','hit'); celebrate(w,curBet,right); banner(`x${mult}！`,'gold small'); }
    else { say('win','当たり！ 2つ選んだから x1.35 だよ','hit'); Snd.coin(); burst(...Object.values(centerOf(right)),6); }
    if(nb&&r>1) setTimeout(()=>banner('新記録！','gold small'),900);
    setMsg(`あたり！ ${fmt(w)} あんこ（x${mult}）`,true);
  } else {
    chosen.forEach(c=>c.classList.add('lift','wrong')); Snd.lose(); await wait(450);
    right.classList.add('show','lift','right'); say('lose','ざんねん！ こっちでした','joy'); shake();
    TI.S.shStreak=0; TI.save();
    setMsg('ざんねん… 賭けたあんこはなくなった');
  }
  await wait(1900); busy=false; bags(SH.BAGS,true); bet.el.disabled=false; idle();
}
TI.add({id:'dotchi',area:'mini',name:'どっちの袋',
  mount(s){ st=s; css(); busy=false; phase='idle'; sel=[]; render(); },
  unmount(){ if(phase==='pick'||phase==='shuffle'){ /* まぜている途中で離れたら賭けを返す */ gain(curBet); } phase='idle'; },
  busy:()=>busy||phase==='pick',
});
})();
