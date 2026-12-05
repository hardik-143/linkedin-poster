// Scripted demo recordings with Playwright:
// a take where the drawn cursor was nudged by a real mouse (faded, removed)
// -> compare what the script sent with what the page saw, timed to the narration
// -> clean take: highlight ring first, cursor resting, video ready.
const { C, frame, card, chrome, line, para, badge, pill, wire, imgph, code } = require('../tools/cover/kit');

function cursor(x, y, col) {
  return `<path d="M${x} ${y} l0 30 l8 -7 l6 13 l6 -3 l-6 -12 l11 -1 z" fill="${col}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`;
}

module.exports = () => {
  let s = '';

  // Left: the broken take (faded browser window, jittery cursor path)
  s += '<g opacity="0.6">';
  s += card(110, 170, 420, 560, { shadow: 'sh2', stroke: C.edge2, dash: '7 6' }) + chrome(110, 170, 420, { bar: 140 });
  s += line(145, 236, 170, { fill: C.sk2 }) + line(145, 256, 120);
  s += imgph(145, 290, 350, 150, { fill: C.sk, ink: C.ink });
  [0, 1, 2].forEach((i) => { s += card(145, 470 + i * 72, 350, 56, { shadow: false, stroke: C.edge }) + line(170, 490 + i * 72, 200 - i * 30, { fill: C.sk2 }) + line(170, 506 + i * 72, 120); });
  s += `<path d="M190 380 L250 340 L232 402 L300 352 L286 420 L350 372 L338 446 L420 500" fill="none" stroke="${C.coral}" stroke-width="2.5" stroke-dasharray="5 5" stroke-linejoin="round"/>`;
  s += cursor(420, 500, C.ink);
  s += '</g>';
  s += badge(512, 186, 24, 'x', { fill: C.coralL, ink: C.coral, stroke: '#fff' });

  s += wire([[530, 450], [640, 450]], { end: 'arrow' });

  // Middle: verification + timeline card
  s += card(640, 210, 420, 480);
  s += badge(690, 260, 24, 'code');
  s += line(728, 250, 150, { fill: C.sk2 }) + line(728, 268, 100);
  // two columns: sent vs seen
  s += card(675, 310, 165, 220, { shadow: false, stroke: C.edge, fill: C.tealXL });
  s += card(860, 310, 165, 220, { shadow: false, stroke: C.edge });
  for (let i = 0; i < 6; i++) {
    s += line(695, 335 + i * 30, [90, 110, 80, 100, 95, 70][i], { fill: C.tealL });
    s += line(880, 335 + i * 30, [90, 110, 80, 100, 95, 70][i], { fill: i === 3 ? C.coralL : C.sk });
  }
  s += badge(1002, 429, 13, 'x', { fill: C.coralL, ink: C.coral });
  // timeline with cue marks
  s += line(675, 590, 350, { fill: C.sk, h: 8 });
  s += line(675, 590, 210, { fill: C.tealL, h: 8 });
  [[740, C.teal], [850, C.amber], [960, C.teal]].forEach(([x, col]) => { s += `<rect x="${x - 3}" y="572" width="6" height="44" rx="3" fill="${col}"/>`; });
  s += badge(700, 650, 18, 'clock');
  s += line(730, 645, 160, { fill: C.sk2 }) + line(730, 661, 110);

  s += wire([[1060, 450], [1150, 450]], { end: 'arrow' });

  // Right: the clean take (video frame) with a highlight ring and a resting cursor
  s += card(1150, 140, 480, 640) + chrome(1150, 140, 480, { bar: 160 });
  s += line(1185, 206, 200, { fill: C.teal, h: 14 }) + line(1185, 234, 150);
  s += imgph(1185, 266, 410, 160);
  [0, 1, 2].forEach((i) => {
    const y = 450 + i * 80;
    s += card(1185, y, 410, 62, { shadow: false, stroke: C.edge });
    s += badge(1215, y + 31, 15, i === 1 ? 'check' : 'doc', i === 1 ? {} : { fill: C.sk, ink: C.ink });
    s += line(1245, y + 20, [210, 240, 180][i], { fill: C.sk2 }) + line(1245, y + 38, [130, 150, 110][i]);
    s += pill(1500, y + 23, 70, i === 1 ? 'good' : 'none');
  });
  // highlight ring around the middle row
  s += `<rect x="1175" y="520" width="430" height="82" rx="14" fill="none" stroke="${C.amber}" stroke-width="4"/>`;
  s += cursor(1540, 690, C.tealD);
  // play button + payoff accent
  s += `<circle cx="1590" cy="190" r="26" fill="${C.amberL}" stroke="#fff" stroke-width="1.5"/><path d="M1582 178 l20 12 l-20 12 z" fill="${C.amber}"/>`;

  return frame(s);
};
