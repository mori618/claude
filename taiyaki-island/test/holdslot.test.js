const HS=require('../js/logic/holdslot.js'), A=require('assert');
const e=a=>HS.evalHand(a).id;
A.equal(e(['basic','basic','basic','basic','basic']),'five');
A.equal(e(['wild','wild','wild','wild','wild']),'five_wild');
A.equal(e(['love','love','wild','love','love']),'five_love');
A.equal(e(['tea','tea','tea','wild','pon']),'four');
A.equal(e(['tea','tea','tea','pon','pon']),'full');
A.equal(e(['tea','tea','wild','pon','pon']),'full');
A.equal(e(['tea','tea','smile','pon','pon']),'two');
A.equal(e(['tea','walk','smile','pon','heart']),'none');
A.deepEqual(HS.suggest(['tea','tea','wild','pon','heart']),[true,true,true,false,false]);
A.equal(HS.isReach(['tea','tea','tea','tea','x'],4),true);
A.equal(HS.isReach(['tea','pon','smile','walk','x'],4),false);
A.deepEqual(HS.nextHeat(HS.HEAT_MAX-1,0,false),{heat:0,hot:5,start:true});
A.deepEqual(HS.nextHeat(3,0,true),{heat:3,hot:0,start:false});
// 戻り率：おすすめのホールドで遊び続けたとき
function sim(N){ let heat=0,hot=0,out=0,hotGames=0; const pn=HS.picker(false),ph=HS.picker(true), cnt={};
  for(let n=0;n<N;n++){ const p=hot>0?ph:pn; if(hot>0) hotGames++;
    let g=Array.from({length:5},p); const hd=HS.suggest(g); g=g.map((s,i)=>hd[i]?s:p());
    const r=HS.evalHand(g); out+=r.mult; cnt[r.id]=(cnt[r.id]||0)+1;
    ({heat,hot}=HS.nextHeat(heat,hot,r.mult>0)); }
  return {rtp:out/N,hotShare:hotGames/N,cnt}; }
const s=sim(1e6);
console.log('戻り率',(s.rtp*100).toFixed(1)+'%','アツアツ中の割合',(s.hotShare*100).toFixed(1)+'%');
console.log(Object.entries(s.cnt).map(([k,v])=>k+' '+(v/1e4).toFixed(2)+'%').join(' / '));
A.ok(s.rtp>.94&&s.rtp<.99,'戻り率が目安から外れている');
console.log('ok');
