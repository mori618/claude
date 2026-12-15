/* M02 地下街の停電を救え（統合仕様書2.3 第04章）
   楽しさ：崩れた配線を回して電気を四隅の店へ通す。回すたびに電気の流れが変わり、通っていた店が消えることもある。
   3軒点いたら「6点で終えるか、4軒目を狙うか」。8手以内に全店で9点。得点を BET に対する率で精算。 */
(function(){
const M=V2M.M02, ID='M02', PAY=(b,p)=>V2M.pay(ID,b,p);
const NAMES=['たい焼き','甘味処','古本','花屋'], SLEEP='t13', AWAKE=['t11','t04','t12','t02'];
let st,crs,busy=false,s=null,timer=0,left=60,phase='idle',asked3=false,ang=null;
v2css('m02Css',`
.m02 .paper{display:flex;flex-direction:column;background:radial-gradient(120% 80% at 50% 50%,#2a2640 0%,#14111f 70%,#0b0914 100%);color:#ffe9d6}
.m02 .hud{display:flex;justify-content:space-between;align-items:center;padding:5px 8px 0;font-family:"Dela Gothic One";font-size:clamp(11px,3.3cqw,14px);flex:none}
.m02 .hud b{font-weight:400;color:#ffd23f}.m02 .hud .tm b{color:#ff8a6b}
.m02 .bwrap{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:4px}
.m02 .board{width:min(94cqw,calc(100cqh - 62px));aspect-ratio:1;display:grid;grid-template:repeat(5,1fr)/repeat(5,1fr);gap:2px;padding:3px;border-radius:10px;
  background:#07060c;box-shadow:inset 0 0 0 2px #4a3a6a,0 0 18px #0008}
.m02 .cell{position:relative;border:none;padding:0;border-radius:5px;background:linear-gradient(160deg,#3a3450,#26213a);box-shadow:inset 0 0 0 1px #ffffff14;overflow:visible}
.m02 .cell svg{position:absolute;inset:0;width:100%;height:100%;transition:transform .18s ease-out}
.m02 .cell svg .o{stroke:#5a4a3a;stroke-width:26;stroke-linecap:round}
.m02 .cell svg .i{stroke:#8a7a6a;stroke-width:10;stroke-linecap:round}
.m02 .cell svg circle{fill:#8a7a6a}
.m02 .cell.on{background:linear-gradient(160deg,#4a3a20,#2e2412)}
.m02 .cell.on svg .o{stroke:#8a4b0f}.m02 .cell.on svg .i{stroke:#ffd23f;filter:drop-shadow(0 0 3px #ffb000)}.m02 .cell.on svg circle{fill:#ffd23f}
.m02 .cell.c{background:radial-gradient(circle,#ffe58a 0 34%,#c8102e 36% 44%,#3a1a10 46%)}
.m02 .cell.c b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(11px,3.4cqw,15px);color:#6d0a1e;z-index:2}
.m02 .cell.s{background:linear-gradient(180deg,#2a2438,#1a1626);box-shadow:inset 0 0 0 2px #4a3a6a}
.m02 .cell.s img{position:absolute;left:8%;top:4%;width:84%;filter:grayscale(.7) brightness(.55);transition:filter .3s,transform .3s;z-index:2}
.m02 .cell.s small{position:absolute;left:0;right:0;bottom:1px;text-align:center;font-weight:800;font-size:clamp(8px,2.4cqw,10px);color:#bfb0d0;z-index:3;white-space:nowrap}
.m02 .cell.s.on{background:radial-gradient(circle at 50% 45%,#fff4b8 0 30%,#ffc23a 60%,#c8102e);box-shadow:0 0 12px #ffd23f}
.m02 .cell.s.on img{filter:none;transform:scale(1.08)}.m02 .cell.s.on small{color:#6d0a1e}
.m02 .cell.s i{position:absolute;right:-3px;top:-3px;z-index:4;min-width:17px;height:17px;border-radius:9px;background:#c8102e;color:#fff;font-style:normal;font-family:"Dela Gothic One";font-size:10px;display:flex;align-items:center;justify-content:center;padding:0 3px}
.m02 .cell .brk{position:absolute;z-index:5;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:#ff3b5c;box-shadow:0 0 0 2px #fff,0 0 10px #ff3b5c;animation:m02b .7s infinite alternate;pointer-events:none}
@keyframes m02b{to{transform:scale(.6);opacity:.6}}
.m02 .cell.zap{animation:m02z .35s}
@keyframes m02z{50%{box-shadow:0 0 0 2px #ffd23f,0 0 16px #ffd23f}}
.m02 .plan{flex:none;display:flex;gap:4px 10px;justify-content:center;flex-wrap:wrap;padding:4px 6px;background:#07060c;font-weight:800;font-size:clamp(10px,3cqw,12px);min-height:24px}
.m02 .plan span{white-space:nowrap}.m02 .plan .k{color:#7fe0a6}.m02 .plan .g{color:#ffd23f}.m02 .plan .x{color:#ff9db0}
.m02 .board.idle .cell:not(.c):not(.s){opacity:.45}
`);
const q=x=>st.querySelector(x);
function msg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
const LINE={1:'50,50 50,0',2:'50,50 100,50',4:'50,50 50,100',8:'50,50 0,50'};
function pipeSvg(base){ const ds=[1,2,4,8].filter(d=>base&d);
  return `<svg viewBox="0 0 100 100">${ds.map(d=>`<polyline class="o" points="${LINE[d]}"/>`).join('')}${ds.map(d=>`<polyline class="i" points="${LINE[d]}"/>`).join('')}<circle cx="50" cy="50" r="9"/></svg>`; }
function render(){
  st.innerHTML=''; phase='idle'; s=null; asked3=false;
  const m=h(`<div class="machine m02"></div>`);
  crs=courseBar(V2.MPRICES,{note:p=>'満点'+fmt(PAY(p,9)),pays:p=>`<span>6点で元返し <b>${fmt(p)}</b></span><span class="gd">9点 ${fmt(PAY(p,9))}</span><span class="ls">0点 0</span>`});
  m.append(crs.el,crs.info);
  m.insertAdjacentHTML('beforeend',cabinet('t-jp',`<div class="screen"><div class="paper">
    <div class="hud"><span>回転 <b data-tp>0</b>/12</span><span><b data-pt>0</b>点</span><span class="tm">残り <b data-tm>60</b>秒</span></div>
    <div class="bwrap"><div class="board idle" data-bd></div></div>
    <div class="plan" data-plan>中央の電源から、四隅の店へ電気を通す</div>
  </div></div>`));
  m.insertAdjacentHTML('beforeend',`<div class="msg" data-msg>BETを選んで 点検をはじめる</div>
    <div class="controls"><button class="sideBtn" data-how>あそびかた<small data-best></small></button><button class="bigBtn" data-go><img src="${IMG('t28')}"><span>はじめる</span></button><button class="sideBtn" data-tl disabled>手数<small data-tl2>8手以内で全店＋1</small></button></div>`);
  st.appendChild(m);
  drawIdle();
  let t0=0; q('[data-go]').onclick=()=>{ Snd.init(); if(phase==='idle'){ t0=Date.now(); begin(); } else if(phase==='play'&&Date.now()-t0>900) finishNow(); };
  q('[data-how]').onclick=()=>howTo('地下街の停電を救え',`まん中の<b>電源</b>から、四隅の<b>4軒の店</b>まで電気を通します。配線のマスを<b>タップすると90度</b>回ります（まん中は動きません）。<br>回せるのは<b>12回まで</b>、時間は60秒。電気が通っている道を回すと、その先の店も消えます。赤い点は、電気がそこで途切れている場所です。<br>点いた店1軒<b>2点</b>、<b>8手以内</b>に4軒とも点けると<b>追加1点</b>で最大9点。<b>確定</b>ボタンでいつでも終えられます。<br>得点は、0点0%・1点10%・2点30%・3点45%・4点65%・5点80%・<b>6点100%</b>・7点110%・8点120%・<b>9点140%</b>の率でBETにかけて払い戻し。`);
  best();
}
function best(){ q('[data-best]').textContent=`さいこう ${rec(ID,'pt')?rec(ID,'pt')+'点':'まだ'}`; }
function drawIdle(){ // 見本：全部つながった盤（遊ぶ前の飾り）
  const bd=q('[data-bd]'); bd.innerHTML='';
  for(let r=0;r<5;r++) for(let c=0;c<5;c++){ const si=M.SHOPS.findIndex(x=>x[0]===r&&x[1]===c);
    if(si>=0) bd.insertAdjacentHTML('beforeend',`<div class="cell s"><img src="${IMG(SLEEP)}"><small>${NAMES[si]}</small></div>`);
    else if(r===2&&c===2) bd.insertAdjacentHTML('beforeend',`<div class="cell c">${pipeSvg(15)}<b>電</b></div>`);
    else bd.insertAdjacentHTML('beforeend',`<div class="cell">${pipeSvg([5,3,10,6][(r*5+c)%4])}</div>`); }
}
function drawBoard(first){
  const bd=q('[data-bd]');
  if(first){ bd.innerHTML=''; bd.classList.remove('idle'); ang=s.g.map(row=>row.map(c=>c.k==='p'?c.r*90:0));
    s.g.forEach((row,r)=>row.forEach((c,cc)=>{
      let e;
      if(c.k==='s') e=h(`<div class="cell s" data-s="${c.i}"><img src="${IMG(SLEEP)}"><small>${NAMES[c.i]}</small></div>`);
      else if(c.k==='c') e=h(`<div class="cell c">${pipeSvg(15)}<b>電</b></div>`);
      else { e=h(`<button class="cell">${pipeSvg(V2M.BASE[c.t])}</button>`); e.onclick=()=>tap(r,cc,e); }
      e.dataset.rc=r+'_'+cc; bd.appendChild(e); })); }
  s.g.forEach((row,r)=>row.forEach((c,cc)=>{ const e=bd.children[r*5+cc]; e.classList.toggle('on',s.on[r][cc]);
    if(c.k==='p') e.querySelector('svg').style.transform=`rotate(${ang[r][cc]}deg)`;
    e.querySelectorAll('.brk').forEach(x=>x.remove()); }));
  s.br.forEach(([r,c,d])=>{ const e=bd.children[r*5+c]; const [x,y]=d===1?[50,2]:d===2?[98,50]:d===4?[50,98]:[2,50];
    e.insertAdjacentHTML('beforeend',`<span class="brk" style="left:${x}%;top:${y}%"></span>`); });
  M.SHOPS.forEach((_,i)=>{ const e=bd.querySelector(`[data-s="${i}"]`); const on=s.lit.includes(i), k=s.order.indexOf(i);
    e.querySelector('img').src=IMG(on?AWAKE[k]||'t02':SLEEP); e.querySelector('i')?.remove(); if(on) e.insertAdjacentHTML('beforeend',`<i>${k+1}番</i>`); });
  const pt=M.score(s); q('[data-pt]').textContent=pt; q('[data-tp]').textContent=s.taps;
  q('[data-tl2]').textContent=s.taps<=8?`あと${8-s.taps}手で全店なら＋1`:`残り${12-s.taps}回`;
  plan();
}
function plan(){
  const bet=TI.S.pend.bet, pt=M.score(s), n=s.lit.length, y=p=>fmt(PAY(bet,p));
  const all=s.taps<8?9:8;
  q('[data-plan]').innerHTML=n===4?`<span class="g">4軒点灯 ${pt}点 ${y(pt)}</span>`:
    `<span class="k">今確定 ${pt}点 ${y(pt)}</span><span class="g">4軒点灯 ${all}点 ${y(all)}</span>${n>=2?`<span class="x">1軒消えると ${pt-2}点 ${y(pt-2)}</span>`:''}`;
}
function begin(){
  const bet=crs.get(); if(!TI.begin(ID,bet)){ msg('あんこが足りないよ'); return; }
  busy=true; crs.lock(true); phase='play'; s=M.fresh(); left=M.SEC; TI.S.pend.t0=Date.now();
  q('[data-go] span').textContent='確定'; q('[data-tm]').textContent=left;
  drawBoard(true); Snd.reach();
  msg('配線をタップして回す。赤い点が途切れた場所',true);
  clearInterval(timer); timer=setInterval(()=>{ if(phase!=='play') return; left--; q('[data-tm]').textContent=left; if(left<=10) Snd.tick(); if(left<=0){ clearInterval(timer); msg('時間切れ'); settle(); } },1000);
}
async function tap(r,c,e){
  if(phase!=='play') return;
  const prev=s.lit.slice(); const res=M.tap(s,r,c); if(!res){ msg('回せるのは12回まで'); return; }
  ang[r][c]+=90; Snd.click();
  drawBoard();
  if(res.lost.length){ Snd.lose(); msg(`${res.lost.map(i=>NAMES[i]).join('・')}の電気が消えた`); }
  const gained=res.now.filter(i=>!prev.includes(i));
  e.classList.remove('zap'); void e.offsetWidth; e.classList.add('zap');
  const n=s.lit.length;
  if(gained.length){ Snd.coin(); gained.forEach(i=>{ const sh=q(`[data-s="${i}"]`); if(sh){ const p=centerOf(sh); burst(p.x,p.y,8); } }); if(n<3) msg(`${gained.map(i=>NAMES[i]).join('・')}が目を覚ました`,true); }
  if(n===4){ phase='done'; clearInterval(timer); Snd.big(); msg(s.taps<=8?`${s.taps}手で全店点灯！ 追加1点`:'全店点灯！',true); await sleep(900); return settle(); }
  if(n===3&&!asked3){ asked3=true; phase='ask';
    const bet=TI.S.pend.bet, pt=M.score(s), all=s.taps<8?9:8;
    const v=await askRisk('3軒に電気が通った',[['今確保できる額',`${pt}点 ${fmt(PAY(bet,pt))}`],['4軒目が点けば',`${all}点 ${fmt(PAY(bet,all))}`],['1軒消えると',`${pt-2}点 ${fmt(PAY(bet,pt-2))}`]],
      [{label:`${pt}点で終える`,value:'stop',cls:'mint'},{label:'4軒目を狙う',value:'go'}]);
    if(!st.isConnected) return;
    if(v==='stop'){ phase='done'; clearInterval(timer); return settle(); }
    phase='play'; msg('4軒目へ。確定でいつでも終えられる',true);
  }
  if(s.taps>=M.MAXT){ phase='done'; clearInterval(timer); msg('12回回した'); await sleep(700); return settle(); }
}
function finishNow(){ if(phase!=='play') return; phase='done'; clearInterval(timer); Snd.click(); settle(); }
async function settle(){
  phase='done';
  const bet=TI.S.pend.bet, pt=M.score(s), pay=PAY(bet,pt);
  setRec(ID,'pt',pt);
  TI.finish(ID,bet,pay,{skill:pt>=6,sec:Math.round((Date.now()-(TI.S.pend.t0||Date.now()))/1000)});
  busy=false; crs.lock(false); best();
  q('[data-go] span').textContent='はじめる';
  if(pay>=bet*1.2) celebrate(pay,bet/3,q('.board'));
  const tip=pt>=9?'満点。8手以内に4軒とも点けました。':
    pt>=8?'4軒点灯。8手以内なら追加1点で満点です。赤い点の隣から直すと手数が減ります。':
    pt>=6?'3軒で元返し。電気の通った道を回すと先の店が消えるので、途切れた赤い点のマスを回します。':
    '赤い点は電気が途切れている場所です。そのマスかすぐ先のマスを回すと、少ない手数で道がつながります。';
  TI.result(st,{bet,pay,tip,title:`${pt}点`,face:pt>=9?'t08':pt>=6?'t02':'t15',again:()=>render()});
}
TI.add({id:ID,no:'M02',area:'M',name:'地下街の停電を救え',img:'t13',sec:60,kind:'skill',prices:V2.MPRICES,maxPay:700,
  mount(x){ st=x; busy=false; render(); },
  unmount(){ clearInterval(timer); busy=false; },
  busy:()=>busy,
});
})();
