/**
 * The small lights of "Day and night" (jheel.js): four lamps that swim on the lake, one more is lit by each right answer of the
 * game; fireflies before the veranda; a star that falls; stars that join to a picture when they are touched; and the birds that
 * fly home in the evening. All but the lamps' bowls and the birds are soft round spots in one drawing call.
 *
 * The lamps swim more than three metres from the shore, so no hand and no sleeve is ever near a flame. Registers nothing.
 */
import { finished, softDot, sprites, turned } from './finish-kit.js';
import { TAU, WATER, after, clamp01, mix, quiet, smooth, some } from './jheel-stuff.js';

/** Where the lamps swim: x, z. */
export const LAMPS = [[-1.32, -6.6], [-0.42, -7.3], [-2.35, -7.5], [0.35, -8.2]];
/** Two pictures the stars can join to: places in degrees to the side and up, and which of them are joined. A kite, and a fish. */
const JOINED = [
  { at: [[-3, 33], [4.5, 26.5], [-1, 17.5], [-9, 25.5], [2.6, 13.5], [-1.2, 10.8]], lines: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [3, 1], [2, 4], [4, 5]] },
  { at: [[-12, 24], [-7, 29], [0, 29], [4.5, 24.5], [0, 20], [-7, 19.6], [9, 29.5], [9, 19.5]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [3, 6], [6, 7], [7, 3]] },
];
const RAD = Math.PI / 180, FAR = 40, BIRDS = 7;

export class Lamps {
  constructor(root, set, eye) {
    this.eye = eye; this.glow = sprites(230, softDot(), { order: 6, glow: 0.85 }); set.add(this.glow.mesh); this.sky = sprites(120, softDot(), { order: -55, glow: 1 }); this.sky.mesh.position.copy(eye); root.add(this.sky.mesh); this.sky.mesh.material.depthTest = false; this.lit = [0, 0, 0, 0];
    const bowl = finished([{ geometry: turned([[0.17, 0.06, 0], [0.185, 0.07, 0], [0.16, 0.05, 0], [0.09, 0.012, 0], [0, 0.0, 0]], { across: 14, rows: 4 }), color: '#b5622f', kind: 'clay' }, { geometry: turned([[0.24, 0.03, 0.12], [0.26, 0.028, 0.12], [0.16, -0.004, 0.05], [0, -0.012, 0]], { across: 18, rows: 3, folds: 6 }), color: '#4d7a3a', kind: 'fine' }, { geometry: new THREE.CylinderGeometry(0.006, 0.006, 0.05, 5), matrix: new THREE.Matrix4().makeTranslation(0, 0.06, 0), color: '#f3e6c8', kind: 'cloth' }], { casts: false });
    this.bowls = LAMPS.map((_, i) => { const m = i ? new THREE.Mesh(bowl.geometry, bowl.material) : bowl; m.userData = { castShadow: false, receiveShadow: false }; set.add(m); return m; });
    const g = this.net = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BIRDS * 10 * 3), 3)); const index = []; for (let i = 0; i < BIRDS; i += 1) { const o = i * 10; index.push(o, o + 1, o + 2, o, o + 2, o + 7, o + 1, o + 3, o + 2, o, o + 4, o + 5, o, o + 5, o + 7, o + 4, o + 6, o + 5, o + 8, o + 7, o + 9); } g.setIndex(index); this.birds = quiet(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#2b2238', side: THREE.DoubleSide, fog: false }))); this.birds.frustumCulled = false; this.birds.renderOrder = -29; root.add(this.birds);
  }
  /** `lit`: how far each lamp is alight; `dark`: how far it is night; `fly`: how many of the fireflies are out (0 to 1), and `rest`: { p, k } where one of them sits; `fall`: seconds since a star fell; `quietAt`: how freely a light may shine at a place of the room (not over the word or the cards), `off`: where the set stands. */
  show({ lit, dark, clock, touch, water, fly = 0, rest = null, fall = -1, home = -1, quietAt = () => 1, off = { x: 0, y: 0, z: 0 } }) {
    const { glow, sky } = this; glow.begin(); sky.begin(); this.lit = lit; void water;
    LAMPS.forEach(([x, z], i) => { const y = WATER + 0.012 + 0.012 * Math.sin(clock * 0.8 + i * 2), k = lit[i], m = this.bowls[i], drift = 0.06 * Math.sin(clock * 0.21 + i * 1.7); m.position.set(x + drift, y, z); m.rotation.set(0.02 * Math.sin(clock * 0.9 + i), i * 1.3 + clock * 0.03, 0.02 * Math.cos(clock * 0.7 + i)); m.scale.setScalar(1.35); if (k <= 0.01) return; const f = k * (1 + 0.06 * Math.sin(clock * 9 + i * 3) + 0.04 * Math.sin(clock * 15.3 + i)), px = x + drift, py = y + 0.17;
      glow.add(px, py, z + 0.02, 0.085 * f, 0.2 * f, '#ffb347', 1); glow.add(px, py - 0.015, z + 0.03, 0.045 * f, 0.11 * f, '#fff2c0', 1); glow.add(px, py, z, 0.75 * f, 0.75 * f, '#ff8f2e', mix(0.22, 0.5, dark)); /* its light on the water comes towards us */ for (let q = 0; q < 6; q += 1) { const w = 0.2 - q * 0.018 + 0.05 * Math.sin(clock * 1.9 + q * 1.8 + i), d = 0.42 + q * 0.2; glow.add(px + 0.025 * Math.sin(clock * 2.3 + q * 2 + i), WATER + 0.012, z + d, w * f, 0.05, '#ff9c3c', mix(0.12, 0.62, dark) * (1 - q / 7) * k); } });
    if (fly > 0.01) for (let i = 0; i < 17; i += 1) { const own = some(i, 141), here = clamp01(fly * 1.6 - own * 0.6), a = clock * (0.22 + 0.2 * some(i, 142)) + i * 2.1, blink = smooth(0.5 + 0.62 * Math.sin(clock * (0.9 + 0.7 * some(i, 143)) + i * 3.7)); let x = mix(-3.4, 2.3, some(i, 144)) + 0.34 * Math.sin(a), y = 0.12 + 0.95 * some(i, 145) + 0.16 * Math.sin(a * 1.7 + i), z = mix(-3.6, -5.6, some(i, 146)) + 0.25 * Math.cos(a), b = blink; if (i === 0 && rest) { x = mix(x, rest.p[0], rest.k); y = mix(y, rest.p[1], rest.k); z = mix(z, rest.p[2], rest.k); b = mix(b, 0.75 + 0.25 * Math.sin(clock * 2.2), rest.k); } const s = here * quietAt(x + off.x, y + off.y, z + off.z) * (0.35 + 0.65 * b); glow.add(x, y, z, 0.26 * s, 0.26 * s, '#b6e63e', 0.5 * b * here); glow.add(x, y, z + 0.004, 0.055 * s, 0.055 * s, '#f6ffc0', b * here); }
    if (fall > 0 && fall < 1.3) { const k = fall / 1.05; for (let q = 0; q < 26; q += 1) { const e = k - q * 0.011; if (e <= 0 || e > 1) continue; const [x, y, z] = this.at(mix(9, -13, e), mix(38, 19.5, e ** 1.15)), fade = (1 - q / 26) ** 1.5 * Math.min(1, (1 - k) * 4 + 0.05) * Math.min(1, k * 8) * quietAt(x + this.eye.x, y + this.eye.y, z + this.eye.z), s = q ? 0.36 * fade : 0.9 * quietAt(x + this.eye.x, y + this.eye.y, z + this.eye.z); sky.add(x, y, z, s, s, q ? '#cfe0ff' : '#ffffff', fade); } }
    touch?.of('sky', (n, t) => { const J = JOINED[n], gone = 1 - smooth((t - 3.0) / 0.9); J.at.forEach(([a, e], i) => { const [x, y, z] = this.at(a, e), k = smooth((t - i * 0.05) / 0.18) * gone, s = 1.5 * k * (1 + 0.15 * Math.sin(t * 6 + i)); sky.add(x, y, z, s, s, '#ffe9a8', k); sky.add(x, y, z, s * 0.4, s * 0.4, '#ffffff', k); }); J.lines.forEach(([p, q], i) => { const k = smooth((t - 0.15 - i * 0.12) / 0.3), A = this.at(...J.at[p]), B = this.at(...J.at[q]); if (k <= 0) return; const dx = (B[0] - A[0]) * k, dy = (B[1] - A[1]) * k, dz = (B[2] - A[2]) * k; sky.add(A[0] + dx / 2, A[1] + dy / 2, A[2] + dz / 2, Math.hypot(dx, dy) * 1.12, 0.3, '#ffd66b', 0.85 * gone, Math.atan2(dy, dx)); }); });
    glow.end(); sky.end(); this.fly(home, clock);
  }
  at(a, e) { return [Math.sin(a * RAD) * Math.cos(e * RAD) * FAR, Math.sin(e * RAD) * FAR, -Math.cos(a * RAD) * Math.cos(e * RAD) * FAR]; }
  /** The birds go home from right to left, low over the ridge and always under the word; `t`: seconds since they came. */
  fly(t, clock) {
    const on = t > 0 && t < 11; this.birds.visible = on; if (!on) return; const P = this.net.getAttribute('position'), { eye } = this; for (let i = 0; i < BIRDS; i += 1) { const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1, k = (t - row * 0.34 - (i % 2) * 0.12) / 9.2, a = mix(16, -58, k) * RAD, e = (12.4 + side * row * 0.85 + 1.2 * Math.sin(k * 5 + 1) - 5.2 * k) * RAD, r = 15 + row * 0.5, x = eye.x + Math.sin(a) * r, y = eye.y + Math.tan(e) * r, z = eye.z - Math.cos(a) * r, beat = Math.sin(clock * 7.2 + i * 1.3), up = 0.2 * beat + 0.05, s = 0.95 * after(k, 0, 0.06) * (1 - after(k, 0.94, 0.06)), o = i * 10; const put = (n, w, h, f = 0) => P.setXYZ(o + n, x + (Math.cos(a) * w - Math.sin(a) * f) * s, y + h * s, z + (Math.sin(a) * w + Math.cos(a) * f) * s), bend = 0.10 + 0.17 * beat; /* a thin bow of two wings, as birds are seen far off; the body between them */ put(0, 0, 0.045); put(1, 0.27, bend + 0.045); put(2, 0.25, bend); put(3, 0.62, bend * 0.55 - 0.05 * beat); put(4, -0.27, bend + 0.045); put(5, -0.25, bend); put(6, -0.62, bend * 0.55 - 0.05 * beat); put(7, 0.03, -0.045); put(8, -0.13, 0.012); put(9, 0.11, 0.0); }
    P.needsUpdate = true; void TAU;
  }
  remove() { this.glow.dispose(); this.sky.dispose(); this.glow.mesh.removeFromParent(); this.sky.mesh.removeFromParent(); this.bowls[0].geometry.dispose(); for (const m of [...this.bowls, this.birds]) m.removeFromParent(); this.net.dispose(); this.birds.material.dispose(); }
}
