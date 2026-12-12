/* 無印と2の島専用版（slot1/ slot2/）。公開中の無印・2とは別のコピーで、あんこだけ島と共通 */
for(const [id,name,dir] of [['slot1','たい焼きスロット','slot1'],['slot2','たい焼きスロット2','slot2']]){
  TI.add({id,area:'slot',name,
    mount(st){ st.appendChild(h(`<iframe src="${dir}/index.html" title="${name}" allow="autoplay"></iframe>`)); },
  });
}
