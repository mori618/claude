/* ねらい投げのルール（画面なし）。ブラウザでは window.NR、node では module.exports
   3つのレーンを、お客さんが左右に行き来している。ねらうお客さんを選んで「なげる」。
   たい焼きはまっすぐ上の線に向かって飛び、0.45秒でそのレーンに着く。そのときお客さんのお皿が線の上にあれば当たり。
   子どもはゆっくりで x1.2、おとなはふつうで x2.5、大食いは速くて x6。うでがふつうの人なら、どれをねらっても戻りは約92% */
(function(root){
const FLY=.45;            // 飛ぶ時間（秒）
const LEFT=.1, RIGHT=.9;  // お客さんが行き来するはば
const TYPES={
  kid:{name:'子ども',mult:1.2,hw:.07,v:.58,img:'t02',size:.8},
  adult:{name:'おとな',mult:2.5,hw:.05,v:1.04,img:'t03',size:1},
  big:{name:'大食い',mult:6,hw:.05,v:2.6,img:'t04',size:1.2},
};
const KEYS=Object.keys(TYPES);
// 3レーンの顔ぶれ（重なってもよいが、全部同じにはしない）
function lineup(rnd=Math.random){ for(;;){ const a=[0,1,2].map(()=>KEYS[Math.floor(rnd()*3)]); if(new Set(a).size>1) return a; } }
// t秒後の位置（LEFT〜RIGHTを行き来）
function pos(t,v,start,dir){ const w=RIGHT-LEFT; let x=(start-LEFT)+dir*v*t; x=((x%(2*w))+2*w)%(2*w); return LEFT+(x>w?2*w-x:x); }
const hit=(x,type)=>Math.abs(x-.5)<=TYPES[type].hw;
const api={FLY,LEFT,RIGHT,TYPES,KEYS,lineup,pos,hit};
if(typeof module!=='undefined') module.exports=api; else root.NR=api;
})(typeof window!=='undefined'?window:globalThis);
