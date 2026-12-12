const PB=require('../js/logic/pachinko.js'), A=require('assert');
// 液晶の絵：当たりは3つそろい、リーチは2つそろい、はずれはそろわない
for(let i=0;i<20000;i++){ const r=PB.lotto(i%3===0); const [a,b,c]=r.res;
  if(r.win) A.ok(a===b&&b===c); else if(r.reach!=='none') A.ok(a===b&&c!==a); else A.ok(a!==b);
  if(!r.win) A.equal(r.goHot,false); }
// スーパーリーチの当たる割合（信頼度）
const sp=PB.REACH.win.super*PB.P_JACK/(PB.REACH.win.super*PB.P_JACK+PB.REACH.lose.super*(1-PB.P_JACK));
console.log(`スーパーリーチの当たり ${(sp*100).toFixed(0)}% / ノーマルリーチ ${(PB.REACH.win.normal*PB.P_JACK/(PB.REACH.win.normal*PB.P_JACK+PB.REACH.lose.normal*(1-PB.P_JACK))*100).toFixed(0)}%`);
// 強さごとのポケットの入りやすさ（玉の動き）
function pockets(s,n){ const c={heso:0,L:0,R:0,out:0}; for(let i=0;i<n;i++){ const b=PB.launch(s); let r=null; for(let k=0;k<6000&&!r;k++) r=PB.step(b,1/240); c[r||'out']++; } for(const k in c) c[k]/=n; return c; }
const rates={}; for(const s of [0,.3,.6,1]){ rates[s]=pockets(s,s===.3?12000:4000); }
console.log(Object.entries(rates).map(([s,c])=>`強さ${s} へそ${(c.heso*100).toFixed(1)}%`).join(' / '));
// 打ち続けたときの払い戻し（0.19秒に1玉、へその保留は4つまで、抽選は1つずつ時間がかかる）
function run(rate,sec){
  let t=0,shot=0,got=0,stock=0,busyTill=0,hot=false,jacks=0,chains=[],chain=0;
  const lot=()=>{ const r=PB.lotto(hot); let d=hot&&r.reach==='none'&&!r.win?PB.DUR.hotNone:PB.DUR[r.reach];
    if(r.win){ got+=PB.JACK; d+=PB.DUR.jack; jacks++; chain++; hot=r.goHot; if(!hot){ chains.push(chain); chain=0; } }
    busyTill=t+d; };
  while(t<sec){ t+=.19; shot++;
    const x=Math.random(); let p=rate.heso;
    if(x<p){ got+=PB.POCKPAY.heso; if(stock<PB.STOCK) stock++; }
    else if(x<p+rate.L){ got+=PB.POCKPAY.L; } else if(x<p+rate.L+rate.R){ got+=PB.POCKPAY.R; }
    if(t>=busyTill&&stock>0){ stock--; lot(); } }
  return {rtp:got/shot,jacks,avgChain:chains.reduce((a,b)=>a+b,0)/Math.max(1,chains.length)};
}
const best=run(rates[.3],1500000), worst=run(rates[1],1500000);
console.log(`ねらいどころ ${(best.rtp*100).toFixed(1)}% 平均連チャン${best.avgChain.toFixed(2)} / はずれた強さ ${(worst.rtp*100).toFixed(1)}%`);
A.ok(best.rtp>.93&&best.rtp<1,'ねらいどころの戻り'); A.ok(worst.rtp<best.rtp,'強さで差がつく');
console.log('ok');
