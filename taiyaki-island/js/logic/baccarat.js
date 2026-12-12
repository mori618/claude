/* バカラのルール（画面なし）。ブラウザでは window.BC、node では module.exports
   プレイヤーとバンカー、合計の下1けたが9に近いほうが勝ち。3枚目はきまりで自動。
   プレイヤー x2、バンカー x1.95、タイ x10（タイのときプレイヤー・バンカーへの賭けは戻る） */
(function(root){
const MULT={p:2,b:1.95,t:10};
const val=c=>c.r>=10?0:c.r, pts=hd=>hd.reduce((a,c)=>a+val(c),0)%10;
// バンカーが3枚目を引くか。p3v=プレイヤーの3枚目の数（引いていなければ null）
function bankerDraws(bk,p3v){ if(p3v===null) return bk<=5;
  return bk<=2||(bk===3&&p3v!==8)||(bk===4&&p3v>=2&&p3v<=7)||(bk===5&&p3v>=4&&p3v<=7)||(bk===6&&(p3v===6||p3v===7)); }
// 1回分を配る。draw() はカードを1枚返す。順番どおりの配り方 order も返す（画面で同じ順に見せる）
function deal(draw){
  const P=[draw(),draw()], B=[draw(),draw()], order=[['p',0],['b',0],['p',1],['b',1]];
  let natural=false;
  if(pts(P)>=8||pts(B)>=8) natural=true;
  else { let p3=null; if(pts(P)<=5){ p3=P[2]=draw(); order.push(['p',2]); }
    if(bankerDraws(pts(B),p3?val(p3):null)){ B[2]=draw(); order.push(['b',2]); } }
  const p=pts(P), b=pts(B), res=p>b?'p':b>p?'b':'t';
  return {P,B,order,natural,res,p,b};
}
function payout(side,res,bet){ if(res===side) return Math.floor(bet*MULT[side]); if(res==='t') return bet; return 0; }
const api={MULT,val,pts,bankerDraws,deal,payout};
if(typeof module!=='undefined') module.exports=api; else root.BC=api;
})(this);
