/* L07 ストップスロット：レバーで回し、3つのSTOPで1本ずつ自分で止める（2026-12-14 の試作をもとに 12-28 島の台に）。
   ルールは js/logic/l07.js。絵の役割・倍率・フィーバー・見せ方は、公開中の「たい焼きスロット」（無印）に合わせる（2026-12-30 森さん「無印の時に色々こだわったポイント忘れないでほしい」。合わせた所は SPEC.md の L07）。
   4台あり、台ごとの設定（当たりやすさ）は js/logic/settei.js。座っている台は TI.S.seat7（1〜4）。連チャンとフィーバーの続きは台ごとに TI.S.l7 に残る。
   途中で閉じても、同じ当たり・止めたリールのまま続きから始まる（pend.mo）。 */
(function(){
const M=L07, ID='L07', SPEED=17, RAMP=.22, SLOW3=.6; // 1秒17コマ。回り始めてから RAMP 秒で最高速。リーチの3本目は SLOW3 倍にゆっくり（無印と同じ考え方）
const BETS=V2.LPRICES;
const LINE_COL=['#ffd23f','#ff5a8a','#5ad6ff','#7dff6a','#ff9a3b']; // 無印の線の色
const X='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ARR=d=>`<svg viewBox="0 0 24 24"><path d="${d<0?'M12 5v14M6 13l6 6 6-6':'M12 19V5M6 11l6-6 6 6'}"/></svg>`;
v2css('l07Css',`
.m7{justify-content:flex-end;gap:0;--lw:60px;--lg:8px;--kn:56px;--dg:"Dela Gothic One","M PLUS Rounded 1c"}
.m7>.cab{flex:none;margin:auto 0 14px;padding:14px 10px 14px}
.m7 .hd{display:flex;align-items:center;gap:6px;height:32px;margin-bottom:6px}
.m7 .hd small{font-weight:800;font-size:12px;color:#ffd9c2;white-space:nowrap}
.m7 .ch{display:flex;gap:1px}
.m7 .ch img{width:27px;height:27px;object-fit:contain;filter:grayscale(1) brightness(.45)}
.m7 .ch img.on{filter:drop-shadow(0 0 5px #ff8a00);animation:m7bob .5s ease-in-out infinite}
.m7 .ch img.on:nth-child(even){animation-delay:.25s}
.m7 .ch img.on.pop{animation:m7pop .5s cubic-bezier(.2,1.8,.4,1),m7bob .5s .5s ease-in-out infinite}
@keyframes m7bob{0%,100%{translate:0 0}50%{translate:0 -4px}}
@keyframes m7pop{0%{transform:scale(.4)}60%{transform:scale(1.6)}100%{transform:scale(1)}}
.m7 .fv{flex:1;min-width:0;text-align:center;font-family:var(--dg);font-size:20px;color:#fff;white-space:nowrap;text-shadow:0 2px 0 #6d0a1e}
.m7 .fv.s{font-size:15px;color:var(--gold)}
.m7 .pt{flex:none;height:32px;padding:0 12px;border:none;border-radius:16px;background:#3a0612;color:#ffe9b0;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:13px}
.m7 .main{flex:none;display:grid;grid-template-columns:minmax(0,1fr) var(--lw);gap:var(--lg)}
.m7 .screen{display:block;padding:7px;overflow:visible}
.m7 .reels,.m7 .rbg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.m7 .box3{position:relative}
.m7 .rbg{position:absolute;inset:0;z-index:0}
.m7 .rbg i{border-radius:10px;background:linear-gradient(180deg,#f3dcb0 0%,var(--cream) 18%,#fffdf6 50%,var(--cream) 82%,#f3dcb0 100%)}
.m7 svg.ln{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:1}
.m7 .reels{position:relative;z-index:2}
.m7 .reel{position:relative;height:calc(var(--h)*3);overflow:hidden;border-radius:10px}
.m7 .reel::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:10px;box-shadow:inset 0 14px 14px -8px rgba(60,20,0,.45),inset 0 -14px 14px -8px rgba(60,20,0,.45)}
.m7 .strip{position:absolute;left:0;top:0;width:100%;will-change:transform}
.m7 .cell{position:relative;height:var(--h);display:flex;align-items:center;justify-content:center;transition:opacity .15s}
.m7 .cell img{width:94%;height:92%;object-fit:contain;pointer-events:none}
/* 頭・胴・しっぽは、横にそろったとき1匹に見えるように、となりのリール側へ寄せる */
.m7 .cell.J img{width:100%;height:min(var(--h),var(--w,100px));object-position:right}
.m7 .reel:nth-child(2) .cell.J img{object-fit:fill}.m7 .reel:nth-child(3) .cell.J img{object-position:left}
.m7 .cell span{position:absolute;bottom:4%;left:50%;transform:translateX(-50%);font-family:var(--dg);font-size:calc(var(--h)*.14);color:#fff;background:#111;border-radius:6px;padding:0 5px;letter-spacing:1px;line-height:1.35;white-space:nowrap}
.m7 .cell.J span{background:var(--red,#c8102e)}
.m7 .cell.hit{z-index:2;animation:m7hit .5s ease-in-out infinite alternate}
.m7 .cell.J.hit{animation:m7bob .5s ease-in-out infinite}
.m7 .cell.hit img{filter:drop-shadow(0 0 8px #ffd23f) drop-shadow(0 0 4px #fff)}
@keyframes m7hit{to{transform:scale(1.14) rotate(-4deg)}}
.m7 .dimmed .cell:not(.hit){opacity:.3}
.m7 .cell.rg img{filter:drop-shadow(0 0 10px #ff2b2b) drop-shadow(0 0 4px #fff);animation:m7bob .4s infinite}
.m7 svg.ln polyline{fill:none;stroke-width:6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:14 8;animation:m7dash .5s linear infinite;filter:drop-shadow(0 0 4px #fff)}
@keyframes m7dash{to{stroke-dashoffset:-22}}
.m7 .rb{position:absolute;top:50%;z-index:6;pointer-events:none;transform:translate(-50%,-50%);font-family:var(--dg);font-size:42px;line-height:1.1;text-align:center;white-space:nowrap;color:#fff;opacity:0;-webkit-text-stroke:6px #c8102e;paint-order:stroke fill}
.m7 .rb.j{color:var(--gold);-webkit-text-stroke-color:#6d0a1e}
.m7 .rb.on{animation:m7reach 1.2s ease-out forwards}
@keyframes m7reach{0%{opacity:0;transform:translate(-50%,-50%) scale(3)}18%{opacity:1;transform:translate(-50%,-50%) scale(.9)}28%{transform:translate(-50%,-50%) scale(1.05)}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(1)}}
.m7 .cab.rch{animation:m7rch .35s ease-in-out infinite alternate}
.m7 .cab.rch .lamps img{animation:lamp .3s steps(1) infinite}
@keyframes m7rch{from{box-shadow:0 0 0 4px var(--gold),0 0 0 7px #8a4b0f,0 0 20px rgba(255,0,0,.6)}to{box-shadow:0 0 0 4px #fff,0 0 0 7px #ff0000,0 0 50px rgba(255,0,0,1)}}
.m7 .cab.fvr{animation:m7fvr .5s ease-in-out infinite alternate}
.m7 .cab.fvr .lamps img{animation:lamp .5s steps(1) infinite}
@keyframes m7fvr{from{box-shadow:0 0 0 4px var(--gold),0 0 0 7px #8a4b0f,0 0 30px rgba(255,150,40,.6)}to{box-shadow:0 0 0 4px #fff,0 0 0 7px #ff2b8a,0 0 50px rgba(255,60,200,.9)}}
.m7 .stops{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:0 7px}
.m7 .stop{height:var(--sh,66px);border:none;border-radius:18px;font-family:var(--dg);font-size:18px;letter-spacing:0;
  background:#4a1420;color:#a06a6a;box-shadow:0 6px 0 #24060c;touch-action:none}
.m7 .stop.on{background:radial-gradient(circle at 50% 30%,#ffe58a,#ffb21a 60%,#e07a00);color:#6d0a1e;box-shadow:0 6px 0 #7a3b06}
.m7 .stop.down{transform:translateY(5px);box-shadow:0 1px 0 #24060c}
.m7 .bet{display:flex;align-items:center;justify-content:center;gap:8px;margin:12px 0 0;padding-left:7px}
.m7 .bet button{width:52px;height:44px;border:none;border-radius:14px;background:#3a0612;color:#ffe9b0;box-shadow:0 4px 0 #1d0309;display:flex;align-items:center;justify-content:center}
.m7 .bet button svg{width:22px;height:22px;stroke:currentColor;stroke-width:4;stroke-linecap:round;stroke-linejoin:round;fill:none}
.m7 .bet button:active{transform:translateY(3px);box-shadow:0 1px 0 #1d0309}
.m7 .bet button:disabled{opacity:.35;pointer-events:none}
.m7 .bet div{width:118px;display:flex;align-items:baseline;justify-content:center;gap:6px}
.m7 .bet small{font-weight:800;font-size:12px;color:#ffd9c2}
.m7 .bet b{font-family:var(--dg);font-weight:400;font-size:25px;line-height:1;color:var(--gold)}
/* こげこげゲージ：レバーの下、STOPの右。外れるたびに、下から順にこげていく。5つで焼き上がり */
.m7 .low{display:grid;grid-template-columns:minmax(0,1fr) var(--lw);gap:var(--lg);margin-top:12px}
.m7 .kg{display:flex;flex-direction:column-reverse;justify-content:space-between;gap:2px;padding:9px 0 7px;border-radius:16px;background:#2a040c;box-shadow:inset 0 0 0 3px #b8862e}
.m7 .kg i{position:relative;flex:1;min-height:0;--k:0%}
.m7 .kg img{position:absolute;left:0;top:-7px;width:100%;height:calc(100% + 12px);object-fit:contain;pointer-events:none}
.m7 .kg img:first-child{filter:grayscale(1) brightness(.62)}
.m7 .kg img+img{clip-path:inset(calc(100% - var(--k)) 0 0 0);transition:clip-path .3s}
.m7 .kg i.pop{animation:m7kg .4s cubic-bezier(.2,1.8,.4,1)}.m7 .kg.big i.pop{animation:m7pop .5s cubic-bezier(.2,1.8,.4,1)}
@keyframes m7kg{0%{transform:scale(1)}40%{transform:scale(1.22)}100%{transform:scale(1)}}
.m7 .kg.full{box-shadow:inset 0 0 0 3px var(--gold),0 0 18px #ff8a00}.m7 .kg.full i{animation:m7shv .1s linear infinite}
/* レバー：リールの右どなり。たての溝を、赤い玉が下がる。--p は下げた量（0〜1） */
.m7 .lever{--p:0;position:relative;width:100%;padding:0;border:none;background:none;touch-action:none}
.m7 .lever .slot{position:absolute;inset:0;border-radius:16px;background:linear-gradient(180deg,#8a4b0f,#5a2a08);box-shadow:inset 0 0 0 3px var(--gold)}
.m7 .lever .slot::after{content:"";position:absolute;left:50%;top:12%;bottom:12%;width:14px;margin-left:-7px;border-radius:7px;background:#1a0608}
.m7 .lever .rod{position:absolute;left:50%;top:26%;height:24%;width:10px;margin-left:-5px;border-radius:5px;transform-origin:50% 100%;transform:scaleY(calc(1 - 2*var(--p)));background:linear-gradient(90deg,#8d8d95,#fff 45%,#77777f);transition:transform .26s cubic-bezier(.3,1.7,.5,1)}
.m7 .lever .run{position:absolute;left:0;right:0;top:26%;height:48%;transform:translateY(calc(var(--p)*100%));pointer-events:none;transition:transform .26s cubic-bezier(.3,1.7,.5,1)}
.m7 .lever .knob{position:absolute;left:50%;top:0;width:var(--kn);height:var(--kn);margin:calc(var(--kn)/-2) 0 0 calc(var(--kn)/-2);border-radius:50%;
  background:radial-gradient(circle at 35% 28%,#ffc0b4 0 6%,#f0402e 34%,#b3121c 75%,#7a0812);box-shadow:0 5px 8px rgba(0,0,0,.55)}
.m7 .lever.down{--p:1}
.m7 .lever.down .rod,.m7 .lever.down .run{transition-duration:.07s;transition-timing-function:ease-in}
.m7 .lever.hold .rod,.m7 .lever.hold .run{transition:none}
.m7 .lever.off .knob{filter:brightness(.55) saturate(.7)}
/* 当たりの文字・パカッ・帯・抽選（無印の見た目） */
.m7fx{font-family:"Dela Gothic One","M PLUS Rounded 1c"}
.m7ov{position:fixed;z-index:41;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none}
.m7ov .bt{text-align:center;line-height:1.05;white-space:nowrap;font-size:min(48px,12vw);background:linear-gradient(180deg,#fff 0%,#fff6b0 30%,var(--gold) 55%,#ff8a00 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 4px 0 #6d0a1e) drop-shadow(0 0 3px #6d0a1e) drop-shadow(0 0 14px rgba(255,120,0,.9));animation:m7big .5s cubic-bezier(.2,1.6,.4,1) both}
.m7ov .t2{font-size:min(56px,13vw)}.m7ov .t3{font-size:min(56px,10.5vw)}.m7ov .t4{font-size:min(70px,16vw)}
.m7ov .rb2{background:linear-gradient(90deg,#ff3b3b,#ffb21a,#fff23b,#4dff6a,#3bd6ff,#b23bff,#ff3b9a);-webkit-background-clip:text;background-clip:text;background-size:200% 100%;animation:m7big .5s cubic-bezier(.2,1.6,.4,1) both,m7move 1s linear infinite,m7wob .25s .5s ease-in-out infinite alternate}
.m7ov .am{font-size:34px;color:#fff;margin-top:8px;-webkit-text-stroke:5px #6d0a1e;paint-order:stroke fill;animation:m7big .45s .12s both;white-space:nowrap}
.m7ov .am.s{font-size:min(21px,5.4vw)}
.m7ov.out>*{animation:m7out .3s forwards!important}
@keyframes m7big{0%{transform:scale(3) rotate(-10deg);opacity:0}100%{transform:none;opacity:1}}
@keyframes m7out{to{opacity:0;transform:scale(1.3)}}
@keyframes m7move{to{background-position:200% 0}}
@keyframes m7wob{from{transform:rotate(-3deg)}to{transform:scale(1.06) rotate(3deg)}}
.m7ov .eat{position:relative;width:216px;height:140px;margin-bottom:-4px;animation:m7big .4s both}
.m7ov .eat img{position:absolute;top:0;width:140px;height:140px;object-fit:contain}
.m7ov .eat .w{left:38px;animation:m7shv .08s linear infinite}
.m7ov .eat .l{left:0;opacity:0}.m7ov .eat .r{left:74px;opacity:0}
.m7ov .eat.open{animation:m7jmp .4s .45s ease-in-out infinite alternate}
.m7ov .eat.open .w{opacity:0}.m7ov .eat.open .l,.m7ov .eat.open .r{opacity:1}
.m7ov .eat.open .l{animation:m7l .45s cubic-bezier(.2,1.6,.4,1) forwards}.m7ov .eat.open .r{animation:m7r .45s cubic-bezier(.2,1.6,.4,1) forwards}
@keyframes m7l{to{transform:translateX(-30px) rotate(-14deg)}}@keyframes m7r{to{transform:translateX(30px) rotate(14deg)}}
@keyframes m7shv{0%,100%{transform:translate(-2px,0) rotate(-2deg)}50%{transform:translate(2px,-1px) rotate(2deg)}}
@keyframes m7jmp{to{transform:translateY(-12px) rotate(4deg)}}
.m7cut{position:fixed;left:0;right:0;top:50%;height:140px;z-index:43;pointer-events:none;overflow:hidden;background:repeating-linear-gradient(90deg,#ffb21a 0 24px,#ffd23f 24px 48px);box-shadow:0 0 0 5px #fff,0 0 50px #ff2b8a;animation:m7band 1.4s ease-in-out forwards}
.m7cut img{position:absolute;height:140px;top:0;animation:m7ci 1.4s ease-out forwards}
.m7cut b{position:absolute;right:16px;top:50%;font-weight:400;font-size:min(34px,8.4vw);line-height:1.15;text-align:right;color:#fff;-webkit-text-stroke:6px #1a0b2e;paint-order:stroke fill;white-space:nowrap;animation:m7ct 1.4s ease-out forwards}
@keyframes m7band{0%,100%{transform:translateY(-50%) skewY(-6deg) scaleY(0)}12%,85%{transform:translateY(-50%) skewY(-6deg)}}
@keyframes m7ci{0%{left:110%}20%{left:2%}80%{left:5%}100%{left:-60%}}
@keyframes m7ct{0%{opacity:0;transform:translate(-100px,-50%) skewY(6deg)}25%,85%{opacity:1;transform:translateY(-50%) skewY(6deg)}100%{opacity:0;transform:translateY(-50%) skewY(6deg)}}
.m7jmb{position:fixed;top:40%;left:100%;z-index:44;display:flex;pointer-events:none;height:130px;animation:m7swim 3.6s linear forwards}
.m7jmb div{display:flex;animation:m7wave .5s ease-in-out infinite alternate}
.m7jmb img{height:130px;width:130px;margin-left:-1px}
@keyframes m7swim{to{transform:translateX(calc(-100vw - 100%))}}@keyframes m7wave{from{transform:translateY(-10px)}to{transform:translateY(10px)}}
.m7ask{position:fixed;inset:0;z-index:42;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(16,6,28,.8);animation:m7fade .2s}
@keyframes m7fade{from{opacity:0}}
.m7ask .d{width:min(380px,100%);padding:24px 18px;border-radius:28px;text-align:center;background:#3c1030;box-shadow:0 0 0 3px var(--gold);animation:m7dlg .4s cubic-bezier(.2,1.5,.4,1)}
@keyframes m7dlg{from{transform:scale(.4) rotate(-6deg);opacity:0}}
.m7ask .tt{font-size:27px;color:var(--gold);line-height:1.15;margin-bottom:10px}
.m7ask .rw{display:flex;justify-content:center;gap:2px;min-height:40px}.m7ask .rw img{width:40px;height:40px;object-fit:contain;animation:m7bob .6s ease-in-out infinite}
.m7ask .f{display:block;width:120px;height:120px;margin:4px auto -4px;object-fit:contain}
.m7ask .ro{font-size:54px;line-height:1.2;color:#c9b6d9}
.m7ask .ok .ro{color:var(--gold)}.m7ask .ng .f{filter:grayscale(.5) brightness(.75)}
.m7ask .fin.ok .f{animation:m7jump .4s ease-in-out infinite alternate}.m7ask .fin .ro{animation:m7big .35s cubic-bezier(.2,1.6,.4,1)}
@keyframes m7jump{from{transform:rotate(-6deg)}to{transform:translateY(-16px) rotate(6deg) scale(1.08)}}
.m7peek{position:fixed;width:110px;z-index:40;pointer-events:none}
.m7peek img{width:100%;display:block}.m7peek b{position:absolute;top:-14px;left:50%;transform:translateX(-50%);white-space:nowrap;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:13px;background:#fff;color:#1a0b2e;border-radius:10px;padding:2px 8px}
.m7peek.r{right:0;--o:110% 0;--i:18% 0;rotate:-8deg}.m7peek.l{left:0;--o:-110% 0;--i:-18% 0;rotate:8deg}.m7peek.l img{transform:scaleX(-1)}.m7peek.l b{left:72%}.m7peek.r b{left:28%}
.m7peek.b{bottom:0;--o:0 110%;--i:0 18%}.m7peek.t{top:0;--o:0 -110%;--i:0 -18%}.m7peek.t img{transform:rotate(180deg)}.m7peek.t b{top:auto;bottom:-14px}
.m7peek{animation:m7peek 1.8s ease-in-out forwards}
@keyframes m7peek{0%,100%{translate:var(--o)}25%,70%{translate:var(--i)}}
.m7pay{position:fixed;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;padding:22px 16px;background:rgba(10,4,20,.82)}
.m7pay .p{position:relative;width:100%;max-width:400px;max-height:100%;display:flex;flex-direction:column;background:#2c0f28;border:3px solid var(--gold);border-radius:18px}
.m7pay .x{position:absolute;top:-16px;right:-10px;z-index:2;width:44px;height:44px;border:3px solid var(--gold);border-radius:50%;display:flex;align-items:center;justify-content:center;background:#3a1030;color:#fff}
.m7pay .bd{overflow:auto;padding:14px 16px;-webkit-overflow-scrolling:touch}
.m7pay h2{font-family:"Dela Gothic One","M PLUS Rounded 1c";font-weight:400;color:var(--gold);text-align:center;font-size:22px;margin-bottom:6px}
.m7pay .r{display:flex;align-items:center;gap:8px;padding:3px 0;border-bottom:1px solid #ffffff1c}
.m7pay .r img{width:38px;height:38px;object-fit:contain}.m7pay .r i{display:flex}.m7pay .r i.j img+img{margin-left:-1px}.m7pay .r span{flex:1;font-weight:800;font-size:14px;color:#fff}
.m7pay .r b{font-family:"Dela Gothic One","M PLUS Rounded 1c";font-weight:400;color:var(--gold);font-size:18px;white-space:nowrap}
.m7pay p{font-size:14px;line-height:1.6;color:#ffd9c2;margin-top:10px}
.m7ask .gf .ro{font-size:min(36px,8.6vw);color:var(--gold)}.m7ask .nt{min-height:27px;margin-top:6px;font-family:"M PLUS Rounded 1c";font-weight:800;font-size:18px;line-height:1.5;color:#fff}.m7ask .nt.y{font-family:"Dela Gothic One","M PLUS Rounded 1c";font-weight:400;font-size:26px;line-height:27px}
@media (max-width:360px){.m7{--lw:50px;--lg:6px;--kn:46px}.m7 .bet{gap:4px}.m7 .bet button{width:48px}.m7 .bet div{width:104px}.m7 .bet b{font-size:22px}.m7 .stop{font-size:15px}.m7 .hd small,.m7 .fvr .ch{display:none}.m7 .pt{padding:0 9px}.m7pay .r img{width:30px;height:30px}.m7pay .r span{font-size:13px}}
`);
/* 音。無印の音と同じ作りの音を、島の音のしくみで鳴らす */
function noise(d,vol,hp){ if(!Snd.on||!Snd.ctx) return; const c=Snd.ctx, t=c.currentTime, n=c.sampleRate*d|0;
  if(!noise.b||noise.n<n){ noise.n=n; noise.b=c.createBuffer(1,n,c.sampleRate); const a=noise.b.getChannelData(0); for(let i=0;i<n;i++) a[i]=Math.random()*2-1; }
  const s=c.createBufferSource(), f=c.createBiquadFilter(), g=c.createGain(); s.buffer=noise.b; f.type='highpass'; f.frequency.value=hp;
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+d); s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t+d); }
const SE={
  lever(){ Snd.tone(220,.08,'square',.07); Snd.tone(660,.12,'square',.045,.04); noise(.05,.07,1500); },
  press(){ noise(.025,.12,2500); },
  land(){ Snd.tone(150,.13,'sine',.26,0,.5); noise(.04,.06,1200); },
  tick(){ Snd.tone(1400+Math.random()*200,.03,'square',.03); },
  boom(){ Snd.tone(90,.6,'sine',.3,0,.3); noise(.4,.18,200); },
  up(){ Snd.tone(200,.5,'sawtooth',.08,0,6); Snd.tone(300,.5,'square',.035,.05,5); },
  heart(){ Snd.tone(70,.15,'sine',.3); Snd.tone(60,.15,'sine',.27,.2); },
  paku(){ noise(.06,.2,600); Snd.tone(500,.05,'square',.06); Snd.tone(900,.12,'triangle',.07); },
  replay(){ Snd.tone(784,.1,'square',.05); Snd.tone(1047,.16,'square',.05,.08); },
  lose(){ Snd.tone(330,.12,'triangle',.05); Snd.tone(262,.18,'triangle',.05,.1); },
  reach(j){ for(let i=0;i<8;i++) Snd.tone(400+i*80,.1,'square',.045,i*.06); if(j) for(let i=0;i<8;i++) Snd.tone(800+i*120,.12,'sawtooth',.035,.5+i*.06); },
  win(t){ const s=[523,659,784,1047,1319,1568,2093], n=[3,4,6,7,7][t]; for(let i=0;i<n;i++) Snd.tone(s[i],.18,'square',.06,i*.08);
    if(t>=2) for(let i=0;i<n;i++) Snd.tone(s[i]*1.5,.22,'triangle',.05,.5+i*.07);
    if(t>=3) [784,784,784,1047,988,1047,1319,1568].forEach((f,i)=>Snd.tone(f,.2,'sawtooth',.045,1.1+i*.13)); },
};
/* 曲（無印と同じ2曲。フィーバー中だけ fever.mp3）。島の音ボタンに合わせ、台を離れるか画面を閉じたら止める */
const BGM={src:null,g:null,buf:{},want:false,k:'bgm',
  async start(){ this.want=true; const c=Snd.ctx, k=this.k; if(!c||this.src) return;
    try{ if(!this.buf[k]){ const r=await fetch('slot1/sound/'+k+'.mp3'); const a=await r.arrayBuffer(); this.buf[k]=await new Promise((ok,ng)=>c.decodeAudioData(a,ok,ng)); } }catch(e){ return; }
    if(!this.want||this.src) return; if(k!==this.k) return this.start();
    this.g=c.createGain(); this.g.gain.value=0; this.g.connect(c.destination); this.src=c.createBufferSource(); this.src.buffer=this.buf[k]; this.src.loop=true; this.src.connect(this.g); this.src.start(); this.vol(); },
  set(k){ if(this.k===k) return; this.k=k; if(!this.want) return; this.halt(); this.start(); },
  vol(){ if(this.g) this.g.gain.setTargetAtTime(Snd.on&&!document.hidden?.22:0,Snd.ctx.currentTime,.15); },
  halt(){ if(this.src){ const s=this.src; try{ this.g.gain.setTargetAtTime(0,Snd.ctx.currentTime,.1); s.stop(Snd.ctx.currentTime+.5); }catch(e){} this.src=this.g=null; } },
  stop(){ this.want=false; this.halt(); } };

let st=null, root=null, H=80, bet=100, state='idle', flag=null, us=[0,0], tops=[], reels=[], raf=0, last=0, timers=[], G=null, reaching=null, hb=0, token=0, skip=null, before=null;
const q=s=>root.querySelector(s), qa=s=>[...root.querySelectorAll(s)];
const later=(f,ms)=>timers.push(setTimeout(f,ms));
const TOPS=()=>TI.S.last.L07pos||(TI.S.last.L07pos=[13,14,3]); // 前に止まった位置（開き直しても同じ絵で待つ）
const seatState=()=>{ const a=TI.S.l7||(TI.S.l7={}), k=TI.seat7(); if(!a[k]||a[k].g==null) a[k]={...M.newState(),...a[k]}; return a[k]; }; // 前の保存にゲージがなければ足す // 連チャンとフィーバーの続き（台ごと）
const stake=()=>M.free(G)?G.b:bet;
const node=(cls,html,ms)=>{ const e=h(`<div class="m7fx ${cls}">${html}</div>`); document.body.appendChild(e); if(ms) setTimeout(()=>e.remove(),ms); return e; };
// 待つ。レバーか画面をもう一度押すと、待ちを切り上げて次へ進む
const wait=ms=>new Promise(res=>{ const t=setTimeout(done,ms); function done(){ clearTimeout(t); if(skip===done) skip=null; res(); } skip=done; });

function render(){
  const TAG={G:()=>'WILD',J:c=>['頭','胴','しっぽ'][c]};
  const cells=c=>Array.from({length:M.N+4},(_,i)=>{ const k=M.at(c,0,i); return `<div class="cell ${k}" data-k="${i%M.N}"><img src="${IMG(M.img(c,k))}" alt="">${TAG[k]?`<span>${TAG[k](c)}</span>`:''}</div>`; }).join('');
  st.innerHTML='';
  root=h(`<div class="machine m7">
    ${cabinet('',`<div class="hd"><small>連チャン</small><div class="ch">${`<img src="${IMG('t06')}" alt="">`.repeat(5)}</div><div class="fv"></div><button class="pt">配当表</button></div>
      <div class="main"><div class="screen"><div class="box3"><div class="rbg"><i></i><i></i><i></i></div><svg class="ln"></svg><div class="reels">${[0,1,2].map(c=>`<div class="reel"><div class="strip">${cells(c)}</div></div>`).join('')}</div><div class="rb"></div></div></div>
        <button class="lever" aria-label="レバー"><span class="slot"></span><span class="rod"></span><span class="run"><span class="knob"></span></span></button></div>
      <div class="low"><div><div class="stops">${[0,1,2].map(c=>`<button class="stop" data-c="${c}">STOP</button>`).join('')}</div>
      <div class="bet"><button data-d="-1" aria-label="BETを下げる">${ARR(-1)}</button><div><small>BET</small><b data-b></b></div><button data-d="1" aria-label="BETを上げる">${ARR(1)}</button></div></div>
        <div class="kg">${`<i><img src="${IMG('t23')}" alt=""><img src="${IMG('t23')}" alt=""></i>`.repeat(5)}</div></div>`)}
  </div>`);
  st.appendChild(root);
  reels=qa('.strip').map((el,c)=>({el,pos:TOPS()[c],mode:'stop'}));
  leverPull(q('.lever'));
  qa('.stop').forEach((b,c)=>b.addEventListener('pointerdown',e=>{ e.preventDefault(); press(c); }));
  qa('.bet button').forEach(b=>b.onclick=()=>changeBet(+b.dataset.d));
  q('.pt').onclick=()=>{ if(state==='spin') return; Snd.init(); Snd.click(); payTable(); };
}
/* レバーは、押して離しても、下へ引いても回る。引いている間は玉が指についてくる */
function leverPull(lv){
  let y0=null, done=false; const set=v=>v==null?lv.style.removeProperty('--p'):lv.style.setProperty('--p',v);
  lv.addEventListener('pointerdown',e=>{ e.preventDefault(); if(y0!=null) return; Snd.init(); y0=e.clientY; done=false; try{ lv.setPointerCapture(e.pointerId); }catch(_){} lv.classList.add('hold'); set(.15); });
  lv.addEventListener('pointermove',e=>{ if(y0==null) return; const d=e.clientY-y0; set(Math.max(.15,Math.min(1,.15+d/(lv.clientHeight*.48)))); if(!done&&d>=24){ done=true; pull(); } });
  lv.addEventListener('pointerup',()=>{ if(y0==null) return; y0=null; lv.classList.remove('hold'); set(null); if(!done) pull(); });
  lv.addEventListener('pointercancel',()=>{ y0=null; lv.classList.remove('hold'); set(null); });
}
/* コマの高さを画面に合わせる。整数にして、止まったときに絵がずれないようにする */
function layout(){
  if(!root||!root.isConnected) return;
  const w=q('.reel').clientWidth, full=Math.floor(w*1.12); if(!w) return; root.style.setProperty('--w',w+'px');
  root.style.setProperty('--sh','68px'); root.style.setProperty('--h',full+'px');
  const lampRoom=14, used=q('.cab').offsetHeight+14+lampRoom, room=root.clientHeight-used;
  H=Math.max(44,Math.min(full,full+Math.floor(room/3))); root.style.setProperty('--h',H+'px');
  if(room>0) root.style.setProperty('--sh',Math.min(100,68+Math.floor(room*.4))+'px');
  else if(H<62){ root.style.setProperty('--sh','56px'); H+=3; root.style.setProperty('--h',H+'px'); } // 背の低い画面はリールを優先
  draw();
}
const draw=()=>reels.forEach(r=>{ r.el.style.transform=`translate3d(0,${-M.mod(r.pos)*H}px,0)`; });

/* ===== 動き =====
   mode: spin（回転）→ slide（止まる位置まで同じ速さ）→ land（小さく行きすぎて戻る）→ stop */
function advance(now){
  const dt=Math.min(.05,Math.max(0,(now-last)/1000))/SLOW; last=now;
  let moving=false;
  reels.forEach((r,c)=>{
    if(r.mode==='spin'){ r.t+=dt; r.k+=((reaching?SLOW3:1)-r.k)*Math.min(1,dt*6); r.pos=M.mod(r.pos-SPEED*r.k*Math.min(1,r.t/RAMP)*dt);
      if(!r.ready&&r.t>=RAMP){ r.ready=true; ui(); if(r.queued) r.fire=true; } moving=true; }
    else if(r.mode==='slide'){ r.d-=SPEED*r.k*dt; if(r.d<=0){ r.mode='land'; r.t=0; r.pos=r.to; SE.land(); landed(c); } else r.pos=M.mod(r.to+r.d); moving=true; }
    if(r.mode==='land'){ r.t+=dt; const k=r.t; r.pos=M.mod(r.to-.17*Math.sin(k*34)*Math.exp(-k*17)); if(k>=.26){ r.mode='stop'; r.pos=r.to; } moving=true; }
  });
  return moving;
}
function loop(){
  const moving=advance(performance.now()); draw();
  reels.forEach((r,c)=>{ if(r.fire){ r.fire=false; press(c); } });
  raf=moving?requestAnimationFrame(loop):0;
}
function run(){ last=performance.now(); if(!raf) raf=requestAnimationFrame(loop); }

/* ===== 操作 ===== */
function pull(){
  Snd.init(); BGM.start();
  if(state==='show'){ skip&&skip(); return; }
  if(state!=='idle'||$('#ask').classList.contains('show')||document.querySelector('.m7pay')) return;
  const free=M.free(G), b=stake();
  if(!free&&TI.S.hand<b){ checkBroke(); return; }
  if(TI.S.pend) return;
  state='spin'; clearWin();
  flag=M.draw(G,TI.set7().m[TI.seat7()-1].s,Math.random()); us=[0,0,0,0].map(Math.random); const look=label(G);
  const dev=TI.DEV&&TI.DEV.lk; if(dev&&(dev in M.PAY||dev==='X')) flag=dev;
  const kg=TI.DEV&&TI.DEV.kg; if(kg&&!G.on){ flag=null; G.g={...G.g,[b]:M.GMAX-1}; us[3]={free:.2,anko:.55,boost:.8,fever:.95}[kg]??us[3]; } // 確認用だけ：?kg=anko などで、次のはずれで焼き上がる
  if(!TI.begin(ID,free?0:b)){ state='idle'; return; }
  M.lever(G);
  tops=[null,null,null]; TI.S.pend.mo={f:flag,u:us,b,t:tops,s:look}; TI.save();
  const lv=q('.lever'); lv.classList.add('down'); later(()=>lv.classList.remove('down'),140); SE.lever();
  reels.forEach(spinUp); ui(); run();
}
const label=g=>g.on?'':g.a>0?'あつあつ':g.n>0&&!g.r?'ただ焼き':''; // 上に出す、いまの回の種類
const spinUp=r=>{ r.mode='spin'; r.t=0; r.k=1; r.ready=false; r.queued=false; r.fire=false; };
function press(c){
  const r=reels[c], b=qa('.stop')[c]; if(state!=='spin'||r.mode!=='spin') return;
  b.classList.add('down'); later(()=>b.classList.remove('down'),110);
  if(!r.ready){ r.queued=true; return; } // 回り始めに押した分は、最高速になったところで止める
  advance(performance.now()); // 押したその瞬間の位置から数える（1つ前の描画の位置ではなく）
  if(r.mode!=='spin') return;
  const base=Math.floor(r.pos), t=M.stop(tops,c,base,flag);
  tops[c]=t; r.to=t; r.d=M.mod(r.pos-t); r.mode='slide'; SE.press();
  const mo=TI.S.pend.mo; mo.t=tops;
  // 最後の1本を押したら、払う額と、そのあとの連チャン・フィーバーを先に保存する（止まるまでの間に閉じても同じ結果で精算）
  if(tops.every(x=>x!=null)){ before={...G}; result=M.settle(G,tops,mo.b,mo.u); TI.S.pend.res={pay:result.pay}; }
  TI.S.last.L07pos=reels.map((x,i)=>tops[i]??TOPS()[i]); TI.save();
  ui();
}
let result=null;
function landed(c){
  const moving=reels.filter(r=>r.mode==='spin'||r.mode==='slide').length;
  if(moving===1&&reels.some(r=>r.mode==='spin')) showReach(M.reach(tops));
  if(!moving){ endReach(); later(settle,90); }
}
/* リーチ：残り1本がゆっくりになり、文字は止まった2本の上に出す（回っているリールの絵を隠さない） */
function showReach(list){
  if(!list.length||reaching) return; const j=list[0].k==='J'; reaching=list; q('.cab').classList.add('rch');
  list.forEach(x=>M.LINES[x.i].forEach((r,c)=>{ if(tops[c]!=null) mark(c,r,'rg'); }));
  const on=[0,1,2].filter(c=>tops[c]!=null), w=q('.reel').clientWidth+6, rb=q('.rb'), side=on[1]-on[0]===1, fit=(side?w*2:w)-14; rb.innerHTML=j?(side?'ジャンボリーチ！':'ジャンボ<br>リーチ！'):'リーチ！'; rb.className='rb'+(j?' j':'');
  rb.style.left=(on[1]-on[0]===1?(on[0]+1)*w-3:on[0]*w+w/2)+'px'; rb.style.fontSize=Math.min(42,Math.floor(fit/(j&&side?7.6:3.8)))+'px'; void rb.offsetWidth; rb.classList.add('on');
  SE.reach(j); flash(j?'#ffd23f':'#ff4040'); clearInterval(hb); hb=setInterval(()=>SE.heart(),520);
}
function endReach(){ clearInterval(hb); hb=0; if(!root) return; q('.cab').classList.remove('rch'); q('.rb').className='rb'; qa('.rg').forEach(e=>e.classList.remove('rg')); }
const mark=(c,row,cls)=>reels[c].el.querySelectorAll(`[data-k="${M.mod(tops[c]+row)}"]`).forEach(e=>e.classList.add(cls));
function settle(){
  if(state!=='spin'||!root.isConnected) return;
  const p=TI.S.pend, r=result, missed=reaching&&!r.w; reaching=null;
  const big=r.ev.filter(e=>!['replay','chain','gauge'].includes(e.e)); state=big.length?'show':'idle'; if(!big.length) before=null;
  TI.finish(ID,p.bet,r.pay,{});
  const gift=r.ev.find(e=>e.e==='yaki'); if(gift&&gift.pay) holdHand(gift.pay);
  if(r.w){ if(r.pay) setRec(ID,'max',r.mult*(r.fever?2:1)); showWin(r); } else if(missed) peek('おしい…');
  const gz=r.ev.find(e=>e.e==='gauge'); ui(r.ev.some(e=>e.e==='chain')); if(gz) kogePop(gz); if(big.length) events(r,big); else if(!r.w&&!M.free(G)) checkBroke();
}
/* こげこげゲージ。満タンの回は、ごほうびを見せ終わるまで5つそろった絵のまま（gfull） */
let gfull=false;
function koge(v){ const g=gfull?M.GMAX:M.gauge(v,bet), c=M.GMAX/5; qa('.kg i').forEach((e,k)=>e.style.setProperty('--k',Math.max(0,Math.min(1,(g-k*c)/c))*100+'%')); q('.kg').classList.toggle('full',gfull); }
function kogePop(e){ const k=Math.min(4,Math.floor((e.g-1)/(M.GMAX/5))), x=qa('.kg i')[k]; q('.kg').classList.toggle('big',e.big); x.classList.remove('pop'); void x.offsetWidth; x.classList.add('pop'); }
// あんこプレゼントは先に払って保存してあるので、絵が止まるまで手持ちの数字だけ前のままにしておく
const holdHand=n=>{ setAnko.tok=(setAnko.tok||0)+1; $('#ankoV').textContent=fmt(TI.S.hand-n); $('#ankoBox').classList.remove('up','pop'); };
const GIFTS={free:['t39','ただ焼き5回！','無料で回せる'],anko:['t04','あんこプレゼント！',''],boost:['t06','あつあつタイム！','5回、当たりやすい'],fever:['t30','フィーバー突入！','']};
// ごほうびの絵と名前が入れ替わり、だんだん遅くなって止まる（無印と同じ）
async function giftShow(e){
  const tk=token, K=Object.keys(GIFTS), p=node('m7ask',`<div class="d gf ok"><div class="tt">焼き上がり！</div><img class="f" alt=""><div class="ro"></div><div class="nt"></div></div>`), d=p.firstElementChild, set=k=>{ p.querySelector('.f').src=IMG(GIFTS[k][0]); p.querySelector('.ro').textContent=GIFTS[k][1]; };
  let iv=70, i=0, sum=0; while(sum<1900){ set(K[i++%4]); SE.tick(); const t0=performance.now(); await wait(iv); if(tk!==token) break; if(performance.now()-t0<iv*.6) break; sum+=iv; iv*=1.15; }
  if(e.pay){ const v=TI.S.hand; TI.S.hand-=e.pay; setAnko(v); } if(tk!==token) return;
  set(e.k); d.classList.add('fin'); const nt=p.querySelector('.nt'); nt.textContent=e.pay?'+'+fmt(e.pay):GIFTS[e.k][2]; nt.classList.toggle('y',!!e.pay); SE.win(2); flash('#ffd23f'); burst(innerWidth/2,innerHeight/2,14);
  await wait(1700); p.remove();
}
function clearWin(){ timers.forEach(clearTimeout); timers=[]; token++; skip=null; document.querySelectorAll('.m7fx').forEach(e=>e.remove()); FX.parts.length=0; // 飛んでいるたい焼きが次のリールを隠さないように消す
  if(!root) return; endReach(); qa('.stop').forEach(b=>b.classList.remove('down')); q('.lever').classList.remove('down');
  q('.reels').classList.remove('dimmed'); q('.ln').innerHTML=''; q('.cab').classList.remove('hot'); qa('.hit').forEach(e=>e.classList.remove('hit')); }
const over=html=>{ const b=q('.reels').getBoundingClientRect(), w=q('.cab').getBoundingClientRect(), e=node('m7ov',html); Object.assign(e.style,{left:w.left+'px',top:b.top+'px',width:w.width+'px',height:b.height+'px'}); return e; };
const fade=(e,ms)=>{ later(()=>e.classList.add('out'),ms); later(()=>e.remove(),ms+320); };
/* 当たり：線はたい焼きの後ろ（背景の上）に引き、そろった絵を光らせ、ほかの絵は薄くする。次のレバーでいつでも切り上げられる */
const TIME=[1100,1400,2300,3000,3600];
function showWin(r){
  const w=r.w, m=r.mult, tier=w.k==='J'?4:m>=30?3:m>=10?2:m>=3?1:0, wrap=q('.reels'), W=wrap.clientWidth, cw=q('.reel').clientWidth, x=c=>c*(cw+6)+cw/2, y=i=>(i+.5)*H;
  const L=M.LINES[w.i], s=(L[2]-L[0])/2*H/(cw+6), e=cw*.6, svg=q('.ln'); svg.setAttribute('viewBox',`0 0 ${W} ${H*3}`);
  svg.innerHTML=`<polyline stroke="${w.k==='B'?'#3a1a0a':LINE_COL[w.i]}" points="${x(0)-e},${y(L[0])-(s?s*e*.8:0)} ${x(0)},${y(L[0])} ${x(1)},${y(L[1])} ${x(2)},${y(L[2])} ${x(2)+e},${y(L[2])+(s?s*e*.8:0)}"/>`;
  L.forEach((row,c)=>mark(c,row,'hit')); if(w.k==='B') return;
  wrap.classList.add('dimmed');
  if(r.ev.some(v=>v.e==='replay')){ SE.replay(); later(()=>{ const p=centerOf(wrap); burst(p.x,p.y,4); fade(over('<div class="bt">リプレイ</div><div class="am s">次の1回は無料</div>'),900); },300); return; }
  SE.win(tier); q('.cab').classList.add('hot'); if(tier>=2) flash(tier>=3?'#ffd23f':'#fff');
  // 先にそろった線を見せてから、文字と額を出す。10倍からは、たい焼きが2つにパカッと割れる
  later(()=>{ if(!wrap.isConnected) return; const p=centerOf(wrap);
    const o=over(`${tier>=2?`<div class="eat"><img class="w" src="${IMG('t00')}"><img class="l" src="${IMG('t21')}"><img class="r" src="${IMG('t22')}"></div>`:''}<div class="bt t${tier}${tier>=3?' rb2':''}">${['うまい！','あつあつ！','大当たり！！','超・大当たり！！！','ジャンボ<br>たい焼き'][tier]}</div><div class="am">+${fmt(r.pay)}</div>`);
    burst(p.x,p.y,[4,9,18,30,34][tier]); if(tier>=2){ shake(tier>=3); rain([0,0,20,50,70][tier]); }
    if(tier===4){ SE.boom(); node('m7jmb',`<div>${['t25',...Array(Math.ceil(innerWidth/130)+3).fill('t26'),'t27'].map(k=>`<img src="${IMG(k)}">`).join('')}</div>`,3800); }
    if(tier>=2) later(()=>{ const t=o.querySelector('.eat'); if(t){ t.classList.add('open'); SE.paku(); flash('#fff6d0'); } },700);
    fade(o,TIME[tier]-300); },tier?460:300);
  later(()=>q('.cab').classList.remove('hot'),TIME[tier]+400);
}
/* 連チャンのあとの抽選・フィーバーの始まりと終わり。結果はもう保存してあり、ここは見せるだけ */
async function events(r,big){
  const tk=token, live=()=>tk===token&&root&&root.isConnected; tapSkip(true);
  if(r.w&&r.w.k!=='B') await wait(TIME[r.w.k==='J'?4:r.mult>=30?3:r.mult>=10?2:r.mult>=3?1:0]+(r.ev[0].e==='replay'?100:300)); if(!live()) return; clearMarks();
  const reveal=()=>{ before=null; ui(); }; // 連チャンのランプは、演出が見せたところで変える
  for(const e of big){
    if(e.e==='yaki'){ gfull=true; ui(); await wait(350); if(live()){ SE.up(); flash('#ffd23f'); cut('t23','焼き上がり！'); await wait(1300); } await giftShow(e); gfull=false; if(!live()) return; reveal(); await wait(150); }
    if(e.e==='koge'){ SE.boom(); shake(false); flash('#ff9e1b'); cut('t23','こげこげ延長！'); reveal(); await wait(1450); }
    if(e.e==='more'){ SE.up(); cut('t39','フィーバー延長！'); reveal(); await wait(1450); }
    if(e.e==='chance'){ SE.up(); const c=cut('t06',`${e.n}連チャン！`); await wait(1300); c.remove(); if(!live()) return; await roulette('フィーバーチャンス','t06',e.n,'突入！','まだまだ',e.ok); }
    if(e.e==='cont'){ await wait(r.w?0:500); if(!live()) return; await roulette('継続チャレンジ','t08',Math.min(e.n,7),'継続！','終了',e.ok); if(!live()) return; if(e.ok){ SE.win(2); cut('t39','フィーバー継続！'); rain(30); reveal(); await wait(1450); } }
    if(e.e==='fever'){ clearMarks(); feverLook(true); reveal(); SE.boom(); SE.reach(true); flash('#ff2b8a'); shake(true); rain(40); const o=over(`<div class="bt t4 rb2">たい焼き<br>フィーバー</div><div class="am s">無料で回せて、もらえるあんこ2倍</div>`); await wait(2000); o.remove(); }
    if(e.e==='end'){ clearMarks(); feverLook(false); reveal(); SE.win(2); rain(24); const o=over(`<div class="bt t2">フィーバー終了</div><div class="am">合計 +${fmt(e.t)}</div>`); await wait(2000); o.remove(); }
    if(!live()) return;
  }
  tapSkip(false); state='idle'; reveal(); if(!M.free(G)) checkBroke();
}
const onTap=e=>{ if(!e.target.closest('.lever')&&state==='show'){ skip&&skip(); } };
const tapSkip=on=>{ removeEventListener('pointerdown',onTap); if(on) addEventListener('pointerdown',onTap); };
const clearMarks=()=>{ timers.forEach(clearTimeout); timers=[]; document.querySelectorAll('.m7ov,.m7jmb').forEach(e=>e.remove()); if(root){ q('.cab').classList.remove('hot'); q('.lever').classList.remove('down'); qa('.stop').forEach(b=>b.classList.remove('down')); } }; // まだ出ていない当たりの文字も止める（すぐ押して進めたとき、次の文字に重なるため）
const cut=(img,t)=>node('m7cut',`<img src="${IMG(img)}"><b>${t}</b>`,1450);
// 「突入！」と「まだまだ」がたい焼きの顔といっしょに入れ替わり、だんだん遅くなって止まる（無印と同じ）
async function roulette(title,icon,n,ok,ng,win){
  const tk=token, p=node('m7ask',`<div class="d"><div class="tt">${title}</div><div class="rw">${`<img src="${IMG(icon)}">`.repeat(n)}</div><img class="f" src="${IMG('t04')}"><div class="ro">${ok}</div></div>`), d=p.firstElementChild, f=p.querySelector('.f'), t=p.querySelector('.ro');
  const set=(good,img,fin)=>{ d.className='d '+(good?'ok':'ng')+(fin?' fin':''); f.src=IMG(img); t.textContent=good?ok:ng; };
  let iv=70, flip=true, sum=0; while(sum<1900){ flip=!flip; set(flip,flip?'t04':'t05'); SE.tick(); let cutOff=false; const t0=performance.now(); await wait(iv); if(tk!==token) return; if(performance.now()-t0<iv*.6) cutOff=true; sum+=iv; iv*=1.15; if(cutOff) break; }
  set(win,win?'t11':'t13',true); if(win){ SE.win(2); flash('#ffd23f'); burst(innerWidth/2,innerHeight/2,14); } else SE.lose();
  await wait(1100); p.remove();
}
// 画面の端（左右・下・上のどれか）からしょんぼりのたい焼きが顔を出す
function peek(text){ const s=['l','r','l','r','b','t'][ri(6)], e=node('m7peek '+s,`<img src="${IMG(['t05','t15','t13','t31'][ri(4)])}"><b>${text}</b>`,1850); if(s==='l'||s==='r') e.style.top=30+Math.random()*20+'%'; else e.style.left=8+Math.random()*(innerWidth-126)+'px'; }
function payTable(){ if(document.querySelector('.m7pay')) return; const row=(k,v)=>`<div class="r"><i class="${k==='J'?'j':''}">${[0,1,2].map(c=>`<img src="${IMG(M.img(c,k))}">`).join('')}</i><span>${M.NAME[k]}</span><b>${v}</b></div>`;
  const p=h(`<div class="m7pay"><div class="p"><button class="x" aria-label="とじる">${X}</button><div class="bd"><h2>配当表</h2>${[...'JGHMCKS'].map(k=>row(k,'×'+M.PAY[k])).join('')}${row('T','リプレイ')}${row('B','—')}
    <p>線は横3本とななめ2本です。グラサンはWILDで、頭・胴・しっぽとこげのほかなら、どの絵の代わりにもなります。ジャンボは横一列だけです。</p>
    <p>ジャンボかグラサンがそろうとフィーバー。3連チャンからもチャンスがあります。フィーバー中は無料で回せて、もらえるあんこは2倍。こげが3つそろうと長くなります。</p>
    <p>外れるたびに、右下のこげがたまります。5つたまると焼き上がりで、ごほうびがもらえます。BETを変えると、そのBETでためた分に切りかわります。</p>
    <p>ふつうとにっこりは、どこで止めてもそろいます。ほかの絵は、窓に見えたら押してください。</p></div></div></div>`);
  const close=()=>{ Snd.click(); p.remove(); }; p.querySelector('.x').onclick=close; p.onclick=e=>{ if(e.target===p) close(); }; document.body.appendChild(p); }
function feverLook(on){ document.body.classList.toggle('party',on); if(root) q('.cab').classList.toggle('fvr',on); BGM.set(on?'fever':'bgm'); }
function changeBet(d){ if(state!=='idle'||M.free(G)||G.a>0) return; const i=BETS.indexOf(bet)+d; if(!(BETS[i]<=Math.max(TI.S.hand,BETS[0]))) return; bet=BETS[i]; G.c=0; TI.S.last[ID]=bet; TI.save(); Snd.init(); Snd.click(); ui(); } // 小さいBETでためた連チャンを、大きいBETのフィーバーに使えないように、変えたら0から
function ui(pop){
  if(!root||!root.isConnected) return; const free=M.free(G), v=before||G;
  if(state==='idle'&&!free) while(bet>TI.S.hand&&bet>BETS[0]) bet=BETS[BETS.indexOf(bet)-1];
  const i=BETS.indexOf(bet), bs=qa('.bet button'), lock=state!=='idle'||free||G.a>0, now=state==='spin'?TI.S.pend&&!TI.S.pend.bet:free;
  q('[data-b]').textContent=now?'FREE':fmt(bet); bs[0].disabled=lock||i<=0; bs[1].disabled=lock||!(BETS[i+1]<=TI.S.hand);
  // 連チャンのランプは、当たりが決まった瞬間に点ける
  const won=result&&result.ev.find(e=>e.e==='chain'), n=state==='show'&&won?won.n:v.c, on=v.on||q('.cab').classList.contains('fvr');
  qa('.ch img').forEach((im,k)=>{ im.classList.toggle('on',on||k<n); im.classList.toggle('pop',!!pop&&k===Math.min(n,5)-1); });
  const mo=state==='spin'&&TI.S.pend&&TI.S.pend.mo; const fv=q('.fv'); fv.textContent=on?'FEVER':mo?mo.s||'':label(v); fv.classList.toggle('s',!on); koge(v); q('.hd small').style.display=on?'none':'';
  qa('.stop').forEach((b,c)=>b.classList.toggle('on',state==='spin'&&reels[c].mode==='spin'&&!!reels[c].ready));
  q('.lever').classList.toggle('off',state==='idle'&&!free&&TI.S.hand<bet);
}
const keys=e=>{ if(e.repeat||$('#ask').classList.contains('show')) return; const c={ArrowLeft:0,ArrowDown:1,ArrowRight:2}[e.key];
  if(e.key===' '){ e.preventDefault(); pull(); } else if(c!=null){ e.preventDefault(); press(c); } };
const vis=()=>BGM.vol(), relayout=()=>layout();
TI.add({id:ID,no:ID,area:'L',name:'ストップスロット',img:'t30',sec:5,kind:'skill',prices:BETS,maxPay:200*BETS[BETS.length-1],resume:true,
  free:()=>M.free(seatState()),
  mount(s){ st=s; state='idle'; timers=[]; reaching=null; before=null; result=null; G=seatState(); bet=BETS.includes(TI.S.last[ID])?TI.S.last[ID]:100;
    const p=TI.S.pend, mo=p&&p.id===ID&&!p.res&&p.mo; if(mo||M.free(G)||G.a>0) bet=mo?mo.b:G.b; gfull=false;
    render(); addEventListener('keydown',keys); addEventListener('resize',relayout); document.addEventListener('visibilitychange',vis); $('#sndBtn').addEventListener('click',vis);
    TI.creditDraw=()=>ui(); // 開店準備や銀行で手持ちが変わったとき
    later(()=>{ for(const f of 'TS') for(let c=0;c<3;c++) for(let i=0;i<M.N;i++) M.stop([null,null,null],c,i,f); },60); // 止まり方の計算を先に済ませ、最初のSTOPで引っかからないようにする
    feverLook(G.on); ui(); layout(); document.fonts&&document.fonts.ready.then(layout);
    if(mo){ state='spin'; flag=mo.f; tops=mo.t.slice(); reels.forEach((r,c)=>{ if(tops[c]==null) spinUp(r); else r.pos=tops[c]; }); ui(); run(); draw(); if(tops.filter(x=>x!=null).length===2) showReach(M.reach(tops)); }
  },
  unmount(){ clearWin(); tapSkip(false); cancelAnimationFrame(raf); raf=0; BGM.stop(); document.body.classList.remove('party'); document.querySelectorAll('.m7pay').forEach(e=>e.remove());
    removeEventListener('keydown',keys); removeEventListener('resize',relayout); document.removeEventListener('visibilitychange',vis); $('#sndBtn').removeEventListener('click',vis); root=null; },
  busy:()=>state==='spin' });
})();
