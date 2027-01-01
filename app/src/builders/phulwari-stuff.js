/**
 * Small sums that every part of the flower garden of "तितली रानी" uses (phulwari.js):
 * soft steps, tracks of values over the seconds of a step, a smooth way through
 * places, and the light of the morning that all of its own materials share.
 *
 * Registers nothing.
 */
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
export const after = (t, from, over = 0.3) => smooth((t - from) / over);
export const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** A number from 0 to 1 that is always the same for the same two numbers. */
export const some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); };
export const pop = (t, from, over = 0.42) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
/** Numbers, lists or records of numbers between `a` and `b`. */
export function blend(a, b, k) {
  if (typeof b === 'number') return typeof a === 'number' ? a + (b - a) * k : b;
  if (Array.isArray(b)) return b.map((v, i) => blend(a?.[i], v, k));
  if (b && typeof b === 'object') return Object.fromEntries(Object.keys(b).map((n) => [n, blend(a?.[n], b[n], k)]));
  return b;
}

/** A value over time: `keys` are [second, value] in turn; it goes softly from one to the next. */
export function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i += 1) { const [a, u] = keys[i], [b, v] = keys[i + 1]; if (t < b) return mix(u, v, smooth((t - a) / Math.max(1e-6, b - a))); }
  return keys.at(-1)[1];
}
/** The same track summed up from its beginning to `t`. */
export function summed(t, keys) {
  let sum = 0; if (t <= keys[0][0]) return (t - keys[0][0]) * keys[0][1];
  for (let i = 0; i < keys.length - 1; i += 1) { const [a, u] = keys[i], [b, v] = keys[i + 1], h = b - a; if (h <= 0) continue; const k = clamp01((t - a) / h); sum += h * (u * k + (v - u) * (k ** 3 - k ** 4 / 2)); if (t < b) return sum; }
  return sum + (t - keys.at(-1)[0]) * keys.at(-1)[1];
}
/** A smooth way through places [second, x, y, z]: it slows where two of them are the same, and is never a straight line. */
export function way(t, keys, out = [0, 0, 0]) {
  const n = keys.length; if (t <= keys[0][0] || n === 1) { for (let c = 0; c < 3; c += 1) out[c] = keys[0][c + 1]; return out; }
  if (t >= keys[n - 1][0]) { for (let c = 0; c < 3; c += 1) out[c] = keys[n - 1][c + 1]; return out; }
  let i = 0; while (t >= keys[i + 1][0]) i += 1; const a = keys[i], b = keys[i + 1], h = b[0] - a[0], k = (t - a[0]) / h, still = (p, q) => Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) + Math.abs(p[3] - q[3]) < 1e-6;
  // How fast it goes through a place: from the place before to the one after; it stands where it stays.
  const speed = (j, c) => { if (j === 0 || j === n - 1 || still(keys[j], keys[j - 1]) || still(keys[j], keys[j + 1])) return 0; return (keys[j + 1][c] - keys[j - 1][c]) / (keys[j + 1][0] - keys[j - 1][0]); };
  const k2 = k * k, k3 = k2 * k; for (let c = 1; c < 4; c += 1) out[c - 1] = (2 * k3 - 3 * k2 + 1) * a[c] + (k3 - 2 * k2 + k) * h * speed(i, c) + (3 * k2 - 2 * k3) * b[c] + (k3 - k2) * h * speed(i + 1, c);
  return out;
}

/** Where the low sun stands, as seen from the child: behind the garden, a little to the right. */
export const SUN = new THREE.Vector3(0.44, 0.4, -0.86).normalize();
/** What all materials of the garden share: the lesson's clock, the wind, the sun, and how far the day has gone. */
export const U = { beat: { value: 0 }, sunTo: { value: SUN }, sunHue: { value: new THREE.Color('#ffd98f') }, airHue: { value: new THREE.Color('#dfe8c4') }, mist: { value: new THREE.Color('#b4c882') }, shaft: { value: 1 }, shade: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0.001, 0.001)) } };
/** The soft long shadows on grass and earth: each spot is [x, z, how wide, how long]; they fall away from the low sun. */
export const SHADE = `uniform vec4 shade[8];
float shadeAt(vec2 p) { float s = 0.0; for (int i = 0; i < 8; i += 1) { vec2 d = p - shade[i].xy; float a = dot(d, vec2(${(-SUN.x / Math.hypot(SUN.x, SUN.z)).toFixed(4)}, ${(-SUN.z / Math.hypot(SUN.x, SUN.z)).toFixed(4)})), o = length(d - a * vec2(${(-SUN.x / Math.hypot(SUN.x, SUN.z)).toFixed(4)}, ${(-SUN.z / Math.hypot(SUN.x, SUN.z)).toFixed(4)})), r = shade[i].z; s = max(s, smoothstep(r, r * 0.2, o) * smoothstep(-r, r * 0.3, a) * (1.0 - smoothstep(shade[i].w * 0.3, shade[i].w, a))); } return s; }`;
/** Neither throws a shadow nor (unless told) takes one. */
export const quiet = (mesh, takes = false) => { mesh.userData.castShadow = false; mesh.userData.receiveShadow = takes; return mesh; };
/** A picture as numbers: `fn(u, v)` from 0 to 1 gives [r, g, b, a], each 0 to 1. */
export function numbers(W, H, fn, { srgb = false, repeat = false, mips = true } = {}) {
  const data = new Uint8Array(W * H * 4); for (let j = 0, at = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, at += 4) { const c = fn((i + 0.5) / W, (j + 0.5) / H); for (let q = 0; q < 4; q += 1) data[at + q] = clamp01(c[q]) * 255 + 0.5; }
  return dots(data, W, H, { srgb, repeat, mips });
}
export function dots(data, W, H, { srgb = false, repeat = false, mips = true } = {}) {
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  map.magFilter = THREE.LinearFilter; map.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; map.generateMipmaps = mips; map.anisotropy = 8; map.needsUpdate = true; return map;
}
/** One geometry of many: each part { g, m?, c?(x, y, z, i) } with the colour of its corners; keeps uv and `thin` (how much light comes through). */
export function joined(parts) {
  let n = 0, f = 0; for (const { g } of parts) { n += g.getAttribute('position').count; f += g.index.count; }
  const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), uv = new Float32Array(n * 2), color = new Float32Array(n * 3), thin = new Float32Array(n * 2), index = n > 65535 ? new Uint32Array(f) : new Uint16Array(f); let at = 0, q = 0;
  for (const { g, m } of parts) {
    if (m) g.applyMatrix4(m); const count = g.getAttribute('position').count; position.set(g.getAttribute('position').array, at * 3); normal.set(g.getAttribute('normal').array, at * 3); if (g.getAttribute('uv')) uv.set(g.getAttribute('uv').array, at * 2); if (g.getAttribute('color')) color.set(g.getAttribute('color').array, at * 3); else color.fill(1, at * 3, (at + count) * 3); if (g.getAttribute('thin')) thin.set(g.getAttribute('thin').array, at * 2);
    for (let i = 0; i < g.index.count; i += 1) index[q + i] = g.index.getX(i) + at; at += count; q += g.index.count; g.dispose();
  }
  const out = new THREE.BufferGeometry(); for (const [name, list, size] of [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2], ['color', color, 3], ['thin', thin, 2]]) out.setAttribute(name, new THREE.BufferAttribute(list, size)); out.setIndex(new THREE.BufferAttribute(index, 1)); return out;
}
/** The same surface seen from its other side: for closed shapes whose rows go down and whose columns go round to the right. */
export function turnedOut(g) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const a = x[i + 1]; x[i + 1] = x[i + 2]; x[i + 2] = a; } g.computeVertexNormals(); return g; }
/** A net of (rows + 1) x (across + 1) corners: `at(i, j)` gives [x, y, z], `tint(i, j)` the colour, `lets(i, j)` how much light comes through it (and, second, how strongly its picture is seen). */
export function net(rows, across, at, { tint = null, lets = null, uv = null } = {}) {
  const n = (rows + 1) * (across + 1), p = new Float32Array(n * 3), c = new Float32Array(n * 3), w = new Float32Array(n * 2), thin = new Float32Array(n * 2), index = [];
  for (let i = 0, k = 0; i <= rows; i += 1) for (let j = 0; j <= across; j += 1, k += 1) {
    const a = i / rows, b = j / across, hue = tint?.(a, b) ?? [1, 1, 1], light = lets ? [lets(a, b)].flat() : [0]; p.set(at(a, b), k * 3); c.set(hue.isColor ? [hue.r, hue.g, hue.b] : hue, k * 3); w.set(uv ? uv(a, b) : [b, a], k * 2); thin[k * 2] = light[0]; thin[k * 2 + 1] = light[1] ?? 0;
  }
  for (let i = 0; i < rows; i += 1) for (let j = 0; j < across; j += 1) { const a = i * (across + 1) + j, b = a + across + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); for (const [name, list, size] of [['position', p, 3], ['color', c, 3], ['uv', w, 2], ['thin', thin, 2]]) g.setAttribute(name, new THREE.BufferAttribute(list, size)); g.setIndex(index); g.computeVertexNormals(); return g;
}
