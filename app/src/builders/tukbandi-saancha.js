/**
 * How the things people made are put together in "Rhyming words" (tukbandi.js): round bodies, plates and tubes gathered into one mesh of one material, each
 * corner with its own colour, how rough and how metal it is, and what the shader paints on it (`KIND`). Registers nothing.
 */
import { U, TAU, V, mix, patch, shady } from './tukbandi-stuff.js';

/** plain; windows with people behind them; the glass of a cockpit; silk with the flame's light in it; wicker; a light that shines by itself; a painted belly with a line over it (vT.y: how high over the belly's edge in widths of the line, vT.x: 0 teal, 1 cream). */
export const KIND = { plain: 0, windows: 1, glass: 2, silk: 3, wicker: 4, glow: 5, belly: 6 };
const C = new THREE.Color();
export class Mould {
  /** 1 for what is seen near; less for the copies that only fly far away. */
  static fine = 1;
  static few(n, least = 5) { return Math.max(least, Math.round(n * Mould.fine)); }
  constructor() { this.p = []; this.n = []; this.c = []; this.o = []; this.t = []; this.i = []; }
  /** Any shape of three.js. `m`: where it goes; `hue`: a colour or (x, y, z, u, v) to one. */
  add(g, hue, { m = null, rough = 0.5, metal = 0, kind = 0, uv = null } = {}) {
    const from = this.p.length / 3, P = g.getAttribute('position'), T = g.getAttribute('uv'), at = []; for (let i = 0; i < P.count; i += 1) at.push([P.getX(i), P.getY(i), P.getZ(i)]); if (m) g.applyMatrix4(m); if (!g.getAttribute('normal')) g.computeVertexNormals(); const N = g.getAttribute('normal');
    for (let i = 0; i < P.count; i += 1) { const u = T?.getX(i) ?? 0, v = T?.getY(i) ?? 0; this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); C.set(typeof hue === 'function' ? hue(...at[i], u, v) : hue); this.c.push(C.r, C.g, C.b); this.o.push(rough, metal, kind); this.t.push(...(uv ? uv(...at[i], u, v) : [u, v])); }
    const turn = m && m.determinant() < 0, I = g.index ? Array.from(g.index.array) : Array.from({ length: P.count }, (_, i) => i); for (let i = 0; i < I.length; i += 3) this.i.push(from + I[i], from + I[i + (turn ? 2 : 1)], from + I[i + (turn ? 1 : 2)]); g.dispose(); return this;
  }
  /** A round body along z: stations [z, half width, half height, how high its middle]. `round`: 2 is an egg's outline, more is squarer. */
  hull(list, hue, { across = 24, round = 2, inside = false, ...how } = {}) {
    across = Mould.few(across, 10); const p = [], uv = [], ix = [], n = list.length; list.forEach(([z, w, h, y = 0], i) => { for (let j = 0; j <= across; j += 1) { const a = (j / across) * TAU, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** round + Math.abs(s) ** round) ** (-1 / round); p.push(w * c * k, y + h * s * k, z); uv.push(i / (n - 1), j / across); } }); for (let i = 0; i < n - 1; i += 1) for (let j = 0; j < across; j += 1) { const a = i * (across + 1) + j, b = a + across + 1; ix.push(...((list[0][0] < list[n - 1][0]) !== inside ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); { const N = g.getAttribute('normal'); for (let i = 0; i < n; i += 1) { const a = i * (across + 1), b = a + across, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } } return this.add(g, hue, how);
  }
  /** A wing: from `a` to `b`, each { at: [x, y, z] of its front edge, long: how deep to the back (-z), thick }, round in front and sharp behind. */
  wing(a, b, hue, { rows = 6, ...how } = {}) {
    const R = 9, prof = Array.from({ length: R }, (_, i) => { const k = i / (R - 1); return [k * k * (3 - 2 * k) * 0.35 + k * 0.65, Math.sin(Math.PI * k ** 0.62) * (1 - 0.35 * k)]; }), ring = [...prof.map(([x, h]) => [x, h]), ...prof.slice(1, -1).reverse().map(([x, h]) => [x, -0.55 * h])], n = ring.length, p = [], uv = [], ix = [];
    for (let r = 0; r <= rows; r += 1) { const k = r / rows, at = [0, 1, 2].map((q) => mix(a.at[q], b.at[q], k)), l = mix(a.long, b.long, k), t = mix(a.thick, b.thick, k), side = Math.abs(b.at[0] - a.at[0]) > Math.abs(b.at[1] - a.at[1]); for (let j = 0; j <= n; j += 1) { const [x, h] = ring[j % n]; p.push(at[0] + (side ? 0 : h * t), at[1] + (side ? h * t : 0), at[2] - x * l); uv.push(k, x); } } for (let r = 0; r < rows; r += 1) for (let j = 0; j < n; j += 1) { const q = r * (n + 1) + j, s = q + n + 1; ix.push(q, s, q + 1, s, s + 1, q + 1); }
    const first = p.length / 3, e = rows * (n + 1); /* its end is closed */ for (let j = 0; j < n; j += 1) { p.push(...p.slice((e + j) * 3, (e + j) * 3 + 3)); uv.push(1, ring[j][0]); } for (let j = 1; j < n - 1; j += 1) ix.push(first, first + j, first + j + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); /* outward */ const q = (i) => V(...p.slice(i * 3, i * 3 + 3)), m = ix.length / 2 - (ix.length / 2) % 3, c = V().addVectors(V(...a.at), V(...b.at)).multiplyScalar(0.5); c.z -= (a.long + b.long) * 0.2; let sum = 0; for (let i = 0; i < m; i += 3) { const A = q(ix[i]), B = q(ix[i + 1]), D = q(ix[i + 2]), N = B.clone().sub(A).cross(D.clone().sub(A)); sum += N.dot(A.sub(c)); } if (sum < 0) for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.setIndex(ix); g.computeVertexNormals(); return this.add(g, hue, how);
  }
  tube(a, b, r, hue, how = {}) { const A = V(...a), B = V(...b), d = B.clone().sub(A), l = d.length(); return this.add(new THREE.CylinderGeometry(how.r2 ?? r, r, l, Mould.few(how.across ?? 7, 4)), hue, { ...how, m: new THREE.Matrix4().compose(A.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)) }); }
  ball(at, r, hue, how = {}) { const s = Array.isArray(r) ? r : [r, r, r]; return this.add(new THREE.SphereGeometry(1, Mould.few(how.across ?? 14), Mould.few(how.down ?? 10, 4)), hue, { ...how, m: new THREE.Matrix4().compose(V(...at), new THREE.Quaternion(), V(...s)) }); }
  /** A small person seen from far or behind glass: head with hair and a smile, shoulders in a shirt. It looks along +z. */
  person([x, y, z], s, { shirt = '#c9552e', skin = '#a5694a', hair = '#2a1a14', cap = null, turn = 0 } = {}) {
    const M = (px, py, pz, sx, sy, sz) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), turn), V(s, s, s)).multiply(new THREE.Matrix4().compose(V(px, py, pz), new THREE.Quaternion(), V(sx, sy, sz))), b = (c, ...m) => this.add(new THREE.SphereGeometry(1, Mould.few(12), Mould.few(9, 4)), c, { m: M(...m), rough: 0.75 });
    b(skin, 0, 0.62, 0, 0.27, 0.29, 0.26); b(hair, 0, 0.70, -0.055, 0.29, 0.27, 0.27); b(skin, 0, 0.56, 0.05, 0.245, 0.225, 0.235); b(shirt, 0, 0.1, 0, 0.36, 0.30, 0.22); b(skin, 0, 0.36, 0.01, 0.1, 0.12, 0.1); b(skin, 0, 0.55, 0.285, 0.035, 0.032, 0.03);
    for (const o of [1, -1]) { b('#1c120e', o * 0.098, 0.61, 0.262, 0.034, 0.045, 0.02); b('#fff6ea', o * 0.098 + 0.012, 0.628, 0.281, 0.010, 0.011, 0.006); b(shirt, o * 0.34, 0.04, 0.05, 0.11, 0.26, 0.12); b(skin, o * 0.27, 0.58, 0, 0.045, 0.06, 0.035); }
    this.add(new THREE.TorusGeometry(0.075, 0.014, 5, 10, 2.2), '#7d3328', { m: M(0, 0.50, 0.268, 1, 1, 1).multiply(new THREE.Matrix4().makeRotationZ(Math.PI + 0.47)), rough: 0.7 }); if (cap) { this.add(new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, 1.5), cap, { m: M(0, 0.69, -0.02, 0.305, 0.27, 0.30), rough: 0.45 }); b(cap, 0, 0.72, 0.22, 0.2, 0.022, 0.15); } return this;
  }
  /** All of it as one mesh. `u`: numbers the shader may ask for: `flame` (light in the silk). */
  mesh(u = {}, { glassy = false, casts = true } = {}) {
    const g = new THREE.BufferGeometry(); for (const [n, l, k] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['own', this.o, 3], ['uv2t', this.t, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, k)); g.setIndex(this.i); const m = shady(new THREE.Mesh(g, stuff(u, glassy)), casts, !glassy); this.triangles = this.i.length / 3; m.userData.triangles = this.triangles; return m;
  }
}
function stuff(u, glassy) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, transparent: glassy, depthWrite: !glassy, envMapIntensity: 0.75 }), own = m.userData.u = { flame: { value: 0 }, beat: U.beat, ...u };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own); s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec3 own; attribute vec2 uv2t; varying vec3 vOwn; varying vec2 vT;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvOwn = own; vT = uv2t;']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>
varying vec3 vOwn; varying vec2 vT; uniform float flame; uniform float beat; float dice1(float n) { return fract(sin(n * 127.1) * 43758.5453); } vec3 glow_; float rough_, metal_;
float disc(vec2 p, vec2 c, vec2 r, float w) { return smoothstep(1.0 + w, 1.0 - w, length((p - c) / r)); }`],
      ['#include <color_fragment>', `#include <color_fragment>
glow_ = vec3(0.0); rough_ = vOwn.x; metal_ = vOwn.y; int kind = int(vOwn.z + 0.5);
if (kind == 1) { // A row of round windows, in each somebody who looks out. vT: which window, and how high (0 to 1).
  float id = floor(vT.x); vec2 p = vec2(fract(vT.x) * 2.0 - 1.0, vT.y * 2.0 - 1.0); float w = max(fwidth(vT.x) * 2.0, fwidth(vT.y) * 2.0), r = pow(pow(abs(p.x / 0.62), 3.4) + pow(abs(p.y / 0.86), 3.4), 1.0 / 3.4), in_ = smoothstep(1.0 + w, 1.0 - w, r), rim = smoothstep(1.2 + w, 1.2 - w, r) * step(-0.5, id); float edge = step(0.0, vT.x) * step(vT.y, 1.0) * step(0.0, vT.y);
  float here = step(0.36, dice1(id + 71.0)), waves = step(abs(id - 3.0), 0.1) + step(abs(id - 7.0), 0.1); here = max(here, waves); float a = dice1(id + 3.0), b = dice1(id + 11.0), c = dice1(id + 29.0); vec2 h = vec2((b - 0.5) * 0.22 - 0.12 * waves, mix(-3.4, -0.14 + 0.16 * (c - 0.5), here)); vec3 skin = mix(vec3(0.42, 0.20, 0.105), vec3(0.60, 0.33, 0.19), a), hair = mix(vec3(0.030, 0.018, 0.013), vec3(0.10, 0.045, 0.02), c), cloth = b < 0.25 ? vec3(0.65, 0.14, 0.07) : b < 0.5 ? vec3(0.75, 0.42, 0.06) : b < 0.75 ? vec3(0.07, 0.26, 0.32) : vec3(0.36, 0.09, 0.24);
  vec3 room = mix(vec3(0.40, 0.27, 0.15), vec3(0.62, 0.46, 0.28), 0.5 + 0.5 * p.y), i_ = room; i_ = mix(i_, cloth, disc(p, vec2(h.x, h.y - 0.88), vec2(0.5, 0.52), w)); i_ = mix(i_, hair, disc(p, h + vec2(0.0, 0.10), vec2(0.385, 0.50), w)); i_ = mix(i_, skin, disc(p, h + vec2(0.0, -0.05), vec2(0.315, 0.40), w)); i_ = mix(i_, hair, disc(p, h + vec2(0.05 * (a - 0.5), 0.36), vec2(0.34, 0.17), w)); if (waves > 0.5) { vec2 g = vec2(0.40 + 0.09 * sin(beat * 7.0 + id * 2.0), 0.16); i_ = mix(i_, cloth, disc(p, vec2(0.44, -0.42), vec2(0.10, 0.34), w)); i_ = mix(i_, skin, disc(p, g, vec2(0.12, 0.17), w)); for (int k = -1; k <= 1; k += 1) i_ = mix(i_, skin, disc(p, g + vec2(0.085 * float(k), 0.19), vec2(0.036, 0.12), w * 2.0)); }
  for (int k = -1; k <= 1; k += 2) i_ = mix(i_, vec3(0.03, 0.016, 0.012), 0.85 * disc(p, h + vec2(0.120 * float(k) + 0.04 * (b - 0.5), -0.03), vec2(0.036, 0.052), w * 6.0)); { vec2 q = p - h - vec2(0.0, -0.15); float wide0 = mix(0.07, 0.125, c), smile = abs(length(q * vec2(1.0, mix(1.0, 1.35, a))) - wide0); i_ = mix(i_, vec3(0.34, 0.09, 0.06), 0.8 * smoothstep(0.022 + w, 0.008, smile) * smoothstep(-0.03, -0.07, q.y)); }
  i_ *= 1.0 - 0.45 * smoothstep(0.65, 1.0, r); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.44, 0.47), rim * edge * 0.55); diffuseColor.rgb = mix(diffuseColor.rgb, i_ * 0.72, in_ * edge); glow_ = i_ * 0.34 * in_ * edge; rough_ = mix(rough_, 0.18, in_ * edge);
} else if (kind == 4) { float u_ = vT.x * 64.0, v_ = vT.y * 15.0, row = floor(v_), over = sin((u_ + mod(row, 2.0)) * 3.1416), f = fract(v_), fade = 1.0 - smoothstep(0.35, 0.8, fwidth(v_)); diffuseColor.rgb *= mix(0.92, (0.62 + 0.5 * sqrt(max(0.0, 1.0 - pow(abs(f * 2.0 - 1.0), 2.6)))) * (0.88 + 0.2 * over), fade);
} else if (kind == 6) { float w = max(fwidth(vT.y), 0.02), a = smoothstep(-w, w, vT.y), b = smoothstep(1.0 - w, 1.0 + w, vT.y); diffuseColor.rgb = mix(mix(mix(vec3(0.0086, 0.162, 0.202), vec3(0.84, 0.75, 0.56), vT.x), vec3(0.76, 0.28, 0.018), a), diffuseColor.rgb, b);
} else if (kind == 5) { glow_ = diffuseColor.rgb; diffuseColor.rgb *= 0.2; }`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = rough_;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = metal_;'],
      ['#include <normal_fragment_maps>', `if (kind == 3) { // Cloth: between two seams it bulges, and small folds run in from every seam, slack near the mouth.
  float g = fract(vT.x * 16.0), slack = smoothstep(0.75, 0.05, vT.y), run = vT.y * 74.0 + 1.7 * sin(vT.y * 23.0 + floor(vT.x * 16.0) * 2.1), side = (g - 0.5) * 2.0, near_ = 1.0 - smoothstep(0.55, 1.1, fwidth(run)); vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition); vec2 tx = dFdx(vT), ty = dFdy(vT); vec3 up_ = normalize(dx * ty.x - dy * tx.x + 1e-6) * sign(tx.x * ty.y - ty.x * tx.y + 1e-9); float fold = cos(run + side * side * 2.4) * (0.10 + 0.30 * abs(side) * abs(side) + 0.22 * slack) * near_; normal = normalize(normal + up_ * fold * 0.62); vec3 across_ = normalize(cross(up_, normal) + 1e-6); normal = normalize(normal - across_ * side * 0.26);
  diffuseColor.rgb *= 1.0 - 0.30 * smoothstep(0.90, 1.0, abs(side)); }`],
      ['#include <emissivemap_fragment>', `totalEmissiveRadiance += glow_; if (kind == 3) { // Silk: the flame below lights it from within, most near the mouth; and the sun comes through.
  float low = 1.0 - vT.y; totalEmissiveRadiance += diffuseColor.rgb * vec3(1.3, 0.86, 0.46) * (0.05 + flame * (0.42 + 1.9 * low * low * low) * (0.86 + 0.14 * sin(vT.x * 100.53)));
#if NUM_DIR_LIGHTS > 0
  totalEmissiveRadiance += diffuseColor.rgb * directionalLights[0].color * max(0.0, -dot(normalize(vNormal), directionalLights[0].direction)) * 0.13;
#endif
}`],
      ...(glassy ? [['#include <opaque_fragment>', '{ float away = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); diffuseColor.a = clamp(0.16 + 0.6 * pow(away, 2.2) + dot(reflectedLight.directSpecular, vec3(0.4)), 0.0, 0.9); }\n#include <opaque_fragment>']] : [])]);
  }; m.customProgramCacheKey = () => `tukbandi-saancha${glassy ? 1 : 0}`; return m;
}
export const letGo = (o) => o.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
