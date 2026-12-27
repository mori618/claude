/* 小型台の共通の枠
   入れたあんこ・筐体・ボタン・精算・結果画面をまとめる。台ごとに書くのは「画面」と「遊び（play）」だけ。
   入れたあんこが多いほど遊びが有利になる（100ごとに1段。段の数は prices の数）。報酬は台ごとに play が決め、入れた額では変わらない。
   o = {id,no,name,img,sec,kind,prices:[段ごとの額],note(p,k)（その段で有利になること）,maxPay,
        scene(ctx)→html（.paper の中身）, idle(ctx)（待機の盤面。段が変わったときも呼ぶ）, ready(ctx)→まだ始められない理由,
        play(ctx)→{ok,pay}, how:html, go:'スタート', rounds:3 } */
'use strict';
v2css('kitCss',`
.sm .paper{display:flex;flex-direction:column}
.sm .nHud .chip3 i{width:11px;height:11px}
.sm .paper .nHud{background:repeating-linear-gradient(90deg,transparent 0 calc(25% - 2px),#5a0412 calc(25% - 2px) 25%),radial-gradient(circle at 50% 120%,#ffffff55 0 30%,transparent 31%) 0 0/25% 100% repeat-x,linear-gradient(180deg,#e0263f,#a8102a);box-shadow:0 3px 0 #ffd23f}
.sm .stage{position:relative;flex:1;min-height:0;margin-top:24px}
.sm .pop{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);z-index:8;font-family:"Dela Gothic One";font-size:clamp(18px,6.4cqw,28px);color:#fff;-webkit-text-stroke:2px #6d0a1e;paint-order:stroke fill;white-space:nowrap;pointer-events:none;animation:pop .3s}
.sm .pop.ok{color:var(--gold)}.sm .pop.ng{color:#cfe2ff;-webkit-text-stroke-color:#1f3f86}
.sm .timer{position:absolute;left:8px;right:8px;bottom:6px;height:6px;border-radius:3px;background:#0002;z-index:7;overflow:hidden;pointer-events:none}
.sm .timer i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#ff9e1b,#ffd23f);border-radius:3px}
.sm .timer.low i{background:#ff4a6a}
.sm .face{position:absolute;z-index:6;pointer-events:none;filter:drop-shadow(0 3px 3px #0005)}
.sm .say{position:absolute;z-index:7;padding:3px 10px;border-radius:12px;background:#fff;box-shadow:0 0 0 2px #6d0a1e,0 3px 0 #6d0a1e;font-weight:800;font-size:clamp(11px,3.4cqw,14px);color:#6d0a1e;white-space:nowrap;pointer-events:none;animation:pop .25s}
`);
function smallMachine(o){
  const ID=o.id; let st,crs,busy=false,ending=false,starting=false,dead=false,press=null,rafs=new Set();
  const q=s=>st.querySelector(s);
  const ctx={
    get st(){ return st; }, q, get paper(){ return q('.paper'); }, get stage(){ return q('.stage'); },
    price:0, idx:0, data:{},
    alive:()=>!dead&&st&&st.isConnected,
    msg(t,hl){ const m=q('[data-msg]'); if(!m) return; m.textContent=t; m.classList.toggle('hl',!!hl); },
    btn(t,dis){ const b=q('[data-go]'); if(!b) return; b.querySelector('span').textContent=t; b.disabled=!!dis; },
    hud(t){ const e=q('[data-hud]'); if(e) e.innerHTML=t; },
    onBtn(fn){ press=fn; },
    async wait(ms){ await sleep(ms); return ctx.alive(); },
    // 毎フレーム fn(経過秒) を呼ぶ。fn が undefined 以外を返したら終わってその値を返す
    frame(fn){ const t0=clock(); return new Promise(res=>{ let id; const f=()=>{ rafs.delete(id); if(!ctx.alive()){ res(null); return; } const v=fn((clock()-t0)/1000); if(v!==undefined){ res(v); return; } id=requestAnimationFrame(f); rafs.add(id); }; id=requestAnimationFrame(f); rafs.add(id); }); },
    chips(n){ const c=q('[data-chips]'); if(c) c.innerHTML='<i></i>'.repeat(n); },
    chip(k,ok){ const c=q('[data-chips]')?.children[k]; if(c) c.className=ok?'ok':'ng'; },
    pop(t,ok,where){ (where||ctx.stage).querySelector(':scope>.pop')?.remove(); const e=h(`<div class="pop ${ok?'ok':'ng'}">${t}</div>`); (where||ctx.stage).appendChild(e); setTimeout(()=>e.remove(),1200); ok?Snd.coin():Snd.lose(); },
    // 残り時間の帯。set(残り/全体)
    timer(){ ctx.stage.querySelector('.timer')?.remove(); const e=h(`<div class="timer"><i style="width:100%"></i></div>`); ctx.stage.appendChild(e); return {set(r){ e.firstChild.style.width=Math.max(0,r*100)+'%'; e.classList.toggle('low',r<.25); },remove(){ e.remove(); }}; },
    say(t,x,y){ ctx.stage.querySelector('.say')?.remove(); const e=h(`<div class="say" style="left:${x}%;top:${y}%;transform:translate(-50%,-100%)">${t}</div>`); ctx.stage.appendChild(e); setTimeout(()=>e.remove(),1500); },
    pt(e,el){ const r=(el||ctx.stage).getBoundingClientRect(); return {x:(e.clientX-r.left)/r.width*100,y:(e.clientY-r.top)/r.height*100,w:r.width,h:r.height}; },
  };
  // ミニゲーム台の決まり（2026-12-23 森さん）
  // 入れたあんこが多いほど遊びが有利になる（100ごとに1段、o.prices の数だけ段がある）。配当は入れた額では変わらない。
  // 成功したら報酬ルーレットが回り、止まった数のあんこがもらえる。たまに金のボーナスルーレットになる。
  const LV=o.prices.length;
  const lvOf=v=>Math.max(0,Math.min(LV-1,Math.floor(v/100)-1));
  const setLv=k=>{ ctx.idx=k; ctx.price=o.prices[k]; };
  function render(){
    st.innerHTML='';
    const m=h(`<div class="machine sm ${ID.toLowerCase()} ${o.cls||''}"></div>`);
    crs=creditCtl({id:ID,step:100,max:100*LV,go:o.go||'スタート',onHow:()=>howTo(o.name,howText()),
      onGo:e=>{ if(!busy) start(); else if(press) press(e); },
      onDraw:v=>{ if(busy||ending||starting) return; /* 始める途中（入れたあんこを掛け金に移す間）は段を変えない */ const k=lvOf(v); if(k!==ctx.idx){ setLv(k); o.idle&&o.idle(ctx); }
        ctx.msg(v>0?(o.note?o.note(o.prices[k],k):''):'あんこを入れて '+(o.go||'スタート')); }});
    m.append(crs.credit);
    m.insertAdjacentHTML('beforeend',cabinet('t-mini',`<div class="screen"><div class="paper">
      <div class="nHud"><span data-hud>${o.hud||''}</span><span class="chip3" data-chips>${'<i></i>'.repeat(o.rounds||0)}</span></div>
      <div class="stage"></div></div></div>`));
    m.insertAdjacentHTML('beforeend',`<div class="msg" data-msg></div>`);
    m.append(crs.ctl,crs.ctl2);
    st.appendChild(m);
    ctx.stage.innerHTML=o.scene(ctx);
    setLv(lvOf(crs.get())); o.idle&&o.idle(ctx);
    crs.draw();
  }
  // 料金でコースを選んでいたころの説明を外し、今の決まりを足す
  function howText(){
    return `${o.how}<br><b>+100</b>を押すたびにあんこを入れます。ゲームが終わると、入れたあんこは0に戻ります。`;
  }
  async function start(){
    const v=crs.get(); if(!(v>0)) return;
    setLv(lvOf(v));
    if(o.ready){ const e=o.ready(ctx); if(e){ ctx.msg(e,true); Snd.lose(); return; } }
    starting=true; const bet=crs.take();
    if(!TI.begin(ID,bet)){ starting=false; crs.after(bet); ctx.msg('あんこが足りないよ'); return; }
    crs.settle();
    busy=true; starting=false; crs.lock(true); press=null; ctx.data={}; const t0=Date.now();
    if(o.rounds) ctx.chips(o.rounds);
    let r;
    try{ r=await o.play(ctx); }catch(err){ console.error(err); r={ok:false}; }
    if(!ctx.alive()) return;
    press=null;
    // 報酬の出し方は台ごとに決める（play が返す r.pay）。入れたあんこの額では変わらない
    const pay=r.ok?(r.pay||0):0;
    if(pay>0){ TI.S.pend.res={pay}; TI.save(); }
    if(!ctx.alive()) return;
    TI.finish(ID,bet,pay,{skill:o.kind==='luck'?undefined:!!r.ok,sec:Math.round((Date.now()-t0)/1000)});
    // 終わりの演出が出ている間は盤面を戻さない（遊んだ結果を見せたまま）
    ending=true; busy=false; crs.lock(false); ctx.btn(o.go||'スタート',false);
    ctx.msg(r.ok?(o.kind==='luck'?'当たり！':'成功！'):(r.failMsg||'ざんねん'));
    TI.result(st,{pay,again:()=>{ ending=false; crs.draw(); o.idle&&o.idle(ctx); }});
  }
  TI.add({id:ID,no:o.no,area:'S',name:o.name,img:o.img,sec:o.sec,kind:o.kind||'skill',prices:o.prices,maxPay:o.maxPay,
    mount(s){ st=s; busy=false; ending=false; dead=false; press=null; render(); },
    unmount(){ dead=true; busy=false; press=null; rafs.forEach(cancelAnimationFrame); rafs.clear(); o.unmount&&o.unmount(ctx); },
    busy:()=>busy,
  });
  return ctx;
}
/* ゆっくり近づける */
const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=ri(i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; }

