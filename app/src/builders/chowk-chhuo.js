/**
 * What answers when a child touches it in "Who am I?" (chowk.js), and how: a first and a second answer for everybody and everything. The balls that a ray meets,
 * and what was touched when, are those of phulwari-touch.js. An answer is laid on top of what is happening anyway, from nothing back to nothing.
 */
import { HELP, WHO } from './chowk-acts.js';
import { TABLE } from './chowk-cheez.js';
import { HAATH } from './chowk-haath.js';
import { BOARD } from './chowk-kaam.js';
import { DOOR, FRONT } from './chowk-nagar.js';
import { smooth } from './chowk-stuff.js';
import { Touch, hold, swing } from './phulwari-touch.js';

export class Chhuo extends Touch {
  constructor(el, play) {
    super(el); this.play = play; for (const who of WHO) this.add(who, who === 'didi' ? 0.2 : who === 'munna' ? 0.18 : 0.25, (out) => { const p = play.P[who], s = play.state?.all[who]; if (!p.done || !s?.here || s.behind || !p.group.visible) return false; out.copy(p.onHead(0, -0.5, 0.2)).applyMatrix4(p.group.matrix); play.set.localToWorld(out); return true; });
    const thing = (n, r, at) => this.add(n, r, (out) => { const s = play.state, w = s && at(s); if (!w) return false; out.set(...w); play.set.localToWorld(out); return true; }); for (const q of [0, 1, 2]) thing(`thing${q}`, 0.28, (s) => s.ask && [TABLE.x + (q - 1) * TABLE.gap, TABLE.high + 0.27, TABLE.z + 0.05]); thing('door', 0.42, (s) => s.ask && [DOOR.x, 1.4, -FRONT + 0.12]);
    thing('board', 0.36, (s) => s.board !== undefined && [BOARD.at[0], BOARD.y, BOARD.at[2] + 0.06]); thing('bell', 0.15, (s) => s.bell && play.bellAt); thing('car', 0.45, (s) => s.car && [s.car.x + 0.5, 0.6, -3.9]); thing('carrot', 0.2, (s) => s.bed && s.carrot().q); thing('letter', 0.2, (s) => s.letter?.at?.()?.q); thing('fountain', 0.55, (s) => (s.i === 0 || s.i === 13) && [0, 0.8, 0.4]);
  }
  begin(i, t) { if (this.i !== i || t < this.last - 0.4) this.fresh(); this.i = i; this.last = t; }
  answer(s) {
    const F2 = s.felt = { thing: [{}, {}, {}], knock: 0 };
    for (const who of WHO) { const a = s.all[who], p = this.play.P[who]; if (!a.here || a.behind || !p.done) continue; const F = a.face, more = (n, v) => { F[n] = Math.max(F[n] ?? 0, v); }, free = (i) => { const top = a.arms[i].filter(([k]) => k > 0.3).at(-1); return !top || typeof top[1] !== 'function'; }, arm = (i, k, how) => { if (free(i)) a.arms[i].push([k, how]); };
      this.of(who, (n, t) => { const k = hold(t, 0.3, 1.9, 0.6), soon = hold(t, 0.16, 1.7, 0.5); more('laugh', 0.75 * soon); a.gaze = { mixed: [a.gaze?.mixed ? a.gaze.mixed[a.gaze.mixed[2] > 0.5 ? 1 : 0] : a.gaze, 'child', a.gaze === 'child' ? 1 : smooth(soon)] }; if (n === 0) { arm(1, k, who === 'guru' ? HAATH.namaste(p, 1) : HAATH.wave(p, 1, t)); if (who === 'guru') arm(0, k, HAATH.namaste(p, 0)); a.roll += 0.06 * k; } else { if (t > 0.35) more('glad', hold(t - 0.35, 0.12, 0.5, 0.2)); a.roll += 0.1 * Math.sin(t * 7) * k; a.sink += 0.02 * k * (0.5 - 0.5 * Math.cos(t * 13)); arm(1, k, HELP.includes(who) ? HAATH.thumb(p, 1) : HAATH.heart(p, 1)); } }); }
    for (const q of [0, 1, 2]) this.of(`thing${q}`, (n, t) => { if (n) F2.thing[q] = { turn: Math.PI * 2 * smooth(t / 1.4), glow: hold(t, 0.12, 1.2, 0.5) }; else F2.thing[q] = { hop: Math.max(0, 0.09 * Math.sin(t * 9) * Math.exp(-t * 1.8)), rock: 0.16 * swing(t, 2.4, 1.6), glow: hold(t, 0.12, 0.9, 0.5) }; if (s.lids && s.lids[q] < 0.4) s.wob[q] = Math.max(s.wob[q], 1.6 * hold(t, 0.1, 0.6, 0.3)); });
    this.of('door', (n, t) => { F2.knock = Math.max(F2.knock, hold(t, 0.12, 1.4, 0.4)); if (!s.ask) return; const a = s.all[HELP[s.k]], p = this.play.P[HELP[s.k]]; a.arms[n ? 0 : 1].push([hold(t, 0.25, 1.9, 0.5), HAATH.wave(p, n ? 0 : 1, t)]); });
    this.of('bell', (n, t) => { if (s.bell) s.bell.shake = (n ? 0.7 : 0.45) * swing(t, n ? 4 : 3, 1.6); s.ring = Math.max(s.ring ?? 0, hold(t, 0.1, 1, 0.5)); }); this.of('car', (n, t) => { if (s.car) { if (n) s.car.hop = Math.max(0, 0.05 * Math.sin(t * 9) * Math.exp(-t * 2)); else s.car.beam = hold(t, 0.1, 0.25, 0.1) + hold(t - 0.5, 0.1, 0.25, 0.1); } }); this.of('board', (n, t) => { s.boardGlow = Math.max(s.boardGlow ?? 0, hold(t, 0.15, n ? 1.6 : 0.8, 0.5)); }); this.of('carrot', (n, t) => { s.carrotTurn = (n ? Math.PI * 2 * smooth(t / 1.2) : 0.6 * swing(t, 2.4, 1.6)); }); this.of('letter', (n, t) => { s.letterTip = (n ? 0.3 : 0.18) * swing(t, n ? 3 : 2, 1.8); }); this.of('fountain', (n, t) => { s.splash = { n, t }; });
  }
}
