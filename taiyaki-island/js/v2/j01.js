/* J01 天空の大観覧車（統合仕様書2.3 第08章）
   1回100あんこ（10枚）固定。うち1枚を共通ジャックポットに積み立てる。抽選値0〜9でジャックポット。
   街10枚60%、雲海40枚5%。雲海だけ「雲の上へ進む」（半々で20枚か60枚）を選べる。ゴンドラの色は演出だけで、結果は乗る前に決まっている。 */
(function(){
const J=V2.J, ID='J01', COST=J.COST*10;
const COL=[['赤','#e8344a'],['青','#3a7ae8'],['緑','#2fb07a'],['黄','#f0b020']];
const RIDERS=['t02','t29','t33','t09','t30','t37','t07','t24'];
const KNAME={none:'くもり',machi:'街の夜景',unkai:'雲海',jp:'星空のジャックポット'};
let st,busy=false,pick=0,ang=0,raf=0,fast=false;
v2css('j01Css',`
.j01 .paper{display:flex;flex-direction:column;background:#1a2a5a}
.j01 .jp{margin:8px 8px 0;padding:6px 8px;border-radius:12px;text-align:center;background:linear-gradient(180deg,#5a2a05,#1e0f05);box-shadow:inset 0 0 0 2px #e0a020,0 0 18px #ffb02a55;position:relative;z-index:3}
.j01 .jp small{display:block;font-weight:800;font-size:10px;color:#ffe9b0}
.j01 .jp b{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(24px,9cqw,38px);color:var(--gold);text-shadow:0 0 14px #ff9e1b}
.j01 .jp span{font-weight:800;font-size:10px;color:#e8c9b0}
.j01 .view{position:relative;flex:1;min-height:0;overflow:hidden}
.j01 .sky{position:absolute;inset:0;opacity:0;transition:opacity .8s}
.j01 .sky.on{opacity:1}
.j01 .sky.dusk{opacity:1;background:linear-gradient(180deg,#2a3a7a 0%,#7a5aa8 50%,#f0a07a 100%)}
.j01 .sky.machi{background:linear-gradient(180deg,#0b1030,#2a2a6a 60%,#3a2a5a);}
.j01 .sky.machi::after{content:"";position:absolute;left:0;right:0;bottom:0;height:34%;background:
  radial-gradient(circle,#ffd86a 0 1.5px,#0000 2px) 0 0/9px 11px,
  linear-gradient(90deg,#14183a 0 12%,#0000 12% 15%,#1a1e44 15% 30%,#0000 30% 33%,#14183a 33% 52%,#0000 52% 55%,#1a1e44 55% 74%,#0000 74% 77%,#14183a 77%);opacity:.95}
.j01 .sky.gold::after{background:radial-gradient(circle,#fff6c8 0 2px,#0000 2.5px) 0 0/9px 11px,linear-gradient(90deg,#c98a12 0 12%,#0000 12% 15%,#e0a020 15% 30%,#0000 30% 33%,#c98a12 33% 52%,#0000 52% 55%,#e0a020 55% 74%,#0000 74% 77%,#c98a12 77%);box-shadow:0 0 30px #ffd23f}
.j01 .sky.unkai{background:radial-gradient(ellipse 30% 12% at 20% 70%,#fff 0 60%,#0000 62%),radial-gradient(ellipse 34% 14% at 70% 78%,#fff 0 60%,#0000 62%),radial-gradient(ellipse 40% 12% at 45% 90%,#f4f8ff 0 60%,#0000 62%),linear-gradient(180deg,#5ab0f0,#bfe6ff 60%,#fff)}
.j01 .sky.hoshi{background:radial-gradient(circle,#fff 0 1px,#0000 1.5px) 0 0/23px 19px,radial-gradient(circle,#ffe9a0 0 1.2px,#0000 1.8px) 7px 9px/31px 27px,linear-gradient(180deg,#05061a,#1a1050 70%,#3a1a6a)}
.j01 .sky.fog{background:linear-gradient(180deg,#8a90a0,#b0b4c0)}
.j01 .wheel{position:absolute;left:50%;top:52%;width:min(84cqw,calc(100cqh - 150px));aspect-ratio:1;transform:translate(-50%,-50%)}
.j01 .wheel svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.j01 .wheel svg circle{fill:none;stroke:#e8e0f0;stroke-width:1.6}
.j01 .wheel svg line{stroke:#e8e0f0aa;stroke-width:.8}
.j01 .wheel .hub{position:absolute;left:50%;top:50%;width:14%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,#fff6c8,#e0a020);box-shadow:0 0 12px #ffd23f}
.j01 .wheel .leg{position:absolute;left:50%;top:50%;width:4%;height:58%;background:#c9c0d8;transform-origin:50% 0}
.j01 .gon{position:absolute;width:19%;aspect-ratio:1.05;transform:translate(-50%,-30%);border-radius:30% 30% 40% 40%;box-shadow:inset 0 0 0 2px #0004;display:flex;align-items:center;justify-content:center;z-index:2}
.j01 .gon::before{content:"";position:absolute;left:46%;top:-26%;width:8%;height:30%;background:#e8e0f0}
.j01 .gon img{width:78%;transition:transform .4s}
.j01 .gon.me{box-shadow:0 0 0 2px #fff,0 0 0 4px #0b0b10,0 0 14px #fff}
.j01 .gon.open{box-shadow:0 0 0 2px #ffd23f,0 0 18px #ffd23f}
.j01 .board{position:absolute;left:50%;top:22%;transform:translate(-50%,-50%);z-index:6;padding:6px 14px;border-radius:10px;background:#0b0b10dd;box-shadow:0 0 0 3px #e0a020;font-family:"Dela Gothic One";font-size:clamp(18px,6cqw,26px);color:#ffe9b0;white-space:nowrap;animation:pop .3s}
.j01 .board.jp{color:var(--gold);text-shadow:0 0 12px #ff9e1b}
.j01 .cols{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:0 8px 8px;position:relative;z-index:3}
.j01 .cols button{height:38px;border:none;border-radius:10px;font-weight:800;font-size:12px;color:#fff;box-shadow:inset 0 -3px 0 #0004;opacity:.6}
.j01 .cols button.on{opacity:1;box-shadow:0 0 0 2px #fff,inset 0 -3px 0 #0004}
`);
const q=x=>st.querySelector(x);
function msg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine j01">
    <div class="cInfo"><span>1回 <b>100</b> あんこ固定</span><span>うち10をジャックポットへ</span><span class="gd">当選 1/1,000</span></div>
    ${cabinet('t-jp',`<div class="screen"><div class="paper">
      <div class="jp"><small>共通ジャックポット（中央広場の3台で共通）</small><b data-jp>0</b><span data-jn></span></div>
      <div class="view" data-v>
        <div class="sky dusk"></div><div class="sky machi" data-sk="machi"></div><div class="sky unkai" data-sk="unkai"></div><div class="sky hoshi" data-sk="hoshi"></div><div class="sky fog" data-sk="fog"></div>
        <div class="wheel" data-w><div class="leg" style="transform:rotate(28deg)"></div><div class="leg" style="transform:rotate(-28deg)"></div>
          <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40"/><circle cx="50" cy="50" r="36" style="stroke-width:.6"/><g data-sp>${Array.from({length:8},(_,i)=>{ const a=i*Math.PI/4; return `<line x1="50" y1="50" x2="${50+40*Math.cos(a)}" y2="${50+40*Math.sin(a)}"/>`; }).join('')}</g></svg>
          <div class="hub"></div>
          ${Array.from({length:8},(_,i)=>`<div class="gon" data-g="${i}" style="background:${COL[i%4][1]}"><img src="${IMG(RIDERS[i])}"></div>`).join('')}
        </div></div>
      <div class="cols">${COL.map(([n,c],i)=>`<button data-c="${i}" style="background:${c}">${n}に乗る</button>`).join('')}</div>
    </div></div>`)}
    <div class="msg" data-msg>ゴンドラの色を選んで 乗る（色は演出だけ）</div>
    <div class="controls"><button class="sideBtn" data-how>あそびかた<small>獲得率 65.1%</small></button><button class="bigBtn" data-go><img src="${IMG('t28')}"><span>乗る 100</span></button><button class="sideBtn" data-map>マップ<small>ほかの台へ</small></button></div>
  </div>`);
  st.appendChild(m);
  q('.cols').onclick=e=>{ const b=e.target.closest('[data-c]'); if(!b||busy) return; Snd.click(); pick=+b.dataset.c; drawPick(); };
  q('[data-go]').onclick=()=>{ Snd.init(); if(!busy) go(); else fast=true; };
  q('[data-map]').onclick=()=>{ if(!busy) renderIsland(); };
  q('[data-how]').onclick=()=>howTo('天空の大観覧車',`1回<b>100あんこ</b>固定。うち10あんこが共通ジャックポットに積み立てられます。<br>乗る前に結果は決まっていて、ゴンドラの色は演出だけです。いちばん上で扉が開き、見える景色で結果がわかります。<table class="payTbl"><tr><td>街の夜景</td><td>60%　100</td></tr><tr><td>雲海</td><td>5%　400</td></tr><tr><td>星空（ジャックポット）</td><td>0.1%　表示額＋10</td></tr><tr><td>くもり</td><td>34.9%　0</td></tr></table>雲海のときだけ、400を受け取るか、<b>雲の上へ進む</b>（半々で200か600）かを選べます。<br>回っている間に<b>乗る</b>ボタンを押すと早送りします。`);
  drawPick(); drawJP(); ang=0; placeG(0);
}
function drawPick(){ q('.cols').querySelectorAll('[data-c]').forEach(b=>b.classList.toggle('on',+b.dataset.c===pick)); st.querySelectorAll('.gon').forEach((g,i)=>g.classList.toggle('me',i===pick)); }
function drawJP(){ q('[data-jp]').textContent=fmt(TI.S.jp*10); q('[data-jn]').textContent=`この回で当たれば ${fmt((TI.S.jp+1)*10)}`; drawWallet(); }
// ゴンドラ i の角度（下が90度）。a は回転量
function placeG(a){
  st.querySelectorAll('.gon').forEach((g,i)=>{ const t=(90+i*45+a)*Math.PI/180; g.style.left=(50+40*Math.cos(t))+'%'; g.style.top=(50+40*Math.sin(t))+'%'; });
  q('[data-sp]').setAttribute('transform',`rotate(${a} 50 50)`);
}
function spin(from,to,ms){ return new Promise(ok=>{ const t0=performance.now();
  const f=n=>{ if(!st.isConnected) return ok(); const k=Math.max(0,Math.min(1,(n-t0)/(fast?Math.min(ms,250):ms))), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2; ang=from+(to-from)*e; placeG(ang); if(k<1) raf=requestAnimationFrame(f); else ok(); };
  raf=requestAnimationFrame(f); }); }
function sky(k){ st.querySelectorAll('[data-sk]').forEach(s=>s.classList.toggle('on',s.dataset.sk===k)); }
async function go(){
  if(!TI.begin(ID,COST)){ msg('あんこが足りないよ'); return; }
  busy=true; fast=false; q('[data-go] span').textContent='早送り';
  const d=ri(10000), r=J.play(ID,TI.S.jp,d), pay=r.m*10;
  TI.S.jp=r.jpAfter; TI.S.pend.res={pay,d,k:r.k,jpAfter:r.jpAfter}; TI.save();
  if(r.k!=='jp') drawJP(); else q('[data-jp]').textContent=fmt(pay);
  sky(null); q('[data-sk="machi"]').classList.remove('gold'); st.querySelectorAll('.gon').forEach(g=>{ g.classList.remove('open'); g.querySelector('img').style.transform=''; });
  // 自分のゴンドラを真下へ、そこから頂上まで半周
  const start=-pick*45, base=Math.round((ang-start)/360)*360+start;
  ang=base; placeG(ang); msg(`${COL[pick%4][0]}のゴンドラに乗った`); Snd.reach(); await sleep(fast?50:500);
  msg('ゆっくり上っていく…'); Snd.drum&&Snd.drum(3);
  await spin(ang,ang+180,6000); if(!st.isConnected) return;
  const me=q(`[data-g="${pick}"]`); me.classList.add('open');
  // 頂点で全員が中央を向く
  st.querySelectorAll('.gon').forEach(g=>{ const x=parseFloat(g.style.left); g.querySelector('img').style.transform=x>52?'scaleX(-1)':''; });
  sky(r.k==='none'?'fog':r.k==='unkai'?'unkai':r.k==='jp'?'hoshi':'machi');
  if(r.k==='jp'){ q('[data-sk="machi"]').classList.add('on','gold'); }
  await sleep(fast?200:700); if(!st.isConnected) return;
  q('.view').insertAdjacentHTML('beforeend',`<div class="board ${r.k==='jp'?'jp':''}">${r.k==='none'?'くもり　0':KNAME[r.k]+'　'+fmt(pay)}</div>`);
  if(r.k==='jp'){ Snd.big(); flash('#ffd23f'); shake(true); party(4000); rain(60,{img:'t03'}); banner('ジャックポット！','gold'); }
  else if(r.k==='none') Snd.lose(); else if(r.k==='machi') Snd.coin(); else celebrate(pay,COST,q('.view'));
  await sleep(1300); q('.board')?.remove();
  TI.finish(ID,COST,pay,{});
  let fin=pay;
  if(r.k==='unkai'&&st.isConnected){
    const v=await Promise.race([ask({title:'雲海の上に出た',face:'t29',body:`このまま ${fmt(400)} を受け取るか、雲の上へ進むかを選べます。\n雲の上へ：半々で ${fmt(600)} か ${fmt(200)}（どちらも元手以上）\n8秒たつと受け取ります`,buttons:[{label:`受け取る ${fmt(400)}`,value:0,cls:'mint'},{label:'雲の上へ進む',value:1}]}),sleep(8000).then(()=>{ $('#ask').classList.remove('show'); return 0; })]);
    if(v===1){ msg('雲の上へ…'); sky('hoshi'); await sleep(900);
      const win=Math.random()<.5; fin=J.J01ex(win)*10; TI.adjust(ID,fin-pay);
      if(win){ celebrate(fin,COST,q('.view')); msg(`雲の上の景色 ${fmt(fin)}`,true); } else { Snd.coin(); sky('unkai'); msg(`雲の切れ間 ${fmt(fin)}`); }
      await sleep(900); }
  }
  // 下りる
  me.classList.remove('open'); st.querySelectorAll('.gon img').forEach(i=>i.style.transform='');
  await spin(ang,ang+180,fast?300:2200); if(!st.isConnected) return;
  sky(null);
  busy=false; q('[data-go] span').textContent='乗る 100'; drawJP();
  msg(fin>0?`${KNAME[r.k]} ${fmt(fin)}`:'くもりで何も見えなかった。次のゴンドラへ',fin>COST);
  if(r.k==='jp'||r.k==='unkai') TI.result(st,{bet:COST,pay:fin,face:fin>COST?'t08':'t15',title:r.k==='jp'?'ジャックポット':undefined,tip:'ジャックポットは平均1,000回に1回。表示が大きいほど1回あたりの期待値が上がります。',again:()=>{}});
}
TI.add({id:ID,no:'J01',area:'J',name:'天空の大観覧車',img:'t29',sec:25,kind:'luck',prices:[COST],maxPay:'JP',
  mount(s){ st=s; busy=false; render(); },
  unmount(){ cancelAnimationFrame(raf); busy=false; },
  busy:()=>busy,
});
})();
