/**
 * What makes Humpty whole again: a soft bandage that is wound round and round his
 * head, a silk bow at its side, and a plaster with a small heart.
 *
 * The bandage is one long ribbon of cloth laid on the shell, turn over turn, a
 * little higher and a little lower. How much of it is there (`wound`) is simply
 * how much of the ribbon is drawn; the roll is where it ends.
 */
import { as, finished } from './finish-kit.js';
import { net } from './jadu-face.js';
import { onEgg } from './kila-shell.js';
import { thinned } from './kila-thin.js';
import { clamp01, mix, smooth, some, TAU } from './sawan-stuff.js';

/** A pale blue cotton: white would not be seen on a white shell. */
const CLOTH = '#a5d3ea';
const TURNS = 2.35, START = -0.75, LONG = 150, WIDE = 4;
/** Where the middle of the ribbon runs: round `k` of its length. It lies higher over the sore place. */
const way = (k) => { const a = START + k * TURNS * TAU, n = k * TURNS; return { a, y: 0.2 + 0.016 * Math.cos(a - 0.66) + 0.017 * Math.sin(n * 2.7 + 0.2), off: 0.0055 + 0.0026 * n }; };
const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();

function ribbon() {
  const at = [], paint = [], uv = [], index = []; for (let i = 0; i <= LONG; i += 1) { const { a, y, off } = way(i / LONG); for (let j = 0; j <= WIDE; j += 1) { const v = j / WIDE - 0.5, edge = Math.abs(v) * 2; onEgg(a, y + v * 0.056, off + 0.0016 * Math.cos(edge * 1.5) + 0.0007 * Math.sin(a * 23 + v * 9), A); at.push(A.x, A.y, A.z); paint.push(mix(1.02, 0.62, edge ** 6) * (0.97 + 0.05 * some(i, j + 3))); uv.push((i / LONG) * 2.4, v * 0.05); } }
  for (let i = 0; i < LONG; i += 1) for (let j = 0; j < WIDE; j += 1) { const p = i * (WIDE + 1) + j, q = p + WIDE + 1; index.push(p, q, p + 1, p + 1, q, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return { g, paint };
}
/** Two full loops, a knot and two ends that hang. */
function bow() {
  const parts = [], red = '#d8362f'; for (const s of [-1, 1]) {
    parts.push({ geometry: net(12, 6, (i, j) => { const u = (i / 12) * TAU, v = j / 6 - 0.5, r = 0.5 - 0.5 * Math.cos(u), x = 0.082 * r, y = 0.03 * Math.sin(u) * (0.55 + 0.6 * r), w = 0.03 + 0.05 * r; return [s * (0.008 + x), y + 0.012 * r, v * w + 0.004 * Math.sin(v * 12)]; }), color: red, kind: 'silk', shade: [0.72, 1.12] });
    parts.push({ geometry: net(6, 4, (i, j) => { const k = i / 6, v = j / 4 - 0.5, w = 0.026 + 0.026 * k; return [s * (0.01 + 0.052 * k + v * w * 0.8), -0.012 - 0.082 * k + v * w * 0.35 * s * s, 0.01 + 0.018 * Math.sin(k * 3) + 0.004 * Math.sin(v * 11)]; }), color: red, kind: 'silk', shade: [0.76, 1.05] });
  } parts.push({ geometry: new THREE.SphereGeometry(0.02, 10, 8), color: '#e4504a', kind: 'silk', shade: [0.85, 1.1] }); return finished(parts, { casts: false, takes: false });
}
/** A plaster: rounded ends, small holes, a soft pad with a heart on it; laid on the shell. */
function plaster() {
  const on = (x, y, off) => onEgg(-0.34 + x, 0.246 + y, off, A).toArray(), turn = (u, v) => { const c = Math.cos(0.5), s = Math.sin(0.5), r = 5.6; return [(u * c - v * s) * r, u * s + v * c]; }, sheet = (a, b, off, color, kind) => ({ geometry: net(12, 6, (i, j) => { const u = i / 6 - 1, v = j / 3 - 1, e = Math.max(0, Math.abs(u) * a - (a - b)) / b, w = Math.sqrt(Math.max(0.02, 1 - e * e)); return on(...turn(u * a, v * b * w), off + 0.0014 * (1 - Math.max(Math.abs(u) ** 6, Math.abs(v) ** 6))); }), color, kind, shade: [0.94, 1.04] });
  const parts = [sheet(0.066, 0.024, 0.0062, '#eaa988', 'fine'), sheet(0.0245, 0.0215, 0.0085, '#f8d3bb', 'fine')], heart = net(10, 3, (i, j) => { const t = (i / 10) * TAU, r = j / 3, x = 0.0155 * Math.sin(t) ** 3, y = 0.00122 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); const [p, q] = turn(x * r, y * r); return on(p, q, 0.0125 - 0.001 * r); }); parts.push({ geometry: heart, color: '#d42a3a', kind: 'satin' });
  for (const s of [-1, 1]) for (const [u, v] of [[0.036, 0.008], [0.036, -0.008], [0.048, 0], [0.048, 0.013], [0.048, -0.013]]) { const [p, q] = turn(s * u, v), at = on(p, q, 0.0084); parts.push({ geometry: new THREE.SphereGeometry(0.0017, 5, 4), matrix: new THREE.Matrix4().setPosition(...at), color: '#b8745a', kind: 'plain' }); } return finished(parts, { casts: false, takes: false });
}

export class Bandage {
  /** `egg`: what it is wound round. */
  constructor(egg) {
    this.egg = egg; const { g, paint } = ribbon(); this.band = finished(as('cloth', { geometry: g, color: CLOTH }), { casts: false, takes: false }); const dye = this.band.geometry.getAttribute('color'); paint.forEach((k, i) => dye.setXYZ(i, dye.getX(i) * k, dye.getY(i) * k, dye.getZ(i) * k * (k < 0.9 ? 0.92 : 1))); this.bow = bow(); this.plaster = thinned(plaster(), 0.5); this.roll = finished([{ geometry: new THREE.CylinderGeometry(0.036, 0.036, 0.056, 16), color: CLOTH, kind: 'cloth' }, { geometry: new THREE.CylinderGeometry(0.012, 0.012, 0.058, 10), color: '#e9f4f8', kind: 'plain' }], { casts: false, takes: false }); egg.add(this.band, this.bow, this.plaster, this.roll); for (const m of [this.band, this.bow, this.plaster, this.roll]) m.frustumCulled = false;
    const p = onEgg(1.02, 0.212, 0.022, A).clone(), out = onEgg(1.02, 0.212, 0.1, B).sub(p).normalize(); this.bow.position.copy(p); this.bow.quaternion.setFromUnitVectors(N.set(0, 0, 1), out); this.bow.rotateZ(0.32); this.whole = this.band.geometry.index.count; this.at = new THREE.Vector3(); this.turn = 0;
  }
  /** `wound` 0 to 1; `tied` and `stuck`: how far the bow and the plaster are there. */
  show(wound, tied, stuck, t) {
    this.band.visible = wound > 0.004; this.band.geometry.setDrawRange(0, Math.floor((this.whole / 3) * clamp01(wound)) * 3); const on = wound > 0.004 && wound < 0.995; this.roll.visible = on; const { a, y, off } = way(clamp01(wound)), s = mix(1, 0.62, wound); onEgg(a, y, off + 0.028 * s, this.roll.position); this.roll.rotation.set(0, -a * 5, 0); this.roll.scale.set(s, 1, s); this.turn = a; this.at.copy(this.roll.position);
    const pop = (k) => (k <= 0 ? 0.001 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2); this.bow.visible = tied > 0.01; this.bow.scale.setScalar(1.25 * pop(tied) * (1 + 0.02 * Math.sin(t * 2.3))); this.plaster.visible = stuck > 0.01; this.plaster.scale.setScalar(mix(1.6, 1, smooth(stuck)));
  }
}
