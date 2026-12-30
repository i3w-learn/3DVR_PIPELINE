/**
 * What Jack and Jill DO on their hill, each act by the second its word is sung.
 *
 * WHERE they are is one way through the whole film for each of them (`way`), made
 * of footsteps (panghat-walk.js) on the film's own clock; `things` says where the
 * pail, the rope and the crown are. Both in the seconds of the plan, for the
 * language that is heard.
 */
import { palmTo, squash, wave } from './jadu-folk.js';
import { BROWS, Fallers, LINES, UPS } from './panghat-fall.js';
import { after, during, look } from './panghat-kids.js';
import { HANGS } from './panghat-pail.js';
import { Way } from './panghat-walk.js';
import { LEVEL, RIM, WHEEL } from './panghat-well.js';
import { PATH, STEPS, TOP, V, WELL, clamp01, mix, smooth } from './panghat-stuff.js';

const spot = (s, side = 0) => { const p = PATH.at(s, side); return [p.x, p.z]; };
/** Where they stand: in the meadow, on the stones, on the top, at the well. */
const MEADOW = [{ x: -0.14, z: -1.84, turn: -0.12 }, { x: -0.77, z: -1.86, turn: 0.2 }], TOPS = [{ x: 0.5, z: -4.98, turn: 0.1 }, { x: 1.12, z: -4.93, turn: -0.1 }], WELLS = [{ x: -0.13, z: -5.88, turn: 0.82 }, { x: 1.68, z: -5.66, turn: -1.05 }];
/** Over the wheel the rope hangs here; the pail at the top of its way, in the water, and on the rim. */
const HOOK = [WHEEL.x + WHEEL.r + 0.008, WHEEL.y, WHEEL.z], HIGH = TOP + 1.2, LOW = LEVEL + 0.03, ONRIM = [1.16, RIM + HANGS - 0.016, -5.76], IDLE = TOP + 0.95;
/** The rope's other side: from the wheel down to before Jack's chest. */
const HAUL = { from: [WHEEL.x - WHEEL.r, WHEEL.y - 0.05, WHEEL.z], to: [0.13, TOP + 0.6, -5.72] };
/** When Jack pulls, hand over hand: from, to, how much of the way it brings. */
const PULLS = [[0.12, 0.6, 0.2], [0.68, 1.08, 0.2], [1.14, 1.47, 0.2], [1.52, 1.86, 0.2], [1.92, 2.18, 0.2]];
const TIED = [WELL.x - 0.86, TOP + 0.86, WELL.z + 0.06];

/** Jill on the stones: she waves from the lowest ones until he is over her on the top, and then she runs after him, so that she never hides him: where each step comes down, and when. */
export const CATCHES = [[STEPS[4].s, STEPS[4].s + 0.24, STEPS[5].s, STEPS[5].s + 0.12, STEPS[6].s + 0.03, STEPS[7].s + 0.1, STEPS[8].s + 0.08, STEPS[10].s, STEPS[11].s, STEPS[12].s], [0.76, 1.1, 1.42, 1.93, 2.24, 2.44, 2.62, 2.8, 2.98, 3.16]];

export class Players extends Fallers {
  /** The seconds that are other in each language. */
  marks() {
    const all = this.known ??= {}; if (all[this.lang]) return all[this.lang]; const [hello, hill, water] = this.plan.steps, L = hello.length, E = this.sec(hello.clip), go = L - 2.3, m = { name: this.sec(hello.at.name), end: E, crown: Math.min(E + 0.15, go - 1.45), go, well: this.sec(hill.clip) + 0.3, rim: 4.3, meant: water.means?.[this.lang] }; m.lets = m.well + 2.5; m.falls = m.lets + 2.15; return (all[this.lang] = m);
  }
  /** The way of one of them through the film. */
  way(w) {
    const all = this.ways ??= {}, key = `${this.lang}${w}`; if (all[key]) return all[key]; const m = this.marks(), T = (s, t) => this.T(s, t), L = this.plan.steps[0].length, L3 = this.plan.steps[2].length, W4 = this.plan.steps[3].lines[0].words, F = W4[1][0], after4 = W4[6][0] + 6.1, G = this.plan.steps[4].lines[0].words[2][0], K6 = this.mends(this.plan.steps[5]), along = (s0, s1, list) => list.map((v) => (v - s0) / (s1 - s0));
    const beats = [0.76, 1.1, 1.42, 1.68, 1.93, 2.24, 2.55].map((t) => T(2, t)), S = (n) => STEPS[n].s, a = 6.68, b = 5.93, top = 8.8, near = S(9);
    const parts = w === 0 ? [
      { from: T(1, -0.55), to: T(1, 1.05), at: MEADOW[0], n: 5 }, { from: T(1, m.crown), to: T(1, m.crown + 0.35), at: { x: -0.02, z: -1.88, turn: -0.46 }, n: 2 },
      { from: T(1, m.go), to: T(1, L - 0.12), via: [[0.12, -2.5], spot(5.75), spot(6.2)], at: { x: spot(a)[0], z: spot(a)[1], turn: 0.62 }, n: 6 },
      { from: T(2, 0.5), to: T(2, 2.62), path: [a, top], turn: -0.5, on: along(a, top, [S(6), S(7), S(8), S(10), S(11) + 0.03, S(12), top]), times: beats },
      { from: T(2, 2.62), to: T(2, 2.95), at: TOPS[0], hop: 0.17 }, { from: T(2, m.well), to: T(2, m.well + 1.5), via: [[-0.05, -5.3]], at: WELLS[0], n: 4 },
      { from: T(3, L3 - 2.9), to: T(3, L3 - 1.5), at: BROWS[0], n: 3 }, { from: T(4, 0.1), to: T(4, F - 0.34), at: { x: LINES[0].from[0], z: LINES[0].from[1], turn: -0.5 }, n: 2 }, { from: T(4, F + 0.4), to: T(4, F + 0.42), at: UPS[0], n: 1 },
    ] : [
      { from: T(1, -0.55), to: T(1, 1.12), at: MEADOW[1], n: 5 }, { from: T(1, m.crown - 0.1), to: T(1, m.crown + 0.32), at: { x: -0.63, z: -1.72, turn: 0.86 }, n: 2 },
      { from: T(1, m.go + 0.1), to: T(1, L - 0.06), via: [[-0.32, -2.45], spot(5.25), spot(5.75)], at: { x: spot(b)[0], z: spot(b)[1], turn: 0.62 }, n: 6 },
      { from: T(2, 0.5), to: T(2, 3.3), path: [b, S(12)], turn: -0.4, on: along(b, S(12), CATCHES[0]), times: CATCHES[1].map((t) => T(2, t)) },
      { from: T(2, 3.3), to: T(2, 3.66), at: TOPS[1], hop: 0.14 }, { from: T(2, m.well + 0.12), to: T(2, m.well + 1.35), at: WELLS[1], n: 3 },
      { from: T(3, L3 - 3.7), to: T(3, L3 - 1.4), via: [[1.4, -5.18], [0.85, -5.02]], at: BROWS[1], n: 6 }, { from: T(4, after4), to: T(4, after4 + 1.0), at: { x: 0.74, z: -5.02, turn: -0.2 }, n: 2 }, { from: T(5, 0.12), to: T(5, G - 0.16), at: { x: LINES[1].from[0], z: LINES[1].from[1], turn: -0.6 }, n: 3 }, { from: T(5, G + 0.5), to: T(5, G + 0.52), at: UPS[1], n: 1 },
      { from: T(6, K6 + 1.75), to: T(6, K6 + 2.15), at: { x: -2.03, z: -2.58, turn: -0.75 }, n: 2 }, { from: T(6, K6 + 3.1), to: T(6, K6 + 3.5), at: { x: -1.97, z: -2.57, turn: 0.1 }, n: 2 },
    ]; parts.push(...(this.more?.(w) ?? [])); return (all[key] = new Way(this.both[w].hipWide, w === 0 ? { x: -1.95, z: -2.46, turn: 1.1 } : { x: -2.6, z: -2.62, turn: 1.1 }, parts));
  }

  /* ------------------------------------------------------- the things -- */

  /** How far up the pail has come at second `t` of the song's line, 0 in the water to 1 at the top. */
  hauled(t) { return PULLS.reduce((s, [a, b, d]) => s + d * smooth((t - a) / (b - a)), 0); }

  /** `pail`: where it is by itself, and how much it lies in Jack's hand or between the two; `rope`: its end, and how much Jack holds of the other. */
  things(step, t) {
    const m = this.marks(), n = step.number, c = this.world.clock(this.i, t), swings = 0.36 * Math.sin((c * Math.PI) / 0.75), p = { pail: { x: HOOK[0], y: HIGH, z: HOOK[2], yaw: 0.35, swing: 0, roll: 0, full: 0, jack: 0, two: 0, jill: 0, her: 0 }, end: { x: HOOK[0], y: IDLE, z: HOOK[2], pail: 0 }, haul: { jack: 0, run: 0, up: 0 }, crown: { jack: 1, lift: 0, x: 0, y: 2, z: -4, spin: 0, gap: 0, fly: 0, hands: 0, hers: 0, whole: 0, show: 0 }, fly: this.flutter(step, t) }, { pail, end, haul, crown } = p;
    if (step.act === 'hello') { const k = after(t, m.crown - 0.15, 0.35), run = 1 - after(t, 0.9, 0.5) + after(t, m.go + 0.1, 0.4); Object.assign(pail, { two: 1 - k, jack: 1, swing: 0.42 * Math.sin(t * 7.2) * run + 0.13 * Math.sin(t * 3.3) * (1 - run) }); crown.jack = smooth((t - m.crown - 0.42) / 0.62); crown.lift = during(t, m.crown + 0.22, m.crown + 1.16, 0.26); return p; }
    if (step.act === 'hill') {
      const w = this.step.lines[0], hold = 1 - after(t, m.lets, 0.06); pail.jack = hold; pail.swing = swings * during(t, 0.3, w.to - 0.6, 0.4) * 1.25 + 0.3 * Math.sin((t - 2.95) * 6.5) * Math.exp(-(t - 2.95) * 0.9) * after(t, 2.8, 0.2) + 0.25 * Math.sin((t - m.well) * 7) * during(t, m.well, m.well + 1.8, 0.4);
      // He hooks it on, lets it go: it swings out over the well as things swing, and goes down into the water.
      const s = t - m.lets; end.pail = after(t, m.lets - 0.75, 0.5); if (s > -0.2) { const q = Math.max(0, s), out = Math.cos(q * 3.4) * Math.exp(-q * 1.05), from = [-1.285, 0.69], down = smooth((q - 1.15) / 1.25); pail.x = HOOK[0] + from[0] * out; pail.z = HOOK[2] + from[1] * out; pail.y = mix(2.835, HIGH, smooth(q / 0.34)); pail.y = mix(pail.y, LOW + 0.012 * Math.sin(c * 2.1), down); const own = smooth(q / 0.22); pail.roll = -0.4 * from[0] * out * (1 - down) * own + 0.16 * smooth((q - 2.2) / 0.3); pail.swing += 0.3 * from[1] * out * (1 - down) * own; pail.yaw = 0.35 + 0.8 * Math.sin(q * 1.3) * Math.exp(-q * 0.4); pail.full = smooth((q - 2.2) / 0.8); }
      haul.jack = after(t, m.lets + 0.1, 0.45); haul.run = -smooth((t - m.lets - 1.15) / 1.25); return p;
    }
    if (step.act === 'water') {
      const u = this.hauled(t), rim = after(t, m.rim, 0.75), s = t - 2.18, jolt = s > 0 ? Math.exp(-s * 1.9) : 0; Object.assign(pail, { x: mix(HOOK[0], ONRIM[0], rim), z: mix(HOOK[2], ONRIM[2], rim), y: mix(mix(LOW, HIGH, u) + 0.05 * Math.sin(s * 13) * jolt * (s > 0 ? 1 : 0), ONRIM[1], smooth(rim * 1.15 - 0.15)) + 0.1 * Math.sin(Math.PI * rim), full: 1 - 0.12 * after(t, 2.18, 0.5), swing: (0.2 * Math.sin(s * 5.1) * jolt + 0.05 * Math.sin(t * 5.3) * (u > 0.4 ? 1 : 0)) * (1 - rim), roll: (0.24 * Math.sin(s * 4.4 + 0.4) * jolt + 0.05 * Math.sin(t * 4.1)) * (1 - rim) + 0.16 * (1 - after(t, 0.1, 0.5)), yaw: 0.35 + 0.5 * Math.sin(t * 1.2) * (1 - rim), jill: during(t, m.rim - 0.3, m.rim + 1.0, 0.3) });
      end.pail = 1 - after(t, m.rim + 0.7, 0.5); haul.jack = 1 - after(t, m.rim + 0.75, 0.4); haul.run = u - 1; haul.up = u;
      // Before the step ends they carry it to the edge of the top, the pail between them.
      const L = step.length; pail.jill = Math.max(pail.jill, during(t, L - 4.7, L - 3.7, 0.35)); pail.her = after(t, L - 4.1, 0.4); pail.two = after(t, L - 1.6, 0.5); pail.swing += 0.16 * Math.sin((t - L) * 5.2) * during(t, L - 3.7, L - 0.2, 0.4); return p;
    }
    if (step.act === 'fell' || step.act === 'tumble' || step.act === 'fine') return this.fallen(step, t, p);
    void n; return this.danced(step, t, p);
  }

  /* ------------------------------------------- what hands can do here -- */

  /** Both have the pail between them: each a hand on its grip. Jack's is 0, Jill's 1. */
  between(e, up = 0, fore = 0) {
    if (e <= 0) return; const [a, b] = this.both.map((k) => k.group.position), dx = a.x - b.x, dz = a.z - b.z, l = Math.hypot(dx, dz) || 1, y = (a.y + b.y) / 2 + 0.415 + up; this.grip = [(a.x + b.x) / 2, y, (a.z + b.z) / 2 + 0.05 + fore];
    for (const w of [0, 1]) { const s = w ? -1 : 1; this.hand(w, w ? 1 : 0, [this.grip[0] + (dx / l) * s * 0.034, y, this.grip[2] + (dz / l) * s * 0.034], [w ? 0.3 : -0.3, -1, 0.12], [0, 0, -1], { much: e, hold: 'stick', along: 0.42 }); }
  }
  /** The pail hangs from Jack's left hand; the arm goes with its swing. */
  carries(e, swing = 0, out = 0.15, high = 0, w = 0) { if (e <= 0) return; const him = this.both[w]; palmTo(him, 0, -(him.wide + out), him.torso * 0.02 + high, 0.05 - 0.16 * swing, [-0.16 - high * 0.9, -1 + high * 0.9, 0.12], [0.9, 0, 0.35], { much: e, hold: 'stick', along: 0.42 }); }
  /** Hands on the rope: `t` the second of the pulling line (before it he only holds). */
  ropes(t, e) {
    this.grips = null; if (e <= 0) return; const { from, to } = HAUL, long = Math.hypot(from[0] - to[0], from[1] - to[1], from[2] - to[2]), at = (d) => to.map((v, c) => v + ((from[c] - v) * d) / long), TOPD = 0.27, him = this.both[0], ends = [];
    for (const h of [0, 1]) { const mine = PULLS.map((q, j) => [...q, j]).filter(([, , , j]) => j % 2 === h); let d = h ? TOPD : TOPD - 0.16, off = 0; if (h === 0 && t < PULLS[0][0]) { d = mix(TOPD - 0.16, TOPD, smooth((t + 0.35) / 0.42)); off = Math.sin(Math.PI * clamp01((t + 0.35) / 0.42)); } for (const [i, [a, b]] of mine.entries()) { if (t < a) break; d = TOPD - 0.17 * smooth((t - a) / (b - a)); const next = mine[i + 1]?.[0]; if (t > b && next) { const k = smooth((t - b) / (next - b - 0.02)); d = mix(TOPD - 0.17, TOPD, k); off = Math.sin(Math.PI * k); } } const p = at(d); ends.push([p, d]); this.hand(0, h, [p[0] - 0.05 * off, p[1], p[2] + 0.05 * off], [h ? -0.9 : 0.9, 0.42, 0.3], [h ? -0.35 : 0.35, 0.25, 1], { much: e, hold: off > 0.35 ? 'grab' : 'stick', along: 0.42 }); }
    ends.sort((a, b) => b[1] - a[1]); this.grips = [...ends.map(([p]) => p), [to[0] - 0.12, TOP + 0.3, to[2] + 0.1], [to[0] - 0.2, TOP + 0.02, to[2] + 0.02], [to[0] - 0.02, TOP + 0.012, to[2] + 0.12]];
    // He pulls with his back and his knees, not with his hands alone.
    let pull = 0; for (const [a, b] of PULLS) pull = Math.max(pull, during(t, a, b + 0.12, 0.16)); squash(him, 0.75 * pull * e); him.body.rotation.x -= 0.13 * pull * e; him.hips.position.z -= 0.04 * pull * e; him.head.rotation.x += 0.08 * pull * e;
  }
  /** Jill with her hands on the rim, leaning in. */
  leans(e, deep = 1) { if (e <= 0) return; const her = this.both[1]; her.body.rotation.x += 0.2 * e * deep; [[1, 0.98, 0.0], [0, 0.42, 0.0]].forEach(([i, a]) => { this.hand(1, i, [WELL.x + Math.sin(a) * 0.68, RIM + 0.012, WELL.z + Math.cos(a) * 0.68], [i ? 0.1 : -0.1, 0, 1], [0, -1, 0], { much: e, hold: 'flat' }); }); }

  /* ---------------------------------------------------------- the acts -- */

  /** They come running through the wet meadow, the empty pail between them; they wave; each jumps at the own name; Jill gives Jack her crown of flowers; and off they run to the hill. */
  do_hello(step, t) {
    const { name: N, crown: c, go } = this.marks(), [him, her] = this.both, P = this.props; this.looks[0].push(['child', 1]); this.looks[1].push(['child', 1]); for (const w of [0, 1]) look(this.both[w], 'open', t < c - 0.2 ? 'laugh' : 'smile');
    this.between(P.pail.two); this.carries(1 - P.pail.two, P.pail.swing);
    wave(him, 1, t, during(t, 0.55, N - 0.02, 0.36)); wave(her, 0, t * 0.94 + 0.6, during(t, 0.7, N + 0.3, 0.36));
    // JACK … and JILL.
    const jack = during(t, N - 0.05, N + 0.85, 0.24), jill = during(t, N + 0.38, N + 1.45, 0.24); this.hurrah(0, 1, t, jack); this.jump(0, t, N + 0.46, 0.13, 0.4); this.hurrah(1, 0, t, jill); this.jump(1, t, N + 1.02, 0.13, 0.4); this.looks[0].push(['other', during(t, N + 0.7, N + 1.4, 0.25) * 0.8]);
    // Her crown goes on to his head; he bends his knees for it.
    her.body.rotation.z -= 0.1 * during(t, c + 0.2, c + 1.2, 0.35); const reach = during(t, c - 0.12, c + 1.26, 0.28), low = during(t, c + 0.12, c + 1.22, 0.3); if (reach > 0) this.late.push(() => { // On her own head she has it by both sides; reaching over to him she has it by its near edge.
      const { at, wide } = this.crownAt(), k = smooth(P.crown.jack * 1.6); for (const i of [0, 1]) { const s = i ? 1 : -1, y = her.group.rotation.y, a = mix(wide, 0.13, k), b = 0.86 * wide * k, near = i ? k : 0; this.hand(1, i, [mix(at.x + Math.cos(y) * s * a - Math.sin(y) * b, at.x - 0.62 * wide, near), at.y - 0.012, mix(at.z - Math.sin(y) * s * a - Math.cos(y) * b, at.z + 0.8 * wide, near)], [-s * 0.25, 0.75, 0.6], [-s, 0, 0.1], { much: reach, hold: 'soft' }); } }); squash(him, 1.35 * low); him.body.rotation.x += 0.07 * low; him.body.rotation.z += 0.17 * low; him.head.rotation.z += 0.05 * low; this.looks[1].push(['other', during(t, c - 0.05, c + 1.5, 0.3)]); this.looks[0].push(['other', during(t, c + 0.05, c + 0.85, 0.3) * 0.9]);
    // How fine he is! She claps, he shows himself.
    const fine = during(t, c + 1.08, go + 0.15, 0.3); if (fine > 0) { this.hip(0, 1, fine); him.body.rotation.x -= 0.07 * fine; him.body.rotation.y += 0.22 * Math.sin((t - c) * 4.4) * fine; const time = go - c > 1.9; /* a longer greeting leaves no time for a hop */ if (time) this.jump(0, t, c + 1.75, 0.08, 0.36); this.clap(1, t, fine); if (time) this.jump(1, t, c + 1.6, 0.08, 0.36); this.laugh(0, fine); this.laugh(1, fine); }
    // Up there! And they run, hand in hand.
    const runs = after(t, go - 0.1, 0.4); this.point(1, 1, [WELL.x, TOP + 1.2, WELL.z], during(t, go - 0.12, go + 0.75, 0.25)); this.hold(1, 0, after(t, go + 1.2, 0.5), 0); for (const w of [0, 1]) { this.looks[w].push([[WELL.x, TOP + 1.0, WELL.z], runs * (1 - after(t, step.length - 0.7, 0.5)) * 0.8]); this.free[w] = mix(0.52, 0.8, runs); if (runs > 0.4) this.laugh(w); }
  }

  /** "Jack and Jill went UP the HILL": a stone for every half beat, hand in hand, the pail swinging; a great step on UP, a leap on to the top on HILL. Then to the well, and the pail goes down. */
  do_hill(step, t) {
    const [l] = step.lines, m = this.marks(), hill = l.words[6][0], [him, her] = this.both, P = this.props, climb = 1 - after(t, hill - 0.4, 0.2), M = step.means?.[this.lang]; for (const w of [0, 1]) look(this.both[w], 'open', 'laugh');
    const idle = after(t, m.falls + 1.2, 0.8); this.play(t, [idle * 0.0, idle], [[], [0, 1]]); for (const w of [0, 1]) if (t < m.falls + 1) this.laugh(w);
    { const calls = during(t, 1.36, 2.3, 0.24); if (calls > 0) palmTo(her, 1, her.wide * 0.7 + 0.04 * Math.sin(t * 9), her.torso * 1.12, 0.29, [0.15 + 0.3 * Math.sin(t * 9), 1, 0.35], [-0.5, 0.1, -0.8], { much: calls, hold: 'open' }); }
    this.hold(1, 0, 1 - after(t, 1.3, 0.26), 0.7 * Math.sin((t * Math.PI) / 0.75) * climb); const up = during(t, hill - 0.1, l.to + 0.95, 0.24), again = M ? during(t, M[0] - 0.05, M[1] + 0.1, 0.3) : 0, sits = after(t, m.well, 0.4);
    // The pail goes with him; at the top he holds it out, the other arm high.
    this.carries(1 - after(t, m.lets + 0.04, 0.36), P.pail.swing, 0.15 + 0.1 * up, 0.17 * up + 0.42 * during(t, m.lets - 0.6, m.lets + 0.5, 0.36)); this.hurrah(0, 1, t, up); for (const i of [0, 1]) this.hurrah(1, i, t, during(t, hill + 0.5, Math.max(l.to + 1.25, hill + 1.7), 0.24)); this.jump(0, t, hill + 0.85, 0.12, 0.4); this.jump(1, t, hill + 1.3, 0.1, 0.36);
    // Told again: from down there … up … to here.
    if (again > 0) { const k = clamp01((t - M[0]) / (M[1] - M[0] - 0.3)), rise = smooth((k - 0.35) / 0.45), at = [mix(-0.5, 0.75, rise), mix(0.7, TOP + 2.1, rise), mix(-2.6, -5.4, rise)]; this.point(0, 1, at, again); this.point(1, 1, at, again * 0.95); for (const w of [0, 1]) this.looks[w].push([at, again * (1 - after(t, M[1] - 0.6, 0.3)) * 0.8]); this.jump(1, t, M[0] + 0.86 * (M[1] - M[0]), 0.09, 0.36); }
    for (const w of [0, 1]) { this.looks[w].push([[WELL.x, TOP + 0.6, WELL.z], during(t, 0.4, hill - 0.3, 0.4) * 0.55], ['child', during(t, hill - 0.2, m.well, 0.3)], [[WELL.x, RIM, WELL.z], sits * (1 - idle)]); this.free[w] = 0.75 - 0.23 * after(t, hill - 0.3, 0.3); }
    // The well: he hangs the pail on and lets it go; both look after it.
    this.ropes(-1, P.haul.jack); this.leans(during(t, m.well + 1.35, m.falls + 1.4, 0.45), 1); const oh = during(t, m.falls - 0.1, m.falls + 0.9, 0.2); if (oh > 0.4) for (const w of [0, 1]) look(this.both[w], 'open', w ? 'laugh' : 'oh'); her.body.position.y -= 0.02 * oh; this.shake(1, t, oh); this.looks[0].push(['child', idle * 0.8]); void him;
  }

  /** "To fetch a PAIL of WATER": hand over hand he pulls; it comes up over the rim; and on the word the water leaps and glitters. */
  do_water(step, t) {
    const [l] = step.lines, [him, her] = this.both, P = this.props, m = this.marks(), wet = l.words[5][0], M = step.means?.[this.lang], pailUp = l.words[3][0], pail = [P.pail.x, P.pail.y - 0.2, P.pail.z], free = after(t, (M?.[1] ?? m.rim + 0.9) + 0.8, 0.7), L = step.length, off = after(t, L - 4.7, 0.5); for (const w of [0, 1]) look(this.both[w], 'open', 'smile'); this.play(t, [free * (1 - off), free * (1 - off)]);
    // Off with it, to the edge of the top: she lifts it over the rim, he takes hold too; a butterfly comes by.
    if (off > 0) { this.carries(P.pail.her * (1 - P.pail.two), P.pail.swing, 0.13, 0.34 * during(t, L - 4.1, L - 3.2, 0.35), 1); this.between(P.pail.two); const e = P.fly.on * after(t, L - 2.4, 0.5); this.looks[0].push([pail, off * (1 - after(t, L - 2.6, 0.4)) * 0.8], [[P.fly.x, P.fly.y, P.fly.z], e]); this.looks[1].push(['other', off * 0.6 * (1 - e)], ['child', e * 0.7]); if (e > 0.4) this.laugh(0); }
    this.ropes(t, P.haul.jack); this.leans(1 - after(t, wet - 0.22, 0.24), 1 - 0.5 * after(t, pailUp - 0.2, 0.3)); const joy = during(t, wet - 0.14, m.rim - 0.15, 0.2);
    for (const i of [0, 1]) this.hurrah(1, i, t, joy); this.jump(1, t, wet + 0.42, 0.12, 0.4); this.jump(1, t, wet + 1.1, 0.1, 0.4); if (t > pailUp - 0.1 && t < m.rim + 1.6) { this.laugh(0); this.laugh(1); } if (t > pailUp - 0.1 && t < wet - 0.05) look(her, 'open', 'gasp'); this.shake(0, t, joy); him.body.rotation.x -= 0.05 * joy;
    for (const w of [0, 1]) this.looks[w].push([pail, 1 - after(t, wet + 0.75, 0.3)], ['child', during(t, wet + 0.7, m.rim, 0.3)], [pail, during(t, m.rim - 0.1, m.rim + 1.1, 0.3)]);
    // She brings it to the rim.
    if (P.pail.jill > 0) this.late.push(() => { this.hand(1, 0, [P.pail.x, P.pail.y, P.pail.z], [-0.15, 0.1, 1], [0, -1, 0.1], { much: P.pail.jill, hold: 'stick', along: 0.42 }); });
    // Told again: here it is, the pail, full of water; she lets it run through her fingers.
    if (M) { const e = during(t, M[0] + 0.1, M[1] + 0.3, 0.3); this.point(0, 1, [P.pail.x, P.pail.y - 0.12, P.pail.z], e); this.late.push(() => this.dips(t, e)); for (const w of [0, 1]) this.looks[w].push([pail, e * 0.7], ['child', during(t, M[1] - 0.5, M[1] + 0.6, 0.25)]); if (e > 0.4) { this.laugh(0); this.laugh(1); } } else { const e = during(t, m.rim + 0.75, m.rim + 2.1, 0.3); this.late.push(() => this.dips(t, e)); if (e > 0.4) this.laugh(1); }
  }
  /** Her fingers play in the full pail. */
  dips(t, e) { if (e <= 0) return; const { x, y, z } = this.props.pail; this.hand(1, 1, [x + 0.05, y - 0.1 + 0.05 * Math.abs(Math.sin(t * 5.2)), z + 0.02], [-0.2, -0.75, 0.6], [0, 0.35, -0.9], { much: e, hold: 'give', along: 0.7 }); }

  /** Where the crown is: on her head, on his, or in her hands between the two. */
  crownAt() {
    const a = this.onHead(1, this.c0 ??= V(0, 0, 0), this.q0 ??= new THREE.Quaternion()), b = this.onHead(0, this.c1 ??= V(0, 0, 0), this.q1 ??= new THREE.Quaternion()), { jack: k, lift } = this.props.crown; this.cq ??= new THREE.Quaternion(); this.cp ??= V(0, 0, 0); this.cp.lerpVectors(a.p, b.p, k); this.cp.y += 0.13 * lift * (0.55 + 0.45 * Math.sin(Math.PI * clamp01(k))); this.cq.slerpQuaternions(a.q, b.q, k); return { at: this.cp, q: this.cq, wide: mix(a.wide, b.wide, k) };
  }
  onHead(w, p, q) { const who = this.both[w], R = who.R; who.skull.updateWorldMatrix(true, false); p.set(0, R * (w ? 0.5 : 0.56), -R * 0.1); who.skull.localToWorld(p).sub(this.off); who.skull.getWorldQuaternion(q).multiply(this.tilt ??= new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.16, 0, 0))); return { p, q, wide: R * (w ? 1.0 : 1.04) }; }
}
export { HOOK, TIED };
