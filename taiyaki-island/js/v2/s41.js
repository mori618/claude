/* S41 夕なぎ釣り堀（2026-12-30 作り直し、森さん「案1」= 桟橋から奥へ投げる。同日、森さん「この形に変える」で巻き方を作り直し）
   池を奥から見下ろす。遠い列ほど大きい数字のたい焼きが横に泳ぐ。
   「投げる」を長押しすると落ちる所が奥へのび、離すとそこへ餌が落ちる。いちばん近いたい焼きが寄ってきて必ず食いつく。
   食いついたら「投げる」が「巻く」になり、押している間だけ手前へ寄る（森さん「リールをボタン式にして 回す意味ないわ」）。離している間は動かない。
   たい焼きはときどき震えて（前ぶれ）から暴れ、暴れている間は沖へ戻る。暴れている間に押し続けると糸が赤くなって傷み、続けると切れる。
   食いついた所より 12m 戻ると逃げる。大きい数字ほど長く暴れる。泳ぎの揺れが大きいたい焼きほど元気で、暴れたときに強く戻る。
   入れたあんこが多いほど糸が太く、傷みにくい。もらえるあんこは釣れたたい焼きの数字だけ。数字のきまりは js/logic/v2.js の S41 */
(function(){
const S=V2.S41, ID='S41';
// 数字ごとに顔と形のちがうたい焼き3種類（1-2 森さん「案1」）。数字と釣りやすさは種類によらない
const KIND={50:[['アジ','t00'],['うとうとアジ','t02'],['のんびりアジ','t09']],100:[['スズキ','t29'],['はてなスズキ','t24'],['ぼんやりスズキ','t31']],
  200:[['ヒラメ','t13'],['ひやあせヒラメ','t05'],['てれヒラメ','t12']],400:[['タイ','t07'],['ハートのタイ','t08'],['ぷくぷくタイ','t32']],
  800:[['ブリ','t30'],['ふりむきブリ','t28'],['あしつきブリ','t38']],2000:[['マグロ','t03'],['ドリンクマグロ','t36'],['あしつきマグロ','t37']]};
const AR={}; // 絵の縦横比。数字の札を絵のすぐ下に置くのに使う
const LSPD=[3.5,4.5,6,7.5]; // 列ごとの泳ぐ速さ（池の幅の%/秒、奥ほどおそく見える）
const PIER=86;              // 桟橋の先（0m）の高さ（池の高さの%）
let st,crs,busy=false,raf=0,phase='idle',fishes=[],holding=false;
// 距離 d(m) の、池の上からの高さ(%)。奥ほど目盛りがつまる
const yOf=d=>22.8+.772*(82-2.55*d+.0145*d*d);
// 距離 d の、たい焼きの幅（池の幅の%）
const wOf=(d,pay)=>(24-.3*d)*(pay>=2000?1.12:1);
v2css('s41Css',`
.machine.s41{gap:8px}
.s41 .pond{position:relative;flex:1 1 auto;min-height:0;width:100%;border-radius:14px;overflow:hidden;touch-action:manipulation;container-type:size;
  background:linear-gradient(180deg,#f4a77a 0 22.8%,#2f78b8 22.8%)}
/* 空が低い画面では、丘が文字にかからない大きさまで景色を縮め、雲は出さない */
.s41 svg.sky{position:absolute;left:0;bottom:77.2%;width:100%;height:min(22.8cqh,calc((22.8cqh - 54px)*2.06));z-index:0;pointer-events:none}
@container (max-height:570px){.s41 svg.sky .cl{display:none}.s41 .say{top:33px}}
.s41 svg.wat path{vector-effect:non-scaling-stroke}
.s41 svg.wat{position:absolute;left:0;top:22.8%;width:100%;height:77.2%;z-index:0;pointer-events:none}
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
.s41 .tfl{position:absolute;z-index:3;transform:translate(-50%,0);pointer-events:none;padding:0 8px;border:2px solid #ffffff60;border-radius:999px;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(11px,3.6cqw,15px);line-height:1.35;color:#fff;background:#12325fcc;white-space:nowrap}
.s41 .gauge{position:absolute;right:6px;top:calc(22.8% + 44px);height:42%;width:16px;z-index:5;display:flex;flex-direction:column;align-items:center;pointer-events:none}
.s41 .gauge img{width:28px;margin-bottom:4px;filter:drop-shadow(0 1px 2px #0006)}
.s41 .gauge i{position:relative;flex:1;width:14px;border:2px solid #ffffffb0;border-radius:8px;background:#0b2c52b0;overflow:hidden}
.s41 .gauge u{position:absolute;left:0;right:0;bottom:0;height:0;background:#bfe6ff}
.s41 .gauge.warn u{background:#ffcf3a}.s41 .gauge.thrash u{background:#ff7a2f}
.s41 .gauge s{position:absolute;left:0;right:0;bottom:60%;height:2px;background:#ffffffc0}
.s41 .pond.fighting .mark span{right:28px}
.s41 .tf.hook{z-index:3}
.s41 .pond.fighting .tf:not(.hook),.s41 .pond.fighting .tfl:not(.hook){opacity:.5}
.s41 .tfl.hook{z-index:4;background:#c8102e;border-color:#fff}
.s41 .tf.hook i{animation:s41c 1.2s ease-in-out infinite alternate}
@keyframes s41c{from{transform:translateY(-3%) rotate(-3deg)}to{transform:translateY(3%) rotate(3deg)}}
.s41 .tf.hook.warn i{animation:s41q .07s linear infinite alternate}
@keyframes s41q{from{transform:translateX(-7%) rotate(-7deg)}to{transform:translateX(7%) rotate(7deg)}}
.s41 .tf.hook.thrash i{animation:s41t .2s ease-in-out infinite alternate}
@keyframes s41t{0%{transform:translate(-18%,0) rotate(-32deg)}50%{transform:translate(0,-26%) rotate(0)}100%{transform:translate(18%,0) rotate(32deg)}}
.s41 .tag{position:absolute;z-index:5;transform:translate(0,-50%);padding:2px 9px;border-radius:999px;background:#12325f;color:#fff;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(11px,3.6cqw,15px);white-space:nowrap;pointer-events:none}
.s41 .land{position:absolute;z-index:3;width:13cqw;height:4.2cqw;transform:translate(-50%,-50%);border-radius:50%;border:2px solid #fff;pointer-events:none}
.s41 .bait{position:absolute;z-index:4;width:10px;height:10px;transform:translate(-50%,-50%);border-radius:50%;background:#e8a060;box-shadow:0 0 0 2px #6d0a1e;pointer-events:none;transition:left .45s ease-out,top .45s cubic-bezier(.3,-.6,.6,1)}
.s41 .uki{position:absolute;z-index:3;width:12px;height:20px;transform:translate(-50%,-85%);pointer-events:none}
.s41 .uki::before{content:"";position:absolute;inset:0 0 40% 0;border-radius:50% 50% 30% 30%;background:linear-gradient(180deg,#fff 0 45%,#e8102e 45%);box-shadow:0 0 0 2px #6d0a1e}
.s41 .uki.nib{animation:s41n .18s ease-in-out 2}
@keyframes s41n{50%{transform:translate(-50%,-55%)}}
.s41 .ring{position:absolute;z-index:2;width:14cqw;height:4.6cqw;transform:translate(-50%,-50%);border-radius:50%;border:2px solid #ffffffaa;animation:s41r .9s ease-out forwards;pointer-events:none}
@keyframes s41r{from{opacity:1;transform:translate(-50%,-50%) scale(.3)}to{opacity:0;transform:translate(-50%,-50%) scale(1.6)}}
.s41 .say{position:absolute;left:0;right:0;top:44px;z-index:6;text-align:center;font-weight:800;font-size:14px;color:#fff;text-shadow:0 1px 3px #6d2a0a,0 0 2px #6d2a0a;pointer-events:none;padding:0 8px}
.s41 .big{position:absolute;left:50%;top:52%;z-index:7;width:50%;transform:translate(-50%,-50%);pointer-events:none;animation:pop .35s}
.s41 .big img{display:block;width:100%;filter:drop-shadow(0 6px 6px #0006)}
.s41 .catchCard{position:absolute;left:50%;top:80%;transform:translate(-50%,-50%);z-index:8;width:min(72cqw,280px);padding:12px 10px;border-radius:16px;text-align:center;background:#fff8ea;box-shadow:0 0 0 3px #8a4b0f,0 10px 20px #0006;animation:pop .35s;pointer-events:none}
.s41 .catchCard b{display:block;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(30px,11cqw,44px);line-height:1.1;color:#6d0a1e}
.s41 .catchCard small{display:block;margin-top:4px;font-weight:800;font-size:12px;color:#8a4b0f}
.s41 .catchCard em{display:block;margin-top:6px;font-style:normal;font-family:"Dela Gothic One";font-size:13px;color:#c8102e}
.s41 .ctl .go small{font-family:"M PLUS Rounded 1c";font-weight:800;font-size:12px;margin-top:2px}
`);
const q=s=>st.querySelector(s);
function say(t,hl){ const m=q('[data-say]'); if(!m) return; m.textContent=t; m.classList.toggle('hl',!!hl); }
function pickKind(lane){ const k=S.LANES[lane].k; let x=Math.random()*k.reduce((a,c)=>a+c[1],0), i=0; while(x>=k[i][1]){ x-=k[i][1]; i++; } return k[i][0]; }
// 列 lane に1匹。x を決めないときは、泳いでくる側の外に置く
function spawn(lane,x){ const dir=lane%2?-1:1, pay=pickKind(lane), k=KIND[pay][Math.floor(Math.random()*KIND[pay].length)], d=S.LANES[lane].d+(Math.random()-.5)*2, m=S.mOf();
  if(x==null){ const xs=fishes.filter(o=>o.lane===lane).map(o=>o.x); x=dir>0?Math.min(-14,...xs.map(v=>v-45)):Math.max(114,...xs.map(v=>v+45)); }
    // 元気なたい焼きほど泳ぎの揺れが大きく速い
  const e=h(`<div class="tf ${dir>0?'r':''}" style="--wg:${(2+7*(m-S.M[0])/(S.M[1]-S.M[0])).toFixed(1)}deg;--ws:${(1.3/m).toFixed(2)}s"><i><img src="${IMG(k[1])}"></i></div>`);
  /* 数字の札は、手前のたい焼きに隠れないよう、たい焼きとは別の重なりに置く */
  const lb=h(`<b class="tfl">${pay}</b>`);
  q('[data-p]').append(e,lb); const o={pay,k,m,e,lb,lane,d,ld:d,x,v:dir*LSPD[lane],busy:false}; place(o);
  if(!AR[k[1]]){ const im=e.querySelector('img'); im.addEventListener('load',()=>{ AR[k[1]]=im.naturalHeight/im.naturalWidth; place(o); },{once:true}); }
  return o; }
function place(o){ const y=yOf(o.d), w=wOf(o.d,o.pay); o.e.style.left=o.x+'%'; o.e.style.top=y+'%'; o.e.style.width=w+'%';
  o.lb.style.left=o.x+'%'; o.lb.style.top=`calc(${y}% + ${(w*(AR[o.k[1]]||.82)/2).toFixed(2)}cqw - 4px)`; }
function drop(o){ o.e.remove(); o.lb.remove(); }
function best(){ const v=rec(ID,'best'), e=q('[data-best]'); e.parentElement.hidden=!v; e.textContent=fmt(v); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine s41"></div>`);
  crs=creditCtl({id:ID,step:100,max:400,go:'投げる',onHow:how,onGo:onPress,
    onDraw:v=>{ if(busy) return; rodLine(Math.max(100,v)); say(v>0?'離した所に落ちる。遠いほど大きい数字':'あんこを入れてから投げる'); }});
  const marks=[10,20,30,40].map(d=>`<div class="mark" style="top:${yOf(d)}%"><span>${d}m</span></div>`).join('');
  const pond=h(`<div class="pond" data-p>
    <svg class="sky" viewBox="0 0 370 136" preserveAspectRatio="xMidYMax meet"><defs><linearGradient id="s41sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4a77a"/><stop offset="1" stop-color="#ffd59a"/></linearGradient></defs>
      <rect x="-200" y="-300" width="770" height="300" fill="#f4a77a"/><rect x="-200" width="770" height="104" fill="url(#s41sk)"/>
      <g class="cl" fill="#fff3df" stroke="#7a3a1a" stroke-width="2.5"><path d="M10 76 q7-13 22-8 q9-10 22-2 q12 0 10 10z"/><path d="M290 72 q6-11 19-7 q8-9 19-1 q11 0 9 8z"/></g>
      <circle cx="262" cy="100" r="28" fill="#ffe07a" stroke="#7a3a1a" stroke-width="3"/>
      <path d="M-200 100 L0 104 Q30 84 60 96 Q90 78 122 94 Q150 82 178 96 Q214 80 246 94 Q280 84 310 96 Q340 82 370 92 L570 96 V136 H-200Z" fill="#5c8a4f" stroke="#3a2412" stroke-width="3" stroke-linejoin="round"/>
      <g stroke="#3a2412" stroke-width="2.5"><circle cx="46" cy="94" r="14" fill="#3f6e3c"/><circle cx="64" cy="98" r="11" fill="#4b7d45"/><circle cx="318" cy="92" r="15" fill="#3f6e3c"/><circle cx="338" cy="98" r="10" fill="#4b7d45"/><circle cx="150" cy="96" r="10" fill="#4b7d45"/></g>
      <g stroke="#3a2412" stroke-width="2.5" stroke-linejoin="round"><rect x="194" y="96" width="30" height="22" fill="#d9874a"/><path d="M188 98 L209 82 L230 98Z" fill="#c8402e"/><rect x="205" y="104" width="8" height="14" fill="#6b3a1c"/></g>
      <rect x="-200" y="133" width="770" height="3" fill="#3a2412"/></svg>
    <svg class="wat" viewBox="0 0 370 452" preserveAspectRatio="none"><rect width="370" height="22" fill="#4a90cc"/><rect y="22" width="370" height="26" fill="#3d86c4"/>
      <g fill="#ffb46a"><rect x="248" y="4" width="28" height="4" rx="2"/><rect x="252" y="14" width="20" height="3" rx="1.5"/><rect x="244" y="25" width="34" height="3" rx="1.5"/><rect x="254" y="38" width="16" height="3" rx="1.5"/><rect x="250" y="54" width="22" height="3" rx="1.5"/></g>
      <g stroke="#ffffff40" stroke-width="2.5" stroke-linecap="round" fill="none" vector-effect="non-scaling-stroke"><path d="M30 72 h26"/><path d="M120 98 h34"/><path d="M290 88 h22"/><path d="M60 162 h40"/><path d="M220 180 h46"/><path d="M14 254 h30"/><path d="M300 238 h40"/><path d="M110 314 h54"/><path d="M250 332 h48"/><path d="M30 382 h40"/><path d="M300 402 h34"/></g></svg>
    <div class="hud"><span data-cr-slot></span><span class="best" hidden><small>さいこう</small><b data-best>0</b></span></div>
    ${marks}
    <svg class="pier" viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="31,100 69,100 60,${PIER} 40,${PIER}" fill="#8a5a32"/>
      ${[89,92.5,96].map(y=>{ const t=(y-PIER)/(100-PIER), l=40-9*t, r=60+9*t; return `<line x1="${l}" y1="${y}" x2="${r}" y2="${y}" stroke="#5e3a1c" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`; }).join('')}</svg>
    <svg class="ln" viewBox="0 0 100 100" preserveAspectRatio="none"><path data-ln d="" stroke="#fff" stroke-width="1.6" fill="none" vector-effect="non-scaling-stroke"/><path data-rod d="" stroke="#fff" fill="none" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>
    <div class="say" data-say></div>
  </div>`);
  pond.querySelector('[data-cr-slot]').replaceWith(crs.credit);
  m.append(pond,crs.ctl,crs.ctl2);
  const go=crs.ctl.querySelector('[data-go]'); go.insertAdjacentHTML('beforeend','<small>長押しで遠くへ</small>');
  const up=()=>{ holding=false; if(phase==='aim') release(); }; go.onpointerup=up; go.onpointercancel=up; go.onlostpointercapture=up;
  st.appendChild(m); best();
  fishes=[]; S.LANES.forEach((l,i)=>{ const x0=10+Math.random()*30; fishes.push(spawn(i,x0)); fishes.push(spawn(i,x0+50+Math.random()*10)); });
  crs.draw();
  cancelAnimationFrame(raf); lastT=0; idle();
}
function how(){ howTo('夕なぎ釣り堀',`<b>投げる</b>を長押しすると、落ちる所が奥へのびます。離した所に餌が落ち、いちばん近いたい焼きが必ず食いつきます。奥ほど大きい数字が泳いでいます。<br>
  食いついたら、<b>巻く</b>を押している間だけ手前へ寄ります。たい焼きが<b>震えたら指を離し</b>、暴れ終わったらまた押します。暴れている間に押し続けると糸が赤くなり、続けると切れます。暴れている間はたい焼きが沖へ戻り、戻りすぎると逃げられます。<br>
  大きい数字ほど長く暴れます。泳ぎの揺れが大きいたい焼きは元気で、暴れたときに強く沖へ戻ります。入れたあんこが多いほど糸が太く、切れにくく戻されにくくなります。釣れたら、書かれた数字の分のあんこが戻ります。`); }
let lastT=0;
function idle(){ if(!st.isConnected) return; const now=clock(); const dt=lastT?Math.min(.05,(now-lastT)/1000):0; lastT=now;
  fishes.forEach(o=>{ if(o.busy) return;
    if(o.goto){ const g=o.goto, dx=g.x-o.x, dd=g.d-o.d, sx=40*dt, sd=14*dt; o.x+=Math.sign(dx)*Math.min(Math.abs(dx),sx); o.d+=Math.sign(dd)*Math.min(Math.abs(dd),sd);
      o.e.classList.toggle('r',dx>0); if(Math.abs(g.x-o.x)<.01&&Math.abs(g.d-o.d)<.01){ o.goto=null; o.busy=true; g.done(); } }
    else { o.x+=o.v*dt; if(Math.abs(o.d-o.ld)>.05) o.d+=Math.sign(o.ld-o.d)*Math.min(Math.abs(o.ld-o.d),8*dt); o.e.classList.toggle('r',o.v>0); }
    place(o); });
  // 泳ぎきったたい焼きは、反対側から新しいたい焼きと入れかえる
  fishes.forEach((o,i)=>{ if(!o.busy&&!o.goto&&(o.v>0?o.x>116:o.x<-16)){ drop(o); fishes[i]=spawn(o.lane); } });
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
  if(phase==='fight'){ holding=true; try{ e&&e.target.closest('[data-go]').setPointerCapture(e.pointerId); }catch(_){} return; }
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
  tgt.e.classList.add('hook'); tgt.lb.classList.add('hook'); Snd.tone(300,.12,'square',.07,0,.5); Snd.reach();
  const r=await fight(tgt,bet,dl);
  const ok=r==='ok';
  if(r==='snap'){ const p=q('[data-rod]'); p.setAttribute('stroke','#ff3a3a'); await sleep(300); }
  holding=false; q('[data-tag]')?.remove();
  tgt.e.classList.remove('hook','warn','thrash'); tgt.lb.classList.remove('hook');
  const i=fishes.indexOf(tgt);
  let pay=0;
  if(ok){ pay=tgt.pay; const kd=tgt.k; drop(tgt); fishes[i]=spawn(tgt.lane);
    TI.S.pend.res={pay}; TI.save();
    TI.S.zukan=TI.S.zukan||{}; const z=TI.S.zukan.S41=TI.S.zukan.S41||{}; const nm=kd[0]; z[nm]=(z[nm]||0)+1; setRec(ID,'n',rec(ID,'n')+1);
    const nb=setRec(ID,'best',pay);
    pond.insertAdjacentHTML('beforeend',`<div class="big"><img src="${IMG(kd[1])}"></div><div class="catchCard"><b>${fmt(pay)}</b><small>${Math.round(dl)}mから釣り上げた</small>${nb?'<em>さいこう更新</em>':''}</div>`);
    Snd.win(); if(pay>=800) party(1500);
  } else { tgt.busy=false; Snd.lose(); }
  TI.finish(ID,bet,pay,{skill:ok,sec:Math.round((Date.now()-t0)/1000)});
  phase='idle'; busy=false; crs.lock(false); crs.go('投げる'); q('.ctl .go small').hidden=false; best(); rodLine(100); crs.draw();
  if(ok) say(''); else say(r==='snap'?'糸が切れた':'逃げられた',true);
}
function ring(x,y){ const r=h(`<div class="ring" style="left:${x}%;top:${y}%"></div>`); q('[data-p]').appendChild(r); setTimeout(()=>r.remove(),900); }
// 巻く。「巻く」を押している間だけ寄せる
function fight(o,bet,d0){
  return new Promise(res=>{
    const pl=S.plan(o.pay);
    let s={d:d0,d0,str:0,bet,pay:o.pay,m:o.m,st:null}, el=0, last=clock(), lastTick=0, lastK='calm', ringT=0; const ox=o.x;
    phase='fight'; holding=false; crs.go('巻く',false);
    const tag=h(`<div class="tag" data-tag></div>`); q('[data-p]').appendChild(tag);
    /* 暴れゲージ: 落ち着いている間に線（6割）までたまり、震える間に満ち、暴れる間に減る。plan の区切りそのもの */
    const gauge=h(`<div class="gauge" data-g><img src="${IMG(o.k[1])}"><i><s></s><u></u></i></div>`); q('[data-p]').appendChild(gauge); const gu=gauge.querySelector('u');
    say('押して巻く。震えたら離す',true); q('[data-p]').classList.add('fighting');
    const step=()=>{
      if(!st.isConnected){ res('gone'); return; }
      const now=clock(), dt=Math.min(.05,(now-last)/1000); last=now; el+=dt;
      const seg=S.at(pl,el), k=seg.k, a=holding?S.HOLD*dt:0, f=Math.min(1,Math.max(0,(el-seg.t0)/(seg.t1-seg.t0)));
      gu.style.height=(100*(k==='calm'?.6*f:k==='warn'?.6+.4*f:1-f)).toFixed(1)+'%';
      s=S.step(s,a,dt,k);
      if(k!==lastK){ o.e.classList.toggle('warn',k==='warn'); o.e.classList.toggle('thrash',k==='thrash'); gauge.classList.toggle('warn',k==='warn'); gauge.classList.toggle('thrash',k==='thrash'); if(k==='warn') Snd.tone(520,.05,'square',.03);
        say(k==='thrash'?'暴れている。指を離す':'押して巻く。震えたら離す',true); lastK=k; }
      // 暴れている間は左右に振れ、しぶきの輪が出る
      const sway=k==='thrash'?Math.sin(el*9)*6:0;
      o.d=Math.max(.5,Math.min(S.MAXD+4,s.d)); o.x=Math.max(10,Math.min(90,ox+sway)); place(o);
      const y=yOf(o.d); rodLine(bet,o.x,y-1,s.str,k==='thrash');
      if(k==='thrash'&&el-ringT>.18){ ringT=el; ring(o.x+(Math.random()-.5)*8,y+2); }
      tag.textContent='あと '+Math.ceil(s.d)+'m'; tag.style.left=`calc(${o.x}% + ${wOf(o.d,o.pay)/2}% - 4px)`; tag.style.top=(y-3)+'%';
      if(a>0&&el-lastTick>.12){ lastTick=el; Snd.tone(k==='thrash'?240:620,.03,'square',.02); }
      if(s.st){ gauge.remove(); q('[data-p]').classList.remove('fighting'); phase='end'; crs.go('待つ',true); res(s.st); return; }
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
