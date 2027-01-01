/**
 * The girl's arms, hands, neck and summer dress in "How a butterfly grows" (madar.js).
 *
 * Their shape comes from tools/build/madar-body.js (assets/textures/madar_body.bin). Here they are moved: an arm is told where its wrist is to be, which way
 * the fingers point and where the palm looks (`reach`), the elbow follows; the fingers are told how far each joint is bent (`HANDS`). All in her own
 * units: 0 between her eyes, one unit half the width of her head, +x to her left.
 */
import { skinStuff } from './madar-chehra.js';
import { TAU, U, blend, clamp, dapple, lists, mix, numbers, patch, shady, smooth, some } from './madar-stuff.js';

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

const print = () => {
  const hex = (h) => { const c = new THREE.Color(h).convertLinearToSRGB(); return [c.r, c.g, c.b]; }, BASE = hex('#5f93cf'), WARM = hex('#4b7fc0'), WHITE = hex('#fff6e2'), HEART = hex('#eebb4a'), LEAF = hex('#2f5f96'), lay = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), spots = [[0.2, 0.22, 0.4, 0.105], [0.7, 0.1, 1.3, 0.085], [0.45, 0.62, 0.1, 0.1], [0.93, 0.56, 2.1, 0.09], [0.12, 0.8, 0.9, 0.08], [0.72, 0.87, 0.6, 0.1]];
  return numbers(384, 384, (u, v) => { let c = lay(BASE, WARM, 0.35 * (0.5 + 0.5 * Math.sin(u * TAU * 64) * Math.sin(v * TAU * 64)) + 0.2 * some(Math.floor(u * 96) + 97 * Math.floor(v * 96))); for (const [x, y, t, r] of spots) for (let i = -1; i < 2; i += 1) for (let j = -1; j < 2; j += 1) { const a = u - x + i, b = v - y + j, d = Math.hypot(a, b); if (d > r * 1.7) continue; const w = Math.atan2(b, a) + t, petal = r * (0.62 + 0.38 * Math.abs(Math.cos(w * 2.5)) ** 0.7); const lx = Math.cos(t * 3) * a + Math.sin(t * 3) * b, ly = -Math.sin(t * 3) * a + Math.cos(t * 3) * b, leaf = Math.hypot((Math.abs(lx) - r * 1.15) / (r * 0.42), ly / (r * 0.17)); c = lay(c, LEAF, smooth((1.08 - leaf) / 0.2)); c = lay(c, WHITE, smooth((petal - d) / 0.008)); c = lay(c, HEART, smooth((r * 0.27 - d) / 0.008)); } return [...c, 1]; }, { srgb: true, repeat: true });
};
/** Only what is above her waist: she lies, and the skirt that lies with her is madar-leti.js. */
const upper = (index, at, far) => index.filter((_, i) => { const a = i - (i % 3); return Math.max(at[index[a] * 3 + 1], at[index[a + 1] * 3 + 1], at[index[a + 2] * 3 + 1]) * far > -2.12; });
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

export class Tan {
  constructor(on) {
    this.group = new THREE.Group(); on.add(this.group); this.skin = skinStuff({ corners: true }); this.map = print();
    const d = this.dress = new THREE.MeshStandardMaterial({ map: this.map, roughness: 0.82, envMapIntensity: 0.6, side: THREE.DoubleSide }); d.onBeforeCompile = (s) => {
      s.uniforms.glowTo = U.glowTo; s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute float shade; attribute float kind; varying float vShade; varying float vKind; varying vec3 vLie; varying vec3 vFace;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvShade = shade; vKind = kind; vLie = position; vFace = normal;']]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying float vShade; varying float vKind; varying vec3 vLie; varying vec3 vFace;'], ['#include <map_fragment>', '{ vec3 w = pow(abs(normalize(vFace)), vec3(7.0)); w /= w.x + w.y + w.z; vec3 q = vLie * 1.55; diffuseColor.rgb *= texture2D(map, q.zy + vec2(0.31, 0.0)).rgb * w.x + texture2D(map, q.xz + vec2(0.0, 0.17)).rgb * w.y + texture2D(map, q.xy).rgb * w.z; }'], ['#include <color_fragment>', 'if (vKind > 2.5) diffuseColor.rgb = vec3(0.30, 0.16, 0.10); else if (vKind > 0.5) diffuseColor.rgb = vec3(0.86, 0.82, 0.74);'], ['#include <roughnessmap_fragment>', 'float roughnessFactor = vKind > 2.5 ? 0.3 : roughness;'],
        ['#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float deep = max(vShade, 0.0); reflectedLight.indirectDiffuse *= pow(vec3(deep), vec3(0.8, 1.0, 1.15)); reflectedLight.directDiffuse *= mix(0.6, 1.0, deep); reflectedLight.indirectSpecular *= deep; }'],
        ['#include <opaque_fragment>', '{ float away = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0); outgoingLight += (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * 0.45 * pow(away, 3.0) * vShade; }\n#include <opaque_fragment>']]);
      dapple(s, '0.75');
    }; d.customProgramCacheKey = () => 'madar-dress';
    this.chest = new THREE.Matrix4(); this.head = new THREE.Matrix4(); this.arms = [{}, {}]; this.ready = lists('madar_body.bin').then((l) => { if (!this.gone) this.make(l); }).catch((e) => console.error('[madar] no body', e));
  }
  make({ head: h, lists: l }) {
    this.info = h; const N = h.names.length, far = h.far / 32767, bones = this.bones = Array.from({ length: N * 2 + 4 }, () => ({ matrixWorld: new THREE.Matrix4() })), first = bones.map(() => new THREE.Matrix4()), id = (s, n) => (s ? N : 0) + h.names.indexOf(n);
    const basis = (o, y, z, m) => { const Y = v3(y).normalize(), Z = v3(z).addScaledVector(Y, -v3(z).dot(Y)).normalize(), X = new THREE.Vector3().crossVectors(Y, Z); return m.makeBasis(X, Y, Z).setPosition(o[0], o[1], o[2]); };
    h.bones.forEach((b, s) => {
      const back = b.palm.map((v) => -v), thumbBack = b.thumb.map((v, i) => 0.55 * v - b.palm[i]); for (const [n, o] of [['arm', b.shoulder], ['fore', b.elbow], ['turn', b.elbow], ['hand', b.wrist]]) basis(o, b.along, back, first[id(s, n)]);
      this.arms[s] = { s: s ? -1 : 1, S: v3(b.shoulder), fingers: b.fingers.map((q, f) => { const J = q.dirs.map((dir, i) => basis(q.at[i], dir, f ? back : thumbBack, first[id(s, `${q.name}${i}`)])), up = first[id(s, 'hand')]; return { ids: [0, 1, 2].map((i) => id(s, `${q.name}${i}`)), from: J.map((m, i) => (i ? J[i - 1] : up).clone().invert().multiply(m)) }; }), half: h.chest + 1 + s, rest: new THREE.Quaternion().setFromRotationMatrix(first[id(s, 'arm')]), ids: { arm: id(s, 'arm'), fore: id(s, 'fore'), turn: id(s, 'turn'), hand: id(s, 'hand') }, tip: first[id(s, 'hand')].clone().invert() };
    });
    for (const s of [0, 1]) first[h.chest + 1 + s].copy(first[id(s, 'arm')]); bones.forEach((b, i) => b.matrixWorld.copy(first[i])); this.skeleton = new THREE.Skeleton(bones, first.map((m) => m.clone().invert()));
    const make = (parts, index, stuff) => { const g = new THREE.BufferGeometry(); for (const [n, a, size, norm] of parts) g.setAttribute(n, new THREE.BufferAttribute(a, size, norm)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -1.4, 0), 4); const m = shady(new THREE.SkinnedMesh(g, stuff)); m.bindMode = 'detached'; m.bind(this.skeleton, new THREE.Matrix4()); m.frustumCulled = false; this.group.add(m); return m; }, wide = (a) => Float32Array.from(a, (v) => v * far), near = (a) => Float32Array.from(a, (v) => v / 127);
    const hue = new Float32Array(l.hue.length), c = new THREE.Color(); for (let i = 0; i < hue.length; i += 3) { c.setRGB(l.hue[i] / 255, l.hue[i + 1] / 255, l.hue[i + 2] / 255, THREE.SRGBColorSpace); hue.set([c.r, c.g, c.b], i); }
    this.flesh = make([['position', wide(l.at), 3], ['normal', near(l.normal), 3], ['color', hue, 3], ['look', l.look, 3, true], ['skinIndex', l.bone, 4], ['skinWeight', l.weight, 4, true]], l.index, this.skin); this.gown = make([['position', wide(l.dressAt), 3], ['normal', near(l.dressNormal), 3], ['uv', Float32Array.from(l.dressUv, (v) => v * far * 1.55), 2], ['shade', l.dressShade, 1, true], ['kind', Float32Array.from(l.dressKind), 1], ['skinIndex', l.dressBone, 4], ['skinWeight', l.dressWeight, 4, true]], upper(l.dressIndex, l.dressAt, far), this.dress);
    this.lengths = [h.upper, h.fore]; this.done = true; this.hold(this.head, this.chest);
  }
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
  /** Where a finger's tip is now (0 the thumb), in her own units; `up` stands that much off its back. */
  tip(i, f, up = 0, back = 0) { const q = this.arms[i].fingers[f], L = [0.093, 0.079, 0.082, 0.08, 0.066][f]; return new THREE.Vector3(0, L - back, up).applyMatrix4(this.bones[q.ids[2]].matrixWorld); }
  /** Places all over the skin of hand `i` as it is now, in her own units. */
  feelers(i) {
    this.felt ??= [0, 1].map((s) => { const { skinIndex: bone, position } = this.flesh.geometry.attributes, A = this.arms[s], ids = new Set([A.ids.hand, ...A.fingers.flatMap((q) => q.ids)]), all = []; for (let k = 0; k < position.count; k += 1) if (ids.has(bone.getX(k))) all.push(k); return all.filter((k, n) => n % 2 === 0); });
    return this.felt[i].map((k) => this.flesh.getVertexPosition(k, new THREE.Vector3()));
  }
  /** A place in the hand: `x` to the thumb, `y` to the fingers, `z` out of the palm. */
  inHand(i, x, y, z) { return new THREE.Vector3(x * this.arms[i].s, y, -z).applyMatrix4(this.bones[this.arms[i].ids.hand].matrixWorld); }
  remove() { this.gone = true; for (const m of [this.flesh, this.gown]) m?.geometry.dispose(); this.skeleton?.dispose(); this.map.dispose(); this.skin.dispose(); this.dress.dispose(); }
}
export const handMix = (a, b, k) => blend(a, b, k);
