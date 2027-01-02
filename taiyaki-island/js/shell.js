/* たい焼きアイランド 島のしくみ（統合仕様書2.3 第01・02章）
   財布（手持ち・銀行）、収支帳、島マップ、絞り込み、お気に入り、開店準備、台の結果画面。
   台は TI.add({id,area,no,name,sec,kind,prices,maxPay,desc,mount,unmount,busy}) で登録する。
   kind: 'skill'（腕試し）/'luck'（運試し）。maxPay: 数字か '変動' */
'use strict';

/* ===== 財布と収支 ===== */
const W={
  total(){ return TI.S.hand+TI.S.bank; },
  deposit(n){ n=Math.floor(n); if(n<=0||n>TI.S.hand) return false; TI.S.bank+=n; setAnko(TI.S.hand-n); drawWallet(); return true; },
  withdraw(n){ n=Math.floor(n); if(n<=0||n>TI.S.bank) return false; TI.S.bank-=n; setAnko(TI.S.hand+n); drawWallet(); return true; },
};
/* 台で遊ぶ前に投入額を引く。足りなければ false。精算までは別の台へ移れない */
TI.begin=function(id,bet){
  if(TI.S.pend) return false;
  if(!pay(bet)) return false;
  TI.S.pend={id,bet,t:Date.now()}; TI.save(); return true;
};
/* 精算。pay は元手込みの総払出。記録してから払う */
TI.finish=function(id,bet,payout,o={}){
  payout=Math.max(0,Math.floor(payout));
  const m=TI.machines.find(x=>x.id===id)||{area:'?'};
  const e={t:Date.now(),id,a:m.area,bet,pay:payout,sec:o.sec||0};
  if(o.skill!=null) e.ok=o.skill?1:0;
  TI.S.ledger.unshift(e); if(TI.S.ledger.length>100) TI.S.ledger.length=100;
  const L=TI.S.life; for(const k of ['all','a:'+m.area,'m:'+id]){ const x=L[k]=L[k]||{n:0,in:0,out:0,sec:0,ok:0,tries:0}; x.n++; x.in+=bet; x.out+=payout; x.sec+=e.sec; if(e.ok!=null){ x.tries++; x.ok+=e.ok; } }
  TI.S.played[id]=(TI.S.played[id]||0)+1;
  TI.S.recent=[id,...TI.S.recent.filter(x=>x!==id)].slice(0,5);
  TI.S.pend=null; TI.save();
  if(payout>0) gain(payout); else setAnko(TI.S.hand,false); // はずれのとき、増えていないのに手持ちの枠をはずませない
  return e;
};
/* プッシャーのように1投ずつ払う台。続けて遊ぶあいだは記録帳の1行にまとめる */
TI.tally=function(id,bet,payout){
  const m=TI.machines.find(x=>x.id===id)||{area:'?'}; const top=TI.S.ledger[0];
  if(top&&top.id===id&&top.open&&Date.now()-top.t<30*60e3){ top.bet+=bet; top.pay+=payout; }
  else { TI.S.ledger.unshift({t:Date.now(),id,a:m.area,bet,pay:payout,sec:0,open:1}); if(TI.S.ledger.length>100) TI.S.ledger.length=100; }
  const L=TI.S.life; for(const k of ['all','a:'+m.area,'m:'+id]){ const x=L[k]=L[k]||{n:0,in:0,out:0,sec:0,ok:0,tries:0}; if(bet) x.n++; x.in+=bet; x.out+=payout; }
  if(bet){ TI.S.played[id]=(TI.S.played[id]||0)+1; if(TI.S.recent[0]!==id) TI.S.recent=[id,...TI.S.recent.filter(x=>x!==id)].slice(0,5); }
  TI.save();
};
/* 記録帳の続けて遊んだ行をしめる（台を離れたとき） */
TI.closeTally=function(id){ const top=TI.S.ledger[0]; if(top&&top.id===id&&top.open){ delete top.open; TI.save(); } };
/* 精算のあとで差額だけを同じプレイに1回足す（勝ち分だけで延長、通常賞の挑戦） */
TI.adjust=function(id,diff){
  const e=TI.S.ledger.find(x=>x.id===id); if(!e) return; e.pay+=diff;
  const m=TI.machines.find(x=>x.id===id)||{area:'?'}; for(const k of ['all','a:'+m.area,'m:'+id]){ const x=TI.S.life[k]; if(x) x.out+=diff; }
  TI.save(); if(diff>0) gain(diff); else if(diff<0) setAnko(TI.S.hand+diff);
};
/* 成功後の銀・金（第03章）。0〜94 通常、95〜98 銀（2倍）、99 金（5倍） */
TI.silverGold=(r=ri(100))=>r>=99?'gold':r>=95?'silver':'normal';

/* ===== 終わったときの演出（12-25 森さん「演出でカバーできるでしょ 文字あんな出さなくても」） =====
   台の画面の上に、当たりはもらったあんこの数、外れはしょんぼりのたい焼きを短く出し、そのまま次を遊べる状態に戻す。
   出ている間は台を押せない（again で盤面を戻すので、その前に次のゲームが始まらないように）。タップで飛ばせる。 */
// 札（当たり）やしょんぼりのたい焼き（外れ）を、scr と同じ位置・大きさでページのいちばん上の層に出す。
// 札は紙吹雪（#fx）や「あたり！」の帯より必ず手前に出す（12-25 札の「あ」に飛ぶたい焼きが重なった）
function endFx(scr,pay){
  const win=pay>0;
  // 当たりは明るい札に王冠のたい焼きと「あんこ +数」（12-25 森さん「数字だけだと味気ない」→「案3 たい焼きと「あんこ」の札」）
  const fx=h(`<div class="endFx ${win?'win':'lose'}">${win?`<div class="endCard"><img src="${IMG('t03')}"><b><small>あんこ</small>+${fmt(pay)}</b></div>`:`<img src="${IMG('t15')}">`}</div>`);
  const r=scr.getBoundingClientRect();
  Object.assign(fx.style,{position:'fixed',inset:'auto',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',borderRadius:getComputedStyle(scr).borderRadius});
  document.body.appendChild(fx);
  // 桁の多い額で札が台の幅からはみ出すときは、入るまで小さくする
  const c=fx.firstElementChild, w=win?c.offsetWidth:0; if(w>r.width-8) c.style.zoom=(r.width-8)/w;
  return fx;
}
TI.result=function(st,{pay,again}){
  const win=pay>0, scr=st.querySelector('.screen')||st;
  const fx=endFx(scr,pay);
  const block=h(`<div class="endBlock"></div>`);
  st.appendChild(block);
  if(win){ const p=centerOf(fx.querySelector('b')); burst(p.x,p.y,pay>=1000?14:8); }
  let done=false;
  // 札が出ている間にほかの台へ移ると、同じ #stage に次の台が入る。前の台の again を次の台に当てない（12-27）
  const root=st.firstElementChild;
  const end=()=>{ if(done) return; done=true; fx.remove(); block.remove(); if(st.isConnected&&(!root||root.isConnected)) again&&again(); };
  block.onpointerdown=e=>{ e.preventDefault(); end(); };
  setTimeout(end,win?1600:1000);
};

/* ===== 上の帯 ===== */
function drawWallet(){
  const b=$('#bankV'); if(b) b.textContent=fmt(TI.S.bank);
  const j=$('#jpV'); if(j) j.textContent=fmt(TI.S.jp*10);
}

/* ===== 島マップ ===== */
const FILTERS=[['now','今遊べる'],['skill','腕試し'],['luck','運試し'],['short','30秒以内'],['new','未体験']];
let mapArea='all', mapF=new Set();
function minPrice(m){ return m.prices?.length?Math.min(...m.prices):0; }
function pass(m){
  for(const f of mapF){
    if(f==='now'&&minPrice(m)>TI.S.hand) return false;
    if(f==='skill'&&m.kind!=='skill') return false;
    if(f==='luck'&&m.kind!=='luck') return false;
    if(f==='short'&&!(m.sec<=30)) return false;
    if(f==='new'&&TI.S.played[m.id]) return false;
  }
  return mapArea==='all'||m.area===mapArea;
}
function priceTxt(m){ const p=m.prices||[]; if(!p.length) return ''; return p.length===1?fmt(p[0]):`${fmt(p[0])}〜${fmt(p[p.length-1])}`; }
// ストップスロットは4台。seat は台の番号で、開けた店の人も出す（3Dの店内が出せない端末でも選べるように）
function cards(m){ return m.id==='L07'?[1,2,3,4].map(n=>cardHTML(m,n)).join(''):cardHTML(m); }
function cardHTML(m,seat){
  const fav=TI.S.fav.includes(m.id), pend=TI.S.pend?.id===m.id;
  return `<div class="mCard ${TI.AREAS[m.area].theme}" data-id="${m.id}"${seat?` data-seat="${seat}"`:''}>
    <img src="${IMG(m.img||TI.AREAS[m.area].img)}"><div class="mi">
    <div class="mn"><span class="no">${m.no||''}</span>${m.name}${seat?' '+seat:''}</div>
    <div class="mt"><span>${priceTxt(m)||0}あんこ</span><span>${m.sec?'約'+m.sec+'秒':''}</span><span class="${m.kind}">${m.kind==='skill'?'腕試し':'運試し'}</span></div>
    <div class="mm">${pend?'<b>前回の続き</b>':'最大 '+(typeof m.maxPay==='number'?fmt(m.maxPay):m.maxPay||'変動')}${TI.S.played[m.id]?'':'<i>未体験</i>'}${seat?opened(seat):''}</div></div>
    <button class="star ${fav?'on':''}" data-star aria-label="お気に入り"><svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z"/></svg></button></div>`;
}
/* 島へ戻る先。3Dの店内（js/v2/floor3d.js）。使えない端末では今までの一覧を出す */
let no3d=false;
function goFloor(){
  if(TI.cur?.busy?.()) return;
  if(no3d||!window.Floor3D||!floorOK()) return renderIsland();
  if(typeof refundCredit==='function') refundCredit();
  TI.cur?.unmount?.(); TI.cur=null; TI.area=null; document.body.dataset.area=''; document.body.dataset.view='floor';
  const st=$('#stage'); st.innerHTML=''; st.classList.remove('slideL','slideR'); document.querySelectorAll('.endFx').forEach(e=>e.remove()); topUp(); checkBroke();
  Floor3D.show(st).catch(e=>{ console.warn(e&&e.stack||e); no3d=true; if(document.body.dataset.view==='floor') renderIsland(); });
}
let glOK=null; function floorOK(){ if(glOK!==null) return glOK; return glOK=testGL(); }
function testGL(){ try{ const g=document.createElement('canvas').getContext('webgl2'); if(!g) return false; g.getExtension('WEBGL_lose_context')?.loseContext(); return true; }catch(e){ return false; } }
function opened(n){ const a=SETTEI.ago(TI.set7(),n-1); return a?`<i>${a.who.name}が開けた ${a.n?a.n+'回前':'たった今'}</i>`:''; }
function renderIsland(tab){ window.Floor3D?.hide();
  if(TI.cur?.busy?.()) return;
  if(typeof refundCredit==='function') refundCredit();
  TI.cur?.unmount?.(); TI.cur=null; TI.area=null; document.body.dataset.area=''; document.body.dataset.view='list';
  $('#nav').style.display='none'; $('#homeBtn').style.visibility='hidden';
  const st=$('#stage'); st.innerHTML=''; topUp();
  if(tab==='fav') return renderFav(st);
  const ms=TI.machines.filter(pass);
  const wrap=h(`<div id="island">
    <div class="isTitle"><img src="${IMG('t02')}">たい焼きアイランド<img src="${IMG('t02')}"></div>
    <div class="jpBar">共通ジャックポット <b>${fmt(TI.S.jp*10)}</b></div>
    <div class="aTabs"><button data-a="all" class="${mapArea==='all'?'on':''}">すべて</button>${Object.entries(TI.AREAS).map(([k,a])=>`<button data-a="${k}" class="${mapArea===k?'on':''}">${a.name}</button>`).join('')}</div>
    <div class="fTabs">${FILTERS.map(([k,n])=>`<button data-f="${k}" class="${mapF.has(k)?'on':''}">${n}</button>`).join('')}</div>
    ${TI.S.recent.length&&mapArea==='all'&&!mapF.size?`<div class="sec">最近の台</div><div class="recent">${TI.S.recent.map(id=>TI.machines.find(m=>m.id===id)).filter(Boolean).map(m=>`<button data-go="${m.id}"><img src="${IMG(m.img||TI.AREAS[m.area].img)}">${m.name}</button>`).join('')}</div>`:''}
    <div class="list"></div></div>`);
  const list=wrap.querySelector('.list');
  for(const [k,a] of Object.entries(TI.AREAS)){
    const am=ms.filter(m=>m.area===k); if(!am.length) continue;
    list.appendChild(h(`<div class="sec ${a.theme}"><b>${a.name}</b><span>${a.sub}　${a.desc}</span></div>`));
    am.forEach(m=>list.insertAdjacentHTML('beforeend',cards(m)));
  }
  if(!ms.length) list.appendChild(h(`<div class="empty">条件に合う台がありません</div>`));
  wrap.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{ Snd.click(); mapArea=b.dataset.a; renderIsland(); });
  wrap.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{ Snd.click(); const f=b.dataset.f; mapF.has(f)?mapF.delete(f):mapF.add(f); renderIsland(); });
  wrap.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>openMachine(b.dataset.go));
  bindCards(wrap);
  st.appendChild(wrap); st.scrollTop=0;
  checkBroke();
}
function bindCards(root){
  root.querySelectorAll('.mCard').forEach(c=>{
    c.onclick=e=>{ if(e.target.closest('[data-star]')) return; if(c.dataset.seat&&!TI.S.pend) TI.S.seat7=+c.dataset.seat; openMachine(c.dataset.id); };
    c.querySelector('[data-star]').onclick=()=>{ Snd.click(); const id=c.dataset.id, f=TI.S.fav;
      if(f.includes(id)) f.splice(f.indexOf(id),1); else { if(f.length>=8){ banner('お気に入りは8台まで','small'); return; } f.push(id); }
      TI.save(); document.querySelectorAll(`.mCard[data-id="${id}"] [data-star]`).forEach(b=>b.classList.toggle('on',f.includes(id))); };
  });
}
function renderFav(st){
  document.body.dataset.view='fav';
  const w=h(`<div id="island"><div class="isTitle small">お気に入り</div><div class="favNote">8台まで。上下の矢印で並べかえ</div><div class="list"></div></div>`);
  const list=w.querySelector('.list');
  const f=TI.S.fav.map(id=>TI.machines.find(m=>m.id===id)).filter(Boolean);
  if(!f.length) list.appendChild(h(`<div class="empty">台のカードの星を押すと、ここに並びます</div>`));
  f.forEach((m,i)=>{ const row=h(`<div class="favRow">${cardHTML(m)}<div class="ud"><button data-u ${i?'':'disabled'}>上</button><button data-d ${i<f.length-1?'':'disabled'}>下</button></div></div>`);
    row.querySelector('[data-u]').onclick=()=>{ const a=TI.S.fav; [a[i-1],a[i]]=[a[i],a[i-1]]; TI.save(); renderIsland('fav'); };
    row.querySelector('[data-d]').onclick=()=>{ const a=TI.S.fav; [a[i+1],a[i]]=[a[i],a[i+1]]; TI.save(); renderIsland('fav'); };
    list.appendChild(row); });
  bindCards(w); st.appendChild(w);
}

/* ===== 台を開く ===== */
function areaMachines(a){ return TI.machines.filter(m=>m.area===a); }
function openMachine(id,dir=0){
  const m=TI.machines.find(x=>x.id===id); if(!m) return;
  if(TI.S.pend&&TI.S.pend.id!==id){ const p=TI.machines.find(x=>x.id===TI.S.pend.id);
    ask({title:'精算がまだの台があります',body:`${p?p.name:'前の台'}の続きを先に終えてください`,face:'t14',buttons:[{label:'その台へ',value:1},{label:'とじる',value:0,cls:'dark'}]}).then(v=>{ if(v&&p) openMachine(p.id); });
    return; }
  const ms=areaMachines(m.area), idx=ms.indexOf(m);
  if(TI.cur?.busy?.()) return;
  Snd.init(); Snd.click();
  if(TI.S.cr&&TI.S.cr.id!==id&&typeof refundCredit==='function') refundCredit();
  if(window.Floor3D) m.id==='P01'?Floor3D.drop():Floor3D.hide(); // 真珠の入り江も3Dなので、店内の分のメモリを空けておく
  TI.cur?.unmount?.(); TI.area=m.area; document.body.dataset.area=m.area; document.body.dataset.view='game';
  TI.S.lastIn[m.area]=idx; TI.save(); TI.cur=m;
  $('#nav').style.display=''; $('#homeBtn').style.visibility='';
  $('#mTitle').textContent=m.name+(m.id==='L07'?' '+TI.seat7():''); fitTitle(); $('#mSub').textContent=`${TI.AREAS[m.area].name}　${m.no||''}　${idx+1} / ${ms.length}`;
  $('#dots').innerHTML=ms.map((_,i)=>`<i class="${i===idx?'on':''}"></i>`).join('');
  document.querySelectorAll('.endFx').forEach(e=>e.remove()); // 前の台の札を次の台に残さない
  const st=$('#stage'); st.innerHTML=''; st.scrollTop=0; st.classList.remove('slideL','slideR'); void st.offsetWidth; if(dir) st.classList.add(dir>0?'slideL':'slideR');
  m.mount(st);
  if(minPrice(m)>0&&!m.free?.()) checkBroke(); // あそび場の台はあんこ0でも遊べるので、開店準備を出さない。ストップスロットの無料の回が残っているときも同じ
}
function step(d){ if(!TI.area||TI.cur?.busy?.()||TI.S.pend) return; const ms=areaMachines(TI.area);
  // ストップスロットは、1〜4の台を順に通ってからとなりの台へ
  const n=TI.seat7()+d; if(TI.cur.id==='L07'&&n>=1&&n<=4){ TI.S.seat7=n; openMachine('L07',d); return; }
  const i=(ms.indexOf(TI.cur)+d+ms.length)%ms.length; if(ms[i].id==='L07') TI.S.seat7=d>0?1:4; openMachine(ms[i].id,d); }

/* ===== 銀行 ===== */
function showBank(){
  const a=$('#ask'); a.innerHTML='';
  let v=0;
  const d=h(`<div class="dlg bank"><h2>銀行</h2>
    <div class="bk"><div><small>手持ち</small><b data-h>${fmt(TI.S.hand)}</b></div><div><small>銀行</small><b data-b>${fmt(TI.S.bank)}</b></div></div>
    <div class="amt"><button data-s="-1000">−1000</button><button data-s="-100">−100</button><b data-v>0</b><button data-s="100">＋100</button><button data-s="1000">＋1000</button></div>
    <div class="btns"><button class="pill" data-dep>預ける</button><button class="pill mint" data-wd>引き出す</button></div>
    <p class="bn">手数料なし。銀行のあんこは台で自動では使いません</p>
    <div class="btns"><button class="pill dark" data-x>とじる</button></div></div>`);
  const show=()=>{ d.querySelector('[data-v]').textContent=fmt(v); d.querySelector('[data-h]').textContent=fmt(TI.S.hand); d.querySelector('[data-b]').textContent=fmt(TI.S.bank); };
  d.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{ Snd.click(); v=Math.max(0,v+ +b.dataset.s); show(); });
  d.querySelector('[data-dep]').onclick=()=>{ const n=Math.min(v,TI.S.hand); if(W.deposit(n)){ Snd.coin(); v=0; show(); } };
  d.querySelector('[data-wd]').onclick=()=>{ const n=Math.min(v,TI.S.bank); if(W.withdraw(n)){ Snd.coin(); v=0; show(); } };
  d.querySelector('[data-x]').onclick=()=>{ Snd.click(); a.classList.remove('show'); checkBroke(); };
  a.appendChild(d); a.classList.add('show');
  // はじめて開いたときだけ、手持ちが1,300以上なら1,000預けるのを提案
  if(!TI.S.bankHint&&TI.S.hand>=1300){ TI.S.bankHint=true; TI.save(); v=1000; show();
    d.querySelector('.bn').textContent='1,000あんこを預けてみませんか。残り300あんこで、新作スロットのBET100を3回、または小型の最低額を6回遊べます'; }
}

/* ===== 記録帳（収支帳） ===== */
let ledScope='all';
function showLedger(){
  if(TI.cur?.busy?.()) return; window.Floor3D?.hide();
  TI.cur?.unmount?.(); TI.cur=null; TI.area=null; document.body.dataset.area=''; document.body.dataset.view='led';
  $('#nav').style.display='none'; $('#homeBtn').style.visibility='hidden';
  const st=$('#stage'); st.innerHTML='';
  const life=k=>TI.S.life[k]||{n:0,in:0,out:0,sec:0,ok:0,tries:0};
  const rate=x=>x.in?(x.out/x.in*100).toFixed(1)+'%':'未計測';
  const name=id=>TI.machines.find(m=>m.id===id)?.name||id;
  // なくした台（12-23に削除した小型台など）の行は出さない。番号だけが並んでしまうため
  const rows=TI.S.ledger.filter(e=>(ledScope==='all'||e.a===ledScope)&&TI.machines.some(m=>m.id===e.id));
  const L=life(ledScope==='all'?'all':'a:'+ledScope);
  const played=Object.keys(TI.S.played).filter(id=>TI.machines.some(m=>m.id===id)).length;
  // 島の主は全部の台。ほかは台の数に合わせた割合（台を減らしても届かない段ができないように）
  const N=TI.machines.length, LV=[[N,'島の主'],[Math.round(N*.75),'親方'],[Math.round(N*.5),'名人'],[Math.round(N*.25),'案内人'],[5,'常連'],[0,'見習い']];
  const lv=LV.find(([n])=>played>=n)[1];
  const w=h(`<div id="island" class="ledger"><div class="isTitle small">記録帳</div>
    <div class="lvRow">島レベル <b>${lv}</b>　遊んだ台 ${played} / ${TI.machines.length}</div>
    <div class="aTabs"><button data-s="all" class="${ledScope==='all'?'on':''}">全館</button>${Object.entries(TI.AREAS).map(([k,a])=>`<button data-s="${k}" class="${ledScope===k?'on':''}">${a.name}</button>`).join('')}</div>
    <div class="sum"><div><small>回数</small><b>${fmt(L.n)}</b></div><div><small>投入</small><b>${fmt(L.in)}</b></div><div><small>払出</small><b>${fmt(L.out)}</b></div><div><small>純増</small><b class="${L.out-L.in>=0?'p':'m'}">${L.out-L.in>=0?'＋':'−'}${fmt(Math.abs(L.out-L.in))}</b></div><div><small>還元率</small><b>${rate(L)}</b></div><div><small>技術成功率</small><b>${L.tries?Math.round(L.ok/L.tries*100)+'%':'未計測'}</b></div></div>
    <div class="sec">直近の${rows.length}件（最大100件）</div>
    <div class="led">${rows.map(e=>{ const d=e.pay-e.bet; return `<div><span>${name(e.id)}</span><span>${fmt(e.bet)} → ${fmt(e.pay)}</span><b class="${d>=0?'p':'m'}">${d>0?'＋':d<0?'−':''}${fmt(Math.abs(d))}</b></div>`; }).join('')||'<p class="empty">まだ記録がありません</p>'}</div>
    <p class="bn">銀行への出し入れと開店準備は収支に入りません${TI.S.gift?`（開店準備で受け取った合計 ${fmt(TI.S.gift)}）`:''}</p>
    <p class="bn">バージョン ${VERSION}</p>
  </div>`);
  w.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{ Snd.click(); ledScope=b.dataset.s; showLedger(); });
  st.appendChild(w);
}

/* ===== 開店準備（手持ち＋銀行が10未満、精算待ちなし） ===== */
async function checkBroke(){
  await sleep(300);
  if(TI.S.pend||$('#ask').classList.contains('show')) return;
  if(TI.S.hand>=10) return;
  if(TI.S.bank>0){ const v=await ask({title:'手持ちが少なくなりました',body:`銀行に ${fmt(TI.S.bank)} あんこあります`,face:'t13',buttons:[{label:'銀行を開く',value:1},{label:'あとで',value:0,cls:'dark'}]}); if(v) showBank(); return; }
  openShop();
}
function openShop(){
  // 見本の看板3枚を順に並べると500あんこ。時間制限なし
  const SIGNS=[['t00','たい焼き'],['t02','焼きたて'],['t08','あまあま']];
  const order=[0,1,2], shown=[0,1,2].sort(()=>Math.random()-.5); let got=[];
  const a=$('#ask'); a.innerHTML='';
  const d=h(`<div class="dlg shop"><h2>開店準備</h2><p><span class="nw">見本と同じ順に看板を並べると、</span><span class="nw">500あんこで屋台を開けます</span></p>
    <div class="smp">${order.map(i=>`<div><img src="${IMG(SIGNS[i][0])}"><span>${SIGNS[i][1]}</span></div>`).join('')}</div>
    <div class="slots">${order.map(()=>`<div></div>`).join('')}</div>
    <div class="pool">${shown.map(i=>`<button data-k="${i}"><img src="${IMG(SIGNS[i][0])}"><span>${SIGNS[i][1]}</span></button>`).join('')}</div>
    <div class="btns"><button class="pill dark" data-r>やり直す</button></div></div>`);
  const slots=d.querySelectorAll('.slots div');
  d.querySelectorAll('[data-k]').forEach(b=>b.onclick=async()=>{ if(b.disabled) return; Snd.click(); b.disabled=true; got.push(+b.dataset.k);
    slots[got.length-1].innerHTML=b.innerHTML;
    if(got.length===3){
      if(got.every((k,i)=>k===order[i])){
        if(W.total()>=10||TI.S.pend){ a.classList.remove('show'); return; } // 二重受取を防ぐ
        a.classList.remove('show'); TI.S.gift=(TI.S.gift||0)+500; gain(500); Snd.win();
        // もらった500は、台の結果と同じ札で見せる（文字だけの帯は絵に重なって読みにくかった）
        const fx=endFx($('#stage .screen')||$('#stage'),500), p=centerOf(fx.querySelector('b')); burst(p.x,p.y,8);
        setTimeout(()=>fx.remove(),1600);
      } else { Snd.lose(); d.querySelector('p').textContent='順番がちがいます。やり直してください'; }
    } });
  d.querySelector('[data-r]').onclick=()=>{ Snd.click(); got=[]; slots.forEach(s=>s.innerHTML=''); d.querySelectorAll('[data-k]').forEach(b=>b.disabled=false); };
  a.appendChild(d); a.classList.add('show');
}

/* ===== 確認用ページだけ：手持ちが1,000,000より少なければ1,000,000にする（12-28 森さん「確認ページ あんこ少ない」） =====
   開いたときと島へ戻ったときに呼ぶ。公開したアドレスでは何もしない。?anko=N で額を決めて開いたときも足さない */
const TOPUP=1000000;
function topUp(){
  if(!/^preview-/.test(location.hostname||'')||new URLSearchParams(location.search).get('anko')) return;
  if(TI.S.hand<TOPUP) setAnko(TOPUP,false);
}

/* ===== 起動 ===== */
function boot(){
  TI.load();
  document.body.insertAdjacentHTML('afterbegin',`<div id="bg"></div><div id="bgPattern"></div>`);
  $('#app').innerHTML=`
    <div id="top">
      <button class="iconBtn" id="homeBtn"><svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>島へ</button>
      <div class="box" id="ankoBox"><div class="lb"><img src="${IMG('t00')}">手持ち</div><div class="v" id="ankoV">0</div></div>
      <button class="box sub" id="bankBox"><div class="lb">銀行</div><div class="v" id="bankV">0</div><div class="lb jp">JP <span id="jpV">0</span></div></button>
      <button class="iconBtn" id="sndBtn"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="w" d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12"/></svg></button>
    </div>
    <div id="nav">
      <button class="arrow" id="prevBtn"><svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg></button>
      <div id="navMid"><div id="mTitle"></div><div id="mSub"></div><div id="dots"></div></div>
      <button class="arrow" id="nextBtn"><svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8"/></svg></button>
    </div>
    <div id="stage"></div>
    <div id="bottom"><button data-v="map">店内</button><button data-v="list">一覧</button><button data-v="led">記録帳</button><button data-v="fav">お気に入り</button></div>`;
  // なくした台の精算待ちが残っていたら、入れたあんこを手持ちに戻す（12-23 森さんの指示で小型台を9台削除）
  // お気に入りと最近の台からも外す（お気に入りは8台までなので、見えない台が数に残らないように）
  const live=id=>TI.machines.some(m=>m.id===id); for(const k of ['fav','recent']) if(!TI.S[k].every(live)){ TI.S[k]=TI.S[k].filter(live); TI.save(); }
  if(TI.S.pend&&!live(TI.S.pend.id)){ const p=TI.S.pend; TI.S.hand+=Math.max(p.bet||0,p.res?.pay||0); TI.S.pend=null; TI.save(); }
  if(TI.S.cr&&typeof refundCredit==='function'){ const c=TI.S.cr; TI.S.cr=null; TI.S.hand+=c.v>0?c.v:0; TI.save(); }
  setAnko(TI.S.hand,false); drawWallet();
  $('#homeBtn').onclick=()=>{ if(TI.cur?.busy?.()||TI.S.pend) return; Snd.click(); goFloor(); };
  $('#bankBox').onclick=()=>{ if(TI.cur?.busy?.()||TI.S.pend) return; Snd.click(); showBank(); };
  $('#prevBtn').onclick=()=>step(-1); $('#nextBtn').onclick=()=>step(1);
  $('#bottom').onclick=e=>{ const b=e.target.closest('[data-v]'); if(!b) return; Snd.init(); Snd.click(); b.dataset.v==='led'?showLedger():b.dataset.v==='fav'?renderIsland('fav'):b.dataset.v==='list'?renderIsland():goFloor(); };
  Snd.on=TI.S.snd!==false;
  const sb=$('#sndBtn'); const upd=()=>{ sb.querySelector('.w').style.display=Snd.on?'':'none'; sb.style.opacity=Snd.on?1:.6; };
  sb.onclick=()=>{ Snd.init(); Snd.on=!Snd.on; TI.S.snd=Snd.on; TI.save(); upd(); Snd.click(); }; upd();
  let sx=null; $('#nav').addEventListener('touchstart',e=>sx=e.touches[0].clientX,{passive:true});
  $('#nav').addEventListener('touchend',e=>{ if(sx==null) return; const dx=e.changedTouches[0].clientX-sx; if(Math.abs(dx)>50) step(dx<0?1:-1); sx=null; });
  document.addEventListener('pointerdown',()=>Snd.init(),{once:true});
  fxInit();
  // 精算前に閉じた台：結果を先に保存した台はその結果で、腕試しの途中なら不成功で1回だけ精算する
  // ストップスロットのように続きから遊べる台（resume）は、結果が決まる前なら精算せず、その台を開いて続ける
  const cont=TI.S.pend&&!TI.S.pend.res&&TI.machines.find(x=>x.id===TI.S.pend.id&&x.resume);
  if(TI.S.pend&&!cont){ const p=TI.S.pend, m=TI.machines.find(x=>x.id===p.id);
    const r=p.res; if(r&&r.jpAfter!=null) TI.S.jp=r.jpAfter;
    TI.finish(p.id,p.bet,r?r.pay:0,{skill:r?undefined:false});
    // あんこ0で遊べる台で、もらえるあんこもなかったときは知らせない（失うものがないので）
    if(!(m&&!(m.prices||[]).length&&!(r&&r.pay))) setTimeout(()=>ask({title:'前回の続き',face:'t28',body:`${m?m.name:'前の台'}は途中で閉じられました。\n${r?`保存してあった結果で精算しました（払出 ${fmt(r.pay)}）`:'最後まで遊ばれなかったので、不成功として精算しました'}`,buttons:[{label:'OK',value:1}]}),400); }
  topUp();
  const q=new URLSearchParams(location.search);
  // 確認用ページだけ：?anko=N で手持ちを置きかえて試せる（本番のドメインでは効かない）
  if(q.get('anko')&&/^(preview-|localhost)/.test(location.hostname)){ const n=+q.get('anko'); if(n>=0&&n<=1e7){ TI.S.hand=Math.floor(n); TI.save(); setAnko(TI.S.hand,false); } }
  // 確認用ページだけ：?lk=x100 などで新作スロットの次の結果を決めて演出を試せる
  TI.DEV=/^(preview-|localhost)/.test(location.hostname)?{lk:q.get('lk'),kg:q.get('kg')}:{};
  // 確認用ページだけ：?hist=clear で結果の並びを空に、バカラは ?hist=pbbt…（古い順）、数字の台は ?hist=12,0,5、ほかは JSON の配列（どれも古い順）で並びを試せる
  if(q.get('hist')!=null&&q.get('m')&&/^(preview-|localhost)/.test(location.hostname)){ const v=q.get('hist'), id=q.get('m');
    let a=[]; try{ a=v==='clear'?[]:v[0]==='['?JSON.parse(v):id==='C07'?v.split('').filter(c=>'pbt'.includes(c)):v.split(',').map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<100); }catch(e){}
    if(!Array.isArray(a)) a=[];
    TI.S.last['hist_'+id]=a.reverse().slice(0,60); TI.save(); }
  if(cont) openMachine(cont.id);
  else if(q.get('m')&&TI.machines.some(m=>m.id===q.get('m'))) openMachine(q.get('m'));
  else if(q.get('v')==='led') showLedger(); else if(q.get('v')==='list') renderIsland(); else if(q.get('v')==='bank'){ renderIsland(); showBank(); } else goFloor();
}

/* ===== L01・L02（無印と2の島用コピー）。中身はそのまま、財布だけ島とつなぐ ===== */
window.TI_syncAnko=(v,id)=>{ if(!Number.isFinite(v)) return; const before=TI.S.hand; if(v===before) return;
  // 島用コピーの手持ちの増減を、その台の収支として記録する（投入と払出は差額から分ける）
  if(id){ const d=v-before, k=['all','a:L','m:'+id], L=TI.S.life;
    for(const x of k){ const o=L[x]=L[x]||{n:0,in:0,out:0,sec:0,ok:0,tries:0}; if(d<0) o.in+=-d; else o.out+=d; }
    TI.S.played[id]=(TI.S.played[id]||0)+1; TI.S.recent=[id,...TI.S.recent.filter(x=>x!==id)].slice(0,5); }
  setAnko(v); };
window.TI_broke=()=>{ goFloor(); };
addEventListener('storage',e=>{ if(e.key!==KEY||!e.newValue) return; try{ const s=JSON.parse(e.newValue); if(Number.isFinite(s.hand)&&s.hand!==TI.S.hand){ TI.S.hand=s.hand; setAnko(s.hand); } }catch(_){} });
for(const [id,no,name,dir,prices,img] of [['L01','L01','たい焼きスロット','slot1',[50,100,150,200,300,500,1000],'t00'],['L02','L02','たい焼きスロット2','slot2',[50],'t30']]){
  TI.add({id,no,area:'L',name,dir,img,sec:0,kind:'luck',prices,maxPay:'変動',desc:'公開中の台の島用コピー',
    mount(st){ st.appendChild(h(`<iframe src="${dir}/index.html" title="${name}" allow="autoplay"></iframe>`)); },
  });
}

function fitTitle(){ const el=document.getElementById('mTitle'); if(!el) return; el.style.fontSize=''; if(!el.clientWidth) return; let fs=24; while(el.scrollWidth>el.clientWidth+1&&fs>15){ fs--; el.style.fontSize=fs+'px'; } }
addEventListener('resize',()=>fitTitle());
