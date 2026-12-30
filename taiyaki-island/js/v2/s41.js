/* S41 夕なぎ釣り堀（2026-12-30 作り直し、森さん「案1」= 桟橋から奥へ投げる。同日、森さん「この形に変える」で巻き方を作り直し）
   池を奥から見下ろす。遠い列ほど大きい数字のたい焼きが横に泳ぐ。
   「投げる」を長押しすると落ちる所が奥へのび、離すとそこへ餌が落ちる。いちばん近いたい焼きが寄ってきて必ず食いつく。
   右下のリールを指で回す（横や縦に滑らせても同じ）と、回した分だけ手前へ寄る。止めている間は動かない。
   たい焼きはときどき震えて（前ぶれ）から暴れ、暴れている間は沖へ戻る。暴れている間に回すと糸が赤くなって傷み、続けると切れる。
   食いついた所より 12m 戻ると逃げる。大きい数字ほど長く暴れる。泳ぎの揺れが大きいたい焼きほど元気で、暴れたときに強く戻る。
   入れたあんこが多いほど糸が太く、傷みにくい。もらえるあんこは釣れたたい焼きの数字だけ。数字のきまりは js/logic/v2.js の S41 */
(function(){
const S=V2.S41, ID='S41';
const KIND={50:{n:'アジ',img:'t00'},100:{n:'スズキ',img:'t29'},200:{n:'ヒラメ',img:'t13'},400:{n:'タイ',img:'t07'},800:{n:'ブリ',img:'t30'},2000:{n:'マグロ',img:'t03'}};
const LSPD=[3.5,4.5,6,7.5]; // 列ごとの泳ぐ速さ（池の幅の%/秒、奥ほどおそく見える）
const PIER=86;              // 桟橋の先（0m）の高さ（池の高さの%）
let st,crs,busy=false,raf=0,phase='idle',fishes=[],acc=0,rot=0;
// 距離 d(m) の、池の上からの高さ(%)。奥ほど目盛りがつまる
const yOf=d=>22.8+.772*(82-2.55*d+.0145*d*d);
// 距離 d の、たい焼きの幅（池の幅の%）
const wOf=(d,pay)=>(24-.3*d)*(pay>=2000?1.12:1);
v2css('s41Css',`
.machine.s41{gap:8px}
.s41 .pond{position:relative;flex:1 1 auto;min-height:0;width:100%;border-radius:14px;overflow:hidden;touch-action:manipulation;container-type:size;
  background:linear-gradient(180deg,#f6b37a 0 17.6%,#4f7a4a 17.6% 22.8%,#2f78b8 22.8%)}
.s41 .hud{position:absolute;left:0;right:0;top:0;z-index:6;display:flex;justify-content:space-between;align-items:baseline;padding:8px 12px 0;pointer-events:none}
.s41 .hud .credit{width:auto;justify-content:flex-start;gap:6px}
.s41 .hud small{font-weight:800;font-size:12px;color:#fff;text-shadow:0 1px 2px #6d2a0a}
.s41 .hud b{font-family:"Dela Gothic One";font-weight:400;font-size:20px;color:var(--gold);text-shadow:0 2px 0 #6d2a0a}
.s41 .best{display:flex;align-items:baseline;gap:6px}.s41 .best[hidden]{display:none}
.s41 .mark{position:absolute;left:0;right:0;height:1px;background:#ffffff38;z-index:1}
.s41 .mark span{position:absolute;right:6px;top:-15px;font-weight:800;font-size:10px;color:#ffffffb0}
.s41 svg.pier{position:absolute;left:0;top:0;width:100%;height:100%;z-index:1;pointer-events:none}
.s41 svg.ln path[data-rod]{transition:stroke .15s}
.s41 svg.ln{position:absolute;left:0;top:0;width:100%;height:100%;z-index:4;pointer-events:none}
.s41 .tf{position:absolute;z-index:2;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);pointer-events:none}
.s41 .tf i{display:block;width:100%;animation:s41sw var(--ws,1s) ease-in-out infinite alternate}
@keyframes s41sw{from{transform:rotate(calc(var(--wg,4deg)*-1))}to{transform:rotate(var(--wg,4deg))}}
.s41 .tf img{display:block;width:100%;filter:drop-shadow(0 3px 3px #0005)}
.s41 .tf.r img{transform:scaleX(-1)}
.s41 .tf b{margin-top:-4px;padding:0 8px;border:2px solid #ffffff60;border-radius:999px;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(11px,3.6cqw,15px);line-height:1.35;color:#fff;background:#12325fcc;white-space:nowrap}
.s41 .tf.hook{z-index:3}
.s41 .pond.fighting .tf:not(.hook){opacity:.5}
.s41 .tf.hook b{background:#c8102e;border-color:#fff}
.s41 .tf.hook i{animation:s41c 1.2s ease-in-out infinite alternate}
@keyframes s41c{from{transform:translateY(-3%) rotate(-3deg)}to{transform:translateY(3%) rotate(3deg)}}
.s41 .tf.hook.warn i{animation:s41q .07s linear infinite alternate}
@keyframes s41q{from{transform:translateX(-7%) rotate(-7deg)}to{transform:translateX(7%) rotate(7deg)}}
.s41 .tf.hook.thrash i{animation:s41t .16s ease-in-out infinite alternate}
@keyframes s41t{from{transform:translateX(-14%) rotate(-24deg)}to{transform:translateX(14%) rotate(24deg)}}
.s41 .tag{position:absolute;z-index:5;transform:translate(0,-50%);padding:2px 9px;border-radius:999px;background:#12325f;color:#fff;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(11px,3.6cqw,15px);white-space:nowrap;pointer-events:none}
.s41 .land{position:absolute;z-index:3;width:13cqw;height:4.2cqw;transform:translate(-50%,-50%);border-radius:50%;border:2px solid #fff;pointer-events:none}
.s41 .bait{position:absolute;z-index:4;width:10px;height:10px;transform:translate(-50%,-50%);border-radius:50%;background:#e8a060;box-shadow:0 0 0 2px #6d0a1e;pointer-events:none;transition:left .45s ease-out,top .45s cubic-bezier(.3,-.6,.6,1)}
.s41 .uki{position:absolute;z-index:3;width:12px;height:20px;transform:translate(-50%,-85%);pointer-events:none}
.s41 .uki::before{content:"";position:absolute;inset:0 0 40% 0;border-radius:50% 50% 30% 30%;background:linear-gradient(180deg,#fff 0 45%,#e8102e 45%);box-shadow:0 0 0 2px #6d0a1e}
.s41 .uki.nib{animation:s41n .18s ease-in-out 2}
@keyframes s41n{50%{transform:translate(-50%,-55%)}}
.s41 .ring{position:absolute;z-index:2;width:14cqw;height:4.6cqw;transform:translate(-50%,-50%);border-radius:50%;border:2px solid #ffffffaa;animation:s41r .9s ease-out forwards;pointer-events:none}
@keyframes s41r{from{opacity:1;transform:translate(-50%,-50%) scale(.3)}to{opacity:0;transform:translate(-50%,-50%) scale(1.6)}}
.s41 .say{position:absolute;left:0;right:0;bottom:30px;z-index:6;text-align:center;font-weight:800;font-size:13px;color:#fff;text-shadow:0 1px 3px #000;pointer-events:none;padding:0 8px}
.s41 .say.hl{color:var(--gold)}
.s41 .big{position:absolute;left:50%;top:52%;z-index:7;width:50%;transform:translate(-50%,-50%);pointer-events:none;animation:pop .35s}
.s41 .big img{display:block;width:100%;filter:drop-shadow(0 6px 6px #0006)}
.s41 .catchCard{position:absolute;left:50%;top:80%;transform:translate(-50%,-50%);z-index:8;width:min(72cqw,280px);padding:12px 10px;border-radius:16px;text-align:center;background:#fff8ea;box-shadow:0 0 0 3px #8a4b0f,0 10px 20px #0006;animation:pop .35s;pointer-events:none}
.s41 .catchCard b{display:block;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(30px,11cqw,44px);line-height:1.1;color:#6d0a1e}
.s41 .catchCard small{display:block;margin-top:4px;font-weight:800;font-size:12px;color:#8a4b0f}
.s41 .catchCard em{display:block;margin-top:6px;font-style:normal;font-family:"Dela Gothic One";font-size:13px;color:#c8102e}
.s41 .ctl .go small{font-family:"M PLUS Rounded 1c";font-weight:800;font-size:12px;margin-top:2px}
.s41 .reel{position:relative;height:68px;touch-action:none;user-select:none;-webkit-user-select:none}
.s41 .reel[hidden],.s41 .ctl .go[hidden]{display:none}
.s41 .knob{position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px 0 0 -31px;border-radius:50%;background:#5a3418;box-shadow:0 0 0 4px #ffb81c inset}
.s41 .knob i{position:absolute;left:50%;top:50%;width:26px;height:4px;margin-top:-2px;background:#ffb81c;transform-origin:0 50%}
.s41 .knob i::after{content:"";position:absolute;right:-9px;top:-7px;width:18px;height:18px;border-radius:50%;background:#ffe2a0}
`);
const q=s=>st.querySelector(s);
function say(t,hl){ const m=q('[data-say]'); if(!m) return; m.textContent=t; m.classList.toggle('hl',!!hl); }
function pickKind(lane){ const k=S.LANES[lane].k; let x=Math.random()*k.reduce((a,c)=>a+c[1],0), i=0; while(x>=k[i][1]){ x-=k[i][1]; i++; } return k[i][0]; }
// 列 lane に1匹。x を決めないときは、泳いでくる側の外に置く
function spawn(lane,x){ const dir=lane%2?-1:1, pay=pickKind(lane), d=S.LANES[lane].d+(Math.random()-.5)*2, m=S.mOf();
  if(x==null){ const xs=fishes.filter(o=>o.lane===lane).map(o=>o.x); x=dir>0?Math.min(-14,...xs.map(v=>v-45)):Math.max(114,...xs.map(v=>v+45)); }
    // 元気なたい焼きほど泳ぎの揺れが大きく速い
  const e=h(`<div class="tf ${dir>0?'r':''}" style="--wg:${(2+7*(m-S.M[0])/(S.M[1]-S.M[0])).toFixed(1)}deg;--ws:${(1.3/m).toFixed(2)}s"><i><img src="${IMG(KIND[pay].img)}"></i><b>${pay}</b></div>`);
  q('[data-p]').appendChild(e); const o={pay,m,e,lane,d,ld:d,x,v:dir*LSPD[lane],busy:false}; place(o); return o; }
function place(o){ o.e.style.left=o.x+'%'; o.e.style.top=yOf(o.d)+'%'; o.e.style.width=wOf(o.d,o.pay)+'%'; }
function best(){ const v=rec(ID,'best'), e=q('[data-best]'); e.parentElement.hidden=!v; e.textContent=fmt(v); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine s41"></div>`);
  crs=creditCtl({id:ID,step:100,max:400,go:'投げる',onHow:how,onGo:onPress,
    onDraw:v=>{ if(busy) return; rodLine(Math.max(100,v)); say(v>0?'離した所に落ちる。遠いほど大きい数字':'あんこを入れてから投げる'); }});
  const marks=[10,20,30,40].map(d=>`<div class="mark" style="top:${yOf(d)}%"><span>${d}m</span></div>`).join('');
  const pond=h(`<div class="pond" data-p>
    <div class="hud"><span data-cr-slot></span><span class="best" hidden><small>さいこう</small><b data-best>0</b></span></div>
    ${marks}
    <svg class="pier" viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="31,100 69,100 60,${PIER} 40,${PIER}" fill="#8a5a32"/>
      ${[89,92.5,96].map(y=>{ const t=(y-PIER)/(100-PIER), l=40-9*t, r=60+9*t; return `<line x1="${l}" y1="${y}" x2="${r}" y2="${y}" stroke="#5e3a1c" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`; }).join('')}</svg>
    <svg class="ln" viewBox="0 0 100 100" preserveAspectRatio="none"><path data-ln d="" stroke="#fff" stroke-width="1.6" fill="none" vector-effect="non-scaling-stroke"/><path data-rod d="" stroke="#fff" fill="none" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>
    <div class="say" data-say></div>
  </div>`);
  pond.querySelector('[data-cr-slot]').replaceWith(crs.credit);
  m.append(pond,crs.ctl,crs.ctl2);
  // リール（巻いている間だけ、投げるボタンの場所に出す）
  const reel=h(`<div class="reel" data-reel hidden><div class="knob" data-k><i role="button" aria-label="リールの取っ手"></i></div></div>`);
  crs.ctl.appendChild(reel);
  const go=crs.ctl.querySelector('[data-go]'); go.insertAdjacentHTML('beforeend','<small>長押しで遠くへ</small>');
  const up=()=>{ if(phase==='aim') release(); }; go.onpointerup=up; go.onpointercancel=up; go.onlostpointercapture=up;
  st.appendChild(m); best();
  // 指を動かした道のりを、回した量としてためる。くるっと回しても、横や縦に滑らせても同じだけ巻ける（22pxで1ラジアン）
  let lp=null;
  reel.onpointerdown=e=>{ e.preventDefault(); try{ reel.setPointerCapture(e.pointerId); }catch(_){} lp=[e.clientX,e.clientY]; };
  reel.onpointermove=e=>{ if(!lp) return; const dA=Math.hypot(e.clientX-lp[0],e.clientY-lp[1])/22; lp=[e.clientX,e.clientY]; if(dA>0&&dA<3){ acc+=dA; rot+=dA; q('[data-k]').style.transform=`rotate(${rot}rad)`; } };
  reel.onpointerup=reel.onpointercancel=()=>{ lp=null; };
  fishes=[]; S.LANES.forEach((l,i)=>{ const x0=10+Math.random()*30; fishes.push(spawn(i,x0)); fishes.push(spawn(i,x0+50+Math.random()*10)); });
  crs.draw();
  cancelAnimationFrame(raf); lastT=0; idle();
}
function how(){ howTo('夕なぎ釣り堀',`<b>投げる</b>を長押しすると、落ちる所が奥へのびます。離した所に餌が落ち、いちばん近いたい焼きが必ず食いつきます。奥ほど大きい数字が泳いでいます。<br>
  食いついたら、右下のリールを指で回して巻きます（滑らせても巻けます）。回した分だけ手前へ寄ります。たい焼きが<b>震えたら手を止め</b>、暴れ終わったらまた回します。暴れている間に回すと糸が赤くなり、続けると切れます。暴れている間はたい焼きが沖へ戻り、戻りすぎると逃げられます。<br>
  大きい数字ほど長く暴れます。泳ぎの揺れが大きいたい焼きは元気で、暴れたときに強く沖へ戻ります。入れたあんこが多いほど糸が太く、切れにくく戻されにくくなります。釣れたら、書かれた数字の分のあんこが戻ります。`); }
let lastT=0;
function idle(){ if(!st.isConnected) return; const now=clock(); const dt=lastT?Math.min(.05,(now-lastT)/1000):0; lastT=now;
  fishes.forEach(o=>{ if(o.busy) return;
    if(o.goto){ const g=o.goto, dx=g.x-o.x, dd=g.d-o.d, sx=40*dt, sd=14*dt; o.x+=Math.sign(dx)*Math.min(Math.abs(dx),sx); o.d+=Math.sign(dd)*Math.min(Math.abs(dd),sd);
      o.e.classList.toggle('r',dx>0); if(Math.abs(g.x-o.x)<.01&&Math.abs(g.d-o.d)<.01){ o.goto=null; o.busy=true; g.done(); } }
    else { o.x+=o.v*dt; if(Math.abs(o.d-o.ld)>.05) o.d+=Math.sign(o.ld-o.d)*Math.min(Math.abs(o.ld-o.d),8*dt); o.e.classList.toggle('r',o.v>0); }
    place(o); });
  // 泳ぎきったたい焼きは、反対側から新しいたい焼きと入れかえる
  fishes.forEach((o,i)=>{ if(!o.busy&&!o.goto&&(o.v>0?o.x>116:o.x<-16)){ o.e.remove(); fishes[i]=spawn(o.lane); } });
  raf=requestAnimationFrame(idle); }
// 竿の先（右下）から出ている糸。太さは入れたあんこ、色は傷み（白→赤）。はりつめると真っすぐ
const RODW=[1.4,2.2,3,3.8];
function rodLine(bet,x,y,str=0,taut=false){ const p=q('[data-rod]'); if(!p) return; p.setAttribute('stroke-width',RODW[Math.max(0,Math.min(3,Math.round(bet/100)-1))]);
  const c=Math.min(1,str/70); p.setAttribute('stroke',c<.02?'#fff':`rgb(255,${Math.round(255-215*c)},${Math.round(255-235*c)})`);
  if(x==null){ p.setAttribute('d','M82 100 Q 80 93 73 91'); return; }
  // 傷みが大きいと、糸がぎざぎざにふるえて今にも切れそうに見える
  if(taut&&str>50){ const n=16, dx=x-82, dy=y-100, L=Math.hypot(dx,dy)||1, px=-dy/L, py=dx/L, amp=.3+1.4*(str-50)/50; let d='M82 100';
    for(let i=1;i<n;i++){ const t=i/n, o=(i%2?1:-1)*amp*(.6+.4*Math.random()); d+=` L ${(82+dx*t+px*o).toFixed(2)} ${(100+dy*t+py*o).toFixed(2)}`; }
    p.setAttribute('d',d+` L ${x} ${y}`); return; }
  p.setAttribute('d',taut?`M82 100 L ${x} ${y}`:`M82 100 Q ${(82+x)/2+6} ${(100+y)/2+4} ${x} ${y}`); }
function line(x1,y1,x2,y2,dash){ const p=q('[data-ln]'); p.setAttribute('d',x1==null?'':`M${x1} ${y1} Q ${(x1+x2)/2} ${Math.min(y1,y2)-6} ${x2} ${y2}`); p.setAttribute('stroke-dasharray',dash?'4 4':''); }
// 長押しの間、落ちる所を奥へのばす（遅くする確認用の ?slow に関係なく、ほんとうの時間で）
let aimT=0, aimD=S.MIND;
function onPress(e){
  if(busy||phase!=='idle'||!(crs.get()>0)) return;
  try{ e&&e.target.closest('[data-go]').setPointerCapture(e.pointerId); }catch(_){}
  q('.big')?.remove(); q('.catchCard')?.remove();
  phase='aim'; aimT=performance.now(); aimD=S.MIND;
  const l=h(`<div class="land" data-land></div>`), t=h(`<div class="tag" data-tag></div>`); q('[data-p]').append(l,t);
  const step=()=>{ if(phase!=='aim'||!st.isConnected) return; aimD=S.castD((performance.now()-aimT)/1000); const y=yOf(aimD);
    l.style.left='50%'; l.style.top=y+'%'; t.textContent=Math.round(aimD)+'m'; t.style.left='calc(50% - 13cqw - 56px)'; t.style.top=y+'%';
    line(50,PIER,50,y,true); requestAnimationFrame(step); };
  step();
}
function release(){ if(phase!=='aim') return; aimD=S.castD((performance.now()-aimT)/1000); q('[data-land]')?.remove(); q('[data-tag]')?.remove(); line(); cast(aimD); }
async function cast(dl){
  phase='cast';
  const bet=crs.take();
  if(!TI.begin(ID,bet)){ crs.after(bet); phase='idle'; say('あんこが足りないよ'); return; }
  crs.settle(); busy=true; crs.lock(true); const t0=Date.now();
  crs.go('待つ',true); q('.ctl .go small').hidden=true;
  const yl=yOf(dl), pond=q('[data-p]');
  const bait=h(`<div class="bait" style="left:50%;top:${PIER}%"></div>`); pond.appendChild(bait); void bait.offsetWidth; bait.style.top=yl+'%';
  Snd.tone(600,.15,'triangle',.05,0,.4); say(Math.round(dl)+'mに投げた');
  await sleep(460); bait.remove();
  const u=h(`<div class="uki" style="left:50%;top:${yl}%"></div>`); pond.appendChild(u); ring(50,yl); rodLine(bet,50,yl);
  // 落ちた所にいちばん近いたい焼きが寄ってきて、必ず食いつく
  const near=o=>Math.hypot((o.x-50)*.35,o.d-dl);
  const tgt=fishes.filter(o=>!o.busy&&o.x>-6&&o.x<106).sort((a,b)=>near(a)-near(b))[0]||fishes.filter(o=>!o.busy).sort((a,b)=>near(a)-near(b))[0];
  await new Promise(r=>{ tgt.goto={x:tgt.x<50?46:54,d:dl,done:r}; });
  const nibs=1+ri(2);
  for(let i=0;i<nibs;i++){ await sleep(250+Math.random()*350); u.classList.remove('nib'); void u.offsetWidth; u.classList.add('nib'); Snd.tone(900,.03,'square',.02); }
  await sleep(150+Math.random()*300); u.remove(); ring(tgt.x,yl);
  tgt.e.classList.add('hook'); Snd.tone(300,.12,'square',.07,0,.5); Snd.reach();
  const r=await fight(tgt,bet,dl);
  const ok=r==='ok';
  if(r==='snap'){ const p=q('[data-rod]'); p.setAttribute('stroke','#ff3a3a'); await sleep(300); }
  q('[data-reel]').hidden=true; crs.ctl.querySelector('[data-go]').hidden=false; q('[data-tag]')?.remove();
  tgt.e.classList.remove('hook','warn','thrash');
  const i=fishes.indexOf(tgt);
  let pay=0;
  if(ok){ pay=tgt.pay; tgt.e.remove(); fishes[i]=spawn(tgt.lane);
    TI.S.pend.res={pay}; TI.save();
    TI.S.zukan=TI.S.zukan||{}; const z=TI.S.zukan.S41=TI.S.zukan.S41||{}; const nm=KIND[pay].n; z[nm]=(z[nm]||0)+1; setRec(ID,'n',rec(ID,'n')+1);
    const nb=setRec(ID,'best',pay);
    pond.insertAdjacentHTML('beforeend',`<div class="big"><img src="${IMG(KIND[pay].img)}"></div><div class="catchCard"><b>${fmt(pay)}</b><small>${Math.round(dl)}mから釣り上げた</small>${nb?'<em>さいこう更新</em>':''}</div>`);
    Snd.win(); if(pay>=800) party(1500);
  } else { tgt.busy=false; Snd.lose(); }
  TI.finish(ID,bet,pay,{skill:ok,sec:Math.round((Date.now()-t0)/1000)});
  phase='idle'; busy=false; crs.lock(false); crs.go('投げる'); q('.ctl .go small').hidden=false; best(); rodLine(100); crs.draw();
  if(ok) say(''); else say(r==='snap'?'糸が切れた':'逃げられた',true);
}
function ring(x,y){ const r=h(`<div class="ring" style="left:${x}%;top:${y}%"></div>`); q('[data-p]').appendChild(r); setTimeout(()=>r.remove(),900); }
// 巻く。リールを回した量 acc を1こまごとに使う
function fight(o,bet,d0){
  return new Promise(res=>{
    const pl=S.plan(o.pay);
    let s={d:d0,d0,str:0,bet,pay:o.pay,m:o.m,st:null}, el=0, last=clock(), lastTick=0, lastK='calm', ringT=0; const ox=o.x; acc=0;
    crs.ctl.querySelector('[data-go]').hidden=true; const reel=q('[data-reel]'); reel.hidden=false;
    const tag=h(`<div class="tag" data-tag></div>`); q('[data-p]').appendChild(tag);
    say('回すと寄る。震えたら手を止める',true); q('[data-p]').classList.add('fighting');
    const step=()=>{
      if(!st.isConnected){ res('gone'); return; }
      const now=clock(), dt=Math.min(.05,(now-last)/1000); last=now; el+=dt;
      const seg=S.at(pl,el), k=seg.k, a=acc; acc=0;
      s=S.step(s,a,dt,k);
      if(k!==lastK){ o.e.classList.toggle('warn',k==='warn'); o.e.classList.toggle('thrash',k==='thrash'); if(k==='warn') Snd.tone(520,.05,'square',.03);
        say(k==='thrash'?'暴れている。手を止める':'回すと寄る。震えたら手を止める',true); lastK=k; }
      // 暴れている間は左右に振れ、しぶきの輪が出る
      const sway=k==='thrash'?Math.sin(el*9)*6:0;
      o.d=Math.max(.5,Math.min(S.MAXD+4,s.d)); o.x=Math.max(10,Math.min(90,ox+sway)); place(o);
      const y=yOf(o.d); rodLine(bet,o.x,y-1,s.str,k==='thrash');
      if(k==='thrash'&&el-ringT>.3){ ringT=el; ring(o.x,y+2); }
      tag.textContent='あと '+Math.ceil(s.d)+'m'; tag.style.left=`calc(${o.x}% + ${wOf(o.d,o.pay)/2}% - 4px)`; tag.style.top=(y-3)+'%';
      if(a>0&&el-lastTick>.12){ lastTick=el; Snd.tone(k==='thrash'?240:620,.03,'square',.02); }
      if(s.st){ q('[data-p]').classList.remove('fighting'); res(s.st); return; }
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
