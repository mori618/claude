/* M04 深海調査の帰り道（統合仕様書2.3 第04章）
   楽しさ：酸素12で5段の海を潜り、各段で試料を1つ取る。深く潜るほど帰りの酸素が要る。
   浅い所の高い試料を取ると深い所へ行けなくなる配置があり、どこで引き返すかが勝負。最下段だけ半々の化石に賭けられる。 */
(function(){
const M=V2M.M04, ID='M04', PAY=(b,p)=>V2M.pay(ID,b,p);
let st,crs,busy=false,phase='idle',map=null,s=null,timer=0,left=45;
v2css('m04Css',`
.m04 .paper{display:flex;flex-direction:column;background:linear-gradient(180deg,#8fd8ff 0%,#3f9ad8 12%,#1a5fa8 40%,#0b2f6a 70%,#050f2a 100%);color:#e8f6ff}
.m04 .hud{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 26px 0;font-family:"Dela Gothic One";font-size:clamp(11px,3.3cqw,14px);flex:none;color:#0b2552}
.m04 .hud b{font-weight:400;color:#c8102e}
.m04 .sea{position:relative;flex:1;min-height:0;display:grid;grid-template-rows:.8fr repeat(5,1fr);padding:2px 16px 4px 34px}
.m04 .o2{position:absolute;top:2px;bottom:4px;width:8px;display:flex;flex-direction:column-reverse;gap:2px}
.m04 .o2.l{left:3px}.m04 .o2.r{right:4px}
.m04 .o2 i{flex:1;border-radius:4px;background:#7fe8ff;box-shadow:0 0 6px #7fe8ffaa,inset 0 0 0 1px #fff8}
.m04 .o2 i.u{background:#ffffff14;box-shadow:inset 0 0 0 1px #ffffff22}
.m04 .o2 i.need{background:#ff6b8b;box-shadow:0 0 6px #ff6b8baa}
.m04 .o2 i.next{background:#ffd23f;box-shadow:0 0 6px #ffd23faa}
.m04 .surf{position:relative;display:flex;align-items:flex-end;justify-content:center}
.m04 .surf .ship{position:relative;width:34%;height:62%;max-height:30px;border-radius:0 0 40% 40%;background:#c8102e;box-shadow:inset 0 3px 0 #fff}
.m04 .surf .ship b{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(9px,2.8cqw,11px);color:#fff}
.m04 .row{position:relative;display:grid;grid-template-columns:repeat(3,1fr);gap:5px;padding:2px 0;border-top:1px dashed #ffffff26}
.m04 .row>em{position:absolute;left:-23px;top:50%;transform:translateY(-50%);font-style:normal;font-weight:800;font-size:9px;color:#bfe8ff;width:21px;text-align:center}
.m04 .site{position:relative;border:none;border-radius:10px;padding:0 4px;display:flex;align-items:center;justify-content:center;gap:4px;line-height:1.1;
  background:linear-gradient(180deg,#2a6ab0,#163e78);box-shadow:inset 0 0 0 1px #ffffff30;color:#e8f6ff;min-height:0}
.m04 .site b{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(13px,4cqw,17px);color:#ffd23f}
.m04 .site small{display:block;font-weight:800;font-size:clamp(9px,2.7cqw,11px);color:#bfe8ff;white-space:nowrap}
.m04 .site.can{background:linear-gradient(180deg,#3fb0e0,#1a6ab0);box-shadow:0 0 0 2px #7fe8ff,0 3px 0 #0b2552;animation:m04p 1s infinite alternate}
@keyframes m04p{to{box-shadow:0 0 0 2px #fff,0 3px 0 #0b2552}}
.m04 .site.no{opacity:.55;background:repeating-linear-gradient(135deg,#3a1a2a 0 6px,#2a1020 6px 12px)}
.m04 .site.no::after{content:"帰れない";position:absolute;left:50%;bottom:1px;transform:translateX(-50%);font-weight:800;font-size:9px;color:#ff9db0;white-space:nowrap}
.m04 .site.far{opacity:.35}
.m04 .site.took{background:linear-gradient(180deg,#ffe58a,#e0a020);color:#4a2a02}.m04 .site.took b{color:#6d0a1e}.m04 .site.took small{color:#6a4a10}
.m04 .site.fos b::after{content:" 化石";font-size:.7em;color:#ffd9c2}
.m04 .diver{position:absolute;z-index:4;width:clamp(34px,10cqw,46px);transform:translate(-50%,-50%);transition:left .5s ease-in-out,top .5s ease-in-out;filter:drop-shadow(0 0 6px #7fe8ff)}
.m04 .pop{position:absolute;z-index:6;transform:translate(-50%,-120%);font-family:"Dela Gothic One";font-size:17px;color:var(--gold);-webkit-text-stroke:2px #0b2552;animation:pop .3s;pointer-events:none}
.m04 .plan{flex:none;display:flex;gap:4px 10px;justify-content:center;flex-wrap:wrap;padding:4px 6px;background:#050f2a;font-weight:800;font-size:clamp(10px,3cqw,12px);min-height:24px}
.m04 .plan span{white-space:nowrap}.m04 .plan .k{color:#7fe0a6}.m04 .plan .n{color:#ffd23f}.m04 .plan .x{color:#ff9db0}
@container (max-height:300px){.m04 .site small{font-size:8px}.m04 .site b{font-size:12px}}
`);
const q=x=>st.querySelector(x);
function msg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function render(){
  st.innerHTML=''; phase='idle'; map=null; s=M.start();
  const m=h(`<div class="machine m04"></div>`);
  crs=courseBar(V2.MPRICES,{note:p=>'満点'+fmt(PAY(p,11)),pays:p=>`<span>7点で元返し <b>${fmt(p)}</b></span><span class="gd">11点 ${fmt(PAY(p,11))}</span><span class="ls">0点 0</span>`});
  m.append(crs.el,crs.info);
  m.insertAdjacentHTML('beforeend',cabinet('t-port',`<div class="screen"><div class="paper">
    <div class="hud"><span>酸素 <b data-o2>12</b></span><span><b data-pt>0</b>点</span><span>残り <b data-tm>45</b>秒</span></div>
    <div class="sea" data-sea><div class="o2 l" data-o2l></div><div class="o2 r" data-o2r></div>
      <div class="surf"><div class="ship"><b>調査船</b></div></div>
      ${Array.from({length:5},(_,d)=>`<div class="row" data-row="${d}"><em>${(d+1)*10}m</em>${[0,1,2].map(c=>`<button class="site far" data-d="${d}" data-c="${c}" disabled><span><b>?</b><small>酸素 ?</small></span></button>`).join('')}</div>`).join('')}
      <img class="diver" data-dv src="${IMG('t05')}"></div>
    <div class="plan" data-plan>潜って試料を取り、酸素が尽きる前に帰る</div>
  </div></div>`));
  m.insertAdjacentHTML('beforeend',`<div class="msg" data-msg>BETを選んで 潜る</div>
    <div class="controls"><button class="sideBtn" data-how>あそびかた<small data-best></small></button><button class="bigBtn" data-go><img src="${IMG('t28')}"><span>潜る</span></button><button class="sideBtn" data-nx disabled>次の段<small data-nx2>消費＋帰り</small></button></div>`);
  st.appendChild(m);
  let t0=0; q('[data-go]').onclick=()=>{ Snd.init(); if(phase==='idle'){ t0=Date.now(); begin(); } else if(phase==='dive'&&Date.now()-t0>900) surface('return'); };
  q('[data-sea]').addEventListener('click',e=>{ const b=e.target.closest('.site'); if(b&&phase==='dive') dive(+b.dataset.d,+b.dataset.c); });
  q('[data-how]').onclick=()=>howTo('深海調査の帰り道',`上から<b>5段</b>、各段に3つの調査地点。<b>真下か斜め下</b>へ1段ずつ潜り、着いた地点の試料を取ります。<br>酸素は<b>12</b>。各地点に「酸素いくつ使うか」と「何点か」が出ています。帰るには<b>今の深さの段の数と同じ酸素</b>が要り、帰れなくなる地点には潜れません。<br><b>浮上</b>でその場で精算。45秒たつと自動で浮上します。いちばん下の段だけ、試料の代わりに<b>化石</b>（半々で0点か3点）を選べます。最大11点。<br>得点は、0点0%・1点10%・2点25%・3点40%・4点55%・5点70%・6点85%・<b>7点100%</b>・8点105%・9点110%・10点120%・<b>11点140%</b>の率でBETにかけて払い戻し。`);
  best(); drawO2(); requestAnimationFrame(()=>placeDiver());
}
function best(){ q('[data-best]').textContent=`さいこう ${rec(ID,'pt')?rec(ID,'pt')+'点':'まだ'}`; }
function drawO2(nextCost){
  const need=s.depth, k=s.o2;
  const segs=Array.from({length:12},(_,i)=>{ if(i>=k) return 'u'; if(i<need) return 'need'; if(nextCost&&i>=k-nextCost) return 'next'; return ''; });
  const html=segs.map(c=>`<i class="${c}"></i>`).join('');
  q('[data-o2l]').innerHTML=html; q('[data-o2r]').innerHTML=html; q('[data-o2]').textContent=k;
}
function placeDiver(){
  const sea=q('[data-sea]'), dv=q('[data-dv]'), b=sea.getBoundingClientRect();
  let t;
  if(s.depth===0) t=q('.surf .ship'); else t=q(`[data-d="${s.depth-1}"][data-c="${s.col}"]`);
  const r=t.getBoundingClientRect();
  if(s.depth===0){ dv.style.left=(r.left-b.left-dv.offsetWidth*.55)+'px'; dv.style.top=(r.top-b.top+r.height*.25)+'px'; return; }
  dv.style.left=(r.left-b.left+r.width/2)+'px'; dv.style.top=(r.top-b.top+r.height/2)+'px';
}
function drawSites(){
  for(let d=0;d<5;d++) for(let c=0;c<3;c++){ const e=q(`[data-d="${d}"][data-c="${c}"]`), x=map[d][c];
    e.className='site'; e.disabled=true;
    const taken=s.path[d]===c&&d<s.depth;
    e.innerHTML=`<span><b>${x.val}点</b><small>酸素${x.cost}</small></span>`;
    if(taken){ e.classList.add('took'); if(s.fos&&d===4) e.classList.add('fos'); continue; }
    if(phase==='dive'&&d===s.depth&&M.next(s.col).includes(c)){ if(M.canMove(map,s,c)){ e.classList.add('can'); e.disabled=false; } else e.classList.add('no'); }
    else e.classList.add('far'); }
  q('[data-pt]').textContent=s.pt;
  plan();
}
function plan(){
  const bet=TI.S.pend.bet, y=p=>fmt(PAY(bet,p));
  const opts=s.depth<5?M.next(s.col).filter(c=>M.canMove(map,s,c)):[];
  const nx=s.depth<5?M.next(s.col).map(c=>map[s.depth][c]):[];
  let h=`<span class="k">今帰ると ${s.pt}点 ${y(s.pt)}</span>`;
  if(s.depth<5){ if(opts.length) h+=`<span class="n">次の段 消費${Math.min(...opts.map(c=>map[s.depth][c].cost))}〜＋帰り${s.depth+1}</span>`; else h+=`<span class="x">これ以上潜ると帰れない</span>`; }
  q('[data-plan]').innerHTML=h;
  q('[data-nx2]').textContent=s.depth<5&&nx.length?`帰りに酸素${s.depth+1}要る`:'最下段';
}
function begin(){
  const bet=crs.get(); if(!TI.begin(ID,bet)){ msg('あんこが足りないよ'); return; }
  busy=true; crs.lock(true); map=M.fresh(); s=M.start(); s.fos=false; phase='dive'; left=M.SEC; TI.S.pend.t0=Date.now();
  q('[data-go] span').textContent='浮上'; q('[data-tm]').textContent=left;
  drawSites(); drawO2(); placeDiver(); Snd.reach();
  msg('光っている地点をタップして潜る',true);
  clearInterval(timer); timer=setInterval(()=>{ if(phase!=='dive') return; left--; q('[data-tm]').textContent=left; if(left<=10) Snd.tick(); if(left<=0){ clearInterval(timer); surface('time'); } },1000);
}
function pop(el,t){ const sea=q('[data-sea]'), b=sea.getBoundingClientRect(), r=el.getBoundingClientRect();
  const p=h(`<div class="pop" style="left:${r.left-b.left+r.width/2}px;top:${r.top-b.top}px">${t}</div>`); sea.appendChild(p); setTimeout(()=>p.remove(),1100); }
async function dive(d,c){
  if(phase!=='dive'||d!==s.depth||!M.canMove(map,s,c)) return;
  phase='move'; const x=map[d][c];
  M.move(map,s,c); Snd.tone(180,.35,'sine',.05,0,.6);
  drawO2(); placeDiver(); await sleep(520); if(!st.isConnected) return;
  const el=q(`[data-d="${d}"][data-c="${c}"]`);
  if(d===4){ // 最下段：試料か化石か
    phase='ask'; const bet=TI.S.pend.bet, base=s.pt-x.val, y=p=>fmt(PAY(bet,p));
    const v=await askRisk('いちばん下の段に着いた',[['試料を取る',`${base+x.val}点 ${y(base+x.val)}`],['化石が当たり（半々）',`${base+3}点 ${y(base+3)}`],['化石がはずれ（半々）',`${base}点 ${y(base)}`]],
      [{label:`試料 ${x.val}点`,value:'s',cls:'mint'},{label:'化石に賭ける',value:'f'}]);
    if(!st.isConnected) return;
    if(v==='f'){ s.pt=base; s.fos=true; drawSites(); msg('化石を鑑定中…',true); Snd.tick(); await sleep(900); if(!st.isConnected) return;
      const win=Math.random()<.5, g=M.fossil(win); s.pt+=g;
      if(win){ Snd.win(); pop(el,'化石 ＋3'); const p=centerOf(el); burst(p.x,p.y,14); el.querySelector('img')?.remove(); el.insertAdjacentHTML('beforeend',`<img src="${IMG('t42')}" style="width:30%">`); msg('めずらしい化石だった！ ＋3点',true); }
      else { Snd.lose(); pop(el,'ただの石'); msg('ただの石だった。0点'); }
      q('[data-pt]').textContent=s.pt; await sleep(1100); }
    else { Snd.coin(); pop(el,'＋'+x.val); drawSites(); await sleep(700); }
    return surface('bottom');
  }
  Snd.coin(); pop(el,'＋'+x.val); phase='dive'; drawSites(); drawO2();
  const ok=M.next(c).some(cc=>M.canMove(map,s,cc));
  msg(ok?`${(d+1)*10}m。今帰ると${s.pt}点`:'これ以上潜ると帰れない。浮上で精算',true);
}
async function surface(why){
  if(phase==='done') return;
  phase='done'; clearInterval(timer);
  msg(why==='time'?'時間切れ。浮上する':why==='bottom'?'最下段から浮上':'浮上する'); drawSites();
  s.depth=0; placeDiver(); Snd.tone(320,.4,'sine',.05,0,1.6); await sleep(700); if(!st.isConnected) return;
  settle(s.pt);
}
function settle(pt){
  const bet=TI.S.pend.bet, pay=PAY(bet,pt);
  setRec(ID,'pt',pt);
  TI.finish(ID,bet,pay,{skill:pt>=7,sec:Math.round((Date.now()-(TI.S.pend.t0||Date.now()))/1000)});
  busy=false; crs.lock(false); best(); phase='idle';
  q('[data-go] span').textContent='潜る';
  if(pay>=bet*1.2) celebrate(pay,bet/3,q('[data-sea]'));
  const b=M.best(map);
  const tip=pt>=b+3?'化石も当たって最高の結果です。':pt>=b?`この海の帰れる最高は${b}点（化石を除く）。いちばん良い道でした。`:
    `この海の帰れる最高は${b}点（化石を除く）。浅い段の高い試料は酸素を食うので、深い段で取り返せるかを見て選びます。`;
  TI.result(st,{bet,pay,tip,title:`${pt}点`,face:pt>=10?'t08':pt>=7?'t02':'t15',again:()=>render()});
}
TI.add({id:ID,no:'M04',area:'M',name:'深海調査の帰り道',img:'t05',sec:45,kind:'skill',prices:V2.MPRICES,maxPay:700,
  mount(x){ st=x; busy=false; render(); },
  unmount(){ clearInterval(timer); busy=false; },
  busy:()=>busy,
});
})();
