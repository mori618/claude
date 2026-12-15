/* C04 ハイ＆ロー・C05 大将のブラックジャック・C06 ポーカー・C07 バカラ・C08 大将のチンチロ（統合仕様書2.3 第07章）
   手順のある5卓。枠は ckit.js の casinoCustom、数字は logic/v2c.js と BJ・PK・BC */
(function(){
v2css('c0408Css',`
.ck .row{display:flex;justify-content:center;align-items:center}
.ck .hand{display:flex;justify-content:center;min-height:calc(var(--cw)*1.42)}
.ck .hand .card{--w:var(--cw);margin-left:calc(var(--cw)*-.28)}
.ck .hand .card:first-child{margin-left:0}
.ck .tot{display:inline-block;font-family:"Dela Gothic One";font-size:15px;min-width:34px;text-align:center;padding:0 7px;border-radius:10px;background:#000a;color:#fff;box-shadow:0 0 0 2px #d9a83a}
.ck .tot.bust{background:#7a0a1e}.ck .tot.top{background:linear-gradient(180deg,#ffd23f,#ff9e1b);color:#6d0a1e}
.ck .who{font-weight:800;font-size:12px;color:#ffe9d6;display:flex;align-items:center;justify-content:center;gap:6px}
.ck .midLine{font-family:"Dela Gothic One";font-size:11px;letter-spacing:2px;color:#ffe9a8;padding:1px 12px;border-radius:20px;border:1px solid #ffd23f55;background:#0003}
.ck .slow{animation:ckSlow .8s ease-in-out}
@keyframes ckSlow{0%{transform:rotateY(90deg) scale(1.15)}60%{transform:rotateY(0) scale(1.15)}100%{transform:none}}
/* C04 */
.c04 .hl{display:flex;flex-direction:column;align-items:center;gap:5px;width:100%;height:100%;justify-content:center;--cw:min(24cqw,40cqh)}
.c04 .hl .two{display:flex;align-items:center;gap:5cqw}
.c04 .hl .two .card{--w:var(--cw)}
.c04 .hl .arrow{font-family:"Dela Gothic One";font-size:20px;color:#ffd23f}
.c04 .ladder{display:flex;gap:3px}
.c04 .ladder i{width:min(6.5cqw,22px);height:10px;border-radius:3px;background:#ffffff22}
.c04 .ladder i.on{background:linear-gradient(90deg,#ffd23f,#ff9e1b);box-shadow:0 0 6px #ffd23f}
.c04 .now{font-weight:800;font-size:12px;color:#ffe9d6}.c04 .now b{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(16px,6cqw,22px);color:var(--gold)}
/* C05 */
.c05 .bjT{display:flex;flex-direction:column;justify-content:space-evenly;align-items:center;width:100%;height:100%;--cw:min(21cqw,25cqh)}
.c05 .hand:empty{width:calc(var(--cw)*1.7);height:calc(var(--cw)*1.42);border:2px dashed rgba(255,236,200,.35);border-radius:10px}
/* C06 */
.c06 .pkT{display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;width:100%;height:100%;gap:4px;--cw:min(17.5cqw,30cqh)}
.c06 .pay{display:grid;grid-template-columns:1.25fr 1fr;gap:1px 10px;width:84%;margin-right:10%;padding:5px 8px;border-radius:10px;background:rgba(0,0,0,.32);border:1px solid rgba(255,210,63,.35);font-weight:800;font-size:clamp(9px,3cqw,11px);color:#e8c9b0;line-height:1.35;white-space:nowrap}
.c06 .pay span:first-child{grid-column:1/3;justify-content:center;gap:10px}
.c06 .tapHint{font-size:11px;font-weight:800;color:#f5dcc0;opacity:.85;min-height:1.3em}
.c06 .pay span{display:flex;justify-content:space-between;padding:0 4px;border-radius:4px}
.c06 .pay b{font-family:"Dela Gothic One";font-weight:400;color:var(--gold)}
.c06 .pay span.hit{background:#ffd23f;color:#5a1e00}.c06 .pay span.hit b{color:#6d0a1e}
.c06 .five{display:flex;gap:1.5cqw;justify-content:center;padding-bottom:16px}
.c06 .five .card{--w:var(--cw);cursor:pointer}
.c06 .hand-name{font-family:"Dela Gothic One";font-size:clamp(14px,5cqw,19px);color:#fff;min-height:1.3em;-webkit-text-stroke:1px #3a1a00}
/* C07 */
.c07 .bcT{display:flex;flex-direction:column;align-items:center;justify-content:space-between;width:100%;height:100%;gap:4px;--cw:min(14cqw,24cqh)}
.c07 .sides{display:grid;grid-template-columns:1fr 1fr;gap:4cqw;width:100%;margin-top:clamp(30px,10cqw,46px)}
.c07 .side{display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 2px;border-radius:12px;background:#0003;box-shadow:inset 0 0 0 2px #ffffff22}
.c07 .side.win{box-shadow:inset 0 0 0 3px var(--gold),0 0 14px #ffd23f}
.c07 .side h4{margin:0;font-family:"Dela Gothic One";font-weight:400;font-size:13px;color:#fff}
.c07 .side.p h4{color:#8ac8ff}.c07 .side.b h4{color:#ff8a9a}
.c07 .side .hand{min-height:calc(var(--cw)*1.42)}
.c07 .side .hand .card{margin-left:calc(var(--cw)*-.18)}
.c07 .side .hand .card.third{transform:rotate(90deg);margin-left:calc(var(--cw)*.12)}
.c07 .bpick{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;width:100%}
.c07 .bpick button{min-height:42px;border:none;border-radius:12px;font-family:"Dela Gothic One";font-size:15px;color:#fff;box-shadow:0 3px 0 #0008;opacity:.55;line-height:1.1}
.c07 .bpick button small{display:block;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:10px}
.c07 .bpick .p{background:linear-gradient(180deg,#2a7ad8,#0a3a7a)}.c07 .bpick .b{background:linear-gradient(180deg,#e8304a,#9a0a1e)}.c07 .bpick .t{background:linear-gradient(180deg,#2fa86c,#11573a)}
.c07 .bpick button.on{opacity:1;box-shadow:0 0 0 3px var(--gold),0 3px 0 #0008}
.c07 .press{position:relative;overflow:hidden}
.c07 .press i{position:absolute;left:0;top:0;bottom:0;width:0;background:#ffd23f66}
.c07 .peek{transition:transform .2s}
/* C08 */
.c08 .ccT{display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;width:100%;height:100%;gap:4px}
.c08 .don{position:relative;display:flex;align-items:center;justify-content:center;gap:3cqw;width:min(78cqw,64cqh*1.7);aspect-ratio:2.2;border-radius:50%;
  background:radial-gradient(ellipse at 50% 35%,#fff8e8,#e8d8b8 55%,#b89868 72%,#7a2a1a 74%,#c8402a 86%,#5a1a0a);box-shadow:inset 0 -6px 14px #0006,0 8px 14px #000a}
.c08 .don .die{--d:min(14cqw,26cqh)}
.c08 .tries{display:flex;flex-direction:column;align-items:center;gap:2px;font-weight:800;font-size:12px;color:#ffe9d6;min-height:3.6em}
.c08 .tries b{font-family:"Dela Gothic One";font-weight:400;color:var(--gold)}
.c08 .vs{display:grid;grid-template-columns:1fr auto 1fr;gap:6px;align-items:center;width:100%;text-align:center}
.c08 .vs div{padding:3px 4px;border-radius:10px;background:#0004;font-weight:800;font-size:11px;color:#e8c9b0}
.c08 .vs div b{display:block;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(14px,4.8cqw,18px);color:#fff}
.c08 .vs div.win{box-shadow:0 0 0 2px var(--gold),0 0 10px #ffd23f}.c08 .vs div.win b{color:var(--gold)}
.c08 .vs i{font-family:"Dela Gothic One";font-style:normal;color:#ffd23f}
`);
const cname=c=>`${SUITS[c.s].name}の${RANKS[c.r-1]}`;
const HL=V2C.HL;

/* ===== C04 たい焼きハイ＆ロー ===== */
casinoCustom({id:'C04',name:'たい焼きハイ＆ロー',cap:100,sec:15,rtp:'1回ごとに還元 99%',maxPay:'100倍',
  idleMsg:'掛け金を決めて 配る',goLabel:'配る',
  how:'1〜13の札が1枚出ます。次の札がそれより<b>上</b>か<b>下</b>かを当てます。同じ数は引き直し。<br>当たると、いまの額が「0.99×12÷その方向の札の数」倍に増え、出た札を新しい基準に続けるか受け取るかを選べます。外れると0。<br>最大10勝まで。成功したときの額が最初の掛け金の100倍をこえる方向は選べません。両方選べなくなったらその場で受け取りです。<br>続けること自体が延長なので、ほかの卓の「勝ち分だけで延長」はありません。',
  maxNote:'受け取る額は最後に1あんこ未満を切り捨てます。',
  odds:'1回の当たり 1/12〜11/12　当たれば 約1.1倍〜11.9倍　最大 100倍',
  tip:'どの基準札でも、1回ごとの期待値は99%です。早めに受け取っても続けても損得は同じなので、どきどきの量で選べます。',
  scene:()=>`<div class="hl"><div class="ladder" data-l>${'<i></i>'.repeat(10)}</div><div class="two"><div data-b></div><span class="arrow" data-ar>?</span><div data-n></div></div><div class="now" data-now>上か下か、当てるほど増える</div></div>`,
  idle(ctx){ ctx.q('[data-b]').replaceChildren(cardEl(null,{back:true})); ctx.q('[data-n]').replaceChildren(cardEl(null,{back:true})); ctx.q('[data-ar]').textContent='?';
    ctx.q('[data-l]').querySelectorAll('i').forEach(i=>i.classList.remove('on')); ctx.q('[data-now]').textContent='上か下か、当てるほど増える'; },
  async run(ctx,bet){
    let base=HL.base(), cur=bet, wins=0;
    const B=ctx.q('[data-b]'), N=ctx.q('[data-n]'), now=ctx.q('[data-now]'), lad=[...ctx.q('[data-l]').children];
    const show=()=>{ now.innerHTML=wins?`${wins}勝　いまの額 <b>${fmt(Math.floor(cur))}</b>`:`掛け金 <b>${fmt(bet)}</b>　上か下か`; lad.forEach((x,i)=>x.classList.toggle('on',i<wins)); };
    B.replaceChildren(cardEl({s:ri(4),r:base},{cls:'flipIn'})); Snd.stop(); show();
    // 基準札に使うマークは見た目だけ（数字だけで決まる）
    for(;;){
      if(wins>=HL.MAXW){ ctx.msg('10勝！ ここで受け取り',true); break; }
      const up=HL.can(cur,base,1,bet), dn=HL.can(cur,base,-1,bet);
      if(!up&&!dn){ ctx.msg('100倍の手前。ここで受け取り',true); break; }
      ctx.msg(wins?'続ける？ 受け取る？':`${base}より上か下か`);
      const nUp=HL.n(base,1), nDn=HL.n(base,-1);
      const list=[{v:1,label:'上 ▲',sub:up?`${nUp}/12 → ${fmt(Math.floor(HL.next(cur,base,1)))}`:'選べない',off:!up,cls:'red'},
        {v:-1,label:'下 ▼',sub:dn?`${nDn}/12 → ${fmt(Math.floor(HL.next(cur,base,-1)))}`:'選べない',off:!dn}];
      if(wins) list.push({v:0,label:'受け取る',sub:fmt(Math.floor(cur)),cls:'gold'});
      const dir=await ctx.acts(list); if(!ctx.alive()) return;
      if(dir===0) break;
      ctx.q('[data-ar]').textContent=dir>0?'▲':'▼';
      const v=HL.draw(base), c={s:ri(4),r:v}; N.replaceChildren(cardEl(null,{back:true}));
      Snd.drum(6); if(!await ctx.wait(650)) return;
      const el=cardEl(c,{cls:'slow'}); N.replaceChildren(el); Snd.stop(); if(!await ctx.wait(500)) return;
      if(HL.hit(base,v,dir)){ cur=HL.next(cur,base,dir); wins++; el.classList.add('glow'); Snd.coin(); ctx.hold(cur); show(); ctx.msg(`${v}　当たり！`,true);
        if(!await ctx.wait(700)) return; base=v; B.replaceChildren(cardEl(c,{cls:'deal'})); N.replaceChildren(cardEl(null,{back:true})); ctx.q('[data-ar]').textContent='?'; }
      else { el.classList.add('dim'); ctx.hold(0); return {pay:0,said:`${v}　外れ（${wins}勝で終了）`}; }
    }
    const pay=Math.floor(cur); return {pay,said:`${wins}勝で受け取り`};
  }});

/* ===== C05 大将のブラックジャック ===== */
const BJn=(hd)=>BJ.total(hd);
casinoCustom({id:'C05',name:'大将のブラックジャック',cap:100,sec:20,dealer:'t03',ext:'card',rtp:'おすすめ通りで 約99%',maxPay:'2.5倍',
  idleMsg:'掛け金を決めて 配る',
  how:'カードの合計を21に近づけて大将と勝負します。21をこえたら負け。J・Q・Kは10、Aは1か11の都合のいいほう。<br><b>ヒット</b>でもう1枚、<b>スタンド</b>で止める、<b>ダブル</b>は最初の2枚のときだけ掛け金を同じ額だけ足して1枚だけ引きます。<br>大将はソフト17を含めて17以上で止まります。最初の2枚で21（ブラックジャック）なら2.5倍、ふつうの勝ちは2倍、同点は戻ります。毎回新しい52枚、分割はありません。',
  odds:'ブラックジャック 2.5倍　勝ち 2倍　同点は戻る',
  tip:'光っているボタンは基本戦略のおすすめです。迷ったらおすすめ通りに。',
  scene:()=>`<div class="bjT"><div class="who">大将 <span class="tot" data-dt>-</span></div><div class="hand" data-dh></div><div class="midLine">大将は17で止まる</div><div class="hand" data-ph></div><div class="who">あなた <span class="tot" data-pt>-</span></div></div>`,
  idle(ctx){ ['[data-dh]','[data-ph]'].forEach(s=>ctx.q(s).innerHTML=''); ctx.q('[data-dt]').textContent='-'; ctx.q('[data-pt]').textContent='-'; ctx.q('[data-pt]').className='tot'; ctx.q('[data-dt]').className='tot'; },
  async run(ctx,bet){
    const deck=newDeck(1), P=[], D=[]; let hidden=true, total=bet;
    const PH=ctx.q('[data-ph]'), DH=ctx.q('[data-dh]');
    const tot=()=>{ const pt=BJn(P), a=ctx.q('[data-pt]'); a.textContent=P.length?pt:'-'; a.className='tot'+(pt>21?' bust':BJ.isBJ(P)?' top':'');
      const vis=hidden?D.slice(0,1):D, dt=BJn(vis), b=ctx.q('[data-dt]'); b.textContent=vis.length?dt+(hidden&&D.length>1?'+?':''):'-'; b.className='tot'+(dt>21?' bust':!hidden&&BJ.isBJ(D)?' top':''); };
    const give=async(hd,el,back)=>{ const c=deck.pop(); hd.push(c); el.appendChild(cardEl(back?null:c,{back,cls:'deal'})); Snd.tick(); tot(); return ctx.wait(330); };
    // いまスタンドしたら：残りの山の順で大将が引いたときの払出（途中で離れたときに使う）
    const standNow=()=>{ const d=[...D], k=[...deck]; while(BJ.dealerHits(d)) d.push(k.pop()); return Math.floor(total*BJ.settle(P,d).mult); };
    ctx.face('t03'); ctx.msg('配るぞ');
    if(!await give(P,PH)) return; if(!await give(D,DH)) return; if(!await give(P,PH)) return; if(!await give(D,DH,true)) return;
    const reveal=async()=>{ hidden=false; DH.children[1].replaceWith(cardEl(D[1],{cls:'slow'})); Snd.drum(5); tot(); return ctx.wait(800); };
    if(BJ.isBJ(P)||BJ.isBJ(D)){ if(!await reveal()) return; }
    else {
      for(;;){
        ctx.hold(standNow());
        const pt=BJn(P); if(pt>=21) break;
        const canD=P.length===2&&TI.S.hand>=bet, rec=BJ.suggest(P,D[0],canD);
        ctx.msg(`${pt}。もう1枚？`);
        const a=await ctx.acts([{v:'hit',label:'ヒット',sub:'もう1枚',rec:rec==='hit',cls:'red'},{v:'stand',label:'スタンド',sub:'ここで勝負',rec:rec==='stand'},{v:'dbl',label:'ダブル',sub:canD?`＋${fmt(bet)}で1枚`:'いまは不可',off:!canD,rec:rec==='dbl',cls:'gold'}]);
        if(!ctx.alive()) return;
        if(a==='stand') break;
        if(a==='dbl'){ if(!ctx.more(bet)){ ctx.msg('あんこが足りない'); continue; } total+=bet; ctx.msg(`ダブル！ 掛け金 ${fmt(total)}`,true); if(!await give(P,PH)) return; break; }
        if(!await give(P,PH)) return;
      }
      ctx.clearActs();
      if(BJn(P)<=21){ if(!await reveal()) return; while(BJ.dealerHits(D)){ ctx.msg('大将が引く…'); if(!await give(D,DH)) return; if(!await ctx.wait(250)) return; } }
      else { hidden=false; DH.children[1].replaceWith(cardEl(D[1],{cls:'flip'})); tot(); }
    }
    const s=BJ.settle(P,D), pay=Math.floor(total*s.mult);
    ctx.face(s.mult>1?'t15':'t03');
    const words={bust:'バスト',bj:'ブラックジャック！',dbj:'大将のブラックジャック',push:'同点',dbust:'大将がバスト',win:`${BJn(P)}対${BJn(D)}で勝ち`,lose:`${BJn(P)}対${BJn(D)}で負け`};
    return {pay,said:words[s.id]};
  }});

/* ===== C06 たい焼きポーカー ===== */
casinoCustom({id:'C06',name:'たい焼きポーカー',cap:100,sec:15,ext:'card',rtp:'おすすめ通りで 約99.5%',maxPay:'250倍',
  idleMsg:'掛け金を決めて 配る',
  how:'5枚配られます。残したい札をタップして選び、残りを1回だけ交換します。交換した札は山に戻しません。<br>役は一番上のものだけ。払出（総払出）はロイヤル250倍、ストレートフラッシュ50倍、フォーカード25倍、フルハウス9倍、フラッシュ6倍、ストレート4倍、スリーカード3倍、ツーペア2倍、J以上のペア1倍（戻る）。<br>最初は、よく知られたかんたん戦略のおすすめが選ばれています。タップで変えられます。',
  odds:'J以上のペアで戻る　ツーペア 2倍　ロイヤル 250倍',
  tip:'おすすめはジャックス・オア・ベターのかんたん戦略です。',
  scene:()=>`<div class="pkT"><div class="pay" data-pay>${PK.PAY.map((p,i)=>`<span data-i="${i}">${V2C.PKNAME[i]}<b>${p[1]}</b></span>`).join('')}</div><div class="hand-name" data-hn></div><div class="five" data-f></div><div class="tapHint" data-th></div></div>`,
  idle(ctx){ const f=ctx.q('[data-f]'); f.innerHTML=''; for(let i=0;i<5;i++) f.appendChild(cardEl(null,{back:true})); ctx.q('[data-hn]').textContent=''; ctx.q('[data-th]').textContent=''; ctx.q('[data-pay]').querySelectorAll('span').forEach(s=>s.classList.remove('hit')); },
  async run(ctx,bet){
    const deck=newDeck(1), F=ctx.q('[data-f]'), hn=ctx.q('[data-hn]');
    let hand=[0,1,2,3,4].map(()=>deck.pop()), held=PK.suggest(hand);
    const name=i=>i>=0?V2C.PKNAME[i]:'役なし';
    const lit=i=>ctx.q('[data-pay]').querySelectorAll('span').forEach(s=>s.classList.toggle('hit',+s.dataset.i===i));
    F.innerHTML='';
    for(let i=0;i<5;i++){ const el=cardEl(hand[i],{cls:'deal'}); F.appendChild(el); Snd.tick(); if(!await ctx.wait(140)) return; }
    const sync=()=>{ [...F.children].forEach((el,i)=>el.classList.toggle('hold',held[i])); const r=PK.evalHand(hand); hn.textContent=`いま ${name(r)}`; lit(r);
      const k=held.filter(Boolean).length, ch=PK.chase(hand,held); ctx.msg(k===5?'全部残す':`${5-k}枚を交換${ch?`　あと1枚で${ch}`:''}`); };
    sync(); ctx.hold(Math.floor(bet*(PK.PAY[PK.evalHand(hand)]?.[1]||0)));
    let tapOn=true; ctx.q('[data-th]').textContent='札をタップで 残す／交換 を切り替え';
    F.onclick=e=>{ if(!tapOn) return; const el=e.target.closest('.card'); if(!el) return; const i=[...F.children].indexOf(el); held[i]=!held[i]; Snd.click(); sync(); };
    const rec=PK.suggest(hand);
    for(;;){
      const k=held.filter(Boolean).length;
      const a=await ctx.acts([{v:'draw',label:k===5?'このまま勝負':`${5-k}枚 交換`,sub:'1回だけ',cls:'red'},{v:'rec',label:'おすすめに戻す',sub:'かんたん戦略'}]);
      if(!ctx.alive()) return;
      if(a==='rec'){ held=[...rec]; sync(); continue; }
      break;
    }
    tapOn=false; ctx.q('[data-th]').textContent='';
    for(let i=0;i<5;i++){ if(held[i]) continue; const c=deck.pop(); hand[i]=c; F.children[i].replaceWith(cardEl(null,{back:true})); }
    if(!await ctx.wait(300)) return;
    for(let i=0;i<5;i++){ if(held[i]) continue; F.children[i].replaceWith(cardEl(hand[i],{cls:'flip'})); Snd.stop(); if(!await ctx.wait(260)) return; }
    [...F.children].forEach(el=>el.classList.remove('hold'));
    const r=PK.evalHand(hand), pay=r>=0?Math.floor(bet*PK.PAY[r][1]):0; lit(r); hn.textContent=name(r);
    if(r>=0) [...F.children].forEach(el=>el.classList.add('glow'));
    ctx.hold(pay); if(!await ctx.wait(400)) return;
    return {pay,said:name(r)};
  }});

/* ===== C07 たい焼きバカラ ===== */
let bside='p';
casinoCustom({id:'C07',name:'たい焼きバカラ',cap:100,sec:12,ext:'card',rtp:'還元 98.8%前後',maxPay:'10倍',
  idleMsg:'プレイヤー・バンカー・同点から選んで 配る',
  how:'プレイヤー（P）とバンカー（B）に札が配られ、合計の下1けたが9に近いほうが勝ち。Aは1、10と絵札は0。<br>3枚目はきまりで自動です。どちらが勝つか、同点かを1つ選びます。<br>払出はPが2倍、Bが1.95倍、同点が10倍。同点のときP・Bに賭けた分は戻ります。毎回8組の山を混ぜます。<br>最後の1枚は、ボタンを長押ししてめくります。',
  odds:'P 2倍　B 1.95倍　同点 10倍',
  tip:'Pは約44.6%、Bは約45.9%、同点は約9.5%で起きます。',
  scene:()=>`<div class="bcT"><div class="sides"><div class="side p"><h4>プレイヤー <span class="tot" data-ps>-</span></h4><div class="hand" data-p></div></div><div class="side b"><h4>バンカー <span class="tot" data-bs>-</span></h4><div class="hand" data-b></div></div></div>
    <div class="bpick" data-bp><button class="p" data-s="p">P<small>2倍</small></button><button class="b" data-s="b">B<small>1.95倍</small></button><button class="t" data-s="t">同点<small>10倍</small></button></div></div>`,
  idle(ctx){ ctx.q('[data-p]').innerHTML=''; ctx.q('[data-b]').innerHTML=''; ['[data-ps]','[data-bs]'].forEach(s=>ctx.q(s).textContent='-'); ctx.q('.side.p').classList.remove('win'); ctx.q('.side.b').classList.remove('win');
    const bp=ctx.q('[data-bp]'); const sync=()=>bp.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.s===bside)); sync();
    bp.onclick=e=>{ const b=e.target.closest('[data-s]'); if(!b||ctx.q('.machine').classList.contains('playing')) return; Snd.click(); bside=b.dataset.s; sync(); }; },
  async run(ctx,bet){
    const side=bside, deck=newDeck(8), r=BC.deal(()=>deck.pop()), pay=BC.payout(side,r.res,bet);
    ctx.hold(pay); // 結果は先に決めて保存
    const H={p:ctx.q('[data-p]'),b:ctx.q('[data-b]')}, hands={p:[],b:[]};
    const pts=k=>BC.pts(hands[k]);
    const setPts=()=>{ ctx.q('[data-ps]').textContent=hands.p.length?pts('p'):'-'; ctx.q('[data-bs]').textContent=hands.b.length?pts('b'):'-'; };
    ctx.msg(`${side==='p'?'プレイヤー':side==='b'?'バンカー':'同点'}に ${fmt(bet)}`);
    const last=r.order.length-1;
    for(let i=0;i<r.order.length;i++){
      const [k,j]=r.order[i], c=k==='p'?r.P[j]:r.B[j];
      if(i<last){ hands[k].push(c); H[k].appendChild(cardEl(c,{cls:'deal'+(j===2?' third':'')})); Snd.tick(); setPts(); if(!await ctx.wait(j===2?700:420)) return; continue; }
      // 最後の1枚は長押しでめくる
      const back=cardEl(null,{back:true,cls:'deal'+(j===2?' third':'')}); H[k].appendChild(back);
      ctx.msg(`最後の1枚（${k==='p'?'プレイヤー':'バンカー'}）`,true);
      const a=ctx.q('[data-acts]'); a.innerHTML=''; const btn=h(`<button class="press gold"><i></i>長押しでめくる<small>指をはなさずに</small></button>`); a.appendChild(btn);
      await new Promise(res=>{ let t=null,t0=0; const fill=btn.querySelector('i');
        const step=()=>{ const p=Math.min(1,(performance.now()-t0)/900); fill.style.width=p*100+'%'; back.style.transform=`${j===2?'rotate(90deg) ':''}rotateY(${p*60}deg)`; if(p>=1){ t=null; res(); } else t=requestAnimationFrame(step); };
        btn.onpointerdown=e=>{ e.preventDefault(); Snd.drum(4); t0=performance.now(); t=requestAnimationFrame(step); };
        const stop=()=>{ if(t){ cancelAnimationFrame(t); t=null; fill.style.width='0'; back.style.transform=j===2?'rotate(90deg)':''; } };
        btn.onpointerup=btn.onpointerleave=btn.onpointercancel=stop; });
      if(!ctx.alive()) return; a.innerHTML='';
      hands[k].push(c); back.replaceWith(cardEl(c,{cls:'slow'+(j===2?' third':'')})); Snd.stop(); setPts(); if(!await ctx.wait(700)) return;
    }
    if(r.res!=='t') ctx.q(`.side.${r.res}`).classList.add('win'); else { ctx.q('.side.p').classList.add('win'); ctx.q('.side.b').classList.add('win'); }
    const said=r.res==='t'?`${r.p}対${r.b}で同点`:`${r.p}対${r.b}で${r.res==='p'?'プレイヤー':'バンカー'}の勝ち${r.natural?'（ナチュラル）':''}`;
    return {pay,said};
  }});

/* ===== C08 大将のチンチロ ===== */
const ccStr=d=>d.join('・');
casinoCustom({id:'C08',name:'大将のチンチロ',cap:100,sec:15,dealer:'t03',ext:'card',rtp:'還元 約95%',maxPay:'1.9倍',
  idleMsg:'掛け金を決めて 勝負',goLabel:'勝負',
  how:'大将とあなたが、それぞれ丼にサイコロを3つ振ります。役が出なければ3回まで振れます。<br>強い順に ピンゾロ（1・1・1）、ほかのゾロ目（高いほど強い）、シゴロ（4・5・6）、ペアの残りの目（6〜1）、目なし、ヒフミ（1・2・3）。<br>大将より強ければ1.9倍、同じなら戻る、弱ければ0。振るボタンの長さは演出だけで、結果には関係しません。',
  odds:'勝ち 1.9倍　同じ役は戻る',
  tip:'大将が先に振ります。目の出方は親子で同じ確率です。',
  scene:()=>`<div class="ccT"><div class="vs"><div data-bo>大将<b>-</b></div><i>VS</i><div data-me>あなた<b>-</b></div></div><div class="don" data-don></div><div class="tries" data-tr>3回まで振れる</div></div>`,
  idle(ctx){ const d=ctx.q('[data-don]'); d.innerHTML=''; d.append(dieEl(1),dieEl(2),dieEl(3)); ctx.q('[data-tr]').textContent='3回まで振れる';
    ctx.q('[data-bo]').innerHTML='大将<b>-</b>'; ctx.q('[data-me]').innerHTML='あなた<b>-</b>'; ctx.q('[data-bo]').className=''; ctx.q('[data-me]').className=''; },
  async run(ctx,bet){
    const boss=V2C.ccSet(), me=V2C.ccSet(), p10=V2C.ccPay10(me.rank,boss.rank), pay=V2C.payOf(bet,p10);
    ctx.hold(pay);
    const don=ctx.q('[data-don]'), ds=[...don.children], tr=ctx.q('[data-tr]');
    const throwIt=async(d)=>{ const stop=rollDice(ds); if(!await ctx.wait(800)){ stop(); return false; } stop(); ds.forEach((x,i)=>{ x.classList.remove('hit','dim'); setDie(x,d[i]); }); Snd.stop(); return ctx.wait(450); };
    ctx.face('t03'); ctx.msg('大将が振る…'); const lines=[];
    for(const d of boss.tries){ if(!await throwIt(d)) return; const rk=V2C.ccRank(d); lines.push(`大将 ${ccStr(d)}　<b>${V2C.ccName(rk)}</b>`); tr.innerHTML=lines.slice(-3).join('<br>'); }
    ctx.q('[data-bo]').innerHTML=`大将<b>${V2C.ccName(boss.rank)}</b>`;
    if(!await ctx.wait(500)) return;
    lines.length=0;
    for(let i=0;i<me.tries.length;i++){
      ctx.msg(i?`目なし。あと${3-i}回`:'あなたの番');
      const a=await ctx.acts([{v:1,label:'振る',sub:`${i+1}回目`,cls:'red'}]); if(!ctx.alive()||!a) return;
      if(!await throwIt(me.tries[i])) return; const rk=V2C.ccRank(me.tries[i]); lines.push(`あなた ${ccStr(me.tries[i])}　<b>${V2C.ccName(rk)}</b>`); tr.innerHTML=lines.join('<br>');
    }
    ctx.clearActs();
    ctx.q('[data-me]').innerHTML=`あなた<b>${V2C.ccName(me.rank)}</b>`;
    if(me.rank>boss.rank) ctx.q('[data-me]').className='win'; else if(me.rank<boss.rank){ ctx.q('[data-bo]').className='win'; ctx.face('t03'); }
    if(me.rank!==boss.rank) ds.forEach(x=>x.classList.add(me.rank>boss.rank?'hit':'dim'));
    return {pay,said:`${V2C.ccName(me.rank)} 対 ${V2C.ccName(boss.rank)}`};
  }});
})();
