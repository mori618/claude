/* たい焼き当てのルール。袋の入れかえは本当にその通りに動くので、目で追えれば必ず当てられる。
   ラウンドが進むほど袋が増え、速く、回数も多くなる。倍率は「そのラウンドまで当て続けたら」の値 */
(function(root){
const ROUNDS=[
  {bags:3,swaps:6, ms:380,mult:1.2},
  {bags:3,swaps:9, ms:300,mult:1.5},
  {bags:4,swaps:10,ms:270,mult:2},
  {bags:4,swaps:13,ms:220,mult:3},
  {bags:5,swaps:15,ms:190,mult:5},
];
// 入れかえの手順。{a,b} は「位置」の番号（左から0）。fake はくっついて離れるだけ（中身は変わらない）
function plan(r,rnd=Math.random){
  const R=ROUNDS[r], out=[]; let prev='';
  for(let i=0;i<R.swaps;i++){
    let a,b,key; do{ a=Math.floor(rnd()*R.bags); b=Math.floor(rnd()*(R.bags-1)); if(b>=a) b++; key=Math.min(a,b)+'-'+Math.max(a,b); }while(key===prev&&R.bags>2);
    prev=key;
    const fake=r>=2 && i>1 && rnd()<.15;
    // 後半ほど少し速く
    const ms=Math.round(R.ms*(i<2?1.35:1)*(i>R.swaps*.6?.85:1));
    out.push({a,b,fake,ms});
  }
  return out;
}
// 当たりの袋が最後にどの位置にいるか（テスト用）
function follow(start,steps){ let p=start; for(const s of steps){ if(s.fake) continue; if(p===s.a) p=s.b; else if(p===s.b) p=s.a; } return p; }
const api={ROUNDS,plan,follow};
if(typeof module!=='undefined') module.exports=api; else root.SH=api;
})(this);
