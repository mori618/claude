/* チンチロのルール（画面なし）。ブラウザでは window.CC、node では module.exports
   親（たい焼き大将）が先に振る。役が出るまで3回まで。サイコロがどんぶりからこぼれたら「ションベン」で負け。
   親がシゴロ以上なら子の負け（強い役ほど多くとられる）、親がヒフミかションベンなら子の勝ち。
   それ以外は子が振って、強いほうが勝ち。子の役が強いほど配当が大きい */
(function(root){
const SHONBEN=.02;
// 役：r=強さ, m=倍率, n=名前, id
function hand(a){ const [x,y,z]=[...a].sort((p,q)=>p-q);
  if(x===z) return x===1?{r:100,m:5,n:'ピンゾロ',id:'pin'}:{r:50+x,m:3,n:`${x}のゾロ目`,id:'zoro'};
  if(x===4&&y===5&&z===6) return {r:40,m:2,n:'シゴロ',id:'shigoro'};
  if(x===1&&y===2&&z===3) return {r:-1,m:2,n:'ヒフミ',id:'hifumi'};
  if(x===y) return {r:z,m:1,n:`${z}の目`,id:'me'}; if(y===z) return {r:x,m:1,n:`${x}の目`,id:'me'};
  return null; }
const MENASHI={r:0,m:1,n:'目なし',id:'none'}, PISS={r:-2,m:1,n:'ションベン',id:'piss'};
// 1回振る。out=こぼれたか
function throw1(rnd=Math.random){ const v=[0,0,0].map(()=>1+Math.floor(rnd()*6)); return {v,out:rnd()<SHONBEN}; }
// 3回まで振って役を決める（画面では1回ずつ見せる）。each(v,out,hd) で途中経過
function rollSet(rnd=Math.random){ const tries=[]; for(let i=0;i<3;i++){ const t=throw1(rnd); tries.push(t);
  if(t.out) return {hd:PISS,tries}; const hd=hand(t.v); if(hd) return {hd,tries}; } return {hd:MENASHI,tries}; }
// 親の役だけで決まるか。決まれば子から見た損得（BETの何倍）を返す
function parentDecides(O){ if(O.r>=40) return -O.m; if(O.id==='hifumi') return 2; if(O.id==='piss') return 1; return null; }
// 子の役と比べて、子から見た損得
function compare(O,M){ if(M.id==='hifumi') return -2; if(M.id==='piss') return -1;
  if(M.r>O.r) return M.m; if(M.r<O.r) return -1; return 0; }
// 損得 p から、戻ってくるあんこ（BET込み）と、追加で払うあんこ
function money(p,bet){ if(p>0) return {back:bet*(1+p),extra:0}; if(p===0) return {back:bet,extra:0}; return {back:0,extra:bet*(-p-1)}; }
const api={SHONBEN,hand,MENASHI,PISS,throw1,rollSet,parentDecides,compare,money};
if(typeof module!=='undefined') module.exports=api; else root.CC=api;
})(this);
