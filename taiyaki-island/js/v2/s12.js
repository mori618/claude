/* S12 焼きたてたい焼き（統合仕様書2.3 第03章）
   楽しさ：鉄板のたい焼きが緑に光った一瞬に、たい焼きそのものをタップして裏返す。緑の直前に湯気が一度出る。
   料金で食べ頃の長さが0.15・0.3・0.5・0.8秒。3個中2個で成功。 */
(function(){
const WIN=[.15,.3,.5,.8];
v2css('s12Css',`
.s12 .stage{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px 8px 14px}
.s12 .plate{position:relative;width:min(84cqw,calc(100cqh - 70px));aspect-ratio:1.2;border-radius:20px;background:radial-gradient(ellipse at 50% 40%,#5a5a66,#2a2a34 70%,#14141a);box-shadow:inset 0 0 0 4px #1a1a20,inset 0 6px 14px #0008,0 6px 0 #0a0a10}
.s12 .plate::before{content:"";position:absolute;inset:10%;border-radius:50%;background:radial-gradient(circle,#ff6a2a33,transparent 70%);animation:s12h 1.6s ease-in-out infinite alternate}
@keyframes s12h{to{opacity:.4}}
.s12 .mold{position:absolute;left:50%;top:50%;width:66%;aspect-ratio:1.3;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(ellipse,#1a1a20,#3a3a44 70%);box-shadow:inset 0 4px 10px #000}
.s12 .ring{position:absolute;left:50%;top:50%;width:76%;aspect-ratio:1.3;transform:translate(-50%,-50%);border-radius:50%;box-shadow:0 0 0 5px #ffffff18;transition:box-shadow .05s}
.s12 .ring.go{box-shadow:0 0 0 6px #4fe08a,0 0 30px #4fe08a,inset 0 0 20px #4fe08a88}
.s12 .ty{position:absolute;left:50%;top:50%;width:58%;transform:translate(-50%,-50%);z-index:2;cursor:pointer;transition:filter .2s;filter:brightness(1.55) saturate(.25) sepia(.2)}
.s12 .ty.flip{animation:s12f .45s ease-in-out}
@keyframes s12f{50%{transform:translate(-50%,-90%) scaleY(-1)}}
.s12 .steam{position:absolute;left:50%;top:26%;width:30%;height:30%;transform:translateX(-50%);z-index:3;pointer-events:none;opacity:0}
.s12 .steam i{position:absolute;bottom:0;width:22%;height:70%;border-radius:50%;background:radial-gradient(ellipse,#ffffffcc,transparent 70%)}
.s12 .steam i:nth-child(1){left:6%}.s12 .steam i:nth-child(2){left:39%;height:90%}.s12 .steam i:nth-child(3){right:6%}
.s12 .steam.on{animation:s12s .7s ease-out}
@keyframes s12s{0%{opacity:0;transform:translate(-50%,10%)}30%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%)}}
.s12 .left{flex:none;display:flex;gap:6px;margin-top:6px}
.s12 .left img{width:clamp(26px,9cqw,40px);opacity:.25}
.s12 .left img.ok{opacity:1;filter:drop-shadow(0 0 4px #ffd23f)}
.s12 .left img.ng{opacity:.8}
.s12 .chef{position:absolute;right:2%;bottom:6%;width:22%;z-index:4;filter:drop-shadow(0 3px 2px #0006)}
`);
smallMachine({id:'S12',no:'S12',name:'焼きたてたい焼き',img:'t02',btnImg:'t03',sec:12,prices:[50,100,150,200],rounds:3,
  note:(p,k)=>`食べ頃${WIN[k]}秒`,go:'焼く',glow:'あんこの断面',idleMsg:'食べ頃の長さを選んで 焼く',
  how:`鉄板のたい焼きが焼けていきます。型のふちが<b>光っている間</b>に、たい焼きをタップして裏返します（下の丸いボタンでもOK）。<br>ふちが光る直前に、湯気が一度だけ出ます。早すぎると生焼け、遅れるとこげます。<br>料金で食べ頃の長さが変わります（0.15・0.3・0.5・0.8秒）。<b>3個中2個</b>うまく返せば成功です。`,
  scene:()=>`<div class="plate"><div class="mold"></div><div class="ring" data-ring></div><img class="ty" data-ty src="${IMG('t00')}"><div class="steam" data-sm><i></i><i></i><i></i></div><img class="chef" data-ch src="${IMG('t03')}"></div>
    <div class="left" data-left>${[0,1,2].map(()=>`<img src="${IMG('t00')}">`).join('')}</div>`,
  idle(ctx){ ctx.hud(`食べ頃 ${WIN[ctx.idx]}秒`); const t=ctx.q('[data-ty]'); t.src=IMG('t00'); t.style.filter=''; ctx.q('[data-left]').querySelectorAll('img').forEach(i=>{ i.className=''; i.src=IMG('t00'); }); },
  async play(ctx){
    const W=WIN[ctx.idx], ty=ctx.q('[data-ty]'), ring=ctx.q('[data-ring]'), sm=ctx.q('[data-sm]'), ch=ctx.q('[data-ch]'), lf=ctx.q('[data-left]').querySelectorAll('img');
    let okN=0, ngN=0, errs=[];
    for(let k=0;k<3;k++){
      ty.src=IMG('t00'); ty.style.filter='brightness(1.6) saturate(.2) sepia(.2)'; ring.classList.remove('go'); ch.src=IMG('t03');
      ctx.msg(`${k+1}個目　型のふちが光ったら返す`); ctx.btn('返す');
      if(!await ctx.wait(500)) return {};
      const g0=rand(1.6,3.2); let tap=null, steamed=false;
      const onTap=()=>{ if(tap==null) tap=t; };
      let t=0;
      ty.onpointerdown=e=>{ e.preventDefault(); onTap(); }; ctx.onBtn(onTap);
      const res=await ctx.frame(tt=>{ t=tt;
        const p=Math.min(1,t/g0); ty.style.filter=`brightness(${1.6-.6*p}) saturate(${.2+.8*p}) sepia(${.2-.2*p})`;
        if(!steamed&&t>=g0-.55){ steamed=true; sm.classList.remove('on'); void sm.offsetWidth; sm.classList.add('on'); Snd.tone(1800,.25,'sine',.015,0,.6); }
        const inW=t>=g0&&t<=g0+W; ring.classList.toggle('go',inW);
        if(inW&&!ring.dataset.b){ ring.dataset.b=1; Snd.tone(1400,.05,'square',.03); }
        if(tap!=null) return tap<g0?'raw':tap<=g0+W?'ok':'burn';
        if(t>g0+W+.35) return 'burn';
      });
      delete ring.dataset.b; ty.onpointerdown=null; ctx.onBtn(null);
      if(res==null) return {};
      ring.classList.remove('go');
      const ok=res==='ok';
      if(res==='burn'){ ty.src=IMG('t23'); ty.style.filter=''; }
      else { ty.classList.remove('flip'); void ty.offsetWidth; ty.classList.add('flip'); setTimeout(()=>{ ty.style.filter=res==='raw'?'brightness(1.4) saturate(.4)':''; ty.src=IMG(ok?'t02':'t24'); },220); }
      ok?okN++:ngN++; ctx.chip(k,ok);
      lf[k].className=ok?'ok':'ng'; lf[k].src=IMG(ok?'t02':res==='burn'?'t23':'t24');
      if(tap!=null) errs.push(tap<g0?-(g0-tap):tap>g0+W?tap-(g0+W):0);
      ctx.pop(ok?'焼き頃！':res==='raw'?'まだ生焼け':'こげた…',ok);
      ch.src=IMG(ok?'t04':'t14');
      if(!await ctx.wait(1000)) return {};
      if(ngN>=2||okN>=2&&k===2) break;
      if(okN>=2&&k===1){ /* 2個成功しても3個目まで焼く（記録のため） */ }
    }
    const ok=okN>=2;
    const early=errs.filter(e=>e<0).length, late=errs.filter(e=>e>0).length;
    return {ok,label:okN===3?'3個とも焼き頃':'',face:ok?'t02':'t23',
      tip:ok?(okN===3?'3個とも焼き頃でした。':'湯気が出たら、次の一瞬が食べ頃です。'):early>late?'早めに返しすぎています。湯気が見えてから一呼吸待って。':'返すのが遅れています。湯気が出たら構えておきましょう。'};
  },
});
})();
