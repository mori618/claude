/* L03 海底探査艇（統合仕様書2.3 第06章）
   3×3の潜水窓。横3本と斜め2本のうち、そろったライン1本だけを光らせる。ふつうがそろうと次の1回は無料。
   100倍は頭・胴・しっぽの横一列で、宝箱5つを好きな順に開ける（1箱20倍、まとめて1回で精算）。
   設定は「海底探査艇（標準）」と「深海溝（100倍が多い）」。どちらも還元96%。 */
(function(){
const ID='L03', T=V2.LTABLE.L03;
let st,bet,busy=false,free=null,mode='std',skip=false;
const NAME={rep:'ふつう',x2:'にっこり',x4:'おさんぽ',x8:'ひとやすみ',x40:'あまあま',x100:'頭・胴・しっぽ'};
v2css('l03Css',`
.l03 .screen{background:linear-gradient(180deg,#d8b04a,#8a5a12)}
.l03 .sea{position:relative;flex:1;min-height:0;border-radius:10px;overflow:hidden;display:flex;flex-direction:column;container-type:size;
  background:radial-gradient(ellipse at 50% -10%,#5ac8ff55,transparent 60%),linear-gradient(180deg,#0b3a6a,#06204a 55%,#03112a)}
.l03 .bub{position:absolute;bottom:-10px;width:8px;height:8px;border-radius:50%;border:1px solid #9ad0ff99;animation:l03b 6s linear infinite}
@keyframes l03b{to{transform:translateY(-110cqh)}}
.l03 .top{display:flex;justify-content:space-between;align-items:center;padding:6px 10px 0;font-family:"Dela Gothic One";font-size:clamp(11px,3.4cqw,14px);color:#9ad0ff}
.l03 .top .fr{color:#06204a;background:#7fe0a6;border-radius:8px;padding:0 8px;visibility:hidden}
.l03 .top .fr.on{visibility:visible;animation:blink .4s steps(2) 4}
.l03 .grid{position:relative;flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(4px,2cqw,10px);padding:clamp(6px,3cqw,14px);align-content:center}
.l03 .reel{position:relative;overflow:hidden;border-radius:16px;aspect-ratio:1/3;max-height:100%;background:#03112a;box-shadow:inset 0 0 0 3px #b98a2a,inset 0 0 0 6px #5a3a08,0 0 12px #000a}
.l03 .strip{position:absolute;left:0;right:0;top:0;display:flex;flex-direction:column}
.l03 .cell{flex:none;aspect-ratio:1;display:flex;align-items:center;justify-content:center;position:relative}
.l03 .cell::before{content:"";position:absolute;inset:8%;border-radius:50%;background:radial-gradient(circle at 40% 35%,#2a7ac8,#0b3a6a 70%);box-shadow:inset 0 0 0 3px #d8b04a,inset 0 0 0 5px #6a4a10}
.l03 .cell img{position:relative;width:70%;filter:drop-shadow(0 3px 2px #0008)}
.l03 .cell.hit::before{background:radial-gradient(circle at 40% 35%,#fff6c8,#ffd23f 70%);box-shadow:inset 0 0 0 3px #fff,0 0 18px #ffd23f}
.l03 .cell.hit img{animation:bob .5s ease-in-out infinite}
.l03 svg.ln{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
.l03 svg.ln polyline{fill:none;stroke:#ffd23f;stroke-width:5;stroke-linecap:round;filter:drop-shadow(0 0 6px #ff9e1b);stroke-dasharray:400;stroke-dashoffset:400;animation:l03l .5s forwards}
@keyframes l03l{to{stroke-dashoffset:0}}
.l03 .pays{display:grid;grid-template-columns:repeat(3,1fr);gap:2px 6px;padding:0 10px 6px;font-weight:800;font-size:clamp(9px,2.8cqw,11px);color:#cfe2ff}
.l03 .pays span{display:flex;align-items:center;gap:2px;white-space:nowrap}.l03 .pays img{width:16px}.l03 .pays b{color:var(--gold);font-family:"Dela Gothic One";font-weight:400}
.l03 .chest{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#03112add}
.l03 .chest h3{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(18px,6cqw,26px);color:var(--gold);text-shadow:0 3px 0 #6d0a1e}
.l03 .chest .row{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.l03 .chest button{width:clamp(52px,16cqw,70px);aspect-ratio:1;border:none;border-radius:12px;background:linear-gradient(180deg,#c98a3e,#6a3a10);box-shadow:inset 0 0 0 3px #ffd23f,0 4px 0 #3a1a00;font-family:"Dela Gothic One";color:#ffd23f;font-size:12px}
.l03 .chest button.op{background:radial-gradient(circle,#fff6c8,#ffd23f);color:#6d0a1e;animation:pop .3s}
.l03 .chest small{font-weight:800;color:#cfe2ff}
.l03 .modeBtn.on{background:linear-gradient(180deg,#4a7aff,#1f3f86);box-shadow:0 4px 0 #0b1f5a}
`);
const q=x=>st.querySelector(x);
function msg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
const POOL=['t00','t02','t37','t36','t08','t25','t26','t27'];
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine l03">${infoRow()}
    ${cabinet('',`<div class="screen"><div class="sea">
      ${[8,30,55,78,92].map((x,i)=>`<i class="bub" style="left:${x}%;animation-delay:-${i*1.3}s"></i>`).join('')}
      <div class="top"><span data-md>海底探査艇</span><span class="fr" data-fr>次は無料</span></div>
      <div class="grid" data-g>${[0,1,2].map(c=>`<div class="reel"><div class="strip" data-s="${c}">${[0,1,2].map(r=>`<div class="cell"><img src="${IMG(POOL[(c*3+r)%8])}"></div>`).join('')}</div></div>`).join('')}
        <svg class="ln" data-ln viewBox="0 0 300 300" preserveAspectRatio="none"></svg></div>
      <div class="pays">${[['t00','ふつう','次無料'],['t02','にっこり','2倍'],['t37','おさんぽ','4倍'],['t36','ひとやすみ','8倍'],['t08','あまあま','40倍'],['t26','頭胴尾','100倍']].map(([k,n,x])=>`<span><img src="${IMG(k)}">${n}<b>${x}</b></span>`).join('')}</div>
    </div></div>`)}
    <div class="msg" data-msg>スタートで潜航</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t28')}"><span>スタート</span></button><button class="sideBtn modeBtn" data-mode>設定<small data-ms>標準</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl(ID,V2.LPRICES,100); q('[data-betslot]').appendChild(bet.el);
  bet.onchange=()=>{ q('[data-bet]').textContent=fmt(free?free.bet:bet.get()); };
  q('[data-bet]').textContent=fmt(bet.get());
  q('[data-go]').onpointerdown=e=>{ e.preventDefault(); Snd.init(); if(busy){ skip=true; return; } spin(); };
  q('[data-mode]').onclick=()=>{ if(busy) return; Snd.click(); mode=mode==='std'?'deep':'std'; TI.S.last.L03mode=mode; TI.save(); drawMode(); };
  mode=TI.S.last.L03mode||'std'; drawMode(); free=TI.S.last.L03free||null; drawFree();
}
function drawMode(){ q('[data-ms]').textContent=mode==='std'?'標準':'深海溝'; q('[data-md]').textContent=mode==='std'?'海底探査艇':'海底探査艇　深海溝'; q('[data-mode]').classList.toggle('on',mode==='deep'); }
function drawFree(){ q('[data-fr]').classList.toggle('on',!!free); bet.el.disabled=!!free; q('[data-bet]').textContent=fmt(free?free.bet:bet.get()); q('[data-go] span').textContent=free?'無料で回す':'スタート'; }
function strip(c,final,n){ const s=q(`[data-s="${c}"]`); const cells=[]; for(let i=0;i<n;i++) cells.push(POOL[ri(8)]); cells.push(...final);
  s.innerHTML=cells.map(k=>`<div class="cell"><img src="${IMG(k)}"></div>`).join(''); s.style.transition='none'; s.style.transform='translateY(0)'; return s; }
async function spin(){
  const paid=free?0:bet.get(), unit=free?free.bet:paid;
  if(!TI.begin(ID,paid)){ msg('あんこが足りないよ'); return; }
  busy=true; skip=false; bet.el.disabled=true; q('[data-win]').textContent='0'; q('[data-bet]').textContent=fmt(unit);
  // 結果を先に決めて保存してから見せる
  const d=ri(10000), k=V2.lDraw(T[mode],d), mult=k?V2.LMUL[k]:0, payout=unit*mult;
  TI.S.pend.res={pay:payout,d,k}; TI.save();
  const wasFree=!!free; free=null; TI.S.last.L03free=null; q('[data-fr]').classList.remove('on');
  q('[data-ln]').innerHTML=''; q('[data-g]').querySelectorAll('.cell').forEach(c=>c.classList.remove('hit'));
  const g=V2.lGrid(k); msg(wasFree?'無料の1回':'潜航中…');
  // 列ごとに縦に並べる（盤は左上から横に0〜8）
  const cols=[0,1,2].map(c=>[g.grid[c],g.grid[3+c],g.grid[6+c]]);
  const ss=cols.map((f,c)=>strip(c,f,12+c*6));
  await sleep(30);
  for(let c=0;c<3;c++){ const s=ss[c], cellH=s.firstElementChild.getBoundingClientRect().height, n=s.children.length-3;
    s.style.transition=`transform ${skip?.2:(.9+c*.45)}s cubic-bezier(.3,.1,.2,1.05)`; s.style.transform=`translateY(${-cellH*n}px)`; }
  Snd.roll();
  for(let c=0;c<3;c++){ const t0=performance.now(), dur=(skip?200:(900+c*450)); while(performance.now()-t0<dur&&!skip) await sleep(30); if(skip) await sleep(220); Snd.stop(); }
  await sleep(250); if(!st.isConnected) return;
  if(k){ const L=V2.LINES[g.line]; L.forEach(i=>{ const c=i%3, r=Math.floor(i/3); const s=ss[c]; s.children[s.children.length-3+r].classList.add('hit'); });
    const pt=i=>`${(i%3)*100+50},${Math.floor(i/3)*100+50}`; q('[data-ln]').innerHTML=`<polyline points="${L.map(pt).join(' ')}"/>`; }
  if(k==='x100') await chest(unit);
  TI.finish(ID,paid,payout,{});
  if(payout>0){ q('[data-win]').textContent=fmt(payout); celebrate(payout,unit,q('[data-g]')); msg(`${NAME[k]}そろい ${V2.LMUL[k]}倍 ＋${fmt(payout)}`,true); setRec(ID,'max',V2.LMUL[k]); }
  else if(k==='rep'){ free={bet:unit}; TI.S.last.L03free=free; TI.save(); Snd.reach(); banner('次は無料','blue'); msg('ふつうがそろった。次の1回は同じBETで無料',true); }
  else { msg(wasFree?'無料の1回は はずれ':'はずれ'); }
  busy=false; bet.el.disabled=!!free; drawFree();
}
function chest(unit){
  return new Promise(res=>{
    Snd.big(); flash('#ffd23f'); party(2000);
    const c=h(`<div class="chest"><h3>宝箱を5つ開ける</h3><div class="row">${[1,2,3,4,5].map(i=>`<button data-c>?</button>`).join('')}</div><small>好きな順に。1箱で${fmt(unit*20)}（20倍）</small></div>`);
    q('.sea').appendChild(c); let n=0;
    const open=b=>{ if(b.classList.contains('op')) return; b.classList.add('op'); n++; b.textContent='20倍'; Snd.coin(); burst(centerOf(b).x,centerOf(b).y,8,{img:'t08'});
      c.querySelector('small').textContent=`${n}箱目　合計 ${fmt(unit*20*n)}`;
      if(n===5) setTimeout(()=>{ c.remove(); res(); },900); };
    c.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>open(b));
    // 3秒さわらなければ自動で開く
    const auto=setInterval(()=>{ if(!st.isConnected||n>=5){ clearInterval(auto); if(!st.isConnected) res(); return; } const b=[...c.querySelectorAll('[data-c]:not(.op)')][0]; if(b) open(b); },3000);
  });
}
TI.add({id:ID,no:'L03',area:'L',name:'海底探査艇',img:'t36',sec:4,kind:'luck',prices:V2.LPRICES,maxPay:100000,
  mount(s){ st=s; busy=false; render(); },
  unmount(){ busy=false; },
  busy:()=>busy,
});
})();
