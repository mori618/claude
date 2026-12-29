// 打ち手どうしの自動対戦。node tools/sim.js 試合数 相手の種類(same/attack/random) 種
const { Game } = require('../js/engine.js'), { AI } = require('../js/ai.js');
const R0 = require('../js/rules.js');
const E = process.env; if (E.FULL) { R0.USED.length = 0; for (let t = 0; t < 34; t++) R0.USED.push(t); }
const [, , n = 40, vs = 'same', seed = 1] = process.argv; const S = { hands: 0, tsumo: 0, ron: 0, draw: 0, pts: 0, riichi: 0, open: 0, turns: 0, deal: [0, 0], win: [0, 0], w: 0, yaku: {} }; const t0 = Date.now(); let acts = 0, mx = 0;
for (let g = 0; g < +n; g++) {
  const G = new Game(+seed * 1000 + g, +E.CUT || 0), A = [new AI(), new AI()]; const kind = g % 2 ? 1 : 0; // 強い側の席
  while (!G.done) {
    if (G.result) { const r = G.result; S.hands++; S[r.type]++; S.turns += Math.max(...G.pl.map(q => q.river.length)); if (r.p != null) { S.pts += r.e.total; S.win[r.p === kind ? 0 : 1]++; if (r.type === 'ron') S.deal[1 - r.p === kind ? 0 : 1]++; if (G.pl[r.p].riichi) S.riichi++; if (G.pl[r.p].melds.some(m => m.k !== 'ankan')) S.open++; for (const y of r.e.yaku) S.yaku[y[0].split(' ')[0]] = (S.yaku[y[0].split(' ')[0]] || 0) + 1; } G.nextHand(); A.forEach(a => a.newHand()); continue; }
    const p = G.pending.p; if (p !== kind && vs === 'attack') A[p].lam = 0; if (p !== kind && vs === 'noflush') A[p].fl = 0; if (E.HZ && p === kind) A[p].hz = +E.HZ; if (E.HO && p !== kind) A[p].hz = +E.HO; if (E.FL && p === kind) A[p].fl = +E.FL; const t = Date.now(); const a = A[p].decide(G, p); mx = Math.max(mx, Date.now() - t); acts++; G.act(p, a);
  }
  S.w += G.score[kind] > G.score[1 - kind] ? 1 : G.score[kind] === G.score[1 - kind] ? .5 : 0;
}
const W = S.tsumo + S.ron, pc = x => Math.round(100 * x) + '%';
console.log(`${vs} ${n}試合 勝率${pc(S.w / n)} | ${(S.hands / n).toFixed(1)}局/試合 流局${pc(S.draw / S.hands)} ツモ${pc(S.tsumo / W)} あがり${S.win.map(x => pc(x / S.hands)).join('/')} 振込${S.deal.map(x => pc(x / S.hands)).join('/')} 平均${Math.round(S.pts / W)}点 ${(S.turns / S.hands).toFixed(1)}巡 リーチ${pc(S.riichi / W)} 鳴き${pc(S.open / W)} | 1手${((Date.now() - t0) / acts).toFixed(1)}ms 最大${mx}ms`); console.log(Object.entries(S.yaku).sort((a, b) => b[1] - a[1]).slice(0, 14).map(x => x.join('')).join(' '));
