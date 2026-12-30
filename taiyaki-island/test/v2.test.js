// 統合仕様書2.3 第2段階7台の数字（第03〜09章の検収例）
const V=require('../js/logic/v2.js'), assert=require('assert'); const eq=assert.strictEqual;
let seed=1; const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
// 小型の配当表と銀・金
eq(V.sPay(50,94),75); eq(V.sPay(50,95),150); eq(V.sPay(50,98),150); eq(V.sPay(50,99),375); eq(V.sPay(300,99),1525);
eq(V.sPay(200,0,V.S41.PAY),250); eq(V.sPay(50,99,V.S41.PAY),1250);
{ let t=0; for(let d=0;d<100;d++) t+=V.sPay(50,d,V.S41.PAY); eq(t,27000); }
// S11：理想の時刻で止めれば差0、許容誤差
for(const v of V.S11.V){ eq(V.S11.err(v,V.S11.ideal(v)),0); }
eq(V.S11.tol(50),10); eq(V.S11.tol(200),100); assert(V.S11.ok(-30,100)); assert(!V.S11.ok(31,100));
eq(V.S11.err(4,3.5+0.025),10); // 初速4で25ミリ秒遅れると10cm行きすぎ
// S41：回した分だけ寄る。止めている間は動かない。暴れている間は沖へ戻り、回すと糸が傷んで100で切れる
{ const S=V.S41, s0={d:10,d0:10,str:0,bet:100,pay:400,m:1};
  assert(Math.abs(S.step(s0,1,0,'calm').d-(10-S.REEL))<1e-9); eq(S.step(s0,0,1,'calm').d,10); eq(S.step(s0,0,1,'warn').d,10);
  assert(S.step(s0,0,1,'thrash').d>10); assert(S.step(s0,1,0,'thrash').str>0); eq(S.step(s0,1,0,'calm').str,0);
  eq(S.step({...s0,str:99},1,0,'thrash').st,'snap'); eq(S.step({...s0,d:21.9},0,1,'thrash').st,'esc'); eq(S.step({...s0,d:.3},1,0,'calm').st,'ok');
  assert(S.step(s0,1,0,'thrash').str>S.step({...s0,bet:400},1,0,'thrash').str); // 多く入れるほど糸が傷みにくい
  const pl=S.plan(2000); eq(pl[0].k,'calm'); eq(S.at(pl,pl[1].t0+.01).k,'warn'); eq(S.at(pl,pl[2].t0+.01).k,'thrash'); }
assert(V.S41.THRASH.every((v,i,a)=>!i||v>a[i-1])&&V.S41.RUN.every((v,i,a)=>!i||v>a[i-1])&&V.S41.WARN.every((v,i,a)=>!i||v<a[i-1]));
assert(V.S41.castD(0)===V.S41.MIND&&V.S41.castD(9)===V.S41.MAXD);
// 遠い列ほど大きい数字
assert(V.S41.LANES.every((l,i,a)=>!i||(l.d<a[i-1].d&&Math.max(...l.k.map(k=>k[0]))<=Math.max(...a[i-1].k.map(k=>k[0])))));
// L03：全設定で還元96%（リプレイ除く）
for(const id of ['L03','L04','L05','L06']) for(const [k,t] of Object.entries(V.LTABLE[id])){ const m=[0,2,4,8,40,100]; const sum=t.reduce((a,c,i)=>a+c*m[i],0); eq(Math.round(sum/(10000-t[0])*1000)/1000,0.96); }
eq(V.lDraw(V.LTABLE.L03.std,0),'rep'); eq(V.lDraw(V.LTABLE.L03.std,1499),'rep'); eq(V.lDraw(V.LTABLE.L03.std,1500),'x2'); eq(V.lDraw(V.LTABLE.L03.std,2499),'x100'); eq(V.lDraw(V.LTABLE.L03.std,2500),null);
for(let k=0;k<300;k++){ for(const kind of [null,'rep','x2','x40','x100']){ const g=V.lGrid(kind,rnd).keys;
  const lines=V.LINES.filter(l=>g[l[0]]===g[l[1]]&&g[l[1]]===g[l[2]]).length+[[0,1,2],[3,4,5],[6,7,8]].filter(l=>g[l[0]]==='head'&&g[l[1]]==='body'&&g[l[2]]==='tail').length;
  eq(lines,kind?1:0); } }
// C09：30枚を番号で的中 → 1,080枚、純増1,050。0にも賭けられる。色は2倍
eq(V.C09.pay(30,17,17),1080); eq(V.C09.pay(30,0,0),1080); eq(V.C09.pay(10,'r',1),20); eq(V.C09.pay(10,'r',0),0); eq(V.C09.pay(10,'k',2),20);
eq(V.C09.ORDER.length,37); eq(new Set(V.C09.ORDER).size,37);
// J10：区間の端
const k=d=>V.J.J10(d).k; eq(k(0),'jp'); eq(k(9),'jp'); eq(k(10),'futsu'); eq(k(5009),'futsu'); eq(k(5010),'kyuko'); eq(k(5409),'kyuko'); eq(k(5410),'tokkyu'); eq(k(5429),'tokkyu'); eq(k(5430),'none'); eq(k(9999),'none');
{ let r=V.J.play('J10',500,10); eq(r.jpAfter,501); r=V.J.play('J10',501,9); eq(r.m,502); eq(r.jpAfter,500); }
{ let e=0; for(let d=10;d<10000;d++) e+=V.J.J10(d).m; eq(e/10000,8); } // 通常賞の期待払出8枚
console.log('v2 ok');
// J01・J08：通常賞の期待払出は8枚、挑戦の期待値は元の賞と同じ
{ const J=V.J; for(const id of ['J01','J08','J10']){ let s=0; for(let d=10;d<10000;d++) s+=J[id](d).m; assert(Math.abs(s/10000-8)<1e-9,id+' '+s/10000); }
  let win=0; for(let d=0;d<10000;d++) if(J.J01(d).m>0||d<10) win++; eq(win,6510);
  win=0; for(let d=0;d<10000;d++) if(J.J08(d).m>0||d<10) win++; eq(win,2710);
  eq((J.J01ex(true)+J.J01ex(false))/2,40); eq((J.J08ex(true)+3*J.J08ex(false))/4,20);
  const r=J.play('J08',600,5); eq(r.m,601); eq(r.jpAfter,500); eq(J.play('J01',600,7000).jpAfter,601); }
console.log('v2 J ok');
