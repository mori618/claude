/* ハイ＆ローのルール（画面なし）。ブラウザでは window.HL、node では module.exports
   カードは毎回 52枚から1枚（山は減らない）。A=1 がいちばん小さく、K=13 がいちばん大きい */
(function(root){
const MAXN=10, EDGE=.99, BONUS=1;
const winCount=(r,dir)=>dir>0?13-r:r-1;
// 当たりにくい側ほど倍率が高い。ひきわけ（同じ数字）はそのまま続く
function mult(r,dir){ const w=winCount(r,dir); if(w<=0) return 0; return Math.max(1,Math.floor(EDGE*12/w*100)/100); }
function judge(cur,nx,dir){ if(nx===cur) return 'tie'; return (nx-cur)*dir>0?'win':'lose'; }
const better=r=>winCount(r,1)>=winCount(r,-1)?1:-1;
const api={MAXN,BONUS,winCount,mult,judge,better};
if(typeof module!=='undefined') module.exports=api; else root.HL=api;
})(typeof window!=='undefined'?window:globalThis);
