// S12 焼きたてたい焼きの戻りを、手つき3通りの人のまねで測る。node test/s12people.js [回数]
// まねる人は、炎の高さから焼けた量を見つもる。その回の強さの読み違い（bias、ずっと同じ向き）と、ゆれの読み違い（seg）がある。
// のぞいた段階で見つもりを直し、「goal の段階に入った見こみが q 以上」になったら開ける。goal 以上なら取り出す
const S=require('../js/logic/s12.js'); const N=+process.argv[2]||1500, DT=.05, NP=120;
if(process.env.END) S.END=JSON.parse(process.env.END);
let sd=12345; const rnd=()=>((sd=(sd*16807)%2147483647)/2147483647); const g=()=>Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(2*Math.PI*rnd());
const SK={'上手':[.18,.15,.1],'ふつう':[.25,.3,.18],'下手':[.33,.5,.3]};
function play(n,[bias,seg,react],goal,q){
  const f=S.fire(rnd); let heat=0,t=0,left=n; const my=Math.exp(bias*g());
  let P=Array.from({length:NP},()=>({h:0,b:Math.exp(bias*g()),s:1})), segI=-1, sn=1;
  for(;;){
    let w=0; // 閉めて焼く
    for(;;){ const r=S.rate(f,t); let i=0; while(i+1<f.length&&f[i+1].t<=t) i++; if(i!==segI){ segI=i; sn=Math.exp(seg*g()); P.forEach(p=>p.s=Math.exp(seg*g())); }
      heat+=r*DT; t+=DT; w+=DT; const see=r*my*sn; let c=0; for(const p of P){ p.h+=see*p.b*p.s*DT; if(p.h>=S.END[goal-1]) c++; }
      if(c/NP>=q||t>80) break; }
    const late=Math.max(.05,.12+react*Math.abs(g())); for(let k=0;k<late;k+=DT){ heat+=S.rate(f,t)*DT; t+=DT; }
    left--; const z=S.stage(heat); if(z>=S.PAY.length) return 0; if(!left||z>=goal) return S.PAY[z];
    const lo=z?S.END[z-1]:0, hi=S.END[z]; let K=P.filter(p=>p.h>=lo&&p.h<hi); if(K.length<4) K=P.map(p=>({...p,h:lo+(hi-lo)*rnd()}));
    P=Array.from({length:NP},()=>{ const p=K[Math.floor(rnd()*K.length)]; return {h:p.h,b:p.b*Math.exp(.03*g()),s:p.s}; });
  } }
if(require.main===module) for(const [k,s] of Object.entries(SK)){ const row=[]; for(const n of [1,2,3,4]){ let best=null;
    for(const goal of [1,2,3,4]) for(const q of [.15,.3,.45,.6]){ let sum=0; const M=N/4|0; for(let i=0;i<M;i++) sum+=play(n,s,goal,q); const e=sum/M/(100*n); if(!best||e>best.e) best={e,goal,q}; }
    const c={}; let sum=0; for(let i=0;i<N;i++){ const p=play(n,s,best.goal,best.q); c[p]=(c[p]||0)+1; sum+=p; }
    row.push(`${n*100}: ${(sum/N/n/100).toFixed(2)} [${S.PAY[best.goal]}ねらい] `+[0,...S.PAY].map(p=>`${p}=${((c[p]||0)/N*100).toFixed(0)}%`).join(' ')); }
  console.log(k+'\n  '+row.join('\n  ')); }
module.exports={play,SK};
