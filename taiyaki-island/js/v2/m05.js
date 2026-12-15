/* M05 百鬼夜市の屋台番（統合仕様書2.3 第04章）
   楽しさ：焼き台1口で、串焼き4秒・焼き芋8秒・団子6秒を順に焼く。15秒の回に客が2人。
   次の回の注文が先に見えるので、余った時間で1品だけ作り置きできる。最後の2人は個別かセット（2品そろえば3点）を選ぶ。 */
(function(){
const M=V2M.M05, ID='M05', PAY=(b,p)=>V2M.pay(ID,b,p);
const GUEST=['t24','t29','t33','t07','t30','t09','t32','t31','t03','t37'];
const SHORT={kushi:'串',imo:'芋',dango:'団'};
let st,crs,busy=false,phase='idle',ords=null,round=0,pt=0,setMode=false,shelf=[],queue=[],cook=null,custs=[],t=0,raf=0,skip=false;
v2css('m05Css',`
.m05 .paper{display:flex;flex-direction:column;background:radial-gradient(120% 70% at 50% 0%,#5a2a7a 0%,#2a1040 55%,#12052a 100%);color:#ffe9d6}
.m05 .hud{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 8px 0;font-family:"Dela Gothic One";font-size:clamp(11px,3.3cqw,14px);flex:none}
.m05 .hud b{font-weight:400;color:#ffd23f}.m05 .hud .tm b{color:#ff8a6b}
.m05 .nx{flex:none;margin:3px 8px 0;padding:2px 8px;border-radius:8px;background:#0006;font-weight:800;font-size:clamp(10px,3cqw,12px);text-align:center;white-space:nowrap}
.m05 .nx .f{margin:0 1px}
.m05 .cs{flex:1 1 38%;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:4px 8px}
.m05 .cu{position:relative;border:none;border-radius:12px;padding:4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;
  background:linear-gradient(180deg,#3a1a5a,#24103a);box-shadow:inset 0 0 0 2px #6a3a8a;color:#ffe9d6;min-height:0}
.m05 .cu img{height:clamp(36px,17cqh,78px);max-width:70%;object-fit:contain}
.m05 .cu .lan{display:flex;gap:3px}.m05 .cu .lan i{width:9px;height:12px;border-radius:40%;background:#ff5a3a;box-shadow:0 0 6px #ff8a3a}.m05 .cu .lan i.off{background:#3a2a40;box-shadow:none}
.m05 .cu.ok{background:linear-gradient(180deg,#2a7a4a,#14402a);box-shadow:inset 0 0 0 2px #7fe0a6}
.m05 .cu.gone{opacity:.4}
.m05 .cu.no{animation:m05n .3s}
@keyframes m05n{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
.m05 .f{display:inline-flex;align-items:center;justify-content:center;gap:2px;border-radius:9px;padding:1px 7px;font-weight:800;font-size:clamp(10px,3cqw,12px);color:#fff;white-space:nowrap;box-shadow:inset 0 -2px 0 #0004}
.m05 .f.kushi{background:#a8501a}.m05 .f.imo{background:#7a3a9a}.m05 .f.dango{background:#d0507a}
.m05 .f.big{font-size:clamp(13px,4.2cqw,17px);padding:3px 12px}
.m05 .stall{flex:none;display:grid;grid-template-columns:1.1fr 1fr;gap:6px;padding:2px 8px}
.m05 .grill{position:relative;height:clamp(40px,13cqh,56px);border-radius:10px;background:linear-gradient(180deg,#3a2a20,#1a120c);box-shadow:inset 0 0 0 2px #8a4b0f;display:flex;align-items:center;gap:4px;padding:0 6px;overflow:hidden}
.m05 .grill .bar{position:absolute;left:0;bottom:0;height:5px;background:#ffd23f;box-shadow:0 0 8px #ff9e1b}
.m05 .grill .qq{display:flex;gap:2px;margin-left:auto}
.m05 .grill em{font-style:normal;font-weight:800;font-size:10px;color:#ffb27a}
.m05 .shelf{height:clamp(40px,13cqh,56px);border-radius:10px;background:#0006;box-shadow:inset 0 0 0 2px #6a3a8a;display:flex;align-items:center;flex-wrap:wrap;gap:3px;padding:2px 6px;align-content:center}
.m05 .shelf em{font-style:normal;font-weight:800;font-size:10px;color:#bfb0d0}
.m05 .menu{flex:none;display:grid;grid-template-columns:repeat(3,1fr);gap:5px;padding:5px 8px 7px}
.m05 .menu button{height:clamp(38px,11cqh,48px);border:none;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1;color:#fff;box-shadow:0 3px 0 #0008}
.m05 .menu button b{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(12px,3.6cqw,15px)}
.m05 .menu button small{font-weight:800;font-size:clamp(9px,2.7cqw,11px);opacity:.9}
.m05 .menu .kushi{background:linear-gradient(180deg,#d0702a,#8a3a0a)}.m05 .menu .imo{background:linear-gradient(180deg,#9a5aba,#5a2a7a)}.m05 .menu .dango{background:linear-gradient(180deg,#f07a9a,#a83a5a)}
.m05 .menu button:disabled{filter:grayscale(.7) brightness(.6)}
.m05 .rbn{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);z-index:6;font-family:"Dela Gothic One";font-size:clamp(22px,8cqw,32px);color:#fff;-webkit-text-stroke:3px #2a1040;white-space:nowrap;animation:pop .3s;pointer-events:none}
.m05 .lbl{font-weight:800;font-size:10px;color:#bfb0d0;padding:0 10px;display:flex;justify-content:space-between}
`);
const q=x=>st.querySelector(x);
function msg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
const chip=(f,cls='')=>`<span class="f ${f} ${cls}">${M.NAME[f]}</span>`;
function render(){
  st.innerHTML=''; phase='idle'; round=0; pt=0; shelf=[]; queue=[]; cook=null; custs=[];
  const m=h(`<div class="machine m05"></div>`);
  crs=courseBar(V2.MPRICES,{note:p=>'満点'+fmt(PAY(p,11)),pays:p=>`<span>8点で元返し <b>${fmt(p)}</b></span><span class="gd">11点 ${fmt(PAY(p,11))}</span><span class="ls">0点 0</span>`});
  m.append(crs.el,crs.info);
  m.insertAdjacentHTML('beforeend',cabinet('t-casino',`<div class="screen"><div class="paper">
    <div class="hud"><span>第 <b data-rd>1</b>/5回</span><span><b data-pt>0</b>点</span><span class="tm">残り <b data-tm>15</b>秒</span></div>
    <div class="nx" data-nx>次の回の注文がここに出る</div>
    <div class="cs" data-cs>${[0,1].map(i=>`<button class="cu" data-cu="${i}" disabled><img src="${IMG(GUEST[i])}"><span>注文を待つ</span><span class="lan">${'<i></i>'.repeat(5)}</span></button>`).join('')}</div>
    <div class="lbl"><span>焼き台（1口）</span><span>できた品</span></div>
    <div class="stall"><div class="grill" data-gr><em>火を入れて待つ</em></div><div class="shelf" data-sh><em>まだない</em></div></div>
    <div class="menu" data-mn>${M.FOOD.map(f=>`<button class="${f}" data-f="${f}" disabled><b>${M.NAME[f]}</b><small>${M.T[f]}秒</small></button>`).join('')}</div>
  </div></div>`));
  m.insertAdjacentHTML('beforeend',`<div class="msg" data-msg>BETを選んで 店を開く</div>
    <div class="controls"><button class="sideBtn" data-how>あそびかた<small data-best></small></button><button class="bigBtn" data-go><img src="${IMG('t28')}"><span>開店</span></button><button class="sideBtn" data-sk disabled>次の回へ<small>残りを飛ばす</small></button></div>`);
  st.appendChild(m);
  q('[data-go]').onclick=()=>{ Snd.init(); if(phase==='idle') begin(); };
  q('[data-sk]').onclick=()=>{ if(phase==='round'){ Snd.click(); skip=true; } };
  q('[data-mn]').onclick=e=>{ const b=e.target.closest('[data-f]'); if(b&&phase==='round') order(b.dataset.f); };
  q('[data-cs]').onclick=e=>{ const b=e.target.closest('[data-cu]'); if(b&&phase==='round') hand(+b.dataset.cu,b); };
  q('[data-how]').onclick=()=>howTo('百鬼夜市の屋台番',`15秒の回が<b>5回</b>。各回に客が<b>2人</b>来て、1品ずつ注文します。<br>焼き台は<b>1口</b>。下のボタンで焼く品を選ぶと順番に焼きます（<b>串焼き4秒・焼き芋8秒・団子6秒</b>、3品まで予約できます）。焼けた品は「できた品」に並び、<b>客をタップ</b>すると注文の品を渡します。違う品は渡せません。<br>回が終わると客は帰り、焼きかけの品は捨てます。できた品は<b>1つだけ次の回へ持ち越せ</b>ます。上に<b>次の回の注文</b>が出るので、時間が余ったら作り置きできます。<br>渡せた1品1点。最後の回だけ、<b>個別</b>（1品1点）か<b>セット</b>（2品とも渡せば3点、1品なら0点）を選べます。最大11点。<br>得点は、0点0%・1点10%・2点20%・3点30%・4点40%・5点55%・6点70%・7点85%・<b>8点100%</b>・9点110%・10点120%・<b>11点140%</b>の率でBETにかけて払い戻し。`);
  best();
}
function best(){ q('[data-best]').textContent=`さいこう ${rec(ID,'pt')?rec(ID,'pt')+'点':'まだ'}`; }
function drawNext(){
  const n=ords[round+1];
  q('[data-nx]').innerHTML=n?`次の回の注文　${n.map(f=>chip(f)).join(' ')}`:(setMode?'最後の回：セット注文（2品そろえば3点）':'最後の回');
}
function drawStall(){
  const g=q('[data-gr]');
  g.innerHTML=(cook?chip(cook.f,'big')+`<em>${Math.max(0,cook.left).toFixed(1)}秒</em><div class="bar" style="width:${(1-cook.left/M.T[cook.f])*100}%"></div>`:'<em>空いている</em>')+
    (queue.length?`<span class="qq">${queue.map(f=>`<span class="f ${f}">${SHORT[f]}</span>`).join('')}</span>`:'');
  q('[data-sh]').innerHTML=shelf.length?shelf.map(f=>chip(f)).join(''):'<em>まだない</em>';
  q('[data-mn]').querySelectorAll('button').forEach(b=>b.disabled=phase!=='round'||queue.length>=3&&!!cook);
}
function drawCusts(){
  custs.forEach((c,i)=>{ const e=q(`[data-cu="${i}"]`); e.className='cu'+(c.done?' ok':'')+(c.left&&!c.done?' gone':'');
    e.disabled=phase!=='round'||c.done;
    e.querySelector('img').src=IMG(c.done?'t08':c.left?'t15':c.face);
    e.querySelector('span').outerHTML=c.done?`<span>受け取った</span>`:`<span>${chip(c.f,'big')}</span>`;
    const lit=Math.ceil(Math.max(0,M.SEC-t)/3);
    e.querySelector('.lan').innerHTML=Array.from({length:5},(_,k)=>`<i class="${k<lit&&!c.done?'':'off'}"></i>`).join(''); });
}
async function begin(){
  const bet=crs.get(); if(!TI.begin(ID,bet)){ msg('あんこが足りないよ'); return; }
  busy=true; crs.lock(true); ords=M.orders(); round=0; pt=0; setMode=false; shelf=[]; queue=[]; cook=null; TI.S.pend.t0=Date.now();
  q('[data-go]').disabled=true; q('[data-pt]').textContent=0;
  for(round=0;round<M.ROUNDS;round++){ if(!st.isConnected) return; await playRound(); }
  if(!st.isConnected) return;
  settle(pt);
}
async function playRound(){
  q('[data-rd]').textContent=round+1;
  if(round===M.ROUNDS-1){ phase='ask';
    const bet=TI.S.pend.bet, y=p=>fmt(PAY(bet,p));
    const v=await askRisk('最後の2人の売り方は？',[['今確保できる額',`${pt}点 ${y(pt)}`],['個別で2品とも',`${pt+2}点 ${y(pt+2)}`],['セットで2品とも',`${pt+3}点 ${y(pt+3)}`],['セットで1品だけ',`${pt}点 ${y(pt)}（個別なら${pt+1}点）`],['注文',ords[round].map(f=>M.NAME[f]).join('と')]],
      [{label:'個別 1品1点',value:false,cls:'mint'},{label:'セット 3点',value:true}]);
    if(!st.isConnected) return; setMode=v; }
  custs=ords[round].map((f,i)=>({f,face:GUEST[(round*2+i)%GUEST.length],done:false,left:false}));
  t=0; skip=false; phase='round'; drawNext(); drawCusts(); drawStall(); q('[data-sk]').disabled=false;
  q('.paper').insertAdjacentHTML('beforeend',`<div class="rbn">第${round+1}回</div>`); setTimeout(()=>q('.rbn')?.remove(),800);
  Snd.reach(); msg(round===0?'品を選んで焼く。焼けたら客をタップ':shelf.length?`${M.NAME[shelf[0]]}を持ち越した`:'次の客が来た',true);
  let last=performance.now();
  await new Promise(ok=>{ const f=n=>{ if(!st.isConnected) return ok();
    const dt=Math.max(0,Math.min(.1,(n-last)/1000)); last=Math.max(last,n); t+=dt;
    if(cook){ cook.left-=dt; if(cook.left<=0){ shelf.push(cook.f); Snd.coin(); const over=-cook.left; cook=null; if(queue.length){ const f2=queue.shift(); cook={f:f2,left:M.T[f2]-over}; } } }
    else if(queue.length){ const f2=queue.shift(); cook={f:f2,left:M.T[f2]}; }
    q('[data-tm]').textContent=Math.max(0,Math.ceil(M.SEC-t)); drawStall(); drawCusts();
    if(M.SEC-t<=3&&Math.floor(M.SEC-t+dt)!==Math.floor(M.SEC-t)) Snd.tick();
    if(t>=M.SEC||skip) return ok();
    raf=requestAnimationFrame(f); }; raf=requestAnimationFrame(f); });
  if(!st.isConnected) return;
  phase='end'; q('[data-sk]').disabled=true;
  // 回の終わり
  const got=custs.filter(c=>c.done).length;
  custs.forEach(c=>{ if(!c.done) c.left=true; });
  const add=round===M.ROUNDS-1?M.last(got,setMode):got; pt+=add; q('[data-pt]').textContent=pt;
  const lost=(cook?1:0)+queue.length; cook=null; queue=[];
  const nextOrd=ords[round+1]; const k=M.keep(shelf,nextOrd); const thrown=shelf.length-(k?1:0); shelf=k&&round<M.ROUNDS-1?[k]:[];
  drawCusts(); drawStall();
  const parts=[`${got}品渡して${round===M.ROUNDS-1&&setMode?(add?'セット3点':'セット不成立 0点'):'＋'+add+'点'}`];
  if(lost) parts.push('焼きかけは捨てた'); if(k&&round<M.ROUNDS-1) parts.push(`${M.NAME[k]}を持ち越し`); if(thrown>0&&round<M.ROUNDS-1) parts.push(`${thrown}品は捨てた`);
  msg(parts.join('、'),add>0); add>0?Snd.win():Snd.lose();
  await sleep(1300);
}
function order(f){ if(cook&&queue.length>=3) return; Snd.click(); if(!cook) cook={f,left:M.T[f]}; else queue.push(f); drawStall(); }
function hand(i,e){
  const c=custs[i]; if(!c||c.done) return;
  const j=shelf.indexOf(c.f);
  if(j<0){ Snd.lose(); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); msg(`${M.NAME[c.f]}がまだない`); return; }
  shelf.splice(j,1); c.done=true; Snd.win(); const p=centerOf(e); burst(p.x,p.y,8);
  msg(`${M.NAME[c.f]}を渡した`,true); drawCusts(); drawStall(); if(!(round===M.ROUNDS-1&&setMode)) q('[data-pt]').textContent=pt+custs.filter(x=>x.done).length;
}
function settle(p){
  phase='done';
  const bet=TI.S.pend.bet, pay=PAY(bet,p);
  setRec(ID,'pt',p);
  TI.finish(ID,bet,pay,{skill:p>=8,sec:Math.round((Date.now()-(TI.S.pend.t0||Date.now()))/1000)});
  busy=false; crs.lock(false); best(); phase='idle';
  q('[data-go]').disabled=false; q('[data-go] span').textContent='開店';
  if(pay>=bet*1.2) celebrate(pay,bet/3,q('[data-cs]'));
  const tip=p>=11?'満点。セットも決めました。':p>=8?'焼き芋が2つ並ぶ回は15秒では焼けません。前の回の余った時間に1つ作り置きしておきます。':
    '上の「次の回の注文」を見て、時間が余った回に1品だけ作り置きすると、きつい回に間に合います。';
  TI.result(st,{bet,pay,tip,title:`${p}点`,face:p>=10?'t08':p>=8?'t02':'t15',again:()=>render()});
}
TI.add({id:ID,no:'M05',area:'M',name:'百鬼夜市の屋台番',img:'t24',sec:80,kind:'skill',prices:V2.MPRICES,maxPay:700,
  mount(x){ st=x; busy=false; render(); },
  unmount(){ cancelAnimationFrame(raf); busy=false; },
  busy:()=>busy,
});
})();
