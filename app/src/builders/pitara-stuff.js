/**
 * Small sums that every part of "My toys" uses (pitara.js): soft steps, values over the seconds of a step, pictures as numbers; and what all of its
 * own materials share (`U`): the clock, where the room lies, and THE SUN, that comes in only through the window at the right and the door to the
 * terrace. No wall has to throw a shadow for that: every material asks for each of its points whether the way to the sun goes through glass (`sunny`).
 *
 * Registers nothing.
 */
export const TAU = Math.PI * 2;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); }, ramp = (a, b, x) => smooth((x - a) / (b - a));
export const after = (t, from, over = 0.3) => smooth((t - from) / over), during = (t, from, to, up = 0.3, down = up) => after(t, from, up) * (1 - after(t, to - down, down));
/** A number from 0 to 1 that is always the same for the same two numbers. */
export const some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Soft wandering between -1 and 1. */
export const drift = (t, own = 0) => 0.5 * Math.sin(t * 0.83 + own * 1.7) + 0.31 * Math.sin(t * 1.37 + own * 4.1) + 0.19 * Math.sin(t * 2.31 + own * 2.3);
export const pop = (t, from, over = 0.42) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
/** Numbers, lists or records of numbers between `a` and `b`; what only one of them has is mixed with nothing. */
export function blend(a, b, k) {
  if (typeof b === 'number' || typeof a === 'number') return mix(a ?? 0, b ?? 0, k);
  if (Array.isArray(b)) return b.map((v, i) => (Array.isArray(a) ? blend(a[i], v, k) : v));
  if (Array.isArray(a)) return k < 1 ? a : b;
  if ((b && typeof b === 'object') || (a && typeof a === 'object')) { const out = {}; for (const n of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) out[n] = blend(a?.[n], b?.[n], k); return out; }
  return k < 0.5 ? a ?? b : b ?? a;
}
/** A value over time: `keys` are [second, value]; it goes softly from one to the next. A value may be a list. */
export function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i += 1) { const [a, u] = keys[i], [b, v] = keys[i + 1]; if (t < b) return blend(u, v, smooth((t - a) / Math.max(1e-6, b - a))); }
  return keys.at(-1)[1];
}
/** A smooth way through places [second, x, y, z, …]: it rests where two of them are the same. */
export function way(t, keys) {
  const n = keys.length, w = keys[0].length - 1; if (t <= keys[0][0] || n === 1) return keys[0].slice(1); if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0; while (t >= keys[i + 1][0]) i += 1; const a = keys[i], b = keys[i + 1], h = b[0] - a[0], k = (t - a[0]) / h, still = (p, q) => { let d = 0; for (let c = 1; c <= w; c += 1) d += Math.abs(p[c] - q[c]); return d < 1e-6; };
  const speed = (j, c) => (j === 0 || j === n - 1 || still(keys[j], keys[j - 1]) || still(keys[j], keys[j + 1]) ? 0 : (keys[j + 1][c] - keys[j - 1][c]) / (keys[j + 1][0] - keys[j - 1][0])), k2 = k * k, k3 = k2 * k, out = [];
  for (let c = 1; c <= w; c += 1) out.push((2 * k3 - 3 * k2 + 1) * a[c] + (k3 - 2 * k2 + k) * h * speed(i, c) + (3 * k2 - 2 * k3) * b[c] + (k3 - k2) * h * speed(i + 1, c)); return out;
}
/** Neither throws a shadow nor (unless told) takes one. */
export const quiet = (mesh, takes = false) => shady(mesh, false, takes);
export const shady = (mesh, casts = true, takes = true) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; mesh.castShadow = casts; mesh.receiveShadow = takes; return mesh; };
/** A colour as linear numbers; or one between two. */
const hue = new THREE.Color(), hue2 = new THREE.Color();
export const tint = (a, b = a, k = 0) => { hue.set(a); if (k) hue.lerp(hue2.set(b), clamp01(k)); return [hue.r, hue.g, hue.b]; };

/* --------------------------------------------------- the room and its sun -- */

/** How large the room is in the world: the child is as small as a toy. Everything in the set is measured in true metres from the middle of the rug. */
export const SIZE = 3.4, FLOOR = 0.42, HOME = [0, FLOOR, -3.69], EYE = [0, (1.26 - FLOOR) / SIZE, (0.22 - HOME[2]) / SIZE];
/** The walls: left, right, behind, before (behind the child), and the ceiling. The window in the right wall and the door to the terrace in the back wall, each from … to. */
export const WALL = { left: -1.8, right: 1.55, back: -1.0, front: 2.6, top: 2.25 }, WINDOW = { z: [-0.93, -0.03], y: [0.36, 1.72] }, DOOR = { x: [0.02, 1.22], y: [0, 1.92] };
/** Where the sun of the morning stands. */
export const SUN = V(0.73, 0.566, -0.383).normalize();
export const U = { beat: { value: 0 }, wind: { value: 0.4 }, roomAt: { value: new THREE.Vector4(...HOME, 1 / SIZE) }, sunTo: { value: SUN }, prints: { value: null }, grain: { value: null }, floorMap: { value: null }, leaves: { value: null } };
/** Shader lines: how much of the sun reaches a point of the room (true metres): through the panes of the window, or through the open door; outside all of it. The farther the glass, the softer its edges. */
export const SUNNY = `
uniform vec4 roomAt; uniform vec3 sunTo;
float slot(float v, float a, float b, float s) { return smoothstep(a - s, a + s, v) * (1.0 - smoothstep(b - s, b + s, v)); }
float sunny(vec3 world) {
  vec3 p = (world - roomAt.xyz) * roomAt.w; if (p.z < ${(WALL.back - 0.04).toFixed(3)} || p.x > ${(WALL.right + 0.02).toFixed(3)}) return 1.0;
  float a = (${WALL.right.toFixed(3)} - p.x) / sunTo.x, b = (${WALL.back.toFixed(3)} - p.z) / sunTo.z, s = 0.006 + 0.011 * min(a, b);
  vec3 w = p + sunTo * a, d = p + sunTo * b;
  float panes = slot(w.z, ${WINDOW.z[0].toFixed(3)}, ${WINDOW.z[1].toFixed(3)}, s) * slot(w.y, ${WINDOW.y[0].toFixed(3)}, ${WINDOW.y[1].toFixed(3)}, s), third = ${((WINDOW.y[1] - WINDOW.y[0]) / 3).toFixed(4)}, bar = 0.017 + s, mid = ${((WINDOW.z[0] + WINDOW.z[1]) / 2).toFixed(4)};
  panes *= 1.0 - 0.9 * (1.0 - smoothstep(0.017 - s, bar, abs(w.z - mid))); float row = (w.y - ${WINDOW.y[0].toFixed(3)}) / third; panes *= 1.0 - 0.9 * (1.0 - smoothstep(0.017 - s, bar, abs(row - floor(row + 0.5)) * third)) * step(0.5, row) * step(row, 2.5);
  float door = slot(d.x, ${DOOR.x[0].toFixed(3)}, ${DOOR.x[1].toFixed(3)}, s) * (1.0 - smoothstep(${DOOR.y[1].toFixed(3)} - s, ${DOOR.y[1].toFixed(3)} + s, d.y));
  return a < b ? panes : door;
}`;
/** Put lines into a material's own program; says so when a line is not found. */
export const patch = (text, pairs) => { let out = text; for (const [a, b] of pairs) { if (!out.includes(a)) console.warn('[pitara] not found in the program:', a.slice(0, 60)); out = out.replace(a, b); } return out; };
const SHADED = /(directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*;)/;
/** What any material needs so that the sun falls on it only through window and door. `more`: more shader lines for the sun's light at that place. */
/** Nothing in this room is brighter than a sheet of paper in the sun: what the sun burns out keeps its colour and its drawing (at most 239 of 255). */
const CALM = '{ float top = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)); if (top > 0.70) gl_FragColor.rgb *= (0.70 + 0.162 * (1.0 - exp((0.70 - top) / 0.162))) / top; }\n#include <colorspace_fragment>';
export function sunlit(s, more = '') {
  Object.assign(s.uniforms, { roomAt: U.roomAt, sunTo: U.sunTo }); const was = THREE.ShaderChunk.lights_fragment_begin; if (!SHADED.test(was)) console.warn('[pitara] no place for the light through the window');
  s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nvarying vec3 vRoom;'], ['#include <project_vertex>', `#include <project_vertex>
{ vec4 q = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
q = instanceMatrix * q;
#endif
vRoom = (modelMatrix * q).xyz; }`]]);
  s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>\nvarying vec3 vRoom;${SUNNY}`], ['#include <lights_fragment_begin>', was.replace(SHADED, `$1 directLight.color *= sunny(vRoom);${more}`)], ['#include <colorspace_fragment>', CALM]]);
}

/* ------------------------------------------------------------- pictures -- */

/** A picture as numbers: `fn(u, v)` from 0 to 1 gives [r, g, b, a], each 0 to 1. */
export function numbers(W, H, fn, { srgb = false, repeat = false, mips = true } = {}) {
  const data = new Uint8Array(W * H * 4); for (let j = 0, at = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, at += 4) { const c = fn((i + 0.5) / W, (j + 0.5) / H); for (let q = 0; q < 4; q += 1) data[at + q] = clamp01(c[q]) * 255 + 0.5; }
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; map.generateMipmaps = mips; map.anisotropy = 8; map.needsUpdate = true; return map;
}
const loader = new THREE.TextureLoader(), pictures = new Map();
/** A picture of our own; `ready` in its userData once it is there. It is kept until `letPicturesGo`. */
export function picture(file, { raw = false, repeat = false } = {}) {
  if (pictures.has(file)) return pictures.get(file); const map = loader.load(`assets/textures/${file}`, () => { map.userData.ready = true; }, undefined, () => { map.userData.ready = true; console.error(`[pitara] no picture ${file}`); });
  map.colorSpace = raw ? THREE.NoColorSpace : THREE.SRGBColorSpace; map.anisotropy = 8; if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping; pictures.set(file, map); return map;
}
export const allHere = () => [...pictures.values()].every((m) => m.userData.ready);
export const letPicturesGo = () => { for (const m of pictures.values()) m.dispose(); pictures.clear(); U.leaves.value?.dispose(); U.prints.value = U.grain.value = U.floorMap.value = U.leaves.value = null; };
const wide = { Int16Array, Uint16Array, Uint8Array, Int8Array, Float32Array, Uint32Array }, files = new Map();
/** A file of our own numbers (written by tools/build/pitara-*.js): a heading and lists. Read once. */
export const lists = (name) => {
  if (!files.has(name)) files.set(name, fetch(`assets/textures/${name}`).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); }).then((file) => { const long = new DataView(file).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, long))), out = {}; for (const [n, kind, from, count] of head.arrays) out[n] = new wide[kind](file, 4 + long + from, count); return { head, lists: out }; }));
  return files.get(name);
};

/* ---------------------------------------------------- what shines in things -- */

/** The room as polished things mirror it: bright panes at the right, the open door behind, pale walls, the brown floor. Drawn once into a small picture of its own. */
export function mirrored(renderer) {
  const scene = new THREE.Scene(), lamp = (hueOf, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hueOf).multiplyScalar(k), side: THREE.DoubleSide }), all = [], put = (w, h, at, turn, stuff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), stuff); m.position.set(...at); m.rotation.set(...turn); scene.add(m); all.push(m); };
  const wall = lamp('#e2bd8c', 0.27), H = Math.PI / 2; put(8, 5, [0, 1.2, -2.4], [0, 0, 0], wall); put(8, 5, [0, 1.2, 4.2], [0, 0, 0], lamp('#dcb688', 0.30)); put(8, 5, [-2.6, 1.2, 0], [0, H, 0], lamp('#e2bd8c', 0.30)); put(8, 5, [2.6, 1.2, 0], [0, H, 0], wall); put(8, 8, [0, 3.4, 0], [H, 0, 0], lamp('#e8d2ac', 0.32)); put(8, 8, [0, -0.7, 0], [H, 0, 0], lamp('#8a5228', 0.34));
  const glass = lamp('#fff0d2', 5.2), sky = lamp('#bfdcf6', 2.6), grass = lamp('#a9b98a', 0.7); for (const z of [-1.15, -0.25]) for (const y of [0.55, 1.35, 2.15]) put(0.78, 0.68, [2.55, y, z], [0, H, 0], glass);
  put(2.1, 1.7, [1.0, 1.75, -2.35], [0, 0, 0], sky); put(2.1, 0.8, [1.0, 0.45, -2.35], [0, 0, 0], grass); /* a second, softer window behind the child lights the faces */ put(1.6, 1.3, [-1.5, 1.7, 4.1], [0, 0, 0], lamp('#f2ede2', 1.7)); put(1.2, 1.2, [-2.5, 1.7, 1.6], [0, H, 0], lamp('#f6efe2', 0.8));
  const maker = new THREE.PMREMGenerator(renderer), done = maker.fromScene(scene, 0.012, 0.05, 20); maker.dispose(); for (const m of all) { m.geometry.dispose(); m.material.dispose(); } return done;
}
