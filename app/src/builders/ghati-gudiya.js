/**
 * The girl of five who counts the flowers in "गिनती 1 से 20" (ghati.js). Body, face and hair move as those of the finished girl of "What time is it?"
 * (samay-ladki.js, used as it is); her own are her rounder, younger face, her peacock-blue frock with small white flowers, her knitted waistcoat
 * of the hills, the way she holds up her fingers so that each number is true, and the wreath she gets. Registers nothing.
 */
import { Ladki, SIZE, SOLE } from './samay-ladki.js';
import { seated } from './samay-chaal.js';
import { TAU, V, blend, clamp01, joined, mix, net, numbers, patch, quiet, rgb, shady, smooth, some, tone } from './ghati-stuff.js';

/** Younger: cheeks fuller and lower, chin and nose small. */
const YOUNG = ([x, y, z]) => { const s = Math.sign(x), a = Math.abs(x), cheek = Math.exp(-(((a - 0.52) / 0.30) ** 2) - (((y + 0.36) / 0.26) ** 2)) * smooth((z - 0.05) / 0.4), nose = Math.exp(-((x / 0.14) ** 2) - (((y + 0.24) / 0.12) ** 2)) * smooth((z - 0.6) / 0.15), chin = Math.exp(-((x / 0.32) ** 2) - (((y + 0.80) / 0.20) ** 2)) * smooth((z - 0.1) / 0.3); return [s * a * (1 + 0.050 * cheek), y + 0.030 * chin + 0.010 * nose, z + 0.022 * cheek - 0.020 * nose - 0.010 * chin]; };

/** The cloth of her frock: peacock blue with small white flowers, woven. */
const cloth = () => { const hex = (h) => { const c = new THREE.Color(h).convertLinearToSRGB(); return [c.r, c.g, c.b]; }, BASE = hex('#177e8f'), DEEP = hex('#0f6677'), WHITE = hex('#fff6e2'), HEART = hex('#f6a821'), LEAF = hex('#6fc0a0'), lay = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
  return numbers(256, 256, (u, v) => { let c = lay(BASE, DEEP, 0.4 * (0.5 + 0.5 * Math.sin(u * TAU * 64) * Math.sin(v * TAU * 64)) + 0.3 * some(Math.floor(u * 64) + 97 * Math.floor(v * 64))); for (const [x, y, r] of [[0.25, 0.25, 0.078], [0.75, 0.75, 0.078], [0.75, 0.25, 0.030], [0.25, 0.75, 0.030]]) { const a = u - x, b = v - y, d = Math.hypot(a, b), w = Math.atan2(b, a); if (r > 0.05) for (const q of [0.7, 2.9]) { const X = a - Math.cos(q) * 0.115, Y = b - Math.sin(q) * 0.115, p = X * Math.cos(q) + Y * Math.sin(q), o = -X * Math.sin(q) + Y * Math.cos(q); c = lay(c, LEAF, (1 - Math.hypot(p / 0.042, o / 0.018)) * 6); } c = lay(c, WHITE, (r * (0.62 + 0.38 * Math.abs(Math.cos(w * 2.5)) ** 0.7) - d) / 0.01); c = lay(c, HEART, (r * 0.3 - d) / 0.008); } return [...c, 1]; }, { srgb: true, repeat: true }); };

/* ---------------------------------------------------------------- skirt -- */
/**
 * When she sits, her skirt is a cloth over her lap: from the waist it comes down onto the thighs, goes forward over them, and falls over the knees and at
 * both sides, softer and softer to the hem. `a`: the way round (0 is in front), `l`: how far down the cloth (0 the waist, 1 the hem). All in her own units.
 */
const DRAPE = /* glsl */`
float roll(float over, float r, out float down) { float e = max(over, 0.0), q = min(e / r, 1.5708); down = r * (1.0 - cos(q)) + max(e - r * 1.5708, 0.0); return min(over, 0.0) + r * sin(q) + 0.10 * max(e - r * 1.5708, 0.0); }
vec3 drape(float a, float l, vec3 waist, float fold) {
  vec3 hip = 0.5 * (limb[0] + limb[3]), knee = 0.5 * (limb[1] + limb[4]); float c = cos(a), s = sin(a), front = smoothstep(-0.25, 0.45, c), low = smoothstep(0.0, 0.34, l), way = max(0.0, l - 0.16) / 0.84;
  float wave = (0.045 * sin(a * 7.0 + 0.6) + 0.030 * sin(a * 12.0 + 2.0)) * way * way + fold * 0.45 * way;
  float far = mix(0.60 + 0.30 * l, 0.62 + (knee.z + 0.52 - waist.z - 0.62) * way, front), wide = 0.60 + 0.86 * way * mix(0.75, 1.0, front);
  float down1, down2, x = s * (wide + wave), z = c * (far + wave), X = roll(abs(x) - (abs(limb[1].x) + 0.10), 0.22, down1) + abs(limb[1].x) + 0.10, Z = roll(waist.z + z - (knee.z - 0.02), 0.25, down2) + knee.z - 0.02;
  float along = clamp((Z - hip.z) / (knee.z - hip.z), 0.0, 1.0), lap = mix(hip.y + 0.35, knee.y + 0.275, along) - 0.075 * exp(-pow(X / 0.17, 2.0)) * smoothstep(0.25, 1.0, along);
  float y = mix(waist.y - 1.0 * l, lap - down1 - down2, low); y = mix(waist.y - (waist.y - seat.x - 0.05) * smoothstep(0.0, 0.62, l) - 0.05 * way, y, front); float floor1 = seat.x + 0.05 + 0.03 * sin(a * 9.0) * way, inside = smoothstep(knee.z - 0.05, knee.z - 0.35, Z); y = mix(y, max(y, floor1), inside);
  return vec3(sign(s) * X, y, Z);
}
void sit(inout vec3 at, out vec3 way) {
  way = vec3(0.0); if (kind > 3.5 || position.y > -2.70 || seat.y < 0.001) return;
  vec3 waist = (getBoneMatrix(39.0) * vec4(0.0, -2.70, -0.22, 1.0)).xyz; float a = atan(position.x, position.z + 0.22), l = clamp((-2.70 - position.y) / 2.15, 0.0, 1.0), fold = length(vec2(position.x, position.z + 0.22)) - mix(0.60, 1.12, l), k = seat.y * smoothstep(0.02, 0.16, l);
  vec3 p = drape(a, l, waist, fold), da = drape(a + 0.11, l, waist, 0.0) - drape(a - 0.11, l, waist, 0.0), dl = drape(a, min(1.0, l + 0.08), waist, 0.0) - drape(a, l - 0.08, waist, 0.0); way = normalize(cross(dl, da)); if (dot(way, vec3(sin(a) * 0.6, 0.7, cos(a) * 0.6)) < 0.0) way = -way; way = normalize(way + vec3(0.0, 0.30, 0.12)); at = mix(at, p, k); way *= k;
}`;
/** The same cloth for its picture and for its shadow. */
const lay = (text, seen) => { const a = text.indexOf('/* when she sits, her skirt lies'), b = text.indexOf('seat.y); }', a) + 10; if (a < 0 || b < 10) console.warn('[ghati] the seat line of the frock is not found'); return text.slice(0, a) + `{ vec3 way; sit(transformed, way); ${seen ? 'if (dot(way, way) > 0.0) vNormal = normalize(mix(vNormal, normalize(normalMatrix * way), length(way)));' : ''} }` + text.slice(b); };

/* ------------------------------------------------------------- fingers -- */
const UP = [-0.03, -0.02, 0.03, 0.01], SHUT = [0, 1.32, 1.42, 0.85], APART = [0, 0.20, 0.045, -0.115, -0.27];
/** The fingers of one hand that shows `n` (0 to 5): first, middle, ring, little, and the thumb last. */
export const fingersFor = (n) => [n > 4 ? [0.52, -0.12, -0.05, -0.05] : [-0.30, 0.72, 0.62, 0.55], ...[1, 2, 3, 4].map((f) => (n >= f ? [n === 1 ? 0.02 : APART[f] * (n < 4 ? 0.9 : 1), ...UP.slice(1)] : SHUT))];
/** An arm held up beside her face, its palm to the child. `s`: 1 her left, -1 her right; `up`, `near`, `out`: a little more or less. */
export const showing = (s, n, { up = 0, near = 0, out = 0 } = {}) => ({ at: [s * (s < 0 ? 1.96 : 1.76) + s * out, -1.38 + up, 1.12 + near], along: [s * 0.13, 1, 0.02], palm: [s * -0.02, 0, 1], elbow: [s * 0.55, -1, 0.1], hand: fingersFor(n), lift: 0.05, free: 1, big: 1.42 });
/** Both hands show `n` (1 to 10): up to five with her right hand (`hand` -1) or her left, from six with both. */
export const count = (n, rest, o = {}) => (n > 5 ? [showing(1, n - 5, o), showing(-1, 5, o)] : [rest[0], showing(-1, n, o)]);
/** Hands that lie in her lap. */
export const LAP = [1, -1].map((s) => ({ at: [s * 0.36, -3.42, 1.02], along: [s * -0.55, -0.22, 0.8], palm: [s * 0.1, -1, -0.1], elbow: [s * 0.7, -0.3, -0.7], hand: [[0, 0.16, 0.14, 0.1], [0.02, 0.22, 0.3, 0.16], [0, 0.28, 0.34, 0.18], [0, 0.32, 0.36, 0.2], [-0.03, 0.34, 0.36, 0.2]] }));

/** The wreath: small white flowers with golden hearts and leaves, on her hair. */
function wreath() {
  const parts = [], WHITE = rgb('#fff4e4'), BLUSH = rgb('#ffd3d6'), GOLD = rgb('#ffb31f'), LEAF = rgb('#5d9a3c'), DARK = rgb('#3d7a2e'), n = 15, one = new THREE.Object3D();
  const petal = (long, wide) => net(2, 2, (i, j) => { const x = j * 2 - 1, w = wide * Math.sin(Math.PI * (0.16 + 0.74 * i)) ** 0.7; return [x * w, i * long, 0.10 * long * Math.sin(i * 2.4) + 0.25 * w * x * x]; });
  for (let k = 0; k < n; k += 1) { /* from the middle in front to both sides, so that it can grow */ const i = k % 2 ? (k + 1) / 2 : -k / 2, a = (i / n) * TAU, size = 0.98 + 0.22 * some(i, 5), rx = 0.90, rz = 0.86, p = V(Math.sin(a) * rx, 0.52 + 0.055 * Math.sin(i * 2.4) - 0.11 * Math.cos(a), Math.cos(a) * rz - 0.02), d = V(Math.sin(a) / rx, 0.62, Math.cos(a) / rz).normalize(); one.position.copy(p); one.up.set(0, 1, 0); one.lookAt(p.clone().add(d)); one.rotateZ(some(i, 6) * 2); one.updateMatrix(); const M = one.matrix.clone();
    for (let q = 0; q < 5; q += 1) parts.push({ g: petal(0.135 * size, 0.062 * size), m: M.clone().multiply(new THREE.Matrix4().makeRotationZ((q / 5) * TAU)).multiply(new THREE.Matrix4().makeRotationX(0.42)), tint: tone(WHITE, BLUSH, some(i, 7) * 0.8) }); parts.push({ g: new THREE.IcosahedronGeometry(0.036 * size, 0), m: M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.022)), tint: GOLD });
    for (const s of [-1, 1]) parts.push({ g: petal(0.20, 0.052), m: M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.035)).multiply(new THREE.Matrix4().makeRotationZ(s * 1.6 + some(i, 8) - 0.5)).multiply(new THREE.Matrix4().makeRotationX(0.25)), tint: tone(LEAF, DARK, some(i * 2 + s, 9)) }); }
  return joined(parts);
}

export class Gudiya extends Ladki {
  constructor(set) {
    super(set); this.group.name = 'girl'; this.face.shape = YOUNG; this.hair.stuff.color.set('#2a1810'); this.ribbon = '#e2452f';
    const { body } = this, d = body.dress; body.map.dispose(); body.map = d.map = cloth(); const before = d.onBeforeCompile; d.onBeforeCompile = (s) => { before(s); s.uniforms.map = { value: body.map }; s.vertexShader = lay(patch(s.vertexShader, [['#include <skinning_pars_vertex>', `#include <skinning_pars_vertex>\n${DRAPE}`]]), true); s.fragmentShader = patch(s.fragmentShader, [['#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (vKind < 0.5 && vLie.y < -2.66) { normal = normalize(vNormal); if (dot(normal, vViewPosition) < 0.0) normal = -normal; }'], ['#include <alphamap_fragment>', /* glsl */`#include <alphamap_fragment>
if (vKind < 0.5 && vLie.y < -2.66) diffuseColor.rgb = texture2D(map, vec2(atan(vLie.x, vLie.z + 0.22) * 0.80, vLie.y) * 1.55).rgb; /* her skirt: the flowers go round with the cloth */
{ /* a knitted waistcoat: cream wool with a red and a green line, open in front */ float back = step(vLie.z, -0.05), ax = abs(vLie.x), e = 0.010; if (vKind < 0.5 && vLie.y > -2.62 && vLie.y < -0.98) { float edge = 0.12 + 0.10 * smoothstep(-1.7, -1.1, vLie.y), on = max(back, smoothstep(edge - e, edge + e, ax)) * smoothstep(-2.56 - e, -2.56 + e, vLie.y) * (1.0 - smoothstep(0.93, 0.95, ax));
    vec2 q = vec2(vLie.x * 15.0 + vLie.z * 15.0, vLie.y * 17.0); float row = floor(q.y), v1 = abs(fract(q.x) - 0.5), knit = smoothstep(0.02, 0.35, abs(fract(q.y + v1 * 1.1) - 0.5)); vec3 wool = vec3(0.80, 0.66, 0.44); float y = -2.56; float band = smoothstep(0.025, 0.018, abs(vLie.y - y - 0.13) - 0.022), band2 = smoothstep(0.025, 0.018, abs(vLie.y - y - 0.235) - 0.012), rim = (1.0 - back) * smoothstep(0.052, 0.044, ax - edge) + smoothstep(0.055, 0.045, vLie.y - y); wool = mix(wool, vec3(0.58, 0.055, 0.035), clamp(band + rim, 0.0, 1.0)); wool = mix(wool, vec3(0.055, 0.21, 0.10), band2 * (1.0 - rim)); diffuseColor.rgb = mix(diffuseColor.rgb, wool * mix(0.66, 1.08, knit), on); } else if (vKind > 2.5 && vKind < 3.5) diffuseColor.rgb = vec3(0.72, 0.42, 0.10); else if (vKind > 4.5 && vKind < 5.5) diffuseColor.rgb = vec3(0.26, 0.10, 0.045); }`]]); }; d.customProgramCacheKey = () => 'ghati-frock';
    const e = this.fall = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); e.onBeforeCompile = (s) => { s.uniforms.seat = body.seat; s.uniforms.limb = body.limb; s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute float kind; uniform vec2 seat; uniform vec3 limb[6];'], ['#include <skinning_pars_vertex>', `#include <skinning_pars_vertex>\n${DRAPE}`], ['#include <skinning_vertex>', '#include <skinning_vertex>\n{ vec3 way; sit(transformed, way); }']]); }; e.customProgramCacheKey = () => 'ghati-fall';
    const g = this.crown = wreath(), m = this.crownStuff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, envMapIntensity: 0.5 }); this.wreath = quiet(new THREE.Mesh(g, m), true); this.wreath.visible = false; this.head.add(this.wreath);
  }
  /** As with her sister; `sit`: the height of the seat (metres over where she stands), `wreath`: how many of its five parts she has, 0 to 5; the newest comes softly. */
  pose(s, clock, sec) {
    const p = { ...s }; if (s.sit !== undefined) { const h = seated(s.sit); p.seat = [s.sit / SIZE + SOLE, 1]; p.hips = h.map((v, i) => v + (s.hips?.[i] ?? 0)); p.feet ??= [{ at: [0.31, 0, 0.0], toe: 0, out: 0.08 }, { at: [-0.31, 0, 0.0], toe: 0, out: 0.08 }]; }
    p.face = { smile: 0.95, ...s.face }; super.pose(p, clock, sec); if (this.body.done && !this.body.gown.customDepthMaterial) this.body.gown.customDepthMaterial = this.fall; this.grow(s.arms); this.hair.cloth.color.set(this.ribbon); const k = s.wreath ?? 0, on = this.wreath.visible = k > 0.01; if (on) { const n = Math.ceil(k - 1e-6), part = n - k; this.crown.setDrawRange(0, (this.crown.index.count / 5) * n); this.wreath.scale.setScalar(1 + 0.10 * Math.sin(Math.PI * (1 - part)) * (part > 0)); this.wreath.position.y = 0.16 + (n === 1 ? 0.30 * smooth(part) : 0); }
  }
  /** Hands that count are held out to the child: they are a little larger then (`big`), about the wrist. */
  grow(arms) {
    const { body } = this; if (!body.done || !arms) return; const m = new THREE.Matrix4(), a = V(); arms.forEach((q, i) => { const k = q.big ?? 1; if (Math.abs(k - 1) < 0.002) return; const { ids, fingers } = body.arms[i], B = body.bones; a.setFromMatrixPosition(B[ids.hand].matrixWorld); m.makeTranslation(a.x, a.y, a.z).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-a.x, -a.y, -a.z)); for (const id of [ids.hand, ...fingers.flatMap((f) => f.ids)]) B[id].matrixWorld.premultiply(m); });
  }
  remove() { super.remove(); this.fall.dispose(); this.crown.dispose(); this.crownStuff.dispose(); }
}
export { SIZE, blend, shady };
