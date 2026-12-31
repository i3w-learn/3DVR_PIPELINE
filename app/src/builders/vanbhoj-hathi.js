/**
 * The grown elephant of "Describing words" (vanbhoj.js): its skin, its bones, its eyes, its tusks and its few hairs.
 *
 * The body was sculpted from numbers by tools/build/vanbhoj-hathi.js and lies in assets/textures/vanbhoj_hathi.bin; here it is read, hung on its bones and
 * given its skin: plates and folds that stay where they are when it moves, rings down the trunk, pale freckles on ears and trunk, dust of the park. How it
 * walks and what it does with its trunk: vanbhoj-hathichaal.js. Registers nothing.
 */
const PATH = 'assets/textures/';
const bodies = new Map(); let pictures = null;
const wide = { Int16Array, Uint16Array, Uint8Array, Int8Array };
/** The file as it lies there: read once for every lesson that shows him. */
export const fetchBody = (name = 'vanbhoj_hathi.bin') => bodies.get(name) ?? bodies.set(name, fetch(`${PATH}${name}`).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); }).then((file) => {
  const long = new DataView(file).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, long))), lists = {}; for (const [name, kind, from, count] of head.arrays) lists[name] = new wide[kind](file, 4 + long + from, count); return { head, lists };
})).get(name);
const load = (name, colour, turn) => { const t = new THREE.TextureLoader().load(`${PATH}${name}`); t.wrapS = t.wrapT = turn ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; if (colour) t.colorSpace = THREE.SRGBColorSpace; else t.flipY = false; t.anisotropy = 8; return t; };
export const hidePictures = () => (pictures ??= { hide: load('vanbhoj_hide.jpg', false, true) });
export function forgetHide() { for (const t of Object.values(pictures ?? {})) t.dispose(); pictures = null; }

/** What his skin is made of. `u.lit`: how much of the evening's warm light lies in it. */
function hideStuff(u) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.86, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 look; attribute vec4 more; attribute vec4 place; attribute vec4 worn; varying vec4 vLook; varying vec4 vMore; varying vec4 vPlace; varying vec2 vWorn; varying vec3 vBind; varying vec3 vBindN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLook = look; vMore = more; vPlace = place; vWorn = worn.xy; vBind = position; vBindN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D hide; uniform vec4 eyes; varying vec4 vLook; varying vec4 vMore; varying vec4 vPlace; varying vec2 vWorn; varying vec3 vBind; varying vec3 vBindN;
float h31(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n31(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
vec3 hideLean; float hideDeep, hideGrey;
// The skin tile, laid on from three sides. 'size': repeats a metre along and up. Its slope is given back in the elephant's own directions.
void tile(vec3 p, vec3 w, vec2 size, float strong) {
  vec3 a = texture2D(hide, p.zy * size).rgb, b = texture2D(hide, p.xz * size.xx + 0.37).rgb, c = texture2D(hide, p.xy * size + 0.71).rgb; vec2 sa = (a.xy - 0.5) * size, sb = (b.xy - 0.5) * size.xx, sc = (c.xy - 0.5) * size;
  hideLean += strong * (w.x * vec3(0.0, sa.y, sa.x) + w.y * vec3(sb.x, 0.0, sb.y) + w.z * vec3(sc.x, sc.y, 0.0)); hideDeep = dot(w, vec3(a.b, b.b, c.b));
}`)
      .replace('#include <color_fragment>', `
{
  vec3 bn = normalize(vBindN), w = pow(abs(bn), vec3(5.0)); w /= w.x + w.y + w.z; vec3 p = vBind; if (vWorn.y > 0.5) { /* ivory: warm, darker and streaked where it leaves the skin */ float t = vPlace.x, st = n31(vec3(vPlace.y * 26.0, t * 3.0, 1.0)); hideLean = vec3(0.0); hideGrey = 1.0; hideDeep = 1.0; vec3 iv = mix(vec3(0.50, 0.385, 0.25), vec3(0.76, 0.68, 0.53), smoothstep(0.05, 0.6, t)) * (0.86 + 0.2 * st); diffuseColor.rgb = iv * mix(0.35, 1.0, vLook.x); } else {
  float cloud = n31(p * 4.3), cloud2 = n31(p * 11.0 + 7.0), folds = vLook.z, ear = vMore.w, mouth = vMore.x, trunk = vMore.y;
  hideLean = vec3(0.0); vec3 q = p + (vec3(cloud, cloud2, cloud) - 0.5) * 0.02;
  // Small plates everywhere; where the skin lies in folds the same skin drawn out sideways and larger.
  tile(q, w, vec2(3.1), 0.0050 * (1.0 - 0.55 * ear) * (1.0 - trunk * 0.4)); float deep1 = hideDeep;
  tile(q + 0.3, w, vec2(1.15, 3.7), 0.0066 * mix(0.45, 1.0, folds) * (1.0 - 0.8 * ear) * (1.0 - trunk * 0.5)); float deep2 = hideDeep;
  float deep = clamp(mix(deep1, deep2, mix(0.3, 0.62, folds) * (1.0 - 0.7 * ear)), 0.0, 1.0);
  // The rings of the trunk: close together below, broad above, none quite even.
  float earVein = 0.0; float along = vPlace.x, turn = (vPlace.y - 0.5) * 6.2832, ringAt = along * 1.9, far = ringAt * (1.0 + 0.35 * along), wob = 0.010 * (n31(vec3(turn * 1.7, along * 30.0, 2.0)) - 0.5) + 0.012 * (n31(vec3(turn * 0.8 + 9.0, along * 14.0, 5.0)) - 0.5), ph = (far + wob) * 6.2832 / 0.037, sn = sin(ph), front = smoothstep(-0.7, 0.5, cos(turn));
  float ring = pow(0.5 + 0.5 * sn, 0.45), slopeR = 0.45 * pow(0.5 + 0.5 * sn + 0.02, -0.55) * 0.5 * cos(ph) * 6.2832 / 0.037; hideLean += vec3(0.0, -1.0, 0.0) * clamp(slopeR, -260.0, 260.0) * 0.0021 * trunk * (0.45 + 0.55 * front); deep = mix(deep, deep * 0.6 + 0.42 * ring, trunk * 0.7);
  // Round the eyes the skin lies in soft, broad rings.
  vec3 e = vec3(abs(p.x) - eyes.x, p.y - eyes.y, p.z - eyes.z); float ed = length(e), er = smoothstep(0.075, 0.092, ed) * smoothstep(0.20, 0.12, ed), ep = (ed + 0.010 * (cloud2 - 0.5) + 0.004 * sin(atan(e.y, e.z) * 5.0)) * 6.2832 / 0.021; hideLean += (e / max(ed, 0.01)) * vec3(sign(p.x), 1.0, 1.0) * cos(ep) * er * 0.16; deep = mix(deep, 0.70 + 0.16 * sin(ep), er * 0.4);
  // The veins of the ear.
  if (ear > 0.01) { vec2 v = vPlace.xy; float fan = (v.y - 0.45) / (0.25 + v.x) + 0.05 * sin(v.x * 7.0 + v.y * 9.0) + 0.02 * sin(v.x * 23.0 + v.y * 5.0), a1 = abs(sin(fan * 7.0)), a2 = abs(sin(fan * 17.0 + 3.0 * v.x)); earVein = ear * max((1.0 - smoothstep(0.0, 0.26 - 0.12 * v.x, a1)) * smoothstep(1.0, 0.55, v.x), 0.55 * (1.0 - smoothstep(0.0, 0.3, a2)) * smoothstep(0.25, 0.5, v.x) * smoothstep(1.02, 0.8, v.x)); }
  float face = smoothstep(0.78, 0.98, p.z) * (1.0 - trunk); deep = mix(deep, 0.80, 0.34 * face); float lum = smoothstep(0.30, 0.86, deep); vec3 grey = mix(vec3(0.190, 0.176, 0.170), vec3(0.268, 0.250, 0.240), cloud); grey = mix(grey, vec3(0.240, 0.200, 0.165), 0.55 * smoothstep(0.45, 0.8, cloud2)); vec3 crack = grey * mix(vec3(0.60, 0.585, 0.58), vec3(0.82, 0.81, 0.805), smoothstep(0.35, 0.7, n31(p * 6.0 + 21.0)));
  vec3 c = mix(crack, grey * 1.16, lum);
  // Where he is pink there are grey freckles; more pink towards the rims and down the trunk.
  float spots = n31(p * 150.0) * 0.5 + n31(p * 66.0 + 3.0) * 0.5, much = 0.95 * vLook.y * vMore.z * (0.45 + 0.95 * cloud), pk = smoothstep(0.70 - 0.55 * much, 0.92 - 0.50 * much, spots + 0.25 * (cloud2 - 0.5)) * smoothstep(0.10, 0.55, much); vec3 pink = mix(vec3(0.27, 0.15, 0.125), vec3(0.50, 0.325, 0.28), lum); c = mix(c, pink, clamp(pk, 0.0, 1.0) * 0.78);
  // The inner side of the ear: thinner skin, warm grey and rose, darker towards the hinge, with veins that fork to the rim.
  if (ear > 0.01) { float inner = ear * vWorn.x; c *= mix(1.0, mix(0.60, 0.80, smoothstep(0.05, 0.8, vPlace.x)), inner); c = mix(c, c * vec3(1.10, 0.90, 0.86), 0.7 * inner); c *= 1.0 - (0.24 * inner + 0.08) * earVein; hideLean *= 1.0; }
  // Dust of the lane lies on the high places, and thick on his feet.
  float dust = vLook.w * (0.35 + 0.65 * lum) * (0.55 + 0.6 * cloud2); c = mix(c, vec3(0.47, 0.35, 0.235), clamp(dust * 0.5, 0.0, 0.8));
  // Nails: broad, pale horn at the front of each foot.
  if (p.y < 0.16) { bool fore = p.z > 0.0; vec2 f = vec2(abs(p.x) - (fore ? 0.338 : 0.330), p.z - (fore ? 0.558 : -0.628)); float a = atan(f.x, f.y), k = a / 0.56, n0 = clamp(floor(k + 0.5), -2.0, 2.0), u = (k - n0) * 0.56 * 0.196 / 0.047, v = (p.y - 0.052) / 0.056, nail = smoothstep(1.0, 0.78, u * u + v * v) * smoothstep(0.15, 0.18, length(f)); c = mix(c, vec3(0.46, 0.37, 0.275) * (0.85 + 0.25 * cloud2), 0.85 * nail); }
  // Inside the mouth.
  c = mix(c, mix(vec3(0.30, 0.075, 0.065), vec3(0.46, 0.15, 0.125), cloud2), mouth);
  c *= mix(0.30, 1.0, vLook.x) * mix(vec3(1.0, 0.86, 0.78), vec3(1.0), vLook.x); hideGrey = lum; diffuseColor.rgb = c; hideDeep = deep;
  hideLean *= 1.0 - mouth; }
}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, 0.72, hideGrey); roughnessFactor = mix(roughnessFactor, 0.35, max(vMore.x, vWorn.y));')
      .replace('#include <normal_fragment_maps>', `{
  // The slope is laid on in the picture itself, so that it goes with him however he bends.
  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), bx = dFdx(vBind), by = dFdy(vBind); vec2 dh = vec2(dot(hideLean, bx), dot(hideLean, by)); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection; vec3 g = sign(det) * (dh.x * r1 + dh.y * r2); normal = normalize(abs(det) * normal - g * u_strong);
}`).replace('void main() {', 'uniform float u_strong;\nvoid main() {');
    // Deep in a fold no sun comes: his plain shadow copy is too coarse to say so by itself, and thin bright slivers were left.
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float open = smoothstep(0.45, 0.85, vLook.x); reflectedLight.directDiffuse *= open; reflectedLight.directSpecular *= open; }');
  };
  m.customProgramCacheKey = () => 'vanbhoj-hide';
  return m;
}

/* -------------------------------------------------------------- the eyes -- */

/** Large, dark brown and warm, one soft light in each. `look`: where he looks; `wide`: how open the hole is. */
function eyeStuff(u) {
  return new THREE.ShaderMaterial({ uniforms: u, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vAt; varying vec3 vN; varying vec3 vE; void main() { vAt = position; vec4 m = modelViewMatrix * vec4(position, 1.0); vE = -m.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * m; }',
    fragmentShader: `precision highp float; varying vec3 vAt; varying vec3 vN; varying vec3 vE; uniform vec3 lit; uniform float wide; uniform vec4 lids; uniform vec3 glint;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  // The ball turns; its middle is where it looks. All lengths in parts of its half.
  vec3 d = normalize(vAt); vec2 q = d.xy; float r = length(q) / 0.80, a = atan(q.y, q.x); if (d.z < 0.0) r = 9.0;
  float ray = n2(vec2(a * 8.0, r * 2.2)), ray2 = n2(vec2(a * 21.0, r * 1.2)); vec3 iris = mix(vec3(0.150, 0.062, 0.022), vec3(0.055, 0.020, 0.009), smoothstep(0.42, 0.98, r)) * (0.70 + 0.42 * ray + 0.22 * ray2);
  iris += vec3(0.25, 0.105, 0.030) * smoothstep(0.1, -0.7, q.y / 0.7) * smoothstep(0.36, 0.6, r) * smoothstep(1.02, 0.7, r) * (0.6 + 0.6 * ray2); iris *= mix(1.0, 0.30, smoothstep(0.84, 1.0, r));
  vec3 white = mix(vec3(0.36, 0.28, 0.23), vec3(0.20, 0.115, 0.08), smoothstep(1.02, 1.30, r)); float hole = 0.47 - 0.05 * wide; vec3 c = mix(vec3(0.006, 0.0035, 0.003), iris, smoothstep(hole - 0.05, hole + 0.06, r)); c = mix(c, white, smoothstep(0.96, 1.05, r));
  float round0 = clamp(dot(normalize(vN), normalize(vE)), 0.0, 1.0); c *= 0.55 + 0.45 * smoothstep(0.05, 0.7, round0); c *= lit;
  // One large soft light and a small one low on the other side: they stand still while the ball turns.
  vec3 n0 = normalize(vN), e0 = normalize(vE), rf = reflect(-e0, n0); float big = smoothstep(0.885, 0.925, dot(rf, normalize(glint))), small = smoothstep(0.972, 0.99, dot(rf, normalize(vec3(-glint.x * 0.8, -0.35, glint.z)))); c = mix(c, lit * vec3(1.0, 0.98, 0.94), 0.96 * big); c += lit * vec3(1.0, 0.85, 0.62) * 0.42 * small;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` });
}

export class Hathi {
  /** `root`: where he stands; `far`: the plain copy for when he is far off. Nothing is there until `ready` is done. */
  constructor(root, { far = false } = {}) {
    this.root = root; this.place = new THREE.Group(); root.add(this.place); this.bones = {}; this.u = { hide: { value: null }, eyes: { value: new THREE.Vector4() }, u_strong: { value: 1 } }; this.eyeU = { lit: { value: new THREE.Color(1, 1, 1) }, wide: { value: 0 }, lids: { value: new THREE.Vector4() }, glint: { value: new THREE.Vector3(-0.42, 0.62, 0.72) } };
    this.ready = fetchBody(far ? 'vanbhoj_hathi_far.bin' : 'vanbhoj_hathi.bin').then((b) => { if (!this.gone) this.build(b); return this; });
  }

  build({ head, lists }) {
    this.head = head; this.u.hide.value = hidePictures().hide; this.u.eyes.value.set(...head.eye.at, 0);
    const list = head.bones.map((b) => { const o = new THREE.Bone(); o.name = b.name; this.bones[b.name] = o; return o; }); head.bones.forEach((b, i) => { const up = b.on < 0 ? [0, 0, 0] : head.bones[b.on].at; list[i].position.set(b.at[0] - up[0], b.at[1] - up[1], b.at[2] - up[2]); list[i].userData.home = list[i].position.clone(); (b.on < 0 ? this.place : list[b.on]).add(list[i]); });
    const inverse = head.bones.map((b) => new THREE.Matrix4().makeTranslation(-b.at[0], -b.at[1], -b.at[2])); this.skeleton = new THREE.Skeleton(list, inverse);
    const g = new THREE.BufferGeometry(), p = new Float32Array(head.corners * 3), n = new Float32Array(head.corners * 3); for (let i = 0; i < head.corners; i += 1) for (let c = 0; c < 3; c += 1) { p[i * 3 + c] = (lists.position[i * 4 + c] / 32767) * head.scale; n[i * 3 + c] = lists.normal[i * 4 + c] / 127; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(lists.skinIndex, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(lists.skinWeight, 4, true)); for (const k of ['look', 'more', 'worn']) g.setAttribute(k, new THREE.BufferAttribute(lists[k], 4, true)); g.setAttribute('place', new THREE.BufferAttribute(lists.place, 4, true));
    const cut = head.triangles * 3; g.setIndex(new THREE.BufferAttribute(lists.index.slice(0, cut), 1)); const skin = this.skin = new THREE.SkinnedMesh(g, hideStuff(this.u)); skin.frustumCulled = false; skin.userData = { castShadow: false, receiveShadow: true };
    // A plain copy of him throws the shadow.
    const sg = new THREE.BufferGeometry(); for (const k of ['position', 'skinIndex', 'skinWeight']) sg.setAttribute(k, g.getAttribute(k)); sg.setIndex(new THREE.BufferAttribute(lists.index.slice(cut), 1)); sg.setDrawRange(0, 0); const s = this.shade = new THREE.SkinnedMesh(sg, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.DoubleSide })); s.frustumCulled = false; s.castShadow = true; s.receiveShadow = false; s.userData = { castShadow: true, receiveShadow: false }; s.onBeforeShadow = () => sg.setDrawRange(0, Infinity); s.onAfterShadow = () => sg.setDrawRange(0, 0);
    this.place.add(skin, s); this.place.updateMatrixWorld(true); skin.bind(this.skeleton, new THREE.Matrix4()); s.bind(this.skeleton, new THREE.Matrix4());
    this.fuzz = this.fuzzOf(lists, head);
    // The eyes, each in its own place that looks out of the head.
    const e = head.eye; this.eyes = [1, -1].map((side) => { const at = new THREE.Group(), ball = new THREE.Mesh(new THREE.SphereGeometry(e.ball, 16, 10), eyeStuff(this.eyeU)), h = head.bones.find((b) => b.name === 'head').at; at.position.set(side * e.at[0] - h[0], e.at[1] - h[1], e.at[2] - h[2]); at.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(side * e.right[0], e.right[1], e.right[2]).multiplyScalar(side), new THREE.Vector3(side * e.up[0], e.up[1], e.up[2]), new THREE.Vector3(side * e.out[0], e.out[1], e.out[2]))); ball.userData = { castShadow: false, receiveShadow: false }; at.add(ball); this.bones.head.add(at); return { at, ball, side }; });
  }

  /** The fuzz: every hair one thin leaf, brown at its root and gold where the light comes through its tip. */
  fuzzOf(l, head) {
    const n = head.hairs, at = new Float32Array(n * 9), nor = new Float32Array(n * 9), bone = new Uint8Array(n * 12), share = new Uint8Array(n * 12), up = new Float32Array(n * 6), p = new THREE.Vector3(), o = new THREE.Vector3(), side = new THREE.Vector3(), q = new THREE.Vector3(), some = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < n; i += 1) { p.set(...[0, 1, 2].map((c) => (l.hairAt[i * 4 + c] / 32767) * head.scale)); o.set(...[0, 1, 2].map((c) => l.hairN[i * 4 + c] / 127)); const long = l.hairAt[i * 4 + 3] / 32767, a = some(i, 1) * 6.283; side.set(Math.cos(a), 0.2, Math.sin(a)).cross(o).normalize(); q.copy(o).addScaledVector(side, 0.5 * (some(i, 2) - 0.5)); q.z -= 0.75; q.y += 0.15; q.normalize();
      for (let k = 0; k < 3; k += 1) { const v = p.clone().addScaledVector(side, k === 2 ? 0 : (k ? 0.0014 : -0.0014)).addScaledVector(k === 2 ? q : o, k === 2 ? long : -0.003), b = i * 3 + k; at.set(v.toArray(), b * 3); nor.set(o.toArray(), b * 3); up[b * 2] = k === 2 ? 1 : 0; up[b * 2 + 1] = some(i, 5); for (let c = 0; c < 4; c += 1) { bone[b * 4 + c] = l.hairBone[i * 4 + c]; share[b * 4 + c] = l.hairShare[i * 4 + c]; } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(share, 4, true)); g.setAttribute('up', new THREE.BufferAttribute(up, 2));
    const m = new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 up; varying vec2 vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = up;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vUp;').replace('#include <color_fragment>', 'diffuseColor.rgb = mix(vec3(0.12, 0.10, 0.09), vec3(0.24, 0.20, 0.17), vUp.x) * (0.75 + 0.5 * vUp.y);'); }; m.customProgramCacheKey = () => 'vanbhoj-fuzz';
    const mesh = new THREE.SkinnedMesh(g, m); mesh.frustumCulled = false; mesh.userData = { castShadow: false, receiveShadow: true }; this.place.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(this.skeleton, new THREE.Matrix4()); return mesh;
  }

  remove() { this.gone = true; this.fuzz?.geometry.dispose(); this.fuzz?.material.dispose(); this.skin?.geometry.dispose(); this.skin?.material.dispose(); this.shade?.geometry.dispose(); this.shade?.material.dispose(); this.skeleton?.dispose(); for (const e of this.eyes ?? []) { e.ball.geometry.dispose(); e.ball.material.dispose(); } forgetHide(); this.place.removeFromParent(); }
}
