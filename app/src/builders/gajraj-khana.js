/**
 * The meal for Hathi Raja (gajraj.js): on the table with the yellow cloth lies a banana leaf; on it a brass plate with
 * puffed puris, a bowl of halwa with nuts, under a basket of straw until the guest has come; and a small plate for the
 * ladoos that are won in the game. Everything that moves is a joint of one piece: `pose` puts each where it belongs.
 */
import { as, finished, fuse } from './finish-kit.js';
import { TABLE } from './gajraj-ghar.js';
import { TAU, clamp01, mix, smooth, some } from './gajraj-stuff.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), at = (x, y, z, rx = 0, ry = 0, rz = 0, s = [1, 1, 1]) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const lathe = (line, n) => new THREE.LatheGeometry(line.map(([x, y]) => new THREE.Vector2(x, y)), n), C = Math.cos(TABLE.turn), S = Math.sin(TABLE.turn);
/** A place on the table: aside, over its cloth, towards us. */
export const onTable = (x, y, z) => [TABLE.x + x * C + z * S, TABLE.y + y, TABLE.z - x * S + z * C];
export const PURIS = 9, LADOOS = 4;
/** On the table: the plate of puris, the bowl, the basket over both, the ladoos. Aside, towards us. */
const PLATE = [0.09, -0.05], COVER = [-0.03, -0.05];
export const BOWL = [-0.27, -0.085], SWEET = [-0.40, 0.205], GIFT = [-0.03, -0.05];
/** The plate with its puris, and the bowl with the halwa, are so much larger than on a child's table. */
const BIG = 1.30;
/** How the puris lie on the plate: five round, three on them, one on top. */
const HEAP = Array.from({ length: PURIS }, (_, i) => { if (i === 8) return [0.004, 0.118, 0.006, 0.10, 0]; const top = i > 4, a = ((top ? i - 5 : i) / (top ? 3 : 5)) * TAU + (top ? 0.5 : 0.2), r = top ? 0.044 : 0.088; return [Math.sin(a) * r, top ? 0.076 : 0.034, Math.cos(a) * r, top ? 0.16 : 0.26, a]; });
/** Once lifted the basket stands on the sand behind the table. */
export const ASIDE = [TABLE.x + 0.86, 0.0, TABLE.z - 0.42];
/** Where a puri of the pile lies, in the room of the lane: for the tip that takes it. */
export const onPile = (i) => { const h = HEAP[i], p = onTable(PLATE[0] + h[0] * BIG, 0.022 + h[1] * BIG, PLATE[1] + h[2] * BIG); return p; };

function banana() {
  const n = 20, m = 6, p = [], uv = [], list = [], col = []; void col;
  for (let i = 0; i <= n; i += 1) for (let j = 0; j <= m; j += 1) { const k = i / n, s = (j / m) * 2 - 1, wide = 0.262 * Math.sin(Math.PI * Math.min(1, 0.10 + 0.88 * k)) ** 0.42 * (k > 0.93 ? 1 - ((k - 0.93) / 0.07) ** 2 * 0.8 : 1), x = -0.535 + 1.07 * k, over = Math.max(0, Math.abs(x) - 0.47); p.push(x, 0.006 + 0.016 * s * s + 0.006 * Math.sin(k * 17 + s * 2) * Math.abs(s) - over * 0.7, s * wide); uv.push(k * 5, j / m); }
  for (let i = 0; i < n; i += 1) for (let j = 0; j < m; j += 1) { const a = i * (m + 1) + j, b = a + m + 1; list.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(list); g.computeVertexNormals(); return g;
}
/** A puri: blown up like a cushion, its rim thin, small blisters on it. */
function puri(seed) { const g = new THREE.SphereGeometry(1, 13, 7), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), lump = 1 + 0.05 * Math.sin(a * 3 + seed) + 0.035 * Math.sin(a * 7 + seed * 2), blister = 0.06 * Math.sin(x * 9 + seed) * Math.sin(z * 8 + seed * 3); p.setXYZ(i, x * 0.076 * lump, (Math.sign(y) * Math.abs(y) ** 1.25 * (y > 0 ? 0.050 : 0.026) + blister * 0.05 * Math.max(0, y)) + 0.004 * (1 - r), z * 0.076 * lump); } g.computeVertexNormals(); return g; }

export class Khana {
  constructor(set) {
    const g = this.group = new THREE.Group(), joint = (name, on = g) => { const j = new THREE.Group(); on.add(j); return (this[name] = j); }, put = (j, ...parts) => j.add(finished(parts.flat())), /* too small or too flat to throw a shadow of its own */ fine = (j, ...parts) => j.add(finished(parts.flat(), { casts: false })); set.add(g);
    const leaf = joint('leaf'); leaf.position.set(...onTable(0.02, 0, 0)); leaf.rotation.y = TABLE.turn; fine(leaf, as('plain', { geometry: banana(), color: '#3f8a2c', shade: [0.80, 1.06] }), as('satin', { geometry: new THREE.CylinderGeometry(0.0045, 0.009, 1.00, 5).rotateZ(Math.PI / 2), matrix: at(-0.01, 0.009, 0), color: '#b9cf6a' }, ...Array.from({ length: 16 }, (_, i) => ({ geometry: new THREE.PlaneGeometry(0.0030, 0.21).rotateX(-Math.PI / 2), matrix: at(-0.42 + i * 0.056, 0.0140, (i % 2 ? 1 : -1) * 0.112, (i % 2 ? -1 : 1) * 0.055, (i % 2 ? 1 : -1) * 0.22), color: '#6fb14a' }))));
    // The plate of beaten brass.
    const plate = joint('plate'); put(plate, as('brass', { geometry: lathe([[0, 0], [0.150, 0], [0.166, 0.004], [0.178, 0.022], [0.186, 0.027], [0.190, 0.024], [0.182, 0.018], [0.172, -0.004], [0.150, -0.008], [0, -0.008]].reverse(), 30), color: '#d2942f' })); /* its floor is worn dull: as a mirror it would show only white sky */ fine(plate, as('plain', { geometry: new THREE.CircleGeometry(0.155, 28).rotateX(-Math.PI / 2), matrix: at(0, 0.0016, 0), color: '#c58a2c' }), as('brass', { geometry: new THREE.TorusGeometry(0.120, 0.0022, 3, 30).rotateX(Math.PI / 2), matrix: at(0, 0.0022, 0), color: '#ffd685' }));
    this.puris = HEAP.map((h, i) => { const j = joint(`puri${i}`); put(j, as('sugar', { geometry: puri(i * 1.7), color: ['#e9a23a', '#e2932c', '#eeae4b', '#dd8b26'][i % 4], shade: [0.72, 1.10] })); fine(j, as('sugar', { geometry: new THREE.TorusGeometry(0.070, 0.0052, 3, 12).rotateX(Math.PI / 2), matrix: at(0, -0.004, 0), color: '#c97a1f' })); return j; });
    // The bowl of halwa, with cashews, almonds and raisins.
    const bowl = joint('bowl'); bowl.position.set(...onTable(BOWL[0], 0.012, BOWL[1])); put(bowl, as('brass', { geometry: lathe([[0, 0], [0.045, 0], [0.050, 0.006], [0.082, 0.036], [0.094, 0.070], [0.098, 0.076], [0.090, 0.072], [0.078, 0.040], [0.040, 0.012], [0, 0.010]].reverse(), 20), color: '#f0b54a' }));
    const sweet = joint('halwa'); const mound = new THREE.SphereGeometry(1, 16, 7, 0, TAU, 0, Math.PI / 2), q = mound.getAttribute('position'); for (let i = 0; i < q.count; i += 1) { const a = Math.atan2(q.getZ(i), q.getX(i)), y = q.getY(i), k = 1 + 0.06 * Math.sin(a * 4 + y * 5) + 0.05 * Math.sin(a * 9 - y * 7); q.setXYZ(i, q.getX(i) * 0.088 * k, y * 0.052 * k, q.getZ(i) * 0.088 * k); } mound.computeVertexNormals();
    fine(sweet, as('sugar', { geometry: mound, color: '#c4661f', shade: [0.78, 1.12] }), as('satin', ...Array.from({ length: 13 }, (_, i) => { const a = i * 2.4, r = 0.066 * Math.sqrt((i + 0.5) / 13), y = 0.052 * Math.sqrt(1 - (r / 0.090) ** 2) + 0.002, kind = i % 3; return { geometry: new THREE.SphereGeometry(1, 6, 4), matrix: at(Math.sin(a) * r, y, Math.cos(a) * r, 0.5 * Math.cos(a), a * 1.7, 0.5 * Math.sin(a), kind === 0 ? [0.017, 0.005, 0.0085] : kind === 1 ? [0.013, 0.0048, 0.008] : [0.0085, 0.006, 0.0075]), color: ['#f6e3b4', '#a8682f', '#4b1f16'][kind] }; }))); sweet.position.set(...onTable(BOWL[0], 0.068, BOWL[1]));
    // The basket: straw in rows, a rim, a knob with a red thread.
    const cover = joint('cover'), rows = []; for (let i = 0; i < 9; i += 1) { const a = (i / 9) * Math.PI / 2 * 0.98, r = Math.cos(a); rows.push({ geometry: lathe([[0.985, -0.085], [1.062, -0.040], [1.062, 0.040], [0.965, 0.085]], 24), matrix: at(0, 0.014 + 0.250 * Math.sin(a), 0, 0, 0, 0, [0.385 * r + 0.012, 0.235, 0.255 * r + 0.012]), color: i % 3 === 1 ? '#b5502f' : i % 2 ? '#d9b063' : '#c89a4c' }); } put(cover, as('cloth', { geometry: new THREE.SphereGeometry(1, 20, 5, 0, TAU, 0, Math.PI / 2), matrix: at(0, 0.004, 0, 0, 0, 0, [0.378, 0.249, 0.250]), color: '#b88a42' })); fine(cover, as('cloth', ...rows, { geometry: new THREE.SphereGeometry(0.030, 8, 6), matrix: at(0, 0.293, 0), color: '#b5502f' }, { geometry: new THREE.TorusGeometry(0.022, 0.007, 4, 10).rotateX(Math.PI / 2), matrix: at(0, 0.271, 0), color: '#f0c040' }));
    // The small plate, and the ladoos.
    const dish = joint('dish'); put(dish, as('brass', { geometry: lathe([[0, 0], [0.082, 0], [0.096, 0.006], [0.106, 0.022], [0.111, 0.024], [0.103, 0.008], [0.086, -0.006], [0, -0.006]].reverse(), 20), color: '#f0b54a' }));
    this.ladoos = Array.from({ length: LADOOS }, (_, i) => { const j = joint(`ladoo${i}`), ball = new THREE.SphereGeometry(0.046, 11, 7), p = ball.getAttribute('position'); for (let n = 0; n < p.count; n += 1) { const k = 1 + 0.055 * (some(n % 12 + Math.floor(n / 12) * 12, i + 3) - 0.5); p.setXYZ(n, p.getX(n) * k, p.getY(n) * k, p.getZ(n) * k); } ball.computeVertexNormals(); put(j, as('sugar', { geometry: ball, color: ['#f2a01f', '#f6ad2c'][i % 2], shade: [0.76, 1.1] })); fine(j, as('satin', ...[0, 1, 2].map((k) => ({ geometry: new THREE.SphereGeometry(1, 6, 4), matrix: at(Math.sin(k * 2.1) * 0.016, 0.043, Math.cos(k * 2.1) * 0.016, 0.2, k * 1.3, 0.1, [0.010, 0.0035, 0.005]), color: k ? '#7fae3c' : '#f6e3b4' })))); return j; });
    this.piece = fuse(g); for (const m of this.piece.meshes ?? []) m.frustumCulled = false;
  }
  /**
   * `cover`: [x, y, z, turn, tilt]; `plate`: [x, y, z, turn, how far it is tipped to us]; `puri(i)`: how large it is on the
   * plate, or [x, y, z, size] where it is carried; `puff`: how far each is blown up; `halwa`: how much is left; `dish`: [x, y,
   * z, turn] of the plate of ladoos; `ladoo(i)`: how large it is there, or [x, y, z, size].
   */
  pose({ cover, plate, puri, puff, halwa = 1, dish, ladoo, hop = 0, sweet = 0 }) {
    this.cover.position.set(cover[0], cover[1], cover[2]); this.cover.rotation.set(cover[4], cover[3], 0, 'YXZ');
    // Touched, the plate rocks on its rim and the bowl with it: also when it has been eaten empty.
    const rocks = hop * Math.sin(hop * 15), other = hop * Math.cos(hop * 15);
    this.plate.position.set(plate[0], plate[1] + 0.035 * hop * Math.abs(Math.sin(hop * 7)), plate[2]); this.plate.rotation.set(plate[4] + 0.13 * rocks, plate[3], 0.13 * other, 'YXZ'); this.plate.scale.setScalar(BIG); this.plate.updateMatrix();
    this.puris.forEach((j, i) => {
      const own = puri(i), h = HEAP[i], f = puff[i]; if (Array.isArray(own)) { j.position.set(own[0], own[1], own[2]); j.rotation.set(0.5, i * 1.3, 0.2); j.scale.setScalar(Math.max(0.0001, own[3] * BIG)); return; }
      const up = hop * 0.09 * Math.abs(Math.sin(hop * 7 + i * 1.9)), s = Math.max(0.0001, own) * BIG; j.position.set(h[0], h[1] * mix(0.55, 1, f) + up, h[2]).applyMatrix4(this.plate.matrix); j.quaternion.copy(this.plate.quaternion).multiply(Q.setFromEuler(E.set(h[3] * Math.cos(h[4]), h[4], -h[3] * Math.sin(h[4])))); j.scale.set(mix(0.90, 1, f) * s, mix(0.26, 1, f) * s, mix(0.90, 1, f) * s);
    }); this.bowl.scale.setScalar(BIG); this.bowl.rotation.set(0.14 * other, 0, 0.14 * rocks);
    this.halwa.scale.set(BIG * mix(0.75, 1, clamp01(halwa * 3)), BIG * Math.max(0.0001, halwa), BIG * mix(0.75, 1, clamp01(halwa * 3))); this.halwa.position.y = TABLE.y + BIG * mix(0.030, 0.068, smooth(halwa));
    const c = Math.cos(dish[3]), n = Math.sin(dish[3]); /* touched it rings and rocks on its rim, also when it is empty */ const rock = sweet * Math.sin(sweet * 16); this.dish.position.set(dish[0], dish[1] + 0.05 * sweet * Math.abs(Math.sin(sweet * 7)), dish[2]); this.dish.rotation.set(0.28 * rock, dish[3], 0.34 * sweet * Math.cos(sweet * 16));
    this.ladoos.forEach((j, i) => { const own = ladoo(i), a = (i / 3) * TAU + 0.5, r = i === 3 ? 0 : 0.050, x = Math.sin(a) * r, z = Math.cos(a) * r, p = Array.isArray(own) ? own : [dish[0] + x * c + z * n, dish[1] + (i === 3 ? 0.118 : 0.044) + sweet * 0.10 * Math.abs(Math.sin(sweet * 7 + i * 1.4)), dish[2] - x * n + z * c, own]; j.position.set(p[0], p[1], p[2]); j.rotation.y = i * 2; j.scale.setScalar(Math.max(0.0001, p[3])); });
    this.group.updateMatrixWorld(true);
  }
  static home() { return { cover: [...onTable(COVER[0], 0.004, COVER[1]), TABLE.turn, 0], plate: [...onTable(PLATE[0], 0.022, PLATE[1]), TABLE.turn, 0], bowl: onTable(BOWL[0], 0.10, BOWL[1]), sweet: onTable(SWEET[0], 0.06, SWEET[1]) }; }
  remove() { this.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); this.piece?.dispose?.(); this.group.removeFromParent(); }
}
const Q = new THREE.Quaternion(), E = new THREE.Euler();
