/**
 * What the things of the rows in "Patterns" (rangoli.js) are made of: painted wood, clay from the wheel, fruit, brass. One
 * material for all of them; each corner says what it is made of, and the small life of the surface (the turning marks and the
 * white bands of a pot, the grain under the paint) is worked out where it is seen. Each kind of thing is one mesh, drawn as often as it
 * stands there; every one of them can light up by itself. Registers nothing.
 */
import { LIT } from './rangoli-patthar.js';
import { TAU, V, clamp01, mix, patch, picture, shady } from './rangoli-stuff.js';

/** kind, rough, metal, soft bright edge. */
export const OF = { paint: [0, 0.42, 0, 0.06], wood: [1, 0.6, 0, 0], clay: [2, 0.86, 0, 0.06], apple: [3, 0.36, 0, 0.12], banana: [4, 0.46, 0, 0.05], brass: [5, 0.2, 0.9, 0], leaf: [6, 0.55, 0, 0.2], petal: [8, 0.72, 0, 0.05], bloom: [6, 0.6, 0, 0.08], cloth: [7, 0.95, 0, 0.5], plain: [6, 0.6, 0, 0.05], glass: [6, 0.07, 0, 0.05] };
let one = null, skin = null;
export function maal() {
  if (one) return one; one = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1.1, side: THREE.DoubleSide, shadowSide: THREE.FrontSide });
  one.onBeforeCompile = (s) => {
    s.uniforms.uLow = LIT.low; s.uniforms.uTop = LIT.top; s.uniforms.uGenda = { value: (skin ??= picture('rangoli_genda.webp', { raw: true })) };
    s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec4 made; attribute float glow; attribute vec2 wrap; varying vec4 vMade; varying float vGlow; varying vec3 vOwn; varying vec2 vWrap;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvMade = made; vOwn = position; vWrap = wrap; vGlow = glow;']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>
varying vec4 vMade; varying float vGlow; varying vec3 vOwn; varying vec2 vWrap; uniform vec3 uLow, uTop; uniform sampler2D uGenda;
float hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float soft3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float high, dull;`], ['#include <color_fragment>', `#include <color_fragment>
  high = 0.0; dull = 0.0; float kind = floor(vMade.x + 0.5); vec3 o = vOwn;
  if (kind < 0.5) { float g = soft3(o * vec3(26.0, 130.0, 26.0)) - 0.5, w = soft3(o * 9.0 + 3.0) - 0.5; diffuseColor.rgb *= 1.0 + 0.05 * g + 0.10 * w; high = 0.0005 * g + 0.0006 * w; dull = 0.10 * w + 0.06 * g; }
  else if (kind < 1.5) { float g = soft3(o * vec3(22.0, 150.0, 22.0) + 4.0) - 0.5, r = sin(length(o.xz) * 260.0 + 5.0 * soft3(o * 14.0)); diffuseColor.rgb *= 1.0 + 0.32 * g + 0.10 * r; high = 0.0006 * g; }
  else if (kind < 2.5) {
    float lump = soft3(o * 16.0) - 0.5, fine = soft3(o * 90.0) - 0.5, turn = o.y + 0.006 * (soft3(vec3(vWrap.x * 5.0, 0.0, 2.0)) - 0.5), rings = sin(turn * 330.0 + 2.0 * lump) * 0.5 + 0.35 * sin(turn * 143.0 + 1.0), near = 1.0 - smoothstep(0.004, 0.012, fwidth(o.y));
    diffuseColor.rgb *= 1.0 + 0.34 * lump + 0.12 * fine + 0.05 * rings * near; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, 0.94, 0.80), clamp(lump * 1.6, 0.0, 1.0)); high = near * 0.0011 * rings + 0.0009 * fine;
    /* the bands of white lime, put on with a brush while it turned */ float a = vWrap.x, y = vWrap.y + 0.006 * sin(a * 6.2832 * 2.0 + 1.0) + 0.004 * sin(a * 6.2832 * 5.0), e = 0.008 + fwidth(y), brush = 0.78 + 0.4 * (soft3(vec3(a * 70.0, y * 90.0, 1.0)) - 0.3);
    float lines = max(1.0 - smoothstep(0.011, 0.011 + e, abs(y - 0.22)), 1.0 - smoothstep(0.011, 0.011 + e, abs(y - 0.60))), cell = abs(fract(a * 14.0) - 0.5) * 2.0, zig = 1.0 - smoothstep(0.018, 0.018 + e, abs(y - mix(0.30, 0.52, cell))), dots = 1.0 - smoothstep(0.024, 0.024 + e, length(vec2((abs(fract(a * 14.0 + 0.5) - 0.5)) * 0.42, y - 0.31))), rim = 1.0 - smoothstep(0.045, 0.045 + e, abs(y - 0.88));
    float white = clamp(max(max(lines, zig), max(dots, rim)), 0.0, 1.0) * step(0.5, vMade.w * 10.0) * brush; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.86, 0.74), white * 0.94); high += 0.0008 * white;
  } else if (kind < 3.5) {
    float a = atan(o.x, o.z), y = vWrap.y, run = soft3(vec3(cos(a) * 7.0, sin(a) * 7.0, y * 1.6)) * 0.6 + soft3(vec3(cos(a) * 22.0, sin(a) * 22.0, y * 2.6)) * 0.4, fine = soft3(vec3(cos(a) * 40.0, sin(a) * 40.0, y * 3.4 + 5.0)), pale = smoothstep(0.46, 0.80, run * 0.62 + fine * 0.38 + 0.16 * smoothstep(0.55, 0.95, y) + 0.06 * smoothstep(0.3, 0.0, y)), hole = 1.0 - smoothstep(0.022, 0.078, length(o.xz) + 0.018 * (fine - 0.5)); hole *= step(0.0, o.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.17, 0.03), pale * 0.46); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.36, 0.05) * mix(0.45, 1.0, smoothstep(0.0, 0.06, length(o.xz))), hole * 0.9); float speck = smoothstep(0.84, 0.96, soft3(o * 130.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.55, 0.26), 0.35 * speck); dull = 0.10 * (run - 0.5);
  } else if (kind < 4.5) {
    float k = vWrap.y, edge = abs(fract(vWrap.x * 5.0) - 0.5) * 2.0, fleck = smoothstep(0.66, 0.84, soft3(vec3(vWrap.x * 26.0, k * 34.0, 3.0))), tip = smoothstep(0.10, 0.02, k) + smoothstep(0.93, 0.985, k), green = smoothstep(0.24, 0.08, k) + smoothstep(0.80, 0.93, k); diffuseColor.rgb *= 1.0 + 0.12 * (soft3(o * 22.0) - 0.5) + 0.05 * edge; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.50, 0.08), 0.36 * clamp(green, 0.0, 1.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.15, 0.02), 0.55 * smoothstep(0.80, 0.97, edge + 0.3 * (soft3(vec3(floor(vWrap.x * 5.0 + 0.5), k * 15.0, 1.0)) - 0.5))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.13, 0.03), 0.6 * fleck * smoothstep(0.15, 0.4, k) * smoothstep(0.85, 0.6, k)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.05, 0.02), 0.85 * clamp(tip, 0.0, 1.0));
  } else if (kind < 5.5) { float r = length(o.xz), t = atan(o.x, o.z), ring = sin(r * 300.0) * (1.0 - smoothstep(0.0012, 0.004, fwidth(r))), beat = soft3(o * 34.0) - 0.5; high = 0.00005 * ring + 0.0006 * beat; dull = 0.10 * beat + 0.05 * ring; diffuseColor.rgb *= 1.0 + 0.16 * beat; void(t); }
  else if (kind > 7.5) { vec3 q = texture2D(uGenda, vWrap).rgb; vec3 own = diffuseColor.rgb; diffuseColor.rgb = own * mix(vec3(0.20, 0.10, 0.10), vec3(1.0), smoothstep(0.05, 0.85, q.r)) + own * vec3(0.10, 0.55, 0.5) * q.b * 0.5; high = 0.012 * q.g; dull = 0.1 * q.g; }
  else if (kind > 6.5) { float w = soft3(o * 60.0) - 0.5, v = soft3(o * 160.0) - 0.5; diffuseColor.rgb *= 1.0 + 0.24 * w + 0.22 * v; high = 0.0022 * w + 0.0018 * v; }
  diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.0));`.replace(' void(t);', '')],
    ['#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vMade.y + dull, 0.08, 1.0);'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = vMade.z;'],
    ['#include <normal_fragment_maps>', `{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec3 r1 = cross(q1, normal), r2 = cross(normal, q0); float det = dot(q0, r1); vec3 g = sign(det) * (dFdx(high) * r1 + dFdy(high) * r2); normal = normalize(abs(det) * normal - g * faceDirection); }`],
    ['#include <opaque_fragment>', `if (vMade.x > 4.5 && vMade.x < 5.5) { /* polished: the courtyard is mirrored in it, sky over arches over stone */
  vec3 R = (vec4(reflect(-geometryViewDir, normal), 0.0) * viewMatrix).xyz; float up = R.y, round = atan(R.x, R.z), day = dot(uLow, vec3(0.333)), arch = smoothstep(-0.25, 0.35, sin(round * 11.0) + 0.7 - smoothstep(-0.05, 0.30, up)); vec3 sky = mix(uLow * 1.05, mix(uTop, vec3(dot(uTop, vec3(0.333))), 0.7), 0.8 * smoothstep(0.25, 0.95, up)), wall = vec3(0.60, 0.30, 0.17) * mix(0.32, 1.25, arch) * day, stone = vec3(0.34, 0.13, 0.07) * day * mix(0.35, 1.0, smoothstep(-0.9, -0.1, up)), seen = mix(mix(stone, wall, smoothstep(-0.10, 0.0, up)), sky, smoothstep(0.26, 0.34, up)); vec3 tint = mix(vec3(1.0, 0.66, 0.22), vec3(1.0, 0.88, 0.62), pow(1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0), 4.0)); outgoingLight = seen * tint * 1.25 + min(reflectedLight.directSpecular, vec3(1.2)) * 0.8 + diffuseColor.rgb * 0.05; }
  /* the sun never washes a colour out: what is brighter than it can bear is held back, all three alike */ if (vMade.x < 4.5 || vMade.x > 5.5) { float most = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); float knee = vMade.x > 7.5 ? 0.62 : 0.36; if (most > knee) outgoingLight *= (knee + (most - knee) / (1.0 + 2.0 * (most - knee))) / most; }
  { float turned = pow(1.0 - clamp(dot(nonPerturbedNormal, geometryViewDir), 0.0, 1.0), 2.4), fall = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.333)) / max(0.06, dot(diffuseColor.rgb, vec3(0.333))); outgoingLight += vMade.w * turned * sqrt(max(diffuseColor.rgb, vec3(0.0))) * min(1.2, fall) * 0.5; outgoingLight += diffuseColor.rgb * vGlow * 0.5 + (vMade.x > 5.5 ? diffuseColor.rgb : vec3(1.0, 0.74, 0.30) * 0.8) * turned * vGlow; }\n#include <opaque_fragment>`]]);
  }; one.customProgramCacheKey = () => 'rangoli-maal'; return one;
}
export const letMaalGo = () => { one?.dispose(); skin?.dispose(); one = skin = null; };

/** Puts parts together: [geometry, matrix or null, colour or fn(x, y, z), what it is made of]. */
export function whole(parts) {
  let n = 0, f = 0; for (const [g] of parts) { n += g.attributes.position.count; f += g.index ? g.index.count : g.attributes.position.count; } const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), M = new Float32Array(n * 4), U = new Float32Array(n * 2), I = new Uint16Array(f), c = new THREE.Color(); let a = 0, b = 0;
  for (const [g, m, hue, of] of parts) { if (m) g.applyMatrix4(m); const p = g.attributes.position, q = g.attributes.normal, w = g.attributes.wrap ?? g.attributes.uv, k = OF[of]; for (let i = 0; i < p.count; i += 1) { const j = a + i, v = [p.getX(i), p.getY(i), p.getZ(i)]; P.set(v, j * 3); N.set([q.getX(i), q.getY(i), q.getZ(i)], j * 3); if (typeof hue === 'function') { const h = hue(...v, w ? w.getX(i) : 0, w ? w.getY(i) : 0); c.set(Array.isArray(h) ? h[0] : h); if (Array.isArray(h)) c.multiplyScalar(h[1]); } else c.set(hue); C.set([c.r, c.g, c.b], j * 3); M.set(k, j * 4); if (w) U.set([w.getX(i), w.getY(i)], j * 2); } if (g.index) for (let i = 0; i < g.index.count; i += 1) I[b + i] = g.index.getX(i) + a; else for (let i = 0; i < p.count; i += 1) I[b + i] = i + a; a += p.count; b += g.index ? g.index.count : p.count; g.dispose(); }
  const out = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['made', M, 4], ['wrap', U, 2]]) out.setAttribute(k, new THREE.BufferAttribute(v, s)); out.setIndex(new THREE.BufferAttribute(I, 1)); out.computeBoundingSphere(); return out;
}
/** A turned shape with `wrap` (round, up): [r, y] from below, a row that is there twice makes an edge. */
export function turned(rows, n = 32, { round = 0 } = {}) {
  const p = [], w = [], id = [], low = Math.min(...rows.map((r) => r[1])), tall = Math.max(...rows.map((r) => r[1])) - low || 1; let from = 0; const parts = []; for (let i = 1; i <= rows.length; i += 1) if (i === rows.length || (rows[i][0] === rows[i - 1][0] && rows[i][1] === rows[i - 1][1])) { parts.push(rows.slice(from, i)); from = i; } void round;
  for (const list of parts) { const o = p.length / 3; for (const [r, y] of list) for (let j = 0; j <= n; j += 1) { const a = (j / n) * TAU; p.push(Math.sin(a) * Math.max(r, 1e-4), y, Math.cos(a) * Math.max(r, 1e-4)); w.push(j / n, (y - low) / tall); } for (let i = 0; i < list.length - 1; i += 1) for (let j = 0; j < n; j += 1) { const a = o + i * (n + 1) + j, b = a + 1, c = a + n + 1, d = c + 1; if (list[i][0] > 1e-4) id.push(a, b, d); if (list[i + 1][0] > 1e-4) id.push(a, d, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('wrap', new THREE.Float32BufferAttribute(w, 2)); g.setIndex(id); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < p.length / 3; i += n + 1) { const a = [0, 1, 2].map((k) => N.array[i * 3 + k] + N.array[(i + n) * 3 + k]), l = Math.hypot(...a) || 1; for (let k = 0; k < 3; k += 1) N.array[i * 3 + k] = N.array[(i + n) * 3 + k] = a[k] / l; } return g;
}
/** A round line through points, `r(k)` thick; `wrap` (round, along). */
export function tube(line, r, { rows = 16, n = 8, flat = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(line.map((q) => V(...q))), p = [], w = [], id = [], fr = curve.computeFrenetFrames(rows, false); for (let i = 0; i <= rows; i += 1) { const k = i / rows, c = curve.getPointAt(k), R = r(k), a0 = fr.normals[i], b0 = fr.binormals[i]; for (let j = 0; j <= n; j += 1) { const a = (j / n) * TAU, x = Math.cos(a) * R, y = Math.sin(a) * R * flat; p.push(c.x + a0.x * x + b0.x * y, c.y + a0.y * x + b0.y * y, c.z + a0.z * x + b0.z * y); w.push(j / n, k); } } for (let i = 0; i < rows; i += 1) for (let j = 0; j < n; j += 1) { const a = i * (n + 1) + j, b = a + 1, c = a + n + 1, d = c + 1; id.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('wrap', new THREE.Float32BufferAttribute(w, 2)); g.setIndex(id); g.computeVertexNormals(); return g;
}

/**
 * A wide flat picture draws a ball at its side as an egg. `d`: the way from the eye to the thing, `f`: the way the eye looks. The thing is made thinner by just
 * as much away from the middle of the picture; it stays where it stands. Not in a headset: there it is right as it is.
 */
function lean(m, [d, f]) { const c = d[0] * f[0] + d[1] * f[1] + d[2] * f[2], r = f.map((v, q) => v - c * d[q]), l = Math.hypot(...r); if (l < 1e-4 || c < 0.3) return; const e = m.elements; for (let q = 0; q < 12; q += 4) { const k = ((e[q] * r[0] + e[q + 1] * r[1] + e[q + 2] * r[2]) * (c - 1)) / (l * l); for (let i = 0; i < 3; i += 1) e[q + i] += k * r[i]; } }
/** All of one kind of thing: one shape, drawn `many` times. `put(i, {at, turn, size, glow})` each frame, `hide(i)`. */
export class Many {
  constructor(set, geometry, many, { casts = true } = {}) { this.glow = new THREE.InstancedBufferAttribute(new Float32Array(many), 1); this.glow.setUsage(THREE.DynamicDrawUsage); geometry.setAttribute('glow', this.glow); this.mesh = shady(new THREE.InstancedMesh(geometry, maal(), many), casts, true); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = V(); this.s = V(); this.used = 0; set.add(this.mesh); }
  begin() { this.used = 0; }
  /** `turn`: [x, y, z] turned in this order, or a quaternion. `size`: one number or three. */
  put({ at, turn = null, size = 1, glow = 0, thin = null, tint = null }) { const i = this.used; if (i >= this.mesh.instanceMatrix.count || (Array.isArray(size) ? size[0] : size) < 0.002) return -1; this.used += 1; if (turn?.isQuaternion) this.q.copy(turn); else if (turn) this.q.setFromEuler(this.e.set(turn[0], turn[1], turn[2], 'YXZ')); else this.q.identity(); if (Array.isArray(size)) this.s.set(...size); else this.s.setScalar(size); this.m.compose(this.p.set(...at), this.q, this.s); if (thin) lean(this.m, thin); if (tint) this.mesh.setColorAt(i, tint); this.mesh.setMatrixAt(i, this.m); this.glow.array[i] = glow; return i; }
  end() { if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; this.mesh.count = this.used; this.mesh.visible = this.used > 0; this.mesh.instanceMatrix.needsUpdate = true; this.glow.needsUpdate = true; }
}
export { clamp01, mix };
