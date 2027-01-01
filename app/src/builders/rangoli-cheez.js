/**
 * The things of the rows in "Patterns" (rangoli.js): balls of painted wood, clay pots from the wheel, apples and bananas and
 * their brass dishes. Each kind is one mesh, however many of it there are. Registers nothing.
 */
import { at } from './rangoli-patthar.js';
import { Many, tube, turned, whole } from './rangoli-maal.js';
import { TAU, clamp01, mix, smooth } from './rangoli-stuff.js';

export const BALL = 0.165;
const BALLS = { red: '#ad0806', blue: '#0b40a4', green: '#1f8a3c' };
/** A wooden ball: turned on a lathe, painted, with one band left in cream so that one sees it roll. */
function ball(hue) {
  const rows = [], n = 14; for (let i = 0; i <= n; i += 1) { const a = -Math.PI / 2 + (i / n) * Math.PI; rows.push([Math.cos(a) * BALL, Math.sin(a) * BALL]); } const groove = (y) => 1 - 0.012 * Math.exp(-(((Math.abs(y) - 0.024) / 0.0045) ** 2)); for (const r of rows) r[0] *= groove(r[1]);
  /* two rows close to each edge of the band, so that the paint ends in a clean line */ const list = rows.filter(([, y]) => Math.abs(Math.abs(y) - 0.024) > 0.008); for (const e of [-1, 1]) for (const d of [-0.0045, 0.0045]) { const y = e * (0.024 + d); list.push([Math.sqrt(BALL * BALL - y * y) * groove(y), y]); } list.sort((a, b) => a[1] - b[1]);
  return whole([[turned(list, 28), at(0, 0, 0, 0, 0, Math.PI / 2), (x) => (Math.abs(x) < 0.022 ? '#f3dcae' : hue), 'paint']]);
}
/** A flower pot as it is thrown: a heavy foot, a wall that opens, a thick rolled rim. Almost half a metre high; the small one is the same pot. */
export const POT = { big: 0.48, small: 0.32 };
function pot() {
  const s = 0.48 / 0.372, out = [[0, 0], [0.108, 0], [0.114, 0.004], [0.1185, 0.014], [0.127, 0.06], [0.138, 0.12], [0.149, 0.18], [0.159, 0.235], [0.168, 0.284], [0.168, 0.284], [0.18, 0.287], [0.189, 0.294], [0.193, 0.305], [0.194, 0.33], [0.193, 0.352], [0.188, 0.364], [0.18, 0.371], [0.17, 0.372], [0.162, 0.366], [0.158, 0.354], [0.15, 0.28], [0.13, 0.14], [0.112, 0.03], [0, 0.028]].map(([r, y]) => [r * s, y * s]);
  return whole([[turned(out, 26), null, (x, y, z) => { const r = Math.hypot(x, z), deep = y > 0.026 * s && y < 0.362 * s && r < (0.1142 + 0.183 * Math.min(y / s, 0.284)) * s; return deep ? ['#7a3a22', mix(0.3, 1, clamp01(y / 0.4))] : ['#a54a28', mix(0.8, 1, smooth(y / 0.12)) * (y > 0.27 * s && y < 0.29 * s && r < 0.175 * s ? 0.62 : 1)]; }, 'clay']]);
}
/** An apple: five soft shoulders, a hollow with the stalk, a leaf. */
export const APPLE = 0.165;
function apple() {
  const g = new THREE.SphereGeometry(1, 24, 16), p = g.attributes.position, w = new Float32Array(p.count * 2), v = new THREE.Vector3(); for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.x, v.z), y = v.y, r0 = Math.hypot(v.x, v.z), five = Math.cos(a * 5 + 0.4), top = Math.exp(-((r0 / 0.34) ** 2)), k = 1 + 0.016 * five * (y > 0 ? 0.5 : 1) * smooth(Math.abs(y)) * smooth(r0 * 2.2), wide = r0 * k * (1 + 0.06 * y); let h = y > 0 ? y * 0.94 - 0.56 * top + 0.09 * Math.exp(-(((r0 - 0.56) / 0.26) ** 2)) : y * 0.9 + 0.3 * Math.exp(-((r0 / 0.3) ** 2)); h += 0.02 * five * (1 - top) * (y < -0.4 ? 1 : 0); p.setXYZ(i, (Math.sin(a) * wide) * APPLE, h * APPLE, (Math.cos(a) * wide) * APPLE); w.set([a / 6.2832 + 0.5, 0.5 + 0.5 * y], i * 2); } g.setAttribute('wrap', new THREE.BufferAttribute(w, 2)); g.computeVertexNormals();
  { const n = g.attributes.normal, W = 25; for (let r = 0; r <= 16; r += 1) { const a = r * W, b = a + 24, q = [0, 1, 2].map((k) => n.array[a * 3 + k] + n.array[b * 3 + k]), l = Math.hypot(...q) || 1; for (let k = 0; k < 3; k += 1) n.array[a * 3 + k] = n.array[b * 3 + k] = q[k] / l; } }
  const leaf = new THREE.PlaneGeometry(1, 1, 4, 8), q = leaf.attributes.position; for (let i = 0; i < q.count; i += 1) { const u = q.getX(i), k = q.getY(i) + 0.5, wide = 0.036 * Math.sin(Math.PI * k ** 0.8) ** 0.8; q.setXYZ(i, u * 2 * wide, 0.02 * Math.sin(k * 2.4) - Math.abs(u) * 0.022 * Math.sin(Math.PI * k), k * 0.12); } leaf.computeVertexNormals();
  return whole([[g, null, (x, y, z) => ['#97090c', mix(0.72, 1, smooth((y / APPLE + 0.8) / 0.9)) * (y > 0.4 * APPLE ? mix(0.55, 1, smooth(Math.hypot(x, z) / (0.42 * APPLE))) : 1)], 'apple'], [tube([[0, 0.068, 0], [0.004, 0.11, 0.004], [0.016, 0.15, 0.006], [0.032, 0.182, 0.004]], (k) => mix(0.0075, 0.011, k ** 3), { rows: 8, n: 7 }), null, '#5a3317', 'wood'], [leaf, at(0.014, 0.142, 0.004, -0.35, 1.9, 0.25), '#4f9a2b', 'leaf']]);
}
/** A banana that lies on its back: five edges, a neck, a dark tip. */
function banana() {
  const line = []; for (let i = 0; i <= 8; i += 1) { const a = mix(-1.02, 1.12, i / 8), R = 0.235; line.push([Math.sin(a) * R, R - Math.cos(a) * R + 0.052, 0]); } const thick = (k) => 0.05 * Math.min(1, smooth(k / 0.2) * 0.78 + 0.22) * (k > 0.78 ? mix(1, 0.27, smooth((k - 0.78) / 0.14)) : 1) * (k < 0.03 ? 0.45 : 1); const g = tube(line, thick, { rows: 30, n: 15 }), p = g.attributes.position, w = g.attributes.wrap, c = new THREE.CatmullRomCurve3(line.map((q) => new THREE.Vector3(...q))), o = new THREE.Vector3(), v = new THREE.Vector3(); for (let i = 0; i < p.count; i += 1) { const k = w.getY(i), a = w.getX(i); c.getPointAt(k, o); v.fromBufferAttribute(p, i).sub(o); v.multiplyScalar(1 + 0.075 * Math.cos(a * Math.PI * 2 * 5)); p.setXYZ(i, o.x + v.x, o.y + v.y, o.z + v.z); } g.computeVertexNormals();
  { const n = g.attributes.normal; for (let i = 0; i < p.count; i += 16) { const b = i + 15, q = [0, 1, 2].map((k) => n.array[i * 3 + k] + n.array[b * 3 + k]), l = Math.hypot(...q) || 1; for (let k = 0; k < 3; k += 1) n.array[i * 3 + k] = n.array[b * 3 + k] = q[k] / l; } } const caps = [[line[0], -1], [line.at(-1), 1]].map(([q, e]) => [new THREE.SphereGeometry(e < 0 ? 0.0115 : 0.0145, 10, 6), at(q[0] + e * 0.002, q[1], q[2]), '#3a2412', 'wood']);
  return whole([[g, null, (x, y) => ['#dd7f00', mix(0.8, 1, smooth(y / 0.09))], 'banana'], ...caps]);
}
/** A dish of beaten brass with a turned-out rim. */
export const DISH = 0.2;
const dish = () => whole([[turned([[0, 0.004], [0.13, 0.006], [0.158, 0.02], [0.174, 0.037], [0.199, 0.041], [0.203, 0.037], [0.188, 0.031], [0.16, 0.008], [0.14, 0], [0, 0]].reverse(), 24), null, '#ffb23e', 'brass']]);

/** A lamp of polished brass on a foot, with a bowl drawn out to a spout for the wick, and oil in it. */
export const WICK = [0, 0.286, 0.118];
function lamp() {
  const g = turned([[0, 0], [0.098, 0], [0.104, 0.007], [0.098, 0.017], [0.068, 0.03], [0.034, 0.044], [0.024, 0.058], [0.041, 0.076], [0.041, 0.086], [0.022, 0.102], [0.017, 0.13], [0.017, 0.158], [0.032, 0.17], [0.032, 0.178], [0.02, 0.19], [0.05, 0.203], [0.092, 0.222], [0.117, 0.246], [0.122, 0.262], [0.115, 0.264], [0.1, 0.246], [0.06, 0.232], [0, 0.228]], 20), p = g.attributes.position; for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = Math.exp(-((a / 0.42) ** 2)) * smooth((y - 0.2) / 0.06); p.setXYZ(i, x * (1 - 0.25 * k), y + 0.008 * k, z * (1 + 0.24 * k)); } g.computeVertexNormals();
  return whole([[g, null, '#ffc04a', 'brass'], [new THREE.CircleGeometry(0.098, 18).rotateX(-Math.PI / 2), at(0, 0.2475, 0), '#c98a1e', 'brass'], [tube([[0, 0.25, 0.03], [0, 0.262, 0.085], [0, 0.28, 0.12]], () => 0.0085, { rows: 4, n: 6 }), null, '#efe2c6', 'cloth']]);
}
/**
 * A marigold as full as a ball: many small frilled petals one over the other, painted petal by petal (tools/build/rangoli-genda.js), its outline as
 * frilled as they are; under it a green cup. Its middle is the origin; its face is up. `n`: how fine.
 */
export const GENDA = 0.165;
export function genda(hue = ORANGE, n = 24, R = GENDA) {
  const g = new THREE.SphereGeometry(R, n, Math.round(n * 0.62)), p = g.attributes.position; for (let i = 0; i < p.count; i += 1) { const row = Math.floor(i / (n + 1)), col = (i % (n + 1)) % n, k = 0.975 + ((row + col) % 2 ? 0.03 : -0.03) * Math.sin((Math.PI * row) / Math.round(n * 0.62)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.96, p.getZ(i) * k); } p.needsUpdate = true;
  return whole([[g, null, hue, 'petal'], ...(n > 9 ? [[turned([[0, -1.04], [0.16, -1.02], [0.3, -0.94], [0.4, -0.84]].map(([r, y]) => [r * R, y * R]), n > 16 ? 10 : 6), null, '#4d7a26', 'leaf']] : [])]);
}
export const ORANGE = '#f26a00', YELLOW = '#ffb800';

export const SHAPES = { red: () => ball(BALLS.red), blue: () => ball(BALLS.blue), green: () => ball(BALLS.green), pot, apple, banana, dish, lamp, genda, yellow: () => genda(YELLOW) };
/** How many of each there can be at once: in the row, before the child. */
const MANY = { red: 5, blue: 5, green: 2, pot: 9, apple: 5, banana: 5, dish: 9, lamp: 6, genda: 7, yellow: 5 };
export class Cheez {
  constructor(set) { this.all = {}; for (const [n, make] of Object.entries(SHAPES)) this.all[n] = new Many(set, make(), MANY[n]); }
  begin() { for (const m of Object.values(this.all)) m.begin(); }
  put(name, how) { return this.all[name].put(how); }
  end() { for (const m of Object.values(this.all)) m.end(); }
}
