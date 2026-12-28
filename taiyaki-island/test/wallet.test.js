// 島の財布（統合仕様書2.3 第01・02・09章の受け入れ例）
const fs=require('fs'), vm=require('vm'), assert=require('assert');
function boot(store={},host,search=''){
  const ls={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v);}};
  const ctx={localStorage:ls,location:{search,hostname:host},document:{querySelector:()=>null,createElement:()=>({content:{}})},
    performance:{now:()=>0},requestAnimationFrame:()=>{},setTimeout,addEventListener:()=>{},window:{},console,Math,JSON,Date,Number,URLSearchParams,Promise};
  vm.createContext(ctx);
  const src=fs.readFileSync(__dirname+'/../js/core.js','utf8')+'\n'+fs.readFileSync(__dirname+'/../js/shell.js','utf8')
    +'\n;globalThis.__={TI,W,pay,gain,setAnko,drawWallet,topUp};';
  vm.runInContext(src.replace(/function drawWallet\(\)\{/,'function drawWallet(){return;'),ctx);
  ctx.__.TI.load(); return {...ctx.__,store};
}
// 新しいセーブは1,300
let g=boot(); assert.strictEqual(g.TI.S.hand,1300); assert.strictEqual(g.TI.S.bank,0); assert.strictEqual(g.TI.S.jp,500);
// 1,300 → S11 に150 → 175受け取り → 1,000預ける → 手持ち325・銀行1,000 → L03 BET100負け → 225
assert(g.TI.begin('S11',150)); assert.strictEqual(g.TI.S.hand,1150);
assert.strictEqual(g.TI.begin('S41',50),false,'精算前に別の台は始められない');
g.TI.finish('S11',150,175,{skill:true,sec:20}); assert.strictEqual(g.TI.S.hand,1325);
assert(g.W.deposit(1000)); assert.strictEqual(g.TI.S.hand,325); assert.strictEqual(g.TI.S.bank,1000);
assert(g.TI.begin('L03',100)); g.TI.finish('L03',100,0); assert.strictEqual(g.TI.S.hand,225);
assert.strictEqual(g.W.withdraw(2000),false); assert.strictEqual(g.W.deposit(226),false);
assert.strictEqual(g.TI.S.life.all.in,250); assert.strictEqual(g.TI.S.life.all.out,175);
assert.strictEqual(g.TI.S.life['m:S11'].ok,1);
// 保存し直しても同じ
let g2=boot(g.store); assert.strictEqual(g2.TI.S.hand,225); assert.strictEqual(g2.TI.S.bank,1000);
// 旧島1,237 → 1,237（1回だけ、退避コピーあり、初期配布なし）
let g3=boot({'taiyakiIsland.v1':JSON.stringify({anko:1237,rec:{x:1}})});
assert.strictEqual(g3.TI.S.hand,1237); assert(g3.store['taiyakiIsland.v1.backup']); assert.strictEqual(g3.TI.S.migrated,true);
g3.setAnko(500); let g4=boot(g3.store); assert.strictEqual(g4.TI.S.hand,500,'移行は1回だけ');
// 公開中の無印・2のセーブには触らない
assert(!Object.keys(g4.store).some(k=>/taiyakiSlot/.test(k)));
// 銀・金の抽選
assert.strictEqual(g.TI.silverGold(94),'normal'); assert.strictEqual(g.TI.silverGold(95),'silver'); assert.strictEqual(g.TI.silverGold(99),'gold');
// 収支帳は100件まで
for(let i=0;i<120;i++){ g.TI.begin('S01',50); g.TI.finish('S01',50,0); } assert.strictEqual(g.TI.S.ledger.length,100);
// 確認用のアドレスだけ、手持ちを1,000,000まで足す。公開したアドレスでは足さない
for(const host of ['yurand.com','www.yurand.com','pokename-maker.pages.dev','mori618.github.io','xpreview-a.example','',undefined]){ const p=boot({},host); p.topUp(); assert.strictEqual(p.TI.S.hand,1300,`公開版で増えた ${host}`); }
{ const host='preview-taiyaki-island.pokename-maker.pages.dev', p=boot({},host); p.TI.S.rec.x=5; p.TI.S.bank=70; p.TI.S.pend={id:'L07',bet:50}; p.setAnko(240); p.topUp();
  assert.strictEqual(p.TI.S.hand,1000000); assert.strictEqual(p.TI.S.rec.x,5); assert.strictEqual(p.TI.S.bank,70); assert.strictEqual(p.TI.S.pend.bet,50);
  p.setAnko(1500000); p.topUp(); assert.strictEqual(p.TI.S.hand,1500000,'多いときは減らさない');
  const n=boot({},host,'?m=C05&anko=640'); n.setAnko(640); n.topUp(); assert.strictEqual(n.TI.S.hand,640); }
console.log('wallet ok');
