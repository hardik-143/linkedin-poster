// Live Google reviews instead of hand-typed testimonials:
// retired CMS quote blocks (faded, crossed out) -> review source + 2-day cache -> site with live review cards.
const { C, frame, card, chrome, line, para, badge, pill, wire } = require('../tools/cover/kit');

module.exports = () => {
  let s = '';

  // Left: CMS editor with hand-typed testimonial blocks, now retired.
  s += card(110, 170, 430, 560) + chrome(110, 170, 430, { bar: 120 });
  s += line(140, 230, 140, { fill: C.sk2 }) + line(140, 250, 90);
  s += '<g opacity="0.55">';
  [290, 430, 570].forEach((y, i) => {
    s += card(140, y, 370, 118, { shadow: false, dash: '6 6', stroke: C.edge2 });
    s += badge(182, y + 40, 18, 'quote', { fill: C.sk, ink: C.ink });
    s += para(214, y + 30, 260, [[0.95, 0.8, 0.6][i], 0.7], { gap: 20 });
    s += line(162, y + 86, 120, { fill: C.sk });
  });
  s += '</g>';
  [290, 430, 570].forEach((y) => { s += badge(510, y, 14, 'x', { fill: C.coralL, ink: C.coral, stroke: '#fff' }); });

  // Retired path: CMS -> server, dashed and faint.
  s += wire([[540, 470], [700, 470]], { dash: '5 7', color: C.ink, op: 0.5, end: 'none' });
  s += badge(620, 470, 15, 'x', { fill: C.coralL, ink: C.coral, stroke: '#fff' });

  // Review source (top) feeding the server.
  s += card(752, 168, 96, 96, { r: 48 }) + badge(800, 216, 32, 'star', { fill: C.amberL, ink: C.amber });
  s += wire([[800, 264], [800, 392]], { end: 'arrow' });

  // Server fetch with a 2-day cache.
  s += card(700, 392, 200, 176);
  s += badge(800, 446, 30, 'server');
  s += badge(742, 514, 14, 'clock', { fill: C.tealXL });
  s += line(764, 504, 98, { fill: C.sk2 }) + pill(764, 520, 70, 'good');

  // Server -> website.
  s += wire([[900, 480], [1010, 480]], { end: 'arrow' });

  // Right: website with live review cards.
  s += card(1010, 120, 620, 680) + chrome(1010, 120, 620, { bar: 180 });
  s += line(1045, 184, 250, { fill: C.teal, h: 14 }) + line(1045, 212, 180);
  // aggregate rating chip
  s += `<rect x="1424" y="174" width="172" height="44" rx="22" fill="${C.amberL}"/>`;
  for (let k = 0; k < 5; k++) s += badge(1450 + k * 28, 196, 16, 'star', { fill: 'none', ink: C.amber });
  // 2 x 3 review grid
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
    const x = 1045 + c * 290, y = 252 + r * 176;
    s += card(x, y, 260, 152, { shadow: 'sh2' });
    s += badge(x + 36, y + 38, 18, 'user', { fill: [C.tealL, C.sk, C.amberL][(r + c) % 3], ink: [C.tealD, C.ink, C.amber][(r + c) % 3] });
    s += line(x + 64, y + 26, [110, 90, 120, 100, 84, 116][r * 2 + c], { fill: C.sk2 });
    for (let k = 0; k < 5; k++) s += badge(x + 72 + k * 20, y + 52, 12, 'star', { fill: 'none', ink: (r * 2 + c === 3 && k === 4) ? C.sk2 : C.amber });
    s += para(x + 24, y + 82, 212, [[1, 0.9, 0.95, 1, 0.85, 0.92][r * 2 + c], 0.8, 0.5], { gap: 18 });
  }

  return frame(s);
};
