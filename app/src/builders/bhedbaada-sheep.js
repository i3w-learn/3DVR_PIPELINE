/**
 * The sheep of Baa Baa Black Sheep: real ones. Their shape, their bones' places and
 * the photo of their skin come from the scanned sheep of the library
 * (app/assets/models/realsheep.glb, see library.json for who made it); that file is
 * only read. What is made here:
 *
 * SKIN. The shape is taken once in its first pose. Face, ears and legs are made four
 * times finer and rounder (`finer`); under the wool it stays coarse, for nobody sees it.
 *
 * WOOL. Real depth: the woolly part is drawn many times, each time a little further out
 * (`lay`, 0 to 1), and each time only where a lock is that high. How high the locks are
 * stands in a small block of numbers (`locks`): round locks close together, each curled
 * into itself. It is read at the place in space, so there is no seam and nothing is
 * stretched. Deep down it is dark; the tips have been in the sun. `grown` is how long the
 * wool is: when it has been combed off, the same sheep is slimmer and smoother.
 *
 * FACE. The black sheep has eyes, lids, lashes, a jaw, a tongue and ears of its own that
 * move. The eyes of the photo are small and narrow; a friend has big ones.
 *
 * LEGS. Each foot is given a place, and the leg finds its bends by itself (`leg`). A foot
 * on the ground stays where it is while the body goes over it (`walk`), so nothing slides.
 *
 * Everything is set afresh for every moment (`rest`, then what it does, then `settle`).
 */
import { clustered } from './bhedbaada-light.js';
import { as, finished as made, picture, turned } from './finish-kit.js';
import { place } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const hash = (x, y, z, k) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + k * 53.3) * 43758.5453; return n - Math.floor(n); };

/** The sheep's height in its own measure: the numbers below are in these metres. */
export const TALL = 1.15;
/** Its joints: name, the one it hangs on, where it is. All stand straight, so every turn is a turn about the room's own axes. */
const JOINTS = [
  ['hips', null, 0, 0.77, -0.5], ['chest', 'hips', 0, 0.7, -0.1], ['neck1', 'chest', 0, 0.696, 0.2], ['neck2', 'neck1', 0, 0.783, 0.297], ['neck3', 'neck2', 0, 0.9, 0.373], ['head', 'neck3', 0, 1.065, 0.455], ['jaw', 'head', 0, 0.935, 0.575], ['earL', 'head', 0.092, 1.055, 0.53], ['earR', 'head', -0.092, 1.055, 0.53],
  ['tail1', 'hips', 0, 0.77, -0.566], ['tail2', 'tail1', 0, 0.776, -0.64],
  ['hindL', 'hips', 0.134, 0.617, -0.499], ['kneeL', 'hindL', 0.134, 0.427, -0.44], ['hockL', 'kneeL', 0.134, 0.257, -0.563], ['hindR', 'hips', -0.134, 0.617, -0.499], ['kneeR', 'hindR', -0.134, 0.427, -0.44], ['hockR', 'kneeR', -0.134, 0.257, -0.563],
  ['foreL', 'chest', 0.136, 0.496, 0.251], ['wristL', 'foreL', 0.136, 0.228, 0.202], ['foreR', 'chest', -0.136, 0.496, 0.251], ['wristR', 'foreR', -0.136, 0.228, 0.202],
];
const V3 = new THREE.Vector3(), FRONT = new THREE.Vector3(0, 0.12, 1), NUMBER = Object.fromEntries(JOINTS.map(([n], i) => [n, i]));
/** Which of the scan's joints goes with which of ours. */
const GOES = [[/^(BackLowerLeg|FFB|IKBackLeg)L/, 'hockL'], [/^(BackLowerLeg|FFB|IKBackLeg)R/, 'hockR'], [/^BackUpperLegL/, 'kneeL'], [/^BackUpperLegR/, 'kneeR'], [/^BackLegL/, 'hindL'], [/^BackLegR/, 'hindR'], [/^(FrontLowerLeg|FF|IKFrontLeg)L/, 'wristL'], [/^(FrontLowerLeg|FF|IKFrontLeg)R/, 'wristR'], [/^FrontUpperLegL/, 'foreL'], [/^FrontUpperLegR/, 'foreR'], [/^Tail1/, 'tail1'], [/^Tail2/, 'tail2'], [/^(Torso2|Torso3|FrontShoulder)/, 'chest'], [/^Neck1/, 'neck1'], [/^Neck2/, 'neck2'], [/^Neck3/, 'neck3'], [/^Head/, 'head']];
/** The four feet: hip, bends, foot on the ground. The hind ones first. */
const LEGS = [
  { joints: ['hindL', 'kneeL', 'hockL'], foot: [0.134, 0, -0.55], late: 0, bend: [0.62, -1] }, { joints: ['foreL', 'wristL'], foot: [0.136, 0, 0.235], late: 0.25, bend: [-1] },
  { joints: ['hindR', 'kneeR', 'hockR'], foot: [-0.134, 0, -0.55], late: 0.5, bend: [0.62, -1] }, { joints: ['foreR', 'wristR'], foot: [-0.136, 0, 0.235], late: 0.75, bend: [-1] },
];

/* ---------------------------------------------------------------- the wool -- */

let block = null;
/** The locks as a block of numbers that repeats on every side: how the wool leans (three ways), and how high it stands. */
export function locks(N = 80, cells = 9) {
  if (block) return block;
  const high = new Float32Array(N * N * N), wrap = (v) => ((v % cells) + cells) % cells, own = new Float32Array(cells ** 3 * 5);
  for (let i = 0; i < cells ** 3; i += 1) { const x = i % cells, y = Math.floor(i / cells) % cells, z = Math.floor(i / cells / cells); for (let k = 0; k < 5; k += 1) own[i * 5 + k] = hash(x, y, z, k); }
  const wave = (x, y, z, f) => Math.sin(x * f + 1.7 * Math.sin(y * f * 0.8)) * Math.sin(y * f + 1.3 * Math.sin(z * f * 0.9)) * Math.sin(z * f + 1.5 * Math.sin(x * f * 0.7)), F = TAU / cells;
  for (let k = 0, at = 0; k < N; k += 1) for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, at += 1) {
    const X = (i / N) * cells, Y = (j / N) * cells, Z = (k / N) * cells, ix = Math.floor(X), iy = Math.floor(Y), iz = Math.floor(Z); let one = 9, two = 9, who = 0, dx = 0, dy = 0, dz = 0;
    for (let c = -1; c <= 1; c += 1) for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) {
      const n = (wrap(iz + c) * cells + wrap(iy + b)) * cells + wrap(ix + a), x = ix + a + 0.12 + 0.76 * own[n * 5] - X, y = iy + b + 0.12 + 0.76 * own[n * 5 + 1] - Y, z = iz + c + 0.12 + 0.76 * own[n * 5 + 2] - Z, d = x * x + y * y + z * z;
      if (d < one) { two = one; one = d; who = n; dx = x; dy = y; dz = z; } else if (d < two) two = d;
    }
    one = Math.sqrt(one); two = Math.sqrt(two);
    // A round lock, cut from its neighbours; in it the hair goes round, like the curl of a ringlet.
    const dome = Math.sqrt(Math.max(0, 1 - (one / 0.86) ** 2)), cut = smooth((two - one) / 0.42), a = own[who * 5 + 3] * TAU, turn = Math.atan2(dx * Math.cos(a) + dz * Math.sin(a), dy) + one * 9, curl = 0.5 + 0.5 * Math.sin(turn + one * 11);
    high[at] = clamp01(0.16 + (0.3 + 0.62 * dome) * (0.62 + 0.38 * cut) * (0.84 + 0.3 * own[who * 5 + 4]) - 0.17 * curl * smooth(one / 0.25) + 0.05 * wave(X, Y, Z, F * 9) + 0.06 * wave(Z, X, Y, F * 16));
  }
  const data = new Uint8Array(N * N * N * 4), get = (i, j, k) => high[(((k + N) % N) * N + ((j + N) % N)) * N + ((i + N) % N)];
  for (let k = 0, at = 0; k < N; k += 1) for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, at += 4) {
    data[at] = 255 * clamp01(0.5 + (get(i + 1, j, k) - get(i - 1, j, k)) * 1.6); data[at + 1] = 255 * clamp01(0.5 + (get(i, j + 1, k) - get(i, j - 1, k)) * 1.6); data[at + 2] = 255 * clamp01(0.5 + (get(i, j, k + 1) - get(i, j, k - 1)) * 1.6); data[at + 3] = 255 * get(i, j, k);
  }
  block = new THREE.Data3DTexture(data, N, N, N); block.format = THREE.RGBAFormat; block.type = THREE.UnsignedByteType; block.wrapS = block.wrapT = block.wrapR = THREE.RepeatWrapping; block.magFilter = THREE.LinearFilter; block.minFilter = THREE.LinearMipmapLinearFilter; block.generateMipmaps = true; block.needsUpdate = true;
  return block;
}

/**
 * Skin and wool, one material for each colour of sheep. `root`, `tip`, `sun`: the colours of the
 * wool deep down, at the tips, and where the sun has bleached it; `face` what the photo is multiplied with.
 */
export function coat({ map, black, root, tip, sun, face, fuzz }) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.86, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.FrontSide, envMapIntensity: 0.5, alphaToCoverage: true });
  const c = (v) => ({ value: new THREE.Color(v) }), u = m.userData.u = { locks: { value: locks() }, grown: { value: 1 }, black: { value: black ? 1 : 0 }, root: c(root), tip: c(tip), sunny: c(sun), face: c(face), fuzz: { value: fuzz } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lay; attribute float wool; uniform float grown; varying float vLay; varying float vWool; varying vec3 vSpot; varying mat3 vTurn; varying vec3 vOwn;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vLay = lay; vWool = wool; vSpot = position; vOwn = normal;
  // Wool is heavy: the longer it is the more it hangs.
  float out_ = wool * grown; transformed += normal * out_ * (0.012 + 0.036 * lay) - vec3(0.0, 0.012, 0.0) * out_ * lay * lay * (1.0 - abs(normal.y));`)
      .replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n#ifdef USE_SKINNING\n  vTurn = normalMatrix * mat3(skinMatrix);\n#else\n  vTurn = normalMatrix;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler3D; uniform sampler3D locks; uniform float grown; uniform float black; uniform vec3 root; uniform vec3 tip; uniform vec3 sunny; uniform vec3 face; uniform float fuzz; varying float vLay; varying float vWool; varying vec3 vSpot; varying mat3 vTurn; varying vec3 vOwn; float gHigh = 0.0; float gWool = 0.0; float gWet = 0.0;`)
      .replace('#include <map_fragment>', `vec3 photo = texture2D(map, vMapUv).rgb; float grey = dot(photo, vec3(0.3, 0.55, 0.15));
  vec4 one = texture(locks, vSpot * 5.6), two = texture(locks, vSpot.zxy * 13.1 + 0.31), hair = texture(locks, vSpot.yxz * 33.0 + 0.17); float slow = texture(locks, vSpot.yzx * 0.9 + 0.13).a;
  gHigh = one.a * 0.74 + two.a * 0.26; float fine = (hair.a - 0.5) * mix(0.25, 0.85, vLay), held = 1.0; gWool = smoothstep(0.02, 0.3, vWool);
  // The tips of the hairs end softly: each is only partly there (the samples of a pixel share it).
  if (vLay > 0.001) { float over = gHigh + fine - vLay * 0.84; held = clamp(over / max(fwidth(over) * 1.5, 0.09) + 0.5, 0.0, 1.0); if (held < 0.04 || vWool < 0.03 + 0.12 * two.b) discard; }
  // Deep down it is dark; the tips have been in the sun, most on the back.
  float up = vLay > 0.001 ? vLay : gHigh * 0.45, sunned = clamp(vOwn.y * 0.5 + 0.35 + 0.8 * (slow - 0.4), 0.0, 1.0);
  vec3 wool_ = mix(root, tip, smoothstep(0.0, 0.7, up)); wool_ = mix(wool_, sunny, smoothstep(0.4, 1.0, up + 0.25 * (hair.a - 0.5)) * mix(0.45, 1.0, sunned)) * (0.72 + 0.6 * slow) * (0.86 + 0.28 * two.a);
  vec3 skin_ = mix(photo * face, face * mix(0.35, 1.75, smoothstep(0.08, 0.62, grey)), black);
  if (vSpot.z < 0.5) skin_ = min(skin_, mix(vec3(1.0), face * 1.1, black)); skin_ = mix(skin_, vec3(0.2, 0.045, 0.045), black * step(0.765, vMapUv.x) * step(0.6, vSpot.z));
  diffuseColor.rgb *= mix(skin_, wool_, gWool); diffuseColor.a = held;
  // The nose of a healthy sheep is wet.
  gWet = smoothstep(0.735, 0.765, vSpot.z) * smoothstep(0.915, 0.93, vSpot.y) * smoothstep(0.3, 0.12, grey);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.82, 0.94, gWool), 0.3, gWet);')
      .replace('#include <normal_fragment_maps>', `{ vec3 lean = (one.rgb - 0.5) * 1.7 + (two.gbr - 0.5) * 0.7 + (hair.grb - 0.5) * 0.45; lean -= vOwn * dot(lean, vOwn); normal = normalize(normal - vTurn * lean * gWool * mix(0.6, 0.4, vLay) * faceDirection * faceDirection); }`)
      .replace('#include <opaque_fragment>', `{ // Light that comes from behind shines through the outer hairs.
  float turnedAway = pow(1.0 - clamp(dot(nonPerturbedNormal, geometryViewDir), 0.0, 1.0), 2.4); outgoingLight += fuzz * turnedAway * mix(0.12, 1.0, gWool) * (0.15 + 0.85 * up * up) * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + 0.02 * tip) * mix(vec3(1.0), vec3(1.25, 0.86, 0.6), black); }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'bhedbaada-coat';
  return m;
}

/* --------------------------------------------------------------- the shape -- */

/** Where the wool grows, 0 to 1. */
function woolAt(x, y, z, limb) {
  const edge = y > 1.06 ? 0.565 + (y - 1.06) * 0.85 : y > 0.93 ? 0.548 : 0.548 + (0.93 - y) * 0.9, head = z > 0.3 ? smooth((edge - z) / 0.05) : 1, ear = Math.abs(x) > 0.08 && y > 0.99 && y < 1.11 && z > 0.42 ? 1 - smooth((Math.abs(x) - 0.08) / 0.014) : 1;
  const low = z > -0.1 ? smooth((y - 0.31) / 0.13) : smooth((y - 0.38) / 0.12), leg = mix(1, low, clamp01(limb * 1.6)), top = z > 0.36 && y > 0.98 ? 0.72 : 1;
  return head * ear * leg * top * (y < 0.42 ? 0.8 : 1);
}

/** The scan in its first pose, in our measure and on our joints. Once for all sheep. */
export function read(scene) {
  let mesh = null; scene.traverse((o) => { if (o.isSkinnedMesh) mesh = o; }); scene.updateMatrixWorld(true);
  const g = mesh.geometry, n = g.getAttribute('position').count, v = new THREE.Vector3(), box = new THREE.Box3(), at = (i) => { mesh.getVertexPosition(i, v); return v.applyMatrix4(mesh.matrixWorld); }, all = (which) => { const list = new Float32Array(n * 3); mesh.morphTargetInfluences?.fill(0); if (which >= 0) mesh.morphTargetInfluences[which] = 1; for (let i = 0; i < n; i += 1) at(i).toArray(list, i * 3); mesh.morphTargetInfluences?.fill(0); return list; };
  const plain = all(-1), shut = all(1), lips = all(4); for (let i = 0; i < n; i += 1) box.expandByPoint(v.fromArray(plain, i * 3));
  const k = TALL / (box.max.y - box.min.y), y0 = box.min.y, x0 = (box.min.x + box.max.x) / 2, P = new Float32Array(n * 3), B = new Float32Array(n * 3), W = Array.from({ length: n }, () => new Float32Array(JOINTS.length)), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), bones = mesh.skeleton.bones.map((b) => { for (let o = b; o; o = o.parent) for (const [r, name] of GOES) if (r.test(o.name)) return NUMBER[name]; return NUMBER.hips; });
  const wool = new Float32Array(n), lean = g.getAttribute('normal');
  for (let i = 0; i < n; i += 1) {
    const X = (plain[i * 3] - x0) * k, Y = (plain[i * 3 + 1] - y0) * k, Z = plain[i * 3 + 2] * k, w = W[i];
    // Its lips lie on each other; the scan's are a little open. And the corners of its mouth go up a little: a kind face.
    if (Z > 0.6 && Z < 0.752 && Y > 0.855 && Y < 0.935) { const kind = 0.017 * smooth(1 - Math.abs(Z - 0.69) / 0.062) * smooth(Math.abs(X) / 0.022) * smooth(1 - Math.abs(Y - 0.898) / 0.036); lips[i * 3 + 1] += kind / k; }
    P.set([(lips[i * 3] - x0) * k, (lips[i * 3 + 1] - y0) * k, lips[i * 3 + 2] * k], i * 3); for (let q = 0; q < 3; q += 1) B[i * 3 + q] = (shut[i * 3 + q] - plain[i * 3 + q]) * k;
    for (let q = 0; q < 4; q += 1) w[bones[si.getComponent(i, q)]] += sw.getComponent(i, q);
    const take = (joint, much) => { if (much <= 0) return; for (let q = 0; q < w.length; q += 1) w[q] *= 1 - much; w[NUMBER[joint]] += much; };
    // In front, a corner belongs to the upper lip or to the lower one, wholly; behind, the cheek gives.
    if (Z > 0.6 && Y < 0.93) take('jaw', Z > 0.702 ? ((Y > 0.8998 && lean.getY(i) < 0.2) || (Z > 0.7585 && Y > 0.8945) ? 0 : 1) : smooth((Z - 0.6) / 0.09) * smooth((0.915 - Y) / 0.03));
    if (Y > 0.99 && Y < 1.12 && Z > 0.42) take(X > 0 ? 'earL' : 'earR', smooth((Math.abs(X) - 0.086) / 0.03));
    let limb = 0; for (const l of LEGS) l.joints.forEach((j) => { limb += w[NUMBER[j]]; }); wool[i] = woolAt(X, Y, Z, limb);
  }
  return { P, B, W, wool, uv: g.getAttribute('uv').array.slice(), index: Array.from(g.index.array), map: mesh.material.map };
}

/** Four triangles out of one, and all of it rounder (Loop's way). Corners that lie on each other stay together. Gives the finer shape and, for the coarse one, its rounded places. */
function finer(d) {
  const n = d.P.length / 3, key = new Map(), weld = new Int32Array(n), first = [];
  for (let i = 0; i < n; i += 1) { const k = [0, 1, 2].map((q) => Math.round(d.P[i * 3 + q] * 4000)).join(); if (!key.has(k)) { key.set(k, first.length); first.push(i); } weld[i] = key.get(k); }
  const N = first.length, pos = (i) => [0, 1, 2].map((q) => d.P[first[i] * 3 + q]), edges = new Map(), near = Array.from({ length: N }, () => new Set()), rim = Array.from({ length: N }, () => []);
  for (let t = 0; t < d.index.length; t += 3) for (let e = 0; e < 3; e += 1) { const a = weld[d.index[t + e]], b = weld[d.index[t + ((e + 1) % 3)]], c = weld[d.index[t + ((e + 2) % 3)]]; if (a === b) continue; const k = a < b ? a * N + b : b * N + a; if (!edges.has(k)) edges.set(k, { a, b, far: [] }); edges.get(k).far.push(c); near[a].add(b); near[b].add(a); }
  for (const { a, b, far } of edges.values()) if (far.length === 1) { rim[a].push(b); rim[b].push(a); }
  const add = (list) => { const o = [0, 0, 0]; for (const [p, w] of list) for (let q = 0; q < 3; q += 1) o[q] += p[q] * w; return o; };
  const even = Array.from({ length: N }, (_, i) => { if (rim[i].length === 2) return add([[pos(i), 0.75], ...rim[i].map((j) => [pos(j), 0.125])]); const m = near[i].size, b = m > 3 ? 3 / (8 * m) : 3 / 16; return rim[i].length || !m ? pos(i) : add([[pos(i), 1 - m * b], ...[...near[i]].map((j) => [pos(j), b])]); });
  for (const e of edges.values()) e.at = e.far.length === 2 ? add([[pos(e.a), 0.375], [pos(e.b), 0.375], [pos(e.far[0]), 0.125], [pos(e.far[1]), 0.125]]) : add([[pos(e.a), 0.5], [pos(e.b), 0.5]]);
  const out = { P: [], B: [], W: [], wool: [], uv: [], index: [] };
  for (let i = 0; i < n; i += 1) { out.P.push(...even[weld[i]]); out.B.push(...d.B.subarray(i * 3, i * 3 + 3)); out.W.push(d.W[i]); out.wool.push(d.wool[i]); out.uv.push(d.uv[i * 2], d.uv[i * 2 + 1]); }
  const mids = new Map(), mid = (i, j) => { const k = i < j ? i * n + j : j * n + i; if (mids.has(k)) return mids.get(k); const a = weld[i], b = weld[j], e = edges.get(a < b ? a * N + b : b * N + a), at = out.wool.length; out.P.push(...(e ? e.at : even[a])); for (let q = 0; q < 3; q += 1) out.B.push((d.B[i * 3 + q] + d.B[j * 3 + q]) / 2); out.W.push(d.W[i].map((w, q) => (w + d.W[j][q]) / 2)); out.wool.push((d.wool[i] + d.wool[j]) / 2); out.uv.push((d.uv[i * 2] + d.uv[j * 2]) / 2, (d.uv[i * 2 + 1] + d.uv[j * 2 + 1]) / 2); mids.set(k, at); return at; };
  const coarse = d.index.slice(); for (let t = 0; t < d.index.length; t += 3) { const [a, b, c] = d.index.slice(t, t + 3), p = mid(a, b), q = mid(b, c), r = mid(c, a); out.index.push(a, p, r, p, b, q, r, q, c, p, q, r); }
  return { fine: out, coarse };
}

/** Corners, how they lean (the same for corners that lie on each other), joints and wool as one geometry of these triangles. */
function shape(d, index, lays = null) {
  const used = new Map(), list = []; for (const i of index) if (!used.has(i)) { used.set(i, list.length); list.push(i); }
  const n = list.length, g = lays ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(), take = (from, size) => { const o = new Float32Array(n * size); list.forEach((i, j) => { for (let q = 0; q < size; q += 1) o[j * size + q] = from[i * size + q]; }); return new THREE.BufferAttribute(o, size); };
  g.setAttribute('position', take(d.P, 3)); g.setAttribute('normal', take(d.N, 3)); g.setAttribute('uv', take(d.uv, 2)); g.setAttribute('wool', take(d.wool, 1));
  const si = new Uint8Array(n * 4), sw = new Float32Array(n * 4); list.forEach((i, j) => { const best = [...d.W[i]].map((w, q) => [w, q]).sort((a, b) => b[0] - a[0]).slice(0, 4), sum = best.reduce((s, [w]) => s + w, 0) || 1; best.forEach(([w, q], o) => { si[j * 4 + o] = q; sw[j * 4 + o] = w / sum; }); });
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(index.map((i) => used.get(i)));
  if (lays) { g.setAttribute('lay', new THREE.InstancedBufferAttribute(Float32Array.from(lays), 1)); g.instanceCount = lays.length; } else { g.setAttribute('lay', new THREE.BufferAttribute(new Float32Array(n), 1)); }
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 1.3); return g;
}
/** How each corner leans, evened over corners that lie on each other. */
function leans(d) {
  const n = d.P.length / 3, sum = new Map(), key = (i) => [0, 1, 2].map((q) => Math.round(d.P[i * 3 + q] * 4000)).join(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), keys = Array.from({ length: n }, (_, i) => key(i));
  for (let t = 0; t < d.index.length; t += 3) { const [i, j, k] = [d.index[t], d.index[t + 1], d.index[t + 2]]; a.fromArray(d.P, i * 3); b.fromArray(d.P, j * 3).sub(a); c.fromArray(d.P, k * 3).sub(a); b.cross(c); for (const q of [i, j, k]) { const s = sum.get(keys[q]); if (s) s.add(b); else sum.set(keys[q], b.clone()); } }
  const N = new Float32Array(n * 3); for (let i = 0; i < n; i += 1) (sum.get(keys[i]) ?? a.set(0, 1, 0)).clone().normalize().toArray(N, i * 3); return N;
}

const BLACK = { black: true, root: '#030406', tip: '#080a10', sun: '#14171f', face: '#12141a', fuzz: 0.95 }, WHITE = { black: false, root: '#a08c70', tip: '#d9cbb2', sun: '#fff4dc', face: '#fffaf0', fuzz: 0.35 };

/** What all sheep share: shapes and coats. */
export class Herd {
  constructor(scene) {
    const d = read(scene); this.map = d.map; const { fine, coarse } = finer(d); fine.N = leans(fine); this.fine = fine;
    const woolly = (i) => fine.wool[i] > 0.02, tri = (index, keep) => { const o = []; for (let t = 0; t < index.length; t += 3) { const q = [index[t], index[t + 1], index[t + 2]]; if (keep(q)) o.push(...q); } return o; };
    // Fine where there is no wool, or where it is thin; coarse under the thick of it.
    this.whole = coarse; { const bare = (q) => q.some((i) => fine.wool[i] < 0.5), face = (q) => q.every((i) => fine.P[i * 3 + 2] > 0.4 && fine.P[i * 3 + 1] > 0.75), at = (i) => i, o = []; for (let t = 0; t < coarse.length; t += 3) { const f = fine.index.slice(t * 4, t * 4 + 12), c = [coarse[t], coarse[t + 1], coarse[t + 2]]; if (face(c.map(at))) { for (let n = 0; n < 12; n += 3) if (bare(f.slice(n, n + 3))) o.push(...f.slice(n, n + 3)); } else if (c.some((i) => fine.wool[i] < 0.03)) o.push(...c); } this.skin = o.filter((_, q) => { const t = q - (q % 3), c = [0, 1, 2].map((e) => (fine.P[o[t] * 3 + e] + fine.P[o[t + 1] * 3 + e] + fine.P[o[t + 2] * 3 + e]) / 3); return !(Math.abs(c[0]) < 0.085 && c[1] > 0.33 && c[1] < 0.66 && c[2] > 0 && c[2] < 0.42); }); } this.plain = tri(coarse, (q) => q.some((i) => fine.wool[i] < 0.03)); this.under = tri(coarse, (q) => q.some(woolly)); this.made = [];
    this.coats = {};
    // For the shadow alone: corners that are near each other become one.
    { const seen = new Map(), first = [], to = new Int32Array(fine.wool.length).fill(-1), index = []; for (const i of coarse) { if (to[i] >= 0) continue; const x = fine.P[i * 3], y = fine.P[i * 3 + 1], z = fine.P[i * 3 + 2], c = y > 0.5 ? [0.1, 0.1, 0.1] : [0.036, 0.13, 0.04], k = [Math.round(x / c[0]), Math.round(y / c[1]), Math.round(z / c[2])].join(); if (!seen.has(k)) { seen.set(k, i); first.push(i); } to[i] = seen.get(k); } for (let t = 0; t < coarse.length; t += 3) { const [a, b, c] = [to[coarse[t]], to[coarse[t + 1]], to[coarse[t + 2]]]; if (a !== b && b !== c && c !== a) index.push(a, b, c); } this.low = shape(fine, index); }
  }
  /** For sheep that stay further off: the body and legs of fewer triangles, the face nearly whole. */
  easy(list) { return clustered(new THREE.BufferAttribute(Float32Array.from(this.fine.P), 3), list, (x, y, z) => (y > 0.8 && z > 0.42 ? [0.02, 0.02, 0.02] : y > 0.5 ? [0.05, 0.05, 0.05] : [0.03, 0.06, 0.03])); }
  /** The black one further off: its face with every second corner. */
  easyFace(list) { return clustered(new THREE.BufferAttribute(Float32Array.from(this.fine.P), 3), list, (x, y, z) => (y > 0.8 && z > 0.42 ? [0.012, 0.012, 0.012] : [0.022, 0.03, 0.022])); }
  coat(kind) { return (this.coats[kind] ??= coat({ map: this.map, ...(kind === 'black' ? BLACK : WHITE) })); }
  /** The two meshes of one sheep: its skin, and its wool in `layers` lays. */
  shapes(layers) { this.sets ??= new Map(); if (!this.sets.has(layers)) this.sets.set(layers, [shape(this.fine, layers > 6 ? this.skin : layers > 4 ? this.calmer ??= this.easyFace(this.skin) : (this.calm ??= this.easy(this.plain))), shape(this.fine, layers > 4 ? this.under : (this.rough ??= clustered(new THREE.BufferAttribute(Float32Array.from(this.fine.P), 3), this.under, () => [0.062, 0.062, 0.062])), Array.from({ length: layers }, (_, i) => 1 - i / Math.max(1, layers - 1)))]); return this.sets.get(layers); }
  remove() { this.low.dispose(); this.hull?.geometry.dispose(); this.hull?.material.dispose(); if (this.eyeParts) { const e = this.eyeParts; e.ball.dispose(); e.lid.dispose(); e.stuff.map.dispose(); e.stuff.dispose(); e.skin.dispose(); } for (const s of this.sets?.values() ?? []) s.forEach((g) => g.dispose()); for (const m of Object.values(this.coats)) m.dispose(); this.map.dispose(); block?.dispose(); block = null; }
}

/* ---------------------------------------------------------------- one sheep -- */

/** A sheep's eye: big, dark and brown, the pupil lying, wet, with a window of light in it. */
const eyePicture = () => picture(256, (x, y) => {
  // The front of the ball is the middle of the picture.
  const r = Math.hypot(x, y), a = Math.atan2(y, x), pupil = 1 - smooth((Math.hypot(x / 0.52, y / 0.42) - 0.86) / 0.26), iris = 1 - smooth((r - 0.78) / 0.08), ray = 0.5 + 0.5 * Math.sin(a * 34 + 5 * Math.sin(a * 5)), low = smooth((-y + 0.15) / 0.6), rim = smooth((r - 0.6) / 0.22);
  let c = [mix(0.12, 0.4, low) * (0.86 + 0.14 * ray), mix(0.055, 0.2, low) * (0.86 + 0.14 * ray), mix(0.02, 0.06, low)]; c = c.map((v) => v * (1 - 0.72 * rim)); c = c.map((v, i) => mix([0.055, 0.035, 0.03][i], v, iris)); c = c.map((v) => mix(v, 0.012, pupil));
  const spot = (X, Y, R, s) => s * (1 - smooth((Math.hypot(x - X, y - Y) / R - 0.6) / 0.4)); const g = spot(-0.17, 0.24, 0.17, 1); return [...c.map((v) => mix(v, 1, g)), 1];
});

export class Sheep {
  /** `kind` black or white; `size` times its own height of 1.15; `layers` how many lays of wool; `face`: eyes and a mouth that move. */
  constructor(herd, { kind = 'white', size = 1, layers = 4, face = true, young = 0, casts = true } = {}) {
    // A lamb: long legs, a round big head, a slim body.
    this.young = young; this.leggy = 1 + 0.24 * young;
    this.herd = herd; this.size = size; const group = this.group = new THREE.Group(), inner = this.inner = new THREE.Group(); group.add(inner); inner.scale.setScalar(size);
    this.bones = {}; const list = JOINTS.map(([name, on, x, y, z]) => { const b = new THREE.Bone(), p = on ? JOINTS[NUMBER[on]] : [0, 0, 0, 0, 0]; b.position.set(x - p[2], y - p[3], z - p[4]); b.userData.home = b.position.clone(); (on ? this.bones[on] : inner).add(b); this.bones[name] = b; return b; });
    inner.updateMatrixWorld(true); const home = new THREE.Matrix4().copy(inner.matrixWorld).invert(), skeleton = this.skeleton = new THREE.Skeleton(list, list.map((b) => new THREE.Matrix4().multiplyMatrices(home, b.matrixWorld).invert())), stuff = herd.coat(kind).clone(); stuff.onBeforeCompile = herd.coat(kind).onBeforeCompile; stuff.customProgramCacheKey = herd.coat(kind).customProgramCacheKey;
    // Each its own length of wool: the coat is the same, its numbers are its own.
    const u = herd.coat(kind).userData.u, own = this.own = { ...u, grown: { value: 1 }, tip: { value: u.tip.value.clone() }, sunny: { value: u.sunny.value.clone() } }, make = stuff.onBeforeCompile; stuff.onBeforeCompile = (s, r) => { make(s, r); Object.assign(s.uniforms, own); }; this.stuff = stuff;
    this.meshes = herd.shapes(layers).map((g, i) => { const m = new THREE.SkinnedMesh(g, stuff); m.frustumCulled = false; m.userData.castShadow = false; m.userData.receiveShadow = m.receiveShadow = true; m.renderOrder = 0; inner.add(m); m.updateMatrixWorld(true); m.bind(skeleton, new THREE.Matrix4()); return m; });
    // Its shadow: the coarse shape alone, once; the eye never draws it.
    { const g = this.shade = herd.low.clone(), m = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.DoubleSide })); m.frustumCulled = false; m.userData.castShadow = m.castShadow = casts; m.userData.receiveShadow = false; if (!casts) m.visible = false; g.setDrawRange(0, 0); m.onBeforeShadow = () => g.setDrawRange(0, Infinity); m.onAfterShadow = () => g.setDrawRange(0, 0); inner.add(m); m.updateMatrixWorld(true); m.bind(skeleton, new THREE.Matrix4()); }
    this.feet = LEGS.map(({ foot }) => ({ x: foot[0], y: 0, z: foot[2], tip: 0 })); this.legs = LEGS.map((l) => this.measure(l));
    if (face) { if (kind === 'black') this.face(); else this.plainFace(); }
    this.rest(0);
  }

  /** Fewer lays of wool while it stands further off. */
  lays(n, close = true) { const [skin, wool] = this.meshes, g = this.herd.shapes(n)[1], h = this.herd.shapes(close ? 8 : 6)[0]; if (wool.geometry !== g) wool.geometry = g; if (skin.geometry !== h) skin.geometry = h; }

  /* -- its face -- */
  face() {
    const R = 0.0278, map = eyePicture(), b = this.bones, skin = '#322d30';
    this.eyes = [1, -1].map((s) => {
      const g = new THREE.Group(), ball = new THREE.Group(), geo = new THREE.SphereGeometry(R, 14, 9), p = geo.getAttribute('position'), uv = geo.getAttribute('uv'); g.position.set(s * 0.0705, 1.0285 - 1.065, 0.6115 - 0.455); b.head.add(g);
      // The picture lies on the front half, seen straight.
      for (let i = 0; i < p.count; i += 1) uv.setXY(i, 0.5 + (p.getX(i) / R) * 0.5, 0.5 + (p.getY(i) / R) * 0.5);
      const eye = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.3, roughness: 0.08, metalness: 0, envMapIntensity: 1.2 })); eye.userData.castShadow = false; eye.userData.receiveShadow = false; ball.add(eye); g.add(ball); g.rotation.set(-0.06, s * 0.93, 0, 'YXZ');
      const lid = (up) => { const h = new THREE.Group(), r = R * 1.1, parts = as('cloth', { geometry: new THREE.SphereGeometry(r, 14, 5, 0, TAU, 0, Math.PI / 2), color: skin, shade: [1, 1] }, { geometry: new THREE.TorusGeometry(r * 0.985, 0.0016, 4, 18), matrix: place(0, 0, 0, { rx: Math.PI / 2 }), color: '#231713' }); if (up) for (let i = 0; i < 13; i += 1) { const a = mix(0.45, Math.PI - 0.45, i / 12); parts.push(...as('satin', { geometry: new THREE.ConeGeometry(0.0009, 0.012, 4).translate(0, 0.006, 0).rotateX(0.95), matrix: place(Math.cos(a) * r, 0, Math.sin(a) * r, { ry: Math.PI / 2 - a }), color: '#0c0706' })); } const m = made(parts, { casts: false, takes: true }); if (!up) m.rotation.z = Math.PI; h.add(m); g.add(h); return h; };
      return { g, ball, up: lid(true), low: lid(false), s };
    });
    // The tongue; the lining of the mouth is the scan's own, coloured in the coat.
    const inJaw = made([...as('lip', { geometry: new THREE.SphereGeometry(1, 10, 7), matrix: place(0, 0.893 - 0.935, 0.71 - 0.575, { sx: 0.0195, sy: 0.0085, sz: 0.046 }), color: '#d9777b' })], { casts: false }); b.jaw.add(inJaw); this.mouth = [inJaw];
  }
  /** The others' eyes: the same dark wet ball and one lid, simpler. */
  plainFace() {
    const R = 0.0262, s0 = (this.herd.eyeParts ??= { ball: new THREE.SphereGeometry(R, 12, 8), stuff: new THREE.MeshStandardMaterial({ map: eyePicture(), roughness: 0.1, metalness: 0 }), lid: new THREE.SphereGeometry(R * 1.09, 12, 4, 0, TAU, 0, Math.PI / 2), skin: new THREE.MeshLambertMaterial({ color: '#c2a68a', side: THREE.DoubleSide }), done: false }); if (!s0.done) { s0.done = true; const p = s0.ball.getAttribute('position'), uv = s0.ball.getAttribute('uv'); for (let i = 0; i < p.count; i += 1) uv.setXY(i, 0.5 + (p.getX(i) / R) * 0.5, 0.5 + (p.getY(i) / R) * 0.5); }
    this.eyes = [1, -1].map((s) => { const g = new THREE.Group(), ball = new THREE.Mesh(s0.ball, s0.stuff), h = new THREE.Group(), lid = new THREE.Mesh(s0.lid, s0.skin); for (const m of [ball, lid]) m.userData.castShadow = m.userData.receiveShadow = false; h.add(lid); g.add(ball, h); g.position.set(s * 0.0705, 1.0285 - 1.065, 0.6115 - 0.455); g.rotation.set(-0.06, s * 0.93, 0, 'YXZ'); this.bones.head.add(g); return { g, ball, up: h, low: null, s }; }); this.mouth = [];
  }
  /**
   * One place on the outside of the wool: from the middle (0, y, z) outwards, `a` round it (0 is the front), in a ring that
   * lies `lean`. { p, n: how the wool looks there, grow: how it goes out as the wool grows, W: which bones carry it }.
   */
  spot(y, z, lean, a) {
    const { P, N, wool, W, index } = this.herd.fine, out = new THREE.Vector3(Math.sin(a), -Math.cos(a) * Math.sin(lean), Math.cos(a) * Math.cos(lean));
    this.herd.hull ??= (() => { const g = new THREE.BufferGeometry(), at = new Float32Array(P.length); for (let i = 0; i < at.length; i += 1) at[i] = P[i] + N[i] * wool[Math.floor(i / 3)] * 0.032; g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setIndex(index); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); })();
    const ray = new THREE.Raycaster(new THREE.Vector3(0, y, z).addScaledVector(out, 0.42), out.clone().negate(), 0, 0.42), hit = ray.intersectObject(this.herd.hull)[0], p = hit.point.clone(), { a: i, b: j, c: k } = hit.face, v = [i, j, k].map((q) => new THREE.Vector3().fromBufferAttribute(this.herd.hull.geometry.getAttribute('position'), q)), bary = THREE.Triangle.getBarycoord(p, ...v, new THREE.Vector3()), w = [bary.x, bary.y, bary.z], n = new THREE.Vector3(), grow = new THREE.Vector3(), M = new Float32Array(JOINTS.length);
    [i, j, k].forEach((q, e) => { V3.fromArray(N, q * 3); n.addScaledVector(V3, w[e]); grow.addScaledVector(V3, w[e] * wool[q] * 0.045); W[q].forEach((x, o) => { M[o] += x * w[e]; }); }); return { p, n: n.normalize(), grow, W: M };
  }
  /** A ring of such places, evened: a cord lies over the dips of the wool. */
  ring(y, z, lean, steps = 48) {
    const raw = Array.from({ length: steps }, (_, q) => this.spot(y, z, lean, (q / steps) * TAU)); return raw.map((s, q) => { const o = { p: new THREE.Vector3(), n: new THREE.Vector3(), grow: new THREE.Vector3(), W: new Float32Array(JOINTS.length) }; let sum = 0; for (let d = -2; d <= 2; d += 1) { const r = raw[(q + d + steps) % steps], e = Math.exp((-d * d) / 2.4); sum += e; o.p.addScaledVector(r.p, e); o.n.addScaledVector(r.n, e); o.grow.addScaledVector(r.grow, e); r.W.forEach((x, k) => { o.W[k] += x * e; }); } o.p.divideScalar(sum); o.grow.divideScalar(sum); o.n.normalize(); o.W = o.W.map((x) => x / sum); return o; });
  }
  /** Something made round the ring is worn: it bends with the neck and comes closer when the wool is short. */
  wear(made_, ring) {
    const g = made_.geometry, p = g.getAttribute('position'), n = p.count, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), grow = new Float32Array(n * 3), best = ring.map((r) => [...r.W].map((w, q) => [w, q]).sort((a, b) => b[0] - a[0]).slice(0, 4));
    for (let i = 0; i < n; i += 1) { V3.fromBufferAttribute(p, i); let near = 0, d = 9; ring.forEach((r, q) => { const e = r.p.distanceToSquared(V3); if (e < d) { d = e; near = q; } }); const sum = best[near].reduce((s, [w]) => s + w, 0); best[near].forEach(([w, q], o) => { si[i * 4 + o] = q; sw[i * 4 + o] = w / sum; }); ring[near].grow.toArray(grow, i * 3); }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.morphAttributes.position = [new THREE.BufferAttribute(grow, 3)]; g.morphTargetsRelative = true;
    const m = new THREE.SkinnedMesh(g, made_.material); m.frustumCulled = false; m.userData = { ...made_.userData, castShadow: false }; m.receiveShadow = true; this.inner.add(m); m.bind(this.skeleton, new THREE.Matrix4()); (this.worn ??= []).push(m); return m;
  }
  /** Where such a place is now, as the sheep itself sees it: puts `o` there, `off` metres out of the wool, its back to it. */
  put(o, s, off = 0, roll = 0, front = 0) {
    const M = this.pose ??= new THREE.Matrix4(), B = this.poseOf ??= new THREE.Matrix4(), e = M.elements; e.fill(0); s.W.forEach((w, q) => { if (w < 0.004) return; B.multiplyMatrices(this.skeleton.bones[q].matrixWorld, this.skeleton.boneInverses[q]); for (let k = 0; k < 16; k += 1) e[k] += w * B.elements[k]; }); const all = e[15]; for (let k = 0; k < 16; k += 1) e[k] /= all; M.premultiply(B.copy(this.inner.matrixWorld).invert());
    const z = V3.copy(s.n).transformDirection(M).clone().lerp(FRONT, front).normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); o.position.copy(s.p).addScaledVector(s.grow, this.own.grown.value - 1).applyMatrix4(M).addScaledVector(z, off); o.quaternion.setFromRotationMatrix(B.makeBasis(x, y, z)); if (roll) o.rotateZ(roll);
  }
  /** What it wears takes its place: when all joints have theirs. */
  dress() { for (const m of this.worn ?? []) m.morphTargetInfluences[0] = this.own.grown.value - 1; if (this.hang) { this.put(this.hang, this.hangs, 0.02); this.hang.rotateX(0.12); this.hang.rotateZ(this.sway ?? 0); } }
  /** The place on its breast where a hand goes into the wool: [x, y, z, and which way the wool looks there], as the chest sees it. */
  breast(a = -0.48) { const { p } = this.spot(0.76, 0.33, 0, a), h = this.bones.hips.userData.home, c = this.bones.chest.userData.home; return { at: p.clone().sub(h).sub(c), out: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)) }; }
  /** Round its neck, half in the wool: a red cord and a small brass bell. */
  bell() {
    const ring = this.ring(0.885, 0.44, 0.62), curve = new THREE.CatmullRomCurve3(ring.map((r) => r.p.clone().addScaledVector(r.n, 0.0085)), true); this.cord = this.wear(made(as('cloth', { geometry: new THREE.TubeGeometry(curve, 48, 0.0112, 5, true), color: '#b3211c', shade: [0.8, 1.05] }), { casts: false }), ring);
    const h = this.hang = new THREE.Group(); this.hangs = ring[0]; this.inner.add(h);
    h.add(made([...as('brass', { geometry: turned([[0.001, 0], [0.012, -0.001], [0.02, -0.007], [0.0245, -0.018], [0.0265, -0.034], [0.031, -0.047], [0.0345, -0.053], [0.034, -0.056], [0.03, -0.054], [0.026, -0.045]], { across: 14, rows: 9 }), color: '#d9a63c' }, { geometry: new THREE.TorusGeometry(0.008, 0.0026, 5, 10), matrix: place(0, 0.006, 0), color: '#d9a63c' }, { geometry: new THREE.SphereGeometry(0.0085, 8, 5), matrix: place(0, -0.058, 0), color: '#a87a28' })], { casts: false }));
  }

  /* -- how it stands -- */
  measure({ joints, foot }) { const p = [...joints.map((j) => JOINTS[NUMBER[j]].slice(3)), [foot[1] + 0.02, foot[2]]], seg = p.slice(1).map((q, i) => ({ l: Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), a: Math.atan2(q[1] - p[i][1], -(q[0] - p[i][0])) })); seg.forEach((s) => { s.l *= this.leggy; }); return seg; }
  rest(clock) {
    const b = this.bones; for (const j of Object.values(b)) { j.rotation.set(0, 0, 0); j.position.copy(j.userData.home); }
    this.feet.forEach((f, i) => { const { foot } = LEGS[i]; f.x = foot[0]; f.y = 0; f.z = foot[2]; f.tip = 0; });
    this.now = { jaw: 0, lids: 0, joy: 0, gx: 0, gy: 0, wide: 0 }; this.clock = clock; const o = Math.sin(clock * 1.9); b.chest.scale.setScalar(1); b.chest.position.y += 0.0025 * o; b.neck1.rotation.x += 0.012 * o; b.tail1.rotation.x = -0.55; b.tail1.rotation.z = 0; this.inner.position.set(0, 0, 0); this.inner.rotation.set(0, 0, 0);
    if (this.young) { const y = this.young; b.head.scale.setScalar(1 + 0.32 * y); b.hips.scale.set(1 - 0.14 * y, 1 - 0.08 * y, 1 - 0.12 * y); b.hips.position.y += 0.115 * y; for (const { joints: [top] } of LEGS) b[top].scale.setScalar(this.leggy); }
  }
  /** The head goes round and up: the neck takes most of it. In the sheep's own directions, radians. */
  turn(yaw, pitch = 0, roll = 0) { const b = this.bones; [['neck1', 0.22, 0.2], ['neck2', 0.24, 0.2], ['neck3', 0.24, 0.2], ['head', 0.3, 0.4]].forEach(([n, y, p]) => { b[n].rotation.y += yaw * y; b[n].rotation.x -= pitch * p; }); b.head.rotation.z += roll; }
  /** Down to the grass, 0 to 1. */
  graze(k) { if (k <= 0) return; const b = this.bones; b.chest.rotation.x += 0.1 * k; b.neck1.rotation.x += 0.92 * k; b.neck2.rotation.x += 0.5 * k; b.neck3.rotation.x += 0.24 * k; b.head.rotation.x += 0.1 * k - 0.25 * Math.sin(Math.PI * k); }
  /**
   * Walking: `gone` metres so far, `much` how much of a walk it is (0 stands). A foot that is down stays
   * where it is; `trot` lifts them higher and in crossed pairs.
   */
  walk(gone, much = 1, trot = 0) {
    if (much <= 0.001) return; const far = gone / this.size, S = mix(0.52, 0.66, trot), down = mix(0.64, 0.5, trot), b = this.bones;
    this.feet.forEach((f, i) => { const late = mix(LEGS[i].late, [0, 0.5, 0.5, 0][i], trot), p = (((far / S + late) % 1) + 1) % 1; if (p < down) f.z += much * S * (down / 2 - p); else { const k = (p - down) / (1 - down); f.z += much * S * mix(-down / 2, down / 2, smooth(k)); f.y += much * mix(0.055, 0.11, trot) * Math.sin(Math.PI * k) ** 1.2; f.tip = much * 0.5 * Math.sin(Math.PI * k); } });
    const w = (far / S) * TAU; b.hips.position.y += much * mix(0.006, 0.02, trot) * Math.sin(w * 2); b.hips.rotation.z += much * 0.022 * Math.sin(w); b.neck1.rotation.x += much * mix(0.03, 0.045, trot) * Math.sin(w * 2 + 1); b.head.rotation.x -= much * 0.02 * Math.sin(w * 2 + 1); b.tail1.rotation.y += much * 0.25 * Math.sin(w * 2); if (this.hang) this.swing = much * 0.3 * Math.sin(w * 2);
  }
  /** Off the ground, all four: `k` 0 to 1 through the jump. */
  hop(k, high = 0.16) { if (k <= 0 || k >= 1) return; const h = 4 * k * (1 - k); this.inner.position.y += high * h; this.inner.rotation.x -= 0.16 * Math.cos(k * Math.PI) * h ** 0.5; this.feet.forEach((f, i) => { f.y += 0.07 * h; f.z += (i % 2 ? 0.05 : -0.06) * h; f.tip = 0.4 * h; }); }
  /** It shakes: a wave from the head to the tail and back. */
  shake(t, much) { if (much <= 0) return; const b = this.bones, s = (o) => Math.sin(t * 34 - o) * much; b.head.rotation.z += 0.32 * s(0); b.neck2.rotation.z += 0.12 * s(0.5); b.chest.rotation.z += 0.075 * s(1.4); b.hips.rotation.z += 0.04 * s(2.4); b.earL.rotation.z += 0.9 * s(0.8); b.earR.rotation.z += 0.9 * s(0.8); b.tail1.rotation.y += 0.7 * s(3); }
  ears(l, r = l, back = 0) { this.bones.earL.rotation.z += l; this.bones.earR.rotation.z -= r; this.bones.earL.rotation.y -= back; this.bones.earR.rotation.y += back; }

  /** All of it takes its place. */
  settle() {
    const { bones: b, now } = this, hips = this.settled ??= { q: new THREE.Quaternion(), v: new THREE.Vector3(), m: new THREE.Matrix4() };
    this.inner.updateMatrixWorld(true);
    LEGS.forEach((L, i) => {
      // The foot's place, seen from the joint the leg hangs on (which has turned with the body).
      const f = this.feet[i], top = b[L.joints[0]], from = top.parent, segs = this.legs[i]; hips.v.set(f.x, f.y + 0.02, f.z); hips.m.copy(this.inner.matrixWorld).premultiply(hips.m.copy(from.matrixWorld).invert()); hips.m.copy(from.matrixWorld).invert().multiply(this.inner.matrixWorld); hips.v.applyMatrix4(hips.m).sub(top.position);
      const dy = -hips.v.y, dz = hips.v.z, far = Math.hypot(dy, dz), end = (k) => { let y = 0, z = 0; segs.forEach((s, q) => { const a = s.a + (q ? L.bend.slice(0, q).reduce((sum, v) => sum + v, 0) * k * -1 : 0); y += s.l * Math.cos(a); z += s.l * Math.sin(a); }); return [y, z]; };
      let lo = -0.35, hi = 1.7; for (let n = 0; n < 14; n += 1) { const m = (lo + hi) / 2, [y, z] = end(m); if (Math.hypot(y, z) > far) lo = m; else hi = m; } const [y, z] = end(hi), a = Math.atan2(dz, dy) - Math.atan2(z, y);
      top.rotation.x = -a; top.rotation.z += clamp(Math.atan2(hips.v.x, dy), -0.4, 0.4); L.joints.slice(1).forEach((j, q) => { b[j].rotation.x = L.bend[q] * hi; });
    });
    if (this.eyes) {
      const beat = this.clock % 4.3, blink = beat < 0.1 ? smooth(beat / 0.1) : beat < 0.3 ? 1 - smooth((beat - 0.13) / 0.17) : 0, shut = Math.max(now.lids, blink * (1 - now.wide));
      for (const e of this.eyes) { e.ball.rotation.set(-now.gy * 0.35, now.gx * 0.4, 0, 'YXZ'); e.up.rotation.x = mix(mix(-0.68, -1.0, now.wide), 0.3, shut); if (e.low) e.low.rotation.x = mix(mix(0.98, 0.62, now.joy), 0.3, shut); e.up.rotation.z = -e.s * 0.1; }
      b.jaw.rotation.x = 0.3 * now.jaw; for (const m of this.mouth) m.visible = now.jaw > 0.02;
    }
    this.sway = this.swing ?? 0; this.swing = 0;
  }
  remove() { this.skeleton.dispose(); this.stuff.dispose(); this.shade.dispose(); }
}
