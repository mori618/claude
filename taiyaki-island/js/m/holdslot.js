/* スロット：ホールドスロット（ポーカー式）
   楽しさ：何を残すか決める判断と、2回目に「来い」と願うドキドキ。
   はずれるたびにアツアツゲージがたまり、満タンでアツアツタイム（グラサンが出やすい5ゲーム）。
   ルールと配当は js/logic/holdslot.js（おすすめホールドで戻り率 約96%） */
(function(){
let st,bet,g=[],held=[],phase=0,busy=false,curBet=0;
const HOST={idle:'t00',hmm:'t28',reach:'t09',win:'t04',big:'t03',lose:'t05',fire:'t06',cry:'t15'};
const S=()=>{ TI.S.hs=TI.S.hs||{heat:0,hot:0}; return TI.S.hs; };
function css(){ if($('#hsCss')) return; document.head.appendChild(h(`<style id="hsCss">
.hs{--hc:min(calc(18.4cqw - 5px),24cqh);--rh:calc(var(--hc)*1.45)}
.hs .screen{container-type:size;display:flex;flex-direction:column;justify-content:space-between;gap:6px;padding:8px}
.hs .top{display:flex;align-items:center;gap:8px;min-height:0}
.hs .top>img{height:min(24cqh,30cqw);filter:drop-shadow(0 4px 4px #0005);animation:bob 1.3s ease-in-out infinite;flex:none}
.hs .top.joy>img{animation:oppJoy .5s ease-in-out 2}.hs .top.sad>img{animation:none;transform:rotate(-8deg) translateY(4px)}
.hs .top.ree>img{animation:shk .12s linear infinite}
@keyframes shk{50%{transform:translateX(3px) rotate(3deg)}}
@keyframes oppJoy{50%{transform:translateY(-16%) scale(1.08)}}
.hs .tr{flex:1;display:flex;flex-direction:column;gap:6px;min-width:0}
.hs .bub{position:relative;background:#fff;border:3px solid #5a1e00;border-radius:14px;padding:6px 10px;font-family:"Dela Gothic One";font-size:clamp(13px,4.2cqw,19px);color:#5a1e00;line-height:1.3;min-height:2.6em;display:flex;align-items:center}
.hs .bub::before{content:"";position:absolute;left:-14px;top:50%;margin-top:-8px;border:8px solid transparent;border-right-color:#5a1e00}
.hs .bub.pop{animation:pop .3s}
.hs .gauge{display:flex;align-items:center;gap:6px;font-family:"Dela Gothic One";font-size:11px;color:#6a3a0a}
.hs .gauge .seg{flex:1;display:flex;gap:2px;height:14px;padding:2px;border-radius:8px;background:#3a1408;box-shadow:inset 0 2px 4px #000a}
.hs .gauge .seg i{flex:1;border-radius:3px;background:#5a2a14;transition:background .3s,box-shadow .3s}
.hs .gauge .seg i.on{background:linear-gradient(180deg,#ffe27a,#ff7a1a 60%,#d8341a);box-shadow:0 0 6px #ff9a3a}
.hs .gauge .seg i.new{animation:pop .4s}
.hs.fire .gauge .seg i{background:linear-gradient(180deg,#fff2a8,#ff5a1a);animation:fl .4s ease-in-out infinite alternate}
@keyframes fl{to{filter:brightness(1.4)}}
.hs .reels{display:flex;gap:5px;justify-content:center;padding:6px;border-radius:12px;background:#6d0a1e;box-shadow:inset 0 0 0 3px #8a4b0f,inset 0 4px 10px #0008;transition:box-shadow .3s}
.hs.fire .reels{background:linear-gradient(180deg,#a8200a,#5a0a0a);box-shadow:inset 0 0 0 3px #ffb02a,0 0 18px #ff6a1a}
.hs .reels.reach{box-shadow:inset 0 0 0 3px #ffd23f,0 0 24px #ffd23f;animation:hotGlow .3s ease-in-out infinite alternate}
.hs .reel{position:relative;width:var(--hc);height:var(--rh);border-radius:10px;overflow:hidden;
  background:linear-gradient(180deg,#f3dcb0 0%,var(--cream) 18%,#fffdf6 50%,var(--cream) 82%,#f3dcb0 100%)}
.hs .reel::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:10px;box-shadow:inset 0 12px 12px -8px rgba(60,20,0,.45),inset 0 -12px 12px -8px rgba(60,20,0,.45)}
.hs .strip{position:absolute;left:0;top:0;width:100%}
.hs .strip.blur{filter:blur(1.6px)}
.hs .cell{height:var(--rh);display:flex;align-items:center;justify-content:center}
.hs .cell img{width:96%;height:74%;object-fit:contain}
.hs .reel.held{box-shadow:0 0 0 3px var(--red),0 0 12px rgba(200,16,46,.8)}
.hs .reel .hb{position:absolute;left:50%;top:4px;transform:translateX(-50%);z-index:2;font-family:"Dela Gothic One";font-size:11px;color:#fff;background:var(--red);border-radius:6px;padding:0 6px;letter-spacing:1px;display:none}
.hs .reel.held .hb{display:block}
.hs .reel.pickable{cursor:pointer}
.hs .reel.pickable:not(.held) .cell img{opacity:.6}
.hs .reel.last{box-shadow:0 0 0 3px #ffd23f,0 0 18px #ffd23f}
.hs .reel.win .cell img{filter:drop-shadow(0 0 8px #ffd23f) drop-shadow(0 0 4px #fff);animation:winC .5s ease-in-out infinite alternate}
@keyframes winC{to{transform:scale(1.12) rotate(-4deg)}}
.hs .reel.dim{opacity:.35}
.hs .pt{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;padding:8px 12px;border-radius:10px;background:linear-gradient(180deg,#2a0f22,#14061a);box-shadow:0 0 0 2px #8a4b0f,inset 0 2px 6px #0008;font-size:clamp(12px,3.4cqmin,16px);font-weight:800}
.hs .pt div{display:flex;justify-content:space-between;color:#ffd9c2;padding:0 4px;border-radius:5px}
.hs .pt b{font-family:"Dela Gothic One";color:var(--gold);font-weight:400}
.hs .pt div.can{color:#fff;box-shadow:inset 0 0 0 1px #ffd23f88}
.hs .pt div.on{background:#ffd23f;color:#6d0a1e}.hs .pt div.on b{color:#6d0a1e}
.hs .rec{grid-column:1/-1;text-align:center;font-size:11px;color:#ffd9c2;opacity:.85}.hs .rec b{font-size:13px}
</style>`)); }
const q=s=>st.querySelector(s);
function say(face,t,anim){ const top=q('.top'); top.querySelector('img').src=IMG(HOST[face]||face); const b=q('.bub'); b.textContent=t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); top.className='top'+(anim?' '+anim:''); }
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function gauge(){ const s=S(), fire=s.hot>0; st.querySelector('.hs').classList.toggle('fire',fire);
  q('.gauge .seg').innerHTML=Array.from({length:HS.HEAT_MAX},(_,i)=>`<i class="${fire||i<s.heat?'on':''}${!fire&&i===s.heat-1?' new':''}"></i>`).join('');
  q('[data-gl]').textContent=fire?`アツアツ 残り${s.hot}`:'アツアツゲージ'; }
function render(){
  st.innerHTML='';
  if(!g.length) g=HS.KS.slice(0,5); held=[false,false,false,false,false];
  const m=h(`<div class="machine hs">${infoRow()}
    ${cabinet('',`<div class="screen">
      <div class="top"><img src="${IMG('t00')}"><div class="tr"><div class="bub"></div><div class="gauge"><span data-gl>アツアツゲージ</span><div class="seg"></div></div></div></div>
      <div class="reels">${g.map((k,i)=>`<div class="reel" data-i="${i}"><div class="strip"><div class="cell"><img src="${IMG(HS.SYM[k])}"></div></div><span class="hb">HOLD</span></div>`).join('')}</div>
      <div class="pt">${HS.PAY.map(([id,n,x])=>`<div data-p="${id}"><span>${n}</span><b>x${x}</b></div>`).join('')}<div class="rec">さいこう払い戻し <b data-rec>0</b></div></div></div>`)}
    <div class="msg" data-msg>BETをえらんで SPIN</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t00')}"><span>SPIN</span></button><button class="sideBtn" data-how>あそびかた<small>配当とゲージ</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('holdslot',[10,20,50,100,200,500,1000],20); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onclick=go;
  m.querySelector('[data-how]').onclick=()=>howTo('ホールドスロット',`1. SPINで5つのリールが回ります<br>2. 残したいたい焼きをタップして <b>HOLD</b>（おすすめは最初からついています）<br>3. 「もう一回」でHOLDしていないリールだけ回ります<br>4. そろい方で配当。<b>グラサン</b>はどのたい焼きにもなります<br><br>はずれるたびに<b>アツアツゲージ</b>がたまり、満タンになると<b>アツアツタイム</b>。${HS.HOT_GAMES}ゲームのあいだ、グラサンが出やすくなります。<br><br><table class="payTbl">${HS.PAY.map(([,n,x])=>`<tr><td>${n}</td><td>BET x${x}</td></tr>`).join('')}</table>`);
  m.querySelectorAll('.reel').forEach(r=>r.onclick=()=>toggle(+r.dataset.i));
  q('[data-bet]').textContent=fmt(bet.get()); q('[data-rec]').textContent=fmt(rec('holdslot','max'));
  gauge(); idle();
}
function idle(){ const s=S();
  if(s.hot>0) say('fire',`アツアツタイム中！ あと${s.hot}回、グラサンが出やすいぞ`);
  else say('idle','5つ回して、残すのを選んでもう一回。そろえば大当たり！'); }
function toggle(i){ if(phase!==1||busy) return; held[i]=!held[i]; Snd.click(); paintHeld(); aim(); }
function paintHeld(){ st.querySelectorAll('.reel').forEach((r,i)=>{ r.classList.toggle('held',held[i]); r.classList.toggle('pickable',phase===1); }); }
// 残したものから、ねらえる役を表に光らせる
function aim(){ const keep=g.filter((s,i)=>held[i]), c={}; let w=0; keep.forEach(s=>s==='wild'?w++:c[s]=(c[s]||0)+1);
  const top=Math.max(0,...Object.values(c))+w, free=5-keep.length, reachTop=top+free;
  st.querySelectorAll('.pt div[data-p]').forEach(d=>{ const id=d.dataset.p;
    const need={two:2,three:3,full:3,four:4,five:5,five_love:5,five_wild:5}[id]; d.classList.toggle('can',reachTop>=need&&id!=='five_wild'&&id!=='five_love'); }); }
async function spinReel(i,k,dur){
  const r=st.querySelectorAll('.reel')[i], strip=r.querySelector('.strip'), ch=r.getBoundingClientRect().height;
  const p=HS.picker(S().hot>0), n=Math.round(dur/70), keys=[k,...Array.from({length:n},p),g[i]];
  strip.innerHTML=keys.map(x=>`<div class="cell"><img src="${IMG(HS.SYM[x])}"></div>`).join('');
  strip.style.transition='none'; strip.style.transform=`translateY(${-(keys.length-1)*ch}px)`; void strip.offsetWidth;
  strip.classList.add('blur'); strip.style.transition=`transform ${dur}ms cubic-bezier(.15,.6,.25,1.04)`; strip.style.transform='translateY(0)';
  await sleep(dur-120); strip.classList.remove('blur'); await sleep(120); Snd.stop();
  strip.innerHTML=`<div class="cell"><img src="${IMG(HS.SYM[k])}"></div>`; strip.style.transition='none'; strip.style.transform='';
}
function clearMarks(){ st.querySelectorAll('.reel').forEach(r=>r.classList.remove('win','dim','last')); st.querySelectorAll('.pt div').forEach(d=>d.classList.remove('on','can')); q('.reels').classList.remove('reach'); }
async function go(){
  if(busy) return; Snd.init();
  const btn=q('[data-go]'); clearMarks();
  if(phase===0){
    const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; }
    curBet=b; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0';
    busy=true; btn.disabled=true; bet.el.disabled=true; held=[false,false,false,false,false]; paintHeld(); setMsg('');
    say(S().hot>0?'fire':'idle','それっ！');
    const p=HS.picker(S().hot>0), nx=g.map(()=>p());
    await Promise.all(nx.map((k,i)=>spinReel(i,k,650+i*170))); g=nx;
    const pre=HS.evalHand(g); held=HS.suggest(g); phase=1; paintHeld(); aim();
    st.querySelectorAll('.pt div').forEach(d=>d.classList.toggle('on',d.dataset.p===pre.id));
    const nk=held.filter(Boolean).length;
    if(pre.id!=='none') say('win',`いま${HS.name(pre.id)}！ 残して、もっと上をねらおう`);
    else if(nk) say('hmm','グラサンは何にでもなる。残しておこう');
    else say('hmm','バラバラだ…ぜんぶ回し直そう');
    setMsg('残すたい焼きをタップして「もう一回」',true);
    btn.classList.add('gold'); btn.querySelector('span').textContent='もう一回'; btn.disabled=false; busy=false;
  } else {
    busy=true; btn.disabled=true; phase=2; paintHeld(); setMsg('');
    const p=HS.picker(S().hot>0), nx=g.map((k,i)=>held[i]?k:p());
    const spin=[...nx.keys()].filter(i=>!held[i]), last=spin[spin.length-1];
    const reach=spin.length>0&&HS.isReach(nx,last);
    say('hmm','来い…！');
    let d=650; const ps=spin.map(i=>{ const dur=(d+=230)+(i===last&&reach?2200:0); return [i,spinReel(i,nx[i],dur)]; });
    for(const [i,pr] of ps){ if(i===last&&reach){ const best=HS.bestIf(nx,last);
        q('.reels').classList.add('reach'); st.querySelectorAll('.reel')[last].classList.add('last');
        say('reach',`リーチ！ あと1つで${HS.name(best.id)}！`,'ree'); banner('リーチ！','gold small'); Snd.reach(); Snd.drum(18,.1); }
      await pr; }
    g=nx; q('.reels').classList.remove('reach');
    const r=HS.evalHand(g), win=Math.floor(curBet*r.mult);
    st.querySelectorAll('.reel').forEach((el,i)=>{ el.classList.remove('held','pickable','last'); if(r.cells[i]) el.classList.add('win'); else if(r.id!=='none') el.classList.add('dim'); });
    st.querySelectorAll('.pt div').forEach(dv=>dv.classList.toggle('on',dv.dataset.p===r.id));
    const was=S().hot>0, nh=HS.nextHeat(S().heat,S().hot,win>0); Object.assign(S(),{heat:nh.heat,hot:nh.hot}); TI.save();
    if(win>0){ gain(win); q('[data-win]').textContent=fmt(win); celebrate(win,curBet,q('.reels'));
      if(r.mult>=25){ q('.cab').classList.add('hot'); say('big',`${HS.name(r.id)}！！ やったな！`,'joy'); }
      else if(r.mult>=2) say('win',`${HS.name(r.id)}！ いいぞ！`,'joy'); else say('win',`${HS.name(r.id)}。ちょっと戻ってきた`);
      setMsg(`${HS.name(r.id)}！ ${fmt(win)} あんこ`,true);
      if(setRec('holdslot','max',win)){ q('[data-rec]').textContent=fmt(win); setTimeout(()=>banner('新記録！','gold small'),900); } }
    else { Snd.lose(); say(reach?'cry':'lose',reach?'うわー、おしい！':'そろわなかった…','sad'); setMsg(S().hot?'そろわなかった…':'そろわなかった… ゲージが1つたまった'); }
    gauge();
    if(nh.start){ await sleep(win>0?1400:700); st.querySelector('.hs').classList.add('fire'); flash('#ff7a1a'); Snd.big(); banner('アツアツタイム！','gold');
      say('fire',`ゲージ満タン！ ${HS.HOT_GAMES}回のあいだグラサンが出やすいぞ`,'joy'); }
    else if(was&&!S().hot){ await sleep(900); say('idle','アツアツタイム終わり。またゲージをためよう'); }
    setTimeout(()=>q('.cab')?.classList.remove('hot'),2500);
    phase=0; btn.classList.remove('gold'); btn.querySelector('span').textContent='SPIN'; btn.disabled=false; bet.el.disabled=false; busy=false;
  }
}
TI.add({id:'holdslot',area:'slot',name:'ホールドスロット',
  mount(s){ st=s; css(); phase=0; busy=false; render(); },
  busy:()=>busy||phase===1,
});
})();
