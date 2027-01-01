/**
 * The small life of the street in "Safe on the road", far behind the ones who are taught: a shopkeeper who sets out his baskets of fruit
 * under the awning, and five pigeons on the school wall and at the far kerb. Quiet, slow and never near a word; all of it is a sum of the
 * film's second, so a pause holds it still.
 */
import { Forge } from './sadak-forge.js';
import { sitter } from './sadak-cars.js';
import { TAU, V, WALL, after, mix, quiet, smooth, some } from './sadak-stuff.js';
import { STANDS } from './sadak-wet.js';

/** His table: its middle, how long, high and deep; and the two places between which one basket goes to and fro. */
export const TABLE = { x: 2.86, z: WALL + 0.92, long: 1.7, high: 0.74, deep: 0.46 };
const A = TABLE.x - 0.46, B = TABLE.x + 0.5, LOOP = 15;

/** A woven basket full of fruit, its foot at 0. */
function basket(f, x, y, z, fruit, seed, r = 0.17) {
  f.lathe([x, y, z], [0, 1, 0], [[0, 0.004], [r * 0.72, 0], [r * 0.9, 0.05], [r, 0.115], [r * 1.05, 0.12], [r * 1.02, 0.1], [r * 0.9, 0.09]].reverse(), 10, { color: '#a8743c', shade: (p) => 0.8 + 0.3 * some(Math.round(p.x * 60) + Math.round(p.y * 60), seed) });
  for (let i = 0; i < 8; i += 1) { const a = i * 2.4, q = r * 0.72 * Math.sqrt(i / 8); f.ball(x + Math.cos(a) * q, y + 0.125 + 0.035 * (1 - q / r), z + Math.sin(a) * q, 0.05, 0.047, 0.05, { color: fruit, shade: (p, l) => 0.8 + 0.25 * l.y + 0.1 * some(i, seed) }, 3, 6); }
}

export class Life {
  constructor(set) {
    this.stuff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, envMapIntensity: 0.3 }); this.stuff.userData.leafFinished = true; const mesh = (f) => { const m = quiet(new THREE.Mesh(f.done(), this.stuff), false, false); m.frustumCulled = false; return m; };
    // The table with its long cloth, and the baskets that stay where they are.
    const t = new Forge(), { x, z, long, high, deep } = TABLE; t.block(x, high - 0.02, z, long, 0.04, deep, 0.012, { color: '#7c5638' }, 1); t.net(1, 34, (i, j) => { const u = j / 34; return [x + (u - 0.5) * (long + 0.02), i ? high - 0.005 : 0.03, z + deep / 2 + 0.012 + (i ? 0 : 0.022) * Math.sin(u * TAU * 9)]; }, { color: '#4f7f78', flip: false, shade: (p) => 0.84 + 0.2 * Math.sin((p.x - x) * 33) * (p.y < 0.4 ? 1 : 0.4) }); basket(t, x - 0.02, high, z + 0.02, '#e0902a', 1); basket(t, x - 0.72, high, z - 0.02, '#7fa63e', 2, 0.14); this.table = mesh(t); set.add(this.table); this.table.layers.enable(STANDS);
    // He himself, from the waist up (his legs are behind the cloth), and the basket in his hands.
    const h = new Forge(); sitter(h, { x: 0, y: 0.62, z: 0, size: 1.02, yaw: 0, skin: '#9c6842', shirt: '#7d95b8', tache: true, fine: 0.62, hands: [[-0.16, 0.2, 0.31], [0.16, 0.2, 0.31]] }); h.net(1, 6, (i, j) => { const a = (j / 6 - 0.5) * 1.7; return [Math.sin(a) * 0.17, i ? 0.4 : -0.04, Math.cos(a) * 0.125]; }, { color: '#e9e2d0', flip: false }); this.man = new THREE.Group(); this.man.rotation.order = 'YXZ'; this.man.add(mesh(h)); set.add(this.man); const c = new Forge(); basket(c, 0, 0, 0, '#c7402f', 3, 0.15); this.load = mesh(c); set.add(this.load);
    // A pigeon: grey-blue, a green and violet neck, two dark bars on the wing. Its feet stand at 0, it looks along +z.
    const p = new Forge(); p.ball(0, 0.105, -0.01, 0.055, 0.055, 0.105, { color: '#8d97a8', shade: (q, l) => 0.86 + 0.2 * l.y }, 5, 8); p.bar([[0, 0.125, 0.06], [0, 0.17, 0.085], [0, 0.205, 0.095]], (k) => 0.036 - 0.012 * k, { color: '#4f7f78' }, 6, 3); p.ball(0, 0.215, 0.1, 0.027, 0.027, 0.031, { color: '#76809a' }, 4, 6); p.bar([[0, 0.212, 0.125], [0, 0.206, 0.15]], (k) => 0.007 * (1 - 0.8 * k), { color: '#3a3536' }, 4, 1); p.net(2, 4, (i, j) => [(j / 4 - 0.5) * (0.05 + 0.03 * i), 0.11 - 0.022 * i, -0.08 - 0.055 * i], { color: '#6b7488' }); p.net(2, 4, (i, j) => [(j / 4 - 0.5) * (0.05 + 0.03 * i), 0.108 - 0.022 * i, -0.08 - 0.055 * i], { color: '#6b7488', flip: true });
    for (const s of [-1, 1]) { p.ball(s * 0.043, 0.112, -0.03, 0.02, 0.043, 0.09, { color: '#a2abb9', shade: (q) => (Math.abs(((q.z + 0.3) * 24) % 1 - 0.5) < 0.18 && q.z < -0.03 ? 0.35 : 1) }, 4, 6); p.bar([[s * 0.02, 0.06, 0], [s * 0.02, 0.0, 0.006]], 0.0055, { color: '#c2584a' }, 3, 1); } const g = p.done();
    this.BIRDS = [[0.62, 1.29, WALL - 0.08, 0.6], [1.05, 1.29, WALL - 0.08, -0.7], [1.15, 0.012, -7.35, 1.9], [1.62, 0.012, -7.5, -1.2], [0.55, 0.012, -7.42, 0.4]]; this.birds = quiet(new THREE.InstancedMesh(g, this.stuff, this.BIRDS.length), false, false); this.birds.frustumCulled = false; set.add(this.birds); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.P = V(); this.S = V(1.15, 1.15, 1.15);
  }
  tick(clock) {
    // Down to the basket, up with it, two steps to the side, down, up again, a look over the street; and back the same way.
    const half = LOOP / 2, turn = Math.floor(clock / half) % 2, t = clock % half, from = turn ? B : A, to = turn ? A : B, low = Math.max(after(t, 0.2, 0.8) * (1 - after(t, 1.4, 0.9)), after(t, 3.9, 0.9) * (1 - after(t, 5.1, 0.9))), go = smooth((t - 2.1) / 1.9), x = mix(from, to, go), has = t > 1.1 && t < 4.9, e = this.man, z = TABLE.z - 0.42;
    e.position.set(x, 0.78 + 0.012 * Math.abs(Math.sin(go * Math.PI * 2)) - 0.05 * low, z + 0.05 * low); e.rotation.set(0.42 * low, (turn ? -0.5 : 0.5) * Math.sin(Math.PI * go) + 0.35 * Math.sin(clock * 0.5) * (1 - low) * (1 - Math.sin(Math.PI * go)), 0); e.updateMatrixWorld(true);
    const lift = has ? (t < 2.5 ? after(t, 1.2, 0.9) : 1 - after(t, 3.95, 0.9)) : 0; this.load.position.set(has ? x + 0.02 * Math.sin(e.rotation.y) : t < 2 ? from : to, TABLE.high + 0.2 * lift, TABLE.z - 0.06 - 0.03 * lift);
    this.BIRDS.forEach(([bx, y, bz, face], i) => { const c = clock * (0.9 + 0.07 * i) + i * 3.7, n = Math.floor(c / 2.6), k = (c / 2.6) % 1, wall = y > 1, at = (m) => (some(m, i + 71) - 0.5) * (wall ? 0.24 : 0.42), move = smooth((k - 0.1) / 0.3), px = mix(at(n), at(n + 1), move), way = Math.sign(at(n + 1) - at(n)) || 1, peck = wall ? 0 : Math.max(0, Math.sin((k - 0.5) * 2 * TAU * 1.5)) * (k > 0.5 ? 1 : 0) * (some(n, i) > 0.35 ? 1 : 0), walks = k > 0.1 && k < 0.4 ? 1 : 0; this.P.set(bx + px, y + (walks ? 0.007 * Math.abs(Math.sin(k * 40)) : 0), bz); this.Q.setFromEuler(this.E.set(0.75 * peck + 0.05 * walks * Math.sin(k * 40), walks ? way * 1.45 : mix(way * 1.45, face + 0.5 * Math.sin(n), smooth((k - 0.4) / 0.1)), 0)); if (k < 0.1) this.Q.setFromEuler(this.E.set(0, mix(face + 0.5 * Math.sin(n - 1), way * 1.45, smooth(k / 0.1)), 0)); this.birds.setMatrixAt(i, this.M.compose(this.P, this.Q, this.S)); }); this.birds.instanceMatrix.needsUpdate = true;
  }
  remove() { this.stuff.dispose(); this.birds.dispose(); }
}
