/* たい焼きアイランド 統合仕様書2.3 の数字ときまり（画面を持たない。node でテストする）
   S11 ぴたり駅長 / S41 夕なぎ釣り堀 / L03 海底探査艇 / C09 緑のゼロ / J10 メダル中央駅 */
(function(root){
const R=Math.random;
const ri=(n,rnd=R)=>Math.floor(rnd()*n);

/* ===== 小型（第03章） ===== */
const SPAY={50:[75,150,375],100:[130,260,650],150:[175,350,875],200:[220,440,1100],250:[260,520,1300],300:[305,610,1525]};
// 成功後に1回だけ引く。0〜94 通常、95〜98 銀、99 金
const grade=d=>d>=99?2:d>=95?1:0;
const GRADE=['normal','silver','gold'];
function sPay(price,d,fixed){ const t=fixed||SPAY[price]; return t[grade(d)]; }

/* S11 ぴたり駅長。3駅、初速4・5・6m/s、毎秒2mずつ減速、18m手前から走る。2駅成功で払出 */
const S11={PRICES:[50,100,150,200],TOL:[10,30,60,100],V:[4,5,6],DEC:2,DIST:18,NEED:2,
  tol(price){ return this.TOL[this.PRICES.indexOf(price)]; },
  // ブレーキを押した時刻 tb 秒で止まる位置（m）。押さなければ null
  stopAt(v,tb){ return v*tb+v*v/(2*this.DEC); },
  // 目標線との差（cm、プラスは行きすぎ）
  err(v,tb){ return Math.round((this.stopAt(v,tb)-this.DIST)*100); },
  ok(errCm,price){ return Math.abs(errCm)<=this.tol(price); },
  ideal(v){ return (this.DIST-v*v/(2*this.DEC))/v; },
  // ブレーキなしで目標を2m過ぎたら失敗（オーバーラン）
  overrun(v){ return (this.DIST+2)/v; },
  // 走行中・減速中の位置
  pos(v,t,tb){ if(tb==null||t<=tb) return v*t; const dt=Math.min(t-tb,v/this.DEC); return v*tb+v*dt-this.DEC*dt*dt/2; },
};

/* S41 夕なぎ釣り堀（2026-12-30 案1「桟橋から奥へ投げる」、同日に巻き方を作り直し）。
   桟橋から長押しで距離を決めて投げ、落ちた所にいちばん近いたい焼きが必ず食いつく。遠い列ほど大きい数字。
   釣れたらその数字の分のあんこが戻る（入れた額では変わらない）。
   「巻く」を押している間だけたい焼きが手前へ寄る（1秒に HOLD ラジアン巻く）。離している間は動かない。たい焼きはときどき前ぶれのあと暴れ、暴れている間は沖へ戻る。
   暴れている間に回すと糸が傷み、100で切れる。傷みは落ち着いている間に戻る。食いついた所より ESC m 戻ると逃げる。
   大きい数字ほど暴れる時間が長く、前ぶれが短く、強く戻る。たい焼きごとの元気さ（0.4〜1.6倍、泳ぎ方の揺れで見える）が戻る強さにかかる。
   入れたあんこが多いほど糸が太く（画面の糸の太さで見える）、傷みにくく、戻されにくい */
const S41={PAY:[250,500,1250],
  FISH:[50,100,200,400,800,2000],
  FISHN:[['アジ','t00'],['スズキ','t29'],['ヒラメ','t13'],['タイ','t07'],['ブリ','t30'],['マグロ','t03']],
  // 列（桟橋からの距離 m）と、その列を泳ぐ数字と出てくる重み
  LANES:[{d:32,k:[[2000,1],[800,2]]},{d:25,k:[[400,2],[200,1]]},{d:18,k:[[200,1],[100,2]]},{d:11,k:[[100,1],[50,2]]}],
  CALM:[[1.4,2.6],[1.3,2.4],[1.2,2.2],[1.1,2],[1,1.8],[.9,1.6]], // 落ち着いている秒（この間で回ごとに）
  WARN:[.8,.72,.64,.58,.52,.46],   // 前ぶれの秒（回ごとに0.7〜1.3倍）
  THRASH:[.6,.75,.9,1.05,1.2,1.35], // 暴れる秒（回ごとに0.7〜1.3倍）
  RUN:[2,3.5,8.1,8.8,9.3,9.8],         // 暴れている間に沖へ戻る m/秒（元気さと糸の太さがかかる）
  K:[30,32,34,36,38,40],           // 暴れている間に1ラジアン回したときの糸の傷み（糸の太さがかかる）
  LINE:[1,.8,.68,.6],            // 糸の太さ（100・200・300・400）による、傷みと戻されの倍率
  M:[.4,1.6],                      // 元気さの幅
  HOLD:10, HEAL:15, REEL:.45, ESC:12, MAXD:36, MIND:3, CAST:1.3,
  ix(pay){ return Math.max(0,this.FISH.indexOf(pay)); },
  line(bet){ return this.LINE[Math.max(0,Math.min(3,Math.round(bet/100)-1))]; },
  // 長押しした秒数で決まる、落ちる距離（m）
  castD(sec){ return Math.min(this.MAXD,this.MIND+(this.MAXD-this.MIND)*Math.max(0,sec)/this.CAST); },
  mOf(rnd=Math.random){ return this.M[0]+(this.M[1]-this.M[0])*rnd(); },
  // 暴れ方の予定。[{t0,t1,k}] k は 'calm'（落ち着いている）'warn'（前ぶれ）'thrash'（暴れる）。はじめは落ち着いている
  plan(pay,rnd=Math.random){ const i=this.ix(pay), c=this.CALM[i]; const out=[]; let t=0;
    while(t<300){ const a=c[0]+(c[1]-c[0])*rnd(); out.push({t0:t,t1:t+a,k:'calm'}); t+=a;
      const w=this.WARN[i]*(.7+.6*rnd()); out.push({t0:t,t1:t+w,k:'warn'}); t+=w;
      const b=this.THRASH[i]*(.7+.6*rnd()); out.push({t0:t,t1:t+b,k:'thrash'}); t+=b; }
    return out; },
  at(pl,t){ for(const p of pl) if(t<p.t1) return p; return pl[pl.length-1]; },
  // dt 秒すすめる。turn はその間に巻いた量（ラジアン。押している間は HOLD*dt）。s={d,d0,str,bet,pay,m}。ph は今の暴れ方。st は 'snap' 'esc' 'ok' か null
  step(s,turn,dt,ph){ const a=Math.max(0,turn), i=this.ix(s.pay), ln=this.line(s.bet);
    let d=s.d-this.REEL*a, str=s.str;
    if(ph==='thrash'){ d+=this.RUN[i]*(s.m||1)*ln*dt; str+=this.K[i]*ln*a; } else str-=this.HEAL*dt;
    str=Math.max(0,str); d=Math.max(0,d);
    const st=str>=100?'snap':d>=s.d0+this.ESC?'esc':d<=0?'ok':null;
    return {...s,d,str,st}; },
};

/* ===== スロット新作（第06章） L03 ===== */
const LSYM={rep:'t00',x2:'t02',x4:'t37',x8:'t36',x40:'t08',head:'t25',body:'t26',tail:'t27'};
const LKEYS=['rep','x2','x4','x8','x40','x100'];
const LMUL={rep:0,x2:2,x4:4,x8:8,x40:40,x100:100};
const LTABLE={'L03':{std:[1500,638,151,90,109,12],deep:[1300,484,150,93,71,32]},
  'L04':{std:[1500,570,150,90,105,15],alt:[1600,742,151,87,112,8]},
  'L05':{std:[1400,606,151,90,93,20],alt:[1300,528,150,92,84,26]},
  'L06':{std:[1250,488,150,93,47,42],alt:[1450,666,151,89,114,10]}};
const LPRICES=[50,100,150,200,300,500,1000];
const LINES=[[0,1,2],[3,4,5],[6,7,8],[0,4,8],[6,4,2]]; // 横3本、斜め2本（盤は左上から横に0〜8）
function lDraw(tab,d){ let a=0; for(let i=0;i<6;i++){ a+=tab[i]; if(d<a) return LKEYS[i]; } return null; }
// 盤面。当たりは表示ライン1本だけ、外れは1本もそろえない
function lGrid(kind,rnd=R){
  const pool=['rep','x2','x4','x8','x40','head','body','tail'];
  const sym=k=>LSYM[k];
  const lineHit=g=>LINES.some(l=>{ const [a,b,c]=l.map(i=>g[i]); return a===b&&b===c; })||[[0,1,2],[3,4,5],[6,7,8]].some(l=>g[l[0]]==='head'&&g[l[1]]==='body'&&g[l[2]]==='tail');
  for(let t=0;t<500;t++){
    const g=Array.from({length:9},()=>pool[ri(pool.length,rnd)]);
    let line=-1;
    if(kind){ line=kind==='x100'?ri(3,rnd):ri(5,rnd); const L=LINES[line];
      if(kind==='x100'){ g[L[0]]='head'; g[L[1]]='body'; g[L[2]]='tail'; } else L.forEach(i=>g[i]=kind); }
    // 当たりライン以外に並びがないか
    const others=LINES.filter((_,i)=>i!==line);
    const bad=others.some(l=>{ const [a,b,c]=l.map(i=>g[i]); return a===b&&b===c; })||[[0,1,2],[3,4,5],[6,7,8]].filter((_,i)=>!(kind==='x100'&&i===line)).some(l=>g[l[0]]==='head'&&g[l[1]]==='body'&&g[l[2]]==='tail');
    if(!kind&&lineHit(g)) continue;
    if(kind&&bad) continue;
    return {grid:g.map(sym),keys:g,line};
  }
  throw new Error('grid');
}

/* ===== カジノ（第07章） C09 ===== */
const C09={ORDER:[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26],
  RED:new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]),
  col(n){ return n===0?'g':this.RED.has(n)?'r':'k'; },
  // 10枚あたりの元手込み払出。色は20枚、番号は360枚
  pay(bet,pick,n){ if(pick==='r'||pick==='k') return this.col(n)===pick?bet*2:0; return pick===n?bet*36:0; },
  spin(rnd=R){ return this.ORDER[ri(37,rnd)]; },
};
/* ===== 大型JP（第08章） J10 ===== */
const J={COST:10,JP0:500,
  // 抽選値 d（0〜9999）。0〜9 は共通JP
  J10(d){ if(d<=9) return {k:'jp'}; if(d<=5009) return {k:'futsu',m:10}; if(d<=5409) return {k:'kyuko',m:50}; if(d<=5429) return {k:'tokkyu',m:500}; return {k:'none',m:0}; },
  // 1回分を確定する（積立1枚を足してから判定）。jp は枚
  play(id,jp,d){ const j=jp+1, r=this[id](d); if(r.k==='jp') return {...r,m:j,jpAfter:this.JP0}; return {...r,jpAfter:j}; },
  // J01 天空の大観覧車：街10枚60%、雲海40枚5%
  J01(d){ if(d<=9) return {k:'jp'}; if(d<=6009) return {k:'machi',m:10}; if(d<=6509) return {k:'unkai',m:40}; return {k:'none',m:0}; },
  // J08 雲海たい焼きレース：3位20枚20%、2位50枚6%、1位100枚1%
  J08(d){ if(d<=9) return {k:'jp'}; if(d<=2009) return {k:'p3',m:20}; if(d<=2609) return {k:'p2',m:50}; if(d<=2709) return {k:'p1',m:100}; return {k:'none',m:0}; },
  // J01 雲の上へ：半々で20枚か60枚。J08 最後の直線：1/4で50枚、3/4で10枚
  J01ex(win){ return win?60:20; },
  J08ex(win){ return win?50:10; },
  // J10 急行の挑戦：1/5で250枚、4/5で0枚
  J10ex(win){ return win?250:0; },
};

const api={SPAY,grade,GRADE,sPay,S11,S41,LSYM,LKEYS,LMUL,LTABLE,LPRICES,LINES,lDraw,lGrid,C09,J};
if(typeof module!=='undefined') module.exports=api; else root.V2=api;
})(this);
