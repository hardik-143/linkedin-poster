// Stop storing full Lighthouse reports:
// heavy reports full of screenshots (faded, removed) -> extract failing audits -> small database rows
// -> in-app issue list, with a link out for the full report.
const { C, frame, card, chrome, line, para, badge, pill, wire, imgph, code } = require('../tools/cover/kit');

module.exports = () => {
  let s = '';

  // Left: a stack of heavy reports (faded, dashed) full of screenshots.
  s += '<g opacity="0.5">';
  s += card(150, 110, 380, 640, { shadow: false, dash: '6 6', stroke: C.edge2 });
  s += card(130, 130, 380, 640, { shadow: false, dash: '6 6', stroke: C.edge2 });
  s += '</g>';
  s += '<g opacity="0.62">';
  s += card(110, 150, 380, 640, { shadow: 'sh2', stroke: C.edge2 }) + chrome(110, 150, 380, { bar: 120 });
  s += line(140, 206, 150, { fill: C.sk2 }) + line(140, 226, 100);
  // full-page screenshot strip (tall image) + filmstrip thumbnails
  s += imgph(140, 256, 150, 330, { fill: C.sk, ink: C.ink });
  for (let i = 0; i < 4; i++) s += imgph(310, 256 + i * 84, 150, 72, { fill: C.sk, ink: C.ink });
  s += imgph(140, 606, 320, 90, { fill: C.sk, ink: C.ink });
  s += para(140, 718, 320, [1, 0.8, 0.55], { gap: 18 });
  s += '</g>';
  s += badge(478, 162, 24, 'x', { fill: C.coralL, ink: C.coral, stroke: '#fff' });

  // Left -> extractor
  s += wire([[490, 450], [610, 450]], { end: 'arrow' });

  // Middle top: extractor (pull failing audits out of the JSON)
  s += card(610, 300, 280, 300);
  s += badge(660, 348, 24, 'code');
  s += line(698, 340, 140, { fill: C.sk2 }) + line(698, 358, 90);
  s += code(640, 400, [
    [0, [5, C.tealL], [9, C.sk2]],
    [1, [7, C.sk], [6, C.tealL]],
    [1, [4, C.sk2], [10, C.sk]],
    [2, [8, C.sk], [5, C.amberL]],
    [1, [6, C.sk2]],
    [0, [3, C.tealL]],
  ], { lh: 26, cw: 9 });

  // Extractor -> database
  s += wire([[750, 600], [750, 660]], { end: 'arrow' });
  s += card(660, 660, 180, 120, { shadow: 'sh2' });
  s += badge(750, 720, 30, 'server');

  // Database -> app
  s += wire([[840, 720], [960, 720], [960, 470], [1030, 470]], { end: 'arrow' });

  // Right: app window with a compact issue list
  s += card(1030, 120, 600, 690) + chrome(1030, 120, 600, { bar: 170 });
  s += line(1065, 186, 240, { fill: C.teal, h: 14 }) + line(1065, 214, 180);
  // score row
  [0, 1, 2].forEach((i) => {
    const x = 1065 + i * 180;
    s += card(x, 250, 160, 90, { shadow: false, stroke: C.edge });
    s += `<circle cx="${x + 40}" cy="295" r="24" fill="none" stroke="${C.sk}" stroke-width="7"/>`;
    s += `<path d="M${x + 40} 271 a24 24 0 1 1 ${-20} ${37}" fill="none" stroke="${i === 1 ? C.amber : C.teal}" stroke-width="7" stroke-linecap="round"/>`;
    s += line(x + 78, 284, 60, { fill: C.sk2 }) + line(x + 78, 302, 40);
  });
  // issue rows
  const tones = ['bad', 'warn', 'warn', 'none', 'none'];
  tones.forEach((t, i) => {
    const y = 370 + i * 78;
    s += card(1065, y, 530, 62, { shadow: false, stroke: C.edge });
    s += badge(1097, y + 31, 16, t === 'none' ? 'check' : 'doc', t === 'none' ? {} : { fill: C.sk, ink: C.ink });
    s += line(1128, y + 18, [220, 260, 190, 240, 200][i], { fill: C.sk2 }) + line(1128, y + 36, [140, 120, 160, 110, 130][i]);
    s += pill(1440, y + 23, 70, t === 'none' ? 'good' : t);
    if (i === 0) s += badge(1557, y + 31, 15, 'link');
  });

  // payoff accent
  s += badge(1592, 192, 24, 'spark', { fill: C.amberL, ink: C.amber, stroke: '#fff' });

  return frame(s);
};
