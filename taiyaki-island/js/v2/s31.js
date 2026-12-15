/* S31 どっちの袋（統合仕様書2.3 第03章）
   楽しさ：たい焼きが入った袋を目で追い、3回の入れ替えのあとに当てる。
   料金で袋の数（6・4・3・2個）と入れ替えの速さ（100・85・70・55%）が変わる。 */
(function(){
const BAGS=[6,4,3,2], SPD=[1,.85,.7,.55];
v2css('s31Css',`
.s31 .paper{background:radial-gradient(ellipse at 50% 110%,#e8b070,#f6dcae 60%,#fff1d6)!important}
.s31 .stage{display:flex;flex-direction:column;align-items:center;justify-content:center}
.s31 .table{position:relative;width:98%;height:min(88%,86cqw);border-radius:14px}
.s31 .table::before{content:"";position:absolute;left:0;right:0;bottom:0;height:30%;border-radius:12px 12px 8px 8px;background:repeating-linear-gradient(90deg,#c8102e 0 18px,#a80c26 18px 36px);box-shadow:inset 0 5px 0 #ffd23f,inset 0 -6px 0 #6d0a1e,0 5px 0 #3a0410}
.s31 .table::after{content:"";position:absolute;left:10%;right:10%;top:30%;height:30%;border-radius:50%;background:radial-gradient(ellipse,#ffffff80,transparent 70%);pointer-events:none}
.s31 .bag{position:absolute;bottom:18%;z-index:2;width:var(--bw);aspect-ratio:.82;border:none;padding:0;background:none;transform:translateX(-50%);transition:left var(--sp) cubic-bezier(.45,0,.55,1),bottom var(--sp) cubic-bezier(.45,0,.55,1)}
.s31 .bag .body{position:absolute;left:4%;right:4%;bottom:0;height:78%;border-radius:38% 38% 30% 30%/30% 30% 26% 26%;background:radial-gradient(circle at 40% 35%,#e8c28a,#b8823a 70%,#8a5a1a);box-shadow:inset 0 -6px 0 #6a3a0a,inset 0 0 0 3px #5a2a06}
.s31 .bag .neck{position:absolute;left:32%;right:32%;top:8%;height:22%;border-radius:30% 30% 10% 10%;background:linear-gradient(180deg,#d9a85a,#a8722a);box-shadow:inset 0 0 0 3px #5a2a06}
.s31 .bag .rope{position:absolute;left:26%;right:26%;top:26%;height:8%;border-radius:4px;background:#c8102e;box-shadow:0 0 0 2px #6d0a1e;z-index:2}
.s31 .bag b{position:absolute;left:0;right:0;bottom:16%;text-align:center;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(12px,4cqw,18px);color:#5a2a06;opacity:.7}
.s31 .bag.up{bottom:40%}
.s31 .bag.pick .rope{background:var(--gold);box-shadow:0 0 0 2px #6d0a1e,0 0 10px #ffd23f}
.s31 .bag:active{filter:brightness(1.1)}
.s31 .ty{position:absolute;width:calc(var(--bw)*.8);transform:translate(-50%,0);z-index:4;transition:left .3s,bottom .45s cubic-bezier(.3,1.4,.5,1),opacity .2s;filter:drop-shadow(0 3px 3px #0005);pointer-events:none}
.s31 .host{position:absolute;left:50%;top:4%;width:28%;z-index:1;transform:translateX(-50%);filter:drop-shadow(0 3px 2px #0004)}
`);
let pos=[], n=0;
function layout(ctx){ const bs=ctx.q('.table').querySelectorAll('.bag'); bs.forEach((b,i)=>{ b.style.left=((pos[i]+.5)/n*100)+'%'; }); }
function build(ctx){ n=BAGS[ctx.idx]; pos=[...Array(n).keys()];
  const bw=Math.min(30,98/n);
  ctx.q('.table').style.setProperty('--bw',bw+'%');
  ctx.q('.table').innerHTML=`<img class="host" data-host src="${IMG('t28')}">`+Array.from({length:n},(_,i)=>`<button class="bag" data-b="${i}"><div class="neck"></div><div class="body"></div><div class="rope"></div><b>${i+1}</b></button>`).join('')+`<img class="ty" data-ty src="${IMG('t02')}" style="opacity:0">`;
  layout(ctx); }
smallMachine({id:'S31',no:'S31',name:'どっちの袋',img:'t28',btnImg:'t02',sec:8,prices:[50,100,150,200],
  note:(p,k)=>`${BAGS[k]}袋 ${Math.round(SPD[k]*100)}%`,go:'はじめ',glow:'袋のひも',idleMsg:'袋の数を選んで はじめ',
  how:`たい焼きがどれか1つの袋に入ります。袋が<b>3回</b>入れ替わったあと、たい焼きが入っている袋をタップします。<br>料金で袋の数と入れ替えの速さが変わります（50は6袋・速さ100%、100は4袋・85%、150は3袋・70%、200は2袋・55%）。<br>当てれば成功です。`,
  scene:()=>`<div class="table"></div>`,
  idle(ctx){ build(ctx); ctx.hud(`${n}袋　入れ替え3回`); },
  async play(ctx){
    build(ctx);
    const tb=ctx.q('.table'), bags=[...tb.querySelectorAll('.bag')], ty=ctx.q('[data-ty]');
    const sp=.55/SPD[ctx.idx]; tb.style.setProperty('--sp',sp+'s');
    const real=ri(n);
    // たい焼きが袋に飛びこむ
    ctx.msg('たい焼きが袋に入るよ'); ty.style.transition='none'; ty.style.left=((pos[real]+.5)/n*100)+'%'; ty.style.bottom='86%'; ty.style.opacity='1';
    if(!await ctx.wait(500)) return {}; ty.style.transition=''; Snd.tone(700,.1,'triangle',.06,0,.5);
    bags[real].classList.add('up'); ty.style.bottom='44%'; if(!await ctx.wait(500)) return {};
    ty.style.opacity='0'; bags[real].classList.remove('up'); if(!await ctx.wait(500)) return {};
    ctx.msg('よく見て…',true);
    for(let s=0;s<3;s++){
      let a=ri(n), b=ri(n-1); if(b>=a) b++;
      const ia=pos.indexOf(a), ib=pos.indexOf(b); // ia,ib は袋の番号（その位置にいる袋）
      pos[ia]=b; pos[ib]=a;
      bags[ia].classList.add('up'); layout(ctx); Snd.tone(400+s*80,.12,'triangle',.05);
      if(!await ctx.wait(sp*1000*.55)) return {}; bags[ia].classList.remove('up');
      if(!await ctx.wait(sp*1000*.6)) return {};
    }
    ctx.msg('どの袋？ タップして',true); ctx.btn('袋を選ぶ',true); ctx.q('[data-host]').src=IMG('t04');
    const sel=await new Promise(res=>{ tb.onclick=e=>{ const b=e.target.closest('[data-b]'); if(b) res(+b.dataset.b); }; const iv=setInterval(()=>{ if(!ctx.alive()){ clearInterval(iv); res(null); } },300); });
    tb.onclick=null; if(sel==null||!ctx.alive()) return {};
    Snd.click(); bags[sel].classList.add('pick');
    const ok=sel===real;
    bags[real].classList.add('up'); ty.style.left=((pos[real]+.5)/n*100)+'%'; ty.style.opacity='1'; ty.style.bottom='76%'; ty.src=IMG(ok?'t04':'t11');
    ctx.q('[data-host]').src=IMG(ok?'t15':'t12');
    ctx.pop(ok?'あたり！':'ちがう袋',ok,tb);
    if(!await ctx.wait(1200)) return {};
    return {ok,face:ok?'t04':'t11',tip:ok?'':`たい焼きは${real+1}番の袋でした。入れ替わる2つの袋のうち、持ち上がった方を追うと見失いにくくなります。`};
  },
});
})();
