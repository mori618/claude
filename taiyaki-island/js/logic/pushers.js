/* プッシャー P02〜P04 の盤面処理（統合仕様書2.3 第05章）。P01と同じ共通盤面。
   列は配列で、[0]が一番手前（落ちる側）、末尾が奥。9個目が入ると[0]が落ちる。
   受け口は連続3列（左端が1→2→3→2）、そのうち1列が工事（その投だけ横穴）。初回3投は中央に工事を置かない。 */
(function(root){
const R=Math.random, ri=(n,rnd=R)=>Math.floor(rnd()*n);
const COST=10, DEPTH=8, START=[6,7,6,7,6], RECV=[1,2,3,2];
function base(sp,col,rnd){
  const cols=START.map(n=>Array(n).fill('m')); cols[col][0]=sp;
  const s={cols,throws:0,phase:0,in:0,out:0,got:0,choice:null,q:[]}; s.next=turn(s,rnd); return s;
}
function turn(s,rnd=R,noKouji){
  const left=RECV[s.phase%4]-1, cand=[left,left+1,left+2];
  if(noKouji) return {left,kouji:-1};
  const pool=s.throws<3?cand.filter(c=>c!==2):cand;
  return {left,kouji:pool[ri(pool.length,rnd)]};
}
const isFront=(t,c)=>c>=t.left&&c<=t.left+2&&c!==t.kouji;
function push(s,c,item){ const col=s.cols[c]; col.push(item); return col.length>DEPTH?col.shift():null; }

/* P02 時計塔の落とし物：8投ごとに鍵。正面に落ちた鍵で次の有料3投が全幅。3投とも正面落下で＋15 */
const P02={ID:'P02',COST,EVERY:8,SP:'k',
  fresh(rnd){ const s=base('k',1,rnd); s.wide=0; s.blk=0; s.blkHit=0; return s; },
  throwAt(s,lane,rnd=R){
    s.throws++; s.in+=COST;
    const item=s.throws%this.EVERY===0?'k':'m', t=s.next, wide=s.wide>0;
    const fell=push(s,lane,item), front=!!fell&&(wide||isFront(t,lane));
    const res={lane,item,fell,front,pay:0,bonus:0,wide,sp:false};
    if(front){ if(fell==='m') res.pay=COST; else { res.sp=true; s.got++; s.choice={kind:'key'}; } }
    if(wide){ s.wide--; s.blk++; if(fell) s.blkHit++;
      if(s.blk===3){ if(s.blkHit===3) res.bonus=15; s.blk=0; s.blkHit=0; } }
    s.out+=res.pay+res.bonus; s.phase++; s.next=turn(s,rnd,s.wide>0);
    return res;
  },
  // take：鍵を1枚に交換。use：次の有料3投を全幅に（全幅中ならさらに3投を加算）
  choose(s,how){
    s.choice=null;
    if(how==='take'){ s.out+=COST; return {pay:COST,falls:[]}; }
    s.wide+=3; s.next={left:s.next.left,kouji:-1}; return {pay:0,falls:[]};
  },
};

/* P03 鉱山の連結トロッコ：7投ごとに鉱車。正面に落ちた鉱車で左右の隣列を1回ずつ押す。
   有料の偶数投目は連結ランプ。そのときの追加押しは左右とも正面扱い。連鎖で落ちた鉱車も1つずつ選ぶ */
const P03={ID:'P03',COST,EVERY:7,SP:'t',
  fresh(rnd){ const s=base('t',3,rnd); s.best=0; s.cnt=0; return s; },
  link:s=>(s.throws+1)%2===0, // 次の有料投が偶数投目か
  throwAt(s,lane,rnd=R){
    s.throws++; s.in+=COST; s.cnt=0;
    const item=s.throws%this.EVERY===0?'t':'m', t=s.next, link=s.throws%2===0;
    const fell=push(s,lane,item), front=!!fell&&isFront(t,lane);
    const res={lane,item,fell,front,pay:0,sp:false,link};
    if(front){ if(fell==='m') res.pay=COST; else { res.sp=true; s.got++; s.cnt++; s.q.push({c:lane,link,t}); } }
    s.out+=res.pay; s.phase++; s.next=turn(s,rnd);
    s.best=Math.max(s.best,s.cnt); s.choice=s.q.shift()||null;
    return res;
  },
  // take：鉱車を1枚に交換。use：左右の隣列を1回ずつ押す（左から）
  choose(s,how){
    const ch=s.choice; s.choice=null; let pay=0; const falls=[];
    if(how==='take'){ pay=COST; }
    else for(const c of [ch.c-1,ch.c+1]){ if(c<0||c>4) continue;
      const fell=push(s,c,'m'); if(!fell){ falls.push({c,fell:null}); continue; }
      const front=ch.link||isFront(ch.t,c); falls.push({c,fell,front});
      if(!front) continue;
      if(fell==='m') pay+=COST; else { s.got++; s.cnt++; s.q.push({c,link:ch.link,t:ch.t}); } }
    s.out+=pay; s.best=Math.max(s.best,s.cnt); s.choice=s.q.shift()||null;
    return {pay,falls};
  },
};

/* P04 満開さくら橋：5投ごとに花びら。正面に落ちた列に印。同じ列なら通常1枚。
   異なる3列が点灯したら、3枚受け取るか、全5列を1回ずつ押す（工事なしの正面3列）＋満開祝い10 */
const P04={ID:'P04',COST,EVERY:5,SP:'f',
  fresh(rnd){ const s=base('f',2,rnd); s.marks=[]; return s; },
  petal(s,c){ if(s.marks.includes(c)) return COST; s.marks.push(c); s.got++; if(s.marks.length>=3) s.choice={kind:'bloom'}; return 0; },
  throwAt(s,lane,rnd=R){
    s.throws++; s.in+=COST;
    const item=s.throws%this.EVERY===0?'f':'m', t=s.next;
    const fell=push(s,lane,item), front=!!fell&&isFront(t,lane);
    const res={lane,item,fell,front,pay:0,sp:false,dup:false};
    if(front){ if(fell==='m') res.pay=COST; else { const p=this.petal(s,lane); res.sp=!p; res.dup=!!p; res.pay=p; } }
    s.last={left:t.left,kouji:-1};
    s.out+=res.pay; s.phase++; s.next=turn(s,rnd);
    return res;
  },
  // take：印を消して3枚。use：印を消して全5列を1回ずつ押す。満開祝い＋10
  choose(s,how){
    s.choice=null; s.marks=[];
    if(how==='take'){ s.out+=COST*3; return {pay:COST*3,falls:[],bonus:0}; }
    const t=s.last||{left:s.next.left,kouji:-1}; let pay=0; const falls=[];
    for(let c=0;c<5;c++){ const fell=push(s,c,'m'); if(!fell){ falls.push({c,fell:null}); continue; }
      const front=isFront(t,c); falls.push({c,fell,front}); if(!front) continue;
      if(fell==='m') pay+=COST; else pay+=this.petal(s,c); }
    s.out+=pay+10; return {pay:pay+10,falls,bonus:10};
  },
};

const api={COST,DEPTH,START,RECV,turn,isFront,P02,P03,P04};
if(typeof module!=='undefined') module.exports=api; else root.V2P=api;
})(this);
