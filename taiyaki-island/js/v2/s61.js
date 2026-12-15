/* S61 カーブボウル（統合仕様書2.3 第03章）
   楽しさ：指でなぞった曲がり方で球が曲がる。一直線に並ばない3本の札を、1球のカーブで全部倒す。
   なぞった線は「始点・中間・終点」を通る放物線にまとめ、終点の向きのまま直進する。料金で投げ直し0・1・2・3回（同じ配置、前の軌跡が残る）。 */
(function(){
const RETRY=[0,1,2,3], BR=3.2, PW=4.2, VW=6; // VW は見た目のピンの幅（当たり判定は BR+PW/2 で、見た目より少し広い）
v2css('s61Css',`
.s61 .paper{background:radial-gradient(ellipse at 50% -10%,#7a3aaa 0,transparent 55%),repeating-linear-gradient(90deg,transparent 0 18px,#ff4fd81c 18px 20px),linear-gradient(180deg,#2a1a4a,#1a1030)!important}
.s61 .arw{fill:#b8783a;opacity:.7}.s61 .foul{stroke:#c8102e;stroke-width:.6}
.s61 .stage{display:flex;align-items:center;justify-content:center;padding:2px 6px 14px;touch-action:none}
.s61 svg{height:min(100%,calc(94cqw/.62));aspect-ratio:.62;max-width:94cqw;touch-action:none;overflow:visible}
.s61 .lane{fill:url(#s61wood);stroke:#ffd23f;stroke-width:.8}
.s61 .gut{fill:#14101e}
.s61 .ghost{fill:none;stroke:#ffffff55;stroke-width:1;stroke-dasharray:2 2}
.s61 .ink{fill:none;stroke:#ff9e1b;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round;opacity:.9}
.s61 .fit{fill:none;stroke:#ffd23f;stroke-width:.8;stroke-dasharray:1.5 1.5}
.s61 .path{fill:none;stroke:#fff6c8;stroke-width:2.2;stroke-linecap:round;opacity:.6;filter:drop-shadow(0 0 2px #ffd23f)}
.s61 .pin rect{fill:#fff;stroke:#6d0a1e;stroke-width:.6}
.s61 .pin .st{fill:#c8a878}
.s61 .pin.lit .st{fill:#ffd23f;filter:drop-shadow(0 0 2px #ffd23f)}
.s61 .pin{transition:transform .5s cubic-bezier(.3,1.2,.5,1),opacity .5s}
.s61 .ball{fill:url(#s61ball);stroke:#3a1a00;stroke-width:.5}
.s61 .tries{fill:#ffe9d6;font-size:4px;font-weight:800}
`);
const qb=(P0,C,P2,t)=>({x:(1-t)*(1-t)*P0.x+2*(1-t)*t*C.x+t*t*P2.x,y:(1-t)*(1-t)*P0.y+2*(1-t)*t*C.y+t*t*P2.y});
const L={x0:6,x1:56,y0:4,y1:92}; // レーン（viewBox 62×100）
function course(P0,C,P2){ // 放物線のあと、終点の向きで直進。点列を返す
  const pts=[]; for(let i=0;i<=40;i++) pts.push(qb(P0,C,P2,i/40));
  let dx=P2.x-C.x, dy=P2.y-C.y; const l=Math.hypot(dx,dy)||1; dx/=l; dy/=l;
  let p={...P2}; for(let i=0;i<120;i++){ p={x:p.x+dx*1.2,y:p.y+dy*1.2}; pts.push(p); if(p.y<L.y0-6||p.x<L.x0-2||p.x>L.x1+2) break; }
  return pts;
}
const segD=(p,a,b)=>{ const vx=b.x-a.x, vy=b.y-a.y, w=((p.x-a.x)*vx+(p.y-a.y)*vy)/(vx*vx+vy*vy||1), t=clamp(w,0,1); return Math.hypot(a.x+vx*t-p.x,a.y+vy*t-p.y); };
function hits(pts,pins){ return pins.map(pn=>{ for(let i=1;i<pts.length;i++){ if(pts[i].x<L.x0+BR-1||pts[i].x>L.x1-BR+1) return -1; if(segD(pn,pts[i-1],pts[i])<BR+PW/2) return i; } return -1; }); }
function makePins(P0){ // 解のある配置：ランダムな放物線＋直進の上から、一直線に並ばない3点を選ぶ
  for(;;){ const C={x:rand(L.x0-30,L.x1+30),y:rand(40,70)}, P2={x:rand(L.x0+8,L.x1-8),y:rand(34,52)};
    const pts=course(P0,C,P2).filter(p=>p.y<70&&p.y>10&&p.x>L.x0+6&&p.x<L.x1-6); if(pts.length<20) continue;
    const pick=[pts[ri(6)],pts[Math.floor(pts.length/2)+ri(4)-2],pts[pts.length-1-ri(4)]].map(p=>({x:p.x+rand(-1,1),y:p.y+rand(-1,1)}));
    const area=Math.abs((pick[1].x-pick[0].x)*(pick[2].y-pick[0].y)-(pick[2].x-pick[0].x)*(pick[1].y-pick[0].y))/2;
    const sep=Math.min(Math.hypot(pick[0].x-pick[1].x,pick[0].y-pick[1].y),Math.hypot(pick[1].x-pick[2].x,pick[1].y-pick[2].y));
    if(area>40&&sep>10&&hits(course(P0,C,P2),pick).every(i=>i>0)) return pick; }
}
smallMachine({id:'S61',no:'S61',name:'カーブボウル',img:'t30',btnImg:'t30',sec:24,prices:[50,100,150,200],
  note:(p,k)=>`投げ直し${RETRY[k]}回`,go:'はじめ',glow:'ピンの星',idleMsg:'投げ直しの回数を選んで はじめ',
  how:`手前の球から、<b>指でなぞった曲がり方</b>で球が転がります。なぞった線の始め・真ん中・終わりを通るカーブになり、終わりの向きのまままっすぐ進みます。<br>一直線に並んでいない<b>3本の札を1球で全部</b>倒せば成功。<br>料金で投げ直しが0・1・2・3回できます。投げ直しは同じ配置で、前の軌跡が点線で残ります。`,
  scene:()=>`<svg viewBox="0 0 62 100" data-sv><defs><linearGradient id="s61wood" x1="0" x2="1"><stop offset="0" stop-color="#d9a86a"/><stop offset=".5" stop-color="#f3cf8e"/><stop offset="1" stop-color="#d9a86a"/></linearGradient>
    <radialGradient id="s61ball" cx=".35" cy=".35"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#d97a0a"/></radialGradient></defs>
    <rect class="gut" x="1" y="0" width="60" height="100" rx="4"/><rect class="lane" x="${L.x0}" y="${L.y0}" width="${L.x1-L.x0}" height="${L.y1-L.y0}" rx="2"/>
    ${[0,1,2,3,4].map(i=>{ const x=L.x0+(L.x1-L.x0)*(i+1)/6, y=66+Math.abs(i-2)*2.2; return `<polygon class="arw" points="${x},${y-2.4} ${x+1.3},${y+1} ${x-1.3},${y+1}"/>`; }).join('')}<line class="foul" x1="${L.x0}" x2="${L.x1}" y1="79" y2="79"/>
    <g data-ghost></g><g data-pins></g><polyline class="path" data-path points=""/><polyline class="ink" data-ink points=""/><path class="fit" data-fit d=""/>
    <g data-ball><circle class="ball" r="${BR}"/></g><text class="tries" data-tries x="31" y="98" text-anchor="middle"></text></svg>`,
  idle(ctx){ ctx.hud(`投げ直し ${RETRY[ctx.idx]}回`); const P0={x:31,y:86}; if(!ctx.data.pins0) ctx.data.pins0=makePins(P0); drawPins(ctx,ctx.data.pins0); ballAt(ctx,P0); ['[data-path]','[data-ink]'].forEach(s=>ctx.q(s).setAttribute('points','')); ctx.q('[data-fit]').setAttribute('d',''); ctx.q('[data-ghost]').innerHTML=''; ctx.q('[data-tries]').textContent=''; },
  async play(ctx){
    const P0={x:31,y:86}, pins=makePins(P0), sv=ctx.q('[data-sv]'), q=ctx.q, total=RETRY[ctx.idx]+1; let best=0;
    q('[data-ghost]').innerHTML='';
    for(let k=0;k<total;k++){
      drawPins(ctx,pins); ballAt(ctx,P0); ['[data-path]','[data-ink]'].forEach(s=>q(s).setAttribute('points','')); q('[data-fit]').setAttribute('d','');
      q('[data-tries]').textContent=`${k+1}投目 / ${total}`;
      ctx.msg(total>1?`球からなぞって投げる（${k+1}/${total}）`:'球からなぞって投げる',true); ctx.btn('なぞって投げる',true);
      const stroke=await new Promise(res=>{ let pts=null;
        const P=e=>{ const r=sv.getBoundingClientRect(); return {x:(e.clientX-r.left)/r.width*62,y:(e.clientY-r.top)/r.height*100}; };
        sv.onpointerdown=e=>{ e.preventDefault(); sv.setPointerCapture?.(e.pointerId); pts=[{...P0}]; };
        sv.onpointermove=e=>{ if(!pts) return; const p=P(e); const l=pts[pts.length-1]; if(Math.hypot(p.x-l.x,p.y-l.y)>1){ pts.push(p); q('[data-ink]').setAttribute('points',pts.map(t=>`${t.x.toFixed(1)},${t.y.toFixed(1)}`).join(' ')); } };
        sv.onpointerup=sv.onpointercancel=()=>{ if(!pts) return; const p=pts; pts=null; if(p.length>=4&&p[p.length-1].y<P0.y-12){ sv.onpointerdown=sv.onpointermove=sv.onpointerup=sv.onpointercancel=null; res(p); } else { q('[data-ink]').setAttribute('points',''); ctx.say('上へなぞって',50,80); } };
        const iv=setInterval(()=>{ if(!ctx.alive()){ clearInterval(iv); res(null); } },300); ctx.data.iv=iv; });
      clearInterval(ctx.data.iv);
      if(!stroke) return {};
      // 弧長の真ん中を M として、M を通る放物線の制御点 C=2M-(P0+P2)/2
      let len=0; const acc=[0]; for(let i=1;i<stroke.length;i++){ len+=Math.hypot(stroke[i].x-stroke[i-1].x,stroke[i].y-stroke[i-1].y); acc.push(len); }
      const mi=acc.findIndex(a=>a>=len/2), M=stroke[mi], P2=stroke[stroke.length-1], C={x:2*M.x-(P0.x+P2.x)/2,y:2*M.y-(P0.y+P2.y)/2};
      q('[data-fit]').setAttribute('d',`M${P0.x} ${P0.y} Q${C.x.toFixed(1)} ${C.y.toFixed(1)} ${P2.x.toFixed(1)} ${P2.y.toFixed(1)}`);
      const pts=course(P0,C,P2), hit=hits(pts,pins);
      let end=pts.findIndex(p=>p.x<L.x0+BR-1||p.x>L.x1-BR+1); if(end<0) end=pts.length-1;
      Snd.tone(200,.15,'triangle',.06);
      const T=.9+end/90, tr=[]; let shown=0;
      const r=await ctx.frame(t=>{ const i=Math.min(end,Math.floor(t/T*end)); for(;shown<=i;shown++){ const p=pts[shown]; tr.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
          hit.forEach((h,j)=>{ if(h===shown) knock(ctx,j,pts[Math.max(0,shown-1)],p); }); }
        q('[data-path]').setAttribute('points',tr.join(' ')); ballAt(ctx,pts[i]); if(i>=end) return 1; });
      if(r==null) return {};
      const n=hit.filter(h=>h>0&&h<=end).length; best=Math.max(best,n);
      q('[data-ghost]').insertAdjacentHTML('beforeend',`<polyline class="ghost" points="${pts.slice(0,end+1).map(p=>`${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}"/>`);
      if(n===3){ ctx.pop('3本とも倒れた！',true); await ctx.wait(1000); return {ok:true,label:k===0?'一投目で':'',face:'t30'}; }
      ctx.pop(`${n}本`,false);
      if(!await ctx.wait(1000)) return {};
    }
    return {ok:false,face:'t14',failMsg:`${best}本まで`,tip:'なぞる線の「真ん中」がカーブのふくらみになります。最後の札の向きに、なぞり終わりを向けるのがこつです。'};
  },
});
function drawPins(ctx,pins){ ctx.q('[data-pins]').innerHTML=pins.map((p,j)=>`<g class="pin" data-pin="${j}" style="transform-box:fill-box;transform-origin:50% 100%"><g transform="translate(${p.x} ${p.y})"><rect x="${-VW/2}" y="-5.5" width="${VW}" height="11" rx="1.6"/><image href="${IMG(['t00','t02','t04'][j])}" x="${-VW/2+.3}" y="-3.4" width="${VW-.6}" height="5.4"/><polygon class="st" transform="translate(0 -1.6) scale(1.3)" points="0,-6.4 .8,-5 2.2,-5 1.1,-4.2 1.5,-2.8 0,-3.6 -1.5,-2.8 -1.1,-4.2 -2.2,-5 -.8,-5"/></g></g>`).join(''); }
function knock(ctx,j,a,b){ const g=ctx.q(`[data-pin="${j}"]`); if(!g||g.dataset.down) return; g.dataset.down=1; g.classList.add('lit');
  const ang=Math.atan2(b.y-a.y,b.x-a.x)*57.3+90; g.style.transform=`rotate(${ang>180?ang-360:ang}deg) translateY(-2px)`; setTimeout(()=>{ g.style.opacity=.45; },350); Snd.tone(900,.06,'square',.05); }
function ballAt(ctx,p){ ctx.q('[data-ball]').setAttribute('transform',`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`); }
})();
