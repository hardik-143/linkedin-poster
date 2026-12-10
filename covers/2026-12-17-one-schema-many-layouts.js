// One schema per section, one map: many per-layout schemas (faded, coral x)
// -> one section schema whose layout map lists fields per layout, in visual order
// -> the page and the editor form read in the same order, unused fields hidden (amber payoff).
const { C, frame, card, chrome, line, para, badge, toggle, pill, wire, imgph } = require('../tools/cover/kit');

// field marker colours, shared by map, page and form so the order reads across
const F = [C.teal, C.amber, '#7fc9bf', C.ink];
const chip = (x, y, i, w = 34) => `<rect x="${x}" y="${y}" width="${w}" height="16" rx="8" fill="${F[i]}"/>`;

module.exports = () => {
  let s = '';

  // Left (before): a pile of per-layout schemas.
  s += '<g opacity="0.6">';
  for (let k = 0; k < 4; k++) {
    const x = 110 + k * 22, y = 190 + k * 120;
    s += card(x, y, 300, 150, { shadow: false, dash: '6 6', stroke: C.edge2 });
    s += badge(x + 34, y + 36, 14, 'doc', { fill: C.sk, ink: C.ink });
    s += line(x + 60, y + 30, 120, { fill: C.sk2, h: 11 });
    s += para(x + 24, y + 72, 230, [0.9, 0.7], { gap: 20 });
  }
  s += '</g>';
  s += badge(468, 190, 24, 'x', { fill: C.coralL, ink: C.coral, stroke: '#fff' });

  s += wire([[480, 455], [600, 455]], { end: 'arrow' });

  // Middle (mechanism): one schema, one layout map.
  s += card(600, 150, 470, 610) + chrome(600, 150, 470, { bar: 120 });
  s += badge(640, 222, 18, 'code', { fill: C.tealL, ink: C.tealD });
  s += line(670, 216, 170, { fill: C.sk2, h: 12 });
  const rows = [[0, 1, 2, 3], [1, 0, 2], [2, 0, 3, 1], [0, 3]];
  rows.forEach((r, j) => {
    const y = 290 + j * 110;
    const active = j === 0;
    s += card(630, y, 410, 86, { shadow: active ? 'sh2' : false, stroke: active ? C.teal : C.edge, fill: active ? C.tealXL : C.card });
    s += pill(652, y + 35, 70, active ? 'good' : 'none');
    r.forEach((fi, i) => { s += chip(746 + i * 64, y + 35, fi, 52); });
  });

  // wires from the active row to page and form
  s += wire([[1040, 333], [1120, 333], [1120, 265], [1190, 265]], { end: 'arrow' });
  s += wire([[1040, 333], [1120, 333], [1120, 580], [1190, 580]], { end: 'arrow' });

  // Right top (result): the rendered section, fields in visual order.
  s += card(1190, 150, 440, 250) + chrome(1190, 150, 440, { bar: 110 });
  s += imgph(1215, 205, 170, 170);
  s += chip(1410, 210, 1, 70); // badge on the page
  s += line(1410, 248, 190, { fill: F[2], h: 14 });
  s += line(1410, 274, 150, { fill: F[2], h: 14 });
  s += para(1410, 306, 195, [1, 0.85], { gap: 18, fill: C.sk2 });
  s += `<rect x="1410" y="348" width="96" height="26" rx="13" fill="${C.ink}"/>`;

  // Right bottom: the editor form, same order, unused fields hidden.
  s += card(1190, 430, 440, 340) + chrome(1190, 430, 440, { bar: 90 });
  const form = [[0, true], [1, true], [2, true], [9, false], [3, true]];
  let y = 482;
  form.forEach(([fi, shown]) => {
    if (!shown) {
      s += `<rect x="1215" y="${y}" width="390" height="40" rx="8" fill="none" stroke="${C.edge2}" stroke-width="1.5" stroke-dasharray="5 5"/>`;
      s += line(1235, y + 16, 110, { fill: C.sk });
      s += toggle(1560, y + 10, false);
    } else {
      s += card(1215, y, 390, 40, { shadow: false });
      s += chip(1232, y + 12, fi, 40);
      s += line(1286, y + 15, 150 + (fi % 2) * 50, { fill: C.sk2 });
    }
    y += 52;
  });
  s += badge(1604, 150, 24, 'spark', { fill: C.amberL, ink: C.amber, stroke: '#fff' });

  return frame(s);
};
