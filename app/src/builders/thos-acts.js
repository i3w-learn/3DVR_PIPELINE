/**
 * The scenes of "3D shapes" (thos.js), step by step and word by word: where the view stands, where each block is and how it is turned, what the girl, her brother
 * and the puppy do. Everything is a sum of the step's own second.
 *
 * Each step: the block comes up and turns once; on its word it becomes the real thing in one soft change; then what makes it that shape is SHOWN. After the voice
 * there is time to play (the plank) or a small question. Registers nothing.
 */
import { E, FORM, HALF, KINDS } from './thos-lakdi.js';
import { TABLE } from './thos-ghar.js';
import { PRINT } from './thos-maidan.js';
import { CONE, LYING, TIP, about, ballHops, coneRolls, cubeSlides, cubeTips, drumRolls, plank, turn } from './thos-bhautik.js';
import { TAU, after, clamp01, during, hold, mix, smooth } from './thos-stuff.js';

const LOW = TABLE.top, MID = -1.32, X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
/** Where they stand behind the table: [x, z, turned]. */
export const STAND = { meena: [-0.74, -1.84, 0.26], raju: [0.76, -1.84, -0.26], pup: [1.32, -1.84, -0.60] }, STOOL = 0.382, PUP = 1.55;
/** From the question on: time to choose, the answer, and room for its joy. */
export const ALONE = 5.05;
export const REAL = { cube: 'dice', cuboid: 'gift', sphere: 'ball', cylinder: 'drum', cone: 'hat' };
const lerp3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), shown = (tilt, yaw) => about(X, tilt).multiply(about(new THREE.Vector3(0, 1, 0), yaw));
const SLOPE = plank([-0.90, LOW + 0.215], [-0.12, LOW]), HIGH = plank([-0.92, LOW + 0.32], [-0.22, LOW + 0.14]);

export class Acts {
  constructor(plan) { this.plan = plan; this.lang = 'en'; }
  at(i) { const a = this.plan.steps[i].at; return a[this.lang] ?? a.en; }
  ask(i) { return this.plan.steps[i].game ? this.at(i).ask : Infinity; }
  alone(i) { return this.ask(i) + ALONE; }
  /** When the view changes its place within a step. */
  cuts(i) { const s = this.plan.steps[i], a = this.at(i); return s.cut ? [a.cut] : []; }
  scene(i, t) {
    const s = this.s = { view: [0, 0.78, -0.70], worn: [0, 0.74, -0.37], blocks: {}, kids: { meena: this.kid('meena'), raju: this.kid('raju') }, pup: { at: STAND.pup, look: null, tilt: 0, glad: 0.8, jaw: 0, hop: 0, up: 0.06 }, stage: [], hero: null };
    this[this.plan.steps[i].act](t, this.at(i), s); return s;
  }
  kid(n, X = STAND[n][0]) { const [, z, yaw] = STAND[n], x = X, on = (q) => ({ grip: [x + q * 0.125, LOW + 0.014, -1.585], along: [-q * 0.15, -0.02, 1], palm: [0, -1, 0], k: 1, hand: null, elbow: [q * 0.8, -0.1, -0.6] }); return { at: [x, { meena: 0.22, raju: 0.27 }[n], z, yaw], pose: 'stand', look: [0, 0.74, MID], lean: 0.10, bow: 0, nod: 0, turn: 0, smile: 0.75, laugh: 0, brow: 0.1, hands: [[on(1)], [on(-1)]] }; }
  put(name, o) { this.s.blocks[name] = o; return o; }
  /** Both look at a place. */
  watch(s, at) { s.kids.meena.look = at; s.kids.raju.look = at; s.pup.look = at; }
  /** One clap of joy for both, from second `a` to `b`. */
  clap(s, t, a, b, who = ['meena', 'raju']) { for (const n of who) { const k = during(t, a, b, 0.3); if (k <= 0) continue; const h = s.kids[n]; h.laugh = Math.max(h.laugh, 0.85 * k); h.lean *= 1 - k; for (const q of [0, 1]) h.hands[q].push({ fn: 'clap', s: t - a, k }); } }
  /** The block `kind` in the air before the child, turned `yaw`; `real` 0 the wood, 1 the real thing, between: the soft change. */
  hero(kind, { at, yaw, tilt = 0.40, q = null, real = 0, ...more }) {
    const Q = q ?? shown(tilt, yaw), o = { at, q: Q, ...more }, h = { cube: 0.25, cuboid: 0.36, sphere: 0.16, cylinder: 0.21, cone: 0.21 }[kind], pos = mix(h, -h, real); this.s.hero = at; if (real < 0.999) this.put(kind, { ...o, cut: real > 0.001 ? [pos, -1] : null }); if (real > 0.001) this.put(REAL[kind], { at, q: Q, squash: more.squash, cut: real < 0.999 ? [pos, 1] : null });
  }
  /** She holds the little ring for soap bubbles before her mouth. */
  wand(s, h, ring, k) { if (k < 0.02) return; const down = 1 - smooth(k), at = [ring[0], ring[1] - 0.30 * down, ring[2] - 0.02 * down]; h.hands[0].push({ grip: [at[0], at[1] - 0.115, at[2] - 0.01], along: [0.35, 0.75, 0.45], palm: [-0.5, -0.2, 0.8], k, hand: 'pinch', elbow: [0.5, -0.9, 0] }); h.look = ring; if (k > 0.35) { const was = s.maidan; s.maidan = (M) => { was?.(M); M.wandAt(at); }; } }
  /** From the table up before the child's eyes. */
  lift(t, at, kind) { const k = smooth(t / 0.75); return { at: lerp3([at[0], LOW + HALF[kind], at[2]], at, k), tilt: k }; }

  /* 1: good morning; five shapes; "we can hold them in our hands" */
  hello(t, a, s) {
    s.view = [0, 0.92, -0.16]; s.worn = [0, 0.86, 0.36]; const g = s.kids.meena, r = s.kids.raju; g.at = [-0.42, 0.34, -1.80, 0.12]; r.at = [0.46, 0.42, -1.80, -0.12]; s.pup.at = [1.12, -1.84, -0.60]; s.pup.up = 0.14; for (const [n, h] of Object.entries(s.kids)) { const [x] = h.at; h.hands = [1, -1].map((q) => [{ grip: [x + q * 0.13, LOW + 0.014, -1.585], along: [-q * 0.15, -0.02, 1], palm: [0, -1, 0], k: 1, elbow: [q * 0.8, -0.1, -0.6] }]); h.look = s.view; const w = during(t, 0.15, 2.0, 0.4); h.hands[n === 'meena' ? 1 : 0].push({ wave: true, k: w }); h.laugh = 0.55 * w; }
    const row = { cuboid: [-0.97, -1.34], sphere: [0, 0], cylinder: [0.03, -1.22], cone: [0.92, -1.22] }, lit = (q) => hold(t - a.word - q * 0.22, 0.2, 0.5, 0.5); KINDS.forEach((k, q) => { if (row[k] !== undefined && k !== 'sphere') this.put(k, { at: [row[k][0], LOW + HALF[k] + 0.05 * Math.sin(Math.PI * clamp01((t - a.word - q * 0.22) / 0.5)), row[k][1]], q: turn(0, k === 'cuboid' ? 0.34 : 0.45 + 0.25 * Math.sin(t * 0.5 + q), 0), whole: 0.8 * lit(q) }); });
    // She takes the cube, he the ball: both feel how heavy they are.
    for (const [h, kind, x, q] of [[g, 'cube', -0.42, 0], [r, 'sphere', 0.46, 2]]) { const k = smooth((t - a.hold + 0.75) / 0.6), up = smooth((t - a.hold + 0.25) / 0.7), w = up * 0.022 * Math.sin((t - a.hold) * 3.2 + q), R = HALF[kind], at = [x, LOW + R + up * 0.085 + 0.7 * w + (1 - k) * 0.05 * Math.sin(Math.PI * clamp01((t - a.word - q * 0.22) / 0.5)), mix(-1.34, -1.40, up)], yaw = mix(0.0, 0.10 * Math.sin(t * 1.3 + q), up); this.put(kind, { at, q: turn(0.10 * up, yaw, 0), whole: 0.8 * lit(q) * (1 - k) });
      for (const g2 of [0, 1]) { const e = g2 ? -1 : 1; h.hands[g2].push({ grip: [at[0] + e * (R + 0.004), at[1] - 0.35 * R, at[2] - 0.01], along: [-e * 0.12, 0.10, 1], palm: [-e, 0.16, 0], k, hand: 'flat', elbow: [e, -0.5, -0.4] }); } h.look = lerp3(h.look, k > 0.5 && t - a.hold < 2.2 ? at : s.view, smooth((t - a.hold + 0.7) / 0.5)); h.smile = 0.9; h.laugh = Math.max(h.laugh, 0.6 * during(t, a.hold + 1.9, a.hold + 4.6, 0.5)); }
    s.pup.look = t < 2.2 ? s.view : g.at.slice(0, 2).concat(-1.3).map((v, n) => [-0.4, 0.8, -1.35][n] ?? v); s.pup.jaw = 0.5; s.pup.glad = 1;
  }

  /* 2: cube, dice, six faces; then it slides and tips */
  cube(t, a, s) { s.kids.meena.at[1] = 0.10; s.kids.raju.at[1] = 0.20;
    const at = [0, 0.765, -1.23]; if (t < a.cut) {
      const l = this.lift(t, at, 'cube'), one = clamp01(t / (a.three + 0.15)), yaw = 0.62 + TAU * (mix(one, smooth(one), 0.6) - 1), real = smooth((t - a.two) / 0.6) * (1 - smooth((t - a.three + 0.10) / 0.5)), c = a.three + 0.42, over = c + 1.22, flip = smooth((t - over) / 0.62), L = [0, 0, 0, 0, 0, 0], order = [4, 1, 2, 5, 0, 3]; order.forEach((f, n) => { const from = n < 3 ? c + n * 0.40 : over + 0.62 + (n - 3) * 0.40; L[f] = smooth((t - from) / 0.16); });
      this.hero('cube', { at: l.at, q: about(X, Math.PI * flip).multiply(shown(0.44 * l.tilt, yaw)), real, lit: L.map((v) => 0.85 * v), seen: L, num: [5, 2, 3, 6, 1, 4], spin: [2, 0, 0, 0, 0, 2] }); this.watch(s, l.at); const g = s.kids.meena, r = s.kids.raju; g.brow = r.brow = 0.5 * during(t, a.two, a.three, 0.3); g.laugh = 0.5 * during(t, a.two + 0.3, a.three + 0.3, 0.4); const count = during(t, c - 0.2, over + 1.9, 0.3); g.nod = 0.35 * count * Math.max(0, Math.sin((t - c) * TAU / 0.4)) * 0.5; r.smile = 0.9; r.hands[0].push({ fn: 'point', to: l.at, k: 0.9 * count }); this.clap(s, t, over + 1.75, a.cut + 0.5); s.pup.tilt = 0.28 * during(t, a.two, a.three, 0.5); return;
    }
    const q = t - a.cut; this.slope(s); const z = MID, go = 1.05, m = this.slides ??= cubeSlides(SLOPE, LOW, { z, from: 0.15, rub: 0.08, till: 0.05 }), tip = go + m.rest + 0.95; s.maidan = (M) => M.ramp(SLOPE, z, LOW); let p = m.at(q - go); const end = m.at(99).at; if (q > tip) p = cubeTips(end[0], LOW, z, q - tip, 1); this.put('cube', { ...p }); this.watch(s, p.at); const g = s.kids.meena, r = s.kids.raju, h = E / 2;
    { const k = during(q, -1, go + 0.22, 0.28), b = m.at(0).at; g.hands[1].push({ grip: [b[0] + 0.085, b[1] + h * 1.02 - 0.015, z - 0.045], along: [-0.62, -0.22, 0.75], palm: [-0.30, -0.95, 0], k, hand: 'flat', elbow: [-0.6, -0.1, -0.7] }); g.lean = mix(g.lean, 0.22, k); } r.brow = 0.5 * during(q, go, go + m.rest, 0.2); this.clap(s, q, go + m.rest - 0.1, tip - 0.55, ['meena']); { const k = during(q, tip - 0.5, tip + TIP.push, 0.34), w = Math.min(TIP.angle(q - tip), 0.8), c = Math.cos(w), n = Math.sin(w), ex = end[0] + h, top = [ex - E * c + E * n * 0.86 - 0.012, LOW + E * n + E * c * 0.86, z]; r.hands[0].push({ k: 0, grip: top, along: [0, 0, 1], palm: [1, 0, 0] }); g.hands[1].push({ grip: [top[0], top[1], z - 0.02], along: [0.45, 0.05, 0.9], palm: [1, 0, 0.1], k, hand: 'flat', elbow: [-0.4, -0.5, -0.6] }); g.lean = mix(g.lean, 0.22, k); }
    r.laugh = 0.9 * during(q, tip + TIP.hit - 0.1, 99, 0.25); g.laugh = Math.max(g.laugh, 0.8 * during(q, tip + TIP.hit, 99, 0.3)); s.pup.hop = hold(q - tip - TIP.hit, 0.06, 0.12, 0.2); this.clap(s, q, tip + TIP.hit + 0.25, 99, ['raju']);
  }

  /* 3: cuboid, gift box, a long box: two cubes together are one */
  cuboid(t, a, s) {
    s.view = [0, 0.83, -0.42]; s.worn = [0, 0.80, -0.26]; s.kids.meena = this.kid('meena', -0.94); s.kids.raju = this.kid('raju', 0.94); s.pup.at = [1.50, -1.84, -0.70]; s.kids.meena.at[1] = 0.19; s.kids.raju.at[1] = 0.28; const b = a.three, at = [0, 0.77, -1.22], l = this.lift(t, at, 'cuboid'), one = clamp01(t / (a.two + 0.5)), turned = 0.46 * Math.sin(t * 1.25 - 0.75), real = smooth((t - a.two) / 0.6) * (1 - smooth((t - b + 0.1) / 0.5)), join = b + 1.35, up = smooth((t - b - 0.45) / 0.6), flat = smooth((t - b - 0.30) / 0.7), down = smooth((t - join - 0.55) / 0.5), y = mix(mix(at[1], LOW + 1.62 * E + 0.04, up), LOW + 1.5 * E, down);
    this.hero('cuboid', { at: [0, mix(l.at[1], y, flat), at[2]], yaw: mix(turned, 0.10, flat), tilt: mix(0.40 * l.tilt, 0, flat), real, whole: 0.7 * hold(t - join - 1.05, 0.15, 0.7, 0.6) });
    if (t > b + 0.45) for (const q of [-1, 1]) { const k = smooth((t - b - 0.55) / 0.8), gap = mix(0.30, 0, k), d = q * (E / 2 + gap), c = Math.cos(0.10), n = Math.sin(0.10); this.put(q < 0 ? 'cube' : 'cube2', { at: [d * c, LOW + E / 2 + 0.0, at[2] - d * n], q: turn(0, 0.10, 0), whole: 0.7 * hold(t - join - 0.05, 0.1, 0.5, 0.6) }); const h = s.kids[q < 0 ? 'meena' : 'raju'], w = during(t, b + 0.15, join + 0.25, 0.35); h.hands[q < 0 ? 1 : 0].push({ grip: [d * c + q * (E / 2 + 0.006), LOW + 0.15, at[2] - d * n - 0.05], along: [-q * 0.1, 0, 1], palm: [-q, 0, 0], k: w, hand: 'flat', elbow: [q, -0.3, -0.5] }); h.lean = mix(h.lean, 0.24, w); }
    this.watch(s, [0, 0.76, -1.22]); const g = s.kids.meena, r = s.kids.raju; r.laugh = g.laugh = 0.7 * during(t, a.two + 0.3, b - 0.1, 0.4); for (const h of [g, r]) for (const q of [0, 1]) h.hands[q].push({ fn: 'joy', k: during(t, a.two + 0.15, a.two + 1.5, 0.35) }); this.clap(s, t, join + 1.0, a.ask + 0.2); s.pup.tilt = -0.3 * during(t, a.two, b, 0.5); this.asks(t, a, s, 'brick', 0.095, 2);
  }

  /* 4: sphere, ball: round all over; it rolls and bounces */
  sphere(t, a, s) {
    const at = [0, 0.752, -1.21]; if (t < a.cut) { const l = this.lift(t, at, 'sphere'), real = smooth((t - a.two) / 0.6); this.hero('sphere', { at: l.at, q: about(X, 0.5 + t * 0.9).multiply(about(Z, 0.35)).multiply(turn(0, t * 1.1, 0)), real }); this.watch(s, l.at); s.kids.raju.laugh = 0.6 * during(t, a.two + 0.2, a.cut, 0.3); s.pup.jaw = 0.6 * real; s.pup.glad = 0.5 + 0.5 * real; return; }
    this.slope(s); s.kids.meena.at[1] = 0.40; const z = MID, hop = this.hops ??= ballHops(HIGH, LOW, { z, from: 0.20 }), go = a.bounce - hop.hits[0], q = t - go, p = hop.at(q), g = s.kids.meena, r = s.kids.raju, b = hop.at(0).at; s.maidan = (M) => M.ramp(HIGH, z, LOW); let pos = [...p.at]; const stop = hop.hits[3] + 0.14, caught = hop.at(stop).at, k = smooth((q - stop) / 0.3); if (q > stop) pos = lerp3(caught, [0.84, LOW + FORM.sphere + 0.012, -1.48], k); const last = q > stop ? hop.at(stop).q : p.q; this.hero('sphere', { at: pos, q: last, real: 1, squash: q > stop ? 0 : p.squash });
    { const k = during(q, -9, 0.2, 0.28); g.hands[1].push({ grip: [b[0] + 0.085, b[1] + 0.105, z - 0.04], along: [-0.62, 0.10, 0.75], palm: [-0.62, -0.78, 0], k, hand: 'flat', elbow: [-0.6, -0.1, -0.7] }); } for (const e of [0, 1]) { const w = e ? -1 : 1, c = smooth((q - hop.hits[2] + 0.1) / 0.35); r.hands[e].push({ grip: [pos[0] + w * (FORM.sphere + mix(0.10, 0.004, k)), pos[1] - 0.03, pos[2] - 0.02], along: [-w * 0.1, 0.1, 1], palm: [-w, 0.1, 0], k: c, hand: 'flat', elbow: [w, -0.4, -0.5] }); } g.lean = mix(g.lean, 0.2, during(q, -3, 0.3, 0.3)); this.watch(s, pos); r.laugh = during(q, 0.5, 99, 0.3) * 0.8; g.laugh = 0.7 * during(q, 0.4, 99, 0.4); s.pup.hop = hold(q - hop.hits[0], 0.1, 0.3, 0.2) + hold(q - hop.hits[1], 0.1, 0.2, 0.2); s.pup.jaw = Math.max(0.5, ...hop.hits.slice(0, 4).map((h) => 1.6 * hold(q - h, 0.07, 0.12, 0.16)));
    { // A soap bubble is a sphere too: she blows one, and it floats up.
      const b0 = stop + 0.10, w = q - b0, ring = [-0.18, 1.055, -1.60], k2 = during(q, b0 - 0.35, b0 + 0.75, 0.22), end = a.ask - go + 0.1 - b0; g.blow = during(q, b0 - 0.05, b0 + 0.6, 0.12); this.wand(s, g, ring, k2); if (w > 0 && w < end + 0.6) { const was = s.maidan, r2 = 0.072 * smooth(w / 0.5), f = smooth((w - 0.45) / 1.6), at2 = [mix(ring[0] + 0.03, 0.22, f), ring[1] + 0.02 + 0.20 * f, mix(ring[2] + r2, -1.34, f)]; s.maidan = (M) => { was(M); M.soap(at2, Math.max(0.004, r2), t, w > end ? w - end : -1); }; } } this.asks(t, a, s, 'orange', 0.135, 3, 'ball');
  }

  /* 5: cylinder, drum; its round top and its round foot leave two equal rounds; it rolls lying and stands standing */
  cylinder(t, a, s) {
    const near = 1 - smooth((t - a.two - 0.8) / 0.9), at = [0, 0.765 - 0.02 * near, -1.21 + 0.20 * near], DX = 0.20, slabZ = -1.27, l = this.lift(t, at, 'cylinder'), real = smooth((t - a.two) / 0.6) * (1 - smooth((t - a.top + 0.75) / 0.5)), R = FORM.cylinder[1] / 2, over = PRINT.high - PRINT.deep + R, lay = (q) => LOW + over + 0.16 * (1 - q); let pos = l.at, q = shown(0.42 * l.tilt, -0.5 + t * 0.8), L = [0, 0, 0, 0, 0, 0]; s.view = [0, 0.82, -0.48]; s.worn = [0, 0.79, -0.24]; s.kids.meena = this.kid('meena', -0.80); s.kids.raju = this.kid('raju', 0.80); s.kids.meena.at[1] = 0.18; s.pup.at = [1.36, -1.84, -0.64];
    const show1 = smooth((t - a.top + 0.45) / 0.4), press1 = during(t, a.top + 0.35, a.top + 1.15, 0.30), go1 = smooth((t - a.top - 0.10) / 0.35), lift1 = smooth((t - a.top - 0.9) / 0.35), turn2 = smooth((t - a.bottom + 0.15) / 0.35), go2 = smooth((t - a.bottom - 0.15) / 0.35), press2 = during(t, a.bottom + 0.35, a.bottom + 1.05, 0.28), lift2 = smooth((t - a.bottom - 0.78) / 0.34);
    if (t > a.top - 0.5) { const front = shown(1.25, 0), head = about(X, Math.PI); q = shown(0.42, -0.5 + (a.top - 0.5) * 0.8).slerp(front, show1).slerp(head, go1); pos = lerp3(at, [-DX, lay(press1), slabZ], go1); L[1] = show1; if (t > a.top + 0.9) { q = head.clone().slerp(about(X, TAU), 0); pos = lerp3([-DX, lay(press1), slabZ], [0, 0.90, -1.22], lift1); q = about(X, Math.PI * (1 + turn2)); L[1] = 1 - turn2; L[2] = smooth((t - a.bottom + 0.1) / 0.25); if (turn2 < 1) q = about(X, Math.PI + 0.25 * lift1 + (Math.PI - 0.25) * turn2); pos = lerp3(pos, [DX, lay(press2), slabZ], go2); } if (t > a.bottom + 0.9) { pos = lerp3(lerp3(pos, [0, 0.985, -1.40], lift2), [0, LOW + R, -1.44], smooth((t - a.roll + 0.16) / 0.40)); L[1] = L[2] = lift2 * (1 - smooth((t - a.roll + 0.1) / 0.3)) + (1 - lift2) * L[2]; q = about(X, TAU + 0.34 * lift2 * (1 - smooth((t - a.roll + 0.16) / 0.40))); } }
    const roll = a.roll + 0.28; let free = {}; if (t > roll) { const w = t - roll, lie = smooth(w / 0.35), r = FORM.cylinder[0], way = 0.34 * (smooth((w - 0.32) / 0.70) - smooth((w - 1.02) / 0.68)), stand = smooth((w - 1.68) / 0.36), z = -1.46; q = about(Z, -way / r).multiply(about(X, Math.PI / 2 * lie * (1 - stand))); const tip = lie * (1 - stand), an = tip * Math.PI / 2; pos = [-0.0 + way, LOW + R * Math.cos(an) + r * Math.sin(an), z]; free = {}; L = [0.5 * during(w, 0.35, 1.9, 0.2), 0, 0, 0, 0, 0]; }
    this.hero('cylinder', { at: pos, q, real, lit: L.map((v) => 0.85 * v), ...free }); const on = smooth((t - a.two - 0.9) / 0.5); const back = 1 - smooth((t - roll + 0.22) / 0.34), up0 = 1.02 * smooth((t - a.top - 1.22) / 0.40) * back, up1 = 1.02 * smooth((t - a.bottom - 0.98) / 0.32) * back; s.maidan = (M) => { M.slab(0, [-DX, LOW - 0.06 * (1 - on), slabZ], t > a.top + 0.5 ? Math.max(press1, smooth((t - a.top - 0.55) / 0.1)) : press1, up0); M.slab(1, [DX, LOW - 0.06 * (1 - on), slabZ], t > a.bottom + 0.5 ? Math.max(press2, smooth((t - a.bottom - 0.6) / 0.1)) : press2, up1); }; this.watch(s, up0 + up1 > 1 ? [0, LOW + 0.1, -1.2] : pos); const g = s.kids.meena, r = s.kids.raju; for (const h of [0, 1]) g.hands[h].push({ fn: 'drum', s: t, k: during(t, a.two + 0.5, a.top - 0.8, 0.25) }); g.laugh = r.laugh = 0.7 * during(t, a.two + 0.2, a.top - 0.6, 0.3); for (const [h, e, u, q1] of [[g, -1, up0, 0], [r, 1, up1, 1]]) h.hands[q1].push({ grip: [e * (DX + 0.168), LOW + 0.165 * Math.sin(u) + 0.03, slabZ + 0.03], along: [-e * 0.3, 0.05, 1], palm: [-e, 0, 0], k: u / 1.02, hand: 'flat', elbow: [e * 0.8, -0.2, -0.6] }); r.laugh = Math.max(r.laugh, 0.7 * during(t, roll + 0.5, 99, 0.3)); this.asks(t, a, s, 'tin', 0.125, 4);
  }

  /* 6: cone, party hat: round foot, and a point that pricks a soap bubble; it rolls in a ring round its point */
  cone(t, a, s) {
    const near = 1 - smooth((t - a.base + 0.9) / 0.8), at = [0, 0.772 + 0.018 * near, -1.24 + 0.15 * near], l = this.lift(t, at, 'cone'), real = smooth((t - a.two) / 0.6), base = during(t, a.base - 0.2, a.tip - 0.35, 0.45), pr = a.tip + 0.35, L = [0, 0.85 * during(t, a.base, a.tip - 0.3, 0.3), 0, 0, 0, 0], wood = 1 - smooth((t - a.base + 0.75) / 0.5), up = smooth((t - a.tip + 0.3) / 0.6); let pos = [...l.at], q = shown(mix(0.36 * l.tilt, -0.95, base), 0.4 + t * 0.9); s.view = [0, 0.82, -0.60]; s.kids.meena.at[1] = 0.15; s.worn = [0, 0.79, -0.34]; pos[1] -= 0.055 * up; if (up > 0) q = shown(mix(0.36, 0.16, up), 0.4 + t * 0.9); if (base > 0) q = shown(mix(0.36, -0.95, base), 0.4 + t * 0.9);
    const roll = a.roll; if (t > roll - 0.7) { const w = t - roll, k = smooth((w + 0.7) / 0.65), p = coneRolls([0.0, MID], LOW, { from: -Math.PI * 0.35, round: 1, long: a.ask - roll - 0.25 }, Math.max(0, w)); pos = lerp3(pos, p.at, k); q = q.clone().slerp(p.q, k); if (w > 0) { pos = p.at; q = p.q; } }
    this.hero('cone', { at: pos, q, real: real * wood, lit: L }); const tipAt = [0, 0.145, 0], v = new THREE.Vector3(...tipAt).applyQuaternion(q), burst = t - pr - 0.12, r = 0.062, by = mix(pos[1] + v.y + 0.22, pos[1] + v.y + r - 0.004, smooth((t - a.tip + 0.5) / 0.95)); const ring = [-0.45, 0.885, -1.60], w = t - a.base - 0.05, fly = smooth((w - 0.45) / (a.tip - 0.25 - a.base - 0.5)), goal = [v.x, burst > 0 ? this.burstAt ?? by : (this.burstAt = by), pos[2] + v.z], r3 = r * smooth(w / 0.5), at3 = lerp3([ring[0] + 0.03, ring[1] + 0.01, ring[2] + r3], goal, fly); at3[1] = Math.min(at3[1] + 0.05 * Math.sin(Math.PI * fly), 1.135); this.wand(s, s.kids.meena, ring, during(t, a.base - 0.45, a.base + 0.8, 0.25)); s.kids.meena.blow = during(t, a.base - 0.05, a.base + 0.6, 0.12); if (w > 0 && t < pr + 1) { const was = s.maidan; s.maidan = (M) => { was?.(M); M.soap(at3, Math.max(0.004, r3), t, burst > 0 ? burst : -1); }; } this.watch(s, t > a.tip - 0.4 && t < pr + 0.5 ? [0, 1.0, -1.2] : pos); const g = s.kids.meena, b = s.kids.raju; g.laugh = 0.7 * during(t, a.two + 0.2, a.base, 0.3); b.brow = 0.9 * during(t, a.tip - 0.3, pr + 0.3, 0.2); this.clap(s, t, pr + 0.25, roll - 0.5); b.laugh = Math.max(b.laugh, 0.7 * during(t, roll + 0.3, 99, 0.3)); this.asks(t, a, s, 'ice', 0.16, 5, null, 0.84);
  }

  /* 7: all five, each lit at its name, their real things behind; the candle, and everybody claps */
  bye(t, a, s) {
    s.view = [0, 0.94, 0.12]; s.worn = [0, 0.88, 0.55]; const row = [-0.97, -0.372, 0.19, 0.588, 1.0]; KINDS.forEach((k, n) => { const q = t - a.names[n], jump = 0.085 * Math.sin(Math.PI * clamp01(q / 0.42)) * (q > 0 ? 1 : 0), on = during(t, a.names[n] - 0.05, a.names[n] + 0.9, 0.15), all = during(t, a.all, a.all + 1.6, 0.3); this.put(k, { at: [row[n], LOW + HALF[k] + jump, -1.20], q: turn(0, -Math.atan(row[n] / 1.55) + (k === 'cuboid' ? 0.12 : k === 'cube' ? 0.45 + 0.05 * Math.sin(t * 0.6) : 0.3 * Math.sin(t * 0.6 + n)), 0), whole: 0.95 * Math.max(on, 0.7 * all) }); });
    const g = s.kids.meena, r = s.kids.raju; g.at = [-0.46, 0.36, -1.88, 0.22]; r.at = [0.46, 0.44, -1.88, -0.22]; s.pup.at = [1.10, -1.90, -0.50]; s.pup.up = 0.34; for (const h of [g, r]) { h.hands = [[], []]; } const blow = a.all + 1.0; s.maidan = (M) => { M.cakeAt([0, LOW + 0.26, -1.56], 1 - smooth((t - blow - 0.25) / 0.2), t); M.rain(t - blow - 0.35, { x: 0, z: -2.14, low: LOW }); }; this.watch(s, t < a.all ? [row[Math.max(0, a.names.findLastIndex((n) => t > n - 0.1))], 0.70, -1.1] : s.view); g.lean = mix(0.08, 0.34, during(t, blow - 0.4, blow + 0.35, 0.3)); g.blow = during(t, blow - 0.15, blow + 0.4, 0.12); if (t > blow - 0.5 && t < blow + 0.5) g.look = [0, 1.08, -1.56]; this.clap(s, t, blow + 0.5, 99); s.pup.glad = 1; s.pup.jaw = 0.7; this.asks(t, a, s, 'dice', E / 2, 0);
  }

  /** The plank scene: a step back, a little higher. */
  slope(s) { s.view = [0.02, 0.87, -0.40]; s.worn = [0.02, 0.82, 0.04]; this.aside(s); }
  /** Where the plank ends the brother and the puppy make room. */
  aside(s) { s.kids.raju = this.kid('raju', 1.06); s.kids.meena = this.kid('meena', -0.40); s.pup.at = [1.56, -1.84, -0.74]; s.kids.raju.at[1] = 0.34; s.kids.meena.at[1] = 0.30; }
  /** The question: the thing that is asked about comes on the table, whole and near; what was there goes. */
  asks(t, a, s, name, half, right, gone = null, big = 1) {
    if (t < a.ask - 0.15) return; const k = smooth((t - a.ask + 0.15) / 0.5), won = this.won ?? Infinity, d = after(t, won + 0.25, 0.4); for (const n of Object.keys(s.blocks)) s.blocks[n].size = 1 - k; if (gone) s.blocks[gone].size = 1 - k; void right; const was = s.maidan; s.maidan = (M) => { if (k < (s.view[1] > 0.9 ? 0.06 : 0.5)) was?.(M); };
    const hop = 0.10 * Math.sin(Math.PI * clamp01((t - won - 0.1) / 0.5)); s.blocks = Object.fromEntries(Object.entries(s.blocks).filter(([, o]) => o.size > (s.view[1] > 0.9 ? 0.25 : 0.02))); this.put(name, { at: [0, LOW + half * big + 0.35 * (1 - k) + hop, -1.20], q: name === 'dice' ? turn(0, 0.62, 0) : turn(0, 0.45 + 0.35 * Math.sin((t - a.ask) * 0.9), 0), size: big * (s.view[1] > 0.9 ? smooth((k - 0.74) / 0.26) : smooth(k * 1.6)) }); this.watch(s, [0, LOW + half, -1.2]); s.pup.tilt = 0.3 * (1 - d); for (const h of Object.values(s.kids)) { h.at[1] = mix(h.at[1], s.view[1] > 0.9 ? 0.18 : 0.0, k); h.at[0] = Math.sign(h.at[0]) * mix(Math.abs(h.at[0]), Math.max(0.66, Math.abs(h.at[0])), k); for (const l of h.hands) for (const o of l.slice(1)) o.k = (o.k ?? 1) * (1 - k); h.brow = 0.5 * (1 - d); h.laugh = 0.9 * d * (1 - after(t, won + 2.2, 0.4)); } this.clap(s, t, won + 0.1, won + 2.2);
  }
}
void CONE; void LYING; void drumRolls;
