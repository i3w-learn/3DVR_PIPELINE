/**
 * What stands along the path of "The Hare and the Tortoise" (pagdandi.js): the red ribbon
 * of the start between two sticks, the wooden bridge, the garland of the finish between two bamboo
 * poles with its striped cloth, the leaves of the hare's bed, and tall wild flowers that nod when they are touched.
 *
 * Each is a sum of what it is told (how far the ribbon is drawn, how long ago it was let go, how far the leaves are gathered), never of what went before.
 */
import { groundMap } from '../scene/ground-material.js';
import { rockStuff } from './panghat-land.js';
import { BED, BRIDGE, FAR, FINISH, G, START, land, rise } from './pagdandi-land.js';
import { TAU, V, clamp01, mix, quiet, smooth, some } from './pagdandi-stuff.js';

const linear = new THREE.Color();
/** One net out of many small ones: each `add` gives corners [x, y, z], a colour for each, and triangles; `uv` when there is a picture. */
export class Net {
  at = []; paint = []; uv = []; index = [];
  add(points, color, tris, uv = null) { const b = this.at.length / 3; points.forEach((p, i) => { this.at.push(...p); const c = Array.isArray(color) ? color[i] : color; if (c?.isColor) this.paint.push(c.r, c.g, c.b); else { linear.set(c); this.paint.push(linear.r, linear.g, linear.b); } const q = uv?.[i] ?? [0, 0]; this.uv.push(...q); }); for (const t of tris) this.index.push(b + t); }
  /** A round stick through `points`, thick `r0` to `r1`; `tone(k, a)` its colour. */
  stick(points, r0, r1, across, steps, tone, long = 1) { const line = new THREE.CatmullRomCurve3(points), t = V(), p = V(), a = V(), b = V(), at = [], col = [], uv = [], tris = []; for (let i = 0; i <= steps; i += 1) { const k = i / steps; line.getPoint(k, p); line.getTangent(k, t); a.set(0.3, 0.1, 0.95).cross(t).normalize(); b.crossVectors(t, a); for (let j = 0; j <= across; j += 1) { const w = (j / across) * TAU, r = (typeof r0 === 'function' ? r0(k) : mix(r0, r1, k)); at.push([p.x + (a.x * Math.cos(w) + b.x * Math.sin(w)) * r, p.y + (a.y * Math.cos(w) + b.y * Math.sin(w)) * r, p.z + (a.z * Math.cos(w) + b.z * Math.sin(w)) * r]); col.push(new THREE.Color(tone(k, w))); uv.push([j / across, k * long]); } } for (let i = 0; i < steps; i += 1) for (let j = 0; j < across; j += 1) { const q = i * (across + 1) + j, s = q + across + 1; tris.push(q, q + 1, s, s, q + 1, s + 1); } this.add(at, col, tris, uv); }
  done() { const g = new THREE.BufferGeometry(); for (const [k, l, n] of [['position', this.at, 3], ['color', this.paint, 3], ['uv', this.uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); g.setIndex(this.index); g.computeVertexNormals(); return g; }
}

/** The bridge: worn planks on two logs, a rail of rope only on the far side, so that nobody who crosses is hidden. */
function bridge() {
  const n = new Net(), N = 11, { x, half, z, wide } = BRIDGE, tones = ['#b98f63', '#a67c53', '#c49c70', '#97714c', '#b08558'];
  for (let i = 0; i < N; i += 1) {
    const cx = x - half + ((i + 0.5) / N) * half * 2, w = (half * 2) / N - 0.012, y = rise(cx, z), tilt = Math.atan2(rise(cx + 0.03, z) - rise(cx - 0.03, z), 0.06), turn = 0.03 * (some(i, 1) - 0.5), long = wide * (0.97 + 0.07 * some(i, 2)), off = 0.05 * (some(i, 3) - 0.5), c = new THREE.Color(tones[i % 5]).multiplyScalar(0.8 + 0.35 * some(i, 4)), h = 0.045, P = (a, b, d) => { const u = a * w / 2, v = b * h - h, s = d * long + off, X = cx + u * Math.cos(tilt) - v * Math.sin(tilt) + s * turn; return [X, y + u * Math.sin(tilt) + v * Math.cos(tilt), z + s]; }, dark = c.clone().multiplyScalar(0.5), S = [-1, -0.33, 0.33, 1], u0 = some(i, 5), u1 = u0 + 0.16;
    n.add([...S.map((d) => P(-1, 1, d)), ...S.map((d) => P(1, 1, d))], c, [0, 1, 4, 1, 5, 4, 1, 2, 5, 2, 6, 5, 2, 3, 6, 3, 7, 6], [...S.map((d) => [u0, d * 0.6]), ...S.map((d) => [u1, d * 0.6])]); n.add([P(-1, 1, 1), P(1, 1, 1), P(1, 0, 1), P(-1, 0, 1)], [c, c, dark, dark], [0, 3, 1, 1, 3, 2], [[u0, 0], [u1, 0], [u1, 0.05], [u0, 0.05]]); for (const e of [-1, 1]) n.add([P(e, 1, -1), P(e, 1, 1), P(e, 0, 1), P(e, 0, -1)], dark, e < 0 ? [0, 3, 1, 1, 3, 2] : [0, 1, 3, 1, 2, 3]);
  }
  const bark = (k, a) => (Math.sin(a * 5 + k * 9) > 0.2 ? '#7a5c40' : '#5f4530'); for (const e of [-1, 1]) n.stick([-1.22, -0.6, 0, 0.6, 1.22].map((k) => V(x + k * half, rise(x + Math.max(-0.99, Math.min(0.99, k)) * half, z) - 0.105 - (Math.abs(k) > 1 ? 0.03 : 0), z + e * (wide - 0.14))), 0.055, 0.05, 7, 8, bark, 3);
  const posts = [-1.05, 0, 1.05].map((k) => V(x + k * half, rise(x + Math.max(-0.98, Math.min(0.98, k)) * half, z), z - wide - 0.05)); for (const p of posts) n.stick([V(p.x, p.y - 0.25, p.z), V(p.x + 0.01, p.y + 0.44, p.z)], 0.034, 0.03, 6, 3, bark, 1); for (let i = 0; i < 2; i += 1) n.stick([posts[i].clone().add(V(0, 0.38, 0.02)), posts[i].clone().lerp(posts[i + 1], 0.5).add(V(0, 0.3, 0.02)), posts[i + 1].clone().add(V(0, 0.38, 0.02))], 0.014, 0.014, 5, 8, (k) => (Math.sin(k * 90) > 0 ? '#d8bd8a' : '#b3935f'));
  const m = new THREE.MeshStandardMaterial({ map: groundMap('panghat_wood.jpg', 1, THREE.SRGBColorSpace), vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }); m.color.setScalar(1.6); return quiet(new THREE.Mesh(n.done(), m), true, true);
}

/** The ribbon of the start: red satin straight across the path, hip-high, from a small post to the other. Two halves meet in the middle; let go they swing down and hang. A bow sits on each post. */
export const POSTS = [[START + 0.44, -2.34], [START - 0.12, -3.78]]; // the far one stands before the stone, at its left
const HIGH = 0.42, WIDE = 0.075, LOBE = 10, TAIL = 6;
class Ribbon {
  constructor(set) {
    const n = new Net(), bark = (k, a) => (Math.sin(a * 3 + k * 17) > 0.1 ? '#a98560' : '#86643f'); this.tops = POSTS.map(([x, z]) => { const y = land(x, z); n.stick([V(x, y - 0.1, z), V(x + 0.006, y + 0.25, z), V(x, y + HIGH + 0.09, z)], 0.026, 0.021, 9, 5, bark); n.add([...Array(9)].map((_, q) => { const a = (q / 9) * TAU; return [x + 0.021 * Math.cos(a), y + HIGH + 0.09, z + 0.021 * Math.sin(a)]; }), '#e0c396', [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 6, 5, 0, 7, 6, 0, 8, 7]); return V(x, y + HIGH, z); });
    this.sticks = quiet(new THREE.Mesh(n.done(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })), true); set.add(this.sticks);
    const N = this.n = 15, W = 3, g = new THREE.BufferGeometry(), idx = []; this.at = new Float32Array(2 * (N + 1) * (W + 1) * 3); g.setAttribute('position', new THREE.BufferAttribute(this.at, 3)); for (let h = 0; h < 2; h += 1) for (let i = 0; i < N; i += 1) for (let j = 0; j < W; j += 1) { const a = h * (N + 1) * (W + 1) + i * (W + 1) + j, b = a + W + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(idx); g.computeVertexNormals();
    const shade = new Float32Array(2 * (N + 1) * (W + 1) * 3); for (let i = 0; i < shade.length; i += 1) { const v = Math.floor(i / 3), j = v % (W + 1), u = Math.floor(v / (W + 1)); shade[i] = (j === 0 ? 0.62 : j === W ? 0.8 : 1) * (0.9 + 0.1 * Math.sin(u * 1.9)); } g.setAttribute('color', new THREE.BufferAttribute(shade, 3)); // its edges darker, a soft fold here and there
    const satin = new THREE.MeshPhysicalMaterial({ color: '#c40d14', roughness: 0.42, sheen: 0.12, sheenColor: new THREE.Color('#ff8a70'), side: THREE.DoubleSide }); this.band = quiet(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#b5101a', roughness: 0.85, vertexColors: true, side: THREE.DoubleSide })), true); this.band.frustumCulled = false; set.add(this.band);
    // The bows: two loops, two tails and a knot on each post; their corners are set anew when one is untied.
    const b = new THREE.BufferGeometry(), tris = [], one = 2 * (LOBE + 2) + 4 * TAIL + 9; this.bowAt = new Float32Array(2 * one * 3); for (let h = 0; h < 2; h += 1) { let o = h * one; for (let e = 0; e < 2; e += 1) { for (let q = 1; q <= LOBE; q += 1) tris.push(o, o + q, o + q + 1); o += LOBE + 2; } for (let e = 0; e < 2; e += 1) { for (let q = 0; q < TAIL - 1; q += 1) tris.push(o + q * 2, o + q * 2 + 1, o + q * 2 + 2, o + q * 2 + 2, o + q * 2 + 1, o + q * 2 + 3); o += TAIL * 2; } for (let q = 0; q < 8; q += 1) tris.push(o, o + 1 + q, o + 1 + ((q + 1) % 8)); } b.setAttribute('position', new THREE.BufferAttribute(this.bowAt, 3)); b.setIndex(tris); this.bows = quiet(new THREE.Mesh(b, satin), true); this.bows.frustumCulled = false; set.add(this.bows); this.tie(0, 0);
  }
  /** The bows: `open` 0 tied, 1 undone, its loops drawn out into two long tails. */
  tie(open, beat) {
    const { bowAt: at } = this; let q = 0; const put = (x, y, z) => { at[q] = x; at[q + 1] = y; at[q + 2] = z; q += 3; }, o = clamp01(open), big = 1 - 0.94 * o; this.tops.forEach(({ x, y, z }, h) => { const Z = z + 0.032;
      for (const s of [-1, 1]) { put(x, y, Z); for (let i = 0; i <= LOBE; i += 1) { const a = (i / LOBE - 0.5) * 2.5; put(x + s * (0.012 + 0.108 * Math.cos(a) ** 0.7) * big, y + (0.012 + 0.058 * Math.sin(a) + 0.02 * Math.cos(a)) * big, Z + 0.03 * Math.cos(a) * Math.cos(a * 1.5) * big); } }
      for (const s of [-1, 1]) for (let i = 0; i < TAIL; i += 1) { const k = i / (TAIL - 1), long = 0.16 + 0.1 * o, w = 0.018 * (0.5 + 0.5 * k); for (const e of [-1, 1]) put(x + s * (0.012 + (0.05 - 0.02 * o) * k) + e * w + 0.03 * o * Math.sin(beat * 7 + k * 4 + h) * k, y - long * k + (k > 0.99 ? 0.012 * e * s : 0), Z + 0.012 * Math.sin(k * 6 + beat * 1.3)); }
      put(x, y + 0.004, Z + 0.022); for (let i = 0; i < 8; i += 1) { const a = (i / 8) * TAU; put(x + 0.02 * Math.cos(a) * (1 - 0.5 * o), y + 0.004 + 0.024 * Math.sin(a) * (1 - 0.5 * o), Z + 0.008); } });
    const g = this.bows.geometry; g.getAttribute('position').needsUpdate = true; g.computeVertexNormals();
  }
  /** `out` 0 to 1: how far it is drawn across; `gone`: seconds since it was let go (below 0: it is stretched); `beat`: the wind; `shake`: 0 to 1, somebody touched it; `open`: the bows undone. */
  show(out, gone, beat, shake = 0, open = 0) {
    const { at, n, tops } = this, k = gone < 0 ? 0 : 1, mid = tops[0].clone().lerp(tops[1], 0.5), half = tops[0].distanceTo(tops[1]) / 2; let q = 0; this.band.visible = out > 0.01;
    for (const [e, p] of [[1, tops[0]], [-1, tops[1]]]) { const dx = (mid.x - p.x) / half, dz = (mid.z - p.z) / half; let far = 0, y = p.y, bent = 0; for (let i = 0; i <= n; i += 1) { const u = i / n, late = Math.max(0, gone - 0.22 * u), fall = k ? (Math.PI / 2) * (1 - Math.exp(-late * 2.6) * Math.cos(late * 5.2)) : 0, a = Math.min(2.2, fall), step = (half / n) * out; if (i) { const s = step * (k ? mix(1, Math.min(1, (HIGH / half) * 0.95), smooth(late * 2)) : 1); y -= Math.sin(a) * s; far += Math.cos(a) * s; bent = 0.02 * k * Math.sin(late * 7 - u * 4) * Math.exp(-late * 1.1) + k * 0.012 * Math.sin(beat * 2.1 + u * 5) * u; }
      const still = 1 - k, wave = still * (0.004 * Math.sin(u * 9 + beat * 2) + 0.05 * shake * Math.sin(u * Math.PI / 2) * Math.sin(beat * 17)), hung = k ? smooth(late * 1.5) : 0; for (let j = 0; j <= 3; j += 1) { const w = (j / 3 - 0.5) * WIDE; at[q] = p.x + dx * far + bent + w * hung * 0.8; at[q + 1] = Math.max(G + 0.012, y + still * (mid.y - p.y) * u - still * 0.018 * Math.sin((u * Math.PI) / 2) + wave + w * (1 - hung)); at[q + 2] = p.z + dz * far + 0.004 * e * j * hung; q += 3; } } }
    const g = this.band.geometry; g.getAttribute('position').needsUpdate = true; g.computeVertexNormals(); if (open > 0.001 || this.undone) this.tie(open, beat); this.undone = open > 0.001;
  }
}

/** One petal: broad, hollow like a spoon, rose at its edge and pale at its foot. */
/** `R` by `A` fields: a petal that is far off needs few. */
export function petalShape(R = 6, A = 6) { const n = new Net(), at = [], col = [], tris = [], rose = new THREE.Color('#ee6f9b'), pale = new THREE.Color('#ffc9d8'); for (let i = 0; i <= R; i += 1) { const k = i / R, w = 0.46 * Math.sin(Math.PI * Math.min(1, 0.06 + 0.9 * k ** 0.75)) ** 0.7; for (let j = 0; j <= A; j += 1) { const u = (j / A) * 2 - 1; at.push([u * w, 0.34 * (u * w) ** 2 * 2.2 + 0.42 * (k - 0.45) ** 2, k - 0.5 + 0.05 * (k > 0.9 ? Math.abs(u) : 0)]); col.push(pale.clone().lerp(rose, clamp01(0.15 + 0.85 * k ** 1.4 + 0.15 * u * u))); } } for (let i = 0; i < R; i += 1) for (let j = 0; j < A; j += 1) { const a = i * (A + 1) + j, b = a + A + 1; tris.push(a, b, a + 1, b, b + 1, a + 1); } n.add(at, col, tris); return n.done(); }

/** The finish: two bamboo poles behind the path, a garland of leaves and flowers that hangs between them and looks at us, and under it small flags, red and cream. Nothing of it stands before the path, so the winner is never hidden. */
export const POLES = [[FINISH - 1.0, -4.02], [FINISH + 1.0, -3.98]], ROOF = 1.93;
export const hang = (k, low = 0) => { const [a, b] = POLES, x = mix(a[0], b[0], k), z = mix(a[1], b[1], k); return V(x, G + ROOF - 0.34 * (1 - (2 * k - 1) ** 2) - low, z); };
function finish(set) {
  const n = new Net(); for (const [x, z] of POLES) { const y = land(x, z), rings = 8; n.stick([V(x, y - 0.1, z), V(x + 0.01, y + 1, z), V(x, y + ROOF + 0.24, z)], (k) => 0.036 - 0.008 * k + 0.0055 * Math.exp(-((((k * rings) % 1 - 0.02) / 0.05) ** 2)), 0, 9, 48, (k) => ((k * rings) % 1 < 0.05 ? '#8b7a35' : (k * rings) % 1 < 0.14 ? '#d6cf8c' : '#a9ab4c')); }
  // Small flags, red and cream in turn, on a cord that follows the garland.
  const F = 13; for (let i = 0; i < F; i += 1) { const a = hang((i + 0.08) / F, 0.02), b = hang((i + 0.92) / F, 0.02), c = a.clone().lerp(b, 0.5), low = 0.27; n.add([[a.x, a.y, a.z], [b.x, b.y, b.z], [c.x, c.y - low, c.z + 0.03], [(a.x * 0.45 + c.x * 0.55), a.y * 0.5 + (c.y - low * 0.1) * 0.5, (a.z * 0.45 + c.z * 0.55)]], i % 2 ? '#fdf0d6' : '#cf2a22', [0, 1, 2]); }
  const poles = quiet(new THREE.Mesh(n.done(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide })), true, true);
  // The garland: leaves all round a cord, flowers between them.
  const l = new Net(), dark = new THREE.Color(), L = 170; for (let i = 0; i < L; i += 1) { const k = i / (L - 1), p = hang(k), a = i * 2.4, long = 0.1 + 0.05 * some(i, 1), wide = 0.026 + 0.01 * some(i, 2), way = V(Math.cos(a) * 0.55 + (some(i, 3) - 0.5) * 0.7, Math.sin(a) * 0.75 - 0.25, 0.5 * Math.sin(a * 1.7)).normalize(), side = V(0.4, 0.3, 1).cross(way).normalize(), q = (u, v, up = 0) => [p.x + way.x * long * u + side.x * wide * v, p.y + way.y * long * u + side.y * wide * v + up, p.z + way.z * long * u + side.z * wide * v]; dark.set(['#3f7a2a', '#5a9a34', '#2f6424', '#79b044'][i % 4]); const d2 = dark.clone().multiplyScalar(0.55); l.add([q(0, 0), q(0.4, 1), q(0.45, 0, 0.012), q(0.4, -1), q(1, 0, -0.02)], [d2, dark, dark, dark, dark], [0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3]); }
  const HUES = ['#f59a16', '#fbf4e4', '#e8467c', '#f7c51e', '#f59a16']; for (let i = 0; i < 19; i += 1) { const k = (i + 0.5) / 19, p = hang(k), c = HUES[i % 5]; for (const s of [-1, 1]) if (s > 0) blossom(l, [p.x, p.y - 0.012 + 0.03 * some(i, 7), p.z + 0.045], 0.066 + 0.014 * some(i, 8), c, i); }
  const garland = quiet(new THREE.Mesh(l.done(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide })), true, true); set.add(poles, garland); return [poles, garland];
}
/** A flower with two rounds of petals that looks at us. */
function blossom(net, [x, y, z], r, color, own) { const c = new THREE.Color(color), deep = c.clone().multiplyScalar(0.62), at = [[x, y, z + 0.02]], col = [new THREE.Color('#c97a12')], tris = [], N = 9; for (const [round, lift, q, off] of [[0, 0.0, 1, 0], [1, 0.022, 0.62, 0.35]]) for (let i = 0; i < N; i += 1) { const a = ((i + off + some(own, 3)) / N) * TAU, b = at.length; for (const [w, u] of [[-0.3, 0.28], [-0.36, 0.8], [0, 1], [0.36, 0.8], [0.3, 0.28]]) { const g = a + w * (TAU / N) * 1.5, h = r * q * u; at.push([x + Math.cos(g) * h, y + Math.sin(g) * h, z + lift + 0.03 * u * u * (round ? 1 : 0.4)]); col.push(u < 0.5 ? deep : c); } tris.push(b, b + 1, b + 2, b, b + 2, b + 4, b + 2, b + 3, b + 4); } net.add(at, col, tris); }

/** The hare's bed: dry and green leaves. `far` 1: they lie about; 0: he has raked them together. */
const LEAVES = 74;
function leafShape() { const n = new Net(), at = [], tris = [], col = []; for (let j = 0; j <= 4; j += 1) { const k = j / 4, w = 0.3 * Math.sin(Math.PI * k ** 0.8 * 0.97 + 0.04); for (const s of [-1, 0, 1]) { at.push([s * w, 0.1 * Math.abs(s) + 0.12 * Math.sin(k * 3), k - 0.5]); const c = new THREE.Color(s ? '#ffffff' : '#c8b890'); col.push(c); } } for (let j = 0; j < 4; j += 1) for (const s of [0, 1]) { const a = j * 3 + s; tris.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } n.add(at, col, tris); return n.done(); }
class Bed {
  constructor(set) { const m = this.mesh = quiet(new THREE.InstancedMesh(leafShape(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), LEAVES), true, true), c = new THREE.Color(); m.frustumCulled = false; for (let i = 0; i < LEAVES; i += 1) m.setColorAt(i, c.set(['#8fae3e', '#c59a3a', '#6f9434', '#b5702c', '#a9bd52', '#d6b04a'][i % 6]).multiplyScalar(0.75 + 0.4 * some(i, 1))); set.add(m); this.o = new THREE.Object3D(); }
  /** `raked`: 0 to 1; `stir`: 0 to 1, how much they fly up just now. */
  show(raked, stir, beat) { const { o } = this; for (let i = 0; i < LEAVES; i += 1) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / LEAVES), k = smooth(raked * 1.6 - 0.6 * some(i, 5)), fly = Math.sin(Math.PI * clamp01(raked * 1.6 - 0.6 * some(i, 5))) * 0.3 + stir * 0.12 * some(i, 9), x = BED.x + mix(Math.cos(a) * r * 1.25 + 0.1, Math.cos(a) * r * 0.8, k), z = BED.z + mix(Math.sin(a) * r * 0.42 + 0.12, Math.sin(a) * r * 0.36 + 0.02, k), lie = land(x, z) + 0.012 + 0.05 * k * (1 - r) + 0.012 * some(i, 6); o.position.set(x, lie + fly, z); o.rotation.set(0.35 * (some(i, 2) - 0.5) + fly * 5, a * 1.7 + fly * 4, 0.4 * (some(i, 3) - 0.5) + 0.05 * Math.sin(beat * 2 + i) * k * 0.4, 'YXZ'); o.scale.setScalar(0.12 + 0.06 * some(i, 4)); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); } this.mesh.instanceMatrix.needsUpdate = true; }
}

/** Tall wild flowers that look at us; they nod when touched. [x, z, height, colour]. */
export const FLOWERS = [[-8.1, -4.0, 0.44, 0], [-7.85, -4.15, 0.54, 1], [-7.62, -4.02, 0.34, 2], [-4.74, -4.05, 0.27, 2], [-4.56, -4.16, 0.33, 0], [-1.9, -4.1, 0.42, 1], [-1.7, -4.25, 0.52, 0], [-0.86, -4.2, 0.4, 0], [-0.68, -4.35, 0.5, 2], [-1.02, -4.42, 0.44, 1], [2.3, -4.25, 0.42, 1], [2.46, -4.42, 0.52, 2], [4.78, -4.3, 0.4, 0], [4.94, -4.48, 0.52, 1], [9.5, -4.1, 0.46, 2], [9.7, -4.25, 0.54, 0]];
class Tall {
  constructor(set) {
    const n = new Net(), white = new THREE.Color(1, 1, 1), stem = '#4f8a2e'; n.stick([V(0, -0.05, 0), V(0.02, 0.5, 0), V(0, 1, 0)], 0.014, 0.011, 5, 5, () => stem); for (const [s, y] of [[-1, 0.3], [1, 0.46]]) n.add([[0, y, 0], [s * 0.16, y + 0.12, 0.05], [s * 0.36, y + 0.13, 0.03], [s * 0.18, y + 0.03, -0.03]], '#5c9a35', [0, 1, 2, 0, 2, 3]);
    const tilt = 0.32, put = (r, a, up) => { const x = Math.sin(a) * r, y = Math.cos(a) * r; return [x, 1 + y * Math.cos(tilt) + up * Math.sin(tilt), up * Math.cos(tilt) - y * Math.sin(tilt) + 0.02]; }, N = 11; for (const [q, up, off] of [[1, 0, 0], [0.78, 0.02, 0.5]]) for (let i = 0; i < N; i += 1) { const a = ((i + off) / N) * TAU, w = (TAU / N) * 0.52, R = 0.24 * q; n.add([put(0.05, a, up), put(R * 0.66, a - w, up + 0.02), put(R, a - w * 0.4, up + 0.01), put(R, a + w * 0.4, up + 0.01), put(R * 0.66, a + w, up + 0.02), put(R * 0.66, a, up + 0.005)], [white.clone().multiplyScalar(0.7), white, white, white, white, white.clone().multiplyScalar(0.9)], [0, 1, 5, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 0].map((v) => v)); }
    const heart = [put(0, 0, 0.062)], tris = [], col = [new THREE.Color('#ffd23c')]; for (const [r, up] of [[0.045, 0.055], [0.075, 0.03]]) for (let i = 0; i < 10; i += 1) { heart.push(put(r, (i / 10) * TAU, up)); col.push(new THREE.Color(r > 0.05 ? '#b86a10' : '#f5b51c')); } for (let i = 0; i < 10; i += 1) { const j = (i + 1) % 10; tris.push(0, 1 + i, 1 + j, 1 + i, 11 + i, 1 + j, 1 + j, 11 + i, 11 + j); } n.add(heart, col, tris);
    const g = n.done(), hue = new Float32Array(FLOWERS.length * 3), c = new THREE.Color(); FLOWERS.forEach((f, i) => { c.set(['#ff7a2e', '#fff6ee', '#e9559a'][f[3]]); hue.set([c.r, c.g, c.b], i * 3); }); g.setAttribute('hue', new THREE.InstancedBufferAttribute(hue, 3));
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { FAR(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 hue;').replace('#include <color_vertex>', '#include <color_vertex>\n if (abs(color.r - color.g) < 0.004 && abs(color.g - color.b) < 0.004) vColor.rgb *= hue;'); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * reflectedLight.directDiffuse * 0.12;\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'pagdandi-tall';
    this.mesh = quiet(new THREE.InstancedMesh(g, m, FLOWERS.length), true); this.mesh.frustumCulled = false; set.add(this.mesh); this.o = new THREE.Object3D(); this.heads = FLOWERS.map(() => V());
  }
  /** `nod(i)`: how far flower `i` is bent just now [aside, forward]. */
  show(beat, nod) { const { o } = this; FLOWERS.forEach(([x, z, h], i) => { const [a, b] = nod(i), y = land(x, z), w = 0.04 * Math.sin(beat * 1.3 + x * 2 + i); o.position.set(x, y, z); o.rotation.set(b, 0.25 * (some(i, 1) - 0.5), w + a, 'YXZ'); o.scale.set(h * 1.15, h, h * 1.15); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); this.heads[i].set(0, 1, 0.05).applyMatrix4(o.matrix); }); this.mesh.instanceMatrix.needsUpdate = true; }
}

export class Things {
  constructor(set) { this.bridge = bridge(); set.add(this.bridge); this.ribbon = new Ribbon(set); this.finish = finish(set); this.bed = new Bed(set); this.tall = new Tall(set); this.drawn = [this.bridge, ...this.finish]; void rockStuff; }
  /** What is far from `x`, the middle of what is seen, need throw no shadow. */
  near(x) { this.bridge.castShadow = x > 0.2; for (const m of this.finish) m.castShadow = x > 1.6; this.bed.mesh.castShadow = x > -1.2 && x < 4.4; }
  remove() { this.bed.mesh.dispose(); this.tall.mesh.dispose(); }
}
