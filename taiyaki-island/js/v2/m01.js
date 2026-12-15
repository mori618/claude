/* M01 夜明けの鮮魚便（統合仕様書2.3 第04章）
   楽しさ：燃料5で3つの港を回る航路を組み、期限に間に合わせる。2箱届けたあと「3箱目を売って終えるか、風に賭けて最後まで行くか」を決める。
   得点0〜8を、BETに対する総払出率 0・20・40・60・80・100・110・120・140% で精算。 */
(function(){
const M=V2.M01, ID='M01';
const FACE=['t03','t02','t37'], PXY=[[30,26],[58,66],[88,24]], HOME=[8,78];
let st,crs,busy=false,boxes=[],pick=[],timer=0,left=60,head=false,phase='idle';
v2css('m01Css',`
.m01 .paper{display:flex;flex-direction:column;background:linear-gradient(180deg,#ffd9a0 0%,#a8d8f0 14%,#5aa8e0 60%,#2f7fd0 100%)}
.m01 .hud{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 8px 0;font-family:"Dela Gothic One";font-size:clamp(11px,3.3cqw,14px);color:#0b2552;position:relative;z-index:3}
.m01 .fuel{display:inline-flex;gap:2px;vertical-align:-2px}.m01 .fuel i{width:9px;height:14px;border-radius:3px;background:#ffd23f;box-shadow:inset 0 0 0 1px #8a4b0f}.m01 .fuel i.u{background:#0b255255}.m01 .fuel i.x{background:#ff6b8b}
.m01 .hud .tm b{font-weight:400;color:#c8102e}
.m01 .map{position:relative;flex:1 1 42%;min-height:0}
.m01 .map svg{position:absolute;inset:0;width:100%;height:100%}
.m01 .map svg line{stroke:#ffffffaa;stroke-width:2;stroke-dasharray:5 4}
.m01 .map svg line.r{stroke:#ffd23f;stroke-width:3;stroke-dasharray:none}
.m01 .map .dl{position:absolute;transform:translate(-50%,-50%);font-family:"Dela Gothic One";font-size:11px;color:#fff;background:#0b2552;border-radius:8px;padding:0 5px}
.m01 .port{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;z-index:2}
.m01 .port img{width:clamp(34px,11cqw,50px);filter:drop-shadow(0 3px 2px #0005)}
.m01 .port b{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(10px,3cqw,12px);color:#0b2552;background:#fff8ea;border-radius:7px;padding:0 6px;margin-top:-4px;white-space:nowrap}
.m01 .port.done b{background:#7fe0a6}
.m01 .home b{background:#ffd23f}
.m01 .boat{position:absolute;transform:translate(-50%,-60%);z-index:4;width:clamp(40px,12cqw,56px);height:clamp(26px,8cqw,36px);transition:left .9s ease-in-out,top .9s ease-in-out}
.m01 .boat::before{content:"";position:absolute;left:0;right:0;bottom:0;height:45%;border-radius:0 0 40% 40%;background:#c8102e;box-shadow:inset 0 3px 0 #fff}
.m01 .boat img{position:absolute;left:18%;bottom:30%;width:64%}
.m01 .pop{position:absolute;transform:translate(-50%,-120%);font-family:"Dela Gothic One";font-size:16px;color:var(--gold);-webkit-text-stroke:2px #0b2552;z-index:6;animation:pop .3s}
.m01 .tray{flex:none;display:grid;grid-template-columns:repeat(3,1fr);gap:5px;padding:4px 6px 6px;background:linear-gradient(180deg,#8a5a2a,#5a3a1a);box-shadow:inset 0 3px 0 #b07a40}
.m01 .box{position:relative;height:clamp(46px,13cqh,60px);border:none;border-radius:10px;display:flex;align-items:center;gap:3px;padding:0 4px;background:linear-gradient(180deg,#fff8ea,#f0d6a8);box-shadow:0 3px 0 #3a2a10;text-align:left}
.m01 .box img{width:clamp(26px,8cqw,36px);flex:none}
.m01 .box div{min-width:0;line-height:1.15}
.m01 .box b{display:block;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(11px,3.3cqw,13px);color:#3a2a10}
.m01 .box small{font-weight:800;font-size:clamp(9px,2.8cqw,11px);color:#8a4b0f;white-space:nowrap}
.m01 .box.on{background:linear-gradient(180deg,#fff1b8,#ffc23a);box-shadow:0 3px 0 #8a4b0f,0 0 0 2px #c8102e}
.m01 .box i{position:absolute;right:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#c8102e;color:#fff;font-style:normal;font-family:"Dela Gothic One";font-size:11px;display:flex;align-items:center;justify-content:center}
.m01 .box.gone{opacity:.35}
.m01 .box:disabled{filter:none}
.m01 .plan{flex:none;display:flex;gap:10px;justify-content:center;padding:4px 6px;background:#3a2a10;font-weight:800;font-size:clamp(10px,3cqw,12px);color:#ffe9d6;min-height:24px;flex-wrap:wrap}
.m01 .plan span{white-space:nowrap}.m01 .plan .ok{color:#7fe0a6}.m01 .plan .ng{color:#ffb27a}.m01 .plan .x{color:#ff6b8b}
@container (max-height:300px){.m01 .box{height:36px}.m01 .box img{width:22px}.m01 .box small{font-size:9px}.m01 .port img{width:28px}.m01 .port b{font-size:9px;padding:0 4px}.m01 .map .dl{font-size:9px;padding:0 4px}.m01 .tray{gap:4px;padding:3px 5px 4px}}
.m01 .wind{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);z-index:7;font-family:"Dela Gothic One";font-size:clamp(24px,8cqw,36px);color:#fff;-webkit-text-stroke:3px #0b2552;white-space:nowrap;animation:pop .3s}
`);
const q=s=>st.querySelector(s);
function msg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
const at=p=>p<0?HOME:PXY[p];
function render(){
  st.innerHTML=''; phase='idle'; pick=[]; boxes=[];
  const m=h(`<div class="machine m01"></div>`);
  crs=courseBar(V2.MPRICES,{note:p=>'満点'+fmt(V2.mPay(ID,p,8)),pays:p=>`<span>5点で元返し <b>${fmt(p)}</b></span><span class="gd">8点 ${fmt(V2.mPay(ID,p,8))}</span><span class="ls">0点 0</span>`});
  m.append(crs.el,crs.info);
  const edges=[[-1,0],[-1,1],[-1,2],[0,1],[1,2],[0,2]];
  m.insertAdjacentHTML('beforeend',cabinet('t-port',`<div class="screen"><div class="paper">
    <div class="hud"><span>燃料 <span class="fuel" data-fu>${'<i></i>'.repeat(5)}</span></span><span data-pt>0点</span><span class="tm">残り <b data-tm>60</b>秒</span></div>
    <div class="map">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">${edges.map(([a,b])=>`<line data-e="${a}_${b}" x1="${at(a)[0]}" y1="${at(a)[1]}" x2="${at(b)[0]}" y2="${at(b)[1]}" vector-effect="non-scaling-stroke"/>`).join('')}</svg>
      ${edges.map(([a,b])=>{ const t=(a===-1&&b===2)||(a===0&&b===1)?.28:.5; return `<span class="dl" style="left:${at(a)[0]+(at(b)[0]-at(a)[0])*t}%;top:${at(a)[1]+(at(b)[1]-at(a)[1])*t}%">${M.leg(a,b)}</span>`; }).join('')}
      <div class="port home" style="left:${HOME[0]}%;top:${HOME[1]}%"><img src="${IMG('t28')}"><b>出港地</b></div>
      ${M.PORTS.map((n,i)=>`<div class="port" data-port="${i}" style="left:${PXY[i][0]}%;top:${PXY[i][1]}%"><img src="${IMG(FACE[i])}"><b>${n}</b></div>`).join('')}
      <div class="boat" data-boat style="left:${HOME[0]}%;top:${HOME[1]}%"><img src="${IMG('t04')}"></div>
    </div>
    <div class="plan" data-plan>6箱の中から3箱を、届ける順に選ぶ</div>
    <div class="tray" data-tray>${Array.from({length:6},()=>`<button class="box" disabled><img src="${IMG('t01')}"><div><b>鮮魚</b><small>受ける前</small></div></button>`).join('')}</div>
  </div></div>`));
  m.insertAdjacentHTML('beforeend',`<div class="msg" data-msg>BETを選んで 仕事を受ける</div>
    <div class="controls"><button class="sideBtn" data-how>あそびかた<small data-best></small></button><button class="bigBtn" data-go><img src="${IMG('t28')}"><span>受ける</span></button><button class="sideBtn" data-redo>選び直す<small>箱の順番</small></button></div>`);
  st.appendChild(m);
  q('[data-redo]').disabled=true;
  q('[data-go]').onclick=()=>{ Snd.init(); if(phase==='idle') accept(); else if(phase==='pick') sail(); };
  q('[data-redo]').onclick=()=>{ if(phase!=='pick') return; Snd.click(); pick=[]; drawPick(); };
  q('[data-how]').onclick=()=>howTo('夜明けの鮮魚便',`港は<b>灯台・朝市・離島</b>。6箱から<b>3箱を届ける順</b>に選んで船に積みます（各港に2箱ずつ）。<br>燃料は<b>5</b>。地図の数字が港どうしの距離で、同じ港へ続けて届けるなら0。帰りの燃料はいりません。<br>箱の「期限」は、それまでに使ってよい燃料の量。期限内なら<b>2点</b>、遅れても<b>1点</b>。3港すべてに届けると<b>追加2点</b>で最大8点。<br>2箱届けたところで、3箱目をその場で売って<b>1点</b>で終えるか、最後まで行くかを選べます。最後の航路だけ風が半々で、向かい風なら燃料が1多くかかります。<br>得点は、0点0%・1点20%・2点40%・3点60%・4点80%・<b>5点100%</b>・6点110%・7点120%・<b>8点140%</b>の率でBETにかけて払い戻し。`);
  best();
}
function best(){ q('[data-best]').textContent=`さいこう ${rec(ID,'pt')?rec(ID,'pt')+'点':'まだ'}`; }
function fuelBar(used,extra=0){ q('[data-fu]').innerHTML=Array.from({length:5},(_,i)=>`<i class="${i<used?'u':''}"></i>`).join('')+(used+extra>5?'<i class="x"></i>':''); }
function accept(){
  const bet=crs.get(); if(!TI.begin(ID,bet)){ msg('あんこが足りないよ'); return; }
  busy=true; crs.lock(true); phase='pick'; boxes=M.boxes(); head=Math.random()<.5; pick=[]; left=60; TI.S.pend.t0=Date.now();
  q('[data-redo]').disabled=false; q('[data-go] span').textContent='出港';
  const tray=q('[data-tray]'); tray.innerHTML='';
  boxes.forEach(b=>{ const e=h(`<button class="box" data-b="${b.id}"><img src="${IMG(FACE[b.port])}"><div><b>${M.PORTS[b.port]}行き</b><small>期限 燃料${b.dl}</small></div></button>`);
    e.onclick=()=>{ if(phase!=='pick') return; Snd.click(); const i=pick.indexOf(b); if(i>=0) pick.splice(i,1); else if(pick.length<3) pick.push(b); drawPick(); }; tray.appendChild(e); });
  drawPick(); msg('3箱を届ける順に選ぶ。60秒',true);
  clearInterval(timer); timer=setInterval(()=>{ if(phase!=='pick'){ return; } left--; q('[data-tm]').textContent=left; if(left<=10) Snd.tick(); if(left<=0){ clearInterval(timer); timeUp(); } },1000);
}
function drawPick(){
  q('[data-tray]').querySelectorAll('.box').forEach(e=>{ const b=boxes[+e.dataset.b], i=pick.indexOf(b); e.classList.toggle('on',i>=0); e.querySelector('i')?.remove(); if(i>=0) e.insertAdjacentHTML('beforeend',`<i>${i+1}</i>`); });
  q('svg').querySelectorAll('line').forEach(l=>l.classList.remove('r'));
  let a=-1; pick.forEach(b=>{ const l=q(`[data-e="${Math.min(a,b.port)}_${Math.max(a,b.port)}"]`); if(l&&a!==b.port) l.classList.add('r'); a=b.port; });
  const p=M.plan(pick); fuelBar(p.fuel);
  const pl=q('[data-plan]');
  if(!pick.length){ pl.textContent='6箱の中から3箱を、届ける順に選ぶ'; }
  else pl.innerHTML='<span>着く燃料/期限</span>'+pick.map((b,i)=>`<span class="${p.arr[i]<=b.dl?'ok':'ng'}">${i+1}.${M.PORTS[b.port]} ${p.arr[i]}/${b.dl}${p.arr[i]<=b.dl?'':' 遅れ'}</span>`).join('')+(p.fuel>M.FUEL?'<span class="x">燃料が足りない</span>':'');
  const ok=M.canSail(pick); q('[data-go]').disabled=!ok;
  if(pick.length===3) msg(ok?(new Set(pick.map(b=>b.port)).size===3?'3港めぐり。追い風なら追加2点':'この順で出港できます'):'燃料5を超える航路は選べない',ok);
}
async function timeUp(){
  if(M.canSail(pick)){ msg('時間切れ。この順で出港',true); return sail(); }
  phase='done'; msg('時間切れ。荷が決まらなかった'); Snd.lose(); await settle(0,'60秒のうちに3箱を選んで出港します。灯台→朝市→離島の順なら燃料4で3港を回れます。');
}
async function boatTo(p){ const [x,y]=at(p); const b=q('[data-boat]'); b.style.left=x+'%'; b.style.top=y+'%'; Snd.tone(200,.4,'triangle',.05,0,1.3); await sleep(1000); }
function popAt(p,t){ const [x,y]=at(p); q('.map').insertAdjacentHTML('beforeend',`<div class="pop" style="left:${x}%;top:${y}%">${t}</div>`); setTimeout(()=>q('.pop')?.remove(),1200); }
async function sail(){
  if(phase!=='pick'||!M.canSail(pick)) return;
  clearInterval(timer); phase='sail'; q('[data-go]').disabled=true; q('[data-redo]').disabled=true; Snd.click();
  q('[data-tray]').querySelectorAll('.box').forEach(e=>{ if(!e.classList.contains('on')) e.classList.add('gone'); });
  const bet=TI.S.pend.bet, p=M.plan(pick); let pt=0;
  for(let i=0;i<2;i++){ msg(`${M.PORTS[pick[i].port]}へ`); await boatTo(pick[i].port); if(!st.isConnected) return;
    const g=p.arr[i]<=pick[i].dl?2:1; pt+=g; fuelBar(p.arr[i]); q(`[data-port="${pick[i].port}"]`).classList.add('done'); popAt(pick[i].port,g===2?'＋2 期限内':'＋1 遅れ'); Snd.coin(); q('[data-pt]').textContent=pt+'点'; await sleep(700); }
  // 3箱目をどうするか
  const sell=M.scoreSell(pick), tail=M.scoreSail(pick,false), hd=M.scoreSail(pick,true);
  const y=n=>fmt(V2.mPay(ID,bet,n));
  phase='choice';
  const v=await ask({title:'3箱目をどうする？',face:FACE[pick[2].port],
    body:`今ここで売って終える　${sell}点 → ${y(sell)}\n追い風（半々）　${tail.pt}点 → ${y(tail.pt)}\n向かい風（半々）　${hd.pt}点 → ${y(hd.pt)}${hd.lost?'（燃料切れで3箱目と追加点なし）':''}`,
    buttons:[{label:`売って終える ${y(sell)}`,value:'sell',cls:'mint'},{label:'航海を続ける',value:'go'}]});
  if(!st.isConnected) return;
  let fin;
  if(v==='sell'){ fin=sell; popAt(pick[1].port,'＋1 現地で売った'); Snd.coin(); }
  else {
    q('.paper').insertAdjacentHTML('beforeend',`<div class="wind">${head?'向かい風…':'追い風！'}</div>`); head?Snd.lose():Snd.reach(); await sleep(1100); q('.wind')?.remove();
    const r=M.scoreSail(pick,head); fuelBar(Math.min(5,r.fuel),r.lost?1:0);
    if(r.lost){ msg('燃料が足りず、3箱目は届かなかった'); await sleep(900); }
    else { await boatTo(pick[2].port); const g=r.arr[2]<=pick[2].dl?2:1; q(`[data-port="${pick[2].port}"]`).classList.add('done'); popAt(pick[2].port,(g===2?'＋2':'＋1')+(new Set(pick.map(b=>b.port)).size===3?' 3港めぐり＋2':'')); Snd.coin(); await sleep(800); }
    fin=r.pt;
  }
  q('[data-pt]').textContent=fin+'点';
  const tip=fin>=8?'満点。灯台→朝市→離島は燃料4なので、向かい風でもぎりぎり届きます。':
    fin>=6?'3港を回ると追加2点。期限の短い箱を先に届ける順を探すと満点に近づきます。':
    '期限内なら2点、遅れると1点。期限の短い箱を近い港から届け、3港を回ると追加2点です。';
  await settle(fin,tip);
}
async function settle(pt,tip){
  const bet=TI.S.pend.bet, pay=V2.mPay(ID,bet,pt);
  setRec(ID,'pt',pt);
  TI.finish(ID,bet,pay,{skill:pt>=5,sec:Math.round((Date.now()-(TI.S.pend.t0||Date.now()))/1000)});
  phase='idle'; busy=false; crs.lock(false); best();
  q('[data-go] span').textContent='受ける'; q('[data-go]').disabled=false;
  if(pay>=bet*1.2) celebrate(pay,bet/3,q('.map'));
  TI.result(st,{bet,pay,tip,title:`${pt}点`,face:pt>=8?'t08':pt>=5?'t02':'t15',again:()=>render()});
}
TI.add({id:ID,no:'M01',area:'M',name:'夜明けの鮮魚便',img:'t37',sec:60,kind:'skill',prices:V2.MPRICES,maxPay:700,
  mount(s){ st=s; busy=false; render(); },
  unmount(){ clearInterval(timer); busy=false; },
  busy:()=>busy,
});
})();
