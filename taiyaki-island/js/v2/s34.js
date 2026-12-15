/* S34 信号工事中（統合仕様書2.3 第03章）
   楽しさ：3×3の道路パネルを90度ずつ回して、左の入口から右の出口までつなぐ。配達員はつながった所まで進んで待つ。
   盤面は必ず「最短4手」。料金で使える手数が4・6・8・12手。 */
(function(){
const MOV=[4,6,8,12], N=1,E=2,S=4,W=8;
const rot=(m,r)=>{ for(let i=0;i<(r&3);i++) m=((m<<1)|(m>>3))&15; return m; };
const KINDS=[N|S,N|E,N|E|S]; // まっすぐ・曲がり・T字
function reach(tiles,ent){ // 入口から進める所（入口は左端 ent 行の西）
  const seen=new Set(), q=[], open=(i)=>rot(tiles[i].k,tiles[i].r);
  if(open(ent*3)&W){ seen.add(ent*3); q.push(ent*3); }
  const D=[[N,-1,0,S],[E,0,1,W],[S,1,0,N],[W,0,-1,E]];
  while(q.length){ const i=q.shift(), r=Math.floor(i/3), c=i%3, m=open(i);
    for(const [b,dr,dc,o] of D){ if(!(m&b)) continue; const nr=r+dr, nc=c+dc; if(nr<0||nr>2||nc<0||nc>2) continue; const j=nr*3+nc; if(seen.has(j)||!(open(j)&o)) continue; seen.add(j); q.push(j); } }
  return seen;
}
const done=(tiles,ent,ex)=>{ const s=reach(tiles,ent); return s.has(ex*3+2)&&(rot(tiles[ex*3+2].k,tiles[ex*3+2].r)&E); };
function minCost(tiles,ent,ex,lim){ // lim 手以下でつながる最小手数（なければ Infinity）
  let best=Infinity; const t=tiles.map(x=>({...x}));
  const rec=(i,c)=>{ if(c>=best) return; if(i===9){ if(done(t,ent,ex)) best=c; return; }
    const r0=t[i].r; for(let a=0;a<4&&c+a<=lim;a++){ t[i].r=(r0+a)&3; rec(i+1,c+a); } t[i].r=r0; };
  rec(0,0); return best;
}
function walk(ent,ex){ // 入口から出口までの道（ランダムに少し寄り道）
  for(let tries=0;tries<200;tries++){ let r=ent,c=0; const path=[[r,c]], seen=new Set([r*3]);
    while(!(c===2&&r===ex)){ const opts=[[r-1,c],[r+1,c],[r,c+1]].filter(([a,b])=>a>=0&&a<3&&b<3&&!seen.has(a*3+b));
      if(!opts.length) break; const [a,b]=opts[ri(opts.length)]; r=a;c=b; seen.add(r*3+c); path.push([r,c]); }
    if(c===2&&r===ex) return path; }
  return null;
}
function makeBoard(){
  for(;;){ const ent=ri(3), ex=ri(3), path=walk(ent,ex); if(!path) continue;
    const tiles=Array.from({length:9},()=>({k:KINDS[ri(3)],r:ri(4)}));
    path.forEach(([r,c],i)=>{ const pr=i?path[i-1]:[r,-1], nx=i<path.length-1?path[i+1]:[r,3];
      const dir=([a,b])=>a<r?N:a>r?S:b>c?E:W; const need=dir(pr)|dir(nx);
      const isStraight=need===(N|S)||need===(E|W); tiles[r*3+c]={k:isStraight?KINDS[0]:KINDS[1],r:0,need}; });
    path.forEach(([r,c])=>{ const t=tiles[r*3+c]; let rr=0; while(rot(t.k,rr)!==t.need) rr++; t.r=(rr+ri(4))&3; delete t.need; });
    const m=minCost(tiles,ent,ex,4); if(m===4) return {tiles,ent,ex}; }
}
v2css('s34Css',`
.s34 .paper{background:linear-gradient(180deg,#9fd88a,#6fb85a)!important}
.s34 .stage{display:flex;align-items:center;justify-content:center;padding:4px 4px 14px}
.s34 .yard{position:relative;width:min(80cqw,calc(100cqh - 60px));aspect-ratio:1}
.s34 .grid{position:absolute;inset:0;display:grid;grid-template-columns:repeat(3,1fr);gap:2px;padding:3px;border-radius:10px;background:#4a7a3a;box-shadow:inset 0 0 0 3px #3a6a2a}
.s34 .tile{position:relative;border:none;padding:0;border-radius:4px;background:radial-gradient(circle at 20% 25%,#8fd07a 0 6%,transparent 7%),radial-gradient(circle at 78% 70%,#8fd07a 0 5%,transparent 6%),#76b862;box-shadow:inset 0 0 0 1px #5a9a4a;overflow:hidden}
.s34 .tile:active{filter:brightness(1.1)}
.s34 .tile .rd{position:absolute;inset:0;transition:transform .18s ease-out}
.s34 .tile .rd{filter:drop-shadow(0 0 0 #3a3a44) drop-shadow(0 0 1.5px #2a2a33)}
.s34 .tile .rd i{position:absolute;background:#55555f}
.s34 .tile .rd i.c{left:32%;top:32%;width:36%;height:36%}
.s34 .tile .rd i.n{left:32%;top:0;width:36%;height:34%}
.s34 .tile .rd i.e{top:32%;right:0;width:34%;height:36%}
.s34 .tile .rd i.s{left:32%;bottom:0;width:36%;height:34%}
.s34 .tile .rd i.w{top:32%;left:0;width:34%;height:36%}
.s34 .tile .rd i.n::after,.s34 .tile .rd i.s::after{content:"";position:absolute;left:47%;top:10%;bottom:10%;width:6%;background:repeating-linear-gradient(180deg,#fff 0 4px,transparent 4px 8px)}
.s34 .tile .rd i.e::after,.s34 .tile .rd i.w::after{content:"";position:absolute;top:47%;left:10%;right:10%;height:6%;background:repeating-linear-gradient(90deg,#fff 0 4px,transparent 4px 8px)}
.s34 .tile.on .rd i{background:#6e6e7c}
.s34 .tile.on .rd{filter:drop-shadow(0 0 3px #ffd23f) drop-shadow(0 0 1px #ffd23f)}
.s34 .tile .cone{position:absolute;right:6%;top:6%;width:14%;aspect-ratio:.8;clip-path:polygon(50% 0,100% 100%,0 100%);background:repeating-linear-gradient(180deg,#ff7a1a 0 25%,#fff 25% 40%)}
.s34 .gate{position:absolute;width:9%;height:calc(100%/3 - 8px);top:0;display:flex;align-items:center;justify-content:center}
.s34 .gate.in{left:-10%}.s34 .gate.out{right:-10%}
.s34 .gate i{width:100%;height:36%;background:#55555f;box-shadow:0 0 0 1.5px #2a2a33}
.s34 .sign{position:absolute;right:-4%;top:-14%;padding:2px 6px;border-radius:6px;background:#fff;box-shadow:0 0 0 2px #6d0a1e;font-weight:800;font-size:10px;color:#6d0a1e;white-space:nowrap}
.s34 .sign.lit{background:var(--gold);box-shadow:0 0 0 2px #6d0a1e,0 0 14px #ffd23f}
.s34 .man{position:absolute;width:22%;z-index:3;pointer-events:none;transition:left .35s,top .35s;transform:translate(-50%,-60%);filter:drop-shadow(0 3px 2px #0006)}
.s34 .cnt{position:absolute;left:0;top:-14%;font-family:"Dela Gothic One";font-size:clamp(12px,3.8cqw,15px);color:#1f4a14}
.s34 .cnt b{font-weight:400;font-size:1.4em;color:#6d0a1e}
`);
function draw(ctx,B,lit){ const g=ctx.q('[data-gr]');
  g.innerHTML=B.tiles.map((t,i)=>{ const m=t.k; return `<button class="tile ${lit&&lit.has(i)?'on':''}" data-i="${i}"><div class="rd" style="transform:rotate(${t.r*90}deg)">${m&N?'<i class="n"></i>':''}${m&E?'<i class="e"></i>':''}${m&S?'<i class="s"></i>':''}${m&W?'<i class="w"></i>':''}<i class="c"></i></div></button>`; }).join('');
  const gi=ctx.q('[data-gi]'), go=ctx.q('[data-go2]'); gi.style.top=`calc(${B.ent}*100%/3 + 4px)`; go.style.top=`calc(${B.ex}*100%/3 + 4px)`;
}
function manAt(ctx,B,set){ // つながった所のうち、いちばん出口に近いマスへ
  const man=ctx.q('[data-man]'); let best=null, bs=-1;
  set.forEach(i=>{ const r=Math.floor(i/3), c=i%3, s=c*10-Math.abs(r-B.ex); if(s>bs){ bs=s; best=i; } });
  const r=best==null?B.ent:Math.floor(best/3), c=best==null?-.6:best%3;
  man.style.left=`${(c+.5)/3*100}%`; man.style.top=`${(r+.5)/3*100}%`;
}
smallMachine({id:'S34',no:'S34',name:'信号工事中',img:'t37',btnImg:'t38',sec:20,prices:[50,100,150,200],
  note:(p,k)=>`${MOV[k]}手まで`,go:'はじめ',glow:'開通式の看板',idleMsg:'使える手数を選んで はじめ',
  how:`道路パネルをタップすると<b>90度</b>回ります。左の入口から右の出口まで道をつなげば開通です。<br>配達員のたい焼きは、つながった所まで進んで待っています。<br>どの盤面も<b>最短4手</b>でつながります。料金で使える手数が変わります（4・6・8・12手）。時間は20秒。`,
  scene:()=>`<div class="yard"><div class="cnt" data-cnt></div><span class="sign" data-sign>開通式</span><div class="gate in" data-gi><i></i></div><div class="gate out" data-go2><i></i></div><div class="grid" data-gr></div><img class="man" data-man src="${IMG('t37')}"></div>`,
  idle(ctx){ ctx.hud(`${MOV[ctx.idx]}手まで`); if(!ctx.data.B0) ctx.data.B0=makeBoard(); const B=ctx.data.B0; draw(ctx,B,reach(B.tiles,B.ent)); manAt(ctx,B,reach(B.tiles,B.ent)); ctx.q('[data-cnt]').innerHTML=''; ctx.q('[data-sign]').classList.remove('lit'); },
  async play(ctx){
    const lim=MOV[ctx.idx], B=makeBoard(); let used=0; const T=20, tm=ctx.timer();
    const upd=()=>{ const s=reach(B.tiles,B.ent); draw(ctx,B,s); manAt(ctx,B,s); ctx.q('[data-cnt]').innerHTML=`あと <b>${lim-used}</b> 手`; };
    upd(); ctx.msg('パネルをタップで回す',true); ctx.btn('タップで回す',true);
    let tap=null; const gr=ctx.q('[data-gr]');
    gr.onpointerdown=e=>{ const b=e.target.closest('.tile'); if(!b) return; e.preventDefault(); tap=+b.dataset.i; };
    const r=await ctx.frame(t=>{ tm.set(1-t/T);
      if(tap!=null){ const i=tap; tap=null; if(used<lim){ used++; B.tiles[i].r=(B.tiles[i].r+1)&3;
        const rd=gr.children[i].querySelector('.rd'); rd.style.transform=`rotate(${(B.tiles[i].r||4)*90}deg)`; Snd.tone(700,.04,'square',.04);
        setTimeout(()=>{ if(ctx.alive()) upd(); },190);
        if(done(B.tiles,B.ent,B.ex)) return 'ok'; if(used>=lim) return 'out'; } }
      if(t>T) return 'time';
    });
    gr.onpointerdown=null; tm.remove();
    if(r==null) return {};
    if(!await ctx.wait(220)) return {};
    if(r==='ok'){ ctx.q('[data-sign]').classList.add('lit'); const man=ctx.q('[data-man]'); man.src=IMG('t04'); man.style.left='112%'; man.style.top=`${(B.ex+.5)/3*100}%`; Snd.win(); ctx.pop(`開通！ ${used}手`,true); }
    else ctx.pop(r==='time'?'時間切れ':'手数切れ',false);
    if(!await ctx.wait(1100)) return {};
    if(r==='ok') return {ok:true,label:used===4?'最短4手':'',face:'t04'};
    return {ok:false,face:'t13',failMsg:r==='time'?'時間切れ':'手数切れ',tip:'配達員が止まっているマスの先から考えると、回すパネルが絞れます。1枚を4回回すと元に戻るので、回す向きに注意。'};
  },
});
})();
