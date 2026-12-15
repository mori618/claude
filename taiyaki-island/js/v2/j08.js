/* J08 雲海たい焼きレース（統合仕様書2.3 第08章）
   1回100あんこ（10枚）固定。うち1枚を共通ジャックポットに積み立てる。抽選値0〜9でジャックポット。
   3位20枚20%、2位50枚6%、1位100枚1%。3位のときだけ「最後の直線で追い抜く」（1/4で50枚、3/4で10枚）を選べる。
   選手選びは演出だけで、結果はスタート前に決まっている。 */
(function(){
const J=V2.J, ID='J08', COST=J.COST*10;
const RUN=[['t02','あんこ号'],['t29','ずんだ丸'],['t33','さくら姫'],['t30','くろべえ'],['t09','まめ太']];
const KNAME={none:'入賞ならず',p3:'3位',p2:'2位',p1:'優勝',jp:'ジャックポット'};
let st,busy=false,pick=0,raf=0,fast=false;
v2css('j08Css',`
.j08 .paper{display:flex;flex-direction:column;background:linear-gradient(180deg,#5ab0f0 0%,#9ad4ff 45%,#e8f6ff 100%)}
.j08 .jp{margin:8px 8px 0;padding:6px 8px;border-radius:12px;text-align:center;background:linear-gradient(180deg,#5a2a05,#1e0f05);box-shadow:inset 0 0 0 2px #e0a020,0 0 18px #ffb02a55}
.j08 .jp small{display:block;font-weight:800;font-size:10px;color:#ffe9b0}
.j08 .jp b{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(24px,9cqw,38px);color:var(--gold);text-shadow:0 0 14px #ff9e1b}
.j08 .jp span{font-weight:800;font-size:10px;color:#e8c9b0}
.j08 .course{position:relative;flex:1;min-height:0;margin:6px 6px 4px;border-radius:10px;overflow:hidden;display:grid;grid-template-rows:repeat(5,1fr);
  background:radial-gradient(ellipse 18% 30% at 15% 20%,#fff 0 55%,#0000 60%) 0 0/50% 100%,radial-gradient(ellipse 20% 26% at 70% 80%,#ffffffcc 0 55%,#0000 60%) 0 0/40% 100%}
.j08 .lane{position:relative;border-bottom:2px dashed #ffffff99}
.j08 .lane.me{background:#ffd23f33}
.j08 .goal{position:absolute;top:0;bottom:0;right:9%;width:6px;background:repeating-linear-gradient(180deg,#0b0b10 0 6px,#fff 6px 12px);z-index:1}
.j08 .rb{position:absolute;right:-8%;top:50%;width:40%;aspect-ratio:1;transform:translateY(-50%);border-radius:50%;opacity:0;transition:opacity .6s;z-index:0;
  background:radial-gradient(circle,#0000 0 52%,#ff5a5a 52% 57%,#ffb02a 57% 62%,#ffe94a 62% 67%,#5ae07a 67% 72%,#4aa8ff 72% 77%,#9a6aff 77% 82%,#0000 82%)}
.j08 .rb.on{opacity:1}
.j08 .rn{position:absolute;top:50%;left:16%;height:88%;aspect-ratio:1.3;transform:translate(-50%,-50%);z-index:2;display:flex;align-items:center;justify-content:center}
.j08 .rn img{height:100%;transform:scaleX(-1);filter:drop-shadow(0 2px 1px #0004)}
.j08 .rn i{position:absolute;left:-13px;top:50%;transform:translateY(-50%);min-width:17px;height:17px;border-radius:50%;background:#fff;color:#0b2552;font-style:normal;font-family:"Dela Gothic One";font-size:10px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 1.5px #0b2552}
.j08 .rn.me i{box-shadow:0 0 0 1.5px #0b2552,0 0 0 3px #fff,0 0 0 4.5px #c8102e}
.j08 .rn.gold img{filter:sepia(1) saturate(4) hue-rotate(-12deg) brightness(1.15) drop-shadow(0 0 8px #ffd23f)}
.j08 .rn b{position:absolute;left:50%;top:-6px;transform:translateX(-50%);z-index:3;padding:1px 5px;border-radius:8px;background:#0b2552;box-shadow:0 0 0 1.5px #fff;font-family:"Dela Gothic One";font-weight:400;font-size:10px;line-height:1.2;color:#ffe9b0;white-space:nowrap}
.j08 .rn b.w{background:linear-gradient(180deg,#ffd23f,#e0a020);color:#5a1e00}
.j08 .pk{display:grid;grid-template-columns:repeat(5,1fr);gap:3px;margin:0 6px 8px}
.j08 .pk button{height:42px;border:none;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.05;font-weight:800;font-size:9px;color:#0b2552;background:#fff8;box-shadow:inset 0 0 0 2px #0b255233;padding:0}
.j08 .pk img{height:22px}
.j08 .pk button.on{background:linear-gradient(180deg,#fff1b8,#ffc23a);box-shadow:0 0 0 2px #c8102e}
.j08 .board{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);z-index:6;padding:6px 14px;border-radius:10px;background:#0b0b10dd;box-shadow:0 0 0 3px #e0a020;font-family:"Dela Gothic One";font-size:clamp(18px,6cqw,26px);color:#ffe9b0;white-space:nowrap;animation:pop .3s}
.j08 .board.jp{color:var(--gold);text-shadow:0 0 12px #ff9e1b}
`);
const q=x=>st.querySelector(x);
function msg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine j08">
    <div class="cInfo"><span>1回 <b>100</b> あんこ固定</span><span>うち10をジャックポットへ</span><span class="gd">当選 1/1,000</span></div>
    ${cabinet('t-jp',`<div class="screen"><div class="paper">
      <div class="jp"><small>共通ジャックポット（中央広場の3台で共通）</small><b data-jp>0</b><span data-jn></span></div>
      <div class="course" data-cr><div class="goal"></div><div class="rb" data-rb></div>
        ${RUN.map(([k],i)=>`<div class="lane" data-l="${i}"><div class="rn" data-r="${i}"><img src="${IMG(k)}"><i>${i+1}</i></div></div>`).join('')}</div>
      <div class="pk">${RUN.map(([k,n],i)=>`<button data-p="${i}"><img src="${IMG(k)}">${i+1} ${n}</button>`).join('')}</div>
    </div></div>`)}
    <div class="msg" data-msg>応援するたい焼きを選んで スタート（選手選びは演出だけ）</div>
    <div class="controls"><button class="sideBtn" data-how>あそびかた<small>獲得率 27.1%</small></button><button class="bigBtn" data-go><img src="${IMG('t28')}"><span>スタート 100</span></button><button class="sideBtn" data-map>マップ<small>ほかの台へ</small></button></div>
  </div>`);
  st.appendChild(m);
  q('.pk').onclick=e=>{ const b=e.target.closest('[data-p]'); if(!b||busy) return; Snd.click(); pick=+b.dataset.p; drawPick(); };
  q('[data-go]').onclick=()=>{ Snd.init(); if(!busy) go(); else fast=true; };
  q('[data-map]').onclick=()=>{ if(!busy) renderIsland(); };
  q('[data-how]').onclick=()=>howTo('雲海たい焼きレース',`1回<b>100あんこ</b>固定。うち10あんこが共通ジャックポットに積み立てられます。<br>スタート前に結果は決まっていて、選手選びは演出だけです。自分の選手のゼッケンは二重の線です。<table class="payTbl"><tr><td>3位</td><td>20%　200</td></tr><tr><td>2位</td><td>6%　500</td></tr><tr><td>優勝</td><td>1%　1,000</td></tr><tr><td>虹の門（ジャックポット）</td><td>0.1%　表示額＋10</td></tr><tr><td>入賞ならず</td><td>72.9%　0</td></tr></table>3位で最後の直線に入ったときだけ、200を受け取るか、<b>追い抜きに挑む</b>（1/4で500、3/4で100）かを選べます。<br>レース中に<b>スタート</b>ボタンを押すと早送りします。`);
  drawPick(); drawJP(); place(()=>0);
}
function drawPick(){ q('.pk').querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('on',+b.dataset.p===pick));
  st.querySelectorAll('.rn').forEach((r,i)=>r.classList.toggle('me',i===pick)); st.querySelectorAll('.lane').forEach((l,i)=>l.classList.toggle('me',i===pick)); }
function drawJP(){ q('[data-jp]').textContent=fmt(TI.S.jp*10); q('[data-jn]').textContent=`この回で当たれば ${fmt((TI.S.jp+1)*10)}`; drawWallet(); }
const X=x=>16+Math.max(0,Math.min(1.08,x))*70;
function place(fx){ st.querySelectorAll('.rn').forEach((r,i)=>r.style.left=X(fx(i))+'%'); }
// 着順 order（選手の番号の並び）から各選手のゴール秒を決める
function times(order,base){ const T=[]; let t=base; order.forEach(i=>{ T[i]=t; t+=.25+Math.random()*.25; }); return T; }
function run(fx,from,to){ return new Promise(ok=>{ let last=performance.now(), t=from;
  const f=n=>{ if(!st.isConnected) return ok(t); t+=Math.max(0,Math.min(.05,(n-last)/1000))*(fast?6:1); last=Math.max(last,n); place(i=>fx(i,t)); if(t<to) raf=requestAnimationFrame(f); else ok(t); };
  raf=requestAnimationFrame(f); }); }
async function go(){
  if(!TI.begin(ID,COST)){ msg('あんこが足りないよ'); return; }
  busy=true; fast=false; q('[data-go] span').textContent='早送り';
  st.querySelectorAll('.rn').forEach(r=>{ r.classList.remove('gold'); r.querySelector('b')?.remove(); }); q('[data-rb]').classList.remove('on');
  const d=ri(10000), r=J.play(ID,TI.S.jp,d), pay=r.m*10;
  TI.S.jp=r.jpAfter; TI.S.pend.res={pay,d,k:r.k,jpAfter:r.jpAfter}; TI.save();
  if(r.k!=='jp') drawJP(); else q('[data-jp]').textContent=fmt(pay);
  const myRank=r.k==='jp'||r.k==='p1'?0:r.k==='p2'?1:r.k==='p3'?2:3+ri(2);
  const others=[0,1,2,3,4].filter(i=>i!==pick).sort(()=>Math.random()-.5);
  const order=others.slice(); order.splice(myRank,0,pick);
  let T=times(order,7.6);
  const ph=RUN.map(()=>Math.random()*6);
  const wob=(i,p)=>p+.07*Math.sin(Math.PI*p)*Math.sin(5*p+ph[i]);
  let fx=(i,t)=>wob(i,t/T[i]);
  msg(`${pick+1}番 ${RUN[pick][1]}を応援。スタート！`); Snd.reach(); await sleep(fast?50:400);
  let t=0, fin=pay, chal=false;
  if(r.k==='p3'){
    // 最後の直線（先頭が8割）で止めて聞く
    const tp=Math.min(...T)*.8; t=await run(fx,0,tp); if(!st.isConnected) return;
    TI.finish(ID,COST,pay,{});
    const v=await Promise.race([ask({title:'最後の直線、3番手',face:RUN[pick][0],body:`このまま3位で ${fmt(200)} を受け取るか、追い抜きに挑むかを選べます。\n追い抜き：1/4で ${fmt(500)}、3/4で ${fmt(100)}\n8秒たつと受け取ります`,buttons:[{label:`受け取る ${fmt(200)}`,value:0,cls:'mint'},{label:'追い抜きに挑む',value:1}]}),sleep(8000).then(()=>{ $('#ask').classList.remove('show'); return 0; })]);
    if(!st.isConnected) return;
    const x0=RUN.map((_,i)=>wob(i,t/T[i]));
    if(v===1){ chal=true; const win=Math.random()<.25; fin=J.J08ex(win)*10;
      if(win){ const o2=order.slice(); [o2[1],o2[2]]=[o2[2],o2[1]]; const T2=times(o2,Math.min(...T)+.1); T=T2; msg('追い抜きに挑む！',true); Snd.drum(6); }
      else msg('追い抜きに挑む！',true); }
    const t0=t, Tn=T;
    fx=(i,tt)=>x0[i]+(1-x0[i])*Math.min(1.08,(tt-t0)/Math.max(.3,Tn[i]-t0));
    t=await run(fx,t0,Math.max(...Tn)+.3);
  } else { t=await run(fx,0,Math.max(...T)+.3); }
  if(!st.isConnected) return;
  // 着順の札
  const fo=RUN.map((_,i)=>i).sort((a,b)=>T[a]-T[b]);
  fo.slice(0,3).forEach((i,k)=>q(`[data-r="${i}"]`).insertAdjacentHTML('beforeend',`<b${k===0?' class="w"':''}>${k+1}着</b>`));
  if(r.k==='jp'){ q('[data-rb]').classList.add('on'); await sleep(500); q(`[data-r="${pick}"]`).classList.add('gold'); }
  const title=r.k==='p3'&&chal?(fin>=500?'追い抜いて2位':'抜けずに3位'):KNAME[r.k];
  q('.course').insertAdjacentHTML('beforeend',`<div class="board ${r.k==='jp'?'jp':''}">${r.k==='none'?'入賞ならず　0':title+'　'+fmt(fin)}</div>`);
  if(r.k==='jp'){ Snd.big(); flash('#ffd23f'); shake(true); party(4000); rain(60,{img:'t03'}); banner('黄金のたい焼き！','gold'); }
  else if(r.k==='none') Snd.lose(); else if(fin<=200) Snd.coin(); else celebrate(fin,COST,q('.course'));
  await sleep(1400); q('.board')?.remove();
  if(r.k==='p3'){ if(chal) TI.adjust(ID,fin-pay); }
  else TI.finish(ID,COST,pay,{});
  busy=false; q('[data-go] span').textContent='スタート 100'; drawJP();
  msg(fin>0?`${title} ${fmt(fin)}`:`${pick+1}番は${myRank+1}着。次のレースへ`,fin>COST);
  if(r.k==='jp'||r.k==='p1'||r.k==='p2') TI.result(st,{bet:COST,pay:fin,face:'t08',title:r.k==='jp'?'ジャックポット':undefined,tip:'ジャックポットは平均1,000回に1回。表示が大きいほど1回あたりの期待値が上がります。',again:()=>{}});
}
TI.add({id:ID,no:'J08',area:'J',name:'雲海たい焼きレース',img:'t33',sec:38,kind:'luck',prices:[COST],maxPay:'JP',
  mount(s){ st=s; busy=false; render(); },
  unmount(){ cancelAnimationFrame(raf); busy=false; },
  busy:()=>busy,
});
})();
