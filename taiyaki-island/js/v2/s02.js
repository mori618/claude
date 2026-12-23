/* S02 くるりん（6色ルーレット、2026-12-23 森さん）
   100入れるごとに選べる色が1つ増える（400で4色）。止まった色が選んだ色なら当たり。
   当たると報酬ルーレットが回り、止まった数のあんこがもらえる。たまに金のボーナスルーレットになる。
   入れたあんこの額で報酬の数は変わらない。報酬の平均は約575で、何色でも還元率は約96%。 */
(function(){
const COLS=[['赤','#e8304a'],['青','#3a7ae8'],['黄','#ffd23f'],['緑','#2fa86c'],['紫','#8a4ad8'],['白','#f4efe6']];
const N=6, SEG=360/N;
const RW={normal:{vals:[300,400,500,1000],w:[35,30,22,13]},gold:{vals:[500,1000,2000,3000],w:[40,30,20,10]},goldP:.15};
v2css('s02Css',`
.s02 .stage{display:flex;align-items:center;justify-content:center}
.s02 .wbox{position:relative;width:min(88cqw,calc(100cqh - 40px));aspect-ratio:1}
.s02 .wbox::before{content:"";position:absolute;left:50%;top:-2px;z-index:5;margin-left:-11px;border:11px solid transparent;border-top:18px solid #c8102e;filter:drop-shadow(0 2px 0 #6d0a1e)}
.s02 svg.wh{position:absolute;inset:0;width:100%;height:100%;transition:transform 3.4s cubic-bezier(.12,.62,.18,1)}
.s02 svg.rw{transition-duration:3s}
.s02 .sec{cursor:pointer}
.s02 .sec text{font-family:"M PLUS Rounded 1c";font-weight:800;font-size:9px;fill:#1a0b2e;text-anchor:middle;dominant-baseline:middle;pointer-events:none}
.s02 .rw text{font-family:"Dela Gothic One";font-weight:400;font-size:11px}
.s02 .sec.on path{stroke:#fff;stroke-width:2.6;stroke-linejoin:round}
.s02 .sec.on{filter:drop-shadow(0 0 2px #1a0b2e)}
.s02 .hub{position:absolute;left:50%;top:50%;width:24%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:#fff6dc;box-shadow:0 0 0 3px #6d0a1e;display:flex;align-items:center;justify-content:center;font-family:"Dela Gothic One";font-size:clamp(14px,5cqw,22px);color:#1a0b2e;text-align:center;line-height:1.1}
.s02 .rwt{position:absolute;left:0;right:0;top:-30px;text-align:center;font-family:"Dela Gothic One";font-size:clamp(15px,5cqw,22px);color:#fff;-webkit-text-stroke:2px #6d0a1e;paint-order:stroke fill}
.s02 .rwt.gold{color:var(--gold)}
`);
let picks=[0];
const pt=(a,rr)=>`${(50+rr*Math.cos(a)).toFixed(2)},${(50+rr*Math.sin(a)).toFixed(2)}`;
function segs(n,fill,label,cls=''){
  let p=''; const S=360/n;
  for(let i=0;i<n;i++){
    const a0=(i*S-90-S/2)*Math.PI/180, a1=((i+1)*S-90-S/2)*Math.PI/180, am=(i*S-90)*Math.PI/180, tx=(50+30*Math.cos(am)).toFixed(2), ty=(50+30*Math.sin(am)).toFixed(2);
    p+=`<g class="sec" data-s="${i}"><path d="M50,50 L${pt(a0,44)} A44 44 0 0 1 ${pt(a1,44)} Z" fill="${fill(i)}" stroke="#6d0a1e" stroke-width=".8"/>
      <text x="${tx}" y="${ty}" transform="rotate(${i*S} ${tx} ${ty})">${label(i)}</text></g>`;
  }
  return `<svg class="wh ${cls}" data-${cls||'wh'} viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="#6d0a1e"/>${p}</svg>`;
}
const colorWheel=()=>segs(N,i=>COLS[i][1],i=>COLS[i][0]);
const allow=ctx=>ctx.idx+1;
function mark(ctx){
  const k=allow(ctx); while(picks.length>k) picks.pop();
  ctx.q('[data-wh]').querySelectorAll('[data-s]').forEach(g=>{ const i=+g.dataset.s, on=picks.includes(i); g.classList.toggle('on',on); if(on) g.parentNode.appendChild(g); });
  ctx.q('.hub').innerHTML=`${picks.length}/${k}<br>色`;
}
function draw(t){ let x=Math.random()*t.w.reduce((a,b)=>a+b,0), i=0; while(x>=t.w[i]){ x-=t.w[i]; i++; } return i; }
async function spin(svg,n,hit,dur){
  const S=360/n, cur=+(svg.dataset.r||0), target=cur+360*5+((360-(hit*S)-(cur%360))%360+360)%360+rand(-S*.3,S*.3);
  svg.style.transform=`rotate(${target}deg)`; svg.dataset.r=target;
}
smallMachine({id:'S02',no:'S02',name:'くるりん',img:'t11',sec:9,kind:'luck',prices:[100,200,300,400],maxPay:3000,
  note:(p,k)=>`${k+1}色えらべる`,go:'まわす',
  how:`6色のルーレットです。円盤の色を押して、当てる色を選びます。100入れるごとに選べる色が1つ増えます（400で4色）。<br>止まった色が選んだ色のどれかなら当たりです。<br>当たると報酬ルーレットが回り、止まった数のあんこがもらえます（300・400・500・1,000）。たまに金のボーナスルーレット（500・1,000・2,000・3,000）になります。`,
  scene:()=>`<div class="wbox">${colorWheel()}<div class="hub"></div></div>`,
  ready(ctx){ const k=allow(ctx); return picks.length<k?`色をあと${k-picks.length}つ選んで`:''; },
  idle(ctx){
    const box=ctx.q('.wbox');
    if(!ctx.q('[data-wh]')){ box.innerHTML=`${colorWheel()}<div class="hub"></div>`; }
    const wh=ctx.q('[data-wh]');
    wh.onclick=e=>{ const g=e.target.closest('[data-s]'); if(!g||ctx.data.lock) return; Snd.click(); const i=+g.dataset.s, k=allow(ctx);
      if(picks.includes(i)) picks=picks.filter(x=>x!==i); else { if(picks.length>=k) picks.shift(); picks.push(i); } mark(ctx); };
    ctx.data.lock=false; ctx.hud(''); mark(ctx);
  },
  async play(ctx){
    ctx.data.lock=true;
    const hit=ri(N), ok=picks.includes(hit);
    const wh=ctx.q('[data-wh]');
    ctx.msg('くるりん…'); Snd.roll(); spin(wh,N,hit);
    let tk=0; await ctx.frame(t=>{ if(t-tk>.12){ tk=t; Snd.tick(); } if(t>=3.4) return 1; });
    if(!ctx.alive()) return {};
    if(!ok){ ctx.msg(`${COLS[hit][0]}で はずれ`); Snd.lose(); await ctx.wait(700); return {ok:false,face:'t13',tip:`止まったのは${COLS[hit][0]}でした。あんこを多く入れるほど、選べる色が増えます。`}; }
    ctx.msg('当たり！',true); Snd.win(); if(!await ctx.wait(800)) return {};
    // 報酬ルーレット
    const gold=Math.random()<RW.goldP, t=gold?RW.gold:RW.normal, i=draw(t), pay=t.vals[i];
    const fills=gold?['#ffe9a0','#ffd23f','#ffe9a0','#ffb81c']:['#fff6dc','#ffd9a8','#fff6dc','#ffb0a0'];
    const box=ctx.q('.wbox');
    box.innerHTML=`<div class="rwt ${gold?'gold':''}">${gold?'金のボーナスルーレット':'報酬ルーレット'}</div>${segs(4,j=>fills[j],j=>fmt(t.vals[j]),'rw')}<div class="hub"></div>`;
    if(gold){ Snd.big(); flash('#ffd23f'); } else Snd.reach();
    if(!await ctx.wait(700)) return {};
    const rw=ctx.q('[data-rw]'); spin(rw,4,i);
    tk=0; await ctx.frame(tt=>{ if(tt-tk>.13){ tk=tt; Snd.tick(); } if(tt>=3) return 1; });
    if(!ctx.alive()) return {};
    ctx.q('.hub').textContent=fmt(pay);
    ctx.pop(`${fmt(pay)} あんこ`,true,box);
    if(pay>=1000) party(1500);
    if(!await ctx.wait(1300)) return {};
    return {ok:true,pay,face:pay>=1000?'t08':'t11'};
  },
});
})();
