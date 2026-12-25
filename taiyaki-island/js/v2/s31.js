/* S31 どの袋に？（12-23 森さん「あんこ入れるほど動きが遅くなる」「中のたい焼きの絵によって報酬がかわる」、12-25「どの袋に？に」「５個の袋が動く」）
   袋は5つ。たい焼きがどれかに入り、5つの袋がいっせいに入れ替わる。入れたあんこ（100〜400）で動きが遅くなり、100だと目で追えない速さ。
   当てると袋が開いて、中のたい焼きが見える。報酬はそのたい焼きの絵で決まる（入れた額では変わらない）。 */
(function(){
const MOVE=[.12,.26,.42,.62], SPN=['とても速い','速い','ふつう','ゆっくり'], MOVES=6, N=5;
// 中のたい焼き：こげ・ふつう・ときめき・抹茶きらり。報酬の平均は440（でたらめに選ぶと当たりは5回に1回）
const PRIZE=[{img:'t23',name:'こげ',pay:200,w:40},{img:'t00',name:'ふつう',pay:300,w:30},{img:'t07',name:'ときめき',pay:600,w:20},{img:'t29',name:'抹茶きらり',pay:1500,w:10}];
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
.s31 .bag.open .neck,.s31 .bag.open .rope{opacity:0}
.s31 .bag.open .body{border-radius:12% 12% 30% 30%/10% 10% 26% 26%}
.s31 .ty.sil{filter:brightness(0) opacity(.55)}
.s31 .prize{position:absolute;left:50%;top:6%;transform:translateX(-50%);z-index:6;font-family:"Dela Gothic One";font-size:clamp(16px,5.4cqw,24px);color:#fff;-webkit-text-stroke:2px #6d0a1e;paint-order:stroke fill;white-space:nowrap}
.s31 .bag.pick .rope{background:var(--gold);box-shadow:0 0 0 2px #6d0a1e,0 0 10px #ffd23f}
.s31 .bag:active{filter:brightness(1.1)}
.s31 .ty{position:absolute;width:calc(var(--bw)*.8);transform:translate(-50%,0);z-index:4;transition:left .3s,bottom .45s cubic-bezier(.3,1.4,.5,1),opacity .2s;filter:drop-shadow(0 3px 3px #0005);pointer-events:none}
.s31 .host{position:absolute;left:50%;top:4%;width:28%;z-index:1;transform:translateX(-50%);filter:drop-shadow(0 3px 2px #0004)}
`);

let pos=[...Array(N).keys()];
const X=k=>(10+k*20);
function layout(ctx){ ctx.q('.table').querySelectorAll('.bag').forEach((b,i)=>{ b.style.left=X(pos[i])+'%'; }); }
function build(ctx){ pos=[...Array(N).keys()];
  const tb=ctx.q('.table'); tb.style.setProperty('--bw','18%');
  tb.innerHTML=`<img class="host" data-host src="${IMG('t28')}">`+pos.map(i=>`<button class="bag" data-b="${i}"><div class="neck"></div><div class="body"></div><div class="rope"></div></button>`).join('')+`<img class="ty sil" data-ty src="${IMG('t02')}" style="opacity:0;bottom:86%">`;
  layout(ctx); }
function drawPrize(){ let x=Math.random()*PRIZE.reduce((a,p)=>a+p.w,0), i=0; while(x>=PRIZE[i].w){ x-=PRIZE[i].w; i++; } return PRIZE[i]; }
smallMachine({id:'S31',no:'S31',name:'どの袋に？',img:'t28',btnImg:'t02',sec:9,prices:[100,200,300,400],maxPay:1500,
  note:(p,k)=>`動き ${SPN[k]}`,go:'はじめ',
  how:`たい焼きが5つの袋のどれかに入ります。5つの袋がいっせいに何度も入れ替わったあと、たい焼きが入っている袋をタップします。<br>当てると袋が開いて、中のたい焼きが見えます。もらえるあんこはたい焼きの絵で決まります（こげ200・ふつう300・ときめき600・抹茶きらり1,500）。<br>あんこを多く入れるほど、袋の動きがゆっくりになります。`,
  scene:()=>`<div class="table"></div>`,
  idle(ctx){ build(ctx); ctx.hud(''); },
  async play(ctx){
    build(ctx);
    const tb=ctx.q('.table'), bags=[...tb.querySelectorAll('.bag')], ty=ctx.q('[data-ty]');
    const sp=MOVE[ctx.idx]; tb.style.setProperty('--sp',sp+'s');
    const real=ri(N), prize=drawPrize();
    ctx.msg('たい焼きが袋に入るよ'); ty.style.transition='none'; ty.style.left=X(pos[real])+'%'; ty.style.bottom='86%'; ty.style.opacity='1';
    if(!await ctx.wait(500)) return {}; ty.style.transition=''; Snd.tone(700,.1,'triangle',.06,0,.5);
    bags[real].classList.add('up'); ty.style.bottom='44%'; if(!await ctx.wait(500)) return {};
    ty.style.opacity='0'; bags[real].classList.remove('up'); if(!await ctx.wait(600)) return {};
    ctx.msg('よく見て…',true);
    for(let s=0;s<MOVES;s++){
      // 5つとも別の場所へ動かす。半分くらいは持ち上げて、すれちがいが見えるようにする
      let np; do{ np=[...pos].sort(()=>Math.random()-.5); }while(np.some((v,i)=>v===pos[i]));
      pos=np; bags.forEach(b=>{ if(Math.random()<.5) b.classList.add('up'); });
      layout(ctx); Snd.tone(400+s*40,.08,'triangle',.05);
      if(!await ctx.wait(sp*1000*.55)) return {}; bags.forEach(b=>b.classList.remove('up'));
      if(!await ctx.wait(sp*1000*.6)) return {};
    }
    ctx.msg('どの袋？ タップして',true); ctx.btn('袋を選ぶ',true); ctx.q('[data-host]').src=IMG('t04');
    const sel=await new Promise(res=>{ tb.onclick=e=>{ const b=e.target.closest('[data-b]'); if(b) res(+b.dataset.b); }; const iv=setInterval(()=>{ if(!ctx.alive()){ clearInterval(iv); res(null); } },300); });
    tb.onclick=null; if(sel==null||!ctx.alive()) return {};
    Snd.click(); bags[sel].classList.add('pick');
    const ok=sel===real;
    bags[real].classList.add('up','open'); ty.classList.toggle('sil',!ok); ty.src=IMG(ok?prize.img:'t02');
    ty.style.left=X(pos[real])+'%'; ty.style.opacity='1'; ty.style.bottom='60%';
    ctx.q('[data-host]').style.opacity=ok?'0':'1'; ctx.q('[data-host]').src=IMG(ok?'t15':'t12');
    if(ok){ tb.insertAdjacentHTML('beforeend',`<div class="prize">${prize.name}　${fmt(prize.pay)} あんこ</div>`); }
    if(!ok) ctx.pop('ちがう袋',false,tb); else Snd.coin();
    if(ok&&prize.pay>=1500) party(1500);
    if(!await ctx.wait(1500)) return {};
    return {ok,pay:ok?prize.pay:0,face:ok?prize.img:'t11',tip:ok?'':'あんこを多く入れるほど、袋の動きがゆっくりになって追いやすくなります。'};
  },
});
})();
