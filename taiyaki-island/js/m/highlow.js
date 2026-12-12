/* カジノ：ハイ＆ロー
   次のカードが大きいか小さいかを当てる。当たるたびに賭け金が倍率どおりに増え、外れると全部なくなる。
   同じ数字はひきわけ（そのまま続く）。10連続で当てると自動でもらえる */
(function(){
const MAXN=10;
let st,bet,cur=null,pot=0,base=0,n=0,busy=false,hist=[];
function css(){ if($('#hlCss')) return; document.head.appendChild(h(`<style id="hlCss">
.hl2 .felt{display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:6px;padding:26px 10px 10px}
.hl2 .row{display:flex;align-items:center;justify-content:center;gap:18px}
.hl2 .cur .card,.hl2 .nxt .card{--w:min(32cqw,30cqh)}
.hl2 .nxt:empty{width:min(32cqw,30cqh);aspect-ratio:1/1.42;border-radius:12px;border:3px dashed #ffd23f55;background:#0002}
.hl2 .q{font-family:"Dela Gothic One";font-size:min(13cqw,12cqh);color:#ffe9a8;text-shadow:0 0 10px #ffd23f;animation:bob 1s infinite}
.hl2 .pot{font-family:"Dela Gothic One";font-size:clamp(20px,7cqw,30px);color:var(--gold);text-shadow:0 2px 0 #0008,0 0 10px rgba(255,200,60,.6);min-height:30px}
.hl2 .pot small{font-family:"M PLUS Rounded 1c";font-weight:800;font-size:11px;color:#ffe9d6;margin-right:6px}
.hl2 .hist{display:flex;gap:3px;min-height:46px;align-items:center;flex-wrap:nowrap;overflow:hidden;max-width:100%}
.hl2 .hist .card{--w:min(34px,7cqh);box-shadow:0 0 0 1px #e9c98a}
.hl2 .hist .card .sm,.hl2 .hist .card .rk2{display:none}
.hl2 .hist .card .rk{font-size:12px}
.hl2 .meter{display:flex;gap:3px;justify-content:center}
.hl2 .meter i{width:22px;height:10px;border-radius:5px;background:#ffffff22;box-shadow:inset 0 0 0 1px #ffd23f44}
.hl2 .meter i.on{background:linear-gradient(90deg,#ffd23f,#ff9e1b);box-shadow:0 0 6px #ffd23f}
</style>`)); }
const q=s=>st.querySelector(s);
const rnd=()=>({s:ri(4),r:1+ri(13)});
function mult(r,dir){ const nWin=dir>0?13-r:r-1; if(nWin<=0) return 0; return Math.max(1,Math.floor(.96*12/nWin*100)/100); }
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine hl2">${infoRow()}
    ${cabinet('t-casino',`<div class="screen" style="padding:6px;background:linear-gradient(180deg,#e9c46a,#9a6a10)"><div class="felt">
      <div class="feltLbl" style="top:8px">HIGH &amp; LOW</div>
      <div class="pot" data-pot></div>
      <div class="row"><div class="cur" data-cur></div><div class="q">?</div><div class="nxt" data-nxt></div></div>
      <div class="meter">${Array.from({length:MAXN},()=>'<i></i>').join('')}</div>
      <div class="hist" data-hist></div>
    </div></div>`)}
    <div class="msg" data-msg>BETして はじめる</div>
    <div class="pills" data-play style="display:none"><button class="pill col purple" data-d="1">ハイ<small data-mh></small></button><button class="pill col pink" data-d="-1">ロー<small data-ml></small></button></div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t30')}"><span>START</span></button><button class="sideBtn on" data-take style="display:none">もらう<small data-takev></small></button><button class="sideBtn" data-how>あそびかた<small>倍率のきまり</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('highlow',[100,500,1000,5000,10000,'ALL'],100); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onclick=start;
  m.querySelector('[data-take]').onclick=()=>take(false);
  m.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>guess(+b.dataset.d));
  m.querySelector('[data-how]').onclick=()=>howTo('ハイ＆ロー',`次のカードが今のカードより <b>大きい（ハイ）</b>か <b>小さい（ロー）</b>かを当てます。<br>当たりにくいほうを当てると倍率が高い。当たるたびに賭け金が増えて、外れると全部なくなります。<br>同じ数字は<b>ひきわけ</b>でそのまま続きます。<br>いつでも「もらう」で終われます。${MAXN}連続で当てると自動でもらえます。<br><br>数字の大きさ：A（1）がいちばん小さく、K（13）がいちばん大きい`);
  q('[data-cur]').appendChild(cardEl(cur||{s:0,r:7})); q('[data-nxt]').appendChild(cardEl(null,{back:1}));
  upd();
}
function upd(){
  const playing=pot>0;
  q('[data-play]').style.display=playing?'':'none';
  q('[data-go]').style.display=playing?'none':''; bet.el.style.display=playing?'none':'';
  q('[data-take]').style.display=playing&&n>0?'':'none'; q('[data-how]').style.display=playing&&n>0?'none':'';
  q('[data-takev]').textContent=fmt(pot)+' あんこ';
  q('[data-bet]').textContent=fmt(base||bet.get());
  q('[data-pot]').innerHTML=playing?`<small>いまの賭け金</small>${fmt(pot)}`:'';
  st.querySelectorAll('.meter i').forEach((e,i)=>e.classList.toggle('on',i<n));
  if(playing&&cur){ const mh=mult(cur.r,1), ml=mult(cur.r,-1);
    q('[data-mh]').textContent=mh?`x${mh.toFixed(2)}`:'なし'; q('[data-ml]').textContent=ml?`x${ml.toFixed(2)}`:'なし';
    q('[data-d="1"]').disabled=!mh; q('[data-d="-1"]').disabled=!ml; }
}
function setCur(c){ cur=c; const w=q('[data-cur]'); w.innerHTML=''; w.appendChild(cardEl(c,{cls:'flip'})); }
async function start(){
  if(busy) return; Snd.init(); const b=bet.get(); if(b<=0||!pay(b)){ setMsg('あんこが足りないよ'); return; }
  base=b; pot=b; n=0; hist=[]; q('[data-hist]').innerHTML=''; q('[data-win]').textContent='0';
  busy=true; Snd.draw(); setCur(rnd()); await sleep(400); busy=false;
  setMsg('次は大きい？小さい？'); upd();
}
async function guess(d){
  if(busy) return; busy=true; Snd.click();
  st.querySelectorAll('[data-d]').forEach(b=>b.disabled=true); q('[data-take]').disabled=true;
  const m=mult(cur.r,d), nx=rnd(), nw=q('[data-nxt]');
  q('.q').textContent=d>0?'HIGH':'LOW';
  Snd.roll(); nw.innerHTML=''; nw.appendChild(cardEl(nx,{cls:'flip'})); await sleep(450);
  const old=cur; hist.push(old); const hw=q('[data-hist]'); hw.appendChild(cardEl(old)); while(hw.children.length>9) hw.firstChild.remove();
  if(nx.r===old.r){ setMsg('同じ数字！ ひきわけ、そのまま続くよ'); Snd.reach(); }
  else if((nx.r-old.r)*d>0){
    pot=Math.floor(pot*m); n++; Snd.coin(); burst(centerOf(nw).x,centerOf(nw).y,6);
    q('.box:last-child')?.classList.remove('pop');
    if(n>=MAXN){ await sleep(300); nw.innerHTML=''; nw.appendChild(cardEl(null,{back:1})); setCur(nx); q('.q').textContent='?'; busy=false; await take(true); return; }
    setMsg(`あたり！ ${fmt(pot)} あんこ。続ける？もらう？`,true);
    if(n>=5) q('.cab').classList.add('lit');
  } else {
    Snd.lose(); shake(true); flash('#3a0a4a'); banner('ハズレ','blue');
    setMsg(`ハズレ… ${fmt(pot)} あんこがなくなった`); pot=0; n=0; base=0; q('.cab').classList.remove('lit');
  }
  await sleep(500);
  nw.innerHTML=''; nw.appendChild(cardEl(null,{back:1})); setCur(nx); q('.q').textContent='?';
  busy=false; q('[data-take]').disabled=false; upd();
}
async function take(full){
  if(busy||pot<=0) return; const w=pot,b=base; gain(w); q('[data-win]').textContent=fmt(w);
  celebrate(w,b,q('.felt')); if(full) banner(`${MAXN}連続！`,'gold');
  setMsg(`${fmt(w)} あんこ もらった！`,true); pot=0; n=0; base=0; q('.cab').classList.remove('lit'); upd();
}
TI.add({id:'highlow',area:'casino',name:'ハイ＆ロー',
  mount(s){ st=s; css(); pot=0; n=0; base=0; busy=false; render(); },
  unmount(){ if(pot>0&&n>0) gain(pot); else if(pot>0) gain(pot); pot=0; },
  busy:()=>busy,
});
})();
