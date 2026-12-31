// S11 ぴたり駅長の戻りを、手つき3通りの人のまねで測る。node test/s11people.js [回数]
// 人は「今から押し続けたらどこで止まるか」を目で見つもり、行きすぎそうなら押し、手前で止まりそうなら離す、として動かす。
// err=残りの距離と速さの見まちがい（割合。近づくほど cm では小さくなる）、jit=押す・離す時のずれ（秒）、cm=赤い印と枠のまん中の見分けの粗さ（m）、gap=見直す間（秒）
const S=require('../js/logic/s11.js'); const N=+process.argv[2]||3000, DT=1/60;
let sd=12345; const rnd=()=>((sd=(sd*16807)%2147483647)/2147483647), gs=()=>Math.sqrt(-2*Math.log(rnd()+1e-12))*Math.cos(6.283185*rnd());
const SK={'上手':{err:.07,jit:.035,cm:.05,gap:.16},'ふつう':{err:.13,jit:.06,cm:.09,gap:.24},'下手':{err:.22,jit:.1,cm:.16,gap:.36}};
const ahead=(b,v,hold)=>{ const o={x:0,v,b,t:0,top:99,run:true,over:null,at:[0,0,0],end:1e9}; let n=0; while(!o.over&&n++<900) S.step(o,1/30,hold); return o.x; };
function play(k,goal){
  const s=S.make(rnd); let hold=false, q=[], e=gs()*k.err, ev=gs()*k.err*.6, next=.6; const c=gs()*k.cm;
  while(!s.over){
    if(s.t>=next&&s.run){ next=s.t+k.gap*(.8+.4*rnd()); e=e*.7+gs()*k.err*.71; ev=ev*.7+gs()*k.err*.43;
      const r=(s.at[goal]+c-s.x)*(1+e), v=Math.max(.05,s.v*(1+ev)), far=ahead(s.b,v,true); // 押し続けたときに進む距離
      // 速いうちは早めに押して余裕を残し、遅くなるほどぎりぎりで合わせる
      const room=1-.32*Math.min(1,v/6), lead=v*(k.gap*.5+k.jit); let w=null; if(!hold&&far+lead>=r*room) w=true; else if(hold&&far+lead*.4<r*(room-.12*Math.min(1,v/4))) w=false;
      if(w!==null) q.push([s.t+Math.max(0,gs()*k.jit+k.jit),w]); }
    while(q.length&&q[0][0]<=s.t) hold=q.shift()[1];
    S.step(s,DT,hold); }
  return s; }
if(require.main===module) for(const [name,k] of Object.entries(SK)){ console.log(name); for(const bet of [100,200,300,400]){ const l=[]; let tm=0;
  for(let g=0;g<3;g++){ let sum=0,hit=0; for(let i=0;i<N;i++){ const s=play(k,g), j=S.judge(s,bet); sum+=j.pay; if(j.k===g) hit++; tm+=s.t; } l.push([sum/N/bet,hit/N]); }
  console.log(`  ${bet}: `+l.map((x,g)=>`${S.NUM[g]}を狙う 成功${(x[1]*100).toFixed(0)}% 戻り${x[0].toFixed(2)}`).join(' | ')+` | いちばん得 ${Math.max(...l.map(x=>x[0])).toFixed(2)}倍 | 1回${(tm/N/3).toFixed(1)}秒`); } }
module.exports={play,SK};
