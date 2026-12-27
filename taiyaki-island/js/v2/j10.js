/* J10 メダル中央駅（統合仕様書2.3 第08章）
   1回100あんこ（10枚）固定。うち1枚を共通ジャックポットに積み立てる。抽選値0〜9でジャックポット。
   普通10枚（元返し）50%、急行50枚4%、特急500枚0.2%。急行は秘密駅への挑戦（1/5で250枚、4/5で0枚）を選べる。
   行き先とタップは演出だけで、結果は発車前に決まっている。 */
(function(){
const J=V2.J, ID='J10', COST=J.COST*10;
const DEST=[['海辺','t37'],['山の湯','t36'],['港町','t28'],['島の奥','t29']];
const STOP={none:1,futsu:3,kyuko:6,tokkyu:9,jp:10};
const KNAME={none:'回送',futsu:'普通',kyuko:'急行',tokkyu:'特急',jp:'ジャックポット'};
let cc,st,busy=false,dest=0;
v2css('j10Css',`
.j10 .paper{display:flex;flex-direction:column;background:linear-gradient(180deg,#2a1a05,#4a2a05 40%,#1e0f05)}
.j10 .jp{margin:8px 8px 0;padding:6px 8px;border-radius:12px;text-align:center;background:linear-gradient(180deg,#5a2a05,#1e0f05);box-shadow:inset 0 0 0 2px #e0a020,0 0 18px #ffb02a55}
.j10 .jp small{display:block;font-weight:800;font-size:10px;color:#ffe9b0}
.j10 .jp b{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(24px,9cqw,38px);color:var(--gold);text-shadow:0 0 14px #ff9e1b}
.j10 .jp span{font-weight:800;font-size:10px;color:#e8c9b0}
.j10 .line{position:relative;flex:1;min-height:0;margin:8px}
.j10 .line svg{position:absolute;inset:0;width:100%;height:100%}
.j10 .line svg path{fill:none;stroke:#6a4a1a;stroke-width:7;stroke-linecap:round;stroke-linejoin:round}
.j10 .line svg path.t{stroke:#c9a46a;stroke-width:2;stroke-dasharray:3 5}
.j10 .st{position:absolute;transform:translate(-50%,calc(clamp(20px,6.5cqw,28px) / -2));display:flex;flex-direction:column;align-items:center;gap:1px;z-index:2}
.j10 .st i{width:clamp(20px,6.5cqw,28px);aspect-ratio:1;border-radius:50%;background:#3a2a10;box-shadow:inset 0 0 0 3px #8a6a3a}
.j10 .st small{font-weight:800;font-size:clamp(11px,3.6cqw,14px);color:#f3dcb4;white-space:nowrap;line-height:1.2}
.j10 .st em{font-style:normal;font-family:"Dela Gothic One";font-size:clamp(11px,3.6cqw,14px);color:var(--gold);white-space:nowrap;line-height:1.1}
.j10 .st.on i{background:radial-gradient(circle,#fff6c8,#ffd23f);box-shadow:0 0 12px #ffd23f,inset 0 0 0 3px #fff}
.j10 .st.on small{color:#ffe9b0}
.j10 .st.f i{box-shadow:inset 0 0 0 3px #f3dcb4}.j10 .st.k i{box-shadow:inset 0 0 0 4px #4a7aff}.j10 .st.t i{box-shadow:inset 0 0 0 4px #ff2b4a}.j10 .st.x i{box-shadow:inset 0 0 0 4px #ffd23f}
.j10 .st.k em{color:#9ad0ff}.j10 .st.t em{color:#ff8aa0}
.j10 .st.gold i{background:radial-gradient(circle,#fff,#ffd23f);box-shadow:0 0 18px #fff,0 0 30px #ffd23f}
.j10 .train{position:absolute;z-index:4;width:clamp(44px,13cqw,60px);height:clamp(26px,8cqw,34px);transform:translate(-50%,-90%);transition:left .38s linear,top .38s linear}
.j10 .train::before{content:"";position:absolute;inset:20% 0 0 0;border-radius:10px 40% 6px 6px;background:linear-gradient(180deg,#2a5ac8,#1a3a86);box-shadow:inset 0 0 0 2px #0b1f5a}
.j10 .train.gold::before{background:linear-gradient(180deg,#fff6c8,#ffd23f 50%,#c98a12);box-shadow:inset 0 0 0 2px #8a5a08,0 0 20px #ffd23f}
.j10 .train img{position:absolute;left:24%;top:-6%;width:54%}
.j10 .dest{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:0 8px 8px}
.j10 .dest button{height:40px;border:none;border-radius:10px;display:flex;align-items:center;justify-content:center;gap:2px;font-weight:800;font-size:11px;color:#ffe9b0;background:#3a2a10;box-shadow:inset 0 0 0 2px #8a6a3a}
.j10 .dest img{width:22px}
.j10 .dest button.on{background:linear-gradient(180deg,#fff1b8,#ffc23a);color:#5a1e00;box-shadow:0 0 0 2px #8a4b0f}
.j10 .board{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);z-index:6;padding:6px 14px;border-radius:10px;background:#0b0b10;box-shadow:0 0 0 3px #e0a020;font-family:"Dela Gothic One";font-size:clamp(18px,6cqw,26px);color:#ffb02a;white-space:nowrap;animation:pop .3s}
.j10 .board.k{color:#9ad0ff}.j10 .board.t{color:#ff6b8b}.j10 .board.jp{color:var(--gold);text-shadow:0 0 12px #ff9e1b}
`);
const q=x=>st.querySelector(x);
function msg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
// 10駅を2段のS字に並べる
const SP=Array.from({length:10},(_,i)=>{ const row=Math.floor(i/5), c=i%5; return [row?88-c*19:12+c*19, row?76:20]; });
// 止まった駅で払い出しが決まる（普通は3駅目、急行は6駅目、特急は9駅目、ジャックポットは秘密駅まで）
const PRIZE={2:['f','普通 100'],5:['k','急行 500'],8:['t','特急 5,000'],9:['x','JP']};
const SN=['始発','一の辻','二番町','三つ橋','四ツ角','五稜','六地蔵','七曲','八重浜','秘密駅'];
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine j10">
    ${cabinet('t-jp',`<div class="screen"><div class="paper">
      <div class="jp"><small>共通ジャックポット</small><b data-jp>0</b><span data-jn></span></div>
      <div class="line"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M12 20 L88 20 Q98 20 98 48 Q98 76 88 76 L12 76"/><path class="t" d="M12 20 L88 20 Q98 20 98 48 Q98 76 88 76 L12 76"/></svg>
        ${SP.map(([x,y],i)=>`<div class="st ${PRIZE[i]?PRIZE[i][0]:''}" data-s="${i}" style="left:${x}%;top:${y}%"><i></i><small>${SN[i]}</small>${PRIZE[i]?`<em>${PRIZE[i][1]}</em>`:''}</div>`).join('')}
        <div class="train" data-tr style="left:${SP[0][0]}%;top:${SP[0][1]}%"><img src="${IMG('t03')}"></div></div>
      <div class="dest">${DEST.map(([n,k],i)=>`<button data-d="${i}"><img src="${IMG(k)}">${n}</button>`).join('')}</div>
    </div></div>`)}
    <div class="msg" data-msg>行き先を選んで 発車</div>
  </div>`);
  cc=creditCtl({id:ID,fixed:COST,go:'発車',onHow:()=>{},onGo:()=>{ if(!busy) go(); }});
  m.prepend(cc.credit); m.append(cc.ctl,cc.ctl2); cc.draw();
  st.appendChild(m);
  q('.dest').onclick=e=>{ const b=e.target.closest('[data-d]'); if(!b||busy) return; Snd.click(); dest=+b.dataset.d; drawDest(); };
  q('[data-how]').onclick=()=>howTo('メダル中央駅',`1回<b>100あんこ</b>固定。うち10あんこが共通ジャックポットに積み立てられます。<br>発車前に結果は決まっていて、行き先やタップは演出だけです。<table class="payTbl"><tr><td>普通（3駅目）</td><td>50%　100</td></tr><tr><td>急行（6駅目）</td><td>4%　500</td></tr><tr><td>特急（9駅目）</td><td>0.2%　5,000</td></tr><tr><td>ジャックポット（秘密駅）</td><td>0.1%　表示額＋10</td></tr></table>急行のときだけ、500を受け取るか、終点を通過して<b>秘密駅に挑戦</b>（1/5で2,500、4/5で0）するかを選べます。<br>ジャックポットは当たると全額をもらえ、表示は5,000に戻ります。`);
  drawDest(); drawJP();
}
function drawDest(){ q('.dest').querySelectorAll('[data-d]').forEach(b=>b.classList.toggle('on',+b.dataset.d===dest)); }
function drawJP(){ q('[data-jp]').textContent=fmt(TI.S.jp*10); q('[data-jn]').textContent=`この回で当たれば ${fmt((TI.S.jp+1)*10)}`; drawWallet(); }
async function trainTo(i){ const [x,y]=SP[i]; const t=q('[data-tr]'); t.style.left=x+'%'; t.style.top=y+'%'; q(`[data-s="${i}"]`).classList.add('on'); Snd.tone(440+i*40,.08,'square',.04); await sleep(400); }
async function go(){
  if(!TI.begin(ID,COST)){ msg('あんこが足りないよ'); return; }
  busy=true; cc.lock(true); cc.go(null,true);
  const d=ri(10000), r=J.play(ID,TI.S.jp,d), pay=r.m*10;
  TI.S.jp=r.jpAfter; TI.S.pend.res={pay,d,k:r.k,jpAfter:r.jpAfter}; TI.save();
  if(r.k!=='jp') drawJP(); else { q('[data-jp]').textContent=fmt(pay); }
  st.querySelectorAll('.st').forEach(s=>s.classList.remove('on','gold')); const tr=q('[data-tr]'); tr.classList.toggle('gold',r.k==='jp');
  tr.style.transition='none'; tr.style.left=SP[0][0]+'%'; tr.style.top=SP[0][1]+'%'; void tr.offsetWidth; tr.style.transition='';
  msg(`${DEST[dest][0]}行き 発車！`); Snd.reach(); await sleep(500);
  const last=STOP[r.k]-1;
  for(let i=1;i<=last;i++){ if(!st.isConnected) return; await trainTo(i); if(i===2&&r.k!=='none') Snd.drum(3); }
  if(!st.isConnected) return;
  q('.paper').insertAdjacentHTML('beforeend',`<div class="board ${r.k==='kyuko'?'k':r.k==='tokkyu'?'t':r.k==='jp'?'jp':''}">${r.k==='none'?'回送　ここまで':KNAME[r.k]+'　'+fmt(pay)}</div>`);
  if(r.k==='jp'){ st.querySelectorAll('.st').forEach(s=>s.classList.add('gold')); Snd.big(); flash('#ffd23f'); shake(true); party(4000); rain(60,{img:'t03'}); banner('ジャックポット！','gold'); }
  else if(r.k==='none') Snd.lose(); else if(r.k==='futsu') Snd.coin(); else celebrate(pay,COST,q('.line'));
  await sleep(1200); q('.board')?.remove();
  TI.finish(ID,COST,pay,{});
  let fin=pay;
  if(r.k==='kyuko'&&st.isConnected){
    const v=await Promise.race([ask({title:'急行が終点に着いた',face:'t03',body:`秘密駅に着けば ${fmt(2500)}（5回に1回）\n着かなければ 0\n受け取れば ${fmt(500)}\n8秒で受け取ります`,buttons:[{label:`受け取る ${fmt(500)}`,value:0,cls:'mint'},{label:'秘密駅に挑戦',value:1}]}),sleep(8000).then(()=>{ $('#ask').classList.remove('show'); return 0; })]);
    if(v===1){ msg('終点を通過… 秘密駅へ'); for(let i=7;i<=9&&st.isConnected;i++) await trainTo(i);
      const win=Math.random()<.2; fin=J.J10ex(win)*10; TI.adjust(ID,fin-pay);
      if(win){ celebrate(fin,COST,q('.line')); msg(`秘密駅に到着 ${fmt(fin)}`,true); } else { Snd.lose(); msg('秘密駅は見つからなかった。0'); }
      await sleep(900); }
  }
  busy=false; cc.lock(false); cc.go(null,false); drawJP();
  msg(fin>0?`${KNAME[r.k]} ${fmt(fin)}`:'はずれ。次の発車へ',fin>COST);
  if(r.k==='jp'||r.k==='tokkyu'||(r.k==='kyuko')) TI.result(st,{pay:fin,again:()=>{}});
}
TI.add({id:ID,no:'J10',area:'J',name:'メダル中央駅',img:'t03',sec:45,kind:'luck',prices:[COST],maxPay:'JP',
  mount(s){ st=s; busy=false; render(); },
  unmount(){ busy=false; },
  busy:()=>busy,
});
})();
