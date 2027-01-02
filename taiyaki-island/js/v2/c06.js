/* C06 たい焼きポーカー（2027-01-01 作り直し。森さん「案2 大将とポーカーで勝負」「めくるとかもいらん」）
   大将と1対1のドローポーカー。捨てる札を選んで1回だけ取りかえ、大将がかえた枚数を見て、勝負（同じ額を足す）か、おりるかを決める。
   札はめくらせず、そのまま開く。役の強さと大将の打ち方は logic/poker.js */
(function(){
const SE=CT.SE, FACE={calm:'t03',hot:'t14',win:'t04',lose:'t15'};
v2css('c06Css',`
.c06 .pkS{position:relative;width:100%;flex:1;min-height:0;border-radius:16px;overflow:hidden;background:#5b1020;color:#fff;container-type:size;font-family:"Dela Gothic One";font-weight:400}
.c06 .pkS .dealer{--f:min(33cqw,23cqh);position:absolute;left:10px;right:auto;top:calc(22cqh - var(--f)*.92);width:var(--f);filter:none;z-index:0}
.c06 .pkS .tbl{position:absolute;left:0;right:0;top:21cqh;bottom:0;background:#17704a;border-top:2.2cqh solid #8a4a1c}
.c06 .pkS .dealer{transform-origin:30% 100%}
.c06 .say{position:absolute;left:calc(min(33cqw,23cqh) + 26px);top:10.5cqh;transform:translateY(-50%);padding:0 18px;height:min(54px,11cqh);display:flex;align-items:center;border-radius:14px;background:#fff6e2;color:#4a1a00;font-size:min(20px,4.4cqh);white-space:nowrap}
.c06 .say:empty{display:none}
.c06 .bh{position:absolute;left:50%;top:26cqh;transform:translateX(-50%);display:flex;gap:4px;--cw:min(62px,12cqh,17cqw);height:calc(var(--cw)*1.42)}
.c06 .bh .card{--w:var(--cw);transition:transform .12s}.c06 .bh .card.new{transform:translateY(-1.8cqh)}
.c06 .bn{position:absolute;left:0;right:0;top:44.6cqh;text-align:center;font-size:min(17px,3.4cqh);line-height:1}
.c06 .mn{position:absolute;left:0;right:0;top:61.6cqh;text-align:center;font-size:min(21px,4.2cqh);line-height:1}
.c06 .won1{color:var(--gold)}.c06 .lost{opacity:.5}
.c06 .mh{position:absolute;left:6px;right:6px;bottom:2.4cqh;--cw:min(108px,20.4cqh,29cqw);height:calc(var(--cw)*1.42);touch-action:none}
.c06 .mh .card{--w:var(--cw);position:absolute;top:0;transition:transform .1s,filter .1s}
.c06 .mh .card.cut{transform:translateY(-3.4cqh);filter:brightness(.45)}
.c06 .pkS .mk{box-shadow:0 0 0 3px var(--gold),0 4px 8px rgba(0,0,0,.45)}
.c06 .pkS .ctSpot{position:absolute;left:50%;top:62cqh;width:min(132px,26cqh);height:min(132px,26cqh);min-width:0;padding:0;margin:0;transform:translate(-50%,-50%);flex-direction:column;border:3px solid #ffffff80;border-radius:50%;background:none;font-size:20px;gap:8px;transition:top .16s}
.c06 .pkS .ctSpot .bcPile{width:44px;height:44px}.c06 .pkS .ctSpot .bcChip{--c:44px}
.c06 .pkS.play .ctSpot{top:54cqh;width:auto;height:auto;flex-direction:row;border-color:#0000;font-size:21px}
.c06 .pkS.play .ctSpot .bcPile{width:34px;height:34px}.c06 .pkS.play .ctSpot .bcChip{--c:34px}
.c06 .pkS.paid .ctSpot{visibility:hidden}
.c06 .gain{position:absolute;left:50%;top:53.6cqh;transform:translate(-50%,-50%);font-size:min(40px,7.6cqh);line-height:1;color:var(--gold);white-space:nowrap}
.c06 .gain.even{color:#fff;font-size:min(24px,5cqh)}
.c06>.msg{font-size:15px;height:20px;line-height:20px;min-height:0;flex:none}
`);
const DECK=[]; for(let s=0;s<4;s++) for(let r=1;r<=13;r++) DECK.push({s,r});
const nameOf=cs=>PK.NAME[PK.rank(cs).cat], reduce=(a,x)=>a+x;
function face(g,k){ const e=g.q('.dealer'), src=IMG(FACE[k]); if(e.getAttribute('src')===src) return; e.src=src; e.animate([{transform:'translateY(6px)'},{transform:'none'}],{duration:140,easing:'ease-out'}); }
function say(g,t){ const e=g.q('[data-say]'); e.textContent=t; if(t) e.animate([{transform:'translateY(-50%) scale(.8)'},{transform:'translateY(-50%)'}],{duration:120}); }
const LIST=[['ロイヤル','同じ種類の 10・J・Q・K・A'],['ストレートフラッシュ','同じ種類で続く'],['フォーカード','同じ数字が4枚'],['フルハウス','スリーカードとワンペア'],['フラッシュ','5枚とも同じ種類'],['ストレート','数字が5つ続く'],['スリーカード','同じ数字が3枚'],['ツーペア','ペアが2つ'],['ワンペア','同じ数字が2枚']];

CT.table({id:'C06',name:'たい焼きポーカー',img:'t03',sec:15,maxPay:'2倍',ride:40000,go:'配る',bare:true,
  // 負けたら大将が笑う。自分でおりたときは笑わない
  lose(g,r){ if(r.fold) return; g.q('.dealer').animate([{transform:'none'},{transform:'scale(1.28)',offset:.16},{transform:'scale(1.16) rotate(-7deg)',offset:.34},{transform:'scale(1.28) rotate(6deg)',offset:.52},{transform:'scale(1.16) rotate(-5deg)',offset:.7},{transform:'none'}],{duration:800,easing:'ease-out'}); g.q('[data-mh]').animate([{transform:'none'},{transform:'translateY(14px) rotate(1.2deg)',offset:.3},{transform:'none'}],{duration:420,easing:'ease-in'}); },
  how:`5枚の札で、大将と役の強さをくらべます。<br><br>1. いらない札を、1回だけ取りかえます。<br>2. 大将が何枚かえたかを見ます。<br>3. <b>勝負</b>は、同じ額を足して見せ合います。<b>おりる</b>と、最初の額だけなくなります。<br><br>勝てば置いた分が全部2倍、同じ強さなら戻ります。大将は役がなければおります。そのときは最初の額だけ2倍で、足した分は戻ります。<br><br><b>役の強い順</b><br>${LIST.map(([n,t])=>`${n}：${t}`).join('<br>')}<br>同じ役なら、数字の大きいほうが勝ち（Aが一番上）<br><br>1回に${fmt(10000)}まで。勝ったら、もらった分を全部置けます（${fmt(40000)}まで）。`,
  scene:()=>`<div class="pkS"><img class="dealer" src="${IMG(FACE.calm)}"><div class="tbl"></div><div class="say" data-say></div>
    <div class="bh" data-bh></div><div class="bn" data-bn></div><div class="ctSpot" data-s="x"></div><div class="gain" data-gain></div><div class="mn" data-mn></div><div class="mh" data-mh></div></div>`,
  idle(g){ for(const k of ['bh','mh','bn','mn','gain','say']){ const e=g.q(`[data-${k}]`); e.innerHTML=''; e.classList.remove('won1','lost','even'); } g.q('.pkS').classList.remove('play','paid'); face(g,'calm'); Object.values(FACE).forEach(CT.load); },
  back(g,pay){ g.q('.pkS').classList.add('paid'); const e=g.q('[data-gain]'); e.textContent=`${fmt(pay)} もどる`; e.classList.add('even'); },
  win(g,pay){ g.q('.pkS').classList.add('paid'); g.q('[data-gain]').textContent='+'+fmt(pay); g.q('.dealer').animate([0,-7,7,-6,6,-4,4,0].map(x=>({transform:`translateX(${x}px)`})),{duration:520}); g.q('[data-gain]').animate([{transform:'translate(-50%,-50%) scale(.6)'},{transform:'translate(-50%,-50%) scale(1.5)',offset:.35},{transform:'translate(-50%,-50%) scale(1.5)',offset:.65},{transform:'translate(-50%,-50%)'}],{duration:620,easing:'ease-out'}); },
  async round(g,bet){
    const deck=newDeck(1), S=g.q('.pkS'), MH=g.q('[data-mh]'), BH=g.q('[data-bh]'), MN=g.q('[data-mn]'), BN=g.q('[data-bn]'), me=[], boss=[]; let total=bet;
    for(let i=0;i<5;i++){ me.push(deck.pop()); boss.push(deck.pop()); }
    const payNow=()=>[0,1,2][PK.compare(me,boss).w+1]*total, alive=()=>MH.isConnected;
    // 途中で離れたら、足さずにそのまま見せ合ったことにする
    g.hold(payNow()); S.classList.add('play');
    const seat=(e,i)=>{ e.style.left=`calc((100% - var(--cw))*${i/4})`; return e; };
    const mine=i=>seat(cardEl(me[i]),i), back=()=>cardEl(null,{back:true});
    for(let i=0;i<5;i++){ const a=mine(i), b=back(); MH.appendChild(a); BH.appendChild(b); g.from(a,null,140); g.from(b,null,110); if(!await g.wait(75)) return; }
    if(!await g.wait(90)) return;
    /* 捨てる札を選ぶ。なぞると、続けて選べる */
    const cut=[0,0,0,0,0], cards=()=>[...MH.children]; let on=false, to=1, last=-1;
    const paint=()=>{ cards().forEach((e,i)=>e.classList.toggle('cut',!!cut[i])); const k=cut.reduce(reduce,0); g.label('go',k?`${k}枚 取りかえる`:'かえない'); };
    const at=(x,first)=>{ let i=-1; cards().forEach((e,j)=>{ if(x>=MH.getBoundingClientRect().left+e.offsetLeft-3) i=j; }); if(i<0||i===last) return; last=i; if(first) to=cut[i]?0:1; if(cut[i]===to) return; cut[i]=to; SE.chip(); paint(); };
    MH.onpointerdown=e=>{ e.preventDefault(); on=true; last=-1; try{ MH.setPointerCapture(e.pointerId); }catch(_){} at(e.clientX,true); }; MH.onpointermove=e=>{ if(on) at(e.clientX,false); }; MH.onpointerup=MH.onpointercancel=()=>{ on=false; };
    g.msg('捨てる札をタップ'); const w=g.acts([{v:'go',label:'かえない'}]); paint(); await w; if(!alive()) return;
    MH.onpointerdown=MH.onpointermove=MH.onpointerup=MH.onpointercancel=null; g.msg('');
    /* 取りかえ。来た札はそのまま開いて出る */
    const D=g.q('.dealer'), away=e=>{ const R=CT.rectOf(e), d=CT.rectOf(D); return e.animate([{},{transform:`translate(${d.left-R.left}px,${d.top-R.top}px) scale(.5)`,opacity:0}],{duration:130,fill:'forwards'}); };
    const mc=[0,1,2,3,4].filter(i=>cut[i]), kp=PK.keep(boss), bc=[0,1,2,3,4].filter(i=>!kp[i]);
    mc.forEach(i=>me[i]=deck.pop()); bc.forEach(i=>boss[i]=deck.pop()); g.hold(payNow());
    if(mc.length){ mc.forEach(i=>away(MH.children[i])); SE.card(); if(!await g.wait(130)) return;
      for(const i of mc){ const e=mine(i); MH.children[i].replaceWith(e); g.from(e,null,150); if(!await g.wait(80)) return; } if(!await g.wait(130)) return; }
    MN.textContent=nameOf(me); if(PK.rank(me).cat) PK.makers(me).forEach(i=>MH.children[i].classList.add('mk'));
    if(!await g.wait(220)) return;
    if(bc.length){ bc.forEach(i=>away(BH.children[i])); SE.card(); if(!await g.wait(130)) return;
      for(const i of bc){ const e=back(); e.classList.add('new'); BH.children[i].replaceWith(e); g.from(e,null,120); if(!await g.wait(70)) return; } }
    say(g,bc.length?`${bc.length}枚 かえた`:'かえない'); if(!await g.wait(120)) return;
    /* 勝負か、おりるか */
    const add=Math.min(bet,TI.S.hand), a=await g.acts([{v:'fold',label:'おりる',cls:'ride'},{v:'go',label:'勝負',sub:add?`+${fmt(add)}`:''}]); if(!alive()) return;
    const order=[0,1,2,3,4].sort((x,y)=>(kp[y]-kp[x])||x-y), turn=(i,ms=130)=>{ const f=cardEl(boss[i]), e=BH.children[i]; if(e.classList.contains('new')) f.classList.add('new'); e.replaceWith(f); f.animate([{transform:'rotateY(85deg)'},{transform:f.classList.contains('new')?'translateY(-1.8cqh)':'none'}],{duration:ms}); SE.turn(); };
    const bossName=()=>{ BN.textContent=nameOf(boss); };
    if(a==='fold'){ g.hold(0); say(g,''); MH.classList.add('lost'); MN.classList.add('lost'); for(const i of order) turn(i); bossName(); face(g,'win'); return {pay:0,fold:true,said:'おりた'}; }
    if(add&&g.more(add)){ total+=add; }
    // 足す分がそろわない勝負では、大将もおりない
    const calls=PK.calls(boss)||total<bet*2, r=PK.compare(me,boss), pay=calls?payNow():total+bet; g.hold(pay);
    if(total>bet){ CT.fly(total-bet,$('#ankoBox'),g.spot(),200); if(!await g.wait(200)) return; g.pile('x',total); SE.chip(); }
    if(!await g.wait(330)) return;
    if(!calls){ say(g,'おりる'); face(g,'lose'); BH.classList.add('lost'); MN.classList.add('won1'); if(!await g.wait(300)) return; return {pay,big:2,said:'大将がおりた'}; }
    say(g,'受ける'); if(!await g.wait(300)) return;
    for(let n=0;n<5;n++){ const i=order[n];
      if(n===4){ // 最後の1枚で勝ちも負けも残っているときだけ、少し待つ
        const open=order.slice(0,4).map(x=>boss[x]), rest=DECK.filter(c=>![...me,...open].some(x=>x.s===c.s&&x.r===c.r)), res=rest.map(c=>PK.compare(me,[...open,c]).w), k=res.filter(x=>x<0).length;
        if(k&&k<res.length){ face(g,'hot'); SE.beat(); if(!await g.wait(620)) return; } }
      turn(i); if(!await g.wait(n<4?150:170)) return; }
    bossName(); const up=r.w>0, tie=r.w===0, mk=PK.makers(boss), A=nameOf(me), B=nameOf(boss);
    mk.forEach(i=>BH.children[i].classList.add('mk'));
    if(!tie){ (up?MN:BN).classList.add('won1'); (up?BN:MN).classList.add('lost'); (up?BH:MH).classList.add('lost'); }
    face(g,up?'lose':tie?'calm':'win'); say(g,'');
    const cat=PK.rank(me).cat; // 強い役で勝つほど派手に
    return {pay,big:cat>5?10:cat>3?3:2,said:tie?`${A}同士で引き分け`:r.by?`${A}同士、${PK.face(r.by)}で${up?'勝ち':'負け'}`:`${A}対${B}で${up?'勝ち':'負け'}`};
  }});
})();
