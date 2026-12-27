/* S57 こげたいの宝箱（2026-12-23 作り直し、12-27「もう1箱」を足す。宝が残っているときだけ聞く）
   6つの箱のうち2つに宝が入っている（たい焼き130・金縁のたい焼き400）。100入れるごとに開けられる箱が1つ増える（最大4箱）。
   開け終わって宝を持っていたら、残りの箱をもう1つ開けるか選べる。宝なら上乗せ、からっぽなら持っている宝が半分こげる。
   残りの箱の数と、まだ出ていない宝が見えているので、続けるかどうかを読める。
   入れた額で宝の額は変わらない。開けるだけなら還元率は約88%、もう1箱を上手に選ぶと93〜100%。 */
(function(){
v2css('s57Css',`
.s57 .stage{display:flex;flex-direction:column;align-items:center;padding:4px 8px 10px;background:radial-gradient(ellipse at 50% 100%,#c89a5a,transparent 70%)}
.s57 .keeper{position:relative;flex:none;height:clamp(54px,22cqh,96px);display:flex;align-items:flex-end;justify-content:center;width:100%}
.s57 .keeper img{height:100%;filter:drop-shadow(0 3px 3px #0005);transition:transform .35s cubic-bezier(.3,1.4,.5,1)}
.s57 .boxes{flex:1;min-height:0;width:100%;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 1fr;gap:8px 10px;align-items:center;justify-items:center}
.s57 .chest{position:relative;width:min(100%,24cqh);aspect-ratio:1.15;border:none;background:none;padding:0}
.s57 .chest .bd{position:absolute;left:0;right:0;bottom:0;height:62%;border-radius:4px 4px 10px 10px;background:linear-gradient(180deg,#b8742a,#7a3b06);box-shadow:inset 0 0 0 3px #4a1e00,inset 0 -6px 0 #5a2a06}
.s57 .chest .bd::before{content:"";position:absolute;left:14%;right:14%;top:0;bottom:0;border-left:4px solid #ffd23f99;border-right:4px solid #ffd23f99}
.s57 .chest .ld{position:absolute;left:-3%;right:-3%;top:6%;height:38%;border-radius:40% 40% 6px 6px/80% 80% 6px 6px;background:linear-gradient(180deg,#d9924a,#8a4b0f);box-shadow:inset 0 0 0 3px #4a1e00;transform-origin:50% 100%;transition:transform .35s cubic-bezier(.3,1.5,.5,1);z-index:2}
.s57 .chest .lk{position:absolute;left:50%;top:38%;width:18%;aspect-ratio:.8;transform:translateX(-50%);border-radius:4px;background:linear-gradient(180deg,#ffe58a,#c88a10);box-shadow:0 0 0 2px #4a1e00;z-index:3}
.s57 .chest .no{position:absolute;right:4%;bottom:4%;z-index:3;font-family:"Dela Gothic One";font-size:clamp(10px,3cqw,12px);color:#ffe9a8}
.s57 .chest.on{filter:drop-shadow(0 0 8px #ffd23f)}
.s57 .chest.on::after{content:"";position:absolute;left:50%;bottom:-8px;width:60%;height:5px;transform:translateX(-50%);border-radius:3px;background:#c8102e}
.s57 .chest.open .ld{transform:translateY(-18%) rotateX(70deg) scaleY(.4)}
.s57 .chest.open .lk{opacity:0}
.s57 .chest .in{position:absolute;left:50%;top:34%;width:56%;transform:translate(-50%,-30%) scale(.2);opacity:0;z-index:1;transition:all .4s cubic-bezier(.3,1.6,.5,1)}
.s57 .chest.open .in{opacity:1;transform:translate(-50%,-60%) scale(1)}
.s57 .chest .in.tr{filter:drop-shadow(0 0 0 #ffd23f) drop-shadow(0 0 6px #ffd23f);border-radius:50%;background:radial-gradient(circle,#fff6c8 0 40%,#ffd23f 41% 52%,transparent 54%)}
.s57 .chest .dust{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);font-family:"Dela Gothic One";font-size:clamp(10px,3cqw,12px);color:#5a2a06;opacity:0;transition:opacity .3s;z-index:4;white-space:nowrap}
.s57 .chest.open.empty .dust{opacity:1}
.s57 .chest.ghost{opacity:.5}
.s57 .boxes.dare .chest:not(.open){animation:s57d .9s ease-in-out infinite alternate}
@keyframes s57d{to{transform:translateY(-4px)}}
`);
let pick=[];
const need=ctx=>ctx.idx+1;
function draw(ctx){ const n=need(ctx); while(pick.length>n) pick.shift();
  ctx.q('.boxes').querySelectorAll('.chest').forEach((c,k)=>{ c.className='chest'+(pick.includes(k)?' on':''); c.querySelector('.in').className='in'; c.querySelector('.in').src=IMG('t13'); c.querySelector('.in').style.display=''; });
  ctx.hud(`開ける箱を選ぶ　${pick.length} / ${n}`); }
smallMachine({id:'S57',no:'S57',name:'こげたいの宝箱',img:'t23',btnImg:'t23',sec:16,kind:'luck',prices:[100,200,300,400],maxPay:530,
  note:(p,k)=>`${k+1}箱開けられる`,go:'開ける',
  how:`6つの宝箱のうち2つに宝が入っています（たい焼き130あんこ、金縁のたい焼き400あんこ）。<br>100入れるごとに開けられる箱が1つ増えます（最大4箱）。先に箱を選ぶと、こげたいが順に開けます。開けた箱の宝は全部もらえます。<br>開け終わって宝を持っていたら、<b>もう1箱</b>開けられます。残りの箱をタップすると開けて、宝なら上乗せ、からっぽなら持っている宝が<b>半分こげます</b>。やめるなら「持ち帰る」。`,
  scene:()=>`<div class="keeper"><img data-k src="${IMG('t23')}"></div>
    <div class="boxes">${[0,1,2,3,4,5].map(k=>`<button class="chest" data-c="${k}"><div class="bd"></div><div class="ld"></div><div class="lk"></div><img class="in" src="${IMG('t13')}"><span class="dust">からっぽ</span><span class="no">${k+1}</span></button>`).join('')}</div>`,
  idle(ctx){
    const bx=ctx.q('.boxes'); if(!bx.onclick) bx.onclick=e=>{ const b=e.target.closest('[data-c]'); if(!b||ctx.data.lock) return; Snd.click(); const k=+b.dataset.c;
      if(pick.includes(k)) pick=pick.filter(x=>x!==k); else { pick.push(k); while(pick.length>need(ctx)) pick.shift(); } draw(ctx); };
    ctx.data.lock=false; ctx.q('[data-k]').style.transform=''; draw(ctx);
  },
  ready:ctx=>pick.length===need(ctx)?null:`箱をあと${need(ctx)-pick.length}つ選んでね`,
  async play(ctx){
    ctx.data.lock=true;
    const PR=[{img:'t00',pay:130},{img:'t08',pay:400}];
    const sh=[0,1,2,3,4,5].sort(()=>Math.random()-.5), at={[sh[0]]:PR[0],[sh[1]]:PR[1]};
    const order=[...pick], cs=ctx.q('.boxes').querySelectorAll('.chest'), kp=ctx.q('[data-k]');
    let pay=0;
    for(const k of order){
      const c=cs[k], r=c.getBoundingClientRect(), s=ctx.q('.keeper').getBoundingClientRect();
      kp.style.transform=`translateX(${(r.left+r.width/2)-(s.left+s.width/2)}px)`;
      ctx.msg(`${k+1}番を開ける…`); Snd.drum(4,.08);
      if(!await ctx.wait(650)) return {};
      const pr=at[k]; c.classList.add('open'); if(!pr) c.classList.add('empty');
      const im=c.querySelector('.in');
      if(pr){ pay+=pr.pay; im.src=IMG(pr.img); if(pr.pay>200) im.classList.add('tr'); Snd.win(); const p=centerOf(c); burst(p.x,p.y,8,{img:pr.img}); kp.src=IMG('t04'); ctx.pop(`${pr.pay} あんこ`,true); }
      else { im.style.display='none'; Snd.tone(200,.12,'triangle',.05); }
      if(!await ctx.wait(pr?900:450)) return {};
    }
    // もう1箱：残りの箱をタップで開ける（宝なら上乗せ、からっぽなら半分こげる）か、持ち帰る
    const rest=[0,1,2,3,4,5].filter(k=>!order.includes(k)), left=[sh[0],sh[1]].filter(k=>!order.includes(k)).length;
    if(pay>0&&left>0){ // 宝が残っているときだけ聞く
      TI.S.pend.res={pay}; TI.save(); // 途中で閉じたら持っている分で精算
      const bx=ctx.q('.boxes'); bx.classList.add('dare');
      kp.style.transform=''; kp.src=IMG('t23');
      ctx.msg(`もう1箱？ 残り${rest.length}箱に宝${left}つ　外れると半分こげる`,true); ctx.btn('持ち帰る');
      let ch=null; ctx.onBtn(()=>{ if(ch==null) ch=-1; });
      const tap=e=>{ const b=e.target.closest('[data-c]'); if(!b||ch!=null) return; const k=+b.dataset.c; if(rest.includes(k)) ch=k; };
      bx.addEventListener('click',tap);
      const tm=ctx.timer(), T=10;
      const r=await ctx.frame(t=>{ tm.set(1-t/T); if(ch!=null) return ch; if(t>T) return -1; });
      bx.removeEventListener('click',tap); ctx.onBtn(null); tm.remove(); bx.classList.remove('dare');
      if(r==null) return {};
      if(r>=0){
        const c=cs[r], rr=c.getBoundingClientRect(), s=ctx.q('.keeper').getBoundingClientRect();
        kp.style.transform=`translateX(${(rr.left+rr.width/2)-(s.left+s.width/2)}px)`; ctx.msg(`${r+1}番を開ける…`); Snd.drum(6,.08);
        if(!await ctx.wait(800)) return {};
        const pr=at[r]; c.classList.add('open'); if(!pr) c.classList.add('empty'); order.push(r);
        const im=c.querySelector('.in');
        if(pr){ pay+=pr.pay; im.src=IMG(pr.img); if(pr.pay>200) im.classList.add('tr'); Snd.big(); const p=centerOf(c); burst(p.x,p.y,12,{img:pr.img}); kp.src=IMG('t04'); ctx.pop(`上乗せ ${pr.pay}`,true); }
        else { im.style.display='none'; pay=Math.floor(pay/2); kp.src=IMG('t35'); ctx.pop(`半分こげた… ${pay}`,false); }
        if(!await ctx.wait(1000)) return {};
      }
    }
    // 開けなかった箱の宝も見せる
    for(const k of [sh[0],sh[1]]) if(!order.includes(k)){ const c=cs[k]; c.classList.add('open','ghost'); const im=c.querySelector('.in'); im.src=IMG(at[k].img); if(at[k].pay>200) im.classList.add('tr'); im.style.display=''; }
    const ok=pay>0; if(!ok){ kp.src=IMG('t35'); ctx.msg('宝はなかった'); }
    if(!await ctx.wait(ok?600:1200)) return {};
    kp.src=IMG('t23');
    return {ok,pay};
  },
});
})();
