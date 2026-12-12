const MO=require('../js/logic/meoshi.js'), A=require('assert');
// ねらう人：ボーナス持ち越し中は、そろう位置の近くを押す。ふつうは適当に押す
function play(games,acc){
  let paid=0,got=0,carry=null,bonusLeft=0,bonusKind=null,bonuses=0,waits=[],wait=0,bad=0;
  for(let g=0;g<games;g++){
    const inB=bonusLeft>0; if(!inB) paid++;
    const flag=MO.draw(carry,inB); if(!inB&&(flag==='S'||flag==='A')) carry=flag;
    const tops=[0,1,2].map(()=>Math.floor(Math.random()*MO.N)), stopped=[false,false,false];
    for(const c of [0,1,2]){
      let p=Math.floor(Math.random()*MO.N);
      if(carry&&!inB){ // ねらう：そろう位置から0〜3コマ手前を押す（たまに失敗）
        const okT=[...Array(MO.N).keys()].filter(t=>{ const tt=tops.slice(); tt[c]=t; return MO.LINES.some(L=>[0,1,2].filter(i=>stopped[i]||i===c).every(i=>MO.at(i,tt[i],L[i])===carry)); });
        if(okT.length&&Math.random()<acc) p=MO.mod(okT[Math.floor(Math.random()*okT.length)]+Math.floor(Math.random()*4)); }
      tops[c]=MO.choose(c,p,tops,stopped,flag,inB?null:carry); stopped[c]=true; }
    const r=MO.settle(tops,flag);
    // フラグなしでそろう・フラグとちがう役がそろうのは不具合
    r.wins.forEach(w=>{ if(w.k!==flag&&w.k!==carry) bad++; }); if(!flag&&!r.bonus&&r.mult>0) bad++;
    got+=r.mult;
    if(inB){ bonusLeft--; }
    else { if(carry) wait++; if(r.bonus){ bonuses++; waits.push(wait); wait=0; carry=null; bonusLeft=MO.BONUS[r.bonus].games; } }
  }
  return {rtp:got/paid,bonuses,avgWait:waits.reduce((a,b)=>a+b,0)/Math.max(1,waits.length),bad};
}
const G=400000;
const a=play(G,.85), m=play(G,.4), b=play(G,0);
A.equal(a.bad,0); A.equal(m.bad,0); A.equal(b.bad,0);
const f=(n,x)=>`${n} ${(x.rtp*100).toFixed(1)}% 持ち越し平均${x.avgWait.toFixed(1)}回`;
console.log([f('ねらう人',a),f('そこそこ',m),f('適当',b)].join(' / '));
A.ok(a.rtp>.94&&a.rtp<1.0,'ねらう人の戻り'); A.ok(m.rtp>.9,'そこそこでもそれなり');
console.log('ok');
