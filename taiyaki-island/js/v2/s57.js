/* S57 こげたいの宝箱（統合仕様書2.3 第03章）
   楽しさ：6箱のうちどれを開けるかを先に決め、こげたいが1つずつ開けるのを見守る。
   料金で開ける箱の数（1〜4箱）。宝は均等に1箱。当たれば総払出270（銀540・金1,350）。 */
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
`);
let pick=[];
const need=ctx=>ctx.idx+1;
function draw(ctx){ const n=need(ctx); while(pick.length>n) pick.shift();
  ctx.q('.boxes').querySelectorAll('.chest').forEach((c,k)=>{ c.className='chest'+(pick.includes(k)?' on':''); c.querySelector('.in').className='in'; c.querySelector('.in').src=IMG('t13'); });
  ctx.hud(`開ける箱を選ぶ　${pick.length} / ${n}`); }
smallMachine({id:'S57',no:'S57',name:'こげたいの宝箱',img:'t23',btnImg:'t23',sec:16,kind:'luck',prices:[50,100,150,200],fixed:[270,540,1350],
  note:(p,k)=>`${k+1}箱 ${k+1}/6`,go:'開ける',glow:'宝箱の鍵',idleMsg:'開ける箱を選んで 開ける',
  how:`6つの宝箱のどれか1つに、金縁のたい焼きが入っています。<br>料金で<b>開けられる箱の数</b>が決まります（50で1箱、100で2箱、150で3箱、200で4箱）。先に箱を選ぶと、こげたいが順に開けます。<br>開けた中に宝があれば総払出270、銀なら540、金なら1,350。当たりやすさは1/6〜4/6、長く遊んだときの戻りはどの料金も97.2%です。`,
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
    const tr=ri(6), order=[...pick], cs=ctx.q('.boxes').querySelectorAll('.chest'), kp=ctx.q('[data-k]');
    let ok=false;
    for(const k of order){
      const c=cs[k], r=c.getBoundingClientRect(), s=ctx.q('.keeper').getBoundingClientRect();
      kp.style.transform=`translateX(${(r.left+r.width/2)-(s.left+s.width/2)}px)`;
      ctx.msg(`${k+1}番を開ける…`); Snd.drum(4,.08);
      if(!await ctx.wait(650)) return {};
      const hit=k===tr; c.classList.add('open'); if(!hit) c.classList.add('empty');
      const im=c.querySelector('.in'); if(hit){ im.src=IMG('t08'); im.classList.add('tr'); } else im.style.display='none';
      if(hit){ ok=true; Snd.win(); const p=centerOf(c); burst(p.x,p.y,8,{img:'t08'}); kp.src=IMG('t04'); break; }
      Snd.tone(200,.12,'triangle',.05);
      if(!await ctx.wait(450)) return {};
    }
    if(!ok){ kp.src=IMG('t35'); const c=cs[tr]; c.classList.add('open','ghost'); const im=c.querySelector('.in'); im.src=IMG('t08'); im.classList.add('tr'); im.style.display=''; ctx.msg(`宝は${tr+1}番だった`); }
    if(!await ctx.wait(ok?600:1200)) return {};
    kp.src=IMG('t23');
    return {ok,label:ok?`${tr+1}番に宝`:'',face:ok?'t04':'t35',tip:ok?'':`宝は${tr+1}番でした。箱の位置に当たりやすさの差はありません。`};
  },
});
})();
