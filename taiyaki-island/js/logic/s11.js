/* S11 ぴたり駅長（2027-01-01、森さん「案2の見た目で、あん1の遊び」→ 1.36.2 に「OKゾーン3つに別れてるの何？ 電車として変」）。
   運転席から見て、ホームの停止位置1か所に電車を止める。ブレーキは押している間だけ効き、離すと弱まる。
   止まったときの、停止位置からのずれが小さいほど、もらえるあんこが大きい。ずれすぎか、ホームを通りこすと0。
   走り出しの速さと停止位置までの長さは毎回変わる（変わるのは見える所だけ。裏の抽選はない）。入れたあんこで変わるのは、許されるずれだけ。
   長さはm、速さはm毎秒。x は、窓の黒い線が線路のどこを指しているか */
(function(root){
const S11={
  NUM:[100,300,1000],
  // 許されるずれ（前にも後ろにも、cm）。行=入れたあんこ 100〜400、列=もらえるあんこ 100・300・1000
  HALF:[[50,22,9],[100,45,19],[150,70,30],[200,100,42]],
  V:[12,16],              // 走り出しの速さ
  ACC:9,                  // 発車してから走り出しの速さになるまで
  BRAKE:6.2, UP:.45, DOWN:.3, // ブレーキの強さと、効き始め・抜けるまでの時間（秒）
  DRAG:.5, SLOW:2, LOW:3, // 何もしなくても遅くなる分。LOW より遅いと、さらに SLOW まで足される（のろのろ進み続けられない）
  DIST:[60,76], FRONT:22, TAIL:6.5,  // 停止位置まで、ホームの入口から停止位置まで、停止位置からホームの端まで
  lv(bet){ return Math.max(0,Math.min(3,Math.round(bet/100)-1)); },
  cm(bet){ return this.HALF[this.lv(bet)]; },
  make(rnd=Math.random){ const T=this, r=([a,b])=>a+(b-a)*rnd(), at=r(T.DIST);
    return {x:0,v:0,b:0,t:0,top:r(T.V),run:false,over:null,at,end:at+T.TAIL}; },
  // dt 秒進める。hold=ブレーキを押しているか。終わったら s.over に 'stop' か 'past'
  step(s,dt,hold){ const T=this; if(s.over) return s; let n=Math.max(1,Math.ceil(dt*240)); const d=dt/n;
    while(n-->0&&!s.over){ s.t+=d; const to=hold?T.BRAKE:0; s.b+=(to-s.b)*(1-Math.exp(-d/(hold?T.UP:T.DOWN)));
      if(hold) s.run=true; else if(s.run&&s.v<T.LOW&&s.x<s.at-T.FRONT) s.run=false; // ホームの手前で遅くなりすぎたら、離すとまた走り出す
      let a; if(!s.run){ a=T.ACC; if(s.v+a*d>=s.top){ s.v=s.top; s.run=true; a=0; } }
      else a=-(s.b+T.DRAG+T.SLOW*Math.max(0,1-s.v/T.LOW));
      const v=Math.max(0,s.v+a*d); s.x+=(s.v+v)/2*d; s.v=v;
      if(s.run&&v===0){ if(s.x>=s.at-T.FRONT) s.over='stop'; } else if(s.x>s.end) s.over='past'; }
    return s; },
  // 止まった場所の答え。k=NUM の番号（ずれすぎなら-1）、cm=停止位置からのずれ（プラスは行きすぎ）
  judge(s,bet){ if(s.over==='past') return {k:-1,pay:0,past:true};
    const cm=Math.round((s.x-s.at)*100), w=this.cm(bet); let k=-1; w.forEach((v,i)=>{ if(Math.abs(cm)<=v) k=i; }); return {k,cm,pay:k<0?0:this.NUM[k],past:false}; },
};
if(typeof module!=='undefined') module.exports=S11; else root.S11=S11;
})(this);
