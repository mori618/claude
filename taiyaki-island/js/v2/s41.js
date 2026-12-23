/* S41 夕なぎ釣り堀（2026-12-23 作り直し）
   ウキが沈んだ瞬間に合わせ、押す・離すで糸の張りを緑の帯にとどめて釣り上げる。
   入れたあんこ（100〜400）で餌が良くなり、食いつきやすさが25・50・75・100%になる。
   もらえるあんこは釣れた魚で決まる（アジ200〜マグロ2,000）。入れた額で報酬は変わらない。 */
(function(){
const S=V2.S41, ID='S41';
// 魚ごとの報酬と出やすさ。平均は約440
const FISH=[{n:'アジ',img:'t00',pay:200,w:30},{n:'スズキ',img:'t29',pay:300,w:25},{n:'ヒラメ',img:'t13',pay:400,w:20},{n:'タイ',img:'t07',pay:600,w:13},{n:'ブリ',img:'t30',pay:800,w:8},{n:'マグロ',img:'t03',pay:2000,w:4}];
const lv=v=>Math.max(0,Math.min(3,Math.floor(v/100)-1));
function pickFish(){ let x=Math.random()*FISH.reduce((a,f)=>a+f.w,0), i=0; while(x>=FISH[i].w){ x-=FISH[i].w; i++; } return FISH[i]; }
let st,crs,busy=false,raf=0,held=false;
v2css('s41Css',`
.s41 .paper{display:flex;flex-direction:column;background:linear-gradient(180deg,#ff9f6b 0%,#ffcf8a 22%,#7ec8e8 23%,#3a8ad8 60%,#1a4f96 100%)}
.s41 .hud{position:relative;z-index:3;display:flex;justify-content:space-between;padding:6px 10px 0;font-family:"Dela Gothic One";font-size:clamp(11px,3.4cqw,14px);color:#6d0a1e}
.s41 .pond{position:relative;flex:1;min-height:0;overflow:hidden}
.s41 .wave{position:absolute;left:-10%;right:-10%;height:6px;border-radius:50%;background:#ffffff30;animation:s41w 3s ease-in-out infinite alternate}
@keyframes s41w{to{transform:translateX(6%)}}
.s41 .fish{position:absolute;width:15cqmin;opacity:.55;filter:brightness(.6) saturate(.6) drop-shadow(0 4px 4px #0004)}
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
`);
const q=s=>st.querySelector(s);
function msg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function btn(t,dis){ crs.go(t,dis); }
let fishes=[];
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine s41"></div>`);
  crs=creditCtl({id:ID,step:100,max:400,go:'投げる',onHow:how,
    onGo:()=>{ held=true; onPress(); },
    onDraw:v=>{ if(busy) return; const k=lv(v); q('[data-hud]')&&(q('[data-hud]').textContent=v>0?`${S.BAIT[k]}で1投`:''); msg(v>0?`${S.BAIT[k]}　食いつき ${S.BITE[k]*100}%`:'あんこを入れて 投げる'); }});
  m.append(crs.credit);
  m.insertAdjacentHTML('beforeend',cabinet('t-mini',`<div class="screen"><div class="paper">
    <div class="hud"><span data-hud></span><span data-z>図鑑 0 / 6</span></div>
    <div class="pond" data-p>
      <div class="wave" style="top:6%"></div><div class="wave" style="top:30%;animation-delay:-1s"></div><div class="wave" style="top:62%;animation-delay:-2s"></div>
      ${[0,1,2,3].map(i=>`<img class="fish" data-f="${i}" src="${IMG(['t00','t29','t07','t30'][i])}">`).join('')}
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
  crs.draw();
  fishes=[0,1,2,3].map(i=>({x:Math.random()*100,y:25+i*16,v:(Math.random()<.5?-1:1)*(4+Math.random()*5)}));
  cancelAnimationFrame(raf); idle();
}
function zukan(){ const z=TI.S.zukan?.S41||{}; q('[data-z]').textContent=`図鑑 ${Object.keys(z).length} / 6`; }
function how(){ howTo('夕なぎ釣り堀',`<b>1投</b>して、ウキが<b>沈んだら0.8秒以内</b>にボタンを押して合わせます。<br>かかったら5秒間のやりとり。ボタンを<b>押している間は糸が張り</b>、<b>離すとゆるみます</b>。張りを緑の帯の中に合わせて3秒保つと釣り上げます。<br>もらえるあんこは釣れた魚で決まります（${FISH.map(f=>f.n+fmt(f.pay)).join('、')}）。<br>あんこを多く入れるほど餌が良くなり、食いつきやすくなります（100で25%、200で50%、300で75%、400で必ず）。入れた額で、もらえる数は変わりません。`); }
let lastT=0;
function idle(t){ if(!st.isConnected) return; const now=clock(); const dt=lastT?Math.min(.05,(now-lastT)/1000):0; lastT=now;
  fishes.forEach((f,i)=>{ f.x+=f.v*dt; if(f.x<-15||f.x>105) f.v*=-1; const e=q(`[data-f="${i}"]`); if(e){ e.style.left=f.x+'%'; e.style.top=f.y+'%'; e.style.transform=f.v>0?'scaleX(-1)':''; } });
  raf=requestAnimationFrame(idle); }
let phase='idle', hookAt=0, ukiPos={x:50,y:50};
function line(x,y){ q('[data-ln]').setAttribute('d',`M50 110 Q ${(50+x)/2} ${y-20} ${x} ${y}`); }
function onPress(){
  if(phase==='idle'&&!busy) return cast();
  if(phase==='bite'){ phase='hooked'; return; }
}
async function cast(){
  if(!(crs.get()>0)) return;
  const price=crs.take(), k=lv(price);
  if(!TI.begin(ID,price)){ crs.after(price); msg('あんこが足りないよ'); return; }
  crs.settle(); busy=true; crs.lock(true); const t0=Date.now(); q('.card')?.remove();
  const bite=Math.random()<S.BITE[k];
  ukiPos={x:30+Math.random()*40,y:35+Math.random()*25};
  const u=q('[data-u]'); u.className='uki'; u.style.left=ukiPos.x+'%'; u.style.top=ukiPos.y+'%'; line(ukiPos.x,ukiPos.y);
  Snd.tone(600,.15,'triangle',.05,0,.4); btn('待つ…',true); msg('ウキをよく見て…'); q('[data-hud]').textContent=S.BAIT[k]+'で1投';
  await sleep(500); ring();
  let ok=false, why='';
  if(!bite){ for(let k=0;k<3;k++){ await sleep(1300); if(Math.random()<.5){ u.classList.remove('nib'); void u.offsetWidth; u.classList.add('nib'); } } why='食いつかなかった'; }
  else {
    const wait=1200+Math.random()*2200, nibs=1+ri(3);
    for(let k=0;k<nibs;k++){ await sleep(wait/(nibs+1)); u.classList.remove('nib'); void u.offsetWidth; u.classList.add('nib'); Snd.tone(900,.03,'square',.02); }
    await sleep(wait/(nibs+1));
    // 沈む：0.8秒以内に押す
    phase='bite'; held=false; u.classList.add('sink'); ring(); Snd.tone(300,.12,'square',.07,0,.5);
    q('.pond').insertAdjacentHTML('beforeend','<div class="now">今！</div>'); btn('合わせる',false);
    const t=clock(); while(phase==='bite'&&(clock()-t)/1000<S.HOOK) await sleep(16);
    q('.now')?.remove();
    if(phase!=='hooked'){ phase='idle'; why='合わせが遅れて逃げられた'; }
    else { Snd.reach(); ok=await fight(); why=ok?'':'張りを保てずに逃げられた'; }
  }
  phase='idle'; held=false;
  const u2=q('[data-u]'); u2.className='uki'; u2.style.top='104%'; line(50,110);
  let pay=0,g=0,fish=null;
  if(ok){ const f=pickFish(); fish=[f.n,f.img]; pay=f.pay; g=pay>=800?2:pay>=600?1:0;
    TI.S.pend.res={pay}; TI.save();
    TI.S.zukan=TI.S.zukan||{}; const z=TI.S.zukan.S41=TI.S.zukan.S41||{}; const first=!z[fish[0]]; z[fish[0]]=(z[fish[0]]||0)+1; setRec(ID,'n',rec(ID,'n')+1);
    q('.pond').insertAdjacentHTML('beforeend',`<div class="card ${['','silver','gold'][g]}"><img src="${IMG(fish[1])}"><b>${fish[0]}　${fmt(pay)}</b><small>${first?'図鑑に新しく登録':'図鑑 '+z[fish[0]]+'匹目'}</small></div>`);
    Snd.win(); if(pay>=800) party(1500); await sleep(1500);
  } else { Snd.lose(); msg(why); await sleep(700); }
  TI.finish(ID,price,pay,{skill:ok,sec:Math.round((Date.now()-t0)/1000)});
  busy=false; crs.lock(false); zukan(); btn('投げる'); q('[data-t]').textContent=''; q('[data-zt]').textContent='';
  const tip=ok?'':
    why.startsWith('食いつかなかった')?`この餌の食いつき率は${S.BITE[k]*100}%。あんこを多く入れるほど食いつきやすくなります。`:
    why.startsWith('合わせ')?'ウキがぐっと沈んでから0.8秒以内に押します。小さく動くのはまだ合図ではありません。':'押しっぱなしだと張りすぎます。短く押して離すのを繰り返すと、緑の帯にとどまります。';
  TI.result(st,{bet:price,pay,tip,face:ok?(g?'t08':'t04'):'t15',title:ok?fish[0]+'が釣れた':undefined,again:()=>{ q('.card')?.remove(); crs.draw(); }});
}
function ring(){ q('.pond').insertAdjacentHTML('beforeend',`<div class="ring" style="left:${ukiPos.x}%;top:${ukiPos.y}%"></div>`); setTimeout(()=>q('.ring')?.remove(),1000); }
function fight(){
  return new Promise(res=>{
    let x=S.START, zt=0, el=0, last=clock(), lastTick=0;
    btn('巻く（押す・離す）',false); msg('押すと張る、離すとゆるむ。緑の中に3秒',true);
    const u=q('[data-u]'); u.className='uki';
    const f=h(`<img class="catch pull" src="${IMG('t14')}" style="left:${ukiPos.x}%;top:${ukiPos.y+8}%">`); q('.pond').appendChild(f);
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
