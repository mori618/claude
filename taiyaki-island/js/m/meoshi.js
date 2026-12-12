/* スロット：目押しスロット（レバーで回して、ボタンで1つずつ止める）
   回すたびに中で当たりが決まっていて、小さい当たりは少しすべって勝手にそろう。
   ボーナス（グラサン・あまあま）が当たるとランプが光る。光ったら、ねらって止めないとそろわない（次の回に持ち越し） */
(function(){
const N=21, SP=13; // 1本のリールのコマ数、1秒に進むコマ数
const SYM={S:'t30',A:'t08',M:'t29',W:'t02',K:'t23',F:'t00',T:'t07'};
// W（スマイル）と M（抹茶）は5コマ以内に必ず出るように並べる。S と A は1つずつ
const STRIPS=[
  'WKMFWSMTWAMKWFMTWFMTW',
  'WTMFWSMKWFMAWTMFWKMTW',
  'WFMTWKMSWFMTWAMFWTMKW',
].map(s=>s.split(''));
const LINES=[[1,1,1],[0,0,0],[2,2,2],[0,1,2],[2,1,0]];
const PAY={S:90,A:25,M:4,W:2}, CHERRY=2;
const FLAG=[['S',1/240],['A',1/180],['K',1/40],['M',1/20],['W',1/10]];
let st,bet,busy=false,raf=0,curBet=0,tops=[0,7,14],spinning=[false,false,false],stopped=[true,true,true],carry=null,flag=null,lamp=false,pressAt=[],resolveStop=null;
function css(){ if($('#moCss')) return; document.head.appendChild(h(`<style id="moCss">
.mo{--cw:min(calc((100cqw - 70px)/3),130px);--chh:min(calc((100cqh - 118px)/3),calc(var(--cw)*.82))}
.mo .screen{container-type:size;justify-content:center}
.mo .win3{background:#6d0a1e;border-radius:12px;box-shadow:inset 0 0 0 3px #8a4b0f,inset 0 4px 10px #0008;margin:0 2px}
.mo .win3{position:relative;display:flex;gap:6px;justify-content:center;padding:6px 26px}
.mo .reel{position:relative;width:var(--cw);height:calc(var(--chh)*3);border-radius:10px;overflow:hidden;
  background:linear-gradient(180deg,#f3dcb0 0%,var(--cream) 18%,#fffdf6 50%,var(--cream) 82%,#f3dcb0 100%)}
.mo .reel::after{content:"";position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 16px 14px -8px rgba(60,20,0,.5),inset 0 -16px 14px -8px rgba(60,20,0,.5)}
.mo .strip{position:absolute;left:0;top:0;width:100%;will-change:transform}
.mo .cell{height:var(--chh);display:flex;align-items:center;justify-content:center}
.mo .cell img{height:84%;max-width:88%;object-fit:contain}
.mo .reel.run .strip{filter:blur(1px)}
.mo .reel .cell.hit img{filter:drop-shadow(0 0 8px #ffd23f) drop-shadow(0 0 3px #fff);animation:winC .45s ease-in-out infinite alternate}
@keyframes winC{to{transform:scale(1.14) rotate(-4deg)}}
.mo .ln{position:absolute;font-family:"Dela Gothic One";font-size:11px;color:#ffd9c2;width:18px;text-align:center}
.mo .ln.l{left:4px}.mo .ln.r{right:4px}
.mo .ln.on{color:#fff;background:var(--red);border-radius:6px;box-shadow:0 0 8px #ff2b5a}
.mo .bar{position:absolute;left:26px;right:26px;height:0;border-top:2px dashed #c8102e55;pointer-events:none}
.mo .stops{display:flex;gap:6px;justify-content:center;padding:0 26px}
.mo .sb{width:var(--cw);height:40px;margin-top:8px;font-size:13px;border:none;border-radius:17px;font-family:"Dela Gothic One";font-size:11px;letter-spacing:1px;color:#5a1e00;
  background:linear-gradient(180deg,#5a3a2a,#2a140a);box-shadow:0 4px 0 #120616;color:#8a6a5a}
.mo .sb.on{background:radial-gradient(circle at 50% 35%,#fff6c8,#ffc23a 55%,#e07a10);box-shadow:0 4px 0 #7a3b06,0 0 14px rgba(255,190,60,.9);color:#6d0a1e}
.mo .sb.on:active{transform:translateY(3px);box-shadow:0 1px 0 #7a3b06}
.mo .lampP{position:relative;margin:0 auto 4px;width:64px;height:40px;display:flex;align-items:center;justify-content:center;z-index:4;pointer-events:none}
.mo .lampP img{width:52px;filter:grayscale(1) brightness(.45)}
.mo .lampP.on img{filter:none;animation:peka .5s ease-in-out infinite alternate}
.mo .lampP.on::before{content:"";position:absolute;inset:-10px;border-radius:50%;background:radial-gradient(circle,#ffe36b,#ff7b00 45%,transparent 70%);animation:peka .5s ease-in-out infinite alternate}
@keyframes peka{from{transform:scale(.9);opacity:.75}to{transform:scale(1.12);opacity:1}}
.mo .lever{width:58px;height:104px;flex:none;border:none;background:none;position:relative}
.mo .lever .rod{position:absolute;left:24px;bottom:28px;width:10px;height:66px;border-radius:5px;background:linear-gradient(90deg,#9a9a9a,#f4f4f4,#8a8a8a);transform-origin:50% 100%;transition:transform .15s}
.mo .lever .knob{position:absolute;left:10px;top:-16px;width:38px;height:38px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff9aa8,#c8102e 60%,#6d0a1e);box-shadow:0 3px 0 #3a0010}
.mo .lever .base{position:absolute;left:8px;bottom:12px;width:42px;height:22px;border-radius:8px;background:linear-gradient(180deg,#4a2a5a,#2a1033);box-shadow:0 3px 0 #120616}
.mo .lever.pull .rod{transform:scaleY(.45)}
.mo .lever:disabled{filter:grayscale(.7) brightness(.6)}
.mo .lever small{position:absolute;left:0;right:0;bottom:-4px;font-family:"Dela Gothic One";font-size:11px;color:#ffd9c2;text-align:center}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
const mod=x=>((x%N)+N)%N;
const at=(c,t,r)=>STRIPS[c][mod(t+r)];
function chh(){ return q('.reel').getBoundingClientRect().height/3; }
function place(c){ const s=st.querySelectorAll('.strip')[c]; s.style.transform=`translateY(${-(tops[c]+N)*chh()}px)`; }
function render(){
  st.innerHTML='';
  const col=c=>[0,1,2].map(()=>STRIPS[c].map(k=>`<div class="cell"><img src="${IMG(SYM[k])}"></div>`).join('')).join('');
  const m=h(`<div class="machine mo">${infoRow()}
    ${cabinet('',`<div class="screen" style="padding:6px 6px 8px"><div class="lampP" data-lamp><img src="${IMG('t30')}"></div>
      <div class="win3" data-win3>${[0,1,2].map(c=>`<div class="reel" data-r="${c}"><div class="strip">${col(c)}</div></div>`).join('')}</div>
      <div class="stops">${[0,1,2].map(c=>`<button class="sb" data-s="${c}">STOP</button>`).join('')}</div>
    </div>`)}
    <div class="msg" data-msg>レバーを引いてスタート</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="lever" data-go><span class="base"></span><span class="rod"><span class="knob"></span></span><small>レバー</small></button><button class="sideBtn" data-how>あそびかた<small>配当とボーナス</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('meoshi',[10,20,50,100,200,500],20); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onclick=pull;
  m.querySelectorAll('[data-s]').forEach(b=>b.onpointerdown=e=>{ e.preventDefault(); stop(+b.dataset.s); });
  m.querySelector('[data-how]').onclick=()=>howTo('目押しスロット',`レバーで3つのリールが回ります。下のボタンで1つずつ止めます（どの順番でもOK）。<br>横3本とななめ2本、全部で5本のラインのどれかにそろえば当たり。<br><table class="payTbl">
    <tr><td><img src="${IMG('t30')}" style="width:22px;vertical-align:middle"> グラサン3つ（BIG）</td><td>BET x${PAY.S}</td></tr>
    <tr><td><img src="${IMG('t08')}" style="width:22px;vertical-align:middle"> あまあま3つ（REG）</td><td>BET x${PAY.A}</td></tr>
    <tr><td><img src="${IMG('t29')}" style="width:22px;vertical-align:middle"> 抹茶3つ</td><td>BET x${PAY.M}</td></tr>
    <tr><td><img src="${IMG('t02')}" style="width:22px;vertical-align:middle"> スマイル3つ</td><td>BET x${PAY.W}</td></tr>
    <tr><td><img src="${IMG('t23')}" style="width:22px;vertical-align:middle"> 左のリールにこげ</td><td>BET x${CHERRY}</td></tr></table><br>
    抹茶とスマイルは、当たっていればリールが少しすべって勝手にそろいます。<br>こげは左のリールで、こげの近くをねらって止めないとこぼれます。<br><b>上のグラサンのランプが光ったら</b>ボーナスが当たっています。グラサンかあまあまをねらって止めてください。そろうまで次の回に持ち越します。<br>ボタンを押してから、最大4コマすべって止まります。`);
  requestAnimationFrame(()=>[0,1,2].forEach(place));
  setLamp(!!carry); q('[data-bet]').textContent=fmt(bet.get());
}
function setLamp(on){ lamp=on; q('[data-lamp]').classList.toggle('on',on); }
function lineWins(T){
  // T: 3本のtop。そろったラインと記号
  const out=[]; LINES.forEach((L,i)=>{ const a=at(0,T[0],L[0]); if(a!=='K'&&a!=='F'&&a!=='T'&&at(1,T[1],L[1])===a&&at(2,T[2],L[2])===a) out.push({i,k:a}); });
  return out;
}
const cherry=t0=>[0,1,2].some(r=>at(0,t0,r)==='K');
// 止める位置をえらぶ。p=押したときのtop、c=リール
function choose(c,p){
  const cands=[0,1,2,3,4].map(d=>mod(p-d));
  const done=[0,1,2].filter(i=>stopped[i]&&i!==c);
  const last=done.length===2;
  const T=t=>{ const a=tops.slice(); a[c]=t; return a; };
  const feasible=(t,X)=>LINES.some(L=>[...done,c].every(i=>at(i,i===c?t:tops[i],L[i])===X));
  const otherWin=(t,X)=>last&&lineWins(T(t)).some(w=>w.k!==X&&(w.k==='S'||w.k==='A'));
  const badCherry=t=>c===0&&flag!=='K'&&cherry(t);
  const X=flag&&flag!=='K'?flag:null;
  if(X){ // そろえられる位置のうち、ほかの役がそろわない・真ん中の段・すべりが少ない順
    const sc=t=>(feasible(t,X)?0:1e3)+(badCherry(t)?500:0)+(last?(lineWins(T(t)).filter(w=>(w.k||w)!==X).length?100:0):0)+(at(c,t,1)===X?0:10)+cands.indexOf(t);
    const best=cands.slice().sort((a,b)=>sc(a)-sc(b))[0]; if(sc(best)<500) return best; }
  if(flag==='K'&&c===0){ const ok=cands.find(t=>cherry(t)); if(ok!==undefined) return ok; }
  // はずれにする：そろわない・こげが出ない位置
  const ok=cands.find(t=>!badCherry(t)&&!(last&&lineWins(T(t)).length)&&!(X&&false));
  return ok!==undefined?ok:cands[0];
}
async function pull(){
  if(busy) return; Snd.init(); const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; curBet=b; bet.el.disabled=true; q('[data-go]').disabled=true; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0';
  st.querySelectorAll('.cell.hit').forEach(e=>e.classList.remove('hit')); st.querySelectorAll('.ln').forEach(e=>e.remove());
  const lv=q('[data-go]'); lv.classList.add('pull'); Snd.roll(); setTimeout(()=>lv.classList.remove('pull'),180);
  // 当たりの抽選。ボーナスを持ち越しているあいだは小さい当たりはなし
  flag=carry; if(!flag){ let r=Math.random(); for(const [k,p] of FLAG){ if((r-=p)<0){ flag=k; break; } } if(flag==='S'||flag==='A') carry=flag; }
  // 新しくボーナスが当たったとき、たまにレバーで先に光る
  if(carry&&!lamp&&Math.random()<.35){ setLamp(true); Snd.big(); }
  setMsg(lamp?'ランプが光ってる！ グラサンかあまあまをねらえ':'ボタンで止めよう', lamp);
  spinning=[true,true,true]; stopped=[false,false,false];
  st.querySelectorAll('.reel').forEach(r=>r.classList.add('run'));
  let last=performance.now();
  const frame=now=>{ const dt=Math.min(.05,(now-last)/1000); last=now;
    for(let c=0;c<3;c++) if(spinning[c]){ tops[c]=mod(tops[c]-SP*dt); place(c); }
    if(spinning.some(Boolean)) raf=requestAnimationFrame(frame); };
  raf=requestAnimationFrame(frame);
  await sleep(350);
  st.querySelectorAll('.sb').forEach(b=>b.classList.add('on'));
  await new Promise(r=>resolveStop=r);
  await settle();
}
async function stop(c){
  if(!spinning[c]||!q('.sb[data-s="'+c+'"]').classList.contains('on')) return;
  const b=st.querySelectorAll('.sb')[c]; b.classList.remove('on'); Snd.click();
  const p=Math.floor(tops[c]), target=choose(c,p);
  // 押したところから target まで少しすべって止まる
  spinning[c]=false; const reel=st.querySelectorAll('.reel')[c];
  const from=tops[c], dist=mod(from-target)||0; const t0=performance.now(), dur=60+dist*55;
  await new Promise(done=>{ const f=now=>{ const k=Math.min(1,(now-t0)/dur); tops[c]=mod(from-dist*k); place(c); if(k<1) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
  tops[c]=target; place(c); reel.classList.remove('run'); stopped[c]=true; Snd.stop();
  reel.animate([{transform:'translateY(5px)'},{transform:'translateY(0)'}],{duration:140});
  // 2つ止まって、ボーナスがテンパイしていたら音
  if(stopped.filter(Boolean).length===2&&carry){ const rest=[0,1,2].find(i=>!stopped[i]); if(LINES.some(L=>[0,1,2].filter(i=>i!==rest).every(i=>at(i,tops[i],L[i])===carry))) Snd.reach(); }
  if(stopped.every(Boolean)&&resolveStop){ const r=resolveStop; resolveStop=null; r(); }
}
async function settle(){
  const wins=lineWins(tops); let pay=0, bonus=null;
  const ch=flag==='K'&&cherry(tops[0]);
  wins.forEach(w=>{ pay+=curBet*PAY[w.k]; if(w.k==='S'||w.k==='A') bonus=w.k;
    const L=LINES[w.i]; [0,1,2].forEach(c=>{ const reel=st.querySelectorAll('.reel')[c]; const idx=mod(tops[c]+L[c])+N; reel.querySelectorAll('.cell')[idx].classList.add('hit'); });
    const y=(LINES[w.i][0]+.5)*chh()+6; q('[data-win3]').insertAdjacentHTML('beforeend',`<span class="ln l on" style="top:${y-8}px">${w.i+1}</span>`); });
  if(ch){ pay+=curBet*CHERRY; const reel=st.querySelectorAll('.reel')[0]; [0,1,2].forEach(r=>{ if(at(0,tops[0],r)==='K') reel.querySelectorAll('.cell')[mod(tops[0]+r)+N].classList.add('hit'); }); }
  if(bonus){ carry=null; setLamp(false); }
  else if(carry&&!lamp){ setLamp(true); Snd.big(); flash('#ffe36b'); }
  if(pay>0){ gain(pay); q('[data-win]').textContent=fmt(pay);
    if(bonus==='S'){ banner('BIG BONUS','gold'); } else if(bonus==='A'){ banner('REG BONUS','blue'); }
    celebrate(pay,curBet,q('[data-win3]'));
    setMsg(bonus?`${bonus==='S'?'BIG':'REG'}！ ${fmt(pay)} あんこ`:`${fmt(pay)} あんこ`,true);
  } else setMsg(carry?'ランプ点灯中！ グラサンかあまあまをねらって止めよう':'はずれ…もう一回', !!carry);
  q('.cab').classList.toggle('lit',!!carry);
  busy=false; curBet=0; bet.el.disabled=false; q('[data-go]').disabled=false;
}
TI.add({id:'meoshi',area:'slot',name:'目押しスロット',
  mount(s){ st=s; css(); busy=false; render(); },
  unmount(){ cancelAnimationFrame(raf); },
  busy:()=>busy,
});
})();
