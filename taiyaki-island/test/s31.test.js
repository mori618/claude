// S31 どの袋に？: 中身の数・入れ替えで袋がすり替わらないこと・見ていれば追えること・開けた額・もらう／次の袋へ・入れた額で変わるのは速さだけ
const S=require('../js/logic/s31.js'), {play,SK}=require('./s31people.js'), assert=require('assert'); const eq=assert.strictEqual;
[100,200,300,400].forEach((b,i)=>eq(S.lv(b),i)); assert(S.DUR.every((v,i)=>!i||v>S.DUR[i-1]));
S.KINDS.forEach(k=>{ eq(k.length,5); eq(k.filter(x=>x<0).length,2,'こげは2つ'); });
const full=S.KINDS.flat().filter(k=>k>=0).reduce((a,k)=>a+S.VAL[k],0); assert(full>400,'全部開ければ400より多い');
let sd=7; const rnd=()=>((sd=(sd*16807)%2147483647)/2147483647); let near=9, jump=0;
for(let i=0;i<300;i++){ const lv=i%4, s=S.make(lv,rnd); for(let r=0;r<3;r++){ eq(s.r,r); eq(s.moves.length,S.PLAN[r].flat().length); eq(s.open(0),null,'止まるまで開けられない'); eq(s.next(),false);
    let P=s.bags.map(b=>s.pos(b)); while(!s.ready){ s.step(s.dur/50); const Q=s.bags.map(b=>s.pos(b)); Q.forEach((p,a)=>{ jump=Math.max(jump,Math.hypot(p[0]-P[a][0],p[1]-P[a][1])); assert(p[0]>.08&&p[0]<.92,'画面の外に出ない '+p); }); if(!s.ready) for(let a=0;a<5;a++) for(let b=a+1;b<5;b++) if(s.moves[s.n][s.bags[a].s]&&s.moves[s.n][s.bags[b].s]) near=Math.min(near,Math.hypot(Q[a][0]-Q[b][0],Q[a][1]-Q[b][1])); P=Q; }
    eq(new Set(s.bags.map(b=>b.s)).size,5); let sum=s.sum; s.bags.forEach((b,k)=>{ if(b.k>=0){ eq(s.open(k),'hit'); sum+=S.VAL[b.k]; eq(s.sum,sum); eq(s.open(k),null,'同じ袋は1回だけ'); } });
    if(r<2) eq(s.next(),true); }
  eq(s.over,'all'); eq(s.sum,full); eq(s.take(),false); eq(s.next(),false); }
assert(near>.1,'動いている袋どうしの間 '+near); assert(jump<.06,'飛ばない '+jump);
{ const s=S.make(0,rnd); s.step(99); eq(s.take(),false,'開ける前はもらえない'); const a=s.bags.findIndex(b=>b.k>=0), b=s.bags.findIndex(b=>b.k<0); s.open(a); assert(s.sum>0); eq(s.open(b),'burn'); eq(s.sum,0); eq(s.over,'burn'); eq(s.take(),false); eq(s.next(),false); }
{ const s=S.make(3,rnd,[1,-1,0,-1,0]); assert.deepStrictEqual(s.bags.map(b=>b.k),[1,-1,0,-1,0]); s.step(99); s.open(0); eq(s.take(),true); eq(s.sum,S.VAL[1]); eq(s.open(2),null); }
const all=[0,1,2,3].map(lv=>{ let c=0; for(let i=0;i<1500;i++) if(play(lv,SK['ふつう'],[['koge',1],['koge',1],3]).over==='all') c++; return c/15; }); assert(all[0]>0&&all[0]<all[1]&&all[1]<all[2]&&all[2]<all[3],'多く入れるほど全部開けやすい '+all);
console.log('s31 ok  全部で',full,' ふつうの人が3回とも全部開ける見こみ 100〜400:',all.map(x=>x.toFixed(0)+'%').join(' '),' 袋の間',near.toFixed(3));
