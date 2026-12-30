/**
 * The old round well on top of the hill ("Jack and Jill"): three courses of
 * rough stones with moss in the joints, a rim that generations of arms have
 * worn, a dark wet shaft, and water in it that stands high after the rains;
 * two old posts with a beam, and on it an iron wheel over which the rope runs.
 *
 * `turn(a)` turns the wheel, `rope(down, hand)` lays the rope: from the wheel down
 * to `down` (the pail's handle, or into the water) and on its other side to
 * `hand`. `DROPS` (panghat-land.js) makes rings on the water.
 */
import { groundMap } from '../scene/ground-material.js';
import { as, finished } from './finish-kit.js';
import { place, rod } from './terrain.js';
import { LEAN, DULL, masonry, rockStuff, stone, watered } from './panghat-land.js';
import { TAU, TOP, U, V, WELL, clamp01, land, mix, quiet, smooth, some } from './panghat-stuff.js';

/** The wheel: its middle and how big; the rope hangs from its right side, straight over the middle of the water. */
export const WHEEL = { x: WELL.x - 0.125, y: TOP + 1.52, z: WELL.z, r: 0.125 };
/** The water, and the top of the rim. */
export const RIM = TOP + WELL.rim, LEVEL = RIM - WELL.water;

function walls() {
  const list = [], { x: X, z: Z, inner, outer } = WELL, bend = (r0, y0, a0) => (v) => { const a = a0 + v.x / r0, r = r0 + v.z; v.set(X + Math.sin(a) * r, y0 + v.y, Z + Math.cos(a) * r); };
  // Outside, three courses; the joints of one never over the joints of the next.
  let y = TOP - 0.06; [0.185, 0.175, 0.165].forEach((h, row) => { let a = row * 0.23 + 0.1; const N = [13, 14, 13][row], wide = Array.from({ length: N }, (_, i) => 0.72 + 0.56 * some(i, row + 3)), all = wide.reduce((p, q) => p + q, 0); wide.forEach((w, i) => {
    const arc = (w / all) * TAU, own = some(i, row + 11), r = outer - 0.085 + 0.024 * (own - 0.5), long = arc * outer - 0.014, high = h * (0.94 + 0.05 * own); const mid = a + arc / 2, y0 = y + h / 2, low = y0 - h / 2, sunk = 0.72 + 0.36 * some(i, row + 21);
    list.push({ geometry: stone(long * 1.04, high * 1.03, 0.2, row * 40 + i + 5, { soft: 6.5, rough: 0.085, cuts: [4, 3, 1], open: 'b' }), tone: Math.floor(some(i, row + 31) * 7), light: sunk, moss: 0.2 + 0.36 * some(i, row + 41) + (row ? 0 : 0.2), put: bend(r, y0, mid), ao: (v, n) => { const d = Math.hypot(v.x - X, v.z - Z); return mix(0.3, 1, smooth((d - (outer - 0.045)) / 0.05)) * mix(0.55, 1, smooth((v.y - TOP) / 0.13)) * mix(0.8, 1, smooth((v.y - low) / 0.03)); } }); a += arc; }); y += h; });
  // The rim: broad flat stones, hollow where arms and buckets have rested, lowest on the side from which one looks in.
  { let a = 0.35; const N = 10, wide = Array.from({ length: N }, (_, i) => 0.8 + 0.4 * some(i, 51)), all = wide.reduce((p, q) => p + q, 0), h = 0.125, y0 = RIM - h / 2; wide.forEach((w, i) => { const arc = (w / all) * TAU, r = (inner + outer) / 2 + 0.012, mid = a + arc / 2, wear = 0.03 * smooth(Math.cos(mid) * 1.4), put = bend(r, y0 + 0.012 * (some(i, 53) - 0.5) - wear, mid), deep = outer - inner + 0.075; list.push({ geometry: stone(arc * r * 1.005 - 0.006, h, deep, i + 151, { soft: 6, rough: 0.055, cuts: [6, 2, 5] }), tone: Math.floor(some(i, 54) * 7), light: 1.16 + 0.14 * (some(i, 55) - 0.5), moss: 0.12 + 0.24 * some(i, 56), wet: i === 0 || i === 9 ? 0.34 : 0.06, put: (v) => { v.y -= v.y > 0 ? 0.018 * (1 - (v.x / (arc * r * 0.5)) ** 2) : 0; put(v); }, ao: (v) => { const d = Math.hypot(v.x - X, v.z - Z); return mix(0.62, 1, smooth((v.y - RIM + 0.12) / 0.07)) * mix(0.72, 1, smooth((d - inner + 0.02) / 0.06)); } }); a += arc; }); }
  // The shaft: the same stones from within, wet and green, darker the deeper.
  for (let row = 0; row < 2; row += 1) { const N = 12, h = 0.16, y0 = RIM - 0.17 - row * h; for (let i = 0; i < N; i += 1) { const arc = TAU / N, a = (i + (row % 2) / 2) * arc, r = inner - 0.012 + 0.014 * some(i, row + 61), R = r + 0.06; list.push({ geometry: stone(arc * R - 0.004, h * 0.98, 0.12, row * 20 + i + 201, { soft: 6, rough: 0.09, cuts: [3, 2, 1], open: 'b' }), tone: Math.floor(some(i, row + 71) * 7), moss: 0.5 + 0.4 * some(i, row + 81), wet: 0.8, light: [0.62, 0.36, 0.22, 0.12][row], put: (v) => { const q = a - v.x / R, d = R - v.z; v.set(X + Math.sin(q) * d, y0 + v.y, Z + Math.cos(q) * d); } }); } }
  const mesh = quiet(new THREE.Mesh(masonry(list), rockStuff()), true); mesh.frustumCulled = false;
  // Behind the joints it is dark: earth and moss.
  const g = new THREE.CylinderGeometry(outer - 0.05, outer - 0.03, WELL.rim - 0.12, 40, 1, true), inside = new THREE.CylinderGeometry(inner + 0.05, inner + 0.05, 1.0, 40, 1, true), dark = new THREE.MeshLambertMaterial({ color: '#1d1c10' }), deep = new THREE.MeshLambertMaterial({ color: '#0b0d08', side: THREE.BackSide });
  const back = quiet(new THREE.Mesh(g, dark), false, true), shaft = quiet(new THREE.Mesh(inside, deep)); back.position.set(X, TOP + WELL.rim / 2 - 0.09, Z); shaft.position.set(X, RIM - 0.55, Z); return [mesh, back, shaft];
}

/** Old timber: a photograph of a weathered plank, round and along each piece. */
function timber() {
  const at = [], normal = [], uv = [], paint = [], index = [], piece = (points, r0, r1, seed, steps = 7, ends = true) => {
    const line = new THREE.CatmullRomCurve3(points), long = line.getLength(), p = V(0, 0, 0), t = V(0, 0, 0), side = V(0, 0, 0), up = V(0, 0, 0), n = V(0, 0, 0), N = 11, b0 = at.length / 3;
    for (let i = 0; i <= steps; i += 1) { const k = i / steps; line.getPoint(k, p); line.getTangent(k, t); side.set(0.2, 0.1, 0.97).cross(t).normalize(); up.crossVectors(t, side); for (let j = 0; j <= N; j += 1) { const a = (j / N) * TAU, r = mix(r0, r1, k) * (1 + 0.07 * Math.sin(a * 2 + seed) + 0.06 * Math.sin(a * 5 + seed * 3 + k * 4)); n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); at.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); normal.push(n.x, n.y, n.z); uv.push((j / N) * 0.86 + seed * 0.37, (k * long) / 1.15 + seed * 0.61); const low = mix(0.5, 1.12, smooth((p.y + n.y * r - TOP) / 0.3)); paint.push(low, low, low); } }
    for (let i = 0; i < steps; i += 1) for (let j = 0; j < N; j += 1) { const a = b0 + i * (N + 1) + j, b = a + N + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
    if (ends) for (const k of [0, 1]) { const c = at.length / 3, ring = b0 + k * steps * (N + 1); line.getPoint(k, p); line.getTangent(k, t).multiplyScalar(k ? 1 : -1); at.push(p.x + t.x * 0.01, p.y + t.y * 0.01, p.z + t.z * 0.01); normal.push(t.x, t.y, t.z); uv.push(0.3, 0.2); paint.push(0.8, 0.75, 0.68); for (let j = 0; j <= N; j += 1) { const q = ring + j; at.push(at[q * 3], at[q * 3 + 1], at[q * 3 + 2]); normal.push(t.x, t.y, t.z); uv.push(0.3 + 0.1 * Math.cos((j / N) * TAU), 0.2 + 0.02 * Math.sin((j / N) * TAU)); paint.push(0.95, 0.88, 0.78); if (j) index.push(...(k ? [c, c + j, c + j + 1] : [c, c + j + 1, c + j])); } }
  };
  const { x: X, z: Z } = WELL, wide = 0.92, beam = TOP + 1.76; for (const s of [-1, 1]) { const x = X + s * wide, y0 = land(x, Z) - 0.15; piece([V(x + s * 0.03, y0, Z + 0.01), V(x - s * 0.015, y0 + 0.7, Z - 0.02), V(x + s * 0.012, y0 + 1.35, Z + 0.015), V(x, beam - 0.03, Z)], 0.068, 0.056, s + 2, 8); /* its fork */ piece([V(x, beam - 0.24, Z), V(x + s * 0.07, beam - 0.06, Z + 0.02), V(x + s * 0.12, beam + 0.14, Z + 0.015)], 0.042, 0.03, s + 5, 3); piece([V(x, beam - 0.24, Z), V(x - s * 0.06, beam - 0.05, Z + 0.05), V(x - s * 0.075, beam + 0.13, Z + 0.07)], 0.04, 0.026, s + 8, 3); }
  piece([V(X - wide - 0.3, beam + 0.012, Z + 0.005), V(X - 0.4, beam + 0.03, Z), V(X + 0.35, beam + 0.012, Z + 0.01), V(X + wide + 0.27, beam + 0.03, Z)], 0.062, 0.05, 11, 9);
  const g = new THREE.BufferGeometry(); for (const [k, l, n] of [['position', at, 3], ['normal', normal, 3], ['uv', uv, 2], ['color', paint, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); g.setIndex(index);
  const map = groundMap('panghat_wood.jpg', 1, THREE.SRGBColorSpace), m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.9, metalness: 0, color: '#fff2e0' });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nfloat grain(vec2 p) { return dot(texture2D(map, p).rgb, vec3(0.333)); }').replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= 0.95;').replace('#include <normal_fragment_maps>', LEAN('vMapUv', 'vec2(grain(vMapUv - vec2(0.004, 0.0)) - grain(vMapUv + vec2(0.004, 0.0)), 0.35 * (grain(vMapUv - vec2(0.0, 0.004)) - grain(vMapUv + vec2(0.0, 0.004)))) * 3.4')).replace('#include <lights_fragment_end>', DULL(0.25)); };
  m.customProgramCacheKey = () => 'panghat-timber'; const mesh = quiet(new THREE.Mesh(g, m), true, true); mesh.frustumCulled = false; return mesh;
}

/** The iron wheel with five spokes and a groove for the rope; and the strap it hangs in. */
function wheel() {
  const iron = '#5b4c44', rust = '#7a4a34', { r } = WHEEL, profile = [], P = (a, b) => new THREE.Vector2(a, b); for (const [a, b] of [[r + 0.018, -0.028], [r + 0.02, -0.019], [r - 0.004, -0.007], [r - 0.004, 0.007], [r + 0.02, 0.019], [r + 0.018, 0.028], [r - 0.022, 0.026], [r - 0.028, 0], [r - 0.022, -0.026], [r + 0.018, -0.028]]) profile.push(P(a, b));
  const lathe = new THREE.LatheGeometry(profile, 34), flat = place(0, 0, 0, { rx: Math.PI / 2 }), parts = [{ geometry: lathe, matrix: flat, color: iron, shade: [0.8, 1.1] }, { geometry: new THREE.CylinderGeometry(0.026, 0.026, 0.075, 12), matrix: flat, color: rust }]; for (let i = 0; i < 5; i += 1) { const a = (i / 5) * TAU; parts.push(rod([Math.cos(a) * 0.018, Math.sin(a) * 0.018, 0], [Math.cos(a) * (r - 0.018), Math.sin(a) * (r - 0.018), 0], 0.0095, iron, 7)); }
  const turning = finished(as('steel', ...parts), { casts: true, takes: true }), top = 0.24, strap = finished(as('steel', ...[-1, 1].flatMap((s) => [rod([0, -0.02, s * 0.046], [0, top, s * 0.046], 0.0095, rust, 6)]), rod([0, 0, -0.055], [0, 0, 0.055], 0.011, iron, 8), rod([0, top, -0.05], [0, top, 0.05], 0.012, rust, 6), { geometry: new THREE.TorusGeometry(0.072, 0.012, 6, 18), matrix: place(0, top + 0.012, 0, { ry: Math.PI / 2 }), color: rust }), { casts: true });
  const g = new THREE.Group(); g.add(turning, strap); g.position.set(WHEEL.x, WHEEL.y, WHEEL.z); return { g, turning };
}

/** A rope: a tube of three twisted strands through any points, laid new when it moves. */
export class Rope {
  constructor(set, { steps = 26, across = 7, r = 0.0135 } = {}) {
    this.steps = steps; this.across = across; this.r = r; const n = (steps + 1) * (across + 1), g = this.g = new THREE.BufferGeometry(), index = []; for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s)); for (let i = 0; i < steps; i += 1) for (let j = 0; j < across; j += 1) { const a = i * (across + 1) + j, b = a + across + 1; index.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(index);
    const m = new THREE.MeshStandardMaterial({ color: '#b08d5c', roughness: 0.95 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRope;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRope = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRope;').replace('#include <color_fragment>', '#include <color_fragment>\n  float tw = vRope.x * 18.85 + vRope.y * 130.0, st = 0.5 + 0.5 * sin(tw), clear = clamp(1.6 - fwidth(tw) * 0.5, 0.0, 1.0), hair = fract(sin(floor(tw * 7.0) * 12.9 + floor(vRope.x * 24.0) * 78.2) * 43758.5); diffuseColor.rgb *= mix(0.8, mix(0.32, 1.12, pow(st, 0.6)) * (0.82 + 0.3 * hair), clear);').replace('#include <lights_fragment_end>', DULL(0.05)); }; m.customProgramCacheKey = () => 'panghat-rope';
    this.mesh = quiet(new THREE.Mesh(g, m), true, true); this.mesh.frustumCulled = false; set.add(this.mesh); this.a = V(0, 0, 0); this.b = V(0, 0, 0); this.c = V(0, 0, 0); this.d = V(0, 0, 0);
  }
  /** `points`: [x, y, z] in turn; the rope goes straight from one to the next, corners rounded by how many there are. `run`: how far it has run along itself. */
  lay(points, run = 0) {
    const { steps, across, r, a, b, c, d } = this, P = points.map((p) => V(...p)), far = [0]; for (let i = 1; i < P.length; i += 1) far.push(far[i - 1] + P[i].distanceTo(P[i - 1])); const all = far.at(-1), at = this.g.getAttribute('position'), n = this.g.getAttribute('normal'), uv = this.g.getAttribute('uv'); let k = 0;
    for (let i = 0; i <= steps; i += 1) { const s = (i / steps) * all; while (k < P.length - 2 && far[k + 1] < s) k += 1; const q = clamp01((s - far[k]) / Math.max(1e-5, far[k + 1] - far[k])); a.lerpVectors(P[k], P[k + 1], q); b.subVectors(P[k + 1], P[k]).normalize(); c.set(0.13, 0.05, 0.99).cross(b).normalize(); d.crossVectors(b, c); for (let j = 0; j <= across; j += 1) { const w = (j / across) * TAU, x = Math.cos(w), y = Math.sin(w), o = i * (across + 1) + j; at.setXYZ(o, a.x + (c.x * x + d.x * y) * r, a.y + (c.y * x + d.y * y) * r, a.z + (c.z * x + d.z * y) * r); n.setXYZ(o, c.x * x + d.x * y, c.y * x + d.y * y, c.z * x + d.z * y); uv.setXY(o, j / across, s - run); } }
    at.needsUpdate = n.needsUpdate = uv.needsUpdate = true;
  }
}

/** The water in the shaft. */
function pool(mirror) {
  const at = [0, 0, 0], uv = [0, 0], deep = [1], index = [], N = 40, R = 5; for (let j = 1; j <= R; j += 1) for (let i = 0; i <= N; i += 1) { const a = (i / N) * TAU, r = (j / R) * (WELL.inner + 0.03); at.push(Math.sin(a) * r, 0, Math.cos(a) * r); uv.push(Math.sin(a) * r, Math.cos(a) * r); deep.push(1); }
  for (let i = 0; i < N; i += 1) { index.push(0, 1 + i, 2 + i); for (let j = 0; j < R - 1; j += 1) { const a = 1 + j * (N + 1) + i, b = a + N + 1; index.push(a, b, a + 1, b, b + 1, a + 1); } }
  const g = new THREE.BufferGeometry(), room = at.map((v, i) => (i % 3 === 0 ? v + WELL.x : i % 3 === 1 ? LEVEL : v + WELL.z)); for (const [k, l, n] of [['position', room, 3], ['uv', uv, 2], ['deep', deep, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); g.setIndex(index);
  const mesh = quiet(new THREE.Mesh(g, watered(mirror, { ripple: 0.034, tile: 0.9, flow: [0.012, 0.02], murk: [0.01, 0.028, 0.026], thick: 9, spark: 1.5, rings: true, cool: 0.06 }))); mesh.frustumCulled = false; mesh.renderOrder = 1; return mesh;
}

export class Well {
  constructor(set, mirror) { const w = walls(); this.timber = timber(); this.wheel = wheel(); this.pool = pool(mirror); this.line = new Rope(set, { steps: 40 });
    // Its free end: a knot, and a short tail below it.
    const g = new THREE.LatheGeometry([[0, -0.066], [0.013, -0.064], [0.011, -0.034], [0.022, -0.022], [0.026, -0.004], [0.021, 0.012], [0.0135, 0.022]].map(([x, y]) => new THREE.Vector2(x, y)), 10), uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i += 1) uv.setY(i, uv.getY(i) * 0.1); this.knot = quiet(new THREE.Mesh(g, this.line.mesh.material), true);
    set.add(...w, this.timber, this.wheel.g, this.pool, this.knot); this.drawn = [...w, this.timber, this.wheel.g, this.line.mesh]; }
  turn(a) { this.wheel.turning.rotation.z = a; }
  /** The rope: up from `down`, over the wheel, and to `hands` (points in turn; without them it is tied to the post). */
  rope(down, hands, run = 0) {
    const { x, y, z, r } = WHEEL, over = []; for (let i = 0; i <= 8; i += 1) { const a = (i / 8) * Math.PI; over.push([x + Math.cos(a) * (r + 0.008), y + Math.sin(a) * (r + 0.008), z]); }
    this.line.lay([down, ...over, ...hands], run); this.knot.position.set(...down);
  }
}
