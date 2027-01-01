/**
 * The net of "The Lion and the Mouse" (vanraj.js): soft thick rope of natural fibre with real knots, that falls out of the tree, lies over the lion with
 * its own weight, and at last slides off him. Nobody is seen who threw it.
 *
 * HOW IT FALLS is reckoned once, before the first picture: ropes that cannot be longer than they are, pulled down by their weight, stopped by his body and by
 * the rock (`reckon`). The moments are written down, so the net is where it is at every second of a step: a pause holds it, Back and Next find it again.
 * It lies on him as he lay then; when he lifts his head or pulls, what lies on him goes with him (`carry`).
 *
 * HIS FACE IS ALWAYS FREE: no rope can lie before it; the meshes open round it.
 *
 * THREE CORDS hold the front of the net down on the rock (`CORDS`). They are what the mouse gnaws through: a cord grows thin, its fibres stand out, it springs
 * apart, both ends curl back, and the net opens there a little more each time.
 *
 * All places are in the clearing's own measure (metres), y up.
 */
import { ROCK, land, onRock } from './vanraj-place.js';
import { TAU, clamp01, mix, quiet, ramp, shape, smooth, solid, some, underLeaves } from './vanraj-stuff.js';

const V = (...a) => new THREE.Vector3(...a);
/** So many ropes each way, and how far a knot is from the next. */
const N = 13, GAP = 0.245, FPS = 45, THICK = 0.0155;
/** The three cords: from a knot high at his mane down to the rock; `at` is where the mouse stands to gnaw. */
export const CORDS = [[-0.86, -1.9, -0.06], [-0.66, -1.76, 0.0], [-0.44, -1.66, 0.05]].map(([x, z, out], n) => ({ at: [x, ROCK.top, z], top: [x + 0.47 - out, ROCK.top + 0.72 + 0.05 * (n - 1), z - 0.3], foot: [x - 0.03 + out, ROCK.top + 0.015, z + 0.17], bite: [x + 0.17 + 0.2 * out, ROCK.top + 0.29 - 0.02 * n, z + 0.02] }));

/** His body as round bones, for ropes to lie on: [a, b, thickness at a, at b] in the clearing. `s`: his state { at, yaw, pose }. */
export function bones(s, out = []) {
  const { at: [X, Z], yaw, pose: p } = s, c = Math.cos(yaw), n = Math.sin(yaw), w = (x, y, z) => [X + x * c + z * n, ROCK.top + y, Z - x * n + z * c], add = (a, b, ra, rb) => out.push([w(...a), w(...b), ra, rb]); out.length = 0;
  const [hx, hy, hz] = p.head, [cx, cy, cz] = p.chest, [bx, by, bz] = p.hip;
  add([hx, hy + 0.02, hz - 0.12], [hx, hy - 0.02, hz - 0.2], 0.53, 0.5); add([hx, hy - 0.2, hz - 0.1], [cx, cy, cz + 0.02], 0.4, 0.38); add([cx, cy, cz], [bx, by, bz], 0.36, 0.33); add([bx, by, bz], [bx, by, bz - 0.2], 0.32, 0.26);
  for (const [q, side] of [[p.fl, 1], [p.fr, -1]]) add([cx + 0.22 * side, cy - 0.16, cz + 0.12], [q[0], q[1] + 0.02, q[2] + 0.04], 0.17, 0.13); for (const [q, side] of [[p.hl, 1], [p.hr, -1]]) add([bx + 0.2 * side, by - 0.02, bz + 0.1], [q[0], q[1] + 0.02, q[2]], 0.24, 0.12);
  return out;
}
/** Where his face is and which way it looks. */
export const faceOf = (s) => { const { at: [X, Z], yaw, pose: p } = s, c = Math.cos(yaw), n = Math.sin(yaw), [x, y, z] = p.head, a = yaw + (p.turn?.[1] ?? 0); return { p: [X + x * c + z * n, ROCK.top + y - 0.06, Z - x * n + z * c], f: [Math.sin(a), 0, Math.cos(a)] }; };
const ground = (x, z) => mix(ROCK.top, land(x, z), ramp(0.98, 1.06, onRock(x, z)));

/**
 * Ropes under their own weight. `P`: where the knots are at first; `long`: seconds; `bodyAt(s)`: his state at second `s`; `open`: the meshes keep away from his face;
 * `pull(s, i, out)`: what else draws on a knot. Gives one list of places for every moment.
 */
function reckon(P, { long, bodyAt, open = true, pull = null, V0 = null, grip = 0.72 }) {
  const count = N * N, H = 1 / 90, steps = Math.round(long / H), every = 90 / FPS, X = Float64Array.from(P), O = Float64Array.from(X), frames = [], edges = [], body = [], extra = [0, 0, 0]; if (V0) for (let i = 0; i < count * 3; i += 1) O[i] = X[i] - V0[i] * H;
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const a = j * N + i; if (i < N - 1) edges.push([a, a + 1, GAP]); if (j < N - 1) edges.push([a, a + N, GAP]); }
  for (let step = 0; step <= steps; step += 1) {
    if (step % every === 0) frames.push(Float32Array.from(X)); const s = step * H, state = bodyAt(s), face = faceOf(state); bones(state, body);
    for (let k = 0; k < count; k += 1) { const i = k * 3; extra[0] = extra[1] = extra[2] = 0; pull?.(s, k, extra, X); for (let q = 0; q < 3; q += 1) { const v = (X[i + q] - O[i + q]) * 0.988; O[i + q] = X[i + q]; X[i + q] += v + ((q === 1 ? -9.4 : 0) + extra[q]) * H * H; } }
    for (let turn = 0; turn < 9; turn += 1) for (const [a, b, l] of edges) { const i = a * 3, j = b * 3, dx = X[j] - X[i], dy = X[j + 1] - X[i + 1], dz = X[j + 2] - X[i + 2], d = Math.hypot(dx, dy, dz); /* a rope can be slack, never longer than it is; and it does not fold up into nothing */ const want = d > l ? l : d < l * 0.42 ? l * 0.42 : 0; if (!want || d < 1e-6) continue; const m = ((d - want) / d) * 0.5; X[i] += dx * m; X[i + 1] += dy * m; X[i + 2] += dz * m; X[j] -= dx * m; X[j + 1] -= dy * m; X[j + 2] -= dz * m; }
    for (let k = 0; k < count; k += 1) {
      const i = k * 3; let hit = 0;
      for (const [a, b, ra, rb] of body) { const ax = X[i] - a[0], ay = X[i + 1] - a[1], az = X[i + 2] - a[2], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], q = clamp01((ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz || 1)), dx = ax - bx * q, dy = ay - by * q, dz = az - bz * q, d = Math.hypot(dx, dy, dz) || 1e-6, r = mix(ra, rb, q) + THICK; if (d < r) { const m = (r - d) / d; X[i] += dx * m; X[i + 1] += dy * m; X[i + 2] += dz * m; hit = grip; } }
      if (open) { const dx = X[i] - face.p[0], dy = X[i + 1] - face.p[1], dz = X[i + 2] - face.p[2], along = dx * face.f[0] + dz * face.f[2]; if (along > 0.02) { const sx = dx - face.f[0] * along, sz = dz - face.f[2] * along, d = Math.hypot(sx, dy, sz) || 1e-6, r = 0.4; if (d < r) { const m = ((r - d) / d) * 0.6; X[i] += sx * m; X[i + 1] += dy * m; X[i + 2] += sz * m; } } }
      const g = ground(X[i], X[i + 2]) + THICK; if (X[i + 1] < g) { X[i + 1] = g; hit = 0.6; } if (hit) for (let q = 0; q < 3; q += 1) O[i + q] = mix(O[i + q], X[i + q], hit);
    }
  }
  return frames;
}
/** The places at second `s` of what was written down. */
const moment = (frames, s, out) => { const q = clamp01(s / ((frames.length - 1) / FPS)) * (frames.length - 1), i = Math.min(frames.length - 2, Math.floor(q)), k = q - i, a = frames[i], b = frames[i + 1]; for (let n = 0; n < out.length; n += 1) out[n] = a[n] + (b[n] - a[n]) * k; return out; };

const ROPE = '{ /* three strands laid round each other, each of many fine fibres */ float turn_ = vWay.y * 25.0 + vWay.x * 3.0, strand = abs(sin(3.14159 * turn_)), hair_ = fract(sin(dot(floor(vec2(fract(turn_) * 9.0, vWay.y * 46.0 - vWay.x * 7.0)), vec2(12.9, 78.2))) * 43758.5); vec3 c = mix(vec3(0.27, 0.145, 0.05), vec3(0.80, 0.575, 0.30), smoothstep(0.02, 0.7, strand)); diffuseColor.rgb = c * (0.82 + 0.36 * hair_); }';

export class Net {
  /** `lies`: his state while the net falls and lies on him; `leaves(s)`: his state `s` seconds after he begins to come out. */
  constructor(on, { lies, leaves }) {
    const g = this.group = new THREE.Group(); on.add(g); this.lies = lies; const m = this.skin = underLeaves(new THREE.MeshLambertMaterial({ color: '#ffffff' }), { name: 'rope', head: 'attribute vec2 way;\nvarying vec2 vWay;', move: 'vWay = way;', more: ROPE, floor: 0.6 });
    this.reckonAll(leaves); this.P = new Float32Array(N * N * 3); this.makeRopes(g, m); this.makeKnots(g, m); this.makeCords(g, m); this.t = Array.from({ length: 8 }, () => V());
  }
  reckonAll(leaves) {
    /* It comes down half folded, its middle first, and opens on the way. */
    const { lies } = this, c = Math.cos(lies.yaw), n = Math.sin(lies.yaw), P = new Float32Array(N * N * 3), V0 = new Float32Array(N * N * 3), home = [-0.05, 0.3]; for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const k = (j * N + i) * 3, u = (i / (N - 1)) * 2 - 1, v = (j / (N - 1)) * 2 - 1, half = ((N - 1) * GAP) / 2, x = home[0] + u * half * (0.74 + 0.05 * Math.sin(v * 7)), z = home[1] - v * half * (0.74 + 0.05 * Math.sin(u * 6 + 1)); P[k] = lies.at[0] + x * c + z * n; P[k + 1] = ROCK.top + 2.75 + 0.2 * Math.sin(u * 5 + v * 2) + 0.14 * Math.sin(v * 8 - u * 3) + 0.42 * (u * u + v * v); P[k + 2] = lies.at[1] - x * n + z * c; V0[k] = (u * c - v * n) * 1.7; V0[k + 1] = -2.4; V0[k + 2] = (-u * n - v * c) * 1.7; }
    this.falls = reckon(P, { long: 2.6, bodyAt: () => lies, V0 }); this.rest = this.falls.at(-1);
    /* He comes out in front and the net slides off behind him, over his back, and lies in a heap. */
    const back = [-n, -c], opened = Float32Array.from(this.rest); this.opens(opened, 1); this.slides = reckon(opened, { long: 3, bodyAt: leaves, open: false, grip: 0.06, pull: (s, k, out, X) => { const f = smooth((s - 0.1) / 0.4) * (1 - smooth((s - 1.7) / 0.6)); if (X[k * 3 + 1] > ROCK.top + 0.08) { out[0] = back[0] * 13.5 * f; out[2] = back[1] * 13.5 * f; out[1] = 4.8 * f; } } });
    /* How much each knot goes with his head, and with his breast. */
    const head = faceOf(lies).p, b = lies.pose.chest, chest = [lies.at[0] + b[0] * c + b[2] * n, ROCK.top + b[1], lies.at[1] - b[0] * n + b[2] * c]; this.head = head; this.with = Array.from({ length: N * N }, (_, k) => { const [x, y, z] = this.rest.subarray(k * 3, k * 3 + 3), dh = Math.hypot(x - head[0], y - head[1], z - head[2]), dc = Math.hypot(x - chest[0], (y - chest[1]) * 0.8, z - chest[2]), free = ramp(ROCK.top + 0.04, ROCK.top + 0.3, y); return [ramp(0.95, 0.5, dh) * free, ramp(0.9, 0.35, dc) * free]; });
  }
  /** The net springs open at the front, on the side of the three cords. `k`: 0 to 1. */
  opens(P, k) { if (k <= 0) return; const [x, , z] = CORDS[1].at, hx = x + 0.3, hy = ROCK.top + 0.3, hz = z - 0.12; for (let i = 0; i < P.length; i += 3) { const dx = P[i] - hx, dy = P[i + 1] - hy, dz = P[i + 2] - hz, d = Math.hypot(dx, dy, dz) || 1e-6, w = Math.exp(-((d / 0.74) ** 2)) * k; P[i] += (dx / d) * 0.44 * w + 0.05 * w; P[i + 1] += Math.max(0, dy / d) * 0.4 * w + 0.12 * w; P[i + 2] += (dz / d) * 0.3 * w - 0.1 * w; P[i + 1] = Math.max(P[i + 1], ground(P[i], P[i + 2]) + THICK); } }

  makeRopes(g, m) {
    this.sides = 4; const { sides } = this, w = sides + 1, rings = (N - 1) * 2 + 1, lines = N * 2, count = lines * rings * w, way = new Float32Array(count * 2), I = []; for (let l = 0; l < lines; l += 1) for (let r = 0; r < rings; r += 1) for (let j = 0; j < w; j += 1) { const k = (l * rings + r) * w + j; way[k * 2] = j / sides; way[k * 2 + 1] = r * GAP * 0.5 + l * 0.31; if (r < rings - 1 && j < sides) I.push(k, k + w, k + w + 1, k, k + w + 1, k + 1); }
    this.rings = rings; const geo = this.ropes = shape(new Float32Array(count * 3), new Float32Array(count * 3), I, { way: [way, 2] }); for (const a of ['position', 'normal']) geo.getAttribute(a).setUsage(THREE.DynamicDrawUsage); this.mesh = solid(new THREE.Mesh(geo, m)); this.mesh.frustumCulled = false; g.add(this.mesh);
  }
  makeKnots(g, m) {
    const s = new THREE.SphereGeometry(1, 6, 4), p = s.getAttribute('position'), way = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = 1 + 0.16 * Math.sin(Math.atan2(z, x) * 2 + y * 3); p.setXYZ(i, x * r, y * r * 0.82, z * r); way[i * 2] = Math.atan2(z, x) / TAU; way[i * 2 + 1] = y * 0.03; } s.computeVertexNormals(); s.setAttribute('way', new THREE.BufferAttribute(way, 2)); this.knots = quiet(new THREE.InstancedMesh(s, m, N * N), true); this.knots.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.knots.frustumCulled = false; g.add(this.knots); this.M = new THREE.Matrix4(); this.Q = Array.from({ length: N * N }, (_, i) => new THREE.Quaternion().setFromEuler(new THREE.Euler(some(i, 1) * TAU, some(i, 2) * TAU, 0)));
  }
  /** Each cord is two halves with fibres at their ends; whole, the ends lie together. */
  makeCords(g, m) {
    this.cs = 9; this.cr = 23; this.fib = 9; const w = this.cs + 1, half = this.cr * w, one = half + this.fib * 3, count = CORDS.length * 2 * one, way = new Float32Array(count * 2), I = []; for (let h = 0; h < CORDS.length * 2; h += 1) { const at = h * one; for (let r = 0; r < this.cr; r += 1) for (let j = 0; j < w; j += 1) { const k = at + r * w + j; way[k * 2] = j / this.cs; way[k * 2 + 1] = (h % 2 ? 1 : -1) * (this.cr - 1 - r) * 0.0195 + h; if (r < this.cr - 1 && j < this.cs) I.push(k, k + w, k + w + 1, k, k + w + 1, k + 1); } for (let f = 0; f < this.fib; f += 1) { const k = at + half + f * 3; for (let q = 0; q < 3; q += 1) { way[(k + q) * 2] = 0.5; way[(k + q) * 2 + 1] = 0.02 * f + 0.025; } I.push(k, k + 1, k + 2, k, k + 2, k + 1); } }
    this.one = one; const geo = this.cords = shape(new Float32Array(count * 3), new Float32Array(count * 3), I, { way: [way, 2] }); for (const a of ['position', 'normal']) geo.getAttribute(a).setUsage(THREE.DynamicDrawUsage); this.cordMesh = solid(new THREE.Mesh(geo, m)); this.cordMesh.frustumCulled = false; g.add(this.cordMesh);
    // Crumbs of rope that fall while he gnaws.
    const c = new THREE.TetrahedronGeometry(0.009); c.setAttribute('way', new THREE.BufferAttribute(new Float32Array(c.getAttribute('position').count * 2).fill(0.3), 2)); this.crumbs = quiet(new THREE.InstancedMesh(c, m, 24), true); this.crumbs.frustumCulled = false; g.add(this.crumbs);
  }

  /**
   * `how`: { falls: seconds since it began to fall (or null), slides: seconds since he began to come out (or null), he: his state now, tremble: 0 to 1, clock,
   * clear: 0 to 1, how far the ropes go out of the way between the child's `eye` and his face; bites: for each cord { worn 0 to 1, since: seconds since it sprang apart (below 0: not yet) }, away: 0 to 1 it is taken away }.
   */
  show(how) {
    const { falls, slides, he, tremble = 0, clock = 0, bites = [], away = 0 } = how, on = falls !== null && falls > 0 && away < 0.999; this.group.visible = on; if (!on) return; const { P } = this, loose = bites.reduce((s, b) => s + (b.since > 0 ? smooth(b.since / 0.35) * (1 + 0.25 * Math.exp(-b.since * 5) * Math.cos(b.since * 19)) : 0), 0) / CORDS.length;
    if (slides !== null && slides > 0) moment(this.slides, slides, P); else { moment(this.falls, falls, P); if (loose > 0) this.opens(P, loose); if (falls > 0.4 && he) this.carry(P, he, smooth((falls - 0.4) / 0.35), loose); if (how.clear > 0) this.clear(P, he, how.clear, how.eye); }
    if (tremble > 0) for (let i = 0; i < P.length; i += 3) { const d = 0.012 * tremble * ramp(ROCK.top + 0.03, ROCK.top + 0.25, P[i + 1]); P[i] += d * Math.sin(clock * 47 + i); P[i + 1] += d * Math.sin(clock * 53 + i * 1.7); }
    for (const b of bites) if (b.since > 0 && b.since < 0.5 && !(slides > 0)) { const jolt = 0.03 * Math.exp(-b.since * 8) * Math.sin(b.since * 42); for (let i = 1; i < P.length; i += 3) P[i] += jolt * ramp(ROCK.top + 0.03, ROCK.top + 0.4, P[i]); }
    if (away > 0) for (let i = 0; i < P.length; i += 3) P[i + 1] -= 0.5 * smooth(away);
    this.lay(); this.layCords(bites, slides, falls, clock);
  }
  /** What lies on him goes with him. */
  carry(P, he, k, loose) {
    const now = faceOf(he), a = now.p, h = this.head, turn = Math.atan2(now.f[0], now.f[2]) - (this.turn0 ??= (() => { const f = faceOf(this.lies).f; return Math.atan2(f[0], f[2]); })()), c = Math.cos(turn), n = Math.sin(turn), b0 = this.lies.pose.chest, b1 = he.pose.chest, up = b1[1] - b0[1], fro = b1[2] - b0[2], fx = Math.sin(he.yaw) * fro, fz = Math.cos(he.yaw) * fro, breath = 0.008 * (he.pose.breath ?? 0);
    for (let i = 0, q = 0; i < P.length; i += 3, q += 1) { const [wh, wc] = this.with[q], x = P[i], y = P[i + 1], z = P[i + 2], dx = x - h[0], dz = z - h[2], w = wh * k, v = wc * k * (1 - wh); P[i] = x + (a[0] + dx * c + dz * n - x) * w + fx * v; P[i + 1] = y + (a[1] - h[1]) * w + (up + breath) * v; P[i + 2] = z + (a[2] - dx * n + dz * c - z) * w + fz * v; } void loose;
  }
  /** When he turns his head to the side and roars, no rope hangs between the child and his cheek: what does goes back over his mane. `eye`: from where the child looks. */
  clear(P, he, k, eye) {
    const { p, f } = faceOf(he), e = -(he.pose.turn?.[0] ?? 0), c = Math.cos(e), m = [p[0] + f[0] * 0.3 * c, p[1] + 0.3 * Math.sin(e) - 0.02, p[2] + f[2] * 0.3 * c], d = m.map((v, i) => v - eye[i]), far = Math.hypot(...d), R = 0.56; d.forEach((v, i) => { d[i] = v / far; }); const l = Math.hypot(d[0], d[2]), rx = -d[2] / l, rz = d[0] / l;
    for (let i = 0; i < P.length; i += 3) { const x = P[i] - eye[0], y = P[i + 1] - eye[1], z = P[i + 2] - eye[2], along = x * d[0] + y * d[1] + z * d[2], ox = x - d[0] * along, oy = y - d[1] * along, oz = z - d[2] * along, side = ox * rx + oz * rz, up = oy > 0 ? oy * 0.8 : oy * 0.7, want = Math.sqrt(Math.max(0, R * R - up * up)); if (side >= want) continue; const go = (want - side) * k * ramp(-0.16, 0.08, side) * ramp(far + 0.42, far + 0.12, along) * ramp(ROCK.top + 0.05, ROCK.top + 0.35, P[i + 1]); P[i] += rx * go - d[0] * go * 0.25; P[i + 2] += rz * go - d[2] * go * 0.25; }
  }
  /** Tubes through the knots, soft in their bends. */
  lay() {
    const { P, rings, sides, knots, M, Q } = this, pos = this.ropes.getAttribute('position').array, nor = this.ropes.getAttribute('normal').array, w = sides + 1; let k = 0;
    for (let l = 0; l < N * 2; l += 1) { const at = (i) => (l < N ? l * N + clampI(i) : clampI(i) * N + (l - N)) * 3; for (let r = 0; r < rings; r += 1) {
      const i = r >> 1, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); let x, y, z, tx, ty, tz; if (r % 2) { x = (9 * (P[b] + P[c]) - P[a] - P[d]) / 16; y = (9 * (P[b + 1] + P[c + 1]) - P[a + 1] - P[d + 1]) / 16; z = (9 * (P[b + 2] + P[c + 2]) - P[a + 2] - P[d + 2]) / 16; tx = P[c] - P[b]; ty = P[c + 1] - P[b + 1]; tz = P[c + 2] - P[b + 2]; } else { x = P[b]; y = P[b + 1]; z = P[b + 2]; tx = P[c] - P[a]; ty = P[c + 1] - P[a + 1]; tz = P[c + 2] - P[a + 2]; }
      k = ring(pos, nor, k, x, y, z, tx, ty, tz, THICK, sides, w); } }
    for (const a of ['position', 'normal']) this.ropes.getAttribute(a).needsUpdate = true;
    const S = this.t[7]; for (let i = 0; i < N * N; i += 1) { const s = 0.027 * (0.88 + 0.26 * some(i, 3)); M.compose(this.t[6].set(P[i * 3], P[i * 3 + 1] + 0.004, P[i * 3 + 2]), Q[i], S.set(s, s, s)); knots.setMatrixAt(i, M); } knots.instanceMatrix.needsUpdate = true;
  }
  layCords(bites, slides, falls, clock) {
    const pos = this.cords.getAttribute('position').array, nor = this.cords.getAttribute('normal').array, { cs, cr, fib, one } = this, w = cs + 1, gone = slides > 0 ? smooth(slides / 0.5) : 0, taut = smooth((falls - 1.1) / 0.5), R = 0.0225; this.cordMesh.visible = taut > 0.01 && gone < 0.99; let crumb = 0; const { M } = this; if (this.cordMesh.visible) CORDS.forEach((cord, n) => {
      const { worn = 0, since = -1, jolt = 0 } = bites[n] ?? {}, cut = since > 0 ? smooth(since / 0.28) * (1 + 0.3 * Math.exp(-since * 4.5) * Math.cos(since * 17)) : 0, top = cord.top, foot = cord.foot, mid = [cord.bite[0] + 0.02 * jolt, cord.bite[1] + 0.028 * jolt, cord.bite[2]];
      for (let h = 0; h < 2; h += 1) {
        // From where it is tied to where it is gnawed; cut, it curls back on itself.
        const from = h ? foot : top, base = (n * 2 + h) * one; let x = from[0], y = from[1], z = from[2]; const dx = mid[0] - x, dy = mid[1] - y, dz = mid[2] - z, long = Math.hypot(dx, dy, dz), ux = dx / long, uy = dy / long, uz = dz / long, flat = Math.hypot(ux, uz) || 1, ax = ux / flat, az = uz / flat; let tilt = Math.asin(uy); const step = long / (cr - 1); let k = base * w * 0 + base * 3;
        for (let r = 0; r < cr; r += 1) {
          const s = r / (cr - 1), thin = 1 - 0.8 * worn * Math.exp(-(((1 - s) / 0.17) ** 2)) - 0.25 * (cut > 0 ? Math.exp(-(((1 - s) / 0.1) ** 2)) : 0), hangs = h ? 0 : smooth((since - 0.3) / 0.55) * (1 + 0.25 * Math.exp(-Math.max(0, since - 0.6) * 4) * Math.sin(since * 9)), a = mix(tilt + cut * (h ? 2.9 : 2.3) * s * s, -1.42 + 1.1 * s ** 3, hangs), tx = Math.cos(a) * ax, ty = Math.sin(a), tz = Math.cos(a) * az; if (r) { x += tx * step; y += ty * step; z += tz * step; } k = ring(pos, nor, k, x, Math.max(y, ROCK.top + 0.015), z, tx, ty, tz, R * thin * taut * (1 - gone), cs, w, (h ? 1 : -1) * (cr - 1 - r) * 0.0195 + n * 2 + h);
          if (r === cr - 1) for (let f = 0; f < fib; f += 1) { const b = (f / fib) * TAU + n, l = (0.03 + 0.055 * some(f, n + h * 3)) * Math.max(worn * 0.85, Math.min(1, cut)) * (1 - gone), e = 0.6 + 0.8 * some(f, n + 7), px = -az * Math.cos(b), pz = ax * Math.cos(b), py = Math.sin(b), rr = R * 0.5; const F = [[x + px * rr, y + py * rr, z + pz * rr], [x + px * rr * 0.4 + 0.004, y + py * rr * 0.4 + 0.004, z + pz * rr * 0.4], [x + px * (rr + l * e) + tx * l * (cut > 0 ? 1 : 0.25), y + py * (rr + l * e) + ty * l * (cut > 0 ? 1 : 0.25), z + pz * (rr + l * e) + tz * l * (cut > 0 ? 1 : 0.25)]]; for (const q of F) { pos[k] = q[0]; pos[k + 1] = q[1]; pos[k + 2] = q[2]; nor[k] = 0; nor[k + 1] = 0.7; nor[k + 2] = 0.7; k += 3; } }
        } }
      // Crumbs: eight for each cord, one after the other while it is gnawed.
      for (let i = 0; i < 8; i += 1) { const life = 0.55, q = ((clock * 1.9 + i * 0.37) % 1), lives = worn > 0.02 && (since < 0) ? 1 : since > 0 && since < life ? 1 : 0, s = lives * (1 - q), a = i * 2.4 + n; M.makeRotationFromEuler(this.E ??= new THREE.Euler()); M.setPosition(mid[0] + Math.cos(a) * 0.07 * q, Math.max(ROCK.top + 0.01, mid[1] + 0.05 * q - 0.42 * q * q), mid[2] + 0.02 + Math.abs(Math.sin(a)) * 0.07 * q); M.scale(this.t[5].setScalar(Math.max(1e-4, s))); this.crumbs.setMatrixAt(crumb, M); crumb += 1; }
    }); else for (let i = 0; i < 24; i += 1) { M.makeScale(1e-4, 1e-4, 1e-4); this.crumbs.setMatrixAt(i, M); }
    this.crumbs.instanceMatrix.needsUpdate = true; for (const a of ['position', 'normal']) this.cords.getAttribute(a).needsUpdate = true;
  }
  dispose() { this.knots.dispose(); this.crumbs.dispose(); }
}
const clampI = (i) => (i < 0 ? 0 : i > N - 1 ? N - 1 : i);
/** One ring of a tube. */
function ring(pos, nor, k, x, y, z, tx, ty, tz, r, sides, w, lay = null) {
  const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; let sx, sy, sz; if (Math.abs(ty) < 0.8) { const q = Math.hypot(tz, tx) || 1; sx = tz / q; sy = 0; sz = -tx / q; } else { const q = Math.hypot(ty, tz) || 1; sx = 0; sy = tz / q; sz = -ty / q; } const ux = ty * sz - tz * sy, uy = tz * sx - tx * sz, uz = tx * sy - ty * sx;
  for (let j = 0; j < w; j += 1) { const a = (j / sides) * TAU, c = Math.cos(a), s = Math.sin(a), nx = sx * c + ux * s, ny = sy * c + uy * s, nz = sz * c + uz * s, q = lay === null ? r : r * (0.86 + 0.24 * Math.abs(Math.sin(Math.PI * (lay * 25 + (j / sides) * 3)))); pos[k] = x + nx * q; pos[k + 1] = y + ny * q; pos[k + 2] = z + nz * q; nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz; k += 3; } return k;
}
