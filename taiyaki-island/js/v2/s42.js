/* 2027-01-01 森さん「潮干狩りはなしに」で外した台。index.html で読みこまないので、店内にも一覧にも出ない。戻すときは script の行と js/logic/floor.js の PODS に足す */
/* S42 砂浜の潮干狩り（2026-12-23 作り直し、12-28 森さん「大きい数字ほど釣れにくい あんこをいっぱい入れるほど、つれやすくなる」を小型台すべてに）
   20区画のうち5か所に貝が隠れている。はじめに泡が上がり、大きい貝ほど泡が大きいが、早く消える。泡が消えたら3回掘る。
   見つけた貝の数を合計してもらえる（10・20・40・130・280、大きい3つを当てると450）。入れた額で貝の数は変わらない。
   入れたあんこ（100〜400）で泡が見える時間が長くなる（いちばん小さい貝で0.4・0.8・1.5・3秒、280の貝はその3割）。
   でたらめに掘ると、100で入れた分の約7割。 */
(function(){
const SHOW=[.4,.8,1.5,3], VAL=[10,20,40,130,280], FADE=[1,.8,.6,.45,.3], NC=20, BUB=v=>({10:.6,20:.9,40:1.2,130:1.5,280:1.9})[v]; // 大きい貝ほど泡が大きく、早く消える // 5段階すべて違う大きさ。40と70が同じ大きさで、3つ目は運だった
v2css('s42Css',`
.s42 .paper{background:linear-gradient(180deg,#7ec8e8 0%,#a8dcf0 14%,#f6e2b0 15%,#ecd096 100%)!important}
.s42 .stage{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px 8px 12px}
.s42 .sea{position:absolute;left:0;right:0;top:-2px;height:9%;background:repeating-radial-gradient(circle at 12px -2px,transparent 0 9px,#ffffff88 9px 11px,transparent 11px 22px);background-size:24px 100%;animation:wave 3s linear infinite;pointer-events:none}
.s42 .grid{position:relative;width:min(94cqw,calc((100cqh - 60px)*1.25));aspect-ratio:1.25;display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(4,1fr);gap:5px}
.s42 .cell{position:relative;border:none;padding:0;border-radius:46% 46% 40% 40%/50% 50% 40% 40%;background:radial-gradient(ellipse at 50% 35%,#f8e6bc,#e2c07a 70%,#c89a4a);box-shadow:inset 0 -5px 0 #b8853a,0 3px 0 #a87a32}
.s42 .cell::before{content:"";position:absolute;left:20%;top:30%;width:4px;height:4px;border-radius:50%;background:#c89a4a;box-shadow:14px 6px 0 #c89a4a,26px -2px 0 #d9ae62}
.s42 .cell.dug{background:radial-gradient(ellipse at 50% 55%,#8a6a3a,#c89a4a 60%,#e2c07a);box-shadow:inset 0 5px 8px #5a3a12}
.s42 .cell.dug::before{display:none}
.s42 .bub{position:absolute;left:50%;top:50%;width:46%;aspect-ratio:1;transform:translate(-50%,-50%);pointer-events:none}
.s42 .bub i{position:absolute;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#bfe8ff 60%,#7ec8e8);box-shadow:0 0 0 1.5px #3a8ad8aa;animation:s42b .5s ease-out infinite}
.s42 .bub i:nth-child(1){left:10%;bottom:10%;width:34%;height:34%}.s42 .bub i:nth-child(2){left:50%;bottom:30%;width:26%;height:26%;animation-delay:.15s}.s42 .bub i:nth-child(3){left:30%;bottom:55%;width:20%;height:20%;animation-delay:.3s}
@keyframes s42b{from{transform:translateY(20%) scale(.6);opacity:.4}to{transform:translateY(-30%) scale(1.1);opacity:1}}
.s42 .shell{position:absolute;left:50%;top:50%;width:78%;aspect-ratio:1.2;transform:translate(-50%,-50%) scale(.3);opacity:0;transition:all .35s cubic-bezier(.3,1.6,.5,1);pointer-events:none}
.s42 .shell::before{content:"";position:absolute;inset:0;border-radius:50% 50% 30% 30%;background:repeating-conic-gradient(from 180deg at 50% 100%,#ffb8c8 0 12deg,#ff86a8 12deg 24deg);box-shadow:0 0 0 2px #a8456f}
.s42 .shell img{position:absolute;left:18%;top:-10%;width:64%;filter:drop-shadow(0 2px 1px #0005)}
.s42 .cell.found .shell{opacity:1;transform:translate(-50%,-50%) scale(1)}
.s42 .cell.miss .shell{opacity:.5;transform:translate(-50%,-50%) scale(.8)}
.s42 .cell.miss .shell img{display:none}
.s42 .cell .x{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:"Dela Gothic One";font-size:clamp(12px,4cqw,16px);color:#5a3a12;pointer-events:none}
.s42 .bucket{position:absolute;right:4px;top:2px;z-index:3;display:flex;gap:2px}
.s42 .cell .v{position:absolute;left:50%;bottom:4%;transform:translateX(-50%);z-index:3;font-family:"Dela Gothic One";font-size:clamp(12px,4cqw,16px);color:#fff;-webkit-text-stroke:2px #6d0a1e;paint-order:stroke fill}
.s42 .bucket img{width:clamp(18px,6cqw,26px);opacity:.25}.s42 .bucket img.on{opacity:1}
`);
smallMachine({id:'S42',no:'S42',name:'砂浜の潮干狩り',img:'t32',btnImg:'t02',sec:20,prices:[100,200,300,400],rounds:3,maxPay:450,
  note:(p,k)=>`泡 ${SHOW[k]}秒`,go:'はじめ',
  how:`砂浜の20区画のうち5か所に貝が隠れています。はじめに貝の上で<b>泡</b>が上がります。大きい貝ほど泡も大きくなりますが、<b>大きい貝の泡ほど早く消えます</b>。<br>泡が消えたら<b>3回</b>掘れます。見つけた貝の数（10・20・40・130・280）を合計してもらえます。<br>あんこを多く入れるほど、泡が長く見えます（小さい貝で100は0.4秒、200は0.8秒、300は1.5秒、400は3秒）。`,
  scene:()=>`<div class="sea"></div><div class="bucket" data-bk>${[0,1,2].map(()=>`<img src="${IMG('t02')}">`).join('')}</div>
    <div class="grid">${Array.from({length:NC},(_,k)=>`<button class="cell" data-c="${k}"><div class="shell"><img src="${IMG(['t02','t07','t11'][k%3])}"></div></button>`).join('')}</div>`,
  idle(ctx){ ctx.hud(''); ctx.q('.grid').querySelectorAll('.cell').forEach(c=>{ c.className='cell'; c.querySelector('.bub')?.remove(); c.querySelector('.x')?.remove(); c.querySelector('.v')?.remove(); }); ctx.q('[data-bk]').querySelectorAll('img').forEach(i=>i.className=''); },
  async play(ctx){
    const cs=[...ctx.q('.grid').querySelectorAll('.cell')], sh=shuffle([...Array(NC).keys()]).slice(0,5), val={}; sh.forEach((k,i)=>val[k]=VAL[i]);
    ctx.msg('泡が出るよ　よく見て',true); if(!await ctx.wait(700)) return {};
    sh.forEach(k=>cs[k].insertAdjacentHTML('beforeend',`<div class="bub" style="width:${46*BUB(val[k])}%"><i></i><i></i><i></i></div>`)); Snd.tone(1600,.2,'sine',.03,0,1.6);
    // 大きい貝の泡から順に消える
    const T=SHOW[ctx.idx]*1000; let past=0;
    for(const i of [4,3,2,1,0]){ const at=T*FADE[i]; if(!await ctx.wait(at-past)) return {}; past=at; cs[sh[i]].querySelector('.bub')?.remove(); }
    cs.forEach(c=>c.querySelector('.bub')?.remove());
    ctx.msg('3回掘れるよ　タップ',true); ctx.btn('掘る',true);
    let found=0, dug=0, pay=0; const bk=ctx.q('[data-bk]').querySelectorAll('img');
    await new Promise(res=>{ ctx.q('.grid').onclick=e=>{ const c=e.target.closest('[data-c]'); if(!c||c.classList.contains('dug')||dug>=3) return; const k=+c.dataset.c; dug++;
      c.classList.add('dug'); const hit=sh.includes(k);
      if(hit){ c.classList.add('found'); pay+=val[k]; c.insertAdjacentHTML('beforeend',`<span class="v">${val[k]}</span>`); if(bk[found]) bk[found].className='on'; found++; Snd.coin(); const p=centerOf(c); burst(p.x,p.y,4,{img:'t02'}); }
      else { c.insertAdjacentHTML('beforeend','<span class="x">砂だけ</span>'); Snd.tone(180,.1,'triangle',.05); }
      ctx.chip(dug-1,hit); ctx.hud(`残り ${3-dug}回　${pay}`);
      if(dug>=3) res(); }; const iv=setInterval(()=>{ if(!ctx.alive()){ clearInterval(iv); res(); } },300); });
    ctx.q('.grid').onclick=null; if(!ctx.alive()) return {};
    sh.filter(k=>!cs[k].classList.contains('found')).forEach(k=>cs[k].classList.add('miss'));
    sh.filter(k=>!cs[k].classList.contains('found')).forEach(k=>cs[k].insertAdjacentHTML('beforeend',`<span class="v" style="opacity:.6">${val[k]}</span>`));
    const ok=pay>0;
    if(!await ctx.wait(1000)) return {};
    return {ok,pay};
  },
});
})();
