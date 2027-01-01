/**
 * The light of every hour of the day in "What time is it? O'clock" (samay.js). It follows from the hour H of samay-hours.js and
 * from nothing else: the sun comes up at the right behind the hills, stands high before the tower at noon and goes down at the
 * left; then lamps, the moon and the shining dial. The stage's own sun is turned, and all goes back when the lesson is left.
 * Registers nothing.
 */
import { V, clamp01, mix, smooth } from './samay-stuff.js';

const C = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
/**
 * hour, how high and how far round the sun stands (degrees; 0 straight ahead, 90 at the right, 180 behind us, 270 at the left); then
 * `top`, `low`: the sky above and at the hills; `glow`: round the sun; `sun`: its colour and strength; `sky`, `ground`, `fill`:
 * the light from all sides; `face`: the soft light from our side; `env`: how much shines in brass; `far`: the air before the
 * hills and how thick it is; `cloud`: a cloud's lit side, its shade; `star`, `lamp`: 0 to 1.
 */
const KEYS = [
  { h: 0, el: -40, az: 0, top: C('#0c1a3f'), low: C('#2b4274'), glow: C('#23386a'), sun: C('#a9c4ff'), power: 1.05, sky: C('#6f90d8'), ground: C('#3a4568'), fill: 0.86, face: 0.42, env: 0.10, far: C('#2c4478'), thick: 0.62, cloud: C('#5a74b0'), shade: C('#28396c'), star: 1, lamp: 1, bright: 1 },
  { h: 4.4, el: -20, az: 50, top: C('#132450'), low: C('#4a5a90'), glow: C('#6a5a8a'), sun: C('#a9c4ff'), power: 0.70, sky: C('#7a92d0'), ground: C('#46507a'), fill: 0.86, face: 0.45, env: 0.12, far: C('#46588e'), thick: 0.7, cloud: C('#7a80b4'), shade: C('#3a4778'), star: 0.8, lamp: 1, bright: 1 },
  { h: 5.4, el: -4, az: 58, top: C('#35538f'), low: C('#f0a98c'), glow: C('#ff9a62'), sun: C('#ffb27a'), power: 0.25, sky: C('#a6b0de'), ground: C('#8a7a80'), fill: 1.07, face: 0.55, env: 0.18, far: C('#b79aac'), thick: 0.92, cloud: C('#ffb79c'), shade: C('#7a7aa6'), star: 0.12, lamp: 0.75, bright: 1 },
  { h: 6, el: 3.2, az: 66, top: C('#5283c4'), low: C('#ffd2a0'), glow: C('#ffb45e'), sun: C('#ffb872'), power: 1.63, sky: C('#b9c4e6'), ground: C('#a08a78'), fill: 1.12, face: 0.7, env: 0.26, far: C('#e8c0a4'), thick: 0.86, cloud: C('#ffd3b0'), shade: C('#a79ab8'), star: 0, lamp: 0.25, bright: 1 },
  { h: 7, el: 17, az: 146, top: C('#3f86d4'), low: C('#f6e6cc'), glow: C('#ffdf9c'), sun: C('#ffd59a'), power: 2.44, sky: C('#bfd2f0'), ground: C('#a89a7e'), fill: 0.99, face: 0.5, env: 0.32, far: C('#d6d6d2'), thick: 0.6, cloud: C('#fff0da'), shade: C('#b9bccc'), star: 0, lamp: 0, bright: 1 },
  { h: 8, el: 27, az: 151, top: C('#357fd2'), low: C('#dcebf4'), glow: C('#fff0cc'), sun: C('#ffe6bf'), power: 2.59, sky: C('#c0d6f4'), ground: C('#a89c80'), fill: 0.95, face: 0.42, env: 0.34, far: C('#c4d4e2'), thick: 0.5, cloud: C('#fffaf0'), shade: C('#b7c2d4'), star: 0, lamp: 0, bright: 1 },
  { h: 10, el: 41, az: 160, top: C('#2f7bd0'), low: C('#cfe6f6'), glow: C('#fff8e6'), sun: C('#fff2dc'), power: 2.63, sky: C('#c2dbf8'), ground: C('#a89c80'), fill: 0.93, face: 0.36, env: 0.36, far: C('#b9d2ea'), thick: 0.44, cloud: C('#ffffff'), shade: C('#b9c6d8'), star: 0, lamp: 0, bright: 1 },
  { h: 12, el: 50, az: 174, top: C('#2b77cf'), low: C('#c8e4f8'), glow: C('#ffffff'), sun: C('#fff6e8'), power: 2.66, sky: C('#c6dffa'), ground: C('#aca084'), fill: 0.93, face: 0.34, env: 0.36, far: C('#b2d0ec'), thick: 0.42, cloud: C('#ffffff'), shade: C('#bccadc'), star: 0, lamp: 0, bright: 1 },
  { h: 13, el: 49, az: 192, top: C('#2c78cf'), low: C('#cbe5f7'), glow: C('#ffffff'), sun: C('#fff5e4'), power: 2.66, sky: C('#c6dffa'), ground: C('#aca084'), fill: 0.93, face: 0.34, env: 0.36, far: C('#b4d1ea'), thick: 0.42, cloud: C('#ffffff'), shade: C('#bccadc'), star: 0, lamp: 0, bright: 1 },
  { h: 15, el: 36, az: 226, top: C('#347dcd'), low: C('#dbe8ec'), glow: C('#fff2d0'), sun: C('#ffe9c4'), power: 2.66, sky: C('#c2d6f2'), ground: C('#ae9e7e'), fill: 0.93, face: 0.4, env: 0.34, far: C('#c2d2de'), thick: 0.46, cloud: C('#fffaf0'), shade: C('#bcc4d2'), star: 0, lamp: 0, bright: 1 },
  { h: 16, el: 25, az: 240, top: C('#3a7ec8'), low: C('#f6e4c4'), glow: C('#ffd27a'), sun: C('#ffc26c'), power: 3.05, sky: C('#c3c6dc'), ground: C('#bd9c6a'), fill: 0.92, face: 0.62, env: 0.33, far: C('#d8d0c0'), thick: 0.54, cloud: C('#fff0d6'), shade: C('#bdb9c4'), star: 0, lamp: 0, bright: 1 },
  { h: 17.6, el: 7, az: 262, top: C('#4a78b8'), low: C('#ffcf92'), glow: C('#ffa044'), sun: C('#ffa856'), power: 2.29, sky: C('#b2b6da'), ground: C('#a8866a'), fill: 0.90, face: 0.52, env: 0.28, far: C('#e6b48c'), thick: 0.74, cloud: C('#ffcf9c'), shade: C('#a690a8'), star: 0, lamp: 0.1, bright: 1 },
  { h: 18.4, el: -2.5, az: 272, top: C('#3a5796'), low: C('#f79a72'), glow: C('#ff7a3c'), sun: C('#ff9660'), power: 0.40, sky: C('#969fd0'), ground: C('#80707e'), fill: 0.95, face: 0.55, env: 0.2, far: C('#b68698'), thick: 0.86, cloud: C('#ff9f84'), shade: C('#6f6a9a'), star: 0.06, lamp: 0.75, bright: 1 },
  { h: 19.4, el: -13, az: 284, top: C('#1b3064'), low: C('#5a6096'), glow: C('#6a5684'), sun: C('#a9c4ff'), power: 0.55, sky: C('#7a90d2'), ground: C('#4a5278'), fill: 0.90, face: 0.48, env: 0.13, far: C('#4c5a8e'), thick: 0.7, cloud: C('#7f82b8'), shade: C('#3b4678'), star: 0.7, lamp: 1, bright: 1 },
  { h: 21, el: -32, az: 310, top: C('#0f1f4a'), low: C('#34508a'), glow: C('#2b4478'), sun: C('#b4ccff'), power: 1.25, sky: C('#7d9ce4'), ground: C('#404c74'), fill: 0.93, face: 0.45, env: 0.11, far: C('#35508a'), thick: 0.6, cloud: C('#6884c2'), shade: C('#2e427a'), star: 1, lamp: 1, bright: 1 },
];
KEYS.push({ ...KEYS[0], h: 24, el: -40, az: 360 }); const NAMES = Object.keys(KEYS[0]).filter((n) => n !== 'h');
const RAD = Math.PI / 180, toward = (az, el, out = V()) => out.set(Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), -Math.cos(az * RAD) * Math.cos(el * RAD));
/** A curve through the keys without a corner, never past them. */
function read(h) {
  let i = 0; while (i < KEYS.length - 2 && h >= KEYS[i + 1].h) i += 1; const a = KEYS[i], b = KEYS[i + 1], w = b.h - a.h, k = clamp01((h - a.h) / w), k2 = k * k, k3 = k2 * k, last = KEYS.length - 1, before = i > 0 ? KEYS[i - 1] : { ...KEYS[last - 1], h: KEYS[last - 1].h - 24 }, next = i < last - 1 ? KEYS[i + 2] : { ...KEYS[1], h: KEYS[1].h + 24 }, out = { h };
  const one = (p, q, r, s, n) => { const wrap = (v, from) => (n === 'az' ? v + 360 * Math.round((from - v) / 360) : v), P = wrap(p, q), S = wrap(s, r), u = (q - P) / (a.h - before.h), m = (r - q) / w, v = (S - r) / (next.h - b.h), t = (x, y) => (x * y <= 0 ? 0 : (2 * x * y) / (x + y)); return (2 * k3 - 3 * k2 + 1) * q + (k3 - 2 * k2 + k) * w * t(u, m) + (3 * k2 - 2 * k3) * r + (k3 - k2) * w * t(m, v); };
  for (const n of NAMES) out[n] = Array.isArray(a[n]) ? a[n].map((q, c) => one(before[n][c], q, b[n][c], next[n][c])) : one(before[n], a[n], b[n], next[n], n); return out;
}
/** The way of the moon: it comes up over the snows at the left at eight, stands high in the free sky beside the tower at nine, and goes on. */
const moon = (h) => { const n = h < 12 ? h + 24 : h; return { az: mix(-41, -28, smooth((n - 19.2) / 1.8)) + 20 * smooth((n - 22) / 6), el: mix(-4, 32.5, smooth((n - 19.2) / 1.8)) - 24 * smooth((n - 25) / 4) }; };
/** All that an hour of the day is. */
export function dayAt(H) {
  const h = ((H % 24) + 24) % 24, o = read(h); o.sunTo = toward(o.az, o.el); const m = moon(h); o.moonTo = toward(m.az, m.el); o.moon = smooth((m.el + 2) / 6) * o.star;
  // Whether the light that throws the shadows is the sun or, once it is dark, the moon. Between the two it is out.
  o.byMoon = o.el < -8; o.lightTo = o.byMoon ? toward(118, 42) : toward(o.az, Math.max(o.el, 4)); o.strong = o.power * (o.byMoon ? smooth((-8 - o.el) / 8) : smooth((o.el + 5) / 7)); return o;
}
/** What the shadows are thrown round. */
const MIDDLE = V(0, 1.4, -0.4);
export class Light {
  constructor(set) { this.set = set; this.face = new THREE.DirectionalLight('#ffffff', 0.4); this.face.position.set(-1.2, 3.2, 6); this.face.target.position.set(0.3, 1.4, 0); this.lamp = new THREE.PointLight('#ffb765', 0, 7, 1.5); this.lamp.position.set(2.15, 2.5, 0.75); set.add(this.face, this.face.target, this.lamp); this.p = V(); }
  /** `day` from dayAt; `scene`; the set has already been put where it stands. */
  show(day, scene) {
    const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light'); if (!sun || !fill) return; const el = sun.el?.object3D ?? sun.parent; this.was ??= { sun, fill, scene, el, p: el.position.clone(), s: sun.intensity, c: sun.color.clone(), f: fill.intensity, a: fill.color.clone(), g: fill.groundColor.clone(), e: scene.environmentIntensity, n: sun.shadow.normalBias, b: sun.shadow.bias, t: sun.target.position.clone() };
    const { p } = this; this.set.localToWorld(p.copy(MIDDLE)); el.position.copy(p).addScaledVector(day.lightTo, 11); el.updateMatrixWorld(); if (!sun.target.parent) scene.add(sun.target); sun.target.position.copy(p); sun.target.updateMatrixWorld(); sun.color.setRGB(...day.sun); sun.intensity = day.strong; sun.shadow.normalBias = 0.022; sun.shadow.bias = -0.0006;
    fill.color.setRGB(...day.sky); fill.groundColor.setRGB(...day.ground); fill.intensity = day.fill; scene.environmentIntensity = day.env; this.face.intensity = day.face; this.face.color.setRGB(mix(1, 0.86, day.star), mix(0.95, 0.9, day.star), mix(0.88, 1, day.star)); this.lamp.intensity = 3.6 * day.lamp;
  }
  remove() { const w = this.was; if (w) { w.sun.color.copy(w.c); w.sun.intensity = w.s; w.sun.shadow.normalBias = w.n; w.sun.shadow.bias = w.b; w.el.position.copy(w.p); w.sun.target.position.copy(w.t); w.fill.color.copy(w.a); w.fill.groundColor.copy(w.g); w.fill.intensity = w.f; w.scene.environmentIntensity = w.e; } this.face.dispose(); this.lamp.dispose(); }
}
