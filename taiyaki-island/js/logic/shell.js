/* どっちの袋のルール。袋の入れかえは本当にその通りに動くので、目で追えれば当てられる。
   まぜ終わったら、袋を1つだけ選ぶ（当たれば x2.7）か、2つ選ぶ（当たれば x1.35）か。
   当てずっぽうなら、どちらも平均の戻りは90%。目で追える人ほど1つに絞るのが得になる */
(function(root){
const BAGS=3, SWAPS=10, MS=300;
const MULT={1:2.7,2:1.35};
// 入れかえの手順。{a,b} は「位置」の番号（左から0）。fake はくっついて離れるだけ（中身は変わらない）
function plan(rnd=Math.random){
  const out=[]; let prev='';
  for(let i=0;i<SWAPS;i++){
    let a,b,key; do{ a=Math.floor(rnd()*BAGS); b=Math.floor(rnd()*(BAGS-1)); if(b>=a) b++; key=Math.min(a,b)+'-'+Math.max(a,b); }while(key===prev);
    prev=key;
    const fake=i>1 && rnd()<.15;
    const ms=Math.round(MS*(i<2?1.35:1)*(i>SWAPS*.6?.8:1));   // 後半ほど速く
    out.push({a,b,fake,ms});
  }
  return out;
}
// 当たりの袋が最後にどの位置にいるか
function follow(start,steps){ let p=start; for(const s of steps){ if(s.fake) continue; if(p===s.a) p=s.b; else if(p===s.b) p=s.a; } return p; }
// 選んだ位置（1つか2つ）と当たりの位置から、BETの何倍か
const payout=(picks,hit)=>picks.length>=1&&picks.length<=2&&picks.includes(hit)?MULT[picks.length]:0;
const api={BAGS,SWAPS,MS,MULT,plan,follow,payout};
if(typeof module!=='undefined') module.exports=api; else root.SH=api;
})(this);
