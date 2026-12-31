// S31 どの袋に？の戻りを、手つき3通りの人のまねで測る。node test/s31people.js [回数]
// 人のまね: 追う袋を決めて目で追う。1手ごとに、追っている袋が動く組に入っていると、見失って同じ組の別の袋を追ってしまうことがある
//   見失う見こみ = miss * 追う数/2 * 同時に動く数/2 * (0.36/1手の秒)^1.5（上限60%）。見失ったうち aware の割合は自分で気づき、その2つは「あやしい」になる
// 追い方: いちばん大きいの／大きい2つ／良い3つ／こげ2つ。止まったら、あやしくない所を額の大きい順に開ける。greedy はあやしい所も開ける
// 何回目でもらうかと追い方は、いちばん得なものを探して使う
const S=require('../js/logic/s31.js'); const N=+process.argv[2]||4000;
let sd=12345; const rnd=()=>((sd=(sd*16807)%2147483647)/2147483647);
const SK={'上手':[.035,.8],'ふつう':[.075,.6],'下手':[.13,.45]};
const WAY=[['top',0],['top2',0],['good',0],['koge',0],['koge',1]];
// 1回ぶんを追って開ける
function round(s,[miss,aware],[way,greedy],r){
  const good=s.bags.filter(b=>b.k>=0).sort((a,b)=>b.k-a.k), tr=(way==='koge'?s.bags.filter(b=>b.k<0):good.slice(0,{top:1,top2:2,good:3}[way])).map(b=>({k:b.k,s:b.s})), un=new Set(); // tr=頭の中の場所
  for(const m of s.moves){ const mv=[0,1,2,3,4].filter(k=>m[k]).length, u2=new Set([...un].map(k=>m[k]?m[k][0]:k));
    for(const t of tr){ if(!m[t.s]) continue; const to=m[t.s][0], p=Math.min(.6,miss*tr.length/2*mv/2*Math.pow(.36/s.dur,1.5)); if(r()<p){ let c=[0,1,2,3,4].filter(k=>m[k]&&k!==to); if(m.type==='one') c=[t.s]; const w=c[Math.floor(r()*c.length)]; if(r()<aware){ u2.add(w); u2.add(to); } t.s=w; } else t.s=to; }
    un.clear(); u2.forEach(k=>un.add(k)); }
  s.step(1e4); const ok=k=>greedy||!un.has(k); let list;
  if(way==='koge'){ const bad=tr.map(t=>t.s); list=[0,1,2,3,4].filter(k=>!bad.includes(k)&&ok(k)); } else list=tr.map(t=>t.s).filter((k,i,a)=>a.indexOf(k)===i&&ok(k));
  for(const k of list){ if(s.over) break; s.open(s.bags.findIndex(b=>b.s===k)); } }
// how=[1・2回目の追い方, 最後の回の追い方, 何回目でもらうか]
function play(lv,sk,[a,b,R],r=rnd){ const s=S.make(lv,r); for(let i=1;i<=R;i++){ round(s,sk,i===R?b:a,r); if(s.over) return s; if(i<R&&!s.next()) break; } s.take(); return s; }
function best(lv,k,M=500){ let b=null; for(const x of WAY) for(const y of WAY) for(const R of [1,2,3]){ if(R===1&&x!==WAY[0]) continue; let a=0; for(let i=0;i<M;i++) a+=play(lv,k,[x,y,R]).sum; if(!b||a>b.a) b={a,w:[x,y,R]}; } return b.w; }
if(require.main===module) for(const [name,k] of Object.entries(SK)){ console.log(name); for(let lv=0;lv<4;lv++){ const w=best(lv,k,300); let a=0,burn=0,all=0,win=0,z=0; for(let i=0;i<N;i++){ const s=play(lv,k,w); a+=s.sum; if(s.over==='burn') burn++; if(!s.sum) z++; if(s.sum>=(lv+1)*100) win++; if(play(lv,k,[['koge',1],['koge',1],3]).over==='all') all++; }
  const b=(lv+1)*100; console.log(`  ${b}: ${(a/N/b).toFixed(2)}倍 [${w.join(' / ')}回目] 0で終わる${(z/N*100).toFixed(0)}% 入れた分以上${(win/N*100).toFixed(0)}% | 3回とも全部開ける${(all/N*100).toFixed(1)}%`); } }
module.exports={play,SK,best};
