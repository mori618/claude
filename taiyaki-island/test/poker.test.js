const PK=require('../js/logic/poker.js'), A=require('assert');
const C=s=>s.split(' ').map(x=>({r:{A:1,T:10,J:11,Q:12,K:13}[x[0]]||+x[0],s:'shdc'.indexOf(x[1])}));
A.equal(PK.evalHand(C('As Ks Qs Js Ts')),0); A.equal(PK.evalHand(C('9s Ks Qs Js Ts')),1); A.equal(PK.evalHand(C('9s 9h 9d 9c Ts')),2);
A.equal(PK.evalHand(C('9s 9h 9d Tc Ts')),3); A.equal(PK.evalHand(C('2s 5s 9s Js Ks')),4); A.equal(PK.evalHand(C('As 2h 3d 4c 5s')),5);
A.equal(PK.evalHand(C('Js Jh 3d 4c 5s')),8); A.equal(PK.evalHand(C('9s 9h 3d 4c 5s')),-1);
A.deepEqual(PK.suggest(C('As Ks Qs Js 2h')),[true,true,true,true,false]);
A.deepEqual(PK.suggest(C('9s 9h 3d 4c Ks')),[true,true,false,false,false]);
A.equal(PK.chase(C('2s 5s 9s Js Kh'),[true,true,true,true,false]),'フラッシュ');
A.equal(PK.double({r:5},{r:9},'hi'),'win'); A.equal(PK.double({r:5},{r:5},'hi'),'push'); A.equal(PK.double({r:1},{r:13},'hi'),'lose');
function deck(){ const d=[]; for(let s=0;s<4;s++) for(let r=1;r<=13;r++) d.push({s,r}); for(let i=d.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [d[i],d[j]]=[d[j],d[i]]; } return d; }
function play(n,strat){ let got=0; const hits=new Array(9).fill(0);
  for(let i=0;i<n;i++){ const d=deck(), h=d.splice(0,5), held=strat(h); for(let j=0;j<5;j++) if(!held[j]) h[j]=d.pop(); const r=PK.evalHand(h); if(r>=0){ got+=PK.PAY[r][1]; hits[r]++; } }
  return got/n; }
const s=play(1500000,PK.suggest), k=play(600000,h=>{ const r=PK.evalHand(h); return h.map(()=>r>=0); });
console.log(`おすすめどおり ${(s*100).toFixed(1)}% / 役があれば全部残すだけ ${(k*100).toFixed(1)}%`);
A.ok(s>.95&&s<.995,'おすすめの戻り'); A.ok(k<s-.1,'考えるほど得');
console.log('ok');
