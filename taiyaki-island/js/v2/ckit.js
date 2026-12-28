/* カジノの台で使う共通の部品：卓の土台、サイコロの面、今までの結果の並び。台の進み方は ctable.js */
'use strict';
v2css('ckitCss',`
.ck .felt{display:flex;flex-direction:column;align-items:center;padding:6px 8px 8px;gap:6px}
.ck .dealer{position:absolute;right:6px;top:4px;width:clamp(34px,11cqw,50px);z-index:3;filter:drop-shadow(0 3px 2px #0008);pointer-events:none}
/* サイコロ：目の数を小さなたい焼きで出す */
.die{--d:52px;position:relative;width:var(--d);height:var(--d);flex:none;border-radius:22%;background:linear-gradient(145deg,#fffaf0,#efe0c4);box-shadow:inset 0 -3px 0 #d8c39a,0 4px 0 #8a6a3a,0 6px 10px #0006;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:calc(var(--d)*.09)}
.die i{position:relative;display:block;min-width:0;min-height:0}
.die i img{position:absolute;left:2%;top:2%;width:96%;height:96%;object-fit:contain}
.die.hit{box-shadow:inset 0 -3px 0 #d8c39a,0 0 0 3px var(--gold),0 0 16px #ffd23f}
.die.dim{filter:grayscale(.6) brightness(.75)}
`);
// サイコロの目の位置（3×3のマス番号）
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const PIPIMG={1:'t07',2:'t00',3:'t00',4:'t00',5:'t00',6:'t00'};
function dieEl(n,o={}){ const d=h(`<div class="die ${o.cls||''}" style="${o.d?`--d:${o.d}px`:''}">${Array.from({length:9},()=>'<i></i>').join('')}</div>`); setDie(d,n); return d; }
function setDie(d,n){ const cells=d.children; for(let i=0;i<9;i++) cells[i].innerHTML=PIPS[n].includes(i)?`<img src="${IMG(PIPIMG[n])}">`:''; d.dataset.n=n; }

/* 直近の結果の並び（2026-12-27 森さん「今までの傾向がみえたらいいかも」）。
   実際に出た結果だけを新しい順に並べる。抽選と払い方は変えない。台を離れても読み直しても TI.S.last に残す */
const HIST_MAX=60;
function histGet(id){ const a=TI.S.last&&TI.S.last['hist_'+id]; return Array.isArray(a)?a:[]; }
function histPush(id,v){ TI.S.last['hist_'+id]=[v,...histGet(id)].slice(0,HIST_MAX); TI.save(); }
/* 今までの結果（新しいものが右。古いものは左から順に見えなくなる）
   runs: 同じ側が続くと上に積む柱。今の柱だけ金の枠と回数。4段を超えたら右に次の段
   row : 1回ずつ丸を横に並べる（賭け先が数字の台） */
const HIST=o=>`<div class="hist ${o.row?'row':'runs'}" data-hist></div>`;
function histHtml(list,o){
  if(!list.length) return '';
  if(o.row) return list.map((v,i)=>`<div class="hr ${o.rowCls?o.rowCls(v):''}${i===0?' last':''}">${o.row(v)}</div>`).join('');
  const seq=[...list].reverse(), runs=[]; let lead=0;
  for(const v of seq){
    if(o.tie&&o.tie(v)){ const r=runs[runs.length-1]; if(r) r.c[r.c.length-1].t++; else lead++; continue; }
    const k=o.key(v), r=runs[runs.length-1], c={v,t:lead}; lead=0;
    if(r&&r.k===k) r.c.push(c); else runs.push({k,c:[c]});
  }
  return runs.reverse().map((r,j)=>{
    const cols=[]; for(let i=0;i<r.c.length;i+=4) cols.push(r.c.slice(i,i+4));
    return `<div class="hrun${j===0?' last':''}">${cols.map((cs,ci)=>`<div class="hcol">${cs.map(c=>`<i class="${o.cls(c.v)}">${o.cell?o.cell(c.v):''}${c.t?`<u>${c.t>1?c.t:''}</u>`:''}</i>`).join('')}${j===0&&ci===cols.length-1?`<em>${r.c.length}</em>`:''}</div>`).join('')}</div>`;
  }).join('');
}
v2css('ckHistCss',`
.hist{width:100%;flex:none;box-sizing:border-box;display:flex;flex-direction:row-reverse;flex-wrap:wrap-reverse;align-content:flex-start;align-items:flex-end;justify-content:flex-start;overflow:hidden;column-gap:5px;row-gap:300px;padding:6px;border-radius:12px;background:#0004}
.hist:empty{display:none}
.hist.runs{height:136px}
.hist.row{height:40px;column-gap:4px;padding:5px 6px}
.hrun{display:flex;align-items:flex-end;gap:2px;padding:2px;border-radius:9px;box-sizing:border-box}
.hrun.last{outline:3px solid var(--gold);outline-offset:-1px}
.hcol{display:flex;flex-direction:column-reverse;align-items:center;gap:2px}
.hcol i{position:relative;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-family:"Dela Gothic One";font-size:11px;line-height:1;color:#fff;box-shadow:inset 0 -2px 0 #0004}
.hcol i img{width:18px;height:18px;object-fit:contain}
.hcol i u{position:absolute;right:-4px;top:-4px;min-width:12px;height:12px;border-radius:6px;background:#2fa86c;box-shadow:0 0 0 2px #0a3a22;text-decoration:none;font-size:8px;display:flex;align-items:center;justify-content:center}
.hcol em{font-style:normal;font-family:"Dela Gothic One";font-size:17px;line-height:1;color:#fff;margin-bottom:2px}
.hr{flex:none;height:28px;min-width:28px;padding:0 5px;box-sizing:border-box;border-radius:14px;display:flex;align-items:center;justify-content:center;gap:2px;font-family:"Dela Gothic One";font-size:13px;line-height:1;color:#fff;background:#3a2a4a}
.hr.last{outline:3px solid var(--gold);outline-offset:1px}
.hr u{text-decoration:none;min-width:18px;height:18px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:11px;background:#fff8ea;color:#3a1a00}
.hist .p{background:#2a7ad8}.hist .b,.hist .r{background:#e8304a}.hist .t,.hist .g{background:#2fa86c}.hist .k{background:#16161e;box-shadow:inset 0 0 0 1.5px #8a8a9a}.hist .s{background:#3a2a4a}.hist .d0{background:#8a2a6a}.hist .d1{background:#2a4a8a}.hist .d2{background:#8a6a1a}
`);
