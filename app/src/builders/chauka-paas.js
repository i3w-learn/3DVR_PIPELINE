/**
 * What lives round the play: the sparrow on the window's sill that sees everything
 * first; and what lies close to the child and frames the picture: a rolling board
 * with its pin and a ball of dough at the right, sprigs of curry leaves at the left;
 * and the steam over the brass pot.
 */
import { finished, picture, prints, softBox, sprites, toyMaterial, turned } from './finish-kit.js';
import { net } from './jadu-face.js';
import { place } from './terrain.js';
import { clamp01, mix, smooth, some, TAU } from './sawan-stuff.js';
import { TOP } from './chauka-place.js';
import { POT } from './chauka-tokri.js';
import { after, during, ring } from './chauka-song.js';

prints({
  // Old wood, planed: straight fine grain that runs one way (v), a darker line here and there.
  chaukaRekha: (u, v) => { const w = u + 0.01 * Math.sin(v * TAU) + 0.004 * Math.sin(v * TAU * 2 + 1), broad = 0.5 + 0.5 * Math.sin(TAU * (5 * w + 0.4 * Math.sin(TAU * 2 * w))), fine = 0.5 + 0.5 * Math.sin(TAU * (41 * w + 0.7 * Math.sin(TAU * 3 * w))), hair = 0.5 + 0.5 * Math.sin(TAU * (17 * w + 0.9 * Math.sin(TAU * w))); return [0.37, 0.2, 0.09, clamp01(0.1 + 0.26 * broad ** 2 + 0.2 * fine ** 3 + 0.34 * hair ** 9)]; },
  chaukaPankh: (u, v) => { const row = Math.floor(v * 9), x = (u * 7 + (row % 2) * 0.5) % 1, y = (v * 9) % 1, tip = Math.hypot((x - 0.5) * 1.1, y - 0.15), k = smooth((tip - 0.5) / 0.12), shaft = smooth((0.05 - Math.abs(x - 0.5)) / 0.03) * 0.5, streak = smooth((Math.sin(u * TAU * 5 + row) - 0.35) / 0.4); return [0.2, 0.12, 0.07, clamp01(0.75 * k + shaft * 0.5 + 0.35 * streak)]; },
  chaukaPatti: (u, v) => { const mid = Math.abs(u - 0.5), rib = smooth((0.03 - mid) / 0.02), side = smooth((0.12 - Math.abs((((v - mid * 0.9) * 9) % 1 + 1) % 1 - 0.5)) / 0.1) * 0.35; return [0.66, 0.72, 0.4, clamp01(0.7 * rib + side)]; },
  chaukaRoyen: (u, v) => { const n = 0.5 + 0.5 * Math.sin(u * 160 + 9 * Math.sin(v * 23)) * Math.sin(v * 120); return [0.45, 0.38, 0.3, 0.32 * n]; },
});

/** Toy stuff that can glow by itself when somebody points at it. */
export function warmStuff() { const toy = toyMaterial(), m = toy.clone(); m.onBeforeCompile = toy.onBeforeCompile; m.customProgramCacheKey = toy.customProgramCacheKey; m.emissive.set('#ffae55'); m.emissiveIntensity = 0; return m; }

/** Its two perches: the window's sill, and the back of the basket's rim, from where one sees everything. */
const SILL = [-3.2, 1.2, -3.24, 1.2, 1.15], RIM = [-1.4, TOP + 0.335, -2.09, 1.15, 0.72];
export class Sparrow {
  constructor(set) {
    const g = this.root = new THREE.Group(), body = this.body = new THREE.Group(), head = this.head = new THREE.Group(); set.add(g); g.add(body); body.add(head); head.position.set(0, 0.34, 0.1); this.stuff = warmStuff(); const wear = (joint, parts) => { const m = finished(parts, { casts: false }); m.material = this.stuff; joint.add(m); return m; }, feather = { print: { of: 'chaukaPankh', w: 0.32, h: 0.36 } }, down = { print: { of: 'chaukaRoyen', w: 0.2, h: 0.2 } };
    const egg = (rx, ry, rz, x, y, z, tilt, a0 = 0, a1 = TAU) => net(8, 12, (i, j) => { const p = (i / 8) * Math.PI, a = mix(a0, a1, j / 12), s = Math.sin(p) ** 0.92, X = Math.sin(a) * s * rx, Y = Math.cos(p) * ry, Z = Math.cos(a) * s * rz, c = Math.cos(tilt), q = Math.sin(tilt); return [x + X, y + Y * c - Z * q, z + Y * q + Z * c]; }, { spread: [0.8, 0.5] });
    wear(body, [{ geometry: egg(0.125, 0.19, 0.135, 0, 0.2, 0, 0.42, -Math.PI / 2 - 0.25, Math.PI / 2 + 0.25), color: '#cfc4b2', kind: 'fine', shade: [0.85, 1.05], ...down }, { geometry: egg(0.128, 0.193, 0.137, 0, 0.2, -0.003, 0.42, Math.PI / 2 + 0.2, Math.PI * 1.5 - 0.2), color: '#94633c', kind: 'fine', ...feather },
      ...[-0.035, -0.012, 0.012, 0.035].map((x, i) => ({ geometry: softBox(0.028, 0.2, 0.006, 0.003, 1), matrix: place(x, 0.1, -0.2 - 0.004 * i, { rx: 1.02, rz: x * 3 }), color: i % 2 ? '#5b3d26' : '#4a301d', kind: 'fine' })), ...[-1, 1].flatMap((s) => [{ geometry: new THREE.CylinderGeometry(0.006, 0.006, 0.09, 6), matrix: place(s * 0.045, 0.03, 0.01), color: '#a5705a', kind: 'satin' }, ...[-0.5, 0, 0.5, Math.PI].map((a) => ({ geometry: new THREE.CapsuleGeometry(0.0055, 0.045, 2, 6), matrix: place(s * 0.045 + Math.sin(a) * 0.022, -0.008, 0.01 + Math.cos(a) * 0.024, { ry: a, rx: Math.PI / 2 }), color: '#a5705a', kind: 'satin' }))])]);
    wear(head, [{ geometry: egg(0.088, 0.084, 0.092, 0, 0.014, 0.002, 0), color: '#e6ddcf', kind: 'fine' }, { geometry: egg(0.089, 0.078, 0.092, 0, 0.038, -0.012, 0), color: '#8b8782', kind: 'fine', ...down }]);
    // Chestnut behind the eyes, a dark bib, the beak, two bright eyes.
    wear(head, [...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(0.05, 9, 7).scale(0.5, 0.72, 1.15), matrix: place(s * 0.067, 0.022, -0.03), color: '#8a4522', kind: 'fine', ...feather })), { geometry: new THREE.SphereGeometry(0.05, 9, 7).scale(0.8, 1, 0.7), matrix: place(0, -0.048, 0.055), color: '#211812', kind: 'fine' }, { geometry: new THREE.ConeGeometry(0.026, 0.07, 12), matrix: place(0, 0.004, 0.118, { rx: Math.PI / 2 + 0.12 }), color: '#3a332f', kind: 'satin' }, ...[-1, 1].flatMap((s) => [{ geometry: new THREE.SphereGeometry(0.0165, 9, 7), matrix: place(s * 0.066, 0.03, 0.054), color: '#0c0705', kind: 'eye' }, { geometry: new THREE.SphereGeometry(0.0042, 6, 5), matrix: place(s * 0.0775, 0.037, 0.062), color: '#ffffff', kind: 'plain' }])]);
    this.wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.108, 0.29, 0.03); body.add(w); wear(w, [{ geometry: net(9, 6, (i, j) => { const k = i / 9, u = (j / 6) * 2 - 1, wide = 0.075 * Math.sin(Math.PI * Math.min(1, 0.16 + k * 0.8)) ** 0.8; return [s * (0.022 + 0.03 * Math.sin(Math.PI * k) * (1 - u * u)), -0.23 * k + u * wide * 0.45, -0.2 * k - u * wide * 0.8]; }, { spread: [0.16, 0.3] }), color: '#7c4d2b', kind: 'fine', ...feather }]); return w; });
  }
  /** `to`: what it looks at, 0 the basket, 1 the child; `hop`, `flap`: 0 to 1. */
  show(clock, { hop = 0, flap = 0, look = 0, turn = 0, lift = [0, 0, 0], perch = 0 }) {
    // From one perch to the other it flies, in a bow.
    const fly = Math.sin(Math.PI * perch), P = SILL.map((v, i) => mix(v, RIM[i], smooth(perch))), size = P[4]; flap = Math.max(flap, smooth(fly * 3)); lift = [lift[0], lift[1] + 0.35 * fly, lift[2] + 0.3 * fly];
    const n = Math.floor(clock * 1.35), quick = smooth(((clock * 1.35) % 1) * 5), pick = (k) => (some(k, 61) - 0.5) * 0.5, idle = mix(pick(n - 1), pick(n), quick), nod = mix(some(n - 1, 62), some(n, 62), quick) - 0.5; this.root.position.set(P[0] + lift[0], P[1] + 0.06 * hop * size + lift[1], P[2] + lift[2]); this.root.rotation.set(0.3 * fly, P[3] + turn + 0.9 * fly, 0, 'YXZ'); this.root.scale.setScalar(size); this.head.rotation.set(0.12 * nod + 0.1 * (1 - look), idle * 0.8 + 0.12 * look, 0.35 * nod * look); this.body.rotation.x = -0.05 + 0.12 * hop - 0.03 * Math.sin(clock * 5.3);
    this.wings.forEach((w, i) => { const s = i ? 1 : -1, f = flap * (0.55 + 0.45 * Math.sin(clock * 47)); w.rotation.set(0.5 * flap, s * 0.35 * flap, s * 1.75 * f); });
  }
  dispose() { this.stuff.dispose(); }
}

/** The board and the pin at the right, the leaves at the left. */
export const LAID = [1.39, TOP + 0.064, -1.55];
export const BOARD = { x: 1.5, z: -1.46, r: 0.29 };
export class Near {
  constructor(set) {
    const { x, z, r } = BOARD, y = TOP; this.stuff = warmStuff(); const own = (m) => { m.material = this.stuff; set.add(m); return m; };
    // A round board of pale worn wood on three feet, a dusting of flour, a ball of dough.
    const flat = (g) => { const p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / (2 * r) + 0.5, p.getZ(i) / (2 * r) + 0.5); g.userData.spread = [2 * r, 2 * r]; return g; };
    own(finished([{ geometry: flat(turned([[0.0005, 0.062], [r * 0.9, 0.062], [r, 0.056], [r * 1.01, 0.045], [r, 0.034], [r * 0.9, 0.03], [0.0005, 0.03]], { across: 36, rows: 12 })), matrix: place(x, y, z, { ry: 0.4 }), color: '#c08e58', kind: 'satin', shade: [0.8, 1.04], print: { of: 'chaukaRekha', w: 0.29, h: 0.58 } }, ...[0.3, 2.4, 4.5].map((a) => ({ geometry: new THREE.CylinderGeometry(0.026, 0.02, 0.034, 10), matrix: place(x + Math.sin(a) * r * 0.7, y + 0.016, z + Math.cos(a) * r * 0.7), color: '#8a5c34', kind: 'wood' }))]));
    // A small thick roti, patted by hand: an uneven edge, two dents, a little flour.
    const roti = turned([[0.0005, 0.013], [0.04, 0.0135], [0.072, 0.012], [0.085, 0.004], [0.086, -0.004], [0.072, -0.012], [0.0005, -0.013]], { across: 28, rows: 8 }), q = roti.getAttribute('position'); for (let i = 0; i < q.count; i += 1) { const X = q.getX(i), Z = q.getZ(i), a = Math.atan2(X, Z), e = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5), d = (px, pz) => Math.exp(-(((X - px) / 0.02) ** 2) - (((Z - pz) / 0.02) ** 2)); q.setXYZ(i, X * e, q.getY(i) - (q.getY(i) > 0 ? 0.006 * (d(0.03, 0.02) + d(-0.034, 0.012) + d(0.0, -0.036)) : 0), Z * e); } roti.computeVertexNormals();
    this.dough = own(finished([{ geometry: roti, color: '#ead2a4', kind: 'fine', shade: [0.86, 1.04] }]));
    this.pin = own(finished([{ geometry: turned([[0.0005, 0.36], [0.017, 0.355], [0.021, 0.33], [0.015, 0.29], [0.017, 0.262], [0.032, 0.24], [0.041, 0.12], [0.043, 0], [0.041, -0.12], [0.032, -0.24], [0.017, -0.262], [0.015, -0.29], [0.021, -0.33], [0.017, -0.355], [0.0005, -0.36]], { across: 14, rows: 30 }), matrix: place(0, 0, 0, { rz: Math.PI / 2 }), color: '#aa7443', kind: 'satin', shade: [0.92, 1.05], print: { of: 'chaukaRekha', w: 0.26, h: 0.72 } }]));
    // Curry leaves: each sprig a thin stem with pairs of leaves, the tip one leaf.
    const leaves = [], stem = [], V = (a, b, c) => new THREE.Vector3(a, b, c); for (let s = 0; s < 6; s += 1) {
      const a = -0.9 + 0.42 * s + 0.2 * some(s, 71), long = 0.42 + 0.16 * some(s, 72), up = 0.035 + 0.05 * some(s, 73), root = V(-1.66 + 0.035 * s, y + 0.012 + 0.012 * s, -1.36 + 0.015 * s), at = (k) => V(root.x + Math.sin(a) * long * k, root.y + up * Math.sin(k * 2.0) * (0.75 + 0.25 * k), root.z + Math.cos(a) * long * k * -0.62), curve = new THREE.CatmullRomCurve3([0, 0.33, 0.66, 1].map(at)); stem.push({ geometry: new THREE.TubeGeometry(curve, 8, 0.0055, 5), color: '#7d8c3c', kind: 'satin' });
      for (let i = 0; i < 15; i += 1) { const k = 0.16 + 0.84 * (i / 14), p = curve.getPoint(Math.min(1, k)), t = curve.getTangent(Math.min(1, k)), side = i === 14 ? 0 : i % 2 ? 1 : -1, dir = V(t.x, t.y, t.z).multiplyScalar(side ? 0.55 : 1).add(V(-t.z, 0, t.x).multiplyScalar(side * 0.95)).normalize(), upw = V(0.9 * (some(s * 20 + i, 74) - 0.5), 1, 0.7 * (some(s * 20 + i, 76) - 0.35)).normalize(), x0 = V(0, 0, 0).crossVectors(upw, dir).normalize(), y0 = V(0, 0, 0).crossVectors(dir, x0), size = (0.105 + 0.035 * some(s * 20 + i, 75)) * Math.sin(Math.PI * Math.min(1, 0.25 + k * 0.62)) ** 0.5; const g = net(3, 2, (q, j) => { const e = q / 3, u = j - 1, w = 0.27 * size * Math.sin(Math.PI * Math.min(1, 0.04 + e * 0.96)) ** 0.8; return [u * w, 0.22 * w * u * u * 2 - 0.28 * size * e * e, e * size]; }, { spread: [0.05, 0.1] }); leaves.push({ geometry: g, matrix: new THREE.Matrix4().makeBasis(x0, y0, dir).setPosition(p.x, p.y, p.z), color: ['#3c5c24', '#48692a', '#33521f', '#58762f'][(s * 3 + i * 5 + (i >> 2)) % 4], kind: 'satin', shade: [0.86, 1.06], print: { of: 'chaukaPatti', own: true } }); }
    }
    this.leaves = finished([...stem, ...leaves], { casts: true }); this.leafStuff = this.leaves.material = warmStuff(); this.leaves.material.side = THREE.DoubleSide; set.add(this.leaves);
    this.steam = sprites(14, picture(64, (px, py) => { const q = Math.hypot(px, py), n = 0.72 + 0.28 * Math.sin(px * 5 + 2 * Math.sin(py * 4)); return [1, 1, 1, clamp01(1 - q) ** 1.8 * n]; }), { order: 4, glow: 0.7 }); set.add(this.steam.mesh);
  }
  /** `roll`: how far the pin has rolled (metres); `more`: more steam; `leaf`: leaves stirred. */
  show(clock, { roll = 0, more = 0, leaf = 0 }) {
    const { x, z } = BOARD; this.pin.position.set(x + 0.05, TOP + 0.062 + 0.043, z + 0.07 + roll); this.pin.rotation.set(roll / 0.043, 0.28, 0, 'YXZ'); this.leaves.rotation.set(0, 0, 0.006 * Math.sin(clock * 1.1) + leaf * 0.05); this.leaves.position.y = 0.012 * Math.max(0, leaf);
    const s = this.steam; s.begin(); for (let i = 0; i < 12; i += 1) { const life = 3.6 + some(i, 81), t = (clock / life + i / 12) % 1, y = TOP + 0.43 + 0.75 * t, k = smooth(t / 0.18) * (1 - smooth((t - 0.35) / 0.65)), w = 0.1 + 0.26 * t; s.add(POT.x + 0.05 * Math.sin(clock * 0.9 + i * 1.7 + t * 4) * (0.3 + t) + 0.1 * t, y, POT.z + 0.03 * Math.cos(i * 2.1), w, w * 1.35, '#fff2df', (0.17 + 0.2 * more) * k, some(i, 82) * 6 + clock * 0.15); } s.end();
  }
  /** The roti: where it is; `up`: 1 held upright between two palms, 0 lying; `a`: the beat of the patting. */
  lay(x, y, z, up, a) { this.at = [x, y, z]; this.dough.position.set(x, y + 0.014 * (1 - up), z); this.dough.rotation.set((1.05 + 0.2 * Math.sin(a)) * up, a * 0.35, 0.35 * up * Math.sin(a), 'ZXY'); }
  glow(board, leaf) { this.stuff.emissiveIntensity = 0.3 * board; this.leafStuff.emissiveIntensity = 0.22 * leaf; }
  dispose() { this.stuff.dispose(); this.leafStuff.dispose(); this.steam.dispose(); }
}
export { after, during, ring };
