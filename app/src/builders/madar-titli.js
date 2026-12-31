/**
 * The butterfly of "How a butterfly grows" (madar.js): a plain tiger, the calm amber butterfly of every Indian garden.
 *
 * THE PICTURE on its wings is not a painting but distances (`distances`): how far a place is from the edge, from the nearest vein, from a white dot. The
 * shader draws the edges out of them, so they are clean however near one looks. The low sun comes through the thin skin; the veins stay dark.
 *
 * THE SHAPE of each wing is a small net worked out anew for every picture: `angles` says how far the wing is lifted at its root and, later and later, at its
 * tip and its hind edge. So the tip bends and lags as in life, and no wing is ever a card. Its body looks along +y, its back is +z; `turned` lays it so that
 * it looks along +z and its back is up. How it flies: madar-udaan.js.
 *
 * Fresh out of its case (`fill` 0) its wings are small, thick, soft and crumpled, and hang; they fill slowly until they are smooth and wide (`fill` 1). Registers nothing.
 */
import { clamp01, mix, pipe, shady, smooth, some, Heap, V } from './madar-stuff.js';

export const SPAN = 0.54; const SIDE = 384, LOW = { fore: [-0.01, -0.1], hind: [-0.01, -0.40] };
/** The outline of each wing from its root round and back: x out from the body, y towards the head; and the ends of its veins, between which the edge is a little hollow. */
const FORE = { edge: [[0, 0.03], [0.045, 0.072], [0.12, 0.128], [0.23, 0.208], [0.33, 0.274], [0.405, 0.314], [0.448, 0.320], [0.474, 0.302]], ends: [[0.484, 0.27], [0.477, 0.225], [0.457, 0.165], [0.438, 0.105], [0.425, 0.045], [0.408, -0.01]], back: [[0.36, -0.040], [0.24, -0.044], [0.12, -0.03], [0, -0.012]] };
const HIND = { edge: [[0, 0.002], [0.1, 0.024], [0.2, 0.028], [0.285, 0.0]], ends: [[0.345, -0.055], [0.368, -0.12], [0.356, -0.19], [0.317, -0.252], [0.256, -0.298], [0.184, -0.322]], back: [[0.122, -0.312], [0.085, -0.26], [0.055, -0.18], [0.025, -0.09], [0, -0.03]] };
const FORE_VEINS = [[[0, 0.02], [0.12, 0.1], [0.24, 0.186], [0.34, 0.252], [0.43, 0.298], [0.472, 0.303]], [[0.225, 0.176], [0.245, 0.156], [0.24, 0.12], [0.225, 0.085]], [[0.245, 0.16], [0.36, 0.225], [0.484, 0.27]], [[0.245, 0.155], [0.36, 0.195], [0.477, 0.225]], [[0.24, 0.12], [0.35, 0.15], [0.457, 0.165]], [[0.225, 0.085], [0.34, 0.105], [0.438, 0.105]], [[0, 0.012], [0.12, 0.045], [0.225, 0.085]], [[0.19, 0.072], [0.31, 0.06], [0.425, 0.045]], [[0.13, 0.048], [0.28, 0.02], [0.408, -0.01]]];
const HIND_VEINS = [[[0, 0], [0.13, 0.004], [0.25, -0.02], [0.345, -0.055]], [[0.05, -0.01], [0.16, -0.025], [0.27, -0.07], [0.368, -0.12]], [[0, -0.01], [0.1, -0.05], [0.17, -0.09]], [[0.11, -0.052], [0.24, -0.12], [0.356, -0.19]], [[0.17, -0.09], [0.25, -0.165], [0.317, -0.252]], [[0.17, -0.09], [0.215, -0.19], [0.256, -0.298]], [[0.12, -0.075], [0.155, -0.2], [0.184, -0.322]], [[0, -0.018], [0.06, -0.11], [0.105, -0.23], [0.122, -0.312]]];

const curve = (list, n) => new THREE.CatmullRomCurve3(list.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(n).map((p) => [p.x, p.y]);
/** The real edge: at the end of each vein a small point, a hollow between. */
const outline = ({ edge, ends, back }) => { const rim = ends.flatMap((p, i) => { const q = ends[i + 1]; if (!q) return [p]; const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], l = Math.hypot(...m); return [p, [m[0] * (1 - 0.0075 / l), m[1] * (1 - 0.0075 / l)]]; }); return curve([...edge, ...rim, ...back], 190); };
/** White dots [x, y, r]: small ones between the ends of the veins, and the white band across the dark corner of the forewing. */
function spots({ ends, edge }, hind) {
  const list = [], all = hind ? ends : [edge.at(-2), ...ends]; for (let i = 0; i < all.length - 1; i += 1) { const x = (all[i][0] + all[i + 1][0]) / 2, y = (all[i][1] + all[i + 1][1]) / 2, l = Math.hypot(x, y), deep = hind ? 0.0125 : 0.0115; for (const o of [-0.011, 0.011]) { const dx = all[i + 1][0] - all[i][0], dy = all[i + 1][1] - all[i][1], q = Math.hypot(dx, dy); list.push([x * (1 - deep / l) + (dx / q) * o, y * (1 - deep / l) + (dy / q) * o, 0.0042]); } }
  if (!hind) list.push([0.322, 0.243, 0.0125], [0.350, 0.222, 0.0175], [0.366, 0.186, 0.0185], [0.366, 0.148, 0.013], [0.392, 0.262, 0.0085], [0.418, 0.238, 0.009]); return list;
}
const EYES = { fore: [], hind: [[0.150, -0.066, 0.0085], [0.186, -0.092, 0.0095], [0.158, -0.108, 0.008]] };

let sheet = null;
/** The sheet of distances: the forewing in its left half, the hind wing in its right. */
export function distances() {
  if (sheet) return sheet; const W = SIDE * 2, data = new Uint8Array(W * SIDE * 4), step = SPAN / SIDE;
  for (const [n, name] of ['fore', 'hind'].entries()) {
    const shape = n ? HIND : FORE, [x0, y0] = LOW[name], edge = outline(shape), out = new Float32Array(SIDE * SIDE).fill(0.15), vein = new Float32Array(SIDE * SIDE).fill(0.03), inside = new Uint8Array(SIDE * SIDE), white = new Float32Array(SIDE * SIDE), eye = new Float32Array(SIDE * SIDE);
    const near = (field, [ax, ay], [bx, by], most) => {
      const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1e-9, i0 = Math.max(0, Math.floor((Math.min(ax, bx) - most - x0) / step)), i1 = Math.min(SIDE - 1, Math.ceil((Math.max(ax, bx) + most - x0) / step)), j0 = Math.max(0, Math.floor((Math.min(ay, by) - most - y0) / step)), j1 = Math.min(SIDE - 1, Math.ceil((Math.max(ay, by) + most - y0) / step));
      for (let j = j0; j <= j1; j += 1) { const y = y0 + (j + 0.5) * step; for (let i = i0; i <= i1; i += 1) { const x = x0 + (i + 0.5) * step; let k = ((x - ax) * dx + (y - ay) * dy) / l; k = k < 0 ? 0 : k > 1 ? 1 : k; const px = ax + dx * k - x, py = ay + dy * k - y, d = px * px + py * py, at = j * SIDE + i; if (d < field[at] * field[at]) field[at] = Math.sqrt(d); } }
    };
    for (let i = 0; i < edge.length; i += 1) near(out, edge[i], edge[(i + 1) % edge.length], 0.15);
    for (const v of n ? HIND_VEINS : FORE_VEINS) { const line = curve(v, 14); for (let i = 0; i < line.length - 1; i += 1) near(vein, line[i], line[i + 1], 0.03); }
    // Inside or outside: row by row.
    for (let j = 0; j < SIDE; j += 1) { const y = y0 + (j + 0.5) * step, cut = []; for (let i = 0; i < edge.length; i += 1) { const a = edge[i], b = edge[(i + 1) % edge.length]; if ((a[1] > y) !== (b[1] > y)) cut.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])); } cut.sort((a, b) => a - b); for (let c = 0; c + 1 < cut.length; c += 2) for (let i = Math.max(0, Math.ceil((cut[c] - x0) / step - 0.5)); i < SIDE && x0 + (i + 0.5) * step < cut[c + 1]; i += 1) inside[j * SIDE + i] = 1; }
    const round = (field, list, wide) => { for (const [cx, cy, r] of list) { const far = r * wide, i0 = Math.max(0, Math.floor((cx - far - x0) / step)), i1 = Math.min(SIDE - 1, Math.ceil((cx + far - x0) / step)), j0 = Math.max(0, Math.floor((cy - far - y0) / step)), j1 = Math.min(SIDE - 1, Math.ceil((cy + far - y0) / step)); for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) { const d = Math.hypot(x0 + (i + 0.5) * step - cx, y0 + (j + 0.5) * step - cy); field[j * SIDE + i] = Math.max(field[j * SIDE + i], 1 - d / far); } } };
    round(white, spots(shape, n === 1), 2); round(eye, EYES[name], 1.8);
    for (let j = 0; j < SIDE; j += 1) for (let i = 0; i < SIDE; i += 1) { const at = j * SIDE + i, to = (j * W + i + n * SIDE) * 4; data[to] = clamp01(0.25 + (inside[at] ? 1 : -1) * out[at] * 5) * 255 + 0.5; data[to + 1] = Math.sqrt(vein[at] / 0.03) * 255 + 0.5; data[to + 2] = white[at] * 255 + 0.5; data[to + 3] = eye[at] * 255 + 0.5; }
  }
  sheet = new THREE.DataTexture(data, W, SIDE, THREE.RGBAFormat); sheet.magFilter = THREE.LinearFilter; sheet.minFilter = THREE.LinearMipmapLinearFilter; sheet.generateMipmaps = true; sheet.anisotropy = 8; sheet.needsUpdate = true; return sheet;
}
export function letWingsGo() { sheet?.dispose(); sheet = null; }


/** What the wing is coloured like; laid into the scene's own material, so that sun, shadow and sky fall on it as on everything. */
function skinOfWings() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.72, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, alphaToCoverage: true, envMapIntensity: 0.4 }), map = { value: distances() };
  m.onBeforeCompile = (s) => {
    s.uniforms.wing = map; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 onWing; attribute vec2 at2; varying vec3 vOn; varying vec2 vAt2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = onWing; vAt2 = at2;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vOn; varying vec2 vAt2; uniform sampler2D wing; vec3 lets;
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cloudy(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `{
  vec4 q = texture2D(wing, vAt2); vec2 p = vOn.xy; float hind = vOn.z, d = (q.r - 0.25) / 5.0, v = q.g * q.g * 0.03, wd = max(fwidth(d), 0.0006), wv = max(fwidth(v), 0.0005), flare = exp(-v / 0.007); bool above = gl_FrontFacing;
  diffuseColor.a = smoothstep(-wd, wd, d); if (diffuseColor.a < 0.03) discard;
  float grain = cloudy(p * 90.0) * 0.6 + cloudy(p * 230.0) * 0.4, soft = 0.0025 + wd, thick = mix(0.0030, 0.0012, clamp(length(p) / 0.45, 0.0, 1.0)), vein = 1.0 - smoothstep(thick - wv, thick + wv, v);
  // Amber, deeper towards the root; the outer corner of the forewing and all rims are nearly black, a little into the amber along each vein.
  vec3 amber = mix(vec3(0.44, 0.135, 0.022), vec3(0.66, 0.255, 0.045), smoothstep(0.02, 0.34, length(p))), night = vec3(0.022, 0.014, 0.012), white = vec3(0.80, 0.76, 0.68); if (!above) { amber = mix(amber, vec3(0.70, 0.40, 0.14), hind > 0.5 ? 0.62 : 0.3); }
  float s1 = dot(p - vec2(0.235, 0.198), vec2(0.394, 0.919)) + 0.010 * flare + 0.006 * (grain - 0.5), corner_ = smoothstep(-soft, soft, s1) * (1.0 - hind), rim = 1.0 - smoothstep(mix(0.011, 0.024, hind) - soft, mix(0.011, 0.024, hind) + soft, d - 0.010 * flare * hind); rim *= mix(0.3, 1.0, hind > 0.5 ? max(smoothstep(0.06, 0.19, p.x), smoothstep(-0.16, -0.27, p.y)) : smoothstep(0.03, 0.13, p.x));
  if (!above) corner_ *= mix(1.0, 0.45, smoothstep(0.05, 0.10, s1));
  float dark = max(corner_, rim), dot0 = smoothstep(0.5 - max(fwidth(q.b), 0.05), 0.5 + max(fwidth(q.b), 0.05), q.b), eye0 = smoothstep(0.44 - max(fwidth(q.a), 0.05), 0.44 + max(fwidth(q.a), 0.05), q.a);
  vec3 c = mix(amber * (0.86 + 0.28 * grain), night, dark * 0.96); c = mix(c, night, eye0); c = mix(c, white, dot0); c = mix(c, night * 1.3, vein * (above ? 0.85 : 0.6));
  c = mix(c, vec3(0.36, 0.17, 0.06), 0.55 * smoothstep(0.075, 0.0, length(p * vec2(1.0, 0.55)))); // hairs at the root
  float rows = 0.5 + 0.5 * sin(dot(p, vec2(420.0, 250.0))), near_ = 1.0 - smoothstep(0.3, 0.9, fwidth(dot(p, vec2(420.0, 250.0)))); c *= 1.0 - 0.09 * rows * near_;
  diffuseColor.rgb = c; lets = mix(amber * vec3(1.35, 1.05, 0.7), night * 2.0, dark) * (1.0 - 0.75 * vein) * (1.0 - eye0); lets = mix(lets, white, dot0);
}`)
      .replace('#include <opaque_fragment>', `{ // The sun comes through the wing.
#if NUM_DIR_LIGHTS > 0
  float back = max(0.0, -dot(normal, directionalLights[0].direction)); outgoingLight += lets * directionalLights[0].color * back * 0.16;
#endif
}
#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'madar-titli'; return m;
}

const ACROSS = 15, DEEP = 7;
/** The net of one wing: places on it, and how much later each moves than the root. */
function netOf(shape, name) {
  const line = curve([...shape.edge, ...shape.ends, ...shape.back], 120), list = [], long = [0]; for (let i = 1; i < line.length; i += 1) long.push(long[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); const all = long.at(-1);
  const at = (s) => { let i = 0; while (i < line.length - 2 && long[i + 1] < s) i += 1; const k = (s - long[i]) / Math.max(1e-6, long[i + 1] - long[i]); return [mix(line[i][0], line[i + 1][0], k), mix(line[i][1], line[i + 1][1], k)]; }, [x0, y0] = LOW[name];
  for (let i = 0; i <= DEEP; i += 1) for (let j = 0; j <= ACROSS; j += 1) { const [ex, ey] = at((all * (j + 0.15)) / (ACROSS + 0.3)), grow = i === DEEP ? 1.02 : 1, k = (i / DEEP) ** 0.92 * grow, x = ex * k, y = ey * k; list.push({ x, y, u: ((x - x0) / SPAN + (name === 'hind' ? 1 : 0)) / 2, v: (y - y0) / SPAN, late: clamp01(0.62 * smooth(x / 0.5) + 0.5 * clamp01((name === 'fore' ? 0.2 - y + 0.55 * x : -y - 0.02) / 0.5) * smooth(x / 0.2)), camber: Math.sin(Math.PI * clamp01(i / DEEP)) * Math.sin(Math.PI * clamp01(j / ACROSS)) }); }
  return list;
}
/** How many moments of the past `angles` holds: the first moves the root, the last the tip. */
export const PAST = 6;


/** Its body, legs and feelers: soft black with white specks, as the body of a tiger is. */
function trunk() {
  const bodyU = { bend: { value: 0 }, plump: { value: 0 } };
  const h = new Heap(), black = 0, tan = 1;
  h.add(pipe([[0, 0.062, 0, 0.004], [0, 0.055, 0, 0.021], [0, 0.03, 0.001, 0.031], [0, 0.0, 0.001, 0.033], [0, -0.03, -0.002, 0.028], [0, -0.045, -0.004, 0.018]], 12, true), black).add(pipe([[0, 0.106, -0.004, 0.003], [0, 0.101, -0.004, 0.017], [0, 0.083, -0.002, 0.0275], [0, 0.064, -0.001, 0.021], [0, 0.056, -0.001, 0.014]], 12, true), black);
  h.add(pipe([[0, -0.04, -0.004, 0.014], [0, -0.065, -0.008, 0.0195], [0, -0.11, -0.014, 0.0205], [0, -0.16, -0.022, 0.017], [0, -0.2, -0.030, 0.0105], [0, -0.216, -0.034, 0.003]], 11, true), tan);
  for (const s of [1, -1]) {
    h.add(new THREE.SphereGeometry(0.0175, 14, 10), 2, { m: new THREE.Matrix4().makeTranslation(s * 0.0185, 0.089, 0.001) });
    h.add(pipe([[s * 0.006, 0.09, 0.006, 0.0018], [s * 0.022, 0.125, 0.022, 0.0014], [s * 0.05, 0.17, 0.034, 0.0013], [s * 0.078, 0.206, 0.036, 0.0016], [s * 0.088, 0.218, 0.035, 0.0034], [s * 0.096, 0.227, 0.033, 0.0028], [s * 0.099, 0.231, 0.032, 0.0008]], 6), black);
    for (const [y, out, fore] of [[0.036, 0.040, 0.022], [0.006, 0.044, -0.006], [-0.018, 0.038, -0.034]]) h.add(pipe([[s * 0.014, y, -0.022, 0.0044], [s * out * 0.8, y + fore * 0.5, -0.036, 0.0034], [s * out, y + fore, -0.060, 0.0024]], 5), black);
  }
  const m = new THREE.MeshStandardMaterial({ roughness: 0.7 }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, bodyU); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float bend; uniform float plump; attribute vec4 own; varying float vK; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = own.x; vP = position; if (own.x > 0.5 && own.x < 1.5) { float k = clamp((-0.04 - position.y) / 0.176, 0.0, 1.0), a = bend * k; vec2 c = vec2(-0.04, -0.006), q = position.yz - c; float r = -q.x; transformed.x *= 1.0 + 0.45 * plump * sin(3.14 * k); q.y *= 1.0 + 0.35 * plump * sin(3.14 * k); if (bend > 0.001) { float e = bend / 0.176; q = vec2(-sin(a) / e, -(1.0 - cos(a)) / e) + vec2(-sin(a), cos(a)) * (q.y + 0.158 * r * r * 4.0); } transformed.yz = c + q; }'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK; varying vec3 vP; float dice3(vec3 p) { return fract(sin(dot(floor(p), vec3(12.99, 78.23, 37.7))) * 43758.5); }').replace('#include <color_fragment>', `{ vec3 c = mix(vec3(0.085, 0.048, 0.028), vec3(0.20, 0.105, 0.05), smoothstep(-0.01, 0.03, vP.z)); if (vK > 1.5) c = vec3(0.050, 0.020, 0.010); else if (vK > 0.5) { c = mix(vec3(0.30, 0.135, 0.040), vec3(0.16, 0.070, 0.026), 0.5 + 0.5 * sin(vP.y * 330.0)); c = mix(c, vec3(0.46, 0.33, 0.20), smoothstep(-0.018, -0.034, vP.z - 0.12 * vP.y)); } else { vec3 q = fract(vP * 62.0) - 0.5; float on = step(0.72, dice3(vP * 62.0)) * step(-0.05, vP.y) * step(abs(vP.x), 0.034) * step(-0.03, vP.z); c = mix(c, vec3(0.62, 0.58, 0.5), on * smoothstep(0.40, 0.26, length(q))); c += vec3(0.10, 0.06, 0.03) * dice3(vP * vec3(700.0, 260.0, 700.0)) * step(vP.y, 0.06); } diffuseColor.rgb = c; }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vK > 1.5 ? 0.12 : 0.72;'); }; m.userData.u = bodyU; m.customProgramCacheKey = () => 'madar-titli-body'; void some; void V;
  return h.mesh(m);
}

export class Titli {
  constructor(on, { size = 0.42 } = {}) {
    this.group = new THREE.Group(); on.add(this.group); this.turned = new THREE.Group(); this.turned.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, Math.PI, 0, 'YXZ')); this.group.add(this.turned); this.group.scale.setScalar(size); this.size = size;
    this.nets = [netOf(FORE, 'fore'), netOf(HIND, 'hind')]; const each = this.each = (ACROSS + 1) * (DEEP + 1), n = each * 4, uv = new Float32Array(n * 2), onWing = new Float32Array(n * 3), index = [];
    for (let w = 0; w < 4; w += 1) { const s = w % 2, list = this.nets[w >> 1]; list.forEach((q, i) => { uv.set([q.u, q.v], (w * each + i) * 2); onWing.set([q.x, q.y, w >> 1], (w * each + i) * 3); }); for (let i = 0; i < DEEP; i += 1) for (let j = 0; j < ACROSS; j += 1) { const a = w * each + i * (ACROSS + 1) + j, b = a + ACROSS + 1; index.push(...(s ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); } }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('at2', new THREE.BufferAttribute(uv, 2)); g.setAttribute('onWing', new THREE.BufferAttribute(onWing, 3)); g.setIndex(index);
    this.mesh = shady(new THREE.Mesh(g, skinOfWings()), true, false); this.mesh.frustumCulled = false; this.turned.add(this.mesh); this.body = trunk(); this.body.frustumCulled = false; this.turned.add(this.body); this.wings([0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]);
  }
  /** `fore`, `hind`: how far each pair of wings is lifted, now and a little and a little more ago (PAST moments). `sweep`: how far the forewings are drawn forward. `puff`: how much the air fills them. */
  wings(fore, hind, { sweep = 0, puff = 0, fill = 1 } = {}) {
    // Fresh wings: short, thick and laid in soft folds like wet cloth. They fill from the root outwards (`fill` 0 to 1): what lies further out follows later.
    const { g, nets, each } = this, p = g.getAttribute('position'), cs = Math.cos(sweep), sn = Math.sin(sweep);
    for (let w = 0; w < 4; w += 1) { const side = w % 2 ? 1 : -1, back = w >> 1, list = nets[back], past = back ? hind : fore, hx = 0.014, hy = back ? -0.010 : 0.022, hz = back ? 0.014 : 0.019;
      for (let i = 0; i < each; i += 1) { const q0 = list[i], far = Math.hypot(q0.x, q0.y) / 0.5, own = fill >= 1 ? 1 : smooth(clamp01(fill * 1.45 - 0.45 * far)), raw = 1 - own, turnA = Math.atan2(q0.y, q0.x + 0.02), fold = raw * Math.min(1, far * 2.2) * (0.021 * Math.sin(turnA * 9 + 2.4 * far + back) + 0.012 * Math.sin(turnA * 17 - 5 * far + side)), long = mix(0.44, 1, own), wide = mix(0.56, 1, own), droop = raw * far * far * 0.10, q = raw > 0.001 ? { x: q0.x * long + 0.3 * fold, y: q0.y * wide - droop, late: q0.late * (1 - 0.7 * raw), camber: q0.camber } : q0, k = q.late * (PAST - 1), j = Math.min(PAST - 2, Math.floor(k)), a = mix(past[j], past[j + 1], k - j), x = back ? q.x : q.x * cs - q.y * sn, y = back ? q.y : q.y * cs + q.x * sn, c = Math.cos(a), s = Math.sin(a), up = q.camber * (puff * 0.05 + raw * 0.035) + fold; p.setXYZ(w * each + i, side * (hx + x * c - up * s), hy + y, hz + x * s + up * c); } }
    p.needsUpdate = true; g.computeVertexNormals(); g.getAttribute('normal').needsUpdate = true;
  }
  /** `at`: where its feet are; `yaw`, `pitch` (nose up), `roll`. */
  stands([x, y, z], yaw = 0, pitch = 0, roll = 0) { const g = this.group; g.position.set(x, y, z); g.rotation.set(-pitch, yaw, roll, 'YXZ'); }
  get triangles() { return (this.g.index.count + this.body.geometry.index.count) / 3; }
  bend(k, plump = 0) { const u = this.body.material.userData.u; u.bend.value = k; u.plump.value = plump; }
  remove() { this.g.dispose(); this.mesh.material.dispose(); this.body.geometry.dispose(); this.body.material.dispose(); letWingsGo(); this.group.removeFromParent(); }
}
