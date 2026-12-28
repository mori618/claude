/* C06 たい焼きポーカー（2026-12-28 作り直し）
   捨てる札を自分で選ぶ（なぞってまとめて選べる）。来た札は伏せたまま、なぞるか「めくる」で1枚ずつ開く。
   開くたびに、もう届かない役が上の表から消える。役・配当・おすすめの選び方は logic/poker.js のまま */
(function(){
const SE=CT.SE, NAME=V2C.PKNAME;
v2css('c06Css',`
.c06 .pkT{position:relative;width:100%;flex:1;min-height:250px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:6px;container-type:size;--cw:min(18.4cqw,24cqh)}
.c06 .pay{width:100%;padding:0 46px 0 6px;display:grid;grid-template-columns:1fr;gap:1px;font-weight:800;font-size:clamp(12px,min(3.9cqw,4.7cqh),15px);line-height:1.32;color:#fff;white-space:nowrap}
.c06 .pay span{display:flex;justify-content:space-between;padding:0 8px;border-radius:6px;transition:opacity .15s}
.c06 .pay b{font-family:"Dela Gothic One";font-weight:400;color:var(--gold)}
.c06 .pay span.out{opacity:.22}
.c06 .pay span.hit{background:var(--gold);color:#4a1a00}.c06 .pay span.hit b{color:#4a1a00}
.c06 .five{display:flex;gap:1.4cqw;justify-content:center;width:100%;flex:none;padding:0 0 12px;touch-action:none}
.c06 .five .card{--w:var(--cw);margin:0;cursor:pointer;transition:transform .1s,filter .1s}
.c06 .five .card.cut{transform:translateY(12px);filter:brightness(.42)}
.c06 .five .card.won{box-shadow:0 0 0 3px var(--gold),0 4px 8px rgba(0,0,0,.45)}
.c06 .five .none{width:var(--cw);height:calc(var(--cw)*1.42);border-radius:8px;border:2px solid #ffffff30;flex:none}
`);
const DECK=[]; for(let s=0;s<4;s++) for(let r=1;r<=13;r++) DECK.push({s,r});
// 開いた札 up と、まだ見えない n 枚で、届く役の番号（役なしは -1）。4枚以上見えないときは全部ありえるとして出す
function reach(up,seen,n){ const S=new Set(); if(n>3) return null; const rest=DECK.filter(c=>!seen.some(x=>x.s===c.s&&x.r===c.r)), h=[...up];
  (function f(i,k){ if(!k){ S.add(PK.evalHand(h)); return; } for(let j=i;j<=rest.length-k;j++){ h.push(rest[j]); f(j+1,k-1); h.pop(); } })(0,n); return S; }
// 役を作っている札
function makers(hand,r){ if(r<0) return []; if(r<=1||r===3||r===4||r===5) return [0,1,2,3,4]; const c={}; hand.forEach(x=>c[x.r]=(c[x.r]||0)+1); return hand.map((x,i)=>c[x.r]>1?i:-1).filter(i=>i>=0); }
CT.table({id:'C06',name:'たい焼きポーカー',img:'t30',sec:12,maxPay:'250倍',ride:20000,go:'配る',
  how:`5枚の札で役を作ります。<b>捨てる札</b>を選んで（指でなぞると、まとめて選べます）、1回だけ取りかえます。<br>来た札は伏せてあります。なぞるか「めくる」で開きます。開くたびに、もう届かない役が表から消えます。<br><br>上の表の役ができれば、賭けた分がその倍になります。いちばん上の役だけ。Jより上のペアは、賭けた分が戻ります。<br><br>迷ったら「おすすめ」で、よく知られた選び方の札が選ばれます。<br>1回に賭けられるのは${fmt(10000)}まで。勝ったら、もらった分を全部賭けられます（${fmt(20000)}まで）。`,
  scene:()=>`<div class="pkT"><div class="pay" data-pay>${PK.PAY.map((p,i)=>`<span data-i="${i}">${NAME[i]}<b>${p[1]}倍</b></span>`).join('')}</div><button class="ctSpot" data-s="x"></button><div class="five" data-f></div></div>`,
  idle(g){ g.q('[data-f]').innerHTML='<div class="none"></div>'.repeat(5); g.q('[data-pay]').querySelectorAll('span').forEach(e=>e.className=''); },
  async round(g,bet){
    const deck=newDeck(1), F=g.q('[data-f]'), rows=[...g.q('[data-pay]').children]; F.innerHTML='';
    const hand=Array.from({length:5},()=>deck.pop()), cut=[0,0,0,0,0], el=i=>F.children[i], payOf=r=>r>=0?Math.floor(bet*PK.PAY[r][1]):0;
    g.hold(payOf(PK.evalHand(hand)));
    for(let i=0;i<5;i++){ const e=cardEl(hand[i]); F.appendChild(e); g.from(e,null,140); if(!await g.wait(65)) return; }
    if(!await g.wait(90)) return;
    // なぞった札に f を当てる（1回なぞる間、同じ札には1度だけ）
    const rub=f=>{ let on=false, done; const at=e=>{ const x=e.clientX; for(let i=0;i<5;i++){ const r=el(i).getBoundingClientRect(); if(x>=r.left-2&&x<=r.right+2&&!done.has(i)){ done.add(i); f(i,done.size===1); } } };
      F.onpointerdown=e=>{ e.preventDefault(); on=true; done=new Set(); try{ F.setPointerCapture(e.pointerId); }catch(_){} at(e); }; F.onpointermove=e=>{ if(on) at(e); }; F.onpointerup=F.onpointercancel=()=>{ on=false; }; };
    const lit=r=>rows.forEach((x,i)=>x.classList.toggle('hit',i===r));
    let to=1; const btn=()=>{ const k=cut.reduce((a,x)=>a+x,0); g.label('go',k?`${k}枚 取りかえる`:'このまま勝負'); };
    const paint=()=>{ for(let i=0;i<5;i++) el(i).classList.toggle('cut',!!cut[i]); btn(); };
    lit(PK.evalHand(hand)); g.msg('捨てる札を選ぶ');
    rub((i,first)=>{ if(first) to=cut[i]?0:1; if(cut[i]===to) return; cut[i]=to; SE.chip(); paint(); });
    for(;;){ const a=await (()=>{ const p=g.acts([{v:'rec',label:'おすすめ',cls:'ride'},{v:'go',label:'このまま勝負'}]); btn(); return p; })(); if(!F.isConnected) return;
      if(a==='rec'){ PK.suggest(hand).forEach((k,i)=>cut[i]=k?0:1); Snd.click(); paint(); continue; } break; }
    F.onpointerdown=F.onpointermove=F.onpointerup=F.onpointercancel=null; g.msg('');
    // 来る札はここで決めて保存する。開く順では変わらない
    const seen=[...hand], idx=[0,1,2,3,4].filter(i=>cut[i]); idx.forEach(i=>hand[i]=deck.pop());
    const r=PK.evalHand(hand), pay=payOf(r); g.hold(pay);
    if(idx.length){
      lit(-9); for(const i of idx){ el(i).animate([{transform:'translateY(12px)',opacity:1},{transform:'translateY(-90px)',opacity:0}],{duration:130}); } SE.card(); if(!await g.wait(120)) return;
      for(const i of idx){ const e=cardEl(null,{back:true}); el(i).replaceWith(e); g.from(e,null,140); if(!await g.wait(55)) return; }
      if(!await g.wait(110)) return;
      const shut=new Set(idx), up=()=>hand.filter((_,i)=>!shut.has(i)); let hot=false, fin, over=new Promise(x=>fin=x), slow=false;
      const look=()=>{ const s=reach(up(),[...seen,...up()],shut.size); if(s){ rows.forEach((x,i)=>x.classList.toggle('out',!s.has(i))); if(shut.size===1) hot=[...s].some(x=>x>=0&&x<=5)&&s.size>1; } };
      const open=async i=>{ if(!shut.has(i)||slow) return; const last=shut.size===1, e=el(i);
        if(last&&hot){ slow=true; const b=()=>SE.beat(); b(); const t=setInterval(b,300); const ok=await e.animate([{transform:'none'},{transform:'translateY(-14px) scale(1.12)',offset:.25},{transform:'translateY(-14px) scale(1.12) rotateY(28deg)',offset:.8},{transform:'translateY(-14px) scale(1.12) rotateY(88deg)'}],{duration:850}).finished.then(()=>1).catch(()=>0); clearInterval(t); if(!ok||!e.isConnected) return; }
        shut.delete(i); const f=cardEl(hand[i]); e.replaceWith(f); f.animate([{transform:'rotateY(85deg)'},{transform:'none'}],{duration:130}); SE.turn(); if(shut.size) look(); else fin(1); };
      look(); rub(i=>open(i)); g.msg(TI.S.last.pkRub>2?'':'なぞってめくる');
      (async()=>{ while(shut.size&&F.isConnected){ const a=await g.acts([{v:'all',label:'めくる'}]); if(a&&F.isConnected) open([...shut].sort((x,y)=>x-y)[0]); } })();
      await over; if(!F.isConnected) return; TI.S.last.pkRub=Math.min(9,(TI.S.last.pkRub||0)+1); F.onpointerdown=F.onpointermove=null; g.end();
    }
    rows.forEach((x,i)=>x.classList.toggle('out',i!==r)); lit(r); makers(hand,r).forEach(i=>el(i).classList.add('won'));
    if(r<0) rows.forEach(x=>x.classList.add('out'));
    if(!await g.wait(r>=0?230:160)) return;
    return {pay,said:r>=0?NAME[r]:'役なし'};
  }});
})();
