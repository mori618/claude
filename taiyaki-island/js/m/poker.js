/* カジノ：たい焼きポーカー（ビデオポーカー、ジャックス・オア・ベター）
   5枚配られる → 残したいカードをえらぶ → 残り札を引きなおす → 役で配当 */
(function(){
let st,bet,deck=[],hand=[],held=[],b0=0,busy=false,phase=0;
const PAY=[['ロイヤルストレートフラッシュ',250],['ストレートフラッシュ',50],['フォーカード',25],['フルハウス',9],['フラッシュ',6],['ストレート',4],['スリーカード',3],['ツーペア',2],['ジャックス・オア・ベター',1]];
function css(){ if($('#pkCss')) return; document.head.appendChild(h(`<style id="pkCss">
.pk .felt{display:flex;flex-direction:column;justify-content:flex-start;gap:10px;padding:8px 8px 28px}
.pk .felt .rkname{margin-top:auto}.pk .felt .row5{margin-bottom:auto}
.pk .felt::after{top:58%}
.pk .payG{display:grid;grid-template-columns:1fr 1fr;gap:2px 6px;padding:6px 8px;border-radius:10px;background:linear-gradient(180deg,#1a0b4a,#0b0424);box-shadow:0 0 0 2px #d9a83a,0 0 0 4px #5a3a08,inset 0 0 14px #4a2aff55}
.pk .payG div{display:flex;justify-content:space-between;gap:4px;font-size:clamp(9.5px,2.6cqw,12px);font-weight:800;color:#cfd8ff;padding:1px 4px;border-radius:4px;white-space:nowrap}
.pk .payG div b{font-family:"Dela Gothic One";font-weight:400;color:var(--gold)}
.pk .payG div:first-child{grid-column:1/-1;justify-content:center;gap:10px;color:#fff;text-shadow:0 0 6px #ff2b8a}
.pk .payG div.on{background:linear-gradient(90deg,#ffd23f,#ff9e1b);color:#3a0a10;animation:pop .5s 3}.pk .payG div.on b{color:#6d0a1e}
.pk .row5{display:flex;justify-content:center;gap:4px}
.pk .row5 .card{--w:min(18cqw,30cqh);cursor:pointer}
.pk .rkname{text-align:center;font-family:"Dela Gothic One";font-size:clamp(18px,6cqw,26px);color:var(--gold);min-height:22px;text-shadow:0 2px 0 #000}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function evalHand(cs){
  const r=cs.map(c=>c.r).sort((a,b)=>a-b), s=new Set(cs.map(c=>c.s)).size===1;
  const cnt={}; r.forEach(x=>cnt[x]=(cnt[x]||0)+1); const v=Object.values(cnt).sort((a,b)=>b-a);
  const uniq=Object.keys(cnt).length===5, royal=uniq&&r.join()==='1,10,11,12,13';
  const str=uniq&&(r[4]-r[0]===4||royal);
  if(s&&royal) return 0; if(s&&str) return 1; if(v[0]===4) return 2; if(v[0]===3&&v[1]===2) return 3;
  if(s) return 4; if(str) return 5; if(v[0]===3) return 6; if(v[0]===2&&v[1]===2) return 7;
  if(v[0]===2){ const p=+Object.keys(cnt).find(k=>cnt[k]===2); if(p===1||p>=11) return 8; }
  return -1;
}
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine pk">${infoRow()}
    ${cabinet('t-casino',`<div class="screen" style="padding:6px;background:linear-gradient(180deg,#e9c46a,#9a6a10)"><div class="felt">
      <div class="payG">${PAY.map(([n,x],i)=>`<div data-r="${i}">${n}<b>x${x}</b></div>`).join('')}</div>
      <div class="rkname" data-rk></div>
      <div class="row5" data-cards></div>
    </div></div>`)}
    <div class="msg" data-msg>BETして DEAL</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t07')}"><span>DEAL</span></button><button class="sideBtn" data-how>あそびかた<small>役のきまり</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('poker',[100,500,1000,5000,10000,'ALL'],100); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onclick=go;
  m.querySelector('[data-how]').onclick=()=>howTo('たい焼きポーカー',`5枚配られたら、残したいカードをタップして <b>HOLD</b>。<br>もう一度ボタンを押すと、HOLDしていないカードを引きなおします。できた役で配当が決まります（BETの何倍か）。<br>ワンペアはJ・Q・K・Aのペアだけが役になります。<br>マークは4種類のたい焼き（ふつう・ときめき・抹茶・こげ）。<br><br>上手に残すと、ずっと遊べば BET の99％くらいが戻る台です。`);
  const wrap=q('[data-cards]'); for(let i=0;i<5;i++) wrap.appendChild(cardEl(null,{back:true}));
  q('[data-bet]').textContent=fmt(bet.get());
}
function hl(r){ st.querySelectorAll('.payG div').forEach(t=>t.classList.toggle('on',+t.dataset.r===r)); }
function drawCards(anim){
  const wrap=q('[data-cards]'); wrap.innerHTML='';
  hand.forEach((c,i)=>{ const e=cardEl(c,{cls:(held[i]?'hold ':'')+(anim&&!held[i]?'flip':'')}); e.onclick=()=>toggle(i); wrap.appendChild(e); });
}
function toggle(i){ if(phase!==1) return; held[i]=!held[i]; Snd.click(); q('[data-cards]').children[i].classList.toggle('hold',held[i]); }
// 自動HOLDのおすすめ（かんたん版）：役があればその札、なければ高いペア候補やフラッシュ・ストレートの4枚
function suggest(){
  const r=evalHand(hand); held=[0,0,0,0,0].map(()=>false);
  const cnt={}; hand.forEach(c=>cnt[c.r]=(cnt[c.r]||0)+1);
  if(r>=0&&r<=5){ held=held.map(()=>true); return; }
  if(r===6||r===7||r===8){ hand.forEach((c,i)=>held[i]=cnt[c.r]>=2); return; }
  const bySuit=[0,1,2,3].map(s=>hand.map((c,i)=>c.s===s?i:-1).filter(i=>i>=0)).find(a=>a.length===4);
  if(bySuit){ bySuit.forEach(i=>held[i]=true); return; }
  const pairs=Object.keys(cnt).filter(k=>cnt[k]===2); if(pairs.length){ hand.forEach((c,i)=>held[i]=cnt[c.r]===2); return; }
  hand.forEach((c,i)=>held[i]=c.r===1||c.r>=11);
}
async function go(){
  if(busy) return; Snd.init();
  if(phase===0){
    const b=bet.get(); if(b<=0||!pay(b)){ setMsg('あんこが足りないよ'); return; }
    busy=true; b0=b; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0'; bet.el.disabled=true; hl(-9); q('[data-rk]').textContent='';
    deck=newDeck(1); hand=[0,1,2,3,4].map(()=>deck.pop()); held=[0,0,0,0,0].map(()=>false);
    const wrap=q('[data-cards]'); wrap.innerHTML='';
    for(let i=0;i<5;i++){ const e=cardEl(hand[i],{cls:'deal'}); e.onclick=()=>toggle(i); wrap.appendChild(e); Snd.draw(); await sleep(110); }
    suggest(); drawCards(false);
    const r=evalHand(hand); if(r>=0){ hl(r); q('[data-rk]').textContent=PAY[r][0]; }
    phase=1; q('[data-go] span').textContent='DRAW'; setMsg('残すカードをタップ（おすすめをえらんであります）'); busy=false; return;
  }
  busy=true; phase=2;
  for(let i=0;i<5;i++) if(!held[i]){ hand[i]=deck.pop(); }
  const wrap=q('[data-cards]');
  for(let i=0;i<5;i++) if(!held[i]){ const e=cardEl(hand[i],{cls:'flip'}); wrap.children[i].replaceWith(e); Snd.draw(); await sleep(150); }
  [...wrap.children].forEach(e=>e.classList.remove('hold'));
  const r=evalHand(hand); hl(r);
  await sleep(200);
  if(r>=0){
    const w=b0*PAY[r][1]; gain(w); q('[data-win]').textContent=fmt(w); q('[data-rk]').textContent=PAY[r][0];
    [...wrap.children].forEach(e=>e.classList.add('glow'));
    if(r<=2) banner(PAY[r][0].length>8?'大当たり！':PAY[r][0],'gold');
    celebrate(w,b0,q('.felt')); setMsg(`${PAY[r][0]}！ ${fmt(w)} あんこ`,true);
  } else { q('[data-rk]').textContent='役なし'; Snd.lose(); setMsg('役なし…'); [...wrap.children].forEach(e=>e.classList.add('dim')); }
  phase=0; q('[data-go] span').textContent='DEAL'; bet.el.disabled=false; busy=false;
}
TI.add({id:'poker',area:'casino',name:'たい焼きポーカー',
  mount(s){ st=s; css(); busy=false; phase=0; render(); },
  busy:()=>busy||phase===1,
});
})();
