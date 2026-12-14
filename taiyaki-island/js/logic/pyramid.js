/* たい焼きピラミッドのルール（画面なし）。ブラウザでは window.PY、node では module.exports
   上の7か所から好きな場所を選んで玉を落とす。くぎ12段で左右にはねて、下のポケットに入る。
   ポケットは真ん中から ボーナス / x0.5 / x0.5 / x0.8 / x0.8 / x5（BET込み）。両はしの外は「アウト」で0。
   真ん中のボーナスに入ると、玉が3こ追加で落ちてくる（追加の玉が真ん中に入ったら x1） */
(function(root){
const ROWS=12, W=10;                 // 位置 h は半マス単位。ポケットは h=-10..10 の偶数（11こ）
const SPOTS=[-6,-4,-2,0,2,4,6];      // 落とす場所（7か所）
const POCKET=[null,.5,.5,.8,.8,5];   // 真ん中からの距離 k=|h|/2 ごとの倍率。null はボーナス
const BONUS_BALLS=3, BONUS_CENTER=1;
// 1こ落とす。道すじ（各段の h）と、最後の場所。外に出たら out
function fall(h0,rnd=Math.random){ const path=[h0]; let h=h0;
  for(let r=0;r<ROWS;r++){ h+=rnd()<.5?-1:1; path.push(h); if(Math.abs(h)>W) return {path,h,out:true}; }
  return {path,h,out:false}; }
// 入った場所の倍率。bonus は真ん中
function pocket(res,isBonusBall){ if(res.out) return {m:0,bonus:false,k:-1}; const k=Math.abs(res.h)/2;
  if(k===0) return isBonusBall?{m:BONUS_CENTER,bonus:false,k}:{m:0,bonus:true,k}; return {m:POCKET[k],bonus:false,k}; }
const bonusSpot=(rnd=Math.random)=>[-2,0,2][Math.floor(rnd()*3)];
const api={ROWS,W,SPOTS,POCKET,BONUS_BALLS,BONUS_CENTER,fall,pocket,bonusSpot};
if(typeof module!=='undefined') module.exports=api; else root.PY=api;
})(typeof window!=='undefined'?window:globalThis);
