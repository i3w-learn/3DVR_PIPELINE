/**
 * The mouse of Hickory Dickory Dock: a real little house mouse with a coat of fur, and the star of the lesson.
 *
 * SHAPE. It is not a scan: the mice of the library have square faces and dead eyes. The body is a sum of soft
 * round pieces (`PIECES`), each on its own bone; where the sum is zero lies the skin (`skin`), and a net is laid over it. So it
 * is round everywhere, and every corner knows which bones carry it. The ears and the tail are laid on as nets of their own.
 *
 * FUR. The net is drawn many times, each time a little further out (`lay`), and each time only where a hair is that long.
 * The hairs lie the way they are combed (`comb`): back from the nose, down the back. The ears are thin: light shines through.
 *
 * BONES. Everything is measured with the mouse sitting up: y runs along its back to the head, z is its belly. Running, the
 * same body is tipped forward. The feet and hands are given places, and the legs find their bends by themselves.
 *
 * WHERE IT IS (`Trail`): a list of runs, leaps and climbs on the film's own clock, on the floor or up a wall. The tail remembers
 * where its owner was a moment ago and follows. Nothing is remembered from frame to frame: every moment can be asked for by itself.
 */
import { as, finished as made, fuse, turned } from './finish-kit.js';
import { place } from './terrain.js';
import { clustered, lighter } from './bhedbaada-light.js';

const TAU = Math.PI * 2, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const hash = (x, y, z, k) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + k * 53.3) * 43758.5453; return n - Math.floor(n); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(1, 0, 0);

/* ------------------------------------------------------------ the bones -- */

/** In the first pose the head looks half up: half way between sitting up and running. */
const TILT = Math.PI / 4, HEAD = [0, 0.15, 0.008];
const JOINTS = [
  ['hips', null, 0, 0, 0], ['spine', 'hips', 0, 0.05, 0], ['chest', 'spine', 0, 0.098, 0], ['neck', 'chest', 0, 0.132, 0.003], ['head', 'neck', ...HEAD], ['earL', 'head', 0, 0, 0], ['earR', 'head', 0, 0, 0],
  ['armL', 'chest', 0.033, 0.104, 0.017], ['elbowL', 'armL', 0.066, 0.08, 0.036], ['handL', 'elbowL', 0.096, 0.07, 0.064], ['armR', 'chest', -0.033, 0.104, 0.017], ['elbowR', 'armR', -0.066, 0.08, 0.036], ['handR', 'elbowR', -0.096, 0.07, 0.064],
  ['legL', 'hips', 0.036, -0.004, 0.004], ['kneeL', 'legL', 0.066, -0.012, 0.05], ['footL', 'kneeL', 0.07, -0.056, 0.03], ['legR', 'hips', -0.036, -0.004, 0.004], ['kneeR', 'legR', -0.066, -0.012, 0.05], ['footR', 'kneeR', -0.07, -0.056, 0.03],
];
const TAIL = { n: 11, seg: 0.026, from: [0, -0.036, -0.044] };
for (let i = 0; i < TAIL.n; i += 1) JOINTS.push([`tail${i}`, 'rig', TAIL.from[0], TAIL.from[1], TAIL.from[2] - i * TAIL.seg]);
const NUMBER = Object.fromEntries(JOINTS.map(([n], i) => [n, i])), SPOT = Object.fromEntries(JOINTS.map(([n, , x, y, z]) => [n, [x, y, z]]));
/** From the head's own directions (z its face, y its crown) into the body's, and back. */
const ct = Math.cos(TILT), st = Math.sin(TILT), ofHead = ([x, y, z]) => [HEAD[0] + x, HEAD[1] + y * ct + z * st, HEAD[2] - y * st + z * ct];
const inHead = (x, y, z) => { const b = y - HEAD[1], c = z - HEAD[2]; return [x, b * ct - c * st, b * st + c * ct]; };
/** Where the ears grow, as the head sees it. */
const EAR = { x: 0.031, y: 0.062, z: -0.002 };
{ const [, y, z] = ofHead([0, EAR.y, EAR.z]); for (const [n, s] of [['earL', 1], ['earR', -1]]) { SPOT[n] = [s * EAR.x, y, z]; const j = JOINTS[NUMBER[n]]; [j[2], j[3], j[4]] = SPOT[n]; } }

/* ------------------------------------------------------------ the shape -- */

/** Soft pieces: an egg { bone, at, r: [three radii] } or a rounded cone { bone, a, b, ra, rb }; `k` how softly it joins. Those of the head as the head sees them. */
const H = (p) => ({ ...p, head: true, ...(p.at ? {} : { a: ofHead(p.a), b: ofHead(p.b) }) });
const PIECES = [
  { bone: 'hips', at: [0, -0.004, -0.002], r: [0.061, 0.056, 0.057], k: 0.03 }, { bone: 'spine', at: [0, 0.046, 0.001], r: [0.053, 0.052, 0.052], k: 0.03 }, { bone: 'chest', at: [0, 0.095, 0.001], r: [0.041, 0.045, 0.041], k: 0.03 }, { bone: 'neck', at: [0, 0.134, 0.003], r: [0.034, 0.03, 0.034], k: 0.025 },
  H({ bone: 'head', at: [0, 0.03, 0.006], r: [0.047, 0.043, 0.046], k: 0.02 }), H({ bone: 'head', at: [0.021, 0.016, 0.03], r: [0.028, 0.026, 0.03], k: 0.02 }), H({ bone: 'head', at: [-0.021, 0.016, 0.03], r: [0.028, 0.026, 0.03], k: 0.02 }),
  H({ bone: 'head', a: [0, 0.018, 0.034], b: [0, 0.0135, 0.077], ra: 0.029, rb: 0.0125, k: 0.022 }),
  // The two soft cushions the whiskers grow from, and the chin.
  H({ bone: 'head', at: [0.0095, 0.0085, 0.07], r: [0.0125, 0.0105, 0.0135], k: 0.009 }), H({ bone: 'head', at: [-0.0095, 0.0085, 0.07], r: [0.0125, 0.0105, 0.0135], k: 0.009 }), H({ bone: 'head', at: [0, 0.0005, 0.06], r: [0.011, 0.008, 0.016], k: 0.01 }),
  ...['L', 'R'].flatMap((n) => [
    { bone: `arm${n}`, a: SPOT[`arm${n}`], b: SPOT[`elbow${n}`], ra: 0.0185, rb: 0.0125, k: 0.016 }, { bone: `elbow${n}`, a: SPOT[`elbow${n}`], b: SPOT[`hand${n}`], ra: 0.0125, rb: 0.0072, k: 0.012 },
    { bone: `leg${n}`, a: SPOT[`leg${n}`], b: SPOT[`knee${n}`], ra: 0.036, rb: 0.021, k: 0.02 }, { bone: `knee${n}`, a: SPOT[`knee${n}`], b: SPOT[`foot${n}`], ra: 0.02, rb: 0.0095, k: 0.012 },
  ]),
];
export const near = (q, x, y, z) => {
  if (q.at) { const [a, b, c] = q.head ? inHead(x, y, z) : [x, y, z], [rx, ry, rz] = q.r, X1 = (a - q.at[0]) / rx, Y1 = (b - q.at[1]) / ry, Z1 = (c - q.at[2]) / rz, k0 = Math.hypot(X1, Y1, Z1), k1 = Math.hypot(X1 / rx, Y1 / ry, Z1 / rz); return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1; }
  const bx = q.b[0] - q.a[0], by = q.b[1] - q.a[1], bz = q.b[2] - q.a[2], px = x - q.a[0], py = y - q.a[1], pz = z - q.a[2], h = clamp01((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - mix(q.ra, q.rb, h);
};
/** How far a place is from the skin: less than nothing inside. */
const sum = (pieces) => (x, y, z) => { let d = 9; for (const q of pieces) { const e = near(q, x, y, z), h = Math.max(q.k - Math.abs(d - e), 0) / q.k; d = Math.min(d, e) - (h * h * q.k) / 4; } return d; }, skin = sum(PIECES);
const lean = (x, y, z, e = 0.0012, skin_ = skin) => { const a = skin_(x + e, y, z) - skin_(x - e, y, z), b = skin_(x, y + e, z) - skin_(x, y - e, z), c = skin_(x, y, z + e) - skin_(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };

/** The place on the skin that lies that way from a place inside the head; all as the head sees it. */
function onHead([x, y, z], [dx, dy, dz]) { const l = Math.hypot(dx, dy, dz); let r = 0.02; for (let q = 0; q < 40; q += 1) r -= skin(...ofHead([x + (dx / l) * r, y + (dy / l) * r, z + (dz / l) * r])) * 0.9; return [x + (dx / l) * r, y + (dy / l) * r, z + (dz / l) * r]; }
/** The eyes: how big, and where. */
const EYE = { R: 0.0138, at: onHead([0, 0.024, 0.012], [0.66, 0.3, 0.72]) };
/** A net over the skin: one corner in every little cube the skin goes through, laid exactly on it. */
function net(h, skin_ = skin, lo = [-0.115, -0.078, -0.075], hi = [0.115, 0.262, 0.135]) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / h) + 1), id = (i, j, k) => (k * n[1] + j) * n[0] + i, d = new Float32Array(n[0] * n[1] * n[2]), P = [], cell = new Map(), index = [];
  for (let k = 0; k < n[2]; k += 1) for (let j = 0; j < n[1]; j += 1) for (let i = 0; i < n[0]; i += 1) d[id(i, j, k)] = skin_(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  for (let k = 0; k < n[2] - 1; k += 1) for (let j = 0; j < n[1] - 1; j += 1) for (let i = 0; i < n[0] - 1; i += 1) {
    let c = 0, x = 0, y = 0, z = 0; for (let q = 0; q < 12; q += 1) { const a = q >> 2, u = q & 1, v = (q >> 1) & 1, o = [0, 0, 0], p = [0, 0, 0]; o[(a + 1) % 3] = p[(a + 1) % 3] = u; o[(a + 2) % 3] = p[(a + 2) % 3] = v; p[a] = 1; const s = d[id(i + o[0], j + o[1], k + o[2])], t = d[id(i + p[0], j + p[1], k + p[2])]; if ((s < 0) === (t < 0)) continue; const m = s / (s - t); c += 1; x += mix(o[0], p[0], m); y += mix(o[1], p[1], m); z += mix(o[2], p[2], m); }
    if (!c) continue; let p = [lo[0] + (i + x / c) * h, lo[1] + (j + y / c) * h, lo[2] + (k + z / c) * h]; for (let q = 0; q < 3; q += 1) { const e = skin_(...p), m = lean(...p, h * 0.1, skin_); p = p.map((v, w) => v - m[w] * e); } cell.set(id(i, j, k), P.length / 3); P.push(...p);
  }
  for (let k = 1; k < n[2] - 1; k += 1) for (let j = 1; j < n[1] - 1; j += 1) for (let i = 1; i < n[0] - 1; i += 1) for (let a = 0; a < 3; a += 1) {
    const s = d[id(i, j, k)] < 0, t = d[id(i + (a === 0), j + (a === 1), k + (a === 2))] < 0; if (s === t) continue; const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => { const o = [i, j, k]; o[(a + 1) % 3] -= u; o[(a + 2) % 3] -= v; return cell.get(id(...o)); }); if (q.includes(undefined)) continue; if (s) index.push(q[0], q[2], q[1], q[0], q[3], q[2]); else index.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  return { P, index };
}

/** Another animal made in the same way: soft pieces (`at`, `r` or `a`, `b`, `ra`, `rb`, and `k`) summed to one skin: { P: places, N: leans, index, skin }. */
export function sculpt(pieces, h, lo, hi) { const s = sum(pieces), { P, index } = net(h, s, lo, hi), N = []; for (let i = 0; i < P.length; i += 3) N.push(...lean(P[i], P[i + 1], P[i + 2], h * 0.1, s)); return { P, N, index, skin: s }; }

/* ------------------------------------------------------------- its fur -- */

let block = null;
/** Hairs as a block of numbers that repeats on every side: how the hair leans (three ways) and how long it is there. */
function hairs(N = 64, cells = 13) {
  if (block) return block; const high = new Float32Array(N ** 3), wrap = (v) => ((v % cells) + cells) % cells;
  // Where each hair stands in its little cube and how long it is, worked out once; one further off than 0.95 counts for nothing.
  const root = new Float64Array(cells ** 3 * 4); for (let r = 0, n = 0; r < cells; r += 1) for (let q = 0; q < cells; q += 1) for (let p = 0; p < cells; p += 1, n += 4) { for (let k = 0; k < 3; k += 1) root[n + k] = 0.7 * hash(p, q, r, k); root[n + 3] = 0.5 + 0.5 * hash(p, q, r, 3); }
  for (let k = 0, at = 0; k < N; k += 1) for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, at += 1) { const x = (i / N) * cells, y = (j / N) * cells, z = (k / N) * cells, ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let best = 0; for (let c = -1; c <= 1; c += 1) for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const n = ((wrap(iz + c) * cells + wrap(iy + b)) * cells + wrap(ix + a)) * 4, dx = ix + a + 0.15 + root[n] - x, dy = iy + b + 0.15 + root[n + 1] - y, dz = iz + c + 0.15 + root[n + 2] - z; if (dx * dx + dy * dy + dz * dz > 0.91) continue; best = Math.max(best, root[n + 3] * (1 - (Math.hypot(dx, dy, dz) / 0.95) ** 1.6)); } high[at] = clamp01(best); }
  const data = new Uint8Array(N ** 3 * 4), get = (i, j, k) => high[(((k + N) % N) * N + ((j + N) % N)) * N + ((i + N) % N)]; for (let k = 0, at = 0; k < N; k += 1) for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, at += 4) { data[at] = 255 * clamp01(0.5 + (get(i + 1, j, k) - get(i - 1, j, k)) * 0.9); data[at + 1] = 255 * clamp01(0.5 + (get(i, j + 1, k) - get(i, j - 1, k)) * 0.9); data[at + 2] = 255 * clamp01(0.5 + (get(i, j, k + 1) - get(i, j, k - 1)) * 0.9); data[at + 3] = 255 * get(i, j, k); }
  block = new THREE.Data3DTexture(data, N, N, N); block.format = THREE.RGBAFormat; block.type = THREE.UnsignedByteType; block.wrapS = block.wrapT = block.wrapR = THREE.RepeatWrapping; block.magFilter = THREE.LinearFilter; block.minFilter = THREE.LinearMipmapLinearFilter; block.generateMipmaps = true; block.needsUpdate = true; return block;
}

/** Skin and fur in one material: `fur` how long the hair is, `thin` how much light goes through (the ears). */
export function coat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.FrontSide, envMapIntensity: 0.7, alphaToCoverage: true }), u = m.userData.u = { hairs: { value: hairs() } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lay; attribute float fur; attribute float thin; attribute vec3 comb; attribute vec3 strand; varying float vLay; varying float vFur; varying float vThin; varying vec3 vStrand; varying vec3 vSpot;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vLay = lay; vFur = fur; vThin = thin; vStrand = strand; vSpot = position; transformed += normal * fur * lay + comb * fur * (0.35 * lay + 0.75 * lay * lay);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler3D; uniform sampler3D hairs; varying float vLay; varying float vFur; varying float vThin; varying vec3 vStrand; varying vec3 vSpot; float gUp = 0.0;`)
      .replace('#include <color_fragment>', `vec4 one = texture(hairs, vStrand * 36.0), two = texture(hairs, vStrand.yzx * 58.0 + 0.37); float slow = texture(hairs, vSpot * 3.1).a, high = one.a * 0.68 + two.a * 0.32, held = 1.0;
  if (vLay > 0.001) { float over = high * 1.12 - vLay * 0.86 - 0.02; held = clamp(over / max(fwidth(over) * 1.4, 0.1) + 0.5, 0.0, 1.0); if (held < 0.04 || vFur < 0.0004) discard; }
  float hairy = smoothstep(0.0006, 0.003, vFur); gUp = vLay > 0.001 ? vLay : high * 0.3;
  // Near the skin it is dark and grey; the tips are light and warm.
  vec3 tint = vColor * (0.86 + 0.34 * slow); vec3 deep = tint * mix(vec3(0.42, 0.38, 0.37), vec3(0.8, 0.73, 0.66), smoothstep(0.35, 0.75, dot(vColor, vec3(0.33)))), tip = tint * 1.18 + 0.03;
  diffuseColor.rgb *= mix(vColor, mix(deep, tip, smoothstep(0.0, 0.85, gUp + 0.32 * (one.a - 0.45))), hairy); diffuseColor.a = held;`)
      .replace('#include <normal_fragment_maps>', '{ vec3 l = (one.rgb - 0.5) * 0.9 + (two.gbr - 0.5) * 0.5; normal = normalize(normal + l * hairy * 0.55); }')
      .replace('#include <opaque_fragment>', `{ float away = pow(1.0 - clamp(abs(dot(nonPerturbedNormal, geometryViewDir)), 0.0, 1.0), 2.2); outgoingLight += 0.55 * away * hairy * gUp * sqrt(max(diffuseColor.rgb, vec3(0.0))) * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse);
#if NUM_DIR_LIGHTS > 0
  // Fur is soft: the sun reaches a little round the side. And thin ears glow when it stands behind them.
  float sun = dot(nonPerturbedNormal, directionalLights[0].direction); outgoingLight += diffuseColor.rgb * directionalLights[0].color * 0.3183 * vec3(0.2, 0.15, 0.12) * smoothstep(-0.7, 0.1, sun) * (1.0 - smoothstep(0.0, 0.8, sun));
  outgoingLight += vThin * vec3(1.0, 0.36, 0.26) * 0.1 * directionalLights[0].color * smoothstep(0.1, -0.7, sun);
#if NUM_DIR_LIGHTS > 1
  outgoingLight += vThin * vec3(1.0, 0.36, 0.26) * 0.13 * directionalLights[1].color * smoothstep(0.15, -0.7, dot(nonPerturbedNormal, directionalLights[1].direction));
#endif
#endif
}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'ghadighar-coat'; return m;
}

const BACK = new THREE.Color('#8d6a4a'), SPINE = new THREE.Color('#6b4e38'), SIDE = new THREE.Color('#a9825c'), CREAM = new THREE.Color('#f6e8d2'), PINK = new THREE.Color('#e79a90'), INNER = new THREE.Color('#eda69a'), RING = [0, 0.1345, 0.0035];
/** How it is painted, how long the hair is and which way it lies, at each corner. */
function painted(x, y, z, n, w) {
  const [hx, hy, hz] = inHead(x, y, z), head = w[NUMBER.head] + w[NUMBER.neck] * 0.4, c = new THREE.Color().copy(SIDE), sum = (...names) => names.reduce((s, q) => s + w[NUMBER[`${q}L`]] + w[NUMBER[`${q}R`]], 0), leg = sum('leg', 'knee'), arm = sum('arm', 'elbow');
  // The body: darkest along the back, warm at the sides, cream in front.
  c.lerp(BACK, smooth((-n[2] + 0.45) / 0.9)).lerp(SPINE, 0.75 * smooth((-n[2] - 0.35) / 0.6) * smooth(1 - Math.abs(x) / 0.04)); const belly = smooth((n[2] - 0.12) / 0.42) * smooth(1 - (Math.abs(x) - 0.03) / 0.022) * (1 - 0.8 * leg); c.lerp(CREAM, belly);
  if (arm > 0.2) c.copy(SIDE).lerp(BACK, 0.5 * smooth(-n[2])).lerp(CREAM, 0.55 * smooth((arm - 0.3) / 0.5) * smooth((0.02 - n[1]) / 0.5));
  // The head: a brown cap, a cream muzzle, cheeks and chin, a pale brow over the eye.
  if (head > 0.01) { const f = new THREE.Color().copy(SIDE).lerp(BACK, smooth((hy - 0.028) / 0.022)), low = smooth((0.0235 - hy + 0.12 * Math.max(0, hz - 0.055)) / 0.012) * smooth((hz + 0.012) / 0.03); f.lerp(CREAM, low); f.lerp(SPINE, 0.55 * smooth(1 - Math.abs(hx) / 0.012) * smooth((hy - 0.026) / 0.012) * smooth((0.07 - hz) / 0.02)); f.lerp(CREAM, 0.42 * (1 - smooth((Math.hypot(Math.abs(hx) - EYE.at[0], hy - EYE.at[1], hz - EYE.at[2]) - 0.016) / 0.008))); c.lerp(f, smooth(head * 1.3)); }
  const face = head * smooth((hz - 0.015) / 0.05); let fur = mix(0.0092, 0.0036, face) * (1 - 0.45 * clamp01(arm + leg * 0.35)); fur *= mix(0.25, 1, smooth((Math.hypot(Math.abs(hx) - EYE.at[0], hy - EYE.at[1], hz - EYE.at[2]) - 0.0125) / 0.007)); fur *= mix(0.4, 1, smooth((Math.abs(y - RING[1] - (z - RING[2]) * 0.05) - 0.007) / 0.012)); fur *= mix(0.15, 1, smooth((0.092 - hz) / 0.012));
  // Combed back from the nose, down the back; the hairs are long along it.
  const back = head > 0.5 ? [0, -0.15 * ct - 0.95 * st, 0.15 * st - 0.95 * ct] : [0, -1, -0.12], d = back[0] * n[0] + back[1] * n[1] + back[2] * n[2], comb = back.map((v, i) => v - n[i] * d), strand = [x, mix(y * 0.22, hy + 0.3, smooth(head)), mix(z, hz * 0.24, smooth(head))]; return { c, fur, comb, strand };
}

/** All of the furry mouse as one geometry: body, ears, tail. */
function furry(cell, lays) {
  const { P, index } = net(cell), out = { position: [...P], normal: [], color: [], fur: [], thin: [], comb: [], strand: [], si: [], sw: [], index: [...index] }, bones = JOINTS.length;
  const carry = (w) => { const best = w.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 4), sum = best.reduce((s, [v]) => s + v, 0); for (const [v, i] of best) { out.si.push(i); out.sw.push(v / sum); } };
  for (let i = 0; i < P.length; i += 3) {
    const [x, y, z] = P.slice(i, i + 3), n = lean(x, y, z), d = new Array(bones).fill(9); for (const q of PIECES) { const b = NUMBER[q.bone]; d[b] = Math.min(d[b], near(q, x, y, z)); } const least = Math.min(...d), w = d.map((v) => Math.exp(-(v - least) / 0.0075)), sum = w.reduce((s, v) => s + v, 0), W = w.map((v) => v / sum);
    const t = painted(x, y, z, n, W); out.normal.push(...n); out.color.push(t.c.r, t.c.g, t.c.b); out.fur.push(t.fur); out.thin.push(0); out.comb.push(...t.comb); out.strand.push(...t.strand); carry(W);
  }
  // The ears: thin bowls, wide and round, the open side to the front and outwards.
  for (const s of [1, -1]) for (const inner of [1, 0]) {
    const base = out.position.length / 3, R = 5, A1 = 18, M = new THREE.Matrix4().makeTranslation(...SPOT[s > 0 ? 'earL' : 'earR']).multiply(new THREE.Matrix4().makeRotationX(-TILT)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.12, s * 0.42, -s * 0.5, 'YXZ'))), N3 = new THREE.Matrix3().setFromMatrix4(M), pts = [];
    for (let r = 0; r <= R; r += 1) for (let a = 0; a <= A1; a += 1) { const k = r / R, t = (a / A1) * TAU, w = 0.0305 * (1 + 0.05 * Math.sin(t + 0.6)), nar = 1 - 0.34 * smooth(-Math.sin(t)), x = Math.cos(t) * w * k * nar, y = Math.sin(t) * 0.0335 * k + 0.0255, z = 0.0125 * k * k * (1 - 0.35 * Math.max(0, Math.sin(t))) - 0.007 - (inner ? 0 : 0.0016 * (1 - k ** 6)); pts.push([x, y, z, k]); }
    const g = new THREE.BufferGeometry(), idx = []; for (let r = 0; r < R; r += 1) for (let a = 0; a < A1; a += 1) { const p = r * (A1 + 1) + a, q = p + A1 + 1; if (inner) idx.push(p, q, p + 1, p + 1, q, q + 1); else idx.push(p, p + 1, q, p + 1, q + 1, q); } g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((p) => p.slice(0, 3)), 3)); g.setIndex(idx); g.computeVertexNormals(); const nn = g.getAttribute('normal'), front = V(0, 0, 1).applyMatrix3(N3), up = V(0, 0.6, 0).applyMatrix3(N3);
    pts.forEach(([x, y, z, k], i) => { const p = V(x, y, z).applyMatrix4(M), n = V(nn.getX(i), nn.getY(i), nn.getZ(i)); if (n.lengthSq() < 0.1) n.set(0, 0, inner ? 1 : -1); n.applyMatrix3(N3).normalize(); if ((n.dot(front) > 0) !== Boolean(inner)) n.negate(); const c = inner ? new THREE.Color().copy(INNER).lerp(PINK, 0.4 * (1 - k)).lerp(new THREE.Color('#f7c6b6'), 0.55 * smooth((k - 0.55) / 0.4)) : new THREE.Color().copy(BACK).lerp(new THREE.Color('#c99a80'), 0.55 * smooth((k - 0.1) / 0.6)); c.multiplyScalar(inner ? mix(0.6, 1, smooth((y - 0.002) / 0.02)) : 1); out.position.push(p.x, p.y, p.z); out.normal.push(n.x, n.y, n.z); out.color.push(c.r, c.g, c.b); out.fur.push(inner ? 0.0014 * smooth((k - 0.88) / 0.12) : 0.0022 * (1 - 0.35 * k)); out.thin.push(0.9 * smooth((y - 0.006) / 0.018)); out.comb.push(up.x, up.y, up.z); out.strand.push(p.x, p.y * 0.4 + 0.7, p.z); const W = new Array(bones).fill(0), e = smooth(y / 0.012); W[NUMBER.head] = 1 - e; W[NUMBER[s > 0 ? 'earL' : 'earR']] = e; carry(W); }); idx.forEach((i) => out.index.push(i + base));
  }
  // The tail: as long as the body, with short soft hair all the way, dark above and pale below.
  { const base = out.position.length / 3, R = TAIL.n * 2 - 1, A1 = 8, long = (TAIL.n - 1) * TAIL.seg; for (let r = 0; r <= R; r += 1) for (let a = 0; a <= A1; a += 1) { const k = r / R, t = (a / A1) * TAU, q = mix(0.0098, 0.0024, k ** 0.75) * (r === R ? 0.3 : 1) + 0.006 * (1 - smooth(k / 0.09)), n = [Math.cos(t), Math.sin(t), 0]; out.position.push(n[0] * q, TAIL.from[1] + n[1] * q, TAIL.from[2] + 0.012 - k * (long + 0.012)); out.normal.push(...n); const c = new THREE.Color().copy(SPINE).lerp(new THREE.Color('#d8a78c'), 0.55 * smooth(-n[1] * 0.6 + 0.4)); c.lerp(BACK, 0.4); out.color.push(c.r, c.g, c.b); out.fur.push(mix(0.0056, 0.0026, smooth(k / 0.25))); out.thin.push(0); out.comb.push(0, 0, -1); out.strand.push(n[0] * 0.02, n[1] * 0.02 + 1.3, k * long * 0.35); const W = new Array(bones).fill(0), at = clamp(k * (TAIL.n - 1) - 0.2, 0, TAIL.n - 1.001), i = Math.floor(at), f = smooth(at - i), root = 1 - smooth(k / 0.09); W[NUMBER[`tail${i}`]] = (1 - f) * (1 - root); W[NUMBER[`tail${i + 1}`]] = f * (1 - root); W[NUMBER.hips] = root; carry(W); }
    for (let r = 0; r < R; r += 1) for (let a = 0; a < A1; a += 1) { const p = base + r * (A1 + 1) + a, q = p + A1 + 1; out.index.push(p, p + 1, q, p + 1, q + 1, q); } }
  const g = new THREE.InstancedBufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['fur', 1], ['thin', 1], ['comb', 3], ['strand', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(out[k], n)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(out.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(out.sw, 4)); g.setIndex(out.index); g.boundingSphere = new THREE.Sphere(V(0, 0.1, 0), 0.6);
  g.setAttribute('lay', new THREE.InstancedBufferAttribute(Float32Array.from({ length: lays }, (_, i) => 1 - i / (lays - 1)), 1)); g.instanceCount = lays; return g;
}

/* --------------------------------------------------------- where it goes -- */

/**
 * The mouse's way through the film. A list: first where it is, then { from, to, how, by, at }. `how`: 'run' on whatever it stands on,
 * 'leap' through the air (`high`), 'turn' on its spot. A place is { p: [x, y, z], n: up from what it stands on, f: which way it looks (or yaw), sit: 0 on four
 * feet, 1 sitting up }. `by` are places on the way: { p, n }.
 */
const UP = [0, 1, 0], vec = (a) => V(a[0], a[1], a[2]);
export const facing = (yaw) => [Math.sin(yaw), 0, Math.cos(yaw)];
/** From one way of looking to another, round the axis it stands on. */
function veer(a, b, n, k) { const p = a.addScaledVector(n, -a.dot(n)), q = b.addScaledVector(n, -b.dot(n)); if (k >= 1 || p.lengthSq() < 1e-4) return q.normalize(); if (k <= 0 || q.lengthSq() < 1e-4) return p.normalize(); p.normalize(); q.normalize(); const turn = Math.atan2(V().crossVectors(p, q).dot(n), p.dot(q)); return p.applyAxisAngle(n, turn * k); }
export class Trail {
  constructor(list) {
    const full = (a) => ({ n: UP, sit: 0, ...a, f: a.f ?? facing(a.yaw ?? 0) }); let was = full(list[0]); this.first = was;
    this.parts = list.slice(1).map((w) => { const at = full(w.at), stops = [was, ...(w.by ?? []), at], one = { how: 'run', high: 0.12, ...w, was, at, ups: stops.map((s) => vec(s.n ?? UP)) }; if (one.how !== 'turn') { one.curve = new THREE.CatmullRomCurve3(stops.map((s) => vec(s.p)), false, 'centripetal', 0.5); one.far = one.curve.getLength(); const L = one.curve.getLengths(200); one.marks = stops.map((_, i) => L[Math.round((i / (stops.length - 1)) * 200)] / Math.max(1e-6, one.far)); } was = at; return one; });
  }
  /** { p, n, f: vectors; sit; run: how much it runs; gone: metres so far in this run; air: 0 to 1 through a leap } at `clock`. */
  at(clock) {
    let w = null; for (const one of this.parts) if (clock >= one.from) w = one; if (!w) return this.stand(this.first); if (clock >= w.to) return this.stand(w.at);
    const long = w.to - w.from, k = (clock - w.from) / long, a = w.was, b = w.at;
    if (w.how === 'turn') { const e = smooth(k), n = vec(a.n).lerp(vec(b.n), e).normalize(); return { p: vec(a.p).lerp(vec(b.p), e), n, f: veer(vec(a.f), vec(b.f), n, e), sit: mix(a.sit, b.sit, e), run: 0, gone: 0, air: 0 }; }
    const soft = Math.min(0.4, 0.12 / long), glide = w.how === 'leap' ? k : k < soft ? (k * k) / (2 * soft * (1 - soft)) : k > 1 - soft ? 1 - (1 - k) ** 2 / (2 * soft * (1 - soft)) : (k - soft / 2) / (1 - soft), e = clamp01(glide), p = w.curve.getPointAt(e), d = w.curve.getTangentAt(e); let m = 0; while (m < w.marks.length - 2 && e > w.marks[m + 1]) m += 1; const n = w.ups[m].clone().lerp(w.ups[m + 1], smooth((e - w.marks[m]) / Math.max(1e-6, w.marks[m + 1] - w.marks[m]))).normalize();
    if (w.how === 'leap') { p.y += w.high * 4 * k * (1 - k); return { p, n, f: veer(vec(a.f), vec(b.f), n, smooth(k * 1.4)), sit: Math.max(a.sit * (1 - smooth(k / 0.25)), b.sit * smooth((k - 0.6) / 0.4)), run: 0, gone: 0, air: k }; }
    const f = veer(veer(vec(a.f), d, n, smooth((clock - w.from + 0.08) / 0.16)), vec(b.f), n, smooth((clock - (w.to - 0.16)) / 0.16)); return { p, n, f, sit: Math.max(a.sit * (1 - smooth((clock - w.from) / 0.14)), b.sit * smooth((clock - (w.to - 0.14)) / 0.14)), run: Math.min(smooth((clock - w.from + 0.03) / 0.1), smooth((w.to - clock + 0.03) / 0.1)), gone: w.far * e, air: 0 };
  }
  stand(a) { return { p: vec(a.p), n: vec(a.n), f: vec(a.f), sit: a.sit, run: 0, gone: 0, air: 0 }; }
  /** Does it stay where it is at this second? 1 yes, softly 0 while it runs. */
  still(clock) { let k = 1; for (const w of this.parts) k = Math.min(k, Math.max(1 - smooth((clock - w.from + 0.15) / 0.15), smooth((clock - w.to) / 0.2))); return k; }
}

/* ------------------------------------------------------------ the mouse -- */

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), A = V(), B = V(), C = V(), D = V(), E = V();
const BARE = '#eaa595', SCARF = '#a5201a';

export class Mouse {
  constructor(set, { cell = 0.0128, lays = 7 } = {}) {
    const group = this.group = new THREE.Group(), rig = this.rig = new THREE.Group(); group.add(rig); this.bones = { rig };
    const list = JOINTS.map(([name, on, x, y, z]) => { const b = new THREE.Bone(), p = on && on !== 'rig' ? SPOT[on] : [0, 0, 0]; b.name = name; b.position.set(x - p[0], y - p[1], z - p[2]); b.userData.home = b.position.clone(); (on ? this.bones[on] : rig).add(b); this.bones[name] = b; return b; });
    this.dressed(); group.updateMatrixWorld(true); const skeleton = this.skeleton = new THREE.Skeleton(list, list.map((b) => b.matrixWorld.clone().invert())); this.toys = fuse(group); { const face = new Set(); this.bones.head.traverse((o) => face.add(o)); lighter({ skinOf: this.toys }, 0.0095, (j) => face.has(j)); lighter({ skinOf: this.toys }, 0.0036); }
    this.stuff = coat(); const g = this.coat = furry(cell, lays), m = this.mesh = new THREE.SkinnedMesh(g, this.stuff); m.frustumCulled = false; m.userData = { castShadow: false, receiveShadow: true }; m.receiveShadow = true; rig.add(m); m.updateMatrixWorld(true); m.bind(skeleton, new THREE.Matrix4());
    // Its shadow: the net alone, once.
    const low = this.low = new THREE.BufferGeometry(); for (const k of ['position', 'skinIndex', 'skinWeight']) low.setAttribute(k, g.getAttribute(k)); low.setIndex(clustered(g.getAttribute('position'), Array.from(g.index.array), () => [0.022, 0.022, 0.022])); low.setDrawRange(0, 0); const s = new THREE.SkinnedMesh(low, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.DoubleSide })); s.frustumCulled = false; s.userData = { castShadow: true, receiveShadow: false }; s.castShadow = true; s.onBeforeShadow = () => low.setDrawRange(0, Infinity); s.onAfterShadow = () => low.setDrawRange(0, 0); rig.add(s); s.updateMatrixWorld(true); s.bind(skeleton, new THREE.Matrix4());
    set.add(group); this.rest();
  }
  remove() { this.toys.dispose(); this.skeleton.dispose(); this.coat.dispose(); this.low.dispose(); this.stuff.dispose(); block?.dispose(); block = null; }

  /** Eyes, nose, mouth, whiskers, hands, feet and the scarf: on their joints, before all become one mesh. */
  dressed() {
    const b = this.bones, face = this.face = new THREE.Group(); face.rotation.x = -TILT; b.head.add(face); const put = (on, parts) => { const m = made(parts, { casts: false }); on.add(m); return m; }, ball = (r, x, y, z, color, s = [1, 1, 1], w = 12, h = 8) => ({ geometry: new THREE.SphereGeometry(r, w, h), matrix: place(x, y, z, { sx: s[0], sy: s[1], sz: s[2] }), color });
    // Eyes: round, black and wet, brown where the light falls into them, and a window of light in each.
    const { R } = EYE; this.eyes = [1, -1].map((s) => {
      const g = new THREE.Group(), turn = new THREE.Group(); g.position.set(s * (EYE.at[0] - 0.66 * R * 0.3), EYE.at[1] - 0.3 * R * 0.3, EYE.at[2] - 0.72 * R * 0.3); g.rotation.set(-0.12, s * 0.66, 0, 'YXZ'); face.add(g); g.add(turn); put(turn, [...as('eye', { ...ball(R, 0, 0, 0, '#0c0605', [1, 1, 1], 14, 9), shade: [1.6, 0.7] }), ...as('eye', { ...ball(R * 0.9, 0, 0, R * 0.125, '#2e150a', [0.86, 0.86, 1], 12, 7), shade: [2.0, 0.25] })]);
      const light = new THREE.Group(); g.add(light); put(light, as('plain', ball(R * 0.25, -s * R * 0.1 - R * 0.2, R * 0.42, R * 0.84, '#ffffff', [1, 1.15, 0.5], 8, 6), ball(R * 0.12, R * 0.34, -R * 0.36, R * 0.84, '#e9f2ff', [1, 1, 0.5], 6, 5)));
      const lid = (up) => { const h = new THREE.Group(), r = R * 1.09; put(h, [...as('plain', { geometry: new THREE.SphereGeometry(r, 14, 5, 0, TAU, 0, Math.PI / 2), matrix: place(0, 0, 0, { rx: up ? 0 : Math.PI }), color: up ? '#7d5d45' : '#cdb193', shade: [1, 1] }), ...as('satin', { geometry: new THREE.TorusGeometry(r * 0.985, 0.0007, 4, 18), matrix: place(0, 0, 0, { rx: Math.PI / 2 }), color: '#3a2016' })]); g.add(h); return h; }; return { g, turn, light, up: lid(true), low: lid(false), s };
    });
    // The nose: soft, pink and wet, with its two small holes; under it the line of the mouth, which smiles.
    const nose = this.nose = new THREE.Group(); nose.position.set(0, 0.0152, 0.0885); face.add(nose); put(nose, [...as('lip', ball(0.0068, 0, 0, 0, '#e58c8a', [1.12, 0.84, 0.86], 14, 9), ball(0.0036, 0.0042, -0.0016, -0.0006, '#e08684', [1, 0.95, 1], 9, 6), ball(0.0036, -0.0042, -0.0016, -0.0006, '#e08684', [1, 0.95, 1], 9, 6)), ...as('plain', ball(0.0012, 0.0036, -0.0012, 0.0044, '#7c3734', [1.2, 0.8, 0.6], 6, 4), ball(0.0012, -0.0036, -0.0012, 0.0044, '#7c3734', [1.2, 0.8, 0.6], 6, 4))]);
    const line = (pts, r) => ({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), 10, r, 5), color: '#6d3a30' }), half = (s) => line([[0, 0.0014, 0.0842], [s * 0.005, -0.0028, 0.082], [s * 0.0115, -0.0022, 0.0785], [s * 0.0165, 0.0026, 0.0725]], 0.0009); this.smile = new THREE.Group(); face.add(this.smile); put(this.smile, as('plain', line([[0, 0.0098, 0.0895], [0, 0.0048, 0.0872], [0, 0.0012, 0.0838]], 0.0008), half(1), half(-1)));
    // The open mouth: a small dark round with a tongue, that grows from the line.
    this.mouth = new THREE.Group(); this.mouth.position.set(0, 0.0012, 0.0792); this.mouth.rotation.x = 0.62; face.add(this.mouth); put(this.mouth, [...as('plain', ball(1, 0, -0.0058, 0, '#5b1712', [0.0092, 0.0074, 0.0072], 14, 8)), ...as('lip', ball(1, 0, -0.0088, 0.0035, '#e58a88', [0.0062, 0.0034, 0.0052], 12, 7))]);
    // Whiskers, long and fine, that tremble.
    this.whiskers = [1, -1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.0115, 0.0095, 0.074); face.add(g); const parts = []; for (let i = 0; i < 7; i += 1) { const row = i % 3, a = 0.5 - row * 0.42 + 0.1 * hash(i, s, 1, 1), l = 0.046 + 0.014 * hash(i, s, 2, 1), back = 0.1 + 0.16 * (i / 6), c = new THREE.CatmullRomCurve3([V(0, 0, -0.004 * (i / 3)), V(s * l * 0.5, Math.sin(a) * l * 0.34, -back * l * 0.5), V(s * l, Math.sin(a) * l * 0.42 - 0.006, -back * l * 1.6)]), geo = new THREE.TubeGeometry(c, 7, 0.0005, 3), p = geo.getAttribute('position'); for (let q = 0; q < p.count; q += 1) { const k = Math.floor(q / 4) / 7, m = c.getPointAt(k), t = mix(1, 0.25, k); p.setXYZ(q, mix(m.x, p.getX(q), t), mix(m.y, p.getY(q), t), mix(m.z, p.getZ(q), t)); } parts.push(...as('plain', { geometry: geo, color: '#f8ecd8' })); } put(g, parts); return g; });
    // Hands and feet, bare and pink. The fingers point along z, the palm looks down.
    const pill = (r, l, m, c) => ({ geometry: new THREE.CapsuleGeometry(r, l, 2, 6), matrix: m, color: c }); this.fingers = {};
    for (const [n, s] of [['L', 1], ['R', -1]]) {
      const h = b[`hand${n}`]; put(h, as('skin', ball(1, 0, 0, 0.007, BARE, [0.0088, 0.0052, 0.0105], 12, 8), ball(1, 0, -0.0028, 0.006, '#f2b5a6', [0.006, 0.0034, 0.007], 9, 6), pill(0.0058, 0.006, place(0, 0.0006, -0.0035, { rx: Math.PI / 2 }), BARE)));
      this.fingers[n] = [0, 1, 2, 3, 4].map((i) => { const g = new THREE.Group(), thumb = i === 4; g.position.set(thumb ? -s * 0.0078 : (i - 1.5) * 0.0045, -0.0004, thumb ? 0.004 : 0.0145 - Math.abs(i - 1.5) * 0.0012); h.add(g); const l = thumb ? 0.0045 : 0.0085 - Math.abs(i - 1.4) * 0.0011; put(g, as('skin', pill(0.0024, l, place(0, 0, l / 2 + 0.001, { rx: Math.PI / 2 }), BARE), ball(0.0027, 0, -0.0002, l + 0.0012, '#f3b7a8', [1, 1, 1], 6, 4))); g.userData = { s, i, thumb }; return g; });
      const f = b[`foot${n}`], toes = [ball(1, 0, -0.005, 0.017, BARE, [0.0098, 0.006, 0.025], 12, 8), ball(1, 0, -0.0012, -0.002, BARE, [0.0082, 0.0086, 0.009], 10, 7)]; for (let i = 0; i < 5; i += 1) { const a = (i - 2) * 0.17, l = 0.0092 - Math.abs(i - 2) * 0.0014; toes.push(pill(0.0028, l, place((i - 2) * 0.0043, -0.0066, 0.039 + l / 2 - Math.abs(i - 2) * 0.0024, { rx: Math.PI / 2, ry: a }), BARE), ball(0.0031, (i - 2) * 0.0043 + Math.sin(a) * l, -0.0064, 0.0405 + l - Math.abs(i - 2) * 0.0024, '#f3b7a8', [1, 1, 1], 6, 4)); } put(f, as('skin', toes));
    }
    // The scarf: once round the neck, laid on the fur; a knot in front and two ends that fly.
    const steps = 40, rows = 7, pos = [], idx = [], share = [], uv = []; for (let a = 0; a <= steps; a += 1) { const t = (a / steps) * TAU, dir = [Math.sin(t), 0.05 * Math.cos(t), Math.cos(t)]; let r = 0.012; for (let q = 0; q < 40; q += 1) r -= skin(RING[0] + dir[0] * r, RING[1] + dir[1] * r, RING[2] + dir[2] * r) * 0.9; for (let i = 0; i <= rows; i += 1) { const u = (i / rows) * TAU, fold = 1 + 0.16 * Math.sin(u * 3 + t * 2), out = r + 0.0046 + 0.0052 * Math.cos(u) * fold, up = 0.0115 * Math.sin(u) * fold + 0.0012 * Math.sin(t * 5); pos.push(RING[0] + dir[0] * out, RING[1] + dir[1] * out + up, RING[2] + dir[2] * out); uv.push(a / steps, i / rows); share.push(0.42, 0.18 + 0.12 * Math.sin(u), 0); } } for (let a = 0; a < steps; a += 1) for (let i = 0; i < rows; i += 1) { const p = a * (rows + 1) + i, q = p + rows + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    const ring = new THREE.BufferGeometry(); ring.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ring.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ring.setIndex(idx); ring.computeVertexNormals(); ring.userData.spread = [0.3, 0.05]; const [cx, cy, cz] = SPOT.chest, band = made(as('cloth', { geometry: ring, matrix: place(-cx, -cy, -cz), color: SCARF, shade: [0.72, 1.06] }), { casts: false }); band.userData.pull = { joints: [b.neck, b.head, b.neck], share: Float32Array.from(share) }; b.chest.add(band);
    const at = [0.017, RING[1] - 0.004, 0.03]; for (let q = 0; q < 40; q += 1) at[2] -= skin(...at) * 0.9; at[2] += 0.0135; const knot = new THREE.Group(); knot.position.set(at[0] - SPOT.neck[0], at[1] - SPOT.neck[1], at[2] - SPOT.neck[2]); b.neck.add(knot); put(knot, as('cloth', { ...ball(1, 0, 0, 0, SCARF, [0.0098, 0.0088, 0.0072], 12, 8), shade: [0.75, 1.08] }));
    this.ends = [[0.005, 0.24], [-0.004, -0.2]].map(([x, way], e) => { const chain = []; let on = knot; for (let i = 0; i < 3; i += 1) { const g = new THREE.Group(), l = 0.0165; g.position.set(i ? 0 : x, i ? -l : -0.003, i ? 0 : 0.001); on.add(g); on = g; chain.push(g); const w0 = 0.0052 + 0.0022 * i, w1 = 0.0052 + 0.0022 * (i + 1), parts = [{ geometry: turned([[w0, 0.001, 0], [mix(w0, w1, 0.5), -l * 0.5, 0], [w1, -l - 0.001, 0]], { across: 10, rows: 3 }), matrix: place(0, 0, 0, { sz: 0.24 }), color: SCARF, shade: [0.9, 1.05] }]; if (i === 2) for (let q = 0; q < 6; q += 1) parts.push({ geometry: new THREE.CylinderGeometry(0.0009, 0.0007, 0.006, 4), matrix: place((q - 2.5) * 0.0038, -l - 0.003, 0), color: '#f7d9a0' }); else if (i === 1) parts.push({ geometry: turned([[w1 * 0.98, -l * 0.55], [w1 * 1.03, -l * 0.8]], { across: 10, rows: 1 }), matrix: place(0, 0, 0, { sz: 0.27 }), color: '#f7d9a0' }); put(g, as('cloth', parts)); } return { chain, way, e }; });
  }

  /* -- how it stands -- */

  /** Everything back to its first pose, and the wishes for this moment empty. */
  rest() { for (const [n, b] of Object.entries(this.bones)) { if (n === 'rig' || n.startsWith('tail')) continue; b.rotation.set(0, 0, 0); b.position.copy(b.userData.home); b.scale.setScalar(1); } this.want = { lids: 0, joy: 0, wide: 0, open: 0, gx: 0, gy: 0, sniff: 0, ear: [0, 0], roll: 0, bend: 0, side: 0, low: 0, tall: 0, twist: 0, hands: [null, null], tail: 0, flutter: 0.4 }; }
  /** How many times larger than its first self it is; and how many coats of fur are drawn (fewer when it is far off). */
  grow(size) { this.size = size; this.group.scale.setScalar(size); }
  lays(n) { const a = this.coat.getAttribute('lay'), g = this.coat; n = Math.min(n, a.count); if (g.instanceCount === n) return; g.instanceCount = n; for (let i = 0; i < n; i += 1) a.setX(i, 1 - i / (n - 1)); a.needsUpdate = true; }
  /** Put it at a place of its way (`Trail.at`), clock and way kept for the tail. */
  stand(way, clock) { this.way = way; this.clock = clock; const s = this.now = way.at(clock); this.seat(s, this.group.position, this.group.quaternion, clock); return s; }
  /** `spin(clock)`, when it is given, turns it on its feet: a dance. */
  seat(s, p, q, clock) { p.copy(s.p); C.copy(s.n); D.copy(s.f).addScaledVector(C, -s.f.dot(C)).normalize(); B.crossVectors(C, D); q.setFromRotationMatrix(M4.makeBasis(B, C, D)); const w = this.spin?.(clock) ?? 0; if (w) q.multiply(Q.setFromAxisAngle(A.set(0, 1, 0), w)); }
  /** A hand's wish, as the mouse sees it: where (x out to its side, y up, z in front), where the fingers point, where the palm looks, `curl` 0 open to 1 a fist. */
  hand(i, x, y, z, f = [0, 1, 0.3], n = [0, 0, 1], { much = 1, curl = 0.25, fan = 0.12 } = {}) { if (much <= 0) return; const s = i ? -1 : 1, to = { p: V(s * x, y, z), f: V(s * f[0], f[1], f[2]).normalize(), n: V(s * n[0], n[1], n[2]).normalize(), curl, fan, much }, old = this.want.hands[i]; if (!old || much >= 1) { this.want.hands[i] = to; return; } old.p.lerp(to.p, much); old.f.lerp(to.f, much).normalize(); old.n.lerp(to.n, much).normalize(); old.curl = mix(old.curl, curl, much); old.fan = mix(old.fan, fan, much); old.much = Math.max(old.much, much); }
  /** Look at a place in the room, in the same measure as the group's own place. */
  look(x, y, z, much = 1) { A.set(x, y, z).sub(this.group.position).applyQuaternion(Q.copy(this.group.quaternion).invert()); const h = mix(0.09, 0.2, this.now.sit) * (this.size ?? 1), w = this.want; w.gx = mix(w.gx, clamp(Math.atan2(A.x, A.z), -1.25, 1.25), much); w.gy = mix(w.gy, clamp(Math.atan2(A.y - h, Math.hypot(A.x, A.z)), -0.7, 0.8), much); }

  /** A limb of two parts: its end goes to `to`, as the joint's parent sees it. `pole`: where the bend points. */
  reach(top, mid, end, to, pole) {
    const T = SPOT[top], K = SPOT[mid], N = SPOT[end], a = A.set(K[0] - T[0], K[1] - T[1], K[2] - T[2]), la = a.length(); a.divideScalar(la); const b = B.set(N[0] - K[0], N[1] - K[1], N[2] - K[2]), lb = b.length(); b.divideScalar(lb);
    D.copy(to).sub(this.bones[top].position); const far = clamp(D.length(), Math.abs(la - lb) + 0.002, (la + lb) * 0.998); D.normalize(); const cos = clamp((la * la + far * far - lb * lb) / (2 * la * far), -1, 1); E.copy(pole).addScaledVector(D, -pole.dot(D)); if (E.lengthSq() < 1e-8) E.set(0, 0, 1); E.normalize();
    C.copy(D).multiplyScalar(cos).addScaledVector(E, Math.sqrt(1 - cos * cos)); this.bones[top].quaternion.setFromUnitVectors(a, C); D.multiplyScalar(far).addScaledVector(C, -la).normalize().applyQuaternion(Q.copy(this.bones[top].quaternion).invert()); this.bones[mid].quaternion.setFromUnitVectors(b, D);
  }

  /** All of it takes its place. */
  settle() {
    const { bones: b, want: w, now: s, clock } = this, sit = clamp01(s.sit), breath = Math.sin(clock * 5.2), run = s.run ?? 0, air = s.air > 0 ? Math.sin(Math.PI * clamp01(s.air)) : 0;
    // RUN: the hind feet push together, the fore feet catch, the back bends and stretches.
    const S = 0.17, far = (s.gone ?? 0) / S, w1 = far * TAU, step = (late) => { const p = (((far + late) % 1) + 1) % 1, down = 0.5; if (p < down) return [S * (down / 2 - p) * run, 0, 0]; const k = (p - down) / (1 - down); return [S * mix(-down / 2, down / 2, smooth(k)) * run, 0.026 * Math.sin(Math.PI * k) * run, 0.6 * Math.sin(Math.PI * k) * run]; };
    const pitch = mix(1.18 + 0.1 * Math.sin(w1) * run - 0.25 * air, 0.07 + 0.2 * w.bend, sit), arch = mix(0.3 - 0.22 * Math.sin(w1) * run - 0.3 * air, 0.07 + 0.22 * w.bend, sit), high = mix(0.068 + 0.012 * Math.abs(Math.sin(w1)) * run, 0.055 + 0.03 * w.tall, sit) - 0.02 * w.low;
    this.rig.position.set(w.side * 0.02, high, mix(-0.072, -0.018 - 0.01 * w.bend, sit)); b.hips.rotation.set(pitch, 0, -w.side * 0.1); b.spine.rotation.set(arch * 0.6, w.twist * 0.4, -w.side * 0.12); b.chest.rotation.set(arch * 0.4 - 0.1 * w.tall * sit, w.twist * 0.6, -w.side * 0.12); b.spine.scale.setScalar(1 + 0.012 * breath); b.chest.scale.setScalar(1 + 0.008 * breath);
    // The head looks where it wants, whatever the back does.
    const sniff = w.sniff * Math.sin(clock * 31), nod = TILT - (pitch + arch - 0.1 * w.tall * sit) - w.gy + 0.03 * sniff + 0.02 * Math.sin(clock * 1.7); b.neck.rotation.set(nod * 0.42, 0, 0); b.neck.position.y += 0.004 * w.tall; b.head.quaternion.setFromAxisAngle(X, nod * 0.58).multiply(Q.setFromAxisAngle(A.set(0, ct, -st), w.gx * 0.95 - w.twist)).multiply(Q.setFromAxisAngle(A.set(0, st, ct), w.roll + w.side * 0.14));
    const flick = (o) => { const k = (clock * 0.31 + o) % 1; return k < 0.045 ? Math.sin((k / 0.045) * TAU * 1.5) : 0; }, flat = 0.52 * run + 0.25 * air + 0.6 * (w.flat ?? 0); b.earL.rotation.set(-flat + 0.1 * w.ear[0], 0, -0.16 * w.ear[0] + 0.2 * flick(0.1)); b.earR.rotation.set(-flat + 0.1 * w.ear[1], 0, 0.16 * w.ear[1] - 0.2 * flick(0.63));
    this.group.updateMatrixWorld(true);
    // Feet on what it stands on, hands down when it runs, or where they are wished.
    const inv = b.hips.matrixWorld.clone().invert().multiply(this.group.matrixWorld), chest = b.chest.matrixWorld.clone().invert().multiply(this.group.matrixWorld), pole = V(), to = V();
    for (const [n, sgn, late] of [['L', 1, 0], ['R', -1, 0.09]]) { const [dz, up, tip] = step(late); to.set(sgn * mix(0.05, 0.047, sit), 0.0125 + up + 0.012 * w.tall * sit - 0.02 * air, mix(-0.052, 0, sit) + dz - 0.05 * air).applyMatrix4(inv); pole.set(sgn * 0.55, 0.45, 1).transformDirection(inv); this.reach(`leg${n}`, `knee${n}`, `foot${n}`, to, pole); b[`leg${n}`].updateMatrixWorld(true); this.turn(b[`foot${n}`], sgn * 0.22, tip + 0.5 * air + 0.28 * w.tall * sit); }
    for (const [i, n, sgn, late] of [[0, 'L', 1, 0.46], [1, 'R', -1, 0.56]]) {
      const [dz, up, tip] = step(late), h = w.hands[i], f = V(sgn * 0.12, -tip * 0.7, 1), p = V(0, -1, 0); to.set(sgn * 0.031, 0.0075 + up, 0.07 + dz + 0.05 * air); let curl = 0.05, fan = 0.22;
      // Sitting up with nothing to do it holds its hands before its chest.
      if (sit > 0) { to.lerp(A.set(sgn * 0.017, high + 0.066 + 0.0025 * Math.sin(clock * 2.3 + i * 2), 0.05), sit); f.lerp(A.set(-sgn * 0.35, -0.75, 0.55), sit); p.lerp(A.set(-sgn * 0.3, -0.3, -1), sit); curl = mix(curl, 0.55, sit); fan = mix(fan, 0.05, sit); } if (h) { const k = h.much; to.lerp(h.p, k); f.lerp(h.f, k); p.lerp(h.n, k); curl = mix(curl, h.curl, k); fan = mix(fan, h.fan, k); }
      to.applyMatrix4(chest); pole.set(sgn * 0.75, -0.65, -0.5).transformDirection(chest); this.reach(`arm${n}`, `elbow${n}`, `hand${n}`, to, pole); b[`arm${n}`].updateMatrixWorld(true); this.aim(b[`hand${n}`], f, p); for (const g of this.fingers[n]) { const { s: q, i: j, thumb } = g.userData; if (thumb) g.rotation.set(0.5 * curl, -q * mix(0.95, 0.1, curl), 0, 'YXZ'); else g.rotation.set(1.35 * curl, (j - 1.5) * fan * (1 - curl * 0.6), 0, 'YXZ'); }
    }
    // The face.
    const beat = (clock + 0.7) % 3.1, blink = beat < 0.06 ? smooth(beat / 0.06) : beat < 0.2 ? 1 - smooth((beat - 0.08) / 0.12) : 0, shut = Math.max(w.lids, blink * (1 - w.wide)); for (const e of this.eyes) { e.up.rotation.x = mix(mix(-0.98, -1.25, w.wide), 0.35, shut); e.low.rotation.x = mix(mix(0.95, 0.42, w.joy), 0.2, shut); e.up.rotation.z = -e.s * 0.12; e.light.visible = shut < 0.6; }
    this.nose.scale.set(1 + 0.08 * sniff, 1 + 0.1 * sniff, 1); this.nose.position.y = 0.0152 + 0.0007 * sniff; this.whiskers.forEach((g, i) => { const q = i ? -1 : 1; g.rotation.set(0, q * (0.09 * sniff + 0.12 * w.joy - 0.05 * Math.sin(clock * 2.1)), q * (0.1 * w.joy + 0.05 * sniff)); }); const open = clamp01(w.open); this.mouth.visible = open > 0.06; this.mouth.scale.set(mix(0.75, 1.05, open), Math.max(0.05, open), mix(0.7, 1, open));
    this.swish(); this.fly(); this.toys.sync();
  }
  /** A foot lies flat on what the mouse stands on, whatever the leg does: turned `yaw` out, its heel up by `tip`. */
  turn(o, yaw, tip) { o.parent.getWorldQuaternion(Q3).invert(); o.quaternion.copy(Q3).multiply(this.group.getWorldQuaternion(Q2)).multiply(Q.setFromAxisAngle(A.set(0, 1, 0), yaw)).multiply(Q.setFromAxisAngle(X, tip)); }
  aim(o, f, n) { D.copy(f).normalize(); C.copy(n).addScaledVector(D, -n.dot(D)).normalize().negate(); B.crossVectors(C, D); Q2.setFromRotationMatrix(M4.makeBasis(B, C, D)); o.parent.getWorldQuaternion(Q3).invert(); o.quaternion.copy(Q3).multiply(this.group.getWorldQuaternion(Q)).multiply(Q2); }

  /** The tail: each piece is where its owner's tail was a moment ago, the further back the longer ago; it never goes into the floor, and over an edge it hangs down (`ground`: how high the floor is there, as the mouse sees it). */
  swish() {
    const { bones: b, way, clock, want: w } = this, pts = this.pts ??= Array.from({ length: TAIL.n + 1 }, () => V()), root = V(...TAIL.from).applyMatrix4(this.group.matrixWorld.clone().invert().multiply(b.hips.matrixWorld)), inv = this.group.quaternion.clone().invert(), was = new THREE.Quaternion(), at = V(), floor = 0.0065, size = this.size ?? 1; pts[0].copy(root);
    for (let i = 1; i <= TAIL.n; i += 1) {
      const k = i / TAIL.n, old = way.at(clock - 0.026 * i), q = i * TAIL.seg, o = clock * 1.6 - k * 2.6, big = 0.05 + 0.05 * w.tail; this.seat(old, at, was, clock - 0.026 * i);
      // Sitting, it lies in a soft bow behind and to one side; running, it is carried in a low arc.
      const lie = V(0.115 * Math.sin(k * 2.5) + (0.02 + big * 0.7 * k) * Math.sin(o), Math.max(floor, root.y * (1 - smooth(k / 0.3)) + 0.03 * k ** 3 * (1 + w.tail * 1.6)), root.z - q * 0.72 + 0.04 * k * k), fast = V(0.012 * Math.sin((old.gone ?? 0) * 26 - k * 4) + big * 0.35 * k * Math.sin(o), root.y - 0.012 * k + 0.05 * Math.sin(k * 2.4) * k, root.z - q); lie.lerp(fast, 1 - clamp01(old.sit)).multiplyScalar(size).applyQuaternion(was).add(at).sub(this.group.position).applyQuaternion(inv).divideScalar(size);
      const deep = this.ground?.(lie, this.now) ?? null; if (deep !== null) lie.y = deep < -0.03 ? Math.min(lie.y, pts[i - 1].y - TAIL.seg * 0.92) : Math.max(lie.y, deep + floor); D.copy(lie).sub(pts[i - 1]); pts[i].copy(pts[i - 1]).addScaledVector(D, TAIL.seg / (D.length() || 1));
    }
    for (let i = 0; i < TAIL.n; i += 1) { const t = b[`tail${i}`]; D.copy(pts[i + 1]).sub(pts[i]).normalize(); if (i) { E.copy(pts[i]).sub(pts[i - 1]).normalize(); D.add(E).normalize(); } t.position.copy(pts[i]).sub(this.rig.position); t.quaternion.setFromUnitVectors(C.set(0, 0, -1), D); }
  }
  /** The two ends of the scarf hang down, and stream behind when it runs. */
  fly() { const { now: s, clock, want: w } = this, sit = clamp01(s.sit), v = clamp01((s.run ?? 0) + (s.air > 0 ? 1 : 0)), wind = w.flutter * 0.2 + v; for (const { chain, way, e } of this.ends) chain.forEach((g, i) => { const o = clock * (5 + 9 * v) - i * 1.1 + e * 1.7; g.rotation.set((i ? 0 : mix(-0.9, -0.3, sit)) + (0.05 + 0.24 * wind) * Math.sin(o) * (i ? 1 : 0.6) + v * (i ? 0.1 : 0.4), 0, (i ? 0.02 : way) * (1 + v) + (0.03 + 0.16 * wind) * Math.sin(o * 0.8 + 1)); }); }
}
