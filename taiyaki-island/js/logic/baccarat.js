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
/* めくっていない札 1枚が数 v（0〜9、0は10と絵札）だったら勝負はどうなるか。決まるなら 'p'・'b'・'t'、まだ続くなら null
   P・B は見えている札だけ。4枚がそろう前に呼ぶときは null */
function after(P,B,who,v){
  const c={r:v||10}, p=who==='p'?[...P,c]:P, b=who==='b'?[...B,c]:B;
  if(p.length<2||b.length<2) return null;
  const pp=pts(p), bb=pts(b), end=pp>bb?'p':bb>pp?'b':'t';
  if(p.length===2&&b.length===2){ if(pp>=8||bb>=8) return end; return pp<=5||bankerDraws(bb,null)?null:end; }
  if(b.length===2) return bankerDraws(bb,p[2].r>=10?0:p[2].r)?null:end;
  return end;
}
/* めくる札の絵の位置（たい焼きの数＝札の数）。x・y は札の幅・高さに対する割合。上から順に見えていく */
const PIP={1:[[.5,.5]],2:[[.5,.17],[.5,.83]],3:[[.5,.17],[.5,.5],[.5,.83]],4:[[.27,.17],[.73,.17],[.27,.83],[.73,.83]]};
PIP[5]=[...PIP[4],[.5,.5]]; PIP[6]=[...PIP[4],[.27,.5],[.73,.5]]; PIP[7]=[...PIP[6],[.5,.335]]; PIP[8]=[...PIP[7],[.5,.665]];
PIP[9]=[[.27,.17],[.73,.17],[.27,.39],[.73,.39],[.27,.61],[.73,.61],[.27,.83],[.73,.83],[.5,.5]];
PIP[10]=[...PIP[9].slice(0,8),[.5,.28],[.5,.72]];
// 札 r（1〜13）を上から k（0〜1）まで見たときに見える物。同じ文字列なら見分けがつかない
function look(r,k){ if(r>10) return k>.05?'絵':''; return PIP[r].filter(q=>q[1]-.03<k).map(q=>q.join()).sort().join(' '); }
// 上から k まで見えたとき、まだありえる数（0〜9）
function rest(r,k){ const me=look(r,k), s=new Set(); for(let x=1;x<=13;x++) if(look(x,k)===me) s.add(x>=10?0:x); return s; }
const api={MULT,val,pts,bankerDraws,deal,payout,after,PIP,look,rest};
if(typeof module!=='undefined') module.exports=api; else root.BC=api;
})(this);
