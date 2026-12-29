// 相手の打ち手。見えている物（自分の手、両方の河と鳴き、ドラ）だけで決める。相手の手や山は見ない
(function (root) {
'use strict';
const R = typeof require !== 'undefined' ? require('./rules.js') : root.Rules;
const N = R.N, INF = 99;
// 1色9種の「あと何枚で k組＋頭j になるか」。ty: 0なんでも 1タンヤオ 2チャンタ 3刻子だけ
const memo = [new Map(), new Map(), new Map(), new Map()];
function suitTab(h, o, ty) {
  let key = 0; for (let i = 0; i < 9; i++) key = key * 5 + h[o + i];
  let T = memo[ty].get(key); if (T) return T;
  let A = new Int8Array(90).fill(INF); A[0] = 0; const ix = (a, b, k, j) => ((a * 3 + b) * 5 + k) * 2 + j;
  for (let r = 0; r < 9; r++) {
    const B = new Int8Array(90).fill(INF), te = r === 0 || r === 8, have = h[o + r];
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let k = 0; k < 5; k++) for (let j = 0; j < 2; j++) {
      const v = A[ix(a, b, k, j)]; if (v >= INF) continue;
      for (let n = 0; n < 3; n++) {
        if (n) { if (r > 6 || ty === 3) break; if (ty === 1 && (r === 0 || r === 6)) break; if (ty === 2 && r !== 0 && r !== 6) break; }
        for (let t = 0; t < 2; t++) { if (t && ((ty === 1 && te) || (ty === 2 && !te))) break;
          for (let p = 0; p < 2; p++) { if (p && (j || (ty === 1 && te) || (ty === 2 && !te))) break;
            const need = a + b + n + 3 * t + 2 * p; if (need > 4) continue; const kk = k + n + t; if (kk > 4) continue;
            const w = v + Math.max(0, need - have), q = ix(b, n, kk, j + p); if (w < B[q]) B[q] = w; } } }
    }
    A = B;
  }
  T = new Int8Array(10); for (let k = 0; k < 5; k++) for (let j = 0; j < 2; j++) T[k * 2 + j] = A[ix(0, 0, k, j)];
  if (memo[ty].size > 60000) memo[ty].clear(); memo[ty].set(key, T); return T;
}
const hmemo = new Map();
function honTab(h, f) {
  let key = f + 1; for (let i = 27; i < 34; i++) key = key * 5 + h[i];
  let T = hmemo.get(key); if (T) return T; T = new Int8Array(10).fill(INF);
  for (let m = 0; m < 128; m++) { if (f >= 0 && !(m >> f & 1)) continue; let k = 0, c = 0; for (let i = 0; i < 7; i++) if (m >> i & 1) { k++; c += Math.max(0, 3 - h[27 + i]); } if (k > 4) continue; T[k * 2] = Math.min(T[k * 2], c); for (let i = 0; i < 7; i++) if (!(m >> i & 1)) T[k * 2 + 1] = Math.min(T[k * 2 + 1], c + Math.max(0, 2 - h[27 + i])); }
  hmemo.set(key, T); return T;
}
// 役のねらい: st=各色の条件（-1は使わない）、f=必ずそろえる字牌、hon=字牌を使うか
const PLANS = [{ n: '門前', st: [0, 0, 0], hon: 1, f: -1, cv: 3.9, ov: 0 }, { n: 'タンヤオ', st: [1, 1, 1], hon: 0, f: -1, cv: 5, ov: 1.8 }];
for (const f of [4, 5, 6, 0, 1]) PLANS.push({ n: '役牌', st: [0, 0, 0], hon: 1, f, cv: 4.5, ov: 1.9 });
PLANS.push({ n: 'チャンタ', st: [2, 2, 2], hon: 1, f: -1, cv: 5, ov: 2 }, { n: '対々', st: [3, 3, 3], hon: 1, f: -1, cv: 7.5, ov: 4.5 });
for (const s of [1, 2]) PLANS.push({ n: '染め', flush: s, st: [-1, -1, -1].map((x, i) => i === s ? 0 : -1), hon: 1, f: -1, cv: 8, ov: 4.2 });
PLANS.push({ n: '七対子', chi: 1, cv: 4.6, ov: 0 });
function meldOk(m, P) {
  if (m.t >= 27) return !!P.hon; const ty = P.st[R.suit(m.t)], r = R.num(m.t); if (ty < 0) return false; if (ty === 0) return true;
  if (m.k === 'chi') return ty === 1 ? r > 0 && r < 6 : ty === 2 ? r === 0 || r === 6 : false;
  const te = r === 0 || r === 8; return ty === 3 ? true : ty === 2 ? te : !te;
}
function planCost(h, melds, P) {
  if (P.chi) { if (melds.length) return INF; let p = 0; for (let t = 0; t < N; t++) if (h[t] >= 2) p++; return 7 - p; }
  let f = P.f; const need = 4 - melds.length; for (const m of melds) { if (!meldOk(m, P)) return INF; if (f >= 0 && m.t === 27 + f && m.k !== 'chi') f = -1; }
  let c0 = new Array(need + 1).fill(INF), c1 = c0.slice(); c0[0] = 0;
  const add = T => { const a = new Array(need + 1).fill(INF), b = a.slice(); for (let k = 0; k <= need; k++) for (let q = 0; k + q <= need; q++) { a[k + q] = Math.min(a[k + q], c0[k] + T[q * 2]); b[k + q] = Math.min(b[k + q], c1[k] + T[q * 2], c0[k] + T[q * 2 + 1]); } c0 = a; c1 = b; };
  for (let s = 0; s < 3; s++) if (P.st[s] >= 0) add(suitTab(h, s * 9, P.st[s])); if (P.hon) add(honTab(h, f));
  return Math.min(INF, c1[need]);
}
function ukeire(h, melds, P, d, seen) { let u = 0; for (const t of R.USED) { const l = 4 - seen[t]; if (l <= 0) continue; if (P.chi && h[t] !== 1) continue; h[t]++; if (planCost(h, melds, P) < d) u += l; h[t]--; } return u; }
// あと n 回引いて、相手より先にあがれる見込み。hz は1巡ごとに相手が先にあがる割合
const AVG = [0, 5.5, 15, 27, 38, 48, 56, 60, 60, 60], TAB = new Map();
const adv = (u, d, pool) => Math.min(.95, u / pool * (d === 1 ? 1.45 : 1.15));
function table(hz) {
  let F = TAB.get(hz); if (F) return F; F = [];
  for (let d = 0; d < 10; d++) { F.push(new Float64Array(41)); for (let n = 0; n <= 40; n++) F[d][n] = d === 0 ? 1 : n === 0 ? 0 : (q => (q * F[d - 1][n - 1] + (1 - q) * F[d][n - 1]) * (1 - hz))(adv(AVG[d], d, 62)); }
  TAB.set(hz, F); return F;
}
function winP(d, u, n, pool, hz) { if (d > 9) return 0; const F = table(hz), q = adv(u, d, pool); let w = 0; for (let i = 1; i <= n; i++) w = (q * F[d - 1][i - 1] + (1 - q) * w) * (1 - hz); return w; }

class AI {
  constructor(rand) { this.rand = rand || Math.random; this.newHand(); }
  // 1局ごとに、押しの強さ・鳴きたがり・染めたがりを変える（いつも同じ打ち方にしない）
  newHand() { this.hz = 2; this.fl = .3 + this.rand() * .7; this.tk = .3 + this.rand() * .5; this.ovk = 1 + this.rand() * .7; this.lam = .75 + this.rand() * .5; this.callTh = 1.08 + this.rand() * .25; }
  view(G, p) {
    const me = G.pl[p], op = G.pl[1 - p], vis = new Array(N).fill(0);
    for (const q of [me, op]) { for (const x of q.river) if (!x.called) vis[x.t]++; for (const m of q.melds) for (const t of m.tiles) vis[t]++; }
    for (const t of G.doraInd) vis[t]++;
    const hand = G.cnt(p), seen = vis.map((v, t) => v + hand[t]); let tot = 0; for (const t of R.USED) tot += 4 - seen[t];
    return { me, op, vis, hand, seen, pool: tot, dora: G.doraInd.map(R.doraOf), n: Math.max(0, Math.ceil(G.left / 2)), dealer: p === G.dealer, round: G.roundWind, seat: G.seat(p), oseat: G.seat(1 - p), odealer: 1 - p === G.dealer, turn: op.river.length };
  }
  // 手の良さ（千点）
  best(V, h, melds, riichi) {
    const hz = V.hz;
    const open = melds.some(m => m.k !== 'ankan'), n = V.n; let dn = 0; for (const d of V.dora) { dn += h[d]; for (const m of melds) dn += m.tiles.filter(t => t === d).length; }
    const c = []; for (const P of PLANS) { if (P.f === 0 && V.round !== 27 && V.seat !== 27) continue; if (P.f === 1 && V.round !== 28 && V.seat !== 28) continue; if (open && !P.ov) continue; const d = planCost(h, melds, P); if (d > 7) continue; const val = (open ? P.ov : P.cv) * (1 + .38 * Math.min(dn, 5)) * (V.dealer ? 1.5 : 1) * (P.flush ? this.fl : P.st && P.st[0] === 3 ? this.tk : open ? this.ovk : 1); if (!val) continue; c.push({ P, d, val, s: table(hz)[d][Math.min(40, n)] * val }); }
    c.sort((a, b) => b.s - a.s); let b = { v: 0, d: 9, u: 0, P: null };
    for (const x of c.slice(0, 3)) { if (x !== c[0] && x.s < c[0].s * .45) break; const u = ukeire(h, melds, x.P, x.d, V.seen); let val = x.val;
      if (x.d === 1 && u) { let s = 0, w = 0; for (const t of R.waits(h, melds)) { const l = 4 - V.seen[t]; if (l <= 0) continue; const h2 = h.slice(); h2[t]++; const e = R.evaluate({ cnt: h2, melds, win: t, tsumo: false, dealer: V.dealer, round: V.round, seat: V.seat, riichi: !open && riichi !== false ? 1 : 0, dora: V.dora, ura: [] }); if (e) { s += e.total / 1000 * l; w += l; } } if (w) val = s / w + (open ? 0 : .6); }
      const v = winP(x.d, u, n, V.pool, hz) * val + .0004 * u + (x.d === 1 ? .35 * Math.max(0, 1 - n / 12) * 3 : 0); if (v > b.v) b = { v, d: x.d, u, P: x.P, val }; }
    return b;
  }
  // 相手が1巡で先にあがる割合。河が進むほど、張っていそうなほど上がる
  hazard(V, th) { const k = this.hz; return Math.round(100 * k * (.012 + .0012 * V.turn + .06 * th.ten)) / 100; }
  // 相手の気配: 張っている見込み、色のかたより、点
  threat(V) {
    const o = V.op, m = o.melds.filter(x => x.k !== 'ankan').length, T = V.turn; let ten = o.riichi ? 1 : [Math.min(.4, T * .012), Math.min(.5, .02 + T * .02), Math.min(.75, .1 + T * .03), Math.min(.92, .35 + T * .035), 1][m];
    const riv = o.river, sc = [0, 0, 0, 0]; riv.forEach((x, i) => sc[R.suit(x.t)] += i < 10 ? 1 : .6);
    const ms = new Set(o.melds.filter(x => x.t < 27).map(x => R.suit(x.t))); let flush = -1, fp = 0;
    for (const s of [1, 2]) { if ([...ms].some(x => x !== s)) continue; const others = sc[0] + sc[1] + sc[2] - sc[s]; if (T < 5) continue; let k = (others - sc[s] * 3.2) / 8 + (ms.has(s) ? .25 : 0) + (m >= 2 ? .2 : 0); k = Math.max(0, Math.min(.9, k)); if (k > fp) { fp = k; flush = s; } }
    let dn = 0; for (const d of V.dora) for (const x of o.melds) dn += x.tiles.filter(t => t === d).length; let loss = o.riichi ? 5.8 : m ? 2.6 : 4; loss *= 1 + .5 * dn; for (const x of o.melds) if (x.t >= 31 && x.k !== 'chi') loss *= 1.35; if (fp > .3) loss = Math.max(loss, 3.5 + 4 * fp); if (V.odealer) loss *= 1.5;
    return { ten, flush, fp, loss };
  }
  danger(V, t, th) {
    const o = V.op; if (o.river.some(x => x.t === t)) return 0; if (o.riichi && this.passed && this.passed.has(t)) return 0;
    const v = V.seen[t] - 1; let p;
    if (t >= 27) { p = [.09, .06, .022, .003][Math.min(3, Math.max(0, v))]; const yaku = t >= 31 || t === V.round || t === V.oseat; if (!yaku) p *= .7; }
    else {
      const r = R.num(t), b = t - r, safe = k => o.river.some(x => x.t === b + k), wall = k => V.seen[b + k] >= 4;
      // 両面で当たる形が、河と見えている枚数で消えるか
      const lo = r >= 3 && !safe(r - 3) && !wall(r - 1) && !wall(r - 2), hi = r <= 5 && !safe(r + 3) && !wall(r + 1) && !wall(r + 2);
      p = (lo ? .052 : 0) + (hi ? .052 : 0) + (r === 0 || r === 8 ? .012 : .03) * (v >= 2 ? .4 : 1);
      const early = o.river.slice(0, 6).some(x => R.suit(x.t) === R.suit(t) && Math.abs(R.num(x.t) - r) <= 1); if (early) p *= .8;
      if (t < 9) p = v >= 2 ? .01 : .035;
    }
    if (th.flush >= 0) { if (t < 27) p *= R.suit(t) === th.flush ? 1 + 1.6 * th.fp : 1 - .85 * th.fp; else p *= 1 + .5 * th.fp; }
    if (V.dora.includes(t)) p *= 1.15; p *= 1 + V.turn * .012;
    return Math.min(.5, p) * th.ten;
  }
  onPass(G, p) { // 相手のリーチのあとに通った牌を覚える
    const o = G.pl[1 - p]; if (!o.riichi) { this.passed = null; return; }
    const s = new Set(); const at = o.riichiAt; G.pl[p].river.forEach((x, i) => { if (i >= at + (p === G.dealer ? 1 : 0)) s.add(x.t); }); this.passed = s;
  }
  decide(G, p) {
    const o = G.options(p), V = this.view(G, p); this.onPass(G, p);
    return G.pending.type === 'turn' ? this.turn(G, p, o, V) : this.claim(G, p, o, V);
  }
  turn(G, p, o, V) {
    const q = G.pl[p], th = this.threat(V); V.hz = this.hazard(V, th); if (o.tsumo) return { a: 'tsumo' };
    if (o.kan) for (const k of o.kan) { if (q.riichi) return { a: 'kan', t: k.t }; if (th.ten > .5) continue; const h = V.hand.slice(); const b0 = Math.min(...PLANS.map(P => planCost(h, q.melds, P))); const h2 = h.slice(); let ms = q.melds; if (k.k === 'ankan') { h2[k.t] = 0; ms = ms.concat([{ k: 'ankan', t: k.t, tiles: Array(4).fill(k.t) }]); } else h2[k.t]--; const b1 = Math.min(...PLANS.map(P => planCost(h2, ms, P))); if (b1 <= b0) return { a: 'kan', t: k.t }; }
    if (o.onlyDrawn) return { a: 'discard', t: q.drawn, drawn: true };
    const h = V.hand; let bt = null, bv = -1e9, info = null;
    for (const t of o.discards) { h[t]--; const b = this.best(V, h, q.melds); h[t]++; const dg = this.danger(V, t, th), v = b.v * (1 - dg) - this.lam * dg * th.loss * (1 + .3 * G.sticks) + this.rand() * .004; if (v > bv) { bv = v; bt = t; info = { b, dg, th }; } }
    this.last = info; if (o.riichi && o.riichi.includes(bt) && info.b.d === 1) { h[bt]--; const w = R.waits(h, q.melds), live = w.reduce((a, t) => a + 4 - V.seen[t], 0), fur = w.some(t => t === bt || q.river.some(x => x.t === t)); h[bt]++; if (live > 0 && !fur && V.n >= 2 && !(info.dg * th.loss > 1.2 && live < 4)) return { a: 'riichi', t: bt }; }
    return { a: 'discard', t: bt };
  }
  claim(G, p, o, V) {
    if (o.ron) return { a: 'ron' }; if (!o.pon && !o.chi) return { a: 'pass' };
    const q = G.pl[p], t = G.pending.t, th = this.threat(V), h = V.hand; V.hz = this.hazard(V, th);
    V.seen[t]++; const now = this.best(V, h, q.melds); let bv = now.v * this.callTh + .06, ba = { a: 'pass' };
    const go = (use, m, a, ban) => { for (const x of use) h[x]--; const ms = q.melds.concat([m]); let b = 0, dd = 9; for (const c of R.USED) if (h[c] && !ban.includes(c)) { h[c]--; const e = this.best(V, h, ms), dg = this.danger(V, c, th), v = e.v - this.lam * dg * th.loss; h[c]++; if (v > b) { b = v; dd = e.d; } } for (const x of use) h[x]++; if (V.op.riichi && dd > 1) return; if (b > bv) { bv = b; ba = a; } };
    if (o.pon) go([t, t], { k: 'pon', t, tiles: [t, t, t] }, { a: 'pon' }, [t]);
    if (o.chi) for (const c of o.chi) go(c.use, { k: 'chi', t: c.lo, tiles: [t].concat(c.use) }, { a: 'chi', lo: c.lo }, G.swapBan(c.lo, t));
    return ba;
  }
}
const api = { AI, planCost, PLANS };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Mind = api;
})(this);
