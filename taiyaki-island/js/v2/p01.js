/* P01 真珠の入り江（統合仕様書2.3 第05章）
   楽しさ：1投10あんこ。受け口と工事の列を見て、どの列に落とすかを読む。真珠を正面に3つ落とすと、岸を押す大技か30の即時受け取りを選べる。
   盤は5列×8段、奥から詰まり、9個目で手前の1つが落ちる。受け口は連続3列で、左端が1→2→3→2と動く。 */
(function(){
const P=V2.P01, ID='P01';
let st,s,busy=false,sel=2,raf=0;
v2css('p01Css',`
.p01 .felt{display:flex;flex-direction:column;background:linear-gradient(180deg,#0f5a5a,#0a3d40 60%,#06282a)}
.p01 .hud{flex:none;display:flex;justify-content:space-between;align-items:center;padding:6px 8px 2px;font-weight:800;font-size:clamp(10px,3.1cqw,12px);color:#cff7f2}
.p01 .hud b{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(12px,3.8cqw,15px);color:var(--gold)}
.p01 .pr{display:inline-flex;gap:3px;vertical-align:-2px}.p01 .pr i{width:13px;height:13px;border-radius:50%;background:#ffffff22;box-shadow:inset 0 0 0 1px #ffffff55}.p01 .pr i.on{background:radial-gradient(circle at 35% 35%,#fff,#e8e0ff 50%,#b9a8e8);box-shadow:0 0 6px #fff}
.p01 .chutes{flex:none;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:2px 8px}
.p01 .chutes button{height:clamp(30px,8.5cqh,40px);border:none;border-radius:8px 8px 14px 14px;background:linear-gradient(180deg,#2a6a6a,#174444);box-shadow:inset 0 0 0 2px #3fa8a0;color:#cff7f2;font-family:"Dela Gothic One";font-size:12px}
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
.p01 .edge div{height:clamp(22px,6.5cqh,30px);border-radius:0 0 10px 10px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:clamp(9px,2.7cqw,11px);color:#9fd8d0;background:#041a1c;box-shadow:inset 0 -3px 0 #000}
.p01 .edge .rv{background:linear-gradient(180deg,#7fe0a6,#2fa86c);color:#0b3322;box-shadow:inset 0 -3px 0 #11573a}
.p01 .edge .kj{background:repeating-linear-gradient(135deg,#ffd23f 0 6px,#2a2a2a 6px 12px);color:#fff;text-shadow:0 1px 2px #000}
.p01 .next{flex:none;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:2px 8px 6px;font-weight:800;font-size:9px;color:#9fd8d0;text-align:center}
.p01 .next .on{color:#ffd23f}
.p01 .fall{position:absolute;z-index:5;width:16%;aspect-ratio:1;transform:translate(-50%,0);pointer-events:none}
.p01 .gain{position:absolute;z-index:6;transform:translate(-50%,-100%);font-family:"Dela Gothic One";font-size:16px;color:var(--gold);-webkit-text-stroke:2px #06282a;animation:pop .3s;pointer-events:none}
`);
const q=x=>st.querySelector(x);
function msg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function load(){ const o=TI.S.last.P01b; s=o&&o.cols?o:P.fresh(); }
function save(){ TI.S.last.P01b=s; TI.save(); }
function landing(){ const ph=((clock()/1000)%2)/2; return {lane:ph<.5?sel:(sel+1)%5,ph}; }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine p01">
    <div class="cInfo"><span>1投 <b>10</b> あんこ</span><span>正面に落ちたメダル1枚で <b>10</b></span><span class="sv">真珠3つで大技</span></div>
    ${cabinet('t-pier',`<div class="screen"><div class="felt">
      <div class="hud"><span>投入 <b data-in>0</b></span><span>回収 <b data-out>0</b></span><span>真珠 <span class="pr" data-pr><i></i><i></i><i></i></span></span></div>
      <div class="chutes" data-ch>${[1,2,3,4,5].map(i=>`<button data-l="${i-1}">${i}</button>`).join('')}</div>
      <div class="sweep"><i data-sw></i><span style="left:2px">前半：選んだ列</span><span style="right:2px">後半：右どなり</span></div>
      <div class="board" data-bd></div>
      <div class="edge" data-ed></div>
      <div class="next" data-nx></div>
    </div></div>`)}
    <div class="msg" data-msg>列を選んで 投入</div>
    <div class="controls"><button class="sideBtn" data-how>あそびかた<small>図鑑 真珠</small></button><button class="bigBtn" data-go><img src="${IMG('t28')}"><span>投入 10</span></button><button class="sideBtn" data-map>マップ<small>盤面は保存</small></button></div>
  </div>`);
  st.appendChild(m);
  q('[data-ch]').onclick=e=>{ const b=e.target.closest('[data-l]'); if(!b) return; Snd.click(); sel=+b.dataset.l; TI.S.last.P01sel=sel; chutes(); };
  q('[data-go]').onpointerdown=e=>{ e.preventDefault(); Snd.init(); throwIt(); };
  q('[data-map]').onclick=()=>{ if(!busy){ TI.closeTally(ID); renderIsland(); } };
  q('[data-how]').onclick=()=>howTo('真珠の入り江',`1投<b>10あんこ</b>。上の1〜5から列を選んで投入します。投入は2秒周期で、<b>前半なら選んだ列、後半なら右どなりの列</b>に入ります（白く光る列が今入る列）。<br>各列は奥から詰まっていて、<b>9個目が入ると一番手前が落ちます</b>。<br>落ちた先が<b>緑の受け口</b>（連続3列）ならメダル1枚＝10あんこ。ほかは横穴で何ももらえません。受け口は投ごとに 1→2→3→2 列目と動き、下の矢印が次の位置です。<br>受け口のうち1列は、その投だけ<b>工事中</b>で横穴扱い。<br><b>6投ごとに真珠</b>が出ます。真珠を正面に3つ落とすと、メダル3枚（30）を受け取るか、左岸（1・2列）か右岸（4・5列）を2回ずつ押すかを選べます。押した2列はその押しだけ正面扱いです。`);
  chutes(); board(); cancelAnimationFrame(raf); raf=requestAnimationFrame(tick);
}
function tick(){ if(!st.isConnected) return; const {lane,ph}=landing(); const sw=q('[data-sw]'); if(sw) sw.style.left=(ph<.5?ph*2:(2-ph*2))*100+'%';
  q('[data-ch]').querySelectorAll('button').forEach((b,i)=>b.classList.toggle('land',i===lane&&!busy)); raf=requestAnimationFrame(tick); }
function chutes(){ q('[data-ch]').querySelectorAll('button').forEach((b,i)=>b.classList.toggle('sel',i===sel)); }
function board(newLane=-1){
  const t=s.next, bd=q('[data-bd]');
  bd.innerHTML=s.cols.map((c,ci)=>{ const fr=ci>=t.left&&ci<=t.left+2, kj=ci===t.kouji;
    // 上が奥、下が手前。メダルは手前の縁に寄って並び、新しいメダルは奥（列のいちばん上）に入る
    const cells=[]; for(let r=0;r<8;r++){ const it=c[7-r]; cells.push(`<div class="c ${r===8-c.length&&ci===newLane?'new':''}">${it?`<div class="${it}"><img src="${IMG(it==='p'?'t02':'t00')}"></div>`:''}</div>`); }
    return `<div class="col ${kj?'kouji':fr?'front':''}">${cells.join('')}</div>`; }).join('');
  q('[data-ed]').innerHTML=s.cols.map((_,ci)=>{ const fr=ci>=t.left&&ci<=t.left+2, kj=ci===t.kouji; return `<div class="${kj?'kj':fr?'rv':''}">${kj?'工事':fr?'受け口':'横穴'}</div>`; }).join('');
  const nl=P.RECV[(s.phase+1)%4]-1; q('[data-nx]').innerHTML=[0,1,2,3,4].map(i=>`<span class="${i>=nl&&i<=nl+2?'on':''}">${i===nl?'次 ▶':i===nl+1?'受け口':i===nl+2?'◀':''}</span>`).join('');
  q('[data-in]').textContent=fmt(s.in); q('[data-out]').textContent=fmt(s.out);
  q('[data-pr]').innerHTML=[0,1,2].map(i=>`<i class="${i<s.pearls?'on':''}"></i>`).join('');
}
function fallFx(ci,item,front,payTxt){
  const bd=q('[data-bd]'), r=bd.getBoundingClientRect(), fr=q('.felt').getBoundingClientRect(), x=(8+ (r.width-16)*(ci+.5)/5)/fr.width*100+'%', y=(r.bottom-fr.top)+'px';
  const f=h(`<div class="fall"><div class="${item}" style="height:auto;width:100%"><img src="${IMG(item==='p'?'t02':'t00')}"></div></div>`); f.style.left=x; f.style.top=(r.bottom-fr.top-30)+'px'; q('.felt').appendChild(f);
  f.animate([{transform:'translate(-50%,0) scale(1)',opacity:1},{transform:`translate(-50%,${front?30:50}px) scale(${front?1.1:.5})`,opacity:front?1:0}],{duration:450,fill:'forwards'});
  setTimeout(()=>f.remove(),600);
  if(payTxt){ const g=h(`<div class="gain" style="left:${x};top:${y}">${payTxt}</div>`); q('.felt').appendChild(g); setTimeout(()=>g.remove(),1000); }
}
async function throwIt(){
  if(busy) return; if(s.choice) return choose();
  if(TI.S.hand<P.COST){ msg('あんこが足りないよ'); return; }
  busy=true; const {lane}=landing();
  pay(P.COST); Snd.tone(700,.06,'square',.04);
  const r=P.throwAt(s,lane);
  board(lane); await sleep(380);
  if(r.fell){ fallFx(lane,r.fell,r.front,r.front?(r.pearl?'真珠！':'＋10'):'');
    if(r.front&&r.pay){ gain(r.pay); Snd.coin(); } else if(r.pearl){ Snd.reach(); if(!TI.S.zukan?.P01){ TI.S.zukan=TI.S.zukan||{}; TI.S.zukan.P01={真珠:1}; banner('図鑑に真珠を登録','gold small'); } } else Snd.draw(); }
  TI.tally(ID,P.COST,r.pay);
  msg(r.fell?(r.front?(r.pearl?`真珠を回収！ あと${Math.max(0,3-s.pearls)}つ`:'正面に落ちた ＋10'):'横穴に落ちた'):`${lane+1}列目に入った（あと${8-s.cols[lane].length+1}個で手前が落ちる）`,!!r.front);
  save(); await sleep(350); board(); busy=false;
  if(s.choice) choose();
}
async function choose(){
  busy=true;
  const v=await ask({title:'真珠が3つ そろった',face:'t02',body:'メダル3枚を受け取るか、片岸を2回ずつ押すかを選んでください。\n押した2列は、この押しだけ正面扱いです。奥の真珠を送れますが、横穴へ落ちることもあります',
    buttons:[{label:'今受け取る ＋30',value:'take',cls:'mint'},{label:'左岸を押す（1・2列）',value:'left'},{label:'右岸を押す（4・5列）',value:'right'}]});
  const r=P.choose(s,v);
  if(v==='take'){ gain(30); Snd.win(); msg('メダル3枚 ＋30',true); }
  else { for(const f of r.falls){ fallFx(f.c,f.fell,true,f.fell==='p'?'真珠！':'＋10'); await sleep(250); }
    if(r.pay) { gain(r.pay); celebrate(r.pay,10,q('[data-bd]')); } else Snd.draw();
    msg(r.falls.length?`岸を押して ${r.falls.length}個落ちた ＋${r.pay}`:'押したけれど、まだ落ちなかった',true); }
  TI.tally(ID,0,r.pay); save(); board(); busy=false;
  if(s.choice) choose();
}
TI.add({id:ID,no:'P01',area:'P',name:'真珠の入り江',img:'t28',sec:2,kind:'skill',prices:[10],maxPay:'変動',
  mount(x){ st=x; busy=false; load(); sel=TI.S.last.P01sel??2; render(); if(s.choice) choose(); },
  unmount(){ cancelAnimationFrame(raf); TI.closeTally(ID); busy=false; },
  busy:()=>busy,
});
})();
