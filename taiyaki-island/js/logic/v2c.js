/* たい焼きアイランド カジノ20卓（統合仕様書2.3 第07章）の数字ときまり。画面を持たない。node でテストする。
   払出はどれも「10枚（100あんこ）投入あたりの元手込み枚数」pay10 で持ち、あんこは 掛け金×pay10÷10。
   C05 ブラックジャック・C06 ポーカー・C07 バカラは、ルールが同じ既存の BJ・PK・BC を使う。 */
(function(root){
const R=Math.random;
const ri=(n,rnd=R)=>Math.floor(rnd()*n);
const die=(rnd=R)=>1+ri(6,rnd);
// 毎回新しい52枚から1枚。s 0〜3（0・1 が赤）、r 1〜13
const card=(rnd=R)=>({s:ri(4,rnd),r:1+ri(13,rnd)});
const red=c=>c.s<2;
const sum=a=>a.reduce((x,y)=>x+y,0);
const triple=d=>d.every(v=>v===d[0]);
function pickK(n,k,rnd=R){ const a=Array.from({length:n},(_,i)=>i); for(let i=n-1;i>0;i--){ const j=ri(i+1,rnd); [a[i],a[j]]=[a[j],a[i]]; } return a.slice(0,k); }

/* 標準の19卓のうち、1回で決まる14卓。cap は上限枚数、rows は表示用の [名前, 分子, 分母, pay10]。
   picks は予想の候補（null は予想なし）。ext は延長の種類 */
const T={
  C01:{name:'赤黒サロン',cap:50,sec:6,ext:'card',picks:['r','k'],
    draw:rnd=>card(rnd), pay10:(p,c)=>(red(c)?'r':'k')===p?19:0, rows:()=>[['選んだ色',26,52,19]]},
  C02:{name:'ロイヤルスート',cap:100,sec:7,ext:'card',picks:[0,1,2,3],
    draw:rnd=>card(rnd), pay10:(p,c)=>c.s===p?38:0, rows:()=>[['マーク一致',13,52,38]]},
  C03:{name:'絵札の晩餐',cap:100,sec:8,ext:'card',picks:[0,1,2,3,4],
    draw:rnd=>card(rnd), pay10:(p,c)=>c.r>=11?42:0, rows:()=>[['J・Q・K',12,52,42]]},
  C10:{name:'十二宮ホイール',cap:200,sec:10,ext:'wheel',picks:[0,1,2],
    draw:rnd=>ri(37,rnd), pay10:(p,n)=>n>0&&Math.floor((n-1)/12)===p?30:0, rows:()=>[['指定の12区画',12,37,30]]},
  C11:{name:'隣人のリング',cap:100,sec:10,ext:'wheel',picks:Array.from({length:37},(_,i)=>i),
    draw:rnd=>ri(37,rnd), pay10:(c,n)=>near(c,n)?72:0, rows:()=>[['中心と左右2つずつ',5,37,72]]},
  C12:{name:'ダブルセブン',cap:200,sec:8,ext:'dice',picks:null,
    draw:rnd=>[die(rnd),die(rnd)], pay10:(p,d)=>sum(d)===7?57:0, rows:()=>[['合計7',6,36,57]]},
  C13:{name:'大小の門',cap:100,sec:10,ext:'dice',picks:['s','b'],
    draw:rnd=>[die(rnd),die(rnd),die(rnd)], pay10:(p,d)=>!triple(d)&&(p==='s'?sum(d)<=10:sum(d)>=11)?20:0, rows:()=>[['範囲内（ゾロ目は外れ）',105,216,20]]},
  C14:{name:'三つ星ダイス',cap:50,sec:12,ext:'dice',picks:null,
    draw:rnd=>[die(rnd),die(rnd),die(rnd)], pay10:(p,d)=>triple(d)?345:0, rows:()=>[['全部同じ目',6,216,345]]},
  C15:{name:'黄金の階段',cap:100,sec:10,ext:'dice',picks:null,
    draw:rnd=>[die(rnd),die(rnd)], pay10:(p,d)=>Math.abs(d[0]-d[1])===1?35:0, rows:()=>[['続いた2つの数',10,36,35]]},
  C16:{name:'ナンバーコール',cap:100,sec:10,ext:'dice',picks:[1,2,3,4,5,6],
    draw:rnd=>[die(rnd),die(rnd),die(rnd)], pay10:(p,d)=>[0,19,38,57][d.filter(v=>v===p).length], rows:()=>[['1個一致',75,216,19],['2個一致',15,216,38],['3個一致',1,216,57]]},
  C17:{name:'真夜中のコイン',cap:100,sec:8,ext:'coin',picks:null,
    draw:rnd=>[0,0,0,0].map(()=>ri(2,rnd)), pay10:(p,c)=>c.every(v=>v===c[0])?76:0, rows:()=>[['4枚とも表か裏',2,16,76]]},
  // 10人の仮面のうち金は3人。p は招いた2人の位置、結果は金の3人の位置
  C18:{name:'仮面舞踏会',cap:200,sec:12,ext:'coin',picks:'two',
    draw:rnd=>pickK(10,3,rnd), pay10:(p,g)=>[0,10,74][p.filter(i=>g.includes(i)).length], rows:()=>[['金2人',3,45,74],['金1人',21,45,10]]},
  // 1〜10から3つ。結果は抽選した3つ
  C19:{name:'宝石ビンゴ',cap:100,sec:15,ext:'coin',picks:'three',
    draw:rnd=>pickK(10,3,rnd).map(v=>v+1), pay10:(p,b)=>({3:300,2:40})[p.filter(v=>b.includes(v)).length]||0, rows:()=>[['3つ一致',1,120,300],['ちょうど2つ一致',21,120,40]]},
  // 00〜99。十の位か一の位の片方だけ一致で20枚
  C20:{name:'王冠の金庫',cap:500,sec:14,ext:'coin',picks:'code',
    draw:rnd=>ri(100,rnd), pay10:(p,n)=>p===n?600:((p/10|0)===(n/10|0))!==(p%10===n%10)?20:0, rows:()=>[['完全一致',1,100,600],['片方の桁だけ一致',18,100,20]]},
};
// C11 数字順の円盤で、中心から左右2つ以内（0と36はつながる）
function near(c,n){ const d=Math.abs(n-c); return Math.min(d,37-d)<=2; }
const payOf=(bet,pay10)=>Math.floor(bet*pay10/10);

/* 勝ち分だけで延長：種類ごとの1回の抽選。どれも当たりは1/2 */
const EXT={
  card:{labels:['赤','黒'],draw:rnd=>card(rnd),win:(v,c)=>(red(c)?0:1)===v},
  wheel:{labels:['奇数','偶数'],draw:rnd=>1+ri(36,rnd),win:(v,n)=>(n%2===1?0:1)===v},
  dice:{labels:['1〜3','4〜6'],draw:rnd=>die(rnd),win:(v,d)=>(d<=3?0:1)===v},
  coin:{labels:['表','裏'],draw:rnd=>ri(2,rnd),win:(v,c)=>c===v},
};
function extend(bet,payout,win){ const net=payout-bet; if(net<=0) return payout; return win?bet+net*2:bet; }
// 延長を含む最大の総払出（上限いっぱいで一番大きい賞のとき）
function maxWithExt(capAnko,pay10){ const p=payOf(capAnko,pay10); return extend(capAnko,p,true); }

/* ===== C04 ハイ＆ロー ===== */
const HL={MAXW:10,EDGE:.99,LIMIT:100,
  n(base,dir){ return dir>0?13-base:base-1; },
  // 成功したときの仮払出（丸めない）
  next(cur,base,dir){ const n=this.n(base,dir); return n>0?cur*this.EDGE*12/n:0; },
  // その方向を選べるか。first は最初の掛け金
  can(cur,base,dir,first){ const n=this.n(base,dir); return n>0&&this.next(cur,base,dir)<=first*this.LIMIT; },
  // 基準札。1と13は片側しかないので引き直す
  base(rnd=R){ let b; do{ b=1+ri(13,rnd); }while(b===1||b===13); return b; },
  // 次の札。同じ数は引き直し
  draw(base,rnd=R){ let v; do{ v=1+ri(13,rnd); }while(v===base); return v; },
  hit(base,v,dir){ return dir>0?v>base:v<base; },
};

/* ===== C08 大将のチンチロ ===== */
// 役の強さ。111=100、ほかのゾロ目=90+目、456=80、ペアの残り=10+目、役なし=0、123=-1
function ccRank(d){ const [x,y,z]=[...d].sort((a,b)=>a-b);
  if(x===z) return x===1?100:90+x;
  if(x===4&&y===5&&z===6) return 80;
  if(x===1&&y===2&&z===3) return -1;
  if(x===y) return 10+z; if(y===z) return 10+x;
  return 0; }
function ccName(r){ if(r===100) return 'ピンゾロ'; if(r>90) return `${r-90}のゾロ目`; if(r===80) return 'シゴロ'; if(r>10) return `${r-10}の目`; if(r===-1) return 'ヒフミ'; return '目なし'; }
// 役が出るまで最大3投。tries は投げた目の列
function ccSet(rnd=R){ const tries=[]; for(let i=0;i<3;i++){ const d=[die(rnd),die(rnd),die(rnd)]; tries.push(d); if(ccRank(d)!==0) break; } return {tries,rank:ccRank(tries[tries.length-1])}; }
// 子から見た pay10。勝ち19、同格10、負け0
function ccPay10(me,boss){ return me>boss?19:me===boss?10:0; }

/* ===== C06 ポーカーの役の名前（PK.PAY の順） ===== */
const PKNAME=['ロイヤル','ストレートフラッシュ','フォーカード','フルハウス','フラッシュ','ストレート','スリーカード','ツーペア','Jより上のペア'];

const api={card,red,die,sum,triple,pickK,T,near,payOf,EXT,extend,maxWithExt,HL,ccRank,ccName,ccSet,ccPay10,PKNAME};
if(typeof module!=='undefined') module.exports=api; else root.V2C=api;
})(this);
