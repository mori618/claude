/* たい焼きルーレットのきまり（0が1つのヨーロッパ式）。払い戻しは置いたチップ込みの倍率 */
(function(root){
const ORDER=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const col=n=>n===0?'g':RED.has(n)?'r':'k';
const OUT=[['low','1-18',n=>n>=1&&n<=18,2],['even','偶数',n=>n>0&&n%2===0,2],['red','赤',n=>RED.has(n),2],['black','黒',n=>n>0&&!RED.has(n),2],['odd','奇数',n=>n%2===1,2],['high','19-36',n=>n>=19,2],
  ['d1','1〜12',n=>n>=1&&n<=12,3],['d2','13〜24',n=>n>=13&&n<=24,3],['d3','25〜36',n=>n>=25,3]];
const STRAIGHT=36;
function winKeys(n){ return ['n'+n,...OUT.filter(o=>o[2](n)).map(o=>o[0])]; }
function payout(bets,n){ let w=0; if(bets['n'+n]) w+=bets['n'+n]*STRAIGHT; for(const [k,,f,x] of OUT) if(bets[k]&&f(n)) w+=bets[k]*x; return w; }
function spin(rnd=Math.random){ const idx=Math.floor(rnd()*37); return {idx,n:ORDER[idx]}; }
// 玉が止まった数のとなり（ホイール上の左右）
function neighbors(idx){ return [ORDER[(idx+36)%37],ORDER[(idx+1)%37]]; }
// 置いた数が、止まった数のとなりだったか（おしい）
function near(bets,idx){ return neighbors(idx).filter(m=>bets['n'+m]); }
const api={ORDER,RED,col,OUT,STRAIGHT,winKeys,payout,spin,neighbors,near};
if(typeof module!=='undefined') module.exports=api; else root.RL=api; })(this);
