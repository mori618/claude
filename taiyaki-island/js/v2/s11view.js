/* S11 ぴたり駅長の画面（運転席から見た線路・ホームと、運転台）。canvas に1コマ描くだけで、きまりは js/logic/s11.js。
   DOM を使わないので、node の canvas でも同じ絵が描ける。
   ZM=窓の黒い線が指す所（運転席から何m先か）。止まる位置がいつも窓の中に見えるように、足元より先に置いてある */
(function(root){
const O='#2b1a10', CREAM='#fff1d2', RED='#d8392f', MARK='#c8102e', ZONE=['#e23b30','#ffd21f','#22b45c'], ZM=3, EYE=2.5;
const DG='"Dela Gothic One"';
function S11View(c,W,H,s,o){ // o={cm:[許されるずれ×3], num:[もらえるあんこ×3], img(名前)→絵, now(秒), res(結果)}
  const desk=Math.round(Math.max(98,Math.min(150,H*.29))), wx=8, wy=6, ww=W-16, wh=H-desk-wy, VX=W/2, VY=Math.round(wy+wh*.36), my=Math.round(wy+wh-Math.max(26,wh*.14)), kx=W*.8, ky=(my-VY)*ZM/EYE;
  const X=(x,z)=>VX+x*kx/z, Y=(z,h=0)=>VY+(EYE-h)*ky/z, NEAR=(EYE*ky)/(wy+wh+40-VY), z0=p=>p-s.x+ZM; // 線路の p の所は、運転席から z0(p) 先
  const poly=(p,f,st,w=2.5)=>{ c.beginPath(); p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])); c.closePath(); if(f){ c.fillStyle=f; c.fill(); } if(st){ c.strokeStyle=st; c.lineWidth=w; c.stroke(); } };
  const rr=(x,y,w,h,r,f,st,lw=3)=>{ c.beginPath(); c.roundRect(x,y,w,h,r); if(f){ c.fillStyle=f; c.fill(); } if(st){ c.strokeStyle=st; c.lineWidth=lw; c.stroke(); } };
  const flat=(x0,x1,za,zb,h,f,st,w)=>{ za=Math.max(za,NEAR); if(zb<=za) return; poly([[X(x0,za),Y(za,h)],[X(x1,za),Y(za,h)],[X(x1,zb),Y(zb,h)],[X(x0,zb),Y(zb,h)]],f,st,w); };
  const side=(x,za,zb,h0,h1,f,st,w)=>{ za=Math.max(za,NEAR); if(zb<=za) return; poly([[X(x,za),Y(za,h0)],[X(x,zb),Y(zb,h0)],[X(x,zb),Y(zb,h1)],[X(x,za),Y(za,h1)]],f,st,w); };
  const text=(t,x,y,z,f,al='center',st,lw=4)=>{ c.font=`${z}px ${DG}`; c.textAlign=al; c.textBaseline='middle'; if(st){ c.strokeStyle=st; c.lineWidth=lw; c.strokeText(t,x,y); } c.fillStyle=f; c.fillText(t,x,y); };
  c.lineJoin='round'; c.lineCap='round';
  c.fillStyle='#3b4657'; c.fillRect(0,0,W,H);
  /* 窓の外 */
  c.save(); c.beginPath(); c.roundRect(wx,wy,ww,wh,12); c.clip();
  let g=c.createLinearGradient(0,wy,0,VY); g.addColorStop(0,'#7cc8ec'); g.addColorStop(1,'#d9f1f7'); c.fillStyle=g; c.fillRect(0,0,W,VY+2);
  c.fillStyle='#8cc56b'; c.beginPath(); c.moveTo(0,VY+2); const hh=wh*.11; for(const [a,b,k] of [[0,.4,.9],[.38,.82,1.1],[.78,1.15,.75]]){ c.lineTo(a*W,VY+2-hh*.15); c.quadraticCurveTo((a+b)/2*W,VY-hh*2*k,b*W,VY+2-hh*.15); } c.lineTo(W,VY+2); c.fill();
  c.fillStyle='#7fb35f'; c.fillRect(0,VY,W,H);
  // 畑のしま。流れて速さが見える
  c.fillStyle='#77aa58'; for(let p=Math.floor((s.x)/8)*8,i=0;i<16;i++,p+=8){ const a=Math.max(NEAR,z0(p)), b=z0(p+4); if(b>a) c.fillRect(0,Y(b),W,Y(a)-Y(b)); }
  flat(-1.75,1.75,NEAR,400,0,'#b9a68a');
  for(let k=Math.floor((s.x-s.at)/.75)-4,i=0;i<72;i++,k++){ const a=z0(s.at+k*.75-.13); if(k&&a+.26>NEAR) flat(-1.15,1.15,a,a+.26,0,'#7a5232'); }
  // 停止位置の帯。まん中から緑・黄・赤で、色の境目は許されるずれ（o.cm）と同じ。遠くて細すぎるときだけ、見分けられる太さに太らせる
  const zc=z0(s.at), yc=zc>NEAR*.6?Y(zc):1e4, zMin=[4.2,2.6,1.1], zEdge=o.cm.map((v,i)=>{ const f=zc-v/100, b=zc+v/100; return b<=NEAR?null:[f<=NEAR?Y(NEAR):Math.max(Y(f),yc+zMin[i]),Math.max(VY+.6,Math.min(Y(b),yc-zMin[i]))]; });
  const yx=(x,y)=>VX+x*kx*(y-VY)/(EYE*ky), zoned=zEdge[0]&&zEdge[0][0]>=my&&zEdge[0][1]<=my, BW=1.35;
  if(zEdge[0]) { zEdge.forEach((e,i)=>{ if(e) poly([[yx(-BW,e[0]),e[0]],[yx(BW,e[0]),e[0]],[yx(BW,e[1]),e[1]],[yx(-BW,e[1]),e[1]]],ZONE[i]); });
    const e=zEdge[0]; if(e[0]-e[1]>9) poly([[yx(-BW,e[0]),e[0]],[yx(BW,e[0]),e[0]],[yx(BW,e[1]),e[1]],[yx(-BW,e[1]),e[1]]],null,O,Math.min(2,(e[0]-e[1]-9)*.3)); }
  const rail=(a,b,h)=>{ for(const x of [-.72,.72]) flat(x-.055,x+.055,a,b,h,'#5c5f6e'); }; rail(NEAR,400,0);
  /* ホーム */
  const P0=s.at-S11View.FRONT, P1=s.end, a=z0(P0), b=z0(P1), PX=-1.85;
  if(b>NEAR){ const lw=Math.max(1,Math.min(3,30/Math.max(a,NEAR)));
    side(PX,a,b,0,1,'#c9b48d',O,lw); flat(-7.5,PX,a,b,1,'#e9dcc3',O,lw); flat(PX-.55,PX-.28,a,b,1,'#ffd23f');
    if(a>NEAR) poly([[X(-7.5,a),Y(a,0)],[X(PX,a),Y(a,0)],[X(PX,a),Y(a,1)],[X(-7.5,a),Y(a,1)]],'#a8926a',O,lw); }
  /* 遠いものから順に立てる */
  const things=[], add=(p,f,near=.6)=>{ const z=z0(p); if(z>NEAR*near&&z<130) things.push([z,f]); };
  for(let k=Math.floor(s.x/13),i=0;i<9;i++,k++) add(k*13+9,z=>{ if(z>48) return; const x=X(3.3,z), t=Y(z,6.2), w=Math.max(1.5,26/z); c.strokeStyle='#5f6773'; c.lineWidth=w; c.beginPath(); c.moveTo(x,Y(z)); c.lineTo(x,t); c.moveTo(x,t+4*w/3); c.lineTo(X(-.2,z),t+4*w/3); c.stroke(); });
  for(let k=Math.floor(s.x/7),i=0;i<13;i++,k++){ const r=((k*7919)%97+97)%97/97, p=k*7+2, L=k%2===0&&(p<P0-3||p>P1+3), x=L?-(4.6+r*3):5.4+r*4.5; if(k%2===0&&!L) continue;
    add(p,z=>{ const u=kx/z*(.9+r*.35), cx=X(x,z), y=Y(z); c.fillStyle='#6b4a35'; c.fillRect(cx-u*.1,y-u*.8,u*.2,u*.8); c.beginPath(); c.arc(cx,y-u*1.35,u*.78,0,7); c.fillStyle='#5a9a48'; c.fill(); c.strokeStyle=O; c.lineWidth=Math.max(1,Math.min(3,22/z)); c.stroke(); }); }
  // 屋根と柱（ホームの奥側に寄せて、客と枠を隠さない）
  const R0=P0+3, R1=P1-2, roof=()=>{ const ra=z0(R0), rb=z0(R1); if(rb<NEAR*1.5||X(-3,rb)<wx+4) return; const za=Math.max(ra,NEAR*1.5), lw=Math.max(1,Math.min(3,30/za)); poly([[X(-8.5,za),Y(za,4.3)],[X(-3,za),Y(za,4.3)],[X(-3,rb),Y(rb,4.3)],[X(-8.5,rb),Y(rb,4.3)]],'#5b3a22',O,lw); poly([[X(-3,za),Y(za,4.3)],[X(-3,rb),Y(rb,4.3)],[X(-3,rb),Y(rb,4.85)],[X(-3,za),Y(za,4.85)]],RED,O,lw); };
  things.push([Math.max(z0(R1)+.01,NEAR),roof]);
  for(let p=R0+2;p<R1;p+=6.5) add(p,z=>{ const x=X(-4.6,z); c.strokeStyle='#5b3a22'; c.lineWidth=Math.max(1.5,52/z); c.beginPath(); c.moveTo(x,Y(z,1)); c.lineTo(x,Y(z,4.3)); c.stroke(); },1.4);
  // ホームで待っているたい焼き。止まれたら喜ぶ
  const FACE=[['t29','t29',-13],['t07','t08',-4.5],['t00','t04',4.6]], r=o.res;
  FACE.forEach((f,i)=>add(s.at+f[2],z=>{ const ok=r&&r.k>=0, sad=r&&!r.past&&r.k<0, im=o.img(sad?'t05':f[ok?1:0]); if(!im) return; const w=1.75*kx/z, h=w*im.height/im.width, up=ok?Math.abs(Math.sin(o.now*7+i))*h*.3:0, x=X(-3,z)-w/2, y=Y(z,1)-h*.93-up;
    c.save(); c.translate(x+w,y); c.scale(-1,1); c.drawImage(im,0,0,w,h); c.restore(); },1.2));
  // 停止位置の標識。線路のわきに立つ
  add(s.at,z=>{ const q=Math.max(13,Math.min(25,.25*kx/z)), x=X(1.45,z), y=Math.min(Y(z,2),Y(z)-q*1.25); c.strokeStyle=O; c.lineWidth=Math.max(1.5,Math.min(6,30/z)); c.beginPath(); c.moveTo(x,Y(z)); c.lineTo(x,y); c.stroke();
    poly([[x,y-q*1.15],[x+q*1.15,y],[x,y+q*1.15],[x-q*1.15,y]],'#ffd23f',O,Math.max(1.5,Math.min(3.5,q*.12))); c.font=`900 ${q*1.12}px "M PLUS Rounded 1c"`; c.textAlign='center'; c.textBaseline='middle'; c.fillStyle=O; c.fillText('停',x,y+q*.04); },.9);
  things.sort((p,q)=>q[0]-p[0]).forEach(t=>t[1](t[0]));
  // 窓の黒い線。緑がここに来た所で止める。帯の上では細くして、色を隠さない
  const bx=X(1.45,ZM)-VX, bi=yx(BW,my)-VX, INK='#101418', ln=(a,b,w,f)=>{ c.strokeStyle=f; c.lineWidth=w; c.beginPath(); c.moveTo(VX+a,my); c.lineTo(VX+b,my); c.stroke(); };
  if(zoned){ c.lineCap='butt'; ln(-bi,bi,1.8,INK); for(const k of [-1,1]) ln(k*bi,k*bx,4,INK); c.lineCap='round'; } else { ln(-bx,bx,5,'#fff'); ln(-bx,bx,2.6,INK); }
  for(const k of [-1,1]) poly([[VX+k*bx,my],[VX+k*(bx+19),my-12],[VX+k*(bx+19),my+12]],INK,'#fff',2);
  c.restore(); c.beginPath(); c.roundRect(wx,wy,ww,wh,12); c.strokeStyle=O; c.lineWidth=4; c.stroke();
  /* 運転台 */
  const dy=wy+wh+8; c.beginPath(); c.moveTo(-4,dy+7); c.quadraticCurveTo(W/2,dy-7,W+4,dy+7); c.lineTo(W+4,H+6); c.lineTo(-4,H+6); c.closePath(); c.fillStyle='#4c586b'; c.fill(); c.strokeStyle=O; c.lineWidth=3.5; c.stroke();
  const dh=H-dy, R=Math.min(50,dh*.43), cx=16+R, cy=dy+dh*.53; c.beginPath(); c.arc(cx,cy,R,0,7); c.fillStyle='#fff8ea'; c.fill(); c.lineWidth=3.5; c.stroke();
  const an=k=>(150+k*240)*Math.PI/180; for(let i=0;i<=8;i++){ const t=an(i/8); c.lineWidth=2; c.beginPath(); c.moveTo(cx+Math.cos(t)*(R-5),cy+Math.sin(t)*(R-5)); c.lineTo(cx+Math.cos(t)*(R-11),cy+Math.sin(t)*(R-11)); c.stroke(); }
  const km=s.v*3.6, t=an(Math.min(1,km/80)); c.strokeStyle=MARK; c.lineWidth=4.5; c.beginPath(); c.moveTo(cx,cy); c.lineTo(cx+Math.cos(t)*(R-13),cy+Math.sin(t)*(R-13)); c.stroke(); c.beginPath(); c.arc(cx,cy,5,0,7); c.fillStyle=O; c.fill(); text(Math.round(km),cx,cy+R*.62,R*.32,O);
  // 停止位置までの帯
  // 色の帯は見やすいように実際より長く描き、印の位置も同じだけ引きのばす（印の下の色と、線路の帯の色はいつも同じ）
  const L=cx+R+22, RR=W-20, wL=RR-L, ly=dy+dh*.44, mid=L+wL*.76, px3=o.cm.map(v=>Math.max(2,v*wL*.0015+1)), hw=[Math.max(px3[0],px3[1]+3.5),Math.max(px3[1],px3[2]+2.5),px3[2]];
  const A=[[0,L],...o.cm.map((v,i)=>[s.at-v/100,mid-hw[i]]),...o.cm.map((v,i)=>[s.at+v/100,mid+hw[i]]).reverse(),[s.end,RR]], at=p=>{ for(let i=1;i<A.length;i++) if(p<=A[i][0]) return A[i-1][1]+(A[i][1]-A[i-1][1])*(p-A[i-1][0])/(A[i][0]-A[i-1][0]); return RR; };
  rr(L-4,ly-5,wL+8,10,5,'#262e3b'); rr(at(P0),ly-5,RR+4-at(P0),10,5,'#e9dcc3');
  hw.forEach((w,i)=>{ c.fillStyle=ZONE[i]; c.fillRect(mid-w,ly-9,w*2,18); }); c.strokeStyle=O; c.lineWidth=1.5; c.strokeRect(mid-hw[0],ly-9,hw[0]*2,18);
  const im=o.img('t03'), px=at(s.x); poly([[px-6,ly-17],[px+6,ly-17],[px,ly-9]],'#101418','#fff',1.5); if(im){ const w=Math.min(44,dh*.32), h=w*im.height/im.width; c.save(); c.translate(px+w/2,ly-17-h*.92); c.scale(-1,1); c.drawImage(im,0,0,w,h); c.restore(); }
  // ずれの小ささと、もらえるあんこ。入れたあんこで変わるのは cm だけ
  const ty=dy+dh*.6, th=Math.min(48,dh*.35), g3=6, tw=(wL+8-g3*2)/3;
  o.num.forEach((n,i)=>{ const x=L-4+i*(tw+g3), on=r&&r.k===i, ink=i===1?O:'#fff'; c.save(); if(r&&!on) c.globalAlpha=.35; rr(x,ty,tw,th,8,ZONE[i],on?'#fff':null,3); text(n,x+tw/2,ty+th*.34,Math.min(18,th*.46),ink);
    const lb=o.cm[i]+'cmまで', f=z=>c.font=`800 ${z}px "M PLUS Rounded 1c"`, z=Math.min(13,Math.max(10.5,th*.33)); f(z); const lw=c.measureText(lb).width; if(lw>tw-8) f(z*(tw-8)/lw); c.fillText(lb,x+tw/2,ty+th*.76); c.restore(); });
}
S11View.ZM=ZM; S11View.FRONT=22; // ホームの入口から停止位置まで（js/logic/s11.js の FRONT と同じ）
if(typeof module!=='undefined') module.exports=S11View; else root.S11View=S11View;
})(this);
