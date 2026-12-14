/* カジノ：たい焼き大小（サイコロ3つ）
   楽しさ：大将がおわんを振って、ふたを上げる一瞬。大・小の手堅い勝負から、合計ぴったりやぞろ目の一発まで。
   ルールは js/logic/sicbo.js（どの賭けも戻り率 94〜98%） */
(function(){
let st,bet,busy=false,bets={},hist=[],streak=0,last=[2,4,5];
const DEAL={idle:'t03',joy:'t04',sad:'t05',ree:'t09',shock:'t14',hmm:'t28'};
const PIPS={1:[[50,50]],2:[[28,28],[72,72]],3:[[25,25],[50,50],[75,75]],4:[[28,28],[72,28],[28,72],[72,72]],5:[[26,26],[74,26],[50,50],[26,74],[74,74]],6:[[28,24],[72,24],[28,50],[72,50],[28,76],[72,76]]};
const dieSvg=n=>`<svg viewBox="0 0 100 100"><rect x="4" y="4" width="92" height="92" rx="20" fill="#fffdf6" stroke="#5a1e00" stroke-width="5"/>${PIPS[n].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${n===1?17:10}" fill="${n===1?'#d8173b':'#2a1406'}"/>`).join('')}</svg>`;
const label=d=>{ const s=SB.sum(d); return SB.isTriple(d)?`${d[0]}のぞろ目`:`${s}・${s>=11?'大':'小'}`; };
function css(){ if($('#sbCss')) return; document.head.appendChild(h(`<style id="sbCss">
.sb .felt{display:flex;flex-direction:column;justify-content:space-evenly;gap:6px;padding:8px}
.sb .tp{display:flex;align-items:center;gap:8px}
.sb .tray{position:relative;width:min(46cqw,40cqh);aspect-ratio:1.15;flex:none}
.sb .plate{position:absolute;left:0;right:0;bottom:0;height:62%;border-radius:50%;background:radial-gradient(ellipse at 50% 40%,#fffdf6,#e8dcc4 60%,#c9a46a);box-shadow:0 5px 0 #5a1e00,0 9px 14px #0008}
.sb .die{position:absolute;width:27%;aspect-ratio:1;transition:left .3s,top .3s,transform .3s;z-index:1}
.sb .die svg{width:100%;height:100%;filter:drop-shadow(0 3px 2px #0005)}
.sb .die.win svg{filter:drop-shadow(0 0 6px #ffd23f) drop-shadow(0 3px 2px #0005)}
.sb .lid{position:absolute;left:4%;right:4%;bottom:14%;height:82%;z-index:2;border-radius:50% 50% 12% 12%/70% 70% 12% 12%;
  background:radial-gradient(ellipse at 35% 25%,#ff8a7a,#c8102e 45%,#6d0a1e);box-shadow:inset 0 -8px 0 #4a0614,0 4px 8px #0007;transition:transform .45s cubic-bezier(.3,1.4,.5,1),opacity .3s;display:flex;align-items:center;justify-content:center}
.sb .lid::before{content:"";position:absolute;top:-9%;left:50%;width:22%;height:16%;margin-left:-11%;border-radius:40% 40% 20% 20%;background:#ffd23f;box-shadow:0 2px 0 #8a4b0f}
.sb .lid img{width:46%;opacity:.95;filter:drop-shadow(0 2px 2px #0006)}
.sb .lid.open{transform:translateY(-62%) rotate(-14deg);opacity:0;pointer-events:none}
.sb .lid.shake{animation:sbShake .1s linear infinite}
@keyframes sbShake{25%{transform:translate(-4px,-3px) rotate(-4deg)}75%{transform:translate(4px,-2px) rotate(4deg)}}
.sb .rs{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px}
.sb .dl{display:flex;align-items:center;gap:4px;width:100%}
.sb .dl img{width:min(44px,10cqh);flex:none;filter:drop-shadow(0 3px 3px #0006)}
.sb .dl .bub{flex:1;background:#fff;color:#5a1e00;border-radius:10px;padding:4px 8px;font-weight:800;font-size:clamp(11px,3.2cqw,13px);line-height:1.3;box-shadow:0 0 0 2px #5a1e00;min-height:2.7em;display:flex;align-items:center}
.sb .dl.ree img{animation:sbShk .14s linear infinite}.sb .dl.joy img{animation:sbJoy .5s ease-in-out 2}.sb .dl.sad img{transform:rotate(-10deg)}
@keyframes sbShk{50%{transform:translateX(2px) rotate(3deg)}}@keyframes sbJoy{50%{transform:translateY(-14%) scale(1.08)}}
.sb .num{font-family:"Dela Gothic One";font-size:min(26px,6.4cqh);color:#fff;text-shadow:0 2px 0 #000;min-height:1.1em;line-height:1.1}
.sb .num.pop{animation:pop .35s}
.sb .hist{display:flex;gap:3px;flex-wrap:wrap;justify-content:center}
.sb .hist i{min-width:20px;height:18px;padding:0 3px;border-radius:9px;font-style:normal;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;color:#fff;background:#3a1e10}
.sb .hist i.big{background:#d8304f}.sb .hist i.tr{background:#ffd23f;color:#6d0a1e}
.sb .tot{font-size:11px;font-weight:800;color:#ffe9d6}.sb .tot b{font-family:"Dela Gothic One";color:var(--gold);font-size:15px;font-weight:400}
.sb .stk{font-family:"Dela Gothic One";font-size:11px;color:#ffd23f;min-height:13px}
.sb .bd{display:grid;gap:2px}
.sb .r1{grid-template-columns:1fr .9fr 1fr}.sb .r2{grid-template-columns:repeat(6,1fr)}.sb .r3{grid-template-columns:repeat(7,1fr)}
.sb .cell{position:relative;height:clamp(28px,6.6cqh,44px);border-radius:5px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:"Dela Gothic One";font-size:12px;color:#fff;cursor:pointer;line-height:1.05;background:#0003;box-shadow:inset 0 0 0 1px #ffffff40}
.sb .cell small{font-family:"M PLUS Rounded 1c";font-weight:800;font-size:9px;opacity:.85}
.sb .cell.big{background:#d8304f;font-size:16px}.sb .cell.small{background:#3a1e10;font-size:16px}
.sb .cell.any{background:linear-gradient(180deg,#ffd23f,#e09a1a);color:#6d0a1e}
.sb .cell .tri{display:flex;gap:1px;width:80%;justify-content:center}.sb .cell .tri svg{width:30%;max-width:12px}
.sb .cell.win{box-shadow:inset 0 0 0 2px var(--gold),0 0 10px #ffd23f;z-index:1;filter:brightness(1.2)}
.sb .chip{position:absolute;right:-7px;top:-9px;min-width:18px;height:18px;padding:0 3px;border-radius:9px;background:radial-gradient(circle,#fff1b8,#ffc23a);border:2px dashed #c8102e;color:#6d0a1e;font-size:9px;line-height:14px;font-family:"M PLUS Rounded 1c";font-weight:800;box-shadow:0 2px 2px #0007;pointer-events:none;z-index:2}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function say(f,t,a){ q('[data-dface]').src=IMG(DEAL[f]||f); q('[data-dbub]').textContent=t; q('.sb .dl').className='dl'+(a?' '+a:''); }
const short=n=>n>=10000?Math.floor(n/1000)+'k':n>=1000?(n/1000).toFixed(n%1000?1:0)+'k':n;
const total=()=>Object.values(bets).reduce((a,b)=>a+b,0);
const mini=n=>`<svg viewBox="0 0 100 100"><rect x="4" y="4" width="92" height="92" rx="18" fill="#fffdf6"/>${PIPS[n].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${n===1?17:12}" fill="${n===1?'#d8173b':'#2a1406'}"/>`).join('')}</svg>`;
function render(){
  st.innerHTML='';
  const tot=Object.keys(SB.TOTAL).map(Number);
  const m=h(`<div class="machine sb">${infoRow()}
    ${cabinet('t-casino',`<div class="screen" style="padding:6px;background:linear-gradient(180deg,#e9c46a,#9a6a10)"><div class="felt">
      <div class="tp"><div class="tray"><div class="plate"></div>${last.map((v,i)=>`<div class="die" data-d="${i}" style="left:${12+i*26}%;top:${i===1?52:44}%">${dieSvg(v)}</div>`).join('')}<div class="lid"><img src="${IMG('t00')}"></div></div>
        <div class="rs"><div class="dl"><img data-dface src="${IMG('t03')}"><div class="bub" data-dbub>大か小か。好きなところに張ってくれ</div></div>
          <div class="num" data-num></div><div class="stk" data-stk></div><div class="tot">張ったチップ <b data-tot>0</b></div><div class="hist" data-hist></div></div></div>
      <div class="bd r1"><div class="cell small" data-k="small">小<small>4〜10 x2</small></div><div class="cell any" data-k="any">ぞろ目<small>どれでも x${SB.ANY}</small></div><div class="cell big" data-k="big">大<small>11〜17 x2</small></div></div>
      <div class="bd r2">${[1,2,3,4,5,6].map(n=>`<div class="cell" data-k="t${n}"><span class="tri">${mini(n)}${mini(n)}${mini(n)}</span><small>x${SB.TRIPLE}</small></div>`).join('')}</div>
      <div class="bd r3">${tot.slice(0,7).map(n=>`<div class="cell" data-k="s${n}">${n}<small>x${SB.TOTAL[n]}</small></div>`).join('')}</div>
      <div class="bd r3">${tot.slice(7).map(n=>`<div class="cell" data-k="s${n}">${n}<small>x${SB.TOTAL[n]}</small></div>`).join('')}</div>
    </div></div>`)}
    <div class="msg" data-msg>盤をタップしてチップを置こう</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t03')}"><span>ふる</span></button><button class="sideBtn" data-clr>クリア<small>チップを戻す</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('sicbo',[100,500,1000,5000,10000],100); m.querySelector('[data-betslot]').appendChild(bet.el); bet.onchange=()=>{};
  bet.el.querySelector('small').textContent='チップ';
  m.querySelectorAll('[data-k]').forEach(c=>c.onclick=()=>place(c.dataset.k));
  m.querySelector('[data-go]').onclick=roll; m.querySelector('[data-clr]').onclick=clear;
  const how=h(`<button class="sideBtn" style="flex:none;width:52px" data-how>?<small>きまり</small></button>`); m.querySelector('.controls').appendChild(how);
  how.onclick=()=>howTo('たい焼き大小',`サイコロ3つの合計で勝負します。盤をタップすると、BETの額のチップを置けます。いくつ置いてもOK。<table class="payTbl"><tr><td>大（11〜17）・小（4〜10）</td><td>x2</td></tr><tr><td>ぞろ目（どれでも）</td><td>x${SB.ANY}</td></tr><tr><td>ぞろ目（数を指定）</td><td>x${SB.TRIPLE}</td></tr>${tot.map(n=>`<tr><td>合計 ${n}</td><td>x${SB.TOTAL[n]}</td></tr>`).join('')}</table>倍率はチップ込み。ぞろ目が出たときは、大も小も負けです。`);
  if(streak>=2) q('[data-stk]').textContent=`${streak}連勝中`;
  q('[data-num]').textContent=hist.length?label(last):''; hist.length&&drawHist(); paint();
  q('.lid').classList.toggle('open',hist.length>0);
}
function drawHist(){ q('[data-hist]').innerHTML=hist.slice(-10).map(d=>{ const s=SB.sum(d), t=SB.isTriple(d); return `<i class="${t?'tr':s>=11?'big':''}">${s}</i>`; }).join(''); }
function paint(){ st.querySelectorAll('[data-k]').forEach(c=>{ c.querySelector('.chip')?.remove(); const v=bets[c.dataset.k]; if(v) c.appendChild(h(`<span class="chip">${short(v)}</span>`)); });
  const t=total(); q('[data-tot]').textContent=fmt(t); q('[data-bet]').textContent=fmt(t); }
function place(k){ if(busy) return; Snd.init(); const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; }
  st.querySelectorAll('.cell.win').forEach(c=>c.classList.remove('win')); bets[k]=(bets[k]||0)+b; Snd.coin(); paint(); setMsg('置けたら「ふる」！'); }
function clear(){ if(busy) return; const t=total(); if(t){ gain(t); Snd.click(); } bets={}; paint(); setMsg('チップを戻しました'); }
async function roll(){
  if(busy) return; Snd.init(); const t=total();
  if(!t){ setMsg('先に盤にチップを置いてね'); say('idle','大か小なら、だいたい半分は当たるぜ'); return; }
  busy=true; ['[data-go]','[data-clr]','[data-how]'].forEach(s=>q(s).disabled=true); bet.el.disabled=true; q('[data-win]').textContent='0';
  st.querySelectorAll('.cell.win,.die.win').forEach(c=>c.classList.remove('win'));
  const lid=q('.lid'), d=SB.roll(), ds=[...st.querySelectorAll('.die')];
  lid.classList.remove('open'); await sleep(350); lid.classList.add('shake'); say('idle','ほいっ、ほいっ…','ree'); q('[data-num]').textContent='';
  for(let k=0;k<12;k++){ Snd.tick(); await sleep(90); }
  lid.classList.remove('shake'); Snd.stop();
  ds.forEach((e,i)=>{ e.innerHTML=dieSvg(d[i]); e.style.left=(10+i*27+rand(-4,4))+'%'; e.style.top=(i===1?rand(50,56):rand(40,46))+'%'; e.style.transform=`rotate(${rand(-25,25)}deg)`; });
  const sure=Object.keys(bets).some(k=>k[0]==='s'||k[0]==='t'||k==='any');
  say('ree',sure?'さあ…いくぜ':'大か、小か…','ree'); setMsg('…'); Snd.drum(6,110); await sleep(sure?1100:700);
  lid.classList.add('open'); Snd.stop(); last=d; hist.push(d); drawHist();
  const num=q('[data-num]'); num.textContent=label(d); num.classList.remove('pop'); void num.offsetWidth; num.classList.add('pop');
  for(const k of SB.KEYS) if(SB.wins(k,d)) st.querySelectorAll(`[data-k="${k}"]`).forEach(c=>c.classList.add('win'));
  const raw=SB.payout(bets,d), win=Math.floor(raw);
  if(win>0){ gain(win); q('[data-win]').textContent=fmt(win); streak++; ds.forEach(e=>e.classList.add('win'));
    const big=Object.keys(bets).some(k=>(k[0]==='s'||k[0]==='t'||k==='any')&&SB.wins(k,d));
    if(big){ flash('#ffd23f'); shake(true); banner(SB.isTriple(d)?`${d[0]}のぞろ目！`:`${SB.sum(d)}ぴったり！`,'gold'); q('.cab').classList.add('hot'); setTimeout(()=>q('.cab')?.classList.remove('hot'),2500); say('shock','ぴったり当てやがった！ 持ってけ！','joy'); }
    else say('joy',win>t?`${label(d)}！ おめでとさん`:`${label(d)}。ちょっと戻ったな`,'joy');
    celebrate(win,t,q('.tray')); setMsg(`${label(d)}！ ${fmt(win)} あんこ（同じ張り方でもう一回）`,true);
    const nm=setRec('sicbo','max',win), ns=setRec('sicbo','streak',streak); if(nm||(ns&&streak>=2)) setTimeout(()=>banner('新記録！','gold small'),1200); }
  else { streak=0; Snd.lose();
    if(SB.isTriple(d)&&(bets.big||bets.small)) say('sad',`${d[0]}のぞろ目…大も小もいただきだ`,'sad');
    else say('sad',`${label(d)}。つぎはどうする？`,'sad');
    setMsg(`${label(d)}…はずれ（同じ張り方でもう一回）`); }
  q('[data-stk]').textContent=streak>=2?`${streak}連勝中`:'';
  const again=total(); if(again<=anko()){ setAnko(anko()-again); paint(); } else { bets={}; paint(); }
  ['[data-go]','[data-clr]','[data-how]'].forEach(s=>q(s).disabled=false); bet.el.disabled=false; busy=false;
}
TI.add({id:'sicbo',area:'casino',name:'たい焼き大小',
  mount(s){ st=s; css(); busy=false; bets={}; render(); },
  unmount(){ const t=total(); if(t) gain(t); bets={}; },
  busy:()=>busy,
});
})();
