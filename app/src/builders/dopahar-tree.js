/**
 * What grows in the yard: the one tree that is still green, dusty with summer, whose crown gives
 * the pot its half shade; dry grass, tall in the near corners; and the leaf that falls.
 *
 * Leaves are painted twigs on small bent cards. The light goes through them, dust lies on them,
 * and the wind moves those most that are farthest from the wood. Registers nothing.
 */
import { groundMap } from '../scene/ground-material.js';
import { KIND, groundY } from './dopahar-yard.js';
import { SEAT, TAU, U, V, mix, pipe, quiet, smooth, some } from './dopahar-stuff.js';

const CROWN = V(5.6, 3.02, -3.2), ROOT = V(6.25, 0, -3.75);
/** Trunk and boughs, for the one solid mesh. `TWIGS`: where twigs of leaves hang. */
const TWIGS = [];
export function boughs(heap) {
  TWIGS.length = 0; heap.add(pipe([[ROOT.x, -0.08, ROOT.z, 0.36], [ROOT.x - 0.02, 0.12, ROOT.z, 0.25], [ROOT.x - 0.04, 0.6, ROOT.z + 0.02, 0.2], [ROOT.x - 0.12, 1.2, ROOT.z + 0.06, 0.18], [ROOT.x - 0.22, 1.75, ROOT.z + 0.14, 0.17], [ROOT.x - 0.3, 2.1, ROOT.z + 0.2, 0.13]], 12), KIND.bark, { seed: 0.3 }); heap.low = heap.i.length; // what comes after it throws no shadow
  const from = V(ROOT.x - 0.26, 1.9, ROOT.z + 0.17); for (let i = 0; i < 9; i += 1) { const a = (i / 9) * TAU + 0.4, rise = mix(0.45, 1.5, some(i, 2)), out = mix(0.85, 1.45, some(i, 3)), end = V(CROWN.x + Math.cos(a) * out, 2.0 + rise, CROWN.z + Math.sin(a) * out * 0.8), mid = from.clone().lerp(end, 0.5).add(V(0, 0.16, 0)); heap.add(pipe([[from.x, from.y, from.z, 0.085], [mid.x, mid.y, mid.z, 0.05], [end.x, end.y, end.z, 0.016]], 6), KIND.bark, { seed: some(i, 4) });
    for (let j = 0; j < 4; j += 1) { const s = mix(0.45, 0.95, some(i * 7 + j, 1)), p = from.clone().lerp(end, s).add(V(0, 0.16 * 4 * s * (1 - s), 0)), q = p.clone().add(V((some(i * 9 + j, 2) - 0.5) * 1.1, 0.15 + 0.35 * some(i * 9 + j, 3), (some(i * 9 + j, 4) - 0.5) * 1.0)); heap.add(pipe([[p.x, p.y, p.z, 0.026], [q.x, q.y, q.z, 0.008]], 4), KIND.bark, { seed: some(i + j, 5) }); TWIGS.push(q, end.clone().lerp(q, 0.5)); } }
}
/** Pictures of twigs in mangotree_leaves.webp: left, low, width, height. */
const SPRAY = [[0.01, 0.51, 0.47, 0.48], [0.5, 0.51, 0.49, 0.48], [0.01, 0.01, 0.47, 0.48]];

/** Cards, each a small bent sheet. `add(at, w, h, frame, turn, tilt, tone, away)`. */
class Cards {
  constructor() { this.p = []; this.n = []; this.uv = []; this.k = []; this.i = []; }
  add(at, w, h, [fx, fy, fw, fh], { turn = 0, tilt = 0, roll = 0, tone = 0, sway = 1, foot = 0.5, bend = 0.22, out = null, across = 2, up = 2 }) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, turn, roll, 'YXZ')), q = V(), first = this.p.length / 3; for (let i = 0; i <= up; i += 1) for (let j = 0; j <= across; j += 1) { const u = j / across, v = i / up; q.set((u - 0.5) * w, (v - foot) * h, bend * w * (0.25 - (u - 0.5) ** 2) - bend * h * 0.8 * (v - foot) ** 2).applyMatrix4(m); this.p.push(at.x + q.x, at.y + q.y, at.z + q.z); const n = out ? q.clone().multiplyScalar(0.6).add(out).normalize() : V(0, 0.8, 0.6).normalize(); this.n.push(n.x, n.y, n.z); this.uv.push(fx + fw * u, fy + fh * v); this.k.push(tone, sway * (foot ? 1 : v * v), at.x * 2 + at.z * 3); } for (let i = 0; i < up; i += 1) for (let j = 0; j < across; j += 1) { const a = first + i * (across + 1) + j, b = a + across + 1; this.i.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  mesh(material, takes, casts) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('grow', new THREE.Float32BufferAttribute(this.k, 3)); g.setIndex(this.i); const mesh = quiet(new THREE.Mesh(g, material), takes, casts); mesh.frustumCulled = false; mesh.userData.triangles = this.i.length / 3; return mesh; }
}

export class Green {
  constructor(set) {
    this.maps = [groundMap('mangotree_leaves.webp', 1, THREE.SRGBColorSpace), groundMap('panghat_grass.webp', 1, THREE.SRGBColorSpace)]; for (const m of this.maps) { m.wrapS = m.wrapT = THREE.ClampToEdgeWrapping; m.anisotropy = 4; }
    const leaves = new Cards(); TWIGS.forEach((t, i) => { const out = t.clone().sub(CROWN); for (let j = 0; j < 3; j += 1) { const k = i * 5 + j, at = t.clone().add(V((some(k, 1) - 0.5) * 0.5, (some(k, 2) - 0.45) * 0.4, (some(k, 3) - 0.5) * 0.5)), s = mix(0.46, 0.74, some(k, 4)); leaves.add(at, s, s, SPRAY[k % 3], { turn: some(k, 5) * TAU, tilt: mix(-0.9, 0.5, some(k, 6)), roll: some(k, 7) * TAU, tone: some(k, 8), out: out.clone().normalize(), bend: 0.3 }); } if (i % 2 === 0) leaves.add(CROWN.clone().lerp(t, 0.7), 0.95, 0.95, SPRAY[i % 3], { turn: some(i, 21) * TAU, tilt: mix(-0.5, 0.3, some(i, 22)), roll: some(i, 23) * TAU, tone: 0.9, out: V(0, -0.6, 0.4), bend: 0.2 }); });
    this.leaves = leaves.mesh(this.look(this.maps[0], 0), true, false); // (Its shadow would only lie in flecks on the stone and the wall.)
    this.leaves.renderOrder = 0; set.add(this.leaves);
    // Grass: tall in the two near corners, small tufts at the foot of things.
    const grass = new Cards(), TUFT = [[0.0, 0.5, 0.49, 0.5], [0.5, 0.5, 0.5, 0.5]], tuft = (x, z, h, k, n = 3) => { for (let i = 0; i < n; i += 1) { const at = V(x + (some(k + i, 1) - 0.5) * h * 0.4, groundY(x, z) - h * 0.03, z + (some(k + i, 2) - 0.5) * h * 0.4), s = h * mix(0.75, 1.1, some(k + i, 3)); grass.add(at, s, s, TUFT[(k + i) % 2], { turn: (some(k + i, 4) - 0.5) * 1.7 + (i % 2) * 1.2, tilt: (some(k + i, 5) - 0.5) * 0.3, foot: 0, tone: some(k + i, 6), bend: 0.12, up: 3, across: 1 }); } };
    let k = 0; for (const [x, z, h, n] of [[-1.72, -0.98, 0.5, 5], [-1.42, -0.86, 0.36, 4], [-2.05, -1.05, 0.55, 4], [0.86, -1.02, 0.24, 3], [0.9, -1.62, 0.4, 5], [1.92, -1.5, 0.3, 4], [0.76, -1.2, 0.26, 3], [1.98, -1.62, 0.2, 3], [1.02, -1.86, 0.22, 3], [0.3, -2.62, 0.24, 3], [0.88, -2.86, 0.2, 3], [1.9, -2.72, 0.22, 3], [4.72, -2.5, 0.34, 4], [4.9, -2.05, 0.4, 4], [3.5, -2.98, 0.3, 3], [4.3, -1.7, 0.3, 3], [-3.6, -5.4, 0.34, 3], [-0.6, -4.1, 0.26, 3], [1.4, -4.4, 0.26, 3], [3.4, -5.0, 0.3, 3], [-4.6, -3.9, 0.4, 3], [0.9, -3.6, 0.2, 2], [5.6, -4.8, 0.3, 3], [-1.2, -5.4, 0.3, 3], [2.6, -8.2, 0.42, 3], [-5.6, -6.4, 0.42, 3], [5.1, -3.5, 0.4, 5], [6.0, -3.4, 0.36, 4], [-0.2, -3.3, 0.24, 3], [2.8, -4.2, 0.3, 3], [-1.6, -3.4, 0.3, 3], [0.4, -4.8, 0.32, 3], [4.6, -5.6, 0.36, 3], [7.8, -8.9, 0.5, 4], [-3.2, -3.0, 0.36, 4], [2.2, -6.5, 0.36, 3], [-2.5, -6.0, 0.4, 3], [6.4, -6.0, 0.42, 3]]) { k += 11; tuft(x, z, h, k, n); }
    this.grass = grass.mesh(this.look(this.maps[1], 1), true, false); set.add(this.grass);
    // Before the pot stands dry grass, so high and close that nobody sees what is behind it, until the wind lays it aside.
    const veil = new Cards(); this.stems = []; for (let row = 0; row < 3; row += 1) for (let i = 0; i < 8; i += 1) { const n = row * 8 + i, at = V(SEAT.pot[0] - 0.56 + (i + 0.5 * (row % 2)) * 0.16 + 0.05 * (some(n, 41) - 0.5), 0.07, SEAT.pot[2] + 0.6 + row * 0.07), s = 1.24 + 0.3 * some(n, 42); this.stems.push({ at, first: veil.p.length / 3 }); veil.add(at, s * 0.66, s, TUFT[n % 2], { turn: (some(n, 43) - 0.5) * 0.7, tilt: 0.05 * (some(n, 44) - 0.5), foot: 0, tone: some(n, 45), bend: 0.06, up: 3, across: 1 }); }
    this.veil = veil.mesh(this.look(this.maps[1], 1), true, false); this.home = Float32Array.from(this.veil.geometry.getAttribute('position').array); set.add(this.veil);
  }
  /** How far the grass before the pot is laid aside: 0 it stands, 1 it lies to both sides. */
  part(k) {
    if (k === this.parted) return; this.parted = k; this.veil.visible = k < 1; const p = this.veil.geometry.getAttribute('position'), h = this.home; this.stems.forEach(({ at, first }, n) => { const off = at.x - SEAT.pot[0], way = off < 0 ? 1 : -1, own = smooth(k * 1.35 - 0.35 * some(n, 46)), a = way * own * (1.38 + 0.12 * some(n, 47)), c = Math.cos(a), s = Math.sin(a), out = -way * own * (0.5 - Math.abs(off) * 0.5), low = mix(1, 0.5, own) * (1 - smooth((own - 0.6) / 0.4)); for (let i = first; i < first + 8; i += 1) { const x = (h[i * 3] - at.x) * low, y = (h[i * 3 + 1] - at.y) * low; p.setXYZ(i, at.x + out + x * c - y * s, at.y + x * s * 0.2 + y * Math.max(0.12, c), h[i * 3 + 2] + 0.05 * own * (n % 3)); } }); p.needsUpdate = true;
  }
  /** The one look of leaves and of grass. A card seen from its edge is no leaf: it fades out. */
  look(map, dry) {
    const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.75, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }); m.alphaToCoverage = true; m.userData.leafFinished = true;
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { spots: U.spots, air: U.air, hour: U.hour, beat: U.beat, wind: U.wind, sunward: U.sunward }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 grow; varying vec3 vGrow; varying vec3 vSet; uniform float beat; uniform float wind;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvGrow = grow; vSet = position; { float a = beat * 1.7 + grow.z; transformed += vec3(sin(a) + 0.4 * sin(a * 2.7), 0.3 * sin(a * 1.9), 0.5 * cos(a * 1.3)) * grow.y * wind * ${dry ? '0.03' : '0.026'}; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGrow; varying vec3 vSet; uniform sampler2D spots; uniform vec3 air; uniform float hour; uniform vec3 sunward;').replace('#include <map_fragment>', `vec4 leaf_ = texture2D(map, vMapUv); diffuseColor.a *= leaf_.a; ${dry ? '' : '{ float face_ = abs(dot(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), normalize(vViewPosition))); diffuseColor.a *= smoothstep(0.16, 0.46, face_); }'} vec3 t_ = leaf_.rgb / max(0.4, min(1.0, leaf_.a * 1.4)); float l_ = dot(t_, vec3(0.3, 0.6, 0.1)); ${dry ? 'diffuseColor.rgb = mix(vec3(0.13, 0.075, 0.025), vec3(0.62, 0.43, 0.19), smoothstep(0.02, 0.42, l_)) * (0.78 + 0.4 * vGrow.x); diffuseColor.rgb = mix(diffuseColor.rgb, t_ * vec3(1.15, 1.0, 0.7), 0.16);' : 'vec3 g_ = mix(vec3(l_), t_, 0.72) * mix(vec3(0.95, 0.84, 0.50), vec3(0.60, 0.72, 0.42), vGrow.x); float dust = smoothstep(0.35, 0.7, texture2D(spots, vMapUv * 6.0).g); diffuseColor.rgb = mix(g_, vec3(0.34, 0.27, 0.16), 0.30 * dust);'}`)
        .replace('#include <opaque_fragment>', `{ outgoingLight -= reflectedLight.indirectSpecular + reflectedLight.directSpecular; vec3 look = normalize(vViewPosition), sun_ = normalize((viewMatrix * vec4(sunward, 0.0)).xyz); float through = pow(clamp(dot(-look, sun_) * 0.5 + 0.5, 0.0, 1.0), 2.0); outgoingLight += diffuseColor.rgb * ${dry ? 'vec3(1.0, 0.72, 0.34) * 0.55' : 'vec3(1.35, 1.4, 0.35) * 0.8'} * through; float far_ = length(vViewPosition); outgoingLight = mix(outgoingLight, air, 1.0 - exp(-max(0.0, far_ - 5.0) * 0.016)); }\n#include <opaque_fragment>`); };
    m.customProgramCacheKey = () => `dopahar-green${dry}`; return m;
  }
  remove() { for (const m of this.maps) m.dispose(); }
}
