/**
 * What makes the door of the house in the rains somebody's door: a toran over
 * it (a string of marigolds with mango leaves under it, tied by hand, so that
 * no two hang alike), a bundle of firewood that leans on the wall to stay dry,
 * and a brass water pot. All of it stands in the shade behind the children and
 * is there to be found, not to be looked at first.
 *
 * The leaves and the flowers hang on their own knots and swing a little in the
 * wind of the hour, each a little later than the one before it.
 */
import { as, turned } from './finish-kit.js';
import { place, rod } from './terrain.js';
import { F, TAU, mix, quiet, some, wetted } from './sawan-stuff.js';

const DOOR = -1.02, HALF = 0.5, TOP = F + 1.79, Z = -1.75 + 0.115;
/** The string sags between its four nails. `k`: 0 at the left end, 1 at the right. */
const string = (k) => { const u = (k * 3) % 1; return [DOOR + mix(-HALF, HALF, k), TOP - 0.17 * u * (1 - u) + 0.006 * Math.sin(k * 21), Z + 0.012 * Math.sin(k * 13)]; };

/** A mango leaf that hangs from its stalk: long, with a drawn-out tip, folded a little along the middle, dark with a pale rib. */
function leaf() {
  const rows = [[0, 0.002, 0], [0.08, 0.004, 0], [0.25, 0.0175, 0.006], [0.48, 0.021, 0.01], [0.74, 0.0135, 0.007], [1, 0.0005, 0]], at = [], paint = [], index = [], dark = new THREE.Color('#1d4a1c'), rib = new THREE.Color('#5f8238'), edge = new THREE.Color('#2a5e22');
  rows.forEach(([k, wide, fold], r) => { for (const s of [-1, 0, 1]) { at.push(s * wide, -k * 0.2, s ? fold : 0); const c = s ? (s < 0 ? dark : edge) : rib; paint.push(c.r, c.g, c.b); } if (r) for (const s of [0, 1]) { const a = (r - 1) * 3 + s, b = r * 3 + s; index.push(a, b, a + 1, a + 1, b, b + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(rows.length * 6).fill(0), 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}

export class Toran {
  constructor(root) {
    const spots = [], knots = [];
    // Along the string flower by flower, now and then a gap or a double; at each nail a short tail of three or four.
    for (let i = 0; i < 25; i += 1) { const k = (i + 0.5 + 0.3 * (some(i, 201) - 0.5)) / 25, [x, y, z] = string(k); spots.push({ top: [x, y, z], down: 0, size: mix(0.024, 0.031, some(i, 202)), own: k }); }
    for (let n = 0; n < 4; n += 1) { const k = [0.004, 0.335, 0.664, 0.996][n], [x, y, z] = string(k), top = [x, y, z + (n % 3 ? 0.034 : 0)], many = n % 3 ? 2 : 4; for (let q = 0; q < many; q += 1) spots.push({ top, down: 0.042 + q * 0.043, size: mix(0.023, 0.028, some(n * 5 + q, 203)), own: k }); }
    for (let i = 0; i < 17; i += 1) { const k = (i + 0.5 + 0.45 * (some(i, 204) - 0.5)) / 17, [x, y, z] = string(k); knots.push({ top: [x, y - 0.012, z + 0.012], own: k, size: mix(0.78, 1.16, some(i, 205)), lean: 0.3 * (some(i, 206) - 0.5), turn: 0.9 * (some(i, 207) - 0.5) }); }
    const petal = wetted(new THREE.MeshStandardMaterial({ roughness: 0.9 }), 'marigold', { sheen: 0, color: 'float a1 = atan(vOn.z, vOn.x), ruff = 0.5 + 0.5 * sin(a1 * 7.0 + vOn.y * 5.0) * sin(vOn.y * 11.0 + a1 * 2.0); diffuseColor.rgb *= mix(0.52, 1.08, ruff); diffuseColor.rgb *= 0.78;' });
    const green = wetted(new THREE.MeshStandardMaterial({ roughness: 0.7, vertexColors: true, side: THREE.DoubleSide }), 'toran', { sheen: 0, color: 'diffuseColor.rgb *= 0.62;' });
    this.flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 4), petal, spots.length); this.leaves = new THREE.InstancedMesh(leaf(), green, knots.length); this.spots = spots; this.knots = knots; const tone = new THREE.Color();
    spots.forEach((s, i) => this.flowers.setColorAt(i, tone.set(s.down ? (i % 2 ? '#f59a12' : '#ee6f0c') : some(i, 208) > 0.42 ? '#f07a0e' : '#f7b01c').multiplyScalar(mix(0.86, 1.08, some(i, 209))))); knots.forEach((_, i) => this.leaves.setColorAt(i, tone.setScalar(mix(0.75, 1.2, some(i, 210)))));
    for (const m of [this.flowers, this.leaves]) { m.frustumCulled = false; root.add(quiet(m)); } this.spot = new THREE.Object3D(); this.show(0, 0.3);
  }
  show(beat, wind) {
    const o = this.spot, air = (own, more) => (0.05 + 0.2 * wind) * more * (0.6 * Math.sin(beat * 1.9 - own * 5.0) + 0.4 * Math.sin(beat * 3.3 - own * 9.0 + 1.0));
    this.spots.forEach(({ top: [x, y, z], down, size, own }, i) => { const a = air(own, 0.6), b = air(own + 0.4, 0.4); o.position.set(x + Math.sin(a) * down, y - Math.cos(a) * down, z + Math.sin(b) * down + 0.004 * b); o.rotation.set(some(i, 211) * 3, some(i, 212) * TAU, a); o.scale.set(size, size * 0.86, size); o.updateMatrix(); this.flowers.setMatrixAt(i, o.matrix); });
    this.knots.forEach(({ top, own, size, lean, turn }, i) => { o.position.set(...top); o.rotation.set(-0.1 + air(own + 0.2, 0.9), turn + air(own, 1.2), lean + air(own, 0.7), 'YXZ'); o.scale.setScalar(size); o.updateMatrix(); this.leaves.setMatrixAt(i, o.matrix); });
    o.rotation.order = 'XYZ'; this.flowers.instanceMatrix.needsUpdate = true; this.leaves.instanceMatrix.needsUpdate = true;
  }
  remove() { this.flowers.dispose(); this.leaves.dispose(); }
}

/** Branches for the kitchen fire, tied twice, on end against the wall where the rain does not come. */
export function firewood() {
  const parts = [], barks = ['#33221a', '#46301f', '#2a1c16', '#513a28', '#3b2a20'], X = -0.14;
  for (let i = 0; i < 9; i += 1) {
    const a = i * 2.4, r = 0.043 * Math.sqrt(i), x = X + Math.cos(a) * r * 1.15, z = Math.sin(a) * r * 0.8, thick = mix(0.017, 0.036, some(i, 221)), long = mix(0.36, 0.6, some(i, 222)), spread = 0.075 * (some(i, 223) - 0.5), from = [x - spread, F + 0.01, -1.5 + z], to = [x + spread + 0.05, F + long, -1.665 + z * 0.8];
    parts.push(...as('wood', { ...rod(from, to, thick, barks[i % 5], 6), shade: [0.62, 1.05] }));
    // Where it was cut the wood is pale.
    const way = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize(), turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), way); parts.push(...as('wood', { geometry: new THREE.CircleGeometry(thick * 0.94, 6), matrix: new THREE.Matrix4().compose(new THREE.Vector3(...to).addScaledVector(way, 0.0015), turn, new THREE.Vector3(1, 1, 1)), color: '#a57c50' }));
  }
  for (const [k, w] of [[0.14, 0.15], [0.31, 0.148]]) parts.push(...as('wood', { geometry: new THREE.TorusGeometry(w, 0.0085, 3, 12), matrix: place(X + 0.05 * (k / 0.6), F + k, -1.5 - 0.165 * (k / 0.6), { rx: Math.PI / 2 - 0.27, sy: 0.78 }), color: '#7d6238' }));
  return parts;
}

/** A brass water pot with a round belly, a narrow neck and a turned-out lip, not new any more. */
export function brassPot() {
  const at = place(-0.4, F, -1.5), b = '#b8863a', shape = (line, color, rows, across = 16) => ({ geometry: turned(line, { across, rows }), matrix: at, color, shade: [0.5, 1.05] });
  return as('steel', shape([[0.001, 0.225], [0.05, 0.222], [0.058, 0.232], [0.074, 0.236], [0.07, 0.222], [0.046, 0.205], [0.052, 0.188], [0.098, 0.158], [0.118, 0.112], [0.108, 0.06], [0.07, 0.022], [0.06, 0.0]], b, 13), shape([[0.106, 0.15], [0.1115, 0.144], [0.1135, 0.137]], '#8f6426', 2));
}
