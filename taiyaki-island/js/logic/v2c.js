/* たい焼きアイランド カジノ（夜市）の数字ときまり。画面を持たない。node でテストする。
   払出は「10あたりの元手込みの額」pay10 で持ち、あんこは 賭けた額×pay10÷10。
   C05 ブラックジャック・C06 ポーカー・C07 バカラは BJ・PK・BC、C09 は V2.C09 を使う。 */
(function(root){
const R=Math.random;
const ri=(n,rnd=R)=>Math.floor(rnd()*n);
const die=(rnd=R)=>1+ri(6,rnd);
const payOf=(bet,pay10)=>Math.floor(bet*pay10/10);

/* ===== C04 ハイ＆ロー ===== */
const HL={MAXW:10,EDGE:.99,LIMIT:100,
  n(base,dir){ return dir>0?13-base:base-1; },
  // 成功したときの仮払出（丸めない）
  next(cur,base,dir){ const n=this.n(base,dir); return n>0?cur*this.EDGE*12/n:0; },
  // その方向を選べるか。first は最初の掛け金
  can(cur,base,dir,first){ const n=this.n(base,dir); return n>0&&this.next(cur,base,dir)<=first*this.LIMIT; },
  // 基準札。1と13は片側しかないので引き直す
  base(rnd=R){ let b; do{ b=1+ri(13,rnd); }while(b===1||b===13); return b; },
  // 次の札。同じ数は引き直し
  draw(base,rnd=R){ let v; do{ v=1+ri(13,rnd); }while(v===base); return v; },
  hit(base,v,dir){ return dir>0?v>base:v<base; },
};

/* ===== C08 大将のチンチロ ===== */
// 役の強さ。111=100、ほかのゾロ目=90+目、456=80、ペアの残り=10+目、役なし=0、123=-1
function ccRank(d){ const [x,y,z]=[...d].sort((a,b)=>a-b);
  if(x===z) return x===1?100:90+x;
  if(x===4&&y===5&&z===6) return 80;
  if(x===1&&y===2&&z===3) return -1;
  if(x===y) return 10+z; if(y===z) return 10+x;
  return 0; }
function ccName(r){ if(r===100) return 'ピンゾロ'; if(r>90) return `${r-90}のゾロ目`; if(r===80) return 'シゴロ'; if(r>10) return `${r-10}の目`; if(r===-1) return 'ヒフミ'; return '目なし'; }
// 役が出るまで最大3投。tries は投げた目の列
function ccSet(rnd=R){ const tries=[]; for(let i=0;i<3;i++){ const d=[die(rnd),die(rnd),die(rnd)]; tries.push(d); if(ccRank(d)!==0) break; } return {tries,rank:ccRank(tries[tries.length-1])}; }
// 子から見た pay10。勝ち19、同格10、負け0
function ccPay10(me,boss){ return me>boss?19:me===boss?10:0; }

/* ===== C06 ポーカーの役の名前（PK.PAY の順） ===== */
const PKNAME=['ロイヤル','ストレートフラッシュ','フォーカード','フルハウス','フラッシュ','ストレート','スリーカード','ツーペア','Jより上のペア'];

const api={payOf,HL,ccRank,ccName,ccSet,ccPay10,PKNAME};
if(typeof module!=='undefined') module.exports=api; else root.V2C=api;
})(this);
