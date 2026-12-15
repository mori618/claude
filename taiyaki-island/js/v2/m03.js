/* M03 峠の郵便列車（統合仕様書2.3 第04章）
   楽しさ：急行で時間を稼ぎ、駅の前後2m以内にぴたりと止める。急行は3区間で合計8秒しかなく、使い方が勝負。
   区間ごとに「自動で1点を確保」か「手動で0〜2点」かを決める。全駅手動で止め、急行を1秒残すと追加2点。 */
(function(){
const M=V2M.M03, ID='M03', PAY=(b,p)=>V2M.pay(ID,b,p);
const FACE=['t09','t29','t33'], STN=['もみじ駅','こけし駅','峠の終点'];
let st,crs,busy=false,phase='idle',res=[],ex=M.EX,hold=false,raf=0,sec=0,stopReq=false;
v2css('m03Css',`
.m03 .paper{display:flex;flex-direction:column;background:linear-gradient(180deg,#ffd9a0 0%,#ffe9c8 22%,#bfe3c0 52%,#6fb07a 74%,#3f7a4a 100%);color:#0a3d40}
.m03 .hud{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 8px 0;font-family:"Dela Gothic One";font-size:clamp(11px,3.3cqw,14px);flex:none;position:relative;z-index:3}
.m03 .hud b{font-weight:400;color:#c8102e}
.m03 .exg{display:inline-flex;gap:2px;vertical-align:-2px}.m03 .exg i{position:relative;width:9px;height:14px;border-radius:3px;background:#0a3d4033;overflow:hidden}
.m03 .exg i::after{content:"";position:absolute;left:0;right:0;bottom:0;height:var(--f,0%);background:#ff8a1b}
.m03 .scene{position:relative;flex:1 1 40%;min-height:0;overflow:hidden}
.m03 .scene .mt{position:absolute;left:0;right:0;bottom:28%;height:46%;background:radial-gradient(ellipse 42% 100% at 22% 100%,#8ab89a 0 70%,#0000 71%),radial-gradient(ellipse 36% 80% at 72% 100%,#7aa88a 0 70%,#0000 71%),radial-gradient(ellipse 30% 55% at 100% 100%,#9ac8a8 0 70%,#0000 71%)}
.m03 .rail{position:absolute;left:0;right:0;bottom:22%;height:7px;background:repeating-linear-gradient(90deg,#5a3a1a 0 6px,#0000 6px 14px),linear-gradient(#6a6a6a,#6a6a6a) 0 0/100% 3px no-repeat}
.m03 .plat{position:absolute;left:79%;width:20%;bottom:22%;height:16%;background:linear-gradient(180deg,#e8d6b0,#b09060);border-radius:4px 4px 0 0;box-shadow:inset 0 3px 0 #fff8}
.m03 .plat img{position:absolute;left:50%;bottom:92%;transform:translateX(-50%);width:clamp(40px,13cqw,58px);filter:drop-shadow(0 3px 2px #0005);transition:transform .3s}
.m03 .plat b{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:2px;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(9px,2.8cqw,11px);background:#0a3d40;color:#fff;border-radius:6px;padding:0 5px;white-space:nowrap}
.m03 .stopline{position:absolute;left:86%;bottom:22%;width:2px;height:30%;background:repeating-linear-gradient(180deg,#c8102e 0 4px,#fff 4px 8px)}
.m03 .train{position:absolute;bottom:calc(22% + 6px);left:20%;width:clamp(70px,22cqw,96px);height:clamp(38px,12cqw,52px);transform:translateX(-100%);z-index:2}
.m03 .train::before{content:"";position:absolute;inset:30% 0 10% 0;border-radius:8px 14px 4px 4px;background:linear-gradient(180deg,#c8102e,#8a0a1e);box-shadow:inset 0 3px 0 #ff8a8a}
.m03 .train::after{content:"";position:absolute;left:12%;right:12%;bottom:-6%;height:20%;background:radial-gradient(circle at 20% 50%,#222 0 35%,#0000 38%),radial-gradient(circle at 80% 50%,#222 0 35%,#0000 38%)}
.m03 .train img{position:absolute;left:6%;bottom:42%;width:52%;z-index:1}
.m03 .train .bag{position:absolute;right:4%;top:36%;width:32%;aspect-ratio:1;border-radius:40% 40% 30% 30%;background:#e8d6b0;box-shadow:inset 0 0 0 2px #8a6a3a;z-index:2;display:flex;align-items:center;justify-content:center}
.m03 .train .bag img{position:static;width:80%}
.m03 .train.fast::before{background:linear-gradient(180deg,#ff8a1b,#c8102e)}
.m03 .fly{position:absolute;z-index:5;width:clamp(22px,7cqw,30px);transition:left .6s ease-in,bottom .6s ease-in,opacity .6s}
.m03 .read{position:absolute;left:8px;top:4px;font-family:"Dela Gothic One";font-size:clamp(18px,6cqw,26px);color:#0a3d40;text-shadow:0 2px 0 #fff8}
.m03 .read small{display:block;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:clamp(10px,3cqw,12px)}
.m03 .read .f{color:#c8102e}
.m03 .zoom{position:relative;flex:none;height:26px;margin:0 6px;border-radius:6px;background:#0a3d40;overflow:hidden}
.m03 .zoom .ok{position:absolute;top:0;bottom:0;left:calc((98 - 80)/30*100%);width:calc(4/30*100%);background:#7fe0a6aa}
.m03 .zoom .ln{position:absolute;top:0;bottom:0;left:calc(20/30*100%);width:2px;background:#fff}
.m03 .zoom .mk{position:absolute;top:3px;bottom:3px;width:6px;margin-left:-3px;border-radius:3px;background:#ffd23f;box-shadow:0 0 6px #ffd23f}
.m03 .zoom span{position:absolute;top:50%;transform:translateY(-50%);font-weight:800;font-size:10px;color:#bfe3c0}
.m03 .log{flex:none;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px 6px 6px}
.m03 .log div{border-radius:8px;background:#fff8ea;box-shadow:0 2px 0 #0a3d4055;padding:2px 4px;text-align:center;font-weight:800;font-size:clamp(9px,2.7cqw,11px);line-height:1.25;min-height:34px}
.m03 .log b{display:block;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(10px,3cqw,12px)}
.m03 .log .g2{background:#c8f5d8}.m03 .log .g1{background:#fff1b8}.m03 .log .g0{background:#ffd0d8}.m03 .log .now{box-shadow:0 0 0 2px #c8102e}
.m03 .big{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);z-index:6;font-family:"Dela Gothic One";font-size:clamp(22px,8cqw,34px);color:#fff;-webkit-text-stroke:3px #0a3d40;white-space:nowrap;animation:pop .3s}
.m03 .sideBtn.exb.on{background:linear-gradient(180deg,#ffb04a,#e8590c);box-shadow:0 2px 0 #8a2a0a}
@container (max-height:300px){.m03 .log div{min-height:28px}.m03 .read{font-size:16px}}
`);
const q=x=>st.querySelector(x);
function msg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
const sum=()=>res.reduce((a,b)=>a+b.pt,0);
function render(){
  st.innerHTML=''; phase='idle'; res=[]; ex=M.EX; hold=false;
  const m=h(`<div class="machine m03"></div>`);
  crs=courseBar(V2.MPRICES,{note:p=>'満点'+fmt(PAY(p,8)),pays:p=>`<span>5点で元返し <b>${fmt(p)}</b></span><span class="gd">8点 ${fmt(PAY(p,8))}</span><span class="ls">0点 0</span>`});
  m.append(crs.el,crs.info);
  m.insertAdjacentHTML('beforeend',cabinet('t-pier',`<div class="screen"><div class="paper">
    <div class="hud"><span>区間 <b data-sc>1</b>/3</span><span><b data-pt>0</b>点</span><span>急行 <span class="exg" data-ex>${'<i></i>'.repeat(8)}</span></span></div>
    <div class="scene"><div class="mt"></div><div class="rail"></div><div class="stopline"></div>
      <div class="plat"><img data-face src="${IMG(FACE[0])}"><b data-stn>${STN[0]}</b></div>
      <div class="train" data-tr><img src="${IMG('t03')}"><span class="bag"><img data-bag src="${IMG(FACE[0])}"></span></div>
      <div class="read" data-rd>あと 100m<small>締切 ${M.DL[0]}秒</small></div></div>
    <div class="zoom"><div class="ok"></div><div class="ln"></div><span style="left:3px">80m</span><span style="right:3px">110m</span><div class="mk" data-mk style="left:0"></div></div>
    <div class="log" data-log>${STN.map((n,i)=>`<div><b>${n}</b>締切${M.DL[i]}秒</div>`).join('')}</div>
  </div></div>`));
  m.insertAdjacentHTML('beforeend',`<div class="msg" data-msg>BETを選んで 発車する</div>
    <div class="controls"><button class="sideBtn" data-how>あそびかた<small data-best></small></button><button class="bigBtn" data-go><img src="${IMG('t28')}"><span>発車</span></button><button class="sideBtn exb" data-xb disabled>急行<small>長押し</small></button></div>`);
  st.appendChild(m);
  drawEx();
  q('[data-go]').onclick=()=>{ Snd.init(); if(phase==='idle') begin(); else if(phase==='run') stopReq=true; };
  const xb=q('[data-xb]');
  const on=e=>{ e.preventDefault(); if(phase!=='run') return; hold=true; xb.classList.add('on'); }, off=()=>{ hold=false; xb.classList.remove('on'); };
  xb.addEventListener('pointerdown',on); ['pointerup','pointerleave','pointercancel'].forEach(k=>xb.addEventListener(k,off));
  xb.oncontextmenu=e=>e.preventDefault();
  q('[data-how]').onclick=()=>howTo('峠の郵便列車',`駅は3つ、駅と駅の間は<b>100m</b>。普通は毎秒5m、<b>急行ボタンを押している間</b>は毎秒10mで走ります。急行は3区間あわせて<b>8秒</b>まで。<br><b>止める</b>を押すとその場で止まります。駅の前後<b>2m以内</b>なら1点、締切（17秒・18秒・18秒）までに止まればさらに1点。普通だけだと20秒かかるので、締切には急行が要ります。<br>各区間の前に<b>自動</b>（1点確実、急行を使わない）か<b>手動</b>（0〜2点）を選びます。3駅とも手動で2m以内に止め、急行を<b>1秒以上残す</b>と追加2点で最大8点。<br>得点は、0点0%・1点20%・2点45%・3点70%・4点85%・<b>5点100%</b>・6点110%・7点120%・<b>8点140%</b>の率でBETにかけて払い戻し。`);
  best();
}
function best(){ q('[data-best]').textContent=`さいこう ${rec(ID,'pt')?rec(ID,'pt')+'点':'まだ'}`; }
function drawEx(){ q('[data-ex]').querySelectorAll('i').forEach((e,k)=>e.style.setProperty('--f',Math.max(0,Math.min(1,ex-k))*100+'%')); }
const X=p=>20+Math.max(-10,Math.min(112,p))/100*66;
function place(pos,t,i){
  q('[data-tr]').style.left=X(pos)+'%';
  const mk=q('[data-mk]'); mk.style.left=Math.max(0,Math.min(100,(pos-80)/30*100))+'%';
  const left=M.LEN-pos;
  q('[data-rd]').innerHTML=`${left>=0?'あと '+left.toFixed(1):'過ぎた '+(-left).toFixed(1)}m<small><span class="${t>M.DL[i]?'f':''}">${t.toFixed(1)}秒</span>／締切 ${M.DL[i]}秒</small>`;
}
function setStation(i){
  q('[data-sc]').textContent=i+1; q('[data-face]').src=IMG(FACE[i]); q('[data-face]').style.transform=''; q('[data-bag]').src=IMG(FACE[i]); q('[data-stn]').textContent=STN[i];
  q('[data-log]').querySelectorAll('div').forEach((e,k)=>e.classList.toggle('now',k===i));
  place(0,0,i);
}
async function begin(){
  const bet=crs.get(); if(!TI.begin(ID,bet)){ msg('あんこが足りないよ'); return; }
  busy=true; crs.lock(true); res=[]; ex=M.EX; drawEx(); TI.S.pend.t0=Date.now();
  q('[data-go]').disabled=true;
  for(let i=0;i<3;i++){ if(!st.isConnected) return; await section(i); }
  if(!st.isConnected) return;
  const total=M.total(res,ex);
  if(total>sum()){ q('.scene').insertAdjacentHTML('beforeend',`<div class="big">3駅ぴたり＋2点</div>`); Snd.big(); await sleep(1300); q('.big')?.remove(); }
  settle(total);
}
async function section(i){
  setStation(i); phase='choose';
  const bet=TI.S.pend.bet, pt=sum(), y=p=>fmt(PAY(bet,p));
  const allMan=res.every(r=>r.mode==='man'&&r.ok);
  const v=await askRisk(`${STN[i]}まで、止め方は？`,[
    ['今確保できる額',`${pt}点 ${y(pt)}`],
    ['自動で止める',`${pt+1}点 ${y(pt+1)}（急行を使わない）`],
    ['手動で締切内',`${pt+2}点 ${y(pt+2)}`],
    ['手動で失敗',`${pt}点 ${y(pt)}`],
    ...(i===2&&allMan&&res.length===2?[['3駅ぴたり',`急行が1秒残れば さらに＋2点`]]:[]),
    ['急行の残り',`${ex.toFixed(1)}秒（締切に要るのは${M.needEx(i)}秒）`]],
    [{label:'自動 1点',value:'auto',cls:'mint'},{label:'手動 0〜2点',value:'man'}]);
  if(!st.isConnected) return;
  if(v==='auto') return autoRun(i);
  return manualRun(i);
}
async function autoRun(i){
  phase='auto'; msg('自動運転。駅でぴたり止まる'); Snd.tone(220,.3,'triangle',.05);
  const t0=performance.now(), dur=2200;
  await new Promise(ok=>{ const f=n=>{ if(!st.isConnected) return ok(); const k=Math.max(0,Math.min(1,(n-t0)/dur)), e=1-(1-k)*(1-k);
    place(e*100,e*20,i); if(k<1) raf=requestAnimationFrame(f); else ok(); }; raf=requestAnimationFrame(f); });
  const r={mode:'auto',ok:true,pt:1,err:0,t:20}; res.push(r); await arrive(i,r);
}
async function manualRun(i){
  phase='count'; q('[data-xb]').disabled=false; q('[data-go]').disabled=false; q('[data-go] span').textContent='止める';
  for(const k of ['3','2','1']){ msg(`手動運転 ${k}`,true); Snd.tick(); await sleep(450); if(!st.isConnected) return; }
  msg('出発！ 急行は長押し、駅で止める',true); Snd.reach();
  phase='run'; stopReq=false; let pos=0,t=0,last=performance.now();
  const r=await new Promise(ok=>{ const f=n=>{ if(!st.isConnected) return ok(null);
    const dt=Math.max(0,Math.min(.05,(n-last)/1000)); last=Math.max(last,n);
    if(stopReq){ return ok({stop:true,pos,t}); }
    const fast=hold&&ex>0; let v=M.V;
    if(fast){ const use=Math.min(ex,dt); ex-=use; v=M.V+(M.VX-M.V)*(use/dt||0); }
    pos+=v*dt; t+=dt; drawEx(); q('[data-tr]').classList.toggle('fast',fast);
    place(pos,t,i);
    if(t>=M.SEC||pos>=M.LEN+12) return ok({stop:false,pos,t});
    raf=requestAnimationFrame(f); }; raf=requestAnimationFrame(f); });
  phase='arrive'; hold=false; q('[data-xb]').classList.remove('on'); q('[data-xb]').disabled=true; q('[data-go]').disabled=true; q('[data-tr]').classList.remove('fast');
  if(!r) return;
  let out;
  if(!r.stop){ out={mode:'man',ok:false,pt:0,err:r.pos-M.LEN,t:r.t,miss:true}; }
  else { const j=M.judge(i,r.pos,r.t); out={mode:'man',ok:j.ok,pt:j.pt,err:j.err,t:r.t}; }
  res.push(out); await arrive(i,out);
}
async function arrive(i,r){
  const face=q('[data-face]'), cell=q('[data-log]').children[i];
  const e=r.err, et=(e>=0?'+':'')+e.toFixed(1)+'m';
  cell.className='g'+r.pt;
  cell.innerHTML=r.mode==='auto'?`<b>${STN[i]}</b>自動 1点`:r.miss?`<b>${STN[i]}</b>止め損ね 0点`:`<b>${STN[i]}</b>${et} ${r.t.toFixed(1)}秒<br>${r.pt}点${r.ok&&r.mode==='man'?`・${(M.SEC-r.t).toFixed(1)}秒短縮`:''}`;
  q('[data-pt]').textContent=sum();
  if(r.ok){
    const tr=q('[data-tr]'), sc=q('.scene'), a=tr.getBoundingClientRect(), b=sc.getBoundingClientRect(), f=face.getBoundingClientRect();
    const fly=h(`<img class="fly" src="${IMG(FACE[i])}" style="left:${a.right-b.left-30}px;bottom:${b.bottom-a.top-10}px">`); sc.appendChild(fly);
    await sleep(30); fly.style.left=(f.left-b.left+f.width/2-12)+'px'; fly.style.bottom=(b.bottom-f.top-10)+'px'; fly.style.opacity='.2';
    await sleep(600); fly.remove();
    face.src=IMG(r.pt>=2?'t08':'t02'); face.style.transform='translateX(-50%) scale(1.15)';
    r.pt>=2?Snd.win():Snd.coin(); const p=centerOf(face); burst(p.x,p.y,r.pt>=2?12:6);
    msg(r.mode==='auto'?'自動で到着 1点':r.pt>=2?`ぴたり ${et}、締切内で2点`:`${et}で停車、締切を過ぎて1点`,true);
  } else { face.src=IMG('t15'); Snd.lose(); msg(r.miss?'止め損ねた。次の駅へ':`${et}ずれた。2m以内に止まらず0点`); }
  await sleep(1300);
}
function settle(pt){
  phase='done';
  const bet=TI.S.pend.bet, pay=PAY(bet,pt);
  setRec(ID,'pt',pt);
  TI.finish(ID,bet,pay,{skill:pt>=5,sec:Math.round((Date.now()-(TI.S.pend.t0||Date.now()))/1000)});
  busy=false; crs.lock(false); best(); phase='idle';
  q('[data-go]').disabled=false; q('[data-go] span').textContent='発車';
  if(pay>=bet*1.2) celebrate(pay,bet/3,q('.scene'));
  const tip=pt>=8?'満点。急行を3・2・2秒だけ使うと、締切に間に合って1秒残ります。':
    pt>=5?'締切に間に合わせるには、急行が1駅目で3秒、2・3駅目で2秒ずつ要ります。使いすぎると最後の駅で足りません。':
    '止めるボタンを押すとその場で止まります。急行中は1秒で10m進むので、止める前に急行を離すと合わせやすくなります。';
  TI.result(st,{bet,pay,tip,title:`${pt}点`,face:pt>=8?'t08':pt>=5?'t02':'t15',again:()=>render()});
}
TI.add({id:ID,no:'M03',area:'M',name:'峠の郵便列車',img:'t03',sec:70,kind:'skill',prices:V2.MPRICES,maxPay:700,
  mount(x){ st=x; busy=false; render(); },
  unmount(){ cancelAnimationFrame(raf); busy=false; },
  busy:()=>busy,
});
})();
