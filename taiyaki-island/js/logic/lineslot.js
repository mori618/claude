/* たい焼きラインスロットのルール（画面なし）。ブラウザでは window.LS、node では module.exports
   3×3の9マス。ラインは 中段 / 上段 / 下段 / ななめ2本 の5本。かけるライン数（1・3・5本）を選ぶ。
   かけたラインに同じたい焼きが3つ並ぶと、ライン1本ぶんのBETの何倍かもらえる（グラサンは何にでもなる）。
   同じ回に2本そろうと、もらう額が x1.1（3本以上は x1.2）。9マス全部が同じたい焼きなら、さらに x10 */
(function(root){
const SYM={basic:'t00',smile:'t02',matcha:'t29',heart:'t07',love:'t08',wild:'t30'};
const PAY={basic:5,smile:8,matcha:15,heart:24,love:60,wild:150};
const NAME={basic:'ふつう',smile:'にこにこ',matcha:'抹茶',heart:'ときめき',love:'あまあま',wild:'グラサン'};
// リールの並び（上から下へ流れる）。3本とも同じ並びの順番を少しずつ変える
const STRIPS=[
  ['basic','basic','basic','smile','matcha','heart','smile','basic','love','smile','matcha','basic','smile','wild','basic','heart','smile','matcha','basic','smile'],
  ['smile','basic','matcha','smile','heart','basic','smile','love','basic','matcha','smile','basic','wild','smile','basic','basic','basic','heart','matcha','smile'],
  ['basic','matcha','smile','basic','heart','smile','basic','wild','matcha','smile','love','basic','basic','basic','heart','smile','matcha','smile','basic','smile'],
];
const L=STRIPS[0].length;
// 5本のライン：[左の行, 真ん中の行, 右の行]（0=上,1=中,2=下）
const LINES=[{id:'mid',rows:[1,1,1],name:'中段'},{id:'top',rows:[0,0,0],name:'上段'},{id:'bot',rows:[2,2,2],name:'下段'},{id:'down',rows:[0,1,2],name:'ななめ'},{id:'up',rows:[2,1,0],name:'ななめ'}];
const LINE_SETS={1:[0],3:[0,1,2],5:[0,1,2,3,4]};
// リールが止まった位置 p（上の段のインデックス）から、見える3マス
const col=(r,p)=>[0,1,2].map(i=>STRIPS[r][(p+i)%L]);
const grid=pos=>pos.map((p,r)=>col(r,p));   // grid[リール][行]
// 3つがそろっているか。そろったたい焼きを返す（グラサンは何にでもなる）
function match3(a){ const n=a.filter(s=>s!=='wild'); if(!n.length) return 'wild'; return n.every(s=>s===n[0])?n[0]:null; }
function evaluate(g,nLines){ const hits=[]; let base=0;
  for(const i of LINE_SETS[nLines]){ const ln=LINES[i]; const k=match3(ln.rows.map((row,r)=>g[r][row])); if(k){ hits.push({i,k,m:PAY[k]}); base+=PAY[k]; } }
  const multi=hits.length>=3?1.2:hits.length===2?1.1:1;
  const all=g.flat(), allSame=!!match3(all);
  return {hits,base,multi,allSame,mult:base*multi*(allSame?10:1)};   // mult はライン1本ぶんのBETに対する倍率
}
// 左と真ん中が止まったとき、かけたラインのどれかでリーチか（右がそろえば当たり）
function reach(g2,nLines){ return LINE_SETS[nLines].filter(i=>{ const ln=LINES[i]; const a=g2[0][ln.rows[0]], b=g2[1][ln.rows[1]]; return a==='wild'||b==='wild'||a===b; }); }
function spin(rnd=Math.random){ return [0,1,2].map(()=>Math.floor(rnd()*L)); }
const api={SYM,PAY,NAME,STRIPS,L,LINES,LINE_SETS,col,grid,match3,evaluate,reach,spin};
if(typeof module!=='undefined') module.exports=api; else root.LS=api;
})(typeof window!=='undefined'?window:globalThis);
