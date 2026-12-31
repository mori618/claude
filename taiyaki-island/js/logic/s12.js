/* S12 焼きたてたい焼き（2026-12-31 作り直し、森さん「焼きたては案2」= のぞいて取り出す）。
   ふたを閉めている間だけ焼ける。焼ける速さは火の強さそのもの（画面の炎の高さで見える）。裏の抽選は入れない。
   焼けた量（heat）で段階が決まり、段階ごとに数字がある。最後の段階を過ぎるとこげて0。
   取り出せるのは、ふたを開けているときだけ。開けられる回数は入れたあんこ100につき1回で、最後の1回はそのまま取り出す。
   もらえるあんこは取り出したときの段階の数字だけ（入れた額では変わらない） */
(function(root){
const S12={
  PAY:[50,100,400,800,2000],
  IMG:['t13','t00','t35','t06','t03'], BURN:'t23',
  END:[8.2,12.1,12.58,12.8,12.9],   // 各段階の終わり（火の強さ1で焼いた秒）
  BASE:[.62,1.6], BSD:.34,            // その回の火の強さ（回ごとに変わる）
  WAVE:.32, SEG:[1.3,2.8], R:[.4,2.1], EASE:.7, // 焼いている間のゆれ。SEG 秒ごとに強さが変わり、EASE 秒でなめらかに移る
  looks(bet){ return Math.max(1,Math.min(4,Math.round(bet/100))); },
  // 段階の番号。こげたら PAY.length
  stage(heat){ let i=0; while(i<this.END.length&&heat>=this.END[i]) i++; return i; },
  pay(heat){ return this.PAY[this.stage(heat)]||0; },
  // その回の火の予定。[{t,r}] t は焼いた秒（ふたを開けている間は進まない）
  fire(rnd=Math.random){ const g=()=>Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(2*Math.PI*rnd()), cl=(v,a,b)=>Math.max(a,Math.min(b,v));
    const base=cl(Math.exp(this.BSD*g()),...this.BASE), out=[]; let t=0;
    while(t<90){ out.push({t,r:cl(base*Math.exp(this.WAVE*g()),...this.R)}); t+=this.SEG[0]+(this.SEG[1]-this.SEG[0])*rnd(); }
    return out; },
  // 焼いた秒 t のときの火の強さ
  rate(f,t){ let i=0; while(i+1<f.length&&f[i+1].t<=t) i++; const b=f[i].r; if(!i) return b; const k=Math.min(1,(t-f[i].t)/this.EASE), a=f[i-1].r; return a+(b-a)*k*k*(3-2*k); },
};
if(typeof module!=='undefined') module.exports=S12; else root.S12=S12;
})(this);
