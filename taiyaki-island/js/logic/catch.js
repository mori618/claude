/* たい焼きひろいのルール（画面なし）。ブラウザでは window.CT、node では module.exports */
(function(root){
const TIME=20, FEVER_AT=10, FEVER_TIME=4, CAP=3;
const KIND=[{id:'basic',img:'t00',p:1,w:44},{id:'smile',img:'t02',p:1,w:22},{id:'sweet',img:'t08',p:3,w:10},{id:'matcha',img:'t29',p:5,w:7,fast:1.6},{id:'koge',img:'t23',p:-3,w:17}];
const SWEET=KIND[2];
// コンボの倍率：5コンボで x1.5、10コンボで x2
const comboMult=c=>c>=10?2:c>=5?1.5:1;
function pick(fever,rnd=Math.random){ if(fever) return SWEET; let r=rnd()*100; for(const k of KIND){ if((r-=k.w)<0) return k; } return KIND[0]; }
const interval=(el,fever)=>fever?.25:Math.max(.3,.78-el*.022);
// 受けたとき。s={score,combo,best,feverLeft,fevers}
function take(s,k){ if(k.p<0){ s.score=Math.max(0,s.score+k.p); s.combo=0; return {pts:k.p,fever:false}; }
  s.combo++; s.best=Math.max(s.best,s.combo); const pts=Math.round(k.p*comboMult(s.combo)); s.score+=pts;
  let fever=false; if(s.combo%FEVER_AT===0&&s.feverLeft<=0){ s.feverLeft=FEVER_TIME; s.fevers++; fever=true; }
  return {pts,fever}; }
// 落としたとき（こげ以外）。コンボが切れる
function miss(s,k){ if(k.p>0) s.combo=0; }
// 払い戻し：点数を段にして、BETの何倍か
const STEPS=[[150,1.5],[100,1.15],[70,1.1],[45,1.05],[30,.95],[20,.75],[12,.4]];
function payMult(score){ for(const [n,m] of STEPS) if(score>=n) return m; return 0; }
const api={TIME,FEVER_AT,FEVER_TIME,CAP,KIND,STEPS,comboMult,pick,interval,take,miss,payMult};
if(typeof module!=='undefined') module.exports=api; else root.CT=api;
})(typeof window!=='undefined'?window:globalThis);
