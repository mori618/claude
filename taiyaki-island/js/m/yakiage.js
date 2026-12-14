/* ゲームコーナー：焼き上げチャレンジ
   楽しさ：左右に行き来する針を「焼き頃」でぴたっと止める一瞬。止めた後は「うけとる」か「もう一枚」か。
   1口は焼き頃が細くて速い大勝負、3口は広くてゆっくり。賭けた分に対する戻りはどれも同じ。ルールは js/logic/yakiage.js */
(function(){
let st,bet,busy=false,phase='idle',kou=2,lv=0,unit=0,raf=0,cur=null,pressed=null;
const HOST={idle:'t02',ree:'t05',joy:'t04',big:'t03',sad:'t23',hmm:'t28',fire:'t06'};
function css(){ if($('#ykCss')) return; document.head.appendChild(h(`<style id="ykCss">
.yk .paper{display:flex;flex-direction:column;align-items:center;gap:1.6cqh;padding:34px 10px 10px}
.yk .pots{display:flex;gap:4px;width:100%;justify-content:center}
.yk .pots span{flex:1;max-width:64px;text-align:center;font-family:"Dela Gothic One";font-size:clamp(11px,3.4cqw,15px);padding:3px 0 2px;border-radius:9px;background:#ecd8b0;color:#a07a40;box-shadow:inset 0 -3px 0 #d9b98a}
.yk .pots span small{display:block;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:9px;opacity:.85}
.yk .pots span.now{background:#fff;color:#c8102e;box-shadow:0 0 0 2px #c8102e;animation:pop .8s ease-in-out infinite}
.yk .pots span.done{background:linear-gradient(180deg,#fff1b8,#ffc23a);color:#6d0a1e;box-shadow:inset 0 -3px 0 #d98a00}
.yk .grill{position:relative;flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}
.yk .plate{position:relative;height:100%;max-height:46cqh;aspect-ratio:1.5;border-radius:46% 46% 40% 40%;
  background:radial-gradient(ellipse at 50% 40%,#5a5560 0%,#36323c 55%,#1c1a20 100%);box-shadow:0 6px 0 #0d0c10,0 10px 18px #0006,inset 0 0 0 4px #6d6875,inset 0 8px 18px #0008;display:flex;align-items:center;justify-content:center}
.yk .plate::before{content:"";position:absolute;inset:12% 8%;border-radius:50%;background:radial-gradient(ellipse,#26232b 60%,#14121a);box-shadow:inset 0 4px 10px #000a}
.yk .plate img{position:relative;width:74%;filter:drop-shadow(0 4px 3px #000a);transition:filter .05s}
.yk .plate .steam{position:absolute;left:50%;top:-4%;width:40%;translate:-50% 0;height:40%;pointer-events:none}
.yk .plate .steam i{position:absolute;bottom:0;width:22%;aspect-ratio:1;border-radius:50%;background:#fff;opacity:0;filter:blur(4px);animation:ykSteam 1.4s ease-out infinite}
.yk .plate .steam i:nth-child(1){left:6%}.yk .plate .steam i:nth-child(2){left:40%;animation-delay:.45s}.yk .plate .steam i:nth-child(3){left:72%;animation-delay:.9s}
.yk.run .plate .steam i{opacity:.0;animation-play-state:running}
@keyframes ykSteam{0%{transform:translateY(40%) scale(.6);opacity:0}30%{opacity:.6}100%{transform:translateY(-140%) scale(1.4);opacity:0}}
.yk .plate.ok{box-shadow:0 6px 0 #0d0c10,0 0 26px 6px #ffd23f,inset 0 0 0 4px #ffd23f}
.yk .plate.ng img{animation:ykNg .5s}
@keyframes ykNg{30%{transform:translateX(-8px) rotate(-6deg)}60%{transform:translateX(8px) rotate(5deg)}}
.yk .bub{position:absolute;right:2%;top:0;max-width:46%;background:#fff;border:3px solid #5a1e00;border-radius:12px;padding:4px 8px;font-family:"Dela Gothic One";font-size:clamp(11px,3.2cqw,14px);color:#5a1e00;line-height:1.3;z-index:3}
.yk .bub.pop{animation:pop .3s}
.yk .host{position:absolute;left:1%;top:0;width:min(17cqw,15cqh);z-index:3;filter:drop-shadow(0 3px 3px #0004);animation:bob 1.3s ease-in-out infinite}
.yk .gauge{position:relative;width:96%;height:min(9cqh,38px);border-radius:12px;flex:none;
  background:linear-gradient(90deg,#fff3cf 0%,#f5d48a 22%,#d9953d 50%,#8a4b0f 76%,#2a1408 100%);box-shadow:inset 0 0 0 3px #5a2a08,0 3px 0 #3a1a04}
.yk .gauge .zone{position:absolute;top:-4px;bottom:-4px;border-radius:6px;background:repeating-linear-gradient(90deg,#ffd23fcc 0 6px,#ffe98acc 6px 12px);box-shadow:0 0 0 2px #c8102e,0 0 12px #ffd23f}
.yk .gauge .zone b{position:absolute;left:50%;top:-1.5em;translate:-50% 0;font-family:"Dela Gothic One";font-weight:400;font-size:11px;color:#c8102e;white-space:nowrap;background:#fff8ea;padding:0 4px;border-radius:5px}
.yk .gauge .nd{position:absolute;top:-8px;bottom:-8px;width:4px;margin-left:-2px;background:#fff;border-radius:2px;box-shadow:0 0 0 2px #1c0a00,0 0 8px #fff}
.yk .gauge .lb{position:absolute;bottom:-1.45em;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:10px;color:#8a4b0f}
.yk .kou{display:flex;gap:6px;width:100%;margin-top:10px}
.yk .kou button{flex:1;min-width:0;border:none;border-radius:12px;padding:5px 2px 4px;font-family:"Dela Gothic One";font-size:clamp(13px,4cqw,17px);color:#8a4b0f;background:#ecd8b0;box-shadow:inset 0 -3px 0 #d9b98a;line-height:1.15}
.yk .kou button small{display:block;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:10px}
.yk .kou button.sel{background:linear-gradient(180deg,#fff1b8,#ffc23a);color:#6d0a1e;box-shadow:inset 0 -3px 0 #d98a00,0 0 0 2px #c8102e}
.yk .kou button:disabled{opacity:.45}
.yk .choice{position:absolute;inset:auto 6% 4% 6%;display:none;flex-direction:column;gap:6px;padding:8px;border-radius:14px;background:rgba(255,248,234,.97);box-shadow:0 0 0 3px #8a4b0f,0 6px 0 3px #5a2a08,0 10px 20px #0006;text-align:center;font-family:"Dela Gothic One";color:#8a4b0f;font-size:14px;z-index:5}
.yk .choice.on{display:flex;animation:pop .25s}
.yk .choice .row{display:flex;gap:8px}
.yk .choice .pill{height:auto;min-height:48px;padding:4px 6px;font-size:16px}
.yk .choice small{display:block;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:11px}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function say(face,t){ q('.host').src=IMG(HOST[face]||face); const b=q('[data-bub]'); b.textContent=t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
const KTXT={1:'細い・速い',2:'ふつう',3:'広い・ゆっくり'};
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine yk">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper">
      <div class="nHud c"><span>焼き上げチャレンジ</span></div>
      <div class="pots" data-pots></div>
      <div class="grill"><img class="host" src="${IMG('t02')}"><div class="bub" data-bub>焼き頃で止めてね</div>
        <div class="plate" data-plate><div class="steam"><i></i><i></i><i></i></div><img data-ty src="${IMG('t00')}"></div></div>
      <div class="gauge" data-gauge><span class="lb" style="left:2%">なま</span><span class="lb" style="right:2%">こげ</span><div class="zone" data-zone><b>焼き頃</b></div><div class="nd" data-nd></div></div>
      <div class="kou" data-kou>${[1,2,3].map(k=>`<button data-k="${k}">${k}口<small data-ks>${KTXT[k]}</small></button>`).join('')}</div>
      <div class="choice" data-choice><div data-ct></div><div class="row"><button class="pill mint col" data-take>うけとる<small data-tk></small></button><button class="pill pink col" data-more>もう一枚<small data-mk></small></button></div></div>
    </div></div>`)}
    <div class="msg" data-msg></div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t06')}"><span>START</span></button><button class="sideBtn" data-how>あそびかた<small data-best></small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('yakiage',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el);
  bet.onchange=()=>idleText();
  m.querySelector('[data-go]').onpointerdown=e=>{ e.preventDefault(); press(); };
  st.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{ if(phase!=='idle') return; Snd.click(); kou=+b.dataset.k; TI.S.ykKou=kou; TI.save(); idleText(); });
  m.querySelector('[data-how]').onclick=()=>howTo('焼き上げチャレンジ',`針が焼き色ゲージを左右に行き来します。<b>焼き頃</b>の帯の中でボタンを押して止めれば成功。止めないと焼きすぎで失敗です。<br><br>はじめに口数を選びます。<b>1口</b>は焼き頃が細くて針が速い、<b>3口</b>は広くてゆっくり。払うあんこは BET x口数。成功すると <b>BET の x4</b>。<br>成功したら<b>うけとる</b>か<b>もう一枚</b>。もう一枚は針が速くなり、成功するたびに x8→x16→x32→x64。失敗したら全部なくなります。<br><br>当てずっぽうなら、どの口数も平均の戻りは同じ。自分の腕と相談してください。`);
  kou=TI.S.ykKou||2; lv=0; phase='idle'; pots(); idleText(); place(.5);
}
function pots(){ const b=phase==='idle'?bet.get():unit; q('[data-pots]').innerHTML=YK.POT.map((m,i)=>`<span class="${phase!=='idle'&&i<lv?'done':phase!=='idle'&&i===lv?'now':''}">x${m}<small>${fmt(b*m)}</small></span>`).join(''); }
function zone(s){ const z=q('[data-zone]'); z.style.left=(s.c-s.z)*100+'%'; z.style.width=s.z*200+'%'; }
function place(x){ q('[data-nd]').style.left=x*100+'%';
  // 焼き色：針の位置で生っぽい〜こげに
  const ty=q('[data-ty]'); const b=x<.5?1.35-x*.7:1-(x-.5)*1.1, s=x<.3?.55+x:1.1-(x-.5)*.6, sp=x>.7?(x-.7)*2.5:0;
  ty.style.filter=`drop-shadow(0 4px 3px #000a) brightness(${b.toFixed(2)}) saturate(${s.toFixed(2)}) sepia(${sp.toFixed(2)})`; }
function idleText(){ if(phase!=='idle') return; st.querySelectorAll('[data-k]').forEach(b=>b.classList.toggle('sel',+b.dataset.k===kou));
  const s=YK.setting(0,kou); zone({c:.5,z:s.z}); pots();
  q('[data-bet]').textContent=fmt(YK.cost(bet.get(),kou));
  setMsg(`${kou}口で ${fmt(YK.cost(bet.get(),kou))} あんこ。成功で ${fmt(bet.get()*YK.POT[0])}`);
  q('[data-best]').textContent=`さいこう ${rec('yakiage','best')?'x'+rec('yakiage','best'):'まだ'}`; }
function press(){ Snd.init(); if(pressed){ const f=pressed; pressed=null; f(); return; } if(phase==='idle'&&!busy) start(); }
function lock(on){ bet.el.disabled=on; st.querySelectorAll('[data-k]').forEach(b=>b.disabled=on); }
async function start(){
  const c=YK.cost(bet.get(),kou); if(!pay(c)){ setMsg('あんこが足りないよ'); return; }
  unit=bet.get(); busy=true; lv=0; phase='run'; lock(true); q('[data-win]').textContent='0'; q('[data-bet]').textContent=fmt(c); Snd.click();
  say('idle',kou===1?'1口の大勝負だね！':kou===3?'3口でじっくりいこう':'さあ、焼くよ！');
  await round();
}
async function round(){
  const s=YK.setting(lv,kou); cur={...s,c:YK.zonePos(s.z)}; zone(cur); pots();
  q('[data-plate]').className='plate'; q('.machine').classList.add('run');
  q('[data-go] span').textContent='とめる'; q('[data-go]').disabled=false;
  setMsg(lv?`もう一枚！ 成功で ${fmt(unit*YK.POT[lv])}`:'焼き頃でボタン！',true);
  const start0=Math.random()<.5?0:1, dir=start0?-1:1;
  const t0=clock(); let x=start0;
  const stopped=await new Promise(res=>{ pressed=()=>res(true);
    const loop=now=>{ const t=Math.max(0,(clock()-t0)/1000); x=YK.needle(t,cur.v,start0,dir); place(x); if(t>YK.LIMIT){ pressed=null; res(false); return; } raf=requestAnimationFrame(loop); };
    raf=requestAnimationFrame(loop); });
  cancelAnimationFrame(raf); q('.machine').classList.remove('run'); q('[data-go]').disabled=true;
  const ok=stopped&&YK.inZone(x,cur.c,cur.z); Snd.stop();
  if(ok){ q('[data-plate]').classList.add('ok'); Snd.win(); flash('#ffe9a0'); banner(lv?`x${YK.POT[lv]}！`:'焼き頃！','gold small');
    const best=YK.POT[lv]; setRec('yakiage','best',best);
    if(lv>=YK.POT.length-1){ await sleep(500); take(); return; }
    say(lv>=2?'big':'joy',lv?'また焼き頃！ まだいく？':'いい焼き色！ どうする？');
    await sleep(350); choose(); return; }
  // 失敗
  q('[data-plate]').classList.add('ng'); Snd.lose(); shake();
  const why=!stopped?'焼きすぎ！ こげちゃった':x<cur.c?'まだ生焼け…':'焼きすぎ！';
  say(!stopped||x>cur.c?'sad':'hmm',why); setMsg(lv?`失敗… x${YK.POT[lv-1]} の分もなくなった`:'失敗… 賭けたあんこはなくなった');
  q('[data-ty]').style.filter=!stopped||x>cur.c?'drop-shadow(0 4px 3px #000a) brightness(.35) sepia(1)':'drop-shadow(0 4px 3px #000a) brightness(1.4) saturate(.4)';
  await sleep(1500); finish();
}
function choose(){ phase='choice';
  const now=unit*YK.POT[lv], nx=unit*YK.POT[lv+1];
  q('[data-ct]').innerHTML=`成功！ いま ${fmt(now)} あんこ<small>もう一枚は針が速くなる。失敗したら0</small>`;
  q('[data-tk]').textContent=`${fmt(now)}（x${YK.POT[lv]}）`; q('[data-mk]').textContent=`成功で ${fmt(nx)}（x${YK.POT[lv+1]}）`;
  q('[data-choice]').classList.add('on'); setMsg('うけとる か もう一枚 か',true); q('[data-go]').disabled=true;
  q('[data-take]').onclick=()=>{ Snd.click(); q('[data-choice]').classList.remove('on'); take(); };
  q('[data-more]').onclick=()=>{ Snd.click(); q('[data-choice]').classList.remove('on'); lv++; phase='run'; say('ree',['よし、もう一枚！','速くなるぞ…','ここが勝負！'][Math.min(lv-1,2)]); round(); };
}
async function take(){ phase='done'; const m=YK.POT[lv], w=unit*m; gain(w); q('[data-win]').textContent=fmt(w);
  celebrate(w,unit*kou,q('[data-plate]')); setMsg(`x${m}！ ${fmt(w)} あんこ`,true);
  say(m>=32?'big':'joy',m>=32?'ぜんぶ焼き頃！ 名人だ！':`x${m}でうけとった！`);
  await sleep(1300); finish(); }
function finish(){ busy=false; phase='idle'; lv=0; pressed=null; lock(false); q('[data-go]').disabled=false; q('[data-go] span').textContent='START';
  q('[data-plate]').className='plate'; place(.5); say('idle','焼き頃で止めてね'); idleText(); }
TI.add({id:'yakiage',area:'mini',name:'焼き上げチャレンジ',
  mount(s){ st=s; css(); busy=false; pressed=null; render(); },
  unmount(){ cancelAnimationFrame(raf); if(phase==='choice') gain(unit*YK.POT[lv]); else if(phase==='run'&&lv===0) gain(YK.cost(unit,kou)); else if(phase==='run') gain(unit*YK.POT[lv-1]); pressed=null; phase='idle'; busy=false; },
  busy:()=>busy,
});
})();
