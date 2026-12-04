// Shared drawing kit for blog covers: light dotted ground, white wireframe
// cards, grey skeleton text, teal connectors, one small coral accent.
const W = 1730, H = 909;
const C = {
  bg: '#f6f8f8', dot: '#dfe5e5', card: '#ffffff', edge: '#e1e6e8', edge2: '#d3dadd',
  sk: '#e7ebed', sk2: '#d5dcdf', ink: '#9aa6ad',
  teal: '#14a394', tealD: '#0d7f74', tealL: '#d8f3ef', tealXL: '#eefaf8',
  coral: '#f0726a', coralL: '#fde4e2', amber: '#f2b544', amberL: '#fdf1d8',
};
let uid = 0;
const id = (p) => `${p}${++uid}`;

function frame(inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
  <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.4" fill="${C.dot}"/></pattern>
  <filter id="sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="6" stdDeviation="9" flood-color="#5a6b70" flood-opacity="0.10"/></filter>
  <filter id="sh2" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#5a6b70" flood-opacity="0.09"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="${C.bg}"/>
<rect width="${W}" height="${H}" fill="url(#dots)"/>
${inner}
</svg>`;
}

/** White card. opts: r, shadow ('sh'|'sh2'|false), stroke, fill */
function card(x, y, w, h, o = {}) {
  const r = o.r ?? 10;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${o.fill ?? C.card}" stroke="${o.stroke ?? C.edge}" stroke-width="${o.sw ?? 1.5}" ${o.shadow === false ? '' : `filter="url(#${o.shadow ?? 'sh'})"`} ${o.dash ? `stroke-dasharray="${o.dash}"` : ''}/>`;
}
/** Window chrome: three dots and a header rule. */
function chrome(x, y, w, o = {}) {
  const dots = [C.sk2, C.sk2, C.sk2].map((f, i) => `<circle cx="${x + 18 + i * 13}" cy="${y + 17}" r="4" fill="${f}"/>`).join('');
  const bar = o.bar ? `<rect x="${x + 64}" y="${y + 12}" width="${o.bar}" height="10" rx="5" fill="${C.sk}"/>` : '';
  return dots + bar + `<line x1="${x}" y1="${y + 34}" x2="${x + w}" y2="${y + 34}" stroke="${C.edge}" stroke-width="1.5"/>`;
}
/** Skeleton text line. */
function line(x, y, w, o = {}) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${o.h ?? 9}" rx="${(o.h ?? 9) / 2}" fill="${o.fill ?? C.sk}"/>`;
}
/** Paragraph of skeleton lines; widths as fractions of w. */
function para(x, y, w, fr = [1, 0.92, 0.7], o = {}) {
  return fr.map((f, i) => line(x, y + i * (o.gap ?? 18), w * f, o)).join('');
}
/** Small circular icon badge with a glyph. glyph: 'doc'|'check'|'x'|'user'|'box'|'link'|'spark'|'lock'|'globe'|'chart'|'q'|'img'|'bot'|'org'|'arrow' */
function badge(cx, cy, r, glyph, o = {}) {
  const fill = o.fill ?? C.tealL, ink = o.ink ?? C.tealD;
  const s = r * 0.5;
  const g = {
    doc: `<rect x="${cx - s * 0.7}" y="${cy - s}" width="${s * 1.4}" height="${s * 2}" rx="2" fill="none" stroke="${ink}" stroke-width="2"/><line x1="${cx - s * 0.35}" y1="${cy - s * 0.3}" x2="${cx + s * 0.35}" y2="${cy - s * 0.3}" stroke="${ink}" stroke-width="2"/><line x1="${cx - s * 0.35}" y1="${cy + s * 0.25}" x2="${cx + s * 0.35}" y2="${cy + s * 0.25}" stroke="${ink}" stroke-width="2"/>`,
    check: `<path d="M${cx - s * 0.6} ${cy} l${s * 0.45} ${s * 0.45} l${s * 0.85} ${-s * 0.9}" fill="none" stroke="${ink}" stroke-width="${Math.max(2, r * 0.16)}" stroke-linecap="round" stroke-linejoin="round"/>`,
    x: `<path d="M${cx - s * 0.5} ${cy - s * 0.5} L${cx + s * 0.5} ${cy + s * 0.5} M${cx + s * 0.5} ${cy - s * 0.5} L${cx - s * 0.5} ${cy + s * 0.5}" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`,
    user: `<circle cx="${cx}" cy="${cy - s * 0.35}" r="${s * 0.42}" fill="none" stroke="${ink}" stroke-width="2"/><path d="M${cx - s * 0.75} ${cy + s * 0.8} q${s * 0.75} ${-s * 1.1} ${s * 1.5} 0" fill="none" stroke="${ink}" stroke-width="2"/>`,
    box: `<path d="M${cx} ${cy - s} l${s * 0.9} ${s * 0.5} v${s} l${-s * 0.9} ${s * 0.5} l${-s * 0.9} ${-s * 0.5} v${-s} z M${cx - s * 0.9} ${cy - s * 0.5} l${s * 0.9} ${s * 0.5} l${s * 0.9} ${-s * 0.5} M${cx} ${cy} v${s}" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>`,
    link: `<path d="M${cx - s * 0.2} ${cy + s * 0.2} l${s * 0.4} ${-s * 0.4}" stroke="${ink}" stroke-width="2" stroke-linecap="round"/><rect x="${cx - s}" y="${cy - s * 0.1}" width="${s * 0.95}" height="${s * 0.55}" rx="${s * 0.27}" transform="rotate(-45 ${cx - s * 0.5} ${cy + s * 0.2})" fill="none" stroke="${ink}" stroke-width="2"/><rect x="${cx + s * 0.05}" y="${cy - s * 0.45}" width="${s * 0.95}" height="${s * 0.55}" rx="${s * 0.27}" transform="rotate(-45 ${cx + s * 0.5} ${cy - s * 0.2})" fill="none" stroke="${ink}" stroke-width="2"/>`,
    spark: `<path d="M${cx} ${cy - s} q${s * 0.15} ${s * 0.85} ${s} ${s} q${-s * 0.85} ${s * 0.15} ${-s} ${s} q${-s * 0.15} ${-s * 0.85} ${-s} ${-s} q${s * 0.85} ${-s * 0.15} ${s} ${-s} z" fill="${ink}"/>`,
    lock: `<rect x="${cx - s * 0.7}" y="${cy - s * 0.1}" width="${s * 1.4}" height="${s * 1.05}" rx="2.5" fill="none" stroke="${ink}" stroke-width="2"/><path d="M${cx - s * 0.42} ${cy - s * 0.1} v${-s * 0.35} a${s * 0.42} ${s * 0.42} 0 0 1 ${s * 0.84} 0 v${s * 0.35}" fill="none" stroke="${ink}" stroke-width="2"/>`,
    globe: `<circle cx="${cx}" cy="${cy}" r="${s * 0.85}" fill="none" stroke="${ink}" stroke-width="2"/><ellipse cx="${cx}" cy="${cy}" rx="${s * 0.38}" ry="${s * 0.85}" fill="none" stroke="${ink}" stroke-width="1.6"/><line x1="${cx - s * 0.85}" y1="${cy}" x2="${cx + s * 0.85}" y2="${cy}" stroke="${ink}" stroke-width="1.6"/>`,
    chart: `<path d="M${cx - s * 0.8} ${cy + s * 0.6} l${s * 0.5} ${-s * 0.6} l${s * 0.4} ${s * 0.3} l${s * 0.7} ${-s * 0.9}" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
    q: `<path d="M${cx - s * 0.4} ${cy - s * 0.35} a${s * 0.42} ${s * 0.42} 0 1 1 ${s * 0.55} ${s * 0.4} q${-s * 0.15} ${s * 0.1} ${-s * 0.15} ${s * 0.35}" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/><circle cx="${cx}" cy="${cy + s * 0.75}" r="1.8" fill="${ink}"/>`,
    img: `<rect x="${cx - s * 0.85}" y="${cy - s * 0.65}" width="${s * 1.7}" height="${s * 1.3}" rx="2.5" fill="none" stroke="${ink}" stroke-width="2"/><path d="M${cx - s * 0.7} ${cy + s * 0.5} l${s * 0.5} ${-s * 0.55} l${s * 0.35} ${s * 0.35} l${s * 0.3} ${-s * 0.25} l${s * 0.4} ${s * 0.45}" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>`,
    org: `<rect x="${cx - s * 0.6}" y="${cy - s * 0.8}" width="${s * 1.2}" height="${s * 1.6}" rx="1.5" fill="none" stroke="${ink}" stroke-width="2"/><path d="M${cx - s * 0.25} ${cy - s * 0.4} h${s * 0.5} M${cx - s * 0.25} ${cy} h${s * 0.5}" stroke="${ink}" stroke-width="2"/>`,
    arrow: `<path d="M${cx - s * 0.6} ${cy} h${s * 1.1} m${-s * 0.45} ${-s * 0.45} l${s * 0.45} ${s * 0.45} l${-s * 0.45} ${s * 0.45}" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
    code: `<path d="M${cx - s * 0.3} ${cy - s * 0.55} l${-s * 0.5} ${s * 0.55} l${s * 0.5} ${s * 0.55} M${cx + s * 0.3} ${cy - s * 0.55} l${s * 0.5} ${s * 0.55} l${-s * 0.5} ${s * 0.55}" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
    bot: `<rect x="${cx - s * 0.75}" y="${cy - s * 0.45}" width="${s * 1.5}" height="${s * 1.1}" rx="${s * 0.3}" fill="none" stroke="${ink}" stroke-width="2"/><circle cx="${cx - s * 0.3}" cy="${cy + s * 0.08}" r="2" fill="${ink}"/><circle cx="${cx + s * 0.3}" cy="${cy + s * 0.08}" r="2" fill="${ink}"/><path d="M${cx} ${cy - s * 0.45} v${-s * 0.35}" stroke="${ink}" stroke-width="2"/><circle cx="${cx}" cy="${cy - s * 0.88}" r="2.2" fill="${ink}"/>`,
    clock: `<circle cx="${cx}" cy="${cy}" r="${s * 0.85}" fill="none" stroke="${ink}" stroke-width="2"/><path d="M${cx} ${cy - s * 0.5} V${cy} l${s * 0.4} ${s * 0.25}" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    quote: `<path d="M${cx - s * 0.75} ${cy + s * 0.5} q0 ${-s * 0.9} ${s * 0.55} ${-s * 1.05} M${cx + s * 0.05} ${cy + s * 0.5} q0 ${-s * 0.9} ${s * 0.55} ${-s * 1.05}" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/><circle cx="${cx - s * 0.55}" cy="${cy + s * 0.42}" r="${s * 0.22}" fill="${ink}"/><circle cx="${cx + s * 0.25}" cy="${cy + s * 0.42}" r="${s * 0.22}" fill="${ink}"/>`,
    server: `<rect x="${cx - s * 0.8}" y="${cy - s * 0.75}" width="${s * 1.6}" height="${s * 0.65}" rx="2" fill="none" stroke="${ink}" stroke-width="2"/><rect x="${cx - s * 0.8}" y="${cy + s * 0.1}" width="${s * 1.6}" height="${s * 0.65}" rx="2" fill="none" stroke="${ink}" stroke-width="2"/><circle cx="${cx - s * 0.45}" cy="${cy - s * 0.42}" r="1.8" fill="${ink}"/><circle cx="${cx - s * 0.45}" cy="${cy + s * 0.43}" r="1.8" fill="${ink}"/>`,
    star: `<path d="M${cx} ${cy - s * 0.85} l${s * 0.25} ${s * 0.55} l${s * 0.6} ${s * 0.07} l${-s * 0.45} ${s * 0.4} l${s * 0.13} ${s * 0.6} l${-s * 0.53} ${-s * 0.3} l${-s * 0.53} ${s * 0.3} l${s * 0.13} ${-s * 0.6} l${-s * 0.45} ${-s * 0.4} l${s * 0.6} ${-s * 0.07} z" fill="${ink}"/>`,
  }[glyph] ?? '';
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${o.stroke ? `stroke="${o.stroke}" stroke-width="1.5"` : ''}/>${g}`;
}
/** Toggle switch. */
function toggle(x, y, on, o = {}) {
  const col = on ? (o.color ?? C.teal) : C.sk2;
  return `<rect x="${x}" y="${y}" width="36" height="20" rx="10" fill="${col}"/><circle cx="${on ? x + 26 : x + 10}" cy="${y + 10}" r="7" fill="#fff"/>`;
}
/** Status pill. */
function pill(x, y, w, tone) {
  const t = { good: [C.tealL, C.teal], warn: [C.amberL, C.amber], bad: [C.coralL, C.coral], none: [C.sk, C.sk2] }[tone];
  return `<rect x="${x}" y="${y}" width="${w}" height="16" rx="8" fill="${t[0]}"/><rect x="${x + 8}" y="${y + 5.5}" width="${w - 16}" height="5" rx="2.5" fill="${t[1]}" opacity="0.8"/>`;
}
/** Orthogonal connector with a junction dot at the start and an arrow or dot at the end. */
function wire(points, o = {}) {
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');
  const col = o.color ?? C.teal;
  const [ex, ey] = points[points.length - 1];
  const [px, py] = points[points.length - 2];
  let end = '';
  if (o.end === 'arrow') {
    const ang = Math.atan2(ey - py, ex - px);
    const a = 7;
    end = `<path d="M${ex - a * Math.cos(ang - 0.5)} ${ey - a * Math.sin(ang - 0.5)} L${ex} ${ey} L${ex - a * Math.cos(ang + 0.5)} ${ey - a * Math.sin(ang + 0.5)}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else if (o.end !== 'none') end = `<circle cx="${ex}" cy="${ey}" r="4.5" fill="${col}"/>`;
  const start = o.start === false ? '' : `<circle cx="${points[0][0]}" cy="${points[0][1]}" r="4.5" fill="#fff" stroke="${col}" stroke-width="2"/>`;
  return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${o.sw ?? 2}" stroke-linejoin="round" ${o.dash ? `stroke-dasharray="${o.dash}"` : ''} opacity="${o.op ?? 1}"/>${start}${end}`;
}
/** Image placeholder (mountain + sun) inside a rect. */
function imgph(x, y, w, h, o = {}) {
  const f = o.fill ?? C.tealXL, ink = o.ink ?? C.teal;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 6}" fill="${f}"/>
  <circle cx="${x + w * 0.72}" cy="${y + h * 0.32}" r="${Math.min(w, h) * 0.08}" fill="${ink}" opacity="0.55"/>
  <path d="M${x + w * 0.1} ${y + h * 0.85} L${x + w * 0.38} ${y + h * 0.42} L${x + w * 0.55} ${y + h * 0.66} L${x + w * 0.66} ${y + h * 0.54} L${x + w * 0.9} ${y + h * 0.85} Z" fill="${ink}" opacity="0.35"/>`;
}
/** Code skeleton: rows of [indent, [w, color]...]. */
function code(x, y, rows, o = {}) {
  const lh = o.lh ?? 20; const cw = o.cw ?? 8;
  return rows.map((r, i) => {
    let cx = x + r[0] * 18;
    return r.slice(1).map(([w, col]) => { const s = `<rect x="${cx}" y="${y + i * lh}" width="${w * cw}" height="8" rx="4" fill="${col}"/>`; cx += w * cw + 6; return s; }).join('');
  }).join('');
}

module.exports = { W, H, C, frame, card, chrome, line, para, badge, toggle, pill, wire, imgph, code, id };
