/* S48 ひとくちたい焼き屋台（2026-12-31 作り直し、森さん「案1」= 行列をさばく）
   3人まで並ぶお客の注文（ふつう・抹茶・さくら）を見て、下のボタンで空いた型に味を流し、焼けたらタップで渡す。
   注文を全部渡すと、その人の額が売り上げになる。待つ時間の帯がなくなると帰る。30秒の売り上げの合計がもらえるあんこ。
   赤い枠の人に先に渡す。お客をタップすると赤い枠が移る。入れたあんこで変わるのは型の数だけ。数字のきまりは js/logic/s48.js */
(function(){
const S=S48, ID='S48', PIC=n=>`img/s48/${n}.webp`;
const FL=[['t00','ふつう'],['t31','抹茶'],['t07','さくら']];
const WHO=[['t37','t04','t05'],['t36','t11','t05'],['t33','t08','t33'],['t38','t04','t05'],['t32','t08','t32'],['t28','t11','t05']]; // 並ぶ・もらった・帰る
let st,crs,busy=false,g=null,bet=0,last=0,raf=0,t0=0,sec=0,who=0,face=[],ended=false;
v2css('s48Css',`
.machine.s48{gap:8px;touch-action:none}
.s48 .shop{position:relative;display:flex;flex-direction:column;flex:1 1 auto;min-height:0;width:100%;border-radius:14px;overflow:hidden;container-type:size;background:#3a1d14}
.s48 .hud{position:relative;flex:none;z-index:6;display:flex;justify-content:space-between;align-items:baseline;padding:7px 12px 6px;background:#2b120c;line-height:1.1}
.s48 .hud>span{display:flex;align-items:baseline;gap:6px}.s48 .hud>span[hidden]{display:none}
.s48 .hud .credit{width:auto;justify-content:flex-start;gap:6px}
.s48 .hud small{font-weight:800;font-size:12px;color:#fff}
.s48 .hud b{font-family:"Dela Gothic One";font-weight:400;font-size:20px;color:var(--gold)}
.s48 .hud .low b{color:#ff7a5c}
.s48 .hud b.up{animation:pop .3s}
.s48 .front{position:relative;flex:none;height:42%;background:repeating-linear-gradient(90deg,#5a2f1c 0 48px,#64351f 48px 96px)}
.s48 .front::after{content:"";position:absolute;left:0;right:0;bottom:0;height:17%;background:linear-gradient(#d99a58 0 12%,#b9793f 12%)}
.s48 .c{position:absolute;top:0;bottom:0;width:33.33%;z-index:3;padding:0;border:none;background:none;display:block}
.s48 .bub{position:absolute;left:3%;right:3%;top:4%;height:30%;border-radius:12px;background:#fff8ea;border:3px solid #3a120c;display:flex;align-items:center;justify-content:center;z-index:4}
.s48 .bub img{display:block;width:32%;transition:opacity .15s}
.s48 .bub.n1 img,.s48 .bub.n2 img{width:42%}
.s48 .bub.n4 img{width:23.5%}
.s48 .bub img.got{opacity:.18}
.s48 .bar{position:absolute;left:10%;right:10%;top:35.5%;height:4.5%;min-height:6px;border-radius:4px;background:#2b120c;z-index:5;overflow:hidden}
.s48 .bar i{display:block;height:100%;width:100%;border-radius:4px;background:#ffb41f;transform-origin:0 50%}
.s48 .bar.low i{background:#e8481c}
.s48 .who{position:absolute;left:50%;bottom:15%;height:44%;transform:translateX(-50%);z-index:3}
.s48 .val{position:absolute;left:50%;bottom:2%;transform:translateX(-50%);z-index:5;padding:0 12px 2px;border-radius:999px;background:#24120f;font-family:"Dela Gothic One";font-size:clamp(14px,5cqw,20px);line-height:1.35;color:#fff}
.s48 .sel .bub{border-color:#c8102e;box-shadow:0 0 0 2px #c8102e}.s48 .sel .val{background:#c8102e}
.s48 .c.in{animation:s48in .32s cubic-bezier(.2,.8,.3,1)}
@keyframes s48in{from{transform:translateX(130%);opacity:0}}
.s48 .c.ok .who{animation:s48ok .5s ease-out}
@keyframes s48ok{30%{transform:translate(-50%,-14%)}60%{transform:translate(-50%,0)}80%{transform:translate(-50%,-6%)}}
.s48 .c.ok .bub,.s48 .c.ok .bar,.s48 .c.bye .bub,.s48 .c.bye .bar,.s48 .c.bye .val{display:none}
.s48 .c.ok .val{animation:s48up .6s ease-out forwards}
@keyframes s48up{25%{transform:translate(-50%,-90%) scale(1.35)}100%{transform:translate(-50%,-330%) scale(1.1);opacity:0}}
.s48 .c.bye .who{animation:s48bye .6s ease-in forwards}
@keyframes s48bye{25%{transform:translate(-50%,0) rotate(-5deg)}100%{transform:translate(-150%,0);opacity:0}}
.s48 .plate{position:relative;flex:1 1 0;min-height:0;margin:10px 8px 0;border-radius:18px;background:#45424e;border:4px solid #17151b;box-shadow:inset 0 3px 0 #ffffff26,0 6px 0 #0d0b10;container-type:size;display:flex;align-items:center;justify-content:center}
.s48 .grid{display:grid;grid-template-columns:repeat(3,min(29.5cqw,49cqh));gap:min(3cqw,3cqh) min(3cqw,8cqh)}
.s48 .m{position:relative;aspect-ratio:1.1;padding:0;border:none;border-radius:26%/28%;background:#17151b;box-shadow:inset 0 5px 8px #000,0 1.5px 0 #6d6a78}
.s48 .m img{position:absolute;left:9%;top:50%;width:82%;height:86%;object-fit:contain;transform:translateY(-50%);pointer-events:none}
.s48 .m svg{position:absolute;inset:-3%;width:106%;height:106%;overflow:visible;pointer-events:none}
.s48 .m rect{fill:none;stroke-width:5;stroke:#8a5a1a}
.s48 .m.ok rect{stroke:#ffd23f;stroke-width:6}
.s48 .m.ok img{animation:s48pop .28s}
@keyframes s48pop{50%{transform:translateY(-58%) scale(1.12)}}
.s48 .m.no img{animation:s48no .25s}
@keyframes s48no{25%{transform:translate(-5%,-50%)}75%{transform:translate(5%,-50%)}}
.s48 .m.lock{background:none;box-shadow:none;border:3px dashed #ffffff38;display:flex;align-items:center;justify-content:center;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:13px;color:#ffffffa8}
.s48 .say{flex:none;height:30px;line-height:34px;text-align:center;font-weight:800;font-size:14px;color:#fff}
.s48 .fly{position:absolute;z-index:9;pointer-events:none}
.s48 .card48{position:absolute;left:50%;top:71%;transform:translate(-50%,-50%);z-index:10;width:min(72cqw,280px);padding:10px;border-radius:16px;text-align:center;background:#fff8ea;box-shadow:0 0 0 3px #8a4b0f,0 10px 20px #0006;animation:pop .35s;pointer-events:none}
.s48 .card48 b{display:block;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(30px,11cqw,44px);line-height:1.1;color:#6d0a1e}
.s48 .card48 small{display:block;margin-top:3px;font-weight:800;font-size:14px;color:#6b3a12}
.s48 .card48 em{display:block;margin-top:3px;font-style:normal;font-family:"Dela Gothic One";font-size:13px;color:#c8102e}
.s48 .glad{position:absolute;bottom:15%;width:29%;z-index:3;animation:s48in .4s cubic-bezier(.2,.8,.3,1)}
.s48 .ctl.fl{grid-template-columns:1fr 1fr 1fr;gap:8px}
.s48 .ctl.fl[hidden]{display:none}
.s48 .ctl.fl button{background:#53254b;color:#fff;font-size:15px;padding:0 2px}
.s48 .ctl.fl img{display:block;height:60%;margin-bottom:1px}
.s48 .ctl.fl.full button{opacity:.6}
`);
const q=s=>st.querySelector(s), qa=s=>[...st.querySelectorAll(s)];
const say=x=>{ const e=q('[data-say]'); if(e&&e.textContent!==x) e.textContent=x; };
const on=(e,fn)=>{ e.onpointerdown=ev=>{ ev.preventDefault(); fn(ev); }; };
function cls(e,c,ms){ e.classList.remove(c); void e.offsetWidth; e.classList.add(c); if(ms) setTimeout(()=>e.classList.remove(c),ms); }
function render(){
  st.innerHTML=''; const m=h('<div class="machine s48"></div>');
  crs=creditCtl({id:ID,step:100,max:400,go:'店をあける',onHow:how,onGo:start,onDraw:v=>{ if(busy) return;
    if(v>0||!ended){ if(ended||!g||g.over) line(); molds(v); say(v>0?`型は${S.molds(v)}つ`:'あんこを入れると型が使える'); } }});
  const shop=h(`<div class="shop" data-o>
    <div class="hud"><span data-put></span><span data-sales hidden><small>売り上げ</small><b data-sum>0</b></span><span data-time hidden><small>あと</small><b data-sec></b></span><span data-bw><small>さいこう</small><b data-best>0</b></span></div>
    <div class="front">${[0,1,2].map(i=>`<button class="c" data-c="${i}" style="left:${i*33.33}%"></button>`).join('')}</div>
    <div class="plate"><div class="grid">${'<button class="m"></button>'.repeat(6)}</div></div>
    <div class="say" data-say></div></div>`);
  shop.querySelector('[data-put]').appendChild(crs.credit);
  const fl=h(`<div class="ctl fl" hidden>${FL.map(([n,t],i)=>`<button data-f="${i}"><img src="${PIC(n)}">${t}</button>`).join('')}</div>`);
  m.append(shop,crs.ctl,fl,crs.ctl2); st.appendChild(m);
  qa('[data-f]').forEach(b=>on(b,()=>bake(+b.dataset.f))); qa('.m').forEach((b,i)=>on(b,()=>give(i))); qa('[data-c]').forEach((b,i)=>on(b,()=>{ if(!busy||!g.cust[i]) return; g.pick(i); sel(); Snd.tick(); }));
  WHO.flat().forEach(n=>{ new Image().src=PIC(n); });
  ended=false; g=null; best(); ui(); crs.draw(); cancelAnimationFrame(raf); last=0; loop();
}
function how(){ howTo('ひとくちたい焼き屋台',`下のボタンで味を選ぶと、空いた型で焼けます。<b>黄色い輪がつながったら</b>焼き上がり。タップすると、お客に渡します。<br>
  注文を全部渡すと、その人の額が売り上げになります。帯がなくなると、お客は帰ってしまいます。<br>
  <b>赤い枠</b>のお客に先に渡します。お客をタップすると、先に渡す人を変えられます。<br>
  ${S.TIME}秒の売り上げの合計が、もらえるあんこです。注文が多い人ほど高く、1個${S.VAL[1]}・2個${S.VAL[2]}・3個${S.VAL[3]}・4個${S.VAL[4]}です。<br>
  あんこを100入れると型が3つ使え、100ふやすごとに1つふえます（400で6つ）。`); }
function best(){ const v=rec(ID,'best'); q('[data-best]').textContent=fmt(v); q('[data-bw]').style.visibility=v?'':'hidden'; }
function ui(){ crs.ctl.style.display=busy?'none':''; q('.fl').hidden=!busy; q('[data-put]').hidden=busy; q('[data-sales]').hidden=q('[data-time]').hidden=!busy; }
// 次のお客3人を並べる
function line(){ ended=false; q('.card48')?.remove(); qa('.glad').forEach(e=>e.remove()); g=S.make(S.molds(100)); [0,1,2].forEach(i=>come(i)); sel(); }
function come(i){ const c=g.cust[i], e=q(`[data-c="${i}"]`); face[i]=WHO[who++%WHO.length];
  e.className='c'; e.innerHTML=`<span class="bub n${c.n}">${c.want.map(w=>`<img src="${PIC(FL[w.f][0])}">`).join('')}</span><span class="bar"><i></i></span><img class="who" src="${PIC(face[i][0])}"><span class="val">${c.val}</span>`; cls(e,'in',340); }
function sel(){ qa('[data-c]').forEach((e,i)=>e.classList.toggle('sel',!!g.cust[i]&&g.sel===i)); }
function molds(v){ const n=v>0?S.molds(v):0; if(g&&!busy) g.molds=Array(n).fill(null); qa('.m').forEach((e,i)=>{ e.className='m'+(i<n?'':' lock'); e.innerHTML=i<n?'':(n?i===n:i===0)?'+100':''; e.dataset.k=''; }); }
function start(){
  if(busy||!(crs.get()>0)) return;
  bet=crs.take(); if(!TI.begin(ID,bet)){ crs.after(bet); say('あんこが足りないよ'); return; }
  crs.settle(); busy=true; crs.lock(true); t0=Date.now(); sec=S.TIME; if(!g||g.over) line(); g.n=S.molds(bet); molds(bet); g.molds=Array(g.n).fill(null);
  q('[data-sum]').textContent='0'; q('[data-sec]').textContent=sec+'秒'; q('[data-time]').classList.remove('low'); ui(); last=0; setRec(ID,'n',rec(ID,'n')+1); tip(); Snd.tone(660,.1,'square',.05); Snd.tone(880,.16,'square',.05,.1);
}
// はじめの3回だけ、次にすることを1つずつ出す
function tip(){ if(rec(ID,'n')>3){ say(''); return; } say(g.sold?'先に渡す人は、タップで選べる':g.molds.some(m=>m&&m.ok)?'焼けたらタップで渡す':'注文を見て、味を選ぶ'); }
function bake(f){ if(!busy) return; const i=g.bake(f); if(i<0){ Snd.tone(170,.07,'triangle',.05); return; } Snd.tone(300,.09,'triangle',.07,0,.7); Snd.tone(2600,.12,'triangle',.012,.06);
  const e=qa('.m')[i]; e.className='m'; e.innerHTML=`<img src="${PIC(FL[f][0])}"><svg viewBox="0 0 110 100"><rect x="2" y="2" width="106" height="96" rx="28" pathLength="100" stroke-dasharray="0 100"/></svg>`; full(); }
function full(){ q('.fl').classList.toggle('full',!g.molds.includes(null)); }
function give(i){ if(!busy||!g.molds[i]) return; const e=qa('.m')[i], r=g.give(i); if(!r){ cls(e,'no',260); Snd.tone(170,.07,'triangle',.05); return; }
  const o=q('[data-o]'), R=o.getBoundingClientRect(), a=e.querySelector('img').getBoundingClientRect(), ce=q(`[data-c="${r.to}"]`), ic=ce.querySelectorAll('.bub img')[r.k], b=ic.getBoundingClientRect();
  const f=h(`<img class="fly" src="${PIC(FL[r.f][0])}" style="left:${a.left-R.left}px;top:${a.top-R.top}px;width:${a.width}px">`); o.appendChild(f);
  f.animate([{transform:'none'},{transform:`translate(${(b.left-a.left)*.6}px,${(b.top-a.top)*.75-14}px) scale(${(1+b.width/a.width)/2})`,offset:.55},{transform:`translate(${b.left-a.left+(b.width-a.width)/2}px,${b.top-a.top+(b.height-a.height)/2}px) scale(${b.width/a.width})`}],{duration:210,easing:'ease-out',fill:'forwards'}); setTimeout(()=>f.remove(),220);
  e.className='m'; e.innerHTML=''; ic.classList.add('got'); full(); Snd.tone(700+r.k*110,.07,'square',.045);
  if(r.done){ ce.classList.remove('in','sel'); ce.classList.add('ok'); ce.querySelector('.who').src=PIC(face[r.to][1]); clearLater(ce);
    TI.S.pend.res={pay:g.sum}; TI.save(); const s=q('[data-sum]'); s.textContent=fmt(g.sum); cls(s,'up',300); if(r.c.n>=4) Snd.win(); else Snd.coin(); }
  sel(); tip(); }
function clearLater(e){ setTimeout(()=>{ if(e.classList.contains('ok')||e.classList.contains('bye')){ e.className='c'; e.innerHTML=''; } },620); }
function loop(){ if(!st||!st.isConnected) return; const now=clock(), dt=last?Math.min(.05,(now-last)/1000):0; last=now;
  if(busy&&g){ for(const [k,i] of g.step(dt)){
      if(k==='ready'){ const e=qa('.m')[i]; e.classList.add('ok'); e.querySelector('img').style.opacity=''; e.querySelector('rect').setAttribute('stroke-dasharray','100 0'); Snd.tone(1320,.06,'square',.035); tip(); }
      if(k==='come'){ come(i); sel(); }
      if(k==='leave'){ const e=q(`[data-c="${i}"]`); e.classList.remove('in','sel'); e.classList.add('bye'); e.querySelector('.who').src=PIC(face[i][2]); clearLater(e); Snd.tone(300,.14,'triangle',.05); Snd.tone(230,.2,'triangle',.05,.12); sel(); } }
    const ms=qa('.m'); g.molds.forEach((m,i)=>{ if(m&&!m.ok){ const p=m.t/S.COOK; ms[i].querySelector('rect').setAttribute('stroke-dasharray',`${(p*100).toFixed(1)} 100`); ms[i].querySelector('img').style.opacity=(.28+.42*p).toFixed(2); } });
    g.cust.forEach((c,i)=>{ if(!c) return; const b=q(`[data-c="${i}"] .bar`), p=Math.max(0,c.wait/c.full); b.firstChild.style.transform=`scaleX(${p.toFixed(3)})`; b.classList.toggle('low',p<.35); });
    const s=Math.ceil(Math.max(0,S.TIME-g.t)); if(s!==sec){ sec=s; q('[data-sec]').textContent=s+'秒'; if(s<=5&&s>0){ q('[data-time]').classList.add('low'); Snd.tick(); } }
    if(g.over) end(); }
  raf=requestAnimationFrame(loop); }
function end(){
  const pay=g.sum, nb=pay>0&&setRec(ID,'best',pay);
  qa('[data-c]').forEach(e=>{ e.className='c'; e.innerHTML=''; }); q('.fl').classList.remove('full');
  q('.front').insertAdjacentHTML('beforeend',(pay?['t11','t08','t04']:['t05']).map((n,i,a)=>`<img class="glad" src="${PIC(n)}" style="left:${a.length>1?3+i*32.5:35.5}%">`).join(''));
  q('[data-o]').insertAdjacentHTML('beforeend',`<div class="card48"><b>${fmt(pay)}</b><small>${pay?g.sold+'人に売れた':'1人も間に合わなかった'}</small>${nb?'<em>さいこう更新</em>':''}</div>`);
  if(pay){ Snd.win(); if(pay>=400) party(1500); } else Snd.lose();
  TI.finish(ID,bet,pay,{skill:pay>=bet,sec:Math.round((Date.now()-t0)/1000)});
  busy=false; ended=true; ui(); best(); crs.lock(false); molds(0); say('');
}
TI.add({id:ID,no:'S48',area:'S',name:'ひとくちたい焼き屋台',img:'t04',sec:35,kind:'skill',prices:[100,200,300,400],maxPay:'変動',
  mount(s){ st=s; busy=false; render(); },
  unmount(){ cancelAnimationFrame(raf); busy=false; g=null; },
  busy:()=>busy,
  dev:()=>({S,get g(){return g;},get phase(){return busy?'play':'idle';},get heat(){return g?g.t:0;}}),
});
})();
