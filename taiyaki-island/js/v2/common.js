/* 統合仕様書2.3の台で使う共通部品：料金コースの選択、小型の精算、カジノの延長 */
'use strict';
function v2css(id,text){ if(document.getElementById(id)) return; document.head.appendChild(h(`<style id="${id}">${text}</style>`)); }
v2css('v2Common',`
.course{width:100%;display:grid;gap:5px;flex:none}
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
