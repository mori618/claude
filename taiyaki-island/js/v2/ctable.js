/* カジノの新しい枠（2026-12-28）。バカラ（c07.js）の流れを、ほかの台でも使えるように分けたもの
   チップを置く → 1回遊ぶ → チップが動く → 「もう1回」か「そのまま賭ける」ですぐ次。
   台ごとに書くのは、絵（scene）と1回分の進み方（round）だけ。結果は動かす前に g.hold で保存する */
const CT=(function(){
// 1,000・5,000・10,000（2026-12-28 森さん）。50,000 は置いた山と勝った山の絵だけに使う
const CHIPS=[1000,5000,10000], MIN=CHIPS[0], CHIP={1000:'t00',5000:'t07',10000:'t29',50000:'t03'};
v2css('ctableCss',`
.bcPile{position:relative;width:28px;height:28px;flex:none}
.bcPile .bcChip{position:absolute;left:0;--c:28px}
.bcChip{--c:52px;--k:#e07a10;position:relative;display:flex;align-items:center;justify-content:center;width:var(--c);height:var(--c);border-radius:50%;flex:none;
  background:repeating-conic-gradient(from -11deg,#fff6e2 0 22deg,var(--k) 22deg 60deg);box-shadow:0 0 0 1px #0007,0 2px 0 1px #0007}
.bcChip.c5000{--k:#d8456f}.bcChip.c10000{--k:#4d8a12}.bcChip.c50000{--k:#3a3140}
.bcChip::before{content:"";position:absolute;inset:14%;border-radius:50%;background:#fff6e2;box-shadow:0 0 0 1px #0004}
.bcChip img{position:relative;width:58%}
.bcFly{position:fixed;z-index:39;pointer-events:none;margin:0}
.bcCtl{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:10px;flex:none;margin-top:auto;height:68px}
.bcCtl .tray{display:flex;align-items:center;justify-content:space-between;gap:2px}
.bcCtl .tray button{position:relative;flex:1;height:100%;border:none;background:none;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-family:"Dela Gothic One";font-size:clamp(10px,2.95vw,12px);letter-spacing:-.3px;line-height:1;color:#e8c9b0}
.bcCtl .tray button .bcChip{--c:44px;opacity:.6}
.bcCtl .tray button.sel{color:#fff}.bcCtl .tray button.sel .bcChip{opacity:1;box-shadow:0 0 0 1px #0007,0 0 0 4px var(--gold)}
.bcCtl .tray button:disabled{opacity:.3}
.bcCtl .big{border:none;border-radius:16px;font-family:"Dela Gothic One";font-size:clamp(15px,4.8vw,20px);line-height:1.2;white-space:nowrap;background:#ffb81c;color:#4a1a00;padding:0 4px}
.bcCtl .big small{display:block;font-size:15px}
.bcCtl .big.ride{background:#3a1d4a;color:#fff}.bcCtl .big.ride small{color:var(--gold)}
.bcCtl .big:active{transform:translateY(2px)}
.bcCtl .big:disabled{opacity:.4;pointer-events:none}
/* ここから下は新しい枠の台だけ */
.ct .hand{display:flex;justify-content:center}
.ct .tot{font-family:"Dela Gothic One";font-weight:400;font-size:34px;line-height:1;color:#fff;text-align:center}
.ct.ck .felt{gap:8px;padding:8px 6px 6px}
.ct .tray.drop button{color:#fff}.ct .tray.drop button .bcChip{opacity:1}
.ct .bcCtl.n1{grid-template-columns:1fr}.ct .bcCtl.n3{grid-template-columns:1fr 1fr 1fr;gap:8px}
.ct .bcCtl.n3 .big{font-size:clamp(14px,4.4vw,18px)}.ct .bcCtl.n3 .big small{font-size:14px}
.ct.busy:not(.asking) .bcCtl{opacity:.35;pointer-events:none}
.ct .ctSpot{display:flex;align-items:center;justify-content:center;gap:7px;height:44px;min-width:128px;padding:0 14px;border-radius:22px;border:2px solid #fff6;flex:none;color:#fff;font-family:"Dela Gothic One";font-size:18px;line-height:1;background:#0003}
.ct .ctSpot[hidden]{display:none}
.ct .ctSpot b{font-weight:400}.ct .ctSpot.on{border-color:var(--gold)}
.ct .ctCand{display:flex;gap:4px;justify-content:center;flex:none;height:30px}
.ct .ctCand i{width:min(30px,8.1cqw);height:min(30px,8.1cqw);border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-family:"Dela Gothic One";font-size:14px;color:#fff;background:#ffffff33;transition:opacity .12s,transform .12s}
.ct .ctCand i.w{background:var(--gold);color:#4a1a00}.ct .ctCand i.t{background:#2fa86c}
.ct .ctCand i.l{color:#ffffff90;background:#0006}.ct .ctCand i.out{opacity:.13;transform:scale(.72)}
.ct .ctCand i.hit{transform:scale(1.18);opacity:1}
@media (max-height:700px){.bcCtl{height:58px}.bcCtl .tray button .bcChip{--c:38px}}
`);
// 手持ちがいちばん小さいチップに足りず、何も押せないときの理由
const POOR=()=>`チップは${fmt(MIN)}から。あと${fmt(MIN-TI.S.hand)}足りません`;
/* ===== 音（チップ・札） ===== */
function noise(d,f,vol,q=1,when=0){ if(!Snd.on||!Snd.ctx) return; const c=Snd.ctx,t=c.currentTime+when,n=Math.max(1,Math.floor(c.sampleRate*d)),b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0);
  for(let i=0;i<n;i++) a[i]=(Math.random()*2-1)*(1-i/n); const s=c.createBufferSource(),l=c.createBiquadFilter(),g=c.createGain(); s.buffer=b; l.type='bandpass'; l.frequency.value=f; l.Q.value=q; g.gain.value=vol; s.connect(l).connect(g).connect(c.destination); s.start(t); }
const SE={ chip(){ noise(.03,4200,.5,2); noise(.04,3100,.35,2,.035); }, card(){ noise(.09,2200,.22,.7); }, turn(){ noise(.05,1500,.4,.8); Snd.tone(210,.05,'triangle',.05); },
  peel(){ noise(.05,3200,.1,.6); }, beat(){ Snd.tone(74,.11,'sine',.22); Snd.tone(62,.12,'sine',.16,.13); }, dice(v=.4){ noise(.025,2600,v,1.4); noise(.03,900,v*.6,1); },
  lose(){ Snd.tone(196,.16,'triangle',.06,0,.8); } };
/* ===== チップ ===== */
const chipHtml=v=>`<i class="bcChip c${v}"><img src="${IMG(CHIP[v])}"></i>`;
function pileEl(n,max=12){ const a=[]; let r=n; for(const v of [50000,10000,5000,1000]) while(r>=v&&a.length<max){ a.push(v); r-=v; } if(!a.length) a.push(MIN);
  const el=h(`<div class="bcPile">${a.map(chipHtml).join('')}</div>`); [...el.children].forEach((c,i)=>c.style.bottom=i*4+'px'); return el; }
const rectOf=e=>e.getBoundingClientRect();
// チップの山を a から b へ飛ばす
async function fly(n,a,b,ms){ if(!a||!b) return; const A=rectOf(a), B=rectOf(b), el=pileEl(n); el.classList.add('bcFly'); el.style.left=A.left+A.width/2-14+'px'; el.style.top=A.top+A.height/2-14+'px'; document.body.appendChild(el);
  const dx=B.left+B.width/2-A.left-A.width/2, dy=B.top+B.height/2-A.top-A.height/2;
  await el.animate([{transform:'none'},{transform:`translate(${dx*.5}px,${dy*.5-18}px)`,offset:.5},{transform:`translate(${dx}px,${dy}px)`}],{duration:ms,easing:'ease-in-out'}).finished.catch(()=>{}); el.remove(); }
// 当たりの大きさは、最初に置いた額の何倍になったかで決める（のせて勝ち続けるほど派手になる）。札が出るので文字の帯は出さない
function cheer(m,el){ const c=centerOf(el);
  if(m>=10){ Snd.big(); flash('#ffd23f'); shake(true); party(2500); burst(c.x,c.y,26); rain(50); }
  else if(m>=3){ Snd.win(); flash(); shake(); burst(c.x,c.y,16); }
  else { Snd.coin(); burst(c.x,c.y,7); } }

/* ===== 台 =====
   o={id,name,img,sec,maxPay,cap,ride,go,how,scene(),idle(g),round(g,bet)→{pay,said,win},spots,hist}
   spots がある台（ルーレット）は、選んだチップを [data-s] に何か所でも置ける。ない台は、チップを押すとそのまま置かれる
   spots の台の置いたチップの絵は pile(g,要素,額)。置いたあとは placed、終わったあとは done が呼ばれる
   ride は「そのまま賭ける」の上限（0なら出さない）。canRide(bets) で止めることもできる */
function table(o){
  const ID=o.id, CAP=o.cap||10000;
  let st, busy=false, chip=MIN, bets={}, last=null, won=0, base=0, quick=false, fx=null, tok=0, pick=null;
  const q=s=>st.querySelector(s), sum=b=>b?Object.values(b).reduce((a,x)=>a+x,0):0;
  const here=t=>t===tok&&st&&st.isConnected;
  const g={ q, data:{}, get st(){ return st; }, get bets(){ return bets; }, get quick(){ return quick; }, get busy(){ return busy; }, get asking(){ return !!pick; },
    calm(){ quick=false; },
    msg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); },
    // 待つ。台をタップしたら早く進む。離れたら false
    async wait(ms){ const t=tok, end=performance.now()+ms; while(performance.now()<end&&!(quick&&performance.now()>end-ms*.75)) await sleep(16); return here(t); },
    // f(0〜1) を毎コマ呼ぶ。タップで早送り。離れたら false
    run(ms,f){ const t=tok; return new Promise(r=>{ let k=0, p=performance.now(); (function s(){ if(!here(t)) return r(false); const n=performance.now(); k=Math.min(1,k+(n-p)/ms*(quick?3.5:1)); p=n; f(k); k<1?requestAnimationFrame(s):r(true); })(); }); },
    // 下のボタンで選んでもらう。l=[{v,label,sub,cls,off}]
    acts(l){ const c=q('[data-ctl]'); c.innerHTML=''; c.className='bcCtl n'+l.length; q('.machine').classList.add('asking'); const t=tok;
      return new Promise(res=>{ pick=v=>{ if(!pick||!here(t)) return; const b=l.find(x=>x.v===v); if(!b||b.off) return; pick=null; quick=false; q('.machine').classList.remove('asking'); res(v); };
        for(const b of l){ const e=btn('big '+(b.cls||''),`${b.label}${b.sub?`<small>${b.sub}</small>`:''}`,()=>pick&&pick(b.v)); e.disabled=!!b.off; e.dataset.a=b.v; c.appendChild(e); } }); },
    end(){ pick=null; quick=false; q('.machine').classList.remove('asking'); }, // 盤の上で終わったとき、出したボタンを引っこめる
    choose(v){ if(pick){ pick(v); return !pick; } return false; }, // 盤の上の指の動きから選ぶとき
    label(v,t,sub){ const e=q(`[data-a="${v}"]`); if(e) e.innerHTML=t+(sub?`<small>${sub}</small>`:''); return e; },
    hold(p){ if(TI.S.pend){ TI.S.pend.res={pay:Math.floor(p)}; TI.save(); } },
    more(n){ if(!TI.S.pend||!pay(n)) return false; TI.S.pend.bet+=n; TI.save(); return true; },
    spot, pile, cand(l){ const e=q('[data-cand]'); e.innerHTML=l.map(x=>`<i class="${x.c||''}">${x.t}</i>`).join(''); return [...e.children]; },
    histPush(v){ histPush(ID,v); }, hist(){ const e=q('[data-hist]'); if(e) e.innerHTML=histHtml(histGet(ID),o.hist); },
    place(k){ place(k,chip); }, go(){ const b=q('[data-go]'); if(b&&!b.disabled&&!busy) b.onpointerdown(new Event('x')); },
    from(e,el,ms=170){ const R=rectOf(e), D=rectOf(el||q('.dealer')); SE.card(); return e.animate([{transform:`translate(${D.left-R.left}px,${D.top-R.top}px) scale(.6)`},{transform:'none'}],{duration:quick?ms*.4:ms,easing:'ease-out'}).finished.catch(()=>{}); },
  };
  function spot(k='x'){ return q(`[data-s="${k}"]`); }
  function pile(k,n){ const e=spot(k); if(!e) return; e.classList.toggle('on',n>0); if(o.pile) return o.pile(g,e,n); const w=e.querySelector('.on1')||e; w.innerHTML=''; if(n>0) w.append(pileEl(n),h(`<b>${fmt(n)}</b>`)); }
  const piles=()=>o.spots?st.querySelectorAll('[data-s]').forEach(e=>pile(e.dataset.s,bets[e.dataset.s]||0)):pile('x',sum(bets));
  function btn(c,html,f){ const b=h(`<button class="${c}">${html}</button>`); b.onpointerdown=e=>{ e.preventDefault(); e.stopPropagation(); Snd.init(); if(!b.disabled) f(); }; return b; }
  function render(){
    st.innerHTML='';
    const m=h(`<div class="machine ck ct ${ID.toLowerCase()}">${cabinet('t-casino',`<div class="screen"><div class="felt"><div class="ring"></div><img class="dealer" src="${IMG(o.img)}">${o.scene(g)}</div></div>`)}
      <div class="msg" data-msg></div><div class="bcCtl" data-ctl></div>
      <div class="ctl2"><button data-how>あそびかた</button><button data-back hidden>あんこを戻す</button></div></div>`);
    st.appendChild(m);
    q('[data-back]').onclick=()=>{ if(busy) return; Snd.click(); refundCredit(); bets={}; draw(); };
    q('[data-how]').onclick=()=>howTo(o.name,o.how);
    m.addEventListener('pointerdown',()=>{ if(busy&&!pick) quick=true; });
    if(o.spots) m.addEventListener('click',e=>{ const b=e.target.closest('[data-s]'); if(b) place(b.dataset.s,chip); });
    TI.creditDraw=()=>{ if(m.isConnected&&!busy) draw(); };
    g.hist(); o.idle(g); draw(); if(!creditGet(ID)) g.msg(TI.S.hand<MIN?POOR():o.spots?'賭ける所をタップ':'チップを置いて 始める');
  }
  function draw(){
    if(!st||!q('[data-ctl]')) return;
    const m=q('.machine'); m.classList.toggle('busy',busy); m.classList.remove('asking');
    let v=creditGet(ID), hand=TI.S.hand; const ctl=q('[data-ctl]'); if(!v&&!busy) bets={};
    q('[data-back]').hidden=busy||v<=0; if(busy) return;
    piles();
    while(chip>MIN&&chip>hand&&v<CAP) chip=CHIPS[CHIPS.indexOf(chip)-1];
    ctl.innerHTML=''; ctl.className='bcCtl';
    const L=sum(last), ride=!v&&won>0&&o.ride&&won<=o.ride&&hand>=won&&(!o.canRide||o.canRide(last)), again=!v&&L>0&&hand>=L;
    if(ride) ctl.appendChild(btn('big ride',`そのまま賭ける<small>${fmt(won)}</small>`,()=>play({[Object.keys(last)[0]]:won},true)));
    else { const t=h(`<div class="tray${o.spots?'':' drop'}">${CHIPS.map(c=>`<button data-c="${c}" class="${o.spots&&c===chip?'sel':''}" ${hand<c||v+(o.spots?1:c)>CAP?'disabled':''}>${chipHtml(c)}${fmt(c)}</button>`).join('')}</div>`);
      t.onclick=e=>{ const b=e.target.closest('[data-c]'); if(!b||b.disabled) return; chip=+b.dataset.c; if(o.spots){ SE.chip(); TI.S.last.bcChip=chip; TI.save(); draw(); } else place('x',chip); }; ctl.appendChild(t); }
    const go=again?btn('big',`もう1回<small>${fmt(L)}</small>`,()=>play(last,false)):btn('big',o.go||'配る',()=>play(null,false)); go.disabled=!again&&v<=0; go.dataset.go=''; ctl.appendChild(go);
  }
  function clear(){ fx&&fx.remove(); fx=null; o.idle(g); }
  function place(k,c){
    if(busy) return; Snd.init(); if(won||g.data.done){ clear(); g.data.done=false; } won=0; g.msg('');
    const v=creditGet(ID), add=Math.min(c,CAP-v,Math.floor(TI.S.hand/MIN)*MIN); if(add<=0){ g.msg(v>=CAP?`ここまで（${fmt(CAP)}）`:'あんこが足りないよ'); return; }
    const nb=v?{...bets}:{}; nb[k]=(nb[k]||0)+add; setAnko(TI.S.hand-add); creditSet(ID,v+add); bets=nb; draw(); SE.chip(); o.placed&&o.placed(g,bets);
    const p=spot(k)?.querySelector('.bcPile'); p&&p.lastElementChild.animate([{transform:'translateY(-26px)'},{transform:'none'}],{duration:130,easing:'ease-in'});
  }
  /* 1回遊ぶ。nb があれば手持ちからその置き方で、なければ置いてあるチップで始める。ride は勝ち分をのせた回 */
  async function play(nb,ride){
    if(busy) return;
    const fresh=!nb, put={...bets}; let bet; if(fresh){ bet=creditGet(ID); if(bet<=0) return; TI.S.cr=null; TI.S.hand+=bet; } else { bet=sum(nb); nb={...nb}; }
    if(!TI.begin(ID,bet)){ if(fresh){ TI.S.hand-=bet; creditSet(ID,bet); } g.msg('あんこが足りないよ'); return; }
    TI.S.pend.res={pay:0};
    bets=fresh?put:nb; // 引くときに画面が描き直されて、置き方が消えることがある
    busy=true; quick=false; const t=++tok;
    if(fresh){ setAnko.tok=(setAnko.tok||0)+1; const el=$('#ankoV'); if(el) el.textContent=fmt(TI.S.hand); $('#ankoBox')?.classList.remove('up','down'); }
    if(!ride){ base=bet; last={...bets}; }
    clear(); FX.parts=[]; draw(); g.msg('');
    piles();
    if(!fresh){ const e=spot(Object.keys(bets)[0]); fly(bet,$('#ankoBox'),e,190).then(()=>{ if(here(t)) SE.chip(); }); }
    const r=await o.round(g,bet); if(!here(t)||!r) return;
    // 決着
    quick=false; pick=null; const total=TI.S.pend?TI.S.pend.bet:bet, up=r.pay>total, D=q('.dealer');
    const W=r.win||(r.pay>0?Object.keys(bets):[]), L=Object.keys(bets).filter(k=>!W.includes(k)), A=e=>e&&(e.querySelector('.bcPile')||e);
    g.msg(r.said||'',up); g.hist(); g.data.done=true;
    for(const k of L){ fly(o.spots?bets[k]:total,A(spot(k)),D,260); pile(k,0); }
    if(r.pay>0){ const s=spot(W[0]);
      if(up){ if(!r.piled){ await fly(r.pay-total,D,s,210); if(!here(t)) return; SE.chip(); pile(W[0],r.pay); }
        cheer(r.pay/base,s); fx=endFx(q('.screen'),r.pay); const f=fx; setTimeout(()=>{ f.remove(); if(fx===f) fx=null; },1300); }
      if(!await g.wait(up?260:160)) return; const a=A(s); for(const k of W) pile(k,0); fly(r.pay,a.isConnected?a:s,$('#ankoBox'),280); SE.chip(); won=up?r.pay:0; }
    else { SE.lose(); won=0; if(!await g.wait(170)) return; }
    TI.finish(ID,total,r.pay,{});
    busy=false; draw(); o.done&&o.done(g);
    if(TI.S.hand<MIN){ setTimeout(()=>{ if(here(t)&&!busy&&!creditGet(ID)) g.msg(POOR()); },1400); checkBroke(); }
  }
  TI.add({id:ID,no:ID,area:'C',name:o.name,img:o.img,sec:o.sec,kind:'luck',prices:[MIN,CAP],maxPay:o.maxPay,
    mount(s){ st=s; busy=false; tok++; won=0; last=null; bets={}; pick=null; g.data={}; chip=CHIPS.includes(TI.S.last.bcChip)?TI.S.last.bcChip:MIN; render(); },
    unmount(){ busy=false; tok++; pick=null; fx&&fx.remove(); fx=null; o.leave&&o.leave(g); document.querySelectorAll('.bcFly').forEach(e=>e.remove()); },
    busy:()=>busy,
  });
  return g;
}
return {CHIPS,CHIP,MIN,POOR,noise,SE,chipHtml,pileEl,rectOf,fly,cheer,table};
})();
