// Typed Markdown that CommonMark folds into one paragraph:
// merged blob (faded, removed) -> typed lines + a normaliser that inserts blank lines / hard breaks
// -> rendered page with a heading and a proper numbered list.
const { C, frame, card, chrome, line, para, badge, wire, code } = require('../tools/cover/kit');

module.exports = () => {
  let s = '';

  // LEFT: what the page showed before: heading and questions run together in one paragraph.
  s += '<g opacity="0.6">';
  s += card(110, 160, 380, 610, { shadow: 'sh2', stroke: C.edge2, dash: '7 6' }) + chrome(110, 160, 380, { bar: 110 });
  // one dense block: heading bar flowing straight into text, tiny inline "numbers" lost in the line
  const rows = [
    [[140, 120, C.sk2], [268, 180, C.sk]],
    [[140, 14, C.sk2], [160, 270, C.sk]],
    [[140, 200, C.sk], [348, 14, C.sk2], [368, 80, C.sk]],
    [[140, 300, C.sk]],
    [[140, 90, C.sk], [238, 14, C.sk2], [258, 190, C.sk]],
    [[140, 310, C.sk]],
    [[140, 240, C.sk], [388, 14, C.sk2]],
    [[140, 290, C.sk]],
    [[140, 170, C.sk], [318, 120, C.sk]],
    [[140, 260, C.sk]],
    [[140, 310, C.sk]],
    [[140, 150, C.sk]],
  ];
  rows.forEach((r, i) => r.forEach(([x, w, f]) => { s += line(x, 230 + i * 26, w, { fill: f, h: 11 }); }));
  s += para(140, 580, 320, [1, 0.9, 0.95, 0.6], { gap: 26, h: 11 });
  s += '</g>';
  s += badge(478, 172, 24, 'x', { fill: C.coralL, ink: C.coral, stroke: '#fff' });

  // LEFT -> MIDDLE
  s += wire([[490, 465], [580, 465]], { end: 'arrow' });

  // MIDDLE: the typed text, with blank lines inserted by the normaliser (teal bands)
  s += card(580, 150, 430, 630) + chrome(580, 150, 430, { bar: 120 });
  s += badge(628, 222, 24, 'code');
  s += line(666, 212, 160, { fill: C.sk2 }) + line(666, 230, 100);
  const typed = [
    ['h', 200],
    ['gap'],
    ['n', 250],
    ['gap'],
    ['n', 210],
    ['t', 280],
    ['gap'],
    ['n', 240],
    ['t', 190],
  ];
  let y = 280;
  typed.forEach(([k, w]) => {
    if (k === 'gap') {
      s += `<rect x="606" y="${y}" width="378" height="26" rx="6" fill="${C.tealXL}" stroke="${C.tealL}" stroke-width="1.5" stroke-dasharray="5 4"/>`;
      s += `<path d="M616 ${y + 13} h18 m-6 -6 l6 6 l-6 6" fill="none" stroke="${C.teal}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
      y += 40;
      return;
    }
    if (k === 'h') { s += `<rect x="612" y="${y}" width="14" height="14" rx="3" fill="${C.sk2}"/>` + line(636, y + 1, w, { fill: C.sk2, h: 13 }); }
    if (k === 'n') { s += `<rect x="612" y="${y - 1}" width="18" height="16" rx="4" fill="${C.amber}" opacity="0.75"/>` + line(640, y + 2, w, { fill: C.sk, h: 11 }); }
    if (k === 't') { s += line(640, y + 2, w, { fill: C.sk, h: 11 }) + `<rect x="${640 + w + 8}" y="${y + 4}" width="7" height="7" rx="2" fill="${C.teal}"/><rect x="${640 + w + 19}" y="${y + 4}" width="7" height="7" rx="2" fill="${C.teal}"/>`; }
    y += 40;
  });
  // stored text stays the same: small database badge under the card
  s += card(690, 668, 210, 66, { shadow: false, stroke: C.edge });
  s += badge(730, 701, 20, 'server');
  s += line(762, 690, 110, { fill: C.sk2 }) + line(762, 708, 80);

  // MIDDLE -> RIGHT
  s += wire([[1010, 465], [1100, 465]], { end: 'arrow' });

  // RIGHT: rendered page: real heading, real numbered list
  s += card(1100, 120, 530, 690) + chrome(1100, 120, 530, { bar: 160 });
  s += line(1138, 186, 260, { fill: C.teal, h: 18 });
  s += para(1138, 226, 450, [1, 0.72], { gap: 20 });
  [0, 1, 2].forEach((i) => {
    const yy = 300 + i * 108;
    s += `<circle cx="${1160}" cy="${yy + 18}" r="18" fill="${C.tealL}"/>`;
    s += `<rect x="${1154}" y="${yy + 9}" width="12" height="18" rx="3" fill="${C.teal}" opacity="0.85"/>`;
    s += line(1196, yy + 6, [300, 260, 330][i], { fill: C.sk2, h: 12 });
    s += para(1196, yy + 32, 380, [0.95, 0.7], { gap: 20 });
  });
  s += line(1138, 640, 220, { fill: C.sk2, h: 14 });
  s += para(1138, 676, 450, [1, 0.9, 0.55], { gap: 20 });

  // payoff accent
  s += badge(1592, 190, 24, 'check', { fill: C.amberL, ink: C.amber, stroke: '#fff' });

  return frame(s);
};
