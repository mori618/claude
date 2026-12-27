/* 統合仕様書2.3の台で使う共通部品：料金コースの選択、小型の精算、カジノの延長 */
'use strict';
function v2css(id,text){ if(document.getElementById(id)) return; document.head.appendChild(h(`<style id="${id}">${text}</style>`)); }
v2css('v2Common',`
.course{width:100%;display:grid;gap:5px;flex:none}.course[hidden]{display:none}
.course button{position:relative;height:46px;border:none;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;line-height:1.1;
  background:linear-gradient(180deg,#4a2a5a,#2a1033);box-shadow:0 3px 0 #120616,inset 0 0 0 2px #5a3a6a;color:#ffd9c2}
.course button b{font-family:"Dela Gothic One";font-weight:400;font-size:16px;color:#fff}
.course button small{font-weight:800;font-size:10px;color:#ffb27a;white-space:nowrap}
.course button.on{background:linear-gradient(180deg,#fff1b8,#ffc23a 60%,#e8890c);box-shadow:0 3px 0 #8a4b0f;color:#5a1e00}
.course button.on b{color:#6d0a1e}.course button.on small{color:#8a4b0f}
.course button:disabled{filter:grayscale(.8) brightness(.55)}
.course.lock button:not(.on){opacity:.35}
.cInfo{width:100%;display:flex;justify-content:center;flex-wrap:wrap;gap:2px 10px;font-weight:800;font-size:11px;color:#ffe9d6;flex:none;margin-top:-1px}
.cInfo b{font-family:"Dela Gothic One";font-weight:400;color:var(--gold);font-size:13px}
.cInfo .sv{color:#dfe8f5}.cInfo .gd{color:#ffd23f}.cInfo .ls{color:#ff9db0}
.chip3{display:inline-flex;gap:3px;vertical-align:middle}.chip3 i{width:10px;height:10px;border-radius:50%;background:#ffffff30;box-shadow:inset 0 0 0 1px #ffffff55}
.chip3 i.ok{background:#7fe0a6}.chip3 i.ng{background:#ff6b8b}
.grade{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;pointer-events:none}
.grade .gc{font-family:"Dela Gothic One";font-size:clamp(26px,9cqw,40px);letter-spacing:2px;-webkit-text-stroke:3px #6d0a1e;color:#fff;text-shadow:0 4px 0 #3a0a10}
.grade.silver .gc{color:#e8f0ff;-webkit-text-stroke-color:#3a4a6a;text-shadow:0 0 18px #cfe2ff,0 4px 0 #1a2440}
.grade.gold .gc{color:var(--gold);text-shadow:0 0 24px #ff9e1b,0 4px 0 #3a0a10}
.grade .gs{font-weight:800;font-size:13px;color:#fff;background:#0008;border-radius:10px;padding:2px 10px}
`);
/* 料金コース。prices の各額に「何が楽になるか」を添える。初期は最安（高い額を次の台へ持ち越さない） */
function courseBar(prices,{note,pays,fail=p=>p}){
  let i=0, locked=false;
  const el=h(`<div class="course" style="grid-template-columns:repeat(${prices.length},1fr)">${prices.map((p,k)=>`<button data-k="${k}"><b>${fmt(p)}</b><small>${note(p,k)}</small></button>`).join('')}</div>`);
  const info=h(`<div class="cInfo"></div>`);
  if(prices.length===1) el.hidden=true; // 1回の額が決まっている台は選ぶ欄を出さない
  const draw=()=>{ el.querySelectorAll('button').forEach((b,k)=>{ b.classList.toggle('on',k===i); b.disabled=locked?k!==i:prices[k]>TI.S.hand&&k!==i; }); el.classList.toggle('lock',locked);
    const p=prices[i], t=pays(p); info.innerHTML=t.length===3?`<span>成功 <b>${fmt(t[0])}</b></span><span class="sv">銀 ${fmt(t[1])}</span><span class="gd">金 ${fmt(t[2])}</span><span class="ls">失敗 −${fmt(fail(p))}</span>`:t; };
  el.onclick=e=>{ const b=e.target.closest('[data-k]'); if(!b||locked||b.disabled) return; Snd.click(); i=+b.dataset.k; draw(); api.onchange&&api.onchange(); };
  const api={el,info,get:()=>prices[i],lock(v){ locked=!!v; draw(); },refresh:draw,onchange:null};
  draw(); return api;
}
/* 小型の銀・金の見せ方（台の画面の上に重ねる） */
async function showGrade(paper,g,label){
  const w=h(`<div class="grade ${['normal','silver','gold'][g]}"><div class="gc">${['成功','銀の刻印','金の刻印'][g]}</div>${label?`<div class="gs">${label}</div>`:''}</div>`);
  paper.appendChild(w);
  if(g===2){ Snd.big(); flash('#ffd23f'); party(2500); rain(36); } else if(g===1){ Snd.win(); flash('#dfe8ff'); } else Snd.coin();
  const p=centerOf(paper); burst(p.x,p.y,g?20:8);
  await sleep(g?1700:1000); w.remove();
}
/* 中型・カジノの「今確保できる額／成功時／失敗時」を並べて聞く */
function askRisk(title,rows,buttons){
  return ask({title,face:'t28',body:rows.map(r=>`${r[0]}　${r[1]}`).join('\n'),buttons});
}
/* 操作の共通部品（2026-12-23 森さんが選んだ案2）
   入れたあんこは台の上に大きく、下はボタン2つ（あんこを入れる／始める）だけ。
   入れるたびに手持ちから台へ移す。台を離れる・島へ戻る・読み直したときは手持ちへ返す。 */
v2css('ctrlCss',`
#mSub,#dots{display:none}
.credit{width:100%;display:flex;align-items:baseline;justify-content:center;gap:10px;flex:none;line-height:1.1}
.credit small{font-weight:800;font-size:13px;color:#e8c9b0}
.credit b{font-family:"Dela Gothic One";font-weight:400;font-size:28px;color:var(--gold)}
.credit.fixed b{color:#fff}
.ctl{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:10px;flex:none;margin-top:auto}
.ctl.one{grid-template-columns:1fr}
.ctl button{height:68px;border:none;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.15;font-family:"Dela Gothic One","M PLUS Rounded 1c";padding:0 6px}
.ctl .add{background:#3a1d4a;color:#fff}
.ctl .add b{font-weight:400;font-size:21px;color:var(--gold)}
.ctl .add span{font-family:"M PLUS Rounded 1c";font-weight:800;font-size:12px}
.ctl .go{background:#ffb81c;color:#4a1a00;font-size:22px}
.ctl .go span{white-space:nowrap}
.ctl button:active{transform:translateY(2px)}
.ctl button:disabled{opacity:.4;pointer-events:none}
.ctl2{width:100%;display:flex;justify-content:space-between;flex:none;margin-top:-2px}
.ctl2 button{background:none;border:none;font-weight:800;font-size:14px;color:#e8c9b0;padding:4px 6px;min-height:32px}
.ctl2 button[hidden]{visibility:hidden;display:block}
@media (max-height:700px){.ctl button{height:58px}.credit b{font-size:24px}}
`);
function creditGet(id){ const c=TI.S.cr; return c&&c.id===id?c.v:0; }
function creditSet(id,v){ TI.S.cr=v>0?{id,v}:null; TI.save(); }
/* 入れたままのあんこを手持ちへ返す（台を離れるとき・読み直したとき） */
function refundCredit(){ const c=TI.S.cr; if(!c||!(c.v>0)) { TI.S.cr=null; return; } TI.S.cr=null; setAnko(TI.S.hand+c.v); }
/* o={id,step,max,fixed(1回の額が決まっている台),go:'焼く',onGo(bet),onHow,goal(bet)→文字}
   返り値: {credit,ctl,ctl2,lock(b),go(label,dis),get(),take(),settle(),after(bet)}
   ゲームが終わると入れたあんこは0。毎回入れてから遊ぶ（2026-12-23 森さん） */
function creditCtl(o){
  const step=o.step||100, max=o.max||1000;
  const credit=h(`<div class="credit ${o.fixed?'fixed':''}"><small>${o.fixed?'1回':'入れたあんこ'}</small><b data-cr>0</b></div>`);
  const ctl=h(`<div class="ctl ${o.fixed?'one':''}">${o.fixed?'':`<button class="add" data-add><b>+${fmt(step)}</b><span>あんこを入れる</span></button>`}<button class="go" data-go><span>${o.go||'スタート'}</span></button></div>`);
  const ctl2=h(`<div class="ctl2"><button data-how>あそびかた</button><button data-back hidden>あんこを戻す</button></div>`);
  let locked=false, playing=0;
  const get=()=>o.fixed?o.fixed:creditGet(o.id);
  const draw=()=>{ const v=get(); credit.querySelector('[data-cr]').textContent=fmt(locked&&playing?playing:v);
    if(!o.fixed){ ctl.querySelector('[data-add]').disabled=locked||v+step>max||TI.S.hand<step; ctl2.querySelector('[data-back]').hidden=locked||v<=0; }
    if(!locked) ctl.querySelector('[data-go]').disabled=v<=0||(o.fixed&&TI.S.hand<o.fixed);
    o.onDraw&&o.onDraw(v); };
  if(!o.fixed){
    ctl.querySelector('[data-add]').onclick=()=>{ Snd.init(); const v=creditGet(o.id); if(locked||v+step>max||TI.S.hand<step) return; Snd.coin(); setAnko(TI.S.hand-step); creditSet(o.id,v+step); draw(); };
    ctl2.querySelector('[data-back]').onclick=()=>{ if(locked) return; Snd.click(); refundCredit(); draw(); };
  }
  ctl2.querySelector('[data-how]').onclick=()=>o.onHow&&o.onHow();
  ctl.querySelector('[data-go]').onpointerdown=e=>{ e.preventDefault(); Snd.init(); o.onGo&&o.onGo(e); };
  // 開店準備や銀行で手持ちが増えたとき、開いている台の「あんこを入れる」を押せるように描き直す（setAnko から呼ぶ）
  TI.creditDraw=()=>{ if(credit.isConnected) draw(); };
  return {credit,ctl,ctl2,get,draw,
    lock(b){ locked=!!b; if(!b) playing=0; draw(); },
    go(label,dis){ const g=ctl.querySelector('[data-go]'); if(label!=null) g.querySelector('span').textContent=label; if(dis!=null) g.disabled=!!dis; },
    // 始めるとき：入れたあんこを掛け金にする（手持ちに戻してから台の精算に回す。手持ちの合計は変わらない）
    take(){ if(o.fixed) return o.fixed; const v=creditGet(o.id); if(v<=0) return 0; TI.S.cr=null; TI.S.hand+=v; TI.save(); playing=v; return v; },
    // 始められなかったときに、入れたあんこを台へ戻す
    // 手持ちの表示の動きを止めて、今の額に合わせる（take の直後に使う）
    settle(){ setAnko.tok=(setAnko.tok||0)+1; const el=document.getElementById('ankoV'); if(el) el.textContent=fmt(TI.S.hand); document.getElementById('ankoBox')?.classList.remove('up','down'); },
    after(bet){ if(o.fixed||!(bet>0)) { draw(); return; } const v=Math.min(bet,max,Math.floor(TI.S.hand/step)*step); if(v>0){ setAnko(TI.S.hand-v); creditSet(o.id,v); } draw(); },
  };
}
