const PB=require('../js/logic/pachinko.js'), FV=require('../js/logic/fever.js'), A=require('assert');
// 通常時の、当たり・各リーチはずれ・リーチなしはずれの割合
const pw=PB.P_JACK, pl=1-pw, L=PB.REACH.lose;
const W={win:pw, sp:pl*L.super, nr:pl*L.normal, no:pl*L.none};
const norm=a=>{ const s=a.reduce((x,y)=>x+y,0); return a.map(v=>s?v/s:0); };
// 色ごとの信頼度（その色が出たとき当たりだった割合）。強い色ほど高く、虹は当たり確定
function trust(tab){ const ks=Object.keys(tab); return FV.COLORS.map((_,i)=>{ let w=0,all=0; for(const k of ks){ const p=W[k]*norm(tab[k])[i]; all+=p; if(k==='win') w+=p; } return all?w/all:null; }); }
const show=(n,t)=>console.log(n,t.map((v,i)=>`${FV.COLORS[i]}:${v==null?'-':(v*100).toFixed(1)+'%'}`).join(' '));
for(const n of ['hold','serif']){ const t=trust(FV.T[n]); show(n,t);
  const v=t.filter(x=>x!=null); for(let i=1;i<v.length;i++) A.ok(v[i]>v[i-1],n+' は色が強いほど当たりやすい'); }
// ボタンはスーパーリーチの中だけで比べる
const bt=FV.COLORS.map((_,i)=>{ const a=PB.REACH.win.super*pw*norm(FV.T.button.win)[i], b=W.sp*norm(FV.T.button.sp)[i]; return a+b?a/(a+b):null; }); show('button',bt);
A.equal(bt[5],1,'虹ボタンは当たり確定');
A.equal(trust(FV.T.hold)[5],1,'虹保留は当たり確定');
// 群予告はリーチなしでは出ない、違和感は当たり確定
for(let i=0;i<50000;i++){ const r=PB.lotto(false), o=FV.plan(r);
  if(o.mure) A.ok(r.reach!=='none'); if(o.odd) A.ok(r.win); if(o.hold===5||o.change===5||o.button===5) A.ok(r.win);
  if(o.change) A.ok(o.change>o.hold); if(r.reach!=='super') A.equal(o.button,-1); }
console.log('ok');
