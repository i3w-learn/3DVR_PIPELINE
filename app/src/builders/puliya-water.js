/**
 * THE WATER of "The Greedy Dog" (puliya.js), and the true mirror picture on it.
 *
 * The stream is so clear that the sand is seen through it, and on it lies what stands above it. A real mirror
 * would need the whole scene drawn a second time for each eye. Here only what matters is drawn twice: the dog, his
 * bone, the bridge and the bird on it (`twin`). Each corner of such a thing is laid over the plane of the water in the shader, so
 * it stands where a mirror would show it, moves at the same moment, and bends where a ripple tilts the water. It is
 * drawn as if it lay just under the surface: banks, planks and stones hide it as they should, sand and fish do not.
 *
 * RIPPLES are a sum of the lesson's clock: a quiet breath everywhere, and rings from up to six touches or splashes
 * (`U.rings`: [across, ahead, how old, how strong]). The same sum bends the sand below, the sky on top and the mirror
 * picture; where a ring is steep the picture breaks into bands, and it heals by itself.
 *
 * Registers nothing.
 */
import { Corners } from './puliya-near.js';
import { U, mix, quiet, shape, smooth } from './puliya-stuff.js';

export const LEVEL = -0.145;
U.rings = { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -1, 0)) }; U.far = { value: null }; U.calm = { value: 1 }; /* the great splash: [across, ahead, how old, how strong] */ U.burst = { value: new THREE.Vector4(0, 0, -1, 0) };
const SHARED = { rings: U.rings, beat: U.beat, setAt: U.setAt, setSize: U.setSize, level: U.level, calm: U.calm, burst: U.burst };

/** How the water leans at a place of the set, across and ahead. */
export const RIPPLES = `
uniform vec4 rings[6]; uniform float beat; uniform vec3 setAt; uniform float setSize; uniform float level; uniform float calm; uniform vec4 burst;
// How the great splash throws the water about: it runs out from where it was, and grows calm again.
float torn(vec2 p) { return burst.z < 0.0 ? 0.0 : burst.w * exp(-burst.z / 1.15) * smoothstep(0.0, 0.35, 2.6 * burst.z - length(p - burst.xy)); }
vec2 lean(vec2 p) {
  float t = beat; vec2 s = vec2(0.0);
  // The breath of a slow stream: long soft waves that come down with it, a little livelier away from the bridge.
  float far = smoothstep(0.5, 2.6, abs(p.y));
  s += (0.007 + 0.02 * far) * vec2(cos(p.x * 5.1 + p.y * 2.3 - t * 0.9), cos(p.y * 6.3 - p.x * 1.7 - t * 1.25));
  s += (0.005 + 0.018 * far) * vec2(cos(p.x * 11.7 - p.y * 4.1 + t * 1.3 + 1.0), cos(p.y * 14.3 + p.x * 3.9 - t * 2.1 + 2.0));
  { float w = torn(p); s *= calm + 0.8 * w; if (w > 0.01) s += w * 0.0085 * vec2(cos(p.x * 27.0 + p.y * 9.0 - t * 6.0) + 0.6 * cos(p.x * 51.0 - p.y * 17.0 + t * 9.0), cos(p.y * 33.0 - p.x * 8.0 - t * 7.0) + 0.6 * cos(p.y * 58.0 + p.x * 21.0 + t * 8.0)); }
  for (int i = 0; i < 6; i++) { vec4 r = rings[i]; if (r.w <= 0.0 || r.z < 0.0) continue; vec2 d = p - r.xy; float q = length(d) + 0.0001, front = q - 0.52 * r.z, wide = 0.075 + 0.11 * r.z, k = exp(-(front * front) / (wide * wide)) * exp(-r.z * 0.95) * smoothstep(0.0, 0.12, r.z) * r.w; s += (d / q) * k * 0.5 * sin(front * (46.0 - 9.0 * min(r.z, 3.0))); }
  return s;
}
/** The same, but only its slow part: what a corner of a mirrored thing may follow without tearing it apart. */
vec2 leanSoft(vec2 p) {
  float t = beat; vec2 s = 0.8 * (calm + min(torn(p), 5.0)) * (0.008 * vec2(cos(p.x * 5.1 + p.y * 2.3 - t * 0.9), cos(p.y * 6.3 - p.x * 1.7 - t * 1.25)) + 0.006 * vec2(cos(p.x * 11.7 - p.y * 4.1 + t * 1.3 + 1.0), cos(p.y * 14.3 + p.x * 3.9 - t * 2.1 + 2.0)));
  for (int i = 0; i < 6; i++) { vec4 r = rings[i]; if (r.w <= 0.0 || r.z < 0.0) continue; vec2 d = p - r.xy; float q = length(d) + 0.06, front = q - 0.52 * r.z, wide = 0.16 + 0.12 * r.z, k = exp(-(front * front) / (wide * wide)) * exp(-r.z * 0.8) * smoothstep(0.0, 0.2, r.z) * r.w; s += (d / q) * k * 0.055 * sin(front * 15.0); }
  return s;
}
vec2 onSet(vec3 world) { return (world.xz - setAt.xz) / setSize; }`;

/** The far view as a picture of all directions (see puliya-sky.js): asked for by the sky itself and by the water that mirrors it. */
export const FARVIEW = `
uniform sampler2D farView; uniform float dusk;
vec3 farAt(vec3 d) { float a = atan(d.x, -d.z), e = asin(clamp(d.y, -1.0, 1.0)); /* before the child once, and once more behind */ vec2 at = vec2(clamp(fract(a / 3.1415926 + 0.5), 0.0005, 0.9995), clamp((e + 0.35) / 1.75, 0.002, 0.998)); vec3 c = textureLod(farView, at, 0.0).rgb;
  // In the evening: gold low down, brightest where the sun goes, and high up a clear blue violet.
  if (dusk > 0.001) { float up = smoothstep(0.02, 0.8, e), w = a + 0.75; vec3 q = c * mix(vec3(1.05, 0.71, 0.45), vec3(0.40, 0.42, 0.86), up) + vec3(0.06, 0.012, 0.02) * (1.0 - up); /* leaves stay green, only warmer and deeper */ q = mix(q, c * vec3(0.88, 0.76, 0.44) + vec3(0.03, 0.012, 0.0), 0.85 * smoothstep(0.42, 0.2, dot(c, vec3(0.3, 0.6, 0.1)))); q += vec3(0.62, 0.25, 0.05) * exp(-w * w / 0.75 - pow((e - 0.06) / 0.2, 2.0)); c = mix(c, q, dusk); } return c; }`;

/* ------------------------------------------------------------- the mirror -- */

/**
 * Makes `m` (a material of its own, not the one of the real thing) draw its mesh as the water shows it. `strong`: how much of the ground
 * below is covered by the picture. `flip`: the thing is closed, so only its far side of the triangles is drawn. `tint`: how much of the colour of the water lies on it (the hero: little, he is to be as clear as he himself, only cooler). `lift` 0 to 1: light that comes up from the water, so that a face seen from below does not go grey.
 */
export function mirrored(m, { strong = 0.86, flip = true, lift = 0, tint = 1 } = {}) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m); m.transparent = true; m.depthWrite = true; m.alphaToCoverage = false; if (flip) m.side = THREE.BackSide;
  m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r); for (const [k, u] of Object.entries(SHARED)) if (!s.uniforms[k]) s.uniforms[k] = u; s.uniforms.strong = m.userData.strong = { value: strong }; s.uniforms.lift = { value: lift }; s.uniforms.tint = { value: tint };
    // A thing that has a clock of its own by the same name keeps it.
    const own = /uniform float beat;/.test(s.vertexShader), head = own ? RIPPLES.replace('uniform float beat;', '') : RIPPLES, ownF = /uniform float beat;/.test(s.fragmentShader), headF = ownF ? RIPPLES.replace('uniform float beat;', '') : RIPPLES;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vUnder;`).replace('void main() {', `${head}\nvoid main() {`)
      .replace('#include <normal_vertex>', '#include <normal_vertex>\n#ifdef FLIP_SIDED\n  vNormal = -vNormal;\n#endif')
      .replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
  vec4 real = modelMatrix * mvPosition, under = real; under.y = 2.0 * level - real.y;
  { vec3 ray = under.xyz - cameraPosition; float k = clamp((level - cameraPosition.y) / min(ray.y, -0.0001), 0.0, 1.0), deep = length(ray) * (1.0 - k); vec3 at = cameraPosition + ray * k; vec2 l = leanSoft(onSet(at)); vec2 out_ = normalize(ray.xz + 0.0001);
    // A tilted mirror sends the look elsewhere: twice the tilt, more the farther the thing is.
    under.xz -= vec2(-out_.y, out_.x) * dot(l, vec2(-out_.y, out_.x)) * deep * 1.1; under.y += dot(l, out_) * deep * 1.25;
    vec3 near = at + (under.xyz - at) * 0.03; mvPosition = viewMatrix * under; gl_Position = projectionMatrix * mvPosition; vec4 q = projectionMatrix * viewMatrix * vec4(near, 1.0); gl_Position.z = q.z / q.w * gl_Position.w; vUnder = under.xyz; }`)
      // Light and shine as the mirrored eye sees them.
      .replace('vViewPosition = - mvPosition.xyz;', 'vViewPosition = (viewMatrix * vec4(vec3(cameraPosition.x, 2.0 * level - cameraPosition.y, cameraPosition.z) - real.xyz, 0.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vUnder; uniform float strong; uniform float lift; uniform float tint;').replace('void main() {', `${headF}\nvoid main() {`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
  { if (vUnder.y > level || gl_FragColor.a < 0.45) discard; vec3 ray = vUnder - cameraPosition; float k = (level - cameraPosition.y) / min(ray.y, -0.0001); vec3 at = cameraPosition + ray * k; vec2 l = lean(onSet(at)), o = normalize(ray.xz + 0.0001); float steep = dot(l, o), across = dot(l, vec2(-o.y, o.x));
    // Where a wave leans towards us we look into the water, where it leans away the sky lies on it: the picture is cut into bands.
    float broken = smoothstep(0.07, 0.17, abs(steep) + 0.5 * abs(across)), deep = clamp((level - vUnder.y) / setSize, 0.0, 1.2);
    { vec3 c = gl_FragColor.rgb; float g = max(c.r, max(c.g, c.b)), up = pow(max(g, 0.0001), 1.0 - lift); c *= up / max(g, 0.0001); float grey = dot(c, vec3(0.3333)); c = mix(vec3(grey), c, 1.0 + 0.35 * lift) * mix(vec3(1.0), vec3(1.04, 1.0, 0.95), lift); gl_FragColor.rgb = clamp(c, 0.0, 1.0); }
    gl_FragColor.rgb = mix(gl_FragColor.rgb * mix(vec3(0.86, 0.93, 0.97), vec3(1.0), tint), vec3(0.24, 0.43, 0.47), (0.13 + 0.1 * deep) * (1.0 - 0.5 * lift) * tint) * (0.94 + 1.6 * steep); gl_FragColor.a = strong * (1.0 - 0.86 * broken); }`);
  };
  m.customProgramCacheKey = () => `${key?.() ?? ''}|mirror${flip ? 1 : 0}`; return m;
}
/** The mirror picture of a mesh: a second mesh that hangs on it. `stuff`: a material like its own, made for the mirror. */
export function twin(mesh, stuff, more = {}) {
  const m = mirrored(stuff, more), geometry = more.geometry ?? mesh.geometry; let t; if (mesh.isSkinnedMesh) { t = new THREE.SkinnedMesh(geometry, m); t.bind(mesh.skeleton, mesh.bindMatrix); } else if (mesh.isInstancedMesh) { t = new THREE.InstancedMesh(geometry, m, mesh.count); t.instanceMatrix = mesh.instanceMatrix; if (mesh.instanceColor) t.instanceColor = mesh.instanceColor; } else t = new THREE.Mesh(geometry, m);
  t.frustumCulled = false; t.renderOrder = 3; t.userData.full = more.strong ?? 0.86; quiet(t, true, false); mesh.add(t); return t;
}
/** How much of a mirror picture is there, 0 to 1: it comes when its thing is over the water (the bank has no picture of its own that could hide it). */
export function shown(t, k) { t.visible = k > 0.01; const s = t.material.userData.strong; if (s) s.value = t.userData.full * k; }

/* ---------------------------------------------------------- under the water -- */

/** For whatever can lie under the water (the bed, stones, fish, the bone): the deeper, the more it takes the colour of the water; light plays over it; the ripples above bend it. Put `WET` where the colour is known: it changes `c` (linear), given `vWorld`. */
export const WETHEAD = `varying vec3 vWorld; uniform float dusk;
float net(vec2 p, float t) { vec2 q = p; float c = 0.0; for (int i = 0; i < 3; i++) { float n = float(i); q += vec2(sin(q.y * 1.9 + t * (0.7 + 0.2 * n) + n), cos(q.x * 2.1 - t * (0.6 + 0.15 * n) + 2.0 * n)) * 0.55; c += 1.0 / (0.35 + abs(sin(q.x * 1.3 + q.y * 0.9) * 3.2)); } return c / 3.0; }`;
export const WET = `{ float under = (level - vWorld.y) / setSize; if (under > 0.0) { vec3 look = normalize(vWorld - cameraPosition); float way = under / max(0.22, -look.y); 
    vec3 left = exp(-way * vec3(1.75, 0.52, 0.50)); float play = min(net(vWorld.xz / setSize * 5.2, beat * 0.9), 1.7); c *= mix(0.74, 0.86, dusk) + 0.34 * (play - 0.75) * smoothstep(0.0, 0.1, under) * exp(-under * 2.0) * (1.0 - 0.6 * dusk); c *= mix(0.6, 1.0, smoothstep(0.0, 0.07, under)); c = c * left + mix(vec3(0.006, 0.088, 0.102), vec3(0.030, 0.056, 0.066), dusk) * (1.0 - left); }
  else c *= mix(0.55, 1.0, smoothstep(0.0, 0.05, -under)); }`;

/* ------------------------------------------------------------- the surface -- */

/** `edge(x, z)`: how deep the water is there (negative: dry land). The net of the surface covers `box` [[x, z], [x, z]]. */
export class Water {
  constructor(set, edge, { box = [[-3.4, -9.5], [3.4, 2.2]], nx = 34, nz = 40, back = [2.6, 3.2, 4, 5, 6.2, 7.6] } = {}) {
    const [[x0, z0], [x1, z1]] = box, row = (j) => (j <= nz ? mix(z0, z1, j / nz) : back[j - nz - 1]), P = [], D = [], I = [], ids = new Map(), at = (i, j) => { const k = j * (nx + 1) + i; if (ids.has(k)) return ids.get(k); const x = mix(x0, x1, i / nx), z = row(j), n = P.length / 3; P.push(x, LEVEL, z); D.push(edge(x, z)); ids.set(k, n); return n; };
    for (let j = 0; j < nz + back.length; j += 1) for (let i = 0; i < nx; i += 1) { const xs = [i, i + 1].map((a) => mix(x0, x1, a / nx)), zs = [j, j + 1].map(row); if (Math.max(edge(xs[0], zs[0]), edge(xs[1], zs[0]), edge(xs[0], zs[1]), edge(xs[1], zs[1])) < -0.02) continue; const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); I.push(a, c, b, b, c, d); }
    const g = shape(P, new Array(P.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), I, { deep: [D, 1] }), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: { ...SHARED, farView: U.far, dusk: U.dusk, sunTo: U.sunTo },
      vertexShader: 'attribute float deep; varying float vDeep; varying vec3 vAt; void main() { vDeep = deep; vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `${RIPPLES}\n${FARVIEW}\nuniform vec3 sunTo; varying float vDeep; varying vec3 vAt;
void main() {
  vec2 p = onSet(vAt), l = lean(p); vec3 see = normalize(vAt - cameraPosition), n = normalize(vec3(-l.x, 1.0, -l.y)); float d = length(vAt - cameraPosition) / setSize;
  // The farther away, the less a single small wave is seen: only its light.
  n = normalize(mix(n, vec3(0.0, 1.0, 0.0), 0.75 * smoothstep(2.0, 7.0, d))); vec3 r = reflect(see, n); r.y = abs(r.y);
  float face = clamp(-dot(see, n), 0.0, 1.0), much = 0.05 + 0.95 * pow(1.0 - face, 3.6); vec3 sky = farAt(r) * mix(vec3(0.66, 0.83, 0.96), vec3(0.95, 0.9, 0.88), dusk); much = clamp(much, 0.0, 0.93);
  // The rim: a thin bright line where water meets the land, and a soft wet edge.
  float shore = smoothstep(-0.004, 0.012, vDeep), thin = clamp(fwidth(vDeep) * 1.6, 0.0012, 0.008), rim = smoothstep(0.0, thin, vDeep) * (1.0 - smoothstep(thin * 1.6, thin * 3.2, vDeep + 0.0015 * sin(p.y * 27.0 + p.x * 19.0 - beat)));
  vec3 c = sky * much; float a = much; c = mix(c, vec3(0.86, 0.84, 0.76), rim * 0.42); a = max(a, rim * 0.42);
  // The sun on the small waves.
  float glint = pow(max(0.0, dot(normalize(reflect(see, normalize(vec3(-l.x * 1.6, 1.0, -l.y * 1.6)))), sunTo)), 420.0); c += vec3(1.0, 0.9, 0.7) * glint * 1.2; 
  // The crests of a ring catch the sky.
  float crest = smoothstep(0.05, 0.22, dot(l, -normalize(see.xz))); c += sky * crest * 0.35; a = clamp(a + crest * 0.3, 0.0, 1.0);
  gl_FragColor = vec4(c, a) * shore * (1.0 - smoothstep(4.6, 7.4, p.y)); /* behind the child it loses itself in the valley */
  #include <colorspace_fragment>
}` });
    m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; const mesh = this.mesh = quiet(new THREE.Mesh(g, m)); mesh.renderOrder = 2; mesh.frustumCulled = false; set.add(mesh); this.way = new Corners(g);
  }
  lay(on) { this.way.lay(on); }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
/** The rings of this moment. `list`: [across, ahead, how many seconds old, how strong]; the six youngest count. */
export function setRings(list) { const now = list.filter(([, , age]) => age >= 0 && age < 6).sort((a, b) => a[2] - b[2]).slice(0, 6), r = U.rings.value; for (let i = 0; i < 6; i += 1) { const e = now[i]; if (e) r[i].set(e[0], e[1], e[2], e[3] * (1 - smooth((e[2] - 4.4) / 1.6))); else r[i].set(0, 0, -1, 0); } }
