/* C09 緑のゼロ（2026-12-28 作り直し）
   数字の台にチップを好きなだけ置いて、自分で円盤を回す。円盤は大きく見せ、おそくなってから数字を1つずつ越える所が見どころ。
   賭けられるもの（赤・黒・番号）と倍率は logic/v2.js の C09 のまま。合計は1回5,000まで */
(function(){
const C=V2.C09, SE=CT.SE, CAP=C.CAP*10, N=37, SEG=360/N, RW=290;
const isCol=k=>k==='r'||k==='k', COL={r:'#c8102e',k:'#1a1a22',g:'#1f8a56'};
v2css('c09Css',`
.c09 .rl{position:relative;width:100%;flex:1;min-height:0;display:flex;flex-direction:column;gap:7px}
.c09 .wbox{position:relative;width:calc(100% + 12px);margin:-8px -6px 0;flex:1;min-height:96px;overflow:hidden;touch-action:none}
.c09 .rwh{position:absolute;left:50%;top:14px;width:${RW*2}px;height:${RW*2}px;margin-left:${-RW}px;will-change:transform}
.c09 .rwh text{font-family:"Dela Gothic One";font-size:21px;fill:#fff;text-anchor:middle}
.c09 .rwh .mk{display:none}.c09 .rwh .mk.on{display:inline}
.c09 .rwh .hit{stroke:#ffd23f;stroke-width:4}
.c09 .ball{position:absolute;left:50%;top:52px;width:34px;height:34px;margin-left:-17px;z-index:3;filter:drop-shadow(0 3px 2px #000a)}
.c09 .ball img{width:100%;display:block}
.c09 .hist.runs{height:88px;padding:5px}
.c09 .hist .hcol i{width:17px;height:17px;font-size:9px}.c09 .hist .hcol em{font-size:13px}
.c09 .hist:empty{display:block;background:none}
.c09.spin .hist{display:none}
.c09 .mat{display:grid;grid-template-columns:repeat(10,1fr);grid-auto-rows:32px;gap:3px;width:100%;flex:none}
.c09 .mat button,.c09 .cols button{position:relative;border:2px solid #ffffff38;border-radius:7px;color:#fff;font-family:"Dela Gothic One";font-size:15px;line-height:1;padding:0;min-width:0}
.c09 .mat .r,.c09 .cols .r{background:#c8102e}.c09 .mat .k,.c09 .cols .k{background:#1a1a22}.c09 .mat .g{background:#1f8a56;grid-row:span 4}
.c09 .mat .on,.c09 .cols .on{border-color:var(--gold)}
.c09 .mat .won,.c09 .cols .won{box-shadow:0 0 0 3px var(--gold);z-index:2}
.c09 .mat .on1{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center}
.c09 .mat .on1 .bcChip{--c:28px}.c09 .mat .on1 img{display:none}.c09 .mat .on1 .bcChip::before{inset:9%}
.c09 .mat .on1 b{position:absolute;font-weight:400;font-size:10px;color:#3a1a00;letter-spacing:-.5px}
.c09 .cols{display:grid;grid-template-columns:1fr 1fr;gap:5px;width:100%;flex:none}
.c09 .cols button{height:42px;font-size:16px;text-align:left;padding-left:12px}.c09 .cols small{font-size:12px;margin-left:5px}
.c09 .cols .on small{display:none}
.c09 .cols .on1{position:absolute;right:10px;top:0;bottom:4px;display:flex;align-items:flex-end;gap:5px}.c09 .cols .on1 b{font-weight:400;font-size:15px;line-height:28px}
.c09 .dealer{display:none}
.c09 .rwh .dl{fill:#0a3a22}
@media (min-height:720px){.c09 .hist.runs{height:118px}.c09 .hist .hcol i{width:22px;height:22px;font-size:11px}.c09 .hist .hcol em{font-size:15px}.c09 .mat{grid-auto-rows:36px}.c09 .cols button{height:46px}}
@media (max-height:600px){.c09 .hist.runs{height:66px;padding:4px}.c09 .hist .hcol{gap:1px}.c09 .hist .hcol i{width:13px;height:13px;font-size:7px}.c09 .hist .hcol em{font-size:11px;margin:0}.c09 .mat{grid-auto-rows:25px}.c09 .mat button{font-size:12px}.c09 .cols button{height:34px}.c09 .cols .on1{bottom:1px}.c09 .rl{gap:4px}.c09 .wbox{min-height:74px}}
`);
function wheel(){ const c=RW, R=RW-6, r=RW-86; let p='';
  C.ORDER.forEach((v,i)=>{ const a0=((i-.5)*SEG-90)*Math.PI/180, a1=((i+.5)*SEG-90)*Math.PI/180, pt=(a,q)=>`${(c+q*Math.cos(a)).toFixed(2)},${(c+q*Math.sin(a)).toFixed(2)}`;
    p+=`<path data-p="${v}" d="M${pt(a0,r)} L${pt(a0,R)} A${R} ${R} 0 0 1 ${pt(a1,R)} L${pt(a1,r)} A${r} ${r} 0 0 0 ${pt(a0,r)}" fill="${COL[C.col(v)]}" stroke="#d8b04a" stroke-width="1.6"/><g transform="rotate(${i*SEG} ${c} ${c})"><text x="${c}" y="29">${v}</text><circle class="mk" data-m="${v}" cx="${c}" cy="76" r="8" fill="#ffd23f" stroke="#4a1a00" stroke-width="2"/></g>`; });
  return `<svg class="rwh" data-wh viewBox="0 0 ${RW*2} ${RW*2}"><circle cx="${c}" cy="${c}" r="${RW}" fill="#7a4e10"/>${p}<circle cx="${c}" cy="${c}" r="${r}" fill="#5a3408"/><circle cx="${c}" cy="${c}" r="${r-10}" fill="#7a4e10"/></svg>`; }
let pos=0; // いま真上にある区画（0〜37、小数あり）
const setPos=(g,x)=>{ pos=x; g.q('[data-wh]').style.transform=`rotate(${-(x*SEG)}deg)`; };
const marks=g=>g.q('[data-wh]').querySelectorAll('.mk').forEach(e=>e.classList.toggle('on',(g.bets[e.dataset.m]||0)>0));
const total=b=>Object.values(b).reduce((a,x)=>a+x,0);
CT.table({id:'C09',name:'緑のゼロ',img:'t30',sec:10,maxPay:'36倍',cap:CAP,ride:8000,go:'回す',spots:true,canRide:b=>Object.keys(b).length===1&&isCol(Object.keys(b)[0]),
  hist:{key:n=>C.col(n),cls:n=>C.col(n),cell:n=>n},
  how:`円盤がどの数字で止まるかに賭けます。下でチップを選んで、数字や赤・黒をタップすると置けます。何か所に置いてもかまいません。<br><br><b>赤・黒</b>は2倍、<b>数字</b>は36倍。0は緑で、赤にも黒にも入りません。<br><br>「回す」か、円盤を指で横にはじくと回ります。止まる数字は回す前に決まっていて、回し方では変わりません。<br>1回に賭けられるのは合計${fmt(CAP)}まで。赤か黒だけに賭けて勝ったら、もらった分を同じ色に全部賭けられます（${fmt(8000)}まで）。`,
  scene:()=>`<div class="rl"><div class="wbox" data-wb>${wheel()}<div class="ball" data-ball><img src="${IMG('t00')}"></div></div>${HIST({})}<div class="mat">${[0,...Array.from({length:36},(_,i)=>i+1)].map(n=>`<button class="${C.col(n)}" data-s="${n}">${n}<span class="on1"></span></button>`).join('')}</div><div class="cols"><button class="r" data-s="r">赤<small>2倍</small><span class="on1"></span></button><button class="k" data-s="k">黒<small>2倍</small><span class="on1"></span></button></div></div>`,
  pile(g,e,n){ const w=e.querySelector('.on1'), num=!isCol(e.dataset.s); w.innerHTML=''; if(n<=0) return; if(num){ const v=[1000,500,100].find(c=>n>=c)||100; w.innerHTML=CT.chipHtml(v)+`<b>${n>=10000?Math.floor(n/1000)+'k':n>=1000?n/1000+'k':n}</b>`; w.firstChild.classList.add('bcPile'); } else w.append(CT.pileEl(n),h(`<b>${fmt(n)}</b>`)); },
  placed(g,b){ marks(g); g.msg(Object.keys(b).length>1?`合計 ${fmt(total(b))}`:''); },
  idle(g){ g.q('.machine').classList.remove('spin'); g.q('[data-wh]').querySelectorAll('.hit').forEach(e=>e.classList.remove('hit')); ready(g); marks(g); setPos(g,pos); },
  done(g){ g.q('.machine').classList.remove('spin'); },
  async round(g,bet){
    const n=C.spin(), idx=C.ORDER.indexOf(n), b=g.bets, win=Object.keys(b).filter(k=>C.pay(b[k],isCol(k)?k:+k,n)>0), pay=win.reduce((a,k)=>a+C.pay(b[k],isCol(k)?k:+k,n),0);
    g.hold(pay); g.histPush(n); marks(g); g.q('.machine').classList.add('spin');
    const a=((pos%N)+N)%N, D=N*1+((idx-a)%N+N)%N+(((idx-a)%N+N)%N<14?N:0), ball=g.q('[data-ball]');
    // 賭けた数字のそばを、おそくなってから通るときは少し長く
    const near=Object.keys(b).some(k=>!isCol(k)&&(()=>{ const d=((idx-C.ORDER.indexOf(+k))%N+N)%N; return d<=4; })()), T=near?2900:2300; let last=Math.round(a);
    if(!await g.run(T,k=>{ const u=1-Math.pow(1-k,2.7), x0=a+D*u, sp=D*2.7*Math.pow(1-k,1.7)/(T/1000);
      // おそくなるほど、仕切りに引っかかって1つずつ進む
      const i=Math.floor(x0+.5), f=x0-i, m=Math.max(0,Math.min(1,1-sp/16)), e=Math.sign(f)*Math.pow(Math.abs(f)*2,1+m*3.2)/2, x=k>=1?a+D:i+e; setPos(g,x);
      const lift=Math.pow(Math.abs(e)*2,1.6)*(3+m*13); ball.style.transform=`translateY(${-lift}px) rotate(${e*50}deg)`;
      if(i!==last){ last=i; if(sp<40||i%3===0){ SE.dice(.08+.24*m); if(m>.35) Snd.tone(520,.03,'triangle',.05); } } })) return;
    setPos(g,idx); ball.style.transform='none'; SE.turn(); g.q(`[data-p="${n}"]`).classList.add('hit');
    for(const k of [n,C.col(n)]) g.spot(k)?.classList.add('won');
    if(!await g.wait(260)) return;
    return {pay,win,said:`${n}　${{r:'赤',k:'黒',g:'緑'}[C.col(n)]}${pay>0&&pay<=bet?`　${fmt(pay)}戻る`:''}`};
  }});
function ready(g){ g.st.querySelectorAll('.mat .won,.cols .won').forEach(e=>e.classList.remove('won')); const w=g.q('[data-wb]'); let x0=null;
  w.onpointerdown=e=>{ if(g.busy) return; x0=e.clientX; }; w.onpointerup=e=>{ if(x0===null) return; const d=e.clientX-x0; x0=null; if(Math.abs(d)>28) g.go(); }; w.onpointercancel=()=>{ x0=null; }; }
})();
