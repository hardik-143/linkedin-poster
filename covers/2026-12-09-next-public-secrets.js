// A secret in a NEXT_PUBLIC_ variable ends up in the browser bundle:
// env file (one secret marked public) -> leaked into a client chunk (faded, coral x)
// vs. the same secret read only on the server -> browser gets clean chunks (amber payoff).
const { C, frame, card, chrome, line, para, badge, pill, wire, code } = require('../tools/cover/kit');

module.exports = () => {
  let s = '';

  // Left: env/config card with key rows.
  s += card(110, 150, 400, 610) + chrome(110, 150, 400, { bar: 90 });
  s += line(140, 206, 140, { fill: C.sk2 }) + line(140, 226, 90);
  const keyRow = (y, glyph, tone) => {
    const t = { pub: [C.coralL, C.coral], priv: [C.tealL, C.tealD], none: [C.sk, C.ink] }[tone];
    let r = card(140, y, 340, 96, { shadow: 'sh2', stroke: tone === 'pub' ? C.coral : C.edge });
    r += badge(186, y + 48, 24, glyph, { fill: t[0], ink: t[1] });
    r += line(226, y + 30, 90, { fill: C.sk2, h: 12 });
    r += line(226, y + 56, 210, { fill: tone === 'pub' ? C.coralL : C.sk, h: 12 });
    return r;
  };
  s += keyRow(262, 'globe', 'none');
  s += keyRow(380, 'globe', 'pub');
  s += keyRow(498, 'lock', 'priv');
  s += keyRow(616, 'lock', 'none');

  // Upper path: public secret leaks into a client chunk.
  s += wire([[480, 428], [600, 428], [600, 270], [720, 270]], { dash: '5 7', color: C.coral, op: 0.7, end: 'arrow' });
  s += '<g opacity="0.6">';
  s += card(720, 150, 360, 240, { shadow: false, dash: '6 6', stroke: C.edge2 });
  s += badge(764, 194, 22, 'code', { fill: C.sk, ink: C.ink });
  s += line(800, 186, 120, { fill: C.sk2 }) + line(800, 204, 70);
  s += code(752, 248, [
    [0, [6, C.sk2], [10, C.sk]],
    [1, [5, C.sk2], [14, C.coral]],
    [1, [9, C.sk], [6, C.sk2]],
    [0, [4, C.sk2]],
  ], { lh: 28, cw: 9 });
  s += '</g>';
  s += badge(1080, 150, 24, 'x', { fill: C.coralL, ink: C.coral, stroke: '#fff' });

  // Lower path: private secret stays on the server.
  s += wire([[480, 546], [720, 546]], { end: 'arrow' });
  s += card(720, 450, 360, 250);
  s += badge(790, 520, 34, 'server');
  s += badge(1036, 494, 18, 'lock', { fill: C.tealL, ink: C.tealD, stroke: '#fff' });
  s += line(844, 506, 150, { fill: C.sk2 }) + line(844, 528, 100);
  s += para(760, 590, 280, [0.9, 0.75], { gap: 22 });
  s += pill(760, 650, 110, 'good');

  // Server -> browser: only data, no key.
  s += wire([[1080, 575], [1150, 575], [1150, 470], [1210, 470]], { end: 'arrow' });

  // Right: browser with clean chunks.
  s += card(1210, 150, 420, 620) + chrome(1210, 150, 420, { bar: 150 });
  s += line(1245, 212, 200, { fill: C.teal, h: 14 }) + line(1245, 240, 140);
  [290, 430, 570].forEach((y, i) => {
    s += card(1245, y, 350, 118, { shadow: 'sh2' });
    s += badge(1287, y + 40, 20, 'code', { fill: C.tealL, ink: C.tealD });
    s += code(1322, y + 30, [
      [0, [7, C.sk2], [9, C.sk]],
      [0, [12, C.sk], [5, C.sk2]],
      [1, [8, C.sk2]],
    ], { lh: 22, cw: 8 });
    s += badge(1566, y + 40, 15, 'check', { fill: C.tealL, ink: C.tealD });
  });
  s += badge(1600, 190, 24, 'spark', { fill: C.amberL, ink: C.amber, stroke: '#fff' });

  return frame(s);
};
