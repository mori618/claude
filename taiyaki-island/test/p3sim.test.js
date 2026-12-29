/* 真珠の入り江（3Dプッシャー）の点検。node test/p3sim.test.js
   短く遊ばせて、枚数のつじつま・めり込み・盤の保存と復元・放置で落ち続けないこと、貝の開閉と当たり判定、レールの向きと落ちる場所が合い、端から端まで狙えること、レールから貝を直接狙えないことを見る。
   戻りの割合を測る: N=300 AIM=rand|wait|数字 SEED=1 node test/p3sim.test.js（wait は次に開く貝の列へ先回り、数字は同じ場所への連打）
   はじめの盤を作る: START=1 node test/p3sim.test.js（出た文字を js/v2/p01.js の start に入れる） */
const S=require('../js/logic/p3sim.js'), G=require('../js/logic/p3game.js'), E=process.env, fs=require('fs');
const assert=(c,m)=>{ if(!c) throw new Error(m); };
let seed=+(E.SEED||5); const rnd=()=>{ seed=(seed+0x6D2B79F5)|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
(async()=>{
  const R=(await import('../js/vendor/rapier3d.es.js')).default; await R.init();
  const s=S.create(R,{rnd}), P=s.P, any=()=>(rnd()*2-1)*4.6;
  if(E.START){ for(let i=0;i<310;i++){ i<80?s.add(any(),P.YU+.4+(i%30)*.03,P.BACK+1+rnd()*2.4):s.add(any(),.4+(i%30)*.03,-5.6+rnd()*5); if(i%10===9) for(let k=0;k<8;k++) s.step(); }
    const g=G.create(s,{},()=>{},rnd), M=+(E.PLAY||420)*15, log=[]; for(let i=0;i<M||s.pay;i++){ if(i%15===0&&i<M) g.insert(any()); g.step(1/60); if(i%1500===0) log.push(s.count()); } for(let i=0;i<60;i++) s.step();
    if(E.LOG) console.error(log.join(' ')); console.log(s.count(),s.pack()); return; }      // 枚数が落ち着くまで遊ばせる
  const start=(fs.readFileSync(__dirname+'/../js/v2/p01.js','utf8').match(/start:'([^']+)'/)||[])[1];
  const load=()=>{ assert(s.unpack(start),'はじめの盤が読めない'); s.pay=0; }; load(); const n0=s.count(); assert(n0>250&&n0<P.MAX,'はじめの枚数 '+n0);
  { const a=s.pack(), p=s.coins.map(c=>c.b.translation()), f=s.off(), o=P.SX.map((_,k)=>s.open(k)); assert(s.unpack(a),'復元'); s.coins.forEach((c,i)=>{ const q=c.b.translation(); assert(Math.hypot(q.x-p[i].x,q.y-p[i].y,q.z-p[i].z)<.002,'場所がずれた'); });
    assert(Math.abs(s.off()-f)<.05,'台の位置'); assert(P.SX.every((_,k)=>Math.abs(s.open(k)-o[k])<.05),'貝の開きぐあい'); assert(!s.unpack('AAAA')&&!s.unpack('x'),'こわれた文字を読んでしまう'); }
  if(!E.N){ // 貝: 坂の上から1枚ずつすべらせる。閉じていれば入らず、開いていれば入る
    while(s.count()) s.unpack(btoa('\0\0\0\0')); let shut=0,open=0,inn=0;
    for(let i=0;i<48;i++){ const k=i%3, c=(()=>{ const [x,d]=[P.SX[k]+(rnd()-.5)*.7,.15], q=s.sl(x,d,.12); return s.add(q.x,q.y,q.z+s.off(),{x:Math.sin(P.ANG/2),y:0,z:0,w:Math.cos(P.ANG/2)}); })(); let on=0,off=0,eat=0;
      for(let f=0;f<100;f++){ const o=s.open(k); if(f<45){ on+=o===1; off+=o===0; } if(s.step().eaten.includes(c)) eat=1; } for(let f=0;f<17;f++) s.step();
      if(on===45){ open++; inn+=eat; } if(off===45){ shut++; assert(!eat,'閉じた貝に入った'); } }
    assert(shut>10&&open>5&&inn>=open*.9,`開いた貝に入らない ${inn}/${open} 閉${shut}`); console.log(`貝 閉じているとき ${shut}枚とも入らず、開いているとき ${open}枚中${inn}枚入った`);
    // 投入レール: 左端から右端まで細かく狙いを変え、台の位置もずらして落とす。どの向きでも上の段の奥に乗り、狙った x の近くで止まる
    { const N1=33, A=[]; let edge=-99; for(let i=0;i<N1;i++){ if(i%8===0) load(); const x=(i*14%N1)/(N1-1)*2*s.lim()-s.lim(), m=s.drop(x); s.rail.x=s.rail.to; for(let f=0;f<80;f++) s.step(); assert(m.c&&!s.rail.roll.length,'レールから出ない'); const p=m.c.b.translation();
        assert(!m.c.out&&p.y>P.YU,'上の段に乗らない '+x.toFixed(2)); edge=Math.max(edge,p.z-s.off()-P.ZU); A.push([x,p.x]); if(i%8===7) for(let f=0;f<37;f++) s.step(); }
      A.sort((a,b)=>a[0]-b[0]); const far=Math.max(...A.map(([x,q])=>Math.abs(q-x))), gap=Math.max(...A.slice(1).map((a,i)=>a[1]-A[i][1])); if(E.LOG) console.log(A.map(a=>a.map(v=>v.toFixed(1)).join('→')).join(' '));
      assert(far<P.R*2.2,'狙いからずれた '+far); assert(gap<P.R*3.2,'狙えないすきまがある '+gap); assert(A[0][1]<-4&&A[N1-1][1]>4,'端まで届かない'); console.log(`左端から右端まで${N1}枚とも上の段に乗った。狙いからのずれは最大 ${far.toFixed(2)}、となりとのすきまは最大 ${gap.toFixed(2)}（メダルの直径 ${(P.R*2).toFixed(2)}）、いちばん手前でふちまで ${(-edge).toFixed(2)}`); }
    // 直接は狙えない: 開いている貝の列に落としても、そのメダルはすぐには入らない
    load(); const T=[]; let min=1e9; for(let f=0;f<60*25;f++){ if(f%15===0){ const k=P.SX.findIndex((_,k)=>s.open(k)>.5); T.push([s.drop(P.SX[Math.max(0,k)]),f]); } for(const c of s.step().eaten) for(const [m,g] of T) if(m.c===c) min=Math.min(min,(f-g)/60); }
    assert(min>4,'落としたメダルがすぐ貝に入った '+min); console.log('落としたメダルが貝に入るまで、最短 '+(min>1e8?'25秒以内なし':min.toFixed(1)+'秒')); load(); }
  const N=+(E.N||120), aim=E.AIM||'rand', g=G.create(s,{},()=>{},rnd); let inn=0,paid=0,lost=0,eat=0,out=0,won=0,f=0,ms=0,max=0;
  for(;inn<N||g.s.q.length||g.s.cur||s.pay;f++){
    if(inn<N&&f%15===0&&s.count()<P.MAX){ let x=+aim; if(aim==='rand') x=any(); if(aim==='wait') x=P.SX[Math.floor((s.t+2)/(P.T*P.HOLD))%3]+(rnd()-.5)*.5; g.insert(x); inn++; }
    const a=performance.now(), e=g.step(1/60); ms+=performance.now()-a; paid+=e.paid.length; lost+=e.lost.length; eat+=e.eaten.length; out+=e.pay;
    if(f%30===0){ const c=s.count(); max=Math.max(max,c); assert(c===n0+inn+out-paid-lost-eat,`枚数が合わない ${c} ${n0+inn+out-paid-lost-eat}`);
      for(const c of s.coins){ if(c.out) continue; const p=c.b.translation(); assert(Number.isFinite(p.x)&&Math.abs(p.x)<P.W+1.6&&p.z>P.BACK-.4&&p.z<4.5,'外へ出た '+JSON.stringify(p)); assert(p.y>-.8,'床にめり込んだ '+JSON.stringify(p)); } }
    if(f===900&&!E.N){ const st=JSON.parse(JSON.stringify(g.state())); assert(st.b.length>1000&&Array.isArray(st.q)&&st.pay===s.pay,'保存する形'); }
  }
  let idle=0; if(!E.N){ const n1=s.count(); for(let i=0;i<120*60;i++){ const n=g.step(1/60).paid.length; if(i>5400) idle+=n; } assert(idle<=25&&n1-s.count()<=110,`放置で落ち続ける ${idle} ${n1}→${s.count()}`); }   // 何もしないと少しずつ落ちるが、300枚前後で止まる
  const lam=lost/(lost+paid), e=eat/N, k=G.TABLE.reduce((a,t)=>a+t.w*t.n/1e4,0)+.04;
  console.log(`p3sim ok ${aim} 投入${N} 貝${eat} 出た${out} もらえた${paid} 横${lost} 盤${n0}→${s.count()}（最大${max}） 長い目の戻りの見こみ ${((1-lam)*(1-e+e*k)*100).toFixed(0)}% 放置${idle} ${(ms/f).toFixed(1)}ms/コマ`); s.free();
})().catch(e=>{ console.error(e.stack); process.exit(1); });
