// S11 ぴたり駅長: ブレーキの効き方・止まった所の答え・枠の長さ・100でも1000に届くこと
const S=require('../js/logic/s11.js'), V=require('../js/v2/s11view.js'), {play,SK}=require('./s11people.js'), assert=require('assert'); const eq=assert.strictEqual;
let sd=7; const rnd=()=>((sd=(sd*16807)%2147483647)/2147483647);
eq(V.FRONT,S.FRONT); // 絵のホームの入口と、きまりの入口が同じ
// 奥の枠ほどせまく、入れたあんこが多いほど長い
S.HALF.forEach((r,i)=>{ assert(r[0]>r[1]&&r[1]>r[2]); if(i) r.forEach((v,k)=>assert(v>S.HALF[i-1][k])); }); eq(S.lv(100),0); eq(S.lv(400),3);
for(let i=0;i<300;i++){ const s=S.make(rnd); assert(s.top>=S.V[0]&&s.top<=S.V[1]); assert(s.at[0]<s.at[1]&&s.at[1]<s.at[2]&&s.at[2]<s.end);
  // 何もしなければ通りこす。ホームの手前で止めても終わらず、離せばまた走り出す（始めにすぐ押しても、あんこをなくさない）
  const a={...s}; while(!a.over) S.step(a,1/60,false); eq(a.over,'past'); eq(S.judge(a,400).pay,0);
  const b={...s}; for(let t=0;t<300;t++) S.step(b,1/60,true); eq(b.over,null); eq(b.v,0); assert(b.x<b.at[0]-S.FRONT); let n=0; while(!b.over&&n++<1200) S.step(b,1/60,false); eq(b.over,'past');
  // ホームに入ってからは、止まれば終わり
  const c={...s,x:s.at[0]-S.FRONT+.1,v:8,run:true}; n=0; while(!c.over&&n++<600) S.step(c,1/60,true); eq(c.over,'stop'); }
// コマの細かさで止まる所が変わらない
{ const m=S.make(rnd), run=dt=>{ const s={...m,x:m.at[0]-S.FRONT,v:14,run:true}; while(!s.over) S.step(s,dt,true); return s.x; }; assert(Math.abs(run(1/60)-run(1/120))<.02); assert(Math.abs(run(1/30)-run(1/60))<.02); }
// 答え: ふちまでは枠の中、1cm外は外。もらえる額は入れた額で変わらない
{ const m=S.make(rnd); for(const bet of [100,200,300,400]) [0,1,2].forEach(k=>{ const h=S.half(bet,k); for(const sg of [-1,1]){ let j=S.judge({...m,over:'stop',x:m.at[k]+sg*h},bet); eq(j.k,k); eq(j.pay,S.NUM[k]); j=S.judge({...m,over:'stop',x:m.at[k]+sg*(h+.011)},bet); eq(j.k,-1); eq(j.pay,0); eq(j.near,k); eq(j.out,1); } }); eq(S.judge({...m,over:'stop',x:m.at[1]-.06},100).cm,-6); }
// 離したまま、のろのろ進み続けることはできない（毎秒2mからなら1.3m以内で止まる）
{ const m=S.make(rnd), s={...m,x:m.at[0],v:2,run:true}; const x=s.x; while(!s.over) S.step(s,1/60,false); assert(s.x-x<1.4); }
const p=[100,200,300,400].map(b=>{ let c=0; for(let i=0;i<1500;i++) if(S.judge(play(SK['ふつう'],2),b).k===2) c++; return c/15; }); assert(p[0]>2,'100でも1000に届く'); assert(p[0]<p[1]&&p[1]<p[2]&&p[2]<p[3],'多く入れるほど止めやすい');
console.log('s11 ok  ふつうの人が1000に止める見こみ 100〜400:',p.map(x=>x.toFixed(0)+'%').join(' '));
