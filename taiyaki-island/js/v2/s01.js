/* S01 じゃんけん横丁（統合仕様書2.3 第03章）
   楽しさ：手を何本出すかで、当たりやすさと失うものを自分で決める。1手50、各手1回まで。
   勝つ手を含めば的中。総払出は1手でも2手でも150（銀300・金750）。1手は1/3、2手は2/3。3手は必ず150。 */
(function(){
const HANDS=['グー','チョキ','パー'];
// 手の形は線と面で描く（絵文字は使わない）
const HAND_SVG=[
  `<svg viewBox="0 0 60 60"><rect x="12" y="16" width="36" height="32" rx="12" fill="#ffe2b8" stroke="#6d0a1e" stroke-width="3"/><path d="M21 17v13M30 16v14M39 17v13" stroke="#6d0a1e" stroke-width="2.4" stroke-linecap="round"/><path d="M12 32c-5 0-6 8 0 9" fill="#ffe2b8" stroke="#6d0a1e" stroke-width="3"/></svg>`,
  `<svg viewBox="0 0 60 60"><rect x="15" y="4" width="10" height="30" rx="5" fill="#ffe2b8" stroke="#6d0a1e" stroke-width="3" transform="rotate(-12 20 30)"/><rect x="33" y="4" width="10" height="30" rx="5" fill="#ffe2b8" stroke="#6d0a1e" stroke-width="3" transform="rotate(12 38 30)"/><rect x="13" y="28" width="34" height="26" rx="11" fill="#ffe2b8" stroke="#6d0a1e" stroke-width="3"/><path d="M24 30v10M35 30v10" stroke="#6d0a1e" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  `<svg viewBox="0 0 60 60">${[[13,-26],[22,-9],[31,0],[40,9]].map(([x,a])=>`<rect x="${x}" y="4" width="9" height="28" rx="4.5" fill="#ffe2b8" stroke="#6d0a1e" stroke-width="3" transform="rotate(${a/3} ${x+4} 32)"/>`).join('')}<rect x="5" y="24" width="9" height="20" rx="4.5" fill="#ffe2b8" stroke="#6d0a1e" stroke-width="3" transform="rotate(-40 9 40)"/><rect x="12" y="26" width="38" height="28" rx="13" fill="#ffe2b8" stroke="#6d0a1e" stroke-width="3"/></svg>`];
v2css('s01Css',`
.s01 .stage{display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:4px 8px 10px}
.s01 .sign{position:relative;width:min(80cqw,62cqh);flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
.s01 .board{position:absolute;inset:6% 4% 10%;border-radius:18px;background:linear-gradient(180deg,#8a4b0f,#5a2a06);box-shadow:inset 0 0 0 4px #ffd23f,inset 0 0 0 7px #5a2a06,0 6px 0 #3a1a00}
.s01 .board::before{content:"じゃんけん横丁";position:absolute;left:50%;top:-12px;transform:translateX(-50%);font-family:"Dela Gothic One";font-size:clamp(11px,3.6cqw,15px);color:#fff;background:#c8102e;border-radius:8px;padding:1px 10px;box-shadow:0 2px 0 #6d0a1e;white-space:nowrap}
.s01 .boss{position:relative;z-index:2;height:78%;max-width:52%;object-fit:contain;margin-right:22%;filter:drop-shadow(0 4px 4px #0006);transform-origin:50% 90%}
.s01 .boss.shake{animation:s01s .18s ease-in-out 3}
@keyframes s01s{50%{transform:rotate(-8deg) translateY(-4%)}}
.s01 .opp{position:absolute;z-index:3;right:8%;top:50%;width:30%;aspect-ratio:1;transform:translateY(-50%);border-radius:50%;background:radial-gradient(circle,#fff8ea,#ffe2a0);box-shadow:0 0 0 3px #6d0a1e,0 4px 0 #6d0a1e;display:flex;align-items:center;justify-content:center;font-family:"Dela Gothic One";font-size:clamp(24px,9cqw,40px);color:#6d0a1e}
.s01 .opp svg{width:78%}
.s01 .opp.show{animation:pop .3s}
.s01 .hands{flex:none;width:100%;display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.s01 .hands button{position:relative;height:clamp(64px,24cqh,96px);border:none;border-radius:16px;background:linear-gradient(180deg,#fff8ea,#f3dcb0);box-shadow:0 0 0 3px #8a4b0f,0 4px 0 #8a4b0f;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0}
.s01 .hands svg{height:70%;max-width:80%}
.s01 .hands b{font-family:"Dela Gothic One";font-weight:400;font-size:clamp(11px,3.4cqw,13px);color:#6d0a1e;line-height:1}
.s01 .hands button.on{background:linear-gradient(180deg,#fff1b8,#ffc23a);box-shadow:0 0 0 3px #c8102e,0 4px 0 #6d0a1e,0 0 14px #ffb02a;transform:translateY(-3px)}
.s01 .hands button.win{animation:pop .4s ease-in-out 2;box-shadow:0 0 0 4px var(--gold),0 0 22px #ffd23f}
.s01 .hands button.dim{opacity:.45}
.s01 .hands button i{position:absolute;right:6px;top:4px;font-style:normal;font-family:"Dela Gothic One";font-size:10px;color:#c8102e}
`);
let pick=[];
const need=ctx=>ctx.idx+1;
function draw(ctx){
  const n=need(ctx); if(n===3) pick=[0,1,2]; while(pick.length>n) pick.shift();
  ctx.q('.hands').querySelectorAll('button').forEach((b,k)=>{ b.classList.toggle('on',pick.includes(k)); b.classList.remove('win','dim'); });
  ctx.hud(`手を${n}つ選ぶ　${pick.length} / ${n}`);
}
smallMachine({id:'S01',no:'S01',name:'じゃんけん横丁',img:'t03',sec:5,kind:'luck',prices:[50,100,150],fixed:[150,300,750],even:{price:150,pay:150},
  note:(p,k)=>`${k+1}手`+(k===0?' 1/3':k===1?' 2/3':' 確実'),go:'じゃんけん',glow:'扇',idleMsg:'出す手を選んで じゃんけん',
  how:`看板のたい焼き大将とじゃんけん。<b>出す手の数</b>を自分で決めます（1手50あんこ、同じ手は1回まで）。<br>出した手の中に<b>勝つ手</b>があれば当たり。あいこだけでは戻りません。相手は毎回3つの手から同じ確率で出します。<br>1手は1/3で総払出150、2手は2/3で150、3手は必ず150（元返し）。<br>当たると扇が開き、銀なら2倍、金なら5倍。`,
  scene:()=>`<div class="sign"><div class="board"></div><img class="boss" src="${IMG('t03')}"><div class="opp" data-opp>?</div></div>
    <div class="hands">${HANDS.map((n,k)=>`<button data-h="${k}">${HAND_SVG[k]}<b>${n}</b></button>`).join('')}</div>`,
  idle(ctx){
    const hs=ctx.q('.hands'); if(!hs.onclick) hs.onclick=e=>{ const b=e.target.closest('[data-h]'); if(!b||ctx.data.lock) return; const k=+b.dataset.h, n=need(ctx); if(n===3) return; Snd.click();
      if(pick.includes(k)) pick=pick.filter(x=>x!==k); else { pick.push(k); while(pick.length>n) pick.shift(); } draw(ctx); };
    ctx.q('[data-opp]').innerHTML='?'; ctx.data.lock=false; draw(ctx);
  },
  ready:ctx=>pick.length===need(ctx)?null:`手をあと${need(ctx)-pick.length}つ選んでね`,
  async play(ctx){
    ctx.data.lock=true; const mine=[...pick].sort();
    const opp=ri(3); // 0グー 1チョキ 2パー。勝つ手は (opp+2)%3
    const win=(opp+2)%3, ok=mine.includes(win);
    const boss=ctx.q('.boss'), o=ctx.q('[data-opp]');
    for(const w of ['じゃん','けん']){ ctx.msg(w,true); o.innerHTML='?'; boss.classList.remove('shake'); void boss.offsetWidth; boss.classList.add('shake'); Snd.tone(520,.08,'square',.05); if(!await ctx.wait(450)) return {}; }
    ctx.msg('ぽん！',true); o.innerHTML=HAND_SVG[opp]; o.classList.remove('show'); void o.offsetWidth; o.classList.add('show'); Snd.stop();
    const bs=ctx.q('.hands').querySelectorAll('button');
    bs.forEach((b,k)=>{ if(k===win&&mine.includes(k)) b.classList.add('win'); else if(!mine.includes(k)) b.classList.add('dim'); });
    boss.src=IMG(ok?'t15':'t04');
    if(!await ctx.wait(900)) return {};
    boss.src=IMG('t03');
    return {ok,label:ok?`${HANDS[win]}で勝ち`:'',face:ok?'t02':'t04',
      tip:ok?(mine.length===3?'3手は必ず元返しです。':'')
        :`大将は${HANDS[opp]}。勝てる手は${HANDS[win]}でした。`+(mine.length===1?'2手にすると当たりやすくなりますが、1回の差額は小さくなります。':'')};
  },
});
})();
