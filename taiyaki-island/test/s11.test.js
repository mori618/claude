// S11 ぴたり駅長: ブレーキの効き方・止まった所の答え・許されるずれ・100でもいちばん大きい額に届くこと
const S=require('../js/logic/s11.js'), V=require('../js/v2/s11view.js'), {play,SK}=require('./s11people.js'), assert=require('assert'); const eq=assert.strictEqual;
let sd=7; const rnd=()=>((sd=(sd*16807)%2147483647)/2147483647);
eq(V.FRONT,S.FRONT); // 絵のホームの入口と、きまりの入口が同じ
// 大きい額ほどずれが小さくないといけない。入れたあんこが多いほど、許されるずれが広い
S.HALF.forEach((r,i)=>{ assert(r[0]>r[1]&&r[1]>r[2]); if(i) r.forEach((v,k)=>assert(v>S.HALF[i-1][k])); }); eq(S.lv(100),0); eq(S.lv(400),3);
for(let i=0;i<300;i++){ const s=S.make(rnd); assert(s.top>=S.V[0]&&s.top<=S.V[1]); assert(s.at>=S.DIST[0]&&s.at<=S.DIST[1]&&s.at<s.end);
  // 何もしなければ通りこす。ホームの手前で止めても終わらず、離せばまた走り出す（始めにすぐ押しても、あんこをなくさない）
  const a={...s}; while(!a.over) S.step(a,1/60,false); eq(a.over,'past'); eq(S.judge(a,400).pay,0);
  const b={...s}; for(let t=0;t<300;t++) S.step(b,1/60,true); eq(b.over,null); eq(b.v,0); assert(b.x<b.at-S.FRONT); let n=0; while(!b.over&&n++<1200) S.step(b,1/60,false); eq(b.over,'past');
  // ホームに入ってからは、止まれば終わり
  const c={...s,x:s.at-S.FRONT+.1,v:8,run:true}; n=0; while(!c.over&&n++<600) S.step(c,1/60,true); eq(c.over,'stop'); }
// コマの細かさで止まる所が変わらない
{ const m=S.make(rnd), run=dt=>{ const s={...m,x:m.at-S.FRONT,v:14,run:true}; while(!s.over) S.step(s,dt,true); return s.x; }; assert(Math.abs(run(1/60)-run(1/120))<.02); assert(Math.abs(run(1/30)-run(1/60))<.02); }
// 答え: ふちまではその額、1cm外は1つ下の額（いちばん外は0）。もらえる額は入れた額で変わらない
{ const m=S.make(rnd); for(const bet of [100,200,300,400]) [0,1,2].forEach(k=>{ const h=S.cm(bet)[k]; for(const sg of [-1,1]){ let j=S.judge({...m,over:'stop',x:m.at+sg*h/100},bet); eq(j.k,k); eq(j.pay,S.NUM[k]); eq(j.cm,sg*h); j=S.judge({...m,over:'stop',x:m.at+sg*(h+1)/100},bet); eq(j.k,k-1); eq(j.pay,k?S.NUM[k-1]:0); } }); }
// 離したまま、のろのろ進み続けることはできない（毎秒2mからなら1.3m以内で止まる）
{ const m=S.make(rnd), s={...m,x:m.at,v:2,run:true}; const x=s.x; while(!s.over) S.step(s,1/60,false); assert(s.x-x<1.4); }
const L=[]; for(let i=0;i<3000;i++) L.push(play(SK['ふつう'])); const p=[100,200,300,400].map(b=>L.filter(s=>S.judge(s,b).k===2).length/30); assert(p[0]>2,'100でもいちばん大きい額に届く'); assert(p[0]<p[1]&&p[1]<p[2]&&p[2]<p[3],'多く入れるほど止めやすい');
// 近づくほど、線路の上の帯は太くなり、幅に対する太さも減らない（1月2日 森さん「近ずくほどに成功のLINEが狭まっていくように見える」）。黒い線の所では実際の長さ
{ const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='measureText'?()=>({width:10}):k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>(o[k]=v,true)}), W=370, H=400;
  const look=(x,bet)=>{ const s={...S.make(()=>.5),x,v:0}; let path=[], got={}; const c=new Proxy(ctx,{get:(o,k)=>k==='beginPath'?()=>{path=[];}:k==='moveTo'||k==='lineTo'?(a,b)=>path.push([a,b]):k==='fill'?()=>{ const i=['#e23b30','#ffd21f','#22b45c'].indexOf(o.fillStyle); if(i>=0&&path.length===4&&!(i in got)) got[i]=path; }:o[k],set:(o,k,v)=>(o[k]=v,true)}); V(c,W,H,s,{cm:S.cm(bet),num:S.NUM,img:()=>null,now:0,res:null}); return got; };
  const at=S.make(()=>.5).at; for(const bet of [100,200,300,400]) for(const i of [0,1,2]){ let T=0,R=0; for(let d=60;d>=0;d-=.25){ const p=look(at-d,bet)[i], t=p[0][1]-p[2][1], r=t/(p[1][0]-p[0][0]); if(p[0][1]>284) break; /* 足元へ入って窓の下で切れたあと */ assert(t>=T-1e-6&&r>=R-1e-6,`${bet} ${i} ${d}`); T=t; R=r; } } }
console.log('s11 ok  ふつうの人が'+S.NUM[2]+'をもらう見こみ 100〜400:',p.map(x=>x.toFixed(0)+'%').join(' '));
