/**
 * What Hathi Raja wears and what is not skin (gajraj.js): tusks with gold rings, toenails, lashes, the tuft
 * of his tail, a small gold crown a little to one side, a rope with a brass bell, and bells that hang from the
 * hem of his cloth and round his feet. All of it hangs on his bones and is drawn
 * as one piece. His plain copy throws the shadow; of all this only the crown adds to it.
 */
import { as, finished, fuse } from './finish-kit.js';
import { some } from './sawan-stuff.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, UP = V(0, 1, 0);
const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : V(...s));
/** A tube along points, thick as `r(k)` says; its ends are closed by growing thin. */
export function tube(points, r, sides = 8, shut = false) {
  const n = points.length, pos = [], nor = [], uv = [], list = [], t = V(), side = V(), up = V(), was = V(0.2, 1, 0.1).normalize(), P = points.map((p) => (p.isVector3 ? p : V(...p)));
  for (let i = 0; i < n; i += 1) { const a = P[shut ? (i - 1 + n) % n : Math.max(0, i - 1)], b = P[shut ? (i + 1) % n : Math.min(n - 1, i + 1)]; t.subVectors(b, a).normalize(); side.crossVectors(t, was); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize(); up.crossVectors(side, t).normalize(); was.copy(up); const R = r(i / (n - 1)); for (let j = 0; j <= sides; j += 1) { const q = (j / sides) * TAU, c = Math.cos(q), s = Math.sin(q), N = V().addScaledVector(up, c).addScaledVector(side, s); pos.push(P[i].x + N.x * R, P[i].y + N.y * R, P[i].z + N.z * R); nor.push(N.x, N.y, N.z); uv.push(j / sides, i / (n - 1)); } }
  const w = sides + 1; for (let i = 0; i < (shut ? n : n - 1); i += 1) for (let j = 0; j < sides; j += 1) { const a = i * w + j, b = ((i + 1) % n) * w + j; list.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(list); return g;
}
/** One hair or lash: from `p` the way `d`, bent towards `to`, `long` metres. */
const hair = (p, d, to, long, thick, links = 4) => { const pts = []; for (let i = 0; i <= links; i += 1) { const k = i / links; pts.push(p.clone().addScaledVector(d, long * k).addScaledVector(to, long * k * k * 0.55)); } return tube(pts, (k) => thick * (1 - 0.92 * k), 3); };
const ball = (r, w = 7, h = 5) => new THREE.SphereGeometry(r, w, h);
/** A small round bell with its slit: gold, open below. */
const bell = (r) => new THREE.LatheGeometry([[0.20, 1.10], [0.88, 0.52], [0.90, -0.45], [0.1, -1.0]].map(([x, y]) => new THREE.Vector2(x * r, y * r)), 5);

const GOLD = '#f0b23c', IVORY = '#efe3c8', NAIL = '#a89a88', DARK = '#20150f';

function crown() {
  const parts = [], R = 0.112, cols = 63, rows = 3, pos = [], uv = [], list = [];
  // The band runs out into nine points, the one in front the highest.
  for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { const a = (j / cols) * TAU, p = Math.abs(Math.cos(a * 4.5)) ** 1.7, front = 1 + 0.32 * Math.max(0, Math.cos(a)) ** 6, high = 0.050 + 0.082 * p * front, k = i / rows, y = high * k, r = R * (1 + 0.26 * k * k * (high / 0.13)) - 0.004 * Math.sin(k * Math.PI); pos.push(Math.sin(a) * r, y, Math.cos(a) * r); uv.push(j / cols, k); }
  for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = i * (cols + 1) + j, b = a + cols + 1; list.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(list); g.computeVertexNormals(); parts.push(...as('brass', { geometry: g, color: GOLD }));
  for (const [y, r] of [[0.004, 0.0085], [0.044, 0.006]]) parts.push(...as('brass', { geometry: new THREE.TorusGeometry(R + 0.002 + y * 0.05, r, 4, 30), matrix: at(0, y, 0, Math.PI / 2), color: '#ffc95a' }));
  parts.push(...as('cloth', { geometry: new THREE.SphereGeometry(R * 0.97, 14, 4, 0, TAU, 0, Math.PI / 2), matrix: at(0, 0.012, 0, 0, 0, 0, [1, 0.82, 1]), color: '#a3122a', shade: [0.55, 1] }));
  for (let i = 0; i < 9; i += 1) { const a = (i / 9) * TAU, front = 1 + 0.32 * Math.max(0, Math.cos(a)) ** 6, top = 0.050 + 0.082 * front, r = R * (1 + 0.26 * (top / 0.13)); parts.push(...as('satin', { geometry: ball(0.0105, 6, 4), matrix: at(Math.sin(a) * r, top + 0.006, Math.cos(a) * r), color: '#fff3df' })); parts.push(...as('eye', { geometry: i ? ball(0.0105, 5, 3) : ball(0.017, 9, 6), matrix: at(Math.sin(a) * (R + 0.006 + (i ? 0 : 0.006)), i ? 0.026 : 0.062, Math.cos(a) * (R + 0.006 + (i ? 0 : 0.006)), 0, a, 0, [1, 1.25, 0.6]), color: i ? ['#1f9d6a', '#d3204a', '#2f7fd0'][i % 3] : '#e0143c' })); }
  return parts;
}

/** Sews all of it onto his bones and makes one piece of it. `extra`: joints that swing by themselves. */
export function wear(hathi, head) {
  const { bones } = hathi, home = Object.fromEntries(head.bones.map((b) => [b.name, b.at])), put = (bone, parts, more = { casts: false }) => { const m = finished(parts, more); bones[bone].add(m); return m; };
  const local = (bone, p) => V(p[0] - home[bone][0], p[1] - home[bone][1], p[2] - home[bone][2]), move = (bone) => at(-home[bone][0], -home[bone][1], -home[bone][2]), joint = (bone, p, name) => { const j = new THREE.Group(); j.position.copy(local(bone, p)); j.name = name; bones[bone].add(j); bones[name] = j; home[name] = p; j.userData.home = j.position.clone(); return j; };
  // Tusks, short and strong, bent up a little, each with two gold rings.
  for (const s of [1, -1]) {
    const pts = []; for (let i = 0; i <= 15; i += 1) { const k = i < 9 ? i / 12 : 0.70 + 0.30 * Math.sin(((i - 8) / 7) * Math.PI / 2); pts.push(V(s * (0.158 + 0.100 * k - 0.035 * k * k), 1.462 - 0.225 * k + 0.165 * k * k, 1.345 + 0.345 * k)); }
    const line = new THREE.CatmullRomCurve3(pts), ring = (k, r) => { const p = line.getPoint(k), t = line.getTangent(k), m = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), t), V(1, 1, 1)); return { geometry: new THREE.TorusGeometry(r, 0.0068, 4, 14), matrix: move('head').multiply(m), color: GOLD }; }, thick = (k) => 0.0425 * (1 - 0.44 * k) * Math.sqrt(Math.max(0.0004, 1 - Math.max(0, (k - 0.84) / 0.16) ** 2));
    put('head', [...as('painted', { geometry: tube(pts, thick, 12), matrix: move('head'), color: IVORY, shade: [1, 0.92] }), ...as('brass', ring(0.40, thick(0.40) + 0.002), ring(0.49, thick(0.49) + 0.002), ring(0.80, thick(0.80) + 0.002))]);
  }
  // The inside of his mouth, soft and dark, and his tongue: they come with the jaw, the one half as far as the other.
  const inside = joint('head', home.jaw, 'gullet'); inside.add(finished(as('cloth', { geometry: new THREE.SphereGeometry(1, 12, 6), matrix: at(0, 1.405 - home.jaw[1], 1.17 - home.jaw[2], 0.10, 0, 0, [0.150, 0.066, 0.175]), color: '#47181a' }), { casts: false }));
  put('jaw', as('cloth', { geometry: new THREE.SphereGeometry(1, 12, 6), matrix: at(0, 1.374 - home.jaw[1], 1.222 - home.jaw[2], 0.05, 0, 0, [0.090, 0.040, 0.138]), color: '#c0666c' }), { casts: false });
  // Toenails: five before, four behind.
  for (const [leg, n, z, r, wide] of [['F', 5, 0.558, [0.194, 0.206], 1.10], ['H', 4, -0.628, [0.177, 0.196], 0.96]]) for (const s of ['L', 'R']) {
    const b = `${leg}${s}2`, x = home[b][0], list = []; for (let i = 0; i < n; i += 1) { const a = ((i / (n - 1)) * 2 - 1) * wide, big = 1 - 0.18 * Math.abs((i / (n - 1)) * 2 - 1); list.push({ geometry: new THREE.SphereGeometry(1, 8, 4), matrix: move(b).multiply(at(x + Math.sin(a) * r[0], 0.040, z + Math.cos(a) * r[1], -0.22, a, 0, [0.038 * big, 0.046 * big, 0.022])), color: NAIL, shade: [0.72, 1.06] }); } put(b, as('painted', ...list), { casts: false });
    // Two gold rings and small bells round the foot, over a soft red band.
    const c = leg === 'F' ? head.front : head.hind, m = `${leg}${s}1`, sx = s === 'L' ? 1 : -1, ringAt = (y, off) => c.out.map(([px, pz]) => local(m, [sx * (c.at[0] + px * off), y, c.at[2] + pz * off])), parts = [];
    parts.push(...as('cloth', { geometry: tube(ringAt(c.at[1], 1.02), () => 0.0135, 4, true), color: '#a3122a' }), ...as('brass', { geometry: tube(ringAt(c.at[1] + 0.021, 1.025), () => 0.0088, 3, true), color: GOLD }, { geometry: tube(ringAt(c.at[1] - 0.021, 1.03), () => 0.0088, 3, true), color: GOLD }));
    for (let i = 0; i < 12; i += 1) { const p = ringAt(c.at[1] - 0.045, 1.10)[i * 2]; parts.push(...as('brass', { geometry: bell(0.0145), matrix: at(p.x, p.y, p.z), color: '#ffc95a' })); } put(m, parts, { casts: false });
  }
  // Lashes: long, dark, bent up.
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', e = head.eye, ax = V(s * e.right[0], e.right[1], e.right[2]), up = V(s * e.up[0], e.up[1], e.up[2]), out = V(s * e.out[0], e.out[1], e.out[2]), spot = (a, th, r) => V().addScaledVector(ax, Math.sin(a) * r).addScaledVector(up, Math.cos(a) * Math.sin(th) * r).addScaledVector(out, Math.cos(a) * Math.cos(th) * r), list = [], low = [];
    for (let i = 0; i < 17; i += 1) { const k = (i / 16) * 2 - 1, a = 0.06 + k * 1.02 + 0.03 * (some(i, 70) - 0.5), p = spot(a, 0.715, e.ball + 0.0075), d = spot(a * 1.16, 0.40, 1).normalize(), long = 0.047 * (1 - 0.35 * k * k) * (1 + 0.34 * k) * (0.90 + 0.18 * some(i, 71)); list.push({ geometry: hair(p, d, up.clone().multiplyScalar(1.25).addScaledVector(ax, 0.75 * k + 0.15 + 0.12 * (some(i, 72) - 0.5)), long * 0.9, 0.0043, 3), color: DARK }); }
    // The dark line at their root.
    list.push({ geometry: tube(Array.from({ length: 13 }, (_, i) => spot(((i / 12) * 2 - 1) * 1.12, 0.70, e.ball + 0.0072)), (k) => 0.0034 * Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, k))) ** 0.6, 5), color: DARK }); put(`lidU${n}`, as('hair', ...list), { casts: false });
    for (let i = 0; i < 7; i += 1) { const a = ((i / 6) * 2 - 1) * 0.8 + 0.1; low.push({ geometry: hair(spot(a, -0.60, e.ball + 0.0065), spot(a * 1.1, -0.5, 1).normalize(), up.clone().multiplyScalar(-0.3), 0.014, 0.0017, 2), color: DARK }); } put(`lidD${n}`, as('hair', ...low), { casts: false });
  }
  // The tuft of his tail. (No single hairs on his skin: they read as cracks.)
  const tuft = joint('tail4', head.tail, 'tuft'), strands = []; for (let i = 0; i < 38; i += 1) { const a = (i / 38) * TAU * 3, r = 0.016 * Math.sqrt(some(i, 21)), long = 0.13 + 0.13 * some(i, 22); strands.push({ geometry: hair(V(Math.sin(a) * r, 0.05 - 0.10 * some(i, 23), Math.cos(a) * r), V(Math.sin(a) * 0.22, -1, Math.cos(a) * 0.22).normalize(), V(-Math.sin(a) * 0.1, -0.2, -Math.cos(a) * 0.1), long, 0.0036, 2), color: DARK }); } const tm = finished(as('hair', ...strands), { casts: false }); tuft.add(tm);
  // The crown sits between the domes, a little to one side.
  const cr = joint('head', [0.012, 2.196, 1.05], 'crown'); cr.rotation.set(0.10, 0.06, -0.17); cr.scale.setScalar(1.5); { const all = crown(); cr.add(finished([all[0]]), finished(all.slice(1), { casts: false })); }
  // A red rope with gold beads round his neck; from it hangs the brass bell.
  const rope = head.neck.map((p) => local('neck', p)), beads = []; rope.forEach((p, i) => { if (i % 2 === 0 && i > 5 && i < 39) beads.push({ geometry: ball(0.0205, 6, 4), matrix: at(p.x, p.y, p.z), color: i % 4 ? GOLD : '#d3204a' }); }); put('neck', [...as('cloth', { geometry: tube(rope, () => 0.0125, 4, true), color: '#a3122a' }), ...as('brass', ...beads)]);
  const low = head.neck[22], bellAt = joint('neck', [low[0], low[1] - 0.008, low[2] + 0.012], 'bell'), prof = [[0.0, 0.0], [0.018, -0.004], [0.024, -0.02], [0.046, -0.035], [0.058, -0.065], [0.064, -0.10], [0.078, -0.128], [0.082, -0.137], [0.074, -0.139]].map(([x, y]) => new THREE.Vector2(x, y)); bellAt.add(finished(as('brass', { geometry: new THREE.LatheGeometry(prof.reverse(), 18), color: '#e2a436' }, { geometry: new THREE.TorusGeometry(0.013, 0.005, 6, 12), matrix: at(0, 0.008, 0), color: GOLD }, { geometry: new THREE.TorusGeometry(0.066, 0.0035, 5, 22), matrix: at(0, -0.10, 0, Math.PI / 2), color: '#ffd27a' }, { geometry: ball(0.017), matrix: at(0, -0.142, 0), color: '#c98a28' }), { casts: false }));
  // Bells along the hem of the cloth; every third a small tassel.
  for (const s of [1, -1]) { const b = s > 0 ? 'flapL' : 'flapR', list = [], soft = []; head.hem.filter((p) => p[0] * s > 0).forEach((p, i) => { if (i % 2) return; const q = local(b, [p[0] + s * 0.004, p[1] - 0.012, p[2]]); list.push({ geometry: bell(0.0185), matrix: at(q.x, q.y - 0.012, q.z), color: '#ffc95a' }); }); put(b, [...as('brass', ...list), ...as('silk', ...soft)], { casts: false }); }
  void UP; return fuse(hathi.place);
}
