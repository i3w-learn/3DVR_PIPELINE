/**
 * What cloth, brass and wet things are made of in "Bandar Mama". One cloth for all: threads that go over and under each
 * other, soft creases, a bright edge of fluff, and the low sun that comes through it from behind; the pattern is woven
 * in, not printed on: it is worked out from how many metres a thread lies round (uv.x) and from the hem (uv.y).
 */
import { SUN } from './amrai-jagah.js';

export const NOISE = `float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
// A line that stays soft and even however far away it is: 1 within 'w' of 0.
float line(float d, float w) { float a = fwidth(d) + 1e-5; return clamp((w - abs(d)) / a + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / a + 0.15); }
float near0(float x, float p) { return (fract(x / p + 0.5) - 0.5) * p; }`;

/** The patterns: `c` is the cloth's colour, `gold` how much of it is metal thread, `m` metres round and from the hem. */
const WOVEN = {
  // The cloth on the table: cream cotton, a broad red border with small temples, and two thin lines over it.
  mez: `c = vec3(0.56, 0.46, 0.33); float y = m.y; float band = line(y - 0.044, 0.018), tooth = abs(near0(m.x, 0.026)) * 1.5; float temple = step(y, 0.095) * clamp((0.0215 - tooth - (y - 0.061)) / (fwidth(y) + 0.0006), 0.0, 1.0) * step(0.061, y); float two = line(y - 0.018, 0.0022) + line(y - 0.1, 0.0016) + line(y - 0.106, 0.0008); c = mix(c, vec3(0.235, 0.011, 0.012), clamp(band + temple + two, 0.0, 1.0)); float seed0 = line(y - 0.044, 0.0035) * step(0.3, fract(m.x / 0.013)); c = mix(c, vec3(0.52, 0.28, 0.06), seed0 * 0.8); gold = seed0 * 0.6;`,
  // The cloth over the feast: rose red with small tied rings of yellow and a golden edge.
  chunri: `c = vec3(0.50, 0.018, 0.085); vec2 q = vec2(near0(m.x + 0.0325 * mod(floor(m.y / 0.065 + 0.5), 2.0), 0.065), near0(m.y, 0.065)); float d0 = length(q); c = mix(c, vec3(0.82, 0.50, 0.075), clamp((0.0105 - d0) / (fwidth(d0) + 0.0008), 0.0, 1.0)); c = mix(c, vec3(0.50, 0.018, 0.085), clamp((0.0045 - d0) / (fwidth(d0) + 0.0008), 0.0, 1.0)); float e0 = min(min(m.x, 0.995 - m.x), min(m.y, 0.588 - m.y)), hem0 = 1.0 - smoothstep(0.026, 0.028, e0); c = mix(c, vec3(0.62, 0.33, 0.06), hem0); gold = 0.6 * hem0;`,
  // His pajama: broad white, broad blue, and a thin blue thread in the middle of the white.
  dhari: `c = vec3(0.70, 0.66, 0.58); float x = near0(m.x, 0.044); float blue = line(x, 0.0098); float thinB = line(abs(x) - 0.0168, 0.0011); c = mix(c, vec3(0.032, 0.095, 0.30), max(blue, 0.85 * thinB)); c = mix(c, vec3(0.30, 0.42, 0.60), line(x, 0.0014) * 0.7); { /* The band through which the string goes, sewn down with a blue thread; and the seam of the hem. */ float bd = smoothstep(0.6918, 0.6930, m.y); c = mix(c, vec3(0.66, 0.60, 0.48) * (0.90 + 0.14 * sin(m.x * 330.0)), bd); float st = step(0.35, fract(m.x / 0.0075)); c = mix(c, vec3(0.032, 0.095, 0.30), max(line(m.y - 0.6965, 0.0011) * st, line(m.y - 0.7255, 0.0009) * st)); c = mix(c, vec3(0.032, 0.095, 0.30), 0.85 * line(m.y - 0.2150, 0.0010) * st); c *= 1.0 - 0.35 * line(m.y - 0.6915, 0.0016); }`,
  // His kurta: saffron, with small woven dots; at the hem a border of maroon and gold.
  kesar: `c = vec3(0.60, 0.165, 0.010); vec2 q = vec2(near0(m.x + 0.02 * mod(floor(m.y / 0.04 + 0.5), 2.0), 0.04), near0(m.y, 0.04)); float dot0 = clamp((0.0042 - length(q * vec2(1.0, 0.8))) / (fwidth(m.y) + 0.0004), 0.0, 1.0); c = mix(c, vec3(0.80, 0.42, 0.08), 0.62 * dot0 * step(0.06, m.y)); float y = m.y, band = line(y - 0.024, 0.017), edge = line(y - 0.024, 0.0195) - band, zig = line(y - 0.024 - 0.008 * (abs(near0(m.x, 0.016)) / 0.008 * 2.0 - 1.0), 0.0014); c = mix(c, vec3(0.150, 0.007, 0.016), band); c = mix(c, vec3(0.60, 0.33, 0.075), clamp(edge + zig * band, 0.0, 1.0)); gold = clamp(edge + zig * band, 0.0, 1.0) * 0.8; if (m.x < 1.3 && m.y > 0.34) { float px = m.x - 0.275, slit = line(px, 0.0135) * step(0.38, m.y), rim0 = max(line(abs(px) - 0.0125, 0.0014) * step(0.38, m.y), line(m.y - 0.38, 0.0014) * line(px, 0.0138)), neck0 = smoothstep(0.538, 0.5395, m.y), rim1 = line(m.y - 0.541, 0.0014) + line(m.y - 0.5565, 0.0013), but = length(vec2(px, mod(m.y - 0.402, 0.040) - 0.020)), knob = clamp((0.0056 - but) / (fwidth(m.y) + 0.0003), 0.0, 1.0) * step(0.402, m.y) * step(m.y, 0.522); c = mix(c, vec3(0.150, 0.007, 0.016), max(slit, neck0)); float g0 = clamp(rim0 + rim1 + knob, 0.0, 1.0); c = mix(c, vec3(0.66, 0.37, 0.085) * (1.0 + 0.5 * knob * smoothstep(0.004, 0.0, but)), g0); gold = max(gold, g0 * 0.8); }`,
  // The rug on the bench: broad stripes, dull blue, sand and brick, along its length.
  dari: `float x = fract(m.y / 0.12); c = vec3(0.30, 0.23, 0.145); c = mix(c, vec3(0.045, 0.075, 0.105), line(x - 0.25, 0.13)); c = mix(c, vec3(0.20, 0.05, 0.03), line(x - 0.7, 0.07)); c = mix(c, vec3(0.33, 0.25, 0.15), line(x - 0.7, 0.012));`,
  // Plain soft cotton in the colour of the material.
  sada: 'c = diffuseColor.rgb;',
};

/** `kind`: which weave; `thin`: how much of the light behind comes through it. */
export function clothStuff(kind, { color = '#ffffff', thin = 0.5, crease = 1, folds = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.88, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }), u = { sun: { value: SUN }, glow: { value: 0 }, dusk: { value: 0 }, thin: { value: thin }, crease: { value: crease } }; m.envMapIntensity = 0.9; m.userData = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vM; varying float vDeep; ${folds ? 'attribute float deep;' : 'const float deep = 0.0;'}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = uv; vDeep = deep;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp float; varying vec2 vM; varying float vDeep; uniform vec3 sun; uniform float glow; uniform float dusk; uniform float thin; uniform float crease; float gold = 0.0; ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 m = vM; vec3 c; ${WOVEN[kind]}
    // Threads: seen from close by only.
    vec2 th = m / 0.0021; float far = clamp(1.3 - 1.6 * max(fwidth(th.x), fwidth(th.y)), 0.0, 1.0), over = step(0.5, fract((floor(th.x) + floor(th.y)) * 0.5)); vec2 e = abs(fract(th) - 0.5) * 2.0; float t = mix(e.x, e.y, over); c *= 1.0 + far * (0.12 - 0.34 * t * t); c *= 0.94 + 0.12 * n2(vec2(m.x * 9.0, m.y * 70.0)); diffuseColor.rgb = c * mix(vec3(1.0), vec3(0.42, 0.30, 0.26), clamp(-vDeep, 0.0, 1.0)) * (1.0 + 0.16 * clamp(vDeep, 0.0, 1.0)) * (gl_FrontFacing ? 1.0 : 0.6); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.88, 0.36, gold);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.75 * gold;')
      .replace('#include <normal_fragment_maps>', `{ // Small creases, mostly along the hang of the cloth.
  vec2 q = vM * vec2(30.0, 9.0) + 0.7 * vec2(n2(vM * 21.0), n2(vM * 17.0 + 4.0)); float a = n2(q), b = n2(q + vec2(0.12, 0.0)), d = n2(q + vec2(0.0, 0.12)); vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); vec2 dx = dFdx(vM), dy = dFdy(vM); vec3 T = r1 * dx.x + r2 * dy.x, B = r1 * dx.y + r2 * dy.y; float big = max(dot(T, T), dot(B, B)); T *= big > 0.0 ? inversesqrt(big) : 0.0; B *= big > 0.0 ? inversesqrt(big) : 0.0; normal = normalize(normal - (T * (b - a) + B * (d - a)) * 1.5 * crease * faceDirection); }`)
      .replace('#include <opaque_fragment>', `{ vec3 v0 = normalize(vViewPosition), s0 = normalize((viewMatrix * vec4(sun, 0.0)).xyz); float away = pow(1.0 - clamp(abs(dot(normal, v0)), 0.0, 1.0), 2.6), through = pow(max(0.0, dot(-v0, s0)), 4.0); vec3 fall = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse; float l = dot(fall, vec3(0.333)) / max(0.03, dot(diffuseColor.rgb, vec3(0.333)));
  outgoingLight += sqrt(max(diffuseColor.rgb, vec3(0.0))) * away * 0.42 * min(1.2, l) + diffuseColor.rgb * vec3(1.0, 0.5, 0.18) * thin * (0.35 * through + 0.9 * away * through) * (1.0 - dusk) + diffuseColor.rgb * vec3(1.0, 0.75, 0.45) * 0.3 * glow; }
#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => `amrai-kapda-${kind}-${folds ? 1 : 0}`; return m;
}

/** Brass that is scoured with ash before every feast: bright, with small dents from the hammer and a little brown in its hollows. `tint`: other metals. */
export function brassStuff({ tint = '#e0a94a', rough = 0.24, beaten = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: tint, metalness: 1, roughness: rough, side: THREE.DoubleSide, shadowSide: THREE.FrontSide }), u = { glow: { value: 0 }, beaten: { value: beaten } }; m.envMapIntensity = 1.25; m.userData = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWhere;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWhere = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp float; uniform mat3 normalMatrix; varying vec3 vWhere; uniform float glow; uniform float beaten; ${NOISE}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n  float old = smoothstep(0.52, 0.8, n3(vWhere * 26.0) * 0.6 + n3(vWhere * 71.0) * 0.4); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.55, 0.42, 0.3), 0.5 * old);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness + 0.22 * old + 0.05 * n3(vWhere * 190.0);')
      .replace('#include <normal_fragment_maps>', `{ vec3 p = vWhere * 52.0; float e = 0.12, a = n3(p); vec3 g = vec3(n3(p + vec3(e, 0.0, 0.0)) - a, n3(p + vec3(0.0, e, 0.0)) - a, n3(p + vec3(0.0, 0.0, e)) - a) / e; vec3 q = normalMatrix * g; normal = normalize(normal - 0.085 * beaten * (q - normal * dot(q, normal))); }`)
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * glow * vec3(0.5, 0.36, 0.16);\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'amrai-brass'; return m;
}

/** Many shapes as one: [{ geometry, matrix }]. */
export function join(parts) {
  let n = 0, f = 0; for (const { geometry: g } of parts) { n += g.getAttribute('position').count; f += g.index ? g.index.count : g.getAttribute('position').count; }
  const at = new Float32Array(n * 3), normal = new Float32Array(n * 3), uv = new Float32Array(n * 2), index = new Uint32Array(f); let a = 0, b = 0;
  for (const { geometry: g, matrix } of parts) { if (matrix) g.applyMatrix4(matrix); const c = g.getAttribute('position').count; at.set(g.getAttribute('position').array, a * 3); normal.set(g.getAttribute('normal').array, a * 3); if (g.getAttribute('uv')) uv.set(g.getAttribute('uv').array, a * 2); if (g.index) for (let i = 0; i < g.index.count; i += 1) index[b + i] = g.index.getX(i) + a; else for (let i = 0; i < c; i += 1) index[b + i] = i + a; b += g.index ? g.index.count : c; a += c; g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(at, 3)); out.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); out.setIndex(new THREE.BufferAttribute(n > 65535 ? index : Uint16Array.from(index), 1)); return out;
}
/** Where a thing stands: x, y, z, and how it is turned and how large. */
const O = new THREE.Object3D();
export function spot(x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, s = 1 } = {}) { O.position.set(x, y, z); O.rotation.set(rx, ry, rz, 'YXZ'); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s); O.updateMatrix(); return O.matrix.clone(); }
