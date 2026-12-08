// Ad consent on a shared host: one origin-wide consent key leaks a "yes" to every
// tenant (faded, coral x) -> grants scoped per tenant, with a privacy signal that
// overrides any saved grant -> each tenant page only loads ad tags it may load (amber payoff).
const { C, frame, card, chrome, line, para, badge, toggle, pill, wire, imgph } = require('../tools/cover/kit');

module.exports = () => {
  let s = '';

  // Left (before): one shared consent key fanning out to every tenant.
  s += '<g opacity="0.6">';
  s += card(110, 150, 400, 610, { shadow: false, dash: '6 6', stroke: C.edge2 });
  s += chrome(110, 150, 400, { bar: 120 });
  s += line(140, 210, 150, { fill: C.sk2 }) + line(140, 232, 100);
  // the single shared key
  s += card(140, 280, 340, 96, { shadow: false, stroke: C.edge2 });
  s += badge(186, 328, 24, 'lock', { fill: C.sk, ink: C.ink });
  s += line(226, 312, 120, { fill: C.sk2, h: 12 });
  s += line(226, 338, 200, { h: 12 });
  // three tenants all inheriting that yes
  [440, 540, 640].forEach((y) => {
    s += wire([[180, 376], [180, y + 38], [220, y + 38]], { dash: '5 7', color: C.ink, op: 0.8, end: 'arrow' });
    s += card(220, y, 260, 76, { shadow: false, stroke: C.edge2 });
    s += badge(258, y + 38, 18, 'user', { fill: C.sk, ink: C.ink });
    s += line(290, y + 24, 110, { fill: C.sk2 }) + line(290, y + 44, 70);
    s += badge(446, y + 38, 14, 'check', { fill: C.sk, ink: C.ink });
  });
  s += '</g>';
  s += badge(510, 150, 24, 'x', { fill: C.coralL, ink: C.coral, stroke: '#fff' });

  s += wire([[510, 455], [640, 455]], { end: 'arrow' });

  // Middle (mechanism): privacy-signal switch on top, then one key per tenant.
  s += card(640, 150, 440, 610) + chrome(640, 150, 440, { bar: 110 });
  s += card(670, 210, 380, 90, { shadow: 'sh2', stroke: C.teal });
  s += badge(716, 255, 24, 'lock', { fill: C.tealL, ink: C.tealD });
  s += line(756, 238, 150, { fill: C.sk2, h: 12 });
  s += line(756, 262, 100, { h: 10 });
  s += toggle(990, 245, true);
  const rows = [
    [340, 'check', 'good'],
    [460, 'x', 'none'],
    [580, 'check', 'good'],
  ];
  rows.forEach(([y, g, tone]) => {
    s += card(670, y, 380, 96, { shadow: 'sh2' });
    s += badge(716, y + 48, 22, 'org', { fill: C.tealXL, ink: C.tealD });
    s += line(756, y + 28, 110, { fill: C.sk2, h: 12 });
    s += line(756, y + 54, 160, { h: 10 });
    s += pill(930, y + 40, 70, tone);
    s += badge(1022, y + 48, 14, g, g === 'check' ? { fill: C.tealL, ink: C.tealD } : { fill: C.sk, ink: C.ink });
  });
  s += para(680, 712, 300, [0.8, 0.55], { gap: 18 });

  s += wire([[1080, 455], [1210, 455]], { end: 'arrow' });

  // Right (result): tenant pages, ad slot loaded only where allowed.
  s += card(1210, 150, 420, 620) + chrome(1210, 150, 420, { bar: 150 });
  s += line(1245, 212, 200, { fill: C.teal, h: 14 }) + line(1245, 240, 140);
  [[290, true], [430, false], [570, true]].forEach(([y, ok]) => {
    s += card(1245, y, 350, 118, { shadow: 'sh2' });
    s += para(1270, y + 26, 170, [1, 0.8, 0.6], { gap: 22 });
    if (ok) {
      s += imgph(1460, y + 18, 110, 82);
    } else {
      s += `<rect x="1460" y="${y + 18}" width="110" height="82" rx="6" fill="none" stroke="${C.edge2}" stroke-width="1.5" stroke-dasharray="5 5"/>`;
      s += badge(1515, y + 59, 14, 'lock', { fill: C.sk, ink: C.ink });
    }
  });
  s += badge(1600, 190, 24, 'spark', { fill: C.amberL, ink: C.amber, stroke: '#fff' });

  return frame(s);
};
