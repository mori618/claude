/* 店内に置く台の形。2026-12-29 森さん「全部の台同じ形？ ミニゲームはミニゲーム スロットはスロット カジノはそれぞれあった形に」
   台ごとに、その遊びの実物に合う形を組む。実物の写真で見た形:
   スロット=3本の回転ドラムの窓と、手前に出たボタン台 / じゃんけん機=白い台座に赤い箱、頭に丸い表示 / 金魚すくい機=水の上に斜めの透明カバー
   メダル落とし=丸い前面と斜めのガラス窓 / ブラックジャック卓=客側が丸い半円 / ポーカー卓=楕円でふちがクッション / ルーレット卓=長い机の端に円盤
   maker は形をためて、色・黒いふち・絵・影・ガラスの5つにまとめる道具。SHAPE[id](k,u) は台のまん中の床を原点、手前を +z として形を足す。 */
window.FloorParts=(function(){
const INK=0x24140f, PI=Math.PI;
function maker(T){
  const solid={p:[],n:[],c:[]}, ink={p:[]}, tex={p:[],uv:[]}, shade={p:[],uv:[]}, glass={p:[]}, glow={p:[],n:[],c:[]}, pool={p:[],uv:[],c:[]}, col=new T.Color(); let mat=null, out=solid; const v=new T.Vector3();
  const mv=a=>{ if(!mat) return a; v.set(a[0],a[1],a[2]).applyMatrix4(mat); return [v.x,v.y,v.z]; };
  // 位置と向きをずらして、f の中の形を足す
  function at(x,y,z,r,f){ const old=mat, m=new T.Matrix4().makeRotationFromEuler(new T.Euler(r?.x||0,r?.y||0,r?.z||0)); m.setPosition(x,y,z); mat=old?old.clone().multiply(m):m; f(); mat=old; }
  const crs=(a,b,e)=>{ const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=e[0]-a[0],vy=e[1]-a[1],vz=e[2]-a[2]; const n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx], l=Math.hypot(...n)||1; return n.map(q=>q/l); };
  function tri(a,b,e,c){ col.setHex(c); a=mv(a); b=mv(b); e=mv(e); const n=crs(a,b,e); for(const q of [a,b,e]){ out.p.push(...q); out.n.push(...n); out.c.push(col.r,col.g,col.b); } }
  // 光って見える物（影も黒いふちも付けない）
  function neon(f){ out=glow; f(); out=solid; }
  // 床に落ちる明かり
  function light(w,d,c,x,z){ col.setHex(c); const a=[[-1,1],[1,1],[1,-1],[-1,-1]]; for(const i of [0,1,2,0,2,3]){ const q=mv([x+a[i][0]*w/2,.02,z+a[i][1]*d/2]); pool.p.push(...q); pool.uv.push((a[i][0]+1)/2,(a[i][1]+1)/2); pool.c.push(col.r,col.g,col.b); } }
  const quad=(a,b,e,d,c)=>{ tri(a,b,e,c); tri(a,e,d,c); };
  const inkT=(a,b,e)=>{ ink.p.push(...mv(a),...mv(e),...mv(b)); }; // 裏返しにして、ふちだけ見せる
  // 角を落とした箱。x,y,z はまん中
  function box(w,h,d,color,x,y,z,o={}){ const c=Math.min(o.c??.05,w/2.2,h/2.2,d/2.2), H=[w/2,h/2,d/2], S=[-1,1], pos=[x,y,z];
    const t3=(a,b,e)=>{ const m=[0,1,2].map(i=>a[i]+b[i]+e[i]), n=crs(a,b,e); if(n[0]*m[0]+n[1]*m[1]+n[2]*m[2]<0) [b,e]=[e,b]; const s=q=>q.map((r,i)=>r+pos[i]); tri(s(a),s(b),s(e),color); };
    const V=(ax,s)=>[0,1,2].map(i=>s[i]*(H[i]-(i===ax?0:c)));
    for(let ax=0;ax<3;ax++){ const b=(ax+1)%3,e=(ax+2)%3; for(const s of S){ const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{ const g=[0,0,0]; g[ax]=s; g[b]=i; g[e]=j; return V(ax,g); }); t3(q[0],q[1],q[2]); t3(q[0],q[2],q[3]); }
      if(o.flat) continue; for(const i of S) for(const j of S){ const g=k=>{ const r=[0,0,0]; r[ax]=k; r[b]=i; r[e]=j; return r; }; const A=V(b,g(-1)),B=V(b,g(1)),C=V(e,g(1)),D=V(e,g(-1)); t3(A,B,C); t3(A,C,D); } }
    if(!o.flat) for(const i of S) for(const j of S) for(const k of S) t3(V(0,[i,j,k]),V(1,[i,j,k]),V(2,[i,j,k]));
    if(o.ink!==0){ const t=o.ink??.03, a=H.map(q=>q+t), P=[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]], q=[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]].map(s=>[x+s[0]*a[0],y+s[1]*a[1],z+s[2]*a[2]]); for(const f of P){ inkT(q[f[0]],q[f[1]],q[f[2]]); inkT(q[f[0]],q[f[2]],q[f[3]]); } } }
  // 回した形（筒・玉・鉢）。p は [半径,高さ] を下から並べる。ax:'z' で手前向き、'x' で横向き
  function lathe(p,color,x,y,z,o={}){ const n=o.seg||16, A=i=>i/n*PI*2+(o.rot||0), m=(r,h,i)=>{ const c=Math.cos(A(i))*r*(o.sx||1), s=Math.sin(A(i))*r*(o.sz||1); return o.ax==='z'?[x+c,y-s,z+h]:o.ax==='x'?[x+h,y+c,z-s]:[x+c,y+h,z+s]; };
    const run=(q,f)=>{ for(let j=0;j<q.length-1;j++) for(let i=0;i<n;i++){ const [r0,h0]=q[j],[r1,h1]=q[j+1]; const a=m(r0,h0,i),b=m(r0,h0,i+1),e=m(r1,h1,i+1),d=m(r1,h1,i); if(r0>1e-6) f(a,e,b,j); if(r1>1e-6) f(a,d,e,j); } };
    run(p,(a,b,e,j)=>tri(a,b,e,Array.isArray(color)?color[j]:color));
    if(o.ink!==0){ const t=o.ink??.025, h=p.map(q=>q[1]), lo=Math.min(...h), hi=Math.max(...h), md=(lo+hi)/2; run(p.map(([r,q])=>[r>1e-6?r+t:0,q+(q<=md?-t:t)]),(a,b,e)=>inkT(a,b,e)); } }
  const cyl=(rt,rb,h,color,x,y,z,o)=>lathe([[0,-h/2],[rb,-h/2],[rt,h/2],[0,h/2]],color,x,y,z,o);
  const ball=(r,color,x,y,z,o={})=>{ const n=o.rows||6; lathe(Array.from({length:n+1},(_,i)=>{ const a=-PI/2+PI*i/n; return [i%n?Math.cos(a)*r:0,Math.sin(a)*r*(o.sy||1)]; }),color,x,y,z,{seg:12,...o}); };
  // 板を切り抜いた形。pts は外まわり（凸）。ふだんは上から見た形を高さ h に、ax:'z' は正面から見た形を奥行 h に
  function prism(pts,h,color,x,y,z,o={}){ let a=0; pts.forEach((p,i)=>{ const q=pts[(i+1)%pts.length]; a+=p[0]*q[1]-q[0]*p[1]; }); if(a<0) pts=[...pts].reverse(); const Z=o.ax==='z', m=(p,t)=>Z?[x+p[0],y+p[1],z+t]:[x+p[0],y+t,z-p[1]]; const side=o.side??color;
    const go=(P,h0,h1,f)=>{ for(let i=0;i<P.length;i++){ const p=P[i], q=P[(i+1)%P.length]; f(m(p,h0),m(q,h0),m(q,h1),0); f(m(p,h0),m(q,h1),m(p,h1),0); } for(let i=1;i<P.length-1;i++){ f(m(P[0],h1),m(P[i],h1),m(P[i+1],h1),1); f(m(P[0],h0),m(P[i+1],h0),m(P[i],h0),1); } };
    go(pts,-h/2,h/2,(a,b,e,top)=>tri(a,b,e,top?color:side));
    if(o.ink!==0){ const t=o.ink??.03, N=pts.length, out=pts.map((p,i)=>{ const a=pts[(i+N-1)%N], b=pts[(i+1)%N], n=(q,r)=>{ const dx=r[0]-q[0],dy=r[1]-q[1],l=Math.hypot(dx,dy)||1; return [dy/l,-dx/l]; }, n1=n(a,p), n2=n(p,b); const mx=n1[0]+n2[0], my=n1[1]+n2[1], k=2/Math.max(.5,mx*mx+my*my); return [p[0]+mx*k*t,p[1]+my*k*t]; }); go(out,-h/2-t,h/2+t,(a,b,e)=>inkT(a,b,e)); } }
  // 絵。uv は [u0,v0,u1,v1]
  function face(a,b,e,d,uv){ const q=[a,b,e,d].map(mv), t=[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]]; for(const i of [0,1,2,0,2,3]){ tex.p.push(...q[i]); tex.uv.push(...t[i]); } }
  function pic(w,h,uv,x,y,z,r){ const f=()=>face([-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0],uv); at(x,y,z,{x:r===true?-PI/2:r||0},f); }
  function disc(r,uv,x,y,z,o={}){ const n=o.seg||24, cu=(uv[0]+uv[2])/2, cv=(uv[1]+uv[3])/2, ru=(uv[2]-uv[0])/2, rv=(uv[3]-uv[1])/2, P=i=>{ const a=i/n*PI*2; return [Math.cos(a),Math.sin(a)]; }; at(x,y,z,{x:o.up?-PI/2:0},()=>{ for(let i=0;i<n;i++){ const p=P(i), q=P(i+1); tex.p.push(...mv([0,0,0]),...mv([p[0]*r,p[1]*r,0]),...mv([q[0]*r,q[1]*r,0])); tex.uv.push(cu,cv,cu+p[0]*ru,cv+p[1]*rv,cu+q[0]*ru,cv+q[1]*rv); } }); }
  // 手前にふくらんだ絵（スロットのドラム）
  function drum(w,h,bulge,uv,x,y,z){ const n=6; for(let i=0;i<n;i++){ const g=k=>{ const a=(k/n-.5)*2; return [a*h/2,bulge*Math.sqrt(1-a*a*.92)]; }, [y0,z0]=g(i),[y1,z1]=g(i+1), v0=uv[1]+(uv[3]-uv[1])*i/n, v1=uv[1]+(uv[3]-uv[1])*(i+1)/n; face([x-w/2,y+y0,z+z0],[x+w/2,y+y0,z+z0],[x+w/2,y+y1,z+z1],[x-w/2,y+y1,z+z1],[uv[0],v0,uv[2],v1]); } }
  const pane=(a,b,e,d)=>{ for(const q of [a,b,e,a,e,d]) glass.p.push(...mv(q)); };
  function shadow(w,d,x,z){ const a=[[-1,1],[1,1],[1,-1],[-1,-1]]; for(const i of [0,1,2,0,2,3]){ shade.p.push(...mv([x+a[i][0]*w/2,.02,z+a[i][1]*d/2])); shade.uv.push((a[i][0]+1)/2,(a[i][1]+1)/2); } }
  const geo=o=>{ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(o.p,3)); if(o.n) g.setAttribute('normal',new T.Float32BufferAttribute(o.n,3)); if(o.c) g.setAttribute('color',new T.Float32BufferAttribute(o.c,3)); if(o.uv) g.setAttribute('uv',new T.Float32BufferAttribute(o.uv,2)); return g; };
  return {neon,light,glow:()=>geo(glow),pool:()=>geo(pool),at,tri,quad,box,lathe,cyl,ball,prism,face,pic,disc,drum,pane,shadow,solid:()=>geo(solid),ink:()=>geo(ink),tex:()=>geo(tex),shade:()=>geo(shade),glass:()=>geo(glass)};
}

/* ===== 絵の置き場（2048×2048）。画面の絵の右と下に、部品の絵を描き足す ===== */
const FISH=['t00','t03','t08','t30','t29','t36','t37','t23','t07','t28','t02'];
const HANDS=['グー','チョキ','パー'];
async function paint(x,uv,at,img,IMG){
  const cell=(i)=>[1536+(i%4)*128,(i>>2)*128], im={}; for(const k of FISH) im[k]=await img(IMG(k));
  const put=(g,k,X,Y,w,h)=>{ const a=im[k], s=Math.min(w/a.width,h/a.height); g.drawImage(a,X+(w-a.width*s)/2,Y+(h-a.height*s)/2,a.width*s,a.height*s); };
  FISH.forEach((k,i)=>{ const [X,Y]=cell(i); put(x,k,X+3,Y+3,122,122); at['f'+k]=uv(X,Y,128,128); });
  const rr=(X,Y,w,h,r)=>{ x.beginPath(); x.roundRect(X,Y,w,h,r); };
  // 札：表（たい焼きの数）と裏
  [3,1,2,5].forEach((n,i)=>{ const [X,Y]=cell(12+i); x.fillStyle='#24140f'; rr(X+20,Y+2,88,124,12); x.fill(); x.fillStyle='#fff8e6'; rr(X+25,Y+7,78,114,8); x.fill(); const pos={1:[[64,64]],2:[[64,38],[64,90]],3:[[64,30],[64,64],[64,98]],5:[[45,32],[83,32],[64,64],[45,96],[83,96]]}[n], s={1:68,2:50,3:36,5:34}[n]; pos.forEach(p=>put(x,'t00',X+p[0]-s/2,Y+p[1]-s/2,s,s)); at['card'+n]=uv(X+18,Y,92,128); });
  { const [X,Y]=cell(16); x.fillStyle='#24140f'; rr(X+20,Y+2,88,124,12); x.fill(); x.fillStyle='#fff8e6'; rr(X+25,Y+7,78,114,8); x.fill(); x.fillStyle='#c4243a'; rr(X+31,Y+13,66,102,5); x.fill(); x.strokeStyle='#ffd98a'; x.lineWidth=3; for(let i=0;i<4;i++) for(let j=0;j<6;j++){ x.beginPath(); x.arc(X+41+i*16,Y+24+j*16,5,0,7); x.stroke(); } at.back=uv(X+18,Y,92,128); }
  // さいころの目
  { const [X,Y]=cell(17); x.fillStyle='#fffaf0'; x.fillRect(X,Y,128,128); x.fillStyle='#d42a3c'; x.beginPath(); x.arc(X+64,Y+64,24,0,7); x.fill(); at.die1=uv(X+1,Y+1,126,126); }
  { const [X,Y]=cell(18); x.fillStyle='#fffaf0'; x.fillRect(X,Y,128,128); x.fillStyle='#24140f'; for(const [a,b] of [[34,34],[94,34],[64,64],[34,94],[94,94]]){ x.beginPath(); x.arc(X+a,Y+b,13,0,7); x.fill(); } at.die5=uv(X+1,Y+1,126,126); }
  // 時計
  { const [X,Y]=cell(19); x.fillStyle='#fff6e2'; x.beginPath(); x.arc(X+64,Y+64,63,0,7); x.fill(); x.strokeStyle='#24140f'; x.lineWidth=7; x.beginPath(); x.arc(X+64,Y+64,58,0,7); x.stroke(); x.lineCap='round'; for(let i=0;i<12;i++){ const a=i*PI/6; x.beginPath(); x.moveTo(X+64+Math.sin(a)*44,Y+64-Math.cos(a)*44); x.lineTo(X+64+Math.sin(a)*49,Y+64-Math.cos(a)*49); x.stroke(); } x.lineWidth=9; x.beginPath(); x.moveTo(X+44,Y+44); x.lineTo(X+64,Y+64); x.lineTo(X+64,Y+28); x.stroke(); at.clock=uv(X,Y,128,128); }
  // じゃんけんの手（台の画面と同じ絵）
  await Promise.all((window.HAND_SVG||[]).map(async(s,i)=>{ const [X,Y]=cell(20+i); const svg=s.includes('xmlns')?s:s.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"'); x.fillStyle='#fff6e2'; x.fillRect(X,Y,128,128); try{ const a=await img('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg','<svg width="128" height="128"'))); x.drawImage(a,X+10,Y+10,108,108); }catch(e){} at['hand'+i]=uv(X+1,Y+1,126,126); }));
  { const [X,Y]=cell(23); for(let i=0;i<8;i++) for(let j=0;j<8;j++){ x.fillStyle=(i+j)%2?'#24140f':'#fff'; x.fillRect(X+i*16,Y+j*16,16,16); } at.check=uv(X+1,Y+1,126,126); }
  // ルーレットの円盤
  { const X=1536, Y=1700, c=128, N=37; x.save(); x.translate(X+c,Y+c); x.fillStyle='#7a3d18'; x.beginPath(); x.arc(0,0,127,0,7); x.fill(); for(let i=0;i<N;i++){ x.fillStyle=i===0?'#1f9a58':i%2?'#c4243a':'#24140f'; x.beginPath(); x.moveTo(0,0); x.arc(0,0,112,(i-.5)/N*PI*2,(i+.5)/N*PI*2); x.fill(); } x.strokeStyle='#ffd98a'; x.lineWidth=4; for(const r of [112,82]){ x.beginPath(); x.arc(0,0,r,0,7); x.stroke(); } x.fillStyle='#a85a24'; x.beginPath(); x.arc(0,0,80,0,7); x.fill(); x.strokeStyle='#7a3d18'; x.lineWidth=6; for(let i=0;i<8;i++){ x.beginPath(); x.moveTo(0,0); x.lineTo(Math.cos(i*PI/4)*78,Math.sin(i*PI/4)*78); x.stroke(); } x.fillStyle='#ffd98a'; x.beginPath(); x.arc(0,0,20,0,7); x.fill(); x.restore(); at.wheel=uv(X,Y,256,256); }
  // 無印と2のリール（ほかの4台は画面の絵から取る）
  [['L01','#fff1d2',['t00','t30','t08','t37','t00','t29','t36','t08','t00']],['L02','#e9f6d8',['t08','t00','t29','t30','t36','t00','t37','t00','t08']]].forEach(([k,bg,s],m)=>{ for(let c=0;c<3;c++){ const X=920+(m*3+c)*100, Y=1700; x.fillStyle=bg; x.fillRect(X,Y,96,288); for(let i=0;i<3;i++) put(x,s[c*3+i],X+6,Y+i*96+6,84,84); at[k+c]=uv(X+1,Y+1,94,286); } });
  // ランの画面
  { const X=1796, Y=1700; const g=x.createLinearGradient(0,Y,0,Y+150); g.addColorStop(0,'#5aa8e0'); g.addColorStop(1,'#cfeaf7'); x.fillStyle=g; x.fillRect(X,Y,240,300); x.fillStyle='#d9b27a'; x.beginPath(); x.moveTo(X+100,Y+130); x.lineTo(X+140,Y+130); x.lineTo(X+232,Y+300); x.lineTo(X+8,Y+300); x.fill(); x.strokeStyle='#fff'; x.lineWidth=5; for(const d of [-1,1]){ x.beginPath(); x.moveTo(X+120+d*7,Y+130); x.lineTo(X+120+d*38,Y+300); x.stroke(); } put(x,'t37',X+58,Y+150,124,124); at.run=uv(X+1,Y+1,238,298); }
}

/* ===== 台ごとの大きさ（幅・奥行・高さ）は js/logic/floor.js の SIZE ===== */
const cut=(u,a,b,c,d)=>[u[0]+(u[2]-u[0])*a,u[3]-(u[3]-u[1])*d,u[0]+(u[2]-u[0])*c,u[3]-(u[3]-u[1])*b]; // 左上から測った割合で切り出す
const WOOD=0x8a4a22, DWOOD=0x5a3018, FELT=0x1c8a56, GOLD=0xffd98a, CHROME=0xd5dae0, CREAM=0xfff1d2, RED=0xd42a3c;
const oval=(w,d,n=28,p=2)=>Array.from({length:n},(_,i)=>{ const a=i/n*PI*2, c=Math.cos(a), s=Math.sin(a), e=2/p; return [Math.sign(c)*Math.abs(c)**e*w/2,Math.sign(s)*Math.abs(s)**e*d/2]; });
const half=(w,d,n=18)=>[[-w/2,d/2],[w/2,d/2],...Array.from({length:n+1},(_,i)=>{ const a=i/n*PI; return [Math.cos(a)*w/2,d/2-d*.28-Math.sin(a)*d*.72]; })]; // 奥がまっすぐ、手前が丸い
const rr=(w,h,r,n=4)=>{ const o=[]; for(const [sx,sy,a0] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]]) for(let i=0;i<=n;i++){ const a=(a0+i/n)*PI/2; o.push([sx*(w/2-r)+Math.cos(a)*r,sy*(h/2-r)+Math.sin(a)*r]); } return o; };
const arch=(w,h,r,n=12)=>[[-w/2,0],[w/2,0],[w/2,h-r],...Array.from({length:n-1},(_,i)=>{ const a=(i+1)/n*PI; return [Math.cos(a)*w/2,h-r+Math.sin(a)*r]; }),[-w/2,h-r]];
const sc=(p,k,q=k)=>p.map(a=>[a[0]*k,a[1]*q]);

function kit(k,at){
  const K=Object.assign({},k), n=id=>at['n'+id];
  K.name=(id,w,x,y,z,r)=>K.pic(w,w*66/336*.94,n(id),x,y,z,r);
  K.fish=(f,s,x,y,z,r=0)=>K.pic(s,s,at['f'+f],x,y,z,r);
  // 台の奥に立つ小さな名札
  K.plate=(id,w,y,z,c)=>{ const h=w*.2+.07; for(const s of [-1,1]) K.box(.05,y-.8,.05,0x9a7038,s*w*.36,.8+(y-.8)/2,z,{ink:.015,flat:1}); K.box(w+.08,h,.08,c,0,y,z,{c:.03}); K.name(id,w,0,y,z+.045); };
  // 布をはったテーブル。形・ふち・足
  K.table=(pts,o)=>{ K.prism(sc(pts,.62,.6),.66,o.leg||DWOOD,0,.35,0); K.prism(pts,.17,o.rim||WOOD,0,.8,0,{ink:.035}); K.prism(sc(pts,o.in||.86,o.in2||o.in||.8),.05,o.felt||FELT,0,.88,0,{ink:.012}); };
  K.chips=(x,z,c,n,y=.905)=>{ for(let i=0;i<n;i++) K.cyl(.075,.075,.04,i%2?CREAM:c,x,y+.02+i*.042,z,{seg:10,ink:i===0||i===n-1?.012:0}); };
  K.lay=(t,w,x,z,ry=0,y=.912)=>K.at(x,y,z,{y:ry},()=>K.pic(w,w*1.39,at[t],0,0,0,true));
  return K;
}
/* スロット：回転ドラム3本の窓、手前のボタン台、右のレバー、受け皿 */
function slot(color,deck,rail,reels){ return (k,u,at)=>{
  k.box(1.25,.78,.72,color,0,.39,-.04); k.prism(rr(.86,.2,.08),.2,CHROME,0,.2,.36,{ax:'z',ink:.02}); k.prism(rr(.7,.1,.05),.06,INK,0,.22,.46,{ax:'z',ink:0});
  k.at(0,.86,.3,{x:.32},()=>{ k.box(1.3,.13,.42,deck,0,0,0,{c:.04}); for(let i=-1;i<2;i++) k.cyl(.085,.095,.07,u.id==='L07'?0xe02020:0xffb81f,i*.27,.09,.03,{seg:12,ink:.015}); });
  k.box(1.25,1.2,.6,color,0,1.42,-.1); k.prism(rr(1.1,1.02,.1),.06,rail,0,1.46,.21,{ax:'z',ink:.02}); k.box(1,.84,.03,INK,0,1.46,.235,{ink:0,flat:1});
  for(let c=0;c<3;c++) k.drum(.3,.8,.09,reels(at,u,c),(c-1)*.328,1.46,.235);
  k.prism(arch(1.25,.46,.3),.5,color,0,2.02,-.12,{ax:'z'}); k.prism(arch(1.13,.38,.26),.05,deck,0,2.05,.14,{ax:'z',ink:.012}); k.name(u.id,1.02,0,2.19,.17);
  k.cyl(.13,.13,.12,CHROME,.68,1.05,-.02,{ax:'x',seg:12,ink:.02}); k.at(.73,1.05,-.02,{x:.22},()=>{ k.cyl(.035,.035,.6,CHROME,0,.3,0,{seg:8,ink:.018}); k.ball(.115,0xe02020,0,.66,0,{ink:.025}); });
  if(u.no) k.pic(.34,.34,at['#'+u.no],-.4,.52,.335);
}; }
const SCR=(y0,y1,x0=.02,x1=.98)=>(at,u,c)=>cut(at[u.id],x0+(x1-x0)*c/3+.012,y0,x0+(x1-x0)*(c+1)/3-.012,y1), OWN=(at,u,c)=>at[u.id+c];

/* メダル落とし：丸い前面、斜めのガラス窓、2段の台にメダルの山。上の飾りは台の題材 */
function pusher(color,trim,top){ return (k,u,at)=>{ const coin=cut(at.P01,.05,.66,.95,.95), heap=cut(at.P01,.12,.02,.86,.24), fr=o=>half(o*1.95,o*1.4);
  k.prism(fr(1),.62,color,0,.31,0); k.prism(fr(1.02),.12,trim,0,.68,0,{ink:.03}); k.prism(fr(.88),.06,0x14313a,0,.73,0,{ink:0});
  k.at(0,.8,.2,{x:-1.36},()=>k.pic(1.55,.72,coin,0,0,0)); k.box(1.5,.24,.5,trim,0,.88,-.34,{ink:.02}); k.pic(1.44,.5,heap,0,1.03,-.33,true);
  k.box(1.75,1.35,.14,color,0,1.4,-.66); k.box(1.5,.74,.03,INK,0,1.36,-.58,{ink:0,flat:1}); k.pic(1.44,.68,cut(at[u.id],.02,u.id==='P01'?.0:.16,.98,u.id==='P01'?.3:.47),0,1.36,-.56);
  k.box(1.95,.36,.5,color,0,2.02,-.45); k.name(u.id,1.5,0,2.02,-.19);
  // ガラスとふち
  const A=[-.9,.75,.28],B=[-.42,.75,.66],C=[.42,.75,.66],D=[.9,.75,.28], a=[-.88,1.84,-.22],b=[-.4,1.84,-.18],c=[.4,1.84,-.18],d=[.88,1.84,-.22]; k.pane(A,B,b,a); k.pane(B,C,c,b); k.pane(C,D,d,c);
  for(const [p,q] of [[A,a],[B,b],[C,c],[D,d]]){ const l=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]); k.at((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,{x:Math.atan2(q[2]-p[2],q[1]-p[1])},()=>k.box(.05,l,.05,GOLD,0,0,0,{ink:0,flat:1})); }
  for(let i=-1;i<2;i++) k.box(.2,.1,.08,0xff8a1a,i*.36,.68,.73-Math.abs(i)*.1,{ink:.015});
  top(k,u,at);
}; }

const SHAPE={
  L01:slot(0xd42a3c,0x8f1526,GOLD,OWN), L02:slot(0x2a9a5a,0x14603a,GOLD,OWN), L07:slot(0xe8792b,0x9c3f10,CREAM,SCR(.11,.8)),
  L03:slot(0x1f6fa8,0x0e3d66,GOLD,SCR(.17,.96)), L04:slot(0x9a6a3a,0x5a3818,0xd9a446,SCR(.17,.96)), L05:slot(0x7a3aa8,0x451a6a,0xff9ac0,SCR(.17,.96)), L06:slot(0x35408f,0x1a2058,0xbfd0ff,SCR(.23,.99)),

  // じゃんけん機：白い台座、赤い箱、頭に大将の丸い表示、3つの手のボタン
  S01(k,u,at){ k.box(.86,.78,.66,0xf4efe6,0,.39,0); k.box(.34,.2,.04,INK,0,.3,.34,{ink:0}); k.box(1.2,.98,.74,RED,0,1.24,0); k.box(1.04,.5,.04,CREAM,0,1.46,.375,{ink:.015}); for(let i=0;i<3;i++) k.pic(.32,.32,at['hand'+i],(i-1)*.34,1.46,.4);
    k.at(0,.98,.4,{x:.5},()=>{ k.box(1.2,.1,.36,0xffc21f,0,0,0); [0x2f7fd0,0xffffff,0x2ea56a].forEach((c,i)=>k.cyl(.1,.11,.09,c,(i-1)*.34,.07,0,{seg:12,ink:.018})); });
    k.prism(arch(1.24,.34,.16),.5,RED,0,1.73,-.06,{ax:'z'}); k.cyl(.47,.47,.2,0xffc21f,0,2.2,.02,{ax:'z',seg:24}); k.cyl(.39,.39,.03,0x5a2c14,0,2.2,.13,{ax:'z',seg:24,ink:0}); k.fish('t03',.68,0,2.19,.16); k.name('S01',1.1,0,1.83,.2); },
  // くるりん：立てて回す大きな円盤
  S02(k,u,at){ k.box(1.3,.3,.8,0x8f1526,0,.15,0); for(const s of [-1,1]) k.at(s*.36,.9,-.2,{z:s*.2},()=>k.box(.13,1.45,.13,WOOD,0,0,0)); k.cyl(.8,.8,.13,0x8f1526,0,1.42,.02,{ax:'z',seg:32,ink:.035}); k.disc(.74,cut(at.S02,.065,.262,.935,.966),0,1.42,.09); for(let i=0;i<12;i++){ const a=i*PI/6; k.ball(.045,GOLD,Math.cos(a)*.765,1.42+Math.sin(a)*.765,.1,{rows:4,seg:6,ink:0}); }
    k.prism([[-.13,.12],[.13,.12],[0,-.16]],.1,0xffc21f,0,2.24,.14,{ax:'z',ink:.025}); k.box(1.34,.32,.06,0x8f1526,0,.42,.38,{c:.03}); k.name('S02',1.2,0,.42,.415); },
  // ぴたり駅長：線路とホーム、停まる線の手前の電車
  S11(k,u,at){ k.box(1.75,.5,1.2,0x7fae5a,0,.25,0); k.box(1.75,.06,.5,0xb9a68a,0,.53,.22,{ink:0}); for(let i=0;i<9;i++) k.box(.07,.04,.44,DWOOD,-.8+i*.2,.575,.22,{ink:0,flat:1}); for(const s of [-1,1]) k.box(1.74,.05,.04,0x8b929c,0,.61,.22+s*.13,{ink:0,flat:1});
    k.box(1.75,.2,.42,0xd9d2c4,0,.63,-.36); k.box(1.75,.02,.07,0xffc21f,0,.74,-.2,{ink:0,flat:1}); for(const s of [-.68,.68]) k.box(.07,.72,.07,0x6d5a4c,s,1.05,-.42,{ink:.015}); k.box(1.7,.09,.56,RED,0,1.44,-.38);
    k.box(.86,.42,.34,0xfff6e2,-.36,.86,.22,{c:.07}); k.box(.88,.12,.36,RED,-.36,.75,.22,{c:.03,ink:0}); for(let i=0;i<3;i++) k.box(.17,.15,.02,0x3f7fb0,-.62+i*.25,.94,.395,{ink:0,flat:1}); k.fish('t00',.19,-.12,.94,.415); for(const x of [-.62,-.1]) k.cyl(.07,.07,.05,INK,x,.64,.39,{ax:'z',seg:10,ink:0});
    k.box(.05,.5,.05,CREAM,.48,.83,.46,{ink:.015}); k.box(.36,.17,.05,RED,.48,1.1,.46,{ink:.018}); k.box(.05,.015,.5,RED,.48,.585,.22,{ink:0,flat:1}); k.name('S11',1.5,0,.27,.61); },
  // 焼きたてたい焼き：かまどに開いた大きな焼き型
  S12(k,u,at){ k.box(1.4,.8,.95,0xa34a2a,0,.4,0); for(let j=0;j<3;j++) for(let i=0;i<4;i++) k.box(.28,.14,.02,j%2?0xb85a34:0x8f3d20,-.5+i*.33+(j%2)*.06,.14+j*.19,.48,{ink:0,flat:1}); k.box(1.44,.1,1,0x4a4f58,0,.84,0);
    k.at(0,.96,.12,{x:.16},()=>{ k.prism(rr(1.24,.74,.1),.12,0x2a2d35,0,0,0,{}); k.face([-.56,.066,.33],[.56,.066,.33],[.56,.066,-.33],[-.56,.066,-.33],cut(at.S12,.09,.29,.91,.83)); for(const s of [-.3,.3]) k.cyl(.04,.04,.34,WOOD,s,0,.52,{ax:'z',seg:8,ink:.015}); });
    k.at(0,1.36,-.34,{x:-.18},()=>{ k.prism(rr(1.24,.76,.1),.12,0x2a2d35,0,0,0,{ax:'z'}); k.pic(1.12,.64,cut(at.S12,.09,.29,.91,.83),0,0,.066); }); k.name('S12',1.24,0,.3,.505); },
  // 空中配達：高い枠のレールから、つりさげたたい焼きを下の箱へ落とす
  S24(k,u,at){ k.box(1.4,.62,1,0x3f9ad0,0,.31,0); k.box(1.36,.04,.96,0xf0d9a8,0,.64,0,{ink:0}); for(const s of [-1,1]) for(const t of [-1,1]) k.box(.07,1.6,.07,CREAM,s*.65,1.42,t*.45,{ink:.018}); k.box(1.42,.34,1.02,0x3f9ad0,0,2.3,0); k.name('S24',1.24,0,2.3,.52);
    k.box(1.3,.05,.07,0x4a4f58,0,2.02,0,{ink:.012}); k.box(.24,.12,.18,0xffb81f,-.2,1.98,0,{ink:.018}); k.box(.025,.34,.025,INK,-.2,1.78,0,{ink:0,flat:1}); k.fish('t28',.56,-.2,1.42,.02);
    k.box(.5,.36,.42,0xb98a5a,.22,.84,.02); k.box(.4,.03,.32,0x6b4a2a,.22,1.02,.02,{ink:0}); k.pane([-.65,.66,.48],[.65,.66,.48],[.65,2.12,.48],[-.65,2.12,.48]); k.box(.44,.1,.1,0x24505f,-.3,.56,.52,{ink:.015}); k.cyl(.06,.07,.08,0xe02020,-.3,.65,.52,{seg:10,ink:.015}); },
  // どの袋に？：赤い布の机に、口をしばった袋が5つ
  S31(k,u,at){ k.box(1.7,.7,.85,RED,0,.35,0); for(let i=0;i<5;i++) k.box(.17,.44,.02,CREAM,-.68+i*.34,.46,.43,{ink:0,flat:1}); k.box(1.76,.08,.92,0x8f1526,0,.73,0); [[-.6,.16],[0,.2],[.6,.16],[-.31,-.2],[.31,-.2]].forEach(([x,z])=>{ k.lathe([[0,0],[.2,.02],[.25,.16],[.2,.34],[.075,.45],[.13,.56],[0,.54]],0xd2a56a,x,.77,z,{seg:12}); k.cyl(.09,.09,.05,RED,x,1.22,z,{seg:10,ink:0}); }); k.box(1.4,.31,.05,0x8f1526,0,.2,.45,{c:.03}); k.name('S31',1.3,0,.2,.48); },
  // 釣り堀：木の囲いの池、泳ぐたい焼き、立てかけた釣りざお
  S41(k,u,at){ k.prism(rr(1.9,1.4,.3),.52,WOOD,0,.26,0); k.prism(rr(1.66,1.16,.22),.03,0x2f8fd0,0,.53,0,{ink:.02}); for(const [x,z,w] of [[-.4,.1,.5],[.45,-.25,.4],[.35,.35,.45]]) k.prism(oval(w,.1,12),.012,0x9fd8f5,x,.552,z,{ink:0}); k.fish('t08',.44,-.42,.68,-.14,-.5); k.fish('t30',.5,.38,.7,.06,-.5); k.fish('t00',.4,-.12,.66,.36,-.5); k.fish('t29',.36,.02,.66,-.42,-.5);
    for(let i=0;i<9;i++) k.box(.03,.44,.02,DWOOD,-.72+i*.18,.24,.705,{ink:0,flat:1}); k.at(.72,.5,-.5,{z:.62},()=>{ k.cyl(.018,.035,1.75,0xd9b25a,0,.85,0,{seg:8,ink:.018}); }); k.box(.016,.95,.016,0xfff6e2,-.29,1.42,-.5,{ink:0,flat:1}); k.ball(.075,[RED,RED,RED,0xffffff,0xffffff,0xffffff],-.29,.93,-.5,{ink:.018}); k.box(1.3,.3,.05,DWOOD,0,.3,.72,{c:.03}); k.name('S41',1.2,0,.3,.75); },
  // 潮干狩り：波打ちぎわの砂場、くま手とバケツ、貝
  S42(k,u,at){ k.box(1.8,.44,1.35,WOOD,0,.22,0); k.pic(1.64,1.18,cut(at.S42,.01,.13,.99,.95),0,.455,0,true); k.box(1.64,.03,.24,0x3fa8dc,0,.465,-.47,{ink:0,flat:1}); k.box(1.64,.032,.05,0xffffff,0,.467,-.34,{ink:0,flat:1});
    k.lathe([[0,0],[.15,0],[.2,.3],[.17,.3],[.13,.04],[0,.04]],0x2f7fd0,.6,.46,-.12,{seg:14}); k.at(.6,.74,-.12,{},()=>k.lathe([[.19,0],[.21,.03],[.19,.06]],0xffffff,0,0,0,{seg:14,ink:0})); k.at(-.42,.5,.12,{y:.5,z:.75},()=>{ k.cyl(.03,.03,.75,0xd9b25a,0,.42,0,{seg:8,ink:.015}); k.box(.3,.05,.05,0x6d757f,0,.02,0,{ink:.015}); for(let i=0;i<4;i++) k.box(.03,.05,.16,0x6d757f,-.12+i*.08,.0,.08,{ink:.01,flat:1}); });
    for(const [x,z,c,s] of [[.1,.34,0xf6b6c2,.2],[.55,.36,0xfff1d2,.15],[.12,-.12,0xe8a45a,.14]]) k.at(x,.5,z,{x:-.6},()=>{ k.prism([[0,-s*.8],...Array.from({length:9},(_,i)=>{ const a=.35+(PI-.7)*i/8; return [Math.cos(a)*s*1.15,Math.sin(a)*s]; })],.07,c,0,.08,0,{ax:'z',ink:.02}); }); k.name('S42',1.4,0,.22,.69); },
  // ひとくち屋台：しま模様の屋根、6つ穴の鉄板
  S48(k,u,at){ k.box(1.55,.82,.85,WOOD,0,.41,0); k.box(1.62,.08,.95,0xe8c88a,0,.85,0); k.at(0,.92,.1,{x:.12},()=>{ k.box(1.14,.08,.66,0x2a2d35,0,0,0,{ink:.02}); k.face([-.54,.045,.31],[.54,.045,.31],[.54,.045,-.31],[-.54,.045,-.31],cut(at.S48,.03,.3,.97,.79)); });
    for(const s of [-1,1]) k.box(.08,1.3,.08,DWOOD,s*.72,1.5,-.3,{ink:.018}); const N=6, W=1.76/N; for(let i=0;i<N;i++) k.at((i-(N-1)/2)*W,2.12,.02,{x:.42},()=>k.box(W,.07,1.05,i%2?0xfff6e2:RED,0,0,0,{ink:i===0||i===N-1?.02:.012,flat:1})); k.box(1.76,.32,.05,RED,0,1.83,.5,{c:.02}); k.name('S48',1.5,0,1.83,.53); for(const s of [-1,1]) k.lathe([[.05,-.17],[.13,-.09],[.15,0],[.13,.09],[.05,.17]],0xff5a3a,s*.66,1.48,.42,{seg:12,ink:.02}); },

  // ハイ＆ロー：小さな丸テーブルに、大きな表の札と伏せた札
  C04(k,u,at){ k.cyl(.2,.42,.78,DWOOD,0,.4,0,{seg:16}); k.cyl(.75,.75,.15,WOOD,0,.8,0,{seg:28,ink:.035}); k.cyl(.65,.65,.04,FELT,0,.89,0,{seg:28,ink:.012}); for(const [t,x,r] of [['card3',-.33,.12],['back',.33,-.12]]) k.at(x,.9,-.02,{x:-.2,z:r},()=>{ k.pic(.62,.86,at[t],0,.46,.02); k.box(.3,.06,.18,GOLD,0,.03,.02,{ink:.015}); });
    k.chips(-.42,.32,RED,4); k.chips(-.22,.42,CREAM,2); k.chips(.36,.36,0x2f7fd0,3); k.plate('C04',1.1,2.02,-.4,0x6a3aa8); },
  // ブラックジャック：奥がまっすぐ、手前が丸い半円の卓
  C05(k,u,at){ k.table(half(2.2,1.35),{rim:0x3a2a24}); for(let i=0;i<5;i++){ const a=PI*(.14+.18*i), x=-Math.cos(a)*.78, z=-.12+Math.sin(a)*.5; k.prism(rr(.2,.26,.04),.012,0xe9d9a0,x,.905,z,{ink:0}); k.prism(rr(.17,.23,.03),.014,0x167044,x,.906,z,{ink:0}); } k.lay('card1',.28,-.12,-.32,.06); k.lay('back',.28,.16,-.32,-.05); k.lay('card5',.25,-.07,.26,.14); k.lay('card3',.25,.08,.24,-.1,.918); k.chips(.42,.2,RED,5); k.chips(-.44,.2,0x2f7fd0,3); k.box(.7,.09,.2,0x6d4a2a,0,.95,-.56,{ink:.015}); for(let i=0;i<5;i++) k.cyl(.07,.07,.1,[RED,CREAM,0x2f7fd0,0xffb81f,CREAM][i],-.26+i*.13,1,-.56,{ax:'x',seg:10,ink:.01}); k.at(.8,.98,-.42,{y:-.4},()=>{ k.box(.26,.18,.36,INK,0,0,0,{ink:0}); k.lay('back',.17,0,.1,0,.1); }); k.plate('C05',1.35,1.6,-.62,0x6a3aa8); },
  // ポーカー：楕円でふちがクッションの卓、まん中に5枚とチップの山
  C06(k,u,at){ k.table(oval(2.3,1.4,32,2.5),{rim:0x3b1f1a,felt:0x9c2434,in:.84,in2:.76,leg:0x3a2418}); k.prism(sc(oval(2.3,1.4,32,2.5),.7,.6),.012,0xc4485a,0,.91,0,{ink:0}); k.prism(sc(oval(2.3,1.4,32,2.5),.68,.575),.014,0x9c2434,0,.911,0,{ink:0}); ['card1','card3','card5','card2','back'].forEach((t,i)=>k.lay(t,.24,-.54+i*.27,-.08,0,.922)); k.chips(0,.2,0xffb81f,6); k.chips(.18,.24,RED,4); k.chips(-.18,.23,0x2f7fd0,5); k.chips(.07,.33,CREAM,2); k.lay('back',.2,-.72,.26,.5); k.lay('back',.2,-.62,.3,.25,.92); k.lay('back',.2,.72,.26,-.5); k.plate('C06',1.35,1.6,-.62,0x6a3aa8); },
  // バカラ：横に長い卓、青と赤に分かれた札置き場、札を配る箱
  C07(k,u,at){ const P=rr(2.2,1.45,.62,6); k.table(P,{rim:0xb8863a,felt:0x14603f,in:.88,in2:.82}); k.prism(rr(.78,.62,.08),.012,0x2f6fd0,-.44,.91,-.08,{ink:.008}); k.prism(rr(.78,.62,.08),.012,0xd42a3c,.44,.91,-.08,{ink:.008}); k.lay('card5',.29,-.6,-.08,0,.922); k.lay('card2',.29,-.28,-.08,0,.922); k.lay('card3',.29,.28,-.08,0,.922); k.lay('back',.29,.6,-.08,0,.922); k.prism(oval(.5,.2,16),.012,0xe9d9a0,0,.91,.42,{ink:.006}); k.chips(-.5,.42,0x2f7fd0,5); k.chips(.5,.42,RED,3); k.at(.74,1,-.46,{y:-.5,x:.18},()=>{ k.box(.28,.2,.42,0x2a1a18,0,0,0); k.pic(.2,.15,at.back,0,0,.225); }); k.plate('C07',1.35,1.62,-.66,0x6a3aa8); },
  // チンチロ：たたみの台に大きな丼、さいころ3つ
  C08(k,u,at){ k.box(1.7,.42,1.4,DWOOD,0,.21,0); k.box(1.6,.06,1.3,0xb8c47a,0,.44,0,{ink:.012}); for(const s of [-1,1]) k.box(.09,.07,1.31,0x24503a,s*.76,.445,0,{ink:0,flat:1}); k.lathe([[0,.02],[.28,.02],[.3,.1],[.52,.26],[.66,.52],[.6,.52],[.46,.3],[.2,.17],[0,.17]],[0x8f1526,0x8f1526,RED,RED,GOLD,CREAM,CREAM,CREAM],0,.47,-.04,{seg:24,ink:.03});
    const die=(x,y,z,ry,t,f)=>k.at(x,y,z,{y:ry,x:.12},()=>{ k.box(.23,.23,.23,0xfffaf0,0,0,0,{c:.03,ink:.016}); k.pic(.17,.17,at[t],0,.118,0,true); k.pic(.17,.17,at[f],0,0,.118); }); die(-.16,.84,.02,.4,'die5','die1'); die(.15,.83,.06,-.5,'die1','die5'); die(0,.86,-.2,.1,'die5','die5'); k.chips(-.6,.5,RED,4,.47); k.chips(.6,.5,0xffb81f,3,.47); k.plate('C08',1.2,1.55,-.6,0x6a3aa8); },
  // 緑のゼロ：長い卓の左の端に円盤、右に数字の表
  C09(k,u,at){ const P=rr(2.5,1.35,.3); k.table(P,{rim:0xb5622a,in:.92,in2:.86}); k.lathe([[.6,0],[.62,.14],[.52,.16],[.46,.08],[0,.08]],[0x7a3d18,0x9a5224,0x7a3d18,0x7a3d18],-.68,.88,-.02,{seg:28,ink:.03}); k.disc(.5,at.wheel,-.68,.99,-.02,{up:1,seg:28}); k.lathe([[0,0],[.1,0],[.05,.1],[.09,.2],[0,.26]],GOLD,-.68,.99,-.02,{seg:10,ink:.016}); k.ball(.045,0xffffff,-.36,1.03,.16,{ink:.012});
    k.pic(1.2,.82,cut(at.C09,.0,.6,1,.955),.52,.915,0,true); k.chips(.3,.12,0xffb81f,3,.92); k.chips(.75,-.1,0x2f7fd0,2,.92); k.plate('C09',1.35,1.65,-.6,0x6a3aa8); },
  // たい焼きレース：だ円のコースを走るたい焼き、白いさく、ゴールの門
  C21(k,u,at){ k.box(2.2,.56,1.5,0x3a2a24,0,.28,0); k.prism(oval(2.1,1.4,32,2.6),.04,0xcf9a5c,0,.58,0,{ink:.012}); k.prism(oval(1.26,.62,28,2.6),.05,0x4fa85a,0,.59,0,{ink:.012}); const N=22; for(const [w,d] of [[2.04,1.34],[1.26,.62]]) oval(w,d,N,2.6).forEach((p,i,a)=>{ const q=a[(i+1)%N], l=Math.hypot(q[0]-p[0],q[1]-p[1]); k.at((p[0]+q[0])/2,.76,-(p[1]+q[1])/2,{y:Math.atan2(q[1]-p[1],q[0]-p[0])},()=>k.box(l,.045,.03,0xffffff,0,0,0,{ink:0,flat:1})); k.box(.03,.17,.03,0xffffff,p[0],.68,-p[1],{ink:0,flat:1}); });
    [['t37',-.5,.52],['t08',-.12,.47],['t30',.24,.53],['t37',.8,.1],['t36',.25,-.45],['t00',-.3,-.45]].forEach(([f,x,z])=>k.fish(f,.36,x,.78,z,-.15)); for(const s of [-1,1]) k.box(.05,.62,.05,RED,.58,.9,.5+s*.19,{ink:.014}); k.at(.58,1.24,.5,{y:.0},()=>{ k.box(.5,.2,.45,RED,0,0,0,{ink:.018}); k.pic(.46,.15,cut(at.check,0,0,1,.33),0,0,.23); }); k.name('C21',1.6,0,.27,.76); },

  P01:pusher(0x1f86b8,0x0f4f74,(k)=>{ for(let i=-1;i<2;i++) k.at(i*.5,2.22,-.42,{x:-.12},()=>k.prism([[-.07,0],[.07,0],...Array.from({length:9},(_,j)=>{ const a=.3+(PI-.6)*j/8; return [Math.cos(a)*.24,.12+Math.sin(a)*.24]; })],.1,[0xf6b6c2,0xfff1d2,0xf6b6c2][i+1],0,0,0,{ax:'z',ink:.022})); }),
  P02:pusher(0x4a5a78,0x26324a,(k,u,at)=>{ k.box(.7,.8,.5,0x7a6a58,0,2.56,-.45); k.lathe([[0,0],[.56,0],[0,.55]],0x2f6a78,0,2.96,-.45,{seg:4,rot:PI/4}); k.disc(.28,at.clock,0,2.6,-.17); }),
  P03:pusher(0x8a5a30,0x4a2e18,(k)=>{ for(const s of [-1,1]) k.box(1.7,.05,.05,0x8b929c,0,2.23,-.45+s*.12,{ink:.012,flat:1}); [-.45,.35].forEach((x,i)=>{ k.prism([[-.24,0],[.24,0],[.32,.3],[-.32,.3]],.4,0x5a6470,x,2.34,-.45,{ax:'z',ink:.025}); for(const s of [-.15,.15]) k.cyl(.08,.08,.05,INK,x+s,2.32,-.22,{ax:'z',seg:10,ink:0}); [[-.15,0],[.02,.06],[.16,0]].forEach(([d,y],j)=>k.ball(.12,[0xffc21f,0xffd98a][(i+j)%2],x+d,2.66+y,-.45,{rows:4,seg:7,ink:.018})); }); }),
  P04:pusher(0xc4485a,0x7a1f38,(k)=>{ const n=9, f=i=>{ const a=PI*(.12+.76*i/n); return [-Math.cos(a)*.95,2.1+Math.sin(a)*.42]; }; for(let i=0;i<n;i++){ const p=f(i),q=f(i+1), l=Math.hypot(q[0]-p[0],q[1]-p[1]); k.at((p[0]+q[0])/2,(p[1]+q[1])/2,-.45,{z:Math.atan2(q[1]-p[1],q[0]-p[0])},()=>{ k.box(l+.03,.07,.42,RED,0,0,0,{ink:.018,flat:1}); k.box(l+.03,.045,.045,RED,0,.22,.19,{ink:.014,flat:1}); }); k.box(.045,.24,.045,RED,p[0],p[1]+.12,-.26,{ink:.012,flat:1}); } for(const [x,y,s] of [[-.82,2.72,.24],[-.56,2.86,.2],[-.98,2.5,.17],[.82,2.72,.22],[.98,2.5,.18],[.6,2.88,.17]]) k.ball(s,0xffb3cc,x,y,-.58,{rows:5,seg:10,ink:.022}); }),

  // たい焼きならべ：画面と操作ボタンのゲーム機
  G01(k,u,at){ for(const s of [-1,1]) k.prism([[-.42,0],[.4,0],[.4,.85],[.46,.95],[.2,1.1],[.08,1.75],[.36,1.95],[.36,2.3],[-.42,2.3]].map(p=>[p[0],p[1]]),0,0xe8792b,0,0,0,{ink:0});
    k.box(1.2,.9,.78,0xe8792b,0,.45,0); k.at(0,.98,.32,{x:.28},()=>{ k.box(1.26,.12,.44,0x3a2230,0,0,0); k.cyl(.02,.02,.2,CHROME,-.35,.14,0,{seg:6,ink:.012}); k.ball(.08,0xe02020,-.35,.27,0,{ink:.018}); [[.08,.05,0xffc21f],[.28,0,0x3f9ad0],[.46,-.05,0x2ea56a]].forEach(([x,z,c])=>k.cyl(.07,.075,.06,c,x,.08,z,{seg:10,ink:.014})); });
    k.box(1.2,1.2,.5,0xe8792b,0,1.5,-.16); k.at(0,1.5,.12,{x:-.16},()=>{ k.box(1.06,1.02,.06,INK,0,0,0,{ink:0}); k.pic(.96,.92,cut(at.G01,0,.0,1,.78),0,0,.035); }); k.box(1.26,.34,.62,0xe8792b,0,2.24,-.08); k.name('G01',1.12,0,2.24,.24); },
  // たい焼きラン：走る台と手すり、正面の画面
  G02(k,u,at){ k.box(1.3,.2,1.5,0x3a4a5a,0,.1,.1); k.box(1.02,.05,1.4,0x24292f,0,.215,.12,{ink:0}); for(let i=0;i<6;i++) k.box(1,.012,.05,0x9aa6b2,0,.245,-.42+i*.22,{ink:0,flat:1}); for(const s of [-1,1]){ k.box(.08,.9,.08,0xffc21f,s*.6,.6,.0,{ink:.018}); k.box(.09,.09,.95,0xffc21f,s*.6,1.05,.2,{ink:.018}); k.box(.08,.9,.08,0xffc21f,s*.6,.6,.62,{ink:.018}); }
    k.box(1.3,1.75,.24,0x2f6fd0,0,1.05,-.62); k.box(1.08,1.3,.03,INK,0,1.25,-.49,{ink:0}); k.pic(1.02,1.24,at.run,0,1.25,-.47); k.box(1.36,.34,.36,0x2f6fd0,0,2.1,-.56); k.name('G02',1.2,0,2.1,-.37); },

  // 大観覧車：回る輪とゴンドラ
  J01(k,u,at){ k.box(2.4,.4,1.2,0xa86a1c,0,.2,0); k.name('J01',1.7,0,.2,.61); const Y=2.42, R=1.55, N=16; for(const z of [-.2,.2]){ for(let i=0;i<N;i++){ const a=(i+.5)/N*PI*2; k.at(Math.cos(a)*R,Y+Math.sin(a)*R,z,{z:a+PI/2},()=>k.box(2*R*Math.tan(PI/N)+.02,.07,.06,CREAM,0,0,0,{ink:.01,flat:1})); } for(let i=0;i<8;i++){ const a=i/8*PI*2; k.at(Math.cos(a)*R/2,Y+Math.sin(a)*R/2,z,{z:a},()=>k.box(R,.05,.05,CREAM,0,0,0,{ink:.006,flat:1})); } for(const s of [-1,1]) k.at(s*.42,1.4,z*2,{z:s*.38},()=>k.box(.12,2.2,.1,RED,0,0,0,{ink:.02})); }
    k.cyl(.2,.2,.96,0xffc21f,0,Y,0,{ax:'z',seg:16}); const c=[RED,0x2f7fd0,0x2ea56a,0xffb81f], f=['t00','t08','t30','t29','t36','t37','t00','t08']; for(let i=0;i<8;i++){ const a=i/8*PI*2+PI/8, x=Math.cos(a)*R, y=Y+Math.sin(a)*R; k.box(.44,.2,.42,c[i%4],x,y-.22,0,{ink:.02}); k.box(.48,.07,.46,c[i%4],x,y+.24,0,{ink:.018}); for(const s of [-1,1]) k.box(.03,.36,.03,CREAM,x+s*.19,y+.03,.18,{ink:0,flat:1}); k.fish(f[i],.34,x,y+.02,.1); } },
  // 雲海レース：空の5つのコースと雲、しま模様のゴール
  J08(k,u,at){ k.box(2.4,.5,1.3,0x2f6fb8,0,.25,0); k.name('J08',1.8,0,.26,.66); k.at(0,1.24,-.12,{x:-.55},()=>{ k.box(2.4,1.75,.12,0x3f8fd0,0,0,0); for(let i=0;i<5;i++) k.box(2.26,.29,.02,i%2?0x9fd4f2:0xc4e8fa,0,.66-i*.33,.07,{ink:0,flat:1}); k.pic(.16,1.62,cut(at.check,0,0,.25,1),.94,0,.09); k.box(.03,1.62,.05,0xffffff,-.92,0,.08,{ink:0,flat:1}); [['t00',.3],['t30',-.1],['t08',.55],['t36',-.4],['t37',.12]].forEach(([f,x],i)=>k.fish(f,.4,x,.68-i*.33,.12)); });
    for(const [x,y,z,s] of [[-1.02,.62,.45,.24],[-.72,.58,.52,.2],[-.42,.56,.5,.16],[1,.62,.45,.23],[.7,.57,.52,.19],[.42,.55,.5,.14],[-1.02,2.05,-.62,.24],[-.76,2.12,-.62,.2],[1,2.05,-.62,.24],[.72,2.1,-.62,.18]]) k.ball(s,0xffffff,x,y,z,{rows:5,seg:10,sy:.8,ink:.024}); },
  // メダル中央駅：時計のある駅舎と、まわりを回る線路と汽車
  J10(k,u,at){ k.box(2.4,.4,1.3,0x5a8a4a,0,.2,0); k.name('J10',1.7,0,.2,.66); k.box(1.7,.85,.55,0xa8442e,0,.85,-.32); k.prism([[-1,0],[1,0],[.72,.42],[-.72,.42]],.7,0x3a4a5a,0,1.28,-.32,{ax:'z'}); k.box(.56,1.5,.6,0xa8442e,0,1.55,-.3); k.lathe([[0,0],[.5,0],[0,.55]],0x3a4a5a,0,2.3,-.3,{seg:4,rot:PI/4}); k.disc(.22,at.clock,0,1.98,.015); k.prism(arch(.34,.5,.17),.04,INK,0,.43,.01,{ax:'z',ink:.03}); for(const x of [-.66,-.4,.4,.66]) k.prism(arch(.16,.36,.08),.03,0xffe9a8,x,.7,-.035,{ax:'z',ink:.02});
    for(const s of [-1,1]) k.box(2.3,.04,.035,0x8b929c,0,.44,.34+s*.1,{ink:0,flat:1}); for(let i=0;i<13;i++) k.box(.06,.025,.3,DWOOD,-1.08+i*.18,.42,.34,{ink:0,flat:1}); // 汽車
    k.box(.5,.2,.26,INK,-.42,.58,.34,{ink:0}); k.cyl(.14,.14,.5,0x24505f,-.42,.7,.34,{ax:'x',seg:12,ink:.02}); k.cyl(.07,.05,.18,INK,-.58,.88,.34,{seg:10,ink:.012}); k.box(.26,.4,.3,RED,-.06,.7,.34,{ink:.02}); for(let i=0;i<2;i++){ k.box(.42,.22,.28,[0xffb81f,0x2ea56a][i],.38+i*.5,.6,.34,{ink:.02}); k.fish(['t00','t08'][i],.34,.38+i*.5,.84,.36); } for(const x of [-.58,-.36,-.06,.26,.5,.76,1]) k.cyl(.07,.07,.04,CREAM,x,.5,.49,{ax:'z',seg:10,ink:.012}); },
};
/* ===== 店の明かり：台のふちの光る管と、床に落ちる明かり。c は光の色 ===== */
const GLOW={L01:0xffe08a,L02:0x8dffb0,L03:0x35c8ff,L04:0xffc04a,L05:0xff5ad8,L06:0x7a8cff,L07:0xffe45a,P01:0x35e0ff,P02:0x7ab0ff,P03:0xffb04a,P04:0xff7ab8,S24:0x4ad0ff,G01:0xff8a3a,G02:0x4aa0ff,S01:0xffd23f,S02:0xffd23f,J01:0xffd23f,J08:0x8ad8ff,J10:0xffc86a};
function lights(k,u){ const c=GLOW[u.id]||(u.a==='C'?0xffc27a:0xffa860), bar=(w,h,x,y,z,d=.03)=>k.box(w,h,d,c,x,y,z,{ink:0,flat:1});
  k.neon(()=>{
    if(u.a==='L'){ for(const s of [-1,1]) bar(.1,1.16,s*.575,1.44,.225); const n=8; for(let i=0;i<n;i++){ const f=j=>{ const a=j/n*PI; return [Math.cos(a)*.6,2.17+Math.sin(a)*.28]; },[x0,y0]=f(i),[x1,y1]=f(i+1); k.at((x0+x1)/2,(y0+y1)/2,.15,{z:Math.atan2(y1-y0,x1-x0)},()=>bar(Math.hypot(x1-x0,y1-y0)+.03,.085,0,0,0)); } bar(1.1,.07,0,.7,.34); }
    if(u.a==='P'){ bar(1.92,.08,0,2.22,-.19); bar(1.92,.08,0,1.83,-.19); k.prism(half(2.02,1.48),.05,c,0,.05,0,{ink:0}); }
    if(u.id==='S24'){ for(const s of [-1,1]) bar(.08,1.44,s*.65,1.4,.5); bar(1.36,.05,0,2.1,.53); }
    if(u.id==='G01'){ for(const s of [-1,1]) bar(.09,1.2,s*.56,1.5,.11); }
    if(u.id==='G02'){ for(const s of [-1,1]) bar(.09,1.62,s*.59,1.08,-.485); }
    if(u.id==='J01') for(let i=0;i<24;i++){ const a=i/24*PI*2; k.box(.13,.13,.05,i%2?0xfff0b0:0xff7a5a,Math.cos(a)*1.55,2.42+Math.sin(a)*1.55,.25,{ink:0,flat:1}); }
  });
  if(u.a==='C') k.light(u.w+2.2,u.d+2.4,0xc98a3e,0,.2); else k.light(u.w+1.5,2.6,c,0,u.d/2+.35); }
// いす：丸い座面と1本足
function stool(k,x,z,c){ k.cyl(.2,.22,.04,0xb8bec8,x,.03,z,{seg:14,ink:.012}); k.cyl(.04,.04,.6,0xb8bec8,x,.34,z,{seg:8,ink:.01}); k.cyl(.22,.24,.12,c,x,.68,z,{seg:16,ink:.022}); }
return {maker,paint,kit,SHAPE,cut,lights,stool,GLOW};
})();
