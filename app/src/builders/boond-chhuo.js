/**
 * What answers when a child touches it in "Save water" (boond.js), and how: a first and a second answer for everybody and everything. And what the child does ITSELF:
 * it closes the tap (7), turns the hose off (9), throws the peel and the paper (10). That is written down as a second of the step (`did`) and handed to the story, which
 * then goes on from there; nothing it can do makes the picture wrong: no peel ever goes to the blue bin.
 *
 * The balls that a ray meets, and what was touched when, are those of phulwari-touch.js. An answer is laid on top of what is happening anyway, from nothing back to nothing.
 */
import { WHO } from './boond-acts.js';
import { BIN, CYCLE, PAUDHA } from './boond-cheez.js';
import { NAL, TANK } from './boond-ghar.js';
import { HAATH } from './boond-haath.js';
import { HANDI, TUB } from './boond-nal.js';
import { clamp01, smooth, some } from './boond-stuff.js';
import { Touch, hold, swing } from './phulwari-touch.js';

const BALL = { gudiya: 0.20, chhotu: 0.18, nani: 0.24, mistri: 0.26 };
export class Chhuo extends Touch {
  /** `play`: the component: its people `P`, the group `set`, its state. */
  constructor(el, play) {
    super(el); this.play = play; this.did = { i: -1 };
    for (const who of WHO) this.add(who, BALL[who], (out) => { const p = play.P[who], s = play.state?.all[who]; if (!p.done || !s?.here || !p.group.visible) return false; out.copy(p.onHead(0, -0.5, 0.2)).applyMatrix4(p.group.matrix); play.set.localToWorld(out); return true; });
    const thing = (n, r, at) => this.add(n, r, (out) => { const s = play.state; if (!s) return false; const w = at(s); if (!w) return false; out.set(...w); play.set.localToWorld(out); return true; }), taps = (s) => [0, 1, 6, 7, 8, 10].includes(s.i), G = TANK.glass;
    thing('tap', 0.11, (s) => taps(s) && [NAL.handle[0], NAL.handle[1] - 0.03, NAL.handle[2] + 0.06]); thing('gauge', 0.16, (s) => taps(s) && [G.x, (G.low + G.high) / 2, G.z]); thing('bucket', 0.15, (s) => s.water.bucket && [s.water.bucket.at[0], s.water.bucket.at[1] + 0.13, s.water.bucket.at[2] + 0.08]); thing('drop', 0.10, (s) => s.drop && s.drop.r > 0.02 && s.drop.at);
    thing('pup', 0.17, (s) => play.pupAt.visible && [play.pupAt.position.x, play.pupAt.position.y + 0.22, play.pupAt.position.z + 0.08]); thing('tub', 0.2, (s) => [3, 4].includes(s.i) && [TUB.at[0] + (s.i === 3 ? -0.16 : 0), TUB.at[1] + 0.17, TUB.at[2] + 0.24]); thing('pot', 0.17, (s) => s.i === 2 && [HANDI.at[0], HANDI.at[1] + 0.05, HANDI.at[2] + 0.1]); thing('cloth', 0.17, (s) => s.cloth && s.cloth.open > 0.9 && [(s.cloth.a[0] + s.cloth.b[0]) / 2, s.cloth.a[1] - 0.2, s.cloth.a[2] + 0.05]);
    thing('flower', 0.13, (s) => s.flower && [PAUDHA.x + PAUDHA.tall * Math.sin(s.flower.droop * 0.85), PAUDHA.soil + PAUDHA.tall * Math.cos(s.flower.droop * 0.76), PAUDHA.z + 0.05]); thing('bike', 0.22, (s) => s.bike && [CYCLE.x + 0.06, 0.32, CYCLE.z + 0.1]); thing('hose', 0.10, (s) => s.i === 8 && s.hose && s.hose.hand[1] > 0.1 && s.hose.hand); for (const n of ['green', 'blue']) thing(n, 0.19, (s) => s.bins && s.i === 9 && [BIN[n][0], BIN[n][1] + 0.2, BIN[n][2] + 0.12]); thing('peel', 0.11, (s) => s.at10 && s.peel && s.at10.peel); thing('paper', 0.11, (s) => s.at10 && s.paper && s.at10.paper);
  }
  /** The seconds at which the child did something itself; forgotten when the step changes or begins again. */
  begin(i, t) { if (this.did.i !== i || t < this.lastT - 0.4) { this.did = { i }; this.fresh(); } this.lastT = t; }
  touched(thing) { const n = thing.list.length; super.touched(thing); if (thing.list.length === n) return; const s = this.play.state, t = s?.t ?? 0, d = this.did, story = this.play.story, lang = this.play.lang, say = (what) => { d[what] ??= t; }; if (!s) return; if (s.i === 6 && thing.name === 'tap' && t > story.when(6, 'full', lang) + 0.1) say('tap'); if (s.i === 7 && thing.name === 'tap') say('tap'); if (s.i === 8 && (thing.name === 'hose' || thing.name === 'tap') && t > story.when(8, 'pipe', lang) + 0.3) say('hose'); if (s.i === 9 && (thing.name === 'peel' || thing.name === 'green') && t > story.when(9, 'peel', lang) - 0.6) say('peel'); if (s.i === 9 && (thing.name === 'paper' || (thing.name === 'blue' && !s.peel)) && (!s.peel || t > story.when(9, 'paper', lang) - 0.6)) say('paper'); }
  /** Lay all answers on the state `s` of the story. */
  answer(s) {
    const w = s.water, F2 = s.felt = { bins: {}, bike: 0, hop: 0, pup: {} };
    for (const who of WHO) { const a = s.all[who], p = this.play.P[who]; if (!a.here || !p.done) continue; const F = a.face, more = (n, v) => { F[n] = Math.max(F[n] ?? 0, v); }, /* only a hand that has nothing to do may leave its place */ free = (i) => { const top = a.arms[i].filter(([k]) => k > 0.3).at(-1); return !top || typeof top[1] !== 'function'; }, arm = (i, k, how) => { if (free(i)) a.arms[i].push([k, how]); };
      this.of(who, (n, t) => { const k = hold(t, 0.3, 1.9, 0.6), soon = hold(t, 0.16, 1.7, 0.5), glad = (at) => { if (t > at) more('glad', hold(t - at, 0.12, 0.5, 0.2)); }; more('smile', soon); more('laugh', 0.75 * soon); a.gaze = { mixed: [a.gaze?.mixed ? a.gaze.mixed[a.gaze.mixed[2] > 0.5 ? 1 : 0] : a.gaze, 'child', a.gaze === 'child' ? 1 : smooth(soon)] };
        if (n === 0) { if (who === 'nani') { arm(0, k, HAATH.namaste(p, 0)); arm(1, k, HAATH.namaste(p, 1)); a.bow += 0.10 * k; glad(0.6); } else if (who === 'mistri') { arm(1, k, HAATH.thumb(p, 1)); a.roll += 0.06 * k; } else { arm(1, k, HAATH.wave(p, 1, t)); a.roll += 0.05 * k; } } else { glad(0.35); a.roll += 0.10 * Math.sin(t * 7) * k; a.sink += 0.02 * k * (0.5 - 0.5 * Math.cos(t * 13)); if (who === 'nani') arm(0, k, HAATH.wave(p, 0, t)); } }); }
    this.of('drop', (n, t) => { if (!s.drop) return; if (n === 0) { s.drop.glad = Math.max(s.drop.glad ?? 0, hold(t, 0.12, 1.4, 0.3)); s.drop.wob = Math.max(s.drop.wob ?? 0, 1.2 * Math.exp(-t * 1.2)); } else { s.drop.roll = (s.drop.roll ?? 0) + Math.PI * 2 * smooth(clamp01(t / 1.1)); s.drop.laugh = Math.max(s.drop.laugh ?? 0, hold(t, 0.2, 2, 0.4)); } });
    this.of('tap', (n, t) => { w.handle += (n ? 0.10 : 0.05) * swing(t, n ? 3 : 5, 2.2); w.glint = Math.max(w.glint ?? 0, hold(t, 0.1, 0.5, 0.5)); }); this.of('gauge', (n, t) => { w.shine = Math.max(w.shine, hold(t, 0.15, 1.2, 0.8)); if (n) w.gauge += 0.02 * swing(t, 1.4, 1.1); });
    this.of('bucket', (n, t) => { const b = w.bucket; if (!b) return; if (n === 0) b.rings = [[0, 0, t], [0.05, 0.03, Math.max(0, t - 0.25)], ...(b.rings ?? [])]; else b.down = -1 + 1.0 * hold(t, 0.4, 1.4, 0.6); });
    this.of('pup', (n, t) => { if (n === 0) { F2.pup.wag = hold(t, 0.15, 2.4, 0.6); F2.pup.look = true; } else { F2.pup.shake = hold(t, 0.1, 0.8, 0.3) * Math.sin(t * 40); F2.pup.look = true; } }); this.of('tub', (n, t, at) => { for (let q = 0; q < (n ? 5 : 9); q += 1) { const own = q + Math.floor(at * 7), a = t - 0.12 * q, r = (n ? 0.034 : 0.02) * (0.6 + 0.6 * some(own, 4)); if (a > 0 && a < 2.6) s.bubbles.push([TUB.at[0] - 0.16 + 0.3 * some(own, 1) + 0.05 * Math.sin(a * 2 + q), TUB.at[1] + 0.2 + 0.28 * a, TUB.at[2] + 0.2, r * smooth(a / 0.2) * smooth((2.6 - a) / 0.1)]); } });
    this.of('pot', (n, t) => { if (s.handi) { if (n === 0) s.handi.rings = [[0, 0.05, t], [0, 0.05, Math.max(0, t - 0.3)]]; else s.steam = 1 + 2 * hold(t, 0.4, 2, 1); } }); this.of('cloth', (n, t) => { if (s.cloth) s.cloth.sway += (n ? 5 : 3) * hold(t, 0.2, 1.4, 1.2); }); this.of('flower', (n, t) => { if (s.flower) s.flower.droop += (n ? 0.22 : 0.14) * swing(t, n ? 1.1 : 1.8, 1.1); }); this.of('bike', (n, t) => { if (n) F2.hop = Math.max(0, 0.05 * Math.sin(t * 9) * Math.exp(-t * 2)); else F2.bike = 0.05 * swing(t, 2.4, 1.5); });
    for (const n2 of ['green', 'blue']) this.of(n2, (n, t) => { F2.bins[n2] = n ? { hop: Math.max(0, 0.05 * Math.sin(t * 9) * Math.exp(-t * 2)) } : { tilt: 0.06 * swing(t, 2.6, 1.6) }; });
    for (const n2 of ['peel', 'paper']) this.of(n2, (n, t) => { F2[n2] = 0.35 * swing(t, n ? 3 : 2, 1.8); });
  }
}
