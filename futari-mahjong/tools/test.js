// 役と点の計算、進行の確かめ。node tools/test.js
const R = require('../js/rules.js'), { Game } = require('../js/engine.js');
const P = s => s.trim().split(/\s+/).flatMap(g => { const k = 'mpsz'.indexOf(g.slice(-1)); return [...g.slice(0, -1)].map(c => k * 9 + +c - 1); });
let ok = 0, ng = 0; const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { ng++; console.log('NG', n, '結果', JSON.stringify(a), '正しくは', JSON.stringify(b)); } };
const M = (k, s) => { const t = P(s); return { k, t: Math.min(...t), tiles: t }; };
function ev(hand, win, o = {}) { const w = P(win)[0]; return R.evaluate(Object.assign({ cnt: R.count(P(hand)), melds: [], win: w, tsumo: false, dealer: false, round: 27, seat: 28, riichi: 0, dora: [], ura: [] }, o)); }
const T = (n, e, han, fu, total) => eq(n, e && [e.han, e.fu, e.total], [han, fu, total]);
// 手は1あがり牌を含む14枚
T('平和ロン', ev('234567p 345678s 99p', '2p'), 1, 30, 1000);
T('平和タンヤオ', ev('234567p 345678s 55p', '2p'), 2, 30, 2000);
T('リーチ平和ツモ', ev('234567p 345678s 99p', '2p', { riichi: 1, tsumo: true }), 3, 20, 2700); // 700/1300 → 合計2700
T('ピンフにならない嵌張', ev('234567p 345678s 99p', '3p', { riichi: 1 }), 1, 40, 1300);
T('東の親 場風自風', ev('234p 567s 345s 111z 99p', '2p', { seat: 27, dealer: true }), 2, 40, 3900);
T('七対子', ev('1122p 3344s 5566z 99m', '9m'), 2, 25, 1600);
T('七対子ツモ', ev('1122p 3344s 5566z 99m', '9m', { tsumo: true }), 3, 25, 3200);
T('二盃口が七対子に勝つ', ev('223344p 667788s 55p', '2p'), 5, 30, 8000);
T('対々三暗刻', ev('222p 555s 999s 333p 77z', '3p'), 4, 50, 8000);
T('四暗刻ツモ', ev('222p 555s 999s 333p 77z', '3p', { tsumo: true }), 13, 50, 32000);
T('四暗刻単騎', ev('222p 555s 999s 333p 77z', '7z'), 13, 60, 32000);
T('鳴きタンヤオ', ev('234p 567s 66s 345s', '2p', { melds: [M('chi', '456p')] }), 1, 30, 1000);
T('鳴き混一色 白 一通', ev('123p 456p 99p', '1p', { melds: [M('pon', '555z'), M('chi', '789p')] }), 4, 30, 7700);
T('清一色門前', ev('11123455678999p', '5p'), 13, 50, 32000);
T('清一色 一通 一盃口', ev('11223345678999p', '3p'), 9, 40, 16000);
T('国士', ev('19m 19p 19s 1234567z 1m', '1m'), 13, 0, 32000);
T('大三元', ev('555z 666z 77z 234p 22s 7z', '7z'), 13, 50, 32000);
T('小三元', ev('555z 666z 77z 234p 567s', '2p'), 4, 50, 8000);
T('一気通貫 平和', ev('123456789p 234s 55s', '2s'), 3, 30, 3900);
T('チャンタ', ev('123p 789p 789s 111z 99m', '1p'), 2 + 1, 40, 5200);
T('純チャン平和', ev('123p 789p 789s 123s 99m', '1p'), 4, 30, 7700);
T('混老頭対々', ev('111p 999s 111m 99m', '9m', { melds: [M('pon', '444z')] }), 2 + 2 + 2, 50, 12000);
T('三色同刻', ev('111p 111s 111m 234p 55s', '2p'), 2 + 2, 60, 8000);
T('暗槓の符', ev('234p 567s 345s 22p', '2p', { melds: [M('ankan', '1111m')], riichi: 1 }), 1, 70, 2300);
eq('役なし', ev('234p 567s 22p 345s', '3p', { melds: [M('chi', '789s')] }), null);
T('ドラだけではだめでなく、リーチにドラ2裏1', ev('234567p 345678s 99p', '3p', { riichi: 1, dora: [17], ura: [10] }), 4, 40, 8000);
T('親満ツモ', ev('234567p 345678s 55p', '2p', { riichi: 1, ippatsu: true, tsumo: true, dealer: true, seat: 27 }), 5, 20, 12000);
T('30符4翻 子ツモ 2000/3900', ev('234p 567s 345s 88s 666z', '3p', { riichi: 1, tsumo: true, dora: [25] }), 5, 40, 8000);
T('緑一色', ev('223344s 666s 888s 66z', '4s'), 13, 40, 32000);
T('字一色七対子', ev('11223344556677z', '7z'), 13, 25, 32000);
T('海底', ev('234p 567s 22p 345s', '3p', { melds: [M('chi', '789s')], tsumo: true, last: true }), 1, 30, 1100);
eq('待ち 多面', R.waits(R.count(P('1112345678999p')), []).length, 9);
eq('待ち 国士13面', R.waits(R.count(P('19m 19p 19s 1234567z')), []).length, 13);
eq('ドラ 1萬→9萬', [R.doraOf(0), R.doraOf(8), R.doraOf(17), R.doraOf(30), R.doraOf(33)], [8, 0, 9, 27, 31]);
// 進行: でたらめに動かして、牌の枚数と点の合計が合うか
let hands = 0, types = {}, kan = 0, calls = 0; const rnd = Math.random;
for (let g = 1; g <= 400; g++) {
  const G = new Game(g); let steps = 0;
  while (!G.done) {
    if (++steps > 5000) { eq('終わらない', g, 0); break; }
    if (G.result) {
      hands++; types[G.result.type] = (types[G.result.type] || 0) + 1; const s = G.score[0] + G.score[1] + 1000 * G.sticks; if (s !== 50000) eq('点の合計 ' + g, s, 50000);
      const c = R.count([...G.wall, ...G.dead.slice(G.kanN), ...G.pl.flatMap(q => [...q.hand, ...(q.drawn != null ? [q.drawn] : []), ...q.melds.flatMap(m => m.tiles), ...q.river.filter(x => !x.called).map(x => x.t)])]);
      const bad = R.USED.filter(t => c[t] !== 4).length + (R.count([]).length - 34); if (bad) eq('牌の枚数 ' + g, bad, 0);
      G.nextHand(); continue;
    }
    const p = G.pending.p, o = G.options(p), a = []; const q = G.pl[p];
    if (q.hand.length + (q.drawn != null) + q.melds.length * 3 !== (G.pending.type === 'turn' ? 14 : 13)) { eq('手の枚数', [g, q.hand.length, q.melds.length], 0); break; }
    if (o.tsumo) a.push({ a: 'tsumo' }); if (o.ron) a.push({ a: 'ron' }); if (o.kan) o.kan.forEach(k => a.push({ a: 'kan', t: k.t })); if (o.riichi) a.push({ a: 'riichi', t: o.riichi[0] });
    if (!a.length) { if (o.minkan && rnd() < .5) a.push({ a: 'minkan' }); if (o.pon && rnd() < .3) a.push({ a: 'pon' }); if (o.chi && rnd() < .1) a.push({ a: 'chi', lo: o.chi[0].lo }); }
    if (!a.length || rnd() < .2) { if (o.pass) a.push({ a: 'pass' }); if (o.discards) a.push({ a: 'discard', t: o.discards[Math.floor(rnd() * o.discards.length)] }); }
    const x = a[Math.floor(rnd() * a.length)]; if (x.a === 'kan' || x.a === 'minkan') kan++; if (x.a === 'pon' || x.a === 'chi') calls++; G.act(p, x);
  }
}
console.log('合格', ok, '不合格', ng, '| 進行', hands, '局', JSON.stringify(types), 'カン', kan, '鳴き', calls);
process.exit(ng ? 1 : 0);
