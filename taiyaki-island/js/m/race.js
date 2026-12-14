/* ゲームコーナー：たい焼きレース（森さんの案）
   楽しさ：どのたい焼きが勝つかを予想して、ボタンを押すたびに1口ずつ賭けを積む。本命で手がたく、大穴で一発、2匹に分けて保険。
   抜きつ抜かれつのレースを見守るドキドキ。ルールは js/logic/race.js */
(function(){
let st,bet,busy=false,phase='idle',L=[],bets=[0,0,0,0,0],unit=0,raf=0,plan=[];
const LOOK=[{img:'t37',f:'none',c:'#c8102e'},{img:'t38',f:'hue-rotate(18deg) saturate(1.4) brightness(1.15)',c:'#e0a000'},{img:'t37',f:'hue-rotate(62deg) saturate(.55) brightness(.92)',c:'#2f9a4a'},{img:'t38',f:'brightness(.62) saturate(1.2)',c:'#6a3a1a'},{img:'t37',f:'brightness(1.3) saturate(.35)',c:'#8a8a9a'}];
function css(){ if($('#rcCss')) return; document.head.appendChild(h(`<style id="rcCss">
.rc .paper{display:flex;flex-direction:column;gap:4px;padding:32px 6px 6px}
.rc .strip{display:flex;align-items:center;gap:6px;font-family:"Dela Gothic One";font-size:clamp(11px,3.3cqw,14px);color:#8a4b0f;padding:0 2px}
.rc .strip b{font-weight:400;color:#c8102e}
.rc .strip .clr{margin-left:auto;border:none;border-radius:10px;padding:3px 10px;font-family:"Dela Gothic One";font-size:12px;color:#fff;background:linear-gradient(180deg,#5a3a6a,#2a1033);box-shadow:0 2px 0 #120616}
.rc .strip .clr:disabled{opacity:.4}
.rc .lanes{flex:1;min-height:0;display:flex;flex-direction:column;gap:3px}
.rc .ln{flex:1;min-height:0;display:flex;gap:4px;align-items:stretch}
.rc .bt{flex:none;width:36%;border:none;border-radius:10px;padding:2px 4px 2px 6px;display:grid;grid-template-columns:auto 1fr auto;grid-template-rows:1fr 1fr;align-items:center;column-gap:4px;text-align:left;
  background:linear-gradient(180deg,#fffaf0,#f0dcb4);box-shadow:inset 0 -3px 0 #d9b98a,inset 0 0 0 2px var(--lc);font-family:"Dela Gothic One";color:#5a1e00;line-height:1.05}
.rc .bt:active{transform:translateY(2px)}
.rc .bt .no{grid-row:1/3;width:clamp(18px,5.6cqw,24px);aspect-ratio:1;border-radius:50%;background:var(--lc);color:#fff;display:flex;align-items:center;justify-content:center;font-size:clamp(11px,3.4cqw,14px)}
.rc .bt .nm{font-size:clamp(10px,3cqw,13px);white-space:nowrap;overflow:hidden;text-overflow:clip}
.rc .bt .od{font-size:clamp(13px,4cqw,17px);color:#c8102e;justify-self:end}
.rc .bt .cd{font-family:"M PLUS Rounded 1c";font-weight:800;font-size:10px;color:#8a4b0f}
.rc .bt .cd.up{color:#c8102e}.rc .bt .cd.down{color:#5a6a8a}
.rc .bt .kc{justify-self:end;font-size:clamp(11px,3.3cqw,14px);color:#fff;background:#c8102e;border-radius:8px;padding:0 5px;visibility:hidden}
.rc .bt.on{background:linear-gradient(180deg,#fff1b8,#ffc23a);box-shadow:inset 0 -3px 0 #d98a00,0 0 0 2px #c8102e,0 0 10px #ffd23f}
.rc .bt.on .kc{visibility:visible}
.rc .bt:disabled{filter:none}
.rc .bt.off{opacity:.5}
.rc .tr{position:relative;flex:1;min-width:0;border-radius:10px;overflow:hidden;background:repeating-linear-gradient(90deg,#7ec46b 0 22px,#72b860 22px 44px);box-shadow:inset 0 0 0 2px #3f7a32,inset 0 -6px 0 #5a9a4a}
.rc .tr::after{content:"";position:absolute;right:8%;top:0;bottom:0;width:6px;background:repeating-linear-gradient(180deg,#fff 0 6px,#222 6px 12px);opacity:.9}
.rc .rn{position:absolute;left:0;bottom:6%;height:86%;aspect-ratio:1;z-index:2}
.rc .rn img{width:100%;height:100%;object-fit:contain;filter:var(--rf) drop-shadow(0 2px 1px #0006)}
.rc.go .rn img{animation:rcRun .22s ease-in-out infinite alternate}
@keyframes rcRun{from{transform:translateY(0) rotate(-6deg)}to{transform:translateY(-10%) rotate(6deg)}}
.rc .tr.win{box-shadow:inset 0 0 0 3px #ffd23f,0 0 14px #ffd23f}
.rc .tr .pl{position:absolute;right:10%;top:50%;translate:0 -50%;font-family:"Dela Gothic One";font-size:clamp(12px,3.6cqw,16px);color:#fff;-webkit-text-stroke:1px #5a1e00;paint-order:stroke;z-index:3}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine rc">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper">
      <div class="nHud c"><span>たい焼きレース</span></div>
      <div class="strip"><span>賭け <b data-tot>0</b>/10口・2匹まで</span><button class="clr" data-clr>とりけし</button></div>
      <div class="lanes">${[0,1,2,3,4].map(i=>`<div class="ln"><button class="bt" data-b="${i}" style="--lc:${LOOK[i].c}"><span class="no">${i+1}</span><span class="nm" data-nm></span><span class="od" data-od></span><span class="cd" data-cd></span><span class="kc" data-kc></span></button>
        <div class="tr" data-tr="${i}"><div class="rn" style="--rf:${LOOK[i].f}"><img src="${IMG(LOOK[i].img)}"></div></div></div>`).join('')}</div>
    </div></div>`)}
    <div class="msg" data-msg></div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t38')}"><span>スタート</span></button><button class="sideBtn" data-how>あそびかた<small>オッズ</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('race',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el);
  bet.onchange=()=>upd();
  st.querySelectorAll('[data-b]').forEach(b=>b.onpointerdown=e=>{ e.preventDefault(); addBet(+b.dataset.b); });
  q('[data-clr]').onclick=()=>{ if(busy) return; Snd.click(); bets=[0,0,0,0,0]; upd(); setMsg('賭けを とりけした'); };
  m.querySelector('[data-go]').onpointerdown=e=>{ e.preventDefault(); Snd.init(); run(); };
  m.querySelector('[data-how]').onclick=()=>howTo('たい焼きレース',`5匹のたい焼きが走ります。どれが<b>1着</b>になるかを当てるゲームです。<br>左のボタンを<b>押すたびに1口</b>ずつ賭けられます（1口 = BET）。同時に賭けられるのは<b>2匹まで</b>、1レース<b>10口まで</b>。<br>当たったら、賭けた口数 x オッズ。<br><br>オッズが低いほど強いたい焼き。x2.3 は5回に2回くらい、x13 は14回に1回くらい勝ちます。「調子」はあてになるのが7割くらい。<br>1匹にしぼるか、2匹に分けて保険をかけるか。`);
  newCard();
}
function newCard(){ L=RC.card(); bets=[0,0,0,0,0];
  st.querySelectorAll('[data-b]').forEach((b,i)=>{ b.querySelector('[data-nm]').textContent=L[i].name; b.querySelector('[data-od]').textContent='x'+L[i].odds;
    const c=b.querySelector('[data-cd]'); c.textContent=RC.COND[L[i].shown].name; c.className='cd '+L[i].shown; });
  st.querySelectorAll('[data-tr]').forEach(t=>{ t.classList.remove('win'); t.querySelector('.pl')?.remove(); t.querySelector('.rn').style.left='0'; });
  upd(); setMsg('ボタンを押して賭ける。押すたびに1口',false); }
function upd(){ const tot=RC.total(bets), picked=bets.filter(b=>b>0).length, u=bet.get();
  q('[data-tot]').textContent=tot; q('[data-bet]').textContent=fmt(tot*u);
  st.querySelectorAll('[data-b]').forEach((b,i)=>{ b.classList.toggle('on',bets[i]>0); b.classList.toggle('off',!busy&&!bets[i]&&(picked>=RC.MAX_PICK||tot>=RC.MAX_KUCHI)); b.querySelector('[data-kc]').textContent=bets[i]+'口'; });
  q('[data-go]').disabled=busy||!tot; q('[data-clr]').disabled=busy||!tot; }
function addBet(i){ if(busy) return; Snd.init(); const r=RC.add(bets,i);
  if(r==='two'){ Snd.tone(220,.08,'square',.04); setMsg('賭けられるのは2匹までだよ'); return; }
  if(r==='max'){ Snd.tone(220,.08,'square',.04); setMsg('1レース10口までだよ'); return; }
  Snd.coin(); upd(); const u=bet.get();
  setMsg(bets.map((b,j)=>b?`${L[j].name} ${b}口（当たれば ${fmt(Math.floor(b*u*L[j].odds))}）`:'').filter(Boolean).join('・'),true); }
// レースの進み方。1着を先に決め、途中は抜きつ抜かれつ
function makePlan(w){ const T=[0,0,0,0,0]; T[w]=5.2+Math.random()*.6;
  const rest=[0,1,2,3,4].filter(i=>i!==w).map(i=>[i,Math.random()]).sort((a,b)=>a[1]-b[1]); rest.forEach(([i],k)=>T[i]=T[w]+.12+k*.18+Math.random()*.25);
  return T.map((t,i)=>{ const K=8; let inc=[...Array(K)].map(()=>.6+Math.random()*.8);
    if(i===w&&Math.random()<.6){ inc=inc.map((v,k)=>k<5?v*.75:v*1.5); }        // 後半に追いこむ
    if(i!==w&&Math.random()<.35){ inc=inc.map((v,k)=>k<4?v*1.5:v*.7); }        // 先行して失速
    const s=inc.reduce((a,b)=>a+b,0); const cp=[0]; inc.forEach(v=>cp.push(cp[cp.length-1]+v/s)); return {T:t,cp}; }); }
const at=(p,t)=>{ if(t>=p.T) return 1; const K=p.cp.length-1, u=t/p.T*K, k=Math.floor(u), f=u-k; return p.cp[k]+(p.cp[k+1]-p.cp[k])*f; };
async function run(){
  if(busy) return; const tot=RC.total(bets); if(!tot) return; unit=bet.get(); if(!pay(tot*unit)){ setMsg('あんこが足りないよ'); return; }
  busy=true; bet.el.disabled=true; upd(); q('[data-win]').textContent='0';
  const w=RC.winner(L); plan=makePlan(w);
  setMsg('よーい…',true); Snd.drum(6,.08); await sleep(700); Snd.tone(880,.25,'square',.08); setMsg('スタート！',true);
  q('.machine').classList.add('go');
  const trs=[...st.querySelectorAll('[data-tr]')], rns=trs.map(t=>t.querySelector('.rn'));
  const t0=performance.now(); let lead=-1;
  await new Promise(res=>{ const loop=now=>{ const t=Math.max(0,(performance.now()-t0)/1000); let best=-1,bi=0;
      rns.forEach((r,i)=>{ const x=at(plan[i],t); const room=trs[i].clientWidth*.92-r.clientWidth; r.style.left=(x*room)+'px'; if(x>best){best=x;bi=i;} });
      if(bi!==lead&&t>.6){ lead=bi; if(t<plan[w].T-.2){ setMsg(`${L[bi].name}が先頭！`,bets[bi]>0); Snd.tick(); } }
      if(t>Math.max(...plan.map(p=>p.T))+.1){ res(); return; } raf=requestAnimationFrame(loop); };
    raf=requestAnimationFrame(loop); });
  q('.machine').classList.remove('go');
  trs[w].classList.add('win'); trs[w].appendChild(h(`<div class="pl">1着</div>`));
  const m=RC.payout(bets,L,w), win=Math.floor(unit*m);
  if(win){ gain(win); q('[data-win]').textContent=fmt(win); celebrate(win,tot*unit,trs[w]); if(L[w].odds>=8) banner(`大穴 ${L[w].name}！`,'gold small'); setMsg(`1着 ${L[w].name}！ 当たり ${fmt(win)} あんこ`,true); setRec('race','best',L[w].odds); }
  else { Snd.lose(); setMsg(`1着は ${L[w].name}（x${L[w].odds}）… はずれ`); }
  await sleep(3200); busy=false; bet.el.disabled=false; newCard();
}
TI.add({id:'race',area:'mini',name:'たい焼きレース',
  mount(s){ st=s; css(); busy=false; render(); },
  unmount(){ cancelAnimationFrame(raf); busy=false; },
  busy:()=>busy,
});
})();
