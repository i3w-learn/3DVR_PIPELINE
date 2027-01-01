/**
 * What the calf and the rooster do in "Day and night" (jheel.js), step by step. The calf sleeps in the grass before the veranda until the rooster
 * crows from his stone in the lake; then it stands up, warms itself, grazes and jumps for joy when the children play.
 *
 * Each pose is a sum of the second of the step; in the first second of a step it is mixed out of the last step going on. Registers nothing.
 */
import { as, gallop, leap, lying, brood, peck } from './jheel-chaal.js';
import { Janwar } from './jheel-janwar.js';
import { ROCK } from './jheel-place.js';
import { EYE, after, blend, clamp01, during, ground, hold, mix, smooth, some } from './jheel-stuff.js';

const FLOW = 1.0, CALF = 1.06, COCK = 1.72;
/** Where the calf is at home, and which way it stands: from the side, its head to the lake. */
const HOME = { x: -0.54, z: -4.62, yaw: -1.0 }, DROP = 0.475;
/** Where it is after the game, and lies down for the night. */
const RUN = 0.03, REST = { x: HOME.x + Math.sin(HOME.yaw) * RUN, z: HOME.z + Math.cos(HOME.yaw) * RUN };
const EYES = { child: [0, 1.26, 0.3], light: [-4, 1.6, -5] };

export class Herd {
  constructor(set) { this.set = set; this.calf = new Janwar(set, 'bachhda'); this.cock = new Janwar(set, 'murga'); this.calf.space.scale.setScalar(CALF); this.cock.space.scale.setScalar(COCK); }
  get ready() { return !!(this.calf.built && this.cock.built); }
  /** A place of the set, in the calf's (or the rooster's) own measure. */
  own(who, [x, y, z]) { const k = who === this.calf ? CALF : COCK; return [x / k, y / k, z / k]; }
  child() { const o = this.set.position; return [EYE[0] - o.x, EYE[1] + 0.06 - o.y, EYE[2] - o.z]; }

  /** How far neck and head turn so that it looks at a place: the neck does a part, the head the rest. */
  look(who, p, to, k = 1, most = 1.25) {
    if (k <= 0) return p; const s = who === this.calf ? CALF : COCK, h = who.marks.nose, c = Math.cos(p.yaw), n = Math.sin(p.yaw), hx = p.x + h[2] * n * 0.8, hz = p.z + h[2] * c * 0.8, hy = p.y + h[1] + p.hip[0], d = [to[0] / s - hx, to[1] / s - hy, to[2] / s - hz], yaw = Math.atan2(d[0], d[2]) - p.yaw, y = Math.max(-most, Math.min(most, Math.atan2(Math.sin(yaw), Math.cos(yaw)))), up = Math.max(-0.5, Math.min(0.5, Math.atan2(d[1], Math.hypot(d[0], d[2])))); const bird = who === this.cock;
    return as(p, { neck: [mix(p.neck[0], y * (bird ? 0.35 : 0.62), k), p.neck[1]], head: [mix(p.head[0], y * (bird ? 1 : 0.92), k), mix(p.head[1], p.head[1] - up * 0.7, k), p.head[2]], spot: this.own(who, to) });
  }

  show(plan, i, t, world) {
    if (!this.ready) return; this.plan = plan; this.world = world; const old = t < FLOW ? world.origin(i) : null, k = smooth(t / FLOW), clock = world.clock(i, t); for (const [who, how] of [[this.calf, 'calfs'], [this.cock, 'cocks']]) { let p = this[how](i, t, clock); if (old) p = blend(this[how](old.i, old.t + t, clock), p, k); p = this[`${how}Answer`](p, clock); who.glow(0.5 * world.touch.warm(who === this.calf ? 'calf' : 'cock')); who.show(p, { clock, far: who === this.calf ? 0.5 : 1.5 }); }
    this.calf.body.group.updateMatrixWorld(true);
  }
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0; }

  calfs(i, t, clock) {
    const { calf } = this, { steps } = this.plan, step = steps[i], at = (n) => this.sec(step.at[n]), H = calf.home, g = (x, z) => ground(x, z) / CALF, base = as(calf.STAND, { x: HOME.x / CALF, z: HOME.z / CALF, y: g(HOME.x, HOME.z), yaw: HOME.yaw, smile: 0.35, wag: 0.4, spot: this.own(calf, this.child()) }), child = this.child();
    /* Its feet on a stand that is a little open, as a calf's are. */ const stands = as(base, { feet: base.feet.map(([x, y, z, f, o], n) => [x * 1.12, y, z + [0.05, -0.04, -0.06, 0.05][n], f, o]) });
    const asleep = (k, p = stands) => as(lying(p, H, 1, DROP), { neck: [0.35 * k, mix(0, 0.62, k)], head: [0.35 * k, mix(0, 0.35, k), 0.1 * k], eyes: { lid: k, happy: 0, soft: 0.2 }, earL: [-0.25 * k, 0, 0], earR: [-0.25 * k, 0, 0] });
    if (step.act === 'wait') { const N = at('night'), up = during(t, at('day') - 0.3, 99, 0.8), p = asleep(1 - 0.9 * up); return this.look(calf, as(p, { eyes: { lid: 1 - up, happy: 0 } }), child, up * after(t, N, 0.8)); }
    if (step.act === 'morning') {
      const C = step.at.crow, rise = 1 - after(t, C + 2.2, 2.0), hears = during(t, C + 0.05, C + 2.2, 0.25), p = rise > 0.001 ? as(lying(stands, H, rise, DROP), {}) : stands, shake = during(t, C + 4.3, C + 5.0, 0.2); let q = as(p, { earL: [0.35 * hears, 0.2, 0], earR: [0.35 * hears, 0.2, 0], brow: hears, shake: shake * 0.8, eyes: { wide: hears * 0.6 }, tail: [0.3 * shake, 0] }); q = this.look(calf, q, EYES.light, 1 - after(t, C - 0.1, 0.4)); q = this.look(calf, q, this.world.rooster, hears); return this.look(calf, q, child, after(t, C + 4.6, 0.7));
    }
    if (step.act === 'sun') { const L = at('light'), warm = during(t, at('sun'), L + 2.6, 0.8); let q = as(stands, { neck: [0, -0.16 * warm], head: [0, -0.12 * warm, 0], eyes: { lid: 0.96 * during(t, L + 0.2, L + 2.4, 0.4), happy: 1, soft: 0.4 }, smile: 0.35 + 0.5 * warm, wag: 0.6 }); q = this.look(calf, q, EYES.light, warm, 0.7); return this.look(calf, q, child, 1 - warm); }
    if (step.act === 'day') { const B = at('blue'), eats = Math.max(1 - after(t, B - 0.3, 0.9), after(t, B + 5.2, 1.0)) * after(t, 0.1, 1.0), tug = 0.03 * Math.sin(clock * 5.2) * eats; const q = as(stands, { neck: [0.12 * eats, 0.95 * eats + tug], head: [0.1 * eats, 0.30 * eats - tug * 2, 0], pitch: 0.05 * eats, chew: eats + 0.7 * after(t, B, 0.5) * (1 - eats), earL: [0.1, 0.1, 0], earR: [0.1, 0.1, 0], wag: 0.8 }); const kite = this.look(calf, q, this.world.kite(i, t), during(t, B - 0.1, B + 2.6, 0.5)); return this.look(calf, kite, child, during(t, B + 2.4, B + 4.8, 0.5)); }
    if (step.act === 'play') {
      const T = this.world.ball.times(step, at('play')).throws, S = T.at(-1).lands, run = smooth((t - T[1].at) / 1.25), back = 0, far = RUN * (run - back); let q = as(stands, { smile: 0.8, wag: 0.8, flick: 0.4, x: (HOME.x + Math.sin(HOME.yaw) * far) / CALF, z: (HOME.z + Math.cos(HOME.yaw) * far) / CALF }); q.y = g(q.x * CALF, q.z * CALF); if (run > 0.001 && run < 0.999) q = blend(q, gallop(q, H, far / CALF, { long: 0.62, high: 0.08, wild: 0.8, lift: 0.05 }), smooth(Math.min(run, 1 - run) * 9));
      { const fly = T.at(-1), over = smooth((t - fly.at - 0.05) / (S - fly.at)); /* the last throw goes over its back: its head goes round by the front, from the hands to the place in the water */ q = this.look(calf, q, this.world.ball.at(i, over > 0 ? fly.at : t).p, 1, 0.9); if (over > 0) q = this.look(calf, q, this.world.ball.at(i, Math.max(t, S)).p, over, 0.9); } q = this.look(calf, q, child, during(t, S + 2.4, S + 5, 0.5)); for (const [a, l, h, sd] of [[T[0].at + 0.1, 1.0, 0.2, 0.5], [T[2].at + 0.1, 1.1, 0.26, -0.5], [S + 0.75, 1.05, 0.24, 0.4]]) q = leap(q, H, clamp01((t - a) / l), { high: h, kick: 1, side: sd }); const oh = during(t, S - 0.05, S + 0.7, 0.15); { const won = this.world.won, s = won?.i === i ? t - won.at - 0.6 : -1; if (s > 0) for (const o of [0, 1.35]) q = leap(q, H, clamp01((s - o) / 1.1), { high: 0.24, kick: 1, side: o ? -0.5 : 0.5 }); } return as(q, { eyes: { wide: Math.max(q.eyes.wide, oh) }, brow: oh });
    }
    const night = as(stands, { x: REST.x / CALF, z: REST.z / CALF, y: g(REST.x, REST.z) }), curl = (k, p) => as(p, { neck: [p.neck[0] * (1 - k) + 1.9 * k, mix(p.neck[1], 0.5, k)], head: [p.head[0] * (1 - k) + 2.4 * k, mix(p.head[1], 0.4, k), 0.16 * k], eyes: { lid: Math.max(p.eyes.lid ?? 0, k), happy: 0, soft: 0.2 }, earL: [-0.25 * k, 0, 0], earR: [-0.25 * k, 0, 0], wag: 0.4 * (1 - k) });
    if (step.act === 'evening') { const down = after(t, 4.6, 2.2), q = down > 0.001 ? lying(night, H, down, DROP) : night; return this.look(calf, this.look(calf, q, this.world.sun(i, t), 0.9 * (1 - after(t, 8.4, 0.8)), 0.8), child, after(t, 8.4, 0.8) * 0.8); }
    if (step.act === 'again') { const C = step.at.crow, k = 1 - after(t, C + 0.1, 0.9), rise = 1 - after(t, C + 1.6, 2.0), hears = during(t, C + 0.3, C + 1.8, 0.3); let q = rise > 0.001 ? lying(night, H, rise, DROP) : night; q = this.look(calf, q, this.world.rooster, hears); q = this.look(calf, q, child, after(t, C + 3.0, 0.7)); return as(curl(k, q), { smile: 0.8 * (1 - k), shake: 0.7 * during(t, C + 3.6, C + 4.2, 0.2) }); }
    const q = lying(night, H, 1, DROP); if (step.act === 'sleep') { const k = after(t, 1.6, 1.8); return curl(k, this.look(calf, q, child, 0.8 * (1 - k))); } const to = step.act === 'night' ? this.world.fly ?? child : step.act === 'moon' ? this.world.sun(i, t) : this.world.high(-6, 28), turns = during(t, 5.6, 8.4, 0.5); return this.look(calf, this.look(calf, q, to, 0.9, 0.8), child, turns);
  }
  /** Touched: its tongue comes out and licks its nose; touched again: a jump for joy. */
  calfsAnswer(p) {
    let q = p; this.world.touch.of('calf', (n, t) => { const k = hold(t, 0.2, 1.8, 0.6), lies = clamp01(-p.hip[0] / (DROP * 0.6)); q = this.look(this.calf, q, this.child(), k); if (n && lies < 0.2) q = leap(q, this.calf.home, clamp01((t - 0.02) / 1.0), { high: 0.24, kick: 1, side: -0.5 } /* it bends away from who stands before it */); else q = as(q, { tongue: hold(t, 0.35, 1.3, 0.4) * 0.8, curl: Math.sin(t * 5) * hold(t, 0.35, 1.3, 0.4) * 0.8, head: [q.head[0], q.head[1] - 0.1 * k, q.head[2] + (n ? -0.3 : 0.22) * k], smile: mix(q.smile, 1, k), eyes: { lid: mix(q.eyes.lid, 0.97 * hold(t, 0.35, 1.5, 0.3), k), happy: 1 } }); if (!n) q = as(q, { flick: k }); }); return q;
  }

  cocks(i, t, clock) {
    const { cock } = this, step = this.plan.steps[i], at = (n) => this.sec(step.at[n]), H = cock.home, y = (ROCK[1] + 0.258) / COCK, child = this.child(), p = as(cock.STAND, { feet: cock.STAND.feet.map(([a, b, c, f, o], n) => [a * 1.45, b, c + (n ? 0.034 : -0.050), f, o]), x: (ROCK[0] + 0.03) / COCK, z: (ROCK[2] - 0.01) / COCK, y, yaw: -1.22, tail: [0.1, 0], spot: this.own(cock, child) }), glance = (q, own) => { const n = Math.floor(clock / 1.9 + own), a = (some(n, 71) - 0.5) * 1.3, b = (some(n - 1, 71) - 0.5) * 1.3, k = smooth(((clock / 1.9 + own) % 1) / 0.12); return as(q, { neck: [mix(b, a, k) * 0.35, q.neck[1]], head: [mix(b, a, k), q.head[1] + 0.1 * (some(n, 72) - 0.5), 0] }); };
    const sleeps = (k) => as(brood(p, H, k, 0.085), { neck: [3.0 * k, 1.45 * k], head: [3.0 * k, 1.0 * k, 0.2 * k], wings: [0.24 * k, 0.24 * k], eyes: { lid: k, happy: 0 }, tail: [0.1 - 0.35 * k, 0], pitch: 0.12 * k });
    if (step.act === 'wait') return sleeps(1);
    if (step.act === 'morning') {
      const C = step.at.crow, S = at('sun'), wake = after(t, Math.min(S, C - 1.6), 0.8), q0 = wake < 0.999 ? blend(sleeps(1), p, wake) : p, flap = during(t, C - 0.75, C + 0.02, 0.18), call = during(t, C - 0.12, C + 2.25, 0.22), done = after(t, C + 2.5, 0.5), high = during(t, C - 0.8, C + 2.4, 0.4); let q = as(q0, { hip: [q0.hip[0] + 0.012 * high, 0], pitch: q0.pitch - 0.10 * flap - 0.16 * call, wings: [1.7 * flap + 0.35 * call, 1.7 * flap + 0.35 * call], flap: 1.5 * flap, neck: [q0.neck[0] * (1 - call), q0.neck[1] - 0.22 * call - 0.1 * flap], head: [q0.head[0] * (1 - call), q0.head[1] - 0.52 * call, 0], jaw: 2.3 * call * (0.72 + 0.28 * Math.sin(clock * 9)), tail: [q0.tail[0] - 0.16 * call, 0], eyes: { lid: Math.max(q0.eyes.lid, 0.9 * during(t, C + 0.1, C + 2.0, 0.2)), happy: 1 }, shake: 0.07 * call }); if (done > 0) q = this.look(cock, q, child, done, 1.4); return q;
    }
    if (step.act === 'sun') { const L = at('light'); let q = glance(p, 0); q = as(q, { shake: 0.55 * during(t, L + 0.3, L + 1.1, 0.2), wings: [0.2 * during(t, L + 0.2, L + 1.2, 0.3), 0.2 * during(t, L + 0.2, L + 1.2, 0.3)] }); return this.look(cock, q, child, during(t, L + 2, L + 4, 0.25), 1.4); }
    if (step.act === 'day') { const B = at('blue'); let q = glance(p, 1); for (const a of [1.3, 1.9, 2.4, B + 5.2, B + 5.8]) q = peck(q, during(t, a, a + 0.5, 0.18) * 0.7, 0.03); return this.look(cock, q, this.world.kite(i, t), during(t, B, B + 2.4, 0.2), 1.4); }
    if (step.act === 'play') { const S = this.world.ball.times(step, at('play')).splash, f = during(t, S - 0.3, S + 0.8, 0.15); let q = this.look(cock, glance(p, 2), this.world.ball.at(i, t).p, after(t, S - 1, 0.2), 1.4); q = as(q, { wings: [1.6 * f, 1.6 * f], flap: 1.4 * f, hip: [0.02 * f, 0], neck: [q.neck[0], q.neck[1] - 0.2 * f], jaw: 0.6 * f, eyes: { wide: f } }); return q; }
    const n = this.plan.steps.findIndex((s) => s.act === 'evening'); if (i === n) return blend(glance(p, 3), sleeps(1), after(t, 8, 1.6)); if (step.act !== 'again') return sleeps(1); const C = step.at.crow, call = during(t, C - 0.12, C + 2.25, 0.22), q0 = blend(sleeps(1), p, after(t, C - 1.4, 0.8)); return as(q0, { pitch: q0.pitch - 0.16 * call, neck: [q0.neck[0] * (1 - call), q0.neck[1] - 0.22 * call], head: [q0.head[0] * (1 - call), q0.head[1] - 0.52 * call, 0], jaw: 2.3 * call, wings: [0.22 * call, 0.22 * call] });
  }
  /** Touched: he beats his wings; touched again: he shakes his comb, and looks with one eye and then with the other. */
  cocksAnswer(p) { let q = p; this.world.touch.of('cock', (n, t) => { const k = hold(t, 0.15, 1.2, 0.5); q = as(q, { eyes: { lid: q.eyes.lid * (1 - k) } }); if (n) q = as(this.look(this.cock, q, this.child(), k, 1.4), { head: [mix(q.head[0], 0.75 * Math.sign(Math.sin(t * 4.2)) * smooth(Math.abs(Math.sin(t * 4.2)) * 2), k), q.head[1], 0.4 * k * Math.sin(t * 4.2)], shake: 0.5 * hold(t, 0.1, 0.5, 0.3) }); else q = as(q, { wings: q.wings.map((w) => Math.max(w, 1.7 * k)), flap: Math.max(q.flap, 1.5 * k), hip: [q.hip[0] + 0.02 * k, q.hip[1]], pitch: q.pitch - 0.14 * k, neck: [q.neck[0], q.neck[1] - 0.2 * k], jaw: Math.max(q.jaw, 0.5 * hold(t, 0.2, 0.9, 0.3)) }); }); return q; }
  remove() { this.calf.remove(); this.cock.remove(); }
}
