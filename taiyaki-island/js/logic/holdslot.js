/* ホールドスロットのルール（画面なし）。ブラウザでは window.HS、node では module.exports */
(function(root){
const KS=['basic','smile','walk','tea','matcha','pon','heart','love','tired','wild'];
const SYM={basic:'t00',smile:'t02',walk:'t37',tea:'t36',matcha:'t29',pon:'t33',heart:'t07',love:'t08',tired:'t14',wild:'t30'};
// ふつうのときと、アツアツタイム（グラサンが出やすい）のときの出やすさ
const W   ={basic:14,smile:13,walk:12,tea:12,matcha:11,pon:11,heart:10,love:8,tired:10,wild:1};
const WHOT={basic:14,smile:13,walk:12,tea:12,matcha:11,pon:11,heart:10,love:8,tired:10,wild:3};
const PAY=[['five_wild','グラサン5つ',500],['five_love','あまあま5つ',100],['five','5つそろい',25],['four','4つそろい',5],['full','フルハウス',2.5],['three','3つそろい',1],['two','2ペア',.5]];
const HEAT_MAX=12, HOT_GAMES=5;
const mult=id=>(PAY.find(p=>p[0]===id)||[0,0,0])[2];
const name=id=>(PAY.find(p=>p[0]===id)||[0,''])[1];
function picker(hot,rnd=Math.random){ const w=hot?WHOT:W, tot=KS.reduce((a,k)=>a+w[k],0);
  return ()=>{ let r=rnd()*tot; for(const k of KS){ r-=w[k]; if(r<=0) return k; } return 'basic'; }; }
function evalHand(a){
  const c={}; let w=0; a.forEach(s=>{ if(s==='wild') w++; else c[s]=(c[s]||0)+1; });
  const v=Object.entries(c).sort((x,y)=>y[1]-x[1]||W[x[0]]-W[y[0]]);
  const top=(v[0]?.[1]||0)+w, sec=v[1]?.[1]||0, k=v[0]?.[0]||'wild';
  const win=new Set(['wild',k]); let id='none';
  if(top>=5) id=w===5?'five_wild':k==='love'?'five_love':'five';
  else if(top===4) id='four';
  else if(top===3&&sec===2){ id='full'; win.add(v[1][0]); }
  else if(top===3) id='three';
  else if(top===2&&sec===2){ id='two'; win.add(v[1][0]); }
  return {id,mult:mult(id),cells:a.map(s=>id!=='none'&&win.has(s))};
}
// おすすめのホールド：グラサンと、2つ以上あるたい焼き
function suggest(g){ const c={}; g.forEach(s=>{ if(s!=='wild') c[s]=(c[s]||0)+1; });
  const v=Object.entries(c).sort((x,y)=>y[1]-x[1]||W[x[0]]-W[y[0]]);
  const keep=new Set(['wild']); if(v[0]?.[1]>=2) keep.add(v[0][0]); if(v[1]?.[1]>=2) keep.add(v[1][0]);
  return g.map(s=>keep.has(s)); }
// 最後の1本でどこまで伸びるか（リーチ判定）。cur は最後の1本以外が決まった並び、i は最後のリール
function bestIf(cur,i){ let best='none',bm=0; for(const k of KS){ const a=cur.slice(); a[i]=k; const r=evalHand(a); if(r.mult>bm){ bm=r.mult; best=r.id; } } return {id:best,mult:bm}; }
function isReach(cur,i){ const now=evalHand(cur.map((s,j)=>j===i?'__':s)).mult, b=bestIf(cur,i); return b.mult>=5&&b.mult>now; }
// ゲージ：はずれるたびに1つたまる。満タンでアツアツタイム
function nextHeat(heat,hot,won){ if(hot>0) return {heat:0,hot:hot-1,start:false};
  const h=won?heat:heat+1; return h>=HEAT_MAX?{heat:0,hot:HOT_GAMES,start:true}:{heat:h,hot:0,start:false}; }
const api={KS,SYM,W,WHOT,PAY,HEAT_MAX,HOT_GAMES,mult,name,picker,evalHand,suggest,bestIf,isReach,nextHeat};
if(typeof module!=='undefined') module.exports=api; else root.HS=api;
})(typeof window!=='undefined'?window:globalThis);
