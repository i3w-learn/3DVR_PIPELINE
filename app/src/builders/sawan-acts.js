/**
 * What Johnny and his sister DO in "Rain Rain Go Away", from the paper boat to
 * the rain dance: standing, running, jumping, the swing, the acts of the lines,
 * and the things that are moved with them (the ball, the boat, the umbrella,
 * the frog).
 *
 * WHERE each of them is stands in `where`: a track of places [second, x, z, y,
 * turn, hop], run with whole steps (`stride`), so that no foot slides; a hop is
 * a leap that leaves the ground. Over that come the sitting (`seat`) and the
 * swing (`ride`). `things` says where everything else is. Both are sums of the
 * second of the step, in the seconds of the plan.
 *
 * A LINE is acted by `say_shoo`, `say_day`, `say_play` and `say_away`, given
 * when each of its words is sung. The same four are used when the line is sung
 * alone, when its meaning is told after it (smaller), and in the rain dance.
 *
 * LIVELY. Between the acts each goes through a round of small doings of its own
 * (`play`): a hand under the water, drops counted on fingers, one caught on the
 * tongue, a nudge, a look for the frog. Nobody ever just sits there.
 */
import { armTo, fingers, onChest, palmAt, palmTo, squash, stride, wave } from './jadu-folk.js';
import { CATCH, CLOUD, Kids, SEATS, after, during, look } from './sawan-kids.js';
import { BALL, POT } from './sawan-place.js';
import { SWING } from './sawan-green.js';
import { bow } from './sawan-props.js';
import { BROOK, F, G, HOUSE, POOLS, STEP, TAU, clamp01, mix, outOf, smooth } from './sawan-stuff.js';

const V = new THREE.Vector3(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), E0 = new THREE.Euler();
/** An angle, `k` of the short way from a to b. */
const turned = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const yard = (hx, hz) => outOf(hx, hz);
/** Where they stand on the stone step, and in the yard. */
const ON_STEP = [[...yard(0.3, 0.33), STEP, 0.32], [...yard(-0.32, 0.31), STEP, 0.42]], BOATMAN = [...yard(0.68, 0.38), STEP, HOUSE.turn];
const IN_POOL = [2.0, -2.78], BESIDE = [0.98, -2.56, G, -0.28], DANCE = [2.0, -2.78, G, -0.55], NEAR_HER = [1.96, -2.73, G, -0.5], AT_SWING = [4.28, -5.02, G, -0.4];
/** The things: where the ball lies on the veranda, in the puddle and in the cart; the boat; the umbrella; the frog's two places. */
export const LIES = [...yard(-0.62, -0.42)];
const BALL_HOME = [...yard(0.8, -0.2)], BALL_WET = [2.24, -2.98], CART = [3.3, G + 0.37, -4.74], BOAT_HOME = [...yard(0.0, -0.13)], FROG_STEP = [...yard(0.86, 0.37)], FROG_STONE = [POT[0] + 0.215, POT[1] + 0.15];
/** What they look at. */
const HILLS = [2.4, 2.3, -9], SEAT = [SWING.x, 0.75, SWING.z], BOW = [0.6, 3.6, -10];
/** A small creature looks somewhere else now and then, all at once, and waits again: -1 to 1. */
const peeks = (c, every) => { const n = Math.floor(c / every), k = smooth((c / every - n) * every / 0.22); return mix(Math.sin((n - 1) * 2.1), Math.sin(n * 2.1), k); };
/** Seconds of the swing, there and back. */
const ROUND = 3.1;
/** Whether water stands there, so that a foot that comes down splashes. */
const inPool = (x, z) => POOLS.some(([a, b, wide, deep]) => Math.hypot((x - a) / wide, (z - b) / (deep * wide)) < 0.8);

export class Players extends Kids {
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0; }

  /* ---------------------------------------------------- where they are -- */

  /** The spot of a track [second, x, z, y, turn, hop] at second t, and how it is gone. */
  along(t, track) {
    let i = 0; while (i < track.length - 1 && t >= track[i + 1][0]) i += 1; const [t0, x0, z0, y0, r0] = track[i], next = track[i + 1]; if (!next) return { x: x0, z: z0, y: y0, turn: r0 };
    const [t1, x1, z1, y1, r1, hop] = next, dx = x1 - x0, dz = z1 - z0, far = Math.hypot(dx, dz), k = clamp01((t - t0) / (t1 - t0)); if (far < 0.03 && !hop) return { x: mix(x0, x1, smooth(k)), z: mix(z0, z1, smooth(k)), y: y0, turn: turned(r0, r1, smooth(k)) };
    // A run begins and ends softly when the one before or after it stands still.
    const still = (a, b) => !a || !b || Math.hypot(a[1] - b[1], a[2] - b[2]) < 0.03, soft0 = still(track[i - 1], track[i]), soft1 = still(track[i + 1], track[i + 2]), e = hop ? k : soft0 && soft1 ? mix(k, smooth(k), 0.7) : soft0 ? k * k * (1.6 - 0.6 * k) : soft1 ? 1 - (1 - k) * (1 - k) * (1.6 - 0.6 * (1 - k)) : k;
    // Whoever runs away from the child still shows the side of the face: the legs go the way, the body not quite.
    const way = Math.atan2(dx, dz), to = Math.atan2(-this.set.position.x - mix(x0, x1, e), 0.22 - mix(z0, z1, e) - this.off), side = Math.atan2(Math.sin(way - to), Math.cos(way - to)), face = to + Math.max(-1.4, Math.min(1.4, side)), turn = turned(turned(r0, face, after(t, t0 - 0.02, 0.2)), r1, after(t, t1 - 0.22, 0.24));
    return { x: mix(x0, x1, e), z: mix(z0, z1, e), y: mix(y0, y1, e) + (hop ? 4 * hop * k * (1 - k) : 0), turn, way, gone: far * e, far, air: hop ? k : 0, hop };
  }

  /** Put one where it is: `p` = { track | x, z, y, turn; seat, ride, spin }. */
  place(w, p, t) {
    const who = this.both[w], g = who.group; if (p.track) p = { ...this.along(t, p.track), ...p }; p.x ??= g.position.x; g.position.set(p.x, p.y ?? G, p.z ?? 0); g.rotation.set(0, (p.turn ?? 0) + (p.spin ?? 0), 0);
    let much = 0; if (p.gone > 0 && !p.hop) {
      const d = p.way - g.rotation.y; much = smooth(Math.min(p.gone, p.far - p.gone) / 0.2); stride(who, p.gone, p.far, Math.sin(d), Math.cos(d), p.lead ?? null); this.free[w] = Math.abs(Math.atan2(Math.sin(p.way), Math.cos(p.way))) > 1.1 && much > 0.4;
      // A run, not a walk: leaning into it, the elbows bent, a spring in every step.
      who.body.rotation.x += 0.14 * much; who.hips.position.y += 0.022 * Math.abs(Math.sin((p.gone / 0.44) * Math.PI)) * much; for (const arm of who.arms) { arm.elbow.rotation.x -= 0.75 * much; arm.shoulder.rotation.z += arm.s * 0.12 * much; }
    }
    // Nobody's arms hang like a doll's: a little bent, a little away from the body, and they play with the knees.
    const loose = (1 - (p.seat ?? 0)) * (1 - (p.ride ?? 0)) * (1 - much); if (loose > 0.01) for (const i of [0, 1]) { const s = i ? 1 : -1, b = Math.sin(this.clock * 5.07 + w * 0.8 + i * 1.7); palmTo(who, i, s * (who.wide + 0.1 + 0.012 * b), who.torso * 0.3 + 0.014 * b, 0.075 + 0.012 * Math.sin(this.clock * 2.5 + i * 2 + w), [s * 0.34, -0.72, 0.6], [-s * 0.75, -0.25, -0.1], { much: loose * 0.9, hold: 'soft' }); }
    if (p.hop) this.leap(w, p.air, clamp01(p.hop / 0.25));
    if (p.seat > 0) this.sit(w, p.seat); if (p.ride > 0) this.ride(w, p.ride, this.props.sway);
  }
  /** How the body is in a leap, `k` from the push to the landing. */
  leap(w, k, big = 1) { const who = this.both[w], up = Math.sin(Math.PI * k) * big; who.feet.forEach((f, i) => { f.y += (0.1 + 0.03 * i) * up; f.z -= 0.07 * up * (1 - k * 1.4); f.tip += 0.5 * up * (1 - k); }); who.body.rotation.x += 0.12 * (1 - 2 * k) * big; for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.17), who.torso * 1.1, 0.1, [s * 0.75, 0.7, 0.15], [0, 0.1, 1], { much: up * 0.9, hold: 'open' }); } }
  /** On the swing: the seat carries, the hands hold the ropes, the legs help. */
  ride(w, e, a) {
    const who = this.both[w], g = who.group, k = smooth(e), tall = who.leg * 0.985; Q0.setFromEuler(E0.set(a, SWING.turn, 0, 'YXZ')); V.set(0, -SWING.long + 0.085 - tall, 0.03).applyQuaternion(Q0); g.position.lerp(V.add(Q1.set(0, 0, 0, 1) && new THREE.Vector3(SWING.x, SWING.y + G, SWING.z)), k); g.position.y += 0.1 * Math.sin(Math.PI * e); g.quaternion.slerp(Q0, k);
    const go = clamp01(0.5 - a * 1.3); who.feet.forEach((f, i) => { f.y = mix(f.y, tall - who.half - who.ankle + 0.02 + 0.14 * go, k); f.z = mix(f.z, who.half + 0.02 + 0.13 * go - 0.09 * (1 - go), k); f.x = mix(f.x, (i ? 1 : -1) * 0.004, k); f.tip = mix(f.tip, 0.35 - 0.3 * go, k); }); who.body.rotation.x += (0.12 - 0.34 * go) * k;
    for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * SWING.wide * 0.5, who.torso * 0.92, 0.02 + 0.1 * go, [0, 0.35, 1], [s, 0, 0], { much: e, hold: 'grab' }); }
  }
  /** Up from the ground so that both feet land at second `land`. */
  jump(w, t, land, high = 0.12, over = 0.42) {
    const who = this.both[w], k = (t - land + over) / over, down = during(t, land - over - 0.18, land - over + 0.06, 0.1) + 0.9 * during(t, land - 0.02, land + 0.3, 0.11); if (down > 0) squash(who, down); if (k <= 0 || k >= 1) return; who.group.position.y += 4 * high * k * (1 - k); who.feet.forEach((f, i) => { f.y += 0.055 * Math.sin(Math.PI * k) * (high / 0.12); f.tip += 0.45 * Math.sin(Math.PI * k) * (1 - k); f.z -= 0.02 * i * Math.sin(Math.PI * k); }); who.swing.scale.y *= 1;
  }
  /** One foot is lifted and comes down at second `at`; in a puddle it splashes. */
  stamp(w, t, at, foot, big = 0.34) {
    const who = this.both[w], k = (t - at + 0.3) / 0.3; if (k > 0 && k < 1) { const up = Math.sin(Math.PI * k ** 0.75); who.feet[foot].y += 0.15 * up; who.feet[foot].z += 0.07 * up; who.feet[foot].tip += 0.25 * up; who.body.rotation.z += (foot ? -1 : 1) * 0.05 * up; } squash(who, 0.55 * during(t, at - 0.03, at + 0.22, 0.09)); const p = who.group.position; this.splash(at, p.x + (foot ? 0.08 : -0.08), p.z + 0.06, big, at * 7 + foot);
  }
  splash(at, x, z, big, own = at * 7, y = G) { const s = this.t - at; if (s >= 0 && s < 1.9 && inPool(x, z)) this.splashes.push({ s, x, y, z, big, own }); }

  where(step, t) {
    const both = [{ seat: 1 }, { seat: 1 }];
    if (step.act === 'day') { const back = this.sec(step.yours) - 0.45; both[0] = { x: BOATMAN[0], z: BOATMAN[1], y: STEP, turn: mix(HOUSE.turn, 0.35, after(t, 4.35, 0.4)), seat: 1 - after(t, 3.2, 0.42) + after(t, back, 0.46) }; }
    if (step.act === 'away') return ON_STEP.map(([x, z, y, turn], w) => ({ x, z, y, turn, seat: 1 - after(t, 0.0 + 0.05 * w, 0.4) }));
    if (step.act === 'sun') {
      const r = this.sec(step.at.runs), kick = r + 3.25, [j, s] = ON_STEP;
      return [
        { track: [[0, ...j], [r - 0.02, ...j], [r + 0.42, 0.5, -1.86, G, 0.9, 0.17], [r + 0.94, 1.32, -2.36, G, 0.9], [r + 1.4, ...IN_POOL, G, -0.42, 0.34], [kick - 0.5, ...IN_POOL, G, -0.42], [kick - 0.18, 2.02, -2.8, G, 1.0], [kick + 0.5, 2.02, -2.8, G, 1.0], [kick + 0.75, 2.0, -2.78, G, -0.42], [kick + 2.0, 2.0, -2.78, G, -0.42], [kick + 3.0, 3.8, -3.92, G, 2.6], [kick + 3.55, ...AT_SWING], [99, ...AT_SWING]], ride: after(t, kick + 3.5, 0.5) },
        { track: [[0, ...s], [kick + 0.62, ...s], [kick + 0.94, ...yard(0.1, 0.42), STEP, 0.6, 0.06], [kick + 1.32, 0.34, -1.96, G, 0.55, 0.12], [kick + 1.68, 0.68, -2.22, G, 0.45, 0.09], [kick + 2.04, ...BESIDE, 0.12], [99, ...BESIDE]], spin: -TAU * smooth((t - kick - 3.9) / 1.15) },
      ];
    }
    if (step.act === 'together') {
      const b = (n) => step.first + n * step.beat, m = step.at.chord;
      return [
        { track: [[0, ...AT_SWING], [0.55, ...AT_SWING], [1.15, 3.8, -3.92, G, -1.4], [2.35, ...DANCE], [99, ...DANCE]], ride: 1 - after(t, 0.12, 0.34), spin: TAU * (smooth((t - b(20)) / (2 * step.beat)) + smooth((t - b(25)) / (2 * step.beat))) },
        { track: [[0, ...BESIDE], [99, ...BESIDE]], spin: -TAU * (smooth((t - b(22)) / (2 * step.beat)) + smooth((t - b(25)) / (2 * step.beat))) + 0 * m },
      ];
    }
    if (step.act === 'bye') return [{ track: [[0, ...DANCE], [0.15, ...DANCE], [0.6, ...NEAR_HER], [99, ...NEAR_HER]] }, { track: [[0, ...BESIDE], [99, ...BESIDE]] }];
    return both;
  }

  /* ------------------------------------------------------- the things -- */

  /** Everything else, in numbers that one step can hand on to the next. */
  things(step, t) {
    const n = step.number, p = { ball: [BALL_HOME[0], F + BALL, BALL_HOME[1]], roll: 0, boat: [BOAT_HOME[0], F + 0.012, BOAT_HOME[1]], sail: [0.5, 0, 1], brolly: { held: 0, hand: 0, lift: 0, axis: [0.55, 0.12, 0.35], open: 0, spin: 0 }, frog: { x: FROG_STEP[0], y: STEP + 0.012, z: FROG_STEP[1], turn: -0.25, air: 0, squat: 0, sings: 0 }, sway: 0.05 * Math.sin(this.world.clock(this.i, t) * 1.75) * this.world.breeze(this.i, t) };
    const c = this.world.clock(this.i, t), hop = (to, at, high, over = 0.5) => { const k = clamp01((t - at) / over), q = bow([p.frog.x, p.frog.y, p.frog.z], to, k, high); if (t > at) { Object.assign(p.frog, { x: q[0], y: q[1], z: q[2], air: k }); if (k < 1 && Math.hypot(to[0] - p.frog.x, to[2] - p.frog.z) > 0.02) p.frog.turn = Math.atan2(to[0] - FROG_STEP[0], to[2] - FROG_STEP[1]) * 0.6; } p.frog.squat = Math.max(p.frog.squat, during(t, at - 0.3, at, 0.1), during(t, at + over, at + over + 0.3, 0.1)); };
    p.frog.sings = Math.max(0, Math.sin(c * 0.55)) ** 6 * Math.max(0, Math.sin(c * 9)); p.frog.turn += 0.22 * peeks(c, 2.7);
    // The frog: up it goes when it pours; to the pot when the boat is brought; there it stays.
    const home = [p.frog.x, p.frog.y, p.frog.z], stone = [FROG_STONE[0], G + 0.062, FROG_STONE[1]]; if (step.act === 'shoo') { const end = step.lines[0].to; hop(home, end + 0.55, 0.15); hop(home, end + 1.35, 0.1, 0.4); } if (step.act === 'hello') hop(home, this.sec(step.at.name) + 3.9, 0.13);
    if (step.act === 'day') hop(stone, 3.35, 0.2, 0.55); if (n > 3) { Object.assign(p.frog, { x: stone[0], y: stone[1], z: stone[2], turn: 0.1 + 0.25 * peeks(c, 3.1) }); }
    if (step.act === 'play') hop(stone, 3.0, 0.24, 0.5); if (step.act === 'sun') { const r = this.sec(step.at.runs); hop(stone, r + 1.4, 0.22, 0.5); hop(stone, r + 5.4, 0.12, 0.4); } if (step.act === 'together') for (const b of [0, 2, 20, 22, 24, 26]) hop(stone, step.first + b * step.beat - 0.4, 0.13, 0.4);
    if (step.act === 'bye') { const at = this.sec(step.at.bye) + 3.75; hop([1.3, G - 0.035, -2.5], at, 0.34, 0.6); if (t > at + 0.6) p.frog.turn = mix(p.frog.turn, -0.3, after(t, at + 0.6, 0.4)); this.splash(at + 0.6, 1.3, -2.5, 0.42, 3); }
    // The boat: from the floor to his hand, into the brook, and away through the gate to the hills.
    if (step.act === 'day') { const sail = t - 4.12, far = sail <= 0 ? 0 : 0.42 * sail + 0.05 * sail * sail; if (sail > 0) { let left = far, q = 0; while (q < BROOK.length - 2) { const l = Math.hypot(BROOK[q + 1][0] - BROOK[q][0], BROOK[q + 1][1] - BROOK[q][1]); if (left < l) break; left -= l; q += 1; } const [a, b] = [BROOK[q], BROOK[q + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(1, left / l), next = BROOK[Math.min(BROOK.length - 1, q + 2)], to = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), then = Math.atan2(-(next[1] - b[1]), next[0] - b[0]); p.boat = [mix(a[0], b[0], k), G - 0.012 + 0.006 * Math.sin(c * 4.1), mix(a[1], b[1], k)]; p.sail = [turned(to, next === b ? to : then, 0.5 * smooth((k - 0.6) / 0.4)) + 0.12 * Math.sin(c * 1.7), 0.09 * Math.sin(c * 3.3), 1 - after(k * (q === BROOK.length - 2 ? 1 : 0), 0.7, 0.3)]; } }
    if (n > 3) { p.boat = [BROOK.at(-1)[0], G, BROOK.at(-1)[1]]; p.sail = [0.5, 0, 0]; }
    // The ball: batted by accident, over the edge, down the step, splash, and off to the puddle.
    if (step.act === 'play') this.rolls(p, t - step.lines[0].words.at(-1)[0] - 0.05); if (n > 4) { p.ball = [BALL_WET[0], G + BALL * 0.72 + 0.008 * Math.sin(c * 2.6), BALL_WET[1]]; p.roll = 5; }
    if (step.act === 'sun') { const s = t - this.sec(step.at.runs) - 3.25; this.splash(this.sec(step.at.runs) + 3.27, ...BALL_WET, 0.5, 5); if (s > 0) { const k = s / 0.8, b2 = (s - 0.8) / 0.34; p.ball = k < 1 ? bow(p.ball, CART, k, 0.85) : b2 < 1 ? bow(CART, [CART[0] + 0.07, CART[1], CART[2] + 0.02], b2, 0.13) : [CART[0] + 0.07, CART[1], CART[2] + 0.02]; p.roll = 5 + Math.min(s, 1.3) * 9; } }
    if (n > 6) { p.ball = [CART[0] + 0.07, CART[1], CART[2] + 0.02]; p.roll = 16.7; }
    // The umbrella: on the floor behind her; she takes it, up it goes over both; after the rain it lies on her shoulder and turns.
    const U = p.brolly; if (step.act === 'away') { const at = step.lines[0].to + 0.1; U.held = after(t, at, 0.32); const up = after(t, at + 0.26, 0.42); U.open = Math.min(1, 1.09 * smooth((t - at - 0.42) / 0.36) - 0.09 * after(t, at + 0.78, 0.25)); const opens = smooth(U.open / 0.12) * (1 - smooth((U.open - 0.72) / 0.28)); U.lift = Math.max(opens, during(t, at + 0.2, at + 0.75, 0.2)); U.axis = [mix(0.55, 0.12, up) + 0.02 * U.lift, mix(0.12, 1, up), mix(0.35, 0.1, up) - 0.24 * U.lift]; U.spin = 0.35 * Math.sin(c * 1.1) * up; }
    if (n > 5) { const low = step.act === 'sun' ? after(t, this.sec(step.at.gone) + 0.55, 0.7) : 1, whirl = step.act === 'together' ? 2 * TAU * (smooth((t - step.at.music[1][0]) / 5) + smooth((t - step.at.chord) / 1.6)) : step.act === 'bye' ? 4 * TAU : 0, turns = (c - this.world.clock(5, 0)) * 0.55 + whirl; const b = (q) => step.first + q * step.beat, over = step.act === 'together' ? during(t, b(21.6), b(24.3), 0.25) + during(t, b(24.7), b(27.3), 0.25) : step.act === 'sun' ? during(t, this.sec(step.at.runs) + 6.95, this.sec(step.at.runs) + 7.95, 0.3) : 0, tip = low * (1 - over); Object.assign(U, { held: 1, open: 1, hand: low, lift: 0.8 * over, axis: [mix(0.12, -0.5, tip), mix(1, 0.72, tip), mix(0.1, -0.5, tip)], spin: 0.35 * Math.sin(c * 1.1) * (1 - low) + turns * low }); }
    // The swing.
    if (step.act === 'sun') { const s = t - this.sec(step.at.runs) - 7.0; if (s > 0) { const k = after(s, 0, 2.6); p.sway = mix(p.sway, -0.42 * Math.sin((s / ROUND) * TAU) * (0.45 + 0.55 * k), after(s, 0, 0.5)); } }
    if (step.act === 'together') { const s = t + this.world.length(5) - this.world.runs() - 7.0; p.sway = mix(-0.42 * Math.sin((s / ROUND) * TAU) * Math.exp(-t * 0.32), p.sway, after(t, 7, 6)); }
    return p;
  }
  /** `s` seconds after the hand has met it. */
  rolls(p, s) {
    if (s <= 0) return; const edge = yard(0.9, 0.02), one = yard(0.93, 0.24), two = yard(0.98, 0.5), wet = yard(1.02, 0.86), y0 = F + BALL, y1 = STEP + BALL, y2 = G + BALL * 0.8, part = (a, b) => clamp01((s - a) / (b - a));
    if (s < 0.34) { const k = (s / 0.34) ** 1.5; p.ball = [mix(BALL_HOME[0], edge[0], k), y0, mix(BALL_HOME[1], edge[1], k)]; } else if (s < 0.54) { const k = part(0.34, 0.54); p.ball = [mix(edge[0], one[0], k), mix(y0, y1, k * k), mix(edge[1], one[1], k)]; } else if (s < 0.82) p.ball = bow([one[0], y1, one[1]], [two[0], y1, two[1]], part(0.54, 0.82), 0.085); else if (s < 1.06) { const k = part(0.82, 1.06); p.ball = [mix(two[0], wet[0], k), mix(y1, y2, k * k), mix(two[1], wet[1], k)]; }
    else { const k = 1 - (1 - part(1.06, 3.3)) ** 2.2, m = [1.05, -2.45], a = k < 0.45 ? k / 0.45 : 1, b = k < 0.45 ? 0 : (k - 0.45) / 0.55; p.ball = [mix(mix(wet[0], m[0], a), BALL_WET[0], b), y2 - 0.008 * b + 0.05 * Math.abs(Math.sin((s - 1.06) * 7)) * Math.exp(-(s - 1.06) * 3.2), mix(mix(wet[1], m[1], a), BALL_WET[1], b)]; }
    p.roll = s * 7 * Math.exp(-s * 0.35); this.splash(this.t - s + 1.06, wet[0], wet[1], 0.32, 9, G); this.splash(this.t - s + 1.62, 1.12, -2.55, 0.3, 11);
  }

  /* -------------------------------------------- what arms can say -- */

  /** Come! The palm looks down, the fingers fold in, as one calls here. */
  beckon(w, i, t, e, beats) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1, T = who.torso; let k = 0; for (const b of beats) k = Math.max(k, during(t, b - 0.02, b + 0.36, 0.17)); palmTo(who, i, s * 0.13, T * mix(1.02, 0.78, k), mix(0.36, 0.22, k), [-s * 0.12, mix(0.35, -0.6, k), 1], [0, -1, mix(0.3, -0.7, k)], { much: e, hold: 'flat' }); fingers(who, i, 'grab', e * k * 0.9); who.body.rotation.x += 0.05 * k * e; }
  /** Over there, far behind the hills. */
  far(w, i, e, bob = 0) { if (e <= 0) return; const who = this.both[w], o = who.arms[i].shoulder.position, r = who.reach * 0.97; V.set(w ? 0.5 : 0.92, (w ? 0.82 : 0.42) + bob, -0.1).normalize(); armTo(who, i, o.x + V.x * r, o.y + V.y * r, o.z + V.z * r, e); fingers(who, i, 'one', e); who.arms[i].hand.quaternion.slerp(Q0.setFromEuler(E0.set(0, -0.5, 0)), smooth(e)); who.body.rotation.z -= 0.05 * e; }
  /** Fists that go up on the beats. */
  fists(w, i, t, e, beats) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1; let k = 0; for (const b of beats) k = Math.max(k, during(t, b - 0.05, b + 0.38, 0.15)); palmTo(who, i, s * (who.wide + 0.1), who.torso * mix(0.86, 1.42, k), mix(0.2, 0.1, k), [0, 1, 0.12], [-s * 0.2, 0, 1], { much: e, hold: 'fist' }); }
  /** Both hands drawn in, and pushed out long at the cloud. */
  push(w, i, e, out) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1, T = who.torso; palmTo(who, i, s * mix(0.13, 0.15, out) + 0.06 * out, T * mix(0.74, 1.1, out), mix(0.17, 0.43, out), [s * 0.12, 1, mix(0.1, 0.25, out)], [0, 0.15, 1], { much: e, hold: 'open' }); }
  /** The hands beside the mouth, to blow or to call. */
  cup(w, e) { if (e <= 0) return; const who = this.both[w]; for (const i of this.arms(w)) { const s = i ? 1 : -1; palmTo(who, i, s * 0.155, who.torso + who.R * 0.42, who.R * 0.98, [-s * 0.1, 1, 0.35], [-s, -0.1, 0.35], { much: e, hold: 'flat' }); } }
  /** Arms wide and up: hurrah. */
  hurrah(w, i, t, e) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1; palmTo(who, i, s * (who.wide + 0.2 + 0.03 * Math.sin(t * 9 + i)), who.torso * 1.32, 0.09, [s * 0.5, 1, 0.1], [0, 0.05, 1], { much: e, hold: 'open' }); }
  /** A hand held out flat: is it still raining? */
  feels(w, i, e, t) { if (e <= 0) return; const who = this.both[w], s = i ? 1 : -1; palmTo(who, i, s * 0.2, who.torso * 0.86 + 0.008 * Math.sin(t * 3), 0.36, [s * 0.15, 0.05, 1], [0, 1, 0.1], { much: e, hold: 'give' }); }
  clap(w, t, e) { if (e <= 0) return; const who = this.both[w], gap = 0.012 + 0.085 * Math.abs(Math.sin(t * 8.6 + w * 0.7)); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * gap, who.torso * 0.86, who.front + 0.17, [-s * 0.12, 1, 0.42], [-s, 0, 0.05], { much: e, hold: 'flat' }); } }
  /** One, two, three drops, counted on the fingers of one hand with the other. */
  count(w, t, e, from) { if (e <= 0) return; const who = this.both[w], n = Math.max(0, Math.min(2, Math.floor((t - from) / 0.62))), T = who.torso, x = -0.02 + 0.018 * n, tap = Math.abs(Math.sin(((t - from) / 0.62) * Math.PI)); palmTo(who, 0, -0.06, T * 0.8, who.front + 0.17, [0.1, 1, 0.1], [0.15, 0.1, 1], { much: e, hold: 'open' }); palmTo(who, 1, x + 0.05, T * 1.06 + 0.035 * tap, who.front + 0.2, [-0.8, 0.45, -0.1], [-0.2, -0.6, -0.6], { much: e, hold: 'one', along: 0.9 }); who.head.rotation.z += 0.05 * Math.sin(((t - from) / 0.62) * Math.PI) * e; }
  /** Head back, mouth open: a drop is caught on the tongue. */
  taste(w, t, e) { if (e <= 0) return; const who = this.both[w]; this.late.push(() => { who.head.rotation.x -= 0.34 * e; }); if (e > 0.4) look(who, 'open', 'gasp'); }
  /** The arms her umbrella leaves free. */
  arms(w) { const b = this.props.brolly; return w && b.held > 0.5 ? [b.hand > 0.5 ? 1 : 0] : [0, 1]; }
  /** The hand that holds it. */
  hold() {
    const { held, hand, lift } = this.props.brolly, her = this.both[1]; if (held <= 0.01) return; const T = her.torso;
    if (hand < 0.99) palmTo(her, 1, 0.2 + 0.13 * lift, T * (0.98 + 0.52 * lift), 0.17 - 0.05 * lift, [0.1, 0.3, 1], [-1, 0, 0.1], { much: held * (1 - hand), hold: 'stick' }); if (hand > 0.01) palmTo(her, 0, -0.17, T * 0.72, 0.15, [0.3, 0.35, 1], [1, 0, -0.1], { much: held * hand, hold: 'stick' });
  }

  /* ------------------------------------- the four lines of the song -- */

  /** RAIN, RAIN, GO AWAY, standing: they point at it, and shoo. `w4`: when its four words are sung. */
  say_shoo(t, [a, b, c, d], end, big) {
    const up = during(t, a - 0.3, end + 0.3, 0.35), points = during(t, a - 0.22, c + 0.05, 0.26), waves = during(t, c - 0.2, end + 0.35, 0.26), bobs = 0.35 * (during(t, a, a + 0.4, 0.18) + during(t, b, b + 0.4, 0.18)), strokes = [c - 0.04, d - 0.02, d + (end - d) * 0.62];
    for (const w of [0, 1]) { this.looks[w].push(['cloud', up * 0.8], ['child', during(t, d + 0.2, end + 0.3, 0.2)]); this.point(w, 1, points * big, bobs); for (const i of this.arms(w)) this.shoo(w, i, t, waves * big, strokes.map((s) => s + 0.05 * i + 0.05 * w), big); }
  }
  /** COME AGAIN ANOTHER DAY: a hand calls it back, and then goes far over the hills. */
  say_day(t, [a, b, c, d], end, big) {
    const calls = during(t, a - 0.22, c + 0.12, 0.26), shows = during(t, c - 0.05, end + 0.55, 0.36), bob = 0.16 * (during(t, d - 0.05, d + 0.34, 0.15) + during(t, d + 0.36, d + 0.7, 0.15));
    for (const w of [0, 1]) { const arms = this.arms(w); if (w) for (const i of arms) this.beckon(w, i, t, calls * big, [a, b, b + 0.34].map((s) => s + 0.06)); else this.beckon(w, 1, t, calls * big, [a, b, b + 0.34]); this.far(w, 1, shows * big, bob); this.looks[w].push(['cloud', calls * 0.9], [HILLS, during(t, c - 0.05, d + 0.25, 0.25)], ['child', during(t, d + 0.15, end + 0.7, 0.25)]); this.both[w].body.rotation.y += 0.1 * shows; }
  }
  /** LITTLE JOHNNY WANTS TO PLAY: so small he is; me!; he stretches out to the yard; and it bursts out of him. */
  say_play(t, [a, b, c, , e], end, big) {
    const [him, her] = this.both, small = during(t, a - 0.2, b + 0.35, 0.24), me = during(t, b - 0.24, c + 0.02, 0.22), wants = during(t, c - 0.12, e - 0.02, 0.24), joy = during(t, e - 0.12, end + 0.25, 0.18);
    palmTo(her, 1, 0.36, her.torso * 0.98 + 0.012 * Math.sin(t * 9), 0.1, [1, 0.12, 0.2], [0, -1, 0], { much: small * big, hold: 'flat' }); for (const i of [0, 1]) { onChest(him, i, me * big, i ? 0.62 : 0.7); palmTo(him, i, (i ? 1 : -1) * 0.12 + 0.13, him.torso * 0.9, 0.42, [0.3, 0.1, 1], [0, 1, 0], { much: wants * big, hold: 'give' }); this.hurrah(0, i, t, joy * big); }
    him.body.rotation.x -= 0.07 * me; him.body.rotation.x += 0.13 * wants; for (const i of this.arms(1)) this.far(1, i, during(t, c, e, 0.25) * big * 0.7, -0.5); if (joy > 0) for (const i of this.arms(1)) this.hurrah(1, i, t, joy * big * 0.9);
    this.looks[0].push(['child', Math.max(me, joy)], [SEAT, wants]); this.looks[1].push(['other', Math.max(small, me)], [SEAT, wants * 0.7], ['child', joy]); if (joy > 0.4) { this.laugh(0); this.laugh(1); }
  }
  /** RAIN, RAIN, GO AWAY! with the whole body: fists up on the rains, drawn in on GO, and out with all they have. */
  say_away(t, [a, b, c, d], end, big) {
    const all = during(t, a - 0.25, c + 0.02, 0.22), draw = during(t, c - 0.12, end + 0.35, 0.2), out = after(t, d - 0.1, 0.24);
    for (const w of [0, 1]) { const who = this.both[w]; for (const i of this.arms(w)) { this.fists(w, i, t, all * big, [a, b].map((s) => s + 0.04 * w)); this.push(w, i, draw * big, out); } who.body.rotation.x += (-0.16 * during(t, c - 0.1, d, 0.16) + 0.15 * during(t, d - 0.06, end + 0.3, 0.2)) * big; who.hips.position.y += 0.014 * during(t, d, end, 0.2); this.looks[w].push(['cloud', during(t, a - 0.3, end + 0.4, 0.3) * 0.85]); }
  }
  /** The meaning after the song: the same act once more, a little smaller, its words shared over the time. */
  again(step, t, say, at) { const M = step.means?.[this.world.lang]; if (M && t > M[0] - 0.5 && t < M[1] + 1) { const k = (v) => M[0] + (M[1] - M[0]) * v; say.call(this, t, at.map(k), k(0.95), 0.86); } return M; }

  /* ---------------------------------------- always something to do -- */

  /** Which of its small doings one is at: `c` the clock, `list` [name, seconds]. Gives { name: how much }, and `from`: when it began. */
  turn(c, list) { const all = list.reduce((s, [, l]) => s + l, 0); let at = ((c % all) + all) % all; for (const [name, l] of list) { if (at < l) return { [name]: during(at, 0.02, l - 0.02, 0.32), from: c - at }; at -= l; } return { from: c }; }
  play(t, e) {
    if (e <= 0) return; const c = this.clock, [him, her] = this.both, { frog } = this.props, there = [frog.x, frog.y + 0.06, frog.z + this.off], beat = c * 2.6;
    this.both.forEach((who, w) => { who.body.rotation.z += 0.03 * Math.sin(beat * 0.5 + w * 0.9) * e; who.head.rotation.z += 0.035 * Math.sin(beat * 0.5 + w * 0.9 + 0.5) * e; });
    const J = this.turn(c, [['dip', 3.4], ['look', 1.7], ['count', 2.5], ['taste', 1.5], ['frog', 2.1], ['child', 1.5]]), S = this.turn(c + 5.1, [['kick', 2.6], ['nudge', 1.9], ['drop', 2.3], ['child', 1.4], ['frog', 1.9], ['count', 2.5]]), much = (o, k) => (o[k] ?? 0) * e;
    const dip = much(J, 'dip'), palm = [CATCH[0], CATCH[2] + 0.05, CATCH[1] + this.off]; this.dip(t, dip); this.count(0, c, much(J, 'count'), J.from + 0.35); this.taste(0, t, much(J, 'taste')); this.lean(0, much(J, 'frog'));
    this.looks[0].push([palm, dip * 0.9], ['other', much(J, 'look')], ['child', Math.max(much(J, 'child'), 0.75 * much(J, 'count'))], ['cloud', much(J, 'taste')], [there, much(J, 'frog')]); if (dip > 0.6 || (J.look ?? 0) > 0.4 || (J.child ?? 0) > 0.4) if (e > 0.5) this.laugh(0);
    const kick = much(S, 'kick'); her.feet.forEach((f, i) => { const k = Math.max(0, Math.sin(c * 5.2 + i * Math.PI)) * kick; f.z += 0.11 * k; f.y += 0.06 * k; f.tip -= 0.35 * k; }); this.nudge(1, t, much(S, 'nudge')); this.count(1, c, much(S, 'count'), S.from + 0.35);
    // She holds out an open hand from under the roof and looks what falls into it; and shows him the frog.
    const drop = much(S, 'drop'); this.feels(1, 0, drop, t); const shows = much(S, 'frog'); if (shows > 0) { const at = her.arms[1].shoulder.position; armTo(her, 1, at.x + 0.24, at.y - 0.1, at.z + 0.24, shows); fingers(her, 1, 'one', shows); }
    this.looks[1].push(['other', Math.max(much(S, 'nudge'), 0.5 * kick)], ['child', Math.max(much(S, 'child'), 0.7 * much(S, 'count'))], ['cloud', 0.7 * drop], [there, shows]); if (e > 0.5 && ((S.nudge ?? 0) > 0.3 || (S.child ?? 0) > 0.4 || (S.kick ?? 0) > 0.6 || (S.frog ?? 0) > 0.5)) this.laugh(1);
    this.cheer(t);
  }
  /** He bends over to see where the frog is. */
  lean(w, e) { if (e <= 0) return; const who = this.both[w]; who.body.rotation.x += 0.2 * e; who.body.rotation.y += 0.22 * e; who.body.rotation.z -= 0.08 * e; }
  /** The same for two who stand: they spring in the knees, feel for drops, stamp, look at each other and at you. */
  romp(t, e, wet = 1) {
    if (e <= 0) return; const c = this.clock; this.both.forEach((who, w) => { const k = Math.abs(Math.sin(c * 2.55 + w * 0.5)); who.hips.position.y -= 0.02 * k * e; who.body.rotation.z += 0.045 * Math.sin(c * 2.55 + w) * e; who.head.rotation.z += 0.05 * Math.sin(c * 2.55 + w + 0.6) * e; });
    const J = this.turn(c, [['feel', 2.4], ['look', 1.6], ['taste', 1.5], ['child', 2.0]]), S = this.turn(c + 2.7, [['child', 1.8], ['feel', 2.2], ['look', 1.7]]), much = (o, k) => (o[k] ?? 0) * e; for (const i of [0, 1]) this.feels(0, i, much(J, 'feel') * wet, t + i); this.taste(0, t, much(J, 'taste') * wet); if (this.arms(1).length) this.feels(1, this.props.brolly.held > 0.5 && this.props.brolly.hand < 0.5 ? 0 : 1, much(S, 'feel') * wet, t);
    this.looks[0].push(['other', much(J, 'look')], ['child', much(J, 'child')], ['cloud', much(J, 'feel') * 0.6]); this.looks[1].push(['other', much(S, 'look')], ['child', much(S, 'child')], ['cloud', much(S, 'feel') * 0.6]); if (e > 0.5) { if (J.look > 0.4 || J.child > 0.4) this.laugh(0); if (S.look > 0.4 || S.child > 0.4) this.laugh(1); } this.cheer(t);
  }
  /** The child has found it: up go the hands, and they show the new colour in the sky. */
  cheer(t) {
    const at = this.world.won(this.i); if (!(t > at)) return; const e = during(t, at, at + 3.4, 0.4), shows = during(t, at + 1.35, at + 2.7, 0.35), stands = this.step.act === 'away'; for (const w of [0, 1]) {
      if (stands) { this.jump(w, t, at + 0.62 + 0.1 * w, 0.1); this.jump(w, t, at + 1.25 + 0.1 * w, 0.08); } else { const b = Math.abs(Math.sin((t - at) * 6.5 + w)) * during(t, at, at + 1.4, 0.2); this.both[w].body.position.y += 0.022 * b; }
      if (w && this.arms(1).length < 2) { this.hurrah(1, 0, t, during(t, at, at + 1.5, 0.25)); this.far(1, 0, 0); } else { this.clap(w, t, e * (1 - shows)); } if (!w) this.far(0, 1, shows); this.looks[w].push(['child', during(t, at, at + 1.4, 0.25)], [BOW, shows], ['child', during(t, at + 2.6, at + 3.4, 0.25)]); if (e > 0.3) this.laugh(w); this.shake(w, t, 0.7 * e);
    }
  }

  /* ----------------------------------------------------- the acts -- */

  /** COME AGAIN ANOTHER DAY; and then he takes the paper boat, hops down, and sends it off to that other day. */
  do_day(step, t) {
    const [l] = step.lines, [him, her] = this.both, back = this.sec(step.yours) - 0.45, tail = after(t, back + 0.35, 0.7); this.play(t, tail); this.say_day(t, l.words.map((q) => q[0]), l.to, 1); this.again(step, t, this.say_day, [0.3, 0.52, 0.0, 0.18]);
    // The boat: his inner hand takes it; down; low at the water; it floats; he waves after it.
    const take = after(t, 2.92, 0.3), low = during(t, 3.56, 4.5, 0.36), { boat } = this.props, give = 1 - after(t, 4.1, 0.16); if (t > 2.6 && t < 4.6) { const e = during(t, 2.66, 4.4, 0.26), up = after(t, 2.96, 0.3); palmTo(him, 0, mix(-0.06, 0.02, low), him.torso * mix(0.72, 0.28, low), mix(0.3, 0.36, low), [0.2, mix(0.1, -0.8, low), 1], [0.7, mix(0.5, -0.4, low), 0.2], { much: e * up, hold: 'grab' }); if (up < 1) this.late.push(() => palmAt(him, 0, boat[0] + 0.01, boat[1] + 0.13, boat[2] + this.off, [0.2, -1, 0.3], [0.9, 0, 0.3], { much: e * (1 - up), hold: 'grab', along: 0.8 })); him.body.rotation.z += 0.16 * e * (1 - up); this.boatHand = take * give; } else this.boatHand = 0;
    him.hips.position.y -= him.leg * 0.5 * low; him.body.rotation.x += 0.62 * low; him.feet[1].z += 0.05 * low; him.feet[0].z -= 0.05 * low; him.feet[0].tip += 0.3 * low; this.splash(4.16, ...BROOK[0], 0.12, 2);
    const M = step.means?.[this.world.lang], waves = during(t, 4.55, Math.max(back + 0.1, 5.7), 0.35), at = [boat[0], boat[1] + 0.05, boat[2] + this.off]; if (!M || t > M[1] - 0.2) wave(him, 1, t, waves); this.looks[0].push([[...BOAT_HOME.slice(0, 1), F + 0.1, BOAT_HOME[1] + this.off], during(t, 2.75, 3.25, 0.2)], [at, during(t, 3.4, 4.75, 0.25)], ['child', during(t, 4.75, 5.3, 0.22)], [at, during(t, 5.3, back + 0.6, 0.25)]);
    her.body.rotation.x += 0.16 * during(t, 3.4, 4.5, 0.4); this.looks[1].push([at, during(t, 3.0, 4.7, 0.3)], ['child', during(t, 5.1, 5.8, 0.25)], [at, during(t, 5.8, back + 1.2, 0.3)]); if (!M) this.clap(1, t, during(t, 4.2, 5.2, 0.3)); this.far(1, 1, during(t, 5.2, 6.1, 0.3) * (M ? 0 : 1)); if (t > 4.2 && t < back + 1) { this.laugh(0); this.laugh(1); }
  }

  /** LITTLE JOHNNY WANTS TO PLAY: on PLAY his arms fly up and one bats the ball: over the edge, into the wet. Oh! And there hangs the swing, empty. */
  do_play(step, t) {
    const [l] = step.lines, [him, her] = this.both, W = l.words.map((q) => q[0]), M = step.means?.[this.world.lang], hit = W[4], calm = this.sec(step.yours) + 0.1, { ball } = this.props, at = [ball[0], ball[1], ball[2] + this.off]; this.play(t, after(t, calm, 0.8)); this.say_play(t, W, l.to - 0.35, 1);
    const reach = during(t, hit + 0.3, hit + 1.25, 0.2), sigh = during(t, M ? M[1] - 0.2 : hit + 2.6, calm + 0.3, 0.45), sees = during(t, hit + 0.2, hit + 1.75, 0.2), swing = during(t, hit + 1.75, hit + 2.7, 0.25);
    palmTo(him, 1, 0.3, him.torso * 0.62, 0.42, [0.45, 0.05, 1], [0, -0.3, 1], { much: reach, hold: 'open' }); palmTo(him, 0, 0.05, him.torso * 0.5, 0.36, [0.2, 0.05, 1], [0.3, 0, 1], { much: reach, hold: 'open' }); him.body.rotation.x += 0.34 * reach; if (t > hit + 0.25 && t < hit + 1.5) look(him, 'wide', 'gasp'); if (t > hit + 0.4 && t < hit + 1.5) look(her, 'wide', 'oh');
    for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(her, i, s * 0.1, her.torso + her.R * 0.3, her.front + 0.13, [-s * 0.3, 1, 0], [0, 0.1, -1], { much: during(t, hit + 0.45, hit + 1.4, 0.22), hold: 'flat' }); }
    if (M) { const k = (v) => M[0] + (M[1] - M[0]) * v, wants = during(t, k(0.42), k(0.98), 0.3), me = during(t, k(0.02), k(0.42), 0.24); for (const i of [0, 1]) { onChest(him, i, me, i ? 0.62 : 0.7); palmTo(him, i, (i ? 1 : -1) * 0.12 + 0.15, him.torso * 0.86, 0.42, [0.3, 0.1, 1], [0, 1, 0], { much: wants, hold: 'give' }); } him.body.rotation.x += 0.12 * wants; this.looks[0].push([at, sees], ['child', me], [SEAT, wants]); }
    else { this.looks[0].push([at, sees], [SEAT, swing]); this.far(1, 1, swing, -0.75); }
    // The sigh: up it goes, and all of him sinks; a hand on the chest; she puts her shoulder to his.
    him.body.position.y += 0.016 * during(t, calm - 1.15, calm - 0.55, 0.28); him.body.rotation.x += 0.13 * sigh; him.head.rotation.x += 0.1 * sigh; him.body.scale.y *= 1 - 0.035 * sigh; onChest(him, 0, sigh, 0.66); if (sigh > 0.35) look(him, 'open', 'sad'); this.nudge(1, t, 0.8 * during(t, calm - 0.7, calm + 0.7, 0.35)); this.looks[0].push(['child', sigh]); this.looks[1].push([at, sees * 0.9], [SEAT, swing], ['other', during(t, calm - 0.9, calm + 0.5, 0.25)]);
  }

  /** GO AWAY! Up on their feet. The cloud gives them one more gust; up goes the umbrella; they blow at it, both, and it does go. */
  do_away(step, t) {
    const [l] = step.lines, W = l.words.map((q) => q[0]), M = step.means?.[this.world.lang], gust = l.to + 0.12, puff = M ? M[1] + 0.15 : l.to + 1.45, romp = after(t, puff + 1.9, 0.7); this.romp(t, romp); this.say_away(t, W, l.to, 1); this.jump(0, t, W[0] + 0.3, 0.05, 0.3); this.jump(1, t, W[1] + 0.3, 0.05, 0.3); this.jump(0, t, W[1] + 0.32, 0.05, 0.3);
    this.again(step, t, this.say_away, [0.0, 0.3, 0.58, 0.72]); const hit = during(t, gust, gust + 1.2, 0.2);
    for (const w of [0, 1]) { const who = this.both[w]; who.body.rotation.x -= 0.1 * hit; who.body.rotation.z += (w ? 0.05 : 0.07) * hit; if (hit > 0.4) look(who, w ? 'shut' : 'wide', w ? 'laugh' : 'gasp'); this.looks[w].push(['cloud', hit * 0.6]); }
    const him = this.both[0]; if (!M) for (const i of [0, 1]) palmTo(him, i, (i ? 1 : -1) * 0.1, him.torso + him.R * 1.62, him.R * 0.86, [(i ? -1 : 1) * 0.75, 0.55, 0.1], [0, -0.1, 1], { much: hit, hold: 'flat' });
    // They blow.
    for (const from of [puff, puff + 0.85]) for (const w of [0, 1]) { const who = this.both[w], a = from + 0.08 * w, inn = during(t, a, a + 0.36, 0.16), out = during(t, a + 0.34, a + 0.8, 0.14); who.body.rotation.x += -0.15 * inn + 0.17 * out; who.body.position.y += 0.012 * inn; this.cup(w, during(t, a - 0.12, a + 0.92, 0.2)); if (inn > 0.4) look(who, 'open', 'gasp', 'blow'); if (out > 0.3) look(who, 'open', 'blow'); this.looks[w].push(['cloud', during(t, puff - 0.1, puff + 1.75, 0.25)]); }
    this.hold();
  }

  /** The rain has gone! The sun! And off he goes. */
  do_sun(step, t) {
    const gone = this.sec(step.at.gone), sun = this.sec(step.at.sun), r = this.sec(step.at.runs), kick = r + 3.25, [him, her] = this.both, { ball } = this.props, at = [ball[0], ball[1], ball[2] + this.off];
    const feel = during(t, gone - 0.1, sun - 0.05, 0.26); this.feels(0, 1, feel, t); this.feels(0, 0, during(t, gone + 0.45, sun, 0.26), t); this.feels(1, 0, during(t, gone + 0.05, gone + 0.7, 0.2), t); for (const w of [0, 1]) this.looks[w].push([[1.4, 3.0, -1.6], during(t, gone + 0.12 * w, sun - 0.2, 0.25)], ['other', during(t, sun - 0.35, sun + 0.1, 0.18)], [[1.6, 3.2, -2.6], during(t, sun, sun + 0.75, 0.22)], ['child', during(t, sun + 0.7, r + 0.1, 0.22)]);
    if (t > gone + 0.4 && t < sun) { look(him, 'wide', 'oh'); look(her, 'wide', 'oh'); } const joy = during(t, sun - 0.02, r - 0.08, 0.24); for (const i of [0, 1]) this.hurrah(0, i, t, joy); this.hurrah(1, 1, t, during(t, sun + 0.12, r + 0.5, 0.24)); this.jump(0, t, sun + 0.62, 0.08); this.jump(1, t, sun + 0.95, 0.07); if (t > sun) { this.laugh(0); this.laugh(1); }
    // In! With both feet. Then a stamp, and another.
    const land = r + 1.4; squash(him, during(t, land - 0.02, land + 0.36, 0.14)); this.splash(land, IN_POOL[0], IN_POOL[1] + 0.05, 1, 1); for (const i of [0, 1]) this.hurrah(0, i, t, during(t, land + 0.12, land + 1.35, 0.25)); this.stamp(0, t, land + 0.75, 1, 0.4); this.stamp(0, t, land + 1.15, 0, 0.45); this.looks[0].push([[1.5, 0.3, -2.4], during(t, r + 0.4, land + 0.1, 0.2)], ['child', during(t, land + 0.2, kick - 0.45, 0.24)], [at, during(t, kick - 0.5, kick + 0.2, 0.16)]); this.shake(0, t, during(t, land + 0.2, land + 1.5, 0.3));
    // It has gone all over her: the umbrella comes round, too late.
    const wet = during(t, land + 0.06, land + 0.95, 0.16); her.body.rotation.x -= 0.1 * wet; her.body.rotation.y += 0.18 * wet; if (wet > 0.4) look(her, 'shut', 'laugh'); palmTo(her, 1, 0.26, her.torso * 1.1, 0.24, [0.2, 1, 0.1], [0.3, 0, 1], { much: wet, hold: 'open' }); this.looks[1].push(['other', during(t, r - 0.05, land + 1.1, 0.25)], ['child', during(t, land + 1.1, land + 1.9, 0.25)]); this.jump(1, t, land + 1.45, 0.08); this.splash(kick + 2.04, 1.08, -2.58, 0.5, 4); squash(her, during(t, kick + 2.02, kick + 2.4, 0.14));
    // The kick: it flies in a bow, and falls into the cart.
    const back = during(t, kick - 0.3, kick - 0.02, 0.12), go = during(t, kick - 0.1, kick + 0.42, 0.12); him.feet[1].z += -0.13 * back + 0.24 * go; him.feet[1].x += 0.12 * go; him.feet[1].y += 0.05 * back + 0.13 * go; him.feet[1].tip -= 0.3 * go; him.body.rotation.x -= 0.14 * go; him.body.rotation.z += 0.06 * go; const sees = during(t, kick, kick + 1.05, 0.2); this.looks[0].push([at, sees]); this.looks[1].push([at, during(t, kick + 0.05, kick + 1.15, 0.2)]); const goal = during(t, kick + 0.88, kick + 1.95, 0.2); for (const i of [0, 1]) this.hurrah(0, i, t, goal); this.hurrah(1, 1, t, goal); this.jump(0, t, kick + 1.4, 0.12); this.jump(0, t, kick + 1.85, 0.08); this.looks[0].push(['child', goal]); this.looks[1].push(['child', during(t, kick + 1.2, kick + 2.0, 0.2)]); this.splash(kick + 1.4, 2.0, -2.74, 0.45, 6);
    // He swings; she shows the bow in the sky, turns under her umbrella, and calls over to him.
    const rides = after(t, kick + 4.1, 0.4); this.looks[0].push(['child', rides * (0.55 + 0.45 * Math.sin(t * 1.3))]); const show = during(t, kick + 2.35, kick + 4.0, 0.35); this.far(1, 1, show); this.looks[1].push([BOW, during(t, kick + 2.35, kick + 3.15, 0.25)], ['child', during(t, kick + 3.15, kick + 4.1, 0.25)]); const on = during(t, kick + 5.15, step.length + 2, 0.4), hi = during(t, kick + 5.3, kick + 6.7, 0.35); wave(her, 1, t, hi); this.looks[1].push([[SWING.x, 1.2, SWING.z + this.off], hi], ['child', on * (1 - hi)]); her.body.rotation.z += 0.05 * Math.sin(t * 5.1) * on; her.hips.position.y -= 0.018 * Math.abs(Math.sin(t * 5.1)) * on;
    this.hold();
  }

  /** The whole rhyme with a rain dance: stamps on the beats of the music alone, each line acted as it is sung, and with the last chord both feet in. */
  do_together(step, t) {
    const b = (n) => step.first + n * step.beat, [him, her] = this.both, { chord, ends } = step.at, [first] = step.lines; const sings = step.lines.some((l) => t > l.from - 0.35 && t < l.to + 0.3); this.romp(t, after(t, 2.3, 0.4) * (sings ? 0 : 0.35) * (1 - after(t, chord - 0.4, 0.3)), 0);
    if (t < 3) { this.laugh(0); this.laugh(1); this.looks[1].push(['other', during(t, 0.1, 1.9, 0.3)], ['child', during(t, 1.9, first.from, 0.3)]); this.looks[0].push(['child', after(t, 1.7, 0.4)]); wave(her, 1, t, during(t, 0.2, 1.7, 0.3)); this.feels(0, 1, during(t, 2.45, 3.0, 0.2), t); }
    // Stamps on the beat, he and she by turns; before the lines, and in the middle.
    for (let n = 0; n < 4; n += 1) this.stamp(n % 2, t, b(n), n > 1 ? 0 : 1, 0.42); const claps = during(t, b(-0.3), b(3.4), 0.25); this.clap(0, t, claps); if (claps > 0.5) { this.looks[0].push(['child', claps]); this.looks[1].push(['child', claps * 0.8]); this.laugh(0); this.laugh(1); }
    for (const l of step.lines) { const W = l.words.map((q) => q[0]); if (t < l.from - 0.6 || t > l.to + 0.9) continue; this[`say_${l.act}`](t, W, l.to, 1); const n0 = Math.round((l.from - step.first) / step.beat); for (let n = 0; n < 4; n += 1) for (const w of [0, 1]) { const at = b(n0 + n); squash(this.both[w], 0.5 * during(t, at - 0.04, at + 0.3, 0.12)); } if (l.act === 'play') this.jump(0, t, W[4] + 0.42, 0.12); if (l.act === 'away') { this.jump(0, t, b(n0 + 1), 0.07, 0.34); this.jump(1, t, b(n0 + 2), 0.07, 0.34); } }
    // Round and round they go.
    const spin0 = during(t, b(19.8), b(22.1), 0.2) + during(t, b(24.8), b(27.1), 0.2), spin1 = during(t, b(21.8), b(24.1), 0.2) + during(t, b(24.8), b(27.1), 0.2); for (const i of [0, 1]) this.hurrah(0, i, t, spin0); this.hurrah(1, 1, t, spin1); for (const [w, n, foot] of [[1, 20, 1], [0, 21, 0], [1, 21, 0], [0, 22, 1], [0, 23, 0], [1, 24, 1], [0, 24, 1]]) this.stamp(w, t, b(n), foot, 0.45); for (const w of [0, 1]) { this.jump(w, t, b(27), 0.12); if (t > b(27) - 0.05) { const p = this.both[w].group.position; this.splash(b(27), p.x, p.z + 0.05, 0.6, 12 + w); } if (t > b(20) && t < b(27.6)) this.laugh(w); this.looks[w].push(['child', during(t, b(20), b(27.6), 0.2)]); }
    // Never still between two turns: claps while the other one goes round, arms up at the end of it.
    this.clap(0, t, during(t, b(22.2), b(24.6), 0.2)); for (const w of [0, 1]) for (const i of this.arms(w)) this.hurrah(w, i, t, during(t, b(w ? 24.0 : 26.9), b(w ? 24.9 : 28.5), 0.2)); this.hurrah(1, 1, t, during(t, b(26.9), b(28.5), 0.2)); for (let n = 20; n < 29; n += 1) for (const w of [0, 1]) squash(this.both[w], 0.45 * during(t, b(n) - 0.04, b(n) + 0.3, 0.12));
    // The last chord: in with both feet, arms up; then a laugh, and a bow.
    for (const w of [0, 1]) { this.jump(w, t, chord + 0.02, 0.27, 0.56); const p = this.both[w].group.position; this.splash(chord + 0.02, p.x, p.z + 0.05, 0.85, 20 + w); const up = during(t, chord - 0.4, chord + 1.7, 0.25), who = this.both[w]; for (const i of this.arms(w)) this.hurrah(w, i, t, up); if (t > chord) this.laugh(w); this.looks[w].push(['child', after(t, chord - 0.1, 0.3) * (1 - during(t, chord + 1.7, chord + 2.5, 0.25))], ['other', during(t, chord + 1.7, chord + 2.5, 0.25)]); this.shake(w, t, during(t, chord + 0.5, chord + 2.6, 0.4)); who.body.rotation.x += 0.2 * during(t, chord + 2.6, chord + 3.3, 0.3); wave(who, 1, t + w * 0.3, during(t, chord + 3.3, step.length + 2, 0.35)); this.jump(w, t, chord + 0.62 + 0.62 * w, 0.09, 0.36); }
    this.dance(step, t); this.hold();
  }
  /**
   * From the third line of the second verse to the end of the step nobody stands still: from one foot to the other on every
   * beat, the shoulders with it, a look at each other between the lines; three claps on the last GO AWAY, and up into the chord.
   */
  dance(step, t) {
    const b = (n) => step.first + n * step.beat, { chord } = step.at, e = after(t, b(34.6), 0.7), p = (t - step.first) / step.beat; if (e <= 0) return;
    const free = e * (1 - during(t, chord - 0.55, chord + 0.35, 0.12)), last = step.lines.at(-1), hits = [last.words[2][0], last.words[3][0] - 0.02, last.words[3][0] + step.beat * 0.5], claps = during(t, hits[0] - 0.24, hits[2] + 0.16, 0.13), late = after(t, chord + 1.5, 0.5);
    for (const w of [0, 1]) {
      // Side to side: together at first, after the chord towards each other and apart.
      const who = this.both[w], s = Math.sin(Math.PI * p) * (w && t > chord ? -1 : 1), lift = Math.abs(s) ** 1.4 * free, foot = s > 0 ? 0 : 1, f = who.feet[foot]; who.hips.position.x += 0.034 * s * free; who.body.rotation.z -= 0.085 * s * free; who.head.rotation.z += 0.07 * Math.sin(Math.PI * p - 0.5) * (w && t > chord ? -1 : 1) * free; who.body.rotation.y += 0.09 * s * free;
      f.y += 0.075 * lift; f.z += 0.03 * lift; f.tip += 0.2 * lift; who.hips.position.y -= 0.014 * (1 - Math.abs(s)) * free; const n = Math.floor(p), at = b(n), g = who.group.position; if (n >= 36 && free > 0.6 && n % 2 === w) this.splash(at, g.x + (n % 2 ? -0.08 : 0.08), g.z + 0.05, 0.16, n + w * 40);
      // The free arms swing with it when they have nothing to say.
      const idle = late * (1 - during(t, chord + 3.35, step.length + 2, 0.35)); for (const i of this.arms(w)) { const q = i ? 1 : -1; palmTo(who, i, q * (who.wide + 0.13) + 0.05 * s, who.torso * (0.5 + 0.12 * Math.abs(s)), 0.17 + 0.05 * q * s, [q * 0.3, 0.25, 1], [-q, -0.2, 0.1], { much: idle * 0.9, hold: 'soft' }); }
      // Three claps; she claps on the hand that holds the stick.
      if (claps > 0) { const k = hits.reduce((m, h) => Math.max(m, 1 - smooth(Math.abs(t - h) / 0.15)), 0), gap = 0.012 + 0.11 * (1 - k); if (w && this.arms(1).length < 2) palmTo(who, 1, -0.115 + gap * 1.5, who.torso * 0.8, 0.2, [-0.35, 1, 0.4], [-1, 0, 0.05], { much: claps, hold: 'flat' }); else for (const i of [0, 1]) { const q = i ? 1 : -1; palmTo(who, i, q * gap, who.torso * 0.9, who.front + 0.18, [-q * 0.12, 1, 0.42], [-q, 0, 0.05], { much: claps, hold: 'flat' }); } this.looks[w].push(['other', claps * (w ? 0.9 : 0.8)]); }
      this.looks[w].push(['other', during(t, b(39.9) + 0.1 * w, b(41.2), 0.22)], ['other', during(t, chord + 2.0 + 0.15 * w, chord + 3.0, 0.25)], ['child', after(t, chord + 3.1, 0.3)]); if (claps > 0.4 || t > chord) this.laugh(w);
    }
  }

  /** Well done! And bye-bye to the small far cloud; the frog has the last word. */
  do_bye(step, t) {
    const B = this.sec(step.at.bye), [him, her] = this.both, off = B + 2.5, plop = B + 4.35, away = [2.2, 1.9, -5]; this.clap(0, t, during(t, 0.25, B - 0.05, 0.3)); this.hurrah(1, 1, t, during(t, 0.2, B - 0.1, 0.3) * 0.9); this.jump(0, t, 1.15, 0.07); this.jump(1, t, 1.45, 0.06); for (const w of [0, 1]) this.looks[w].push(['child', 1 - after(t, B - 0.05, 0.3)]);
    // To the cloud; then to you.
    for (const w of [0, 1]) { const who = this.both[w], to = during(t, B - 0.08 + 0.12 * w, off, 0.35), you = during(t, off + 0.05 + 0.1 * w, plop - 0.35, 0.3), end = during(t, plop + 2.1, step.length + 2, 0.5); wave(who, 1, t + 0.4 * w, Math.max(to, you, end * 0.95)); this.looks[w].push([away, to * 0.95], ['child', Math.max(you, end)]); who.body.rotation.y += 0.16 * to; }
    const jumpy = during(t, plop - 0.1, plop + 2.1, 0.25), { frog } = this.props, at = [frog.x, frog.y + 0.08, frog.z + this.off]; for (const w of [0, 1]) { this.looks[w].push([at, during(t, plop - 0.45, plop + 1.2, 0.2)], ['child', during(t, plop + 1.2, plop + 2.1, 0.25)]); this.jump(w, t, plop + 0.55 + 0.08 * w, 0.09); if (t > plop - 0.05 && t < plop + 0.4) look(this.both[w], 'wide', 'oh'); this.shake(w, t, jumpy); } if (t > plop + 0.4 || t < plop - 0.45) { this.laugh(0); this.laugh(1); }
    palmTo(him, 1, 0.14, him.torso * 0.9, 0.3, [0.1, -0.6, 1], [0, -0.6, 0.5], { much: jumpy * 0.8, hold: 'one' }); this.hurrah(1, 1, t, jumpy * 0.7); const sway = after(t, plop + 1.8, 0.8); this.both.forEach((who) => { who.body.rotation.z += 0.05 * Math.sin(t * 2.6) * sway; }); her.head.rotation.z -= 0.05 * sway;
    this.hold();
  }
}
