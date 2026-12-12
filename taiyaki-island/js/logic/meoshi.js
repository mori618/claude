/* 目押しスロットのルール（画面なし）。ブラウザでは window.MO、node では module.exports
   回すたびに中で当たり（フラグ）が決まる。小さい当たりは最大4コマすべって勝手にそろう。
   ボーナス（グラサン=BIG、あまあま=REG）は自分でねらって止めないとそろわず、そろうまで持ち越す。
   そろうとボーナスゲーム（BETなしで回せて、毎回抹茶がそろう） */
(function(root){
const N=21, SLIP=4;
const SYM={S:'t30',A:'t08',M:'t29',W:'t02',K:'t23',F:'t00',T:'t07'};
// W（スマイル）と M（抹茶）は5コマ以内に必ず出るように並べる。S と A は1本に1つずつ
const STRIPS=['WKMFWSMTWAMKWFMTWFMTW','WTMFWSMKWFMAWTMFWKMTW','WFMTWKMSWFMTWAMFWTMKW'].map(s=>s.split(''));
const LINES=[[1,1,1],[0,0,0],[2,2,2],[0,1,2],[2,1,0]];
const PAY={S:25,A:10,M:4,W:2}, CHERRY=2;
const BONUS={S:{games:12,name:'BIG'},A:{games:6,name:'REG'}};
const FLAG=[['S',1/220],['A',1/160],['K',1/40],['M',1/20],['W',1/10]];
const mod=x=>((x%N)+N)%N;
const at=(c,t,r)=>STRIPS[c][mod(t+r)];
function lineWins(T){ const out=[]; LINES.forEach((L,i)=>{ const a=at(0,T[0],L[0]);
  if(a!=='K'&&a!=='F'&&a!=='T'&&at(1,T[1],L[1])===a&&at(2,T[2],L[2])===a) out.push({i,k:a}); }); return out; }
const cherry=t0=>[0,1,2].some(r=>at(0,t0,r)==='K');
// 回すときの抽選。ボーナスゲーム中は毎回抹茶。持ち越し中もボーナス以外の小役は抽選する
function draw(carry,inBonus,r=Math.random()){
  if(inBonus) return 'M';
  for(const [k,p] of FLAG){ if((r-=p)<0) return (carry&&(k==='S'||k==='A'))?null:k; } return null; }
// 止める位置をえらぶ。p=押したときの位置、c=リール、tops=いまの位置、stopped=止まっているか
// carry=持ち越し中のボーナス。ボーナスがそろえられる位置を先にえらび、だめなら小役
function choose(c,p,tops,stopped,flag,carry){
  const cands=Array.from({length:SLIP+1},(_,d)=>mod(p-d));
  const done=[0,1,2].filter(i=>stopped[i]&&i!==c), last=done.length===2;
  const T=t=>{ const a=tops.slice(); a[c]=t; return a; };
  const feasible=(t,X)=>LINES.some(L=>[...done,c].every(i=>at(i,i===c?t:tops[i],L[i])===X));
  const badCherry=t=>c===0&&flag!=='K'&&cherry(t);
  const extra=(t,X)=>last&&lineWins(T(t)).some(w=>w.k!==X);
  for(const X of [carry,flag&&flag!=='K'?flag:null]){ if(!X) continue;
    const sc=t=>(feasible(t,X)?0:1e3)+(badCherry(t)?500:0)+(extra(t,X)?100:0)+(at(c,t,1)===X?0:10)+cands.indexOf(t);
    const best=cands.slice().sort((a,b)=>sc(a)-sc(b))[0]; if(sc(best)<100) return best; }
  if(flag==='K'&&c===0){ const ok=cands.find(t=>cherry(t)); if(ok!==undefined) return ok; }
  // そろえられないとき：何もそろわない・こげが出ない位置
  const ok=cands.find(t=>!badCherry(t)&&!(last&&lineWins(T(t)).length));
  return ok!==undefined?ok:cands[0];
}
// 止まった結果の配当（BETの何倍か）と、そろったボーナス
function settle(T,flag){ /* flag の小役と、持ち越しのボーナスだけがそろう */ const w=lineWins(T); let m=0,bonus=null;
  w.forEach(x=>{ m+=PAY[x.k]; if(x.k==='S'||x.k==='A') bonus=x.k; });
  if(flag==='K'&&cherry(T[0])) m+=CHERRY; return {mult:m,bonus,wins:w}; }
// 2つ止まったとき、残り1つでボーナスがそろう形か（テンパイ）
function tenpai(tops,stopped,X){ const rest=[0,1,2].find(i=>!stopped[i]); if(rest===undefined||!X) return false;
  return LINES.some(L=>[0,1,2].filter(i=>i!==rest).every(i=>at(i,tops[i],L[i])===X)); }
const api={N,SLIP,SYM,STRIPS,LINES,PAY,CHERRY,BONUS,FLAG,mod,at,lineWins,cherry,draw,choose,settle,tenpai};
if(typeof module!=='undefined') module.exports=api; else root.MO=api;
})(this);
