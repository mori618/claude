/* カジノ：チンチロ
   楽しさ：ボタンを押してどんぶりの上でサイコロを振り、離して投げる勢いと、親（たい焼き大将）との一騎打ち。
   ピンゾロは画面いっぱいでお祝い。サイコロがこぼれたらションベンで負け。ルールは js/logic/chinchiro.js */
(function(){
let st,bet,busy=false,streak=0;
const FACE={idle:'t03',joy:'t04',cry:'t15',think:'t28',shock:'t14',sweat:'t05'};
const PIPS={1:[[50,50]],2:[[28,28],[72,72]],3:[[25,25],[50,50],[75,75]],4:[[28,28],[72,28],[28,72],[72,72]],5:[[26,26],[74,26],[50,50],[26,74],[74,74]],6:[[28,24],[72,24],[28,50],[72,50],[28,76],[72,76]]};
const dieSvg=n=>`<svg viewBox="0 0 100 100"><rect x="4" y="4" width="92" height="92" rx="20" fill="#fffdf6" stroke="#5a1e00" stroke-width="5"/>${PIPS[n].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${n===1?17:10}" fill="${n===1?'#d8173b':'#2a1406'}"/>`).join('')}</svg>`;
function css(){ if($('#ccCss')) return; document.head.appendChild(h(`<style id="ccCss">
.cc .felt{display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:8px}
.cc .who{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:800;color:#ffe9d6;width:100%;justify-content:center}
.cc .who img{width:min(84px,17cqh);filter:drop-shadow(0 4px 4px #0006);animation:bob 1.3s ease-in-out infinite}
.cc .bub{background:#fff;color:#5a1e00;border-radius:14px;padding:6px 12px;font-family:"Dela Gothic One";font-size:clamp(14px,4.6cqw,18px);position:relative;box-shadow:0 0 0 3px #5a1e00}
.cc .bub::before{content:"";position:absolute;left:-10px;top:50%;margin-top:-6px;border:6px solid transparent;border-right-color:#fff}
.cc .bowl{position:relative;width:min(82cqw,78cqh);aspect-ratio:2/1.1;border-radius:50% 50% 50% 50%/22% 22% 90% 90%;
  background:radial-gradient(ellipse at 50% 0%,#fff 0 58%,transparent 59%),linear-gradient(180deg,#f4e7cf,#e2cfa8);box-shadow:inset 0 -10px 0 #c9a46a,0 6px 0 #5a1e00,0 10px 16px #0007;overflow:hidden}
.cc .bowl::before{content:"";position:absolute;left:0;right:0;bottom:10%;height:18%;background:url(img/bg-pattern.png) center/40px;opacity:.35}
.cc .bowl .in{position:absolute;left:12%;right:12%;top:6%;height:56%;border-radius:50%;background:radial-gradient(ellipse at 50% 30%,#fffdf6,#e8dcc4)}
.cc .die{position:absolute;width:20%;aspect-ratio:1;transition:left .35s,top .35s,transform .35s}
.cc .die svg{width:100%;height:100%;filter:drop-shadow(0 3px 2px #0005)}
.cc .die.out{opacity:.35}
.cc .die.fly{transition:left .5s cubic-bezier(.2,.7,.4,1),top .5s cubic-bezier(.2,.7,.4,1),transform .5s;left:110%!important;top:-40%!important;transform:rotate(540deg)!important}
.cc .bowl.shake .die{animation:ccRattle .09s linear infinite}
@keyframes ccRattle{50%{transform:translate(3px,-4px) rotate(14deg)}}
.cc .who.joy img{animation:ccJoy .5s ease-in-out 2}.cc .who.sad img{animation:none;transform:rotate(-10deg) translateY(4px)}.cc .who.sh img{animation:ccShk .12s linear infinite}
@keyframes ccJoy{50%{transform:translateY(-16%) scale(1.08)}}
@keyframes ccShk{50%{transform:translateX(3px) rotate(3deg)}}
.cc .score div.need{box-shadow:inset 0 0 0 2px #ffd23f}
.cc .stk{font-family:"Dela Gothic One";font-size:11px;color:#ffd23f;min-height:13px}
.cc .hand{font-family:"Dela Gothic One";font-size:clamp(20px,7cqw,30px);color:var(--gold);min-height:30px;text-shadow:0 2px 0 #000}
.cc .tries{display:flex;gap:5px}.cc .tries i{width:12px;height:12px;border-radius:50%;background:#ffffff33}.cc .tries i.on{background:var(--gold)}
.cc .score{display:grid;grid-template-columns:1fr 1fr;gap:6px;width:100%}
.cc .score div{border-radius:12px;background:#0005;box-shadow:inset 0 0 0 1px #ffd23f44;padding:5px 6px;text-align:center;font-size:12px;font-weight:800;color:#ffe9d6}
.cc .score b{display:block;font-family:"Dela Gothic One";font-size:19px;color:#fff;font-weight:400;min-height:20px}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function say(face,t,anim){ q('[data-face]').src=IMG(FACE[face]||face); q('[data-bub]').textContent=t; q('.who').className='who'+(anim?' '+anim:''); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine cc">${infoRow()}
    ${cabinet('t-casino',`<div class="screen" style="padding:6px;background:linear-gradient(180deg,#e9c46a,#9a6a10)"><div class="felt">
      <div class="who"><img data-face src="${IMG('t03')}"><div class="bub" data-bub>さあ、張った張った！</div></div>
      <div class="bowl"><div class="in"></div>${[0,1,2].map(i=>`<div class="die" data-d="${i}" style="left:${22+i*20}%;top:18%">${dieSvg(i+4)}</div>`).join('')}</div>
      <div class="hand" data-hand></div><div class="tries" data-tries><i></i><i></i><i></i></div>
      <div class="score"><div data-os>親（たい焼き大将）<b data-oh>-</b></div><div data-ms>あなた<b data-mh>-</b></div></div>
      <div class="stk" data-stk></div>
    </div></div>`)}
    <div class="msg" data-msg>BETして 勝負</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t03')}"><span>勝負</span></button><button class="sideBtn" data-how>あそびかた<small>役のきまり</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('chinchiro',[100,500,1000,5000,10000],100); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onclick=go;
  m.querySelector('[data-how]').onclick=()=>howTo('チンチロ',`サイコロ3つをどんぶりに振って、親（たい焼き大将）と役の強さで勝負します。役が出るまで3回まで振れます。<br>あなたの番は、ボタンを<b>押しているあいだサイコロを振って、離すと投げます</b>。<table class="payTbl">
    <tr><td>ピンゾロ（1・1・1）</td><td>5倍</td></tr><tr><td>ゾロ目（同じ数3つ）</td><td>3倍</td></tr><tr><td>シゴロ（4・5・6）</td><td>2倍</td></tr><tr><td>目（2つ同じで、残りの数が目）</td><td>1倍。目が大きいほど強い</td></tr>
    <tr><td>ヒフミ（1・2・3）</td><td>2倍はらう</td></tr><tr><td>ションベン（こぼれる）</td><td>負け</td></tr></table>
    親がシゴロ以上を出すと、その倍率ぶんとられます（BETより多くとられることも）。親がヒフミなら2倍、ションベンなら1倍もらえます。<br>3回振って役が出なければ「目なし」で、どんな目にも負けます。`);
  q('[data-bet]').textContent=fmt(bet.get()); say('idle','さあ、張った張った！ わしが親だ');
}
function stk(){ q('[data-stk]').textContent=streak>=2?`${streak}連勝中`:''; }
async function animThrow(v,out){
  const ds=[...st.querySelectorAll('.die')]; q('.bowl').classList.remove('shake');
  for(let k=0;k<8;k++){ ds.forEach(d=>{ d.style.left=rand(14,62)+'%'; d.style.top=rand(4,40)+'%'; d.style.transform=`rotate(${rand(-180,180)}deg)`; d.innerHTML=dieSvg(1+ri(6)); }); Snd.tick(); await sleep(70+k*14); }
  ds.forEach((d,i)=>{ d.innerHTML=dieSvg(v[i]); d.style.left=(18+i*22+rand(-4,4))+'%'; d.style.top=rand(14,30)+'%'; d.style.transform=`rotate(${rand(-25,25)}deg)`; });
  if(out){ await sleep(60); ds[2].classList.add('fly'); Snd.lose(); }
  Snd.stop(); await sleep(380);
}
function resetDice(){ st.querySelectorAll('.die').forEach(d=>d.classList.remove('fly')); }
// あなたの番：押しているあいだ振って、離すと投げる
function waitThrow(label){ const g=q('[data-go]'); g.disabled=false; q('[data-go] span').textContent=label;
  return new Promise(done=>{ let down=false, tm=0;
    g.onclick=null;
    g.onpointerdown=e=>{ e.preventDefault(); if(down) return; down=true; Snd.init(); q('.bowl').classList.add('shake'); tm=setInterval(()=>Snd.tick(),110); };
    const up=()=>{ if(!down) return; down=false; clearInterval(tm); g.onpointerdown=null; g.onpointerup=null; g.onpointerleave=null; g.disabled=true; done(); };
    g.onpointerup=up; g.onpointerleave=up; }); }
async function rollSet(who){
  const tr=q('[data-tries]').children; [...tr].forEach(t=>t.classList.remove('on'));
  for(let i=0;i<3;i++){
    tr[i].classList.add('on'); q('[data-hand]').textContent=''; resetDice();
    if(who==='me'){ setMsg(i?'目なし…もう一回。押して振って、離して投げる':'あなたの番。押して振って、離して投げる！',true); await waitThrow(i?'もう一回':'押して振る'); }
    else { say(i?'think':'idle',i?'もう一回…':'それっ！','sh'); q('.bowl').classList.add('shake'); await sleep(i?650:500); }
    const t=CC.throw1(); await animThrow(t.v,t.out);
    if(t.out){ q('[data-hand]').textContent='ションベン'; banner('ションベン！','blue'); shake(); return CC.PISS; }
    const hd=CC.hand(t.v);
    if(hd){ q('[data-hand]').textContent=hd.n;
      if(hd.id==='pin'){ flash('#ffd23f'); shake(true); banner('ピンゾロ！！','gold'); Snd.big(); rain(60); party(4000); q('.cab').classList.add('hot'); setTimeout(()=>q('.cab')&&q('.cab').classList.remove('hot'),3000); }
      else if(hd.r>=40){ banner(hd.n,'gold'); Snd.big(); flash('#ffe36b'); }
      else if(hd.r<0){ banner('ヒフミ','blue'); Snd.lose(); } else Snd.reach();
      return hd; }
    q('[data-hand]').textContent='目なし'; await sleep(450);
  }
  return CC.MENASHI;
}
async function go(){
  if(busy) return; Snd.init(); const b=bet.get(); if(b<=0||!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; bet.el.disabled=true; q('[data-go]').disabled=true; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0';
  q('[data-oh]').textContent='-'; q('[data-mh]').textContent='-'; q('[data-os]').classList.add('need'); q('[data-ms]').classList.remove('need'); setMsg('親が振ります');
  const O=await rollSet('op'); q('[data-oh]').textContent=O.n;
  let p=CC.parentDecides(O);
  if(p!==null){
    if(p<0) say('joy',O.id==='pin'?'ピンゾロじゃ！ 5倍いただき！':`${O.n}じゃ！ わはは！`,'joy');
    else say('cry',O.id==='piss'?'しまった、こぼした…':'ヒフミ…しまった','sad');
  } else {
    q('[data-os]').classList.remove('need'); q('[data-ms]').classList.add('need');
    say(O.r>=5?'joy':O.r?'think':'sweat',O.r?`${O.n}だ。${O.r>=6?'6の目に勝つにはゾロ目かシゴロだぞ':`${O.r+1}の目か、もっと強い役で勝ちだ`}。さあ振れ！`:'目なしか…目が出ればおまえの勝ちだ');
    await sleep(500);
    const M=await rollSet('me'); q('[data-mh]').textContent=M.n;
    p=CC.compare(O,M);
    if(p>0) say(M.r>=40?'shock':'cry',M.id==='pin'?'ピ、ピンゾロ…！？ まいった！':M.r>=40?`${M.n}だと！？`:'まいった…','sad');
    else if(p<0) say('joy',M.id==='hifumi'?'ヒフミ！ 2倍はらってもらうぞ':M.id==='piss'?'こぼしたな！ わはは':'いただき！','joy');
    else say('think','同じか。引き分けだな');
  }
  await sleep(300);
  const m=CC.money(p,b);
  if(p>0){ streak++; gain(m.back); q('[data-win]').textContent=fmt(m.back); celebrate(m.back,b,q('.bowl')); setMsg(`勝ち！ ${fmt(m.back)} あんこ`,true);
    const nb=setRec('chinchiro','streak',streak), nm=setRec('chinchiro','max',m.back); if((nb&&streak>=2)||nm) setTimeout(()=>banner('新記録！','gold small'),1000); }
  else if(p===0){ gain(b); q('[data-win]').textContent=fmt(b); Snd.coin(); setMsg('引き分け。BETが戻った'); }
  else { streak=0; const extra=Math.min(anko(),m.extra); if(extra>0) setAnko(anko()-extra); Snd.lose(); shake(-p>=3); setMsg(extra>0?`負け… さらに ${fmt(extra)} はらった`:'負け…'); }
  stk(); q('[data-os]').classList.remove('need'); q('[data-ms]').classList.remove('need');
  const g=q('[data-go]'); q('[data-go] span').textContent='勝負'; g.onpointerdown=null; g.onpointerup=null; g.onpointerleave=null; g.onclick=go; g.disabled=false; bet.el.disabled=false; busy=false;
}
TI.add({id:'chinchiro',area:'casino',name:'チンチロ',
  mount(s){ st=s; css(); busy=false; render(); },
  busy:()=>busy,
});
})();
