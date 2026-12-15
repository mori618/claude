/* S44 金魚すくい（統合仕様書2.3 第03章）
   楽しさ：泳ぐミニたい焼きをポイですくう。水に入れている間だけ紙が弱っていく。水の上で狙いを定め、入れて、魚が輪に入ったら離す。
   料金で紙の強さ（水中耐久2・5・9・13・18・23秒）。2匹すくえば成功。25秒。 */
(function(){
const DUR=[2,5,9,13,18,23], PAPER=['薄紙','普通紙','厚紙','二重紙','強化紙','特製紙'], T=25, FN=7, PR=.12, FR=.055;
v2css('s44Css',`
.s44 .paper{background:linear-gradient(180deg,#f3e3c0,#e8cfa0)!important}
.s44 .stage{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px 6px 14px}
.s44 .pool{position:relative;width:min(94cqw,calc((100cqh - 70px)*1.15));aspect-ratio:1.15;border-radius:46%/40%;background:radial-gradient(ellipse at 50% 40%,#7fd6ff,#2a8ad6 75%,#1a5a9a);box-shadow:inset 0 0 0 6px #e8f6ff,inset 0 0 0 9px #8ac6e8,0 6px 0 #4a6a8a;overflow:hidden;touch-action:none}
.s44 .pool::before{content:"";position:absolute;inset:0;background:repeating-radial-gradient(circle at 30% 30%,#ffffff12 0 8px,transparent 8px 22px);animation:s44w 5s linear infinite}
@keyframes s44w{to{transform:translate(-22px,-22px)}}
.s44 .fish{position:absolute;width:${FR*200}%;margin:-${FR*80}% 0 0 -${FR*100}%;pointer-events:none;transition:filter .2s;filter:drop-shadow(0 2px 1px #0004)}
.s44 .fish.got{transition:all .5s ease-in;opacity:0}
.s44 .fish.tail{filter:drop-shadow(0 0 6px #ffd23f)}
.s44 .poi{position:absolute;width:${PR*200}%;aspect-ratio:1;margin:-${PR*100}% 0 0 -${PR*100}%;border-radius:50%;pointer-events:none;z-index:3;box-shadow:0 0 0 4px #ff6a9a,0 0 0 6px #fff;background:#ffffff66;transition:background .2s,transform .12s}
.s44 .poi::after{content:"";position:absolute;left:92%;top:92%;width:60%;height:14%;border-radius:4px;background:#ff6a9a;transform:rotate(45deg);transform-origin:0 50%}
.s44 .poi.in{background:#ffffff30;transform:scale(.94)}
.s44 .poi.torn{background:radial-gradient(circle at 60% 40%,transparent 30%,#ffffff55 31%)}
.s44 .bar{flex:none;display:flex;align-items:center;gap:8px;width:min(94cqw,320px);font-weight:800;font-size:clamp(11px,3.2cqw,13px);color:#6d0a1e}
.s44 .life{flex:1;height:10px;border-radius:5px;background:#0002;overflow:hidden}
.s44 .life i{display:block;height:100%;background:linear-gradient(90deg,#ff6a9a,#ffb0c8);border-radius:5px}
.s44 .bowl{display:flex;gap:2px}.s44 .bowl img{width:22px}
`);
smallMachine({id:'S44',no:'S44',name:'金魚すくい',img:'t32',btnImg:'t33',sec:25,prices:[50,100,150,200,250,300],
  note:(p,k)=>`${PAPER[k]}`,go:'はじめ',glow:'金魚の尾',idleMsg:'ポイの紙を選んで はじめ',
  how:`水そうを<b>押している間、ポイが水に入ります</b>。押したまま動かして、ミニたい焼きが輪の中に入ったら<b>指を離す</b>とすくえます。<br>紙が弱るのは水に入れている間だけ。水の上（指を離している間）では弱りません。紙が破れたらおしまいです。<br><b>2匹</b>すくえば成功。時間は25秒。料金で紙の強さが変わります（水中で2・5・9・13・18・23秒もつ）。`,
  scene:()=>`<div class="pool" data-pool><div class="poi" data-poi style="left:50%;top:50%"></div></div>
    <div class="bar"><span data-pp></span><div class="life"><i data-life style="width:100%"></i></div><span class="bowl" data-bowl></span></div>`,
  idle(ctx){ ctx.hud(`${PAPER[ctx.idx]}　水中${DUR[ctx.idx]}秒`); ctx.q('[data-pp]').textContent=PAPER[ctx.idx]; ctx.q('[data-life]').style.width='100%'; ctx.q('[data-bowl]').innerHTML=''; ctx.q('[data-poi]').className='poi';
    const pool=ctx.q('[data-pool]'); pool.querySelectorAll('.fish').forEach(f=>f.remove()); [[.3,.35],[.68,.6],[.45,.72]].forEach(([x,y],i)=>pool.insertAdjacentHTML('beforeend',`<img class="fish" src="${IMG(['t32','t33','t02'][i])}" style="left:${x*100}%;top:${y*100}%">`)); },
  async play(ctx){
    const D=DUR[ctx.idx], pool=ctx.q('[data-pool]'), poi=ctx.q('[data-poi]'), life=ctx.q('[data-life]'), bowl=ctx.q('[data-bowl]'); const tm=ctx.timer();
    pool.querySelectorAll('.fish').forEach(f=>f.remove()); bowl.innerHTML=''; poi.className='poi';
    const fs=Array.from({length:FN},(_,i)=>{ const el=h(`<img class="fish" src="${IMG(['t32','t33','t02','t00','t32','t33','t07'][i])}">`); pool.appendChild(el);
      return {el,x:rand(.2,.8),y:rand(.25,.75),a:rand(0,6.283),v:rand(.12,.22),turn:0,got:false}; });
    let P={x:.5,y:.5}, down=false, rel=false, hp=D, got=0, last=0;
    const pt=e=>{ const r=pool.getBoundingClientRect(); return {x:clamp((e.clientX-r.left)/r.width,0,1),y:clamp((e.clientY-r.top)/r.height,0,1)}; };
    pool.onpointerdown=e=>{ e.preventDefault(); pool.setPointerCapture?.(e.pointerId); P=pt(e); down=true; poi.classList.add('in'); Snd.tone(300,.08,'sine',.04); };
    pool.onpointermove=e=>{ P=pt(e); };
    pool.onpointerup=pool.onpointercancel=()=>{ if(down){ down=false; rel=true; poi.classList.remove('in'); } };
    ctx.msg('押して水に入れ、輪に入ったら離す',true); ctx.btn('すくう',true);
    const inside=(x,y)=>{ const dx=(x-.5)/.5, dy=(y-.5)/.45; return dx*dx+dy*dy<.78; };
    const r=await ctx.frame(t=>{ const dt=Math.min(.05,t-last); last=t; tm.set(1-t/T);
      poi.style.left=P.x*100+'%'; poi.style.top=P.y*100+'%';
      fs.forEach(f=>{ if(f.got) return;
        const near=down&&Math.hypot(f.x-P.x,(f.y-P.y)/1.15)<PR*1.6;
        f.turn+=dt; if(f.turn>rand(.8,2)){ f.turn=0; f.a+=rand(-1.4,1.4); }
        const sp=f.v*(near?1.8:1);
        if(near){ const aw=Math.atan2(f.y-P.y,f.x-P.x); f.a+=(Math.atan2(Math.sin(aw-f.a),Math.cos(aw-f.a)))*dt*2.2; }
        let nx=f.x+Math.cos(f.a)*sp*dt, ny=f.y+Math.sin(f.a)*sp*dt;
        if(!inside(nx,ny)){ f.a=Math.atan2(.5-f.y,.5-f.x)+rand(-.6,.6); nx=f.x; ny=f.y; }
        f.x=nx; f.y=ny; f.el.style.left=f.x*100+'%'; f.el.style.top=f.y*100+'%'; f.el.style.transform=`scaleX(${Math.cos(f.a)<0?1:-1})`;
        f.el.classList.toggle('tail',down&&Math.hypot(f.x-P.x,(f.y-P.y)/1.15)<PR);
      });
      if(down){ hp-=dt; life.style.width=Math.max(0,hp/D*100)+'%';
        if(hp<=0){ down=false; poi.classList.remove('in'); poi.classList.add('torn'); Snd.tone(180,.25,'sawtooth',.05); ctx.say('破れた！',P.x*100,P.y*100-8); return 'torn'; } }
      if(rel){ rel=false; const c=fs.filter(f=>!f.got&&Math.hypot(f.x-P.x,(f.y-P.y)/1.15)<PR*.95);
        if(c.length){ const f=c[0]; f.got=true; got++; f.el.classList.remove('tail'); f.el.classList.add('got'); f.el.style.left='100%'; f.el.style.top='108%';
          bowl.insertAdjacentHTML('beforeend',`<img src="${f.el.src}">`); Snd.coin(); ctx.say(`${got}匹目！`,P.x*100,P.y*100-8);
          if(got>=2) return 'ok'; } else Snd.tone(400,.05,'sine',.03); }
      if(t>T) return 'time';
    });
    pool.onpointerdown=pool.onpointermove=pool.onpointerup=pool.onpointercancel=null; tm.remove();
    if(r==null) return {};
    const ok=r==='ok';
    ctx.pop(ok?'2匹すくえた！':r==='torn'?'ポイが破れた':'時間切れ',ok);
    if(!await ctx.wait(1100)) return {};
    return {ok,label:ok&&hp>D*.5?'紙が半分以上残った':'',face:ok?'t32':'t15',failMsg:r==='torn'?'破れた':'時間切れ',
      tip:ok?'':r==='torn'?'水に入れるのは、魚の真上に来てからにすると紙が長もちします。':'魚は近づくと逃げます。進む先に回りこんで入れましょう。'};
  },
});
})();
