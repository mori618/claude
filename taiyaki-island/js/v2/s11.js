/* S11 ぴたり駅長（統合仕様書2.3 第03章）
   楽しさ：速さのちがう3本の列車を、停止線ぴったりに止める。ブレーキは毎秒2mずつしか効かないので、速い列車ほど早めに押す。
   料金を上げると許容誤差が広がる（±10・30・60・100cm）。2駅成功で払出、3駅成功で職人の道。 */
(function(){
const S=V2.S11, ID='S11';
const STA=['ひだまり駅','みなと駅','たいやき駅'];
let st,crs,busy=false,raf=0;
v2css('s11Css',`
.s11 .paper{display:flex;flex-direction:column;background:linear-gradient(180deg,#ffb36b 0%,#ffd9a0 38%,#fff1d6 60%,#f3dcb0 100%)}
.s11 .hud{position:relative;z-index:3;display:flex;justify-content:space-between;align-items:center;padding:6px 10px 0;font-family:"Dela Gothic One";font-size:clamp(11px,3.4cqw,14px);color:#6d0a1e}
.s11 .hud .chip3 i{width:12px;height:12px}
.s11 .dist{position:relative;z-index:3;text-align:center;font-family:"Dela Gothic One";color:#6d0a1e;line-height:1;margin-top:4px}
.s11 .dist small{font-size:clamp(11px,3.4cqw,13px);margin-right:4px}
.s11 .dist b{font-weight:400;font-size:clamp(28px,11cqw,46px);color:#c8102e;text-shadow:0 2px 0 #fff}
.s11 .dist span{font-size:clamp(12px,3.6cqw,15px)}
.s11 .scene{position:relative;flex:1;min-height:0}
.s11 .sun{position:absolute;left:12%;top:4%;width:18cqmin;height:18cqmin;border-radius:50%;background:radial-gradient(circle,#fff6c8,#ffd23f 60%,#ffb02a00 72%)}
.s11 .hill{position:absolute;bottom:40%;width:70%;height:30%;border-radius:50% 50% 0 0;background:#e9a86a;opacity:.55}
.s11 .plat{position:absolute;left:0;right:0;bottom:16%;height:20%;background:linear-gradient(180deg,#d9d2c4,#b9ae9a);box-shadow:inset 0 4px 0 #f5efe2,0 -2px 0 #8a7a62}
.s11 .plat::before{content:"";position:absolute;left:0;right:0;top:5px;height:5px;background:repeating-linear-gradient(90deg,#ffd23f 0 10px,#3a2a10 10px 14px)}
.s11 .rail{position:absolute;left:0;right:0;bottom:8%;height:9%;background:repeating-linear-gradient(90deg,#7a5a3a 0 6px,transparent 6px 18px),linear-gradient(180deg,transparent 30%,#5a5a6a 30% 45%,transparent 45% 75%,#5a5a6a 75% 90%,transparent 90%)}
.s11 .sign{position:absolute;bottom:36%;left:var(--tx);transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;z-index:2}
.s11 .sign b{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(10px,3cqw,12px);color:#fff;background:#c8102e;border-radius:6px;padding:2px 6px;white-space:nowrap;box-shadow:0 2px 0 #6d0a1e}
.s11 .sign i{width:3px;height:16px;background:#6d0a1e}
.s11 .line{position:absolute;bottom:8%;left:var(--tx);width:4px;height:30%;margin-left:-2px;background:repeating-linear-gradient(180deg,#c8102e 0 6px,#fff 6px 10px);z-index:2}
.s11 .stname{position:absolute;bottom:20%;left:50%;transform:translateX(-50%);font-family:"Dela Gothic One";font-size:clamp(12px,3.6cqw,15px);color:#3a2a10;background:#fff8ea;border:2px solid #3a2a10;border-radius:8px;padding:0 10px;white-space:nowrap;z-index:1}
.s11 .train{position:absolute;bottom:11%;right:calc(100% - var(--nx));width:34%;height:30%;z-index:4;transition:none}
.s11 .car{position:absolute;inset:0;border-radius:14px 40% 8px 8px;background:linear-gradient(180deg,#fff 0 20%,#c8102e 20% 32%,#fff 32% 78%,#3a3a4a 78%);box-shadow:inset 0 0 0 2px #6d0a1e,0 4px 6px #0005}
.s11 .win{position:absolute;top:30%;height:36%;border-radius:6px;background:#9ad0ff;box-shadow:inset 0 0 0 2px #6d0a1e;overflow:hidden}
.s11 .win img{position:absolute;left:50%;bottom:-18%;width:110%;transform:translateX(-50%)}
.s11 .w1{left:10%;width:24%}.s11 .w2{left:40%;width:24%}.s11 .w3{right:6%;width:22%;border-radius:6px 40% 6px 6px}
.s11 .wheel{position:absolute;bottom:-10%;width:13%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#ddd 0 25%,#333 30%);box-shadow:0 0 0 2px #111}
.s11 .wheel.a{left:12%}.s11 .wheel.b{left:64%}
.s11 .train.brake .car{box-shadow:inset 0 0 0 2px #6d0a1e,0 4px 6px #0005,8px 0 14px #ff6a3a}
.s11 .ruler{position:relative;flex:none;height:clamp(40px,13cqh,58px);margin:0 8px 8px;border-radius:10px;background:#2a1033;box-shadow:inset 0 0 0 2px #7a4a1a;overflow:hidden}
.s11 .ruler .ok{position:absolute;top:0;bottom:0;left:calc(50% - var(--tw));width:calc(var(--tw)*2);background:#7fe0a655;box-shadow:inset 0 0 0 2px #7fe0a6}
.s11 .ruler .ticks{position:absolute;inset:0;background:repeating-linear-gradient(90deg,#ffffff40 0 1px,transparent 1px calc(100%/30)),linear-gradient(90deg,transparent calc(50% - 1px),#c8102e calc(50% - 1px) calc(50% + 1px),transparent calc(50% + 1px))}
.s11 .ruler .lb{position:absolute;bottom:2px;font-weight:800;font-size:9px;color:#ffb27a}
.s11 .ruler .nose{position:absolute;top:2px;bottom:2px;width:6px;margin-left:-3px;border-radius:3px;background:var(--gold);box-shadow:0 0 8px var(--gold);display:none}
.s11 .ruler .cap{position:absolute;left:6px;top:3px;font-weight:800;font-size:10px;color:#ffe9d6}
.s11 .diff{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);z-index:6;font-family:"Dela Gothic One";font-size:clamp(18px,6.4cqw,28px);color:#fff;-webkit-text-stroke:2px #6d0a1e;white-space:nowrap;animation:pop .3s}
.s11 .diff.ok{color:var(--gold)}.s11 .diff.ng{color:#cfe2ff;-webkit-text-stroke-color:#1f3f86}
.s11 .ticket{position:absolute;right:8px;top:30px;z-index:5;display:flex;gap:4px}
.s11 .ticket i{width:22px;height:30px;border-radius:4px;background:#fff8ea;box-shadow:0 0 0 2px #8a4b0f;display:flex;align-items:center;justify-content:center;font-style:normal;font-family:"Dela Gothic One";font-size:12px;color:#c8102e}
.s11 .ticket i.ng{color:#1f3f86}
`);
const q=s=>st.querySelector(s);
const TX=82; // 停止線の横位置（%）
const SCALE=4; // 1mあたりの%（25m分を見せる）
function noseX(pos){ return TX-(S.DIST-pos)*SCALE; }
function msg(t,hl){ const m=q('[data-msg]'); m.textContent=t; m.classList.toggle('hl',!!hl); }
function render(){
  st.innerHTML='';
  const m=h(`<div class="machine s11"></div>`);
  crs=courseBar(S.PRICES,{note:p=>'±'+S.tol(p)+'cm',pays:p=>V2.SPAY[p]});
  m.append(crs.el,crs.info);
  m.insertAdjacentHTML('beforeend',cabinet('t-mini',`<div class="screen"><div class="paper">
    <div class="hud"><span data-st>3駅で止める</span><span class="chip3" data-chips><i></i><i></i><i></i></span></div>
    <div class="dist"><small>停止線まで</small><b data-d>18.0</b><span>m</span></div>
    <div class="ticket" data-tk></div>
    <div class="scene" style="--tx:${TX}%">
      <div class="sun"></div><div class="hill" style="left:-10%"></div><div class="hill" style="left:50%;height:22%"></div>
      <div class="plat"></div><div class="rail"></div><div class="stname" data-sn>${STA[0]}</div>
      <div class="sign"><b>停止位置</b><i></i></div><div class="line"></div>
      <div class="train" data-tr style="--nx:${noseX(0)}%"><div class="car"></div><div class="win w1"><img src="${IMG('t02')}"></div><div class="win w2"><img src="${IMG('t07')}"></div><div class="win w3"><img src="${IMG('t03')}"></div><i class="wheel a"></i><i class="wheel b"></i></div>
    </div>
    <div class="ruler"><div class="ok" data-ok></div><div class="ticks"></div><span class="lb" style="left:4px">150cm手前</span><span class="lb" style="right:4px">150cm先</span><span class="cap">停止線のまわり（拡大）</span><div class="nose" data-n></div></div>
  </div></div>`));
  m.insertAdjacentHTML('beforeend',`<div class="msg" data-msg>コースを選んで 発車</div>
    <div class="controls"><button class="sideBtn" data-how>あそびかた<small data-best></small></button><button class="bigBtn" data-go><img src="${IMG('t03')}"><span>発車</span></button><button class="sideBtn" data-map>マップ<small>ほかの台へ</small></button></div>`);
  st.appendChild(m);
  crs.onchange=tol; tol(); best();
  q('[data-go]').onpointerdown=e=>{ e.preventDefault(); Snd.init(); if(!busy) start(); else brake(); };
  q('[data-map]').onclick=()=>{ if(!busy) renderIsland(); };
  q('[data-how]').onclick=()=>howTo('ぴたり駅長',`列車が停止線へ向かって走ってきます。<b>ブレーキ</b>を押すと、毎秒2mずつ遅くなって止まります。<br>列車は3本。初速は<b>4・5・6m毎秒</b>で、速いほど止まるまでに長く進みます。<br>停止線との差が許容誤差の中なら成功。<b>3本のうち2本</b>成功で払い戻し、3本とも成功で職人の道に記録されます。<br>料金を上げると許容誤差が広がります。下の帯は停止線のまわり3mを拡大したもので、緑の中に止めれば成功です。`);
}
function tol(){ q('[data-ok]').style.setProperty('--tw',(S.tol(crs.get())/300*100)+'%'); }
function best(){ const b=TI.S.rec?.S11; q('[data-best]').textContent=b?.err!=null?`自己ベスト ${b.err}cm`:'自己ベスト まだ'; }
let brakeAt=null, curRun=null;
function brake(){ if(!curRun||brakeAt!=null) return; brakeAt=(clock()-curRun.t0)/1000; Snd.stop(); q('[data-tr]').classList.add('brake'); q('[data-go] span').textContent='止まるまで…'; }
function station(k){
  const v=S.V[k]; brakeAt=null;
  q('[data-sn]').textContent=STA[k]; q('[data-st]').textContent=`${k+1}駅目　初速 ${v}m毎秒`;
  q('[data-tr]').classList.remove('brake'); q('[data-n]').style.display='none';
  q('.diff')?.remove();
  return new Promise(res=>{
    curRun={t0:clock()};
    q('[data-go] span').textContent='ブレーキ'; q('[data-go]').disabled=false;
    let lastTick=0;
    const loop=()=>{
      if(!st.isConnected){ res(null); return; }
      const t=(clock()-curRun.t0)/1000, pos=S.pos(v,t,brakeAt), rem=S.DIST-pos;
      q('[data-tr]').style.setProperty('--nx',noseX(pos)+'%');
      q('[data-d]').textContent=(rem>=0?'':'−')+Math.abs(rem).toFixed(1);
      const n=q('[data-n]'); if(Math.abs(rem)<=1.5){ n.style.display='block'; n.style.left=(50-rem/3*100)+'%'; } else n.style.display='none';
      if(brakeAt==null&&t-lastTick>.25){ lastTick=t; Snd.tone(220,.03,'square',.02); }
      if(brakeAt==null&&t>S.overrun(v)){ curRun=null; res(null); return; }
      if(brakeAt!=null&&t>=brakeAt+v/S.DEC){ curRun=null; res(S.err(v,brakeAt)); return; }
      raf=requestAnimationFrame(loop);
    };
    raf=requestAnimationFrame(loop);
  });
}
async function start(){
  const price=crs.get();
  if(!TI.begin(ID,price)){ msg('あんこが足りないよ'); return; }
  busy=true; crs.lock(true); const t0=Date.now();
  const res=[]; q('[data-chips]').innerHTML='<i></i><i></i><i></i>'; q('[data-tk]').innerHTML='';
  msg('出発進行！ 停止線の手前でブレーキ',true);
  for(let k=0;k<3;k++){
    q('[data-d]').textContent=S.DIST.toFixed(1);
    q('[data-tr]').style.setProperty('--nx',noseX(0)+'%');
    banner(`${k+1}駅目`,'gold small'); await sleep(900);
    const e=await station(k); if(!st.isConnected) return;
    q('[data-go]').disabled=true; q('[data-go] span').textContent='…';
    const ok=e!=null&&S.ok(e,price); res.push({e,ok});
    q('[data-chips]').children[k].className=ok?'ok':'ng';
    q('[data-tk]').insertAdjacentHTML('beforeend',`<i class="${ok?'':'ng'}">${ok?'○':'×'}</i>`);
    const txt=e==null?'止まれなかった':e===0?'ぴったり 0cm！':Math.abs(e)+'cm'+(e>0?'行きすぎ':'手前');
    q('.scene').insertAdjacentHTML('beforeend',`<div class="diff ${ok?'ok':'ng'}">${txt}</div>`);
    if(ok){ Snd.coin(); burst(centerOf(q('[data-tr]')).x,centerOf(q('[data-tr]')).y,6,{img:'t02'}); } else Snd.lose();
    if(e!=null&&setRecMin(Math.abs(e))) msg('自己ベスト更新！',true);
    await sleep(1300);
    const okN=res.filter(r=>r.ok).length, ngN=res.length-okN;
    if(ngN>=2) break; // 2駅成功が無理になったら終わる
  }
  q('.diff')?.remove();
  const okN=res.filter(r=>r.ok).length, sec=Math.round((Date.now()-t0)/1000);
  let pay=0, g=0;
  if(okN>=2){ const d=ri(100); g=V2.grade(d); pay=V2.sPay(price,d);
    if(okN===3){ TI.S.rec=TI.S.rec||{}; const r=TI.S.rec.S11=TI.S.rec.S11||{}; r.craft=(r.craft||0)+1; }
    await showGrade(q('.paper'),g,okN===3?'3駅とも成功　職人の道に記録':'切符に'+['','銀の','金の'][g]+'刻印'+(g?'':'なし')); }
  TI.finish(ID,price,pay,{skill:okN>=2,sec});
  busy=false; crs.lock(false); best();
  q('[data-go]').disabled=false; q('[data-go] span').textContent='発車';
  const errs=res.filter(r=>r.e!=null).map(r=>r.e), avg=errs.length?Math.round(errs.reduce((a,b)=>a+b,0)/errs.length):null;
  const tip=okN>=2?(okN===3?'3駅とも許容誤差の中でした。':'あと1駅で職人の道です。')+(avg!=null?` 平均の差は${Math.abs(avg)}cm${avg>0?'行きすぎ':'手前'}。`:'')
    :res.some(r=>r.e==null)?'止まりきれずに通りすぎた駅がありました。速い列車ほど止まるまでに長く進みます（初速6m毎秒なら9m）。'
    :avg>0?`平均${avg}cm行きすぎ。ブレーキをもう少し早めに。`:`平均${-avg}cm手前。ブレーキをもう少し遅めに。`;
  msg(okN>=2?'成功！':'2駅成功に届かなかった');
  TI.result(st,{bet:price,pay,tip,face:okN>=2?(g?'t08':'t02'):'t15',again:()=>{ msg('コースを選んで 発車'); }});
}
function setRecMin(v){ TI.S.rec=TI.S.rec||{}; const r=TI.S.rec.S11=TI.S.rec.S11||{}; if(r.err==null||v<r.err){ r.err=v; TI.save(); return true; } return false; }
TI.add({id:ID,no:'S11',area:'S',name:'ぴたり駅長',img:'t03',sec:15,kind:'skill',prices:S.PRICES,maxPay:1100,
  mount(s){ st=s; busy=false; render(); },
  unmount(){ cancelAnimationFrame(raf); busy=false; curRun=null; },
  busy:()=>busy,
});
})();
