/**
 * What the girl of "गिनती 1 से 20" (ghati.js) has with her, and what falls on her: a woven basket on a flat stone at the brook, the petals that fill it
 * with every right answer, and at the very end the petals of all four rows that the wind carries to her. Here are also the small figures that a touched flower shows:
 * its own place in the count. Registers nothing.
 */
import { BASKET, ROWS } from './ghati-dhara.js';
import { TAU, clamp01, joined, mix, net, numbers, quiet, rgb, shady, smooth, some } from './ghati-stuff.js';

/** The colours of the four rows, a light and a deep one. */
const HUES = [['#f23a63', '#c9123f'], ['#ff9a1f', '#f2720c'], ['#4f9df0', '#2f6fd6'], ['#f4efe4', '#dcd8d6']].map((p) => p.map(rgb));
/** How wide and how high the basket is. */
const WIDE = 0.105, TALL = 0.105, FULL = 44, RAIN = 84;

/** Cane, over and under: colour and light of the weave. */
const weave = () => numbers(256, 64, (u, v) => { const X = u * 28, Y = v * 7, i = Math.floor(X), j = Math.floor(Y), over = (i + j) % 2, a = Math.abs((X % 1) - 0.5) * 2, b = Math.abs((Y % 1) - 0.5) * 2, high = over ? Math.cos(a * 1.35) * (0.72 + 0.28 * Math.cos(b * 1.4)) : 0.62 * Math.cos(b * 1.5), k = clamp01(high) * (0.86 + 0.14 * some(i * 7 + j * 31, 3)), warm = 0.5 + 0.5 * some(i + j * 13, 9); return [mix(0.30, 0.90, k), mix(0.17, 0.64 + 0.05 * warm, k), mix(0.07, 0.33 + 0.06 * warm, k), 1]; }, { srgb: true, repeat: true });
function basket() {
  const STRAW = [1, 1, 1], ring = (y, r, thick, n = 26, m = 5) => net(n, m, (i, j) => { const a = i * TAU, b = j * TAU, q = r + Math.cos(b) * thick; return [Math.sin(a) * q, y + Math.sin(b) * thick, Math.cos(a) * q]; }), side = (k) => WIDE * (0.70 + 0.30 * Math.sin(k * 1.75) ** 0.8);
  const wall = net(4, 24, (i, j) => { const a = -j * TAU, r = side(i); return [Math.sin(a) * r, i * TALL, Math.cos(a) * r]; }), inner = net(3, 20, (i, j) => { const a = j * TAU, r = side(i) * 0.93; return [Math.sin(a) * r, 0.012 + i * (TALL - 0.012), Math.cos(a) * r]; }), handle = net(16, 5, (i, j) => { const a = i * Math.PI, b = -j * TAU, r = WIDE * 0.99 + 0.0085 * Math.cos(b); return [Math.cos(a) * r, TALL - 0.004 + Math.sin(a) * r * 1.18, 0.0085 * Math.sin(b)]; });
  const set = (g, x, y) => { const uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * x, uv.getY(i) * y); return g; }; set(wall, 1, 1); set(inner, 1, 1);
  const rim = ring(TALL, WIDE * 0.985, 0.0095), foot = ring(0.006, WIDE * 0.70, 0.0075, 22, 4); for (const g of [rim, foot, handle]) { const uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getY(i) * 1.4, 0.02 + 0.12 * uv.getX(i)); }
  const parts = [{ g: wall, tint: STRAW }, { g: inner, tint: [0.40, 0.34, 0.28] }, { g: rim, tint: [0.92, 0.80, 0.64] }, { g: foot, tint: [0.80, 0.70, 0.58] }, { g: handle, tint: [0.92, 0.80, 0.64] }], uv = parts.flatMap(({ g }) => Array.from(g.getAttribute('uv').array)), all = joined(parts); all.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return all;
}

export class Saman {
  constructor(set) {
    this.group = new THREE.Group(); set.add(this.group); this.cane = weave(); this.stuff = new THREE.MeshStandardMaterial({ map: this.cane, vertexColors: true, roughness: 0.78, envMapIntensity: 0.4, side: THREE.DoubleSide }); this.basket = shady(new THREE.Mesh(basket(), this.stuff)); this.basket.name = 'basket'; this.group.add(this.basket);
    const leaf = net(3, 2, (i, j) => { const x = j * 2 - 1, w = 0.42 * Math.sin(Math.PI * (0.10 + 0.78 * i)) ** 0.8; return [x * w, i - 0.5, 0.20 * Math.sin(i * 2.6) + 0.35 * w * x * x]; }); this.petalStuff = new THREE.MeshStandardMaterial({ roughness: 0.66, envMapIntensity: 0.4, side: THREE.DoubleSide }); const P = this.petals = quiet(new THREE.InstancedMesh(leaf, this.petalStuff, FULL + RAIN), true); P.name = 'petals'; P.frustumCulled = false; P.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < FULL + RAIN; i += 1) P.setColorAt(i, this.hue(i)); this.group.add(P);
    this.o = new THREE.Object3D(); this.minis = [];
  }
  /** Where the basket stands in row r. */
  static at(r) { return [BASKET.x, ROWS[r].y + BASKET.up, ROWS[r].z + BASKET.z]; }
  /**
   * `r`: the row it stands at; `fill`: how many right answers it holds (0 to 5); `come`: how far the petals of the newest have fallen in (0 to 1); `tip`: it rocks; `hop`: petals jump;
   * `rain`: the second of the rain, less than 0 none; `heads`: where the flowers are; `lap`: the girl's lap, in the set.
   */
  show({ r, fill, come = 1, tip = 0, hop = 0, rain = -1, clock }, heads, lap) {
    const { basket: B, petals: P, o } = this, at = Saman.at(r); B.position.set(...at); B.rotation.set(0.10 * Math.sin(clock * 11) * tip, 0.55, 0.16 * Math.sin(clock * 11 + 1) * tip); let n = 0;
    const each = FULL / 5; for (let i = 0; i < FULL; i += 1) { const own = Math.floor(i / each), k = own < fill - 1 ? 1 : own < fill ? clamp01(come * 1.5 - 0.5 * ((i % each) / each)) : 0; if (k <= 0) continue; const w = i * 2.39996, q = Math.sqrt(((i * 7) % FULL + 0.5) / FULL), h = 0.060 + 0.052 * (i / FULL) + 0.022 * (1 - q * q), e = 1 - (1 - k) ** 2, up = hop * (0.05 + 0.10 * some(i, 511)) * (0.6 + 0.4 * some(i, 512)); o.position.set(at[0] + Math.cos(w) * q * WIDE * mix(1.5, 0.80, e), at[1] + h + up + 0.30 * (1 - k) * (1 - k * 0.4), at[2] + Math.sin(w) * q * WIDE * mix(1.5, 0.80, e)); o.rotation.set(-1.25 + 0.7 * (some(i, 513) - 0.5) + 3 * (1 - k) + 4 * hop * (some(i, 515) - 0.5), w, 0.8 * (some(i, 514) - 0.5)); o.scale.setScalar(0.052 * smooth(k * 3)); o.updateMatrix(); P.setMatrixAt(n, o.matrix); P.setColorAt(n, this.hue(i)); n += 1; }
    if (rain >= 0) for (let i = 0; i < RAIN; i += 1) {
      /* the wind lifts a loose petal beside a flower, carries it over in a low arc, and it sinks round her; it stays where it lands */
      const id = FULL + i, start = 0.5 + 4.2 * some(i, 521), long = 2.6 + 1.2 * some(i, 522), k = (rain - start) / long; if (k <= 0) continue; const e = clamp01(k), from = heads[(i * 7) % 20].at, head = [from[0], from[1] - ((i * 7) % 20 < 5 ? 0.24 : 0), from[2]], /* never small things before the sky */ w = i * 2.39996, near = i % 3 === 0, q = Math.sqrt(some(i, 523)), to = near ? [lap[0] + Math.cos(w) * 0.13 * q, lap[1] + 0.012, lap[2] + 0.03 + 0.07 * Math.sin(w) * q] : [lap[0] - 0.30 + Math.cos(w) * 0.80 * q, ROWS[3].y + 0.012, 0.16 + 0.24 * Math.sin(w) * q], s1 = smooth(e), sway = Math.sin(e * Math.PI) * 0.07, top = Math.max(head[1], lap[1] + 0.62) + 0.10; const m = 1 - s1; o.position.set(m * m * head[0] + 2 * m * s1 * mix(head[0], to[0], 0.75) + s1 * s1 * to[0] + sway * Math.sin(rain * 2.6 + i), m * m * head[1] + 2 * m * s1 * top + s1 * s1 * to[1], m * m * (head[2] + 0.06) + 2 * m * s1 * mix(head[2], to[2], 0.55) + s1 * s1 * to[2] + sway * Math.cos(rain * 2.1 + i)); const spin = (1 - s1) * (4 + 5 * some(i, 524)); o.rotation.set(-1.45 + spin, w + spin * 0.6, 0.4 * (some(i, 525) - 0.5)); o.scale.setScalar(0.066 * smooth(e * 8)); o.updateMatrix(); P.setMatrixAt(n, o.matrix); P.setColorAt(n, this.hue(id)); n += 1; }
    P.count = n; P.visible = n > 0; P.instanceMatrix.needsUpdate = true; if (P.instanceColor) P.instanceColor.needsUpdate = true;
  }
  hue(i) { const list = (this.hues ??= Array.from({ length: FULL + RAIN }, (_, k) => { const c = new THREE.Color(), own = k < FULL ? (some(k, 502) < 0.35 ? Math.floor(some(k, 503) * 4) : [0, 1, 1, 2, 3][Math.min(4, Math.floor((k / FULL) * 5))]) : Math.floor(((k - FULL) * 7) % 20 / 5), [a, b] = HUES[own], q = some(k, 504); return c.setRGB(...a.map((v, n) => mix(v, b[n], q))); })); return list[i]; }
  /** Small solid figures: `list` of { n, at, k }, at most three, `tall` metres, looking at `eye`. `all`: the great ones, whose shapes they borrow (ghati-ank.js). */
  small(list, all, tall, eye) {
    while (this.minis.length < 3 && all) { const g = new THREE.Group(); g.add(quiet(new THREE.Mesh(all[0].children[0].geometry, all[0].children[0].material)), quiet(new THREE.Mesh(all[0].children[1].geometry, all[0].children[1].material))); g.visible = false; this.minis.push(g); this.group.add(g); }
    this.minis.forEach((g, i) => { const q = list[i]; g.visible = Boolean(q) && q.k > 0.01; if (!g.visible) return; const from = all[q.n - 1]; for (const c of [0, 1]) { g.children[c].geometry = from.children[c].geometry; g.children[c].material = from.children[c].material; } g.position.set(...q.at); g.scale.setScalar(tall * (q.n > 9 ? 0.9 : 1) * q.k); g.up.set(0, 1, 0); g.rotation.set(Math.atan2(eye[1] - q.at[1], Math.hypot(eye[0] - q.at[0], eye[2] - q.at[2])) * -1, Math.atan2(eye[0] - q.at[0], eye[2] - q.at[2]), 0, 'YXZ'); });
  }
  remove() { this.basket.geometry.dispose(); this.petals.geometry.dispose(); this.petals.dispose(); this.stuff.dispose(); this.petalStuff.dispose(); this.cane.dispose(); this.group.removeFromParent(); }
}
