/* タワー積みのルール（画面なし）。ブラウザでは window.SK、node では module.exports
   横7マスの段を、左右に動くたい焼きの列が行き来する。止めて前の段に重ねる。はみ出した分は落ちる。
   3段目から1段ごとに倍率が上がる（3段 もとどおり … 10段 x10、BET込み）。3段目からは1段積むたびに「うけとる」か「つむ」を選ぶ。
   上へ行くほど速く、列も短くなる。全部落ちたらそれまでの分も0。どこでやめるかが勝負 */
(function(root){
const COLS=7, ROWS=10;
const PRIZE={3:1,4:1.4,5:2,6:2.8,7:4,8:5.5,9:7.5,10:10};
// 段ごとの最大の幅（1〜4段3こ、5〜7段2こ、8段から1こ）と速さ（1秒に何マス動くか。1段目だけゆっくり）
const cap=r=>r>=8?1:r>=5?2:3;
const SPEED=[0,5,11,11,11,11,11,11,11,11,11];
const speed=r=>SPEED[Math.min(r,10)];
// 前の段 [a,a+w) に、今の段 [b,b+w2) を重ねた結果。残った幅とその左端
function drop(prevL,prevW,curL,curW){ const l=Math.max(prevL,curL), r=Math.min(prevL+prevW,curL+curW); return r>l?{l,w:r-l}:{l:curL,w:0}; }
// 段を始めるときの幅（前の段の幅と、その段の上限の小さいほう）
const startW=(r,prevW)=>Math.min(prevW,cap(r));
const api={COLS,ROWS,PRIZE,cap,speed,drop,startW};
if(typeof module!=='undefined') module.exports=api; else root.SK=api;
})(typeof window!=='undefined'?window:globalThis);
