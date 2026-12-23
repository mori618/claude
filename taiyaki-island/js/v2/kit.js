/* 小型台の共通の枠（統合仕様書2.3 第03章）
   料金コース・筐体・発車ボタン・成功後の銀金・精算・結果画面をまとめる。
   台ごとに書くのは「画面」と「遊び（play）」だけ。
   o = {id,no,name,img,sec,kind,prices,note(p,k),pays(p)|fixed:[通常,銀,金],even:{price,pay}（元返し専用コース）,
        scene(ctx)→html（.paper の中身）, idle(ctx)（待機の盤面を描く。料金を変えたときも呼ぶ）,
        play(ctx)→{ok,label,tip,face}, how:html, go:'スタート', btnImg, glow:'切符', rounds:3 } */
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
  const ID=o.id; let st,crs,busy=false,dead=false,press=null,rafs=new Set();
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
  const table=p=>o.fixed||(o.pays?o.pays(p):V2.SPAY[p]);
  // 遊びの難しさは標準のコース（o.std、なければ2番目）に固定し、配当は入れたあんこに比例させる
  const STD=o.std!=null?o.std:Math.min(1,o.prices.length-1), SP=o.prices[STD];
  const payFor=(bet,g)=>Math.round(table(SP)[g]*bet/SP/10)*10;
  const goal=bet=>bet>0?`${o.kind==='luck'?'当たれば':'成功で'} ${fmt(payFor(bet,0))}`:'あんこを入れて '+(o.go||'スタート');
  function render(){
    st.innerHTML='';
    const m=h(`<div class="machine sm ${ID.toLowerCase()} ${o.cls||''}"></div>`);
    crs=creditCtl({id:ID,step:100,max:o.max||1000,go:o.go||'スタート',onHow:()=>howTo(o.name,howText()),
      onGo:e=>{ if(!busy) start(); else if(press) press(e); },
      onDraw:v=>{ if(!busy) ctx.msg(goal(v)); }});
    m.append(crs.credit);
    m.insertAdjacentHTML('beforeend',cabinet('t-mini',`<div class="screen"><div class="paper">
      <div class="nHud"><span data-hud>${o.hud||''}</span><span class="chip3" data-chips>${'<i></i>'.repeat(o.rounds||0)}</span></div>
      <div class="stage"></div></div></div>`));
    m.insertAdjacentHTML('beforeend',`<div class="msg" data-msg></div>`);
    m.append(crs.ctl,crs.ctl2);
    st.appendChild(m);
    ctx.stage.innerHTML=o.scene(ctx);
    ctx.price=SP; ctx.idx=STD; o.idle&&o.idle(ctx);
    crs.draw();
  }
  // 料金でコースを選んでいたころの説明を外し、今の決まりを足す
  function howText(){
    const parts=String(o.how).split('<br>').filter(t=>!/料金/.test(t));
    const n=o.note?o.note(SP,STD):'';
    return parts.join('<br>')+`<br>${n?`この台は ${n}。`:''}<b>+100</b>を押すたびにあんこを入れます。入れたあんこが多いほど、もらえる額も同じ割合で増えます。ゲームが終わると、入れたあんこは0に戻ります。`;
  }
  function best(){}
  async function start(){
    if(!(crs.get()>0)) return;
    ctx.price=SP; ctx.idx=STD;
    if(o.ready){ const e=o.ready(ctx); if(e){ ctx.msg(e,true); Snd.lose(); return; } }
    const bet=crs.take();
    if(!TI.begin(ID,bet)){ crs.after(bet); ctx.msg('あんこが足りないよ'); return; }
    crs.settle();
    busy=true; crs.lock(true); press=null; ctx.data={}; const t0=Date.now();
    if(o.rounds) ctx.chips(o.rounds);
    let r;
    try{ r=await o.play(ctx); }catch(err){ console.error(err); r={ok:false,tip:'うまく動かなかったので、不成功として精算しました。'}; }
    if(!ctx.alive()) return;
    press=null;
    let pay=0,g=0;
    if(r.ok){
      const d=ri(100); g=V2.grade(d); pay=payFor(bet,g);
      TI.S.pend.res={pay}; TI.save();
      await showGrade(q('.paper'),g,(o.glow?`${o.glow}が${['光った','銀に光った','金に光った'][g]}`:'')+(r.label?'　'+r.label:''));
    }
    if(!ctx.alive()) return;
    TI.finish(ID,bet,pay,{skill:o.kind==='luck'?undefined:!!r.ok,sec:Math.round((Date.now()-t0)/1000)});
    busy=false; crs.lock(false); ctx.btn(o.go||'スタート',false);
    ctx.msg(r.ok?(o.kind==='luck'?'当たり！':'成功！'):(r.failMsg||'ざんねん'));
    TI.result(st,{bet,pay,tip:r.tip,face:r.face||(r.ok?(g?'t08':'t02'):'t15'),again:()=>{ crs.draw(); o.idle&&o.idle(ctx); }});
  }
  TI.add({id:ID,no:o.no,area:'S',name:o.name,img:o.img,sec:o.sec,kind:o.kind||'skill',prices:o.prices,maxPay:o.fixed?o.fixed[2]:(o.pays?o.pays(o.prices[o.prices.length-1])[2]:V2.SPAY[o.prices[o.prices.length-1]][2]),
    mount(s){ st=s; busy=false; dead=false; press=null; render(); },
    unmount(){ dead=true; busy=false; press=null; rafs.forEach(cancelAnimationFrame); rafs.clear(); o.unmount&&o.unmount(ctx); },
    busy:()=>busy,
  });
  return ctx;
}
/* ゆっくり近づける */
const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=ri(i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; }
