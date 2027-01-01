/**
 * The small life of the farm yard of "The Little Red Hen": three butterflies over the field, an
 * earthworm that looks out of a furrow, and all that flies for a moment: crumbs of earth, drops of
 * water, dust, and the soft breath of light on a thing a pointer rests on. The butterflies are the
 * friends of Titli Rani (phulwari-swarm.js): thin wings that light shines through.
 *
 * Registers nothing.
 */
import { softDot, sprites } from './finish-kit.js';
import { Swarm } from './phulwari-swarm.js';
import { TAU, V, clamp01, mix, quiet, smooth, some } from './fasal-stuff.js';

/** Their homes over the hen's field, where nobody's face is; how big, and the colour of the wings. */
const HOMES = [[-0.12, 1.12, -4.55, 0.85, '#ffb067'], [0.62, 1.02, -4.3, 0.8, '#ffe08a'], [1.0, 1.42, -4.95, 0.9, '#b9ccff']];
export class Company {
  constructor(set) {
    this.flies = new Swarm(set); this.flies.mesh.visible = true; this.flies.g.instanceCount = HOMES.length; HOMES.forEach(([, , , , hue], i) => { const c = new THREE.Color(hue); this.flies.hue.setXYZ(i, c.r, c.g, c.b); }); this.at = HOMES.map(() => V()); this.o = new THREE.Object3D();
    // The worm: rings of a soft pink body, two eyes.
    this.worm = quiet(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 6), new THREE.MeshStandardMaterial({ color: '#e58f86', roughness: 0.42 }), 13), true, true); this.eyes = quiet(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 7), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 }), 6));
    const dark = new THREE.Color('#1c0f0c'), white = new THREE.Color('#ffffff'); [white, dark, white, white, dark, white].forEach((c, i) => this.eyes.setColorAt(i, c));
    for (const m of [this.worm, this.eyes]) { m.frustumCulled = false; set.add(m); }
    this.dot = softDot(); this.bits = sprites(420, this.dot, { order: 3 }); this.glow = sprites(60, this.dot, { order: 4, glow: 1 }); set.add(this.bits.mesh ?? this.bits, this.glow.mesh ?? this.glow);
  }
  begin() { this.bits.begin(); this.glow.begin(); this.worm.visible = this.eyes.visible = false; }
  end() { this.bits.end(); this.glow.end(); }
  /** The butterflies: round and round over their flower, wings beating in bursts. */
  flutter(clock, touch, high = 0) {
    const { o, flies } = this; HOMES.forEach(([x, y, z, size], i) => {
      const a = clock * (0.5 + 0.11 * i) + i * 2.1, p = V(x + 0.2 * Math.sin(a) + 0.09 * Math.sin(a * 2.3 + 1), y + 0.62 * high + 0.09 * Math.sin(a * 1.7) + 0.03 * Math.sin(clock * 5 + i), z + 0.12 * Math.cos(a * 1.3)), next = V(x + 0.2 * Math.sin(a + 0.05) + 0.09 * Math.sin((a + 0.05) * 2.3 + 1), 0, z + 0.12 * Math.cos((a + 0.05) * 1.3)); const go = (next.x - p.x) / 0.02; let yaw = 0, spin = 0;
      touch.of(`fly${i}`, (n, t) => { const k = Math.sin(Math.PI * clamp01(t / 3)), q = smooth(clamp01(t / 0.25)); if (n) { p.x += (i - 1) * 0.5 * k; p.y += 0.6 * k + 0.1 * Math.sin(t * 6) * k; p.z -= 0.3 * k; } else { p.x += 0.24 * k * Math.sin(t * 7); p.y += 0.6 * k; p.z += 0.2 * k * (Math.cos(t * 7) - 1); spin = TAU * smooth(clamp01(t / 1.4)); } yaw += 0.4 * q * k; });
      yaw += 0.6 * clamp01(Math.abs(go)) * Math.sign(go); this.at[i].copy(p); o.position.copy(p); o.rotation.set(-0.45, yaw, -0.25 * go - spin, 'YXZ'); o.scale.setScalar(size * 0.85); o.updateMatrix(); const m = o.matrix.elements; for (let j = 0; j < 4; j += 1) flies.rows[j].setXYZW(i, m[j * 4], m[j * 4 + 1], m[j * 4 + 2], m[j * 4 + 3]); /* beats in bursts, and glides between them */ const glide = smooth((Math.sin(clock * 0.9 + i * 2) - 0.35) / 0.3); flies.own.setXYZW(i, mix(0.25 + 0.75 * Math.sin(clock * (16 + i) + i), 0.3 + 0.06 * Math.sin(clock * 3), glide), 1, 0, 0);
    }); flies.own.needsUpdate = true; flies.rows.forEach((r) => { r.needsUpdate = true; });
  }
  /** The worm looks out of the earth at (x, y, z), `k` of its length, and looks about. */
  peep(x, y, z, k, t) {
    if (k < 0.01) return; this.worm.visible = this.eyes.visible = true; const { o } = this, N = 13, long = 0.24 * k, top = V(); for (let i = 0; i < N; i += 1) { const q = i / (N - 1), h = q * long, lean = 0.055 * Math.sin(t * 3.2 - q * 1.8) * q * k; top.set(x + lean, y - 0.03 + h, z + 0.03 * q * k); o.position.copy(top); o.rotation.set(0, 0, 0); const r = mix(0.027, 0.03, q) * (1 + 0.07 * Math.sin(i * 2.4)); o.scale.set(r, 0.024, r); if (i === N - 1) o.scale.set(0.032, 0.03, 0.031); o.updateMatrix(); this.worm.setMatrixAt(i, o.matrix); }
    for (const s of [0, 1]) { const e = s ? 1 : -1; [[0.013, 0.012, 0.022, 0.0115], [0.014, 0.012, 0.0315, 0.0062], [0.0165, 0.0155, 0.036, 0.002]].forEach(([a, b, c, r], j) => { o.position.set(top.x + (j === 2 ? 0.011 * e + 0.003 : a * e), top.y + b, top.z + c); o.scale.setScalar(r); o.updateMatrix(); this.eyes.setMatrixAt(s * 3 + j, o.matrix); }); } this.worm.instanceMatrix.needsUpdate = this.eyes.instanceMatrix.needsUpdate = true;
  }
  /** Crumbs thrown up from (x, y, z), `t` seconds ago; `way`: where they mostly fly. */
  crumbs(x, y, z, t, { many = 14, way = [0, 0], high = 1, color = ['#4a2c1a', '#6b4427', '#35200f'], size = 0.03, own = 0, life = 0.9 } = {}) {
    if (t < 0 || t > life) return; for (let i = 0; i < many; i += 1) { const a = some(i + own, 71) * TAU, v = 0.25 + 0.55 * some(i + own, 72), up = (1.1 + 1.5 * some(i + own, 73)) * high, h = up * t - 4.6 * t * t; if (h < -0.02) continue; const k = 1 - smooth((t - life * 0.7) / (life * 0.3)), r = size * (0.5 + 0.8 * some(i + own, 74)); this.bits.add(x + (Math.cos(a) * v * 0.7 + way[0]) * t, y + h, z + (Math.sin(a) * v * 0.7 + way[1]) * t, r, r, color[i % color.length], 0.95 * k); }
  }
  /** Drops of water. */
  drops(x, y, z, t, more = {}) { this.crumbs(x, y, z, t, { color: ['#eefaff', '#bfe3f5', '#ffffff'], size: 0.026, high: 1.25, ...more }); }
  /** A soft cloud of dust that spreads and is gone. */
  puff(x, y, z, t, { r = 0.3, color = '#c8a37a', strong = 0.4, life = 1.0 } = {}) { if (t < 0 || t > life) return; const k = t / life; for (let i = 0; i < 5; i += 1) { const a = i * 1.26 + 0.4, d = r * 0.7 * Math.sqrt(k); this.bits.add(x + Math.cos(a) * d, y + 0.05 + r * 0.4 * k, z + Math.sin(a) * d * 0.5, r * (0.5 + k), r * (0.4 + 0.8 * k), color, strong * (1 - k) ** 1.5 * smooth(k * 12)); } }
  /** The soft breath of light: `k` 0 to 1. */
  breath(x, y, z, r, k, clock) { if (k > 0.01) this.glow.add(x, y, z, r * 2, r * 2, '#ffd98a', 0.34 * k * (0.85 + 0.15 * Math.sin(clock * 3))); }
  remove() { this.dot.dispose(); }
}
