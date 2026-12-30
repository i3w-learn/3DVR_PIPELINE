/**
 * The four wings of Titli Rani (phulwari.js).
 *
 * She is an Indian oakleaf (Kallima inachus), a butterfly of the Indian hills:
 * above deep shining blue, a band of orange, a black tip and rim with white dots;
 * below, when she shuts her wings, a dry brown leaf with its rib and its veins.
 *
 * THE PICTURE is not a painting but distances: how far a place is from the edge,
 * from the nearest vein, from a white dot, from an eye spot. The shader draws the
 * edges out of them, so they are clean however near one looks, and the colours can
 * wake one after the other (`lit`). Over that lie the scales, in rows, each leaning
 * a little its own way: they glitter when the angle changes. Light from behind comes
 * through the thin skin, orange as amber, blue as evening; the veins stay dark.
 *
 * THE SHAPE of each wing is a small net worked out anew for every picture: `angles`
 * says how far the wing has turned at its root and, later and later, at its tip and
 * its hind edge. So the tip bends and lags as in life, and no wing is ever a card.
 */
import { U, clamp01, dots, mix, smooth } from './phulwari-stuff.js';

const SIDE = 512, SPAN = 0.54, LOW = { fore: [-0.01, -0.1], hind: [-0.01, -0.49] };
/** The outline of each wing from its root round and back: x out from the body, y towards the head; and the ends of its veins, between which the edge is a little hollow. */
const FORE = { edge: [[0, 0.03], [0.045, 0.082], [0.105, 0.142], [0.215, 0.238], [0.33, 0.317], [0.42, 0.366], [0.474, 0.382], [0.497, 0.362]], ends: [[0.503, 0.325], [0.492, 0.272], [0.471, 0.205], [0.458, 0.132], [0.452, 0.058], [0.432, -0.004]], back: [[0.38, -0.034], [0.25, -0.04], [0.12, -0.028], [0, -0.012]] };
const HIND = { edge: [[0, 0.002], [0.12, 0.014], [0.25, 0.008], [0.35, -0.028]], ends: [[0.418, -0.09], [0.436, -0.172], [0.418, -0.258], [0.372, -0.336], [0.302, -0.398], [0.222, -0.442]], back: [[0.176, -0.482], [0.15, -0.476], [0.132, -0.43], [0.09, -0.335], [0.052, -0.22], [0.022, -0.1], [0, -0.03]] };
const FORE_VEINS = [[[0, 0.02], [0.1, 0.108], [0.215, 0.205], [0.34, 0.297], [0.44, 0.352], [0.494, 0.366]], [[0.215, 0.205], [0.235, 0.186], [0.232, 0.148], [0.222, 0.102]], [[0.235, 0.186], [0.36, 0.268], [0.503, 0.325]], [[0.235, 0.18], [0.365, 0.235], [0.492, 0.272]], [[0.232, 0.148], [0.355, 0.186], [0.471, 0.205]], [[0.222, 0.102], [0.345, 0.13], [0.458, 0.132]], [[0, 0.012], [0.12, 0.055], [0.222, 0.102]], [[0.19, 0.086], [0.33, 0.072], [0.452, 0.058]], [[0.13, 0.059], [0.29, 0.027], [0.432, -0.004]], [[0, 0.002], [0.15, 0.006], [0.38, -0.03]]];
const HIND_VEINS = [[[0, -0.004], [0.15, -0.004], [0.3, -0.03], [0.418, -0.09]], [[0.05, -0.02], [0.16, -0.04], [0.31, -0.1], [0.436, -0.172]], [[0, -0.012], [0.12, -0.062], [0.2, -0.118]], [[0.13, -0.066], [0.27, -0.142], [0.418, -0.258]], [[0.2, -0.118], [0.29, -0.215], [0.372, -0.336]], [[0.2, -0.118], [0.255, -0.25], [0.302, -0.398]], [[0.14, -0.1], [0.188, -0.27], [0.222, -0.442]], [[0, -0.02], [0.07, -0.14], [0.13, -0.33], [0.163, -0.476]], [[0, -0.025], [0.035, -0.13], [0.09, -0.32]]];

const curve = (list, n) => new THREE.CatmullRomCurve3(list.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(n).map((p) => [p.x, p.y]);
/** The real edge: at the end of each vein a small point, a hollow between. */
const outline = ({ edge, ends, back }) => { const rim = ends.flatMap((p, i) => { const q = ends[i + 1]; if (!q) return [p]; const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], l = Math.hypot(...m); return [p, [m[0] * (1 - 0.0075 / l), m[1] * (1 - 0.0075 / l)]]; }); return curve([...edge, ...rim, ...back], 190); };
/** White dots [x, y, r] between the ends of the veins, and the eye spots. */
function spots({ ends, edge }, hind) {
  const list = [], all = hind ? ends : [edge.at(-2), edge.at(-1), ...ends]; for (let i = 0; i < all.length - 1; i += 1) { const x = (all[i][0] + all[i + 1][0]) / 2, y = (all[i][1] + all[i + 1][1]) / 2, l = Math.hypot(x, y), put = (deep, r) => list.push([x * (1 - deep / l), y * (1 - deep / l), r]); put(0.021, 0.0056); if (hind || i > 0) put(hind ? 0.037 : 0.045, hind ? 0.0062 : 0.0092 - 0.0006 * i); }
  // The large pale marks of the black tip.
  if (!hind) list.push([0.402, 0.318, 0.0145], [0.418, 0.281, 0.0165], [0.408, 0.24, 0.0125]); return list;
}
const EYES = { fore: [[0.366, 0.098, 0.021]], hind: [[0.338, -0.178, 0.024], [0.29, -0.292, 0.027]] };

let sheet = null;
/** The sheet of distances: the forewing in its left half, the hind wing in its right. */
function distances() {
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
  sheet = dots(data, W, SIDE); return sheet;
}
export function letWingsGo() { sheet?.dispose(); sheet = null; }

const lin = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
/** The colours of a place `p` of a wing: used by hers and by those of her friends. Gives `skin` (what is seen of it), `lets` (what light comes through), `shimmer` (how much it shines like metal). */
const PATTERN = `
float edge(float a, float x, float w) { return smoothstep(a - w, a + w, x); }
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cloudy(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1, 1)), f.x), f.y); }
void wingColours(vec4 s, vec2 p, float hind, vec3 lit, float facing, out vec3 skin, out vec3 lets, out float shimmer, out float vein, out float d) {
  d = (s.r - 0.25) / 5.0; float v = s.g * s.g * 0.03, r = length(p), w = max(fwidth(d), 0.0007), flare = exp(-v / 0.008), thick = mix(0.0036, 0.0013, clamp(r / 0.45, 0.0, 1.0)), wv = max(fwidth(v), 0.0005);
  vein = 1.0 - smoothstep(thick - wv, thick + wv, v);
  float grain = cloudy(p * 90.0) * 0.6 + cloudy(p * 210.0) * 0.4, soft = 0.0022 + w;
  // Where the zones are: blue from the root, the band of orange, the black tip and rim.
  vec2 a = vec2(0.318, 0.33), n = vec2(0.965, 0.262); float down = clamp((0.33 - p.y) / 0.36, 0.0, 1.0), s1 = dot(p - a, n) - 0.026 * sin(3.14159 * down) + 0.012 * flare * smoothstep(0.0, 0.05, s.r - 0.25) + 0.006 * (grain - 0.5), wide = mix(0.034, 0.024, down);
  float around = atan(-p.y, p.x), outer = smoothstep(0.12, 0.3, around) * (1.0 - smoothstep(1.16, 1.3, around)), d2 = d - 0.009 * flare + 0.006 * (grain - 0.5);
  float band = mix(edge(-wide, s1, soft) * (1.0 - edge(wide, s1, soft)) * smoothstep(0.003, 0.013, p.y + 0.03 - 0.02), edge(0.049 + 0.018 * (1.0 - outer), d2, soft) * (1.0 - edge(0.083 - 0.018 * (1.0 - outer), d2, soft)) * step(0.02, outer), hind);
  float black = mix(max(edge(wide, s1, soft), max(1.0 - edge(0.013, d2, soft), edge(-wide - 0.017, s1, 0.009) * (1.0 - edge(-wide, s1, soft)))), max(outer * (1.0 - edge(0.049, d2, soft)), max(1.0 - edge(0.012, d2, soft), outer * edge(0.083, d2, soft) * (1.0 - edge(0.098, d2, 0.008)))), hind);
  band *= 1.0 - black;
  float dot0 = edge(0.5, s.b, max(fwidth(s.b), 0.04)), ring = 1.0 - s.a; float inEye = step(0.02, s.a), wr = max(fwidth(s.a), 0.02);
  // Blue: velvet at the root, brighter outwards; it changes with the angle, as only blue wings do.
  float out1 = mix(clamp((s1 + 0.34) / 0.3, 0.0, 1.0), clamp(r / 0.3, 0.0, 1.0), hind), turn = 1.0 - facing;
  vec3 blue = mix(${lin('#060a4c')}, mix(${lin('#0a2cc4')}, ${lin('#0f74f4')}, smoothstep(0.5, 1.0, out1)), smoothstep(0.02, 0.66, out1)); blue = mix(blue, ${lin('#28c4ff')}, 0.5 * smoothstep(0.12, 0.5, turn) * out1); blue = mix(blue, ${lin('#3a1cc0')}, 0.4 * smoothstep(0.62, 0.98, turn)); blue *= 0.82 + 0.36 * grain;
  vec3 orange = mix(${lin('#ff9a12')}, ${lin('#ff5a08')}, mix(clamp((s1 + wide) / (2.0 * wide), 0.0, 1.0), clamp((d - 0.049) / 0.034, 0.0, 1.0), hind)) * (0.9 + 0.2 * grain), night = ${lin('#0e0a16')} * (0.7 + 0.6 * grain), white = ${lin('#fdf8ee')};
  // The hind edge along the body is soft brown.
  float fold = hind * smoothstep(1.2, 1.42, around);
  vec3 asleep = ${lin('#a9a79f')} * (0.85 + 0.3 * grain), blueLet = ${lin('#3a62ff')} * 0.85;
  blue = mix(asleep, blue * max(1.0, lit.x), clamp(lit.x, 0.0, 1.0)); orange = mix(asleep, orange * max(1.0, lit.y), clamp(lit.y, 0.0, 1.0)); white = mix(asleep * 0.8, white * max(1.0, lit.z), clamp(lit.z, 0.0, 1.0)); night = mix(asleep * 0.42, night, clamp(lit.y, 0.0, 1.0));
  skin = blue; lets = mix(asleep, blueLet, clamp(lit.x, 0.0, 1.0)); shimmer = clamp(lit.x, 0.0, 1.0);
  skin = mix(skin, orange, band); lets = mix(lets, mix(asleep, ${lin('#ff8a10')} * 1.5, clamp(lit.y, 0.0, 1.0)), band); shimmer = mix(shimmer, 0.25, band);
  // Where two colours meet the scales are dark: they never run into each other.
  { float meet = 4.0 * band * (1.0 - band); skin *= 1.0 - 0.8 * meet; lets *= 1.0 - 0.8 * meet; }
  skin = mix(skin, night, black); lets = mix(lets, ${lin('#3a1a2a')} * 0.22, black); shimmer = mix(shimmer, 0.12, black);
  skin = mix(skin, ${lin('#8a6a4a')} * (0.8 + 0.4 * grain), fold * (1.0 - black)); lets = mix(lets, ${lin('#c79a62')} * 0.7, fold * (1.0 - black));
  if (inEye > 0.5) { vec3 e = orange * 1.1; e = mix(e, ${lin('#0b0812')}, 1.0 - edge(0.40, ring, wr)); e = mix(e, mix(asleep, ${lin('#3f7dff')} * 1.2, clamp(lit.z, 0.0, 1.0)), 1.0 - edge(0.2, ring, wr)); e = mix(e, white, 1.0 - edge(0.09, ring, wr)); e = mix(e, night, edge(0.54, ring, wr)); float on = 1.0 - edge(0.62, ring, wr); skin = mix(skin, e, on); lets = mix(lets, e, on * 0.8); shimmer *= 1.0 - on; }
  skin = mix(skin, white, dot0); lets = mix(lets, white * 1.2, dot0); shimmer *= 1.0 - dot0;
  // A fringe of fine pale hairs along the edge, dark where a vein ends.
  float fringe = 1.0 - edge(0.0034, d, w); skin = mix(skin, mix(${lin('#efe2c8')}, ${lin('#3a2a2c')}, smoothstep(0.55, 0.8, flare)), fringe * 0.85); lets = mix(lets, skin, fringe);
  skin = mix(skin, ${lin('#120c14')}, vein * 0.86); lets *= 1.0 - 0.72 * vein; shimmer *= 1.0 - vein;
}`;

/** Her wing's own light: the morning from before, the low sun from behind, and what comes through. */
function skinOfWings() {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, map: { value: distances() }, lit: { value: new THREE.Vector3(1, 1, 1) }, leaf: { value: 0 }, glitter: { value: 0 }, sunny: { value: 1 }, keyTo: { value: new THREE.Vector3(-0.45, 0.55, 0.7).normalize() }, keyHue: { value: new THREE.Color('#fff0d6').multiplyScalar(1.15) }, most: { value: 1 }, through: { value: 0 } },
    side: THREE.DoubleSide, alphaToCoverage: true, fog: false, toneMapped: false,
    vertexShader: `attribute vec3 onWing; varying vec2 vUv; varying vec3 vOn; varying vec3 vN; varying vec3 vW;
void main() { vUv = uv; vOn = onWing; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `precision highp float; uniform sampler2D map; uniform vec3 lit; uniform float leaf; uniform float glitter; uniform float beat; uniform float sunny; uniform vec3 sunTo; uniform vec3 sunHue; uniform vec3 airHue; uniform vec3 keyTo; uniform vec3 keyHue; uniform float most; uniform float through;
varying vec2 vUv; varying vec3 vOn; varying vec3 vN; varying vec3 vW;
${PATTERN}
void main() {
  vec4 s = texture2D(map, vUv); vec2 p = vOn.xy; float hind = vOn.z; vec3 V = normalize(cameraPosition - vW), N = normalize(vN); bool above = gl_FrontFacing; if (!above) N = -N; if (dot(N, V) < 0.0) N = normalize(N - 1.02 * dot(N, V) * V);
  float facing = clamp(dot(N, V), 0.0, 1.0), shimmer, vein, d; vec3 skin, lets; wingColours(s, p, hind, lit, facing, skin, lets, shimmer, vein, d); float wd = fwidth(d), solid = smoothstep(-wd, wd, d); if (solid < 0.02) discard;
  // The veins stand a little out of the skin, and between them it is drawn like the cloth of a kite.
  float kite = exp(-s.g * s.g * 0.03 / 0.0065); vec2 rise = vec2(dFdx(vein) + 0.0, dFdy(vein)); vec2 bow1 = vec2(dFdx(kite), dFdy(kite)) / max(length(vec2(length(dFdx(vW)), length(dFdy(vW)))), 1e-5) * 0.0085; vec3 across = normalize(dFdx(vW)), up = normalize(dFdy(vW)); N = normalize(N - (across * rise.x + up * rise.y) * 0.35 - (across * bow1.x + up * bow1.y));
  // SCALES, in rows like tiles on a roof; far off they melt into each other.
  float a = mix(0.72, -0.72, hind), c = cos(a), n = sin(a); vec2 q = vec2(c * p.x + n * p.y, -n * p.x + c * p.y) * vec2(250.0, 330.0); q.y += 0.5 * mod(floor(q.x), 2.0); vec2 id = floor(q), f = fract(q); float seen = 1.0 - smoothstep(0.28, 0.75, max(fwidth(q.x), fwidth(q.y))), own = dice(id), own2 = dice(id + 41.0), own3 = dice(id + 97.0);
  float tile = (0.8 + 0.34 * own) * (0.72 + 0.28 * smoothstep(0.0, 0.3, f.x)) * (0.86 + 0.14 * smoothstep(0.0, 0.18, f.y) * smoothstep(1.0, 0.82, f.y)); skin *= mix(1.0, tile * 1.08, seen); lets *= mix(1.0, 0.86 + 0.28 * own2, seen);
  vec3 T = normalize(cross(N, vec3(0.31, 0.2, 0.93))), B = cross(N, T);
  float back = max(0.0, -dot(N, sunTo)), wrap = 0.38 + 0.62 * max(0.0, dot(N, keyTo)); vec3 base = skin, h = normalize(keyTo + V), hs = normalize(sunTo + V);
  if (!above) {
    // BELOW: a dry leaf while she hides; when she shows herself, the colours seen through the skin, with gold on them.
    float n1 = cloudy(p * 14.0 + hind * 7.0), n2 = cloudy(p * 55.0), n3 = cloudy(p * 160.0); vec2 rib0 = mix(vec2(-0.02, -0.09), vec2(0.168, -0.482), hind), rib1 = mix(vec2(0.5, 0.375), vec2(0.36, -0.01), hind), way = normalize(rib1 - rib0), side = vec2(-way.y, way.x); float along = dot(p - rib0, way), off = dot(p - rib0, side) + 0.02 * sin(along * 6.0), rib = 1.0 - smoothstep(0.0026, 0.0056 + 2.0 * fwidth(off), abs(off)), half1 = 1.0 - smoothstep(0.0, 0.05, abs(off)), twig = 1.0 - smoothstep(0.06, 0.2, abs(fract((along - abs(off) * 0.85) * 13.0) - 0.5) + 0.03 * n2); twig *= smoothstep(0.004, 0.02, abs(off)) * (1.0 - smoothstep(0.1, 0.2, abs(off)));
    vec3 dry = mix(${lin('#8f5b2a')}, ${lin('#d09a50')}, 0.62 * n1 + 0.3 * n2 + 0.2 * smoothstep(0.0, 0.05, off)); dry = mix(dry, ${lin('#5e3818')}, 0.55 * twig * (0.6 + 0.4 * n2)); dry = mix(dry, ${lin('#3e2210')}, 0.85 * rib); dry = mix(dry, ${lin('#4a2a12')}, 0.6 * smoothstep(0.012, 0.0, d)); dry *= 0.86 + 0.28 * n3; dry = mix(dry, ${lin('#efdcae')}, 0.5 * smoothstep(0.83, 0.9, cloudy(p * 26.0 + 3.0))); 
    vec3 shown = mix(skin, skin * vec3(1.12, 1.0, 0.82), 0.5); base = mix(shown, dry, leaf); lets = mix(lets, dry * 1.5 * (1.0 - 0.6 * max(rib, 0.5 * twig)), leaf); shimmer *= 0.7 * (1.0 - leaf);
  }
  vec3 light = airHue * (0.36 + 0.14 * N.y) + keyHue * wrap * 0.82, col = base * light;
  // The blue is not paint but light on fine ridges: a broad sheen that runs over the wing as it turns.
  float sheen = pow(max(0.0, dot(N, h)), 9.0), rim = pow(max(0.0, dot(N, hs)), 14.0); { // The ridges run from the root to the rim: where they stand across the light a bright streak lies, and it runs over the wing as it turns.
    vec2 px = dFdx(p), py = dFdy(p), way = p / max(0.02, length(p)); float det = px.x * py.y - px.y * py.x; vec3 out3 = normalize((dFdx(vW) * (way.x * py.y - way.y * py.x) + dFdy(vW) * (px.x * way.y - px.y * way.x)) * sign(det) + 1e-6); float across1 = dot(out3, h), across2 = dot(out3, normalize(keyTo * vec3(-0.6, 1.0, 1.0) + V)), streak = pow(max(0.0, 1.0 - across1 * across1), 26.0) + 0.6 * pow(max(0.0, 1.0 - across2 * across2), 40.0), far1 = smoothstep(0.04, 0.3, length(p));
    col += shimmer * far1 * streak * (0.75 + 0.5 * own * seen) * mix(${lin('#1f6dff')}, ${lin('#3fe0ff')}, clamp(streak - 0.25, 0.0, 1.0)) * 0.42; }
  col += shimmer * (0.34 * sheen + 0.5 * rim * sunny) * (skin * 1.5 + ${lin('#2f9dff')} * 0.16);
  vec3 lean = normalize(N + (own2 - 0.5) * 0.75 * T + (own3 - 0.5) * 0.75 * B); float spark = pow(max(0.0, dot(lean, h)), 90.0) + pow(max(0.0, dot(lean, hs)), 90.0) * sunny; spark *= smoothstep(0.4, 0.05, length(f - 0.5)); col += seen * spark * (0.3 + 0.5 * glitter) * (0.35 + 0.65 * own) * (skin * 1.8 + 0.12);
  float star = dice(floor(p * 74.0) + floor(hind * 9.0)), when = fract(star * 17.0 + beat * 0.9), dotAt = length(fract(p * 74.0) - 0.5); col += glitter * smoothstep(0.86, 0.9, star) * smoothstep(0.0, 0.15, when) * smoothstep(0.5, 0.2, when) * smoothstep(0.3, 0.05, dotAt) * vec3(1.6, 1.4, 1.0);
  // THROUGH the skin: the sun behind her, strongest where one looks towards it.
  float to = max(0.0, dot(-V, sunTo)); col += lets * sunHue * sunny * back * (0.42 + 1.1 * to * to * to) * mix(1.0, 0.9 + 0.2 * own, seen);
  float most1 = max(col.r, max(col.g, col.b)); col *= most1 > 0.8 ? (0.8 + 0.2 * (1.0 - exp(-(most1 - 0.8) * 2.0))) / most1 : 1.0;
  // Where the sun stands right behind it the thin skin is filled with gold; the dark rim stays dark.
  float gold = pow(to, 20.0) * back * sunny * (1.0 - leaf * 0.6); col = mix(col, min(vec3(1.0), skin * 1.7 + vec3(0.03, 0.09, 0.05)), min(0.85, 1.3 * gold) * (0.12 + 0.88 * min(1.0, dot(lets, vec3(0.4, 0.4, 0.35)) * 3.0)));
  // The near view: the sun stands right behind the open wing and shines through it as through the glass of a church window.
  if (through > 0.0) { vec3 sunAt = normalize(vec3(0.13, 0.36, -1.0)); float on = max(0.0, dot(-V, sunAt)), spot = pow(on, 26.0), wide1 = pow(on, 5.0); vec3 glass = (lets * 0.7 + skin * 1.1) * mix(vec3(1.0), vec3(1.1, 1.04, 0.8), spot), lit1 = glass * (0.5 + 0.7 * wide1 + 1.1 * spot) * (1.0 - 0.62 * vein) * mix(1.0, 0.82 + 0.36 * own2, seen); lit1 *= mix(vec3(1.0), mix(vec3(1.0), vec3(0.5, 1.5, 1.05), step(lets.r, lets.b)), wide1); lit1 = lit1 / (1.0 + 0.28 * max(lit1.r, max(lit1.g, lit1.b))); col = mix(col, lit1, through * (0.55 + 0.45 * wide1)); }
  gl_FragColor = vec4(col * most, solid);
  #include <colorspace_fragment>
}`,
  });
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

export class Wings {
  constructor(on) {
    this.nets = [netOf(FORE, 'fore'), netOf(HIND, 'hind')]; const each = (ACROSS + 1) * (DEEP + 1), n = each * 4, uv = new Float32Array(n * 2), onWing = new Float32Array(n * 3), index = []; this.each = each;
    for (let w = 0; w < 4; w += 1) { const s = w % 2, list = this.nets[w >> 1]; list.forEach((q, i) => { uv.set([q.u, q.v], (w * each + i) * 2); onWing.set([q.x, q.y, w >> 1], (w * each + i) * 3); }); for (let i = 0; i < DEEP; i += 1) for (let j = 0; j < ACROSS; j += 1) { const a = w * each + i * (ACROSS + 1) + j, b = a + ACROSS + 1; index.push(...(s ? [a, b, a + 1, b, b + 1, a + 1] : [a, a + 1, b, b, a + 1, b + 1])); } }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('onWing', new THREE.BufferAttribute(onWing, 3)); g.setIndex(index);
    this.mesh = new THREE.Mesh(g, skinOfWings()); this.mesh.frustumCulled = false; this.mesh.userData = { castShadow: true, receiveShadow: false }; this.mesh.material.shadowSide = THREE.DoubleSide; on.add(this.mesh); this.u = this.mesh.material.uniforms;
  }
  /**
   * `angles`: for each side (0 left as she looks at us, 1 right) and each pair (0 fore, 1 hind) how far the wing is turned back, now and a little
   * and a little more ago. `sweep`: how far the forewings are drawn back over the hind ones. `puff`: how much the air fills them. `tuck`: 1 when the shut wings hide her whole body between them.
   */
  pose(angles, sweep, puff, tuck = 0) {
    const { g, nets, each } = this, p = g.getAttribute('position'), cs = Math.cos(sweep), sn = Math.sin(sweep);
    for (let w = 0; w < 4; w += 1) {
      const side = w % 2 ? 1 : -1, hind = w >> 1, list = nets[hind], past = angles[w % 2][hind], hx = mix(0.03, 0.088, tuck), hy = hind ? -0.012 : 0.028, hz = (hind ? -0.034 : -0.04) + 0.15 * tuck;
      for (let i = 0; i < each; i += 1) {
        const q = list[i], k = q.late * (PAST - 1), j = Math.min(PAST - 2, Math.floor(k)), a = mix(past[j], past[j + 1], k - j), x = hind ? q.x : q.x * cs + q.y * sn, y = hind ? q.y : q.y * cs - q.x * sn, c = Math.cos(a), s = Math.sin(a), up = q.camber * puff * 0.05;
        p.setXYZ(w * each + i, side * (hx + x * c + up * s), hy + y, hz - x * s + up * c);
      }
    }
    p.needsUpdate = true; g.computeVertexNormals(); g.getAttribute('normal').needsUpdate = true;
  }
  /** A place on a wing (x out, y to the head), as the last `pose` put it. */
  spot(side, hind, x, y, out) { const list = this.nets[hind]; let best = 0, near = 9; for (let i = 0; i < this.each; i += 1) { const d = (list[i].x - x) ** 2 + (list[i].y - y) ** 2; if (d < near) { near = d; best = i; } } return out.fromBufferAttribute(this.g.getAttribute('position'), ((hind * 2 + side) * this.each) + best); }
}
