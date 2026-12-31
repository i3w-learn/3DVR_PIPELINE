/**
 * The chair of Hathi Raja (gajraj.js): a sturdy wooden chair with painted slats and a thick quilted cushion. On every
 * "चर" it gives a little: a leg bends at its middle, a peg jumps out, the seat leans. Later the children mend it with
 * thick logs and rope, and then it holds.
 */
import { as, finished, fuse, softBox } from './finish-kit.js';
import { TAU, clamp01, mix, some } from './gajraj-stuff.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), at = (x, y, z, rx = 0, ry = 0, rz = 0, s = [1, 1, 1]) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const WOOD = '#a8652f', LIGHT = '#bd7a3f', DEEP = '#7c4520', RED = '#c22a35', TEAL = '#1f8f93', GOLD = '#f0b23c';
/** The seat: how high its boards lie, how wide, how deep; where the legs stand. */
export const SEAT = { y: 0.56, wide: 1.36, deep: 0.84, x: 0.61, z: 0.35, soft: 0.13 };
const AX = new THREE.Vector3(), QS = new THREE.Quaternion(), EU = new THREE.Euler(), LEGS = [[-1, 1], [1, 1], [-1, -1], [1, -1]], HALF = 0.265;

/** Three turns of rope, as one band. */
const ROPE = [[0.094, -0.036], [0.114, -0.022], [0.101, -0.008], [0.114, 0.008], [0.101, 0.022], [0.110, 0.034]].map(([x, y]) => new THREE.Vector2(x, y));

export class Kursi {
  constructor(set) {
    const g = this.group = new THREE.Group(), joint = (on = g, x = 0, y = 0, z = 0) => { const j = new THREE.Group(); j.position.set(x, y, z); on.add(j); return j; }, put = (j, ...parts) => { const m = finished(parts.flat()); j.add(m); return m; }, /* too small to throw a shadow of its own */ fine = (j, ...parts) => j.add(finished(parts.flat(), { casts: false })); set.add(g);
    const box = (w, h, d, r = 0.012) => softBox(w, h, d, r, 1), S = SEAT, seat = this.seat = joint(g, 0, S.y, 0);
    // Four broad boards for a seat, a rail round it, pegs.
    put(seat, as('wood', ...[0, 1, 2, 3].map((i) => ({ geometry: box(S.wide, 0.050, S.deep / 4 - 0.006), matrix: at(0, -0.025, -S.deep / 2 + (i + 0.5) * S.deep / 4), color: i % 2 ? WOOD : LIGHT, shade: [0.8, 1.04] })), { geometry: box(S.wide - 0.06, 0.085, 0.05), matrix: at(0, -0.085, S.z + 0.02), color: DEEP }, { geometry: new THREE.BoxGeometry(S.wide - 0.06, 0.085, 0.05), matrix: at(0, -0.085, -S.z - 0.02), color: DEEP }, { geometry: new THREE.BoxGeometry(0.05, 0.085, S.deep - 0.10), matrix: at(-S.x - 0.01, -0.085, 0), color: DEEP }, { geometry: new THREE.BoxGeometry(0.05, 0.085, S.deep - 0.10), matrix: at(S.x + 0.01, -0.085, 0), color: DEEP }));
    // The back: two posts with round heads, three painted slats, the one on top with a lotus.
    put(seat, as('wood', ...[-1, 1].flatMap((s) => [{ geometry: box(0.085, 0.86, 0.075, 0.018), matrix: at(s * (S.x + 0.02), 0.40, -0.39, -0.10), color: WOOD, shade: [0.8, 1.05] }])), as('painted', { geometry: box(S.x * 2 - 0.04, 0.21, 0.040), matrix: at(0, 0.70, -0.420, -0.10), color: RED }, { geometry: box(S.x * 2 - 0.05, 0.095, 0.036), matrix: at(0, 0.485, -0.400, -0.10), color: TEAL }, { geometry: box(S.x * 2 - 0.05, 0.095, 0.036), matrix: at(0, 0.330, -0.385, -0.10), color: RED })); fine(seat, as('wood', ...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(0.056, 10, 7), matrix: at(s * (S.x + 0.02), 0.86, -0.435), color: GOLD }))), as('painted', ...Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * 0.42; return { geometry: new THREE.SphereGeometry(1, 7, 4), matrix: at(Math.sin(a) * 0.052, 0.690 + Math.cos(a) * 0.048, -0.396, -0.10, 0, -a, [0.017, 0.044, 0.007]), color: i % 2 ? '#ffd9e2' : '#ffffff' }; }), ...[-1, 1].flatMap((s) => [0.18, 0.30, 0.41, 0.50].map((x, i) => ({ geometry: new THREE.SphereGeometry(1, 6, 4), matrix: at(s * x, 0.700, -0.398, -0.1, 0, 0, [0.020 - 0.004 * i, 0.020 - 0.004 * i, 0.006]), color: i % 2 ? '#ffffff' : GOLD })))));
    // Each leg has an upper half and a lower one, so that it can give way in the middle.
    this.legs = LEGS.map(([sx, sz]) => { const up = joint(seat, sx * S.x, -0.04, sz * S.z), low = joint(up, 0, -HALF + 0.02, 0); put(up, as('wood', { geometry: box(0.118, HALF + 0.03, 0.118, 0.018), matrix: at(0, -HALF / 2 + 0.01, 0), color: WOOD, shade: [0.85, 1.05] })); put(low, as('wood', { geometry: box(0.104, HALF + 0.02, 0.104, 0.018), matrix: at(0, -HALF / 2 + 0.005, 0), color: LIGHT, shade: [0.7, 1] })); fine(low, as('painted', { geometry: new THREE.BoxGeometry(0.124, 0.034, 0.124), matrix: at(0, 0.0, 0), color: GOLD })); return { up, low, sx, sz }; });
    this.pegs = [[-0.50, 0.372], [0.12, 0.372], [0.52, 0.372]].map(([x, z]) => { const j = joint(seat, x, -0.085, z + 0.012); fine(j, as('wood', { geometry: new THREE.CylinderGeometry(0.018, 0.015, 0.09, 7).rotateX(Math.PI / 2), color: '#e0b06a' })); j.userData.home = j.position.clone(); return j; });
    // The cushion: a thick quilt with stitched squares and tassels.
    const c = this.cushion = joint(g, 0, S.y + 0.02, 0), q = softBox(S.wide - 0.10, S.soft, 0.76, 0.058, 2), p = q.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), dip = 0.010 * (Math.exp(-(((((x / 0.22) % 1) + 1) % 1 - 0.5) ** 2) / 0.02) + Math.exp(-(((((z / 0.24) % 1) + 1) % 1 - 0.5) ** 2) / 0.02)); if (y > 0.03) p.setY(i, y - dip + 0.018 * (1 - (x / 0.63) ** 2) * (1 - (z / 0.38) ** 2)); } q.computeVertexNormals();
    put(c, as('cloth', { geometry: q, matrix: at(0, S.soft / 2, 0), color: '#c9283f', shade: [0.66, 1.04] })); fine(c, as('cloth', ...[-0.44, -0.22, 0, 0.22, 0.44].map((x) => ({ geometry: new THREE.CylinderGeometry(0.0045, 0.0045, 0.69, 5, 1, true).rotateX(Math.PI / 2), matrix: at(x, S.soft + 0.010 * (1 - (x / 0.63) ** 2), 0), color: '#ffc845' })), ...[-0.12, 0.12].map((z) => ({ geometry: new THREE.CylinderGeometry(0.0045, 0.0045, 1.19, 5, 1, true).rotateZ(Math.PI / 2), matrix: at(0, S.soft + 0.009, z), color: '#ffc845' }))), as('silk', ...LEGS.flatMap(([sx, sz]) => [{ geometry: new THREE.SphereGeometry(0.020, 7, 4), matrix: at(sx * 0.638, 0.052, sz * 0.386), color: '#ffc845' }, { geometry: new THREE.ConeGeometry(0.026, 0.090, 7, 1, true), matrix: at(sx * 0.652, 0.006, sz * 0.400, sz * -0.12, 0, sx * 0.16), color: '#ffc845' }])));
    // What it is mended with: thick logs tied to the legs with rope, and one across.
    const logs = this.logs = [0, 1, 2, 3, 4, 5].map((i) => { const j = joint(seat); if (i < 4) { const [sx, sz] = LEGS[i]; j.position.set(sx * (S.x + 0.125), -0.29, sz * (S.z + 0.03)); put(j, as('wood', { geometry: new THREE.CylinderGeometry(0.088, 0.098, 0.55, 11), color: '#8a5a35', shade: [0.75, 1.05] })); fine(j, as('wood', { geometry: new THREE.CircleGeometry(0.079, 11).rotateX(-Math.PI / 2), matrix: at(0, 0.278, 0), color: '#e8c48e' }), as('cloth', ...[-0.10, 0.09].map((y) => ({ geometry: new THREE.LatheGeometry(ROPE, 10), matrix: at(-sx * 0.028, y + 0.024, 0, 0.03, 0, 0.06, [1.35, 1, 1.05]), color: '#e3c78f' })))); } else { const s = i === 4 ? 1 : -1; j.position.set(0, -0.21, s * (S.z + 0.075)); put(j, as('wood', { geometry: new THREE.CylinderGeometry(0.060, 0.066, 1.60, 9).rotateZ(Math.PI / 2), color: '#94633c', shade: [0.8, 1.05] }, ...[-1, 1].map((e) => ({ geometry: new THREE.CylinderGeometry(0.054, 0.054, 0.010, 10).rotateZ(Math.PI / 2), matrix: at(e * 0.801, 0, 0), color: '#e8c48e' })))); } j.userData.home = j.position.clone(); return j; });
    void logs; this.piece = fuse(g);
  }
  /**
   * `at`: [x, z, turn]; `lean`: the seat leans forward; `side`: to one side; `bend`: how far each leg has given way, 0 to 1;
   * `pegs`: how far each peg has jumped (0 to 1); `cushion`: [aside, up, forward, tilt, pressed flat] from its place on the
   * seat; `logs`: how many of the six logs are on, the last one flying in; `big`: its size; `hop`.
   */
  pose({ at: p, lean = 0, side = 0, bend = [0, 0, 0, 0], pegs = [0, 0, 0], cushion = [0, 0, 0, 0, 0], logs = 0, big = 1, hop = 0, roll = 0 }) {
    const S = SEAT, g = this.group; g.position.set(p[0], hop, p[1]); g.rotation.set(0, p[2], roll); g.scale.setScalar(big); let drop = 0;
    // A leg that gives way knicks outward at its middle; the seat comes down by as much as the shorter ones allow.
    this.legs.forEach((l, i) => { const a = 1.32 * clamp01(bend[i]); l.a = a; drop += (2 * HALF * (1 - Math.cos(a))) / 4; });
    this.seat.position.y = S.y - drop; this.seat.rotation.set(lean, 0, side);
    // The upper half goes outward, the lower one back in by as much: so its foot stays under the seat's corner.
    for (const l of this.legs) { AX.set(-l.sz * 0.75, 0, l.sx * 0.66).normalize(); QS.setFromEuler(EU.set(lean, 0, side)).invert(); l.up.quaternion.setFromAxisAngle(AX, l.a).premultiply(QS); l.low.quaternion.setFromAxisAngle(AX, -2 * l.a); }
    this.pegs.forEach((j, i) => { const k = pegs[i], h = j.userData.home; j.position.set(h.x + 0.16 * k * (i - 1), h.y + (k > 0 ? 1.15 * k - 1.55 * k * k : 0), h.z + 0.55 * k); j.position.y = Math.max(j.position.y, 0.02 - S.y + drop); j.rotation.set(9 * k, 4 * k, 0); });
    const [cx, cy, cz, tilt, flat] = cushion; this.cushion.position.set(cx, S.y - drop + cy, cz); this.cushion.rotation.set(tilt + lean, 0, side); this.cushion.scale.set(1 + 0.07 * flat, 1 - 0.42 * flat, 1 + 0.07 * flat);
    this.logs.forEach((j, i) => { const k = clamp01(logs - i), h = j.userData.home; j.position.set(h.x * (1 + 0.45 * (1 - k)), h.y + 0.55 * (1 - k) * k + 0.06 * (1 - k), h.z + 0.26 * (1 - k)); j.scale.setScalar(k <= 0 ? 0.0001 : Math.min(1, k * 3)); j.rotation.set(0, 0, (1 - k) * 1.1 * (some(i, 5) > 0.5 ? 1 : -1)); });
    g.updateMatrixWorld(true);
  }
  remove() { this.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); this.piece?.dispose?.(); this.group.removeFromParent(); }
}
void TAU; void mix;
