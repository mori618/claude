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
// S41：張力
eq(V.S41.tension(50,true,1),80); eq(V.S41.tension(50,false,1),30); eq(V.S41.tension(95,true,1),100);
assert(V.S41.inZone(35)&&V.S41.inZone(65)&&!V.S41.inZone(66));
// 中型の率
eq(V.mPay('M01',500,8),420); eq(V.mPay('M01',100,5),300); eq(V.mPay('M01',500,4),240); eq(V.mPay('M01',150,3),180);
// M01：全港めぐりは灯台→朝市→離島の燃料4だけ。追い風で全港期限内の組合せが必ずある
for(let k=0;k<200;k++){ const b=V.M01.boxes(rnd); eq(b.length,6); for(let p=0;p<3;p++) eq(b.filter(x=>x.port===p).length,2);
  const L=b.filter(x=>x.port===0&&x.dl>=1), A=b.filter(x=>x.port===1&&x.dl>=2), Rr=b.filter(x=>x.port===2&&x.dl>=4);
  assert(L.length&&A.length&&Rr.length); const best=[L[0],A[0],Rr[0]];
  assert(V.M01.canSail(best)); eq(V.M01.scoreSail(best,false).pt,8); }
{ const bs=[{port:0,dl:1},{port:1,dl:2},{port:2,dl:4}];
  eq(V.M01.plan(bs).fuel,4); eq(V.M01.scoreSail(bs,true).fuel,5); eq(V.M01.scoreSail(bs,true).pt,7); // 向かい風で離島に1遅れ
  eq(V.M01.scoreSell(bs),5);
  assert(!V.M01.canSail([{port:0,dl:5},{port:2,dl:5},{port:1,dl:5}])); // 1+3+2=6は選べない
  const tight=[{port:1,dl:2},{port:1,dl:2},{port:2,dl:4}]; // 2+0+2=4、向かい風で5
  eq(V.M01.scoreSail(tight,true).lost,false);
  const full=[{port:2,dl:5},{port:1,dl:5},{port:1,dl:5}]; eq(V.M01.plan(full).fuel,5); // 3+2+0
  eq(V.M01.scoreSail([{port:2,dl:5},{port:1,dl:5},{port:0,dl:5}],true).lost,true); }
// P01：中央 6→7→8→8、受け口 1→2→3→2、初回3投は中央に工事なし
{ seed=7; const s=V.P01.fresh(rnd); eq(s.cols[2].length,6); eq(s.cols[2][0],'p');
  const lefts=[]; for(let k=0;k<3;k++){ assert(s.next.kouji!==2); lefts.push(s.next.left); V.P01.throwAt(s,2,rnd); }
  eq(s.cols[2].length,8); lefts.push(s.next.left); assert.deepStrictEqual(lefts,[0,1,2,1]);
  const before=s.cols[2].length; V.P01.throwAt(s,2,rnd); eq(before,8); eq(s.cols[2].length,8);
  // 6投目は真珠
  const s2=V.P01.fresh(rnd); for(let k=0;k<5;k++) V.P01.throwAt(s2,0,rnd); V.P01.throwAt(s2,4,rnd); eq(s2.cols[4][s2.cols[4].length-1],'p');
  // 長く回しても盤面は8段を超えない
  const s3=V.P01.fresh(rnd); for(let k=0;k<3000;k++){ V.P01.throwAt(s3,ri(5),rnd); if(s3.choice) V.P01.choose(s3,['take','left','right'][k%3]); for(const c of s3.cols) assert(c.length<=8); }
  assert(s3.out>0); }
function ri(n){ return Math.floor(rnd()*n); }
// L03：全設定で還元96%（リプレイ除く）
for(const id of ['L03','L04','L05','L06']) for(const [k,t] of Object.entries(V.LTABLE[id])){ const m=[0,2,4,8,40,100]; const sum=t.reduce((a,c,i)=>a+c*m[i],0); eq(Math.round(sum/(10000-t[0])*1000)/1000,0.96); }
eq(V.lDraw(V.LTABLE.L03.std,0),'rep'); eq(V.lDraw(V.LTABLE.L03.std,1499),'rep'); eq(V.lDraw(V.LTABLE.L03.std,1500),'x2'); eq(V.lDraw(V.LTABLE.L03.std,2499),'x100'); eq(V.lDraw(V.LTABLE.L03.std,2500),null);
for(let k=0;k<300;k++){ for(const kind of [null,'rep','x2','x40','x100']){ const g=V.lGrid(kind,rnd).keys;
  const lines=V.LINES.filter(l=>g[l[0]]===g[l[1]]&&g[l[1]]===g[l[2]]).length+[[0,1,2],[3,4,5],[6,7,8]].filter(l=>g[l[0]]==='head'&&g[l[1]]==='body'&&g[l[2]]==='tail').length;
  eq(lines,kind?1:0); } }
// C09：30枚を番号で的中 → 1,080枚、純増1,050。0にも賭けられる。色は2倍
eq(V.C09.pay(30,17,17),1080); eq(V.C09.pay(30,0,0),1080); eq(V.C09.pay(10,'r',1),20); eq(V.C09.pay(10,'r',0),0); eq(V.C09.pay(10,'k',2),20);
eq(V.C09.ORDER.length,37); eq(new Set(V.C09.ORDER).size,37);
// 勝ち分だけで延長：C01で10→19なら 28 か 10
eq(V.extend(10,19,true),28); eq(V.extend(10,19,false),10); eq(V.extend(10,10,true),10); eq(V.extend(500,30000,true),59500);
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
