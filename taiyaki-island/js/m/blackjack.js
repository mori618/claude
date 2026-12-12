/* カジノ：ブラックジャック
   楽しさ：もう1枚引くか止めるかの決断と、ディーラーの伏せ札がめくられる瞬間。
   おすすめの手（基本戦略）がうっすら光る。連勝の記録あり。ルールは js/logic/blackjack.js */
(function(){
const DEAL={idle:'t30',think:'t24',sweat:'t31',smug:'t29',shock:'t14',bye:'t02',cry:'t15'};
let st,bet,shoe=[],ph=[],dh=[],b0=0,busy=false,playing=false,streak=0;
function css(){ if($('#bjCss')) return; document.head.appendChild(h(`<style id="bjCss">
.bj .felt{display:flex;flex-direction:column;justify-content:space-evenly;padding:8px 10px 10px;gap:4px}
.bj .dl{display:flex;align-items:center;gap:8px}
.bj .dl>img{height:min(15cqh,22cqw);flex:none;filter:drop-shadow(0 4px 4px #0006);animation:bob 1.4s ease-in-out infinite}
.bj .dl.sh>img{animation:bjShk .12s linear infinite}.bj .dl.joy>img{animation:bjJoy .5s ease-in-out 2}.bj .dl.sad>img{animation:none;transform:rotate(-10deg) translateY(4px)}
@keyframes bjShk{50%{transform:translateX(3px) rotate(3deg)}}
@keyframes bjJoy{50%{transform:translateY(-16%) scale(1.08)}}
.bj .bub{position:relative;flex:1;background:#fffdf4;border:3px solid #2a0f22;border-radius:14px;padding:5px 10px;font-family:"Dela Gothic One";font-size:clamp(12px,3.8cqw,17px);color:#2a0f22;line-height:1.3;min-height:2.5em;display:flex;align-items:center}
.bj .bub::before{content:"";position:absolute;left:-14px;top:50%;margin-top:-8px;border:8px solid transparent;border-right-color:#2a0f22}
.bj .bub.pop{animation:pop .3s}
.bj .hand{display:flex;justify-content:center;min-height:calc(min(19cqw,18cqh)*1.42)}
.bj .hand .card{--w:min(19cqw,18cqh);margin-left:calc(min(19cqw,18cqh)*-.3)}
.bj .hand .card:first-child{margin-left:0}
.bj .hand:empty::before,.bj .hand:empty::after{content:"";width:min(19cqw,18cqh);height:calc(min(19cqw,18cqh)*1.42);border:2px dashed #ffd23f66;border-radius:10px;margin:0 5px;background:#0002}
.bj .hand .card.slow{animation:bjFlip .9s ease-in-out}
@keyframes bjFlip{0%{transform:rotateY(90deg) scale(1.15)}60%{transform:rotateY(0) scale(1.15)}100%{transform:none}}
.bj .tag{display:flex;align-items:center;justify-content:center;gap:8px;font-size:13px;font-weight:800;color:#ffe9d6}
.bj .tot{font-family:"Dela Gothic One";font-size:18px;min-width:40px;text-align:center;padding:0 8px;border-radius:12px;background:#000a;color:#fff;box-shadow:0 0 0 2px #d9a83a}
.bj .tot.bust{background:#7a0a1e}.bj .tot.bj21{background:linear-gradient(180deg,#ffd23f,#ff9e1b);color:#6d0a1e}
.bj .stk{font-family:"Dela Gothic One";font-size:12px;color:#ffd23f}
.bj .mid{align-self:center;text-align:center;font-family:"Dela Gothic One";font-size:12px;color:#ffe9a8;letter-spacing:2px;padding:3px 14px;border-radius:20px;border:1px solid #ffd23f66;background:#0003}
.bj .pill.rec{box-shadow:0 0 0 3px #ffd23f,0 0 14px #ffd23f}
.bj .pill.rec::after{content:"おすすめ";position:absolute;top:-9px;left:50%;transform:translateX(-50%);font-size:9px;background:#ffd23f;color:#6d0a1e;border-radius:6px;padding:0 5px;font-family:"Dela Gothic One"}
.bj .pill{position:relative}
</style>`)); }
const q=s=>st.querySelector(s);
function draw(){ if(shoe.length<30) shoe=newDeck(6); return shoe.pop(); }
const total=BJ.total, isBJ=BJ.isBJ;
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function say(face,t,anim){ const d=q('.dl'); d.querySelector('img').src=IMG(DEAL[face]||face); const b=q('.bub'); b.textContent=t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); d.className='dl'+(anim?' '+anim:''); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine bj">${infoRow()}
    ${cabinet('t-casino',`<div class="screen" style="padding:6px;background:linear-gradient(180deg,#e9c46a,#9a6a10)"><div class="felt">
      <div class="dl"><img src="${IMG('t30')}"><div class="bub"></div><span class="tot" data-dt>-</span></div>
      <div class="hand" data-dh></div>
      <div class="mid">BLACKJACK PAYS 3 TO 2</div>
      <div class="hand" data-ph></div>
      <div class="tag">あなた<span class="tot" data-pt>-</span><span class="stk" data-stk></span></div>
    </div></div>`)}
    <div class="msg" data-msg>BETして DEAL</div>
    <div class="pills" data-play style="display:none"><button class="pill col purple" data-a="hit">ヒット<small>もう1枚</small></button><button class="pill col" data-a="stand">スタンド<small>ここで勝負</small></button><button class="pill col pink" data-a="dbl">ダブル<small>倍にして1枚</small></button></div>
    <div class="controls" data-idle><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t30')}"><span>DEAL</span></button><button class="sideBtn" data-how>あそびかた<small>きまり</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('blackjack',[100,500,1000,5000,10000,'ALL'],100); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onclick=deal;
  m.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>act(b.dataset.a));
  m.querySelector('[data-how]').onclick=()=>howTo('ブラックジャック',`カードの合計を <b>21</b> に近づけます。21をこえたら負け（バスト）。<br>J・Q・Kは10、Aは1か11の都合のいいほう。<br><b>ヒット</b>：もう1枚引く<br><b>スタンド</b>：ここで勝負<br><b>ダブル</b>：最初の2枚のときだけ。賭けを倍にして、1枚だけ引いて勝負<br><br>ディーラーは17以上になるまで引きます。<br>勝ち：BET x2　ブラックジャック（最初の2枚で21）：BET x2.5　引き分け：BETが戻る<br><br>光っているボタンは、この場面で一番損をしにくい手（おすすめ）です。おすすめどおりに遊ぶと、戻りは賭けたあんこの約99%。`);
  q('[data-bet]').textContent=fmt(bet.get()); stk();
  say('idle','いらっしゃい。21に近いほうが勝ちだ。ディーラーは17で止まるぜ');
}
function stk(){ q('[data-stk]').textContent=streak>=2?`${streak}連勝中`:''; }
function show(slow){
  const pw=q('[data-ph]'), dw=q('[data-dh]');
  [...ph.slice(pw.children.length)].forEach(c=>pw.appendChild(cardEl(c,{cls:'deal'})));
  dh.forEach((c,i)=>{ const hid=c.hidden; const el=dw.children[i];
    if(!el) dw.appendChild(cardEl(hid?null:c,{back:hid,cls:'deal'}));
    else if(el.classList.contains('back')&&!hid){ const n=cardEl(c,{cls:slow?'slow':'flip'}); el.replaceWith(n); } });
  const pt=total(ph), vis=dh.filter(c=>!c.hidden), dt=total(vis);
  const a=q('[data-pt]'); a.textContent=ph.length?pt:'-'; a.className='tot'+(pt>21?' bust':isBJ(ph)?' bj21':'');
  const b=q('[data-dt]'); b.textContent=vis.length?dt+(dh.some(c=>c.hidden)?'+?':''):'-'; b.className='tot'+(dt>21?' bust':isBJ(dh)&&!dh.some(c=>c.hidden)?' bj21':'');
}
function mode(p){ playing=p; q('[data-play]').style.display=p?'':'none'; q('[data-idle]').style.display=p?'none':''; }
function hint(){ const canD=ph.length===2&&anko()>=b0, s=BJ.suggest(ph,dh[0],canD);
  st.querySelectorAll('[data-a]').forEach(b=>b.classList.toggle('rec',b.dataset.a===s)); q('[data-a="dbl"]').disabled=!canD; }
async function deal(){
  if(busy) return; Snd.init(); const b=bet.get(); if(b<=0||!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; b0=b; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0'; setMsg('');
  ph=[]; dh=[]; q('[data-ph]').innerHTML=''; q('[data-dh]').innerHTML='';
  say('idle',b>=5000?'おっと、大きく来たな…配るぜ':'配るぜ');
  for(const who of ['p','d','p','d']){ const c=draw(); if(who==='p') ph.push(c); else { if(dh.length===1) c.hidden=true; dh.push(c); } Snd.draw(); show(); await sleep(260); }
  if(isBJ(ph)||isBJ(dh.map(c=>({...c,hidden:false})))){ busy=false; return finish(); }
  mode(true); hint(); busy=false;
  const pt=total(ph);
  if(BJ.weakUp(dh[0])) say('sweat',`こっちは${BJ.val(dh[0])===1?'A':Math.min(10,dh[0].r)}か…バストしやすい数字だな`,'sh');
  else if(pt>=17) say('think',`${pt}か。止めるか？ こっちの伏せ札は何だろうな`);
  else say('smug',`${pt}。もう1枚いくか？`);
  setMsg('ヒット？スタンド？');
}
async function act(a){
  if(busy||!playing) return; busy=true; Snd.click();
  if(a==='dbl'){ if(!pay(b0)){ busy=false; return; } b0*=2; q('[data-bet]').textContent=fmt(b0); say('shock','ダ、ダブル！？ 強気だな'); banner('ダブル！','gold small'); }
  if(a==='hit'||a==='dbl'){ ph.push(draw()); Snd.draw(); show(); await sleep(320); }
  const pt=total(ph);
  if(pt>21||a==='stand'||a==='dbl'||pt===21){ busy=false; return finish(); }
  hint(); say(pt>=17?'think':'smug',pt>=17?`${pt}。そろそろ止めどきじゃないか？`:`${pt}。まだいけるぜ`); busy=false;
}
async function finish(){
  busy=true; mode(false); q('[data-go]').disabled=true;
  const pt=total(ph);
  // 伏せ札をめくる。こちらが強い手のときほど、ためが長い
  if(pt<=21&&!isBJ(ph)){ say('think','めくるぞ…','sh'); Snd.drum(pt>=19?16:8,.08); await sleep(pt>=19?1300:700); }
  dh.forEach(c=>delete c.hidden); show(true); Snd.draw(); await sleep(700);
  if(pt<=21&&!isBJ(ph)) while(BJ.dealerHits(dh)){
    const dt=total(dh); say(dt>=12?'sweat':'think',dt>=12?`${dt}…引くしかねえ`:`${dt}。引くぜ`,dt>=12?'sh':'');
    await sleep(dt>=12?800:450); dh.push(draw()); Snd.draw(); show(); await sleep(450); }
  const r=BJ.settle(ph,dh), win=Math.floor(b0*r.mult), dt=total(dh);
  const T={bust:'バスト… 21をこえた',bj:'ブラックジャック！',dbj:'ディーラーのブラックジャック…',push:'引き分け。BETが戻った',dbust:'ディーラーがバスト！ 勝ち！',win:'勝ち！',lose:'負け…'};
  if(r.mult>1){ streak++; gain(win); q('[data-win]').textContent=fmt(win);
    if(r.id==='bj') banner('BLACKJACK','gold'); else if(r.id==='dbust') banner('バスト！','gold small'); else banner('勝ち！','gold small');
    celebrate(win,b0,q('.felt'));
    say(r.id==='dbust'?'shock':'cry',r.id==='dbust'?`${dt}…バストしちまった！`:r.id==='bj'?'いきなり21だと！？ まいった':'くっ…やられた','sad');
    const nb=setRec('blackjack','streak',streak), nm=setRec('blackjack','max',win); if((nb&&streak>=2)||nm) setTimeout(()=>banner('新記録！','gold small'),1000);
    setMsg(`${T[r.id]} ${fmt(win)} あんこ`,true);
  } else if(r.mult===1){ gain(win); q('[data-win]').textContent=fmt(win); Snd.coin(); say('think','同じ数か。今回は引き分けだ'); setMsg(T[r.id]); }
  else { streak=0; Snd.lose(); if(pt>21) shake(); say('smug',pt>21?'こえちまったな。また来な':r.id==='dbj'?'ブラックジャックだ。悪いな':`${dt}対${pt}。こっちの勝ちだ`,'joy'); setMsg(T[r.id]); }
  stk(); st.querySelectorAll('[data-a]').forEach(b=>b.classList.remove('rec'));
  q('[data-go]').disabled=false; busy=false;
}
TI.add({id:'blackjack',area:'casino',name:'ブラックジャック',
  mount(s){ st=s; css(); busy=false; playing=false; ph=[]; dh=[]; render(); },
  busy:()=>busy||playing,
});
})();
