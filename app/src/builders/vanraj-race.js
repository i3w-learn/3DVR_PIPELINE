/**
 * What the little mouse does in the second half of "The Lion and the Mouse" (vanraj.js): he hears the roar from far, comes running, gnaws three ropes
 * through, is thanked, rides on the mane through the evening. It adds these acts to the Runner of vanraj-run.js.
 */
import { EYE, blink, talk } from './vanraj-acts.js';
import { NOSE, evening, leaving, race, roars } from './vanraj-end.js';
import { FOLDED, FOUR, UP, WAVE } from './vanraj-mouse.js';
import { CORDS } from './vanraj-net.js';
import { DOOR, ROCK } from './vanraj-place.js';
import { HOME, MAT, Runner, SIZE, aim, running } from './vanraj-run.js';
import { after, blend, clamp, clamp01, during, mix, smooth, way } from './vanraj-stuff.js';

const FRONT = [Math.sin(DOOR.turn), 0, Math.cos(DOOR.turn)], alive = (p, clock) => ({ ...p, breath: Math.sin(clock * 5), tail: p.tail.map(([x, y, z], i) => [x + 0.004 * i * Math.sin(clock * 1.7 - i * 0.5), y + 0.003 * i * Math.sin(clock * 2.1 - i * 0.7), z]) });
/** His head looks at a place; the body stands as it does. */
function looks(s, to, k = 1, most = 0.6) { const f = s.f, a = Math.atan2(f[0], f[2]), dx = to[0] - s.p[0], dy = to[1] - (s.p[1] + 0.2 * s.size), dz = to[2] - s.p[2], b = Math.atan2(dx, dz), d = Math.atan2(Math.sin(b - a), Math.cos(b - a)), e = Math.atan2(dy, Math.hypot(dx, dz)), t = clamp(d, -most, most); s.pose = { ...s.pose, turn: [mix(s.pose.turn[0], -clamp(e, -0.5, 0.6) * 0.8, k), mix(s.pose.turn[1], t, k), s.pose.turn[2]], face: { ...s.pose.face, look: [clamp((d - t) / 0.4, -1, 1) * k, clamp(e * 0.8, -1, 1) * k] } }; return s; }
/** Both hands behind his ears, so that he hears better. */
const HARKS = { ...UP, al: [0.07, 0.2, 0.012], ar: [-0.026, 0.13, 0.056], il: [0, 0, 0.6], ir: [0.5, 0, -0.3] };
/** At the rope: up on his toes, both hands on it, his teeth in it. */
const GNAWS = { ...UP, hip: [0, 0.064, 0.0], chest: [0, 0.14, 0.022], head: [0, 0.206, 0.05], al: [0.016, 0.15, 0.1], ar: [-0.016, 0.128, 0.1], il: [0.9, 0, 0.2], ir: [0.9, 0, -0.2] };
/** Strong: both fists up. */
const STRONG = { ...UP, al: [0.07, 0.205, 0.02], ar: [-0.07, 0.205, 0.02], il: [0, 0, 0.5], ir: [0, 0, -0.5], chest: [0, 0.147, 0.004] }, HUGS = { ...UP, al: [0.06, 0.17, 0.09], ar: [-0.06, 0.17, 0.09], il: [1.0, 0, 0.3], ir: [1.0, 0, -0.3], chest: [0, 0.14, 0.02], head: [0, 0.205, 0.04] }, CHEERS = { ...UP, al: [0.06, 0.235, 0.01], ar: [-0.06, 0.235, 0.01], il: [0, 0, -0.3], ir: [0, 0, 0.3] };
/** Asleep in the mane: rolled up, his tail round him. */
const ROLLED = { ...FOUR, hip: [0, 0.05, -0.04], chest: [0, 0.046, 0.03], head: [0.02, 0.066, 0.082], turn: [0.1, 0.62, 0.12], tail: [[0.03, 0.03, -0.11], [0.09, 0.02, -0.1], [0.12, 0.02, -0.03], [0.11, 0.022, 0.05], [0.07, 0.024, 0.11], [0.03, 0.026, 0.13], [0, 0.03, 0.135]] };
const TO_US = [0.3, 0, 0.95], LEFT = [-0.88, ROCK.top, -1.5];

/** Where he stands at each cord, his teeth at the place where it is bitten. */
const AT_CORD = CORDS.map(({ bite }) => { const f = [0.9, 0, 0.36], l = Math.hypot(...f), d = 0.135 * SIZE; return { p: [bite[0] - (f[0] / l) * d, ROCK.top, bite[2] - (f[2] / l) * d], f }; });
/** When he begins to gnaw, if nobody asks for it sooner. */
export const begins = (T) => Math.max(T.teeth + 0.75, T.snip1 - 1.35);
/** When he goes to the ropes; a cord touched while he still thinks sends him sooner, never before the touch. */
const start = (T, cuts) => Math.min(begins(T), cuts?.[0]?.[2] ?? 99);
/** Which rope he is at in second `t`, and how far it is bitten through. `cuts`: [[cord, second], ...] in their order. */
export function gnawing(t, T, cuts) { const go = start(T, cuts); let from = go, i = 0; while (i < cuts.length - 1 && t > cuts[i][1] + 0.12) { from = cuts[i][1] + 0.12; i += 1; } const [n, at] = cuts[i], was = i ? cuts[i - 1][0] : n, moves = i ? clamp01((t - from) / Math.min(0.22, (at - from) * 0.45)) : 1, bites = clamp01((t - Math.max(from + (i ? Math.min(0.2, (at - from) * 0.4) : 0), go)) / Math.max(0.1, at - Math.max(from + (i ? Math.min(0.2, (at - from) * 0.4) : 0), go))); return { n, was, moves, bites: t > at ? 0 : bites, done: t > cuts.at(-1)[1], last: i, from }; }

const marks = Runner.prototype.marks, more = {
  marks(act, T) { if (act === 'help') { const r = race(T); return [T.ran - 0.05, r.at(-1)[0]]; } if (act === 'snip') return [start(T, this.cuts) - 0.3]; if (act === 'friends') { const E = evening(T); return [E.rise - 0.75, E.rise + 0.1]; } if (act === 'free') return [leaving(T) + 0.3]; return marks.call(this, act, T); },
  /** He sleeps at home, and knows of nothing. */
  net(t, T, clock) { return { p: HOME, f: FRONT, up: [0, 1, 0], pose: { ...alive(FOUR, clock), face: { open: 0 } }, size: SIZE }; },
  roar(t, T, clock) {
    // Far away a small door: he peeps out at the first roar; the second is a wind that lays his ears and whiskers flat.
    const [, roar] = roars(t, T), out = after(t, T.roar1 + 0.35, 0.4), all = after(t, T.roar2 + 1.2, 0.5), wind = roar * after(t, T.roar2 - 0.2, 0.2), s = { p: blend(HOME, MAT, 0.55 * out + 0.45 * all), f: FRONT, up: [0, 1, 0], pose: alive(blend(FOUR, blend(UP, HARKS, during(t, T.roar2 + 1.9, T.roar2 + 3.9, 0.3)), all), clock), size: SIZE }; s.pose.face = { open: (1 + 0.35 * out) * (1 - blink(clock, 0.9)), brow: [0.7, 0.4], ear: [0.25 * Math.sin(t * 6) * (1 - wind), 0.95 * wind], sniff: 1 - wind }; s.pose.turn = [s.pose.turn[0] - 0.15 * wind, 0.05 * wind * Math.sin(t * 40), 0]; s.p = [s.p[0] - FRONT[0] * 0.06 * wind, s.p[1], s.p[2] - FRONT[2] * 0.06 * wind]; if (wind > 0.5) s.pose.face.open = 0.75; return looks(s, blend(this.mane(0, 0, 0.8), EYE, during(t, T.roar2 + 2.6, T.roar2 + 3.8, 0.3)), out * (1 - wind), 0.6);
  },
  help(t, T, clock) {
    const keys = race(T), runs = keys[0][0], there = keys.at(-1)[0];
    if (t < runs) { const hear = after(t, T.heard - 0.35, 0.3), s = { p: [...MAT], f: FRONT, up: [0, 1, 0], pose: alive(blend(UP, HARKS, hear), clock), size: SIZE }; s.pose.face = { open: 1 + 0.25 * hear, brow: [0.8 * hear + 0.2, 0.5], /* his ears turn, one after the other */ ear: [0.5 * hear * Math.sin((t - T.heard) * 5.5), 0], sniff: 0.4, jaw: 0.35 * during(t, runs - 0.4, runs + 0.2, 0.15) }; const crouch = during(t, runs - 0.22, runs + 0.1, 0.12); s.pose.chest = [0, s.pose.chest[1] - 0.03 * crouch, 0.02 * crouch]; return looks(s, blend(EYE, this.mane(0, 0, 0.8), hear), 1, 0.6); }
    if (t < there) return this.along(keys, t, clock);
    // Before the big nose: "I will help you!" A hand on his heart, then he shows how strong he is.
    const says = during(t, T.help - 0.1, T.end + 0.35, 0.25), strong = during(t, mix(T.help, T.end, 0.45), T.end + 0.9, 0.22), us = after(t, T.end + 0.5, 0.5), s = { p: [...NOSE], f: [0.62, 0, -0.1], up: [0, 1, 0], pose: alive(UP, clock), size: SIZE }; s.f = aim(s.f, TO_US, 0.78 + 0.22 * us); s.pose = blend(s.pose, { ...UP, al: [0.012, 0.15, 0.056], il: [0.4, 0, 1.0], tail: s.pose.tail }, says); s.pose = blend(s.pose, { ...STRONG, tail: s.pose.tail }, strong); s.p[1] += 0.03 * strong * Math.abs(Math.sin((t - T.help) * 9)); s.pose.face = { open: 1.08 * (1 - blink(clock, 0.7)), brow: [0.55, 0.45], jaw: talk(t, T.help, T.end, 1.2), ear: [0.1, 0], sniff: 0 }; return looks(s, blend(this.mane(0, 0.1, 0.9), EYE, us), 1, 0.6);
  },
  snip(t, T, clock, cuts = this.cuts ?? [[0, T.snip1], [1, T.snip2], [2, T.snip3]]) {
    const go = start(T, cuts), hole = after(t, T.hole - 0.1, 0.3), us = after(t, T.end + 0.2, 0.5), G = gnawing(t, T, cuts), a = AT_CORD[G.was], b = AT_CORD[G.n], m = smooth(G.moves), p = blend(a.p, b.p, m), shows = during(t, T.teeth - 0.35, go - 0.2, 0.25);
    // First he looks along the ropes, thinks with a finger on his chin, and shows his two sharp teeth.
    let s = { p: [...NOSE], f: TO_US, up: [0, 1, 0], pose: alive(UP, clock), size: SIZE }; if (t < go - 0.3) { s.pose = blend({ ...UP, al: [0.008, 0.165, 0.07], il: [0.4, 0, 0.2], tail: s.pose.tail }, { ...UP, al: [0.045, 0.185, 0.05], il: [0.2, 0, 0.9], tail: s.pose.tail }, shows); s.pose.face = { open: 1.1 * (1 - blink(clock, 1.3)), brow: [0.2 + 0.4 * shows, 0.7], jaw: 0.75 * shows, ear: [0.15, 0], sniff: 0.5 }; return looks(s, blend(CORDS[1].bite, EYE, shows), 1, 0.6); }
    const reach = after(t, go - 0.3, 0.3); s.p = blend(NOSE, p, reach); s.p[1] += 0.05 * Math.sin(Math.PI * (G.last ? G.moves : reach)); s.f = aim(TO_US, b.f, reach); const at = G.bites > 0.001 && G.bites < 1 ? 1 : 0, last = cuts.filter(([, c]) => c < t).at(-1)?.[1], spring = last === undefined ? 0 : during(t, last - 0.01, last + 0.3, 0.07);
    s.pose = alive(blend({ ...UP, tail: UP.tail }, GNAWS, reach * (1 - spring * 0.7)), clock); const saw = Math.sin(t * 38); s.pose.head = [s.pose.head[0], s.pose.head[1] + 0.004 * saw * at, s.pose.head[2] + 0.003 * saw * at]; s.pose.turn = [0.1 + 0.06 * saw * at - 0.3 * spring, 0.18 * Math.sin(t * 9) * at, 0.22 * at]; s.pose.face = { open: 1.05, brow: [0.1, 0.2], jaw: at ? 0.35 + 0.4 * (0.5 + 0.5 * saw) : 0.55 * spring, ear: [0.1, 0.25 * at], sniff: at, look: [0.2, 0] }; if (spring > 0.5) { s.pose.face.brow = [0.7, 0.8]; }
    // The hole: he steps aside and shows it.
    if (hole > 0) { s.p = blend(s.p, LEFT, hole); s.p[1] += 0.07 * Math.sin(Math.PI * hole); s.f = aim(s.f, [0.75, 0, 0.66], hole); const wave = 0.02 * Math.sin(t * 6); s.pose = blend(s.pose, { ...UP, al: [0.095, 0.17 + wave, 0.045], il: [0.2, 0, -0.9], ar: [-0.03, 0.12, 0.05], tail: s.pose.tail }, hole); s.pose.face = { open: 1 - blink(clock, 0.5), brow: [0.6, 0.5], jaw: 0.5 * during(t, T.hole, T.end, 0.2), ear: [0, 0], joy: 0 }; looks(s, blend([-0.1, ROCK.top + 0.6, -2.0], EYE, Math.max(us, during(t, T.hole + 0.2, T.hole + 1.2, 0.25))), hole, 0.6); }
    return s;
  },
  free(t, T, clock) {
    const glad = during(t, T.free - 0.2, T.free + 2.0, 0.25), s = { p: [...LEFT], f: [0.75, 0, 0.66], up: [0, 1, 0], pose: alive(UP, clock), size: SIZE }, hop = Math.abs(Math.sin((t - T.free) * 7.5)) * glad; s.p = blend(LEFT, [LEFT[0] - 0.12, ROCK.top, LEFT[2] - 0.12], after(t, leaving(T), 0.4)); s.p[1] += 0.13 * hop; s.pose = blend(s.pose, { ...CHEERS, tail: s.pose.tail }, glad); s.pose.face = { open: 1 - blink(clock, 0.8), brow: [0.6, 0.5], jaw: 0.6 * glad, ear: [0.1, 0.3 * hop] }; if (glad > 0.6 && Math.sin((t - T.free) * 2.4) > 0) { s.pose.face.open = 0; s.pose.face.joy = 1; } return looks(s, blend(this.mane(0, 0, 0.8), EYE, after(t, T.free + 0.7, 0.4)), 1, 0.6);
  },
  /** On the mane between the ears; he sits there well. */
  seat() { return this.mane(-0.02, 1.1, 0.3); },
  friends(t, T, clock) {
    const { lion } = this, E = evening(T), leaps = E.rise - 0.75, up = E.rise + 0.1, n = this.mane(0, -0.16, 1.32), h = this.mane(0, -0.16, 0.6), l = Math.hypot(n[0] - h[0], n[2] - h[2]) || 1, f = [(n[0] - h[0]) / l, 0, (n[2] - h[2]) / l], by = [n[0] + f[0] * 0.13, ROCK.top, n[2] + f[2] * 0.13], hug = during(t, T.thank + 0.1, leaps - 0.1, 0.3), yaw = lion.root.rotation.y + lion.headAt.rotation.y;
    if (t < leaps) { const s = { p: by, f: aim(f.map((v) => -v), TO_US, 0.6), up: [0, 1, 0], pose: alive(blend(UP, HUGS, hug), clock), size: SIZE }; s.pose.face = { open: hug > 0.5 ? 0 : 1, joy: hug > 0.5 ? 1 : 0, brow: [0.6, 0.4], jaw: 0.2 * hug, ear: [0.1, 0.3 * hug] }; s.pose.turn = [0, -0.2 * hug, 0.16 * hug + 0.04 * Math.sin(t * 2.6)]; return hug > 0.5 ? s : looks(s, this.mane(0, 0.1, 0.8), 1 - hug, 0.6); }
    // Up over the paw and the mane; there he rides.
    if (t < up) { const list = [by, this.of(lion.root, 0.34, 0.16, 1.12), this.mane(1.3, 0.0, 0.7), this.mane(1.12, 0.8, 0.45), this.seat()]; return this.along(list.map((p, i) => [mix(leaps, up, i / 4), ...p]), t, clock); }
    const wave = during(t, T.friends + 0.2, T.friends + 2.2, 0.3), s = { p: this.seat(), f: aim([Math.sin(yaw), 0, Math.cos(yaw)], TO_US, 0.4), up: [0.05 * Math.sin(t * 5.2), 1, 0], pose: alive(blend(UP, { ...WAVE, tail: UP.tail }, wave), clock), size: SIZE }; s.pose.al = [s.pose.al[0] + 0.016 * wave * Math.sin(t * 14), s.pose.al[1], s.pose.al[2]]; s.pose.face = { open: 1 - blink(clock, 0.4), brow: [0.5, 0.4], jaw: 0.35 * wave, ear: [0.1, 0.12 + 0.1 * Math.sin(t * 5.2)] }; const glad = during(t, T.friends + 0.5, T.friends + 1.6, 0.2); if (glad > 0.5) { s.pose.face.open = 0; s.pose.face.joy = 1; } return looks(s, EYE, 1, 0.6);
  },
  kind(t, T, clock) {
    const { lion } = this, yaw = lion.root.rotation.y + lion.headAt.rotation.y, small = during(t, T.small - 0.25, T.small + 2.1, 0.35), sleeps = after(t, Math.max(T.wasted + 0.9, T.small + 2.4), 0.9), yawn = during(t, Math.max(T.wasted + 0.1, T.small + 1.9), Math.max(T.wasted + 1.2, T.small + 2.7), 0.3), s = { p: this.seat(), f: aim(aim([Math.sin(yaw), 0, Math.cos(yaw)], TO_US, 0.5), [-0.82, 0, 0.57], sleeps), up: [0, 1, 0], size: SIZE, pose: alive(blend(UP, { ...FOLDED, tail: UP.tail }, during(t, T.kind - 0.1, T.kind + 1.2, 0.3)), clock) };
    // The smallest one shows how strong he is; and then he yawns and falls asleep in the soft mane.
    s.pose = blend(s.pose, { ...STRONG, tail: s.pose.tail }, small); s.p = [s.p[0], s.p[1] + 0.02 * small * Math.abs(Math.sin(t * 8)) + 0.035 * sleeps, s.p[2] + 0.05 * sleeps]; s.pose = blend(s.pose, ROLLED, sleeps); s.pose.breath = mix(s.pose.breath, 1.6 * Math.sin(clock * 1.9), sleeps); s.pose.face = { open: 1 - blink(clock, 0.7), brow: [0.45, 0.4], jaw: 0.4 * small * (0.5 + 0.5 * Math.sin(t * 8)) + 0.9 * yawn, ear: [0.1, 0.35 * sleeps] }; if (yawn > 0.4 || sleeps > 0.2) s.pose.face.open = 0; return sleeps > 0.02 ? s : looks(s, EYE, 1, 0.6);
  },
};
Object.assign(Runner.prototype, more);
export { STRONG };
