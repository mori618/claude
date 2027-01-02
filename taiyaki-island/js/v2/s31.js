/* S31 どの袋に？（2027-01-01 作り直し、森さん「袋は案1」= 中身を覚えて開ける）
   5つの袋の中身を見て覚える → 口をしばって入れ替わる → 止まったら好きなだけ開けて額を足す。こげを開けると、ためた分はなくなって終わり。
   1つでも開けたら「もらう」か「次の袋へ」。入れたあんこで変わるのは入れ替わる速さだけ。数字のきまりは js/logic/s31.js */
(function(){
const S=S31, ID='S31', PIC=n=>`img/s31/${n}.webp`, KIND=['t00','t07','t29','t30'], SPN=['ふつう','ゆっくり','もっとゆっくり','いちばんゆっくり'], LOOK=2.4, BW=.28;
let st,crs,busy=false,g=null,bet=0,last=0,raf=0,t0=0,ph='idle',pt=0,kinds=null,demo=null,els=[],W=370,H=400,ended=false,news=0;
v2css('s31Css',`
.machine.s31{gap:8px}
.s31 .shop{position:relative;display:flex;flex-direction:column;flex:1 1 auto;min-height:0;width:100%;border-radius:14px;overflow:hidden;container-type:size;background:#5a2f1c}
.s31 .head{position:relative;flex:none;z-index:8;background:#2b120c;padding:7px 12px 6px}
.s31 .hud{display:flex;justify-content:space-between;align-items:baseline;line-height:1.1}
.s31 .hud>span{display:flex;align-items:baseline;gap:6px}.s31 .hud>span[hidden]{display:none}
.s31 .hud .credit{width:auto;justify-content:flex-start;gap:6px}
.s31 .hud small{font-weight:800;font-size:12px;color:#fff}
.s31 .hud b{font-family:"Dela Gothic One";font-weight:400;font-size:20px;color:var(--gold)}
.s31 .hud b.up{animation:pop .25s}
.s31 .say{height:20px;line-height:22px;text-align:center;font-weight:800;font-size:14px;color:#fff}
.s31 .room{position:relative;flex:1 1 0;min-height:0;overflow:hidden;background:repeating-linear-gradient(90deg,#5a2f1c 0 12.8%,#64351f 12.8% 25.6%)}
.s31 .nrn{position:absolute;left:0;top:0;width:100%;display:block;z-index:2}
.s31 .tb{position:absolute;left:0;bottom:0;width:100%;z-index:3;display:block;overflow:visible}
.s31 .boss{position:absolute;left:50%;z-index:1;transform:translateX(-50%)}
.s31 .bg{position:absolute;left:0;top:0;width:28%;aspect-ratio:100/112;transform-origin:50% 100%;padding:0;border:none;background:none;will-change:transform;-webkit-tap-highlight-color:transparent}
.s31 .bg svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;display:block}
.s31 .bg .op{display:none}
.s31 .bg.open .op{display:block}.s31 .bg.open .sh{display:none}
.s31 .bg .in{position:absolute;left:-10%;top:-53.6%;width:120%;height:93.75%;overflow:hidden;display:none}
.s31 .bg.open .in{display:block}
.s31 .bg .in img{position:absolute;left:17.5%;top:43%;width:65%;transition:transform .28s cubic-bezier(.3,1.5,.5,1)}
.s31 .bg.dn .in img{transform:translateY(75%)}
.s31 .bg b{position:absolute;left:50%;bottom:9%;transform:translateX(-50%);display:none;padding:0 9px 2px;border-radius:11px;background:#24120fe8;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(13px,4.4cqw,18px);line-height:1.35;color:#fff;white-space:nowrap}
.s31 .bg.open:not(.dn) b{display:block}
.s31 .bg.got b{background:#c8102e}
.s31 .bg .bo{position:absolute;inset:0;transform-origin:50% 100%}
.s31 .bg.sq .bo{animation:s31q .26s}
@keyframes s31q{40%{transform:scale(1.08,.9)}}
.s31 .plus{position:absolute;z-index:70;transform:translate(-50%,-50%);font-family:"Dela Gothic One";font-size:clamp(20px,7cqw,28px);color:#fff;-webkit-text-stroke:5px #6d0a1e;paint-order:stroke fill;white-space:nowrap;animation:s31u .8s ease-out forwards;pointer-events:none}
@keyframes s31u{60%{opacity:1}100%{transform:translate(-50%,-110%);opacity:0}}
.s31 .smoke{position:absolute;width:16%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#8a807a 20%,#8a807a00 68%);z-index:69;opacity:0;animation:s31s 1s ease-out forwards;pointer-events:none}
@keyframes s31s{0%{opacity:0;transform:translate(-50%,-20%) scale(.4)}25%{opacity:.9}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),-170%) scale(1.8)}}
.s31 .big{position:absolute;left:50%;top:32%;z-index:79;width:min(54cqw,38cqh);transform:translate(-50%,-50%);animation:s31g .4s cubic-bezier(.2,.9,.3,1.2);pointer-events:none}
@keyframes s31g{from{transform:translate(-50%,-30%) scale(.9)}}
.s31 .card31{position:absolute;left:50%;top:60%;transform:translate(-50%,-50%);z-index:80;width:min(72cqw,280px);padding:10px;border-radius:16px;text-align:center;background:#fff8ea;box-shadow:0 0 0 3px #8a4b0f,0 10px 20px #0006;animation:pop .35s;pointer-events:none}
.s31 .card31 b{display:block;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(30px,11cqw,44px);line-height:1.1;color:#6d0a1e}
.s31 .card31 small{display:block;margin-top:3px;font-weight:800;font-size:14px;color:#6b3a12}
.s31 .card31 em{display:block;margin-top:3px;font-style:normal;font-family:"Dela Gothic One";font-size:13px;color:#c8102e}
.s31 .ctl.pk[hidden]{display:none}
.s31 .ctl.pk{grid-template-columns:1fr 1fr}
.s31 .ctl.pk.one{grid-template-columns:1fr}.s31 .ctl.pk.one [data-nx]{display:none}
.s31 .ctl.pk [data-nx]{background:#53254b;color:#fff}
.s31 .ctl.pk [data-end]{white-space:nowrap;font-size:min(22px,5.2vw)}
.s31 .ctl.pk [data-nx] small{display:block;font-family:"M PLUS Rounded 1c",sans-serif;font-weight:800;font-size:12px;line-height:1.3;color:#fff}
`);
const q=s=>st.querySelector(s);
const say=x=>{ const e=q('[data-say]'); if(e&&e.textContent!==x) e.textContent=x; };
function re(e,c){ e.classList.remove(c); void e.offsetWidth; e.classList.add(c); }
const K='stroke="#2a1610" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"', FOLD='<path d="M16 90Q22 102 40 102" fill="none" stroke="#b47c36" stroke-width="3.4" stroke-linecap="round"/>';
const SHUT=`<svg class="sh" viewBox="0 0 100 112"><path d="M17 40C-8 66 -3 110 24 110H76C103 110 108 66 83 40Q70 36 63 29H37Q30 36 17 40Z" fill="#d9a55c" ${K}/>${FOLD}<path d="M36 32L20 6Q34 12 40 2 50 13 60 2 66 12 80 6L64 32Z" fill="#c48d4a" ${K}/><path d="M33 25H67V34H33Z" fill="#c8202e" ${K}/><path d="M63 33Q78 40 74 52" fill="none" stroke="#2a1610" stroke-width="8.2" stroke-linecap="round"/><path d="M63 33Q78 40 74 52" fill="none" stroke="#c8202e" stroke-width="4" stroke-linecap="round"/></svg>`;
const BACK=`<svg class="op" viewBox="0 0 100 112"><ellipse cx="50" cy="40" rx="34" ry="9" fill="#6b3f16" ${K}/></svg>`;
const FRONT=`<svg class="op" viewBox="0 0 100 112"><path d="M15 38C-8 66 -3 110 24 110H76C103 110 108 66 85 38Q50 56 15 38Z" fill="#d9a55c" ${K}/>${FOLD}</svg>`;
const NOREN=`<svg class="nrn" viewBox="0 0 390 44">${[0,1,2,3,4,5,6,7].map(i=>`<path d="M${i*49-1} -4h49v32q-24.5 20-49 0Z" fill="${i%2?'#fff3e0':'#c8202e'}" stroke="#3a120c" stroke-width="2.5"/>`).join('')}</svg>`;
function render(){
  st.innerHTML=''; const m=h('<div class="machine s31"></div>');
  crs=creditCtl({id:ID,step:100,max:400,go:'はじめ',onHow:how,onGo:start,onDraw:v=>{ if(busy) return; if(v>0&&ended) wait(); if(!ended){ say(v>0?`入れ替わる速さ ${SPN[S.lv(v)]}`:'あんこを入れてから、はじめ'); if(v>0) sample(v); } }});
  const shop=h(`<div class="shop" data-o><div class="head"><div class="hud"><span data-put></span><span data-in hidden><small>開けた分</small><b data-sum>0</b></span><span data-nw hidden><small>袋</small><b data-n></b></span><span data-bw><small>さいこう</small><b data-best>0</b></span></div><div class="say" data-say></div></div>
    <div class="room" data-room>${NOREN}<img class="boss" data-boss src="${PIC('t28')}"><svg class="tb" data-tb preserveAspectRatio="none" viewBox="0 0 390 100"></svg><div data-bs></div></div></div>`);
  shop.querySelector('[data-put]').appendChild(crs.credit);
  const pk=h('<div class="ctl pk" hidden><button data-nx>次の袋へ<small data-lf></small></button><button class="go" data-end>もらう</button></div>');
  m.append(shop,crs.ctl,pk,crs.ctl2); st.appendChild(m);
  q('[data-bs]').onpointerdown=e=>{ const b=e.target.closest('.bg'); if(!b||!busy||ph!=='pick') return; e.preventDefault(); open(els.indexOf(b)); };
  q('[data-end]').onpointerdown=e=>{ e.preventDefault(); if(busy&&ph==='pick'&&g.take()) end(); };
  q('[data-nx]').onpointerdown=e=>{ e.preventDefault(); if(busy&&ph==='pick'&&g.next()){ Snd.click(); deal(); } };
  ['t23','t03','t04','t05',...KIND].forEach(n=>{ new Image().src=PIC(n); });
  wait(); best(); ui(); crs.draw(); cancelAnimationFrame(raf); last=0; loop();
}
function how(){ howTo('どの袋に？',`5つの袋の中身を見て覚えます。口をしばった袋が入れ替わって止まったら、開けたい袋をタップします。<br>
  開けた分の額が足されます。いくつ開けてもかまいませんが、<b>こげを開けると、足した分がぜんぶなくなって</b>終わりです。こげは2つ入っています。<br>
  1つでも開けたら、<b>もらう</b>で終わるか、<b>次の袋へ</b>で続けられます。袋は3回まで出て、あとの回ほど入れ替わる回数がふえます。いちばん大きい${S.VAL[3]}は3回目に入っています。<br>
  たい焼きは${S.VAL.join('・')}の4種類。あんこを多く入れるほど、入れ替わる動きがゆっくりになります。`); }
function best(){ const v=rec(ID,'best'); q('[data-best]').textContent=fmt(v); q('[data-bw]').style.visibility=v?'':'hidden'; }
function ui(){ crs.ctl.style.display=busy?'none':''; q('.pk').hidden=!busy; q('[data-put]').hidden=busy; q('[data-in]').hidden=q('[data-nw]').hidden=!busy; }
function btns(){ const pk=busy&&ph==='pick', on=pk&&g.sum>0; q('.pk').classList.toggle('one',!g.more()); q('[data-lf]').textContent=`あと${S.KINDS.length-1-g.r}回`; q('[data-nx]').disabled=!(pk&&g.opened()>0); const e=q('[data-end]'); e.disabled=!on; e.textContent=on?`${fmt(g.sum)}をもらう`:'もらう'; }
const bagEl=k=>{ const e=h(`<button class="bg open"><div class="bo">${SHUT}${BACK}<div class="in"><img src="${PIC(k<0?'t23':KIND[k])}"></div>${FRONT}<b>${k<0?'こげ':S.VAL[k]}</b></div></button>`); q('[data-bs]').appendChild(e); return e; };
function clear(){ st.querySelectorAll('.big,.card31,.plus,.smoke').forEach(e=>e.remove()); q('[data-bs]').innerHTML=''; els=[]; }
const boss=n=>{ const e=q('[data-boss]'); if(e.dataset.n!==n){ e.dataset.n=n; e.src=PIC(n); } };
// 待っている間は、1回目の袋の中身が見えている
function wait(){ ended=false; clear(); g=null; demo=null; ph='idle'; boss('t28'); q('[data-boss]').style.visibility=''; kinds=S.deal(0).map((k,i)=>({k,s:i})); els=kinds.map(b=>bagEl(b.k)); }
// あんこを入れると、入れた額の速さで1回だけ入れ替わって見せる
function sample(v){ if(demo) land(); const k=s=>kinds.find(b=>b.s===s).k; let m; do m=S.move('one',Math.random,''); while([0,1,2,3,4].some(s=>m[s]&&k(s)===k(m[s][0]))); demo={m,u:0,dur:S.DUR[S.lv(v)]}; } // 中身の違う2つを入れ替えて、動いたことが分かるように
function land(){ kinds.forEach(b=>{ if(demo.m[b.s]) b.s=demo.m[b.s][0]; }); demo=null; }
function start(){
  if(busy||ended||!(crs.get()>0)) return;
  bet=crs.take(); if(!TI.begin(ID,bet)){ crs.after(bet); say('あんこが足りないよ'); return; }
  crs.settle(); busy=true; crs.lock(true); t0=Date.now(); if(demo) land();
  const first=[]; kinds.forEach(b=>first[b.s]=b.k); const e=[]; kinds.forEach((b,i)=>e[b.s]=els[i]); els=e; g=S.make(S.lv(bet),Math.random,first);
  news=rec(ID,'n'); setRec(ID,'n',news+1); q('[data-sum]').textContent='0'; ph='look'; pt=LOOK-.5; say('見て覚える'); top(); ui(); btns(); Snd.tone(660,.1,'square',.05); Snd.tone(880,.16,'square',.05,.1);
}
function top(){ q('[data-n]').textContent=`${g.r+1}/${S.KINDS.length}`; }
function deal(){ q('[data-bs]').innerHTML=''; els=g.bags.map(b=>bagEl(b.k)); els.forEach(e=>re(e,'sq')); boss('t28'); ph='look'; pt=0; say('見て覚える'); top(); btns(); }
function at(i){ const b=g.bags[i], p=g.pos(b); return px(p); }
let geo={}; const px=([x,y])=>{ const k=.84+.16*y/.42; return {x:x*W,y:geo.base+(y-.42)/.42*geo.span,k}; };
function put(e,p){ const o=px(p), w=W*BW; e.style.transform=`translate(${(o.x-w/2).toFixed(1)}px,${(o.y-w*1.12).toFixed(1)}px) scale(${o.k.toFixed(3)})`; e.style.zIndex=20+Math.round(p[1]*80); }
function plus(i,t){ const o=at(i), e=h(`<div class="plus" style="left:${o.x}px;top:${o.y-W*BW*1.02}px">${t}</div>`); q('[data-room]').appendChild(e); setTimeout(()=>e.remove(),800); }
function pop(i,got){ const e=els[i]; e.classList.add('open','dn'); if(got) e.classList.add('got'); re(e,'sq'); void e.offsetWidth; setTimeout(()=>e.classList.remove('dn'),30); }
function open(i){ const r=g.open(i); if(!r) return; const b=g.bags[i]; pop(i,r==='hit');
  if(r==='hit'){ TI.S.pend.res={pay:g.sum}; TI.save(); plus(i,'+'+S.VAL[b.k]); const s=q('[data-sum]'); s.textContent=fmt(g.sum); re(s,'up'); say(!g.good()&&g.more()?'ぜんぶ当たり。次の袋でまだ増やせる':''); boss('t03'); [()=>Snd.tone(780,.08,'square',.045),()=>{ Snd.tone(880,.07,'square',.045); Snd.tone(1170,.1,'square',.045,.06); },()=>Snd.coin(),()=>Snd.coin()][b.k](); btns(); if(g.over) end(); }
  else { TI.S.pend.res={pay:0}; TI.save(); const o=at(i); for(let k=0;k<4;k++) q('[data-room]').appendChild(h(`<div class="smoke" style="left:${o.x}px;top:${o.y-W*BW*1.1}px;--dx:${k*45-68}%;animation-delay:${k*.07}s"></div>`)); end(); } }
function size(){ const r=q('[data-room]'), w=r.clientWidth||W, H2=r.clientHeight||H; if(w===geo.w&&H2===geo.h) return; W=w; H=H2; const bh=W*BW*1.12; geo={w,h:H2}; geo.span=Math.min(W*.56,H*.4,(H-bh*.84-52)/1.3); geo.base=H-10-geo.span*S.BULGE/.42;
  const ty=geo.base-geo.span*(1+S.BULGE/.42)-bh*.3, th=H-ty; geo.ty=ty; const t=q('[data-tb]'); t.style.height=th+'px'; t.setAttribute('viewBox',`0 0 390 ${th*390/W}`); const v=th*390/W; t.innerHTML=`<rect y="-6" width="390" height="16" fill="#3a1a10"/><path d="M30 0H360L440 ${v+8}H-50Z" fill="#b3202c" ${K}/><path d="M30 0H360L364 14H26Z" fill="#ffd23f" ${K}/>`;
  const b=q('[data-boss]'), bw=Math.min(W*.36,(ty-22)*.95); b.style.width=bw+'px'; b.style.bottom=(H-ty-4)+'px'; }
function loop(){ if(!st||!st.isConnected) return; const now=clock(), dt=last?Math.min(.05,(now-last)/1000):0; last=now; size();
  if(!busy&&!ended){ if(demo){ demo.u+=dt/demo.dur; if(demo.u>=1) land(); } kinds.forEach((b,i)=>put(els[i],demo?S.at(demo.m,b.s,demo.u):S.SLOT[b.s])); }
  else if(g){
    if(ph==='look'){ pt+=dt; if(pt>=LOOK){ ph='shut'; pt=0; els.forEach(e=>e.classList.add('dn')); } }
    else if(ph==='shut'){ pt+=dt; if(pt>=.26&&els[0].classList.contains('open')){ els.forEach(e=>{ e.classList.remove('open','dn'); re(e,'sq'); }); say(''); Snd.tone(300,.08,'triangle',.06); } if(pt>=.6){ ph='mix'; pt=0; } }
    else if(ph==='mix'){ for(const ev of g.step(dt)){ if(ev==='move') Snd.tone(360+g.n*18,.05,'triangle',.045); if(ev==='ready'){ ph='pick'; say(news<3?(g.r?'こげを開けると、開けた分がなくなる':'開ける袋をタップ'):''); btns(); Snd.tone(880,.1,'square',.045); } } }
    g.bags.forEach((b,i)=>put(els[i],g.pos(b)));
  }
  raf=requestAnimationFrame(loop); }
async function end(){
  const pay=g.sum, burn=g.over==='burn', me=st, nb=pay>0&&setRec(ID,'best',pay), got=g.got; ph='over'; busy=false; ended=true; btns(); crs.lock(true); say(''); // 精算は先に済ませ、札は少しあとに出す
  TI.finish(ID,bet,pay,{skill:pay>=bet,sec:Math.round((Date.now()-t0)/1000)});
  if(burn){ q('[data-sum]').textContent='0'; Snd.lose(); } else Snd.win();
  await sleep(450); if(st!==me||!me.isConnected||!ended) return; g.bags.forEach((b,i)=>{ if(!b.open)pop(i); }); // 残りの中身も見せる
  await sleep(1300); if(st!==me||!me.isConnected||!ended) return;
  me.querySelectorAll('.plus,.smoke').forEach(e=>e.remove()); q('[data-boss]').style.visibility='hidden';
  q('[data-o]').insertAdjacentHTML('beforeend',`<img class="big" src="${PIC(pay?'t04':'t05')}"><div class="card31"><b>${fmt(pay)}</b><small>${pay?got+'つ開けた':'こげを開けた'}</small>${nb?'<em>さいこう更新</em>':''}</div>`);
  if(pay>=400) party(1500); ui(); best(); crs.lock(false);
}
TI.add({id:ID,no:'S31',area:'S',name:'どの袋に？',img:'t28',sec:30,kind:'skill',prices:[100,200,300,400],maxPay:'変動',
  mount(s){ st=s; busy=false; ended=false; geo={}; render(); },
  unmount(){ cancelAnimationFrame(raf); busy=false; g=null; },
  busy:()=>busy,
  dev:()=>({S,get g(){return g;},get phase(){return busy?ph:'idle';},get els(){return els;}}),
});
})();
