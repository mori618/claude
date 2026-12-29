// 2人麻雀の進行。画面なしで動く。待っている相手（pending）に act() で答えると進む
(function (root) {
'use strict';
const R = typeof require !== 'undefined' ? require('./rules.js') : root.Rules;
const START = 25000;
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
class Game {
  constructor(seed, cut) { this.cut = cut || 0;
    this.rand = rng(seed || (Math.random() * 4294967296));
    this.score = [START, START]; this.hand = 0; this.honba = 0; this.sticks = 0; this.firstDealer = this.rand() < .5 ? 0 : 1; this.done = false;
    this.deal();
  }
  get dealer() { return (this.firstDealer + this.hand) % 2; }
  get roundWind() { return this.hand < 2 ? 27 : 28; }
  seat(p) { return p === this.dealer ? 27 : 28; }
  get roundName() { return '東南'[this.hand >> 1] + (this.hand % 2 + 1) + '局'; }
  deal() {
    const w = []; for (const t of R.USED) for (let i = 0; i < 4; i++) w.push(t);
    for (let i = w.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1));[w[i], w[j]] = [w[j], w[i]]; }
    this.dead = w.splice(0, 14); // 0-3 嶺上、4,6,8.. ドラ表示、5,7,9.. 裏
    if (this.cut) this.dead.push(...w.splice(0, this.cut)); this.wall = w; this.nDora = 1; this.lateDora = 0; this.kanN = 0; this.result = null; this.events = 0;
    this.pl = [0, 1].map(() => ({ hand: [], drawn: null, melds: [], river: [], riichi: 0, riichiAt: -1, ippatsu: false, temp: false, perm: false }));
    for (const p of this.pl) { p.hand = w.splice(0, 13); p.hand.sort((a, b) => a - b); }
    this.firstGo = true; this.turn = this.dealer; this.rinshan = false; this.ban = [];
    this.draw();
  }
  get doraInd() { const o = []; for (let i = 0; i < this.nDora; i++) o.push(this.dead[4 + i * 2]); return o; }
  get uraInd() { const o = []; for (let i = 0; i < this.nDora; i++) o.push(this.dead[5 + i * 2]); return o; }
  get left() { return this.wall.length; }
  draw(rin) {
    const p = this.pl[this.turn]; p.temp = false; this.ban = [];
    if (rin) { p.drawn = this.dead[this.kanN - 1]; this.dead.push(this.wall.shift()); this.rinshan = true; }
    else { if (!this.wall.length) return this.exhaust(); p.drawn = this.wall.pop(); this.rinshan = false; }
    this.pending = { type: 'turn', p: this.turn };
  }
  cnt(p) { const q = this.pl[p], c = R.count(q.hand); if (q.drawn != null) c[q.drawn]++; return c; }
  ctx(p, win, tsumo, extra) {
    const q = this.pl[p], cnt = this.cnt(p); if (!tsumo) cnt[win]++;
    return Object.assign({ cnt, melds: q.melds, win, tsumo, dealer: p === this.dealer, round: this.roundWind, seat: this.seat(p), riichi: q.riichi, ippatsu: q.ippatsu, rinshan: tsumo && this.rinshan, last: this.wall.length === 0, first: tsumo && this.firstGo && q.river.length === 0, dora: this.doraInd.map(R.doraOf), ura: this.uraInd.map(R.doraOf) }, extra);
  }
  waits(p) { const q = this.pl[p]; return q.drawn == null && q.hand.length % 3 === 1 ? R.waits(R.count(q.hand), q.melds) : []; }
  furiten(p) { const q = this.pl[p]; if (q.temp || q.perm) return true; const w = this.waits(p); return q.river.some(x => w.includes(x.t)); }
  ronInfo(p, t, chankan) { const w = this.waits(p); if (!w.includes(t) || this.furiten(p)) return null; return R.evaluate(this.ctx(p, t, false, { chankan })); }
  // 自分の番でできること
  options(p) {
    const q = this.pl[p], pd = this.pending, o = {};
    if (!pd || pd.p !== p) return o;
    if (pd.type === 'turn') {
      const cnt = this.cnt(p);
      if (q.drawn != null && R.canWinShape(cnt, q.melds)) { const e = R.evaluate(this.ctx(p, q.drawn, true)); if (e) o.tsumo = e; }
      if (q.riichi) { o.discards = [q.drawn]; o.onlyDrawn = true; }
      else {
        o.discards = [...new Set(q.hand.concat(q.drawn != null ? [q.drawn] : []))].filter(t => !this.ban.includes(t));
        if (q.drawn != null && q.melds.every(m => m.k === 'ankan') && this.score[p] >= 1000 && this.wall.length >= 2) { const r = o.discards.filter(t => { cnt[t]--; const w = R.waits(cnt, q.melds); cnt[t]++; return w.length > 0; }); if (r.length) o.riichi = r; }
      }
      if (q.drawn != null && this.wall.length > 0 && this.kanN < 4) {
        const k = [];
        for (const t of R.USED) if (cnt[t] === 4) {
          if (q.riichi) { if (t !== q.drawn) continue; const a = R.waits(R.count(q.hand), q.melds).join(); const c2 = R.count(q.hand); c2[t] = 0; if (R.waits(c2, q.melds.concat([{ k: 'ankan', t, tiles: [t, t, t, t] }])).join() !== a) continue; }
          k.push({ k: 'ankan', t });
        }
        if (!q.riichi) for (const m of q.melds) if (m.k === 'pon' && cnt[m.t]) k.push({ k: 'kakan', t: m.t });
        if (k.length) o.kan = k;
      }
    } else if (pd.type === 'claim') {
      const t = pd.t, e = this.ronInfo(p, t, pd.chankan); if (e) o.ron = e;
      if (!pd.chankan && !q.riichi && this.wall.length > 0) {
        const c = R.count(q.hand);
        if (c[t] >= 2 && this.canCut(c, [t, t], [t])) o.pon = true;
        if (c[t] >= 3 && this.kanN < 4) o.minkan = true;
        if (t < 27) {
          const a = [], n = R.num(t); for (const lo of [t - 2, t - 1, t]) { const k = R.num(t) - (t - lo); if (k < 0 || k > 6) continue; const use = [lo, lo + 1, lo + 2].filter(x => x !== t); if (use.every(x => c[x]) && this.canCut(c, use, this.swapBan(lo, t))) a.push({ lo, use }); }
          if (a.length) o.chi = a;
        }
      }
      o.pass = true;
    }
    return o;
  }
  swapBan(lo, t) { const b = [t]; if (t === lo && R.num(lo) + 3 < 9) b.push(lo + 3); if (t === lo + 2 && R.num(lo) > 0) b.push(lo - 1); return b; }
  canCut(c, use, ban) { const d = c.slice(); for (const x of use) d[x]--; return d.some((n, t) => n > 0 && !ban.includes(t)); }
  take(q, t) { const i = q.hand.indexOf(t); if (i < 0) throw new Error('手にない牌 ' + t); q.hand.splice(i, 1); }
  settle(q) { if (q.drawn != null) { q.hand.push(q.drawn); q.drawn = null; q.hand.sort((a, b) => a - b); } }
  act(p, a) {
    const pd = this.pending; if (!pd || pd.p !== p) throw new Error('番ではない');
    const q = this.pl[p], o = this.options(p); this.events++;
    if (pd.type === 'turn') {
      if (a.a === 'tsumo') { if (!o.tsumo) throw new Error('ツモできない'); return this.win(p, q.drawn, true, o.tsumo); }
      if (a.a === 'kan') {
        const k = (o.kan || []).find(x => x.t === a.t); if (!k) throw new Error('カンできない');
        this.settle(q); this.firstGo = false; this.pl.forEach(x => x.ippatsu = false);
        if (k.k === 'ankan') { for (let i = 0; i < 4; i++) this.take(q, k.t); q.melds.push({ k: 'ankan', t: k.t, tiles: [k.t, k.t, k.t, k.t] }); this.kanN++; this.nDora++; return this.draw(true); }
        this.take(q, k.t); const m = q.melds.find(x => x.k === 'pon' && x.t === k.t); m.k = 'kakan'; m.tiles.push(k.t);
        this.pending = { type: 'claim', p: 1 - p, t: k.t, chankan: true }; if (!this.options(1 - p).ron) { this.pending = null; this.afterKakan(p); } return;
      }
      const rc = a.a === 'riichi';
      if (rc ? !(o.riichi || []).includes(a.t) : !o.discards.includes(a.t)) throw new Error('切れない牌');
      const fromDraw = q.drawn === a.t && (a.drawn || q.riichi || !q.hand.includes(a.t));
      if (fromDraw) q.drawn = null; else { this.take(q, a.t); this.settle(q); }
      q.ippatsu = false;
      if (rc) { q.riichi = this.firstGo && q.river.length === 0 ? 2 : 1; q.riichiAt = q.river.length; this.riichiPend = p; }
      q.river.push({ t: a.t, tg: fromDraw, r: rc, called: false }); this.ban = [];
      if (q.river.length && this.pl[1 - p].river.length) this.firstGo = false;
      this.nDora += this.lateDora; this.lateDora = 0;
      this.pending = { type: 'claim', p: 1 - p, t: a.t }; const c = this.options(1 - p);
      if (!(c.ron || c.pon || c.chi || c.minkan)) { this.noteMiss(1 - p, a.t); this.accept(); this.next(1 - p); }
      return;
    }
    // claim
    const t = pd.t, from = this.pl[1 - p];
    if (a.a === 'ron') { if (!o.ron) throw new Error('ロンできない'); if (this.riichiPend === 1 - p) { from.riichi = 0; this.riichiPend = null; } return this.win(p, t, false, o.ron); }
    if (a.a === 'pass') { this.noteMiss(p, t); if (pd.chankan) return this.afterKakan(1 - p); this.accept(); return this.next(p); }
    if (pd.chankan) throw new Error('できない');
    let m;
    if (a.a === 'pon' && o.pon) { this.take(q, t); this.take(q, t); m = { k: 'pon', t, tiles: [t, t, t] }; this.ban = [t]; }
    else if (a.a === 'minkan' && o.minkan) { for (let i = 0; i < 3; i++) this.take(q, t); m = { k: 'minkan', t, tiles: [t, t, t, t] }; }
    else if (a.a === 'chi' && o.chi && o.chi.some(x => x.lo === a.lo)) { const c = o.chi.find(x => x.lo === a.lo); c.use.forEach(x => this.take(q, x)); m = { k: 'chi', t: a.lo, tiles: [t].concat(c.use) }; this.ban = this.swapBan(a.lo, t); }
    else throw new Error('できない');
    this.noteMiss(p, t); this.accept(); this.firstGo = false; this.pl.forEach(x => x.ippatsu = false);
    from.river[from.river.length - 1].called = true; q.melds.push(m); this.turn = p;
    if (m.k === 'minkan') { this.kanN++; this.lateDora++; return this.draw(true); }
    this.rinshan = false; q.temp = false; this.pending = { type: 'turn', p };
  }
  noteMiss(p, t) { const q = this.pl[p]; if (this.waitsAfter(p).includes(t)) { q.temp = true; if (q.riichi) q.perm = true; } }
  waitsAfter(p) { return this.waits(p); }
  accept() { if (this.riichiPend != null) { const p = this.riichiPend; this.score[p] -= 1000; this.sticks++; this.pl[p].ippatsu = true; this.riichiPend = null; } }
  afterKakan(p) { this.kanN++; this.lateDora++; this.turn = p; this.draw(true); }
  next(p) { this.turn = p; this.draw(); }
  win(p, t, tsumo, e) {
    const pay = e.total + 300 * this.honba, d = [0, 0]; d[p] = pay + 1000 * this.sticks; d[1 - p] = -pay;
    this.finish({ type: tsumo ? 'tsumo' : 'ron', p, t, e, d, honba: this.honba, sticks: this.sticks, ura: this.pl[p].riichi ? this.uraInd : [], stay: p === this.dealer }); this.sticks = 0; this.applyScore();
  }
  exhaust() {
    const ten = [0, 1].map(p => this.waits(p).length > 0), d = [0, 0];
    if (ten[0] !== ten[1]) { d[ten[0] ? 0 : 1] = 3000; d[ten[0] ? 1 : 0] = -3000; }
    this.finish({ type: 'draw', ten, d, stay: ten[this.dealer] }); this.applyScore();
  }
  finish(r) { this.pending = null; r.before = this.score.slice(); this.result = r; }
  applyScore() {
    const r = this.result; for (const p of [0, 1]) this.score[p] += r.d[p];
    const last = this.hand === 3, dl = this.dealer;
    r.end = this.score.some(s => s < 0) || (last && (!r.stay || this.score[dl] > this.score[1 - dl]));
    if (r.end && this.sticks) { const w = this.score[0] >= this.score[1] ? 0 : 1; this.score[w] += 1000 * this.sticks; this.sticks = 0; }
  }
  nextHand() {
    const r = this.result; if (!r) return; if (r.end) { this.done = true; return; }
    if (r.type === 'draw' || r.stay) this.honba++; else this.honba = 0; if (!r.stay) this.hand++;
    this.deal();
  }
}
const api = { Game, START };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(this);
