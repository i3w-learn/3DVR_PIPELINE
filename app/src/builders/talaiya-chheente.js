/**
 * What the pond of "Take away: frogs on the pond" (talaiya.js) does when a frog, or a finger, breaks it (after the lake of "Day and night", jheel-splash.js): a round crown of water stands up, opens
 * and sinks; round drops leave its points and fall in true bows. The rings on the mirror are talaiya-paani.js's. A sum of the
 * seconds since. Registers nothing.
 */
import { TAU, WATER, clamp01, quiet, smooth, some } from './talaiya-cheez.js';

const DROPS = 150, CROWNS = 3, ROUND = 96, UP = 6, TEETH = 9;
export class Splash {
  constructor(set) {
    const m = new THREE.MeshStandardMaterial({ color: '#f1ece2', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.72, envMapIntensity: 1.5, side: THREE.DoubleSide }); m.fog = false; this.mesh = quiet(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), m, DROPS)); this.mesh.frustumCulled = false; this.o = new THREE.Object3D(); this.mesh.count = 0;
    const g = this.net = new THREE.BufferGeometry(), n = (ROUND + 1) * (UP + 1), index = []; for (let i = 0; i < UP; i += 1) for (let j = 0; j < ROUND; j += 1) { const a = i * (ROUND + 1) + j, b = a + ROUND + 1; index.push(a, a + 1, b, b, a + 1, b + 1); } this.each = n; this.span = index.length; const all = []; for (let k = 0; k < CROWNS; k += 1) all.push(...index.map((v) => v + k * n)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3 * CROWNS), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3 * CROWNS), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4 * CROWNS).fill(1), 4)); g.setIndex(all);
    const w = this.wall = m.clone(); w.vertexColors = true; w.depthWrite = false; w.opacity = 0.62; w.color.set('#e8eef0'); w.emissive = new THREE.Color('#c9b48c'); w.emissiveIntensity = 0.16; w.fog = false; this.crown = quiet(new THREE.Mesh(g, w)); this.crown.frustumCulled = false; this.crown.visible = false; set.add(this.crown, this.mesh);
  }
  begin() { this.n = 0; this.c = 0; }
  /** A splash that began `t` seconds ago; `strong`: 1 for a finger, 2 for the ball. */
  add(x, z, t, strong = 1, own = 1) {
    if (t <= 0 || t > 1.7) return; const s = Math.sqrt(strong), { o } = this, many = Math.min(44, Math.round(24 * strong)), tall = 0.21 * strong, T = 0.62 * s, k = t / T;
    // The crown: its wall goes up and out, thins, and falls back.
    if (k < 1 && this.c < CROWNS) { const P = this.net.getAttribute('position'), h = tall * 4 * k * (1 - k) * (0.55 + 0.45 * (1 - k)), r0 = (0.09 + 0.10 * smooth(k * 1.4)) * s, C = this.net.getAttribute('color'), thin = 1 - smooth((k - 0.45) / 0.45), at = this.c * this.each; for (let i = 0; i <= UP; i += 1) for (let j = 0; j <= ROUND; j += 1) { const a = (j / ROUND) * TAU, v = i / UP, tooth = 0.5 + 0.5 * Math.cos(a * TEETH + own), odd = 0.65 + 0.7 * some((Math.round((a * TEETH + own) / TAU) + TEETH) % TEETH, own + 7), y = h * v * (0.66 + 0.40 * v * tooth * tooth * odd), r = r0 * (1 + 0.55 * v * v) + 0.006 * Math.sin(a * 5 + own); P.setXYZ(at + i * (ROUND + 1) + j, x + Math.cos(a) * r, WATER + 0.004 + y, z + Math.sin(a) * r); C.setW(at + i * (ROUND + 1) + j, thin * (0.35 + 0.65 * v)); } P.needsUpdate = true; C.needsUpdate = true; this.c += 1; }
    // Drops: off the points of the crown, and some straight up from the middle.
    for (let i = 0; i < many && this.n < DROPS; i += 1) { const mid = i % 5 === 0, a = (Math.floor(some(i, own) * TEETH) / TEETH) * TAU + 0.25 * (some(i, own + 5) - 0.5), late = 0.05 + 0.1 * some(i, own + 4), q = t - late; if (q <= 0) continue; const out = (mid ? 0.12 : 0.5 + 0.45 * some(i, own + 1)) * s, up = (mid ? 2.7 + 0.8 * some(i, own + 2) : 1.7 + 1.1 * some(i, own + 2)) * s, y = WATER + 0.03 + up * q - 4.9 * q * q; if (y < WATER - 0.02) continue; const r = (0.006 + 0.0095 * some(i, own + 3) ** 1.8) * s * (1 - 0.2 * clamp01(q)), start = mid ? 0 : 0.14 * s; o.position.set(x + Math.cos(a) * (start + out * q), y, z + Math.sin(a) * (start + out * q)); o.rotation.set(0, 0, 0); o.scale.setScalar(r); o.updateMatrix(); this.mesh.setMatrixAt(this.n, o.matrix); this.n += 1; }
  }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true; this.crown.visible = this.c > 0; if (this.c) { this.net.setDrawRange(0, this.c * this.span); this.net.computeVertexNormals(); } }
  remove() { for (const m of [this.mesh, this.crown]) { m.geometry.dispose(); m.material.dispose(); m.removeFromParent(); } this.mesh.dispose(); }
}
