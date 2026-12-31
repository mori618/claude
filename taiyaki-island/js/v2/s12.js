/* S12 焼きたてたい焼き（2026-12-31 作り直し、森さん「焼きたては案2」= のぞいて、こげる前に取り出す）
   ふたが閉まっている間だけ焼ける。中は見えず、炎の高さが焼ける速さ（回ごとにも、焼いている間にも変わる）。
   「のぞく」でふたが開き、焼け具合（たい焼きの顔と数字）が見える。開いている間は焼けない。「もう少し焼く」か「取り出す」を選ぶ。
   のぞける回数は入れたあんこ100につき1回。最後の1回は、開けたらそのまま取り出す。こげたら0。数字のきまりは js/logic/s12.js */
(function(){
const S=S12, ID='S12', PIC=n=>`img/s12/${n}.webp`;
let st,crs,busy=false,phase='idle',heat=0,t=0,left=0,fire=null,bet=0,t0=0,last=0,raf=0,flick=0,hiss=0;
v2css('s12Css',`
.machine.s12{gap:8px}
.s12 .oven{position:relative;display:flex;flex-direction:column;flex:1 1 auto;min-height:0;width:100%;border-radius:14px;overflow:hidden;container-type:size;background:#4d2618}
.s12 .oven>svg.bg{position:absolute;inset:0;width:100%;height:100%}
.s12 .head{position:relative;flex:none;z-index:6;padding-bottom:7px;background:#2b120c}
.s12 .hud{position:relative;flex:none;z-index:6;display:flex;justify-content:space-between;align-items:baseline;padding:8px 12px 0;pointer-events:none}
.s12 .hud .credit{width:auto;justify-content:flex-start;gap:6px}
.s12 .hud small{font-weight:800;font-size:12px;color:#fff}
.s12 .hud b{font-family:"Dela Gothic One";font-weight:400;font-size:20px;color:var(--gold)}
.s12 .best{display:flex;align-items:baseline;gap:6px}.s12 .best[hidden]{display:none}
.s12 .steps{position:relative;flex:none;z-index:6;display:flex;justify-content:space-between;padding:2px 8px 0;pointer-events:none}
.s12 .steps div{width:19%;text-align:center;padding:2px 0 3px;border-radius:10px;border:2px solid transparent}
.s12 .steps img{display:block;height:min(13cqw,8cqh);margin:0 auto}
.s12 .steps b{display:block;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(12px,4.2cqw,17px);line-height:1.2;color:var(--gold)}
.s12 .steps .on{background:#c8102e;border-color:#fff}.s12 .steps .on b{color:#fff}
.s12 .area{position:relative;flex:1 1 0;min-height:0;z-index:3;container-type:size}
.s12 .mold{position:absolute;left:50%;bottom:2%;width:min(92cqw,112cqh);aspect-ratio:1.28;transform:translateX(-50%)}
.s12 .base{position:absolute;inset:0;border-radius:9%/11%;background:#2a2830;border:4px solid #121015;box-shadow:0 8px 0 #0d0b10}
.s12 .in{position:absolute;left:50%;top:54%;width:71%;transform:translate(-50%,-50%);opacity:0;transition:opacity .08s}
.s12 .lid{position:absolute;inset:0;border-radius:9%/11%;background:#3b3943;border:4px solid #121015;box-shadow:inset 0 3px 0 #ffffff22;transform-origin:50% 0;transition:transform .16s cubic-bezier(.5,0,.9,.6);z-index:4}
.s12 .lid img{position:absolute;left:50%;top:50%;width:80%;transform:translate(-50%,-50%)}
.s12 .grip{position:absolute;left:50%;top:-9%;width:17%;height:12%;transform:translateX(-50%);border-radius:10px 10px 3px 3px;background:#8a5a2c;border:4px solid #1c100a;z-index:3;transition:transform .16s cubic-bezier(.5,0,.9,.6)}
.s12 .open .lid{transform:translateY(-13%) scaleY(.36);transition:transform .34s cubic-bezier(.2,.9,.3,1.15)}
.s12 .open .grip{transform:translate(-50%,-130%);transition:transform .34s cubic-bezier(.2,.9,.3,1.15)}
.s12 .open .in{opacity:1}
.s12 .bake .lid{animation:s12r .16s linear infinite alternate}
@keyframes s12r{from{transform:translateY(-.35%)}to{transform:translateY(.35%)}}
.s12 .num{position:absolute;left:50%;bottom:2%;transform:translateX(-50%);z-index:5;padding:1px 16px 3px;border-radius:999px;background:#c8102e;border:2px solid #fff;font-family:"Dela Gothic One";font-size:clamp(18px,7cqw,28px);line-height:1.3;color:#fff;white-space:nowrap;animation:pop .25s}
.s12 .num.ng{background:#2b1a16}
.s12 .puff{position:absolute;z-index:5;width:17%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#fff 20%,#fff0 68%);pointer-events:none;animation:s12p 1.1s ease-out forwards}
.s12 .puff.k{background:radial-gradient(circle,#8a807a 20%,#8a807a00 68%);z-index:6}
@keyframes s12p{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}25%{opacity:.85}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),-260%) scale(1.5)}}
.s12 .fires{position:relative;flex:none;height:19%;margin:0 9%;padding:0 0 2.5%;display:flex;justify-content:space-between;align-items:flex-end;z-index:2}
.s12 .fires svg{will-change:transform;display:block;width:13%;height:100%;overflow:visible;transform-origin:50% 100%}
.s12 .say{position:relative;flex:none;z-index:6;min-height:21px;margin-top:3px;text-align:center;font-weight:800;font-size:14px;line-height:21px;color:#fff;pointer-events:none}
.s12 .big{position:absolute;left:50%;top:48%;z-index:7;width:min(74cqw,50cqh);transform:translate(-50%,-50%) rotate(-6deg);pointer-events:none;animation:s12u .45s cubic-bezier(.2,.9,.3,1.2)}
@keyframes s12u{from{transform:translate(-50%,-30%) rotate(0) scale(.92)}}
.s12 .big img{display:block;width:100%;filter:drop-shadow(0 8px 6px #0007)}
.s12 .card12{position:absolute;left:50%;top:80%;transform:translate(-50%,-50%);z-index:8;width:min(72cqw,280px);padding:10px;border-radius:16px;text-align:center;background:#fff8ea;box-shadow:0 0 0 3px #8a4b0f,0 10px 20px #0006;animation:pop .35s;pointer-events:none}
.s12 .card12 b{display:block;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(30px,11cqw,44px);line-height:1.1;color:#6d0a1e}
.s12 .card12 em{display:block;margin-top:4px;font-style:normal;font-family:"Dela Gothic One";font-size:13px;color:#c8102e}
.s12 .ctl.play .go,.s12 .ctl.play .add{flex:1 1 0}
.s12 .ctl.play .go small,.s12 .ctl.play .add small{display:block;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:12px;margin-top:2px}
.s12 .ctl.play .add b{font-size:18px}
`);
const q=s=>st.querySelector(s);
const say=x=>{ const e=q('[data-say]'); if(e) e.textContent=x; };
const FLAME='<svg viewBox="0 0 48 76" preserveAspectRatio="none" data-f><path d="M24 74 C-2 68 0 40 15 22 C16 34 24 34 23 2 C42 18 52 48 42 66 C38 73 31 75 24 74Z" fill="#e8481c" stroke="#5c160c" stroke-width="3" vector-effect="non-scaling-stroke"/><path d="M25 72 C11 68 12 52 21 42 C23 49 29 47 28 32 C39 44 40 70 25 72Z" fill="#ffb41f"/></svg>';
function best(){ const v=rec(ID,'best'), e=q('[data-best]'); e.parentElement.hidden=!v; e.textContent=fmt(v); }
function render(){
  st.innerHTML=''; const m=h('<div class="machine s12"></div>');
  crs=creditCtl({id:ID,step:100,max:400,go:'焼く',onHow:how,onGo:start,onDraw:v=>{ if(!busy) say(v>0?`${S.looks(v)}回のぞける`:'あんこを入れてから焼く'); }});
  const oven=h(`<div class="oven" data-o>
    <svg class="bg" viewBox="0 0 390 560" preserveAspectRatio="none">${[0,1,2,3,4,5,6,7].map(i=>`<rect x="${i*50-6}" width="48" height="560" fill="${i%2?'#532a1a':'#4d2618'}"/>`).join('')}
      <path d="M0 452H390V560H0Z" fill="#6d6058"/><path d="M0 452H390V466H0Z" fill="#8d7e74"/><path d="M26 470H364V552H26Z" fill="#1b0f0d"/></svg>
    <div class="head"><div class="hud"><span data-slot></span><span class="best" hidden><small>さいこう</small><b data-best>0</b></span></div>
    <div class="steps">${S.PAY.map((p,i)=>`<div data-s><img src="${PIC(S.IMG[i])}"><b>${p}</b></div>`).join('')}</div>
    <div class="say" data-say></div></div>
    <div class="area"><div class="mold" data-m><div class="base"></div><img class="in" data-in src="${PIC('t13')}"><div class="grip"></div><div class="lid"><img src="${PIC('lid')}"></div></div></div>
    <div class="fires">${FLAME.repeat(7)}</div>
  </div>`);
  oven.querySelector('[data-slot]').replaceWith(crs.credit);
  const pl=h(`<div class="ctl play" hidden><button class="add" data-more><b>もう少し焼く</b><small data-n2></small></button><button class="go" data-main><span></span><small data-n></small></button></div>`);
  pl.querySelector('[data-more]').onpointerdown=e=>{ e.preventDefault(); if(phase==='open') shut(); };
  pl.querySelector('[data-main]').onpointerdown=e=>{ e.preventDefault(); if(phase==='bake') peek(); else if(phase==='open') take(); };
  m.append(oven,crs.ctl,pl,crs.ctl2); st.appendChild(m); best(); ui(); crs.draw();
  [S.BURN,...S.IMG].forEach(n=>{ new Image().src=PIC(n); });
  cancelAnimationFrame(raf); last=0; loop();
}
function how(){ howTo('焼きたてたい焼き',`ふたを閉めている間、たい焼きが焼けていきます。<b>炎が高いほど早く</b>焼けます。火の強さは毎回変わります。<br>
  <b>のぞく</b>とふたが開いて、焼け具合が見えます。開いている間は焼けません。<b>取り出す</b>と、その数字の分のあんこがもらえます。もっと焼くなら<b>もう少し焼く</b>。<br>
  のぞける回数は、入れたあんこ100につき1回です。最後の1回は、開けたらそのまま取り出します。<br>
  ${S.PAY.join(' → ')} の順に焼けて、2000をすぎるとこげます。こげたら0です。`); }
// 画面の炎の高さ = 焼ける速さ
function flames(r,dt){ flick+=dt; q('.fires')?.querySelectorAll('[data-f]').forEach((f,i)=>{ const w=1+.07*Math.sin(flick*11+i*2.1)+.05*Math.sin(flick*17+i*4); f.style.transform=`scaleY(${(r*.95*w*(i%2?1:.86)).toFixed(3)})`; }); }
function puff(x,y,k){ const e=h(`<div class="puff${k?' k':''}" style="left:${x}%;top:${y}%;--dx:${Math.round((Math.random()-.5)*80)}%"></div>`); q('[data-m]').appendChild(e); setTimeout(()=>e.remove(),1100); }
function loop(){ if(!st||!st.isConnected) return; const now=clock(), dt=last?Math.min(.05,(now-last)/1000):0; last=now;
  let r=.45;
  if(fire&&phase!=='idle'){ r=S.rate(fire,t);
    if(phase==='bake'){ heat+=r*dt; t+=dt; hiss-=dt*r;
      // ふちからの湯気とじゅうじゅうの音。炎が高いほど間が短く、焼きはじめは湯気が少ない
      if(hiss<=0){ hiss=.34+.2*Math.random(); Snd.tone(2600+900*Math.random(),.05,'triangle',.012); const n=1+Math.floor(Math.min(1,heat/S.END[0])*2.4); for(let i=0;i<n;i++) puff(Math.random()<.5?-1+Math.random()*5:96+Math.random()*5,12+Math.random()*50); } } }
  flames(r,dt); raf=requestAnimationFrame(loop); }
function ui(){ const p=q('.ctl.play'), more=q('[data-more]'), main=q('[data-main]'), open=phase==='open'; crs.ctl.style.display=busy?'none':''; p.hidden=!busy; p.style.display=busy?'':'none';
  more.style.display=open?'':'none'; main.style.gridColumn=open?'':'1/-1'; main.querySelector('span').textContent=open?'取り出す':'のぞく';
  q('[data-n]').textContent=open?'':left>1?`あと${left}回`:'最後の1回。そのまま取り出す'; q('[data-n]').hidden=open; q('[data-n2]').textContent=`あと${left}回のぞける`;
  main.disabled=more.disabled=phase==='wait'; }
function mark(i){ st.querySelectorAll('[data-s]').forEach((e,k)=>e.classList.toggle('on',k===i)); }
function clear(){ q('.big')?.remove(); q('.card12')?.remove(); q('.num')?.remove(); q('[data-in]').style.opacity=''; mark(-1); }
function start(){
  if(busy||!(crs.get()>0)) return;
  bet=crs.take(); if(!TI.begin(ID,bet)){ crs.after(bet); say('あんこが足りないよ'); return; }
  crs.settle(); busy=true; crs.lock(true); t0=Date.now(); clear(); q('[data-m]').classList.remove('open');
  heat=0; t=0; hiss=.4; left=S.looks(bet); fire=S.fire(); go(); say('炎が高いほど早く焼ける');
}
function go(){ phase='bake'; q('[data-m]').classList.remove('open'); q('[data-m]').classList.add('bake'); q('.num')?.remove(); Snd.tone(150,.09,'square',.06,0,.6); ui(); }
function shut(){ go(); say('炎が高いほど早く焼ける'); }
async function peek(){
  phase='wait'; left--; ui(); const i=S.stage(heat), burn=i>=S.PAY.length, m=q('[data-m]'), me=st;
  q('[data-in]').src=PIC(burn?S.BURN:S.IMG[i]); m.classList.remove('bake'); m.classList.add('open'); say('');
  Snd.tone(420,.12,'triangle',.05,0,1.6); for(let k=0;k<5;k++) puff(15+k*17,30,burn);
  await sleep(340); if(st!==me||!m.isConnected) return;
  if(burn){ m.insertAdjacentHTML('beforeend','<div class="num ng">こげた</div>'); Snd.lose(); await sleep(250); if(m.isConnected) end(0); return; }
  m.insertAdjacentHTML('beforeend',`<div class="num">${S.PAY[i]}</div>`); mark(i); Snd.tone([520,620,780,930,1170][i],.12,'square',.05);
  if(left>0){ phase='open'; ui(); return; }
  await sleep(700); if(m.isConnected) take();
}
function take(){ phase='wait'; ui(); end(S.pay(heat)); }
function end(pay){
  let nb=false; if(pay){ TI.S.pend.res={pay}; TI.save(); nb=setRec(ID,'best',pay); }
  if(pay){ q('.num')?.remove(); q('[data-in]').style.opacity=0; q('[data-o]').insertAdjacentHTML('beforeend',`<div class="big"><img src="${PIC(S.IMG[S.stage(heat)])}"></div><div class="card12"><b>${fmt(pay)}</b>${nb?'<em>さいこう更新</em>':''}</div>`); Snd.win(); if(pay>=800) party(1500); }
  TI.finish(ID,bet,pay,{skill:pay>=bet,sec:Math.round((Date.now()-t0)/1000)});
  phase='idle'; busy=false; fire=null; crs.lock(false); ui(); best(); crs.draw(); say('');
}
TI.add({id:ID,no:'S12',area:'S',name:'焼きたてたい焼き',img:'t02',sec:20,kind:'skill',prices:[100,200,300,400],maxPay:2000,
  mount(s){ st=s; busy=false; phase='idle'; fire=null; render(); },
  unmount(){ cancelAnimationFrame(raf); busy=false; phase='idle'; fire=null; },
  busy:()=>busy,
  dev:()=>({S,get heat(){return heat;},set heat(v){heat=v;},get phase(){return phase;},get t(){return t;}}),
});
})();
