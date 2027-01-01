/**
 * The girl's arms, hands, neck, frock, legs and shoes in "Patterns" (rangoli.js).
 *
 * Their shape comes from tools/build/rangoli-deh.js (assets/textures/rangoli_body.bin). Here they are moved: an arm is told where its wrist is to be, which way
 * the fingers point and where the palm looks (`reach`), the elbow follows; the fingers are told how far each joint is bent (`HANDS`). All in her own
 * units: 0 between her eyes, one unit half the width of her head, +x to her left.
 */
import { skinStuff } from './rangoli-chehra.js';
import { TAU, blend, clamp, lists, mix, numbers, patch, shady, smooth, some } from './rangoli-stuff.js';

/** How the fingers are held: thumb, first, middle, ring, little, each [apart, first joint, second, third]. */
export const HANDS = {
  soft: [[0, 0.16, 0.14, 0.1], [0.02, 0.22, 0.3, 0.16], [0, 0.28, 0.34, 0.18], [0, 0.32, 0.36, 0.2], [-0.03, 0.34, 0.36, 0.2]],
  open: [[0.18, -0.12, -0.05, -0.06], [0.13, -0.05, 0.05, 0.02], [0.03, -0.04, 0.05, 0.02], [-0.07, -0.03, 0.06, 0.03], [-0.19, -0.02, 0.07, 0.03]],
  flat: [[0.05, 0.02, 0.04, 0], [0.03, 0.06, 0.08, 0.04], [0, 0.07, 0.08, 0.04], [-0.01, 0.07, 0.09, 0.05], [-0.04, 0.06, 0.1, 0.05]],
  point: [[0, 0.5, 0.45, 0.35], [0, 0.02, 0.12, 0.08], [0, 0.95, 1.25, 0.7], [0, 1.1, 1.35, 0.8], [0, 1.15, 1.3, 0.8]],
  perch: [[0.06, 0.3, 0.2, 0.15], [0.05, -0.04, 0.1, 0.06], [0, 0.5, 0.72, 0.4], [0, 0.72, 0.95, 0.5], [-0.02, 0.8, 0.95, 0.5]],
  cup: [[0.06, 0.16, 0.12, 0.08], [0.03, 0.34, 0.34, 0.22], [0, 0.38, 0.36, 0.24], [0, 0.4, 0.38, 0.24], [-0.03, 0.4, 0.38, 0.24]],
  hold: [[-0.04, 0.42, 0.42, 0.3], [0.02, 0.72, 0.8, 0.42], [0, 0.8, 0.88, 0.46], [0, 0.86, 0.92, 0.48], [0, 0.9, 0.9, 0.46]],
  pinch: [[-0.02, 0.42, 0.34, 0.3], [0, 0.72, 0.62, 0.3], [0, 0.6, 0.66, 0.34], [0, 0.46, 0.56, 0.3], [-0.05, 0.36, 0.46, 0.26]],
};

/** What they wear: her frock (or his striped shirt), her night-dress, the uniform of their school. */
export const WEAR = { frock: 0, night: 1, school: 2 };
/** The cloth of her night-dress: pale blue with small moons and stars. */
const nightly = () => { const hex = (h) => { const c = new THREE.Color(h).convertLinearToSRGB(); return [c.r, c.g, c.b]; }, BASE = hex('#b9cfe8'), DEEP = hex('#a6bfde'), MOON = hex('#fff3c9'), STAR = hex('#ffffff'), lay = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp(k, 0, 1))); return numbers(256, 256, (u, v) => { let c = lay(BASE, DEEP, 0.5 * (0.5 + 0.5 * Math.sin(u * TAU * 64) * Math.sin(v * TAU * 64))); for (const [x, y] of [[0.25, 0.27], [0.76, 0.74]]) { const a = Math.hypot(u - x, v - y), b = Math.hypot(u - x - 0.045, v - y - 0.025); c = lay(c, MOON, smooth((0.088 - a) / 0.01) * smooth((b - 0.075) / 0.01)); } for (const [x, y, r] of [[0.74, 0.26, 0.055], [0.26, 0.76, 0.055], [0.5, 0.5, 0.028], [0.02, 0.02, 0.028], [0.98, 0.98, 0.028]]) { const a = u - x, b = v - y, d = Math.hypot(a, b), w = Math.atan2(b, a); c = lay(c, STAR, smooth((r * (0.55 + 0.45 * Math.cos(w * 5)) - d) / 0.009 + 0.5)); } return [...c, 1]; }, { srgb: true, repeat: true }); };
/** The cloth of her brother's shirt: broad stripes of marigold yellow and cream. */
const striped = () => { const hex = (h) => { const c = new THREE.Color(h).convertLinearToSRGB(); return [c.r, c.g, c.b]; }, A = hex('#e39a1f'), B = hex('#f6d58c'), C = hex('#b8371f'); return numbers(64, 256, (u, v) => { const w = 0.04 * (some(Math.floor(u * 64), 3) + some(Math.floor(v * 256), 4) - 1), s = (v * 2) % 1, k = smooth((Math.abs(s - 0.5) - 0.27) / 0.02), n = smooth((0.035 - Math.abs(s - 0.5)) / 0.012), c = A.map((q, i) => mix(mix(q, B[i], k), C[i], n) * (1 + w)); return [...c, 1]; }, { srgb: true, repeat: true }); };
/** The cloth of her frock: peacock green with small golden flowers, woven, so it is never one flat colour. */
const print = () => {
  const hex = (h) => { const c = new THREE.Color(h).convertLinearToSRGB(); return [c.r, c.g, c.b]; }, BASE = hex('#0f7a68'), DEEP = hex('#0a6456'), GOLD = hex('#f0bd4c'), HEART = hex('#e2542e'), lay = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
  return numbers(256, 256, (u, v) => { let c = lay(BASE, DEEP, 0.4 * (0.5 + 0.5 * Math.sin(u * TAU * 64) * Math.sin(v * TAU * 64)) + 0.3 * some(Math.floor(u * 64) + 97 * Math.floor(v * 64))); for (const [x, y, r] of [[0.25, 0.25, 0.085], [0.75, 0.75, 0.085], [0.75, 0.25, 0.034], [0.25, 0.75, 0.034]]) { const a = u - x, b = v - y, d = Math.hypot(a, b), w = Math.atan2(b, a), petal = r * (0.6 + 0.4 * Math.abs(Math.cos(w * 2.5)) ** 0.7); c = lay(c, GOLD, smooth((petal - d) / 0.01)); if (r > 0.05) c = lay(c, HEART, smooth((r * 0.26 - d) / 0.01)); } return [...c, 1]; }, { srgb: true, repeat: true });
};
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

/** Her skirt always hides the legs down to here (her own units, she stands). */
const COVERED = -4.05;

export class Tan {
  /** `boy`: her brother: the same bones, arms and legs, his own clothes and colour of skin. */
  constructor(on, { boy = false } = {}) {
    this.boy = boy; this.group = new THREE.Group(); on.add(this.group); this.skin = skinStuff({ corners: true }); if (boy) this.skin.color.set('#cdb4a4'); this.map = boy ? striped() : print(); this.map2 = boy ? null : nightly(); this.wear = { value: 0 }; this.seat = { value: new THREE.Vector2() }; this.limb = { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, -99, 0)) };
    const d = this.dress = new THREE.MeshStandardMaterial({ map: this.map, roughness: 0.82, envMapIntensity: 0.6, side: THREE.DoubleSide }); d.onBeforeCompile = (s) => {
      s.uniforms.wear = this.wear; s.uniforms.seat = this.seat; s.uniforms.limb = this.limb; s.uniforms.nightMap = { value: this.map2 ?? this.map };
      s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute float shade; attribute float kind; uniform vec2 seat; uniform vec3 limb[6]; varying float vShade; varying float vKind; varying vec3 vLie; varying vec3 vFace;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvShade = shade; vKind = kind; vLie = position; vFace = normal;'], ['#include <skinning_vertex>', `#include <skinning_vertex>${boy ? '' : '\n/* the skirt keeps clear of thighs, knees and shins: a corner inside a leg goes out along its own normal */ if (kind < 3.5 && position.y < -2.75) { vec3 way = normalize(objectNormal); for (int i = 0; i < 4; i ++) { int n = i < 2 ? i : i + 1; vec3 a = limb[n], b = limb[n + 1] - a, d = transformed - a; float h = clamp(dot(d, b) / dot(b, b), 0.0, 1.0), r = (n == 0 || n == 3 ? mix(0.315, 0.215, h) : 0.205) + 0.05, e; d -= b * h; e = dot(d, way); float q = r * r - dot(d, d); if (q > 0.0) transformed += way * (sqrt(e * e + q) - e); } }\n/* when she sits, her skirt lies on the seat and ends a little below its edge */ if (kind < 3.5 && position.y < -2.75) { float low = seat.x - 0.16, under = transformed.y - low; if (under < 0.0) transformed.y = mix(transformed.y, low + 0.20 * under, seat.y); }'}`]]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying float vShade; varying float vKind; varying vec3 vLie; varying vec3 vFace; uniform float wear; uniform sampler2D nightMap;\n#define NAVY vec3(0.018, 0.036, 0.115)'], ['#include <map_fragment>', boy ? '{ diffuseColor.rgb *= texture2D(map, vec2(vLie.x * 1.2 + vLie.z * 0.9, vLie.y * 1.15)).rgb; }' : '{ vec3 w = pow(abs(normalize(vFace)), vec3(7.0)); w /= w.x + w.y + w.z; vec3 q = vLie * 1.55; bool asleep = wear > 0.5 && wear < 1.5; if (asleep) diffuseColor.rgb *= texture2D(nightMap, q.zy * 0.72 + vec2(0.31, 0.0)).rgb * w.x + texture2D(nightMap, q.xz * 0.72 + vec2(0.0, 0.17)).rgb * w.y + texture2D(nightMap, q.xy * 0.72).rgb * w.z; else diffuseColor.rgb *= texture2D(map, q.zy + vec2(0.31, 0.0)).rgb * w.x + texture2D(map, q.xz + vec2(0.0, 0.17)).rgb * w.y + texture2D(map, q.xy).rgb * w.z; }'], ['#include <color_fragment>', `{ bool sleeps = wear > 0.5 && wear < 1.5, school = wear > 1.5; vec3 white = vec3(0.86, 0.83, 0.77);
  if (vKind > 6.5) diffuseColor.rgb = school ? NAVY : vec3(0.27, 0.17, 0.085);
  else if (vKind > 5.5) diffuseColor.rgb = sleeps ? vec3(0.42, 0.22, 0.40) : school ? vec3(0.03) : vec3(0.20, 0.115, 0.06);
  else if (vKind > 4.5) diffuseColor.rgb = sleeps ? vec3(0.50, 0.24, 0.46) : school ? vec3(0.012, 0.011, 0.012) : ${boy ? 'vec3(0.05, 0.075, 0.13)' : 'vec3(0.115, 0.045, 0.026)'};
  else if (vKind > 3.5) diffuseColor.rgb = sleeps ? vec3(0.66, 0.56, 0.74) : vec3(0.84, 0.82, 0.78);
  else if (vKind > 2.5) diffuseColor.rgb = sleeps || school ? ${boy ? 'white' : 'mix(white, NAVY, school ? 1.0 : 0.0)'} : vec3(0.80, 0.48, 0.08);
  else if (vKind > 0.5) diffuseColor.rgb = sleeps ? vec3(0.80, 0.84, 0.90) : ${boy ? 'school ? white : vec3(0.88, 0.74, 0.46)' : 'white'};
  else if (school) { ${boy ? 'diffuseColor.rgb = white;' : 'float ax = abs(vLie.x), e = 0.012; float skirt = smoothstep(-2.60 + e, -2.60 - e, vLie.y), bib = smoothstep(0.40 + e, 0.40 - e, ax) * max(smoothstep(-1.52 + e, -1.52 - e, vLie.y), smoothstep(0.235 - e, 0.235 + e, ax)); diffuseColor.rgb = mix(white, NAVY * (1.0 + 0.25 * cos(atan(vLie.x, vLie.z + 0.25) * 28.0) * skirt), max(skirt, bib)); if (skirt > 0.5 && vLie.y > -2.74) diffuseColor.rgb = vec3(0.32, 0.018, 0.03);'} } }`], ['#include <roughnessmap_fragment>', 'float roughnessFactor = vKind > 4.5 && vKind < 5.5 || vKind > 2.5 && vKind < 3.5 ? 0.3 : roughness;'],
        ['#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float deep = max(vShade, 0.0); reflectedLight.indirectDiffuse *= pow(vec3(deep), vec3(0.8, 1.0, 1.15)); reflectedLight.directDiffuse *= mix(0.6, 1.0, deep); reflectedLight.indirectSpecular *= deep; }'],
        ['#include <opaque_fragment>', '{ float away = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0); outgoingLight += (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * 0.45 * pow(away, 3.0) * vShade; }\n#include <opaque_fragment>']]);
    }; d.customProgramCacheKey = () => (boy ? 'rangoli-dress-b' : 'rangoli-dress');
    this.chest = new THREE.Matrix4(); this.head = new THREE.Matrix4(); this.arms = [{}, {}]; this.ready = Promise.all([lists('rangoli_body.bin'), boy ? lists('rangoli_boy.bin') : null]).then(([l, own]) => { if (!this.gone) this.make(own ? { head: l.head, lists: { ...l.lists, ...own.lists } } : l); }).catch((e) => console.error('[rangoli] no body', e));
  }
  make({ head: h, lists: l }) {
    this.info = h; const N = h.names.length, far = h.far / 32767, bones = this.bones = Array.from({ length: N * 2 + 10 }, () => ({ matrixWorld: new THREE.Matrix4() })), first = bones.map(() => new THREE.Matrix4()), id = (s, n) => (s ? N : 0) + h.names.indexOf(n);
    const basis = (o, y, z, m) => { const Y = v3(y).normalize(), Z = v3(z).addScaledVector(Y, -v3(z).dot(Y)).normalize(), X = new THREE.Vector3().crossVectors(Y, Z); return m.makeBasis(X, Y, Z).setPosition(o[0], o[1], o[2]); };
    h.bones.forEach((b, s) => {
      const back = b.palm.map((v) => -v), thumbBack = b.thumb.map((v, i) => 0.55 * v - b.palm[i]); for (const [n, o] of [['arm', b.shoulder], ['fore', b.elbow], ['turn', b.elbow], ['hand', b.wrist]]) basis(o, b.along, back, first[id(s, n)]);
      this.arms[s] = { s: s ? -1 : 1, S: v3(b.shoulder), fingers: b.fingers.map((q, f) => { const J = q.dirs.map((dir, i) => basis(q.at[i], dir, f ? back : thumbBack, first[id(s, `${q.name}${i}`)])), up = first[id(s, 'hand')]; return { ids: [0, 1, 2].map((i) => id(s, `${q.name}${i}`)), from: J.map((m, i) => (i ? J[i - 1] : up).clone().invert().multiply(m)) }; }), half: h.chest + 1 + s, rest: new THREE.Quaternion().setFromRotationMatrix(first[id(s, 'arm')]), ids: { arm: id(s, 'arm'), fore: id(s, 'fore'), turn: id(s, 'turn'), hand: id(s, 'hand') }, tip: first[id(s, 'hand')].clone().invert() };
    });
    for (const s of [0, 1]) first[h.chest + 1 + s].copy(first[id(s, 'arm')]); const L = h.legs, down = (a, b) => b.map((v, i) => v - a[i]); this.legs = [1, -1].map((s) => { const m = (p) => [p[0] * s, p[1], p[2]], hip = m(L.hip), knee = m(L.knee), ankle = m(L.ankle), k = h.thigh + (s > 0 ? 0 : 3); basis(hip, down(hip, knee), [0, 0, 1], first[k]); basis(knee, down(knee, ankle), [0, 0, 1], first[k + 1]); basis(ankle, [0, -1, 0], [0, 0, 1], first[k + 2]); return { s, k, hip: v3(hip), ankle: v3(ankle), up: v3(down(hip, knee)).length(), low: v3(down(knee, ankle)).length() }; }); bones.forEach((b, i) => b.matrixWorld.copy(first[i])); this.skeleton = new THREE.Skeleton(bones, first.map((m) => m.clone().invert()));
    const make = (parts, index, stuff) => { const g = new THREE.BufferGeometry(); for (const [n, a, size, norm] of parts) g.setAttribute(n, new THREE.BufferAttribute(a, size, norm)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -3.4, 0), 6); const m = shady(new THREE.SkinnedMesh(g, stuff)); m.bindMode = 'detached'; m.bind(this.skeleton, new THREE.Matrix4()); m.frustumCulled = false; this.group.add(m); return m; }, wide = (a) => Float32Array.from(a, (v) => v * far), near = (a) => Float32Array.from(a, (v) => v / 127);
    const hue = new Float32Array(l.hue.length), c = new THREE.Color(); for (let i = 0; i < hue.length; i += 3) { c.setRGB(l.hue[i] / 255, l.hue[i + 1] / 255, l.hue[i + 2] / 255, THREE.SRGBColorSpace); hue.set([c.r, c.g, c.b], i); }
    /* her thighs under the skirt are not drawn, so that they can never press through the cloth when she bends to sit */ const legs = this.above(this.boy ? l.index : this.free(h, l, far), (v) => { let b = 0; for (let q = 1; q < 4; q += 1) if (l.weight[v * 4 + q] > l.weight[v * 4 + b]) b = q; const n = l.bone[v * 4 + b]; return n >= h.thigh && n < h.thigh + 6; }), cloth = this.above(l.dressIndex, (v) => l.dressAt[v * 3 + 1] * far < -4.3); this.flesh = make([['position', wide(l.at), 3], ['normal', near(l.normal), 3], ['color', hue, 3], ['look', l.look, 3, true], ['skinIndex', l.bone, 4], ['skinWeight', l.weight, 4, true]], legs.index, this.skin); this.gown = make([['position', wide(l.dressAt), 3], ['normal', near(l.dressNormal), 3], ['uv', new Float32Array((l.dressAt.length / 3) * 2), 2], ['shade', l.dressShade, 1, true], ['kind', Float32Array.from(l.dressKind), 1], ['skinIndex', l.dressBone, 4], ['skinWeight', l.dressWeight, 4, true]], cloth.index, this.dress); this.tops = [[this.flesh, legs], [this.gown, cloth]];
    this.lengths = [h.upper, h.fore]; this.done = true; this.hold(this.head, this.chest);
  }
  /** The triangles of her body without the upper thighs (all three corners belong to a leg and lie above `COVERED` when she stands). */
  free(h, l, far) { const own = (v) => { let b = 0; for (let q = 1; q < 4; q += 1) if (l.weight[v * 4 + q] > l.weight[v * 4 + b]) b = q; const n = l.bone[v * 4 + b]; return n >= h.thigh && n < h.thigh + 6 && l.at[v * 3 + 1] * far > COVERED; }, out = []; for (let i = 0; i < l.index.length; i += 3) if (!(own(l.index[i]) && own(l.index[i + 1]) && own(l.index[i + 2]))) out.push(l.index[i], l.index[i + 1], l.index[i + 2]); return l.index.constructor.from(out); }
  /** The triangles in two parts: first what may be seen over a wall, then what `low` says of all three corners. */
  above(index, low) { const a = [], b = []; for (let i = 0; i < index.length; i += 3) { const t = [index[i], index[i + 1], index[i + 2]]; (t.every(low) ? b : a).push(...t); } return { index: index.constructor.from([...a, ...b]), upper: a.length }; }
  /** `half`: nobody can see behind the wall now, so legs and hem are not drawn. */
  shorten(half) { if (this.half === half || !this.tops) return; this.half = half; for (const [m, { index, upper }] of this.tops) m.geometry.setDrawRange(0, half ? upper : index.length); }
  /** Where head and chest are (matrices in her own units); `sag` of each shoulder: up is more than 0. */
  hold(head, chest) { this.head.copy(head); this.chest.copy(chest); if (!this.done) return; this.bones[this.info.head].matrixWorld.copy(head); this.bones[this.info.chest].matrixWorld.copy(chest); }
  /**
   * One arm (0 her left, 1 her right). `at`: the wrist; `along`: where the fingers point; `palm`: where the palm looks; `elbow`: which way the elbow
   * stands off; `hand`: a list like those of HANDS; `lift`: how far the shoulder goes up.
   */
  reach(i, { at, along, palm, elbow = [i ? -0.6 : 0.6, -1, -0.35], hand = HANDS.soft, lift = 0 }) {
    if (!this.done) return; const A = this.arms[i], [l1, l2] = this.lengths, B = this.bones, S = A.S.clone().add(new THREE.Vector3(-A.s * lift * 0.3, lift, 0)).applyMatrix4(this.chest), W = v3(at), D = W.clone().sub(S), far = D.length(), d = clamp(far, 0.35, (l1 + l2) * 0.997); D.normalize(); if (far > d) W.copy(S).addScaledVector(D, d);
    const P = v3(elbow).addScaledVector(D, -v3(elbow).dot(D)).normalize(), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), E = S.clone().addScaledVector(D, a).addScaledVector(P, h), up = E.clone().sub(S).normalize(), low = W.clone().sub(E).normalize();
    const set = (id, o, Y, thumb) => { const T = thumb.clone().addScaledVector(Y, -thumb.dot(Y)).normalize(), X = T.multiplyScalar(A.s), Z = new THREE.Vector3().crossVectors(X, Y); B[id].matrixWorld.makeBasis(X, Y, Z).setPosition(o); return X; };
    const t1 = P.clone().negate(), t2 = t1.clone().addScaledVector(up, -t1.dot(up)).normalize().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, low)); set(A.ids.arm, S, up, t1); { const now = new THREE.Quaternion().setFromRotationMatrix(B[A.ids.arm].matrixWorld), was = new THREE.Quaternion().setFromRotationMatrix(this.chest).multiply(A.rest); B[A.half].matrixWorld.makeRotationFromQuaternion(was.slerp(now, 0.5)).setPosition(S); }
    const Y = v3(along).normalize(), Z = v3(palm).negate(); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); const X = new THREE.Vector3().crossVectors(Y, Z); B[A.ids.hand].matrixWorld.makeBasis(X, Y, Z).setPosition(W);
    // The forearm turns with the hand, more and more to the wrist.
    const thumb = X.clone().multiplyScalar(A.s).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, low)), n = new THREE.Vector3().crossVectors(t2, thumb), roll = Math.atan2(n.dot(low), t2.dot(thumb)); set(A.ids.fore, E, low, t2.clone().applyAxisAngle(low, roll * 0.22)); set(A.ids.turn, E, low, t2.clone().applyAxisAngle(low, roll * 0.86));
    const R = new THREE.Matrix4(), e = new THREE.Euler(); A.fingers.forEach((q, f) => { const [apart, ...bend] = hand[f]; q.ids.forEach((id, j) => { B[id].matrixWorld.multiplyMatrices(j ? B[q.ids[j - 1]].matrixWorld : B[A.ids.hand].matrixWorld, q.from[j]).multiply(R.makeRotationFromEuler(e.set(-bend[j], 0, j ? 0 : -A.s * apart, 'ZXY'))); }); });
  }
  /**
   * One leg (0 her left, 1 her right). `hips`: where her hips are (a matrix in her own units); `ankle`: where the joint of the foot is; `toe`: how
   * far the foot is tipped (up is more than 0), `out`: how far it is turned outward; `pole`: which way the knee looks.
   */
  step(i, { hips, ankle, toe = 0, out = 0.08, pole = [0, 0, 1] }) {
    if (!this.done) return; const G = this.legs[i], B = this.bones, H = G.hip.clone().applyMatrix4(hips), A = v3(ankle), D = A.clone().sub(H), far = D.length(), d = clamp(far, 0.6, (G.up + G.low) * 0.9995); D.normalize(); if (far > d) A.copy(H).addScaledVector(D, d); const P = v3(pole); P.addScaledVector(D, -P.dot(D)).normalize(); const a = (G.up ** 2 - G.low ** 2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, G.up ** 2 - a * a)), K = H.clone().addScaledVector(D, a).addScaledVector(P, h);
    const set = (id, o, Y, Z) => { const y = Y.clone().normalize(), z = Z.clone().addScaledVector(y, -Z.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z); B[id].matrixWorld.makeBasis(x, y, z).setPosition(o); }; set(G.k, H, K.clone().sub(H), P); set(G.k + 1, K, A.clone().sub(K), P); const w = G.s * out, f = new THREE.Vector3(Math.sin(w) * Math.cos(toe), Math.sin(toe), Math.cos(w) * Math.cos(toe)), y = new THREE.Vector3(Math.sin(w) * Math.sin(toe), -Math.cos(toe), Math.cos(w) * Math.sin(toe)); set(G.k + 2, A, y, f); [H, K, A].forEach((p, n) => this.limb.value[i * 3 + n].copy(p));
  }
  /** Where a finger's tip is now (0 the thumb), in her own units; `up` stands that much off its back. */
  tip(i, f, up = 0, back = 0) { const q = this.arms[i].fingers[f], L = [0.093, 0.079, 0.082, 0.08, 0.066][f]; return new THREE.Vector3(0, L - back, up).applyMatrix4(this.bones[q.ids[2]].matrixWorld); }
  /** A place in the hand: `x` to the thumb, `y` to the fingers, `z` out of the palm. */
  inHand(i, x, y, z) { return new THREE.Vector3(x * this.arms[i].s, y, -z).applyMatrix4(this.bones[this.arms[i].ids.hand].matrixWorld); }
  remove() { this.gone = true; for (const m of [this.flesh, this.gown]) m?.geometry.dispose(); this.skeleton?.dispose(); this.map.dispose(); this.map2?.dispose(); this.skin.dispose(); this.dress.dispose(); }
}
export const handMix = (a, b, k) => blend(a, b, k);
