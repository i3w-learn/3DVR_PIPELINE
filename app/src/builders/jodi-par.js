/**
 * Small sums that the bulbuls of "Count and match" use (jodi-bulbul.js, jodi-plume.js), and what their feathers share (`U`). (par: wing.) Registers nothing.
 */


export const TAU = Math.PI * 2;
export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before second `from`, 1 when `over` seconds have gone; and up and down again. */
export const after = (t, from, over = 0.3) => smooth((t - from) / over);
export const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** Up and down like a thrown ball: 0 at both ends, 1 in the middle. */
export const arc = (k) => (k <= 0 || k >= 1 ? 0 : 4 * k * (1 - k));
export const wave = (k) => (k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k));
/** A number from 0 to 1 for the i-th of many, the same every time. */
export const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
/** Anything made of numbers, lists and names, mixed. */
export const blend = (a, b, k) => (typeof b === 'number' ? mix(a ?? b, b, k) : Array.isArray(b) ? b.map((v, i) => blend(a?.[i], v, k)) : b && typeof b === 'object' ? Object.fromEntries(Object.keys(b).map((n) => [n, blend(a?.[n], b[n], k)])) : b);
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const U = { beat: { value: 0 }, spots: { value: null } };
export const freshNoise = () => { U.spots.value = cloudNoise(); };

/* the soft noise of the feathers: a few waves of light and dark that repeat on all sides */
let noise = null;
function cloudNoise() {
  if (noise) return noise; const N = 128, data = new Uint8Array(N * N * 4), lay = (own, cells, x, y) => { const X = x * cells, Y = y * cells, i = Math.floor(X), j = Math.floor(Y), a = smooth(X - i), b = smooth(Y - j), at = (p, q) => some(((p + cells) % cells) * 57 + ((q + cells) % cells), own); return mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b); }, many = (own, c, x, y) => 0.55 * lay(own, c, x, y) + 0.28 * lay(own + 1, c * 2, x, y) + 0.17 * lay(own + 2, c * 4, x, y);
  for (let j = 0, o = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, o += 4) { const x = i / N, y = j / N; data[o] = 255 * many(3, 4, x, y); data[o + 1] = 255 * many(13, 7, x, y); data[o + 2] = 255 * many(23, 11, x, y); data[o + 3] = 255; }
  noise = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.magFilter = THREE.LinearFilter; noise.minFilter = THREE.LinearMipmapLinearFilter; noise.generateMipmaps = true; noise.needsUpdate = true; return noise;
}
export const forgetNoise = () => { noise?.dispose(); noise = null; U.spots.value = null; };
