/**
 * How Titli Rani flies, and what she does in each step (phulwari.js).
 *
 * FLIGHT. Each act has a few tracks over its seconds: the places on her way (`path`),
 * which way she is turned, how fast her wings beat (`rate`: 1 is one beat of the
 * wings to one beat of the song, up and down in the halves the harp plays; 2 is the
 * quick beat with which she climbs), how wide (`wide`) and round which middle
 * (`mid`). The beats are added up from the beginning of the step, so she is at every
 * second where she would have come to by flying. The body answers the wings: it rises
 * on the down stroke and sinks on the up stroke, the hind body swings against it; she
 * leans into every turn; and the air plays with her a little all the time (`free`).
 *
 * WINGS. The hind pair comes a little after the fore pair, the tips after the roots
 * (`angles`, phulwari-wings.js). When she sits, the same sum with a slow rate and
 * hardly any lag is the calm opening and closing of a butterfly in the sun.
 *
 * AT THE END OF A LINE (`ask`) she looks at the child who watches, her feelers raised, and
 * waits a second and a half; then the garden answers. Steps 5 to 9 are in phulwari-acts.js.
 *
 * All of it is a sum of the second of the step. In the first second of a step it is
 * mixed out of the last step going on.
 */
import { TAU, after, blend, clamp, clamp01, during, mix, smooth, some, summed, track, way } from './phulwari-stuff.js';
import { hold, swing } from './phulwari-touch.js';
import { PAST } from './phulwari-wings.js';
import { ACTS, HEART, WAIT, risen, twigDip } from './phulwari-acts.js';

const E = new THREE.Euler(), Q = new THREE.Quaternion(), D = new THREE.Vector3(), H = new THREE.Vector3();
/** The places of the play, in the numbers of the set. */
/** GIVE: where the girl holds the gold feather out to us at the end. */
export const GIVE = [1.74, 1.14, -2.92], TWIG = [1.12, 2.46, -1.95], SEAT = { hibiscus: [0.06, 0.9, -1.98], marigold: [-0.66, 0.72, -1.94], pale: [0.76, 0.66, -1.9] }, HAND = [1.6, 1.18, -3.3], HIS_HAND = [-1.42, 1.16, -3.22], NOSE = [-2.38, 1.48, -3.33], CUP = [-1.6, 1.26, -3.22];
/** Where she shows herself to the child: in the middle, between the two faces and far enough back that she crosses neither, also when the child leans. */
export const HERO = [0.02, 1.7, -1.8];
const FLOW = 1.0;
/** CLEVER: when his hands close, when she tickles his cheek, when she sits on the girl's hand, and when she comes to him. `clip`: how long the voice speaks. */
export function cleverTimes(step, clip) { const w = step.lines[0].words, trap = w[1][0] + 0.06, tap = w[3][0] + 0.02, lands = tap + 1.75, his = Math.max(Math.max(clip, step.sung) + 0.5, lands + 4.6); return { trap, tap, lands, ask: lands + 0.45, his, turn: his + 2.2, itself: step.length - 5 }; }
/** The last of [second, thing] that has begun. */
const pick = (t, list) => { let v = list[0][1]; for (const [at, w] of list) if (t >= at) v = w; return v; };
const turnOf = (keys, t) => [0, 1, 2].map((n) => track(t, keys.map((k) => [k[0], k[n + 1]])));

export class Flight {
  constructor(plan, world) { this.plan = plan; this.world = world; this.beat = plan.beat; this.known = new Map(); }
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0; }
  /** The tracks of step `i`, worked out once for each language. */
  act(i) { const step = this.plan.steps[i], key = `${i}-${this.world.lang}-${step.act === 'clever' ? this.world.called(i) : ''}`; if (!this.known.has(key)) { if (this.known.size > 60) this.known.clear(); const make = this[`do_${step.act}`] ?? ACTS[step.act] ?? this.do_wait; this.known.set(key, { rest: 1, ...make.call(this, step) }); } return this.known.get(key); }

  /** The places of the play, and when she has to sit on the hibiscus again: before the cards, or before the end. */
  places(step) { return { hero: HERO, hib: SEAT.hibiscus, end: step.game ? this.sec(step.yours) + 1.0 : step.length, SEAT, HAND, HIS_HAND, NOSE }; }
  /** Her as she is at second `t` of step `i`: what phulwari-titli.js needs to show her. */
  now(i, t) { const b = t < FLOW ? this.world.origin(i) : null; if (!b) return this.raw(i, t); const k = smooth(t / FLOW), from = this.raw(b.i, b.t + t), to = this.raw(i, t); for (const n of [1, 2]) from.turn[n] = to.turn[n] + Math.atan2(Math.sin(from.turn[n] - to.turn[n]), Math.cos(from.turn[n] - to.turn[n])); return blend(from, to, k); }
  raw(i, t) {
    const a = this.act(i), clock = this.world.clock(i, t), P = (TAU * summed(t, a.rate)) / this.beat + (a.phase ?? 0), rate = track(t, a.rate), wide = track(t, a.wide), mid = track(t, a.mid), quick = clamp(rate / 0.8, 0.1, 1), free = track(t, a.free), size = track(t, a.size), sits = track(t, a.sits);
    const at = way(t, a.path), was = way(Math.max(0, t - 0.09), a.path), next = way(t + 0.09, a.path), v = at.map((_, n) => (next[n] - was[n]) / (Math.min(t, 0.09) + 0.09)), turn = turnOf(a.turn, t);
    // The air plays with her; the body goes up when the wings go down.
    const c = clock; at[0] += free * (0.055 * Math.sin(c * 1.7) + 0.03 * Math.sin(c * 3.3 + 1)); at[1] += free * (0.045 * Math.sin(c * 2.2 + 2) + 0.022 * Math.sin(c * 3.9)); at[2] += free * 0.04 * Math.sin(c * 1.4 + 0.7); at[1] -= size * wide * (1 - sits) * (0.062 / Math.max(0.8, rate)) * Math.cos(P - 0.5);
    const lean = clamp(v[0] * 0.3, -0.55, 0.55) * (1 - sits), fly = 1 - sits; turn[2] -= lean; turn[1] += clamp(v[0] * 0.22, -0.4, 0.4) * fly; turn[0] += (clamp(-v[1] * 0.12, -0.22, 0.28) + 0.11 * Math.sin(P) * wide) * fly + 0.012 * Math.sin(c * 1.6) * sits; turn[2] += fly * free * 0.07 * Math.sin(c * 1.9 + 0.4);
    const wave = (p) => Math.cos(p + 0.42 * Math.sin(p)), angles = [0, 1].map((side) => [0, 1].map((hind) => Array.from({ length: PAST }, (_, n) => { const lag = (n / (PAST - 1)) * 1.25 * quick + hind * 0.42 * quick, s = side ? 1 : -1; return clamp(mid - 0.05 * hind + s * lean * 0.25 * wide + wide * (1 - 0.07 * hind) * wave(P - lag), -1.0, 1.72); })));
    // Some acts hold the wings themselves: [how much, left, right].
    if (a.hold) { const [k, l, r] = [1, 2, 3].map((n) => track(t, a.hold.map((q) => [q[0], q[n]]))); if (k > 0) angles.forEach((pair, side) => pair.forEach((list, hind) => list.forEach((q, n) => { list[n] = mix(q, (side ? r : l) - 0.03 * hind + 0.02 * Math.sin(c * 2.1 - n * 0.3), k); }))); }
    const s = { at, turn, size, angles, sweep: track(t, a.sweep ?? [[0, 0.12]]) + 0.05 * wide * Math.sin(P), puff: fly * wide * Math.sin(P) * 1.1, bend: 0.12 + 0.2 * fly * wide * Math.sin(P - 0.7) - 0.5 * sits + track(t, a.curl ?? [[0, 0]]), legs: track(t, a.legs ?? a.sits), tongue: track(t, a.tongue ?? [[0, 0]]), lit: [0, 1, 2].map((n) => track(t, a.lit?.[n] ?? [[0, 1]])), leaf: track(t, a.leaf ?? [[0, 0]]), tuck: track(t, a.tuck ?? [[0, 0]]), glitter: track(t, a.glitter ?? [[0, 0.12]]), crown: track(t, a.crown ?? [[0, 1]]), sunny: track(t, a.sunny ?? [[0, 1]]), through: track(t, a.through ?? [[0, 0]]), glow: track(t, a.glow ?? [[0, 0]]), feelers: [track(t, a.fore ?? [[0, 0.1]]) - 0.1 * clamp(v[1], -1, 1), (0.52 + 0.1 * sits + 0.05 * Math.sin(P - 1.2) * fly) * (1 - 0.9 * track(t, a.tuck ?? [[0, 0]])), track(t, a.quiver ?? [[0, 0.12]])] };
    // A flower that nods under her takes her along; what she drinks; and she is lost in the light.
    s.bob = 0; for (const b of a.bobs ?? []) { const l = t - b; if (l > 0 && l < 0.62) s.bob += Math.sin((Math.PI * l) / 0.62) ** 2; } s.at[1] -= 0.06 * s.bob + (a.dips ? twigDip(t, a.dips) * sits : 0); { /* the hibiscus that is drawn near takes her along */ const b = this.world.bring(i, t), what = a.tongue ? pick(t, a.sip ?? [[0, 'hibiscus']]) : null; for (let n = 0; n < 3; n += 1) s.at[n] += b[n]; s.sip = what ? HEART[what].map((v, n) => v + (what === 'hibiscus' ? b[n] : 0)) : null; } s.drop = risen(t, a.drops); s.gone = track(t, a.gone ?? [[0, 0]]); s.size *= Math.max(0.001, 1 - 0.7 * s.gone - 0.3 * smooth(s.gone * 4 - 3));
    const q = s.asks = a.ask === undefined ? 0 : during(t, a.ask, a.ask + WAIT, 0.3); if (q > 0) { s.feelers[0] = mix(s.feelers[0], -0.3, q); s.feelers[1] = mix(s.feelers[1], 0.34, q); s.feelers[2] += 0.45 * q; }
    this.face(a, s, t, clock); return s;
  }

  /**
   * Touched. As a dry leaf: a chink of blue opens and an eye looks out; again, and the leaf rocks on its twig. As herself: she opens her wings wide to the
   * light and holds them; again, and she giggles, flutters up a little and round, and comes back to where she was.
   */
  answer(s, touch, clock) {
    s.glitter = Math.max(s.glitter, 0.75 * touch.warm('titli')); const all = (f) => s.angles.forEach((pair, side) => pair.forEach((list, hind) => list.forEach((q, n) => { list[n] = f(q, n, hind, side); })));
    touch.of('titli', (n, t) => {
      if (s.tuck > 0.4) { if (n) { s.turn[2] += 0.2 * swing(t, 1.5, 1.3); s.turn[1] += 0.25 * swing(t, 1.1, 1.3); s.feelers[2] += 0.8 * hold(t, 0.1, 0.9, 0.6); } else { const k = hold(t, 0.22, 1.3, 0.5); all((q, _, hind, side) => q - (side ? 0.12 : 0.85) * k * (1 - 0.3 * hind)); s.lid = mix(s.lid, 0, k); s.gaze = [s.gaze[0] * (1 - k), 0.4 * k]; } return; }
      if (n) { const k = hold(t, 0.15, 1.1, 0.6), a = t * 5.2; all((q, m, hind) => clamp(mix(q, 0.35, 0.6 * k) + 0.62 * k * Math.cos(t * 47 - m * 0.2 - hind * 0.4), -1, 1.72)); s.at[0] += 0.09 * s.size * k * Math.sin(a); s.at[1] += 0.1 * s.size * k * (1.1 - Math.cos(a)) * 0.6; s.turn[2] -= 0.2 * k * Math.cos(a); s.legs *= 1 - k; s.glee = Math.max(s.glee, k); s.open = Math.max(s.open, 0.45 * k); s.smile = mix(s.smile, 1, k); return; }
      const k = hold(t, 0.2, 1.7, 0.7); all((q, m) => mix(q, 0.03 + 0.03 * Math.sin(clock * 4 - m * 0.5), k)); s.glitter = Math.max(s.glitter, k); s.sunny = mix(s.sunny, 1.25, k); s.low = Math.max(s.low, 0.75 * k); s.turn[0] = mix(s.turn[0], Math.min(s.turn[0], 0.35), k); s.head[0] *= 1 - 0.6 * k; s.lid *= 1 - k; s.feelers[1] += 0.12 * k;
    });
  }

  /** The game: `won`, `miss`: seconds since the right card was found, or one that does not fit (negative: not yet). She flutters for joy; or she shakes her head a little. */
  played(s, won, miss, clock) {
    if (won > 0 && won < 2.6) { const k = hold(won, 0.15, 1.5, 0.7), a = won * 5.4; s.angles.forEach((pair) => pair.forEach((list, hind) => list.forEach((q, m) => { list[m] = clamp(mix(q, 0.3, 0.7 * k) + 0.7 * k * Math.cos(won * 43 - m * 0.2 - hind * 0.4), -1, 1.72); }))); s.at[1] += s.size * k * (0.07 + 0.05 * Math.sin(a * 2)); s.at[0] += 0.05 * s.size * k * Math.sin(a); s.turn[2] -= 0.16 * k * Math.cos(a); s.legs *= 1 - 0.9 * k; s.glee = Math.max(s.glee, during(won, 0.2, 1.9, 0.2)); s.smile = mix(s.smile, 1, k); s.open = Math.max(s.open, 0.4 * k); s.glitter = Math.max(s.glitter, k); }
    if (miss > 0 && miss < 1.6 && !(won > 0)) { s.head[1] += 0.42 * Math.sin(miss * 9.5) * Math.exp(-miss * 1.7); s.smile = Math.max(s.smile, 0.8); } void clock;
  }
  /** Step 8, when the song is over: led by a pointer (`lure`: { p, v, k }) she flies wherever it shows. */
  lead(s, lure, clock) {
    const k = smooth(lure.k); if (k < 0.01) return; const P = clock * 21, [vx, vy] = lure.v; s.angles.forEach((pair) => pair.forEach((list, hind) => list.forEach((q, m) => { list[m] = mix(q, clamp(0.22 + 0.74 * Math.cos(P - m * 0.2 - hind * 0.42), -1, 1.72), k); }))); s.at = s.at.map((v, n) => mix(v, lure.p[n] + [0.04 * Math.sin(clock * 1.9), 0.05 * Math.sin(clock * 2.6) - 0.05 * Math.cos(P - 0.5), 0][n], k)); s.turn = [mix(s.turn[0], 0.14 - clamp(vy * 0.1, -0.2, 0.2), k), mix(s.turn[1], Math.round(s.turn[1] / TAU) * TAU + clamp(vx * 0.5, -0.8, 0.8), k), mix(s.turn[2], -clamp(vx * 0.3, -0.5, 0.5), k)]; s.size = mix(s.size, 1.22, k); s.legs *= 1 - k; s.glitter = Math.max(s.glitter, 0.7 * k); s.low = Math.max(s.low, 0.6 * k);
  }

  /** Where she looks: the head goes most of the way, the eyes the rest. And her lids and her mouth. */
  face(a, s, t, clock) {
    const o = this.world.set.position, eye = [this.world.eye[0] - o.x, this.world.eye[1] - o.y, this.world.eye[2] - o.z]; H.set(0, 0.142, 0.022).applyQuaternion(Q.setFromEuler(E.set(...s.turn, 'YXZ'))).multiplyScalar(s.size).add(D.set(...s.at)); const from = [H.x, H.y, H.z]; let to = [eye[0], eye[1], eye[2]]; const beyond = [from[0] - 0.8 + 1.6 * some(Math.floor(clock / 2.3), 5), from[1] + 0.2, from[2] + 1.4];
    // Between two looks at us she looks about.
    const idle = a.rest && t > (a.calm ?? 99) ? during((clock % 5.2), 3.3, 4.7, 0.3) * 0.7 : 0; to = to.map((q, n) => mix(q, beyond[n], idle)); for (const [what, from0, to0, much = 1] of a.looks ?? []) { const k = during(t, from0, to0, 0.22) * much; if (k > 0) { const p = typeof what === 'function' ? what(t) : what; to = to.map((q, n) => mix(q, p[n], k)); } }
    { const g = this.world.sight; if (g) to = to.map((v, n) => mix(v, g.to[n], g.k * (0.3 + 0.26 * Math.sin(t * 1.3)))); } to = to.map((v, n) => mix(v, eye[n], s.asks)); D.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]).applyQuaternion(Q.invert()).normalize(); const yaw = Math.atan2(D.x, D.z), pitch = -Math.atan2(D.y, Math.hypot(D.x, D.z)), y = clamp(yaw * 0.86, -1.0, 1.0), p = clamp(pitch * 0.88, -1.15, 0.8), nod = track(t, a.nod ?? [[0, 0]]);
    s.head = [p + nod, y, -0.55 * s.turn[2] + 0.07 * Math.sin(clock * 0.9) + track(t, a.tilt ?? [[0, 0]]) + 0.13 * s.asks * Math.sin((t - (a.ask ?? 0)) * 2.4)]; s.gaze = [clamp((yaw - y) * 1.6, -1, 1) + 0.05 * Math.sin(clock * 2.7), clamp(-(pitch - p) * 1.6, -0.8, 0.8)];
    const every = 3.7, k = (clock + 1.3) % every, blink = k < 0.08 ? smooth(k / 0.08) : k < 0.13 ? 1 : k < 0.3 ? 1 - smooth((k - 0.13) / 0.17) : 0, shut = track(t, a.shut ?? [[0, 0]]), wide = track(t, a.awake ?? [[0, 0]]); s.lid = clamp01(Math.max(0.1 - 0.1 * wide, blink * (1 - wide), shut)); s.low = clamp01(track(t, a.glad ?? [[0, 0.35]])); s.smile = track(t, a.smile ?? [[0, 0.85]]); s.open = track(t, a.open ?? [[0, 0]]); s.glee = track(t, a.glee ?? [[0, 0]]); s.powder = track(t, a.powder ?? [[0, 0]]);
    // She hums the song with a small mouth.
    let note = 0; for (const [n0, n1, much] of a.notes ?? []) note = Math.max(note, much * after(t, n0 - 0.05, 0.1) * (1 - after(t, n1 - 0.1, 0.12))); s.open = Math.max(s.open, 0.55 * note);
  }

  /* ------------------------------------------------------------- the acts -- */

  /** She sits on the hibiscus and breathes with her wings. */
  sitting(place = SEAT.hibiscus, yaw = -0.12) { return { path: [[0, ...place]], turn: [[0, 0.8, yaw, 0]], size: [[0, 1.0]], rate: [[0, 0.12]], wide: [[0, 0.5]], mid: [[0, 0.62]], free: [[0, 0]], sits: [[0, 1]] }; }
  do_wait() { return this.sitting(); }

  /** HELLO: a dry leaf on a twig; the sun finds it; it is she. She opens before us, bows, and sits down on the flower. */
  do_hello(step) {
    const N = this.sec(step.at.name), go = N - 0.85, sun = go - 1.35, lands = N + 4.0, [x, y, z] = TWIG, hero = HERO;
    return {
      path: [[0, x - 0.02, y - 0.5, z], [go, x - 0.02, y - 0.5, z], [go + 0.3, x - 0.44, y - 0.6, z + 0.1], [N - 0.05, ...hero], [N + 0.9, hero[0] + 0.06, hero[1] + 0.04, hero[2]], [N + 2.5, hero[0], hero[1] - 0.02, hero[2]], [N + 3.1, 0.12, 1.5, -1.85], [lands, ...SEAT.hibiscus], [99, ...SEAT.hibiscus]],
      turn: [[0, -0.33, 1.32, Math.PI], [go - 0.05, -0.33, 1.32, Math.PI], [go + 0.55, 0.1, 0.35, 0.12], [N, 0.16, 0, 0], [N + 1.45, 0.16, 0, 0], [N + 1.95, 0.72, 0, 0], [N + 2.25, 0.72, 0, 0], [N + 2.7, 0.2, 0.1, 0], [lands, 0.8, -0.12, 0]],
      size: [[0, 1.05], [go, 1.05], [N, 1.56], [N + 2.6, 1.56], [lands, 1.0]],
      rate: [[0, 0.04], [go - 0.6, 0.04], [go - 0.55, 2.2], [go - 0.25, 2.2], [go - 0.2, 0.1], [go, 2], [N, 1.4], [N + 0.3, 1], [N + 2.6, 1], [N + 3.0, 1.7], [lands - 0.25, 2.4], [lands + 0.3, 0.13]],
      wide: [[0, 0.015], [go - 0.6, 0.015], [go - 0.45, 0.34], [go - 0.2, 0.03], [go + 0.1, 0.7], [N - 0.1, 0.62], [N + 0.15, 0.3], [N + 1.0, 0.44], [N + 1.6, 0.3], [N + 2.6, 0.55], [N + 3.1, 0.85], [lands - 0.3, 0.55], [lands, 0.22], [lands + 1.0, 0.5]],
      tuck: [[0, 1], [go - 0.1, 1], [go + 0.4, 0]], mid: [[0, 1.68], [go - 0.55, 1.68], [go - 0.4, 1.3], [go - 0.2, 1.66], [go, 1.45], [N - 0.15, 0.1], [N + 0.6, 0.02], [N + 1.5, 0.1], [N + 2.0, 0.6], [N + 2.6, 0.22], [lands - 0.3, 0.3], [lands + 0.8, 0.62]],
      sweep: [[0, 0.46], [go, 0.46], [N, 0], [N + 1.6, 0], [N + 2.0, 0.22], [N + 2.6, 0.05], [lands, 0.12]], free: [[go, 0], [N, 0.6], [lands - 0.6, 0.8], [lands, 0]], sits: [[0, 1], [go, 1], [go + 0.3, 0], [lands - 0.12, 0], [lands + 0.2, 1]], legs: [[0, 0.3], [go, 0.3], [go + 0.4, 0], [lands - 0.5, 0], [lands - 0.05, 1]],
      leaf: [[N - 0.62, 1], [N - 0.05, 0]], sunny: [[0, 0.12], [sun, 0.12], [sun + 1.1, 1]], glitter: [[N - 0.5, 0], [N, 1], [N + 1.8, 0.25], [N + 3, 0.12]], crown: [[0, 0]], quiver: [[0, 0], [go - 0.6, 0], [go - 0.5, 1], [go, 0.3], [lands, 0.12]], fore: [[0, -2.1], [go, -2.1], [N, 0.1]], curl: [[0, -0.2], [go, -0.2], [go + 0.5, 0]],
      shut: [[0, 1], [go - 0.55, 1], [go - 0.35, 0.3], [N - 0.3, 0.3], [N, 0], [N + 1.9, 0], [N + 2.1, 0.8], [N + 2.35, 0.8], [N + 2.6, 0]], nod: [[N + 1.5, 0], [N + 2.0, 0.42], [N + 2.25, 0.42], [N + 2.7, 0]], smile: [[N - 0.3, 0.6], [N + 0.2, 1]], glad: [[N, 0.3], [N + 0.5, 0.7], [N + 4, 0.4]], awake: [[N - 0.2, 0], [N, 1], [N + 1.6, 1], [N + 1.9, 0]], calm: lands,
    };
  }

  /** QUEEN: at the first तितली she lifts off and climbs through the light; at the second she turns once, and the dew becomes her crown. */
  do_queen(step) {
    const w = step.lines[0].words, up = w[0][0], spin = w[2][0], crown = w[3][0], ask = w[3][1] + 0.3, M = ask + WAIT, ends = Math.max(M + 1.9, this.sec(step.yours) - 1.2), rest = SEAT.hibiscus, s = SEAT.hibiscus, hero = HERO;
    return {
      ask, path: [[0, ...s], [up - 0.12, ...s], [up + 0.16, s[0] - 0.02, s[1] - 0.05, s[2] + 0.03], [up + 0.6, 0.3, 1.42, -1.92], [up + 1.05, 0.1, 1.86, -1.84], [spin, ...hero.map((v, n) => v + [0.2, 0.06, 0][n])], [spin + 0.55, hero[0], 1.77, hero[2]], [w[3][1], ...hero], [M + 0.2, ...hero], [M + 0.9, 0.1, 1.74, -1.76], [M + 1.9, 0.06, 1.66, -1.74], [ends + 0.2, ...hero], [ends + 1.2, -0.14, 1.62, -1.86], [ends + 2.2, ...rest], [99, ...rest]],
      turn: [[0, 0.8, -0.12, 0], [up, 0.85, -0.12, 0], [up + 0.4, 0.05, -0.3, 0], [spin - 0.05, 0.12, 0, 0], [spin + 0.92, 0.12, TAU, 0], [M + 0.2, 0.14, TAU, 0], [M + 0.8, 0.5, TAU + 0.15, 0], [M + 1.3, 0.14, TAU, 0], [ends + 0.8, 0.1, TAU - 0.4, 0], [ends + 2.2, 0.8, TAU - 0.12, 0]],
      size: [[0, 1], [up, 1], [up + 0.9, 1.45], [spin + 0.5, 1.56], [ends, 1.56], [ends + 2.2, 1]], rate: [[0, 0.13], [up - 0.25, 0.13], [up - 0.1, 2], [spin - 0.2, 2], [spin + 0.2, 1.5], [w[3][1], 1], [ends, 1], [ends + 0.5, 1.6], [ends + 2.0, 2.3], [ends + 2.5, 0.12]],
      wide: [[0, 0.5], [up - 0.2, 0.2], [up, 0.95], [spin, 0.8], [spin + 0.3, 0.5], [w[3][1], 0.46], [ends, 0.5], [ends + 0.6, 0.85], [ends + 2.0, 0.4], [ends + 3.2, 0.5]], mid: [[0, 0.62], [up - 0.1, 1.1], [up + 0.2, 0.3], [spin, 0.2], [w[3][1], 0.08], [ends, 0.12], [ends + 0.6, 0.25], [ends + 2.6, 0.62]], sweep: [[0, 0.12], [up + 0.3, 0]], free: [[up, 0], [up + 0.6, 0.5], [ends + 1.4, 0.8], [ends + 2.2, 0]], sits: [[0, 1], [up, 1], [up + 0.18, 0], [ends + 2.1, 0], [ends + 2.4, 1]], legs: [[0, 1], [up + 0.05, 1], [up + 0.45, 0], [ends + 1.7, 0], [ends + 2.15, 1]],
      crown: [[crown - 0.05, 0], [crown + 0.42, 1]], glitter: [[up, 0.12], [spin, 0.5], [crown + 0.3, 1], [M, 0.3], [ends, 0.12]], glad: [[0, 0.4], [crown, 0.4], [crown + 0.4, 0.9], [ends, 0.6], [ends + 2, 0.35]], awake: [[up - 0.2, 0], [up, 1], [ends, 1], [ends + 0.5, 0]], nod: [[M + 0.3, 0], [M + 0.8, 0.3], [M + 1.3, 0]], shut: [[crown + 0.25, 0], [crown + 0.4, 0.8], [crown + 0.75, 0.8], [crown + 0.95, 0]], calm: ends + 2.4, notes: step.notes,
    };
  }

  /** CLEVER: his cupped hands close on nothing: she is behind him, and tickles his cheek; then she sits on the girl's still hand. And when he too is quiet, she comes to him. */
  do_clever(step) {
    const { trap, tap, lands, his, ask } = cleverTimes(step, this.sec(step.clip)), c = this.world.called(this.plan.steps.indexOf(step)), s = SEAT.hibiscus, stays = (p, n) => [p[0], p[1] + 0.005 * n, p[2]];
    return {
      // Out of his hands, up, round behind his head, over it, and from the free side to his cheek. She is always beside or before his face, never on it.
      path: [[0, ...s], [0.12, ...s], [trap - 0.34, -1.4, 1.3, -3.0], [trap - 0.08, ...CUP], [trap + 0.14, -1.5, 1.95, -3.2], [trap + 0.4, -1.8, 2.36, -4.0], [trap + 0.7, -2.5, 2.36, -4.4], [trap + 1.0, -2.2, 2.6, -4.0], [tap - 0.36, -1.62, 2.2, -3.0], [tap - 0.02, NOSE[0] + 0.7, NOSE[1] - 0.04, NOSE[2] + 0.2], [tap + 0.14, NOSE[0] + 0.62, NOSE[1] - 0.11, NOSE[2] + 0.13], [tap + 0.32, NOSE[0] + 1.12, NOSE[1] + 0.12, NOSE[2] + 0.16], [tap + 0.8, -0.7, 1.95, -3.0], [tap + 1.2, 0.3, 1.95, -2.9], [lands - 0.2, HAND[0] - 0.26, HAND[1] + 0.32, HAND[2] + 0.2], [lands, ...HAND], [his - 0.3, ...stays(HAND, 0)], [his + 0.02, 1.12, 1.36, -2.95], [his + 0.5, 0.7, 1.9, -3.0], [his + 1.2, -0.75, 1.75, -2.95], [his + 1.8, ...HIS_HAND], [c, ...HIS_HAND], [c + 0.25, -1.0, 1.34, -2.95], [c + 0.6, -0.55, 1.8, -2.95], [c + 1.1, 0.75, 1.98, -2.95], [c + 1.75, ...HAND], [99, ...HAND]],
      turn: [[0, 0.8, -0.12, 0], [0.4, 0.1, -0.5, 0], [trap, 0.05, -0.3, 0], [trap + 0.4, -0.1, -0.5, 0.3], [trap + 1.05, 0.3, -0.2, 0], [tap, 0.3, -0.7, 0], [tap + 0.25, 0.2, -0.6, 0], [tap + 0.6, 0.1, 0.4, 0], [lands, 0.8, 0.46, 0], [his - 0.3, 0.8, 0.46, 0], [his + 0.5, 0.1, -0.5, 0], [his + 1.8, 0.8, -0.46, 0], [c, 0.8, -0.46, 0], [c + 0.5, 0.1, 0.5, 0], [c + 1.75, 0.8, 0.46, 0]],
      size: [[0, 0.95], [0.5, 0.9], [lands, 1.08], [99, 1.08]], rate: [[0, 1], [0.1, 2], [tap - 0.1, 2.2], [tap + 0.1, 1.6], [lands - 0.2, 2.4], [lands + 0.35, 0.14], [his - 0.4, 0.14], [his - 0.2, 2], [his + 1.5, 2.2], [his + 2.1, 0.13], [c - 0.1, 0.13], [c + 0.1, 2], [c + 1.5, 2.2], [c + 2.1, 0.13]], wide: [[0, 0.5], [0.15, 0.9], [tap - 0.2, 0.75], [tap, 0.36], [tap + 0.25, 0.4], [tap + 0.5, 0.8], [lands - 0.25, 0.6], [lands, 0.2], [lands + 1.2, 0.4], [his - 0.4, 0.3], [his - 0.1, 0.9], [his + 1.5, 0.6], [his + 1.8, 0.2], [his + 2.1, 0.36], [c - 0.05, 0.3], [c + 0.2, 0.9], [c + 1.5, 0.6], [c + 1.75, 0.2], [c + 2.9, 0.4]],
      mid: [[0, 0.62], [0.2, 0.3], [tap - 0.25, 0.3], [tap - 0.02, 0.75], [tap + 0.25, 0.7], [tap + 0.5, 0.3], [lands - 0.2, 0.3], [lands + 0.5, 0.86], [his - 0.2, 0.86], [his, 0.3], [his + 1.6, 0.3], [his + 2.15, 0.88], [c, 0.88], [c + 0.2, 0.3], [c + 1.55, 0.3], [c + 2.2, 0.86]], free: [[0, 0], [0.5, 0.35], [lands - 0.2, 0.2], [lands, 0], [his, 0], [his + 0.6, 0.7], [his + 1.8, 0], [c, 0], [c + 0.6, 0.6], [c + 1.75, 0]], sits: [[0, 1], [0.12, 1], [0.3, 0], [lands - 0.05, 0], [lands + 0.2, 1], [his - 0.3, 1], [his - 0.1, 0], [his + 1.72, 0], [his + 2.0, 1], [c, 1], [c + 0.16, 0], [c + 1.67, 0], [c + 1.95, 1]], legs: [[0, 1], [0.4, 0], [tap - 0.2, 0], [tap, 0.7], [tap + 0.25, 0], [lands - 0.35, 0], [lands, 1], [his - 0.2, 1], [his + 0.2, 0], [his + 1.4, 0], [his + 1.8, 1], [c, 1], [c + 0.35, 0], [c + 1.35, 0], [c + 1.75, 1]],
      ask, looks: [[[-1.6, 1.4, -3.2], 0.2, trap, 0.6], [NOSE, trap + 0.5, tap + 0.3], [HAND, tap + 0.3, lands, 0.7], [[1.35, 1.7, -3.2], ask + WAIT, ask + WAIT + 1.2, 0.75], [[-1.5, 1.7, -3.2], his - 1.0, his - 0.1, 0.8], [[-1.9, 1.6, -3.2], his + 2.0, his + 2.9, 0.7], [[1.9, 1.6, -3.3], c + 2.0, c + 3.0, 0.7]], glad: [[0, 0.35], [trap + 0.4, 0.8], [tap + 0.4, 0.8], [lands + 0.6, 0.5], [his, 0.5]], tilt: [[ask + WAIT, 0], [ask + WAIT + 0.4, 0.2], [his - 0.9, 0.2], [his - 0.5, 0]], quiver: [[0, 0.12], [tap - 0.1, 1], [tap + 0.2, 0.3], [lands, 0.12]], fore: [[tap - 0.4, 0.1], [tap, 0.9], [tap + 0.3, 0.1]], calm: lands + 1.5, notes: step.notes, his,
    };
  }

  /** WINGS: she turns before us; one wing opens across the whole picture, the sun behind it, and its colours wake from the body to the rim. */
  do_wings(step) {
    const w = step.lines[0].words, open = w[0][0], word = w[1][0], ends = w[2][1], M = Math.max(ends + 0.7, step.sung + 0.1), ask = M + 0.6, all = ask + WAIT, clip = Math.max(all + 1.5, this.sec(step.yours) - 0.9), near = [-0.27, 1.46, -1.38], hero = HERO, rest = SEAT.hibiscus, wake = (word - open) / 3;
    return {
      ask, path: [[0, ...HAND], [0.08, ...HAND], [0.3, 0.8, 1.6, -2.4], [open + 0.05, ...near], [ends + 0.1, ...near], [M + 0.5, ...hero], [all, ...hero], [all + 0.7, hero[0] - 0.08, hero[1] + 0.07, hero[2]], [clip + 0.4, ...hero], [clip + 1.1, 0.16, 1.55, -1.86], [clip + 1.9, ...rest], [99, ...rest]],
      turn: [[0, 0.3, -0.1, 0], [open, 0.06, -0.5, 0.04], [ends, 0.06, -0.46, 0.04], [M + 0.5, 0.14, 0, 0], [all, 0.14, 0, 0], [all + 0.45, 0.14, -0.42, 0], [all + 1.1, 0.14, 0.42, 0], [clip + 0.4, 0.14, 0, 0], [clip + 1.9, 0.8, -0.12, 0]], size: [[0, 0.84], [open + 0.15, 1.92], [ends + 0.1, 1.92], [M + 0.5, 1.56], [clip + 0.4, 1.56], [clip + 1.9, 1]],
      rate: [[0, 2.2], [open, 1.6], [open + 0.3, 1], [ends, 1], [clip + 0.4, 1], [clip + 0.8, 1.7], [clip + 1.7, 2.3], [clip + 2.2, 0.13]], wide: [[0, 0.8], [open, 0.5], [ends, 0.3], [M + 0.5, 0.5], [clip + 0.8, 0.8], [clip + 1.8, 0.3], [clip + 2.8, 0.5]], mid: [[0, 0.3], [M, 0.12], [clip + 1.4, 0.3], [clip + 2.4, 0.62]],
      hold: [[0, 0, 1.3, 1.35], [open - 0.12, 0.6, 1.35, 1.35], [open, 1, 1.3, 1.3], [open + 0.62, 1, 0.95, 0.47], [ends, 1, 0.95, 0.44], [ends + 0.4, 0, 0.6, 0.4]], lit: [[[open - 0.25, 1], [open - 0.1, 0], [open + 0.2, 0], [open + 0.42, 1.5], [open + 0.9, 1]], [[open - 0.25, 1], [open - 0.1, 0], [open + 0.2 + wake, 0], [open + 0.42 + wake, 1.5], [open + 0.9 + wake, 1]], [[open - 0.25, 1], [open - 0.1, 0], [open + 0.2 + wake * 2, 0], [open + 0.42 + wake * 2, 1.6], [open + 0.9 + wake * 2, 1]]],
      through: [[word - 0.35, 0], [word + 0.25, 1], [ends + 0.1, 1], [ends + 0.6, 0]], glow: [[word - 0.3, 0], [word + 0.4, 1], [M + 0.2, 1], [M + 0.6, 0.3], [all, 0.3], [all + 0.4, 1.2], [clip, 1.2], [clip + 0.8, 0]], sweep: [[0, 0]], free: [[0, 0.3], [open, 0.12], [ends, 0.15], [M + 0.5, 0.6], [clip + 1.2, 0.7], [clip + 1.9, 0]], sits: [[0, 0], [clip + 1.85, 0], [clip + 2.15, 1]], legs: [[0, 0.4], [0.3, 0], [clip + 1.4, 0], [clip + 1.88, 1]], glitter: [[word - 0.1, 0.05], [word + 0.12, 1], [ends + 0.4, 0.35], [all, 0.3], [all + 0.4, 1], [clip, 0.3], [clip + 1, 0.12]], glad: [[0, 0.4], [word, 0.8], [ends, 0.6], [clip + 2, 0.35]], calm: clip + 2, notes: step.notes,
    };
  }
}
