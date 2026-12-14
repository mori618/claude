/* 勝ちぬきじゃんけんのルール（画面とは別。node のテストからも読む）
   相手は毎回まったくの運で手を出す（読み合いはない）。勝つと BET の x1.8 が皿に乗る。
   勝つたびに「もう1回（皿が2倍）」か「うけとる」かを選ぶ。負けたら皿は0。最大5連勝で x28.8。
   続けても平均の戻りは変わらない（勝ち負けは五分）。変わるのはふり幅だけ */
(function(root){
const KEYS=['gu','choki','pa'];
const BEATS={gu:'choki',choki:'pa',pa:'gu'};            // 左が右に勝つ
const WINNER_OF=k=>KEYS.find(x=>BEATS[x]===k);             // k に勝てる手
const LADDER=[1.8,3.6,7.2,14.4,28.8];                      // 連勝ごとの皿（BETに対して）
const OPP={
  sunao :{name:'すなおくん',    trait:'いつも元気。手はでたらめ',     face:{idle:'t00',think:'t12',win:'t11',lose:'t15'}},
  kimagure:{name:'きまぐれちゃん',trait:'気分で出す。読めない',         face:{idle:'t07',think:'t32',win:'t08',lose:'t33'}},
  usotsuki:{name:'うそつきさん',  trait:'口では何か言うが、手は運まかせ',face:{idle:'t30',think:'t24',win:'t29',lose:'t31'}},
  taisho:{name:'たい焼き大将',    trait:'5人目。勝てば x28.8',          face:{idle:'t03',think:'t28',win:'t04',lose:'t35'}},
};
const ORDER=['sunao','kimagure','usotsuki',null,'taisho'];   // null は前の3人からランダム
function stageOpp(stage,rnd=Math.random){ return ORDER[stage]||['sunao','kimagure','usotsuki'][Math.floor(rnd()*3)]; }
function throwHand(rnd=Math.random){ return KEYS[Math.floor(rnd()*3)]; }
function judge(me,op){ return me===op?0:BEATS[me]===op?1:-1; }
const api={KEYS,BEATS,WINNER_OF,LADDER,OPP,ORDER,stageOpp,throwHand,judge};
if(typeof module!=='undefined') module.exports=api; else root.JK=api;
})(this);
