/* 大将と1対1のドローポーカーのルール（画面なし）。ブラウザでは window.PK、node では module.exports
   5枚ずつ配る → 1回だけ取りかえる → 勝負（同じ額を足す）か、おりる。
   大将はワンペア以上なら勝負を受け、役なしならおりる。役の強さはふつうのポーカーと同じ */
(function(root){
const NAME=['役なし','ワンペア','ツーペア','スリーカード','ストレート','フラッシュ','フルハウス','フォーカード','ストレートフラッシュ','ロイヤル'];
const ALL=[0,1,2,3,4];
const rv=r=>r===1?14:r; // Aを一番強く
const face=v=>({14:'A',13:'K',12:'Q',11:'J'})[v]||String(v);
// 役の番号 cat（NAME の順）と、同じ役どうしをくらべる数字の並び k（強い順）
function rank(cs){
  const c={}; cs.forEach(x=>{ const v=rv(x.r); c[v]=(c[v]||0)+1; });
  const g=Object.keys(c).map(v=>[c[v],+v]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]); let k=g.map(x=>x[1]);
  const flush=cs.every(x=>x.s===cs[0].s), a=g[0][0], b=g.length>1?g[1][0]:0;
  const top=g.length<5?0:k[0]-k[4]===4?k[0]:k[0]===14&&k[1]===5?5:0; // ストレートの一番上。A-2-3-4-5 は5
  const cat=top&&flush?(top===14?9:8):a===4?7:a===3&&b===2?6:flush?5:top?4:a===3?3:a===2&&b===2?2:a===2?1:0;
  if(top) k=[top]; return {cat,k};
}
// a が強ければ 1、弱ければ -1、同じなら 0。by は勝ち負けを決めた数字（役の差で決まったら 0）
function compare(a,b){ const A=rank(a), B=rank(b); if(A.cat!==B.cat) return {w:A.cat>B.cat?1:-1,by:0};
  for(let i=0;i<A.k.length;i++) if(A.k[i]!==B.k[i]) return {w:A.k[i]>B.k[i]?1:-1,by:Math.max(A.k[i],B.k[i])}; return {w:0,by:0}; }
// 役を作っている札の位置
function makers(cs){ const {cat}=rank(cs); if(!cat) return []; if(cat===4||cat===5||cat===6||cat>7) return ALL; return ALL.filter(i=>cs.filter(x=>x.r===cs[i].r).length>1); }
// 残す札（true=残す）。よく知られた選び方で、大将はいつもこれで取りかえる
function keep(cs){ const {cat}=rank(cs), v=cs.map(x=>rv(x.r)), H=a=>ALL.map(i=>a.includes(i));
  if(cat) return H(makers(cs));
  for(let s=0;s<4;s++){ const f=ALL.filter(i=>cs[i].s===s); if(f.length===4) return H(f); }
  for(const o of ALL){ const a=ALL.filter(i=>i!==o), w=a.map(i=>v[i]).sort((x,y)=>x-y); if(w[3]-w[0]===3&&w[3]<14) return H(a); } // 両側が開いた4枚
  return H([...ALL].sort((a,b)=>v[b]-v[a]).slice(0,2)); }
const calls=cs=>rank(cs).cat>0;
const api={NAME,rv,face,rank,compare,makers,keep,calls};
if(typeof module!=='undefined') module.exports=api; else root.PK=api;
})(this);
