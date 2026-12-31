/* S11 ぴたり駅長（2027-01-01 作り直し、森さん「案2の見た目で、あん1の遊び」）
   運転席から線路を見て、ホームの3つの緑の枠（100・300・1000）のどれかに、窓の赤い線を合わせて止める。
   「ブレーキ」は押している間だけ効く。止まった所の枠の数字がもらえるあんこ。枠の外か、ホームを通りこすと0。
   入れたあんこで変わるのは枠の長さだけ。きまりと数字は js/logic/s11.js、絵は js/v2/s11view.js */
(function(){
const S=S11, ID='S11', PICS=['t00','t03','t04','t05','t07','t08','t29'];
let st,crs,busy=false,ended=false,g=null,bet=0,hold=false,raf=0,last=0,t0=0,res=null,clack=0,squeal=0,ro=null,W=0,H=0;
const PIC={}; const img=n=>{ const i=PIC[n]; return i&&i.complete&&i.naturalWidth?i:null; };
v2css('s11Css',`
.machine.s11{gap:8px;touch-action:none}
.s11 .s11cab{position:relative;display:flex;flex-direction:column;flex:1 1 auto;min-height:0;width:100%;border-radius:14px;overflow:hidden;background:#3b4657;container-type:inline-size}
.s11 .hud{position:relative;flex:none;display:flex;justify-content:space-between;align-items:baseline;padding:7px 14px 2px;line-height:1.1}
.s11 .hud>span{display:flex;align-items:baseline;gap:6px}
.s11 .hud .credit{width:auto;justify-content:flex-start;gap:6px}
.s11 .hud small{font-weight:800;font-size:12px;color:#fff}
.s11 .hud b{font-family:"Dela Gothic One";font-weight:400;font-size:20px;color:var(--gold)}
.s11 .view{position:relative;flex:1 1 0;min-height:0}
.s11 canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.s11 .say{position:absolute;left:0;right:0;top:15px;text-align:center;font-weight:800;font-size:15px;color:#1d3550;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff;pointer-events:none}
.s11 .card11{position:absolute;left:50%;top:14px;transform:translateX(-50%);z-index:5;width:min(64cqw,240px);padding:7px 10px 8px;border-radius:16px;text-align:center;background:#fff8ea;box-shadow:0 0 0 3px #2b1a10,0 6px 0 #0003;pointer-events:none;animation:s11card .25s ease-out}
@keyframes s11card{from{transform:translate(-50%,-14px);opacity:0}}
.s11 .card11 b{display:block;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(30px,11cqw,42px);line-height:1.1;color:#6d0a1e}
.s11 .card11 small{display:block;font-weight:800;font-size:14px;color:#6b3a12}
.s11 .card11 em{display:block;font-style:normal;font-family:"Dela Gothic One";font-size:13px;color:#c8102e}
.s11 .brk[hidden]{display:none}
.s11 .brk button{background:#ffb81c;color:#4a1a00;font-size:24px;box-shadow:0 4px 0 #a86a08}
.s11 .brk button.dn{background:#e89a08;box-shadow:none;transform:translateY(4px)}
.s11 .brk small{font-family:"M PLUS Rounded 1c";font-weight:800;font-size:12px}
`);
const q=s=>st.querySelector(s);
const say=x=>{ const e=q('[data-say]'); if(e&&e.textContent!==x) e.textContent=x; };
const half=()=>[0,1,2].map(k=>S.half(busy||ended?bet:crs.get()||100,k));
function render(){
  st.innerHTML=''; const m=h('<div class="machine s11"></div>');
  crs=creditCtl({id:ID,step:100,max:400,go:'発車',onHow:how,onGo:start,onDraw:v=>{ if(busy) return; if(v>0&&ended) next(); if(!ended) say(v>0?'赤い線を、緑の枠に止める':'あんこを入れて発車'); }});
  const cab=h(`<div class="s11cab"><div class="hud"><span data-put></span><span data-bw><small>さいこう</small><b data-best></b></span></div>
    <div class="view"><canvas></canvas><div class="say" data-say></div></div></div>`);
  cab.querySelector('[data-put]').appendChild(crs.credit);
  const brk=h('<div class="ctl one brk" hidden><button data-brk>ブレーキ<small data-tip>押している間だけ、おそくなる</small></button></div>');
  m.append(cab,crs.ctl,brk,crs.ctl2); st.appendChild(m);
  const b=q('[data-brk]'); b.onpointerdown=e=>{ e.preventDefault(); Snd.init(); press(true); }; b.oncontextmenu=e=>e.preventDefault();
  PICS.forEach(n=>{ if(!PIC[n]){ PIC[n]=new Image(); PIC[n].src=`img/s11/${n}.webp`; } });
  ended=false; next(); best(); ui(); crs.draw(); size(); ro=typeof ResizeObserver==='function'?new ResizeObserver(size):null; ro&&ro.observe(q('.view'));
  cancelAnimationFrame(raf); last=0; loop();
}
function how(){ howTo('ぴたり駅長',`電車がホームへ入ります。<b>ブレーキ</b>を押している間だけ、おそくなります。<br>
  止まったとき、窓の<b>赤い線</b>が<b>緑の枠</b>に入っていれば、その枠の数字があんこになります。奥の枠ほど大きく、せまくなります。<br>
  枠の外で止まるか、ホームを通りこすと0です。走る速さと枠の場所は、毎回変わります。<br>
  あんこを多く入れるほど、枠が長くなります。もらえる数字は同じです。`); }
function best(){ const v=TI.S.rec?.[ID]?.cm; q('[data-best]').textContent=v==null?'':v+'cm'; q('[data-bw]').style.visibility=v==null?'hidden':''; }
function setBest(v){ TI.S.rec=TI.S.rec||{}; const r=TI.S.rec[ID]=TI.S.rec[ID]||{}; if(r.cm!=null&&v>=r.cm) return false; r.cm=v; TI.save(); return true; }
function ui(){ crs.ctl.style.display=busy?'none':''; q('.brk').hidden=!busy; }
function next(){ ended=false; res=null; q('.card11')?.remove(); g=S.make(); }
function size(){ const c=st&&q('canvas'); if(!c) return; const v=q('.view'), k=Math.min(2.5,window.devicePixelRatio||1); W=v.clientWidth; H=v.clientHeight; q('[data-say]').style.top=H<350?'36%':''; const w=Math.round(W*k), hh=Math.round(H*k); if(c.width!==w||c.height!==hh){ c.width=w; c.height=hh; } c.getContext('2d')?.setTransform(k,0,0,k,0,0); }
function press(b){ if(!st||hold===(b&&busy)) return; hold=b&&busy; q('[data-brk]')?.classList.toggle('dn',hold); }
const up=()=>press(false);
function start(){
  if(busy||!(crs.get()>0)) return;
  const v=crs.take(); if(!TI.begin(ID,v)){ crs.after(v); say('あんこが足りないよ'); return; }
  if(ended) next(); bet=v; crs.settle(); busy=true; hold=false; crs.lock(true); t0=Date.now(); clack=0; squeal=0; ui(); say('');
  const n=rec(ID,'n2'); setRec(ID,'n2',n+1); q('[data-tip]').hidden=n>=3; q('[data-tip]').style.display=n>=3?'none':'';
  Snd.tone(1180,.16,'square',.04); Snd.tone(1180,.4,'square',.04,.2);
}
function loop(){ if(!st||!st.isConnected) return; const now=clock(), dt=last?Math.min(.05,(now-last)/1000):0; last=now;
  if(busy&&g){ S.step(g,dt,hold);
    const j=Math.floor(g.x/6); if(j>clack){ clack=j; Snd.tone(150,.05,'triangle',.07); Snd.tone(130,.05,'triangle',.06,Math.min(.16,1.1/Math.max(4,g.v))); } // つなぎ目の音。おそくなるほど間があく
    if(hold&&g.v>.4&&g.t>squeal){ squeal=g.t+.09; Snd.tone(1500+g.v*70,.1,'triangle',.006+g.v*.0007); }
    if(g.over) end(); }
  else if(ended&&g&&res&&res.past&&g.v>0){ g.v=Math.max(0,g.v-7*dt); g.x+=g.v*dt; } // 通りこしたあとは、駅の先まで走って止まる（答えはもう決まっている）
  if(W>0&&H>0){ const c=q('canvas').getContext('2d'); if(c) S11View(c,W,H,g,{half:half(),num:S.NUM,img,now:now/1000,res}); }
  raf=requestAnimationFrame(loop); }
function end(){
  res=S.judge(g,bet); const pay=res.pay, me=st, run=g; hold=false;
  if(pay){ TI.S.pend.res={pay}; TI.save(); } const nb=pay>0&&setBest(Math.abs(res.cm));
  TI.finish(ID,bet,pay,{skill:pay>=bet,sec:Math.round((Date.now()-t0)/1000)});
  busy=false; ended=true; q('[data-brk]').classList.remove('dn'); ui(); best(); crs.lock(false);
  if(pay){ if(res.k===2) Snd.big(); else Snd.win(); } else Snd.lose();
  setTimeout(()=>{ if(st!==me||g!==run||!ended) return; const cm=Math.abs(res.cm);
    q('.view').appendChild(h(`<div class="card11"><b>${fmt(pay)}</b><small>${res.past?'ホームを通りこした':pay?(cm?`まん中から ${cm}cm`:'まん中ぴったり'):res.cm>0?`${S.NUM[res.near]}の枠を ${dist(res.out)}行きすぎた`:`${S.NUM[res.near]}の枠まで あと${dist(res.out)}`}</small>${nb?'<em>さいこう更新</em>':''}</div>`)); },350);
}
const dist=cm=>cm>=100?(cm/100).toFixed(1)+'m':Math.max(1,cm)+'cm';
addEventListener('pointerup',up); addEventListener('pointercancel',up); addEventListener('blur',up);
TI.add({id:ID,no:'S11',area:'S',name:'ぴたり駅長',img:'t03',sec:10,kind:'skill',prices:[100,200,300,400],maxPay:S.NUM[2],
  mount(s){ st=s; busy=false; render(); },
  unmount(){ cancelAnimationFrame(raf); ro&&ro.disconnect(); ro=null; busy=false; hold=false; g=null; st=null; },
  busy:()=>busy,
  dev:()=>({S,get g(){return g;},get phase(){return busy?'play':'idle';},get res(){return res;}}),
});
})();
