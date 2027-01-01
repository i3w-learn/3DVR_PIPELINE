/**
 * What belongs to the FINISH of "The Hare and the Tortoise" (pagdandi.js) besides the gate itself
 * (pagdandi-things.js): the white line across the path, the old log the public sits on, the marigold garland that
 * falls round the winner's neck, the five flowers the child hangs up by its answers, the one flower
 * the hare gives away, and the petals that rain. Registers nothing.
 */
import { groundMap } from '../scene/ground-material.js';
import { land } from './pagdandi-land.js';
import { Net, hang, petalShape } from './pagdandi-things.js';
import { TAU, V, clamp01, mix, quiet, smooth, some } from './pagdandi-stuff.js';

/** The log: from where to where, how thick; `seat(x)` where somebody on it sits. */
export const LOG = { x0: 5.2, x1: 8.95, z: -4.42, r: 0.25 };
export const seat = (x) => land(6.2, LOG.z) + 0.31 + 0.02 * Math.sin(x * 2.1);
/** Where the line is at `z`: straight across the path. */
export const lineX = (z) => 5.7 + 0.03 * (z + 3), ACROSS = [-3.66, -2.36];
/** Where each of the child's five flowers hangs: along the garland, before it. */
export const HUNG = [0.13, 0.315, 0.5, 0.685, 0.87].map((k) => hang(k, 0.03).add(V(0, 0, 0.12)));
const HUES = ['#ff8a2a', '#ffd23f', '#f0609a', '#fff3e2', '#ff6a4a'];

function log() {
  const n = new Net(), S = 26, A = 14, at = [], col = [], uv = [], tris = [], c = new THREE.Color(), moss = new THREE.Color('#7f9a3c'), wood = new THREE.Color('#cdb79a'), y0 = land(6.2, LOG.z) + 0.12; const p = (k, a) => { const x = mix(LOG.x0, LOG.x1, k), r = LOG.r * (1 - 0.12 * k) * (1 + 0.05 * Math.sin(a * 3 + k * 9) + 0.04 * Math.sin(a * 5 - k * 17)); return [x, y0 + 0.02 * Math.sin(x * 2.1) + Math.sin(a) * r, LOG.z + 0.03 * Math.sin(k * 5) + Math.cos(a) * r]; };
  for (let i = 0; i <= S; i += 1) for (let j = 0; j <= A; j += 1) { const k = i / S, a = (j / A) * TAU, up = Math.sin(a), m = smooth((up - 0.25 + 0.5 * (some(i * 31 + (j % A), 3) - 0.5)) / 0.6) * (0.35 + 0.65 * smooth(Math.sin(k * 19) + 0.6)); at.push(p(k, a)); c.copy(wood).multiplyScalar(0.55 + 0.45 * smooth((up + 0.7) / 0.9)).lerp(moss, 0.75 * m); col.push(c.clone()); uv.push([k * 3.4, (j / A) * 1.2]); }
  for (let i = 0; i < S; i += 1) for (let j = 0; j < A; j += 1) { const a = i * (A + 1) + j, b = a + A + 1; tris.push(a, b, a + 1, b, b + 1, a + 1); } n.add(at, col, tris, uv);
  // The sawn ends: pale, with the rings of its years.
  for (const e of [0, 1]) { const q = [], h = [], t = [], R = 6, mid = p(e, 0); mid[2] -= LOG.r * (1 - 0.12 * e); for (let i = 0; i <= R; i += 1) for (let j = 0; j <= A; j += 1) { const a = p(e, (j / A) * TAU), k = i / R; q.push([mid[0] + (e ? 0.004 : -0.004), mix(mid[1], a[1], k), mix(mid[2], a[2], k)]); h.push(new THREE.Color(i === R ? '#7a5a3c' : i % 2 ? '#e6c591' : '#c99f66')); } for (let i = 0; i < R; i += 1) for (let j = 0; j < A; j += 1) { const a = i * (A + 1) + j, b = a + A + 1; if (e) t.push(a, a + 1, b, b, a + 1, b + 1); else t.push(a, b, a + 1, b, b + 1, a + 1); } n.add(q, h, t, q.map(() => [0.02, 0.02])); }
  const m = new THREE.MeshStandardMaterial({ map: groundMap('mangotree_bark.jpg', 1, THREE.SRGBColorSpace), normalMap: groundMap('mangotree_bark_normal.jpg', 1), vertexColors: true, roughness: 0.95 }); m.color.setRGB(1.75, 1.5, 1.25); return quiet(new THREE.Mesh(n.done(), m), true, true);
}
/** White lime strewn across the path, thicker here, thinner there. */
function line() { const n = new Net(), N = 40, at = [], col = [], tris = [], c = new THREE.Color('#fffaf0'); for (let i = 0; i <= N; i += 1) { const k = i / N, z = mix(ACROSS[0], ACROSS[1], k), x = lineX(z); for (let j = 0; j < 4; j += 1) { const w = [-0.062, -0.045, 0.045, 0.062][j] + 0.012 * (some(i, j + 2) - 0.5); at.push([x + w, land(x + w, z) + (j % 3 ? 0.012 : 0.001), z]); col.push(c); } } for (let i = 0; i < N; i += 1) for (let j = 0; j < 3; j += 1) { const a = i * 4 + j; tris.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } n.add(at, col, tris); return quiet(new THREE.Mesh(n.done(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })), true); }
/** Marigolds on a thread, a ring round the y axis. */
export const RING = 0.19;
function ring() {
  const n = new Net(), M = 19, deep = new THREE.Color(), hot = new THREE.Color(); for (let i = 0; i < M; i += 1) { const a = (i / M) * TAU, o = V(Math.cos(a) * RING, 0, Math.sin(a) * RING), r = 0.042; hot.set(i % 2 ? '#ffb21e' : '#ff7a12'); deep.copy(hot).multiplyScalar(0.55); const at = [], col = [], tris = [], ROWS = 5, C = 9; for (let q = 0; q <= ROWS; q += 1) for (let j = 0; j < C; j += 1) { const v = (q / ROWS) * Math.PI, u = ((j + (q % 2) * 0.5) / C) * TAU, k = r * (j % 2 === q % 2 ? 1.12 : 0.86); at.push([o.x + Math.sin(v) * Math.cos(u) * k, Math.cos(v) * k * 0.9, o.z + Math.sin(v) * Math.sin(u) * k]); col.push(j % 2 === q % 2 ? hot.clone() : deep.clone()); }
    for (let q = 0; q < ROWS; q += 1) for (let j = 0; j < C; j += 1) { const a0 = q * C + j, b = q * C + ((j + 1) % C), c = a0 + C, d = b + C; tris.push(a0, b, c, c, b, d); } n.add(at, col, tris); }
  return quiet(new THREE.Mesh(n.done(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })), true, true);
}
/** A great open flower that looks along +z, 1 wide; what is white takes the colour of its own. */
function bloom() {
  const n = new Net(), white = new THREE.Color(1, 1, 1), put = (r, a, up) => [Math.sin(a) * r, Math.cos(a) * r, up]; for (const [N, R, up, off, d] of [[8, 0.5, 0, 0, 0.82], [8, 0.4, 0.05, 0.5, 0.95], [6, 0.25, 0.09, 0.2, 1]]) for (let i = 0; i < N; i += 1) { const a = ((i + off) / N) * TAU, w = (TAU / N) * 0.62, s = white.clone().multiplyScalar(d), k = white.clone().multiplyScalar(d * 0.62); n.add([put(0.05, a, up), put(R * 0.62, a - w, up + 0.06), put(R * 0.94, a - w * 0.5, up + 0.05), put(R, a, up + 0.03), put(R * 0.94, a + w * 0.5, up + 0.05), put(R * 0.62, a + w, up + 0.06), put(R * 0.6, a, up + 0.02)], [k, s, s, s, s, s, k], [0, 6, 1, 1, 6, 2, 2, 6, 3, 3, 6, 4, 4, 6, 5, 5, 6, 0]); }
  const at = [put(0, 0, 0.17)], col = [new THREE.Color('#ffe27a')], tris = []; for (const [r, up, h] of [[0.06, 0.155, '#f8c23a'], [0.105, 0.1, '#b9741a']]) for (let i = 0; i < 10; i += 1) { at.push(put(r, (i / 10) * TAU, up)); col.push(new THREE.Color(h)); } for (let i = 0; i < 10; i += 1) { const j = (i + 1) % 10; tris.push(0, 1 + j, 1 + i, 1 + i, 1 + j, 11 + i, 1 + j, 11 + j, 11 + i); } n.add(at, col, tris); return n.done();
}
const RAIN = 54;
export class Party {
  constructor(set) {
    this.log = log(); this.line = line(); this.ring = ring(); set.add(this.log, this.line, this.ring); this.o = new THREE.Object3D(); this.q = V(); this.w = V();
    const g = bloom(), hue = new THREE.InstancedBufferAttribute(new Float32Array(18), 3), c = new THREE.Color(); [...HUES, '#ff5f92'].forEach((h, i) => { c.set(h); hue.setXYZ(i, c.r, c.g, c.b); }); g.setAttribute('hue', hue); const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), u = this.glow = { value: 0 };
    m.onBeforeCompile = (s) => { s.uniforms.glow = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 hue;').replace('#include <color_vertex>', '#include <color_vertex>\n if (abs(color.r - color.g) < 0.004 && abs(color.g - color.b) < 0.004) vColor.rgb *= hue;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float glow;').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * (0.12 + 0.5 * glow);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'pagdandi-bloom';
    this.flowers = quiet(new THREE.InstancedMesh(g, m, 6), true); this.flowers.frustumCulled = false; set.add(this.flowers); this.spots = HUNG.map((p) => p.clone());
    this.rain = quiet(new THREE.InstancedMesh(petalShape(4, 2), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), RAIN), true); this.rain.frustumCulled = false; this.rain.visible = false; set.add(this.rain); this.drawn = [this.log];
  }
  put(i, p, size, turn = 0, yaw = 0, tip = 0) { const { o } = this; o.position.copy(p); o.rotation.set(tip, yaw, turn, 'YXZ'); o.scale.setScalar(Math.max(1e-4, size)); o.updateMatrix(); this.flowers.setMatrixAt(i, o.matrix); }
  /** `open(i)`: how far flower `i` is there, 0 to 1; `nod(i)`: how it swings; `gift`: { at, size, turn } or none. */
  hung(clock, open, nod, gift, glow) { for (let i = 0; i < 5; i += 1) { const k = open(i), w = 0.07 * Math.sin(clock * 1.2 + i * 1.7) + nod(i), p = this.spots[i].copy(HUNG[i]); p.x += 0.12 * w; this.put(i, p, 0.34 * k, w + (1 - k) * 2, 0, 0.05); } if (gift) this.put(5, gift.at, gift.size, gift.turn ?? 0, gift.yaw ?? 0, gift.tip ?? 0); else this.put(5, HUNG[0], 0); this.flowers.instanceMatrix.needsUpdate = true; this.glow.value = glow; }
  /** The garland: `k` 0 in the beak of the mynah at `from`, 1 round the neck that goes from `a` to `b`. */
  crown(k, from, a, b, turn, near) {
    const r = this.ring; r.visible = near; if (!near) return; const fall = clamp01(k), e = fall * fall, p = this.q.copy(a).lerp(b, 0.62), up = this.w.copy(b).sub(a).normalize(); up.y += 0.35; up.normalize(); r.position.copy(from).lerp(p, e); const lie = smooth((fall - 0.62) / 0.38), hung = 1 - smooth(fall / 0.4); this.o.up.set(0, 1, 0); const flat = new THREE.Quaternion(), way = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(up.x, up.y, up.z)), side = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.45, 0, turn)); flat.slerp(way, lie); flat.slerp(side, hung); r.quaternion.copy(flat); const s = mix(1, 1.04, lie); r.scale.set(s, 1, s);
  }
  /** Petals: they come down round `x`, from second `t` on (below 0: none), for `long` seconds. */
  shower(t, long, x, z, clock) { const { rain, o } = this; rain.visible = t > 0 && t < long + 3; if (!rain.visible) return; let n = 0; for (let i = 0; i < RAIN; i += 1) { const b = some(i, 71) * long * 0.8, q = t - b, life = 2.6 + 1.2 * some(i, 72), k = q / life, px = x + (some(i, 73) - 0.5) * 3.4, pz = z - 0.9 + 1.5 * some(i, 74), g = land(px, pz) + 0.015, y = Math.max(g, 2.35 - q * (0.72 + 0.25 * some(i, 75))), lie = y <= g ? 1 : 0, s = q <= 0 ? 0 : 0.085 * smooth(q / 0.25) * (1 - smooth((q - life - 0.6) / 0.8)); void k; if (s < 1e-3) continue; o.position.set(px + (lie ? 0.16 * Math.sin(i) : 0.16 * Math.sin(q * 1.9 + i)), y, pz + 0.05 * Math.cos(q * 1.4 + i)); o.rotation.set(lie ? 0.2 : q * (1.1 + some(i, 76)), i + (lie ? 0 : q * 1.3), lie ? 0.1 : 0.7 * Math.sin(q * 2.2 + i), 'YXZ'); o.scale.setScalar(Math.max(1e-4, s)); o.updateMatrix(); rain.setMatrixAt(n, o.matrix); n += 1; } rain.count = n; rain.instanceMatrix.needsUpdate = true; void clock; }
  near(x, worn) { this.log.visible = this.line.visible = x > 1; this.log.castShadow = x > 2; this.ring.castShadow = x > 2 && !worn; this.flowers.visible = true; }
  remove() { this.flowers.dispose(); this.rain.dispose(); }
}
