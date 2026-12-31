/**
 * What the two guests do from the fifth step on (amrai-bachche.js: who they are, how they sit, and the first four). Here
 * they also stand and walk: the boy brings the water, both dance, both walk in the parade; at the end they stand with
 * Bandar Mama and share.
 *
 * In the whole song (step 8) the first round is the story again, so they do again what they did in those steps
 * (`part`); each part flows out of the one before it, as steps do.
 */
import { blend as mixed } from './sawan-stuff.js';
import { armBetween, namaste, palmTo, toMouth } from './jadu-folk.js';
import { look as plainLook } from './sawan-kids.js';
import { BIG, Guests, SEATS } from './amrai-bachche.js';
import { BYE, FRIENDS, LINE, parade, partAt, rounds, WATER } from './amrai-naach.js';
import { CUP_AT } from './amrai-cheez.js';
import { topBall } from './amrai-dawat.js';
import { after, BENCH, clamp01, during, G, hop, mix, smooth, TABLE, TAU } from './amrai-jagah.js';

const FLOW = 1.05, SEAT = G + BENCH.high + 0.004, P = new THREE.Vector3(), Q = new THREE.Vector3(), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const look = (who, eyes, mouth, brow = mouth) => { plainLook(who, eyes, mouth, brow); const w = who.face.want, k = mouth === 'laugh' ? 1 : mouth === 'smile' ? 0.7 : 0; if (!k) return; w.up += 0.062 * k; w.out += 0.045 * k; w.cheek = 1; w.brow0 += 0.034 * k; w.brow1 += 0.030 * k; if (eyes === 'open') w.top += 0.03; if (mouth === 'laugh') { w.top += 0.018; w.bottom -= 0.035; } };
/** Where each comes down before the bench. */
const DOWN = [[1.00, -1.80], [1.40, -1.56]], CUPS = [0.775, -1.815];
/** A way in straight pieces: [[from when, x, z], …]. Where one is, which way one goes, how many steps of `long` metres so far, how much one walks. */
function route(t, keys, long = 0.235) {
  let far = 0; for (let i = 0; i < keys.length - 1; i += 1) { const [a, x0, z0] = keys[i], [b, x1, z1] = keys[i + 1], d = Math.hypot(x1 - x0, z1 - z0); if (t < b || i === keys.length - 2) { const k = smooth((t - a) / (b - a)); return { x: mix(x0, x1, k), z: mix(z0, z1, k), dir: d > 0.02 ? Math.atan2(x1 - x0, z1 - z0) : null, steps: (far + d * k) / long, long, go: d > 0.02 ? during(t, a - 0.02, b + 0.06, 0.16) : 0 }; } far += d; } return null;
}

export class Saathi extends Guests {
  /** Second `t` of step `i` as it is played: in the first round of the whole song that is a second of an older step. */
  real(plan, i, t, world) { const step = plan.steps[i], a = step.act === 'all' ? partAt(plan, step, t, 1.75) : null; return a ? { i: a.n, t: t - a.shift, part: a, world: { ...world, touch: (what) => world.touch(what, i, t), clock: (_, q) => world.clock(i, q + a.shift) } } : { i, t, part: null, world }; }
  /** What is on, since when, and what went before it. */
  part(plan, i, t, world) {
    const step = plan.steps[i], now = this.real(plan, i, t, world), old = (b) => (b ? this.real(plan, b.i, b.t + t, world) : null); if (step.act !== 'all') return { ...now, since: t, last: old(world.origin(i)) };
    const { acts, parade: [m0] } = rounds(plan, step), own = { i, t, world }, on = now.part ? acts.indexOf(now.part) : -1; if (on >= 0) { const b = acts[on - 1]; return { ...now, since: t - now.part.from, last: b ? { ...now, i: b.n, t: t - b.shift, world: { ...now.world, clock: (_, q) => world.clock(i, q + b.shift) } } : own }; }
    const from = m0 - 1.75; if (t >= from) { const b = acts.at(-1); return { ...own, since: t - from, last: { i: b.n, t: t - b.shift, world: { ...world, touch: (what) => world.touch(what, i, t), clock: (_, q) => world.clock(i, q + b.shift) } } }; } return { ...own, since: t, last: old(world.origin(i)) };
  }
  act(plan, i, t, world) {
    const { since, last: before, ...now } = this.part(plan, i, t, world), last = since < FLOW ? before : null, k = smooth(since / FLOW); let had = null; this.from = world;
    if (last) { this.world = last.world; this.raw(plan, last.i, last.t); had = this.props; this.joints.forEach((l, w) => { l.forEach((o, j) => { this.held[w][j].p.copy(o.position); this.held[w][j].q.copy(o.quaternion); }); this.both[w].feet.forEach((f, j) => Object.assign(this.feet[w][j], f)); }); }
    this.world = now.world; this.raw(plan, now.i, now.t); if (!last) return;
    this.joints.forEach((l, w) => { l.forEach((o, j) => { o.position.lerpVectors(this.held[w][j].p, o.position, k); if (!this.both[w].arms.some((a) => o === a.shoulder || o === a.elbow || o === a.hand)) o.quaternion.copy(this.held[w][j].q.slerp(o.quaternion, k)); }); for (const a of this.both[w].arms) armBetween(a, ...[a.shoulder, a.elbow, a.hand].map((o) => this.held[w][l.indexOf(o)].q), k); this.both[w].feet.forEach((f, j) => { for (const n of ['x', 'y', 'z', 'tip']) f[n] = mix(this.feet[w][j][n], f[n], k); }); }); this.props = mixed(had, this.props, k);
  }

  /* ---- where they are ---- */
  /** For each: `up` 0 on the bench to 1 on the ground; x, z, turn; how it walks. */
  where(step, t) {
    this.breaths = []; const sits = [{ up: 0, seat: 1 }, { up: 0, seat: 1 }], stand = (w, up, r, turn) => ({ up, x: r.x, z: r.z, dir: r.dir, steps: r.steps ?? 0, long: r.long ?? 0.235, go: r.go ?? 0, turn, seat: 1 - up, high: 0.10 * Math.sin(Math.PI * clamp01(up)) }), plan = { steps: this.steps0 }; let spots = sits;
    if (step.act === 'hot') { const { off, cup, there, back } = WATER, r = route(t, [[off + 0.42, ...DOWN[0]], [off + 0.95, ...CUPS], [cup + 0.12, ...CUPS], [there, WATER.x, WATER.z], [back, WATER.x, WATER.z], [back + 1.25, ...DOWN[0]]]), at = during(t, off + 0.7, cup + 0.2, 0.3), to = after(t, there - 0.15, 0.4); spots = [stand(0, smooth((t - off) / 0.42) * (1 - smooth((t - back - 1.3) / 0.42)), r, mix(mix(mix(mix(-0.9, -1.45, at), -0.80, to), 0.9, after(t, back - 0.05, 0.35)), SEATS[0].turn, after(t, back + 1.05, 0.4))), sits[1]]; }
    else if (step.act === 'all') {
      const { parade: [m0, m1], dance } = rounds(plan, step), from = m0 - 1.75; if (t >= from) spots = [0, 1].map((w) => { const up = smooth((t - from - 0.05 * w) / 0.42); if (t < m0 - 0.05) return stand(w, up, route(t, [[from + 0.44 + 0.05 * w, ...DOWN[w]], [m0 - 0.12, LINE[w + 1], w ? -1.555 : -1.596]]), mix(-0.6, -0.9, after(t, m0 - 0.4, 0.35))); const p = parade(plan, step, t, w + 1), { on } = p; void m1; void dance; return { ...stand(w, 1, p, mix(-0.28, p.face * 0.42, on)), turns: p.turns }; });
    } else if (step.act === 'bye') spots = [0, 1].map((w) => stand(w, 1, route(t, [[0.05, LINE[w + 1], -1.59], [0.95, FRIENDS[w].x, FRIENDS[w].z]]), FRIENDS[w].turn));
    this.spots = spots; return spots;
  }
  raw(plan, i, t) { this.steps0 = plan.steps; this.has = { cup: 0, with: [1, 0] }; super.raw(plan, i, t); }
  /** On the bench, on the ground, or on the way between them. */
  place(w, spot) {
    const who = this.both[w], { up } = spot; who.group.scale.setScalar(BIG); if (up <= 0) { this.sit(w); return; }
    const a = SEATS[w], tall = who.leg * 0.985, c = this.clock, g = who.group, long = who.leg / 0.396, e = 1 - up; if (w) this.knees = 0; g.position.set(mix(a.x, spot.x, up), mix(SEAT + (0.098 - tall) * BIG, G, up) + spot.high, mix(a.z, spot.z, up)); g.rotation.y = a.turn + wrap(spot.turn - a.turn) * up;
    who.feet.forEach((f, n) => { const s = n ? 1 : -1; f.y = e * (tall - who.ankle - 0.236 * long); f.z = e * 0.178 * long; f.x = s * 0.006; f.tip = 0.34 * e; }); if (e > 0.02) for (const n of [0, 1]) { const s = n ? 1 : -1; palmTo(who, n, s * who.wide * 0.62, 0.045, 0.155 * long, [-s * 0.12, -0.22, 1], [0, -1, -0.2], { much: smooth(e * 1.6), hold: 'flat' }); }
    who.body.rotation.z += 0.012 * Math.sin(c * 0.9 + w * 2); if (spot.go > 0.01) this.walks(who, spot); if (spot.turns) g.position.y += 0.08 * spot.turns;
  }
  /** Whole steps: each foot stays where it was put; the arms swing. */
  walks(who, { steps, long, go, dir, turn }) {
    const off = (dir ?? turn) - turn, S = long / BIG, ph = steps * Math.PI, sw = Math.sin(ph) * go; who.feet.forEach((f, i) => { const u = (((steps + i) % 2) + 2) % 2, far = u < 1 ? S * (0.5 - u) : S * (smooth(u - 1) - 0.5), up = u < 1 ? 0 : Math.sin(Math.PI * (u - 1)); f.x += Math.sin(off) * far * go; f.z += Math.cos(off) * far * go; f.y += 0.075 * up * go; f.tip += (0.5 * up - 0.3 * during(u, 1.75, 2.0, 0.1)) * go; });
    who.hips.position.y -= who.leg * 0.035 * go * (0.5 + 0.5 * Math.cos(ph * 2)); who.body.rotation.y += 0.12 * sw; who.body.rotation.x += 0.03 * go; who.body.rotation.z += 0.03 * Math.cos(ph) * go; for (const [i, arm] of who.arms.entries()) { const q = (i ? 1 : -1) * sw; arm.shoulder.rotation.x += 0.62 * q; arm.elbow.rotation.x -= (0.30 + 0.25 * Math.max(0, -q)) * go; }
  }
  /** Knees give, up, and down softly. */
  leap(w, t, at, long, high) { const who = this.both[w], h = hop(t, at, long), low = during(t, at - 0.14, at + 0.03, 0.09) + 0.8 * during(t, at + long - 0.02, at + long + 0.18, 0.09); who.group.position.y += high * h; who.hips.position.y -= who.leg * 0.12 * low; who.body.rotation.x += 0.07 * low; for (const f of who.feet) f.tip += 0.5 * Math.min(1, h * 2); }

  /* ---- what hands do ---- */
  palmAt(w, i, out) { return this.palmOf(w, i, out).sub(this.set.position); }
  mouthOf(w, out) { const who = this.both[w]; who.head.updateWorldMatrix(true, false); return who.head.localToWorld(out.set(0, who.R * 0.50, who.R * 0.98)).sub(this.set.position); }
  /** Where a cap lies on his head: the place, how far it leans, which way it looks. */
  capOn() { const who = this.both[0]; who.head.updateWorldMatrix(true, false); const at = who.head.localToWorld(P.set(0, who.R * 1.70, -who.R * 0.10)).sub(this.set.position).toArray(), e = new THREE.Euler().setFromQuaternion(who.head.getWorldQuaternion(new THREE.Quaternion()), 'YXZ'); return { at, tilt: e.x - 0.10, turn: e.y }; }
  /** A hand (or both) on the hip, chest out, chin up: as he does it. */
  proud(w, e, sides = [0, 1]) { if (e <= 0) return; const who = this.both[w]; for (const i of sides) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.012), who.torso * 0.20, 0.055, [-s * 0.62, -0.35, 0.70], [-s * 0.72, 0, -0.65], { much: e, hold: 'flat', along: 0.5 }); } who.body.rotation.x -= 0.10 * e; this.late.push(() => { who.head.rotation.x -= 0.17 * e; who.head.rotation.z += (w ? -0.07 : 0.07) * e; }); }
  /** "Stop, hot!": the palm to him, and a shake of the head. */
  stop(w, i, t, e) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.055), who.torso * 0.92 + 0.012 * Math.sin(t * 9), who.front + 0.17, [s * 0.05, 1, 0.12], [-0.35, 0.05, 1], { much: e, hold: 'open', along: 0.5 }); this.late.push(() => { who.head.rotation.y += 0.13 * Math.sin(t * 10) * e; }); }
  /** They blow with him: round lips, a little forward; their breath goes to `to`. */
  blows(w, e, to) { if (e <= 0) return; const who = this.both[w]; if (e > 0.35) look(who, 'open', 'oh'); who.body.rotation.x += 0.10 * e; this.late.push(() => { const from = this.mouthOf(w, new THREE.Vector3()), d = new THREE.Vector3(...to).sub(from), l = d.length() || 1; this.breaths.push({ from, to: from.clone().addScaledVector(d, Math.min(1, 0.34 / l)), k: e }); }); }
  tug(w, e, up) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.004), who.torso * mix(-0.04, 0.22, up), who.front * 0.75, [-s * 0.2, -0.9, 0.35], [-s, 0, -0.3], { much: e, hold: 'fist' }); } }
  hat(w, e, t) { if (e <= 0) return; const who = this.both[w]; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * who.R * (0.62 + 0.10 * Math.sin(t * 13)), who.torso + who.R * 1.93, 0.02, [-s * 0.9, 0.25, 0.05], [-s * 0.2, -1, 0], { much: e, hold: 'flat', along: 0.6 }); } }
  hem(w, e, t) { if (e <= 0) return; const who = this.both[w], q = Math.sin(t * 7.85); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.085 + 0.012 * q * s), who.torso * (0.16 + 0.08 * q * s), 0.07, [s * 0.35, -0.8, 0.4], [-s * 0.8, 0, -0.3], { much: e, hold: 'fist' }); } who.body.rotation.z += 0.05 * q * e; }
  stamp(w, t, at, i) { const f = this.both[w].feet[i], u = clamp01((t - at + 0.24) / 0.24); f.y += 0.10 * Math.sin(Math.PI * Math.min(1, u ** 1.4)); f.z += 0.03 * Math.sin(Math.PI * u); this.both[w].hips.position.y -= 0.018 * during(t, at - 0.02, at + 0.18, 0.08); }

  /** The right card was found: both arms up, then they clap; when it was "blow", they blow, all three. */
  rest(t, from, step) { super.rest(t, from, step); const s = this.world.won?.(this.i, t) ?? -1; if (s < 0 || s > 4) return; const hot = step.act === 'hot'; for (const w of [0, 1]) { this.looks[w].push(['child', during(s, 0, 3.6, 0.25)]); this.laugh(w); this.joy(w, during(s, 0.08 + 0.08 * w, 1.15, 0.18), w ? 0.8 : 1); if (hot) this.blows(w, during(s, 1.2, 3.2, 0.25), [w ? 1.0 : 0.7, G + 0.95, -1.25]); else this.claps(w, s, during(s, 1.2, 3.3, 0.25), 1.35, w ? 0.34 : 0.29); } }

  /* ---- the acts ---- */
  /** He is so vain: they giggle, and do it like him, chins up. */
  do_show(step, t) {
    const [a, b, c] = step.lines[0].words.map((x) => x[0]), end = step.lines[0].to, same = [during(t, c - 0.02, end + 0.6, 0.22), during(t, c + 0.12, end + 0.75, 0.22)], M = step.means?.[this.world.lang], m = M ? M[0] + 0.55 * (M[1] - M[0]) : 5.6;
    for (const w of [0, 1]) { this.proud(w, same[w], w ? [0, 1] : [0, 1]); if (t < c - 0.1) look(this.both[w], 'wide', 'smile'); else if (same[w] > 0.4) look(this.both[w], 'open', 'smile'); else this.laugh(w); this.looks[w].push(['child', during(t, end - 0.3, end + 0.7, 0.2)]); } this.fond(1, during(t, a - 0.05, c - 0.15, 0.25)); this.heart(0, 1, during(t, b - 0.1, c - 0.1, 0.2));
    this.claps(0, t, during(t, end + 0.75, m - 0.05, 0.25), end + 0.9, 0.31); this.claps(1, t, during(t, end + 0.85, m + 0.1, 0.25), end + 1.0, 0.36); const again = during(t, m + 0.3, m + 1.6, 0.25); this.proud(0, again, [0]); this.joy(1, during(t, m + 0.35, m + 1.2, 0.2), 0.6); this.shake(0, t, during(t, m, m + 1.6, 0.3)); this.shake(1, t, during(t, m, m + 1.6, 0.3)); this.rest(t, Math.max(m + 1.9, 7.6), step);
  }
  /** "Hot!", she says with her hand; he fans his; and in it went. */
  do_rasgulla(step, t) {
    const [a, , ask, , d, mouth, , own, in0] = step.lines[0].words.map((x) => x[0]), bowl = topBall(), warn = during(t, ask + 0.25, mouth + 0.75, 0.22), fan = during(t, ask + 0.45, mouth + 0.4, 0.22), [him, her] = this.both; this.looks[0].push([bowl, during(t, a - 0.2, ask, 0.2)]); this.looks[1].push([bowl, during(t, a - 0.1, ask, 0.2)]); this.yum(0, 1, t, during(t, a, ask + 0.2, 0.25)); this.fond(1, during(t, a - 0.1, ask + 0.1, 0.25));
    this.stop(1, 0, t, warn); if (fan > 0) { const q = Math.sin(t * 15); palmTo(him, 1, him.wide * 0.75 + 0.02 * q, him.torso * 0.98, him.front + 0.16, [-0.30 + 0.45 * q, 1, 0.15], [-0.8, 0.1, -0.4], { much: fan, hold: 'open', along: 0.5 }); } const oh = during(t, own - 0.2, in0 + 0.65, 0.15); for (const w of [0, 1]) if (warn > 0.4 && t < own - 0.2) look(this.both[w], 'wide', w ? 'oh' : 'smile'); else if (oh > 0.4) look(this.both[w], 'wide', 'oh'); else if (t > in0) this.laugh(w); else look(this.both[w], 'open', 'smile');
    void d; void her; const c0 = in0 + 0.9; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(her, i, s * her.R * 0.86, her.torso + her.R * 0.42, her.R * 0.72, [-s * 0.12, 1, 0.05], [-s * 0.8, 0, -0.5], { much: oh, hold: 'flat', along: 0.55 }); } this.joy(0, during(t, in0 + 0.12, in0 + 0.95, 0.16), 0.9); this.claps(1, t, during(t, c0, 8.6, 0.25), c0 + 0.1, 0.34); this.yum(0, 1, t, during(t, in0 + 1.2, 9.0, 0.3)); for (const w of [0, 1]) this.shake(w, t, during(t, in0 + 0.8, in0 + 2.4, 0.3)); this.rest(t, 9.4, step);
  }
  /** Oh! She holds her cheeks and then shows how one blows; he slips off the bench and brings the water, with both hands. */
  do_hot(step, t) {
    const W = step.lines[0].words.map((x) => x[0]), [ui, , uch, , munh, , , , chh] = W, [him, her] = this.both, { off, cup, there, give } = WATER, jumps = [ui, ui + 0.76, uch], oh = during(t, 0.15, chh - 0.4, 0.18);
    for (const w of [0, 1]) { if (oh > 0.4) look(this.both[w], 'wide', 'oh'); else look(this.both[w], 'open', 'smile'); for (const at of jumps) { const e = during(t, at, at + 0.55, 0.14); this.both[w].body.position.y += 0.010 * e; } } for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(her, i, s * her.R * 0.86, her.torso + her.R * 0.42, her.R * 0.72, [-s * 0.12, 1, 0.05], [-s * 0.8, 0, -0.5], { much: during(t, ui - 0.1, uch + 1.3, 0.2), hold: 'flat', along: 0.55 }); } this.joy(0, during(t, uch, uch + 0.9, 0.18), 0.8);
    this.heart(1, 0, during(t, munh + 0.1, chh + 0.9, 0.25)); const shows = during(t, chh + 1.0, there - 0.1, 0.3) * (0.5 + 0.5 * Math.sin((t - chh) * 4.2)); this.blows(1, during(t, chh + 1.0, there - 0.1, 0.3) * smooth(shows * 2), [1.05, G + 1.02, -1.45]); palmTo(her, 0, -her.wide * 0.55, her.torso * 0.80, her.front + 0.20, [0.5, 0.35, 0.8], [0, 1, 0.1], { much: during(t, chh + 0.95, there - 0.1, 0.25), hold: 'give' });
    // The water.
    const reach = during(t, cup - 0.42, cup + 0.14, 0.2), has = after(t, cup - 0.04, 0.22), gone = after(t, give + 0.12, 0.3), gives = during(t, there - 0.2, give + 0.25, 0.3), hold = has * (1 - gone); this.has.cup = clamp01((t - cup) / 0.26) * (step.act === 'hot' ? 1 : 0); if (t > off + 0.4) { this.late.push(() => { if (reach > 0) { const p = him.body.worldToLocal(P.set(CUP_AT[0], CUP_AT[1] + 0.055, CUP_AT[2]).add(this.set.position)); palmTo(him, 0, p.x, p.y, p.z, [-0.2, 0.0, 1], [0.6, -0.1, 0], { much: reach * (1 - has), hold: 'give', along: 0.55 }); } }); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(him, i, s * 0.052, him.torso * mix(0.62, 0.74, gives), him.front + mix(0.150, 0.215, gives), [-s * 0.25, 0.45, 0.85], [-s, 0.05, -0.05], { much: hold, hold: 'give', along: 0.6 }); } him.body.rotation.x += 0.10 * gives; if (t > off) look(him, 'open', hold > 0.5 ? 'smile' : 'smile'); this.looks[0].push([CUP_AT, during(t, off + 0.5, cup + 0.1, 0.25)]); }
    const well = give + 2.4, glad = during(t, well, well + 2.0, 0.25); this.claps(1, t, glad, well + 0.1, 0.33); this.joy(0, during(t, well + 0.05, well + 1.0, 0.2), 0.9); this.leap(0, t, well + 0.12, 0.34, 0.06 * after(t, well - 1, 0.1)); if (t > well) for (const w of [0, 1]) this.laugh(w); this.hi(0, 1, t, 0); this.heart(0, 1, during(t, well + 1.6, well + 4.2, 0.4)); this.rest(t, well + 2.3, step);
  }
  /** The whole song: into line; the parade; and the second round danced with him, word for word. */
  do_all(step, t) {
    const L = step.lines.slice(6), f = L.map((l) => l.words.map((x) => x[0])), [a, b, c, d, e, g] = f, B = step.beat, r = rounds({ steps: this.steps0 }, step), [m0, m1] = r.parade, T = (from, to, s = 0.24) => during(t, from, to, s), bowl = topBall(), Z = step.at.chord, end = step.at.ends;
    if (t < 4) { for (const w of [0, 1]) this.laugh(w); this.claps(1, t, T(0.2, 2.4, 0.3), 0.3, B); this.hi(0, 0, t, T(2.9, 4.0)); this.joy(1, T(2.6, 3.4)); return; }
    for (const w of [0, 1]) {
      const who = this.both[w], late = 0.05 * (w + 1), q = (t - m1) / B, bounce = Math.abs(Math.sin(q * Math.PI / 2)) * T(m1 - 0.3, Z, 0.4); who.hips.position.y -= who.leg * 0.045 * (1 - bounce) * T(m1 - 0.3, Z, 0.4); who.body.rotation.z += 0.035 * Math.sin(q * Math.PI / 2) * T(m1 - 0.3, Z, 0.4); this.laugh(w); if (t < m1) { const on = T(m0 - 0.2, m1 - 0.12, 0.3); for (const i of [0, 1]) { const s = i ? 1 : -1, k = Math.sin((t - m0) / B * Math.PI) * s; palmTo(who, i, s * (who.wide + 0.03), who.torso * (0.42 + 0.14 * Math.max(0, -k)), 0.10 - 0.12 * k, [s * 0.1, 0.1 - 0.5 * k, 0.8], [-s, 0, 0], { much: 0.9 * on, hold: 'fist' }); } if (t < m1 - 0.4) continue; }
      this.looks[w].push(['child', T(a[0], b[0], 0.3)], ['child', T(c[0], d[2] + 1.2, 0.3)], [bowl, T(e[0], e[3], 0.25)], ['mama', T(e[3], g[0], 0.25)], ['child', T(g[0], step.length + 9, 0.3)]);
      this.heart(w, w, T(a[0] - 0.12 + late, a[2] - 0.12)); this.tug(w, T(a[2] - 0.1 + late, L[0].to + 0.05), after(t, a[3] - 0.05, 0.2)); this.leap(w, t, a[3] + late, 0.32, 0.07);
      this.point(w, 0, bowl, T(b[0] - 0.12 + late, b[1] - 0.1)); { const k = Math.sin((t - b[1]) * TAU / B); if (T(b[1] - 0.12, b[2] - 0.1) > 0) palmTo(who, 1, who.wide * 0.45 + 0.02 * k, who.torso * 0.93 + 0.01 * k, who.front + 0.17, [-0.65, 0.55, -0.1], [-0.1, -0.2, -1], { much: T(b[1] - 0.12, b[2] - 0.1), hold: 'soft' }); } namaste(who, T(b[2] - 0.08 + late, L[1].to + 0.05));
      this.hem(w, T(c[0] - 0.12 + late, c[2] - 0.1), t - c[0]); this.hat(w, T(c[2] - 0.12, c[3] - 0.1), t); this.proud(w, 0.7 * T(c[3] - 0.12, L[2].to + 0.1)); this.stamp(w, t, c[3], w ? 1 : 0); this.stamp(w, t, c[3] + 0.38, w ? 0 : 1);
      who.group.rotation.y += TAU * smooth((t - d[0] + 0.02 - late) / 1.25) * (t < d[0] + 1.5 ? 1 : 0); this.joy(w, T(d[0] - 0.05, d[2] - 0.15), 0.35); this.proud(w, T(d[2] - 0.1 + late, L[3].to + 0.12));
      this.fond(w, T(e[0] - 0.1 + late, e[2] + 0.1)); const blow = T(e[3] - 0.02 + late, e[7] + 0.2, 0.2); this.blows(w, blow, this.world.ball ?? bowl); if (T(e[7] + 0.25, e[8] + 0.3) > 0.4) look(who, 'wide', 'oh'); this.yum(w, 1, t, T(e[8] + 0.6, g[0] - 0.15, 0.25)); this.joy(w, T(e[8] + 0.12, e[8] + 0.75), 0.7);
      [[g[0], 0.38, 0.07], [g[0] + 0.76, 0.38, 0.09], [g[2], 0.55, 0.14]].forEach(([at, long, high]) => this.leap(w, t, at + late, long, high)); this.joy(w, T(g[0] - 0.1 + late, g[4] - 0.12), 0.8); this.claps(w, t, T(g[4] - 0.1, Z - 0.15), g[4], B); this.leap(w, t, Z + late * 0.5, 0.46, 0.12); this.joy(w, T(Z - 0.1, Z + 1.55), 1); namaste(who, T(Z + 1.7, end + 0.5, 0.35)); this.claps(w, t, after(t, end + 0.5, 0.4), end + 0.7, w ? 0.34 : 0.3);
    }
  }
  /** They blow with him, take one each, eat; up he goes; the cap comes down on the boy; they wave. */
  do_bye(step, t) {
    const N = this.world.sec(step.at.bye), T = (a, b, s = 0.25) => during(t, N + a, N + b, s), dish = this.world.dish ?? [0.3, G + 0.95, -1.35], up = [TABLE.x - 1.0, G + 1.7, -1.5]; void up; this.has = { cup: 0, with: [1, 0], third: N + BYE.eat[2], warm: 1 - after(t, N + BYE.give - 0.6, 0.7), balls: [0, 1].map((w) => [clamp01((t - N - BYE.take[w]) / 0.12), clamp01((t - N - BYE.eat[w]) / 0.16)]) };
    for (const w of [0, 1]) {
      const who = this.both[w], i = w ? 0 : 1, s = i ? 1 : -1, take = BYE.take[w], eat = BYE.eat[w], reach = T(take - 0.45, take + 0.14, 0.22), mouth = T(take + 0.12, eat + 0.28, 0.22); this.laugh(w); this.hi(w, i, t, during(t, N - 0.1 + 0.1 * w, N + 0.95, 0.3)); this.looks[w].push(['child', during(t, N - 0.3, N + 0.95, 0.3)], [dish, T(BYE.blow, take + 0.1, 0.25)]); this.blows(w, T(BYE.blow + 0.1, BYE.give - 0.05, 0.2), dish);
      this.late.push(() => { if (reach > 0) { const p = who.body.worldToLocal(Q.set(dish[0] + (w ? 0.03 : 0), dish[1] + 0.055, dish[2]).add(this.set.position)); palmTo(who, i, p.x, p.y, p.z, [-s * 0.4, -0.35, 0.8], [0, -1, 0.1], { much: reach, hold: 'soft', along: 0.75 }); } }); if (reach > 0.4) { look(who, 'open', 'smile'); who.body.rotation.x += 0.05 * reach; } toMouth(who, i, mouth); if (T(eat - 0.2, eat + 0.1, 0.1) > 0.4) look(who, 'open', 'oh'); if (T(eat + 0.12, BYE.laugh, 0.12) > 0.4) look(who, 'happy', 'smile'); this.yum(w, i, t, T(eat + 0.4, BYE.laugh + 0.3)); this.shake(w, t, T(BYE.laugh, BYE.up));
      if (T(BYE.up + 0.35, BYE.hangs + 0.2, 0.15) > 0.4) look(who, 'wide', 'oh'); this.claps(w, t, T(BYE.hangs, BYE.throws + 0.1), N + BYE.hangs + 0.1, 0.33);
    }
    // The cap! He feels for it with both hands; what a cap. She claps. Then both wave up to the tree, and to the child.
    const on = N + BYE.lands, [him] = this.both, feels = during(t, on + 0.10, on + 1.55, 0.22); if (t > on - 0.35 && t < on + 0.25) look(him, 'wide', 'oh'); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(him, i, s * him.R * 1.06, him.torso + him.R * 1.62, 0.02, [-s * 0.35, 1, 0.05], [-s, -0.1, 0], { much: feels, hold: 'flat', along: 0.55 }); } him.hips.position.y -= 0.022 * during(t, on - 0.02, on + 0.22, 0.09); this.claps(1, t, during(t, on + 0.1, on + 1.7, 0.25), on + 0.2, 0.32); this.leap(0, t, on + 0.75, 0.32, 0.06);
    const w0 = on + 1.8, turn = (t - w0) % 4.4; for (const w of [0, 1]) { this.hi(w, w ? 1 : 0, t * (w ? 0.94 : 1.03) + w, after(t, w0 + 0.15 * w, 0.4)); this.looks[w].push(['child', after(t, w0, 0.3) * during(turn, 1.4 + 0.3 * w, 4.2, 0.4)]); }
  }
}
