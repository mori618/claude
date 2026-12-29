/* 目・歯・毒の絵、石板のうら、顔。すべてこのゲームのために描いた SVG */
(function () {
  'use strict';
  const K = '#3b2314';
  const ICON = [
    // 目
    `<path d="M8 50C22 26 36 18 50 18s28 8 42 32C78 74 64 82 50 82S22 74 8 50Z" fill="#fff" stroke="${K}" stroke-width="5" stroke-linejoin="round"/><circle cx="50" cy="50" r="20" fill="#2f7fb8" stroke="${K}" stroke-width="4"/><circle cx="50" cy="50" r="9" fill="${K}"/><circle cx="57" cy="42" r="5.5" fill="#fff"/><path d="M14 28l8 8M33 13l5 10M67 13l-5 10M86 28l-8 8" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`,
    // 歯
    `<path d="M50 24C41 15 21 12 15 28c-5 14 3 24 6 36 3 11 3 25 11 25 9 0 7-24 18-24s9 24 18 24c8 0 8-14 11-25 3-12 11-22 6-36C79 12 59 15 50 24Z" fill="#fff" stroke="${K}" stroke-width="5" stroke-linejoin="round"/><path d="M50 24c5 5 10 7 16 7" fill="none" stroke="${K}" stroke-width="4" stroke-linecap="round"/><path d="M25 32c-2 6 0 12 2 17" fill="none" stroke="#cfe0ea" stroke-width="6" stroke-linecap="round"/>`,
    // 毒
    `<path d="M40 14h20v24c16 5 26 16 26 28 0 14-14 22-36 22S14 80 14 66c0-12 10-23 26-28Z" fill="#efe6ff" stroke="${K}" stroke-width="5" stroke-linejoin="round"/><path d="M18.500 60c9-6 17 4 29 0s22-5 34 0c1 2 1.500 4 1.500 6 0 12-13 19.500-33 19.500S17 78 17 66c0-2 .5-4 1.500-6Z" fill="#9a4fd0"/><rect x="35" y="7" width="30" height="13" rx="4" fill="#b06a35" stroke="${K}" stroke-width="5"/><path d="M50 55c-10 0-15 6-15 12 0 4 2 6 5 7v5h20v-5c3-1 5-3 5-7 0-6-5-12-15-12Z" fill="#fff"/><circle cx="44" cy="67" r="3.600" fill="${K}"/><circle cx="56" cy="67" r="3.600" fill="${K}"/><path d="M47 74v5M53 74v5" stroke="${K}" stroke-width="2.500"/>`,
  ];
  const icon = (t) => `<svg class="ic" viewBox="0 0 100 100" aria-hidden="true">${ICON[t]}</svg>`;
  const wedge = (x, y, r) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M-7-6h14L1.500 2v15h-3V2Z"/>`;
  const back = `<svg class="ic" viewBox="0 0 100 100" aria-hidden="true"><g fill="#9a6534">${[[22, 22, 0], [42, 22, 0], [70, 26, -90], [24, 52, -90], [56, 48, 0], [76, 48, 0], [22, 78, 0], [46, 82, -90], [76, 76, 0]].map((a) => wedge(...a)).join('')}</g></svg>`;
  const heart = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20C5 14.500 2 11 2 7a5 5 0 0 1 10-1.500A5 5 0 0 1 22 7c0 4-3 7.500-10 13Z"/></svg>';

  /* 顔。w = [目, 歯, 毒] のけが */
  const face = (who, w) => {
    const sick = w[2], skin = sick ? '#a9c98a' : who ? '#d99a63' : '#efbd8c', line = K;
    const eye = (x) => `<ellipse cx="${x}" cy="54" rx="7" ry="8" fill="#fff" stroke="${line}" stroke-width="2.500"/><circle cx="${x}" cy="55" r="3.800" fill="${line}"/>`;
    const eyes = eye(36) + (w[0] ? `<path d="M57 48l14 12M71 48L57 60" stroke="${line}" stroke-width="4" stroke-linecap="round"/>` : eye(64));
    const mouth = w[1]
      ? `<path d="M36 73h28c0 9-6 13-14 13s-14-4-14-13Z" fill="#7a2c22" stroke="${line}" stroke-width="2.500" stroke-linejoin="round"/><path d="M39 74h7v5h-7ZM55 74h7v5h-7Z" fill="#fff"/>`
      : `<path d="M36 73h28c0 9-6 13-14 13s-14-4-14-13Z" fill="#7a2c22" stroke="${line}" stroke-width="2.500" stroke-linejoin="round"/><path d="M38.500 74.500h23v5h-23Z" fill="#fff"/>`;
    const nose = `<path d="M50 54c-1 6-5 8-3 11h6" fill="none" stroke="${line}" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/>`;
    const body = who
      ? // 相手: 王さま（丸いかぶり物と、長いひげ）
        `<path d="M18 60c0 34 10 58 32 58s32-24 32-58Z" fill="#4a2c1a" stroke="${line}" stroke-width="3"/><path d="M30 98c4 3 7 3 10 0 4 3 7 3 10 0 4 3 7 3 10 0 4 3 7 3 10 0M34 108c5 3 8 3 11 0 3 3 7 3 10 0 3 3 6 3 11 0" fill="none" stroke="#7b5030" stroke-width="3" stroke-linecap="round"/><path d="M22 40h56v26c0 14-10 24-28 24S22 80 22 66Z" fill="${skin}" stroke="${line}" stroke-width="3"/><path d="M15 40C15 14 30 6 50 6s35 8 35 34Z" fill="#c9572f" stroke="${line}" stroke-width="3" stroke-linejoin="round"/><rect x="11" y="33" width="78" height="13" rx="6.500" fill="#f0b840" stroke="${line}" stroke-width="3"/><path d="M28 50l14-2M72 50l-14-2" stroke="${line}" stroke-width="4" stroke-linecap="round"/><path d="M50 67c-7-1-13 1-17 6 5 1 12 1 17-1 5 2 12 2 17 1-4-5-10-7-17-6Z" fill="#4a2c1a"/>`
      : // 自分: 町の人（はちまき）
        `<path d="M22 118c2-16 12-22 28-22s26 6 28 22Z" fill="#fff3dc" stroke="${line}" stroke-width="3"/><circle cx="19" cy="60" r="7" fill="${skin}" stroke="${line}" stroke-width="3"/><circle cx="81" cy="60" r="7" fill="${skin}" stroke="${line}" stroke-width="3"/><path d="M20 42c0-20 12-30 30-30s30 10 30 30v24c0 18-12 28-30 28S20 84 20 66Z" fill="${skin}" stroke="${line}" stroke-width="3"/><path d="M19 42C15 18 32 8 50 8s35 10 31 34Z" fill="#33241c" stroke="${line}" stroke-width="3" stroke-linejoin="round"/><rect x="17" y="33" width="66" height="11" rx="4" fill="#2f9aa8" stroke="${line}" stroke-width="3"/>`;
    return `<svg viewBox="4 2 92 118" aria-hidden="true">${body}${eyes}${nose}${mouth}</svg>`;
  };
  window.ART = { icon, back, heart, face };
})();
