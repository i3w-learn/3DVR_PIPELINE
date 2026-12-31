/**
 * What the little mouse does in each step of "The Lion and the Mouse" (vanraj.js), and how he runs: over the earth, up the lion's tail,
 * along his back, over the mane and down it like a slide. His way is laid over the lion as he lies there at that very moment.
 *
 * A STATE: p [x, y, z] in the clearing, f which way he looks, up what is up for him, pose (vanraj-mouse.js), size.
 */
import { AT, CAUGHT, EYE, blink, laughs, raised, talk } from './vanraj-acts.js';
import { FOLDED, FOUR, UP, WAVE } from './vanraj-mouse.js';
import { DOOR, ROCK, land } from './vanraj-place.js';
import { TAU, after, blend, clamp, clamp01, during, mix, smooth, track, way } from './vanraj-stuff.js';

const V = (...a) => new THREE.Vector3(...a), tmp = V();
/** How large he is: a little larger than life, so that he is always read. */
export const SIZE = 1.6;
/** Where he lands from the slide, on the rock before the sleeper. */
export const FOOT = [0.46, ROCK.top, -1.6];
/** Before his door; and in it, in the dark. */
const out = (d) => [DOOR.x + Math.sin(DOOR.turn) * d, land(DOOR.x, DOOR.z), DOOR.z + Math.cos(DOOR.turn) * d];
export const MAT = [out(0.24)[0], out(0.24)[1] + 0.035, out(0.24)[2]], HOME = [out(-0.42)[0], out(-0.42)[1] + 0.02, out(-0.42)[2]];
/** From one way of looking to another: round, the short way, never through nothing. */
export function aim(a, b, k, round = null) { const l = (v) => Math.hypot(...v) || 1, la = l(a), lb = l(b), ya = Math.atan2(a[0], a[2]), yb = Math.atan2(b[0], b[2]), pa = Math.asin(clamp(a[1] / la, -1, 1)), pb = Math.asin(clamp(b[1] / lb, -1, 1)), d0 = Math.atan2(Math.sin(yb - ya), Math.cos(yb - ya)), d = round === null ? d0 : round + Math.atan2(Math.sin(d0 - round), Math.cos(d0 - round)), y = ya + /* right behind him: always the same way round */ (round === null && d < -2.6 ? d + TAU : d) * k, p = mix(pa, pb, k); return [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)]; }
const front = [Math.sin(DOOR.turn), 0, Math.cos(DOOR.turn)], flat = (a, b) => { const x = b[0] - a[0], z = b[2] - a[2], l = Math.hypot(x, z) || 1; return [x / l, 0, z / l]; }, /* He stands like an animal, a little from the side: it is his head that turns to us. */ toUs = (p) => { const [x, , z] = flat(p, EYE), c = Math.cos(0.62), s = Math.sin(0.62); return [x * c - z * s, 0, x * s + z * c]; };

/** Running: all four legs, quick; `k`: how fast (0 stands). */
export function running(clock, k = 1) {
  const a = clock * 42, s = (o) => Math.sin(a + o), c = (o) => Math.max(0, Math.cos(a + o)), p = { ...FOUR }; p.al = [0.024, 0.012 + 0.018 * k * c(0), 0.075 + 0.032 * k * s(0)]; p.ar = [-0.024, 0.012 + 0.018 * k * c(0.9), 0.075 + 0.032 * k * s(0.9)]; p.hl = [0.036, 0.014 * k * c(3.0), -0.056 + 0.036 * k * s(3.0), 0.1]; p.hr = [-0.036, 0.014 * k * c(3.9), -0.056 + 0.036 * k * s(3.9), -0.1];
  p.hip = [0, 0.058 + 0.008 * k * s(1.2), -0.056]; p.chest = [0, 0.052 + 0.008 * k * s(3.6), 0.036]; p.head = [0, 0.086 + 0.006 * k * s(4.2), 0.1]; p.tail = FOUR.tail.map(([x, y, z], i) => [x + 0.012 * i * Math.sin(clock * 11 - i * 0.9), y + 0.006 * i * Math.sin(clock * 9 - i), z]); return p;
}
/** On the slide: he sits, both hands in the air. */
const WHEE = { ...UP, hip: [0, 0.05, -0.01], chest: [0, 0.125, -0.028], head: [0, 0.196, -0.03], turn: [-0.1, 0, 0], hl: [0.034, 0.02, 0.07, 0.2, -0.5], hr: [-0.034, 0.02, 0.07, -0.2, -0.5], al: [0.075, 0.225, 0.01], ar: [-0.075, 0.225, 0.01], il: [0, 0, -0.5], ir: [0, 0, 0.5] };
/** He holds his own tail before him, small with fear. */
export const AFRAID = { ...UP, hip: [0, 0.056, -0.012], chest: [0, 0.126, 0.004], head: [0, 0.19, 0.022], al: [0.014, 0.112, 0.062], ar: [-0.014, 0.098, 0.064], il: [0.9, 0, 0.5], ir: [0.9, 0, -0.5], tail: [[0.03, 0.014, -0.08], [0.09, 0.014, -0.05], [0.1, 0.03, 0.03], [0.05, 0.07, 0.072], [0.006, 0.105, 0.078], [-0.012, 0.15, 0.072], [-0.004, 0.182, 0.092]] };
const shake = (p, t, k) => { const d = 0.0022 * k * Math.sin(t * 61); return { ...p, chest: [p.chest[0] + d, p.chest[1], p.chest[2]], head: [p.head[0] - d * 1.3, p.head[1], p.head[2]] }; };
const lift = (p, y) => { const up = ([a, b, ...c]) => [a, b + y, ...c]; return { ...p, hip: up(p.hip), chest: up(p.chest), head: up(p.head), al: up(p.al), ar: up(p.ar) }; };
/** Small life while he stands: he breathes, sniffs, his ears turn. */
const alive = (p, clock) => ({ ...p, breath: Math.sin(clock * 5), tail: p.tail.map(([x, y, z], i) => [x + 0.004 * i * Math.sin(clock * 1.7 - i * 0.5), y + 0.003 * i * Math.sin(clock * 2.1 - i * 0.7), z]) });
/** His head looks at a place; the body stands as it does. */
function looks(s, to, k = 1, most = 0.6) { const f = s.f, a = Math.atan2(f[0], f[2]), dx = to[0] - s.p[0], dy = to[1] - (s.p[1] + 0.2 * s.size), dz = to[2] - s.p[2], b = Math.atan2(dx, dz), d = Math.atan2(Math.sin(b - a), Math.cos(b - a)), e = Math.atan2(dy, Math.hypot(dx, dz)), t = clamp(d, -most, most); s.pose = { ...s.pose, turn: [mix(s.pose.turn[0], -clamp(e, -0.5, 0.6) * 0.8, k), mix(s.pose.turn[1], t, k), s.pose.turn[2]], face: { ...s.pose.face, look: [clamp((d - t) / 0.4, -1, 1) * k, clamp(e * 0.8, -1, 1) * k] } }; return s; }

/** How he sits before the lion: turned to us, his head to him. */
const BEGS = [0.3, 0, 0.95];

export class Runner {
  constructor(lion, set) { this.lion = lion; this.set = set; }
  /** A place in the lion's own measure, or in his head's, as a place in the clearing. */
  of(on, x, y, z) { on.localToWorld(tmp.set(x, y, z)).sub(this.set.position); return tmp.toArray(); }
  tail(k) { this.lion.onTail(k, tmp); return this.of(this.lion.root, tmp.x, tmp.y + mix(0.062, 0.035, k), tmp.z); }
  back(k) { this.lion.onBack(k, tmp); return this.of(this.lion.root, tmp.x, tmp.y + 0.02, tmp.z); }
  mane(x, y, z) { return this.of(this.lion.headAt, x, y, z); }
  /** The lion's right palm, turned up: where the one who sits on it has his feet. */
  palm() { const [x, y, z, yaw = 0, pitch = 0, roll = 0] = this.lion.pose?.fr ?? [0, 0, 0], q = this.turn ??= new THREE.Quaternion(), e = this.euler ??= new THREE.Euler(), up = V(0, -0.066, 0.0).applyQuaternion(q.setFromEuler(e.set(pitch, yaw, roll, 'YXZ'))), on = V(0, 0, 0.02).applyQuaternion(q); return this.of(this.lion.root, x + up.x + on.x, y + up.y + on.y, z + up.z + on.z); }
  /** Up the tail, over the back, onto the mane: [second, place]. */
  climb(a, b, stop = null) {
    const list = [this.tail(0.94), this.tail(0.6), this.tail(0.28), this.tail(0.05), this.back(0.93), this.back(0.78), this.back(0.6), this.back(0.45), this.mane(0.12, 1.0, -0.9), this.mane(0.12, 1.36, -0.38), this.mane(0.3, 1.32, 0.12)], far = [0]; for (let i = 1; i < list.length; i += 1) far.push(far[i - 1] + Math.hypot(...list[i].map((v, n) => v - list[i - 1][n]))); const all = far.at(-1), half = stop ? far[stop[0]] / all : 1, at = (k) => (stop ? (k <= half ? mix(a, stop[1], k / half) : mix(stop[2], b, (k - half) / (1 - half))) : mix(a, b, k)), keys = list.map((p, i) => [at(far[i] / all), ...p]);
    if (stop) keys.splice(stop[0] + 1, 0, [stop[2], ...list[stop[0]]]); return keys;
  }
  /** Down the side of the mane, from the crown to the rock before him. */
  slide(a, b) { const list = [this.mane(0.3, 1.32, 0.12), this.mane(0.66, 1.2, 0.42), this.mane(1.02, 0.78, 0.6), this.mane(1.2, 0.22, 0.72), this.mane(1.22, -0.38, 0.84)]; return [...list.map((p, i) => [mix(a, b, (i / 5) ** 0.75), ...p]), [b, ...FOOT]]; }
  /** The state of one who goes along `keys`: he looks where he goes. */
  along(keys, t, clock, seat = 0) {
    const p = way(t, keys); let v = 0, f = null, all = 0; /* where he looks is where he goes, over a moment of a tenth of a second: he bends round a corner, he does not flip */ for (const [o, w] of [[-0.09, 0.5], [-0.05, 0.8], [0, 1], [0.05, 1], [0.1, 0.7]]) { const a = way(t + o - 0.025, keys), b = way(t + o + 0.025, keys), e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...e) / 0.05; if (o === 0) v = l; if (l < 0.02) continue; all += w; f = f ? aim(f, e, w / all) : e.map((q) => q / (l * 0.05)); } const k = clamp01(v / 0.5); return { p, f: f ?? [0, 0, 1], moves: Boolean(f), up: [0, 1, 0], pose: seat ? WHEE : running(clock, k), size: SIZE, v };
  }

  /** The seconds at which he goes over from one doing into another, in each step. */
  marks(act, T) {
    if (act === 'hello') return [this.byeAt(T)]; if (act === 'play') { const P = this.playTimes(T); return [T.out - 0.12, P.leaves, P.tip, P.top, P.foot, P.again, P.tip2, P.top2, P.foot2, P.foot2 + 0.9]; } if (act === 'angry') return this.angryTimes(T); if (act === 'laugh') return [T.go + 1.3, T.go + 2.8]; return [];
  }
  /** What he does at second `t`: for a fifth of a second a new doing is mixed out of where the last one left him. */
  at(act, t, T, clock) {
    const of = (s) => (this[act] ?? this.calm).call(this, s, T, clock + s - t), now = of(t), m = this.marks(act, T).filter((q) => q <= t).at(-1); if (m === undefined || t - m > 0.24) return now;
    const was = of(m - 0.002), k = smooth((t - m) / 0.24), s = blend({ ...was, pose: { ...was.pose, face: now.pose.face } }, now, k); const then = of(m + 0.12).f, turn = Math.atan2(then[0], then[2]) - Math.atan2(was.f[0], was.f[2]); s.f = aim(was.f, now.f, k, Math.atan2(Math.sin(turn), Math.cos(turn))); return s;
  }
  /** When he goes home at the end of the greeting: in time to be in his hole before the next step. */
  byeAt(T) { return Math.min(T.end + 1.6, T.length - 2.4); }
  angryTimes(T) { const runs = Math.max(T.woke + 1.35, Math.min(T.angry + 0.25, T.caught - 0.95)); return [runs, Math.min(T.caught - 0.4, runs + 0.6)]; }

  hello(t, T, clock) {
    // He peeps out of the mane between the ears, only his face and his ears; then he climbs out of it.
    const { lion } = this, peep = after(t, 0.05, 0.35), up = after(t, T.story - 0.45, 0.5), bye = this.byeAt(T), wave = during(t, T.mouse - 0.25, T.mouse + 2.3, 0.25), p = this.mane(-0.02, mix(mix(0.3, 0.42, peep) + 0.025 * Math.sin(t * 5), 1.12, up), 0.36), yaw = lion.root.rotation.y + lion.headAt.rotation.y; let s = { p, f: [Math.sin(yaw), 0, Math.cos(yaw)], up: [0, 1, 0], pose: alive(UP, clock), size: SIZE };
    if (t < bye - 0.4) { const hop = Math.max(0, Math.sin((t - T.mouse) * 9)) * wave; s.p = [p[0], p[1] + 0.05 * hop, p[2]]; s.pose = blend(s.pose, { ...WAVE, tail: s.pose.tail }, wave); s.pose.al = [s.pose.al[0] + 0.016 * wave * Math.sin(t * 15), s.pose.al[1], s.pose.al[2]]; s.pose.il = [s.pose.il[0], 0, s.pose.il[2] - 0.35 * wave * Math.sin(t * 15)]; s.pose.face = { open: 1, joy: 1, brow: [0.4, 0.3], jaw: 0.5 * wave, ear: [0.1 * Math.sin(clock * 2.2), mix(0.7, 0, up)], sniff: 1 - wave }; if (wave > 0.5 && t > T.mouse + 0.35 && t < T.mouse + 1.4) s.pose.face.open = 0; else s.pose.face.open = 1 - blink(clock, 0.6); looks(s, EYE, 1); /* he looks to one side and to the other before he dares */ s.pose.turn[1] += 0.4 * Math.sin((t - 0.3) * 4.2) * during(t, 0.3, T.story - 0.3, 0.25); return s; }
    // Home: over the back, down the tail, into his door.
    const list = this.climb(0, 1).reverse(), end = bye + 1.75, keys = [[bye, ...p], ...list.slice(1).map(([k, ...q]) => [mix(bye, end - 0.62, 1 - k), ...q]), [end - 0.38, MAT[0] + 0.3, land(2, -2.6) + 0.02, MAT[2] + 0.34], [end - 0.1, ...MAT], [end + 0.2, ...HOME]]; const r = this.along(keys, t, clock); if (t < bye) return { ...s, pose: blend(s.pose, running(clock, 0), after(t, bye - 0.3, 0.3)), f: aim(s.f, flat(p, list[1].slice(1)), after(t, bye - 0.3, 0.3)) }; if (!r.moves) r.f = front.map((v) => -v); r.pose.face = { open: 1 }; return r;
  }
  /** On the slide he sits, leans back and looks out to us. */
  whee(keys, t, clock) { const p = way(t, keys), h = this.mane(0, 0, 0), x = p[0] - h[0], z = p[2] - h[2], l = Math.hypot(x, z) || 1, k = clamp01((t - keys[0][0]) / 0.2), s = { p, f: [(x / l) * 0.8, -0.55 * k, (z / l) * 0.8 + 0.25], up: [0, 1, 0], pose: { ...WHEE, tail: WHEE.tail.map(([a, b, c], i) => [a, b + 0.02 * i, c - 0.02 * i]), face: { open: 1, jaw: 0.8, brow: [0.6, 0.5], ear: [0, 0.75] } }, size: SIZE, moves: true }; s.pose.al = [WHEE.al[0], WHEE.al[1] + 0.01 * Math.sin(clock * 30), WHEE.al[2]]; return s; }

  /** He has nothing to do but sleep in his hole; when his door is touched he looks out. */
  sleep(t, T, clock) { return { p: HOME, f: front, up: [0, 1, 0], pose: { ...alive(FOUR, clock), face: { open: 0 } }, size: SIZE }; }

  /** The seconds of his game on the lion, twice. */
  playTimes(T) { const tip = T.up - 0.06, leaves = Math.max(T.out + 0.75, tip - 0.62), top = Math.max(T.down - 0.12, tip + 0.75), foot = top + 1.0, again = foot + 0.6, tip2 = again + 0.95, top2 = tip2 + 2.1, foot2 = top2 + 1.0; return { leaves, tip, top, foot, again, tip2, top2, foot2 }; }
  play(t, T, clock) {
    const P = this.playTimes(T), stand = (p, f, pose, more = {}) => ({ p, f, up: [0, 1, 0], pose: { ...alive(pose, clock), face: { open: 1 - blink(clock, 0.6), brow: [0.35, 0.3], ...more } }, size: SIZE });
    if (t < T.out - 0.12) { const k = after(t, T.mouse - 0.6, 0.45), s = stand(HOME.map((v, n) => mix(v, out(0.16)[n] + (n === 1 ? 0.01 : 0), k)), front, FOUR, { sniff: 1, ear: [0.3 * Math.sin(clock * 5), 0] }); return looks(s, EYE, k); }
    if (t < P.leaves) { const k = clamp01((t - T.out + 0.12) / 0.32), a = out(0.16), s = stand(a.map((v, n) => mix(v, MAT[n], smooth(k)) + (n === 1 ? 0.07 * Math.sin(Math.PI * k) : 0)), front, blend(FOUR, UP, after(t, T.out, 0.3)), { sniff: 1 }); return looks(s, EYE, 1 - after(t, P.leaves - 0.2, 0.2)); }
    const first = this.tail(0.94); if (t < P.tip) return this.along([[P.leaves, ...MAT], [mix(P.leaves, P.tip, 0.5), mix(MAT[0], first[0], 0.55) + 0.12, land(2, -2.7) + 0.03, mix(MAT[2], first[2], 0.5)], [P.tip, ...first]], t, clock);
    if (t < P.top) return this.along(this.climb(P.tip, P.top), t, clock);
    if (t < P.foot) return this.whee(this.slide(P.top + 0.05, P.foot), t, clock);
    const giggle = (from) => { const s = stand([FOOT[0], FOOT[1] + 0.03 * Math.abs(Math.sin((t - from) * 9)) * during(t, from, from + 0.7, 0.1), FOOT[2]], toUs(FOOT), { ...UP, al: [0.012, 0.172, 0.062], ar: [-0.012, 0.168, 0.066], il: [0.2, 0, 0.5], ir: [0.2, 0, -0.5] }, { open: 0, joy: 1, jaw: 0.4 }); return looks(s, EYE, 1); };
    if (t < P.again) return giggle(P.foot); if (t < P.tip2) return this.along([[P.again, ...FOOT], [P.again + 0.32, 0.95, ROCK.top, -1.62], [P.again + 0.66, 1.52, ROCK.top, -1.86], [P.tip2, ...first]], t, clock);
    // Once more, and this time he shows off: on the middle of the back he stands on one leg.
    if (t < P.top2) { const a = P.tip2, h0 = a + 0.72, h1 = a + 1.42, s = this.along(this.climb(a, P.top2, [6, h0, h1]), t, clock), k = during(t, h0, h1, 0.14); if (k > 0) { const w = Math.sin(t * 7); s.pose = { ...blend(s.pose, { ...UP, hl: [0.03, 0.055, 0.03, 0.3], al: [0.082, 0.16 + 0.02 * w, 0], ar: [-0.082, 0.16 - 0.02 * w, 0], il: [0, 0, -1.2], ir: [0, 0, 1.2], turn: [0, 0, 0.12 * w] }, k), face: { open: 1, jaw: 0.5 * k, brow: [0.5, 0.5] } }; s.f = aim(s.f, toUs(s.p), k); s.up = [0.12 * w * k, 1, 0]; if (k > 0.6) looks(s, EYE, k); } return s; }
    if (t < P.foot2) return this.whee(this.slide(P.top2 + 0.05, P.foot2), t, clock); if (t < P.foot2 + 0.9) return giggle(P.foot2);
    return looks(stand(FOOT, toUs(FOOT), UP, { ear: [0.2 * Math.sin(clock * 2), 0], sniff: 0.5 }), EYE, 1);
  }
  angry(t, T, clock) {
    const w = T.woke, hit = T.caught, [runs, there] = this.angryTimes(T), fear = after(t, w - 0.05, 0.25), lion = this.mane(0, 0.2, 0.9), s = { p: [...FOOT], f: toUs(FOOT), up: [0, 1, 0], pose: alive(UP, clock), size: SIZE };
    if (t < runs) { const leap = clamp01((t - w) / 0.3); s.p[1] += 0.09 * Math.sin(Math.PI * leap); s.f = aim(s.f, [-0.5, 0, 0.86], fear); s.pose = shake(blend(s.pose, AFRAID, fear), t, fear * (1 - after(t, runs - 0.2, 0.2))); s.pose.face = { open: 1 + 0.6 * fear, brow: [0.2 + 0.8 * fear, 0.2 - 0.4 * fear], ear: [0, 0.6 * fear], sniff: 1 - fear, jaw: 0.35 * during(t, w, w + 0.5, 0.1) }; const back = blend(EYE, lion, fear); return looks(s, back, 1); }
    if (t < there) return this.along([[runs, ...FOOT], [mix(runs, there, 0.5), mix(FOOT[0], CAUGHT[0], 0.5), ROCK.top, -1.55], [there, ...CAUGHT]], t, clock);
    // The shadow of the paw: he stops, looks up, and makes himself small.
    const k = after(t, there, 0.16), squash = Math.exp(-Math.max(0, t - hit) * 7) * (t > hit ? 1 : 0); s.p = [...CAUGHT]; s.f = aim([-1, 0, 0.1], BEGS, k); const high = raised('angry', t, T); if (high > 0) s.p = blend(CAUGHT, this.palm(), high); /* the hand carries him up, and he begins to beg */ const tall = after(t, hit + 0.75, 0.5); s.pose = shake(blend(blend(running(clock, 0), AFRAID, k), FOLDED, tall), t, 1); s.pose.head = [s.pose.head[0], s.pose.head[1] - 0.03 * squash, s.pose.head[2]]; s.pose.face = { open: mix(1.6, 1.25, tall), wet: tall, brow: [0.55, -0.15], ear: [0, mix(0.8, 0.4, tall)], jaw: 0.4 * during(t, hit - 0.1, hit + 0.4, 0.1) }; return looks(s, blend(lion, EYE, during(t, hit + 1.4, hit + 2.3, 0.3)), k, 0.42);
  }
  please(t, T, clock) {
    const lion = this.mane(0.3, 0.25, 0.9), day = during(t, T.one - 0.1, T.end + 0.5, 0.35), help = during(t, T.help - 0.15, T.end + 0.3, 0.25), end = after(t, T.end + 0.3, 0.5), s = { p: this.palm(), f: BEGS, up: [0, 1, 0], pose: alive(FOLDED, clock), size: SIZE }, nod = 0.16 * Math.sin((t - T.please) * 7) * during(t, T.please, T.pleaseEnd, 0.2), says = Math.max(talk(t, T.please, T.pleaseEnd, 1.2), talk(t, T.one, T.end, 1.2));
    // One day I will help you: a hand on his heart, then he shows how strong he is.
    s.pose = blend(s.pose, { ...FOLDED, al: [0.012, 0.15, 0.05], il: [0.4, 0, 1.0], ar: [-0.06, 0.2 + 0.012 * Math.sin(t * 9), 0.045], ir: [0.1, 0, 0.15], tail: s.pose.tail }, day); s.pose = blend(s.pose, { ...s.pose, al: [0.068, 0.205, 0.02], il: [0, 0, 0.5], ar: [-0.068, 0.205, 0.02], ir: [0, 0, -0.5], chest: [0, 0.147, 0.004] }, help); s.pose = blend(s.pose, { ...FOLDED, tail: s.pose.tail }, end); s.p[1] += 0.012 * help * Math.abs(Math.sin(t * 9));
    s.pose.face = { wet: 1 - 0.6 * day, open: (1.2 - 0.15 * day) * (1 - blink(clock, 0.9)), brow: [mix(0.55, 0.5, day), mix(-0.15, 0.4, day)], ear: [0.1, mix(0.45, 0, day)], jaw: says }; looks(s, blend(lion, EYE, Math.max(end, 0.75 * during(t, T.one + 0.2, T.one + 1.1, 0.25))), 1, 0.42); s.pose.turn[0] += nod; return s;
  }
  laugh(t, T, clock) {
    const l0 = T.laughed - 0.12, [loud, soft, ha] = laughs(t, T), quake = Math.max(loud, 0.4 * soft), steps = T.go - 0.05, bow = during(t, steps + 0.3, steps + 1.15, 0.28), runs = steps + 1.35, mat = runs + 1.5, bye = during(t, mat + 0.1, mat + 1.35, 0.2), lion = this.mane(0.2, 0.2, 0.9), OUT = [CAUGHT[0] + 0.08, ROCK.top, CAUGHT[2] + 0.2], free = after(t, steps + 0.05, 0.38), s = { p: blend(this.palm(), OUT, free), f: aim(BEGS, [0.4, 0, 0.92], free), up: [0, 1, 0], pose: alive(FOLDED, clock), size: SIZE };
    if (t < runs) { /* the hand he sits on laughs too */ const hop = ha * quake; s.p[1] += 0.05 * hop + 0.09 * Math.sin(Math.PI * clamp01((t - steps) / 0.35)); s.pose = blend(s.pose, { ...AFRAID, tail: FOLDED.tail }, 0.8 * quake); s.pose = blend(s.pose, { ...FOLDED, chest: [0, 0.128, 0.036], head: [0, 0.17, 0.082], al: [0.0065, 0.125, 0.1], ar: [-0.0065, 0.125, 0.1], tail: s.pose.tail }, bow); s.pose.face = { open: mix(1.1, 1, free) * (1 - blink(clock, 0.9)), joy: bow, brow: [0.6, 0.3 * free - 0.1], ear: [0.1, 0.5 * quake], jaw: 0.3 * quake + 0.35 * free * (1 - bow) }; if (bow > 0.5) s.pose.face.open = 0; looks(s, blend(lion, EYE, during(t, T.how + 0.2, T.how + 1.1, 0.25)), 1); s.pose.turn[0] += 0.5 * bow; return s; }
    if (t < mat) return this.along([[runs, ...OUT], [runs + 0.3, 0.22, ROCK.top, -1.52], [runs + 0.62, 1.0, ROCK.top, -1.6], [runs + 0.95, 1.62, ROCK.top, -2.05], [runs + 1.2, 1.98, land(2, -2.6) + 0.02, -2.68], [mat, ...MAT]], t, clock);
    const turn = after(t, mat, 0.25), home = after(t, mat + 1.45, 0.45); s.p = blend(MAT, out(0.03), home); s.f = aim(front.map((v) => -v), front, turn); s.size = SIZE; s.pose = alive(blend(running(clock, 0), UP, turn), clock); s.pose = blend(s.pose, { ...WAVE, tail: s.pose.tail }, bye); s.pose.al = [s.pose.al[0] + 0.016 * bye * Math.sin(t * 15), s.pose.al[1], s.pose.al[2]]; s.pose.face = { open: 1 - blink(clock), joy: 0, jaw: 0.5 * bye, brow: [0.4, 0.4] }; return turn > 0.5 ? looks(s, EYE, 1) : s;
  }
  calm(t, T, clock) { const s = { p: FOOT, f: toUs(FOOT), up: [0, 1, 0], pose: { ...alive(UP, clock), face: { open: 1 - blink(clock, 0.6), brow: [0.3, 0.3] } }, size: SIZE }; return looks(s, EYE, 1); }
}
/** From one state into the other; what is far apart he leaps, in a bow. */
export function leap(a, b, k) {
  const e = smooth(k), far = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]), s = { ...blend(a, b, e), f: aim(a.f, b.f, e) }, arc = far > 0.25 ? Math.min(0.5, far * 0.3) * 4 * k * (1 - k) : 0; s.p[1] += arc; s.up = b.up; if (far > 0.25) { const j = Math.sin(Math.PI * k); s.pose = { ...blend(s.pose, { ...running(0, 1), face: s.pose.face }, j) }; s.f = aim(s.f, flat(a.p, b.p), 0.8 * j); } return s;
}
export { TAU, track, UP, lift };
