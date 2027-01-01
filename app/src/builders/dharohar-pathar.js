/**
 * What the five monuments of "Monuments of India" (dharohar.js) are built of, and with what they are built. (pathar: stone.) After the mason of "Places around us".
 *
 * ONE material for marble, sandstone, basalt, plaster, paving and lawn, so a whole building is one mesh. Sixteen photographs lie in the layers of one picture (nukkad_walls.webp,
 * nukkad_heights.webp: their note is raw/textures/nukkad.meta.json); each corner carries which one it is, its colour, how rough it is, how open it lies and how high its courses of
 * stone are. Inlay and carving lie on top (`orn`, a place on dharohar_saaj.webp, painted by tools/build/dharohar-saaj.js). The sun's shadow of a whole building is taken once, when
 * its step begins (dharohar-chhaya.js), and read here. `Chunai` lays walls, arches, mouldings, domes. Registers nothing.
 */
import { TAU, U, clamp01, mix, patch, shady } from './dharohar-stuff.js';

/** The photographs, then what is no photograph. */
export const PLASTER = 0, FLAKED = 1, OLD = 2, BRICK = 3, SLAB = 4, STONE = 5, BLOCKS = 6, PLANKS = 7, WOOD = 8, SHUTTER = 9, TILES = 10, CONCRETE = 11, PAVING = 12, ASPHALT = 13, IRON = 14, GRAVEL = 15, PLAIN = 16, ROOM = 17, GLASS = 18, SIGN = 19, LIT = 20, METAL = 21, GRASS = 22;
/** How many metres one photograph covers. */
const COVERS = [2.4, 2.6, 2.4, 1.9, 1.9, 1.5, 1.7, 1.25, 1.2, 1.5, 2.3, 2.2, 1.7, 1.5, 1.6, 1.5];
const lin = (h) => { if (Array.isArray(h)) return h; const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
/** A stuff: colour, which kind, how rough, how much larger it lies, `x`: whose lamp it is (0 the street, 1 to 8 the places). */
export const of = (colour, k = PLAIN, r = 0.9, { m = 1, x = 0, turn = false, course = 0 } = {}) => ({ c: lin(colour), k, r, m: m * (COVERS[k] ?? 1), x, turn, course });

/* ------------------------------------------------------------------ the photographs as layers -- */
/** Cuts the sheets into layers, a few at a time so that no picture waits; `ready` when all are there. */
export function layers() {
  const N = 512, data = new Uint8Array(N * N * 4 * 16), map = new THREE.DataArrayTexture(data, N, N, 16); map.format = THREE.RGBAFormat; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.colorSpace = THREE.NoColorSpace;
  const get = (name) => new Promise((done, no) => { const i = new Image(); i.onload = () => done(i); i.onerror = no; i.src = `assets/textures/${name}`; }), rest = () => new Promise((r) => { setTimeout(r, 0); });
  map.userData.done = (async () => {
    const [a, b] = await Promise.all([get('nukkad_walls.webp'), get('nukkad_heights.webp')]), canvas = document.createElement('canvas'), c = canvas.getContext('2d', { willReadFrequently: true }); canvas.width = canvas.height = N;
    for (let i = 0; i < 16; i += 1) { const x = (i % 4) * N, y = Math.floor(i / 4) * N, put = (img) => { c.setTransform(1, 0, 0, -1, 0, N); c.drawImage(img, x, y, N, N, 0, 0, N, N); return c.getImageData(0, 0, N, N).data; }, colour = put(a), at = i * N * N * 4; data.set(colour, at); const high = put(b); for (let k = 3; k < high.length; k += 4) data[at + k] = high[k - 1]; await rest(); }
    map.needsUpdate = true; map.userData.ready = true;
  })().catch((e) => { console.error('[dharohar] no walls', e); map.userData.ready = true; }); return map;
}

/* ------------------------------------------------------------------------------ the material -- */
const PARS = /* glsl */ `
varying vec4 vHow; varying vec2 vLay; varying vec3 vPlace; varying vec3 vWay; varying vec3 vEye; varying vec3 vTint; varying vec2 vOrn; flat varying int vKind;
uniform sampler2D saaj, farMap; uniform mat4 farMat; uniform float farOn; varying float vFix; uniform float climbWide; uniform vec4 glows[8]; uniform vec3 glowHue; uniform vec4 climb; const float COVER[16] = float[16](2.4, 2.6, 2.4, 1.9, 1.9, 1.5, 1.7, 1.25, 1.2, 1.5, 2.3, 2.2, 1.7, 1.5, 1.6, 1.5);
uniform mediump sampler2DArray walls; uniform sampler2D signs; uniform float lamps[9]; uniform float evening; uniform vec3 skyLow, skyTop;
float dice2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float soft2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice2(i), dice2(i + vec2(1.0, 0.0)), f.x), mix(dice2(i + vec2(0.0, 1.0)), dice2(i + vec2(1.0, 1.0)), f.x), f.y); }
/* the room behind a window: uv are metres in a room 3.2 wide and 2.8 high; the line of sight goes on until it meets a wall */
vec3 roomAt(vec2 q, vec3 d, vec3 tint, float own, float lamp) {
  vec3 S = vec3(3.2, 2.8, 2.6), p = vec3(q, 0.0), v = vec3(d.x, d.y, max(-d.z, 0.02)); vec3 far = (step(0.0, v) * S - p) / (v + vec3(lessThan(abs(v), vec3(1e-4))) * 2e-4); far = max(far, 0.0); float t = min(min(far.x, far.y), far.z); vec3 h = p + v * t; float deep = h.z / S.z;
  vec3 wall = mix(tint, vec3(dot(tint, vec3(0.33))), 0.2), c; if (far.z <= far.x && far.z <= far.y) { /* back wall: a dado, a cupboard, a picture */ c = wall * mix(0.62, 1.0, smoothstep(0.88, 0.92, h.y)); float a = step(abs(h.x - 0.75 - 0.4 * own), 0.42) * step(h.y, 1.75); c = mix(c, vec3(0.16, 0.085, 0.045) * (0.8 + 0.5 * step(0.03, abs(h.x - 0.75 - 0.4 * own))), a); vec2 f = abs(h.xy - vec2(2.2, 1.65)) - vec2(0.32, 0.23); float pic = step(max(f.x, f.y), 0.0); c = mix(c, vec3(0.30, 0.17, 0.07), pic); c = mix(c, mix(vec3(0.55, 0.62, 0.55), vec3(0.62, 0.42, 0.25), step(h.y, 1.62)), step(max(f.x, f.y), -0.04)); }
  else if (far.y <= far.x) c = v.y > 0.0 ? vec3(0.72, 0.69, 0.62) : vec3(0.30, 0.22, 0.17) * (0.8 + 0.2 * step(0.5, fract(h.x * 1.6)) ); else c = wall * mix(0.62, 1.0, smoothstep(0.88, 0.92, h.y)) * 0.9;
  float day = mix(0.34, 0.10, smoothstep(0.0, 0.9, deep)) * (1.0 - 0.75 * evening); vec3 bulb = vec3(1.6, 2.45, 1.4), to = h - bulb; float shine = 1.0 / (0.55 + dot(to, to)); c *= vec3(day) + lamp * vec3(1.9, 1.25, 0.62) * shine + lamp * vec3(0.32, 0.2, 0.1);
  float b = length(cross(bulb - p, normalize(v))); c += lamp * vec3(1.6, 1.1, 0.55) * (smoothstep(0.075, 0.05, b) + 0.10 * exp(-b * 5.0)) * step(0.0, dot(bulb - p, v)); return c; }
/* the shadow of the building itself, taken once */
float farShade(vec3 n) { if ((farOn * vFix) < 0.5) return 1.0; vec4 s = farMat * vec4(vPlace + n * 0.14, 1.0); if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0) return 1.0; vec2 e = vec2(1.0) / vec2(textureSize(farMap, 0)); float k = 0.0; for (int i = 0; i < 9; i++) { vec2 o = vec2(float(i % 3) - 1.0, float(i / 3) - 1.0) * 1.35; vec2 u = s.xy + o * e; k += step(s.z - 0.0009, texture2D(farMap, u).r); } return k / 9.0; }
vec3 leanBy2(vec3 n, float h) { vec3 a = dFdx(vViewPosition), b = dFdy(vViewPosition), r1 = cross(b, n), r2 = cross(n, a); float det = dot(a, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * n - g); }`;
const SKIN = /* glsl */ `
float rough0 = vHow.x, open0 = vHow.y, high0 = 0.0, metal0 = 0.0; vec3 glow0 = vec3(0.0); int whose = int(vHow.z * 255.0 + 0.5); float lamp0 = lamps[whose];
if (vKind < 16) {
  vec4 a = texture(walls, vec3(vLay, float(vKind))); float far = clamp(length(vViewPosition) / 26.0, 0.0, 1.0); vec3 c = pow(a.rgb, vec3(2.2)) / 0.45; if (vKind == 4) c = mix(vec3(1.0), mix(vec3(dot(c, vec3(0.33))), c, 0.45), 0.42); if (vKind == 5 || vKind == 6) c = mix(vec3(dot(c, vec3(0.33))), c, 0.45); c = max(mix(vec3(1.0), c, 1.35 - 0.8 * far), 0.12); float soft4 = vKind == 4 ? 0.38 : 1.0; /* polished marble keeps clean */
  bool wall = abs(vWay.y) < 0.5; vec2 w = wall ? vec2(abs(vWay.z) > abs(vWay.x) ? vPlace.x : vPlace.z, vPlace.y) : vPlace.xz;
  float big = soft2(w * 0.55 + 3.7) * 0.65 + soft2(w * 1.9) * 0.35; c *= mix(0.86, 1.10, big);
  if (wall && (vKind < 3 || vKind == 4 || vKind == 5)) { /* rain has run down, dust has splashed up */ float run = soft2(vec2(w.x * 7.0, w.y * 0.55)) * 0.6 + soft2(vec2(w.x * 19.0, w.y * 0.9 + 4.0)) * 0.4, under = (1.0 - open0) * smoothstep(0.30, 0.60, open0); c *= 1.0 - 0.34 * soft4 * smoothstep(0.42, 0.85, run) * (0.35 + 0.65 * smoothstep(0.05, 0.6, under)); float foot = smoothstep(0.75, 0.0, w.y + 0.35 * (big - 0.5)); c = mix(c, c * vec3(0.70, 0.58, 0.45), 0.55 * foot); }
  float ch = vHow.w * 2.55; if (ch > 0.05) { /* courses of cut stone: every block its own tone, dust in the joints; far off they melt away */ vec2 q = vLay * COVER[vKind]; float row = floor(q.y / ch), x = q.x / (ch * 2.3) + 0.5 * mod(row, 2.0) + 0.35 * dice2(vec2(row, 7.0)), px = max(fwidth(q.y), 1e-4) / ch, see = 1.0 - smoothstep(0.22, 0.75, px); vec2 id = vec2(floor(x), row); float t = dice2(id), t2 = dice2(id + 9.3), jw = 0.012 / ch; float jy = smoothstep(0.5 - jw - px, 0.5 - jw * 0.3, abs(fract(q.y / ch) - 0.5)), jx = smoothstep(0.5 - (jw + px) / 2.3, 0.5 - jw * 0.13, abs(fract(x) - 0.5)); c *= mix(1.0, 1.0 + 0.28 * soft4 * (t - 0.5), see) * mix(vec3(1.0), mix(vec3(1.035, 1.0, 0.95), vec3(0.965, 1.0, 1.035), t2), see); c *= 1.0 - (vKind == 4 ? 0.17 : 0.30) * max(jx, jy) * see * min(1.0, 0.03 / (px * ch)); }
  if (wall && far > 0.3) { /* long streaks of many monsoons, seen from afar */ float run = soft2(vec2(w.x * 0.9, w.y * 0.045 + 3.0)) * 0.6 + soft2(vec2(w.x * 2.7, w.y * 0.08)) * 0.4; c *= 1.0 - 0.17 * soft4 * smoothstep(0.45, 0.85, run) * far; c *= mix(vec3(0.95, 0.94, 0.92), vec3(1.03), soft2(w * 0.13 + 1.7)); }
  if (!wall && vKind == 13) { /* the road: paler where wheels run, oil in the middle, patches */ float lane = abs(fract((vPlace.z - 2.2) / 3.2) - 0.5) * 2.0; c *= mix(0.90, 1.12, smoothstep(0.25, 0.65, lane)) * mix(0.93, 1.06, soft2(w * vec2(0.35, 2.4))); }
  diffuseColor.rgb = vTint * c; high0 = (a.a - 0.5) * (vKind == 10 ? 0.050 : vKind == 5 || vKind == 6 ? 0.022 : vKind == 3 || vKind == 14 ? 0.016 : vKind < 3 ? 0.007 : vKind == 13 || vKind == 11 ? 0.004 : 0.012) * (1.0 - far); rough0 = clamp(rough0 + 0.12 * (0.5 - a.a), 0.05, 1.0);
} else if (vKind == 22) { /* a lawn: broad patches, tufts, blades that melt into one another far off */ vec2 g = vPlace.xz; float d = length(vViewPosition), n1 = soft2(g * 0.11 + 2.0), n2 = soft2(g * 0.62), n3 = soft2(g * 3.1), near = 1.0 - smoothstep(5.0, 22.0, d), b1 = soft2(g * vec2(46.0, 21.0)), b2 = soft2(g * vec2(19.0, 44.0) + 5.0); float t = 0.42 * n1 + 0.30 * n2 + 0.28 * n3; vec3 c = mix(vec3(0.62, 0.72, 0.48), vec3(1.25, 1.18, 1.0), t); c *= mix(1.0, 0.55 + 0.85 * b1 * (0.4 + 0.8 * b2), near); c = mix(c, vec3(1.5, 1.05, 0.72), 0.32 * smoothstep(0.66, 0.92, soft2(g * 0.35 + 9.0))); diffuseColor.rgb = vTint * c; high0 = (b1 * b2 - 0.2) * 0.03 * near; }
else if (vKind == 19) { vec4 s = texture2D(signs, vLay); diffuseColor.rgb = s.rgb * (0.92 + 0.12 * soft2(vPlace.xy * 6.0)); glow0 = diffuseColor.rgb * 0.55 * lamp0; }
else if (vKind == 20) { diffuseColor.rgb = vTint; glow0 = vTint * (0.05 + 2.2 * lamp0); }
else if (vKind == 21) { diffuseColor.rgb = vTint; metal0 = 0.85; }
else if (vKind >= 17) { vec3 d = normalize(vEye), X = normalize(cross(vec3(0.0, 1.0, 0.0), vWay)); vec3 e = vec3(dot(d, X), d.y, dot(d, vWay)); vec3 seen = roomAt(vLay, e, vTint, 0.35, lamp0 * 0.9); float f = 0.05 + 0.75 * pow(1.0 - clamp(-e.z, 0.0, 1.0), 4.0); vec3 R = reflect(d, vWay); vec3 out1 = mix(skyLow, skyTop, smoothstep(0.0, 0.5, R.y)) * smoothstep(-0.12, 0.10, R.y + 0.05 * soft2(R.xz * 9.0)) + vec3(0.10, 0.09, 0.07) * smoothstep(0.10, -0.1, R.y); if (vKind == 17) f *= 0.0; glow0 = mix(seen, out1, f); diffuseColor.rgb = vec3(0.0); rough0 = 0.2; }
else diffuseColor.rgb = vTint * mix(0.92, 1.06, soft2(vPlace.xy * 3.0 + vPlace.z));
if (vOrn.x > -0.5) { /* inlay and carving: half grey changes nothing */ vec4 o = texture2D(saaj, vOrn); diffuseColor.rgb *= mix(vec3(1.0), o.rgb * 2.0, o.a); }
diffuseColor.rgb *= mix(vec3(1.0), vec3(0.64, 0.61, 0.66), evening * evening * farOn); vec3 warm0 = vec3(0.0); for (int i = 0; i < 8; i++) { if (glows[i].w * vFix <= 0.0) continue; vec3 to = glows[i].xyz - vPlace; float d2 = dot(to, to), r = glows[i].w; warm0 += glowHue * (0.25 + 0.75 * max(dot(normalize(to), vWay), 0.0)) / (1.0 + d2 / (r * r)) * smoothstep(r * 5.0, r * 2.0, sqrt(d2)); }
bool rises = climb.w * vFix > 0.0 && dot(vPlace.xz, vPlace.xz) < climbWide * climbWide; if (rises) diffuseColor.rgb *= 1.0 - 0.26 * min(climb.w, 1.6) * smoothstep(climb.y, climb.y + climb.z, vPlace.y) * step(0.8, climb.w); if (rises) warm0 += climb.w * vec3(1.0, 0.60, 0.26) * smoothstep(climb.x - climb.z, climb.x, vPlace.y) * (1.0 - smoothstep(climb.y, climb.y + climb.z, vPlace.y));`;

export function imarat(walls, signs) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 0.55 }), u = m.userData.u = { walls: { value: walls }, signs: { value: signs }, lamps: { value: new Float32Array(9) }, evening: { value: 0 }, skyLow: { value: new THREE.Vector3(0.7, 0.8, 0.9) }, skyTop: { value: new THREE.Vector3(0.2, 0.4, 0.7) }, setAt: U.setAt, nearAt: { value: new THREE.Vector3() }, saaj: { value: null }, farMap: { value: null }, farMat: { value: new THREE.Matrix4() }, farOn: { value: 0 }, glows: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, glowHue: { value: new THREE.Vector3(1.0, 0.62, 0.28) }, climb: { value: new THREE.Vector4() }, climbWide: { value: 60 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec4 how; attribute vec3 tint; attribute float kind; attribute vec2 orn; varying vec2 vOrn; varying float vFix; uniform vec3 setAt, nearAt; varying vec4 vHow; varying vec2 vLay; varying vec3 vPlace; varying vec3 vWay; varying vec3 vEye; varying vec3 vTint; flat varying int vKind;'], ['#include <project_vertex>', `#include <project_vertex>
{ vec4 w = modelMatrix * vec4(transformed, 1.0); vHow = how; vOrn = orn; vLay = uv; vTint = tint * tint; vKind = int(kind + 0.5); vPlace = position; vFix = min(distance(modelMatrix[3].xyz, setAt), distance(modelMatrix[3].xyz, setAt + nearAt)) < 0.02 ? 1.0 : 0.0;
#ifdef USE_INSTANCING
 vFix = 0.0;
#endif
 vWay = normalize(normal); vec3 cam = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; vEye = position - cam; }`]]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>\n${PARS}`], ['#include <color_fragment>', `#include <color_fragment>\n${SKIN}`], ['#include <roughnessmap_fragment>', 'float roughnessFactor = rough0;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = metal0;'],
      ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (high0 != 0.0) normal = leanBy2(normal, high0);'],
      ['#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float o = clamp(open0, 0.0, 1.0); reflectedLight.indirectDiffuse *= pow(vec3(o), vec3(0.9, 1.0, 1.1)); reflectedLight.indirectSpecular *= o; reflectedLight.directDiffuse *= mix(0.72, 1.0, o); float sh = farShade(vWay); reflectedLight.directDiffuse *= sh; reflectedLight.directSpecular *= sh; }'],
      ['#include <opaque_fragment>', 'if (vKind == 17 || vKind == 18) outgoingLight = glow0; else outgoingLight += glow0 + diffuseColor.rgb * warm0;\n#include <opaque_fragment>']]);
  }; m.customProgramCacheKey = () => 'dharohar-pathar'; return m;
}

/* ------------------------------------------------------------------------------ the mason -- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** Lays bricks: everything is put into lists and becomes one mesh (`mesh`) and one plain shape that only throws the shadow (`shade`). */
export class Chunai {
  constructor(x = 0) { this.p = []; this.n = []; this.uv = []; this.c = []; this.h = []; this.k = []; this.o = []; this.id = []; this.M = [new THREE.Matrix4()]; this.x = x; this.sp = []; this.si = []; }
  /** All that `fn` builds stands at `at`, turned by `yaw` (and `pitch`, `roll`). */
  at(at, turn, fn) { const t = Array.isArray(turn) ? turn : [0, turn, 0], m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...t, 'YXZ')).setPosition(...at); this.M.push(this.M.at(-1).clone().multiply(m)); fn(this); this.M.pop(); return this; }
  corner(p, n, uv, s, ao = 1, orn = null) { this.o.push(orn ? orn[0] : -1, orn ? orn[1] : -1); const v = this.v ??= new THREE.Vector3(), m = this.M.at(-1); v.set(...p).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.set(...n).transformDirection(m); this.n.push(v.x, v.y, v.z); this.uv.push(uv[0], uv[1]); this.c.push(Math.sqrt(Math.max(0, s.c[0])), Math.sqrt(Math.max(0, s.c[1])), Math.sqrt(Math.max(0, s.c[2]))); this.h.push(s.r, ao, (s.x || this.x) / 255, (s.course ?? 0) / 2.55); this.k.push(s.k); return this.p.length / 3 - 1; }
  /** Four corners against the clock, seen from outside; `uv` in metres (0 at the first corner) unless given; `ao` one number or four. */
  quad(a, b, c, d, s, { uv = null, ao = 1, n = null, orn = null } = {}) { if (orn && !Array.isArray(orn[0])) { const [u, v, w, h] = orn; orn = [[u, v], [u + w, v], [u + w, v + h], [u, v + h]]; }
    const N = n ?? unit(cross(sub(b, a), sub(d, a))), A = Array.isArray(ao) ? ao : [ao, ao, ao, ao]; let U4 = uv; if (!U4) { const flat = Math.abs(N[1]) > 0.7, f = (q) => { const x = flat ? q[0] : Math.abs(N[2]) >= Math.abs(N[0]) ? q[0] * Math.sign(N[2] || 1) : -q[2] * Math.sign(N[0]), y = flat ? -q[2] : q[1]; return s.turn ? [y / s.m, x / s.m] : [x / s.m, y / s.m]; }; U4 = [a, b, c, d].map(f); }
    const i = [a, b, c, d].map((q, j) => this.corner(q, N, U4[j], s, A[j], orn?.[j])); this.id.push(i[0], i[1], i[2], i[0], i[2], i[3]); return this;
  }
  /** A box: its middle below (`y` is where it stands), its sizes; `skip`: letters of sides that nobody sees (l r b(ack) f d(own) u). `ao`: below, above. */
  box(x, y, z, w, h, d, s, { skip = '', ao = [1, 1] } = {}) {
    const X0 = x - w / 2, X1 = x + w / 2, Y0 = y, Y1 = y + h, Z0 = z - d / 2, Z1 = z + d / 2, [lo, hi] = ao, S = (k) => !skip.includes(k);
    if (S('f')) this.quad([X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1], s, { ao: [lo, lo, hi, hi] }); if (S('b')) this.quad([X1, Y0, Z0], [X0, Y0, Z0], [X0, Y1, Z0], [X1, Y1, Z0], s, { ao: [lo, lo, hi, hi] });
    if (S('l')) this.quad([X0, Y0, Z0], [X0, Y0, Z1], [X0, Y1, Z1], [X0, Y1, Z0], s, { ao: [lo, lo, hi, hi] }); if (S('r')) this.quad([X1, Y0, Z1], [X1, Y0, Z0], [X1, Y1, Z0], [X1, Y1, Z1], s, { ao: [lo, lo, hi, hi] });
    if (S('u')) this.quad([X0, Y1, Z1], [X1, Y1, Z1], [X1, Y1, Z0], [X0, Y1, Z0], s, { ao: hi }); if (S('d')) this.quad([X0, Y0, Z0], [X1, Y0, Z0], [X1, Y0, Z1], [X0, Y0, Z1], s, { ao: lo * 0.6 }); return this;
  }
  /**
   * A wall that looks along +z, from x0 to x1 and y0 to y1 at `z`, with holes: { x (its middle), y (its sill), w, h, arch (how high its round top is; counted in h) }.
   * `deep`: how thick the wall is seen in a hole; `inner`: the stuff there; `ledges`: heights below which it is darker (what sticks out above throws no light down).
   */
  wall(x0, x1, y0, y1, z, s, { holes = [], deep = 0.22, inner = s, ledges = [], floor = true } = {}) {
    const ao = (y) => { let k = floor ? mix(0.62, 1, clamp01((y - y0) / 0.5)) : 1; for (const l of [y1, ...ledges]) if (y <= l + 1e-4) k = Math.min(k, mix(0.5, 1, clamp01((l - y) / 0.55))); return k; }, one = (l) => [...new Set(l.map((v) => +v.toFixed(4)))].sort((a, b) => a - b), xs = one([x0, x1, ...holes.flatMap((h) => [h.x - h.w / 2, h.x + h.w / 2])]).filter((v) => v >= x0 - 1e-4 && v <= x1 + 1e-4), ys = one([y0, y1, floor ? y0 + 0.5 : y0, ...[y1, ...ledges].flatMap((l) => [l, l + 0.001, l - 0.55]), ...holes.flatMap((h) => [h.y, h.y + h.h])]).filter((v) => v >= y0 - 1e-4 && v <= y1 + 1e-4);
    for (let i = 0; i < xs.length - 1; i += 1) for (let j = 0; j < ys.length - 1; j += 1) { const mx = (xs[i] + xs[i + 1]) / 2, my = (ys[j] + ys[j + 1]) / 2; if (ys[j + 1] - ys[j] < 0.0005 || holes.some((h) => Math.abs(mx - h.x) < h.w / 2 && my > h.y && my < h.y + h.h)) continue; const a = ao(ys[j] + 1e-3), b = ao(ys[j + 1] - 1e-3); this.quad([xs[i], ys[j], z], [xs[i + 1], ys[j], z], [xs[i + 1], ys[j + 1], z], [xs[i], ys[j + 1], z], s, { ao: [a, a, b, b] }); }
    for (const h of holes) { const L = h.x - h.w / 2, R = h.x + h.w / 2, T = h.y + h.h, B = h.y, D = h.deep ?? deep, zi = z - D, q = h.arch ?? 0, S = T - q, dark = [0.85, 0.5, 0.5, 0.85];
      this.quad([L, B, z], [L, B, zi], [L, S, zi], [L, S, z], inner, { ao: [0.8, 0.45, 0.45, 0.8] }); this.quad([R, B, zi], [R, B, z], [R, S, z], [R, S, zi], inner, { ao: [0.45, 0.8, 0.8, 0.45] }); if (B > y0 + 0.02) this.quad([L, B, z], [R, B, z], [R, B, zi], [L, B, zi], inner, { ao: [1, 1, 0.6, 0.6] });
      if (!q) this.quad([L, T, zi], [R, T, zi], [R, T, z], [L, T, z], inner, { ao: dark.map((v) => v * 0.8) }); else { const n = h.round ?? 10, P = (k) => h.top ? h.top(k, L, R, S, q) : [h.x - (Math.cos(k * Math.PI) * h.w) / 2, S + Math.sin(k * Math.PI) * q]; for (let i = 0; i < n; i += 1) { const [ax, ay] = P(i / n), [bx, by] = P((i + 1) / n); this.quad([ax, ay, z], [bx, by, z], [bx, T, z], [ax, T, z], s, { ao: 0.95 }); this.quad([ax, ay, zi], [bx, by, zi], [bx, by, z], [ax, ay, z], inner, { ao: [0.4, 0.4, 0.75, 0.75] }); } } }
    return this;
  }
  /** A moulding along x: `line` its side view as [z, y] from below to above; `ends`: how far it goes round the two corners. */
  mould(x0, x1, y, z, line, s, { ends = true, ao = 1 } = {}) {
    for (let i = 0; i < line.length - 1; i += 1) { const [z0, y0] = line[i], [z1, y1] = line[i + 1], down = Math.abs(y1 - y0) < 1e-4 && z1 > z0 ? 0.5 : 1; this.quad([x0 - (ends ? z0 : 0), y + y0, z + z0], [x1 + (ends ? z0 : 0), y + y0, z + z0], [x1 + (ends ? z1 : 0), y + y1, z + z1], [x0 - (ends ? z1 : 0), y + y1, z + z1], s, { ao: ao * down });
      if (ends) for (const e of [-1, 1]) { const X0 = (e < 0 ? x0 : x1) + e * z0, X1 = (e < 0 ? x0 : x1) + e * z1, b = z - 0.35; if (e < 0) this.quad([X0, y + y0, b], [X0, y + y0, z + z0], [X1, y + y1, z + z1], [X1, y + y1, b], s, { ao: ao * down }); else this.quad([X0, y + y0, z + z0], [X0, y + y0, b], [X1, y + y1, b], [X1, y + y1, z + z1], s, { ao: ao * down }); } }
    return this;
  }
  /** Turned round an axis: `line` of [radius, height] from below to above (a point twice makes an edge); `n` sides; `lobes`: [how many, how deep] ribs. */
  spun(x, y, z, line, s, { n = 14, from = 0, to = TAU, lobes = null, ao = () => 1, lay = 1 } = {}) {
    let far = 0; for (let i = 0; i < line.length - 1; i += 1) { const [r0, y0] = line[i], [r1, y1] = line[i + 1], l = Math.hypot(r1 - r0, y1 - y0); if (l < 1e-6) continue; const smooth = (j) => { const a = line[Math.max(0, j - 1)], b = line[Math.min(line.length - 1, j + 1)], q = line[j], same = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]) < 1e-6; const A = same(a, q) ? q : a, B = same(b, q) ? q : b; let t = [B[0] - A[0], B[1] - A[1]]; if (same(line[i], line[j]) && same(a, q)) t = [r1 - r0, y1 - y0]; if (same(line[i + 1], line[j]) && same(b, q)) t = [r1 - r0, y1 - y0]; const L = Math.hypot(...t) || 1; return [t[1] / L, -t[0] / L]; }, N0 = smooth(i), N1 = smooth(i + 1), row = (r, h, N, v) => Array.from({ length: n + 1 }, (_, j) => { const a = from + ((to - from) * j) / n, k = lobes ? 1 + lobes[1] * Math.cos(a * lobes[0]) : 1, sx = Math.sin(a), cz = Math.cos(a); let nn = [sx * N[0], N[1], cz * N[0]]; if (lobes) { const w = lobes[1] * lobes[0] * Math.sin(a * lobes[0]); nn = unit([nn[0] + w * cz, nn[1], nn[2] - w * sx]); } return this.corner([x + sx * r * k, y + h, z + cz * r * k], nn, [(a * Math.max(line[0][0], 0.05) * lay) / s.m, v / s.m], s, ao(h, a)); }), a = row(r0, y0, N0, far), b = row(r1, y1, N1, far + l); far += l; for (let j = 0; j < n; j += 1) { if (r0 > 1e-4) this.id.push(a[j], a[j + 1], b[j + 1]); if (r1 > 1e-4) this.id.push(a[j], b[j + 1], b[j]); } }
    return this;
  }
  /** A tube along points; `r` one radius or a sum of the way 0 to 1. */
  tube(points, r, s, { n = 6, ends = false } = {}) {
    const P = points.map((p) => new THREE.Vector3(...p)), R = typeof r === 'number' ? () => r : r, up = new THREE.Vector3(), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(); let far = 0, was = null; const first = []; P.forEach((p, i) => { t.copy(P[Math.min(P.length - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); if (i) far += p.distanceTo(P[i - 1]); up.set(Math.abs(t.y) > 0.94 ? 1 : 0, Math.abs(t.y) > 0.94 ? 0 : 1, 0); a.crossVectors(up, t).normalize(); b.crossVectors(t, a); const q = R(i / (P.length - 1)), row = Array.from({ length: n + 1 }, (_, j) => { const w = (j / n) * TAU, c = Math.cos(w), k = Math.sin(w), d = [a.x * c + b.x * k, a.y * c + b.y * k, a.z * c + b.z * k]; return this.corner([p.x + d[0] * q, p.y + d[1] * q, p.z + d[2] * q], d, [(w * Math.max(q, 0.02)) / s.m, far / s.m], s); }); if (was) for (let j = 0; j < n; j += 1) this.id.push(was[j], was[j + 1], row[j + 1], was[j], row[j + 1], row[j]); else first.push(...row); was = row; }); if (ends) for (const l of [first, was]) for (let j = 1; j < n - 1; j += 1) if (l === was) this.id.push(l[0], l[j], l[j + 1]); else this.id.push(l[0], l[j + 1], l[j]); return this;
  }
  /** A flat round plate looking along +z. */
  disc(x, y, z, r, s, { n = 20, hole = 0, uv = null } = {}) { const N = [0, 0, 1], ring = (q) => Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * TAU, c = Math.cos(a), k = Math.sin(a); return this.corner([x + c * q, y + k * q, z], N, uv ? [uv[0] + (uv[2] * (1 + c * (q / r))) / 2, uv[1] + (uv[3] * (1 + k * (q / r))) / 2] : [(c * q) / s.m, (k * q) / s.m], s); }), a = ring(hole), b = ring(r); for (let j = 0; j < n; j += 1) { this.id.push(a[j], b[j], b[j + 1]); if (hole) this.id.push(a[j], b[j + 1], a[j + 1]); } return this; }
  /** Any soft sheet: `fn(u, v)` a point; u from below, v to the right as seen from outside. */
  sheet(rows, cols, fn, s, { both = false, ao = () => 1, uv = null } = {}) { const e = 0.004, id = [], id2 = []; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { const u = i / rows, v = j / cols, p = fn(u, v), a = sub(fn(Math.min(1, u + e), v), fn(Math.max(0, u - e), v)), b = sub(fn(u, Math.min(1, v + e)), fn(u, Math.max(0, v - e))), n = unit(cross(b, a)), w = uv ? uv(u, v, p) : [p[0] / s.m, (p[1] - p[2]) / s.m]; id.push(this.corner(p, n, w, s, ao(u, v))); if (both) id2.push(this.corner(p, n.map((q) => -q), w, s, ao(u, v) * 0.7)); } for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = i * (cols + 1) + j, b = a + 1, c = a + cols + 1, d = c + 1; this.id.push(id[a], id[b], id[d], id[a], id[d], id[c]); if (both) this.id.push(id2[a], id2[d], id2[b], id2[a], id2[c], id2[d]); } return this; }
  /** The room behind a hole: a plate `deep` behind the wall. `room`: the colour of its walls; `from`: where in the room the hole lies; `glass`: false for an open one. */
  room(x, y, w, h, z, colour, { from = [1.6 - w / 2, 0.9], glass = true } = {}) { const s = of(colour, glass ? GLASS : ROOM, 0.2), [u, v] = from; return this.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], s, { uv: [[u, v], [u + w, v], [u + w, v + h], [u, v + h]] }); }
  /** A window in a hole of the wall at `z`: frame, cross bars, room behind; `shut`: leaves of shutters standing open by an angle; `bars`: iron rods; `sill`; `shade`: a small roof over it. */
  window(x, y, w, h, z, { frame, deep = 0.16, cols = 2, rows = 2, room = '#c9b48c', leaf = null, open = 1.9, bars = 0, sill = null, shade = null, arch = 0, thick = 0.05 } = {}) {
    const zi = z - deep, L = x - w / 2, R = x + w / 2, T = y + h; this.room(x, y, w, h, zi, room); const bar = (cx, cy, bw, bh, d = 0.05) => this.box(cx, cy, zi + d / 2, bw, bh, d, frame, { skip: 'b', ao: [0.8, 0.8] }); bar(L + thick / 2, y, thick, h - arch); bar(R - thick / 2, y, thick, h - arch); bar(x, y, w - 2 * thick, thick); if (!arch) bar(x, T - thick, w - 2 * thick, thick); for (let i = 1; i < cols; i += 1) bar(L + (w * i) / cols, y + thick, thick * 0.75, h - thick * (arch ? 1 : 2), 0.04); for (let i = 1; i < rows; i += 1) bar(x, y + ((h - arch) * i) / rows, w - 2 * thick, thick * 0.7, 0.035);
    for (let i = 0; i < bars; i += 1) { const bx = L + (w * (i + 0.5)) / bars; this.box(bx, y, z - 0.05, 0.014, h - (arch ? arch * 0.4 : 0), 0.014, of('#2a2622', PLAIN, 0.5), { skip: 'ud' }); }
    if (leaf) for (const e of [-1, 1]) this.at([e < 0 ? L : R, y, z + 0.015], 0, () => { const lw = w / 2 - 0.01; this.at([0, 0, 0], e < 0 ? -open : open, () => this.leaf(e < 0 ? 0 : -lw, 0, lw, h - arch, 0.035, leaf)); });
    if (sill) { this.box(x, y - 0.07, z + 0.05, w + 0.16, 0.07, 0.14, sill, { skip: 'b' }); } if (shade) this.box(x, T + 0.1, z + 0.17, w + 0.3, 0.06, 0.38, shade, { skip: 'b', ao: [0.6, 1] }); return this;
  }
  /** One leaf of a door or shutter, hinged at x = 0: rails round panels or slats. */
  leaf(x, y, w, h, d, s, { panels = 2, slats = 0, both = true } = {}) { const r = Math.min(0.09, w * 0.2), dim = { ...s, c: s.c.map((v) => v * 0.8) }; this.box(x + w / 2, y, 0, w, h, d * 0.55, dim, {}); const put = (cx, cy, a, b) => this.box(cx, cy, 0, a, b, d, s, { skip: '' }); put(x + r / 2, y, r, h); put(x + w - r / 2, y, r, h); put(x + w / 2, y, w - 2 * r, r); put(x + w / 2, y + h - r, w - 2 * r, r); for (let i = 1; i < panels; i += 1) put(x + w / 2, y + (h * i) / panels - r / 2, w - 2 * r, r * 0.8); if (slats) for (let i = 0; i < slats; i += 1) this.at([x + w / 2, y + r + ((h - 2 * r) * (i + 0.5)) / slats, 0], [0.5, 0, 0], () => this.box(0, -0.004, 0, w - 2 * r, 0.008, d * 1.1, s, {})); void both; return this; }
  /** A written plate; `cell` from Likhavat. */
  sign(x, y, z, w, h, cell, { back = null, deep = 0.05 } = {}) { const [u, v, a, b] = cell; if (back) this.box(x, y - h / 2 - 0.03, z - deep / 2, w + 0.06, h + 0.06, deep, back, {}); return this.quad([x - w / 2, y - h / 2, z + 0.004], [x + w / 2, y - h / 2, z + 0.004], [x + w / 2, y + h / 2, z + 0.004], [x - w / 2, y + h / 2, z + 0.004], of('#ffffff', SIGN, 0.6), { uv: [[u, v], [u + a, v], [u + a, v + b], [u, v + b]] }); }
  /** A plain box that is not seen and only throws a shadow. */
  shade(x, y, z, w, h, d) { const o = this.sp.length / 3, m = this.M.at(-1), v = new THREE.Vector3(); for (const a of [-0.5, 0.5]) for (const b of [0, 1]) for (const c of [-0.5, 0.5]) { v.set(x + a * w, y + b * h, z + c * d).applyMatrix4(m); this.sp.push(v.x, v.y, v.z); } for (const f of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) this.si.push(o + f[0], o + f[1], o + f[2], o + f[0], o + f[2], o + f[3]); return this; }
  geometry() { const g = new THREE.BufferGeometry(), n = this.p.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.n, (v) => Math.round(v * 127)), 3, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('tint', new THREE.BufferAttribute(Uint8Array.from(this.c, (v) => Math.round(255 * clamp01(v))), 3, true)); g.setAttribute('how', new THREE.BufferAttribute(Uint8Array.from(this.h, (v) => Math.round(255 * clamp01(v))), 4, true)); g.setAttribute('orn', new THREE.Float32BufferAttribute(this.o, 2)); g.setAttribute('kind', new THREE.BufferAttribute(Uint8Array.from(this.k), 1)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? Uint32Array.from(this.id) : Uint16Array.from(this.id), 1)); return g; }
  /** The mesh, and with it the plain shape for its shadow. */
  mesh(stuff, name = '') { const m = shady(new THREE.Mesh(this.geometry(), stuff), false, true); m.name = name; if (this.sp.length) m.add(shape(this.sp, this.si)); return m; }
}
let unseen = null;
/** Drawn only while the shadow is made; in the picture itself it costs nothing. */
export function shape(p, i) { unseen ??= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(i); g.setDrawRange(0, 0); g.computeBoundingSphere(); const m = shady(new THREE.Mesh(g, unseen), true, false); m.onBeforeShadow = () => g.setDrawRange(0, Infinity); m.onAfterShadow = () => g.setDrawRange(0, 0); return m; }
export const letGo = (o) => o.traverse((m) => { m.geometry?.dispose(); });

/* ------------------------------------------------------------------------------ what is written -- */
/** All that is written in the street, on one sheet; the browser shapes the Hindi letters. `cell(name)`: [u, v, wide, high]. */
export class Likhavat {
  constructor(list) {
    const W = 2048, H = 1408, canvas = this.canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; this.map = new THREE.CanvasTexture(canvas); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 8; this.cells = {}; let x = 4, y = 4, row = 0; for (const [name, w, h] of list) { if (x + w + 4 > W) { x = 4; y += row + 6; row = 0; } this.cells[name] = [x, y, w, h]; x += w + 6; row = Math.max(row, h); }
    const c = canvas.getContext('2d'); this.ready = new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch(() => {}).then(() => { for (const [name, w, h, draw] of list) { const [a, b] = this.cells[name]; c.save(); c.translate(a, b); c.beginPath(); c.rect(0, 0, w, h); c.clip(); draw(c, w, h); c.restore(); } this.map.needsUpdate = true; this.map.userData.ready = true; });
  }
  cell(name) { const [x, y, w, h] = this.cells[name]; return [x / 2048, 1 - (y + h) / 1408, w / 2048, h / 1408]; }
  remove() { this.map.dispose(); }
}
