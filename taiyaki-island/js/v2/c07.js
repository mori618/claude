/* C07 たい焼きバカラ（2026-12-28 作り直し。森さん「1個1個演出とか、遊びのやり方とか、流れとかなんも楽しくない」）
   チップを置く → 配る → 自分の札と、勝負を決める札は指でめくる → チップが戻る → すぐ次。
   引き方と払い方は logic/baccarat.js のまま。結果は配る前に決めて保存するので、めくり方では変わらない。
   勝った回は、勝ち分をのせたまま同じ場所にもう1回賭けられる（前の「勝ち分だけで延長」の窓の代わり） */
(function(){
const ID='C07', CAP=10000, RIDE=80000, CHIPS=CT.CHIPS, MIN=CT.MIN;
const NM={p:'プレイヤー',b:'バンカー',t:'同点'}, RATE={p:'2倍',b:'1.95倍',t:'10倍'};
const HISTO={key:v=>v,cls:v=>v,tie:v=>v==='t'};
const {noise,SE,chipHtml,pileEl,rectOf,fly,cheer,peel,load}=CT; // チップ・音・チップの動き・めくる札は ctable.js
v2css('c07Css',`
.c07 .felt{gap:8px;padding:8px 6px 6px}
.c07 .dealer{left:50%;right:auto;top:2px;width:44px;margin-left:-22px}
.c07 .sides{display:grid;grid-template-columns:1fr 1fr;gap:14px;width:100%;flex:none;--cw:min(14cqw,56px)}
.c07 .side{display:flex;flex-direction:column;gap:5px}
.c07 .side .hd{display:flex;align-items:center;justify-content:space-between;height:36px;padding:0 22px 0 2px}
.c07 .side.b .hd{flex-direction:row-reverse;padding:0 2px 0 22px}
.c07 .side .nm{font-family:"Dela Gothic One";font-size:clamp(10px,3.7cqw,13px);white-space:nowrap;color:#fff;padding:2px 6px;border-radius:8px}
.c07 .side.p .nm{background:#1c5cab}.c07 .side.b .nm{background:#b01c34}
.c07 .side .tot{padding:0;box-shadow:none;background:none;border-radius:0;font-family:"Dela Gothic One";font-weight:400;font-size:34px;line-height:1;color:#fff;min-width:24px;text-align:center}
.c07 .side .hand{display:flex;justify-content:center;gap:3px;min-height:calc(var(--cw)*1.42)}
.c07 .side .hand .card{--w:var(--cw);margin:0;transition:none}
.c07 .side .hand .card.gone{visibility:hidden}
.c07 .side.lost{opacity:.45}
.c07 .side.won .card{box-shadow:0 0 0 3px var(--gold),0 4px 8px rgba(0,0,0,.45)}
.c07 .side.won .tot{color:var(--gold)}
.c07 .hist{margin-top:auto}
.c07 .hist:empty{display:block;background:none}
.c07 .spots{display:grid;grid-template-columns:1fr .76fr 1fr;gap:6px;width:100%;flex:none}
.c07 .spot{position:relative;height:80px;border-radius:14px;border:2px solid #fff6;padding:6px 4px 0;color:#fff;display:flex;flex-direction:column;align-items:center;font-family:"Dela Gothic One";font-size:clamp(10px,3.7cqw,13px);line-height:1.1;white-space:nowrap}
.c07 .spot small{font-size:.85em;margin-left:3px}
.c07 .spot.p{background:#1c5cab}.c07 .spot.b{background:#b01c34}.c07 .spot.t{background:#1f7a4c}
.c07 .spot.on{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold)}
.c07 .spot:active{transform:translateY(2px)}
.c07 .spot .on1{display:flex;align-items:flex-end;justify-content:center;gap:5px;position:absolute;left:0;right:0;bottom:6px;pointer-events:none}
.c07 .spot .on1 b{font-weight:400;font-size:clamp(13px,4.7cqw,17px);color:#fff;line-height:1.6}
.c07 .spot .on1.long{gap:2px}.c07 .spot .on1.long b{letter-spacing:-.5px;font-size:clamp(11px,3.8cqw,14px);line-height:2}
.c07 .spot.t .on1{gap:2px}.c07 .spot.t .on1 b{font-size:clamp(11px,3.8cqw,13px);line-height:2}
.c07.busy .bcCtl{opacity:.35;pointer-events:none}
@media (max-height:700px){.c07 .hist.runs{height:120px}.c07 .spot{height:74px}}
@media (max-height:600px){.c07 .hist.runs{height:92px}.c07 .hcol i{width:17px;height:17px}.c07 .hcol em{font-size:13px}.c07 .felt{gap:5px;padding-top:5px}.c07 .spot{height:66px}}
`);

/* ===== 台 ===== */
let st, busy=false, chip=MIN, side='p', last=0, won=0, base=0, quick=false, fx=null, tok=0;
const q=s=>st.querySelector(s);
const msg=(t,hl)=>{ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); };
const here=t=>t===tok&&st&&st.isConnected;
const wait=async ms=>{ const t=tok, end=performance.now()+ms; while(performance.now()<end&&!(quick&&performance.now()>end-ms*.75)) await sleep(16); return here(t); };
function render(){
  st.innerHTML='';
  const hand=k=>`<div class="side ${k}" data-side="${k}"><div class="hd"><span class="nm">${NM[k]}</span><b class="tot"></b></div><div class="hand"></div></div>`;
  const spot=k=>`<button class="spot ${k}" data-s="${k}"><span>${NM[k]}<small>${RATE[k]}</small></span><div class="on1"></div></button>`;
  const m=h(`<div class="machine ck c07">${cabinet('t-casino',`<div class="screen"><div class="felt"><div class="ring"></div><img class="dealer" src="${IMG('t30')}">
    <div class="sides">${hand('p')}${hand('b')}</div>${HIST(HISTO)}
    <div class="spots">${spot('p')}${spot('t')}${spot('b')}</div></div></div>`)}
    <div class="msg" data-msg></div><div class="bcCtl" data-ctl></div>
    <div class="ctl2"><button data-how>あそびかた</button><button data-back hidden>あんこを戻す</button></div></div>`);
  st.appendChild(m);
  m.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>place(b.dataset.s));
  q('[data-back]').onclick=()=>{ if(busy) return; Snd.click(); refundCredit(); draw(); };
  q('[data-how]').onclick=()=>howTo('たい焼きバカラ',`<b>プレイヤー</b>と<b>バンカー</b>、合計が9に近いほうが勝ち。どちらが勝つか、同点かに賭けます。<br><br>合計は下1けただけ（7と8なら15で5）。Aは1、10と絵札は0。<br>2枚で足りないときは、きまりで3枚目が配られます。<br><br>プレイヤー 2倍、バンカー 1.95倍、同点 10倍。同点のとき、プレイヤーとバンカーに賭けた分は戻ります。<br>1回に賭けられるのは${fmt(CAP)}まで。勝ったら、もらった分を同じ場所に全部賭けられます（${fmt(RIDE)}まで）。<br><br>札は上へ引くと少しずつ、タップするとすぐめくれます。札は配る前に決まっていて、めくり方では変わりません。`);
  m.addEventListener('pointerdown',()=>{ if(busy) quick=true; });
  TI.creditDraw=()=>{ if(m.isConnected&&!busy) draw(); };
  q('[data-hist]').innerHTML=histHtml(histGet(ID),HISTO);
  draw(); if(!creditGet(ID)) msg(TI.S.hand<MIN?CT.POOR():'賭ける所をタップ');
}
const sideEl=k=>q(`[data-side=${k}]`), spotEl=k=>q(`[data-s=${k}]`);
function pile(k,n){ const e=spotEl(k).querySelector('.on1'); e.innerHTML=''; e.classList.toggle('long',n>=10000); if(n>0) e.append(pileEl(n),h(`<b>${k==='t'?(n>=10000?n/10000+'万':n/1000+'千'):fmt(n)}</b>`)); }
function draw(){
  if(!st||!q('[data-ctl]')) return;
  const v=creditGet(ID), hand=TI.S.hand, ctl=q('[data-ctl]'); q('.machine').classList.toggle('busy',busy);
  if(!busy) for(const k of ['p','b','t']) pile(k,k===side?v:0);
  for(const k of ['p','b','t']) spotEl(k).classList.toggle('on',k===side&&(busy||v>0||last>0));
  q('[data-back]').hidden=busy||v<=0;
  if(busy) return;
  while(chip>MIN&&chip>hand+0&&v<CAP) chip=CHIPS[CHIPS.indexOf(chip)-1];
  ctl.innerHTML='';
  const ride=!v&&won>0&&won<=RIDE&&hand>=won&&side!=='t', again=!v&&last>0&&hand>=last;
  if(ride) ctl.appendChild(btn('big ride',`そのまま賭ける<small>${fmt(won)}</small>`,()=>play(won,true)));
  else { const t=h(`<div class="tray">${CHIPS.map(c=>`<button data-c="${c}" class="${c===chip?'sel':''}" ${hand<c||v>=CAP?'disabled':''}>${chipHtml(c)}${fmt(c)}</button>`).join('')}</div>`);
    t.onclick=e=>{ const b=e.target.closest('[data-c]'); if(!b||b.disabled) return; SE.chip(); chip=+b.dataset.c; TI.S.last.bcChip=chip; TI.save(); draw(); }; ctl.appendChild(t); }
  const go=again?btn('big',`もう1回<small>${fmt(last)}</small>`,()=>play(last,false)):btn('big','配る',()=>play(0,false)); go.disabled=!again&&v<=0; go.dataset.go=''; ctl.appendChild(go);
}
function btn(c,html,f){ const b=h(`<button class="${c}">${html}</button>`); b.onpointerdown=e=>{ e.preventDefault(); Snd.init(); if(!b.disabled&&!busy) f(); }; return b; }
function clearTable(){ fx&&fx.remove(); fx=null; for(const k of ['p','b']){ const e=sideEl(k); e.classList.remove('won','lost'); e.querySelector('.hand').innerHTML=''; e.querySelector('.tot').textContent=''; } }
// 賭ける場所をタップ：選んだチップを1枚置く。別の場所をタップしたら、置いた山ごと動かす
async function place(k){
  if(busy) return; Snd.init(); clearTable(); won=0; msg('');
  const v=creditGet(ID);
  if(v>0&&k!==side){ const from=spotEl(side).querySelector('.on1'); fly(v,from,spotEl(k),160); side=k; TI.S.last.bcSide=k; SE.chip(); draw(); return; }
  const add=Math.min(chip,CAP-v,Math.floor(TI.S.hand/MIN)*MIN); if(add<=0){ msg(v>=CAP?`ここまで（${fmt(CAP)}）`:'あんこが足りないよ'); return; }
  side=k; TI.S.last.bcSide=k; setAnko(TI.S.hand-add); creditSet(ID,v+add); draw(); SE.chip();
  const p=spotEl(k).querySelector('.bcPile'); p.lastElementChild.animate([{transform:'translateY(-26px)'},{transform:'none'}],{duration:130,easing:'ease-in'});
}
/* 1回の勝負。n=0 なら置いたチップで、n>0 なら手持ちからその額を同じ場所に置いて配る。ride は勝ち分をのせた回 */
async function play(n,ride){
  if(busy) return;
  let bet=n; if(!n){ bet=creditGet(ID); if(bet<=0) return; TI.S.cr=null; TI.S.hand+=bet; }
  if(!TI.begin(ID,bet)){ if(!n){ TI.S.hand-=bet; creditSet(ID,bet); } msg('あんこが足りないよ'); return; }
  busy=true; quick=false; const t=++tok;
  if(!n){ setAnko.tok=(setAnko.tok||0)+1; const el=$('#ankoV'); if(el) el.textContent=fmt(TI.S.hand); $('#ankoBox')?.classList.remove('up','down'); }
  if(!ride){ base=bet; last=bet; }
  // 札と払いは先に決めて保存する（途中で閉じても、この結果で精算される）
  const deck=newDeck(8), r=BC.deal(()=>deck.pop()), pay=BC.payout(side,r.res,bet);
  TI.S.pend.res={pay}; histPush(ID,r.res); TI.save();
  clearTable(); FX.parts=[]; draw(); msg('');
  if(n){ fly(n,$('#ankoBox'),spotEl(side),200).then(()=>{ if(here(t)&&busy){ pile(side,n); SE.chip(); } }); } else pile(side,bet);
  // 4枚を伏せて配る
  const H={p:r.P,b:r.B}, up={p:[],b:[]}, hand={p:sideEl('p').querySelector('.hand'),b:sideEl('b').querySelector('.hand')}, D=rectOf(q('.dealer'));
  const giveOne=k=>{ const e=cardEl(null,{back:true}); hand[k].appendChild(e); const R=rectOf(e); e.animate([{transform:`translate(${D.left-R.left}px,${D.top-R.top}px) scale(.6)`},{transform:'none'}],{duration:150,easing:'ease-out'}); SE.card(); return e; };
  for(const k of ['p','b','p','b']){ giveOne(k); if(!await wait(85)) return; }
  if(!await wait(120)) return;
  const tot=k=>{ const e=sideEl(k).querySelector('.tot'); e.textContent=BC.pts(up[k]); e.animate([{transform:'scale(1.25)'},{transform:'none'}],{duration:140}); };
  const show=(k,i)=>{ up[k].push(H[k][i]); const e=cardEl(H[k][i]); hand[k].children[i].replaceWith(e); tot(k); return e; };
  const flip=(k,i)=>{ const e=show(k,i); e.animate([{transform:'rotateY(85deg)'},{transform:'none'}],{duration:130}); SE.turn(); };
  // 開く順：相手の2枚 → 自分の1枚目 →（指で）自分の2枚目 → 3枚目。同点に賭けた回はバンカー側を自分で開く
  const own=side==='p'?'p':'b', opp=own==='p'?'b':'p';
  const seq=[[opp,0],[opp,1],[own,0],[own,1]]; if(r.P[2]) seq.push(['p',2]); if(r.B[2]) seq.push(['b',2]);
  for(const [k,i] of seq){
    if(i===2){ if(!await wait(160)) return; giveOne(k); if(!await wait(170)) return; }
    // この札がどの数だと勝ち・負け・同点・まだ続くか
    const res=Array.from({length:10},(_,v)=>BC.after(up.p,up.b,k,v)), cand=res.map(x=>x===null?'':x===side?'w':x==='t'?'t':'l');
    // hot: この札で決まりそうで、勝つ数もそうでない数も残っている（出やすさは13枚中の枚数で数える）
    const n=f=>res.reduce((a,x,v)=>a+(f(x)?v?1:4:0),0), win=n(x=>x===side), hot=n(x=>x!==null)>=7&&win>0&&win<=11;
    // 自分の札はいつも指で。相手の札は、勝負がかかっているときだけ指で
    if(i>0&&k===own||hot){
      quick=false; const ok=await peel(H[k][i],{root:q('.machine'),top:rectOf(q('.sides')).bottom+8,slot:hand[k].children[i],title:`${NM[k]}の${i+1}枚目`,cand,hot,fast:()=>quick});
      if(!ok||!here(t)) return; show(k,i); if(!await wait(60)) return;
    } else { flip(k,i); if(!await wait(i===2?260:i===1?190:150)) return; }
  }
  // 決着
  quick=false;
  if(r.res==='t') ['p','b'].forEach(k=>sideEl(k).classList.add('won')); else { sideEl(r.res).classList.add('won'); sideEl(r.res==='p'?'b':'p').classList.add('lost'); }
  msg(r.res==='t'?`${r.p}対${r.b}で同点`:`${Math.max(r.p,r.b)}対${Math.min(r.p,r.b)}で${NM[r.res]}の勝ち`,pay>bet);
  q('[data-hist]').innerHTML=histHtml(histGet(ID),HISTO);
  const sp=spotEl(side).querySelector('.on1');
  if(pay>bet){
    // もらう分のチップが隣に並び、まとめて手持ちへ戻る
    await fly(pay-bet,q('.dealer'),sp,230); if(!here(t)) return; SE.chip(); pile(side,pay);
    cheer(pay/base,spotEl(side)); fx=endFx(q('.screen'),pay); const f=fx; setTimeout(()=>{ f.remove(); if(fx===f) fx=null; },1300);
    if(!await wait(260)) return; pile(side,0); fly(pay,spotEl(side),$('#ankoBox'),300);
    won=pay;
  } else if(pay>0){ if(!await wait(200)) return; pile(side,0); SE.chip(); fly(pay,spotEl(side),$('#ankoBox'),260); won=0; }
  else { Snd.tone(196,.16,'triangle',.06,0,.8); pile(side,0); fly(bet,spotEl(side),q('.dealer'),260); won=0; if(!await wait(150)) return; }
  TI.finish(ID,bet,pay,{});
  busy=false; draw();
  if(TI.S.hand<MIN){ setTimeout(()=>{ if(here(t)&&!busy&&!creditGet(ID)) msg(CT.POOR()); },1400); checkBroke(); }
}
TI.add({id:ID,no:ID,area:'C',name:'たい焼きバカラ',img:'t30',sec:8,kind:'luck',prices:[MIN,CAP],maxPay:'10倍',
  mount(s){ st=s; busy=false; tok++; won=0; last=0; side=TI.S.last.bcSide||'p'; chip=CHIPS.includes(TI.S.last.bcChip)?TI.S.last.bcChip:MIN; ['t00','t07','t29','t23','t37','t32','t03'].forEach(load); render(); },
  unmount(){ busy=false; tok++; fx&&fx.remove(); fx=null; document.querySelectorAll('.bcFly').forEach(e=>e.remove()); },
  busy:()=>busy,
});
})();
