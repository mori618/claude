/* たい焼きポーカーのルール（画面なし）。ブラウザでは window.PK、node では module.exports
   ジャックス・オア・ベター。5枚 → 残すカードを選ぶ → 1回だけ引きなおす。
   suggest はよく知られた「かんたん戦略」で、画面のおすすめに使う。
   勝ったあとはダブルアップ（次のカードがディーラーより上か下か。当たれば2倍、同じ数は引き分け） */
(function(root){
const PAY=[['ロイヤルストレートフラッシュ',250],['ストレートフラッシュ',50],['フォーカード',25],['フルハウス',9],['フラッシュ',6],['ストレート',4],['スリーカード',3],['ツーペア',2],['ジャックス・オア・ベター',1]];
const hi=r=>r===1||r>=11; // J・Q・K・A
const rv=r=>r===1?14:r;   // Aを一番強く
function counts(cs){ const c={}; cs.forEach(x=>c[x.r]=(c[x.r]||0)+1); return c; }
function evalHand(cs){
  const r=cs.map(c=>c.r).sort((a,b)=>a-b), s=new Set(cs.map(c=>c.s)).size===1;
  const cnt=counts(cs); const v=Object.values(cnt).sort((a,b)=>b-a);
  const uniq=Object.keys(cnt).length===5, royal=uniq&&r.join()==='1,10,11,12,13';
  const str=uniq&&(r[4]-r[0]===4||royal);
  if(s&&royal) return 0; if(s&&str) return 1; if(v[0]===4) return 2; if(v[0]===3&&v[1]===2) return 3;
  if(s) return 4; if(str) return 5; if(v[0]===3) return 6; if(v[0]===2&&v[1]===2) return 7;
  if(v[0]===2){ const p=+Object.keys(cnt).find(k=>cnt[k]===2); if(hi(p)) return 8; }
  return -1;
}
// 5枚のうち idx のカードが「同じマークでストレートになれる」か（足りない枚数 need で判定）
function straightable(rs,need){ const vals=[...new Set(rs.map(rv))]; if(vals.length!==rs.length) return false;
  const lows=vals.map(v=>v===14?1:v);
  const ok=a=>Math.max(...a)-Math.min(...a)<=4; return ok(vals)||(vals.includes(14)&&ok(lows)); }
function subsets(n,k){ const out=[]; const f=(s,a)=>{ if(a.length===k){ out.push(a); return; } for(let i=s;i<n;i++) f(i+1,[...a,i]); }; f(0,[]); return out; }
function suggest(hand){
  const r=evalHand(hand), cnt=counts(hand), H=i=>hand.map((_,j)=>i.includes(j));
  const all=[0,1,2,3,4];
  if(r>=0&&r<=2) return H(r===2?all.filter(i=>cnt[hand[i].r]===4):all);
  const suitedRoyal=k=>subsets(5,k).find(ix=>new Set(ix.map(i=>hand[i].s)).size===1&&ix.every(i=>hand[i].r===1||hand[i].r>=10));
  const sf=k=>subsets(5,k).find(ix=>new Set(ix.map(i=>hand[i].s)).size===1&&straightable(ix.map(i=>hand[i].r),5-k));
  let x;
  if((x=suitedRoyal(4))) return H(x);
  if(r>=3&&r<=5) return H(all);
  if(r===6) return H(all.filter(i=>cnt[hand[i].r]===3));
  if((x=sf(4))) return H(x);
  if(r===7) return H(all.filter(i=>cnt[hand[i].r]===2));
  if(r===8) return H(all.filter(i=>cnt[hand[i].r]===2));
  if((x=suitedRoyal(3))) return H(x);
  const fl=[0,1,2,3].map(s=>all.filter(i=>hand[i].s===s)).find(a=>a.length===4); if(fl) return H(fl);
  const lp=all.filter(i=>cnt[hand[i].r]===2); if(lp.length) return H(lp);
  // 4枚の両側が開いたストレート
  const out4=subsets(5,4).find(ix=>{ const v=ix.map(i=>rv(hand[i].r)).sort((a,b)=>a-b); return new Set(v).size===4&&v[3]-v[0]===3&&v[0]>=2&&v[3]<=13; });
  if(out4) return H(out4);
  const his=all.filter(i=>hi(hand[i].r));
  const sh2=subsets(5,2).find(ix=>ix.every(i=>hi(hand[i].r))&&hand[ix[0]].s===hand[ix[1]].s); if(sh2) return H(sh2);
  if((x=sf(3))) return H(x);
  if(his.length>=2){ const two=his.slice().sort((a,b)=>rv(hand[a].r)-rv(hand[b].r)).slice(0,2); return H(two); }
  const t=subsets(5,2).find(ix=>hand[ix[0]].s===hand[ix[1]].s&&ix.some(i=>hand[i].r===10)&&ix.some(i=>[11,12,13].includes(hand[i].r))); if(t) return H(t);
  if(his.length===1) return H(his);
  return H([]);
}
// あと1枚で何になるか（引く前のひとこと用）。なければ null
function chase(hand,held){ const k=held.filter(Boolean).length; if(k!==4) return null; const c=hand.filter((_,i)=>held[i]);
  if(new Set(c.map(x=>x.s)).size===1) return straightable(c.map(x=>x.r),1)?'ストレートフラッシュ':'フラッシュ';
  if(straightable(c.map(x=>x.r),1)) return 'ストレート';
  const v=Object.values(counts(c)); if(v.includes(3)) return 'フォーカード'; if(v.filter(x=>x===2).length===2) return 'フルハウス'; return null; }
// ダブルアップ：dealer と next をくらべる。guess は 'hi' か 'lo'。'win' / 'lose' / 'push'
function double(dealer,next,guess){ const a=rv(dealer.r), b=rv(next.r); if(a===b) return 'push'; return (b>a)===(guess==='hi')?'win':'lose'; }
const api={PAY,hi,rv,evalHand,suggest,chase,double};
if(typeof module!=='undefined') module.exports=api; else root.PK=api;
})(this);
