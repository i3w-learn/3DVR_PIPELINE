/**
 * Three soft things that come and go in "Aloo Kachaloo": the end of her sari with which
 * she wipes his tear, the cushion that the brinjals throw him in the second round, and
 * the great blanket she draws up over them all for the night. Where each is, is a sum of
 * the second of the step.
 */
import { finished } from './finish-kit.js';
import { net } from './jadu-face.js';
import { clamp01, mix, smooth, some } from './sawan-stuff.js';
import { TOP } from './chauka-place.js';
import { BASKET } from './chauka-tokri.js';
import { CUSHION, drawn, landing, SLOT } from './chauka-acts.js';
import { after, launch, ring } from './chauka-song.js';

const V = () => new THREE.Vector3(), A = V(), B = V(), C = V(), D = V();
const LONG = 12, WIDE = 6, DOWN = 9, ACROSS = 34;

export class Soft {
  constructor(set) {
    this.set = set; const put = (m) => { m.visible = false; set.add(m); return m; };
    // A cushion: full in the middle, its four corners drawn out, a seam round it.
    const g = new THREE.SphereGeometry(1, 22, 12), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z) || 1, e = Math.max(0.5, Math.abs(x / r) ** 5 + Math.abs(z / r) ** 5) ** -0.2, k = r ** 0.55, w = 1 + 0.05 * Math.cos(4 * Math.atan2(x, z) + Math.PI) * k, fold = 0.006 * Math.sin(Math.atan2(x, z) * 13) * k * (1 - k) * 4; p.setXYZ(i, (x / r) * e * k * 0.235 * w, y * CUSHION * 0.62 * (1 - 0.55 * k ** 5) + fold, (z / r) * e * k * 0.2 * w); } g.computeVertexNormals(); g.userData.spread = [1.1, 0.5];
    this.cushion = put(finished([{ geometry: g, color: '#1f7f80', kind: 'cloth', shade: [0.8, 1.06], print: { of: 'chaukaButi', w: 0.09, h: 0.09 } }]));
    this.rug = put(finished([{ geometry: net(DOWN, ACROSS, (i, j) => [j / ACROSS, -i / DOWN, 0], { spread: [1.5, 0.42] }), color: '#e0a030', kind: 'cloth', shade: [0.86, 1.05], print: { of: 'chaukaTanka', w: 0.11, h: 0.11 } }], { casts: false })); this.rug.material.side = THREE.DoubleSide; this.rug.frustumCulled = false; this.k = -1;
    const strip = (cols) => net(LONG, cols, (i, j) => [j / 10, -i / LONG, 0], { spread: [0.1, 0.5] }); this.end = put(finished([{ geometry: strip(WIDE), color: '#dd8b9f', kind: 'fine', shade: [0.86, 1.05], print: { of: 'chaukaButi', w: 0.07, h: 0.07 } }, { geometry: strip(1), color: '#c4923a', kind: 'silk', shade: [0.92, 1.06] }], { casts: false })); this.end.material.side = THREE.DoubleSide; this.end.frustumCulled = false;
  }

  /** The cushion of step `n` at second `t`: [x, y, z, tipped, how large, how high]. */
  cushionAt(step, t) {
    const [X, Z] = landing(step.act === 'all'), low = TOP + CUSHION * 0.5; if (step.act === 'bye') return [SLOT[0] + 0.02, TOP + BASKET.bed + 0.34, SLOT[1] - 0.2, 1.15, 1, 1]; if (step.act !== 'all') return [X, low, Z, 0, 0, 1];
    const w = step.lines[6].words, go = w[2][0] - 0.42, there = w[4][0] - 0.3, k = clamp01((t - go) / (there - go)), q = launch(k), sat = after(t, w[4][0] - 0.12, 0.08) * (1 - after(t, step.lines[7].words[2][0] + 0.45, 0.4)); return [mix(BASKET.x - 0.5, X, q), mix(TOP + 0.3, low, q) + 4 * 0.3 * q * (1 - q), mix(BASKET.z + 0.2, Z, q), 5.2 * (1 - q), smooth(k * 5), 1 - 0.3 * sat - ring(t, w[4][0] - 0.1, 0.25, 16, 5) - ring(t, there, 0.2, 18, 7)];
  }

  show(play, i, t) {
    const { cushion, rug } = this, step = play.plan.steps[i], [x, y, z, tip, size, high] = play.flow(i, t, (n, at) => this.cushionAt(play.plan.steps[n], at)), hop = step.act === 'bye' && t < 1.4 && play.origin(i) ? 0.45 * Math.sin(Math.PI * smooth(t / 1.4)) : 0;
    cushion.visible = size > 0.02; if (cushion.visible) { cushion.position.set(x, y + hop - 0.5 * CUSHION * (1 - high) * 0.6, z); cushion.rotation.set(tip, 0.25, 0); cushion.scale.set(size * (1 + 0.35 * (1 - high)), size * high, size * (1 + 0.35 * (1 - high))); }
    // The blanket: over the front of the rim, and as far up as she has drawn it.
    const k = step.act === 'bye' ? drawn(t) : 0, hang = step.act === 'bye' ? after(t, 0.55, 0.6) : 0; rug.visible = hang > 0.02; if (rug.visible && Math.abs(k + hang * 7 - this.k) > 0.0015) { this.k = k + hang * 7; this.spread(k, hang); }
    this.wipe(play.mummy);
  }
  spread(k, hang) {
    const p = this.rug.geometry.getAttribute('position'), { w, d, high } = BASKET; let n = 0;
    for (let i = 0; i <= DOWN; i += 1) for (let j = 0; j <= ACROSS; j += 1) {
      const u = (j / ACROSS) * 2 - 1, s = i / DOWN, x = 0.69 * u, rim = d * (1 - Math.abs(x / w) ** 2.35) ** (1 / 2.35), him = Math.exp(-(((x - 0.14) / 0.23) ** 2)), wave = Math.sin(x * 23 + 1) + 0.6 * Math.sin(x * 41);
      A.set(x * mix(1, 0.97, k), mix(high + 0.06, 0.4 + 0.02 * him + 0.006 * Math.sin(x * 9), k), mix(rim - 0.05, 0.25 + 0.15 * him, k)); B.set(x, high + mix(0.1, 0.155, k), mix(rim - 0.03, rim - 0.11, k)); const out = 0.045 * smooth((x + 0.2) / 0.12); C.set(x, high + 0.125 + 0.5 * out, rim + 0.075 + 1.4 * out); D.set(x * 1.01, high + 0.028 - 0.16 * hang * (1 + 0.08 * Math.sin(x * 5)), rim + 0.06 + out + 0.01 * wave * hang);
      // A soft line through the four: from the turned edge above to the hem below.
      const a = (1 - s) ** 3, b = 3 * s * (1 - s) ** 2, c = 3 * s * s * (1 - s), e = s ** 3, roll = 0.013 * Math.exp(-(((s - 0.07) / 0.05) ** 2)), fold = 0.007 * wave * Math.sin(Math.PI * s) + roll; p.setXYZ(n, BASKET.x + A.x * a + B.x * b + C.x * c + D.x * e, TOP + A.y * a + B.y * b * 1.0 + C.y * c + D.y * e + fold, BASKET.z + A.z * a + B.z * b + C.z * c + D.z * e + fold); n += 1;
    }
    p.needsUpdate = true; this.rug.geometry.computeVertexNormals();
  }
  /** From her waist to her hand; the last bit hangs out of it. */
  wipe(her) {
    const w = her.own?.wipe ?? 0, { end } = this; end.visible = w > 0.03; if (!end.visible) return; const p = end.geometry.getAttribute('position'); her.turn.updateWorldMatrix(true, true); her.dressed.localToWorld(A.set(-0.12, -0.16, 0.34)); this.set.worldToLocal(A); const { hand } = her.arms[0]; hand.localToWorld(B.set(-0.01, -her.palm * 0.55, her.palm * 0.16)); this.set.worldToLocal(B); C.copy(B).sub(A).normalize(); let n = 0;
    for (const [from, to, cols, off] of [[-1, 0.78, WIDE, 0], [0.74, 1, 1, 0.002]]) for (let i = 0; i <= LONG; i += 1) for (let j = 0; j <= cols; j += 1) { const s = i / LONG, u = mix(from, to, j / cols), k = Math.min(1, s / 0.8), over = Math.max(0, s - 0.8) / 0.2, wide = mix(0.075, 0.018, smooth(k)) + 0.05 * smooth(over), f = 0.007 * Math.sin(u * 5 + s * 4 + some(j, 3)); D.lerpVectors(A, B, k * w); p.setXYZ(n, D.x + 0.35 * u * wide + 0.02 * over, D.y - 0.1 * Math.sin(Math.PI * k) * w + u * wide * 0.9 - 0.085 * over * w, D.z + f + off + 0.03 * Math.sin(Math.PI * k) + 0.012 * over); n += 1; }
    p.needsUpdate = true; end.geometry.computeVertexNormals();
  }
  dispose() { for (const m of [this.cushion, this.rug, this.end]) m.removeFromParent(); }
}
