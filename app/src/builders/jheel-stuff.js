/**
 * Small sums, and what every part of the lake of "Day and night" (jheel.js) shares: the soft steps of the flower garden
 * (phulwari-stuff.js), how pictures come in, the shape of the shore under the child's feet.
 *
 * Registers nothing.
 */
export { TAU, after, blend, clamp, clamp01, dots, during, mix, numbers, pop, smooth, some, summed, track, way } from './phulwari-stuff.js';
import { clamp01, dots, mix, smooth, some } from './phulwari-stuff.js';

export { hold, swing } from './phulwari-touch.js';
/** Neither throws a shadow nor (unless told) takes one. */
export const quiet = (mesh, takes = false, casts = false) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; mesh.castShadow = casts; mesh.receiveShadow = takes; return mesh; };
const PLACE = 'assets/textures/';
/** A picture file; `ready` in its userData once it is here. */
export function picture(name, { srgb = true, repeat = false } = {}) { const map = new THREE.TextureLoader().load(PLACE + name, () => { map.userData.ready = true; }, undefined, () => { console.error('[jheel] missing', name); map.userData.ready = true; }); map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.anisotropy = 8; if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping; return map; }
/** Grey bands under each other, put side by side into textures of four: `orders` is a list of [band, band, band, band] (-1: full). */
export async function bands(name, count, orders) {
  const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = PLACE + name; }), W = img.naturalWidth, H = img.naturalHeight / count, c = document.createElement('canvas'); c.width = W; c.height = img.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const from = g.getImageData(0, 0, W, H * count).data;
  // The first row of a picture is its top; a texture begins at the foot.
  return orders.map((order) => { const data = new Uint8Array(W * H * 4); for (let y = 0; y < H; y += 1) for (let q = 0; q < 4; q += 1) { const b = order[q]; let to = ((H - 1 - y) * W) * 4 + q; if (b < 0) { for (let x = 0; x < W; x += 1, to += 4) data[to] = 255; continue; } let at = ((b * H + y) * W) * 4; for (let x = 0; x < W; x += 1, to += 4, at += 4) data[to] = from[at]; } return dots(data, W, H); });
}
export const numbersOf = async (name) => (await fetch(PLACE + name)).arrayBuffer();

/** A number from soft noise, 0 to 1, the same for the same place. */
export const lumps = (x, y, own = 1) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), q = (a, b) => some((i + a) * 1.13 + (j + b) * 57.7, own); return mix(mix(q(0, 0), q(1, 0), u), mix(q(0, 1), q(1, 1), u), v); };

/** Where the child's eyes are on a flat screen, in the numbers of the set. A headset brings its own height. */
export const EYE = [0.2, 1.12, -0.95];
/** How high the water stands, and the meadow. */
export const WATER = -0.3;
/** The edge of the meadow against the lake, from the lower left round to the right, behind the house. */
const EDGE = [[-30, 34], [-9, 14], [-2.6, 5], [-1.8, 2.2], [-1.55, 0.6], [-1.6, -1.2], [-1.5, -2.3], [-1.72, -3.2], [-1.62, -4.2], [-1.0, -5.1], [0.1, -5.55], [1.6, -6.2], [3.0, -7.3], [5.2, -8.3], [9, -9.7], [18, -11], [70, -8]];
/** How far a spot is from the edge, in metres: on land more than 0, in the lake less. */
export function inland(x, z) {
  let best = 1e9, side = 1; for (let i = 0; i < EDGE.length - 1; i += 1) { const [ax, az] = EDGE[i], [bx, bz] = EDGE[i + 1], dx = bx - ax, dz = bz - az, k = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), px = ax + dx * k - x, pz = az + dz * k - z, d = px * px + pz * pz; if (d < best) { best = d; side = dx * (z - az) - dz * (x - ax) > 0 ? 1 : -1; } }
  return side * Math.sqrt(best) + 0.1 * (lumps(x * 2.3, z * 2.3, 5) - 0.5) + 0.05 * (lumps(x * 7, z * 7, 6) - 0.5);
}
/** How high the ground is: a soft meadow, a rounded bank, and the bed of the lake going down. */
export function ground(x, z) {
  const d = inland(x, z), bank = smooth((d + 0.28) / 0.62), soft = 0.045 * (lumps(x * 0.9, z * 0.9, 2) - 0.5) + 0.02 * (lumps(x * 3.1, z * 3.1, 3) - 0.5); if (d > 0.34) return soft * smooth((d - 0.3) / 0.8) + 0.02 * Math.max(0, Math.hypot(x, z) - 9);
  return mix(WATER - 0.12 - 0.5 * smooth(-d / 2.6) + 0.04 * (lumps(x * 4, z * 4, 9) - 0.5), soft * 0.2, bank);
}

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** A geometry from lists of numbers. */
export function shape(P, N, I, more = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); for (const [name, [list, size]] of Object.entries(more)) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); g.setIndex(P.length / 3 < 65536 ? new THREE.Uint16BufferAttribute(I, 1) : new THREE.Uint32BufferAttribute(I, 1)); if (!N) g.computeVertexNormals(); return g;
}
/**
 * Shadows with a soft edge, as a low sun through morning air throws them: twelve looks into the shadow picture on a small turning disc, in place of
 * the hard sum of the renderer. Goes into any material's shader.
 */
/** For edges that are thinned by alpha to coverage: the colour is simply set, but the picture itself stays opaque, or the page would shine through every hair. */
export const COVER = () => ({ alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
let softly = null; export const soften = (s) => { if (!softly) { const old = THREE.ShaderChunk.shadowmap_pars_fragment, list = /float getShadow\(([^)]*)\)/.exec(old)?.[1]; softly = list ? old.replace('float getShadow(', `float getShadow(${list}) {
    vec3 c_ = shadowCoord.xyz / shadowCoord.w; c_.z += shadowBias - 0.0006; if (c_.x < 0.0 || c_.x > 1.0 || c_.y < 0.0 || c_.y > 1.0 || c_.z > 1.0) return 1.0;
    float a_ = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), sum_ = 0.0; vec2 one_ = 6.5 / shadowMapSize;
    for (int i = 0; i < 12; i++) { float r_ = sqrt((float(i) + 0.5) / 12.0), t_ = a_ + float(i) * 2.3999632; sum_ += texture2DCompare(shadowMap, c_.xy + one_ * r_ * vec2(cos(t_), sin(t_)), c_.z); } return sum_ / 12.0; }
  float hardShadow(`) : old; } s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', softly); };
