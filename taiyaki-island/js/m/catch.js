/* ゲームコーナー：たい焼きひろい
   落ちてくるたい焼きを、おぼんを左右に動かして受け止める（20秒）。
   ふつう +1、あまあま +3、こげ -3。20点で BET と同じ、最大 BET x3 */
(function(){
let st,bet,busy=false,raf=0,curBet=0;
const KIND=[{img:'t00',p:1,w:46},{img:'t02',p:1,w:20},{img:'t29',p:1,w:12},{img:'t08',p:3,w:9},{img:'t23',p:-3,w:13}];
const PER=20, CAP=3, TIME=20;
const imgs={}; KIND.forEach(k=>{ const i=new Image(); i.src=IMG(k.img); imgs[k.img]=i; });
function css(){ if($('#ctCss')) return; document.head.appendChild(h(`<style id="ctCss">
.ct .paper{position:relative;padding:0;overflow:hidden;touch-action:none}
.ct .sky{position:absolute;left:0;right:0;top:27px;bottom:0;background:linear-gradient(180deg,#ffb36b 0%,#ffd99a 30%,#fff1d0 70%,#f3dcb0 100%)}
.ct .sky::before{content:"";position:absolute;left:-5%;right:-5%;top:6px;height:30px;border-top:2px solid #5a1e00;border-radius:50%/0 0 100% 100%}
.ct .sky i{position:absolute;top:12px;width:20px;height:26px;border-radius:45%;background:radial-gradient(circle at 40% 35%,#ff9a6a,#e0263f 55%,#8a0a1e);box-shadow:0 0 12px #ff6a3a99;animation:sway 2.4s ease-in-out infinite;transform-origin:50% -6px}
.ct .sky i:nth-child(odd){animation-delay:-1.2s;background:radial-gradient(circle at 40% 35%,#fff2a8,#ffc23a 55%,#c97a10)}
.ct .sky::after{content:"";position:absolute;left:0;right:0;bottom:0;height:18%;background:linear-gradient(180deg,#c98a3e,#8a5a22);box-shadow:inset 0 6px 0 #e8a84e}
@keyframes sway{50%{transform:rotate(6deg)}}
.ct canvas{position:absolute;left:0;top:27px;width:100%;height:calc(100% - 27px)}
.ct .tbar{position:absolute;left:0;bottom:0;height:5px;background:linear-gradient(90deg,#ffc23a,#e03030);transition:width .2s linear}
.ct .cover{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:rgba(255,248,234,.82);font-family:"Dela Gothic One";color:#8a4b0f;text-align:center;font-size:14px}
.ct .cover{left:7%;right:7%;top:50%;bottom:auto;transform:translateY(-50%);padding:16px 10px;border-radius:20px;background:rgba(255,248,234,.95);box-shadow:0 0 0 3px #8a4b0f,0 6px 0 3px #5a2a08,0 12px 24px #0006;}.ct .cover img{width:min(72px,18cqh)}
.ct .cover .row{display:flex;gap:14px;font-size:13px}
.ct .cover .row span{display:flex;flex-direction:column;align-items:center}
.ct .cover .row img{width:min(54px,14cqh)}
</style>`)); }
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine ct">${infoRow()}
    ${cabinet('t-mini',`<div class="screen"><div class="paper"><div class="sky">${[8,27,46,65,84].map(x=>`<i style="left:${x}%"></i>`).join('')}</div><canvas></canvas>
      <div class="nHud"><span>点数<b data-sc>0</b></span><span>のこり<b data-tm>${TIME}</b></span></div><div class="tbar" style="width:100%"></div>
      <div class="cover" data-cover>おぼんを左右に動かして、落ちてくるたい焼きを受け止めよう
        <div class="row"><span><img src="${IMG('t00')}">+1</span><span><img src="${IMG('t08')}">+3</span><span><img src="${IMG('t23')}">-3</span></div>
        <span style="font-size:12px">${PER}点で BET と同じだけもらえる（最大 x${CAP}）</span></div>
    </div></div>`)}
    <div class="msg" data-msg>BETして START</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t00')}"><span>START</span></button><button class="sideBtn" data-how>あそびかた<small>${TIME}秒</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('catch',[10,20,50,100],10); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onclick=go;
  m.querySelector('[data-how]').onclick=()=>howTo('たい焼きひろい',`画面をなぞるか、左右にタップしておぼんを動かします。<br>ふつうのたい焼き +1点、あまあま（ハート）+3点、こげ -3点。<br>${TIME}秒で終わり。${PER}点で BET と同じあんこ、${PER*2}点で2倍…と増えて、最大 ${CAP}倍。`);
  q('[data-bet]').textContent=fmt(bet.get());
}
async function go(){
  if(busy) return; Snd.init(); const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; }
  busy=true; curBet=b; q('[data-go]').disabled=true; bet.el.disabled=true; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0';
  q('[data-cover]').style.display='none'; setMsg('');
  const paper=q('.paper'), cv=q('canvas'), dpr=Math.min(2,devicePixelRatio||1);
  const W=cv.clientWidth, H=cv.clientHeight; cv.width=W*dpr; cv.height=H*dpr; const c=cv.getContext('2d'); c.scale(dpr,dpr);
  const trayW=Math.max(70,W*.26), trayY=H-H*.1; let tx=W/2, target=W/2, score=0, items=[], fx=[], spawn=0, t0=performance.now(), last=t0;
  const mv=e=>{ const r=cv.getBoundingClientRect(); const x=(e.touches?e.touches[0].clientX:e.clientX)-r.left; target=Math.max(trayW/2,Math.min(W-trayW/2,x)); };
  paper.onpointerdown=mv; paper.onpointermove=e=>{ if(e.buttons||e.pointerType==='touch') mv(e); }; paper.ontouchmove=e=>{ mv(e); e.preventDefault(); };
  draw0();
  await countdown();
  t0=performance.now(); last=t0;
  const pick=()=>{ let r=Math.random()*100; for(const k of KIND){ if((r-=k.w)<0) return k; } return KIND[0]; };
  function draw0(){ c.clearRect(0,0,W,H); drawTray(); }
  function drawTray(){
    c.save(); c.translate(tx,trayY);
    c.fillStyle='#7a4a1e'; c.beginPath(); c.ellipse(0,8,trayW/2,10,0,0,Math.PI*2); c.fill();
    const g=c.createLinearGradient(0,-8,0,10); g.addColorStop(0,'#e8a84e'); g.addColorStop(1,'#b5743a');
    c.fillStyle=g; c.beginPath(); c.ellipse(0,2,trayW/2,11,0,0,Math.PI*2); c.fill();
    c.fillStyle='#ffd99a'; c.beginPath(); c.ellipse(0,0,trayW/2-8,6,0,0,Math.PI*2); c.fill(); c.restore();
  }
  await new Promise(done=>{
    const frame=now=>{
      const dt=Math.min(.05,(now-last)/1000); last=now; const el=(now-t0)/1000, left=Math.max(0,TIME-el);
      tx+=(target-tx)*Math.min(1,dt*14);
      spawn-=dt; if(spawn<=0&&left>.6){ const k=pick(); const s=Math.min(W*.16,H*.13); items.push({k,x:rand(s/2,W-s/2),y:-s,vy:(rand(110,160)+el*9)*H/300,r:rand(-.3,.3),vr:rand(-2,2),s}); spawn=Math.max(.28,.75-el*.022); }
      c.clearRect(0,0,W,H);
      for(const it of items){
        it.y+=it.vy*dt; it.r+=it.vr*dt;
        if(!it.done&&it.y+it.s*.3>trayY-8&&it.y<trayY+6&&Math.abs(it.x-tx)<trayW/2+it.s*.2){
          it.done=true; score+=it.k.p; fx.push({x:it.x,y:trayY-20,t:0,txt:(it.k.p>0?'+':'')+it.k.p,col:it.k.p>0?'#c8102e':'#555'});
          if(it.k.p<0){ Snd.lose(); shake(); } else if(it.k.p>1){ Snd.win(); const r=cv.getBoundingClientRect(); burst(r.left+it.x,r.top+trayY,8); } else Snd.coin();
          q('[data-sc]').textContent=score;
        }
        if(!it.done){ c.save(); c.translate(it.x,it.y); c.rotate(it.r); c.drawImage(imgs[it.k.img],-it.s/2,-it.s/2,it.s,it.s); c.restore(); }
      }
      items=items.filter(it=>!it.done&&it.y<H+it.s);
      drawTray();
      for(const f of fx){ f.t+=dt; c.globalAlpha=Math.max(0,1-f.t); c.fillStyle=f.col; c.font='bold 20px "Dela Gothic One"'; c.textAlign='center'; c.fillText(f.txt,f.x,f.y-f.t*40); }
      c.globalAlpha=1; fx=fx.filter(f=>f.t<1);
      q('[data-tm]').textContent=Math.ceil(left); q('.tbar').style.width=(left/TIME*100)+'%';
      if(left<=0){ done(); return; }
      raf=requestAnimationFrame(frame);
    };
    raf=requestAnimationFrame(frame);
  });
  paper.onpointerdown=paper.onpointermove=paper.ontouchmove=null;
  const w=Math.min(curBet*CAP,scorePay(curBet,score,PER)); gain(w); q('[data-win]').textContent=fmt(w);
  banner(`${score}点`,'gold');
  await sleep(700);
  if(w>curBet) celebrate(w,curBet,cv); else if(w>0) Snd.coin(); else Snd.lose();
  setMsg(w>0?`${score}点！ ${fmt(w)} あんこ`:`${score}点…ざんねん`,w>0);
  const cov=q('[data-cover]'); cov.innerHTML=`<img src="${IMG(w>curBet?'t08':w>0?'t02':'t14')}">${score}点<br><span style="font-size:12px">もう一回あそぶなら START</span>`; cov.style.display='';
  busy=false; curBet=0; q('[data-go]').disabled=false; bet.el.disabled=false;
}
TI.add({id:'catch',area:'mini',name:'たい焼きひろい',
  mount(s){ st=s; css(); busy=false; render(); },
  unmount(){ cancelAnimationFrame(raf); },
  busy:()=>busy,
});
})();
