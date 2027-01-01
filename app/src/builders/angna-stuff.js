/**
 * What the courtyard of "चंदा मामा दूर के" is measured by: small sums everybody
 * uses, and the lights everything goes by (`U`): the clock, how the oil lamps and
 * the stove flicker, and where Chanda Mama is, for he shines himself.
 *
 * TWO LIGHTS make this picture: silver from the moon, gold from the fire. The
 * people are lit by the scene's own lamps; walls, floor and tree work it out for
 * themselves (`POOLS`), so that a pool of gold ends where a real one would.
 */
export { TAU, blend, clamp01, mix, smooth, some } from './sawan-stuff.js';
import { smooth } from './sawan-stuff.js';
import { cloudNoise } from './manghar-sky.js';

/** The ground of the yard. */
export const G = 0;
export const after = (t, from, over = 0.3) => smooth((t - from) / over);
export const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** The same way, but nothing stays in the middle of it: for lids. */
export const quick = (k) => smooth((k - 0.35) / 0.3);
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** Neither throws a shadow; takes one if it is told to. */
export const quiet = (mesh, takes = false) => { mesh.userData.castShadow = false; mesh.userData.receiveShadow = takes; mesh.frustumCulled = false; return mesh; };

/** Where the far moon stands in the set, and which way its light comes. */
export const FAR = [0.8, 7.5, -13.4], MOONWARD = V(0.30, 0.62, -1).normalize();
/** The fires: the lamp in the niche, the lamp beside the cot, the stove; and he himself. */
export const FIRES = [[-1.86, 1.36, -4.05], [0.02, 0.66, -3.32], [1.66, 0.22, -2.2]];

export const U = {
  beat: { value: 0 }, wind: { value: 0.35 }, spots: { value: null },
  fires: { value: [...FIRES.map(([x, y, z]) => new THREE.Vector4(x, y, z, 1)), new THREE.Vector4(0, 1, -2.5, 0)] },
  dyes: { value: [new THREE.Color('#ff9a3c'), new THREE.Color('#ff9a3c'), new THREE.Color('#ff8636'), new THREE.Color('#e6e6ea')] },
};
export const freshNoise = () => { U.spots.value = cloudNoise(); };

/** The light of the fires at place p of the set, on something that looks towards n. */
export const POOLS = `uniform vec4 fires[4]; uniform vec3 dyes[4];
vec3 pools(vec3 p, vec3 n) { vec3 sum = vec3(0.0); for (int i = 0; i < 4; i += 1) { vec3 to = fires[i].xyz - p; float d2 = dot(to, to), l = sqrt(d2), k = dot(n, to) / max(l, 0.001); sum += dyes[i] * fires[i].w * (0.22 + 0.78 * clamp(k * 1.15 + 0.12, 0.0, 1.0)) / (0.16 + 1.05 * d2); } return sum * vec3(1.62, 1.34, 1.2); }`;
/** The song goes in threes. `b` counts bars: 1 on the strong beat, `light` on the two that follow, 0 between them. */
export const three = (b, light = 0.35) => { const q = (b - Math.floor(b)) * 3, n = Math.round(q) % 3; return (n ? light : 1) * (1 - smooth(Math.abs(q - Math.round(q)) * 2)); };
/** Rocking: to one side on a strong beat, to the other on the next. */
export const rock = (b, late = 0) => Math.cos(Math.PI * (b - late));
