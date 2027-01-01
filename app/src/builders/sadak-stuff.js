/**
 * Small sums that all parts of "Safe on the road" share, and the plan of the street:
 * where the footpath ends, the lanes, the zebra crossing, the stop lines, the two
 * traffic lights.
 *
 * All in metres as the set counts: the child stands at x 0, z 0.22 on the near
 * footpath and looks along -z over the street; the street goes from left to right.
 * India drives on the left: what goes on the near lane comes from the child's RIGHT
 * and goes to the left (-x), what goes on the far lane comes from the left (+x).
 * Registers nothing.
 */
export const TAU = Math.PI * 2;
export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** A number between 0 and 1 that is always the same for the same two numbers. */
export const some = (i, k = 0) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
/** A number, a list or a record of them, mixed. */
export const blend = (a, b, k) => (typeof b === 'number' ? mix(a ?? b, b, k) : Array.isArray(b) ? b.map((v, i) => blend(a?.[i], v, k)) : b && typeof b === 'object' ? Object.fromEntries(Object.keys(b).map((n) => [n, blend(a?.[n], b[n], k)])) : k < 0.5 ? a ?? b : b);
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const quiet = (mesh, takes = false, casts = false) => { mesh.userData.castShadow = mesh.castShadow = casts; mesh.userData.receiveShadow = mesh.receiveShadow = takes; return mesh; };
export const after = (t, from, over = 0.3) => smooth((t - from) / over);
export const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
export const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };

/** The road lies a kerb lower than the footpath. */
export const LOW = -0.13;
/** Across the street, from the child on: the near kerb, the far kerb (their road sides), how wide a kerb stone is, the walls of the shops. */
export const NEAR = -2.86, FAR = -6.96, KERB = 0.17, WALL = -8.95;
/** The middle of each lane. */
export const LANE = { near: -3.92, far: -5.9 };
/** The zebra crossing, along x; and the line each lane stops at. */
export const ZEBRA = { from: -2.05, to: -0.15 }, STOP = { near: 0.3, far: -2.55 };
/** The traffic lights: the near one that is taught, and its sister over the street, behind the crossing, where the drivers of the far lane look. */
export const POST = { x: 0.33, z: -2.52 }, SISTER = { x: -0.1, z: -7.28 };
/** How high the ground is. */
export const rise = (x, z) => (z > NEAR || z < FAR ? 0 : LOW);

/** What the shaders of the street share: the film's second, wind, the sun's way, the air. */
export const U = { beat: { value: 0 }, wind: { value: 0.05 }, sunTo: { value: V(-6.0, 4.0, 3.7).normalize() }, air: { value: new THREE.Color('#c3a98c') },
  /** Drops that fall from the leaves into the puddles, one after the other: [x, z, seconds since it fell in (below 0: it is still falling), 0]. */
  drips: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 99, 0)) } };
/** Where each of them falls: x, z, from how high, how often (seconds), and its own beginning. */
export const DRIPS = [[1.24, -1.62, 2.9, 3.4, 0.4], [2.2, -2.34, 3.0, 4.6, 2.1], [0.86, -1.5, 2.85, 5.3, 3.7], [1.7, -3.14, 3.1, 4.1, 1.3], [-2.4, -1.24, 3.3, 6.1, 2.9]];
/** How long a drop falls. */
export const falls = (high) => Math.sqrt((2 * high) / 9.8);
export function dripping(clock) { DRIPS.forEach(([x, z, high, every, own], i) => { const t = (((clock + own) % every) + every) % every, f = falls(high); U.drips.value[i].set(x, z, t - f, high); }); }

/** A mesh's geometry out of plain lists. */
export function shape(at, normal, index, more = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at instanceof Float32Array ? at : new Float32Array(at), 3)); for (const [k, [list, n]] of Object.entries(more)) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(list), n)); if (index) g.setIndex(index);
  if (normal) g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(normal), 3)); else g.computeVertexNormals(); return g;
}
/** A picture out of numbers, never out of a canvas: Safari shows specks in those. */
export function dots(data, w, h, { repeat = false, color = false, mips = true } = {}) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat); t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mips; t.anisotropy = 4; if (color) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
/** Soft noise that repeats every `n` cells: a function of [0,1) x [0,1). */
export function lumps(seed, n) {
  const at = (i, j) => some(((i % n) + n) % n + 57 * (((j % n) + n) % n), seed);
  return (u, v) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j); return mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b); };
}

/** A corner without a direction gives a dot that is no number (a black speck). Every such corner gets the direction of a face it belongs to. */
export function directed(g) {
  const n = g.getAttribute('normal'), p = g.getAttribute('position'), idx = g.index?.array; if (!n || !p || g.userData.directed) return; g.userData.directed = true;
  const empty = new Set(); for (let i = 0; i < n.count; i += 1) if (!(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 0.05)) empty.add(i); if (!empty.size) return;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), all = idx ? idx.length : p.count, big = new Map();
  for (let i = 0; i < all; i += 3) { const t = [0, 1, 2].map((k) => (idx ? idx[i + k] : i + k)); if (!t.some((v) => empty.has(v))) continue; a.fromBufferAttribute(p, t[0]); b.fromBufferAttribute(p, t[1]).sub(a); c.fromBufferAttribute(p, t[2]).sub(a); b.cross(c); const size = b.length(); if (size < 1e-12) continue; for (const v of t) if (empty.has(v) && size > (big.get(v) ?? 0)) { big.set(v, size); n.setXYZ(v, b.x / size, b.y / size, b.z / size); } }
  for (const v of empty) if (!big.has(v)) n.setXYZ(v, 0, 1, 0); n.needsUpdate = true;
}
