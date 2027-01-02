// L07 ストップスロット。止まり方のきまり、精算、適当に押す人・狙う人の戻り
const M=require('../js/logic/l07.js'), P=require('./l07people.js'), assert=require('assert');
const {N,STRIPS,mod}=M;
// リールの並び：となりに同じ絵がない（縦に3つならばない）。グラサン・あまあま・ジャンボは1本に1つ
STRIPS.forEach(s=>{ assert.strictEqual(s.length,N); s.forEach((k,i)=>assert(k!==s[(i+1)%N])); assert.deepStrictEqual([...'TSKCMHGJB'].map(k=>s.filter(x=>x===k).length),[5,4,3,2,2,1,1,1,2]); });
// 倍率は無印と同じ
assert.deepStrictEqual(M.PAY,{J:100,G:50,H:40,M:15,C:8,K:4,S:2,T:1,B:0});
// どの順番でどこを押しても：決まった絵のほかはそろわない、そろう線は1本だけ、ふつう・にっこりは必ずそろう、すべりは4コマまで、ジャンボは横一列だけ
const ORD=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
for(const f of [null,'X',...'TSKCMHGJB']) for(const o of ORD) for(let a=0;a<N;a++) for(let b=0;b<N;b++){ const T=[null,null,null]; T[o[0]]=M.stop(T,o[0],a,f); T[o[1]]=M.stop(T,o[1],b,f); assert(mod(a-T[o[0]])<=M.SLIP&&mod(b-T[o[1]])<=M.SLIP);
  for(let c=0;c<N;c++){ const U=T.slice(); U[o[2]]=M.stop(U,o[2],c,f); assert(mod(c-U[o[2]])<=M.SLIP); const w=M.lines(U); assert(w.length<=1); if(w.length&&w[0].k!==f) assert(f==='G'&&M.LINES[w[0].i].filter((r,c)=>M.at(c,U[c],r)==='G').length===2); if('TS'.includes(f||'-')) assert(w.length===1); if(w.length&&w[0].k==='J') assert(w[0].i<3); } }
// 精算：連チャン、フィーバー、こげ、継続
{ const find=k=>{ for(let a=0;a<N;a++) for(let b=0;b<N;b++) for(let c=0;c<N;c++){ const w=M.lines([a,b,c]); if(w.length===1&&w[0].k===k) return [a,b,c]; } }, T=Object.fromEntries([...'TSKCMHGJB'].map(k=>[k,find(k)])), none=(()=>{ for(let a=0;a<N;a++) if(!M.lines([a,0,0]).length) return [a,0,0]; })();
  let s=M.newState(), r=M.settle(s,T.T,100,[1,1]); assert(r.pay===0&&s.r&&s.c===1&&s.b===100); M.lever(s); assert(!s.r); // ふつう=リプレイ
  r=M.settle(s,T.S,100,[1,1]); assert(r.pay===200&&s.c===2); r=M.settle(s,T.K,100,[.31,1]); assert(r.pay===400&&s.c===3&&!s.on); r=M.settle(s,T.S,100,[.29,1]); assert(s.on&&s.f===10&&s.c===0&&s.b===100);
  M.lever(s); r=M.settle(s,T.M,100,[1,1]); assert(r.pay===3000&&s.f===9); M.lever(s); r=M.settle(s,T.T,100,[1,1]); assert(r.pay===200&&!s.r); M.lever(s); M.settle(s,T.B,100,[1,1]); assert(s.f===9); for(let i=0;i<8;i++){ M.lever(s); M.settle(s,none,100,[1,1]); }
  M.lever(s); r=M.settle(s,none,100,[1,.41]); assert(!s.on&&r.ev.some(e=>e.e==='end'&&e.t===3200)); // 当たり2回で継続40%
  s=M.newState(); r=M.settle(s,T.J,100,[1,1]); assert(r.pay===10000&&s.f===20); M.lever(s); r=M.settle(s,T.G,100,[1,1]); assert(r.pay===10000&&s.f===29); }
// こげこげゲージ：外れるたびにたまり、BETごとに別、フィーバー中はたまらない、満タンで0に戻ってごほうび。当たりではたまらない
{ const none=(()=>{ for(let a=0;a<N;a++) if(!M.lines([a,0,0]).length) return [a,0,0]; })(), win=(()=>{ for(let a=0;a<N;a++) for(let b=0;b<N;b++) for(let c=0;c<N;c++){ const w=M.lines([a,b,c]); if(w.length===1&&w[0].k==='S') return [a,b,c]; } })();
  assert.deepStrictEqual([0,.0799,.08,.5,.999].map(M.gstep),[5,8,1,2,3]); assert.deepStrictEqual([0,.399,.4,.699,.7,.899,.9,.999].map(u=>M.gift(u).k),['free','free','anko','anko','boost','boost','fever','fever']); assert(M.gift(.4).v===5&&M.gift(.6999).v===15);
  const s=M.newState(), E=r=>r.ev.map(e=>e.e).join(); let r=M.settle(s,none,100,[1,1,.5,0]); assert(M.gauge(s,100)===2&&M.gauge(s,200)===0&&E(r)==='gauge'); M.settle(s,win,100,[1,1,.5,0]); assert(M.gauge(s,100)===2);
  const full=u=>{ const t=M.newState(); t.g={100:M.GMAX-1,200:7}; const r=M.settle(t,none,100,[1,1,.5,u]); assert(M.gauge(t,100)===0&&M.gauge(t,200)===7); return [t,r]; }; let t;
  [t,r]=full(.1); assert(t.n===5&&t.b===100&&M.free(t)&&r.pay===0); t.r=true; M.lever(t); assert(!t.r&&t.n===5); for(let i=0;i<5;i++) M.lever(t); assert(!M.free(t));
  [t,r]=full(.4); assert(r.pay===500&&!M.free(t)); [t,r]=full(.75); assert(t.a===5&&!M.free(t)); M.lever(t); assert(t.a===4); [t,r]=full(.95); assert(t.on&&t.f===M.SPINS.chance&&E(r)==='gauge,yaki,fever');
  M.settle(t,none,100,[1,1,.5,0]); assert(M.gauge(t,100)===0); M.settle({c:0,on:false,f:0,h:0,t:0,r:false,b:0},none,100,[1,1]); }
// 長く回したときの戻り（中の設定）
for(const [name,sd,lo,hi] of [['適当に押す',null,61,70],['おおまかに狙う（ずれ約120ミリ秒）',2,82,91],['狙う（ずれ約75ミリ秒）',1.3,93,101],['かなり上手（ずれ約40ミリ秒）',.7,99,109]]){
  const p=P(3), st=M.newState(); let i=0,o=0,hit=0,fv=0,len=0,n=6e5; const by={}; for(let g=0;g<n;g++){ const on=st.on, r=p.spin(st,1,sd); if(on) len++; i+=r.in; o+=r.out; if(r.r.w){ hit++; if(!on) by[r.r.w.k]=(by[r.r.w.k]||0)+1; } if(r.r.ev.some(e=>e.e==='fever')) fv++; } const rate=o/i*100;
  console.log(name,'戻り',rate.toFixed(1)+'%','当たり 1/'+(n/hit).toFixed(1),'フィーバー 1/'+(n/fv).toFixed(0)+'・平均'+(len/fv).toFixed(1)+'回',Object.entries(by).map(([k,v])=>M.NAME[k]+' 1/'+(n/v).toFixed(0)).join(' ')); assert(rate>lo&&rate<hi,name+rate); }
console.log('l07 ok');
