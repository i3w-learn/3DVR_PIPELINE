/**
 * THE WATER of "Sunny day and rainy day" (barkha.js): the puddle in the dip of the lane, how it grows, what it mirrors, and what
 * the drops do to it.
 *
 * It is clear rain water on brown earth: at its rim one sees the ground, deeper it is brown, and the flatter one looks the more it is
 * a mirror. The sky, the clouds and the hills in it come from the flat picture that the sky draws of itself (barkha-sky.js); the
 * children, the house and the leaves are drawn a second time, upside down, each corner laid over the plane of the water by the shader
 * (`twin`, as in the brook of "The greedy dog"), so they move at the same moment and break where a ring runs over them.
 *
 * RAIN ON IT. The water is cut into squares; into each a drop falls again and again, every time at another spot. Shader and script
 * read the same thrown numbers (`dice`), so ring, crown and jumping pearl of one drop are at one place at one moment. Registers nothing.
 */
import { MIRROR } from './barkha-sky.js';
import { DICE, TAU, U, WEATHER, WEATHERS, clamp01, dice, mix, picture, quiet, share, shape, smooth, some } from './barkha-stuff.js';

U.rings = { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -1, 0)) }; const SHARED = ['rings', 'level', 'rain', 'dice', 'mirror', 'lightTo', 'sunHue'];
/** The squares of the rain on water: how large, how often a drop comes to one (seconds), where its numbers begin. */
const NETS = [[0.285, 1.05, 0], [0.205, 0.86, 29]];
/** Drop of square (i, j) of net `n` at second `t`: where it falls and how long ago, or null when none is due. The shader does the same sum. */
export function dropOf(n, i, j, t, rain) { const [size, every, o] = NETS[n], own = dice(i + o, j + o, 0), q = t / (every * (0.8 + 0.5 * own)) + dice(i + o, j + o, 1), turn = Math.floor(q), age = (q - turn) * every * (0.8 + 0.5 * own), a = i + o + turn * 5, b = j + o + turn * 11; if (dice(a, b, 2) > rain) return null; return { x: (i + 0.5 + (dice(a, b, 0) - 0.5) * 0.7) * size, z: (j + 0.5 + (dice(a, b, 1) - 0.5) * 0.7) * size, age, big: 0.55 + 0.75 * dice(a, b, 3), seed: a * 7 + b }; }

/** How the water leans at a spot of the set. */
export const RIPPLES = `
uniform vec4 rings[8]; uniform float level, rain; uniform sampler2D dice;
vec4 thrown(vec2 c) { return texelFetch(dice, ivec2(mod(c, ${DICE}.0)), 0); }
vec3 falls(vec2 p, float size, float every, float o) { vec2 q = p / size, c = floor(q - 0.5); vec3 s = vec3(0.0); for (int k = 0; k < 4; k++) { vec2 g = c + vec2(float(k & 1), float(k >> 1)); vec4 a = thrown(g + o); float T = every * (0.8 + 0.5 * a.x), w = beat / T + a.y, turn = floor(w), age = (w - turn) * T; vec4 b = thrown(g + o + vec2(turn * 5.0, turn * 11.0)); if (b.z > rain) continue;
  vec2 d = p - (g + 0.5 + (b.xy - 0.5) * 0.7) * size; float r = length(d) + 1e-4, big = 0.55 + 0.75 * b.w, run = 0.012 + 0.19 * age, e = r - run, wide = 0.012 + 0.030 * age, h = exp(-e * e / (wide * wide)) * exp(-age * 3.4) * smoothstep(0.0, 0.03, age) * big; h *= smoothstep(size * 0.80, size * 0.45, r) * smoothstep(0.55, 1.05, big); s.xy += d / r * h * 0.46 * sin(e * (190.0 - 60.0 * min(age, 1.0))); s.z += h; } return s; }
vec3 leanAt(vec2 p) {
  vec2 s = 0.0045 * vec2(cos(p.x * 6.1 + p.y * 2.3 - beat * 0.9), cos(p.y * 7.3 - p.x * 1.7 - beat * 1.2)) + 0.0035 * vec2(cos(p.x * 14.7 - p.y * 5.1 + beat * 1.5 + 1.0), cos(p.y * 17.3 + p.x * 4.9 - beat * 2.2 + 2.0)); float crest = 0.0;
  if (rain > 0.004) { vec3 a = falls(p, ${NETS[0][0]}, ${NETS[0][1]}, ${NETS[0][2]}.0), b = falls(p, ${NETS[1][0]}, ${NETS[1][1]}, ${NETS[1][2]}.0); s += a.xy + b.xy; crest += a.z + b.z; }
  for (int i = 0; i < 8; i++) { vec4 r = rings[i]; if (r.w <= 0.0 || r.z < 0.0) continue; vec2 d = p - r.xy; float q = length(d) + 0.0001, e = q - 0.42 * r.z, wide = 0.05 + 0.10 * r.z, h = exp(-(e * e) / (wide * wide)) * exp(-r.z * 1.0) * smoothstep(0.0, 0.10, r.z) * r.w; s += (d / q) * h * 0.42 * sin(e * (52.0 - 10.0 * min(r.z, 3.0))); crest += h * 0.5; }
  return vec3(s, crest); }
/** Its slow part: what a corner of a mirrored thing may follow without being torn. */
vec2 leanSoft(vec2 p) { vec2 s = 0.0045 * vec2(cos(p.x * 6.1 + p.y * 2.3 - beat * 0.9), cos(p.y * 7.3 - p.x * 1.7 - beat * 1.2)); for (int i = 0; i < 8; i++) { vec4 r = rings[i]; if (r.w <= 0.0 || r.z < 0.0) continue; vec2 d = p - r.xy; float q = length(d) + 0.06, e = q - 0.42 * r.z, wide = 0.15 + 0.12 * r.z; s += (d / q) * exp(-(e * e) / (wide * wide)) * exp(-r.z * 0.9) * smoothstep(0.0, 0.2, r.z) * r.w * 0.045 * sin(e * 16.0); } return s; }
vec2 onSet(vec3 w) { return (w.xz - setAt.xz) / setSize; }
float levelW() { return setAt.y + level * setSize; }`;
const SEENIN = `
vec3 seenIn(vec3 d, float rough) { float a = atan(d.x, -d.z), e = asin(clamp(d.y, 0.0, 1.0)); return textureLod(mirror, vec2(clamp(a / ${((MIRROR.side * Math.PI) / 90).toFixed(5)} + 0.5, 0.002, 0.998), clamp((e - ${((MIRROR.low * Math.PI) / 180).toFixed(5)}) / ${(((MIRROR.high - MIRROR.low) * Math.PI) / 180).toFixed(5)}, 0.004, 0.996)), rough).rgb; }`;
/** How much of a mirror the water is for a look that comes so flat (1: straight down). A little more than in life: the child is to see it. */
const MIRRORS = 'float mirrors(float up) { return 0.04 + 0.90 * pow(1.0 - clamp(up, 0.0, 1.0), 3.3); }';

/* ------------------------------------------------------------ things in it -- */
/** Makes `m` (a material of its own) draw its mesh as the water shows it. `strong`: how much of it is seen at most. */
export function mirrored(m, { strong = 1, flip = true } = {}) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m); m.transparent = true; m.depthWrite = true; m.alphaToCoverage = false; if (flip) m.side = THREE.BackSide; m.userData.strong = { value: strong };
  m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r); share(s, [...WEATHERS, ...SHARED]); s.uniforms.strong = m.userData.strong; const lines = (own) => `${/float coverAt/.test(own) ? '' : WEATHER}\n${RIPPLES}`.replace(/uniform (float|sampler2D) ([a-zA-Z, ]+);/g, (all, type, names) => { const left = names.split(',').map((n) => n.trim()).filter((n) => !new RegExp(`uniform [a-z0-9A-Z]+ [^;]*\\b${n}\\b[^;]*;`).test(own)); return left.length ? `uniform ${type} ${left.join(', ')};` : ''; });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vUnder;').replace('void main() {', `${lines(s.vertexShader)}\nvoid main() {`).replace('#include <normal_vertex>', '#include <normal_vertex>\n#ifdef FLIP_SIDED\n  vNormal = -vNormal;\n#endif')
      .replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
  float flat_ = levelW(); vec4 real = modelMatrix * mvPosition, under = real; under.y = 2.0 * flat_ - real.y;
  { vec3 ray = under.xyz - cameraPosition; float k = clamp((flat_ - cameraPosition.y) / min(ray.y, -0.0001), 0.0, 1.0), deep = length(ray) * (1.0 - k); vec3 at = cameraPosition + ray * k; vec2 l = leanSoft(onSet(at)), o = normalize(ray.xz + 0.0001);
    under.xz -= vec2(-o.y, o.x) * dot(l, vec2(-o.y, o.x)) * deep * 1.1; under.y += dot(l, o) * deep * 1.25; vec3 near = at + (under.xyz - at) * 0.010; mvPosition = viewMatrix * under; gl_Position = projectionMatrix * mvPosition; vec4 q = projectionMatrix * viewMatrix * vec4(near, 1.0); gl_Position.z = q.z / q.w * gl_Position.w; vUnder = under.xyz; }
#define project_done`)
      .replace(/#define project_done/, '').replace('vViewPosition = - mvPosition.xyz;', 'vViewPosition = (viewMatrix * vec4(vec3(cameraPosition.x, 2.0 * flat_ - cameraPosition.y, cameraPosition.z) - real.xyz, 0.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vUnder; uniform float strong;').replace('void main() {', `${lines(s.fragmentShader)}\n${MIRRORS}\nvoid main() {`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
  { float flat_ = levelW(); if (vUnder.y > flat_ + 0.002 || gl_FragColor.a < 0.45) discard; vec3 ray = vUnder - cameraPosition; float k = (flat_ - cameraPosition.y) / min(ray.y, -0.0001); vec3 at = cameraPosition + ray * k; if (onSet(at).x < -0.1) discard; vec3 l = leanAt(onSet(at)); vec2 o = normalize(ray.xz + 0.0001); float steep = dot(l.xy, o), across = dot(l.xy, vec2(-o.y, o.x)), up = -normalize(ray).y;
    // Where a ring leans, the look goes elsewhere: the picture is cut into bands, and heals.
    float broken = smoothstep(0.045, 0.14, abs(steep) + 0.6 * abs(across)); gl_FragColor.rgb = gl_FragColor.rgb * vec3(0.60, 0.64, 0.68) * (0.97 + 1.4 * steep); gl_FragColor.a = strong * clamp(mirrors(up) * 2.2, 0.0, 0.94) * (1.0 - 0.80 * broken); }`);
  };
  m.customProgramCacheKey = () => `${key?.() ?? ''}|barkhamirror${flip ? 1 : 0}`; return m;
}
/** The mirror picture of a mesh: a second mesh that hangs on it. `stuff`: a material like its own, made for the mirror. */
export function twin(mesh, stuff, more = {}) {
  const m = mirrored(stuff, more), geometry = more.geometry ?? mesh.geometry; let t; if (mesh.isSkinnedMesh) { t = new THREE.SkinnedMesh(geometry, m); t.bind(mesh.skeleton, mesh.bindMatrix); } else if (mesh.isInstancedMesh) { t = new THREE.InstancedMesh(geometry, m, mesh.count); t.instanceMatrix = mesh.instanceMatrix; } else t = new THREE.Mesh(geometry, m);
  t.frustumCulled = false; t.renderOrder = 3; t.userData.full = more.strong ?? 1; quiet(t, false, false); (more.on ?? mesh).add(t); return t;
}
/** How much of a mirror picture is there: it comes with the water. */
export function shown(t, k) { t.visible = k > 0.01; const s = t.material.userData.strong; if (s) s.value = t.userData.full * k; }

/* ------------------------------------------------------------- the surface -- */
export class Water {
  /** `ground`: the net of the ground; the water lies on the same net, where it can ever be deep enough. */
  constructor(set, ground, top) {
    const from = ground.geometry.getAttribute('position'), old = ground.geometry.index.array, P = [], D = [], I = [], ids = new Map(), id = (i) => { if (!ids.has(i)) { ids.set(i, P.length / 3); P.push(from.getX(i), 0, from.getZ(i)); D.push(from.getY(i)); } return ids.get(i); }; for (let i = 0; i < ground.inner; i += 3) { const [a, b, c] = [old[i], old[i + 1], old[i + 2]]; if (Math.min(from.getY(a), from.getY(b), from.getY(c)) > top || ground.geometry.getAttribute('kind').getZ(a) > 0.3) continue; I.push(id(a), id(b), id(c)); }
    const g = shape(P, new Array(P.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), I, { bed: [D, 1] }), uniforms = {}; share({ uniforms }, [...WEATHERS, ...SHARED, 'wet']); uniforms.earthy = { value: picture('barkha_earth.webp', { repeat: true, srgb: false }) };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, fog: false, uniforms, vertexShader: `attribute float bed; varying float vDeep; varying vec3 vAt; varying vec2 vSpot; uniform vec3 setAt; uniform float level; void main() { vDeep = level - bed; vSpot = position.xz; vec4 w = modelMatrix * vec4(position.x, level, position.z, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform sampler2D mirror, earthy; uniform vec3 lightTo, sunHue; varying float vDeep; varying vec3 vAt; varying vec2 vSpot; ${WEATHER} ${RIPPLES} ${SEENIN} ${MIRRORS}
void main() {
  /* small unevenness of the earth makes its shore: in and out, with little islands */ float bumps = texture2D(earthy, vSpot / 1.55).a * 0.6 + texture2D(earthy, vSpot.yx / 6.7 + 0.37).a * 0.4, deep = vDeep - (bumps - 0.44) * 0.030; if (deep < 0.0) discard; vec3 l = leanAt(vSpot), see = normalize(vAt - cameraPosition), n = normalize(vec3(-l.x, 1.0, -l.y)); float d = length(vAt - cameraPosition), up = -see.y; n = normalize(mix(n, vec3(0.0, 1.0, 0.0), 0.92 * smoothstep(3.2, 6.0, d))); l *= 1.0 - 0.9 * smoothstep(3.2, 6.0, d); vec3 r = reflect(see, n); r.y = abs(r.y) + 0.004;
  float shore = smoothstep(0.0, 0.0075, deep), much = mirrors(-dot(see, n)) * mix(0.35, 1.0, smoothstep(0.0, 0.010, deep)) * mix(1.0, 0.50, smoothstep(2.7, 4.6, d)); /* further along the lane they are wet hollows, not plates */ vec3 sky = seenIn(normalize(r), 0.0); /* white cloud tops in it must not burn */ { float l = dot(sky, vec3(0.3, 0.6, 0.1)); sky *= mix(1.0, 0.62, smoothstep(0.55, 1.5, l)); }
  // The water itself: thin it is clear, deeper it is brown like tea with milk is not: dark, warm, with the light of the sky in it.
  float thick = 1.0 - exp(-deep / max(0.16, up) * 6.0); vec3 body = vec3(0.052, 0.030, 0.015) * (skyHue * 1.5 + sunHue * 0.32 * sunNear(vAt)); vec3 c = body * thick * 0.72 * (1.0 - much) + sky * much; float a = 1.0 - (1.0 - thick * 0.72) * (1.0 - much);
  
  // Each ring catches the light on the side that leans to the sky, and the sun on the small waves.
  float lean = dot(l.xy, -normalize(see.xz)); c += sky * smoothstep(0.03, 0.20, lean) * 0.42 + rainHue * min(l.z, 1.0) * 0.10; c *= 1.0 - 0.22 * smoothstep(0.03, 0.20, -lean); float glint = pow(max(0.0, dot(normalize(reflect(see, normalize(vec3(-l.x * 1.7, 1.0, -l.y * 1.7)))), lightTo)), 340.0); c += sunHue * glint * 1.6 * sunNear(vAt);
  gl_FragColor = vec4(airOver(c, vAt) * shore, clamp(a, 0.0, 1.0) * shore);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
    m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; const mesh = this.mesh = quiet(new THREE.Mesh(g, m)); mesh.renderOrder = 2; mesh.frustumCulled = false; set.add(mesh);
  }
  show(level) { U.level.value = level; this.mesh.visible = level > -0.1249; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
/** The rings of this moment, besides those of the rain. `list`: [across, ahead, how many seconds old, how strong]. */
export function setRings(list) { const now = list.filter(([, , age]) => age >= 0 && age < 6).sort((a, b) => a[2] - b[2]).slice(0, 8), r = U.rings.value; for (let i = 0; i < 8; i += 1) { const e = now[i]; if (e) r[i].set(e[0], e[1], e[2], e[3] * (1 - smooth((e[2] - 4.2) / 1.6))); else r[i].set(0, 0, -1, 0); } }

/* ------------------------------------------------------------- the crowns -- */
/**
 * What jumps up where water falls into water: a small round crown with soft lobes, then a drop on a thin stem in its middle, and round
 * pearls on their arcs. One shape, any size: a raindrop's is as high as a thumb, that of two feet as high as a knee. All in two calls.
 */
const CROWN = `
float lobes = 11.0; float lobe(float a, float own) { return pow(0.5 + 0.5 * cos((a + 0.12 * sin(a * 3.0 + own) + 0.06 * sin(a * 7.0 + own * 2.3)) * lobes), 1.5); }
vec3 crown(float a, float v, float t, float own) { float rise = 1.0 - pow(1.0 - clamp(t / 0.30, 0.0, 1.0), 2.2), fall = smoothstep(0.36, 1.0, t), grown = smoothstep(0.05, 0.36, t), l = lobe(a, own), high = 0.95 * rise * (1.0 - fall) * (0.88 + 0.16 * sin(a * 2.0 + own)) * (1.0 + grown * (0.34 * l - 0.17)), r = 0.22 + 0.60 * (1.0 - exp(-t * 4.6)) + 0.22 * fall + v * v * (0.06 + 0.36 * grown) * (0.92 + 0.14 * l); return vec3(cos(a) * r, high * v, sin(a) * r); }`;
const MOST = 72, PEARLS = 460;
export class Crowns {
  constructor(set) {
    const net = (parts, most) => { const A = [], I = []; for (const [n, m, which] of parts) { const at = A.length / 3; for (let i = 0; i <= n; i += 1) for (let j = 0; j <= m; j += 1) { A.push(i / n, which === 2 ? 1 - (1 - j / m) ** 1.5 : j / m, which); if (i < n && j < m) { const q = at + i * (m + 1) + j; I.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); } } }
    const g = new THREE.InstancedBufferGeometry(), at = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I); for (const a of [at, how]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('spot', at); g.setAttribute('how', how); return { g, at, how, n: 0, most }; }; /* the rain's small ones, and fine ones for what feet do */ this.small = net([[14, 2, 0], [14, 2, 1], [5, 5, 2]], MOST); this.large = net([[84, 5, 0], [84, 4, 1]], 6); const { g } = this.small;
    const uniforms = {}; share({ uniforms }, ['rainHue', 'skyHue', 'sunHue', 'lightTo', 'sunHere']); const LOOK = `uniform vec3 rainHue, skyHue, sunHue, lightTo; uniform float sunHere; vec4 clearWater(vec3 n, vec3 see, float lip, float foam) { if (dot(n, see) < 0.0) n = -n; float turned = pow(1.0 - clamp(dot(n, see), 0.0, 1.0), 1.8), up = 0.5 + 0.5 * n.y; vec3 c = mix(rainHue * 0.42, rainHue * 1.10, up * 0.6 + 0.2); c = mix(c, rainHue * 1.7 + 0.10, clamp(turned * 0.8 + lip + foam, 0.0, 1.0)); float g = pow(max(0.0, dot(n, normalize(lightTo + see))), 40.0) * sunHere; c += sunHue * g * 0.8; return vec4(c, clamp(0.12 + 0.50 * turned + 0.65 * lip + 0.65 * foam + g, 0.0, 0.95)); }`;
    const how = { transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms }; this.mesh = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ ...how, vertexShader: `attribute vec4 spot, how; varying vec3 vN, vSee, vMore; ${CROWN}
void main() { lobes = how.w; float a = position.x * 6.2831853, v = position.y, t = how.x, own = how.z; vec3 p, n; float lip = 0.0, foam = 0.0, gone = 0.0;
  if (position.z < 0.5) { p = crown(a, v, t, own); vec3 along = crown(a + 0.02, v, t, own) - crown(a - 0.02, v, t, own), up = crown(a, min(1.0, v + 0.06), t, own) - crown(a, max(0.0, v - 0.06), t, own); n = normalize(cross(up, along) + vec3(0.0, 0.00001, 0.0)); lip = 0.06 * smoothstep(0.7, 1.0, v) + 0.08 * (lobe(a, own) - 0.3) * v; foam = 0.22 * smoothstep(0.24, 0.0, v); gone = smoothstep(0.55, 1.0, t); }
  else if (position.z < 1.5) { vec3 c = crown(a, 1.0, t, own), along = normalize(crown(a + 0.02, 1.0, t, own) - crown(a - 0.02, 1.0, t, own)), up = normalize(c - crown(a, 0.9, t, own) + vec3(0.0, 0.0001, 0.0)), side = normalize(cross(up, along)); up = cross(along, side); float q = v * 6.2831853, fat = (0.030 + 0.052 * lobe(a, own) * smoothstep(0.08, 0.3, t)) * smoothstep(0.0, 0.07, t) * (1.0 - 0.7 * smoothstep(0.6, 1.0, t)); n = side * cos(q) + up * sin(q); p = c + n * fat; lip = 0.02; gone = smoothstep(0.7, 1.0, t); }
  else { float s = clamp((t - 0.40) / 1.0, 0.0, 1.0), high = 1.25 * sin(3.14159 * pow(s, 0.82)), ball = sqrt(max(0.0, 1.0 - pow((v - 0.90) / 0.10, 2.0))), stem = 0.10 - 0.05 * smoothstep(0.0, 0.8, v) + 0.20 * pow(1.0 - v, 5.0), w = mix(stem, 0.135 * ball, smoothstep(0.76, 0.83, v)) * smoothstep(0.0, 0.1, s) * smoothstep(1.0, 0.86, s); p = vec3(cos(a) * w, high * v, sin(a) * w); n = normalize(vec3(cos(a), v > 0.8 ? (v - 0.90) / 0.09 : 0.12, sin(a))); foam = 0.3 * smoothstep(0.2, 0.0, v); lip = 0.05; gone = max(smoothstep(0.92, 1.0, s), step(s, 0.001)); }
  vec4 w = modelMatrix * vec4(p * how.y + spot.xyz, 1.0); vSee = cameraPosition - w.xyz; vN = normalize(mat3(modelMatrix) * n); vMore = vec3(lip, foam, gone); gl_Position = projectionMatrix * viewMatrix * w; if (gone > 0.995) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`, fragmentShader: `varying vec3 vN, vSee, vMore; ${LOOK}\nvoid main() { vec4 c = clearWater(normalize(vN), normalize(vSee), vMore.x, vMore.y); c.a *= 1.0 - vMore.z; if (c.a < 0.01) discard; gl_FragColor = c;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })));
    // The pearls: each a small card that faces the eye, painted as a ball of water: what is bright above stands below in it.
    const b = new THREE.InstancedBufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); b.setIndex([0, 1, 2, 0, 2, 3]); this.pearl = new THREE.InstancedBufferAttribute(new Float32Array(PEARLS * 4), 4); this.more = new THREE.InstancedBufferAttribute(new Float32Array(PEARLS * 2), 2); for (const a of [this.pearl, this.more]) a.setUsage(THREE.DynamicDrawUsage); b.setAttribute('spot', this.pearl); b.setAttribute('more', this.more);
    this.beads = quiet(new THREE.Mesh(b, new THREE.ShaderMaterial({ ...how, vertexShader: 'attribute vec4 spot; attribute vec2 more; varying vec2 at; varying float vSeen; void main() { at = position.xy; vSeen = more.y; vec4 p = modelViewMatrix * vec4(spot.xyz, 1.0); float s = spot.w * length(modelMatrix[0].xyz); p.xy += vec2(position.x * s, position.y * s * more.x); gl_Position = projectionMatrix * p; }', fragmentShader: `varying vec2 at; varying float vSeen; uniform vec3 rainHue, skyHue, sunHue; uniform float sunHere; void main() { float r = dot(at, at); if (r > 1.0) discard; float z = sqrt(1.0 - r), edge = pow(1.0 - z, 1.5); vec3 c = mix(rainHue * 1.45, rainHue * 0.62, smoothstep(-0.85, 0.35, at.y)); c = mix(c, rainHue * 0.62, 0.55 * edge * smoothstep(-0.6, 0.4, at.y)); float g = smoothstep(0.30, 0.10, length(at - vec2(-0.30, 0.38))); c += mix(rainHue * 1.2, sunHue * 0.9, sunHere) * g; gl_FragColor = vec4(c, clamp(0.42 + 0.36 * edge + g, 0.0, 1.0) * smoothstep(1.0, 0.82, r) * vSeen);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })));
    this.great = quiet(new THREE.Mesh(this.large.g, this.mesh.material)); for (const [m, order] of [[this.mesh, 5], [this.great, 5.1], [this.beads, 5.2]]) { m.renderOrder = order; m.frustumCulled = false; set.add(m); } this.k = 0;
  }
  begin() { this.small.n = this.large.n = this.k = 0; }
  /** A crown at a place, `t` 0 (it strikes) to 1.4 (all is over); `size`: how high, in the measure of the set. */
  crown(x, y, z, t, size, own = 0) { const s = size > 0.075 ? this.large : this.small; if (s.n >= s.most || t < 0 || t > 1.4) return; s.at.setXYZW(s.n, x, y, z, 0); s.how.setXYZW(s.n, t, size, own * 6.28, size > 0.075 ? 7 + Math.floor(own * 3) : 5); s.n += 1; }
  bead(x, y, z, r, long = 1, seen = 1) { if (this.k >= PEARLS) return; this.pearl.setXYZW(this.k, x, y, z, r); this.more.setXY(this.k, long, seen); this.k += 1; }
  /** One drop that strikes: crown and its few pearls. `s`: seconds since. `wet`: into water (else on earth or a roof: lower, no stem). */
  strike(x, y, z, s, size, seed, wet = true) {
    const t = s / (0.42 * Math.sqrt(size / 0.045)); if (t < 1.4 && (wet || t < 0.7)) this.crown(x, y, z, wet ? t : t * 1.25, size * (wet ? 1 : 0.55), some(seed, 3)); const many = wet ? 5 : 4; for (let q = 0; q < many; q += 1) { const a = (q + some(seed, 11 + q)) / many * TAU, out = mix(0.15, 0.42, some(seed, 21 + q)) * Math.sqrt(size / 0.045), up = mix(0.45, 0.95, some(seed, 31 + q)) * Math.sqrt(size / 0.045), e = s - 0.03, py = y + size * 0.5 + up * e - 4.9 * e * e; if (e < 0 || py < y) continue; this.bead(x + Math.cos(a) * (size * 0.5 + out * e), py, z + Math.sin(a) * (size * 0.5 + out * e), size * mix(0.07, 0.15, some(seed, 41 + q)), 1.1, 0.95); }
  }
  /** What feet do in a puddle: \`s\` seconds since; \`big\` 1 for two feet that jump, 0.4 for a stamp. No drop goes towards \`shy\` (across, ahead: where a face is behind) higher than a knee. */
  splash(x, y, z, s, big, seed = 1) {
    if (s < 0 || s > 1.6) return; const q = Math.sqrt(big); this.crown(x, y, z, s / (0.84 * q), 0.20 * big + 0.06, some(seed, 5)); this.crown(x + 0.03, y, z - 0.02, s / (0.62 * q) - 0.12, 0.12 * big + 0.045, some(seed, 6)); const many = Math.round(16 + 100 * big);
    for (let i = 0; i < many; i += 1) { const e = seed * 53 + i, a = some(e, 41) * TAU, t = s - 0.06 * some(e, 42); if (t <= 0) continue; const out = mix(0.25, 1.35, some(e, 43) ** 1.2) * q, up = mix(1.2, 3.1, some(e, 44) ** 1.2) * q * (Math.sin(a) > -0.2 ? 0.62 : 1), py = y + 0.02 + up * t - 4.9 * t * t; if (py < y) continue; this.bead(x + Math.cos(a) * (0.09 * q + out * t), py, z + Math.sin(a) * (0.08 * q + out * t) * 0.8, mix(0.0035, 0.0125, some(e, 45) ** 2.6) * (0.7 + 0.4 * q), 1 + 0.12 * Math.abs(up - 9.8 * t), 0.95); }
  }
  /** The drops of the rain on the water near the child. \`deep(x, z)\`: how deep it is there. */
  rain(clock, much, level, deep, box) { if (much < 0.01) return; NETS.forEach(([size], n) => { for (let j = Math.floor(box[2] / size); j <= box[3] / size; j += 1) for (let i = Math.floor(box[0] / size); i <= box[1] / size; i += 1) { const d = dropOf(n, i, j, clock, much); if (!d || d.age > 0.55 || deep(d.x, d.z) < 0.004 || d.big < 0.86) continue; /* the small ones make only a ring */ this.strike(d.x, level, d.z, d.age, (n ? 0.026 : 0.036) * d.big, d.seed); } }); }
  end() { for (const [m, s] of [[this.mesh, this.small], [this.great, this.large]]) { m.geometry.instanceCount = s.n; m.visible = s.n > 0; s.at.needsUpdate = s.how.needsUpdate = true; } this.beads.geometry.instanceCount = this.k; this.beads.visible = this.k > 0; for (const a of [this.pearl, this.more]) a.needsUpdate = true; }
  remove() { for (const m of [this.mesh, this.great, this.beads]) { m.geometry.dispose(); m.material.dispose(); } }
}
void clamp01;
