/**
 * THE BOAT of "Air around us" (purvai.js): a small wooden sailing boat with one tall sail of real cloth (purvai-kapda.js). The sail hangs in folds while the
 * air is still, shivers when the first wind comes, bellies out when it is full; then the boat leans and goes. A fisherman sits at the helm. Registers nothing.
 */
import { SEA } from './purvai-naksha.js';
import { Mould } from './purvai-saancha.js';
import { Sheets, clothStuff } from './purvai-kapda.js';
import { V, clamp01, mix, quiet, smooth } from './purvai-stuff.js';

const N = 10, M = 14, MAST = 5.0, FOOT = 2.35, TACK = 0.95;
export class Naav {
  constructor(on, map) {
    Mould.fine = 0.5; this.group = new THREE.Group(); this.group.rotation.order = 'YXZ'; on.add(this.group); const s = new Mould(), hull = []; for (let i = 0; i <= 10; i += 1) { const k = i / 10, z = mix(-1.75, 2.15, k), w = 0.66 * Math.min(1, (0.62 + 1.1 * k)) * Math.sqrt(Math.max(0.0004, 1 - clamp01((k - 0.42) / 0.58) ** 2.4)), sheer = 0.16 * (2 * k - 0.85) ** 2 + (k > 0.7 ? 0.35 * (k - 0.7) : 0); hull.push([z, w, sheer, k]); }
    /* planks: from the keel to the gunwale, outside and inside */ const p = [], hue = [], ix = [], R = 7, side = (inner) => { const first = p.length / 3; hull.forEach(([z, w, sheer, k]) => { for (let j = -R; j <= R; j += 1) { const a = Math.abs(j) / R, x = Math.sign(j) * w * (inner ? 0.93 : 1) * Math.sin(Math.min(1, a * 1.02) * Math.PI / 2) ** 0.8, y = -0.36 * (1 - 0.45 * k ** 3) + (0.80 + sheer) * a ** 1.9 + (inner ? 0.05 : 0); p.push(x, y, z); hue.push(a > 0.93 ? '#6b4526' : inner ? (j % 2 ? '#8f6a44' : '#9a744c') : a > 0.62 ? (a > 0.80 ? '#2f6f86' : '#e3d3ad') : j % 2 ? '#7c4f2d' : '#875833'); } }); const w = R * 2 + 1; for (let i = 0; i < hull.length - 1; i += 1) for (let j = 0; j < w - 1; j += 1) { const q = first + i * w + j, r = q + w; ix.push(...(inner ? [q, r, q + 1, q + 1, r, r + 1] : [q, q + 1, r, q + 1, r + 1, r])); } }; side(false); side(true);
    { const g = new THREE.BufferGeometry(), end = p.length / 3, w = R * 2 + 1; for (let j = 0; j < w; j += 1) { p.push(p[j * 3], p[j * 3 + 1], p[j * 3 + 2]); hue.push(Math.abs(j - R) > 5 ? '#2f6f86' : '#7c4f2d'); } for (let j = 1; j < w - 1; j += 1) ix.push(end, end + j + 1, end + j); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(hue.flatMap((_, i) => [i, 0]), 2)); g.setIndex(ix); g.computeVertexNormals(); s.add(g, (x, y, z, u) => hue[Math.round(u)], { rough: 0.62 }); }
    for (const z of [-1.0, 0.15, 1.05]) s.add(new THREE.BoxGeometry(1.12 * (z > 1 ? 0.8 : 1), 0.05, 0.24).translate(0, 0.24, z), '#a57b4e', { rough: 0.8 }); s.tube([0, -0.25, 0.75], [0, MAST + 0.25, 0.70], 0.055, '#a8763f', { r2: 0.030, across: 9, rough: 0.6 }); s.tube([0.30, 0.42, -1.75], [0.05, 0.62, -1.05], 0.020, '#a8763f', { across: 6 }); s.person([0.10, 0.48, -1.18], 0.62, { shirt: '#c98a35', cap: '#efe4cc', turn: 0.35 });
    for (const o of [1, -1]) s.tube([o * 0.60, 0.52, 0.5], [0, MAST, 0.70], 0.007, '#5f5040', { across: 4 }); s.tube([0, 0.78, 2.1], [0, MAST, 0.70], 0.007, '#5f5040', { across: 4 }); this.hull = quiet(s.mesh()); Mould.fine = 1; this.group.add(this.hull);
    const b = new Mould(); b.tube([0, 0, 0], [0, 0, -FOOT - 0.12], 0.032, '#b58448', { across: 8 }); this.boom = quiet(b.mesh()); this.boom.position.set(0, TACK, 0.70); this.boom.rotation.order = 'YXZ'; this.group.add(this.boom); const S = this.sheets = new Sheets(); this.sail = S.add(N, M, { cell: 6, thick: 1.5 }); this.stuff = clothStuff(map); this.cloth = quiet(S.mesh(this.stuff)); this.group.add(this.cloth);
  }
  /** `at`: [x, z]; `yaw`: where its bow points (0 is +z); `lean`: how far it heels; `fill`: 0 the sail hangs, 1 round and full; `out`: how far the boom is let out; `hoist`: 0 lowered to 1 up. */
  pose({ at, yaw = 1.57, lean = 0, fill = 0, out = 0.5, hoist = 1, clock = 0, rock = 1, luff = 0 }) {
    const g = this.group, bob = 0.028 * Math.sin(clock * 1.35) * rock; g.position.set(at[0], SEA + 0.07 + bob - 0.05 * Math.abs(lean), at[1]); g.rotation.set(0.018 * Math.sin(clock * 1.1 + 1) * rock - 0.03 * fill, yaw, lean + 0.022 * Math.sin(clock * 0.95) * rock); const swing = out + 0.04 * (1 - fill) * Math.sin(clock * 1.7); this.boom.rotation.set(-0.05, swing, 0); const S = this.sheets, s = this.sail, B = V(-Math.sin(swing), 0, -Math.cos(swing)), W = V(-Math.cos(swing), 0, Math.sin(swing)).multiplyScalar(-1), top = (MAST - TACK - 0.15) * mix(0.10, 1, hoist);
    for (let i = 0; i <= N; i += 1) for (let j = 0; j <= M; j += 1) { const u = i / N, v = 1 - j / M /* 0 foot, 1 head */, wide = FOOT * (1 - v) ** 0.92 + 0.10, x = u * wide, belly = fill * 0.40 * Math.sin(Math.PI * u ** 0.72) * Math.sin(Math.PI * clamp01(v * 0.92 + 0.06)) ** 0.75, flap = (1 - fill) * (0.05 + 0.22 * luff) * u * Math.sin(clock * (2.0 + 7.5 * luff) - u * 5.2 - v * 2.5) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1))), leech = fill * 0.030 * u * u * Math.sin(clock * 11 - v * 12), bunch = (1 - hoist) * 0.13 * Math.sin(j * 2.1 + i * 0.7), d = belly + flap + leech + bunch, droop = 0.10 * (1 - hoist) * Math.cos(j * 1.7); S.put(s, i, j, B.x * x + W.x * d, TACK + 0.04 + v * top + 0.03 * u * (1 - v) - droop, 0.70 + B.z * x + W.z * d); } S.turned(s); S.done(); this.stuff.userData.u.slack.value = 1 - fill; void smooth;
  }
  /** Where the middle of the sail is. */
  get heart() { return V(0, 2.2, 0.1).applyMatrix4(this.group.matrixWorld); }
  remove() { for (const m of [this.hull, this.boom, this.cloth]) { m.geometry.dispose(); m.material.dispose(); } this.group.removeFromParent(); }
}
