/**
 * The queen of the pond (jalrani.js): a great goldfish that can act.
 *
 * HER BODY is one skin from the snout to the root of the tail; behind her gills
 * it is laid with scales, each one its own small plate that catches the sun at its own
 * moment as she turns (`scales`, worked out spot by spot, so it stays sharp from close
 * by). Her fins are veils with rays, and light comes through them.
 *
 * SHE SWIMS as a fish does: a wave runs from behind her head to the end of the
 * tail, small at first and wide at last (`SWIM`, the same sum for skin and veils;
 * her head keeps still). `turn` bends her into a curve, `arch` over a leap.
 *
 * HER FACE: round wet eyes that look where they are told, two lids for each, a small
 * mouth with real lips that sings, gills that breathe.
 *
 * She looks along +z; the middle of her body is the place of her group. Nothing here
 * keeps a memory: `pose` says all of it for one moment.
 */
import { cloudNoise } from './manghar-sky.js';
import { TAU, U, V, clamp, clamp01, mix, quiet, smooth, some, wetted } from './jalrani-stuff.js';

/** How long her body is, and where her gills end (from the snout, 1 is the root of the tail). */
const B = 0.56, GILL = 0.37;
/** From snout to tail: how far up, down and to the side the skin is, and how high its middle; as parts of B. */
const S = [0, 0.012, 0.035, 0.075, 0.13, 0.2, 0.28, 0.37, 0.47, 0.58, 0.69, 0.8, 0.9, 1], UP = [0.002, 0.05, 0.086, 0.126, 0.166, 0.2, 0.224, 0.258, 0.272, 0.258, 0.212, 0.148, 0.1, 0.082], DOWN = [0.002, 0.05, 0.082, 0.112, 0.14, 0.168, 0.196, 0.226, 0.242, 0.226, 0.176, 0.11, 0.076, 0.07], WIDE = [0.002, 0.058, 0.098, 0.136, 0.166, 0.186, 0.196, 0.204, 0.2, 0.18, 0.142, 0.092, 0.052, 0.034], MID = [-0.026, -0.026, -0.025, -0.022, -0.016, -0.008, 0, 0.004, 0.006, 0.008, 0.012, 0.016, 0.02, 0.022];
/** A soft line through such a list. */
function along(list, s) { let i = 0; while (i < S.length - 2 && s > S[i + 1]) i += 1; const h = S[i + 1] - S[i], k = clamp01((s - S[i]) / h), m = (j) => { const a = Math.max(0, j - 1), b = Math.min(S.length - 1, j + 1); return (list[b] - list[a]) / (S[b] - S[a]); }, a = list[i], b = list[i + 1], k2 = k * k, k3 = k2 * k; return a * (2 * k3 - 3 * k2 + 1) + m(i) * h * (k3 - 2 * k2 + k) + b * (-2 * k3 + 3 * k2) + m(i + 1) * h * (k3 - k2); }
/** The edge of the gill cover at this height round her: a bow, open to the front. */
const gillAt = (a) => GILL + 0.035 * Math.cos((a - 1.75) * 1.5) - 0.02, EYE = { s: 0.17, a: 1.06, r: 0.0615, yaw: 0.74, pitch: 0.05 };
/** A place on her skin: `s` from the snout, `a` round her from the ridge of the back (0) over her side to the belly (PI); `side` 1 or -1. */
function skin(s, a, side, out = V()) {
  const up = along(UP, s), down = along(DOWN, s), wide = along(WIDE, s), c = Math.cos(a), q = Math.sin(a); let x = wide * Math.abs(q) ** 0.94, y = along(MID, s) + (c > 0 ? up * c ** 0.96 : -down * (-c) ** 1.0);
  // Soft cheeks, and the bed of the eye.
  const cheek = Math.exp(-(((s - 0.235) / 0.075) ** 2) - (((a - 1.86) / 0.42) ** 2)); x += 0.02 * cheek; const bed = Math.exp(-(((s - EYE.s) / 0.062) ** 2) - (((a - EYE.a) / 0.36) ** 2)); x += 0.012 * bed; y += 0.004 * bed;
  return out.set(side * x * B, y * B, (0.5 - s) * B);
}
/** How far to the front her skin is at a place of her face. */
function front(x, y) { let lo = 0, hi = 0.34; for (let i = 0; i < 15; i += 1) { const s = (lo + hi) / 2, w = along(WIDE, s) * B, m = along(MID, s) * B, h = (y > m ? along(UP, s) : along(DOWN, s)) * B; if ((x / w) ** 2 + ((y - m) / h) ** 2 > 1) lo = s; else hi = s; } return (0.5 - hi) * B; }

/** The wave that runs through her. `at.w` is how far from the snout. */
const SWIM = `uniform vec4 swim; uniform vec4 more; attribute float far;
vec2 sway(float s) { float k = max(0.0, s - 0.27), e = swim.y * (0.055 * k + 0.17 * k * k) * smoothstep(0.0, 0.25, k); return vec2(e * sin(swim.x - 5.0 * k) + swim.z * 0.3 * k * k, more.x * 0.32 * k * k); }
vec3 swum(vec3 p, inout vec3 n) { vec2 a = sway(far), b = sway(far + 0.02); vec2 g = (b - a) / 0.02 / ${B.toFixed(2)}; float w = atan(g.x), c = cos(w), s = sin(w), v = atan(g.y), c2 = cos(v), s2 = sin(v); vec3 q = vec3(p.x * c + a.x, p.y, p.z + p.x * s); n = vec3(n.x * c - n.z * s, n.y, n.x * s + n.z * c); q.y = p.y * c2 + a.y; q.z += p.y * s2; n = vec3(n.x, n.y * c2 - n.z * s2, n.y * s2 + n.z * c2); return q; }`;
/** The same for what the play must know: how far aside and up she is at `s`. */
export function swayAt(p, s) { const k = Math.max(0, s - 0.27), e = p.amp * (0.055 * k + 0.17 * k * k) * smooth(k / 0.25); return [e * Math.sin(p.phase - 5 * k) + p.turn * 0.3 * k * k, p.arch * 0.32 * k * k]; }

/* ---------------------------------------------------------------- the skin -- */

/** Her colours, for skin and lids. */
const HUES = `uniform float pale; uniform sampler2D spots;
vec3 hued(float s, float a, vec2 on) {
  vec4 n = texture2D(spots, on * 0.55 + 0.2), n2 = texture2D(spots, on * 2.3); float low = a / 3.1416 + 0.16 * (n.r - 0.5) + 0.05 * (n2.g - 0.5);
  vec3 back = vec3(0.50, 0.045, 0.002), side = vec3(0.72, 0.125, 0.003), gold = vec3(0.78, 0.205, 0.01), belly = vec3(0.80, 0.42, 0.12);
  vec3 c = mix(mix(side, gold, 0.55), mix(back, side, smoothstep(0.1, 0.4, low)), smoothstep(0.05, 0.3, s)); c = mix(c, gold, smoothstep(0.42, 0.66, low)); c = mix(c, belly, smoothstep(0.6, 0.86, low));
  c = mix(c, belly * vec3(1.0, 0.95, 0.86), 0.2 * smoothstep(0.56, 0.74, n.r + 0.16 * low + 0.02 * smoothstep(0.55, 1.0, s)) * smoothstep(0.34, 0.5, s));
  c = mix(c, vec3(0.80, 0.10, 0.035), 0.4 * exp(-pow((s - 0.245) / 0.06, 2.0) - pow((a - 1.95) / 0.34, 2.0)));
  c = mix(c, vec3(0.72, 0.53, 0.38) * (0.55 + 0.45 * dot(c, vec3(0.5))), 0.72 * pale); return c;
}`;

function body(u) {
  const rows = 50, half = 17, at = [], round = [], far = [], gill = [], uv = [], index = [], p = V(), n = half * 2; let run = 0, before = null; const N = 40;
  for (let j = 0; j <= rows; j += 1) {
    const q = j / rows, s0 = q < 0.16 ? 0.05 * (q / 0.16) ** 1.5 : mix(0.05, 1, (q - 0.16) / 0.84), girth = Math.max(0.02, (along(UP, s0) + along(DOWN, s0) + 2 * along(WIDE, s0)) * 1.56); if (before !== null) run += ((s0 - before) / girth) * N; before = s0;
    for (let i = 0; i <= n; i += 1) {
      const t = (i / n) * 2 - 1, side = t < 0 ? -1 : 1, a = Math.abs(t) * Math.PI, g = gillAt(a), s = clamp01(s0 + (g - GILL) * Math.exp(-(((s0 - GILL) / 0.09) ** 2))), d = s0 - GILL; skin(s, a, side, p);
      // The gill cover: a thin lid that lies over the skin behind it.
      const on = smooth((a - 0.62) / 0.4) * (1 - smooth((a - 2.65) / 0.35)), lid = on * smooth((d + 0.17) / 0.15) * (d <= 0.001 ? 1 : 0); p.x += side * 0.0052 * lid; p.y += (a > 1.6 ? -1 : 1) * 0.001 * lid;
      at.push(p.x, p.y, p.z); round.push(s, a, side, d); far.push(s); gill.push(lid); uv.push(run, (i / n) * N);
    }
  }
  for (let j = 0; j < rows; j += 1) for (let i = 0; i < n; i += 1) { const a = j * (n + 1) + i, b = a + n + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('round', new THREE.Float32BufferAttribute(round, 4)); g.setAttribute('far', new THREE.Float32BufferAttribute(far, 1)); g.setAttribute('gill', new THREE.Float32BufferAttribute(gill, 1)); g.setIndex(index); g.computeVertexNormals();
  { const m = g.getAttribute('normal'); for (let j = 0; j <= rows; j += 1) { const a = j * (n + 1), b = a + n; p.set(0, m.getY(a) + m.getY(b), m.getZ(a) + m.getZ(b)).normalize(); m.setXYZ(a, 0, p.y, p.z); m.setXYZ(b, 0, p.y, p.z); } }
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.34, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 round; attribute float gill; varying vec4 vRound; varying vec2 vScale; varying vec3 vTo; varying vec2 vOn; ${SWIM}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal; vec3 where = position + normal * gill * more.y * 0.011; where = swum(where, objectNormal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = where; vRound = round; vScale = uv; vOn = vec2(position.z, position.y) * 1.6 + round.z * 0.31; vTo = normalize(normalMatrix * vec3(0.0, 0.0, -1.0));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vRound; varying vec2 vScale; varying vec3 vTo; varying vec2 vOn; uniform float glit; vec3 gLean = vec3(0.0); float gPlate = 0.0; float gOwn = 0.5; ${HUES}`)
      .replace('#include <map_fragment>', `{
  float s = vRound.x, a = vRound.y; vec3 c = hued(s, a, vOn);
  // SCALES. Rows half a step apart; the one nearer the head lies on the next.
  gPlate = smoothstep(0.0, 0.035, vRound.w) * smoothstep(1.02, 0.93, s) * smoothstep(3.05, 2.5, a);
  vec2 p = vScale; float m = floor(p.x / 0.5); vec2 q = vec2(0.0); float d = 9.0, id = 0.0, cover = 9.0; for (int i = 0; i < 2; i += 1) { float k = m - 1.0 + float(i), off = 0.5 * mod(k, 2.0), nn = floor(p.y - off + 0.5); vec2 o = p - vec2(k * 0.5, nn + off); float r = length(o) / 0.715; if (r < 1.0 && d > 1.0) { d = r; q = o; id = k * 17.0 + mod(nn, ${N}.0) * 3.7; } else if (i == 0) cover = r; }
  gOwn = fract(sin(id * 12.9898) * 43758.5); float edge = smoothstep(0.66, 0.98, d), rim = smoothstep(0.7, 0.84, d) * smoothstep(1.0, 0.9, d), shade = 1.0 - 0.5 * smoothstep(1.32, 1.0, cover);
  vec3 plate = c * mix(1.12, 0.74, edge) * shade * (0.86 + 0.28 * gOwn) + vec3(0.9, 0.45, 0.1) * 0.24 * rim * (1.0 - pale); plate = mix(plate, c * 0.55, 0.55 * smoothstep(0.93, 1.0, d)); c = mix(c, plate, gPlate);
  gLean = vec3((q.x * 0.75 + (gOwn - 0.5) * 0.34), q.y * 0.7 + (fract(gOwn * 7.7) - 0.5) * 0.34, 0.0) * gPlate;
  // The line of the gill cover, the small nostril, fine freckles of gold on her head.
  float on = smoothstep(0.62, 1.05, a) * smoothstep(2.95, 2.5, a); c *= 1.0 - 0.62 * on * smoothstep(0.016, 0.001, vRound.w) * step(-0.0005, vRound.w); c *= 1.0 - 0.18 * on * smoothstep(-0.03, 0.0, vRound.w) * step(vRound.w, 0.0);
  c *= 1.0 - 0.55 * smoothstep(1.0, 0.35, length(vec2((s - 0.058) / 0.0085, (a - 0.92) / 0.085))); c *= 0.94 + 0.12 * texture2D(spots, vOn * 6.0).b; diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.36, 0.25 + 0.16 * gOwn, gPlate);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(0.08, 0.34, gPlate) * (1.0 - 0.8 * pale);')
      .replace('#include <normal_fragment_maps>', 'vec3 baseN = normal; { vec3 T = normalize(vTo - normal * dot(vTo, normal)), R = cross(normal, T); normal = normalize(normal + (T * gLean.x + R * gLean.y * vRound.z) * 0.85); }')
      .replace('#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS > 0
  { // Each plate flashes when it stands right, and light goes a little way into her skin.
    vec3 h = normalize(directionalLights[0].direction + normalize(vViewPosition)); vec3 own = normalize(baseN + (gOwn - 0.5) * 0.42 * vTo + (fract(gOwn * 5.3) - 0.5) * 0.42 * cross(baseN, vTo)); float f = pow(max(0.0, dot(own, h)), 70.0); outgoingLight += gPlate * f * vec3(1.0, 0.8, 0.45) * directionalLights[0].color * 0.36 * glit * (1.0 - 0.8 * pale);
    float wrap = max(0.0, 0.35 - abs(dot(baseN, directionalLights[0].direction))) ; outgoingLight += diffuseColor.rgb * vec3(1.0, 0.35, 0.12) * wrap * 0.35 * directionalLights[0].color; float edge = pow(1.0 - max(0.0, dot(baseN, normalize(vViewPosition))), 3.0); outgoingLight += diffuseColor.rgb * edge * 0.35 * hemiSky; }
  { // The brightest of her is gold, never white.
    float most = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)), more = max(0.0, most - 1.0); outgoingLight = mix(outgoingLight, vec3(1.0, 0.44, 0.09) * (1.0 + 0.7 * more / (more + 0.9)), smoothstep(0.0, 0.9, more) * 0.9); }
#endif
#include <opaque_fragment>`.replace('hemiSky', 'vec3(0.9, 1.0, 1.0)'));
  };
  m.customProgramCacheKey = () => 'jalrani-skin'; const mesh = quiet(new THREE.Mesh(g, wetted(m, 'skin', '0.55 * clamp(inverseTransformDirection(baseN, viewMatrix).y, 0.0, 1.0)')), true, true); mesh.frustumCulled = false;
  // Her shadow swims too.
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); mesh.customDepthMaterial.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${SWIM}`).replace('#include <begin_vertex>', 'vec3 nothing = vec3(0.0, 1.0, 0.0); vec3 transformed = swum(position, nothing);'); };
  return mesh;
}

/* ---------------------------------------------------------------- the fins -- */

/** One veil: `make(a, b)` gives a place for a from 0 to 1 across the rays and b from 0 to 1 outward: [x, y, z, far]. */
function veil(na, nb, make, list) { const base = list.at.length / 3; for (let j = 0; j <= nb; j += 1) for (let i = 0; i <= na; i += 1) { const [x, y, z, far] = make(i / na, j / nb); list.at.push(x, y, z); list.far.push(far); list.uv.push(i / na, j / nb); list.kind.push(...list.now); } for (let j = 0; j < nb; j += 1) for (let i = 0; i < na; i += 1) { const a = base + j * (na + 1) + i, b = a + na + 1; list.index.push(a, a + 1, b, b, a + 1, b + 1); } }
const listed = () => ({ at: [], far: [], uv: [], kind: [], index: [], now: [1, 1] });
function finMesh(list, stuff) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(list.uv, 2)); g.setAttribute('far', new THREE.Float32BufferAttribute(list.far, 1)); g.setAttribute('kind', new THREE.Float32BufferAttribute(list.kind, 2)); g.setIndex(list.index); g.computeVertexNormals(); const m = quiet(new THREE.Mesh(g, stuff), false, false); m.frustumCulled = false; return m; }

/** `kind`: how many rays, how loose the veil is. */
function finStuff(u) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide, transparent: true, forceSinglePass: true, depthWrite: false });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 kind; varying vec2 vFin; varying float vRays; varying float vFold; ${SWIM}`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal = normal; vec3 where = position; { float b = uv.y, a = uv.x, t = beat * 2.3, w = kind.y * b * b * (0.018 * sin(t - b * 4.4 + a * 7.0) + 0.012 * sin(t * 1.6 - b * 7.0 - a * 11.0) + 0.014 * swim.y * sin(swim.x - 6.0 - b * 3.5 + a * 2.0)); vFold = w * 26.0; where += normal * w; where.y -= kind.y * b * b * 0.012; float d = kind.y * 0.5 * cos(t - b * 4.4 + a * 7.0) * b; objectNormal = normalize(normal + vec3(0.0, d * 0.9, d * 0.6)); } where = swum(where, objectNormal);`)
      .replace('#include <begin_vertex>', 'vec3 transformed = where; vFin = uv; vRays = kind.x;').replace('attribute vec2 kind;', 'attribute vec2 kind; uniform float beat;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFin; varying float vRays; varying float vFold; uniform float pale;').replace('#include <map_fragment>', `{
  float a = vFin.x, b = vFin.y, split = smoothstep(0.3, 0.5, b), w0 = abs(fract(a * vRays) - 0.5) * 2.0, w1 = abs(fract(a * vRays * 2.0 + 0.5) - 0.5) * 2.0, px = fwidth(a * vRays) * 1.6; float ray = mix(smoothstep(0.62 - px, 0.95, w0), max(smoothstep(0.62 - px, 0.95, w0) * 0.7, smoothstep(0.62 - px * 2.0, 0.98, w1)), split) * clamp(1.5 - px, 0.0, 1.0);
  float torn = 0.975 + 0.012 * sin(a * vRays * 6.2832) + 0.012 * sin(a * 17.0 + 1.0), rim = (1.0 - smoothstep(torn - 0.13, torn, b)) * smoothstep(0.0, 0.03, a) * smoothstep(1.0, 0.97, a); vec3 deep = vec3(0.62, 0.065, 0.002), mid = vec3(0.72, 0.15, 0.006), tip = vec3(0.78, 0.4, 0.12);
  vec3 c = mix(deep, mid, smoothstep(0.02, 0.42, b)); c = mix(c, tip, smoothstep(0.4, 0.98, b)); c = mix(c, c * vec3(1.0, 0.62, 0.36), ray * 0.6 * (1.0 - 0.5 * b)); c = mix(c, vec3(0.62, 0.55, 0.5), 0.7 * pale); diffuseColor.rgb = c;
  diffuseColor.a = rim * mix(mix(1.0, 0.86, smoothstep(0.0, 0.3, b)), 0.62, smoothstep(0.35, 1.0, b)) * mix(1.0, 1.35, ray); diffuseColor.a = clamp(diffuseColor.a + 0.18 * max(0.0, vFold) * b, 0.0, 0.97) * rim; if (diffuseColor.a < 0.012) discard; }`)
      .replace('#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS > 0
  outgoingLight += diffuseColor.rgb * directionalLights[0].color * (0.05 + 0.13 * max(0.0, dot(-normal, directionalLights[0].direction))) + diffuseColor.rgb * 0.08;
#endif
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'jalrani-fin'; return wetted(m, 'fin', '0.4');
}

/** The tail: two veils that hang side by side from its root, each with a high and a low lobe. */
function tail(side, stuff) {
  const l = listed(); l.now = [17, 1]; const root = skin(1, 0, 1), foot = skin(1, Math.PI, 1);
  veil(26, 14, (a, b) => { const k = a * 2 - 1, up = Math.abs(k), way = (k > 0 ? -1.0 : 0.98) * up ** 0.86, long = (0.2 + 0.2 * smooth(up * 1.25) - 0.035 * smooth((up - 0.82) / 0.18)) * (k > 0 ? 1 : 0.94), y0 = mix(root.y, foot.y, a), y = y0 + Math.sin(way) * long * b - (k > 0 ? 0.0 : 0.03) * b * b, z = root.z + 0.008 - Math.cos(way) * long * b; return [side * (0.004 + 0.075 * b ** 1.2 * (0.55 + 0.45 * up)), y, z, 1 + (Math.cos(way * 0.6) * long * b) / B]; }, l); return finMesh(l, stuff);
}
/** On her back, and small ones below. */
function ridge(stuff) {
  const l = listed(), p = V(); l.now = [15, 0.55];
  veil(22, 8, (a, b) => { const s = mix(0.33, 0.8, a); skin(s, 0, 1, p); const high = (0.168 * smooth(a / 0.14) * (1 - 0.72 * smooth((a - 0.1) / 0.9)) + 0.012) * b, back = 0.5 * b * (0.1 + 0.05 * a); return [0, p.y - 0.006 + high, p.z - back - high * 0.35, s + (back + high * 0.35) / B]; }, l);
  for (const side of [-1, 1]) { l.now = [7, 0.8]; veil(9, 6, (a, b) => { const s = mix(0.8, 0.9, a); skin(s, Math.PI * 0.94, side, p); const long = (0.13 - 0.045 * a) * b; return [p.x * 0.8 + side * 0.02 * b, p.y + 0.006 - long * 0.62, p.z - long * 0.85, s + (long * 0.85) / B]; }, l); }
  return finMesh(l, stuff);
}
/** A fin she rows and brakes with: from its root outward (+x for side 1), its rays spread like a fan. */
function paddle(side, stuff, long, spread, rays) {
  const l = listed(); l.now = [rays, 0.7]; veil(12, 8, (a, b) => { const w = mix(-spread, spread * 0.8, a), r = long * b * (0.82 + 0.18 * Math.sin((a + 0.12) * Math.PI)); return [side * Math.cos(w) * r * 0.96, -Math.sin(w) * r - 0.1 * r * b, -0.12 * r * b, 0]; }, l); return finMesh(l, stuff);
}

/* ---------------------------------------------------------------- the face -- */

function eye(side, u, lidStuff) {
  const group = new THREE.Group(), r = EYE.r, at = skin(EYE.s, EYE.a, side); at.x -= side * r * 0.42; at.z -= r * 0.3; group.position.copy(at); group.rotation.set(-EYE.pitch, side * EYE.yaw, 0, 'YXZ');
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 14), new THREE.MeshStandardMaterial({ roughness: 0.06, metalness: 0 })), m = ball.material; ball.geometry.rotateX(Math.PI / 2);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBall;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBall = normalize(position);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBall; uniform vec4 more; uniform float pale;').replace('#include <map_fragment>', `{
  float d = acos(clamp(vBall.z, -1.0, 1.0)), a = atan(vBall.y, vBall.x), pupil = mix(0.54, 0.68, more.z), iris = 1.0, k = clamp((d - pupil) / (iris - pupil), 0.0, 1.0); float hair = 0.5 + 0.5 * sin(a * 46.0 + 3.0 * sin(a * 9.0)), hair2 = 0.5 + 0.5 * sin(a * 23.0 + 1.7);
  vec3 c = mix(vec3(0.17, 0.038, 0.004), vec3(0.72, 0.29, 0.03), smoothstep(0.0, 0.75, k)) * (0.72 + 0.4 * hair * hair2 + 0.16 * hair); c += vec3(0.55, 0.3, 0.05) * smoothstep(0.35, -0.75, vBall.y / max(0.2, sin(iris))) * smoothstep(0.1, 0.6, k) * (1.0 - smoothstep(0.7, 1.0, k)) ;
  c *= mix(1.0, 0.2, smoothstep(0.78, 1.0, k)); c = mix(vec3(0.004, 0.003, 0.003), c, smoothstep(pupil - 0.012, pupil + 0.03, d)); vec3 white = vec3(1.0, 0.93, 0.8) * (0.88 - 0.3 * smoothstep(0.95, 1.5, d)); c = mix(c, white, smoothstep(iris - 0.015, iris + 0.04, d)); c = mix(c, c * vec3(0.8, 0.82, 0.85), pale * 0.6); diffuseColor.rgb = c; }`)
      // The window of the sky in her eye: it stays where the light is however the eye turns.
      .replace('#include <opaque_fragment>', `{ vec3 e = normalize(vViewPosition), w = normalize(normal - e * dot(normal, e) * 0.0); vec2 o = w.xy - e.xy * 0.6; float big = smoothstep(0.165, 0.135, length((o - vec2(-0.27, 0.33)) * vec2(1.0, 0.88))), small = smoothstep(0.075, 0.05, length(o - vec2(0.26, -0.24))); outgoingLight = mix(outgoingLight, vec3(1.9, 1.85, 1.75), big * 0.96); outgoingLight += vec3(0.8, 0.85, 0.9) * small * 0.7; }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'jalrani-eye'; wetted(m, 'eye', '0.0'); quiet(ball); group.add(ball);
  const shell = (up) => { const g = new THREE.SphereGeometry(r * 1.075, 20, 6, 0, TAU, 0, Math.PI / 2), lip = new THREE.TorusGeometry(r * 1.06, r * 0.075, 5, 24); lip.rotateX(Math.PI / 2); const joint = new THREE.Group(), a = quiet(new THREE.Mesh(g, lidStuff), true), b = quiet(new THREE.Mesh(lip, lidStuff), true); joint.add(a, b); if (!up) joint.scale.y = -1; return joint; };
  const upper = shell(true), lower = shell(false), hold = [new THREE.Group(), new THREE.Group()]; hold[0].add(upper); hold[1].add(lower); group.add(...hold);
  // A dark soft line along the upper lid, a little longer at the outer corner.
  const lash = []; { const at = [], index = [], n = 26, R = r * 1.1; for (let i = 0; i <= n; i += 1) { const k = i / n, a = mix(-0.12, Math.PI + 0.12, k), out = side > 0 ? 1 - k : k, w = r * 0.075 * Math.sin(Math.PI * k) ** 0.6 * smooth((out - 0.1) / 0.3) + r * 0.13 * smooth((out - 0.7) / 0.16) * (1 - smooth((out - 0.88) / 0.12)); for (const [e, h] of [[1, -0.2], [1.045, 0.35], [1.0, 1]]) at.push(Math.cos(a) * R * e * (1 + 0.05 * smooth((out - 0.7) / 0.16) * (1 - smooth((out - 0.88) / 0.12))), h * w - r * 0.02, Math.sin(a) * R * e); } for (let i = 0; i < n; i += 1) for (const j of [0, 1]) { const a = i * 3 + j, b = a + 3; index.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals(); const l = quiet(new THREE.Mesh(g, wetted(new THREE.MeshStandardMaterial({ color: '#3a1206', roughness: 0.5, side: THREE.DoubleSide }), 'lash', '0.0'))); upper.add(l); lash.push(l); }
  return { group, ball, upper, lower, hold, side };
}

/** Her mouth: one ring of lip that opens, smiles and rounds, and the dark behind it. */
function mouthOf(u) {
  const n = 40, sides = 8, lipG = new THREE.BufferGeometry(), index = []; for (let i = 0; i < n; i += 1) for (let j = 0; j < sides; j += 1) { const a = i * (sides + 1) + j, b = a + sides + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  lipG.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * (sides + 1) * 3), 3)); lipG.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((n + 1) * (sides + 1) * 3), 3)); lipG.setIndex(index);
  const deepG = new THREE.BufferGeometry(), rings = 5, di = []; for (let k = 0; k < rings; k += 1) for (let i = 0; i < n; i += 1) { const a = k * (n + 1) + i, b = a + n + 1; di.push(a, a + 1, b, b, a + 1, b + 1); } deepG.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * (rings + 1) * 3), 3)); deepG.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((n + 1) * (rings + 1) * 2), 2)); deepG.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: (n + 1) * (rings + 1) * 3 }, (_, i) => (i % 3 === 2 ? 1 : 0)), 3)); deepG.setIndex(di);
  const lipM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 }); lipM.onBeforeCompile = (s) => { s.uniforms.pale = u.pale; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float pale;').replace('#include <map_fragment>', 'diffuseColor.rgb = mix(vec3(0.62, 0.07, 0.022), vec3(0.42, 0.3, 0.26), 0.7 * pale);'); }; lipM.customProgramCacheKey = () => 'jalrani-lip';
  const deepM = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }); deepM.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vIn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vIn;').replace('#include <map_fragment>', 'float r = length(vIn); vec3 c = mix(vec3(0.045, 0.004, 0.004), vec3(0.42, 0.045, 0.03), smoothstep(0.45, 1.0, r)); c = mix(c, vec3(0.9, 0.25, 0.2), smoothstep(0.62, 0.5, length(vec2(vIn.x * 0.95, vIn.y + 0.78)))); diffuseColor.rgb = c;'); }; deepM.customProgramCacheKey = () => 'jalrani-deep';
  const lip = quiet(new THREE.Mesh(lipG, wetted(lipM, 'lip')), true), deep = quiet(new THREE.Mesh(deepG, wetted(deepM, 'deep', '0.0'))); lip.frustumCulled = deep.frustumCulled = false; const group = new THREE.Group(); group.add(deep, lip); let was = '';
  /** `open` 0 to 1, `smile` -1 to 1, `round` 0 to 1 (an O). */
  const set = (open, smile, round) => {
    const key = `${open.toFixed(3)} ${smile.toFixed(3)} ${round.toFixed(3)}`; if (key === was) return; was = key; const W = mix(0.043, 0.022, round) * (1 - 0.1 * open), top = 0.003 + 0.02 * open + 0.006 * round, low = 0.003 + 0.034 * open + 0.008 * round, y0 = -0.029, P = [], p = lipG.getAttribute('position'), m = lipG.getAttribute('normal'), dp = deepG.getAttribute('position'), duv = deepG.getAttribute('uv');
    for (let i = 0; i <= n; i += 1) { const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a), x = W * Math.sign(c) * Math.abs(c) ** 0.9, y = y0 + (s > 0 ? top : low) * Math.sign(s) * Math.abs(s) ** 0.85 + smile * 0.021 * (c * c) ** 1.2 - 0.004 * smile; P.push(V(x, y, front(x, y) + 0.0015)); }
    const T = V(), N = V(), S2 = V(); P.forEach((q, i) => { T.copy(P[(i + 1) % n]).sub(P[(i - 1 + n) % n]).normalize(); N.set(q.x * 7, (q.y - y0) * 5, 1).normalize(); S2.crossVectors(T, N).normalize(); N.crossVectors(S2, T).normalize(); const corner = Math.abs(Math.cos((i / n) * TAU)), r = 0.0058 * (1 - 0.5 * corner ** 6); for (let j = 0; j <= sides; j += 1) { const b = (j / sides) * TAU, cx = Math.cos(b), sx = Math.sin(b), k = i * (sides + 1) + j; p.setXYZ(k, q.x + (S2.x * cx + N.x * sx) * r, q.y + (S2.y * cx + N.y * sx) * r, q.z + (S2.z * cx + N.z * sx) * r); m.setXYZ(k, S2.x * cx + N.x * sx, S2.y * cx + N.y * sx, S2.z * cx + N.z * sx); } });
    const mid = V(0, y0 + (top - low) / 2, 0); for (let k = 0; k <= rings; k += 1) P.forEach((q, i) => { const e = 1 - k / rings, x = mix(mid.x, q.x, e), y = mix(mid.y, q.y, e), v = k * (n + 1) + i, a = (i / n) * TAU; dp.setXYZ(v, x, y, front(x, y) + 0.0022); duv.setXY(v, Math.cos(a) * e, Math.sin(a) * e); });
    p.needsUpdate = m.needsUpdate = dp.needsUpdate = duv.needsUpdate = true;
  };
  set(0, 0.7, 0); return { group, set };
}

/* --------------------------------------------------------------- the crown -- */

/** A small crown of beaten gold: a band, five points with pearls, a red stone in front. */
export function crownOf() {
  const n = 50, rows = 3, R = 0.052, at = [], index = [], points = 5, high = (a) => { const k = Math.abs((((a / TAU) * points + 0.5) % 1) - 0.5) * 2, first = 1 + 0.32 * Math.max(0, Math.cos(a)) ** 3; return 0.026 + 0.04 * first * (1 - k) ** 0.92; };
  for (const shell of [0, 1]) for (let j = 0; j <= rows; j += 1) for (let i = 0; i <= n; i += 1) { const a = (i / n) * TAU, h = high(a), v = j / rows, y = v * h, r = R * (1 + 0.2 * (y / 0.07) ** 1.4) - shell * 0.003 + (y < 0.012 ? 0.0022 * Math.sin((y / 0.012) * Math.PI) : 0) * (shell ? 0 : 1); at.push(Math.sin(a) * r, y, Math.cos(a) * r); }
  const w = n + 1, off = (rows + 1) * w; for (const shell of [0, 1]) for (let j = 0; j < rows; j += 1) for (let i = 0; i < n; i += 1) { const a = shell * off + j * w + i, b = a + w; index.push(...(shell ? [a, b, a + 1, a + 1, b, b + 1] : [a, a + 1, b, b, a + 1, b + 1])); } for (let i = 0; i < n; i += 1) for (const j of [0, rows]) { const a = j * w + i, b = off + a; index.push(...(j ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, a + 1, b, b + 1])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals();
  const gold = new THREE.MeshStandardMaterial({ color: '#ffb224', metalness: 1, roughness: 0.2, emissive: '#d87a08', emissiveIntensity: 0.42, side: THREE.DoubleSide }), pearl = new THREE.MeshStandardMaterial({ color: '#fff3e2', roughness: 0.22, emissive: '#40352a', emissiveIntensity: 0.4 }), red = new THREE.MeshStandardMaterial({ color: '#d3122a', roughness: 0.08, emissive: '#5a0010', emissiveIntensity: 0.7 }), group = new THREE.Group(), hang = (geo, m, x, y, z, s = [1, 1, 1]) => { const q = quiet(new THREE.Mesh(geo, m), false, false); q.position.set(x, y, z); q.scale.set(...s); group.add(q); };
  group.add(quiet(new THREE.Mesh(g, gold), true)); const ball = new THREE.SphereGeometry(0.0078, 9, 6), dot = new THREE.SphereGeometry(0.0042, 6, 4); for (let k = 0; k < points; k += 1) { const a = (k / points) * TAU, h = high(a), r = R * (1 + 0.2 * (h / 0.07) ** 1.4); hang(ball, pearl, Math.sin(a) * r, h + 0.002, Math.cos(a) * r); const b = a + TAU / points / 2; hang(dot, pearl, Math.sin(b) * (R + 0.0035), 0.016, Math.cos(b) * (R + 0.0035)); } hang(new THREE.SphereGeometry(0.0095, 12, 8), red, 0, 0.026, R * 1.08, [0.86, 1.15, 0.55]);
  for (const m of [gold, pearl, red]) wetted(m, 'crown', '0.3'); return { group, gold, pearl, red };
}

/* ----------------------------------------------------------------- she -- */

/** How she is when nothing else is said. */
export const CALM = { x: 0, y: 0.8, z: -1.6, yaw: 0, pitch: 0, roll: 0, phase: 0, amp: 0.6, turn: 0, arch: 0, open: 0, smile: 0.8, round: 0, lid: 0, low: 0.25, tilt: 0, wide: 0.3, gill: 0.3, left: 0.5, right: 0.5, pale: 0, glit: 1, crown: 1, askew: 0, size: 1, look: [0, 0] };

export class Queen {
  constructor(set) {
    const u = this.u = { swim: { value: new THREE.Vector4() }, more: { value: new THREE.Vector4() }, pale: { value: 0 }, glit: { value: 1 }, spots: { value: cloudNoise() }, beat: U.beat }, group = this.group = new THREE.Group(); set.add(group); group.rotation.order = 'YXZ';
    this.skin = body(u); const fins = finStuff(u); this.tails = [tail(-1, fins), tail(1, fins)]; this.ridge = ridge(fins);
    // What rows hangs at a joint of its own, a little below the gills.
    this.rows = [-1, 1].map((side) => { const joint = new THREE.Group(), m = paddle(side, fins, 0.155, 0.62, 9), p = skin(0.435, 2.0, side); joint.position.set(p.x * 0.97, p.y, p.z); joint.add(m); group.add(joint); return { joint, m, side }; }); this.keels = [-1, 1].map((side) => { const joint = new THREE.Group(), m = paddle(side, fins, 0.115, 0.42, 7), p = skin(0.56, 2.62, side); joint.position.set(p.x * 0.8, p.y + 0.004, p.z); joint.add(m); group.add(joint); return { joint, m, side }; });
    const lidStuff = new THREE.MeshStandardMaterial({ roughness: 0.34, metalness: 0.06 }); lidStuff.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLid;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLid = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vLid; ${HUES}`).replace('#include <map_fragment>', 'diffuseColor.rgb = hued(0.178, 0.78, vLid.xy * 1.6) * (0.9 + 0.16 * smoothstep(0.0, 0.05, vLid.y));'); }; lidStuff.customProgramCacheKey = () => 'jalrani-lid'; wetted(lidStuff, 'lid');
    this.eyes = [-1, 1].map((side) => eye(side, u, lidStuff)); this.mouth = mouthOf(u); this.crown = crownOf(); const top = skin(0.235, 0, 1); this.seat = V(0, top.y - 0.006, top.z); this.crown.group.position.copy(this.seat); this.crown.group.scale.setScalar(1.14); this.crown.group.rotation.x = -0.34;
    group.add(this.skin, ...this.tails, this.ridge, ...this.eyes.map((e) => e.group), this.mouth.group, this.crown.group); this.fins = [...this.tails, this.ridge, ...this.rows.map((r) => r.m), ...this.keels.map((r) => r.m)]; this.eyeAt = V(); this.p = { ...CALM }; group.traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); // drawn from the first picture on, so nothing of her has to be built when she swims in
  }

  /** All of her for this moment (CALM says what there is). */
  pose(how) {
    const p = this.p = { ...CALM, ...how }, { u, group } = this; group.position.set(p.x, p.y, p.z); group.rotation.set(-p.pitch, p.yaw, p.roll, 'YXZ'); group.scale.setScalar(p.size); u.swim.value.set(p.phase % TAU, p.amp, p.turn, 0); u.more.value.set(p.arch, p.gill, p.wide, 0); u.pale.value = p.pale; u.glit.value = p.glit;
    // The head answers the tail a very little.
    group.rotation.y += 0.05 * p.amp * Math.sin(p.phase + 0.6);
    this.rows.forEach(({ joint, side }, i) => { const k = i ? p.right : p.left, b = Math.sin(U.beat.value * 2.1 + i * 1.3) * 0.12; joint.rotation.set(0.25 + 0.5 * k, side * mix(1.2, 0.12, k), side * (-0.5 + 0.55 * k + b), 'YXZ'); }); this.keels.forEach(({ joint, side }, i) => { joint.rotation.set(0.5, side * 0.95, side * (-1.0 + 0.14 * Math.sin(U.beat.value * 1.7 + i * 2)), 'YXZ'); });
    let [gx, gy] = p.look; if (p.to) { const dx = p.to[0] - p.x, dy = p.to[1] - p.y - 0.05, dz = p.to[2] - p.z, w = Math.atan2(dx, dz) - p.yaw; gx = Math.atan2(Math.sin(w), Math.cos(w)); gy = Math.atan2(dy, Math.hypot(dx, dz)) - p.pitch * Math.cos(gx); } this.eyes.forEach((e) => { const { side } = e; e.group.scale.z = mix(1, 0.7, smooth(p.lid)); e.ball.rotation.set(-clamp(gy, -0.6, 0.6) + EYE.pitch, clamp(gx - side * EYE.yaw, side > 0 ? -0.86 : -0.4, side > 0 ? 0.4 : 0.86), 0, 'YXZ'); const up = mix(1.12 + 0.3 * Math.max(0, p.wide - 0.4), -0.16, clamp01(p.lid)) + 0.25 * clamp(gy, -0.5, 0.5) * (1 - p.lid), low = mix(-0.98, -0.12, clamp01(Math.max(p.low * 0.72, p.lid * 0.9))) ; e.upper.rotation.x = -up; e.lower.rotation.x = low === 0 ? 0 : -low; e.lower.scale.y = -1; e.hold[0].rotation.z = -side * (1.05 + p.tilt) * (1 - 0.76 * clamp01(p.lid)); e.hold[1].rotation.z = side * 0.06; });
    this.mouth.set(clamp01(p.open), p.smile, p.round); const c = this.crown.group; c.visible = p.crown > 0.001; c.position.copy(this.seat); c.position.y += 0.2 * (1 - p.crown); c.rotation.set(-0.34 - 0.2 * p.askew, 0, -0.42 * p.askew); c.position.x = 0.02 * p.askew;
  }

  /** The nearer veil is drawn last; gold and pearl need the sky to shine. */
  sort(camera, scene) { const w = this.at ??= V(), list = this.fins.map((m, i) => { m.geometry.boundingSphere ?? m.geometry.computeBoundingSphere(); w.copy(m.geometry.boundingSphere.center); m.localToWorld(w); return [m, w.distanceToSquared(camera)]; }).sort((a, b) => b[1] - a[1]); list.forEach(([m], i) => { m.renderOrder = 1 + i * 0.01; }); if (scene.environment && this.crown.gold.envMap !== scene.environment) for (const m of [this.crown.gold, this.crown.pearl, this.crown.red]) { m.envMap = scene.environment; m.envMapIntensity = 1.5; m.needsUpdate = true; } }
  remove() { this.skin.customDepthMaterial.dispose(); this.group.removeFromParent(); }
}
export { B, some };
