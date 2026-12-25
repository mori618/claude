/* G01・G02 あそび場（12-25 森さん「あんこ0で遊べる台をついか」）
   公開中のたい焼きならべ・たい焼きランの島用コピー（mg/ の中）を台の画面で遊ぶ。あんこを入れずに始められ、
   遊んで取ったあんこを終わったときに手持ちに足す。コピーからは parent.TI_mg を呼ぶ。 */
'use strict';
(()=>{
  let cur=null; // 開いている台 {id,st,frame,busy,t0}
  window.TI_mg={
    sound(){ return !!Snd.on; },
    // 遊びはじめ。入れるあんこは0。精算待ちにしておき、途中で閉じられても取った分は次に開いたとき手持ちに入る
    busy(id,on){ if(!cur||cur.id!==id||!on||cur.busy) return; if(!TI.begin(id,0)) return; cur.busy=true; cur.t0=Date.now(); },
    progress(id,anko){ if(!cur||cur.id!==id||!cur.busy||TI.S.pend?.id!==id) return; TI.S.pend.res={pay:Math.max(0,Math.floor(+anko||0))}; TI.save(); },
    // 遊び終わり。1回の遊びにつき1回だけ受けつける
    end(id,anko){
      if(!cur||cur.id!==id||!cur.busy) return;
      const c=cur, n=Math.max(0,Math.floor(+anko||0));
      c.busy=false;
      TI.finish(id,0,n,{sec:Math.round((Date.now()-c.t0)/1000)});
      TI.result(c.st,{pay:n,again:()=>{ if(cur===c) c.frame.contentWindow?.TI_again?.(); }});
    },
  };
  for(const [id,no,name,dir,img,sec] of [['G01','G01','たい焼きならべ','match','t04',0],['G02','G02','たい焼きラン','run','t37',0]]){
    TI.add({id,no,area:'G',name,img,sec,kind:'skill',prices:[],maxPay:'変動',desc:'公開中のゲームの島用コピー。取ったあんこがもらえる',
      mount(st){ const f=h(`<iframe src="mg/${dir}/index.html" title="${name}" allow="autoplay"></iframe>`); st.appendChild(f); cur={id,st,frame:f,busy:false,t0:0}; },
      unmount(){ cur=null; },
      busy(){ return !!cur&&cur.id===id&&cur.busy; },
    });
  }
})();
