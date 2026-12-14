/* スロット：目押しスロット
   楽しさ：自分の指で止める手応えと、ランプが光った瞬間。光ったらグラサンかあまあまをねらって止める。
   そろうとボーナスゲーム（BETなしで回せて毎回抹茶がそろう）。ルールは js/logic/meoshi.js */
(function(){
const N=MO.N, SP=13, SP_BONUS=8;
const HOST={idle:'t30',hmm:'t31',reach:'t09',win:'t04',big:'t03',lose:'t28',lamp:'t29',cry:'t15'};
let st,bet,busy=false,raf=0,curBet=0,tops=[0,7,14],spinning=[false,false,false],stopped=[true,true,true],flag=null,resolveStop=null;
const S=()=>TI.S.mo||(TI.S.mo={carry:null,left:0,kind:null,bet:0,total:0});
function css(){ if($('#moCss')) return; document.head.appendChild(h(`<style id="moCss">
.mo{--cw:min(calc((100cqw - 70px)/3),130px);--chh:min(calc((100cqh - 178px)/3),calc(var(--cw)*.82))}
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
.mo .lampP{position:relative;flex:none;width:58px;height:44px;display:flex;align-items:center;justify-content:center;z-index:4;pointer-events:none}
.mo .lampP img{width:52px;filter:grayscale(1) brightness(.45)}
.mo .lampP.on img{filter:none;animation:peka .5s ease-in-out infinite alternate}
.mo .lampP.on::before{content:"";position:absolute;inset:-10px;border-radius:50%;background:radial-gradient(circle,#ffe36b,#ff7b00 45%,transparent 70%);animation:peka .5s ease-in-out infinite alternate}
@keyframes peka{from{transform:scale(.9);opacity:.75}to{transform:scale(1.12);opacity:1}}
.mo .lever{width:58px;height:104px;flex:none;border:none;background:none;position:relative}
.mo .lever .rod{position:absolute;left:24px;bottom:28px;width:10px;height:58px;border-radius:5px;background:linear-gradient(90deg,#9a9a9a,#f4f4f4,#8a8a8a);transform-origin:50% 100%;transition:transform .15s}
.mo .lever .knob{position:absolute;left:-14px;top:-20px;width:38px;height:38px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff9aa8,#c8102e 60%,#6d0a1e);box-shadow:0 3px 0 #3a0010}
.mo .lever .base{position:absolute;left:8px;bottom:12px;width:42px;height:22px;border-radius:8px;background:linear-gradient(180deg,#4a2a5a,#2a1033);box-shadow:0 3px 0 #120616}
.mo .lever.pull .rod{transform:scaleY(.45)}
.mo .lever:disabled{filter:grayscale(.7) brightness(.6)}
.mo .lever small{position:absolute;left:0;right:0;bottom:-4px;font-family:"Dela Gothic One";font-size:11px;color:#ffd9c2;text-align:center}
.mo .hd{display:flex;align-items:center;gap:8px;margin:0 6px 6px;min-height:0}
.mo .hd>img{height:min(64px,13cqh);flex:none;filter:drop-shadow(0 4px 4px #0005);animation:bob 1.3s ease-in-out infinite}
.mo .hd.joy>img{animation:moJoy .5s ease-in-out 2}.mo .hd.sad>img{animation:none;transform:rotate(-8deg) translateY(4px)}
.mo .hd.ree>img{animation:moShk .12s linear infinite}
@keyframes moShk{50%{transform:translateX(3px) rotate(3deg)}}
@keyframes moJoy{50%{transform:translateY(-16%) scale(1.08)}}
.mo .bub{flex:1;position:relative;background:#fff;border:3px solid #5a1e00;border-radius:14px;padding:5px 10px;font-family:"Dela Gothic One";font-size:clamp(12px,3.8cqw,17px);color:#5a1e00;line-height:1.3;min-height:2.6em;display:flex;align-items:center}
.mo .bub::before{content:"";position:absolute;left:-14px;top:50%;margin-top:-8px;border:8px solid transparent;border-right-color:#5a1e00}
.mo .bub.pop{animation:pop .3s}
.mo .bcnt{display:none;margin:0 auto 4px;font-family:"Dela Gothic One";font-size:14px;color:#fff;background:#c8102e;border-radius:10px;padding:1px 14px;box-shadow:0 0 0 2px #ffd23f}
.mo.bonus .bcnt{display:block}
.mo.bonus.big .win3{background:#3a0a5a;box-shadow:inset 0 0 0 3px #ffd23f,0 0 18px #ffd23f}
.mo.bonus.reg .win3{background:#0a2a6a;box-shadow:inset 0 0 0 3px #8fd0ff,0 0 18px #8fd0ff}
.mo .sb.tp{animation:blink .25s steps(2) infinite}
@media (max-height:760px){.mo .lever{height:80px}.mo .lever .rod{bottom:28px;height:36px}.mo .lever .knob{top:-20px;width:34px;height:34px;left:-12px}.mo .lever .base{bottom:14px;height:18px}.mo .lever small{bottom:-2px}}
.mo .hd{gap:16px}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function say(face,t,anim){ const top=q('.hd'); top.querySelector('img').src=IMG(HOST[face]||face); const b=q('.bub'); b.textContent=t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); top.className='hd'+(anim?' '+anim:''); }
const mod=MO.mod, at=MO.at;
function chh(){ return q('.reel').getBoundingClientRect().height/3; }
function place(c){ const s=st.querySelectorAll('.strip')[c]; s.style.transform=`translateY(${-(tops[c]+N)*chh()}px)`; }
const ic=k=>`<img src="${IMG(MO.SYM[k])}" style="width:22px;vertical-align:middle">`;
function render(){
  st.innerHTML='';
  const col=c=>[0,1,2].map(()=>MO.STRIPS[c].map(k=>`<div class="cell"><img src="${IMG(MO.SYM[k])}"></div>`).join('')).join('');
  const m=h(`<div class="machine mo">${infoRow()}
    ${cabinet('',`<div class="screen" style="padding:6px 6px 8px">
      <div class="hd"><img src="${IMG('t30')}"><div class="bub"></div><div class="lampP" data-lamp><img src="${IMG('t30')}"></div></div>
      <div class="bcnt" data-bcnt></div>
      <div class="win3" data-win3>${[0,1,2].map(c=>`<div class="reel" data-r="${c}"><div class="strip">${col(c)}</div></div>`).join('')}</div>
      <div class="stops">${[0,1,2].map(c=>`<button class="sb" data-s="${c}">STOP</button>`).join('')}</div>
    </div>`)}
    <div class="msg" data-msg>レバーを引いてスタート</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="lever" data-go><span class="base"></span><span class="rod"><span class="knob"></span></span><small>レバー</small></button><button class="sideBtn" data-how>あそびかた<small>配当とボーナス</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('meoshi',[10,20,50,100,200,500],20); m.querySelector('[data-betslot]').appendChild(bet.el); bet.onchange=()=>{ if(!S().left) q('[data-bet]').textContent=fmt(bet.get()); };
  m.querySelector('[data-go]').onclick=pull;
  m.querySelectorAll('[data-s]').forEach(b=>b.onpointerdown=e=>{ e.preventDefault(); stop(+b.dataset.s); });
  const B=MO.BONUS;
  m.querySelector('[data-how]').onclick=()=>howTo('目押しスロット',`レバーで3つのリールが回ります。下のボタンで1つずつ止めます（どの順番でもOK）。<br>横3本とななめ2本、5本のラインのどれかにそろえば当たり。<table class="payTbl">
    <tr><td>${ic('S')} グラサン3つ（BIG）</td><td>x${MO.PAY.S}＋ボーナス${B.S.games}回</td></tr>
    <tr><td>${ic('A')} あまあま3つ（REG）</td><td>x${MO.PAY.A}＋ボーナス${B.A.games}回</td></tr>
    <tr><td>${ic('M')} 抹茶3つ</td><td>x${MO.PAY.M}</td></tr>
    <tr><td>${ic('W')} スマイル3つ</td><td>x${MO.PAY.W}</td></tr>
    <tr><td>${ic('K')} 左のリールにこげ</td><td>x${MO.CHERRY}</td></tr></table>
    抹茶とスマイルは、当たっていればリールがすべって勝手にそろいます。こげは左のリールで、こげの近くをねらわないとこぼれます。<br><br>
    <b>上のランプが光ったら</b>ボーナスが当たっています。グラサンかあまあまをねらって止めてください。ボタンを押してから最大${MO.SLIP}コマすべるので、少し手前で押すのがコツ。そろうまで次の回に持ち越します。<br>
    2つ止めてあと1つでそろう形になると、音と残りのボタンが点滅で知らせます。<br><br>
    <b>ボーナスゲーム</b>はBETなしで回せて、毎回抹茶がそろいます（ボーナスがそろったときのBETで計算）。`);
  requestAnimationFrame(()=>[0,1,2].forEach(place));
  setLamp(!!S().carry||S().left>0); bonusLook(); q('[data-bet]').textContent=fmt(S().left?S().bet:bet.get());
  if(S().left) say('big',`ボーナスのつづき！ あと${S().left}回、レバーを引こう`);
  else if(S().carry) say('lamp','ランプがついてる！ グラサンかあまあまをねらえ');
  else say('idle','レバーを引いて、ボタンで止めな。ランプが光ったら、ねらいどきだ');
}
function setLamp(on){ q('[data-lamp]').classList.toggle('on',on); q('.cab').classList.toggle('lit',on); }
function bonusLook(){ const s=S(), r=q('.mo'); r.classList.toggle('bonus',s.left>0); r.classList.toggle('big',s.kind==='S'); r.classList.toggle('reg',s.kind==='A');
  q('.cab').classList.toggle('hot',s.left>0);
  if(s.left>0){ const g=MO.BONUS[s.kind].games; q('[data-bcnt]').textContent=`${MO.BONUS[s.kind].name} BONUS ${g-s.left+1} / ${g}　合計 ${fmt(s.total)}`; }
  bet.el.disabled=s.left>0||busy; }
async function pull(){
  if(busy) return; Snd.init(); const s=S(), inB=s.left>0;
  const b=inB?s.bet:bet.get(); if(!inB&&!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; curBet=b; bet.el.disabled=true; q('[data-go]').disabled=true; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0';
  st.querySelectorAll('.cell.hit').forEach(e=>e.classList.remove('hit')); st.querySelectorAll('.ln').forEach(e=>e.remove());
  const lv=q('[data-go]'); lv.classList.add('pull'); Snd.roll(); setTimeout(()=>lv.classList.remove('pull'),180);
  flag=MO.draw(s.carry,inB);
  let fresh=false; if(!inB&&(flag==='S'||flag==='A')){ s.carry=flag; flag=null; fresh=true; TI.save(); }
  // 新しくボーナスが当たったとき、たまにレバーで先に光る（ほかは止めたあとで光る）
  if(fresh&&Math.random()<.35){ setLamp(true); Snd.big(); flash('#ffe36b'); say('lamp','光った！！ ねらえ！','joy'); }
  else if(inB) say('big',`ボーナス中！ 適当に止めても抹茶がそろうぞ`);
  else if(s.carry) say('lamp','ランプ点灯中。グラサンかあまあまをねらえ');
  else say('idle',['それっ','よーく見て止めな','いいリズムだ'][ri(3)]);
  setMsg(s.carry&&!inB&&q('[data-lamp]').classList.contains('on')?'グラサンかあまあまをねらって止めよう':'ボタンで止めよう', !!s.carry);
  spinning=[true,true,true]; stopped=[false,false,false];
  st.querySelectorAll('.reel').forEach(r=>r.classList.add('run'));
  const sp=inB?SP_BONUS:SP; let last=performance.now();
  const frame=now=>{ const dt=Math.min(.05,(now-last)/1000); last=now;
    for(let c=0;c<3;c++) if(spinning[c]){ tops[c]=mod(tops[c]-sp*dt); place(c); }
    if(spinning.some(Boolean)) raf=requestAnimationFrame(frame); };
  raf=requestAnimationFrame(frame);
  await sleep(350);
  st.querySelectorAll('.sb').forEach(b=>b.classList.add('on'));
  await new Promise(r=>resolveStop=r);
  await settle();
}
async function stop(c){
  if(!spinning[c]||!q('.sb[data-s="'+c+'"]').classList.contains('on')) return;
  const b=st.querySelectorAll('.sb')[c]; b.classList.remove('on','tp'); Snd.click();
  const s=S(), carry=s.left>0?null:s.carry;
  const p=Math.floor(tops[c]), target=MO.choose(c,p,tops,stopped,flag,carry);
  spinning[c]=false; const reel=st.querySelectorAll('.reel')[c];
  const from=tops[c], dist=mod(from-target)||0; const t0=performance.now(), dur=60+dist*55;
  await new Promise(done=>{ const f=now=>{ const k=Math.min(1,Math.max(0,(performance.now()-t0)/dur)); tops[c]=mod(from-dist*k); place(c); if(k<1) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
  tops[c]=target; place(c); reel.classList.remove('run'); stopped[c]=true; Snd.stop();
  reel.animate([{transform:'translateY(5px)'},{transform:'translateY(0)'}],{duration:140});
  // 2つ止まって、ボーナスがあと1つでそろう形ならテンパイ
  if(stopped.filter(Boolean).length===2&&carry&&MO.tenpai(tops,stopped,carry)){
    const rest=[0,1,2].find(i=>!stopped[i]); st.querySelectorAll('.sb')[rest].classList.add('tp');
    Snd.reach(); banner('テンパイ！','gold small'); say('reach',`あと1つ！ ${carry==='S'?'グラサン':'あまあま'}をねらえ…！`,'ree'); }
  if(stopped.every(Boolean)&&resolveStop){ const r=resolveStop; resolveStop=null; r(); }
}
async function settle(){
  const s=S(), inB=s.left>0, carry=inB?null:s.carry;
  const r=MO.settle(tops,flag);
  const wins=r.wins.filter(w=>w.k===flag||w.k===carry);
  let pay=0, bonus=null;
  wins.forEach(w=>{ pay+=curBet*MO.PAY[w.k]; if(w.k==='S'||w.k==='A') bonus=w.k;
    const L=MO.LINES[w.i]; [0,1,2].forEach(c=>{ const reel=st.querySelectorAll('.reel')[c]; reel.querySelectorAll('.cell')[mod(tops[c]+L[c])+N].classList.add('hit'); });
    const y=(L[0]+.5)*chh()+6; q('[data-win3]').insertAdjacentHTML('beforeend',`<span class="ln l on" style="top:${y-8}px">${w.i+1}</span>`); });
  if(flag==='K'&&MO.cherry(tops[0])){ pay+=curBet*MO.CHERRY; const reel=st.querySelectorAll('.reel')[0]; [0,1,2].forEach(i=>{ if(at(0,tops[0],i)==='K') reel.querySelectorAll('.cell')[mod(tops[0]+i)+N].classList.add('hit'); }); }
  if(pay>0){ gain(pay); q('[data-win]').textContent=fmt(pay); }
  if(inB){
    s.total+=pay; s.left--; Snd.coin();
    if(s.left<=0){ const kind=s.kind, total=s.total; bonusLook(); s.kind=null; s.total=0; TI.save(); setLamp(false); bonusLook();
      await sleep(400); Snd.drum(12,.07); await sleep(900);
      banner(`${MO.BONUS[kind].name} 合計 ${fmt(total)}`,'gold'); celebrate(total,s.bet,q('[data-win3]'));
      const nb=setRec('meoshi','max',total); if(nb) setTimeout(()=>banner('新記録！','gold small'),1100);
      say('big',`ボーナス終了！ 合計 ${fmt(total)} あんこ。またランプを光らせよう`,'joy');
      setMsg(`ボーナス合計 ${fmt(total)} あんこ`,true); q('[data-bet]').textContent=fmt(bet.get()); }
    else { TI.save(); bonusLook(); say('big',`抹茶！ あと${s.left}回`); setMsg(`+${fmt(pay)}　あと${s.left}回`,true); }
  } else if(bonus){
    s.carry=null; s.kind=bonus; s.left=MO.BONUS[bonus].games; s.bet=curBet; s.total=pay; TI.save();
    flash(bonus==='S'?'#ffe36b':'#8fd0ff'); party(); Snd.big();
    banner(bonus==='S'?'BIG BONUS':'REG BONUS',bonus==='S'?'gold':'blue');
    say('big',bonus==='S'?'そろったー！！ BIGだ！ ここから抹茶祭りだ':'REGだ！ ボーナスゲームいくぞ','joy');
    setMsg(`${MO.BONUS[bonus].name}！ ${fmt(pay)} あんこ　ボーナス${s.left}回`,true); bonusLook();
  } else {
    if(s.carry&&!q('[data-lamp]').classList.contains('on')){ setLamp(true); Snd.big(); flash('#ffe36b'); say('lamp','ペカッ！ ランプが光った！ 次はねらって止めろ','joy'); }
    if(pay>0){ celebrate(pay,curBet,q('[data-win3]')); if(!s.carry) say('win',flag==='M'?'抹茶だ、いいね':flag==='K'?'こげ、ひろった！':'スマイル、ちょっと戻り','joy'); setMsg(`${fmt(pay)} あんこ`,true); }
    else if(s.carry){ const tp=q('.sb.tp'); setMsg('ランプ点灯中！ グラサンかあまあまをねらって止めよう',true);
      if(tp||q('.hd.ree')) say('cry','おしいっ！ 少し手前で押すのがコツだ','sad'); }
    else { if(flag==='K') say('hmm','こげがこぼれた…左のリールでこげをねらうと拾えるぞ'); else say('hmm',['はずれだ。つぎつぎ','そろわなかったか','まだまだこれからだ'][ri(3)]); setMsg('はずれ…もう一回'); }
  }
  st.querySelectorAll('.sb').forEach(b=>b.classList.remove('tp'));
  busy=false; curBet=0; q('[data-go]').disabled=false; bonusLook();
}
TI.add({id:'meoshi',area:'slot',name:'目押しスロット',
  mount(s){ st=s; css(); busy=false; render(); },
  unmount(){ cancelAnimationFrame(raf); resolveStop=null; },
  busy:()=>busy,
});
})();
