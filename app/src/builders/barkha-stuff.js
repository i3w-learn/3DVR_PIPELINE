/**
 * What every part of "Sunny day and rainy day" (barkha.js) shares: small sums, how pictures come in, and THE WEATHER IN
 * EVERY MATERIAL. One set of numbers (`U`) is written once a picture by barkha-mausam.js, and everything that is seen reads
 * it: the sky, the far hills, the field, the lane, the house, the skin of the children. So one cloud draws one shadow over
 * all of them, one rain hangs before all of them, and all of them grow wet and dry together.
 *
 * Registers nothing.
 */
import { soften } from './mamta-stuff.js';
export { COVER, Heap, TAU, V, after, blend, clamp, clamp01, dots, during, hold, mix, mix3, pop, quiet, rgb, shape, smooth, soften, solid, some, swing, track } from './mamta-stuff.js';

const pictures = new Map(), PLACE = 'assets/textures/';
/** A picture file, asked for once; `ready` in its userData when it is here. */
export function picture(name, { repeat = false, srgb = true } = {}) {
  const key = `${name}|${repeat}|${srgb}`; if (pictures.has(key)) return pictures.get(key); const map = new THREE.TextureLoader().load(PLACE + name, () => { map.userData.ready = true; }, undefined, () => { map.userData.ready = true; console.error(`[barkha] no picture ${name}`); });
  map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; map.anisotropy = 8; pictures.set(key, map); return map;
}
export const allHere = () => [...pictures.values()].every((m) => m.userData.ready);
export const letPicturesGo = () => { for (const m of pictures.values()) m.dispose(); pictures.clear(); };
export const numbersOf = async (name) => (await fetch(PLACE + name)).arrayBuffer();
/** Grey bands under each other in one file, put side by side into a texture of four. */
export async function bandsOf(name, count, order) {
  const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = PLACE + name; }), W = img.naturalWidth, H = img.naturalHeight / count, c = document.createElement('canvas'); c.width = W; c.height = img.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const from = g.getImageData(0, 0, W, H * count).data, data = new Uint8Array(W * H * 4);
  for (let q = 0; q < 4; q += 1) for (let y = 0; y < H; y += 1) { let to = ((H - 1 - y) * W) * 4 + q, at = (order[q] * H + y) * W * 4; for (let x = 0; x < W; x += 1, to += 4, at += 4) data[to] = from[at]; } return data && { data, W, H };
}
/** A number from soft noise, 0 to 1, the same for the same place. */
export const lumps = (x, y, own = 1) => { const f = (k) => k * k * (3 - 2 * k), q = (a, b) => { const v = Math.sin((a * 1.13 + b * 57.7) * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); }, i = Math.floor(x), j = Math.floor(y), u = f(x - i), v = f(y - j); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };

/** The set is a little larger than life, so that these children are as tall as the child who looks: where it lies in the room, and how large. */
export const SIZE = 1.25, EYE = [0, 1.12, 0];
const n = (value = 0) => ({ value }), v3 = (x = 0, y = 0, z = 0) => n(new THREE.Vector3(x, y, z)), v4 = (x = 0, y = 0, z = 0, w = 0) => n(new THREE.Vector4(x, y, z, w));
export const U = {
  setAt: v3(), setSize: n(SIZE), beat: n(), wind: n(0.3),
  /** The sun as it is seen; from where its light falls on things; its colour and strength for far things. */
  sunTo: v3(0, 1, 0), lightTo: v3(0, 1, 0), sunHue: v3(3, 2.8, 2.4),
  /** The front of the great cloud: which way it stands (across, ahead), how far off its edge is, in metres, how wide it is torn. */
  front: v4(0.5, -0.86, 11000, 1500), drift: n(new THREE.Vector2()), gaps: n(0), deck: n(null),
  /** The rain under it: how much of what is behind a metre of rain it hides; the same for things near by; its colour. */
  rainFar: n(0.0004), rainNear: n(0), rainHue: v3(0.5, 0.56, 0.62), rainFrom: n(9000),
  /** The clear air: low, high, round the sun; how far one sees. */
  airLow: v3(0.5, 0.7, 0.9), airHigh: v3(0.07, 0.22, 0.6), glow: v3(1, 0.9, 0.7), haze: n(9000), skyHue: v3(0.5, 0.6, 0.8), under: v3(0.3, 0.34, 0.4),
  /** The ground: how many drops have marked it, how wet it is, how high the water stands, how hard it rains on it. */
  spots: n(0), wet: n(0), level: n(-1), rain: n(0), dice: n(null), mirror: n(null), sunHere: n(1),
};
export const FEET = 900; // how high the feet of the clouds are, in metres

/** Four hundred numbers thrown once: the shader and the script read the same ones, so a ring on the water and the crown over it are in one place. */
export const DICE = 64; const thrown = new Uint8Array(DICE * DICE * 4); { let s = 20260713; for (let i = 0; i < thrown.length; i += 1) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; thrown[i] = (s >>> 13) & 255; } }
export const dice = (i, j, c) => { const m = DICE - 1; return thrown[(((j & m) * DICE) + (i & m)) * 4 + c] / 255; };
U.dice.value = new THREE.DataTexture(thrown, DICE, DICE, THREE.RGBAFormat); U.dice.value.needsUpdate = true;

/** For every shader: the edge of the cloud, its shadow, the rain that hangs in the air, the clear air. */
export const WEATHER = `
uniform vec3 setAt; uniform float setSize; uniform float beat; uniform vec3 sunTo; uniform vec4 front; uniform vec2 drift; uniform float gaps; uniform sampler2D deck; uniform float rainFar, rainNear, rainFrom; uniform vec3 rainHue, airLow, airHigh, glow, skyHue; uniform float haze;
/** How much cloud stands over a spot: metres across and ahead, on the plane of its feet. */
float coverAt(vec2 p) { float a = dot(p, front.xy) - front.z, torn = textureLod(deck, p / 9000.0 + drift, 0.0).a, hole = textureLod(deck, p / 3600.0 - drift * 1.7 + 0.31, 1.0).a; float c = smoothstep(-0.10, 0.34, a / front.w * 0.5 + torn - 0.42); return c * (1.0 - gaps * smoothstep(0.42, 0.60, hole)); }
/** How much sun comes to a spot of the land (metres). The cloud that hides it stands over there where the sun is seen. */
float sunAt(vec2 p) { return 1.0 - coverAt(p + sunTo.xz / max(sunTo.y, 0.12) * ${FEET.toFixed(1)}); }
/** Near by the shadow walks slowly enough to be seen: a metre of the field counts for many. */
float sunNear(vec3 w) { vec2 p = w.xz; float r = length(p); return sunAt(p * (r < 62.0 ? 15.0 : (868.0 + r) / r)); }
/** How much rain hangs between the eye and a thing r metres off, looking along d (flat): it begins where the cloud has got to. */
float rainPath(vec2 d, float r) { float k = dot(d, front.xy), from = rainFrom <= 0.0 ? 0.0 : k > 0.02 ? rainFrom / k : 1e6; return max(0.0, r - from); }
vec3 airAt(vec3 d) { float up = clamp(d.y, 0.0, 1.0), s = max(dot(d, sunTo), 0.0), low = exp(-up * 4.6); vec3 c = mix(airHigh, airLow, low * 0.86 + 0.14 * exp(-up * 1.3)); return c + glow * (0.16 * pow(s, 3.0) * (0.4 + 0.6 * low) + 0.42 * pow(s, 22.0)); }
/** What the air does to a thing: far off it goes into the light of the sky, and behind the rain into the grey of the rain. */
vec3 airOver(vec3 c, vec3 w) { vec3 e = w - cameraPosition; float r = length(e); vec2 d = normalize(e.xz + 1e-5); vec3 clear = exp(-r / haze * vec3(0.75, 1.0, 1.4)); c = c * clear + airAt(normalize(vec3(d.x, 0.04, d.y))) * (1.0 - clear); return mix(c, rainHue, 1.0 - exp(-r * rainNear)); }`;
export const WEATHERS = ['setAt', 'setSize', 'beat', 'sunTo', 'front', 'drift', 'gaps', 'deck', 'rainFar', 'rainNear', 'rainFrom', 'rainHue', 'airLow', 'airHigh', 'glow', 'skyHue', 'haze'];
export const share = (s, names) => { for (const k of names) s.uniforms[k] = U[k]; };
const LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); if ( UNROLLED_LOOP_INDEX == 0 ) directLight.color *= sunHere_;');
/**
 * Puts the weather into a material: the shadow of the cloud on it, the air and the rain before it, soft edges of shadows, and,
 * when `wet`, how it looks when rain has come to it: darker, fuller, shining. `shelter`: glsl that sets `keep`, how much of the rain comes to a
 * spot (`w`: the spot in the numbers of the set, `up`: how far it looks up). `more(s)` may change the shader further, before.
 */
export function weathered(m, key, { wet = 0, shelter = '', more = null, dark = 0.55, shine = 0.32 } = {}) {
  m.fog = false; m.onBeforeCompile = (s) => {
    more?.(s); share(s, WEATHERS); share(s, ['wet', 'spots', 'dice']); soften(s);
    if (!/varying vec3 vAt_;/.test(s.vertexShader)) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt_; varying float vUp_;').replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 w_ = vec4(transformed, 1.0); vec3 n_ = objectNormal;
#ifdef USE_INSTANCING
  w_ = instanceMatrix * w_; n_ = mat3(instanceMatrix) * n_;
#endif
  vAt_ = (modelMatrix * w_).xyz; vUp_ = normalize(mat3(modelMatrix) * n_ + vec3(0.0, 1e-5, 0.0)).y; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt_; varying float vUp_; uniform float wet, spots; ${WEATHER}`).replace('#include <lights_fragment_begin>', `float sunHere_ = sunNear(vAt_);\n${LIGHTS}`)
      /* a covered sun makes no path of light on wet things */ .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= sunHere_;')
      .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = airOver(max(gl_FragColor.rgb, vec3(0.0)), vAt_);\n#include <tonemapping_fragment>');
    if (wet) s.fragmentShader = s.fragmentShader.replace(/#include <roughnessmap_fragment>|float roughnessFactor = [^;]+;/, (own) => `${own}
  { vec3 w = (vAt_ - setAt) / setSize; float up = vUp_, keep = 1.0; ${shelter}; float got = clamp(wet * keep, 0.0, 1.0) * ${wet.toFixed(2)}; float g_ = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = max(mix(vec3(g_), diffuseColor.rgb, 1.0 + 0.25 * got), vec3(0.0)) * mix(1.0, ${dark.toFixed(2)}, got); roughnessFactor = mix(roughnessFactor, ${shine.toFixed(2)}, got * (0.45 + 0.55 * clamp(up + 0.3, 0.0, 1.0))); }`);
  }; m.customProgramCacheKey = () => `barkha|${key}`; return m;
}
/** The same for a material that has a program of its own already. */
export const joined = (m, key, how = {}) => { const own = m.onBeforeCompile.bind(m); return weathered(m, key, { ...how, more: own }); };
