/* たい焼きたたきのルール（画面なし）。ブラウザでは window.WK、node では module.exports */
(function(root){
const TIME=20, SPURT=5;
const KIND=[{id:'basic',img:'t00',p:1,w:42},{id:'pon',img:'t33',p:1,w:16},{id:'sweet',img:'t08',p:2,w:12},{id:'matcha',img:'t29',p:3,w:10,quick:.55},{id:'koge',img:'t23',p:-3,w:20}];
const comboMult=c=>c>=12?2:c>=6?1.5:1;
function pick(rnd=Math.random){ let r=rnd()*100; for(const k of KIND){ if((r-=k.w)<0) return k; } return KIND[0]; }
// 何秒ごとに、いくつ出てくるか、何秒出ているか。ラストスパートは出る数が倍
const isSpurt=el=>TIME-el<=SPURT;
const popGap=el=>Math.max(.36,.74-el*.018);
const popCount=el=>Math.min(3,(isSpurt(el)?2:1)*(el>10?2:1));
const stay=(el,k)=>Math.max(.5,1.1-el*.025)*(k.quick||1);
function hit(s,k){ if(k.p<0){ s.score=Math.max(0,s.score+k.p); s.combo=0; return k.p; }
  s.combo++; s.best=Math.max(s.best,s.combo); const pts=Math.round(k.p*comboMult(s.combo)); s.score+=pts; return pts; }
// たたかずに引っこんだ（こげ以外）とき、コンボが切れる
function escape(s,k){ if(k.p>0) s.combo=0; }
const STEPS=[[150,1.5],[110,1.15],[80,1.1],[55,1.05],[38,.95],[25,.75],[14,.4]];
function payMult(score){ for(const [n,m] of STEPS) if(score>=n) return m; return 0; }
const api={TIME,SPURT,KIND,STEPS,comboMult,pick,isSpurt,popGap,popCount,stay,hit,escape,payMult};
if(typeof module!=='undefined') module.exports=api; else root.WK=api;
})(typeof window!=='undefined'?window:globalThis);
