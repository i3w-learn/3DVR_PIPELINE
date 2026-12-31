/**
 * The mason of the haveli in "Patterns" (rangoli.js): the stone and the lime of the courtyard, and how the morning sun comes
 * into it. Shapes carry their own colour, lie on the pictures of stone in true metres, and all of one kind is one mesh.
 *
 * The sun comes over the right wing. A shadow picture that is fine enough for the holes of the stone screen (the jaali) would be
 * far too large, so what the right wing does to the light is worked out for every spot on the screen (`sunlit`): the line from the
 * spot to the sun meets the plane of the wing, and there is a wall, a hole of the screen or the open air. The further away, the
 * softer the edge. Only the children and the things on the bench throw their shadows in the usual way. Registers nothing.
 */
import { TAU, V, clamp01, mix, numbers, patch, picture, shady, smooth, some } from './rangoli-stuff.js';

/** The plane of the right wing: where it stands, how high it is, from which z it is open to the front; the screens in it as [z from, z to, y from, y to]. */
/** The courtyard behind the bench lies on a terrace, so much higher than the ground before it: so one sees its arches over the low wall. */
export const LIFT = 1.25;
export const WING = { x: 5.2, high: 5.75, open: -2.75, screens: [[-5.4, -3.3, 3.3, 5.1], [-7.35, -5.85, 3.3, 5.1]] };
/** One cell of the screen is as wide as this (metres). */
export const CELL = 0.3;
/** How much stone is at a place of the screen's pattern: below 0 there is a hole (u, v in cells). Stars of eight points and a small cross between four of them. */
export function lattice(u, v) {
  const f = (x) => x - Math.floor(x) - 0.5, x = f(u), y = f(v), a = Math.max(Math.abs(x), Math.abs(y)), b = (Math.abs(x) + Math.abs(y)) * Math.SQRT1_2, star = Math.min(a, b) - 0.29, X = 0.5 - Math.abs(x), Y = 0.5 - Math.abs(y), cross = Math.min(Math.max(X - 0.055, Y - 0.15), Math.max(Y - 0.055, X - 0.15)); return Math.min(star, cross);
}

/** What the light of the courtyard is made of; rangoli-roshni.js sets it. `run`: a soft band of light that goes along the arches (its x, half its width, how strong). `tiles`: the same for the floor, tile by tile. */
export const LIT = { to: { value: V(0.72, 0.4, 0.56).normalize() }, home: { value: new THREE.Matrix4() }, holes: { value: null }, run: { value: new THREE.Vector3(-99, 0.8, 0) }, tiles: { value: new THREE.Vector3(-99, 0.8, 0) }, hue: { value: new THREE.Color('#ffd27a') }, air: { value: new THREE.Vector4(1, 0.9, 0.8, 0.3) }, low: { value: V(1, 0.9, 0.8) }, top: { value: V(0.2, 0.4, 0.8) } };
const holes = () => (LIT.holes.value ??= numbers(128, 128, (u, v) => { const k = clamp01(0.5 - lattice(u, v) * 26); return [k, k, k, 1]; }, { repeat: true }));

const VARY = 'varying vec3 vPlace;\n', HERE = `
  { vec4 spot = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  spot = instanceMatrix * spot;
#endif
  vPlace = (uHome * (modelMatrix * spot)).xyz; }`;
const screens = WING.screens.map(([a, b, c, d]) => `s += box(q, vec4(${a.toFixed(3)}, ${b.toFixed(3)}, ${c.toFixed(3)}, ${d.toFixed(3)}), soft) * hole;`).join(' ');
const SUN = `${VARY}uniform vec3 uTo; uniform sampler2D uHoles; uniform vec3 uRun; uniform vec3 uHue; uniform vec4 uAir;
float box(vec2 q, vec4 r, float s) { return smoothstep(r.x - s, r.x + s, q.x) * (1.0 - smoothstep(r.y - s, r.y + s, q.x)) * smoothstep(r.z - s, r.z + s, q.y) * (1.0 - smoothstep(r.w - s, r.w + s, q.y)); }
/* How much of the sun comes past the right wing to a spot. */
float sunHere(vec3 p) {
  float t = (${WING.x.toFixed(3)} - p.x) / max(uTo.x, 0.02); if (t < 0.02) return 1.0; vec3 w = p + uTo * t; vec2 q = w.zy - vec2(0.0, ${LIFT.toFixed(3)}); float soft = 0.012 + 0.011 * t;
  float far = length(uTo.xz) * t; vec2 st = q / ${CELL.toFixed(3)}; float hole = textureLod(uHoles, st, clamp(log2(max(1.0, soft * 128.0 / ${CELL.toFixed(3)} * 0.55)), 0.0, 5.0)).r;
  float s = smoothstep(${WING.high.toFixed(3)} - soft, ${WING.high.toFixed(3)} + soft, q.y); s = max(s, smoothstep(${WING.open.toFixed(3)} - soft, ${WING.open.toFixed(3)} + soft, q.x)); ${screens} return min(s, 1.0);
}
`;
/**
 * Let a material take the sun past the right wing. `more(shader)` may add to it. `run`: how strongly the light that goes along the arches shows on it.
 * `night`: what of its own colour glows once the lamps burn.
 */
export function sunlit(material, { name, more = null, run = 0, front = true } = {}) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTo: LIT.to, uHome: LIT.home, uHoles: { value: holes() }, uRun: LIT.run, uHue: LIT.hue, uAir: LIT.air });
    shader.vertexShader = patch(shader.vertexShader, [['#include <common>', `#include <common>\n${VARY}uniform mat4 uHome;`], ['#include <project_vertex>', `#include <project_vertex>${HERE}`]]);
    const lights = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); if (UNROLLED_LOOP_INDEX == 0) directLight.color *= sunIn;');
    shader.fragmentShader = patch(shader.fragmentShader, [['#include <common>', `#include <common>\n${SUN}`], ['#include <lights_fragment_begin>', `float sunIn = ${front ? 'sunHere(vPlace)' : '1.0'};\n${lights}`]]);
    if (run) shader.fragmentShader = patch(shader.fragmentShader, [['#include <opaque_fragment>', `{ float r = (vPlace.x - uRun.x) / uRun.y; outgoingLight += diffuseColor.rgb * uHue * (uRun.z * ${run.toFixed(2)} * exp(-r * r)); }\n#include <opaque_fragment>`]]);
    /* the morning air before what is far away */ shader.fragmentShader = patch(shader.fragmentShader, [['#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, uAir.rgb, uAir.a * smoothstep(4.6, 8.4, -vPlace.z) * smoothstep(0.1, 1.0, vPlace.y));\n#include <opaque_fragment>']]);
    more?.(shader);
  };
  material.customProgramCacheKey = () => `rangoli-${name}`; return material;
}

/* ------------------------------------------------------------ materials -- */

/** The stone screen of the right wing: one flat piece; its stars are cut out where it is drawn, and one sees how thick the stone is. */
const jaali = (m) => sunlit(Object.assign(m, { side: THREE.DoubleSide, alphaToCoverage: true }), { name: 'jaali', more: (s) => { s.fragmentShader = patch(s.fragmentShader, [['varying vec3 vPlace;', 'varying vec3 vPlace; uniform mat4 uHome;'], ['#include <map_fragment>', `#include <map_fragment>
  { vec3 to = normalize((vec4(-vViewPosition, 0.0) * viewMatrix).xyz); to = mat3(uHome) * to; vec2 st = (vPlace.zy - vec2(0.0, ${LIFT.toFixed(3)})) / ${CELL.toFixed(3)}, by = to.zy / max(abs(to.x), 0.08) * ${(0.09 / CELL).toFixed(3)}; float w = clamp(length(fwidth(st)) * 6.0, 0.02, 0.5), a = texture2D(uHoles, st).r, in0 = 1.0; for (int i = 1; i <= 4; i += 1) in0 = min(in0, textureLod(uHoles, st + by * float(i) * 0.25, 0.0).r);
    float front = 1.0 - smoothstep(0.5 - w, 0.5 + w, a), side = 1.0 - smoothstep(0.5 - w, 0.5 + w, in0); diffuseColor.rgb *= mix(0.42, 1.0, front); diffuseColor.a = max(front, side); if (diffuseColor.a < 0.05) discard; }`]]); } });
const METRES = { jaali: [1.1, 1.1], stone: [1.1, 1.1], lime: [2.4, 2.4], plain: [1, 1], brass: [1, 1], wood: [1, 1] };
let kinds = null;
export function kindsOf() {
  if (kinds) return kinds; const two = (n, k) => ({ map: picture(`rangoli_${n}.webp`), normalMap: picture(`rangoli_${n}_n.webp`, { raw: true }), normalScale: new THREE.Vector2(k, k) }), std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, envMapIntensity: 0.6, shadowSide: THREE.DoubleSide, ...o });
  kinds = {
    stone: sunlit(std({ ...two('stone', 0.75), roughness: 0.86 }), { name: 'stone', run: 1 }), lime: sunlit(std({ ...two('lime', 0.7), roughness: 0.94 }), { name: 'lime', run: 0.5 }),
    plain: sunlit(std({ roughness: 0.66 }), { name: 'plain', run: 0.6 }), jaali: jaali(std({ ...two('stone', 0.75), roughness: 0.86 })), brass: sunlit(std({ roughness: 0.3, metalness: 0.95, envMapIntensity: 1.5 }), { name: 'brass' }),
  }; return kinds;
}
export const letKindsGo = () => { if (kinds) for (const m of Object.values(kinds)) { m.map?.dispose(); m.normalMap?.dispose(); m.dispose(); } kinds = null; LIT.holes.value?.dispose(); LIT.holes.value = null; };

/* --------------------------------------------------------------- shapes -- */

export const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s));
/** A block with round edges of `r`: `n` steps in the round. The middle of it is at 0. */
export function block(w, h, d, r = 0.02, n = 2) {
  const p = [], q = [], id = [], R = Math.min(r, w * 0.49, h * 0.49, d * 0.49), half = [w / 2 - R, h / 2 - R, d / 2 - R], line = [-1]; for (let i = 1; i < n; i += 1) line.push(-1 + i / n); const steps = []; for (let i = 0; i <= n; i += 1) steps.push([-1, -1 + i / n]); for (let i = 0; i <= n; i += 1) steps.push([1, i / n]); void line;
  for (let axis = 0; axis < 3; axis += 1) for (const side of [-1, 1]) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3, from = p.length / 3, m = steps.length;
    for (const [su, ku] of steps) for (const [sv, kv] of steps) { const c = [0, 0, 0], b = [0, 0, 0]; c[axis] = side; c[u] = Math.tan((ku * Math.PI) / 4); c[v] = Math.tan((kv * Math.PI) / 4); const l = Math.hypot(...c); b[axis] = side * half[axis]; b[u] = su * half[u]; b[v] = sv * half[v]; for (let k = 0; k < 3; k += 1) { q.push(c[k] / l); p.push(b[k] + (c[k] / l) * R); } }
    for (let i = 0; i < m - 1; i += 1) for (let j = 0; j < m - 1; j += 1) { const a = from + i * m + j, b = a + 1, c = a + m, e = c + 1; if (side > 0) id.push(a, c, b, b, c, e); else id.push(a, b, c, b, e, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(id); return g;
}
/** The same with its edges only taken off by `e`: 44 triangles, for all that is built of many. */
export function slab(w, h, d, e = 0.014) {
  const s = [w / 2, h / 2, d / 2], r = Math.min(e, s[0] * 0.9, s[1] * 0.9, s[2] * 0.9), p = [], quad = (a, b, c, q) => p.push(...a, ...b, ...c, ...a, ...c, ...q);
  for (let axis = 0; axis < 3; axis += 1) { const u = (axis + 1) % 3, v = (axis + 2) % 3; for (const side of [-1, 1]) { const at0 = (i, j) => { const q = [0, 0, 0]; q[axis] = side * s[axis]; q[u] = i * (s[u] - r); q[v] = j * (s[v] - r); return q; }; if (side > 0) quad(at0(-1, -1), at0(1, -1), at0(1, 1), at0(-1, 1)); else quad(at0(-1, -1), at0(-1, 1), at0(1, 1), at0(1, -1)); } for (const i of [-1, 1]) for (const j of [-1, 1]) { const at0 = (k, first) => { const q = [0, 0, 0]; q[axis] = k * (s[axis] - r); q[u] = i * (first ? s[u] : s[u] - r); q[v] = j * (first ? s[v] - r : s[v]); return q; }; if (i * j < 0) quad(at0(-1, 1), at0(1, 1), at0(1, 0), at0(-1, 0)); else quad(at0(-1, 1), at0(-1, 0), at0(1, 0), at0(1, 1)); } }
  for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) { const a = [i * s[0], j * (s[1] - r), k * (s[2] - r)], b = [i * (s[0] - r), j * s[1], k * (s[2] - r)], c = [i * (s[0] - r), j * (s[1] - r), k * s[2]]; if (i * j * k > 0) p.push(...a, ...b, ...c); else p.push(...a, ...c, ...b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
/** A turned thing standing up, [r, y] from below; a row that is there twice makes a sharp edge. `petals`: how many ribs, and how deep. */
export function lathe(rows, n = 16, { ribs = 0, deep = 0, from = 0, to = 1 } = {}) {
  const parts = []; let part = [rows[0]]; for (let i = 1; i < rows.length; i += 1) { if (rows[i][0] === rows[i - 1][0] && rows[i][1] === rows[i - 1][1]) { parts.push(part); part = [rows[i]]; } else part.push(rows[i]); } parts.push(part); const p = [], id = [], low = rows[0][1], tall = rows.at(-1)[1] - low || 1;
  for (const list of parts) { const start = p.length / 3; for (const [r, y] of list) { const k = (y - low) / tall, on = ribs ? smooth((k - from) / 0.06) * smooth((to - k) / 0.06) : 0; for (let j = 0; j <= n; j += 1) { const a = (j / n) * TAU, w = Math.max(r, 1e-4) * (1 - on * deep * (0.5 - 0.5 * Math.cos(a * ribs))); p.push(Math.sin(a) * w, y, Math.cos(a) * w); } } for (let i = 0; i < list.length - 1; i += 1) for (let j = 0; j < n; j += 1) { const a = start + i * (n + 1) + j, b = a + 1, c = a + n + 1, d = c + 1; if (list[i][0] > 1e-4) id.push(a, b, d); if (list[i + 1][0] > 1e-4) id.push(a, d, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); /* the seam */ const N = g.getAttribute('normal'); for (let i = 0; i < p.length / 3; i += n + 1) { const a = [0, 1, 2].map((k) => N.array[i * 3 + k] + N.array[(i + n) * 3 + k]), l = Math.hypot(...a) || 1; for (let k = 0; k < 3; k += 1) N.array[i * 3 + k] = N.array[(i + n) * 3 + k] = a[k] / l; } return g;
}
/** A plate cut out of a shape, `deep` thick (from z 0 to `deep`), with a small worn edge. */
export const cut = (shape, deep, bevel = 0.008, fine = 8) => { const g = new THREE.ExtrudeGeometry(shape, { depth: deep - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: fine }); g.translate(0, 0, bevel); return g; };
/** The line of a cusped arch `w` wide: up to `foot` it is straight, `top` is its highest point; from the left foot to the right one. The middle cusp ends in a soft point. */
export function archLine(w, foot, top, cusps = 7, deep = 0.055, n = 5) { const p = [], h = top - foot, on = (a) => [-Math.cos(a) * (w / 2), foot + Math.sin(a) ** 0.92 * h]; for (let i = 0; i < cusps; i += 1) for (let j = 0; j <= n; j += 1) { if (j === 0 && i) continue; const k = j / n, a = ((i + k) / cusps) * Math.PI, [x, y] = on(a), mid = foot + h * 0.15, l = Math.hypot(x, y - mid) || 1, b = Math.sin(k * Math.PI) ** 0.75 * deep, ogee = i === (cusps - 1) / 2 ? 0.05 * (1 - Math.abs(k - 0.5) * 2) ** 2.2 : 0; p.push([x + (x / l) * b, y + ((y - mid) / l) * b + ogee]); } return p; }
/** A band that follows a line in the plane: `section` as [out, forward] points from its inner to its outer edge. */
export function along(line, section, { closed = false } = {}) {
  const p = [], id = [], n = line.length, m = section.length, dir = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  for (let i = 0; i < n; i += 1) { const a = line[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = line[i], c = line[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], d0 = a === b ? dir(b, c) : dir(a, b), d1 = c === b ? d0 : dir(b, c), t = [d0[0] + d1[0], d0[1] + d1[1]], l = Math.hypot(...t) || 1, nx = -t[1] / l, ny = t[0] / l, grow = Math.min(1.5, 1 / Math.max(0.5, nx * -d1[1] + ny * d1[0])); for (const [o, f] of section) p.push(b[0] + nx * o * grow, b[1] + ny * o * grow, f); }
  for (let i = 0; i < (closed ? n : n - 1); i += 1) for (let j = 0; j < m - 1; j += 1) { const a = i * m + j, b = a + 1, c = ((i + 1) % n) * m + j, d = c + 1; id.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); return g;
}
/** A lotus seen from before: `n` petals round a boss, `r` wide, standing `high` out of the wall. */
export function lotus(r, n = 8, high = 0.03, rows = 1) {
  const p = [], id = []; for (let ring = 0; ring < rows; ring += 1) { const R = r * (1 - 0.36 * ring), H = high * (1 + 0.7 * ring), in0 = R * 0.24; for (let i = 0; i < n; i += 1) { const a = ((i + ring * 0.5) / n) * TAU, w = (Math.PI / n) * 0.93, o = p.length / 3, put = (rr, aa, z) => p.push(Math.sin(a + aa) * rr, Math.cos(a + aa) * rr, z); put(in0, 0, H * 0.7); for (const [rr, k, z] of [[0.55, 1, 0.12], [0.8, 0.86, 0.1], [0.94, 0.45, 0.12]]) { put(R * rr, -w * k, H * z); put(R * rr, 0, H); put(R * rr, w * k, H * z); } put(R, 0, H * 0.3); id.push(o, o + 2, o + 1, o, o + 3, o + 2, o + 1, o + 2, o + 5, o + 1, o + 5, o + 4, o + 2, o + 3, o + 6, o + 2, o + 6, o + 5, o + 4, o + 5, o + 8, o + 4, o + 8, o + 7, o + 5, o + 6, o + 9, o + 5, o + 9, o + 8, o + 7, o + 8, o + 10, o + 8, o + 9, o + 10); } }
  { const o = p.length / 3, m = 10; p.push(0, 0, high * 1.5); for (let i = 0; i < m; i += 1) p.push(Math.sin((i / m) * TAU) * r * 0.2, Math.cos((i / m) * TAU) * r * 0.2, high * 1.1); for (let i = 0; i < m; i += 1) p.push(Math.sin((i / m) * TAU) * r * 0.26, Math.cos((i / m) * TAU) * r * 0.26, high * 0.4); for (let i = 0; i < m; i += 1) { const j = (i + 1) % m; id.push(o, o + 1 + j, o + 1 + i, o + 1 + i, o + 1 + j, o + 1 + m + j, o + 1 + i, o + 1 + m + j, o + 1 + m + i); } }
  // Seen from before, every face turns to the front.
  for (let i = 0; i < id.length; i += 3) { const g = (k) => [p[id[i + k] * 3], p[id[i + k] * 3 + 1]], [a, b, c] = [g(0), g(1), g(2)]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [id[i + 1], id[i + 2]] = [id[i + 2], id[i + 1]]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); return g;
}

/** A small painted flower on a wall, for a long row of them: 40 triangles. */
export function bloom(r, n = 8, high = 0.012) { const p = [], id = [0]; id.pop(); for (let i = 0; i < n; i += 1) { const a = (i / n) * TAU, w = (Math.PI / n) * 0.9, o = p.length / 3, put = (rr, aa, z) => p.push(Math.sin(a + aa) * rr, Math.cos(a + aa) * rr, z); put(r * 0.2, 0, high * 0.6); put(r * 0.72, -w, 0.002); put(r * 0.72, 0, high); put(r * 0.72, w, 0.002); put(r, 0, 0.003); id.push(o, o + 2, o + 1, o, o + 3, o + 2, o + 1, o + 2, o + 4, o + 2, o + 3, o + 4); } const o = p.length / 3; p.push(0, 0, high * 1.4); for (let i = 0; i < n; i += 1) p.push(Math.sin((i / n) * TAU) * r * 0.24, Math.cos((i / n) * TAU) * r * 0.24, high * 0.5); for (let i = 0; i < n; i += 1) id.push(o, o + 1 + ((i + 1) % n), o + 1 + i); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); return g; }

/** Where the eyes of a child can be in the courtyard; what never can be seen from there is not drawn. */
export const ROOM = [-0.8, 0.8].flatMap((x) => [0.8, 1.7].flatMap((y) => [-0.75, 1.6].map((z) => [x, y, z])));
/** Gathers shapes, each with its colour, and makes one mesh of each kind. `dark(x, y, z, nx, ny, nz)`: how much of the open sky a spot sees, 0 to 1. */
export class Pile {
  constructor(dark = null) { this.list = new Map(); this.dark = dark; }
  /** `color`: one, or a function of where the corner is. `flat`: lies on the picture by where it stands in the world, so that a wall runs on round a corner. */
  add(kind, geometry, where = null, color = '#ffffff', { shift = null, flat = false, turn = false } = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry; if (g !== geometry) geometry.dispose(); if (flat && where) g.applyMatrix4(where); const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = new Float32Array(p.count * 2), [mu, mv] = METRES[kind], s = shift ?? (this.n = (this.n ?? 0) + 1), du = flat ? 0 : some(s, 3), dv = flat ? 0 : some(s, 5);
    for (let i = 0; i < p.count; i += 3) { let nx = 0, ny = 0, nz = 0; for (let q = i; q < i + 3; q += 1) { nx += Math.abs(n.getX(q)); ny += Math.abs(n.getY(q)); nz += Math.abs(n.getZ(q)); } for (let q = i; q < i + 3; q += 1) { const x = p.getX(q), y = p.getY(q), z = p.getZ(q); let a = x, b = y; if (ny > nx && ny > nz) { a = x; b = z; } else if (nx > nz) { a = z; b = y; } if (turn) [a, b] = [b, a]; uv[q * 2] = a / mu + du; uv[q * 2 + 1] = b / mv + dv; } }
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (where && !flat) g.applyMatrix4(where); const c = new THREE.Color(), col = new Float32Array(p.count * 3), fn = typeof color === 'function'; if (!fn) c.set(color);
    for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (fn) c.set(color(x, y, z)); const k = this.dark ? this.dark(x, y, z, n.getX(i), n.getY(i), n.getZ(i)) : 1; col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k ** 1.08; col[i * 3 + 2] = c.b * k ** 1.2; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (!this.list.has(kind)) this.list.set(kind, []); this.list.get(kind).push(g); return this;
  }
  build(set, { casts = false, takes = true, room = ROOM, materials = kindsOf() } = {}) {
    const out = {}; for (const [kind, list] of this.list) {
      let many = 0; const picked = list.map((g) => { const P = g.attributes.position.array, keep = []; for (let i = 0; i < P.length / 9; i += 1) if (!room || seen(P, i, room)) keep.push(i); many += keep.length; return [g, keep]; }), G = new THREE.BufferGeometry(); for (const [k, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const all = new Float32Array(many * 3 * size), w = size * 3; let o = 0; for (const [g, keep] of picked) for (const i of keep) { all.set(g.attributes[k].array.subarray(i * w, i * w + w), o); o += w; } G.setAttribute(k, new THREE.BufferAttribute(all, size)); } for (const g of list) g.dispose(); G.computeBoundingSphere(); const m = shady(new THREE.Mesh(G, materials[kind]), casts, takes); set.add(m); out[kind] = m;
    } this.list.clear(); return out;
  }
}
export function seen(P, i, room) { const a = i * 9, u = [P[a + 3] - P[a], P[a + 4] - P[a + 1], P[a + 5] - P[a + 2]], v = [P[a + 6] - P[a], P[a + 7] - P[a + 1], P[a + 8] - P[a + 2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; return room.some((e) => n[0] * (e[0] - P[a]) + n[1] * (e[1] - P[a + 1]) + n[2] * (e[2] - P[a + 2]) > 0); }
export { mix };
