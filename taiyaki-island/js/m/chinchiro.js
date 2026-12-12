/* カジノ：チンチロ
   親（たい焼き大将）が先にサイコロ3つをどんぶりに振る。役が出るまで3回まで。
   親がシゴロ以上なら即負け、ヒフミなら即勝ち。目のときはあなたが振って、強いほうが勝ち。
   強い役ほど配当が大きく、親に強い役が出ると BET の何倍かとられることもある */
(function(){
let st,bet,busy=false;
const PIPS={1:[[50,50]],2:[[28,28],[72,72]],3:[[25,25],[50,50],[75,75]],4:[[28,28],[72,28],[28,72],[72,72]],5:[[26,26],[74,26],[50,50],[26,74],[74,74]],6:[[28,24],[72,24],[28,50],[72,50],[28,76],[72,76]]};
const dieSvg=n=>`<svg viewBox="0 0 100 100"><rect x="4" y="4" width="92" height="92" rx="20" fill="#fffdf6" stroke="#5a1e00" stroke-width="5"/>${PIPS[n].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${n===1?17:10}" fill="${n===1?'#d8173b':'#2a1406'}"/>`).join('')}</svg>`;
function css(){ if($('#ccCss')) return; document.head.appendChild(h(`<style id="ccCss">
.cc .felt{display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:8px}
.cc .who{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:800;color:#ffe9d6;width:100%;justify-content:center}
.cc .who img{width:min(84px,17cqh);filter:drop-shadow(0 4px 4px #0006);animation:bob 1.3s ease-in-out infinite}
.cc .bub{background:#fff;color:#5a1e00;border-radius:14px;padding:6px 12px;font-family:"Dela Gothic One";font-size:clamp(14px,4.6cqw,18px);position:relative;box-shadow:0 0 0 3px #5a1e00}
.cc .bub::before{content:"";position:absolute;left:-10px;top:50%;margin-top:-6px;border:6px solid transparent;border-right-color:#fff}
.cc .bowl{position:relative;width:min(82cqw,78cqh);aspect-ratio:2/1.1;border-radius:50% 50% 50% 50%/22% 22% 90% 90%;
  background:radial-gradient(ellipse at 50% 0%,#fff 0 58%,transparent 59%),linear-gradient(180deg,#f4e7cf,#e2cfa8);box-shadow:inset 0 -10px 0 #c9a46a,0 6px 0 #5a1e00,0 10px 16px #0007;overflow:hidden}
.cc .bowl::before{content:"";position:absolute;left:0;right:0;bottom:10%;height:18%;background:url(img/bg-pattern.png) center/40px;opacity:.35}
.cc .bowl .in{position:absolute;left:12%;right:12%;top:6%;height:56%;border-radius:50%;background:radial-gradient(ellipse at 50% 30%,#fffdf6,#e8dcc4)}
.cc .die{position:absolute;width:20%;aspect-ratio:1;transition:left .35s,top .35s,transform .35s}
.cc .die svg{width:100%;height:100%;filter:drop-shadow(0 3px 2px #0005)}
.cc .die.out{opacity:.35}
.cc .hand{font-family:"Dela Gothic One";font-size:clamp(20px,7cqw,30px);color:var(--gold);min-height:30px;text-shadow:0 2px 0 #000}
.cc .tries{display:flex;gap:5px}.cc .tries i{width:12px;height:12px;border-radius:50%;background:#ffffff33}.cc .tries i.on{background:var(--gold)}
.cc .score{display:grid;grid-template-columns:1fr 1fr;gap:6px;width:100%}
.cc .score div{border-radius:12px;background:#0005;box-shadow:inset 0 0 0 1px #ffd23f44;padding:5px 6px;text-align:center;font-size:12px;font-weight:800;color:#ffe9d6}
.cc .score b{display:block;font-family:"Dela Gothic One";font-size:19px;color:#fff;font-weight:400;min-height:20px}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
// 役：r=強さ, m=倍率, n=名前
function hand(a){ const [x,y,z]=[...a].sort((p,q)=>p-q);
  if(x===z) return x===1?{r:100,m:5,n:'ピンゾロ'}:{r:50+x,m:3,n:`${x}のゾロ目`};
  if(x===4&&y===5&&z===6) return {r:40,m:2,n:'シゴロ'};
  if(x===1&&y===2&&z===3) return {r:-1,m:2,n:'ヒフミ'};
  if(x===y) return {r:z,m:1,n:`${z}の目`}; if(y===z) return {r:x,m:1,n:`${x}の目`};
  return null; }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine cc">${infoRow()}
    ${cabinet('t-casino',`<div class="screen" style="padding:6px;background:linear-gradient(180deg,#e9c46a,#9a6a10)"><div class="felt">
      <div class="who"><img data-face src="${IMG('t03')}"><div class="bub" data-bub>さあ、張った張った！</div></div>
      <div class="bowl"><div class="in"></div>${[0,1,2].map(i=>`<div class="die" data-d="${i}" style="left:${22+i*20}%;top:18%">${dieSvg(i+4)}</div>`).join('')}</div>
      <div class="hand" data-hand></div><div class="tries" data-tries><i></i><i></i><i></i></div>
      <div class="score"><div>親（たい焼き大将）<b data-oh>-</b></div><div>あなた<b data-mh>-</b></div></div>
    </div></div>`)}
    <div class="msg" data-msg>BETして 勝負</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t03')}"><span>勝負</span></button><button class="sideBtn" data-how>あそびかた<small>役のきまり</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('chinchiro',[100,500,1000,5000,10000],100); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onclick=go;
  m.querySelector('[data-how]').onclick=()=>howTo('チンチロ',`サイコロ3つをどんぶりに振って、役の強さで勝負します。役が出るまで3回まで振れます。<br><table class="payTbl"><tr><td>ピンゾロ（1・1・1）</td><td>5倍</td></tr><tr><td>ゾロ目（同じ数3つ）</td><td>3倍</td></tr><tr><td>シゴロ（4・5・6）</td><td>2倍</td></tr><tr><td>目（2つそろって残り1つの数。6が一番強い）</td><td>1倍</td></tr><tr><td>目なし（3回とも役なし）</td><td>負け</td></tr><tr><td>ヒフミ（1・2・3）</td><td>2倍はらう</td></tr></table><br>先に親が振ります。親がシゴロ以上なら、その倍率で<b>あなたの負け</b>。親がヒフミなら<b>あなたの勝ち（2倍）</b>。<br>親が目なら、あなたが振って強いほうが勝ち。勝つと自分の役の倍率ぶん、もらえます。同じ強さは引き分け。<br><br>倍率が2倍以上で負けると、BETのほかに手持ちのあんこからもはらいます（ある分だけ）。`);
  q('[data-bet]').textContent=fmt(bet.get());
}
async function throwDice(){
  const ds=[...st.querySelectorAll('.die')], v=[0,0,0].map(()=>1+ri(6));
  for(let k=0;k<8;k++){ ds.forEach(d=>{ d.style.left=rand(14,62)+'%'; d.style.top=rand(4,40)+'%'; d.style.transform=`rotate(${rand(-180,180)}deg)`; d.innerHTML=dieSvg(1+ri(6)); }); Snd.tick(); await sleep(70+k*14); }
  ds.forEach((d,i)=>{ d.innerHTML=dieSvg(v[i]); d.style.left=(18+i*22+rand(-4,4))+'%'; d.style.top=rand(14,30)+'%'; d.style.transform=`rotate(${rand(-25,25)}deg)`; });
  Snd.stop(); await sleep(380); return v;
}
async function rollSet(who){
  const tr=q('[data-tries]').children; [...tr].forEach(t=>t.classList.remove('on'));
  for(let i=0;i<3;i++){
    tr[i].classList.add('on'); q('[data-hand]').textContent='';
    if(who==='me'){ q('[data-go]').disabled=false; q('[data-go] span').textContent=i?'もう一回':'振る'; setMsg(i?'目なし…もう一回振って':'あなたの番。振って！',true); await new Promise(r=>q('[data-go]').onclick=()=>{ Snd.click(); r(); }); q('[data-go]').disabled=true; }
    else { q('[data-bub]').textContent=i?'もう一回…':'それっ！'; await sleep(i?450:250); }
    const hd=hand(await throwDice());
    if(hd){ q('[data-hand]').textContent=hd.n; if(hd.r>=40){ banner(hd.n,'gold'); Snd.big(); } else if(hd.r<0){ Snd.lose(); } else Snd.reach(); return hd; }
    q('[data-hand]').textContent='目なし'; await sleep(450);
  }
  return {r:0,m:1,n:'目なし'};
}
async function go(){
  if(busy) return; Snd.init(); const b=bet.get(); if(b<=0||!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; bet.el.disabled=true; q('[data-go]').disabled=true; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0';
  q('[data-oh]').textContent='-'; q('[data-mh]').textContent='-'; setMsg('親が振ります');
  q('[data-face]').src=IMG('t03');
  const O=await rollSet('op'); q('[data-oh]').textContent=O.n;
  let p=0, txt='';
  if(O.r>=40){ p=-O.m; txt=`親が${O.n}…`; q('[data-face]').src=IMG('t04'); q('[data-bub]').textContent='わはは！'; }
  else if(O.r<0){ p=2; txt='親がヒフミ！ あなたの勝ち'; q('[data-face]').src=IMG('t15'); q('[data-bub]').textContent='しまった…'; }
  else {
    q('[data-bub]').textContent=O.r?`${O.n}だ。さあ振れ！`:'目なしか…さあ振れ！'; await sleep(600);
    const M=await rollSet('me'); q('[data-mh]').textContent=M.n;
    if(M.r<0){ p=-2; txt='ヒフミ…2倍はらい'; q('[data-face]').src=IMG('t04'); q('[data-bub]').textContent='わはは！'; }
    else if(M.r>O.r){ p=M.m; txt=`${M.n}で勝ち！`; q('[data-face]').src=IMG('t15'); q('[data-bub]').textContent='まいった…'; }
    else if(M.r<O.r){ p=-1; txt='負け…'; q('[data-face]').src=IMG('t04'); q('[data-bub]').textContent='いただき！'; }
    else { p=0; txt='引き分け。BETが戻った'; q('[data-face]').src=IMG('t10'); q('[data-bub]').textContent='引き分けか'; }
  }
  await sleep(300);
  if(p>0){ const w=b*(1+p); gain(w); q('[data-win]').textContent=fmt(w); celebrate(w,b,q('.bowl')); setMsg(`${txt} ${fmt(w)} あんこ`,true); }
  else if(p===0){ gain(b); q('[data-win]').textContent=fmt(b); Snd.coin(); setMsg(txt); }
  else { const extra=Math.min(anko(),b*(-p-1)); if(extra>0) setAnko(anko()-extra); Snd.lose(); shake(-p>=3); setMsg(extra>0?`${txt} さらに ${fmt(extra)} はらった`:txt); }
  q('[data-go] span').textContent='勝負'; q('[data-go]').onclick=go; q('[data-go]').disabled=false; bet.el.disabled=false; busy=false;
}
TI.add({id:'chinchiro',area:'casino',name:'チンチロ',
  mount(s){ st=s; css(); busy=false; render(); },
  busy:()=>busy,
});
})();
