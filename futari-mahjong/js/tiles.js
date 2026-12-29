// 牌の絵（自分で描いた物）。最初に全部を symbol にしておき、使う所では use で呼ぶ
(function () {
'use strict';
const W = 46, H = 62, INK = '#22302b', RED = '#b3261e', GRN = '#1f7044', BLU = '#2560a6', PAPER = '#fbf7ea';
const PIP = { 1: [[.5, .5]], 2: [[.5, .24], [.5, .76]], 3: [[.24, .2], [.5, .5], [.76, .8]], 4: [[.28, .25], [.72, .25], [.28, .75], [.72, .75]], 5: [[.26, .22], [.74, .22], [.5, .5], [.26, .78], [.74, .78]], 6: [[.3, .2], [.7, .2], [.3, .54], [.7, .54], [.3, .82], [.7, .82]], 7: [[.22, .14], [.5, .24], [.78, .34], [.3, .6], [.7, .6], [.3, .85], [.7, .85]], 8: [[.3, .13], [.7, .13], [.3, .38], [.7, .38], [.3, .62], [.7, .62], [.3, .87], [.7, .87]], 9: [[.2, .17], [.5, .17], [.8, .17], [.2, .5], [.5, .5], [.8, .5], [.2, .83], [.5, .83], [.8, .83]] };
const BAR = { 1: [[.5, .5]], 2: [[.5, .26], [.5, .74]], 3: [[.5, .26], [.27, .74], [.73, .74]], 4: [[.29, .26], [.71, .26], [.29, .74], [.71, .74]], 5: [[.21, .26], [.79, .26], [.5, .5], [.21, .74], [.79, .74]], 6: [[.2, .26], [.5, .26], [.8, .26], [.2, .74], [.5, .74], [.8, .74]], 7: [[.5, .15], [.2, .5], [.5, .5], [.8, .5], [.2, .84], [.5, .84], [.8, .84]], 8: [[.16, .26], [.39, .26], [.61, .26], [.84, .26], [.16, .74], [.39, .74], [.61, .74], [.84, .74]], 9: [[.2, .17], [.5, .17], [.8, .17], [.2, .5], [.5, .5], [.8, .5], [.2, .83], [.5, .83], [.8, .83]] };
const KAN = '一二三四五六七八九', HON = '東南西北白發中';
const txt = (y, s, z, c) => `<text x="${W / 2}" y="${y}" font-size="${z}" font-weight="900" fill="${c}" text-anchor="middle">${s}</text>`;
function face(t) {
  if (t >= 27) { if (t === 31) return `<rect x="9" y="11" width="28" height="38" rx="3" fill="none" stroke="${BLU}" stroke-width="3"/>`; return txt(44, HON[t - 27], 35, t === 32 ? GRN : t === 33 ? RED : INK); }
  const n = t % 9 + 1; let s = '';
  if (t < 9) return txt(28, KAN[n - 1], 25, INK) + txt(54, '萬', 24, RED);
  const X = a => 4 + a * (W - 8), Y = b => 4 + b * (H - 10);
  if (t < 18) { const R = n === 1 ? 14 : n === 2 ? 9 : n <= 4 ? 7.6 : n <= 6 ? 6.6 : 5.6; for (const [a, b] of PIP[n]) { const red = n === 1 || (n === 5 && a === .5) || (n === 7 && b < .4) || (n === 9 && b === .5) || (n === 3 && a === .5) || (n === 6 && b > .4); const c = red ? RED : BLU; s += `<circle cx="${X(a)}" cy="${Y(b)}" r="${R}" fill="${c}"/><circle cx="${X(a)}" cy="${Y(b)}" r="${R * .42}" fill="${PAPER}"/>`; } return s; }
  const h = n === 1 ? 32 : n <= 6 || n === 8 ? 19 : 13.5, w = n === 1 ? 9 : 5.4;
  for (const [a, b] of BAR[n]) { const red = (n === 5 && a === .5) || (n === 7 && b < .3) || (n === 9 && a === .5); const c = red ? RED : GRN; s += `<rect x="${X(a) - w / 2}" y="${Y(b) - h / 2}" width="${w}" height="${h}" rx="${w / 2}" fill="${c}"/><rect x="${X(a) - w * .85}" y="${Y(b) - w * .17}" width="${w * 1.7}" height="${w * .34}" rx="${w * .17}" fill="${c}"/>`; }
  return s;
}
let defs = ''; for (let t = 0; t < 34; t++) defs += `<symbol id="t${t}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" rx="6" fill="#bda97b"/><rect width="${W}" height="${H - 3}" rx="6" fill="${PAPER}"/>${face(t)}</symbol>`;
defs += `<symbol id="tb" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" rx="6" fill="#a8752a"/><rect width="${W}" height="${H - 3}" rx="6" fill="#d79a3c"/></symbol>`;
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${defs}</svg>`);
// cls: 見た目の区別（rot 横向き、tg ツモ切り、gone 鳴かれた、hot 印）
window.Tiles = { svg: (t, cls) => `<svg class="t ${cls || ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t === 'b' ? '伏せた牌' : Rules.tileName(t)}"><use href="#t${t}"/></svg>` };
})();
