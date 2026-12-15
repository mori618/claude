/* S30 バランス茶屋（統合仕様書2.3 第03章）
   楽しさ：盆の上の湯飲みに対して、重さ1・3・2のたい焼きを置く場所を読む。置くたびに盆が傾き、1秒こらえれば次へ。
   傾き＝4度×Σ(重さ×位置)。料金で許容傾斜5・8・12・18度。 */
(function(){
const TOL=[5,8,12,18], WS=[1,3,2], IM={1:'t00',3:'t03',2:'t02'}, SL=[-3,-2,-1,0,1,2,3];
v2css('s30Css',`
.s30 .paper{background:radial-gradient(ellipse at 50% 30%,#fff6e0,#f1d7a6 70%,#d9b27a)!important}
.s30 .stage{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 6px 6px}
.s30 .stage::before{content:"";position:absolute;left:50%;top:44%;width:min(70cqw,62cqh);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;border:clamp(5px,1.8cqw,8px) solid #8a5a2a;box-shadow:inset 0 0 0 3px #c89a5a,0 3px 0 #5a3010;background:repeating-linear-gradient(90deg,transparent 0 calc(25% - 2px),#a8743a66 calc(25% - 2px) 25%),repeating-linear-gradient(0deg,transparent 0 calc(25% - 2px),#a8743a66 calc(25% - 2px) 25%),radial-gradient(circle at 50% 40%,#fffaf0,#f3dfb4);opacity:.9}
.s30 .next{position:absolute;z-index:2;left:8px;top:6px;display:flex;align-items:center;gap:4px;font-weight:800;font-size:clamp(11px,3.4cqw,13px);color:#6d0a1e}
.s30 .next img{width:clamp(30px,10cqw,42px)}
.s30 .next img.done{opacity:.25}.s30 .next img.cur{filter:drop-shadow(0 0 6px #ffd23f);animation:pop .6s ease-in-out infinite}
.s30 .gauge{position:absolute;z-index:2;right:8px;top:6px;width:clamp(70px,26cqw,104px);aspect-ratio:2;overflow:hidden}
.s30 .gauge .arc{position:absolute;left:0;right:0;top:0;aspect-ratio:1;border-radius:50%;background:conic-gradient(from -90deg,#ff6a6a 0 calc(90deg - var(--t)*1deg),#7fe0a6 0 calc(90deg + var(--t)*1deg),#ff6a6a 0 180deg,transparent 0);mask:radial-gradient(circle,transparent 55%,#000 56%)}
.s30 .gauge .nd{position:absolute;left:50%;bottom:0;width:3px;height:92%;margin-left:-1.5px;background:#6d0a1e;border-radius:2px;transform-origin:50% 100%;transition:transform .35s cubic-bezier(.3,1.5,.5,1)}
.s30 .gauge b{position:absolute;left:0;right:0;bottom:-2px;text-align:center;font-family:"Dela Gothic One";font-weight:400;font-size:11px;color:#6d0a1e}
.s30 .rig{position:relative;z-index:1;width:min(96%,calc((100cqh - 40px)*1.15));aspect-ratio:1.15;margin-top:26px}
.s30 .tray{position:absolute;left:3%;right:3%;bottom:42%;height:7%;transform-origin:50% 50%;transition:transform .5s cubic-bezier(.3,1.6,.5,1)}
.s30 .tray .board{position:absolute;inset:0;border-radius:8px;background:linear-gradient(180deg,#c8102e,#8a0a1e);box-shadow:inset 0 3px 0 #ff6a7a,0 4px 0 #4a0410}
.s30 .slot{position:absolute;bottom:100%;width:12%;height:260%;margin-left:-6%;border:none;padding:0;background:none}
.s30 .slot::after{content:"";position:absolute;left:20%;right:20%;bottom:0;height:10%;border-radius:4px;background:#ffffff55}
.s30 .slot.can::after{background:#ffd23f;box-shadow:0 0 8px #ffd23f}
.s30 .slot img{position:absolute;left:50%;bottom:2%;width:175%;transform:translateX(-50%);filter:drop-shadow(0 3px 2px #0005);pointer-events:none}
.s30 .slot .tag{position:absolute;right:-30%;top:-4%;min-width:18px;padding:1px 4px;border-radius:6px;background:#fff;box-shadow:0 0 0 2px #6d0a1e;font-family:"Dela Gothic One";font-size:10px;color:#6d0a1e;text-align:center;pointer-events:none}
.s30 .cup{position:absolute;left:50%;bottom:0;width:120%;aspect-ratio:1;transform:translateX(-50%);pointer-events:none}
.s30 .cup i{position:absolute;left:18%;right:18%;bottom:0;height:70%;border-radius:10% 10% 30% 30%;background:linear-gradient(90deg,#e8efe4,#fff,#cfd8c6);box-shadow:inset 0 0 0 2px #4a5a3a}
.s30 .cup i::after{content:"";position:absolute;left:30%;right:30%;top:30%;height:26%;border-radius:50%;background:#2f8a54}
.s30 .cup.lit i::after{background:var(--gold);box-shadow:0 0 8px #ffd23f}
.s30 .cup b{position:absolute;left:50%;top:-6%;transform:translateX(-50%);padding:0 4px;border-radius:6px;background:#fff;box-shadow:0 0 0 2px #4a5a3a;font-family:"Dela Gothic One";font-weight:400;font-size:10px;color:#4a5a3a}
.s30 .tick{position:absolute;top:118%;width:12%;margin-left:-6%;text-align:center;font-weight:800;font-size:10px;color:#fff8}
.s30 .stand{position:absolute;left:50%;bottom:0;width:15%;height:43%;transform:translateX(-50%);clip-path:polygon(50% 0,100% 100%,0 100%);background:linear-gradient(180deg,#a86a2a,#5a3010)}
.s30 .base{position:absolute;left:28%;right:28%;bottom:0;height:4%;border-radius:4px;background:#5a3010}
`);
const ang=(cup,pl)=>4*(cup+pl.reduce((s,p)=>s+p.w*p.x,0));
function solvable(cup,tol){ // 1→3→2の順に置いて、毎回許容内に収まる置き方があるか
  const free=SL.filter(x=>x!==cup);
  const rec=(i,pl)=>{ if(i===3) return true; for(const x of free){ if(pl.some(p=>p.x===x)) continue; const n=[...pl,{w:WS[i],x}]; if(Math.abs(ang(cup,n))<=tol&&rec(i+1,n)) return true; } return false; };
  return rec(0,[]);
}
smallMachine({id:'S30',no:'S30',name:'バランス茶屋',img:'t03',btnImg:'t03',sec:21,prices:[50,100,150,200],
  note:(p,k)=>`傾き${TOL[k]}度まで`,go:'はじめ',glow:'湯飲みの絵柄',idleMsg:'許せる傾きを選んで はじめ',
  how:`盆の上に湯飲み（重さ1）が置いてあります。重さ<b>1・3・2</b>のたい焼きを順に、空いている場所をタップして置きます。<br>盆の傾きは「重さ×中心からの距離」の合計で決まります。<b>置くたびに1秒、傾きが許容内</b>ならそのまま次へ。3匹とも置けたら成功です。<br>料金で許容できる傾きが変わります（5・8・12・18度）。`,
  scene:()=>`<div class="next" data-nx>${WS.map(w=>`<img src="${IMG(IM[w])}">`).join('')}</div>
    <div class="gauge" data-ga><div class="arc"></div><div class="nd" data-nd></div><b data-gb>0°</b></div>
    <div class="rig"><div class="stand"></div><div class="base"></div><div class="tray" data-tr><div class="board"></div>
      ${SL.map(x=>`<button class="slot" data-x="${x}" style="left:${50+x*13.5}%"></button>`).join('')}
      ${SL.map(x=>`<span class="tick" style="left:${50+x*13.5}%">${Math.abs(x)}</span>`).join('')}</div></div>`,
  idle(ctx){ ctx.hud(`許容 ${TOL[ctx.idx]}度`); ctx.q('[data-ga]').style.setProperty('--t',TOL[ctx.idx]);
    ctx.q('[data-tr]').querySelectorAll('.slot').forEach(s=>{ s.innerHTML=''; s.classList.remove('can'); }); ctx.q('[data-tr]').style.transform=''; ctx.q('[data-nd]').style.transform='rotate(0)'; ctx.q('[data-gb]').textContent='0°';
    ctx.q('[data-nx]').querySelectorAll('img').forEach(i=>i.className='');
    // 待っている間も、湯飲みで傾いた盆を見せておく（遊ぶときは置き場所が変わる）
    ctx.q('[data-tr] .slot[data-x="2"]').innerHTML=`<div class="cup"><i></i><b>1</b></div>`; ctx.q('[data-tr]').style.transform='rotate(8deg)'; ctx.q('[data-nd]').style.transform='rotate(8deg)'; ctx.q('[data-gb]').textContent='8°'; },
  async play(ctx){
    const tol=TOL[ctx.idx], tr=ctx.q('[data-tr]'), slots=[...tr.querySelectorAll('.slot')], nx=[...ctx.q('[data-nx]').querySelectorAll('img')];
    let cup; do{ cup=SL[ri(7)]; }while(cup===0||!solvable(cup,TOL[0]));
    const show=a=>{ const v=clamp(a,-30,30); tr.style.transform=`rotate(${v}deg)`; ctx.q('[data-nd]').style.transform=`rotate(${clamp(a,-90,90)}deg)`; ctx.q('[data-gb]').textContent=`${Math.round(Math.abs(a))}°`; };
    const sl=x=>slots[x+3]; slots.forEach(s=>s.innerHTML='');
    sl(cup).innerHTML=`<div class="cup" data-cup><i></i><b>1</b></div>`;
    show(ang(cup,[])); Snd.tone(600,.05,'triangle',.04);
    const pl=[]; const tm=ctx.timer(), T=21; const t0=clock();
    for(let i=0;i<3;i++){
      nx.forEach((m,j)=>m.className=j<i?'done':j===i?'cur':'');
      ctx.msg(`重さ${WS[i]}を置く場所をタップ`,true); ctx.btn('置く場所をタップ',true);
      slots.forEach(s=>s.classList.toggle('can',+s.dataset.x!==cup&&!pl.some(p=>p.x===+s.dataset.x)));
      const x=await new Promise(res=>{
        tr.onpointerdown=e=>{ const s=e.target.closest('.slot'); if(!s||!s.classList.contains('can')) return; e.preventDefault(); res(+s.dataset.x); };
        const iv=setInterval(()=>{ const r=1-(clock()-t0)/1000/T; tm.set(r); if(!ctx.alive()){ clearInterval(iv); res(null); } else if(r<=0){ clearInterval(iv); res('time'); } },100); ctx.data.iv=iv;
      });
      clearInterval(ctx.data.iv); tr.onpointerdown=null; slots.forEach(s=>s.classList.remove('can'));
      if(x==null) return {};
      if(x==='time'){ tm.remove(); ctx.pop('時間切れ',false); await ctx.wait(900); return {ok:false,face:'t13',tip:'置く前に、湯飲みと反対側の、重さ×距離がつり合う場所を探しましょう。',failMsg:'時間切れ'}; }
      pl.push({w:WS[i],x}); sl(x).innerHTML=`<img src="${IMG(IM[WS[i]])}"><span class="tag">${WS[i]}</span>`; Snd.tone(300+WS[i]*80,.08,'triangle',.06);
      const a=ang(cup,pl); show(a);
      ctx.msg('1秒こらえて…');
      if(!await ctx.wait(1000)) return {};
      if(Math.abs(a)>tol){ tm.remove(); show(Math.sign(a)*40); Snd.lose();
        pl.forEach(p=>{ const im=sl(p.x).querySelector('img'); if(im){ im.style.transition='transform .6s ease-in'; im.style.transform=`translate(${Math.sign(a)*180}%,140%) rotate(${Math.sign(a)*120}deg)`; } });
        ctx.pop(`${Math.round(Math.abs(a))}度 傾いた`,false); await ctx.wait(1200);
        return {ok:false,face:'t34',tip:`傾き${Math.round(Math.abs(a))}度で、許容${tol}度を超えました。重さ${WS[i]}のたい焼きは、湯飲みの反対側の近くに置くとつり合いやすいです。`,failMsg:'くずれた'}; }
      ctx.pop('セーフ',true);
    }
    tm.remove(); nx.forEach(m=>m.className='done');
    ctx.q('[data-cup]').classList.add('lit');
    const a=ang(cup,pl);
    if(!await ctx.wait(700)) return {};
    return {ok:true,label:Math.abs(a)===0?'ぴたり水平':'',face:'t03'};
  },
});
})();
