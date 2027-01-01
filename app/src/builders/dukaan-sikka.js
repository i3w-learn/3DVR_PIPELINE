/**
 * The four coins of "Our money" (dukaan.js). (sikka: coin.)
 *
 * The coins are the lesson's own models (realcoin1, 2, 5, 10: tools/build/rupees.js), with their own pictures and their own relief, true in size to each other.
 * Here they only become metal: they mirror the shop (dukaan-dhatu.js), so that the bright open side runs over number, ear of corn and rim when a coin turns;
 * struck metal gathers that light in two soft beams from the middle, as on a new coin. Round the edge lies a rolled rim with fine ribs.
 *
 * HOW A COIN MOVES. `stands`, `rolls`, `spins`, `rises` give where its middle is and how it is turned, each a sum of time alone:
 *   rolls   without slipping: it turns by as much as its edge runs along the felt, and leans into the bend;
 *   spins   on its edge, then lower and lower and faster and faster, until it lies still: a real coin does the same. It turns about the upright by `phi`, is
 *           `alpha` steep, and rolls on its own rim by just as much as keeps it from slipping (`psi`' = -`phi`' cos alpha). So a coin that lies nearly flat
 *           shivers fast, but the number on it hardly turns.
 * Registers nothing.
 */
import { MORNING, sunlit } from './dukaan-dhoop.js';
import { E, soilMap } from './dukaan-dhatu.js';
import { TAU, U, clamp01, mix, patch, shady, smooth } from './dukaan-stuff.js';

export const COINS = [1, 2, 5, 10];
/** How wide and how thick they are, in metres; the colour of the edge. */
export const WIDE = { 1: 0.020, 2: 0.023, 5: 0.025, 10: 0.027 }, THICK = 0.085, EDGE = { 1: '#c9ccd0', 2: '#c9ccd0', 5: '#dba93c', 10: '#dba93c' };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0);

/* ------------------------------------------------------------------ the metal -- */
const PARS = /* glsl */ `
varying vec3 vAt; varying vec3 vOwn; varying vec3 vRay; uniform sampler2D soil; uniform vec3 envFrom, envLow, envHigh; uniform float setSize, probe, edge; vec3 beam;
${MORNING}`, LOOK = `
#ifdef USE_ENVMAP
vec3 roomAt(vec3 way) { vec3 d = inverseTransformDirection(way, viewMatrix), a = clamp(vAt, envLow + 0.01, envHigh - 0.01), f = max((envHigh - a) / d, (envLow - a) / d); float t = min(min(f.x, f.y), f.z); return a + d * t - envFrom; }
/* silver stays silver: the light of the lane, only a little of its colour */
vec3 calm(vec3 c) { return min(mix(c, dot(c, vec3(0.30, 0.55, 0.15)) * vec3(1.04, 1.0, 0.95), 0.55), vec3(6.0)); }
/* the open front of the shop with the bright street in it, two posts before it: this is what a coin that looks at the child mirrors, and what runs over it as it turns */
/* a coin that turns away mirrors the walls inside, on which the same light lies: the window goes on there, softer, so no side of a coin is ever dull */
vec3 street(vec3 way) { vec3 d = inverseTransformDirection(way, viewMatrix); float in0 = smoothstep(0.12, -0.12, d.z); vec2 p = d.xy / max(abs(d.z), 0.24); float posts = 1.0 - mix(0.62, 0.34, in0) * smoothstep(0.17, 0.05, abs(abs(p.x + 0.08) - 0.52)), pane = mix(0.66, 1.0, smoothstep(1.9, 1.2, abs(p.x))), up = smoothstep(-0.55, 0.30, p.y) * (1.0 - 0.36 * smoothstep(0.55, 0.95, p.y)); return vec3(1.0, 0.95, 0.86) * (0.95 * shutter * posts * pane * mix(0.30, 1.0, up) * mix(1.0, 0.92, in0)); }
vec3 glance(vec3 viewDir, vec3 N, float rough) {
  vec3 across = normalize(cross(N, beam)), sum = vec3(0.0); float all = 0.0;
  for (int i = -2; i <= 2; i += 1) { float k = float(i) * 0.5, w = 1.0 - 0.32 * abs(float(i)); vec3 n = normalize(N + across * k * 0.42); vec3 to = reflect(-viewDir, n); sum += w * (calm(textureCubeUV(envMap, roomAt(to), rough).rgb) * 0.8 + street(to)); all += w; }
  return sum / all * envMapIntensity;
}
#endif`;
function metal(map, relief, colour) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap: relief, color: colour ?? '#ffffff', roughness: 0.3, metalness: 0.82, envMapIntensity: 1.3 }); if (relief) m.normalScale.set(1.15, 1.15);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, E, { soil: { value: soilMap() }, setAt: U.setAt, setSize: U.setSize, shutter: U.shutter, probe: U.probe, edge: { value: map ? 0 : 1 } });
    s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vOwn; varying vec3 vRay; uniform vec3 setAt; uniform float setSize;'], ['#include <project_vertex>', '#include <project_vertex>\nvOwn = position; vRay = normalMatrix * vec3(position.xy, 0.0); vAt = ((modelMatrix * vec4(transformed, 1.0)).xyz - setAt) / setSize;']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>${PARS}`], ['#include <envmap_physical_pars_fragment>', `#include <envmap_physical_pars_fragment>${LOOK}`],
      ['#include <color_fragment>', `#include <color_fragment>
beam = normalize(vRay + vec3(1e-5)); vec4 wear = texture2D(soil, vOwn.xy * mat2(0.8, 0.6, -0.6, 0.8) * 1.9), hairs = texture2D(soil, vOwn.xy * mat2(0.94, 0.34, -0.34, 0.94) * vec2(0.9, 5.3)); if (edge < 0.5) diffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.08)) * 1.42; diffuseColor.rgb *= 0.98 + 0.05 * wear.r;`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness + 0.08 * (wear.r - 0.5) + 0.06 * (hairs.b - 0.5), 0.12, 1.0);'],
      ['#include <normal_fragment_maps>', `${THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', '/* the small unevenness that packing left in the picture is not metal */ mapN.xy *= normalScale * smoothstep(0.02, 0.07, length(mapN.xy));')}
if (edge > 0.5) { float a = atan(vOwn.y, vOwn.x), rib = sin(a * 150.0), far = fwidth(vOwn.x + vOwn.y) * 150.0, side = smoothstep(0.62, 0.42, abs(vOwn.z) / ${(THICK / 2).toFixed(4)} ); vec3 round = normalize(cross(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz) + 1e-4)); normal = normalize(normal + round * rib * 0.4 * side * (1.0 - smoothstep(0.6, 2.2, far))); diffuseColor.rgb *= 1.0 - 0.22 * side * (0.5 - 0.5 * rib) * (1.0 - smoothstep(0.6, 2.2, far)); }`],
      ['#include <lights_fragment_begin>', sunlit('vAt')],
      ['#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace(/radiance \+= getIBLRadiance\( geometryViewDir, geometryNormal, material\.roughness \);/, 'radiance += glance(geometryViewDir, geometryNormal, material.roughness);')],
      ['#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ /* no spark is ever a hole in the picture */ reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(1.6)); float low = smoothstep(0.0, 0.05 , vAt.y - 0.8); reflectedLight.indirectSpecular *= mix(0.55, 1.0, low); }'],
      ['#include <opaque_fragment>', 'if (!(dot(outgoingLight, vec3(1.0)) < 400.0)) outgoingLight = vec3(0.3);\n#include <opaque_fragment>'],
    ]);
  };
  m.customProgramCacheKey = () => `dukaan-sikka${map ? 1 : 0}`; return m;
}
/** The outline of the rim, from the face to the edge: [how far out, how far from the middle plane], in half widths. */
const LIP = [[0.905, THICK * 0.90], [0.925, THICK * 1.06], [0.945, THICK * 1.16], [0.965, THICK * 1.19], [0.982, THICK * 1.12], [0.994, THICK * 0.93], [1.0, THICK * 0.66]];
/** The rolled rim: a round lip on either side, a straight edge with ribs between. One unit is the coin's half width. */
function rim() {
  const all = [...LIP, ...LIP.map(([r, z]) => [r, -z]).reverse()], N = 72, P = [], I = [], n = all.length;
  for (let i = 0; i <= N; i += 1) for (const [r, z] of all) { const a = (i / N) * TAU; P.push(Math.cos(a) * r, Math.sin(a) * r, z); } for (let i = 0; i < N; i += 1) for (let j = 0; j < n - 1; j += 1) { const a = i * n + j, b = a + n; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const q = g.getAttribute('normal'); for (let j = 0; j < n; j += 1) for (const c of ['X', 'Y', 'Z']) { const v = (q[`get${c}`](j) + q[`get${c}`](N * n + j)) / 2; q[`set${c}`](j, v); q[`set${c}`](N * n + j, v); } return g;
}
/** The coins: `all[1]` … `all[10]`, each a group whose middle is the coin's own; one unit of a coin is half its width. */
export class Sikke {
  constructor(on, scene) {
    this.all = {}; this.stuffs = []; this.rim = rim(); const loader = new THREE.GLTFLoader(), draco = scene.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
    for (const n of COINS) { const g = new THREE.Group(); g.visible = false; g.matrixAutoUpdate = true; on.add(g); this.all[n] = g; }
    this.ready = Promise.all(COINS.map((n) => loader.loadAsync(`assets/models/realcoin${n}.glb`).then(({ scene: s }) => { if (this.gone) return; const g = this.all[n]; let face = null; s.updateMatrixWorld(true); s.traverse((o) => { if (o.isMesh && o.material.map) face = o; }); const r = WIDE[n] / 2, shape = face.geometry.clone().applyMatrix4(face.matrixWorld); shape.translate(0, -r, 0); shape.scale(1 / r, 1 / r, 1 / r); /* the flat faces sink a hair below the rolled rim */ const at = shape.getAttribute('position'); for (let i = 0; i < at.count; i += 1) at.setZ(i, Math.sign(at.getZ(i)) * THICK * 0.92); 
      const a = metal(face.material.map, face.material.normalMap), b = metal(null, null, EDGE[n]); this.stuffs.push(a, b); for (const t of [face.material.map, face.material.normalMap]) if (t) t.anisotropy = 16; g.add(shady(new THREE.Mesh(shape, a)), shady(new THREE.Mesh(this.rim, b))); s.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }))).then(() => { this.done = true; }).catch((e) => console.error('[dukaan] no coins', e));
  }
  /** Coin `n` as `pose` says ({ at, q }), `r` metres in half its width. */
  put(n, pose, r) { const g = this.all[n]; g.visible = r > 1e-4; if (!g.visible) return; g.position.set(...pose.at); g.quaternion.copy(pose.q); g.scale.setScalar(r); }
  remove() { this.gone = true; for (const g of Object.values(this.all)) g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.normalMap?.dispose(); o.material.dispose(); } }); this.rim.dispose(); }
}

/* ------------------------------------------------------------------ how it moves -- */
const Q = () => new THREE.Quaternion(), turn = (axis, a) => Q().setFromAxisAngle(axis, a), W = V();
/**
 * Where a coin turned by `q` touches what it stands, rolls, spins or lies on: `high`: how far its middle is above that, `x`, `z`: how far beside its middle the lowest
 * point of its rim is. So a coin never floats and never sinks in, however it is turned.
 */
export function foot(q, r) { W.set(0, 0, 1).applyQuaternion(q); const c = Math.abs(W.y), s = Math.sqrt(Math.max(0, 1 - c * c)); let high = 0, p = LIP[0]; for (const o of LIP) { const v = o[0] * s + o[1] * c; if (v > high) { high = v; p = o; } } const k = s > 1e-4 ? 1 / s : 0, side = W.y > 0 ? 1 : -1; return { high: high * r, x: (W.x * W.y * k * p[0] - W.x * side * p[1]) * r, z: (W.z * W.y * k * p[0] - W.z * side * p[1]) * r }; }
/** On its edge at `p` (a place on the felt), turned by `yaw` about the upright, leaning back by `lean`, turned on its own axis by `own`. */
export function stands(p, r, { yaw = 0, lean = 0, own = 0, up = 0 } = {}) { const q = turn(Y, yaw).multiply(turn(X, -lean)).multiply(turn(V(0, 0, 1), own)), u = V(0, 1, 0).applyQuaternion(turn(Y, yaw).multiply(turn(X, -lean))); return { at: [p[0] + u.x * r, p[1] + foot(q, r).high + up, p[2] + u.z * r], q }; }
/** Flat on the felt, its number up, the top of the number away from the child and turned by `yaw`. */
export function lies(p, r, yaw = 0, up = 0) { const q = turn(Y, yaw).multiply(turn(X, -Math.PI / 2)); return { at: [p[0], p[1] + foot(q, r).high + up, p[2]], q }; }

/** How steep a spinning coin is, `u` from 1 (just set off) to 0 (still): upright at first, then lower, at the end all at once. */
const steep = (u) => (Math.PI / 2) * (1 - (1 - clamp01(u)) ** 2.6) ** 0.52;
/** The sums of one spin, worked out once: `long` seconds, `turns`: how far the number comes round in all before it lies still. */
const spins0 = new Map();
function spinSums(long, turns) {
  const key = `${long}:${turns}`; if (spins0.has(key)) return spins0.get(key); const N = 600, phi = new Float32Array(N + 1), net = new Float32Array(N + 1), go = (k) => 1 / Math.sqrt(Math.max(0.018, Math.sin(steep(1 - k)))) * smooth(k / 0.10 + 0.05); /* it is set going within a moment, and then goes the faster the lower it lies */
  for (let i = 1; i <= N; i += 1) { const k = (i - 0.5) / N, w = go(k); phi[i] = phi[i - 1] + w / N; net[i] = net[i - 1] + (w * (1 - Math.cos(steep(1 - k)))) / N; } const f = (turns * TAU) / net[N]; for (let i = 0; i <= N; i += 1) { phi[i] *= f; net[i] *= f; } const s = { phi, net, N }; spins0.set(key, s); return s;
}
/** A coin that spins at `p`: `k` from 0 to 1 over the whole spin of `long` seconds. */
export function spins(p, r, k, long = 2.6, turns = 3, to = p) {
  const s = spinSums(long, turns), x = clamp01(k) * s.N, i = Math.min(s.N - 1, Math.floor(x)), at = (l) => mix(l[i], l[i + 1], x - i), a = steep(1 - k), phi = at(s.phi), net = at(s.net), psi = net - phi, q = turn(Y, phi).multiply(turn(X, a - Math.PI / 2)).multiply(turn(V(0, 0, 1), psi));
  const go = smooth(clamp01((k - 0.08) / 0.7)); return { at: [mix(p[0], to[0], go), p[1] + foot(q, r).high, mix(p[2], to[2], go)], q, steep: a, phi };
}
/** From flat at `p` to its edge at `to`: the far side comes up. `k` 0 to 1. */
export function rises(p, r, k, lean = 0, to = p) { const go = smooth(k), X0 = mix(p[0], to[0], go), Z0 = mix(p[2], to[2], go); const a = mix(0, Math.PI / 2, smooth(k)) + 0.16 * Math.sin(Math.PI * clamp01((k - 0.6) / 0.4)) * (1 - k), e = a - lean * smooth(k), q = turn(X, e - Math.PI / 2); return { at: [X0, p[1] + foot(q, r).high, Z0 - r * Math.sin(lean) * go], q }; }
/** Along the felt from `a` to `b` in a soft bend, from half width `r0` to `r1`; at the end the number stands upright and looks at the child. */
export function rolls(a, b, r0, r1, k, { bend = 0.12, ends = 0, lean = 0 } = {}) {
  const N = 40, e = (x) => 1 - (1 - clamp01(x)) ** 2.2, m = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2 + bend], P = (s) => { const c = 1 - s; return [c * c * a[0] + 2 * c * s * m[0] + s * s * b[0], c * c * a[2] + 2 * c * s * m[1] + s * s * b[2]]; }, R = (s) => mix(r0, r1, s ** 1.5), s = e(k), [x, z] = P(s), y = mix(a[1], b[1], s), r = R(s), way = (q) => { const [x0, z0] = P(Math.max(0, q - 0.02)), [x1, z1] = P(Math.min(1, q + 0.02)); return Math.atan2(-(z1 - z0), x1 - x0); };
  let own = 0; { let [px, pz] = P(s); for (let i = 1; i <= N; i += 1) { const q = mix(s, 1, i / N), [nx, nz] = P(q); own += Math.hypot(nx - px, nz - pz) / R((q + mix(s, 1, (i - 1) / N)) / 2); px = nx; pz = nz; } }
  const side = Math.sign(b[0] - a[0]) || 1, dir = way(s), face = side > 0 ? dir : dir - Math.PI, yaw = Math.atan2(Math.sin(face), Math.cos(face)), settle = smooth((s - 0.72) / 0.28), rate = 1 - s; return { ...stands([x, y, z], r, { yaw: mix(yaw, ends, settle), lean: mix(-0.22 * rate * side * Math.sign(bend) * 0.6, lean, settle), own: side * own }), r };
}
