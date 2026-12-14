/* たい焼きストッパーのルール（画面なし）。ブラウザでは window.SP、node では module.exports
   24マスの輪を光が回る。STOPを押すと、光はすべって（4〜21マス）止まる。止まったマスの倍率（BET込み）。
   「チャンス」マスに止まると x4 から始まるチャンス周回。止めて「UP」なら x8→x20→x50 と上がり、「おわり」でもらう */
(function(root){
const RING=['ch',0,0,1,0,0,2,0,0,1,0,0,5,0,0,1,0,1,2,0,0,1,0,0];
const N=RING.length, SLIDE_MIN=4, SLIDE_MAX=21;
const LADDER=[4,8,20,50];
const CH_RING=['up','end','end','up','end','end','up','end','end','up','end','end','up','end','end','up','end','end','up','end','end','up','end','end'];
// 押した位置から、すべって止まる位置
function land(pos,rnd=Math.random){ const s=SLIDE_MIN+Math.floor(rnd()*(SLIDE_MAX-SLIDE_MIN+1)); return {slide:s,to:(pos+s)%N}; }
// チャンス周回の1回。step は今の段（0=x4）。返り値 {step,end}
function chance(step,cell){ if(cell==='up'){ const s=step+1; return {step:s,end:s>=LADDER.length-1}; } return {step,end:true}; }
// チャンス周回の平均（何倍になるか）。UPの割合 p
function chanceEV(p=CH_RING.filter(c=>c==='up').length/CH_RING.length){ let ev=0,pr=1; for(let i=0;i<LADDER.length;i++){ const stop=i===LADDER.length-1?1:1-p; ev+=pr*stop*LADDER[i]; pr*=p; } return ev; }
const cellMult=(c)=>c==='ch'?chanceEV():c;
const api={RING,N,SLIDE_MIN,SLIDE_MAX,LADDER,CH_RING,land,chance,chanceEV,cellMult};
if(typeof module!=='undefined') module.exports=api; else root.SP=api;
})(typeof window!=='undefined'?window:globalThis);
