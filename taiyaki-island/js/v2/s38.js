/* S38 倉庫の一筆書き（統合仕様書2.3 第03章）
   楽しさ：4×4の倉庫の床を、たい焼きが上下左右に一筆で全部の空きマスを通る道を探す。通ったマスには焼き印。
   やり直しは何度でも自由（20秒以内）。料金で正解の最初の0・2・4・6歩が見える。 */
(function(){
const HINT=[0,2,4,6], T=20;
function makeMap(){ // 必ず解がある配置：長さ13〜15のランダムな一筆の道を作り、通らなかったマスを荷物置き場にする
  const nb=i=>{ const r=i>>2,c=i&3; return [[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([a,b])=>a>=0&&a<4&&b>=0&&b<4).map(([a,b])=>a*4+b); };
  for(;;){ const L=13+ri(3), st=ri(16), path=[st], seen=new Set([st]); let steps=0;
    // 戻りながら探す（4×4なので一瞬で見つかる。念のため手数に上限）
    const dfs=()=>{ if(path.length===L) return true; if(++steps>4000) return false;
      const op=shuffle(nb(path[path.length-1]).filter(j=>!seen.has(j)));
      for(const j of op){ seen.add(j); path.push(j); if(dfs()) return true; path.pop(); seen.delete(j); }
      return false; };
    if(dfs()) return {path,block:[...Array(16).keys()].filter(i=>!seen.has(i))}; }
}
v2css('s38Css',`
.s38 .paper{background:linear-gradient(180deg,#5a4a3a,#3a2e24)!important}
.s38 .stage{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:4px 6px 14px}
.s38 .floor{position:relative;width:min(84cqw,calc(100cqh - 80px));aspect-ratio:1;display:grid;grid-template-columns:repeat(4,1fr);gap:3px;padding:5px;border-radius:10px;background:#2a2018;box-shadow:inset 0 0 0 3px #8a6a3a,0 5px 0 #1a120a}
.s38 .c{position:relative;border:none;padding:0;border-radius:5px;background:linear-gradient(135deg,#c8a878,#a88858);box-shadow:inset 0 0 0 2px #7a5a2a}
.s38 .c.box{background:linear-gradient(135deg,#a86a2a,#7a4a1a);box-shadow:inset 0 0 0 3px #4a2a0a}
.s38 .c.box::before,.s38 .c.box::after{content:"";position:absolute;background:#4a2a0a}
.s38 .c.box::before{left:10%;right:10%;top:48%;height:4%}.s38 .c.box::after{top:10%;bottom:10%;left:48%;width:4%}
.s38 .c.v{background:linear-gradient(135deg,#e8b878,#c89858)}
.s38 .c.v::after{content:"";position:absolute;left:18%;top:22%;width:64%;height:56%;background:url(${IMG('t00')}) center/contain no-repeat;opacity:.38;filter:sepia(1) saturate(3) hue-rotate(-20deg) brightness(.6)}
.s38 .c.lit.v::after{opacity:.9;filter:drop-shadow(0 0 4px #ffd23f) sepia(1) saturate(3) hue-rotate(-20deg) brightness(.8)}
.s38 .c.can{box-shadow:inset 0 0 0 3px #ffd23f}
.s38 .c b{position:absolute;right:4px;top:2px;font-family:"Dela Gothic One";font-weight:400;font-size:clamp(10px,3cqw,12px);color:#6d0a1e;z-index:2}
.s38 .c.hint{box-shadow:inset 0 0 0 3px #7fe0a6}
.s38 .ty{position:absolute;width:20%;z-index:3;pointer-events:none;transform:translate(-50%,-50%);transition:left .14s,top .14s;filter:drop-shadow(0 3px 2px #0008)}
.s38 .bar{flex:none;display:flex;align-items:center;gap:10px;font-weight:800;font-size:clamp(11px,3.4cqw,13px);color:#ffe9d6}
.s38 .redo{padding:5px 12px;border:none;border-radius:14px;background:#fff;box-shadow:0 3px 0 #8a6a3a;font-weight:800;font-size:12px;color:#6d0a1e}
.s38 .redo:active{transform:translateY(2px);box-shadow:0 1px 0 #8a6a3a}
`);
smallMachine({id:'S38',no:'S38',name:'倉庫の一筆書き',img:'t37',btnImg:'t38',sec:20,prices:[50,100,150,200],
  note:(p,k)=>`見本${HINT[k]}歩`,go:'はじめ',glow:'床の足跡',idleMsg:'見本の歩数を選んで はじめ',
  how:`倉庫の床を、たい焼きが<b>上下左右</b>に1マスずつ進みます。進みたいマスをタップ。通ったマスには焼き印が残り、もう通れません。<br>荷物のないマスを<b>全部一筆で</b>通れば成功。行き詰まったら「やり直し」で何度でも最初から。時間は20秒です。<br>料金で正解の最初の0・2・4・6歩が見えます。`,
  scene:()=>`<div class="floor" data-fl></div><div class="bar"><span data-left></span><button class="redo" data-redo>やり直し</button></div>`,
  idle(ctx){ ctx.hud(`見本 ${HINT[ctx.idx]}歩`); if(!ctx.data.M0) ctx.data.M0=makeMap(); draw(ctx,ctx.data.M0,[ctx.data.M0.path[0]],HINT[ctx.idx]); ctx.q('[data-redo]').style.visibility='hidden'; ctx.q('[data-left]').textContent=''; },
  async play(ctx){
    const M=makeMap(), H=HINT[ctx.idx], free=16-M.block.length; let trail=[M.path[0]], res=null, tries=1;
    const tm=ctx.timer(); draw(ctx,M,trail,H);
    ctx.msg('となりのマスをタップで進む',true); ctx.btn('タップで進む',true);
    const fl=ctx.q('[data-fl]'), redo=ctx.q('[data-redo]'); redo.style.visibility='visible';
    const left=()=>ctx.q('[data-left]').textContent=`のこり ${free-trail.length}マス`; left();
    fl.onpointerdown=e=>{ const b=e.target.closest('.c'); if(!b||res) return; e.preventDefault(); const j=+b.dataset.i, cur=trail[trail.length-1];
      if(!b.classList.contains('can')){ if(j!==cur) Snd.tone(160,.05,'square',.03); return; }
      trail.push(j); Snd.tone(500+trail.length*30,.05,'triangle',.05); draw(ctx,M,trail,H); left();
      if(trail.length===free) res='ok'; else if(!fl.querySelector('.can')){ ctx.say('行き止まり',50,30); Snd.lose(); } };
    redo.onclick=()=>{ if(res) return; tries++; trail=[M.path[0]]; draw(ctx,M,trail,H); left(); Snd.click(); };
    const r=await ctx.frame(t=>{ tm.set(1-t/T); if(res) return res; if(t>T) return 'time'; });
    fl.onpointerdown=null; redo.onclick=null; tm.remove(); redo.style.visibility='hidden';
    if(r==null) return {};
    if(r==='ok'){ fl.querySelectorAll('.c.v').forEach((c,i)=>setTimeout(()=>c.classList.add('lit'),i*40)); Snd.win(); ctx.pop('全部通った！',true); }
    else { draw(ctx,M,M.path,0,true); ctx.pop('時間切れ',false); }
    if(!await ctx.wait(1300)) return {};
    if(r==='ok') return {ok:true,label:tries===1?'やり直しなし':'',face:'t04'};
    return {ok:false,face:'t13',failMsg:'時間切れ',tip:'正解の一例を床に出しました。角や行き止まりのマスは、最後に回すか先に通るかを先に決めると迷いにくいです。'};
  },
});
function draw(ctx,M,trail,H,showAll){ const fl=ctx.q('[data-fl]'); const cur=trail[trail.length-1], seen=new Set(trail);
  const nb=i=>{ const r=i>>2,c=i&3; return [[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([a,b])=>a>=0&&a<4&&b>=0&&b<4).map(([a,b])=>a*4+b); };
  const can=new Set(nb(cur).filter(j=>!seen.has(j)&&!M.block.includes(j)));
  const hint=new Map(M.path.slice(1,H+1).map((j,k)=>[j,k+1]));
  fl.innerHTML=[...Array(16).keys()].map(i=>{ const box=M.block.includes(i), v=seen.has(i);
    const num=showAll?M.path.indexOf(i)+1:hint.get(i);
    return `<button class="c ${box?'box':''} ${v?'v':''} ${can.has(i)&&!showAll?'can':''} ${hint.has(i)&&!v&&!showAll?'hint':''}" data-i="${i}">${num&&!box?`<b>${num}</b>`:''}</button>`; }).join('')+`<img class="ty" data-ty src="${IMG('t37')}">`;
  const ty=fl.querySelector('[data-ty]'), r=cur>>2, c=cur&3; ty.style.left=`calc(5px + (100% - 10px)*${(c+.5)/4})`; ty.style.top=`calc(5px + (100% - 10px)*${(r+.5)/4})`;
}
})();
