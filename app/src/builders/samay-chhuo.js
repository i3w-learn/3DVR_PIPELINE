/**
 * What answers when a child touches it in "What time is it? O'clock" (samay.js): each thing in two ways. The balls a ray meets
 * and what was touched when are those of phulwari-touch.js.
 *
 * A touched hand runs once all the way round, and the other hand and all wheels go with it as in every clock. That is one hour
 * for the long hand, and then the short one stands a number further: so both run on until twelve hours are full and the clock is
 * right again. (Without that a touch at three o'clock would leave it at four.) Touched a second time it swings a little to both
 * sides, like a finger that says hello, and the number it stands on lights; the other hand goes with it here too. The rounds are only added up (`turns`), so
 * nothing ever goes or jumps back; when a new step begins they hurry to their end, before its hour is told. The day itself does
 * not change by a touch. tools/check/samay-hands.js touches the hands and looks.
 */
import { Touch, hold, swing } from './phulwari-touch.js';
import { DIAL, HOLE } from './samay-minar.js';
import { BELL, HOME, TREE } from './samay-ghar.js';
import { cheer, clap, wave } from './samay-chaal.js';
import { number } from './samay-natak.js';
import { hourShown } from './samay-hours.js';
import { TAU, blend, clamp01, mix, smooth } from './samay-stuff.js';

/** What a touch adds: runs of [hours, from second, seconds]. Together always twelve hours, never less. */
const ROUND = { long: [[1, 0, 2.2], [11, 2.45, 2.0]], short: [[12, 0, 3.6]] }, HURRY = 0.6, /** How far a hand swings at a second touch, in hours, and how long. */ SWAY = { long: 0.032, short: 0.13 }, SWING = 1.9;
const ends = (r) => Math.max(...r.runs.map(([, from, long]) => from + long)), gone = (r, t) => r.runs.reduce((s, [n, from, long]) => { const k = clamp01((t - from) / long); return s + n * smooth(0.4 * k + 0.6 * smooth(k)); }, 0);
export class Chhuo extends Touch {
  constructor(el, play) {
    super(el); this.play = play; this.rounds = []; this.sways = []; this.done = 0; /** 1 while a touch has the hands away from the hour that was told: then the board is silent. */ this.away = 0; const thing = (n, r, at) => this.add(n, r, (out) => { if (!play.now) return false; const p = at(); if (!p) return false; out.set(p[0], p[1], p[2]); play.set.localToWorld(out); return true; }), dial = play.tower.dial, tip = (which, k) => { const p = dial.tip(which, k); return [p.x, DIAL + p.y, 0.1]; };
    const from = 1; for (let n = 1; n <= 12; n += 1) thing(`n${n}`, 0.155, () => number(n)); thing('long', 0.13, () => (play.now.i >= from ? tip('long', 0.66) : null)); thing('short', 0.14, () => (play.now.i >= from ? tip('short', 0.72) : null)); thing('dial', 1.12, () => [0, DIAL, -1.10]);
    thing('wheels', 0.24, () => [0.02, HOLE.y, 0.02]); thing('red', 0.2, () => [0.45, HOLE.y, 0.02]); thing('blue', 0.2, () => [-0.45, HOLE.y, 0.02]); const g = () => play.girl; thing('head', 0.19, () => { if (!g().done || play.state?.girl.gone) return null; const p = g().headIn(); return [p.x, p.y, p.z]; }); thing('body', 0.24, () => { const p = play.state?.girl.at; return p && !play.state.girl.gone && !play.state.things.asleep && [p[0], p[1] + 0.55, p[2]]; }); thing('boyhead', 0.19, () => { const b = play.boy; if (!b.done || play.state?.boy.gone) return null; const p = b.headIn(); return [p.x, p.y, p.z]; }); thing('boybody', 0.24, () => { const b = play.state?.boy; return b && !b.gone && [b.at[0], b.at[1] + 0.55, b.at[2]]; }); thing('bird', 0.19, () => { const p = play.state?.bird.at; return p && [p[0], p[1] + 0.12, p[2]]; });
    thing('bell', 0.34, () => [BELL[0], BELL[1] + 0.05, BELL[2]]); thing('home', 0.55, () => { const c = Math.cos(HOME.turn), s = Math.sin(HOME.turn), x = HOME.window.x, z = -0.25; return [HOME.x + x * c + z * s, 1.35, HOME.z - x * s + z * c]; }); thing('tree', 0.62, () => [TREE[0] - 0.95, 2.72, TREE[1] + 0.25]); thing('crown', 0.9, () => [TREE[0] + 0.25, 3.3, TREE[1]]); thing('trunk', 0.32, () => [TREE[0], 1.1, TREE[1]]); thing('top', 0.7, () => [0, 3.98, -0.3]);
  }
  touched(t) {
    const n = t.list.length; super.touched(t); if (t.list.length === n) return; const name = t.name === 'blue' ? 'long' : t.name === 'red' ? 'short' : t.name; if (ROUND[name] && t.list.at(-1).n) { if (this.sways.length < 2) this.sways.push({ at: this.now, name }); this.play.sound('clocktick', 0.3); } else if (ROUND[name] && this.rounds.length < 3) { this.rounds.push({ at: this.now, runs: ROUND[name], name }); this.play.sound('clocktick', 0.45); } if (/^n\d/.test(t.name)) this.last = { n: Number(t.name.slice(1)), at: this.now }; if (t.name === 'bell') this.play.sound('templebell', 0.35); if (t.name === 'bird') this.play.sound('sparrow', 0.3); if (t.name === 'dial') this.shown = this.now; if (t.name === 'wheels') this.play.sound('clocktick', 0.4);
  }
  /** Hours that touches have added to the clock; always full twelves when nothing runs. */
  get turns() { return this.rounds.reduce((s, r) => s + gone(r, this.now - r.at), this.done) + this.sways.reduce((s, q) => s + this.sway(q), 0); }
  /** A small swing to both sides that begins and ends at rest. */
  sway(q) { const k = clamp01((this.now - q.at) / SWING); return SWAY[q.name] * Math.sin(k * TAU * 2) * Math.sin(Math.PI * k) * (q.cut === undefined ? 1 : 1 - smooth((this.now - q.cut) / 0.3)); }
  /** A new step: what still runs comes to its end at once, softly, so that the hour told next is the hour shown. */
  fresh() { super.fresh(); for (const q of this.sways) q.cut ??= this.now; if (!this.rounds.length) return; const all = this.done + 12 * this.rounds.length, now = this.rounds.reduce((s, r) => s + gone(r, this.now - r.at), this.done); this.done = now; this.rounds = [{ at: this.now, runs: [[all - now, 0, HURRY]] }]; }
  tick(sec) { super.tick(sec); this.sways = this.sways.filter((q) => this.now - q.at < SWING && !(this.now - q.cut > 0.3)); if (this.rounds.length && this.rounds.every((r) => this.now - r.at >= ends(r))) { this.done = 12 * Math.round(this.rounds.reduce((s, r) => s + r.runs.reduce((a, [n]) => a + n, 0), this.done) / 12); /* a round that was hurried began in the middle: only the whole sum is full twelves */ this.rounds = []; } this.away = clamp01(this.away + (this.rounds.length || this.sways.length ? 1 : -1) * sec * 5); }
  /** The number that was touched last, for the board: { n, t }. */
  get number() { return this.last && this.now - this.last.at < 2.4 ? { n: this.last.n, t: this.now - this.last.at } : null; }
  /** Lay all answers on the state `s`. */
  answer(s, clock) {
    const { girl: G, bird: B, dial: D } = s, busy = s.things.busy ?? [[0, 0], [0, 0]];
    for (let n = 1; n <= 12; n += 1) { const warm = this.warm(`n${n}`); if (warm > 0.01) D.lit[n - 1] = Math.max(D.lit[n - 1], 0.45 * warm); this.of(`n${n}`, (q, t) => { const k = hold(t, 0.1, 1.5, 0.4); D.lit[n - 1] = Math.max(D.lit[n - 1], q ? k * (0.7 + 0.3 * Math.cos(t * 13)) : k); }); }
    D.heat[1] = Math.max(D.heat[1], 0.5 * Math.max(this.warm('long'), this.warm('blue'))); D.heat[0] = Math.max(D.heat[0], 0.5 * Math.max(this.warm('short'), this.warm('red'))); for (const r of this.rounds) { if (!r.name) continue; const k = hold(this.now - r.at, 0.12, ends(r) - 0.3, 0.4); if (r.name === 'long') D.heat[1] = Math.max(D.heat[1], k); else D.heat[0] = Math.max(D.heat[0], k); }
    for (const q of this.sways) { const n = q.name === 'short' ? hourShown(this.play.H) : Math.round((this.play.H % 1) * 12) || 12, k = hold(this.now - q.at, 0.12, SWING - 0.4, 0.4); D.lit[n - 1] = Math.max(D.lit[n - 1], k); D.heat[q.name === 'short' ? 0 : 1] = Math.max(D.heat[q.name === 'short' ? 0 : 1], k); }
    this.of('dial', (q, t) => { const k = hold(t, 0.14, 1.7, 0.5); D.heat[0] = Math.max(D.heat[0], q ? k * (0.6 + 0.4 * Math.cos(t * 9)) : k); D.heat[1] = Math.max(D.heat[1], q ? k * (0.6 - 0.4 * Math.cos(t * 9)) : k); });
    /* the two children: a hand that holds something goes on holding it; who sits or lies does not jump; who sleeps smiles and turns the head */
    [[G, 'head', 'body'], [s.boy, 'boyhead', 'boybody']].forEach(([K, top, low], who) => { const free = busy[who], sleeps = s.things.asleep && !who, up = !s.things.sits, own = (n, k) => { K.face[n] = Math.max(K.face[n] ?? 0, k); }, put = (list, k) => { K.arms = K.arms.map((a, q) => (list[q] && !free[q] ? blend(a, list[q], k) : a)); };
      for (const n of [top, low]) this.of(n, (q, t) => { const k = hold(t, 0.18, 1.5, 0.4), first = (n === top) !== Boolean(q); if (sleeps) { K.face.smile = mix(K.face.smile, 1, k); K.roll = (K.roll ?? 0) + (first ? 0.16 : -0.12) * k; if (!first) K.face.shut = mix(K.face.shut ?? 0, 0.25, hold(t, 0.2, 1.0, 0.4)); return; }
        own('laugh', (first ? 0.7 : 0.9) * k); own('glad', hold(t - 0.12, 0.14, 0.9, 0.25)); K.gaze = blend(K.gaze, s.kids, k); if (first) { put(free[0] ? [null, wave(1, t)] : [wave(0, t)], k); K.roll = (K.roll ?? 0) + 0.10 * k * Math.sin(t * 6); return; }
        put(q ? cheer(t) : clap(t), k); K.nod = (K.nod ?? 0) + 0.10 * k * Math.sin(t * 12); if (up && !free[0]) { const f = (t / 0.4) % 1, rise = t < 1.2 ? Math.sin(Math.PI * f) : 0; K.hop = Math.max(K.hop ?? 0, 0.6 * rise); K.feet = K.feet.map((w) => ({ ...w, toe: (w.toe ?? 0) - 0.5 * rise })); } }); });
    this.of('bird', (q, t) => { if (q) { const k = clamp01(t / 1.9), a = k * TAU, on = Math.sin(Math.PI * k); B.at = [B.at[0] + 0.42 * Math.sin(a), B.at[1] + 0.34 * (1 - Math.cos(a)) / 1.4, B.at[2] + 0.26 * on]; B.fly = Math.max(B.fly, smooth(Math.min(k, 1 - k) / 0.12)); B.beat = t * 7.5; B.turn = mix(B.turn, 1.2 * Math.cos(a), smooth(on * 2)); } else { B.hop += 0.09 * Math.abs(Math.sin(clamp01(t / 0.7) * TAU)); B.bob = Math.max(B.bob, hold(t, 0.1, 0.8, 0.2) * (0.5 + 0.5 * Math.sin(t * 22))); B.look = [0, 0.35 * hold(t, 0.1, 1, 0.3), 0.3 * Math.sin(t * 9) * hold(t, 0.1, 1, 0.3)]; B.turn = mix(B.turn, 0.2, hold(t, 0.15, 1.2, 0.4)); } });
    let bell = 0, wind = 0, kick = 0, lamp = 0, top = 0; this.of('bell', (q, t) => { bell += (q ? 0.62 : 0.36) * swing(t, 0.95, 0.7); }); this.of('tree', (q, t) => { wind += (q ? 9 : 5) * hold(t, 0.2, q ? 1.6 : 1.0, 0.8); }); this.of('crown', (q, t) => { wind += (q ? 9 : 5) * hold(t, 0.2, q ? 1.6 : 1.0, 0.8); }); this.of('trunk', (q, t) => { wind += (q ? 5 : 8) * hold(t, 0.1, 0.9, 0.8); }); this.of('wheels', (q, t) => { kick += (q ? 2.2 : 1.3) * hold(t, 0.2, 2.2, 1.2); }); this.of('home', (q, t) => { lamp += (q ? 0.55 + 0.45 * Math.cos(t * 8) : 1) * hold(t, 0.15, 2.0, 0.7); }); this.of('top', (q, t) => { top = Math.max(top, hold(t, 0.12, 1.4, 0.5)); this.wave = { q, t }; }); void clock; return { bell, wind, kick, lamp, top };
  }
}
