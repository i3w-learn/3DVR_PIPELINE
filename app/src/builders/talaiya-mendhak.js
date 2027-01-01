/**
 * THE FIVE FROGS of "Take away: frogs on the pond" (talaiya.js): green pond frogs, wet from the water, each with its own green, its own spots and its own size, with
 * golden eyes that look at the child, a wide mouth that smiles, long toes, and a throat that swells like a bubble when it calls.
 *
 * Their net comes from tools/build/talaiya-frog.js. Each part of a leg goes from joint to joint, so it folds as closely as a real leg and stretches whole in a leap
 * (after the frog of "Sunny day and rainy day", barkha-mendhak.js). `show(i, clock, how)` is told where frog `i` is, how far it has leapt, how low it crouches and how
 * full its throat is; it remembers nothing. Registers nothing.
 */
import { V, clamp01, hex, joined, mix, quiet, smooth, solid, some } from './talaiya-cheez.js';
import { lists } from './talaiya-jan.js';
import { twin } from './talaiya-paani.js';

const M = () => new THREE.Matrix4(), SIZE = 0.232;
/** Each one: how large, the green of its back, the colour of its spots, how many (0 to 1), how close together, how light the line down its back is, how strong its stripes are, how fast it blinks. */
export const FROGS = [
  { size: 0.96, back: '#5c8a22', spot: '#2c5510', many: 0.62, near: 4.3, stripe: 0, lines: 0, seed: 3 },
  { size: 1.03, back: '#2f6b2c', spot: '#17431a', many: 0.30, near: 3.6, stripe: 0, lines: 0, seed: 17 },
  { size: 0.84, back: '#93a83a', spot: '#6f8a22', many: 0.36, near: 5.0, stripe: 0, lines: 0, seed: 31 },
  { size: 1.03, back: '#7c5a2a', spot: '#4a3012', many: 0.55, near: 4.0, stripe: 0, lines: 0, seed: 48 },
  { size: 0.95, back: '#44802a', spot: '#2c5a1c', many: 0, near: 4.0, stripe: 0.9, lines: 1, seed: 66 },
];
/** How high a frog is, from its toes to the top of its eyes, in metres. */
export const tall = (i) => 1.37 * SIZE * FROGS[i].size;
/** What all of them share: the light of the sky, the low sun and its colour. */
const W = { airHue: { value: new THREE.Vector3(0.5, 0.5, 0.5) }, sunTo: { value: new THREE.Vector3(0, 0.1, -1) }, sunWarm: { value: new THREE.Vector3() } };
const SKIN = `
float hash_(vec3 c) { return fract(sin(dot(c, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float cell_(vec3 p, float k) { vec3 q = p * k, c = floor(q), f = q - c - 0.5; vec3 r = vec3(hash_(c), hash_(c + 17.3), hash_(c + 41.9)); float big = mix(0.10, 0.34, r.x * r.x); return smoothstep(big, big * 0.15, length(f - (r - 0.5) * 0.36)) * big * 3.0; }
/** Round spots, each in its own place, soft at the edge. */
float spots_(vec3 p, float many) { vec3 c = floor(p), f = p - c - 0.5, r = vec3(hash_(c + 3.1), hash_(c + 29.3), hash_(c + 53.9)); float big = mix(0.20, 0.36, r.y); return step(r.z, many) * (1.0 - smoothstep(big * 0.72, big, length(f - (r.yxz - 0.5) * 0.26))); }
float cloud_(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hash_(i), hash_(i + vec3(1, 0, 0)), f.x), mix(hash_(i + vec3(0, 1, 0)), hash_(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash_(i + vec3(0, 0, 1)), hash_(i + vec3(1, 0, 1)), f.x), mix(hash_(i + vec3(0, 1, 1)), hash_(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
/** The mouth: one line round the front of the head; its corners go up. */
float mouth_(vec3 p) { float x = abs(p.x); return p.y - (0.826 + 0.105 * smoothstep(0.14, 0.56, x) + 0.010 * cos(x * 9.0)); }`;

/** The skin of one frog; `u` are its own numbers. */
function skinOf(u) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, envMapIntensity: 0.9 }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, W); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 look; attribute float part, back; uniform float puff; varying vec3 vOwn; varying vec2 vLook; varying float vBody, vBack;').replace('#include <begin_vertex>', `#include <begin_vertex>
  vOwn = position; vLook = look; vBody = 1.0 - step(0.5, part); vBack = back; { /* the throat: from flat to a ball */ float k = look.x * puff; vec3 c = vec3(0.0, 0.66, 0.60), to = normalize(position - c) * vec3(0.58, 0.46, 0.58) + c + vec3(0.0, -0.09, 0.18); transformed = mix(transformed, to, clamp(k * 1.15, 0.0, 1.0)); }`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(mix(objectNormal, normalize(position - vec3(0.0, 0.66, 0.60)), clamp(look.x * puff, 0.0, 1.0)));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float puff, glow, lines; uniform vec3 backHue, spotHue, airHue, sunTo, sunWarm; uniform vec4 own; varying vec3 vOwn; varying vec2 vLook; varying float vBody, vBack; ${SKIN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  float throat_ = vLook.x * puff * vBody, up_ = vBack; { vec3 at = vOwn + vec3(own.x, own.x * 0.37, (1.0 - vBody) * 5.0); float soft_ = cloud_(at * 6.0) - 0.5; up_ += 0.12 * soft_;
    vec3 cream = vec3(0.56, 0.52, 0.27), side = mix(vec3(0.52, 0.53, 0.10), backHue, 0.35), c = mix(cream, side, smoothstep(0.02, 0.44, up_)); c = mix(c, backHue, smoothstep(0.30, 0.74, up_)); c = mix(c, backHue * 1.5 + vec3(0.03, 0.03, 0.0), 0.35 * smoothstep(0.75, 1.0, up_) * cloud_(at * 2.2));
    /* the face stays plain and kind: no spot on it */ float on = smoothstep(0.50, 0.70, up_) * (vBody > 0.5 ? 1.0 - smoothstep(0.52, 0.74, vOwn.z) : 0.8); c = mix(c, spotHue, 0.78 * on * spots_(at * own.y, own.z)); if (vBody > 0.5) { float x_ = abs(vOwn.x) + 0.012 * soft_, band = smoothstep(0.050, 0.030, abs(x_ - 0.30)) + smoothstep(0.045, 0.026, abs(x_ - 0.50)); band += smoothstep(0.060, 0.034, abs(x_ - 0.19)) * smoothstep(0.86, 1.0, vOwn.z); c = mix(c, vec3(0.60, 0.62, 0.20), 0.80 * lines * min(1.0, band) * smoothstep(0.36, 0.56, up_) * smoothstep(1.06, 0.94, vOwn.z)); }
    if (vBody > 0.5) { /* the pale line down the back, the round ear behind the eye, the nostrils */ c = mix(c, vec3(0.62, 0.66, 0.24), own.w * 0.75 * smoothstep(0.075, 0.035, abs(vOwn.x) + 0.02 * soft_) * smoothstep(0.7, 0.92, vOwn.y) * smoothstep(1.10, 0.98, vOwn.z)); float ear = length(vec3(abs(vOwn.x) - 0.52, vOwn.y - 0.90, vOwn.z - 0.17)); c = mix(c, side * 0.75, 0.55 * smoothstep(0.125, 0.10, ear)); c *= 1.0 - 0.40 * smoothstep(0.022, 0.006, abs(ear - 0.115)); c *= 1.0 - 0.8 * smoothstep(0.034, 0.016, length(vec3(abs(vOwn.x) - 0.115, vOwn.y - 1.040, vOwn.z - 1.030) * vec3(1.0, 1.2, 0.7))); }
    c = mix(c, c * vec3(1.12, 1.02, 0.7), 0.5 * smoothstep(0.35, 0.0, abs(up_ - 0.22))); diffuseColor.rgb = c * (0.86 + 0.16 * cloud_(at * 23.0) + 0.14 * cloud_(at * 9.0)); }
  float line_ = vBody > 0.5 && vOwn.z > 0.34 ? mouth_(vOwn) : 9.0, wide_ = min(fwidth(line_), 0.05) + 0.002; { float end = smoothstep(0.34, 0.45, vOwn.z); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.58, 0.53, 0.26), 0.7 * end * smoothstep(-0.10, -0.02, line_) * step(line_, 0.0)); /* the mouth: a soft brown line, no black one */ diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.105, 0.070, 0.022), 0.66 * end * (1.0 - smoothstep(0.0, 0.0065 + wide_ * 1.3, abs(line_)))); }
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.64, 0.33), clamp(throat_ * 1.1, 0.0, 0.85));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.34, 0.22, cloud_(vOwn * 9.0));')
      .replace('#include <normal_fragment_maps>', `{ float up = smoothstep(0.35, 0.8, vBack), h_ = (cell_(vOwn, 9.0) + 0.5 * cell_(vOwn + 3.7, 16.0)) * mix(0.15, 1.0, up) * (1.0 - clamp(throat_ * 1.4, 0.0, 1.0)) * (vBody > 0.5 ? 1.0 : 0.6) * 0.0046 * smoothstep(0.02, 0.10, abs(line_)) - 0.0016 * (1.0 - smoothstep(0.0, 0.050, abs(line_))); vec3 a_ = dFdx(-vViewPosition), b_ = dFdy(-vViewPosition), r1 = cross(b_, normal), r2 = cross(normal, a_); float det = dot(a_, r1); vec3 grad = sign(det) * (dFdx(h_) * r1 + dFdy(h_) * r2); normal = normalize(abs(det) * normal - grad); }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= 0.35 + 0.65 * smoothstep(0.02, 0.09, abs(line_)); reflectedLight.indirectDiffuse *= vLook.y; reflectedLight.directDiffuse *= mix(0.62, 1.0, vLook.y);')
      .replace('#include <opaque_fragment>', `{ /* wet skin: the sky lies on it where one looks along it; and a low sun shines through what is thin */ vec3 v = normalize(vViewPosition), r = (vec4(reflect(-v, normal), 0.0) * viewMatrix).xyz, w = (vec4(-v, 0.0) * viewMatrix).xyz; float flat_ = pow(1.0 - clamp(dot(normal, v), 0.0, 1.0), 3.2); outgoingLight += airHue * vLook.y * (0.030 + 0.38 * flat_) * smoothstep(-0.25, 0.55, r.y); float thru = pow(max(dot(w, sunTo), 0.0), 3.0); outgoingLight += diffuseColor.rgb * sunWarm * thru * (0.05 + 0.45 * throat_ + 0.16 * flat_); outgoingLight += diffuseColor.rgb * (throat_ * 0.16 + glow * vec3(0.95, 0.75, 0.32)); }
#include <opaque_fragment>`);
  }; return joined(m, 'frog');
}
/** The eyes: balls of gold with a flat kind pupil, a lid that comes from below, a small light in each. */
function eyeOf(u) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.08, envMapIntensity: 1.1 }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 ball; varying vec3 vBall;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBall = ball;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBall; uniform float lid; uniform vec2 seen; uniform vec3 backHue; float shut_ = 0.0;').replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 b = normalize(vBall), f = normalize(vec3(seen, 1.0)), s = normalize(cross(vec3(0.0, 1.0, 0.0), f)), o = cross(f, s); vec2 q = vec2(dot(b, s), dot(b, o)); float r = length(q), front = step(0.0, dot(b, f)), a = atan(q.y, q.x), streak = 0.5 + 0.5 * sin(a * 31.0 + 5.0 * sin(r * 22.0)) * sin(a * 17.0 + 1.3); vec3 iris = mix(vec3(1.0, 0.60, 0.060), vec3(0.55, 0.22, 0.018), smoothstep(0.34, 0.80, r) * 0.8 + 0.24 * streak); iris *= 0.75 + 0.55 * smoothstep(0.5, -0.6, q.y); iris = mix(iris, vec3(1.0, 0.80, 0.26), 0.8 * exp(-pow((r - 0.53) / 0.05, 2.0)));
    float round_ = length(q / vec2(0.50, 0.46)), soft2 = clamp(fwidth(round_), 0.03, 0.30), pupil = 1.0 - smoothstep(1.0 - soft2, 1.0 + soft2, round_), rim = smoothstep(0.76, 0.76 + max(0.12, fwidth(r) * 1.6), r); vec3 c = mix(iris, vec3(0.006, 0.004, 0.003), pupil); /* round the gold the lids, green as the head, with a soft dark edge */ c = mix(c, mix(vec3(0.060, 0.050, 0.014), backHue * (0.80 + 0.35 * b.y), smoothstep(0.90, 0.955, r)), max(rim, 1.0 - front)); c = mix(c, backHue * (0.80 + 0.35 * b.y), 1.0 - front); shut_ = smoothstep(-0.02, 0.02, mix(-1.15, 1.1, lid) - b.y); c = mix(c, mix(backHue, vec3(0.6, 0.55, 0.25), 0.35), shut_); diffuseColor.rgb = c; }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.4, shut_);').replace('#include <opaque_fragment>', `{ vec3 v = normalize(vViewPosition), h = normalize(v + normalize(vec3(-0.35, 0.75, 0.55))), h2 = normalize(v + normalize(vec3(0.5, -0.35, 0.6))); outgoingLight += diffuseColor.rgb * 0.22 * (1.0 - shut_) + vec3(1.0) * (pow(max(dot(normal, h), 0.0), 190.0) * 1.7 + 0.10 * pow(max(dot(normal, h2), 0.0), 30.0)) * (1.0 - shut_); }\n#include <opaque_fragment>`);
  }; return joined(m, 'frogeye');
}

export class Frogs {
  constructor(set, water) {
    this.set = set; this.water = water; this.all = []; lists('talaiya_frog.bin').then(({ head, lists: l }) => { if (!this.gone) this.make(head, l); }).catch((e) => console.error('[talaiya] no frogs', e)).finally(() => { this.ready = true; });
  }
  net(l, key, far) {
    const g = new THREE.BufferGeometry(), L = (n) => l[`${key}:${n}`], n = L('bone').length, four = new Uint8Array(n * 4), weight = new Uint8Array(n * 4); for (let i = 0; i < n; i += 1) { four[i * 4] = L('bone')[i]; weight[i * 4] = 255; } const put = (name, a, k, norm = false) => g.setAttribute(name, new THREE.BufferAttribute(a, k, norm));
    put('position', Float32Array.from(L('at'), (v) => (v * far) / 32767), 3); put('normal', Float32Array.from(L('normal'), (v) => v / 127), 3); put('look', L('look'), 2, true); put('back', L('back'), 1, true); put('part', Float32Array.from(L('bone')), 1); put('skinIndex', four, 4); put('skinWeight', weight, 4, true); g.setIndex(new THREE.BufferAttribute(L('index'), 1)); g.boundingSphere = new THREE.Sphere(V(0, 0.7, 0), 3); return g;
  }
  make(head, l) {
    const near = this.near = this.net(l, 'near', head.far), far = this.far = this.net(l, 'far', head.far); this.id = Object.fromEntries(head.bones.map((b, i) => [b, i])); this.long = head.long;
    { const P = [], N = [], B = [], I = [], ball = new THREE.SphereGeometry(1, 18, 11), p = ball.getAttribute('position'), E = new THREE.Euler(0, 0, 0, 'YXZ'), v = V(); for (const s of [1, -1]) { const o = P.length / 3; E.set(-0.06, s * 0.44, 0); for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i); B.push(v.x, v.y, v.z); v.applyEuler(E); N.push(v.x, v.y, v.z); P.push(s * 0.378 + v.x * 0.203, 1.232 + v.y * 0.203, 0.545 + v.z * 0.203); } for (let i = 0; i < ball.index.count; i += 1) I.push(o + ball.index.getX(i)); } const g = this.eyeNet = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', N], ['ball', B]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(I); ball.dispose(); }
    const plain = this.plain = new THREE.BufferGeometry(); for (const n of ['position', 'skinIndex', 'skinWeight']) plain.setAttribute(n, far.getAttribute(n)); plain.setIndex(far.index); plain.boundingSphere = far.boundingSphere; plain.setDrawRange(0, 0);
    const none = this.none = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    this.balloons(); this.all = FROGS.map((f, i) => {
      const u = { puff: { value: 0 }, glow: { value: 0 }, lid: { value: 0 }, seen: { value: new THREE.Vector2() }, backHue: { value: new THREE.Vector3(...hex(f.back)) }, spotHue: { value: new THREE.Vector3(...hex(f.spot)) }, own: { value: new THREE.Vector4(f.seed, f.near, f.many, f.stripe) }, lines: { value: f.lines } }, space = new THREE.Group(); space.visible = false; space.scale.setScalar(SIZE * f.size); this.set.add(space);
      const bones = head.bones.map(() => ({ matrixWorld: M() })), skeleton = new THREE.Skeleton(bones, head.bones.map(M)), skin = skinOf(u), eye = eyeOf(u), body = (g, m) => { const mesh = new THREE.SkinnedMesh(g, m); mesh.bindMode = 'detached'; mesh.bind(skeleton, M()); mesh.frustumCulled = false; return mesh; };
      const mesh = solid(body(near, skin), false), stand = solid(body(plain, none), true, false), eyes = quiet(new THREE.Mesh(this.eyeNet, eye)); eyes.frustumCulled = false; /* the plain net is drawn only while the shadow is made */ stand.onBeforeShadow = () => plain.setDrawRange(0, Infinity); stand.onAfterShadow = () => plain.setDrawRange(0, 0); space.add(mesh, stand, eyes); const m1 = skinOf(u), m2 = eyeOf(u), t1 = twin(mesh, m1, this.water, { geometry: far, on: space }), t2 = twin(eyes, m2, this.water, { on: space });
      return { i, f, u, space, bones, skeleton, mesh, stand, eyes, stuff: [skin, eye, m1, m2], twins: [t1, t2] };
    });
  }
  /** The throat of one that calls: a thin round bubble of skin under the chin, through which the evening shines. */
  balloons() {
    const m = new THREE.MeshStandardMaterial({ color: '#cdb873', roughness: 0.24, envMapIntensity: 1.0 }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, W); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOn; uniform vec3 airHue, sunTo, sunWarm;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.72, 0.78, 0.5), diffuseColor.rgb, smoothstep(0.75, 0.1, vOn.y)); diffuseColor.rgb *= 0.97 + 0.03 * sin(vOn.x * 24.0 + 3.0 * sin(vOn.y * 6.0));').replace('#include <opaque_fragment>', '{ vec3 v = normalize(vViewPosition), w = (vec4(-v, 0.0) * viewMatrix).xyz; float edge_ = 1.0 - clamp(dot(normal, v), 0.0, 1.0); outgoingLight += diffuseColor.rgb * (sunWarm * (0.10 + 0.55 * edge_ * edge_ + 0.4 * pow(max(dot(w, sunTo), 0.0), 3.0)) + airHue * 0.30 * edge_ * edge_ + 0.05); }\n#include <opaque_fragment>'); };
    const mesh = this.bubbles = solid(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 22, 14), joined(m, 'throat'), FROGS.length), false); mesh.frustumCulled = false; this.set.add(mesh); this.o = new THREE.Object3D(); for (let i = 0; i < FROGS.length; i += 1) { this.o.scale.setScalar(0); this.o.updateMatrix(); mesh.setMatrixAt(i, this.o.matrix); }
  }
  /** The bubble of frog `i`: `k` how full. */
  bubble(i, F, k, rise, call) { const { o, bubbles: B } = this; if (!B) return; if (i === 0) this.full = 0; const full = smooth(clamp01((k - 0.10) / 0.9)), r = full > 0.01 ? (0.12 + 0.27 * full) * (1 + 0.035 * call * full) : 0; o.position.set(0, 0.60 - 0.10 * full + rise, 0.78 + 0.10 * full); o.rotation.set(0, 0, 0); /* only those that call are drawn */ if (F && r > 0) { o.scale.set(r * 1.10, r * 0.98, r); o.updateMatrix(); F.space.updateMatrix(); o.matrix.premultiply(F.space.matrix); B.setMatrixAt(this.full, o.matrix); B.instanceMatrix.needsUpdate = true; this.full += 1; } B.count = this.full; }
  light(H, sky) { W.airHue.value.copy(sky.u.airHue.value); W.sunTo.value.copy(sky.u.sunTo.value); W.sunWarm.value.set(1, 0.72, 0.36).multiplyScalar(H.sun * 0.55 * smooth((H.at.el + 2) / 4)); }
  #lay(F, name, a, dir, up) { const z = dir.clone().normalize(), x = V().crossVectors(up, z).normalize(), y = V().crossVectors(z, x); F.bones[this.id[name]].matrixWorld.makeBasis(x, y, z).setPosition(a); return a.clone().addScaledVector(z, this.long[name.slice(0, -1)]); }
  /** Two parts from `a` to `b`, bent to the side `way`. */
  #bend(F, n1, n2, a, b, way, up) { const l1 = this.long[n1.slice(0, -1)], l2 = this.long[n2.slice(0, -1)], d = b.clone().sub(a), far = Math.max(Math.abs(l1 - l2) * 1.02, Math.min(d.length(), (l1 + l2) * 0.998)), D = d.normalize(), k = way.clone().addScaledVector(D, -way.dot(D)).normalize(), q = (l1 * l1 - l2 * l2 + far * far) / (2 * far), h = Math.sqrt(Math.max(0, l1 * l1 - q * q)), e = a.clone().addScaledVector(D, q).addScaledVector(k, h); this.#lay(F, n1, a, e.clone().sub(a), up); return this.#lay(F, n2, e, a.clone().addScaledVector(D, far).sub(e), up); }
  /**
   * Frog `i`, or null while it is not there. `at`: [across, up, ahead, turn]; `air`: 0 on the leaf to 1 stretched in a leap; `k`: how far the leap is; `squat`: how low it
   * crouches; `puff`: the throat, 0 to 1; `look`: [aside, up]; `shake`: a turn of the head to and fro; `sleep`: 0 to 1; `glad`: the lids come up in joy; `glow`: light on it.
   */
  show(i, clock, how) {
    const F = this.all[i]; if (!F) return; F.space.visible = Boolean(how); if (!how) { this.bubble(i, null, 0, 0, 0); return; } const { at: [x, y, z, yaw], air = 0, k = 0, squat = 0, puff = 0, glow = 0, sleep = 0, glad = 0, shake = 0, lean = 0 } = how, own = F.f.seed, out = smooth(air / 0.6), breath = 0.5 + 0.5 * Math.sin(clock * mix(4.6, 1.6, sleep) + own), call = 0.5 + 0.5 * Math.sin(clock * 46), rise = -0.04 - 0.13 * squat - 0.07 * sleep + 0.018 * puff * call;
    F.space.position.set(x, y, z); F.space.rotation.set(-0.40 * Math.cos(Math.PI * k) * out - 0.06 * puff + 0.10 * squat + lean, yaw + shake, 0, 'YXZ'); F.u.puff.value = clamp01(0.06 + 0.15 * breath * (1 - puff) + puff * (0.94 + 0.06 * call)); F.u.glow.value = glow;
    const mixV = (a, b) => V(mix(a[0], b[0], out), mix(a[1], b[1], out), mix(a[2], b[2], out)), wide = 1 + 0.025 * breath * (1 - out) + 0.06 * squat - 0.09 * out; F.bones[this.id.body].matrixWorld.makeScale(wide, (1 - 0.10 * squat + 0.03 * out) * (1 + 0.012 * breath), 1 + 0.08 * out).setPosition(0, rise, -0.05 * squat);
    for (const s of [1, -1]) { const q = s > 0 ? 'L' : 'R', w = (v) => [v[0] * s, v[1], v[2]], hip = mixV(w([0.36, 0.40 + rise, -0.62]), w([0.26, 0.42, -0.72])), heel = mixV(w([0.50, 0.11, -0.80]), w([0.32, 0.12, -2.02])), knee = mixV(w([0.55, 0.42, 1]), w([0.6, 0.5, -0.4])).normalize(), end = this.#bend(F, `thigh${q}`, `shank${q}`, hip, heel, knee, V(s * 0.6, 1, 0)); this.#lay(F, `foot${q}`, end, mixV(w([0.42, -0.03, 1]), w([0.16, -0.10, -1])), V(0, 1, 0.001));
      const sh = mixV(w([0.44, 0.52 + rise, 0.28]), w([0.40, 0.50, 0.20])), land = out * smooth((k - 0.55) / 0.35), wr = mixV(w([0.55, 0.065, 0.58]), w([0.52, mix(0.16, 0.10, land), mix(-0.12, 0.86, land)])), e2 = this.#bend(F, `arm${q}`, `fore${q}`, sh, wr, V(s, 0.1, -0.7), V(s * 0.5, 1, 0)); this.#lay(F, `hand${q}`, e2, mixV(w([0.10, -0.04, 1]), w([0.1, mix(0.1, -0.3, land), mix(-1, 1, land)])), V(0, 1, 0)); }
    /* a frog blinks slowly and pulls its eyes in; when it calls they are a little shut from joy */ const every = 3.0 + 1.3 * some(i, 4), n = (clock / every + some(i, 9)) % 1, shut = n < 0.075 ? Math.sin((n / 0.075) * Math.PI) : 0; F.u.lid.value = Math.max(shut, 0.22 * puff, 0.27 * glad, sleep); const L = how.look ?? [0, 0]; F.u.seen.value.set(L[0], L[1]); F.eyes.position.set(0, rise - 0.05 * shut - 0.03 * sleep, -0.05 * squat); F.eyes.scale.set(wide, 1, 1 + 0.02 * out); F.twins[1].position.copy(F.eyes.position); F.twins[1].scale.copy(F.eyes.scale); this.bubble(i, F, puff, rise, call);
  }
  /** How strongly the water shows them (0 while one is not over the water). */
  mirror(i, on) { for (const t of this.all[i]?.twins ?? []) t.visible = on; }
  remove() { this.gone = true; for (const F of this.all) { F.stuff.forEach((m) => m.dispose()); F.skeleton.dispose(); F.space.removeFromParent(); } this.bubbles?.geometry.dispose(); this.bubbles?.material.dispose(); this.bubbles?.removeFromParent(); this.none?.dispose(); this.near?.dispose(); this.far?.dispose(); this.plain?.dispose(); this.eyeNet?.dispose(); }
}
