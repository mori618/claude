/* たい焼きガラポンのルール（画面なし）。ブラウザでは window.GP、node では module.exports
   ハンドルを回すと玉が1つ出る。玉の色で BET の何倍かが決まる（BET込み）。
   白玉はx0だが、10こためると「おまけ1回」（BETなしで1回回せる） */
(function(root){
const BALLS=[
  {id:'rainbow',name:'にじ',m:50,w:3},
  {id:'gold',name:'金',m:10,w:25},
  {id:'blue',name:'青',m:2,w:100},
  {id:'red',name:'赤',m:1,w:250},
  {id:'white',name:'白',m:0,w:622},
];
const TOTAL=BALLS.reduce((a,b)=>a+b.w,0), WHITE_FREE=10;
function draw(rnd=Math.random){ let r=rnd()*TOTAL; for(const b of BALLS){ if((r-=b.w)<0) return b; } return BALLS[BALLS.length-1]; }
const byId=id=>BALLS.find(b=>b.id===id);
// 白玉を数える。10こたまったら0に戻して、おまけ1回
function addWhite(n){ n++; return n>=WHITE_FREE?{n:0,free:true}:{n,free:false}; }
const api={BALLS,TOTAL,WHITE_FREE,draw,byId,addWhite};
if(typeof module!=='undefined') module.exports=api; else root.GP=api;
})(typeof window!=='undefined'?window:globalThis);
