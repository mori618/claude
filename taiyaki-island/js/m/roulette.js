/* カジノ：たい焼きルーレット（0が1つのヨーロッパ式）
   楽しさ：好きなマスにチップを散らして、玉がゆっくりになっていく数秒をディーラーと見守る。
   1つの数を当てると36倍で、画面いっぱいのお祝い。きまりは js/logic/roulette.js */
(function(){
let st,bet,busy=false,bets={},rot=0,hist=[],streak=0;
const DEAL={idle:'t30',joy:'t24',sad:'t31',ree:'t29',shock:'t14'};
const {ORDER,col,OUT}=RL;
function wheelSvg(){
  const R=100, seg=360/37; let s='';
  ORDER.forEach((n,i)=>{ const a0=(i*seg-seg/2-90)*Math.PI/180, a1=(i*seg+seg/2-90)*Math.PI/180;
    const p=(r,a)=>`${(R+r*Math.cos(a)).toFixed(2)} ${(R+r*Math.sin(a)).toFixed(2)}`;
    const fill={g:'#3f9a3a',r:'#d8304f',k:'#3a1e10'}[col(n)];
    s+=`<path d="M${p(60,a0)} L${p(96,a0)} A96 96 0 0 1 ${p(96,a1)} L${p(60,a1)} A60 60 0 0 0 ${p(60,a0)}Z" fill="${fill}" stroke="#e9c46a" stroke-width=".8"/>`;
    const am=(i*seg-90)*Math.PI/180, tx=R+84*Math.cos(am), ty=R+84*Math.sin(am);
    s+=`<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" transform="rotate(${i*seg} ${tx.toFixed(1)} ${ty.toFixed(1)})" text-anchor="middle" dominant-baseline="central" font-size="8.5" font-family="Dela Gothic One" fill="#fff">${n}</text>`; });
  return `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="99" fill="#7a4a1e" stroke="#ffd23f" stroke-width="2"/>${s}<circle cx="100" cy="100" r="60" fill="url(#rg)"/><defs><radialGradient id="rg"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#b5743a"/></radialGradient></defs><image href="${IMG('t30')}" x="66" y="66" width="68" height="68"/></svg>`;
}
function css(){ if($('#rlCss')) return; document.head.appendChild(h(`<style id="rlCss">
.rl .felt{display:flex;flex-direction:column;justify-content:space-evenly;gap:6px;padding:8px}
.rl .wtop{display:flex;align-items:center;gap:10px}
.rl .wheel{position:relative;width:min(50cqw,46cqh);aspect-ratio:1;flex:none;filter:drop-shadow(0 8px 10px #0008)}
.rl .wheel .w{position:absolute;inset:0;transition:transform 4.2s cubic-bezier(.12,.6,.15,1)}
.rl .wheel .ball{position:absolute;inset:0;transition:transform 4.2s cubic-bezier(.2,.55,.2,1)}
.rl .wheel .ball img{position:absolute;left:50%;top:9%;width:15%;margin-left:-7.5%;filter:drop-shadow(0 2px 2px #000a)}
.rl .res{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px}
.rl .num{width:min(84px,18cqh);aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:"Dela Gothic One";font-size:min(36px,8cqh);color:#fff;background:#0006;box-shadow:0 0 0 3px var(--gold)}
.rl .num.r{background:#d8304f}.rl .num.k{background:#3a1e10}.rl .num.g{background:#3f9a3a}
.rl .hist{display:flex;gap:3px;flex-wrap:wrap;justify-content:center;max-width:150px}
.rl .hist i{width:20px;height:20px;border-radius:50%;font-style:normal;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;color:#fff}
.rl .hist i.r{background:#d8304f}.rl .hist i.k{background:#3a1e10}.rl .hist i.g{background:#3f9a3a}
.rl .tot{font-size:11px;font-weight:800;color:#ffe9d6}.rl .tot b{font-family:"Dela Gothic One";color:var(--gold);font-size:15px;font-weight:400}
.rl .board{display:grid;grid-template-columns:1.1fr repeat(12,1fr);gap:2px}
.rl .cell{position:relative;height:clamp(26px,6.4cqh,42px);border-radius:4px;display:flex;align-items:center;justify-content:center;font-family:"Dela Gothic One";font-size:11px;color:#fff;cursor:pointer;box-shadow:inset 0 0 0 1px #ffffff40}
.rl .cell.r{background:#d8304f}.rl .cell.k{background:#3a1e10}.rl .cell.g{background:#3f9a3a;grid-row:span 3;height:auto}
.rl .cell.o{background:#0003;font-size:12px}
.rl .outs{display:grid;grid-template-columns:repeat(6,1fr);gap:2px}.rl .outs.d{grid-template-columns:repeat(3,1fr)}
.rl .cell.o.red{background:#d8304f}.rl .cell.o.black{background:#3a1e10}
.rl .cell.o:has(.chip){justify-content:flex-start;padding-left:6px}
.rl .cell.win{box-shadow:inset 0 0 0 2px var(--gold),0 0 10px #ffd23f;z-index:1}
.rl .chip{position:absolute;right:-3px;top:-5px;min-width:18px;height:18px;padding:0 3px;border-radius:9px;background:radial-gradient(circle,#fff1b8,#ffc23a);border:2px dashed #c8102e;color:#6d0a1e;font-size:9px;line-height:14px;font-family:"M PLUS Rounded 1c";font-weight:800;box-shadow:0 2px 2px #0007;pointer-events:none;z-index:2}
.rl .dl{display:flex;align-items:center;gap:4px;width:100%}
.rl .dl img{width:min(44px,10cqh);flex:none;filter:drop-shadow(0 3px 3px #0006)}
.rl .dl .bub{flex:1;background:#fff;color:#5a1e00;border-radius:10px;padding:4px 8px;font-weight:800;font-size:clamp(11px,3.2cqw,13px);line-height:1.3;box-shadow:0 0 0 2px #5a1e00}
.rl .dl.ree img{animation:rlShk .14s linear infinite}.rl .dl.joy img{animation:rlJoy .5s ease-in-out 2}.rl .dl.sad img{transform:rotate(-10deg)}
@keyframes rlShk{50%{transform:translateX(2px) rotate(3deg)}}
@keyframes rlJoy{50%{transform:translateY(-14%) scale(1.08)}}
.rl .num.roll{box-shadow:0 0 0 3px #fff,0 0 14px #ffd23f}
.rl .cell.near{box-shadow:inset 0 0 0 2px #7fd3ff}
.rl .stk{font-family:"Dela Gothic One";font-size:11px;color:#ffd23f;min-height:13px}
</style>`)); }
function say(f,t,a){ q('[data-dface]').src=IMG(DEAL[f]||f); q('[data-dbub]').textContent=t; q('.rl .dl').className='dl'+(a?' '+a:''); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
const short=n=>n>=10000?Math.floor(n/1000)+'k':n>=1000?(n/1000).toFixed(n%1000?1:0)+'k':n;
function render(){
  st.innerHTML='';
  let grid=`<div class="cell g" data-k="n0">0</div>`;
  for(let r=0;r<3;r++) for(let c=0;c<12;c++){ const n=c*3+(3-r); grid+=`<div class="cell ${col(n)}" data-k="n${n}">${n}</div>`; }
  const m=h(`<div class="machine rl">${infoRow()}
    ${cabinet('t-casino',`<div class="screen" style="padding:6px;background:linear-gradient(180deg,#e9c46a,#9a6a10)"><div class="felt">
      <div class="wtop"><div class="wheel"><div class="w">${wheelSvg()}</div><div class="ball"><img src="${IMG('t00')}"></div></div>
        <div class="res"><div class="dl"><img data-dface src="${IMG('t30')}"><div class="bub" data-dbub>いらっしゃい。好きなマスに置いてね</div></div><div class="num" data-num>?</div><div class="stk" data-stk></div><div class="tot">置いたチップ <b data-tot>0</b></div><div class="hist" data-hist></div></div></div>
      <div class="board">${grid}</div>
      <div class="outs d">${OUT.slice(6).map(o=>`<div class="cell o" data-k="${o[0]}">${o[1]}</div>`).join('')}</div>
      <div class="outs">${OUT.slice(0,6).map(o=>`<div class="cell o ${o[0]}" data-k="${o[0]}">${o[1]}</div>`).join('')}</div>
    </div></div>`)}
    <div class="msg" data-msg>盤をタップしてチップを置こう</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t00')}"><span>スピン</span></button><button class="sideBtn" data-clr>クリア<small>チップを戻す</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('roulette',[100,500,1000,5000,10000],100); m.querySelector('[data-betslot]').appendChild(bet.el); bet.onchange=()=>{};
  bet.el.querySelector('small').textContent='チップ';
  if(streak>=2) q('[data-stk]').textContent=`${streak}連勝中`;
  m.querySelectorAll('[data-k]').forEach(c=>c.onclick=()=>place(c.dataset.k));
  m.querySelector('[data-go]').onclick=spin; m.querySelector('[data-clr]').onclick=clear;
  m.querySelector('.wheel .w').style.transform=`rotate(${rot}deg)`;
  // 遊び方は長押しの代わりに、数字の横の?から
  const how=h(`<button class="sideBtn" style="flex:none;width:52px" data-how>?<small>きまり</small></button>`); m.querySelector('.controls').appendChild(how);
  how.onclick=()=>howTo('たい焼きルーレット',`盤のマスをタップすると、BETの額のチップを置けます。何回タップしても、いくつのマスに置いてもOK。<br>スピンすると、たい焼きの玉が止まった数で決まります。<br><table class="payTbl"><tr><td>1つの数（0〜36）</td><td>x36（当たると大当たり演出）</td></tr><tr><td>1〜12・13〜24・25〜36</td><td>x3</td></tr><tr><td>赤・黒／偶数・奇数／1-18・19-36</td><td>x2</td></tr></table>0は赤でも黒でもなく、偶数にも入りません。<br>クリアで置いたチップを全部戻せます。`);
  hist.length&&drawHist(); paint();
}
function drawHist(){ q('[data-hist]').innerHTML=hist.slice(-12).map(n=>`<i class="${col(n)}">${n}</i>`).join(''); }
function paint(){
  st.querySelectorAll('[data-k]').forEach(c=>{ c.querySelector('.chip')?.remove(); const v=bets[c.dataset.k]; if(v) c.appendChild(h(`<span class="chip">${short(v)}</span>`)); });
  const t=Object.values(bets).reduce((a,b)=>a+b,0); q('[data-tot]').textContent=fmt(t); q('[data-bet]').textContent=fmt(t);
}
function place(k){
  if(busy) return; Snd.init(); const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; }
  st.querySelectorAll('.cell.win').forEach(c=>c.classList.remove('win'));
  bets[k]=(bets[k]||0)+b; Snd.coin(); paint(); setMsg('置けたらスピン！');
}
function clear(){ if(busy) return; const t=Object.values(bets).reduce((a,b)=>a+b,0); if(t){ gain(t); Snd.click(); } bets={}; paint(); setMsg('チップを戻しました'); }
async function spin(){
  if(busy) return; Snd.init();
  const t=Object.values(bets).reduce((a,b)=>a+b,0); if(!t){ setMsg('先に盤にチップを置いてね'); say('idle','どこに置く？ 赤か黒なら半分くらい当たるよ'); return; }
  busy=true; ['[data-go]','[data-clr]','[data-how]'].forEach(s=>q(s).disabled=true); bet.el.disabled=true; q('[data-win]').textContent='0';
  st.querySelectorAll('.cell.win,.cell.near').forEach(c=>c.classList.remove('win','near'));
  const {idx,n}=RL.spin(), seg=360/37, straights=Object.keys(bets).filter(k=>k[0]==='n').length;
  // ホイールは右回り、玉は左回り。止まったとき、玉は上の位置で idx のポケットに入る
  rot+=360*4+rand(0,360); const w=q('.wheel .w'), ball=q('.wheel .ball');
  w.style.transition=''; ball.style.transition='';
  w.style.transform=`rotate(${rot}deg)`;
  const ballA=-(360*6)+((rot%360)+idx*seg)%360; ball.style.transition='none'; ball.style.transform='rotate(0deg)'; void ball.offsetWidth;
  ball.style.transition='transform 5.2s cubic-bezier(.2,.55,.2,1)'; w.style.transition='transform 5.2s cubic-bezier(.12,.6,.15,1)'; ball.style.transform=`rotate(${ballA}deg)`;
  const num=q('[data-num]'); num.className='num roll'; setMsg('ノー・モア・ベット！');
  say('idle','ノー・モア・ベット。まわるよ…');
  // 玉が通りすぎるポケットを数字窓に出す。最後はゆっくり idx へ
  const T=30;
  for(let i=0;i<T;i++){ const left=T-1-i, step=Math.ceil(left*left/18)+left; const m=ORDER[((idx-step)%37+37)%37];
    num.textContent=m; num.className='num roll '+col(m); Snd.tick();
    if(i===T-7){ say('ree','ゆっくりになってきた…','ree'); }
    if(i===T-4){ const hot=hotNow(); if(hot) say('ree','そこ！ そのへん…！','ree'); }
    await sleep(55+i*i*.4); }
  Snd.drum(4,120); await sleep(520);
  num.textContent=n; num.className='num '+col(n); Snd.stop();
  hist.push(n); drawHist();
  for(const k of RL.winKeys(n)) st.querySelectorAll(`[data-k="${k}"]`).forEach(c=>c.classList.add('win'));
  const win=RL.payout(bets,n), straight=!!bets['n'+n], near=RL.near(bets,idx);
  if(win>0){ gain(win); q('[data-win]').textContent=fmt(win); streak++;
    if(straight){ flash('#ffd23f'); shake(true); banner(`${n} ストレート！`,'gold'); rain(50); party(3500); q('.cab').classList.add('hot'); setTimeout(()=>q('.cab')&&q('.cab').classList.remove('hot'),2500); say('shock',`${n}ぴったり！ 36倍だよ！`,'joy'); }
    else say('joy',win>t?`${n}！ おめでとう`:`${n}。少しもどってきたね`,'joy');
    celebrate(win,t,q('.wheel')); setMsg(`${n}！ ${fmt(win)} あんこ（同じ置き方でもう一回）`,true);
    const nm=setRec('roulette','max',win), ns=setRec('roulette','streak',streak); if(nm||(ns&&streak>=2)) setTimeout(()=>banner('新記録！','gold small'),1200); }
  else { streak=0; Snd.lose();
    if(near.length){ near.forEach(m=>st.querySelectorAll(`[data-k="n${m}"]`).forEach(c=>c.classList.add('near'))); say('sad',`おしい！ ${near.join('と')}のとなりだった`,'sad'); }
    else say('sad',n===0?'0…ごめんね、ぜんぶいただき':`${n}。つぎはどうする？`,'sad');
    setMsg(`${n}…はずれ（同じ置き方でもう一回）`); }
  q('[data-stk]').textContent=streak>=2?`${streak}連勝中`:'';
  // 同じ置き方でもう一回できるよう、あんこが足りれば置き直す
  const again=Object.values(bets).reduce((a,b)=>a+b,0);
  if(again<=anko()){ setAnko(anko()-again); paint(); } else { bets={}; paint(); }
  ['[data-go]','[data-clr]','[data-how]'].forEach(s=>q(s).disabled=false); bet.el.disabled=false; busy=false;
}
// 今の数字で当たりになるか（演出用）
function hotNow(){ const m=+q('[data-num]').textContent; return RL.payout(bets,m)>0&&!!bets['n'+m]; }
TI.add({id:'roulette',area:'casino',name:'たい焼きルーレット',
  mount(s){ st=s; css(); busy=false; bets={}; render(); },
  unmount(){ const t=Object.values(bets).reduce((a,b)=>a+b,0); if(t) gain(t); bets={}; },
  busy:()=>busy,
});
})();
