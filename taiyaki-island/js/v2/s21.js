/* S21 反射ビリヤード（2026-12-23 作り直し）
   球を引いて放し、皿のふちに1回だけ当ててから穴に入れる。3投して、入れた穴に書かれた数を合計してもらえる。
   穴の数は球から遠いほど大きい（60・100・160）。入れたあんこ（100〜400）で跳ね返りのガイド線が0・25・50・100%見える。 */
(function(){
const GUIDE=[0,.25,.5,1], HV=d=>d<42?60:d<56?100:160, C=50, R=45, BR=3.6, HR=6.2, MAXL=230;
v2css('s21Css',`
.s21 .paper{background:radial-gradient(ellipse at 50% 30%,#1f5a3a,#0e2e1e 80%)!important}
.s21 .stage{display:flex;align-items:center;justify-content:center;padding:4px 6px 14px;touch-action:none}
.s21 svg{width:min(94cqw,calc(100cqh - 48px));height:auto;aspect-ratio:1;overflow:visible;touch-action:none}
.s21 .rim{fill:#2f8a54;stroke:#8a5a1a;stroke-width:3.2}
.s21 .rim2{fill:none;stroke:#d9a441;stroke-width:.8;opacity:.8}
.s21 .rimlit{fill:none;stroke:#ffd23f;stroke-width:2;opacity:0}
.s21 .rimlit.on{animation:s21r .5s ease-out}
@keyframes s21r{0%{opacity:1;stroke-width:4}100%{opacity:0}}
.s21 .hole{fill:#0a1a10;stroke:#000;stroke-width:.8}
.s21 .holeRing{fill:none;stroke:#ffd23f;stroke-width:.6;stroke-dasharray:2 2}
.s21 .guide{fill:none;stroke:#fff;stroke-width:.9;stroke-dasharray:2 1.6;opacity:.85}
.s21 .guide2{fill:none;stroke:#ffd23f;stroke-width:.9;stroke-dasharray:2 1.6}
.s21 .pull{stroke:#ff9e1b;stroke-width:1.2;stroke-linecap:round}
.s21 .trail{fill:none;stroke:#ffe9a8;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;opacity:.75;filter:drop-shadow(0 0 2px #ffd23f)}
.s21 .pw{fill:#0006}.s21 .pwi{fill:#ff9e1b}
`);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function trace(p0,dir,L,step=.5){ // 壁で反射しながら進む点列
  let p={...p0}, v={...dir}, d=0, pts=[{...p,d:0,b:0}], b=0;
  while(d<L){ p.x+=v.x*step; p.y+=v.y*step; d+=step;
    const dx=p.x-C, dy=p.y-C, r=Math.hypot(dx,dy);
    if(r>R-BR){ const n={x:dx/r,y:dy/r}, k=v.x*n.x+v.y*n.y; v={x:v.x-2*k*n.x,y:v.y-2*k*n.y}; p={x:C+n.x*(R-BR),y:C+n.y*(R-BR)}; b++; pts.push({...p,d,b,wall:1}); }
    else pts.push({...p,d,b}); }
  return pts;
}
smallMachine({id:'S21',no:'S21',name:'反射ビリヤード',img:'t30',btnImg:'t30',sec:20,prices:[100,200,300,400],rounds:3,maxPay:480,
  note:(p,k)=>`ガイド ${GUIDE[k]*100}%`,go:'投げる',
  how:`たい焼きの球を<b>後ろへ引いて放す</b>と、反対向きに転がります。引く長さで転がる距離が決まります。<br><b>皿のふちに1回だけ当てて</b>から穴に入れば成功。ふちに当たる前に穴を通っても入りません。2回当たると入りません。<br>3投して、入れた穴に書かれた数のあんこがもらえます。穴が球から遠いほど数が大きくなります。<br>あんこを多く入れるほど、跳ね返ったあとのガイド線が長く見えます。`,
  scene:()=>`<svg viewBox="0 0 100 100" data-sv><circle class="rim" cx="50" cy="50" r="${R+1.6}"/><circle class="rim2" cx="50" cy="50" r="${R-.6}"/>
    <circle class="rimlit" data-lit cx="50" cy="50" r="${R}"/>
    <circle class="hole" data-hole r="${HR}"/><circle class="holeRing" data-hr r="${HR+2.2}"/><text data-hv text-anchor="middle" font-family="Dela Gothic One" font-size="6" fill="#ffd23f" stroke="#0e2e1e" stroke-width="1.2" paint-order="stroke"></text>
    <polyline class="trail" data-trail points=""/><polyline class="guide" data-g1 points=""/><polyline class="guide2" data-g2 points=""/>
    <line class="pull" data-pull x1="0" y1="0" x2="0" y2="0"/>
    <g data-ball><image href="${IMG('t30')}" x="-6" y="-5" width="12" height="10"/><path d="M6.5 -1.6 L9.4 0 L6.5 1.6 Z" fill="#ffd23f" stroke="#6d0a1e" stroke-width=".4"/></g>
    <g data-pw opacity="0"><rect class="pw" x="80" y="92" width="18" height="3" rx="1.5"/><rect class="pwi" data-pwi x="80" y="92" width="0" height="3" rx="1.5"/></g></svg>`,
  idle(ctx){ ctx.hud(''); ctx.data.lay=null; lay(ctx,{x:36,y:62},{x:64,y:34}); ctx.q('[data-trail]').setAttribute('points',''); },
  async play(ctx){
    const G=GUIDE[ctx.idx], sv=ctx.q('[data-sv]'), q=ctx.q; let okN=0, ngN=0, pay=0;
    for(let k=0;k<3;k++){
      let ball, hole; do{ const a=rand(0,6.283), r=rand(0,R*.55); ball={x:C+Math.cos(a)*r,y:C+Math.sin(a)*r}; const a2=rand(0,6.283), r2=rand(R*.2,R*.68); hole={x:C+Math.cos(a2)*r2,y:C+Math.sin(a2)*r2}; }while(dist(ball,hole)<30);
      lay(ctx,ball,hole); q('[data-trail]').setAttribute('points','');
      ctx.msg(`${k+1}投目　球を後ろへ引いて放す`); ctx.btn('引いて放す',true);
      const shot=await new Promise(res=>{
        let drag=false, dir=null, pw=0;
        const P=e=>{ const r=sv.getBoundingClientRect(); return {x:(e.clientX-r.left)/r.width*100,y:(e.clientY-r.top)/r.height*100}; };
        const clear=()=>{ ['[data-g1]','[data-g2]'].forEach(s=>q(s).setAttribute('points','')); q('[data-pull]').setAttribute('x2',ball.x); q('[data-pull]').setAttribute('y2',ball.y); q('[data-pw]').setAttribute('opacity',0); };
        const mv=e=>{ if(!drag) return; const p=P(e), vx=ball.x-p.x, vy=ball.y-p.y, l=Math.hypot(vx,vy);
          pw=clamp(l/34,0,1); if(l<2){ dir=null; clear(); return; }
          dir={x:vx/l,y:vy/l};
          const pl=q('[data-pull]'); pl.setAttribute('x1',ball.x); pl.setAttribute('y1',ball.y); pl.setAttribute('x2',ball.x-dir.x*pw*22); pl.setAttribute('y2',ball.y-dir.y*pw*22);
          q('[data-pw]').setAttribute('opacity',1); q('[data-pwi]').setAttribute('width',18*pw);
          const pts=trace(ball,dir,pw*MAXL,1), bi=pts.findIndex(t=>t.wall);
          const a=bi<0?pts:pts.slice(0,bi+1); q('[data-g1]').setAttribute('points',a.map(t=>`${t.x.toFixed(1)},${t.y.toFixed(1)}`).join(' '));
          if(bi>=0&&G>0){ const rest=pts.slice(bi), dEnd=rest[rest.length-1].d, d0=rest[0].d, lim=d0+(dEnd-d0)*G; q('[data-g2]').setAttribute('points',rest.filter(t=>t.d<=lim).map(t=>`${t.x.toFixed(1)},${t.y.toFixed(1)}`).join(' ')); } else q('[data-g2]').setAttribute('points','');
        };
        sv.onpointerdown=e=>{ e.preventDefault(); drag=true; sv.setPointerCapture?.(e.pointerId); mv(e); };
        sv.onpointermove=mv;
        sv.onpointerup=sv.onpointercancel=e=>{ if(!drag) return; drag=false; if(dir&&pw>.08){ sv.onpointerdown=sv.onpointermove=sv.onpointerup=sv.onpointercancel=null; clear(); res({dir,pw}); } else { clear(); } };
        const chk=setInterval(()=>{ if(!ctx.alive()){ clearInterval(chk); res(null); } },300); ctx.data.chk=chk;
      });
      clearInterval(ctx.data.chk);
      if(!shot) return {};
      Snd.tone(220,.08,'triangle',.06);
      const pts=trace(ball,shot.dir,shot.pw*MAXL,.5), L=pts[pts.length-1].d, T=.5+L/120;
      let i=0, res=null, warned=false; const tr=[];
      const r=await ctx.frame(t=>{ const u=Math.min(1,t/T), dd=L*(1-(1-u)*(1-u));
        while(i<pts.length-1&&pts[i+1].d<=dd){ i++; const p=pts[i];
          if(p.wall){ q('[data-lit]').classList.remove('on'); void q('[data-lit]').getBBox(); q('[data-lit]').classList.add('on'); Snd.tone(p.b===1?700:300,.06,'square',.04); }
          if(p.b>=2){ res='twice'; break; }
          if(dist(p,hole)<HR-1.2){ if(p.b===1){ res='in'; break; } else if(!warned){ warned=true; ctx.say('ふちに当ててから',hole.x,hole.y-6); } }
        }
        const p=pts[i]; tr.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`); q('[data-trail]').setAttribute('points',tr.join(' '));
        const nx=pts[Math.min(i+1,pts.length-1)], ang=Math.atan2(nx.y-p.y,nx.x-p.x)*57.3;
        q('[data-ball]').setAttribute('transform',`translate(${p.x} ${p.y}) rotate(${ang})`);
        if(res) return res; if(u>=1) return 'short';
      });
      if(r==null) return {};
      const ok=r==='in';
      if(ok){ q('[data-ball]').setAttribute('transform',`translate(${hole.x} ${hole.y}) scale(.4)`); burst(...Object.values(centerOf(q('[data-hole]'))),10); }
      const v=HV(dist(ball,hole)); if(ok) pay+=v;
      ok?okN++:ngN++; ctx.chip(k,ok);
      ctx.pop(ok?`イン！ ${v}`:r==='twice'?'2回当たった':pts.some(p=>p.b>=1)?'届かず':'ふちに当たらず',ok);
      if(!await ctx.wait(1100)) return {};
    }
    const ok=pay>0;
    return {ok,pay,face:ok?'t30':'t14',tip:ok?'':'あんこを多く入れるほど、跳ね返ったあとのガイド線が長く見えます。ガイド線の先が穴の手前で切れていても、線の向きが穴を向いていれば入ります。強さはやや強めに。'};
  },
});
function lay(ctx,ball,hole){ const q=ctx.q;
  ['[data-hole]','[data-hr]'].forEach(s=>{ q(s).setAttribute('cx',hole.x); q(s).setAttribute('cy',hole.y); });
  const hv=q('[data-hv]'); hv.setAttribute('x',hole.x); hv.setAttribute('y',hole.y-HR-3.2); hv.textContent=HV(dist(ball,hole));
  q('[data-ball]').setAttribute('transform',`translate(${ball.x} ${ball.y}) rotate(${Math.atan2(hole.y-ball.y,hole.x-ball.x)*57.3})`);
  ['[data-g1]','[data-g2]'].forEach(s=>q(s).setAttribute('points',''));
  const pl=q('[data-pull]'); pl.setAttribute('x1',ball.x); pl.setAttribute('y1',ball.y); pl.setAttribute('x2',ball.x); pl.setAttribute('y2',ball.y);
}
})();
