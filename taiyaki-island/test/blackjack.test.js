const BJ=require('../js/logic/blackjack.js'), A=require('assert');
const C=(...rs)=>rs.map(r=>({s:0,r}));
A.equal(BJ.total(C(1,13)),21); A.ok(BJ.isBJ(C(1,13))); A.equal(BJ.total(C(1,1,9)),21); A.equal(BJ.total(C(10,6,9)),25);
A.ok(BJ.soft(C(1,6))); A.ok(!BJ.soft(C(1,6,10)));
A.equal(BJ.settle(C(10,8),C(10,7)).mult,2); A.equal(BJ.settle(C(1,13),C(10,7)).mult,2.5); A.equal(BJ.settle(C(10,7),C(10,7)).mult,1);
A.equal(BJ.settle(C(10,6,9),C(10,10,5)).mult,0); A.equal(BJ.settle(C(10,2),C(10,6,9)).mult,2);
A.equal(BJ.suggest(C(10,6),{r:10},true),'hit'); A.equal(BJ.suggest(C(10,6),{r:5},true),'stand'); A.equal(BJ.suggest(C(6,5),{r:6},true),'dbl');
// 6デッキで、おすすめどおりに遊んだときと、17まで引くだけのときの戻り
function deck(){ const d=[]; for(let k=0;k<6;k++) for(let s=0;s<4;s++) for(let r=1;r<=13;r++) d.push({s,r}); for(let i=d.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [d[i],d[j]]=[d[j],d[i]]; } return d; }
function play(n,strat){ let shoe=deck(), paid=0, got=0; const dr=()=>{ if(shoe.length<30) shoe=deck(); return shoe.pop(); };
  for(let i=0;i<n;i++){ let b=1; const ph=[dr(),dr()], dh=[dr(),dr()]; paid+=1;
    if(!BJ.isBJ(ph)&&!BJ.isBJ(dh)){ let first=true;
      while(BJ.total(ph)<21){ const a=strat(ph,dh[0],first); first=false;
        if(a==='stand') break; if(a==='dbl'){ paid+=1; b=2; ph.push(dr()); break; } ph.push(dr()); } }
    if(BJ.total(ph)<=21&&!BJ.isBJ(ph)) while(BJ.dealerHits(dh)) dh.push(dr());
    got+=b*BJ.settle(ph,dh).mult; }
  return got/paid; }
const s=play(600000,BJ.suggest), n=play(600000,ph=>BJ.total(ph)<17?'hit':'stand');
console.log(`おすすめどおり ${(s*100).toFixed(1)}% / 17まで引くだけ ${(n*100).toFixed(1)}%`);
A.ok(s>.97&&s<1.0,'おすすめの戻り'); A.ok(n<s,'考えるほど得');
console.log('ok');
