/* C10〜C20（統合仕様書2.3 第07章）。円盤2卓、サイコロ5卓、硬貨・招待客・抽選球・金庫の4卓。
   数字と延長は logic/v2c.js、画面の枠は ckit.js。どの卓も結果を先に決めて保存してから演出する */
(function(){
v2css('c1020Css',`
.ck .whBox{position:relative;height:96%;max-width:96%;aspect-ratio:1}
.ck .whBox::before{content:"";position:absolute;left:50%;top:-4px;z-index:4;margin-left:-8px;border:8px solid transparent;border-top:12px solid #ffd23f;filter:drop-shadow(0 2px 1px #000a)}
.ck svg.wh{width:100%;height:100%}
.ck svg.wh text{font-family:"Dela Gothic One";font-size:5.4px;fill:#fff;text-anchor:middle;pointer-events:none}
.ck svg.wh path.lit{stroke:#ffd23f;stroke-width:1.6}
.ck .runner{position:absolute;left:50%;top:50%;width:13%;margin:-6.5% 0 0 -6.5%;z-index:3;transform:translateY(-300%);filter:drop-shadow(0 2px 2px #000a)}
.ck .hub{position:absolute;left:50%;top:50%;width:34%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,#ffd23f,#8a5a08);box-shadow:0 0 0 3px #3a1a00;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:2;line-height:1}
.ck .hub b{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(18px,10cqh,28px);color:#fff;-webkit-text-stroke:2px #3a1a00}
.ck .hub small{font-weight:800;font-size:9px;color:#3a1a00}
.ck .goal button{margin-left:6px;height:30px;padding:0 12px;border:none;border-radius:9px;font-weight:800;font-size:13px;color:#fff;background:linear-gradient(180deg,#2fa86c,#11573a);box-shadow:0 2px 0 #0008}
.ck .nums{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin-bottom:10px}
.ck .nums button{height:34px;border:none;border-radius:8px;font-family:"Dela Gothic One";font-size:13px;color:#fff;background:#3a2a5a}
.ck .nums .z{background:#2fa86c;grid-column:span 6}
.ck .dice{display:flex;align-items:center;justify-content:center;gap:4cqw;height:100%}
.ck .dice .die{--d:min(22cqw,60cqh)}
.ck .bowl{position:relative;display:flex;align-items:center;justify-content:center;gap:3cqw;padding:3cqh 5cqw;border-radius:50%;background:radial-gradient(ellipse at 50% 40%,#fff4dc,#c8a060 70%,#6a4a1a);box-shadow:inset 0 -6px 12px #0006,0 6px 12px #0008}
.ck .bowl .die{--d:min(17cqw,40cqh)}
.ck .sumTag{position:absolute;right:8px;bottom:4px;z-index:3;font-family:"Dela Gothic One";font-size:clamp(16px,11cqh,24px);color:#fff;-webkit-text-stroke:2px #3a1a00}
.ck .cup{position:absolute;inset:-12% -8% 18%;z-index:2;border-radius:40% 40% 12% 12%;background:linear-gradient(90deg,#5a2a0a,#a8682a 45%,#5a2a0a);box-shadow:inset 0 -5px 0 #3a1a00,0 4px 6px #0008;transition:transform .45s cubic-bezier(.3,1.4,.5,1)}
.ck .cup::after{content:"";position:absolute;left:50%;top:14%;width:34%;aspect-ratio:1;transform:translateX(-50%);background:url(img/t30.png) center/contain no-repeat;opacity:.9}
.ck .cup.up{transform:translateY(-75%) rotate(-10deg)}
.ck .cupSlot{position:relative}
.ck .stairs{position:absolute;left:0;right:0;bottom:2px;display:flex;align-items:flex-end;justify-content:center;gap:2px;height:44%;z-index:0;pointer-events:none}
.ck .stairs i{width:9%;border-radius:4px 4px 0 0;background:linear-gradient(180deg,#ffd23f55,#ffd23f11);box-shadow:inset 0 2px 0 #ffd23f88;display:flex;justify-content:center;font-style:normal;font-family:"Dela Gothic One";font-size:10px;color:#ffe9a8aa}
.ck .stairs i.on{background:linear-gradient(180deg,#ffd23f,#e8890c);color:#5a1e00}
.ck .dice.up{position:relative;z-index:1;height:70%;align-self:flex-start}
.ck .picks .mini{display:inline-grid;--d:clamp(24px,8.5cqw,30px);vertical-align:middle;padding:calc(var(--d)*.07)}
.ck .picks button:has(.mini):not(.on){opacity:1;background:linear-gradient(180deg,#3a2a5a,#20123a)}
.ck .picks button:has(.mini):not(.on) .mini{opacity:.82}
.ck .picks .die img{height:100%}
.ck .coins{display:grid;grid-template-columns:repeat(4,1fr);gap:3cqw;align-items:center;justify-items:center;width:100%}
.ck .coins .coin{--c:min(19cqw,52cqh)}
.ck .coins .coin.hit>div{box-shadow:inset 0 0 0 3px #8a5a08,inset 0 0 0 6px #ffd23f,0 0 14px #ffd23f}
.ck .guests{display:grid;grid-template-columns:repeat(5,1fr);gap:3cqw 2cqw;width:100%;align-items:center}
.ck .guests button{width:100%;height:auto}
.ck .guests button{position:relative;aspect-ratio:1;border:none;border-radius:50%;padding:6%;background:radial-gradient(circle at 50% 35%,#5a3a8a,#1a0830);box-shadow:inset 0 0 0 2px #9a6add55,0 3px 6px #0008;transition:transform .2s}
.ck .guests button img{width:100%;height:100%;object-fit:contain}
.ck .guests button::after{content:"";position:absolute;left:6%;right:6%;top:24%;height:32%;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 44'%3E%3Cpath fill-rule='evenodd' d='M3 12 Q50 -6 97 12 Q98 30 86 38 Q68 46 54 32 Q50 28 46 32 Q32 46 14 38 Q2 30 3 12 Z M20 22 a11 8 0 1 0 22 0 a11 8 0 1 0 -22 0 Z M58 22 a11 8 0 1 0 22 0 a11 8 0 1 0 -22 0 Z' fill='%232a0f4a' stroke='%23ffd23f' stroke-width='2.5'/%3E%3Cpath d='M3 14 L-4 8 M97 14 L104 8' stroke='%23ffd23f' stroke-width='2'/%3E%3C/svg%3E") center/100% 100% no-repeat;filter:drop-shadow(0 2px 1px #000a);transition:opacity .3s,transform .3s}
.ck .guests button.on{transform:translateY(-4px);box-shadow:0 0 0 3px var(--gold),0 3px 6px #0008}
.ck .guests button.open::after{opacity:0;transform:translateY(-60%) rotate(-12deg)}
.ck .guests button.gold{background:radial-gradient(circle at 50% 35%,#fff1b8,#e8a820 70%,#8a5a08);box-shadow:0 0 0 3px #ffd23f,0 0 16px #ffd23f}
.ck .guests button.plain{filter:grayscale(.5) brightness(.65)}
.ck .guests button.gold.on{animation:pop .5s ease-in-out 2}
.ck .balls{display:grid;grid-template-columns:repeat(5,1fr);gap:2cqw;width:100%;align-items:center;justify-items:center}
.ck .ball{position:relative;width:min(15cqw,30cqh);aspect-ratio:1;border:none;border-radius:50%;padding:0;display:flex;align-items:center;justify-content:center;
  background:radial-gradient(circle at 35% 30%,#fff,var(--bc,#e8304a) 45%,#3a0010);box-shadow:0 3px 5px #0008;font-family:"Dela Gothic One";font-size:min(6cqw,13cqh);color:#fff;-webkit-text-stroke:1.5px #3a0010}
.ck .ball.on{box-shadow:0 0 0 3px var(--gold),0 0 12px #ffd23f}
.ck .ball.out{animation:pop .4s ease-out}
.ck .ball.hit::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:3px solid #7fe0a6;box-shadow:0 0 10px #7fe0a6}
.ck .drawn{display:flex;gap:3cqw;justify-content:center;min-height:min(15cqw,30cqh);margin-top:6px}
.ck .drawn .ball{width:min(13cqw,26cqh)}
.ck .vault{position:relative;display:flex;align-items:center;gap:4cqw;padding:3cqh 5cqw;border-radius:18px;background:linear-gradient(160deg,#8a8aa0,#3a3a50);box-shadow:inset 0 0 0 4px #2a2a3a,inset 0 0 0 7px #c8c8e0,0 6px 12px #000a}
.ck .dial{display:flex;flex-direction:column;align-items:center;gap:2px}
.ck .dial button{width:min(16cqw,44px);height:24px;border:none;border-radius:8px;background:#1a1a2a;color:#ffd23f;font-size:14px;box-shadow:0 2px 0 #000}
.ck .dial .dg{width:min(16cqw,44px);height:min(20cqw,34cqh);border-radius:10px;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,#111,#333 50%,#111);box-shadow:inset 0 0 0 2px #ffd23f88;font-family:"Dela Gothic One";font-size:min(10cqw,20cqh);color:#ffd23f}
.ck .dial .dg.hit{background:linear-gradient(180deg,#5a4a08,#ffd23f 50%,#5a4a08);color:#3a1a00}
.ck .vault .door{display:flex;flex-direction:column;align-items:center;gap:4px}
.ck .vault .door .wheelK{width:min(20cqw,36cqh);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#ffd23f 0 20%,#8a5a08 22% 30%,#c8c8e0 32% 60%,#2a2a3a 62%);box-shadow:0 3px 6px #000a;transition:transform 1.2s cubic-bezier(.2,.8,.3,1)}
.ck .vault .door small{font-weight:800;font-size:10px;color:#fff}
.ck .vault .res{display:flex;gap:4px}
`);
const BCOL=['#e8304a','#e8890c','#d8b000','#2fa86c','#1a8ad8','#6a4ad8','#c83ab8','#8a5a2a','#4a4a6a','#c8102e'];
const NUM=Array.from({length:37},(_,i)=>i);
const whScene=(col)=>`<div class="whBox">${wheelSVG(NUM,col)}<div class="hub"><b data-res>?</b><small data-sub></small></div><img class="runner" data-run src="${IMG('t00')}"></div>`;
async function stopDice(ctx,ds,vals,gap=260){ const stop=rollDice(ds); if(!await ctx.wait(900)) { stop(); return false; } stop(); for(let i=0;i<ds.length;i++){ setDie(ds[i],vals[i]); Snd.stop(); if(i<ds.length-1&&!await ctx.wait(gap)) return false; } return ctx.wait(300); }
const sumOf=a=>a.reduce((x,y)=>x+y,0);

// C10 十二宮ホイール
const dz=n=>n===0?'#2fa86c':['#8a2a6a','#2a4a8a','#8a6a1a'][Math.floor((n-1)/12)];
casinoTable({id:'C10',rtp:'還元 97.3%',hist:{key:n=>n===0?'g':'d'+Math.floor((n-1)/12),cls:n=>n===0?'g':'d'+Math.floor((n-1)/12),cell:n=>n},
  how:'0〜36の円盤をたい焼きが走ります。1〜12・13〜24・25〜36の3つの帯から1つ選び、止まった区画がその帯なら総払出3倍。0（緑）はどの帯でもありません。',
  idleMsg:'帯を1つ選んで 決定',
  picks:[0,1,2].map(i=>({v:i,cls:'',html:`${i*12+1}〜${i*12+12}<small>12/37で3倍</small>`})),
  scene:()=>whScene(dz),
  idle(ctx){ ctx.q('[data-res]').textContent='?'; ctx.q('[data-sub]').textContent=''; },
  draw(ctx){ ctx.q('[data-wh]')?.querySelectorAll('path').forEach(p=>{ const n=+p.dataset.seg; p.classList.toggle('lit',n>0&&Math.floor((n-1)/12)===ctx.pick); });
    ctx.q('[data-picks]')?.querySelectorAll('button').forEach((b,i)=>b.style.background=`linear-gradient(180deg,${dz(i*12+1)},#1a0830)`); },
  async animate(ctx,n,p){ ctx.msg('たい焼きが走る…'); await spinWheel(ctx.q('.whBox'),NUM,n); if(!ctx.alive()) return; Snd.drum(6); if(!await ctx.wait(400)) return;
    ctx.q('[data-res]').textContent=n; ctx.q('[data-sub]').textContent=n===0?'緑':`${Math.floor((n-1)/12)*12+1}〜`; return `${n}${n===0?'（緑）':''}`; }});

// C11 隣人のリング
let center=18;
const nearCol=n=>V2C.near(center,n)?'#c8102e':n===0?'#2fa86c':'#1a1a2a';
const c11=casinoTable({id:'C11',rtp:'還元 97.3%',pick0:18,hist:{row:n=>n,rowCls:n=>n===0?'g':''},
  how:'0〜36を数字の順に並べた円盤です（36の次は0）。中心の番号を1つ選ぶと、その左右2つずつを合わせた5区画が当たり。たい焼きが止まった区画が5区画のどれかなら総払出7.2倍。',
  idleMsg:'中心の番号を選んで 決定',
  scene:()=>whScene(nearCol),
  goal:`中心 <b data-cn>18</b>　とその両どなり2つずつ<button data-num>番号を選ぶ</button>`,
  idle(ctx){ ctx.q('[data-res]').textContent='?'; ctx.q('[data-sub]').textContent='';
    ctx.q('[data-num]').onclick=()=>{ if(ctx.busy()) return; Snd.click(); const a=$('#ask'); a.innerHTML='';
      const d=h(`<div class="dlg"><h2>中心の番号</h2><div class="ck"><div class="nums">${NUM.map(n=>`<button class="${n?'':'z'}" data-n="${n}">${n}</button>`).join('')}</div></div><div class="btns"><button class="pill dark">とじる</button></div></div>`);
      d.querySelector('.nums').onclick=e=>{ const b=e.target.closest('[data-n]'); if(!b) return; Snd.click(); center=+b.dataset.n; a.classList.remove('show'); ctx.pick=center; };
      d.querySelector('.pill').onclick=()=>a.classList.remove('show'); a.appendChild(d); a.classList.add('show'); }; },
  draw(ctx){ center=ctx.pick; const c=ctx.q('[data-cn]'); if(c) c.textContent=center;
    ctx.q('[data-wh]')?.querySelectorAll('path').forEach(p=>{ const n=+p.dataset.seg; p.setAttribute('fill',nearCol(n)); p.classList.toggle('lit',V2C.near(center,n)); }); },
  async animate(ctx,n){ ctx.msg('たい焼きが走る…'); await spinWheel(ctx.q('.whBox'),NUM,n); if(!ctx.alive()) return; Snd.drum(6); if(!await ctx.wait(400)) return;
    ctx.q('[data-res]').textContent=n; return `${n}`; }});

// C12 ダブルセブン
casinoTable({id:'C12',rtp:'還元 95%',
  how:'サイコロを2つ振ります。目の合計がちょうど7なら総払出5.7倍。予想はいりません。',
  idleMsg:'掛け金を決めて 決定',
  scene:()=>`<div class="dice"><div class="bowl" data-bowl></div></div><div class="sumTag" data-sum></div>`,
  goal:'2つの目の合計が <b>7</b> なら 5.7倍',
  idle(ctx){ const b=ctx.q('[data-bowl]'); b.innerHTML=''; b.append(dieEl(3),dieEl(4)); ctx.q('[data-sum]').textContent=''; },
  async animate(ctx,d){ ctx.msg('サイコロを振る…'); const ds=[...ctx.q('[data-bowl]').children]; if(!await stopDice(ctx,ds,d,420)) return;
    const s=sumOf(d); ctx.q('[data-sum]').textContent=`合計 ${s}`; ds.forEach(x=>x.classList.add(s===7?'hit':'dim')); return `合計 ${s}`; }});

// C13 大小の門
casinoTable({id:'C13',rtp:'還元 97.2%',hist:{key:d=>d.every(v=>v===d[0])?'g':sumOf(d)>=11?'r':'s',cls:d=>d.every(v=>v===d[0])?'g':sumOf(d)>=11?'r':'s',cell:d=>sumOf(d)},
  how:'サイコロを3つ振ります。合計4〜10が「小」、11〜17が「大」。当たれば総払出2倍。ただし3つとも同じ目（ゾロ目）はどちらも外れです。',
  idleMsg:'小か大を選んで 決定',
  picks:[{v:'s',cls:'',html:'小<small>合計 4〜10</small>'},{v:'b',cls:'red',html:'大<small>合計 11〜17</small>'}],
  scene:()=>`<div class="dice"><div class="bowl" data-bowl></div></div><div class="sumTag" data-sum></div>`,
  goal:'ゾロ目は親の勝ち　当たりは <b>105/216</b>',
  idle(ctx){ const b=ctx.q('[data-bowl]'); b.innerHTML=''; b.append(dieEl(2),dieEl(5),dieEl(4)); ctx.q('[data-sum]').textContent=''; },
  async animate(ctx,d,p){ ctx.msg('サイコロを振る…'); const ds=[...ctx.q('[data-bowl]').children]; if(!await stopDice(ctx,ds,d,300)) return;
    const s=sumOf(d), tr=V2C.triple(d), win=!tr&&(p==='s'?s<=10:s>=11);
    ctx.q('[data-sum]').textContent=tr?'ゾロ目':`合計 ${s}`; ds.forEach(x=>x.classList.add(win?'hit':'dim')); return tr?`ゾロ目（${d[0]}）`:`合計 ${s}　${s<=10?'小':'大'}`; }});

// C14 三つ星ダイス
casinoTable({id:'C14',rtp:'還元 95.8%',
  how:'親が3つのサイコロを振って伏せます。湯のみを1つずつ開け、3つとも同じ目なら総払出34.5倍。予想はいりません。',
  idleMsg:'掛け金を決めて 決定',
  scene:()=>`<div class="dice" data-row></div>`,
  goal:'3つとも同じ目なら <b>34.5倍</b>　1/36',
  idle(ctx){ const r=ctx.q('[data-row]'); r.innerHTML=''; [1,1,1].forEach(()=>{ const s=h('<div class="cupSlot"></div>'); s.append(dieEl(6),h('<div class="cup up"></div>')); r.appendChild(s); }); },
  async animate(ctx,d){ const slots=[...ctx.q('[data-row]').children], ds=slots.map(s=>s.querySelector('.die')), cups=slots.map(s=>s.querySelector('.cup'));
    ctx.msg('親が振って伏せる…'); cups.forEach(c=>c.classList.remove('up')); const stop=rollDice(ds); if(!await ctx.wait(800)){ stop(); return; } stop(); ds.forEach((x,i)=>setDie(x,d[i]));
    for(let i=0;i<3;i++){ if(!await ctx.wait(i?900:500)) return; cups[i].classList.add('up'); Snd.stop();
      if(i===1){ if(d[0]===d[1]){ Snd.reach(); ctx.msg('2つそろった！ 最後の1つ…',true); ds[0].classList.add('hit'); ds[1].classList.add('hit'); } else ctx.msg('そろわなかった…'); } }
    if(!await ctx.wait(400)) return; const tr=V2C.triple(d); ds.forEach(x=>{ x.classList.remove('hit'); x.classList.add(tr?'hit':'dim'); }); return tr?`${d[0]}のゾロ目`:`${d.join('・')}`; }});

// C15 黄金の階段
casinoTable({id:'C15',rtp:'還元 97.2%',
  how:'サイコロを2つ振ります。2つの目が続いた数（1と2、4と5など差が1）なら、階段がつながって総払出3.5倍。予想はいりません。',
  idleMsg:'掛け金を決めて 決定',
  scene:()=>`<div class="stairs">${[1,2,3,4,5,6].map(n=>`<i style="height:${n*16}%">${n}</i>`).join('')}</div><div class="dice up"><div class="bowl" data-bowl></div></div>`,
  goal:'差が1の2つの目で <b>3.5倍</b>　10/36',
  idle(ctx){ const b=ctx.q('[data-bowl]'); b.innerHTML=''; b.append(dieEl(2),dieEl(3)); ctx.q('.stairs').querySelectorAll('i').forEach(i=>i.classList.remove('on')); },
  async animate(ctx,d){ ctx.msg('サイコロを振る…'); const ds=[...ctx.q('[data-bowl]').children]; if(!await stopDice(ctx,ds,d,500)) return;
    const ok=Math.abs(d[0]-d[1])===1, st=[...ctx.q('.stairs').children]; d.forEach(v=>st[v-1].classList.add('on')); ds.forEach(x=>x.classList.add(ok?'hit':'dim'));
    return ok?`${Math.min(...d)}と${Math.max(...d)}　階段がつながった`:`${d[0]}と${d[1]}`; }});

// C16 ナンバーコール
casinoTable({id:'C16',rtp:'還元 92.1%',pickCols:6,hist:{row:d=>d.map(v=>`<u>${v}</u>`).join('')},
  how:'1〜6の目を1つ選び、サイコロを3つ振ります。選んだ目が1個出たら1.9倍、2個で3.8倍、3個で5.7倍（総払出）。',
  idleMsg:'目を1つ選んで 決定',
  picks:[1,2,3,4,5,6].map(n=>({v:n,cls:'',html:`${n}`})),
  goal:'選んだ目が 1個 <b>1.9倍</b>　2個 <b>3.8倍</b>　3個 <b>5.7倍</b>',
  scene:()=>`<div class="dice"><div class="bowl" data-bowl></div></div><div class="sumTag" data-sum></div>`,
  idle(ctx){ const b=ctx.q('[data-bowl]'); b.innerHTML=''; b.append(dieEl(1),dieEl(3),dieEl(5)); ctx.q('[data-sum]').textContent=''; },
  draw(ctx){ ctx.q('[data-picks]')?.querySelectorAll('button').forEach(b=>{ if(!b.querySelector('.die')){ b.textContent=''; b.appendChild(dieEl(+b.dataset.p,{cls:'mini'})); } }); },
  async animate(ctx,d,p){ ctx.msg('サイコロを振る…'); const ds=[...ctx.q('[data-bowl]').children]; if(!await stopDice(ctx,ds,d,350)) return;
    const k=d.filter(v=>v===p).length; ds.forEach((x,i)=>x.classList.add(d[i]===p?'hit':'dim')); ctx.q('[data-sum]').textContent=k?`${k}個！`:''; return k?`${p}が${k}個`:`${p}は出ず`; }});

// C17 真夜中のコイン
casinoTable({id:'C17',rtp:'還元 95%',
  how:'硬貨を4枚投げます。4枚とも表（にこにこ）か、4枚とも裏（こげ）なら総払出7.6倍。予想はいりません。',
  idleMsg:'掛け金を決めて 決定',
  scene:()=>`<div class="coins" data-coins></div>`,
  goal:'4枚とも同じ面で <b>7.6倍</b>　2/16',
  idle(ctx){ const c=ctx.q('[data-coins]'); c.innerHTML=''; [0,1,0,1].forEach(v=>c.appendChild(coinEl(v))); },
  async animate(ctx,v){ const cs=[...ctx.q('[data-coins]').children]; ctx.msg('硬貨を投げる…'); cs.forEach(c=>{ c.classList.remove('ura'); c.classList.add('spin'); }); Snd.roll&&Snd.roll();
    if(!await ctx.wait(800)) return;
    for(let i=0;i<4;i++){ cs[i].classList.remove('spin'); cs[i].classList.toggle('ura',!!v[i]); Snd.stop();
      if(i===2&&v[0]===v[1]&&v[1]===v[2]){ Snd.reach(); ctx.msg('3枚そろった！ 最後の1枚…',true); if(!await ctx.wait(1100)) return; } else if(!await ctx.wait(350)) return; }
    const all=v.every(x=>x===v[0]); if(all) cs.forEach(c=>c.classList.add('hit')); return all?`4枚とも${v[0]?'裏':'表'}`:`表${v.filter(x=>!x).length}枚・裏${v.filter(x=>x).length}枚`; }});

// C18 仮面舞踏会
const GUEST=['t00','t07','t29','t23','t02','t15','t32','t37','t12','t05'];
casinoTable({id:'C18',rtp:'還元 95.3%',pick0:[],
  how:'仮面をつけた10人の招待客のうち、3人が金の客です。2人を招いて仮面をとり、金が2人なら総払出7.4倍、1人なら1倍（掛け金が戻る）。',
  idleMsg:'招待客を2人選んで 決定',
  goal:'金の客を2人当てて <b>7.4倍</b>　1人なら 元返し',
  scene:()=>`<div class="guests" data-g>${GUEST.map((g,i)=>`<button data-i="${i}"><img src="${IMG(g)}"></button>`).join('')}</div>`,
  idle(ctx){ ctx.q('[data-g]').querySelectorAll('button').forEach(b=>b.className=''); ctx.pick=[];
    ctx.q('[data-g]').onclick=e=>{ const b=e.target.closest('[data-i]'); if(!b||ctx.busy()) return; Snd.click(); const i=+b.dataset.i, p=[...ctx.pick];
      if(p.includes(i)) p.splice(p.indexOf(i),1); else { p.push(i); if(p.length>2) p.shift(); } ctx.pick=p; }; },
  draw(ctx){ ctx.q('[data-g]')?.querySelectorAll('button').forEach(b=>b.classList.toggle('on',ctx.pick.includes(+b.dataset.i))); },
  ready:ctx=>ctx.pick.length<2?'招待客を2人選んでください':'',
  async animate(ctx,g,p){ const bs=[...ctx.q('[data-g]').children]; ctx.msg('仮面をとる…');
    for(const i of p){ if(!await ctx.wait(700)) return; Snd.drum(4); if(!await ctx.wait(350)) return; bs[i].classList.add('open',g.includes(i)?'gold':'plain'); g.includes(i)?Snd.reach():Snd.stop(); }
    if(!await ctx.wait(600)) return; g.forEach(i=>{ if(!p.includes(i)) bs[i].classList.add('open','gold'); }); bs.forEach((b,i)=>{ if(!b.classList.contains('open')) b.classList.add('open','plain'); });
    const k=p.filter(i=>g.includes(i)).length; return `金の客は${k}人`; }});

// C19 宝石ビンゴ
casinoTable({id:'C19',rtp:'還元 95%',pick0:[],hist:{at:'scene',row:b=>[...b].sort((x,y)=>x-y).map(n=>`<u style="background:${BCOL[n-1]};color:#fff;text-shadow:0 1px 1px #000">${n}</u>`).join('')},
  how:'1〜10の玉から3つ選びます。抽選機が3つの玉を出し、3つとも一致で総払出30倍、ちょうど2つ一致で4倍。',
  idleMsg:'玉を3つ選んで 決定',
  goal:'3つ一致で <b>30倍</b>　2つ一致で 4倍',
  scene:()=>`<div style="width:100%"><div class="balls" data-b>${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button class="ball" data-n="${n}" style="--bc:${BCOL[n-1]}">${n}</button>`).join('')}</div><div class="drawn" data-d></div></div>`,
  idle(ctx){ ctx.q('[data-d]').innerHTML=''; ctx.q('[data-b]').querySelectorAll('.ball').forEach(b=>b.classList.remove('hit','on')); ctx.pick=[];
    ctx.q('[data-b]').onclick=e=>{ const b=e.target.closest('[data-n]'); if(!b||ctx.busy()) return; Snd.click(); const n=+b.dataset.n, p=[...ctx.pick];
      if(p.includes(n)) p.splice(p.indexOf(n),1); else { p.push(n); if(p.length>3) p.shift(); } ctx.pick=p; }; },
  draw(ctx){ ctx.q('[data-b]')?.querySelectorAll('.ball').forEach(b=>b.classList.toggle('on',ctx.pick.includes(+b.dataset.n))); },
  ready:ctx=>ctx.pick.length<3?'玉を3つ選んでください':'',
  async animate(ctx,b,p){ const d=ctx.q('[data-d]'); d.innerHTML=''; ctx.msg('抽選機がまわる…'); let k=0;
    for(let i=0;i<3;i++){ Snd.drum(6); if(!await ctx.wait(800)) return; const n=b[i], hit=p.includes(n); if(hit) k++;
      d.appendChild(h(`<div class="ball out" style="--bc:${BCOL[n-1]}">${n}</div>`)); if(hit){ ctx.q(`[data-b] [data-n="${n}"]`).classList.add('hit'); Snd.reach(); } else Snd.stop();
      if(i===1&&k===2) ctx.msg('2つ一致！ 3つ目で30倍…',true); }
    if(!await ctx.wait(500)) return; return `${k}つ一致`; }});

// C20 王冠の金庫
let code=[1,2];
casinoTable({id:'C20',rtp:'還元 96%',pick0:12,hist:{at:'scene',row:n=>String(n).padStart(2,'0')},
  how:'金庫の番号は00〜99のどれか。2つのダイヤルで番号を決めます。完全に一致すれば総払出60倍。十の位か一の位の片方だけ一致なら2倍。',
  idleMsg:'ダイヤルで番号を決めて 決定',
  scene:()=>`<div class="vault">${[0,1].map(k=>`<div class="dial"><button data-u="${k}">▲</button><div class="dg" data-dg="${k}">0</div><button data-dn="${k}">▼</button></div>`).join('')}<div class="door"><div class="wheelK" data-k></div><div class="res" data-r><div class="dg">?</div><div class="dg">?</div></div><small>金庫の番号</small></div></div>`,
  goal:'完全一致 <b>60倍</b>　片方の桁だけ一致 2倍',
  idle(ctx){ const r=ctx.q('[data-r]'); r.innerHTML='<div class="dg">?</div><div class="dg">?</div>'; r.querySelectorAll('.dg').forEach(x=>x.style.cssText='width:min(10cqw,26px);height:min(13cqw,26cqh);font-size:min(7cqw,15cqh)');
    ctx.q('.vault').onclick=e=>{ const b=e.target.closest('[data-u],[data-dn]'); if(!b||ctx.busy()) return; Snd.tick(); const k=+(b.dataset.u??b.dataset.dn); code[k]=(code[k]+(b.dataset.u!==undefined?1:9))%10; ctx.pick=code[0]*10+code[1]; }; },
  draw(ctx){ code=[Math.floor(ctx.pick/10),ctx.pick%10]; ctx.q('[data-dg="0"]')&&(ctx.q('[data-dg="0"]').textContent=code[0],ctx.q('[data-dg="1"]').textContent=code[1]); },
  async animate(ctx,n,p){ const k=ctx.q('[data-k]'), rd=[...ctx.q('[data-r]').children], ds=[n/10|0,n%10], my=[p/10|0,p%10];
    ctx.msg('金庫のダイヤルがまわる…'); k.style.transform=`rotate(${(+(k.dataset.r||0))+720+n*36}deg)`; k.dataset.r=(+(k.dataset.r||0))+720+n*36;
    for(let i=0;i<2;i++){ Snd.drum(6); if(!await ctx.wait(900)) return; rd[i].textContent=ds[i]; const hit=ds[i]===my[i]; if(hit){ rd[i].classList.add('hit'); ctx.q(`[data-dg="${i}"]`).classList.add('hit'); Snd.reach(); } else Snd.stop();
      if(i===0&&hit) ctx.msg('十の位が一致！ 一の位は…',true); }
    if(!await ctx.wait(500)) return; ctx.q('[data-dg="0"]').classList.remove('hit'); ctx.q('[data-dg="1"]').classList.remove('hit');
    return `金庫の番号は ${ds.join('')}`; }});
})();
