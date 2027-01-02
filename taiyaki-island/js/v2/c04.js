/* C04 たい焼きハイ＆ロー（2026-12-28 作り直し）
   札は数字の高さに置く（Aが下、Kが上）。次の札は前の札と同じ高さに伏せて出て、上がるか下がるかで答えがわかる。
   当たるたびに右へつながり、いまの額が増える。倍率・引き方・上限は logic/v2c.js の HL のまま */
(function(){
const HL=V2C.HL, SE=CT.SE;
v2css('c04Css',`
.c04 .now{display:flex;align-items:center;gap:10px;height:44px;flex:none;color:#fff;font-family:"Dela Gothic One";font-size:28px;line-height:1}
.c04 .now[hidden]{display:flex;visibility:hidden}.c04 .now i{width:28px;align-self:flex-end;padding-bottom:7px}
.c04 .now.long{font-size:clamp(20px,6.4cqw,26px);gap:7px}
.c04 .now span{min-width:28px;font-size:15px;color:#e8c9b0}
.c04 .now b{font-weight:400}.c04 .now.up b{color:var(--gold)}
.c04 .sky{position:relative;width:100%;flex:1;min-height:200px;overflow:hidden;container-type:size;touch-action:none;--w:min(19cqw,25cqh)}
.c04 .sky .card{position:absolute;left:0;top:0;--w:min(19cqw,25cqh);margin:0;will-change:transform}
.c04 .sky .card.old{filter:brightness(.6)}
.c04 .sky .card.won{box-shadow:0 0 0 3px var(--gold),0 4px 8px rgba(0,0,0,.45)}
.c04 .sky .side{position:absolute;left:0;right:0;pointer-events:none;background:#ffd23f;opacity:0}
.c04 .sky .side.on{opacity:.2;transition:opacity .12s}
.c04 .sky .side.ok{opacity:.85}.c04 .sky .side.ng{background:#c01c34;opacity:.9}
.c04 .sky .cry{position:absolute;pointer-events:none}
.c04 .sky .hlMark{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.c04 .sky .hlMark *{fill:none;stroke:#fff;stroke-width:13;stroke-linecap:round}
.c04 .sky .ln{position:absolute;left:0;right:0;height:2px;margin-top:-1px;background:#ffffff66;pointer-events:none}
.c04 .bcCtl.n3{grid-template-columns:1.5fr 1fr 1fr}
.c04 .bcCtl.n3 .big.way{background:#fff6e2}
.c04 .bcCtl.n3 .big:not(.way){font-size:clamp(17px,5.4vw,22px)}.c04 .bcCtl.n3 .big:not(.way) small{font-size:clamp(15px,4.6vw,18px)}
.c04 .sky .ctSpot{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
`);
let g, tip=0;
const sky=()=>g.q('[data-sky]');
const dim=()=>{ const r=sky().getBoundingClientRect(), w=Math.min(r.width*.19,r.height*.25), c=w*1.42; return {W:r.width,H:r.height,w,c,top:v=>4+(r.height-c-8)*(13-v)/12,x:i=>6+i*(r.width-w-12)/3}; };
const put=(e,x,y)=>{ e._x=x; e._y=y; e.style.transform=`translate(${x}px,${y}px)`; };
const now=(v,w)=>{ const e=g.q('[data-now]'); e.hidden=v==null; if(v==null) return; e.querySelector('i').replaceChildren(...(v>0?[CT.pileEl(v,5)]:[])); e.querySelector('b').textContent=fmt(Math.floor(v)); e.querySelector('span').textContent=w?`${w}勝`:''; e.classList.toggle('up',w>0); e.classList.toggle('long',v>=10000); };
// 当たりは○、外れは×。札のうしろに大きく出す（札の数字は隠さない）
const MARK={ok:'<circle cx="50" cy="50" r="43"/>',ng:'<path d="M9 9L91 91M91 9L9 91"/>'};
function mark(k,x,y,D){ const s=D.c*1.5, X=Math.max(2,Math.min(D.W-s-2,x-s/2)), Y=Math.max(6,Math.min(D.H-s-6,y-s/2)), e=h(`<svg class="hlMark" viewBox="0 0 100 100" style="width:${s}px;height:${s}px;left:${X}px;top:${Y}px">${MARK[k]}</svg>`);
  return e; }
const SPAN=9; // これより札が残っている側に賭けたら、ためずにすぐ見せる
g=CT.table({id:'C04',name:'たい焼きハイ＆ロー',img:'t30',sec:12,maxPay:'100倍',ride:0,lose:'own',go:'配る',
  how:`次の札が、いまの札より<b>上</b>か<b>下</b>かを当てます。いちばん下がA、いちばん上がK。同じ数は出ません。<br><br>当たると、ボタンに出ている額に増えます。札の少ない側ほど大きく増えます。続けるか、受け取るかは毎回選べます。外れると0。<br>10勝するか、最初の額の100倍の手前まで来たら、そこで受け取りです。<br><br>伏せた札を指でつかんで、上か下へはじいても選べます。1回に賭けられるのは${fmt(10000)}まで。1あんこ未満は切り捨てです。`,
  scene:()=>`<div class="now" data-now hidden><i></i><b></b><span></span></div><div class="sky" data-sky><button class="ctSpot" data-s="x"></button></div>`,
  idle(g){ const s=sky(), sp=g.spot('x'); s.innerHTML=''; sp.hidden=false; s.appendChild(sp); now(null); },
  async round(g,bet){
    const S=sky(), sp=g.spot('x'); let D=dim(), base=HL.base(), cur=bet, wins=0, big=false;
    g.hold(bet); // 選ぶ前に離れたら、賭けた分はそのまま戻る
    const mk=(v,back)=>{ const e=cardEl(back?null:{s:ri(4),r:v},{back}); S.appendChild(e); return e; };
    const zone=h('<div class="side"></div>'), ln=h('<div class="ln"></div>'); S.append(zone,ln);
    const mid=v=>D.top(v)+D.c/2, line=v=>{ ln.style.top=mid(v)+'px'; };
    let chain=[mk(base)], next=null; put(chain[0],D.x(1),D.top(base)); line(base);
    await g.wait(140); if(!sp.isConnected) return; sp.hidden=true; now(cur,0);
    g.from(chain[0],null,150); 
    const deal=()=>{ next=mk(0,true); put(next,D.x(2),D.top(base)); const e=next, x=e._x, y=e._y; e.animate([{transform:`translate(${D.W+10}px,${y}px)`},{transform:`translate(${x}px,${y}px)`}],{duration:150,easing:'ease-out'}); SE.card(); };
    if(!await g.wait(120)) return; deal();
    // 受け取るは、いつも同じ場所。上と下はどちらも同じ見た目（続ける方を目立たせない）
    const pays=(u,d)=>[{v:0,label:'受け取る',sub:wins?fmt(Math.floor(cur)):'',off:!wins},{v:1,label:'上 ▲',sub:u||'—',off:!u,cls:'way',calm:true},{v:-1,label:'下 ▼',sub:d||'—',off:!d,cls:'way',calm:true}];
    for(;;){
      const up=HL.can(cur,base,1,bet), dn=HL.can(cur,base,-1,bet);
      if(wins>=HL.MAXW||(!up&&!dn)){ g.msg(wins>=HL.MAXW?'10勝！ ここで受け取り':'100倍の手前。ここで受け取り',true); if(!await g.wait(500)) return; break; }
      const nx=d=>fmt(Math.floor(HL.next(cur,base,d)));
      const l=pays(up&&nx(1),dn&&nx(-1));
      if(!wins) g.msg(tip<2?'はじくか ボタンで':'');
      // 伏せた札を指で上下へ
      let y0=null; const e=next, ey=e._y;
      S.onpointerdown=v=>{ if(!g.asking) return; v.preventDefault(); const r=e.getBoundingClientRect(), a=24; if(v.clientX<r.left-a||v.clientX>r.right+a||v.clientY<r.top-a||v.clientY>r.bottom+a) return; y0=v.clientY; try{ S.setPointerCapture(v.pointerId); }catch(_){} };
      S.onpointermove=v=>{ if(y0===null||!g.asking) return; const dy=Math.max(-70,Math.min(70,v.clientY-y0)); put(e,e._x,ey+dy); shade(Math.abs(dy)>40?(dy<0?1:-1):0); };
      S.onpointerup=S.onpointercancel=v=>{ if(y0===null) return; const dy=v.clientY-y0; y0=null; if(!(v.type==='pointerup'&&Math.abs(dy)>40&&g.choose(dy<0?1:-1))){ put(e,e._x,ey); shade(0); } };
      const shade=d=>{ zone.classList.toggle('on',!!d); if(d>0){ zone.style.top='0'; zone.style.height=mid(base)+'px'; } else if(d<0){ zone.style.top=mid(base)+'px'; zone.style.height=D.H-mid(base)+'px'; } };
      const dir=await g.acts(l); if(!S.isConnected) return; S.onpointerdown=S.onpointermove=S.onpointerup=S.onpointercancel=null;
      if(dir===0){ shade(0); ln.hidden=true; next.remove(); break; }
      tip++; shade(dir); g.msg('');
      // 次の札は動かす前に決めて保存する
      const v=HL.draw(base), ok=HL.hit(base,v,dir), n=HL.n(base,dir), to=ok?HL.next(cur,base,dir):0; g.hold(to);
      const hot=n<=4||cur>=bet*4, ms=n>=SPAN&&!hot?130:hot?950:430, sy=e._y, ty=D.top(v), amp=Math.min(D.H*.11,30), W=hot?2.5:1.5;
      let bt=0;
      // 同じ高さのまわりで揺れてから、答えの高さへ動く
      if(!await g.run(ms,k=>{ const c=D.top(base), a=Math.sin(k*Math.PI*2*W)*amp*Math.min(1,k*2.2)*(1-Math.max(0,k-.86)/.14); put(e,e._x,sy+(c-sy)*Math.min(1,k*3)+a*(dir>0?-1:1)); if(hot&&k*3.2>=bt){ bt++; SE.beat(); } })) return;
      const y1=e._y, dist=Math.abs(ty-y1); SE.card();
      if(!await g.run(hot?330:Math.min(230,110+dist*.5),k=>put(e,e._x,y1+(ty-y1)*(1-Math.pow(1-k,2.4))))) return;
      const f=cardEl({s:ri(4),r:v}); put(f,e._x,ty); const m=mark(ok?'ok':'ng',e._x+D.w/2,ty+D.c/2,D), hi=v>base; S.insertBefore(m,ln); m.animate([{transform:ok?'scale(.5)':'scale(1.5)',opacity:0},{transform:ok?'scale(1.12)':'scale(.94)',opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:170,easing:'ease-out'}); e.replaceWith(f);
      zone.style.top=hi?'0':mid(base)+'px'; zone.style.height=(hi?mid(base):D.H-mid(base))+'px'; zone.classList.add(ok?'ok':'ng'); f.animate([{transform:`translate(${e._x}px,${ty}px) rotateY(80deg)`},{transform:`translate(${e._x}px,${ty}px)`}],{duration:120}); SE.turn(); next=f;
      if(!ok){ // ブブーと鳴って画面がゆれ、額が0になる
        Snd.tone(155,.13,'square',.07); Snd.tone(155,.3,'square',.07,.17); shake(); now(0,0); g.q('[data-now]').animate([{transform:'translateY(-16px)'},{transform:'none'}],{duration:150,easing:'ease-in'});
        const cry=h(`<img class="cry" src="${IMG('t15')}">`), cw=Math.min(D.W*.25,D.H*.3); Object.assign(cry.style,{width:cw+'px',left:D.W-cw-4+'px',top:Math.max(0,Math.min(D.H-cw,ty+D.c/2-cw/2))+'px'}); S.appendChild(cry); cry.animate([{transform:`translateY(${-D.H}px)`},{transform:'none',offset:.6},{transform:'translateY(-10px) rotate(-5deg)',offset:.78},{transform:'none'}],{duration:420,easing:'ease-in'});
        f.animate([0,-9,8,-6,4,0].map(a=>({transform:`translate(${e._x+a}px,${ty}px)`})),{duration:300}); if(!await g.wait(620)) return; return {pay:0,said:wins?`${wins}勝で終わり`:'はずれ'}; }
      cur=to; wins++; f.classList.add('won'); now(cur,wins); Snd.tone(420+wins*70,.09,'triangle',.09); Snd.tone(630+wins*105,.12,'triangle',.07,.07); g.q('[data-now]').animate([{transform:'none'},{transform:'scale(1.5)',offset:.3},{transform:'scale(1.5)',offset:.7},{transform:'none'}],{duration:420,easing:'ease-out'});
      // 祝い方は、いまの額が最初の何倍かで大きくなる。いちばん派手なのは10倍をこえた1回だけ
      const x10=cur>=bet*10&&!big; if(x10) big=true; CT.cheer(x10?10:cur>=bet*3?3:1,g.q('[data-now]')); f.animate([{transform:`translate(${e._x}px,${ty}px)`},{transform:`translate(${e._x}px,${ty}px) scale(1.18)`,offset:.35},{transform:`translate(${e._x}px,${ty}px)`}],{duration:260,delay:100});
      // 当たった瞬間から受け取れる。上と下は次の札が来てから
      let got=null; const last=wins>=HL.MAXW||!(HL.can(cur,v,1,bet)||HL.can(cur,v,-1,bet)), early=last?new Promise(()=>{}):g.acts(pays().map(b=>b.v?{...b,sub:''}:b)); g.data.skip=true; early.then(a=>got=a);
      const on=await Promise.race([g.wait(430),early.then(()=>S.isConnected)]); if(!on) return; zone.classList.remove('on','ok'); m.remove(); if(got===0){ f.classList.remove('won'); ln.hidden=true; break; }
      // 列を左へ送り、当たった札が次の「いまの札」になる
      chain.push(f); base=v; const L=chain.slice(-3); if(chain.length>2){ L.forEach((c,i)=>{ const tx=D.x(i-(L.length-2)), a=c._x; c.animate([{transform:`translate(${a}px,${c._y}px)`},{transform:`translate(${tx}px,${c._y}px)`}],{duration:130,easing:'ease-out'}); put(c,tx,c._y); }); chain.slice(0,-3).forEach(c=>c.remove()); }
      else { L.forEach((c,i)=>{ const tx=D.x(i), a=c._x; c.animate([{transform:`translate(${a}px,${c._y}px)`},{transform:`translate(${tx}px,${c._y}px)`}],{duration:130,easing:'ease-out'}); put(c,tx,c._y); }); }
      chain.forEach(c=>{ c.classList.remove('won'); c.classList.toggle('old',c!==f); }); line(base); if(!await g.wait(90)) return; if(got===0){ ln.hidden=true; break; } g.data.skip=false; deal();
    }
    g.data.skip=false; g.end(); const p=Math.floor(cur); now(null); sp.hidden=false; g.pile('x',p);
    return {pay:p,said:`${wins}勝で受け取り`,piled:true};
  }});
})();
