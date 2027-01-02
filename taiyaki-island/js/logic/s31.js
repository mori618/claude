/* S31 どの袋に？（2027-01-01 作り直し、森さん「袋は案1」= 中身を覚えて開ける）。
   5つの袋の中身を見せてから口をしばり、入れ替える。止まったら好きなだけ開けて、出た額を足す。こげを開けると、ためた分がなくなって終わり。
   1つでも開けたら、いつでも「もらう」か「次の袋へ」を選べる。袋は3回まで出て、あとの回ほど入れ替えが多く、3回目にいちばん大きい額が入る。
   入れたあんこで変わるのは、入れ替わる速さだけ（森さん「あんこ入れるほど動きが遅くなる」）。入れ替えの回数・並び・中身は入れた額では変わらない。裏の抽選はない
   こげを2つにしたのは、1つだけだと「こげの袋だけ追えば全部開けられる」遊びになり、中身を覚える意味がなくなるため。
   額は 2027-01-02 に上げた（森さん「あんこが増えない」「全部開けても80でしたよ」。前は1回目の袋を全部当てても80で、100を入れても減った） */
(function(root){
const S31={
  VAL:[50,100,300,500],              // ふつう・さくら・きらり・グラサン（-1 はこげ）
  KINDS:[[0,1,2,-1,-1],[0,1,2,-1,-1],[0,1,3,-1,-1]], // 1回目・2回目・3回目の中身。どの回も、全部当てれば400より多い
  DUR:[.28,.46,.64,.86],            // 1手の秒（100・200・300・400）
  // 袋を置く場所。x・y とも台の幅を1とした位置（y は奥から手前へ）
  SLOT:[[.32,0],[.68,0],[.17,.36],[.5,.42],[.83,.36]],
  RING:[0,1,4,3,2],                // となり同士をひとまわりした順
  BULGE:.09,                       // 入れ替わる2つが、まっすぐの道からふくらむ大きさ
  NEAR:.115,                       // 動いている袋どうしは、これより近づかない（見ていれば追えるように）
  // 1回の入れ替え。one=2つを入れ替え two=2組を同時に three=3つを回す ring=5つを1つずつ回す
  PLAN:[[['one','two'],['two','three','two','three']],[['two','three'],['three','two','ring','two','three','ring']],[['two','three'],['two','ring','two','three','two','ring','three','ring']]], // 回ごと。区切りの中の順番は毎回変わる
  lv(bet){ return Math.max(0,Math.min(3,Math.round(bet/100)-1)); },
  mix(a,rnd){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; },
  // 1手の道すじ。mv は {場所:[次の場所, ふくらむ向き]}。u は0〜1
  at(mv,s,u){ const P=this.SLOT, a=P[s]; if(!mv[s]) return a; const [to,c]=mv[s], b=P[to], t=u*u*(3-2*u);
    if(mv.type==='one'){ const mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2, rx=a[0]-mx, ry=a[1]-my, k=Math.min(.62,this.BULGE/Math.hypot(rx,ry))*c, w=Math.PI*t; return [mx+rx*Math.cos(w)-ry*k*Math.sin(w), my+ry*Math.cos(w)+rx*k*Math.sin(w)]; }
    const cx=(a[0]+b[0])/2, cy=(a[1]+b[1])/2, ex=cx-mv.cx, ey=cy-mv.cy, l=Math.hypot(ex,ey)||1, qx=cx+ex/l*c, qy=cy+ey/l*c, v=1-t; return [v*v*a[0]+2*v*t*qx+t*t*b[0], v*v*a[1]+2*v*t*qy+t*t*b[1]]; },
  gap(mv){ let m=9; for(let k=1;k<20;k++){ const p=[0,1,2,3,4].map(s=>this.at(mv,s,k/20)); for(let i=0;i<5;i++) for(let j=i+1;j<5;j++) if(mv[i]&&mv[j]) m=Math.min(m,Math.hypot(p[i][0]-p[j][0],p[i][1]-p[j][1])); } return m; },
  move(type,rnd,last){ const T=this; for(;;){ const o=T.mix([0,1,2,3,4],rnd); let mv={type};
      if(type==='one'||type==='two'){ mv.type='one'; const pr=[[o[0],o[1]]]; if(type==='two') pr.push([o[2],o[3]]); for(const [a,b] of pr){ const c=rnd()<.5?-1:1; mv[a]=[b,c]; mv[b]=[a,c]; } }
      else { const r=type==='ring'?T.RING.slice():(()=>{ const g=o.slice(0,3); return T.RING.filter(s=>g.includes(s)); })(); if(rnd()<.5) r.reverse(); mv.cx=r.reduce((s,k)=>s+T.SLOT[k][0],0)/r.length; mv.cy=r.reduce((s,k)=>s+T.SLOT[k][1],0)/r.length; r.forEach((k,i)=>{ mv[k]=[r[(i+1)%r.length],type==='ring'?.05:.12]; }); }
      const key=[0,1,2,3,4].map(s=>mv[s]?mv[s][0]:'-').join(''); if(key===last||T.gap(mv)<T.NEAR) continue; mv.key=key; return mv; } },
  deal(r,rnd=Math.random){ return this.mix(this.KINDS[r],rnd); },
  // first は1回目の中身の並び（遊ぶ前から見えているもの）
  make(lv,rnd=Math.random,first){
    const T=this, s={dur:T.DUR[lv],r:-1,sum:0,got:0,over:null};
    const set=k=>{ s.r++; let last=''; s.moves=[]; T.PLAN[s.r].forEach(p=>T.mix(p,rnd).forEach(k=>{ const m=T.move(k,rnd,last); last=m.key; s.moves.push(m); })); s.bags=k.map((k,i)=>({k,s:i,open:false})); s.n=0; s.u=0; s.ready=false; };
    // dt 秒すすめる。1手終わるごとに 'move'、全部終わると 'ready' を返す
    s.step=dt=>{ const ev=[]; if(s.ready) return ev; s.u+=dt/s.dur; while(s.u>=1&&!s.ready){ const m=s.moves[s.n]; s.bags.forEach(b=>{ if(m[b.s]) b.s=m[b.s][0]; }); s.u-=1; s.n++; ev.push('move'); if(s.n>=s.moves.length){ s.ready=true; s.u=0; ev.push('ready'); } } return ev; };
    s.pos=b=>s.ready?T.SLOT[b.s]:T.at(s.moves[s.n],b.s,s.u);
    s.opened=()=>s.bags.filter(b=>b.open).length; s.good=()=>s.bags.filter(b=>!b.open&&b.k>=0).length;
    s.open=i=>{ const b=s.bags[i]; if(!s.ready||s.over||b.open) return null; b.open=true; if(b.k<0){ s.over='burn'; s.lost=s.sum; s.sum=0; return 'burn'; } s.sum+=T.VAL[b.k]; s.got++; if(!s.good()&&!s.more()) s.over='all'; return 'hit'; };
    s.more=()=>s.r<T.KINDS.length-1;
    s.next=()=>{ if(s.over||!s.ready||!s.opened()||!s.more()) return false; set(T.deal(s.r+1,rnd)); return true; };
    s.take=()=>{ if(s.over||!s.sum) return false; s.over='stop'; return true; };
    set(first||T.deal(0,rnd)); return s; },
};
if(typeof module!=='undefined') module.exports=S31; else root.S31=S31;
})(this);
