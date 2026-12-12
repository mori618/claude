/* カジノ：ブラックジャック
   21に近いほうが勝ち。ディーラーは17以上で止まる。ブラックジャックは2.5倍で戻る。
   ダブルは最初の2枚のときだけ（賭けを倍にして1枚だけ引く）。スプリットは今はなし */
(function(){
let st,bet,shoe=[],ph=[],dh=[],b0=0,busy=false,playing=false;
function css(){ if($('#bjCss')) return; document.head.appendChild(h(`<style id="bjCss">
.bj .felt{display:flex;flex-direction:column;justify-content:space-evenly;padding:12px 10px 10px}
.bj .side{display:flex;flex-direction:column;align-items:center;gap:4px}
.bj .hand{display:flex;justify-content:center;min-height:calc(min(20cqw,21cqh)*1.42)}
.bj .hand .card{--w:min(20cqw,21cqh);margin-left:calc(min(20cqw,21cqh)*-.3)}
.bj .hand .card:first-child{margin-left:0}
.bj .hand:empty::before,.bj .hand:empty::after{content:"";width:min(20cqw,21cqh);height:calc(min(20cqw,21cqh)*1.42);border:2px dashed #ffd23f66;border-radius:10px;margin:0 5px;background:#0002}
.bj .tag{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:800;color:#ffe9d6}
.bj .tag img{width:min(48px,9cqh)}
.bj .tot{font-family:"Dela Gothic One";font-size:18px;min-width:40px;text-align:center;padding:0 8px;border-radius:12px;background:#000a;color:#fff;box-shadow:0 0 0 2px #d9a83a}
.bj .tot.bust{background:#7a0a1e}.bj .tot.bj21{background:linear-gradient(180deg,#ffd23f,#ff9e1b);color:#6d0a1e}
.bj .mid{align-self:center;text-align:center;font-family:"Dela Gothic One";font-size:12px;color:#ffe9a8;letter-spacing:2px;padding:3px 14px;border-radius:20px;border:1px solid #ffd23f66;background:#0003}
</style>`)); }
const q=s=>st.querySelector(s);
function draw(){ if(shoe.length<30) shoe=newDeck(6); return shoe.pop(); }
function total(hd){ let t=0,a=0; for(const c of hd){ const v=Math.min(10,c.r); t+=v===1?11:v; if(v===1) a++; } while(t>21&&a){ t-=10; a--; } return t; }
const isBJ=hd=>hd.length===2&&total(hd)===21;
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine bj">${infoRow()}
    ${cabinet('t-casino',`<div class="screen" style="padding:6px;background:linear-gradient(180deg,#e9c46a,#9a6a10)"><div class="felt">
      <div class="side"><div class="tag"><img src="${IMG('t30')}">ディーラー<span class="tot" data-dt>-</span></div><div class="hand" data-dh></div></div>
      <div class="mid">BLACKJACK PAYS 3 TO 2</div>
      <div class="side"><div class="hand" data-ph></div><div class="tag">あなた<span class="tot" data-pt>-</span></div></div>
    </div></div>`)}
    <div class="msg" data-msg>BETして DEAL</div>
    <div class="pills" data-play style="display:none"><button class="pill col purple" data-a="hit">ヒット<small>もう1枚</small></button><button class="pill col" data-a="stand">スタンド<small>ここで勝負</small></button><button class="pill col pink" data-a="dbl">ダブル<small>倍にして1枚</small></button></div>
    <div class="controls" data-idle><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t30')}"><span>DEAL</span></button><button class="sideBtn" data-how>あそびかた<small>きまり</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('blackjack',[100,500,1000,5000,10000,'ALL'],100); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onclick=deal;
  m.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>act(b.dataset.a));
  m.querySelector('[data-how]').onclick=()=>howTo('ブラックジャック',`カードの合計を <b>21</b> に近づけます。21をこえたら負け（バスト）。<br>J・Q・Kは10、Aは1か11の都合のいいほう。<br><b>ヒット</b>：もう1枚引く<br><b>スタンド</b>：ここで勝負<br><b>ダブル</b>：最初の2枚のときだけ。賭けを倍にして、1枚だけ引いて勝負<br><br>ディーラーは17以上になるまで引きます。<br>勝ち：BET x2　ブラックジャック（最初の2枚で21）：BET x2.5　引き分け：BETが戻る`);
  q('[data-bet]').textContent=fmt(bet.get());
}
function show(){
  const pw=q('[data-ph]'), dw=q('[data-dh]');
  [...ph.slice(pw.children.length)].forEach(c=>pw.appendChild(cardEl(c,{cls:'deal'})));
  dh.forEach((c,i)=>{ const hid=c.hidden; const el=dw.children[i];
    if(!el) dw.appendChild(cardEl(hid?null:c,{back:hid,cls:'deal'}));
    else if(el.classList.contains('back')&&!hid){ const n=cardEl(c,{cls:'flip'}); el.replaceWith(n); } });
  const pt=total(ph), vis=dh.filter(c=>!c.hidden), dt=total(vis);
  const a=q('[data-pt]'); a.textContent=ph.length?pt:'-'; a.className='tot'+(pt>21?' bust':isBJ(ph)?' bj21':'');
  const b=q('[data-dt]'); b.textContent=vis.length?dt+(dh.some(c=>c.hidden)?'+?':''):'-'; b.className='tot'+(dt>21?' bust':'');
}
function mode(p){ playing=p; q('[data-play]').style.display=p?'':'none'; q('[data-idle]').style.display=p?'none':''; }
async function deal(){
  if(busy) return; Snd.init(); const b=bet.get(); if(b<=0||!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; b0=b; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0'; setMsg('');
  ph=[]; dh=[]; q('[data-ph]').innerHTML=''; q('[data-dh]').innerHTML='';
  for(const who of ['p','d','p','d']){ const c=draw(); if(who==='p') ph.push(c); else { if(dh.length===1) c.hidden=true; dh.push(c); } Snd.draw(); show(); await sleep(260); }
  if(isBJ(ph)||isBJ(dh.map(c=>({...c,hidden:false})))){ busy=false; return finish(); }
  mode(true); q('[data-a="dbl"]').disabled=anko()<b0; busy=false; setMsg('ヒット？スタンド？');
}
async function act(a){
  if(busy||!playing) return; busy=true; Snd.click();
  if(a==='dbl'){ if(!pay(b0)){ busy=false; return; } b0*=2; q('[data-bet]').textContent=fmt(b0); }
  if(a==='hit'||a==='dbl'){ ph.push(draw()); Snd.draw(); show(); await sleep(300); }
  q('[data-a="dbl"]').disabled=true;
  if(total(ph)>21){ busy=false; return finish(); }
  if(a==='stand'||a==='dbl'){ busy=false; return finish(); }
  if(total(ph)===21){ busy=false; return finish(); }
  busy=false;
}
async function finish(){
  busy=true; mode(false); q('[data-go]').disabled=true;
  dh.forEach(c=>delete c.hidden); show(); await sleep(450);
  const pt=total(ph);
  if(pt<=21&&!isBJ(ph)) while(total(dh)<17){ dh.push(draw()); Snd.draw(); show(); await sleep(450); }
  const dt=total(dh), pbj=isBJ(ph), dbj=isBJ(dh);
  let win=0,txt;
  if(pt>21){ txt='バスト… 21をこえた'; }
  else if(pbj&&!dbj){ win=Math.floor(b0*2.5); txt='ブラックジャック！'; banner('BLACKJACK','gold'); }
  else if(dbj&&!pbj){ txt='ディーラーのブラックジャック…'; }
  else if(dt>21||pt>dt){ win=b0*2; txt=dt>21?'ディーラーがバスト！ 勝ち！':'勝ち！'; }
  else if(pt===dt){ win=b0; txt='引き分け。BETが戻った'; }
  else txt='負け…';
  if(win>0){ gain(win); q('[data-win]').textContent=fmt(win); if(win>b0) celebrate(win,b0,q('.felt')); else Snd.coin(); setMsg(`${txt} ${win>b0?fmt(win)+' あんこ':''}`,win>b0); }
  else { Snd.lose(); if(pt>21) shake(); setMsg(txt); }
  q('[data-go]').disabled=false; busy=false;
}
TI.add({id:'blackjack',area:'casino',name:'ブラックジャック',
  mount(s){ st=s; css(); busy=false; playing=false; ph=[]; dh=[]; render(); },
  busy:()=>busy||playing,
});
})();
