/* サイトでは /games/<id>/play/ に置かれるので、そのときは ../../<id>/play/ を開く
   無印と2は、今あるページをそのまま島の中で遊ぶ（あんこはそれぞれのスロットのもの） */
for(const [id,name,dir] of [['slot1','たい焼きスロット','taiyaki-slot'],['slot2','たい焼きスロット2','taiyaki-slot2']]){
  TI.add({id,area:'slot',name,
    mount(st){ const src=/\/play\/?$/.test(location.pathname.replace(/index\.html$/,''))?`../../${dir}/play/`:`../${dir}/index.html`; st.appendChild(h(`<iframe src="${src}" title="${name}" allow="autoplay"></iframe>`)); },
  });
}
