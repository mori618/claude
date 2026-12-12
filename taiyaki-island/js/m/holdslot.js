/* スロット：ホールドスロット（ポーカー式）
   5つのリールを回す → 残したいたい焼きをタップしてホールド → もう一度回す → そろい方で配当
   グラサンはなんにでもなる（WILD）。配当は自動プレイで戻りが約98% になるよう調整 */
(function(){
const SYM={basic:'t00',smile:'t02',walk:'t37',tea:'t36',matcha:'t29',pon:'t33',heart:'t07',love:'t08',tired:'t14',wild:'t30'};
const W={basic:14,smile:13,walk:12,tea:12,matcha:11,pon:11,heart:10,love:8,tired:10,wild:1};
const PAY=[['five_wild','グラサン5つ',500],['five_love','あまあま5つ',100],['five','5つそろい',25],['four','4つそろい',5],['full','フルハウス',3],['three','3つそろい',1],['two','2ペア',.5]];
const KS=Object.keys(W), TOT=KS.reduce((a,k)=>a+W[k],0);
const pick=()=>{ let r=Math.random()*TOT; for(const k of KS){ r-=W[k]; if(r<=0) return k; } return 'basic'; };
let st,bet,g=[],held=[false,false,false,false,false],phase=0,busy=false,curBet=0;
function css(){ if($('#hsCss')) return; document.head.appendChild(h(`<style id="hsCss">
.hs{--hc:min(calc(19cqw - 6px),30cqh);--rh:min(calc(var(--hc)*2),42cqh)}
.hs .screen{container-type:size;justify-content:space-evenly;padding:8px}
.hs .reels{display:flex;gap:5px;justify-content:center;padding:6px;border-radius:12px;background:#6d0a1e;box-shadow:inset 0 0 0 3px #8a4b0f,inset 0 4px 10px #0008}
.hs .reel{position:relative;width:var(--hc);height:var(--rh);border-radius:10px;overflow:hidden;
  background:linear-gradient(180deg,#f3dcb0 0%,var(--cream) 18%,#fffdf6 50%,var(--cream) 82%,#f3dcb0 100%)}
.hs .reel::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:10px;box-shadow:inset 0 12px 12px -8px rgba(60,20,0,.45),inset 0 -12px 12px -8px rgba(60,20,0,.45)}
.hs .strip{position:absolute;left:0;top:0;width:100%}
.hs .strip.blur{filter:blur(1.4px)}
.hs .cell{height:var(--rh);display:flex;align-items:center;justify-content:center}
.hs .cell img{width:96%;height:70%;object-fit:contain}
.hs .reel.held{box-shadow:0 0 0 3px var(--red),0 0 12px rgba(200,16,46,.8)}
.hs .reel .hb{position:absolute;left:50%;bottom:4px;transform:translateX(-50%);z-index:2;font-family:"Dela Gothic One";font-size:11px;color:#fff;background:var(--red);border-radius:6px;padding:0 6px;letter-spacing:1px;display:none}
.hs .reel.held .hb{display:block}
.hs .reel.pickable{cursor:pointer}
.hs .reel.pickable:not(.held) .cell img{animation:bob .9s ease-in-out infinite}
.hs .reel.win .cell img{filter:drop-shadow(0 0 8px #ffd23f) drop-shadow(0 0 4px #fff);animation:winC .5s ease-in-out infinite alternate}
@keyframes winC{to{transform:scale(1.12) rotate(-4deg)}}
.hs .reel.dim{opacity:.35}
.hs .pt{display:grid;grid-template-columns:1fr 1fr;gap:3px 10px;padding:8px 10px;border-radius:10px;background:linear-gradient(180deg,#2a0f22,#14061a);box-shadow:0 0 0 2px #8a4b0f,inset 0 2px 6px #0008;font-size:clamp(12px,3.4cqmin,16px);font-weight:800;gap:5px 12px;padding:10px 12px}
.hs .mq{display:flex;align-items:center;justify-content:center;gap:8px;padding:6px 14px;border-radius:12px;background:linear-gradient(180deg,#c8102e,#6d0a1e);box-shadow:0 0 0 3px #ffd23f,0 0 0 5px #8a4b0f,0 4px 10px #0006;font-family:"Dela Gothic One";color:#fff3c4;font-size:clamp(16px,5cqmin,24px);letter-spacing:2px;text-shadow:0 2px 0 #3a0610}
.hs .mq img{height:1.5em;filter:drop-shadow(0 2px 0 #3a0610)}.hs .mq img:last-child{transform:scaleX(-1)}
.hs .mq i{width:8px;height:8px;border-radius:50%;background:#ffd23f;box-shadow:0 0 6px #ffd23f;animation:lampB 1s steps(2) infinite}.hs .mq i:nth-of-type(2){animation-delay:.5s}
@keyframes lampB{50%{opacity:.25}}
.hs .pt div{display:flex;justify-content:space-between;color:#ffd9c2;padding:0 2px;border-radius:5px}
.hs .pt b{font-family:"Dela Gothic One";color:var(--gold);font-weight:400}
.hs .pt div.on{background:#ffd23f;color:#6d0a1e}.hs .pt div.on b{color:#6d0a1e}
</style>`)); }
function cellH(){ return st.querySelector('.reel').getBoundingClientRect().height; }
function render(){
  st.innerHTML='';
  if(!g.length) g=KS.slice(0,5);
  const m=h(`<div class="machine hs">${infoRow()}
    ${cabinet('',`<div class="screen"><div class="mq"><i></i><img src="${IMG('t15')}">ホールド<img src="${IMG('t15')}"><i></i></div><div class="reels">${g.map((k,i)=>`<div class="reel" data-i="${i}"><div class="strip"><div class="cell"><img src="${IMG(SYM[k])}"></div></div><span class="hb">HOLD</span></div>`).join('')}</div>
      <div class="pt">${PAY.map(([id,n,x])=>`<div data-p="${id}"><span>${n}</span><b>x${x}</b></div>`).join('')}</div></div>`)}
    <div class="msg" data-msg>BETをえらんで SPIN</div>
    <div class="controls"><span style="flex:1;display:flex" data-betslot></span><button class="bigBtn" data-go><img src="${IMG('t00')}"><span>SPIN</span></button><button class="sideBtn" data-how>あそびかた<small>配当とWILD</small></button></div>
  </div>`);
  st.appendChild(m);
  bet=betCtl('holdslot',[10,20,50,100,200,500,1000],20); m.querySelector('[data-betslot]').appendChild(bet.el);
  m.querySelector('[data-go]').onclick=go;
  m.querySelector('[data-how]').onclick=()=>howTo('ホールドスロット',`1. SPINで5つのリールが回ります<br>2. 残したいたい焼きをタップすると <b>HOLD</b>（おすすめは自動でついています）<br>3. もう一回押すと、HOLDしていないリールだけもう一度回ります<br>4. そろい方で配当。<b>グラサン</b>はどのたい焼きにもなります<br><br><table class="payTbl">${PAY.map(([,n,x])=>`<tr><td>${n}</td><td>BET x${x}</td></tr>`).join('')}</table>`);
  m.querySelectorAll('.reel').forEach(r=>r.onclick=()=>toggle(+r.dataset.i));
  q('[data-bet]').textContent=fmt(bet.get());
}
const q=s=>st.querySelector(s);
function setMsg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function toggle(i){ if(phase!==1||busy) return; held[i]=!held[i]; Snd.click(); paintHeld(); }
function paintHeld(){ st.querySelectorAll('.reel').forEach((r,i)=>{ r.classList.toggle('held',held[i]); r.classList.toggle('pickable',phase===1); }); }
async function spinReel(i,k,dur){
  const r=st.querySelectorAll('.reel')[i], strip=r.querySelector('.strip'), ch=cellH();
  const n=10+i*3, keys=[k,...Array.from({length:n},pick),g[i]];
  strip.innerHTML=keys.map(x=>`<div class="cell"><img src="${IMG(SYM[x])}"></div>`).join('');
  strip.style.transition='none'; strip.style.transform=`translateY(${-(keys.length-1)*ch}px)`; void strip.offsetWidth;
  strip.classList.add('blur'); strip.style.transition=`transform ${dur}ms cubic-bezier(.15,.6,.25,1.04)`; strip.style.transform='translateY(0)';
  await sleep(dur-120); strip.classList.remove('blur'); await sleep(120); Snd.stop();
  strip.innerHTML=`<div class="cell"><img src="${IMG(SYM[k])}"></div>`; strip.style.transition='none'; strip.style.transform='';
}
function evalHand(a){
  const c={}; let w=0; a.forEach(s=>{ if(s==='wild') w++; else c[s]=(c[s]||0)+1; });
  const v=Object.entries(c).sort((x,y)=>y[1]-x[1]||W[x[0]]-W[y[0]]);
  const top=(v[0]?.[1]||0)+w, sec=v[1]?.[1]||0, k=v[0]?.[0]||'wild';
  const win=new Set(['wild',k]); let id='none';
  if(top>=5) id=w===5?'five_wild':k==='love'?'five_love':'five';
  else if(top===4) id='four';
  else if(top===3&&sec===2){ id='full'; win.add(v[1][0]); }
  else if(top===3) id='three';
  else if(top===2&&sec===2){ id='two'; win.add(v[1][0]); }
  return {id,cells:a.map(s=>id!=='none'&&win.has(s))};
}
function suggest(){ const c={}; g.forEach(s=>{ if(s!=='wild') c[s]=(c[s]||0)+1; }); const v=Object.entries(c).sort((x,y)=>y[1]-x[1]||W[x[0]]-W[y[0]]);
  const keep=new Set(['wild']); if(v[0]?.[1]>=2) keep.add(v[0][0]); if(v[1]?.[1]>=2) keep.add(v[1][0]); held=g.map(s=>keep.has(s)); }
async function go(){
  if(busy) return; Snd.init();
  const btn=q('[data-go]');
  st.querySelectorAll('.reel').forEach(r=>r.classList.remove('win','dim')); st.querySelectorAll('.pt div').forEach(d=>d.classList.remove('on'));
  if(phase===0){
    const b=bet.get(); if(!pay(b)){ setMsg('あんこが足りないよ'); return; }
    curBet=b; q('[data-bet]').textContent=fmt(b); q('[data-win]').textContent='0';
    busy=true; btn.disabled=true; bet.el.disabled=true; held=[false,false,false,false,false]; paintHeld(); setMsg('');
    const nx=g.map(()=>pick());
    await Promise.all(nx.map((k,i)=>spinReel(i,k,700+i*180))); g=nx;
    const pre=evalHand(g); suggest(); phase=1; paintHeld();
    setMsg(pre.id!=='none'?`いまは ${PAY.find(p=>p[0]===pre.id)[1]}。残すたい焼きをタップ`:'残すたい焼きをタップして、もう一回',true);
    st.querySelectorAll('.pt div').forEach(d=>d.classList.toggle('on',d.dataset.p===pre.id));
    btn.classList.add('gold'); btn.querySelector('span').textContent='もう一回'; btn.disabled=false; busy=false;
  } else {
    busy=true; btn.disabled=true; phase=2; paintHeld();
    const nx=g.map((k,i)=>held[i]?k:pick()); let d=600;
    await Promise.all(nx.map((k,i)=>held[i]?null:spinReel(i,k,(d+=200)))); g=nx;
    const r=evalHand(g), p=PAY.find(x=>x[0]===r.id), win=p?Math.floor(curBet*p[2]):0;
    st.querySelectorAll('.reel').forEach((el,i)=>{ el.classList.remove('held','pickable'); if(r.cells[i]) el.classList.add('win'); else if(r.id!=='none') el.classList.add('dim'); });
    st.querySelectorAll('.pt div').forEach(dv=>dv.classList.toggle('on',dv.dataset.p===r.id));
    if(win>0){ gain(win); q('[data-win]').textContent=fmt(win); celebrate(win,curBet,q('.reels')); if(p[2]>=25) q('.cab').classList.add('hot'); setMsg(`${p[1]}！ ${fmt(win)} あんこ`,true); }
    else { Snd.lose(); setMsg('そろわなかった…'); }
    setTimeout(()=>q('.cab')?.classList.remove('hot'),2500);
    phase=0; btn.classList.remove('gold'); btn.querySelector('span').textContent='SPIN'; btn.disabled=false; bet.el.disabled=false; busy=false;
  }
}
TI.add({id:'holdslot',area:'slot',name:'ホールドスロット',
  mount(s){ st=s; css(); phase=0; busy=false; render(); },
  busy:()=>busy||phase===1,
});
})();
