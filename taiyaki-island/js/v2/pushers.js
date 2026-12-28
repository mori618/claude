/* P02 時計塔の落とし物・P03 鉱山の連結トロッコ・P04 満開さくら橋（統合仕様書2.3 第05章）
   P01と同じ共通盤面（5列×8段、受け口は連続3列が1→2→3→2と動く、工事1列）。見た目はP01の盤を土台に、台ごとの色と特殊物を重ねる。
   楽しさ：1投10あんこ。受け口と工事を見て落としどころを読み、特殊物を正面に落として「今受け取る」か「盤面に使う」かを選ぶ。 */
(function(){
// 盤の土台の見た目（P02〜P04で共通）
v2css('p01Css',`
.p01 .felt{display:flex;flex-direction:column;background:linear-gradient(180deg,#0f5a5a,#0a3d40 60%,#06282a)}
.p01 .hud{flex:none;display:flex;justify-content:space-between;align-items:center;padding:6px 8px 2px;font-weight:800;font-size:clamp(10px,3.1cqw,12px);color:#cff7f2}
.p01 .hud b{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(12px,3.8cqw,15px);color:var(--gold)}
.p01 .pr{display:inline-flex;gap:3px;vertical-align:-2px}.p01 .pr i{width:13px;height:13px;border-radius:50%;background:#ffffff22;box-shadow:inset 0 0 0 1px #ffffff55}.p01 .pr i.on{background:radial-gradient(circle at 35% 35%,#fff,#e8e0ff 50%,#b9a8e8);box-shadow:0 0 6px #fff}
.p01 .chutes{flex:none;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:2px 8px}
.p01 .chutes button{height:clamp(30px,8.5cqh,40px);border:none;border-radius:10px;background:linear-gradient(180deg,#2a6a6a,#174444);box-shadow:inset 0 0 0 2px #3fa8a0;color:#cff7f2;font-family:"Dela Gothic One";font-size:12px}
.p01 .chutes button.sel{background:linear-gradient(180deg,#fff1b8,#ffc23a);color:#5a1e00;box-shadow:0 0 0 2px #8a4b0f}
.p01 .chutes button.land{box-shadow:inset 0 0 0 2px #3fa8a0,0 0 0 3px #fff,0 0 14px #fff}
.p01 .chutes button.sel.land{box-shadow:0 0 0 3px #fff,0 0 14px #fff}
.p01 .sweep{position:relative;flex:none;height:8px;margin:2px 10px 14px;border-radius:4px;background:#06282a;box-shadow:inset 0 0 0 1px #3fa8a0}
.p01 .sweep i{position:absolute;top:-2px;width:16px;height:12px;margin-left:-8px;border-radius:4px;background:#ffd23f;box-shadow:0 0 6px #ffd23f}
.p01 .sweep span{position:absolute;top:10px;font-weight:800;font-size:9px;color:#9fd8d0}
.p01 .board{position:relative;flex:1 1 0;min-height:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:0 8px}
.p01 .col{position:relative;display:grid;grid-template-rows:repeat(8,minmax(0,1fr));gap:2px;padding:3px;min-height:0;overflow:hidden;border-radius:8px 8px 0 0;background:linear-gradient(180deg,#0a3d40,#0f5a5a);box-shadow:inset 0 0 0 1px #3fa8a055}
.p01 .col.front{background:linear-gradient(180deg,#0a3d40,#1f7a5a);box-shadow:inset 0 0 0 2px #7fe0a6}
.p01 .col.kouji{background:repeating-linear-gradient(135deg,#0a3d40 0 10px,#2a3030 10px 20px);box-shadow:inset 0 0 0 2px #ffb02a}
.p01 .c{position:relative;display:flex;align-items:center;justify-content:center;min-height:0;min-width:0}
.p01 .m,.p01 .p{height:100%;max-height:100%;max-width:100%;aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center}
.p01 .m{background:radial-gradient(circle at 35% 30%,#fff6c8,#ffd23f 45%,#c98a12);box-shadow:inset 0 -2px 0 #8a5a08,0 1px 1px #0006}
.p01 .m img{width:62%;max-height:62%;object-fit:contain;opacity:.55;filter:sepia(1) saturate(2)}
.p01 .p{background:radial-gradient(circle at 35% 30%,#fff,#f0eaff 45%,#b9a8e8);box-shadow:0 0 8px #fff,inset 0 -2px 0 #8a7ab8}
.p01 .p img{width:74%;max-height:74%;object-fit:contain}
.p01 .c.new>div{animation:p01in .35s ease-out}
@keyframes p01in{from{transform:translateY(-120%);opacity:0}}
.p01 .edge{flex:none;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:0 8px}
.p01 .edge div{height:clamp(22px,6.5cqh,30px);border-radius:0 0 10px 10px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:clamp(11px,3.4cqw,13px);color:#c8f0ea;background:#041a1c;box-shadow:inset 0 -3px 0 #000}
.p01 .edge .rv{background:linear-gradient(180deg,#7fe0a6,#2fa86c);color:#0b3322;box-shadow:inset 0 -3px 0 #11573a}
.p01 .edge .kj{background:repeating-linear-gradient(135deg,#ffd23f 0 6px,#2a2a2a 6px 12px);color:#fff;text-shadow:0 1px 2px #000}
.p01 .next{flex:none;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:2px 8px 6px;font-weight:800;font-size:11px;color:#c8f0ea;text-align:center}
.p01 .next .on{color:#ffd23f}
.p01 .fall{position:absolute;z-index:5;width:16%;aspect-ratio:1;transform:translate(-50%,0);pointer-events:none}
.p01 .gain{position:absolute;z-index:6;transform:translate(-50%,-100%);font-family:"Dela Gothic One";font-size:16px;color:var(--gold);-webkit-text-stroke:2px #06282a;animation:pop .3s;pointer-events:none}
`);
v2css('pxCss',`
.px .k,.px .t,.px .f{height:100%;max-height:100%;max-width:100%;aspect-ratio:1;display:flex;align-items:center;justify-content:center;position:relative}
.px .k{border-radius:50%;background:radial-gradient(circle,#3a2a10 0 52%,#ffd23f 54% 66%,#b8860b 68% 72%,transparent 73%)}
.px .k::after{content:"";position:absolute;right:-6%;bottom:2%;width:34%;height:16%;border-radius:2px;background:linear-gradient(90deg,#ffd23f,#b8860b);transform:rotate(45deg);transform-origin:left center}
.px .k img{width:58%;max-height:58%;object-fit:contain;position:relative;z-index:1}
.px .t::after{content:"";position:absolute;left:4%;right:4%;top:46%;bottom:8%;z-index:2;background:linear-gradient(180deg,#c9d2dc,#7a8592 40%,#4a5462);clip-path:polygon(0 0,100% 0,86% 100%,14% 100%)}
.px .t::before{content:"";position:absolute;left:18%;right:18%;bottom:0;height:14%;z-index:3;background:radial-gradient(circle at 20% 50%,#222 0 32%,#888 34% 40%,transparent 42%),radial-gradient(circle at 80% 50%,#222 0 32%,#888 34% 40%,transparent 42%)}
.px .t img{width:78%;max-height:78%;object-fit:contain;position:relative;z-index:1;transform:translateY(-18%);filter:drop-shadow(0 0 3px #ffd23f)}
.px .f{border-radius:50%;background:radial-gradient(circle at 50% 14%,#ffc8dc 0 22%,transparent 23%),radial-gradient(circle at 86% 40%,#ffc8dc 0 22%,transparent 23%),radial-gradient(circle at 72% 84%,#ffc8dc 0 22%,transparent 23%),radial-gradient(circle at 28% 84%,#ffc8dc 0 22%,transparent 23%),radial-gradient(circle at 14% 40%,#ffc8dc 0 22%,transparent 23%),radial-gradient(circle,#ff8ab4 0 30%,transparent 31%)}
.px .f img{width:52%;max-height:52%;object-fit:contain;position:relative}
.px .hud .lamp{display:inline-block;width:11px;height:11px;border-radius:50%;background:#333;box-shadow:inset 0 0 0 1px #666;vertical-align:-1px}
.px .hud .lamp.on{background:radial-gradient(circle,#fff,#ffd23f 50%,#ff8a00);box-shadow:0 0 8px #ffd23f}
.px .row5{flex:none;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:0 8px 2px}
.px .spCount{display:inline-flex;gap:3px;vertical-align:-2px}
.px .spCount i{width:13px;height:13px;border-radius:50%;background:#ffffff22;box-shadow:inset 0 0 0 1px #ffffff55}
.px .spCount i.on{background:var(--gold);box-shadow:0 0 6px var(--gold)}

/* P02 時計塔 */
.p02 .felt{background:linear-gradient(180deg,#1a2240,#121a33 60%,#0b1022)}
.p02 .hud{color:#d8e0ff}
.p02 .chutes button{background:linear-gradient(180deg,#3a4470,#232c50);box-shadow:inset 0 0 0 2px #b8a060;color:#f0e6c8}
.p02 .col{background:linear-gradient(180deg,#121a33,#1f2a50);box-shadow:inset 0 0 0 1px #b8a06055}
.p02 .col.front{background:linear-gradient(180deg,#121a33,#2a4a50);box-shadow:inset 0 0 0 2px #7fe0a6}
.p02 .col.wide{background:linear-gradient(180deg,#2a2410,#4a3a10);box-shadow:inset 0 0 0 2px #ffd23f}
.p02 .edge div{background:#070a18}
.p02 .edge .wd{background:linear-gradient(180deg,#ffe58a,#ffb21f);color:#5a1e00;box-shadow:inset 0 -3px 0 #8a4a00}
.p02 .clock{flex:none;display:flex;align-items:center;justify-content:center;gap:8px;padding:2px 8px 4px}
.p02 .dial{position:relative;width:clamp(40px,12cqw,52px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#fff8e0 0 62%,#b8a060 64% 70%,#4a3a10 72%);box-shadow:0 2px 6px #0008;display:flex;align-items:center;justify-content:center}
.p02 .dial i{position:absolute;left:50%;bottom:50%;width:3px;margin-left:-1.5px;border-radius:2px;background:#3a2a10;transform-origin:50% 100%}
.p02 .dial i.h{height:26%;transform:rotate(var(--h))}.p02 .dial i.mi{height:36%;transform:rotate(var(--m))}
.p02 .dial img{width:78%;display:none;animation:pop .4s}
.p02 .clock.on .dial{width:clamp(54px,16cqw,66px);background:radial-gradient(circle,#fff6c8 0 62%,#ffd23f 64% 70%,#8a5a00 72%);box-shadow:0 0 16px #ffd23f}
.p02 .clock.on .dial i{display:none}.p02 .clock.on .dial img{display:block}
.p02 .clock .txt{font-weight:800;font-size:clamp(10px,3.1cqw,12px);color:#d8e0ff;line-height:1.3}
.p02 .clock .txt b{font-family:"Dela Gothic One";font-weight:400;color:var(--gold);font-size:1.2em}

/* P03 鉱山 */
.p03 .felt{background:linear-gradient(180deg,#3a2a1e,#2a1e14 60%,#1a120c)}
.p03 .hud{color:#f0dcc0}
.p03 .chutes button{background:linear-gradient(180deg,#6a5040,#3a2a1e);box-shadow:inset 0 0 0 2px #a08060;color:#f0dcc0}
.p03 .col{background:linear-gradient(180deg,#2a1e14,#4a3626);box-shadow:inset 0 0 0 1px #a0806055}
.p03 .col::after{content:"";position:absolute;left:12%;right:12%;top:0;bottom:0;pointer-events:none;border-left:2px solid #8a7a6a44;border-right:2px solid #8a7a6a44}
.p03 .col.front{background:linear-gradient(180deg,#2a1e14,#3a5a3a);box-shadow:inset 0 0 0 2px #7fe0a6}
.p03 .edge div{background:#120c08}
.p03 .linkRow{flex:none;display:flex;justify-content:center;align-items:center;gap:8px;padding:0 8px 4px;font-weight:800;font-size:clamp(10px,3cqw,12px);color:#f0dcc0}
.p03 .linkRow .bar{display:flex;gap:3px}.p03 .linkRow .bar i{width:18px;height:6px;border-radius:3px;background:#555}
.p03 .linkRow.on{color:#ffd23f}.p03 .linkRow.on .bar i{background:#ffd23f;box-shadow:0 0 6px #ffd23f}

/* P04 さくら橋 */
.p04 .felt{background:linear-gradient(180deg,#2a1838,#3a1e3a 50%,#1e0f22)}
.p04 .hud{color:#ffe0ee}
.p04 .chutes button{background:linear-gradient(180deg,#6a3a5a,#3a1e3a);box-shadow:inset 0 0 0 2px #ff9ac0;color:#ffe0ee}
.p04 .col{background:linear-gradient(180deg,#1e0f22,#3a1e3a);box-shadow:inset 0 0 0 1px #ff9ac055}
.p04 .col.front{background:linear-gradient(180deg,#1e0f22,#3a4a3a);box-shadow:inset 0 0 0 2px #7fe0a6}
.p04 .edge div{background:#120814}
.p04 .bridge{position:relative;flex:none;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:4px 8px 6px;margin:0 6px 4px;border-radius:0 0 40% 40%/0 0 100% 100%;
  background:linear-gradient(180deg,#c84a4a,#8a2a2a);box-shadow:inset 0 -3px 0 #5a1414,0 3px 0 #3a0a0a}
.p04 .bridge div{height:clamp(26px,8cqw,34px);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:11px;color:#ffd8e4}
.p04 .bridge div .f{height:100%}
.p04 .bridge div.aim{border-radius:50%;box-shadow:inset 0 0 0 2px #ffffff66;animation:blink 1.2s steps(2) infinite}
`);

function pusher(o){
  const P=V2P[o.id], ID=o.id, SP=P.SP;
  let st,s,busy=false,sel=2,raf=0;
  const q=x=>st.querySelector(x);
  const msg=(t,hl)=>{ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); };
  const key='P'+ID;
  const load=()=>{ const v=TI.S.last[key]; s=v&&v.cols?v:P.fresh(); };
  const save=()=>{ TI.S.last[key]=s; TI.save(); };
  const landing=()=>{ const ph=((clock()/1000)%2)/2; return {lane:ph<.5?sel:(sel+1)%5,ph}; };
  const itemHtml=it=>it==='m'?`<div class="m"><img src="${IMG('t00')}"></div>`:`<div class="${it}"><img src="${IMG(o.spImg)}"></div>`;
  function render(){
    st.innerHTML='';
    const m=h(`<div class="machine p01 px ${o.cls}">
      ${cabinet('t-pier',`<div class="screen"><div class="felt">
        <div class="hud"><span>投入 <b data-in>0</b></span><span>回収 <b data-out>0</b></span><span data-sp></span></div>
        ${o.top||''}
        <div class="sweep"><i data-sw></i></div>
        ${o.mid||''}
        <div class="board" data-bd></div>
        <div class="edge" data-ed></div>
        <div class="chutes" data-ch>${[1,2,3,4,5].map(i=>`<button data-l="${i-1}">${i}</button>`).join('')}</div>
        <div class="next" data-nx></div>
      </div></div>`)}
      <div class="msg" data-msg>列を選んで 投入</div>
    </div>`);
    const cc=creditCtl({id:ID,fixed:P.COST,go:'投入',onHow:()=>howTo(o.name,COMMON+o.how),onGo:()=>throwIt()});
    m.prepend(cc.credit); m.append(cc.ctl,cc.ctl2); cc.draw();
    st.appendChild(m);
    q('[data-bd]').onclick=e=>{ if(busy) return; const r=q('[data-bd]').getBoundingClientRect(); const l=Math.max(0,Math.min(4,Math.floor((e.clientX-r.left)/r.width*5))); if(l===sel) return; Snd.click(); sel=l; TI.S.last[key+'sel']=sel; chutes(); };
    q('[data-ch]').onclick=e=>{ const b=e.target.closest('[data-l]'); if(!b) return; Snd.click(); sel=+b.dataset.l; TI.S.last[key+'sel']=sel; chutes(); };
    chutes(); board(); cancelAnimationFrame(raf); raf=requestAnimationFrame(tick);
  }
  function tick(){ if(!st.isConnected) return; const {lane,ph}=landing(); const sw=q('[data-sw]'); if(sw) sw.style.left=(ph<.5?ph*2:(2-ph*2))*100+'%';
    q('[data-ch]').querySelectorAll('button').forEach((b,i)=>b.classList.toggle('land',i===lane&&!busy)); raf=requestAnimationFrame(tick); }
  function chutes(){ q('[data-ch]').querySelectorAll('button').forEach((b,i)=>b.classList.toggle('sel',i===sel)); }
  function board(newLane=-1){
    const t=s.next, bd=q('[data-bd]'), wide=s.wide>0;
    const isF=ci=>wide||(ci>=t.left&&ci<=t.left+2&&ci!==t.kouji);
    bd.innerHTML=s.cols.map((c,ci)=>{ const kj=!wide&&ci===t.kouji;
      const cells=[]; for(let r=0;r<8;r++){ const it=c[7-r]; cells.push(`<div class="c ${r===8-c.length&&ci===newLane?'new':''}">${it?itemHtml(it):''}</div>`); }
      return `<div class="col ${wide?'wide':kj?'kouji':isF(ci)?'front':''}">${cells.join('')}</div>`; }).join('');
    q('[data-ed]').innerHTML=s.cols.map((_,ci)=>{ const kj=!wide&&ci===t.kouji;
      return wide?`<div class="wd">全幅</div>`:`<div class="${kj?'kj':isF(ci)?'rv':''}">${kj?'工事':isF(ci)?'受け口':'横穴'}</div>`; }).join('');
    const nl=V2P.RECV[(s.phase+1)%4]-1; if(s.wide>0){ q('[data-nx]').innerHTML=[0,1,2,3,4].map(i=>`<span class="on">${i===2?'次も全幅':''}</span>`).join(''); } else q('[data-nx]').innerHTML=[0,1,2,3,4].map(i=>`<span class="${i>=nl&&i<=nl+2?'on':''}">${i===nl?'次 ▶':i===nl+1?'受け口':i===nl+2?'◀':''}</span>`).join('');
    q('[data-in]').textContent=fmt(s.in); q('[data-out]').textContent=fmt(s.out);
    const left=P.EVERY-(s.throws%P.EVERY);
    q('[data-sp]').innerHTML=`${o.spName}まで あと<b>${left}</b>投`;
    o.draw?.(s,q);
  }
  function fallFx(ci,item,front,payTxt){
    const bd=q('[data-bd]'), r=bd.getBoundingClientRect(), fr=q('.felt').getBoundingClientRect(), x=(8+(r.width-16)*(ci+.5)/5)/fr.width*100+'%', y=(r.bottom-fr.top)+'px';
    const f=h(`<div class="fall">${itemHtml(item).replace('class="','style="height:auto;width:100%" class="')}</div>`); f.style.left=x; f.style.top=(r.bottom-fr.top-30)+'px'; q('.felt').appendChild(f);
    f.animate([{transform:'translate(-50%,0) scale(1)',opacity:1},{transform:`translate(-50%,${front?30:50}px) scale(${front?1.1:.5})`,opacity:front?1:0}],{duration:450,fill:'forwards'});
    setTimeout(()=>f.remove(),600);
    if(payTxt){ const g=h(`<div class="gain" style="left:${x};top:${y}">${payTxt}</div>`); q('.felt').appendChild(g); setTimeout(()=>g.remove(),1000); }
  }
  function zukan(){ TI.S.zukan=TI.S.zukan||{}; if(!TI.S.zukan[ID]){ TI.S.zukan[ID]={[o.spName]:1}; banner(`図鑑に${o.spName}を登録`,'gold small'); } }
  async function throwIt(){
    if(busy) return; if(s.choice) return choose();
    if(TI.S.hand<P.COST){ msg('あんこが足りないよ'); return; }
    busy=true; const {lane}=landing();
    pay(P.COST); Snd.tone(700,.06,'square',.04);
    const r=P.throwAt(s,lane);
    board(lane); await sleep(380);
    const got=r.pay+(r.bonus||0);
    if(r.fell){ fallFx(lane,r.fell,r.front,r.front?(r.sp?`${o.spName}！`:`＋${r.pay}`):'');
      if(r.sp){ Snd.reach(); zukan(); } else if(r.pay) Snd.coin(); else Snd.draw(); }
    if(got) gain(got);
    TI.tally(ID,P.COST,got);
    msg(o.say(r,s),!!r.front||!!r.bonus);
    if(r.bonus){ Snd.win(); banner(`3投とも落下 ＋${r.bonus}`,'gold small'); }
    save(); await sleep(350); board(); busy=false;
    if(s.choice) choose();
  }
  async function choose(){
    busy=true;
    const d=o.ask(s);
    const v=await ask({title:d.title,face:o.spImg,body:d.body,buttons:d.buttons});
    const r=P.choose(s,v);
    for(const f of r.falls){ if(!f.fell) continue; fallFx(f.c,f.fell,f.front,f.front?(f.fell==='m'?'＋10':`${o.spName}！`):''); await sleep(250); }
    if(r.pay){ gain(r.pay); if(v==='take') Snd.win(); else celebrate(r.pay,10,q('[data-bd]')); } else if(v!=='take') Snd.draw();
    msg(o.said(v,r,s),true);
    TI.tally(ID,0,r.pay); save(); board(); busy=false;
    if(s.choice) choose();
  }
  TI.add({id:ID,no:ID,area:'P',name:o.name,img:o.spImg,sec:2,kind:'skill',prices:[10],maxPay:'変動',
    mount(x){ st=x; busy=false; load(); sel=TI.S.last[key+'sel']??2; render(); if(s.choice) choose(); },
    unmount(){ cancelAnimationFrame(raf); TI.closeTally(ID); busy=false; },
    busy:()=>busy });
}
const COMMON='1投<b>10あんこ</b>。上の1〜5から列を選んで投入します。投入は2秒周期で、<b>前半なら選んだ列、後半なら右どなりの列</b>に入ります（白く光る列が今入る列）。<br>各列は奥から詰まっていて、<b>9個目が入ると一番手前が落ちます</b>。落ちた先が<b>緑の受け口</b>（連続3列）ならメダル1枚＝10あんこ。ほかは横穴です。受け口は投ごとに 1→2→3→2 列目と動き、下の矢印が次の位置。受け口のうち1列は、その投だけ<b>工事中</b>で横穴扱い。<br>';

/* 押したときに手前が落ちるか（満杯=8個） */
const fillTxt=(s,cs)=>cs.map(c=>`${c+1}列目 ${s.cols[c].length>=8?'満杯（押すと落ちる）':`あと${9-s.cols[c].length}個`}`).join('／');
/* ===== P02 時計塔の落とし物 ===== */
pusher({id:'P02',name:'時計塔の落とし物',cls:'p02',spImg:'t03',spName:'鍵',sub:'鍵で受け口が全幅に',howSub:'鍵で全幅',
  how:'<b>8投ごとに鍵</b>が出ます（最初から2列目の手前にも1本）。鍵を正面に落とすと、メダル1枚（10）に交換するか、<b>次の有料3投の受け口を全幅</b>にするかを選べます。全幅の間は工事もなく、どの列でも落ちれば正面です。<b>3投とも落下があれば最後に＋15</b>。全幅中にまた鍵を落として使うと、残りに3投が加わります。横穴に落ちた鍵は消えます。',
  top:'<div class="clock" data-clk><div class="dial"><i class="h"></i><i class="mi"></i><img src="'+IMG('t03')+'"></div><div class="txt" data-ct></div></div>',
  draw(s,q){ const c=q('[data-clk]'); c.classList.toggle('on',s.wide>0);
    const n=s.throws; c.querySelector('.h').style.setProperty('--h',(n*30)+'deg'); c.querySelector('.mi').style.setProperty('--m',(n*90)+'deg');
    q('[data-ct]').innerHTML=s.wide>0?`全幅 あと <b>${s.wide}</b>投<br>この区切りで落下 ${s.blkHit}/${s.blk}`:`鍵を正面に落とすと<br>受け口が 全幅に開く`; },
  say(r,s){ if(!r.fell) return `${r.lane+1}列目に入った（あと${8-s.cols[r.lane].length+1}個で手前が落ちる）`;
    if(r.sp) return '鍵を回収！'; if(r.front) return r.wide?`全幅で落下 ＋${r.pay}`:'正面に落ちた ＋10'; return r.item==='k'?'横穴に落ちた':'横穴に落ちた'; },
  ask:s=>({title:'鍵を拾った',body:s.wide>0?`いま全幅 あと${s.wide}投。使うと さらに3投ふえます。`:'次の有料3投、受け口が全幅（5列とも正面）になります。\n3投とも落下があれば最後に＋15。',
    buttons:[{label:'今受け取る ＋10',value:'take',cls:'mint'},{label:'全幅にする（3投）',value:'use'}]}),
  said:(v,r,s)=>v==='take'?'鍵を1枚に交換 ＋10':`受け口が全幅に。あと${s.wide}投`,
});

/* ===== P03 鉱山の連結トロッコ ===== */
pusher({id:'P03',name:'鉱山の連結トロッコ',cls:'p03',spImg:'t37',spName:'鉱車',sub:'鉱車が隣の列を押す',howSub:'鉱車で隣押し',
  how:'<b>7投ごとに鉱車</b>が出ます（最初から4列目の手前にも1台）。鉱車を正面に落とすと、メダル1枚（10）に交換するか、<b>左右の隣の列を1回ずつ押す</b>かを選べます。押した列の判定は、その投の受け口と工事のまま。<br><b>偶数投目は連結ランプ</b>が点き、その投で落ちた鉱車の押しは<b>左右とも正面扱い</b>。押しでまた鉱車が落ちたら、それもひとつずつ選べます。端の列は隣が1つだけ。',
  mid:'<div class="linkRow" data-lk><span class="bar"><i></i><i></i><i></i></span><span data-lt></span><span class="bar"><i></i><i></i><i></i></span></div>',
  draw(s,q){ const on=V2P.P03.link(s); q('[data-lk]').classList.toggle('on',on);
    q('[data-lt]').textContent=on?`次は${s.throws+1}投目 連結ランプ点灯`:`次は${s.throws+1}投目　最高 ${s.best}台`; },
  say(r,s){ if(!r.fell) return `${r.lane+1}列目に入った（あと${8-s.cols[r.lane].length+1}個で手前が落ちる）`;
    if(r.sp) return r.link?'鉱車を回収！ 連結ランプ点灯中':'鉱車を回収！'; return r.front?'正面に落ちた ＋10':'横穴に落ちた'; },
  ask:s=>{ const c=s.choice.c, nb=[c-1,c+1].filter(x=>x>=0&&x<=4).map(x=>x+1);
    return {title:`鉱車が落ちた（${c+1}列目）`,body:`${nb.join('・')}列目を1回ずつ押せます。${s.choice.link?'\n連結ランプ点灯中：押した列はどちらも正面扱い。':'\n押した列は、さっきの受け口と工事のまま判定します。'}\n${fillTxt(s,nb.map(x=>x-1))}${s.q.length?`\nこのあと鉱車があと${s.q.length}台 待っています。`:''}`,
      buttons:[{label:'今受け取る ＋10',value:'take',cls:'mint'},{label:`隣を押す（${nb.join('・')}列目）`,value:'use'}]}; },
  said:(v,r,s)=>v==='take'?'鉱車を1枚に交換 ＋10':(r.pay?`隣を押して ＋${r.pay}`:'隣を押したけれど、正面には落ちなかった'),
});

/* ===== P04 満開さくら橋 ===== */
pusher({id:'P04',name:'満開さくら橋',cls:'p04',spImg:'t07',spName:'花びら',sub:'3列に咲かせて満開',howSub:'花びらで満開',
  how:'<b>5投ごとに花びら</b>が出ます（最初から3列目の手前にも1枚）。花びらを正面に落とすと、その列の橋に<b>たい焼きが咲きます</b>。もう咲いている列ならメダル1枚（10）。<br><b>違う3列が咲いたら</b>、メダル3枚（30）を受け取るか、<b>全5列を1回ずつ押す</b>かを選べます。押すときは工事なしの受け口3列で判定し、さらに<b>満開祝い＋10</b>。橋の上の点滅は、まだ咲いていない列です。',
  mid:'<div class="bridge" data-br></div>',
  draw(s,q){ q('[data-br]').innerHTML=[0,1,2,3,4].map(c=>s.marks.includes(c)?`<div><div class="f"><img src="${IMG('t07')}"></div></div>`:`<div class="aim"></div>`).join(''); },
  say(r,s){ if(!r.fell) return `${r.lane+1}列目に入った（あと${8-s.cols[r.lane].length+1}個で手前が落ちる）`;
    if(r.sp) return `${r.lane+1}列目に花が咲いた（${s.marks.length}/3）`; if(r.dup) return 'もう咲いている列 ＋10'; return r.front?'正面に落ちた ＋10':'横穴に落ちた'; },
  ask:s=>({title:'3列に花が咲いた',body:`メダル3枚を受け取るか、全5列を1回ずつ押すかを選んでください。\n押すときは工事なしの受け口3列で判定し、満開祝い＋10。\n満杯の列：${[0,1,2,3,4].filter(c=>s.cols[c].length>=8).map(c=>c+1).join('・')||'なし'}（受け口は${(s.last||s.next).left+1}〜${(s.last||s.next).left+3}列目）`,
    buttons:[{label:'今受け取る ＋30',value:'take',cls:'mint'},{label:'全列を押す＋満開祝い',value:'use'}]}),
  said:(v,r)=>v==='take'?'花を摘んで ＋30':`満開！ 全列を押して ＋${r.pay}（祝い10込み）`,
});
})();
