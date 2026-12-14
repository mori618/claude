/* スロット：たい焼きラインスロット
   楽しさ：3×3の9マス。ラインを増やすほど当たりやすく、2本・3本同時そろいで上乗せ、9マス全部そろえば x10。
   左と真ん中で「リーチ」になると、右のリールがゆっくり止まる。ルールは js/logic/lineslot.js */
(function(){
let st,bet,busy=false,nLines=3,pos=[0,5,10],curBet=0;
const HOST={idle:'t00',hmm:'t28',reach:'t09',win:'t04',big:'t03',lose:'t05',cry:'t15'};
const LN=()=>{ const v=TI.S.last.lsLines; return [1,3,5].includes(v)?v:3; };
const PTS=[[50,50,50],[17,17,17],[83,83,83],[17,50,83],[83,50,17]];   // ラインの縦位置（%）
function css(){ if($('#lsCss')) return; document.head.appendChild(h(`<style id="lsCss">
.ls{--cell:min(16.5cqh,24cqw)}
.ls .screen{container-type:size;display:flex;flex-direction:column;justify-content:space-between;gap:6px;padding:8px}
.ls .hd{display:flex;align-items:center;gap:8px;min-height:0}
.ls .hd>img{height:min(16cqh,22cqw);filter:drop-shadow(0 4px 4px #0005);animation:bob 1.3s ease-in-out infinite;flex:none}
.ls .hd.joy>img{animation:oppJoy .5s ease-in-out 2}.ls .hd.sad>img{animation:none;transform:rotate(-8deg) translateY(4px)}.ls .hd.ree>img{animation:shk .12s linear infinite}
@keyframes shk{50%{transform:translateX(3px) rotate(3deg)}}@keyframes oppJoy{50%{transform:translateY(-16%) scale(1.08)}}
.ls .bub{position:relative;flex:1;background:#fff;border:3px solid #5a1e00;border-radius:14px;padding:5px 10px;font-family:"Dela Gothic One";font-size:clamp(12px,3.9cqw,18px);color:#5a1e00;line-height:1.3;min-height:2.6em;display:flex;align-items:center}
.ls .bub::before{content:"";position:absolute;left:-14px;top:50%;margin-top:-8px;border:8px solid transparent;border-right-color:#5a1e00}
.ls .bub.pop{animation:pop .3s}
.ls .rw{position:relative;align-self:center;display:flex;gap:5px;padding:6px 22px;border-radius:12px;background:#6d0a1e;box-shadow:inset 0 0 0 3px #8a4b0f,inset 0 4px 10px #0008}
.ls .rw.reach{box-shadow:inset 0 0 0 3px #ffd23f,0 0 24px #ffd23f;animation:hotGlow .3s ease-in-out infinite alternate}
.ls .reel{position:relative;width:calc(var(--cell)*1.25);height:calc(var(--cell)*3);border-radius:10px;overflow:hidden;
  background:linear-gradient(180deg,#f3dcb0 0%,var(--cream) 12%,#fffdf6 50%,var(--cream) 88%,#f3dcb0 100%)}
.ls .reel::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:10px;box-shadow:inset 0 12px 12px -8px rgba(60,20,0,.45),inset 0 -12px 12px -8px rgba(60,20,0,.45)}
.ls .reel.last{box-shadow:0 0 0 3px #ffd23f,0 0 18px #ffd23f}
.ls .strip{position:absolute;left:0;top:0;width:100%}
.ls .strip.blur{filter:blur(1.6px)}
.ls .cell{height:var(--cell);display:flex;align-items:center;justify-content:center}
.ls .cell img{width:84%;height:84%;object-fit:contain}
.ls .cell.win img{filter:drop-shadow(0 0 8px #ffd23f) drop-shadow(0 0 4px #fff);animation:winC .5s ease-in-out infinite alternate}
@keyframes winC{to{transform:scale(1.12) rotate(-4deg)}}
.ls .lines{position:absolute;left:22px;top:6px;width:calc(100% - 44px);height:calc(100% - 12px);pointer-events:none;z-index:2;overflow:visible}
.ls .lines polyline{fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;opacity:0;vector-effect:non-scaling-stroke}
.ls .lines polyline.act{opacity:.28}
.ls .lines polyline.hit{opacity:1;stroke-width:5;filter:drop-shadow(0 0 4px #fff);animation:lnB .35s ease-in-out infinite alternate}
@keyframes lnB{to{opacity:.55}}
.ls .tag{position:absolute;left:3px;width:16px;height:16px;margin-top:-8px;border-radius:50%;font-family:"Dela Gothic One";font-size:10px;line-height:16px;text-align:center;color:#fff;opacity:.3}
.ls .tag.act{opacity:1;box-shadow:0 0 0 1px #fff}
.ls .pt{display:grid;grid-template-columns:repeat(3,1fr);gap:3px 8px;padding:6px 8px;border-radius:10px;background:linear-gradient(180deg,#2a0f22,#14061a);box-shadow:0 0 0 2px #8a4b0f,inset 0 2px 6px #0008}
.ls .pt div{display:flex;align-items:center;justify-content:space-between;padding:0 4px;border-radius:5px;color:#ffd9c2;font-family:"Dela Gothic One";font-size:clamp(11px,3.2cqmin,15px)}
.ls .pt img{height:clamp(16px,5cqmin,24px)}
.ls .pt b{color:var(--gold);font-weight:400}
.ls .pt div.on{background:#ffd23f;color:#6d0a1e}.ls .pt div.on b{color:#6d0a1e}
.ls .pt .note{grid-column:1/-1;justify-content:center;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:11px;opacity:.85}
.ls .lsHow{flex:none;width:30px;height:30px;border-radius:50%;border:0;background:#fff;box-shadow:0 0 0 2px #5a1e00,0 3px 0 #5a1e00;font-family:"Dela Gothic One";font-size:15px;color:#5a1e00;padding:0}
.ls .lnBtn b{font-family:"Dela Gothic One";font-size:18px;color:var(--red)}
</style>`)); }
const COL=['#ff3b5c','#ffd23f','#5ad1ff','#7dff8a','#ff8af0'];
const q=s=>st.querySelector(s);
function say(face,t,anim){ const top=q('.hd'); top.querySelector('img').src=IMG(HOST[face]||face); const b=q('.bub'); b.textContent=t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); top.className='hd'+(anim?' '+anim:''); }
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
const cellsHtml=keys=>keys.map(k=>`<div class="cell"><img src="${IMG(LS.SYM[k])}"></div>`).join('');
function render(){
  st.innerHTML=''; nLines=LN();
  const g=LS.grid(pos);
  const m=h(`<div class="machine ls">${infoRow()}
    ${cabinet('',`<div class="screen">
      <div class="hd"><img src="${IMG('t00')}"><div class="bub"></div></div>
      <div class="rw">${g.map((c,i)=>`<div class="reel" data-r="${i}"><div class="strip">${cellsHtml(c)}</div></div>`).join('')}
        <svg class="lines" viewBox="0 0 100 100" preserveAspectRatio="none">${PTS.map((p,i)=>`<polyline data-l="${i}" stroke="${COL[i]}" points="${p.map((y,c)=>`${[16.7,50,83.3][c]},${y}`).join(' ')}"/>`).join('')}</svg>
        ${PTS.map((p,i)=>`<span class="tag" data-t="${i}" style="top:calc(6px + (100% - 12px)*${(i>2?p[2]:p[0])/100});background:${COL[i]};${i>2?'left:auto;right:3px':''}">${i+1}</span>`).join('')}
      </div>
      <div class="pt">${Object.keys(LS.PAY).reverse().map(k=>`<div data-p="${k}"><img src="${IMG(LS.SYM[k])}"><b>x${LS.PAY[k]}</b></div>`).join('')}<div class="note">2本そろい x1.1・3本以上 x1.2・9マス全部 x10</div></div>
    </div>`)}
    <div class="msg" data-msg>ラインとBETをえらんで SPIN</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t30')}"><span>SPIN</span></button><button class="sideBtn lnBtn" data-ln><span><b data-lnv></b> ライン</span><small>タップで 1・3・5</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('lineslot',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el);
  bet.el.querySelector('small').textContent='1ラインのBET';
  bet.el.addEventListener('click',()=>setTimeout(showLines));
  m.querySelector('[data-go]').onclick=go;
  m.querySelector('[data-ln]').onclick=()=>{ if(busy) return; Snd.click(); nLines=nLines===1?3:nLines===3?5:1; TI.S.last.lsLines=nLines; TI.save(); showLines(); };
  showLines(); say('idle','ラインを増やすほど当たりやすい！ 9マス全部そろうと x10');
  howBtn(m);
}
function howBtn(m){ // あそびかたは吹き出しの右の「？」から（下のボタンはBET・SPIN・ラインで使う）
  const b=h(`<button class="lsHow" data-how aria-label="あそびかた">？</button>`); m.querySelector('.hd').appendChild(b);
  b.onclick=()=>howTo('たい焼きラインスロット',`3つのリールが回って、9マスに止まります。<b>ライン</b>（1本・3本・5本）をえらんでSPIN。BETは「1ラインのBET × ライン数」です。<br>かけたラインに同じたい焼きが3つ並ぶと、1ラインのBETの何倍かもらえます。<b>グラサン</b>は何にでもなります。<table class="payTbl">${Object.keys(LS.PAY).reverse().map(k=>`<tr><td>${LS.NAME[k]} 3つ</td><td>x${LS.PAY[k]}</td></tr>`).join('')}</table>2本同時は x1.1、3本以上は x1.2。9マス全部が同じなら、さらに x10。<br>ライン：1=中段 2=上段 3=下段 4・5=ななめ`); }
function showLines(){ const act=LS.LINE_SETS[nLines];
  st.querySelectorAll('.lines polyline').forEach((p,i)=>{ p.classList.toggle('act',act.includes(i)); p.classList.remove('hit'); });
  st.querySelectorAll('.tag').forEach((t,i)=>t.classList.toggle('act',act.includes(i)));
  q('[data-lnv]').textContent=nLines; q('[data-bet]').textContent=fmt(bet.get()*nLines); }
async function spinReel(i,p,dur){
  const r=st.querySelectorAll('.reel')[i], strip=r.querySelector('.strip'), ch=r.getBoundingClientRect().height/3;
  const n=Math.round(dur/60), fill=Array.from({length:n},()=>LS.STRIPS[i][ri(LS.L)]);
  const keys=[...LS.col(i,p),...fill,...LS.col(i,pos[i])];
  strip.innerHTML=cellsHtml(keys);
  strip.style.transition='none'; strip.style.transform=`translateY(${-(keys.length-3)*ch}px)`; void strip.offsetWidth;
  strip.classList.add('blur'); strip.style.transition=`transform ${dur}ms cubic-bezier(.15,.6,.25,1.04)`; strip.style.transform='translateY(0)';
  await sleep(dur-120); strip.classList.remove('blur'); await sleep(120); Snd.stop();
  strip.innerHTML=cellsHtml(LS.col(i,p)); strip.style.transition='none'; strip.style.transform='';
}
async function go(){
  if(busy) return; Snd.init();
  const per=bet.get(), total=per*nLines; if(!pay(total)){ setMsg('あんこが足りないよ（ラインを減らすか、BETを下げてね）'); return; }
  busy=true; curBet=per; const btn=q('[data-go]'); btn.disabled=true; bet.el.disabled=true; q('[data-ln]').disabled=true;
  q('[data-bet]').textContent=fmt(total); q('[data-win]').textContent='0'; showLines(); setMsg('');
  st.querySelectorAll('.cell.win').forEach(c=>c.classList.remove('win')); st.querySelectorAll('.pt div').forEach(d=>d.classList.remove('on'));
  say('idle',['それっ！','そろえ〜！','いけっ！'][ri(3)]);
  const np=LS.spin(), g=LS.grid(np);
  const rch=LS.reach([g[0],g[1]],nLines);
  const p0=spinReel(0,np[0],700), p1=spinReel(1,np[1],950);
  const p2=spinReel(2,np[2],1200+(rch.length?2200:0));
  await p0; await p1;
  if(rch.length){ q('.rw').classList.add('reach'); st.querySelectorAll('.reel')[2].classList.add('last');
    rch.forEach(i=>q(`polyline[data-l="${i}"]`).classList.add('hit'));
    say('reach',rch.length>1?`リーチ${rch.length}本！ 右で決まる！`:'リーチ！ 右、来い…！','ree'); banner('リーチ！','gold small'); Snd.reach(); Snd.drum(18,.1); }
  await p2; pos=np; q('.rw').classList.remove('reach'); st.querySelectorAll('.reel').forEach(r=>r.classList.remove('last')); showLines();
  const r=LS.evaluate(g,nLines), win=Math.floor(curBet*r.mult);
  r.hits.forEach(hh=>{ q(`polyline[data-l="${hh.i}"]`).classList.add('hit'); LS.LINES[hh.i].rows.forEach((row,c)=>st.querySelectorAll('.reel')[c].querySelectorAll('.cell')[row].classList.add('win'));
    q(`.pt [data-p="${hh.k}"]`)?.classList.add('on'); });
  if(r.allSame) st.querySelectorAll('.cell').forEach(c=>c.classList.add('win'));
  if(win>0){ gain(win); q('[data-win]').textContent=fmt(win); celebrate(win,total,q('.rw'));
    const nm=LS.NAME[r.hits[0].k];
    if(r.allSame){ q('.cab').classList.add('hot'); banner('9マスぜんぶ！','gold'); say('big','9マスぜんぶそろった！！ x10だ！','joy'); }
    else if(r.hits.length>=2){ banner(`${r.hits.length}本そろい！`,'gold small'); say('win',`${r.hits.length}本同時！ 上乗せ x${r.multi}`,'joy'); }
    else if(r.mult>=60){ q('.cab').classList.add('hot'); say('big',`${nm}そろい！ やったな！`,'joy'); }
    else say('win',`${nm}そろい！`,'joy');
    setMsg(`${fmt(win)} あんこ（BET ${fmt(total)}）`,true);
    if(setRec('lineslot','max',win)&&win>=total*5) setTimeout(()=>banner('新記録！','gold small'),1100);
  } else { Snd.lose(); say(rch.length?'cry':'lose',rch.length?'あ〜っ、おしい！':'そろわなかった…','sad'); }
  setTimeout(()=>q('.cab')?.classList.remove('hot'),2500);
  btn.disabled=false; bet.el.disabled=false; q('[data-ln]').disabled=false; busy=false;
}
TI.add({id:'lineslot',area:'slot',name:'たい焼きラインスロット',
  mount(s){ st=s; css(); busy=false; render(); },
  busy:()=>busy,
});
})();
