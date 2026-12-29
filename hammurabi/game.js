(function () {
  'use strict';
  const VERSION = '0.1.0';
  const { T, rnd, G1, G2, G3, Mind, TYPES } = HR, { icon, back, heart, face } = ART;
  const $ = (q, e = document) => e.querySelector(q), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const ALL = [0, 1, 2], ME = 0, CPU = 1;
  const tab = (t, cls = '') => `<div class="tab ${cls}">${t < 0 ? back : icon(t)}</div>`;
  const hearts = (n) => `<div class="pw">${heart.repeat(n)}</div>`;
  /* 決まりの表の1行: 攻めた物・守った物・起きること。o.say = 言った言葉、o.g = うらみのある物 */
  const line = (a, d, shout, text, o = {}) => `<li><div class="ex">${o.g ? '<small>うらみ</small>' : o.say != null ? `<small>${T[o.say]}！</small>` : ''}${tab(a)}</div><div class="ex">${tab(d)}</div><div><b class="dg">${shout}</b><span>${text}</span></div></li>`;
  const MODES = {
    shikaeshi: { G: G1, name: '仕返し', lead: 'やられた物でやり返すと3倍', rule: () => ({
      top: '交代で攻めます。<wbr>守りと違う物なら当たり、<wbr>当てられた物に<b>うらみ</b>がつきます。',
      ex: [line(0, 1, '当たり', '守った側が1へる'), line(0, 1, 'ハンムラビ！', '守った側が3へる', { g: 1 }), line(0, 0, 'ビラはんむ！', '攻めた側が1へる'), line(0, 0, 'ビラはんむ！', 'うらみが消える', { g: 1 })] }) },
    nokorifuda: { G: G2, name: '残り札', lead: '相手の残りの札を見て読む', rule: () => ({
      top: '目3枚、歯2枚、毒1枚を持ち、<wbr>交代で攻めます。<wbr>へる数は、攻めた札で<wbr>決まります。',
      ex: [line(2, 2, 'ハンムラビ！', '攻めた側がへる'), line(2, 0, 'ビラはんむ！', '守った側がへる')],
      end: ALL.map((t) => `<div>${tab(t)}${hearts(G2.DMG[t])}</div>`).join('') }) },
    uso: { G: G3, name: 'うそ宣言', lead: '相手の言葉を信じるか、疑うか', rule: () => ({
      top: '手札は5枚ずつです。<wbr>攻める側は札をふせて、<wbr>何の札かを言います。<wbr>うそでもかまいません。',
      ex: [line(0, 0, 'ハンムラビ！', '攻めた側が1へる', { say: 0 }), line(1, 1, 'ハンムラビ！', 'うそがばれて2へる', { say: 0 }), line(1, 0, 'ビラはんむ！', '守った側が1へる', { say: 0 }), line(0, 1, 'ビラはんむ！', '本当を疑って2へる', { say: 0 })] }) },
  };
  let mode = null, G, s, cpu, run = 0, playing = false, wound, log;

  document.querySelectorAll('.ver').forEach((e) => { e.textContent = 'バージョン ' + VERSION; });
  $('#trio').innerHTML = ALL.map((t) => `<div class="tab">${icon(t)}</div>`).join('');
  $('#list').innerHTML = Object.entries(MODES).map(([k, m]) => `<li><button data-go="${k}"><div><b>${m.name}</b><span>${m.lead}</span></div><svg viewBox="0 0 12 20"><path d="M2 2l8 8-8 8"/></svg></button></li>`).join('');
  const show = (id) => document.querySelectorAll('.page').forEach((p) => p.classList.toggle('on', p.id === id));

  /* 画面の行き来は URL の # に置く（スマホの「戻る」でえらぶ画面に戻れる） */
  function route() {
    const k = location.hash.slice(1); mode = MODES[k] ? k : null;
    run++; playing = false;
    if (mode) rule(); else show('home');
  }
  function rule() {
    const m = MODES[mode]; $('#rule h2').textContent = m.name; const r = m.rule(); $('#rule .top').innerHTML = r.top; $('#rule ol').innerHTML = '<li class="hd"><span>攻め</span><span>守り</span></li>' + r.ex.join(''); $('#rule .pws').innerHTML = r.end || '';
    $('#rule .main').textContent = playing ? '続ける' : 'はじめる'; show('rule');
  }
  const home = () => { location.hash = ''; };
  $('#list').onclick = (e) => { const b = e.target.closest('[data-go]'); if (b) location.hash = b.dataset.go; };
  $('#rule .main').onclick = () => (playing ? show('play') : begin());
  $('#rule .sub').onclick = home; $('#back').onclick = home; $('#help').onclick = rule; $('#end .sub').onclick = home; $('#end .main').onclick = () => begin();

  /* ---- 表示 ---- */
  const row = (h, max) => ALL.map((t) => `<div class="grp">${Array.from({ length: max[t] }, (_, i) => tab(t, i < h[t] ? '' : 'gone')).join('')}</div>`).join('');
  function status() {
    for (const p of [ME, CPU]) {
      $('#hp' + p).innerHTML = Array.from({ length: G.HP }, (_, i) => heart.replace('<svg', `<svg class="${i < s.hp[p] ? '' : 'no'}"`)).join('') + '<em class="dg"></em>';
      $('#f' + p).innerHTML = face(p, G === G1 ? s.g[p] : wound[p]);
      let h = '';
      if (G === G1) { const g = ALL.filter((t) => s.g[p][t]); h = g.length ? 'うらみ' + g.map((t) => tab(t)).join('') : ''; }
      if (G === G2) h = row(s.h[p], G2.HAND);
      if (G === G3 && p === CPU) { const l = log.filter((x) => x.att === CPU).slice(-3); h = l.length ? '言葉と中身' + l.map((x) => `<div class="grp">${tab(x.say)}${tab(x.a, x.a !== x.say ? 'lie' : '')}</div>`).join('') : ''; }
      if (G === G3 && p === ME) h = '出た札' + ALL.map((t) => `<div class="grp">${tab(t)}<span>${s.seen[t]}/4</span></div>`).join('');
      $('#i' + p).innerHTML = h;
    }
  }
  function slots(c = [null, null], flip) { // c[p]: null = まだ, -1 = 伏せた札, 0〜2
    for (const p of [ME, CPU]) {
      const e = $('#s' + p), att = s.att === p; e.className = 'slot ' + (att ? 'att' : '');
      const top = G === G3 && att && s.say != null ? `<div class="say dg">${T[s.say]}！</div>` : `<div class="role">${att ? '攻め' : '守り'}</div>`; // 宣言したら、印のかわりに言葉を出す
      e.innerHTML = `<div class="top">${top}</div><div class="tab card ${c[p] === null ? 'empty' : ''} ${flip ? 'flip' : ''}">${c[p] === null ? '' : c[p] < 0 ? back : icon(c[p])}</div><div class="name">${p === ME ? 'あなた' : '相手'}</div>`;
    }
  }
  /* 札を1つ選んでもらう */
  function choose(html, ask, att, cls = '') {
    $('#ask').className = att ? 'att' : ''; $('#ask').innerHTML = ask; const b = $('#btns'); b.className = 'btns ' + cls; b.innerHTML = html;
    return new Promise((r) => {
      const tap = (e) => { const x = e.target.closest('[data-t]'); if (!x || x.disabled) return; b.onclick = $('#ask').onclick = null; b.classList.add('wait'); x.classList.add('pick'); r(+x.dataset.t); };
      b.onclick = $('#ask').onclick = tap;
    });
  }
  function cards(att) {
    return ALL.map((t) => {
      const n = s.h ? s.h[ME][t] : 1; let sub = '';
      if (G === G1) sub = att ? hearts(s.g[ME][t] ? G1.BACK : 1) : ''; if (G === G2) sub = hearts(G2.DMG[t]);
      return `<button class="tab" data-t="${t}" ${n ? '' : 'disabled'}>${icon(t)}<span>${T[t]}${s.h ? ` ${n}枚` : ''}</span>${sub}</button>`;
    }).join('');
  }

  /* ---- 1戦 ---- */
  async function begin() {
    const id = ++run, on = () => id === run; playing = true; G = MODES[mode].G; $('#end').classList.remove('on');
    $('#play h2').textContent = MODES[mode].name; $('#shout').className = 'dg'; $('#btns').innerHTML = '';
    const k = Object.keys(TYPES); cpu = Mind(TYPES[k[rnd(k.length)]]);
    s = G.start(); s.att = rnd(2); wound = [[0, 0, 0], [0, 0, 0]]; log = []; show('play');
    while (s.over < 0) {
      const att = s.att === ME; s.say = null; wound = [[0, 0, 0], [0, 0, 0]]; status(); slots();
      let mine, his, a, d;
      if (G === G3) {
        if (att) {
          for (;;) { // 札を選び、言葉を選ぶ。「札をえらび直す」で戻れる
            mine = await choose(cards(true), '<i>攻める番</i>ふせる札', true); if (!on()) return;
            slots([-1, null]);
            const w = await choose(ALL.map((t) => `<button class="tab dg" data-t="${t}">${T[t]}！<small>${t === mine ? '本当' : 'うそ'}</small></button>`).join(''), `<i>攻める番</i>ふせた札は${T[mine]}<button data-t="-1">選び直す</button>`, true, 'words');
            if (!on()) return; if (w < 0) { slots(); continue; } s.say = w; break;
          }
          his = cpu.answer(s, s.say); slots([-1, null]); await wait(500);
        } else {
          const b = cpu.bluff(s); his = b.a; await wait(350); if (!on()) return; s.say = b.say; slots([null, -1]);
          mine = await choose(cards(false), '<i>守る番</i>出す札', false);
        }
      } else {
        his = att ? cpu.guard(G, s) : cpu.attack(G, s); // 相手は、あなたが選ぶ前に決めている
        slots([null, -1]); mine = await choose(cards(att), att ? '<i>攻める番</i>' : '<i>守る番</i>', att);
      }
      if (!on()) return;
      a = att ? mine : his; d = att ? his : mine;
      slots([-1, -1]); await wait(320); if (!on()) return;
      slots([mine, his], true); await wait(420); if (!on()) return;
      if (G === G3) cpu.seen3(s.att, CPU, a, s.say, d); else cpu.seen(G, s, a, d, CPU);
      const seen = s.seen && s.seen.map((n, t) => n + (t === a) + (t === d));
      const say = s.say, was = s.att, r = G === G3 ? G.play(s, a, say, d) : G.play(s, a, d); log.push({ att: was, a, say, d });
      const now = s.att; s.att = was; s.say = say; // 見せているあいだは、攻めと守りの印を変えない
      if (G !== G1 && r.power) wound[r.who][a] = 1;
      if (r.dealt) { const next = { h: s.h, seen: s.seen }; s.h = [[0, 0, 0], [0, 0, 0]]; s.seen = seen; status(); Object.assign(s, next); } else status(); // 配り直しは、結果を見せたあとで出す
      if (r.power) { $('#f' + r.who).classList.add('hurt'); const m = $('#hp' + r.who + ' em'); m.textContent = '-' + r.power; m.classList.add('on'); }
      const sh = $('#shout'); sh.textContent = { win: 'ハンムラビ！', lose: 'ビラはんむ！' }[r.shout] || ''; sh.className = 'dg ' + (r.shout ? r.shout + ' on' : '');
      await wait(r.shout ? 1500 : 1100); if (!on()) return;
      sh.className = 'dg'; $('#f' + r.who).classList.remove('hurt'); s.att = now; s.say = null;
      if (r.dealt && s.over < 0) { wound = [[0, 0, 0], [0, 0, 0]]; status(); slots(); $('#btns').innerHTML = ''; $('#ask').innerHTML = '配り直し'; await wait(900); if (!on()) return; }
    }
    playing = false; const won = s.over === ME, e = $('#end'); e.className = won ? 'on' : 'on lost'; $('.big', e).textContent = won ? '勝ち' : '負け'; $('.face', e).innerHTML = face(won ? CPU : ME, [1, 1, 1]);
  }
  addEventListener('hashchange', route); route();
  setTimeout(() => G1.eq(G1.start()), 50); // 仕返しの見込みの表を先に作っておく
})();
