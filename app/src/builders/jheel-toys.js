/**
 * The ball and the kite of "Day and night" (jheel.js), and the ways they go. The ball flies from hands to hands in true
 * bows, and the last throw goes high over her head into the lake, where the water is free to be seen: a splash, rings, and there it bobs. The kite is an Indian one of
 * paper, high over the lake, with its line in the hands of the boy. Registers nothing.
 */
import { finished } from './finish-kit.js';
import { ground } from './jheel-stuff.js';
import { PLAY } from './jheel-kids.js';
import { TAU, WATER, after, clamp01, mix, numbers, quiet, smooth, track } from './jheel-stuff.js';

const R = 0.135, FLIGHT = 0.95, HOLD = 0.5;
/** Where the last throw comes down, and where the ball floats to; where it lies before they play. */
const WET = [-2.3, -6.55], BACK = [-2.22, -5.58], LIES = [-0.5, -3.1];
/** The last throw goes high over her head: how high its bow is, in metres, and how long it flies. */
const HIGH = 1.95, LONG = 1.5;
/** From one to the other it goes with a bounce on the grass between them, so that it never passes before a face: its height at `k` of the way from `a` to `b`, with the ground at `f`; SOFT is how gently it leaves and comes. */
const SOFT = 0.3, bounce = (a, b, f, k) => { const x = Math.abs(k - 0.5) * 2, from = k < 0.5 ? a : b, u = 1 - x; return from - (from - f) * (SOFT * u + (1 - SOFT) * u * u); };

export class Ball {
  constructor(set) {
    const g = new THREE.SphereGeometry(R, 28, 20), hues = ['#d8402f', '#f3e6c8', '#1f7d86', '#f3e6c8', '#e8a02c', '#f3e6c8']; const parts = []; for (let i = 0; i < 6; i += 1) parts.push({ geometry: new THREE.SphereGeometry(R, 3, 12, (i / 6) * TAU, TAU / 6), color: hues[i], kind: 'satin', shade: [0.96, 1.03] }); for (const s of [-1, 1]) parts.push({ geometry: new THREE.SphereGeometry(R * 1.004, 14, 1, 0, TAU, 0, 0.3), matrix: new THREE.Matrix4().makeRotationX(s > 0 ? 0 : Math.PI), color: '#d8402f', kind: 'satin' }); g.dispose();
    this.mesh = finished(parts, { casts: true }); set.add(this.mesh); this.wet = WET; this.w = [0, 1].map((w) => this.hands(w)); const [one, two] = this.w; this.turf = ground((one[0] + two[0]) / 2, (one[2] + two[2]) / 2) + R * 0.96; /* where it bounces */
  }
  /** Before the breast of a player, and a little to the side of the other one, so that the ball never flies through a head. */
  hands(w) { const p = PLAY[w], k = w ? 0.46 : 0.39, a = w ? p.turn - 0.42 : p.turn + 0.1; return [p.x + Math.sin(a) * k, w ? 0.7 : 0.85, p.z + Math.cos(a) * k]; }
  times(step, play) { const all = []; let at = play - 0.1; for (let n = 0; n < 4; n += 1) { const from = n % 2, wet = n === 3; all.push({ at, from, to: wet ? -1 : 1 - from, lands: at + (wet ? LONG : FLIGHT) }); at += FLIGHT + HOLD; } return { throws: all, splash: all.at(-1).lands }; }
  holder(step, t, play) { const T = this.times(step, play ?? this.play ?? 1.3).throws; if (t < T[0].at) return t > 0.45 ? 0 : -1; for (const [n, c] of T.entries()) { if (t < c.lands) return -1; if (t < (T[n + 1]?.at ?? c.lands)) return c.to; } return -1; }
  /** In the hands: they give way when it comes, and draw back before they throw, so that it never stops or starts at once. Before throw `n`. */
  sway(T, n, t) {
    const speed = (c, end) => { const a = this.w[c.from], b = c.to < 0 ? [WET[0], WATER, WET[1]] : this.w[c.to], L = c.lands - c.at; return a.map((v, q) => (q !== 1 ? b[q] - v : c.to < 0 ? b[q] - v + HIGH * 4 * (end ? -1 : 1) : 2 * SOFT * (end ? b[1] - this.turf : this.turf - v)) / L); }, was = T[n - 1], c = T[n], at = this.w[c.from], out = [...at];
    if (was) { const k = clamp01((t - was.lands) / 0.4), v = speed(was, true); for (let q = 0; q < 3; q += 1) out[q] += v[q] * 0.4 * k * (1 - k) ** 2; } { const k = clamp01((t - c.at + 0.4) / 0.4), v = speed(c, false); for (let q = 0; q < 3; q += 1) out[q] += v[q] * 0.4 * k * k * (k - 1); } return out;
  }
  /** Where it is at second `t` of step `i`: { p, d: seconds from the nearest hands, spin, wet }. */
  at(i, t) {
    const lies = [LIES[0], ground(...LIES) + R * 0.96, LIES[1]], step = this.plan.steps[i], play = this.plan.steps.findIndex((s) => s.act === 'play'); if (i < play) return { p: lies, d: 9, spin: 0 }; if (i > play) return { p: [BACK[0], WATER + R * 0.3, BACK[1]], d: 9, spin: 9, wet: 1, gone: i > play + 0 };
    const T = this.times(step, this.play).throws; if (t < T[0].at) { const k = smooth((t - 0.25) / 0.65), h = this.sway(T, 0, t); return { p: lies.map((v, n) => mix(v, h[n], k) + (n === 0 ? 0.12 * Math.sin(Math.PI * k) : 0)), d: 1 - k, spin: k }; }
    for (const [n, c] of T.entries()) { const a = this.w[c.from], b = c.to < 0 ? [WET[0], WATER, WET[1]] : this.w[c.to]; if (t < c.at) return { p: this.sway(T, n, t), d: 0, spin: n * 4 }; if (t < c.lands) { const k = (t - c.at) / (c.lands - c.at); return { p: a.map((v, q) => (q !== 1 ? mix(v, b[q], k) : c.to < 0 ? mix(v, b[q], k) + HIGH * 4 * k * (1 - k) : bounce(v, b[q], this.turf, k))), d: Math.min(t - c.at, c.lands - t) * 1.6, spin: n * 4 + k * 4 }; } }
    const s = t - T.at(-1).lands, k = smooth(s / 5.6), bob = Math.exp(-s * 0.9) * 0.09 * Math.cos(s * 6.2) - 0.16 * Math.exp(-s * 5); return { p: [mix(WET[0], BACK[0], k), WATER + R * 0.3 + bob + 0.008 * Math.sin(t * 1.7), mix(WET[1], BACK[1], k)], d: 9, spin: 16 + s * 0.35, wet: 1 };
  }
  show(i, t, at, kick = 0) { const { mesh } = this; mesh.position.set(at.p[0], at.p[1] + kick, at.p[2]); mesh.rotation.set(at.spin * 1.7, 0.4 + at.spin * 0.3, 0.5 + at.spin * 0.6); void i; void t; void quiet; }
  remove() { this.mesh.geometry.dispose(); this.mesh.removeFromParent(); }
}

/** The kite: paper on two sticks, a small tail; it stands in the wind and now and then dips. It stands over the gap between the two, so its line goes up through free air and never before a face. */
export class Kite {
  constructor(set) {
    const g = new THREE.BufferGeometry(), N = 8, p = [], c = [], index = [], RED = [0.85, 0.16, 0.12], GOLD = [0.96, 0.66, 0.12], BLUE = [0.08, 0.38, 0.55]; /* The paper: four fields, a blue heart and a blue edge. */ this.paper = numbers(256, 256, (u, v) => { const x = u - v, y = u + v - 1, ring = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)); return [...(ring > 0.455 || ring < 0.12 ? BLUE : x * y > 0 ? RED : GOLD), 1]; }, { srgb: true }); for (let i = 0; i <= N; i += 1) for (let j = 0; j <= N; j += 1) { const u = i / N, v = j / N, x = (u - v) * 0.5, y = (u + v - 1) * 0.5; p.push(x, y, -0.16 * (x * x * 3.2) + 0.03 * (0.25 - y * y)); c.push(u, v); if (i < N && j < N) { const o = i * (N + 1) + j; index.push(o, o + N + 1, o + 1, o + 1, o + N + 1, o + N + 2); } }
    for (let k = 0; k < 6; k += 1) { const o = p.length / 3, y = -0.5 - k * 0.11, w = 0.055 * (1 - k * 0.1), h = k % 2 ? [0.5, 0.8] : [0.8, 0.5]; p.push(-w, y, 0, w, y, 0, w * 0.9, y - 0.09, 0, -w * 0.9, y - 0.09, 0); for (let q = 0; q < 4; q += 1) c.push(...h); index.push(o, o + 1, o + 2, o, o + 2, o + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(c, 2)); g.setIndex(index); g.computeVertexNormals(); this.tail = (N + 1) ** 2; this.rest = Float32Array.from(p);
    // Light comes through the paper: it is bright from below as well.
    this.kite = quiet(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: this.paper, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.0 }))); this.kite.material.fog = false; this.kite.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.42;'); };
    this.LINE = 28; const l = new THREE.BufferGeometry(), li = []; l.setAttribute('position', new THREE.BufferAttribute(new Float32Array((this.LINE + 1) * 6), 3)); for (let i = 0; i < this.LINE; i += 1) li.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); l.setIndex(li); this.line = quiet(new THREE.Mesh(l, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }))); this.line.frustumCulled = false; this.kite.frustumCulled = false; set.add(this.kite, this.line);
  }
  /** Where it is, and how far it is there at all. */
  at(i, t, clock) { const { steps } = this.plan, day = steps.findIndex((s) => s.act === 'day'), n = i - day, come = n < 0 ? 0 : n === 0 ? smooth((t - 1.2) / 3.2) : 1, go = n < 1 ? 0 : n === 1 ? smooth((t - 0.2) / 3.0) : 1, x = track(come, [[0, 6.2], [1, -1.0]]), y = track(come, [[0, 4.7], [1, 5.75]]); return { p: [x + 0.26 * Math.sin(clock * 0.52) + 0.1 * Math.sin(clock * 1.3) + go * 2.4, y + 0.2 * Math.sin(clock * 0.8 + 1) - 0.1 * Math.sin(clock * 1.7) + go * 4.5, -8.6], lean: 0.24 * Math.cos(clock * 0.52) - 0.5 * (1 - come) * Math.sin(Math.PI * come), here: come > 0.001 && go < 0.999 ? 1 : 0, go }; }
  show(i, t, clock, hands, eye, dip = 0, loop = 0) {
    const a = this.at(i, t, clock), { kite, line } = this; kite.visible = a.here > 0; line.visible = Boolean(kite.visible && hands && a.go < 0.3); if (!kite.visible) return a; const p = [...a.p]; p[1] -= 1.5 * dip; if (loop) { const w = loop * TAU; p[0] += 0.6 * Math.sin(w); p[1] += 0.75 * (1 - Math.cos(w)); } kite.position.set(...p); kite.scale.setScalar(1.35); kite.rotation.set(0.5, 0.12 * Math.sin(clock * 0.7), a.lean + (loop ? -loop * TAU : 0)); const P = kite.geometry.getAttribute('position'); for (let q = this.tail; q < P.count; q += 1) { const y = this.rest[q * 3 + 1], far = -(y + 0.5); P.setX(q, this.rest[q * 3] + 0.12 * far * Math.sin(clock * 5 - far * 6) + 0.1 * far); P.setZ(q, 0.1 * far * Math.cos(clock * 4.2 - far * 7)); } P.needsUpdate = true;
    if (line.visible) { const L = line.geometry.getAttribute('position'), n = this.LINE, S = this.S ??= new THREE.Vector3(), D = this.D ??= new THREE.Vector3(), V = this.V ??= new THREE.Vector3(); D.set(p[0] - hands[0], p[1] - hands[1], p[2] - hands[2]); for (let q = 0; q <= n; q += 1) { const k = q / n, x = mix(hands[0], p[0], k), y = mix(hands[1], p[1], k) - 0.55 * 4 * k * (1 - k) * 0.55, z = mix(hands[2], p[2], k); V.set(eye[0] - x, eye[1] - y, eye[2] - z); const w = 0.0011 * V.length(); S.crossVectors(D, V).setLength(w); L.setXYZ(q * 2, x + S.x, y + S.y, z + S.z); L.setXYZ(q * 2 + 1, x - S.x, y - S.y, z - S.z); } L.needsUpdate = true; line.material.opacity = 0.5 * (1 - a.go / 0.3) * after(t + (i > 3 ? 9 : 0), 4.0, 0.4); }
    void clamp01; return a;
  }
  remove() { this.paper.dispose(); for (const m of [this.kite, this.line]) { m.geometry.dispose(); m.material.dispose(); m.removeFromParent(); } }
}
