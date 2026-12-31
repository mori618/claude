// S48 ひとくち屋台の戻りを、手つき3通りの人のまねで測る。node test/s48people.js [回数]
// tap=1回押すのにかかる秒、miss=味の押しまちがい、plan=だれを先にするかの決め方（2=額と間に合うかで選ぶ・空いた型で先に焼く、1=待たせている人から、0=なんとなく）
const S=require('../js/logic/s48.js'); const N=+process.argv[2]||3000, DT=.05;
let sd=12345; const rnd=()=>((sd=(sd*16807)%2147483647)/2147483647);
const SK={'上手':{tap:.5,miss:.02,plan:2},'ふつう':{tap:.7,miss:.05,plan:1},'下手':{tap:1,miss:.12,plan:0}};
function play(n,k,by){
  const s=S.make(n,rnd); let next=.2;
  const order=()=>{ const l=s.cust.map((c,i)=>i).filter(i=>s.cust[i]);
    if(k.plan===0) return l.sort((a,b)=>(a===s.sel?-1:b===s.sel?1:0));
    if(k.plan===1) return l.sort((a,b)=>s.cust[a].wait-s.cust[b].wait);
    const stock=[0,0,0], cook=[0,0,0]; s.molds.forEach(m=>{ if(m) (m.ok?stock:cook)[m.f]++; }); const free=s.molds.filter(m=>!m).length;
    const sc=i=>{ const c=s.cust[i], st=stock.slice(), ck=cook.slice(); let lack=0,w=0,left=0; c.want.forEach(x=>{ if(x.got) return; left++; if(st[x.f]>0) st[x.f]--; else if(ck[x.f]>0){ ck[x.f]--; w=1; } else lack++; });
      const need=(lack?S.COOK*Math.ceil(lack/Math.max(1,free))+k.tap*lack:w*S.COOK*.5)+left*k.tap; return need<c.wait?c.val/(left+1)+1e3/(1+c.wait)*.05:-1+c.val*1e-6; };
    const v=l.map(i=>[i,sc(i)]).sort((a,b)=>b[1]-a[1]); return v.map(x=>x[0]); };
  while(!s.over){
    if(s.t>=next){ next=s.t+k.tap*(.75+.5*rnd()); const l=order(); let did=false;
      const cook=[0,0,0]; s.molds.forEach(m=>{ if(m) cook[m.f]++; });
      // 渡せるものを先に渡す
      for(const i of l){ const c=s.cust[i]; const mi=s.molds.findIndex(m=>m&&m.ok&&c.want.some(w=>!w.got&&w.f===m.f)); if(mi>=0){ if(k.plan===2&&i!==s.sel&&s.cust[s.sel]&&s.cust[s.sel].want.some(w=>!w.got&&w.f===s.molds[mi].f)){ s.pick(i); did=true; break; }
          const r=s.give(mi); if(r&&r.done&&by) by[r.c.n]=(by[r.c.n]||0)+1; did=true; break; } }
      if(!did&&s.molds.includes(null)){ for(const i of l){ for(const w of s.cust[i].want){ if(w.got) continue; if(cook[w.f]>0) cook[w.f]--; else { s.bake(rnd()<k.miss?Math.floor(rnd()*3):w.f); did=true; break; } } if(did) break; }
        if(!did&&k.plan===2&&s.t<S.TIME-7){ const c2=[0,0,0]; s.molds.forEach(m=>{ if(m) c2[m.f]++; }); const f=c2.indexOf(Math.min(...c2)); if(c2[f]<1||s.molds.filter(m=>!m).length>2) s.bake(f); } } }
    s.step(DT); }
  return s; }
if(require.main===module) for(const [name,k] of Object.entries(SK)){ console.log(name); for(const n of [1,2,3,4]){ const by={}, a=[]; let left=0; for(let i=0;i<N;i++){ const s=play(n+2,k,by); a.push(s.sum); left+=s.left; } a.sort((x,y)=>x-y); const m=a.reduce((x,y)=>x+y)/N;
  console.log(`  ${n*100}: ${(m/n/100).toFixed(2)}倍 平均${m.toFixed(0)} 早い1割${a[N*.1|0]} 中央${a[N>>1]} 上1割${a[N*.9|0]} 最大${a[N-1]} | 1回に売れた人 `+[1,2,3,4].map(x=>`${x}個=${((by[x]||0)/N).toFixed(2)}`).join(' ')+` 帰った${(left/N).toFixed(1)}`); } }
module.exports={play,SK};
