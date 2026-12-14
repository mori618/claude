/* 色えらびガラポンのルール（画面なし）。ブラウザでは window.GP、node では module.exports
   回す前に、出てほしい玉の色を1つ選ぶ。出た玉が選んだ色なら当たり（BET込みの倍率）。
   よく出る白は小さく、めったに出ない金は大きい。どの色を選んでも平均の戻りは約90%。青は誰も当たらない */
(function(root){
const BALLS=[
  {id:'white',name:'白',m:1.5,w:60,how:'よく出る'},
  {id:'red',  name:'赤',m:6,  w:15,how:'ときどき'},
  {id:'gold', name:'金',m:45, w:2, how:'めったに出ない'},
  {id:'blue', name:'青',m:0,  w:23,how:'はずれ'},
];
const PICKS=BALLS.filter(b=>b.m>0);
const TOTAL=BALLS.reduce((a,b)=>a+b.w,0);
function draw(rnd=Math.random){ let r=rnd()*TOTAL; for(const b of BALLS){ if((r-=b.w)<0) return b; } return BALLS[BALLS.length-1]; }
const byId=id=>BALLS.find(b=>b.id===id);
// 選んだ色と出た玉から、BETの何倍もらえるか
const payout=(pick,ball)=>ball.id===pick?ball.m:0;
const api={BALLS,PICKS,TOTAL,draw,byId,payout};
if(typeof module!=='undefined') module.exports=api; else root.GP=api;
})(typeof window!=='undefined'?window:globalThis);
