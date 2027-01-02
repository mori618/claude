/* C21 たい焼きレース（2026-12-28、森さん「たい焼きのレースを見守るやつ欲しい レース前はたい焼きの調子とか、どんなレースするのかとか見れる」、画面は「案1 横から見る」）
   レース前: 6匹が並んで、跳び方で調子を見せる。コースの形・距離・雨と、走り方・得意と苦手も見て、勝ちそうなたい焼きにチップを置く。
   レース中: 横から追いかける。着順は logic/race.js が、強さ・調子・コース・走り方から走らせて決める。
   始めたときにレースの種と払い出しを TI.S.pend.rc に保存する。途中で閉じても、同じレースの続きから */
(function(){
const ID='C21', CAP=50000, R=RACE, N=R.N, {SE,noise,MIN,CHIPS}=CT, F='"Dela Gothic One"';
const BIB=[['#fff','#222'],['#222','#fff'],['#d8223a','#fff'],['#1f6fd0','#fff'],['#ffd23f','#222'],['#2f9a4a','#fff']];
v2css('c21Css',`
.c21 .felt{padding:0;background:#b08a55}.c21 .felt::before,.c21 .felt::after{display:none}
.c21 .felt canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.c21 .cells{position:absolute;left:0;right:0;bottom:0;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 1fr}
.c21 .cells[hidden]{display:none}
.c21 .cells button{position:relative;border:none;background:none;padding:0;min-width:0}
.c21 .cells .on1{position:absolute;right:3px;display:block;width:34px;height:34px;pointer-events:none}
.c21 .cells .on1 .bcPile{width:34px;height:34px}
.c21 .cells .on1 .bcChip{--c:34px;position:absolute;left:0;bottom:0}.c21 .cells .on1 img{display:none}.c21 .cells .on1 .bcChip::before{inset:10%}
.c21 .cells .on1 b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:"Dela Gothic One";font-weight:400;font-size:11px;letter-spacing:-.5px;color:#3a1a00}
@media (max-height:600px){.c21 .cells .on1{transform:scale(.78);transform-origin:100% 100%}}
.c21 .ranks{position:relative;grid-column:1/-1;height:100%}
.c21 .ranks i{position:absolute;top:0;bottom:0;left:0;width:16.666%;display:flex;justify-content:center;transition:transform .22s;border-radius:12px}
.c21 .ranks i.me{background:#ffd23f33;box-shadow:inset 0 0 0 2px var(--gold)}
.c21 .ranks img{height:calc(100% - 24px);width:86%;margin-top:3px;object-fit:contain}
.c21 .ranks b{position:absolute;bottom:3px;width:16.666%;text-align:center;font-family:"Dela Gothic One";font-weight:400;font-size:14px;line-height:1;color:#fff}
`);
/* ===== 絵。まわりの余白を落として、大きさをそろえる ===== */
const pic={};
const load=k=>pic[k]||(pic[k]=new Promise(r=>{ const i=new Image(); i.onload=()=>{ const c=document.createElement('canvas'), w=c.width=i.width, hh=c.height=i.height, x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(i,0,0);
  const d=x.getImageData(0,0,w,hh).data; let a=w,b=hh,e=0,f=0; for(let y=0;y<hh;y++) for(let z=0;z<w;z++) if(d[(y*w+z)*4+3]>40){ if(z<a)a=z; if(z>e)e=z; if(y<b)b=y; if(y>f)f=y; }
  const o=document.createElement('canvas'); o.width=e-a+1; o.height=f-b+1; o.getContext('2d').drawImage(i,-a,-b); r(o); }; i.onerror=()=>{ delete pic[k]; r(null); }; i.src=IMG(k); }));

let st, tok=0, phase='load', chip=MIN, bets={}, card=null, od=null, D=0, HL=null, im=[], rec=null, res=null, t=0, fast=false, order=[], x=null, W=0, H=0, dpr=1, clock=0, zoom=5.7, headX=0, fx=null, nextCard=null;
const q=s=>st.querySelector(s), here=k=>k===tok&&st&&st.isConnected, sum=b=>Object.values(b).reduce((a,v)=>a+v,0);
const msg=(s,hl)=>{ const m=q('[data-msg]'); m.textContent=s; m.classList.toggle('hl',!!hl); };
const mine=i=>(bets[i]||0)>0;

/* ===== 組み合わせ。倍率は、本当に走らせて数えた1着の割合から付ける（少しずつ数えるので画面は止まらない） ===== */
async function prep(seed,odds){ const c=R.draw(R.rng(seed)); c.seed=seed;
  if(odds&&odds.length===N) c.odds=odds; else { const w=new Array(N).fill(0); for(let i=0;i<R.TIMES;i+=80){ R.count(c,w,i,Math.min(R.TIMES,i+80),R.salt(seed)); await sleep(0); } c.odds=R.odds(c,R.share(w)); }
  c.im=await Promise.all(c.L.map(v=>load(v.k))); return c; }
const newSeed=()=>Math.floor(Math.random()*2**31);
function take(c){ card=c; od=c.odds; im=c.im; D=R.LEN[c.co.len]; HL=R.HILL[c.co.hill]; }

/* ===== 描く道具 ===== */
const tx=(s,a,b,z,c='#fff',al='center',line,max)=>{ x.font=`${z}px ${F}`; x.textAlign=al; x.textBaseline='middle'; if(line){ x.lineWidth=z*.24; x.lineJoin='round'; x.strokeStyle=line; x.strokeText(s,a,b,max); } x.fillStyle=c; x.fillText(s,a,b,max); };
const bib=(i,a,b,r)=>{ x.beginPath(); x.arc(a,b,r,0,7); x.fillStyle=BIB[i][0]; x.fill(); x.lineWidth=1.5; x.strokeStyle='#2a1408'; x.stroke(); tx(i+1,a,b+r*.06,r*1.2,BIB[i][1]); };
const box=(a,b,w,hh,r)=>{ x.beginPath(); x.roundRect?x.roundRect(a,b,w,hh,r):x.rect(a,b,w,hh); };
function spr(i,a,b,w,o={}){ const g=im[i]; if(!g) return; const k=Math.min(w/g.width,w*.92/g.height), ww=g.width*k, hh=g.height*k; x.save(); x.translate(a,b); x.rotate(o.rot||0); x.scale(o.sx||1,o.sy||1); x.drawImage(g,-ww/2,-hh,ww,hh); x.restore(); }
const shadow=(a,b,w,k=1)=>{ x.beginPath(); x.ellipse(a,b,w*.42*k,w*.1*k,0,0,7); x.fillStyle=`rgba(30,20,0,${.34*k})`; x.fill(); };
const wet=()=>card.co.rain;
function rain(a,b,w,hh,n){ if(!wet()) return; x.strokeStyle='#e8f6ffb0'; x.lineWidth=1.4; x.beginPath(); for(let i=0;i<n;i++){ const u=(i*97.3+clock*60)%w, v=(i*61.7+clock*620)%hh; x.moveTo(a+u,b+v); x.lineTo(a+u+3,b+v-11); } x.stroke(); }
const sky=(b,hh)=>{ const g=x.createLinearGradient(0,b,0,b+hh); g.addColorStop(0,wet()?'#7f93a8':'#7cc8f4'); g.addColorStop(1,wet()?'#c3ced6':'#d8f1ff'); x.fillStyle=g; x.fillRect(0,b,W,hh); };
/* コースを横から見た形。右がスタート、左がゴール */
const elev=p=>{ if(!HL) return 0; const k=Math.max(0,Math.min(1,(p-HL[0])/(HL[1]-HL[0]))); return k*k*(3-2*k); };
function profile(b,hh,xs){ const a=16, w=W-44, gx=p=>a+w-p*w, base=b+hh, gy=p=>base-hh*.2-elev(p)*hh*.52;
  x.beginPath(); x.moveTo(gx(0),base); for(let p=0;p<=1.001;p+=.02) x.lineTo(gx(p),gy(p)); x.lineTo(gx(1),base); x.closePath(); x.fillStyle=wet()?'#8a6a3e':'#4f9a3c'; x.fill();
  x.beginPath(); for(let p=0;p<=1.001;p+=.02) x[p?'lineTo':'moveTo'](gx(p),gy(p)); x.lineWidth=3; x.strokeStyle='#2a1408'; x.stroke();
  const fx=gx(1), fy=gy(1), fh=Math.min(26,fy-3); x.lineWidth=2.5; x.beginPath(); x.moveTo(fx,fy); x.lineTo(fx,fy-fh); x.stroke(); for(let i=0;i<3;i++) for(let j=0;j<4;j++){ x.fillStyle=(i+j)%2?'#222':'#fff'; x.fillRect(fx+j*5,fy-fh+i*5,5,5); }
  if(xs) xs.map((v,i)=>[Math.min(1,v/D),i]).sort((p,s)=>mine(p[1])-mine(s[1])||p[0]-s[0]).forEach(([p,i])=>{ bib(i,gx(p),gy(p)-9,mine(i)?9:7); if(mine(i)){ x.lineWidth=2.5; x.strokeStyle='#ffd23f'; x.beginPath(); x.arc(gx(p),gy(p)-9,11,0,7); x.stroke(); } }); }

/* ===== レース前 =====
   調子は動きで見せる。絶好調=高く跳ぶ 好調=小さく跳ぶ ふつう=立っている いまいち=うつむく 不調=ぺたんとのびている */
const BEAT=[1.9,1.5,1.2,.62,.62];
function pose(c,i){ const k=(clock/BEAT[c+2]+i*.29)%1, up=4*k*(1-k), br=Math.sin(k*6.283);
  if(c===2) return {up:up*.36,sx:up<.25?1.12:.96,sy:up<.25?.86:1.06,rot:.1*Math.cos(k*3.14)};
  if(c===1) return {up:up*.16,sx:up<.2?1.05:1,sy:up<.2?.94:1.02};
  if(c===0) return {up:0,sy:1+.015*br};
  if(c===-1) return {up:0,sx:1.03,sy:.93+.02*br,rot:-.2};
  return {up:0,sx:1.16,sy:.66+.025*br,rot:-.1}; }
const geo=()=>{ const top=H<320?50:H<450?Math.max(60,H*.17):Math.min(104,H*.21), y0=top+(H<450?16:24), ch=(H-y0-2)/2, n=ch<120?0:ch<166?1:2; return {top,y0,ch,cw:W/3,lh:[12.5,14.5,17][n],low:[45,54,64][n]}; };
function drawPre(){
  const {top,y0,ch,cw,lh,low}=geo(), co=card.co; sky(0,top); rain(0,0,W,top,26); profile(H<450?12:18,top-(H<450?12:18)); tx(fmt(D)+'m'+(wet()?'　雨':''),W-12,H<450?16:20,H<450?17:20,'#fff','right','#2a1408');
  x.fillStyle=wet()?'#b08a55':'#d9b47a'; x.fillRect(0,top,W,H-top);
  const fy=top+(y0-top)*.45; x.lineWidth=H<450?4:5; x.strokeStyle='#fff'; x.beginPath(); x.moveTo(0,fy); x.lineTo(W,fy); x.stroke(); x.fillStyle='#fff'; for(let a=12;a<W;a+=53) x.fillRect(a,fy-5,5,H<450?12:18);
  const sw=Math.min(cw*.6,(ch-low-24)/1.3), z=Math.min(1,cw/112,ch/118);
  card.L.forEach((v,i)=>{ const a=cw*(i%3)+cw/2, b=y0+ch*(i/3|0), foot=b+ch-low, p=pose(v.cond,i);
    if(mine(i)){ box(a-cw/2+4,b,cw-8,ch-3,14); x.fillStyle='#ffd23f55'; x.fill(); x.lineWidth=3; x.strokeStyle='#ffd23f'; x.stroke(); }
    shadow(a,foot,sw,1-p.up*.5); spr(i,a,foot-p.up*sw,sw,p); bib(i,a-cw/2+18,b+15,11); tx(od[i].toFixed(1)+'倍',a-cw/2+33,b+16,16*z,'#3a1a05','left');
    tx(v.name,a,foot+lh,14*z,'#3a1a05'); tx(R.STYLE[v.st],a,foot+lh*2,12.5*z,'#6a3a10');
    const T=['g','b'].filter(k=>R.has(v[k],co)); T.forEach((k,n)=>tx(R.TRAIT[v[k]]+(k==='g'?'得意':'苦手'),a+(T.length>1?(n?1:-1)*cw*.235:0),foot+lh*3-1,12.5*z,k==='g'?'#c8102e':'#23427a','center',null,T.length>1?cw*.45:cw-10)); });
}
/* ===== レース中 ===== */
const STOP=14; const at=s=>{ const k=Math.min(rec.length-1.001,Math.max(0,s/.1)), a=Math.floor(k), f=k-a; return rec[a].map((v,i)=>{ const m=v+(rec[a+1][i]-v)*f; return m>D?D+STOP*(1-Math.exp((D-m)/STOP)):m; }); }; // ゴールのあとは、少し先で止まる
function drawRun(dt){
  const xs=at(t), top=Math.min(84,H*.18), lead=Math.max(...xs), cam=Math.min(lead,D+8), far=cam-Math.min(...xs);
  zoom+=(Math.max(3.4,Math.min(5.7,(W*.76-34)/Math.max(1,far)))-zoom)*Math.min(1,dt*2.5); const s=zoom;
  // 先頭の横の位置。左へ走るので、かたまっているあいだは右に寄せて進む先をあけ、後ろとの差が開いた分だけ左へ出る。ゴールしたら動かさない
  const hx=Math.max(W*.24,Math.min(W*.78,W-42-far*s)); headX=headX?headX+(lead<D?(hx-headX)*Math.min(1,dt*6):0):hx; const X0=headX;
  const rise=HL?(HL[1]-HL[0])*D*s*.13:0, e0=elev((cam+(X0-W*.54)/s)/D), gy=m=>-(elev(m/D)-e0)*rise, mx=m=>X0+(cam-m)*s;
  sky(top,H-top); x.fillStyle=wet()?'#8fa39a':'#a8d8a0'; x.beginPath(); x.moveTo(0,H); for(let a=0;a<=W+6;a+=6) x.lineTo(a,top+44+Math.sin((a-cam*.9)*.018)*16+Math.sin((a-cam*.9)*.041)*8); x.lineTo(W,H); x.fill();
  const G0=top+(H-top)*.27, lane=(H-G0-38)/N, edge=off=>{ for(let a=-10;a<=W+12;a+=8) x.lineTo(a,G0+off+gy(cam+(X0-a)/s)); };
  const land=(off,c)=>{ x.beginPath(); x.moveTo(-10,H+200); edge(off); x.lineTo(W+12,H+200); x.fillStyle=c; x.fill(); }; land(0,wet()?'#7d9a5c':'#7cc36a'); land(16,wet()?'#a27a48':'#d9b47a');
  x.fillStyle='#fff'; for(let m=Math.floor((cam-W/s)/9)*9;m<cam+X0/s+10;m+=9) x.fillRect(mx(m)-2,G0+gy(m)-12,4,24);
  x.beginPath(); edge(-10); x.lineWidth=5; x.strokeStyle='#fff'; x.stroke();
  for(let m=0;m<D;m+=200){ const a=mx(D-m), b=G0+gy(D-m); if(a<-60||a>W+60) continue;
    if(!m){ const n=Math.ceil((H-b)/10); for(let j=0;j<n;j++) for(let k=0;k<3;k++){ x.fillStyle=(j+k)%2?'#222':'#fff'; x.fillRect(a+k*7,b+16+j*10,7,10); } }
    else { const y=Math.max(top+5,b-76); x.fillStyle='#d8223a'; x.fillRect(a-3,y+20,6,b-y-18); box(a-28,y,56,26,6); x.fillStyle='#fff'; x.fill(); x.lineWidth=2; x.strokeStyle='#2a1408'; x.stroke(); tx(fmt(m),a,y+14,15,'#d8223a'); } }
  x.strokeStyle='#0000001c'; x.lineWidth=3; for(let j=0;j<40;j++){ const m=Math.floor(cam/40)*40-40*(j%5)+80+(j*17%40), a=mx(m), b=G0+30+(j*37%Math.max(40,(H-G0-40)))+gy(m); x.beginPath(); x.moveTo(a,b); x.lineTo(a+34,b+(gy(m-6)-gy(m))); x.stroke(); }
  for(let i=0;i<N;i++){ const a=mx(xs[i]), b=G0+26+lane*(i+.75)+gy(xs[i]), w=Math.min(1,H/440)*(60+i*2), stop=xs[i]>D+STOP*.8, run=t>0&&!stop, k=(t*2.6+i*.37)%1, up=run?Math.abs(Math.sin(k*3.1416))*.16:0, tilt=Math.atan2(gy(xs[i]-6)-gy(xs[i]+6),12*s); if(a>W+60) continue;
    shadow(a,b,w); if(mine(i)){ x.lineWidth=3.5; x.strokeStyle='#ffd23f'; x.beginPath(); x.ellipse(a,b,w*.55,w*.16,0,0,7); x.stroke(); }
    if(run){ x.fillStyle=wet()?'#7a5a34aa':'#fff8'; for(let z=0;z<3;z++){ x.beginPath(); x.arc(a+w*.45+z*9,b-3-(z*5+k*8),4-z,0,7); x.fill(); } }
    spr(i,a,b-up*w,w,{rot:tilt+(run?.07*Math.sin(k*6.28):0),sx:run?1+.05*Math.cos(k*6.28):1}); bib(i,a+w*.24,b-up*w-w*.1,9); }
  rain(0,top,W,H-top,50);
  sky(0,top); if(phase==='end') result(top); else profile(10,top-10,xs); x.fillStyle='#2a1408'; x.fillRect(0,top-2,W,3);
}
// ゴールのあと、上に着順を並べる
function result(top){ const c=W/N; res.order.forEach((i,n)=>{ const a=c*n+c/2; if(mine(i)){ box(c*n+2,3,c-4,top-9,10); x.fillStyle='#ffd23f66'; x.fill(); x.lineWidth=2.5; x.strokeStyle='#ffd23f'; x.stroke(); } spr(i,a,top-27,Math.min(c*.8,(top-34)*1.15)); tx(n+1,a,top-15,16,n?'#fff':'#ffd23f','center','#2a1408'); }); }

/* ===== 画面を回す ===== */
function fit(){ const c=q('canvas'), B=c.getBoundingClientRect(), d=Math.min(3,devicePixelRatio||1); if(!B.width) return; const w=c.clientWidth, hh=c.clientHeight; if(w!==W||hh!==H||d!==dpr||c.width!==Math.round(w*d)){ W=w; H=hh; dpr=d; c.width=Math.round(w*d); c.height=Math.round(hh*d); }
  x=c.getContext('2d'); if(card){ const g=geo(), e=q('.cells'); e.style.top=g.y0+'px'; e.style.setProperty('--f',g.low+'px'); st.querySelectorAll('.cells .on1').forEach(o=>o.style.bottom=g.low-8+'px'); } }
let onFrame=null;
function loop(k){ let last=performance.now(); (function f(){ if(!here(k)) return; const n=performance.now(), dt=Math.min(.05,(n-last)/1000); last=n; clock+=dt; fit();
  if(W&&card&&(phase==='pre'||rec)){ x.setTransform(dpr,0,0,dpr,0,0); if(phase==='pre') drawPre(); else { onFrame&&onFrame(dt); drawRun(dt); } } requestAnimationFrame(f); })(); }

/* ===== 下の操作 ===== */
function btn(c,html,f){ const b=h(`<button class="${c}">${html}</button>`); b.onpointerdown=e=>{ e.preventDefault(); e.stopPropagation(); Snd.init(); if(!b.disabled) f(); }; return b; }
const short=n=>n>=10000?n/10000+'万':n/1000+'千';
function piles(){ for(let i=0;i<N;i++){ const e=q(`[data-s="${i}"]`), w=e.querySelector('.on1'), n=bets[i]||0; w.innerHTML=''; e.setAttribute('aria-label',`${i+1}番 ${card.L[i].name}`); if(n>0) w.innerHTML=`<div class="bcPile">${CT.chipHtml([10000,5000,1000].find(c=>n>=c)||1000)}</div><b>${short(n)}</b>`; } }
function draw(){
  if(!st||!q('[data-ctl]')) return; const ctl=q('[data-ctl]'), v=creditGet(ID), hand=TI.S.hand; ctl.innerHTML=''; ctl.className='bcCtl';
  q('[data-back]').hidden=phase!=='pre'||v<=0; q('.cells').hidden=phase!=='pre';
  if(phase==='load') return;
  if(phase==='run'){ ctl.className='bcCtl n1'; ctl.appendChild(h(`<div class="ranks">${card.L.map((l,i)=>`<i data-r="${i}" class="${mine(i)?'me':''}"><img src="${IMG(l.k)}"></i>`).join('')}${card.L.map((_,i)=>`<b style="left:${i*16.666}%">${i+1}</b>`).join('')}</div>`)); return; }
  if(phase==='end'){ ctl.className='bcCtl n1'; const b=btn('big','次のレース',next); b.dataset.go=''; ctl.appendChild(b); return; }
  if(!v) bets={}; piles();
  while(chip>MIN&&chip>hand&&v<CAP) chip=CHIPS[CHIPS.indexOf(chip)-1];
  const tr=h(`<div class="tray">${CHIPS.map(c=>`<button data-c="${c}" class="${c===chip?'sel':''}" ${hand<c||v+1>CAP?'disabled':''}>${CT.chipHtml(c)}${fmt(c)}</button>`).join('')}</div>`);
  tr.onclick=e=>{ const b=e.target.closest('[data-c]'); if(!b||b.disabled) return; chip=+b.dataset.c; SE.chip(); TI.S.last.bcChip=chip; TI.save(); draw(); }; ctl.appendChild(tr);
  const go=btn('big','スタート',start); go.disabled=v<=0; go.dataset.go=''; ctl.appendChild(go);
}
function hint(){ const n=Object.keys(bets).filter(k=>bets[k]>0); if(!n.length) msg(TI.S.hand<MIN?CT.POOR():'勝ちそうなたい焼きをタップ'); else if(n.length===1) msg(`当たれば ${fmt(R.pay(bets,od,+n[0]))}`); else msg(`合計 ${fmt(sum(bets))}`); }
function place(i){ if(phase!=='pre') return; Snd.init(); const v=creditGet(ID), add=Math.min(chip,CAP-v,Math.floor(TI.S.hand/MIN)*MIN); if(add<=0){ msg(v>=CAP?`ここまで（${fmt(CAP)}）`:TI.S.hand<MIN&&!v?CT.POOR():'あんこが足りないよ'); return; }
  const nb=v?{...bets}:{}; nb[i]=(nb[i]||0)+add; setAnko(TI.S.hand-add); creditSet(ID,v+add); bets=nb; draw(); SE.chip(); hint();
  q(`[data-s="${i}"] .bcPile`)?.animate([{transform:'translateY(-26px)'},{transform:'none'}],{duration:130,easing:'ease-in'}); }

/* ===== 進み方 ===== */
function start(){
  if(phase!=='pre') return; const put={...bets}, bet=creditGet(ID); if(bet<=0||sum(put)!==bet) return;
  TI.S.cr=null; TI.S.hand+=bet; if(!TI.begin(ID,bet)){ TI.S.hand-=bet; creditSet(ID,bet); msg('あんこが足りないよ'); return; }
  setAnko.tok=(setAnko.tok||0)+1; const el=$('#ankoV'); if(el) el.textContent=fmt(TI.S.hand); $('#ankoBox')?.classList.remove('up','down');
  const rs=newSeed(), w=R.run(card,rs).order[0];
  bets=put; TI.S.pend.rc={seed:card.seed,odds:od,rs,bets:put,pay:R.pay(put,od,w),at:0}; TI.S.last.c21={seed:newSeed()}; TI.save();
  race();
}
async function race(){
  const k=tok, p=TI.S.pend, rc=p.rc; rec=[]; res=R.run(card,rc.rs,rec); t=Math.max(0,(rc.at||0)-1); phase='run'; fast=false; zoom=5.7; headX=0; order=[]; msg(''); draw(); rank();
  const all=Math.max(...res.T), first=res.T[res.order[0]]; let wait=t>0?.4:.9, step=0, save=0, shot=false;
  if(!t) { Snd.tone(440,.12,'square',.05); Snd.tone(440,.12,'square',.05,.35); setTimeout(()=>{ if(here(k)&&phase==='run') Snd.tone(880,.3,'square',.06); },900); }
  await new Promise(done=>{ onFrame=dt=>{ if(wait>0){ wait-=dt; return; } t+=dt*(fast?4:1); step+=dt; save+=dt; const near=D-Math.max(...at(t))<220&&t<first;
      if(t<first&&step>(near?.13:.19)){ step=0; noise(.03,380,near?.2:.12,1.2); } if(save>1){ save=0; if(TI.S.pend===p){ rc.at=t; TI.save(); } }
      if(!shot&&t>=first){ shot=true; Snd.tone(1320,.18,'square',.06); }
      rank(); if(t>=all+.7){ onFrame=null; done(); } }; });
  if(!here(k)||TI.S.pend!==p) return;
  const w=res.order[0], pay=rc.pay, bet=p.bet, row=q(`[data-r="${w}"]`); msg(`1着　${w+1}番 ${card.L[w].name}　${od[w].toFixed(1)}倍`,pay>bet);
  if(pay>bet){ CT.cheer(pay/bet,q('.screen')); fx=endFx(q('.screen'),pay); const f=fx; setTimeout(()=>{ f.remove(); if(fx===f) fx=null; },1300); }
  if(pay>0){ CT.fly(pay,row,$('#ankoBox'),280); SE.chip(); if(pay<=bet) fx=CT.back(st,pay); } else fx=CT.lose(st,{soft:true});
  TI.finish(ID,bet,pay,{sec:Math.round(all)}); phase='end'; draw();
  nextCard=prep(TI.S.last.c21.seed);
  if(TI.S.hand<MIN) checkBroke();
}
function rank(){ const xs=at(t), o=xs.map((_,i)=>i).sort((a,b)=>t>=Math.min(res.T[a],res.T[b])?(res.T[a]-res.T[b]):xs[b]-xs[a]); if(o.every((v,i)=>v===order[i])) return; order=o; o.forEach((i,n)=>{ const e=q(`[data-r="${i}"]`); if(e) e.style.transform=`translateX(${n*100}%)`; }); }
async function next(){ const k=tok; fx&&fx.remove(); fx=null; phase='load'; bets={}; draw(); msg(''); let c=nextCard; nextCard=null;
  if(!c){ const s=TI.S.last.c21; if(!s||!Number.isFinite(s.seed)){ TI.S.last.c21={seed:newSeed()}; } c=prep(TI.S.last.c21.seed,TI.S.last.c21.odds); }
  c=await c; if(!here(k)) return; TI.S.last.c21={seed:c.seed,odds:c.odds}; TI.save(); take(c); rec=null; phase='pre'; draw(); hint(); }

function render(){
  st.innerHTML=''; const m=h(`<div class="machine ck ct c21">${cabinet('t-casino',`<div class="screen"><div class="felt"><canvas></canvas><div class="cells" hidden>${Array.from({length:N},(_,i)=>`<button data-s="${i}"><span class="on1"></span></button>`).join('')}</div></div></div>`)}
    <div class="msg" data-msg></div><div class="bcCtl" data-ctl></div><div class="ctl2"><button data-how>あそびかた</button><button data-back hidden>あんこを戻す</button></div></div>`);
  st.appendChild(m);
  q('.cells').onclick=e=>{ const b=e.target.closest('[data-s]'); if(b) place(+b.dataset.s); };
  q('[data-back]').onclick=()=>{ if(phase!=='pre') return; Snd.click(); refundCredit(); bets={}; draw(); hint(); };
  q('[data-how]').onclick=()=>howTo('たい焼きレース',`6匹のうち、1着になるたい焼きに賭けます。下でチップを選んで、たい焼きをタップすると置けます。何匹に置いてもかまいません（合計${fmt(CAP)}まで）。<br><br><b>調子</b>は跳び方で分かります。高く跳ぶほど絶好調、うつむいていたらいまいち、ぺたんとのびていたら不調です。<br><br><b>走り方</b>は3つ。「先に行く」は前へ出ますが、同じ走り方が何匹もいると張り合って早く疲れます。「追い上げる」は最後に速くなります。<br><br><b>得意・苦手</b>は、このコースに関係があるものだけが出ます。<br><br>倍率は、強いたい焼きほど低くなります。着順は、強さ・調子・コース・走り方から走らせて決まります。賭け方では変わりません。レース中にタップすると早送りします。`);
  m.addEventListener('pointerdown',()=>{ if(phase==='run') fast=true; });
  TI.creditDraw=()=>{ if(m.isConnected&&phase==='pre') draw(); };
}
TI.add({id:ID,no:ID,area:'C',name:'たい焼きレース',img:'t37',sec:20,kind:'luck',prices:[MIN,CAP],maxPay:R.MAX+'倍',resume:true,
  async mount(s){ st=s; const k=++tok; phase='load'; bets={}; rec=null; card=null; W=0; nextCard=null; onFrame=null; chip=CHIPS.includes(TI.S.last.bcChip)?TI.S.last.bcChip:MIN; render(); draw(); loop(k);
    const all=R.ROSTER.map(v=>v.name).join('')+R.STYLE.join('')+Object.values(R.TRAIT).join('')+'得意苦手倍雨m0123456789,.'; await Promise.race([document.fonts?.load(`16px ${F}`,all).catch(()=>{})||0,sleep(1500)]); if(!here(k)) return;
    const p=TI.S.pend; if(p&&p.id===ID&&!p.rc) TI.finish(ID,p.bet,p.bet,{}); // 始めきれていない回は、そのまま返す
    if(TI.S.pend&&p.id===ID&&p.rc){ phase='run'; const c=await prep(p.rc.seed,p.rc.odds); if(!here(k)) return; take(c); bets=p.rc.bets; race(); } else next(); },
  unmount(){ tok++; phase='load'; onFrame=null; fx&&fx.remove(); fx=null; document.querySelectorAll('.bcFly').forEach(e=>e.remove()); },
  busy:()=>phase==='run',
});
})();
