/**
 * The young macaque of "Anusvar and Chandrabindu" (munder.js): his skin, his fur, his bones. The body is the one of "Bandar Mama" (assets/textures/amrai_bandar.bin, made by
 * this project out of numbers), here without clothes, with fewer skins of fur, and with `wake`: how much of his colour he has (0 grey, asleep).
 *
 * Everything is set afresh for every moment: `rest()`, then trunk and head (turns of `b`), then `reach` (a hand goes to a place), `stand` (a foot), `curl` (fingers), `tail`,
 * then `settle()`. All places are in his own measure: metres, y = 0 under his feet. What he does is in munder-cheez.js, his face in munder-bandar-mukh.js. Registers nothing.
 */
import { clamp01, mix, smooth } from './munder-stuff.js';
const SUN = new THREE.Vector3(-0.78, 0.36, 0.5).normalize();
import { NOISE } from './munder-bandar-noise.js';
import { Mukh, SLOT } from './munder-bandar-mukh.js';

/** The muzzle of a macaque: how far his mouth and chin stand out before the round face he was made with, at (x, y) of it; and how that slopes. */
const MUZZLE = (x, y) => 0.043 * Math.exp(-(((x / 0.047) ** 2) ** 1.35) - ((y - 1.036) / 0.041) ** 2) - 0.007 * Math.exp(-((x / 0.014) ** 2) - ((y - 1.083) / 0.014) ** 2), SLOPE = (x, y) => [(MUZZLE(x + 0.001, y) - MUZZLE(x - 0.001, y)) / 0.002, (MUZZLE(x, y + 0.001) - MUZZLE(x, y - 0.001)) / 0.002];
let body = null; const wide = { Int16Array, Uint16Array, Uint8Array, Int8Array };
/** The file as it lies there: read once. */
export const GREY = '\n{ float g0 = dot(gl_FragColor.rgb, vec3(0.3, 0.55, 0.15)); gl_FragColor.rgb = mix(mix(vec3(g0 * 0.80, g0 * 0.83, g0 * 0.88), gl_FragColor.rgb, 0.36), gl_FragColor.rgb, wake); }\n#include <dithering_fragment>';
export const fetchMama = () => (body ??= fetch('assets/textures/amrai_bandar.bin').then((r) => { if (!r.ok) throw new Error(`amrai_bandar.bin: ${r.status}`); return r.arrayBuffer(); }).then((file) => { const long = new DataView(file).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, long))), lists = {}; for (const [name, kind, from, count] of head.arrays) lists[name] = new wide[kind](file, 4 + long + from, count);
  { const { N, box, deep } = head.front; for (let j = 0, k = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, k += 1) { const x = mix(box[0], box[2], i / (N - 1)), y = mix(box[1], box[3], j / (N - 1)), [a, b] = SLOPE(x, y); lists.rise[k] = Math.min(32767, lists.rise[k] + (MUZZLE(x, y) / deep) * 32767); const u = lists.lean[k * 2] / 127, v = lists.lean[k * 2 + 1] / 127, w = Math.sqrt(Math.max(0.01, 1 - u * u - v * v)), nx = u - a * w, ny = v - b * w, l = Math.hypot(nx, ny, w); lists.lean[k * 2] = (nx / l) * 127; lists.lean[k * 2 + 1] = (ny / l) * 127; } } return { head, lists }; }));

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), B = V(), C = V(), D = V(), E = V(), F = V(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4();
/** How many skins of fur lie over each other, and how long the longest hair is. */
const LAYERS = 3, LONG = 0.050, TUFTS = 420;

/** What moves with the face: the cheeks come up in a smile and swell when the mouth is full (`swell`: his left, his right), the chin goes down when the mouth opens. */
const FACE_MOVES = `uniform float joy; uniform vec2 swell; uniform float jaw; uniform vec4 cheek; uniform vec4 slot;
void faceMoves(vec3 p, inout vec3 q) { if (p.z < 0.02 || p.y < 0.9) return; vec2 ck = vec2(abs(p.x) - cheek.x, p.y - cheek.y - 0.003) / vec2(0.026, 0.020); float up = exp(-dot(ck, ck)) * joy; q.z += 0.0065 * up; q.y += 0.0050 * up;
  { vec2 fl = vec2(abs(p.x) - 0.068, p.y - slot.y - 0.006) / vec2(0.026, 0.027); float full0 = exp(-dot(fl, fl)) * (p.x > 0.0 ? swell.x : swell.y); q.x += sign(p.x) * 0.021 * full0; q.z += 0.013 * full0; }
  float jw = jaw * smoothstep(slot.y + 0.001, slot.y - 0.013, p.y) * smoothstep(0.045, 0.115, p.z); q.y -= 0.021 * jw; q.z -= 0.007 * jw; }`;

/** What lies under his clothes is not drawn: 1 where a place `p` of the body is covered; `waist`: how high the pajama goes. */
const UNDER = `uniform vec3 worn; uniform vec2 lost; uniform float drop;
float hidden(vec3 p, float zone, float waist) { return (zone > 0.5 && zone < 1.5 && (worn.x > 0.75 || (worn.x > 0.25 && abs(p.x) > 0.150 && p.y > 0.42) || (worn.x > 0.55 && p.y > 0.790))) || (zone > 1.5 && zone < 2.5 && worn.y > 0.5) || (zone > 0.5 && zone < 1.5 && worn.y > 0.5 && p.y < waist && abs(p.x) < 0.25) || (zone > 3.5 && zone < 4.5 && worn.z > 0.5) || (zone > 2.5 && zone < 3.5 && (p.x > 0.0 ? lost.x : lost.y) > 0.5) ? 1.0 : 0.0; }`;

/** Where his face is bare: inside a line like a heart, with a small point of fur in the middle of the forehead. `p` in the measure he was sculpted in. The line is the same for skin and fur, so it is neat from near by too. */
const BARE = `float bareFace(vec3 p) { float a = abs(p.x), wob = 0.0050 * (n3(vec3(p.xy * 95.0, 3.0)) - 0.5), top = 1.1660 - 0.020 * exp(-(a / 0.0160) * (a / 0.0160)) + 0.004 * exp(-((a - 0.045) / 0.03) * ((a - 0.045) / 0.03)), side = mix(0.060, 0.0855, smoothstep(0.985, 1.085, p.y)) - 0.016 * smoothstep(1.150, 1.200, p.y);
return min(min(1.0 - smoothstep(-0.0035, 0.0035, p.y - top + wob), 1.0 - smoothstep(-0.0045, 0.0045, a - side + wob)), min(smoothstep(0.972, 0.984, p.y + wob), smoothstep(0.010, 0.026, p.z))); }`;

/** His skin. `soft`: the material of the lids and lips, which lie on his face and are made of the same skin. */
export function skinStuff(u, soft = false) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, side: soft ? THREE.DoubleSide : THREE.FrontSide, shadowSide: THREE.FrontSide }); m.envMapIntensity = 0.85;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${soft ? 'attribute vec4 own;' : 'attribute vec4 look; attribute float zone;'} varying vec4 vLook; varying vec4 vOwn; varying vec3 vOn; varying vec3 vUp; varying float vHide; ${UNDER} ${FACE_MOVES}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvOn = position${soft ? '' : ' + vec3(0.0, zone < 0.5 ? drop : 0.0, 0.0)'}; vUp = normal; ${soft ? 'vHide = 0.0; vOwn = own; vLook = vec4(1.0, 1.0, 0.5, 0.0); faceMoves(position, transformed);' : 'vOwn = vec4(0.0); vLook = look; if (zone < 0.5) faceMoves(vOn, transformed); vHide = hidden(position, zone, 0.520); if (vHide > 0.5) transformed = vec3(0.0, 0.5, 0.0);'}`);
    s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', GREY).replace('#include <common>', `#include <common>
uniform float wake;
precision highp float; uniform mat3 normalMatrix; varying vec4 vLook; varying vec4 vOwn; varying vec3 vOn; varying vec3 vUp; varying float vHide; uniform vec3 sun; uniform float glow; uniform float dusk; uniform float hot; uniform vec4 eye; uniform vec4 cheek; uniform vec4 slot; uniform vec4 slot2; uniform float joy; float wet0 = 0.0; vec3 lean0 = vec3(0.0); ${NOISE} ${SLOT} ${BARE}
float hump(vec2 d, vec2 s) { d /= s; return exp(-dot(d, d)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ if (vHide > 0.02) discard; vec3 p = vOn; float front = step(0.02, p.z) * step(0.9, p.y);
  ${soft ? '' : `if (front > 0.5) { if (slot2.x > 0.0012) { float mu = p.x / slot.x; if (abs(mu) < 1.0 && p.y < mouthTop(mu) && p.y > mouthFoot(mu)) discard; } vec2 o = vec2(abs(p.x) - eye.x, p.y - eye.y); o /= vec2(eye.z * 1.02, o.y > 0.0 ? eye.w * 1.18 : eye.w * 1.04); if (dot(o, o) < 1.0) discard; }`}
  float cloud = n3(p * 23.0), fine = n3(p * 210.0), pore = n3(p * 430.0), rosy = vLook.z, seen = ${soft ? 'vLook.y' : 'front > 0.5 ? max(bareFace(p), vLook.y * step(0.112, abs(p.x))) : vLook.y'};
  vec3 tan0 = mix(vec3(0.350, 0.220, 0.150), vec3(0.375, 0.205, 0.145), clamp(rosy + 0.35 * (cloud - 0.5), 0.0, 1.0)); tan0 *= 0.86 + 0.20 * cloud + 0.14 * (fine - 0.5) + 0.10 * (pore - 0.5);
  // Fine wrinkles: under the eyes, over the brow, down the upper lip.
  vec2 e = vec2(abs(p.x) - eye.x, p.y - eye.y); float under = hump(e - vec2(0.002, -0.034), vec2(0.026, 0.010)), lines = sin((e.y + 1.6 * e.x * e.x * 16.0 + 0.0016 * (fine - 0.5)) * 1500.0) * under, brow = hump(vec2(p.x, p.y - 1.1735), vec2(0.045, 0.008)), folds = sin((p.y + 0.0020 * n3(p * 70.0)) * 1350.0) * brow, lip = hump(vec2(p.x, p.y - 1.042), vec2(0.040, 0.014)) * front, down = sin((p.x + 0.0012 * (fine - 0.5)) * 1050.0) * lip; float crease = (0.6 * lines + 0.55 * folds + 0.30 * down) * front; tan0 *= 1.0 + 0.10 * crease; lean0 += vec3(0.0, 1.0, 0.0) * (0.6 * cos((e.y + 1.6 * e.x * e.x * 16.0) * 1500.0) * under + 0.5 * cos(p.y * 1350.0) * brow) * front * 0.30;
  // Warm where the blood is near: cheeks, nose, the rims of the lids; darker in the hollows.
  float ck = hump(vec2(abs(p.x) - cheek.x, p.y - cheek.y - 0.003 * joy), vec2(0.026, 0.020)) * front; tan0 = mix(tan0, vec3(0.42, 0.175, 0.125), (0.28 + 0.12 * joy) * ck); { float muz = hump(vec2(p.x, p.y - 1.040), vec2(0.050, 0.040)) * front; tan0 = mix(tan0, vec3(0.400, 0.275, 0.195), 0.65 * muz); } tan0 = mix(tan0, vec3(0.56, 0.120, 0.080), 0.55 * hot * front); { float red0 = hump(vec2(abs(p.x) - 0.066, p.y - 1.066), vec2(0.026, 0.026)) * front; tan0 = mix(tan0, vec3(0.62, 0.030, 0.026), min(1.0, 1.25 * hot * red0)); } tan0 = mix(tan0, vec3(0.37, 0.150, 0.110), 0.45 * hump(e, vec2(eye.z * 1.35, eye.w * 1.6)) * front); tan0 = mix(tan0, vec3(0.43, 0.175, 0.12), 0.35 * hump(vec2(p.x, p.y - 1.0755), vec2(0.018, 0.012)) * front);
  // The corners of the mouth lie deeper; in the nostrils it is dark.
  vec2 pit = vec2(abs(p.x) - slot.x * 1.05, p.y - slot.y - slot.z * 0.64); tan0 *= 1.0 - 0.42 * exp(-dot(pit, pit) / 0.000022) * front; vec2 ns = vec2(abs(p.x) - 0.0098, p.y - 1.0695); ns = vec2(ns.x * 0.86 + ns.y * 0.5, -ns.x * 0.5 + ns.y * 0.86) / vec2(0.0058, 0.0030); tan0 *= 1.0 - 0.88 * exp(-dot(ns, ns) * dot(ns, ns)) * front;
  // Under the fur the skin is dark.
  vec3 c = mix(mix(vec3(0.092, 0.066, 0.042), vec3(0.092, 0.066, 0.044), step(0.93, p.y)), tan0, smoothstep(0.0, 0.30, seen)); c = mix(c, vec3(0.31, 0.225, 0.150), 0.85 * vLook.w * (1.0 - smoothstep(0.0, 0.30, seen))); c *= mix(vec3(0.40, 0.31, 0.27), vec3(1.0), vLook.x);
  ${soft ? 'c = mix(c, vOwn.rgb, clamp((vOwn.a - 1.0) * 2.5, 0.0, 0.92)); wet0 = smoothstep(1.36, 1.46, vOwn.a);' : ''}
  diffuseColor.rgb = c; float e1 = 0.35; vec3 q = p * 260.0; float a0 = n3(q); lean0 += vec3(n3(q + vec3(e1, 0.0, 0.0)) - a0, n3(q + vec3(0.0, e1, 0.0)) - a0, n3(q + vec3(0.0, 0.0, e1)) - a0) / e1 * 0.12; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.72, 0.52, vLook.y), 0.2, wet0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  { vec3 g = normalMatrix * lean0; normal = normalize(normal - (g - normal * dot(g, normal)) * (1.0 - 0.8 * wet0) * faceDirection * smoothstep(0.1, 0.6, abs(dot(normal, normalize(vViewPosition))))); vec3 r0 = normalize((viewMatrix * vec4(0.26, 0.30, -0.92, 0.0)).xyz); float in0 = smoothstep(0.035, 0.075, vOn.z) * step(0.95, vOn.y); normal = normalize(normal - r0 * max(0.0, dot(normal, r0) + 0.05) * in0); }')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n  reflectedLight.indirectSpecular *= mix(0.32, 1.0, wet0); reflectedLight.directSpecular *= mix(0.6, 1.0, wet0);').replace('#include <opaque_fragment>', `{ vec3 v0 = normalize(vViewPosition), s0 = normalize((viewMatrix * vec4(sun, 0.0)).xyz), fall = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse; float light = min(1.3, dot(fall, vec3(0.333)) / max(0.05, dot(diffuseColor.rgb, vec3(0.333)))), away = pow(1.0 - clamp(abs(dot(nonPerturbedNormal, v0)), 0.0, 1.0), 3.2), back = max(0.0, dot(nonPerturbedNormal, s0) * 0.5 + 0.5);
  outgoingLight += vec3(1.0, 0.46, 0.20) * away * (0.04 * light + 0.60 * back * back * (1.0 - 0.8 * dusk)) * vLook.y * vLook.x * mix(1.0, smoothstep(0.105, 0.05, vOn.z), step(0.9, vOn.y));
#if NUM_DIR_LIGHTS > 0
  float l0 = dot(normal, directionalLights[0].direction); outgoingLight += diffuseColor.rgb * directionalLights[0].color * 0.3183 * vec3(0.26, 0.10, 0.06) * smoothstep(-0.7, 0.1, l0) * (1.0 - smoothstep(0.0, 0.7, l0)) * vLook.x * vLook.y;
#endif
  outgoingLight += diffuseColor.rgb * vec3(0.66, 0.56, 0.48) * 0.62 * (1.0 - smoothstep(0.05, 0.85, light)) * vLook.y * vLook.x; outgoingLight += diffuseColor.rgb * vec3(1.0, 0.75, 0.45) * 0.22 * glow; }
#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => `munder-skin-${soft ? 1 : 0}`; return m;
}

/** His fur. */
const BACK = new THREE.Vector3(0, 0, -1), M9 = new THREE.Matrix4();
/** Of the first `count` corners of a list (the trunk) the triangles of the legs (zone 2) come first; tells how many corners they are. */
function legsFirst(index, count, zone) { const legs = [], rest = []; for (let i = 0; i < count; i += 3) { const t = [index[i], index[i + 1], index[i + 2]]; (t.every((k) => zone[k] === 2) ? legs : rest).push(...t); } index.set(legs); index.set(rest, legs.length); return legs.length; }
/** The triangles of a list that have no corner on the tail (zone 5). */
function withoutTail(index, zone) { const out = []; for (let i = 0; i < index.length; i += 3) if (![0, 1, 2].some((k) => zone[index[i + k]] > 4.5)) out.push(index[i], index[i + 1], index[i + 2]); return index.constructor.from(out); }
/** The colours of a lock from root to tip, `k` 0 to 1, and how the low sun and the lamps shine through its end. */
const LOCK = `vec3 lock(float k, float light, float cloud, float pale0) { vec3 c = mix(vec3(0.030, 0.023, 0.014), vec3(0.078, 0.060, 0.036), smoothstep(0.0, 0.45, k)); c = mix(c, vec3(0.150, 0.118, 0.066), smoothstep(0.35, 1.0, k) * light); c = mix(c, vec3(0.37, 0.285, 0.190) * (0.60 + 0.42 * k), 0.80 * pale0); return c * (0.86 + 0.28 * cloud); }`;
const THROUGH = `{ vec3 v0 = normalize(vViewPosition), s0 = normalize((viewMatrix * vec4(sun, 0.0)).xyz); float away = pow(1.0 - clamp(abs(dot(normalize(vNormal), v0)), 0.0, 1.0), 1.7), back = pow(max(0.0, dot(normalize(vNormal), s0) * 0.5 + 0.5), 1.5), low0 = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.333)) / max(0.02, dot(diffuseColor.rgb, vec3(0.333)));
  outgoingLight += (diffuseColor.rgb + 0.05) * vec3(1.0, 0.56, 0.24) * away * tip0 * (0.45 + 3.4 * back * (1.0 - 0.6 * dusk)); outgoingLight += diffuseColor.rgb * vec3(0.72, 0.60, 0.50) * 0.30 * (1.0 - smoothstep(0.05, 0.85, low0)); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.75, 0.45) * 0.35 * glow * (0.4 + tip0); }
#include <opaque_fragment>`;

function furStuff(u) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide, alphaToCoverage: true }); m.envMapIntensity = 0.8;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 look; attribute vec4 comb; attribute float zone; attribute float layer; varying float vLayer; varying float vLong; varying vec4 vLook; varying vec3 vOn; varying vec3 vWay; varying float vHide; uniform float clock; ${UNDER} ${FACE_MOVES}`)
      // The wind lifts the tips a little.
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vLayer = layer; vLook = look; vOn = position; vLong = comb.w; float h = comb.w * ${LONG.toFixed(3)}; vec3 way = comb.xyz * 1.27; vWay = way + normal * 0.25; transformed += normal * h * layer * mix(1.0, 0.60, length(way)) + way * h * layer * (0.35 + 0.75 * layer) + vec3(0.0, -0.12, 0.0) * h * layer * layer; transformed.x += 0.0016 * layer * layer * sin(clock * 1.7 + position.y * 9.0 + position.z * 7.0) * step(0.05, comb.w);
if (zone < 0.5) faceMoves(position + vec3(0.0, drop, 0.0), transformed); vHide = zone;`);
    s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', GREY).replace('#include <common>', `#include <common>
uniform float wake;
precision highp float; varying float vLayer; varying float vLong; varying vec4 vLook; varying vec3 vOn; varying vec3 vWay; varying float vHide; uniform vec3 sun; uniform float glow; uniform float dusk; float tip0 = 0.0; ${NOISE} ${LOCK} ${UNDER} ${BARE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ if (hidden(vOn, vHide, 0.500) > 0.5) discard; vec3 p = vOn, T = normalize(vWay + vec3(0.0, 0.0001, 0.0)), q = p - T * dot(p, T) * 0.80;
  // Locks, not dots: long along the way the hair is combed. What would be finer than a point of the picture is left out.
  float wide = max(length(dFdx(p)), length(dFdy(p))), see = 1.0 - smoothstep(0.30, 0.75, wide * 270.0), big = n3(q * 58.0 + 8.0), lockk = n3(q * 118.0 + 4.0), fine = mix(0.5, n3(q * 270.0), see), cloud = n3(p * 11.0), hair = smoothstep(0.20, 0.80, 0.40 * lockk + 0.34 * big + 0.26 * fine), brief = 1.0 - smoothstep(0.04, 0.30, vLong);
  float over = hair * mix(1.0, 0.8, brief) + 0.02 - vLayer * 0.90 - 0.6 * smoothstep(0.05, 0.01, vLong); if (vHide < 0.5 && p.z > 0.0) over -= 1.6 * bareFace(p + vec3(0.0, drop, 0.0)); float held = clamp(over / max(fwidth(over) * 1.5, 0.12) + 0.5, 0.0, 1.0); if (held < 0.05) discard;
  float k = clamp(vLayer * 0.80 + 0.30 * hair, 0.0, 1.0); k = mix(k, max(k, 0.70), brief); tip0 = vLayer; vec3 c = lock(k, 0.62 + 0.5 * lockk, cloud, vLook.w); c *= mix(vec3(0.52, 0.44, 0.40), vec3(1.0), clamp(vLook.x + 0.25 * vLayer + 0.5 * brief, 0.0, 1.0)); c = mix(c, vec3(0.125, 0.096, 0.058), 0.45 * brief * (1.0 - vLook.w)); diffuseColor.rgb = c; diffuseColor.a = held; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal *= faceDirection;').replace('#include <opaque_fragment>', THROUGH);
  }; m.customProgramCacheKey = () => 'munder-fur'; return m;
}

/** Loose tufts: narrow leaves of hair that always turn their flat side to us; they are seen where the body turns away from us, so its edge is soft. */
function tufts(list, base, u) {
  const { position: P, normal: N, look: K, comb: C, zone: Z, skinIndex: I, skinWeight: W } = base, tri = [], sum = []; let all = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), rnd = (() => { let s = 11; return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; }; })();
  for (let i = 0; i < list.length; i += 3) { const t = [list[i], list[i + 1], list[i + 2]]; a.fromBufferAttribute(P, t[0]); b.fromBufferAttribute(P, t[1]).sub(a); c.fromBufferAttribute(P, t[2]).sub(a); const long = Math.min(...t.map((k) => C.getW(k))), zone = Z.getX(t[0]), belly = K.getW(t[0]) > 0.5 && zone > 0.5 && zone < 1.5 ? 0.35 : 1, w = b.cross(c).length() * (long > 0.2 ? 1 : 0) * (zone < 0.5 ? 1.7 : zone > 4.5 ? 1.5 : zone > 1.5 ? 0.6 : 1) * belly; if (w <= 0) continue; all += w; tri.push(t); sum.push(all); }
  const own = Array.from({ length: TUFTS }, () => { const q = rnd() * all; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m] < q) lo = m + 1; else hi = m; } let x = rnd(), y = rnd(); if (x + y > 1) { x = 1 - x; y = 1 - y; } return { t: tri[lo], k: [1 - x - y, x, y], zone: Z.getX(tri[lo][0]) }; }).sort((p, q) => (p.zone === 1 || p.zone === 2 ? p.zone : 0) - (q.zone === 1 || q.zone === 2 ? q.zone : 0)), n = own.length;
  const root = new Float32Array(n * 3), rise = new Float32Array(n * 3), way = new Float32Array(n * 4), look = new Float32Array(n * 4), more = new Float32Array(n * 2), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4);
  own.forEach(({ t, k, zone }, i) => { const near = t[k.indexOf(Math.max(...k))], mixed = (A, j, get) => t.reduce((s0, v, q) => s0 + get(A, v, j) * k[q], 0), three = (A, v, j) => A.getComponent(v, j); for (let j = 0; j < 3; j += 1) { root[i * 3 + j] = mixed(P, j, three); rise[i * 3 + j] = mixed(N, j, three); } for (let j = 0; j < 4; j += 1) { way[i * 4 + j] = mixed(C, j, three); look[i * 4 + j] = mixed(K, j, three); si[i * 4 + j] = I.getComponent(near, j); sw[i * 4 + j] = W.getComponent(near, j); } more[i * 2] = zone; more[i * 2 + 1] = rnd(); });
  const g = new THREE.InstancedBufferGeometry(), at = [], index = []; for (let i = 0; i <= 2; i += 1) for (const s of [-1, 1]) at.push(s, i / 2, 0); for (let i = 0; i < 2; i += 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); for (const [name, list0, k] of [['root', root, 3], ['rise', rise, 3], ['comb', way, 4], ['look', look, 4], ['more', more, 2], ['skinWeight', sw, 4]]) g.setAttribute(name, new THREE.InstancedBufferAttribute(list0, k)); g.setAttribute('skinIndex', new THREE.InstancedBufferAttribute(si, 4)); g.instanceCount = n;
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide, alphaToCoverage: true }); m.envMapIntensity = 0.8;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 root; attribute vec3 rise; attribute vec4 comb; attribute vec4 look; attribute vec2 more; varying vec4 vLook; varying vec3 vT; varying float vFace; varying float vCloud; uniform float clock; ${UNDER} ${FACE_MOVES}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = rise;').replace('#include <begin_vertex>', 'vec3 transformed = root; if (more.x < 0.5) faceMoves(root + vec3(0.0, drop, 0.0), transformed); transformed += rise * comb.w * 0.006; float gone = hidden(root, more.x, 0.525); vLook = look; vCloud = fract(more.y * 7.3); vT = vec3(position.xy, more.y);')
      .replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0); vec3 grow = rise * 0.80 + comb.xyz * 1.27 * 0.85 + vec3(0.10 * sin(more.y * 40.0), -0.12, 0.10 * cos(more.y * 57.0)), to = normalize(mat3(modelViewMatrix) * (mat3(skinMatrix) * grow)), eye0 = normalize(mvPosition.xyz), beside = normalize(cross(to, eye0)); vFace = abs(dot(normalize(vNormal), eye0));
  float big0 = length(modelMatrix[0].xyz), long0 = comb.w * ${(LONG * 1.30).toFixed(4)} * (0.75 + 0.5 * more.y) * big0, k0 = position.y; mvPosition.xyz += to * long0 * k0 + mat3(viewMatrix) * vec3(0.12 * sin(clock * 1.6 + root.y * 9.0 + more.y * 3.0), -0.30, 0.0) * long0 * k0 * k0 + beside * position.x * (0.0075 + 0.0060 * fract(more.y * 13.0)) * big0 * (1.0 - 0.45 * k0); if (gone > 0.5) mvPosition.xyz = vec3(0.0, 0.0, 1.0); gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', GREY).replace('#include <common>', `#include <common>
uniform float wake;
precision highp float; varying vec4 vLook; varying vec3 vT; varying float vFace; varying float vCloud; uniform vec3 sun; uniform float glow; uniform float dusk; float tip0 = 0.0; ${LOCK}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float y = vT.y, x = vT.x + 0.35 * y * y * sin(vT.z * 31.0), n = x * 2.4 + vT.z * 9.0, id = floor(n), f = abs(fract(n) - 0.5) * 2.0, l = 0.62 + 0.38 * fract(sin(id * 12.9 + vT.z * 78.2) * 437.5), body0 = smoothstep(1.0, 0.72, abs(x) + 0.30 * y), hair = smoothstep(0.0, 0.30, (1.0 - f) - 1.15 * smoothstep(0.25, 1.0, y / l)), a = body0 * hair * smoothstep(0.0, 0.10, l - y) * (1.0 - smoothstep(0.42, 0.80, vFace)); if (a < 0.05) discard;
  tip0 = 0.35 + 0.65 * y; vec3 c = lock(0.35 + 0.65 * y, 0.95, vCloud, vLook.w); c *= mix(0.72, 1.0, vLook.x); diffuseColor.rgb = c; diffuseColor.a = a; }`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;').replace('#include <opaque_fragment>', THROUGH);
  }; m.customProgramCacheKey = () => 'munder-tufts'; return { g, m, loose: own.filter((o) => o.zone !== 1 && o.zone !== 2).length, legless: own.filter((o) => o.zone !== 2).length };
}

/** How the fingers lie: four fingers at root, middle and end, the thumb the same; how far they are spread. */
const HOLDS = { loose: [[0.28, 0.34, 0.22], [0.10, 0.12, 0.08], 0.0], open: [[-0.12, 0.02, 0.0], [-0.30, -0.05, 0.0], 0.16], flat: [[0.02, 0.05, 0.03], [0.05, 0.05, 0.03], 0.02], fist: [[1.15, 1.45, 0.80], [0.55, 0.65, 0.45], 0.0], pinch: [[0.72, 0.85, 0.42], [0.62, 0.42, 0.30], 0.02], hook: [[0.62, 1.05, 0.62], [0.42, 0.45, 0.30], 0.0], cup: [[0.42, 0.42, 0.26], [0.25, 0.20, 0.12], 0.05], point: [[1.05, 1.35, 0.75], [0.60, 0.65, 0.40], 0.0] };
/** How fingers lie, as eight numbers: three joints of a finger, three of the thumb, how far they are spread, and whether the first stays straight. */
export const holdOf = (kind) => [...HOLDS[kind][0], ...HOLDS[kind][1], HOLDS[kind][2], kind === 'point' ? 1 : 0];
/** His head is drawn larger than it was made, as the young ones have it; and all of him is drawn this much larger. */
export const EASY = 1.30, TALL = 1.12;

export class Mama {
  constructor(root) {
    this.root = root; const place = this.place = new THREE.Group(); root.add(place); this.b = {}; this.hands = [{}, {}]; this.now = {};
    this.u = { wake: { value: 1 }, sun: { value: SUN }, glow: { value: 0 }, dusk: { value: 0 }, hot: { value: 0 }, swell: { value: new THREE.Vector2() }, worn: { value: V() }, lost: { value: new THREE.Vector2() }, drop: { value: 0 }, clock: { value: 0 }, joy: { value: 0 }, jaw: { value: 0 }, cheek: { value: new THREE.Vector4() }, eye: { value: new THREE.Vector4() }, slot: { value: new THREE.Vector4(0.05, 1.018, 0, 0) }, slot2: { value: new THREE.Vector4() } };
    this.ready = fetchMama().then((b) => { if (!this.gone) this.build(b); return this; });
  }

  build({ head, lists }) {
    const { u, place } = this, f = head.face; this.head = head; u.drop.value = head.drop; u.eye.value.set(f.eye.x, f.eye.y, f.eye.w, f.eye.up); u.cheek.value.set(f.cheek.x, f.cheek.y, 0, 0); u.slot.value.set(f.mouth.w, f.mouth.y, 0, 0);
    const list = head.bones.map((b) => { const o = new THREE.Bone(); o.name = b.name; this.b[b.name] = o; return o; }); this.bones = list; this.home = {}; head.bones.forEach((b, i) => { const up = b.on < 0 ? [0, 0, 0] : head.bones[b.on].at; list[i].position.set(b.at[0] - up[0], b.at[1] - up[1], b.at[2] - up[2]); this.home[b.name] = { at: V(...b.at), own: list[i].position.clone() }; (b.on < 0 ? place : list[b.on]).add(list[i]); });
    this.skeleton = new THREE.Skeleton(list, head.bones.map((b) => new THREE.Matrix4().makeTranslation(-b.at[0], -b.at[1], -b.at[2])));
    const n = head.corners, p = new Float32Array(n * 3), no = new Float32Array(n * 3), zone = new Float32Array(n), base = {}; for (let i = 0; i < n; i += 1) { for (let c = 0; c < 3; c += 1) { p[i * 3 + c] = (lists.position[i * 4 + c] / 32767) * head.scale; no[i * 3 + c] = lists.normal[i * 4 + c] / 127; } zone[i] = lists.normal[i * 4 + 3]; if (zone[i] === 0 && p[i * 3 + 2] > 0.02) { const k = smooth((p[i * 3 + 2] - 0.02) / 0.05), x = p[i * 3], y = p[i * 3 + 1] + head.drop, [a, b] = SLOPE(x, y), w = no[i * 3 + 2] * k; no[i * 3] -= a * w; no[i * 3 + 1] -= b * w; p[i * 3 + 2] += MUZZLE(x, y) * k; } }
    Object.assign(base, { position: new THREE.BufferAttribute(p, 3), normal: new THREE.BufferAttribute(no, 3), zone: new THREE.BufferAttribute(zone, 1), skinIndex: new THREE.BufferAttribute(lists.skinIndex, 4), skinWeight: new THREE.BufferAttribute(lists.skinWeight, 4, true), look: new THREE.BufferAttribute(lists.look, 4, true), comb: new THREE.BufferAttribute(lists.comb, 4, true) });
    const cut = (o) => { const from = Math.min(...Object.values(o).map((v) => v[0])), to = Math.max(...Object.values(o).map((v) => v[0] + v[1])); return new THREE.BufferAttribute(lists.index.slice(from, to), 1); }, hang = (g, m, how) => { const mesh = new THREE.SkinnedMesh(g, m); mesh.frustumCulled = false; mesh.userData = how; place.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(this.skeleton, new THREE.Matrix4()); return mesh; };
    place.updateMatrixWorld(true); const g = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(base)) if (k !== 'comb') g.setAttribute(k, v); g.setIndex(cut(head.skin)); this.skin = hang(g, skinStuff(u), { castShadow: false, receiveShadow: true });
    const h = new THREE.InstancedBufferGeometry(); for (const [k, v] of Object.entries(base)) h.setAttribute(k, v); h.setIndex(cut(head.fur)); h.setAttribute('layer', new THREE.InstancedBufferAttribute(Float32Array.from({ length: LAYERS }, (_, i) => (i + 0.6) / (LAYERS - 0.4)), 1)); h.instanceCount = LAYERS; this.fur = hang(h, furStuff(u), { castShadow: false, receiveShadow: true }); this.fur.renderOrder = 0.2; this.under = [[this.skin, head.skin], [this.fur, head.fur]].map(([o, l]) => [0, legsFirst(o.geometry.index.array, l.trunk[1], zone), l.trunk[1]]);
    { const { g: t, m, loose, legless } = tufts(lists.index.slice(Math.min(...Object.values(head.fur).map((v) => v[0])), Math.max(...Object.values(head.fur).map((v) => v[0] + v[1]))), base, u); this.loose = hang(t, m, { castShadow: false, receiveShadow: true }); this.loose.renderOrder = 0.3; this.few = [TUFTS, legless, loose]; }
    // A plain copy of him throws the shadow; without the tail, whose thin line on the ground would look like a crack.
    const sg = new THREE.BufferGeometry(); for (const k of ['position', 'skinIndex', 'skinWeight']) sg.setAttribute(k, base[k]); sg.setIndex(new THREE.BufferAttribute(withoutTail(lists.index.slice(head.shade[0], head.shade[0] + head.shade[1]), zone), 1)); sg.setDrawRange(0, 0); const s = this.shade = hang(sg, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.DoubleSide }), { castShadow: true, receiveShadow: false }); s.castShadow = true; s.onBeforeShadow = () => sg.setDrawRange(0, Infinity); s.onAfterShadow = () => sg.setDrawRange(0, 0);
    // Face and what lies on it is written in the measure of the whole body.
    const mask = this.mask = new THREE.Group(); mask.position.copy(this.home.head.at).multiplyScalar(-1); mask.position.y -= head.drop; this.b.head.add(mask); this.face = new Mukh(mask, head, lists, u, skinStuff(u, true), { brow: 0, iris: 1.22, lip: [0.24, 0.125, 0.09], pink: [0.27, 0.15, 0.10], teeth: 0.5, dye: [0.30, 0.125, 0.030] });
    this.dir = {}; for (const n0 of ['L', 'R']) { const H = this.home, way = (a, b) => H[b].at.clone().sub(H[a].at).normalize(); this.dir[n0] = { arm: way(`arm${n0}`, `fore${n0}`), fore: way(`fore${n0}`, `hand${n0}`), thigh: way(`thigh${n0}`, `shin${n0}`), shin: way(`shin${n0}`, `foot${n0}`), palm: V((n0 === 'L' ? 1 : -1) * head.palm[0], head.palm[1], head.palm[2]) }; }
    const H = this.home; this.size = { arm: H.armL.at.distanceTo(H.foreL.at), fore: H.foreL.at.distanceTo(H.handL.at), thigh: H.thighL.at.distanceTo(H.shinL.at), shin: H.shinL.at.distanceTo(H.footL.at), ankle: H.footL.at.y }; this.reaches(base); this.rest(); this.built = true; this.settle();
  }

  /** Everything as he was made; the head large, as the young ones have it. */
  rest() { for (const b of this.bones) { b.position.copy(this.home[b.name].own); b.quaternion.identity(); b.scale.setScalar(1); } this.b.head.scale.setScalar(EASY); this.b.head.position.z += 0.016; this.place.position.set(0, 0, 0); this.place.rotation.set(0, 0, 0); this.place.scale.setScalar(TALL); this.now = {}; this.place.updateMatrixWorld(true); }
  /** How far his head (fur and muzzle, without the ears) reaches from its middle to every side: cloth that is drawn over it goes round this and never through it. */
  reaches({ position: P, normal: N, comb: K, zone: Z, skinIndex: I }) {
    const [A, B] = [this.round, this.high] = [32, 18], R = this.far = new Float32Array((A + 1) * (B + 1)), ear = ['earL', 'earR'].map((n) => this.bones.indexOf(this.b[n])); this.wide = new Float32Array(A + 1); this.core = V(0, 1.0, 0).sub(this.home.head.at);
    for (let i = 0; i < P.count; i += 1) { if (Z.getX(i) !== 0 || P.getY(i) < 0.83 || ear.includes(I.getX(i))) continue; const f = K.getW(i) * LONG * 0.62, x = P.getX(i) + N.getX(i) * f, y = P.getY(i) + N.getY(i) * f - 1.0, z = P.getZ(i) + N.getZ(i) * f, r = Math.hypot(x, y, z), a = (Math.atan2(x, z) / (Math.PI * 2) + 0.5) * A, b = (Math.acos(y / r) / Math.PI) * B; for (const p of [Math.floor(a), Math.ceil(a)]) for (const q of [Math.floor(b), Math.ceil(b)]) { const n = q * (A + 1) + p; R[n] = Math.max(R[n], r); } }
    const at = (p, q) => R[q * (A + 1) + ((p % A) + A) % A]; for (let q = 0; q <= B; q += 1) R[q * (A + 1) + A] = R[q * (A + 1)] = Math.max(R[q * (A + 1)], R[q * (A + 1) + A]); for (const q of [0, 1, B - 1, B]) { const row = Array.from({ length: A }, (_, p) => at(p, q)), most = Math.max(...row); if (q === 0 || q === B) R.fill(most, q * (A + 1), q * (A + 1) + A + 1); }
    for (let n = 0; n < 4; n += 1) { const old = R.slice(); for (let q = 0; q <= B; q += 1) for (let p = 0; p <= A; p += 1) { const k = q * (A + 1) + p; if (old[k]) continue; let sum = 0, c = 0; for (const [dp, dq] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const v = q + dq < 0 || q + dq > B ? 0 : old[(q + dq) * (A + 1) + ((p + dp) % A + A) % A]; if (v) { sum += v; c += 1; } } if (c) R[k] = sum / c; } }
    // Below his nose cloth hangs straight down from the muzzle: how far that is, to every side.
    for (let p = 0; p <= A; p += 1) for (let q = 8; q <= 12; q += 1) this.wide[p] = Math.max(this.wide[p], R[q * (A + 1) + p] * Math.sin((q / B) * Math.PI));
  }
  /** A place `p` (his own measure) of cloth over his head is brought out to `thick` over it. `much`: how far; `hangs` 1: under his muzzle the cloth hangs down from it. Before that: `overHead()`, once for each picture. */
  overHead() { (this.back ??= new THREE.Matrix4()).multiplyMatrices(this.own, this.b.head.matrixWorld); (this.into ??= new THREE.Matrix4()).copy(this.back).invert(); return this; }
  outside(p, thick, much = 1, hangs = 0) {
    if (much <= 0) return p; const A = this.round, B = this.high, q = E.copy(p).applyMatrix4(this.into).sub(this.core), r = q.length(); if (r > 0.34 || r < 1e-4) return p; const a = (Math.atan2(q.x, q.z) / (Math.PI * 2) + 0.5) * A, b = (Math.acos(Math.max(-1, Math.min(1, q.y / r))) / Math.PI) * B, i = Math.min(A - 1, Math.floor(a)), j = Math.min(B - 1, Math.floor(b)), u = a - i, v = b - j, R = this.far, at = (m, n) => R[n * (A + 1) + m], lim = mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), v) + thick / EASY; let moved = false;
    if (r < lim) { q.multiplyScalar(mix(1, lim / r, much)); moved = true; }
    if (hangs > 0 && q.y < -0.06) { const w = mix(this.wide[i], this.wide[i + 1], u) + thick / EASY + 0.22 * (q.y + 0.06), h = Math.hypot(q.x, q.z); if (h < w && h > 1e-4) { const f = mix(1, w / h, hangs * much); q.x *= f; q.z *= f; moved = true; } }
    return moved ? p.copy(q.add(this.core).applyMatrix4(this.back)) : p;
  }
  /** After trunk and head are turned: where every joint is now, in his own measure. */
  fix() { this.place.updateWorldMatrix(true, false); this.b.hips.updateMatrixWorld(true); M1.copy(this.place.matrixWorld).invert(); this.own = M1.clone(); }
  /** A point of a bone's own place (`at`: where it is on the body as he was made), now, in his own measure. */
  at(bone, at, out = V()) { const o = this.b[bone]; return out.copy(at).sub(this.home[bone].at).applyMatrix4(o.matrixWorld).applyMatrix4(this.own); }
  turnOf(bone, out) { return out.setFromRotationMatrix(M2.multiplyMatrices(this.own, this.b[bone].matrixWorld)); }
  /** Turn `bone` so that what was made along `a` (with `b` beside it) goes along `c` (with `d` beside it). */
  aim(bone, a, b, c, d) { frame(a, b, M1); frame(c, d, M2); M2.multiply(M1.transpose()); Q.setFromRotationMatrix(M2); this.turnOf(this.b[bone].parent.name, Q2).invert(); this.b[bone].quaternion.copy(Q2.multiply(Q)); this.b[bone].updateMatrixWorld(true); }

  /**
   * Hand `i` (0 his left, 1 his right) goes to `to` with its wrist. `pole`: where the elbow looks; `f`: along the fingers, `n`: out of the palm (his own measure; left out: as the forearm goes); `much`: how far it is there.
   */
  reach(i, to, { pole = [0, -0.6, -0.5], f = null, n = null } = {}) {
    const S = i ? 'R' : 'L', { arm: la, fore: lf } = this.size, d0 = this.dir[S];
    // The shoulder goes with the arm: up and in when he reaches high, forward when he reaches before himself.
    { const o = this.b[`arm${S}`], h = this.home[`arm${S}`]; o.position.copy(h.own); const c = this.b.chest, p = V(...to).applyMatrix4(M1.copy(this.own).invert()); c.worldToLocal(p).sub(h.own); const l = p.length() || 1, high = smooth((p.y / l + 0.1) / 1.0), fore = smooth(p.z / l); o.position.x -= (i ? -1 : 1) * (0.022 * high + 0.014 * fore); o.position.y += 0.034 * high; o.position.z += 0.022 * fore * (1 - high); o.updateMatrixWorld(true); }
    const from = this.at(`arm${S}`, this.home[`arm${S}`].at, A), go = B.set(...to).sub(from), far = Math.min(go.length(), (la + lf) * 0.998), U = C, W = D; go.normalize();
    const P = E.set((i ? -1 : 1) * pole[0], pole[1], pole[2]); P.addScaledVector(go, -P.dot(go)).normalize(); const c = Math.max(-1, Math.min(1, (la * la + far * far - lf * lf) / (2 * la * far))), s = Math.sqrt(1 - c * c); U.copy(go).multiplyScalar(c).addScaledVector(P, s).normalize(); W.copy(go).multiplyScalar(far).addScaledVector(U, -la).normalize();
    // The way the elbow bends: from the upper arm towards the forearm.
    const b = F.copy(W).addScaledVector(U, -W.dot(U)); if (b.lengthSq() < 1e-6) b.copy(P).multiplyScalar(-1); b.normalize(); const cb = W.dot(U), sb = Math.sqrt(Math.max(0, 1 - cb * cb)), b2 = V().copy(U).multiplyScalar(-sb).addScaledVector(b, cb), front = V(0, 0, 1); this.aim(`arm${S}`, d0.arm, front, U, b);
    let side = b2; const w0 = W.clone(); if (f && n) { const nn = V(...n).addScaledVector(w0, -V(...n).dot(w0)); if (nn.lengthSq() > 0.02) { nn.normalize(); // Half of the hand's turn is the forearm's.
      const t = V().crossVectors(w0, nn).multiplyScalar(i ? 1 : -1), a = Math.atan2(V().crossVectors(b2, t).dot(w0), b2.dot(t)); side = b2.clone().applyAxisAngle(w0, a * 0.6); } }
    this.aim(`fore${S}`, d0.fore, front, w0, side); if (f && n) this.aim(`hand${S}`, d0.arm, d0.palm, V(...f), V(...n)); this.hands[i].done = true; return this;
  }
  /** What his clothes cover is not drawn. `worn`: 0 nothing on, 1 the pajama (no legs), 2 kurta and pajama (no trunk either). */
  dressed(worn) { [this.skin, this.fur].forEach((o, i) => o.geometry.setDrawRange(this.under[i][worn], Infinity)); this.loose.geometry.instanceCount = this.few[worn]; }
  /** Fingers of hand `i`: `kind` of HOLDS; `much`: mixed with how they lay. `wave`: each a little later. */
  curl(i, kind, much = 1) {
    if (much <= 0) return this; const S = i ? 'R' : 'L', told = Array.isArray(kind) ? kind : holdOf(kind), [q, th, fan, one] = [told.slice(0, 3), told.slice(3, 6), told[6], told[7]], d = this.dir[S], ax = A.crossVectors(d.arm, d.palm).normalize(), was = this.hands[i]; const now = was.curl ? was.curl.map((v, k) => mix(v, [...q, ...th, fan][k], much)) : [...q, ...th, fan]; was.curl = now;
    for (let k = 0; k < 4; k += 1) { const over = k === 0 ? 1 - 0.95 * one * much : 1, small = 1 + 0.07 * (k - 1.5); for (let j = 0; j < 3; j += 1) { const b = this.b[`f${k}${j}${S}`]; b.quaternion.setFromAxisAngle(ax, now[j] * over * small); if (!j) b.quaternion.multiply(Q.setFromAxisAngle(d.palm, (i ? 1 : -1) * now[6] * (1.5 - k))); } }
    // The thumb comes across the palm.
    B.copy(d.arm).multiplyScalar(-0.35).add(C.set(0, 0, 1)).normalize(); for (let j = 0; j < 3; j += 1) { const b = this.b[`t${j}${S}`]; b.quaternion.setFromAxisAngle(j ? ax : B.crossVectors(C.set(0, 0, 1), d.palm).normalize(), (j ? 1 : 1) * now[3 + j] * (j ? 1 : 1.0)); if (!j) b.quaternion.multiply(Q.setFromAxisAngle(ax, now[3] * 0.5)); } return this;
  }
  /** Foot `i` stands with its ankle at `to`; `turn`: which way its toes look; `tip`: heel up (the toes stay), below 0 toes up. */
  stand(i, to, { turn = 0, tip = 0, roll = 0, pole = [0.12, 0, 1], up = 1 } = {}) {
    const S = i ? 'R' : 'L', { thigh: la, shin: lf } = this.size, d0 = this.dir[S], from = this.at(`thigh${S}`, this.home[`thigh${S}`].at, A), go = B.set(...to).sub(from), far = Math.min(go.length(), (la + lf) * 0.9985), U = C, W = D; go.normalize(); const P = E.set((i ? -1 : 1) * pole[0] + Math.sin(turn) * 0.8, pole[1], pole[2]); P.addScaledVector(go, -P.dot(go)).normalize();
    const c = Math.max(-1, Math.min(1, (la * la + far * far - lf * lf) / (2 * la * far))), s = Math.sqrt(1 - c * c); U.copy(go).multiplyScalar(c).addScaledVector(P, s).normalize(); W.copy(go).multiplyScalar(far).addScaledVector(U, -la).normalize(); const k = F.copy(P).addScaledVector(U, -P.dot(U)).normalize(), k2 = V().copy(P).addScaledVector(W, -P.dot(W)).normalize(), front = V(0, 0, 1); this.aim(`thigh${S}`, d0.thigh, front, U, k); this.aim(`shin${S}`, d0.shin, front, W.clone(), k2);
    Q.setFromEuler(new THREE.Euler(tip, turn, roll, 'YXZ')); if (up < 0) Q.multiply(Q2.setFromAxisAngle(V(1, 0, 0), Math.PI)); this.turnOf(`shin${S}`, Q2).invert(); this.b[`foot${S}`].quaternion.copy(Q2.multiply(Q)); this.b[`toes${S}`].rotation.x = -Math.max(0, tip) * 0.9; this.b[`foot${S}`].updateMatrixWorld(true); return this;
  }
  /** The tail: `up(k)` and `side(k)` say how much it bends at each link (k 0 at its root to 1 at its end), in all its length together. */
  tail(up, side) { const n = this.head.links; for (let i = 0; i < n; i += 1) { const k = i / (n - 1), b = this.b[`tail${i}`]; b.rotation.set(up(k) / n, side(k) / n, 0, 'XYZ'); } return this; }
  /** The end of the tail goes to a place `to` (in his own measure), `much` of the way from where it is; every link keeps its length. */
  tailTo(to, much) {
    if (much <= 0.001) return this; const n = this.head.links, list = Array.from({ length: n }, (_, i) => this.b[`tail${i}`]), own = new THREE.Matrix4(), at = [], turn = new THREE.Quaternion(), LINK = 0.07, D = V(0, 0, 0); this.place.updateMatrixWorld(true); own.copy(this.place.matrixWorld).invert();
    for (const o of list) at.push(o.getWorldPosition(V(0, 0, 0)).applyMatrix4(own)); at.push(V(0, 0, -LINK).applyMatrix4(list[n - 1].matrixWorld).applyMatrix4(own)); const root = at[0].clone(), goal = at[n].clone().lerp(to, much), far = goal.clone().sub(root), most = LINK * n * 0.985; if (far.length() > most) goal.copy(root).addScaledVector(far.normalize(), most);
    for (let k = 0; k < 24; k += 1) { at[n].copy(goal); for (let i = n - 1; i >= 0; i -= 1) { D.subVectors(at[i], at[i + 1]).normalize(); at[i].copy(at[i + 1]).addScaledVector(D, LINK); } at[0].copy(root); for (let i = 1; i <= n; i += 1) { D.subVectors(at[i], at[i - 1]).normalize(); at[i].copy(at[i - 1]).addScaledVector(D, LINK); } }
    const up = list[0].parent.getWorldQuaternion(new THREE.Quaternion()); turn.setFromRotationMatrix(M9.extractRotation(this.place.matrixWorld)).invert(); up.premultiply(turn);
    for (let i = 0; i < n; i += 1) { D.subVectors(at[i + 1], at[i]).normalize().applyQuaternion(turn.copy(up).invert()); list[i].quaternion.setFromUnitVectors(BACK, D); up.multiply(list[i].quaternion); } return this;
  }
  settle() { this.place.updateMatrixWorld(true); }
  /** Where he looks with his eyes: a place in his own measure. */
  look(x, y, z) { const e = this.home.head.at, h = this.b.head; h.updateWorldMatrix(true, false); A.set(x, y, z).applyMatrix4(this.place.matrixWorld); h.worldToLocal(A); A.add(e); A.y += this.head.drop; const f = this.head.face.eye; A.sub(B.set(0, f.y, 0.09)); return [Math.max(-1, Math.min(1, Math.atan2(A.x, Math.max(0.05, A.z)) / 0.55)), Math.max(-1, Math.min(1, Math.atan2(A.y, Math.hypot(A.x, A.z)) / 0.45))]; }
  dispose() { this.gone = true; if (!this.built) return; this.face.dispose(); this.skeleton.dispose(); }
}
/** Three directions that stand on each other: along `a`, `b` made square to it, and what is square to both. */
function frame(a, b, out) { const x = a.clone().normalize(), y = b.clone().addScaledVector(x, -b.dot(x)).normalize(), z = new THREE.Vector3().crossVectors(x, y); return out.makeBasis(x, y, z); }
void clamp01; void smooth;
