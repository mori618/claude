/* S11 ぴたり駅長（2027-01-01 作り直し、森さん「案2の見た目で、あん1の遊び」= 運転席から見て、ホームの3つの枠のどれかに止める）。
   線路の先に緑の枠が3つある。100・300・1000の順に遠く、せまい。ブレーキは押している間だけ効き、離すと弱まる。
   止まったときに窓の赤い印が枠の中にあれば、その枠の数字がもらえるあんこ。枠の外か、ホームを通りこすと0。
   走り出しの速さと枠の場所は毎回変わる（変わるのは見える所だけ。裏の抽選はない）。入れたあんこで変わるのは枠の長さだけ。
   長さはm、速さはm毎秒。x は、窓の赤い印が線路のどこを指しているか */
(function(root){
const S11={
  NUM:[100,300,1000],
  // 枠の半分の長さ（cm）。行=入れたあんこ 100〜400、列=100・300・1000
  HALF:[[60,22,7],[85,34,13],[110,46,20],[135,58,28]],
  V:[12,16],              // 走り出しの速さ
  ACC:9,                  // 発車してから走り出しの速さになるまで
  BRAKE:6.2, UP:.45, DOWN:.3, // ブレーキの強さと、効き始め・抜けるまでの時間（秒）
  DRAG:.5, SLOW:2, LOW:3, // 何もしなくても遅くなる分。LOW より遅いと、さらに SLOW まで足される（のろのろ進み続けられない）
  FIRST:[44,50], GAP:[14,18], TAIL:6.5, FRONT:13,  // 最初の枠まで、枠と枠の間、最後の枠からホームの端まで、ホームの入口から最初の枠まで
  lv(bet){ return Math.max(0,Math.min(3,Math.round(bet/100)-1)); },
  half(bet,k){ return this.HALF[this.lv(bet)][k]/100; },
  make(rnd=Math.random){ const T=this, r=([a,b])=>a+(b-a)*rnd(); const p0=r(T.FIRST), p1=p0+r(T.GAP), p2=p1+r(T.GAP);
    return {x:0,v:0,b:0,t:0,top:r(T.V),run:false,over:null,at:[p0,p1,p2],end:p2+T.TAIL}; },
  // dt 秒進める。hold=ブレーキを押しているか。終わったら s.over に 'stop' か 'past'
  step(s,dt,hold){ const T=this; if(s.over) return s; let n=Math.max(1,Math.ceil(dt*240)); const d=dt/n;
    while(n-->0&&!s.over){ s.t+=d; const to=hold?T.BRAKE:0; s.b+=(to-s.b)*(1-Math.exp(-d/(hold?T.UP:T.DOWN)));
      if(hold) s.run=true; else if(s.run&&s.v<T.LOW&&s.x<s.at[0]-T.FRONT) s.run=false; // ホームの手前で遅くなりすぎたら、離すとまた走り出す
      let a; if(!s.run){ a=T.ACC; if(s.v+a*d>=s.top){ s.v=s.top; s.run=true; a=0; } }
      else a=-(s.b+T.DRAG+T.SLOW*Math.max(0,1-s.v/T.LOW));
      const v=Math.max(0,s.v+a*d); s.x+=(s.v+v)/2*d; s.v=v;
      if(s.run&&v===0){ if(s.x>=s.at[0]-T.FRONT) s.over='stop'; } else if(s.x>s.end) s.over='past'; }
    return s; },
  // 止まった場所の答え。k=枠の番号（外なら-1）、cm=いちばん近い枠のまん中からのずれ（プラスは行きすぎ）、out=枠のふちから何cm外か
  judge(s,bet){ if(s.over==='past') return {k:-1,pay:0,past:true}; let n=0; s.at.forEach((p,i)=>{ if(Math.abs(s.x-p)-this.half(bet,i)<Math.abs(s.x-s.at[n])-this.half(bet,n)) n=i; });
    const cm=Math.round((s.x-s.at[n])*100), lim=Math.round(this.half(bet,n)*100), ok=Math.abs(cm)<=lim; return {k:ok?n:-1,near:n,cm,out:Math.max(0,Math.abs(cm)-lim),pay:ok?this.NUM[n]:0,past:false}; },
};
if(typeof module!=='undefined') module.exports=S11; else root.S11=S11;
})(this);
