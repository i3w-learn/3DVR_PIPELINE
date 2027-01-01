/**
 * The hair of "Air around us" (purvai.js) and what is worn in it: ribbons, jasmine, ear rings, a knitted cap; and tufts that move with a face (a
 * moustache, an old man's brows).
 *
 * Its shapes come from tools/build/purvai-hair.js (assets/textures/purvai_hair_<who>.bin). The light on hair runs in two bands across the hairs, one pale
 * and one warm, as on real hair. What hangs (plaits, a pony tail) is fast to the head above and follows the chest below: `follow(m)`.
 */
import { TAU, U, lists, mix, numbers, patch, quiet, shady, smooth, some } from './purvai-stuff.js';

/** The hairs, seen from near: u across them. Red is how light a hair is, green pushes the shine, alpha is how far it reaches at an edge. */
export const strands = () => { const W = 256, fine = Array.from({ length: W }, (_, i) => some(i, 2)), broad = Array.from({ length: 32 }, (_, i) => some(i, 6)), at = (l, x) => { const n = l.length, q = (((x % 1) + 1) % 1) * n, i = Math.floor(q), k = smooth(q - i); return mix(l[i % n], l[(i + 1) % n], k); }; return numbers(W, 64, (u, v) => { const x = u + 0.006 * Math.sin(v * TAU), a = 0.55 * at(fine, x) + 0.45 * at(broad, x), b = 0.5 * at(fine, x + 0.37) + 0.5 * at(broad, x + 0.21 + 0.01 * Math.sin(v * TAU)); return [0.3 + 0.7 * a, b, 0, at(fine, x + 0.11) * 0.55 + at(broad, x + 0.5) * 0.45]; }, { repeat: true }); };
const BEND = ['#include <begin_vertex>', '#include <begin_vertex>\ntransformed = mix(transformed, (chestTo * vec4(transformed, 1.0)).xyz, hold);'];
/** The colour of each one's hair, how white it is (white hair shines softly and lets light through), and the hue of the second, warmer shine. */
const HUE = { ladka: ['#241710', 0], ladki: ['#20120d', 0] };

export class Baal {
  constructor(on, who, map, air) {
    this.group = new THREE.Group(); on.add(this.group); this.own = !map; this.map = map ?? strands(); const [hue, white] = HUE[who]; this.u = { chestTo: { value: new THREE.Matrix4() }, hairs: { value: this.map }, white: { value: white }, beat: U.beat, gust: air.gust, toss: air.toss }; this.nets = {};
    const m = this.stuff = new THREE.MeshStandardMaterial({ color: hue, roughness: 0.7, metalness: 0, envMapIntensity: 0.55, side: THREE.DoubleSide, alphaToCoverage: true }); m.defines = { ...m.defines, FRINGE: who === 'ladka' ? '1.0' : '0.55' };
    const dress = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec3 along; attribute vec3 look; attribute float hold; attribute vec2 comb;\n#ifdef WILD\nattribute float free;\n#endif\nuniform mat4 chestTo; uniform float beat; uniform float gust; uniform vec3 toss; varying vec3 vAlong; varying vec3 vLook; varying vec2 vComb;'], ['#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 run = mix(along, (chestTo * vec4(along, 0.0)).xyz, hold); objectNormal = mix(objectNormal, (chestTo * vec4(objectNormal, 0.0)).xyz, hold); vAlong = normalMatrix * run; vLook = look; vComb = comb;'], [BEND[0], `${BEND[1]}
{ /* the wind lifts a fringe and what hangs, and carries it along: roots stay, ends fly and flutter; what looks into the wind is pressed flat */ float tail = smoothstep(0.15, -0.95, position.y) * smoothstep(-0.30, -0.52, position.z) * smoothstep(0.50, 0.72, abs(position.x)), fringe = FRINGE * smoothstep(0.78, 0.15, position.y) * smoothstep(-0.3, 0.55, position.z), top = 0.20 * smoothstep(0.7, 1.1, position.y), w = beat * 10.0 - dot(position, toss) * 3.0 + position.y * 3.4 + position.x * 2.0; vec3 fly = toss * (1.0 + 0.24 * sin(w)) + vec3(0.0, gust, 0.0) * (0.30 + 0.20 * sin(w * 1.27 + 1.0)); transformed += fly * (0.72 * tail * tail + 0.17 * fringe + 0.10 * top); transformed.y += 0.30 * gust * tail;
#ifdef WILD
  { float f2 = free * free, w2 = beat * 11.0 + position.x * 9.0 + position.z * 6.0; transformed += (toss * (0.62 + 0.20 * sin(w2 - free * 3.0)) + vec3(0.10 * sin(w2 * 0.7), 0.12 + 0.12 * sin(w2 * 1.3 - free * 4.0), 0.0) * gust) * f2; }
#endif
}`]]);
      s.fragmentShader = patch(s.fragmentShader, [
        ['#include <common>', '#include <common>\nvarying vec3 vAlong; varying vec3 vLook; varying vec2 vComb; uniform sampler2D hairs; uniform float white; vec4 hair;'],
        ['#include <color_fragment>', 'hair = texture2D(hairs, vComb); diffuseColor.rgb *= mix((0.35 + 1.3 * hair.r) * mix(0.86, 1.18, vLook.z), (0.72 + 0.42 * hair.r) * mix(0.93, 1.05, vLook.z), white); \n#ifdef WILD\n diffuseColor.a = 1.0;\n#else\n diffuseColor.a = smoothstep(0.42, 0.62, vLook.y * 1.35 + (hair.a - 0.5) * 0.9 * (1.0 - vLook.y));\n#endif\n if (diffuseColor.a < 0.02) discard;'],
        ['#include <normal_fragment_maps>', 'normal = normalize(normal + normalize(cross(normalize(vAlong), normal)) * (hair.g - 0.5) * 0.35);'],
        ['#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float deep = mix(vLook.x, 0.55 + 0.45 * vLook.x, white); reflectedLight.indirectDiffuse *= deep; reflectedLight.directDiffuse *= mix(0.55, 1.0, deep) * mix(1.0, 0.72, white); reflectedLight.directSpecular *= 0.0; reflectedLight.indirectSpecular *= 0.6 * deep * (1.0 - 0.6 * white); }'],
        ['#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS > 0
{ vec3 T = normalize(vAlong), V = geometryViewDir; float open = vLook.x * vLook.x; vec3 seen = reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(0.002)); float lit = clamp(max(seen.r, max(seen.g, seen.b)) * 0.9, 0.0, 1.0);
  for (int i = 0; i < NUM_DIR_LIGHTS; i += 1) { vec3 L = directionalLights[i].direction, H = normalize(L + V), hue = directionalLights[i].color * RECIPROCAL_PI; float push = (hair.g - 0.5) * 0.34, a = dot(normalize(T + normal * (push + 0.05)), H), b = dot(normalize(T + normal * (push - 0.22)), H), n = dot(normal, L), on = smoothstep(-0.15, 0.4, n) * mix(0.25, 1.0, lit); hue = min(hue, vec3(0.62, 0.56, 0.48)); outgoingLight += (1.0 - 0.55 * white) * hue * open * on * (vec3(0.105, 0.094, 0.084) * pow(max(1e-4, 1.0 - a * a), 160.0) + vec3(0.075, 0.036, 0.019) * (1.0 - white) * pow(max(1e-4, 1.0 - b * b), 34.0) * (0.3 + 0.9 * hair.r)); float edge = pow(1.0 - clamp(dot(normal, V), 0.0, 1.0), 3.5); outgoingLight += hue * mix(vec3(0.12, 0.062, 0.03), vec3(0.3, 0.25, 0.19), white) * edge * clamp(0.35 - dot(V, L), 0.0, 1.0) * open; }
}
#endif
#include <opaque_fragment>`],
      ]);
    }; m.onBeforeCompile = dress; m.customProgramCacheKey = () => `purvai-hair-${who}`;
    /* single hairs that have come loose: thin, long, and the first to fly */ const w = this.wild = m.clone(); w.defines = { ...m.defines, WILD: '' }; w.onBeforeCompile = dress; w.customProgramCacheKey = () => `purvai-wild-${who}`;
    const c = this.cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, envMapIntensity: 0.9, side: THREE.DoubleSide }); c.onBeforeCompile = (s) => {
      s.uniforms.chestTo = this.u.chestTo; s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute float hold; attribute vec3 kind; attribute vec2 knit; uniform mat4 chestTo; varying vec3 vKind; varying vec2 vKnit;'], ['#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = mix(objectNormal, (chestTo * vec4(objectNormal, 0.0)).xyz, hold); vKind = kind; vKnit = knit;'], BEND]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying vec3 vKind; varying vec2 vKnit;'],
        // Knitted ribs: stitches like small leaning drops, one row over the other.
        ['#include <color_fragment>', '#include <color_fragment>\nfloat stitch = 0.0; vec2 rib = vec2(0.0); if (vKind.z > 0.5) { float wide = vKind.z > 1.5 ? 44.0 : 44.0, tall = vKind.z > 1.5 ? 12.0 : 22.0; vec2 q = vec2(vKnit.x * wide, vKnit.y * tall); float c = fract(q.x) - 0.5, side = sign(c), y = fract(q.y + abs(c) * 1.1), fade = 1.0 - smoothstep(0.3, 0.9, max(fwidth(q.x), fwidth(q.y))); stitch = fade * (1.0 - smoothstep(0.12, 0.3, abs(abs(c) - 0.24)) * 0.7) * (0.62 + 0.38 * sin(y * 3.1416)); rib = vec2(side * (abs(c) - 0.24) * -1.0, 0.0) * fade; diffuseColor.rgb *= mix(1.0 - 0.18 * (1.0 - fade), 0.58 + 0.6 * stitch, fade); }'],
        ['#include <roughnessmap_fragment>', 'float roughnessFactor = vKind.x;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = vKind.y;']]);
    }; c.customProgramCacheKey = () => 'purvai-worn';
    this.ready = lists(`purvai_hair_${who}.bin`).then((d) => { if (!this.gone) this.make(d); }).catch((e) => console.error('[purvai] no hair', who, e));
  }
  make({ head, lists: l }) {
    const far = head.far / 32767, wraps = head.wraps / 32767, sphere = new THREE.Sphere(new THREE.Vector3(0, -0.4, 0), 2.6), list = (a, s) => Float32Array.from(a, (v) => v * s);
    for (const key of ['near', 'far', 'small'].filter((k) => l[`${k}:index`])) {
      const set = (g, name, a, n, norm = true) => g.setAttribute(name, new THREE.BufferAttribute(a, n, norm)), g = new THREE.BufferGeometry(), out = { all: [], g: [] }; set(g, 'position', list(l[`${key}:at`], far), 3, false); set(g, 'normal', list(l[`${key}:normal`], 1 / 127), 3, false); set(g, 'along', l[`${key}:along`], 3); set(g, 'comb', list(l[`${key}:uv`], wraps), 2, false); set(g, 'look', l[`${key}:look`], 3); set(g, 'hold', l[`${key}:hold`], 1); g.setIndex(new THREE.BufferAttribute(l[`${key}:index`], 1)); g.boundingSphere = sphere; out.all.push(shady(new THREE.Mesh(g, this.stuff), false)); out.g.push(g);
      if (l[`${key}:cIndex`].length) { const c = new THREE.BufferGeometry(), hue = l[`${key}:cHue`]; set(c, 'position', list(l[`${key}:cAt`], far), 3, false); set(c, 'normal', list(l[`${key}:cNormal`], 1 / 127), 3, false); set(c, 'color', Float32Array.from(hue, (v) => (v / 255) ** 2.2), 3, false); const kind = l[`${key}:cKind`]; set(c, 'kind', Float32Array.from(kind, (v, i) => (i % 3 === 2 ? v : v / 255)), 3, false); set(c, 'knit', l[`${key}:cUv`], 2); set(c, 'hold', l[`${key}:cHold`], 1); c.setIndex(new THREE.BufferAttribute(l[`${key}:cIndex`], 1)); c.boundingSphere = sphere; out.all.push(shady(new THREE.Mesh(c, this.cloth), false)); out.g.push(c); }
      if (l[`${key}:fIndex`]) { const f = new THREE.BufferGeometry(), at0 = list(l[`${key}:fAt`], far), at = at0.slice(), n = at.length / 3, parts = {}; for (const name of head.fur) parts[name] = list(l[`${key}:f:${name}`], 0.5 / 32767); const pos = new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage); f.setAttribute('position', pos); set(f, 'normal', list(l[`${key}:fNormal`], 1 / 127), 3, false); set(f, 'along', l[`${key}:fAlong`], 3); set(f, 'comb', list(l[`${key}:fUv`], wraps), 2, false); set(f, 'look', l[`${key}:fLook`], 3); set(f, 'hold', new Uint8Array(n), 1); f.setIndex(new THREE.BufferAttribute(l[`${key}:fIndex`], 1)); f.boundingSphere = sphere; out.all.push(shady(new THREE.Mesh(f, this.stuff), false)); out.g.push(f); out.fur = { pos, at, at0, parts, last: '' }; }
      this.group.add(...out.all); this.nets[key] = out;
    }
    this.#loose(l, far); this.done = true; this.detail('near');
  }
  /** Seventy strands, each a sliver of five pieces that begins at a hair of the net and goes on in its direction, bending down to the head. */
  #loose(l, far) {
    const at = l['near:at'], along = l['near:along'], nor = l['near:normal'], hold = l['near:hold'], many = at.length / 3, P = [], N = [], A = [], L = [], C = [], F = [], I = [], X = new THREE.Vector3(), R = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Vector3(); let n = 0;
    for (let k = 0; k < 900 && n < 64; k += 1) { const i = Math.floor(some(k, 71) * many) * 3; X.set(at[i], at[i + 1], at[i + 2]).multiplyScalar(far); Q.set(nor[i], nor[i + 1], nor[i + 2]).normalize(); D.set(along[i], along[i + 1], along[i + 2]).normalize(); if (hold[i / 3] > 20 || X.y < 0.0 || X.y > 0.74 || Q.dot(X) < 0.2 || X.z > 0.22 || (X.x < 0.3 && X.z > -0.3)) continue; if (D.y > 0.1) D.negate();
      const long = 0.26 + 0.30 * some(k, 72), wide = 0.011 + 0.006 * some(k, 73), o = P.length / 3; R.crossVectors(D, Q).normalize(); X.addScaledVector(Q, 0.012); for (let j = 0; j <= 5; j += 1) { const f = j / 5, w = wide * (1 - 0.8 * f); if (j) { X.addScaledVector(D, long / 5).addScaledVector(Q, 0.030 * (1 - f)); D.y -= 0.10; D.normalize(); } for (const e of [-1, 1]) { P.push(X.x + R.x * w * e, X.y + R.y * w * e, X.z + R.z * w * e); N.push(Q.x, Q.y, Q.z); A.push(D.x, D.y, D.z); L.push(1, 1, 0.5); C.push(some(k, 74) + e * 0.01, f); F.push(f); } if (j) I.push(o + j * 2 - 2, o + j * 2 - 1, o + j * 2, o + j * 2 - 1, o + j * 2 + 1, o + j * 2); } n += 1; }
    const g = new THREE.BufferGeometry(); for (const [name, a, q] of [['position', P, 3], ['normal', N, 3], ['along', A, 3], ['look', L, 3], ['comb', C, 2], ['free', F, 1], ['hold', F.map(() => 0), 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, q)); g.setIndex(I); const m = shady(new THREE.Mesh(g, this.wild), false); m.frustumCulled = false; this.group.add(m); this.nets.near.all.push(m); this.nets.near.g.push(g);
  }
  detail(net) { this.net = net; for (const [key, n] of Object.entries(this.nets)) for (const m of n.all) m.visible = key === net; }
  /** The moustache and the brows go where the face goes; `how` as for the face itself. `twitch` lifts the two ends of the moustache. */
  show(how, twitch = 0) {
    const f = this.nets[this.net]?.fur; if (!f) return; let sign = twitch.toFixed(3); for (const n of Object.keys(f.parts)) sign += `,${(how[n] ?? 0).toFixed(3)}`; if (sign === f.last) return; f.last = sign; f.at.set(f.at0);
    for (const [n, p] of Object.entries(f.parts)) { const k = how[n] ?? 0; if (Math.abs(k) > 0.002) for (let i = 0; i < p.length; i += 1) f.at[i] += p[i] * k; } if (twitch) for (let i = 0; i < f.at.length; i += 3) if (f.at0[i + 1] < 0) f.at[i + 1] += twitch * Math.abs(f.at0[i]) * 0.35; f.pos.needsUpdate = true;
  }
  follow(m) { this.u.chestTo.value.copy(m); }
  remove() { this.gone = true; for (const n of Object.values(this.nets)) n.g.forEach((g) => g.dispose()); if (this.own) this.map.dispose(); this.stuff.dispose(); this.wild.dispose(); this.cloth.dispose(); }
}
void quiet;
