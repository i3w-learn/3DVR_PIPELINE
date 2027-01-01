/**
 * The skin of the three friends of "The Little Red Hen" (fasal.js): cat, dog and duck. Each is one
 * skin over a skeleton, read from numbers (fasal-cat-shape.js and the others, kneaded by
 * tools/build/fasal-shapes.js), and here is what it is made of and how its limbs bend.
 *
 * FUR (`furStuff`). The skin is drawn once, and over it a few thin shells, each a little further
 * out and further along the lie of the hair; in every shell only the hairs that are still that long
 * are left. So the outline is soft and light catches the tips. The duck wears the same, very short
 * and close: down.
 *
 * EYES (`Eye`). A ball whose picture is worked out in the shader: a warm iris, a clear light, lids
 * whose edge can be any curve. So a happy eye closes to an arc, and a shut lid wears the coat.
 *
 * No picture comes from a canvas, all from numbers (Safari). Registers nothing. (The way of building
 * goes back to the dog of "The Greedy Dog".)
 */
import { SOLID, V, clamp, clamp01, quiet, some } from './fasal-stuff.js';

/** A picture from numbers. */
const dots = (data, W, H) => { const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true; return map; };
const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** The numbers of a shape as a geometry with `layers` more shells round it (each corner of a shell says how far out it is, `lay`). */
export function read({ corners: n, faces, lo, size, bones, data }, layers = 0) {
  const raw = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)); let from = 0; const take = (Kind, count) => { const list = new Kind(raw.buffer.slice(from, from + count * Kind.BYTES_PER_ELEMENT)); from += list.byteLength; return list; };
  const pos = take(Uint16Array, n * 3), nor = take(Int8Array, n * 3), col = take(Uint8Array, n * 3), own = take(Uint8Array, n * 4), comb = take(Int8Array, n * 3), bi = take(Uint8Array, n * 4), bw = take(Uint8Array, n * 4), idx = take(Uint16Array, faces * 3), L = layers + 1, N = n * L;
  const position = new Float32Array(N * 3), normal = new Float32Array(N * 3), color = new Float32Array(N * 3), mine = new Float32Array(N * 4), lie = new Float32Array(N * 3), lay = new Float32Array(N), skinIndex = new Uint16Array(N * 4), skinWeight = new Float32Array(N * 4), index = new Uint32Array(idx.length * L);
  for (let l = 0; l < L; l += 1) {
    for (let i = 0; i < n; i += 1) {
      const v = l * n + i; lay[v] = layers ? l / layers : 0; for (let c = 0; c < 3; c += 1) { position[v * 3 + c] = lo[c] + (pos[i * 3 + c] / 65535) * size[c]; normal[v * 3 + c] = nor[i * 3 + c] / 127; color[v * 3 + c] = linear(col[i * 3 + c] / 255); lie[v * 3 + c] = comb[i * 3 + c] / 127; }
      for (let c = 0; c < 4; c += 1) { mine[v * 4 + c] = own[i * 4 + c] / 255; skinIndex[v * 4 + c] = bi[i * 4 + c]; skinWeight[v * 4 + c] = bw[i * 4 + c] / 255; }
    } for (let i = 0; i < idx.length; i += 1) index[l * idx.length + i] = idx[i] + l * n;
  }
  const g = new THREE.BufferGeometry(); for (const [k, list, s] of [['position', position, 3], ['normal', normal, 3], ['color', color, 3], ['own', mine, 4], ['lie', lie, 3], ['lay', lay, 1], ['skinIndex', skinIndex, 4], ['skinWeight', skinWeight, 4]]) g.setAttribute(k, new THREE.BufferAttribute(list, s)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.userData = { bones, one: idx.length, layers }; return g;
}

/** A body on its bones: `joint.<name>` moves; `home.<name>` where each joint sits on the one above it when at rest. */
export class Body {
  constructor(shape, material, { layers = 0 } = {}) {
    const g = this.geometry = read(shape, layers), { bones, one } = g.userData, joint = this.joint = {}, home = this.home = {}, at = this.at = {}, list = bones.map(({ name, up, at: p }) => { const b = joint[name] = new THREE.Bone(); at[name] = p; b.position.fromArray(up ? p.map((v, c) => v - at[up][c]) : p); home[name] = b.position.clone(); if (up) joint[up].add(b); return b; });
    const root = this.group = new THREE.Group(), m = this.mesh = new THREE.SkinnedMesh(g, material); this.root = joint[bones[0].name]; root.add(this.root); root.updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(list); m.bind(this.skeleton, new THREE.Matrix4()); m.frustumCulled = false; root.add(m); this.one = one; this.layers = layers; quiet(m, true, true);
    // Only the skin itself throws the shadow, not every shell of the coat.
    this.drawn = one * (layers + 1); m.onBeforeShadow = () => g.setDrawRange(0, one); m.onAfterShadow = () => g.setDrawRange(0, this.drawn);
    m.onBeforeRender = () => g.setDrawRange(0, this.drawn); g.setDrawRange(0, this.drawn);
  }
  /** How many shells of the coat are drawn: far away one is enough. */
  coat(n) { this.drawn = this.one * (Math.min(n, this.layers) + 1); this.geometry.setDrawRange(0, this.drawn); }
  /** A thing fixed to a bone, given where it is when the animal is at rest. */
  fix(name, thing, p) { thing.position.set(p[0] - this.at[name][0], p[1] - this.at[name][1], p[2] - this.at[name][2]); this.joint[name].add(thing); return thing; }
  /** All bones as they were made. */
  rest() { for (const [n, b] of Object.entries(this.joint)) { b.position.copy(this.home[n]); b.quaternion.identity(); b.scale.setScalar(1); } }
  remove() { this.geometry.dispose(); this.skeleton.dispose(); this.group.removeFromParent(); }
}

/* ----------------------------------------------------------------- hair -- */

let tips = null;
/** The tips of short hairs, all lying one way (up the picture): red how long the hair is at that spot, green each hair's own tone, blue tufts. It repeats. */
function hairTips(W = 256, H = 256, A = 46, B = 11) {
  if (tips) return tips; const data = new Uint8Array(W * H * 4), wrap = (v, n) => ((v % n) + n) % n; for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
    const x = (i / W) * A + 0.7 * Math.sin((j / H) * Math.PI * 4 + (i / W) * Math.PI * 6), y = (j / H) * B, a = Math.floor(x), b = Math.floor(y); let best = 0, who = 0; for (let q = -1; q <= 1; q += 1) for (let p = -1; p <= 1; p += 1) { const n = wrap(b + q, B) * A + wrap(a + p, A), dx = x - (a + p + 0.1 + 0.8 * some(n, 1)), dy = y - (b + q + some(n, 2)), long = 0.62 + 0.35 * some(n, 6), k = clamp01(1 - (dx * dx) / (0.36 * (1 - 0.75 * clamp01(dy / long + 0.5)) + 0.015)) * clamp01(1 - (dy / long) ** 2) * (0.45 + 0.55 * some(n, 3)); if (k > best) { best = k; who = n; } }
    const k = (j * W + i) * 4; data[k] = 255 * Math.sqrt(best); data[k + 1] = 255 * some(who, 4); data[k + 2] = 255 * (0.5 + 0.22 * Math.sin((i / W) * Math.PI * 6 + 2 * Math.sin((j / H) * Math.PI * 4)) + 0.22 * Math.sin((j / H) * Math.PI * 6 + 1.7 * Math.sin((i / W) * Math.PI * 4))); data[k + 3] = 255;
  }
  tips = dots(data, W, H); return tips;
}
export const letBodiesGo = () => { tips?.dispose(); tips = null; };

/**
 * `marks`: how the coat is marked, a function of the shader `marked(colour, place at rest, way out, on a leg, how rough here)`.
 * `dye`: what its colours are multiplied by. `calm`: 0 every hair counts, 1 smooth as down. `long`: the longest hair, metres; `fine`: how often the picture of hair lies on a metre. `u`: what another coat of the same animal uses, to move with it.
 */
export function furStuff({ long = 0.018, fine = 11.5, calm = 0, dye = [1, 1, 1], marks = '', u: given = null, key = 'dog' } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, envMapIntensity: 0.55, alphaToCoverage: true, ...SOLID }), u = m.userData.u = given ?? { tips: { value: hairTips() }, calm: { value: calm }, dye: { value: new THREE.Color(...dye) }, hairs: { value: long }, fine: { value: fine }, beat: { value: 0 }, bristle: { value: 0 }, warm: { value: 0 }, thin: { value: 1 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lay; attribute vec4 own; attribute vec3 lie; uniform float hairs; uniform float beat; uniform float bristle; varying float vLay; varying vec4 vOwn; varying vec3 vSpot; varying vec3 vWay; varying vec3 vLie;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vLay = lay; vOwn = own; vSpot = position; vWay = normal; vLie = normalize(normalMatrix * mat3(modelMatrix) * lie);
  { float l = own.x * hairs, w = sin(beat * 2.1 + position.y * 17.0 + position.z * 12.0) + 0.6 * sin(beat * 3.7 - position.y * 21.0 + position.z * 19.0), up = bristle * smoothstep(0.3, 0.9, normal.y);
    transformed += normal * l * lay * (0.72 + 1.3 * up) + lie * l * lay * lay * (0.75 + 0.05 * w - 0.5 * up); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tips; uniform vec3 dye; uniform float calm; uniform float fine; uniform float warm; uniform float thin; varying float vLay; varying vec4 vOwn; varying vec3 vSpot; varying vec3 vWay; varying vec3 vLie;
// The hair lies along the body (z) or down a leg (y): so is its picture laid on, from the side or from above or in front.
${marks || 'vec3 marked(vec3 c, vec3 p, vec3 n, float leg, float rough) { return c; }'}
vec3 hairs2(vec2 a, vec2 b, float k) { return mix(texture2D(tips, a).rgb, texture2D(tips, b).rgb, k); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec3 way = abs(normalize(vWay)), p = vSpot * fine; float down = smoothstep(0.4, 0.6, vOwn.w), side = smoothstep(-0.12, 0.12, way.y - way.x), front = smoothstep(-0.12, 0.12, way.z - way.x);
  vec3 h = mix(hairs2(vec2(p.y * 1.0, -p.z * 0.72 + p.y * 0.12), vec2(p.x * 1.0 + 0.37, -p.z * 0.72), side), hairs2(vec2(p.z * 1.0 + 0.21, -p.y * 0.72), vec2(p.x * 1.0 + 0.63, -p.y * 0.72), front), down);
  // What looks forward (his brow) or straight up at the end of a leg has its own way of laying it on.
  h = mix(h, mix(texture2D(tips, vec2(p.x + 0.13, p.y * 0.72)).rgb, texture2D(tips, vec2(p.x + 0.4, -p.z * 0.72)).rgb, down), smoothstep(-0.1, 0.12, mix(way.z - max(way.x, way.y), way.y - max(way.x, way.z), down)));
  float broad = mix(texture2D(tips, vec2(p.y * 0.31, p.z * 0.17)).b, texture2D(tips, vec2((p.x + p.z) * 0.31, p.y * 0.17)).b, down), hair = smoothstep(0.02, 0.14, vOwn.x);
  if (vLay > 0.001) { float over = h.r - 0.12 - vLay * 0.8, held = clamp(over / max(fwidth(over) * 1.3, 0.09) + 0.5, 0.0, 1.0) * smoothstep(0.015, 0.05, vOwn.x); if (held < 0.05) discard; diffuseColor.a = held; }
  { float up = mix(vLay > 0.001 ? vLay : 0.3 * h.r, 0.7, calm), light = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); vec3 c = marked(diffuseColor.rgb, vSpot, vWay, vOwn.w, h.r - 0.5);
    // Deep down the coat is darker and redder, the tips have been in the sun: straw on the sand brown, clean on the white.
    vec3 deepHue = mix(vec3(0.74, 0.66, 0.58), vec3(0.9, 0.88, 0.86), smoothstep(0.25, 0.7, light)), tipHue = mix(vec3(1.2, 1.17, 1.08), vec3(1.04), smoothstep(0.25, 0.7, light)); float soft = max(calm, smoothstep(0.35, 1.1, fwidth(p.x) * 46.0 + fwidth(p.y) * 46.0) * 0.7); vec3 coat = c * mix(mix(deepHue, tipHue, smoothstep(0.0, 0.8, up)), vec3(1.0), soft) * mix(1.0, mix(0.88, 1.12, h.g), 1.0 - soft) * mix(0.93, 1.06, broad);
    diffuseColor.rgb = mix(c, coat, hair) * mix(0.34, 1.0, vOwn.y) * dye; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.82, 0.3, vOwn.z);')
      .replace('#include <normal_fragment_maps>', '{ vec2 l = vec2(dFdx(h.r), dFdy(h.r)); normal = normalize(normal - vec3(l, 0.0) * 0.75 * (1.0 - calm) * hair * faceDirection); }')
      .replace('#include <opaque_fragment>', `{ // The low sun comes through the outer hairs, and lies as a soft band across the coat.
    float turned = pow(1.0 - clamp(dot(nonPerturbedNormal, normalize(vViewPosition)), 0.0, 1.0), 2.4); outgoingLight += turned * hair * (0.1 + 0.34 * vLay * (1.0 - calm)) * (reflectedLight.directDiffuse * 1.4 + reflectedLight.indirectDiffuse * 0.8) * vec3(1.12, 1.0, 0.82); outgoingLight += diffuseColor.rgb * warm * vec3(0.5, 0.42, 0.26) * (0.3 + turned); }
#include <opaque_fragment>`);
    m.userData.more?.(s);
  };
  m.customProgramCacheKey = () => `fasal-fur-${key}`; return m;
}

/* ----------------------------------------------------------------- eyes -- */

/**
 * One eye. `iris`, `rim`: its colours; `skin`: the lid. Set each frame: `look` [across, up], `lid` 0 open to 1 shut, `happy` 0 to 1 (how
 * a shut eye curves: 0 a sleeping bow, 1 a laughing arc), `wide` 0 to 1 astonished, `soft` how far the cheek lifts the lower lid, `sad` how far the
 * outer end of the upper lid falls. `side`: 1 his left eye, -1 his right.
 */
export class Eye {
  constructor(r, { fine = 1, iris = '#8a4a14', rim = '#2a1206', skin = '#c0813f', lash = '#17100c', white = '#cdb594', big = 1.02, side = 1, key = '' } = {}) {
    const c = (v) => ({ value: new THREE.Color(v) }), u = this.u = { look: { value: new THREE.Vector2() }, lid: { value: 0 }, happy: { value: 0 }, wide: { value: 0 }, soft: { value: 0 }, sad: { value: 0 }, wet: { value: 0 }, iris: c(iris), rim: c(rim), skin: c(skin), lash: c(lash), white: c(white), big: { value: big }, side: { value: side } };
    const g = new THREE.SphereGeometry(r, Math.round(22 * fine), Math.round(9 * fine), 0, Math.PI * 2, 0, Math.PI * 0.52).rotateX(Math.PI / 2);
    this.stuff = () => { const m = new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0, envMapIntensity: 0.9 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vOn = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOn; uniform vec2 look; uniform float lid; uniform float happy; uniform float wide; uniform float soft; uniform float sad; uniform float wet; uniform vec3 iris; uniform vec3 rim; uniform vec3 skin; uniform vec3 lash; uniform vec3 white; uniform float big; uniform float side; float gLid = 0.0;')
        .replace('#include <color_fragment>', `{ vec3 d = normalize(vOn); vec2 p = d.xy; float x = p.x, out_ = x * side, c = sqrt(max(0.0, 1.0 - x * x)), shut = mix(-0.06 - 0.3 * (1.0 - x * x), 0.22 - 0.7 * x * x, happy);
  float upper = mix(mix(0.8, 1.0, wide) * c + min(look.y, 0.0) * 0.2 * (1.0 - 0.5 * wide) - sad * (0.2 + 0.36 * out_), shut, lid), lower = mix(-mix(0.84, 0.98, wide) * c + 0.4 * soft * (1.0 - 0.4 * x * x), shut, lid), px = max(fwidth(p.y), 0.004), edge = min(upper - p.y, p.y - lower), open = clamp(edge / px + 0.5, 0.0, 1.0);
  vec2 q = p - look * 0.32; float r = length(q) / (big * (1.0 + 0.15 * wide)), ang = atan(q.y, q.x), e = max(fwidth(r), 0.01), pupil = mix(0.47, 0.56, wide);
  vec3 ball = white * mix(0.5, 1.0, smoothstep(1.0, 0.5, length(p)));
  // The iris: dark at its rim, glowing amber below, where the light that comes in from above falls on it.
  vec3 ir = mix(iris * 0.8, iris * 2.1 + vec3(0.06, 0.022, 0.0), smoothstep(0.35, -0.8, q.y / big) * smoothstep(0.42, 0.75, r)); ir *= 0.86 + 0.22 * sin(ang * 27.0 + 3.0 * sin(ang * 7.0)) * smoothstep(0.45, 0.8, r); ir = mix(ir, rim, smoothstep(0.78, 0.97, r)); ir = mix(ir, vec3(0.004, 0.003, 0.003), 1.0 - smoothstep(pupil - 0.04, pupil + 0.03, r)); ball = mix(ir, ball, smoothstep(1.0 - e, 1.0 + e, r));
  ball *= mix(0.4, 1.0, smoothstep(0.0, 0.34, upper - p.y));
  // Two lights that never leave a living eye, one large and one small; in tears a third lies along the lower lid.
  vec2 g1 = p - look * 0.16 - vec2(-0.24, 0.32), g2 = p - look * 0.3 - vec2(0.27, -0.28); ball += vec3(1.0, 0.98, 0.94) * (1.55 * smoothstep(0.2, 0.14, length(g1 * vec2(1.0, 0.86))) + 0.5 * smoothstep(0.1, 0.05, length(g2))); ball += wet * vec3(0.85, 0.9, 1.0) * smoothstep(0.13, 0.05, abs(p.y - lower - 0.09)) * (0.35 + 0.65 * smoothstep(0.5, 0.1, abs(x)));
  float line = smoothstep(mix(0.1, 0.17, lid) + px, mix(0.05, 0.1, lid), abs(edge)) * mix(0.9, 1.0, lid); // The lid wears the short coat of the face: fine hairs that lie from the nose outward and up.
  vec2 hair = vec2(out_ * 0.85 + p.y * 0.5, p.y * 0.85 - out_ * 0.5); float row = hair.y * 15.0 + 0.6 * sin(hair.x * 5.0), one = fract(sin(floor(row) * 12.9898) * 43758.5), strand = 0.5 + 0.5 * sin((hair.x * 5.0 + one * 9.0) + 1.5 * sin(row * 6.2831853)); vec3 cover = skin * (0.93 + 0.12 * d.y) * mix(0.84, 1.1, strand * (0.45 + 0.55 * one)); cover = mix(cover, lash, max(line, smoothstep(0.86, 1.0, length(p)) * mix(0.8, 0.0, lid))); gLid = 1.0 - open; diffuseColor.rgb = mix(cover, mix(ball, lash, line * 0.8 * smoothstep(-0.3, 0.2, p.y)), open); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.85, gLid);');
      m.userData.more?.(s);
    }; m.customProgramCacheKey = () => `fasal-eye${key}`; return m; }; this.mesh = quiet(new THREE.Mesh(g, this.stuff()), false, false); this.mesh.frustumCulled = false;
  }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/* ----------------------------------------------------------------- limbs -- */

const A = V(), B = V(), C = V(), D = V(), X = V(), Y = V(), Z = V(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), S = V(), T = new THREE.Quaternion(), E = new THREE.Euler();
/** A turn that takes `along` to be the first direction and `pole` as near the second as can be. */
const frame = (along, pole, out) => { X.copy(along).normalize(); Z.crossVectors(X, pole).normalize(); if (Z.lengthSq() < 0.5) Z.set(1, 0, 0); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z); return out.setFromRotationMatrix(M); };

/** One leg: two long bones and a paw. `pole`: which way its middle joint points at rest (an elbow back, a knee forward). */
export class Limb {
  constructor(body, upper, lower, end, pole) {
    const { at, joint } = body, a = at[upper], b = at[lower], c = at[end]; Object.assign(this, { body, up: joint[upper], low: joint[lower], end: joint[end], reached: 1, from: a }); const rest = V(...pole), v1 = V(...b.map((v, i) => v - a[i])), v2 = V(...c.map((v, i) => v - b[i]));
    this.l1 = v1.length(); this.l2 = v2.length(); this.f1 = frame(v1, rest, new THREE.Quaternion()).invert(); this.f2 = frame(v2, rest, new THREE.Quaternion()).invert(); this.q1 = new THREE.Quaternion(); this.q2 = new THREE.Quaternion();
  }
  /** The paw's joint goes to `to`, the middle joint points to `pole`; `turn`: how the paw itself is turned; all in the animal's own space. `long`: the leg stretched a little. */
  reach(to, pole, turn, long = 1) {
    const { body, up, low, end, q1, q2 } = this, l1 = this.l1 * long, l2 = this.l2 * long; low.position.multiplyScalar(long); end.position.multiplyScalar(long); up.parent.updateWorldMatrix(true, false); N.copy(body.group.matrixWorld).invert().multiply(up.parent.matrixWorld); N.decompose(A, Q, S); A.copy(up.position).applyMatrix4(N); R.copy(Q).invert();
    B.copy(to).sub(A); const far = B.length(), most = (l1 + l2) * 0.9985, d = clamp(far, Math.abs(l1 - l2) * 1.05 + 0.01, most); this.reached = far / most; B.normalize(); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); C.copy(pole).addScaledVector(B, -B.dot(pole)); if (C.lengthSq() < 1e-6) C.set(0, 0, 1); C.normalize();
    D.copy(B).multiplyScalar(x).addScaledVector(C, h); frame(D, pole, q1).multiply(this.f1); A.copy(B).multiplyScalar(d).sub(D); frame(A, pole, q2).multiply(this.f2);
    up.quaternion.copy(R).multiply(q1); low.quaternion.copy(q1).invert().multiply(q2); end.quaternion.copy(q2).invert().multiply(turn);
  }
}
/** Turns a joint so that in the animal's own space it is turned by [yaw, pitch (down is +), roll] away from how it was made, whatever the bones before it do; `share`: how much of that. */
export function turnTo(body, name, [yaw, pitch, roll = 0], share = 1) {
  const j = body.joint[name]; j.parent.updateWorldMatrix(true, false); N.copy(body.group.matrixWorld).invert().multiply(j.parent.matrixWorld); N.decompose(A, Q, S); R.copy(Q).invert(); T.setFromEuler(E.set(pitch, yaw, roll, 'YXZ')); j.quaternion.identity().slerp(R.multiply(T), share);
}
