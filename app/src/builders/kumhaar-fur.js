/**
 * The skin and the soft coat of the hare on the potter's wheel (kumhaar.js), as made for "Pets and how we care for them": one skin over a skeleton, read from the numbers in
 * assets/textures/kumhaar_<name>.bin (kneaded by tools/build/kumhaar-shapes.js), and what it is made of.
 *
 * FUR (`furStuff`). The skin is drawn once, and over it a few thin shells, each a little further out and further along the lie of
 * the hair; in every shell only the hairs that are still that long are left, cut out of one small picture of hair tips. So the
 * outline is soft and light catches the tips. The hair lies from the nose backwards along the body, down the legs, along the
 * face and out along the ears: `spot` is each corner's place in a room in which the hair always lies along z.
 *
 * NEAR AND FAR. A file holds a fine net, a middle one and a coarse one on the same corners. `Body.near(n)` draws the fine one with `n` shells,
 * `Body.middle()` the middle one bare, `Body.far()` the coarse one with a single shell; the shadow is always the coarse one's.
 *
 * EYES (`Eye`). A ball behind an opening like an almond: large dark iris, warm at its foot, lids that come down over it in the
 * colour and with the hair of the face, and long lashes that go with the lid. A happy eye closes to an arc.
 *
 * No picture comes from a canvas, all from numbers (Safari). Registers nothing.
 */
import { TAU, clamp01, smooth, some } from './kumhaar-stuff.js';

export const quiet = (mesh, takes = false, casts = false) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; mesh.castShadow = casts; mesh.receiveShadow = takes; return mesh; };
export function dots(data, W, H, { srgb = false, repeat = false, mips = true } = {}) {
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  map.magFilter = THREE.LinearFilter; map.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; map.generateMipmaps = mips; map.anisotropy = 8; map.needsUpdate = true; return map;
}
export function shape(P, N, I, more = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); for (const [name, [list, size]] of Object.entries(more)) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); g.setIndex(P.length / 3 < 65536 ? new THREE.Uint16BufferAttribute(I, 1) : new THREE.Uint32BufferAttribute(I, 1)); if (!N) g.computeVertexNormals(); return g;
}
export const COVER = () => ({ alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
let softly = null; export const soften = (s) => { if (!softly) { const old = THREE.ShaderChunk.shadowmap_pars_fragment, list = /float getShadow\(([^)]*)\)/.exec(old)?.[1]; softly = list ? old.replace('float getShadow(', `float getShadow(${list}) {
    vec3 c_ = shadowCoord.xyz / shadowCoord.w; c_.z += shadowBias - 0.0006; if (c_.x < 0.0 || c_.x > 1.0 || c_.y < 0.0 || c_.y > 1.0 || c_.z > 1.0) return 1.0;
    float a_ = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), sum_ = 0.0; vec2 one_ = 6.5 / shadowMapSize;
    for (int i = 0; i < 12; i++) { float r_ = sqrt((float(i) + 0.5) / 12.0), t_ = a_ + float(i) * 2.3999632; sum_ += texture2DCompare(shadowMap, c_.xy + one_ * r_ * vec2(cos(t_), sin(t_)), c_.z); } return sum_ / 12.0; }
  float hardShadow(`) : old; } s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', softly); };
/** What stands further off lies in the morning mist; `more`: further changes to the shader. */
export function misty(m, key, { from = 3.4, thick = 0.030, more = null } = {}) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 setAt; uniform float setSize; uniform float beat; uniform float wind; varying vec3 vSet; varying vec3 vEyeSet;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n  { vec4 at_ = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n  at_ = instanceMatrix * at_;\n#endif\n  vSet = ((modelMatrix * at_).xyz - setAt) / setSize; vEyeSet = (cameraPosition - setAt) / setSize; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float beat; varying vec3 vSet; varying vec3 vEyeSet; ${AIR}`)
      .replace('#include <opaque_fragment>', `{ vec3 far_ = vSet - vEyeSet; float d_ = length(far_), k_ = 1.0 - exp(-max(0.0, d_ - ${from.toFixed(2)}) * ${thick.toFixed(4)} * (1.25 - 0.35 * smoothstep(0.2, 2.6, vSet.y))); vec3 a_ = airAt(vec3(far_.x, max(0.02 * d_, far_.y), far_.z) / d_); outgoingLight = mix(outgoingLight, a_ * 0.92, clamp(k_, 0.0, 0.94)); }\n#include <opaque_fragment>`);
    more?.(s); soften(s);
  }; m.customProgramCacheKey = () => `kumhaar-place-${key}`; return m;
}

const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), KIND = { Uint16Array, Int8Array, Uint8Array };
const files = new Map();
/** The numbers of a shape: read once, kept for whoever asks again. */
export const fetchShape = (name) => { if (!files.has(name)) files.set(name, fetch(`assets/textures/kumhaar_${name}.bin`).then((r) => { if (!r.ok) throw new Error(`kumhaar_${name}.bin: ${r.status}`); return r.arrayBuffer(); }).then((file) => { const long = new DataView(file).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, long))), lists = {}; for (const [n, kind, from, count] of head.arrays) lists[n] = new KIND[kind](file, 4 + long + from, count); return { ...head, ...lists }; })); return files.get(name); };

/** The numbers as a geometry: first the coarse shell and the coarse skin, then the middle skin, then the fine skin and `layers` shells round it. */
export function read(s, layers = 3, wool = false) {
  const { corners: n, lo, size, bones, marks } = s, L = layers + 1, N = n * L, position = new Float32Array(N * 3), normal = new Float32Array(N * 3), color = new Float32Array(N * 3), own = new Float32Array(N * 4), lie = new Float32Array(N * 3), lay = new Float32Array(N), gape = new Float32Array(N * 2), spot = new Float32Array(N * 3), way = new Float32Array(N * 3), skinIndex = new Uint16Array(N * 4), skinWeight = new Float32Array(N * 4);
  const isHead = bones.map((b) => /^(head|jaw|lip|brow|nose|horn)/.test(b.name)), isEar = bones.map((b) => /^ear/.test(b.name)), at = bones.find((b) => b.name === 'head').at;
  for (let i = 0; i < n; i += 1) {
    let head = 0, ear = 0; for (let c = 0; c < 4; c += 1) { const b = s.bone[i * 4 + c], w = s.share[i * 4 + c] / 255; if (isHead[b]) head += w; if (isEar[b]) ear += w; }
    const p = [0, 1, 2].map((c) => lo[c] + (s.pos[i * 3 + c] / 65535) * size[c]), m = [0, 1, 2].map((c) => s.nor[i * 3 + c] / 127);
    // In the face the room of the hair is turned so that the face looks straight ahead in it.
    const a = -(marks.down ?? 0) * smooth(head + ear), ca = Math.cos(a), sa = Math.sin(a), turn = ([x, y, z]) => [x, y * ca - z * sa, y * sa + z * ca], q0 = turn([p[0], p[1] - at[1], p[2] - at[2]]), w0 = turn(m); let q = [q0[0], q0[1] + at[1], q0[2] + at[2]], w = w0; if (ear > 0.5) { const t = marks.ears === 'up' ? ([x, y, z]) => [x, z, -y] : marks.ears === 'hang' ? ([x, y, z]) => [x, z, y] : ([x, y, z]) => [y, z, x]; q = t(q); w = t(w0); }
    for (let l = 0; l < L; l += 1) { const v = l * n + i; lay[v] = layers ? l / layers : 0; if (s.gape) { gape[v * 2] = s.gape[i * 2] / 63.75 - 2; gape[v * 2 + 1] = s.gape[i * 2 + 1] / 255; } for (let c = 0; c < 3; c += 1) { position[v * 3 + c] = p[c]; normal[v * 3 + c] = m[c]; color[v * 3 + c] = linear(s.col[i * 3 + c] / 255); lie[v * 3 + c] = s.lie[i * 3 + c] / 127; spot[v * 3 + c] = q[c]; way[v * 3 + c] = w[c]; } for (let c = 0; c < 4; c += 1) { own[v * 4 + c] = s.own[i * 4 + c] / 255; skinIndex[v * 4 + c] = s.bone[i * 4 + c]; skinWeight[v * 4 + c] = s.share[i * 4 + c] / 255; } }
  }
  const bald = (i) => s.own[i * 4] < 10 && (!wool || s.own[i * 4 + 3] < 10), /* hooves, noses and eyelids need no shells */ furry = []; for (let i = 0; i < s.list.length; i += 3) if (!(bald(s.list[i]) && bald(s.list[i + 1]) && bald(s.list[i + 2]))) furry.push(s.list[i], s.list[i + 1], s.list[i + 2]);
  const low = s.low.length, mid = s.mid.length, one = s.list.length, fur = furry.length, index = new Uint32Array(low * 2 + mid + one + fur * layers), shell = n * Math.max(1, Math.round(layers * 0.6)); for (let i = 0; i < low; i += 1) { index[i] = s.low[i] + (layers ? shell : 0); index[low + i] = s.low[i]; } for (let i = 0; i < mid; i += 1) index[low * 2 + i] = s.mid[i]; for (let i = 0; i < one; i += 1) index[low * 2 + mid + i] = s.list[i]; for (let l = 0; l < layers; l += 1) for (let i = 0; i < fur; i += 1) index[low * 2 + mid + one + l * fur + i] = furry[i] + (l + 1) * n;
  const g = new THREE.BufferGeometry(); for (const [k, list, c] of [['position', position, 3], ['normal', normal, 3], ['color', color, 3], ['own', own, 4], ['lie', lie, 3], ['lay', lay, 1], ['gape', gape, 2], ['spot', spot, 3], ['way', way, 3], ['skinIndex', skinIndex, 4], ['skinWeight', skinWeight, 4]]) g.setAttribute(k, new THREE.BufferAttribute(list, c)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.userData = { low, mid, one, fur, layers }; return g;
}

/** A body on its bones: `joint.<name>` moves; `home.<name>` where each joint sits on the one above it when at rest. */
export class Body {
  constructor(s, material, { layers = 3, wool = false } = {}) {
    const g = this.geometry = read(s, layers, wool), { low, mid, one, fur } = g.userData, joint = this.joint = {}, home = this.home = {}, at = this.at = {}, list = s.bones.map(({ name, up, at: p }) => { const b = joint[name] = new THREE.Bone(); at[name] = p; b.position.fromArray(up ? p.map((v, c) => v - at[up][c]) : p); home[name] = b.position.clone(); if (up) joint[up].add(b); return b; });
    this.marks = s.marks; const root = this.group = new THREE.Group(), m = this.mesh = new THREE.SkinnedMesh(g, material); this.root = joint[s.bones[0].name]; root.add(this.root); root.updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(list); m.bind(this.skeleton, new THREE.Matrix4()); m.frustumCulled = false; root.add(m); quiet(m, true, true); this.low = low; this.mid = mid; this.one = one; this.fur = fur; this.layers = layers; this.near();
    m.onBeforeShadow = () => g.setDrawRange(low, low); m.onAfterShadow = m.onBeforeRender = () => g.setDrawRange(...this.range);
  }
  near(shells = this.layers) { this.range = [this.low * 2 + this.mid, this.one + this.fur * Math.min(shells, this.layers)]; this.geometry.setDrawRange(...this.range); }
  middle() { this.range = [this.low * 2, this.mid]; this.geometry.setDrawRange(...this.range); }
  far(shell = true) { this.range = shell ? [0, this.low * 2] : [this.low, this.low]; this.geometry.setDrawRange(...this.range); }
  /** A thing fixed to a bone, given where it is when the animal is at rest. */
  fix(name, thing, p = [0, 0, 0]) { thing.position.set(p[0] - this.at[name][0], p[1] - this.at[name][1], p[2] - this.at[name][2]); this.joint[name].add(thing); return thing; }
  /** All bones as they were made. */
  rest() { for (const [n, b] of Object.entries(this.joint)) { b.position.copy(this.home[n]); b.quaternion.identity(); b.scale.setScalar(1); } }
  remove() { this.geometry.dispose(); this.skeleton.dispose(); this.group.removeFromParent(); }
}

/* ----------------------------------------------------------------- hair -- */

let tips = null;
/** The tips of short hairs, all lying one way (up the picture): red how long the hair is at that spot, green each hair's own tone, blue tufts, and in the last how a tuft leans. It repeats. */
export function hairTips(W = 256, H = 256, A = 50, B = 10) {
  if (tips) return tips; const data = new Uint8Array(W * H * 4), wrap = (v, n) => ((v % n) + n) % n; for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
    const x = (i / W) * A + 0.8 * Math.sin((j / H) * TAU * 2 + (i / W) * TAU * 3) + 0.35 * Math.sin((j / H) * TAU * 5 - (i / W) * TAU * 4), y = (j / H) * B, a = Math.floor(x), b = Math.floor(y); let best = 0, who = 0; for (let q = -1; q <= 1; q += 1) for (let p = -1; p <= 1; p += 1) { const n = wrap(b + q, B) * A + wrap(a + p, A), dx = x - (a + p + 0.1 + 0.8 * some(n, 1)), dy = y - (b + q + some(n, 2)), long = 0.62 + 0.35 * some(n, 6), k = clamp01(1 - (dx * dx) / (0.36 * (1 - 0.75 * clamp01(dy / long + 0.5)) + 0.015)) * clamp01(1 - (dy / long) ** 2) * (0.45 + 0.55 * some(n, 3)); if (k > best) { best = k; who = n; } }
    const k = (j * W + i) * 4; data[k] = 255 * Math.sqrt(best); data[k + 1] = 255 * some(who, 4); data[k + 2] = 255 * (0.5 + 0.22 * Math.sin((i / W) * TAU * 3 + 2 * Math.sin((j / H) * TAU * 2)) + 0.22 * Math.sin((j / H) * TAU * 3 + 1.7 * Math.sin((i / W) * TAU * 2))); data[k + 3] = 255;
  }
  tips = dots(data, W, H, { repeat: true }); return tips;
}
export const letBodiesGo = () => { tips?.dispose(); tips = null; files.clear(); };

/**
 * `long`: the longest hair, metres; `fine`: how often the picture of hair lies on a metre; `gloss`: how much a combed coat shines; `lift`: how far the hair
 * stands off the skin (a calf's is woolly, a cow's lies flat). `u`: what another coat of the same animal uses, to move with it.
 */
export function furStuff({ long = 0.018, fine = 7.5, gloss = 0.5, lift = 0.6, u: given = null, key = 'coat' } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: '#efeae2', vertexColors: true, roughness: 0.78, metalness: 0, envMapIntensity: 0.55, ...COVER() }), u = m.userData.u = given ?? { tips: { value: hairTips() }, hairs: { value: long }, fine: { value: fine }, gloss: { value: gloss }, lift: { value: lift }, press: { value: new THREE.Vector4(0, -9, 0, 0.05) }, pressTo: { value: new THREE.Vector4(0, 0, -1, 0) }, beat: { value: 0 }, warm: { value: 0 }, shut: { value: 0 }, open: { value: 0 }, lipLine: { value: 0 }, fold: { value: 0 }, lipHue: { value: new THREE.Color('#4b342b') }, eyeAt: { value: new THREE.Vector4(9, 9, 9, 0.01) }, eyeOut: { value: new THREE.Vector3(1, 0, 0) }, lidHue: { value: new THREE.Color('#b08a62') }, lidLow: { value: new THREE.Color('#b08a62') } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lay; attribute vec2 gape; varying vec2 vGape; attribute vec4 own; attribute vec3 lie; attribute vec3 spot; attribute vec3 way; uniform float shut; uniform vec4 eyeAt; uniform vec3 eyeOut; uniform vec3 lidHue; uniform vec3 lidLow; uniform vec4 press; uniform vec4 pressTo; uniform float hairs; uniform float beat; uniform float lift; varying float vLay; varying vec4 vOwn; varying vec3 vSpot; varying vec3 vWay; varying vec3 vLie;')
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
  float shut_ = 0.0; if (shut > 0.0) { shut_ = shut * smoothstep(1.75, 1.15, distance(vec3(abs(position.x), position.yz), eyeAt.xyz) / eyeAt.w); objectNormal = normalize(mix(objectNormal, vec3(eyeOut.x * sign(position.x), eyeOut.yz), 0.85 * shut_)); } // a shut eye: the skin runs smoothly over it`)
      .replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n#ifdef USE_SKINNING\n  vLie = normalMatrix * mat3(skinMatrix) * lie;\n#else\n  vLie = normalMatrix * lie;\n#endif')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vLay = lay; vOwn = own; vGape = gape; vSpot = spot; vWay = way;
  vColor.rgb = mix(vColor.rgb, mix(lidLow, lidHue, smoothstep(-0.7, 0.35, (position.y - eyeAt.y) / eyeAt.w)), shut_); vOwn.y = mix(vOwn.y, 1.0, shut_); // and no dark rim stays round it
  { float l = own.x * hairs, w = sin(beat * 1.9 + position.y * 9.0 + position.z * 6.0) + 0.6 * sin(beat * 3.1 - position.y * 11.0 + position.z * 10.0);
    transformed += normal * l * lay * lift + lie * l * lay * lay * (1.05 - lift * 0.5 + 0.05 * w); }`)
      // Where a hand strokes, the coat gives: the hair lies down under it and goes with it, and stands up again behind it.
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
  if (pressTo.w > 0.001) { float d_ = distance(transformed, press.xyz) / press.w, k_ = pressTo.w * (1.0 - smoothstep(0.35, 1.0, d_)), ridge_ = pressTo.w * smoothstep(0.7, 1.0, d_) * (1.0 - smoothstep(1.0, 1.5, d_)) * smoothstep(-0.2, 0.7, dot(normalize(transformed - press.xyz + 1e-5), pressTo.xyz)); float l_ = own.x * hairs * lay; transformed += objectNormal * (l_ * (0.75 * ridge_ - 0.80 * k_ * lift) - 0.11 * press.w * k_) + pressTo.xyz * l_ * (0.9 * k_ + 0.5 * ridge_); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tips; uniform float fine; uniform float warm; uniform float gloss; uniform float open; uniform float lipLine; uniform float fold; uniform vec3 lipHue; varying vec2 vGape; varying float vLay; varying vec4 vOwn; varying vec3 vSpot; varying vec3 vWay; varying vec3 vLie;
float gMouth = 0.0;
vec3 hairs2(vec2 a, vec2 b, float k) { return mix(texture2D(tips, a).rgb, texture2D(tips, b).rgb, k); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  // The hair lies along the body (z) or down a leg (y): so is its picture laid on, from the side or from above or in front.
  vec3 way = abs(normalize(vWay)), p = vSpot * fine; float down = smoothstep(0.4, 0.6, vOwn.w), side = smoothstep(-0.12, 0.12, way.y - way.x), front = smoothstep(-0.12, 0.12, way.z - way.x);
  vec3 h = mix(hairs2(vec2(p.y, -p.z * 0.72 + p.y * 0.12), vec2(p.x + 0.37, -p.z * 0.72), side), hairs2(vec2(p.z + 0.21, -p.y * 0.72), vec2(p.x + 0.63, -p.y * 0.72), front), down);
  h = mix(h, mix(texture2D(tips, vec2(p.x + 0.13, p.y * 0.72)).rgb, texture2D(tips, vec2(p.x + 0.4, -p.z * 0.72)).rgb, down), smoothstep(-0.1, 0.12, mix(way.z - max(way.x, way.y), way.y - max(way.x, way.z), down)));
  float broad = mix(texture2D(tips, vec2(p.y * 0.23, p.z * 0.13)).b, texture2D(tips, vec2((p.x + p.z) * 0.23, p.y * 0.13)).b, down), hair = smoothstep(0.02, 0.14, vOwn.x);
  if (vLay > 0.001) { float over = h.r - 0.10 - vLay * 0.80, held = clamp(over / max(fwidth(over) * 1.3, 0.10) + 0.5, 0.0, 1.0) * smoothstep(0.015, 0.05, vOwn.x); if (held < 0.05) discard; diffuseColor.a = held; }
  { float up = vLay > 0.001 ? vLay : 0.3 * h.r, light = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); vec3 c = diffuseColor.rgb;
    // Deep down the coat is darker and redder, the tips have been in the sun.
    vec3 deepHue = mix(vec3(0.62, 0.50, 0.42), vec3(0.82, 0.77, 0.70), smoothstep(0.2, 0.7, light)), tipHue = mix(vec3(1.32, 1.24, 1.12), vec3(1.05), smoothstep(0.25, 0.7, light)); float calm = mix(0.45, 1.0, smoothstep(0.35, 0.9, vOwn.x)); vec3 coat = c * mix(vec3(1.0), mix(deepHue, tipHue, smoothstep(0.0, 0.8, up)), calm) * mix(1.0 - 0.10 * calm, 1.0 + 0.10 * calm, h.g) * mix(0.90, 1.09, broad);
    diffuseColor.rgb = mix(c, coat, hair) * mix(vec3(0.30, 0.24, 0.22), vec3(1.0), vOwn.y); }`)
      .replace('#include <roughnessmap_fragment>', `// The mouth: what lies between the lips when it opens is cut here, along the line of the lips, and not by the corners of the net.
  diffuseColor.rgb = mix(diffuseColor.rgb, lipHue, lipLine * mix(smoothstep(0.0, 0.6, vGape.y) * (1.0 - smoothstep(0.42, 0.80, abs(vGape.x))), smoothstep(0.05, 0.85, vGape.y) * (1.0 - smoothstep(0.20, 1.25, abs(vGape.x))), fold)); // shut, it is one soft line (fold: softer still, and it fades at its ends)
  if (open * vGape.y > 0.02) { float g_ = abs(vGape.x) / (open * vGape.y), m_ = 1.0 - smoothstep(0.88, 1.0, g_), rim_ = (1.0 - smoothstep(1.0, 1.25, g_)) * (1.0 - m_), ajar = mix(1.0, smoothstep(0.10, 0.50, open), fold); m_ *= ajar; rim_ *= ajar; /* hardly open, it is still the soft fold and no black line */ if (vLay > 0.001 && g_ < 1.0) discard; diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(0.085, 0.045, 0.036), 0.75 * rim_), vec3(0.150, 0.026, 0.024), m_); gMouth = m_; }
  float roughnessFactor = mix(0.84, 0.34, vOwn.z);`)
      .replace('#include <normal_fragment_maps>', '{ vec2 l = vec2(dFdx(h.r), dFdy(h.r)); normal = normalize(normal - vec3(l, 0.0) * 0.34 * hair * faceDirection); }')
      .replace('#include <opaque_fragment>', `{ // The low sun comes through the outer hairs at the rim, and lies as a silky band across the combed coat.
    float turned = pow(1.0 - clamp(dot(nonPerturbedNormal, normalize(vViewPosition)), 0.0, 1.0), 2.6); outgoingLight += turned * hair * (0.08 + 0.42 * vLay) * (reflectedLight.directDiffuse * 1.2 + reflectedLight.indirectDiffuse * 0.8) * vec3(1.12, 1.0, 0.82);
    #if NUM_DIR_LIGHTS > 0
    { vec3 T = normalize(vLie + nonPerturbedNormal * (h.g - 0.5) * 0.55), Hv = normalize(directionalLights[0].direction + normalize(vViewPosition)); float th = dot(T, Hv), band = pow(max(0.0, sqrt(max(0.0, 1.0 - th * th))), 46.0) * smoothstep(0.0, 0.35, dot(nonPerturbedNormal, directionalLights[0].direction)), sun = dot(reflectedLight.directDiffuse, vec3(0.33)) / max(0.02, dot(diffuseColor.rgb, vec3(0.33)));
      outgoingLight += gloss * hair * band * sun * (0.35 + 0.65 * h.r) * (diffuseColor.rgb * 0.55 + vec3(0.06, 0.055, 0.048)); }
    #endif
    outgoingLight += diffuseColor.rgb * warm * vec3(0.5, 0.42, 0.26) * (0.3 + turned); vec3 throat = lipLine > 0.0 ? mix(vec3(0.052, 0.013, 0.014), vec3(0.42, 0.125, 0.115), smoothstep(0.05, -0.75, vGape.x)) : vec3(0.200, 0.036, 0.034) * mix(1.0, 0.42, smoothstep(-0.9, 0.9, vGape.x)); outgoingLight = mix(outgoingLight, throat, (lipLine > 0.0 ? 0.96 : 0.86) * gMouth); } // dark above, the tongue below
#include <opaque_fragment>`);
    m.userData.more?.(s); soften(s);
  };
  m.customProgramCacheKey = () => `kumhaar-fur-${key}`; return m;
}

/* ----------------------------------------------------------------- eyes -- */

/**
 * One eye. Set each frame: `look` [across, up], `lid` 0 open to 1 shut, `happy` 0 to 1 (how a shut eye curves: 0 a sleeping bow, 1 a
 * laughing arc), `wide` 0 to 1 astonished, `soft` how far the cheek lifts the lower lid, `sad` how far the outer end of the upper lid
 * falls. `side`: 1 its left eye, -1 its right. `clear` 1: an iris that is light all round, as a cat's; `spark`: how large the two lights are. `mark`: where it is and how large its opening (from the shape's file).
 */
export class Eye {
  constructor(body, mark, side, { iris = '#6b3413', rim = '#1d0b05', skin = '#c9a27a', lash = '#24160f', white = '#cdb9a0', big = 0.80, flat = 0.72, lashes = 1, ring = 1, pupil = 0.40, clear = 0, spark = 1 } = {}) {
    const c = (v) => ({ value: new THREE.Color(v) }), r = mark.ball, u = this.u = { look: { value: new THREE.Vector2() }, lid: { value: 0 }, happy: { value: 0 }, wide: { value: 0 }, soft: { value: 0 }, sad: { value: 0 }, wet: { value: 0 }, warm: { value: 0 }, iris: c(iris), rim: c(rim), skin: c(skin), skin2: c(skin), lash: c(lash), white: c(white), big: { value: big }, flat_: { value: flat }, side: { value: side }, ring: { value: ring }, pup: { value: pupil }, clear: { value: clear }, spark: { value: spark }, bow: { value: new THREE.Vector2(mark.round ? 2 : 2.1, mark.round || 0.72) }, hole: { value: new THREE.Vector3(mark.half / r, mark.high / r, mark.low / r) }, tips: { value: hairTips() } };
    this.mark = mark; this.side = side; const at = this.at = new THREE.Group(), x = new THREE.Vector3(side * mark.right[0], mark.right[1], mark.right[2]).multiplyScalar(side), y = new THREE.Vector3(side * mark.up[0], mark.up[1], mark.up[2]), z = new THREE.Vector3(side * mark.out[0], mark.out[1], mark.out[2]); at.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); body.fix('head', at, [side * mark.at[0], mark.at[1], mark.at[2]]);
    const g = new THREE.SphereGeometry(r * (mark.round ? 1.075 : 0.985), 20, 9, 0, TAU, 0, Math.PI * 0.5).rotateX(Math.PI / 2), m = new THREE.MeshStandardMaterial({ roughness: 0.08, metalness: 0, envMapIntensity: 0.55 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOn; varying vec3 vFront;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vOn = normal; vFront = normalMatrix * vec3(0.0, 0.0, 1.0);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vOn; varying vec3 vFront; uniform vec2 look; uniform float lid; uniform float happy; uniform float wide; uniform float soft; uniform float sad; uniform float wet; uniform float warm; uniform vec3 iris; uniform vec3 rim; uniform vec3 skin; uniform vec3 skin2; uniform vec3 lash; uniform vec3 white; uniform float big; uniform float flat_; uniform float side; uniform float ring; uniform float pup; uniform float clear; uniform float spark; uniform vec2 bow; uniform vec3 hole; uniform sampler2D tips; float gLid = 0.0;`)
        .replace('#include <color_fragment>', `{ vec3 d = normalize(vOn); vec2 p = d.xy; float x = p.x / hole.x, ax = min(1.0, abs(x)), out_ = x * side, c = pow(max(0.0, 1.0 - pow(ax, bow.x)), bow.y), shut = mix(-0.62 * hole.z * (1.0 - x * x), hole.y * (0.30 - 0.62 * x * x), happy);
  if (bow.x < 2.05 ? length(vec2(x, p.y / (p.y > 0.0 ? hole.y : hole.z))) > 1.13 : (abs(x) > 1.16 || p.y < -hole.z * 1.22 || p.y > hole.y * 1.45)) discard;
  float upper = mix(mix(1.0, 1.25, wide) * hole.y * c - sad * 0.10 * (0.4 + out_) - 0.02, shut, lid), lower = mix(-1.12 * hole.z * c + 0.42 * soft * hole.z, shut, lid), px = max(fwidth(p.y), 0.004), edge = min(upper - p.y, p.y - lower), open = clamp(edge / px + 0.5, 0.0, 1.0);
  vec2 q = p - look * mix(0.30, 0.19, clear); float r = length(q) / big, ang = atan(q.y, q.x), e = max(fwidth(r), 0.012), r2 = length(q * vec2(flat_, 1.0)) / big, pupil = pup + 0.07 * wide;
  vec3 ball = white * mix(0.42, 1.0, smoothstep(0.95, 0.5, length(p)));
  // The iris: nearly black at its rim, warm and glowing below, where the light that comes in from above falls on it.
  float ray = texture2D(tips, vec2(ang * 0.55, r * 0.20)).r; vec3 ir = mix(iris * mix(0.62, 0.90, clear), iris * mix(1.75, 1.40, clear) + vec3(0.030, 0.017, 0.004) * (1.0 - clear), smoothstep(0.25, -0.75, q.y / big) * smoothstep(0.38, 0.72, r)); ir *= mix(0.74, 0.86, clear) + mix(0.5, 0.26, clear) * ray; ir = mix(ir, rim, smoothstep(mix(0.72, 0.74, clear), mix(0.98, 1.02, clear), r)); // (clear: the iris of a cat, light all round)
  ir = mix(ir, vec3(0.0045, 0.0035, 0.004), 1.0 - smoothstep(pupil - 0.05, pupil + 0.05, r2)); ball = mix(ir, ball, smoothstep(1.0 - e, 1.0 + e, r));
  ball *= mix(mix(0.30, 0.42, clear), 1.0, smoothstep(0.0, mix(0.30, 0.28, clear), upper - p.y)) * mix(0.55, 1.0, smoothstep(1.02, 0.78, ax));
  // Two lights that never leave a living eye, one large and one small; in tears a third lies along the lower lid.
  vec2 g1 = p - look * 0.12 - vec2(-0.20, 0.24), g2 = p - look * mix(0.26, 0.16, clear) - vec2(0.24, -0.26); ball += vec3(1.0, 0.98, 0.94) * (1.5 * smoothstep(0.155, 0.105, length(g1 * vec2(1.0, 0.84)) / spark) + 0.42 * smoothstep(0.085, 0.04, length(g2) / spark)); ball += wet * vec3(0.85, 0.9, 1.0) * smoothstep(0.1, 0.03, abs(p.y - lower - 0.06)) * 0.6;
  // The lid: the colour and the short hair of the face, darker towards its edge, where the lashes grow.
  float line = smoothstep(mix(0.07, 0.115, lid) + px, mix(0.03, 0.055, lid), abs(edge)) * mix(1.0, smoothstep(1.02, 0.96, abs(x)), max(clear, bow.x < 2.05 ? 1.0 - ring : 0.0) * (1.0 - lid)); vec3 hr = texture2D(tips, vec2(p.x * 0.42 + 0.3 * p.x * p.y, p.y * 0.30)).rgb; float furry = smoothstep(0.03, 0.20, abs(edge)) * mix(smoothstep(-0.05, 0.25, p.y), 1.0, lid); vec3 cover = mix(skin2, skin, smoothstep(-0.7, 0.35, p.y)) * (0.98 + 0.05 * d.y + 0.22 * (hr.r - 0.42) * furry) * mix(1.0, mix(0.93, 1.06, hr.g), furry); cover = mix(cover, lash * 1.5 + skin * 0.22, ring * smoothstep(0.55, 1.0, max(ax, p.y / max(hole.y, 0.01))) * (1.0 - lid)); cover *= 1.0 - mix(0.45, 0.22, lid) * smoothstep(0.30, 0.0, abs(edge)); cover = mix(cover, lash * 1.6 + skin * 0.10, ring * smoothstep(0.10, -0.20, p.y) * 0.55 * (1.0 - lid)); cover = mix(cover, lash, max(line * mix(1.0, smoothstep(1.10, 0.80, ax), lid), smoothstep(0.93, 1.08, ax) * 0.7 * ring * (1.0 - lid))); gLid = 1.0 - open;
  diffuseColor.rgb = mix(cover, mix(ball, lash, line * 0.85 * smoothstep(-0.2, 0.2, p.y - lower - 0.15)), open); diffuseColor.rgb *= 1.0 + warm * 0.4 * gLid; }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.92, gLid);')
        .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, totalDiffuse, gLid);\n#include <opaque_fragment>')
        .replace('#include <normal_fragment_maps>', 'normal = normalize(mix(normal, normalize(vFront), 0.72 * gLid)); // a lid lies flat in the face, no egg');
    }; m.customProgramCacheKey = () => 'kumhaar-eye-pets'; this.mesh = quiet(new THREE.Mesh(g, m), true, false); this.mesh.frustumCulled = false; at.add(this.mesh);
    if (lashes) this.lash(lashes, lash);
  }
  /** Long soft lashes in three rows of small tufts along the upper lid: each a thin curved leaf, dense at the root and thin at its end. */
  lash(long, hue) {
    const { ball: r, half, high } = this.mark, n = 30, P = [], I = [], rows = 3; for (let i = 0; i < n; i += 1) { const k = i / (n - 1) * 2 - 1, out = k * this.side, l = r * long * (0.46 + 0.34 * smooth((out + 1) / 1.6)) * (0.72 + 0.5 * some(i, 5)), y0 = high * (1 - Math.abs(k) ** 2.1) ** 0.72 * 0.99, x0 = k * half * 0.97, z0 = Math.sqrt(Math.max(0, r * r - x0 * x0 - y0 * y0)) + 0.0006, lean = 0.55 * k, w = r * 0.026, base = P.length / 3; for (let j = 0; j <= rows; j += 1) { const q = j / rows, f = l * q, up = l * (0.30 * q * q - 0.16 * q), x = x0 + (lean + 0.22 * this.side * q) * f * 0.8 + l * 0.10 * (some(i, 8) - 0.5) * q, y = y0 + up - 0.1 * l * q, z = z0 + f * 0.80 - 0.10 * l * q * q, ww = w * (1 - q * 0.92); P.push(x - ww, y, z, x + ww, y, z); if (j < rows) { const a = base + j * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } }
    this.hairs = quiet(new THREE.Mesh(shape(P, null, I), new THREE.MeshStandardMaterial({ color: hue, roughness: 0.7, side: THREE.DoubleSide, envMapIntensity: 0.3 })), false, false); this.fan = new THREE.Group(); this.fan.add(this.hairs); this.at.add(this.fan);
  }
  /** Take the numbers of the face; `shut`: the lid with its blink. The lashes go down with the lid; in a laughing eye they stay up. */
  show(e, lid) { const { u } = this, glad = u.happy.value = e.happy * clamp01(e.lid * 4), shut = lid + (smooth(lid / 0.55) - lid) * glad; /* a laughing eye is shut, never a slit */ u.lid.value = shut; u.wide.value = e.wide; u.soft.value = e.soft; u.sad.value = e.sad; u.wet.value = e.wet; if (this.fan) this.fan.visible = this.near !== false && shut * e.happy < 0.6; if (this.fan) this.fan.rotation.x = shut * (0.95 - 0.62 * u.happy.value) + 0.06 * e.sad - 0.12 * e.wide; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.hairs?.geometry.dispose(); this.hairs?.material.dispose(); }
}
