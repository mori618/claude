/* 自動の対戦。node tools/sim.js [回数] で、読む人と読まない人の勝つ割合を出す */
const { G1, G2, G3, G4, Mind, TYPES, TYPES4, rnd } = require('../js/rules.js');
const N = +process.argv[2] || 4000, ALL = [0, 1, 2];
const has = (s, p) => ALL.filter((t) => !s.h || s.h[p][t]);
const any = (a) => a[rnd(a.length)];
const randomMan = () => ({ attack: (G, s) => any(has(s, s.att)), guard: (G, s) => any(has(s, 1 - s.att)), seen() {}, seen3() {}, bluff: (s) => ({ a: any(has(s, s.att)), say: rnd(3) }), answer: (s) => any(has(s, 1 - s.att)) });
/* いつも素直: 仕返し・いちばん強い札・本当のことを言う。守りはいちばん危ない物・宣言を信じる */
const straight = () => ({ attack: (G, s) => { const c = has(s, s.att), f = c.filter((i) => G.cls(s, i)); return any(f.length ? f : c); }, guard: (G, s) => { const c = has(s, 1 - s.att), f = c.filter((i) => (G === G4 ? s.g[s.att][i] === Math.min(...s.g[s.att]) : G.cls(s, i))); return any(f.length ? f : c); }, seen() {}, seen3() {},
  bluff: (s) => { const a = any(has(s, s.att)); return { a, say: a }; }, answer: (s, say) => { const c = has(s, 1 - s.att); return c.includes(say) ? say : any(c); } });
function match(G, P) {
  const s = G.start(); s.att = rnd(2); const st = { n: 0, win: 0, lose: 0, first: s.att, lead: 0 }; let ld = -1;
  while (s.over < 0 && st.n < 300) {
    const A = s.att, D = 1 - A; let r;
    if (G === G3) { const b = P[A].bluff(s), d = P[D].answer(s, b.say); r = G.play(s, b.a, b.say, d); P[0].seen3(A, 0, b.a, b.say, d); P[1].seen3(A, 1, b.a, b.say, d); }
    else { const a = P[A].attack(G, s), d = P[D].guard(G, s); P[0].seen(G, s, a, d, 0); P[1].seen(G, s, a, d, 1); r = G.play(s, a, d); }
    st.n++; if (r.shout) st[r.shout]++; const l = s.hp[0] > s.hp[1] ? 0 : s.hp[1] > s.hp[0] ? 1 : ld; if (ld >= 0 && l !== ld) st.lead++; ld = l;
  }
  st.w = s.over; return st;
}
function run(name, G, a, b, n = N) { const t = { n: 0, win: 0, lose: 0, lead: 0, first: 0, w: 0 }; for (let i = 0; i < n; i++) { const m = match(G, [a(), b()]); for (const k of ['n', 'win', 'lose', 'lead']) t[k] += m[k]; t.first += m.w === m.first; t.w += m.w === 0; }
  const f = (x, d = 1) => (x / n).toFixed(d); console.log(`${name}: 勝ち ${(100 * t.w / n).toFixed(1)}%  手数 ${f(t.n)}  ハンムラビ ${f(t.win)}  ビラはんむ ${f(t.lose)}  逆転 ${f(t.lead)}  先手勝ち ${(100 * t.first / n).toFixed(1)}%`); }
let types = TYPES; const cpu = () => Mind(types[any(Object.keys(types))]), reader = () => Mind({ sharp: .85 }), nocount = () => Mind({ count: 0, sharp: .85 }), noadapt = () => Mind({ adapt: 0 });
for (const [nm, G] of [['仕返し', G1], ['残り札', G2], ['うそ宣言', G3], ['目には目を', G4]].filter((x) => !process.argv[3] || x[0] === process.argv[3])) {
  console.log('== ' + nm); types = G === G4 ? TYPES4 : TYPES;
  run('でたらめ   対 相手', G, randomMan, cpu); run('いつも素直 対 相手', G, straight, cpu); run('くせを読まない 対 相手', G, noadapt, cpu); run('くせを読む 対 相手', G, reader, cpu);
  if (G === G3) run('札を数えない 対 相手', G, nocount, cpu);
  run('くせを読む 対 いつも素直', G, reader, straight);
}
