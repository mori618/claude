/* S80 ネオン看板屋（統合仕様書2.3 第03章）
   楽しさ：3×3の電球を押すと、自分と上下左右が入れ替わる。全部つけると、パネル越しにたい焼き1匹の看板が浮かぶ。
   問題は全灯から4か所押した形なので、正解は1通りで最短4手。6手以内。料金で正解の最初の0・1・2・3手が見える。30秒。 */
(function(){
const HINT=[0,1,2,3], MAXM=6, T=30, ART=['t00','t02','t04','t07','t08','t11','t29','t30'];
const tog=(b,i)=>{ const r=Math.floor(i/3), c=i%3; [[r,c],[r-1,c],[r+1,c],[r,c-1],[r,c+1]].forEach(([a,d])=>{ if(a>=0&&a<3&&d>=0&&d<3) b[a*3+d]^=1; }); };
v2css('s80Css',`
.s80 .paper{background:radial-gradient(ellipse at 50% 30%,#2a1a4a,#0e0818 80%)!important}
.s80 .stage{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:4px 6px 14px}
.s80 .sign{position:relative;width:min(78cqw,calc(100cqh - 90px));aspect-ratio:1;padding:6px;border-radius:14px;background:#14101e;box-shadow:0 0 0 4px #3a2a5a,0 0 0 7px #ff4aa0,0 6px 0 7px #0006;transition:box-shadow .3s}
.s80 .sign.lit{box-shadow:0 0 0 4px #3a2a5a,0 0 0 7px #ffd23f,0 0 30px 10px #ffd23f88}
.s80 .grid{position:absolute;inset:6px;display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
.s80 .b{position:relative;border:none;padding:0;border-radius:8px;overflow:hidden;background:#1e1830;box-shadow:inset 0 0 0 2px #3a2a5a}
.s80 .b .art{position:absolute;inset:0;background-size:300% 300%;opacity:.08;filter:grayscale(1) brightness(.6);transition:opacity .15s,filter .15s}
.s80 .b.on{background:#3a1a3a;box-shadow:inset 0 0 0 2px #ff9ad0,0 0 10px #ff4aa0}
.s80 .b.on .art{opacity:1;filter:drop-shadow(0 0 3px #fff)}
.s80 .b .bulb{position:absolute;left:50%;top:50%;width:18%;aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%);background:#3a3050;box-shadow:inset 0 0 0 2px #5a4a7a;transition:all .15s}
.s80 .b.on .bulb{opacity:0}
.s80 .b b{position:absolute;left:4px;top:2px;z-index:2;min-width:18px;height:18px;border-radius:9px;background:#7fe0a6;color:#0e2a18;font-family:"Dela Gothic One";font-weight:400;font-size:11px;line-height:18px;text-align:center}
.s80 .b:active{transform:scale(.96)}
.s80 .moves{flex:none;display:flex;gap:5px;align-items:center;font-weight:800;font-size:clamp(11px,3.4cqw,13px);color:#ffe9d6}
.s80 .moves i{width:14px;height:14px;border-radius:50%;background:#ff4aa0;box-shadow:0 0 6px #ff4aa0}
.s80 .moves i.u{background:#3a2a5a;box-shadow:none}
`);
smallMachine({id:'S80',no:'S80',name:'ネオン看板屋',img:'t29',btnImg:'t29',sec:30,prices:[50,100,150,200],
  note:(p,k)=>`見本${HINT[k]}手`,go:'はじめ',glow:'看板の縁',idleMsg:'見本の手数を選んで はじめ',
  how:`3×3の電球をタップすると、<b>押した所と上下左右</b>の点灯が入れ替わります。<br>全部つけると、パネル越しにたい焼きの看板が浮かび上がります。どの問題も<b>最短4手</b>。<b>6手以内</b>に全部つければ成功、4手なら最短記録です。時間は30秒。<br>料金で正解の最初の0・1・2・3手が見えます（押す順番は自由）。`,
  scene:()=>`<div class="sign" data-sg><div class="grid" data-gr></div></div><div class="moves" data-mv></div>`,
  idle(ctx){ ctx.hud(`見本 ${HINT[ctx.idx]}手　6手以内`); if(!ctx.data.b0){ const b=Array(9).fill(1); shuffle([...Array(9).keys()]).slice(0,4).forEach(i=>tog(b,i)); ctx.data.b0=b; ctx.data.a0=ART[ri(ART.length)]; }
    draw(ctx,ctx.data.b0,ctx.data.a0,[]); ctx.q('[data-sg]').classList.remove('lit'); ctx.q('[data-mv]').innerHTML=''; },
  async play(ctx){
    const sol=shuffle([...Array(9).keys()]).slice(0,4), b=Array(9).fill(1); sol.forEach(i=>tog(b,i));
    const art=ART[ri(ART.length)], H=sol.slice(0,HINT[ctx.idx]); let used=0, tap=null; const tm=ctx.timer();
    const mv=ctx.q('[data-mv]'), gr=ctx.q('[data-gr]'); ctx.q('[data-sg]').classList.remove('lit');
    const upd=()=>{ draw(ctx,b,art,H.filter(i=>!ctx.data.pressed?.has(i))); mv.innerHTML=`のこり${MAXM-used}手 `+Array.from({length:MAXM},(_,i)=>`<i class="${i<used?'u':''}"></i>`).join(''); };
    ctx.data.pressed=new Set(); upd();
    ctx.msg('電球をタップ　全部つけたら完成',true); ctx.btn('タップで切替',true);
    gr.onpointerdown=e=>{ const x=e.target.closest('.b'); if(!x) return; e.preventDefault(); tap=+x.dataset.i; };
    const r=await ctx.frame(t=>{ tm.set(1-t/T);
      if(tap!=null){ const i=tap; tap=null; used++; tog(b,i); ctx.data.pressed.has(i)?ctx.data.pressed.delete(i):ctx.data.pressed.add(i); Snd.tone(b[i]?1200:500,.05,'square',.04); upd();
        if(b.every(Boolean)) return 'ok'; if(used>=MAXM) return 'out'; }
      if(t>T) return 'time'; });
    gr.onpointerdown=null; tm.remove();
    if(r==null) return {};
    if(r==='ok'){ ctx.q('[data-sg]').classList.add('lit'); Snd.win(); ctx.pop(used===4?'最短4手！':'点灯！',true); }
    else { ctx.pop(r==='time'?'時間切れ':'6手使い切った',false); draw(ctx,b,art,sol); }
    if(!await ctx.wait(1300)) return {};
    if(r==='ok') return {ok:true,label:used===4?'最短記録':'',face:'t29'};
    return {ok:false,face:'t34',failMsg:r==='time'?'時間切れ':'手数切れ',tip:'正解の場所に番号を出しました。同じ電球を2回押すと元に戻るので、押す場所は4つで、順番は関係ありません。'};
  },
});
function draw(ctx,b,art,hint){ const gr=ctx.q('[data-gr]');
  gr.innerHTML=b.map((v,i)=>{ const r=Math.floor(i/3), c=i%3, k=hint.indexOf(i);
    return `<button class="b ${v?'on':''}" data-i="${i}"><div class="art" style="background-image:url(${IMG(art)});background-position:${c*50}% ${r*50}%"></div><i class="bulb"></i>${k>=0?`<b>${k+1}</b>`:''}</button>`; }).join(''); }
})();
