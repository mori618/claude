/* S41 夕なぎ釣り堀（2026-12-28 作り直し、森さん）
   数字の書かれたたい焼きが池を横に流れている。池を押して狙う場所を決め、「落とす」で餌を落とす。
   いちばん近づいてくるたい焼きが餌に向かう。もらえるあんこは、釣れたたい焼きに書かれた数字だけ（入れた額で変わらない）。
   大きい数字ほど食いつきにくく、食いつかなければ近くのアジが横から食う（何も起きない回はない）。
   入れたあんこ（100〜400）が多いほど食いつきやすい。食いつく見こみは数字のまわりの輪で見せる。
   食いついたら、ウキが沈んだ瞬間に合わせ、糸の張りを緑の帯に保って釣り上げる（前のまま）。 */
(function(){
const S=V2.S41, ID='S41';
const BAIT=['ミミズ','エビ','練り餌','特製餌'];
// 数字（もらえるあんこ）・大きさ（cqmin）・池に出てくる多さ
const FISH=[{n:'アジ',img:'t00',pay:50,sz:11,w:34},{n:'スズキ',img:'t29',pay:100,sz:12,w:26},{n:'ヒラメ',img:'t13',pay:200,sz:14,w:18},{n:'タイ',img:'t07',pay:400,sz:16,w:11},{n:'ブリ',img:'t30',pay:800,sz:19,w:7},{n:'マグロ',img:'t03',pay:2000,sz:24,w:4}];
const LANES=[40,60,80], LSPD=[8,6.5,9.5]; // 列ごとに同じ速さ（追いこして重ならないように）
function pickKind(){ let x=Math.random()*FISH.reduce((a,f)=>a+f.w,0), i=0; while(x>=FISH[i].w){ x-=FISH[i].w; i++; } return FISH[i]; }
let st,crs,busy=false,raf=0,held=false;
v2css('s41Css',`
.s41 .paper{display:flex;flex-direction:column;background:linear-gradient(180deg,#ff9f6b 0%,#ffcf8a 22%,#7ec8e8 23%,#3a8ad8 60%,#1a4f96 100%)}
.s41 .hud{position:relative;z-index:3;display:flex;justify-content:flex-end;padding:6px 10px 0;font-family:"Dela Gothic One";font-size:clamp(11px,3.4cqw,14px);color:#6d0a1e}
.s41 .pond{position:relative;flex:1;min-height:0;overflow:hidden}
.s41 .wave{position:absolute;left:-10%;right:-10%;height:6px;border-radius:50%;background:#ffffff30;animation:s41w 3s ease-in-out infinite alternate}
@keyframes s41w{to{transform:translateX(6%)}}
.s41 .uki{position:absolute;width:5cqmin;height:9cqmin;min-width:16px;min-height:28px;transform:translate(-50%,-80%);z-index:3;transition:left .5s cubic-bezier(.2,.8,.3,1),top .5s cubic-bezier(.2,.8,.3,1)}
.s41 .uki::before{content:"";position:absolute;left:0;right:0;top:0;height:55%;border-radius:50% 50% 30% 30%;background:linear-gradient(180deg,#fff 0 40%,#e8102e 40%);box-shadow:0 0 0 2px #6d0a1e}
.s41 .uki::after{content:"";position:absolute;left:50%;top:55%;width:3px;height:45%;margin-left:-1.5px;background:#6d0a1e}
.s41 .uki.nib{animation:s41n .18s ease-in-out 2}
@keyframes s41n{50%{transform:translate(-50%,-62%)}}
.s41 .uki.sink{animation:none;transform:translate(-50%,-10%)}
.s41 .ring{position:absolute;width:12cqmin;height:4cqmin;transform:translate(-50%,-50%);border-radius:50%;border:2px solid #ffffffaa;animation:s41r 1s ease-out forwards;z-index:2}
@keyframes s41r{from{opacity:1;transform:translate(-50%,-50%) scale(.3)}to{opacity:0;transform:translate(-50%,-50%) scale(1.6)}}
.s41 svg.lineS{position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none}
.s41 .now{position:absolute;left:50%;top:18%;transform:translateX(-50%);font-family:"Dela Gothic One";font-size:clamp(26px,10cqw,44px);color:var(--gold);-webkit-text-stroke:3px #6d0a1e;z-index:6;animation:pop .2s}
.s41 .catch{position:absolute;z-index:5;width:26cqmin;transform:translate(-50%,-50%)}
.s41 .catch.pull{animation:s41p .22s ease-in-out infinite alternate}
@keyframes s41p{from{transform:translate(-56%,-50%) rotate(-10deg)}to{transform:translate(-44%,-46%) rotate(10deg)}}
.s41 .gauge{position:relative;flex:none;height:clamp(44px,13cqh,58px);margin:0 8px 8px;border-radius:12px;background:#12052a;box-shadow:inset 0 0 0 2px #7a4a1a;overflow:hidden}
.s41 .gauge .zone{position:absolute;top:0;bottom:0;left:35%;width:30%;background:#7fe0a644;box-shadow:inset 0 0 0 2px #7fe0a6}
.s41 .gauge .bar{position:absolute;left:0;top:46%;bottom:16%;width:50%;border-radius:0 8px 8px 0;background:linear-gradient(90deg,#ffd23f,#ff9e1b)}
.s41 .gauge .bar.hi{background:linear-gradient(90deg,#ff9e1b,#ff2b4a)}.s41 .gauge .bar.lo{background:linear-gradient(90deg,#4a7aff,#9ad0ff)}
.s41 .gauge .lb{position:absolute;left:8px;top:3px;font-weight:800;font-size:10px;color:#ffe9d6;z-index:2;text-shadow:0 1px 2px #000}
.s41 .gauge .tm{position:absolute;right:8px;top:3px;font-family:"Dela Gothic One";font-size:12px;color:var(--gold)}
.s41 .gauge .zt{position:absolute;right:8px;bottom:3px;font-weight:800;font-size:10px;color:#7fe0a6}
.s41 .card{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);z-index:7;width:min(62cqw,240px);padding:10px 10px 12px;border-radius:16px;text-align:center;
  background:linear-gradient(180deg,#fff8ea,#ffe2a0);box-shadow:0 0 0 3px #8a4b0f,0 10px 20px #0006;animation:pop .35s}
.s41 .card img{width:60%}
.s41 .card b{display:block;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(18px,6cqw,24px);color:#6d0a1e}
.s41 .card small{font-weight:800;font-size:11px;color:#8a4b0f}
.s41 .card.silver{background:linear-gradient(160deg,#fff,#cfd8e8 50%,#fff);box-shadow:0 0 0 3px #3a4a6a,0 0 24px #cfe2ff}
.s41 .card.gold{background:linear-gradient(160deg,#fff6c8,#ffd23f 50%,#fff6c8);box-shadow:0 0 0 3px #8a4b0f,0 0 30px #ffb02a}

.s41 .pond{cursor:pointer;touch-action:manipulation}
.s41 .tf{position:absolute;z-index:2;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);pointer-events:none}
.s41 .tf img{display:block;filter:drop-shadow(0 3px 3px #0005)}
.s41 .tf.r img{transform:scaleX(-1)}
.s41 .tf b{margin-top:-3px;padding:0 7px;border:3px solid transparent;border-radius:999px;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(11px,3.4cqw,14px);line-height:1.35;color:#fff;
  background:linear-gradient(#123a73,#123a73) padding-box,conic-gradient(#ffd23f calc(var(--p)*1%),#ffffff38 0) border-box}
.s41 .tf.go b{background:linear-gradient(#123a73,#123a73) padding-box,conic-gradient(#ffd23f calc(var(--p)*1%),#ffffff38 0) border-box;box-shadow:0 0 0 2px #fff}
.s41 .aim{position:absolute;z-index:1;width:12cqmin;height:5cqmin;transform:translate(-50%,-50%);border-radius:50%;border:2px dashed #ffffffcc;pointer-events:none}
.s41 .bait{position:absolute;z-index:3;width:3cqmin;height:3cqmin;min-width:10px;min-height:10px;transform:translate(-50%,-50%);border-radius:50%;background:#e8a060;box-shadow:0 0 0 2px #6d0a1e;pointer-events:none}
`);
const q=s=>st.querySelector(s);
function msg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function btn(t,dis){ crs.go(t,dis); }
let fishes=[], aim={x:50,y:LANES[1]}, k=0;
// 池のたい焼き。各列に2匹、列ごとに向きが逆
function spawn(lane,dir,x){ const f=pickKind();
  if(x==null){ const xs=fishes.filter(o=>o.lane===lane).map(o=>o.x); x=dir>0?Math.min(-12,...xs.map(v=>v-30)):Math.max(112,...xs.map(v=>v+30)); } const e=h(`<div class="tf ${dir>0?'r':''}"><img src="${IMG(f.img)}" style="width:${f.sz}cqmin"><b>${f.pay}</b></div>`);
  q('[data-p]').appendChild(e); return {f,e,lane,y:LANES[lane],x,v:dir*LSPD[lane],busy:false}; }
function chanceTag(){ fishes.forEach(o=>o.e.style.setProperty('--p',Math.round(S.chance(price(),o.f.pay)*100))); }
const price=()=>Math.max(100,crs?crs.get():100);
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine s41"></div>`);
  crs=creditCtl({id:ID,step:100,max:400,go:'落とす',onHow:how,
    onGo:()=>{ held=true; onPress(); },
    onDraw:v=>{ if(busy) return; k=Math.max(0,Math.min(3,v/100-1)); chanceTag(); msg(v>0?`${BAIT[k]}　池を押して狙い、落とす`:'あんこを入れて 狙うたい焼きの前に落とす'); }});
  m.append(crs.credit);
  m.insertAdjacentHTML('beforeend',cabinet('t-mini',`<div class="screen"><div class="paper">
    <div class="hud"><span data-z>図鑑 0 / 6</span></div>
    <div class="pond" data-p>
      <div class="wave" style="top:6%"></div><div class="wave" style="top:30%;animation-delay:-1s"></div><div class="wave" style="top:62%;animation-delay:-2s"></div>
      <div class="aim" data-aim></div>
      <svg class="lineS" viewBox="0 0 100 100" preserveAspectRatio="none"><path data-ln d="" stroke="#fff" stroke-width=".5" fill="none" vector-effect="non-scaling-stroke"/></svg>
      <div class="uki" data-u style="left:50%;top:104%"></div>
    </div>
    <div class="gauge"><div class="zone"></div><div class="bar" data-b></div><span class="lb">糸の張り（緑の中に保つ）</span><span class="tm" data-t></span><span class="zt" data-zt></span></div>
  </div></div>`));
  m.insertAdjacentHTML('beforeend',`<div class="msg" data-msg></div>`);
  m.append(crs.ctl,crs.ctl2);
  st.appendChild(m); zukan();
  const go=crs.ctl.querySelector('[data-go]');
  const up=()=>{ held=false; }; go.onpointerup=up; go.onpointerleave=up; go.onpointercancel=up;
  fishes=[]; LANES.forEach((l,i)=>{ const d=i%2?-1:1, x0=5+Math.random()*20; fishes.push(spawn(i,d,x0)); fishes.push(spawn(i,d,x0+45+Math.random()*10)); });
  const pond=q('[data-p]');
  pond.onpointerdown=e=>{ if(busy) return; const r=pond.getBoundingClientRect(); if(!r.width) return;
    const x=(e.clientX-r.left)/r.width*100, y=(e.clientY-r.top)/r.height*100;
    aim={x:Math.max(6,Math.min(94,x)),y:LANES.reduce((a,b)=>Math.abs(b-y)<Math.abs(a-y)?b:a)}; drawAim(); Snd.click(); };
  drawAim(); crs.draw();
  cancelAnimationFrame(raf); lastT=0; idle();
}
function drawAim(){ const a=q('[data-aim]'); a.style.left=aim.x+'%'; a.style.top=aim.y+'%'; }
function zukan(){ const z=TI.S.zukan?.S41||{}; q('[data-z]').textContent=`図鑑 ${Object.keys(z).length} / 6`; }
function how(){ howTo('夕なぎ釣り堀',`池を<b>数字の書かれたたい焼き</b>が流れています。池を押して狙う場所を決め、<b>落とす</b>で餌を落とすと、近づいてきたたい焼きが餌に向かいます。<br>釣れたら、<b>書かれた数字の分</b>だけあんこがもらえます。入れた額では変わりません。<br><b>大きい数字ほど食いつきにくく</b>、食いつかないときは近くのアジが横から食います。<b>あんこを多く入れるほど</b>食いつきやすくなり、数字のまわりの金の輪が増えます。<br>食いついたら、ウキが<b>沈んだら0.8秒以内</b>に押して合わせます。かかったら5秒間のやりとり。<b>押している間は糸が張り</b>、<b>離すとゆるみます</b>。張りを緑の帯の中に3秒保つと釣り上げます。`); }
let lastT=0;
function idle(){ if(!st.isConnected) return; const now=clock(); const dt=lastT?Math.min(.05,(now-lastT)/1000):0; lastT=now;
  fishes.forEach(o=>{ if(o.goto){ const dx=o.goto.x-o.x, dy=o.goto.y-o.y, d=Math.hypot(dx,dy), sp=o.goto.sp*dt; if(d<=sp){ o.x=o.goto.x; o.y=o.goto.y; const cb=o.goto.done; o.goto=null; cb&&cb(); } else { o.x+=dx/d*sp; o.y+=dy/d*sp; } o.e.classList.toggle('r',dx>0); }
    else if(!o.busy){ o.x+=o.v*dt; const ly=LANES[o.lane]; if(Math.abs(o.y-ly)>.3) o.y+=Math.sign(ly-o.y)*Math.min(Math.abs(ly-o.y),15*dt); o.e.classList.toggle('r',o.v>0); }
    o.e.style.left=o.x+'%'; o.e.style.top=o.y+'%'; });
  // 流れきったたい焼きは、反対側から新しいたい焼きと入れかえる
  fishes.forEach((o,i)=>{ if(!o.busy&&!o.goto&&(o.x<-14||o.x>114)){ o.e.remove(); fishes[i]=spawn(o.lane,Math.sign(o.v)); chanceTag(); } });
  raf=requestAnimationFrame(idle); }
let phase='idle', ukiPos={x:50,y:50};
function line(x,y){ q('[data-ln]').setAttribute('d',`M50 110 Q ${(50+x)/2} ${y-20} ${x} ${y}`); }
function onPress(){
  if(phase==='idle'&&!busy) return cast();
  if(phase==='bite'){ phase='hooked'; return; }
}
// 餌に向かうたい焼き：同じ列で、餌のほうへ進んでいて近いもの。いなければいちばん近いもの
function chooser(){
  const ahead=fishes.filter(o=>o.lane===LANES.indexOf(aim.y)&&(aim.x-o.x)*o.v>0&&Math.abs(aim.x-o.x)<60);
  if(ahead.length) return ahead.sort((a,b)=>Math.abs(aim.x-a.x)/Math.abs(a.v)-Math.abs(aim.x-b.x)/Math.abs(b.v))[0];
  return fishes.filter(o=>o.x>-5&&o.x<105).sort((a,b)=>Math.hypot(aim.x-a.x,aim.y-a.y)-Math.hypot(aim.x-b.x,aim.y-b.y))[0]||fishes[0];
}
const swim=(o,x,y,sp)=>new Promise(r=>{ o.goto={x,y,sp,done:r}; });
async function cast(){
  if(!(crs.get()>0)) return;
  const bet=crs.take();
  if(!TI.begin(ID,bet)){ crs.after(bet); msg('あんこが足りないよ'); return; }
  crs.settle(); busy=true; crs.lock(true); const t0=Date.now(); q('.card')?.remove();
  const kb=Math.max(0,Math.min(3,bet/100-1));
  ukiPos={x:aim.x,y:aim.y-7};
  const u=q('[data-u]'); u.className='uki'; u.style.left=ukiPos.x+'%'; u.style.top=ukiPos.y+'%'; line(ukiPos.x,ukiPos.y);
  const bait=h(`<div class="bait" style="left:${aim.x}%;top:${aim.y}%"></div>`); q('[data-p]').appendChild(bait);
  Snd.tone(600,.15,'triangle',.05,0,.4); btn('待つ…',true); msg(`${BAIT[kb]}を落とした`);
  await sleep(300); ring();
  // 狙われたたい焼きが餌に寄る
  const tgt=chooser(); tgt.busy=true; tgt.e.classList.add('go');
  const p=S.chance(bet,tgt.f.pay), bite=Math.random()<p;
  await swim(tgt,aim.x-(tgt.v>0?6:-6),aim.y,Math.max(14,Math.abs(tgt.v)*1.6));
  let fc=tgt;
  if(!bite){
    // 食いつかない：大物は餌を見てそっぽを向き、横からアジが食う
    msg(`${tgt.f.pay}は見ただけ…`); await sleep(500);
    tgt.e.classList.remove('go'); tgt.busy=false;
    const side=aim.x<50?-12:112, aji=spawn(LANES.indexOf(aim.y),side<0?1:-1,side); aji.f=FISH[0]; aji.e.querySelector('img').src=IMG(FISH[0].img); aji.e.querySelector('img').style.width=FISH[0].sz+'cqmin'; aji.e.querySelector('b').textContent=FISH[0].pay;
    aji.busy=true; fishes.push(aji); chanceTag();
    await swim(aji,aim.x-(side<0?6:-6),aim.y,40); fc=aji;
  }
  bait.remove();
  // ウキが小さく揺れてから沈む：0.8秒以内に押す
  let ok=false, why='';
  const nibs=1+ri(2);
  for(let i=0;i<nibs;i++){ await sleep(260+Math.random()*420); u.classList.remove('nib'); void u.offsetWidth; u.classList.add('nib'); Snd.tone(900,.03,'square',.02); }
  await sleep(200+Math.random()*500);
  phase='bite'; held=false; u.classList.add('sink'); ring(); Snd.tone(300,.12,'square',.07,0,.5);
  q('.pond').insertAdjacentHTML('beforeend','<div class="now">今！</div>'); btn('合わせる',false); msg(`${fc.f.pay}が食いついた`,true);
  const t=clock(); while(phase==='bite'&&(clock()-t)/1000<S.HOOK) await sleep(16);
  q('.now')?.remove();
  fc.e.style.visibility='hidden';
  if(phase!=='hooked'){ phase='idle'; why='合わせが遅れて逃げられた'; }
  else { Snd.reach(); ok=await fight(fc.f); why=ok?'':'張りを保てずに逃げられた'; }
  phase='idle'; held=false;
  const u2=q('[data-u]'); u2.className='uki'; u2.style.top='104%'; line(50,110);
  // 釣ったたい焼きは池からいなくなる。逃げたたい焼きは流れにもどる
  const i=fishes.indexOf(fc);
  if(ok){ fc.e.remove(); fishes.splice(i,1); if(fishes.filter(o=>o.lane===fc.lane).length<2) fishes.push(spawn(fc.lane,fc.lane%2?-1:1)); }
  else { fc.e.style.visibility=''; fc.e.classList.remove('go'); fc.busy=false; }
  fishes=fishes.filter(o=>o.lane!=null); chanceTag();
  let pay=0,g=0,fish=null;
  if(ok){ const f=fc.f; fish=[f.n,f.img]; pay=f.pay; g=pay>=2000?2:pay>=400?1:0;
    TI.S.pend.res={pay}; TI.save();
    TI.S.zukan=TI.S.zukan||{}; const z=TI.S.zukan.S41=TI.S.zukan.S41||{}; const first=!z[fish[0]]; z[fish[0]]=(z[fish[0]]||0)+1; setRec(ID,'n',rec(ID,'n')+1);
    q('.pond').insertAdjacentHTML('beforeend',`<div class="card ${['','silver','gold'][g]}"><img src="${IMG(fish[1])}"><b>${fish[0]}　${fmt(pay)}</b><small>${first?'図鑑に新しく登録':'図鑑 '+z[fish[0]]+'匹目'}</small></div>`);
    Snd.win(); if(pay>=800) party(1500); await sleep(1500);
  } else { Snd.lose(); msg(why); await sleep(1600); } // 0.7秒だと逃げた理由が読めないうちに消えた
  TI.finish(ID,bet,pay,{skill:ok,sec:Math.round((Date.now()-t0)/1000)});
  busy=false; crs.lock(false); zukan(); btn('落とす'); q('[data-t]').textContent=''; q('[data-zt]').textContent='';
  TI.result(st,{pay,again:()=>{ q('.card')?.remove(); crs.draw(); }});
}
function ring(){ q('.pond').insertAdjacentHTML('beforeend',`<div class="ring" style="left:${ukiPos.x}%;top:${ukiPos.y}%"></div>`); setTimeout(()=>q('.ring')?.remove(),1000); }
function fight(fc){
  return new Promise(res=>{
    let x=S.START, zt=0, el=0, last=clock(), lastTick=0;
    btn('巻く（押す・離す）',false); msg('押すと張る、離すとゆるむ。緑の中に3秒',true);
    const u=q('[data-u]'); u.className='uki';
    const f=h(`<img class="catch pull" src="${IMG('t14')}" style="left:${ukiPos.x}%;top:${ukiPos.y+8}%;width:${fc.sz+8}cqmin">`); q('.pond').appendChild(f);
    const step=()=>{
      if(!st.isConnected){ res(false); return; }
      const now=clock(), dt=Math.min(.05,(now-last)/1000); last=now; el+=dt;
      x=S.tension(x,held,dt); if(S.inZone(x)) zt+=dt;
      const b=q('[data-b]'); b.style.width=x+'%'; b.className='bar'+(x>S.HI?' hi':x<S.LO?' lo':'');
      q('[data-t]').textContent=Math.max(0,S.FIGHT-el).toFixed(1)+'秒'; q('[data-zt]').textContent=`緑の中 ${Math.min(zt,S.NEED).toFixed(1)} / ${S.NEED.toFixed(1)}秒`;
      // 魚は張りが強いほど手前に寄ってくる
      const ty=ukiPos.y+8+(100-ukiPos.y)*Math.min(1,zt/S.NEED)*.6; f.style.top=ty+'%'; line(ukiPos.x,ty-6);
      q('[data-ln]').setAttribute('stroke',x>S.HI?'#ff6b8b':x<S.LO?'#9ad0ff':'#fff');
      if(el-lastTick>.2){ lastTick=el; Snd.tone(S.inZone(x)?660:330,.04,'square',.02); }
      if(zt>=S.NEED){ f.remove(); res(true); return; }
      if(el>=S.FIGHT){ f.classList.remove('pull'); f.animate([{opacity:1},{opacity:0,transform:'translate(-50%,0)'}],{duration:500,fill:'forwards'}); setTimeout(()=>f.remove(),500); res(false); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
TI.add({id:ID,no:'S41',area:'S',name:'夕なぎ釣り堀',img:'t13',sec:25,kind:'skill',prices:[100,200,300,400],maxPay:2000,
  mount(s){ st=s; busy=false; phase='idle'; render(); },
  unmount(){ cancelAnimationFrame(raf); busy=false; phase='idle'; },
  busy:()=>busy,
});
})();
