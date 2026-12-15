/* S46 星くず鉱山（統合仕様書2.3 第03章）
   楽しさ：16の岩から1つだけある鉱石を掘り当てる。最初に空の岩3つが分かり、残り13から選んで掘る。
   料金はつるはしの質で、掘れる回数が2・4・6・8・10・12回。当たれば総払出300（銀600・金1,500）。 */
(function(){
const TOOLS=['木','鉄','鋼','銀','金','探知機'], DIG=[2,4,6,8,10,12];
v2css('s46Css',`
.s46 .paper{background:linear-gradient(180deg,#3a2a4a,#1a1024)!important}
.s46 .paper::after{box-shadow:none}
.s46 .nHud{background:linear-gradient(180deg,#5a3a6a,#2a1033)}
.s46 .stage{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:6px 8px 10px}
.s46 .grid{position:relative;width:min(92cqw,calc(100cqh - 76px));aspect-ratio:1;display:grid;grid-template-columns:repeat(4,1fr);gap:5px;padding:6px;border-radius:14px;background:repeating-linear-gradient(135deg,#2a1a34 0 8px,#24162e 8px 16px);box-shadow:inset 0 0 0 3px #6a4a7a}
.s46 .rock{position:relative;border:none;border-radius:30% 40% 34% 44%;background:radial-gradient(circle at 35% 30%,#a89ab8,#6a5a7a 55%,#3a2a4a);box-shadow:inset -3px -4px 0 #2a1a34,0 3px 0 #120818;padding:0;transition:transform .1s}
.s46 .rock:nth-child(3n){border-radius:44% 30% 40% 34%}.s46 .rock:nth-child(4n+1){border-radius:36% 44% 30% 40%}
.s46 .rock::before{content:"";position:absolute;left:24%;top:28%;width:30%;height:3px;background:#ffffff30;border-radius:2px;transform:rotate(-20deg)}
.s46 .rock:active{transform:scale(.94)}
.s46 .rock.empty{background:radial-gradient(circle,#1a1024 0 50%,#2a1a34 52%);box-shadow:inset 0 3px 6px #000;}
.s46 .rock.empty::before{display:none}
.s46 .rock.empty::after{content:"";position:absolute;left:30%;top:30%;width:40%;height:40%;border-radius:50%;background:#ffffff10}
.s46 .rock.hint{box-shadow:inset 0 0 0 3px #7fe0a6,0 3px 0 #120818}
.s46 .rock.hint::after{content:"空";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:"Dela Gothic One";font-size:clamp(12px,4cqw,18px);color:#7fe0a6}
.s46 .rock.crack{animation:s46c .25s}
@keyframes s46c{25%{transform:translate(-3px,1px) rotate(-3deg)}75%{transform:translate(3px,-1px) rotate(3deg)}}
.s46 .rock.ore{background:radial-gradient(circle,#fff6c8 0 22%,#ffd23f 40%,#8a5a08 70%);box-shadow:0 0 18px #ffd23f,inset 0 0 0 3px #fff}
.s46 .rock.ore::before{display:none}
.s46 .rock img{position:absolute;left:8%;top:8%;width:84%;filter:drop-shadow(0 0 6px #fff)}
.s46 .rock.ghost{background:radial-gradient(circle,#ffd23f55 0 40%,#6a5a7a 70%)}
.s46 .rock.ghost img{opacity:.6}
.s46 .bar{flex:none;width:100%;display:flex;align-items:center;justify-content:space-between;gap:6px}
.s46 .picks{display:flex;gap:3px;flex-wrap:wrap}
.s46 .picks i{width:12px;height:16px;border-radius:3px;background:linear-gradient(180deg,#ffd23f,#c88a10);box-shadow:0 0 0 1.5px #4a2a06}
.s46 .picks i.used{background:#ffffff18;box-shadow:inset 0 0 0 1.5px #ffffff30}
.s46 .auto{flex:none;height:32px;padding:0 12px;border:none;border-radius:10px;font-family:"Dela Gothic One";font-size:12px;color:#5a1e00;background:linear-gradient(180deg,#fff1b8,#ffc23a);box-shadow:0 3px 0 #8a4b0f;display:none}
.s46 .auto.on{display:block}
.s46 .note{font-weight:800;font-size:11px;color:#e8d4ff}
`);
function draw(ctx,left){ const n=DIG[ctx.idx]; ctx.q('.picks').innerHTML=Array.from({length:n},(_,k)=>`<i class="${k>=left?'used':''}"></i>`).join(''); }
smallMachine({id:'S46',no:'S46',name:'星くず鉱山',img:'t29',btnImg:'t29',sec:25,kind:'luck',prices:[50,100,150,200,250,300],fixed:[300,600,1500],
  note:(p,k)=>`${TOOLS[k]} ${DIG[k]}回`,go:'入坑',glow:'鉱石の芯',idleMsg:'つるはしを選んで 入坑',
  how:`4×4の岩のどれか1つに、たい焼きの形の宝石が眠っています。<br>入坑すると、空の岩が3つ分かります。残り13の中から、岩をタップして掘ります。<br>料金はつるはしの質で、<b>掘れる回数</b>が変わります（木2回・鉄4回・鋼6回・銀8回・金10回・探知機12回）。探知機は自動でまとめて掘れます。<br>見つかれば総払出300、銀なら600、金なら1,500。当たりやすさは掘れる回数÷13です。`,
  scene:()=>`<div class="grid">${Array.from({length:16},(_,k)=>`<button class="rock" data-r="${k}"></button>`).join('')}</div>
    <div class="bar"><div class="picks"></div><span class="note" data-nt></span><button class="auto" data-auto>自動で掘る</button></div>`,
  idle(ctx){ ctx.q('.grid').querySelectorAll('.rock').forEach(r=>{ r.className='rock'; r.innerHTML=''; }); draw(ctx,DIG[ctx.idx]); ctx.q('[data-nt]').textContent=`${DIG[ctx.idx]}/13で見つかる`; ctx.q('[data-auto]').classList.remove('on'); ctx.hud(`${TOOLS[ctx.idx]}のつるはし`); },
  async play(ctx){
    const n=DIG[ctx.idx], cells=shuffle([...Array(16).keys()]), empty=cells.slice(0,3), rest=cells.slice(3), ore=rest[ri(13)];
    const rs=ctx.q('.grid').querySelectorAll('.rock');
    ctx.msg('空の岩を探知中…');
    for(const e of empty){ rs[e].classList.add('empty','hint'); Snd.tick(); if(!await ctx.wait(220)) return {}; }
    let left=n, dug=new Set(empty), found=false;
    draw(ctx,left); ctx.hud(`残り ${left}回`); ctx.msg('掘る岩をタップ',true);
    const dig=async k=>{
      if(dug.has(k)||left<=0||found) return; dug.add(k); left--; draw(ctx,left); ctx.hud(`残り ${left}回`);
      const r=rs[k]; r.classList.add('crack'); Snd.tone(160,.08,'square',.07); Snd.tone(110,.1,'square',.05,.06);
      await sleep(260); r.classList.remove('crack');
      if(k===ore){ found=true; r.classList.add('ore'); r.innerHTML=`<img src="${IMG('t29')}">`; const p=centerOf(r); burst(p.x,p.y,10,{img:'t29'}); Snd.win(); }
      else r.classList.add('empty');
    };
    let busyDig=false;
    const res=await new Promise(done=>{
      const fin=()=>{ if(found||left<=0) done(found); };
      ctx.q('.grid').onclick=async e=>{ const b=e.target.closest('[data-r]'); if(!b||busyDig) return; busyDig=true; await dig(+b.dataset.r); busyDig=false; if(!ctx.alive()) return done(null); fin(); };
      if(ctx.idx===5){ const a=ctx.q('[data-auto]'); a.classList.add('on'); a.onclick=async()=>{ if(busyDig) return; busyDig=true; a.classList.remove('on');
        for(const k of shuffle(rest.filter(x=>!dug.has(x)))){ if(found||left<=0||!ctx.alive()) break; await dig(k); await sleep(120); } busyDig=false; if(!ctx.alive()) return done(null); fin(); }; }
    });
    ctx.q('.grid').onclick=null; ctx.q('[data-auto]').classList.remove('on');
    if(res===null||!ctx.alive()) return {};
    if(!found){ const r=rs[ore]; r.className='rock ghost'; r.innerHTML=`<img src="${IMG('t29')}">`; ctx.msg('鉱石はここだった'); }
    if(!await ctx.wait(found?500:1200)) return {};
    return {ok:found,label:'',face:found?'t29':'t34',tip:found?'':`掘れる回数が多いつるはしほど見つかりやすくなります（${TOOLS[ctx.idx]}は${n}/13）。`};
  },
});
})();
