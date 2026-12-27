/* カジノ卓の共通の枠（統合仕様書2.3 第07章 標準ルール）
   卓を選ぶ → 予想を1つ → 掛け金（100あんこ＝10枚単位、上限まで）→ 決定。
   決定で掛け金を引き、結果を先に決めて保存してから演出する。勝って純増した回だけ「勝ち分だけで延長」を1回選べる。
   各卓は casinoTable({id,...}) で、絵（scene）・予想（picks）・演出（animate）だけを書く。数字は V2C（logic/v2c.js）。 */
'use strict';
v2css('ckitCss',`
.ck .felt{display:flex;flex-direction:column;align-items:center;padding:6px 8px 8px;gap:6px}
.ck .dealer{position:absolute;right:6px;top:4px;width:clamp(34px,11cqw,50px);z-index:3;filter:drop-shadow(0 3px 2px #0008);pointer-events:none}
.ck .dealer.talk{animation:pop .5s ease-in-out 2}
.ck .scene{position:relative;width:100%;flex:1;min-height:90px;display:flex;align-items:center;justify-content:center;container-type:size}
.ck .scene.hs{flex-direction:column;justify-content:flex-end;gap:10px}
.ck .picks{width:100%;display:grid;gap:5px;flex:none}
.ck .picks button{position:relative;min-height:40px;padding:2px 2px;border:none;border-radius:12px;font-family:"Dela Gothic One";font-size:clamp(13px,4.2cqw,16px);line-height:1.1;color:#fff;background:linear-gradient(180deg,#5a3a8a,#2c164e);box-shadow:0 3px 0 #0008;opacity:.8}
.ck .picks button small{display:block;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:10px;opacity:.9}
.ck .picks button img{height:22px;vertical-align:middle}
.ck .picks button.on{opacity:1;box-shadow:0 0 0 3px var(--gold),0 3px 0 #0008}
.ck .picks .red{background:linear-gradient(180deg,#e8304a,#9a0a1e)}.ck .picks .blk{background:linear-gradient(180deg,#3a3a4a,#111)}
.ck .goal{width:100%;flex:none;text-align:center;padding:5px 6px;border-radius:12px;background:#00000040;box-shadow:inset 0 0 0 2px #ffd23f55;font-weight:800;font-size:12px;color:#ffe9d6}
.ck .goal b{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(15px,5cqw,19px);color:var(--gold)}
.ck .amt{width:100%;display:flex;align-items:center;gap:5px;flex:none}
.ck .amt button{flex:none;height:36px;padding:0 9px;border:none;border-radius:10px;font-weight:800;font-size:12px;color:#ffd9c2;background:#2a1033;box-shadow:inset 0 0 0 2px #7a4a8a}
.ck .amt button:disabled{opacity:.35}
.ck .amt div{flex:1;text-align:center;line-height:1.1}
.ck .amt b{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(17px,5.6cqw,23px);color:var(--gold)}
.ck .amt small{display:block;font-weight:800;font-size:10px;color:#e8c9b0}
.ck .odds{width:100%;flex:none;display:flex;flex-wrap:wrap;justify-content:center;gap:0 10px;font-weight:800;font-size:11px;line-height:1.35;color:#ffe9d6;text-align:center}
.ck .odds b{font-family:"Dela Gothic One";font-weight:400;color:var(--gold)}
.ck .odds .hit{color:#7fe0a6}
.ck .tag{position:absolute;left:8px;top:6px;z-index:3;padding:2px 8px;border-radius:8px;background:#00000066;font-weight:800;font-size:11px;color:#ffe9d6}
.ck .tag b{font-family:"Dela Gothic One";font-weight:400;color:var(--gold)}
/* 延長の結果を卓の真ん中に出す */
.ck .extShow{position:absolute;left:50%;top:50%;z-index:6;transform:translate(-50%,-50%) scale(.6);opacity:0;transition:transform .3s cubic-bezier(.3,1.6,.5,1),opacity .2s;pointer-events:none;
  display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 18px;border-radius:16px;background:#1a0830ee;box-shadow:0 0 0 3px var(--gold),0 8px 20px #000a}
.ck .extShow.show{transform:translate(-50%,-50%) scale(1);opacity:1}
.ck .extShow p{margin:0;font-weight:800;font-size:13px;color:#ffe9d6}
.ck .extShow .big{font-family:"Dela Gothic One";font-size:36px;color:#fff;-webkit-text-stroke:2px #3a1a00}
/* サイコロ：目の数を小さなたい焼きで出す */
.die{--d:52px;position:relative;width:var(--d);height:var(--d);flex:none;border-radius:22%;background:linear-gradient(145deg,#fffaf0,#efe0c4);box-shadow:inset 0 -3px 0 #d8c39a,0 4px 0 #8a6a3a,0 6px 10px #0006;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:calc(var(--d)*.09)}
.die i{position:relative;display:block;min-width:0;min-height:0}
.die i img{position:absolute;left:2%;top:2%;width:96%;height:96%;object-fit:contain}
.die.roll{animation:dieRoll .18s linear infinite}
.die.hit{box-shadow:inset 0 -3px 0 #d8c39a,0 0 0 3px var(--gold),0 0 16px #ffd23f}
.die.dim{filter:grayscale(.6) brightness(.75)}
@keyframes dieRoll{0%{transform:rotate(-12deg) translateY(-3px)}50%{transform:rotate(10deg) translateY(2px)}100%{transform:rotate(-12deg) translateY(-3px)}}
/* 硬貨 */
.coin{--c:60px;position:relative;width:var(--c);height:var(--c);flex:none;transform-style:preserve-3d;transition:transform .5s}
.coin>div{position:absolute;inset:0;border-radius:50%;backface-visibility:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:inset 0 0 0 3px #8a5a08,inset 0 0 0 6px #ffd23f}
.coin .f{background:radial-gradient(circle at 35% 30%,#fff3b0,#e8a820 70%)}
.coin .b{background:radial-gradient(circle at 35% 30%,#d8d8e8,#7a7a98 70%);transform:rotateY(180deg);box-shadow:inset 0 0 0 3px #3a3a58,inset 0 0 0 6px #c8c8e0}
.coin img{width:58%}
.coin small{font-family:"Dela Gothic One";font-size:calc(var(--c)*.18);line-height:1;color:#3a1a00}
.coin .b small{color:#1a1a30}
.coin.ura{transform:rotateY(180deg)}
.coin.spin{animation:coinSpin .35s linear infinite}
@keyframes coinSpin{to{transform:rotateY(360deg) translateY(-6px)}}
`);
// サイコロの目の位置（3×3のマス番号）
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const PIPIMG={1:'t07',2:'t00',3:'t00',4:'t00',5:'t00',6:'t00'};
function dieEl(n,o={}){ const d=h(`<div class="die ${o.cls||''}" style="${o.d?`--d:${o.d}px`:''}">${Array.from({length:9},()=>'<i></i>').join('')}</div>`); setDie(d,n); return d; }
function setDie(d,n){ const cells=d.children; for(let i=0;i<9;i++) cells[i].innerHTML=PIPS[n].includes(i)?`<img src="${IMG(PIPIMG[n])}">`:''; d.dataset.n=n; }
// 振っている間は目をばらばらに変える。stop() で止める
function rollDice(ds){ let on=true; ds.forEach(d=>d.classList.add('roll')); (async()=>{ while(on){ ds.forEach(d=>setDie(d,1+ri(6))); Snd.tone(300+ri(200),.03,'square',.02); await sleep(90); } })();
  return ()=>{ on=false; ds.forEach(d=>d.classList.remove('roll')); }; }
function coinEl(v,o={}){ return h(`<div class="coin ${v?'ura':''}" style="${o.c?`--c:${o.c}px`:''}"><div class="f"><img src="${IMG('t02')}"><small>表</small></div><div class="b"><img src="${IMG('t23')}"><small>裏</small></div></div>`); }

/* 数字順や任意の並びの円盤（C10・C11）。order は外周の並び、col(n) は区画の色 */
function wheelSVG(order,col){
  const n=order.length, seg=360/n; let p='';
  order.forEach((v,i)=>{ const a0=(i*seg-90-seg/2)*Math.PI/180, a1=((i+1)*seg-90-seg/2)*Math.PI/180, R=48, r=29;
    const pt=(a,rr)=>`${50+rr*Math.cos(a)},${50+rr*Math.sin(a)}`;
    p+=`<path data-seg="${v}" d="M${pt(a0,r)} L${pt(a0,R)} A${R} ${R} 0 0 1 ${pt(a1,R)} L${pt(a1,r)} A${r} ${r} 0 0 0 ${pt(a0,r)}" fill="${col(v)}" stroke="#d8b04a" stroke-width=".4"/>`;
    p+=`<text transform="rotate(${i*seg} 50 50) translate(50 ${50-39.5}) rotate(-90)" dominant-baseline="central">${v}</text>`; });
  return `<svg class="wh" data-wh viewBox="0 0 100 100"><circle cx="50" cy="50" r="49.5" fill="#5a3a08"/>${p}</svg>`;
}
// 円盤を回し、たい焼きを走らせて、番号 v の区画を上の矢印に合わせる
async function spinWheel(box,order,v,ms=3200){
  const n=order.length, idx=order.indexOf(v), seg=360/n, wh=box.querySelector('[data-wh]'), run=box.querySelector('[data-run]');
  const cur=+(wh.dataset.r||0), target=cur+360*4+(360-((cur%360)+idx*seg)%360);
  wh.style.transition=`transform ${ms}ms cubic-bezier(.15,.6,.2,1)`; wh.style.transform=`rotate(${target}deg)`; wh.dataset.r=target;
  const t0=performance.now();
  await new Promise(r=>{ const f=()=>{ const t=Math.min(1,(performance.now()-t0)/ms), a=(1-Math.pow(1-t,3))*360*6-90, R=box.clientWidth*.39;
    if(run) run.style.transform=`translate(${Math.cos(a*Math.PI/180)*R}px,${Math.sin(a*Math.PI/180)*R}px) rotate(${a+90}deg)`; if(t<1&&box.isConnected) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); });
}


/* 直近の結果の並び（2026-12-27 森さん「今までの傾向がみえたらいいかも」）。
   実際に出た結果だけを新しい順に並べる。抽選と払い方は変えない。台を離れても読み直しても TI.S.last に残す */
const HIST_MAX=60;
function histGet(id){ const a=TI.S.last&&TI.S.last['hist_'+id]; return Array.isArray(a)?a:[]; }
function histPush(id,v){ TI.S.last['hist_'+id]=[v,...histGet(id)].slice(0,HIST_MAX); TI.save(); }
/* 今までの結果（新しいものが右。古いものは左から順に見えなくなる）
   runs: 同じ側が続くと上に積む柱。今の柱だけ金の枠と回数。4段を超えたら右に次の段
   row : 1回ずつ丸を横に並べる（賭け先が数字の台） */
const HIST=o=>`<div class="hist ${o.row?'row':'runs'}" data-hist></div>`;
function histHtml(list,o){
  if(!list.length) return '';
  if(o.row) return list.map((v,i)=>`<div class="hr ${o.rowCls?o.rowCls(v):''}${i===0?' last':''}">${o.row(v)}</div>`).join('');
  const seq=[...list].reverse(), runs=[]; let lead=0;
  for(const v of seq){
    if(o.tie&&o.tie(v)){ const r=runs[runs.length-1]; if(r) r.c[r.c.length-1].t++; else lead++; continue; }
    const k=o.key(v), r=runs[runs.length-1], c={v,t:lead}; lead=0;
    if(r&&r.k===k) r.c.push(c); else runs.push({k,c:[c]});
  }
  return runs.reverse().map((r,j)=>{
    const cols=[]; for(let i=0;i<r.c.length;i+=4) cols.push(r.c.slice(i,i+4));
    return `<div class="hrun${j===0?' last':''}">${cols.map((cs,ci)=>`<div class="hcol">${cs.map(c=>`<i class="${o.cls(c.v)}">${o.cell?o.cell(c.v):''}${c.t?`<u>${c.t>1?c.t:''}</u>`:''}</i>`).join('')}${j===0&&ci===cols.length-1?`<em>${r.c.length}</em>`:''}</div>`).join('')}</div>`;
  }).join('');
}
v2css('ckHistCss',`
.hist{width:100%;flex:none;box-sizing:border-box;display:flex;flex-direction:row-reverse;flex-wrap:wrap-reverse;align-content:flex-start;align-items:flex-end;justify-content:flex-start;overflow:hidden;column-gap:5px;row-gap:300px;padding:6px;border-radius:12px;background:#0004}
.hist:empty{display:none}
.hist.runs{height:136px}
.hist.row{height:40px;column-gap:4px;padding:5px 6px}
.hrun{display:flex;align-items:flex-end;gap:2px;padding:2px;border-radius:9px;box-sizing:border-box}
.hrun.last{outline:3px solid var(--gold);outline-offset:-1px}
.hcol{display:flex;flex-direction:column-reverse;align-items:center;gap:2px}
.hcol i{position:relative;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-family:"Dela Gothic One";font-size:11px;line-height:1;color:#fff;box-shadow:inset 0 -2px 0 #0004}
.hcol i img{width:18px;height:18px;object-fit:contain}
.hcol i u{position:absolute;right:-4px;top:-4px;min-width:12px;height:12px;border-radius:6px;background:#2fa86c;box-shadow:0 0 0 2px #0a3a22;text-decoration:none;font-size:8px;display:flex;align-items:center;justify-content:center}
.hcol em{font-style:normal;font-family:"Dela Gothic One";font-size:17px;line-height:1;color:#fff;margin-bottom:2px}
.hr{flex:none;height:28px;min-width:28px;padding:0 5px;box-sizing:border-box;border-radius:14px;display:flex;align-items:center;justify-content:center;gap:2px;font-family:"Dela Gothic One";font-size:13px;line-height:1;color:#fff;background:#3a2a4a}
.hr.last{outline:3px solid var(--gold);outline-offset:1px}
.hr u{text-decoration:none;min-width:18px;height:18px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:11px;background:#fff8ea;color:#3a1a00}
.hist .p{background:#2a7ad8}.hist .b,.hist .r{background:#e8304a}.hist .t,.hist .g{background:#2fa86c}.hist .k{background:#16161e;box-shadow:inset 0 0 0 1.5px #8a8a9a}.hist .s{background:#3a2a4a}.hist .d0{background:#8a2a6a}.hist .d1{background:#2a4a8a}.hist .d2{background:#8a6a1a}
`);
function casinoTable(o){
  const ID=o.id, T=V2C.T[ID], CAP=T.cap*10, EX=V2C.EXT[T.ext];
  let st,cc,busy=false,pick=o.pick0!==undefined?o.pick0:(Array.isArray(T.picks)?T.picks[0]:null);
  const q=x=>st.querySelector(x);
  const ctx={q,get st(){ return st; },get pick(){ return pick; },set pick(v){ pick=v; draw(); },data:{},
    msg(t,hl){ const m=q('[data-msg]'); if(m){ m.textContent=t; m.classList.toggle('hl',!!hl); } },
    alive(){ return st&&st.isConnected; },
    async wait(ms){ await sleep(ms); return st&&st.isConnected; },
    talk(){ const d=q('.dealer'); if(d){ d.classList.remove('talk'); void d.offsetWidth; d.classList.add('talk'); } },
    busy:()=>busy, redraw:()=>draw()};
  const maxRow=T.rows(pick).reduce((a,r)=>Math.max(a,r[3]),0);
  function render(){
    st.innerHTML='';
    const m=h(`<div class="machine ck ${ID.toLowerCase()}">
      ${cabinet('t-casino',`<div class="screen"><div class="felt"><div class="ring"></div>
        <img class="dealer" src="${IMG(o.dealer||'t30')}">
        <div class="scene${o.hist&&o.hist.at==='scene'?' hs':''}" data-scene>${o.hist&&o.hist.at==='scene'?HIST(o.hist):''}${o.scene(ctx)}</div>
        ${o.hist&&o.hist.at!=='scene'&&o.picks?HIST(o.hist):''}
        ${o.picks?`<div class="picks" data-picks style="grid-template-columns:repeat(${o.pickCols||o.picks.length},1fr)">${o.picks.map(p=>`<button class="${p.cls||''}" data-p="${p.v}">${p.html}</button>`).join('')}</div>`:''}
        ${o.hist&&o.hist.at!=='scene'&&!o.picks?HIST(o.hist):''}
        ${o.goal?`<div class="goal">${o.goal}</div>`:''}
        <div class="extShow" data-ext></div>
      </div></div>`)}
      <div class="msg" data-msg></div>
    </div>`);
    cc=creditCtl({id:ID,step:100,max:CAP,go:o.goLabel||'決定',onHow:()=>howTo(T.name,howText()),onGo:()=>{ if(!busy) play(); },onDraw:()=>draw()});
    m.prepend(cc.credit); m.append(cc.ctl,cc.ctl2);
    st.appendChild(m);
    const pk=q('[data-picks]');
    if(pk) pk.onclick=e=>{ const b=e.target.closest('[data-p]'); if(!b||busy) return; Snd.click(); const v=b.dataset.p; pick=isNaN(+v)?v:+v; draw(); o.onPick&&o.onPick(ctx,pick); };
    const howText=()=>`${o.how}<br><br>掛け金は100あんこ（10枚）単位で、上限は${fmt(CAP)}あんこ（${T.cap}枚）。1回に1口だけです。<br>払出は元手込みで、<b>10枚あたり</b> ${T.rows(pick).map(r=>`${r[0]} ${r[1]}/${r[2]}で${r[3]}枚`).join('、')}。<br>勝って増えた回だけ、<b>勝ち分だけで延長</b>を1回選べます（${EX.labels.join('か')}、当たりは1/2）。当たれば勝ち分が2倍、外れれば勝ち分は0で元の掛け金は戻ります。<br>上限で一番大きい賞に当たり、延長も当てたときの最大は <b>${fmt(V2C.maxWithExt(CAP,maxRow))}</b> あんこです。`;
    o.idle&&o.idle(ctx);
    drawHist();
    cc.draw();
  }
  function drawHist(){ const e=st&&q('[data-hist]'); if(e) e.innerHTML=histHtml(histGet(ID),o.hist); }
  function draw(){
    if(!st||!cc) return;
    const pk=q('[data-picks]'); if(pk) pk.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('on',String(pick)===b.dataset.p));
    if(!busy){ const bet=cc.get(), rs=T.rows(pick), top=rs.reduce((a,r)=>Math.max(a,r[3]),0); ctx.msg(bet>0?`${rs.length>1?'いちばん大きい当たりで':'当たれば'} ${fmt(V2C.payOf(bet,top))}`:'あんこを入れて '+(o.goLabel||'決定')); }
    o.draw&&o.draw(ctx);
  }
  async function play(){
    if(!(cc.get()>0)) return;
    if(o.ready){ const why=o.ready(ctx); if(why){ ctx.msg(why,true); Snd.lose(); return; } }
    const pk=Array.isArray(pick)?[...pick]:pick, bet=cc.take();
    if(!TI.begin(ID,bet)){ cc.after(bet); ctx.msg('あんこが足りないよ'); return; }
    busy=true; cc.settle(); cc.lock(true); cc.go(null,true);
    // 先に結果を決めて保存（演出を飛ばしても同じ結果で精算）
    const out=T.draw(), p10=T.pay10(pk,out), payout=V2C.payOf(bet,p10);
    TI.S.pend.res={pay:payout}; if(o.hist) histPush(ID,out); TI.save();
    ctx.talk();
    const said=await o.animate(ctx,out,pk,p10);
    if(!ctx.alive()) return;
    drawHist();
    TI.finish(ID,bet,payout,{});
    let fin=payout;
    if(payout>bet){ celebrate(payout,bet,q('[data-scene]')); ctx.msg(`${said||'当たり！'}　総払出 ${fmt(payout)}`,true); await sleep(900); if(!ctx.alive()) return; fin=await extend(bet,payout); }
    else if(payout===bet){ ctx.msg(`${said||'引き分け'}　掛け金が戻った`); await sleep(1100); }
    else { Snd.lose(); ctx.msg(`${said||'はずれ'}`); await sleep(1300); }
    if(!ctx.alive()) return;
    busy=false; cc.lock(false);
    TI.result(st,{pay:fin,again:()=>{ o.idle&&o.idle(ctx); cc.draw(); }});
  }
  async function extend(bet,payout){
    const net=payout-bet;
    const v=await ask({title:'勝ち分だけで延長',face:o.dealer||'t30',body:`${o.extText||''}${EX.labels[0]}か${EX.labels[1]}を当てれば ${fmt(bet+net*2)}\n外れれば ${fmt(bet)}\n見送れば ${fmt(payout)}`,
      buttons:[{label:`${EX.labels[0]}で延長`,value:0},{label:`${EX.labels[1]}で延長`,value:1},{label:`見送る ${fmt(payout)}`,value:-1,cls:'dark'}]});
    if(v===-1||!ctx.alive()) return payout;
    const r=EX.draw(), win=EX.win(v,r), fin=V2C.extend(bet,payout,win);
    const box=q('[data-ext]'); box.innerHTML='';
    let face;
    if(T.ext==='card') face=cardEl(r,{w:70});
    else if(T.ext==='dice') face=dieEl(r,{d:64});
    else if(T.ext==='coin') face=coinEl(r,{c:70});
    else face=h(`<div class="big">${r}</div>`);
    box.appendChild(h(`<p>あなたの予想 ${EX.labels[v]}</p>`)); box.appendChild(face);
    const res=h(`<p>${T.ext==='card'?(V2C.red(r)?'赤':'黒'):T.ext==='wheel'?(r%2?'奇数':'偶数'):T.ext==='dice'?(r<=3?'1〜3':'4〜6'):(r?'裏':'表')}</p>`); box.appendChild(res);
    Snd.drum(5); box.classList.add('show'); await sleep(900);
    TI.adjust(ID,fin-payout);
    if(win){ celebrate(fin,bet,q('[data-scene]')); ctx.msg(`延長成功 ${fmt(fin)}`,true); } else { Snd.lose(); ctx.msg(`延長は外れ。${fmt(fin)}で確定`); }
    await sleep(1100); box.classList.remove('show'); return fin;
  }
  TI.add({id:ID,no:ID,area:'C',name:T.name,img:o.dealer||'t30',sec:T.sec,kind:'luck',prices:[100,CAP],maxPay:`${+(maxRow/10).toFixed(1)}倍`,
    mount(s){ st=s; busy=false; ctx.data={}; render(); },
    unmount(){ busy=false; o.unmount&&o.unmount(ctx); },
    busy:()=>busy,
  });
  return ctx;
}

/* 手順のある卓（C04〜C08）の枠。掛け金を決めて「配る」、そのあと卓ごとの行動ボタン（acts）で進める。
   o.run(ctx,bet) が最後に {pay,said} を返す。途中で離れたときのために ctx.hold(pay) で「いま止めたらの払出」を保存する */
v2css('ckActsCss',`
.ck .acts{width:100%;display:none;gap:8px;flex:none;margin-top:auto}
.ck.playing .acts:not(:empty){display:flex}.ck.playing .acts:not(:empty)~.ctl{display:none}
.ck .acts button{position:relative;flex:1;min-height:68px;border:none;border-radius:12px;padding:2px;font-family:"Dela Gothic One";font-size:clamp(13px,4.2cqw,16px);line-height:1.1;color:#fff;background:linear-gradient(180deg,#5a3a8a,#2c164e);box-shadow:0 3px 0 #0008}
.ck .acts button small{display:block;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:10px;opacity:.9}
.ck .acts button.red{background:linear-gradient(180deg,#e8304a,#9a0a1e)}.ck .acts button.gold{background:linear-gradient(180deg,#fff1b8,#ffc23a 60%,#e8890c);color:#5a1e00}
.ck .acts button.grn{background:linear-gradient(180deg,#2fa86c,#11573a)}
.ck .acts button:disabled{filter:grayscale(.8) brightness(.55)}
.ck .acts button.rec{box-shadow:0 0 0 3px var(--gold),0 0 12px #ffd23f}
.ck .acts button.rec::after{content:"おすすめ";position:absolute;top:-8px;left:50%;transform:translateX(-50%);font-family:"M PLUS Rounded 1c";font-weight:800;font-size:9px;background:#ffd23f;color:#6d0a1e;border-radius:6px;padding:0 5px}
.ck.playing .amt,.ck.playing .odds{display:none}
.ck:not(.playing) .acts{display:none}
`);

function casinoCustom(o){
  const ID=o.id, CAP=o.cap*10, EX=o.ext?V2C.EXT[o.ext]:null;
  let st,cc,busy=false;
  const q=x=>st.querySelector(x);
  const ctx={q,data:{},get st(){ return st; },
    msg(t,hl){ const m=q('[data-msg]'); if(m){ m.textContent=t; m.classList.toggle('hl',!!hl); } },
    alive(){ return st&&st.isConnected; },
    async wait(ms){ await sleep(ms); return st&&st.isConnected; },
    face(k){ const d=q('.dealer'); if(d){ d.src=IMG(k); d.classList.remove('talk'); void d.offsetWidth; d.classList.add('talk'); } },
    // 行動ボタンを出して、押されたものの v を返す
    acts(list){ const a=q('[data-acts]'); a.innerHTML=''; return new Promise(res=>{ list.forEach(b=>{ const e=h(`<button class="${b.cls||''} ${b.rec?'rec':''}" ${b.off?'disabled':''}>${b.label}${b.sub?`<small>${b.sub}</small>`:''}</button>`);
      e.onclick=()=>{ if(e.disabled) return; Snd.click(); a.querySelectorAll('button').forEach(x=>x.disabled=true); res(b.v); }; a.appendChild(e); }); }); },
    clearActs(){ const a=q('[data-acts]'); if(a) a.innerHTML=''; },
    histPush(v){ histPush(ID,v); },
    hold(p){ if(TI.S.pend){ TI.S.pend.res={pay:Math.floor(p)}; TI.save(); } },
    // 追加の掛け金（ダブル）。足りなければ false
    more(n){ if(!TI.S.pend||!pay(n)) return false; TI.S.pend.bet+=n; TI.save(); return true; },
  };
  function render(){
    st.innerHTML='';
    const m=h(`<div class="machine ck ${ID.toLowerCase()}">
      ${cabinet('t-casino',`<div class="screen"><div class="felt"><div class="ring"></div>
        <img class="dealer" src="${IMG(o.dealer||'t30')}">

        <div class="scene" data-scene>${o.scene(ctx)}</div>
        <div class="extShow" data-ext></div>
      </div></div>`)}
      <div class="msg" data-msg></div>
      <div class="acts" data-acts></div>
    </div>`);
    cc=creditCtl({id:ID,step:100,max:CAP,go:o.goLabel||'配る',onHow:()=>howTo(o.name?V2C.T[ID]?.name||o.name:V2C.T[ID]?.name,howText()),onGo:()=>{ if(!busy) play(); },onDraw:()=>draw()});
    m.prepend(cc.credit); m.append(cc.ctl,cc.ctl2);
    st.appendChild(m);
    const howText=()=>`${o.how}<br><br>掛け金は100あんこ（10枚）単位で、上限は${fmt(CAP)}あんこ（${o.cap}枚）。${EX?`<br>勝って増えた回だけ、<b>勝ち分だけで延長</b>を1回選べます（${EX.labels.join('か')}、当たりは1/2）。当たれば勝ち分が2倍、外れれば勝ち分は0で元の掛け金は戻ります。`:''}${o.maxNote?`<br>${o.maxNote}`:''}`;
    o.idle&&o.idle(ctx);
    drawHist();
    cc.draw();
  }
  function drawHist(){ const e=st&&q('[data-hist]'); if(e) e.innerHTML=histHtml(histGet(ID),o.hist); }
  function draw(){
    if(!st||!cc) return;
    if(!busy){ const t=(o.idleMsg||'').replace(/掛け金を決めて\s*/,''); const mx=parseFloat(o.maxPay)||0, top=mx?`最高 ${fmt(Math.floor(cc.get()*mx))}`:''; // 入れた直後に案内が空になっていた
      ctx.msg(cc.get()>0?(t===(o.goLabel||'配る')?top:t):'あんこを入れて '+(o.goLabel||'配る')); }
    o.draw&&o.draw(ctx,cc.get()||100);
  }
  async function play(){
    if(!(cc.get()>0)) return;
    const bet=cc.take();
    if(!TI.begin(ID,bet)){ cc.after(bet); ctx.msg('あんこが足りないよ'); return; }
    busy=true; cc.settle(); cc.lock(true); cc.go(null,true); ctx.msg(''); q('.machine').classList.add('playing'); // 先に busy にしないと、配っている間「あんこを入れて 配る」が出ていた
    TI.S.pend.res={pay:0}; TI.save();
    const r=await o.run(ctx,bet);
    if(!ctx.alive()||!r) return;
    drawHist();
    const total=TI.S.pend?TI.S.pend.bet:bet;
    TI.finish(ID,total,r.pay,{});
    ctx.clearActs();
    let fin=r.pay;
    if(r.pay>total){ celebrate(r.pay,total,q('[data-scene]')); ctx.msg(`${r.said||'勝ち！'}　総払出 ${fmt(r.pay)}`,true); await sleep(900); if(!ctx.alive()) return; if(EX) fin=await extend(total,r.pay); }
    else if(r.pay===total&&total>0){ ctx.msg(`${r.said||'引き分け'}　掛け金が戻った`); await sleep(1100); }
    else { Snd.lose(); ctx.msg(r.said||'負け'); await sleep(1300); }
    if(!ctx.alive()) return;
    busy=false; cc.lock(false); q('.machine').classList.remove('playing');
    TI.result(st,{pay:fin,again:()=>{ o.idle&&o.idle(ctx); cc.draw(); }});
  }
  async function extend(bet,payout){
    const net=payout-bet;
    const v=await ask({title:'勝ち分だけで延長',face:o.dealer||'t30',body:`${EX.labels[0]}か${EX.labels[1]}を当てれば ${fmt(bet+net*2)}\n外れれば ${fmt(bet)}\n見送れば ${fmt(payout)}`,
      buttons:[{label:`${EX.labels[0]}で延長`,value:0},{label:`${EX.labels[1]}で延長`,value:1},{label:`見送る ${fmt(payout)}`,value:-1,cls:'dark'}]});
    if(v===-1||!ctx.alive()) return payout;
    const r=EX.draw(), win=EX.win(v,r), fin=V2C.extend(bet,payout,win);
    const box=q('[data-ext]'); box.innerHTML='';
    box.appendChild(h(`<p>あなたの予想 ${EX.labels[v]}</p>`)); box.appendChild(cardEl(r,{w:70})); box.appendChild(h(`<p>${V2C.red(r)?'赤':'黒'}</p>`));
    Snd.drum(5); box.classList.add('show'); await sleep(900);
    TI.adjust(ID,fin-payout);
    if(win){ celebrate(fin,bet,q('[data-scene]')); ctx.msg(`延長成功 ${fmt(fin)}`,true); } else { Snd.lose(); ctx.msg(`延長は外れ。${fmt(fin)}で確定`); }
    await sleep(1100); box.classList.remove('show'); return fin;
  }
  TI.add({id:ID,no:ID,area:'C',name:o.name,img:o.dealer||'t30',sec:o.sec,kind:'luck',prices:[100,CAP],maxPay:o.maxPay,
    mount(s){ st=s; busy=false; ctx.data={}; render(); },
    unmount(){ busy=false; },
    busy:()=>busy,
  });
  return ctx;
}
