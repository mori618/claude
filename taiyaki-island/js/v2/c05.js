/* C05 大将のブラックジャック（2026-12-28 作り直し）
   「おすすめ」を押すだけの台になっていたので外し、次の札がどの数ならどうなるかを丸で見せて、自分で決める。
   勝負のあとは大将の札。金の数が来れば勝ち。引き方・払い方は logic/blackjack.js のまま */
(function(){
const SE=CT.SE;
v2css('c05Css',`
.c05 .bjT{position:relative;width:100%;flex:1;min-height:240px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;container-type:size;--cw:min(24cqw,26cqh)}
.c05 .bjT .hd{position:relative;display:flex;align-items:center;justify-content:center;width:100%}
.c05 .hand{min-height:calc(var(--cw)*1.42)}.c05 .hand .card{--w:var(--cw);margin-left:calc(var(--cw)*-.42)}.c05 .hand .card:first-child{margin-left:0}
.c05 .tot{position:absolute;left:4px;top:50%;transform:translateY(-50%);min-width:44px}
.c05 .tot.won{color:var(--gold)}.c05 .tot.lost{color:#ffffff70}
.c05 .hand.won .card{box-shadow:0 0 0 3px var(--gold),0 4px 8px rgba(0,0,0,.45)}.c05 .hand.lost{opacity:.5}
.c05 .mid{display:flex;align-items:center;justify-content:center;height:46px;width:100%;flex:none}
.c05 .mid .ctCand:empty{display:none}.c05 .mid .ctCand:not(:empty)+.ctSpot{display:none}
.c05 .me{display:flex;align-items:center;gap:8px;height:34px;color:#fff;font-family:"Dela Gothic One";font-size:16px}
`);
const L10=['A',2,3,4,5,6,7,8,9,10], cnt=v=>v===10?4:1, C=v=>({s:0,r:v});
// その札が来たら大将との勝負がどうなるか。続きがあるなら null
const after=(P,D,v)=>{ const d=[...D,C(v)]; if(BJ.dealerHits(d)) return null; const m=BJ.settle(P,d).mult; return m>1?'w':m===1?'t':'l'; };
CT.table({id:'C05',name:'大将のブラックジャック',img:'t03',sec:12,maxPay:'2.5倍',ride:40000,go:'配る',
  how:`札の合計を<b>21</b>に近づけて、大将と勝負します。21をこえたら負け。J・Q・Kは10、Aは1か11の都合のいいほう。<br><br><b>もう1枚</b>で引き、<b>勝負</b>で止めます。<b>倍にして1枚</b>は、最初の2枚のときだけ、同じ額を足して1枚だけ引きます。<br>大将は17以上になるまで引きます。<br><br>真ん中の丸は、次の札の数です。自分の番は、消えている数が来ると21をこえます。大将の番は、金の数が来れば勝ち、緑は引き分け。<br><br>最初の2枚で21なら2.5倍、ふつうの勝ちは2倍、引き分けは戻ります。<br>1回に賭けられるのは${fmt(10000)}まで。勝ったら、もらった分を全部賭けられます（${fmt(40000)}まで）。`,
  scene:()=>`<div class="bjT"><div class="hd"><b class="tot" data-dt></b><div class="hand" data-dh></div></div><div class="mid"><div class="ctCand" data-cand></div><button class="ctSpot" data-s="x"></button></div><div class="hd"><b class="tot" data-pt></b><div class="hand" data-ph></div></div></div>`,
  idle(g){ for(const k of ['d','p']){ const e=g.q(`[data-${k}h]`), t=g.q(`[data-${k}t]`); e.innerHTML=''; e.className='hand'; t.textContent=''; t.className='tot'; } g.cand([]); },
  async round(g,bet){
    const deck=newDeck(1), P=[], D=[], PH=g.q('[data-ph]'), DH=g.q('[data-dh]'), PT=g.q('[data-pt]'), DT=g.q('[data-dt]'); let total=bet, open=false;
    const tot=(e,v)=>{ if(e.textContent===String(v)) return; e.textContent=v; e.animate([{transform:'translateY(-50%) scale(1.25)'},{transform:'translateY(-50%)'}],{duration:140}); };
    const show=()=>{ if(P.length>1) tot(PT,BJ.total(P)); if(D.length) tot(DT,BJ.total(open?D:D.slice(0,1))); };
    // いま勝負したら：残りの山の順で大将が引いたときの払い（途中で離れたときに使う）
    const standNow=()=>{ if(BJ.total(P)>21) return 0; const d=[...D], k=[...deck]; while(BJ.dealerHits(d)) d.push(k.pop()); return Math.floor(total*BJ.settle(P,d).mult); };
    const put=(el,c,back)=>{ const e=cardEl(back?null:c,{back}); el.appendChild(e); g.from(e); return e; };
    const turn=(e,c,ms=130)=>{ const f=cardEl(c); e.replaceWith(f); f.animate([{transform:'rotateY(85deg)'},{transform:'none'}],{duration:ms}); SE.turn(); return f; };
    P.push(deck.pop()); D.push(deck.pop()); P.push(deck.pop()); D.push(deck.pop());
    g.hold(standNow());
    put(PH,P[0]); if(!await g.wait(110)) return; put(DH,D[0]); if(!await g.wait(110)) return; put(PH,P[1]); if(!await g.wait(110)) return; let hole=put(DH,D[1],true); if(!await g.wait(170)) return; show();
    // 次に来る札の丸。r(v) は w・t・l・null（まだ続く）・x（来ない・こえる）
    const strip=r=>g.cand(L10.map((t,i)=>{ const x=r(i+1); return {t,c:x==='x'?'out':x||''}; }));
    const hit=(cs,c)=>{ const i=BJ.val(c)-1; cs.forEach((e,j)=>e.classList.toggle('out',j!==i)); cs[i].classList.add('hit'); };
    if(!BJ.isBJ(P)&&!BJ.isBJ(D)){
      for(;;){
        const pt=BJ.total(P); if(pt>=21) break;
        const canD=P.length===2&&TI.S.hand>=bet, cs=strip(v=>{ const t=BJ.total([...P,C(v)]); return t>21?'x':t===21?'w':null; });
        const lim=L10.reduce((m,_,i)=>BJ.total([...P,C(i+1)])<=21?i+1:m,0); g.msg(lim>=10?'どの札でも21をこえない':`${lim===1?'A':lim}までなら21をこえない`);
        const l=[{v:'hit',label:'もう1枚'},{v:'stand',label:'勝負'}]; if(P.length===2) l.push({v:'dbl',label:'倍にして1枚',sub:`+${fmt(bet)}`,cls:'ride',off:!canD});
        const a=await g.acts(l); if(!PH.isConnected) return;
        g.msg(''); if(a==='stand') break;
        if(a==='dbl'){ if(!g.more(bet)) continue; total+=bet; CT.fly(bet,$('#ankoBox'),g.q('[data-pt]'),200); g.msg(`賭けた分 ${fmt(total)}`); SE.chip(); }
        const c=deck.pop(), over=L10.reduce((s,_,i)=>s+(BJ.total([...P,C(i+1)])>21?cnt(i+1):0),0); P.push(c); g.hold(standNow());
        // 21をこえるかもしれない札だけ、伏せたまま一息おく
        const e=put(PH,c,true); if(over>0) SE.beat(); if(!await g.wait(over>=3?430:over>0?300:170)) return; turn(e,c); hit(cs,c); show(); if(!await g.wait(over>0?230:140)) return;
        if(a==='dbl') break;
      }
    }
    g.calm();
    const over=BJ.total(P)>21, bj=BJ.isBJ(P)||BJ.isBJ(D);
    if(over){ PH.classList.add('lost'); PT.classList.add('lost'); open=true; turn(hole,D[1]); show(); }
    else {
      // 大将の伏せ札 → 引き足し。勝ち負けがこの札で分かれるときだけ、ためる
      for(let i=1;;i++){
        const have=D.slice(0,i), cs=bj?[]:strip(v=>i===1&&BJ.isBJ([D[0],C(v)])?'x':after(P,have,v));
        const res=L10.map((_,j)=>[after(P,have,j+1),cnt(j+1)]), w=res.reduce((s,x)=>s+(x[0]==='w'?x[1]:0),0), end=res.reduce((s,x)=>s+(x[0]?x[1]:0),0), hot=!bj&&end>=7&&w>0&&w<13;
        if(w>0&&!bj) g.msg('金の数が来れば勝ち'); else g.msg('');
        let e=hole; if(i>1){ e=put(DH,D[i],true); }
        if(hot){ SE.beat(); if(!await g.wait(330)) return; SE.beat(); }
        if(!await g.wait(hot?330:i===1?150:230)) return;
        turn(e,D[i],hot?230:130); open=true; if(cs.length) hit(cs,D[i]); tot(DT,BJ.total(D.slice(0,i+1)));
        if(!await g.wait(hot?260:200)) return;
        if(D.length>i+1) continue;
        if(!BJ.dealerHits(D)||bj) break; D.push(deck.pop());
      }
    }
    const s=BJ.settle(P,D), pay=Math.floor(total*s.mult), up=s.mult>1;
    if(s.mult!==1&&!over){ (up?PH:DH).classList.add('won'); (up?PT:DT).classList.add('won'); (up?DH:PH).classList.add('lost'); (up?DT:PT).classList.add('lost'); }
    g.cand([]); g.pile('x',total);
    const pt=BJ.total(P), dt=BJ.total(D);
    return {pay,said:{bust:`${pt}で21をこえた`,bj:'最初の2枚で21',dbj:'大将が最初の2枚で21',push:`${pt}対${dt}で引き分け`,dbust:`大将が${dt}で21をこえた`,win:`${pt}対${dt}で勝ち`,lose:`${pt}対${dt}で負け`}[s.id]};
  }});
})();
