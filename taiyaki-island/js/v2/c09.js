/* C09 緑のゼロ（統合仕様書2.3 第07章）
   0〜36の円盤。赤か黒（18/37で2倍）か、番号1つ（1/37で36倍、0も選べる）に1口だけ賭ける。
   掛け金は100あんこ（10枚）単位、上限5,000あんこ（500枚）。勝ったら、勝ち分だけを1/2で倍にする延長を1回選べる。 */
(function(){
const C=V2.C09, ID='C09', CAP=C.CAP*10;
let st,busy=false,amt=100,pick='r';
v2css('c09Css',`
.c09 .felt{display:flex;flex-direction:column;align-items:center;padding:6px 8px 8px;gap:6px}
.c09 .dealer{position:absolute;right:6px;top:6px;width:clamp(36px,12cqw,52px);z-index:2;filter:drop-shadow(0 3px 2px #0008)}
.c09 .wheelBox{position:relative;width:min(82cqw,calc(100cqh - 150px));min-width:120px;aspect-ratio:1;flex:none}
.c09 .wheelBox::before{content:"";position:absolute;left:50%;top:-4px;z-index:4;width:0;height:0;margin-left:-8px;border:8px solid transparent;border-top:12px solid #ffd23f;filter:drop-shadow(0 2px 1px #000a)}
.c09 svg.wh{width:100%;height:100%;transition:transform 3.2s cubic-bezier(.15,.6,.2,1)}
.c09 svg.wh text{font-family:"Dela Gothic One";font-size:4.6px;fill:#fff;text-anchor:middle}
.c09 .runner{position:absolute;left:50%;top:50%;width:13%;margin:-6.5% 0 0 -6.5%;z-index:3;transform:translateY(-300%);filter:drop-shadow(0 2px 2px #000a)}
.c09 .hub{position:absolute;left:50%;top:50%;width:34%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,#ffd23f,#8a5a08);box-shadow:0 0 0 3px #3a1a00;display:flex;align-items:center;justify-content:center;z-index:2}
.c09 .hub b{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(18px,7cqw,28px);color:#fff;-webkit-text-stroke:2px #3a1a00}
.c09 .hub b.r{color:#ff6b7b}.c09 .hub b.g{color:#7fe0a6}
.c09 .picks{width:100%;display:grid;grid-template-columns:1fr 1fr 1.3fr;gap:6px}
.c09 .picks button{height:44px;border:none;border-radius:12px;font-family:"Dela Gothic One";font-size:15px;color:#fff;box-shadow:0 3px 0 #0008;opacity:.6}
.c09 .picks button small{display:block;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:10px;opacity:.9}
.c09 .picks .r{background:linear-gradient(180deg,#e8304a,#9a0a1e)}.c09 .picks .k{background:linear-gradient(180deg,#3a3a4a,#111)}.c09 .picks .n{background:linear-gradient(180deg,#2fa86c,#11573a)}
.c09 .picks button.on{opacity:1;box-shadow:0 0 0 3px var(--gold),0 3px 0 #0008}
.c09 .amt{width:100%;display:flex;align-items:center;gap:5px}
.c09 .amt button{flex:none;height:38px;padding:0 10px;border:none;border-radius:10px;font-weight:800;font-size:12px;color:#ffd9c2;background:#2a1033;box-shadow:inset 0 0 0 2px #7a4a8a}
.c09 .amt div{flex:1;text-align:center;line-height:1.1}
.c09 .amt b{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(18px,6cqw,24px);color:var(--gold)}
.c09 .amt small{display:block;font-weight:800;font-size:10px;color:#e8c9b0}
.c09 .odds{font-weight:800;font-size:12px;color:#ffe9d6;text-align:center}
.c09 .odds b{font-family:"Dela Gothic One";font-weight:400;color:var(--gold)}
.c09 .nums{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin-bottom:10px}
.c09 .nums button{height:34px;border:none;border-radius:8px;font-family:"Dela Gothic One";font-size:13px;color:#fff}
.c09 .nums .r{background:#c8102e}.c09 .nums .k{background:#222}.c09 .nums .g{background:#2fa86c;grid-column:span 6}
`);
const q=x=>st.querySelector(x);
function msg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function wheelSVG(){
  const n=37, seg=360/n; let p='';
  C.ORDER.forEach((v,i)=>{ const a0=(i*seg-90-seg/2)*Math.PI/180, a1=((i+1)*seg-90-seg/2)*Math.PI/180, R=48, r=30;
    const pt=(a,rr)=>`${50+rr*Math.cos(a)},${50+rr*Math.sin(a)}`;
    const col=C.col(v)==='g'?'#2fa86c':C.col(v)==='r'?'#c8102e':'#1a1a22';
    p+=`<path d="M${pt(a0,r)} L${pt(a0,R)} A${R} ${R} 0 0 1 ${pt(a1,R)} L${pt(a1,r)} A${r} ${r} 0 0 0 ${pt(a0,r)}" fill="${col}" stroke="#d8b04a" stroke-width=".4"/>`;
    const am=(a0+a1)/2; p+=`<text x="${50+42*Math.cos(am)}" y="${50+42*Math.sin(am)+1.6}" transform="rotate(${i*seg} ${50+42*Math.cos(am)} ${50+42*Math.sin(am)})">${v}</text>`; });
  return `<svg class="wh" data-wh viewBox="0 0 100 100"><circle cx="50" cy="50" r="49.5" fill="#5a3a08"/>${p}</svg>`;
}
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine c09">
    <div class="cInfo"><span>1口だけ　100あんこ単位</span><span>上限 <b>${fmt(CAP)}</b></span><span class="sv">勝ち分だけで延長あり</span></div>
    ${cabinet('t-casino',`<div class="screen"><div class="felt"><div class="ring"></div>
      <img class="dealer" src="${IMG('t30')}">
      <div class="wheelBox">${wheelSVG()}<div class="hub"><b data-res>?</b></div><img class="runner" data-run src="${IMG('t00')}"></div>
      <div class="picks"><button class="r" data-p="r">赤<small>18/37で2倍</small></button><button class="k" data-p="k">黒<small>18/37で2倍</small></button><button class="n" data-p="n">番号 <span data-nv></span><small>1/37で36倍</small></button></div>
      <div class="amt"><button data-a="-100">−100</button><div><b data-amt>100</b><small data-mai>10枚</small></div><button data-a="100">＋100</button><button data-a="1000">＋1000</button></div>
      <div class="odds" data-odds></div>
    </div></div>`)}
    <div class="msg" data-msg>赤・黒・番号から1つ選んで 決定</div>
    <div class="controls"><button class="sideBtn" data-how>あそびかた<small>還元 97.3%</small></button><button class="bigBtn" data-go><img src="${IMG('t30')}"><span>決定</span></button><button class="sideBtn" data-map>マップ<small>ほかの台へ</small></button></div>
  </div>`);
  st.appendChild(m);
  q('.picks').onclick=e=>{ const b=e.target.closest('[data-p]'); if(!b||busy) return; Snd.click(); if(b.dataset.p==='n') return numPick(); pick=b.dataset.p; draw(); };
  q('.amt').onclick=e=>{ const b=e.target.closest('[data-a]'); if(!b||busy) return; Snd.click(); amt=Math.max(100,Math.min(CAP,amt+ +b.dataset.a)); draw(); };
  q('[data-go]').onclick=()=>{ Snd.init(); if(!busy) play(); };
  q('[data-map]').onclick=()=>{ if(!busy) renderIsland(); };
  q('[data-how]').onclick=()=>howTo('緑のゼロ',`0〜36の円盤をたい焼きが走り、止まった区画で決まります。0は緑。<br>賭けは1回に<b>1口だけ</b>。<b>赤か黒</b>なら18/37で総払出2倍、<b>番号1つ</b>なら1/37で36倍（0も選べます）。<br>掛け金は100あんこ（10枚）単位で、上限は5,000あんこ。<br>勝った回だけ、<b>勝ち分だけで延長</b>を1回選べます。0を除く36区画の奇数か偶数を当てれば勝ち分が2倍、外れれば勝ち分は0で元の掛け金は戻ります。`);
  draw();
}
let num=17;
function numPick(){
  const a=$('#ask'); a.innerHTML='';
  const d=h(`<div class="dlg"><h2>番号を選ぶ</h2><div class="c09"><div class="nums">${[0,...Array.from({length:36},(_,i)=>i+1)].map(n=>`<button class="${C.col(n)}" data-n="${n}">${n}</button>`).join('')}</div><div class="btns"><button class="pill dark">とじる</button></div></div>`);
  d.querySelector('.nums').onclick=e=>{ const b=e.target.closest('[data-n]'); if(!b) return; Snd.click(); num=+b.dataset.n; pick='n'; a.classList.remove('show'); draw(); };
  d.querySelector('.pill').onclick=()=>a.classList.remove('show');
  a.appendChild(d); a.classList.add('show');
}
function draw(){
  amt=Math.min(amt,Math.max(100,Math.floor(TI.S.hand/100)*100));
  q('[data-amt]').textContent=fmt(amt); q('[data-mai]').textContent=`${amt/10}枚`;
  q('.picks').querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('on',b.dataset.p===pick)); q('[data-nv]').textContent=num;
  const col=pick!=='n', win=col?amt*2:amt*36;
  q('[data-odds]').innerHTML=`${col?(pick==='r'?'赤':'黒'):num+'番'}　的中率 <b>${col?'18/37':'1/37'}</b>　当たれば総払出 <b>${fmt(win)}</b>`;
}
async function play(){
  if(TI.S.hand<100){ msg('100あんこから賭けられます'); return; }
  const bet=amt, pk=pick==='n'?num:pick;
  if(!TI.begin(ID,bet)){ msg('あんこが足りないよ'); return; }
  busy=true; q('[data-go]').disabled=true;
  const n=C.spin(), payout=C.pay(bet,pk,n); TI.S.pend.res={pay:payout,n}; TI.save();
  msg('たい焼きが走る…'); q('[data-res]').textContent='?'; q('[data-res]').className='';
  // 円盤を回し、たい焼きが止まった区画の上に来るように
  const idx=C.ORDER.indexOf(n), seg=360/37, wh=q('[data-wh]');
  const cur=+(wh.dataset.r||0), target=cur+360*4+(360-((cur%360)+idx*seg)%360);
  wh.style.transform=`rotate(${target}deg)`; wh.dataset.r=target;
  const run=q('[data-run]'); const t0=performance.now();
  await new Promise(r=>{ const f=()=>{ const t=Math.min(1,(performance.now()-t0)/3200), a=(1-Math.pow(1-t,3))*360*6-90, R=st.querySelector('.wheelBox').clientWidth*.39;
    run.style.transform=`translate(${Math.cos(a*Math.PI/180)*R}px,${Math.sin(a*Math.PI/180)*R}px) rotate(${a+90}deg)`; if(t<1&&st.isConnected) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); });
  Snd.drum(6); await sleep(450); if(!st.isConnected) return;
  const rb=q('[data-res]'); rb.textContent=n; rb.className=C.col(n);
  TI.finish(ID,bet,payout,{});
  let fin=payout;
  if(payout>bet){ celebrate(payout,bet,q('.wheelBox')); msg(`${n}　当たり！ 総払出 ${fmt(payout)}`,true); await sleep(900); fin=await extend(bet,payout); }
  else { Snd.lose(); msg(`${n}${n===0?'（緑）':''}　はずれ`); await sleep(1300); }
  busy=false; q('[data-go]').disabled=false; amt=100; draw();
  TI.result(st,{bet,pay:fin,face:fin>bet?'t30':'t15',title:fin>bet?`＋${fmt(fin-bet)}`:undefined,tip:pick==='n'?'番号は1/37。0も同じ確率で選べます。':'赤黒は0（緑）が出ると負け。長く遊ぶと還元は97.3%です。',again:()=>{}});
}
async function extend(bet,payout){
  const net=payout-bet;
  const v=await ask({title:'勝ち分だけで延長',face:'t30',body:`元の${fmt(bet)}は手元に残し、勝ち分${fmt(net)}だけを使います。\n0を除く1〜36の奇数か偶数を当てれば ${fmt(bet+net*2)}、外れれば ${fmt(bet)}。\n見送れば ${fmt(payout)} で確定`,
    buttons:[{label:'奇数に延長',value:1},{label:'偶数に延長',value:0},{label:`見送る ${fmt(payout)}`,value:-1,cls:'dark'}]});
  if(v===-1||!st.isConnected) return payout;
  const r=1+ri(36), win=(r%2)===v; const fin=V2.extend(bet,payout,win);
  q('[data-res]').textContent=r; q('[data-res]').className=C.col(r); Snd.drum(5); await sleep(500);
  TI.adjust(ID,fin-payout);
  if(win){ celebrate(fin,bet,q('.wheelBox')); msg(`${r}　延長成功 ${fmt(fin)}`,true); } else { Snd.lose(); msg(`${r}　延長は外れ。${fmt(fin)}で確定`); }
  await sleep(700); return fin;
}
TI.add({id:ID,no:'C09',area:'C',name:'緑のゼロ',img:'t30',sec:12,kind:'luck',prices:[100,CAP],maxPay:'36倍',
  mount(s){ st=s; busy=false; render(); },
  unmount(){ busy=false; },
  busy:()=>busy,
});
})();
