/**
 * TITLI RANI herself: what she is made of (phulwari.js). Her wings are in
 * phulwari-wings.js, how she flies and what she does in phulwari-flight.js.
 *
 * Her own directions: +y is where her head points, +z her belly (the way her face
 * looks when she stands upright in the air), x to the sides. All sizes in metres,
 * her wings one metre across; the play makes her larger or smaller as a whole.
 *
 * FUR. Head, breast and hind body wear some hundreds of small tufts, each a card
 * with a few hairs on it, combed back; it lies over a plain body of the same colour.
 * Against the sun its edge glows. So the face is set into a real furry head.
 *
 * FACE. Two large dark eyes that shine wet, with lids of short velvet that close; a
 * small mouth that smiles and sings. Legs, feelers and the tongue are thin tubes
 * worked out for every picture (`Threads`): the feet stand where they are put.
 */
import { TAU, U, clamp, clamp01, dots, joined, mix, net, quiet, smooth, some, turnedOut } from './phulwari-stuff.js';
import { PAST, Wings, letWingsGo } from './phulwari-wings.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), N = new THREE.Vector3(), T = new THREE.Vector3(), B = new THREE.Vector3(), SIP = new THREE.Vector3(), KNEE = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
const hue = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
/** Where her head sits, and how large it is: a little wider than tall. */
export const HEAD = { y: 0.142, z: 0.022, r: 0.088 }, SKULL = [1.06, 0.95, 0.94];
const EYE = { r: 0.041, x: 0.0465, y: 0.009, z: 0.05, turn: 0.4 }, MOUTH = { y: -0.0425, wide: 0.023 };

/* ---------------------------------------------------------------- fur -- */

let hairs = null;
/** One tuft on a card: five hairs, thick at the root, that lean together to a point, each ending at its own height. */
function hairPicture() {
  if (hairs) return hairs; const S = 64, data = new Uint8Array(S * S * 4).fill(255), list = Array.from({ length: 5 }, (_, i) => { const x = (i + 0.5) / 5 + 0.04 * (some(i, 3) - 0.5); return { x, lean: (0.5 - x) * 0.62 + 0.08 * (some(i, 4) - 0.5), tall: 0.98 - 0.75 * Math.abs(x - 0.5), wide: 0.1 }; });
  for (let j = 0; j < S; j += 1) for (let i = 0; i < S; i += 1) { const u = (i + 0.5) / S, v = (j + 0.5) / S; let a = 0, tone = 0.8; for (const h of list) { const w = h.wide * (1 - (v / h.tall) ** 1.6), d = Math.abs(u - h.x - h.lean * v * v); if (v < h.tall && w > 0) { const k = clamp01((w - d) / 0.02 + 0.5); if (k > a) { a = k; tone = 0.72 + 0.28 * some(h.x * 100, 8); } } } const at = (j * S + i) * 4; data[at] = data[at + 1] = data[at + 2] = tone * 255; data[at + 3] = a * 255; }
  hairs = dots(data, S, S); return hairs;
}
function furSkin(cards) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: cards ? THREE.DoubleSide : THREE.FrontSide, ...(cards && { map: hairPicture(), alphaTest: 0.3, alphaToCoverage: true }) });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWay;').replace('#include <fog_vertex>', '#include <fog_vertex>\n  vWay = inverseTransformDirection(transformedNormal, viewMatrix);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWay; uniform vec3 sunTo; uniform vec3 sunHue; uniform vec3 airHue;')
      // Both sides of a card are lit as the body under it is.
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);')
      .replace('#include <opaque_fragment>', `{ float turned = 1.0 - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), back = max(0.0, dot(normalize(vWay), sunTo)); outgoingLight += diffuseColor.rgb * vec3(0.34, 0.31, 0.24); outgoingLight += (diffuseColor.rgb * 1.2 + 0.05) * sunHue * (0.95 * back * back + 0.25) * pow(turned, 2.2)${cards ? ' * (0.4 + 0.9 * vMapUv.y)' : ''}; }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `phulwari-fur-${cards}`; return m;
}
/**
 * Tufts over a round body: `many` of them, `at(k, out, normal)` gives each its place; `of(p, n)` says { long, wide, hue, comb: where it
 * is combed to, flat: how flat it lies } or nothing.
 */
function tufts(many, at, of) {
  const p = [], n = [], c = [], uv = [], index = [], P = new THREE.Vector3(), O = new THREE.Vector3(), D = new THREE.Vector3(), S = new THREE.Vector3(); for (let k = 0; k < many; k += 1) {
    at(k, P, O); const h = of(P, O, k); if (!h) continue; const flat = h.flat ?? 0.6; D.set(...h.comb); D.addScaledVector(O, -D.dot(O)); if (D.lengthSq() < 1e-6) D.set(0, -1, 0).addScaledVector(O, O.y); D.normalize(); const own = some(k, 21) - 0.5; S.crossVectors(O, D).normalize(); D.addScaledVector(S, own * 0.9).normalize(); D.multiplyScalar(flat).addScaledVector(O, 1 - flat).normalize(); S.crossVectors(O, D).normalize().applyAxisAngle(D, (some(k, 22) - 0.5) * 1.7);
    const b = p.length / 3, long = h.long * (0.8 + 0.4 * some(k, 23)), w = h.wide / 2, soft = h.soft ?? 0, tone = 1 + (0.32 - 0.22 * soft) * (some(k, 24) - 0.5); for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(P.x + S.x * x * w + D.x * y * long - O.x * 0.004, P.y + S.y * x * w + D.y * y * long - O.y * 0.004, P.z + S.z * x * w + D.z * y * long - O.z * 0.004); n.push(O.x + D.x * 0.2 * y, O.y + D.y * 0.2 * y, O.z + D.z * 0.2 * y); const v = tone * (y ? 1.12 - 0.08 * soft : mix(0.62, 0.9, soft)); c.push(h.hue.r * v, h.hue.g * v, h.hue.b * v); uv.push((x + 1) / 2, y); } index.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); for (const [name, list, size] of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['uv', uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); g.setIndex(index); return g;
}
/** Even places on a ball. */
const onBall = (k, many, out) => { const y = 1 - (2 * (k + 0.5)) / many, a = k * 2.399963, r = Math.sqrt(1 - y * y); return out.set(Math.cos(a) * r, y, Math.sin(a) * r); };

const HONEY = hue('#d9a45c'), CREAM = hue('#ffe9c2'), GOLD = hue('#e8b45a'), DUSK = hue('#3a2a4a'), BARK = hue('#4a2f22'), NIGHTBLUE = hue('#2b3f9a');
/** The colour of her head: cream round eyes and mouth, honey at the sides, a darker crown. */
const headHue = (n, out = new THREE.Color()) => { const face = smooth((n.z - 0.1) / 0.5) * smooth((0.72 - n.y) / 0.5), top = smooth((n.y - 0.35) / 0.4), blush = Math.exp(-(((Math.abs(n.x) - 0.62) / 0.16) ** 2) - (((n.y + 0.3) / 0.15) ** 2)) * smooth(n.z / 0.3); return out.copy(HONEY).lerp(CREAM, face).multiplyScalar(1 + 0.12 * face).lerp(BARK, 0.5 * top).lerp(hue('#f39a7c'), 0.42 * blush); };

/** Her head's skin and fur, round 0. */
function headShape() {
  const r = HEAD.r, [sx, sy, sz] = SKULL, form = (n, out) => { const jaw = 1 - 0.1 * smooth((-n.y - 0.3) / 0.6) * (1 - 0.5 * smooth(n.z)), snout = 0.09 * Math.exp(-((n.x / 0.42) ** 2) - (((n.y + 0.42) / 0.3) ** 2)) * smooth(n.z / 0.4), cheek = 0.05 * Math.exp(-(((Math.abs(n.x) - 0.55) / 0.25) ** 2) - (((n.y + 0.34) / 0.25) ** 2)) * smooth(n.z / 0.3); return out.set(n.x * r * sx * jaw, n.y * r * sy, n.z * r * sz).multiplyScalar(1 + snout + cheek); };
  const c = new THREE.Color(), n = new THREE.Vector3(), o = new THREE.Vector3(), solid = turnedOut(net(16, 24, (i, j) => { const a = i * Math.PI, b = j * TAU; n.set(Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)); form(n, o).multiplyScalar(0.955); return [o.x, o.y, o.z]; }, { tint: (i, j) => { const a = i * Math.PI, b = j * TAU; n.set(Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)); headHue(n, c); c.multiplyScalar(0.92); return [c.r, c.g, c.b]; } }));
  const many = 1500, eyes = [-1, 1].map((s) => new THREE.Vector3(s * EYE.x, EYE.y, EYE.z)), fur = tufts(many, (k, p, m) => { onBall(k, many, m); form(m, p); }, (p, m, k) => {
    // None on the eyes and the mouth; round them short as velvet.
    const eye = Math.min(...eyes.map((e) => e.distanceTo(p))); if (eye < EYE.r * 1.12) return null; const mouth = Math.hypot(p.x / 0.03, (p.y - MOUTH.y) / 0.0115); if (p.z > 0 && mouth < 1) return null; const front = smooth((m.z - 0.05) / 0.45), near = clamp01((eye - EYE.r * 1.12) / 0.03), long = mix(0.032, mix(0.009, 0.014, near), front), side = Math.sign(p.x || 1);
    // Combed away from the nose: to the sides, and back over the crown.
    return { long, wide: mix(0.022, 0.0135, front), flat: mix(0.62, 0.7, front), soft: front, comb: [side * (0.9 * front + 0.2), 0.55 * front * (m.y > 0 ? 1 : -0.8) - 0.6 * (1 - front), -0.7], hue: headHue(m, new THREE.Color()).multiplyScalar(0.96 + 0.1 * some(k, 9)) }; });
  return { solid, fur };
}
/** Breast and hind body, along her long axis. `bend` curls the hind body. */
const breast = (n, out) => out.set(n.x * 0.056, n.y * 0.088 + 0.012, n.z * 0.054 + 0.004);
const RINGS = 9, TAIL = 0.31;
const tailAt = (k) => ({ y: -0.055 - TAIL * k, r: 0.0415 * Math.sin(Math.PI * (0.2 + 0.8 * k) ** 0.8) ** 0.75 * (1 - 0.18 * k) + 0.002, z: 0.002 + 0.028 * k * k });
function bodyShape() {
  const n = new THREE.Vector3(), o = new THREE.Vector3(), c = new THREE.Color(), tone = (m) => c.copy(BARK).lerp(NIGHTBLUE, 0.5 * smooth(-m.z)).lerp(GOLD, 0.85 * smooth((m.z + 0.1) / 0.7)).lerp(CREAM, 0.6 * smooth((m.y - 0.3) / 0.4) * smooth((m.z + 0.3) / 0.6)), solid = turnedOut(net(10, 16, (i, j) => { const a = i * Math.PI, b = j * TAU; n.set(Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)); breast(n, o); return [o.x * 0.92, o.y * 0.96, o.z * 0.92]; }, { tint: (i, j) => { const a = i * Math.PI, b = j * TAU; n.set(Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)); tone(n); return [c.r * 0.8, c.g * 0.8, c.b * 0.8]; } }));
  // A soft collar of long hair between breast and head.
  const many = 720, fur = tufts(many, (k, p, m) => { onBall(k, many, m); breast(m, p); }, (p, m) => { if (m.y > 0.93) return null; const collar = smooth((m.y - 0.35) / 0.35); return { long: mix(0.032, 0.05, collar), wide: 0.021, flat: mix(0.72, 0.5, collar), comb: [m.x * 0.3, collar > 0.5 ? 0.25 : -1, m.z * 0.3], hue: tone(m).clone() }; });
  return { solid, fur };
}
/** The hind body bends: its corners know how far along it they are. */
function tailShape() {
  const band = (k, a) => { const ring = 0.5 + 0.5 * Math.cos(k * TAU * 6.5), belly = smooth(Math.cos(a) * 1.4), c = new THREE.Color().copy(BARK).lerp(NIGHTBLUE, 0.42 * smooth(-Math.cos(a))).multiplyScalar(0.86 + 0.2 * ring); return c.lerp(GOLD, 0.72 * belly * (0.5 + 0.5 * ring)); }, solid = turnedOut(net(RINGS * 2, 12, (i, j) => { const q = tailAt(i), a = j * TAU; return [Math.sin(a) * q.r * 0.9, q.y, Math.cos(a) * q.r * 0.9 + q.z]; }, { tint: (i, j) => { const c = band(i, j * TAU); return [c.r * 0.85, c.g * 0.85, c.b * 0.85]; } })), many = 760;
  const fur = tufts(many, (k, p, m) => { const u = ((k + 0.5) / many) ** 0.9 * 0.97, a = k * 2.399963, q = tailAt(u); m.set(Math.sin(a), 0, Math.cos(a)); p.set(m.x * q.r, q.y, m.z * q.r + q.z); }, (p, m) => { const u = clamp01((-0.055 - p.y) / TAIL); return { long: mix(0.034, 0.02, u), wide: 0.0105, flat: 0.86, soft: 0.75, comb: [m.x * 0.25, -1, 0], hue: band(u, Math.atan2(m.x, m.z)) }; });
  return { solid, fur };
}

/* --------------------------------------------------------------- eyes -- */

/** A large dark wet eye: brown in its depth, a round of light where the sky is mirrored, warm below where the light goes through it. */
function eyeSkin() {
  return new THREE.ShaderMaterial({ fog: false, toneMapped: false, uniforms: { ...U, look: { value: new THREE.Vector2() }, shut: { value: 0 } },
    vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vW; void main() { vP = normalize(position); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * position); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `precision highp float; varying vec3 vP; varying vec3 vN; varying vec3 vW; uniform vec2 look; uniform vec3 airHue; uniform vec3 sunHue; uniform vec3 sunTo; uniform float beat;
void main() { vec3 V = normalize(cameraPosition - vW), n = normalize(vN); vec3 to = normalize(vec3(look.x * 0.55, look.y * 0.45, 1.0)); float a = acos(clamp(dot(vP, to), -1.0, 1.0)), F = pow(1.0 - max(0.0, dot(n, V)), 3.0);
  vec3 side = normalize(cross(to, vec3(0.0, 1.0, 0.0))), up = cross(side, to); vec2 q = vec2(dot(vP, side), dot(vP, up)); float ray = 0.5 + 0.5 * sin(atan(q.y, q.x) * 23.0 + 3.0 * sin(atan(q.y, q.x) * 7.0));
  vec3 c = vec3(0.018, 0.009, 0.007); float iris = smoothstep(1.02, 0.86, a), pupil = smoothstep(0.6, 0.53, a); vec3 warm = mix(vec3(0.05, 0.018, 0.008), vec3(0.5, 0.21, 0.05), smoothstep(0.3, -0.8, q.y / 0.8)) * (0.72 + 0.4 * ray); c = mix(c, warm, iris); c = mix(c, vec3(0.006, 0.004, 0.005), pupil); c *= mix(1.0, 0.45, smoothstep(0.1, 0.75, vP.y));
  // What it mirrors: the pale morning above, the dark green below.
  vec3 r = reflect(-V, n); float sky = smoothstep(-0.05, 0.75, r.y); c += airHue * (0.02 + 0.5 * F) * sky + vec3(0.05, 0.08, 0.02) * F * (1.0 - sky);
  vec3 k = normalize(vec3(-0.42, 0.62, 0.78)); float d = distance(normalize(reflect(-normalize(vec3(0.0, 0.0, 1.0)), vP)), k); vec2 g = vec2(vP.x + 0.27, vP.y - 0.33), g2 = vec2(vP.x - 0.27, vP.y + 0.3); float big = smoothstep(0.2, 0.155, length(g * vec2(1.0, 1.12))), small = smoothstep(0.085, 0.055, length(g2)), front = smoothstep(0.1, 0.4, vP.z); c = mix(c, vec3(1.0, 0.985, 0.94), big * front); c = mix(c, vec3(0.85, 0.9, 0.82), 0.72 * small * front); c += sunHue * pow(max(0.0, dot(n, normalize(V + sunTo))), 60.0) * 0.6;
  gl_FragColor = vec4(c + 0.0 * d, 1.0);
  #include <colorspace_fragment>
}` });
}
/** A lid: half a ball a little larger than the eye, that turns down over it; its edge dark, with a few lashes. */
function lidShape(upper) {
  const r = EYE.r * 1.055, s = upper ? 1 : -1, rows = 5, across = 14, c = new THREE.Color(), dark = hue('#2a1712'), g = net(rows, across, (i, j) => { const a = i * Math.PI * 0.5, b = j * TAU; /* the pole of the half ball is up; the rim lies level */ return [Math.sin(a) * Math.sin(b) * r, s * Math.cos(a) * r, Math.sin(a) * Math.cos(b) * r * s]; }, { tint: (i) => { c.copy(CREAM).lerp(HONEY, upper ? 0.45 : 0.15).multiplyScalar(0.9).lerp(dark, smooth((i - 0.86) / 0.1)); return [c.r, c.g, c.b]; } });
  const parts = [{ g: turnedOut(g) }], rim = net(14, 4, (i, j) => { const b = (i - 0.5) * Math.PI * 0.94, a = j * TAU, q = r * 1.012 + 0.0016 * Math.cos(a) * (0.4 + 0.6 * Math.cos(b)); return [Math.sin(b) * q, 0.0016 * Math.sin(a), Math.cos(b) * q]; }, { tint: () => dark }); parts.push({ g: turnedOut(rim) });
  if (upper) for (const s of [-1, 1]) for (let i = 0; i < 3; i += 1) { const b = s * (0.42 + i * 0.27), long = 0.0062 + 0.0022 * i, root = [Math.sin(b) * r * 1.01, 0, Math.cos(b) * r * 1.01]; parts.push({ g: net(3, 3, (k, j) => { const a = j * TAU, w = 0.0011 * (1 - k * 0.85), out = 1 + (long * k) / r; return [root[0] * out + Math.sin(b) * 0.005 * k * k + Math.cos(a) * w, 0.0052 * k * k + Math.sin(a) * w, root[2] * out]; }, { tint: () => dark }) }); }
  return joined(parts);
}

/* ------------------------------------------------- legs, feelers, tongue -- */

const ROUND = 6, LEG = 14, FEELER = 16, TONGUE = 30, COUNT = 6 * (LEG + 1) + 2 * (FEELER + 1) + TONGUE + 1;
/** Where each leg leaves the breast: [side, y, z], and where its foot stands by itself, seen from her. */
const HIPS = [[-1, 0.045], [1, 0.045], [-1, 0.004], [1, 0.004], [-1, -0.038], [1, -0.038]];
const STAND = [[-0.052, 0.12, 0.13], [0.052, 0.12, 0.13], [-0.105, 0.015, 0.128], [0.105, 0.015, 0.128], [-0.075, -0.115, 0.125], [0.075, -0.115, 0.125]];
class Threads {
  constructor(on) {
    const n = COUNT * (ROUND + 1), index = [], color = new Float32Array(n * 3), runs = [...Array(6).fill(LEG), FEELER, FEELER, TONGUE], c = new THREE.Color(); let row = 0; this.runs = runs;
    runs.forEach((steps, r) => { for (let i = 0; i <= steps; i += 1, row += 1) { const k = i / steps; if (r < 6) c.set('#4a3020').lerp(GOLD, 0.55 * Math.sin(k * 9.0) ** 2 * (k < 0.7 ? 0.5 : 0)).multiplyScalar(1.1); else if (r < 8) c.set('#3a2418').lerp(hue('#f0b040'), smooth((k - 0.93) / 0.05)).lerp(CREAM, 0.35 * (Math.sin(k * 60) > 0.6 ? 1 : 0) * (1 - k)); else c.set('#7a4a1c').lerp(hue('#e6ac4e'), 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(k * 90))); for (let j = 0; j <= ROUND; j += 1) color.set([c.r, c.g, c.b], (row * (ROUND + 1) + j) * 3); if (i < steps) for (let j = 0; j < ROUND; j += 1) { const a = row * (ROUND + 1) + j, b = a + ROUND + 1; index.push(a, a + 1, b, b, a + 1, b + 1); } } });
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(color, 3)); g.setIndex(index); this.mesh = quiet(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }))); this.mesh.frustumCulled = false; on.add(this.mesh); this.row = 0; this.line = Array.from({ length: TONGUE + 1 }, () => new THREE.Vector3());
  }
  begin() { this.row = 0; }
  /** One tube through the first `steps + 1` places of `line`, `wide(k)` thick. */
  tube(steps, wide) { const p = this.g.getAttribute('position'), n = this.g.getAttribute('normal'), L = this.line; N.set(0.3, 0.2, 1).normalize(); for (let i = 0; i <= steps; i += 1, this.row += 1) { T.subVectors(L[Math.min(steps, i + 1)], L[Math.max(0, i - 1)]).normalize(); N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-5) N.set(T.y, -T.x, 0.01); N.normalize(); B.crossVectors(T, N); const r = wide(i / steps); for (let j = 0; j <= ROUND; j += 1) { const a = (j / ROUND) * TAU, c = Math.cos(a), s = Math.sin(a), at = this.row * (ROUND + 1) + j; n.setXYZ(at, N.x * c + B.x * s, N.y * c + B.y * s, N.z * c + B.z * s); p.setXYZ(at, L[i].x + (N.x * c + B.x * s) * r, L[i].y + (N.y * c + B.y * s) * r, L[i].z + (N.z * c + B.z * s) * r); } } }
  end() { this.g.getAttribute('position').needsUpdate = true; this.g.getAttribute('normal').needsUpdate = true; }
  dispose() { this.g.dispose(); this.mesh.material.dispose(); }
}

/* -------------------------------------------------------------- crown -- */

/** The band of the crown: how wide, how high on her head, how deep. */
const RING = [0.047, 0.079, 0.039];
const JEWELS = [[-0.62, 0.0068], [-0.32, 0.0084], [0, 0.0112], [0.32, 0.0084], [0.62, 0.0068]];
/** Where the drops of her crown hang, on her head: also where the dew flies to. */
export const crownSpot = (i, out) => { const [a, r] = JEWELS[i], up = [0.018, 0.026, 0.036, 0.026, 0.018][i]; return out.set(Math.sin(a) * RING[0], RING[1] + up + r, Math.cos(a) * RING[2] - 0.012); };
export const JEWEL_COUNT = JEWELS.length, jewelSize = (i) => JEWELS[i][1];
function crownShape() {
  // A thin band of gold that rises to five points, each like a stalk that carries a drop.
  const parts = [], y0 = RING[1], wire = (at, w, steps, k0 = 0) => parts.push({ g: net(steps, 5, (i, j) => { at(i, V); at(Math.min(1, i + 0.02), W); at(Math.max(0, i - 0.02), T); W.sub(T).normalize(); N.set(V.x, 0.2, V.z + 0.016).normalize(); N.addScaledVector(W, -N.dot(W)).normalize(); B.crossVectors(W, N); const a = j * TAU, r = w * (1 - k0 * i); return [V.x + (N.x * Math.cos(a) + B.x * Math.sin(a)) * r, V.y + (N.y * Math.cos(a) + B.y * Math.sin(a)) * r, V.z + (N.z * Math.cos(a) + B.z * Math.sin(a)) * r]; }) }), ring = (a, y, out) => out.set(Math.sin(a) * RING[0], y, Math.cos(a) * RING[2] - 0.012);
  wire((k, o) => ring((k - 0.5) * 4.6, y0 - 0.004 * Math.cos((k - 0.5) * 4.6), o), 0.0036, 30); wire((k, o) => ring((k - 0.5) * 4.6, y0 + 0.0075 + 0.002 * Math.sin(k * 60), o), 0.002, 40);
  JEWELS.forEach(([a, r], i) => { const top = crownSpot(i, new THREE.Vector3()), foot = [a - 0.15, a + 0.15]; for (const f of foot) wire((k, o) => { ring(mix(f, a, k ** 0.7), mix(y0 + 0.006, top.y - r * 0.9, k ** 1.25), o); }, 0.0023, 7, 0.35); });
  for (let i = 0; i < 4; i += 1) { const a = (JEWELS[i][0] + JEWELS[i + 1][0]) / 2; parts.push({ g: new THREE.SphereGeometry(0.0042, 7, 6), m: new THREE.Matrix4().makeTranslation(Math.sin(a) * (RING[0] + 0.001), y0 + 0.012, Math.cos(a) * (RING[2] + 0.001) - 0.012) }); }
  return joined(parts);
}

/* ---------------------------------------------------------------- her -- */

/** For her two small friends (phulwari-friends.js): the same coat, the same wet eyes, the same lids. */
export { EYE, eyeSkin, furSkin, hue, lidShape, onBall, tufts };

export class Titli {
  constructor(set) {
    this.group = new THREE.Group(); this.body = new THREE.Group(); this.head = new THREE.Group(); this.group.add(this.body); set.add(this.group); this.body.add(this.head); this.head.rotation.order = 'YXZ'; this.wings = new Wings(this.body);
    const bare = this.bare = furSkin(false), hair = this.hair = furSkin(true), put = (on, { solid, fur }, casts) => { const a = new THREE.Mesh(solid, bare), b = quiet(new THREE.Mesh(fur, hair)); a.userData = { castShadow: casts, receiveShadow: false }; on.add(a, b); return [a, b]; };
    put(this.head, headShape(), true); put(this.body, bodyShape(), true); this.tail = put(this.body, tailShape(), true); this.tailHome = this.tail.map((m) => ({ p: m.geometry.getAttribute('position').array.slice(), n: m.geometry.getAttribute('normal').array.slice() })); this.bent = null;
    this.head.position.set(0, HEAD.y, HEAD.z); const ball = new THREE.SphereGeometry(EYE.r, 20, 14), upper = lidShape(true), lower = lidShape(false);
    this.eyes = [-1, 1].map((s) => { const g = new THREE.Group(), eye = quiet(new THREE.Mesh(ball, eyeSkin())), up = quiet(new THREE.Mesh(upper, bare)), low = quiet(new THREE.Mesh(lower, bare)); g.position.set(s * EYE.x, EYE.y, EYE.z); g.rotation.set(-0.02, s * EYE.turn, 0); g.add(eye, up, low); this.head.add(g); return { s, g, eye, up, low, u: eye.material.uniforms }; });
    this.mouth = this.lips(); this.threads = new Threads(this.body); this.crown = new THREE.Group(); this.crown.position.set(0, 0, 0); this.gold = new THREE.MeshStandardMaterial({ color: '#ffc648', metalness: 1, roughness: 0.24, emissive: '#7a4a08', emissiveIntensity: 0.55 }); this.crown.add(quiet(new THREE.Mesh(crownShape(), this.gold))); this.crown.rotation.x = 0.1; this.head.add(this.crown);
    this.powder = this.dusted(); this.now = {}; this.at = new THREE.Vector3(); this.sipped = Array.from({ length: TONGUE + 1 }, () => new THREE.Vector3());
  }

  /** Grains of pollen on the tip of her nose, between the eyes and the mouth. */
  dusted() {
    const parts = []; for (let i = 0; i < 26; i += 1) { const r = 0.0165 * Math.sqrt((i + 0.4) / 26), a = i * 2.4, x = Math.cos(a) * r * 1.15, y = -0.0165 + Math.sin(a) * r * 0.72, g = new THREE.OctahedronGeometry(0.0026 + 0.0018 * some(i, 41), 0); g.translate(x, y, this.skinAt(x, y) + 0.001); g.setIndex(Array.from({ length: g.getAttribute('position').count }, (_, q) => q)); parts.push({ g }); }
    const m = quiet(new THREE.Mesh(joined(parts), new THREE.MeshStandardMaterial({ color: '#ffb81c', emissive: '#c26a00', emissiveIntensity: 0.55, roughness: 0.6 }))); m.visible = false; this.head.add(m); return m;
  }
  /** How far out her face is at (x, y). */
  skinAt(x, y) { const r = HEAD.r, [sx, sy, sz] = SKULL, nx = x / (r * sx), ny = y / (r * sy), nz = Math.sqrt(Math.max(0.01, 1 - nx * nx - ny * ny)), snout = 0.09 * Math.exp(-((nx / 0.42) ** 2) - (((ny + 0.42) / 0.3) ** 2)), cheek = 0.05 * Math.exp(-(((Math.abs(nx) - 0.55) / 0.25) ** 2) - (((ny + 0.34) / 0.25) ** 2)); return nz * r * sz * (1 + snout + cheek) + 0.0042; }
  /** The mouth: what is dark inside it, and a fine line of lip round it. */
  lips() { const n = 13, g = new THREE.BufferGeometry(), index = [], c = new Float32Array(n * 6 * 3), dark = hue('#4a1518'), tongue = hue('#d9665c'), lip = hue('#7a3a2a'); for (let r = 0; r < 6; r += 1) for (let i = 0; i < n; i += 1) { const q = r === 1 ? dark.clone().lerp(tongue, 0.75 * Math.sin((Math.PI * i) / (n - 1))) : r < 2 ? dark : lip; c.set([q.r, q.g, q.b], (r * n + i) * 3); } for (const [a, b] of [[0, 1], [2, 3], [4, 5]]) for (let i = 0; i < n - 1; i += 1) index.push(a * n + i, b * n + i, a * n + i + 1, b * n + i, b * n + i + 1, a * n + i + 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 18), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(index); const m = quiet(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }))); m.frustumCulled = false; this.head.add(m); return m; }
  /** `smile`: how far the corners go up; `open`: how far it is open. */
  say(smile, open) {
    const n = 13, p = this.mouth.geometry.getAttribute('position'), w = MOUTH.wide * 0.8 * (1 + 0.2 * smile - 0.3 * open), skin = (x, y) => this.skinAt(x, y), put = (at, x, y, up = 0) => p.setXYZ(at, x, y, skin(x, y) + up);
    for (let i = 0; i < n; i += 1) { const k = (i / (n - 1)) * 2 - 1, x = k * w, bow = MOUTH.y + 0.0105 * smile * k * k, room = Math.sqrt(Math.max(0, 1 - k * k)), hi = bow + 0.0025 * open * room - 0.001 * (1 - Math.min(1, Math.abs(k) * 3)), lo = bow - (0.0004 + 0.0125 * open) * room, t = 0.0009 * (0.35 + 0.75 * room); put(i, x, hi); put(n + i, x, lo); put(2 * n + i, x * 1.05, hi + t, 0.0008); put(3 * n + i, x * 1.05, hi - t * 0.5, 0.0008); put(4 * n + i, x * 1.05, lo + t * 0.4, 0.0008); put(5 * n + i, x * 1.05, lo - t * 1.1, 0.0008); } p.needsUpdate = true;
  }
  /** How each lid lies: `lid` 0 open to 1 shut, `low` how far the lower one comes up (a smile of the eyes). */
  look(lid, low, gx, gy, glee = 0, down = 0) { const bow = -0.4 - 0.8 * down; for (const e of this.eyes) { /* `glee`: shut with joy: the lower lid comes up and over the middle, and the line between the two is a bow. `down`: how far her face is bent down; then the lids give way, so that we still see a bow, and wide eyes when they are open */ const over = mix(mix(-0.92 - 0.6 * down, 0.12, lid), bow, glee), under = mix(mix(0.88, 0.1 + 0.02, Math.max(low * 0.45, lid * 0.96)), bow, glee); e.up.rotation.x = over + 0.06 * gy * -1; e.low.rotation.x = under; e.up.rotation.z = -e.s * 0.34 * (1 - lid) * (1 - glee); e.low.rotation.z = e.s * 0.1 * (1 - glee); e.u.look.value.set(clamp(gx - e.s * EYE.turn * 0.72, -1.2, 1.2), gy); } }

  /** The hind body, bent by `a` towards her belly (or back), more and more to its end. */
  bend(a) { if (this.bent !== null && Math.abs(a - this.bent) < 0.002) return; this.bent = a; this.tail.forEach((m, q) => { const { p, n } = this.tailHome[q], P = m.geometry.getAttribute('position'), O = m.geometry.getAttribute('normal'); for (let i = 0; i < P.count; i += 1) { const y = p[i * 3 + 1], k = clamp01((-0.03 - y) / TAIL), t = a * k, c = Math.cos(t), s = Math.sin(t), y1 = y + 0.03, z1 = p[i * 3 + 2]; P.setXYZ(i, p[i * 3], -0.03 + y1 * c + z1 * s, z1 * c - y1 * s); O.setXYZ(i, n[i * 3], n[i * 3 + 1] * c + n[i * 3 + 2] * s, n[i * 3 + 2] * c - n[i * 3 + 1] * s); } P.needsUpdate = true; O.needsUpdate = true; }); }

  /**
   * Her as she is now. `s`: { at, turn: [pitch, yaw, roll], size, angles, sweep, puff, bend, head: [pitch, yaw, roll], lid, low, gaze: [x, y], smile, open,
   * legs: 0 tucked up to 1 standing, feelers: [forward, apart, quiver], tongue: 0 coiled to 1 out, lit: [3], leaf, glitter, crown, sunny }.
   */
  show(s, clock) {
    const { group, body, head, wings } = this; group.position.set(...s.at); group.rotation.set(s.turn[0], s.turn[1], s.turn[2], 'YXZ'); group.scale.setScalar(s.size); wings.pose(s.angles, s.sweep, s.puff, s.tuck); wings.u.lit.value.set(...s.lit); wings.u.leaf.value = s.leaf; wings.u.glitter.value = s.glitter; wings.u.sunny.value = s.sunny; wings.u.through.value = s.through ?? 0;
    this.bend(s.bend); head.rotation.set(s.head[0] * (1 - s.tuck), s.head[1] * (1 - s.tuck), s.head[2] * (1 - s.tuck)); head.position.set(0, HEAD.y - 0.04 * s.tuck, HEAD.z - 0.03 * s.tuck); head.scale.setScalar(1 - 0.22 * s.tuck); this.look(s.lid, s.low, s.gaze[0], s.gaze[1], s.glee ?? 0, clamp01(s.turn[0] + s.head[0]) * (1 - s.tuck)); this.powder.visible = (s.powder ?? 0) > 0.02; this.powder.scale.setScalar(Math.max(0.001, s.powder ?? 0)); this.say(s.smile, s.open); this.crown.visible = s.crown > 0.01; this.crown.scale.setScalar(Math.max(0.001, s.crown)); void body;
    const L = this.threads, line = L.line; L.begin();
    HIPS.forEach(([side, y], i) => {
      // Hip, knee, ankle, foot: tucked up under the breast in the air, on the ground when she sits.
      const st = STAND[i], quiver = 0.006 * Math.sin(clock * 5.3 + i * 1.7) * (1 - s.legs), hx = side * 0.026, hz = 0.044, fx = mix(side * (0.03 + 0.008 * (i >> 1)), st[0], s.legs) + quiver, fy = mix(y - 0.07 - 0.012 * (i >> 1), st[1], s.legs), fz = mix(0.058, st[2], s.legs) + quiver, kx = mix(side * 0.046, (hx + fx) / 2 + side * 0.044, s.legs), ky = mix(y - 0.004, (y + fy) / 2 + 0.02 * (i < 2 ? 1 : i < 4 ? 0.2 : -1), s.legs), kz = mix(0.071, 0.062, s.legs);
      const foot = [fx, fy, fz], toe = [fx + side * 0.016 * s.legs, fy + (i < 2 ? 0.014 : i < 4 ? 0.004 : -0.014) - 0.012 * (1 - s.legs), fz + 0.004 * s.legs], hip = [hx, y, hz], knee = [kx, ky, kz], along = (p, q, k) => p.map((v, n) => mix(v, q[n], k));
      // Two straight bones and a short round knee between them; the same, smaller, at the foot.
      const k0 = along(knee, hip, 0.16), k1 = along(knee, foot, 0.16), f0 = along(foot, knee, 0.12), bend = (p, m, q, k) => along(along(p, m, k), along(m, q, k), k), put = (q, p) => line[q].set(p[0], p[1], p[2]);
      for (let q = 0; q <= 3; q += 1) put(q, along(hip, k0, q / 3)); for (let q = 1; q <= 5; q += 1) put(3 + q, bend(k0, knee, k1, q / 5)); for (let q = 1; q <= 2; q += 1) put(8 + q, along(k1, f0, q / 2)); for (let q = 1; q <= 4; q += 1) put(10 + q, bend(f0, foot, toe, q / 4));
      L.tube(LEG, (k) => (k > 0.99 ? 0.0003 : k < 0.22 ? mix(0.005, 0.0042, k / 0.22) : k < 0.58 ? 0.0042 + 0.0007 * Math.sin((Math.PI * (k - 0.22)) / 0.36) : mix(0.0036, 0.0016, (k - 0.58) / 0.42)));
    });
    // The feelers: out of the brow, up and apart in a bow, a knob at the end. They follow late and feel about.
    const qh = Q.copy(head.quaternion); for (const side of [-1, 1]) { const [fore, apart, quiver] = s.feelers, own = Math.sin(clock * 1.9 + side * 1.2) * 0.1 + quiver * 0.12 * Math.sin(clock * 17 + side * 2); for (let i = 0; i <= FEELER; i += 1) { const k = i / FEELER, a = apart + own + side * 0.03, b = fore + 0.16 * Math.sin(clock * 1.3 + side) + quiver * 0.08 * Math.sin(clock * 13 + side), l = 0.245 * k; V.set(side * (0.021 + l * Math.sin(a * (0.55 + 0.6 * k))), 0.068 + l * Math.cos(a * (0.4 + 0.7 * k)) * Math.cos(b * k), 0.036 + l * (0.42 * (1 - k * 0.55) + Math.sin(b * k * 1.1))); line[i].copy(V).applyQuaternion(qh).add(head.position); } L.tube(FEELER, (k) => (k > 0.99 ? 0.0006 : k > 0.86 ? 0.0042 + 0.0062 * Math.sin(Math.PI * clamp01((k - 0.84) / 0.18)) ** 0.8 : mix(0.0036, 0.0022, k))); }
    // The tongue: a watch spring under the chin, or a fine tube that reaches down into a flower.
    { const o = s.tongue, long = 0.26, step = long / TONGUE; let x = 0, y = -0.052 - 0.006 * (1 - o), z = 0.079 - 0.036 * (1 - o), dir = -0.4; // coiled up it lies in the fur under her chin
      for (let i = 0; i <= TONGUE; i += 1) { const k = i / TONGUE; line[i].set(x, y, z).applyQuaternion(qh).add(head.position); /* `dir`: 0 is forward, -pi/2 down */ const coil = -(0.16 + 0.75 * k * k + 0.42) * (1 - o), bow = -0.05 * Math.sin(k * 5) * o; dir += coil + bow; const reach = mix(0.0072 * (1 - 0.6 * k), step, o); y += Math.sin(mix(dir, -1.35 + 0.3 * k, o)) * reach; z += Math.cos(mix(dir, -1.35 + 0.3 * k, o)) * reach; } 
      // Down to the nectar: with a knee, as they do, and exactly into the heart of the flower. `sip`: where that is, in the numbers of the set.
      if (s.sip && o > 0.01) { group.updateMatrixWorld(true); const to = body.worldToLocal(group.parent.localToWorld(SIP.set(...s.sip))), q = smooth(o / 0.14), p0 = KNEE.copy(line[0]).clone(); KNEE.lerp(to, 0.3); KNEE.y += 0.012; KNEE.z += 0.05;
        // It unrolls from its root: what is out already reaches towards the flower, the rest is still a coil at its end, smaller and smaller, like the spring of a watch.
        const e = smooth(o), on = (k, out) => { const m = 1 - k; return out.copy(p0).multiplyScalar(m * m).addScaledVector(KNEE, 2 * m * k).addScaledVector(to, k * k); }, end = on(e, W).clone(), T1 = on(Math.min(1, e + 0.02), T).sub(on(Math.max(0, e - 0.02), B)).normalize().clone(), /* the coil lies flat before us */ up = N.set(1, 0.3, 0.35).addScaledVector(T1, -(T1.x + 0.3 * T1.y + 0.35 * T1.z)).normalize().clone(), left = 1 - e, R0 = 0.046 * left ** 0.6, turns = 2.4 * left ** 0.4;
        for (let i = 1; i <= TONGUE; i += 1) { const k = i / TONGUE; if (k <= e || left < 0.02) on(k, V); else { const u = (k - e) / left, a = u * turns * TAU, r = R0 * (1 - 0.8 * u); V.copy(end).addScaledVector(up, R0 - r * Math.cos(a)).addScaledVector(T1, r * Math.sin(a)); } line[i].lerp(V, q); } } this.sipped.forEach((p, i) => p.copy(line[i])); L.tube(TONGUE, (k) => mix(0.0036, 0.0024, k) * (1 + 1.3 * smooth(o * 3))); }
    L.end(); group.updateMatrixWorld(true);
  }
  /** A place in her tongue, `k` from its end (0) up to her mouth (1), in the numbers of the set. */
  tongue(k, out, set) { const n = this.sipped.length - 1, at = clamp01(1 - k) * n, i = Math.min(n - 1, Math.floor(at)); out.copy(this.sipped[i]).lerp(this.sipped[i + 1], at - i); return set.worldToLocal(this.body.localToWorld(out)); }
  /** A place on her crown, in the numbers of the set. */
  jewel(i, out, set) { crownSpot(i, out); return set.worldToLocal(this.crown.localToWorld(out)); }
  remove() { this.group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.group.removeFromParent(); this.threads.dispose(); hairs?.dispose(); hairs = null; letWingsGo(); }
}
export { PAST, M };
