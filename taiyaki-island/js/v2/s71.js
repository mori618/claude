/* S71 ろくろの里（統合仕様書2.3 第03章）
   楽しさ：回る粘土を指で横に押したり引いたりして、見本の器の形に寄せる。高さ10点で判定。
   料金で半径の許容±3・5・8・12%。10点中8点合格で成功、全点±5%以内なら名人。25秒（「焼く」で早めに終われる）。 */
(function(){
const TOL=[3,5,8,12], NP=10, T=25;
const SHAPES=[ // 下から上へ、半径（器の幅の割合 0〜1）
  [.42,.55,.66,.72,.72,.66,.56,.46,.42,.48], // つぼ
  [.36,.40,.46,.54,.62,.70,.78,.84,.88,.90], // 茶わん
  [.50,.52,.54,.50,.42,.34,.30,.30,.36,.44], // 花びん
  [.70,.74,.72,.64,.54,.46,.40,.38,.40,.46], // とっくり
  [.44,.62,.74,.78,.74,.62,.48,.38,.34,.40], // まる壺
];
v2css('s71Css',`
.s71 .paper{background:linear-gradient(180deg,#f6e6c8,#e0c69a)!important}
.s71 .stage{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2px 6px 12px;touch-action:none}
.s71 svg{width:min(92cqw,calc((100cqh - 40px)*.9));aspect-ratio:.9;touch-action:none;overflow:visible}
.s71 .wheel{fill:#7a5a3a}.s71 .wheel2{fill:#5a3a1a}
.s71 .clay{fill:url(#s71c);stroke:#7a4a1a;stroke-width:.6}
.s71 .spin{fill:none;stroke:#00000018;stroke-width:.5;stroke-dasharray:1 3;animation:s71s .5s linear infinite}
@keyframes s71s{to{stroke-dashoffset:-4}}
.s71 .goal{fill:none;stroke:#2f6a9a;stroke-width:.7;stroke-dasharray:2 1.4}
.s71 .dot{stroke:#fff;stroke-width:.4}
.s71 .dot.ok{fill:#2fae5a}.s71 .dot.ng{fill:#e0263f}
.s71 .glaze{opacity:0;transition:opacity .6s}.s71 .glaze.on{opacity:1}
.s71 .hand{fill:#ffd9b0;stroke:#a86a2a;stroke-width:.5;opacity:0;transition:opacity .15s}
.s71 .hand.on{opacity:.9}
.s71 .lbl{font-size:3.4px;font-weight:800;fill:#6d0a1e}
`);
const W=90, H=100, CX=45, Y0=78, Y1=18, RMAX=30; // viewBox 90×100、器の底 Y0、口 Y1
const yOf=i=>Y0-(Y0-Y1)*i/(NP-1);
function outline(r,cls){ // 左右対称の器の輪郭
  const L=r.map((v,i)=>`${(CX-v*RMAX).toFixed(2)},${yOf(i).toFixed(2)}`), R=r.map((v,i)=>`${(CX+v*RMAX).toFixed(2)},${yOf(i).toFixed(2)}`).reverse();
  return `<polygon class="${cls}" points="${[...L,...R].join(' ')}"/>`;
}
const pass=(c,g,tol)=>Math.abs(c-g)/g*100<=tol;
smallMachine({id:'S71',no:'S71',name:'ろくろの里',img:'t28',btnImg:'t03',sec:25,prices:[50,100,150,200],
  note:(p,k)=>`誤差±${TOL[k]}%`,go:'はじめ',glow:'器の釉薬',idleMsg:'許せる誤差を選んで はじめ',
  how:`回っている粘土の<b>横に指を当てて動かす</b>と、その高さのふくらみが指の位置まで寄ります。内へ押せば細く、外へ引けば太くなります。<br>点線の見本の形に合わせて、下の丸いボタンで<b>焼く</b>。高さ10か所のうち<b>8か所</b>が見本の許容内なら成功、全部±5%以内なら名人です。<br>料金で許容誤差が変わります（±3・5・8・12%）。時間は25秒。`,
  scene:()=>`<svg viewBox="0 0 ${W} ${H}" data-sv><defs><linearGradient id="s71c" x1="0" x2="1"><stop offset="0" stop-color="#a8683a"/><stop offset=".45" stop-color="#d9a06a"/><stop offset="1" stop-color="#8a4a2a"/></linearGradient>
    <linearGradient id="s71g" x1="0" x2="1"><stop offset="0" stop-color="#1f5a8a"/><stop offset=".45" stop-color="#6ab0e0"/><stop offset="1" stop-color="#14406a"/></linearGradient></defs>
    <ellipse class="wheel2" cx="${CX}" cy="${Y0+5}" rx="38" ry="6"/><ellipse class="wheel" cx="${CX}" cy="${Y0+3}" rx="38" ry="6"/>
    <g data-clay></g><g data-goal></g><g data-dots></g>
    <image data-ty href="${IMG('t00')}" x="${CX-9}" y="${(Y0+Y1)/2-5}" width="18" height="12" opacity=".85"/>
    <ellipse class="hand" data-hand rx="4" ry="3"/><text class="lbl" data-lbl x="${CX}" y="${Y0+14}" text-anchor="middle"></text></svg>`,
  idle(ctx){ ctx.hud(`誤差 ±${TOL[ctx.idx]}%`); if(!ctx.data.g0) ctx.data.g0=SHAPES[ri(SHAPES.length)]; const g=ctx.data.g0; drawClay(ctx,Array(NP).fill(.56)); ctx.q('[data-goal]').innerHTML=outline(g,'goal'); ctx.q('[data-dots]').innerHTML=''; ctx.q('[data-lbl]').textContent=''; },
  async play(ctx){
    const tol=TOL[ctx.idx], goal=SHAPES[ri(SHAPES.length)].map(v=>clamp(v+rand(-.03,.03),.25,.95)), cur=Array(NP).fill(.56), sv=ctx.q('[data-sv]'), hand=ctx.q('[data-hand]');
    ctx.q('[data-goal]').innerHTML=outline(goal,'goal'); ctx.q('[data-dots]').innerHTML=''; drawClay(ctx,cur);
    ctx.msg('粘土の横を指でなぞって形を寄せる',true); ctx.btn('焼く');
    let fire=false, touch=null; const tm=ctx.timer();
    const P=e=>{ const r=sv.getBoundingClientRect(); return {x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}; };
    sv.onpointerdown=e=>{ e.preventDefault(); sv.setPointerCapture?.(e.pointerId); touch=P(e); };
    sv.onpointermove=e=>{ if(touch) touch=P(e); };
    sv.onpointerup=sv.onpointercancel=()=>{ touch=null; hand.classList.remove('on'); };
    ctx.onBtn(()=>{ fire=true; });
    let last=0;
    const r=await ctx.frame(t=>{ const dt=Math.min(.05,t-last); last=t; tm.set(1-t/T);
      if(touch){ const fi=clamp((Y0-touch.y)/(Y0-Y1)*(NP-1),-.5,NP-.5), want=clamp(Math.abs(touch.x-CX)/RMAX,.18,1);
        hand.setAttribute('cx',touch.x); hand.setAttribute('cy',touch.y); hand.classList.add('on');
        for(let i=0;i<NP;i++){ const w=Math.exp(-((i-fi)**2)/(2*.75*.75)); cur[i]+=(want-cur[i])*Math.min(1,w*dt*6); }
        drawClay(ctx,cur); if(Math.random()<.15) Snd.tone(120+Math.random()*40,.04,'sine',.015); }
      if(fire) return 'fire'; if(t>T) return 'time';
    });
    sv.onpointerdown=sv.onpointermove=sv.onpointerup=sv.onpointercancel=null; ctx.onBtn(null); tm.remove(); hand.classList.remove('on');
    if(r==null) return {};
    const ok=cur.map((c,i)=>pass(c,goal[i],tol)), n=ok.filter(Boolean).length, master=cur.every((c,i)=>pass(c,goal[i],5));
    ctx.q('[data-dots]').innerHTML=cur.map((c,i)=>`<circle class="dot ${ok[i]?'ok':'ng'}" cx="${(CX+c*RMAX+3).toFixed(1)}" cy="${yOf(i).toFixed(1)}" r="1.6"/>`).join('');
    ctx.q('[data-lbl]').textContent=`合格 ${n} / ${NP}`;
    const win=n>=8;
    if(win){ ctx.q('[data-clay]').insertAdjacentHTML('beforeend',outline(cur,'clay glaze').replace('class="clay glaze"','class="glaze" fill="url(#s71g)" stroke="#14406a" stroke-width=".6"')); requestAnimationFrame(()=>ctx.q('.glaze')?.classList.add('on')); }
    ctx.pop(win?(master?'名人！':'焼き上がり！'):`${n}か所だけ`,win);
    if(!await ctx.wait(1300)) return {};
    return {ok:win,label:master?'名人':'',face:win?'t03':'t13',failMsg:r==='time'&&!win?'時間切れ':undefined,
      tip:win?'':'赤い点の高さがずれています。指はゆっくり動かすと、その高さだけを細かく直せます。'};
  },
});
function drawClay(ctx,r){ ctx.q('[data-clay]').innerHTML=outline(r,'clay')+r.slice(0,-1).map((v,i)=>`<line class="spin" x1="${(CX-v*RMAX+2).toFixed(1)}" y1="${yOf(i).toFixed(1)}" x2="${(CX+v*RMAX-2).toFixed(1)}" y2="${yOf(i).toFixed(1)}"/>`).join(''); }
})();
