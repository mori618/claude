/* たい焼きレースのルール（画面なし）。ブラウザでは window.RC、node では module.exports
   5匹のたい焼きが走る。どれが1着かを当てる。ボタンを押すたびにそのたい焼きへ1口ずつ賭けられる。
   同時に賭けられるのは2匹まで、1レース10口まで。当たったら 賭けた口数 x オッズ（BET込み）。
   オッズは強さの順に x2.3 / x3.7 / x5.4 / x8.4 / x13。毎レース「調子」が出るが、当たるのは7割くらい */
(function(root){
const BASE=[.40,.25,.17,.11,.07];
const ODDS=[2.3,3.7,5.4,8.4,13];
const MAX_PICK=2, MAX_KUCHI=10;
const NAMES=['あずき','カスタード','まっちゃ','チョコ','しろあん'];
const COND={up:{name:'絶好調',f:1.15},flat:{name:'ふつう',f:1},down:{name:'いまいち',f:.85}};
const CK=['up','flat','down'];
const HINT_OK=.7;
// 1レースの組み合わせ。lane ごとに {name,rank,odds,cond,shown,p}
function card(rnd=Math.random){
  const ranks=[0,1,2,3,4]; for(let i=4;i>0;i--){ const j=Math.floor(rnd()*(i+1)); [ranks[i],ranks[j]]=[ranks[j],ranks[i]]; }
  const L=ranks.map((r,i)=>{ const cond=CK[Math.floor(rnd()*3)]; const shown=rnd()<HINT_OK?cond:CK[Math.floor(rnd()*3)]; return {name:NAMES[i],rank:r,odds:ODDS[r],cond,shown,w:BASE[r]*COND[cond].f}; });
  const s=L.reduce((a,x)=>a+x.w,0); L.forEach(x=>x.p=x.w/s); return L;
}
// 1着を決める（lane番号）
function winner(L,rnd=Math.random){ let u=rnd(); for(let i=0;i<L.length;i++){ u-=L[i].p; if(u<0) return i; } return L.length-1; }
// 賭けの追加。bets は lane ごとの口数の配列。できなければ理由を返す
function add(bets,i){ const tot=bets.reduce((a,b)=>a+b,0); if(tot>=MAX_KUCHI) return 'max';
  const picked=bets.filter(b=>b>0).length; if(!bets[i]&&picked>=MAX_PICK) return 'two'; bets[i]++; return null; }
const total=bets=>bets.reduce((a,b)=>a+b,0);
// 払い戻し（BETの何倍）
const payout=(bets,L,w)=>bets[w]*L[w].odds;
const api={BASE,ODDS,MAX_PICK,MAX_KUCHI,NAMES,COND,CK,HINT_OK,card,winner,add,total,payout};
if(typeof module!=='undefined') module.exports=api; else root.RC=api;
})(typeof window!=='undefined'?window:globalThis);
