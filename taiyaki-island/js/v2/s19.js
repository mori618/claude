/* S19 消える拍子木（統合仕様書2.3 第03章）
   楽しさ：3匹が順に跳ね、4拍目は全員。音と光が消えた5拍目を、自分で打つ。
   料金で許容差が±60・100・160・230ミリ秒。3組中2組で成功。 */
(function(){
const TOL=[60,100,160,230], WHO=['t00','t02','t07'];
v2css('s19Css',`
.s19 .paper{background:linear-gradient(180deg,#1a0b3a 0%,#3a1a5a 55%,#6a2a4a 100%)!important}
.s19 .stage{display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:6px 8px 12px}
.s19 .lanterns{flex:none;width:100%;display:flex;justify-content:space-around}
.s19 .lan{position:relative;width:clamp(26px,10cqw,40px);aspect-ratio:.8;border-radius:40%;background:radial-gradient(circle at 50% 40%,#ff9e6b,#c8102e 70%);box-shadow:0 0 0 2px #6d0a1e;opacity:.35;transition:opacity .08s,filter .08s}
.s19 .lan::before,.s19 .lan::after{content:"";position:absolute;left:25%;right:25%;height:12%;background:#3a1a00;border-radius:2px}
.s19 .lan::before{top:-6%}.s19 .lan::after{bottom:-6%}
.s19 .lan.on{opacity:1;filter:drop-shadow(0 0 10px #ffb02a) brightness(1.3)}
.s19 .lan.you{background:radial-gradient(circle at 50% 40%,#fff6c8,#ffd23f 70%)}
.s19 .row{flex:1;min-height:0;width:100%;display:flex;align-items:flex-end;justify-content:space-around;padding-bottom:6%}
.s19 .row img{width:26%;max-height:80%;object-fit:contain;transition:transform .12s cubic-bezier(.3,1.6,.5,1);filter:drop-shadow(0 4px 3px #0008)}
.s19 .row img.jump{transform:translateY(-36%) scale(1.06)}
.s19 .beats{flex:none;display:flex;gap:8px;margin-bottom:4px}
.s19 .beats i{width:clamp(22px,7cqw,30px);height:clamp(22px,7cqw,30px);border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-family:"Dela Gothic One";font-size:12px;color:#ffe9d6;background:#ffffff18;box-shadow:inset 0 0 0 2px #ffffff40;transition:all .06s}
.s19 .beats i.on{background:#ffd23f;color:#6d0a1e;box-shadow:0 0 12px #ffd23f}
.s19 .beats i.you{box-shadow:inset 0 0 0 2px #ffd23f}
.s19 .hyo{position:absolute;left:50%;top:34%;width:clamp(90px,34cqw,140px);height:clamp(60px,22cqw,90px);transform:translate(-50%,-50%);pointer-events:none}
.s19 .hyo b{position:absolute;left:8%;width:84%;height:30%;border-radius:6px;background:linear-gradient(180deg,#e8b878,#a86a2a 60%,#7a4a1a);box-shadow:inset 0 0 0 2px #5a3010,0 4px 0 #3a1a00;transition:transform .07s}
.s19 .hyo b:first-child{top:4%;transform:rotate(-14deg)}.s19 .hyo b:last-child{bottom:4%;transform:rotate(10deg)}
.s19 .hyo b::after{content:"";position:absolute;right:8%;top:30%;width:10%;height:40%;border-radius:50%;background:#c8102e}
.s19 .hyo.hit b:first-child{transform:translateY(55%) rotate(0)}.s19 .hyo.hit b:last-child{transform:translateY(-55%) rotate(0)}
.s19 .hyo.hit::after{content:"";position:absolute;left:50%;top:50%;width:150%;height:150%;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,#ffd23f66,transparent 60%)}
.s19 .hyo.ghost{opacity:.35}
.s19 .tap{position:absolute;inset:0;z-index:5}
.s19 .meter{flex:none;position:relative;width:90%;height:20px;border-radius:10px;background:#0006;box-shadow:inset 0 0 0 2px #ffffff30;overflow:hidden}
.s19 .meter .ok{position:absolute;top:0;bottom:0;left:50%;background:#7fe0a644;box-shadow:inset 0 0 0 2px #7fe0a6;transform:translateX(-50%)}
.s19 .meter .c{position:absolute;left:50%;top:0;bottom:0;width:2px;background:#fff}
.s19 .meter .m{position:absolute;top:2px;bottom:2px;width:8px;margin-left:-4px;border-radius:4px;background:var(--gold);box-shadow:0 0 8px var(--gold);display:none}
.s19 .meter .lb{position:absolute;top:2px;font-weight:800;font-size:9px;color:#ffe9d6}
`);
smallMachine({id:'S19',no:'S19',name:'消える拍子木',img:'t07',btnImg:'t02',sec:15,prices:[50,100,150,200],rounds:3,
  note:(p,k)=>`±${TOL[k]}ms`,go:'はじめ',glow:'祭りの提灯',idleMsg:'許容差を選んで はじめ',
  how:`3匹のたい焼きが<b>1・2・3</b>と順に跳ね、<b>4</b>拍目は全員で跳ねます。<br>5拍目は音も光も消えます。同じ間隔で<b>5拍目をタップ</b>してください（画面のどこでも、下の丸いボタンでもOK）。<br>料金でずれの許容が変わります（±60・100・160・230ミリ秒）。<b>3組中2組</b>合えば成功。組ごとに速さが変わります。`,
  scene:()=>`<div class="hyo" data-hyo><b></b><b></b></div><div class="lanterns">${[0,1,2,3,4].map(k=>`<i class="lan ${k===4?'you':''}"></i>`).join('')}</div>
    <div class="row">${WHO.map(k=>`<img src="${IMG(k)}">`).join('')}</div>
    <div class="beats">${[1,2,3,4,'?'].map((b,k)=>`<i class="${k===4?'you':''}">${b}</i>`).join('')}</div>
    <div class="meter"><div class="ok" data-ok></div><div class="c"></div><div class="m" data-m></div><span class="lb" style="left:6px">はやい</span><span class="lb" style="right:6px">おそい</span></div>
    <div class="tap" data-tap style="display:none"></div>`,
  idle(ctx){ ctx.hud(`ずれ ±${TOL[ctx.idx]}ms`); ctx.q('[data-ok]').style.width=(TOL[ctx.idx]*2/600*100)+'%'; ctx.q('[data-m]').style.display='none'; },
  async play(ctx){
    const hyo=ctx.q('[data-hyo]'), tol=TOL[ctx.idx]/1000, imgs=ctx.q('.row').querySelectorAll('img'), lans=ctx.q('.lanterns').children, bts=ctx.q('.beats').children, m=ctx.q('[data-m]'), tapEl=ctx.q('[data-tap]');
    let okN=0,ngN=0; const errs=[];
    for(let k=0;k<3;k++){
      const I=[.62,.52,.72][k]*rand(.94,1.06);
      ctx.msg(`${k+1}組目　よく見て…`); ctx.btn('5拍目'); m.style.display='none';
      if(!await ctx.wait(900)) return {};
      let tap=null, t=0, lit=-1;
      const onTap=()=>{ if(tap==null&&t>I*3.5) tap=t; };
      tapEl.style.display='block'; tapEl.onpointerdown=e=>{ e.preventDefault(); onTap(); }; ctx.onBtn(onTap);
      const r=await ctx.frame(tt=>{ t=tt;
        const b=Math.floor(t/I+1e-6); // 0,1,2,3 が見える拍、4 が自分
        if(b!==lit&&b<4){ lit=b; [...bts].forEach((e,i)=>e.classList.toggle('on',i===b)); [...lans].forEach((e,i)=>e.classList.toggle('on',i===b));
          imgs.forEach((e,i)=>{ e.classList.toggle('jump',b===3||i===b); }); Snd.tone(b===3?900:1200,.05,'square',.07); hyo.classList.remove('ghost'); hyo.classList.add('hit'); setTimeout(()=>{ imgs.forEach(e=>e.classList.remove('jump')); hyo.classList.remove('hit'); },130); }
        if(b>=4&&lit<4){ lit=4; hyo.classList.add('ghost'); [...bts].forEach(e=>e.classList.remove('on')); [...lans].forEach(e=>e.classList.remove('on')); }
        if(tap!=null) return tap-I*4;
        if(t>I*4+.6) return Infinity;
      });
      tapEl.style.display='none'; tapEl.onpointerdown=null; ctx.onBtn(null); hyo.classList.remove('ghost');
      if(r==null) return {};
      const ok=Math.abs(r)<=tol; ok?okN++:ngN++; ctx.chip(k,ok);
      bts[4].classList.add('on'); lans[4].classList.add('on'); setTimeout(()=>{ bts[4].classList.remove('on'); lans[4].classList.remove('on'); },300);
      if(r===Infinity) ctx.pop('打てなかった',false);
      else { const ms=Math.round(r*1000); errs.push(ms); m.style.display='block'; m.style.left=clamp(50+ms/600*100,2,98)+'%'; ctx.pop(ms===0?'ぴったり！':`${Math.abs(ms)}ms ${ms<0?'はやい':'おそい'}`,ok); }
      if(ok) imgs.forEach(e=>{ e.classList.add('jump'); setTimeout(()=>e.classList.remove('jump'),180); });
      if(!await ctx.wait(1100)) return {};
      if(ngN>=2||okN>=2) break;
    }
    const ok=okN>=2, avg=errs.length?Math.round(errs.reduce((a,b)=>a+b,0)/errs.length):null;
    return {ok,face:ok?'t07':'t13',tip:ok?(avg!=null?`平均のずれは${Math.abs(avg)}ms${avg<0?'はやめ':avg>0?'おそめ':''}。`:''):avg==null?'5拍目を打てなかった組がありました。4拍目のあと、同じ間でタップ。':avg<0?`平均${-avg}msはやい。4拍目のあと、もう少し待って。`:`平均${avg}msおそい。4拍目と同じ間で、気持ち早めに。`};
  },
});
})();
