/* カジノ：バカラ
   プレイヤーとバンカー、合計の下1けたが9に近いほうを当てる。
   プレイヤー x2、バンカー x1.95、タイ（引き分け）x9。タイのときプレイヤー・バンカーへの賭けは戻る */
(function(){
let st,bet,shoe=[],side='p',busy=false,hist=[];
function css(){ if($('#bcCss')) return; document.head.appendChild(h(`<style id="bcCss">
.bc .felt{display:flex;flex-direction:column;justify-content:space-evenly;padding:10px 8px}
.bc .sides{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.bc .sd{display:flex;flex-direction:column;align-items:center;gap:8px;padding:10px 2px;border-radius:12px;background:#0003;box-shadow:inset 0 0 0 2px #ffffff22}
.bc .sd.win{box-shadow:inset 0 0 0 3px var(--gold),0 0 18px #ffd23f;background:#ffd23f22}
.bc .sd h3{font-family:"Dela Gothic One";font-size:16px;letter-spacing:2px;font-weight:400}
.bc .sd.p h3{color:#9cc8ff}.bc .sd.b h3{color:#ff9db0}
.bc .hd{display:flex;justify-content:center;min-height:calc(min(15cqw,24cqh)*1.42)}
.bc .hd .card{--w:min(15cqw,24cqh);margin-left:calc(min(15cqw,24cqh)*-.28)}.bc .hd .card:first-child{margin-left:0}
.bc .hd:empty::before,.bc .hd:empty::after{content:"";width:min(15cqw,24cqh);height:calc(min(15cqw,24cqh)*1.42);border:2px dashed #ffd23f66;border-radius:10px;margin:0 3px;background:#0002}
.bc .hd .card.third{transform:rotate(90deg) translateY(-14%);margin-left:2px}
.bc .pt{font-family:"Dela Gothic One";font-size:28px;color:#fff;min-width:52px;text-align:center;border-radius:12px;background:#000a;box-shadow:0 0 0 2px #d9a83a}
.bc .road{display:flex;gap:3px;justify-content:center;flex-wrap:wrap;min-height:18px}
.bc .road i{width:20px;height:20px;box-shadow:0 0 0 2px #fff3;border-radius:50%;font-style:normal;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;color:#fff}
.bc .road i.p{background:#2f6fd6}.bc .road i.b{background:#d8304f}.bc .road i.t{background:#2fa86c}
.bc .pill.blue{background:linear-gradient(180deg,#e0efff,#7fb2ff 60%,#2f6fd6);box-shadow:0 4px 0 #11306e,0 0 12px rgba(80,150,255,.45);color:#0b1f4a}
.bc .pill.sel{outline:3px solid var(--gold);outline-offset:2px;transform:translateY(-2px)}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
const val=c=>c.r>=10?0:c.r, pts=hd=>hd.reduce((a,c)=>a+val(c),0)%10;
function draw(){ if(shoe.length<20) shoe=newDeck(8); return shoe.pop(); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine bc">${infoRow()}
    ${cabinet('t-casino',`<div class="screen" style="padding:6px;background:linear-gradient(180deg,#e9c46a,#9a6a10)"><div class="felt">
      <div class="road" data-road></div>
      <div class="sides">
        <div class="sd p" data-sp><h3>PLAYER</h3><div class="hd" data-hp></div><div class="pt" data-pp>-</div></div>
        <div class="sd b" data-sb><h3>BANKER</h3><div class="hd" data-hb></div><div class="pt" data-pb>-</div></div>
      </div>
      <div class="feltLbl" style="position:static">TIE PAYS 8 TO 1</div>
    </div></div>`)}
    <div class="msg" data-msg>どっちが勝つ？えらんで DEAL</div>
    <div class="pills"><button class="pill col blue" data-s="p">プレイヤー<small>x2</small></button><button class="pill col mint" data-s="t">タイ<small>x9</small></button><button class="pill col pink" data-s="b">バンカー<small>x1.95</small></button></div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t32')}"><span>DEAL</span></button><button class="sideBtn" data-how>あそびかた<small>きまり</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('baccarat',[100,500,1000,5000,10000,'ALL'],100); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{ if(busy) return; side=b.dataset.s; TI.S.last.bcSide=side; TI.save(); Snd.click(); sel(); });
  m.querySelector('[data-go]').onclick=go;
  m.querySelector('[data-how]').onclick=()=>howTo('バカラ',`<b>プレイヤー</b>と<b>バンカー</b>、どちらの合計が9に近いかを当てます。<br>合計は下1けただけ（例：7＋8＝15 → 5）。10・J・Q・Kは0、Aは1。<br>3枚目を引くかはきまりで自動で決まります。<br><br>プレイヤーの勝ち：BET x2<br>バンカーの勝ち：BET x1.95<br>タイ（同じ数）：BET x9。プレイヤーかバンカーに賭けていたら BET が戻ります。`);
  side=TI.S.last.bcSide||'p'; sel(); road(); q('[data-bet]').textContent=fmt(bet.get());
}
function sel(){ st.querySelectorAll('[data-s]').forEach(b=>b.classList.toggle('sel',b.dataset.s===side)); }
function road(){ q('[data-road]').innerHTML=hist.slice(-16).map(x=>`<i class="${x}">${x==='p'?'P':x==='b'?'B':'T'}</i>`).join(''); }
async function put(who,c,third){ const e=cardEl(c,{cls:'deal'+(third?' third':'')}); q(who==='p'?'[data-hp]':'[data-hb]').appendChild(e); Snd.draw(); await sleep(420); }
async function go(){
  if(busy) return; Snd.init(); const b=bet.get(); if(b<=0||!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; bet.el.disabled=true; q('[data-go]').disabled=true; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0'; setMsg('');
  ['[data-hp]','[data-hb]'].forEach(s=>q(s).innerHTML=''); q('[data-pp]').textContent='-'; q('[data-pb]').textContent='-'; q('[data-sp]').classList.remove('win'); q('[data-sb]').classList.remove('win');
  const P=[draw(),draw()], B=[draw(),draw()];
  await put('p',P[0]); await put('b',B[0]); await put('p',P[1]); await put('b',B[1]);
  const up=()=>{ q('[data-pp]').textContent=pts(P); q('[data-pb]').textContent=pts(B); }; up();
  let p=pts(P), bk=pts(B);
  if(p<8&&bk<8){
    let p3=null;
    if(p<=5){ p3=draw(); P.push(p3); await sleep(300); await put('p',p3,true); up(); }
    const v=p3?val(p3):null; bk=pts(B);
    const bDraw = p3===null ? bk<=5 : (bk<=2||(bk===3&&v!==8)||(bk===4&&v>=2&&v<=7)||(bk===5&&v>=4&&v<=7)||(bk===6&&(v===6||v===7)));
    if(bDraw){ B.push(draw()); await sleep(300); await put('b',B[2],true); up(); }
  } else { banner('ナチュラル','gold small'); }
  p=pts(P); bk=pts(B); const res=p>bk?'p':bk>p?'b':'t';
  hist.push(res); road(); if(res!=='t') q(res==='p'?'[data-sp]':'[data-sb]').classList.add('win');
  await sleep(250);
  let w=0; if(res===side) w=side==='p'?b*2:side==='b'?Math.floor(b*1.95):b*9; else if(res==='t') w=b;
  const nm={p:'プレイヤー',b:'バンカー',t:'タイ'};
  if(w>b){ gain(w); q('[data-win]').textContent=fmt(w); celebrate(w,b,q('.felt')); setMsg(`${nm[res]}の勝ち！ ${fmt(w)} あんこ`,true); }
  else if(w===b){ gain(w); q('[data-win]').textContent=fmt(w); Snd.coin(); setMsg('タイ。BETが戻った'); }
  else { Snd.lose(); setMsg(`${nm[res]}${res==='t'?'でした':'の勝ち'}…`); }
  busy=false; bet.el.disabled=false; q('[data-go]').disabled=false;
}
TI.add({id:'baccarat',area:'casino',name:'バカラ',
  mount(s){ st=s; css(); busy=false; render(); },
  busy:()=>busy,
});
})();
