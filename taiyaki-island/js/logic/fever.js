/* たい焼きフィーバー（パチンコ）の演出えらび（画面なし）。ブラウザでは window.FV、node では module.exports
   本物のパチンコと同じく、当たり・はずれは玉がへそに入った瞬間に決まり（PB.lotto）、
   そのあとで「当たりならこの演出、はずれならこの演出」の表から演出を選ぶ。
   なので演出は当たりやすさを変えず、「どれだけ期待できるか」だけを見せる。
   色の強さはどの演出も 白 < 青 < 緑 < 赤 < 金 < 虹 の順。虹は当たりのときしか出ない（プレミア）。 */
(function(root){

const COLORS=['white','blue','green','red','gold','rainbow'];
// 表：[白,青,緑,赤,金,虹] の出やすさ。win=当たり、sp=スーパーリーチのはずれ、nr=ノーマルリーチのはずれ、no=リーチなしのはずれ
const T={
  hold:   {win:[25,10,12,28,20,5], sp:[52,20,16,10,2,0], nr:[80,12,6,2,0,0],   no:[95,4,1,0,0,0]},   // 保留の色（入った時）
  change: {win:[20,0,10,40,25,5],  sp:[70,0,15,13,2,0],  nr:[93,0,5,2,0,0],    no:[99,0,1,0,0,0]},   // 自分の番に保留が変わる（0=変わらない白）
  serif:  {win:[10,15,15,35,25,0], sp:[40,30,20,9,1,0],  nr:[70,22,7,1,0,0],   no:[0,0,0,0,0,0]},    // セリフの色（リーチのとき）
  button: {win:[30,0,0,40,28,2],   sp:[80,0,0,18,2,0]},                                              // 最後のボタン：白=ふつう 赤=大きい 金=金 虹=虹
};
const pick=(arr,r)=>{ let s=arr.reduce((a,b)=>a+b,0)*r; for(let i=0;i<arr.length;i++){ if((s-=arr[i])<0) return i; } return 0; };
const kind=r=>r.win?'win':r.reach==='super'?'sp':r.reach==='normal'?'nr':'no';
// ステップアップ（1〜5段）。4段以上はほぼリーチ、5段はスーパーリーチ以上
const STEP={win:[10,15,25,25,25], sp:[30,30,25,13,2], nr:[60,30,9,1,0], no:[92,8,0,0,0]};
// その他の予告が出る割合
const P={
  mure:   {win:.35,sp:.12,nr:.03,no:0},      // 群予告（たい焼きの群れ）。出たらリーチ確定
  drop:   {win:.40,sp:.06,nr:0,  no:0},      // 役物落下（ジャンボたい焼きが落ちてくる）
  odd:    {win:.03,sp:0,  nr:0,  no:0},      // 違和感（保留がほんの少し大きい）。当たり確定
};
// r = PB.lotto の結果に演出をのせる
function plan(r,rnd=Math.random){
  const k=kind(r);
  const hold=pick(T.hold[k],rnd());
  let change=pick(T.change[k],rnd()); if(change<=hold) change=0; // 今より上の色にしか変わらない
  const o={hold,change,step:pick(STEP[k],rnd())+1,mure:rnd()<P.mure[k],drop:rnd()<P.drop[k],odd:rnd()<P.odd[k],serif:-1,button:-1};
  if(r.reach!=='none') o.serif=pick(T.serif[k],rnd());
  if(r.reach==='super') o.button=pick(T.button[k],rnd());
  return o;
}
// 一番強く出た色（画面の「熱さ」に使う）
function heat(o){ return Math.max(o.hold,o.change,o.serif,o.button,o.step>=5?4:o.step>=4?3:0,o.drop?4:0); }
const api={COLORS,T,STEP,P,plan,heat,kind};
if(typeof module!=='undefined') module.exports=api; else root.FV=api;
})(this);
