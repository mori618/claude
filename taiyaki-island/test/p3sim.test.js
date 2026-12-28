/* 真珠の入り江（3Dプッシャー）の点検。
   ふだん: 短く遊ばせて、枚数のつじつま・めり込み・飛び散り・盤の保存と復元を見る。
   戻りの割合を測る: N=1500 AIM=clam|rand|mid|数字 GAP=.5 SEED=1 node test/p3sim.test.js（N は投入の枚数）
   はじめの盤を作る: START=1 node test/p3sim.test.js（出た文字を js/v2/p01.js の start に入れる） */
const S=require('../js/logic/p3sim.js'), G=require('../js/logic/p3game.js'), E=process.env, fs=require('fs');
const assert=(c,m)=>{ if(!c) throw new Error(m); };
let seed=+(E.SEED||5); const rnd=()=>{ seed=(seed+0x6D2B79F5)|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
(async()=>{
  const R=(await import('../js/vendor/rapier3d.es.js')).default; await R.init();
  const s=S.create(R,{rnd,...JSON.parse(E.O||'{}')}), P=s.P;
  if(E.START){
    for(let l=0;l<3;l++) for(let z=-2.4;z<-.4;z+=.9) for(let x=-3.3;x<3.4;x+=.9) s.add(x+rnd()*.05,.1+l*.25,z+rnd()*.05,s.yaw(rnd()*6));
    for(let i=0;i<+(E.T||120)*60;i++){ if(i%16===0) s.drop((rnd()*2-1)*3.1); if(i%1500===900) s.pearl(); s.shut=true; s.step(); }
    for(let i=0;i<+(E.REST||12)*60;i++) s.step();       // 入れなくても落ちる分を先に落としておく
    if(!s.pearls()) { s.pearl(); for(let i=0;i<120;i++) s.step(); }
    while(s.t%P.T>.05||s.coins.some(c=>c.out)) s.step();
    console.error(s.coins.filter(c=>!c.kind).length+'枚 真珠'+s.coins.filter(c=>c.kind).length); return console.log(s.pack());
  }
  // 表
  { const t=G.TABLE.reduce((a,r)=>a+r.w,0); assert(t<10000,'表'); for(let i=0;i<3000;i++){ const k=G.pick({miss:0,first:0},rnd), r=G.reels(k,rnd); assert(k?r.every(x=>x===k):!(r[0]===r[1]&&r[1]===r[2]),'絵と当たりが合わない'); } }
  const start=E.BOARD?fs.readFileSync(E.BOARD,'utf8').trim():(fs.readFileSync(__dirname+'/../js/v2/p01.js','utf8').match(/start:'([^']+)'/)||[])[1];
  assert(s.unpack(start),'はじめの盤が読めない'); const n0=s.count(); assert(n0>40&&n0<260,'はじめの枚数 '+n0);
  { const a=s.pack(), p=s.coins.map(c=>c.b.translation()), f=s.front(), c0=s.clam(); assert(s.unpack(a),'復元'); s.coins.forEach((c,i)=>{ const q=c.b.translation(); assert(Math.hypot(q.x-p[i].x,q.y-p[i].y,q.z-p[i].z)<.002,'場所がずれた'); });
    assert(Math.abs(s.front()-f)<.05&&Math.abs(s.clam()-c0)<.15,'台か貝の位置'); assert(!s.unpack('AAAA')&&!s.unpack('x'),'こわれた文字を読んでしまう'); s.unpack(a); }
  // ルーレット: 押した瞬間に針が指していたマスに止まる
  for(let i=0;i<200;i++){ const g=G.create({P,step:()=>({paid:[],lost:[],eaten:[],tip:[]}),count:()=>0,pearls:()=>1,rising:[],tower:()=>0},{first:0,pearls:G.NEED},()=>{},rnd); let c; for(let k=0;k<200&&!g.s.ch;k++) g.step(1/60); c=g.s.ch; assert(c&&!g.stopWheel(),'出はじめは止められない');
    const w=30+Math.floor(rnd()*400); for(let k=0;k<w&&c.st==null;k++) g.step(1/60); const p=G.wheelAt(G.wheelPos(c,g.s.cht)); if(c.st==null) assert(g.stopWheel(),'止められない'); else assert(c.st>=4,'早く止まりすぎ');
    if(w<230) assert(c.i===p,'押したマスとちがう'); assert(G.wheelAt(G.wheelPos(c,c.st+9))===c.i,'止まったマスがちがう'); assert(c.win===(c.jp?c.top:G.WHEEL[c.i]),'枚数'); }
  const N=+(E.N||150), aim=E.AIM||'clam', gap=Math.round(60*(E.GAP||.35)); let born=0;
  const cnt={}, g=G.create(s,{first:0},(k,v)=>{ cnt[k]=(cnt[k]||0)+1; if(k==='pearlDrop') born++; if(k==='tower') born+=v.n; if(k==='stop'&&v.k) cnt['当'+v.k]=(cnt['当'+v.k]||0)+1; if(k==='wheelEnd') cnt.ルーレット枚数=(cnt.ルーレット枚数||0)+v.win; },rnd);
  let g2=0,paid=0,lost=0,eat=0,sum=0,k=0,max=0,ms=0,mx=0,vmax=0,inn=0,dry=0,md=0,run=0,runT=0,big={},f=0,win=[],wp=0,wi=0;
  const track=()=>{ const lead=.18; return P.CLAMA*Math.sin((s.t+lead)*2*Math.PI/P.CLAMT)+(rnd()-.5)*(+E.ERR||.9); };
  for(;inn<N||(f<1e6&&!g.idle());f++){
    if(inn<N&&f%gap===0&&s.count()<P.MAX){ inn++; dry++; g.insert(aim==='clam'?track():aim==='rand'?(rnd()*2-1)*3.1:aim==='mid'?(rnd()*2-1)*1.3:+aim); if(inn%100===0){ win.push(+((paid-wp)/100).toFixed(2)); wp=paid; } }
    const a=performance.now(), e=g.step(1/60), d=performance.now()-a; ms+=d; mx=Math.max(mx,d);
    const pc=e.paid.filter(c=>!c.kind).length; paid+=pc; lost+=e.lost.filter(c=>!c.kind).length; eat+=e.eaten.length; g2+=e.eaten.filter(x=>x.mid).length; var gone=(gone||0)+e.paid.length+e.lost.length;
    if(pc){ md=Math.max(md,dry); dry=0; run+=pc; runT=50; } else if(runT&&--runT===0){ const b=run>=60?'60+':run>=30?'30+':run>=15?'15+':run>=6?'6+':'1+'; big[b]=(big[b]||0)+1; run=0; }
    if(f%30===0){ const n=s.count(); k++; sum+=n; max=Math.max(max,n); assert(n===n0+inn+born-eat-gone,`枚数が合わない ${n} ${n0+inn+born-eat-gone}`); assert(n<=P.MAX+60,'増えすぎ '+n);
      for(const c of s.coins){ if(c.out||c.up) continue; const p=c.b.translation(), v=c.b.linvel(); assert(Number.isFinite(p.x)&&Math.abs(p.x)<6.5&&p.z>P.WALL-.2&&p.z<4.5,'外へ出た '+JSON.stringify(p)); assert(p.y>-.8,'床にめり込んだ'); vmax=Math.max(vmax,Math.hypot(v.x,v.z)); } }
  }
  assert(paid>0,'1枚も落ちない');
  // ふれ幅の大きい当たりは期待値に置きかえて、貝に入る率と横に落ちる率から長い目の割合を出す
  const wh=G.WHEEL.reduce((a,v)=>a+(v==='JP'?G.JP0+25:v),0)/G.WHEEL.length, ev=(()=>{ const m={miss:0,first:0}; let a=0; for(let i=0;i<4e5;i++) { const k=G.pick(m,rnd); a+=G.TABLE.find(x=>x.k===k)?.tower||0; } return a/4e5; })(), er=eat/N, md2=g2/Math.max(1,eat), sd=lost/(paid+lost), pr=(cnt.pearl||0)/N;
  console.log(`1回転の期待値${ev.toFixed(2)}枚 貝${(er*100).toFixed(0)}%（うち真ん中${(md2*100).toFixed(0)}%） 横${(sd*100).toFixed(1)}% 真珠${pr?Math.round(1/pr):'-'}枚に1つ（ルーレット平均${wh}枚） → 長い目の割合 ${((1-er+er*ev*(1+md2)+pr*wh/G.NEED)*(1-sd)*100).toFixed(1)}%`);
  const left=s.coins.filter(c=>!c.out&&!c.kind).length;
  console.log(`p3sim ok 投入${N} 貝${eat} もらえた${paid} 横${lost} 盤の増減${left-n0}  割合${(paid/N*100).toFixed(1)}% 盤込み${((paid+(left-n0)*.93)/N*100).toFixed(1)}%  盤 平均${Math.round(sum/k)} 最大${max}  落ちない最長${md}枚  ${(f/60/60).toFixed(1)}分  物理 平均${(ms/f).toFixed(2)}ms 最大${mx.toFixed(0)}ms 速さ${vmax.toFixed(0)}\n 続けて落ちた枚数${JSON.stringify(big)} 出来事${JSON.stringify(cnt)} 100枚ごと${win.slice(0,16)}`);
})().catch(e=>{ console.error(e.stack); process.exit(1); });
