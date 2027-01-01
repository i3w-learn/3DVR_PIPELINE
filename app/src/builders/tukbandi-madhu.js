/**
 * The bee of "Rhyming words" (tukbandi.js): round, furry and kind. Three soft balls of fur (short hairs as layers one over the other), two large dark eyes
 * that shine, a small mouth, two feelers, four wings that blur when they beat, six legs whose feet can stand on a petal, and two golden
 * baskets of pollen. `pose` is told everything every picture. Registers nothing.
 *
 * Its own room: it looks along +z, up is +y, from the nose to the tail it is about 2 long.
 */
import { twoNets } from './tukbandi-halka.js';
import { TAU, U, V, clamp, clamp01, joined, mix, net, numbers, patch, picture, quiet, rgb, shady, smooth, some, tone } from './tukbandi-madhustuff.js';

const LAYERS = 7, GHOSTS = 11;
const EYE = { x: 0.20, y: 0.035, z: 0.285, r: 0.142 };
/** A ball out of six bent squares: its hairs stand equally thick everywhere. `at(d)`: where the skin lies in the direction d. */
function ball(n, at) {
  const p = [], uv = [], index = [], d = V(); for (let f = 0; f < 6; f += 1) { const from = p.length / 3; for (let i = 0; i <= n; i += 1) for (let j = 0; j <= n; j += 1) { const a = Math.tan(((i / n) * 2 - 1) * (Math.PI / 4)), b = Math.tan(((j / n) * 2 - 1) * (Math.PI / 4)); d.set(...[[1, a, b], [-1, b, a], [b, 1, a], [a, -1, b], [a, b, 1], [b, a, -1]][f]).normalize(); p.push(...at(d)); uv.push(i / n + f * 0.37, j / n + f * 0.61); }
    for (let i = 0; i < n; i += 1) for (let j = 0; j < n; j += 1) { const a = from + i * (n + 1) + j, b = a + n + 1; index.push(a, b, a + 1, a + 1, b, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  // The seams between the squares: the way from the middle, bent by the shape.
  const P = g.getAttribute('position'), N = g.getAttribute('normal'), sums = new Map(), key = (i) => [P.getX(i), P.getY(i), P.getZ(i)].map((v) => Math.round(v * 500)).join(); for (let i = 0; i < P.count; i += 1) { const k = key(i), s = sums.get(k) ?? sums.set(k, V()).get(k); s.add(V().fromBufferAttribute(N, i)); } for (let i = 0; i < P.count; i += 1) { const s = sums.get(key(i)).clone().normalize(); N.setXYZ(i, s.x, s.y, s.z); } return g;
}
/** Hairs: every point of a small picture is one hair with its own length. */
const hairs = () => numbers(64, 64, (u, v) => { const i = Math.floor(u * 64), j = Math.floor(v * 64), a = some(i + j * 64, 5), b = some(i + j * 64, 6); return [0.25 + 0.75 * a, b, 0, 1]; }, { repeat: true });

/** `hue`: lines that set `c` (its colour) from `P` (the place on the skin); `long`: the hairs; `lay`: which way they lie. */
function fur(map, name, hue, long, lay) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, envMapIntensity: 0.5, alphaToCoverage: true }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { hairs: { value: map } });
    s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute float layer; varying float vLayer; varying vec3 vSkin; varying vec2 vHair; varying float vHigh; uniform float beat;'], ['#include <begin_vertex>', `vec3 transformed = position; { float h = layer; vec3 way = ${lay}; way = normalize(way - normal * dot(way, normal) + 1e-4); float bald = 1.0 - ${name === 'head' ? 'smoothstep(0.34, 0.16, length((position.xy - vec2(0.0, -0.05)) * vec2(0.80, 1.1))) * step(0.0, position.z) * 0.86' : '0.0'}; transformed += (normal * h + way * h * h * 0.7) * ${long} * bald; vLayer = layer; vSkin = position; vHair = uv * ${name === 'tail' ? '0.62' : name === 'head' ? '0.5' : '0.54'}; vHigh = (modelMatrix * vec4(transformed, 1.0)).y; }`]]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nuniform sampler2D hairs; varying float vLayer; varying vec3 vSkin; varying vec2 vHair; varying float vHigh; uniform float dawn;'], ['#include <color_fragment>', `{ vec3 P = vSkin, c; vec4 t = texture2D(hairs, vHair); ${hue} c *= mix(0.50, 1.12, vLayer) * (0.88 + 0.24 * t.g); diffuseColor.rgb = c; if (vLayer > 0.01) { float w = max(fwidth(vHair.x) * 64.0, fwidth(vHair.y) * 64.0), e = smoothstep(vLayer - 0.10, vLayer + 0.16, t.r); e = mix(e, 0.72 * (1.0 - vLayer), clamp(w - 0.7, 0.0, 1.0)); if (e < 0.06) discard; diffuseColor.a = e; } }`],
      ['#include <opaque_fragment>', `{ float away = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0);\n  #if NUM_DIR_LIGHTS > 0\n  { vec3 L = directionalLights[0].direction; outgoingLight += (diffuseColor.rgb * 0.95 + 0.012) * directionalLights[0].color * RECIPROCAL_PI * (0.55 * pow(away, 2.6) * clamp(0.55 + dot(normal, L), 0.0, 1.0) + 0.22 * clamp(0.5 - 0.5 * dot(normal, L), 0.0, 1.0)) * vLayer; }\n  #endif\n  outgoingLight += diffuseColor.rgb * 0.16 * away * away; }\n#include <opaque_fragment>`]]);
  }; m.customProgramCacheKey = () => `tukbandi-fur-${name}`; return m;
}
const layered = (g) => { const out = new THREE.InstancedBufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) out.setAttribute(n, a); out.setIndex(g.index); out.setAttribute('layer', new THREE.InstancedBufferAttribute(Float32Array.from({ length: LAYERS }, (_, i) => i / (LAYERS - 1)), 1)); out.instanceCount = LAYERS; out.boundingSphere = new THREE.Sphere(V(), 3); return out; };

/** Both eyes: dark brown like honey in the sun, a large light above and a small one below; lids that come down, and from below when it laughs. */
function eyeStuff() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.16, metalness: 0, envMapIntensity: 0.9 }), own = { shut: { value: 0 }, glad: { value: 0 }, gaze: { value: new THREE.Vector2() } }; m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own); s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec3 at; varying vec3 vAt;'], ['#include <begin_vertex>', 'vec3 transformed = position; vAt = at;']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying vec3 vAt; uniform float shut; uniform float glad; uniform vec2 gaze; float lid1;'], ['#include <color_fragment>', /* glsl */`{ vec2 q = vAt.xy; float r = length(q); vec2 g = q - gaze * 0.22; float iris = length(g * vec2(1.0, 0.94));
      vec3 c = mix(vec3(0.030, 0.012, 0.006), vec3(0.42, 0.17, 0.035), smoothstep(0.35, -0.85, g.y) * smoothstep(0.30, 0.60, iris)); c = mix(vec3(0.012, 0.006, 0.004), c, smoothstep(0.42, 0.56, iris)); c *= 1.0 - 0.75 * smoothstep(0.80, 0.98, r);
      float done = smoothstep(0.75, 1.0, shut), top = mix(1.25, -0.30, shut) + mix(-0.20, 0.34, done) * q.x * q.x, low = mix(-1.25, 0.10, glad) + 0.46 * glad * (1.0 - q.x * q.x * 1.4); low = max(low, mix(-1.3, top, done)); float line = max(smoothstep(0.17, 0.10, abs(q.y - top)) * step(0.02, shut), smoothstep(0.17, 0.10, abs(q.y - low)) * step(0.02, max(glad, done))), cover = max(smoothstep(top - 0.02, top + 0.02, q.y), smoothstep(low + 0.02, low - 0.02, q.y)); if (cover > 0.5 && line < 0.4) discard; if (line > 0.4 && abs(q.x) > 0.86) discard; diffuseColor.rgb = mix(c, vec3(0.055, 0.020, 0.010), max(line, cover)); lid1 = max(cover, line); }`],
    ['#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.85, lid1);'], ['#include <opaque_fragment>', /* glsl */`{ vec2 q = vAt.xy; float a = 1.0 - smoothstep(0.17, 0.235, length((q - vec2(-0.26, 0.36)) * vec2(1.0, 0.88))), b = 1.0 - smoothstep(0.065, 0.105, length(q - vec2(0.30, -0.26))); outgoingLight = mix(outgoingLight, vec3(1.0, 0.985, 0.95) * 0.95, max(a, b * 0.75) * (1.0 - lid1)); }\n#include <opaque_fragment>`]]);
  }; m.customProgramCacheKey = () => 'tukbandi-bee-eye'; m.userData.own = own; return m;
}

const LEGS = 6;
/** Six legs in one mesh: each a bow from the body over the knee to the foot. */
function legStuff() {
  const own = { A: { value: Array.from({ length: LEGS }, () => V()) }, B: { value: Array.from({ length: LEGS }, () => V()) }, C: { value: Array.from({ length: LEGS }, () => V()) } }, m = new THREE.MeshStandardMaterial({ roughness: 0.55, envMapIntensity: 0.6, vertexColors: true });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, own); s.vertexShader = patch(s.vertexShader, [['#include <common>', `#include <common>\nuniform vec3 A[${LEGS}]; uniform vec3 B[${LEGS}]; uniform vec3 C[${LEGS}]; attribute vec4 pin;`], ['#include <beginnormal_vertex>', /* glsl */`vec3 objectNormal, transformed0; { int i = int(pin.x + 0.5); float t = pin.y, q = 1.0 - t; vec3 a = A[i], b = B[i], c = C[i], p = q * q * a + 2.0 * q * t * b + t * t * c, way = normalize(q * (b - a) + t * (c - b)), n = normalize(cross(way, vec3(0.12, 0.31, 0.94))), w = cross(way, n), d = n * cos(pin.z) + w * sin(pin.z); transformed0 = p + d * position.x + way * position.y; objectNormal = normalize(d * normal.x + way * normal.y); }`], ['#include <begin_vertex>', 'vec3 transformed = transformed0;']]); }; m.customProgramCacheKey = () => 'tukbandi-bee-leg'; m.userData.own = own; return m;
}
function legShape() {
  const parts = [], DARK = rgb('#4a2812'), LIT = rgb('#a8642a'), GOLD = rgb('#ffb11f'), DEEP = rgb('#e88a0a'); for (let i = 0; i < LEGS; i += 1) { const hind = i > 3;
    // A row of rings: [along, radius, colour]; the hind legs carry a ball of pollen.
    const rings = [[0, 0.058, LIT], [0.25, 0.062, LIT], [0.48, 0.046, tone(LIT, DARK, 0.5)], ...(hind ? [[0.60, 0.048, DARK], [0.62, 0.095, GOLD], [0.70, 0.135, GOLD], [0.80, 0.130, DEEP], [0.88, 0.085, DEEP], [0.90, 0.042, DARK]] : [[0.72, 0.042, DARK], [0.88, 0.036, DARK]]), [0.95, 0.052, DARK], [0.99, 0.050, DARK], [1, 0.022, DARK], [1, 0, DARK]], n = rings.length - 1, g = net(n, 7, (a, b) => { const [, r] = rings[Math.round(a * n)]; return [r, 0, b]; }, { pin: [4, (a, b) => [i, rings[Math.round(a * n)][0], -b * TAU, 0]], color: [3, (a) => rings[Math.round(a * n)][2]] });
    const N = g.getAttribute('normal'); for (let q = 0; q < N.count; q += 1) { const k = Math.floor(q / 8), slope = k ? rings[k][1] - rings[Math.max(0, k - 1)][1] : 0; N.setXYZ(q, 1, clamp(-slope * 9, -0.8, 1.2), 0); } parts.push({ g }); }
  return joined(parts, { pin: 4 });
}

/** The mouth: two lips that open; between them it is dark red with a small tongue. */
const ACROSS = 14;
function mouthShape() { const g = net(4, ACROSS, () => [0, 0, 0], { color: [3, () => [0, 0, 0]] }); for (const n of ['position', 'color']) g.getAttribute(n).setUsage(THREE.DynamicDrawUsage); return g; }

/** The four wings, each as several ghosts of itself over its beat. */
function wingStuff(map) {
  const own = { flap: { value: 0 }, fold: { value: 0 }, swing: { value: 0 } }, m = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, roughness: 0.2, envMapIntensity: 1.1 }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own); s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec4 wing; uniform float flap; uniform float fold; uniform float swing; varying float vGhost; varying float vBlur; varying vec2 vWing;'], ['#include <beginnormal_vertex>', /* glsl */`vec3 objectNormal, transformed0; { float side = wing.x, hind = wing.y, k = wing.z, sweep = mix(0.0, 0.62, flap), up = mix(mix(0.30, 0.62, 1.0 - hind), 0.42, flap) + (k * 2.0 - 1.0) * sweep + swing * (1.0 - flap) * 0.35; float L = mix(1.42, 0.98, hind), W = mix(0.52, 0.40, hind); vec3 q = vec3(position.x * L, 0.0, position.y * W); q.y += 0.10 * position.x * position.x * L - 0.05 * flap * (k - 0.5) * position.x * position.x;
      float back = mix(mix(0.30, 0.72, hind) + fold, mix(-0.10, 0.42, hind), flap), cb = cos(back), sb = sin(back); q = vec3(q.x * cb + q.z * sb, q.y, -q.x * sb + q.z * cb); float cu = cos(up), su = sin(up); vec3 r = vec3(q.x * cu - q.y * su, q.x * su + q.y * cu, q.z); r += vec3(0.20, 0.34, mix(0.10, -0.12, hind)); transformed0 = vec3(r.x * side, r.y, r.z); objectNormal = normalize(vec3(-su * side, cu, 0.0));
      float still = 1.0 - flap, mid = abs(k * 2.0 - 1.0); vGhost = mix(wing.w > 0.5 ? 1.0 : 0.0, 0.42 + 0.55 * mid * mid, smoothstep(0.02, 0.4, flap)); vBlur = smoothstep(0.1, 0.7, flap); vWing = position.xy; }`], ['#include <begin_vertex>', 'vec3 transformed = transformed0;']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying float vGhost; varying float vBlur; varying vec2 vWing;'], ['#include <map_fragment>', '#include <map_fragment>\n{ float body1 = smoothstep(0.0, 0.25, diffuseColor.a); diffuseColor = mix(diffuseColor, vec4(1.0, 0.99, 0.96, 0.17 * body1 * smoothstep(0.0, 0.45, vWing.x)), vBlur); } diffuseColor.a *= vGhost; if (diffuseColor.a < 0.004) discard;'], ['#include <opaque_fragment>', '{ float away = 1.0 - abs(dot(normal, geometryViewDir)); vec3 rain = 0.5 + 0.5 * cos(6.2832 * (away * 1.3 + vec3(0.0, 0.33, 0.67))); outgoingLight += rain * 0.16 * diffuseColor.a * (1.0 - vBlur); diffuseColor.a = min(1.0, diffuseColor.a * (1.0 + away * 0.7)); }\n#include <opaque_fragment>']]);
  }; m.customProgramCacheKey = () => 'tukbandi-bee-wing'; m.userData.own = own; return m;
}
function wingShape() { const g = new THREE.PlaneGeometry(1, 1, 6, 2).translate(0.5, 0, 0), out = new THREE.InstancedBufferGeometry(), list = []; for (const [n, a] of Object.entries(g.attributes)) out.setAttribute(n, a); out.setIndex(g.index); for (const side of [-1, 1]) for (const hind of [1, 0]) for (let i = 0; i < GHOSTS; i += 1) list.push(side, hind, i / (GHOSTS - 1), i === 6 ? 1 : 0); out.setAttribute('wing', new THREE.InstancedBufferAttribute(Float32Array.from(list), 4)); out.instanceCount = list.length / 4; out.boundingSphere = new THREE.Sphere(V(), 3); return out; }

/* the skin of each ball: out from its middle, in the direction d */
const HEAD = (d) => { const x = 0.43 * d.x, y = 0.385 * d.y, z = 0.36 * d.z; return [x * (1 + 0.05 * (d.y < 0 ? -d.y : 0)), y, z]; }, CHEST = (d) => [0.47 * d.x, 0.45 * d.y, 0.46 * d.z], TAIL = (d) => { const k = 0.5 - 0.5 * d.z, w = 1 - 0.16 * k * k; return [0.52 * d.x * w, 0.49 * d.y * w, 0.70 * d.z]; };
const REST = [[0.30, -0.62, 0.44], [0.42, -0.68, 0.04], [0.36, -0.72, -0.42]], ROOT = [[0.20, -0.30, 0.26], [0.26, -0.34, 0.02], [0.22, -0.32, -0.24]];

export class Madhu {
  /** Drawn with few triangles: it stands small. */
  small(on) { for (const f of this.nets) f(on); for (const g of this.coats) g.instanceCount = on ? Math.ceil(LAYERS * 0.6) : LAYERS; }
  constructor(on) {
    const root = this.root = new THREE.Group(), body = this.body = new THREE.Group(), head = this.head = new THREE.Group(), tail = this.tail = new THREE.Group(); root.name = 'bee'; on.add(root); root.add(body); body.add(head, tail); this.map = hairs(); this.wings = picture('tukbandi_pankh.webp'); this.trash = [this.map, this.wings]; const keep = (x) => { this.trash.push(x); return x; };
    const GOLD = 'vec3(0.93, 0.40, 0.018)', CREAM = 'vec3(1.0, 0.70, 0.30)', BROWN = 'vec3(0.125, 0.045, 0.016)'; const soft = (name, g, hue, long, lay, where) => { const m = shady(new THREE.Mesh(keep(layered(g)), keep(fur(this.map, name, hue, long, lay))), false, false); where.add(m); (this.coats ??= []).push(m.geometry); (this.nets ??= []).push(twoNets(m.geometry, 0.24)); return m; };
    soft('head', ball(5, HEAD), `c = mix(${GOLD}, ${CREAM}, smoothstep(0.30, 0.10, length((P.xy - vec2(0.0, -0.07)) * vec2(0.78, 1.0))) * step(0.0, P.z)); c = mix(c, vec3(1.0, 0.36, 0.22), 0.55 * smoothstep(0.105, 0.03, length((vec2(abs(P.x), P.y) - vec2(0.262, -0.125)) * vec2(1.0, 1.25))) * step(0.0, P.z));`, '0.095', 'vec3(0.0, 0.5, -1.0)', head);
    soft('chest', ball(5, CHEST), `c = mix(${GOLD}, ${CREAM}, smoothstep(0.10, 0.34, P.z)); c = mix(c, ${BROWN}, smoothstep(-0.24, -0.36, P.z + 0.02 * sin(P.x * 30.0)) * 0.8);`, '0.17', 'vec3(0.0, 0.1, -1.0)', body);
    soft('tail', ball(6, TAIL), `float z = P.z + 0.018 * sin(P.x * 26.0) + 0.012 * sin(P.x * 61.0 + P.y * 40.0); float b = smoothstep(0.035, -0.035, abs(z - 0.17) - 0.105) + smoothstep(0.035, -0.035, abs(z + 0.23) - 0.10) + smoothstep(-0.54, -0.60, z); c = mix(mix(${GOLD}, ${CREAM}, 0.35), ${BROWN}, clamp(b, 0.0, 1.0));`, '0.115', 'vec3(0.0, 0.0, -1.0)', tail);
    // A plain ball for each throws the shadow.
    const dark = keep(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); for (const [g, where] of [[new THREE.SphereGeometry(0.44, 10, 7), head], [new THREE.SphereGeometry(0.54, 10, 7), body], [new THREE.SphereGeometry(0.56, 10, 7).scale(1, 1, 1.35), tail]]) { const m = shady(new THREE.Mesh(keep(g), dark), true, false); m.name = 'shadow only'; where.add(m); }
    // Eyes, feelers, tail end.
    const eye = (s) => { const g = new THREE.SphereGeometry(1, 20, 14), P = g.getAttribute('position'), at = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i += 1) { const z = P.getZ(i); at.set([P.getX(i), P.getY(i), z], i * 3); } g.setAttribute('at', new THREE.BufferAttribute(at, 3)); return { g, m: new THREE.Matrix4().compose(V(EYE.x * s, EYE.y, EYE.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.05, 0.42 * s, 0.10 * s)), V(EYE.r * 0.88, EYE.r * 1.10, EYE.r * 0.60)) }; };
    this.eyes = keep(eyeStuff()); head.add(quiet(new THREE.Mesh(keep(joined([eye(-1), eye(1)], { at: 3 })), this.eyes)));
    this.lips = keep(mouthShape()); head.add(quiet(new THREE.Mesh(this.lips, keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, envMapIntensity: 0.4 })))));
    const HORN = rgb('#5a3014'), feeler = (s) => { const at = (k) => V(s * (0.13 + 0.17 * k + 0.07 * Math.sin(k * 2.6)), 0.34 + 0.40 * k - 0.07 * k * k, 0.17 + 0.05 * k + 0.17 * k * k); return [{ g: net(9, 6, (i, j) => { const p = at(i), t = -j * TAU, r = mix(0.030, 0.018, i); return [p.x + Math.cos(t) * r, p.y + Math.sin(t) * r * 0.4, p.z + Math.sin(t) * r]; }), tint: HORN }, { g: new THREE.SphereGeometry(0.058, 12, 9), m: new THREE.Matrix4().makeTranslation(...at(1.02)), tint: rgb('#7a4218') }]; }; this.horns = new THREE.Group(); const horn = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, envMapIntensity: 0.6 })); this.horn = [-1, 1].map((s) => { const g = new THREE.Group(), m = quiet(new THREE.Mesh(keep(joined(feeler(s))), horn)); g.position.set(s * 0.13, 0.34, 0.17); m.position.copy(g.position).negate(); g.add(m); head.add(g); return g; });
    this.leg = keep(legStuff()); this.legs = quiet(new THREE.Mesh(keep(legShape()), this.leg)); this.legs.frustumCulled = false; body.add(this.legs);
    this.wing = keep(wingStuff(this.wings)); const w = quiet(new THREE.Mesh(keep(wingShape()), this.wing)); w.renderOrder = 4; w.frustumCulled = false; body.add(w); root.traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); this.v = V(); this.m = new THREE.Matrix4();
  }
  /**
   * `at`: the middle of its chest, in the set; `turn` (about up; 0: looks along +z), `nose` (up +), `bank`; `size`: metres for 1; `flap` 0 to 1; `fold`: wings laid back; `swing`: a slow lift of still wings;
   * `head`: [turn, nod, tilt]; `tail`: [turn, lift]; `feet`: up to six places in the set (or null: hangs), left front, right front, left middle, ...; `face`: { smile, laugh, oh, shut, wink, gaze: [x, y] }; `stretch`: longer (+) or rounder (-); `horns`: how far they are laid back.
   */
  pose({ at, turn = 0, nose = 0, bank = 0, size = 0.06, flap = 0, fold = 0, swing = 0, head = [0, 0, 0], tail = [0, 0], feet = [], face = {}, stretch = 0, horns = 0, lie = 0, gone = false }, t) {
    const { root, body } = this; root.visible = !gone; if (gone) return; root.position.set(...at); root.rotation.set(-nose, turn, bank, 'YXZ'); root.scale.setScalar(size); const w = 1 - 0.4 * stretch, hum = flap * 0.012 * Math.sin(t * 61); body.scale.set(w, w, 1 + stretch); body.position.y = hum;
    this.head.position.set(0, 0.11 - 0.16 * lie, 0.66); /* `lie`: it rests on its belly, head down, wings folded */ this.head.rotation.set(-head[1] + 0.32 * lie, head[0], head[2], 'YXZ'); const breath = 1 + 0.018 * Math.sin(t * 2.3); this.tail.scale.set(breath, breath, 1 + 0.02 * Math.sin(t * 2.3 + 0.6)); this.tail.position.set(-Math.sin(tail[0]) * 0.72, -0.06 + Math.sin(tail[1]) * 0.7, -0.74); this.tail.rotation.set(0.16 + tail[1], tail[0], 0);
    this.horn.forEach((g, i) => { const s = i ? 1 : -1; g.rotation.set(-0.35 * horns + 0.09 * Math.sin(t * 2.1 + i * 1.3) + 0.05 * Math.sin(t * 5.3 + i), 0, s * (0.05 + 0.06 * Math.sin(t * 1.7 + i * 2.2))); });
    const { smile = 0.6, laugh = 0, oh = 0, shut = 0, gaze = [0, 0] } = face, E = this.eyes.userData.own; E.shut.value = shut; E.glad.value = laugh; E.gaze.value.set(clamp(gaze[0], -1, 1), clamp(gaze[1], -1, 1)); this.mouth(smile, laugh, oh);
    const W = this.wing.userData.own; W.flap.value = flap; W.fold.value = Math.max(fold, 0.85 * lie); W.swing.value = swing;
    body.updateWorldMatrix(true, false); const inv = this.m.copy(root.parent.matrixWorld).invert().multiply(body.matrixWorld).invert(), L = this.leg.userData.own; for (let i = 0; i < LEGS; i += 1) { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2), a = L.A.value[i].set(ROOT[k][0] * s, ROOT[k][1], ROOT[k][2]), c = L.C.value[i], f = feet[i]; if (f) c.set(...(f.isVector3 ? f.toArray() : f)).applyMatrix4(inv); else c.set(REST[k][0] * s * (1 + 0.05 * Math.sin(t * 3 + i)), REST[k][1] - 0.10 * flap + 0.03 * Math.sin(t * 2.3 + i * 1.9), REST[k][2] - 0.10 * flap * k); L.B.value[i].copy(a).add(c).multiplyScalar(0.5).add(this.v.set(s * 0.26, 0.10, (1 - k) * 0.10)); }
  }
  /** Lips on the skin of the face: a small smile, wide and open when it laughs, round when it is astonished. */
  mouth(smile, laugh, oh) {
    const P = this.lips.getAttribute('position'), C = this.lips.getAttribute('color'), wide = mix(mix(0.105, 0.135, laugh), 0.050, oh), open = 0.105 * laugh + 0.085 * oh, y0 = -0.150, lift = mix(mix(0.020, 0.055, smile), 0.050, laugh) * (1 - oh), put = (k, x, y, out, c) => { const X = x / 0.43, Y = y / 0.385, z = 0.36 * Math.sqrt(Math.max(0.02, 1 - X * X - Y * Y)); P.setXYZ(k, x, y, z + out); C.setXYZ(k, ...c); };
    const LINE = [0.10, 0.030, 0.014], IN = [0.24, 0.022, 0.018], TONGUE = [0.85, 0.20, 0.17]; for (let j = 0; j <= ACROSS; j += 1) { const u = (j / ACROSS) * 2 - 1, arch = Math.sqrt(Math.max(0, 1 - u * u)), x = wide * u, edge = y0 + lift * u * u * 1.6, top = edge + open * 0.42 * arch * oh, low = edge - open * arch * (oh > 0.5 ? 0.62 : 1), line = 0.0135 * (0.55 + 0.45 * arch); put(j, x, top + line, 0.022, LINE); put(ACROSS + 1 + j, x, top - line * 0.6, 0.026, LINE); put(2 * (ACROSS + 1) + j, x, mix(top, low, 0.5) - line * 0.6, 0.024, IN); put(3 * (ACROSS + 1) + j, x, Math.min(top - line * 0.6, low + line * 0.4), 0.026, laugh > 0.2 ? tone(IN, TONGUE, arch) : IN); put(4 * (ACROSS + 1) + j, x, low - line, 0.022, LINE); }
    P.needsUpdate = C.needsUpdate = true; this.lips.computeVertexNormals();
  }
  remove() { for (const x of this.trash) x.dispose(); this.root.removeFromParent(); }
}
void clamp01; void smooth;
