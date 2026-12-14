/* 焼き上げチャレンジのルール（画面なし）。ブラウザでは window.YK、node では module.exports
   焼き色ゲージの針が左右に行き来する。「焼き頃」の帯の中で止めたら成功。
   はじめに 1口・2口・3口 を選ぶ（BET x口数 を払う）。口数が多いほど焼き頃が広く、針もゆっくり。
   成功すると BET の x4。そこから「もう一枚」で賭けを倍（x8→x16→x32→x64）にできる。失敗したら0 */
(function(root){
// 口数ごとの焼き頃の半分の幅（ゲージ全体を1とする）と針の速さ（1秒にゲージ何本分）
const KOU={1:{z:.04,v:2.3},2:{z:.06,v:1.64},3:{z:.08,v:1.33}};
// もう一枚のときの設定。だんだん速くなるが、当たりやすさ（z/v）は同じ
const MORE=[{z:.06,v:1.64},{z:.07,v:1.92},{z:.08,v:2.2},{z:.092,v:2.52}];
const POT=[4,8,16,32,64];          // BET の何倍もらえるか（段ごと）
const LIMIT=6;                     // これだけ止めないと焼きすぎ
// 段 lv（0=最初）と口数から設定
const setting=(lv,kou)=>lv===0?KOU[kou]:MORE[Math.min(lv-1,MORE.length-1)];
// 焼き頃の真ん中の位置（端に寄りすぎない）
const zonePos=(z,rnd=Math.random)=>.2+z+rnd()*(.6-2*z);
// t秒後の針の位置（0〜1を行き来する）。start は最初の位置、dir は 1 か -1
function needle(t,v,start=0,dir=1){ let x=start+dir*v*t; x=((x%2)+2)%2; return x>1?2-x:x; }
const inZone=(x,c,z)=>Math.abs(x-c)<=z;
const cost=(bet,kou)=>bet*kou;
const api={KOU,MORE,POT,LIMIT,setting,zonePos,needle,inZone,cost};
if(typeof module!=='undefined') module.exports=api; else root.YK=api;
})(typeof window!=='undefined'?window:globalThis);
