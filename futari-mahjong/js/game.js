// 画面。自分は 0、相手は 1
(function () {
'use strict';
const VERSION = '0.1.0';
const R = Rules, $ = id => document.getElementById(id), T = Tiles.svg, ME = 0, OP = 1;
const SPEED = window.__fast ? .02 : 1, wait = ms => new Promise(r => setTimeout(r, ms * SPEED));
let G = null, ai = null, sel = null, mode = '', noCall = false, busy = false, from = 'home', run = 0;
const num = n => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('ja-JP'), pt = n => num(n) + '点';
function show(id) { for (const p of document.querySelectorAll('.page')) p.classList.toggle('on', p.id === id); }

// ---- 描く
const drawnIx = q => q.hand.length;
function handList() { const q = G.pl[ME]; return q.hand.concat(q.drawn != null ? [q.drawn] : []); }
function meldHTML(m, hidden) {
  if (m.k === 'ankan') return `<div>${T('b')}${T(m.t)}${T(m.t)}${T('b')}</div>`;
  return `<div>${m.tiles.map(t => T(t)).join('')}</div>`;
}
function riverHTML(q, hot) { return q.river.map((x, i) => T(x.t, [x.r ? 'rot' : '', x.called ? 'gone' : x.tg ? 'tg' : '', hot && i === q.river.length - 1 ? 'hot' : ''].join(' '))).join(''); }
function render() {
  const me = G.pl[ME], op = G.pl[OP], res = G.result, pd = G.pending, claim = pd && pd.type === 'claim' && pd.p === ME && !busy;
  $('oname').textContent = '相手' + (G.dealer === OP ? '（親）' : ''); $('mname').textContent = '自分' + (G.dealer === ME ? '（親）' : '');
  $('opt').textContent = pt(G.score[OP]); $('mpt').textContent = pt(G.score[ME]);
  $('orch').hidden = !op.riichi; $('mrch').hidden = !me.riichi; $('nc').hidden = !!me.riichi;
  const oh = op.hand.concat(op.drawn != null ? [op.drawn] : []).concat(res && res.type === 'ron' && res.p === OP ? [res.t] : []);
  $('ohand').innerHTML = `<div class="${res ? 'open' : ''}">${oh.map(t => T(res ? t : 'b')).join('')}</div><div class="melds">${op.melds.map(m => meldHTML(m)).join('')}</div>`;
  $('oriver').innerHTML = riverHTML(op, claim || (res && res.type === 'ron' && res.p === ME)); $('mriver').innerHTML = riverHTML(me, res && res.type === 'ron' && res.p === OP);
  $('round').textContent = G.roundName + (G.honba ? ` ${G.honba}本場` : ''); $('dora').innerHTML = 'ドラ' + G.doraInd.map(t => T(R.doraOf(t))).join(''); $('left').textContent = '残り' + G.left;
  renderHand(); renderAct();
}
function legal() { const o = pendingMine() ? G.options(ME) : {}; return mode === 'riichi' ? o.riichi || [] : o.discards || []; }
const pendingMine = () => G && !G.result && !busy && G.pending && G.pending.p === ME;
function renderHand() {
  const me = G.pl[ME], L = handList(), myTurn = pendingMine() && G.pending.type === 'turn', ok = myTurn ? legal() : null, o = myTurn ? G.options(ME) : {};
  let s = ''; L.forEach((t, i) => {
    const row = i < 7 ? 0 : 1, col = i < 7 ? i : i - 7, dr = me.drawn != null && i === drawnIx(me);
    const no = ok && (!ok.includes(t) || (o.onlyDrawn && !dr));
    s += `<button data-i="${i}" class="${sel === i ? 'sel' : ''} ${no ? 'no' : ''}" style="left:calc(${col * 50 + (dr ? 12 : 0)}*var(--u));top:calc(${row * 69 + 1}*var(--u))">${T(t)}</button>`;
  });
  s += `<div class="melds">${me.melds.map(m => meldHTML(m)).join('')}</div>`; $('hand').innerHTML = s;
  // 待ち
  let w = [], fur = false; if (!G.result) { if (me.drawn == null) { w = G.waits(ME); fur = w.length && G.furiten(ME); } else if (sel != null && ok && ok.includes(L[sel])) { const c = R.count(L); c[L[sel]]--; w = R.waits(c, me.melds); fur = w.some(t => t === L[sel] || me.river.some(x => x.t === t)); } }
  $('wait').innerHTML = w.length ? (fur ? 'フリテン' : '待ち') + w.slice(0, 5).map(t => T(t)).join('') + (w.length > 5 ? '…' : '') : '';
}
const btn = (a, label, main) => `<button class="${main ? 'main' : 'sub'}" data-a="${a}">${label}</button>`;
function renderAct() {
  const A = $('act'); if (!pendingMine()) { A.innerHTML = ''; return; }
  const o = G.options(ME), L = handList(); let s = '';
  if (mode === 'chi') { A.innerHTML = o.chi.map(c => `<button class="sub" data-a="chi" data-lo="${c.lo}"><span class="pick">${[c.lo, c.lo + 1, c.lo + 2].map(t => T(t)).join('')}</span></button>`).join('') + btn('cancel', 'もどる'); return; }
  if (mode === 'kan') { A.innerHTML = o.kan.map(k => `<button class="sub" data-a="kan" data-t="${k.t}"><span class="pick">${T(k.t)}</span></button>`).join('') + btn('cancel', 'もどる'); return; }
  if (G.pending.type === 'claim') {
    if (o.ron) s += btn('ron', 'ロン', true); if (o.pon) s += btn('pon', 'ポン'); if (o.minkan) s += btn('minkan', 'カン'); if (o.chi) s += btn('chi', 'チー'); s += btn('pass', '見送る');
  } else if (mode === 'riichi') s = btn('cancel', 'やめる') + `<button class="main" style="flex:2" data-a="cut" ${sel == null ? 'disabled' : ''}>${sel == null ? '切る牌を選ぶ' : R.tileName(L[sel]) + 'でリーチ'}</button>`;
  else {
    if (o.tsumo) s += btn('tsumo', 'ツモ', true); if (o.riichi) s += btn('riichi', 'リーチ'); if (o.kan) s += btn('kan', 'カン');
    const many = [o.tsumo, o.riichi, o.kan].filter(Boolean).length; s += `<button class="${o.tsumo ? 'sub' : 'main'}" style="flex:${many ? 1.6 : 1}" data-a="cut" ${sel == null ? 'disabled' : ''}>${sel == null ? '切る牌を選ぶ' : R.tileName(L[sel]) + 'を切る'}</button>`;
  }
  A.innerHTML = s;
}
function call(p, s) { const e = document.createElement('div'); e.className = 'call ' + (p === ME ? 'm' : 'o'); e.textContent = s; $('play').appendChild(e); setTimeout(() => e.remove(), 850); return wait(650); }

// ---- 進める
async function step(p, a) {
  const names = { ron: 'ロン', tsumo: 'ツモ', pon: 'ポン', chi: 'チー', minkan: 'カン', kan: 'カン', riichi: 'リーチ' };
  sel = null; mode = ''; busy = true; const my = run;
  G.act(p, a); render(); if (names[a.a]) { await call(p, names[a.a]); if (my !== run) return; }
  loop();
}
async function loop() {
  const my = run; busy = true;
  while (true) {
    if (G.result) { render(); await wait(500); if (my !== run) return; busy = false; return result(); }
    const pd = G.pending;
    if (pd.p === OP) {
      render(); await wait(pd.type === 'turn' ? 520 : 260); if (my !== run) return;
      return step(OP, ai.decide(G, OP));
    }
    const o = G.options(ME);
    if (pd.type === 'claim' && noCall && !o.ron) { G.act(ME, { a: 'pass' }); continue; }
    if (pd.type === 'turn' && o.onlyDrawn && !o.tsumo && !o.kan) { render(); await wait(480); if (my !== run) return; return step(ME, { a: 'discard', t: G.pl[ME].drawn, drawn: true }); }
    busy = false; if (o.onlyDrawn) sel = drawnIx(G.pl[ME]); render(); return;
  }
}
function cut() {
  if (sel == null) return; const L = handList(), t = L[sel], q = G.pl[ME], dr = q.drawn != null && sel === drawnIx(q);
  if (!legal().includes(t)) return; step(ME, { a: mode === 'riichi' ? 'riichi' : 'discard', t, drawn: dr });
}
$('hand').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !pendingMine() || G.pending.type !== 'turn') return; const i = +b.dataset.i, t = handList()[i], o = G.options(ME);
  if (!legal().includes(t) || (o.onlyDrawn && i !== drawnIx(G.pl[ME]))) return; if (sel === i) return cut(); sel = i; renderHand(); renderAct();
});
$('act').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || !pendingMine()) return; const a = b.dataset.a, o = G.options(ME);
  if (a === 'cut') return cut();
  if (a === 'cancel') { mode = ''; sel = null; return render(); }
  if (a === 'riichi') { mode = 'riichi'; sel = null; if (o.riichi.length === 1) sel = handList().lastIndexOf(o.riichi[0]); return render(); }
  if (a === 'chi') { if (b.dataset.lo != null) return step(ME, { a: 'chi', lo: +b.dataset.lo }); if (o.chi.length === 1) return step(ME, { a: 'chi', lo: o.chi[0].lo }); mode = 'chi'; return renderAct(); }
  if (a === 'kan') { if (b.dataset.t != null) return step(ME, { a: 'kan', t: +b.dataset.t }); if (o.kan.length === 1) return step(ME, { a: 'kan', t: o.kan[0].t }); mode = 'kan'; return renderAct(); }
  step(ME, { a });
});
$('nc').addEventListener('click', () => { noCall = !noCall; $('nc').classList.toggle('on', noCall); $('nc').setAttribute('aria-pressed', noCall); if (noCall && pendingMine() && G.pending.type === 'claim' && !G.options(ME).ron) { mode = ''; step(ME, { a: 'pass' }); } });

// ---- 局の終わり
function result() {
  const r = G.result, E = $('res'); let s = '';
  if (r.type === 'draw') s = `<h2>流局</h2><p>${r.ten[ME] === r.ten[OP] ? 'どちらも' + (r.ten[ME] ? '張っている' : '張っていない') : (r.ten[ME] ? '自分' : '相手') + 'だけ張っている'}</p>`;
  else {
    const q = G.pl[r.p], h = q.hand.slice();
    s = `<h2>${r.type === 'ron' ? 'ロン' : 'ツモ'}<span>${r.p === ME ? '自分' : '相手'}のあがり</span></h2><div class="tiles">${h.map(t => T(t)).join('')}<i></i>${T(r.t, 'hot')}${q.melds.map(m => '<i></i>' + (m.k === 'ankan' ? [m.t, m.t, m.t, m.t] : m.tiles).map(t => T(t)).join('')).join('')}</div>`;
    s += `<div class="ds">ドラ${G.doraInd.map(t => T(R.doraOf(t))).join('')}${r.ura.length ? '　裏ドラ' + r.ura.map(t => T(R.doraOf(t))).join('') : ''}</div>`;
    s += `<ul>${r.e.yaku.map(y => `<li><span>${y[0]}</span><b>${r.e.yakuman ? '役満' : y[1] + '翻'}</b></li>`).join('')}</ul>`;
    s += `<div class="total"><span>${r.e.yakuman ? '' : (r.e.fu + '符' + r.e.han + '翻 ')}${r.e.limit}</span><b>${pt(r.e.total)}</b></div>`;
  }
  const df = n => n ? (n > 0 ? '+' : '') + num(n) : '';
  s += `<div class="sc">${[ME, OP].map(p => `<span>${p === ME ? '自分' : '相手'}</span><span>${df(r.d[p])}</span><span>${pt(G.score[p])}</span>`).join('')}</div>`;
  if (r.end) { const a = G.score[ME], b = G.score[OP]; s = `<h2>${a > b ? '勝ち' : a < b ? '負け' : '引き分け'}<span>対局終了</span></h2>` + s.replace(/<h2>/, '<h2 style="font-size:20px">'); s += `<button class="main" data-n="again">もう一度対局する</button>`; }
  else s += `<button class="main" data-n="next">次の局へ</button>`;
  E.innerHTML = s; E.classList.add('on');
}
$('res').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('res').classList.remove('on'); if (b.dataset.n === 'again') return begin(); G.nextHand(); ai.newHand(); loop(); });
function begin(seed) { run++; G = new Engine.Game(seed); ai = new Mind.AI(); sel = null; mode = ''; $('res').classList.remove('on'); show('play'); loop(); }
$('start').addEventListener('click', () => begin(window.__seed));
document.querySelectorAll('[data-rule]').forEach(b => b.addEventListener('click', () => { from = document.querySelector('.page.on').id; $('quit').hidden = from !== 'play'; show('rule'); $('rule').scrollTop = 0; }));
$('back').addEventListener('click', () => show(from));
$('quit').addEventListener('click', () => { run++; G = null; busy = false; show('home'); });
$('ver').textContent = 'バージョン ' + VERSION; $('deco').innerHTML = [27, 28, 31, 32, 33].map(t => T(t)).join('');
window.__game = { get G() { return G; }, get ai() { return ai; }, begin };
})();
