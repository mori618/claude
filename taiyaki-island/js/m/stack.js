/* ゲームコーナー：タワー積み
   楽しさ：左右に動くたい焼きの列をぴたっと止めて、上へ上へ積んでいく緊張。はみ出た分はぽろっと落ちる。
   3段目から1段ごとに「うけとる」か「つむ」かを決める。落ちたら0。ルールは js/logic/stack.js */
(function(){
let st,bet,busy=false,curBet=0,timer=0,row=0,L=0,W=0,dir=1,cur={l:0,w:3},stack=[],pressed=null;
const HOST={idle:'t02',ree:'t09',joy:'t04',big:'t03',sad:'t15',hmm:'t28'};
function css(){ if($('#skCss')) return; document.head.appendChild(h(`<style id="skCss">
.sk .paper{display:flex;gap:8px;padding:30px 8px 8px;align-items:stretch}
.sk{--cell:min(calc((100cqh - 40px)/10),calc((100cqw - 150px)/7))}
.sk .case{position:relative;flex:none;width:calc(var(--cell)*7 + 8px);height:calc(var(--cell)*10 + 8px);align-self:center;padding:4px;border-radius:10px;
  background:linear-gradient(180deg,#bfe6ff55,#7ab8e855),repeating-linear-gradient(90deg,transparent 0 calc(var(--cell) - 1px),#ffffff22 calc(var(--cell) - 1px) var(--cell));
  box-shadow:inset 0 0 0 3px #8a4b0f,inset 0 0 18px #ffffff88,0 4px 0 #5a2a08}
.sk .grid{position:absolute;left:4px;top:4px;width:calc(var(--cell)*7);height:calc(var(--cell)*10);border-radius:6px;
  background-image:linear-gradient(#8a4b0f14 1px,transparent 1px),linear-gradient(90deg,#8a4b0f14 1px,transparent 1px);background-size:var(--cell) var(--cell)}
.sk .bl{position:absolute;width:var(--cell);height:var(--cell);display:flex;align-items:center;justify-content:center}
.sk .bl img{width:94%;filter:drop-shadow(0 2px 1px #0004)}
.sk .bl.mv img{filter:drop-shadow(0 0 6px #ffd23f) drop-shadow(0 2px 1px #0004)}
.sk .bl.fall{animation:skFall .7s ease-in forwards}
@keyframes skFall{to{transform:translateY(calc(var(--cell)*6)) rotate(140deg);opacity:0}}
.sk .bl.set{animation:pop .2s}
.sk .line{position:absolute;left:-4px;right:-4px;height:0;border-top:2px dashed #c8102e;pointer-events:none}
.sk .line{border-top-width:1px;opacity:.75}.sk .line.got{opacity:1}.sk .line::after{content:attr(data-lb);position:absolute;right:3px;top:1px;font-family:"Dela Gothic One";font-size:9px;line-height:1;color:#c8102e;background:#fff8eacc;padding:1px 4px;border-radius:5px}
.sk .line.got::after{background:#ffd23f;color:#6d0a1e}
.sk .line.got{border-top-color:#ffd23f;border-top-style:solid;box-shadow:0 0 8px #ffd23f}
.sk .side{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;justify-content:center}
.sk .host{display:flex;flex-direction:column;align-items:center;gap:4px}
.sk .host img{width:min(64px,16cqh);filter:drop-shadow(0 3px 3px #0004);animation:bob 1.3s ease-in-out infinite}
.sk .host.ree img{animation:shk .12s linear infinite}.sk .host.joy img{animation:gpJoy .45s ease-in-out 3}.sk .host.sad img{animation:none;transform:rotate(-8deg)}
@keyframes shk{50%{transform:translateX(3px) rotate(3deg)}}@keyframes gpJoy{50%{transform:translateY(-16%) rotate(-6deg)}}
.sk .bub{position:relative;width:100%;background:#fff;border:3px solid #5a1e00;border-radius:12px;padding:5px 8px;font-family:"Dela Gothic One";font-size:clamp(11px,3.4cqw,14px);color:#5a1e00;line-height:1.3;min-height:3.9em;display:flex;align-items:center}
.sk .bub::before{content:"";position:absolute;left:50%;top:-13px;margin-left:-7px;border:7px solid transparent;border-bottom-color:#5a1e00}
.sk .prz{display:flex;flex-direction:column;gap:3px}
.sk .prz{gap:2px}.sk .prz div{display:flex;justify-content:space-between;align-items:center;padding:1px 8px;border-radius:7px;background:#e8d4ac;font-family:"Dela Gothic One";font-size:clamp(10px,3cqw,13px);line-height:1.25;color:#8a4b0f}
.sk .prz div b{font-weight:400;color:#c8102e}
.sk .prz div.on{background:#ffd23f;color:#6d0a1e;box-shadow:0 0 10px #ffd23f}
.sk .prz div.next{box-shadow:inset 0 0 0 2px #c8102e}
.sk .rowN{font-family:"Dela Gothic One";font-size:12px;color:#8a4b0f;text-align:center}
.sk .rowN b{font-size:20px;color:#c8102e;font-weight:400}
.sk .choice{display:none;flex-direction:column;gap:6px;padding:8px 6px;border-radius:14px;background:rgba(255,248,234,.96);box-shadow:0 0 0 3px #8a4b0f,0 6px 0 3px #5a2a08,0 10px 20px #0006;text-align:center;font-family:"Dela Gothic One";color:#8a4b0f;font-size:13px}
.sk .choice.on{display:flex;animation:pop .25s}
.sk .side.ch .prz,.sk .side.ch .rowN{display:none}
.sk .choice small{display:block}
.sk .choice .pill{height:auto;min-height:44px;padding:4px 6px;font-size:15px;flex-direction:column;line-height:1.2}
.sk .choice small{font-family:"M PLUS Rounded 1c";font-weight:800;font-size:11px}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function say(face,t,anim){ q('.host img').src=IMG(HOST[face]||face); q('[data-bub]').textContent=t; q('.host').className='host'+(anim?' '+anim:''); }
const top=r=>`calc(var(--cell)*${SK.ROWS-r})`;
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine sk">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper">
      <div class="nHud c"><span>タワー積み</span></div>
      <div class="case"><div class="grid" data-grid>${Object.keys(SK.PRIZE).map(r=>`<div class="line" data-line="${r}" data-lb="${SK.PRIZE[r]===1?'もとどおり':'x'+SK.PRIZE[r]}" style="top:${top(r)}"></div>`).join('')}</div>
</div>
      <div class="side">
        <div class="host"><img src="${IMG('t02')}"><div class="bub" data-bub>たい焼きを止めて、上へ積んでね！</div></div>
        <div class="rowN" data-rn>のこり<b>10</b>段</div>
        <div class="choice" data-choice><div data-ct></div><button class="pill mint col" data-take>うけとる<small data-tk></small></button><button class="pill pink col" data-cont>つむ<small data-cn></small></button></div>
        <div class="prz">${Object.entries(SK.PRIZE).reverse().map(([r,m])=>`<div data-p="${r}">${r}段<b>${m===1?'もとどおり':'x'+m}</b></div>`).join('')}</div>
      </div>
    </div></div>`)}
    <div class="msg" data-msg>BETして START</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t00')}"><span>START</span></button><button class="sideBtn" data-how>あそびかた<small>さいこう ${rec('tower','row')||0}段</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('tower',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onpointerdown=e=>{ e.preventDefault(); press(); };
  m.querySelector('[data-how]').onclick=()=>howTo('タワー積み',`左右に動くたい焼きの列を、ボタンで止めて上へ積みます。下の段からはみ出したたい焼きは落ちて、列が短くなります。<br><br><b>3段目</b>からは、1段積むたびに<b>うけとる</b>か<b>つむ</b>かを選べます。上へ行くほど倍率が上がりますが、速くなって列も短くなります。<b>全部落ちたら、それまでの分も0</b>。<table class="payTbl">${Object.entries(SK.PRIZE).map(([r,m])=>`<tr><td>${r}段</td><td>${m===1?'もとどおり':'x'+m}</td></tr>`).join('')}</table>`);
  q('[data-bet]').textContent=fmt(bet.get());
}
function blocks(l,w,r,cls){ const g=q('[data-grid]'); const out=[]; for(let i=0;i<w;i++){ const e=h(`<div class="bl ${cls}" style="left:calc(var(--cell)*${l+i});top:${top(r)}"><img src="${IMG(cls==='mv'?'t02':'t00')}"></div>`); g.appendChild(e); out.push(e); } return out; }
let mvEls=[];
function drawMoving(){ // 毎回作り直すと絵がちらつくので、同じ数なら位置だけ動かす
  if(mvEls.length!==cur.w){ mvEls.forEach(e=>e.remove()); mvEls=blocks(cur.l,cur.w,row,'mv'); return; }
  mvEls.forEach((e,i)=>{ e.style.left=`calc(var(--cell)*${cur.l+i})`; e.style.top=top(row); }); }
function press(){ if(pressed){ const f=pressed; pressed=null; f(); return; } if(!busy) start(); }
function moveRow(){ clearInterval(timer); const ms=1000/SK.speed(row);
  timer=setInterval(()=>{ if(cur.l+dir<0||cur.l+dir+cur.w>SK.COLS) dir=-dir; cur.l+=dir; drawMoving(); Snd.tone(900,.015,'square',.012); },ms); }
function rowInfo(){ q('[data-rn]').innerHTML=`<b>${row}</b>段目`; const nx=Object.keys(SK.PRIZE).map(Number).find(r=>r>=row);
  st.querySelectorAll('.prz div').forEach(d=>d.classList.toggle('next',+d.dataset.p===nx)); }
async function start(){
  Snd.init(); const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; curBet=b; bet.el.disabled=true; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0';
  q('[data-grid]').querySelectorAll('.bl').forEach(e=>e.remove()); st.querySelectorAll('.line,.prz div').forEach(e=>e.classList.remove('got','on'));
  row=1; W=3; L=0; stack=[]; let result=0;
  for(;;){
    const w=SK.startW(row,W); cur={l:row===1?ri(SK.COLS-w+1):(dir>0?0:SK.COLS-w),w}; dir=ri(2)?1:-1; rowInfo(); drawMoving(); moveRow();
    if(row===1) say('idle','まずは1段目。3段目からは、いつでもうけとれるよ');
    else if(row===5) say('ree','列が2こになった！ 速いぞ','ree');
    else if(row===8) say('ree','ここから1こだけ！ 落としたら0','ree');
    else if(row>8) say('ree','てっぺんまであと少し…','ree');
    else if(row>1) say('idle',['いい調子！','そのままそのまま','まっすぐ積もう'][ri(3)]);
    setMsg('ボタンで止める',true);
    await new Promise(r=>{ q('[data-go] span').textContent='とめる'; pressed=r; });
    clearInterval(timer); Snd.stop(); mvEls.forEach(e=>e.remove()); mvEls=[];
    let d={l:cur.l,w:cur.w}; if(row>1) d=SK.drop(L,W,cur.l,cur.w);
    // はみ出し
    for(let i=0;i<cur.w;i++){ const x=cur.l+i; const keep=x>=d.l&&x<d.l+d.w; const e=blocks(x,1,row,keep?'set':'fall')[0]; if(!keep) setTimeout(()=>e.remove(),750); }
    if(d.w<cur.w&&d.w>0){ Snd.draw(); say('hmm',`${cur.w-d.w}こ落ちた！ あと${d.w}こ`); await sleep(500); }
    if(!d.w){ Snd.lose(); shake(); say('sad',stack.length>=3?'あ〜っ！ 積んだ分もなくなった…':'あ〜っ！ 全部落ちちゃった','sad'); setMsg(`${row}段目で落ちた… 賭けたあんこはなくなった`); result=0; await sleep(600); break; }
    L=d.l; W=d.w; stack.push({...d,row}); setRec('tower','row',row);
    const m=SK.PRIZE[row];
    if(m){ q(`[data-line="${row}"]`).classList.add('got'); q(`[data-p="${row}"]`).classList.add('on'); Snd.win(); flash(); banner(`${row}段！`,'gold small');
      if(row===SK.ROWS){ result=m; break; }
      const nx=Object.entries(SK.PRIZE).find(([r])=>+r>row);
      const take=await choose(m,nx);
      if(take){ result=m; break; } }
    row++;
  }
  const w=Math.floor(curBet*result); gain(w); q('[data-win]').textContent=fmt(w);
  if(result>=10){ celebrate(w,curBet,q('.case')); say('big','てっぺんまで積んだ！ すごい！','joy'); }
  else if(result>1){ celebrate(w,curBet,q('.case')); say('joy',`${row}段でゲット！ x${result}`,'joy'); }
  else if(result===1){ Snd.coin(); say('idle','3段でもとどおり。手がたいね'); }
  if(result) setMsg(`${row}段 x${result}！ ${fmt(w)} あんこ`,true);
  busy=false; q('[data-go] span').textContent='START'; bet.el.disabled=false;
  q('[data-how] small').textContent=`さいこう ${rec('tower','row')}段`;
}
function choose(m,nx){ const c=q('[data-choice]'); q('.side').classList.add('ch');
  q('[data-tk]').textContent=m===1?'もとどおり':`x${m}`; q('[data-cn]').textContent=`${nx[0]}段で x${nx[1]}`; q('[data-ct]').innerHTML=`${row}段 とうたつ！<small>つづけて落ちたら0</small>`;
  c.classList.add('on'); q('[data-go]').disabled=true; say('ree','どうする？ うけとる？ もっと積む？','ree'); setMsg('うけとる か つむ を選んでね',true);
  return new Promise(res=>{ q('[data-take]').onclick=()=>{ Snd.click(); c.classList.remove('on'); q('.side').classList.remove('ch'); q('[data-go]').disabled=false; res(true); };
    q('[data-cont]').onclick=()=>{ Snd.click(); c.classList.remove('on'); q('.side').classList.remove('ch'); q('[data-go]').disabled=false; res(false); }; }); }
TI.add({id:'tower',area:'mini',name:'タワー積み',
  mount(s){ st=s; css(); busy=false; pressed=null; mvEls=[]; render(); },
  unmount(){ clearInterval(timer); pressed=null; },
  busy:()=>busy,
});
})();
