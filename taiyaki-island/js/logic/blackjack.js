/* ブラックジャックのルール（画面なし）。ブラウザでは window.BJ、node では module.exports
   ディーラーは17以上で止まる。ブラックジャックは x2.5、勝ち x2、引き分けは戻る。ダブルは最初の2枚だけ。
   suggest は基本戦略（スプリットなし版）で、画面の「おすすめ」に使う */
(function(root){
const val=c=>Math.min(10,c.r);
function total(hd){ let t=0,a=0; for(const c of hd){ const v=val(c); t+=v===1?11:v; if(v===1) a++; } while(t>21&&a){ t-=10; a--; } return t; }
function soft(hd){ let t=0,a=0; for(const c of hd){ const v=val(c); t+=v===1?11:v; if(v===1) a++; } while(t>21&&a){ t-=10; a--; } return a>0; }
const isBJ=hd=>hd.length===2&&total(hd)===21;
const dealerHits=hd=>total(hd)<17;
// 結果：戻ってくる倍率（BETの何倍か。ダブルのときは倍にしたBETに対して）
function settle(ph,dh){ const pt=total(ph), dt=total(dh), pb=isBJ(ph), db=isBJ(dh);
  if(pt>21) return {mult:0,id:'bust'};
  if(pb&&!db) return {mult:2.5,id:'bj'};
  if(db&&!pb) return {mult:0,id:'dbj'};
  if(pb&&db) return {mult:1,id:'push'};
  if(dt>21) return {mult:2,id:'dbust'};
  if(pt>dt) return {mult:2,id:'win'};
  if(pt===dt) return {mult:1,id:'push'};
  return {mult:0,id:'lose'}; }
// 基本戦略。up=ディーラーの見えているカード、canDbl=ダブルできるか
function suggest(ph,up,canDbl){ const t=total(ph), s=soft(ph), u=val(up)===1?11:val(up);
  if(s){ if(t>=19) return 'stand';
    if(t===18) return u<=6&&u>=3&&canDbl?'dbl':(u>=9?'hit':'stand');
    const dblFrom={13:5,14:5,15:4,16:4,17:3}[t]; if(canDbl&&dblFrom&&u>=dblFrom&&u<=6) return 'dbl'; return 'hit'; }
  if(t>=17) return 'stand';
  if(t>=13) return u<=6?'stand':'hit';
  if(t===12) return u>=4&&u<=6?'stand':'hit';
  if(t===11) return canDbl?'dbl':'hit';
  if(t===10) return canDbl&&u<=9?'dbl':'hit';
  if(t===9) return canDbl&&u>=3&&u<=6?'dbl':'hit';
  return 'hit'; }
// ディーラーの最初の見えているカードで、ディーラーのバストしやすさを言う（セリフ用）
const weakUp=up=>{ const v=val(up); return v>=2&&v<=6; };
const api={val,total,soft,isBJ,dealerHits,settle,suggest,weakUp};
if(typeof module!=='undefined') module.exports=api; else root.BJ=api;
})(this);
