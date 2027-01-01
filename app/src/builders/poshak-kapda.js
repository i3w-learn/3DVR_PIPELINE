/**
 * One piece of clothing in "Our clothes" (poshak.js): the same cloth on the line and on a child.
 *
 * tools/build/poshak-cloth.js sewed it (assets/textures/poshak_<name>.bin: each corner knows where it is WORN and where it HANGS), poshak-print.js painted
 * its cloth. `wear` puts it on a skeleton; `hang` gives it to the line; `off` (0 worn, 1 hanging at `line`) carries it from one to the other.
 *
 * CLOTH. Seen near it has threads (`WEAVES`); in its folds it is darker; the sun shines through thin cotton from behind; along its outline lies a little
 * down (much on wool); silk has a shine that runs across it. A skirt swings a moment late (`swing`), spreads when the child turns, and what hangs moves in the wind.
 */
import { lists, numbers, patch, picture, plainly, thinned, quiet, shady, smooth, some, TAU, U } from './poshak-stuff.js';

/* ------------------------------------------------------------- the weaves -- */

const made = new Map();
/** A small picture of the threads as slopes: `f(x, y)` gives the height, x and y from 0 to 1, the same at both ends. */
const slopes = (n, f, deep) => numbers(n, n, (u, v) => { const e = 1 / n, x = (f(u - e, v) - f(u + e, v)) * deep, y = (f(u, v - e) - f(u, v + e)) * deep, l = Math.hypot(x, y, 1); return [0.5 + 0.5 * x / l, 0.5 + 0.5 * y / l, 0.5 + 0.5 / l, 1]; }, { repeat: true });
const uneven = (k, own) => 0.55 + 0.9 * some(k, own), wrap = (i, n) => ((i % n) + n) % n;
/** `size`: how wide the small picture is, in metres. */
const WEAVES = {
  cotton: { size: 0.036, deep: 1.5, rough: 0.94, f: (u, v) => { const N = 26, x = u * N, y = v * N, i = wrap(Math.floor(x), N), j = wrap(Math.floor(y), N), a = Math.sin(Math.PI * (x - Math.floor(x))), b = Math.sin(Math.PI * (y - Math.floor(y))); return (i + j) % 2 ? a ** 0.7 * uneven(i, 3) * (0.55 + 0.45 * b) : b ** 0.7 * uneven(j, 7) * (0.55 + 0.45 * a); } },
  jersey: { size: 0.03, deep: 1.1, rough: 0.92, f: (u, v) => { const N = 18, x = u * N, a = Math.abs((x - Math.floor(x)) * 2 - 1), y = v * N * 1.3333 - a * 0.7; return Math.sin(Math.PI * (y - Math.floor(y))) ** 0.8 * (1 - a * 0.45); } },
  twill: { size: 0.03, deep: 1.0, rough: 0.85, f: (u, v) => { const q = (u + v) * 20; return Math.sin(Math.PI * (q - Math.floor(q))) ** 0.8 * (0.85 + 0.15 * Math.sin((u - v) * TAU * 40)); } },
  wool: { size: 0.034, deep: 1.7, rough: 1, f: (u, v) => { let h = 0; for (const [n, own] of [[17, 1], [31, 2], [61, 3]]) { const x = u * n + 0.8 * Math.sin(v * TAU * 5 + own), i = Math.floor(x), k = smooth(x - i), y = v * n, j = Math.floor(y), m = smooth(y - j), at = (p, q) => some(wrap(p, n) + 97 * wrap(q, n), own); h += (1 - 0.0) * ((at(i, j) * (1 - k) + at(i + 1, j) * k) * (1 - m) + (at(i, j + 1) * (1 - k) + at(i + 1, j + 1) * k) * m) / 3; } return h * 2.4; } },
  silk: { size: 0.04, deep: 0.5, rough: 0.46, f: (u, v) => { const N = 40, y = v * N, j = wrap(Math.floor(y), N); return Math.sin(Math.PI * (y - Math.floor(y))) * uneven(j, 5) + 0.2 * Math.sin(u * TAU * 60); } },
  smooth: { size: 0.2, deep: 0.0, rough: 0.24, f: () => 0 },
};
const weave = (name) => { if (!made.has(name)) { const w = WEAVES[name]; made.set(name, w.deep ? slopes(name === 'wool' ? 128 : 192, w.f, w.deep) : null); } return made.get(name); };
/** What the weaves are made of goes when the lesson goes. */
export const letWeavesGo = () => { for (const m of made.values()) m?.dispose(); made.clear(); };

/* what each piece is made of; `down`: how much soft down lies along its outline; `through`: how much sun shines through it; `waist`, `foot`: from where and to where it swings */
const OF = {
  tee: { weave: 'jersey', through: 0.5 }, frock: { weave: 'cotton', through: 0.6, waist: 0.565, foot: 0.262, wide: 0.225, legs: [0.07, 0.057] }, kurta: { weave: 'cotton', through: 0.45, waist: 0.46, foot: 0.3, wide: 0.15, legs: [0.07, 0.055] }, shirt: { weave: 'cotton', through: 0.5 }, check: { weave: 'cotton', through: 0.65 }, cotton: { weave: 'cotton', through: 0.7, waist: 0.6, foot: 0.29, wide: 0.19, legs: [0.07, 0.057] },
  sweater: { weave: 'wool', down: 1.5, through: 0.05 }, cap: { weave: 'wool', down: 1.5, through: 0 }, mitten: { weave: 'wool', down: 1.5, through: 0 }, sock: { weave: 'jersey', down: 0.4, through: 0 }, raincoat: { weave: 'smooth', through: 0.22, waist: 0.5, foot: 0.285, wide: 0.17, gloss: 1, legs: [0.07, 0.055] }, hood: { weave: 'smooth', through: 0.22, gloss: 1 }, boot: { weave: 'smooth', through: 0, gloss: 0.7 }, shoe: { weave: 'smooth', through: 0, gloss: 0.8 },
  shawl: { weave: 'wool', down: 1.2, through: 0 }, mashoe: { weave: 'smooth', through: 0, gloss: 0.35 },
  shorts: { weave: 'twill', through: 0.1 }, skirt: { weave: 'twill', through: 0.1, waist: 0.55, foot: 0.268, wide: 0.176, legs: [0.07, 0.057] }, pajama: { weave: 'cotton', through: 0.4 }, kameez: { weave: 'cotton', through: 0.4, waist: 0.95, foot: 0.5, wide: 0.24, legs: [0.112, 0.095] }, salwar: { weave: 'cotton', through: 0.4 }, blouse: { weave: 'silk', silk: 0.5, through: 0.1 }, saree: { weave: 'silk', silk: 1, through: 0.12, waist: 0.95, foot: 0.03, wide: 0.19 }, silk: { weave: 'silk', silk: 1, through: 0.35 },
};

/** The program of all cloth. `own`: this piece's own numbers. */
function cloth(own, how, head) {
  const map = picture(`poshak_${how.print ?? head.print ?? head.name}.webp`), w = WEAVES[how.weave], bumps = weave(how.weave), m = new THREE.MeshStandardMaterial({ map, roughness: w.rough, metalness: 0, side: THREE.DoubleSide, envMapIntensity: how.gloss ? 0.9 : 0.55 });
  if (bumps) { const n = bumps.clone(); n.repeat.set((head.size[0] * (head.print ? 1 : 2)) / w.size, head.size[1] / w.size); n.needsUpdate = true; m.normalMap = n; m.normalScale.set(0.55, 0.55); own.maps.push(n); } own.maps.push(map); if (how.tint) m.color.set(how.tint);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own.u, { beat: U.beat, wind: U.wind, wet: U.wet });
    s.vertexShader = moves(s.vertexShader, false);
    // What is worn under a hem lies a little deeper there than it is, so that no thigh pushes it through the cloth above.
    s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nuniform vec4 keep;'], ['#include <project_vertex>', `#include <project_vertex>\n{ float in9 = keep.x < 1.0 ? smoothstep(keep.x - 0.07, keep.x - 0.03, position.y) : 0.0; if (in9 > 0.0) { vec4 m9 = mvPosition; m9.xyz *= 1.0 + 0.2 * in9 / length(m9.xyz); m9 = projectionMatrix * m9; gl_Position.z = m9.z / m9.w * gl_Position.w; } }`]]);
    s.fragmentShader = patch(s.fragmentShader, [
      ['#include <common>', `#include <common>\nvarying float vOpen; varying vec3 vRest; varying vec3 vAlongX; uniform float down; uniform float through; uniform float silk; uniform float gloss; uniform float wet; uniform float beat; uniform vec4 keep; uniform float fade;\nfloat hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
/* rain on a coat: about two dozen drops of all sizes before and behind; some run down and leave a wet line. xy: how the light is bent, z: is there a drop, w: a wet line */
vec4 bead9; void drop9(vec2 d, float r) { float l = length(d) / r; if (l < 1.0) { float k = sqrt(1.0 - l * l); bead9 = vec4(d / r, smoothstep(1.0, 0.72, l), bead9.w); bead9.xy *= 0.35 + 0.65 * (1.0 - k); } }
void beads(vec2 p) { bead9 = vec4(0.0); vec2 q = p / 0.056, c = floor(q); float h = hash21(c + 3.1), h2 = hash21(c + 17.7), h3 = hash21(c + 41.3); if (h > 0.34) drop9((fract(q) - 0.5 - 0.5 * (vec2(h2, h3) - 0.5)) * 0.056 * vec2(1.0, 0.88), mix(0.0036, 0.0102, h2 * h2));
  float n = floor(p.x / 0.043), g = hash21(vec2(n, 7.0)); if (g > 0.5) { float g2 = hash21(vec2(n, 19.0)), run = fract(beat * (0.05 + 0.05 * g2) + g2 * 5.0), y = mix(0.72, 0.27, run * run * 0.55 + run * 0.45), x = (n + 0.5) * 0.043 + 0.012 * (g2 - 0.5) + 0.0025 * sin(p.y * 70.0 + g * 9.0); vec2 d = vec2(p.x - x, p.y - y); float on = smoothstep(0.0, 0.08, run) * smoothstep(1.0, 0.92, run); if (d.y > 0.0) bead9.w = on * smoothstep(0.0026, 0.0012, abs(d.x)) * smoothstep(0.17, 0.0, d.y); drop9(d * vec2(1.0, d.y > 0.0 ? 0.62 : 1.0), 0.0066 * on + 1e-5); } }`],
      ['#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vRest.y > keep.x || vRest.y < keep.y) discard; if (keep.w != 0.0 && abs(vRest.x) < 0.15 && vRest.z > 0.0 && vRest.y < keep.z + keep.w * vRest.x) discard; if (fade < 0.999 && hash21(gl_FragCoord.xy) > fade) discard;'],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.2, gloss * wet * 0.6); roughnessFactor = mix(roughnessFactor, 0.08, max(bead9.z, bead9.w * 0.7)); if (!gl_FrontFacing) roughnessFactor = min(1.0, roughnessFactor + 0.25);'],
      ['#include <color_fragment>', '#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb *= 0.62; bead9 = vec4(0.0); if (gloss * wet > 0.01) { beads(vec2(vRest.x + 0.4 * vRest.z + (vRest.z < 0.0 ? 0.9 : 0.0), vRest.y)); bead9.zw *= gloss * wet; diffuseColor.rgb *= 1.0 - 0.14 * bead9.w; /* a drop is darker above and gathers the light below */ diffuseColor.rgb *= mix(1.0, 0.9 - 0.62 * bead9.y, bead9.z); }'],
      // Drops stand on a wet coat and run down it.
      ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (bead9.z > 0.01) { vec3 t = normalize(cross(vec3(0.0, 1.0, 0.0), normal) + 1e-4), b = cross(normal, t); normal = normalize(normal + (t * bead9.x + b * bead9.y) * 1.5 * bead9.z); }`],
      ['#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float o = clamp(vOpen, 0.0, 1.0); reflectedLight.indirectDiffuse *= pow(vec3(o), vec3(0.9, 1.05, 1.15)); reflectedLight.directDiffuse *= mix(0.55, 1.0, o); reflectedLight.indirectSpecular *= o * o; reflectedLight.directSpecular *= mix(0.35, 1.0, gloss); }'],
      ['#include <opaque_fragment>', `{ vec3 own = diffuseColor.rgb, V = geometryViewDir, fallen = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse; float edge = pow(1.0 - clamp(abs(dot(normal, V)), 0.0, 1.0), 2.4);
  outgoingLight += fallen * edge * (0.16 + 0.55 * down) * vOpen;
  #if NUM_DIR_LIGHTS > 0
  { vec3 L = directionalLights[0].direction, hue = directionalLights[0].color * RECIPROCAL_PI; float n = dot(normal, L); /* thin cloth with the sun behind it */ outgoingLight += own * (0.35 + 0.65 * own) * hue * through * clamp(-n, 0.0, 1.0) * mix(0.5, 1.0, vOpen);
    if (silk > 0.0) { /* it shines across its threads, in a paler and a warmer light */ vec3 T = normalize(vAlongX), H = normalize(L + V); float a = dot(T, H), b = pow(max(0.0, 1.0 - a * a), 26.0) * smoothstep(-0.2, 0.5, n); outgoingLight += silk * hue * b * (0.16 * own + vec3(0.075, 0.045, 0.05)) * vOpen; outgoingLight += silk * reflectedLight.indirectDiffuse * vec3(0.55, 0.3, 0.42) * edge; } }
  #endif
}
#include <opaque_fragment>`],
    ]);
  };
  m.customProgramCacheKey = () => 'poshak-cloth'; return m;
}
/** How it moves: carried from the line to the body, swung, spread, blown. The shadow does the same. */
function moves(text, plain) {
  const GO = `
  if (thick.x > 0.0 && off < 1.0 && position.y < swingFrom.x) { /* a skirt never lets a leg through: it lies over the leg that comes forward */ vec2 mid9 = 0.5 * (legs[0].xz + legs[3].xz), o9 = normalize(position.xz + vec2(0.0, 1e-4)); float d9 = smoothstep(0.0, 0.07, swingFrom.x - position.y); for (int j = 0; j < 2; j += 1) { vec3 a9 = legs[j * 3], b9 = legs[j * 3 + 1], c9 = legs[j * 3 + 2]; vec2 p9; float r9; if (transformed.y > b9.y) { float t = clamp((a9.y - transformed.y) / max(0.001, a9.y - b9.y), 0.0, 1.0); p9 = mix(a9.xz, b9.xz, t); r9 = mix(thick.x, thick.y, t) / max(0.42, (a9.y - b9.y) / max(0.01, distance(a9, b9))); } else { float t = clamp((b9.y - transformed.y) / max(0.001, b9.y - c9.y), 0.0, 1.0); p9 = mix(b9.xz, c9.xz, t); r9 = thick.y * mix(1.0, 0.8, t) / max(0.42, (b9.y - c9.y) / max(0.01, distance(b9, c9))); } p9 -= mid9; float side = abs(dot(p9, vec2(-o9.y, o9.x))) / (r9 * 1.9); if (side < 1.0) { float need = dot(p9, o9) + sqrt(1.0 - side * side) * r9, has = dot(transformed.xz - mid9, o9); transformed.xz += o9 * max(0.0, need - has) * d9; } } }
  { float down0 = clamp((swingFrom.x - position.y) / max(0.001, swingFrom.x - swingFrom.y), 0.0, 1.0), k = down0 * down0 * step(0.001, swingFrom.z);
    if (k > 0.0) { vec2 out2 = position.xz / max(0.02, length(position.xz)); float turn = atan(position.x, position.z); transformed.xz += swing.xy * k; float c = cos(swing.w * k), s = sin(swing.w * k); transformed.xz = mat2(c, -s, s, c) * transformed.xz; transformed.xz += out2 * k * swing.z * (1.0 + 0.16 * sin(turn * 5.0 + beat * 9.0)); transformed.y += k * swing.z * 0.55; transformed.xz += out2 * k * wind * 0.007 * sin(turn * 3.0 + beat * 2.3 + position.y * 9.0); }
    if (free.x > 0.0) { /* the long end of the saree; under a shawl it is tucked in */ float f = smoothstep(free.x, 1.0, atlas.x) * step(position.z, 0.02); transformed.xz *= 1.0 - 0.55 * fold * smoothstep(free.x - 0.02, free.x + 0.03, atlas.x); transformed.xz += (swing.xy * 1.2 + vec2(0.012, -0.03) * (1.0 + sin(beat * 1.7 + position.y * 5.0)) * wind) * f; }
    if (off > 0.0) { vec3 h = hung; /* a collar on the line lies folded over it, it does not stand up in two points */ float c9 = h.y + 0.001; if (c9 > 0.0 && free.x > -0.5) { float s9 = position.z > -0.004 ? 1.0 : -1.0; h.z += s9 * (0.0045 * smoothstep(0.0, 0.003, c9) + 0.3 * min(c9, 0.025)); h.y = -0.001 - 0.95 * c9; } float d = max(0.0, -h.y), q = d / max(0.05, drop); float a = sway.x * (0.35 + 0.75 * q), b = sway.y * (0.4 + 0.6 * q); h.z += sin(a) * d; h.y += (1.0 - cos(a)) * d; h.x += sin(b) * d; float w = wind * q * (0.4 + 0.6 * q), p1 = h.x * 11.0 - beat * 2.6 + sway.z, p2 = h.x * 5.0 + h.y * 7.0 - beat * 1.7 + sway.z * 2.0; h.z += w * (0.016 * sin(p1) + 0.024 * sin(p2)); if (free.x < 0.0) { /* the free end of the silk flies up */ float up = free.y * smoothstep(-0.2, 0.3, h.x) * q * q * (0.32 + 0.02 * sin(beat * 1.9)); h.y += up; h.z += up * 0.55; } h.y = mix(h.y, h.y * 0.5, fold); transformed = mix(transformed, (line * vec4(h, 1.0)).xyz, off); bent = w * vec2(0.18 * cos(p1) + 0.12 * cos(p2), 0.17 * cos(p2)) * off + vec2(0.0, 0.0); } }`;
  const HEAD = '\nattribute vec3 hung; attribute vec2 open2; attribute vec2 atlas; uniform float beat; uniform float wind; uniform vec4 swingFrom; uniform vec4 swing; uniform vec4 free; uniform float off; uniform float drop; uniform vec3 sway; uniform float fold; uniform mat4 line; uniform vec3 legs[6]; uniform vec2 thick;\n';
  if (plain) return patch(text, [['#include <common>', `#include <common>${HEAD}`], ['#include <skinning_vertex>', `#include <skinning_vertex>\nvec2 bent = vec2(0.0);${GO}`]]);
  return patch(text, [['#include <common>', `#include <common>${HEAD}attribute vec3 hungNormal; varying float vOpen; varying vec3 vRest; varying vec3 vAlongX;`],
    ['#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec2 bent = vec2(0.0);'],
    ['#include <defaultnormal_vertex>', ''],
    ['#include <normal_vertex>', ''],
    ['#include <skinning_vertex>', `#include <skinning_vertex>${GO}
  vOpen = mix(open2.x, open2.y, off); vRest = mix(position, vec3(0.0, -90.0, 0.0), 0.0); objectNormal = normalize(mix(objectNormal, mat3(line) * normalize(hungNormal + vec3(-bent.x, -bent.y, 0.0) * sign(hungNormal.z)), off));
#include <defaultnormal_vertex>
#include <normal_vertex>
  vAlongX = normalize(normalMatrix * vec3(1.0, 0.0, 0.25));`]]);
}

/* -------------------------------------------------------------- one piece -- */

/** Where a cuff hung close to the hip the cloth grew together. Those few threads are cut, or they would be drawn out long when the arm goes up. */
function apart(l, head, far) {
  const N = head.bones, arm = new Float32Array(l.at.length / 3); for (let i = 0; i < arm.length; i += 1) for (let q = 0; q < 4; q += 1) if (/^(arm|fore|hand)/.test(N[l.bone[i * 4 + q]])) arm[i] += l.weight[i * 4 + q] / 255;
  const out = [], under = 0.86 * (['shawl', 'kameez', 'blouse', 'saree'].includes(head.name) ? 1.27 : 0.745); for (let i = 0; i < l.index.length; i += 3) { const [a, b, c] = l.index.subarray(i, i + 3), w = Math.max(arm[a], arm[b], arm[c]) - Math.min(arm[a], arm[b], arm[c]), y = ((l.at[a * 3 + 1] + l.at[b * 3 + 1] + l.at[c * 3 + 1]) / 3) * far; if (w < 0.79 || y > under) out.push(a, b, c); }
  return out.length === l.index.length ? l.index : l.index.constructor.from(out);
}
/** All pieces' files are read once; the same cloth can hang and be worn at the same time. */
export class Kapda {
  constructor(name, more = {}) {
    this.name = name; this.how = { ...OF[more.like ?? name], ...more }; this.own = { maps: [], u: { down: { value: this.how.down ?? 0 }, through: { value: this.how.through ?? 0 }, silk: { value: this.how.silk ?? 0 }, gloss: { value: this.how.gloss ?? 0 }, keep: { value: new THREE.Vector4(this.how.under ?? 9, this.how.over ?? -9, ...(this.how.slant ?? [0, 0])) }, fade: { value: 1 }, swingFrom: { value: new THREE.Vector4(this.how.waist ?? 0, this.how.foot ?? -1, this.how.wide ?? 0, 0) }, swing: { value: new THREE.Vector4() }, free: { value: new THREE.Vector4(name === 'silk' ? -1 : 0, 0, 0, 0) }, off: { value: 0 }, drop: { value: 0.4 }, sway: { value: new THREE.Vector3() }, fold: { value: 0 }, line: { value: new THREE.Matrix4() }, legs: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, thick: { value: new THREE.Vector2(...(this.how.legs ?? [0, 0])) } } };
    this.ready = lists(`poshak_${name}.bin`).then((d) => { if (!this.gone) this.make(d); }).catch((e) => console.error('[poshak] no cloth', name, e));
  }
  make({ head, lists: l }) {
    this.head = head; const far = head.far / 32767, g = this.g = new THREE.BufferGeometry(), set = (n, a, k, norm = false) => g.setAttribute(n, new THREE.BufferAttribute(a, k, norm)), metres = (a) => Float32Array.from(a, (v) => v * far);
    set('position', metres(l.at), 3); set('hung', metres(l.hung), 3); set('normal', l.normal, 3, true); set('hungNormal', l.hungNormal, 3, true); set('uv', l.uv, 2, true); g.setAttribute('atlas', g.getAttribute('uv')); set('open2', l.open, 2, true); set('skinIndex', l.bone, 4); set('skinWeight', l.weight, 4, true); g.setIndex(new THREE.BufferAttribute(apart(l, head, far), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 3); let low = 0; for (let i = 1; i < l.hung.length; i += 3) low = Math.min(low, l.hung[i] * far); this.long = -low; this.own.u.drop.value = Math.max(0.1, -low); if (head.free) this.own.u.free.value.set(head.free[0], head.free[1], 0, 0);
    this.m = cloth(this.own, this.how, head); this.shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); this.shade.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.own.u, { beat: U.beat, wind: U.wind }); s.vertexShader = moves(s.vertexShader, true); }; this.shade.customProgramCacheKey = () => 'poshak-cloth-shade'; this.done = true;
  }
  /** On a body: `skeleton` as poshak-tan.js makes it, `on` the group that its feet stand in. */
  /** What lies hidden under another piece is not drawn at all. */
  bare() { const { under = 9, over = -9 } = this.how, g = this.g, p = g.getAttribute('position'), l = g.index; if ((under > 8 && over < -8) || g.userData.plain || this.name === 'shirt') return; /* (the shirt hangs whole on the line) */ const few = []; for (let i = 0; i < l.count; i += 3) { const y = [0, 1, 2].map((k) => p.getY(l.getX(i + k))); if (Math.min(...y) < under + 0.004 && Math.max(...y) > over - 0.004) few.push(l.getX(i), l.getX(i + 1), l.getX(i + 2)); } g.setIndex(few); }
  wear(on, skeleton) { this.bare(); this.mesh = new THREE.SkinnedMesh(this.g, this.m); this.mesh.bind(skeleton, new THREE.Matrix4()); this.mesh.frustumCulled = false; this.mesh.customDepthMaterial = this.shade; plainly(this.mesh, 0.046); shady(this.mesh, true, true); if (['cotton', 'raincoat', 'sweater', 'cap'].includes(this.name)) thinned(this.g, { raincoat: 0.024, sweater: 0.023 }[this.name] ?? 0.027, 'hung'); on.add(this.mesh); return this; }
  /** Small on the line (in the last step) it is drawn with fewer corners. */
  thin(on) { const d = this.g?.userData; if (!d?.plain?.thin) return; const was = Boolean(d.thin); if (was === on) return; d.thin = on ? d.plain.thin : null; this.g.setDrawRange(...(d.thin ?? [0, d.plain.full])); }
  /** On the line: `on` is a group whose middle is the rope over it. */
  hang(on) { this.mesh = new THREE.Mesh(this.g, this.m); this.mesh.frustumCulled = false; this.mesh.customDepthMaterial = this.shade; this.own.u.off.value = 1; plainly(this.mesh, 0.046); shady(this.mesh, true, true); on.add(this.mesh); return this; }
  set off(k) { this.own.u.off.value = k; if (this.name === 'shirt') this.own.u.keep.value.y = k > 0 ? -9 : this.how.over ?? -9; }
  /** How it swings on the body: { x, z: how far its foot stays behind, spread, twist }. */
  swing(x, z, spread = 0, twist = 0) { this.own.u.swing.value.set(x, z, spread, twist); }
  sway(a, b = 0, own = 0) { this.own.u.sway.value.set(a, b, own); }
  show(on) { if (this.mesh) this.mesh.visible = on; }
  remove() { this.gone = true; this.mesh?.removeFromParent(); this.g?.dispose(); this.m?.dispose(); this.shade?.dispose(); for (const m of this.own.maps) m.dispose(); }
}
void quiet;
