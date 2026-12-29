/* 真珠の入り江の遊びのしくみ。画面を使わないので Node でも動く（test/p3sim.test.js）。
   盤に、枚数の書かれた大きいメダルが NB 枚まで乗る。手前の受け皿へ押し落とすと、書かれた枚数の塔が同じ場所にせり上がって手前へ倒れる。
   両端の穴に落とすと、もらえない。次に降る大きいメダルは先に決まっていて、投入が need(枚数) 枚たまると降ってくる（盤に NB 枚あるあいだは待つ）。
   降る場所は、最近メダルを落としている所から離れた所。次の山へ狙いを移したくなるように。同じ場所に落とし続けて置く所がないときは待つ。
   払うのは、受け皿に落ちたふつうのメダルだけ。 */
(function(root){
const PER=4.8, NB=3, BAG=[5,10,5,20,5,10,50,5,10,20];      // 塔の1枚あたりに要る投入の枚数。降ってくる順は、袋の中身を混ぜて1つずつ
const fresh=()=>({m:0,at:0,next:5,bag:[],tower:[]});
/* s=保存する状態、sim=物理、on(名前,値)=画面への知らせ */
function create(sim,s,on=()=>{},rnd=Math.random){
  const first=!s.next; s={...fresh(),...s}; let rt=0; const per=sim.P.PER||PER;
  if(first){ sim.big(10,-1.7); sim.big(20,1.5); sim.big(5,-.1); }
  const draw=()=>{ if(!s.bag.length) s.bag=BAG.map(v=>[rnd(),v]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]); return s.bag.pop(); };
  const need=()=>Math.round(s.next*per);
  function insert(x){ if(s.m<need()) s.m++; s.at+=(x-s.at)*.06; return sim.drop(x); }
  function step(){
    const ev=sim.step();
    for(const c of ev.paid) if(c.kind){ s.tower.push([c.kind,c.p.x]); rt=Math.max(rt,.55); on('big',c); }
    for(const c of ev.lost) if(c.kind) on('bigLost',c);
    if(s.m>=need()&&sim.bigs().length<NB&&sim.count()<sim.P.MAX){ const c=sim.big(s.next,null,s.at); if(c){ s.m=0; s.next=draw(); on('spawn',c); } }
    if((rt-=sim.P.DT)<=0&&s.tower.length&&!sim.rising.length&&sim.count()+s.tower[0][0]<sim.P.MAX+40){ const [n,x]=s.tower.shift(); on('tower',{n,x:sim.tower(n,x)}); rt=.3; }
    return ev;
  }
  /* 保存する形。せり上がり中の塔は、まだ出していない塔として残す */
  const state=()=>({...s,tower:[...sim.rising.map(r=>[r.cs.length,r.x]),...s.tower],b:sim.pack()});
  return {s,insert,step,state,need};
}
const api={create,fresh,PER,NB,BAG};
if(typeof module!=='undefined') module.exports=api; else root.P3Game=api;
})(this);
