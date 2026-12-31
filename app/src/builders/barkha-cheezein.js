/**
 * The things of "Sunny day and rainy day" (barkha.js) that hands take: a red cap, a big umbrella, a paper boat, and the washing on its line.
 *
 * Each is moved by one or two numbers: the umbrella by how far it is open (its eight ribs bend, the cloth between them is drawn tight), the
 * boat by how far it is folded, the washing by how wet it is and how the wind goes. Wet cloth hangs heavy, dark and still; as the sun dries
 * it, it grows light, shines through and begins to fly. What is taken from the line lies over an arm. Registers nothing.
 */
import { LINE } from './barkha-ghar.js';
import { TAU, U, V, Heap, clamp01, joined, mix, mix3, rgb, shape, smooth, solid, some, weathered } from './barkha-stuff.js';

const cloth = (key, more = {}, how = {}) => weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: THREE.DoubleSide, envMapIntensity: 0.4, ...more }), key, { wet: 0.6, dark: 0.7, shine: 0.45, ...how });

/* ------------------------------------------------------------------- cap -- */
/** Its numbers are those of a head (barkha-tan.js): 1 is about half as wide as a head; it sits on the plane `BAND`. */
export const BAND = { up: 0.40, back: 0.17 };
const RED = rgb('#c8281f'), DEEP = rgb('#8f1a16'), CREAM = rgb('#f2e3c4');
export class Cap {
  constructor(set) {
    const h = new Heap(), low = (z) => BAND.up + BAND.back * z, round = (a) => [Math.sin(a) * 1.045, Math.cos(a) * 1.13 - 0.03], seam = (u) => { const k = (u * 6) % 1, e = Math.min(k, 1 - k); return smooth(e / 0.05); };
    // Six pieces of cloth sewn together: along each seam the cap is drawn in a little.
    h.sheet(30, 5, (u, v) => { const [x, z] = round(-u * TAU), q = v * 1.5, c = Math.cos(q), s = Math.sin(q), f = 1 + 0.020 * seam(u) * Math.sin(q * 2) - 0.012 * (1 - seam(u)); return [x * c * f, low(z * c) + 0.86 * s * f - 0.02, z * c * f - 0.05 * s]; }, (u, v) => { const k = seam(u); return mix3(DEEP, RED, 0.45 + 0.55 * k).map((e) => e * (v < 0.10 ? 0.86 : 1)); });
    h.sheet(30, 1, (u, v) => { const [x, z] = round(u * TAU); return [x * (0.99 - 0.05 * v), low(z) + 0.01 + 0.1 * v, z * (0.99 - 0.05 * v)]; }, () => DEEP);
    // The button on top.
    h.sheet(8, 2, (u, v) => { const a = -u * TAU, q = v * Math.PI * 0.5, y = low(0) + 0.835; return [Math.cos(a) * 0.09 * Math.cos(q), y + 0.05 * Math.sin(q), Math.sin(a) * 0.09 * Math.cos(q) - 0.05]; }, () => CREAM);
    // The peak: it goes on where the forehead ends, bends down at its sides, and is as thick as two fingers of cloth are.
    const peak = (u, v, side) => { const a = (u - 0.5) * 1.62, [x0, z0] = round(a), out = 0.80 * Math.cos(a * 1.55) ** 0.62 * v, x = x0 * (1 + 0.02 * v) + Math.sin(a) * out * 0.42, z = z0 + out, y = low(z0) + 0.040 - 0.14 * v - 0.07 * v * v - 0.26 * (Math.abs(x) / 0.8) ** 2.2 * v; return [x, y + side * 0.022 * Math.min(1, (1 - v) * 9 + 0.35), z]; };
    h.sheet(14, 4, (u, v) => peak(1 - u, v, 1), (u, v) => { const line = Math.abs(((v * 5.2) % 1) - 0.5) > 0.44; return RED.map((c) => c * (line ? 0.72 : 1)); }); h.sheet(14, 2, (u, v) => peak(u, v, -1), () => DEEP); h.sheet(14, 1, (u, v) => { const a = peak(u, 1, 1), b = peak(u, 1, -1); return [a[0], mix(a[1], b[1], v), a[2] + 0.004]; }, () => DEEP);
    this.mesh = solid(new THREE.Mesh(h.done(), cloth('cap')), true); this.mesh.matrixAutoUpdate = false; this.mesh.frustumCulled = false; set.add(this.mesh);
  }
  /** `m`: where it is and how it is turned, in the numbers of the set. */
  put(m) { this.mesh.visible = Boolean(m); if (m) { this.mesh.matrix.copy(m); this.mesh.matrixWorldNeedsUpdate = true; } }
  meshes() { return [this.mesh]; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.removeFromParent(); }
}

/* -------------------------------------------------------------- umbrella -- */
export const BROLLY = { long: 0.60, tall: 0.74, hand: 0.07, ribs: 8 };
const TEAL = rgb('#0b7f7a'), SUN = rgb('#f2b632'), N = 9, W = 6;
/** One rib when the umbrella is open so far: places [out, up] from the crown to the tip. */
function rib(k) { const e = smooth(k), list = [[0.012, 0]], step = BROLLY.long / (N - 1); let x = 0.012, y = 0; for (let i = 1; i < N; i += 1) { const s = (i - 0.5) / (N - 1), a = mix(-1.50 - 0.03 * s, 0.02 - 1.02 * s ** 1.15, e); x += Math.cos(a) * step; y += Math.sin(a) * step; list.push([x, y]); } return list; }
export class Umbrella {
  constructor(set) {
    this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; set.add(this.group); const B = BROLLY.ribs, P = [], C = [], I = [], T = []; for (let g = 0; g < B; g += 1) { const hue = g % 2 ? SUN : TEAL, o = P.length / 3; for (let i = 0; i < N; i += 1) for (let j = 0; j <= W; j += 1) { P.push(0, 0, 0); const e = Math.min(j, W - j) === 0 ? 0.80 : 1, rim = i === N - 1 ? 0.78 : 1; C.push(...hue.map((c) => c * e * rim)); T.push(j / W, i / (N - 1)); } for (let i = 0; i < N - 1; i += 1) for (let j = 0; j < W; j += 1) { const q = o + i * (W + 1) + j; I.push(q, q + W + 1, q + 1, q + 1, q + W + 1, q + W + 2); } }
    // Light comes through the cloth: seen from below it glows.
    const thin = cloth('brolly', { roughness: 0.6 }, { more: (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#if NUM_HEMI_LIGHTS > 0\n if (!gl_FrontFacing) outgoingLight += diffuseColor.rgb * hemisphereLights[0].skyColor * RECIPROCAL_PI * 0.75;\n#endif\n#include <opaque_fragment>'); }, dark: 0.86, shine: 0.22, wet: 0.9 });
    this.cover = solid(new THREE.Mesh(shape(P, new Array(P.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), I, { color: [C, 3], uv: [T, 2] }), thin), true); this.cover.geometry.getAttribute('position').setUsage(THREE.DynamicDrawUsage); this.cover.frustumCulled = false; this.group.add(this.cover);
    // The stick with its hook, the point on top, the ribs and their small stays.
    const h = new Heap(), wood = rgb('#7a4a25'), steel = rgb('#b9bec4'), t = BROLLY.tall; h.tube([[0, -t + 0.02, 0, 0.0062], [0, -t * 0.5, 0, 0.0058], [0, 0.005, 0, 0.0056], [0, 0.03, 0, 0.0050], [0, 0.060, 0, 0.0022]], 8, () => steel); { const line = [[0, -t + 0.115, 0, 0.0115], [0, -t + 0.02, 0, 0.0120], [0, -t - 0.01, 0, 0.0122]]; for (let i = 1; i <= 8; i += 1) { const a = (i / 8) * Math.PI * 1.08; line.push([0.034 - 0.034 * Math.cos(a), -t - 0.01 - 0.036 * Math.sin(a), 0, 0.0122 - 0.0005 * i]); } h.tube(line, 9, (u) => wood.map((c) => c * (0.85 + 0.25 * Math.sin(u * TAU + 1)))); } h.sheet(10, 3, (u, v) => { const a = -u * TAU, r = mix(0.021, 0.006, v); return [Math.cos(a) * r, 0.002 + 0.018 * v, Math.sin(a) * r]; }, () => steel);
    const metal = weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, envMapIntensity: 0.7 }), 'stick', { wet: 0.4 }); this.stick = solid(new THREE.Mesh(h.done(), metal), true); this.stick.frustumCulled = false; this.group.add(this.stick);
    const L = B * ((N - 1) + 1) * 2 * 3; this.wire = new THREE.Mesh(new THREE.BufferGeometry(), metal); { const q = [], n = [], c = [], id = []; for (let i = 0; i < B * N; i += 1) { const o = q.length / 3; for (let e = 0; e < 6; e += 1) { q.push(0, 0, 0); n.push(0, -1, 0); c.push(...steel); } id.push(o, o + 3, o + 1, o + 1, o + 3, o + 4, o + 1, o + 4, o + 2, o + 2, o + 4, o + 5, o + 2, o + 5, o, o, o + 5, o + 3); } this.wire.geometry = shape(q, n, id, { color: [c, 3] }); void L; } solid(this.wire, false); this.wire.frustumCulled = false; this.group.add(this.wire); this.open = -1; this.tips = Array.from({ length: B }, () => V()); this.now = new THREE.Matrix4();
  }
  /** `k`: how far open, 0 to 1 (a little more when it claps open); `spin`: turned round its stick; `beat`: how the drumming rain shakes it. */
  shape(k, shake = 0) {
    if (Math.abs(this.open - k) < 1e-4 && !shake) return; this.open = k; const B = BROLLY.ribs, p = this.cover.geometry.getAttribute('position'), line = rib(k), shut = 1 - smooth(k / 0.75); let o = 0; for (let g = 0; g < B; g += 1) for (let i = 0; i < N; i += 1) for (let j = 0; j <= W; j += 1, o += 1) { const u = j / W, s = i / (N - 1), a = ((g + u) / B) * TAU, mid = 4 * u * (1 - u), [r, y] = line[i], tight = 1 - (0.075 + 0.02 * Math.sin(g * 2.4)) * mid * s ** 1.4 * (1 - shut), fold = 1 + shut * mid * (0.9 + 0.5 * Math.sin(g * 1.9)) * Math.sin(Math.PI * Math.min(1, s * 1.06)), sag = 0.010 * mid * s * (1 - shut); p.setXYZ(o, Math.cos(a + 0.5 * shut * mid) * r * tight * fold, y - sag + shake * 0.003 * Math.sin(g * 3 + i * 2) * s, Math.sin(a + 0.5 * shut * mid) * r * tight * fold); }
    p.needsUpdate = true; this.cover.geometry.computeVertexNormals(); const w = this.wire.geometry.getAttribute('position'), run = lerp(mix(-BROLLY.long * 0.86, -0.20, smooth(k)), 0), put = (n, a, b, r) => { const d = b.clone().sub(a).normalize(), s = V(0, 1, 0).cross(d); if (s.lengthSq() < 1e-5) s.set(1, 0, 0); s.normalize(); const t = V().crossVectors(d, s); for (let e = 0; e < 3; e += 1) { const q = (e / 3) * TAU, x = s.clone().multiplyScalar(Math.cos(q) * r).addScaledVector(t, Math.sin(q) * r); w.setXYZ(n + e, a.x + x.x, a.y + x.y, a.z + x.z); w.setXYZ(n + 3 + e, b.x + x.x, b.y + x.y, b.z + x.z); } }; let n = 0; for (let g = 0; g < B; g += 1) { const a = (g / B) * TAU, at = (i) => V(Math.cos(a) * line[i][0], line[i][1] - 0.004, Math.sin(a) * line[i][0]); for (let i = 0; i < N - 1; i += 1, n += 6) put(n, at(i), at(i + 1), 0.0019); put(n, V(Math.cos(a) * 0.009, run, Math.sin(a) * 0.009), at(4), 0.0017); n += 6; this.tips[g].copy(at(N - 1)); } w.needsUpdate = true;
  }
  put(m) { this.group.visible = Boolean(m); if (!m) return; this.group.matrix.copy(m); this.group.matrixWorldNeedsUpdate = true; this.now.copy(m); }
  /** Where tip `g` is, in the numbers of the set. */
  tip(g, out = V()) { return out.copy(this.tips[g]).applyMatrix4(this.now); }
  meshes() { return [this.cover, this.stick, this.wire]; }
  remove() { for (const m of this.meshes()) m.geometry.dispose(); this.cover.material.dispose(); this.stick.material.dispose(); this.group.removeFromParent(); }
}
const lerp = (a) => a;

/* ------------------------------------------------------------ paper boat -- */
/** Folded from a page of a copy book, with its faint blue lines. `long`: from bow to stern, in the numbers of the set. */
export const BOAT = { long: 0.31, wide: 0.118, side: 0.080, tall: 0.165, deep: 0.012 };
export class Boat {
  constructor(set) {
    const { long: L, wide: B, side: H, tall: T } = BOAT, P = [], NN = [], Tt = [], C = [], I = [], a = V(), b = V(), n = V(), tri = (p, q, r, tone, uv) => { a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); n.crossVectors(a, b).normalize(); const o = P.length / 3; for (const [i, c] of [p, q, r].entries()) { P.push(...c); NN.push(n.x, n.y, n.z); C.push(tone, tone, tone); Tt.push(...uv[i]); } I.push(o, o + 1, o + 2); };
    const x = L / 2, keel = 0.62 * x; for (const s of [1, -1]) { // A side is folded once in its middle: two sheets that lean out; before it another one, half as high.
      const m = [0, H * 0.94, s * B / 2], bow = [x, H * 1.12, 0], st = [-x, H * 1.12, 0], k0 = [keel, 0, 0], k1 = [-keel, 0, 0], foot = [0, 0, s * B * 0.20], uv = (p) => [p[0] / 0.09 + 0.5, p[1] / 0.09 + s]; const T3 = (p, q, r, t = 1) => (s > 0 ? tri(p, q, r, t, [uv(p), uv(q), uv(r)]) : tri(p, r, q, t, [uv(p), uv(r), uv(q)]));
      T3(k1, foot, m, 0.97); T3(k1, m, st, 0.97); T3(foot, k0, m, 1); T3(k0, bow, m, 1); const e = s * 0.0016, O = (p, d = 1) => [p[0] * d, p[1], p[2] + e]; T3(O([-keel * 1.12, H * 0.16, s * B * 0.055]), O([0, 0.001, s * B * 0.215]), O([0, H * 0.72, s * B * 0.44]), 0.93); T3(O([0, 0.001, s * B * 0.215]), O([keel * 1.12, H * 0.16, s * B * 0.055]), O([0, H * 0.72, s * B * 0.44]), 0.95);
      // The inside of the side and the sail in the middle.
      T3([-x * 0.42, H * 0.30, s * 0.002], [x * 0.42, H * 0.30, s * 0.002], [0, T, s * 0.0012], 1); }
    const map = new THREE.DataTexture((() => { const W = 64, d = new Uint8Array(W * W * 4); for (let j = 0, o = 0; j < W; j += 1) for (let i = 0; i < W; i += 1, o += 4) { const l = Math.exp(-(((j % 16) - 8) ** 2) / 0.9), g = 1 - 0.03 * some(i * 71 + j * 13, 3); d[o] = 255 * g * mix(0.98, 0.52, l); d[o + 1] = 255 * g * mix(0.97, 0.66, l); d[o + 2] = 255 * g * mix(0.93, 0.86, l); d[o + 3] = 255; } return d; })(), 64, 64); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true; this.map = map;
    this.mesh = solid(new THREE.Mesh(shape(P, NN, I, { color: [C, 3], uv: [Tt, 2] }), cloth('boat', { map, roughness: 0.8 }, { wet: 0.25, dark: 0.9, shine: 0.5 })), true); this.mesh.matrixAutoUpdate = false; this.mesh.frustumCulled = false; set.add(this.mesh);
  }
  /** `k`: 0 a flat folded sheet, 1 pulled open. */
  fold(k) { this.flat = 0.08 + 0.92 * k; }
  put(m) { this.mesh.visible = Boolean(m); if (m) { this.mesh.matrix.copy(m).multiply((this.thin ??= new THREE.Matrix4()).makeScale(1 + 0.12 * (1 - (this.flat ?? 1)), 1 + 0.25 * (1 - (this.flat ?? 1)), this.flat ?? 1)); this.mesh.matrixWorldNeedsUpdate = true; } }
  meshes() { return [this.mesh]; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.map.dispose(); this.mesh.removeFromParent(); }
}

/* --------------------------------------------------------------- washing -- */
/** What hangs there: where its middle is on the line (0 to 1), how wide and long it is, its colours, how its sides go (`at`: how far down, half its width). */
const PIECES = [
  { at: 0.155, wide: 0.36, long: 0.57, hue: '#e8a93a', trim: '#b8651c', kind: 'shirt' },
  { at: 0.475, wide: 0.38, long: 0.88, hue: '#e6d8bc', trim: '#c8342b', kind: 'towel' },
  { at: 0.80, wide: 0.40, long: 0.70, hue: '#3f9a63', trim: '#f0dfae', kind: 'frock' },
];
export const PIECE = PIECES.length;
const cut = { towel: () => 0.5, shirt: (v) => (v < 0.36 ? mix(0.50, 0.46, v / 0.36) : mix(0.33, 0.35, smooth((v - 0.36) / 0.05))), frock: (v) => (v < 0.40 ? mix(0.25, 0.23, v / 0.4) : mix(0.23, 0.50, smooth((v - 0.40) / 0.6) ** 0.8)) };
export class Washing {
  constructor(set) {
    const Nx = this.nx = 12, Ny = this.ny = 14, P = [], C = [], O = [], S = [], I = []; PIECES.forEach((c, n) => { const o = P.length / 3, hue = rgb(c.hue), trim = rgb(c.trim); for (let j = 0; j <= Ny; j += 1) for (let i = 0; i <= Nx; i += 1) { P.push(0, 0, 0); const u = i / Nx, v = j / Ny; C.push(...hue); O.push(n); S.push(u, v); void trim; } for (let j = 0; j < Ny; j += 1) for (let i = 0; i < Nx; i += 1) { const q = o + j * (Nx + 1) + i; I.push(q, q + Nx + 1, q + 1, q + 1, q + Nx + 1, q + Nx + 2); } });
    this.damp = { value: new Float32Array(PIECES.length).fill(1) }; const m = cloth('wash', { roughness: 0.9 }, { wet: 0.5, more: (s) => { s.uniforms.damp = this.damp; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float which; attribute vec2 spot; uniform float damp[${PIECES.length}]; varying float vDamp; varying vec2 vCell; flat varying int vWhich;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvWhich = int(which + 0.5); vCell = spot; vDamp = damp[vWhich];');
      s.uniforms.trims = { value: PIECES.map((c) => { const [r, g, b] = rgb(c.trim); return V(r, g, b); }) }; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vDamp; varying vec2 vCell; flat varying int vWhich; uniform vec3 trims[${PIECES.length}]; float bar(float x, float a, float b) { float w = fwidth(x) + 0.0006; return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x)); }`).replace('#include <color_fragment>', `#include <color_fragment>
{ float u = vCell.x, v = vCell.y, m = 0.0; vec3 t = trims[vWhich];
  if (vWhich == 1) { m = max(1.0 - bar(u, 0.045, 0.955), max(bar(v, 0.70, 0.79), max(bar(v, 0.60, 0.612), max(bar(v, 0.632, 0.644), max(bar(v, 0.846, 0.858), bar(v, 0.878, 0.890)))))); m = max(m, 0.55 * (1.0 - bar(v, 0.018, 0.985))); }
  else if (vWhich == 0) { m = 0.75 * max(1.0 - bar(v, 0.02, 0.955), max(bar(u, 0.462, 0.470), bar(u, 0.530, 0.538))); vec2 b = vec2((u - 0.5) * 0.63, fract(v * 5.0) - 0.5) * vec2(1.0, 0.2); float r = length(b), w = fwidth(r) + 0.0005; m = max(m, step(v, 0.96) * (1.0 - smoothstep(0.013, 0.013 + w, r))); }
  else { m = max(1.0 - bar(v, 0.012, 0.925), bar(v, 0.375, 0.435)); if (v > 0.46) { vec2 g = vec2((u - 0.5) * 9.0, v * 10.0), c = floor(g), q = g - c - 0.5; q.x += 0.0; float a = atan(q.y, q.x), r = length(q), w = fwidth(r) + 0.01, on = step(0.5, fract((c.x + c.y) * 0.5) * 2.0); m = max(m, on * (1.0 - smoothstep(0.19 - w, 0.19 + w, r / (0.72 + 0.28 * cos(a * 5.0))))); } }
  diffuseColor.rgb = mix(diffuseColor.rgb, t, m); }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n{ float k = clamp(vDamp, 0.0, 1.0), g = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = max(mix(vec3(g), diffuseColor.rgb, 1.0 + 0.3 * k), vec3(0.0)) * mix(1.0, 0.50, k); roughnessFactor = mix(roughnessFactor, 0.42, k); }')
        // The sun stands behind it: dry cloth lets the light through.
        .replace('#include <opaque_fragment>', '#if NUM_DIR_LIGHTS > 0\n{ float back = max(0.0, -dot(normal, directionalLights[0].direction)); outgoingLight += diffuseColor.rgb * directionalLights[0].color * RECIPROCAL_PI * back * sunHere_ * mix(0.62, 0.22, vDamp); }\n#endif\n#include <opaque_fragment>'); } });
    this.mesh = solid(new THREE.Mesh(shape(P, new Array(P.length).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0)), I, { color: [C, 3], which: [O, 1], spot: [S, 2] }), m), true); this.mesh.frustumCulled = false; this.mesh.geometry.getAttribute('position').setUsage(THREE.DynamicDrawUsage); set.add(this.mesh);
    // The rope and the wooden pegs.
    const h = this.rope = solid(new THREE.Mesh(new THREE.BufferGeometry(), weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 'rope', { wet: 0.4 })), true); h.frustumCulled = false; set.add(h); this.tie(); this.hems = PIECES.map(() => [V(), V(), V()]); this.tops = PIECES.map(() => V());
  }
  /** Where the line is at `k` (0 left, 1 right): it hangs through under its load. */
  line(k) { const [[x0, z0, y0], [x1, z1, y1]] = LINE; return [mix(x0, x1, k), mix(y0, y1, k) - 0.055 * 4 * k * (1 - k), mix(z0, z1, k)]; }
  tie() { const h = new Heap(), rope = rgb('#b9a071'), peg = rgb('#a9713c'); h.tube(Array.from({ length: 21 }, (_, i) => [...this.line(i / 20), 0.0042]), 5, (u, v) => rope.map((c) => c * (0.8 + 0.3 * Math.abs(Math.sin(v * 150))))); this.rope.geometry = h.done(); const g = new Heap(); PIECES.forEach((c) => { const w = c.wide / 1.24; for (const s of [-1, 1]) { const [x, y, z] = this.line(c.at + (s * w * 0.40 * (c.kind === 'frock' ? 0.5 : 0.92))); g.tube([[x, y + 0.026, z + 0.006, 0.0062], [x, y - 0.034, z + 0.009, 0.0050]], 5, () => peg); } }); this.pegs = solid(new THREE.Mesh(g.done(), this.rope.material), false); this.pegs.frustumCulled = false; this.rope.add(this.pegs); }
  /**
   * `damp`: how wet each is, 0 to 1; `wind`: how hard it blows; `taken`: for each how far it has gone from the line to the arm (0 to 1);
   * `arm`: { at, along, right }: where it then lies: the middle of the lower arm, along it, and across.
   */
  show(clock, wind, damp, taken, arm = null) {
    const { nx, ny } = this, p = this.mesh.geometry.getAttribute('position'); let o = 0; PIECES.forEach((c, n) => { this.damp.value[n] = damp[n]; const D = damp[n], w0 = c.wide, L = c.long, k = taken[n], soft = smooth(k), blow = wind * mix(1, 0.22, D) * (0.65 + 0.35 * Math.sin(clock * 0.9 + n * 1.7) + 0.25 * Math.sin(clock * 2.3 + n)), side = cut[c.kind], span = w0 / 1.24;
      for (let j = 0; j <= ny; j += 1) for (let i = 0; i <= nx; i += 1, o += 1) { const u = i / nx, v = j / ny, a = (u - 0.5) * 2 * side(v), [lx, ly, lz] = this.line(c.at + a * span * 0.985), dy = v * L, pinch = 0.014 * (1 - v) ** 2 * Math.sin(Math.PI * clamp01(u)) * (side(v) > 0.3 ? 1 : 0.4), wave = Math.sin(clock * (3.1 + 0.7 * n) - v * 3.6 + u * 2.2 + n * 2) * 0.62 + Math.sin(clock * 5.3 - v * 5.2 - u * 3.1 + n) * 0.30, lift = blow * 0.55 * v * v, fold = (0.010 + 0.006 * D) * Math.sin(u * 19 + n * 2 + v * 1.6) * smooth(v * 3);
        let x = lx + 0.03 * blow * v * wave, y = ly - pinch - dy * (1 - 0.30 * lift * lift - 0.05 * Math.abs(wave) * blow * v), z = lz + 0.008 + fold + lift * L * 0.62 + wave * 0.075 * blow * v;
        if (soft > 0 && arm) { // Over the arm: half of it hangs before, half behind.
          const s = (v - 0.48) * L * 0.52, over = Math.min(1, Math.abs(s) / 0.05), q = (u - 0.5) * w0 * 0.36 * (2 * side(v)) + (n - 1) * 0.022, r = 0.034 + 0.009 * n, fall = Math.max(0, Math.abs(s) - 0.05), wob = 0.006 * Math.sin(u * 23 + n * 3) * over, sw = 0.012 * Math.sin(clock * 6 + n + s * 9) * fall / 0.2; const e = Math.sign(s) * (r * Math.sin(over * Math.PI * 0.5) + wob + sw), h = r * Math.cos(over * Math.PI * 0.5) - fall, f = mix(0, 1, soft), up = 0.10 * Math.sin(Math.PI * soft); x = mix(x, arm.at[0] + arm.along[0] * q + arm.right[0] * e, f); y = mix(y, arm.at[1] + arm.along[1] * q + h, f) + up * (1 - v); z = mix(z, arm.at[2] + arm.along[2] * q + arm.right[2] * e, f); }
        p.setXYZ(o, x, y, z); if (j === ny) { if (i === 1) this.hems[n][0].set(x, y, z); if (i === nx >> 1) this.hems[n][1].set(x, y, z); if (i === nx - 1) this.hems[n][2].set(x, y, z); } if (j === 0 && i === nx >> 1) this.tops[n].set(x, y, z); } });
    p.needsUpdate = true; this.mesh.geometry.computeVertexNormals();
  }
  meshes() { return [this.mesh, this.rope]; }
  remove() { for (const m of [this.mesh, this.rope, this.pegs]) m.geometry.dispose(); this.mesh.material.dispose(); this.rope.material.dispose(); this.mesh.removeFromParent(); this.rope.removeFromParent(); }
}
void U; void joined;
