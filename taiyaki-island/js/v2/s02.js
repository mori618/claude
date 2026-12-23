/* S02 くるりん（6色ルーレット、2026-12-23 森さん「6色ルーレットでいいじゃないか」）
   色を1つ選んで回す。止まった色が選んだ色なら当たり（1/6）。当たりは入れたあんこの5.2倍（銀10.4倍・金26倍）。 */
(function(){
const COLS=[['赤','#e8304a'],['青','#3a7ae8'],['黄','#ffd23f'],['緑','#2fa86c'],['紫','#8a4ad8'],['白','#f4efe6']];
const N=6, SEG=360/N;
v2css('s02Css',`
.s02 .stage{display:flex;align-items:center;justify-content:center}
.s02 .wbox{position:relative;width:min(88cqw,calc(100cqh - 40px));aspect-ratio:1}
.s02 .wbox::before{content:"";position:absolute;left:50%;top:-2px;z-index:5;margin-left:-11px;border:11px solid transparent;border-top:18px solid #c8102e;filter:drop-shadow(0 2px 0 #6d0a1e)}
.s02 svg.wh{position:absolute;inset:0;width:100%;height:100%;transition:transform 3.4s cubic-bezier(.12,.62,.18,1)}
.s02 .sec{cursor:pointer}
.s02 .sec text{font-family:"M PLUS Rounded 1c";font-weight:800;font-size:9px;fill:#1a0b2e;text-anchor:middle;dominant-baseline:middle;pointer-events:none}
.s02 .sec.on path{stroke:#fff;stroke-width:2.6;stroke-linejoin:round}
.s02 .sec.on{filter:drop-shadow(0 0 2px #1a0b2e)}
.s02 .hub{position:absolute;left:50%;top:50%;width:24%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:#fff6dc;box-shadow:0 0 0 3px #6d0a1e;display:flex;align-items:center;justify-content:center;font-family:"Dela Gothic One";font-size:clamp(16px,6cqw,24px);color:#1a0b2e}
`);
let pick=0;
function wheel(){
  let p=''; const R=44, cx=50, cy=50;
  const pt=(a,rr)=>`${(cx+rr*Math.cos(a)).toFixed(2)},${(cy+rr*Math.sin(a)).toFixed(2)}`;
  for(let i=0;i<N;i++){
    const a0=(i*SEG-90-SEG/2)*Math.PI/180, a1=((i+1)*SEG-90-SEG/2)*Math.PI/180, am=(i*SEG-90)*Math.PI/180;
    p+=`<g class="sec" data-s="${i}"><path d="M${cx},${cy} L${pt(a0,R)} A${R} ${R} 0 0 1 ${pt(a1,R)} Z" fill="${COLS[i][1]}" stroke="#6d0a1e" stroke-width=".8"/>
      <text x="${(cx+31*Math.cos(am)).toFixed(2)}" y="${(cy+31*Math.sin(am)).toFixed(2)}" transform="rotate(${i*SEG} ${(cx+31*Math.cos(am)).toFixed(2)} ${(cy+31*Math.sin(am)).toFixed(2)})">${COLS[i][0]}</text></g>`;
  }
  return `<svg class="wh" data-wh viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="#6d0a1e"/>${p}</svg>`;
}
function mark(ctx){
  ctx.q('[data-wh]').querySelectorAll('[data-s]').forEach(g=>{ const i=+g.dataset.s; g.classList.toggle('on',i===pick); if(i===pick) g.parentNode.appendChild(g); });
  ctx.q('.hub').textContent=COLS[pick][0];
  ctx.hud(`${COLS[pick][0]}に賭ける`);
}
smallMachine({id:'S02',no:'S02',name:'くるりん',img:'t11',sec:7,kind:'luck',prices:[50,100,150,200],fixed:[520,1040,2600],
  go:'まわす',glow:'',
  how:`6色のルーレットです。円盤の色を押して、賭ける色を1つ選びます。<br>まわして、上の矢印で止まった色が選んだ色なら当たりです（6回に1回）。<br>当たりは入れたあんこの5.2倍。たまに銀（10.4倍）や金（26倍）になります。`,
  scene:()=>`<div class="wbox">${wheel()}<div class="hub"></div></div>`,
  idle(ctx){
    const wh=ctx.q('[data-wh]');
    if(!wh.onclick) wh.onclick=e=>{ const g=e.target.closest('[data-s]'); if(!g||ctx.data.lock) return; Snd.click(); pick=+g.dataset.s; mark(ctx); };
    ctx.data.lock=false; mark(ctx);
  },
  async play(ctx){
    ctx.data.lock=true;
    const hit=ri(N), ok=hit===pick;
    const wh=ctx.q('[data-wh]');
    const cur=+(wh.dataset.r||0), target=cur+360*5+((360-(hit*SEG)-(cur%360))%360+360)%360+rand(-SEG*.35,SEG*.35);
    ctx.msg('くるりん…'); Snd.roll();
    wh.style.transform=`rotate(${target}deg)`; wh.dataset.r=target;
    let tk=0; await ctx.frame(t=>{ if(t-tk>.12){ tk=t; Snd.tick(); } if(t>=3.4) return 1; });
    if(!ctx.alive()) return {};
    ctx.msg(ok?'当たり！':`${COLS[hit][0]}で はずれ`,ok);
    if(!ok) Snd.lose();
    await ctx.wait(700);
    ctx.data.lock=false;
    return {ok,label:'',face:ok?'t11':'t13',tip:ok?'':`止まったのは${COLS[hit][0]}でした。どの色も当たりやすさは同じです。`};
  },
});
})();
