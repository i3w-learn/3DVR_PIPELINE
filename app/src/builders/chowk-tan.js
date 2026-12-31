/**
 * One of "Who am I?" (chowk.js), whole: bones, skin, clothes, and on top the head with face, eyes and hair.
 *
 * The shapes come from tools/build/chowk-body.js (assets/textures/chowk_body_<who>.bin). `pose()` is told where the feet, the hips, the hands and the
 * head are to be, all in metres in this person's own space (0 on the floor between the feet, +z straight ahead, +x to their left); knees and
 * elbows follow. Two or three nets each: `near` for the one who is named, `far` for the others, `small` for those behind the sofa; the shadow is thrown by a third, plain one that is not seen.
 */
import { Aankhen } from './chowk-aankh.js';
import { Baal } from './chowk-baal.js';
import { Chehra, skinStuff } from './chowk-chehra.js';
import { blend, clamp, lists, patch, picture, shady } from './chowk-stuff.js';

/** How the fingers are held: thumb, first, middle, ring, little, each [apart, first joint, second, third]. */
export const HANDS = {
  soft: [[0, 0.16, 0.14, 0.1], [0.02, 0.22, 0.3, 0.16], [0, 0.28, 0.34, 0.18], [0, 0.32, 0.36, 0.2], [-0.03, 0.34, 0.36, 0.2]],
  open: [[0.18, -0.12, -0.05, -0.06], [0.13, -0.05, 0.05, 0.02], [0.03, -0.04, 0.05, 0.02], [-0.07, -0.03, 0.06, 0.03], [-0.19, -0.02, 0.07, 0.03]],
  flat: [[0.05, 0.02, 0.04, 0], [0.03, 0.06, 0.08, 0.04], [0, 0.07, 0.08, 0.04], [-0.01, 0.07, 0.09, 0.05], [-0.04, 0.06, 0.1, 0.05]],
  point: [[0, 0.5, 0.45, 0.35], [0, 0.02, 0.12, 0.08], [0, 0.95, 1.25, 0.7], [0, 1.1, 1.35, 0.8], [0, 1.15, 1.3, 0.8]],
  cup: [[0.06, 0.16, 0.12, 0.08], [0.03, 0.34, 0.34, 0.22], [0, 0.38, 0.36, 0.24], [0, 0.4, 0.38, 0.24], [-0.03, 0.4, 0.38, 0.24]],
  hold: [[-0.04, 0.42, 0.42, 0.3], [0.02, 0.72, 0.8, 0.42], [0, 0.8, 0.88, 0.46], [0, 0.86, 0.92, 0.48], [0, 0.9, 0.9, 0.46]],
  fist: [[-0.06, 0.55, 0.6, 0.4], [0.0, 1.15, 1.35, 0.8], [0, 1.2, 1.35, 0.8], [0, 1.22, 1.35, 0.8], [0, 1.2, 1.3, 0.8]],
  pinch: [[-0.02, 0.42, 0.34, 0.3], [0, 0.72, 0.62, 0.3], [0, 0.6, 0.66, 0.34], [0, 0.46, 0.56, 0.3], [-0.05, 0.36, 0.46, 0.26]],
  thumb: [[0.3, -0.25, -0.15, -0.2], [0, 1.15, 1.35, 0.8], [0, 1.2, 1.35, 0.8], [0, 1.22, 1.35, 0.8], [0, 1.2, 1.3, 0.8]],
};
const hue = (h) => new THREE.Color(h), v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]), NONE = '#000000';
/** What each garment is like: colour (white where the painted cloth is seen), `print` how many tiles a metre, the hem's colour and width in metres, how rough, metal, knitted. Kinds 6, 7, 8 are bangles and a watch. */
const plain = (c, more = {}) => ({ c, print: 0, rim: NONE, wide: 0, rough: 0.86, metal: 0, knit: 0, ...more }), printed = (n, more = {}) => plain('#ffffff', { print: n, ...more }), GOLD = plain('#c8892b', { rough: 0.32, metal: 0.9 });
const STEEL = plain('#aeb4b8', { rough: 0.3, metal: 0.9 }), SHOE = (c) => plain(c, { rough: 0.38, rim: '#15100d', wide: 0.012 });
const WEAR = {
  didi: [printed(4.6, { rim: '#f0dfba', wide: 0.014 }), plain('#e4d6b4'), null, SHOE('#7a2030')], munna: [printed(4.0), plain('#e4dac0'), plain('#57431f', { rim: '#3c2d14', wide: 0.012 }), SHOE('#4a2c1c'), plain('#ded5bf')],
  daktar: [plain('#cbc7bb', { rough: 0.8 }), printed(4.4, { rim: '#d9a94e', wide: 0.012 }), plain('#d8c9a2'), SHOE('#54362a'), null, plain('#b9b4a6', { rough: 0.4 })],
  guru: [printed(4.2, { rim: '#7d1a2c', wide: 0.045 }), plain('#7d1a2c', { rim: '#e0ac48', wide: 0.014 }), null, SHOE('#4a2418'), null, null, GOLD, plain('#8f2138', { rough: 0.3 })],
  police: [plain('#a3834f'), plain('#96774a'), plain('#5a2f22'), SHOE('#4a2a18'), plain('#4b2a18', { rough: 0.42 }), plain('#d0a146', { rough: 0.3, metal: 0.85 }), null, null, plain('#33231a', { rough: 0.45 })],
  kisan: [plain('#5d8a72', { rim: '#3f6a55', wide: 0.012 }), plain('#d3c8ab', { rim: '#a63325', wide: 0.014 }), printed(3.4, { rim: '#a63325', wide: 0.02 })],
  chalak: [plain('#8f3a2a', { rim: '#d9a03c', wide: 0.012 }), plain('#d3c8ab'), printed(3.4, { rim: '#2f6a5a', wide: 0.02 })],
  agni: [plain('#25304a', { rough: 0.9 }), plain('#25304a', { rough: 0.9 }), plain('#b4b8b2', { rim: '#cfb91e', wide: 0.009, rough: 0.5 }), SHOE('#17181b'), null, STEEL],
  dakiya: [plain('#7ba6cf'), plain('#2b3f63'), null, SHOE('#33211a'), plain('#3a2519', { rough: 0.45 }), plain('#cfa04a', { rough: 0.32, metal: 0.85 }), plain('#7c4524', { rough: 0.55 }), plain('#8a4f2a', { rough: 0.5 }), plain('#2a2420', { rough: 0.45 })],
};
let weave = null; const yarn = () => { if (weave) return weave; const W = 64, d = new Uint8Array(W * W * 4); for (let j = 0, o = 0; j < W; j += 1) for (let i = 0; i < W; i += 1, o += 4) { const x = (i % 8) / 8, y = (j % 8) / 8, over = ((i >> 3) + (j >> 3)) % 2, h = over ? Math.sin(Math.PI * (x + 0.06)) * (0.75 + 0.25 * Math.sin(Math.PI * y)) : Math.sin(Math.PI * (y + 0.06)) * (0.75 + 0.25 * Math.sin(Math.PI * x)); d[o] = 255 * clamp(h, 0, 1); d[o + 1] = d[o]; d[o + 2] = d[o]; d[o + 3] = 255; } weave = new THREE.DataTexture(d, W, W); weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.magFilter = THREE.LinearFilter; weave.minFilter = THREE.LinearMipmapLinearFilter; weave.generateMipmaps = true; weave.anisotropy = 4; weave.needsUpdate = true; return weave; };

/** Where the middle of grandmother's hips lies against where it stands: her saree's second shape (tools/build/chowk-lap.js) is told in the space she sits in. */
const LAP = [0, 0.53 - 0.8, -0.42];
function clothStuff(who, map) {
  const W = Array.from({ length: 9 }, (_, i) => WEAR[who][i] ?? plain('#ffffff')), m = new THREE.MeshStandardMaterial({ map, roughness: 0.85, envMapIntensity: 0.6, side: THREE.DoubleSide }), u = { wHue: { value: W.map((w) => { const c = hue(w.c); return new THREE.Vector4(c.r, c.g, c.b, w.print); }) }, wRim: { value: W.map((w) => { const c = hue(w.rim); return new THREE.Vector4(c.r, c.g, c.b, w.wide); }) }, wHow: { value: W.map((w) => new THREE.Vector3(w.rough, w.metal, w.knit)) }, yarn: { value: yarn() }, sitOn: { value: new THREE.Vector2(0, 0.5) }, damp: { value: 0 } }; m.userData.damp = u.damp; m.userData.sitOn = u.sitOn.value; 
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute float shade; attribute float kind; attribute float edge;\n#ifdef SITS\nattribute vec3 sitAt; attribute vec3 sitTurned; attribute float sitWith;\n#endif\n varying float vShade; flat varying int vKind; varying float vEdge; varying vec3 vLie; varying vec3 vFace; uniform vec2 sitOn;'], /* the skirt of one who sits lies down on her lap */ ['#include <defaultnormal_vertex>', 'float lap = sitOn.x * step(kind, 0.5) * smoothstep(0.585, 0.5, position.y); objectNormal = normalize(mix(objectNormal, vec3(objectNormal.x, objectNormal.y * 2.8, objectNormal.z), lap)); float knees = lap * smoothstep(0.02, 0.08, position.z) * (1.0 - smoothstep(0.11, 0.16, abs(position.x))); objectNormal = normalize(mix(objectNormal, vec3(objectNormal.x * 0.4, 1.0, 0.3), 0.85 * knees));\n\n#ifdef SITS\n { float on = sitOn.x * step(0.25, sitWith); objectNormal = normalize(mix(objectNormal, sitTurned, on)); }\n#endif\n#include <defaultnormal_vertex>'], ['#include <skinning_vertex>', '#include <skinning_vertex>\n#ifdef SITS\n { float on = sitOn.x * step(0.25, sitWith), hips = clamp(sitWith * 2.0 - 1.0, 0.0, 1.0); vec3 own = (getBoneMatrix(0.0) * vec4(sitAt - vec3(' + LAP.map((v) => v.toFixed(3)).join() + '), 1.0)).xyz; transformed = mix(transformed, mix(sitAt, own, hips), on); /* the free end lies down on the seat */ float below = max(sitOn.y - transformed.y, 0.0) * sitOn.x * step(sitWith, 0.25) * step(transformed.z, -0.2); transformed.y += below; transformed.x += below * 0.35; }\n#else\ntransformed.y = mix(transformed.y, sitOn.y + 0.014 + (transformed.y - sitOn.y) * 0.36, lap); { /* in front it lies over her knees */ float over = lap * smoothstep(-0.02, 0.05, transformed.z) * (1.0 - smoothstep(0.115, 0.16, abs(transformed.x))), high = sitOn.y + 0.062 - 0.03 * smoothstep(0.17, 0.26, transformed.z) + 0.1 * (transformed.y - sitOn.y); transformed.y = max(transformed.y, mix(transformed.y, high, over)); }\n#endif'], ['#include <begin_vertex>', '#include <begin_vertex>\nvShade = shade; vKind = int(kind + 0.5); vEdge = edge * 0.25; vLie = position; vFace = normal;']]);
    s.fragmentShader = patch(s.fragmentShader, [
      ['#include <common>', '#include <common>\nvarying float vShade; flat varying int vKind; varying float vEdge; varying vec3 vLie; varying vec3 vFace; uniform vec4 wHue[9]; uniform vec4 wRim[9]; uniform vec3 wHow[9]; uniform sampler2D yarn; uniform float damp; float soaked;'],
      ['#include <map_fragment>', `vec4 hueOf = wHue[vKind], rimOf = wRim[vKind]; vec3 howOf = wHow[vKind];
{ vec3 w = pow(abs(normalize(vFace)), vec3(28.0)); w /= w.x + w.y + w.z; vec3 q = vLie * max(hueOf.w, 1.0), tile = texture2D(map, q.zy + vec2(0.31, 0.0)).rgb * w.x + texture2D(map, q.xz + vec2(0.0, 0.17)).rgb * w.y + texture2D(map, q.xy).rgb * w.z; diffuseColor.rgb = hueOf.rgb * (hueOf.w > 0.0 ? tile : vec3(1.0));
  float along = abs(vFace.z) > abs(vFace.x) ? vLie.x : vLie.z;
  if (rimOf.w > 0.0) { float a = fwidth(vEdge) + 0.0006, k = vEdge / rimOf.w, band = 1.0 - smoothstep(rimOf.w - a, rimOf.w + a, vEdge); vec3 r = rimOf.rgb;
    if (rimOf.w > 0.035) { float c = abs(fract(along * 26.0) - 0.5) * 2.0, soft = fwidth(along * 26.0) + 0.08, d = c + abs(k - 0.5) * 2.6; r = mix(r, diffuseColor.rgb * 0.8, (1.0 - smoothstep(0.62 - soft, 0.62 + soft, d)) * 0.85); r = mix(r, rimOf.rgb * 0.55, 0.6 * (1.0 - smoothstep(0.03, 0.06, abs(k - 0.12)))); r = mix(r, rimOf.rgb * 0.55, 0.6 * (1.0 - smoothstep(0.03, 0.06, abs(k - 0.88)))); float line = 1.0 - smoothstep(0.0012, 0.0012 + a, abs(vEdge - rimOf.w * 1.22)); band = max(band, line * 0.9); }
    diffuseColor.rgb = mix(diffuseColor.rgb, r, band); }
  if (howOf.z > 0.5) { vec2 g = vec2(along * 105.0, vLie.y * 88.0); float c = fract(g.x) - 0.5, y = fract(g.y + abs(c) * 1.1), fade = 1.0 - smoothstep(0.3, 0.9, max(fwidth(g.x), fwidth(g.y))), st = (1.0 - smoothstep(0.12, 0.3, abs(abs(c) - 0.24)) * 0.7) * (0.62 + 0.38 * sin(y * 3.1416)); diffuseColor.rgb *= mix(0.86, 0.58 + 0.6 * st, fade); }
  else if (howOf.y < 0.5) { vec3 y = vLie * 62.0; float t = texture2D(yarn, y.zy).r * w.x + texture2D(yarn, y.xz).r * w.y + texture2D(yarn, y.xy).r * w.z; diffuseColor.rgb *= 0.84 + 0.22 * t; } }`],
      /* a sliver may lie the wrong way round: the light asks the cloth's own direction, not the triangle's */ ['#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n{ vec3 own = normalize(vNormal); normal = dot(own, normalize(vViewPosition)) < -0.25 ? -own : own; }'],
      ['#include <roughnessmap_fragment>', 'soaked = clamp(damp * 1.5 - 0.5 + 0.9 * texture2D(yarn, vLie.xy * 0.33).r * damp + 0.35 * sin(vLie.x * 23.0 + 2.0 * sin(vLie.y * 17.0)) * damp, 0.0, 1.0); diffuseColor.rgb *= mix(1.0, 0.58, soaked); float roughnessFactor = mix(howOf.x, 0.38, soaked);'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = howOf.y;'],
      ['#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float deep = max(vShade, 0.0); reflectedLight.indirectDiffuse *= pow(vec3(deep), vec3(0.8, 1.0, 1.15)); reflectedLight.directDiffuse *= mix(0.55, 1.0, deep); reflectedLight.indirectSpecular *= deep; }'],
      ['#include <opaque_fragment>', '{ float away = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0); outgoingLight += (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * 0.42 * pow(away, 3.0) * vShade; }\n#include <opaque_fragment>'],
    ]);
  }; m.customProgramCacheKey = () => 'chowk-cloth'; return m;
}

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), M = () => new THREE.Matrix4(), turnOf = (yaw = 0, pitch = 0, roll = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'));
export class Vyakti {
  /** `shared`: { iris, hairs } pictures that all eight use; `size` metres for one unit of the head. */
  constructor(on, who, shared) {
    this.who = who; this.group = new THREE.Group(); this.group.name = `chowk-${who}`; on.add(this.group); this.headGroup = new THREE.Group(); this.headGroup.matrixAutoUpdate = false; this.group.add(this.headGroup);
    this.face = new Chehra(this.headGroup, who); this.hair = new Baal(this.headGroup, who, shared.hairs); this.map = picture(`chowk_cloth_${who}.webp`, { repeat: true }); this.skin = skinStuff({ corners: true }); this.skin.color.setRGB(0.9, 0.86, 0.84); this.cloth = clothStuff(who, this.map); this.none = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    this.ready = Promise.all([lists(`chowk_body_${who}.bin`), this.face.ready, this.hair.ready]).then(([l]) => { if (this.gone) return; this.eyes = new Aankhen(this.headGroup, this.face.head.eye, shared.iris, shared.sun); this.make(l); this.detail('near'); this.pose({}); }).catch((e) => console.error('[chowk] no body', who, e)); this.nets = {}; this.mood = {};
  }
  make({ head: h, lists: l }) {
    this.info = h; const names = h.bones, id = (n) => names.indexOf(n), size = this.face.head.size, first = this.first = names.map(M), bones = this.bones = names.map(() => ({ matrixWorld: M() })), far = h.far / 32767;
    const basis = (o, y, z, m) => { const Yy = v3(y).normalize(), Z = v3(z).addScaledVector(Yy, -v3(z).dot(Yy)).normalize(); return m.makeBasis(new THREE.Vector3().crossVectors(Yy, Z), Yy, Z).setPosition(o[0], o[1], o[2]); };
    const J = this.J = { pelvis: [0, h.hip, 0], spine: [0, h.waist - 0.03, -0.01], chest: [0, h.chest, -0.012], neck: [0, h.neck, -0.012], head: h.pivot }; for (const [n, p] of Object.entries(J)) first[id(n)].setPosition(...p);
    this.arms = h.arms.map((b, s) => { const q = s ? 'R' : 'L', back = b.palm.map((v) => -v), thumbBack = b.thumb.map((v, i) => 0.55 * v - b.palm[i]); for (const [n, o] of [['arm', b.shoulder], ['fore', b.elbow], ['turn', b.elbow], ['hand', b.wrist], ['half', b.shoulder]]) basis(o, b.along, back, first[id(n + q)]); return { s: s ? -1 : 1, S: v3(b.shoulder), ids: Object.fromEntries(['half', 'arm', 'fore', 'turn', 'hand'].map((n) => [n, id(n + q)])), rest: new THREE.Quaternion().setFromRotationMatrix(first[id(`arm${q}`)]), fingers: b.fingers.map((f, k) => { const F = f.dirs.map((d, i) => basis(f.at[i], d, k ? back : thumbBack, first[id(`${f.name}${i}${q}`)])), up = first[id(`hand${q}`)]; return { ids: [0, 1, 2].map((i) => id(`${f.name}${i}${q}`)), from: F.map((m, i) => (i ? F[i - 1] : up).clone().invert().multiply(m)) }; }) }; });
    this.legs = [1, -1].map((s) => { const q = s > 0 ? 'L' : 'R', ids = Object.fromEntries(['lap', 'thigh', 'shin', 'foot'].map((n) => [n, id(n + q)])), H = [s * h.hx, h.hip, 0], K = [s * h.hx, h.knee, 0], A = [s * h.hx, h.ankle, 0]; first[ids.lap].setPosition(...H); first[ids.thigh].setPosition(...H); first[ids.shin].setPosition(...K); first[ids.foot].setPosition(...A); return { s, ids, H: v3(H), up: h.hip - h.knee, low: h.knee - h.ankle }; });
    this.id = Object.fromEntries(['pelvis', 'spine', 'chest', 'neck', 'head'].map((n) => [n, id(n)])); this.skeleton = new THREE.Skeleton(bones, first.map((m) => m.clone().invert())); this.headRest = M().makeTranslation(...h.headAt).multiply(M().makeScale(size, size, size)); this.back = { head: first[this.id.head].clone().invert(), chest: first[this.id.chest].clone().invert() };
    const sphere = new THREE.Sphere(new THREE.Vector3(0, h.tall * 0.5, 0), h.tall * 0.9), build = (parts, index, stuff) => { const g = new THREE.BufferGeometry(); for (const [n, a, k, norm] of parts) g.setAttribute(n, new THREE.BufferAttribute(a, k, norm)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.boundingSphere = sphere; const m = new THREE.SkinnedMesh(g, stuff); m.boundingSphere = sphere; m.bindMode = 'detached'; m.bind(this.skeleton, M()); m.frustumCulled = false; this.group.add(m); return m; }, wide = (a) => Float32Array.from(a, (v) => v * far), unitOf = (a) => Float32Array.from(a, (v) => v / 127), c = new THREE.Color();
    for (const key of ['near', 'far', 'small'].filter((k) => l[`${k}:index`])) { const L = (n) => l[`${key}:${n}`], tint = new Float32Array(L('hue').length); for (let i = 0; i < tint.length; i += 3) { c.setRGB(L('hue')[i] / 255, L('hue')[i + 1] / 255, L('hue')[i + 2] / 255, THREE.SRGBColorSpace); tint.set([c.r, c.g, c.b], i); }
      const flesh = shady(build([['position', wide(L('at')), 3], ['normal', unitOf(L('normal')), 3], ['color', tint, 3], ['look', L('look'), 3, true], ['skinIndex', L('bone'), 4], ['skinWeight', L('weight'), 4, true]], L('index'), this.skin), false), gown = shady(build([['position', wide(L('cAt')), 3], ['normal', unitOf(L('cNormal')), 3], ['kind', Float32Array.from(L('cKind')), 1], ['edge', L('cEdge'), 1, true], ['shade', L('cShade'), 1, true], ['skinIndex', L('cBone'), 4], ['skinWeight', L('cWeight'), 4, true]], L('cIndex'), this.cloth), false); this.nets[key] = [flesh, gown]; }
    this.stand = shady(build([['position', wide(l['shade:at']), 3], ['skinIndex', l['shade:bone'], 4], ['skinWeight', l['shade:weight'], 4, true]], l['shade:index'], this.none), true, false); { /* it is drawn only while the shadow is made; in the picture itself it costs nothing */ const g = this.stand.geometry; g.setDrawRange(0, 0); this.stand.onBeforeShadow = () => g.setDrawRange(0, Infinity); this.stand.onAfterShadow = () => g.setDrawRange(0, 0); } this.done = true;
  }
  /** Which net is seen: 'near', 'far' or 'small' (for who has it). */
  /** 'half': the face and the hair fine, the body plain. */
  detail(want) { const half = want === 'half'; let net = half ? 'far' : want; if (!this.nets[net]) net = 'far'; if (half) { if (this.net === 'half' || !this.done) return; this.net = 'half'; for (const [key, all] of Object.entries(this.nets)) for (const m of all) m.visible = key === 'far'; this.stand.castShadow = true; this.face.detail('near'); this.eyes.detail('near'); this.hair.detail('near'); return; } if (this.net === net || !this.done) return; this.net = net; for (const [key, all] of Object.entries(this.nets)) for (const m of all) m.visible = key === net; this.stand.castShadow = net !== 'small'; this.face.detail(net); this.eyes.detail(net); this.hair.detail(net); }
  /** Wet clothes are darker, in patches, and shine a little. */
  damp(k) { this.cloth.userData.damp.value = k; }
  shown(on) { this.group.visible = on; }
  /** The skirt lies on the lap (`k` 1), the thighs at height `y`; grandmother's saree goes over into the shape it has when she sits. */
  lays(k, y = this.info.hip) { this.cloth.userData.sitOn?.set(k, y); }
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
    set(L.ids.thigh, S, E); set(L.ids.shin, E, W); const t = new THREE.Quaternion().setFromRotationMatrix(B[L.ids.thigh].matrixWorld); B[L.ids.lap].matrixWorld.makeRotationFromQuaternion(hq.clone().slerp(t, 0.5)).setPosition(S); B[L.ids.foot].matrixWorld.makeRotationFromQuaternion(turnOf(toe.yaw ?? L.s * 0.16, toe.pitch ?? 0, toe.roll ?? 0)).setPosition(W); L.hip = S.clone(); L.knee = E; L.ankle = W;
  }
  /** Where an arm hangs when nothing is said: beside the body, a little bent. */
  hang(i, out = { munna: 0.014, didi: 0.028, guru: 0.018, kisan: 0.02, agni: 0.034, daktar: 0.03 }[this.who] ?? 0.026, fore = 0.05) { const A = this.arms[i], h = this.info, l = (h.up + h.fore) * 0.965, at = new THREE.Vector3(A.S.x + A.s * (out + 0.02), A.S.y - l, A.S.z + fore).applyMatrix4(this.chestTo), dir = (x, y, z) => new THREE.Vector3(x, y, z).transformDirection(this.chestTo).toArray(); return { at: at.toArray(), along: dir(A.s * -0.03, -1, 0.12), palm: dir(-A.s, -0.05, -0.1), elbow: dir(A.s * 0.45, 0, -1) }; }
  /** How wide and deep the body with its clothes is at each height, as it stands at rest: bands of 5 cm. */
  #girth() {
    const l = this.nets.far ?? Object.values(this.nets)[0], names = this.info.bones, own = names.map((n) => /^(pelvis|spine|chest|lap|thigh|shin)/.test(n)), out = this.wide = []; for (const m of l) { const P = m.geometry.getAttribute('position'), I = m.geometry.getAttribute('skinIndex'), W = m.geometry.getAttribute('skinWeight'); for (let q = 0; q < P.count; q += 1) { let much = 0; for (let j = 0; j < 4; j += 1) if (own[I.getComponent(q, j)]) much += W.getComponent(q, j); if (much < 0.9) continue; const b = out[Math.max(0, Math.floor(P.getY(q) / 0.05))] ??= [0, 0, 0]; b[0] = Math.max(b[0], Math.abs(P.getX(q))); b[1] = Math.max(b[1], P.getZ(q)); b[2] = Math.max(b[2], -P.getZ(q)); } }
    this.long = this.info.tall * 0.085; this.turnBack = { pelvis: this.first[this.id.pelvis].clone().invert() }; return out;
  }
  /** A hand on its way never goes through the own body: wrist and finger tips stay outside its girth. */
  clears(l) {
    if (!l.at || !l.along) return l; const wide = this.wide ?? this.#girth(), H = this.hipsAt.clone().multiply(this.turnBack.pelvis), iH = H.clone().invert(), iC = this.chestTo.clone().invert(), way = v3(l.along).normalize(), at = v3(l.at), v = new THREE.Vector3(), add = new THREE.Vector3(), most = this.info.waist;
    for (let turn = 0; turn < 2; turn += 1) for (const far of [0, 1, 2]) { v.copy(at).addScaledVector(way, far * this.long).applyMatrix4(iH); let M4 = H; if (v.y > most) { v.copy(at).addScaledVector(way, far * this.long).applyMatrix4(iC); M4 = this.chestTo; } const b = wide[Math.floor(v.y / 0.05)]; if (!b) continue; const X = b[0] + 0.012, Z = (v.z > 0 ? b[1] : b[2]) + 0.012, r = Math.hypot(v.x / X, v.z / Z); if (r >= 1) continue; const k = 1 / Math.max(r, 0.25) - 1; add.set(v.x * k, 0, v.z * k).transformDirection(M4).multiplyScalar(Math.hypot(v.x * k, v.z * k)); at.add(add); }
    /* a bent leg stands out before the body: the hand lies on it */ for (const L of this.legs) { if (!L.knee || !L.hip) continue; const axis = L.knee.clone().sub(L.hip), long = axis.length(); if (axis.y / long < -0.995) continue; const b = wide[Math.floor((this.info.hip + this.info.knee) / 0.1)]; if (!b) continue; const R = Math.min(0.15, Math.max(b[0] - this.info.hx, b[1]) + 0.01); axis.divideScalar(long); for (const far of [0, 1, 2]) { v.copy(at).addScaledVector(way, far * this.long).sub(L.hip); const k = Math.max(0, Math.min(long + 0.06, v.dot(axis))); v.addScaledVector(axis, -k); const d = v.length(); if (d >= R) continue; if (d < 0.02) v.set(0, 0.5, 1).addScaledVector(axis, -axis.dot(add.set(0, 0.5, 1))); at.add(v.setLength(R - Math.min(d, R))); } }
    return { ...l, at: at.toArray() };
  }
  /** One arm (0 left, 1 right). `at`: the wrist; `along`: where the fingers point; `palm`: where the palm looks; `elbow`: which way the elbow stands off; `hand`: one of HANDS; `lift`: how far the shoulder goes up. */
  reach(i, how) {
    const rest = how.at && how.along && how.palm ? null : this.hang(i), { at, along, palm, elbow } = { ...rest, ...how }, hand = how.hand ?? HANDS.soft, lift = how.lift ?? 0, A = this.arms[i], l1 = this.info.up, l2 = this.info.fore, B = this.bones, S = A.S.clone().add(new THREE.Vector3(-A.s * lift * 0.3, lift, 0)).applyMatrix4(this.chestTo), W = v3(at); /* what the arm is too short for: the hand stops before the body, not in it */ if (this.wide && W.distanceTo(S) > (l1 + l2) * 1.01) W.copy(v3(this.clears({ at: S.clone().addScaledVector(W.clone().sub(S).normalize(), (l1 + l2) * 0.99).toArray(), along }).at)); const D = W.clone().sub(S), far = D.length(), d = clamp(far, 0.22 * (l1 + l2), (l1 + l2) * 0.997); A.miss = Math.max(0, far - d); /* how far short the hand stays of its place */ D.normalize(); if (far > d) W.copy(S).addScaledVector(D, d);
    const el = elbow ?? [A.s * 0.6, -1, -0.35], P = v3(el).addScaledVector(D, -v3(el).dot(D)).normalize(), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), E = S.clone().addScaledVector(D, a).addScaledVector(P, h), up = E.clone().sub(S).normalize(), low = W.clone().sub(E).normalize();
    const set = (id, o, Yy, thumb) => { const T = thumb.clone().addScaledVector(Yy, -thumb.dot(Yy)).normalize(), Xx = T.multiplyScalar(A.s), Z = new THREE.Vector3().crossVectors(Xx, Yy); B[id].matrixWorld.makeBasis(Xx, Yy, Z).setPosition(o); };
    const t1 = P.clone().negate(), t2 = t1.clone().addScaledVector(up, -t1.dot(up)).normalize().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, low)); set(A.ids.arm, S, up, t1); { const now = new THREE.Quaternion().setFromRotationMatrix(B[A.ids.arm].matrixWorld), was = new THREE.Quaternion().setFromRotationMatrix(this.chestTo).multiply(A.rest); B[A.ids.half].matrixWorld.makeRotationFromQuaternion(was.slerp(now, 0.5)).setPosition(S); }
    const Yy = v3(along).normalize(), Z = v3(palm).negate(); Z.addScaledVector(Yy, -Z.dot(Yy)).normalize(); const Xx = new THREE.Vector3().crossVectors(Yy, Z); B[A.ids.hand].matrixWorld.makeBasis(Xx, Yy, Z).setPosition(W);
    const thumb = Xx.clone().multiplyScalar(A.s).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Yy, low)), n = new THREE.Vector3().crossVectors(t2, thumb), roll = Math.atan2(n.dot(low), t2.dot(thumb)); set(A.ids.fore, E, low, t2.clone().applyAxisAngle(low, roll * 0.22)); set(A.ids.turn, E, low, t2.clone().applyAxisAngle(low, roll * 0.86)); A.elbow = E; A.wrist = W; A.at = S;
    const R = M(), e = new THREE.Euler(); A.fingers.forEach((f, k) => { const [apart, ...bend] = hand[k]; f.ids.forEach((id, j) => { B[id].matrixWorld.multiplyMatrices(j ? B[f.ids[j - 1]].matrixWorld : B[A.ids.hand].matrixWorld, f.from[j]).multiply(R.makeRotationFromEuler(e.set(-bend[j], 0, j ? 0 : -A.s * apart, 'ZXY'))); }); });
  }
  /** What the face does, how far the eyes are shut (from the same words), where they look: [to their left, up] for each eye. */
  feel(how, gaze = [[0, 0], [0, 0]], twitch = 0) { if (!this.done) return; this.face.show(how); this.hair.show(how, twitch); this.face.fold(1 + 0.3 * (how.laugh ?? 0)); const E = this.face.head.eye, two = (v) => (Array.isArray(v) ? v : [v ?? 0, v ?? 0]), g = two(how.glad), s = two(how.shut), k = [0, 1].map((i) => Math.max(g[i], s[i])), big = E.ball / 0.262; this.eyes.lids(E.up - 0.232 * big * k[0], E.up - 0.232 * big * k[1], -E.down + 0.058 * k[0], -E.down + 0.058 * k[1]); this.eyes.look(gaze[0], gaze[1]); }
  /** Where thumb and first finger meet: what is held with the fingertips is there; in this person's own space. */
  grip(i) { const k = this.info.hand, v = new THREE.Vector3(), u = new THREE.Vector3(); for (const f of [0, 1]) v.add(u.set(0, 0.075 * k, 0).applyMatrix4(this.bones[this.arms[i].fingers[f].ids[2]].matrixWorld)); return v.multiplyScalar(0.5); }
  /** A place in the hand: `x` to the thumb, `y` to the fingers, `z` out of the palm, in sizes of the hand; in this person's own space. */
  inHand(i, x, y, z) { const k = this.info.hand; return new THREE.Vector3(x * this.arms[i].s * k, y * k, -z * k).applyMatrix4(this.bones[this.arms[i].ids.hand].matrixWorld); }
  /** A place on the head, in units of the head, in this person's own space. */
  onHead(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.headTo); }
  remove() { this.gone = true; for (const all of Object.values(this.nets)) for (const m of all) m.geometry.dispose(); this.stand?.geometry.dispose(); this.skeleton?.dispose(); this.none.dispose(); this.map.dispose(); this.skin.dispose(); this.cloth.dispose(); this.face.remove(); this.hair.remove(); this.eyes?.remove(); this.group.removeFromParent(); }
}
export const handMix = blend; void X; void Y;
