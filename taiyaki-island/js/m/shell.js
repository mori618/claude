/* ゲームコーナー：たい焼き当て
   紙袋のどれかにたい焼きが入っている。袋がまざったあと、どれに入っているかを当てる。
   当たりで BET x2.8。続けて当てると、まざるのが速くなって配当も少しずつ上がる（最大 x3.6） */
(function(){
let st,bet,busy=false,streak=0,pos=[0,1,2],hit=0,phase=0,curBet=0;
const SLOT=[16.67,50,83.33];
function css(){ if($('#shCss')) return; document.head.appendChild(h(`<style id="shCss">
.sh .paper{position:relative}
.sh .cup{position:absolute;bottom:24%;width:min(29%,44cqh);aspect-ratio:.8;transform:translateX(-50%);transition:left .3s ease-in-out;z-index:2}
.sh .cup .ty{position:absolute;left:8%;bottom:2%;width:84%;opacity:0;transition:opacity .2s}
.sh .cup.show .ty{opacity:1}
.sh .bag{position:absolute;inset:0;border-radius:10px 10px 14px 14px;transition:transform .35s cubic-bezier(.3,1.4,.5,1);
  background:linear-gradient(90deg,#b98a4e 0%,#d9ac6c 30%,#e8c288 55%,#c99a5a 80%,#a87a3e 100%);box-shadow:0 6px 0 #6a4a1e,0 10px 16px rgba(60,30,0,.35),inset 0 -8px 0 rgba(0,0,0,.08)}
.sh .bag::before{content:"";position:absolute;left:0;right:0;top:0;height:16%;border-radius:10px 10px 0 0;background:repeating-linear-gradient(90deg,#c99a5a 0 8px,#b5854a 8px 10px);box-shadow:0 3px 0 rgba(0,0,0,.12)}
.sh .bag img{position:absolute;left:22%;top:34%;width:56%;filter:sepia(1) saturate(2.5) hue-rotate(-20deg) brightness(.55) contrast(1.4);opacity:.55;mix-blend-mode:multiply}
.sh .bag span{position:absolute;left:0;right:0;bottom:9%;text-align:center;font-family:"Dela Gothic One";font-size:clamp(11px,3.4cqw,15px);color:#6a3a0a;opacity:.7;letter-spacing:2px}
.sh .cup.lift .bag{transform:translateY(-62%) rotate(-6deg)}
.sh .cup.hop{animation:hop .3s ease-in-out}
@keyframes hop{50%{bottom:calc(24% + 26px)}}
.sh .cup.pickable{cursor:pointer}.sh .cup.pickable .bag{animation:wob 1s ease-in-out infinite}
.sh .cup.pickable:nth-child(2) .bag{animation-delay:.2s}.sh .cup.pickable:nth-child(3) .bag{animation-delay:.4s}
@keyframes wob{50%{transform:translateY(-6px)}}
.sh .cup.right .bag{box-shadow:0 6px 0 #6a4a1e,0 0 24px #ffd23f}
.sh .cup.wrong{filter:grayscale(.6) brightness(.8)}
.sh .shelf{position:absolute;left:0;right:0;bottom:0;height:25%;background:linear-gradient(180deg,#e8a84e 0,#c98a3e 10%,#b5743a 11%,#9a5e2a 100%);box-shadow:0 -4px 0 #6a3a0a inset}
.sh .shelf::before{content:"";position:absolute;left:0;right:0;top:0;height:12px;background:linear-gradient(180deg,#f4c47a,#d99a4a);box-shadow:0 4px 6px #0003}
.sh .shelf::after{content:"";position:absolute;inset:18px 0 0;background:repeating-linear-gradient(90deg,transparent 0 46px,#0000001a 46px 48px)}
.sh .sign{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);z-index:3;padding:3px 14px;border-radius:8px;background:#fff6e2;box-shadow:0 0 0 3px #6a3a0a,0 3px 0 4px #3a1e08;font-family:"Dela Gothic One";font-size:13px;color:#c8102e;white-space:nowrap;letter-spacing:2px}
.sh .lan{position:absolute;top:30px;width:min(12%,9cqh);aspect-ratio:.75;border-radius:45%;background:radial-gradient(circle at 40% 35%,#ff9a6a,#e0263f 55%,#8a0a1e);box-shadow:0 0 16px #ff6a3a88;animation:sway 2.4s ease-in-out infinite;transform-origin:50% -10px}
.sh .lan::before,.sh .lan::after{content:"";position:absolute;left:18%;right:18%;height:10%;background:#2a0f08;border-radius:3px}
.sh .lan::before{top:-4%}.sh .lan::after{bottom:-4%}
.sh .host{position:absolute;left:50%;top:30px;transform:translateX(-50%);display:flex;align-items:center;gap:6px;z-index:1}
.sh .host img{width:min(24cqh,26cqw);filter:drop-shadow(0 4px 4px #0004);animation:bob 1.2s ease-in-out infinite}
.sh .host .bub{position:relative;background:#fff;border:3px solid #5a1e00;border-radius:16px;padding:6px 12px;font-family:"Dela Gothic One";font-size:clamp(13px,4.4cqw,18px);color:#5a1e00;white-space:nowrap}
.sh .host .bub::before{content:"";position:absolute;left:-12px;top:50%;margin-top:-8px;border:8px solid transparent;border-right-color:#5a1e00}
.sh .lan{top:34px}
.sh .lan.l{left:5%}.sh .lan.r{right:5%;animation-delay:-1.2s}
@keyframes sway{50%{transform:rotate(6deg)}}

</style>`)); }
const q=s=>st.querySelector(s);
const mult=()=>Math.min(3.6,2.8+streak*.2);
const speed=()=>Math.max(150,330-streak*35);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function say(f,t){ const i=q('[data-face]'), b=q('[data-bub]'); if(i) i.src=IMG(f); if(b) b.textContent=t; }
function place(){ st.querySelectorAll('.cup').forEach((c,i)=>c.style.left=SLOT[pos[i]]+'%'); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine sh">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper"><div class="nHud c" data-info></div><div class="host"><img data-face src="${IMG('t03')}"><div class="bub" data-bub>どーれだ？</div></div><div class="lan l"></div><div class="lan r"></div><div class="shelf"></div><div class="sign">たい焼き当て</div>
      ${[0,1,2].map(i=>`<div class="cup" data-i="${i}"><img class="ty" src="${IMG('t08')}"><div class="bag"><img src="${IMG('t00')}"><span>たいやき</span></div></div>`).join('')}
    </div></div>`)}
    <div class="msg" data-msg>BETして START</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t08')}"><span>START</span></button><button class="sideBtn" data-how>あそびかた<small>当てると x${mult().toFixed(1)}</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('shell',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onclick=go;
  m.querySelector('[data-how]').onclick=()=>howTo('たい焼き当て',`たい焼きが入った紙袋がまざります。よく見て、どの袋に入っているか当ててください。<br>当たり：BET x2.8<br>続けて当てると、まざるのが速くなって配当が0.2ずつ上がります（最大 x3.6）。外れると元にもどります。`);
  st.querySelectorAll('.cup').forEach(c=>c.onclick=()=>pick(+c.dataset.i));
  pos=[0,1,2]; place(); upd();
}
function upd(){ q('[data-bet]').textContent=fmt(curBet||bet.get()); q('[data-info]').innerHTML=streak?`<b>${streak}</b> 連続あたり中　いまの配当 <b>x${mult().toFixed(1)}</b>`:`当たりで <b>x${mult().toFixed(1)}</b>`; }
async function go(){
  if(busy) return; Snd.init(); const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; curBet=b; q('[data-go]').disabled=true; bet.el.disabled=true; q('[data-win]').textContent='0'; upd();
  const cups=[...st.querySelectorAll('.cup')]; cups.forEach(c=>c.classList.remove('right','wrong','show','lift','pickable'));
  hit=ri(3); cups[hit].classList.add('show','lift'); setMsg('この袋に入ってるよ。よく見ててね'); say('t04','よーく見てな！'); Snd.coin();
  await sleep(1100); cups[hit].classList.remove('lift'); await sleep(450); cups[hit].classList.remove('show');
  const n=6+streak*2, sp=speed();
  cups.forEach(c=>c.style.transition=`left ${sp}ms ease-in-out`);
  for(let k=0;k<n;k++){
    const a=ri(3); let b2=ri(2); if(b2>=a) b2++;
    [pos[a],pos[b2]]=[pos[b2],pos[a]]; cups[a].classList.add('hop'); place(); Snd.tick();
    await sleep(sp+40); cups[a].classList.remove('hop');
  }
  phase=1; say('t03','さあ、どーれだ？'); cups.forEach(c=>c.classList.add('pickable')); setMsg('どれに入ってる？ タップしてね',true);
}
async function pick(i){
  if(phase!==1) return; phase=0; Snd.click();
  const cups=[...st.querySelectorAll('.cup')]; cups.forEach(c=>c.classList.remove('pickable'));
  cups[i].classList.add('show','lift'); await sleep(450);
  if(i===hit){
    const w=Math.floor(curBet*mult()); gain(w); q('[data-win]').textContent=fmt(w); cups[i].classList.add('right');
    celebrate(w,curBet,cups[i]); say('t15','やるなあ！'); streak++; setMsg(`あたり！ ${fmt(w)} あんこ`,true); if(streak>=2) banner(`${streak}連続！`,'gold small');
  } else {
    cups[i].classList.add('wrong'); say('t10','ざんねん！'); Snd.lose(); await sleep(300); cups[hit].classList.add('show','lift','right');
    setMsg(streak?`ざんねん… ${streak}連続でおしまい`:'ざんねん…こっちでした'); streak=0;
  }
  q('[data-how] small').textContent=`当てると x${mult().toFixed(1)}`;
  busy=false; curBet=0; q('[data-go]').disabled=false; bet.el.disabled=false; upd();
}
TI.add({id:'shell',area:'mini',name:'たい焼き当て',
  mount(s){ st=s; css(); busy=false; phase=0; curBet=0; render(); },
  busy:()=>busy,
});
})();
