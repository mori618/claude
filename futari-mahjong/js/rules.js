// 麻雀の役・点・待ちの計算。画面なしで動く（node からも読める）
// 牌の番号: 0-8 萬子1-9、9-17 筒子、18-26 索子、27-30 東南西北、31-33 白發中。萬子2-8は使わない
(function (root) {
'use strict';
const N = 34;
const USED = [];
for (let t = 0; t < N; t++) if (t >= 9 || t === 0 || t === 8) USED.push(t);
const isUsed = t => t >= 9 || t === 0 || t === 8;
const isHonor = t => t >= 27;
const num = t => t % 9;            // 数牌の 0-8
const suit = t => (t / 9) | 0;     // 0萬 1筒 2索 3字
const isTerm = t => t < 27 && (num(t) === 0 || num(t) === 8);
const isYao = t => isHonor(t) || isTerm(t);
const KAN = '一二三四五六七八九', HON = '東南西北白發中';
const tileName = t => isHonor(t) ? HON[t - 27] : KAN[num(t)] + '萬筒索'[suit(t)];
// ドラ表示牌の次の牌がドラ。萬子は1と9だけなので、1の次は9、9の次は1
function doraOf(ind) {
  if (ind < 9) return ind === 0 ? 8 : 0;
  if (ind < 27) return suit(ind) * 9 + (num(ind) + 1) % 9;
  if (ind < 31) return 27 + (ind - 27 + 1) % 4;
  return 31 + (ind - 31 + 1) % 3;
}
const count = list => { const c = new Array(N).fill(0); for (const t of list) c[t]++; return c; };

// ---- 4組と頭に分ける。閉じた手（cnt）を全部の分け方で返す
function decompose(cnt, need) {
  const c = cnt.slice(), out = [], sets = [];
  let pair = -1;
  (function rec(i, left) {
    while (i < N && c[i] === 0) i++;
    if (i === N) { if (left === 0 && pair >= 0) out.push({ pair, sets: sets.slice() }); return; }
    if (pair < 0 && c[i] >= 2) { c[i] -= 2; pair = i; rec(i, left); pair = -1; c[i] += 2; }
    if (left > 0 && c[i] >= 3) { c[i] -= 3; sets.push({ k: 'trip', t: i }); rec(i, left - 1); sets.pop(); c[i] += 3; }
    if (left > 0 && i < 27 && num(i) < 7 && c[i + 1] && c[i + 2]) {
      c[i]--; c[i + 1]--; c[i + 2]--; sets.push({ k: 'run', t: i }); rec(i, left - 1); sets.pop(); c[i]++; c[i + 1]++; c[i + 2]++;
    }
  })(0, need);
  return out;
}
const isChiitoi = cnt => { let p = 0; for (let t = 0; t < N; t++) { if (cnt[t] === 2) p++; else if (cnt[t]) return false; } return p === 7; };
const YAO = USED.filter(isYao);
const isKokushi = cnt => { let pair = false; for (let t = 0; t < N; t++) { if (isYao(t)) { if (!cnt[t]) return false; if (cnt[t] === 2) pair = true; else if (cnt[t] > 2) return false; } else if (cnt[t]) return false; } return pair; };
function canWinShape(cnt, melds) {
  const need = 4 - melds.length;
  if (!melds.length && (isChiitoi(cnt) || isKokushi(cnt))) return true;
  return shapeOk(cnt, need);
}
function shapeOk(cnt, need) {
  const c = cnt.slice();
  const rec = (i, left, pr) => {
    while (i < N && !c[i]) i++;
    if (i === N) return left === 0 && pr;
    if (!pr && c[i] >= 2) { c[i] -= 2; const o = rec(i, left, true); c[i] += 2; if (o) return true; }
    if (left && c[i] >= 3) { c[i] -= 3; const o = rec(i, left - 1, pr); c[i] += 3; if (o) return true; }
    if (left && i < 27 && num(i) < 7 && c[i + 1] && c[i + 2]) { c[i]--; c[i + 1]--; c[i + 2]--; const o = rec(i, left - 1, pr); c[i]++; c[i + 1]++; c[i + 2]++; if (o) return true; }
    return false;
  };
  return rec(0, need, false);
}
// 待ちの牌。hand は13枚ぶん（鳴いた組を除いた枚数）
function waits(cnt, melds) {
  const o = [];
  for (const t of USED) {
    const own = cnt[t] + melds.reduce((a, m) => a + m.tiles.filter(x => x === t).length, 0);
    if (own >= 4) continue;
    cnt[t]++; if (canWinShape(cnt, melds)) o.push(t); cnt[t]--;
  }
  return o;
}

// ---- 役と点
// ctx: {cnt(あがり牌を含む), melds, win, tsumo, dealer, round(場風の牌), seat(自風の牌), riichi(0/1/2), ippatsu, rinshan, chankan, last, first, dora:[牌], ura:[牌]}
function evaluate(ctx) {
  const { cnt, melds, win, tsumo } = ctx;
  const closed = melds.every(m => m.k === 'ankan');
  const all = cnt.slice(); for (const m of melds) for (const t of m.tiles) all[t]++;
  let best = null;
  const base = [];
  if (ctx.riichi === 2) base.push(['ダブルリーチ', 2]); else if (ctx.riichi) base.push(['リーチ', 1]);
  if (ctx.riichi && ctx.ippatsu) base.push(['一発', 1]);
  if (closed && tsumo) base.push(['門前清自摸和', 1]);
  if (ctx.rinshan) base.push(['嶺上開花', 1]);
  if (ctx.chankan) base.push(['槍槓', 1]);
  if (ctx.last && !ctx.rinshan) base.push([tsumo ? '海底摸月' : '河底撈魚', 1]);
  const suits = new Set(), kinds = USED.filter(t => all[t]);
  let honors = false; for (const t of kinds) if (isHonor(t)) honors = true; else suits.add(suit(t));
  const allYao = kinds.every(isYao), noYao = !kinds.some(isYao);
  const flush = suits.size === 1 ? (honors ? 1 : 2) : 0;
  const yakuhai = t => (t >= 31 ? 1 : 0) + (t === ctx.round ? 1 : 0) + (t === ctx.seat ? 1 : 0);
  const yakumanCommon = [];
  if (ctx.first && tsumo) yakumanCommon.push([ctx.dealer ? '天和' : '地和', 1]);
  if (kinds.every(isHonor)) yakumanCommon.push(['字一色', 1]);
  if (kinds.every(isTerm)) yakumanCommon.push(['清老頭', 1]);
  if (kinds.every(t => [19, 20, 21, 23, 25, 32].includes(t))) yakumanCommon.push(['緑一色', 1]);
  const consider = (yaku, fu, yakuman) => {
    let han, list;
    if (yakuman.length) { list = yakuman; han = 13 * yakuman.length; }
    else {
      if (!yaku.length) return;
      list = yaku.slice(); han = yaku.reduce((a, y) => a + y[1], 0);
      const cntOf = ds => ds.reduce((a, d) => a + all[d], 0);
      const d = cntOf(ctx.dora || []), u = ctx.riichi ? cntOf(ctx.ura || []) : 0;
      if (d) { list.push(['ドラ', d]); han += d; }
      if (u) { list.push(['裏ドラ', u]); han += u; }
    }
    const pay = points(han, fu, ctx.dealer, tsumo, yakuman.length);
    if (!best || pay.total > best.total || (pay.total === best.total && han > best.han)) best = Object.assign({ yaku: list, han, fu, yakuman: yakuman.length }, pay);
  };
  if (!melds.length && isKokushi(cnt)) { consider([], 0, yakumanCommon.filter(y => y[0] === '天和' || y[0] === '地和').concat([['国士無双', 1]])); return best; }
  if (!melds.length && isChiitoi(cnt)) {
    const y = base.concat([['七対子', 2]]);
    if (noYao) y.push(['断幺九', 1]);
    if (allYao) y.push(['混老頭', 2]);
    if (flush === 1) y.push(['混一色', 3]); if (flush === 2) y.push(['清一色', 6]);
    consider(y, 25, yakumanCommon);
  }
  for (const d of decompose(cnt, 4 - melds.length)) {
    // あがり牌をどの組に置くか
    const places = []; if (d.pair === win) places.push(-1);
    d.sets.forEach((s, i) => { if (s.k === 'trip' ? s.t === win : win >= s.t && win <= s.t + 2 && suit(win) === suit(s.t)) places.push(i); });
    for (const pl of places) {
      const sets = d.sets.map((s, i) => ({ k: s.k, t: s.t, open: false, ron: i === pl && !tsumo }))
        .concat(melds.map(m => ({ k: m.k === 'chi' ? 'run' : m.k === 'pon' ? 'trip' : 'kan', t: m.t, open: m.k !== 'ankan' })));
      const runs = sets.filter(s => s.k === 'run'), trips = sets.filter(s => s.k !== 'run');
      const conc = trips.filter(s => !s.open && !s.ron).length, kans = sets.filter(s => s.k === 'kan').length;
      let fu = 20, wfu = 0, simpleWait = false;
      if (pl < 0) wfu = 2; else { const s = d.sets[pl]; if (s.k === 'run') { const k = win - s.t, n0 = num(s.t); if (k === 1 || (k === 2 && n0 === 0) || (k === 0 && n0 === 6)) wfu = 2; else simpleWait = true; } }
      const pairFu = (d.pair >= 31 ? 2 : 0) + (d.pair === ctx.round ? 2 : 0) + (d.pair === ctx.seat ? 2 : 0);
      let setFu = 0; for (const s of trips) { let f = isYao(s.t) ? 4 : 2; if (!s.open && !s.ron) f *= 2; if (s.k === 'kan') f *= 4; setFu += f; }
      const pinfu = closed && runs.length === 4 && !pairFu && simpleWait;
      if (pinfu) fu = tsumo ? 20 : 30;
      else { fu += setFu + pairFu + wfu; if (tsumo) fu += 2; else if (closed) fu += 10; if (fu === 20) fu = 30; fu = Math.ceil(fu / 10) * 10; }
      // 役満
      const ym = yakumanCommon.slice(), T = t => trips.some(s => s.t === t);
      if (conc === 4) ym.push(['四暗刻', 1]);
      if (T(31) && T(32) && T(33)) ym.push(['大三元', 1]);
      const wn = [27, 28, 29, 30].filter(T).length;
      if (wn === 4) ym.push(['大四喜', 1]); else if (wn === 3 && d.pair >= 27 && d.pair <= 30) ym.push(['小四喜', 1]);
      if (kans === 4) ym.push(['四槓子', 1]);
      if (!melds.length && flush === 2) { const b = [...suits][0] * 9; let ok = true; for (let i = 0; i < 9; i++) if (cnt[b + i] < (i === 0 || i === 8 ? 3 : 1)) ok = false; if (ok) ym.push(['九蓮宝燈', 1]); }
      const y = base.slice();
      if (pinfu) y.push(['平和', 1]);
      if (noYao) y.push(['断幺九', 1]);
      for (const s of trips) { if (s.t >= 31) y.push(['役牌 ' + tileName(s.t), 1]); if (s.t === ctx.round) y.push(['場風 ' + tileName(s.t), 1]); if (s.t === ctx.seat) y.push(['自風 ' + tileName(s.t), 1]); }
      if (closed) { const seen = {}; let p2 = 0; for (const s of runs) seen[s.t] = (seen[s.t] || 0) + 1; for (const k in seen) p2 += seen[k] >> 1; if (p2 === 2) y.push(['二盃口', 3]); else if (p2 === 1) y.push(['一盃口', 1]); }
      if (trips.length === 4) y.push(['対々和', 2]);
      if (conc === 3) y.push(['三暗刻', 2]);
      if (kans === 3) y.push(['三槓子', 2]);
      for (const n of [0, 8]) if (T(n) && T(9 + n) && T(18 + n)) { y.push(['三色同刻', 2]); }
      const dr = [31, 32, 33].filter(T).length; if (dr === 2 && d.pair >= 31) y.push(['小三元', 2]);
      const R = t => runs.some(s => s.t === t);
      for (let s = 0; s < 3; s++) if (R(s * 9) && R(s * 9 + 3) && R(s * 9 + 6)) y.push(['一気通貫', closed ? 2 : 1]);
      const setYao = s => s.k === 'run' ? num(s.t) === 0 || num(s.t) === 6 : isYao(s.t);
      if (allYao) y.push(['混老頭', 2]);
      else if (runs.length && sets.every(setYao) && isYao(d.pair)) y.push(honors ? ['混全帯幺九', closed ? 2 : 1] : ['純全帯幺九', closed ? 3 : 2]);
      if (flush === 1) y.push(['混一色', closed ? 3 : 2]); if (flush === 2) y.push(['清一色', closed ? 6 : 5]);
      consider(y, fu, ym);
    }
  }
  return best;
}
const up100 = x => Math.ceil(x / 100) * 100;
// 相手が1人なので、ツモは4人のときの払いの合計を1人で払う
function points(han, fu, dealer, tsumo, yakuman) {
  let b, name = '';
  if (yakuman) { b = 8000 * yakuman; name = yakuman > 1 ? yakuman + '倍役満' : '役満'; }
  else if (han >= 13) { b = 8000; name = '数え役満'; }
  else if (han >= 11) { b = 6000; name = '三倍満'; }
  else if (han >= 8) { b = 4000; name = '倍満'; }
  else if (han >= 6) { b = 3000; name = '跳満'; }
  else { b = fu * Math.pow(2, 2 + han); if (han >= 5 || b >= 2000) { b = 2000; name = '満貫'; } }
  const total = tsumo ? (dealer ? 3 * up100(2 * b) : up100(2 * b) + 2 * up100(b)) : up100(b * (dealer ? 6 : 4));
  return { total, limit: name };
}
const api = { N, USED, isUsed, isHonor, num, suit, isTerm, isYao, tileName, doraOf, count, decompose, waits, canWinShape, evaluate, points };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
