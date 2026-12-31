/**
 * The sky over the farm yard, the hours of its day, and the trees.
 *
 * HOURS. One row of numbers for each hour of the story: where the sun stands and what colour its
 * light has, the light of the sky, the haze, the clouds, the warm edge from behind. The whole yard
 * takes its light from here, so that one light tells one hour.
 * The sky itself is the dome of manghar-sky.js.
 *
 * TREES. The shisham on the terrace has a trunk, boughs that grow out of it, and heaps of leaves
 * (photographs from "Mang Tree-01" by ASMA3D, CC-BY, as in the other lessons); it throws a real shade
 * and moves in the wind. The trees behind the great field are one long picture (textures/
 * fasal_door.webp, painted by tools/build/fasal-pictures.js), for they stand in the haze of the plain.
 *
 * Registers nothing.
 */
import { groundMap } from '../scene/ground-material.js';
import { dome } from './manghar-sky.js';
import { seeded } from './random.js';
import { SEAT, SOLID, TAU, U, V, clamp01, deck, land, mix, quiet, sheet, smooth } from './fasal-stuff.js';

/** high: how high the sun is for the sky, from: where its light comes from; power, fill: how strong sun and sky are; glow: gold along the horizon; edge: the light from behind. */
export const HOURS = {
  dawn: { high: 0.2, round: -1.25, from: [-5.6, 3.1, 2.1], sun: '#ffd49a', power: 2.35, sky: '#b9cdf6', ground: '#c08a5a', fill: 0.54, air: '#fff0d6', cover: 0.5, dark: 0.02, glow: 0.1, rim: '#ffe0ac', edge: 1.35, wind: 0.22 },
  noon: { high: 0.5, round: -1.1, from: [-3.6, 5.6, 2.6], sun: '#fff0d4', power: 2.4, sky: '#c2d8f8', ground: '#b8946a', fill: 0.6, air: '#eaf3fb', cover: 0.54, dark: 0.0, glow: 0, rim: '#fff0d0', edge: 1.15, wind: 0.34 },
  /** High summer, and the sun going down behind her wheat: it comes from behind, so the ears shine. */
  high: { high: 0.95, round: -0.7, from: [-2.6, 7.2, -1.2], sun: '#fff2d2', power: 2.7, sky: '#c4dcff', ground: '#d8b48a', fill: 1.0, air: '#eef4fb', cover: 0.66, dark: 0.0, glow: 0, rim: '#fff2cc', edge: 1.5, wind: 0.5 },
  glow: { high: 0.3, round: -0.62, from: [-3.3, 5.0, -4.6], sun: '#ffcf86', power: 3.0, sky: '#d4d4f0', ground: '#e8b27c', fill: 1.12, air: '#ffe2ae', cover: 0.4, dark: 0.02, glow: 0.4, rim: '#ffd890', edge: 2.0, wind: 0.46 },
  gold: { high: 0.24, round: -0.9, from: [-4.2, 4.9, -1.5], sun: '#ffcf8c', power: 2.8, sky: '#cdd4f2', ground: '#dcaa74', fill: 1.0, air: '#ffe3b4', cover: 0.36, dark: 0.04, glow: 0.35, rim: '#ffcf86', edge: 1.7, wind: 0.42 },
  warm: { high: 0.3, round: -1.2, from: [-4.6, 5.0, 2.8], sun: '#ffdf9f', power: 2.45, sky: '#c0d2f2', ground: '#cf9e66', fill: 0.66, air: '#fff0d0', cover: 0.3, dark: 0.0, glow: 0.12, rim: '#ffe0a4', edge: 1.4, wind: 0.2 },
  evening: { high: 0.045, round: -0.62, from: [-5.4, 3.4, 2.4], sun: '#ffc48c', power: 1.75, sky: '#a9b2e6', ground: '#a98a86', fill: 0.86, air: '#f3c4a4', cover: 0.44, dark: 0.12, glow: 0.8, rim: '#ffb070', edge: 1.5, wind: 0.16 },
  night: { high: -0.12, round: -1.6, from: [-4.4, 5.2, 2.6], sun: '#a9bcff', power: 1.0, sky: '#7484cc', ground: '#5e5470', fill: 0.62, air: '#46508a', cover: 0.24, dark: 0.3, glow: 0, rim: '#a6b4ff', edge: 1.0, wind: 0.12 },
};
HOURS.morning = { ...HOURS.dawn, cover: 0.44, glow: 0.16 };
const PAINTS = ['sun', 'sky', 'ground', 'air', 'rim'], READY = Object.fromEntries(Object.entries(HOURS).map(([k, h]) => [k, { ...h, ...Object.fromEntries(PAINTS.map((p) => [p, new THREE.Color(h[p])])) }])), NOW = Object.fromEntries(PAINTS.map((p) => [p, new THREE.Color()]));
/** The hour between two others. */
export function between(from, to, k) { const a = READY[from], b = READY[to]; for (const key of Object.keys(a)) if (PAINTS.includes(key)) NOW[key].copy(a[key]).lerp(b[key], k); else NOW[key] = Array.isArray(a[key]) ? a[key].map((v, i) => mix(v, b[key][i], k)) : mix(a[key], b[key], k); return NOW; }

/* ----------------------------------------------------------------- trees -- */

class Wood {
  at = []; normal = []; paint = []; uv = []; index = [];
  limb(points, r0, r1, across, steps, flare = 0, dark = 3.2) {
    const line = new THREE.CatmullRomCurve3(points), long = line.getLength(), side = V(), up = V(), t = V(), p = V(), q = V(), n = V(), first = this.at.length / 3, round = Math.max(1, Math.round(r0 * 5));
    for (let i = 0; i <= steps; i += 1) { const k = i / steps; line.getPoint(k, p); line.getTangent(k, t); side.set(0.31, 0.1, 0.94).cross(t).normalize(); up.crossVectors(t, side); for (let j = 0; j <= across; j += 1) { const a = (j / across) * TAU, r = mix(r0, r1, k ** 0.8) * (1 + 0.09 * Math.sin(a * 3 + i * 0.9) + 0.05 * Math.sin(a * 5 - i * 1.7)) + flare * (1 - k) ** 6 * (0.7 + 0.5 * Math.cos(a * 4 + 0.6)); n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); q.copy(p).addScaledVector(n, r); const tone = mix(1.05, 0.55, smooth((q.y - dark) / 1.4)); this.at.push(q.x, q.y, q.z); this.normal.push(n.x, n.y, n.z); this.paint.push(tone, tone, tone); this.uv.push((j / across) * round, (k * long) / 1.3); } }
    for (let i = 0; i < steps; i += 1) for (let j = 0; j < across; j += 1) { const a = first + i * (across + 1) + j, b = a + across + 1; this.index.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  done() { const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', this.at, 3], ['normal', this.normal, 3], ['color', this.paint, 3], ['uv', this.uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); g.setIndex(this.index); return g; }
}
const SHADY = new THREE.Color(0.36, 0.42, 0.24), SUNNY = new THREE.Color(0.94, 0.94, 0.5), YOUNG = new THREE.Color(1.16, 1.0, 0.5), SUN = V(-0.62, 0.66, 0.42).normalize(), ENDS = [[0, 0.5], [0.5, 0.5], [0, 0]];
/** The leaves of some heaps [centre, radius]: photographed branch ends that look this way, dark below and within. */
function foliage(heaps, { thick, card, seed, middle }) {
  const at = [], normal = [], paint = [], uv = [], stir = [], index = [], random = seeded(seed), out = V(), whole = V(), p = V(), q = V(), one = V(), two = V(), face = V(), c = new THREE.Color();
  const tint = (centre, r, bright, own, young) => { out.copy(q).sub(centre).divideScalar(r); out.y /= 0.82; const deep = clamp01((out.length() - 0.35) / 0.75); out.normalize(); whole.copy(q).sub(middle).normalize().multiplyScalar(0.5).addScaledVector(out, 0.65).normalize(); c.copy(SHADY).lerp(SUNNY, clamp01(0.16 + 0.86 * whole.dot(SUN) + own)); if (young) c.lerp(YOUNG, 0.5); c.multiplyScalar(bright * (0.42 + 0.68 * clamp01((out.y + 0.75) / 1.35)) * (0.5 + 0.56 * deep)); };
  for (const [centre, r] of heaps) for (const [many, near, far, bright, big] of [[Math.round(thick * r * r * 0.45 + 3), 0.25, 0.55, 0.36, 1.2], [Math.round(thick * r * r + 5), 0.66, 1.16, 1, 1]]) for (let i = 0; i < many; i += 1) {
    const v = 1 - (2 * (i + 0.5)) / many, a = i * 2.399963 + random() * 0.8, s = Math.sqrt(1 - v * v); out.set(Math.cos(a) * s, v, Math.sin(a) * s); if (out.z < -0.35) continue;
    p.copy(out).multiplyScalar(r * mix(near, far, random())); p.y *= 0.82; p.add(centre); face.copy(out).multiplyScalar(0.75).add(two.set(random() - 0.5, random() - 0.4, 0.7 + 0.5 * random())).normalize();
    const tilt = 1.5 * (random() - 0.5); one.set(Math.cos(tilt), Math.sin(tilt), 0.4 * (random() - 0.5)).addScaledVector(face, -one.dot(face)).normalize(); two.crossVectors(face, one).normalize();
    const half = card * big * (0.8 + 0.42 * random()), [u0, v0] = ENDS[Math.floor(random() * 3)], flip = random() < 0.5, own = 0.22 * (random() - 0.5), young = random() < 0.1, b = at.length / 3, phase = random() * TAU;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { q.copy(p).addScaledVector(one, x * half).addScaledVector(two, y * half); tint(centre, r, bright, own, young); at.push(q.x, q.y, q.z); normal.push(whole.x, whole.y, whole.z); paint.push(c.r, c.g, c.b); uv.push(u0 + 0.25 * (flip ? 1 - x : 1 + x), v0 + 0.25 * (1 + y)); stir.push(phase, (y + 1.3) / 2); }
    index.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', at, 3], ['normal', normal, 3], ['color', paint, 3], ['uv', uv, 2], ['stir', stir, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); g.setIndex(index); return g;
}
/** The shisham: a crooked trunk that forks low, one long bough over the cot, a high airy crown that leaves the picture above. */
function shisham() {
  const s = new Wood(), heaps = [], fork = V(-0.1, 1.7, 0.05); s.limb([V(0.06, -0.3, 0), V(-0.05, 0.5, 0.03), V(0.07, 1.1, 0.02), fork, V(0.1, 2.6, 0), V(0.3, 3.8, -0.1)], 0.2, 0.06, 11, 11, 0.2, 2.9);
  s.limb([V(-0.06, 1.55, 0.05), V(-0.5, 2.25, 0.2), V(-1.0, 2.68, 0.35), V(-1.55, 2.95, 0.45), V(-1.95, 3.05, 0.5)], 0.1, 0.03, 7, 8, 0, 2.9);
  for (const [x, y, z, r] of [[-2.0, 3.26, 0.5, 0.5], [-1.6, 3.3, 0.5, 0.55], [-1.05, 3.05, 0.5, 0.62], [-0.25, 2.85, 0.65, 0.6], [0.6, 2.75, 0.6, 0.66], [1.3, 3.0, 0.3, 0.7]]) { const end = V(x, y - 0.2, z); if (x > -1) s.limb([fork.clone().add(V(0.04, 0.15, 0)), fork.clone().lerp(end, 0.5).add(V(0, 0.1, 0)), end], 0.075, 0.024, 6, 4, 0, 2.9); heaps.push([V(x, y, z), r]); }
  for (const [x, y, z, r] of [[-1.35, 4.0, 0.15, 0.72], [-0.6, 3.9, 0.3, 0.8], [0.45, 3.75, 0.3, 0.82], [1.35, 3.9, 0.05, 0.75], [-0.9, 4.75, -0.1, 0.75], [0.2, 4.85, -0.1, 0.85]]) heaps.push([V(x, y, z), r]); for (const [x, y, z] of [[-2.05, 2.86, 0.65], [-1.5, 2.76, 0.7], [-0.95, 2.66, 0.6]]) heaps.push([V(x, y, z), 0.22]);
  return { solid: s.done(), leaves: foliage(heaps, { thick: 27, card: 0.3, seed: 37, middle: V(-0.2, 3.4, -0.5) }) };
}
function sway(material, key, flutter) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float beat; uniform float wind;${flutter ? ' attribute vec2 stir;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>
  float high = smoothstep(1.7, 5.0, position.y); transformed.x += wind * high * (0.07 + 0.12 * sin(beat * 0.9 + position.y * 0.4) + 0.05 * sin(beat * 1.7 + position.x * 0.8)); transformed.z += wind * high * 0.06 * sin(beat * 1.2 + position.x * 0.5);${flutter ? '\n  transformed += (0.2 + wind) * 0.045 * vec3(sin(beat * 2.6 + stir.x), cos(beat * 3.1 + stir.x * 1.7), 0.0) * stir.y;' : ''}`);
    if (flutter) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);').replace('#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS > 0
  { float to = max(0.0, dot(normalize(vViewPosition), -directionalLights[0].direction)); outgoingLight += diffuseColor.rgb * vec3(1.0, 1.0, 0.3) * directionalLights[0].color * (0.05 + 0.28 * to * to); }
#endif
#include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => key; return material;
}

export class Sky {
  constructor(far, set) {
    this.dome = dome(); this.dome.mesh.position.y = 0.6; far.add(this.dome.mesh); const photo = (file) => { const map = groundMap(file, 1, THREE.SRGBColorSpace); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; return map; };
    const wood = (color) => { const m = sway(new THREE.MeshLambertMaterial({ map: groundMap('mangotree_bark.jpg', 1, THREE.SRGBColorSpace), normalMap: groundMap('mangotree_bark_normal.jpg', 1), vertexColors: true }), 'fasal-bark', false); m.color.setRGB(...color); m.normalScale.setScalar(0.7); return m; }, leaf = (color) => { const m = sway(new THREE.MeshLambertMaterial({ map: photo('mangotree_leaves.webp'), vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.35, alphaToCoverage: true, ...SOLID }), 'fasal-leaves', true); m.userData.leafFinished = true; m.color.setRGB(...color); return m; };
    { const { solid, leaves } = shisham(), g = this.tree = new THREE.Group(); g.add(quiet(new THREE.Mesh(solid, wood([1.5, 1.34, 1.14])), true, true), quiet(new THREE.Mesh(leaves, leaf([0.86, 0.84, 0.62])), false, true)); g.position.set(SEAT.tree[0], deck() - 0.05, SEAT.tree[1]); for (const o of g.children) o.frustumCulled = false; set.add(g); }
    // The far edge of the great field, one long picture round us: groves and single trees in the haze, no two alike. It stands behind the ground's own edge, so there is no gap under it.
    { const map = this.door = photo('fasal_door.webp'), R = 23.5, half = 1.16, high = (2 * half * R) / 8, low = 0.62, g = sheet(28, 1, (u, v) => { const a = mix(-half, half, u); return [Math.sin(a) * R, low + v * high, -Math.cos(a) * R]; }); this.farTint = { value: new THREE.Color() }; const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: true }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { tint: this.farTint, air: U.air }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 tint; uniform vec3 air;').replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb * tint, air * tint * 0.8, 0.16 + 0.3 * smoothstep(0.5, 0.06, vMapUv.y));'); }; m.customProgramCacheKey = () => 'fasal-door'; const mesh = quiet(new THREE.Mesh(g, m)); mesh.frustumCulled = false; mesh.renderOrder = -1; far.add(mesh); }
    this.lights = null;
  }
  /** The hour `h` (from `between`) on everything. `rim`: the light from behind (finish-kit's studio light); `rush`: how many seconds the clouds have run ahead; `veil`: how far one of them hides the sun. */
  show(clock, h, rim, rush = 0, veil = 0) {
    h.power *= 1 - 0.62 * veil; h.fill *= 1 - 0.12 * veil;
    const el = document.querySelector('#sun'), sun = el?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light'); if (sun && fill) { this.lights ??= { sun, fill, el, at: el.object3D.position.clone(), was: [sun.color.clone(), sun.intensity, fill.color.clone(), fill.groundColor.clone(), fill.intensity] }; sun.color.copy(h.sun); sun.intensity = h.power; el.object3D.position.set(...h.from); fill.color.copy(h.sky); fill.groundColor.copy(h.ground); fill.intensity = h.fill; }
    if (rim) { rim.color.copy(h.rim); rim.intensity = h.edge; } const u = this.dome.uniforms; u.sun.value.set(Math.sin(h.round) * Math.cos(h.high), Math.sin(h.high), -Math.cos(h.round) * Math.cos(h.high)).normalize(); u.cover.value = h.cover; u.dark.value = h.dark; u.glow.value = h.glow; u.air.value.copy(h.air); u.flow.value = clock * 1.6 + rush * 9; U.sunTo.value.set(...h.from).normalize(); U.sunHue.value.copy(h.sun); U.skyHue.value.copy(h.sky); U.air.value.copy(h.air); U.wind.value = h.wind; U.dapple.value = clamp01((h.power - 1) / 1.2); this.farTint.value.copy(h.sun).lerp(h.sky, 0.45).multiplyScalar(0.34 * h.power + 0.5 * h.fill);
  }
  remove() { this.door.dispose(); const l = this.lights; if (l) { l.sun.color.copy(l.was[0]); l.sun.intensity = l.was[1]; l.fill.color.copy(l.was[2]); l.fill.groundColor.copy(l.was[3]); l.fill.intensity = l.was[4]; l.el.object3D.position.copy(l.at); } }
}
