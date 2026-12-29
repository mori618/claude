/* 3つの遊びの決まりと、相手の考え方。画面とテスト（tools/sim.js）の両方から使う */
(function (root) {
  'use strict';
  const T = ['目', '歯', '毒'];
  const ALL = [0, 1, 2];
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (p) => { let r = Math.random() * p.reduce((a, b) => a + b, 0); for (let i = 0; i < p.length; i++) { r -= p[i]; if (r < 0 && p[i] > 0) return i; } return p.findIndex((x) => x > 0); };

  /* 小さい同時手番ゲームの釣り合い。M[行][列] = 行を選ぶ側の得。使えない手は rows / cols に入れない */
  function solve(M, rows, cols) {
    const subs = (a) => { const o = []; for (let m = 1; m < 1 << a.length; m++) o.push(a.filter((_, i) => m >> i & 1)); return o; };
    const eq = (A) => { // A x = v·1, Σx = 1 を解く
      const n = A.length, B = A.map((r) => [...r, -1, 0]); B.push([...Array(n).fill(1), 0, 1]);
      for (let c = 0; c <= n; c++) {
        let p = c; for (let r = c + 1; r <= n; r++) if (Math.abs(B[r][c]) > Math.abs(B[p][c])) p = r;
        if (Math.abs(B[p][c]) < 1e-12) return null; [B[c], B[p]] = [B[p], B[c]];
        for (let r = 0; r <= n; r++) if (r !== c) { const f = B[r][c] / B[c][c]; if (f) for (let k = c; k <= n + 1; k++) B[r][k] -= f * B[c][k]; }
      }
      return B.map((r, i) => r[n + 1] / r[i]);
    };
    for (const R of subs(rows)) for (const C of subs(cols)) {
      if (R.length !== C.length) continue;
      const y = eq(R.map((r) => C.map((c) => M[r][c]))); if (!y || y.slice(0, -1).some((v) => v < -1e-9)) continue;
      const x = eq(C.map((c) => R.map((r) => M[r][c]))); if (!x || x.slice(0, -1).some((v) => v < -1e-9)) continue;
      const v = x[R.length], p = [0, 0, 0], q = [0, 0, 0];
      R.forEach((r, i) => p[r] = Math.max(0, x[i])); C.forEach((c, i) => q[c] = Math.max(0, y[i]));
      if (cols.every((c) => rows.reduce((s, r) => s + p[r] * M[r][c], 0) >= v - 1e-7) && rows.every((r) => cols.reduce((s, c) => s + q[c] * M[r][c], 0) <= v + 1e-7)) return { v, p, q };
    }
    throw new Error('solve');
  }

  /* ---- 1 仕返し ----
     交代で攻める。攻める側と守る側が、目・歯・毒を同時に選ぶ。
     違えば当たって1。当てられた物には「うらみ」がつき、その物でやり返して当てると3。
     同じなら守られる。うらみのある物なら、うらみが消えるだけ。ない物なら、攻めた側に1返る。 */
  const G1 = {
    HP: 8, BACK: 3,
    start: () => ({ hp: [G1.HP, G1.HP], g: [[0, 0, 0], [0, 0, 0]], att: 0, over: -1 }),
    play(s, a, d) { // a = 攻める物, d = 守る物
      const A = s.att, D = 1 - A, grudge = !!s.g[A][a], hit = a !== d, who = hit ? D : A, power = hit ? (grudge ? G1.BACK : 1) : grudge ? 0 : 1;
      s.g[A][a] = 0; if (hit) s.g[D][a] = 1;
      s.hp[who] = Math.max(0, s.hp[who] - power); if (!s.hp[who]) s.over = 1 - who;
      s.att = D;
      return { hit, power, who, grudge, shout: hit ? 'lose' : 'win' }; // 掛け声は3つとも、同じ物ならハンムラビ、違えばビラはんむ
    },
    /* 勝つ見込みの表（攻める側から見た値）。守られて何も減らない回があるので、くり返し計算する */
    table() {
      const V = new Float32Array(9 * 9 * 64).fill(.5), id = (h, k, x, y) => ((h * 9 + k) * 8 + x) * 8 + y;
      const mat = (h, k, x, y) => [0, 1, 2].map((a) => [0, 1, 2].map((d) => {
        const m = x >> a & 1, X = x & ~(1 << a); if (a === d) return m ? 1 - V[id(k, h, y, X)] : h <= 1 ? 0 : 1 - V[id(k, h - 1, y, X)];
        const kk = k - (m ? G1.BACK : 1); return kk <= 0 ? 1 : 1 - V[id(kk, h, y | 1 << a, X)]; }));
      const H = G1.HP, perm = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]], mv = (b, p) => p.reduce((t, to, i) => t | (b >> i & 1) << to, 0), forms = [], done = new Set();
      // 目・歯・毒の名前を入れ替えただけの形は、1回だけ計算する
      for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if (!done.has(x * 8 + y)) { const same = perm.map((p) => [mv(x, p), mv(y, p)]); same.forEach(([p, q]) => done.add(p * 8 + q)); forms.push([x, y, same]); }
      for (let it = 0; it < 40; it++) { let df = 0; for (let s = 2; s <= 2 * H; s++) for (let h = Math.max(1, s - H); h <= Math.min(H, s - 1); h++) for (const [x, y, same] of forms) {
        const v = solve(mat(h, s - h, x, y), ALL, ALL).v; df = Math.max(df, Math.abs(v - V[id(h, s - h, x, y)])); for (const [p, q] of same) V[id(h, s - h, p, q)] = v; } if (df < 1e-3) break; }
      const bits = (g) => g[0] | g[1] << 1 | g[2] << 2;
      G1.mat = (s) => mat(s.hp[s.att], s.hp[1 - s.att], bits(s.g[s.att]), bits(s.g[1 - s.att]));
    },
    eq(s) { if (!G1.mat) G1.table(); const M = G1.mat(s); return Object.assign(solve(M, ALL, ALL), { M }); },
    /* くせを見るための分け方: うらみのある物を選んだか */
    cls: (s, i) => (s.g[s.att][i] ? 1 : 0),
  };

  /* ---- 2 残り札 ----
     目3枚（1点）・歯2枚（2点）・毒1枚（3点）を持ち、交代で攻める。1枚ずつ同時に出す。
     同じ札なら攻めた側に、違えば守った側に、攻めた札の点が入る。6枚なくなったら配り直す。 */
  const G2 = {
    HP: 10, HAND: [3, 2, 1], DMG: [1, 2, 3],
    start: () => ({ hp: [G2.HP, G2.HP], h: [G2.HAND.slice(), G2.HAND.slice()], att: 0, over: -1 }),
    play(s, a, d) {
      const A = s.att, D = 1 - A, same = a === d, who = same ? A : D, power = G2.DMG[a];
      s.h[A][a]--; s.h[D][d]--; s.hp[who] = Math.max(0, s.hp[who] - power);
      if (!s.hp[who]) s.over = 1 - who;
      const empty = !s.h[A].some(Boolean); s.att = D;
      if (empty) { s.h = [G2.HAND.slice(), G2.HAND.slice()]; s.att = A; } // 次の配りは、もう片方から始まる
      const hit = !same; // 声は、同じ物を当てたらハンムラビ
      return { hit, power, who, dealt: empty, shout: same ? 'win' : 'lose' };
    },
    memo: new Map(),
    val(s) { if (s.over >= 0) return s.over === s.att ? 1 : 0; const k = [s.hp[s.att], s.hp[1 - s.att], ...s.h[s.att], ...s.h[1 - s.att]].join(); let v = G2.memo.get(k); if (v === undefined) { v = G2.eq(s).v; G2.memo.set(k, v); } return v; },
    mat(s) { const A = s.att, M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let a = 0; a < 3; a++) for (let d = 0; d < 3; d++) if (s.h[A][a] && s.h[1 - A][d]) {
      const n = { hp: s.hp.slice(), h: s.h.map((x) => x.slice()), att: A, over: -1 }; G2.play(n, a, d);
      const v = n.over >= 0 ? (n.over === A ? 1 : 0) : n.att === A ? G2.val(n) : 1 - G2.val(n); M[a][d] = v; } return M; },
    eq(s) { const f = (h) => ALL.filter((i) => h[i]), M = G2.mat(s); return Object.assign(solve(M, f(s.h[s.att]), f(s.h[1 - s.att])), { M }); },
    /* 攻める側の手札でいちばん強い物を選んだか */
    cls: (s, i) => (i === Math.max(...ALL.filter((t) => s.h[s.att][t])) ? 1 : 0),
  };

  /* ---- 3 うそ宣言 ----
     目・歯・毒が4枚ずつの山から5枚ずつ配る（2枚は伏せたまま）。交代で攻める。
     攻める側は札を1枚伏せて、何かを宣言する。守る側は自分の札から1枚出す。
     同じ札なら攻めた側が痛い（うそがばれたら2、本当なら1）。違えば守った側が痛い（うそに乗ったら1、本当を疑ったら2）。 */
  const G3 = {
    HP: 8, COPIES: 4, HANDN: 5,
    deal(s) { const d = []; for (let t = 0; t < 3; t++) for (let i = 0; i < G3.COPIES; i++) d.push(t); for (let i = d.length - 1; i > 0; i--) { const j = rnd(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
      s.h = [0, 1].map((p) => { const c = [0, 0, 0]; d.slice(p * G3.HANDN, (p + 1) * G3.HANDN).forEach((t) => c[t]++); return c; }); s.seen = [0, 0, 0]; },
    start() { const s = { hp: [G3.HP, G3.HP], att: 0, over: -1, log: [] }; G3.deal(s); return s; },
    pay: (a, say, d) => a === d ? (a === say ? -1 : -2) : (a === say ? 2 : 1), // 攻める側から見た点
    play(s, a, say, d) {
      const A = s.att, D = 1 - A, p = G3.pay(a, say, d), who = p < 0 ? A : D, power = Math.abs(p);
      s.h[A][a]--; s.h[D][d]--; s.seen[a]++; s.seen[d]++; s.log.push({ att: A, a, say, d });
      s.hp[who] = Math.max(0, s.hp[who] - power); if (!s.hp[who]) s.over = 1 - who;
      s.att = D; const dealt = !s.h[0].some(Boolean); if (dealt) G3.deal(s);
      return { hit: a !== d, power, who, lie: a !== say, dealt, shout: a === d ? 'win' : 'lose' };
    },
    /* 見えていない札から、相手の手札に物 t が何枚ありそうか（1枚以上ある見込みと、平均の枚数） */
    guess(s, me) {
      const un = [0, 1, 2].map((t) => G3.COPIES - s.seen[t] - s.h[me][t]), N = un[0] + un[1] + un[2], n = s.h[1 - me].reduce((a, b) => a + b, 0);
      return un.map((k) => { let none = 1; for (let i = 0; i < n; i++) none *= Math.max(0, N - k - i) / (N - i); return { has: 1 - none, avg: N ? n * k / N : 0 }; });
    },
  };

  /* ---- 考える人 ----
     lean: かくれたくせ（1なら無し、大きいほど素直な手が多い）。adapt: 相手のくせを覚えて裏をかくか。count: 残りの札を数えるか */
  function Mind(o) {
    o = Object.assign({ lean: 1, guardLean: 1, adapt: 1, count: 1, sharp: .5 }, o);
    const obs = { a: [0, 0], d: [0, 0] }, ex = { a: [0, 0], d: [0, 0] }, W = 2;
    const tilt = (p, cls, r1, r0) => { const q = p.map((x, i) => x * (cls(i) ? r1 : r0)), t = q.reduce((a, b) => a + b, 0); return q.map((x) => x / t); };
    const rate = (k) => (o.adapt ? [1, 0].map((c) => (obs[k][c] + W) / (ex[k][c] + W)) : [1, 1]);
    const learn = (k, p, cls, i) => { if (!p.some((x, j) => x > .02 && !cls(j)) || !p.some((x, j) => x > .02 && cls(j))) return; p.forEach((x, j) => ex[k][cls(j)] += x); obs[k][cls(i)]++; };
    const soft = (v, t) => { const m = Math.max(...v); return v.map((x) => Math.exp((x - m) / t)); };
    /* 仕返し・残り札: 釣り合いの手と、相手のくせへの答えを混ぜる */
    function table(G, s, atk) {
      const e = G.eq(s), cls = (i) => G.cls(s, i), base = atk ? e.p : e.q, foe = tilt(atk ? e.q : e.p, cls, ...rate(atk ? 'd' : 'a'));
      const ev = ALL.map((i) => ALL.reduce((t, j) => t + foe[j] * (atk ? e.M[i][j] : -e.M[j][i]), 0)), ok = (i) => !s.h || s.h[atk ? s.att : 1 - s.att][i] > 0;
      const br = soft(ALL.map((i) => (ok(i) ? ev[i] : -99)), G === G4 ? .12 : .02), n = br.reduce((a, b) => a + b, 0);
      let p = base.map((x, i) => (o.adapt ? (1 - o.sharp) * x + o.sharp * br[i] / n : x));
      p = p.map((x, i) => (ok(i) ? Math.max(x, o.lean !== 1 ? .06 : 0) : 0));
      return pick(tilt(p, cls, atk ? o.lean : o.guardLean, 1));
    }
    const TRUE = .36, BELIEVE = .56;
    const g3foe = (s, me, say, k) => { const b = k === 'a' ? TRUE : BELIEVE, [r1, r0] = rate(k), g = G3.guess(s, me), w = ALL.map((t) => (o.count ? (k === 'a' ? g[t].has : g[t].has) : 1) * (t === say ? b * r1 : (1 - b) / 2 * r0)), n = w.reduce((x, y) => x + y, 0); return n ? w.map((x) => x / n) : [1 / 3, 1 / 3, 1 / 3]; };
    return {
      attack: (G, s) => table(G, s, true), guard: (G, s) => table(G, s, false),
      seen(G, s, a, d, me) { const e = G.eq(s), cls = (i) => G.cls(s, i); if (s.att === me) learn('d', e.q, cls, d); else learn('a', e.p, cls, a); }, // 出し合う前の形で呼ぶ
      bluff(s) { const me = s.att, op = []; for (const a of ALL) if (s.h[me][a]) for (const say of ALL) { const q = g3foe(s, me, say, 'd'); op.push({ a, say, v: ALL.reduce((t, d) => t + q[d] * G3.pay(a, say, d), 0), c: a === say }); }
        const w = soft(op.map((x) => x.v), .3).map((x, i) => x * (op[i].c ? o.lean : 1)); return op[pick(w)]; },
      answer(s, say) { const me = 1 - s.att, q = g3foe(s, me, say, 'a'), v = ALL.map((d) => (s.h[me][d] ? -ALL.reduce((t, a) => t + q[a] * G3.pay(a, say, d), 0) : -99)); return pick(soft(v, .3).map((x, i) => (s.h[me][i] ? x * (i === say ? o.guardLean : 1) : 0))); },
      seen3(att, me, a, say, d) { if (att === me) learn('d', [1 - BELIEVE, BELIEVE], (i) => i, d === say ? 1 : 0); else learn('a', [1 - TRUE, TRUE], (i) => i, a === say ? 1 : 0); },
    };
  }
  /* 相手のくせ。1戦ごとに1つ選ばれ、画面には出さない */
  const TYPES = { sunao: { lean: 2.6, guardLean: 1.8 }, hinekure: { lean: .4, guardLean: .6 }, youjin: { lean: 1, guardLean: 2.6 }, itsumo: {} };

  /* ---- 4 目には目を ----
     攻めラウンドと守りラウンドを、3回投げるごとに交代する。攻める側が目・歯・毒の山を1つ投げ、守る側は1つ出す。
     同じ物なら、投げた数だけ守る側がへり、その山は1つに戻る。違えば何もへらず、投げた物が1つふえる。
     へる数がいつも同じだと、でたらめに選んでも負けにくい（読み合いにならない）ので、山の大きさで差をつけている */
  const G4 = {
    HP: 8, CAP: 5, THROWS: 3,
    start: () => ({ hp: [G4.HP, G4.HP], g: [[1, 1, 1], [1, 1, 1]], att: 0, left: G4.THROWS, over: -1 }),
    next: (g, a, hit) => g.map((n, t) => (t === a ? (hit ? 1 : Math.min(G4.CAP, n + 1)) : n)),
    play(s, a, d) {
      const A = s.att, D = 1 - A, hit = a === d, power = hit ? s.g[A][a] : 0;
      s.hp[D] = Math.max(0, s.hp[D] - power); if (!s.hp[D]) s.over = A;
      s.g[A] = G4.next(s.g[A], a, hit); s.left--;
      const turn = !s.left; if (turn) { s.left = G4.THROWS; s.att = D; }
      return { hit, power, who: D, turn, shout: hit ? 'win' : 'lose' };
    },
    /* 山の形ごとの、この先でへらせる数の見込み。とどめをさせる山には重みを足す */
    mat: (g, hp) => ALL.map((a) => ALL.map((d) => { const hit = a === d; return (hit ? Math.min(g[a], hp) + (g[a] >= hp ? 5 : 0) : 0) + .8 * G4.V[G4.next(g, a, hit)]; })),
    eq(s) {
      if (!G4.V) {
        const V = G4.V = {}, all = []; for (let x = 1; x <= G4.CAP; x++) for (let y = 1; y <= G4.CAP; y++) for (let z = 1; z <= G4.CAP; z++) all.push([x, y, z]);
        all.forEach((g) => { V[g] = 0; });
        for (let i = 0; i < 60; i++) { let df = 0; for (const g of all) { const v = solve(G4.mat(g, 99), ALL, ALL).v; df = Math.max(df, Math.abs(v - V[g])); V[g] = v; } if (df < .01) break; }
      }
      const M = G4.mat(s.g[s.att], s.hp[1 - s.att]); return Object.assign(solve(M, ALL, ALL), { M });
    },
    /* いちばん大きい山の物を選んだか */
    cls: (s, i) => (s.g[s.att][i] === Math.max(...s.g[s.att]) ? 1 : 0),
  };
  const TYPES4 = { sunao: { lean: 2.4, guardLean: .45, sharp: .75 }, hinekure: { lean: .45, guardLean: 2.2, sharp: .75 }, youjin: { guardLean: .35, sharp: .75 }, itsumo: { sharp: .75 } };

  const api = { T, rnd, pick, solve, G1, G2, G3, G4, Mind, TYPES, TYPES4 };
  if (typeof module !== 'undefined') module.exports = api; else root.HR = api;
})(this);
