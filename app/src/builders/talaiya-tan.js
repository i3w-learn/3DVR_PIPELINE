/**
 * One of the children of "Take away: frogs on the pond" (talaiya.js), whole: bones, skin, clothes, and on top the head with face, eyes and hair.
 *
 * The shapes come from tools/build/talaiya-body.js (assets/textures/talaiya_body_<who>.bin). `pose()` is told where the feet, the hips, the hands and the
 * head are to be, all in metres in this person's own space (0 on the floor between the feet, +z straight ahead, +x to their left); knees and
 * elbows follow. Two nets each: `near` for the one who is named, `far` for the others; the shadow is thrown by a third, plain one that is not seen.
 */
import { Aankhen } from './talaiya-aankh.js';
import { Baal } from './talaiya-baal.js';
import { Chehra, skinStuff } from './talaiya-chehra.js';
import { blend, clamp, lists, patch, picture, shady } from './talaiya-jan.js';
import { joined } from './talaiya-cheez.js';

/** How the fingers are held: thumb, first, middle, ring, little, each [apart, first joint, second, third]. */
export const HANDS = {
  soft: [[0, 0.16, 0.14, 0.1], [0.02, 0.22, 0.3, 0.16], [0, 0.28, 0.34, 0.18], [0, 0.32, 0.36, 0.2], [-0.03, 0.34, 0.36, 0.2]],
  open: [[0.18, -0.12, -0.05, -0.06], [0.13, -0.05, 0.05, 0.02], [0.03, -0.04, 0.05, 0.02], [-0.07, -0.03, 0.06, 0.03], [-0.19, -0.02, 0.07, 0.03]],
  flat: [[0.05, 0.02, 0.04, 0], [0.03, 0.06, 0.08, 0.04], [0, 0.07, 0.08, 0.04], [-0.01, 0.07, 0.09, 0.05], [-0.04, 0.06, 0.1, 0.05]],
  point: [[0, 0.5, 0.45, 0.35], [0, 0.02, 0.12, 0.08], [0, 0.95, 1.25, 0.7], [0, 1.1, 1.35, 0.8], [0, 1.15, 1.3, 0.8]],
  cup: [[0.06, 0.16, 0.12, 0.08], [0.03, 0.34, 0.34, 0.22], [0, 0.38, 0.36, 0.24], [0, 0.4, 0.38, 0.24], [-0.03, 0.4, 0.38, 0.24]],
  hold: [[-0.04, 0.42, 0.42, 0.3], [0.02, 0.72, 0.8, 0.42], [0, 0.8, 0.88, 0.46], [0, 0.86, 0.92, 0.48], [0, 0.9, 0.9, 0.46]],
  fist: [[-0.06, 0.55, 0.6, 0.4], [0.0, 1.15, 1.35, 0.8], [0, 1.2, 1.35, 0.8], [0, 1.22, 1.35, 0.8], [0, 1.2, 1.3, 0.8]],
  grasp: [[-0.10, 0.62, 0.50, 0.35], [0.02, 0.95, 1.10, 0.55], [0, 1.0, 1.12, 0.55], [0, 1.02, 1.12, 0.55], [0, 1.0, 1.08, 0.52]],
  pinch: [[-0.02, 0.42, 0.34, 0.3], [0, 0.72, 0.62, 0.3], [0, 0.6, 0.66, 0.34], [0, 0.46, 0.56, 0.3], [-0.05, 0.36, 0.46, 0.26]],
  thumb: [[0.3, -0.25, -0.15, -0.2], [0, 1.15, 1.35, 0.8], [0, 1.2, 1.35, 0.8], [0, 1.22, 1.35, 0.8], [0, 1.2, 1.3, 0.8]],
};
const hue = (h) => new THREE.Color(h), v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]), NONE = '#000000';
/** What each garment is like: colour (white where the painted cloth is seen), `print` how many tiles a metre, the hem's colour and width in metres, how rough, metal, knitted. Kinds 6, 7, 8 are bangles and a watch. */
const plain = (c, more = {}) => ({ c, print: 0, rim: NONE, wide: 0, rough: 0.86, metal: 0, knit: 0, ...more }), printed = (n, more = {}) => plain('#ffffff', { print: n, ...more }), GOLD = plain('#c8892b', { rough: 0.32, metal: 0.9 });
const WEAR = {
  munia: [printed(4.8, { rim: '#fbeed2', wide: 0.013 }), plain('#f6ead2'), null, plain('#f0a90c', { rim: '#c97f06', wide: 0.010, rough: 0.24 }), null, null, null, GOLD, plain('#2c9a86', { rough: 0.25 })],
  bittu: [printed(4.6), plain('#f0dcae'), plain('#3f5a72', { rim: '#6f8aa0', wide: 0.034 })],
};
let weave = null; const yarn = () => { if (weave) return weave; const W = 64, d = new Uint8Array(W * W * 4); for (let j = 0, o = 0; j < W; j += 1) for (let i = 0; i < W; i += 1, o += 4) { const x = (i % 8) / 8, y = (j % 8) / 8, over = ((i >> 3) + (j >> 3)) % 2, h = over ? Math.sin(Math.PI * (x + 0.06)) * (0.75 + 0.25 * Math.sin(Math.PI * y)) : Math.sin(Math.PI * (y + 0.06)) * (0.75 + 0.25 * Math.sin(Math.PI * x)); d[o] = 255 * clamp(h, 0, 1); d[o + 1] = d[o]; d[o + 2] = d[o]; d[o + 3] = 255; } weave = new THREE.DataTexture(d, W, W); weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.magFilter = THREE.LinearFilter; weave.minFilter = THREE.LinearMipmapLinearFilter; weave.generateMipmaps = true; weave.anisotropy = 4; weave.needsUpdate = true; return weave; };

/**
 * CLOTH ON A LAP. Bones alone would hold a skirt out like a plate when its wearer sits down. So for who sits, the skirt is laid as a round cloth over a
 * lap: flat on the thighs, over the knees and down, and what comes to the seat lies on it. Shorts go round each thigh. `sit`: how much
 * somebody sits, how high and how far back the hips are, and where the seat ends in front; `lapOf`: where the cloth begins, half the hips, the thigh.
 */
const LAP = `
uniform vec4 sit; uniform vec4 lapOf;
void onLap(inout vec3 p, inout vec3 n, vec3 q) {
  if (sit.x < 0.001) return; vec3 to, m; float k;
  if (kind < 0.5 && lapOf.w > 0.5) { if (q.y > lapOf.x) return; float v = lapOf.x - q.y, a = atan(q.x, q.z + 0.005), R = 0.086 + v, own = length(q.xz) - (0.092 + 0.34 * v); vec2 d = vec2(sin(a), cos(a)), at = d * R, box = vec2(clamp(at.x, -0.106, 0.106), clamp(at.y, -0.085, lapOf.z + 0.040)), e = at - box; float far = length(e), round_ = 0.034, turn = min(far / round_, 1.5708), more = max(0.0, far - round_ * 1.5708); vec2 o = far > 1e-4 ? e / far : d;
    float fold = own * (0.35 + 0.9 * sin(turn)); vec2 flat_ = box + o * (round_ * sin(turn) + more * (0.16 + 0.34 * max(0.0, o.y)) + fold); float top = sit.y + 0.062 + 0.034 * smoothstep(0.055, 0.0, v) - 0.014 * exp(-at.x * at.x / 0.0012) * smoothstep(0.03, 0.12, at.y), y = top - round_ * (1.0 - cos(turn)) - more + max(own, 0.0) * 0.2 * cos(turn);
    float low = mix(0.409, -1.0, smoothstep(sit.w - 0.02, sit.w + 0.012, flat_.y + sit.z)), under = max(0.0, low - y); y = max(y, low + 0.004 * sin(a * 9.0) * step(0.001, under)); flat_ += o * (under * 0.34 - fold * 0.7 * smoothstep(0.0, 0.04, under)); to = vec3(flat_.x, y, flat_.y + sit.z); m = normalize(mix(vec3(o.x * 0.12, 1.0, o.y * 0.12), vec3(o.x, 0.12, o.y), sin(turn) * (1.0 - smoothstep(0.0, 0.03, under))) + vec3(cos(a) * -own, 0.0, sin(a) * own) * 9.0 * sin(turn)); k = smoothstep(0.0, 0.02, v); }
  else if (lapOf.w > -0.5 && kind > 1.5 && kind < 2.5) { float s = q.x < 0.0 ? -1.0 : 1.0, v = lapOf.x - q.y; k = smoothstep(-0.01, 0.05, v); vec2 r = vec2(q.x - s * lapOf.y, q.z); float l = length(r) + 1e-5; r *= min(l, 0.060) / l; to = vec3(s * lapOf.y * 1.08 + r.x, max(sit.y + 0.006 + r.y, 0.403), sit.z + max(v, -0.02) * 1.02); m = normalize(vec3(r.x, r.y, 0.004)); }
  else return; k *= sit.x; p = mix(p, to, k); n = normalize(mix(n, m, k)); }`;

/**
 * THE SKIRT OF WHO SITS, as a round cloth laid over a lap: a net of its own, so that its hem is one clean line and its flowers lie as they were cut. `h`: how high the hips are,
 * `z`: how far back, `end`: where the seat ends in front.
 */
function lapNet(h, z, end) {
  const M = 14, N = 72, P = [], T = [], E = [], I = [], C = [], smooth = (k) => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c); }, long = 0.284, at = (i, j) => { const a = (i / N) * Math.PI * 2, v = (j / M) ** 1.05 * long, R = 0.088 + v, d = [Math.sin(a), Math.cos(a)], q = [d[0] * R, d[1] * R], box = [clamp(q[0], -0.108, 0.108), clamp(q[1], -0.085, 0.262)], e = [q[0] - box[0], q[1] - box[1]], far = Math.hypot(...e), o = far > 1e-5 ? e.map((w) => w / far) : d, r = 0.036, turn = Math.min(far / r, Math.PI / 2), more = Math.max(0, far - r * Math.PI / 2), hang = smooth(more / 0.10), fold = (0.013 * Math.sin(a * 13 + 0.8 * Math.sin(a * 3)) + 0.006 * Math.sin(a * 22 + 1)) * hang + 0.0022 * Math.sin(a * 17) * Math.sin(turn), out = r * Math.sin(turn) + more * (0.17 + 0.20 * Math.max(0, o[1])) + fold; let x = box[0] + o[0] * out, Z = box[1] + o[1] * out; const top = h + 0.060 + 0.038 * smooth((0.055 - v) / 0.055) - 0.013 * Math.exp(-(q[0] ** 2) / 0.0014) * smooth((q[1] - 0.03) / 0.09); let y = top - r * (1 - Math.cos(turn)) - more * 0.97; const seat = 0.412, on = 1 - smooth((Z + z - end + 0.012) / 0.024), under = Math.max(0, seat - y) * on; /* what comes to the seat lies on it */ if (under > 0) { x += o[0] * under * 0.42; Z += o[1] * under * 0.42; y = mixed(y, seat + 0.006 + 0.005 * Math.sin(a * 13) ** 2, on); } return [x, y, Z + z, q, v]; }, mixed = (a, b, k) => a + (b - a) * k;
  for (let j = 0; j <= M; j += 1) for (let i = 0; i <= N; i += 1) { const [x, y, Z, q, v] = at(i, j); P.push(x, y, Z); T.push(q[0] * 4.8, q[1] * 4.8); E.push(long - v); const deep = 0.86 + 0.14 * Math.sin((i / N) * Math.PI * 26 + 0.8 * Math.sin((i / N) * Math.PI * 6)), s = 1 - (1 - deep) * smooth((v - 0.15) / 0.08); C.push(s, s, s); if (i < N && j < M) { const a = j * (N + 1) + i, b = a + N + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('brim', new THREE.Float32BufferAttribute(E, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const n = g.getAttribute('normal'); /* the two sides of the seam at the back are one */ for (let j = 0; j <= M; j += 1) { const a = j * (N + 1), b = a + N, v = [0, 1, 2].map((q) => n.array[a * 3 + q] + n.array[b * 3 + q]), l = Math.hypot(...v) || 1; for (const k of [a, b]) n.setXYZ(k, v[0] / l, v[1] / l, v[2] / l); } return g;
}
const lapStuff = (map) => joined(Object.assign(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.86, envMapIntensity: 0.6, side: THREE.DoubleSide }), { onBeforeCompile: (s) => { s.uniforms.yarn = { value: yarn() }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float brim; varying float vBrim;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBrim = brim;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBrim; uniform sampler2D yarn;').replace('#include <map_fragment>', '#include <map_fragment>\n{ float a = fwidth(vBrim) + 0.0004; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.82, 0.62), 1.0 - smoothstep(0.014 - a, 0.014 + a, vBrim)); diffuseColor.rgb *= 0.84 + 0.22 * texture2D(yarn, vMapUv * 13.0).r; }'); } }), 'lap');

function clothStuff(who, map) {
  const W = Array.from({ length: 9 }, (_, i) => WEAR[who][i] ?? plain('#ffffff')), m = new THREE.MeshStandardMaterial({ map, roughness: 0.85, envMapIntensity: 0.6, side: THREE.DoubleSide }), u = { wHue: { value: W.map((w) => { const c = hue(w.c); return new THREE.Vector4(c.r, c.g, c.b, w.print); }) }, wRim: { value: W.map((w) => { const c = hue(w.rim); return new THREE.Vector4(c.r, c.g, c.b, w.wide); }) }, wHow: { value: W.map((w) => new THREE.Vector3(w.rough, w.metal, w.knit)) }, yarn: { value: yarn() }, sit: { value: new THREE.Vector4() }, lapOf: { value: who === 'munia' ? new THREE.Vector4(0.603, 0.052, 0.225, 1) : new THREE.Vector4(0.41, 0.053, 0.185, -1) }, lapped: { value: 0 }, drawn: { value: 1 }, yokeOf: { value: new THREE.Vector2(9, 10) } }; m.userData.sit = u.sit.value; m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute float shade; attribute float kind; attribute float edge; varying float vShade; flat varying int vKind; varying float vEdge; varying vec3 vLie; varying vec3 vFace;\n' + LAP], ['#include <skinning_vertex>', '#include <skinning_vertex>\n{ vec3 n_ = objectNormal; onLap(transformed, n_, position); objectNormal = n_; if (sit.x > 0.001) vNormal = normalize(normalMatrix * n_); }'], ['#include <begin_vertex>', '#include <begin_vertex>\nvShade = shade; vKind = int(kind + 0.5); vEdge = edge * 0.25; vLie = position; vFace = normal;']]);
    s.fragmentShader = patch(s.fragmentShader, [
      ['#include <common>', '#include <common>\nuniform vec4 sit; varying float vShade; flat varying int vKind; varying float vEdge; varying vec3 vLie; varying vec3 vFace; uniform vec4 wHue[9]; uniform vec4 wRim[9]; uniform vec3 wHow[9]; uniform sampler2D yarn; uniform float lapped, drawn; uniform vec2 yokeOf; float drops_ = 0.0;'],
      ['#include <map_fragment>', `if (lapped > 0.5 && vKind == 0 && vLie.y < 0.603) discard; if (vKind == 3 && vLie.y < mix(1.30, 0.20, drawn)) discard; if (yokeOf.x < 5.0 && vKind == 0 && vLie.y < 0.428) discard; vec4 hueOf = wHue[vKind], rimOf = wRim[vKind]; vec3 howOf = wHow[vKind];
{ vec3 w = pow(abs(normalize(vFace)), vec3(8.0)); if (yokeOf.x < 5.0 && vKind == 0) w.y = 0.0; w /= w.x + w.y + w.z + 1e-6; vec3 q = vLie * max(hueOf.w, 1.0), tile = texture2D(map, q.zy + vec2(0.31, 0.0)).rgb * w.x + texture2D(map, q.xz + vec2(0.0, 0.17)).rgb * w.y + texture2D(map, q.xy).rgb * w.z; diffuseColor.rgb = hueOf.rgb * (hueOf.w > 0.0 ? tile : vec3(1.0)); if (vKind == 0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.040, 0.245, 0.480), smoothstep(yokeOf.x, yokeOf.x + 0.004, vLie.y));
  float along = abs(vFace.z) > abs(vFace.x) ? vLie.x : vLie.z;
  if (rimOf.w > 0.0) { float a = fwidth(vEdge) + 0.0006, k = vEdge / rimOf.w, band = 1.0 - smoothstep(rimOf.w - a, rimOf.w + a, vEdge); vec3 r = rimOf.rgb;
    if (rimOf.w > 0.035) { float c = abs(fract(along * 26.0) - 0.5) * 2.0, soft = fwidth(along * 26.0) + 0.08, d = c + abs(k - 0.5) * 2.6; r = mix(r, diffuseColor.rgb * 0.8, (1.0 - smoothstep(0.62 - soft, 0.62 + soft, d)) * 0.85); r = mix(r, rimOf.rgb * 0.55, 0.6 * (1.0 - smoothstep(0.03, 0.06, abs(k - 0.12)))); r = mix(r, rimOf.rgb * 0.55, 0.6 * (1.0 - smoothstep(0.03, 0.06, abs(k - 0.88)))); float line = 1.0 - smoothstep(0.0012, 0.0012 + a, abs(vEdge - rimOf.w * 1.22)); band = max(band, line * 0.9); }
    diffuseColor.rgb = mix(diffuseColor.rgb, r, band); }
  if (howOf.z > 0.5) { vec2 g = vec2(along * 105.0, vLie.y * 88.0); float c = fract(g.x) - 0.5, y = fract(g.y + abs(c) * 1.1), fade = 1.0 - smoothstep(0.3, 0.9, max(fwidth(g.x), fwidth(g.y))), st = (1.0 - smoothstep(0.12, 0.3, abs(abs(c) - 0.24)) * 0.7) * (0.62 + 0.38 * sin(y * 3.1416)); diffuseColor.rgb *= mix(0.86, 0.58 + 0.6 * st, fade); }
  else if (vKind == 3) { /* a seam down the front and four buttons */ float f = vFace.z > 0.0 && vLie.y < 0.76 ? 1.0 : 0.0, a = fwidth(vLie.x) + 0.0004; diffuseColor.rgb *= 1.0 - 0.34 * f * (1.0 - smoothstep(0.0008, 0.0012 + a, abs(vLie.x + 0.016))); vec2 b = vec2(vLie.x, mod(vLie.y - 0.42, 0.092) - 0.046); float r = length(b), in_ = f * step(0.42, vLie.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.80, 0.66), in_ * (1.0 - smoothstep(0.0085, 0.0085 + a * 1.5, r))); diffuseColor.rgb *= 1.0 - 0.45 * in_ * (smoothstep(0.0125, 0.009, r) - smoothstep(0.0095, 0.007, r)); }
  else if (howOf.y < 0.5) { vec3 y = vLie * 62.0; float t = texture2D(yarn, y.zy).r * w.x + texture2D(yarn, y.xz).r * w.y + texture2D(yarn, y.xy).r * w.z; diffuseColor.rgb *= 0.84 + 0.22 * t; } }`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = howOf.x;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = howOf.y;'],
      ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
`],
      ['#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float deep = max(vShade, 0.0); reflectedLight.indirectDiffuse *= pow(vec3(deep), vec3(0.8, 1.0, 1.15)); reflectedLight.directDiffuse *= mix(0.55, 1.0, deep); reflectedLight.indirectSpecular *= deep; }'],
      ['#include <opaque_fragment>', '{ float away = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0); outgoingLight += (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * 0.42 * (1.0 - 0.95 * sit.x) * pow(away, 3.0) * vShade; if (vKind == 2) { /* the lap lies flat in the sun: brown cloth stays brown */ float l_ = dot(outgoingLight, vec3(0.3, 0.6, 0.1)), most_ = 0.13; outgoingLight = mix(outgoingLight, diffuseColor.rgb / max(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)), 0.01) * min(l_, most_ + 0.12 * max(0.0, l_ - most_)), sit.x); } }\n#include <opaque_fragment>'],
    ]);
  }; m.customProgramCacheKey = () => 'talaiya-cloth'; return m;
}

/** The colours of the two in the puddle: skin, cloth (three kinds), hair, face, top of the head. */
const GLASS = { munia: ['#a5694a', '#d63a28', '#f1ece0', '#ffffff', '#24150f', '#a5694a', '#24150f'], bittu: ['#a5694a', '#e0a24a', '#f0dcae', '#3f5a72', '#24150f', '#a5694a', '#24150f'] };
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), M = () => new THREE.Matrix4(), turnOf = (yaw = 0, pitch = 0, roll = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'));
export class Vyakti {
  /** `shared`: { iris, hairs } pictures that all eight use; `size` metres for one unit of the head. */
  constructor(on, who, shared) {
    this.who = who; this.group = new THREE.Group(); this.group.name = `talaiya-${who}`; on.add(this.group); this.headGroup = new THREE.Group(); this.headGroup.matrixAutoUpdate = false; this.group.add(this.headGroup);
    this.face = new Chehra(this.headGroup, who); this.hair = new Baal(this.headGroup, who, shared.hairs); this.map = picture(`talaiya_cloth_${who}.webp`, { repeat: true }); this.skin = skinStuff({ corners: true }); this.skin.color.setRGB(0.80, 0.76, 0.735); this.face.stuff.color.setRGB(0.90, 0.89, 0.885); this.cloth = clothStuff(who, this.map); this.none = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); joined(this.skin, 'limbs'); joined(this.cloth, 'gown'); this.peak = { value: 0 }; joined(this.face.stuff, 'face'); joined(this.hair.stuff, 'hair'); joined(this.hair.cloth, 'worn');
    this.ready = Promise.all([lists(`talaiya_body_${who}.bin`), this.face.ready, this.hair.ready]).then(([l]) => { if (this.gone) return; this.eyes = new Aankhen(this.headGroup, this.face.head.eye, shared.iris, shared.sun); joined(this.eyes.stuff, 'eye'); this.make(l); this.detail(true); this.pose({}); }).catch((e) => console.error('[talaiya] no body', who, e)); this.nets = {}; this.mood = {};
  }
  make({ head: h, lists: l }) {
    this.info = h; const names = h.bones, id = (n) => names.indexOf(n), size = this.face.head.size, first = this.first = names.map(M), bones = this.bones = names.map(() => ({ matrixWorld: M() })), far = h.far / 32767;
    const basis = (o, y, z, m) => { const Yy = v3(y).normalize(), Z = v3(z).addScaledVector(Yy, -v3(z).dot(Yy)).normalize(); return m.makeBasis(new THREE.Vector3().crossVectors(Yy, Z), Yy, Z).setPosition(o[0], o[1], o[2]); };
    const J = this.J = { pelvis: [0, h.hip, 0], spine: [0, h.waist - 0.03, -0.01], chest: [0, h.chest, -0.012], neck: [0, h.neck, -0.012], head: h.pivot }; for (const [n, p] of Object.entries(J)) first[id(n)].setPosition(...p);
    this.arms = h.arms.map((b, s) => { const q = s ? 'R' : 'L', back = b.palm.map((v) => -v), thumbBack = b.thumb.map((v, i) => 0.55 * v - b.palm[i]); for (const [n, o] of [['arm', b.shoulder], ['fore', b.elbow], ['turn', b.elbow], ['hand', b.wrist], ['half', b.shoulder]]) basis(o, b.along, back, first[id(n + q)]); return { s: s ? -1 : 1, S: v3(b.shoulder), ids: Object.fromEntries(['half', 'arm', 'fore', 'turn', 'hand'].map((n) => [n, id(n + q)])), rest: new THREE.Quaternion().setFromRotationMatrix(first[id(`arm${q}`)]), fingers: b.fingers.map((f, k) => { const F = f.dirs.map((d, i) => basis(f.at[i], d, k ? back : thumbBack, first[id(`${f.name}${i}${q}`)])), up = first[id(`hand${q}`)]; return { ids: [0, 1, 2].map((i) => id(`${f.name}${i}${q}`)), from: F.map((m, i) => (i ? F[i - 1] : up).clone().invert().multiply(m)) }; }) }; });
    this.legs = [1, -1].map((s) => { const q = s > 0 ? 'L' : 'R', ids = Object.fromEntries(['lap', 'thigh', 'shin', 'foot'].map((n) => [n, id(n + q)])), H = [s * h.hx, h.hip, 0], K = [s * h.hx, h.knee, 0], A = [s * h.hx, h.ankle, 0]; first[ids.lap].setPosition(...H); first[ids.thigh].setPosition(...H); first[ids.shin].setPosition(...K); first[ids.foot].setPosition(...A); return { s, ids, H: v3(H), up: h.hip - h.knee, low: h.knee - h.ankle }; });
    this.id = Object.fromEntries(['pelvis', 'spine', 'chest', 'neck', 'head'].map((n) => [n, id(n)])); this.skeleton = new THREE.Skeleton(bones, first.map((m) => m.clone().invert())); this.headRest = M().makeTranslation(...h.headAt).multiply(M().makeScale(size, size, size)); this.back = { head: first[this.id.head].clone().invert(), chest: first[this.id.chest].clone().invert() };
    const sphere = new THREE.Sphere(new THREE.Vector3(0, h.tall * 0.5, 0), h.tall * 0.9), build = (parts, index, stuff) => { const g = new THREE.BufferGeometry(); for (const [n, a, k, norm] of parts) g.setAttribute(n, new THREE.BufferAttribute(a, k, norm)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.boundingSphere = sphere; const m = new THREE.SkinnedMesh(g, stuff); m.boundingSphere = sphere; m.bindMode = 'detached'; m.bind(this.skeleton, M()); m.frustumCulled = false; this.group.add(m); return m; }, wide = (a) => Float32Array.from(a, (v) => v * far), unitOf = (a) => Float32Array.from(a, (v) => v / 127), c = new THREE.Color();
    for (const key of ['near', 'far']) { const L = (n) => l[`${key}:${n}`], tint = new Float32Array(L('hue').length); for (let i = 0; i < tint.length; i += 3) { c.setRGB(L('hue')[i] / 255, L('hue')[i + 1] / 255, L('hue')[i + 2] / 255, THREE.SRGBColorSpace); tint.set([c.r, c.g, c.b], i); }
      const flesh = shady(build([['position', wide(L('at')), 3], ['normal', unitOf(L('normal')), 3], ['color', tint, 3], ['look', L('look'), 3, true], ['skinIndex', L('bone'), 4], ['skinWeight', L('weight'), 4, true]], L('index'), this.skin), false), gown = shady(build([['position', wide(L('cAt')), 3], ['normal', unitOf(L('cNormal')), 3], ['kind', Float32Array.from(L('cKind')), 1], ['edge', L('cEdge'), 1, true], ['shade', L('cShade'), 1, true], ['skinIndex', L('cBone'), 4], ['skinWeight', L('cWeight'), 4, true]], L('cIndex'), this.cloth), false); this.nets[key] = [flesh, gown]; }
    if (l['coat:cAt']) { const L = (n) => l[`coat:${n}`]; this.coat = shady(build([['position', wide(L('cAt')), 3], ['normal', unitOf(L('cNormal')), 3], ['kind', Float32Array.from(L('cKind')), 1], ['edge', L('cEdge'), 1, true], ['shade', L('cShade'), 1, true], ['skinIndex', L('cBone'), 4], ['skinWeight', L('cWeight'), 4, true]], L('cIndex'), this.cloth), false); this.coat.visible = false; }
    if (this.who === 'munia') { this.lapMap = this.map; this.lapCloth = lapStuff(this.map); this.lap = shady(new THREE.Mesh(lapNet(0.452, -0.262, -0.140), this.lapCloth), false); this.lap.visible = false; this.lap.frustumCulled = false; this.group.add(this.lap); }
    this.stand = shady(build([['position', wide(l['shade:at']), 3], ['skinIndex', l['shade:bone'], 4], ['skinWeight', l['shade:weight'], 4, true]], l['shade:index'], this.none), true, false); this.parts = l['shade:part']; { /* it is drawn only while the shadow is made; in the picture itself it costs nothing */ const g = this.stand.geometry; g.setDrawRange(0, 0); this.stand.onBeforeShadow = () => g.setDrawRange(0, Infinity); this.stand.onAfterShadow = () => g.setDrawRange(0, 0); } this.done = true;
  }
  /** The child as the water shows it: one plain body with the colours of what it wears. `twin` makes the picture of a mesh (talaiya-paani.js). */
  glass(twin) {
    const from = this.stand.geometry, g = new THREE.BufferGeometry(), part = this.parts, C = GLASS[this.who].map(hue), tint = new Float32Array(part.length * 3), all = from.index.array, keep = [], top = this.info.eye + 0.42 * this.face.head.size;
    for (const n of ['position', 'skinIndex', 'skinWeight']) g.setAttribute(n, from.getAttribute(n)); for (let i = 0; i < part.length; i += 1) { const y = from.getAttribute('position').getY(i), c = C[part[i] === 4 && y > top ? 6 : part[i] === 2 && y < this.info.waist - 0.02 ? 1 : part[i]]; tint.set([c.r, c.g, c.b], i * 3); } keep.push(...all);
    const plainTint = new THREE.BufferAttribute(tint, 3); if (this.coat) { const y = hue('#f0a90c'), t = tint.slice(); for (let i = 0; i < part.length; i += 1) if ((part[i] >= 1 && part[i] <= 4 && from.getAttribute('position').getY(i) > 0.31) || (part[i] === 0 && from.getAttribute('position').getY(i) > 0.52)) t.set([y.r, y.g, y.b], i * 3); const wetTint = new THREE.BufferAttribute(t, 3); this.tint = (on) => { const want = on ? wetTint : plainTint; if (g.getAttribute('color') !== want) g.setAttribute('color', want); }; } g.setAttribute('color', plainTint); g.setIndex(keep); g.computeVertexNormals(); g.boundingSphere = from.boundingSphere; this.glassNet = g; const body = twin(this.stand, joined(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, envMapIntensity: 0.6 }), 'glass'), { geometry: g, on: this.group }); body.bindMode = 'detached'; body.bind(this.skeleton, M());
    return (this.twins = [body]);
  }
  /** Which of the two nets is seen. */
  /** The body alone may be the plain one while the face is the fine one: `body` 1: all of it fine. */
  body(fine) { if (this.fine === fine || !this.done) return; this.fine = fine; for (const [key, all] of Object.entries(this.nets)) for (const m of all) m.visible = (key === 'near') === fine; this.wear(this.worn ?? 0); }
  /** Her raincoat: 0 it is not there, 1 it is on; between, it comes down over her from above. */
  wear(k) { this.worn = k; if (!this.coat) return; this.coat.visible = k > 0.001; this.cloth.userData.u.drawn.value = k; const gown = this.nets[this.fine ? 'near' : 'far']?.[1]; if (gown) gown.visible = k < 0.995; this.hair.tuck?.(k > 0.22 ? 1 : 0); /* under the hood the plain net is enough */ const plainHair = k > 0.995; if (this.hair.near !== (this.near && !plainHair)) this.hair.detail(this.near && !plainHair); this.tint?.(k > 0.6); }
  /** Who sits quite still has the clean cloth on the lap. */
  sat(k) { if (!this.lap) return; const on = k > 0.985; this.lap.visible = on; this.cloth.userData.u.lapped.value = on ? 1 : 0; }
  detail(near) { if (this.near === near || !this.done) return; this.near = near; this.body(near); this.face.detail(near); this.eyes.detail(near); this.hair.detail(near); }
  shown(on) { this.group.visible = on; }
  /**
   * `hips`: { at: [x, y, z] of the middle of the hips (y from the floor), yaw, pitch, roll }; `back`: { yaw, pitch, roll } of the chest over the hips;
   * `head`: { yaw, pitch, roll } of the head over the chest; `arms`, `legs`: [left, right]; what is not said hangs or stands at rest.
   */
  pose({ hips = {}, back = {}, head = {}, arms = [], legs = [] }) {
    if (!this.done) return; const { bones: Bn, id, J, first } = this, h = this.info, put = (i, m) => Bn[i].matrixWorld.copy(m), q = new THREE.Quaternion(), step = (parent, from, to, rot) => { const o = v3(J[to]).sub(v3(J[from])).applyMatrix4(parent); return M().makeRotationFromQuaternion(rot).setPosition(o); };
    const hq = turnOf(hips.yaw, hips.pitch, hips.roll), P = M().makeRotationFromQuaternion(hq).setPosition(...(hips.at ?? [0, h.hip, 0])); put(id.pelvis, P); const bq = turnOf(back.yaw, back.pitch, back.roll), sq = hq.clone().multiply(q.identity().slerp(bq, 0.45)), Sp = step(P, 'pelvis', 'spine', sq); put(id.spine, Sp); const cq = hq.clone().multiply(bq), C = step(Sp, 'spine', 'chest', cq); put(id.chest, C); 
    this.chest = C; this.hipsAt = P; this.cq = cq; this.chestTo = C.clone().multiply(this.back.chest); this.nod(head);
    for (const i of [0, 1]) this.#leg(i, legs[i] ?? {}, P, hq); if (arms) for (const i of [0, 1]) this.reach(i, arms[i] ?? {}); void first; void q;
  }
  /** Only neck and head: { yaw, pitch, roll } over the chest as it is now. */
  nod(head) {
    const { bones: Bn, id, J } = this, step = (parent, from, to, rot) => M().makeRotationFromQuaternion(rot).setPosition(v3(J[to]).sub(v3(J[from])).applyMatrix4(parent)), kq = turnOf(head.yaw, head.pitch, head.roll), Nk = step(this.chest, 'chest', 'neck', this.cq.clone().multiply(new THREE.Quaternion().slerp(kq, 0.4))), Hd = step(Nk, 'neck', 'head', this.cq.clone().multiply(kq)); Bn[id.neck].matrixWorld.copy(Nk); Bn[id.head].matrixWorld.copy(Hd);
    const H = this.headTo = Hd.clone().multiply(this.back.head).multiply(this.headRest); this.headGroup.matrix.copy(H); this.headGroup.matrixWorldNeedsUpdate = true; this.hair.follow(H.clone().invert().multiply(this.chestTo).multiply(this.headRest));
  }
  /** A direction on the head; a place and a direction on the chest, given as it stands at rest: all in this person's own space. */
  headWay(x, y, z) { return new THREE.Vector3(x, y, z).transformDirection(this.headTo).toArray(); }
  onChest(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.chestTo); }
  chestWay(x, y, z) { return new THREE.Vector3(x, y, z).transformDirection(this.chestTo).toArray(); }
  /** From this person's own space to the room, and back. */
  toRoom(p) { return (Array.isArray(p) ? v3(p) : p.clone()).applyMatrix4(this.group.matrix).toArray(); }
  wayToRoom(p) { return v3(p).transformDirection(this.group.matrix).toArray(); }
  toOwn(p) { return v3(p).applyMatrix4(this.inside ??= new THREE.Matrix4().copy(this.group.matrix).invert()).toArray(); }
  wayToOwn(p) { return v3(p).transformDirection(this.inside ??= new THREE.Matrix4().copy(this.group.matrix).invert()).toArray(); }
  /** Where this person stands in the room. */
  stands(x, y, z, yaw) { this.group.position.set(x, y, z); this.group.rotation.set(0, yaw, 0); this.group.updateMatrix(); this.inside = null; }
  /** A place on the head as it stands at rest, before the chest bends. */
  onRest(x, y, z) { const h = this.info.headAt, k = this.face.head.size; return [h[0] + x * k, h[1] + y * k, h[2] + z * k]; }
  /** `at`: the ankle; `toe`: { yaw, pitch } of the foot; `knee`: which way the knee looks. */
  #leg(i, { at, toe = {}, knee }, P, hq) {
    const L = this.legs[i], h = this.info, B = this.bones, S = L.H.clone().sub(v3(this.J.pelvis)).applyMatrix4(P), W = at ? v3(at) : new THREE.Vector3(L.s * h.hx, h.ankle, 0), D = W.clone().sub(S), far = D.length(), l1 = L.up, l2 = L.low, d = clamp(far, 0.12 * (l1 + l2), (l1 + l2) * 0.9995); D.normalize(); if (far > d) W.copy(S).addScaledVector(D, d);
    const F = knee ? v3(knee) : new THREE.Vector3(L.s * 0.06, 0, 1).applyQuaternion(hq), K = F.addScaledVector(D, -F.dot(D)).normalize(), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), up = Math.sqrt(Math.max(0, l1 * l1 - a * a)), E = S.clone().addScaledVector(D, a).addScaledVector(K, up), set = (id, o, to) => { const Yy = o.clone().sub(to).normalize(), Z = K.clone().addScaledVector(Yy, -K.dot(Yy)).normalize(), Xx = new THREE.Vector3().crossVectors(Yy, Z); B[id].matrixWorld.makeBasis(Xx, Yy, Z).setPosition(o); };
    set(L.ids.thigh, S, E); set(L.ids.shin, E, W); const t = new THREE.Quaternion().setFromRotationMatrix(B[L.ids.thigh].matrixWorld); B[L.ids.lap].matrixWorld.makeRotationFromQuaternion(hq.clone().slerp(t, 0.5)).setPosition(S); B[L.ids.foot].matrixWorld.makeRotationFromQuaternion(turnOf(toe.yaw ?? L.s * 0.16, toe.pitch ?? 0, toe.roll ?? 0)).setPosition(W); L.knee = E; L.ankle = W;
  }
  /** Where an arm hangs when nothing is said: beside the body, a little bent. */
  hang(i, out = 0.03, fore = 0.05) { const A = this.arms[i], h = this.info, l = (h.up + h.fore) * 0.965, at = new THREE.Vector3(A.S.x + A.s * (out + 0.02), A.S.y - l, A.S.z + fore).applyMatrix4(this.chestTo), dir = (x, y, z) => new THREE.Vector3(x, y, z).transformDirection(this.chestTo).toArray(); return { at: at.toArray(), along: dir(A.s * -0.03, -1, 0.12), palm: dir(-A.s, -0.05, -0.1), elbow: dir(A.s * 0.45, 0, -1) }; }
  /** One arm (0 left, 1 right). `at`: the wrist; `along`: where the fingers point; `palm`: where the palm looks; `elbow`: which way the elbow stands off; `hand`: one of HANDS; `lift`: how far the shoulder goes up. */
  reach(i, how) {
    const rest = how.at && how.along && how.palm ? null : this.hang(i), { at, along, palm, elbow } = { ...rest, ...how }, hand = how.hand ?? HANDS.soft, lift = how.lift ?? 0, A = this.arms[i], l1 = this.info.up, l2 = this.info.fore, B = this.bones, S = A.S.clone().add(new THREE.Vector3(-A.s * lift * 0.3, lift, 0)).applyMatrix4(this.chestTo), W = v3(at), D = W.clone().sub(S), far = D.length(), d = clamp(far, 0.22 * (l1 + l2), (l1 + l2) * 0.997); D.normalize(); if (far > d) W.copy(S).addScaledVector(D, d);
    const el = elbow ?? [A.s * 0.6, -1, -0.35], P = v3(el).addScaledVector(D, -v3(el).dot(D)).normalize(), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), E = S.clone().addScaledVector(D, a).addScaledVector(P, h), up = E.clone().sub(S).normalize(), low = W.clone().sub(E).normalize();
    const set = (id, o, Yy, thumb) => { const T = thumb.clone().addScaledVector(Yy, -thumb.dot(Yy)).normalize(), Xx = T.multiplyScalar(A.s), Z = new THREE.Vector3().crossVectors(Xx, Yy); B[id].matrixWorld.makeBasis(Xx, Yy, Z).setPosition(o); };
    const t1 = P.clone().negate(), t2 = t1.clone().addScaledVector(up, -t1.dot(up)).normalize().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, low)); set(A.ids.arm, S, up, t1); { const now = new THREE.Quaternion().setFromRotationMatrix(B[A.ids.arm].matrixWorld), was = new THREE.Quaternion().setFromRotationMatrix(this.chestTo).multiply(A.rest); B[A.ids.half].matrixWorld.makeRotationFromQuaternion(was.slerp(now, 0.5)).setPosition(S); }
    const Yy = v3(along).normalize(), Z = v3(palm).negate(); Z.addScaledVector(Yy, -Z.dot(Yy)).normalize(); const Xx = new THREE.Vector3().crossVectors(Yy, Z); B[A.ids.hand].matrixWorld.makeBasis(Xx, Yy, Z).setPosition(W);
    const thumb = Xx.clone().multiplyScalar(A.s).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Yy, low)), n = new THREE.Vector3().crossVectors(t2, thumb), roll = Math.atan2(n.dot(low), t2.dot(thumb)); set(A.ids.fore, E, low, t2.clone().applyAxisAngle(low, roll * 0.22)); set(A.ids.turn, E, low, t2.clone().applyAxisAngle(low, roll * 0.86)); A.elbow = E; A.wrist = W; A.at = S;
    const R = M(), e = new THREE.Euler(); A.fingers.forEach((f, k) => { const [apart, ...bend] = hand[k]; f.ids.forEach((id, j) => { B[id].matrixWorld.multiplyMatrices(j ? B[f.ids[j - 1]].matrixWorld : B[A.ids.hand].matrixWorld, f.from[j]).multiply(R.makeRotationFromEuler(e.set(-bend[j], 0, j ? 0 : -A.s * apart, 'ZXY'))); }); });
  }
  /** What the face does, how far the eyes are shut (from the same words), where they look: [to their left, up] for each eye. */
  feel(how, gaze = [[0, 0], [0, 0]]) { if (!this.done) return; this.face.show(how); this.face.fold(1 + 0.3 * (how.laugh ?? 0)); const E = this.face.head.eye, two = (v) => (Array.isArray(v) ? v : [v ?? 0, v ?? 0]), g = two(how.glad), s = two(how.shut), k = [0, 1].map((i) => Math.max(g[i], s[i])), big = E.ball / 0.262; this.eyes.lids(E.up - 0.21 * big * k[0], E.up - 0.21 * big * k[1], -E.down + 0.05 * k[0], -E.down + 0.05 * k[1]); this.eyes.look(gaze[0], gaze[1]); }
  /** A place in the hand: `x` to the thumb, `y` to the fingers, `z` out of the palm, in sizes of the hand; in this person's own space. */
  inHand(i, x, y, z) { const k = this.info.hand; return new THREE.Vector3(x * this.arms[i].s * k, y * k, -z * k).applyMatrix4(this.bones[this.arms[i].ids.hand].matrixWorld); }
  /** A place on the head, in units of the head, in this person's own space. */
  onHead(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.headTo); }
  remove() { this.gone = true; this.coat?.geometry.dispose(); this.lap?.geometry.dispose(); this.lapCloth?.dispose(); for (const all of Object.values(this.nets)) for (const m of all) m.geometry.dispose(); this.stand?.geometry.dispose(); this.glassNet?.dispose(); this.twins?.forEach((t) => t.material.dispose()); this.skeleton?.dispose(); this.none.dispose(); this.map.dispose(); this.skin.dispose(); this.cloth.dispose(); this.face.remove(); this.hair.remove(); this.eyes?.remove(); this.group.removeFromParent(); }
}
export const handMix = blend; void X; void Y;
