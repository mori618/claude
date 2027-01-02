/* L07 ストップスロットのルール（画面なし）。ブラウザでは window.L07、node では module.exports
   絵の役割と倍率は、公開中の「たい焼きスロット」（無印）と同じ（2026-12-30 森さん「役の強さとか、絵柄の役割とか たい焼きスロットと違いすぎると訳分からんくなる」）。
   - ふつう=リプレイ（次の1回が無料）、グラサン=WILD、頭・胴・しっぽ=横一列だけのジャンボ、こげ=フィーバー中だけそろって回数がのびる
   レバーを引いたときに当たり（flag）を決め、STOPを押した位置から最大4コマすべって止まる。
   - ふつう・にっこりは、どこで押してもそろう。おさんぽから上は、ねらって止めないとこぼれる
   - 決まっていない絵は、そろわない位置で止める。そろう線は1回に1本だけ */
(function(root){
const N=21, SLIP=4;
const SYM={T:'t00',S:'t02',K:'t37',C:'t36',M:'t29',H:'t08',G:'t30',B:'t23'}, JUMBO=['t25','t26','t27'];
const img=(c,k)=>k==='J'?JUMBO[c]:SYM[k];
const NAME={J:'ジャンボたい焼き',G:'グラサンそろい',H:'あまあま',M:'抹茶きらり',C:'ひとやすみ',K:'おさんぽ',S:'にっこり',T:'ふつう',B:'こげ'};
const PAY={J:100,G:50,H:40,M:15,C:8,K:4,S:2,T:1,B:0}; // 無印と同じ。ふつうの1倍はフィーバー中だけ（ふだんはリプレイ）
const LINES=[[1,1,1],[0,0,0],[2,2,2],[0,1,2],[2,1,0]]; // 左・中・右のリールの段（0上 1中 2下）
const STRIPS=['CTHKSTMTBSKTCSBTJKGMS','BJSKTMTSKCTSKBMTSHGCT','TBTSHJMGKCSTBKMSTKCTS'].map(s=>s.split(''));
/* 連チャンとフィーバー。形は無印と同じで、長さは無印の2倍（2026-12-31 森さん「フィーバー短いね 長く」）。
   長くした分、突入のしやすさ・フィーバー中の当たりやすさ・ふだんの当たりを少し下げて、戻りを前とほぼ同じにしてある */
const BOOST=[1,1.25,1.5,1.75,2], FEVER_BOOST=1.3, FEVER_MULT=2, CHAIN_START=3, CHANCE=c=>c>=5?1:c===4?.3:.15, CONT=h=>Math.min(.7,.3+.05*h), SPINS={J:20,G:10,chance:10,cont:10,koge:2};
/* こげこげゲージ（2027-01-02 森さん「こげこげゲージのような、外れたら溜まるやつつけて」）。しくみとごほうびは無印の焼き加減ゲージと同じ、見た目はスロット2と同じこげ5つ。
   外れるたびに 1〜3（ときどき5〜8）たまり、GMAX で焼き上がり（平均で約37回のはずれ。無印は60で約28回）。フィーバー中はたまらない。BETごとに別々にためるので、小さいBETでためて大きいBETで受け取ることはできない */
const GMAX=80, GBIG=.08, GIFT={free:40,anko:30,boost:20,fever:10}, TADA=5, ATSU=5, ATSU_BOOST=2, BOOST_MAX=3, ANKO=[5,15];
const gauge=(st,bet)=>(st.g&&st.g[bet])||0;
const gstep=u=>u<GBIG?5+Math.floor(u/GBIG*4):1+Math.floor((u-GBIG)/(1-GBIG)*3);
function gift(u){ let r=u*100; for(const k in GIFT){ if(r<GIFT[k]) return {k,v:k==='anko'?ANKO[0]+Math.floor(r/GIFT[k]*(ANKO[1]-ANKO[0]+1)):0}; r-=GIFT[k]; } return {k:'free',v:0}; }
/* 設定（低・中・高）ごとの当たりやすさ。10,000回のうち何回か。リーチはずれ（FAKE）と、フィーバー中のこげ（KOGE）は設定で変わらない。
   ゲージのごほうびの分、にっこりだけを下げて（中で 1095→850）、戻りをゲージを付ける前とほぼ同じにしてある */
const F=(S,K,C,M,H,G,J)=>({T:1500,S,K,C,M,H,G,J});
const FLAGS=[F(815,122,47,17,5,5,5),F(850,131,50,18,6,5,6),F(890,142,54,19,6,6,6)], FAKE=400, KOGE=500;

const mod=n=>((n%N)+N)%N;
const at=(c,top,row)=>STRIPS[c][mod(top+row)];
const newState=()=>({c:0,on:false,f:0,h:0,t:0,r:false,b:0,g:{},n:0,a:0}); // g ゲージ（BETごと）、n ただ焼きの残り、a あつあつタイムの残り
const free=st=>st.on||st.r||st.n>0;
/* 抽選。rnd は 0以上1未満。返す f は決まった絵（null=はずれ、'X'=リーチはずれ） */
function draw(st,set,rnd){ const m=st.on?FEVER_BOOST:Math.min(BOOST_MAX,BOOST[Math.min(st.c,4)]*(st.a>0?ATSU_BOOST:1)), P=FLAGS[set]||FLAGS[1]; let r=rnd*10000;
  for(const k in P){ r-=P[k]*m; if(r<0) return k; }
  if(st.on){ r-=KOGE; if(r<0) return 'B'; }
  return r<FAKE?'X':null; }

/* ===== 止まり方 ===== */
const kind=(a,b,c,i)=>{ if(a===b&&b===c&&'JGB'.includes(a)) return a==='J'&&i>2?null:a; const k=a!=='G'?a:b!=='G'?b:c; if(k==='J'||k==='B') return null;
  return (a===k||a==='G')&&(b===k||b==='G')&&(c===k||c==='G')?k:null; };
// 3本とも止まったときに、そろった線
function lines(t){ const o=[]; LINES.forEach((L,i)=>{ const k=kind(at(0,t[0],L[0]),at(1,t[1],L[1]),at(2,t[2],L[2]),i); if(k) o.push({i,k}); }); return o; }
// 止まった分だけで、絵 f がまだそろう見込みのある線の番号（回っているリールは null）
const fits=(v,f)=>v===f||(v==='G'&&f!=='J'&&f!=='B');
function alive(t,f){ const o=[]; LINES.forEach((L,i)=>{ if(f==='J'&&i>2) return; for(let c=0;c<3;c++) if(t[c]!=null&&!fits(at(c,t[c],L[c]),f)) return; o.push(i); }); return o; }
// 2本止まったところのリーチ（無印と同じく、おさんぽから上だけ）。強い順
function reach(t){ const o=[]; if(t.filter(x=>x==null).length!==1) return o; for(const f of 'JGHMCK') for(const i of alive(t,f)) if(!o.some(x=>x.i===i)) o.push({i,k:f}); return o; }
// グラサンが2つ並んだあとは、WILDなのでほかの絵でもそろう（グラサンの回だけ）
const viaG=(t,w)=>LINES[w.i].filter((r,c)=>at(c,t[c],r)==='G').length===2;
// 2本止まったところで、残り1本をどこで押しても困らないか。0=決まっていない絵がそろう 1=よけられる 2=必ずそろう
const m2=new Map(), m1=new Map(), CALM=40;
function safe(t,f){ const key=t.map(x=>x==null?'_':x).join()+f; let v=m2.get(key); if(v!=null) return v; const c=t.indexOf(null), q=[];
  for(let p=0;p<N;p++){ const T=t.slice(); T[c]=p; const w=lines(T); q.push(!w.length?1:w.length>1?0:w[0].k===f?2:f==='G'&&viaG(T,w[0])?1:0); }
  let ok=true, hit=true; for(let b=0;b<N;b++){ let s=false, h=false; for(let i=0;i<=SLIP;i++){ const x=q[mod(b-i)]; if(x) s=true; if(x===2) h=true; } ok=ok&&s; hit=hit&&h; }
  v=!ok?0:hit?2:1; m2.set(key,v); return v; }
// 1本目の止まり位置の良さ（ふつう・にっこり用）。600=残りをどの順でどこで押しても必ずそろう
function first(T,f){ const c=T.findIndex(x=>x!=null), key=c+','+T[c]+f; let v=m1.get(key); if(v!=null) return v; let bad=0;
  for(let d=0;d<3;d++) if(d!==c) for(let b=0;b<N;b++){ let ok=false; for(let s=0;s<=SLIP&&!ok;s++){ const U=T.slice(); U[d]=mod(b-s); ok=safe(U,f)===2; } if(!ok) bad++; }
  v=bad?300-bad*10:600; m1.set(key,v); return v; }
// 1本目の止まり位置で、2本目をどう押してもリーチになってしまう割合（0〜1）。決まっていない回は少ない所を選び、はずれのリーチばかりにしない
const m3=new Map();
function risk(T){ const c=T.findIndex(x=>x!=null), key=c+','+T[c]; let v=m3.get(key); if(v!=null) return v; let bad=0;
  for(let d=0;d<3;d++) if(d!==c) for(let b=0;b<N;b++){ let ok=false; for(let s=0;s<=SLIP&&!ok;s++){ const U=T.slice(); U[d]=mod(b-s); ok=safe(U,'-')&&!reach(U).length; } if(!ok) bad++; }
  v=bad/(2*N); m3.set(key,v); return v; }
// 止める位置。base: 押したときに次にそろう位置。すべりは少ないほど良い
function stop(tops,c,base,flag){
  const f=flag==='X'?null:flag, sure=f==='T'||f==='S', aim=f&&!sure, left=tops.filter(x=>x==null).length; let best=null, bs=-1e9;
  for(let s=0;s<=SLIP;s++){ const t=mod(base-s), T=tops.slice(); T[c]=t; let sc=-s;
    if(left===1){ const w=lines(T); if(w.length) sc+=w.length>1?-1000:w[0].k===f?500:f==='G'&&viaG(T,w[0])?100:-1000; }
    else { const al=f?alive(T,f):[];
      if(aim&&al.length) sc+=300+10*Math.max(...al.map(i=>LINES[i][c])); // ねらう絵は、できるだけ下の段まで引きこむ。窓に見えた絵をそのまま押せばそろう
      if(left===3){ if(sure) sc+=first(T,f); if(!aim&&flag!=='X') sc-=CALM*risk(T); }
      else { const o=safe(T,f||'-'); if(!o) sc-=900; if(sure&&o===2) sc+=600;
        if(!al.length&&reach(T).length||f==='B'&&reach(T).length) sc+=flag==='X'?60:-60; } } // はずれのリーチは、リーチはずれの回だけ見せる
    if(sc>bs){ bs=sc; best=t; } }
  return best;
}

/* ===== 精算。st を進めて、払う額と起きたことを返す。u は抽選のときに引いて保存しておいた乱数4つ（突入・継続・ゲージ・ごほうび）（開き直しても引き直せない） ===== */
function lever(st){ if(st.on){ st.f--; return; } if(st.r) st.r=false; else if(st.n>0) st.n--; if(st.a>0) st.a--; }
function settle(st,tops,bet,u){ const w=lines(tops)[0]||null, was=st.on, ev=[]; let pay=0, mult=0;
  const start=n=>{ if(!st.on){ st.on=true; st.h=0; st.t=0; st.f=0; st.b=bet; } st.f+=n; };
  if(w&&w.k!=='B'){ mult=PAY[w.k];
    if(was){ pay=mult*bet*FEVER_MULT; st.h++; st.t+=pay; }
    else { st.c++; if(w.k==='T'){ st.r=true; st.b=bet; mult=0; ev.push({e:'replay'}); } else pay=mult*bet; ev.push({e:'chain',n:st.c}); }
    if(w.k==='J'||w.k==='G'){ st.c=0; start(SPINS[w.k]); ev.push({e:was?'more':'fever',n:SPINS[w.k]}); }
    else if(!was&&st.c>=CHAIN_START){ const n=st.c, ok=u[0]<CHANCE(n); if(ok){ st.c=0; start(SPINS.chance); } ev.push({e:'chance',n,ok}); if(ok) ev.push({e:'fever',n:SPINS.chance}); }
  } else if(w&&was){ st.f+=SPINS.koge; ev.push({e:'koge',n:SPINS.koge}); }
  else if(!was){ st.c=0; const v=gstep(u[2]??.5), g=Math.min(GMAX,gauge(st,bet)+v), full=g>=GMAX; st.g={...st.g,[bet]:full?0:g}; ev.push({e:'gauge',v,g,big:v>3});
    if(full){ const x=gift(u[3]??.5); if(x.k==='anko') pay=x.v*bet; if(x.k==='free'){ st.n+=TADA; st.b=bet; } if(x.k==='boost'){ st.a=ATSU; st.b=bet; } ev.push({e:'yaki',k:x.k,pay}); if(x.k==='fever'){ start(SPINS.chance); ev.push({e:'fever',n:SPINS.chance}); } } }
  if(was&&st.f<=0){ const n=st.h, ok=u[1]<CONT(n); if(ok){ st.f+=SPINS.cont; st.h=0; } ev.push({e:'cont',n,ok,add:SPINS.cont}); if(!ok){ ev.push({e:'end',t:st.t}); st.on=false; st.f=st.h=st.t=0; } }
  return {w,mult,pay,ev,fever:was}; }

const api={GMAX,GIFT,TADA,ATSU,gauge,gstep,gift,N,SLIP,SYM,JUMBO,img,NAME,PAY,FLAGS,FAKE,KOGE,STRIPS,LINES,SPINS,CHAIN_START,mod,at,newState,free,draw,lines,alive,reach,stop,lever,settle};
if(typeof module!=='undefined') module.exports=api; else root.L07=api;
})(this);
