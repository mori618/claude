/* じゃんけんのルール（画面とは別。node のテストからも読む）
   相手ごとに「クセ」があり、読めば少し有利になる。読まずに出すと少し不利。 */
(function(root){
const KEYS=['gu','choki','pa'];
const BEATS={gu:'choki',choki:'pa',pa:'gu'};            // 左が右に勝つ
const LOSER_OF=k=>BEATS[k];                                // k が勝てる手
const WINNER_OF=k=>KEYS.find(x=>BEATS[x]===k);             // k に勝てる手
const LADDER=[1.7,2.7,4.4,7.2,12];                         // 連勝ごとの倍率（BETに対して）
const TELL=.45;                                            // クセどおりに出す確率
const OPP={
  sunao :{name:'すなおくん',  trait:'言ったとおりの手を出しがち',      kind:'truth', a:TELL, face:{idle:'t00',think:'t12',win:'t11',lose:'t15'}},
  kimagure:{name:'きまぐれちゃん',trait:'さっきと同じ手を続けがち',      kind:'repeat',a:TELL, face:{idle:'t07',think:'t32',win:'t08',lose:'t33'}},
  usotsuki:{name:'うそつきさん',trait:'言った手に勝つ手を出しがち',      kind:'liar',  a:TELL, face:{idle:'t30',think:'t24',win:'t29',lose:'t31'}},
  taisho:{name:'たい焼き大将',  trait:'言ったとおりに出すこともある',    kind:'truth', a:.42,  face:{idle:'t03',think:'t28',win:'t04',lose:'t35'}},
};
const ORDER=['sunao','kimagure','usotsuki',null,'taisho'];   // null は前の3人からランダム
function stageOpp(stage,rnd=Math.random){ return ORDER[stage]||['sunao','kimagure','usotsuki'][Math.floor(rnd()*3)]; }
function pick(arr,rnd){ return arr[Math.floor(rnd()*arr.length)]; }
function hint(id,rnd=Math.random){ return OPP[id].kind==='repeat'?null:pick(KEYS,rnd); }
// 相手が本当に出す手。tellHand はクセが指す手
function tellHand(id,h,last){ const k=OPP[id].kind; if(k==='truth') return h; if(k==='liar') return WINNER_OF(h); return last||null; }
function throwHand(id,h,last,rnd=Math.random){
  const t=tellHand(id,h,last);
  if(!t) return pick(KEYS,rnd);
  return rnd()<OPP[id].a ? t : pick(KEYS.filter(x=>x!==t),rnd);
}
function judge(me,op){ return me===op?0:BEATS[me]===op?1:-1; }
// 読む人ならこれを出す
function bestReply(id,h,last){ const t=tellHand(id,h,last); return t?WINNER_OF(t):null; }
const api={KEYS,BEATS,WINNER_OF,LOSER_OF,LADDER,OPP,ORDER,stageOpp,hint,throwHand,judge,bestReply,tellHand};
if(typeof module!=='undefined') module.exports=api; else root.JK=api;
})(this);
