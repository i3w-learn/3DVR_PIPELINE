/**
 * What the pond of "मछली जल की रानी है" is measured by, and the water itself.
 *
 * THE VIEW is a split photograph: the pond is cut open before the child, at
 * `FRONT`; over `LEVEL` is air, under it clear water. The line where the two meet
 * never goes up or down.
 *
 * UNDER WATER. Whatever stands in the pond, stone, leg or fish, wears its own
 * stuff, and `wetted` puts the water over it, spot by spot: how much water the
 * look has gone through takes the red out of it and gives it the green-blue of the
 * pond; beams of sun lie in that water; and on all that looks up dances the
 * net of light that the ripples throw. So a leg, a stem or a leaping fish is dry
 * above the line and wet below it, to the very point.
 *
 * `waved` says where the surface is: the same sum here and in every shader.
 */
export const TAU = Math.PI * 2;
export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** A number from 0 to 1 that is always the same for the same two. */
export const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
/** Two sets of numbers, `k` of the way from one to the other. */
export const blend = (a, b, k) => (typeof b === 'number' ? mix(a ?? b, b, k) : Array.isArray(b) ? b.map((v, i) => blend(a?.[i], v, k)) : b && typeof b === 'object' ? Object.fromEntries(Object.keys(b).map((n) => [n, blend(a?.[n], b[n], k)])) : b);
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const quiet = (mesh, takes = false, casts = false) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; return mesh; };
export const after = (t, from, over = 0.3) => smooth((t - from) / over);
export const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));

/** How high the water stands, and where it is cut open before the child (as the set counts). */
export const LEVEL = 1.13, FRONT = -1.22;
/** The steps: from the lowest up, where the front edge of each is and how high its top; and how far they go to the side. */
export const GHAT = { x0: 0.2, x1: 5.2, steps: [[-1.36, LEVEL - 0.62], [-1.62, LEVEL - 0.33], [-1.93, LEVEL + 0.055], [-2.62, LEVEL + 0.24], [-2.98, LEVEL + 0.425], [-3.34, LEVEL + 0.61]], back: -4.3 };

/** The floor of the pond and its banks. */
export function bed(x, z) {
  const wob = 0.05 * Math.sin(x * 1.7 + 0.6) * Math.cos(z * 1.3) + 0.025 * Math.sin(x * 4.1 + z * 3.3), deep = LEVEL - 0.86 + 0.1 * smooth((-z - 1.4) / 2.4) + wob - 0.36 * smooth((z + 1.15) / 0.8);
  const far = 8.6 + 0.9 * Math.sin(x * 0.45 + 1) + 0.4 * Math.sin(x * 1.1), left = 5.6 + 0.5 * Math.sin(z * 0.7), k = Math.max(smooth((-z - far + 1.7) / 1.9), smooth((-x - left + 1.5) / 1.7) * smooth((-z - 1.6) / 1.2), smooth((x - 1.6 + 0.35 * (z + 3)) / 2.2) * smooth((-z - 3.2) / 0.9));
  return mix(deep, LEVEL + 0.13 + 0.5 * smooth((-z - far) / 6) + 0.42 * smooth((x - 2) / 3) * smooth((-z - 3) / 1.6) + 0.35 * smooth((-x - left) / 4) + wob * 0.8, k);
}

/** Rings that run over the water: x, z, when they began (as `beat` counts), how strong. */
export const RINGS = 10;
/** What all of it shares. `flame` is where the great lamp of the evening burns, and how strongly. `net` is the light under water, `shift` where the set stands. */
export const U = {
  beat: { value: 0 }, wind: { value: 0.3 }, probe: { value: 0 }, sunTo: { value: V(-0.6, 0.65, 0.45) }, sunHue: { value: new THREE.Color(1, 0.9, 0.72) }, skyHue: { value: new THREE.Color(0.7, 0.82, 1) }, air: { value: new THREE.Color('#e6e4d2') },
  level: { value: LEVEL }, front: { value: FRONT }, shift: { value: V() }, rings: { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -99, 0)) }, net: { value: null },
  deepHue: { value: new THREE.Color(0.012, 0.13, 0.135) }, litHue: { value: new THREE.Color(0.2, 0.62, 0.5) }, beams: { value: 1 }, glow: { value: 0 }, flame: { value: new THREE.Vector4(0, -9, 0, 0) },
};

/** How high the surface stands over LEVEL at a place of the set. */
export function waved(x, z) {
  const t = U.beat.value; let h = 0.0055 * Math.sin(x * 4.7 + t * 1.7 + z * 1.3) + 0.0042 * Math.sin(x * 9.1 - t * 2.3 + z * 3.1) + 0.0022 * Math.sin(x * 17.3 + t * 3.7 - z * 7.0);
  for (const r of U.rings.value) { const a = t - r.z; if (a < 0 || a > 3.4) continue; const d = Math.hypot(x - r.x, z - r.y), w = (d - a * 0.46) * 24; h += r.w * 0.02 * Math.exp(-a * 1.15) * Math.exp(-w * w * 0.05) * Math.cos(w); }
  return h;
}
export const WAVED = /* glsl */ `
uniform float beat; uniform float level; uniform float front; uniform vec3 shift; uniform vec4 rings[${RINGS}];
float waved(vec2 q) {
  float h = 0.0055 * sin(q.x * 4.7 + beat * 1.7 + q.y * 1.3) + 0.0042 * sin(q.x * 9.1 - beat * 2.3 + q.y * 3.1) + 0.0022 * sin(q.x * 17.3 + beat * 3.7 - q.y * 7.0);
  for (int i = 0; i < ${RINGS}; i += 1) { float a = beat - rings[i].z; if (a < 0.0 || a > 3.4) continue; float d = length(q - rings[i].xy), w = (d - a * 0.46) * 24.0; h += rings[i].w * 0.02 * exp(-a * 1.15) * exp(-w * w * 0.05) * cos(w); }
  return h;
}`;
/** The water seen from the child: its own colour along a look, and what it does to a colour that lies in it. */
export const WATER = /* glsl */ `
uniform sampler2D net; uniform vec3 deepHue; uniform vec3 litHue; uniform vec3 sunTo; uniform vec3 sunHue; uniform vec3 skyHue; uniform float beams; uniform vec4 flame;
vec3 byLamp(vec3 c, vec3 at) { vec3 d = at - shift - flame.xyz; return c * (1.0 + flame.w * vec3(1.5, 0.78, 0.2) / (1.8 + 6.0 * dot(d, d))); }
float beam(vec3 at, float own) { float down = max(0.0, level - at.y), x = at.x - shift.x - down * sunTo.x / max(0.3, sunTo.y); float a = textureLod(net, vec2(x * 0.21 + own + beat * 0.006, 0.23 + own + beat * 0.0045), 2.6).r, b = textureLod(net, vec2(x * 0.47 - beat * 0.008 + own, 0.71 + beat * 0.006), 2.2).r; return smoothstep(0.16, 0.62, a * 0.62 + b * 0.5) * exp(-down * 1.15); }
/** The colour of a deep look into the pond. */
vec3 pondHue(vec3 d) {
  float go = max(0.0, cameraPosition.z - front - shift.z) / max(0.12, -d.z); vec3 a = cameraPosition + d * (go + 0.75), b = cameraPosition + d * (go + 2.1);
  float down = max(0.0, level - mix(a.y, b.y, 0.5)); vec3 c = mix(deepHue, litHue, exp(-down * 1.7)); float side = exp(-0.5 * pow((b.x - shift.x + 0.9) * 0.45, 2.0));
  c *= 0.78 + 0.42 * side; c += beams * litHue * sunHue * vec3(1.15, 1.1, 0.9) * (0.85 * beam(b, 0.0) + 0.5 * beam(a, 0.41)) * (0.55 + 0.6 * side); return c;
}
float netted(vec3 at) { float down = max(0.0, level - at.y); vec2 q = (at.xz - shift.xz - sunTo.xz / max(0.3, sunTo.y) * down) * 0.95; float soft = 0.4 + down * 0.9; return min(textureLod(net, q + beat * vec2(0.021, 0.012), soft).r, textureLod(net, q * 1.27 - beat * vec2(0.016, -0.019) + 0.37, soft).g) * exp(-down * 0.5); }
vec3 inWater(vec3 c, vec3 at, float up) {
  float over = at.y - level; if (over > 0.05) return byLamp(c, at); over -= waved(at.xz - shift.xz); vec3 way = at - cameraPosition; float far = length(way), s0 = clamp((front + shift.z - cameraPosition.z) / min(way.z, -0.001), 0.0, 1.0), s1 = cameraPosition.y > level ? clamp((level - cameraPosition.y) / min(way.y, -0.001), 0.0, 1.0) : 0.0;
  float through = far * (1.0 - max(s0, s1)), wet = smoothstep(0.004, -0.004, over); vec3 lit = c * (0.72 + 5.4 * netted(at) * (0.25 + 0.75 * up) * sunHue) * mix(1.0, 0.78, clamp(-over, 0.0, 1.0)) * vec3(0.92, 1.0, 0.98);
  vec3 left = exp(-through * vec3(0.62, 0.3, 0.33)); vec3 col = lit * left + pondHue(way / far) * (1.0 - left * vec3(1.0, 1.0, 1.0)); return byLamp(mix(c, col, wet), at);
}`;

/** Put the water over a stuff of three.js. `up`: how much a spot looks up, if the stuff has no normal of its own. */
export function wetted(m, key, up = null) {
  const own = m.onBeforeCompile, name = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => {
    own?.call(m, s, r); for (const k of ['beat', 'level', 'front', 'shift', 'rings', 'net', 'deepHue', 'litHue', 'sunTo', 'sunHue', 'skyHue', 'beams', 'flame']) s.uniforms[k] = U[k];
    const has = (text, k) => new RegExp(`uniform\\s+\\w+\\s+${k}\\b`).test(text), once = (text, add) => add.replace(/uniform (\w+) (\w+)(\[\d+\])?;/g, (all, _, k) => (has(text, k) ? '' : all));
    if (!s.vertexShader.includes('#include <project_vertex>')) { if (!s.vertexShader.includes('/*wet*/')) console.warn('[jalrani] no place for the water in', key); }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWet;').replace('/*wet*/', 'vWet = (modelMatrix * vec4(wetAt, 1.0)).xyz;').replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 wetAt = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  wetAt = instanceMatrix * wetAt;
#endif
  vWet = (modelMatrix * wetAt).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWet;${once(s.fragmentShader, WAVED + WATER)}`).replace('#include <opaque_fragment>', `#include <opaque_fragment>\n  gl_FragColor.rgb = inWater(gl_FragColor.rgb, vWet, ${up ?? 'clamp(inverseTransformDirection(normal, viewMatrix).y, 0.0, 1.0)'});`);
  };
  m.customProgramCacheKey = () => `${name ? name() : ''}-jal-${key}`; m.needsUpdate = true; return m;
}

/** The net of light on the floor of clear water, as numbers: two of them, that come round to themselves. */
export function lightNet(N = 256) {
  const data = new Uint8Array(N * N * 4), one = (u, v, time) => {
    const px = ((u * TAU) % TAU) - 250, py = ((v * TAU) % TAU) - 250; let ix = px, iy = py, c = 1;
    for (let n = 0; n < 5; n += 1) { const t = time * (1 - 3.5 / (n + 1)), x = px + Math.cos(t - ix) + Math.sin(t + iy), y = py + Math.sin(t - iy) + Math.cos(t + ix); ix = x; iy = y; c += 1 / Math.hypot(px / (Math.sin(ix + t) / 0.005), py / (Math.cos(iy + t) / 0.005)); }
    return clamp01(Math.abs(1.17 - (c / 5) ** 1.4) ** 7);
  };
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const k = (j * N + i) * 4; data[k] = 255 * one(i / N, j / N, 23.4); data[k + 1] = 255 * one(i / N, j / N, 31.7); data[k + 2] = 0; data[k + 3] = 255; }
  const map = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true; return map;
}
