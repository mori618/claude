/* たい焼きレースの走り（画面なし）。ブラウザでは window.RACE、node では module.exports
   先に1着を抽選しない。強さ・調子・走り方・得意と苦手・コースから、1コマずつ走らせて着順が決まる。
   同じ種（seed）なら何度走らせても同じレースになる。途中で閉じたときは、種を保存しておけば同じ結果から続けられる */
(function(root){
/* 名前と絵はスロットのもの。v=強さ  st=走り方（0 先に行く / 1 ついて行く / 2 追い上げる）  g=得意  b=苦手
   得意と苦手: s=短い l=長い h=坂 r=雨 */
const ROSTER=[
  {k:'t37',name:'おさんぽ',  c:'o',v: 0,st:1,g:'l',b:'r'},
  {k:'t38',name:'てくてく',  c:'o',v: 1,st:0,g:'h',b:'l'},
  {k:'t36',name:'ひとやすみ',c:'o',v:-1,st:2,g:'r',b:'s'},
  {k:'t28',name:'どきっ',    c:'o',v: 0,st:0,g:'s',b:'h'},
  {k:'t23',name:'こげ',      c:'o',v:-1,st:0,g:'r',b:'s'},
  {k:'t29',name:'抹茶きらり',c:'g',v: 1,st:2,g:'h',b:'r'},
  {k:'t30',name:'グラサン',  c:'g',v: 2,st:1,g:'s',b:'r'},
  {k:'t31',name:'じとっ',    c:'g',v: 0,st:2,g:'l',b:'s'},
  {k:'t24',name:'はてな',    c:'g',v:-1,st:1,g:'h',b:'s'},
  {k:'t07',name:'ときめき',  c:'p',v: 1,st:0,g:'l',b:'h'},
  {k:'t08',name:'あまあま',  c:'p',v: 1,st:2,g:'s',b:'h'},
  {k:'t33',name:'ぽっ',      c:'p',v: 0,st:1,g:'r',b:'l'},
];
const STYLE=['先に行く','ついて行く','追い上げる'], TRAIT={s:'短い',l:'長い',h:'坂',r:'雨'};
const LEN={s:1000,m:1400,l:1900};
// 坂の場所（コースの長さに対する割合）。none=平ら mid=まん中 end=ゴール前
const HILL={none:null,mid:[.38,.58],end:[.74,.92]};
const N=6;
const P={ base:84, vGap:.0055, cond:.0048, trait:.0115, day:.0115, noise:.03, tau:1.1,
  plan:[[1.0215,.997],[1.0,1.018],[.988,1.0435]], spurt:[.62,.66,.66],
  cost:7, tank:[1.08,1.055,1.085], drop:.13, duel:.028, duelGap:9, solo:.002, draft:.965, hill:.13 };
function rng(a){ a>>>=0; return ()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const gauss=r=>{ let u=0; for(let i=0;i<4;i++) u+=r(); return (u-2)*1.732; };
// コースに合う得意・苦手（+1 / 0 / -1）
const has=(t,co)=>t==='s'?co.len==='s':t==='l'?co.len==='l':t==='h'?co.hill!=='none':co.rain;
const fit=(x,co)=>(has(x.g,co)?1:0)-(has(x.b,co)?1:0);
// 1回分の組み合わせ（コース・6匹・調子）
function draw(r){
  const co={len:'sml'[Math.floor(r()*3)],hill:['none','mid','end'][Math.floor(r()*3)],rain:r()<.35};
  const a=ROSTER.map((x,i)=>i); for(let i=a.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
  const L=a.slice(0,N).map(i=>({...ROSTER[i],cond:[-2,-1,-1,0,0,0,1,1,2][Math.floor(r()*9)]}));
  return {co,L};
}
/* 走らせる。rec を渡すと、1コマ(dt秒)ごとの位置(m)を rec に積む（全員がゴールしたあと1.4秒まで）。戻り値は {T:ゴール秒, order:着順} */
function run(card,seed,rec,dt=.1){
  const r=rng(seed), {co,L}=card, D=LEN[co.len], n=L.length, H=HILL[co.hill], T=new Array(n).fill(0);
  const x=new Float64Array(n), nz=new Float64Array(n), en=new Float64Array(n), v=new Float64Array(n), base=new Float64Array(n);
  for(let i=0;i<n;i++){ const q=L[i], f=fit(q,co); base[i]=P.base*(1+P.vGap*q.v+P.cond*q.cond+P.trait*f*.5+P.day*gauss(r)); en[i]=D*P.tank[q.st]; }
  const k=Math.exp(-dt/P.tau), s=P.noise*Math.sqrt(1-k*k); let left=n, t=0, more=rec?14:0;
  if(rec) rec.push([...x]);
  while((left||more-->0)&&t<90){
    let lead=0; for(let i=0;i<n;i++) if(x[i]>lead) lead=x[i];
    // 先に行くたい焼きが先頭で並ぶと、張り合って早く疲れる。1匹だけなら楽に行ける
    let duel=0; for(let i=0;i<n;i++) if(L[i].st===0&&lead-x[i]<P.duelGap) duel++;
    for(let i=0;i<n;i++){
      nz[i]=nz[i]*k+s*gauss(r); if(T[i]){ x[i]+=P.base*.8*dt; continue; }
      const q=L[i], pr=x[i]/D, late=pr>P.spurt[q.st]; let u=P.plan[q.st][late?1:0], c=1;
      if(q.st===0&&!late&&lead-x[i]<P.duelGap){ if(duel>1) u+=P.duel*(duel-1); else c-=P.solo*6; }
      else for(let j=0;j<n;j++){ const g=x[j]-x[i]; if(g>2&&g<16){ c=P.draft; break; } }
      if(en[i]<=0) u-=P.drop;
      const up=H&&pr>=H[0]&&pr<H[1]; const go=Math.min(1,.35+t/1.1);
      const w=base[i]*u*(1+nz[i])*(up?1-P.hill:1)*go;
      const d=w*dt; en[i]-=d*Math.pow(u,P.cost)*c*(up?1.15:1); 
      if(x[i]+d>=D){ T[i]=t+(D-x[i])/w; left--; } x[i]+=d; v[i]=w;
    }
    t+=dt; if(rec) rec.push([...x]);
  }
  return {T,order:T.map((_,i)=>i).sort((a,b)=>T[a]-T[b])};
}
// 何度も走らせて、1着になった回数を w に足す（from〜to 回目）。画面では少しずつ分けて呼ぶ
function count(card,w,from,to,seed){ for(let i=from;i<to;i++) w[run(card,seed+i*7919).order[0]]++; return w; }
const TIMES=2000, share=w=>{ const n=w.reduce((a,b)=>a+b,0); return w.map(a=>(a+.5)/(n+.5*w.length)); };
function chance(card,times,seed){ return share(count(card,new Array(card.L.length).fill(0),0,times,seed)); }
/* 倍率。町の人気は「強さ」はよく見ているが、調子・コースとの相性・走り方の組み合わせは PUB だけしか見ていない。
   だから、よく読んだ人のほうが得をする。ただし、どの1匹に賭けても長い目で TOP を超えない */
const PAY=.87, TOP=.99, KV=.56, PUB=.5, MAX=50;
function odds(card,p){ const s=card.L.map((x,i)=>Math.exp((1-PUB)*KV*x.v+PUB*Math.log(p[i]))), S=s.reduce((a,b)=>a+b,0);
  return p.map((q,i)=>Math.max(1.1,Math.min(MAX,Math.floor(Math.min(PAY*S/s[i],TOP/q)*10+1e-6)/10))); }
const salt=seed=>seed^0x5bd1e995;
function make(seed,times=TIMES){ const c=draw(rng(seed)); c.p=chance(c,times,salt(seed)); c.odds=odds(c,c.p); return c; }
// 払い出し。bets は {たい焼きの番号(0〜5):額}。額は1,000単位なので端数は出ない
const pay=(bets,od,w)=>Math.round((bets[w]||0)*Math.round(od[w]*10)/10);
const api={ROSTER,STYLE,TRAIT,LEN,HILL,N,P,PAY,TOP,MAX,TIMES,rng,has,fit,draw,run,count,share,chance,odds,salt,make,pay};
if(typeof module!=='undefined') module.exports=api; else root.RACE=api;
})(typeof window!=='undefined'?window:globalThis);
