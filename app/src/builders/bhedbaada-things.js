/**
 * The things of the play (Baa Baa Black Sheep): wool that has come off, three jute sacks, the wide wooden comb, the
 * farmer's handcart, the spinning wheel with its thread, the little boy's cap, and the garland of marigolds.
 *
 * WOOL is the black sheep's own: a small ball in the same coat (bhedbaada-sheep.js), all of it in one draw call.
 */
import { as, finished as made, softBox, turned } from './finish-kit.js';
import { place, rod } from './terrain.js';
import { coat } from './bhedbaada-sheep.js';
import { RED, solidWord } from './bhedbaada-words.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
const calm = (m, casts = false) => { m.userData.castShadow = m.castShadow = casts; m.userData.receiveShadow = true; m.receiveShadow = true; return m; };

/** Small clouds of dark wool. */
export class Wool {
  constructor(map, count = 44, layers = 4) {
    const ball = new THREE.SphereGeometry(0.052, 10, 6), p = ball.getAttribute('position'), nn = ball.getAttribute('normal'), at = [], lean = [], lay = [], wool = [], uv = [], index = [];
    for (let l = 0; l < layers; l += 1) { const b = at.length / 3; for (let i = 0; i < p.count; i += 1) { const k = 1 + 0.2 * Math.sin(p.getX(i) * 60 + 1) * Math.cos(p.getY(i) * 70) + 0.12 * Math.sin(p.getZ(i) * 90); at.push(p.getX(i) * k, p.getY(i) * k * 0.86, p.getZ(i) * k); lean.push(nn.getX(i), nn.getY(i), nn.getZ(i)); lay.push(1 - l / (layers - 1)); wool.push(1); uv.push(0.3, 0.6); } for (const i of ball.index.array) index.push(i + b); }
    const g = this.shape = new THREE.BufferGeometry(); for (const [k, l, n] of [['position', at, 3], ['normal', lean, 3], ['lay', lay, 1], ['wool', wool, 1], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); g.setIndex(index); ball.dispose();
    this.stuff = coat({ map, black: true, root: '#040508', tip: '#090b12', sun: '#171a23', face: '#0f0e10', fuzz: 0.6 }); this.stuff.userData.u.grown.value = 0.8; this.mesh = calm(new THREE.InstancedMesh(g, this.stuff, count)); this.mesh.frustumCulled = false; this.o = new THREE.Object3D(); this.count = count; this.n = 0;
  }
  begin() { this.n = 0; }
  /** One cloud `size` metres wide. */
  add(x, y, z, size, turn = 0, flat = 1) { if (this.n >= this.count || size < 0.004) return; const o = this.o; o.position.set(x, y, z); o.rotation.set(turn * 0.7, turn, turn * 0.4); const s = size / 0.17; o.scale.set(s, s * flat, s); o.updateMatrix(); this.mesh.setMatrixAt(this.n, o.matrix); this.n += 1; }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true; }
  remove() { this.shape.dispose(); this.stuff.dispose(); this.mesh.removeFromParent(); this.mesh.dispose(); }
}

/* --------------------------------------------------------------- the sacks -- */

export const SACK = { tall: 0.5, round: 0.195 };
/** A sack of woven jute, tied at its neck; over the cord its mouth stands open. Its middle is at the origin, its foot on the ground. */
const sackParts = () => {
  const r = SACK.round, body = turned([[0.001, 0.0], [r * 0.8, 0.004], [r * 1.02, 0.06], [r * 1.05, 0.17], [r * 0.94, 0.3], [r * 0.62, 0.385], [r * 0.4, 0.415], [r * 0.43, 0.44], [r * 0.66, 0.49], [r * 0.7, 0.5], [r * 0.6, 0.485]], { across: 24, rows: 11, folds: 7 }), p = body.getAttribute('position');
  // Full of wool, a sack is never even: it bulges, and it leans a little.
  for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + (0.05 * Math.sin(a * 3 + y * 14) + 0.03 * Math.sin(a * 5 - y * 22)) * clamp01(y * 12) * clamp01((0.4 - y) * 8) + (y > 0.38 ? 0.07 * Math.sin(a * 9) : 0); p.setXYZ(i, x * k, y, z * k); } body.computeVertexNormals();
  return [...as('cloth', { geometry: body, color: '#a98a62', shade: [0.62, 1.12] }, { geometry: new THREE.TorusGeometry(r * 0.44, 0.012, 6, 22), matrix: place(0, 0.413, 0, { rx: Math.PI / 2 }), color: '#e3cfa2' }, { geometry: new THREE.TorusGeometry(r * 0.44, 0.011, 6, 22), matrix: place(0, 0.429, 0, { rx: Math.PI / 2 + 0.06 }), color: '#d6bf8c' }, rod([0.02, 0.415, r * 0.44], [0.05, 0.33, r * 0.78], 0.009, '#e3cfa2', 6), rod([-0.02, 0.415, r * 0.44], [-0.035, 0.32, r * 0.84], 0.009, '#e3cfa2', 6))];
};
export class Sack {
  constructor(shared = null) { const g = this.group = new THREE.Group(), body = this.body = shared ? new THREE.Mesh(shared.body.geometry, shared.body.material) : made(sackParts()); if (shared) Object.assign(body.userData, shared.body.userData); body.userData.castShadow = body.castShadow = false; g.add(body); this.sign = new THREE.Group(); g.add(this.sign); this.sign.position.set(0, 0.185, SACK.round * 1.03 + 0.008); this.sign.rotation.x = -0.06; }
  /** Its number, painted on a sewn patch. */
  number(font, text) { const patch = made(as('cloth', { geometry: softBox(0.19, 0.19, 0.014, 0.006, 1), color: '#fff3dc' }), { casts: false }), n = solidWord(font, text, RED, 0.135); n.scale.set(1, 1, 0.12); n.position.set(0, -0.067, 0.008); this.sign.add(patch, n); this.says = true; }
  /** `full` 0 (empty, lying folded) to 1; `press` how much it is squashed as it lands. */
  show({ x, y, z, yaw = 0, tip = 0, roll = 0 }, full = 1, press = 0) { const g = this.group; g.visible = true; g.position.set(x, y, z); g.rotation.set(tip, yaw, roll, 'YXZ'); this.body.scale.set(mix(0.9, 1, full) * (1 + 0.16 * press), mix(0.16, 1, full) * (1 - 0.2 * press), mix(0.72, 1, full) * (1 + 0.16 * press)); this.sign.position.z = (SACK.round * 1.03 + 0.008) * (1 + 0.2 * press); this.full = full; this.press = press; }
  /** The wool that looks out of its mouth. */
  top(wool, much = this.full, plain = false) { if (much < 0.4) return; const g = this.group, v = this.v ??= new THREE.Vector3(), k = clamp01((much - 0.4) / 0.6), h = 0.5 * this.body.scale.y; g.updateMatrix(); [[0, 0.05, 0, 0.2], [0.05, 0.035, 0.045, 0.14], [-0.055, 0.03, 0.035, 0.15]].slice(0, plain ? 1 : 3).forEach(([a, b, c, s], i) => { v.set(a, h + b, c).applyMatrix4(g.matrix); wool.add(v.x, v.y, v.z, s * k, i * 1.9 + this.group.position.x); }); }
}

/* --------------------------------------------------------------- the tools -- */

/** A wide comb of wood, no blade: held by its grip at the origin, its teeth along -y. */
export const comb = () => { const parts = [{ geometry: softBox(0.2, 0.05, 0.026, 0.011), matrix: place(0, -0.075, 0), color: '#b0713c' }, { geometry: softBox(0.07, 0.09, 0.024, 0.011), matrix: place(0, -0.02, 0), color: '#a56634' }]; for (let i = 0; i < 8; i += 1) parts.push({ geometry: new THREE.CapsuleGeometry(0.0072, 0.055, 3, 6), matrix: place(-0.084 + i * 0.024, -0.125, 0), color: '#c98a50' }); return calm(made(as('wood', ...parts), { casts: false })); };

/** The handcart: a bed of planks on two spoked wheels, two shafts to pull it by (+z is forward). Gives { group, wheels }. */
export function handcart() {
  const g = new THREE.Group(), W = '#8a5c36', D = '#6d4527', parts = [], R = 0.3; for (let i = 0; i < 6; i += 1) parts.push({ geometry: softBox(0.102, 0.03, 1.02, 0.008, 1), matrix: place(-0.265 + i * 0.106, 0.4, -0.1), color: i % 2 ? W : '#96683f' }); for (const s of [-1, 1]) parts.push({ geometry: softBox(0.05, 0.12, 1.06, 0.012, 1), matrix: place(s * 0.325, 0.44, -0.1), color: D }, rod([s * 0.3, 0.4, 0.36], [s * 0.24, 0.72, 1.12], 0.022, W, 8)); parts.push(rod([-0.27, 0.71, 1.1], [0.27, 0.71, 1.1], 0.02, D, 8), rod([-0.42, R, -0.12], [0.42, R, -0.12], 0.024, D, 8), { geometry: softBox(0.66, 0.05, 0.06, 0.012, 1), matrix: place(0, 0.37, -0.12), color: D });
  g.add(calm(made(as('wood', ...parts)), true)); const wheel = () => { const l = [{ geometry: new THREE.TorusGeometry(R - 0.025, 0.026, 6, 26), color: D }, { geometry: new THREE.CylinderGeometry(0.05, 0.05, 0.07, 12).rotateX(Math.PI / 2), color: D }]; for (let i = 0; i < 8; i += 1) { const a = (i / 8) * TAU; l.push(rod([Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0], [Math.cos(a) * (R - 0.03), Math.sin(a) * (R - 0.03), 0], 0.014, W, 6)); } return calm(made(as('wood', ...l)), true); };
  const one = wheel(), two = new THREE.Mesh(one.geometry, one.material); Object.assign(two.userData, one.userData); two.castShadow = two.receiveShadow = true; const wheels = [one, two].map((m, i) => { const w = new THREE.Group(); w.position.set(i ? 0.39 : -0.39, R, -0.12); w.rotation.y = Math.PI / 2; w.add(m); g.add(w); return m; }); return { group: g, wheels, R };
}

/** The spinning wheel: the great wheel turns facing us; to its right the spindle. */
export class Charkha {
  constructor() {
    const g = this.group = new THREE.Group(), W = '#9a6236', D = '#7a4a28', R = this.R = 0.25, H = this.H = 0.33, x = -0.13;
    g.add(calm(made(as('wood', { geometry: softBox(0.82, 0.05, 0.1, 0.014, 1), matrix: place(0.06, 0.035, 0), color: W }, { geometry: softBox(0.1, 0.05, 0.4, 0.014, 1), matrix: place(x, 0.03, 0), color: D }, { geometry: softBox(0.09, 0.05, 0.26, 0.014, 1), matrix: place(0.4, 0.03, 0), color: D }, ...[-1, 1].map((s) => ({ geometry: softBox(0.05, H, 0.03, 0.01, 1), matrix: place(x, H / 2 + 0.04, s * 0.085), color: D })), ...[-1, 1].map((s) => ({ geometry: softBox(0.034, 0.2, 0.026, 0.008, 1), matrix: place(0.4, 0.14, s * 0.055), color: D })))), true));
    const l = []; for (const s of [-1, 1]) l.push({ geometry: new THREE.TorusGeometry(R, 0.013, 5, 26), matrix: place(0, 0, s * 0.036), color: '#b0713c' }); for (let i = 0; i < 8; i += 1) { const a = (i / 8) * TAU, s = i % 2 ? 1 : -1; l.push({ geometry: softBox(0.034, R, 0.011, 0.004, 1), matrix: new THREE.Matrix4().makeRotationZ(a).multiply(place(0, R / 2, s * 0.036)), color: i % 2 ? '#c4452f' : '#e0a63a' }); } l.push({ geometry: new THREE.CylinderGeometry(0.036, 0.036, 0.13, 14).rotateX(Math.PI / 2), color: D }, rod([0, 0, 0.06], [0, 0, 0.13], 0.012, D, 8), rod([0, 0, 0.12], [0.075, 0.0, 0.13], 0.011, D, 7), rod([0.075, 0, 0.12], [0.075, 0, 0.18], 0.014, '#c98a50', 8));
    this.wheel = new THREE.Group(); this.wheel.position.set(x, H + 0.03, 0); this.wheel.add(calm(made(as('wood', ...l)))); g.add(this.wheel);
    // The belt from the wheel to the spindle, and the spindle with its ball of thread.
    const belt = [R, -R].map((r) => rod([x, H + 0.03 + r, 0], [0.4, 0.2 + r * 0.06, 0], 0.0045, '#4a3423', 5)); g.add(calm(made(as('cloth', ...belt), { casts: false }))); this.pin = new THREE.Group(); this.pin.position.set(0.4, 0.2, 0); this.pin.add(calm(made(as('steel', rod([0, 0, -0.08], [0, 0, 0.17], 0.006, '#8f8a84', 7)), { casts: false }))); g.add(this.pin);
    const b = []; for (let i = 0; i < 6; i += 1) b.push({ geometry: new THREE.TorusGeometry(0.038, 0.0125, 4, 12), matrix: new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(i * 0.9, i * 0.7, 0)), color: i % 2 ? '#2c201b' : '#3d2d26' }); b.push({ geometry: new THREE.SphereGeometry(0.043, 9, 6), color: '#241a16' }); this.ball = calm(made(as('cloth', ...b), { casts: false })); this.ball.position.set(0, 0, 0.12); this.pin.add(this.ball);
    this.thread = calm(made(as('cloth', { geometry: new THREE.CylinderGeometry(1, 1, 1, 5).translate(0, 0.5, 0), color: '#17161a' }), { casts: false })); g.add(this.thread); this.A = new THREE.Vector3(); this.B = new THREE.Vector3(); this.UP = new THREE.Vector3(0, 1, 0);
  }
  /** Where the hand turns it: the grip of the crank, in the room of the set. */
  crank(out) { return this.wheel.localToWorld(out.set(0.075, 0, 0.16)); }
  /** `turn` how far it has turned; `ball` how big the ball is, 0 to 1; `hand` where the hand is that lets the thread run, or null (place in the world). */
  show(turn, ball, hand) { this.wheel.rotation.z = -turn; this.pin.rotation.z = -turn * 5; this.ball.visible = ball > 0.01; this.ball.scale.setScalar(Math.max(0.01, mix(0.35, 1.25, ball))); const t = this.thread; t.visible = Boolean(hand); if (!hand) return; this.A.set(0.4, 0.2, 0.15); this.B.copy(hand); this.group.worldToLocal(this.B); const d = this.B.sub(this.A), l = d.length(); t.position.copy(this.A); t.quaternion.setFromUnitVectors(this.UP, d.normalize()); t.scale.set(0.0055, l, 0.0055); }
}

/** A warm knitted cap for a head `R` wide: dark brown, its rim rolled, a bobble on top. The middle of the head is at the origin. */
export function woolCap(R) {
  // Knitted: ribs run up to the bobble, the rim is a thick soft roll that lies close to the head.
  const ribs = turned([[0.001, R * 1.27], [R * 0.42, R * 1.2], [R * 0.8, R * 0.97], [R * 1.05, R * 0.6], [R * 1.11, R * 0.3]], { across: 44, rows: 4, folds: 1 }), p = ribs.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.022 * Math.cos(Math.atan2(z, x) * 22) * clamp01((R * 1.25 - y) / (R * 0.2)) + 0.006 * Math.sin(y / R * 40); p.setXYZ(i, x * k, y, z * k); } ribs.computeVertexNormals();
  const parts = [{ geometry: ribs, color: '#26242a', shade: [0.8, 1.3] }], roll = new THREE.TorusGeometry(R * 1.1, R * 0.105, 5, 44), q = roll.getAttribute('position'); for (let i = 0; i < q.count; i += 1) { const x = q.getX(i), y = q.getY(i), k = 1 + 0.014 * Math.cos(Math.atan2(y, x) * 22); q.setXYZ(i, x * k, y * k, q.getZ(i) * 1.35); } roll.computeVertexNormals(); parts.push({ geometry: roll, matrix: place(0, R * 0.27, 0, { rx: Math.PI / 2 }), color: '#c4452f', shade: [0.85, 1.1] });
  const bob = new THREE.SphereGeometry(R * 0.23, 12, 8), b = bob.getAttribute('position'); for (let i = 0; i < b.count; i += 1) { const x = b.getX(i) / R, y = b.getY(i) / R, z = b.getZ(i) / R, k = 1 + 0.07 * Math.sin(x * 34) * Math.cos(y * 31 + z * 29); b.setXYZ(i, b.getX(i) * k, b.getY(i) * k, b.getZ(i) * k); } bob.computeVertexNormals(); parts.push({ geometry: bob, matrix: place(0, R * 1.4, 0), color: '#c4452f', shade: [0.8, 1.15] });
  return calm(made(as('cloth', ...parts), { casts: false }));
}

/** A turban wound of long cloth, for a head `R` wide. */
export function turban(R) {
  const parts = [{ geometry: turned([[0.001, R * 1.12], [R * 0.6, R * 1.02], [R * 1.0, R * 0.66], [R * 1.06, R * 0.42]], { across: 16, rows: 4, folds: 5 }), color: '#d8552c' }], tone = ['#e2622f', '#cf4b27', '#e9713a', '#d4542b']; for (let i = 0; i < 6; i += 1) { const a = i * 1.05 + 0.3; parts.push({ geometry: new THREE.TorusGeometry(R * (1.1 - i * 0.028), R * 0.155, 5, 20), matrix: new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.PI / 2 + 0.2 * Math.sin(a), 0.2 * Math.cos(a), 0)).setPosition(0, R * (0.44 + i * 0.085), -R * 0.04), color: tone[i % 4] }); } return calm(made(as('cloth', ...parts), { casts: false }));
}

/* ------------------------------------------------------------- the garland -- */

/** A big marigold that looks along +z: ruffle upon ruffle of petals. */
export function marigold(r = 0.06) {
  const parts = [], tone = ['#e8780f', '#f28a12', '#f99d1c', '#ffb02e']; for (let l = 0; l < 4; l += 1) { const R = r * (1 - l * 0.23), n = 13 - l * 2, g = new THREE.CircleGeometry(1, n * 2), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), a = Math.atan2(y, x) + l * 0.5, q = Math.hypot(x, y) > 0.5 ? 1 : 0, k = i % 2 ? 1 : 0.8; p.setXYZ(i, Math.cos(a) * q * R * k, Math.sin(a) * q * R * k, q ? r * (0.02 + l * 0.17 + (i % 2 ? 0 : 0.12)) : r * (0.34 + l * 0.2)); } g.computeVertexNormals(); parts.push({ geometry: g, color: tone[l], shade: [0.8, 1.1] }); } parts.push({ geometry: new THREE.SphereGeometry(r * 0.72, 8, 4), matrix: place(0, 0, r * 0.05, { sz: 0.4 }), color: '#d9660c' }, { geometry: new THREE.SphereGeometry(r * 0.3, 7, 4), matrix: place(0, 0, r * 0.72), color: '#ffc04a' });
  return calm(made(as('fine', ...parts), { casts: false }));
}
export class Garland {
  constructor(sheep, set) {
    // The flowers hang from the cord and lie on its breast: the ring of leaves starts at the cord behind and sinks in front of it.
    const ring = sheep.ring(0.88, 0.435, 0.86, 60), one = marigold(0.066); this.sheep = sheep; this.at = [[-5.8, 0.02], [5.8, 0.02], [-11, 0.008], [11, 0.008], [0, 0.07]].map(([q, low]) => sheep.spot(0.88 - low, 0.435, 0.86, (q / 60) * TAU)); this.all = this.at.map((_, i) => { const m = i ? new THREE.Mesh(one.geometry, one.material) : one; Object.assign(m.userData, one.userData); m.receiveShadow = true; m.visible = false; sheep.inner.add(m); return m; });
    // The small leaves between them hang on the same cord.
    const leaves = []; for (let q = -16; q <= 16; q += 1) { const r = ring[(q + 60) % 60], w = (q / 60) * TAU; leaves.push({ geometry: new THREE.SphereGeometry(1, 5, 3), matrix: new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.3, w, q % 2 ? 0.4 : -0.4, 'YXZ')).scale(new THREE.Vector3(0.012, 0.028, 0.007)).setPosition(r.p.x + r.n.x * 0.004, r.p.y - 0.006, r.p.z + r.n.z * 0.004), color: q % 2 ? '#4f8f35' : '#3c7a2c' }); } this.leaves = sheep.wear(calm(made(as('satin', ...leaves), { casts: false })), ring); this.leaves.visible = false;
    this.fly = new THREE.Mesh(one.geometry, one.material); Object.assign(this.fly.userData, one.userData); this.fly.visible = false; set.add(this.fly); this.v = new THREE.Vector3();
  }
  /** `won` flowers hang there; the next one flies, `k` 0 to 1, out of `from` (a place in the set). */
  show(won, k, from, t) {
    this.all.forEach((m, i) => { m.visible = i < won || (i === won && k >= 1); m.scale.setScalar(1); if (m.visible || i === won) { this.sheep.put(m, this.at[i], 0.03, i * 1.1, i < 4 ? 0.45 : 0.62); m.updateWorldMatrix(true, false); } }); this.leaves.visible = won > 0 || k >= 1; this.fly.visible = k > 0 && k < 1 && won < 5; if (!this.fly.visible) return;
    const m = this.all[won], v = this.v; m.getWorldPosition(v); this.fly.parent.worldToLocal(v); const e = k * k * (3 - 2 * k), up = 0.35 * Math.sin(Math.PI * e); this.fly.position.set(mix(from[0], v.x, e), mix(from[1], v.y, e) + up, mix(from[2], v.z + 0.02, e)); this.fly.rotation.set(0, 0, t * 4 * (1 - e)); this.fly.scale.setScalar(mix(2.1, this.sheep.size, e) * Math.min(1, k * 6));
  }
}

/** A plate of leaves pinned together, seen from above (+z). */
export const leafPlate = () => { const parts = []; for (let i = 0; i < 7; i += 1) { const a = (i / 7) * TAU, g = new THREE.CircleGeometry(1, 14), p = g.getAttribute('position'); for (let k = 0; k < p.count; k += 1) { const x = p.getX(k), y = p.getY(k); p.setXYZ(k, x * 0.17 * (1 - 0.25 * y), y * 0.26, 0.1 * Math.max(0, y) ** 2 - 0.03 * (1 - Math.abs(x))); } g.computeVertexNormals(); const M = new THREE.Matrix4().makeRotationZ(a).multiply(place(0, 0.2, i * 0.002)); parts.push({ geometry: g, matrix: M, color: ['#4d6b2a', '#587632', '#445f26'][i % 3], shade: [0.85, 1.1] }, { geometry: softBox(0.012, 0.42, 0.008, 0.003, 1), matrix: M.clone().multiply(place(0, 0.02, 0.012)), color: '#7d9447' }); } parts.push({ geometry: new THREE.CircleGeometry(0.19, 26), matrix: place(0, 0, 0.022), color: '#52702e' }); return calm(made(as('satin', ...parts), { casts: false })); };
