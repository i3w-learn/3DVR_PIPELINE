/**
 * The red sandstone of Humpty's fort: one stuff for walls, carvings and the low
 * wall he sits on, and the few tools the mason needs.
 *
 * STONE. Every block has its own red: brick, rose, liver, now and then a buff
 * one. A photograph of a slab with fine beds lies on it (`paving`), rain has
 * drawn dark streaks down from the top, the edges are worn and catch the light,
 * sand and dust lie at the foot. `cut` says how a piece is worked:
 *   0  a wall laid of squared blocks; the joints are drawn, their edges rounded
 *   1  one carved piece, no joints        2  white marble, laid in
 *   3  a real block by itself (the low wall): close to the child, with more to see
 *   4  the floor: big worn slabs with sand between them
 *   5  burnt clay off the potter's wheel, with a painted band
 *
 * THE LONG SHADOW. In the morning the wall on the left still has the sun behind it: its shadow, with the shape of its
 * toothed top, lies over that side of the court (`wallShade`). It is worked out, for nothing so far away throws a real one.
 *
 * LEAF SHADE. A tree out of sight behind the child's left shoulder lets the sun
 * through in spots that move (`SHADE`, also used by the ground).
 */
import { groundMap } from '../scene/ground-material.js';
import { cloudNoise } from './manghar-sky.js';
import { place } from './terrain.js';
import { clamp01, mix, smooth, some, TAU } from './sawan-stuff.js';

/** What all of the place goes by: the clock, the wind, how far it is towards evening (0 morning, 1 gold). */
export const U = { beat: { value: 0 }, wind: { value: 0.4 }, gold: { value: 0 }, spots: { value: null }, high: { value: new THREE.Color('#9cc4ec') }, low: { value: new THREE.Color('#ffdca6') } };
export const freshNoise = () => { U.spots.value = cloudNoise(); };
export const quiet = (mesh, takes = true) => { mesh.userData.castShadow = false; mesh.userData.receiveShadow = takes; return mesh; };

/** Spots of sun through leaves on the court; `p`: a place as the set counts. */
export const SHADE = `float leafShade(vec3 p) { vec2 q = p.xz + vec2(-0.95, 0.95) * p.y * -0.62; float near = smoothstep(5.2, 1.6, length((q - vec2(-1.7, -1.6)) * vec2(0.8, 1.0))); if (near <= 0.0) return 1.0;
  vec2 w = vec2(sin(beat * 0.7), cos(beat * 0.53)) * 0.018 * (0.4 + wind); float a = texture2D(spots, q * 0.23 + w).g, b = texture2D(spots, q * 0.61 - w * 1.7 + 0.3).b, c = texture2D(spots, q * 0.11 + 0.2 + w * 0.5).r; float leaf = smoothstep(0.34, 0.62, a * 0.62 + b * 0.3 + c * 0.28); return mix(1.0, mix(0.5, 1.0, leaf), near); }
float wallShade(vec3 p) { float away = p.x + 6.62, y = p.y + max(away, 0.0) * mix(1.06, 0.36, gold), z = p.z + away * 0.55, f = abs(fract(z / 0.54) - 0.5) * 2.0, top = 4.12 + 0.5 * smoothstep(0.95, 0.35, f), soft = 0.03 + 0.035 * max(away, 0.0); return smoothstep(-soft, soft, y - top); }`;

let stone = null;
export function stoneStuff() {
  if (stone) return stone;
  const m = stone = new THREE.MeshStandardMaterial({ vertexColors: true, map: groundMap('paving_color.jpg', 1, THREE.SRGBColorSpace), roughness: 0.94 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cut; varying vec2 vCut; varying vec3 vOn; varying vec3 vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = cut; vOn = position; vUp = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp float;
varying vec2 vCut; varying vec3 vOn; varying vec3 vUp; uniform sampler2D spots; uniform float beat; uniform float wind; uniform float gold;
${SHADE}
vec2 tip = vec2(0.0); float sun0 = 1.0;
float h11(float n) { return fract(sin(n * 127.1) * 43758.5453); }`)
      .replace('#include <map_fragment>', `{
  float kind = floor(vCut.x + 0.5), own = vCut.y; vec2 p = vMapUv; float px = max(fwidth(p.x), fwidth(p.y)); vec3 n0 = texture2D(spots, p * 0.19).rgb, n1 = texture2D(spots, p * vec2(0.83, 0.71) + 0.37).rgb, n2 = texture2D(spots, p * vec2(3.1, 3.7) + own).rgb;
  float joint = 0.0, worn = 0.0, id = own;
  if (kind < 0.5 || kind > 3.5) {
    bool floorOf = kind > 3.5; float rowH = floorOf ? 0.66 : 0.42, row = floor(p.y / rowH), w = mix(0.62, 1.05, h11(row + 3.0)) * (floorOf ? 1.25 : 1.0), x = p.x / w + h11(row) * 7.0, col = floor(x); id = fract(h11(row * 7.3 + col * 3.1) + own); vec2 f = vec2((x - col) * w, p.y - row * rowH), e = min(f, vec2(w, rowH) - f); float jag = (n2.g - 0.5) * (floorOf ? 0.026 : 0.012), d = min(e.x, e.y) + jag; if (floorOf) d -= 0.007;
    joint = 1.0 - smoothstep(0.004, 0.009 + px * 1.1, d); joint *= clamp(0.012 / max(px, 0.0001), 0.4, 1.0); worn = 1.0 - smoothstep(0.004, 0.032, d); tip = vec2(e.x < e.y ? sign(f.x - w * 0.5) : 0.0, e.x < e.y ? 0.0 : sign(f.y - rowH * 0.5)) * worn * 0.75 + (vec2(h11(id * 91.0), h11(id * 57.0)) - 0.5) * 0.13;
  }
  vec2 at = p * vec2(0.8, 0.86) + vec2(id * 7.3, id * 3.7); float bed = dot(texture2D(map, at).rgb, vec3(0.333)), bed2 = dot(texture2D(map, at * 2.7 + 0.31).rgb, vec3(0.333)); float grain = (bed * 0.65 + bed2 * 0.35) / 0.52;
  vec3 red = mix(vec3(0.385, 0.118, 0.057), vec3(0.475, 0.168, 0.085), smoothstep(0.1, 0.8, id)); red = mix(red, vec3(0.53, 0.27, 0.155), smoothstep(0.84, 0.95, id) * 0.8); red = mix(red, vec3(0.25, 0.07, 0.04), smoothstep(0.13, 0.03, id) * 0.8);
  red *= mix(0.8, 1.17, smoothstep(0.55, 1.35, grain)); red = mix(red, red * vec3(1.12, 1.18, 1.22), (n0.r - 0.5) * 0.9); red *= 0.84 + 0.32 * n1.r;
  // Beds of paler sand in the stone, and small pits.
  float line = texture2D(spots, vec2(p.x * 0.2 + id, p.y * 2.3 + id * 5.0)).g; red = mix(red, vec3(0.56, 0.29, 0.17), 0.13 * smoothstep(0.6, 0.88, line)); float pit = smoothstep(0.8, 0.94, n2.b) * smoothstep(0.02, 0.004, px); red *= 1.0 - 0.24 * pit;
  if (kind > 2.5 && kind < 3.5) { vec3 f = texture2D(spots, p * 9.0 + own * 3.0).rgb; vec3 g0 = texture2D(spots, p * 23.0 + own).rgb; red *= 0.9 + 0.2 * f.r * n1.b; red *= 0.93 + 0.14 * g0.g; red *= 1.0 - 0.14 * smoothstep(0.78, 0.96, f.b); float hewn = sin((p.x * 0.8 + p.y) * 210.0 + n2.r * 9.0) * smoothstep(0.35, 0.6, n1.g); tip += (f.rg - 0.5) * 0.3 + (g0.rb - 0.5) * 0.2 + (n2.rg - 0.5) * 0.3 + hewn * 0.07; } else tip += (n2.rg - 0.5) * 0.22;
  if (kind > 5.5) { vec3 c0 = texture2D(spots, p * 13.0 + own).rgb, c1 = texture2D(spots, p * 31.0).rgb; red = mix(vec3(0.43, 0.27, 0.165), vec3(0.6, 0.41, 0.265), n2.r) * (0.82 + 0.36 * c1.g); red = mix(red, vec3(0.36, 0.13, 0.07), 0.6 * smoothstep(0.68, 0.8, c0.b)); red = mix(red, vec3(0.105, 0.13, 0.035) * (0.7 + 0.9 * c1.r), 0.8 * smoothstep(0.52, 0.66, n1.g * 0.6 + n0.b * 0.4)); tip += (c0.rg - 0.5) * 0.7; } else if (kind > 4.5) { vec3 c0 = texture2D(spots, vec2(vOn.x + vOn.z, vOn.y * 0.7) * 1.7 + own).rgb; red = mix(vec3(0.43, 0.15, 0.07), vec3(0.56, 0.235, 0.12), c0.g) * (0.93 + 0.1 * sin(vOn.y * 260.0 + c0.r * 5.0)) * (0.8 + 0.3 * n2.r); red = mix(red, vec3(0.62, 0.42, 0.3), 0.35 * smoothstep(0.55, 0.8, c0.b)); float high = p.y, a = p.x; float white = smoothstep(0.0035, 0.002, abs(high - 0.235)) + smoothstep(0.0035, 0.002, abs(high - 0.275)) + smoothstep(0.004, 0.0025, abs(high - 0.255 - 0.012 * (abs(fract(a * 22.0) - 0.5) * 4.0 - 1.0))); red = mix(red, vec3(0.78, 0.7, 0.58), 0.75 * min(1.0, white) * step(own, 0.8) * (0.6 + 0.5 * c0.r)); }
  if (kind > 1.5 && kind < 2.5) red = mix(vec3(0.74, 0.66, 0.55), vec3(0.6, 0.5, 0.4), n1.g) * (0.86 + 0.2 * grain);
  // Rain has drawn dark streaks down; sand lies on what looks up, and blows against the foot.
  float streak = smoothstep(0.5, 0.86, texture2D(spots, vec2(p.x * 0.75, p.y * 0.05) + 0.17).g) * smoothstep(0.3, 0.7, n0.g); if (kind < 0.5) red *= 1.0 - 0.4 * streak; red = mix(red, vec3(0.6, 0.36, 0.22) * (0.75 + 0.4 * n2.r), clamp(smoothstep(0.55, 0.95, vUp.y) * 0.42 + 0.42 * smoothstep(0.75, 0.05, vOn.y) * n1.g, 0.0, 0.7));
  if (kind < 3.5) red = mix(red, mix(vec3(0.15, 0.045, 0.028), vec3(0.42, 0.235, 0.14), smoothstep(0.45, 0.75, n1.b)), joint * 0.8); red *= 1.0 + 0.2 * worn * (1.0 - joint);
  if (kind > 3.5) { float drift = smoothstep(0.5, 0.8, n0.r * 0.6 + n1.g * 0.4 + 0.14 * n2.r), sand = max(joint * 0.92, max(drift * 0.42, worn * 0.3 * n1.b)); vec3 dust = vec3(0.54, 0.31, 0.185) * (0.82 + 0.3 * n2.r) * (0.9 + 0.2 * texture2D(spots, p * 11.0).r); red = mix(red * 1.1, dust, clamp(0.12 + sand, 0.0, 0.94)); red *= 1.0 - 0.42 * joint * smoothstep(0.35, 0.7, n2.b); tip *= 1.0 - 0.7 * sand; }
  sun0 = leafShade(vOn) * mix(wallShade(vOn), 1.0, 0.06); diffuseColor.rgb *= red; }`)
      .replace('#include <normal_fragment_maps>', `{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vMapUv), s1 = dFdy(vMapUv); vec3 a1 = cross(q1, normal), a0 = cross(normal, q0), T = a1 * s0.x + a0 * s1.x, B = a1 * s0.y + a0 * s1.y; float big = max(dot(T, T), dot(B, B)); if (big > 0.0) normal = normalize(normal + (T * tip.x + B * tip.y) * inversesqrt(big) * faceDirection); }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directDiffuse *= sun0; reflectedLight.directSpecular *= 0.18 * sun0; reflectedLight.indirectSpecular *= 0.0;');
  };
  m.customProgramCacheKey = () => 'kila-stone'; return m;
}
export const forgetStone = () => { stone?.map?.dispose?.(); stone?.dispose(); stone = null; };

/* --------------------------------------------------------- the mason's tools -- */

/**
 * Pieces of stone as one mesh. Each: { g, m, cut, tint, ao(x, y, z, normal), own, flat }.
 * The stone's picture lies on a piece in metres, from the side it is most turned to; `flat` keeps the piece's own `uv`,
 * `turned` says that its corners go round the other way.
 */
export function lay(list, { casts = false, takes = true } = {}) {
  const at = [], uv = [], normal = [], paint = [], cut = [], index = [], P = new THREE.Vector3(), N = new THREE.Vector3(), c = new THREE.Color();
  list.flat(9).forEach(({ g, m = null, cut: kind = 1, tint = '#ffffff', ao = null, own = null, flat = false, turned = false }, one) => {
    if (!g.index) { const n = g.getAttribute('position').count; g.setIndex(Array.from({ length: n }, (_, i) => i)); }
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), t = g.getAttribute('uv'), b = at.length / 3, id = own ?? (kind === 0 ? 0 : some(one, 3.1));
    for (let i = 0; i < p.count; i += 1) {
      P.fromBufferAttribute(p, i); N.fromBufferAttribute(n, i); const from = kind === 0 || flat ? 0 : id * 9; let U0 = null; if (flat) U0 = [t.getX(i), t.getY(i)]; else if (kind !== 0) U0 = Math.abs(N.y) > 0.6 ? [P.x, P.z] : Math.abs(N.x) > 0.6 ? [P.z, P.y] : [P.x, P.y];
      if (m) { P.applyMatrix4(m); N.transformDirection(m); } U0 ??= Math.abs(N.y) > 0.6 ? [P.x, P.z] : Math.abs(N.x) > 0.6 ? [P.z, P.y] : [P.x, P.y];
      uv.push(U0[0] + from, U0[1] + from * 0.7); at.push(P.x, P.y, P.z); normal.push(N.x, N.y, N.z); c.set(tint).multiplyScalar(ao ? ao(P.x, P.y, P.z, N) : 1); paint.push(c.r, c.g, c.b); cut.push(kind, id);
    }
    const l = g.index.array; for (let i = 0; i < l.length; i += 3) index.push(b + l[i], b + l[i + (turned ? 2 : 1)], b + l[i + (turned ? 1 : 2)]); g.dispose();
  });
  const g = new THREE.BufferGeometry(); for (const [k, l, n] of [['position', at, 3], ['normal', normal, 3], ['color', paint, 3], ['uv', uv, 2], ['cut', cut, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); g.setIndex(index);
  const mesh = quiet(new THREE.Mesh(g, stoneStuff()), takes); mesh.userData.castShadow = casts; return mesh;
}
export const box = (w, h, d, x, y, z, more = {}) => ({ g: new THREE.BoxGeometry(w, h, d), m: place(x, y, z, more.turn ?? {}), ...more });
/** A flat piece cut to an outline (x, y), with holes; its face looks to +z. */
export const slab = (outline, z = 0, holes = [], more = {}) => { const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))); for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y)))); const g = new THREE.ShapeGeometry(s); g.translate(0, 0, z); return { g, ...more }; };
/** The inner side of a cut: from the outline back by `deep`. It looks inwards, or outwards if `out`. */
export function reveal(line, z, deep, { out = false, closed = false, ...more } = {}) {
  const at = [], uv = [], index = [], pts = closed ? [...line, line[0]] : line; let long = 0; pts.forEach(([x, y], i) => { if (i) long += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]); at.push(x, y, z, x, y, z - deep); uv.push(0, long, deep, long); });
  for (let i = 0; i < pts.length - 1; i += 1) { const a = i * 2; index.push(...(out ? [a, a + 2, a + 1, a + 1, a + 2, a + 3] : [a, a + 1, a + 2, a + 1, a + 3, a + 2])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); const h = g.toNonIndexed(); h.computeVertexNormals(); g.dispose(); return { g: h, flat: true, ...more };
}
/** The line of a pointed arch from its left foot to its right foot: `w` wide, its curve from `spring` up to `top`; `foot` how high it begins; with `cusps`, a row of small bows along it. */
export function arch(x0, w, foot, spring, top, { n = 14, cusps = 0, deep = 0.05 } = {}) {
  const half = [], h = w / 2, H = top - spring; for (let i = 0; i <= n; i += 1) { const s = (i / n) ** 1.35, x = -h * (1 - s), y = spring + H * (0.86 * (1 - (1 - s) ** 2.5) ** 0.62 + 0.14 * s); half.push([x, y]); }
  if (cusps) { const long = half.map((p, i) => (i ? Math.hypot(p[0] - half[i - 1][0], p[1] - half[i - 1][1]) : 0)), all = long.reduce((a, b) => a + b, 0); let s = 0; half.forEach((p, i) => { s += long[i]; const k = Math.abs(Math.sin((s / all) * Math.PI * cusps)), q = half[Math.min(n, i + 1)], o = half[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1; p[2] = [(q[1] - o[1]) / l, -(q[0] - o[0]) / l, deep * (1 - k)]; }); half.forEach((p) => { const [a, b, d] = p.pop(); p[0] = Math.min(0, p[0] + a * d); p[1] += b * d; }); }
  return [[-h, foot], ...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y]), [h, foot]].map(([x, y]) => [x0 + x, y]);
}
/** A band laid along an outline, between it and the same line `wide` further out. */
export function band(inner, outer, z, more = {}) { const at = [], index = []; inner.forEach(([x, y], i) => { at.push(x, y, z, outer[i][0], outer[i][1], z); }); for (let i = 0; i < inner.length - 1; i += 1) { const a = i * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals(); const n = g.getAttribute('normal'); if (n.getZ(0) < 0) { const l = g.index.array; for (let i = 0; i < l.length; i += 3) { const t = l[i]; l[i] = l[i + 1]; l[i + 1] = t; } g.computeVertexNormals(); } return { g, ...more }; }
/** Turned on a wheel: [radius, height] from below up. `ribs`: folds round it. */
export function lathe(line, sides = 16, { ribs = 0, deep = 0.05 } = {}) {
  const g = new THREE.LatheGeometry(line.map(([r, y]) => new THREE.Vector2(r, y)), sides), p = g.getAttribute('position'); if (ribs) { for (let i = 0; i < p.count; i += 1) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 - deep * (1 - Math.abs(Math.sin((a * ribs) / 2))); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); } return g;
}
/** The toothed top of a wall: pointed shields side by side, from a to b (places [x, z]) at height y; they look to the side where the court is. */
export function teeth([ax, az], [bx, bz], y, { w = 0.42, h = 0.62, gap = 0.12, deep = 0.24, faces = 1 } = {}) {
  const far = Math.hypot(bx - ax, bz - az), n = Math.floor(far / (w + gap)), turn = Math.atan2(-(bz - az), bx - ax), out = [], q = w / 2, line = [[-q, 0], [-q, h * 0.52], [-q * 0.62, h * 0.74], [0, h], [q * 0.62, h * 0.74], [q, h * 0.52], [q, 0]];
  for (let i = 0; i < n; i += 1) { const k = (i + 0.5) / n, m = place(mix(ax, bx, k), y, mix(az, bz, k), { ry: turn + (faces < 0 ? Math.PI : 0) }), ao = (_, yy) => mix(0.72, 1.08, clamp01((yy - y) / h)); out.push({ ...slab(line, deep / 2), m, ao, cut: 1 }, { ...reveal(line, deep / 2, deep, { out: true }), m, ao, cut: 1 }); }
  return out;
}
export { clamp01, mix, place, smooth, some, TAU };
