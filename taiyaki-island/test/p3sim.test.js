/* 真珠の入り江（3Dプッシャー）の点検。
   ふだん: 短く遊ばせて、枚数のつじつま・めり込み・飛び散り・盤の保存と復元・大きいメダルと塔・放置で落ち続けないことを見る。
   戻りの割合を測る: N=600 AIM=rand|sweep|big|数字 GAP=.24 SEED=1 node test/p3sim.test.js（数字は同じ場所への連打、big は大きいメダルを追う。N は投入の枚数）
   はじめの盤を作る: START=1 node test/p3sim.test.js（出た文字を js/v2/p01.js の start に入れる） */
const S=require('../js/logic/p3sim.js'), G=require('../js/logic/p3game.js'), E=process.env, fs=require('fs');
const assert=(c,m)=>{ if(!c) throw new Error(m); };
let seed=+(E.SEED||5); const rnd=()=>{ seed=(seed+0x6D2B79F5)|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
(async()=>{
  const R=(await import('../js/vendor/rapier3d.es.js')).default; await R.init();
  const s=S.create(R,{rnd}), P=s.P, gap=Math.round(60*(E.GAP||.24)), any=()=>(rnd()*2-1)*2.9;
  if(E.START){ for(let l=0;l<2;l++) for(let z=-2.2;z<-.2;z+=.88) for(let x=-P.W+.5;x<P.W-.4;x+=.88) s.add(x+rnd()*.05,.1+l*.25,z+rnd()*.05,s.yaw(rnd()*6)); for(let i=0;i<300;i++) s.step(); for(let i=0;i<(150+(+E.SEED||0)*3)*gap;i++){ if(i%gap===0) s.drop(any()); s.step(); } for(let i=0;i<900;i++) s.step(); console.error(s.count()+'枚'); return console.log(s.pack()); }
  const start=(fs.readFileSync(__dirname+'/../js/v2/p01.js','utf8').match(/start:'([^']+)'/)||[])[1];
  assert(s.unpack(start),'はじめの盤が読めない'); let n0=s.count(); assert(n0>40&&n0<P.MAX,'はじめの枚数 '+n0);
  { const a=s.pack(), p=s.coins.map(c=>c.b.translation()), f=s.front(); assert(s.unpack(a),'復元'); s.coins.forEach((c,i)=>{ const q=c.b.translation(); assert(Math.hypot(q.x-p[i].x,q.y-p[i].y,q.z-p[i].z)<.002,'場所がずれた'); });
    assert(Math.abs(s.front()-f)<.05,'台の位置'); assert(!s.unpack('AAAA')&&!s.unpack('x'),'こわれた文字を読んでしまう'); s.unpack(a); }
  const N=+(E.N||200), aim=E.AIM||'big', runs=[], big=[]; let made=0, tw=0;
  const g=G.create(s,{},(k,v)=>{ if(k==='big') big.push(v.kind); if(k==='spawn') made++; if(k==='tower') tw+=v.n; },rnd); n0+=3; assert(s.bigs().length===3,'はじめの大きいメダル');
  const chase=()=>{ const b=s.coins.filter(c=>c.kind&&!c.out&&c.p).sort((a,b)=>b.p.z-a.p.z)[0]; return b?Math.max(-2,Math.min(2,b.p.x)):any(); };
  let inn=0,paid=0,lost=0,run=0,rt=0,f=0,sum=0,k=0,max=0,ms=0,dry=0,md=0;
  for(;inn<N||f%gap||rt>0;f++){
    if(inn<N&&f%gap===0&&s.count()<P.MAX){ g.insert(aim==='rand'?any():aim==='big'?chase():aim==='sweep'?2.8*Math.sin(inn/14*Math.PI):+aim); inn++; dry++; }
    const a=performance.now(), e=g.step(); ms+=performance.now()-a; const n=e.paid.filter(c=>!c.kind).length; paid+=n; lost+=e.lost.length; n0-=e.paid.length-n;
    if(n){ md=Math.max(md,dry); dry=0; run+=n; rt=36; } else if(rt&&--rt===0){ runs.push(run); run=0; }
    if(f%30===0){ const c=s.count(), w=n0+made+tw+inn-paid-lost; k++; sum+=c; max=Math.max(max,c); assert(c===w,`枚数が合わない ${c} ${w}`); assert(s.bigs().length<=G.NB,'大きいメダルが多すぎる');
      for(const c of s.coins){ if(c.out||c.up) continue; const p=c.b.translation(); assert(Number.isFinite(p.x)&&Math.abs(p.x)<P.W+1.6&&p.z>P.WALL-.2&&p.z<4.5,'外へ出た '+JSON.stringify(p)); assert(p.y>-.8,'床にめり込んだ'); } }
  }
  const n1=s.count(), owe=g.s.tower.reduce((a,t)=>a+t[0],0)+s.rising.reduce((a,r)=>a+r.cs.length,0); assert(tw+owe-s.rising.reduce((a,r)=>a+r.cs.length,0)===big.reduce((a,b)=>a+b,0),'塔の枚数が合わない');
  s.tower(20,1); for(let i=0;i<20;i++) s.step(); { const st=g.state(); assert(st.tower.some(t=>t[0]===20),'せり上がり中の塔が保存されない'); } for(let i=0;i<120;i++) s.step();
 let idle=0; for(let i=0;i<120*60;i++) if(i>3600) idle+=g.step().paid.length; else g.step(); assert(idle<=3,'放置で落ち続ける '+idle);
  const b=q=>runs.filter(r=>r>=q).length;
  console.log(`p3sim ok 投入${N} もらえた${paid} 横${lost} 大きいメダル${big.length}枚 塔${tw} 盤→${n1}（平均${Math.round(sum/k)} 最大${max}） 戻り${(paid/N*100).toFixed(1)}% 長い目${((1+tw/N)*paid/(paid+lost)*100).toFixed(1)}% まとまり${runs.length}回 10枚以上${b(10)} 15枚以上${b(15)} 最大${Math.max(...runs)} 落ちない最長${md}枚 物理 平均${(ms/f).toFixed(2)}ms`);
})().catch(e=>{ console.error(e.stack); process.exit(1); });
