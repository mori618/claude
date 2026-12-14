/* こげる前にのルール（画面なし）。ブラウザでは window.KG、node では module.exports
   鉄板のたい焼きがだんだん焼けていき、焼き加減が上がるほど倍率が上がる（うす焼き x1 … 特上 x7）。
   好きなときに「とる」でその倍率をもらう。とる前にこげたら0。こげる時間は毎回ちがう。
   こげる少し前に黒いけむりが出ることがある（出ないこともあるし、こげないのに出ることもある）。どこで止めても平均の戻りは約92% */
(function(root){
const STEP=1.1;                                   // 次の焼き加減まで（秒）
const NAME=['うす焼き','こんがり','上焼き','極上','特上'];
const MULT=[1,1.5,2.5,4,7];
const REACH=[.92,.613,.368,.23,.131];             // その焼き加減までこげずに行ける確率
const WARN=.5, WARN_P=.4;                         // こげる何秒前にけむり、けむりが出る確率
const FAKE_P=.3;                                  // 焼き加減ごとに、こげないのにけむりが出る確率（まどわし）
// こげる時刻（秒）。特上まで行けたら Infinity（自動でとる）
function burnAt(rnd=Math.random){
  const u=rnd(); let j;
  if(u<1-REACH[0]) j=0; else { j=REACH.length; for(let k=0;k<REACH.length-1;k++) if(u<1-REACH[k+1]){ j=k+1; break; } }
  if(j>=REACH.length) return Infinity;
  const a=j*STEP, b=(j+1)*STEP; return a+.12+rnd()*(b-a-.2);
}
// けむりの時刻（出ないなら null）
const warnAt=(burn,rnd=Math.random)=>burn===Infinity||rnd()>=WARN_P?null:Math.max(.25,burn-WARN);
// こげないけむりの時刻（焼き加減ごとに FAKE_P で1回）
function fakes(rnd=Math.random){ const out=[]; for(let k=0;k<5;k++) if(rnd()<FAKE_P) out.push(k*STEP+.2+rnd()*(STEP-.4)); return out; }
// t秒の焼き加減（-1=まだ生、0〜4）。STEP秒で うす焼き、2*STEP秒で こんがり…
const stage=t=>t<STEP?-1:Math.min(MULT.length-1,Math.floor(t/STEP)-1);
const TOP=MULT.length*STEP;                       // 特上になる時刻
const api={STEP,NAME,MULT,REACH,WARN,WARN_P,FAKE_P,TOP,burnAt,warnAt,fakes,stage};
if(typeof module!=='undefined') module.exports=api; else root.KG=api;
})(typeof window!=='undefined'?window:globalThis);
