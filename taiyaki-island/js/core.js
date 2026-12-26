/* たい焼きアイランド 共通のしくみ
   - あんこは全部の台で共通（localStorage に保存）
   - 台は TI.add({...}) で登録。エリアは mini / slot / casino */
'use strict';
const $=(s,r=document)=>r.querySelector(s);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const rand=(a,b)=>a+Math.random()*(b-a);
const ri=n=>Math.floor(Math.random()*n);
const fmt=n=>Math.floor(n).toLocaleString('ja-JP');
const IMG=k=>`img/${k}.png`;
// 島のバージョン。公開するたびに上げる。記録帳のいちばん下に出る
const VERSION='1.0.0';
// 確認用：URLに ?slow=N をつけると、動く台の時間がN分の1の速さになる（画面を見て確かめるため。ふだんは1）
const SLOW=Math.max(1,+new URLSearchParams(location.search).get('slow')||1);
// 確認用：?debug=1 でエラーを画面の下に出す（ふだんは出ない）
if(new URLSearchParams(location.search).get('debug')){
  const box=document.createElement('pre');
  box.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:9999;max-height:30vh;overflow:auto;margin:0;padding:4px;font:10px monospace;color:#fff;background:#900c;white-space:pre-wrap;pointer-events:none';
  const put=t=>{ if(!box.parentNode) document.documentElement.appendChild(box); box.textContent+=t+'\n'; };
  addEventListener('error',e=>put('ERR '+e.message+' @'+(e.filename||'').split('/').pop()+':'+e.lineno));
  addEventListener('unhandledrejection',e=>put('REJ '+(e.reason&&e.reason.stack||e.reason)));
}
const clock=()=>performance.now()/SLOW;
function h(html){ const t=document.createElement('template'); t.innerHTML=html.trim(); return t.content.firstElementChild; }

/* 保存は公開版と別。v2 は統合仕様書2.3の島。旧島(v1)は一度だけ等倍で引き継ぐ */
const KEY='taiyakiIsland.v2', OLDKEY='taiyakiIsland.v1';
const START=1300;
const TI={
  machines:[], S:null, cur:null, area:null,
  // 区画。並び順がマップの順
  AREAS:{
    S:{name:'焼きたて通り',sub:'小型',img:'t02',theme:'t-mini',desc:'あんこを多く入れるほど遊びやすくなる'},
    G:{name:'あそび場',sub:'あんこ0で遊べる',img:'t04',theme:'',desc:'あんこを入れずに遊べる。遊んで取ったあんこがもらえる'},
    M:{name:'港町',sub:'中型',img:'t37',theme:'t-port',desc:'1分ほどの勝負。途中で「今の額で終える」も選べる'},
    P:{name:'波止場',sub:'プッシャー',img:'t28',theme:'t-pier',desc:'1投10あんこ。盤面を見て落としどころを読む'},
    L:{name:'スロット',sub:'いつもの台',img:'t00',theme:'',desc:'無印と2、それに新作4台'},
    C:{name:'夜市',sub:'カジノ',img:'t30',theme:'t-casino',desc:'自分で決めて大きく賭ける。勝ち分だけで延長も'},
    J:{name:'中央広場',sub:'ジャックポット',img:'t03',theme:'t-jp',desc:'3台で共通の賞金をねらう'},
  },
  add(m){ this.machines.push(m); },
  fresh(){ return {ver:2,hand:START,bank:0,jp:500,last:{},rec:{},ledger:[],life:{},played:{},fav:[],recent:[],lastIn:{},snd:true,bankHint:false}; },
  load(){
    let s=null; try{ s=JSON.parse(localStorage.getItem(KEY)); }catch(e){}
    if(!s){ s=this.fresh();
      // 旧島のセーブがあれば、退避コピーを残してあんこを等倍で1回だけ移す（初期配布は重ねない）
      try{ const o=JSON.parse(localStorage.getItem(OLDKEY)); if(o&&Number.isFinite(o.anko)){
        if(!localStorage.getItem(OLDKEY+'.backup')) localStorage.setItem(OLDKEY+'.backup',JSON.stringify(o));
        s.hand=Math.max(0,Math.floor(o.anko)); s.oldRec=o.rec||{}; s.migrated=true; } }catch(e){}
      this.S=s; this.save();
    }
    this.S=Object.assign(this.fresh(),s);
  },
  save(){ try{ localStorage.setItem(KEY,JSON.stringify(this.S)); }catch(e){} },
};

/* ===== あんこ ===== */
function anko(){ return TI.S.hand; }
function setAnko(v,anim=true){
  const before=TI.S.hand; TI.S.hand=Math.max(0,Math.floor(v)); TI.save();
  const box=$('#ankoBox'), el=$('#ankoV'); TI.creditDraw&&TI.creditDraw(); if(!el) return;
  if(!anim){ el.textContent=fmt(TI.S.hand); return; }
  box.classList.remove('up','down','pop'); void box.offsetWidth;
  box.classList.add(TI.S.hand>=before?'up':'down','pop');
  const t0=performance.now(),d=Math.min(900,200+Math.abs(TI.S.hand-before)/4),tok=setAnko.tok=(setAnko.tok||0)+1;
  /* 前の数え上げが遅れて終わっても古い値で上書きしないよう、最新の1本だけが書く */
  (function f(n){ if(tok!==setAnko.tok) return; const k=Math.max(0,Math.min(1,(n-t0)/d)); el.textContent=fmt(k<1?before+(TI.S.hand-before)*k:TI.S.hand); if(k<1) requestAnimationFrame(f); else setTimeout(()=>box.classList.remove('up','down'),400); })(t0);
}
function pay(n){ if(TI.S.hand<n) return false; setAnko(TI.S.hand-n); return true; }
function gain(n){ if(n>0) setAnko(TI.S.hand+n); }

/* ===== 音（ファイルを使わず、その場で鳴らす） ===== */
const Snd={ctx:null,on:true,
  // 裏で流している YouTube などを止めないよう、ほかの音と混ざる種類にする
  init(){ try{ if(navigator.audioSession) navigator.audioSession.type='ambient'; }catch(e){} if(this.ctx) return; try{ this.ctx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} },
  tone(f,d=.1,type='square',vol=.06,when=0,slide=0){
    if(!this.on||!this.ctx) return; const c=this.ctx,t=c.currentTime+when,o=c.createOscillator(),g=c.createGain();
    o.type=type; o.frequency.setValueAtTime(f,t); if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(30,f*slide),t+d);
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(g).connect(c.destination); o.start(t); o.stop(t+d+.02);
  },
  click(){ this.tone(880,.05,'square',.04); },
  tick(){ this.tone(1400,.03,'square',.025); },
  coin(){ this.tone(1320,.07,'square',.05); this.tone(1760,.12,'square',.05,.06); },
  win(){ [523,659,784,1047].forEach((f,i)=>this.tone(f,.16,'square',.05,i*.08)); },
  big(){ [523,659,784,1047,784,1047,1319,1568].forEach((f,i)=>this.tone(f,.2,'sawtooth',.045,i*.09)); this.tone(2093,.5,'triangle',.06,.75); },
  lose(){ this.tone(392,.18,'triangle',.06); this.tone(330,.18,'triangle',.06,.16); this.tone(262,.35,'triangle',.06,.32); },
  draw(){ this.tone(240,.06,'triangle',.08,0,.5); },
  roll(){ for(let i=0;i<6;i++) this.tone(rand(180,420),.04,'square',.03,i*.05); },
  stop(){ this.tone(180,.09,'square',.07,0,.6); },
  reach(){ [880,988,880,988].forEach((f,i)=>this.tone(f,.1,'square',.05,i*.1)); },
};

/* ===== 演出 ===== */
const FX={parts:[],cv:null,cx:null,last:0};
function fxInit(){
  FX.cv=$('#fx'); FX.cx=FX.cv.getContext('2d');
  const rs=()=>{ const d=Math.min(2,devicePixelRatio||1); FX.d=d; FX.cv.width=innerWidth*d; FX.cv.height=innerHeight*d; FX.cv.style.width=innerWidth+'px'; FX.cv.style.height=innerHeight+'px'; };
  rs(); addEventListener('resize',rs);
  const imgs={}; FX.img=k=>imgs[k]||(imgs[k]=Object.assign(new Image(),{src:IMG(k)}));
  requestAnimationFrame(function loop(t){ const dt=Math.min(50,t-(FX.last||t))/16.7; FX.last=t; drawFx(dt); requestAnimationFrame(loop); });
}
function drawFx(dt){
  const c=FX.cx; if(!c) return; c.setTransform(FX.d,0,0,FX.d,0,0); c.clearRect(0,0,innerWidth,innerHeight);
  FX.parts=FX.parts.filter(p=>(p.life-=dt/60)>0);
  for(const p of FX.parts){
    p.vy+=p.g*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.r+=p.vr*dt;
    c.save(); c.globalAlpha=Math.min(1,p.life*2); c.translate(p.x,p.y); c.rotate(p.r);
    if(p.img){ const im=FX.img(p.img); if(im.complete) c.drawImage(im,-p.s/2,-p.s/2,p.s,p.s); }
    else { c.fillStyle=p.col; c.beginPath(); for(let i=0;i<10;i++){ const a=i*Math.PI/5, rr=i%2?p.s/2.4:p.s; c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr); } c.fill(); }
    c.restore();
  }
}
const FACES=['t00','t02','t07','t08','t29','t33','t32','t37'];
function burst(x,y,n=12,o={}){
  for(let i=0;i<n;i++) FX.parts.push({x,y,vx:rand(-9,9),vy:rand(-18,-5),g:.55,r:rand(0,6),vr:rand(-.2,.2),s:rand(34,64),life:rand(1.2,2),img:o.img||FACES[ri(FACES.length)]});
  for(let i=0;i<n*2;i++) FX.parts.push({x,y,vx:rand(-8,8),vy:rand(-12,-2),g:.3,r:0,vr:.2,s:rand(4,8),life:rand(.6,1.2),col:['#ffd23f','#fff','#ff9e1b','#ff6b8b'][ri(4)]});
}
function rain(n=40,o={}){ let c=0; const iv=setInterval(()=>{ for(let k=0;k<3&&c<n;k++,c++) FX.parts.push({x:rand(0,innerWidth),y:-60,vx:rand(-2,2),vy:rand(0,4),g:.3,r:rand(0,6),vr:rand(-.1,.1),s:rand(40,80),life:4,img:o.img||FACES[ri(FACES.length)]}); if(c>=n) clearInterval(iv); },60); }
function centerOf(el){ const r=(el||$('#stage')).getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; }
function flash(color='#fff'){ const f=$('#flash'); f.style.background=color; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
function shake(big){ const a=$('#app'); a.classList.remove('shake','shakeBig'); void a.offsetWidth; a.classList.add(big?'shakeBig':'shake'); }
function banner(text,cls=''){ const b=h(`<div class="banner ${cls}">${text}</div>`); document.body.appendChild(b); requestAnimationFrame(()=>b.classList.add('on')); setTimeout(()=>b.remove(),1600); }
function party(ms=2500){ document.body.classList.add('party'); clearTimeout(party.t); party.t=setTimeout(()=>document.body.classList.remove('party'),ms); }
/* 勝ったときの共通演出。mult は賭けに対する倍率 */
function celebrate(win,bet,el){
  const m=win/Math.max(1,bet), p=centerOf(el);
  if(m>=10){ Snd.big(); flash('#ffd23f'); shake(true); party(3000); burst(p.x,p.y,26); rain(50); banner('大当たり！','gold'); }
  else if(m>=3){ Snd.win(); flash(); shake(); burst(p.x,p.y,16); banner('あたり！','gold small'); }
  else { Snd.coin(); burst(p.x,p.y,7); }
}

/* ===== ダイアログ ===== */
function ask({title,body='',face='t02',buttons=[{label:'OK',value:true}]}){
  return new Promise(res=>{
    const a=$('#ask'); a.innerHTML='';
    const d=h(`<div class="dlg">${face?`<img class="face" src="${IMG(face)}">`:''}<h2>${title}</h2>${body?`<p>${body}</p>`:''}<div class="btns"></div></div>`);
    if(typeof body==='object'){ d.querySelector('p')?.remove(); }
    buttons.forEach(b=>{ const e=h(`<button class="pill ${b.cls||''}">${b.label}</button>`); e.onclick=()=>{ Snd.click(); a.classList.remove('show'); res(b.value); }; d.querySelector('.btns').appendChild(e); });
    a.appendChild(d); a.classList.add('show');
  });
}
function howTo(title,html){ const a=$('#ask'); a.innerHTML='';
  const d=h(`<div class="dlg"><h2>${title}</h2><div class="how">${html}</div><div class="btns" style="margin-top:14px"><button class="pill">とじる</button></div></div>`);
  d.querySelector('button').onclick=()=>{ Snd.click(); a.classList.remove('show'); }; a.appendChild(d); a.classList.add('show'); }

/* ===== 台の部品 ===== */
// 台の外枠（ランプ付き）。theme: '' (赤) / 't-mini' / 't-casino'
function cabinet(theme,inner){
  const lamp=k=>`<img src="${IMG(k)}">`;
  const row=['t00','t02','t00','t02','t00','t02','t00','t02'].map(lamp).join('');
  return `<div class="cab ${theme}"><div class="lamps top">${row}</div>${inner}<div class="lamps bot">${row}</div></div>`;
}
// BET の切り替え。steps は額の候補。返り値 {get(),el,lock(b)}
/* BETのつまみ。左の「−」右の「＋」で1段ずつ、まん中をタップすると全部の段から選べる。
   台が遊んでいるあいだ（disabled=true）も押せる。そのあいだ get() は始めたときの値を返し、
   変えた値は次の回から使う（遊びの途中で払い戻しが変わらないように）。 */
function betCtl(id,steps,def){
  let i=Math.max(0,steps.indexOf(TI.S.last[id]??def)), lock=null, dis=false;
  const lab=v=>v==='ALL'?'ぜんぶ':fmt(v);
  const el=h(`<div class="sideBtn betCtl"><button class="bm" aria-label="BETを下げる">−</button>
    <button class="bc"><span class="bv"></span><small>BET</small><i class="nx">つぎから</i></button>
    <button class="bp" aria-label="BETを上げる">＋</button></div>`);
  const bv=el.querySelector('.bv');
  const ok=k=>steps[k]==='ALL'||steps[k]<=Math.max(anko(),steps[0]);
  const fix=()=>{ if(lock===null) while(i>0&&!ok(i)) i--;
    bv.textContent=lab(steps[i]);
    el.querySelector('.bm').disabled=i<=0; el.querySelector('.bp').disabled=i>=steps.length-1||!ok(i+1);
    el.classList.toggle('pend',lock!==null&&lock!==steps[i]); };
  const set=k=>{ if(k<0||k>=steps.length||k===i) return; i=k; Snd.click(); TI.S.last[id]=steps[i]; TI.save(); fix();
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    if(lock===null){ if(api.onchange) api.onchange(); else { const d=el.closest('.machine')?.querySelector('[data-bet]'); if(d) d.textContent=fmt(api.get()); } } };
  const close=()=>el.querySelector('.bpick')?.remove();
  el.querySelector('.bm').onclick=e=>{ e.stopPropagation(); close(); set(i-1); };
  el.querySelector('.bp').onclick=e=>{ e.stopPropagation(); close(); if(ok(i+1)) set(i+1); else { Snd.click(); const mm=el.closest('.machine')?.querySelector('[data-msg]'); if(mm) mm.textContent='あんこが足りないよ'; } };
  el.querySelector('.bc').onclick=e=>{ e.stopPropagation(); if(el.querySelector('.bpick')){ close(); return; } Snd.click();
    const pk=h(`<div class="bpick" style="grid-template-columns:repeat(${steps.length<=4?steps.length:3},1fr)">${steps.map((v,k)=>`<button data-k="${k}" class="${k===i?'on':''}" ${ok(k)?'':'disabled'}>${lab(v)}</button>`).join('')}</div>`);
    pk.onclick=ev=>{ ev.stopPropagation(); const b=ev.target.closest('[data-k]'); if(b&&!b.disabled){ set(+b.dataset.k); close(); } };
    el.appendChild(pk); setTimeout(()=>document.addEventListener('pointerdown',function f(ev){ if(!el.contains(ev.target)){ close(); } document.removeEventListener('pointerdown',f,true); },true)); };
  Object.defineProperty(el,'disabled',{get:()=>dis,set(v){ v=!!v; if(v===dis) return; dis=v;
    if(v){ lock=steps[i]==='ALL'?anko():steps[i]; } else { const was=lock; lock=null; fix(); if(was!==null&&was!==(steps[i]==='ALL'?anko():steps[i])&&api.onchange) api.onchange(); } el.classList.toggle('playing',v); fix(); }});
  const api={el,get(){ if(lock!==null) return lock; fix(); return steps[i]==='ALL'?anko():steps[i]; },refresh:fix,onchange:null};
  fix();
  return api;
}
function infoRow(){ return `<div class="infoRow"><div class="box"><div class="lb">BET</div><div class="v" data-bet>0</div></div><div class="box"><div class="lb">もらった</div><div class="v" id="winV" data-win>0</div></div></div>`; }

/* トランプ。マークは今のたい焼きの絵（ふつう・ときめき・抹茶きらり・こげ） */
const SUITS=[{k:'o',img:'t00',name:'ふつう'},{k:'p',img:'t07',name:'ときめき'},{k:'g',img:'t29',name:'抹茶'},{k:'b',img:'t23',name:'こげ'}];
const RANKS=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const FACE_IMG={J:'t37',Q:'t32',K:'t03'};
function newDeck(n=1){ const d=[]; for(let k=0;k<n;k++) for(let s=0;s<4;s++) for(let r=1;r<=13;r++) d.push({s,r}); for(let i=d.length-1;i>0;i--){ const j=ri(i+1); [d[i],d[j]]=[d[j],d[i]]; } return d; }
function cardEl(c,o={}){
  if(!c||o.back) return h(`<div class="card back ${o.cls||''}" style="${o.w?`--w:${o.w}px`:''}"></div>`);
  const su=SUITS[c.s], rk=RANKS[c.r-1], face=FACE_IMG[rk];
  return h(`<div class="card s-${su.k} ${face?'face':''} ${c.r===1?'ace':''} ${o.cls||''}" style="${o.w?`--w:${o.w}px`:''}">
    <div class="rk">${rk}</div><img class="sm" src="${IMG(su.img)}"><img class="big" src="${IMG(face||su.img)}"><div class="rk2">${rk}</div></div>`);
}

/* ミニゲームの 3,2,1 */
async function countdown(){ for(const t of ['3','2','1']){ banner(t,'gold'); Snd.tick(); await sleep(700); } banner('スタート！','gold small'); Snd.reach(); await sleep(300); }
/* 点数からもらえるあんこ（ミニゲーム共通）：per 点で BET と同じ */
function scorePay(bet,score,per){ return Math.floor(bet*Math.max(0,score)/per); }

/* 台ごとの記録（最大連勝・最高得点など）。更新したら true */
function rec(id,key){ return TI.S.rec?.[id]?.[key]||0; }
function setRec(id,key,v){ TI.S.rec=TI.S.rec||{}; const r=TI.S.rec[id]=TI.S.rec[id]||{}; if(v>(r[key]||0)){ r[key]=v; TI.save(); return true; } return false; }
/* 結果の前の「ため」の音 */
Snd.drum=function(n=6,step=.07){ for(let i=0;i<n;i++) this.tone(140+i*12,.06,'triangle',.07,i*step); };
Snd.voice=function(f){ this.tone(f,.12,'square',.05); this.tone(f*1.5,.08,'triangle',.03,.02); };
