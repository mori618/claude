/* 3Dプッシャーの物理の点検。
   ふだん: 短く遊ばせて、枚数のつじつま・めり込み・飛び散り・盤の保存と復元を見る。
   戻りの割合を測る: N=1500 AIM=rand|mid|数字 GAP=1 SEED=1 node test/p3sim.test.js（N は投入の枚数）
   はじめの盤を作る: START=1 node test/p3sim.test.js（出た文字を js/v2/p01.js の start に入れる） */
const S=require('../js/logic/p3sim.js'), E=process.env;
const assert=(c,m)=>{ if(!c) throw new Error(m); };
let seed=+(E.SEED||5); const rnd=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; };
const nums=s=>s.coins.filter(c=>!c.out).length;
(async()=>{
  const R=(await import('../js/vendor/rapier3d.es.js')).default; await R.init();
  const s=S.create(R), start=require('fs').readFileSync(__dirname+'/../js/v2/p01.js','utf8').match(/start:'([^']+)'/);
  if(E.START){
    for(let l=0;l<3;l++) for(let z=-2.3;z<-.4;z+=1.02) for(let x=-3.7;x<3.9;x+=1.03) s.add(x+rnd()*.06,.12+l*.3,z+rnd()*.06,s.yaw(rnd()*6));
    for(let i=0;i<9000;i++){ if(i%60===0) s.drop((rnd()*2-1)*3.6,rnd); s.step(); }
    while(s.t%s.P.T>.05||s.coins.some(c=>c.out)) s.step();
    return console.log(s.pack());
  }
  assert(s.unpack(start[1]),'はじめの盤が読めない'); const n0=nums(s); assert(n0>50&&n0<130,'はじめの枚数 '+n0);
  // 保存して戻しても、枚数・場所・台の位置が同じ
  { const a=s.pack(), p=s.coins.map(c=>c.b.translation()), f=s.front(); assert(s.unpack(a),'復元'); s.coins.forEach((c,i)=>{ const q=c.b.translation(); assert(Math.hypot(q.x-p[i].x,q.y-p[i].y,q.z-p[i].z)<.002,'場所がずれた'); }); assert(Math.abs(s.front()-f)<.002,'台の位置'); assert(!s.unpack('AAAA')&&!s.unpack('x'),'こわれた文字を読んでしまう'); s.unpack(a); }
  const N=+(E.N||120), aim=E.AIM||'rand', gap=Math.round(60*(E.GAP||.5)); let paid=0,lost=0,dry=0,mdry=0,max=0,sum=0,k=0,cyc=0,ph=0,big={};
  for(let i=0,inn=0;inn<N;i++){
    if(i%gap===0){ inn++; dry++; s.drop(aim==='rand'?(rnd()*2-1)*3.6:aim==='mid'?(rnd()*2-1)*1.3:+aim,rnd); }
    const e=s.step(); paid+=e.paid.length; lost+=e.lost.length; cyc+=e.paid.length; if(e.paid.length){ mdry=Math.max(mdry,dry); dry=0; }
    if(s.t%s.P.T<ph){ big[cyc]=(big[cyc]||0)+1; cyc=0; } ph=s.t%s.P.T;
    if(i%30===0){ const n=nums(s); k++; sum+=n; max=Math.max(max,n); assert(n===n0+inn-paid-lost,'枚数が合わない'); assert(n<200,'増えすぎ '+n);
      for(const c of s.coins){ if(c.out) continue; const p=c.b.translation(), v=c.b.linvel(); assert(Number.isFinite(p.x)&&Math.abs(p.x)<6&&p.z>s.P.WALL-.1&&p.z<4,'外へ出た '+JSON.stringify(p)); assert(p.y>-.6,'床にめり込んだ'); assert(Math.hypot(v.x,v.z)<9,'飛び散った'); } }
  }
  assert(paid>0,'1枚も落ちない');
  console.log(`p3sim ok  投入${N} もらえた${paid} 落とした${lost}  もらえた割合${(paid/N*100).toFixed(1)}%  長い目で見た割合${(100-lost/N*100).toFixed(1)}%  盤の枚数 平均${Math.round(sum/k)} 最大${max}  いちばん長く落ちない${mdry}枚  1往復で落ちた枚数${JSON.stringify(big)}`);
})().catch(e=>{ console.error(e.message); process.exit(1); });
