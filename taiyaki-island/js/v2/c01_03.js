/* C01 赤黒サロン・C02 ロイヤルスート・C03 絵札の晩餐（統合仕様書2.3 第07章）
   どれも毎回新しい52枚から1枚。数字と延長の決まりは logic/v2c.js、画面の枠は ckit.js */
(function(){
v2css('c0103Css',`
.ck .cardSpot{position:relative;display:flex;align-items:center;justify-content:center;gap:4cqw;width:100%;height:100%}
.ck .cardSpot .card{--w:min(26cqw,52cqh)}
.ck .cardSpot .lbl{position:absolute;bottom:2px;left:0;right:0;text-align:center;font-weight:800;font-size:12px;color:#ffe9d6}
.ck .cardSpot .lbl b{font-family:"Dela Gothic One";font-weight:400;color:var(--gold)}
.ck .shoe{position:absolute;left:6px;top:50%;width:13cqw;height:20cqw;transform:translateY(-50%) rotate(-8deg);border-radius:8px;background:linear-gradient(160deg,#e0263f,#6d0a1e);box-shadow:3px 3px 0 #4a0010,6px 6px 0 #2a0008,0 0 0 2px var(--gold)}
.ck .flipIn{animation:ckFlip .45s ease-out}
@keyframes ckFlip{0%{transform:rotateY(90deg) scale(.9)}100%{transform:none}}
.ck .env{display:grid;grid-template-columns:repeat(5,1fr);gap:2.5cqw;width:96%;align-items:center}
.ck .env button{position:relative;aspect-ratio:.72;border:none;border-radius:8px;padding:0;background:linear-gradient(165deg,#fff3d8,#e8c98a);box-shadow:0 3px 0 #8a6a3a,0 5px 8px #0006;transition:transform .2s}
.ck .env button::before{content:"";position:absolute;left:0;right:0;top:0;height:45%;background:linear-gradient(160deg,#f2d79a,#d8b064);clip-path:polygon(0 0,100% 0,50% 100%);border-radius:8px 8px 0 0}
.ck .env button::after{content:"";position:absolute;left:50%;top:38%;width:26%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff6b7b,#9a0a1e);box-shadow:0 1px 2px #0006}
.ck .env button.on{transform:translateY(-8px);box-shadow:0 0 0 3px var(--gold),0 3px 0 #8a6a3a,0 0 14px #ffd23f}
.ck .env button.dim{opacity:.35}
.ck .env .card{--w:100%;position:absolute;inset:0;z-index:2;width:100%;height:auto;aspect-ratio:1/1.42}
`);
const flipTo=async(ctx,spot,c)=>{ const el=cardEl(c,{cls:'flipIn'}); spot.replaceWith(el); return el; };
const cname=c=>`${SUITS[c.s].name}の${RANKS[c.r-1]}`;

// C01
casinoTable({id:'C01',rtp:'還元 95%',hist:{key:c=>c.s<2?'r':'k',cls:c=>c.s<2?'r':'k',cell:c=>`<img src="${IMG(SUITS[c.s].img)}">`},
  how:'赤か黒を選んで、ディーラーが山から1枚めくります。ふつう・ときめきは赤、抹茶きらり・こげは黒。当たれば総払出1.9倍。',
  idleMsg:'赤か黒を選んで 決定',
  picks:[{v:'r',cls:'red',html:`赤<small><img src="${IMG('t00')}"><img src="${IMG('t07')}"></small>`},{v:'k',cls:'blk',html:`黒<small><img src="${IMG('t29')}"><img src="${IMG('t23')}"></small>`}],
  scene:()=>`<div class="cardSpot"><div class="shoe"></div><div data-c></div><div class="lbl">めくった色が予想と同じなら <b>1.9倍</b></div></div>`,
  idle(ctx){ ctx.q('[data-c]').replaceWith(cardEl(null,{back:true})); ctx.q('.cardSpot .card')?.setAttribute('data-c',''); },
  async animate(ctx,c){
    ctx.msg('1枚めくる…'); Snd.drum(6); if(!await ctx.wait(600)) return;
    const el=await flipTo(ctx,ctx.q('[data-c]'),c); el.setAttribute('data-c',''); Snd.stop();
    if(!await ctx.wait(500)) return;
    const red=V2C.red(c); if((red?'r':'k')===ctx.pick) el.classList.add('glow'); else el.classList.add('dim');
    return `${cname(c)}　${red?'赤':'黒'}`;
  }});

// C02
casinoTable({id:'C02',rtp:'還元 95%',pickCols:4,hist:{key:c=>c.s,cls:c=>c.s<2?'r':'k',cell:c=>`<img src="${IMG(SUITS[c.s].img)}">`},
  how:'4つのマーク（ふつう・ときめき・抹茶きらり・こげ）から1つ選んで、ディーラーが1枚めくります。同じマークなら総払出3.8倍。',
  idleMsg:'マークを選んで 決定',
  picks:SUITS.map((s,i)=>({v:i,cls:i<2?'red':'blk',html:`<img src="${IMG(s.img)}"><small>${s.name}</small>`})),
  scene:()=>`<div class="cardSpot"><div class="shoe"></div><div data-c></div><div class="lbl">マークが同じなら <b>3.8倍</b></div></div>`,
  idle(ctx){ const b=cardEl(null,{back:true}); b.setAttribute('data-c',''); ctx.q('[data-c]').replaceWith(b); },
  async animate(ctx,c){
    ctx.msg('1枚めくる…'); Snd.drum(8); if(!await ctx.wait(800)) return;
    const el=await flipTo(ctx,ctx.q('[data-c]'),c); el.setAttribute('data-c',''); Snd.stop();
    if(!await ctx.wait(500)) return;
    el.classList.add(c.s===ctx.pick?'glow':'dim');
    return cname(c);
  }});

// C03
casinoTable({id:'C03',rtp:'還元 96.9%',pick0:null,
  how:'テーブルに招待状が5通。1通選ぶと開いて中の札が出ます。J・Q・K（絵札）なら総払出4.2倍。どれを選んでも確率は同じ12/52です。',
  idleMsg:'招待状を1通選んで 決定',
  scene:()=>`<div class="cardSpot" style="flex-direction:column;gap:6px"><div class="env">${[0,1,2,3,4].map(i=>`<button data-e="${i}"></button>`).join('')}</div><div class="lbl" style="position:static">絵札 <img src="${IMG('t37')}" style="height:16px;vertical-align:middle"><img src="${IMG('t32')}" style="height:16px;vertical-align:middle"><img src="${IMG('t03')}" style="height:16px;vertical-align:middle"> が出たら <b>4.2倍</b></div></div>`,
  idle(ctx){ ctx.q('.env').innerHTML=[0,1,2,3,4].map(i=>`<button data-e="${i}"></button>`).join(''); ctx.data.p=null; ctx.pick=null;
    ctx.q('.env').onclick=e=>{ const b=e.target.closest('[data-e]'); if(!b||ctx.busy()) return; Snd.click(); ctx.pick=+b.dataset.e; }; },
  draw(ctx){ ctx.q('.env')?.querySelectorAll('[data-e]').forEach(b=>b.classList.toggle('on',+b.dataset.e===ctx.pick)); },
  ready:ctx=>ctx.pick===null?'招待状を1通選んでください':'',
  async animate(ctx,c,p){
    const bs=[...ctx.q('.env').children]; bs.forEach((b,i)=>{ if(i!==p) b.classList.add('dim'); });
    ctx.msg('招待状をひらく…'); Snd.drum(8); if(!await ctx.wait(900)) return;
    const el=cardEl(c,{cls:'flipIn'}); bs[p].appendChild(el); Snd.stop();
    if(!await ctx.wait(500)) return;
    el.classList.add(c.r>=11?'glow':'dim');
    return cname(c);
  }});
})();
