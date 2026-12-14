/* たい焼き積みのルール（画面なし）。ブラウザでは window.SK、node では module.exports
   横7マスの段を、左右に動くたい焼きの列が行き来する。止めて前の段に重ねる。はみ出した分は落ちる。
   5段目 x1（もとどおり）、8段目 x2.5、10段目 x12（BET込み）。4段目までゆっくり、5段目から速くなる。5段目と8段目では「もらう」か「つづける」を選ぶ。全部落ちたら0 */
(function(root){
const COLS=7, ROWS=10;
const PRIZE={5:1,8:2.5,10:12};
// 段ごとの最大の幅（1〜4段3こ、5〜7段2こ、8段から1こ）と速さ（1秒に何マス動くか）
const cap=r=>r>=8?1:r>=5?2:3;
const speed=r=>r<5?5:10+(r-5);
// 前の段 [a,a+w) に、今の段 [b,b+w2) を重ねた結果。残った幅とその左端
function drop(prevL,prevW,curL,curW){ const l=Math.max(prevL,curL), r=Math.min(prevL+prevW,curL+curW); return r>l?{l,w:r-l}:{l:curL,w:0}; }
// 段を始めるときの幅（前の段の幅と、その段の上限の小さいほう）
const startW=(r,prevW)=>Math.min(prevW,cap(r));
const api={COLS,ROWS,PRIZE,cap,speed,drop,startW};
if(typeof module!=='undefined') module.exports=api; else root.SK=api;
})(typeof window!=='undefined'?window:globalThis);
