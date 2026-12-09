// Music bed under narration: a bed mixed far under the voice is inaudible (faded, coral x)
// -> sidechain ducking + a seamless loop jump in the stock track -> a narrated video
// where voice and music both sit where people can hear them (amber payoff).
const { C, frame, card, chrome, line, para, badge, toggle, pill, wire } = require('../tools/cover/kit');

// Waveform made of vertical bars. amp(i) gives 0..1 height.
function wave(x, y, w, h, n, amp, color, op = 1) {
  const step = w / n;
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = Math.max(0.06, amp(i));
    const bh = h * a;
    s += `<rect x="${(x + i * step).toFixed(1)}" y="${(y + (h - bh) / 2).toFixed(1)}" width="${(step * 0.55).toFixed(1)}" height="${bh.toFixed(1)}" rx="1.5" fill="${color}" opacity="${op}"/>`;
  }
  return s;
}
const speech = (i) => {
  const gap = (i % 22) > 16; // pauses between sentences
  return gap ? 0.08 : 0.45 + 0.5 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6));
};
const musicFlat = (k) => (i) => k * (0.75 + 0.25 * Math.sin(i * 0.9));
const musicDucked = (i) => {
  const gap = (i % 22) > 16;
  return (gap ? 0.62 : 0.4) + 0.08 * Math.sin(i * 0.9);
};

module.exports = () => {
  let s = '';

  // Left (before): voice loud, music a thin sliver nobody hears.
  s += '<g opacity="0.6">';
  s += card(110, 170, 400, 570, { shadow: false, dash: '6 6', stroke: C.edge2 });
  s += chrome(110, 170, 400, { bar: 120 });
  s += line(140, 230, 150, { fill: C.sk2 }) + line(140, 252, 100);
  // voice track
  s += card(140, 300, 340, 150, { shadow: false, stroke: C.edge2 });
  s += badge(178, 330, 16, 'user', { fill: C.sk, ink: C.ink });
  s += wave(160, 350, 300, 84, 34, speech, C.ink, 0.8);
  // music track, almost flat
  s += card(140, 480, 340, 150, { shadow: false, stroke: C.edge2 });
  s += badge(178, 510, 16, 'star', { fill: C.sk, ink: C.ink });
  s += wave(160, 530, 300, 84, 34, musicFlat(0.1), C.ink, 0.6);
  s += para(150, 670, 260, [0.8, 0.5], { gap: 18 });
  s += '</g>';
  s += badge(510, 170, 24, 'x', { fill: C.coralL, ink: C.coral, stroke: '#fff' });

  s += wire([[510, 455], [640, 455]], { end: 'arrow' });

  // Middle (mechanism): sidechain ducking + loop jump.
  s += card(640, 150, 440, 610) + chrome(640, 150, 440, { bar: 110 });
  // ducking panel: voice on top, music dipping under each phrase
  s += card(670, 210, 380, 250, { shadow: 'sh2', stroke: C.teal });
  s += badge(706, 242, 16, 'user', { fill: C.tealL, ink: C.tealD });
  s += line(734, 236, 120, { fill: C.sk2, h: 12 });
  s += toggle(990, 232, true);
  s += wave(690, 270, 340, 76, 40, speech, C.teal, 0.9);
  s += wave(690, 362, 340, 76, 40, musicDucked, C.ink, 0.75);
  // loop panel: a track with a jump-back arc between two matching points
  s += card(670, 490, 380, 210, { shadow: 'sh2' });
  s += badge(706, 522, 16, 'clock', { fill: C.tealXL, ink: C.tealD });
  s += line(734, 516, 150, { fill: C.sk2, h: 12 });
  s += wave(690, 600, 340, 70, 40, (i) => (i > 34 ? 0.55 * (40 - i) / 6 : 0.5 + 0.2 * Math.sin(i * 0.8)), C.ink, 0.6);
  // markers at two matching points
  s += `<line x1="740" y1="585" x2="740" y2="680" stroke="${C.teal}" stroke-width="2.5"/>`;
  s += `<line x1="935" y1="585" x2="935" y2="680" stroke="${C.teal}" stroke-width="2.5"/>`;
  s += `<path d="M935 582 C 900 548, 775 548, 744 578" fill="none" stroke="${C.teal}" stroke-width="2.5" stroke-dasharray="7 6"/>`;
  s += `<path d="M744 578 l2 -13 m-2 13 l12 -5" stroke="${C.teal}" stroke-width="2.5" stroke-linecap="round" fill="none"/>`;
  s += pill(960, 520, 64, 'good');
  s += para(680, 724, 280, [0.7], { gap: 18 });

  s += wire([[1080, 455], [1210, 455]], { end: 'arrow' });

  // Right (result): video player, both tracks clearly present.
  s += card(1210, 150, 420, 620) + chrome(1210, 150, 420, { bar: 150 });
  s += card(1245, 205, 350, 220, { shadow: 'sh2', fill: C.tealXL, stroke: C.edge });
  s += `<circle cx="1420" cy="315" r="34" fill="#fff" stroke="${C.edge2}" stroke-width="1.5"/>`;
  s += `<path d="M1408 296 L1440 315 L1408 334 Z" fill="${C.teal}"/>`;
  // timeline
  s += `<rect x="1245" y="448" width="350" height="8" rx="4" fill="${C.sk}"/><rect x="1245" y="448" width="210" height="8" rx="4" fill="${C.teal}"/><circle cx="1455" cy="452" r="9" fill="#fff" stroke="${C.teal}" stroke-width="2.5"/>`;
  // two healthy tracks
  s += card(1245, 485, 350, 110, { shadow: 'sh2' });
  s += badge(1278, 540, 16, 'user', { fill: C.tealL, ink: C.tealD });
  s += wave(1305, 505, 270, 70, 30, speech, C.teal, 0.9);
  s += card(1245, 615, 350, 110, { shadow: 'sh2' });
  s += badge(1278, 670, 16, 'star', { fill: C.amberL, ink: C.amber });
  s += wave(1305, 635, 270, 70, 30, musicDucked, C.amber, 0.85);
  s += badge(1604, 150, 24, 'spark', { fill: C.amberL, ink: C.amber, stroke: '#fff' });

  return frame(s);
};
