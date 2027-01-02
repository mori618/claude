/* C05 大将のブラックジャック（2026-12-31 作り直し。森さん「BJは案1」= 大将と差し向かい）
   卓の向こうに大将がいて、引いた札はバカラと同じ面（CT.peel）で自分でめくる。大将の札も、勝負がその1枚にかかるときは自分でめくる。
   勝った分だけ大将の山がへり、空にするまでの回数が記録になる。山は見せるだけで、払いには関わらない。
   引き方・払い方は logic/blackjack.js のまま */
(function(){
const SE=CT.SE, FULL=50000, FACE={calm:'t03',hot:'t14',win:'t04',lose:'t15',out:'t16'};
v2css('c05Css',`
.c05 .bjS{position:relative;width:100%;flex:1;min-height:0;border-radius:16px;overflow:hidden;background:#5b1020;color:#fff;container-type:size;font-family:"Dela Gothic One";font-weight:400}
.c05 .bjS .noren{position:absolute;left:0;right:0;top:0;height:max(26px,7.4cqh);display:grid;grid-template-columns:repeat(5,1fr);gap:2px;z-index:1}
.c05 .noren i{display:flex;align-items:center;justify-content:center;background:#c8102e;border-radius:0 0 50% 50%/0 0 22% 22%}
.c05 .noren i::after{content:"";width:3.8cqh;height:3.8cqh;border-radius:50%;background:#fff6e2}
.c05 .bjS .dealer{--f:min(40cqw,28.5cqh);position:absolute;left:50%;right:auto;top:calc(36cqh - var(--f));width:var(--f);margin-left:calc(var(--f)/-2);filter:none;z-index:0}
.c05 .bjS .tbl{position:absolute;left:0;top:0;width:100%;height:100%}
.c05 .bjS .rnd{position:absolute;top:calc(max(26px,7.4cqh) + 8px);font-size:15px;line-height:1.2;white-space:nowrap}
.c05 .bjS .rnd small{display:block;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:12px}
.c05 .row{position:absolute;left:0;display:flex;align-items:center;justify-content:center;--k:1;--off:min(calc(var(--cw)*.6),calc((var(--av) - var(--cw))/var(--k)))}
.c05 .row .hand{justify-content:flex-start;min-height:calc(var(--cw)*1.42);min-width:var(--cw)}
.c05 .row .card{--w:var(--cw);transition:none}.c05 .row .card+.card{margin-left:calc(var(--off) - var(--cw))}
.c05 .row.d{top:37.4cqh;right:112px;--cw:min(62px,11.7cqh,17cqw);--t:min(34px,7cqh,9.5cqw);--av:calc(100cqw - 116px - var(--t)*2)}
.c05 .row.p{top:61cqh;right:0;padding-right:10px;--cw:min(118px,18.6cqh,27cqw);--t:min(54px,10.4cqh,13cqw);--av:calc(100cqw - 20px - var(--t)*2)}
.c05 .row .tot{flex:none;width:calc(var(--t)*2);font-size:var(--t);text-align:right;padding-right:calc(var(--t)*.16)}
.c05 .tot.won{color:var(--gold)}.c05 .tot.lost{opacity:.5}
.c05 .hand.won .card{box-shadow:0 0 0 3px var(--gold),0 4px 8px rgba(0,0,0,.45)}.c05 .hand.lost{opacity:.5}
.c05 .bank{position:absolute;right:10px;top:35.6cqh;width:102px;--c:min(29px,5cqh);text-align:right;white-space:nowrap}
.c05 .bank .st{position:relative;height:calc(var(--c)*2.95)}
.c05 .bank .st .bcChip{position:absolute;--c:inherit}
.c05 .bank small{display:block;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:12px;line-height:1.2}
.c05 .bank b{display:block;font-weight:400;font-size:16px;line-height:1.2;color:var(--gold)}
.c05 .bjS .ctSpot{position:absolute;left:50%;top:76cqh;width:min(132px,26cqh);height:min(132px,26cqh);min-width:0;padding:0;margin:0;transform:translate(-50%,-50%);flex-direction:column;border:3px solid #ffffff80;border-radius:50%;background:none;font-size:20px;gap:8px;transition:top .16s,transform .16s}
.c05 .bjS .ctSpot .bcPile{width:44px;height:44px}.c05 .bjS .ctSpot .bcChip{--c:44px}
.c05 .bjS.play .ctSpot{top:94cqh;width:auto;height:auto;flex-direction:row;border-color:#0000}
.c05 .bjS.play .ctSpot .bcPile{width:34px;height:34px}.c05 .bjS.play .ctSpot .bcChip{--c:34px}
.c05 .bjS.paid .ctSpot{transform:translate(calc(-50% - 96px),-50%);transition:none}.c05 .bjS.paid .ctSpot b{display:none}
.c05 .gain{position:absolute;left:50%;top:94cqh;transform:translate(-50%,-50%);font-size:min(30px,6cqh);line-height:1;color:var(--gold);white-space:nowrap}
.c05 .bjS .dealer{transform-origin:50% 100%}
.c05 .gain.even{color:#fff;font-size:min(22px,4.6cqh)}
.c05 .gain:empty{display:none}
.c05 .slip{position:absolute;left:50%;top:44cqh;transform:translate(-50%,-50%);width:min(340px,95cqw);padding:14px 10px 12px;border-radius:16px;background:#fff6e2;border:3px solid #7a3b10;color:#4a1a00;text-align:center;font-size:17px;line-height:1.3;z-index:5}
.c05 .slip b{display:block;font-weight:400;font-size:44px;line-height:1.15}.c05 .slip em{font-style:normal;color:#b01c34;font-size:16px}
.c05>.msg{font-size:15px}
.bcPeel.bj .cand i{background:#ffffff38;color:#fff}.bcPeel.bj .cand i.w{background:var(--gold);color:#4a1a00}.bcPeel.bj .cand i.t{background:#2fa86c}.bcPeel.bj .cand i.l,.bcPeel.bj .cand i.b{background:#b01c34}
.bcPeel.bj .cand i:first-child{order:1}
.bcPeel.bj .side{position:absolute;left:10px;top:54px;pointer-events:none;color:#fff;font-family:"Dela Gothic One";font-size:min(44px,11vw);line-height:1.15}
.bcPeel.bj .ttl~.side,.bcPeel.bj.ttld .side{top:80px}
.bcPeel.bj .side .fan{position:relative}
.bcPeel.bj .side .card{--w:min(56px,14vw);position:absolute}
`);
const C=v=>({s:0,r:v===0?10:v}), NAMES=[10,'A',2,3,4,5,6,7,8,9], cnt=v=>v===0?4:1;
// 大将にその札が来たら勝負がどうなるか。大将がまだ引くなら ''
const after=(P,D,v)=>{ const d=[...D,C(v)]; if(BJ.dealerHits(d)) return ''; const m=BJ.settle(P,d).mult; return m>1?'w':m===1?'t':'l'; };
// 大将の山。left は残り、n は今の山で配った回数
const bank=()=>TI.S.last.bjBank||(TI.S.last.bjBank={left:FULL,n:0});

function drawBank(g,left){
  const e=g.q('[data-bank]'), n=Math.ceil(left/2000), st=e.querySelector('.st'); st.innerHTML='';
  // 5枚で1万。奥に3列、手前に2列
  for(let i=0;i<n;i++){ const c=Math.floor(i/5), k=i%5, col=c%3, row=Math.floor(c/3); st.insertAdjacentHTML('beforeend',CT.chipHtml(1000).replace('<i ',`<i style="right:calc(var(--c)*${(2-col)*1.12});top:calc(var(--c)*${.82+row*1-k*.19})" `)); }
  e.querySelector('b').textContent=fmt(left);
}
function drawRound(g){ const b=bank(), n=g.q('[data-n]'), t=TI.S.last.bjBest; n.textContent=b.n?`${b.n}回目`:''; g.q('[data-best]').innerHTML=t?`<small>さいこう</small>${t}回`:''; }
function face(g,k){ const e=g.q('.dealer'), src=IMG(FACE[k]); if(e.getAttribute('src')===src) return; e.src=src; e.animate([{transform:'translateY(6px)'},{transform:'none'}],{duration:140,easing:'ease-out'}); }

CT.table({id:'C05',name:'大将のブラックジャック',img:'t03',sec:12,maxPay:'2.5倍',ride:40000,go:'配る',bare:true,
  // 負けたら大将が笑う
  lose(g){ g.q('.dealer').animate([{transform:'none'},{transform:'scale(1.28)',offset:.16},{transform:'scale(1.16) rotate(-7deg)',offset:.34},{transform:'scale(1.28) rotate(6deg)',offset:.52},{transform:'scale(1.16) rotate(-5deg)',offset:.7},{transform:'none'}],{duration:800,easing:'ease-out'}); g.q('.row.p').animate([{transform:'none'},{transform:'translateY(14px) rotate(1.2deg)',offset:.3},{transform:'none'}],{duration:420,easing:'ease-in'}); },
  how:`札の合計を<b>21</b>に近づけて、大将と勝負します。21をこえたら負け。J・Q・Kは10、Aは1か11の都合のいいほう。<br><br><b>もう1枚</b>で引き、<b>勝負</b>で止めます。<b>倍にして1枚</b>は、最初の2枚のときだけ、同じ額を足して1枚だけ引きます。大将は17以上になるまで引きます。<br><br>札は上へ引くと少しずつ、タップするとすぐめくれます。上の丸は、その札で決まること。金は勝ち（自分の札なら21）、緑は引き分け、赤は負け。めくり方で札は変わりません。<br><br>最初の2枚で21なら2.5倍、ふつうの勝ちは2倍、引き分けは戻ります。<br>1回に賭けられるのは${fmt(10000)}まで。勝ったら、もらった分を全部賭けられます（${fmt(40000)}まで）。<br><br>勝った分だけ大将の山がへります。負けても山は増えません。空にするまでの回数が少ないほど、いい記録です。`,
  scene:()=>`<div class="bjS"><img class="dealer" src="${IMG(FACE.calm)}">
    <div class="noren">${'<i></i>'.repeat(5)}</div>
    <svg class="tbl" viewBox="0 0 370 528" preserveAspectRatio="none"><path d="M-10 194Q185 142 380 194V540H-10z" fill="#8a4a1c"/><path d="M-10 208Q185 156 380 208V540H-10z" fill="#17704a"/></svg>
    <div class="rnd" style="left:12px" data-n></div><div class="rnd" style="right:12px;text-align:right" data-best></div>
    <div class="bank" data-bank><div class="st"></div><small>大将の山</small><b></b></div>
    <div class="row d"><b class="tot" data-dt></b><div class="hand" data-dh></div></div>
    <div class="row p"><b class="tot" data-pt></b><div class="hand" data-ph></div></div>
    <div class="ctSpot" data-s="x"></div><div class="gain" data-gain></div></div>`,
  idle(g){
    for(const k of ['d','p']){ const e=g.q(`[data-${k}h]`), t=g.q(`[data-${k}t]`); e.innerHTML=''; e.className='hand'; t.textContent=''; t.className='tot'; }
    g.q('.bjS').classList.remove('play','paid'); g.q('[data-gain]').textContent=''; g.q('[data-gain]').classList.remove('even'); g.q('.slip')?.remove(); g.q('.row.p').style.visibility='';
    face(g,'calm'); drawBank(g,bank().left); drawRound(g); Object.values(FACE).forEach(CT.load);
  },
  back(g,pay){ g.q('.bjS').classList.add('paid'); const e=g.q('[data-gain]'); e.textContent=`${fmt(pay)} もどる`; e.classList.add('even'); },
  win(g,pay,total){
    g.q('.bjS').classList.add('paid'); g.q('[data-gain]').textContent='+'+fmt(pay); g.q('.dealer').animate([0,-7,7,-6,6,-4,4,0].map(x=>({transform:`translateX(${x}px)`})),{duration:520}); g.q('[data-gain]').animate([{transform:'translate(-50%,-50%) scale(.6)'},{transform:'translate(-50%,-50%) scale(1.5)',offset:.35},{transform:'translate(-50%,-50%) scale(1.5)',offset:.65},{transform:'translate(-50%,-50%)'}],{duration:620,easing:'ease-out'});
    const b=bank(); b.left=Math.max(0,b.left-(pay-total)); drawBank(g,b.left);
    if(b.left===0){ const n=b.n, t=TI.S.last.bjBest, up=!t||n<t; if(up) TI.S.last.bjBest=n; TI.S.last.bjBank={left:FULL,n:0}; face(g,'out');
      g.q('.bjS').appendChild(h(`<div class="slip">大将の山を空にした<b>${n}回</b>${up?'<em>さいこう更新</em>':`さいこう ${t}回`}</div>`)); Snd.big(); }
    TI.save();
  },
  async round(g,bet){
    const deck=newDeck(1), P=[], D=[], PH=g.q('[data-ph]'), DH=g.q('[data-dh]'), PT=g.q('[data-pt]'), DT=g.q('[data-dt]'); let total=bet;
    g.q('.bjS').classList.add('play'); bank().n++; TI.save(); drawRound(g);
    const tot=(e,v)=>{ if(e.textContent===String(v)) return; e.textContent=v; e.animate([{transform:'scale(1.25)'},{transform:'none'}],{duration:140}); };
    // いま勝負したら：残りの山の順で大将が引いたときの払い（途中で離れたときに使う）
    const standNow=()=>{ if(BJ.total(P)>21) return 0; const d=[...D], k=[...deck]; while(BJ.dealerHits(d)) d.push(k.pop()); return Math.floor(total*BJ.settle(P,d).mult); };
    const put=(el,c,back)=>{ const e=cardEl(back?null:c,{back}); el.appendChild(e); el.parentElement.style.setProperty('--k',Math.max(1,el.children.length-1)); g.from(e); return e; };
    const turn=(e,c,ms=130)=>{ const f=cardEl(c); e.replaceWith(f); f.animate([{transform:'rotateY(85deg)'},{transform:'none'}],{duration:ms}); SE.turn(); return f; };
    // 大きい札を自分でめくる。わきに自分の手札を出しておく
    const own=async(c,e,cand,o)=>{
      const n=P.length-(o.mine?1:0), fan=P.slice(0,n), L=Math.min(22,34/Math.max(1,n-1)), side=h(`<div class="side"><div>${BJ.total(fan)}</div><div class="fan"></div></div>`), f=side.lastElementChild;
      fan.forEach((x,i)=>{ const k=cardEl(x); k.style.left=i*L+'px'; k.style.top=i*Math.min(30,60/Math.max(1,n-1))+'px'; f.appendChild(k); });
      g.calm(); const ok=await CT.peel(c,{root:g.q('.machine'),top:CT.rectOf(g.q('.row.p')).top-4,slot:e,cand,names:NAMES,cls:'bj'+(o.title?' ttld':''),title:o.title,hot:o.hot,side,fast:()=>g.quick});
      g.calm(); if(!ok||!PH.isConnected) return false; e.replaceWith(cardEl(c)); return true; };
    P.push(deck.pop()); D.push(deck.pop()); P.push(deck.pop()); D.push(deck.pop());
    g.hold(standNow());
    put(PH,P[0]); if(!await g.wait(110)) return; put(DH,D[0]); if(!await g.wait(110)) return; put(PH,P[1]); if(!await g.wait(110)) return; const hole=put(DH,D[1],true); if(!await g.wait(170)) return;
    tot(PT,BJ.total(P)); tot(DT,BJ.total(D.slice(0,1)));
    if(!BJ.isBJ(P)&&!BJ.isBJ(D)){
      while(BJ.total(P)<21){
        const l=[{v:'stand',label:'勝負'}]; if(P.length===2) l.push({v:'dbl',label:'倍にして1枚',sub:`+${fmt(bet)}`,cls:'ride',off:TI.S.hand<bet}); l.push({v:'hit',label:'もう1枚'});
        const a=await g.acts(l); if(!PH.isConnected) return;
        if(a==='stand') break;
        if(a==='dbl'){ if(!g.more(bet)) continue; total+=bet; CT.fly(bet,$('#ankoBox'),g.spot(),200); g.pile('x',total); SE.chip(); }
        const c=deck.pop(), cand=NAMES.map((_,v)=>{ const t=BJ.total([...P,C(v)]); return t>21?'b':t===21?'w':''; }), bust=cand.reduce((s,x,v)=>s+(x==='b'?cnt(v):0),0);
        P.push(c); g.hold(standNow());
        const e=put(PH,c,true); if(!await g.wait(150)) return;
        if(!await own(c,e,cand,{mine:true,hot:bust>0})) return;
        tot(PT,BJ.total(P)); if(!await g.wait(170)) return;
        if(a==='dbl') break;
      }
    }
    const over=BJ.total(P)>21, bj=BJ.isBJ(P)||BJ.isBJ(D);
    if(over) turn(hole,D[1]);
    else for(let i=1;;i++){ // 大将の伏せ札 → 引き足し
      const have=D.slice(0,i), cand=NAMES.map((_,v)=>i===1&&BJ.isBJ([D[0],C(v)])?'l':after(P,have,v)), sum=f=>cand.reduce((s,x,v)=>s+(f(x)?cnt(v):0),0), w=sum(x=>x==='w');
      // この1枚で決まりそうで、勝ちも負けも残っているときだけ、大将の札も自分でめくる
      const hot=!bj&&sum(x=>x!=='')>=7&&w>0&&cand.includes('l'), e=i>1?put(DH,D[i],true):hole;
      if(hot){ face(g,'hot'); if(!await g.wait(260)) return; if(!await own(D[i],e,cand,{title:'大将の札',hot:true})) return; }
      else { if(!await g.wait(i===1?150:230)) return; turn(e,D[i]); }
      tot(DT,BJ.total(D.slice(0,i+1))); if(!await g.wait(hot?120:200)) return;
      if(!BJ.dealerHits(D)||bj) break; D.push(deck.pop());
    }
    if(over) tot(DT,BJ.total(D));
    const s=BJ.settle(P,D), pay=Math.floor(total*s.mult), up=s.mult>1, pt=BJ.total(P), dt=BJ.total(D);
    if(s.mult!==1){ (up?PH:over?PH:DH).classList.add(over?'lost':'won'); (up?PT:over?PT:DT).classList.add(over?'lost':'won'); if(!over){ (up?DH:PH).classList.add('lost'); (up?DT:PT).classList.add('lost'); } }
    face(g,up?'lose':s.mult===1?'calm':'win');
    return {pay,said:{bust:`${pt}で21をこえた`,bj:'最初の2枚で21',dbj:'大将が最初の2枚で21',push:`${pt}対${dt}で引き分け`,dbust:`大将が${dt}で21をこえた`,win:`${pt}対${dt}で勝ち`,lose:`${pt}対${dt}で負け`}[s.id]};
  }});
})();
