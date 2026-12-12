/* カジノ：バカラ
   楽しさ：賭けた側の最後の1枚を、自分の指で少しずつめくる「しぼり」のドキドキ。
   プレイヤー x2、バンカー x1.95、タイ x10（タイのときプレイヤー・バンカーへの賭けは戻る）。ルールは js/logic/baccarat.js */
(function(){
const DEAL={idle:'t32',smile:'t33',think:'t24',shock:'t09',joy:'t04',cry:'t15',smug:'t08'};
const NM={p:'プレイヤー',b:'バンカー',t:'タイ'};
let st,bet,shoe=[],side='p',busy=false,hist=[],streak=0,sqDone=null,sqK=0,holding=false,sqTimer=0;
function css(){ if($('#bcCss')) return; document.head.appendChild(h(`<style id="bcCss">
.bc .felt{display:flex;flex-direction:column;justify-content:space-evenly;padding:6px 8px;gap:4px}
.bc .sides{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.bc .sd{display:flex;flex-direction:column;align-items:center;gap:8px;padding:10px 2px;border-radius:12px;background:#0003;box-shadow:inset 0 0 0 2px #ffffff22}
.bc .sd.win{box-shadow:inset 0 0 0 3px var(--gold),0 0 18px #ffd23f;background:#ffd23f22}
.bc .sd h3{font-family:"Dela Gothic One";font-size:16px;letter-spacing:2px;font-weight:400}
.bc .sd.p h3{color:#9cc8ff}.bc .sd.b h3{color:#ff9db0}
.bc .hd{display:flex;justify-content:center;min-height:calc(min(15cqw,20cqh)*1.42)}
.bc .hd .card{--w:min(15cqw,20cqh);margin-left:calc(min(15cqw,20cqh)*-.28)}.bc .hd .card:first-child{margin-left:0}
.bc .hd:empty::before,.bc .hd:empty::after{content:"";width:min(15cqw,20cqh);height:calc(min(15cqw,20cqh)*1.42);border:2px dashed #ffd23f66;border-radius:10px;margin:0 3px;background:#0002}
.bc .hd .card.third{transform:rotate(90deg) translateY(-14%);margin-left:2px}
.bc .pt{font-family:"Dela Gothic One";font-size:28px;color:#fff;min-width:52px;text-align:center;border-radius:12px;background:#000a;box-shadow:0 0 0 2px #d9a83a}
.bc .road{display:flex;gap:3px;justify-content:center;flex-wrap:wrap;min-height:18px}
.bc .road i{width:20px;height:20px;box-shadow:0 0 0 2px #fff3;border-radius:50%;font-style:normal;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;color:#fff}
.bc .road i.p{background:#2f6fd6}.bc .road i.b{background:#d8304f}.bc .road i.t{background:#2fa86c}
.bc .pill.blue{background:linear-gradient(180deg,#e0efff,#7fb2ff 60%,#2f6fd6);box-shadow:0 4px 0 #11306e,0 0 12px rgba(80,150,255,.45);color:#0b1f4a}
.bc .pill.sel{outline:3px solid var(--gold);outline-offset:2px;transform:translateY(-2px)}
.bc .dl{display:flex;align-items:center;gap:8px}
.bc .dl>img{height:min(12cqh,18cqw);flex:none;filter:drop-shadow(0 4px 4px #0006);animation:bob 1.4s ease-in-out infinite}
.bc .dl.sh>img{animation:bcShk .12s linear infinite}.bc .dl.joy>img{animation:bcJoy .5s ease-in-out 2}.bc .dl.sad>img{animation:none;transform:rotate(-10deg) translateY(4px)}
@keyframes bcShk{50%{transform:translateX(3px) rotate(3deg)}}
@keyframes bcJoy{50%{transform:translateY(-16%) scale(1.08)}}
.bc .bub{position:relative;flex:1;background:#fffdf4;border:3px solid #2a0f22;border-radius:14px;padding:4px 10px;font-family:"Dela Gothic One";font-size:clamp(12px,3.6cqw,16px);color:#2a0f22;line-height:1.3;min-height:2.4em;display:flex;align-items:center}
.bc .bub::before{content:"";position:absolute;left:-14px;top:50%;margin-top:-8px;border:8px solid transparent;border-right-color:#2a0f22}
.bc .bub.pop{animation:pop .3s}
.bc .card .cov{position:absolute;left:0;right:0;top:0;height:calc((1 - var(--k,0))*100%);border-radius:inherit;background:linear-gradient(160deg,#e0263f,#6d0a1e);box-shadow:0 0 0 2px var(--gold),0 6px 6px -2px rgba(0,0,0,.6);z-index:5}
.bc .card .cov::after{content:"";position:absolute;left:25%;top:20%;width:50%;height:40%;max-height:80%;background:url(img/t00.png) center/contain no-repeat;opacity:.8}
.bc .card.sqz{cursor:pointer;animation:hotGlow .5s ease-in-out infinite alternate;z-index:3}
.bc .sqBtn .bigBtn{height:76px}.bc .sqBtn .bigBtn img{width:auto;height:52px;margin-top:-4px}
.bc .sqBtn{display:none}
.bc.sq .sqBtn{display:flex}.bc.sq [data-idle]{display:none}
.bc .info2{display:flex;justify-content:center;gap:10px;font-family:"Dela Gothic One";font-size:11px;color:#ffe9a8}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function say(face,t,anim){ const d=q('.dl'); d.querySelector('img').src=IMG(DEAL[face]||face); const b=q('.bub'); b.textContent=t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); d.className='dl'+(anim?' '+anim:''); }
function draw(){ if(shoe.length<20) shoe=newDeck(8); return shoe.pop(); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine bc">${infoRow()}
    ${cabinet('t-casino',`<div class="screen" style="padding:6px;background:linear-gradient(180deg,#e9c46a,#9a6a10)"><div class="felt">
      <div class="dl"><img src="${IMG('t32')}"><div class="bub"></div></div>
      <div class="road" data-road></div>
      <div class="sides">
        <div class="sd p" data-sp><h3>PLAYER</h3><div class="hd" data-hp></div><div class="pt" data-pp>-</div></div>
        <div class="sd b" data-sb><h3>BANKER</h3><div class="hd" data-hb></div><div class="pt" data-pb>-</div></div>
      </div>
      <div class="info2"><span>TIE PAYS 9 TO 1</span><span data-stk></span></div>
    </div></div>`)}
    <div class="msg" data-msg>どっちが勝つ？えらんで DEAL</div>
    <div class="pills" data-pick><button class="pill col blue" data-s="p">プレイヤー<small>x2</small></button><button class="pill col mint" data-s="t">タイ<small>x10</small></button><button class="pill col pink" data-s="b">バンカー<small>x1.95</small></button></div>
    <div class="controls sqBtn"><button class="bigBtn" data-sq style="flex:1;border-radius:20px"><img src="${IMG('t32')}"><span>おしたままで しぼる</span></button></div>
    <div class="controls" data-idle><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t32')}"><span>DEAL</span></button><button class="sideBtn" data-how>あそびかた<small>きまり</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('baccarat',[100,500,1000,5000,10000,'ALL'],100); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{ if(busy) return; side=b.dataset.s; TI.S.last.bcSide=side; TI.save(); Snd.click(); sel();
    say(side==='t'?'shock':'smile',side==='t'?'タイねらい？ 当たれば10倍よ':`${NM[side]}ね。いいわ`); });
  m.querySelector('[data-go]').onclick=go;
  const sq=q('[data-sq]'); const on=e=>{ e.preventDefault(); holding=true; }, off=()=>{ holding=false; };
  sq.onpointerdown=on; sq.onpointerup=off; sq.onpointerleave=off; sq.onpointercancel=off; sq.oncontextmenu=e=>e.preventDefault();
  m.querySelector('[data-how]').onclick=()=>howTo('バカラ',`<b>プレイヤー</b>と<b>バンカー</b>、どちらの合計が9に近いかを当てます。<br>合計は下1けただけ（例：7＋8＝15 → 5）。10・J・Q・Kは0、Aは1。3枚目を引くかはきまりで自動で決まります。<br><br>プレイヤーの勝ち：BET x2<br>バンカーの勝ち：BET x1.95<br>タイ（同じ数）：BET x10。タイのとき、プレイヤー・バンカーに賭けたBETは戻ります。<br><br><b>しぼり</b>：賭けた側の最後の1枚は伏せて配られます。下のボタンを押しているあいだ、カードが少しずつめくれます。<br>上の丸は今までの結果（P・B・T）です。`);
  side=TI.S.last.bcSide||'p'; sel(); road(); q('[data-bet]').textContent=fmt(bet.get());
  say('idle','いらっしゃい。プレイヤーか、バンカーか。最後の1枚は、あなたがしぼってね');
}
function sel(){ st.querySelectorAll('[data-s]').forEach(b=>b.classList.toggle('sel',b.dataset.s===side)); }
function road(){ q('[data-road]').innerHTML=hist.slice(-16).map(x=>`<i class="${x}">${x==='p'?'P':x==='b'?'B':'T'}</i>`).join('');
  let n=0; const last=hist[hist.length-1]; for(let i=hist.length-1;i>=0&&hist[i]===last;i--) n++;
  q('[data-stk]').textContent=(n>=3&&last!=='t'?`${NM[last]} ${n}連続　`:'')+(streak>=2?`あなた ${streak}連勝`:''); }
async function put(who,c,third,hidden){ const e=cardEl(c,{cls:'deal'+(third?' third':'')}); if(hidden){ e.classList.add('sqz'); e.appendChild(h('<div class="cov"></div>')); }
  q(who==='p'?'[data-hp]':'[data-hb]').appendChild(e); Snd.draw(); await sleep(420); return e; }
// しぼり：ボタンを押しているあいだカバーが下からめくれる。8秒さわらないと自動でめくる
function squeeze(el){ return new Promise(done=>{
  q('.bc').classList.add('sq'); sqK=0; let last=performance.now(), idle=0, tk=0;
  el.onpointerdown=e=>{ e.preventDefault(); holding=true; }; el.onpointerup=()=>holding=false; el.onpointerleave=()=>holding=false;
  const f=now=>{ const dt=Math.min(.05,(now-last)/1000); last=now;
    if(holding){ sqK=Math.min(1,sqK+dt*.55); idle=0; tk+=dt; if(tk>.18){ tk=0; Snd.tick(); } } else { idle+=dt; if(idle>8) sqK=Math.min(1,sqK+dt*.8); }
    el.querySelector('.cov').style.setProperty('--k',sqK);
    if(sqK>=1){ el.querySelector('.cov').remove(); el.classList.remove('sqz'); q('.bc').classList.remove('sq'); holding=false; el.animate([{transform:el.classList.contains('third')?'rotate(90deg) translateY(-14%) scale(1.25)':'scale(1.25)'},{transform:''}],{duration:350}); done(); return; }
    sqTimer=requestAnimationFrame(f); };
  sqTimer=requestAnimationFrame(f); }); }
async function go(){
  if(busy) return; Snd.init(); const b=bet.get(); if(b<=0||!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; bet.el.disabled=true; q('[data-go]').disabled=true; q('[data-pick]').style.pointerEvents='none'; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0'; setMsg('');
  ['[data-hp]','[data-hb]'].forEach(s=>q(s).innerHTML=''); q('[data-pp]').textContent='-'; q('[data-pb]').textContent='-'; q('[data-sp]').classList.remove('win'); q('[data-sb]').classList.remove('win');
  const r=BC.deal(draw), H={p:r.P,b:r.B};
  // しぼるのは、賭けた側（タイなら全体）の最後のカード
  const mine=side==='t'?r.order.length-1:r.order.map(o=>o[0]).lastIndexOf(side);
  const shown={p:[],b:[]}, up=()=>{ q('[data-pp]').textContent=shown.p.length?BC.pts(shown.p):'-'; q('[data-pb]').textContent=shown.b.length?BC.pts(shown.b):'-'; };
  say('idle','配るわね');
  for(let i=0;i<r.order.length;i++){ const [w,k]=r.order[i], c=H[w][k];
    if(i===4) await sleep(300);
    if(i===mine){
      if(i>=4) say('think',`${NM[w]}が3枚目を引くわ`);
      const el=await put(w,c,k===2,true);
      const other=w==='p'?'b':'p', need=shown[other].length?BC.pts(shown[other]):null;
      say('think',`さあ、しぼって…${need!==null&&i>=3?`${NM[other]}は${need}よ`:''}`,'sh'); setMsg('ボタンを押しているあいだ、カードがめくれる',true);
      Snd.drum(10,.1); await squeeze(el); shown[w].push(c); up(); Snd.draw(); await sleep(300);
    } else { await put(w,c,k===2); shown[w].push(c); up(); if(i===3&&r.natural) banner('ナチュラル','gold small'); }
  }
  const res=r.res; hist.push(res); if(res!=='t') q(res==='p'?'[data-sp]':'[data-sb]').classList.add('win');
  await sleep(250);
  const w=BC.payout(side,res,b);
  if(w>b){ streak++; gain(w); q('[data-win]').textContent=fmt(w); celebrate(w,b,q('.felt')); if(res==='t') banner('タイ！','gold');
    say('joy',res==='t'?'タイ的中！ すごい読みね':`${r.p}対${r.b}で${NM[res]}！ おめでとう`,'joy'); setMsg(`${NM[res]}の勝ち！ ${fmt(w)} あんこ`,true);
    const nb=setRec('baccarat','streak',streak), nm=setRec('baccarat','max',w); if((nb&&streak>=2)||nm) setTimeout(()=>banner('新記録！','gold small'),1000); }
  else if(w===b){ gain(w); q('[data-win]').textContent=fmt(w); Snd.coin(); say('shock',`${r.p}対${r.b}、タイよ。BETは戻すわ`); setMsg('タイ。BETが戻った'); }
  else { streak=0; Snd.lose(); say('cry',`${r.p}対${r.b}…${NM[res]}${res==='t'?'でした':'の勝ち'}`,'sad'); setMsg(`${NM[res]}${res==='t'?'でした':'の勝ち'}…`); }
  road(); q('[data-pick]').style.pointerEvents=''; busy=false; bet.el.disabled=false; q('[data-go]').disabled=false;
}
TI.add({id:'baccarat',area:'casino',name:'バカラ',
  mount(s){ st=s; css(); busy=false; render(); },
  unmount(){ cancelAnimationFrame(sqTimer); },
  busy:()=>busy,
});
})();
