/**
 * The digits and the hands of the clock in "What time is it? O'clock" (samay.js) as real shapes: the outlines of the project's
 * own letters (lib/fonts/letters-3d.json, Noto Sans), made bolder, cut out of enamel. The big dial and the little clocks of the
 * game are made with the same shapes. Registers nothing.
 */
import { TAU, waitFor } from './samay-stuff.js';

let glyphs = null;
export const loadDigits = () => (glyphs ??= waitFor(fetch('lib/fonts/letters-3d.json').then((r) => { if (!r.ok) throw new Error(`letters-3d.json: ${r.status}`); return r.json(); })));
const area = (p) => { let s = 0; for (let i = 0; i < p.length; i += 1) { const a = p[i], b = p[(i + 1) % p.length]; s += a.x * b.y - b.x * a.y; } return s / 2; };
/** An outline moved out by `d` on the side of its ink; `out`: 1 round the ink, -1 round a hole. */
const fatter = (p, d) => { const n = p.length; return p.map((q, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], u = new THREE.Vector2(q.x - a.x, q.y - a.y).normalize(), v = new THREE.Vector2(b.x - q.x, b.y - q.y).normalize(), x = u.y + v.y, y = -(u.x + v.x), l = Math.hypot(x, y) || 1, c = Math.max(0.55, (u.y * x - u.x * y) / l); return new THREE.Vector2(q.x + (x / l) * d / c, q.y + (y / l) * d / c); }); };
/** The outlines of one digit: [{ ink, holes }], its width. In units of its own height; `bold` as well. */
function digit(all, ch, bold, fine) {
  const { commands, box } = all.glyphs[ch], T = 714, lines = []; let now = null, x = 0, y = 0; const put = (a, b) => { const p = new THREE.Vector2(a / T, -b / T), l = now.at(-1); if (!l || l.distanceTo(p) > 0.004) now.push(p); };
  for (const [k, ...n] of commands) { if (k === 'M') { now = []; lines.push(now); [x, y] = n; put(x, y); } else if (k === 'L') { [x, y] = n; put(x, y); } else if (k === 'Q') { const [a, b, c, d] = n; for (let i = 1; i <= fine; i += 1) { const t = i / fine, s = 1 - t; put(s * s * x + 2 * s * t * a + t * t * c, s * s * y + 2 * s * t * b + t * t * d); } x = c; y = d; } }
  for (const l of lines) if (l.length > 2 && l[0].distanceTo(l.at(-1)) < 0.004) l.pop(); const big = Math.max(...lines.map((l) => Math.abs(area(l)))), inks = [], holes = []; for (const l of lines) { const a = area(l), ink = Math.abs(a) === big; if ((a > 0) !== ink) l.reverse(); (ink ? inks : holes).push(fatter(l, bold)); }
  return { inks, holes, left: box[0] / T - bold, right: box[2] / T + bold };
}
/** A number as shapes, its middle at 0, `tall` metres high. */
export function numberShapes(all, n, tall, { bold = 0.042, fine = 5, gap = 0.075 } = {}) {
  const list = String(n).split('').map((c) => digit(all, c, bold, fine)), wide = list.reduce((s, d) => s + d.right - d.left, 0) + gap * (list.length - 1), shapes = []; let x = -wide / 2;
  for (const d of list) { const on = (p) => new THREE.Vector2((p.x + x - d.left) * tall, (p.y - 0.5) * tall); for (const ink of d.inks) { const s = new THREE.Shape(ink.map(on)); s.holes = d.holes.map((h) => new THREE.Path(h.map(on))); shapes.push(s); } x += d.right - d.left + gap; } return { shapes, wide: wide * tall };
}
/** Where number `n` stands on a dial: its middle, for digits at `r`. */
export const seat = (n, r) => [Math.sin((n / 12) * TAU) * r, Math.cos((n / 12) * TAU) * r];

/** The shape of a hand pointing up from its axle: a round tail, a slim neck, and a head like a spear, its point at `long`. */
export function handShape({ long, tail, neck, head, wide, eye }) {
  const s = new THREE.Shape(), r = eye, h = long - head; s.moveTo(neck, r * 0.9); s.lineTo(neck * 0.86, h - 0.02 * long); s.quadraticCurveTo(neck * 0.9, h, wide * 0.62, h + head * 0.03); s.quadraticCurveTo(wide * 1.08, h + head * 0.1, wide, h + head * 0.27); s.quadraticCurveTo(wide * 0.72, h + head * 0.62, 0, long); s.quadraticCurveTo(-wide * 0.72, h + head * 0.62, -wide, h + head * 0.27); s.quadraticCurveTo(-wide * 1.08, h + head * 0.1, -wide * 0.62, h + head * 0.03); s.quadraticCurveTo(-neck * 0.9, h, -neck * 0.86, h - 0.02 * long); s.lineTo(-neck, r * 0.9);
  // Round the axle, and the tail behind it that holds the balance.
  const a = Math.asin(Math.min(1, neck / r)), steps = 9; for (let i = 1; i <= steps; i += 1) { const q = Math.PI / 2 + a + ((Math.PI - 2 * a) * i) / steps; s.lineTo(Math.cos(q) * r, Math.sin(q) * r); } s.lineTo(-neck * 0.95, -tail + wide * 0.5); for (let i = 0; i <= 12; i += 1) { const q = Math.PI * 0.86 + (i / 12) * Math.PI * 1.28; s.lineTo(Math.cos(q) * wide * 0.56, -tail + Math.sin(q) * wide * 0.56); } s.lineTo(neck * 0.95, -tail + wide * 0.5); for (let i = 0; i < steps; i += 1) { const q = Math.PI * 1.5 + a + ((Math.PI - 2 * a) * i) / steps; s.lineTo(Math.cos(q) * r, Math.sin(q) * r); } return s;
}
