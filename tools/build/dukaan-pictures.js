#!/usr/bin/env node
/**
 * The pictures round the shop of "Our money", painted from numbers: no photograph and nobody's drawing.
 *
 *   node tools/build/dukaan-pictures.js [lane,walkers]     writes app/assets/textures/dukaan_gali.webp and dukaan_rahgir.webp
 *
 * gali     the lane all round the shop on a warm morning, as an eye sees it that looks at what lies on the counter: soft, without one sharp line.
 *          It lies on a round wall 14 m away (app/src/builders/dukaan-gali.js); the middle of the picture is straight ahead.
 * rahgir   who goes by out there: a woman with a basket, a man with a bicycle, a boy with a kite, a cow; just as soft.
 */
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';

const what = (process.argv[2] ?? 'lane,walkers').split(',');
let seed = 11; const roll = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }, pick = (l) => l[Math.floor(roll() * l.length) % l.length], mix = (a, b, k) => a + (b - a) * k;
const tint = (h, k) => `#${[1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('')}`;

/** px for a metre on the round wall; the ground (y = 0) and the eye's own height. */
const W = 3072, H = 448, M = W / (Math.PI * 2 * 14), GROUND = H - 1.6 * M, Y = (m) => GROUND - m * M, rect = (x, y, w, h, c, r = 0, more = '') => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${r}" fill="${c}" ${more}/>`, poly = (p, c, more = '') => `<polygon points="${p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}" fill="${c}" ${more}/>`, blob = (x, y, rx, ry, c, o = 1) => `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${c}" opacity="${o}"/>`;
const LIME = ['#edc58c', '#e8a58a', '#a9c8c4', '#f0dcae', '#d98f68', '#c7cf9e', '#e9b7a6', '#9fbdd0', '#f1cf94'], DOOR = ['#2f7f86', '#7c4a2b', '#3e6b48', '#8d3a2c', '#35608a'];

/** A house seen from straight before: `lit` how much sun it has. */
function house(x, w, tall, lit) {
  const c = tint(pick(LIME), lit), top = Y(tall), out = [rect(x, top, w, GROUND - top, c), rect(x, top - 5, w, 9, tint(c, 0.8)), rect(x, Y(0.9), w, 0.9 * M, tint(c, 0.78))], floors = Math.max(1, Math.round(tall / 3)), n = Math.max(1, Math.round(w / (2.3 * M)));
  for (let f = 0; f < floors; f += 1) for (let i = 0; i < n; i += 1) { const cx = x + (w * (i + 0.5)) / n, base = f * 3; if (f === 0 && i % 2 === 0) { const d = tint(pick(DOOR), lit); out.push(rect(cx - 0.55 * M, Y(2.25), 1.1 * M, 2.25 * M, tint(c, 1.12), 3), rect(cx - 0.44 * M, Y(2.1), 0.88 * M, 2.1 * M, d, 2)); if (roll() < 0.6) out.push(poly([[cx - 0.9 * M, Y(2.4)], [cx + 0.9 * M, Y(2.4)], [cx + 1.1 * M, Y(1.95)], [cx - 1.1 * M, Y(1.95)]], tint(pick(['#c9502f', '#e2a33a', '#3f7d6e', '#d9d2bd']), lit))); } else { const s = tint(pick(DOOR), lit); out.push(rect(cx - 0.5 * M, Y(base + 2.35), 1.0 * M, 1.25 * M, tint('#4d3f39', lit)), rect(cx - 0.82 * M, Y(base + 2.35), 0.34 * M, 1.25 * M, s), rect(cx + 0.48 * M, Y(base + 2.35), 0.34 * M, 1.25 * M, s), rect(cx - 0.6 * M, Y(base + 1.08), 1.2 * M, 0.12 * M, tint(c, 1.15))); } }
  if (floors > 1 && roll() < 0.7) out.push(rect(x + 0.1 * w, Y(3.05), 0.8 * w, 0.2 * M, tint(c, 0.7)), rect(x + 0.1 * w, Y(3.9), 0.8 * w, 0.85 * M, tint('#7b5a43', lit), 0, 'opacity="0.42"'));
  if (roll() < 0.5) { const cx = x + w * roll(); for (let i = 0; i < 26; i += 1) out.push(blob(cx + (roll() - 0.5) * 2.4 * M, Y(tall - 0.2 - roll() * 1.6), 7 + 8 * roll(), 6 + 6 * roll(), tint(pick(['#5f8a3c', '#77a046', '#c23f72', '#d95f8a']), lit), 0.85)); }
  return out.join('');
}
const tree = (x, base, tall, lit) => { const out = [rect(x - 6, Y(tall * 0.6), 12, tall * 0.6 * M - (0 - base), tint('#6d5038', lit))]; for (let i = 0; i < 90; i += 1) { const a = roll() * 6.283, r = Math.sqrt(roll()); out.push(blob(x + Math.cos(a) * r * tall * 0.36 * M, Y(tall * 0.72) + Math.sin(a) * r * tall * 0.27 * M, 12 + 12 * roll(), 9 + 8 * roll(), tint(pick(['#4f7a34', '#6b983f', '#86b04c', '#3f6a30']), lit * mix(0.8, 1.15, roll())), 0.85)); } return out.join(''); };

function lane() {
  const out = [`<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9d2e4"/><stop offset="0.55" stop-color="#d6e6e2"/><stop offset="0.85" stop-color="#f6e7c8"/></linearGradient><linearGradient id="dust" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2c298"/><stop offset="1" stop-color="#b98f66"/></linearGradient></defs>`, rect(0, 0, W, H, 'url(#sky)')];
  // Behind all: roofs and tree tops, pale with the morning.
  for (let x = -40; x < W; x += 60 + 70 * roll()) out.push(rect(x, Y(4.5 + 4.5 * roll()), 130, 400, pick(['#d9d3bd', '#cfd2c0', '#e2cfb2', '#c9d0c8']))); for (let i = 0; i < 16; i += 1) out.push(blob(W * roll(), Y(5 + 2 * roll()), 60, 40, '#a9bf92', 0.8));
  out.push(rect(0, GROUND, W, H - GROUND, 'url(#dust)'));
  const AT = W * (0.5 - 30 / 360), gap = 118;
  // The street before the shop: a row of houses; those towards the sun are in their own shade.
  for (let x = AT + gap; x < W + AT - gap - 40;) { const w = Math.min((4.2 + 3.6 * roll()) * M, W + AT - gap - x), mid = (x + w / 2) % W, sunny = Math.abs((((mid / W - 0.5) * 360 + 540) % 360) - 180) < 95 ? 1 : 0.8; const h = house(0, w, 4.2 + 4.6 * roll(), sunny); for (const s of [0, -W]) if (x + s < W && x + s + w > 0) out.push(`<g transform="translate(${(x + s).toFixed(1)},0)">${h}</g>`); x += w; }
  // The lane itself, straight away from the shop: its two rows of houses run together.
  { const E = Y(1.25), far = 9; for (const s of [-1, 1]) { let a = gap; for (const [k, c0] of [[0.56, s < 0 ? '#e7b27c' : '#a9c8c4'], [0.36, s < 0 ? '#c9d3a4' : '#edc9a0'], [0.23, s < 0 ? '#e6a78e' : '#e9b98c'], [0.15, '#e6d3b0']]) { const b = gap * k, c = tint(c0, s < 0 ? 0.86 : 1.06), up = 6.2 * M, f = (v) => v / gap; out.push(poly([[AT + s * a, E - up * f(a)], [AT + s * b, E - up * f(b)], [AT + s * b, E + 1.25 * M * f(b)], [AT + s * a, E + 1.25 * M * f(a)]], c)); for (const q of [0.3, 0.72]) { const x = mix(a, b, q), w = (a - b) * 0.11; for (const [y0, y1, hue] of [[-0.98 * M, 1.2 * M, pick(DOOR)], [-3.6 * M, -2.4 * M, '#6a4d3c']]) out.push(poly([[AT + s * (x + w), E + y0 * f(x + w)], [AT + s * (x - w), E + y0 * f(x - w)], [AT + s * (x - w), E + y1 * f(x - w)], [AT + s * (x + w), E + y1 * f(x + w)]], tint(hue, s < 0 ? 0.8 : 1.05))); } const y0 = -1.25 * M; out.push(poly([[AT + s * a, E + y0 * f(a)], [AT + s * b, E + y0 * f(b)], [AT + s * (b - 5 * f(b)), E + (y0 + 14) * f(b)], [AT + s * (a - 17 * f(a)), E + (y0 + 14) * f(a)]], pick(['#c9502f', '#e2a33a', '#3f7d6e']))); a = b; } }
    out.push(poly([[AT - gap, E + 1.25 * M], [AT - gap * 0.15, E + 1.25 * M * 0.15], [AT + gap * 0.15, E + 1.25 * M * 0.15], [AT + gap, E + 1.25 * M], [AT + gap * 1.5, H], [AT - gap * 1.5, H]], '#e6c79c'), poly([[AT - gap, E + 1.25 * M], [AT - gap * 0.15, E + 1.25 * M * 0.15], [AT - gap * 0.02, E + 1.25 * M * 0.15], [AT - gap * 0.45, E + 1.25 * M], [AT - gap * 0.9, H], [AT - gap * 1.5, H]], '#b08c6c', 'opacity="0.55"'), blob(AT, E - far, 22, 26, '#fbf3dc', 0.9));
    /* flags across the lane */ for (const [y, k] of [[4.6, 1], [3.9, 0.6]]) for (let i = 0; i < 13; i += 1) { const u = (i + 0.5) / 13 * 2 - 1, x = AT + u * gap * k, yy = E - (y - 1.25 - 0.6 * (1 - u * u)) * M * k; out.push(poly([[x - 6.5 * k, yy], [x + 6.5 * k, yy], [x, yy + 15 * k]], ['#d9402f', '#f0b429', '#2f8f86', '#e8743a', '#f6ecd2'][i % 5])); } }
  out.push(tree(AT - gap - 210, 0, 7.6, 0.95), tree(AT + gap + 760, 0, 7, 1), tree(W * 0.93, 0, 8, 0.85));
  // A cart with vegetables, water pots, a bench: what stands in a lane.
  for (const [x, kind] of [[AT - gap - 96, 'cart'], [AT + gap + 330, 'pots'], [W * 0.86, 'cart'], [W * 0.1, 'pots']]) if (kind === 'cart') { out.push(rect(x - 48, Y(1.0), 96, 9, '#7a5233'), blob(x - 30, Y(0.36), 12, 12, '#5a3e2b'), blob(x + 30, Y(0.36), 12, 12, '#5a3e2b')); for (let i = 0; i < 26; i += 1) out.push(blob(x - 42 + 84 * roll(), Y(1.06 + 0.28 * roll()), 6, 5.5, ['#d8412f', '#6fa03c', '#f0a02e', '#8a4a8c', '#eadf9c'][i % 5])); } else for (let i = 0; i < 4; i += 1) out.push(blob(x + i * 17, Y(0.3 + (i % 2) * 0.05), 10, 11, ['#b5603c', '#c9764c'][i % 2]));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${out.join('')}</svg>`;
}
if (what.includes('lane')) {
  /* blurred over the seam as well: the picture is laid three times side by side, and the middle one is kept */
  const one = await sharp(Buffer.from(lane())).removeAlpha().png().toBuffer(), PAD = 64, wide = await sharp({ create: { width: W + PAD * 2, height: H, channels: 3, background: '#d6e6e2' } }).composite([{ input: await sharp(one).extract({ left: W - PAD, top: 0, width: PAD, height: H }).toBuffer(), left: 0, top: 0 }, { input: one, left: PAD, top: 0 }, { input: await sharp(one).extract({ left: 0, top: 0, width: PAD, height: H }).toBuffer(), left: W + PAD, top: 0 }]).png().toBuffer();
  const soft = await sharp(wide).blur(4.6).toBuffer(), out = path.join(TEXTURES_DIR, 'dukaan_gali.webp'), i = await sharp(soft).extract({ left: PAD, top: 0, width: W, height: H }).webp({ quality: 88, effort: 6 }).toFile(out); console.log(`dukaan_gali.webp ${W} x ${H}, ${(i.size / 1024).toFixed(0)} KB`);
}
if (what.includes('walkers')) {
  const C = 256, T = 256, at = (n, g) => `<g transform="translate(${n * C},0)">${g}</g>`, skin = '#8a5a3e', person = (x, robe, low, hair, more = '') => `${blob(x, 52, 13, 15, skin)}${poly([[x - 21, 78], [x + 21, 78], [x + 24, 150], [x - 24, 150]], robe)}${blob(x, 80, 21, 13, robe)}${poly([[x - 22, 146], [x + 22, 146], [x + 26, 232], [x - 26, 232]], low)}${blob(x, 44, 14, 11, hair)}${more}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${C * 4}" height="${T}">
${at(0, person(128, '#d4522f', '#d4522f', '#2a1c16', `${poly([[107, 70], [128, 66], [152, 150], [150, 226], [120, 226]], '#e9a63a')}${blob(128, 27, 34, 13, '#a9773f')}${blob(116, 20, 9, 8, '#6fa03c')}${blob(130, 17, 9, 8, '#d8412f')}${blob(144, 21, 9, 8, '#f0b429')}`))}
${at(1, `${['70', '188'].map((x) => `<circle cx="${x}" cy="196" r="35" fill="none" stroke="#3b3430" stroke-width="6"/>`).join('')}<path d="M70 196 L108 140 L170 140 L188 196 M108 140 L130 196 L170 140" stroke="#2f6a78" stroke-width="7" fill="none"/>${person(122, '#f1ead6', '#6b7b8c', '#2a1c16').replace(/232/g, '196')}${poly([[132, 82], [170, 128], [164, 136], [126, 98]], '#f1ead6')}`)}
${at(2, `${person(116, '#3d7fae', '#c9a46a', '#1f1512').replace(/232/g, '228')}${poly([[128, 84], [168, 60], [170, 68], [134, 98]], skin)}${poly([[186, 18], [214, 44], [186, 74], [158, 44]], '#e23f3a')}${poly([[186, 18], [214, 44], [186, 44]], '#f4c23a')}`)}
${at(3, `${blob(128, 134, 72, 36, '#eadfca')}${blob(74, 112, 22, 26, '#e2d5bd')}${blob(48, 100, 25, 16, '#eadfca')}${blob(28, 106, 11, 9, '#b98f7a')}${poly([[52, 86], [46, 62], [58, 82]], '#6b5a48')}${poly([[66, 86], [70, 62], [72, 84]], '#6b5a48')}${[82, 104, 160, 182].map((x) => rect(x - 7, 154, 15, 74, '#d8cab0')).join('')}${poly([[196, 120], [208, 150], [204, 196], [198, 196], [198, 150]], '#d8cab0')}${blob(150, 118, 30, 18, '#c98f5e', 0.5)}`)}
</svg>`, out = path.join(TEXTURES_DIR, 'dukaan_rahgir.webp'), i = await sharp(Buffer.from(svg)).blur(2.6).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(out); console.log(`dukaan_rahgir.webp ${C * 4} x ${T}, ${(i.size / 1024).toFixed(0)} KB`);
}
