// Row-order masonry: CSS columns read down the first column (faded, removed)
// -> grid with 4px rows, each card spans ceil((h+gap)/4) rows, measured by a ResizeObserver
// -> masonry that reads across: 1 | 2, then each next card under the shorter column.
const { C, frame, card, chrome, line, para, badge, wire, imgph } = require('../tools/cover/kit');

// draw a small content card (skeleton) at x,y,w,h
function tile(x, y, w, h, o = {}) {
  let s = card(x, y, w, h, { shadow: 'sh2', r: 8, stroke: o.stroke ?? C.edge, fill: o.fill, dash: o.dash });
  if (o.img && h > 90) s += imgph(x + 12, y + 12, w - 24, Math.min(70, h - 50), { fill: o.imgFill, ink: o.imgInk });
  const ty = o.img && h > 90 ? y + Math.min(70, h - 50) + 24 : y + 16;
  s += line(x + 14, ty, (w - 28) * 0.45, { fill: C.sk2 });
  if (y + h - ty > 40) s += para(x + 14, ty + 20, w - 28, [1, 0.8].slice(0, Math.max(1, Math.floor((y + h - ty - 30) / 18))), { gap: 16 });
  return s;
}
// order pips: n small dots in the top-right corner, so the order shows without numbers
function pips(x, y, n, col) {
  let s = '';
  for (let i = 0; i < n; i++) s += `<circle cx="${x - i * 11}" cy="${y}" r="4" fill="${col}"/>`;
  return s;
}

module.exports = () => {
  let s = '';

  // LEFT: CSS columns, order runs down column one, then column two
  s += '<g opacity="0.6">';
  s += card(110, 150, 380, 630, { shadow: 'sh2', stroke: C.edge2, dash: '7 6' }) + chrome(110, 150, 380, { bar: 110 });
  const L = [
    [130, 205, 160, 170], [130, 390, 160, 120], [130, 525, 160, 230],
    [310, 205, 160, 110], [310, 330, 160, 210], [310, 555, 160, 200],
  ];
  L.forEach(([x, y, w, h], i) => { s += tile(x, y, w, h); s += pips(x + w - 14, y + 14, i + 1, C.sk2); });
  s += '</g>';
  // the wrong path: down, back up, down
  s += `<path d="M210 230 V 700 M210 700 C 240 640, 330 250, 390 230 M390 230 V 700" fill="none" stroke="${C.coral}" stroke-width="3" stroke-dasharray="8 7" stroke-linecap="round" opacity="0.85"/>`;
  s += badge(478, 162, 24, 'x', { fill: C.coralL, ink: C.coral, stroke: '#fff' });

  s += wire([[490, 465], [580, 465]], { end: 'arrow' });

  // MIDDLE: the mechanism, a grid of fine 4px rows; one card measured and spanned
  s += card(580, 150, 430, 630) + chrome(580, 150, 430, { bar: 120 });
  s += badge(628, 222, 24, 'code');
  s += line(666, 212, 150, { fill: C.sk2 }) + line(666, 230, 100);
  // fine row rules
  for (let y = 276; y <= 746; y += 12) s += `<line x1="606" y1="${y}" x2="984" y2="${y}" stroke="${C.tealL}" stroke-width="1.2"/>`;
  // two column guides
  s += `<rect x="606" y="276" width="180" height="470" fill="none" stroke="${C.teal}" stroke-width="1.2" stroke-dasharray="4 5" opacity="0.6"/>`;
  s += `<rect x="804" y="276" width="180" height="470" fill="none" stroke="${C.teal}" stroke-width="1.2" stroke-dasharray="4 5" opacity="0.6"/>`;
  s += tile(616, 288, 160, 204, { img: true, stroke: C.teal });
  s += tile(814, 288, 160, 132, { stroke: C.teal });
  s += tile(814, 432, 160, 168, { img: true, stroke: C.teal });
  s += tile(616, 504, 160, 228, { stroke: C.teal });
  // measuring bracket on the first card: height -> span
  s += `<path d="M596 288 h-8 V 492 h8" fill="none" stroke="${C.tealD}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += `<circle cx="588" cy="390" r="5" fill="${C.tealD}"/>`;
  // a ResizeObserver eye on the second card
  s += badge(960, 612, 20, 'chart', { fill: C.tealL, ink: C.tealD, stroke: '#fff' });

  s += wire([[1010, 465], [1100, 465]], { end: 'arrow' });

  // RIGHT: result, reads across: 1 | 2, then next card under the shorter column
  s += card(1100, 120, 530, 690) + chrome(1100, 120, 530, { bar: 160 });
  const R = [
    [1126, 176, 230, 210, true], [1374, 176, 230, 150, false],
    [1374, 342, 230, 200, true], [1126, 402, 230, 170, false],
    [1374, 558, 230, 226, false], [1126, 588, 230, 196, true],
  ];
  R.forEach(([x, y, w, h, img], i) => { s += tile(x, y, w, h, { img }); s += pips(x + w - 14, y + 14, i + 1, C.teal); });
  // the right path: zig-zag across, in reading order
  const ctr = R.map(([x, y, w, h]) => [x + w / 2, y + 56]);
  s += `<path d="${ctr.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ')}" fill="none" stroke="${C.teal}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>`;
  ctr.forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="6" fill="#fff" stroke="${C.teal}" stroke-width="2.5"/>`; });
  // payoff
  s += badge(1618, 132, 26, 'check', { fill: C.amberL, ink: C.amber, stroke: '#fff' });

  return frame(s);
};
