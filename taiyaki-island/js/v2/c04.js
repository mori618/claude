/* C04 たい焼きハイ＆ロー（2026-12-28 作り直し、2027-01-02 森さん「案1」でチップの山を置いて決める形に）
   札は数字の高さに置く（Aが下、Kが上）。次の札は前の札と同じ高さに伏せて出て、上がるか下がるかで答えがわかる。
   下にあるチップの山を指で持ち、「受け取る」の皿か「上」「下」に置くと決まる。ほかの所で離すと元に戻る。
   倍率・引き方・上限は logic/v2c.js の HL のまま */
(function(){
const HL=V2C.HL, SE=CT.SE;
v2css('c04Css',`
.c04{position:relative}
.c04 .sky{position:relative;width:100%;flex:1;min-height:250px;overflow:hidden;touch-action:none}
.c04 .sky .card{position:absolute;left:0;top:0;--w:var(--cw);margin:0;will-change:transform}
.c04 .sky .card.old{filter:brightness(.6)}
.c04 .sky .card.won{box-shadow:0 0 0 3px var(--gold),0 4px 8px rgba(0,0,0,.45)}
.c04 .sky .card.trem{animation:hlTrem .16s linear infinite}
@keyframes hlTrem{0%,100%{rotate:-2.5deg}50%{rotate:2.5deg}}
.c04 .sky .side{position:absolute;left:0;right:0;pointer-events:none;background:#ffd23f;opacity:0}
.c04 .sky .side.on{opacity:.2;transition:opacity .12s}
.c04 .sky .side.ok{opacity:.85}.c04 .sky .side.ng{background:#c01c34;opacity:.9}
.c04 .sky .cry{position:absolute;pointer-events:none}
.c04 .sky .hlMark{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.c04 .sky .hlMark *{fill:none;stroke:#fff;stroke-width:13;stroke-linecap:round}
.c04 .sky .ln{position:absolute;left:0;right:0;height:2px;margin-top:-1px;background:#ffffff66;pointer-events:none}
.c04 .sky .ctSpot{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
/* 置く所。左が受け取る皿、右が上と下 */
.c04 .plcs{position:absolute;left:2px;right:2px;bottom:2px;display:grid;grid-template:1fr 1fr/1fr 1.12fr;gap:7px}
.c04 .plc{border:2px dashed #ffffffb0;border-radius:14px;background:#0a3a2490;color:#fff;font-family:"Dela Gothic One";font-size:17px;line-height:1.1;display:flex;align-items:center;justify-content:center;gap:8px;padding:0;white-space:nowrap;touch-action:none;transition:opacity .12s}
.c04 .plc b{font-weight:400;color:var(--gold);font-size:18px}
.c04 .plc.take{grid-row:1/3;border:3px solid var(--gold);background:#3a2408;color:var(--gold);font-size:22px;flex-direction:column}
.c04 .plc.take::after{content:"";width:48px;height:48px;border-radius:50%;border:2px dashed var(--gold);opacity:.6}
.c04 .plc:disabled{opacity:.35}
.c04 .plc.on{border:4px solid var(--gold);background:#8a6a10}
.c04 .plc.set>*,.c04 .plc.set::after{visibility:hidden}
.c04 .plc.ng>*{visibility:visible;color:#fff;font-size:24px}
.c04 .plc.ng{border:3px solid #ff8a8a;background:#c01c34}
.c04 .plcs.done .plc:not(.set){opacity:.25}
/* 手に持つチップの山 */
.c04 .hold{position:absolute;left:0;top:0;z-index:6;width:0;height:0;touch-action:none;cursor:grab}
.c04 .hold::before{content:"";position:absolute;left:-100px;top:-38px;width:200px;height:68px}
.c04 .hold.pad::before{left:-72px;width:144px}
.c04 .hold .in{position:absolute;display:flex;align-items:center;gap:10px;transform:translate(-50%,-50%);transition:transform .12s ease-out;pointer-events:none}
.c04 .hold.up .in{transform:translate(-50%,calc(-50% - 34px)) scale(1.14)}
.c04 .hold .bcPile{width:42px;height:42px}.c04 .hold .bcPile .bcChip{--c:42px}
.c04 .hold b{font-family:"Dela Gothic One";font-weight:400;font-size:28px;line-height:1;color:#fff;white-space:nowrap;text-shadow:0 2px 0 #0008}
.c04 .hold.up b{display:none}
.c04 .hold.won b{color:var(--gold)}
.c04 .hold.pad b{font-size:22px}
.c04 .hold.dish .in{flex-direction:column;gap:8px}.c04 .hold.dish b{font-size:22px}
@media (max-width:340px){.c04 .plc{font-size:15px;gap:5px}.c04 .plc b{font-size:15px}.c04 .plc.take{font-size:19px}.c04 .hold.pad b{font-size:19px}}
`);
let g, tip=0, hold=null;
const sky=()=>g.q('[data-sky]');
const dim=()=>{ const r=sky().getBoundingClientRect(), P=Math.round(Math.min(124,Math.max(96,r.height*.32))), H=r.height-P-6, w=Math.min(r.width*.19,H*.27), c=w*1.42; sky().style.setProperty('--cw',w+'px'); return {W:r.width,H,P,w,c,top:v=>4+(H-c-8)*(13-v)/12,x:i=>6+i*(r.width-w-12)/3}; };
const put=(e,x,y)=>{ e._x=x; e._y=y; e.style.transform=`translate(${x}px,${y}px)`; };
// 当たりは○、外れは×。札のうしろに大きく出す（札の数字は隠さない）
const MARK={ok:'<circle cx="50" cy="50" r="43"/>',ng:'<path d="M9 9L91 91M91 9L9 91"/>'};
function mark(k,x,y,D){ const s=D.c*1.5, X=Math.max(2,Math.min(D.W-s-2,x-s/2)), Y=Math.max(6,Math.min(D.H-s-6,y-s/2)), e=h(`<svg class="hlMark" viewBox="0 0 100 100" style="width:${s}px;height:${s}px;left:${X}px;top:${Y}px">${MARK[k]}</svg>`);
  return e; }
/* ===== チップの山。下で待っていて、指で持って置く ===== */
function makeHold(v){
  const M=g.q('.machine'), e=h('<div class="hold"><div class="in"><span></span><b></b></div></div>'), b=e.querySelector('b'); let x=0, y=0, tk=0, val=-1, beat=0;
  const at=el=>{ const r=el.getBoundingClientRect(), m=M.getBoundingClientRect(); return [r.left+r.width/2-m.left,r.top+r.height/2-m.top]; };
  const pos=(a,c)=>{ x=a; y=c; e.style.transform=`translate(${a}px,${c}px)`; };
  const H={ e, drag:false, over:null,
    at, pos, rest:()=>{ const [a,c]=at(g.q('[data-ctl]')); return [a,c+4]; },
    chips(n){ const p=CT.pileEl(n,5); e.querySelector('span').replaceChildren(p); },
    set(n,ms=0){ const a=val, t0=performance.now(); val=n; H.chips(n||1); if(!ms||a<0){ b.textContent=fmt(Math.floor(n)); return; } const f=()=>{ if(val!==n||!e.isConnected) return; const k=Math.min(1,(performance.now()-t0)/ms); b.textContent=fmt(Math.floor(a+(n-a)*k)); k<1&&requestAnimationFrame(f); }; f(); b.animate([{transform:'none'},{transform:'scale(1.2)',offset:.35},{transform:'scale(1.2)',offset:.7},{transform:'none'}],{duration:ms+120,easing:'ease-out'}); },
    // 山を動かす。指でつかむと止まる
    go(to,ms){ const t=++tk, x0=x, y0=y, t0=performance.now(), lift=Math.min(26,Math.hypot(to[0]-x0,to[1]-y0)*.2); return new Promise(r=>{ (function s(){ if(t!==tk||!e.isConnected) return r(false); const k=Math.min(1,(performance.now()-t0)/(g.quick?ms*.4:ms)), q=1-Math.pow(1-k,2.2); pos(x0+(to[0]-x0)*q,y0+(to[1]-y0)*q-Math.sin(k*Math.PI)*lift); k<1?requestAnimationFrame(s):r(true); })(); }); },
    look(c){ e.classList.toggle('pad',c==='pad'); e.classList.toggle('dish',c==='dish'); },
    thud(){ SE.chip(); Snd.tone(92,.13,'sine',.26); e.querySelector('span').animate([{transform:'scale(1.25,.8)'},{transform:'scale(.94,1.1)',offset:.5},{transform:'none'}],{duration:190}); },
    // 外れ: 山がくずれて落ちる
    burst(){ [...e.querySelectorAll('.bcChip')].forEach((c,i)=>c.animate([{transform:'none',opacity:1},{transform:`translate(${(i-2)*26+(i%2?9:-9)}px,${-34-i*7}px) rotate(${(i-2)*70}deg)`,opacity:1,offset:.35},{transform:`translate(${(i-2)*44}px,90px) rotate(${(i-2)*190}deg)`,opacity:0}],{duration:520,easing:'ease-in',fill:'forwards'})); },
    remove(){ H.stop(); tk++; e.remove(); },
    stop(){ clearInterval(beat); beat=0; H.drag=false; H.over=null; e.classList.remove('up'); },
    // 持っている間は心臓の音。続ける方の上では速くなる
    pulse(ms){ clearInterval(beat); beat=ms?setInterval(()=>{ if(!e.isConnected) return H.stop(); SE.beat(); },ms):0; },
  };
  let px=0, py=0, sx=0, sy=0;
  e.onpointerdown=v=>{ if(!g.asking||H.drag) return; v.preventDefault(); Snd.init(); tk++; H.drag=true; H.moved=false; sx=v.clientX; sy=v.clientY; const o=e.querySelector('span').getBoundingClientRect(), m=M.getBoundingClientRect(); px=m.left; py=m.top; try{ e.setPointerCapture(v.pointerId); }catch(_){} e.classList.add('up'); H.look(''); pos(sx-px,sy-py); // 山を指の真上へ寄せる
    e.firstChild.animate([{translate:`${o.left+o.width/2-sx}px ${o.top+o.height/2-sy+34}px`},{translate:'none'}],{duration:110,easing:'ease-out'}); CT.noise(.03,3600,.35,2); SE.beat(); H.pulse(640); H.onmove&&H.onmove(); };
  e.onpointermove=v=>{ if(!H.drag) return; if(Math.hypot(v.clientX-sx,v.clientY-sy)>12) H.moved=true; pos(v.clientX-px,v.clientY-py); H.onmove&&H.onmove(); };
  e.onpointerup=e.onpointercancel=v=>{ if(!H.drag) return; const o=v.type==='pointerup'?H.over:null; H.stop(); H.ondrop&&H.ondrop(o); };
  H.point=()=>{ const m=M.getBoundingClientRect(); return [m.left+x,m.top+y-34]; }; // 持ち上げた山の真ん中
  M.appendChild(e); H.set(v); return H;
}
const SPAN=9; // これより札が残っている側に賭けたら、ためずにすぐ見せる
g=CT.table({id:'C04',name:'たい焼きハイ＆ロー',img:'t30',sec:12,maxPay:'100倍',ride:0,lose:'own',mid:.36,go:'配る',
  how:`次の札が、いまの札より<b>上</b>か<b>下</b>かを当てます。いちばん下がA、いちばん上がK。同じ数は出ません。<br><br>下のチップの山を指で動かして、「上」か「下」に置きます。当たると、そこに出ている額に増えます。札の少ない側ほど大きく増えます。外れると0。<br><br>当たったあとは、「受け取る」に置けばその額をもらえます。置く所をタップしても選べます。ほかの所で指を離すと、山は元に戻ります。<br><br>10勝するか、最初の額の100倍の手前まで来たら、そこで受け取りです。1回に賭けられるのは${fmt(10000)}まで。1あんこ未満は切り捨てです。`,
  scene:()=>`<div class="sky" data-sky><button class="ctSpot" data-s="x"></button></div>`,
  idle(g){ hold&&hold.remove(); hold=null; const s=sky(), sp=g.spot('x'); s.innerHTML=''; sp.hidden=false; sp.style.cssText=''; s.appendChild(sp); },
  leave(){ hold&&hold.remove(); hold=null; },
  // 受け取ったときは、皿の上の山がそのまま手持ちへ飛ぶ
  pile(g,e,n){ if(hold){ if(!n){ hold.remove(); hold=null; sky().querySelector('.plc.take.set')?.classList.remove('set'); } return; } e.innerHTML=''; if(n>0) e.append(CT.pileEl(n),h(`<b>${fmt(n)}</b>`)); },
  async round(g,bet){
    const S=sky(), sp=g.spot('x'), D=dim(); let base=HL.base(), cur=bet, wins=0, big=false;
    g.hold(bet); // 選ぶ前に離れたら、賭けた分はそのまま戻る
    const mk=(v,back)=>{ const e=cardEl(back?null:{s:ri(4),r:v},{back}); S.appendChild(e); return e; };
    const zone=h('<div class="side"></div>'), ln=h('<div class="ln"></div>'); S.append(zone,ln);
    const box=h(`<div class="plcs" style="height:${D.P}px"><button class="plc take" data-a="0" disabled><span>受け取る</span></button><button class="plc" data-a="1" disabled><span>上 ▲</span><b></b></button><button class="plc" data-a="-1" disabled><span>下 ▼</span><b></b></button></div>`), plc=v=>box.querySelector(`[data-a="${v}"]`), all=[...box.children];
    const mid=v=>D.top(v)+D.c/2, line=v=>{ ln.style.top=mid(v)+'px'; };
    const shade=d=>{ zone.classList.toggle('on',!!d); if(d>0){ zone.style.top='0'; zone.style.height=mid(base)+'px'; } else if(d<0){ zone.style.top=mid(base)+'px'; zone.style.height=D.H-mid(base)+'px'; } };
    if(!await g.wait(200)) return; g.q('[data-ctl]').innerHTML=''; const from=sp.getBoundingClientRect(); S.appendChild(box);
    const m0=g.q('.machine').getBoundingClientRect(), T=hold=makeHold(bet); T.pos(from.left+from.width/2-m0.left,from.top+from.height/2-m0.top); sp.hidden=true; T.go(T.rest(),230);
    let chain=[mk(base)], next=null; put(chain[0],D.x(1),D.top(base)); line(base); g.from(chain[0],null,150);
    const deal=()=>{ next=mk(0,true); put(next,D.x(2),D.top(base)); const e=next, x=e._x, y=e._y; e.animate([{transform:`translate(${D.W+10}px,${y}px)`},{transform:`translate(${x}px,${y}px)`}],{duration:150,easing:'ease-out'}); SE.card(); };
    // 置く所を更新して、選ばれるのを待つ。山はその間いつでも持てる
    const sub=d=>fmt(Math.floor(HL.next(cur,base,d))), info=()=>g.msg(tip<2?'チップを置いた方に決まる':wins?'外れると 0':'');
    const ask=(u,d)=>{ const l=[{v:0,off:!wins},{v:1,off:!u},{v:-1,off:!d}]; l.forEach(b=>{ plc(b.v).disabled=b.off; if(b.v) plc(b.v).querySelector('b').textContent=b.off?(u||d?'—':''):sub(b.v); }); const p=g.acts(l,true); T.drag?T.onmove():info(); return p; };
    T.onmove=()=>{ let o=null; if(T.drag&&T.moved){ // 動かしていないうちは、どこにも乗らない
        const [x,y]=T.point(); o=all.find(b=>{ const r=b.getBoundingClientRect(); return !b.disabled&&x>r.left-5&&x<r.right+5&&y>r.top-4&&y<r.bottom+4; })||null; }
      if(o===T.over) return; T.over=o; all.forEach(b=>b.classList.toggle('on',b===o)); const v=o?+o.dataset.a:null; shade(v||0); next&&next.classList.toggle('trem',!!v);
      if(o) CT.noise(.025,v?2600:4200,.3,2); T.pulse(!T.drag?0:v===0?0:v?360:640); v?g.msg(`当たれば ${sub(v)}　外れると 0`):v===0?g.msg(`受け取ると ${fmt(Math.floor(cur))}`):info(); };
    const clean=()=>{ all.forEach(b=>b.classList.remove('on')); next&&next.classList.remove('trem'); };
    T.ondrop=o=>{ clean(); if(o&&g.choose(+o.dataset.a)) return; shade(0); info(); T.go(T.rest(),170); };
    all.forEach(b=>{ let d=null; b.onpointerdown=e=>{ d=T.drag?null:[e.clientX,e.clientY]; }; b.onpointerleave=b.onpointercancel=()=>{ d=null; };
      b.onpointerup=e=>{ const ok=d&&!b.disabled&&!T.drag&&Math.hypot(e.clientX-d[0],e.clientY-d[1])<14; d=null; const v=+b.dataset.a; if(ok&&(v===0||g.rested())) g.choose(v); }; });
    // 置く。皿か、上・下の枠の真ん中へ
    const place=async v=>{ const b=plc(v); T.stop(); clean(); g.msg(v?`当たれば ${sub(v)}　外れると 0`:''); box.classList.add('done'); T.look(v?'pad':'dish'); b.classList.add('set'); const to=T.at(b); if(!v) to[1]-=2; const far=Math.hypot(to[0]-T.at(T.e)[0],to[1]-T.at(T.e)[1]); await T.go(to,far>70?170:80); if(!S.isConnected) return false; T.thud(); return true; };
    const lift=()=>{ box.classList.remove('done'); all.forEach(b=>b.classList.remove('set','ng')); };
    if(!await g.wait(120)) return; deal();
    let got=null;
    for(;;){
      const up=HL.can(cur,base,1,bet), dn=HL.can(cur,base,-1,bet);
      if(wins>=HL.MAXW||(!up&&!dn)){ g.msg(wins>=HL.MAXW?'10勝！ ここで受け取り':'100倍の手前。ここで受け取り',true); if(!await g.wait(500)) return; next.remove(); break; }
      const dir=await ask(up,dn); if(!S.isConnected) return;
      if(dir===0){ shade(0); ln.hidden=true; next.remove(); break; }
      tip++; shade(dir);
      // 次の札は動かす前に決めて保存する
      const v=HL.draw(base), ok=HL.hit(base,v,dir), n=HL.n(base,dir), to=ok?HL.next(cur,base,dir):0; g.hold(to); if(!await place(dir)) return;
      const e=next, hot=n<=4||cur>=bet*4, ms=n>=SPAN&&!hot?130:hot?950:430, sy=e._y, ty=D.top(v), amp=Math.min(D.H*.11,30), W=hot?2.5:1.5;
      let bt=0;
      // 同じ高さのまわりで揺れてから、答えの高さへ動く
      if(!await g.run(ms,k=>{ const c=D.top(base), a=Math.sin(k*Math.PI*2*W)*amp*Math.min(1,k*2.2)*(1-Math.max(0,k-.86)/.14); put(e,e._x,sy+(c-sy)*Math.min(1,k*3)+a*(dir>0?-1:1)); if(hot&&k*3.2>=bt){ bt++; SE.beat(); } })) return;
      const y1=e._y, dist=Math.abs(ty-y1); SE.card();
      if(!await g.run(hot?330:Math.min(230,110+dist*.5),k=>put(e,e._x,y1+(ty-y1)*(1-Math.pow(1-k,2.4))))) return;
      const f=cardEl({s:ri(4),r:v}); put(f,e._x,ty); const m=mark(ok?'ok':'ng',e._x+D.w/2,ty+D.c/2,D), hi=v>base; S.insertBefore(m,ln); m.animate([{transform:ok?'scale(.5)':'scale(1.5)',opacity:0},{transform:ok?'scale(1.12)':'scale(.94)',opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:170,easing:'ease-out'}); e.replaceWith(f);
      zone.style.top=hi?'0':mid(base)+'px'; zone.style.height=(hi?mid(base):D.H-mid(base))+'px'; zone.classList.add(ok?'ok':'ng'); f.animate([{transform:`translate(${e._x}px,${ty}px) rotateY(80deg)`},{transform:`translate(${e._x}px,${ty}px)`}],{duration:120}); SE.turn(); next=f; g.msg('');
      if(!ok){ // ブブーと鳴って画面がゆれ、山がくずれて0になる
        Snd.tone(155,.13,'square',.07); Snd.tone(155,.3,'square',.07,.17); shake(); const P=plc(dir), z=h('<b>0</b>'); P.classList.add('ng'); P.replaceChildren(z); T.burst(); T.e.querySelector('b').hidden=true; z.animate([{transform:'translateY(-16px)'},{transform:'none'}],{duration:150,easing:'ease-in'});
        const cry=h(`<img class="cry" src="${IMG('t15')}">`), cw=Math.min(D.W*.25,D.H*.34); Object.assign(cry.style,{width:cw+'px',left:D.W-cw-4+'px',top:Math.max(0,Math.min(D.H-cw,ty+D.c/2-cw/2))+'px'}); S.appendChild(cry); cry.animate([{transform:`translateY(${-D.H}px)`},{transform:'none',offset:.6},{transform:'translateY(-10px) rotate(-5deg)',offset:.78},{transform:'none'}],{duration:420,easing:'ease-in'});
        f.animate([0,-9,8,-6,4,0].map(a=>({transform:`translate(${e._x+a}px,${ty}px)`})),{duration:300}); if(!await g.wait(620)) return; return {pay:0,said:wins?`${wins}勝で終わり`:'はずれ',gone:true}; }
      cur=to; wins++; f.classList.add('won'); T.e.classList.add('won'); T.set(cur,300); Snd.tone(420+wins*70,.09,'triangle',.09); Snd.tone(630+wins*105,.12,'triangle',.07,.07);
      // 祝い方は、いまの額が最初の何倍かで大きくなる。いちばん派手なのは10倍をこえた1回だけ
      const x10=cur>=bet*10&&!big; if(x10) big=true; CT.cheer(x10?10:cur>=bet*3?3:1,f); f.animate([{transform:`translate(${e._x}px,${ty}px)`},{transform:`translate(${e._x}px,${ty}px) scale(1.18)`,offset:.35},{transform:`translate(${e._x}px,${ty}px)`}],{duration:260,delay:100});
      // 当たった瞬間から受け取れる。上と下は次の札が来てから
      base=v; const last=wins>=HL.MAXW||!(HL.can(cur,v,1,bet)||HL.can(cur,v,-1,bet)), early=last?new Promise(()=>{}):ask(false,false); g.data.skip=true; got=null; early.then(a=>got=a); if(!last) plc(0).parentNode.classList.remove('done');
      const on=await Promise.race([g.wait(430),early.then(()=>S.isConnected)]); if(!on) return; zone.classList.remove('on','ok'); m.remove(); if(got===0){ f.classList.remove('won'); ln.hidden=true; break; }
      // 列を左へ送り、当たった札が次の「いまの札」になる。山は手元へ戻る
      lift(); if(!T.drag){ T.look(''); T.go(T.rest(),200); }
      chain.push(f); const L=chain.slice(-3); if(chain.length>2){ L.forEach((c,i)=>{ const tx=D.x(i-(L.length-2)), a=c._x; c.animate([{transform:`translate(${a}px,${c._y}px)`},{transform:`translate(${tx}px,${c._y}px)`}],{duration:130,easing:'ease-out'}); put(c,tx,c._y); }); chain.slice(0,-3).forEach(c=>c.remove()); }
      else { L.forEach((c,i)=>{ const tx=D.x(i), a=c._x; c.animate([{transform:`translate(${a}px,${c._y}px)`},{transform:`translate(${tx}px,${c._y}px)`}],{duration:130,easing:'ease-out'}); put(c,tx,c._y); }); }
      chain.forEach(c=>{ c.classList.remove('won'); c.classList.toggle('old',c!==f); }); line(base); if(!await g.wait(90)) return; if(got===0){ ln.hidden=true; break; } g.data.skip=false; deal();
    }
    // 皿に置いて受け取る
    g.data.skip=false; g.end(); lift(); plc(0).disabled=false; plc(0).classList.add('on'); if(!await place(0)) return; plc(0).classList.add('on');
    const p=Math.floor(cur), c=plc(0).getBoundingClientRect(), s=S.getBoundingClientRect(); sp.hidden=false; sp.style.cssText=`visibility:hidden;left:${c.left+c.width/2-s.left}px;top:${c.top+c.height/2-s.top}px`; S.appendChild(sp);
    return {pay:p,said:`${wins}勝で受け取り`,piled:true};
  }});
})();
