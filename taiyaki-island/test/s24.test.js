// S24 空中配達: 落ちてくる物の数・よけられること・受けた額・届ける・入れた額で変わるのは速さだけ
const S=require('../js/logic/s24.js'), {play,SK}=require('./s24people.js'), assert=require('assert'); const eq=assert.strictEqual;
[100,200,300,400].forEach((b,i)=>eq(S.lv(b),i)); assert(S.SPD.every((v,i)=>!i||v<S.SPD[i-1]));
let sd=7; const rnd=()=>((sd=(sd*16807)%2147483647)/2147483647);
const good={}; for(let i=0;i<400;i++){ const c=S.course(rnd); assert(c.every((o,k)=>o.x>.04&&o.x<.96&&(!k||o.t>=c[k-1].t))); const g=[0,1,2].map(k=>c.filter(o=>o.k===k).length).join(); good[g]=1;
  // 正しい所へ動けば、こげたのを受けずに最後まで行ける（いちばん速い100でも）
  const s=S.make(0,rnd), ts=[...new Set(s.items.map(o=>o.t))]; for(const t of ts){ const now=s.items.filter(o=>o.t===t), a=now.filter(o=>o.k>=0).sort((p,q)=>q.k-p.k)[0], to=a?a.x:now[0].x+(now[0].x>.5?-.13:.13); while(!s.over&&s.t<t) s.step(.01,to); }
  eq(s.over,'all'); }
eq(Object.keys(good).length,1,'たい焼きの数は毎回同じ'); console.log('  1回に降るたい焼き（ふつう・さくら・抹茶）',Object.keys(good)[0]);
{ const s=S.make(0,rnd); eq(s.deliver(),false); s.items=[{t:.1,x:.5,k:2,st:0},{t:.2,x:.5+S.IN+.01,k:1,st:0},{t:.3,x:.5+S.HIT+.005,k:-1,st:0},{t:.5,x:.5,k:-1,st:0}]; for(let i=0;i<35;i++) s.step(.01,.5); eq(s.sum,S.VAL[2]); eq(s.got,1); eq(s.over,null); const c=JSON.parse(JSON.stringify(s.items)); for(let i=0;i<30;i++) s.step(.01,.5); eq(s.over,'burn'); eq(s.sum,0); eq(s.deliver(),false); }
{ const s=S.make(3,rnd); s.items=[{t:.1,x:.5,k:0,st:0},{t:9,x:.5,k:0,st:0}]; while(!s.sum) s.step(.01,.5); eq(s.deliver(),true); eq(s.over,'stop'); eq(s.sum,S.VAL[0]); }
const all=[0,1,2,3].map(lv=>{ let c=0; for(let i=0;i<800;i++) if(play(lv,SK['ふつう'],9e9).over==='all') c++; return c/8; }); assert(all[0]>.5,'100でも受けきれる'); assert(all[0]<all[1]&&all[1]<all[2]&&all[2]<all[3],'多く入れるほど受けきりやすい');
console.log('s24 ok  ふつうの人が最後まで受けきる見こみ 100〜400:',all.map(x=>x.toFixed(0)+'%').join(' '));
