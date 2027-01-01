/**
 * THE COLOURS of the court in "Simple sentences" (baoli.js): marigold strings on the posts of the gate, a bougainvillea that pours over the wall of the well, brass and clay
 * pots at the side, a kite and two pigeons far off; and the two things that help on a hot day, a big parasol and a hand fan of palm leaf.
 *
 * Nothing of this is ever behind the letters. Registers nothing.
 */
import { Heap, TAU, V, mix, quiet, rgb, shape, smooth, some } from './baoli-stuff.js';
import { PLACE } from './baoli-ghar.js';

const cloth = (more = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.4, side: THREE.DoubleSide, ...more });
/** Round heads of marigold on strings, and the mango leaves between them; each string hangs from a nail and swings a little. */
function marigolds() {
  const b = new Heap(), hues = ['#f08a12', '#f7b41c', '#ee7a10', '#f9c52e'].map(rgb), leaf = rgb('#3f7a2c'), head = (x, y, z, r, hue) => b.sheet(7, 4, (u, v) => { const a = u * TAU, c = v * Math.PI, k = r; return [x + Math.sin(c) * Math.sin(a) * k, y + Math.cos(c) * k * 0.82, z + Math.sin(c) * Math.cos(a) * k]; }, (u, v) => hue.map((q) => q * (0.62 + 0.46 * Math.abs(Math.sin(v * 15.7 + u * 31.4)))));
  const string = (x, y, z, n, r = 0.052) => { for (let i = 0; i < n; i += 1) head(x + 0.008 * Math.sin(i * 1.9), y - i * r * 1.58, z + 0.006 * Math.cos(i * 2.3), r * (0.92 + 0.16 * some(i, 31)), hues[(i >> 1) % 4]); const e = y - n * r * 1.58 - 0.01; for (const s of [-1, 0, 1]) b.sheet(1, 2, (u, v) => [x + s * 0.05 * v + (u - 0.5) * 0.045 * Math.sin(Math.PI * (0.15 + 0.8 * v)), e - 0.13 * v, z + 0.01 - 0.01 * Math.abs(s)], leaf); };
  const { gateZ: z } = PLACE; for (const s of [-1, 1]) { string(s * 3.80, 2.50, z + 0.33, 10); string(s * 4.06, 2.50, z + 0.33, 8); string(s * 3.52, 2.56, z + 0.30, 5); } return b.done();
}
/** Bougainvillea: three papery leaves of pink to a flower, in clouds over dark green. */
function bougain() {
  const P = [], N = [], C = [], I = [], pink = ['#d81f72', '#e8408c', '#c2185b', '#f06aa6'].map(rgb), green = ['#3d6b2a', '#2f5a24', '#56802f'].map(rgb), n = V(), a = V(), b = V();
  const petal = (p, q, l, w, hue) => { const o = P.length / 3; n.set(...q).normalize(); a.set(some(o, 41) - 0.5, some(o, 42) - 0.5, some(o, 43) - 0.5).cross(n).normalize(); b.crossVectors(n, a); for (const [i, j, lift] of [[-1, 0, 0], [0, -0.55, 0.25], [1, 0, 0], [0, 0.55, 0.25]]) { P.push(...[0, 1, 2].map((k) => p[k] + a.getComponent(k) * i * l + b.getComponent(k) * j * w * 2 + n.getComponent(k) * lift * l)); N.push(n.x, n.y * 0.6 + 0.35, n.z); C.push(...hue); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  /* soft clouds [x, y, z, across, up, along, how many]: over the rim on the left, and down the wall */ let k = 0; const rim = 2.28; for (const [x, y, z, rx, ry, rz, many] of [[-7.5, rim + 0.35, -6.4, 0.9, 0.55, 1.1, 170], [-7.2, rim + 0.15, -7.7, 0.8, 0.45, 0.9, 110], [-6.95, rim - 0.45, -6.7, 0.45, 0.75, 0.7, 130], [-6.75, rim - 1.0, -7.1, 0.3, 0.5, 0.45, 90], [-7.3, rim + 0.1, -5.2, 0.6, 0.4, 0.7, 110]]) for (let i = 0; i < many; i += 1, k += 1) { const t = some(k, 44) * TAU, c = mix(-0.5, 1, some(k, 45)), q = Math.sqrt(1 - c * c), w = [Math.cos(t) * q, c, Math.sin(t) * q], out = 0.72 + 0.34 * some(k, 46), deep = 0.55 + 0.45 * smooth((w[1] + 0.6) / 1.3), pinky = some(k, 47) > 0.34, hue = (pinky ? pink[Math.floor(some(k, 48) * 4)] : green[Math.floor(some(k, 49) * 3)]).map((v) => v * deep); petal([x + w[0] * rx * out, y + w[1] * ry * out, z + w[2] * rz * out], [w[0] + 0.5, w[1] + 0.3, w[2] + 0.6], pinky ? 0.085 : 0.10, pinky ? 0.055 : 0.04, hue); }
  return shape(P, N, I, { color: [C, 3] });
}
/** A pot thrown on the wheel: its foot at 0, `k` how large. */
const LINE = [[0.02, 0], [0.11, 0.008], [0.20, 0.08], [0.225, 0.165], [0.19, 0.25], [0.115, 0.31], [0.092, 0.345], [0.115, 0.375], [0.135, 0.388], [0.122, 0.396], [0.088, 0.36]];
function pot(k, hue) { const way = new THREE.CatmullRomCurve3(LINE.map(([r, h]) => V(r, h, 0))).getPoints(11), c = rgb(hue), b = new Heap(); b.sheet(15, 11, (u, v) => { const q = way[Math.round(v * 11)], i = Math.min(10, Math.floor(v * 11)), f = v * 11 - i, r = mix(way[i].x, way[i + 1].x, f), h = mix(way[i].y, way[i + 1].y, f), a = u * TAU; void q; return [Math.sin(a) * r * k, h * k, Math.cos(a) * r * k]; }, (u, v) => c.map((q) => q * (0.72 + 0.36 * smooth(v * 2.2)) * (v > 0.95 ? 0.35 : 1))); return b.done(); }

/** A big parasol of sewn cloth, its middle at 0, its stick down along -y; red, marigold and cream, with a fringe. */
function parasol() {
  const b = new Heap(), R = 0.62, H = 0.25, hue = ['#c8322c', '#f0a92c'].map(rgb), cream = rgb('#f4e3bd'), n = 8; b.sheet(n * 6, 8, (u, v) => { const a = u * TAU, q = (u * n) % 1, r = R * v, sag = 0.045 * Math.sin(Math.PI * q) * v * v; return [Math.sin(a) * r * (1 - sag), H * (1 - v ** 1.8) - sag * 0.8, Math.cos(a) * r * (1 - sag)]; }, (u, v) => { const c = v > 0.80 && v < 0.94 ? cream : hue[Math.max(0, Math.floor(u * n - 1e-6)) % 2]; return c; });
  b.sheet(64, 1, (u, v) => { const a = u * TAU, r = R * (1 - 0.045 * Math.sin(Math.PI * ((u * n) % 1))), d = v * 0.055; return [Math.sin(a) * r, -0.036 * Math.sin(Math.PI * ((u * n) % 1)) - d, Math.cos(a) * r]; }, cream); return b.done();
}
/** A hand fan of palm leaf: the blade over the hand, its handle at 0. */
function fan() {
  const b = new Heap(), leaf = ['#e9c77c', '#d3a455'].map(rgb), red = rgb('#c23a30'), R = 0.125; b.sheet(28, 5, (u, v) => { const a = u * TAU, r = R * v; return [Math.sin(a) * r * 1.08, 0.055 + R + Math.cos(a) * r, 0.006 * Math.cos(a * 14) * v]; }, (u, v) => (v > 0.84 ? red : leaf[Math.floor(u * 28) % 2])); b.tube([[0, -0.07, 0, 0.0085], [0, 0.06, 0, 0.0085], [0, 0.20, 0.004, 0.006]], 7, rgb('#8a4a25')); return b.done();
}
/** A paper kite with its tail, far away. */
function kite() { const b = new Heap(), q = (pts, hue) => b.flat(pts, [0, 0, 1], rgb(hue)); q([[0, 0.62, 0], [-0.5, 0.1, 0], [0, 0.1, 0]], '#e2382f'); q([[0, 0.62, 0], [0, 0.1, 0], [0.5, 0.1, 0]], '#f7b52c'); q([[-0.5, 0.1, 0], [0, -0.62, 0], [0, 0.1, 0]], '#f7b52c'); q([[0, 0.1, 0], [0, -0.62, 0], [0.5, 0.1, 0]], '#e2382f'); for (let i = 0; i < 4; i += 1) q([[-0.13, -0.80 - i * 0.28, 0], [0.13, -0.70 - i * 0.28, 0], [0.13, -0.86 - i * 0.28, 0], [-0.13, -0.66 - i * 0.28, 0]], i % 2 ? '#2f7fb6' : '#e2382f'); return b.done(); }
/** A pigeon on the wing: body, tail and two wings that are moved. */
function pigeon() {
  const g = new THREE.Group(), m = cloth(), grey = rgb('#8e9aa8'), dark = rgb('#55606e'), b = new Heap(); b.sheet(8, 6, (u, v) => { const a = u * TAU, r = 0.085 * Math.sin(Math.PI * v) ** 0.7; return [Math.sin(a) * r, Math.cos(a) * r * 0.85, 0.24 - 0.46 * v]; }, (u, v) => (v < 0.3 ? dark : grey)); b.flat([[-0.03, 0, -0.18], [0.03, 0, -0.18], [0.09, 0, -0.36], [-0.09, 0, -0.36]], [0, 1, 0], dark); g.add(new THREE.Mesh(b.done(), m));
  g.wings = [-1, 1].map((s) => { const w = new Heap(); w.flat([[0, 0, 0.11], [s * 0.24, 0, 0.13], [s * 0.46, 0, -0.02], [s * 0.24, 0, -0.08], [0, 0, -0.09]], [0, 1, 0], grey); const q = new THREE.Mesh(w.done(), m), h = new THREE.Group(); h.add(q); g.add(h); return h; }); return g;
}

/** Where the pots stand: [x, z, how large, its metal or clay, stands on]. */
export const POTS = { brass: [-2.86, -2.52], clay: [2.92, -2.50] };
export class Rang {
  constructor(on) {
    const put = (o, casts = false, takes = true) => { o.traverse((q) => { if (q.isMesh) { quiet(q, takes, casts); q.frustumCulled = false; } }); on.add(o); return o; }, mesh = (g, m = cloth()) => new THREE.Mesh(g, m); this.flowers = put(mesh(marigolds()), false); this.vine = put(mesh(bougain(), cloth({ roughness: 0.8 })), false, false);
    const brass = cloth({ roughness: 0.28, metalness: 0.85, envMapIntensity: 1.6 }), clay = cloth({ roughness: 0.85 }), heap = (at, m, list) => { const g = new THREE.Group(); g.position.set(at[0], PLACE.floor, at[1]); for (const [x, y, z, k, hue] of list) { const p = mesh(pot(k, hue), m); p.position.set(x, y, z); g.add(p); } return put(g, true, false); /* the shadow of a child across a small pot looks like a hole in it */ };
    this.pots = { brass: heap(POTS.brass, brass, [[0, 0, 0, 1.15, '#d9a441'], [0, 0.435, 0, 0.78, '#e2b04c'], [0.36, 0, 0.16, 0.72, '#cf9838']]), clay: heap(POTS.clay, clay, [[0, 0, 0, 1.2, '#b9562f'], [0, 0.455, 0, 0.8, '#c96a3a'], [-0.36, 0, 0.14, 0.7, '#a94d2b']]) };
    this.parasol = new THREE.Group(); this.shade = mesh(parasol()); const stick = new Heap(); stick.tube([[0, 0.32, 0, 0.016], [0, -1.5, 0, 0.016]], 8, rgb('#7c4526')); this.parasol.add(this.shade, mesh(stick.done())); put(this.parasol, true); this.fan = put(mesh(fan()), true); this.kite = put(mesh(kite(), cloth({ roughness: 1, emissive: '#3a2416', emissiveIntensity: 0.5 })), false, false); this.birds = [0, 1].map(() => put(pigeon(), false, false));
  }
  /** `shade`: where the parasol throws its shadow [x, y, z] and the way to the sun, or null. `rock`: { brass, clay } how far the pots lean. */
  tick(clock, { shade = null, rock = {}, all = false } = {}) {
    this.flowers.rotation.z = 0.004 * Math.sin(clock * 0.9); this.parasol.visible = !!shade || all; if (shade) { const { at, sun, far = 1.0 } = shade; this.parasol.position.set(...[0, 1, 2].map((k) => at[k] + sun[k] * far)); this.parasol.quaternion.setFromUnitVectors(V(0, 1, 0), V(...sun).lerp(V(0, 1, 0.1), 0.42).normalize()); this.shade.rotation.y = 0.2; }
    for (const k of ['brass', 'clay']) { this.pots[k].rotation.z = 0.10 * (rock[k] ?? 0); this.pots[k].rotation.x = 0.05 * (rock[k] ?? 0); }
    this.kite.position.set(-15.2 + 0.7 * Math.sin(clock * 0.33), 6.1 + 0.5 * Math.sin(clock * 0.47), -20); this.kite.rotation.z = 0.35 + 0.22 * Math.sin(clock * 0.61); this.birds.forEach((b, i) => { const a = clock * 0.16 + i * 0.28, w = Math.sin(clock * 9 + i * 2) * (0.5 + 0.5 * Math.sin(clock * 0.7 + i)); b.position.set(13.5 + 5.5 * Math.cos(a), 6.3 + 0.5 * Math.sin(a * 2) + 0.3 * i, -19 + 4.0 * Math.sin(a)); b.rotation.set(0, Math.atan2(-Math.sin(a) * 5.5, Math.cos(a) * 4.0), 0.15); b.wings.forEach((q, k) => { q.rotation.z = (k ? 1 : -1) * (0.15 + 0.75 * w); }); });
  }
}
void mix;
