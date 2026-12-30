/**
 * The whole rhyme, sung twice, with a dance between: what more than one of them needs
 * to know about it. When each word is sung (`songTimes`), how high Humpty flies when
 * his friends catch him in a big cloth (`bounce`), that cloth, and the ring in which
 * he and the two children go round (`ringAt`).
 */
import { G } from './kila-fort.js';
import { clamp01, mix, smooth, TAU } from './sawan-stuff.js';

const after = (t, from, over = 0.3) => smooth((t - from) / over);
/** Where he sits in the straw: the cloth is held over that place. */
const STRAW = [0.93, G + 0.89, -1.86], SIDE = 0.3;
export const CLOTH = { x: 0.93, z: -1.86, w: 1.16, d: 0.94, y: 1.06 };
export const RING = { x: 2.26, z: -2.74, r: 0.54, hold: 0.33, high: 0.6 };
const known = new WeakMap();

/** The seconds of the step: both times the rhyme is sung, and the dance between. */
export function songTimes(step) {
  if (known.has(step)) return known.get(step); const beat = step.beat, verses = [0, 1].map((n) => {
    const L = step.lines.slice(n * 5, n * 5 + 5), w = L.map((l) => l.words.map((q) => q[0])), fall = w[1][5], high = n ? 0.62 : 0.32, up = 2 * Math.sqrt((2 * high) / 7), first = [fall, fall + 0.3], second = [first[1] + up, first[1] + up + 0.26];
    return { n, w, from: L[0].from, sat: w[0][2], wall: w[0][5], wallTo: L[0].to, sees: L[1].from, had: w[1][2], fall, high, first, second, lands: second[1] + 0.62, gallop: L[2].from, horses: w[2][3], march: L[3].from, men: w[3][4], put: w[4][0], together: w[4][3], again: w[4][4], to: L[4].to };
  });
  const a = verses[0].to + 1.4, T = { beat, first: step.first, verses, ring: { in: verses[0].to - 0.35, a, b: a + 4 * beat }, chord: step.at.chord, ends: step.at.ends, leaves: step.at.chord + 0.6 }; known.set(step, T); return T;
}
/** Where he is between "had" and the straw: down into the cloth, up, down, and out of it into the straw. `press`: how deep the cloth is pushed. */
export function bounce(V, t) {
  const Y = CLOTH.y + SIDE, [a, b] = V.first, [c, d] = V.second, dip = (k, deep) => ({ y: Y - deep * Math.sin(Math.PI * k), press: deep * Math.sin(Math.PI * k), air: 0 });
  if (t < a || t > V.lands) return null; if (t < b) return dip((t - a) / (b - a), V.n ? 0.24 : 0.17); if (t < c) { const k = (t - b) / (c - b); return { y: Y + 4 * V.high * k * (1 - k), press: -0.03 * Math.sin(k * 9) * (1 - k), air: Math.sin(Math.PI * k), k }; } if (t < d) return dip((t - c) / (d - c), 0.15);
  const k = (t - d) / (V.lands - d); return { y: mix(Y, STRAW[1], k) + 1.25 * k * (1 - k), press: -0.03 * Math.sin(k * 9) * (1 - k), air: Math.sin(Math.PI * k), k, last: true };
}
/** The cloth: how far it is lifted, how far it is spread, how deep it is pushed. */
export function clothAt(step, t) {
  let rise = 0, open = 0, press = 0; for (const V of songTimes(step).verses) { rise = Math.max(rise, after(t, V.sees - 0.35, 0.8) * (1 - after(t, V.second[1] + 0.26, 0.5))); open = Math.max(open, after(t, V.had - 0.25, 0.75) * (1 - after(t, V.second[1] + 0.05, 0.36))); const b = bounce(V, t); if (b) press = b.press; } return { rise, open, press };
}
/** A place of the cloth, in the set: `u` from left to right, `v` from the men (0) to the children (1). */
export function onCloth({ rise, open, press }, u, v, out = [0, 0, 0]) {
  const z0 = CLOTH.z - CLOTH.d / 2, sag = Math.sin(Math.PI * u) * Math.sin(Math.PI * v), q = Math.hypot((u - 0.5) * CLOTH.w, (v - 0.5) * CLOTH.d) / 0.27, deep = Math.exp(-q * q); out[0] = CLOTH.x + (u - 0.5) * CLOTH.w * (1 - 0.05 * sag); out[2] = z0 + v * mix(0.05, CLOTH.d, open);
  out[1] = mix(G + 0.3, CLOTH.y, rise) - 0.48 * (1 - open) * v + 0.24 * Math.sin(Math.PI * open) * v + open * mix(0.1, -0.13, v) - open * (0.045 * sag + press * (0.75 * deep + 0.3 * sag)) + 0.006 * Math.sin(u * 31) * (1 - sag); return out;
}

/** A gay patchwork of cotton, with a border all round. */
export class Cloth {
  constructor(set) {
    const W = 192, H = 160, data = new Uint8Array(W * H * 4), c = new THREE.Color(), tones = ['#c5283a', '#f2b430', '#1f8a72', '#f6e6c6', '#dd5f26', '#2f63ad', '#8d2f7f', '#7fb23c'], pick = (i, j) => tones[(i * 3 + j * 5 + ((i * j) % 3)) % tones.length];
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const u = x / W, v = y / H, rim = Math.min(u * 1.2, (1 - u) * 1.2, v, 1 - v), i = Math.floor(u * 7), j = Math.floor(v * 6), a = (u * 7) % 1, b = (v * 6) % 1, dot = Math.hypot(a - 0.5, b - 0.5), seam = Math.min(a, 1 - a, b, 1 - b); let tone = pick(i, j), k = 1; if (rim < 0.05) tone = rim < 0.012 || rim > 0.04 ? '#f6e6c6' : '#a81e30'; else { if (dot < 0.17) tone = pick(i + 3, j + 1); if (dot < 0.07) tone = '#fff3d8'; if (seam < 0.045) k = 0.72; } c.set(tone).convertLinearToSRGB(); const w = 0.95 + 0.05 * ((x + y) % 2); data.set([c.r * k * w * 255, c.g * k * w * 255, c.b * k * w * 255, 255], (y * W + x) * 4); }
    const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); Object.assign(map, { colorSpace: THREE.SRGBColorSpace, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
    this.nx = 18; this.ny = 14; this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, this.nx, this.ny), new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide })); this.mesh.userData = { castShadow: true, receiveShadow: true }; this.mesh.frustumCulled = false; this.mesh.visible = false; set.add(this.mesh);
  }
  show(state) { const { mesh, nx, ny } = this; mesh.visible = Boolean(state) && state.rise > 0.02; if (!mesh.visible) return; const p = mesh.geometry.getAttribute('position'), at = [0, 0, 0]; for (let j = 0; j <= ny; j += 1) for (let i = 0; i <= nx; i += 1) { onCloth(state, i / nx, j / ny, at); p.setXYZ(j * (nx + 1) + i, ...at); } p.needsUpdate = true; mesh.geometry.computeVertexNormals(); }
}

/** Slowly on, evenly round, slowly off. */
const round = (k, r = 0.18) => { const q = clamp01(k); return q < r ? (q * q) / (2 * r * (1 - r)) : q < 1 - r ? (q - r / 2) / (1 - r) : 1 - (1 - q) ** 2 / (2 * r * (1 - r)); };
/** The ring at second t. Each of the three has an angle in it: [Humpty, boy, girl]. */
const PLACES = [-Math.PI / 2, (Math.PI * 5) / 6, Math.PI / 6];
export function ringAt(step, t) { const { ring } = songTimes(step), k = round((t - ring.a) / (ring.b - ring.a)); return { on: after(t, ring.a - 0.35, 0.35) * (1 - after(t, ring.b, 0.3)), gone: k * TAU * RING.r, far: TAU * RING.r, angles: PLACES.map((p) => p - TAU * k), within: t > ring.a - 0.02 && t < ring.b }; }
/** Where one with this angle stands: [x, z, how it is turned, the way it goes]. */
export const inRing = (a) => [RING.x + Math.sin(a) * RING.r, RING.z + Math.cos(a) * RING.r, a + Math.PI, a - Math.PI / 2];
/** Where two hands meet, on the side of hand `i` (0 or 1) of the one with angle `a`. */
export const joined = (a, i) => { const m = a + (i ? -1 : 1) * (Math.PI / 3); return [RING.x + Math.sin(m) * RING.hold, RING.high, RING.z + Math.cos(m) * RING.hold]; };
