const SK=require('../js/logic/stack.js'), A=require('assert');
A.deepEqual(SK.drop(2,3,3,3),{l:3,w:2}); A.deepEqual(SK.drop(2,3,5,3),{l:5,w:0}); A.deepEqual(SK.drop(2,2,2,2),{l:2,w:2});
A.equal(SK.startW(5,3),2); A.equal(SK.startW(9,2),1); A.equal(SK.startW(3,1),1);
// ねらいのずれ（ミリ秒）がσの人。ずれはマス数に直して丸める
const gauss=()=>{ let u=0,v=0; while(!u) u=Math.random(); v=Math.random(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };
// 何段目まで行けたか（1回）。stopAt で止めるつもりの段
function climb(sigma,stopAt){ let L=2,W=3;
  for(let r=2;r<=stopAt;r++){ const w=SK.startW(r,W); const off=Math.round(gauss()*sigma/1000*SK.speed(r));
    // ねらいは前の段の左端にそろえる（幅が狭くなったら、前の段の中に収める）
    const tgt=L+Math.floor((W-w)/2); const d=SK.drop(L,W,tgt+off,w); if(!d.w) return r-1; L=d.l; W=d.w; }
  return stopAt; }
function rtp(sigma,stopAt,N=2e5){ let o=0; for(let i=0;i<N;i++) if(climb(sigma,stopAt)>=stopAt) o+=SK.PRIZE[stopAt]; return o/N; }
const res={}; for(const [n,s] of [['うまい人',55],['ふつう',80],['にがて',110]]){ res[n]=[3,4,5,6,7,8,9,10].map(k=>rtp(s,k,6e4)); console.log(n,[3,4,5,6,7,8,9,10].map((k,i)=>`${k}段 ${(res[n][i]*100).toFixed(1)}%`).join(' / ')); }
const best=n=>Math.max(...res[n]);
// ふつうの人は3〜5段でやめるのが一番よく、平均90%前後。上へ行くほど戻りは下がる（てっぺんは一発ねらい）
A.ok(best('ふつう')>.86&&best('ふつう')<1.02,'ふつう'); A.ok(res['ふつう'][7]<.3,'てっぺんは一発ねらい'); A.ok(best('にがて')<.8,'にがて');
console.log('ok');
