/* C08 大将のチンチロ（2026-12-28 作り直し）
   大将の目を見てから、自分でさいころを丼へ投げる。1つずつ止まり、2つ止まると、3つ目がどの目なら勝ちかが丸で出る。
   目は投げる前に決めて保存する（投げ方では変わらない）。役の強さと払い方は logic/v2c.js のまま */
(function(){
const SE=CT.SE;
v2css('c08Css',`
.c08 .ccT{position:relative;width:100%;flex:1;min-height:240px;display:flex;flex-direction:column;align-items:center;gap:6px}
.c08 .vs{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;padding:0 50px 0 4px;flex:none;color:#fff;font-weight:800;font-size:12px;line-height:1.2}
.c08 .vs b{display:block;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(17px,5.6cqw,21px);line-height:1.35;min-height:1.35em;white-space:nowrap}
.c08 .vs .won b{color:var(--gold)}.c08 .vs .lost{opacity:.5}
.c08 .bowlBox{position:relative;width:100%;flex:1;min-height:170px;touch-action:none;perspective:900px}
.c08 .plane{position:absolute;left:50%;top:47%;width:0;height:0;transform-style:preserve-3d;transform:rotateX(38deg)}
.c08 .don3{position:absolute;border-radius:50%;background:radial-gradient(closest-side,#0000 86%,#7a1f10 86.5%,#d9543a 91%,#c03a22 97%,#7a1f10 100%),linear-gradient(#8a6a42,#d9c096 34%,#f6e9cc 72%,#fff6e2);box-shadow:0 18px 18px #0007}
.c08 .d3{position:absolute;left:calc(var(--d)/-2);top:calc(var(--d)/-2);width:var(--d);height:var(--d);transform-style:preserve-3d;will-change:transform}
.c08 .d3 .die{position:absolute;inset:0;--d:inherit;width:100%;height:100%;border-radius:16%;background:#fff6e2;box-shadow:inset 0 0 0 1px #d8c39a;backface-visibility:hidden}
.c08 .sh{position:absolute;left:calc(var(--d)/-2);top:calc(var(--d)/-2);width:var(--d);height:var(--d);border-radius:24%;background:radial-gradient(circle,#0008 30%,#0000 72%)}
.c08 .mid{display:flex;align-items:center;justify-content:center;height:46px;width:100%;flex:none}
.c08 .mid .ctCand:empty{display:none}.c08 .mid .ctCand:not(:empty)+.ctSpot{display:none}
.c08 .ctCand{gap:8px}.c08 .ctCand i{width:36px;height:36px;font-size:17px}.c08 .ctCand{height:36px}
`);
/* ===== さいころの動き =====
   位置は丼の上で動かし、最後に出したい目が上になる向きから、転がった分だけ逆にたどって途中の向きを決める */
const I=[1,0,0,0,1,0,0,0,1], mul=(a,b)=>{ const r=[]; for(let i=0;i<3;i++) for(let j=0;j<3;j++) r.push(a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]); return r; };
const rot=(x,y,z,t)=>{ const l=Math.hypot(x,y,z)||1, c=Math.cos(t), s=Math.sin(t), k=1-c; x/=l;y/=l;z/=l; return [c+x*x*k,x*y*k-z*s,x*z*k+y*s,y*x*k+z*s,c+y*y*k,y*z*k-x*s,z*x*k-y*s,z*y*k+x*s,c+z*z*k]; };
const Q=Math.PI/2;
// 面の貼り方（中心から外へ向ける向き）と、その目を上にする向き
const FACE={1:I,6:rot(1,0,0,Math.PI),2:rot(0,1,0,Q),5:rot(0,1,0,-Q),3:rot(1,0,0,Q),4:rot(1,0,0,-Q)};
const inv=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];
const css=(m,x,y,z)=>`matrix3d(${[m[0],m[3],m[6],0,m[1],m[4],m[7],0,m[2],m[5],m[8],0,x,y,z,1].map(v=>v.toFixed(4)).join()})`;
function dice3(d){ const e=h(`<div class="d3" style="--d:${d}px"></div>`); for(let n=1;n<=6;n++){ const f=dieEl(n); f.style.transform=css(FACE[n],0,0,0)+` translateZ(${d/2}px)`; e.appendChild(f); } const s=h(`<div class="sh" style="--d:${d}px"></div>`); return {e,s,d}; }
const zOf=(m,d)=>d/2*(Math.abs(m[6])+Math.abs(m[7])+Math.abs(m[8]));
const show=(k,m,x,y,up)=>{ k.m=m; k.x=x; k.y=y; const z=zOf(m,k.d)+up; k.e.style.transform=css(m,x,y,z); k.s.style.transform=`translate3d(${x+z*.12}px,${y+z*.2}px,1px) scale(${1+up/k.d*.25})`; k.s.style.opacity=Math.max(.25,1-up/k.d*.35); };
/* 転がる距離を決めるもの（2027-01-02 森さん「あんまり転がらない」で直した）:
   DF さいころの大きさ（丼の半径に対して。大きいと3つがつかえて回れない）、PULL 丼の底へ寄る強さ、SLOW 転がっている間の減り、BRAKE 止まる前に減らす秒数。
   3つとも同じ向きに丼のふちを回ってから、1つずつ底で止まる */
const DF=.28, PULL=15, SLOW=.55, BRAKE=.42;
function plan(ds,faces,T,R,v0){ // 1/120秒きざみで先に全部計算する
  const dt=1/120, d=ds[0].d, N=Math.ceil(Math.max(...T)*120), way=v0.x?Math.sign(v0.x):Math.random()<.5?-1:1, P=ds.map((k,i)=>({x:k.x,y:k.y,vx:v0.x+way*R*(1.5+Math.random()*1.6),vy:v0.y*(.86+Math.random()*.28),tr:[],hit:[]}));
  for(let n=0;n<=N;n++) { const t=n*dt; P.forEach((p,i)=>{ if(t<T[i]){ const b=Math.max(0,(t-T[i]+BRAKE)/BRAKE) /* 止まりぎわは底へ寄せる（ふちに乗って止まらない） */, c=SLOW+b*b*24, pl=(1-b)*(PULL+b*300); p.vx+=(-p.x*pl-p.vx*c)*dt; p.vy+=(-p.y*pl-p.vy*c)*dt; p.x+=p.vx*dt; p.y+=p.vy*dt;
        const r=Math.hypot(p.x,p.y), lim=R*.84-d*.6; if(r>lim&&t>.22){ const nx=p.x/r, ny=p.y/r, vn=p.vx*nx+p.vy*ny; if(vn>0){ p.vx-=1.55*vn*nx; p.vy-=1.55*vn*ny; if(vn>R*.9) p.hit.push(t); } p.x=nx*lim; p.y=ny*lim; } } });
    for(let a=0;a<3;a++) for(let b=a+1;b<3;b++){ const A=P[a],B=P[b]; let x=B.x-A.x,y=B.y-A.y,l=Math.hypot(x,y)||.01; const m=d*1.36; if(l<m&&t>.14){ x/=l;y/=l; const fa=t<T[a]?1:0, fb=t<T[b]?1:0, s=fa+fb; if(!s) continue; const g=Math.min(m-l,d*.12); A.x-=x*g*fa/s; A.y-=y*g*fa/s; B.x+=x*g*fb/s; B.y+=y*g*fb/s; const v=(B.vx-A.vx)*x+(B.vy-A.vy)*y; if(v<0){ if(v<-R*.7) A.hit.push(t); A.vx+=v*x*1.4*fa/s; A.vy+=v*y*1.4*fa/s; B.vx-=v*x*1.4*fb/s; B.vy-=v*y*1.4*fb/s; } } }
    P.forEach(p=>p.tr.push([p.x,p.y])); }
  return P.map((p,i)=>{ let m=mul(rot(0,0,1,Math.random()*6.28),inv(FACE[faces[i]])); const M=[]; M[N]=m; for(let n=N;n>0;n--){ const x=p.tr[n][0]-p.tr[n-1][0], y=p.tr[n][1]-p.tr[n-1][1], l=Math.hypot(x,y); if(l>.001) m=mul(rot(-y,x,0,-l/(d*.62)),m); M[n-1]=m; } return {tr:p.tr,M,hit:p.hit,N}; });
}
const hop=(t,d)=>{ for(const [a,l,hh] of [[0,.2,1.5],[.2,.2,.7],[.4,.13,.25]]) if(t<a+l){ const k=(t-a)/l; return a?4*hh*d*k*(1-k):hh*d*(1-k*k); } return 0; };
let g, D=[], R=100;
const box=()=>g.q('[data-bowl]');
function setup(){ const b=box(), r=b.getBoundingClientRect(); R=Math.min(r.width*.44,r.height*.56); b.innerHTML=`<div class="plane"><div class="don3" style="left:${-R}px;top:${-R}px;width:${R*2}px;height:${R*2}px"></div></div>`; const d=Math.round(R*DF); D=[0,1,2].map(()=>dice3(d)); D.forEach(k=>b.firstChild.append(k.s)); D.forEach(k=>b.firstChild.append(k.e)); rest([1,2,3]); }
const LOW=[I,rot(0,0,1,.25),rot(0,0,1,-.2)];
// 手元（丼の手前）に並べる
function rest(f){ D.forEach((k,i)=>show(k,mul(LOW[i],inv(FACE[f[i]])),(i-1)*k.d*1.3,R*.92,0)); }
async function toHand(faces,y,ms){ const a=D.map(k=>({x:k.x,y:k.y,m:k.m})); return g.run(ms,k=>D.forEach((e,i)=>show(e,mul(rot(0,0,1,k*.4*(i-1)),a[i].m),a[i].x+((i-1)*e.d*1.3-a[i].x)*k,a[i].y+(y-a[i].y)*k,e.d*(k>0&&k<1?1:0)*Math.sin(k*Math.PI)))); }
async function toss(faces,T,v0,onStop){
  const L=plan(D,faces,T,R,v0), end=Math.max(...T); let last=0, stop=0; const hits=[.2,.4,...L.flatMap(l=>l.hit)].sort((a,b)=>a-b); let hi=0, hl=-1;
  return g.run(end*1000,k=>{ const t=k*end, n=Math.min(L[0].N,Math.round(t*120)); D.forEach((e,i)=>show(e,L[i].M[n],...L[i].tr[n],hop(t,e.d)));
    while(hi<hits.length&&hits[hi]<=t){ if(hits[hi]-hl>.045){ SE.dice(Math.max(.12,.5-t*.25)); hl=hits[hi]; } hi++; }
    while(stop<3&&t>=T[stop]-.02){ SE.dice(.3); onStop&&onStop(stop); stop++; } });
}
const side=(w,r)=>{ const e=g.q(`[data-${w}]`); e.querySelector('b').textContent=r==null?'':V2C.ccName(r); return e; };
g=CT.table({id:'C08',name:'大将のチンチロ',img:'t03',sec:10,maxPay:'1.9倍',ride:80000,loseImg:'t04',mid:.74,go:'勝負',
  how:`大将のあとに、自分でさいころを3つ丼へ投げます。大将より強い役なら1.9倍、同じなら戻ります。役が出なければ、3回まで投げられます。<br><br>強い順に、<b>ピンゾロ</b>（1が3つ）、<b>ゾロ目</b>（大きいほど強い）、<b>シゴロ</b>（4・5・6）、<b>2つそろったときの残りの目</b>（6から1）、<b>目なし</b>、<b>ヒフミ</b>（1・2・3）。<br><br>さいころが2つ止まると、3つ目の目が並びます。金は勝ち、緑は引き分け、白は投げ直しです。<br><br>指で上へはじくか「投げる」で投げます。目は投げる前に決まっていて、投げ方では変わりません。<br>1回に賭けられるのは${fmt(10000)}まで。勝ったら、もらった分を全部賭けられます（${fmt(80000)}まで）。`,
  scene:()=>`<div class="ccT"><div class="vs"><div data-boss>大将<b></b></div><div data-me>あなた<b></b></div></div><div class="bowlBox" data-bowl></div><div class="mid"><div class="ctCand" data-cand></div><button class="ctSpot" data-s="x"></button></div></div>`,
  idle(){ side('boss').className=''; side('me').className=''; g.cand([]); setup(); },
  async round(g,bet){
    const boss=V2C.ccSet(), me=V2C.ccSet(), pay=V2C.payOf(bet,V2C.ccPay10(me.rank,boss.rank)), n=ms=>g.wait(ms); g.hold(pay);
    // 大将は向こう側から手早く
    for(let i=0;i<boss.tries.length;i++){
      if(!await toHand(null,-R*1.02,i?110:150)) return;
      if(!await toss(boss.tries[i],[.62,.7,.8],{x:0,y:R*6})) return;
      side('boss',V2C.ccRank(boss.tries[i])); if(!await n(i<boss.tries.length-1?120:260)) return;
    }
    for(let i=0;i<me.tries.length;i++){
      g.calm(); if(!await toHand(null,R*.92,160)) return; side('me',null); g.cand([]);
      const f=me.tries[i], bx=box(); let s=null, v0={x:0,y:-R*6};
      // 指についてきて、上へはじくと投げる
      bx.onpointerdown=e=>{ if(!g.asking) return; e.preventDefault(); s={x:e.clientX,y:e.clientY,t:performance.now()}; try{ bx.setPointerCapture(e.pointerId); }catch(_){} };
      bx.onpointermove=e=>{ if(!s||!g.asking) return; const x=Math.max(-R*.5,Math.min(R*.5,e.clientX-s.x)), y=Math.max(-R*.5,Math.min(R*.1,e.clientY-s.y)); D.forEach((k,j)=>show(k,k.m,(j-1)*k.d*1.2+x,R*.92+y,k.d*.35)); };
      bx.onpointerup=bx.onpointercancel=e=>{ if(!s) return; const dy=e.clientY-s.y, dx=e.clientX-s.x, dtm=Math.max(40,performance.now()-s.t); s=null; if(e.type==='pointerup'&&dy<-24&&g.asking){ const sp=Math.max(5.4,Math.min(7.4,5+Math.abs(dy)/dtm*1.4)); v0={x:Math.max(-1.6,Math.min(1.6,dx/Math.abs(dy)))*R*2.4,y:-R*sp}; g.choose(1); } else if(g.asking) D.forEach((k,j)=>show(k,k.m,(j-1)*k.d*1.3,R*.92,0)); };
      g.msg(i?`目なし　あと${3-i}回`:'');
      const a=await g.acts([{v:1,label:'投げる'}]); if(!a||!bx.isConnected) return; bx.onpointerdown=bx.onpointermove=bx.onpointerup=bx.onpointercancel=null; g.msg('');
      // 3つ目がどの目ならどうなるか
      const cs=[1,2,3,4,5,6].map(c=>{ const r=V2C.ccRank([f[0],f[1],c]); return r===0&&i<2?'':r>boss.rank?'w':r===boss.rank?'t':'l'; }), w=cs.filter(x=>x==='w').length, hot=w>0&&w<6; let el=[], bt=null;
      const ok=await toss(f,[1,1.15,hot?1.75:1.4],v0,k=>{ if(k===1){ el=g.cand(cs.map((c,j)=>({t:j+1,c}))); if(hot){ let t=0; bt=setInterval(()=>{ if(!bx.isConnected||++t>3) return clearInterval(bt); SE.beat(); },230); } } if(k===2){ clearInterval(bt); el.forEach((e,j)=>e.classList.toggle('out',j+1!==f[2])); el[f[2]-1]?.classList.add('hit'); } });
      clearInterval(bt); if(!ok) return; const r=V2C.ccRank(f); side('me',r); if(r===0&&i<2) Snd.tone(220,.1,'triangle',.06); if(!await n(r===0&&i<2?330:380)) return;
    }
    g.cand([]); g.msg(''); if(me.rank!==boss.rank){ const up=me.rank>boss.rank; side('me',me.rank).className=up?'won':'lost'; side('boss',boss.rank).className=up?'lost':'won'; }
    g.pile('x',bet); return {pay,said:me.rank>boss.rank?`${V2C.ccName(me.rank)}で勝ち`:me.rank===boss.rank?'引き分け':`大将の${V2C.ccName(boss.rank)}が強い`};
  }});
})();
