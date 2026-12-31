/**
 * The girl's tongue in "Our five senses" (indriya.js): soft, pink and wet. In the open mouth it lies low behind the lip; put out it goes over the
 * lower lip and hangs a little; it can lick to the side and curl up to the nose. One small net, laid anew along its middle line in each picture.
 */
import { clamp01, mix, shady, smooth } from './indriya-stuff.js';

const ROWS = 18, COLS = 14;
export class Jeebh {
  constructor(on, stuff) {
    const g = this.g = new THREE.BufferGeometry(), n = (ROWS + 1) * (COLS + 1), index = []; this.at = new Float32Array(n * 3); const hue = new Float32Array(n * 3), look = new Uint8Array(n * 3), c = new THREE.Color();
    for (let i = 0; i <= ROWS; i += 1) for (let j = 0; j <= COLS; j += 1) { const k = i * (COLS + 1) + j, a = (j / COLS) * Math.PI * 2, top = clamp01(Math.sin(a)), mid = Math.exp(-((Math.cos(a) / 0.16) ** 2)) * top; c.set('#c65a54').lerp(new THREE.Color('#e08a80'), 0.55 * smooth(i / ROWS) * top).lerp(new THREE.Color('#a03f3f'), 0.5 * mid * (1 - 0.6 * (i / ROWS))); hue.set([c.r, c.g, c.b], k * 3); look.set([255 * mix(0.25, 1, smooth(i / ROWS / 0.55)) * (0.7 + 0.3 * top), 60, 200], k * 3); }
    for (let i = 0; i < ROWS; i += 1) for (let j = 0; j < COLS; j += 1) { const a = i * (COLS + 1) + j, b = a + COLS + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
    g.setAttribute('position', new THREE.BufferAttribute(this.at, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(hue, 3)); g.setAttribute('look', new THREE.BufferAttribute(look, 3, true)); g.setIndex(index); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.6, 0.6), 0.8); this.mesh = shady(new THREE.Mesh(g, stuff), false, true); this.mesh.visible = false; on.add(this.mesh);
  }
  /** `out` 0 to 1; `drop`: how far the jaw is down; `side` -1 to 1; `lift`: the tip goes up; `lip`: { z } where the lips meet; `low`: how high the lower lip's edge is. */
  show({ out = 0, side = 0, lift = 0, low = 0, seen = 0, round = 0 }, z) { /* in a round mouth it is narrow and lies further back */ z -= 0.15 * round; low += 0.06 * round; const slim = 1 - 0.3 * round, inside = 1 - smooth(clamp01(out * 2)); /* inside the mouth the sun does not reach it */ { const lit = 1 - (0.22 + 0.38 * round) * inside, C = this.g.getAttribute('color'); /* in its own colours: its stuff is that of her arms too */ this.hue ??= C.array.slice(); if (Math.abs(lit - (this.lit ?? 1)) > 0.004) { this.lit = lit; for (let q = 0; q < C.array.length; q += 1) C.array[q] = this.hue[q] * lit; C.needsUpdate = true; } }
    this.mesh.visible = seen > 0.03; if (!this.mesh.visible) return; /* the edge of the lower lip */ const L = -0.545 - low, rest = [[0, L + 0.0, z - 0.36], [0, L + 0.075, z - 0.24], [0, L + 0.05, z - 0.1], [0, L - 0.005, z - 0.055]], far = [[0, L - 0.0, z - 0.3], [0.08 * side * out, L + 0.075, z - 0.04], [0.2 * side * out, L + 0.05 + 0.12 * lift, z + 0.125], [0.36 * side * out, L - 0.13 + 0.36 * lift, z + 0.12 - 0.03 * lift]], P = rest.map((p, i) => p.map((v, q) => mix(v, far[i][q], smooth(out))));
    const line = (k) => { const m = 1 - k; return [0, 1, 2].map((q) => m ** 3 * P[0][q] + 3 * m * m * k * P[1][q] + 3 * m * k * k * P[2][q] + k ** 3 * P[3][q]); };
    for (let i = 0; i <= ROWS; i += 1) {
      const k = 1 - (1 - i / ROWS) ** 1.5, p = line(k), a = line(Math.max(0, k - 0.03)), b = line(Math.min(1, k + 0.03)), t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t) || 1; t.forEach((v, q) => { t[q] = v / l; }); const n = [0, t[2], -t[1]], nl = Math.hypot(...n) || 1, tip = Math.sqrt(Math.max(0, 1 - clamp01((k - 0.66) / 0.34) ** 2.3)), w = mix(0.13, 0.108, k) * mix(0.75, 1, smooth(k / 0.3)) * tip * mix(1, 0.94, out) * 0.9 * slim + 0.0005, h = mix(0.05, 0.026, k) * Math.sqrt(tip);
      for (let j = 0; j <= COLS; j += 1) { const s = (j / COLS) * Math.PI * 2, x = Math.cos(s), y = Math.sin(s), groove = 0.012 * Math.exp(-((x / 0.2) ** 2)) * clamp01(y) * tip, up = h * Math.sign(y) * Math.abs(y) ** 0.8 - groove - 0.012 * x * x * (1 - k) * 0; this.at.set([p[0] + x * w, p[1] + (n[1] / nl) * up, p[2] + (n[2] / nl) * up], (i * (COLS + 1) + j) * 3); }
    }
    this.g.getAttribute('position').needsUpdate = true; this.g.computeVertexNormals(); const N = this.g.getAttribute('normal'); for (let i = 0; i <= ROWS; i += 1) { const a = i * (COLS + 1), b = a + COLS; for (let q = 0; q < 3; q += 1) { const v = N.array[a * 3 + q] + N.array[b * 3 + q]; N.array[a * 3 + q] = v; N.array[b * 3 + q] = v; } }
  }
  remove() { this.g.dispose(); }
}
