/**
 * THE GROUND of "Sunny day and rainy day" (barkha.js): a village lane of trodden earth that comes past the child, dips, and goes
 * off between the rice fields to the hills; the yard before the house; banks with grass; the fields themselves, sunk a hand deep
 * with water standing between the plants.
 *
 * How high it is at a spot is one sum, `ground(x, z)`; feet, plants, water and rain ask it. What it looks like follows the weather:
 * dry and pale; then the marks of the first single drops, each a dark round that comes out sharp and spreads; then all of it dark and
 * shining, and the lane mirrors the sky. Numbers are those of the set (barkha-stuff.js, SIZE). Registers nothing.
 */
import { U, clamp01, lumps, mix, picture, quiet, share, smooth, weathered } from './barkha-stuff.js';
import { MIRROR } from './barkha-sky.js';

const line = (list) => (a) => { if (a >= list[0][0]) return list[0][1]; for (let i = 0; i < list.length - 1; i += 1) if (a > list[i + 1][0]) return mix(list[i][1], list[i + 1][1], smooth((list[i][0] - a) / (list[i][0] - list[i + 1][0]))); return list.at(-1)[1]; };
/** The middle of the lane, how far to the side, for each spot ahead (z); and half its width. */
export const laneAt = line([[7, -2.4], [3, -0.5], [0, 0.6], [-2.5, 1.0], [-5, 1.55], [-9, 2.7], [-15, 3.6], [-24, 2.0], [-38, 4.5], [-60, 7]]);
const halfAt = line([[3, 1.35], [-2.5, 1.2], [-5, 0.85], [-9, 0.72], [-60, 0.7]]);
/** The places where water comes to stand: across, ahead, how wide, how deep there, how far down. The first is THE puddle. */
export const HOLLOWS = [[1.17, -2.34, 0.92, 0.56, 0.105], [1.36, -3.95, 0.42, 0.55, 0.055], [1.75, -5.6, 0.30, 0.95, 0.06], [2.3, -7.6, 0.34, 1.2, 0.06], [2.75, -9.9, 0.5, 1.4, 0.06], [-0.7, 1.0, 0.5, 0.6, 0.06], [-1.6, 2.6, 0.6, 0.5, 0.06]];
/** When the puddle is full, and when it is dry. */
export const FULL = -0.022, DRY = -0.125; export const levelOf = (k) => mix(DRY, FULL, k);
/** How far a spot is out of the lane (less than 0: in it), and how far out of the yard round the house. */
const off = (x, z) => Math.abs(x - laneAt(z)) - halfAt(z) - 0.10 * (lumps(x * 1.6, z * 1.6, 4) - 0.5);
const yard = (x, z) => { const dx = Math.max(-5.6 - x, 0, x - (0.0 + 0.25 * Math.sin(z * 1.4))), dz = Math.max(-6.4 - z, 0, z - 4.2); return Math.hypot(dx, dz) - 0.2 + 0.25 * (lumps(x * 1.1, z * 1.1, 8) - 0.5); };
/** The walls of earth between the fields. */
const bund = (x, z) => { const a = 0.16, u = (x * Math.cos(a) - z * Math.sin(a)) / 7.5 + 0.13, v = (x * Math.sin(a) + z * Math.cos(a)) / 5.2 + 0.32, e = Math.min(Math.abs(u - Math.round(u)) * 7.5, Math.abs(v - Math.round(v)) * 5.2); return e + 0.05 * (lumps(x * 2, z * 2, 12) - 0.5); };
/** 0 on earth that is walked on, 1 in the middle of a field, and how much it is a bank between. */
export function kindOf(x, z) { const d = Math.min(off(x, z), yard(x, z)), b = bund(x, z), in_ = Math.min(d - 0.42, b - 0.20), field = smooth(in_ / 0.16), grass = smooth((d + 0.02) / 0.22) * (1 - field); return { d, field, grass, earth: 1 - smooth((d + 0.02) / 0.22), in_ }; }
export const FIELD = -0.17, WATER = -0.105;
export function ground(x, z) {
  const k = kindOf(x, z), soft = 0.030 * (lumps(x * 0.9, z * 0.9, 2) - 0.5) + 0.012 * (lumps(x * 3.3, z * 3.3, 3) - 0.5); let h = soft * (0.35 + 0.65 * smooth(k.d / 0.4)) + 0.045 * k.grass; for (const [a, b, w, l, deep] of HOLLOWS) { const q = Math.hypot((x - a) / w, (z - b) / l) + 0.16 * (lumps(x * 2.1, z * 2.1, 21) - 0.5); if (q < 1.25) h -= deep * smooth((1.18 - q) / 0.95); }
  // The two ruts of the carts, soft.
  if (k.d < 0) { const s = Math.abs(x - laneAt(z)); h -= 0.014 * Math.exp(-(((s - 0.52) / 0.12) ** 2)); } return mix(h, FIELD + 0.02 * (lumps(x * 5, z * 5, 9) - 0.5), k.field);
}

const NEAR = { x0: -6, x1: 6.4, z0: -11, z1: 4 };
export class Ground {
  constructor(set) {
    // Fine where the puddle is, wider away from it; round it all goes on in rings to where the far picture begins.
    const lines = (a, b, at) => { const list = [a]; while (list.at(-1) < b - 1e-6) { const v = list.at(-1); list.push(Math.min(b, v + at(v))); } if (list.at(-1) - list.at(-2) < 0.04) list.splice(-2, 1); return list; }, xs = lines(NEAR.x0, NEAR.x1, (v) => 0.112 + 0.28 * smooth((Math.abs(v - 1.1) - 1.0) / 1.4) + 0.46 * smooth((Math.abs(v - 1.0) - 2.6) / 2)), zs = lines(NEAR.z0, NEAR.z1, (v) => 0.088 + 0.30 * smooth((Math.abs(v + 2.35) - 0.65) / 1.7) + 0.46 * smooth((Math.abs(v + 2.4) - 3) / 3)), nx = xs.length, nz = zs.length, P = [], K = [], I = [];
    const put = (x, z) => { const k = kindOf(x, z), out = smooth((Math.hypot(x, z) - 14) / 20); P.push(x, ground(x, z) - 0.25 * out * 0, z); K.push(k.earth, k.grass, k.field, out); return P.length / 3 - 1; };
    for (let j = 0; j < nz; j += 1) for (let i = 0; i < nx; i += 1) { put(xs[i], zs[j]); if (i < nx - 1 && j < nz - 1) { const o = j * nx + i; I.push(o, o + nx, o + 1, o + 1, o + nx, o + nx + 1); } } this.inner = I.length;
    { const edge = []; for (let i = 0; i < nx; i += 1) edge.push([i, xs[i], zs[0]]); for (let j = 1; j < nz; j += 1) edge.push([j * nx + nx - 1, xs[nx - 1], zs[j]]); for (let i = nx - 2; i >= 0; i -= 1) edge.push([(nz - 1) * nx + i, xs[i], zs[nz - 1]]); for (let j = nz - 2; j > 0; j -= 1) edge.push([j * nx, xs[0], zs[j]]);
      const thin = edge.filter((_, i) => i % 3 === 0), M = thin.length, rows = 13; let last = thin.map((e) => e[0]); const c = [0.2, -3.5]; for (let r = 1; r <= rows; r += 1) { const k = r / rows, now = thin.map(([, x, z]) => { const l = Math.hypot(x - c[0], z - c[1]), far = mix(l, 54, k ** 2.2), s = far / l; return put(c[0] + (x - c[0]) * s, c[1] + (z - c[1]) * s); }); for (let i = 0; i < M; i += 1) { const j = (i + 1) % M; I.push(last[i], last[j], now[i], now[i], last[j], now[j]); } last = now; }
      // Between the fine edge and the first ring some points were left out: small triangles close it.
      for (let i = 0; i < edge.length; i += 3) for (let q = 1; q < 3; q += 1) { const a = edge[i], b = edge[(i + q) % edge.length], d = edge[(i + 3 > edge.length ? 0 : i + q + 1) % edge.length]; if (q + 1 > 3) continue; I.push(a[0], d[0], b[0]); } }
    const g = this.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(K, 4)); g.setIndex(P.length / 3 < 65536 ? new THREE.Uint16BufferAttribute(I, 1) : new THREE.Uint32BufferAttribute(I, 1)); g.computeVertexNormals(); this.xs = xs; this.zs = zs;
    const earth = picture('barkha_earth.webp', { repeat: true, srgb: false }), m = this.material = weathered(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96, envMapIntensity: 0 }), 'ground', { more: (s) => {
      s.uniforms.earthy = { value: earth }; s.uniforms.lawn = { value: picture('grass_color.jpg', { repeat: true }) }; share(s, ['level', 'rain', 'mirror']); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 kind; varying vec4 vKind; varying vec3 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = kind; vSpot = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vKind; varying vec3 vSpot; uniform sampler2D earthy, lawn, mirror, dice; uniform float level, rain; float film_ = 0.0, pond_ = 0.0, soak_ = 0.0; vec2 lean_ = vec2(0.0);
vec4 die(vec2 c, float o) { return texelFetch(dice, ivec2(mod(c + o, ${64}.0)), 0); }
/** The marks of single drops: in each square of the ground one falls, sooner or later. */
float marks(vec2 p, float size, float o, float much) { vec2 q = p / size, c = floor(q); float m = 0.0; for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) { vec2 g = floor(q - 0.5) + vec2(float(i), float(j)); vec4 r = die(g, o); float when = r.x * 0.96; if (when > much) continue; float grown = 0.72 + 0.28 * smoothstep(0.0, 0.10, much - when), d = length(q - g - 0.5 - (r.yz - 0.5) * 0.62) / (mix(0.13, 0.33, r.w * r.w) * grown); m = max(m, 1.0 - smoothstep(0.80, 1.06, d)); } return m; }
/** What the flat picture of the sky shows in a direction. */
vec3 seenIn(vec3 d, float rough) { float a = atan(d.x, -d.z), e = asin(clamp(d.y, 0.0, 1.0)); return textureLod(mirror, vec2(clamp(a / ${((MIRROR.side * Math.PI) / 90).toFixed(5)} + 0.5, 0.002, 0.998), clamp((e - ${((MIRROR.low * Math.PI) / 180).toFixed(5)}) / ${(((MIRROR.high - MIRROR.low) * Math.PI) / 180).toFixed(5)}, 0.004, 0.996)), rough).rgb; }`)
        .replace('#include <map_fragment>', `{ vec2 p = vSpot.xz; vec4 A = texture2D(earthy, p / 1.55), B = texture2D(earthy, p.yx / 6.7 + 0.37); float wide = texture2D(earthy, p / 23.0 + 0.11).r; vec3 grass = texture2D(lawn, p / 1.1).rgb; float tuft = texture2D(lawn, p / 3.7 + 0.2).g;
  float e_ = vKind.x, g_ = vKind.y, f_ = vKind.z, mixed = (A.a - 0.5) * 0.9 + (B.r - 0.5) * 0.9; e_ = smoothstep(0.30, 0.70, e_ + mixed * 0.55); f_ = smoothstep(0.35, 0.65, f_ + (A.a - 0.5) * 0.3);
  // Trodden earth, pale where feet and wheels go, redder at its sides.
  vec3 c = mix(vec3(0.150, 0.082, 0.042), vec3(0.262, 0.166, 0.094), clamp(0.5 + (A.r - 0.5) * 1.1 + (B.r - 0.5) * 1.5, 0.0, 1.0)); c *= mix(vec3(0.94, 0.90, 0.86), vec3(1.06, 1.05, 1.04), smoothstep(0.3, 0.7, wide)); c *= 0.80 + 0.40 * A.r;
  vec3 lawn_ = mix(vec3(0.042, 0.078, 0.013), vec3(0.105, 0.130, 0.028), clamp(grass.g * 2.1 - 0.1 + (wide - 0.5), 0.0, 1.0)) * (0.62 + 1.5 * grass.g) ; lawn_ = mix(lawn_, c * 0.8, 0.30 * smoothstep(0.5, 0.75, B.r)); vec3 mud = vec3(0.16, 0.115, 0.066) * (0.75 + 0.5 * A.r); c = mix(mix(lawn_, c, e_), mud, f_);
  // Far out one sees no single plant: only the green of the fields.
  float gust = 0.5 + 0.5 * sin(p.x * 0.33 + p.y * 0.21 - beat * 1.3 + 2.0 * wide); vec3 rice = mix(vec3(0.050, 0.096, 0.013), vec3(0.105, 0.152, 0.025), clamp(wide * 1.1 - 0.1 + 0.25 * gust + 0.35 * (B.r - 0.5), 0.0, 1.0)); c = mix(c, rice, vKind.w * smoothstep(0.2, 0.8, vKind.z));
  float high = A.a * 0.6 + B.a * 0.4, take = clamp(wet * 1.25 - 0.12 * high, 0.0, 1.0), drops = max(marks(p, 0.085, 3.0, spots), marks(p + 0.031, 0.052, 21.0, spots * 0.92 - 0.06)); soak_ = max(take, drops * (1.0 - 0.35 * g_)); float under = level - vSpot.y; soak_ = max(soak_, smoothstep(-0.028, -0.006, under - 0.012 * (high - 0.5)) * step(0.001, wet + spots)); soak_ *= 1.0 - f_;
  float l_ = dot(c, vec3(0.3, 0.6, 0.1)); c = max(mix(vec3(l_), c, 1.0 + 0.22 * soak_), vec3(0.0)) * mix(1.0, mix(0.58, 0.72, g_ * (1.0 - e_)), soak_); diffuseColor.rgb = c;
  lean_ = ((A.gb - 0.5) * mix(1.5, 0.5, take) + (B.gb - 0.5) * 0.5) * (1.0 - 0.6 * f_); film_ = take * smoothstep(0.62, 0.30, high + 0.20 * (1.0 - wet)) * e_ * (1.0 - f_); pond_ = f_ * (1.0 - vKind.w); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.30, soak_ * 0.75);').replace('#include <normal_fragment_maps>', `{ vec3 n = normalize(vec3(-lean_.x * 0.55, 1.0, -lean_.y * 0.55) + (inverseTransformDirection(normal, viewMatrix) - vec3(0.0, 1.0, 0.0))); normal = normalize((viewMatrix * vec4(n, 0.0)).xyz); }`)
        .replace('#include <opaque_fragment>', `{ /* wet earth and the water of the fields see the sky */ vec3 see = normalize(vAt_ - cameraPosition); float wave_ = exp(-length(vSpot) * 0.16), wave = wave_ * 0.018 * sin(vSpot.x * 21.0 + beat * 1.7) + wave_ * 0.018 * sin(vSpot.z * 26.0 - beat * 2.1 + vSpot.x * 7.0); vec3 n = normalize(vec3(-lean_.x * mix(0.30, 0.03, max(film_, pond_)) + wave * pond_, 1.0, -lean_.y * mix(0.30, 0.03, max(film_, pond_)) + wave * pond_)); vec3 r = reflect(see, n); r.y = abs(r.y); float up = clamp(-dot(see, n), 0.0, 1.0), much = 0.025 + 0.975 * pow(1.0 - up, 5.0); float of = max(pond_ * 0.42, soak_ * mix(0.30, 1.0, film_)); outgoingLight = mix(outgoingLight, seenIn(r, mix(4.5, 2.2, max(film_, pond_))), clamp(much * of * 1.25, 0.0, 0.92)); }
#include <opaque_fragment>`); } });
    const mesh = this.mesh = quiet(new THREE.Mesh(g, m), true, false); mesh.renderOrder = -10; set.add(mesh);
  }
  remove() { this.geometry.dispose(); this.material.dispose(); }
}
void clamp01; void U;
