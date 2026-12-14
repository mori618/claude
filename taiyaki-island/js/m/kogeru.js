/* ゲームコーナー：こげる前に
   楽しさ：焼き加減が上がっていくのを見ながら「まだいける…いや、もうとる！」と迷うドキドキ。
   こげる前にとれば倍率どおり、こげたら0。黒いけむりはこげる合図のことも、ただのけむりのこともある。ルールは js/logic/kogeru.js */
(function(){
let st,bet,busy=false,phase='idle',unit=0,raf=0,t0=0,burn=0,smokes=[],shown=new Set(),stg=-1,pressed=null;
const HOST={idle:'t02',ree:'t05',joy:'t04',big:'t03',sad:'t15',hmm:'t28'};
function css(){ if($('#kgCss')) return; document.head.appendChild(h(`<style id="kgCss">
.kg .paper{display:flex;flex-direction:column;align-items:center;gap:1.4cqh;padding:34px 10px 10px}
.kg .lad{display:flex;gap:4px;width:100%}
.kg .lad span{flex:1;min-width:0;text-align:center;font-family:"Dela Gothic One";font-size:clamp(13px,4cqw,17px);padding:3px 0 2px;border-radius:9px;background:#ecd8b0;color:#a07a40;box-shadow:inset 0 -3px 0 #d9b98a;line-height:1.1}
.kg .lad span small{display:block;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:9px;white-space:nowrap}
.kg .lad span.done{background:#f5e6c4;color:#c9a46a}
.kg .lad span.now{background:linear-gradient(180deg,#fff1b8,#ffc23a);color:#6d0a1e;box-shadow:inset 0 -3px 0 #d98a00,0 0 0 2px #c8102e,0 0 10px #ffd23f;animation:pop .3s}
.kg .lad span.top{color:#c8102e}
.kg .grill{position:relative;flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}
.kg .plate{position:relative;height:100%;max-height:48cqh;aspect-ratio:1.5;border-radius:46% 46% 40% 40%;
  background:radial-gradient(ellipse at 50% 40%,#5a5560 0%,#36323c 55%,#1c1a20 100%);box-shadow:0 6px 0 #0d0c10,0 10px 18px #0006,inset 0 0 0 4px #6d6875,inset 0 8px 18px #0008;display:flex;align-items:center;justify-content:center}
.kg .plate::before{content:"";position:absolute;inset:12% 8%;border-radius:50%;background:radial-gradient(ellipse,#26232b 60%,#14121a);box-shadow:inset 0 4px 10px #000a}
.kg.run .plate::before{background:radial-gradient(ellipse,#5a2a10 0%,#26232b 55%,#14121a);animation:kgHeat .5s ease-in-out infinite alternate}
@keyframes kgHeat{to{box-shadow:inset 0 4px 10px #000a,0 0 18px #ff6a1a88}}
.kg .plate img{position:relative;width:70%;max-height:78%;object-fit:contain;filter:drop-shadow(0 4px 3px #000a)}
.kg .smoke{position:absolute;left:50%;top:-10%;width:50%;height:60%;translate:-50% 0;pointer-events:none}
.kg .smoke i{position:absolute;bottom:0;width:30%;aspect-ratio:1;border-radius:50%;background:#2a2228;opacity:0;filter:blur(5px)}
.kg .smoke.on i{animation:kgSmoke 1s ease-out}
.kg .smoke i:nth-child(1){left:4%}.kg .smoke i:nth-child(2){left:36%;animation-delay:.15s}.kg .smoke i:nth-child(3){left:66%;animation-delay:.3s}
@keyframes kgSmoke{0%{transform:translateY(40%) scale(.5);opacity:0}25%{opacity:.85}100%{transform:translateY(-130%) scale(1.6);opacity:0}}
.kg .smoke.burnt i{background:#555;animation:kgSmoke 1.2s ease-out infinite}
.kg .plate.got{box-shadow:0 6px 0 #0d0c10,0 0 26px 6px #ffd23f,inset 0 0 0 4px #ffd23f}
.kg .plate.burnt img{animation:ykNg .5s}
@keyframes ykNg{30%{transform:translateX(-8px) rotate(-6deg)}60%{transform:translateX(8px) rotate(5deg)}}
.kg .bub{position:absolute;right:2%;top:0;max-width:46%;background:#fff;border:3px solid #5a1e00;border-radius:12px;padding:4px 8px;font-family:"Dela Gothic One";font-size:clamp(11px,3.2cqw,14px);color:#5a1e00;line-height:1.3;z-index:3}
.kg .bub.pop{animation:pop .3s}
.kg .host{position:absolute;left:1%;top:0;width:min(17cqw,15cqh);z-index:3;filter:drop-shadow(0 3px 3px #0004);animation:bob 1.3s ease-in-out infinite}
.kg .cur{display:flex;align-items:baseline;gap:8px;font-family:"Dela Gothic One";color:#8a4b0f;font-size:clamp(13px,4cqw,16px)}
.kg .cur b{font-weight:400;font-size:clamp(22px,7cqw,30px);color:#c8102e;-webkit-text-stroke:1px #fff;paint-order:stroke}
.kg .bar{width:92%;height:8px;border-radius:4px;background:#e8d4ac;box-shadow:inset 0 0 0 1px #c9a46a;overflow:hidden;flex:none}
.kg .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd23f,#ff6a1a)}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function say(face,t){ q('.host').src=IMG(HOST[face]||face); const b=q('[data-bub]'); b.textContent=t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine kg">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper">
      <div class="nHud c"><span>こげる前に</span></div>
      <div class="lad" data-lad></div>
      <div class="grill"><img class="host" src="${IMG('t02')}"><div class="bub" data-bub>こげる前に とってね</div>
        <div class="plate" data-plate><div class="smoke" data-smoke><i></i><i></i><i></i></div><img data-ty src="${IMG('t00')}"></div></div>
      <div class="cur"><span data-sn>まだ生</span><b data-sv></b></div>
      <div class="bar"><i data-bar></i></div>
    </div></div>`)}
    <div class="msg" data-msg>BETして START</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t02')}"><span>START</span></button><button class="sideBtn" data-how>あそびかた<small data-best></small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('kogeru',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el);
  bet.onchange=()=>{ if(phase==='idle'){ lad(); q('[data-bet]').textContent=fmt(bet.get()); } };
  m.querySelector('[data-go]').onpointerdown=e=>{ e.preventDefault(); press(); };
  m.querySelector('[data-how]').onclick=()=>howTo('こげる前に',`STARTで、鉄板のたい焼きが焼けはじめます。焼き加減が上がるほど倍率アップ。<br><b>とる</b>を押すと、そのときの焼き加減の倍率であんこがもらえます。<b>とる前にこげたら0</b>。こげる時間は毎回ちがいます。<table class="payTbl">${KG.NAME.map((n,i)=>`<tr><td>${n}</td><td>x${KG.MULT[i]}</td></tr>`).join('')}</table>特上まで焼けたら自動でとります。<br>こげる少し前に黒いけむりが出ることがあります。でも、出ないこともあるし、こげないのに出ることもあります。`);
  phase='idle'; lad(); tint(0); q('[data-bet]').textContent=fmt(bet.get()); q('[data-best]').textContent=`さいこう ${rec('kogeru','best')?'x'+rec('kogeru','best'):'まだ'}`;
}
function lad(){ const b=phase==='idle'?bet.get():unit; q('[data-lad]').innerHTML=KG.NAME.map((n,i)=>`<span class="${i===KG.NAME.length-1?'top ':''}${phase!=='idle'&&i<stg?'done':phase!=='idle'&&i===stg?'now':''}">x${KG.MULT[i]}<small>${n} ${fmt(Math.floor(b*KG.MULT[i]))}</small></span>`).join(''); }
// 焼き加減で色を変える（0=生 … 1=特上）
function tint(f){ const b=1.35-f*.55, s=.5+f*.7; q('[data-ty]').style.filter=`drop-shadow(0 4px 3px #000a) brightness(${b.toFixed(2)}) saturate(${s.toFixed(2)})`; }
function smoke(burnt){ const s=q('[data-smoke]'); s.className='smoke'; void s.offsetWidth; s.classList.add(burnt?'burnt':'on'); }
function press(){ Snd.init(); if(phase==='idle'&&!busy){ start(); return; } if(phase==='run'){ if(stg<0){ say('hmm','まだ生だよ！'); return; } stop(true); } }
async function start(){
  const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; }
  unit=b; busy=true; phase='run'; stg=-1; bet.el.disabled=true; q('[data-win]').textContent='0'; q('[data-bet]').textContent=fmt(b); Snd.click();
  burn=KG.burnAt(); const w=KG.warnAt(burn); smokes=KG.fakes(); if(w!==null) smokes.push(w); shown=new Set();
  q('[data-plate]').className='plate'; q('[data-ty]').src=IMG('t00'); q('.machine').classList.add('run'); q('[data-smoke]').className='smoke';
  q('[data-go] span').textContent='とる'; q('[data-go] img').src=IMG('t04');
  say('idle','焼きはじめるよ！'); setMsg('ほしい焼き加減で「とる」',true); lad(); q('[data-sn]').textContent='まだ生'; q('[data-sv]').textContent='';
  t0=performance.now();
  const loop=now=>{ if(phase!=='run') return; const t=Math.max(0,(performance.now()-t0)/1000);
    if(t>=burn){ stop(false); return; }
    if(t>=KG.TOP){ stg=KG.MULT.length-1; stop(true); return; }
    tint(Math.min(1,t/KG.TOP));
    q('[data-bar]').style.width=((t%KG.STEP)/KG.STEP*100)+'%';
    smokes.forEach((x,i)=>{ if(t>=x&&!shown.has(i)){ shown.add(i); smoke(false); Snd.tone(180,.12,'sawtooth',.03); } });
    const s=KG.stage(t); if(s!==stg){ stg=s; lad(); q('[data-sn]').textContent=KG.NAME[s]; q('[data-sv]').innerHTML=`x${KG.MULT[s]} <small style="font-size:.6em;color:#8a4b0f">${fmt(Math.floor(unit*KG.MULT[s]))} あんこ</small>`; Snd.tone(600+s*120,.08,'triangle',.06);
      say(s>=3?'ree':'idle',['うす焼き。ここでとる？','こんがり！','上焼きだ…','極上！ こわい…','特上！'][s]); }
    raf=requestAnimationFrame(loop); };
  raf=requestAnimationFrame(loop);
}
async function stop(ok){
  phase='end'; cancelAnimationFrame(raf); q('.machine').classList.remove('run'); q('[data-go]').disabled=true;
  if(ok){ const m=KG.MULT[stg], w=Math.floor(unit*m); gain(w); q('[data-win]').textContent=fmt(w); setRec('kogeru','best',m);
    q('[data-plate]').classList.add('got'); celebrate(w,unit,q('[data-plate]')); if(stg===KG.MULT.length-1) banner('特上！','gold small');
    say(stg>=3?'big':'joy',stg>=3?`${KG.NAME[stg]}でとった！ 度胸あるね`:`${KG.NAME[stg]}でとった！`); setMsg(`${KG.NAME[stg]} x${m}！ ${fmt(w)} あんこ`,true);
    // こげるまで待っていたらどうだったか
    await sleep(900);
    if(burn===Infinity) say('hmm','あのまま特上までいけたよ'); else { const s=KG.stage(burn); say('hmm',s<stg+1?'あとちょっとで こげてた！':s>stg?`${KG.NAME[s]}まで いけてたかも`:'ちょうどいいところ！'); }
  } else { q('[data-ty]').src=IMG('t23'); q('[data-ty]').style.filter='drop-shadow(0 4px 3px #000a)'; q('[data-plate]').classList.add('burnt'); smoke(true); Snd.lose(); shake();
    say('sad',stg<0?'生のまま こげちゃった！':'こげちゃった！'); setMsg('こげた… 賭けたあんこはなくなった'); }
  await sleep(1600);
  phase='idle'; busy=false; stg=-1; bet.el.disabled=false; q('[data-go]').disabled=false; q('[data-go] span').textContent='START'; q('[data-go] img').src=IMG('t02');
  q('[data-plate]').className='plate'; q('[data-smoke]').className='smoke'; q('[data-ty]').src=IMG('t00'); tint(0); q('[data-bar]').style.width='0';
  q('[data-sn]').textContent='まだ生'; q('[data-sv]').textContent=''; lad(); say('idle','こげる前に とってね'); setMsg('BETして START');
  q('[data-best]').textContent=`さいこう ${rec('kogeru','best')?'x'+rec('kogeru','best'):'まだ'}`;
}
TI.add({id:'kogeru',area:'mini',name:'こげる前に',
  mount(s){ st=s; css(); busy=false; phase='idle'; render(); },
  unmount(){ cancelAnimationFrame(raf); if(phase==='run'){ if(stg>=0) gain(Math.floor(unit*KG.MULT[stg])); else gain(unit); } phase='idle'; busy=false; },
  busy:()=>busy,
});
})();
