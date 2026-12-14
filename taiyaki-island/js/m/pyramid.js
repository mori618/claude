/* ゲームコーナー：ころころ落とし
   楽しさ：落とす前に、ふり幅を自分で選ぶ。端なら手堅く x0.8〜x1.2、まんなかなら x5 か 0 の勝負。
   ルールは js/logic/pyramid.js */
(function(){
let st,bet,busy=false,spot=2,curBet=0;
const HOST={idle:'t02',ree:'t09',joy:'t04',big:'t03',sad:'t15',hmm:'t28'};
const X=hh=>50+hh*5.4;                     // 半マス → 左からの%
const Y=r=>17+r*8.2;                        // 段 → 上からの%（0..8）
const pk=k=>'x'+PY.POCKET[k];
const pkCell=k=>'x'+PY.POCKET[k];
const RISK=['てがたい','ふつう','大勝負','ふつう','てがたい'];
function css(){ if($('#pyCss')) return; document.head.appendChild(h(`<style id="pyCss">
.py .paper{display:flex;flex-direction:column;padding:28px 6px 6px;gap:4px}
.py .hrow{display:flex;align-items:center;gap:6px;height:44px;flex:none}
.py .hrow img{height:40px;filter:drop-shadow(0 2px 2px #0004);animation:bob 1.3s ease-in-out infinite}
.py .hrow.ree img{animation:shk .12s linear infinite}.py .hrow.joy img{animation:gpJoy .45s ease-in-out 3}.py .hrow.sad img{animation:none;transform:rotate(-8deg)}
@keyframes shk{50%{transform:translateX(3px) rotate(3deg)}}@keyframes gpJoy{50%{transform:translateY(-16%) rotate(-6deg)}}
.py .bub{flex:1;background:#fff;border:3px solid #5a1e00;border-radius:12px;padding:3px 8px;font-family:"Dela Gothic One";font-size:clamp(11px,3.3cqw,14px);color:#5a1e00;line-height:1.25;min-height:2.6em;display:flex;align-items:center}
.py .bd{position:relative;flex:1;min-height:0;border-radius:12px;overflow:hidden;
  background:radial-gradient(ellipse at 50% 20%,#fff7e0,#f3dcae 60%,#e2bf83);box-shadow:inset 0 0 0 3px #8a4b0f,inset 0 0 20px #c98a3e88}
.py .pg{position:absolute;width:7px;height:7px;margin:-3.5px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#c98a3e 60%,#7a3a0a);box-shadow:0 1px 1px #0005}
.py .pg.hit{animation:pyPeg .25s}
@keyframes pyPeg{50%{transform:scale(2);background:#ffd23f}}
.py .sp{position:absolute;top:2%;width:10%;aspect-ratio:1;margin-left:-5%;border:0;border-radius:50% 50% 40% 40%;background:#e8d4ac;box-shadow:0 0 0 2px #8a4b0f;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
.py .sp img{width:80%;opacity:.45}
.py .sp.sel{background:#ffd23f;box-shadow:0 0 0 2px #c8102e,0 0 10px #ffb02a;animation:bob 1s ease-in-out infinite}
.py .sp.sel img{opacity:1}
.py .pk{position:absolute;bottom:0;height:12%;width:10.8%;margin-left:-5.4%;display:flex;align-items:flex-end;justify-content:center;padding-bottom:4px;
  border-left:2px solid #8a4b0f;border-right:2px solid #8a4b0f;font-family:"Dela Gothic One";font-size:clamp(10px,3.2cqw,13px);letter-spacing:-.5px;color:#8a4b0f;line-height:1;background:#f8e6c0}
.py .pk.k0{background:linear-gradient(#ffd23f,#ff6a3a);color:#6d0a1e;font-size:clamp(13px,4.2cqw,17px);animation:lamp .6s steps(1) infinite}
.py .pk.k1{background:repeating-linear-gradient(45deg,#c9b8a0 0 4px,#b3a088 4px 8px);color:#5a4a3a}
.py .pk.k3,.py .pk.k4{background:#fff1c8}
.py .risk{position:absolute;top:calc(2% + 10.5cqw);font-size:clamp(8px,2.4cqw,10px);font-weight:800;color:#8a4b0f;transform:translateX(-50%);white-space:nowrap;pointer-events:none}
.py .risk.hi{color:#c8102e}
.py .pk.on{filter:brightness(1.25);box-shadow:inset 0 0 0 3px #fff,0 0 14px #ffd23f;z-index:2}
.py .ball{position:absolute;width:9%;aspect-ratio:1;margin:-4.5% 0 0 -4.5%;z-index:3;transition:left .14s ease-in-out,top .14s cubic-bezier(.4,1.6,.6,1)}
.py .ball img{width:100%;filter:drop-shadow(0 2px 2px #0006)}
.py .ball.bon img{filter:drop-shadow(0 0 6px #ffd23f) hue-rotate(60deg)}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function say(face,t,anim){ q('.hrow img').src=IMG(HOST[face]||face); q('[data-bub]').textContent=t; q('.hrow').className='hrow'+(anim?' '+anim:''); }
function board(){ let s='';
  for(let r=0;r<PY.ROWS;r++) for(let hh=-PY.W;hh<=PY.W;hh++) if(((hh%2)+2)%2===r%2) s+=`<i class="pg" data-pg="${r}_${hh}" style="left:${X(hh)}%;top:${Y(r)+2.8}%"></i>`;
  PY.SPOTS.forEach((hh,i)=>s+=`<button class="sp" data-sp="${i}" style="left:${X(hh)}%"><img src="${IMG('t00')}"></button><span class="risk ${hh===0?'hi':''}" style="left:${X(hh)}%">${RISK[i]}</span>`);
  for(let hh=-PY.W;hh<=PY.W;hh+=2){ const k=Math.abs(hh)/2; s+=`<div class="pk k${k}" data-pk="${hh}" style="left:${X(hh)}%">${pkCell(k)}</div>`; }
  return s; }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine py">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper">
      <div class="nHud c"><span>ころころ落とし</span></div>
      <div class="hrow"><img src="${IMG('t02')}"><div class="bub" data-bub>端は手堅く、まんなかは x5 か 0。どこから落とす？</div></div>
      <div class="bd" data-bd>${board()}</div>
    </div></div>`)}
    <div class="msg" data-msg>場所を選んで おとす</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t00')}"><span>おとす</span></button><button class="sideBtn" data-how>あそびかた<small>ポケットの倍率</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('korokoro',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{ if(busy) return; Snd.click(); spot=+b.dataset.sp; selSpot(); });
  m.querySelector('[data-go]').onclick=()=>{ if(!busy) start(); };
  m.querySelector('[data-how]').onclick=()=>howTo('ころころ落とし',`上の5か所から落とす場所を選んで<b>おとす</b>。たい焼きはくぎに当たって転がり、下のポケットに入ります。<br><br><b>端から</b>落とすと、ほとんど x0.8〜x1.2 に入ります（手堅い）。<br><b>まんなかから</b>落とすと、x5 か x0 に入りやすくなります（大勝負）。<br><br>どこから落としても、平均でもどってくるあんこはほぼ同じです。変わるのは、当たったときの大きさだけ。`);
  selSpot(); q('[data-bet]').textContent=fmt(bet.get());
}
function selSpot(){ st.querySelectorAll('.sp').forEach((e,i)=>e.classList.toggle('sel',i===spot)); }
async function drop(h0){
  const res=PY.fall(h0), b=h(`<div class="ball" style="left:${X(h0)}%;top:${Y(-1)+2}%"><img src="${IMG('t00')}"></div>`);
  q('[data-bd]').appendChild(b); await sleep(40);
  for(let r=0;r<res.path.length-1;r++){
    b.style.left=X(res.path[r])+'%'; b.style.top=Y(r)+'%'; await sleep(90);
    const pg=q(`[data-pg="${r}_${res.path[r]}"]`); if(pg){ pg.classList.remove('hit'); void pg.offsetWidth; pg.classList.add('hit'); }
    Snd.tone(700+ri(500),.03,'triangle',.03);
    if(r===PY.ROWS-3&&Math.abs(res.path[r])<=1) say('ree','まんなかへ…！','ree');
    await sleep(70);
  }
  const last=res.path[res.path.length-1];
  b.style.left=X(last)+'%'; b.style.top='92%'; await sleep(260);
  const p=PY.pocket(res); const el=q(`[data-pk="${last}"]`);
  if(el){ el.classList.add('on'); setTimeout(()=>el.classList.remove('on'),1200); }
  setTimeout(()=>b.remove(),1400);
  return p;
}
async function start(){
  Snd.init(); const bb=bet.get(); if(!pay(bb)){ setMsg('あんこが足りないよ'); return; }
  busy=true; curBet=bb; bet.el.disabled=true; q('[data-go]').disabled=true; q('[data-bet]').textContent=fmt(bb); q('[data-win]').textContent='0';
  say('idle',['コロコロ…','どこに入るかな','いけ〜！'][ri(3)]); setMsg('ころがり中…');
  const p=await drop(PY.SPOTS[spot]); let mult=p.m;
  mult=+mult.toFixed(2); const w=Math.floor(curBet*mult); gain(w); q('[data-win]').textContent=fmt(w);
  if(mult>=5){ celebrate(w,curBet,q('[data-bd]')); say('big',`x${mult}！ すごいところに入った！`,'joy'); }
  else if(mult>1){ celebrate(w,curBet,q('[data-bd]')); say('joy',`x${mult}！`,'joy'); }
  else if(mult>0){ Snd.coin(); say('hmm',`x${mult}。手堅いね`); }
  else { Snd.lose(); say('sad',PY.SPOTS[spot]===0?'x0…大勝負は、はずれ':'x0に入っちゃった…','sad'); }
  setMsg(mult?`x${mult}　${fmt(w)} あんこ`:'x0… もう一回',mult>1);
  if(mult>=5&&setRec('korokoro','best',mult)) setTimeout(()=>banner('新記録！','gold small'),1300);
  busy=false; bet.el.disabled=false; q('[data-go]').disabled=false;
}
TI.add({id:'korokoro',area:'mini',name:'ころころ落とし',
  mount(s){ st=s; css(); busy=false; render(); },
  unmount(){},
  busy:()=>busy,
});
})();
