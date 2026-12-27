/* S24 焼きたて空中配達（2026-12-23 森さん「紙袋に入るかどうか」「あんこ入れるほど横移動のスピードが緩やかになる」）
   横に揺れるフックから離したたい焼きは、揺れの勢いのまま斜めに落ちる。下を走る紙袋の口に入れば成功。
   1回のゲームで3個（12-27 1個から3個に）。届けた数で決まった額（1個120・2個240・3個440）。入れたあんこ（100〜400）でフックと袋の横の動きが遅くなる。 */
(function(){
const SPD=[1,.75,.56,.42], SPN=['ふつう','ゆっくり','もっとゆっくり','いちばんゆっくり'], BW=1.45, TW=.2, PAYS=[0,120,240,440], PAY=PAYS[3];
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
.s24 .plate{position:absolute;left:0;bottom:16%;height:60px;z-index:2;will-change:transform}
.s24 .plate .back{position:absolute;left:3%;right:3%;top:0;height:16%;border-radius:50%;background:#5a3410;box-shadow:inset 0 3px 0 #3a1e06}
.s24 .plate .front{position:absolute;left:0;right:0;top:8%;bottom:0;z-index:5;border-radius:0 0 4px 4px;background:linear-gradient(90deg,#b8844a 0 10%,#d9a86a 10% 90%,#b8844a 90%);box-shadow:inset 0 0 0 2px #7a4a1a,0 4px 0 #5a3410}
.s24 .plate .front::before{content:"";position:absolute;left:0;right:0;top:0;height:9px;background:repeating-linear-gradient(135deg,#c99456 0 5px,#b07a3e 5px 10px);box-shadow:inset 0 -2px 0 #7a4a1a}
.s24 .plate .front img{position:absolute;left:50%;top:40%;width:46%;transform:translateX(-50%);opacity:.9}
.s24 .road{position:absolute;left:0;right:0;bottom:calc(16% - 6px);height:4px;background:repeating-linear-gradient(90deg,#8a5a1a 0 14px,transparent 14px 24px);opacity:.6}
.s24 .left{position:absolute;right:8px;top:30px;display:flex;gap:3px}
.s24 .left img{width:22px;opacity:.9}
.s24 .left img.used{opacity:.18}
.s24 .shop{position:absolute;left:6px;bottom:30%;width:22%;opacity:.9;z-index:1}
`);
smallMachine({id:'S24',no:'S24',name:'焼きたて空中配達',img:'t37',btnImg:'t04',sec:20,rounds:3,prices:[100,200,300,400],maxPay:PAY,
  note:(p,k)=>`動き ${SPN[k]}`,go:'はじめ',
  how:`フックが左右に揺れながら、焼きたてのたい焼きを運びます。タップ（または下のボタン）で<b>はなす</b>と、揺れの勢いのまま斜めに落ちます。<br>下を走る紙袋の口に入れば配達成功。1回で<b>3個</b>運び、届けた数であんこがもらえます（1個${PAYS[1]}、2個${PAYS[2]}、3個${PAYS[3]}）。<br>あんこを多く入れるほど、フックと紙袋の横の動きがゆっくりになります。`,
  scene:()=>`<div class="rail"></div><div class="hook" data-hk><div class="cart"></div><div class="wire"></div><div class="claw"></div></div>
    <img class="ty" data-ty src="${IMG('t04')}"><div class="road"></div>
    <div class="plate" data-pl><div class="back"></div><div class="front"><img src="${IMG('t02')}"></div></div>`,
  idle(ctx){ ctx.hud(''); place(ctx,.5,.5); requestAnimationFrame(()=>ctx.alive()&&place(ctx,.5,.5)); },
  async play(ctx){
    let okN=0;
    for(let rd=0;rd<3;rd++){
      const sp=SPD[ctx.idx], S=ctx.stage, ty=ctx.q('[data-ty]'), pl=ctx.q('[data-pl]');
      const W=S.clientWidth, H=S.clientHeight, tw=W*TW, th=ty.clientHeight||tw*.8, pw=tw*BW;
      const hookY=H*.09+Math.min(44,Math.max(28,H*.1))+14, bagH=pw*1.2, mouth=H*.84-bagH+bagH*.14;
      let A=W*rand(.28,.34), wH=6.283/rand(1.5,2.1)*sp, ph=rand(0,6.283), B=W*.5-pw/2-6, wP=6.283/rand(2.2,3.2)*sp*(Math.random()<.5?-1:1), ph2=rand(0,6.283);
      const hx=t=>W/2+A*Math.sin(wH*t+ph), hv=t=>A*wH*Math.cos(wH*t+ph), px=t=>W/2+B*Math.sin(wP*t+ph2);
      pl.style.width=pw+'px'; pl.style.height=pw*1.2+'px'; ty.src=IMG('t04'); ty.style.opacity=1; ty.style.zIndex=4;
      ctx.msg(`${rd+1}個目　紙袋の上で はなす`); ctx.btn('はなす');
      let drop=null, t=0, x0=0, v0=0, land=null; const g=H*2.6;
      const go=()=>{ if(drop==null){ drop=t; x0=hx(t); v0=hv(t)*.85; Snd.tone(500,.06,'triangle',.05); } };
      S.onpointerdown=e=>{ e.preventDefault(); go(); }; ctx.onBtn(go);
      // たい焼きの下の端が袋の口の高さに来たとき、中心が口の中なら入る
      const fallT=Math.sqrt(2*Math.max(1,mouth-th*.5-hookY)/g);
      const res=await ctx.frame(tt=>{ t=tt;
        const hX=hx(t), pX=px(t);
        ctx.q('[data-hk]').style.transform=`translateX(${hX}px)`;
        pl.style.transform=`translateX(${pX-pw/2}px)`;
        if(drop==null){ ty.style.transform=`translate(${hX-tw/2}px,${hookY}px) rotate(${Math.sin(wH*t+ph)*-8}deg)`; if(t>12) go(); return; }
        const u=t-drop;
        if(land==null){
          if(u<fallT){ ty.style.transform=`translate(${x0+v0*u-tw/2}px,${hookY+.5*g*u*u}px) rotate(${v0/W*20*u}deg)`; return; }
          const tx=x0+v0*fallT, off=tx-pX; land={off,ok:Math.abs(off)<=(pw-tw*.4)/2,t:u};
          Snd.tone(land.ok?900:200,.08,'square',.05); if(land.ok) ty.style.zIndex=1;
        }
        const w=u-land.t;
        if(land.ok){ ty.style.transform=`translate(${pX+land.off*(1-Math.min(1,w*4))-tw/2}px,${mouth-th*.5+Math.min(w,.25)*bagH*2.4}px)`; if(w>.5) return 'ok'; }
        else { const dir=Math.sign(land.off)||1; ty.style.transform=`translate(${pX+land.off-tw/2+dir*w*W*.5}px,${mouth-th*.5+w*w*H*3}px) rotate(${dir*w*400}deg)`; if(w>.6) return 'ng'; }
      });
      S.onpointerdown=null; ctx.onBtn(null);
      if(res==null) return {};
      const ok=res==='ok';
      if(!ok) ty.style.opacity=0;
      ctx.pop(ok?'お届け！':'落ちた…',ok);
      if(!await ctx.wait(900)) return {};
      ok?okN++:0; ctx.chip(rd,ok);
    }
    const pay=PAYS[okN];
    return {ok:pay>0,pay};
  },
});
function place(ctx,hxr,pxr){ const S=ctx.stage, W=S.clientWidth||300, H=S.clientHeight||400, tw=W*TW, pw=tw*BW;
  const hookY=H*.09+Math.min(44,Math.max(28,H*.1))+14;
  ctx.q('[data-hk]').style.transform=`translateX(${W*hxr}px)`; ctx.q('[data-ty]').style.transform=`translate(${W*hxr-tw/2}px,${hookY}px)`; ctx.q('[data-ty]').style.opacity=1;
  const pl=ctx.q('[data-pl]'); pl.style.width=pw+'px'; pl.style.height=pw*1.2+'px'; pl.style.transform=`translateX(${W*pxr-pw/2}px)`; }
})();
