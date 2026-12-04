// Sanity document IDs with a dot are private paths:
// dataset with a dotted-ID doc (faded, locked, blocked) and hyphen-ID docs -> token-less public client -> site where every block renders.
const { C, frame, card, chrome, line, para, badge, pill, wire, imgph } = require('../tools/cover/kit');

module.exports = () => {
  let s = '';

  // Left: dataset panel with three documents.
  s += card(110, 140, 430, 640) + chrome(110, 140, 430, { bar: 110 });
  s += line(140, 196, 150, { fill: C.sk2 }) + line(140, 216, 100);

  // ID skeleton: two segments joined by a dot (private) or a dash (public).
  const idRow = (x, y, dotted) => {
    let r = line(x, y, 70, { fill: C.sk2, h: 12 });
    r += dotted
      ? `<circle cx="${x + 84}" cy="${y + 6}" r="6" fill="${C.coral}"/>`
      : `<rect x="${x + 76}" y="${y + 3}" width="18" height="6" rx="3" fill="${C.teal}"/>`;
    r += line(x + 100, y, 96, { fill: C.sk2, h: 12 });
    return r;
  };

  // Doc 1: dotted ID, faded and locked.
  s += '<g opacity="0.55">';
  s += card(140, 250, 370, 150, { shadow: false, dash: '6 6', stroke: C.edge2 });
  s += badge(186, 296, 22, 'doc', { fill: C.sk, ink: C.ink });
  s += idRow(222, 288, true);
  s += para(170, 340, 300, [0.9, 0.6], { gap: 20 });
  s += '</g>';
  s += badge(476, 296, 20, 'lock', { fill: C.coralL, ink: C.coral, stroke: '#fff' });

  // Docs 2 and 3: hyphen IDs, public.
  [430, 610].forEach((y, i) => {
    s += card(140, y, 370, 150, { shadow: 'sh2' });
    s += badge(186, y + 46, 22, 'doc');
    s += idRow(222, y + 38, false);
    s += para(170, y + 90, 300, [[0.95, 0.85][i], 0.55], { gap: 20 });
    s += badge(476, y + 46, 16, 'check', { fill: C.tealL, ink: C.tealD });
  });

  // Wires to the public client.
  s += wire([[510, 325], [620, 325], [620, 430], [720, 430]], { dash: '5 7', color: C.ink, op: 0.5, end: 'none' });
  s += badge(620, 378, 18, 'x', { fill: C.coralL, ink: C.coral, stroke: '#fff' });
  s += wire([[510, 505], [720, 505]], { end: 'arrow' });
  s += wire([[510, 685], [620, 685], [620, 560], [720, 560]], { end: 'arrow' });

  // Middle: token-less public client.
  s += card(720, 380, 210, 230);
  s += badge(825, 450, 34, 'globe');
  s += line(770, 508, 110, { fill: C.sk2 }) + line(785, 530, 80);
  s += pill(785, 560, 80, 'good');

  // Client -> site.
  s += wire([[930, 495], [1030, 495]], { end: 'arrow' });

  // Right: website, every block rendered.
  s += card(1030, 120, 600, 690) + chrome(1030, 120, 600, { bar: 170 });
  s += line(1065, 186, 260, { fill: C.teal, h: 14 }) + line(1065, 214, 190);
  s += imgph(1065, 250, 530, 220);
  for (let c = 0; c < 2; c++) {
    const x = 1065 + c * 275, y = 500;
    s += card(x, y, 255, 270, { shadow: 'sh2' });
    s += badge(x + 38, y + 40, 20, c ? 'user' : 'doc', { fill: c ? C.tealL : C.sk, ink: c ? C.tealD : C.ink });
    s += line(x + 72, y + 32, 120, { fill: C.sk2 }) + line(x + 72, y + 50, 80);
    s += para(x + 26, y + 92, 200, [1, 0.9, 0.95, 0.7], { gap: 22 });
    s += pill(x + 26, y + 200, 90, c ? 'good' : 'none');
  }
  s += badge(1592, 192, 24, 'spark', { fill: C.amberL, ink: C.amber, stroke: '#fff' });

  return frame(s);
};
