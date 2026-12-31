// S24 空中配達の戻りを、手つき3通りの人のまねで測る。node test/s24people.js [回数]
// 人のまね: 段ごとに行く先を決め、動く。ねらいのずれは、動く道のりが長く時間が短いほど大きい（sd=base+move*道のり/秒）。lapse=見落としておくれる見こみ（速いほどふえる）
// やめどき: 残りの段と袋の中の額で「届ける」を押す。いちばん得な押し方（袋の中がいくらになったら届けるか）を探して使う
const S=require('../js/logic/s24.js'); const N=+process.argv[2]||4000;
let sd=12345; const rnd=()=>((sd=(sd*16807)%2147483647)/2147483647); const g=()=>Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(2*Math.PI*rnd());
const SK={'上手':[.015,.07,.015],'ふつう':[.025,.11,.035],'下手':[.035,.16,.07]};
function play(lv,[base,move,lapse],stop,by){
  const s=S.make(lv,rnd), cut=x=>Math.max(S.X[0],Math.min(S.X[1],x)); const ts=[...new Set(s.items.map(o=>o.t))].sort((a,b)=>a-b); let to=.5;
  for(let i=0;i<ts.length;i++){
    if(s.sum>=stop){ s.deliver(); return s; }
    const T=(ts[i]-s.t)/s.spd, now=s.items.filter(o=>o.t===ts[i]), next=s.items.filter(o=>o.t===ts[i+1]), good=now.filter(o=>o.k>=0).sort((a,b)=>b.k-a.k);
    let aim=good.length?good[0].x:s.x; const bad=now.filter(o=>o.k<0);
    if(!good.length){ const b=bad[0].x; aim=b+(b>.5?-.15:.15); }          // こげの次に抹茶: わきで待つ
    else if(bad.length){ const near=bad.filter(o=>Math.abs(o.x-aim)<.21); if(near.length===1) aim+=Math.sign(aim-near[0].x)*.04; }
    const d=Math.abs(aim-s.x), err=(base+move*d/Math.max(.2,T))*g(); to=cut(aim+err); if(rnd()<lapse*s.spd*(T<.6?1.6:1)) to=cut(s.x+(aim-s.x)*rnd());
    const n=Math.max(1,Math.ceil(T/.02)); for(let k=0;k<n&&!s.over;k++) s.step(T/n+(k===n-1?1e-6:0),to).forEach(([e,o])=>{ if(by&&e==='catch') by[o.k]=(by[o.k]||0)+1; });
    if(s.over) return s; }
  return s; }
const STOP=[30,50,70,100,150,200,300,400,500,650,800,1000,1300,9e9];
function best(lv,k,M=600){ let b=null; for(const st of STOP){ let a=0; for(let i=0;i<M;i++) a+=play(lv,k,st).sum; if(!b||a>b.a) b={a,st}; } return b.st; }
if(require.main===module) for(const [name,k] of Object.entries(SK)){ console.log(name); for(let lv=0;lv<4;lv++){ const st=best(lv,k,N/5|0), by={}, a=[]; let burn=0, end=0; for(let i=0;i<N;i++){ const s=play(lv,k,st,by); a.push(s.sum); if(s.over==='burn') burn++; } a.sort((x,y)=>x-y);
  let full=0, all=0; for(let i=0;i<N/2;i++){ const s=play(lv,k,9e9); if(s.over==='all') full++; all+=s.sum; }
  const m=a.reduce((x,y)=>x+y)/N, b=(lv+1)*100; console.log(`  ${b}: ${(m/b).toFixed(2)}倍 [${st>1e6?'最後まで':st+'で届ける'}] 0で終わる${(burn/N*100).toFixed(0)}% 中央${a[N>>1]} 上1割${a[N*.9|0]} 最大${a[N-1]} | 最後まで受けると ${(all/(N/2)/b).toFixed(2)}倍、受けきる${(full/(N/2)*100).toFixed(0)}%`); } }
module.exports={play,SK,best};
