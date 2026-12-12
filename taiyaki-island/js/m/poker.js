/* カジノ：たい焼きポーカー（ジャックス・オア・ベター）
   楽しさ：役をねらって残すカードを選ぶ判断と、最後のカードがめくれる瞬間。勝ったらダブルアップで倍をねらえる。
   ルールは js/logic/poker.js */
(function(){
const PAY=PK.PAY, DMAX=5;
const DEAL={idle:'t07',think:'t28',sweat:'t31',smug:'t08',shock:'t14',joy:'t04',cry:'t15'};
let st,bet,deck=[],hand=[],held=[],b0=0,busy=false,phase=0,pot=0,dn=0,dcard=null,rec0=[];
function css(){ if($('#pkCss')) return; document.head.appendChild(h(`<style id="pkCss">
.pk .felt{display:flex;flex-direction:column;justify-content:flex-start;gap:6px;padding:6px 8px 20px}
.pk .felt .rkname{margin-top:auto}.pk .felt .row5{margin-bottom:auto}
.pk .felt::after{top:58%}
.pk .payG{display:grid;grid-template-columns:1fr 1fr;gap:2px 6px;padding:6px 8px;border-radius:10px;background:linear-gradient(180deg,#1a0b4a,#0b0424);box-shadow:0 0 0 2px #d9a83a,0 0 0 4px #5a3a08,inset 0 0 14px #4a2aff55}
.pk .payG div{display:flex;justify-content:space-between;gap:4px;font-size:clamp(9.5px,2.6cqw,12px);font-weight:800;color:#cfd8ff;padding:1px 4px;border-radius:4px;white-space:nowrap}
.pk .payG div b{font-family:"Dela Gothic One";font-weight:400;color:var(--gold)}
.pk .payG div:first-child{grid-column:1/-1;justify-content:center;gap:10px;color:#fff;text-shadow:0 0 6px #ff2b8a}
.pk .payG div.on{background:linear-gradient(90deg,#ffd23f,#ff9e1b);color:#3a0a10;animation:pop .5s 3}.pk .payG div.on b{color:#6d0a1e}
.pk .row5{display:flex;justify-content:center;gap:4px}
.pk .row5 .card{--w:min(18cqw,25cqh);cursor:pointer}
.pk .row5.du .card{--w:min(26cqw,30cqh)}
.pk .row5.du{gap:18px;align-items:center}
.pk .row5.du .vs{font-family:"Dela Gothic One";color:#ffe9a8;font-size:18px}
.pk .row5 .card.rec{box-shadow:0 0 0 3px #ffd23f,0 0 12px #ffd23f}
.pk .rkname{text-align:center;font-family:"Dela Gothic One";font-size:clamp(18px,6cqw,26px);color:var(--gold);min-height:22px;text-shadow:0 2px 0 #000}
.pk .dl{display:flex;align-items:center;gap:8px}
.pk .dl>img{height:min(12cqh,18cqw);flex:none;filter:drop-shadow(0 4px 4px #0006);animation:bob 1.4s ease-in-out infinite}
.pk .dl.sh>img{animation:pkShk .12s linear infinite}.pk .dl.joy>img{animation:pkJoy .5s ease-in-out 2}.pk .dl.sad>img{animation:none;transform:rotate(-10deg) translateY(4px)}
@keyframes pkShk{50%{transform:translateX(3px) rotate(3deg)}}
@keyframes pkJoy{50%{transform:translateY(-16%) scale(1.08)}}
.pk .bub{position:relative;flex:1;background:#fffdf4;border:3px solid #2a0f22;border-radius:14px;padding:4px 10px;font-family:"Dela Gothic One";font-size:clamp(12px,3.6cqw,16px);color:#2a0f22;line-height:1.3;min-height:2.4em;display:flex;align-items:center}
.pk .bub::before{content:"";position:absolute;left:-14px;top:50%;margin-top:-8px;border:8px solid transparent;border-right-color:#2a0f22}
.pk .bub.pop{animation:pop .3s}
.pk .ladder{display:flex;justify-content:center;gap:4px;font-family:"Dela Gothic One";font-size:11px}
.pk .ladder span{padding:1px 7px;border-radius:8px;background:#0004;color:#ffe9a8}
.pk .ladder span.on{background:#ffd23f;color:#6d0a1e;box-shadow:0 0 8px #ffd23f}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function say(face,t,anim){ const d=q('.dl'); d.querySelector('img').src=IMG(DEAL[face]||face); const b=q('.bub'); b.textContent=t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); d.className='dl'+(anim?' '+anim:''); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine pk">${infoRow()}
    ${cabinet('t-casino',`<div class="screen" style="padding:6px;background:linear-gradient(180deg,#e9c46a,#9a6a10)"><div class="felt">
      <div class="dl"><img src="${IMG('t07')}"><div class="bub"></div></div>
      <div class="payG">${PAY.map(([n,x],i)=>`<div data-r="${i}">${n}<b>x${x}</b></div>`).join('')}</div>
      <div class="rkname" data-rk></div>
      <div class="row5" data-cards></div>
      <div class="ladder" data-lad style="display:none"></div>
    </div></div>`)}
    <div class="msg" data-msg>BETして DEAL</div>
    <div class="pills" data-dec style="display:none"><button class="pill col" data-a="take">もらう<small data-tk></small></button><button class="pill col pink" data-a="dbl">ダブルアップ<small>当てたら2倍</small></button></div>
    <div class="pills" data-hl style="display:none"><button class="pill col purple" data-a="hi">ハイ<small>ディーラーより上</small></button><button class="pill col pink" data-a="lo">ロー<small>ディーラーより下</small></button></div>
    <div class="controls" data-idle><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t07')}"><span>DEAL</span></button><button class="sideBtn" data-how>あそびかた<small>役のきまり</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('poker',[100,500,1000,5000,10000,'ALL'],100); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onclick=go;
  m.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>act(b.dataset.a));
  m.querySelector('[data-how]').onclick=()=>howTo('たい焼きポーカー',`5枚配られたら、残したいカードをタップして <b>HOLD</b>。もう一度ボタンを押すと、HOLDしていないカードを引きなおします。できた役で配当が決まります（BETの何倍か）。<br>ワンペアはJ・Q・K・Aのペアだけが役になります。マークは4種類のたい焼き。<br><br>配ったときに、おすすめのカードをHOLDしてあります（光っているカード）。おすすめどおりに遊ぶと、戻りは賭けたあんこの約98%。<br><br><b>ダブルアップ</b>：役ができたら、もらうか、ダブルアップを選べます。ディーラーのカードより次のカードが上か下かを当てると2倍。同じ数なら引き分けでもう一回。はずれると0。${DMAX}回まで続けられます。Aが一番強い。`);
  const wrap=q('[data-cards]'); for(let i=0;i<5;i++) wrap.appendChild(cardEl(null,{back:true}));
  q('[data-bet]').textContent=fmt(bet.get());
  say('idle','いらっしゃい！ 5枚配るから、残すカードを選んでね。おすすめは光らせておくよ');
}
function hl(r){ st.querySelectorAll('.payG div').forEach(t=>t.classList.toggle('on',+t.dataset.r===r)); }
function mode(m){ q('[data-dec]').style.display=m==='dec'?'':'none'; q('[data-hl]').style.display=m==='hl'?'':'none'; q('[data-idle]').style.display=m==='idle'?'':'none'; }
function drawCards(){
  const wrap=q('[data-cards]'); wrap.className='row5'; wrap.innerHTML='';
  hand.forEach((c,i)=>{ const e=cardEl(c,{cls:(held[i]?'hold ':'')+(rec0[i]?'rec':'')}); e.onclick=()=>toggle(i); wrap.appendChild(e); });
}
function toggle(i){ if(phase!==1) return; held[i]=!held[i]; Snd.click(); q('[data-cards]').children[i].classList.toggle('hold',held[i]); hint(); }
function hint(){ const c=PK.chase(hand,held), r=PK.evalHand(hand), k=held.filter(Boolean).length;
  if(c) say('think',`あと1枚で${c}！ 来るかな？`);
  else if(k===5&&r>=0) say('smug',`${PAY[r][0]}ができてるね。全部残してOK`);
  else if(k===0) say('think','全部引きなおし？ 勇気あるね');
  else say('idle',held.every((h,i)=>h===rec0[i])?'それがおすすめの残し方だよ':'自分の読みでいくんだね'); }
async function go(){
  if(busy) return; Snd.init();
  if(phase===0){
    const b=bet.get(); if(b<=0||!pay(b)){ setMsg('あんこが足りないよ'); return; }
    busy=true; b0=b; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0'; bet.el.disabled=true; hl(-9); q('[data-rk]').textContent=''; q('[data-lad]').style.display='none';
    deck=newDeck(1); hand=[0,1,2,3,4].map(()=>deck.pop()); held=[0,0,0,0,0].map(()=>false); rec0=[];
    const wrap=q('[data-cards]'); wrap.className='row5'; wrap.innerHTML='';
    for(let i=0;i<5;i++){ const e=cardEl(hand[i],{cls:'deal'}); wrap.appendChild(e); Snd.draw(); await sleep(110); }
    rec0=PK.suggest(hand); held=rec0.slice(); drawCards();
    const r=PK.evalHand(hand); if(r>=0){ hl(r); q('[data-rk]').textContent=PAY[r][0]; }
    phase=1; q('[data-go] span').textContent='DRAW'; setMsg('残すカードをタップして DRAW'); hint(); busy=false; return;
  }
  busy=true; phase=2;
  const ch=PK.chase(hand,held);
  for(let i=0;i<5;i++) if(!held[i]) hand[i]=deck.pop();
  const wrap=q('[data-cards]'); const idx=[0,1,2,3,4].filter(i=>!held[i]);
  for(const i of idx){ const lastOne=i===idx[idx.length-1];
    // 最後の1枚で役が決まるときは、ためてからめくる
    if(lastOne&&(ch||idx.length<=2)){ say('think','さあ…めくるよ…','sh'); Snd.drum(ch?14:8,.08); await sleep(ch?1100:600); }
    const e=cardEl(hand[i],{cls:'flip'}); wrap.children[i].replaceWith(e); Snd.draw(); await sleep(170); }
  [...wrap.children].forEach(e=>e.classList.remove('hold','rec'));
  const r=PK.evalHand(hand); hl(r); await sleep(200);
  q('[data-go] span').textContent='DEAL';
  if(r>=0){
    pot=b0*PAY[r][1]; dn=0; q('[data-rk]').textContent=PAY[r][0]; [...wrap.children].forEach(e=>e.classList.add('glow'));
    if(r<=2){ banner(PAY[r][0].length>8?'大当たり！':PAY[r][0],'gold'); party(); Snd.big(); say('shock',`${PAY[r][0]}！？ すごい！`,'joy'); }
    else if(r<=5){ banner(PAY[r][0],'gold small'); Snd.win(); say('joy',`${PAY[r][0]}！ やったね`,'joy'); }
    else { Snd.coin(); say('joy',r===8?'ペアでBETが戻ったよ':`${PAY[r][0]}！`); }
    if(setRec('poker','best',9-r)&&r<=6) setTimeout(()=>banner('いちばんいい役！','gold small'),1000);
    phase=3; decide();
  } else { q('[data-rk]').textContent='役なし'; Snd.lose(); say('smug',ch?`${ch}ならず…おしかったね`:'役なし。またどうぞ'); setMsg('役なし…'); [...wrap.children].forEach(e=>e.classList.add('dim')); phase=0; bet.el.disabled=false; mode('idle'); }
  busy=false;
}
function ladder(){ const l=q('[data-lad]'); l.style.display=''; l.innerHTML=Array.from({length:DMAX},(_,i)=>`<span class="${i<dn?'on':''}">x${2**(i+1)}</span>`).join(''); }
function decide(){ q('[data-win]').textContent=fmt(pot); q('[data-tk]').textContent=`${fmt(pot)} あんこ`; mode('dec');
  q('[data-a="dbl"]').disabled=dn>=DMAX; setMsg(dn?`ダブルアップ ${dn}回成功！ いま ${fmt(pot)}`:`${fmt(pot)} あんこ。もらう？ ダブルアップする？`,true);
  if(dn){ ladder(); q('[data-rk]').textContent=`いま ${fmt(pot)}（${dn}回成功）`; } }
async function take(){ gain(pot); celebrate(pot,b0,q('.felt')); const nm=setRec('poker','max',pot); if(nm&&pot>b0) setTimeout(()=>banner('新記録！','gold small'),1000);
  setMsg(`${fmt(pot)} あんこ もらった！`,true); say('idle',dn?`${dn}回ダブルアップして ${fmt(pot)}！ 引き際もお見事`:'まいどあり！ またどうぞ'); pot=0; dn=0; phase=0; bet.el.disabled=false; mode('idle'); }
async function act(a){
  if(busy) return; Snd.click();
  if(phase===3&&a==='take'){ busy=true; await take(); busy=false; return; }
  if(phase===3&&a==='dbl'){ busy=true; phase=4; if(!deck.length||deck.length<10) deck=newDeck(1);
    dcard=deck.pop(); const wrap=q('[data-cards]'); wrap.className='row5 du'; wrap.innerHTML='';
    wrap.appendChild(cardEl(dcard,{cls:'deal'})); wrap.appendChild(h('<span class="vs">VS</span>')); wrap.appendChild(cardEl(null,{back:true,cls:'deal'}));
    hl(-9); q('[data-rk]').textContent=`当てたら ${fmt(pot*2)}`; ladder(); Snd.draw();
    const v=PK.rv(dcard.r); say(v>=11?'smug':v<=5?'sweat':'think',v>=11?'高いカードだよ。上はむずかしいかも':v<=5?'低いカード…ハイが有利かな':'まん中くらいの数。どっちだと思う？');
    setMsg('次のカードは、ハイ？ ロー？'); mode('hl'); busy=false; return; }
  if(phase===4&&(a==='hi'||a==='lo')){ busy=true; mode('');
    const nx=deck.pop(); Snd.drum(pot>=b0*8?16:10,.08); say('think','めくるよ…','sh'); await sleep(pot>=b0*8?1300:800);
    const wrap=q('[data-cards]'); wrap.lastChild.replaceWith(cardEl(nx,{cls:'flip'})); Snd.draw(); await sleep(400);
    const r=PK.double(dcard,nx,a);
    if(r==='win'){ pot*=2; dn++; banner(`x${2**dn}！`,'gold'); Snd.win(); say('shock',dn>=3?`${dn}連続！？ こわいくらいだね`:'当たり！ 2倍だよ','joy'); phase=3; await sleep(500);
      if(dn>=DMAX){ say('shock',`${DMAX}回全部当てた！ 満点だよ！`,'joy'); party(); await take(); } else decide(); }
    else if(r==='push'){ Snd.coin(); say('think','同じ数！ 引き分けだからもう一回'); phase=3; decide(); }
    else { Snd.lose(); shake(); say('smug',dn?`ざんねん！ ${fmt(pot)} が消えちゃった`:'はずれ…また次の勝負で','joy'); setMsg(`はずれ… ${fmt(pot)} は没収`); q('[data-win]').textContent='0'; pot=0; dn=0; phase=0; bet.el.disabled=false; mode('idle'); }
    busy=false; }
}
TI.add({id:'poker',area:'casino',name:'たい焼きポーカー',
  mount(s){ st=s; css(); busy=false; phase=0; pot=0; dn=0; render(); },
  unmount(){ if(pot>0&&(phase===3||phase===4)){ gain(pot); pot=0; } },
  busy:()=>busy||phase===1,
});
})();
