/* S24 焼きたて空中配達（2027-01-01 作り直し、森さん「空中配達は案3」= 降ってくるのを袋で受ける）。
   降ってくるたい焼きを袋で受けると、書いてある額が袋にたまる。こげたのを受けると袋の中はぜんぶなくなって終わり。
   いつでも「届ける」で、袋の中の額をもらって終われる。最後まで受けきっても届く。
   入れたあんこで変わるのは、降ってくる速さだけ（森さん「あんこ入れるほど動きがゆっくりになる」）。降ってくる物の数と額は入れた額では変わらない。裏の抽選はない
   x は画面の幅を1とした位置。t は「速さ1」で数えた秒で、袋の口に着く時刻 */
(function(root){
const S24={
  VAL:[10,20,80],                  // ふつう・さくら・抹茶
  SPD:[1.1,.76,.53,.38],             // 降ってくる速さ（100・200・300・400）
  FALL:1.7, GAP:[.8,.75,.65,.6],   // 上の端から袋の口まで落ちる秒、次の段までの秒（PLAN の区切りごと）
  SIDE:.15, LANE:.155,             // こげがとなりに落ちる近さ、こげの列の間かく
  BAG:.18, IN:.095, HIT:.075,      // 袋の口の幅、受けられる横のずれ、こげたのが入る横のずれ（こげたほうを少しせまくする）
  RUN:2.1,                         // 袋を持って動ける速さ（1秒に画面の幅の何倍か）
  X:[.14,.86],                     // 袋の動ける端
  // 段の並び。one=1つ two=左右に1つずつ side=片側にこげ pair=両側にこげ after=こげの次に抹茶 wall=こげの列に1つだけ空き
  // はじめの2つの区切りは after でも抹茶ではなくさくら
  PLAN:[['one','two'],['side','two','after'],['pair','after','side','pair'],['wall','pair','after','wall','wall']],
  lv(bet){ return Math.max(0,Math.min(3,Math.round(bet/100)-1)); },
  course(rnd=Math.random){
    const T=this, out=[], mix=a=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
    let t=T.FALL+.2, i=0, last=.5; const far=(lo,hi,d)=>{ let x; do x=lo+(hi-lo)*rnd(); while(Math.abs(x-last)<d); return x; };
    T.PLAN.forEach((part,z)=>mix(part).forEach(w=>{ const at=(x,k,dt=0)=>out.push({t:t+dt,x,k,w:i});
      if(w==='one'){ const x=far(.14,.86,.2); at(x,1); last=x; }
      if(w==='two'){ const l=.14+.14*rnd(), r=.72+.14*rnd(), s=rnd()<.5; at(l,s?0:1); at(r,s?1:0); last=s?r:l; }
      if(w==='side'){ const x=far(.25,.75,.2), d=rnd()<.5?-1:1; at(x,1); at(x+d*T.SIDE,-1); last=x; }
      if(w==='pair'){ const x=far(.25,.75,.22); at(x,2); at(x-T.SIDE,-1); at(x+T.SIDE,-1); last=x; }
      if(w==='after'){ const x=far(.2,.8,.2); at(x,-1); at(x,z<2?1:2,.42); last=x; t+=.25; }
      if(w==='wall'){ const x=far(.2,.8,.22); at(x,2); for(let k=1;k<6;k++) for(const d of [-1,1]){ const y=x+d*k*T.LANE; if(y>.05&&y<.95) at(y,-1); } last=x; }
      t+=T.GAP[z]; i++; }));
    return out; },
  make(lv,rnd=Math.random){
    const T=this, s={t:0,spd:T.SPD[lv],x:.5,items:T.course(rnd).map(o=>({...o,st:0})),sum:0,got:0,over:null};
    s.left=()=>s.items.filter(o=>!o.st).length; s.good=()=>s.items.filter(o=>!o.st&&o.k>=0).length;
    // dt 秒すすめる。to は袋を動かしたい位置。起きたことを [種類, 物] で返す
    s.step=(dt,to)=>{ const ev=[]; if(s.over) return ev; const d=Math.max(T.X[0],Math.min(T.X[1],to))-s.x, m=T.RUN*dt; s.x+=Math.max(-m,Math.min(m,d)); s.t+=dt*s.spd;
      for(const o of s.items){ if(o.st||o.t>s.t) continue; const off=Math.abs(o.x-s.x);
        if(o.k<0?off<=T.HIT:off<=T.IN){ o.st=1; if(o.k<0){ s.over='burn'; s.lost=s.sum; s.sum=0; ev.push(['burn',o]); return ev; } s.sum+=T.VAL[o.k]; s.got++; ev.push(['catch',o]); } else { o.st=2; ev.push(['miss',o]); } }
      if(!s.left()){ s.over='all'; ev.push(['all']); } return ev; };
    s.deliver=()=>{ if(s.over||!s.sum) return false; s.over='stop'; return true; };
    return s; },
};
if(typeof module!=='undefined') module.exports=S24; else root.S24=S24;
})(this);
