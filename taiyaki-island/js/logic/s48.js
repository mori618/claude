/* S48 ひとくちたい焼き屋台（2026-12-31 作り直し、森さん「案1」= 行列をさばく）。
   お客は3人まで並び、注文の3種類（ふつう・抹茶・さくら）を全部渡すと、書いてある額が売り上げになる。待ちきれなくなると帰る。
   30秒の売り上げの合計がもらえるあんこ。入れたあんこで変わるのは、使える型の数（100で3つ〜400で6つ）だけ。
   来るお客の顔ぶれ（1〜4個の注文が何人ずつか）は毎回同じで、順番と味だけが変わる。入れた額では変わらない。裏の抽選はない */
(function(root){
const S48={
  TIME:30, COOK:5.5, GAP:.7, SLOTS:3,
  VAL:[0,10,30,60,300],             // 注文の個数ごとの額
  WAIT:[0,10,12,13,13],             // 注文の個数ごとの、待ってくれる秒
  DECK:[1,1,1,2,2,2,2,3,3,3,4,4],   // 1巡のお客。切り直すのは全員来たあと
  FIRST:[1,2,3],
  molds(bet){ return 2+Math.max(1,Math.min(4,Math.round(bet/100))); },
  make(n,rnd=Math.random){
    const T=this, s={t:0,n,sum:0,sold:0,left:0,sel:0,deck:[],molds:Array.from({length:n},()=>null),cust:Array(T.SLOTS).fill(null),next:Array(T.SLOTS).fill(0),over:false};
    const mix=a=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
    const draw=()=>{ if(!s.deck.length) s.deck=mix(T.DECK.slice()); return s.deck.pop(); };
    // はじめの3人は1個・2個・3個の注文が1人ずつ（並ぶ順だけ変わる）。残りはそのあとに来る
    const rest=T.DECK.slice(); T.FIRST.forEach(k=>rest.splice(rest.indexOf(k),1)); s.deck=mix(rest).concat(mix(T.FIRST.slice()));
    // いちばん待たせている人（残りの秒が少ない人）
    s.urgent=()=>{ let b=-1; s.cust.forEach((c,i)=>{ if(c&&(b<0||c.wait<s.cust[b].wait)) b=i; }); return b; };
    const off=i=>{ s.cust[i]=null; s.next[i]=s.t+T.GAP; if(s.sel===i){ const u=s.urgent(); if(u>=0) s.sel=u; } };
    const come=i=>{ const k=draw(), w=T.WAIT[k]; s.cust[i]={n:k,val:T.VAL[k],full:w,wait:w,want:Array.from({length:k},()=>({f:Math.floor(rnd()*3),got:false}))}; if(!s.cust[s.sel]) s.sel=i; };
    // 店をあける前から3人並んでいて、注文が読める（待つ時間はまだ減らない）
    for(let i=0;i<T.SLOTS;i++) come(i);
    // 時間を進める。起きたことを [種類, 番号] で返す
    s.step=dt=>{ const ev=[]; if(s.over) return ev; s.t+=dt;
      s.molds.forEach((m,i)=>{ if(m&&!m.ok){ m.t+=dt; if(m.t>=T.COOK){ m.ok=true; ev.push(['ready',i]); } } });
      s.cust.forEach((c,i)=>{ if(c){ c.wait-=dt; if(c.wait<=0){ s.left++; ev.push(['leave',i,c]); off(i); } }
        else if(s.t>=s.next[i]){ come(i); ev.push(['come',i]); } });
      if(s.t>=T.TIME){ s.over=true; ev.push(['end']); } return ev; };
    // 空いている型に味 f を流す。空きがなければ -1
    s.bake=f=>{ const i=s.molds.indexOf(null); if(i<0||s.over) return -1; s.molds[i]={f,t:0,ok:false}; return i; };
    s.pick=i=>{ if(s.cust[i]) s.sel=i; };
    const needs=(i,f)=>s.cust[i]?s.cust[i].want.findIndex(w=>!w.got&&w.f===f):-1;
    // 焼けた型 i を渡す。選んでいる人が先、その人がいらない味なら、ほしい人のうち待たせている人へ。だれもいらなければ型に残る
    s.give=i=>{ const m=s.molds[i]; if(!m||!m.ok||s.over) return null; let to=-1; if(needs(s.sel,m.f)>=0) to=s.sel; else s.cust.forEach((c,k)=>{ if(needs(k,m.f)>=0&&(to<0||c.wait<s.cust[to].wait)) to=k; });
      if(to<0) return null; const c=s.cust[to], k=needs(to,m.f); c.want[k].got=true; s.molds[i]=null; const done=c.want.every(w=>w.got);
      if(done){ s.sum+=c.val; s.sold++; off(to); } return {to,k,f:m.f,done,c}; };
    return s; },
};
if(typeof module!=='undefined') module.exports=S48; else root.S48=S48;
})(this);
