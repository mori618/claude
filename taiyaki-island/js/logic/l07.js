/* L07 目押しスロットのルール（画面なし）。ブラウザでは window.L07、node では module.exports
   レバーを引いたときに当たり（flag）を決め、STOPを押した位置から最大4コマすべって止まる。
   - ふつう・おさんぽ・ひとやすみは、どこで押してもそろう
   - 抹茶きらり・あまあま・グラサンは、ねらって止めないとこぼれる
   - 決まっていない絵は、そろわない位置で止める */
(function(root){
const N=21, SLIP=4;
const SYM={T:'t00',K:'t37',C:'t36',M:'t29',H:'t08',G:'t30'};
const NAME={T:'ふつう',K:'おさんぽ',C:'ひとやすみ',M:'抹茶きらり',H:'あまあま',G:'グラサン'};
const PAY={T:2,K:3,C:5,M:8,H:15,G:60};
// 10,000回のうち何回か。狙う人で約96%、適当に押す人で約80%の戻り（test/l07.test.js）
const FLAG=[['T',1470],['K',770],['C',370],['M',167],['H',100],['G',25]];
// 設定ごとの当たり（低・中・高）。中は1台だけだったときと同じ。どの絵も少しずつ変わるので、回して数えるだけではすぐには分からない
const vary=(C,H,G)=>FLAG.map(([k,n])=>[k,{C,H,G}[k]??n]);
const FLAGS=[vary(290,80,21),FLAG,vary(450,125,30)];
/* 並び。T・K・C は5コマ以内に必ず1つ。グラサンのとなりに必ずあまあまがあるので、そこが一番の狙い目 */
const STRIPS=['TKCMTKCMTKCHTKCMTKCHG','KCTMKCTGHKCTMKCTHKCTM','CTKHGCTKMCTKMCTKHCTKM'].map(s=>s.split(''));
const LINES=[[1,1,1],[0,0,0],[2,2,2],[0,1,2],[2,1,0]]; // 左・中・右のリールの段（0上 1中 2下）
const mod=n=>((n%N)+N)%N;
const at=(c,top,row)=>STRIPS[c][mod(top+row)];
function draw(d,set=1){ let a=0; for(const [k,n] of FLAGS[set]||FLAG){ a+=n; if(d<a) return k; } return null; }
// tops: 各リールの上の段のコマ番号（回っているリールは null）。止まった分だけで、まだそろう見込みのあるライン
function lines(tops){ const out=[]; LINES.forEach((L,i)=>{ let k=null;
  for(let c=0;c<3;c++){ if(tops[c]==null) continue; const v=at(c,tops[c],L[c]); if(k==null) k=v; else if(k!==v) return; }
  if(k!=null) out.push({i,k}); }); return out; }
// 止める位置。base: 押したときに次にそろう位置。すべりは少ないほど良い
function stop(tops,c,base,flag){
  let best=null, bs=-1e9;
  for(let s=0;s<=SLIP;s++){ const t=mod(base-s), T=tops.slice(); T[c]=t;
    const w=lines(T), own=w.filter(x=>x.k===flag), hit=own.length; let sc=hit*100-s;
    // ねらう絵が決まっているときは、できるだけ下の段まで引きこむ。下の段はあとのリールが一番そろえやすく、窓に見えた絵をそのまま押せばそろう
    if(hit&&'MHG'.includes(flag)) sc+=10*Math.max(...own.map(x=>LINES[x.i][c]));
    if(T.every(x=>x!=null)&&w.length>hit) sc-=1000;
    if(sc>bs){ bs=sc; best=t; } }
  return best;
}
const api={N,SLIP,SYM,NAME,PAY,FLAG,FLAGS,STRIPS,LINES,mod,at,draw,lines,stop,
  mult(tops){ return lines(tops).reduce((a,w)=>a+PAY[w.k],0); }};
if(typeof module!=='undefined') module.exports=api; else root.L07=api;
})(this);
