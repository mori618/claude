/* S48 ひとくちたい焼き屋台（統合仕様書2.3 第03章）
   楽しさ：焼き始めのちがう6個を、食べ頃から保温できるうちに順に回収する。4個で成功。
   料金で保温できる時間が0.5・1・2・3秒。早すぎると生焼け、遅れるとこげる。 */
(function(){
const HOLD=[.5,1,2,3];
v2css('s48Css',`
.s48 .paper{background:radial-gradient(ellipse at 50% 40%,#5a3a2a,#2a1a14 80%)!important}
.s48 .paper::after{box-shadow:none}
.s48 .stage{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:6px 8px 12px}
.s48 .iron{width:min(94cqw,calc((100cqh - 80px)*1.5));aspect-ratio:1.5;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 1fr;gap:8px;padding:8px;border-radius:16px;background:linear-gradient(180deg,#3a3a44,#1a1a20);box-shadow:inset 0 0 0 3px #555,0 5px 0 #0a0a10}
.s48 .m{position:relative;border:none;padding:0;border-radius:50%;background:conic-gradient(var(--c,#ff9e1b) calc(var(--p,0)*1turn),#ffffff14 0);box-shadow:0 0 0 2px #0008}
.s48 .m::before{content:"";position:absolute;inset:9%;border-radius:50%;background:radial-gradient(ellipse,#14141a,#2a2a34 70%);box-shadow:inset 0 3px 8px #000}
.s48 .m img{position:absolute;left:15%;top:20%;width:70%;z-index:2;transition:transform .15s;pointer-events:none}
.s48 .m.go{--c:#4fe08a;box-shadow:0 0 0 2px #0008,0 0 16px #4fe08a;animation:pop .5s ease-in-out infinite}
.s48 .m.late{--c:#ff4a4a}
.s48 .m.done img{transform:translateY(-140%) scale(.5);opacity:0;transition:all .35s}
.s48 .m.burn img{filter:none}
.s48 .m .t{position:absolute;left:0;right:0;bottom:4%;z-index:3;text-align:center;font-family:"Dela Gothic One";font-size:clamp(9px,2.8cqw,11px);color:#fff;text-shadow:0 1px 0 #000}
.s48 .boat{flex:none;position:relative;width:min(70cqw,260px);height:clamp(30px,10cqh,44px);border-radius:0 0 50% 50%/0 0 100% 100%;background:linear-gradient(180deg,#f3dcb0,#c8a060);box-shadow:inset 0 0 0 2px #8a5a1a,0 3px 0 #5a3a0a;display:flex;align-items:flex-start;justify-content:center;gap:2px;padding-top:2px}
.s48 .boat img{width:clamp(20px,7cqw,30px);margin-top:-10px;filter:drop-shadow(0 2px 1px #0005)}
.s48 .boat::before{content:"舟皿";position:absolute;left:8px;bottom:3px;font-weight:800;font-size:9px;color:#8a5a1a}
`);
smallMachine({id:'S48',no:'S48',name:'ひとくちたい焼き屋台',img:'t04',btnImg:'t03',sec:24,prices:[50,100,150,200],
  note:(p,k)=>`保温${HOLD[k]}秒`,go:'焼く',glow:'舟皿',idleMsg:'保温の長さを選んで 焼く',
  how:`6つの型で、焼き始めのちがうたい焼きが焼けていきます。まわりの輪が一周して<b>緑に光ったら食べ頃</b>。タップして舟皿へ回収します。<br>食べ頃のまま置いておける時間（保温）が過ぎると、こげてしまいます。早すぎると生焼けです。<br><b>6個中4個</b>回収できれば成功。料金で保温できる時間が変わります（0.5・1・2・3秒）。`,
  scene:()=>`<div class="iron">${Array.from({length:6},(_,k)=>`<button class="m" data-m="${k}"><img src="${IMG('t00')}"><span class="t"></span></button>`).join('')}</div><div class="boat" data-boat></div>`,
  idle(ctx){ ctx.hud(`保温 ${HOLD[ctx.idx]}秒　4個で成功`); ctx.q('[data-boat]').innerHTML=''; ctx.q('.iron').querySelectorAll('.m').forEach(m=>{ m.className='m'; m.style.setProperty('--p',0); const i=m.querySelector('img'); i.src=IMG('t00'); i.style.filter='brightness(1.6) saturate(.2)'; m.querySelector('.t').textContent=''; }); },
  async play(ctx){
    const H=HOLD[ctx.idx], ms=[...ctx.q('.iron').querySelectorAll('.m')], boat=ctx.q('[data-boat]');
    const offs=shuffle([0,1,2,3,4,5]).map(k=>k*rand(.85,1.05)+.3), cook=ms.map(()=>rand(2.6,3.8));
    const st=ms.map(()=>'wait'); let okN=0, ngN=0, t=0;
    const end=k=>offs[k]+cook[k]+H;
    ctx.msg('緑に光ったら タップで回収',true); ctx.btn('焼いてる',true);
    const tm=ctx.timer(), T=Math.max(...ms.map((_,k)=>end(k)))+.6;
    const take=k=>{ if(st[k]!=='cook') return; const r=offs[k]+cook[k];
      const m=ms[k], im=m.querySelector('img');
      if(t<r){ st[k]='raw'; ngN++; m.classList.add('burn'); im.src=IMG('t24'); im.style.filter='brightness(1.3) saturate(.5)'; m.querySelector('.t').textContent='生焼け'; Snd.lose(); }
      else { st[k]='ok'; okN++; m.classList.remove('go'); m.classList.add('done'); boat.insertAdjacentHTML('beforeend',`<img src="${IMG(['t02','t04','t08','t11','t07','t00'][okN-1])}">`); Snd.coin(); }
      ctx.hud(`回収 ${okN}　失敗 ${ngN}`);
    };
    ctx.q('.iron').onpointerdown=e=>{ const b=e.target.closest('[data-m]'); if(b){ e.preventDefault(); take(+b.dataset.m); } };
    const r=await ctx.frame(tt=>{ t=tt; tm.set(1-t/T);
      ms.forEach((m,k)=>{ const s=st[k]; if(s==='ok'||s==='raw'||s==='burn') return;
        const p=(t-offs[k])/cook[k];
        if(t<offs[k]) return;
        if(s==='wait'){ st[k]='cook'; Snd.tone(300,.06,'triangle',.04); }
        const im=m.querySelector('img');
        if(p<1){ m.style.setProperty('--p',p); im.style.filter=`brightness(${1.6-.6*p}) saturate(${.2+.8*p})`; }
        else if(t<=end(k)){ m.style.setProperty('--p',1-(t-offs[k]-cook[k])/H); m.classList.add('go'); im.style.filter=''; if(!m.dataset.g){ m.dataset.g=1; Snd.tone(1300,.05,'square',.03); } }
        else { st[k]='burn'; ngN++; m.classList.remove('go'); m.classList.add('burn','late'); m.style.setProperty('--p',1); im.src=IMG('t23'); m.querySelector('.t').textContent='こげた'; Snd.tone(150,.2,'sawtooth',.04); ctx.hud(`回収 ${okN}　失敗 ${ngN}`); }
      });
      if(okN+ngN>=6||ngN>2||t>T) return 1;
    });
    ctx.q('.iron').onpointerdown=null; ms.forEach(m=>delete m.dataset.g); tm.remove();
    if(r==null) return {};
    const ok=okN>=4;
    ctx.pop(ok?`${okN}個 回収！`:`${okN}個だけ`,ok);
    if(!await ctx.wait(1000)) return {};
    const raw=st.filter(s=>s==='raw').length, burn=st.filter(s=>s==='burn').length;
    return {ok,label:okN===6?'6個とも焼き頃':'',face:ok?'t04':'t23',tip:ok?'':raw>burn?'生焼けが多めでした。輪が一周して緑になってからタップ。':'こげが多めでした。焼き始めの早い型から順に回すと間に合います。'};
  },
});
})();
