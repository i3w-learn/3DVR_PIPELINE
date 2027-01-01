/**
 * Far away: the hot sky with its white sun, fields that swim in the heat, a row of palms,
 * a mud hut, bushes; and the thorny tree without a leaf that stands in the middle distance.
 *
 * THE HEAT. Air over hot ground bends the light. What stands far off is moved a little to and fro
 * by its height over the ground (`SWIM`), most just above it and nothing higher up, and a pale
 * shine lies on the fields as if there were water. It is only out there: nothing near him moves.
 *
 * Registers nothing.
 */
import { place } from './terrain.js';
import { KIND } from './dopahar-yard.js';
import { Heap, SUNWARD, TAU, U, V, mix, pipe, quiet, sheet, smooth, some } from './dopahar-stuff.js';

/** Where the sun is seen: over the right half of the picture. */
export const SUN = V(0.74, 0.625, -1).normalize();
const SWIM = `{ float up_ = max(0.0, transformed.y), far_ = clamp((-transformed.z - 7.0) / 22.0, 0.0, 1.0); transformed.x += far_ * heat * exp(-up_ * 0.5) * 0.09 * (sin(up_ * 5.0 - beat * 4.1 + transformed.x * 0.7) + 0.6 * sin(up_ * 9.0 - beat * 6.3)); }`;

/** The sky. `swell`: the sun grows, 0 to 1; `cloud`: the first cloud comes; `gold`: evening. */
export function sky() {
  const u = { spots: U.spots, sun: { value: SUN.clone() }, swell: { value: 0 }, cloud: { value: 0 }, gold: { value: 0 }, beat: U.beat, air: U.air };
  const mesh = quiet(new THREE.Mesh(new THREE.SphereGeometry(75, 28, 20), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `precision highp float; varying vec3 vAt; uniform sampler2D spots; uniform vec3 sun; uniform vec3 air; uniform float swell; uniform float cloud; uniform float gold; uniform float beat;
vec3 hex(float r, float g, float b) { return pow(vec3(r, g, b) / 255.0, vec3(2.2)); }
void main() { vec3 d = normalize(vAt); float h = max(d.y, 0.0), k = smoothstep(0.0, 0.62, pow(h, 0.72));
  vec3 c = mix(mix(hex(244.0, 230.0, 204.0), hex(176.0, 212.0, 232.0), smoothstep(0.0, 0.34, k)), hex(88.0, 156.0, 208.0), smoothstep(0.25, 1.0, k)); vec3 eve = mix(mix(hex(255.0, 206.0, 122.0), hex(252.0, 178.0, 128.0), smoothstep(0.0, 0.40, k)), hex(172.0, 146.0, 190.0), smoothstep(0.32, 1.0, k)); c = mix(c, eve, gold);
  // Thin high streaks, and later one good cloud.
  vec2 p = d.xz / (d.y + 0.3); vec4 a = texture2D(spots, p * vec2(0.10, 0.26) + vec2(beat * 0.0006, 0.1)), b = texture2D(spots, p * vec2(0.34, 0.7) + 0.4 + beat * 0.0009); float streak = smoothstep(0.52, 0.86, a.r * 0.75 + b.g * 0.36) * smoothstep(0.04, 0.2, h) ; c = mix(c, vec3(0.97, 0.965, 0.94), streak * 0.5);
  if (cloud > 0.0 && d.z < 0.0) { // One good cloud: heaps side by side, flat below, soft at the edges.
    vec2 q = d.xy / -d.z - vec2(0.24 + 0.75 * (1.0 - cloud) + beat * 0.0005, 0.52); vec4 n1 = texture2D(spots, q * 1.3 + 0.2), n2 = texture2D(spots, q * 3.6 + 0.6); float s = 0.115 - length((q - vec2(-0.02, 0.055)) * vec2(0.86, 1.0)); s = max(s, 0.085 - length((q - vec2(-0.16, 0.02)) * vec2(0.8, 1.0))); s = max(s, 0.09 - length((q - vec2(0.14, 0.03)) * vec2(0.8, 1.0))); s = max(s, 0.055 - length((q - vec2(-0.29, -0.005)) * vec2(0.6, 1.0))); s = max(s, 0.055 - length((q - vec2(0.27, 0.0)) * vec2(0.6, 1.0))); s = max(s, 0.034 - length(q * vec2(0.11, 1.0) - vec2(0.0, -0.035)));
    float e_ = s + 0.075 * (n1.g - 0.5) + 0.03 * (n2.r - 0.5), body = smoothstep(-0.012, 0.045, e_) * smoothstep(-0.085, -0.035, q.y + 0.02 * (n1.b - 0.5)) * smoothstep(0.0, 0.5, cloud), lit = smoothstep(-0.06, 0.12, q.y + 0.10 * (n1.r - 0.5) + 0.35 * e_); vec3 white = mix(mix(hex(186.0, 208.0, 228.0), hex(255.0, 253.0, 248.0), lit), mix(hex(214.0, 150.0, 158.0), hex(255.0, 226.0, 170.0), lit), gold); c = mix(c, white, 0.94 * body); }
  // The sun: a white round, a wide light about it that beats when it is hottest.
  float dot_ = dot(d, sun), ang = acos(clamp(dot_, -1.0, 1.0)), beat_ = 1.0 + swell * (0.10 * sin(beat * 3.0) + 0.05 * sin(beat * 5.3)), size = 0.050 * (1.0 + 0.55 * swell) * beat_; vec3 side = normalize(cross(sun, vec3(0.0, 1.0, 0.0))), up = cross(side, sun); float turn = atan(dot(d, up), dot(d, side)); float rays = 0.5 + 0.5 * sin(turn * 14.0 + beat * 0.25) * sin(turn * 9.0 - beat * 0.17 + 1.0);
  float disk = smoothstep(size, size * 0.86, ang), ring = exp(-max(0.0, ang - size) * 15.0 / (1.0 + swell)), wide = exp(-ang * 3.4); vec3 glow = mix(vec3(1.0, 0.93, 0.70), vec3(1.0, 0.80, 0.48), gold);
  c += glow * (wide * (0.34 + 0.16 * swell) + ring * (0.55 + 0.25 * swell) * (0.82 + 0.30 * rays * (0.4 + 0.6 * swell))); c = mix(c, vec3(1.0, 0.99, 0.94), disk); c = mix(c, vec3(1.0, 0.965, 0.80), 0.5 * smoothstep(size * 1.5, size, ang) * (1.0 - disk));
  gl_FragColor = vec4(min(c, 1.0), 1.0);
  #include <colorspace_fragment>
}` })));
  mesh.renderOrder = -20; mesh.frustumCulled = false; mesh.position.y = 1.2; return { mesh, u };
}

/** A tree that has lost every leaf: each limb gives two or three thinner ones, bent and reaching up. */
function bare(heap, x, z, tall, seed, most = 4) {
  let k = seed * 100, count = 0; const limb = (from, dir, long, r, deep) => { const pts = [[from.x, from.y, from.z, r]], p = from.clone(), d = dir.clone(); const n = deep > 2 ? 2 : deep ? 3 : 4; for (let i = 1; i <= n; i += 1) { k += 1; d.add(V(some(k, 1) - 0.5, some(k, 2) * 0.5 - 0.1, some(k, 3) - 0.5).multiplyScalar(0.5)).normalize(); p.addScaledVector(d, long / n); pts.push([p.x, p.y, p.z, r * mix(1, 0.6, i / n)]); }
    heap.add(pipe(pts, deep > 2 ? 3 : deep > 1 ? 4 : 7), KIND.dead, { seed: some(k, 4) }); count += 1; if (deep >= most || r < 0.008) return; const many = deep === 0 ? 4 : 3; for (let i = 0; i < many; i += 1) { k += 1; const out = d.clone().add(V(Math.cos((i / many) * TAU + k), 0.25 + 0.3 * some(k, 5), Math.sin((i / many) * TAU + k)).multiplyScalar(0.85)).normalize(), a = i === many - 1 ? pts[pts.length - 1] : pts[pts.length - 1 - (i % 2)]; limb(V(a[0], a[1], a[2]), out, long * mix(0.55, 0.75, some(k, 6)), a[3] * 0.72, deep + 1); } };
  limb(V(x, -0.05, z), V(-0.12, 1, 0.05).normalize(), tall * 0.34, tall * 0.036, 0); return count;
}
export const thorn = (heap) => bare(heap, 8.3, -9.2, 4.6, 3);
/** Its long hard shadow on the ground, only of the trunk: thin lines on the ground look like cracks (it stands outside the place where real shadows are drawn). */
export function thornShadow() { const h = new Heap(); bare(h, 8.3, -9.2, 4.6, 3, 0); const p = h.p, s = SUNWARD; for (let i = 0; i < p.length; i += 3) { const y = Math.max(0, p[i + 1]); p[i] -= (s.x / s.y) * y; p[i + 2] -= (s.z / s.y) * y; p[i + 1] = 0.035; } const m = new THREE.MeshBasicMaterial({ color: '#5a3418', transparent: true, opacity: 0.36, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp }); const mesh = h.mesh(m, { casts: false, takes: false }); mesh.renderOrder = 1; return mesh; }

/** Palms, bushes, the hut: one mesh, painted by the corner. */
export function distance() {
  const at = [], paint = [], leaf = [], index = [], c = new THREE.Color(), put = (g, color, kind, tone = () => 1) => { const p = g.getAttribute('position'), t = g.getAttribute('uv'), first = at.length / 3; for (let i = 0; i < p.count; i += 1) { at.push(p.getX(i), p.getY(i), p.getZ(i)); c.set(color).multiplyScalar(tone(t.getX(i), t.getY(i))); paint.push(c.r, c.g, c.b); leaf.push(kind, t.getX(i), t.getY(i)); } for (let i = 0; i < g.index.count; i += 1) index.push(first + g.index.getX(i)); g.dispose(); };
  const palm = (x, z, h, k) => { const lean = (some(k, 1) - 0.5) * 0.9, top = V(x + lean, h, z); put(pipe([[x, -0.1, z, 0.2], [x + lean * 0.2, h * 0.35, z, 0.13], [x + lean * 0.55, h * 0.7, z, 0.115], [top.x, h, z, 0.13]], 6), '#8f7552', 0); const n = 13; for (let i = 0; i < n; i += 1) { const a = (i / n) * TAU + k, up = mix(0.95, -0.25, some(k * 13 + i, 2)), long = mix(1.9, 2.6, some(k + i, 3)); put(sheet(4, 2, (u, v) => { const r = long * (u * Math.cos(up * 0.5) + 0.02), y = long * (Math.sin(up) * u - 0.62 * u * u), w = (v - 0.5) * 0.95 * Math.sin(Math.PI * Math.min(1, 0.08 + u * 0.92)) ** 0.7; return [top.x + Math.cos(a) * r - Math.sin(a) * w, top.y + y - Math.abs(w) * 0.42, top.z + Math.sin(a) * r + Math.cos(a) * w]; }), i % 3 ? '#6f8648' : '#8a8d4c', 1, (u) => 0.75 + 0.45 * u); } };
  for (const [x, z, h] of [[-25, -46, 6.2], [-22.6, -49, 7.4], [-20.8, -45, 5.4], [-6.5, -52, 7.0], [-3.6, -50, 5.8], [15, -47, 7.0], [17.4, -50, 6.0], [31, -44, 6.6], [36, -46, 7.4], [47, -48, 6.4]]) palm(x, z, h, x * 1.7 + z);
  // Bushes along the far edge of the fields, two rows, the nearer one a little darker.
  for (const [z, high, color, k] of [[-56, 2.3, '#93a07c', 1], [-43, 1.5, '#85935f', 7]]) put(sheet(112, 2, (u, v) => { const x = mix(-78, 90, u), t = high * (0.35 + 0.75 * Math.abs(Math.sin(x * 0.19 + k)) * (0.5 + 0.5 * Math.sin(x * 0.73 + k * 2)) + 0.22 * Math.sin(x * 2.1 + k) * Math.sin(x * 1.3)); return [x, Math.max(0.12, t) * v - 0.05, z + 0.6 * Math.sin(x * 0.8)]; }), color, 2, (u, v) => 0.7 + 0.42 * v);
  // A mud hut with a thatched roof, far to the left.
  const hut = (x, z, s) => { put(sheet(1, 16, (u, v) => { const a = v * TAU; return [x + Math.cos(a) * 1.7 * s, u * 1.7 * s, z + Math.sin(a) * 1.5 * s]; }), '#cf9a64', 0, (u) => 0.8 + 0.25 * u); put(sheet(5, 16, (u, v) => { const a = v * TAU, r = mix(2.35, 0.05, u) * s; return [x + Math.cos(a) * r, (1.45 + 1.7 * u ** 0.85) * s, z + Math.sin(a) * r * 0.9]; }), '#b28e58', 3); put(sheet(1, 1, (u, v) => [x + (v - 0.5) * 0.7 * s + 0.35 * s, u * 1.25 * s, z + 1.49 * s]), '#4d3626', 0); }; hut(-15.5, -31, 1); hut(-19, -33, 0.85); hut(24, -40, 0.9);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); g.setAttribute('leaf', new THREE.Float32BufferAttribute(leaf, 3)); g.setIndex(index); g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.alphaToCoverage = true;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { spots: U.spots, air: U.air, hour: U.hour, heat: U.heat, beat: U.beat }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 leaf; varying vec3 vLeaf; varying vec3 vSet; uniform float heat; uniform float beat;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvLeaf = leaf; vSet = position; ${SWIM}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLeaf; varying vec3 vSet; uniform sampler2D spots; uniform vec3 air; uniform float hour;').replace('#include <color_fragment>', `#include <color_fragment>
int kind = int(vLeaf.x + 0.5); float a_ = 1.0; vec4 s1 = texture2D(spots, vSet.xy * 0.11), s2 = texture2D(spots, vSet.xy * 0.37 + 0.3); if (kind == 1) { float comb = abs(fract(vLeaf.y * 15.0 - abs(vLeaf.z - 0.5) * 2.2) - 0.5) * 2.0, w = abs(vLeaf.z - 0.5) * 2.0; a_ = smoothstep(0.28 + 0.5 * w, 0.18 + 0.5 * w, 1.0 - comb); a_ = max(a_, smoothstep(0.10, 0.06, w)); } else if (kind == 2) { a_ = smoothstep(vLeaf.z - 0.05, vLeaf.z + 0.02, 0.62 + 0.55 * s2.g - 0.1); diffuseColor.rgb *= 0.7 + 0.6 * s2.b; } else if (kind == 3) diffuseColor.rgb *= 0.8 + 0.3 * sin(vLeaf.z * 260.0); diffuseColor.a *= a_; if (diffuseColor.a < 0.35) discard;`)
      .replace('#include <opaque_fragment>', `{ float far_ = length(vViewPosition), thick = 1.0 - exp(-max(0.0, far_ - 5.0) * 0.0125); outgoingLight = mix(outgoingLight, air * (1.0 - 0.25 * hour), thick); }\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'dopahar-distance'; m.userData.leafFinished = true;
  const mesh = quiet(new THREE.Mesh(g, m)); mesh.frustumCulled = false; mesh.userData.triangles = index.length / 3; return mesh;
}

/** The shine on hot fields that looks like water, and bands of bent air over them. */
export function shimmer() {
  const g = new THREE.PlaneGeometry(90, 1.5, 60, 1).translate(4, 0.62, -30), m = new THREE.ShaderMaterial({ uniforms: { spots: U.spots, beat: U.beat, heat: U.heat }, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D spots; uniform float beat; uniform float heat; void main() { float a = texture2D(spots, vec2(vUv.x * 3.0, vUv.y * 0.9 - beat * 0.05)).g, b = texture2D(spots, vec2(vUv.x * 5.0 + 0.3, vUv.y * 1.6 - beat * 0.09)).b, low = smoothstep(0.0, 0.10, vUv.y) * smoothstep(0.55, 0.12, vUv.y), pool = smoothstep(0.42, 0.66, texture2D(spots, vec2(vUv.x * 1.7 + 0.2, 0.31)).r); float v = low * (0.12 + 0.75 * pool * smoothstep(0.35, 0.7, a * 0.6 + b * 0.5)); gl_FragColor = vec4(vec3(0.93, 0.95, 0.93), v * 0.75 * heat);
  #include <colorspace_fragment>
}` }); const mesh = quiet(new THREE.Mesh(g, m)); mesh.renderOrder = 1; mesh.frustumCulled = false; return mesh;
}
void place; void smooth;
