/**
 * The caterpillar of "How a butterfly grows" (madar.js), at every age: tiny and pale out of the egg, then in the black, white and yellow skin of the plain
 * tiger, with three pairs of soft black horns, six small legs in front, four pairs of holding feet and one pair at its end.
 *
 * `show` is told where its body goes: a line from its tail to its head, and which way its back looks. Everything on it is hung on that line, so it bends as a
 * soft thing bends. A WAVE runs through it from its tail to its head when it walks: each part in turn lets go, lifts, moves on and takes hold (`crawl`).
 * One unit of a corner's own place is the thickness of the body there. Registers nothing.
 */
import { TAU, V, clamp01, mix, patch, shady, smooth } from './madar-stuff.js';

const SEG = 12, ROWS = 62, ROUND = 16, NECK = 0.958;
/** How thick the body is, from tail (0) to neck (1), with a soft fold between two parts. */
const thick = (q) => { const f = (q * SEG) % 1, fold = Math.min(f, 1 - f); return (0.60 + 0.42 * Math.sin(Math.PI * clamp01(0.10 + 0.80 * q)) ** 0.8) * (1 - 0.115 * (1 - smooth(fold / 0.24))) * Math.sqrt(Math.min(1, q * 13)) * (1 - 0.22 * smooth((q - 0.9) / 0.1)); };

function shape() {
  const at = [], n = [], own = [], idx = [];   // at: q along the body, then side, up, ahead in body thicknesses; own: kind, two numbers, joint
  const put = (q, x, y, z, nx, ny, nz, kind, a = 0, b = 0, sway = 0) => { at.push(q, x, y, z); n.push(nx, ny, nz); own.push(kind, a, b, sway); return at.length / 4 - 1; };
  for (let i = 0; i <= ROWS; i += 1) for (let j = 0; j <= ROUND; j += 1) { const q = i / ROWS, a = (j / ROUND) * TAU, e = 0.004, r = thick(q), sl = (thick(Math.min(1, q + e)) - thick(Math.max(0, q - e))) / (2 * e); const flatter = Math.cos(a) < -0.4 ? 0.90 : 1; put(q * NECK, Math.sin(a) * r, Math.cos(a) * r * flatter, 0, Math.sin(a), Math.cos(a), -sl * 0.055, 0, q * SEG, a); }
  for (let i = 0; i < ROWS; i += 1) for (let j = 0; j < ROUND; j += 1) { const a = i * (ROUND + 1) + j, b = a + ROUND + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const ball = (q, c, r, kind, w, h, joint = 0) => { const from = at.length / 4; for (let i = 0; i <= h; i += 1) for (let j = 0; j <= w; j += 1) { const t = (i / h) * Math.PI, a = (j / w) * TAU, x = Math.sin(t) * Math.cos(a), y = Math.cos(t), z = Math.sin(t) * Math.sin(a); put(q, c[0] + x * r[0], c[1] + y * r[1], c[2] + z * r[2], x / r[0], y / r[1], z / r[2], kind, x, y, joint); } for (let i = 0; i < h; i += 1) for (let j = 0; j < w; j += 1) { const a = from + i * (w + 1) + j, b = a + w + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } };
  /** A soft limb: from `p` by way of `m` to `e`, thinner to its end. */
  const limb = (q, p, m, e, r0, r1, kind, rows, round, joint) => { const from = at.length / 4, a = V(...p), b = V(...m), c = V(...e), pt = (k) => a.clone().multiplyScalar((1 - k) ** 2).addScaledVector(b, 2 * k * (1 - k)).addScaledVector(c, k * k); for (let i = 0; i <= rows; i += 1) { const k = i / rows, o = pt(k), t = pt(Math.min(1, k + 0.02)).sub(pt(Math.max(0, k - 0.02))).normalize(), s = V(0.3, 0.2, 0.93).cross(t).normalize(), w = V().crossVectors(t, s), r = i === rows ? r1 * 0.35 : mix(r0, r1, k); for (let j = 0; j <= round; j += 1) { const g = (j / round) * TAU, d = s.clone().multiplyScalar(Math.cos(g)).addScaledVector(w, Math.sin(g)); put(q, o.x + d.x * r, o.y + d.y * r, o.z + d.z * r, d.x, d.y, d.z, kind, k, 0, joint * k); } } for (let i = 0; i < rows; i += 1) for (let j = 0; j < round; j += 1) { const u = from + i * (round + 1) + j, v = u + round + 1; idx.push(u, u + 1, v, v, u + 1, v + 1); } };
  // The head: joint 20 turns it. Eyes, jaws and short feelers go with it.
  ball(0.955, [0, 0.0, 0.10], [0.70, 0.74, 0.62], 1, 20, 14, 20); for (const s of [1, -1]) { ball(0.955, [s * 0.42, 0.12, 0.50], [0.215, 0.235, 0.17], 5, 12, 9, 20); ball(0.955, [s * 0.15, -0.56, 0.47], [0.17, 0.15, 0.15], 6, 8, 6, s > 0 ? 21 : 22); limb(0.955, [s * 0.36, -0.36, 0.55], [s * 0.46, -0.44, 0.72], [s * 0.50, -0.42, 0.84], 0.06, 0.035, 2, 3, 6, 0); }
  for (const s of [1, -1]) {
    for (const [seg, long, lean, w] of [[10.5, 1.75, 0.95, 1], [7.5, 1.05, 0.25, 0.8], [1.6, 1.2, -0.6, 0.9]]) { const q = (seg / SEG) * NECK; limb(q, [s * 0.42, 0.70, 0], [s * 0.60, 0.70 + long * 0.62, lean * 0.12], [s * 0.86, 0.70 + long, lean], 0.135 * w, 0.050 * w, 2, 7, 7, 1); }
    for (const [i, seg] of [11.5, 10.5, 9.5].entries()) limb((seg / SEG) * NECK, [s * 0.36, -0.62, 0], [s * 0.52, -0.92, 0.06], [s * 0.34, -1.12, 0.16], 0.15, 0.05, 3, 3, 6, 30 + i);
    for (const seg of [6.5, 5.5, 4.5, 3.5]) limb((seg / SEG) * NECK, [s * 0.42, -0.55, 0], [s * 0.50, -0.90, 0], [s * 0.42, -1.14, 0], 0.26, 0.24, 4, 3, 8, 0); limb((0.55 / SEG) * NECK, [s * 0.30, -0.35, 0], [s * 0.40, -0.75, -0.1], [s * 0.36, -1.02, -0.12], 0.30, 0.24, 4, 3, 8, 0);
  }
  return { at: new Float32Array(at), n: new Float32Array(n), own: new Float32Array(own), idx };
}
let once = null;

/** `u.age`: 0 out of the egg, 1 grown. `u.shut`: how far its eyes are shut (a blink). */
function skin(u) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, envMapIntensity: 0.6 }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec4 own; attribute vec3 home; varying vec4 vO; varying vec3 vH;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvO = own; vH = home;']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>\nvarying vec4 vO; varying vec3 vH; uniform float age; uniform float shut; uniform float jade; float wet; float glint;
float band(float f, float a, float b, float w) { return smoothstep(a - w, a + w, f) * (1.0 - smoothstep(b - w, b + w, f)); }
float hh(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y * 7.13); } float vv(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }`],
      ['#include <color_fragment>', `{
  vec3 night = vec3(0.022, 0.019, 0.024), white = vec3(0.60, 0.63, 0.57), yellow = vec3(0.80, 0.47, 0.025), pale = vec3(0.50, 0.545, 0.36), c = white; wet = 0.0; glint = 0.0; float ripe = smoothstep(0.10, 0.45, age);
  if (vO.x < 0.5) { float f = fract(vO.y), a = abs(atan(sin(vO.z), cos(vO.z))), w = max(fwidth(vO.y), 0.018), wob = 0.018 * sin(a * 5.0 + floor(vO.y) * 2.0); f += wob * step(0.1, f) * step(f, 0.9);
    float dark = max(band(f, 0.13, 0.235, w), max(band(f, 0.335, 0.62, w), band(f, 0.74, 0.86, w))); float thinw = band(f, 0.462, 0.492, w * 0.8); dark = max(dark * (1.0 - thinw * step(0.95, a)), 0.0);
    float sp = length(vec2((f - 0.478) / 0.125, (a - 0.72) / 0.27)); float spot = 1.0 - smoothstep(0.92, 1.08, sp); float low = band(a, 1.72, 2.12, 0.05) * band(f, 0.06, 0.94, 0.06) * (0.55 + 0.45 * vv(vec2(vO.y * 5.0, 1.0)));
    c = mix(white, night, dark * 0.97); c = mix(c, yellow, max(spot, low * 0.9)); c = mix(c, vec3(0.33, 0.36, 0.30), smoothstep(2.25, 2.7, a) * 0.7); vec3 young = mix(pale, pale * 0.72, 0.5 * dark); young = mix(young, vec3(0.22, 0.26, 0.10), 0.35 * band(a, 0.0, 0.35, 0.2)); c = mix(young, c, ripe); c *= 0.93 + 0.14 * vv(vec2(vO.y * 22.0, vO.z * 9.0)); wet = 0.12; c = mix(c, vec3(0.26, 0.50, 0.24), jade); }
  else if (vO.x < 1.5) { c = night * 1.7; wet = 0.55; }
  else if (vO.x < 2.5) { c = mix(night * 1.4, vec3(0.34, 0.035, 0.03), (1.0 - smoothstep(0.02, 0.24, vO.y)) * 0.8); c = mix(pale * 0.62, c, ripe); wet = 0.3; }
  else if (vO.x < 3.5) { c = night * 1.5; wet = 0.5; }
  else if (vO.x < 4.5) { c = mix(mix(white * 0.8, night, 0.35), night * 1.8, smoothstep(0.55, 0.75, vO.y)); c = mix(pale * 0.85, c, ripe); }
  else if (vO.x < 5.5) { vec3 q = normalize(vH); vec2 e = q.xy; float iris = 1.0 - smoothstep(0.66, 0.74, length(e - vec2(0.0, 0.0))), pupil = 1.0 - smoothstep(0.40, 0.48, length(e)); c = mix(vec3(0.80, 0.77, 0.67), mix(vec3(0.22, 0.095, 0.03), vec3(0.008), pupil), iris); glint = (1.0 - smoothstep(0.17, 0.24, length(e - vec2(-0.24, 0.32)))) + 0.55 * (1.0 - smoothstep(0.08, 0.13, length(e - vec2(0.24, -0.16)))); float lid = smoothstep(-0.05, 0.05, q.y - mix(1.2, -1.1, shut)); c = mix(c, night * 2.2, lid); glint *= 1.0 - lid; wet = 1.0; }
  else { c = vec3(0.05, 0.028, 0.018); wet = 0.6; }
  diffuseColor.rgb = c;
}`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.55, 0.16, wet);'],
      ['#include <opaque_fragment>', `{ float away = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); outgoingLight += (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * 0.35 * pow(away, 2.5);
#if NUM_DIR_LIGHTS > 0
  for (int i = 0; i < NUM_DIR_LIGHTS; i += 1) { float n = dot(normal, directionalLights[i].direction); outgoingLight += diffuseColor.rgb * directionalLights[i].color * RECIPROCAL_PI * (vO.x < 0.5 ? 0.35 : 0.1) * clamp(0.5 - abs(n), 0.0, 0.5); }
#endif
  outgoingLight += vec3(0.95) * glint; }
#include <opaque_fragment>`]]);
  }; m.customProgramCacheKey = () => 'madar-illi'; return m;
}

export class Illi {
  constructor(on) {
    once ??= shape(); const n = once.at.length / 4, g = this.g = new THREE.BufferGeometry(), home = new Float32Array(n * 3); for (let i = 0; i < n; i += 1) { const k = once.own[i * 4]; if (k === 1) home.set([once.at[i * 4 + 1] / 0.70, once.at[i * 4 + 2] / 0.74, once.at[i * 4 + 3]], i * 3); else if (k === 5) { const s = Math.sign(once.at[i * 4 + 1]); home.set([(once.at[i * 4 + 1] - s * 0.42) / 0.215, (once.at[i * 4 + 2] - 0.12) / 0.235, (once.at[i * 4 + 3] - 0.50) / 0.17], i * 3); } }
    this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('own', new THREE.BufferAttribute(once.own, 4)); g.setAttribute('home', new THREE.BufferAttribute(home, 3)); g.setIndex(once.idx);
    this.u = { age: { value: 1 }, shut: { value: 0 }, jade: { value: 0 } }; this.stuff = skin(this.u); this.mesh = shady(new THREE.Mesh(g, this.stuff), true, true); this.mesh.frustumCulled = false; on.add(this.mesh); this.head = V(); this.mid = V(); this.frames = Array.from({ length: 49 }, () => ({ p: V(), x: V(), y: V(), z: V(), r: 1, lift: 0 }));
  }
  get triangles() { return this.g.index.count / 3; }
  /**
   * `line(k)`: where the body is at `k` (0 tail, 1 head), `back(k)`: which way its back looks there; both give a Vector3. `r`: how thick; `crawl`: how many waves have gone through it, a number that grows
   * (each brings it on by `stride`, which `line` must have been told: see `wave`); `head`: [turn, nod, roll]; `jaw` 0 to 1; `horns` how they sway; `puff` 0 to 1 a round belly.
   */
  show({ line, back, r = 0.05, age = 1, crawl = 0, moving = 0, head = [0, 0, 0], jaw = 0, sway = 0, horn = 1, shut = 0, jade = 0, puff = 0, flare = 0 }) {
    this.u.age.value = age; this.u.shut.value = shut; this.u.jade.value = jade; const F = this.frames, N = F.length - 1, phase = crawl - Math.floor(crawl), top = -0.30 + 1.60 * phase;
    for (let i = 0; i <= N; i += 1) { const f = F[i], k = i / N; f.p.copy(line(k)); f.y.copy(back(k)); const w = moving * Math.max(0, 1 - Math.abs(k - top) / 0.30), h = smooth(w); f.lift = h; f.p.addScaledVector(f.y, r * 0.42 * h); f.r = r * (1 + 0.07 * h + puff * 0.25 * Math.sin(Math.PI * k) + flare * k * k * (1 + 0.10 * Math.sin(k * 40))); }
    for (let i = 0; i <= N; i += 1) { const f = F[i]; f.z.copy(F[Math.min(N, i + 1)].p).sub(F[Math.max(0, i - 1)].p).normalize(); f.y.addScaledVector(f.z, -f.y.dot(f.z)).normalize(); f.x.crossVectors(f.y, f.z); }
    const { at, n, own } = once, { pos, nor } = this, cs = head.map(Math.cos), sn = head.map(Math.sin), H = r * 0.98;
    for (let i = 0, c = at.length / 4; i < c; i += 1) {
      const a = i * 4, kind = own[a], joint = own[a + 3], k = at[a] * N, j = Math.min(N - 1, Math.floor(k)), t = k - j, A = F[j], B = F[j + 1]; let x = at[a + 1], y = at[a + 2], z = at[a + 3], nx = n[i * 3], ny = n[i * 3 + 1], nz = n[i * 3 + 2], R = mix(A.r, B.r, t);
      if (kind === 1 || kind === 5 || kind === 6 || (kind === 2 && at[a] > 0.95)) { // the head turns on its neck
        R = H; if (joint > 20.5) { const s = joint < 21.5 ? 1 : -1; x += s * 0.16 * jaw; y -= 0.05 * jaw; } let q = y * cs[1] - z * sn[1]; z = y * sn[1] + z * cs[1]; y = q; q = ny * cs[1] - nz * sn[1]; nz = ny * sn[1] + nz * cs[1]; ny = q; q = x * cs[0] + z * sn[0]; z = z * cs[0] - x * sn[0]; x = q; q = nx * cs[0] + nz * sn[0]; nz = nz * cs[0] - nx * sn[0]; nx = q; q = x * cs[2] - y * sn[2]; y = y * cs[2] + x * sn[2]; x = q; q = nx * cs[2] - ny * sn[2]; ny = ny * cs[2] + nx * sn[2]; nx = q;
      } else if (kind === 2) { const e = joint; const g = horn * (0.34 + 0.66 * clamp01(age / 0.55)); if (e > 0) { y = 0.70 + (y - 0.70) * g; z = z * g + 0.30 * e * e * Math.sin(sway + at[a] * 5) * g; x += 0.10 * e * e * Math.sin(sway * 1.3 + at[a] * 9) * Math.sign(x); } } else if (kind === 4) { y -= mix(A.lift, B.lift, t) * 0.10 * own[a + 1]; if (own[a + 1] > 0.5) y += mix(A.lift, B.lift, t) * 0.24; }
      const bx = mix(A.x.x, B.x.x, t), by = mix(A.x.y, B.x.y, t), bz = mix(A.x.z, B.x.z, t), ux = mix(A.y.x, B.y.x, t), uy = mix(A.y.y, B.y.y, t), uz = mix(A.y.z, B.y.z, t), fx = mix(A.z.x, B.z.x, t), fy = mix(A.z.y, B.z.y, t), fz = mix(A.z.z, B.z.z, t);
      x *= R; y *= R; z *= R; pos[i * 3] = mix(A.p.x, B.p.x, t) + bx * x + ux * y + fx * z; pos[i * 3 + 1] = mix(A.p.y, B.p.y, t) + by * x + uy * y + fy * z; pos[i * 3 + 2] = mix(A.p.z, B.p.z, t) + bz * x + uz * y + fz * z; nor[i * 3] = bx * nx + ux * ny + fx * nz; nor[i * 3 + 1] = by * nx + uy * ny + fy * nz; nor[i * 3 + 2] = bz * nx + uz * ny + fz * nz;
    }
    this.head.copy(F[N].p); this.mid.copy(F[N >> 1].p); this.g.getAttribute('position').needsUpdate = true; this.g.getAttribute('normal').needsUpdate = true;
  }
  remove() { this.g.dispose(); this.stuff.dispose(); }
}
/** How far the part `k` of the body has come (in strides) when `crawl` waves have gone through: first the tail moves on, the head last. */
export const wave = (crawl, k) => { const n = Math.floor(crawl), top = -0.30 + 1.60 * (crawl - n); return n + smooth((top - k) / 0.60 + 0.5); };
/** A smooth line through places, by its own length: `line(k)` goes evenly from its first (0) to its last (1). */
export function through(points, steps = 90) { const c = new THREE.CatmullRomCurve3(points, false, 'centripetal'), p = c.getPoints(steps), long = [0]; for (let i = 1; i < p.length; i += 1) long.push(long[i - 1] + p[i].distanceTo(p[i - 1])); const all = long.at(-1), at = (s, out = V()) => { const d = clamp01(s / all) * all; let i = 0, j = long.length - 1; while (j - i > 1) { const m = (i + j) >> 1; if (long[m] <= d) i = m; else j = m; } const e = (d - long[i]) / Math.max(1e-9, long[j] - long[i]); return out.copy(p[i]).lerp(p[j], e); }; return { all, at }; }
