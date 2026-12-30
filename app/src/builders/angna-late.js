/**
 * What Chanda Mama does after the cup has been given away (angna-acts.js has the first
 * five steps): he is startled and does not scold; he makes a funny face and tickles; two
 * claps bring new cups from the sky; he claps, bows, hugs, drinks milk; dances round the
 * lamp; and goes up again and is the moon.
 */
import { gripOf, palmTo as lay, wave } from './jadu-folk.js';
const palmTo = (who, i, x, y, z, f, n, how = {}) => lay(who, i, x, y, z, f, n, { cut: CUT, ...how });
import { CUT, Mamaji, flight } from './angna-acts.js';
import { LAND, breaks, falls } from './angna-cups.js';
import { CLINK, MEET, STAND, at, calls, cheers, drinks, goes, sulk, swingAt, whole } from './angna-plot.js';
import { on } from './angna-touch.js';
import { place } from './terrain.js';
import { FAR, TAU, after, clamp01, during, mix, quick, rock, smooth, three } from './angna-stuff.js';

const HOME = { broke: [1.02, 0.5, -2.5, -0.3], upset: [0.4, 0.52, -2.22, -0.44], fresh: [0.95, 0.5, -2.34, -0.24], claps: [0.93, 0.5, -2.34, -0.22], cheer: [0.42, 0.5, -2.2, -0.46], hug: [0.18, 0.51, -2.27, -0.42], milk: [0.5, 0.5, -2.14, -0.42], yard: [0.8, 0.5, -2.3, -0.14] };
const two = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), SIZE = 1.25, SKY = 8.0, HEAD_ONLY = 0.342, P = new THREE.Vector3();

/** Acts in which both his hands have work to do: there only his face answers. */
const BUSY = new Set(['hello', 'cook', 'thali', 'cup', 'all', 'night']);

export class Chanda extends Mamaji {
  /* ---- more of what he can do ---- */
  /** Clapping: on the strong beat wide, small on the two light ones; `y`: how high. */
  claps(e, y = 0.6, z = 0.36, lift = 0) { if (e <= 0) return; const b = this.b - Math.floor(this.b), q = b * 3, n = Math.floor(q), wide = [0.075, 0.07, 0.17][n] * Math.sin(Math.PI * (q - n)); this.meets(e, 0.014 + wide, y + lift, z); this.head.rotation.x += 0.03 * three(this.b) * e; }
  /** Two flat palms that face each other, `gap` from the middle. */
  meets(e, gap, y, z, up = 0.9) { for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(this, i, s * gap, y * this.torso, z, [-s * 0.1, up, 0.5], [-s, 0, 0.08], { much: e, hold: 'flat' }); } }
  /** An open hand held out: to [x, y, z] of his body. */
  offers(i, [x, y, z], e, hold = 'give') { if (e <= 0) return; const s = i ? 1 : -1; palmTo(this, i, x, y, z, [s * 0.62, 0.16, 0.75], [-s * 0.12, 1, 0.2], { much: e, hold }); }
  /** A hand on his heart. */
  heart(i, e) { if (e <= 0) return; const s = i ? 1 : -1; palmTo(this, i, -s * 0.02, this.torso * 0.66, this.front + 0.03, [-s * 0.95, 0.28, 0.1], [0, 0, -1], { much: e, hold: 'flat', along: 0.5 }); }
  /** Round a cup, `at` its middle in the set. */
  holds(i, p, e, tip = 0) { const s = i ? 1 : -1; this.to(i, [p[0] + s * 0.082, p[1] + 0.005, p[2] + 0.012], this.way(-s * 0.45, 0.2 + tip, -0.85), this.way(-s, 0.06, 0.12), { much: e, hold: 'glass', along: 0.5, off: 0.01 }); }
  /** Amazed: the eyes great, the mouth round. */
  gasps(k) { if (k <= 0) return; const m = this.mood; m.wide = Math.max(m.wide, 0.75 * k); m.brow = m.brow.map((v) => mix(v, 0.95, k)); m.joy = mix(m.joy, 0.2, k); m.mouth = { open: mix(m.mouth.open, 0.5, k), wide: mix(m.mouth.wide, -0.2, k), up: mix(m.mouth.up, 0.3, k), round: mix(m.mouth.round, 0.9, k) }; }
  /** Fond and a little sorry: the inner ends of the brows go up. */
  tender(k) { const m = this.mood; m.knit = mix(m.knit, -1, k); m.brow = m.brow.map((v) => mix(v, 0.42, k)); m.joy = mix(m.joy, 0.5, k); m.mouth.up = mix(m.mouth.up, 0.55, k); }
  sways(e = 1) { this.body.rotation.z += 0.05 * rock(this.b) * e; this.turn.position.x += 0.022 * rock(this.b) * e; this.head.rotation.x += 0.02 * three(this.b) * e; }
  /** Between: now he looks at one, now at the other, now at the child who watches; the hands play. */
  idles(e, t) { if (e <= 0) return; const c = this.clock % 11; this.sways(e); this.look('munna', during(c, 0.2, 3.2, 0.5) * e); this.look('didi', during(c, 3.4, 5.6, 0.5) * e); this.look('child', during(c, 5.8, 9.0, 0.5) * e); wave(this, 1, this.clock, during(c, 6.1, 8.6, 0.5) * e); this.laughs(0.7 * during(c, 6.0, 8.8, 0.5) * e, t); this.heart(0, during(c, 9.0, 10.9, 0.5) * e); }

  /**
   * Touched (angna-touch.js): he looks at the child, winks and twirls the tip of his moustache, with his hand if it is free;
   * touched again he laughs from the belly.
   */
  gaze() { this.twirl = [0, 0]; this.merry = 0; const f = this.world.felt?.('mama', this.i, this.t); if (f) this.answer(f); super.gaze(); }
  answer(f) {
    const m = this.mood, e = on(f, 2.1), { s } = f, to = (list, k, v) => { list[k] = mix(list[k], v, e); }; this.look('child', e); m.wide *= 1 - e; m.knit = mix(m.knit, -0.3, e); m.joy = mix(m.joy, 1, e);
    if (!f.odd) { this.merry = e; this.laughs(e, this.t, e); m.mouth.open = mix(m.mouth.open, 0.88, e); this.turn.position.y += 0.05 * Math.abs(Math.sin(s * 8.5)) * e * (1 - this.far) * this.turn.scale.x; this.turn.rotation.z += 0.035 * Math.sin(s * 8.5) * e; this.twirl = [0.12 * Math.sin(s * 19) * e, 0.12 * Math.sin(s * 19 + 1) * e]; return; }
    const w = during(s, 0.08, 1.0, 0.13), turn = Math.sin(s * 13 - 0.4); to(m.lids, 0, 0); to(m.lids, 1, w); to(m.brow, 0, 0.6); to(m.brow, 1, -0.35 * w); m.mouth = { open: mix(m.mouth.open, 0.12, e), wide: mix(m.mouth.wide, 0.45, e), up: mix(m.mouth.up, 1, e), round: mix(m.mouth.round, 0, e) }; this.head.rotation.z -= 0.13 * e; this.twirl = [0.16 * turn * e, (0.22 + 0.2 * turn) * e];
    if (this.far > 0.02 || BUSY.has(this.step.act) || (this.step.act === 'far' && this.t - s < flight(this.step).land)) return;
    // The hand takes its time, or it would fly; and it is back before he opens his arms for the hug.
    const h = during(s, 0.02, 2.4, 0.5) * (this.step.act === 'cheer' ? 1 - after(this.t, cheers(this.step).hug - 1.1, 0.5) : 1); if (h > 0) this.late.push(() => { this.head.updateWorldMatrix(true, false); const a = s * 13, p = P.set(0.128 + 0.013 * Math.cos(a), 0.262 + 0.013 * Math.sin(a), 0.285).applyMatrix4(this.head.matrixWorld).sub(this.off); this.to(1, [p.x, p.y, p.z], [-0.55, 0.55, -0.35], [-0.5, -0.25, -0.8], { much: h, hold: 'stick', along: 0.7 }); });
  }

  /* ---- the acts ---- */
  /** He laughs with Munna; then follows the cup with his eyes; it breaks; nobody scolds. */
  do_broke(step, t) {
    this.sits(HOME.broke); this.knees(); const B = breaks(step), M = step.means?.[this.world.lang], glad = 1 - after(t, B.slip, 0.2), falls0 = after(t, B.slip, 0.2) * (1 - after(t, B.crack + 1.9, 0.6)), land = [LAND[0], 0.05, LAND[2]], soft = after(t, B.crack + 1.8, 0.7), tells = M ? M[0] : B.crack + 2.3, e = clamp01((t - B.slip) / (B.crack - B.slip)); this.claps(during(t, 0.3, B.slip - 0.1, 0.35)); this.laughs(during(t, 0.2, B.slip, 0.3) * 0.8, t); this.sways(glad);
    // He reaches for it, too late; the hands stay open in the air; he breathes again.
    const reach = during(t, B.slip + 0.12, B.crack + 0.35, 0.3), hush = during(t, B.crack + 0.05, B.crack + 2.0, 0.3); palmTo(this, 0, -0.26, 0.24, 0.42, [-0.35, -0.1, 1], [0.1, 0.75, 0.5], { much: reach, hold: 'open' }); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(this, i, s * 0.34, 0.36, 0.24, [s * 0.35, 0.9, 0.2], [-s * 0.2, 0.1, 1], { much: hush, hold: 'open' }); }
    this.body.rotation.x += 0.13 * reach - 0.05 * hush; this.gasps(Math.max(during(t, B.slip + 0.1, B.crack + 1.8, 0.25) * 0.8, hush)); this.look([mix(-0.35, land[0], e), 1.5 * (1 - e) + 0.1, mix(-1.5, land[2], e)], falls0); this.tender(soft); this.look('munna', during(t, B.crack + 1.9, tells + 0.5, 0.4)); this.look(land, during(t, tells + 0.4, tells + 1.5, 0.35) * 0.9);
    this.offers(0, [-0.26, 0.22, 0.4], during(t, tells + 0.1, tells + 1.7, 0.4)); this.look('munna', after(t, tells + 1.5, 0.4)); this.heart(0, after(t, tells + 1.6, 0.5)); this.head.rotation.y += 0.09 * Math.sin((t - tells) * 4.2) * during(t, tells + 1.9, tells + 3.6, 0.4); this.head.rotation.z += 0.12 * soft; this.shutUp = hush;
  }
  /** A funny face; a tickle; and then he watches how his little helper tries. */
  do_upset(step, t) {
    const S = sulk(step), M = step.means?.[this.world.lang], c = this.clock, m = this.mood; this.sits(HOME.upset); this.knees(); this.tender(1 - 0.6 * during(t, S.funny, S.away2, 0.5)); this.look('munna', 1); this.head.rotation.z += 0.08;
    // He is caught looking; he smiles. Then the two great ones look at each other: what now? He shows you: so he sits.
    this.laughs(during(t, S.peep + 0.3, S.back + 0.3, 0.3) * 0.5, t); const ask = during(t, S.back + 0.4, S.tells + 1.0, 0.35), like = during(t, S.tells + 0.7, Math.max(S.tells + 2.4, (M?.[1] ?? 0) + 0.3), 0.4); this.look('didi', ask); this.look('child', like); this.offers(1, [0.34, 0.2, 0.34], ask); this.offers(0, [-0.22, 0.26, 0.4], like * (1 - ask)); m.brow = m.brow.map((v) => v + 0.3 * ask);
    // The face: both cheeks blown up, now one, now the other; great eyes; the hands wave beside the head.
    const f = during(t, S.funny, S.away1 - 0.1, 0.4); if (f > 0) { this.full = 1.25 * f; this.chew = Math.sin(t * 7); m.wide = Math.max(m.wide, 0.7 * f); m.joy = mix(m.joy, 0.4, f); m.knit = mix(m.knit, 0, f); m.brow = [0.35 + 0.65 * Math.sin(t * 7), 0.35 - 0.65 * Math.sin(t * 7)].map((v, q) => mix(m.brow[q], v, f)); m.mouth = { open: 0.12 * f, wide: -0.75 * f, up: 0.4, round: 0.95 * f }; this.head.rotation.z += 0.16 * Math.sin(t * 3.5) * f; this.look('child', 0.62 * f); this.shutUp = f; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(this, i, s * 0.46, 0.6, 0.02, [s * (0.35 + 0.4 * Math.sin(t * 9 + i)), 1, 0], [0, 0, 1], { much: f, hold: 'open' }); } }
    // Two fingers go into his side: tickle, tickle.
    const k = during(t, S.tickle, S.away2 + 0.05, 0.45), T = this.world.kid(0); this.turn.position.x += 0.03 * k; this.turn.position.z += 0.08 * k; this.body.rotation.x += 0.06 * k; this.head.rotation.z -= 0.1 * k; if (k > 0) { this.late.push(() => { this.to(0, [T[0] + 0.165 + 0.014 * Math.sin(t * 13), T[1] - 0.36 + 0.02 * Math.sin(t * 8), T[2] + 0.12], this.way(-0.9, 0.1, -0.1), this.way(-0.3, -0.35, -0.8), { much: k, hold: 'soft', along: 0.9 }); this.arms[0].digits.forEach(({ root }, q) => { root.rotation.x += 0.45 * Math.sin(t * 17 + q * 1.6) * k; }); }); this.laughs(k * (0.5 + 0.3 * Math.sin(t * 2)), t); }
    // Now she; he claps without a sound. And in the end he asks you.
    const she = during(t, S.walks, S.away3 + 0.1, 0.5), you = after(t, S.asks - 0.2, 0.5); this.look('didi', she * 0.6); this.laughs(0.35 * she, t); this.joins(she * 0.98, 0.1 * she); for (const i of [0, 1]) this.offers(i, [(i ? 1 : -1) * 0.3, 0.2 + 0.015 * Math.sin(c * 2 + i), 0.36], you * during(c % 9, 0, 5.5, 0.6)); this.look('child', you * during(c % 9, 0.2, 5.0, 0.5)); this.heart(0, you * during(c % 9, 5.6, 8.8, 0.5)); this.sways(0.6);
  }
  /** I know! Clap, clap: and down from the sky they come. */
  do_fresh(step, t) {
    const C = calls(step), M = step.means?.[this.world.lang], m = this.mood; this.sits(HOME.fresh); this.knees(); this.sways(0.7); const idea = during(t, C.idea - 0.1, C.claps[0] - 0.15, 0.3), up = during(t, C.claps[0] - 0.35, C.here - 0.4, 0.35), cloud = this.world.cloud?.() ?? [0.2, 2.2, -2]; palmTo(this, 1, 0.3, 0.62, 0.14, [0.1, 1, 0.1], [-0.3, 0, 1], { much: idea, hold: 'one' }); m.brow = m.brow.map((v) => v + 0.6 * idea); m.wide = 0.35 * idea; this.look('munna', idea);
    const near = Math.min(...C.claps.map((b) => Math.abs(t - b))), cl = during(t, C.claps[0] - 0.55, C.claps[1] + 0.25, 0.25); this.meets(cl, 0.014 + 0.2 * smooth(near / 0.3), 0.98, 0.3, 1.2); this.head.rotation.x -= 0.12 * cl; this.look([0.9, 3.4, -4.2], up * (1 - after(t, C.comes + 0.3, 0.4)));
    // Come, come: the hands bring the little cloud down.
    const bring = during(t, C.comes + 0.15, C.here + 0.1, 0.4), e = clamp01((t - C.comes) / (C.here - C.comes)); this.look(cloud, bring); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(this, i, s * 0.3 - 0.06, mix(0.66, 0.24, smooth(e)) + 0.03 * Math.sin(t * 5 + i), 0.36, [-0.3, mix(0.7, 0.1, e), 0.8], [-s * 0.3, mix(0.4, 1, e), 0.4], { much: bring, hold: 'open' }); } this.laughs(during(t, C.comes + 0.8, C.here + 1.2, 0.4) * 0.8, t);
    const show = during(t, M ? M[0] - 0.1 : C.here + 0.4, M ? M[1] + 0.8 : C.here + 2.8, 0.45); this.offers(0, [-0.3, 0.2, 0.42], show); this.look('munna', show * 0.9); const tells = after(t, M ? M[1] + 0.8 : C.here + 2.8, 0.5); this.idles(tells, t); this.look(cloud, tells * during(this.clock % 11, 0, 2.6, 0.4));
  }
  /** On every bar. */
  do_claps(step, t) { this.sits(HOME.claps); this.knees(); this.sways(1); const M = step.means?.[this.world.lang], end = step.length, wide = after(t, 0.2, 0.4) * (1 - after(t, end - 0.7, 0.6)); this.claps(wide, 0.7 + 0.16 * Math.sin(this.b * 0.7), 0.34); this.look('munna', during(t, 0.3, 2.0, 0.4)); this.look('child', during(t, 2.2, 4.8, 0.4)); this.look('didi', during(t, 5.0, 6.8, 0.4)); this.look('munna', after(t, M ? 6.9 : 6.4, 0.4)); this.laughs(0.75 * during(t, 2.1, 5.2, 0.4) + 0.7 * after(t, 7.4, 0.5) * (1 - after(t, end - 0.9, 0.5)), t); this.mood.joy = 0.95; }
  /** A deep bow, the open hand held out. He waits; and then he has both arms full. */
  do_cheer(step, t) {
    const C = cheers(step), hug = after(t, C.hug, 0.75) * (1 - after(t, C.lets, 0.5)), bow = during(t, C.bow - 0.2, C.chin - 0.4, 0.6), H = two(HOME.cheer, HOME.hug, after(t, C.hug - 0.25, 0.9) * (1 - after(t, C.lets, 0.5))), m = this.mood; this.sits(H); this.knees(); this.tender(1 - after(t, C.smile, 1.0)); this.look('munna', 1 - 0.9 * hug);
    this.body.rotation.x += 0.24 * bow; this.head.rotation.x += 0.1 * bow; const waits = during(t, C.bow - 0.1, C.hug + 0.1, 0.5); palmTo(this, 0, -0.24, 0.27 - 0.03 * bow + 0.008 * Math.sin(t * 2), 0.45, [-0.35, 0.05, 1], [0.12, 1, 0.2], { much: waits, hold: 'give' }); this.heart(1, bow); this.offers(1, [0.36, 0.24, 0.36], during(t, C.smile, C.hug, 0.5));
    this.laughs(Math.max(during(t, C.laugh, C.hug + 0.6, 0.4) * 0.8, 0.45 * hug), t); if (hug > 0) { const lids = quick(during(t, C.hug + 0.9, C.lets - 1.6, 0.4)); this.beams(lids); m.joy = 1; m.mouth.open *= 1 - 0.8 * lids; this.body.rotation.z += (0.13 + 0.05 * Math.sin((t - C.hug) * 1.7)) * hug; this.body.rotation.x += 0.12 * hug; this.head.rotation.z += 0.16 * hug; const T = this.world.kid(0); this.late.push(() => { this.to(0, [T[0] - 0.17, T[1] - 0.3, T[2] - 0.12], this.way(-0.8, -0.05, 0.5), this.way(0.4, 0, 0.9), { much: hug, hold: 'flat', along: 0.5 }); this.to(1, [T[0] + 0.02, T[1] - 0.36 + 0.02 * Math.sin(t * 3.2), T[2] + 0.2], this.way(-0.95, 0.12, 0.1), this.way(-0.1, 0, -1), { much: hug, hold: 'flat', along: 0.5 }); }); this.look('child', during(t, C.lets - 1.7, C.lets + 1, 0.5)); }
  }
  /** Milk with cream. Clink! And he does not know what is under his nose. */
  do_milk(step, t) {
    const D = drinks(step), m = this.mood, S = [D.sip, D.again]; this.sits(HOME.milk); this.knees(); this.sways(0.6); const has = during(t, D.take + 0.35, step.length - 1.0, 0.5), raise = during(t, D.raise, D.clink + 0.35, 0.45), sip = Math.max(during(t, S[0], D.down, 0.5), during(t, S[1], S[1] + 1.9, 0.5)), rest = this.own(-0.13, 0.29, 0.4); this.look(CLINK, raise); this.look('munna', during(t, D.down - 0.1, D.laugh + 1.4, 0.35)); this.look('didi', during(t, D.laugh + 1.3, D.laugh + 2.5, 0.35)); this.laughs(Math.max(0.7 * raise, during(t, D.laugh - 0.1, D.laugh + 3.2, 0.35)), t);
    this.turn.position.x -= 0.17 * raise; this.turn.position.z += 0.06 * raise; this.body.rotation.x += 0.16 * raise - 0.04 * sip; this.body.rotation.z += 0.1 * raise; this.head.rotation.x -= 0.1 * sip; if (sip > 0.3) { this.beams(sip); m.joy = 1; m.mouth = { open: 0.16, wide: -0.2, up: 0.6, round: 0.5 }; this.shutUp = 1; }
    const tap = (t - D.clink) / 0.12, C = [CLINK[0] + 0.175 + 0.035 * clamp01(Math.abs(tap)), CLINK[1] + 0.03, CLINK[2] - 0.03]; this.late.push(() => { const mouth = this.mouthAt(0.12), p = two(two(rest, C, raise), [mouth[0], mouth[1] - 0.065, mouth[2]], sip); this.cupAt = p; this.cupTilt = 0.75 * sip; this.holds(0, p, has, 0.3 * sip); });
    // He strokes the ends of his moustache, so fine a one he has now.
    const twirl = during(t, D.laugh + 2.4, D.laugh + 4.0, 0.4); this.late.push(() => { const mouth = this.mouthAt(0.03); this.to(1, [mouth[0] + 0.15, mouth[1] + 0.07 + 0.012 * Math.sin(t * 9), mouth[2] - 0.02], this.way(-0.62, 0.66, -0.2), this.way(-0.4, 0.1, -0.85), { much: twirl, hold: 'sweet', along: 0.95 }); }); this.look('child', twirl); const after0 = after(t, D.laugh + 4.0, 0.6); this.look('child', after0 * during(this.clock % 7, 0, 3.2, 0.5)); this.look('munna', after0 * during(this.clock % 7, 3.4, 6.6, 0.5)); wave(this, 1, this.clock, after0 * during(this.clock % 7, 0.2, 3.0, 0.5) * (1 - sip));
  }

  /* ---- the whole poem ---- */
  do_all(step, t) {
    const A = whole(step), c = this.clock, m = this.mood, e = (n, a = 0.3, b = 0.1) => during(t, A.L[n].from - a, A.L[n].to + b, 0.36), w = (n, q) => A.L[n].words[q][0]; const out = after(t, 0.2, 1.4), ring = during(t, 0.9, A.ring[1] + 0.9, 0.9), home = two(HOME.milk, STAND.mama, out), back = after(t, A.home + 0.4, 2.0), p = two(two(home, swingAt(t, A.ring), ring), HOME.yard, back); this.sits(p); this.knees(); this.sways(1); m.joy = 0.9; this.look('child', 0.7);
    // Behind the lamp, over the children who run round it: arms wide, the sleeves fly.
    const dance = Math.max(during(t, A.ring[0] - 0.4, A.ring[1] + 0.2, 0.5), 0); this.air = 0.35 * dance; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(this, i, s * 0.5, 0.42 + 0.1 * rock(this.b, i), 0.12, [s, 0.45, 0.15], [0, 0.1, 1], { much: dance, hold: 'open' }); } this.laughs(0.8 * dance, t); this.turn.rotation.z += 0.09 * rock(this.b) * dance;
    // So far: a hand to the sky. Puas: he stirs. The plate: on his knees. The cup: to Munna.
    const far = e(0); palmTo(this, 1, 0.36, 0.72, 0.1, [0.4, 1, -0.05], [-0.35, 0.1, 0.95], { much: far, hold: 'one' }); this.look([1.8, 3.8, -6], far * 0.55); const cook = e(1), st = TAU * this.b; palmTo(this, 1, 0.2 + 0.07 * Math.cos(st), 0.33 + 0.02 * Math.sin(st), 0.42 + 0.05 * Math.sin(st), [0.45, -0.25, 0.85], [-0.42, -0.9, -0.05], { much: cook, hold: 'stick' }); this.offers(0, [-0.05, 0.15, 0.36], cook); if (cook > 0.05) this.late.push(() => { const g = gripOf(this, 1, P, 0.008, 0.42), k = 0.9 * smooth(cook), turned = { ry: 0.3, rz: -0.28, sx: k, sy: k, sz: k }, grip = new THREE.Vector3(-0.33, 0.168, 0).applyMatrix4(place(0, 0, 0, turned)); /* the end of its handle lies in his fist */ this.cook.ladle = place(g.x - this.off.x - grip.x, g.y - grip.y, g.z - this.off.z - grip.z, turned); });
    const plate = e(2, 0.45, 0.0); if (plate > 0.02) { this.turn.updateMatrix(); const v = 0.94 * smooth(plate) + 0.001, tilt = 0.42, T = this.cook.thali = this.turn.matrix.clone().multiply(place(0, 0.14, 0.45, { rx: tilt, sx: v, sy: v, sz: v })); [[0, 0.017, 0.085], [0.112, 0.017, 0.02], [-0.11, 0.017, 0.03], [0.07, 0.017, -0.1], [-0.068, 0.017, -0.098], [0, 0.046, 0]].forEach(([x, y, z], q) => this.cook.puas.push({ in: T, at: [x, y, z], size: 1.36, puff: 0.9, done: 1.1, white: 0.2, tilt: 0.06, turn: q * 1.9 })); this.late.push(() => { for (const i of [0, 1]) { const s = i ? 1 : -1; P.set(s * 0.248, 0.014, 0.1).applyMatrix4(T); const turns = i ? 0 : smooth(during(t, w(3, 0) - 0.45, A.gives, 0.3)); /* the hand that will give turns already */ this.to(i, [P.x, P.y, P.z], two([-s * 0.4, 0.35, 0.8], [-0.55, 0.12, 0.62], turns), two([-s * 0.55, 0.8, -0.1], [-0.62, 0.12, -0.35], turns), { much: plate, hold: 'give', along: 0.5, off: 0.006 }); } }); this.look([p[0], 0.6, p[2] + 0.5], 0.5 * plate); }
    const gives = during(t, w(3, 0) - 0.15, A.gives + 0.45, 0.35), G = this.world.gets(), from = this.own(-0.14, 0.24, 0.42), g = after(t, A.gives - 0.55, 0.5), way = two(from, G, g); if (gives > 0) { this.late.push(() => this.to(0, [way[0] + 0.05, way[1], way[2]], [-0.55, 0.12, 0.62], [-0.62, 0.12, -0.35], { much: gives, hold: 'glass', cut: 3.2, along: 0.52, off: 0.056 })); this.look('munna', gives); this.turn.position.x -= 0.12 * gives; } this.lends = t > w(3, 0) - 0.1 && t < A.gives ? { at: way, big: after(t, w(3, 0) - 0.1, 0.35) } : null;
    // It slips again; and he has it! Then he plays at being cross, and the uncle bends down to him.
    const slip = during(t, A.slip - 0.1, A.catches + 0.1, 0.25), yes = during(t, A.catches, A.L[5].from + 0.2, 0.3); this.gasps(slip); this.look(this.world.cup?.() ?? G, slip); this.laughs(yes, t); this.claps(yes); const kind = during(t, A.L[5].from + 0.5, A.quiet[1] + 0.1, 0.8); this.tender(kind * 0.8); this.look('munna', kind); this.turn.position.x += 0.04 * kind; this.turn.rotation.y -= 0.16 * kind; this.body.rotation.x += 0.15 * kind; this.head.rotation.z += 0.1 * kind; const bend = during(t, A.quiet[0], A.quiet[1], 0.7); palmTo(this, 0, -0.3, 0.24, 0.4, [-0.4, 0.1, 1], [0.1, 1, 0.2], { much: bend, hold: 'give' }); this.heart(0, during(t, A.L[5].from + 0.6, A.quiet[0] + 0.2, 0.4));
    // Two claps on two strong beats; the cloud; claps; a bow; milk.
    const fresh = e(6, 0.3, 0.05), cl = during(t, A.L[6].from - 0.25, A.L[6].from + 1.2, 0.25), hits = [w(6, 0), w(6, 1)], near = Math.min(...hits.map((b) => Math.abs(t - b))); this.meets(cl, 0.014 + 0.18 * smooth(near / 0.28), 0.95, 0.3, 1.2); this.look(this.world.cloud?.() ?? [0.3, 1.9, -2.4], fresh); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(this, i, s * 0.32, 0.5, 0.34, [s * 0.2, 0.7, 0.7], [-s * 0.2, 0.6, 0.6], { much: fresh * (1 - cl), hold: 'open' }); }
    this.claps(e(7), 0.7); const bow = e(8, 0.25, 0.0); this.turn.position.x += 0.07 * bow; this.body.rotation.x += 0.15 * bow; this.offers(0, [-0.2, 0.22, 0.4], bow); this.heart(1, bow); this.look('munna', bow);
    const has = during(t, A.takes + 0.35, A.home + 0.5, 0.45), raise = during(t, A.takes + 0.6, A.sip - 0.1, 0.4), sip = during(t, A.sip, A.sip + 1.0, 0.3), cheer = during(t, A.chord - 0.3, A.ends + 0.1, 0.35), rest = this.own(mix(-0.13, 0.06, after(t, A.ends - 0.2, 0.4)), 0.3, 0.42); if (has > 0) this.late.push(() => { const mouth = this.mouthAt(0.12), tap = clamp01(Math.abs((t - A.clink) / 0.12)), up = this.own(-0.24, 0.62, 0.36), q = two(two(two(rest, [MEET[0][0] + 0.03 * tap, MEET[0][1], MEET[0][2]], raise), [mouth[0], mouth[1] - 0.065, mouth[2]], sip), up, cheer); this.cupAt = q; this.cupTilt = 0.75 * sip; this.holds(0, q, has, 0.3 * sip); }); if (sip > 0.3) { this.beams(sip); this.shutUp = 1; }
    palmTo(this, 1, 0.42, 0.74 + 0.03 * Math.sin(t * 6), 0.1, [0.4, 1, 0.1], [0, 0, 1], { much: cheer, hold: 'open' }); this.laughs(Math.max(cheer, during(t, A.sip + 1.0, A.home + 1.5, 0.4)), t); this.look('child', cheer); this.look('kids', back); wave(this, 1, c, during(t, A.home + 0.5, step.length + 1, 0.5));
  }

  /** A last wave; the light takes him; he is small, he is far, he is the moon; and winks. */
  do_night(step, t) {
    const N = goes(step, this.world.lang), m = this.mood, u = clamp01((t - N.off) / (N.up - N.off)), k = 1 - mix(u, smooth(u), 0.75), home = HOME.yard, line = this.path.line, p = line.getPointAt(clamp01(k) * this.path.lands), gone = after(t, N.up - 0.35, 0.8), out = 1 - gone, body = 1 - after(t, N.up - 0.5, 0.55), TINY = 1.75, S = SKY * (TINY / SKY) ** out * (SIZE / TINY) ** smooth(k);
    this.far = 1 - body; this.cloud = body; const end = smooth(clamp01((k - 0.8) / 0.2)), x = mix(mix(FAR[0], p.x, smooth(k * 6)), home[0], end), z = mix(mix(FAR[2], p.z, smooth(k * 6)), home[2], end), y = mix(mix(FAR[1] - mix(HEAD_ONLY, 0.78, body) * S, p.y + 0.4 * S, smooth(k * 3.2)), home[1], end); this.sits([x, y, z, mix(Math.atan2(-FAR[0], 0.22 - FAR[2]), home[3], k)], S); this.knees();
    const flies = during(t, N.off + 0.3, N.up - 0.4, 0.6), nam = during(t, 0.5, N.bye + 0.6, 0.4); this.air = 0.6 * flies; this.joins(nam); this.look('kids', 1 - gone); this.laughs(during(t, N.bye - 0.2, N.off + 1.2, 0.4) * 0.6, t); wave(this, 1, t, during(t, N.bye + 0.5, N.up - 0.6, 0.5)); palmTo(this, 0, -0.5, 0.42, 0.06, [-1, 0.4, 0.05], [0, -0.2, 1], { much: flies, hold: 'open' }); this.turn.rotation.z += 0.1 * Math.sin(k * 9 + 1.2) * flies;
    const wink = during(t, N.wink, N.wink + 0.95, 0.2); this.look('child', gone); if (gone > 0) { m.lids[1] = Math.max(m.lids[1], wink); m.brow = [0.2 + 0.4 * wink, 0.2 - 0.4 * wink]; m.joy = 0.9; m.mouth = { open: 0.1 * wink, wide: 0.35, up: 0.98, round: 0 }; this.head.rotation.z -= 0.1 * wink; this.turn.rotation.y = mix(this.turn.rotation.y, Math.atan2(-FAR[0], 0.22 - FAR[2]), gone); }
  }
}
export { falls, at };
