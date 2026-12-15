/* S02 くるりん12（統合仕様書2.3 第03章）
   楽しさ：円盤の何区画に張るかで、当たりやすさを買う。3・6・9区画は25・50・75%で総払出200（銀400・金1,000）。全区画は必ず200。
   区画は自分でずらせる。どこに張っても確率は同じ。 */
(function(){
const FACES=['t00','t02','t04','t07','t08','t11','t13','t29','t30','t32','t36','t37'];
const N=12, SEG=360/N;
v2css('s02Css',`
.s02 .stage{display:flex;align-items:center;justify-content:center}
.s02 .wbox{position:relative;width:min(88cqw,calc(100cqh - 40px));aspect-ratio:1}
.s02 .wbox::before{content:"";position:absolute;left:50%;top:-2px;z-index:5;margin-left:-11px;border:11px solid transparent;border-top:18px solid #c8102e;filter:drop-shadow(0 2px 0 #6d0a1e)}
.s02 svg.wh{position:absolute;inset:0;width:100%;height:100%;transition:transform 3.4s cubic-bezier(.12,.62,.18,1)}
.s02 svg.lp{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.s02 svg.lp circle{fill:#5a2a06;transition:fill .2s}
.s02 svg.lp.run circle:nth-child(odd){animation:s02l .3s steps(1) infinite}
.s02 svg.lp.run circle:nth-child(even){animation:s02l .3s steps(1) infinite .15s}
@keyframes s02l{0%{fill:#ffd23f}50%{fill:#5a2a06}}
.s02 svg.lp.win circle{fill:#ffd23f;filter:drop-shadow(0 0 2px #ffd23f)}
.s02 svg.lp.lose circle{fill:#4a7aff}
.s02 .sec path{cursor:pointer}
.s02 .hub{position:absolute;left:50%;top:50%;width:26%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,#fff6c8,#ffb02a 70%,#c86a00);box-shadow:0 0 0 3px #6d0a1e;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:3;font-family:"Dela Gothic One";color:#6d0a1e;line-height:1.05;text-align:center}
.s02 .hub b{font-weight:400;font-size:clamp(16px,6cqw,26px)}.s02 .hub small{font-size:clamp(9px,2.6cqw,11px)}
`);
let start=0;
function wheel(){
  let p='', R=40, r=17, cx=50, cy=50;
  const pt=(a,rr)=>`${(cx+rr*Math.cos(a)).toFixed(2)},${(cy+rr*Math.sin(a)).toFixed(2)}`;
  for(let i=0;i<N;i++){
    const a0=(i*SEG-90-SEG/2)*Math.PI/180, a1=((i+1)*SEG-90-SEG/2)*Math.PI/180, am=(i*SEG-90)*Math.PI/180;
    p+=`<g class="sec" data-s="${i}"><path d="M${pt(a0,r)} L${pt(a0,R)} A${R} ${R} 0 0 1 ${pt(a1,R)} L${pt(a1,r)} A${r} ${r} 0 0 0 ${pt(a0,r)}" fill="${i%2?'#fff1d6':'#ffe2a0'}" stroke="#8a4b0f" stroke-width=".6"/>
      <image href="${IMG(FACES[i])}" x="${(cx+29*Math.cos(am)-6.5).toFixed(2)}" y="${(cy+29*Math.sin(am)-6.5).toFixed(2)}" width="13" height="13" transform="rotate(${i*SEG} ${(cx+29*Math.cos(am)).toFixed(2)} ${(cy+29*Math.sin(am)).toFixed(2)})"/></g>`;
  }
  // 張った区画の縁取り（3区画ずつ同じ縁）
  p+=`<path data-cov d="" fill="none" stroke="#c8102e" stroke-width="2.6" stroke-linejoin="round"/>`;
  return `<svg class="wh" data-wh viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="#8a4b0f"/><circle cx="50" cy="50" r="44" fill="#5a2a06"/>${p}</svg>`;
}
function lamps(){ let s=''; for(let i=0;i<24;i++){ const a=i*15*Math.PI/180; s+=`<circle cx="${(50+46.5*Math.cos(a)).toFixed(2)}" cy="${(50+46.5*Math.sin(a)).toFixed(2)}" r="1.7"/>`; } return `<svg class="lp" data-lp viewBox="0 0 100 100">${s}</svg>`; }
function cover(ctx){
  const n=(ctx.idx+1)*3, R=40.6, r=16.4, cx=50, cy=50;
  const pt=(a,rr)=>`${(cx+rr*Math.cos(a)).toFixed(2)},${(cy+rr*Math.sin(a)).toFixed(2)}`;
  if(n>=N){ ctx.q('[data-cov]').setAttribute('d',`M${cx-R},50 a${R},${R} 0 1,0 ${R*2},0 a${R},${R} 0 1,0 ${-R*2},0 M${cx-r},50 a${r},${r} 0 1,0 ${r*2},0 a${r},${r} 0 1,0 ${-r*2},0`); }
  else { let d=''; for(let g=0;g<n/3;g++){ const s=start+g*3, a0=(s*SEG-90-SEG/2)*Math.PI/180, a1=((s+3)*SEG-90-SEG/2)*Math.PI/180;
      d+=`M${pt(a0,r)} L${pt(a0,R)} A${R} ${R} 0 0 1 ${pt(a1,R)} L${pt(a1,r)} A${r} ${r} 0 0 0 ${pt(a0,r)} Z `; }
    ctx.q('[data-cov]').setAttribute('d',d); }
  ctx.q('[data-cov]').setAttribute('transform','');
  ctx.q('.hub').innerHTML=`<small>張る区画</small><b>${n}</b><small>${n>=N?'元返し':Math.round(n/N*100)+'%'}</small>`;
  ctx.hud(n>=N?'全区画　必ず200戻る':'区画をタップで ずらせる');
}
smallMachine({id:'S02',no:'S02',name:'くるりん12',img:'t11',sec:7,kind:'luck',prices:[50,100,150,200],fixed:[200,400,1000],even:{price:200,pay:200},
  note:(p,k)=>`${(k+1)*3}区画`,go:'まわす',glow:'外周のランプ',idleMsg:'張る区画を選んで まわす',
  how:`12の区画に分かれた円盤をまわし、上の矢印で止まった区画で決まります。<br>料金で<b>張る区画の数</b>が変わります。50で3区画（25%）、100で6区画（50%）、150で9区画（75%）。当たれば総払出200、銀なら400、金なら1,000。<br>200は全区画で、必ず200戻ります（元返し）。<br>区画をタップすると、張る場所をずらせます。どこに張っても当たりやすさは同じです。`,
  scene:()=>`<div class="wbox">${wheel()}${lamps()}<div class="hub"></div></div>`,
  idle(ctx){
    const wh=ctx.q('[data-wh]');
    if(!wh.onclick) wh.onclick=e=>{ const g=e.target.closest('[data-s]'); if(!g||ctx.data.lock) return; Snd.click();
      const n=(ctx.idx+1)*3; if(n>=N) return; const s=+g.dataset.s; start=(s-Math.floor(n/2)+N*2)%N; cover(ctx); };
    ctx.q('[data-lp]').setAttribute('class','lp'); cover(ctx);
  },
  async play(ctx){
    ctx.data.lock=true;
    const n=(ctx.idx+1)*3, hit=ri(N), cov=[...Array(n).keys()].map(k=>(start+k)%N), ok=cov.includes(hit);
    const wh=ctx.q('[data-wh]'), lp=ctx.q('[data-lp]');
    const cur=+(wh.dataset.r||0), target=cur+360*5+((360-(hit*SEG)-(cur%360))%360+360)%360+rand(-SEG*.35,SEG*.35);
    lp.setAttribute('class','lp run'); ctx.msg('くるりん…'); Snd.roll();
    wh.style.transform=`rotate(${target}deg)`; wh.dataset.r=target;
    let tk=0; await ctx.frame(t=>{ if(t-tk>.12){ tk=t; Snd.tick(); } if(t>=3.4) return 1; });
    if(!ctx.alive()) return {};
    lp.setAttribute('class','lp '+(ok?'win':'lose'));
    ctx.msg(ok?'当たり！':'はずれ',ok);
    if(!ok) Snd.lose();
    await ctx.wait(700);
    return {ok,label:ok&&n<N?`${n}区画が当たり`:'',face:ok?'t11':'t13',tip:ok?'':`止まったのは張っていない区画でした。張る区画を増やすと当たりやすくなりますが、1回の差額は小さくなります。`};
  },
});
})();
