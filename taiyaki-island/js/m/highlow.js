/* カジノ：ハイ＆ロー
   楽しさ：次は上か下かを当て続ける緊張と、やめ時の判断。賭け金が大きくなるほど、めくる前のためが長くなる。
   ルールは js/logic/highlow.js（当たりにくい側ほど倍率が高い。1回ごとの戻り約99%） */
(function(){
let st,bet,cur=null,pot=0,base=0,n=0,busy=false;
const DEAL={idle:'t30',think:'t24',sweat:'t31',smug:'t29',shock:'t14',bye:'t02'};
function css(){ if($('#hlCss')) return; document.head.appendChild(h(`<style id="hlCss">
.hl2 .felt{display:flex;flex-direction:column;align-items:stretch;justify-content:space-between;gap:6px;padding:10px}
.hl2 .dl{display:flex;align-items:center;gap:8px}
.hl2 .dl>img{height:min(20cqh,26cqw);filter:drop-shadow(0 4px 4px #0006);animation:bob 1.4s ease-in-out infinite;flex:none}
.hl2 .dl.sh>img{animation:shk .12s linear infinite}.hl2 .dl.joy>img{animation:oppJoy .5s ease-in-out 2}
@keyframes shk{50%{transform:translateX(3px) rotate(3deg)}}
@keyframes oppJoy{50%{transform:translateY(-16%) scale(1.08)}}
.hl2 .bub{position:relative;flex:1;background:#fffdf4;border:3px solid #2a0f22;border-radius:14px;padding:6px 10px;font-family:"Dela Gothic One";font-size:clamp(13px,4.2cqw,19px);color:#2a0f22;line-height:1.3;min-height:2.6em;display:flex;align-items:center}
.hl2 .bub::before{content:"";position:absolute;left:-14px;top:50%;margin-top:-8px;border:8px solid transparent;border-right-color:#2a0f22}
.hl2 .bub.pop{animation:pop .3s}
.hl2 .tbl{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:0}
.hl2 .row{display:flex;align-items:center;justify-content:center;gap:4cqw}
.hl2 .cur .card,.hl2 .nxt .card{--w:min(30cqw,27cqh)}
.hl2 .nxt.tease .card{animation:tease .16s ease-in-out infinite}
@keyframes tease{50%{transform:translateY(-4px) rotate(2deg)}}
.hl2 .nxt.win .card{box-shadow:0 0 0 4px #ffd23f,0 0 26px #ffd23f}.hl2 .nxt.lose .card{box-shadow:0 0 0 4px #6a5aff,0 0 20px #3a2aa0}
.hl2 .vs{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:16cqw}
.hl2 .vs b{font-family:"Dela Gothic One";font-size:min(9cqw,9cqh);color:#ffe9a8;text-shadow:0 0 10px #ffd23f}
.hl2 .vs b.hi{color:#d9b8ff;text-shadow:0 0 12px #b98aff}.hl2 .vs b.lo{color:#ffc2d4;text-shadow:0 0 12px #ff86a8}
.hl2 .vs small{font-size:11px;font-weight:800;color:#ffe9d6;opacity:.85;text-align:center}
.hl2 .pot{text-align:center;font-family:"Dela Gothic One";font-size:clamp(22px,8cqw,34px);color:var(--gold);text-shadow:0 2px 0 #0008,0 0 10px rgba(255,200,60,.6);line-height:1.1}
.hl2 .pot small{display:block;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:11px;color:#ffe9d6}
.hl2 .pot.up{animation:pop .4s}
.hl2 .lad{display:flex;gap:3px;justify-content:center;align-items:center}
.hl2 .lad i{width:min(6.4cqw,26px);height:12px;border-radius:6px;background:#ffffff1f;box-shadow:inset 0 0 0 1px #ffd23f44}
.hl2 .lad i.on{background:linear-gradient(90deg,#ffd23f,#ff9e1b);box-shadow:0 0 6px #ffd23f}
.hl2 .lad span{margin-left:6px;font-size:11px;font-weight:800;color:#ffe9d6}.hl2 .lad span b{color:var(--gold)}
.hl2 .hist{display:flex;gap:3px;min-height:40px;align-items:center;justify-content:center;overflow:hidden}
.hl2 .hist .card{--w:28px;box-shadow:0 0 0 1px #e9c98a}
.hl2 .hist .card .sm,.hl2 .hist .card .rk2{display:none}
.hl2 .hist .card .rk{font-size:11px}
.hl2 .pills .pill small{font-family:"M PLUS Rounded 1c";font-weight:800;font-size:11px}
</style>`)); }
const q=s=>st.querySelector(s);
const draw=()=>({s:ri(4),r:1+ri(13)});
function say(face,t,anim){ const d=q('.dl'); d.querySelector('img').src=IMG(DEAL[face]||face); const b=q('.bub'); b.textContent=t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); d.className='dl'+(anim?' '+anim:''); }
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine hl2">${infoRow()}
    ${cabinet('t-casino',`<div class="screen" style="padding:6px;background:linear-gradient(180deg,#e9c46a,#9a6a10)"><div class="felt">
      <div class="dl"><img src="${IMG('t30')}"><div class="bub"></div></div>
      <div class="tbl">
        <div class="pot" data-pot></div>
        <div class="row"><div class="cur" data-cur></div><div class="vs" data-vs><b>?</b><small></small></div><div class="nxt" data-nxt></div></div>
        <div class="lad">${Array.from({length:HL.MAXN},()=>'<i></i>').join('')}<span>さいこう <b data-rec>0</b>連続</span></div>
      </div>
      <div class="hist" data-hist></div>
    </div></div>`)}
    <div class="msg" data-msg>BETして START</div>
    <div class="pills" data-play style="display:none"><button class="pill col purple" data-d="1">ハイ<small data-mh></small></button><button class="pill col pink" data-d="-1">ロー<small data-ml></small></button></div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t30')}"><span>START</span></button><button class="sideBtn on" data-take style="display:none">もらう<small data-takev></small></button><button class="sideBtn" data-how>あそびかた<small>倍率のきまり</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('highlow',[100,500,1000,5000,10000,'ALL'],100); m.querySelector('[data-betslot]').appendChild(bet.el); bet.onchange=()=>upd();
  m.querySelector('[data-go]').onclick=start;
  m.querySelector('[data-take]').onclick=()=>take(false);
  m.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>guess(+b.dataset.d));
  m.querySelector('[data-how]').onclick=()=>howTo('ハイ＆ロー',`次のカードが今のカードより <b>大きい（ハイ）</b>か <b>小さい（ロー）</b>かを当てます。<br>当たりにくいほうほど倍率が高く、ボタンに当たる確率と倍率が出ます。<br>当たるたびに賭け金がふえて、外れると全部なくなります。同じ数字は<b>ひきわけ</b>でそのまま続きます。<br>1回当てたら、いつでも「もらう」でやめられます。${HL.MAXN}連続で当てると自動でもらえます。<br><br>数字の大きさ：A（1）がいちばん小さく、K（13）がいちばん大きい`);
  q('[data-cur]').appendChild(cardEl(cur||{s:0,r:7})); q('[data-nxt]').appendChild(cardEl(null,{back:1}));
  q('[data-rec]').textContent=rec('highlow','streak');
  say('idle','ハイ＆ローへようこそ。どこまで当て続けられるかな？'); upd();
}
function upd(){
  const playing=pot>0;
  q('[data-play]').style.display=playing?'':'none';
  q('[data-go]').style.display=playing?'none':''; bet.el.style.display=playing?'none':'';
  q('[data-take]').style.display=playing&&n>0?'':'none'; q('[data-how]').style.display=playing?'none':'';
  q('[data-takev]').textContent=fmt(pot)+' あんこ';
  q('[data-bet]').textContent=fmt(base||bet.get());
  q('[data-pot]').innerHTML=playing?`<small>いまの賭け金</small>${fmt(pot)}`:`<small>あんこを賭けて、次のカードを当てよう</small>　`;
  st.querySelectorAll('.lad i').forEach((e,i)=>e.classList.toggle('on',i<n));
  if(playing&&cur){ for(const d of [1,-1]){ const m=HL.mult(cur.r,d), w=HL.winCount(cur.r,d), el=q(`[data-m${d>0?'h':'l'}]`);
      el.textContent=m?`x${m}　当たり ${w}/13`:'なし'; q(`[data-d="${d}"]`).disabled=!m; } }
}
function setCur(c){ cur=c; const w=q('[data-cur]'); w.innerHTML=''; w.appendChild(cardEl(c,{cls:'flip'})); }
function vs(t,cls,sub){ const v=q('[data-vs]'); v.querySelector('b').textContent=t; v.querySelector('b').className=cls||''; v.querySelector('small').textContent=sub||''; }
async function start(){
  if(busy) return; Snd.init(); const b=bet.get(); if(b<=0||!pay(b)){ setMsg('あんこが足りないよ'); return; }
  base=b; pot=b; n=0; q('[data-hist]').innerHTML=''; q('[data-win]').textContent='0';
  busy=true; Snd.draw(); setCur(draw()); await sleep(400); busy=false;
  say('think',cur.r<=4?'小さいカードだね。上に行くかな？':cur.r>=10?'大きいカードだ。下かな？':'まんなかの数字。むずかしいぞ'); vs('?');
  setMsg('次は大きい？小さい？'); upd();
}
async function guess(d){
  if(busy) return; busy=true; Snd.click();
  st.querySelectorAll('[data-d]').forEach(b=>b.disabled=true); q('[data-take]').disabled=true;
  const m=HL.mult(cur.r,d), nx=draw(), nw=q('[data-nxt]'), res=HL.judge(cur.r,nx.r,d);
  vs(d>0?'HIGH':'LOW',d>0?'hi':'lo',`x${m}`);
  // ため：賭け金が大きいほど長い
  const big=pot*m>=base*5, wait=600+Math.min(1800,n*220)+(big?500:0);
  nw.classList.add('tease'); say(n>=3?'sweat':'think',big?'さあ、大勝負だ…':n?'めくるよ…':'めくるよ'); setMsg('');
  Snd.drum(Math.round(wait/80),.08); await sleep(wait); nw.classList.remove('tease');
  Snd.roll(); nw.innerHTML=''; nw.appendChild(cardEl(nx,{cls:'flip'})); await sleep(420);
  const old=cur, hw=q('[data-hist]'); hw.appendChild(cardEl(old)); while(hw.children.length>10) hw.firstChild.remove();
  if(res==='tie'){ say('think','同じ数字！ ひきわけ、そのまま続けよう'); setMsg('ひきわけ。そのまま続くよ'); Snd.reach(); }
  else if(res==='win'){
    pot=Math.floor(pot*m); n++; nw.classList.add('win'); Snd.coin(); burst(centerOf(nw).x,centerOf(nw).y,8+n);
    const p=q('[data-pot]'); p.classList.remove('up'); void p.offsetWidth; p.classList.add('up');
    if(setRec('highlow','streak',n)){ q('[data-rec]').textContent=n; if(n>=3) banner('新記録！','gold small'); }
    if(n>=HL.MAXN){ upd(); await sleep(500); busy=false; await take(true); return; }
    if(n>=5) q('.cab').classList.add('lit');
    say(n>=5?'shock':n>=3?'sweat':'think',n>=5?`${n}連続…！ まだ行くのか？`:n>=3?`${n}連続か。やるね…`:'あたり。続ける？','sh');
    setMsg(`あたり！ ${fmt(pot)} あんこ。続ける？ もらう？`,true);
  } else {
    nw.classList.add('lose'); Snd.lose(); shake(true); flash('#3a0a4a'); banner('ハズレ','blue');
    say('smug',n>=3?`ざんねん。${fmt(pot)} あんこはいただくよ`:'ざんねん、こっちの勝ち','joy');
    setMsg(`ハズレ… ${fmt(pot)} あんこがなくなった`); pot=0; n=0; base=0; q('.cab').classList.remove('lit');
  }
  await sleep(res==='lose'?1100:700);
  nw.classList.remove('win','lose'); nw.innerHTML=''; nw.appendChild(cardEl(null,{back:1})); setCur(nx); vs('?');
  if(pot>0&&res!=='win') say('think','次は大きい？ 小さい？');
  busy=false; q('[data-take]').disabled=false; upd();
}
async function take(full){
  if(busy||pot<=0||n<1) return; const w=pot,b=base; gain(w); q('[data-win]').textContent=fmt(w);
  celebrate(w,b,q('.felt'));
  if(full){ banner(`${HL.MAXN}連続！`,'gold'); party(3000); say('shock','ぜ、ぜんぶ当てられた…まいった！','sh'); }
  else say('bye',w>=b*5?'いい引き際だ。またおいで':'はい、どうぞ。また勝負しよう');
  if(setRec('highlow','max',w)&&w>=b*3) setTimeout(()=>banner('さいこう払い戻し！','gold small'),900);
  setMsg(`${fmt(w)} あんこ もらった！`,true); pot=0; n=0; base=0; q('.cab').classList.remove('lit'); vs('?'); upd();
}
TI.add({id:'highlow',area:'casino',name:'ハイ＆ロー',
  mount(s){ st=s; css(); pot=0; n=0; base=0; busy=false; render(); },
  unmount(){ if(pot>0&&n>0) gain(pot); pot=0; },
  busy:()=>busy||(pot>0&&n===0),
});
})();
