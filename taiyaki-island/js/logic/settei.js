/* ストップスロット4台の設定と、設定を変える人（画面なし）。ブラウザでは window.SETTEI、node では module.exports
   2026-12-29 森さん「同じスロットもなん台かあって、設定が違う」「何かのきっかけで設定変わったり」→ きっかけは店の人の見回り（案C）。
   「店長だけじゃなくて店員も設定変えたりしてる」「店長は大きめに設定する可能性高い」→ 店員はこまめに、店長はたまに来て高い設定が多い。
   - 回数は、島のどの台でも遊ぶたびに1進む。待っているだけでは来ない。遊んでいる台は開けない
   - 上がったか下がったかは画面に出さない。だれが、何回前に開けたかだけを出す
   - 乱数の続きも保存するので、開き直しても同じ結果になる（引き直せない） */
(function(root){
const SEATS=4, LOW=0, MID=1, HIGH=2;
const WHO={c:{name:'店員',imgs:['t29','t31'],odds:[42,44,14],every:[10,16]},b:{name:'店長',imgs:['t30'],odds:[15,37,48],every:[38,56]}};
// 店員は緑のたい焼きが交代で来る（森さん「店員さんは緑のたい焼き達で統一」）。次に来る番の回数で顔が決まる
const face=(k,n)=>WHO[k].imgs[Math.floor(n)%WHO[k].imgs.length];
const LATE=4; // 番が来てから、店内にいなければ、この回数だけ待って目の届かない所で開ける
const rnd=s=>{ s.seed=(s.seed+0x6D2B79F5)|0; let t=Math.imul(s.seed^s.seed>>>15,1|s.seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const int=(s,a,b)=>a+Math.floor(rnd(s)*(b-a+1));
function fresh(seed){ const s={v:1,seed:seed|0,n:0,m:[],q:{},due:[]}; const a=[LOW,MID,MID,HIGH]; for(let i=3;i>0;i--){ const j=int(s,0,i); [a[i],a[j]]=[a[j],a[i]]; } s.m=a.map(x=>({s:x})); for(const k in WHO) s.q[k]=int(s,...WHO[k].every); return s; }
const ok=s=>!!(s&&s.v===1&&Array.isArray(s.m)&&s.m.length===SEATS&&s.q&&Array.isArray(s.due)&&s.m.every(x=>x.s>=0&&x.s<=2));
// 台を開ける。seat: いま遊んでいる台（0〜3、いなければ -1）。開けた台の番号を返す
function visit(s,who,seat){ const c=[0,1,2,3].filter(i=>i!==seat&&i!==s.lastOpen); const i=c[int(s,0,c.length-1)], r=rnd(s)*100, o=WHO[who].odds; s.m[i]={s:r<o[0]?LOW:r<o[0]+o[1]?MID:HIGH,by:who,at:Math.floor(s.n)}; s.lastOpen=i; return i; }
// 遊ぶたびに呼ぶ。w は進む量。番が来た人は due に入り、店内にいれば画面が take で開け、いなければ LATE 回あとに開ける
function play(s,seat=-1,w=1){ s.n+=w; for(const k in WHO) if(s.n>=s.q[k]&&!s.due.some(d=>d.k===k)) s.due.push({k,at:s.n}); const done=[]; for(const d of s.due.slice()) if(s.n>=d.at+LATE) done.push(take(s,d.k,seat)); return done; }
function take(s,k,seat=-1){ s.due=s.due.filter(d=>d.k!==k); const img=face(k,s.q[k]); s.q[k]=s.n+int(s,...WHO[k].every); const i=visit(s,k,seat); s.m[i].img=img; return {k,i,img}; }
const ago=(s,i)=>s.m[i].by?{who:WHO[s.m[i].by],img:WHO[s.m[i].by].imgs.includes(s.m[i].img)?s.m[i].img:face(s.m[i].by,s.m[i].at),n:Math.max(0,Math.floor(s.n)-s.m[i].at)}:null;
const api={SEATS,WHO,LATE,fresh,ok,play,take,visit,ago,face};
if(typeof module!=='undefined') module.exports=api; else root.SETTEI=api;
})(this);
