const KG=require('../js/logic/kogeru.js'), A=require('assert');
A.equal(KG.stage(.5),-1); A.equal(KG.stage(1.2),0); A.equal(KG.stage(2.3),1); A.equal(KG.stage(99),4);
const N=5e5, B=[]; for(let i=0;i<N;i++) B.push(KG.burnAt());
// k段目（の焼き加減になった瞬間）でとる人
for(let k=0;k<5;k++){ const T=(k+1)*KG.STEP; let o=0; for(const b of B) if(b>T) o+=KG.MULT[k]; const r=o/N; console.log(`${KG.NAME[k]}でとる ${(r*100).toFixed(1)}%`); A.ok(r>.88&&r<.95); }
// けむりを見たらとる人。minS 以上の焼き加減になっていたら、けむりでとる。けむりがなければ goal でとる
function smoker(minS,goal){ let o=0; for(const b of B){ const w=KG.warnAt(b); const sm=KG.fakes().concat(w===null?[]:[w]).sort((a,c)=>a-c);
  const T=(goal+1)*KG.STEP; let tk=T; for(const x of sm){ if(KG.stage(x+.25)>=minS&&x+.25<T){ tk=x+.25; break; } }
  const s=KG.stage(tk); if(tk<b&&s>=0) o+=KG.MULT[s]; } return o/N; }
let best=0; for(let m=0;m<5;m++) for(let g=m;g<5;g++){ const r=smoker(m,g); if(r>best) best=r; if(g===4||g===m) console.log(`けむりで(${KG.NAME[m]}から)とる・なければ${KG.NAME[g]}`,(r*100).toFixed(1)+'%'); }
console.log('けむりを読む一番いいやり方',(best*100).toFixed(1)+'%'); A.ok(best<1.12);
console.log('ok');
