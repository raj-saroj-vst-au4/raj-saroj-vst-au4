// Builds the profile README and its SVGs.
//
//   cd build && npm install && ./fonts.sh && node build.mjs
//
// The page is drawn as an office register: feint rules, a red margin line,
// entries in ballpoint, one rubber stamp. All text is converted to outlines,
// so the images need no fonts and look the same everywhere. Each image is
// written twice (light and dark); the background stays transparent so
// GitHub's own page colour is the paper.
//
// To change the entries, edit ENTRIES below and run the build again.

import opentype from 'opentype.js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const out = join(root, 'assets');
mkdirSync(out, { recursive: true });

const USER = 'raj-saroj-vst-au4';

const ENTRIES = [
  { repo: 'finconf', lang: 'PHP', private: true,
    text: 'A finance conference: registration, papers, posters.' },
  { repo: 'PhD-leaves', lang: 'PHP',
    text: 'Leave applications, routed from guide to HOD to admin.' },
  { repo: 'AI-Server-Autopilot', lang: 'TypeScript',
    text: 'One pane to monitor and automate a fleet of Linux servers.' },
  { repo: 'AI-RTI-Responder', lang: 'PHP',
    text: 'Drafts RTI replies from the source files; a person verifies.' },
  { repo: 'localvidconf', lang: 'TypeScript',
    text: 'Video conferencing that stays on your own network.' },
  { repo: 'trimmed-koha', lang: 'TypeScript',
    text: 'Library desk: catalogue, QR issue and return, fines.' },
  { repo: 'itventory', lang: 'PHP',
    text: 'IT asset register: every machine, vendor and repair.' },
  { repo: 'certvalidator', lang: 'PHP',
    text: 'Issue certificates; anyone can verify one from its QR code.' },
  { repo: 'ai-formatter', lang: 'PHP',
    text: 'Thousands of PDFs in, one clean Excel sheet out.' },
  { repo: 'radav-revamp', lang: 'HTML', private: true,
    text: "A college's WordPress site, rebuilt as plain static files." },
];

const THEMES = {
  light: { ink: '#1B2A4A', pen: '#2146C7', rule: '#B4CBE8', margin: '#DC4A57', stamp: '#6B3FB8', muted: '#5A6A85' },
  dark:  { ink: '#DCE6F5', pen: '#8DB0FF', rule: '#2A3B57', margin: '#E8616C', stamp: '#B59CFF', muted: '#8B9AB4' },
};

const F = Object.fromEntries(
  Object.entries({
    hand: 'Kalam-Regular.ttf',
    handBold: 'Kalam-Bold.ttf',
    print: 'Archivo-Cond-SemiBold.ttf',
    stamp: 'Archivo-XCond-ExtraBold.ttf',
  }).map(([k, f]) => [k, opentype.loadSync(join(here, 'fonts', f))]),
);

// Page geometry, in viewBox units.
const W = 800;       // sheet width
const MX = 148;      // red margin line
const LX = MX - 16;  // right edge of the margin column's text
const CX = MX + 24;  // left edge of the entries
const RX = W - 24;   // right edge of the rules
const PITCH = 48;    // distance between feint rules

// Kalam writes a capital I as a bare stroke, which reads as a lowercase l
// ("Al-Server"). People who write by hand add bars to settle it, so we do too.
const BARRED = new Map([[F.hand, 0.088], [F.handBold, 0.128]]);
const I_PAD = 0.075; // extra room each side of a barred I, in em

function layout(font, s, size, ls = 0) {
  const k = size / font.unitsPerEm;
  // No ligatures: one glyph per character, so repo names are spelled out exactly.
  const glyphs = font.stringToGlyphs(s, { features: { liga: false, rlig: false } });
  const barred = BARRED.has(font);
  const items = [];
  let x = 0;
  glyphs.forEach((g, i) => {
    const pad = barred && s[i] === 'I' ? I_PAD * size : 0;
    x += pad;
    items.push({ g, x, ch: s[i] });
    x += g.advanceWidth * k + pad + ls * size;
    if (glyphs[i + 1]) x += font.getKerningValue(g, glyphs[i + 1]) * k;
  });
  return { items, width: x - (glyphs.length ? ls * size : 0) };
}

const widthOf = (font, s, size, ls = 0) => layout(font, s, size, ls).width;

function text(font, s, x, y, size, { anchor = 'start', ls = 0, fill } = {}) {
  const { items, width } = layout(font, s, size, ls);
  const x0 = anchor === 'end' ? x - width : anchor === 'middle' ? x - width / 2 : x;
  let d = '';
  let bars = '';
  const sw = (BARRED.get(font) || 0) * size;
  for (const it of items) {
    const p = it.g.getPath(x0 + it.x, y, size);
    d += p.toPathData(1);
    if (sw && it.ch === 'I') {
      const b = p.getBoundingBox();
      const half = size * 0.15;
      const top = b.x2 - sw / 2, bot = b.x1 + sw / 2;
      const f = n => n.toFixed(1);
      bars += `M${f(top - half)} ${f(b.y1 + sw * 0.55)}L${f(top + half)} ${f(b.y1 + sw * 0.3)}` +
              `M${f(bot - half)} ${f(b.y2 - sw * 0.3)}L${f(bot + half)} ${f(b.y2 - sw * 0.55)}`;
    }
  }
  return `<path fill="${fill}" d="${d}"/>` +
    (bars ? `<path d="${bars}" fill="none" stroke="${fill}" stroke-width="${sw.toFixed(1)}" stroke-linecap="round"/>` : '');
}

const hline = (y, c, { x1 = 0, x2 = W, w = 1, dash } = {}) =>
  `<path d="M${x1} ${y}H${x2}" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}" stroke-linecap="round"` : ''}/>`;

const marginLine = (h, c) =>
  `<path d="M${MX - 4} 0V${h}M${MX} 0V${h}" stroke="${c}" stroke-width="1.2"/>`;

// Uneven ink, the way a rubber stamp leaves it.
const INK = `<filter id="ink" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="4" result="n"/><feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 3.55" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>`;

function stamp(label, cx, cy, { size, padX, padY, angle, c, cls = '' }) {
  const ls = 0.05;
  const tw = widthOf(F.stamp, label, size, ls);
  const w = tw + padX * 2;
  const h = size * 0.72 + padY * 2;
  const x = cx - w / 2;
  const y = cy - h / 2;
  const sw = Math.max(2, size * 0.085);
  const gap = sw * 1.9;
  return `<g transform="rotate(${angle} ${cx} ${cy})"><g${cls ? ` class="${cls}"` : ''} filter="url(#ink)">` +
    `<rect x="${x}" y="${y}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(size * 0.2).toFixed(1)}" fill="none" stroke="${c}" stroke-width="${sw.toFixed(1)}"/>` +
    `<rect x="${(x + gap).toFixed(1)}" y="${(y + gap).toFixed(1)}" width="${(w - gap * 2).toFixed(1)}" height="${(h - gap * 2).toFixed(1)}" rx="${(size * 0.1).toFixed(1)}" fill="none" stroke="${c}" stroke-width="${(sw * 0.35).toFixed(1)}"/>` +
    text(F.stamp, label, cx, cy + size * 0.36, size, { anchor: 'middle', ls, fill: c }) +
    `</g></g>`;
}

const svg = (h, body, { defs = '', label }) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" role="img" aria-label="${label.replace(/"/g, '&quot;')}"><defs>${INK}${defs}</defs>${body}</svg>\n`;

const HERO_ALT = 'Raj Saroj. Station: Mumbai. Nature of work: software a university office runs on, and the servers under it. Stamped: in daily use.';

function hero(t) {
  const H = 416;
  const css = `<style>
.w{animation:w var(--t) cubic-bezier(.35,.1,.3,1) var(--d) both}
@keyframes w{from{clip-path:inset(-30% 100% -30% -2%)}to{clip-path:inset(-30% -2% -30% -2%)}}
.s{transform-box:fill-box;transform-origin:center;animation:s .2s cubic-bezier(.6,0,.9,.5) 2.35s both}
@keyframes s{from{opacity:0;transform:scale(1.8) rotate(-9deg)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.w,.s{animation:none}}
</style>`;
  const wr = (inner, d, dur) => `<g class="w" style="--d:${d}s;--t:${dur}s">${inner}</g>`;
  const dots = y => hline(y, t.muted, { x1: CX, x2: RX, w: 1.4, dash: '0.1 6' });
  const body = [
    marginLine(H, t.margin),
    // the form
    text(F.print, 'Name', LX, 120, 19, { anchor: 'end', fill: t.muted }),
    dots(137),
    wr(text(F.handBold, 'Raj Saroj', CX, 122, 92, { fill: t.pen }), 0.15, 0.85),
    text(F.print, 'Station', LX, 195, 19, { anchor: 'end', fill: t.muted }),
    dots(209),
    wr(text(F.hand, 'Mumbai', CX, 197, 40, { fill: t.pen }), 1.0, 0.3),
    text(F.print, 'Nature of work', LX, 263, 19, { anchor: 'end', fill: t.muted }),
    dots(277),
    wr(text(F.hand, 'Software a university office runs on,', CX, 265, 33, { fill: t.pen }), 1.3, 0.55),
    dots(335),
    wr(text(F.hand, 'and the servers under it.', CX, 323, 33, { fill: t.pen }), 1.85, 0.4),
    // the register's column heads
    hline(372, t.ink, { w: 2 }),
    text(F.print, 'Written in', LX, 399, 19, { anchor: 'end', fill: t.ink }),
    text(F.print, 'Particulars', CX, 399, 19, { fill: t.ink }),
    hline(411, t.ink, { w: 1.2 }),
    hline(415, t.ink, { w: 1.2 }),
    stamp('IN DAILY USE', 644, 183, { size: 40, padX: 22, padY: 16, angle: -7, c: t.stamp, cls: 's' }),
  ].join('');
  return svg(H, body, { defs: css, label: HERO_ALT });
}

const rowAlt = e =>
  `${e.repo} (${e.lang}${e.private ? ', private repository' : ''}): ${e.text}`;

function row(e, t) {
  const H = PITCH * 2;
  const body = [
    marginLine(H, t.margin),
    hline(PITCH - 0.5, t.rule),
    hline(H - 0.5, t.rule),
    text(F.hand, e.lang, LX, 38, 22, { anchor: 'end', fill: t.pen }),
    text(F.handBold, e.repo, CX, 38, 35, { fill: t.pen }),
    text(F.hand, e.text, CX, 86, 24, { fill: t.ink }),
    e.private ? stamp('PRIVATE', 716, 27, { size: 19, padX: 10, padY: 8, angle: -4, c: t.stamp }) : '',
  ].join('');
  return svg(H, body, { label: rowAlt(e) });
}

const CF_ALT = 'Carried forward to the Repositories tab.';

function carried(t) {
  const H = 64;
  const body = [
    marginLine(H - 8, t.margin),
    text(F.hand, 'c/f', LX, 38, 22, { anchor: 'end', fill: t.muted }),
    text(F.hand, 'Carried forward to the Repositories tab', CX, 38, 26, { fill: t.muted }),
    hline(PITCH + 3, t.ink, { w: 1.2 }),
    hline(PITCH + 7, t.ink, { w: 2 }),
  ].join('');
  return svg(H, body, { label: CF_ALT });
}

const files = { hero, carried };
for (const [name, t] of Object.entries(THEMES)) {
  writeFileSync(join(out, `hero-${name}.svg`), hero(t));
  writeFileSync(join(out, `carried-${name}.svg`), carried(t));
  for (const e of ENTRIES) writeFileSync(join(out, `${e.repo}-${name}.svg`), row(e, t));
}

// align="top" removes the gap browsers leave under inline images, so the
// separate images stack into one unbroken sheet.
const pic = (stem, alt) =>
  `<picture><source media="(prefers-color-scheme: dark)" srcset="assets/${stem}-dark.svg"><img src="assets/${stem}-light.svg" width="100%" align="top" alt="${alt.replace(/"/g, '&quot;')}"></picture>`;

const lines = [
  pic('hero', HERO_ALT),
  ...ENTRIES.map(e =>
    e.private ? pic(e.repo, rowAlt(e)) : `<a href="https://github.com/${USER}/${e.repo}">${pic(e.repo, rowAlt(e))}</a>`),
  `<a href="https://github.com/${USER}?tab=repositories&type=source">${pic('carried', CF_ALT)}</a>`,
];

const readme = `<p>
${lines.join('\n')}
</p>

Most of this was written for the School of Management at IIT Bombay, and it runs on servers I also look after: Linux, mail, GPU machines, and whatever it takes to get them back up.

PHP and MySQL where the office already runs them. Next.js, TypeScript and Prisma for the newer apps. Docker and nginx underneath.
`;
writeFileSync(join(root, 'README.md'), readme);
console.log(`built ${Object.keys(THEMES).length * (ENTRIES.length + Object.keys(files).length)} images and README.md`);
