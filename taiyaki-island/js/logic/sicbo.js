/* たい焼き大小のルール（画面なし）。ブラウザでは window.SB、node では module.exports
   サイコロ3つの合計で勝負。倍率はBET込み。
   大（11〜17）・小（4〜10）は x2。ぞろ目のときは大も小も負け。
   合計ぴったりは出にくさで x8〜x70。ぞろ目どれでも x35、ぞろ目の数を指定すると x210 */
(function(root){
const TOTAL={4:70,5:35,6:21,7:14,8:10,9:8.5,10:7.8,11:7.8,12:8.5,13:10,14:14,15:21,16:35,17:70};
const ANY=35, TRIPLE=210, BIGSMALL=2;
const isTriple=d=>d[0]===d[1]&&d[1]===d[2];
const sum=d=>d[0]+d[1]+d[2];
// 賭けの名前 → 当たりか
function wins(key,d){ const s=sum(d), t=isTriple(d);
  if(key==='big') return !t&&s>=11&&s<=17; if(key==='small') return !t&&s>=4&&s<=10;
  if(key==='any') return t; if(key[0]==='t') return t&&d[0]===+key.slice(1); if(key[0]==='s') return s===+key.slice(1); return false; }
function mult(key){ if(key==='big'||key==='small') return BIGSMALL; if(key==='any') return ANY; if(key[0]==='t') return TRIPLE; if(key[0]==='s') return TOTAL[+key.slice(1)]||0; return 0; }
function payout(bets,d){ let w=0; for(const [k,v] of Object.entries(bets)) if(v&&wins(k,d)) w+=v*mult(k); return w; }
function roll(rnd=Math.random){ return [0,0,0].map(()=>1+Math.floor(rnd()*6)); }
const KEYS=['big','small','any',...[1,2,3,4,5,6].map(n=>'t'+n),...Object.keys(TOTAL).map(n=>'s'+n)];
const api={TOTAL,ANY,TRIPLE,BIGSMALL,isTriple,sum,wins,mult,payout,roll,KEYS};
if(typeof module!=='undefined') module.exports=api; else root.SB=api;
})(typeof window!=='undefined'?window:globalThis);
