/* S24 焼きたて空中配達（2027-01-01 作り直し、森さん「空中配達は案3」= 降ってくるのを袋で受ける）
   指を横へすべらせて袋を動かし、降ってくるたい焼きを受ける。受けた額が袋にたまる。こげたのを受けると袋の中はなくなって終わり。
   いつでも「届ける」で、袋の中の額をもらって終われる。入れたあんこで変わるのは降ってくる速さだけ。数字のきまりは js/logic/s24.js */
(function(){
const S=S24, ID='S24', PIC=n=>`img/s24/${n}.webp`, KIND=['t00','t07','t30'], SPN=['ふつう','ゆっくり','もっとゆっくり','いちばんゆっくり'], GAIN=1.35;
let st,crs,busy=false,g=null,bet=0,last=0,raf=0,t0=0,to=.5,els=[],demo=[],drag=null,W=370,H=400,pile=[],step=0,ended=false;
v2css('s24Css',`
.machine.s24{gap:8px;touch-action:none}
.s24 .town{position:relative;display:flex;flex-direction:column;flex:1 1 auto;min-height:0;width:100%;border-radius:14px;overflow:hidden;container-type:size;background:#ffe2b8}
.s24 .head{position:relative;flex:none;z-index:8;background:#2b120c;padding:7px 12px 6px}
.s24 .hud{display:flex;justify-content:space-between;align-items:baseline;line-height:1.1}
.s24 .hud>span{display:flex;align-items:baseline;gap:6px}.s24 .hud>span[hidden]{display:none}
.s24 .hud .credit{width:auto;justify-content:flex-start;gap:6px}
.s24 .hud small{font-weight:800;font-size:12px;color:#fff}
.s24 .hud b{font-family:"Dela Gothic One";font-weight:400;font-size:20px;color:var(--gold)}
.s24 .hud b.up{animation:pop .25s}
.s24 .say{height:20px;line-height:22px;text-align:center;font-weight:800;font-size:14px;color:#fff}
.s24 .sky{position:relative;flex:1 1 0;min-height:0;overflow:hidden;background:linear-gradient(#ffcf9a 0 40%,#ffe2b8 40%)}
.s24 .sky>svg{position:absolute;left:0;width:100%;display:block}
.s24 .it{position:absolute;left:0;top:0;width:13.5%;z-index:3;will-change:transform;pointer-events:none}
.s24 .it img{display:block;width:100%}
.s24 .it b{position:absolute;left:50%;top:82%;transform:translateX(-50%);padding:0 7px 1px;border-radius:9px;background:#24120fe8;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(12px,3.9cqw,16px);line-height:1.35;color:#fff}
.s24 .it.gone{transition:opacity .35s;opacity:0}
.s24 .man{position:absolute;left:0;bottom:22px;width:18%;aspect-ratio:82/86;z-index:4;will-change:transform;pointer-events:none}
.s24 .man .bag{position:absolute;left:0;bottom:0;width:100%;z-index:3;overflow:visible;display:block}
.s24 .man .p{position:absolute;right:62%;bottom:-3%;width:134%;z-index:1;transform:scaleX(-1)}
.s24 .man .pile{position:absolute;left:0;right:0;bottom:70%;height:60%;z-index:2}
.s24 .man .pile img{position:absolute;bottom:0;width:66%}
.s24 .man.hit .bag{animation:s24b .22s}
@keyframes s24b{40%{transform:scale(1.08,.92)}}
.s24 .man .bag,.s24 .man .pile{transform-origin:50% 100%}
.s24 .plus{position:absolute;z-index:7;left:50%;bottom:22%;transform:translateX(-50%);font-family:"Dela Gothic One";font-size:clamp(18px,6.4cqw,26px);color:#fff;-webkit-text-stroke:5px #6d0a1e;paint-order:stroke fill;white-space:nowrap;animation:s24u .7s ease-out forwards;pointer-events:none}
.s24 .plus.ng{color:#fff;-webkit-text-stroke-color:#2b1a16;animation:pop .25s}
@keyframes s24u{60%{opacity:1}100%{transform:translate(-50%,-30%);opacity:0}}
.s24 .smoke{position:absolute;left:50%;bottom:90%;width:60%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#8a807a 20%,#8a807a00 68%);z-index:6;animation:s24s 1s ease-out forwards;pointer-events:none}
@keyframes s24s{0%{opacity:0;transform:translate(-50%,40%) scale(.4)}25%{opacity:.9}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),-140%) scale(1.8)}}
.s24 .big{position:absolute;left:50%;top:34%;z-index:9;width:min(56cqw,40cqh);transform:translate(-50%,-50%);animation:s24g .4s cubic-bezier(.2,.9,.3,1.2);pointer-events:none}
@keyframes s24g{from{transform:translate(-50%,-30%) scale(.9)}}
.s24 .card24{position:absolute;left:50%;top:62%;transform:translate(-50%,-50%);z-index:10;width:min(72cqw,280px);padding:10px;border-radius:16px;text-align:center;background:#fff8ea;box-shadow:0 0 0 3px #8a4b0f,0 10px 20px #0006;animation:pop .35s;pointer-events:none}
.s24 .card24 b{display:block;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(30px,11cqw,44px);line-height:1.1;color:#6d0a1e}
.s24 .card24 small{display:block;margin-top:3px;font-weight:800;font-size:14px;color:#6b3a12}
.s24 .card24 em{display:block;margin-top:3px;font-style:normal;font-family:"Dela Gothic One";font-size:13px;color:#c8102e}
.s24 .ctl.mv{grid-template-columns:1.75fr 1fr}
.s24 .ctl.mv[hidden]{display:none}
.s24 .ctl.mv .pad{background:#53254b;color:#fff;font-size:clamp(14px,4.4cqw,17px);touch-action:none}
.s24 .ctl.mv .pad:active{transform:none}
`);
const q=s=>st.querySelector(s);
const say=x=>{ const e=q('[data-say]'); if(e&&e.textContent!==x) e.textContent=x; };
function re(e,c){ e.classList.remove(c); void e.offsetWidth; e.classList.add(c); }
const K='stroke="#2a1610" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"';
const cloud=(x,y,k)=>`<path transform="translate(${x} ${y}) scale(${k})" opacity=".8" d="M8 34C-6 34-4 14 12 15 14-2 40-4 46 10 62 2 76 16 68 26 72 34 64 36 58 34Z" fill="#fff"/>`;
const win=(x,y)=>`<rect x="${x}" y="${y}" width="18" height="20" rx="2" fill="#fff1c4" ${K}/>`;
const TOWN=`<svg viewBox="0 0 390 170" style="bottom:0"><path d="M-40 26h110v120h-110Z" fill="#e2b083" ${K}/><path d="M-46 17H76v11H-46Z" fill="#7a4a30" ${K}/>${win(30,52)}${win(30,96)}<path d="M300 54h130v92h-130Z" fill="#eec79a" ${K}/><path d="M291 54L365 20 439 54Z" fill="#a8402f" ${K}/>${win(320,84)}<rect y="146" width="390" height="24" fill="#8a5a38"/><rect y="146" width="390" height="6" fill="#b9793f"/></svg>`;
const SKY=`<svg viewBox="0 0 390 140" style="top:0">${cloud(18,54,1)}${cloud(270,88,1.2)}</svg>`;
const BAG=`<svg class="bag" viewBox="0 0 82 86"><path d="M0 6 L4 86H78L82 6Z" fill="#dba866" ${K}/><path d="M0 6 L7 0 14 6 21 0 27 6 34 0 41 6 48 0 55 6 61 0 68 6 75 0 82 6 81 17H1Z" fill="#c48d4a" ${K}/></svg>`;
function render(){
  st.innerHTML=''; const m=h('<div class="machine s24"></div>');
  crs=creditCtl({id:ID,step:100,max:400,go:'受ける',onHow:how,onGo:start,onDraw:v=>{ if(busy) return; if(v>0&&ended) wait(); if(!ended) say(v>0?`降ってくる速さ ${SPN[S.lv(v)]}`:'あんこを入れてから受ける'); }});
  const town=h(`<div class="town" data-o><div class="head"><div class="hud"><span data-put></span><span data-in hidden><small>袋の中</small><b data-sum>0</b></span><span data-nw hidden><small>あと</small><b data-n></b></span><span data-bw><small>さいこう</small><b data-best>0</b></span></div><div class="say" data-say></div></div>
    <div class="sky" data-sky>${SKY}${TOWN}<div data-its></div><div class="man" data-man><img class="p" src="${PIC('t38')}"><div class="pile" data-pile></div>${BAG}</div></div></div>`);
  town.querySelector('[data-put]').appendChild(crs.credit);
  const mv=h('<div class="ctl mv" hidden><button class="pad" data-pad>横へすべらせて動かす</button><button class="go" data-end>届ける</button></div>');
  m.append(town,crs.ctl,mv,crs.ctl2); st.appendChild(m);
  for(const e of [q('[data-pad]'),q('[data-sky]')]){
    e.onpointerdown=ev=>{ if(!busy||drag) return; ev.preventDefault(); drag={id:ev.pointerId,x:ev.clientX}; try{ e.setPointerCapture(ev.pointerId); }catch(_){} };
    e.onpointermove=ev=>{ if(!drag||drag.id!==ev.pointerId) return; const c=S.X; to=Math.max(c[0],Math.min(c[1],to+(ev.clientX-drag.x)*GAIN/W)); drag.x=ev.clientX; };
    e.onpointerup=e.onpointercancel=ev=>{ if(drag&&drag.id===ev.pointerId) drag=null; }; }
  q('[data-end]').onpointerdown=ev=>{ ev.preventDefault(); if(busy&&g.deliver()) end(); };
  ['t00','t07','t30','t23','t04','t05'].forEach(n=>{ new Image().src=PIC(n); });
  wait(); best(); ui(); crs.draw(); cancelAnimationFrame(raf); last=0; loop();
}
function how(){ howTo('焼きたて空中配達',`指を横へすべらせて袋を動かし、降ってくるたい焼きを受けます。受けた額が、袋の中にたまります。<br>
  <b>届ける</b>を押すと、袋の中の額をもらって終わります。最後まで受けても届きます。<br>
  <b>こげたのを受けると、袋の中はぜんぶなくなって</b>終わりです。あとになるほど、こげたのがふえます。<br>
  たい焼きは${S.VAL[0]}・${S.VAL[1]}・${S.VAL[2]}の3種類。あんこを多く入れるほど、ゆっくり降ってきます。`); }
function best(){ const v=rec(ID,'best'); q('[data-best]').textContent=fmt(v); q('[data-bw]').style.visibility=v?'':'hidden'; }
function ui(){ crs.ctl.style.display=busy?'none':''; q('.mv').hidden=!busy; q('[data-put]').hidden=busy; q('[data-in]').hidden=q('[data-nw]').hidden=!busy; }
const item=k=>{ const e=h(`<div class="it"><img src="${PIC(k<0?'t23':KIND[k])}">${k<0?'':`<b>${S.VAL[k]}</b>`}</div>`); e.r=(Math.random()-.5)*36; e.firstChild.style.transform=`rotate(${e.r}deg)`; q('[data-its]').appendChild(e); return e; };
function clear(){ q('.big')?.remove(); q('.card24')?.remove(); q('.plus')?.remove(); q('[data-its]').innerHTML=''; els=[]; demo=[]; pile=[]; q('[data-pile]').innerHTML=''; }
// 待っている間は、入れたあんこの速さで3種類が降っている
function wait(){ ended=false; clear(); g=null; to=.5; demo=[[.17,0,.2],[.82,2,.55],[.3,1,.9]].map(([x,k,p])=>({x,p,e:item(k)})); }
function man(x){ q('[data-man]').style.transform=`translateX(${(x-S.BAG/2)*W}px)`; }
function start(){
  if(busy||!(crs.get()>0)) return;
  bet=crs.take(); if(!TI.begin(ID,bet)){ crs.after(bet); say('あんこが足りないよ'); return; }
  crs.settle(); busy=true; ended=false; crs.lock(true); t0=Date.now(); clear(); to=.5; drag=null; g=S.make(S.lv(bet)); q('[data-sum]').textContent='0'; count(); q('[data-end]').disabled=true; ui(); last=0;
  const n=rec(ID,'n'); setRec(ID,'n',n+1); say(n<3?'こげたのを受けると、袋の中はなくなる':''); Snd.tone(660,.1,'square',.05); Snd.tone(880,.16,'square',.05,.1);
}
function count(){ q('[data-n]').textContent=g.good()+'個'; }
function plus(t,ng){ q('.plus')?.remove(); const e=h(`<div class="plus${ng?' ng':''}">${t}</div>`); q('[data-man]').appendChild(e); if(!ng) setTimeout(()=>e.remove(),700); }
function put(k){ pile.push(k); const a=pile.slice(-3); q('[data-pile]').innerHTML=a.map((n,i)=>`<img src="${PIC(n<0?'t23':KIND[n])}" style="left:${a.length===1?17:a.length===2?i*34:-8+i*25}%;transform:translateY(${i%2?-14:0}%) rotate(${i*26-22}deg)">`).join(''); }
function loop(){ if(!st||!st.isConnected) return; const now=clock(), dt=last?Math.min(.05,(now-last)/1000):0; last=now;
  const sky=q('[data-sky]'); W=sky.clientWidth||W; H=sky.clientHeight||H; const iw=W*.135, mouth=H-22-W*S.BAG*1.05, y=p=>-iw+(mouth-iw*.45+iw)*p, floor=H-26-iw*.9;
  const place=(e,x,yy)=>{ e.style.transform=`translate(${(x*W-iw/2).toFixed(1)}px,${yy.toFixed(1)}px)`; };
  if(busy&&g){
    const x0=g.x; for(const [k,o] of g.step(dt,to)){ const e=o&&els[g.items.indexOf(o)];
        if(k==='catch'){ e.remove(); put(o.k); re(q('[data-man]'),'hit'); plus('+'+S.VAL[o.k]); const s=q('[data-sum]'); s.textContent=fmt(g.sum); re(s,'up'); q('[data-end]').disabled=false; TI.S.pend.res={pay:g.sum}; TI.save(); [()=>Snd.tone(780,.08,'square',.045),()=>{ Snd.tone(880,.07,'square',.045); Snd.tone(1170,.1,'square',.045,.06); },()=>Snd.coin()][o.k](); }
        if(k==='burn'){ e.remove(); TI.S.pend.res={pay:0}; TI.save(); }
        if(k==='catch'||k==='miss') count(); }
    g.items.forEach((o,i)=>{ if(o.st===1) return; const p=1-(o.t-g.t)/S.FALL; if(p<0) return; let e=els[i]; if(!e) e=els[i]=item(o.k); if(e.off) return; const yy=y(p); if(yy>=floor){ e.off=1; place(e,o.x,floor); e.classList.add('gone'); setTimeout(()=>e.remove(),400); } else place(e,o.x,yy); });
    man(g.x); step+=Math.abs(g.x-x0)*W; q('.p').style.transform=`scaleX(-1) rotate(${(Math.sin(step/9)*5).toFixed(1)}deg)`;
    if(g.over) end();
  } else { const v=crs.get(), sp=S.SPD[S.lv(v||100)]; if(!ended){ demo.forEach(d=>{ d.p+=dt*sp/S.FALL; if(d.p>1.05) d.p=-.12; const yy=Math.min(floor,y(d.p)); place(d.e,d.x,yy); d.e.style.opacity=d.p>.93?Math.max(0,(1.05-d.p)/.12).toFixed(2):1; }); man(.5); } }
  raf=requestAnimationFrame(loop); }
async function end(){
  const pay=g.sum, burn=g.over==='burn', me=st, nb=pay>0&&setRec(ID,'best',pay), got=g.got; busy=false; ended=true; drag=null; // 精算は先に済ませ、札は少しあとに出す
  els.forEach(e=>{ if(e&&e.isConnected) e.classList.add('gone'); }); q('[data-end]').disabled=true; crs.lock(true); say('');
  TI.finish(ID,bet,pay,{skill:pay>=bet,sec:Math.round((Date.now()-t0)/1000)});
  if(burn){ q('[data-sum]').textContent='0'; q('[data-pile]').innerHTML=''; pile=[]; put(-1); re(q('[data-man]'),'hit'); plus('こげた',1); for(let i=0;i<4;i++) q('[data-man]').appendChild(h(`<div class="smoke" style="--dx:${i*45-68}%;animation-delay:${i*.07}s"></div>`)); Snd.lose(); } else Snd.win();
  await sleep(burn?1000:350); if(st!==me||!me.isConnected||!ended) return;
  q('.plus')?.remove(); me.querySelectorAll('.smoke').forEach(e=>e.remove());
  q('[data-o]').insertAdjacentHTML('beforeend',`<img class="big" src="${PIC(pay?'t04':'t05')}"><div class="card24"><b>${fmt(pay)}</b><small>${pay?got+'個届けた':'こげたのが入った'}</small>${nb?'<em>さいこう更新</em>':''}</div>`);
  if(pay>=400) party(1500); ui(); best(); crs.lock(false);
}
TI.add({id:ID,no:'S24',area:'S',name:'焼きたて空中配達',img:'t37',sec:25,kind:'skill',prices:[100,200,300,400],maxPay:'変動',
  mount(s){ st=s; busy=false; ended=false; render(); },
  unmount(){ cancelAnimationFrame(raf); busy=false; g=null; drag=null; },
  busy:()=>busy,
  dev:()=>({S,get g(){return g;},get phase(){return busy?'play':'idle';},get heat(){return g?g.t:0;},set to(v){to=v;},get to(){return to;}}),
});
})();
