/* たい焼きアイランド 統合仕様書2.3 の数字ときまり（画面を持たない。node でテストする）
   S11 ぴたり駅長 / S41 夕なぎ釣り堀 / M01 夜明けの鮮魚便 / P01 真珠の入り江 / L03 海底探査艇 / C09 緑のゼロ / J10 メダル中央駅 */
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

/* S41 夕なぎ釣り堀。食いつき率、0.8秒以内に合わせ、5秒中3秒以上35〜65で釣獲 */
const S41={PRICES:[50,100,150,200],BAIT:['ミミズ','エビ','練り餌','特製餌'],BITE:[.25,.5,.75,1],PAY:[250,500,1250],
  HOOK:.8,START:50,UP:30,DOWN:20,LO:35,HI:65,FIGHT:5,NEED:3,
  FISH:[['アジ','t00'],['タイ','t07'],['スズキ','t29'],['ブリ','t30'],['ヒラメ','t13'],['マグロ','t03']],
  bites(price,rnd=R){ return rnd()<this.BITE[this.PRICES.indexOf(price)]; },
  // 張力を dt 秒すすめる
  tension(x,held,dt){ return Math.max(0,Math.min(100,x+(held?this.UP:-this.DOWN)*dt)); },
  inZone(x){ return x>=this.LO&&x<=this.HI; },
};

/* ===== 中型（第04章） ===== */
const MRATE={M01:[0,20,40,60,80,100,110,120,140]};
// 港町の台は1回300で遊ぶ（2026-12-27）。ミニゲーム台は入れた額で配当を変えない（12-23 森さん）ので、得点ごとの払い出しは決まった数（300に率を掛けた数）にする
const MPRICE=300, MPRICES=[MPRICE];
function mPay(id,bet,pt){ const r=MRATE[id]; return Math.floor(MPRICE*r[Math.max(0,Math.min(r.length-1,pt))]/100); }

/* M01 夜明けの鮮魚便。港は灯台(0)・朝市(1)・離島(2)。燃料5、帰りは不要 */
const M01={PORTS:['灯台','朝市','離島'],FUEL:5,
  D0:[1,2,3], // 出港地から
  DD:[[0,1,3],[1,0,2],[3,2,0]], // 港の間
  // 6箱。各港2箱、期限は燃料消費量1〜5。追い風なら全港を期限内に回れる組合せ（灯台1・朝市2・離島4）を必ず1つ入れる
  boxes(rnd=R){
    const b=[];
    const must=[1+ri(5,rnd), 2+ri(4,rnd), 4+ri(2,rnd)]; // 灯台≧1、朝市≧2、離島≧4
    for(let p=0;p<3;p++){ b.push({port:p,dl:must[p]}); b.push({port:p,dl:1+ri(5,rnd)}); }
    for(let i=b.length-1;i>0;i--){ const j=ri(i+1,rnd); [b[i],b[j]]=[b[j],b[i]]; }
    return b.map((x,i)=>({...x,id:i}));
  },
  leg(from,to){ return from<0?this.D0[to]:this.DD[from][to]; },
  // 選んだ順の箱で航路を計算。head: 最終航路が向かい風か
  plan(bs,head=false){
    let f=0, at=-1; const arr=[];
    bs.forEach((b,i)=>{ let d=this.leg(at,b.port); if(i===bs.length-1&&head&&d>0) d+=1; f+=d; at=b.port; arr.push(f); });
    return {fuel:f,arr};
  },
  // 追い風のままで燃料が足りるか（足りない航路は選べない）
  canSail(bs){ return bs.length===3&&this.plan(bs,false).fuel<=this.FUEL; },
  // 2箱納品後に終える：3箱目を現地で1点で売る
  scoreSell(bs){ const p=this.plan(bs.slice(0,2)); return bs.slice(0,2).reduce((s,b,i)=>s+(p.arr[i]<=b.dl?2:1),0)+1; },
  // 3箱目まで航海。燃料が足りなければ3箱目とボーナスだけ失う
  scoreSail(bs,head){
    const p=this.plan(bs,head); let s=0;
    for(let i=0;i<2;i++) s+=p.arr[i]<=bs[i].dl?2:1;
    if(p.fuel>this.FUEL) return {pt:s,lost:true,arr:p.arr,fuel:p.fuel};
    s+=p.arr[2]<=bs[2].dl?2:1;
    if(new Set(bs.map(b=>b.port)).size===3) s+=2;
    return {pt:s,lost:false,arr:p.arr,fuel:p.fuel};
  },
};

/* ===== プッシャー（第05章） ===== */
const P01={COST:10,COLS:5,DEPTH:8,START:[6,7,6,7,6],RECV:[1,2,3,2],EVERY:6,
  fresh(rnd=R){
    const cols=this.START.map(n=>Array(n).fill('m'));
    cols[2][0]='p'; // 中央列の先頭は真珠
    const s={cols,throws:0,pearls:0,phase:0,gotP:0,out:0,in:0,choice:false};
    s.next=this.nextTurn(s,rnd); return s;
  },
  // 次の投の受け口（左端の列番号1〜3）と工事列（受け口3列のうち1列。初回3投は中央以外）
  nextTurn(s,rnd=R){
    const left=this.RECV[s.phase%4]-1, cand=[left,left+1,left+2];
    const pool=s.throws<3?cand.filter(c=>c!==2):cand;
    return {left,kouji:pool[ri(pool.length,rnd)]};
  },
  front(s,c,force){ const t=s.next; if(force) return true; return c>=t.left&&c<=t.left+2&&c!==t.kouji; },
  // 列 c に1つ入れる。9個目で手前の1つが落ちる。戻り値は落ちた物と正面かどうか
  push(s,c,item,force){
    const col=s.cols[c]; col.push(item);
    if(col.length>this.DEPTH){ const f=col.shift(); return {fell:f,front:this.front(s,c,force)}; }
    return null;
  },
  // 有料の1投。lane は着地した列（0〜4）
  throwAt(s,lane,rnd=R){
    s.throws++; s.in+=this.COST;
    const item=s.throws%this.EVERY===0?'p':'m';
    const r=this.push(s,lane,item); const res={lane,item,fell:r?.fell||null,front:!!r?.front,pay:0,pearl:false};
    if(r&&r.front){ if(r.fell==='m'){ res.pay=this.COST; s.out+=this.COST; } else { s.pearls++; s.gotP++; res.pearl=true; } }
    if(s.pearls>=3) s.choice=true;
    s.phase++; s.next=this.nextTurn(s,rnd);
    return res;
  },
  // 真珠3個の選択。take: 通常メダル3枚。left/right: 片岸2列を各2回押す（この押しだけ正面扱い）
  choose(s,how){
    const out=[]; s.choice=false; s.pearls-=3;
    if(how==='take'){ s.out+=30; return {pay:30,falls:[]}; }
    const cs=how==='left'?[0,1]:[3,4]; let pay=0;
    for(let k=0;k<2;k++) for(const c of cs){ const r=this.push(s,c,'m',true); if(r){ out.push({c,fell:r.fell}); if(r.fell==='m'){ pay+=this.COST; } else { s.pearls++; s.gotP++; } } }
    s.out+=pay; if(s.pearls>=3) s.choice=true;
    return {pay,falls:out};
  },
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
const C09={CAP:500,ORDER:[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26],
  RED:new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]),
  col(n){ return n===0?'g':this.RED.has(n)?'r':'k'; },
  // 10枚あたりの元手込み払出。色は20枚、番号は360枚
  pay(bet,pick,n){ if(pick==='r'||pick==='k') return this.col(n)===pick?bet*2:0; return pick===n?bet*36:0; },
  spin(rnd=R){ return this.ORDER[ri(37,rnd)]; },
};
// 勝ち分だけで延長（C04以外）：純増分だけを1/2で倍か0
function extend(bet,payout,win){ const net=payout-bet; if(net<=0) return payout; return win?bet+net*2:bet; }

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

const api={SPAY,grade,GRADE,sPay,S11,S41,MRATE,MPRICE,MPRICES,mPay,M01,P01,LSYM,LKEYS,LMUL,LTABLE,LPRICES,LINES,lDraw,lGrid,C09,extend,J};
if(typeof module!=='undefined') module.exports=api; else root.V2=api;
})(this);
