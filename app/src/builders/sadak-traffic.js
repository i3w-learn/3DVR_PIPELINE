/**
 * How the traffic of "Safe on the road" goes: the light, and the auto-rickshaw, the small car and the bus that obey it.
 *
 * TRUE. Only one lamp is lit at a time and yellow always stands between red and green. While it is not green, whoever
 * comes brakes softly and stands BEHIND the stop line; the next one stands behind him. Traffic keeps to the left.
 *
 * It is a small world with its own rules, run in steps of a thirtieth of a second from a known beginning, so the same second
 * of a step is always the same picture. What a press of the button changes is only the light; the vehicles
 * then do what they always do: obey it. `STORY` says when the light changes for the lesson and who comes when.
 */
import { LANE, LOW, STOP, clamp, clamp01, mix, smooth } from './sadak-stuff.js';
import { KINDS } from './sadak-cars.js';

const DT = 1 / 30, NAMES = ['auto', 'car', 'bus', 'cycle'], RED = 0, YELLOW = 1, GREEN = 2;
/** How fast each likes to go, how softly it starts and brakes (metres and seconds). */
const FAST = { auto: 2.1, car: 2.1, bus: 1.9, cycle: 1.65 }, START = { auto: 1.0, car: 0.9, bus: 0.7, cycle: 0.8 }, BRAKE = 1.15;
/** Where the front of the first one stands: behind the line. The bus stops a little earlier: so nobody's face has it behind him. */
const HALT = { near: STOP.near + 0.26, far: STOP.far - 1.7 };
/** Outside the picture: where the front is when one comes in, and where one is gone. */
const COMES = { near: 6.4, far: -8.2 }, GONE = { near: -7.6, far: 8.0 };

/**
 * For each act: `light(s, len)`: [second, lamp] …; `come(s, len)`: [who, lane, second, where its front is then]; `free`: from when on a press is obeyed at once (before that
 * the button glows and waits, so that the lesson says its line first; without it it waits for ever); `cut`: a new picture begins, with the street as `start` has it; `none`: nobody comes; `hold`: when the first one starts though it is green; `again`: whoever has gone comes round again.
 */
const STORY = {
  hello: { light: () => [[0, RED]], start: { car: ['far', 1.9, 1.6] } },
  light: { light: (s, len) => [[0, RED], [s.yellow, YELLOW], [s.green, GREEN], [Math.max(s.green + 1.6, len - 2.5), YELLOW], [Math.max(s.green + 2.5, len - 1.5), RED]], come: (s, len) => [['auto', 'near', len - 1.75, COMES.near]], free: (s) => s.green + 1.1 },
  stop: { light: () => [[0, RED]], come: (s) => [['auto', 'near', 0, COMES.near], ['car', 'near', Math.max(0, s.cars - 3.0), 8.4], ['bus', 'far', Math.max(0, s.cars - 2.9), -8.9]], free: (s) => s.stand + 0.9, again: true },
  ready: { light: (s) => [[0, RED], [s.yellow, YELLOW]], come: () => NAMES.filter((n) => n !== 'cycle').map((n) => [n, n === 'bus' ? 'far' : 'near', 0, n === 'bus' ? COMES.far : n === 'car' ? 9.6 : COMES.near]), free: (s) => s.ready + 1.5, again: true },
  go: { light: (s) => [[0, YELLOW], [s.green, GREEN]], hold: (s) => s.go - 0.15, come: (s) => [['cycle', 'near', Math.max(0.1, s.roll + 1.1), 9.4]], free: (s) => s.roll + 1.6 },
  zebra: { light: () => [[0, YELLOW], [0.8, RED]], come: () => [['auto', 'near', 0.5, COMES.near], ['bus', 'far', 0.8, COMES.far], ['car', 'near', 2.4, 9.4]], free: (s) => s.again + 1.2, again: true },
  /** They look whether the way is free, and then they walk: so from here on the button only glows and waits. */
  look: { light: () => [[0, RED]], again: true },
  /** While somebody walks over the road the button only glows and waits. */
  hands: { light: () => [[0, RED]] },
  footpath: { cut: true, light: () => [[0, GREEN]], start: { auto: ['near', 2.3, 2.0], bus: ['far', -3.4, 1.7], car: null, cycle: null }, come: () => [['car', 'near', 1.7, 7.4]], again: true },
  helmet: { cut: true, light: () => [[0, GREEN]], start: { auto: null, bus: null, car: null, cycle: null }, none: true },
  safe: { cut: true, light: () => [[0, RED]], start: { auto: ['near', HALT.near + 1.06, 0], bus: ['far', HALT.far - 2.45, 0], car: null, cycle: null } },
};
const storyOf = (step) => STORY[step.act];
/** Seconds between a press and its first change, the yellow in between, and how long the other light stays. */
const SOON = 0.3, BETWEEN = 1.0, STAYS = 5.0;

const fresh = () => Object.fromEntries(NAMES.map((n) => [n, { lane: n === 'bus' ? 'far' : 'near', x: 99, v: 0, a: 0, nod: 0, turn: 0, way: 0, brake: 0, look: 0, stood: 0, since: 9, away: true }]));
const copy = (s) => Object.fromEntries(NAMES.map((n) => [n, { ...s[n] }]));
const dirOf = (c) => (c.lane === 'near' ? -1 : 1), front = (c, n) => c.x + (dirOf(c) * KINDS[n].long) / 2;

export class Traffic {
  /** `sec(i, name)`: the second of a word of step `i` in the language that is heard. */
  constructor(plan, sec) { this.steps = plan.steps; this.sec = sec; this.ends = new Map(); this.presses = []; this.lines = new Map(); this.key = ''; }
  words(i) { return new Proxy({}, { get: (_, name) => this.sec(i, name) }); }

  /* ------------------------------------------------------------- the light -- */

  /** All changes of the light in step `i`: [{ t, k }], the presses of the button included. `from`: the lamp that was lit when the step began. */
  changes(i, presses = [], from = null) {
    const step = this.steps[i], story = storyOf(step), w = this.words(i), base = this.told(i); let list = Traffic.join(from ?? base[0].k, base);
    const end = base.at(-1).k, free = story.free ? story.free(w, step.length) : Infinity, waits = []; let busy = free;
    for (const p of presses || []) {
      const at = Math.max(p + SOON, busy), now = [...list].reverse().find((c) => c.t <= at)?.k ?? list[0].k; if (waits.length && p < waits.at(-1).to) continue; waits.push({ from: p, to: at }); list = list.filter((c) => c.t <= at);
      const add = (t, k) => list.push({ t: at + t, k }); if (now === RED) { add(0, YELLOW); add(BETWEEN, GREEN); if (end !== GREEN) { add(BETWEEN + STAYS, YELLOW); add(2 * BETWEEN + STAYS, RED); if (end === YELLOW) add(2 * BETWEEN + STAYS + 1.5, YELLOW); } } else if (now === GREEN) { add(0, YELLOW); add(BETWEEN, RED); if (end === GREEN) { add(BETWEEN + STAYS, YELLOW); add(2 * BETWEEN + STAYS, GREEN); } } else { add(0, GREEN); add(STAYS, YELLOW); if (end === RED) add(STAYS + BETWEEN, RED); }
      busy = list.at(-1).t + 0.4;
    }
    return { list, waits };
  }
  /** The changes that the lesson itself has in step `i`. */
  told(i) { const step = this.steps[i]; return storyOf(step).light(this.words(i), step.length).map(([t, k]) => ({ t, k })); }
  /** The lamp that is lit when step `i` begins, if nobody touched anything. */
  before(i) { return i > 0 && !storyOf(this.steps[i]).cut ? this.told(i - 1).at(-1).k : null; }
  /**
   * From the lamp that is lit (`from`) into the story of a step, always in the true order: green, yellow, red, and from red over yellow to green.
   * Whatever is lit already stays lit; no lamp is skipped, and no change of the story is lost because it comes early.
   */
  static join(from, base) {
    const first = base[0].k, rest = base.slice(1), lit = { t: -1, k: from }; if (from === first) return [{ t: -1, k: first }, ...rest];
    const at = rest.findIndex((c) => c.k === from); if (at >= 0 && (from !== RED || at === rest.length - 1)) return [lit, ...rest.slice(at + 1)]; /* the story comes to this lamp anyway: it is there already */
    if (from === GREEN) { if (first === YELLOW) return [{ t: -1, k: YELLOW }, ...rest]; if (rest[0]?.k === YELLOW) return [{ t: -1, k: YELLOW }, ...rest.slice(1)]; return [{ t: -1, k: YELLOW }, { t: 0.8, k: RED }, ...rest.map((c) => ({ ...c, t: Math.max(c.t, 1.6) }))]; }
    if (from === YELLOW) return [lit, { t: 0.4, k: first }, ...rest.map((c) => ({ ...c, t: Math.max(c.t, 1.2) }))];
    return [{ t: -1, k: YELLOW }, ...rest.map((c) => ({ ...c, t: Math.max(c.t, 0.8) }))];
  }
  static lit(list, t) { let k = list[0].k; for (const c of list) if (c.t <= t) k = c.k; return k; }

  /* ----------------------------------------------------------- the vehicles -- */

  /** One thirtieth of a second. */
  run(s, i, t, list) {
    const step = this.steps[i], story = storyOf(step), k = Traffic.lit(list, t), free = list[0].k === GREEN /* it was green when the step began: they are on their way */, hold = story.hold && !free ? story.hold(this.words(i)) : -1;
    for (const [who, lane, at, where] of story.come?.(this.words(i), step.length) ?? []) if (s[who].away && t >= at && t < at + 1.0) this.enter(s, who, lane, where);
    for (const n of NAMES) {
      const c = s[n]; if (c.away) { c.since += DT; if ((story.again || free) && !story.none && n !== 'cycle' && c.since > 1.4) this.enter(s, n, n === 'bus' ? 'far' : 'near', n === 'car' ? 9.4 : n === 'bus' ? COMES.far - 1 : COMES.near + 0.6); if (c.away) continue; }
      const d = dirOf(c), f = front(c, n) * d; let room = 99, line = HALT[c.lane] * d - f, late = -0.32; if (c.lane === 'far' && line <= late) { line = STOP.far - 0.14 - f; late = -0.1; } /* the bus is past its own waiting place, but not yet over the painted line: that one counts too */
      // The line counts for whoever has not passed it, unless he is so near that he could not stop softly any more.
      if ((k !== GREEN || t < hold) && line > late && (k === RED || c.v < 0.05 || line > (c.v * c.v) / (2 * BRAKE * 1.25) - 0.05)) room = Math.min(room, line);
      for (const m of NAMES) { const o = s[m]; if (m === n || o.away || o.lane !== c.lane || o.x * d <= c.x * d) continue; room = Math.min(room, (o.x * d - KINDS[m].long / 2 - f - 0.62) + (o.v > 0.3 ? 0.25 + (o.v * o.v) / (2 * BRAKE) : 0)); }
      const most = Math.sqrt(2 * BRAKE * Math.max(0, room - 0.01)), want = Math.min(FAST[n], most), was = c.v; c.v = want > c.v ? Math.min(want, c.v + START[n] * DT * smooth(0.25 + c.v)) : Math.max(want, c.v - 3.2 * DT); if (c.v < 0.03 && room < 0.05) c.v = 0;
      c.a = mix(c.a, (c.v - was) / DT, 0.5); c.x += d * c.v * DT; c.way += c.v * DT; // The nose goes down when it brakes, and comes up again when it stands, with one small swing.
      const force = -0.02 * clamp(c.a, -1.6, 1.2) - c.nod; c.turn += (force * 95 - c.turn * 7.5) * DT; c.nod += c.turn * DT; const stops = was > c.v + 0.004 || (c.v < 0.05 && k !== GREEN); c.brake += ((stops ? 1 : 0) - c.brake) * 0.28; c.stood = c.v < 0.03 ? c.stood + DT : 0;
      const look = c.stood > 0.7 && k === RED ? 1 : 0; c.look += (look - c.look) * 0.09; if (f > GONE[c.lane] * d + (c.lane === 'far' ? KINDS[n].long * 0.0 : 0)) { c.away = true; c.since = 0; c.v = 0; }
    } return s;
  }
  enter(s, who, lane, where) { const c = s[who], d = lane === 'near' ? -1 : 1; let x = where - (d * KINDS[who].long) / 2; for (const m of NAMES) { const o = s[m]; if (m !== who && !o.away && o.lane === lane) { const back = o.x - d * (KINDS[m].long / 2 + 0.9 + KINDS[who].long / 2); if (d > 0 ? x > back : x < back) x = back; } } Object.assign(c, fresh()[who], { lane, x, v: FAST[who], away: false, way: c.way }); }
  /** How all stand when step `i` begins, if nobody touched anything. */
  begin(i) {
    const key = `${i}|${this.lang}`; if (this.ends.has(key)) return copy(this.ends.get(key)); let s; if (i === 0) s = fresh(); else { s = this.begin(i - 1); const { list } = this.changes(i - 1, [], this.before(i - 1)), n = Math.round(this.steps[i - 1].length / DT); for (let q = 0; q < n; q += 1) this.run(s, i - 1, q * DT, list); }
    for (const [n, where] of Object.entries(storyOf(this.steps[i]).start ?? {})) Object.assign(s[n], fresh()[n], where ? { lane: where[0], x: where[1], v: where[2], away: false } : {}); this.ends.set(key, copy(s)); return s;
  }
  /** A step begins. `on`: the lesson has gone on by itself or by Next: then everybody drives on from where he is; else all stand as the story has it. */
  enters(i, lang, on) { this.lang = lang; this.from = on && this.now ? copy(this.now) : this.begin(i); this.was = on && this.lamp !== undefined ? this.lamp : this.before(i); this.presses = []; this.i = i; this.n = 0; this.now = copy(this.from); this.old = copy(this.from); this.plan(); }
  plan() { const { list, waits } = this.changes(this.i, this.presses, this.was); this.list = list; this.waits = waits; }
  /** The button. False while an earlier press is still waiting: then it only glows. */
  press(t) { if (this.waits.some((w) => t < w.to)) return false; this.presses.push(t); this.plan(); return true; }

  /** Is it safe to walk now: the cars have red, and whoever is here stands behind his line? */
  calm() { return this.lamp === RED && !!this.now && NAMES.every((n) => { const c = this.now[n]; return c.away || (c.v < 0.05 && front(c, n) * dirOf(c) <= STOP[c.lane] * dirOf(c) + 0.01); }); }
  /** All at second `t` of the step: { lit, glow, calls, cars }. */
  at(t) {
    const n = Math.floor(t / DT); if (n < this.n) { this.n = 0; this.now = copy(this.from); this.old = copy(this.from); } if (n - this.n > 900) this.n = n - 900; while (this.n < n) { this.old = copy(this.now); this.run(this.now, this.i, this.n * DT, this.list); this.n += 1; }
    const k = clamp01(t / DT - n), cars = {}; for (const c of NAMES) { const a = this.old[c], b = this.now[c]; cars[c] = b.away ? { ...b } : { ...b, x: a.away ? b.x : mix(a.x, b.x, k), nod: mix(a.nod, b.nod, k), way: mix(a.way, b.way, k) }; }
    this.lamp = Traffic.lit(this.list, t); const glow = [0, 0, 0]; let since = 99; for (const c of this.list) if (c.t <= t) since = t - c.t; let last = null; for (const c of this.list) if (c.t <= t - since - 1e-4) last = c.k; glow[this.lamp] = smooth(since / 0.1); if (last !== null && last !== this.lamp) glow[last] = Math.max(glow[last], 1 - smooth(since / 0.09)); const calls = this.waits.some((w) => t >= w.from && t < w.to) ? 1 : 0; return { lit: this.lamp, since, glow, calls, cars };
  }
}
export { DT, GREEN, LANE, LOW, NAMES, YELLOW, dirOf, front };
