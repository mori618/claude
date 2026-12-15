/* S24 焼きたて空中配達（統合仕様書2.3 第03章）
   楽しさ：横に揺れるフックから離したたい焼きは、揺れの勢いのまま斜めに落ちる。動く配達皿の上に「置きにいく」読み。
   料金で皿の幅がたい焼きの1.1・1.3・1.6・2倍。3個中2個。 */
(function(){
const WID=[1.1,1.3,1.6,2], TW=.2;
v2css('s24Css',`
.s24 .paper{background:linear-gradient(180deg,#8fd3ff 0%,#cdeeff 55%,#ffe9c2 56%,#f3cf8e 100%)!important}
.s24 .stage{overflow:hidden;touch-action:none}
.s24 .rail{position:absolute;left:4%;right:4%;top:9%;height:6px;border-radius:3px;background:linear-gradient(180deg,#8a8a96,#4a4a56);box-shadow:0 2px 0 #2a2a34}
.s24 .hook{position:absolute;left:0;top:9%;width:0;height:0;z-index:3}
.s24 .hook .cart{position:absolute;left:-16px;top:-8px;width:32px;height:14px;border-radius:5px;background:linear-gradient(180deg,#ffd23f,#d99a0a);box-shadow:inset 0 0 0 2px #6d3a00}
.s24 .hook .wire{position:absolute;left:-1px;top:6px;width:2px;height:clamp(28px,10cqh,44px);background:#333}
.s24 .hook .claw{position:absolute;left:-12px;top:calc(clamp(28px,10cqh,44px) + 4px);width:24px;height:10px;border:3px solid #333;border-top:none;border-radius:0 0 12px 12px}
.s24 .ty{position:absolute;left:0;top:0;width:${TW*100}%;z-index:4;pointer-events:none;filter:drop-shadow(0 4px 3px #0005);will-change:transform}
.s24 .ty.steam::after{content:"";position:absolute}
.s24 .plate{position:absolute;left:0;bottom:16%;height:clamp(14px,4.4cqh,20px);z-index:2;will-change:transform}
.s24 .plate .dish{position:absolute;inset:0;border-radius:0 0 50% 50%/0 0 100% 100%;background:linear-gradient(180deg,#fff,#dfe6ee);box-shadow:inset 0 0 0 3px #4a6a9a,0 4px 0 #2a3a5a}
.s24 .plate .rim{position:absolute;left:-2px;right:-2px;top:-3px;height:6px;border-radius:3px;background:#4a6a9a}
.s24 .plate.lit .rim{background:var(--gold);box-shadow:0 0 12px #ffd23f}
.s24 .plate .wh{position:absolute;bottom:-14px;width:12px;height:12px;border-radius:50%;background:#333;box-shadow:inset 0 0 0 3px #777}
.s24 .road{position:absolute;left:0;right:0;bottom:calc(16% - 18px);height:4px;background:repeating-linear-gradient(90deg,#8a5a1a 0 14px,transparent 14px 24px);opacity:.6}
.s24 .left{position:absolute;right:8px;top:30px;display:flex;gap:3px}
.s24 .left img{width:22px;opacity:.9}
.s24 .left img.used{opacity:.18}
.s24 .shop{position:absolute;left:6px;bottom:30%;width:22%;opacity:.9;z-index:1}
`);
smallMachine({id:'S24',no:'S24',name:'焼きたて空中配達',img:'t37',btnImg:'t04',sec:20,prices:[50,100,150,200],rounds:3,
  note:(p,k)=>`皿${WID[k]}倍`,go:'はなす',glow:'皿のふち',idleMsg:'皿の広さを選んで はじめ',
  how:`フックが左右に揺れながら、焼きたてのたい焼きを運びます。タップ（または下の丸いボタン）で<b>はなす</b>と、揺れの勢いのまま斜めに落ちます。<br>下を走る配達皿の上に乗れば配達成功。<b>3個中2個</b>で成功です。<br>料金で皿の幅が変わります（たい焼きの1.1・1.3・1.6・2倍）。`,
  scene:()=>`<div class="rail"></div><div class="hook" data-hk><div class="cart"></div><div class="wire"></div><div class="claw"></div></div>
    <img class="ty" data-ty src="${IMG('t04')}"><div class="road"></div>
    <div class="plate" data-pl><div class="dish"></div><div class="rim"></div><i class="wh" style="left:14%"></i><i class="wh" style="right:14%"></i></div>`,
  idle(ctx){ ctx.hud(`皿 ${WID[ctx.idx]}倍`); place(ctx,.5,.5); requestAnimationFrame(()=>ctx.alive()&&place(ctx,.5,.5)); },
  async play(ctx){
    const k=WID[ctx.idx], S=ctx.stage, ty=ctx.q('[data-ty]'), pl=ctx.q('[data-pl]'); let okN=0, ngN=0;
    for(let r=0;r<3;r++){
      const W=S.clientWidth, H=S.clientHeight, tw=W*TW, th=ty.clientHeight||tw*.8, pw=tw*k;
      const hookY=H*.09+Math.min(44,Math.max(28,H*.1))+14, plateTop=H*.84-Math.min(20,Math.max(14,H*.044));
      const A=W*rand(.28,.34), wH=6.283/rand(1.5,2.1), ph=rand(0,6.283), B=W*.5-pw/2-6, wP=6.283/rand(2.2,3.2)*(Math.random()<.5?-1:1), ph2=rand(0,6.283);
      const hx=t=>W/2+A*Math.sin(wH*t+ph), hv=t=>A*wH*Math.cos(wH*t+ph), px=t=>W/2+B*Math.sin(wP*t+ph2);
      pl.style.width=pw+'px'; pl.classList.remove('lit'); ty.src=IMG('t04'); ty.style.opacity=1;
      ctx.msg(`${r+1}個目　皿の上ではなす`); ctx.btn('はなす');
      let drop=null, t=0, x0=0, v0=0, land=null; const g=H*2.6;
      const go=()=>{ if(drop==null){ drop=t; x0=hx(t); v0=hv(t)*.85; Snd.tone(500,.06,'triangle',.05); } };
      S.onpointerdown=e=>{ e.preventDefault(); go(); }; ctx.onBtn(go);
      const fallT=Math.sqrt(2*(plateTop-th-hookY)/g);
      const res=await ctx.frame(tt=>{ t=tt;
        const hX=hx(t), pX=px(t);
        ctx.q('[data-hk]').style.transform=`translateX(${hX}px)`;
        pl.style.transform=`translateX(${pX-pw/2}px)`;
        if(drop==null){ ty.style.transform=`translate(${hX-tw/2}px,${hookY}px) rotate(${Math.sin(wH*t+ph)*-8}deg)`; if(t>9){ go(); } return; }
        const u=t-drop;
        if(land==null){
          if(u<fallT){ ty.style.transform=`translate(${x0+v0*u-tw/2}px,${hookY+.5*g*u*u}px) rotate(${v0/W*20*u}deg)`; return; }
          const tx=x0+v0*fallT, off=tx-pX; land={off,ok:Math.abs(off)<=(pw-tw)/2+tw*.25,t:u};
          Snd.tone(land.ok?900:200,.08,'square',.05);
        }
        const w=u-land.t;
        if(land.ok){ ty.style.transform=`translate(${pX+land.off-tw/2}px,${plateTop-th}px)`; if(w>.5) return 'ok'; }
        else { const dir=Math.sign(land.off)||1; ty.style.transform=`translate(${pX+land.off-tw/2+dir*w*W*.5}px,${plateTop-th+w*w*H*3}px) rotate(${dir*w*400}deg)`; if(w>.6) return 'ng'; }
      });
      S.onpointerdown=null; ctx.onBtn(null);
      if(res==null) return {};
      const ok=res==='ok'; ok?okN++:ngN++; ctx.chip(r,ok);
      if(ok){ pl.classList.add('lit'); ty.src=IMG('t02'); } else ty.style.opacity=0;
      ctx.pop(ok?'お届け！':'落ちた…',ok);
      if(!await ctx.wait(900)) return {};
      if(okN>=2||ngN>=2) break;
    }
    const ok=okN>=2;
    return {ok,label:okN===3?'3個とも':'',face:ok?'t02':'t14',tip:ok?'':'たい焼きはフックの揺れの向きに流れて落ちます。揺れの端（いちばん遅いところ）ではなすと読みやすいです。'};
  },
});
function place(ctx,hxr,pxr){ const S=ctx.stage, W=S.clientWidth||300, H=S.clientHeight||400, tw=W*TW, pw=tw*WID[ctx.idx];
  const hookY=H*.09+Math.min(44,Math.max(28,H*.1))+14;
  ctx.q('[data-hk]').style.transform=`translateX(${W*hxr}px)`; ctx.q('[data-ty]').style.transform=`translate(${W*hxr-tw/2}px,${hookY}px)`; ctx.q('[data-ty]').style.opacity=1;
  const pl=ctx.q('[data-pl]'); pl.style.width=pw+'px'; pl.style.transform=`translateX(${W*pxr-pw/2}px)`; pl.classList.remove('lit'); }
})();
