/* L04 蒸気機関工房・L05 花火百景・L06 銀河終着駅（統合仕様書2.3 第06章）
   L03と同じ抽選（0〜9,999を表の件数で割当、表示ラインは1本だけ、ふつうで次の1回無料、還元96%）。
   台ごとに演出だけが違う。操作は演出を進めるだけで、当否と払出は回す前に決まっている。
   L04：左右のたい焼きが中央で向き合って連結。中央のリールが最後に止まる。
   L05：当たるたびに空にたい焼きが咲く。40倍は5連発、100倍は10連発。
   L06：当たるたびに車窓に仲間が乗る。100倍は10駅×10倍を順に見せて、まとめて1回で精算。 */
(function(){
const NAME={rep:'ふつう',x2:'にっこり',x4:'おさんぽ',x8:'ひとやすみ',x40:'あまあま',x100:'頭・胴・しっぽ'};
const POOL=['t00','t02','t37','t36','t08','t25','t26','t27'];
const PAYS=[['t00','ふつう','次無料'],['t02','にっこり','2倍'],['t37','おさんぽ','4倍'],['t36','ひとやすみ','8倍'],['t08','あまあま','40倍'],['t26','頭胴尾','100倍']];
const FRIENDS=['t00','t02','t07','t12','t15','t29','t32','t37','t05','t23','t36','t08'];

v2css('lsCss',`
.ls .lbox{position:relative;flex:1;min-height:0;border-radius:10px;overflow:hidden;display:flex;flex-direction:column;container-type:size}
.ls .top{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;padding:6px 10px 0;font-family:"Dela Gothic One";font-size:clamp(11px,3.4cqw,14px)}
.ls .top .fr{color:#1a1206;background:#7fe0a6;border-radius:8px;padding:0 8px;visibility:hidden}
.ls .top .fr.on{visibility:visible;animation:blink .4s steps(2) 4}
.ls .grid{position:relative;z-index:2;flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(4px,2cqw,10px);padding:clamp(6px,3cqw,14px);align-content:center}
.ls .reel{position:relative;overflow:hidden;aspect-ratio:1/3;max-height:100%}
.ls .strip{position:absolute;left:0;right:0;top:0;display:flex;flex-direction:column}
.ls .cell{flex:none;aspect-ratio:1;display:flex;align-items:center;justify-content:center;position:relative}
.ls .cell::before{content:"";position:absolute;inset:8%}
.ls .cell img{position:relative;width:70%;filter:drop-shadow(0 3px 2px #0008);transition:transform .45s cubic-bezier(.3,1.4,.5,1)}
.ls .cell.hit img{animation:bob .5s ease-in-out infinite}
.ls svg.ln{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
.ls svg.ln polyline{fill:none;stroke:#ffd23f;stroke-width:5;stroke-linecap:round;filter:drop-shadow(0 0 6px #ff9e1b);stroke-dasharray:400;stroke-dashoffset:400;animation:l03l .5s forwards}
.ls .pays{position:relative;z-index:2;display:grid;grid-template-columns:repeat(3,1fr);gap:2px 6px;padding:0 10px 6px;font-weight:800;font-size:clamp(9px,2.8cqw,11px)}
.ls .pays span{display:flex;align-items:center;gap:2px;white-space:nowrap}.ls .pays img{width:16px}.ls .pays b{color:var(--gold);font-family:"Dela Gothic One";font-weight:400}
.ls .ov{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px}
.ls .ov h3{margin:0;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(18px,6cqw,26px);color:var(--gold);text-shadow:0 3px 0 #6d0a1e;text-align:center}
.ls .ov small{font-weight:800;color:#fff;text-shadow:0 1px 2px #000}
.ls .ov .tapBtn{border:none;border-radius:14px;padding:8px 22px;font-family:"Dela Gothic One";font-size:16px;color:#5a1e00;background:linear-gradient(180deg,#ffe58a,#ffb21f);box-shadow:0 4px 0 #8a4a00}
.ls .modeBtn.on{background:linear-gradient(180deg,#4a7aff,#1f3f86);box-shadow:0 4px 0 #0b1f5a}

/* ---- L04 蒸気機関工房 ---- */
@keyframes l03l{to{stroke-dashoffset:0}}
.l03 .screen{background:linear-gradient(180deg,#d8b04a,#8a5a12)}
.l03 .lbox{background:radial-gradient(ellipse at 50% -10%,#5ac8ff55,transparent 60%),linear-gradient(180deg,#0b3a6a,#06204a 55%,#03112a)}
.l03 .bub{position:absolute;bottom:-10px;width:8px;height:8px;border-radius:50%;border:1px solid #9ad0ff99;animation:l03b 6s linear infinite}
@keyframes l03b{to{transform:translateY(-110cqh)}}
.l03 .top{color:#9ad0ff}
.l03 .reel{border-radius:16px;background:#03112a;box-shadow:inset 0 0 0 3px #b98a2a,inset 0 0 0 6px #5a3a08,0 0 12px #000a}
.l03 .cell::before{border-radius:50%;background:radial-gradient(circle at 40% 35%,#2a7ac8,#0b3a6a 70%);box-shadow:inset 0 0 0 3px #d8b04a,inset 0 0 0 5px #6a4a10}
.l03 .cell.hit::before{background:radial-gradient(circle at 40% 35%,#fff6c8,#ffd23f 70%);box-shadow:inset 0 0 0 3px #fff,0 0 18px #ffd23f}
.l03 .pays{color:#cfe2ff}
.l03 .ov{background:#03112add}
.l03 .chest .row{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.l03 .chest button{width:clamp(52px,16cqw,70px);aspect-ratio:1;border:none;border-radius:12px;background:linear-gradient(180deg,#c98a3e,#6a3a10);box-shadow:inset 0 0 0 3px #ffd23f,0 4px 0 #3a1a00;font-family:"Dela Gothic One";color:#ffd23f;font-size:12px}
.l03 .chest button.op{background:radial-gradient(circle,#fff6c8,#ffd23f);color:#6d0a1e;animation:pop .3s}
.l03 .chest small{font-weight:800;color:#cfe2ff}
.l04 .screen{background:linear-gradient(180deg,#c98a3e,#5a3010)}
.l04 .lbox{background:repeating-linear-gradient(90deg,transparent 0 46px,#0003 46px 48px),radial-gradient(ellipse at 50% 0,#ffb2603a,transparent 60%),linear-gradient(180deg,#3a2a1e,#221710 60%,#140d08)}
.l04 .top{color:#ffcf8a}
.l04 .pays{color:#f3d6b0}
.l04 .pipe{position:absolute;left:0;right:0;height:10px;background:linear-gradient(180deg,#e0a860,#8a5a20 60%,#5a3410);z-index:1;box-shadow:0 2px 3px #0008}
.l04 .pipe.a{top:24%}.l04 .pipe.b{bottom:22%}
.l04 .gear{position:absolute;z-index:1;width:70px;aspect-ratio:1;border-radius:50%;opacity:.28;
  background:radial-gradient(circle,#140d08 0 18%,transparent 19%),repeating-conic-gradient(#c98a3e 0 12deg,transparent 12deg 30deg);animation:l04g 14s linear infinite}
@keyframes l04g{to{transform:rotate(360deg)}}
.l04 .gear.r{right:-18px;top:6%;animation-direction:reverse}.l04 .gear.l{left:-22px;bottom:8%;width:90px}
.l04 .reel{border-radius:12px;background:#140d08;box-shadow:inset 0 0 0 3px #e0a860,inset 0 0 0 6px #5a3410,0 0 10px #000a}
.l04 .cell::before{border-radius:22%;background:radial-gradient(circle at 40% 30%,#6a4a2a,#2a1a10 75%);box-shadow:inset 0 0 0 3px #c98a3e,inset 0 0 0 5px #3a2410}
.l04 .cell::after{content:"";position:absolute;inset:12%;pointer-events:none;
  background:radial-gradient(circle at 0 0,#e0a860 0 3px,transparent 4px),radial-gradient(circle at 100% 0,#e0a860 0 3px,transparent 4px),radial-gradient(circle at 0 100%,#e0a860 0 3px,transparent 4px),radial-gradient(circle at 100% 100%,#e0a860 0 3px,transparent 4px);opacity:.8}
.l04 .cell.hit::before{background:radial-gradient(circle at 40% 35%,#fff2c0,#ffb21f 70%);box-shadow:inset 0 0 0 3px #fff,0 0 18px #ffb21f}
.l04 .cell.pullL img{transform:translateX(18%) scaleX(-1)}.l04 .cell.pullR img{transform:translateX(-18%)}
.l04 .steam{position:absolute;z-index:6;width:28px;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#fffe,#fff0 70%);pointer-events:none;animation:l04s 1.1s ease-out forwards}
@keyframes l04s{from{transform:translate(-50%,-50%) scale(.4);opacity:1}to{transform:translate(calc(-50% + var(--dx)),calc(-50% - 60px)) scale(2.4);opacity:0}}
.l04 .ov{background:#140d08dd}
.l04 .couple{position:relative;width:86%;height:34cqh;display:flex;align-items:center;justify-content:center}
.l04 .couple .car{position:absolute;top:50%;width:34%;aspect-ratio:1;border-radius:18px;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(180deg,#c98a3e,#6a3a10);box-shadow:inset 0 0 0 3px #ffd23f,0 6px 0 #3a1a00;transition:transform .9s cubic-bezier(.5,0,.3,1.2)}
.l04 .couple .car img{width:76%}
.l04 .couple .car.L{left:0;transform:translate(0,-50%)}.l04 .couple .car.R{right:0;transform:translate(0,-50%)}
.l04 .couple .car.L img{transform:scaleX(-1)}
.l04 .couple.go .car.L{transform:translate(48%,-50%)}.l04 .couple.go .car.R{transform:translate(-48%,-50%)}
.l04 .couple .mid{position:absolute;left:50%;top:50%;width:24%;aspect-ratio:1;transform:translate(-50%,-50%) scale(.4);opacity:0;transition:.4s .8s}
.l04 .couple .mid img{width:100%}
.l04 .couple.go .mid{transform:translate(-50%,-50%) scale(1);opacity:1}

/* ---- L05 花火百景 ---- */
.l05 .screen{background:linear-gradient(180deg,#5a2a7a,#1f0b3a)}
.l05 .lbox{background:radial-gradient(1px 1px at 12% 18%,#fff,transparent),radial-gradient(1px 1px at 72% 12%,#fff,transparent),radial-gradient(1.5px 1.5px at 40% 30%,#fff,transparent),radial-gradient(1px 1px at 88% 40%,#fff,transparent),
  linear-gradient(180deg,#0b0a2a,#1f1452 55%,#3a1e5a)}
.l05 .town{position:absolute;left:0;right:0;bottom:0;height:18%;z-index:1;
  background:linear-gradient(#0b0820,#0b0820) 0 100%/100% 40% no-repeat,
  linear-gradient(#0b0820,#0b0820) 6% 100%/10% 80% no-repeat,linear-gradient(#0b0820,#0b0820) 20% 100%/7% 65% no-repeat,linear-gradient(#0b0820,#0b0820) 34% 100%/12% 95% no-repeat,
  linear-gradient(#0b0820,#0b0820) 55% 100%/9% 70% no-repeat,linear-gradient(#0b0820,#0b0820) 72% 100%/13% 85% no-repeat,linear-gradient(#0b0820,#0b0820) 92% 100%/9% 60% no-repeat}
.l05 .lant{position:absolute;top:0;left:0;right:0;height:14px;z-index:1;display:flex;justify-content:space-around}
.l05 .lant i{width:10px;height:14px;border-radius:40%;background:radial-gradient(circle at 50% 40%,#fff2a0,#ff6a3a);box-shadow:0 0 8px #ff8a3a}
.l05 .top{color:#ffd8f0;margin-top:8px}
.l05 .pays{color:#e8d4ff}
.l05 .reel{border-radius:14px;background:#0b0a2acc;box-shadow:inset 0 0 0 3px #ff8ac8,inset 0 0 0 6px #5a1e5a,0 0 12px #000a}
.l05 .cell::before{border-radius:50%;background:radial-gradient(circle at 40% 35%,#3a2a7a,#140c3a 70%);box-shadow:inset 0 0 0 2px #ff8ac8,0 0 0 0 #fff}
.l05 .cell.hit::before{background:radial-gradient(circle at 40% 35%,#fff,#ff8ac8 70%);box-shadow:inset 0 0 0 3px #fff,0 0 20px #ff5ab0}
.l05 .cell img{width:58%}
.l05 .sky{position:absolute;inset:0;z-index:7;pointer-events:none}
.l05 .fw{position:absolute;width:0;height:0}
.l05 .fw .tr{position:absolute;left:-2px;width:4px;height:40px;border-radius:2px;background:linear-gradient(#fff,#ffd23f00);animation:l05t .55s ease-out forwards}
@keyframes l05t{from{transform:translateY(60cqh);opacity:1}to{transform:translateY(0);opacity:0}}
.l05 .fw .pt{position:absolute;left:0;top:0;width:var(--s);aspect-ratio:1;margin:calc(var(--s)/-2);opacity:0;animation:l05p 1.5s .5s ease-out forwards}
.l05 .fw .pt img{width:100%;filter:drop-shadow(0 0 6px var(--c))}
@keyframes l05p{0%{transform:rotate(var(--a)) translateY(0) scale(.2);opacity:1}55%{opacity:1}100%{transform:rotate(var(--a)) translateY(calc(var(--r)*-1)) scale(1);opacity:0}}
.l05 .fw .core{position:absolute;width:var(--b);aspect-ratio:1;margin:calc(var(--b)/-2);opacity:0;animation:l05c 1.7s .5s ease-out forwards}
.l05 .fw .core img{width:100%;filter:drop-shadow(0 0 12px var(--c))}
@keyframes l05c{0%{transform:scale(.2);opacity:0}25%{transform:scale(1.15);opacity:1}70%{opacity:1}100%{transform:scale(1);opacity:0}}
.l05 .ov{justify-content:flex-end;padding:0 0 3%;gap:4px;pointer-events:none;background:linear-gradient(180deg,#0000 0 72%,#0b0420ee 84%)}
.l05 .ov .tapBtn{pointer-events:auto}
.l05 .ov .cnt{font-family:"Dela Gothic One";font-size:clamp(16px,5.5cqw,22px);color:#fff;text-shadow:0 2px 0 #5a1e5a,0 0 10px #ff5ab0}

/* ---- L06 銀河終着駅 ---- */
.l06 .screen{background:linear-gradient(180deg,#2a4a8a,#0b1a3a)}
.l06 .lbox{background:radial-gradient(1px 1px at 8% 20%,#fff,transparent),radial-gradient(1.5px 1.5px at 30% 8%,#fff,transparent),radial-gradient(1px 1px at 62% 26%,#cfe2ff,transparent),radial-gradient(1px 1px at 90% 14%,#fff,transparent),radial-gradient(1px 1px at 48% 46%,#fff,transparent),
  radial-gradient(ellipse 120% 30% at 50% 40%,#5a7aff22,transparent 70%),linear-gradient(180deg,#050a24,#0b1a4a 60%,#14205a)}
.l06 .top{color:#cfe2ff}
.l06 .pays{color:#cfe2ff}
.l06 .win6{position:relative;z-index:2;margin:6px 10px 0;height:clamp(30px,11cqw,44px);border-radius:10px;display:flex;align-items:center;gap:2px;padding:0 6px;overflow:hidden;
  background:linear-gradient(180deg,#1a2a5a,#0b1438);box-shadow:inset 0 0 0 2px #ffd23f88,inset 0 0 0 4px #0b1438}
.l06 .win6 .lab{flex:none;font-weight:800;font-size:10px;color:#ffd23f;margin-right:4px;line-height:1.1}
.l06 .win6 img{height:78%;animation:pop .35s}
.l06 .win6 .emp{flex:1;font-weight:800;font-size:10px;color:#8aa0d0;text-align:center}
.l06 .reel{border-radius:10px;background:#050a24;box-shadow:inset 0 0 0 3px #9ab8ff,inset 0 0 0 6px #1f3f86,0 0 12px #000a}
.l06 .cell::before{border-radius:16%;background:radial-gradient(circle at 40% 30%,#2a4a9a,#0b1a4a 75%);box-shadow:inset 0 0 0 2px #9ab8ff}
.l06 .cell.hit::before{background:radial-gradient(circle at 40% 35%,#fff,#9ab8ff 70%);box-shadow:inset 0 0 0 3px #fff,0 0 18px #9ab8ff}
.l06 .ov{background:#050a24e8}
.l06 .rail{position:relative;width:90%;height:46px}
.l06 .rail::before{content:"";position:absolute;left:0;right:0;top:50%;height:4px;margin-top:-2px;background:repeating-linear-gradient(90deg,#9ab8ff 0 8px,transparent 8px 12px)}
.l06 .rail i{position:absolute;top:50%;width:14px;height:14px;margin:-7px;border-radius:50%;background:#1f3f86;box-shadow:0 0 0 2px #9ab8ff}
.l06 .rail i.on{background:#ffd23f;box-shadow:0 0 0 2px #fff,0 0 10px #ffd23f}
.l06 .rail .tr{position:absolute;top:50%;width:34px;height:34px;margin:-17px;transition:left .7s cubic-bezier(.4,0,.2,1)}
.l06 .rail .tr img{width:100%;filter:drop-shadow(0 0 6px #9ab8ff)}
.l06 .stn{font-family:"Dela Gothic One";font-size:clamp(16px,5.2cqw,22px);color:#fff;text-shadow:0 2px 0 #1f3f86}
.l06 .car6{display:flex;gap:3px;justify-content:center;flex-wrap:wrap;width:92%;min-height:40px;padding:6px;border-radius:12px;background:#1a2a5a;box-shadow:inset 0 0 0 2px #9ab8ff}
.l06 .car6 img{width:clamp(26px,8cqw,34px);animation:pop .35s}
.l06 .sum{font-family:"Dela Gothic One";font-size:clamp(18px,6cqw,26px);color:var(--gold);text-shadow:0 2px 0 #6d0a1e}
`);

function lslot(o){
  const ID=o.id, T=V2.LTABLE[ID];
  let st,bet,busy=false,free=null,mode='std',skip=false,shown=false; // shown: 結果の文を次に入れるまで残す
  const q=x=>st.querySelector(x);
  const msg=(t,hl)=>{ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); };
  function render(){
    st.innerHTML='';
    const m=h(`<div class="machine ls ${o.cls}"><span hidden data-bet></span><span hidden data-win></span>
      ${cabinet('',`<div class="screen"><div class="lbox">${o.deco||''}
        <div class="top"><span data-md></span><span class="fr" data-fr>次は無料</span></div>${o.above||''}
        <div class="grid" data-g>${[0,1,2].map(c=>`<div class="reel"><div class="strip" data-s="${c}">${[0,1,2].map(r=>`<div class="cell"><img src="${IMG(POOL[(c*3+r)%8])}"></div>`).join('')}</div></div>`).join('')}
          <svg class="ln" data-ln viewBox="0 0 300 300" preserveAspectRatio="none"></svg></div>
        <div class="pays">${PAYS.map(([k,n,x])=>`<span><img src="${IMG(k)}">${n}<b>${x}</b></span>`).join('')}</div>
      </div></div>`)}
      <div class="msg" data-msg>${o.idle}</div>
    </div>`);
    bet=creditCtl({id:ID,step:100,max:Math.max(...V2.LPRICES),go:'スタート',onHow:()=>howTo(o.name,`<b>+100</b>であんこを入れて、スタートで回します。同じ絵がそろうと、入れたあんこに倍率をかけた分をもらえます。<br>${o.howNote?o.howNote+'<br>':''}設定は下の「設定」で切り替えます。<br>${o.modeNote.std}<br>${o.modeNote.alt}`),
      onGo:()=>{ if(busy){ skip=true; return; } spin(); },
      onDraw:v=>{ if(v>0) shown=false; if(!busy&&!free&&!shown) msg(v>0?o.idle:'あんこを入れて スタート'); if(free) bet.go(null,false); }});
    m.prepend(bet.credit); m.append(bet.ctl,bet.ctl2);
    bet.ctl2.insertBefore(h(`<button data-mode>設定 <span data-ms></span></button>`),bet.ctl2.lastChild);
    st.appendChild(m);
    q('[data-mode]').onclick=()=>{ if(busy) return; Snd.click(); mode=mode==='std'?'alt':'std'; TI.S.last[ID+'mode']=mode; TI.save(); drawMode(); msg(o.modeNote[mode]); };
    mode=TI.S.last[ID+'mode']||'std'; if(mode!=='std') mode='alt'; drawMode(); free=TI.S.last[ID+'free']||null; drawFree();
    o.init?.(ctx());
  }
  function drawMode(){ q('[data-ms]').textContent=o.modes[mode][0]; q('[data-md]').textContent=o.modes[mode][1]; }
  function drawFree(){ q('[data-fr]').classList.toggle('on',!!free); bet.go(free?'無料で回す':'スタート'); bet.draw(); }
  function strip(c,final,n){ const s=q(`[data-s="${c}"]`); const cells=[]; for(let i=0;i<n;i++) cells.push(POOL[ri(8)]); cells.push(...final);
    s.innerHTML=cells.map(k=>`<div class="cell"><img src="${IMG(k)}"></div>`).join(''); s.style.transition='none'; s.style.transform='translateY(0)'; return s; }
  const ctx=()=>({q,st,msg,alive:()=>st.isConnected,box:q(".lbox"),skip:()=>skip});
  async function spin(){
    if(!free&&!(bet.get()>0)) return;
    const paid=free?0:bet.take(), unit=free?free.bet:paid;
    if(!TI.begin(ID,paid)){ if(paid) bet.after(paid); msg('あんこが足りないよ'); return; }
    bet.settle(); busy=true; skip=false; bet.lock(true); bet.go(null,false);
    const d=ri(10000), dk=TI.DEV&&TI.DEV.lk, k=(dk&&dk in V2.LMUL)?dk:V2.lDraw(T[mode==='alt'?(o.altKey||'alt'):'std'],d), mult=k?V2.LMUL[k]:0, payout=unit*mult;
    TI.S.pend.res={pay:payout,d,k}; TI.save();
    const wasFree=!!free; free=null; TI.S.last[ID+'free']=null; q('[data-fr]').classList.remove('on');
    q('[data-ln]').innerHTML=''; q('[data-g]').querySelectorAll('.cell').forEach(c=>c.classList.remove('hit','pullL','pullR'));
    const g=V2.lGrid(k); msg(wasFree?'無料の1回':o.spinMsg);
    const cols=[0,1,2].map(c=>[g.grid[c],g.grid[3+c],g.grid[6+c]]);
    const order=o.order||[0,1,2];
    const ss=cols.map((f,c)=>strip(c,f,12+order.indexOf(c)*6));
    await sleep(30);
    order.forEach((c,j)=>{ const s=ss[c], cellH=s.firstElementChild.getBoundingClientRect().height, n=s.children.length-3;
      s.style.transition=`transform ${skip?.2:(.9+j*.45)}s cubic-bezier(.3,.1,.2,1.05)`; s.style.transform=`translateY(${-cellH*n}px)`; });
    Snd.roll();
    for(let j=0;j<3;j++){ const t0=performance.now(), dur=(skip?200:(900+j*450)); while(performance.now()-t0<dur&&!skip) await sleep(30); if(skip) await sleep(220); Snd.stop();
      if(j===1&&o.reach&&!skip){ const a=cols[order[0]], b=cols[order[1]]; if(a.some(x=>b.includes(x))) Snd.reach(); } }
    await sleep(250); if(!st.isConnected) return;
    let cells=[];
    if(k){ const L=V2.LINES[g.line]; cells=L.map(i=>{ const c=i%3, r=Math.floor(i/3); const s=ss[c]; const el=s.children[s.children.length-3+r]; el.classList.add('hit'); return el; });
      const pt=i=>`${(i%3)*100+50},${Math.floor(i/3)*100+50}`; q('[data-ln]').innerHTML=`<polyline points="${L.map(pt).join(' ')}"/>`; }
    if(k) await o.fx(k,unit,cells,ctx());
    if(!st.isConnected) return;
    TI.finish(ID,paid,payout,{});
    if(payout>0){ q('[data-win]').textContent=fmt(payout); celebrate(payout,unit,q('[data-g]')); msg(`${NAME[k]}そろい ${V2.LMUL[k]}倍 ＋${fmt(payout)}`,true); setRec(ID,'max',V2.LMUL[k]); }
    else if(k==='rep'){ free={bet:unit}; TI.S.last[ID+'free']=free; TI.save(); Snd.reach(); banner('次は無料','blue'); msg('ふつうがそろった。次の1回は同じ額で無料',true); }
    else { msg(wasFree?'無料の1回は はずれ':'はずれ'); }
    busy=false; shown=true; bet.lock(false); drawFree();
  }
  TI.add({id:ID,no:ID,area:'L',name:o.name,img:o.img,sec:4,kind:'luck',prices:V2.LPRICES,maxPay:100000,
    mount(s){ st=s; busy=false; shown=false; render(); },
    unmount(){ busy=false; },
    busy:()=>busy });
}
// タップで進める。さわらなければ ms ごとに自動で進む
function tapOrWait(btn,ms,c){ return new Promise(res=>{ let done=false; const go=()=>{ if(done) return; done=true; clearTimeout(t); res(); };
  const t=setTimeout(go,c.skip()?Math.min(ms,500):ms); if(btn) btn.onclick=()=>{ Snd.click(); go(); }; }); }
const steamAt=(box,x,y,n=4)=>{ const r=box.getBoundingClientRect(); for(let i=0;i<n;i++){ const s=document.createElement('i'); s.className='steam';
  s.style.left=(x-r.left)+'px'; s.style.top=(y-r.top)+'px'; s.style.setProperty('--dx',((i-(n-1)/2)*18)+'px'); s.style.animationDelay=(i*80)+'ms'; box.appendChild(s); setTimeout(()=>s.remove(),1400); } };

/* ===== L03 海底探査艇 =====
   100倍は頭・胴・しっぽの横一列で、宝箱5つを好きな順に開ける（1箱20倍、まとめて1回で精算）。 */
lslot({id:'L03',name:'海底探査艇',cls:'l03',img:'t36',altKey:'deep',
  modes:{std:['標準','海底探査艇'],alt:['深海溝','海底探査艇　深海溝']},
  modeNote:{std:'標準：ふつう（次無料）が多め',alt:'深海溝：100倍が多く、ふつうは少なめ'},
  howNote:'100倍がそろうと宝箱を5つ開けます（1箱20倍）。',
  idle:'スタートで潜航',spinMsg:'潜航中…',
  deco:[8,30,55,78,92].map((x,i)=>`<i class="bub" style="left:${x}%;animation-delay:-${i*1.3}s"></i>`).join(''),
  async fx(k,unit,cells,c){
    if(k!=='x100'){ await sleep(300); return; }
    Snd.big(); flash('#ffd23f'); party(2000);
    const ov=h(`<div class="ov chest"><h3>宝箱を5つ開ける</h3><div class="row">${[1,2,3,4,5].map(()=>`<button data-c>?</button>`).join('')}</div><small>好きな順に。1箱で${fmt(unit*20)}（20倍）</small></div>`);
    c.box.appendChild(ov); let n=0;
    await new Promise(res=>{
      const open=b=>{ if(b.classList.contains('op')) return; b.classList.add('op'); n++; b.textContent='20倍'; Snd.coin(); burst(centerOf(b).x,centerOf(b).y,8,{img:'t08'});
        ov.querySelector('small').textContent=`${n}箱目　合計 ${fmt(unit*20*n)}`; if(n===5) setTimeout(res,900); };
      ov.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>open(b));
      // 3秒さわらなければ自動で開く
      const auto=setInterval(()=>{ if(!c.alive()||n>=5){ clearInterval(auto); if(!c.alive()) res(); return; } const b=ov.querySelector('[data-c]:not(.op)'); if(b) open(b); },c.skip()?400:3000);
    });
    ov.remove();
  }});

/* ===== L04 蒸気機関工房 ===== */
lslot({id:'L04',name:'蒸気機関工房',cls:'l04',img:'t37',order:[0,2,1],reach:true,btnImg:'t28',
  modes:{std:['標準','蒸気機関工房'],alt:['低速','蒸気機関工房　低速運転']},
  modeNote:{std:'標準：100倍が少し多い',alt:'低速運転：配当のある停止が多く、100倍は少なめ'},
  howNote:'中央のリールが最後に止まり、そろうと左右のたい焼きが連結します。',
  idle:'スタートで汽笛',spinMsg:'圧力上昇…',
  deco:'<i class="pipe a"></i><i class="pipe b"></i><i class="gear r"></i><i class="gear l"></i>',
  async fx(k,unit,cells,c){
    // 左右のたい焼きが中央に向き合う
    if(cells.length===3&&k!=='x100'){ cells[0].classList.add('pullL'); cells[2].classList.add('pullR'); }
    Snd.tone(220,.25,'square',.06); setTimeout(()=>Snd.tone(330,.2,'square',.06),180);
    const cr=cells[1]?.getBoundingClientRect(); if(cr) steamAt(c.box,cr.left+cr.width/2,cr.top+cr.height/2,k==='x2'?2:4);
    if(k!=='x40'&&k!=='x100'){ await sleep(700); return; }
    const big=k==='x100', imgs=big?['t25','t26','t27']:['t08','t08','t08'];
    const ov=h(`<div class="ov"><h3>${big?'頭・胴・しっぽ 大連結':'あまあま 連結'}</h3>
      <div class="couple"><div class="car L"><img src="${IMG(imgs[0])}"></div><div class="mid"><img src="${IMG(imgs[1])}"></div><div class="car R"><img src="${IMG(imgs[2])}"></div></div>
      <small>${big?`100倍　${fmt(unit*100)}`:`40倍　${fmt(unit*40)}`}</small><button class="tapBtn">連結する</button></div>`);
    c.box.appendChild(ov); Snd.big();
    await tapOrWait(ov.querySelector('.tapBtn'),2500,c); if(!c.alive()) return;
    ov.querySelector('.tapBtn').style.visibility='hidden'; ov.querySelector('.couple').classList.add('go');
    Snd.drum(6); await sleep(900); Snd.tone(110,.3,'square',.12); shake(true); flash('#ffb21f');
    const r=ov.querySelector('.couple').getBoundingClientRect(); steamAt(c.box,r.left+r.width/2,r.top+r.height/2,7);
    await sleep(1300); ov.remove();
  }});

/* ===== L05 花火百景 ===== */
const COLORS=['#ff5ab0','#ffd23f','#7fe0a6','#5ac8ff','#ff8a3a','#c88aff'];
function launch(sky,x,y,{img,size,color,n=10}){
  const fw=document.createElement('div'); fw.className='fw'; fw.style.left=x+'%'; fw.style.top=y+'%';
  let html='<i class="tr"></i>';
  for(let i=0;i<n;i++) html+=`<div class="pt" style="--a:${i*360/n}deg;--r:${size}px;--s:${Math.round(size*.32)}px;--c:${color}"><img src="${IMG(img)}"></div>`;
  html+=`<div class="core" style="--b:${Math.round(size*.9)}px;--c:${color}"><img src="${IMG(img)}"></div>`;
  fw.innerHTML=html; sky.appendChild(fw); setTimeout(()=>{ Snd.tone(90,.35,'sawtooth',.08); Snd.coin(); },480); setTimeout(()=>fw.remove(),2400);
}
lslot({id:'L05',name:'花火百景',cls:'l05',img:'t07',reach:true,btnImg:'t07',
  modes:{std:['標準','花火百景'],alt:['祭り','花火百景　祭りの一夜']},
  modeNote:{std:'標準：ふつう（次無料）が多め',alt:'祭りの一夜：100倍が多く、ふつうは少なめ'},
  howNote:'当たるたびに空にたい焼きの花火が上がります。40倍は5連発、100倍は10連発。',
  idle:'スタートで打ち上げ',spinMsg:'ひゅるるる…',
  deco:'<div class="lant">'+'<i></i>'.repeat(7)+'</div><div class="town"></div><div class="sky" data-sky></div>',
  async fx(k,unit,cells,c){
    const sky=c.q('[data-sky]');
    const shots=k==='x100'?10:k==='x40'?5:k==='rep'?0:1;
    if(!shots){ await sleep(400); return; }
    const bloom=i=>{ const w=sky.clientWidth||300; launch(sky,15+Math.random()*70,14+Math.random()*30,{img:FRIENDS[(i*5+ri(12))%12],size:Math.round(w*(k==='x2'?.16:k==='x4'?.2:k==='x8'?.24:.3)),color:COLORS[ri(COLORS.length)],n:k==='x2'?8:12}); };
    if(shots===1){ bloom(0); await sleep(1500); return; }
    const ov=h(`<div class="ov"><div class="cnt" data-cnt>${shots}連発</div><button class="tapBtn">打ち上げ</button></div>`);
    c.box.appendChild(ov); Snd.big();
    const btn=ov.querySelector('.tapBtn'), cnt=ov.querySelector('[data-cnt]');
    for(let i=0;i<shots;i++){
      await tapOrWait(btn,i===0?1600:900,c); if(!c.alive()) return;
      bloom(i); cnt.textContent=`${i+1} / ${shots}発`;
      if(i===shots-1){ btn.style.visibility='hidden'; }
    }
    cnt.textContent=k==='x100'?`10連発　100倍 ${fmt(unit*100)}`:`5連発　40倍 ${fmt(unit*40)}`; flash('#ff8ac8');
    await sleep(1800); ov.remove();
  }});

/* ===== L06 銀河終着駅 ===== */
const STN=['すばる','はくちょう','こと','わし','さそり','いて','やぎ','みずがめ','うお','終着駅'];
let crew=[];
const drawCrew=c=>{ const w=c.q('[data-crew]'); w.innerHTML=`<span class="lab">車窓<br>${crew.length}人</span>`+(crew.length?crew.map(k=>`<img src="${IMG(k)}">`).join(''):'<span class="emp">当たると仲間が乗ってくる</span>'); };
lslot({id:'L06',name:'銀河終着駅',cls:'l06',img:'t32',btnImg:'t32',
  modes:{std:['標準','銀河終着駅'],alt:['各駅','銀河終着駅　各駅停車']},
  modeNote:{std:'標準：100倍（10駅）が多め',alt:'各駅停車：100倍は少なく、小さな当たりが多い'},
  howNote:'当たるたびに車窓に仲間が乗ってきます。100倍は10駅を順に回ります。',
  idle:'スタートで発車',spinMsg:'ガタン ゴトン…',
  above:'<div class="win6" data-crew></div>',
  init(c){ crew=TI.S.last.L06crew||[]; drawCrew(c); },
  async fx(k,unit,cells,c){
    const board=()=>{ crew.push(FRIENDS[ri(FRIENDS.length)]); if(crew.length>9) crew=crew.slice(-9); TI.S.last.L06crew=crew; drawCrew(c); Snd.coin(); };
    if(k!=='x100'){ if(k!=='rep') board(); await sleep(600); return; }
    // 10駅×10倍を順に見せる。精算は最後にまとめて1回
    const ov=h(`<div class="ov"><div class="stn" data-stn>銀河鉄道 発車</div>
      <div class="rail">${STN.map((_,i)=>`<i style="left:${5+i*10}%"></i>`).join('')}<div class="tr" style="left:0%"><img src="${IMG('t32')}"></div></div>
      <div class="car6" data-car></div><div class="sum" data-sum>0倍</div><button class="tapBtn">次の駅へ</button></div>`);
    c.box.appendChild(ov); Snd.big();
    const btn=ov.querySelector('.tapBtn'), stops=ov.querySelectorAll('.rail i'), tr=ov.querySelector('.rail .tr');
    for(let i=0;i<10;i++){
      await tapOrWait(btn,i===0?1600:1000,c); if(!c.alive()) return;
      tr.style.left=(5+i*10)+'%'; await sleep(450); stops[i].classList.add('on');
      ov.querySelector('[data-stn]').textContent=`${STN[i]}${i<9?'駅':''}`;
      ov.querySelector('[data-car]').appendChild(h(`<img src="${IMG(FRIENDS[(i*7)%12])}">`));
      ov.querySelector('[data-sum]').textContent=`${(i+1)*10}倍　${fmt(unit*10*(i+1))}`; Snd.tone(440+i*40,.15,'triangle',.08);
      if(i===9){ btn.style.visibility='hidden'; flash('#9ab8ff'); }
    }
    await sleep(1500); ov.remove(); board();
  }});
})();
