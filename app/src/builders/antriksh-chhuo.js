/**
 * What answers when a child touches it in "Sun, moon and earth" (antriksh.js), and how: a first and a second answer for everybody and everything.
 *
 * The balls that a ray meets, and what was touched when, are those of phulwari-touch.js. An answer is laid on top of what goes on anyway, from nothing back to
 * nothing. The sky stays true: a touched Earth turns only forward, a touched Moon only goes on along its way, both by whole turns, and what is lit follows.
 */
import { HAATH } from './antriksh-haath.js';
import { LAMPS } from './antriksh-chhat.js';
import { TAU, smooth } from './antriksh-stuff.js';
import { Touch, hold, swing } from './phulwari-touch.js';

export class Chhuo extends Touch {
  /** `play`: the component: its people `P`, its sky, its place. */
  constructor(el, play) {
    super(el); this.play = play; const of = (n) => (out) => { const g = play.gole[n].group, s = play.sky?.[n]; if (!s || !g.visible || g.scale.x < 0.02 || play.mood?.on > 0.5) return false; out.set(...s.at); const eye = play.eyeAt(), l = out.distanceTo(eye); /* on the side of the child, so that a ball behind another does not answer for it */ out.lerp(eye, (s.r * 0.75) / l); return true; };
    this.add('sun', 0.3, of('sun')); this.add('earth', 0.3, of('earth')); this.add('moon', 0.12, of('moon'));
    this.add('real', 2.6, (out) => { if (!(play.sky?.real > 0.6)) return false; out.copy(play.real.group.position); return true; });
    for (const [w, r] of [['tara', 0.23], ['nana', 0.24]]) this.add(w, r, (out) => { const p = play.P[w]; if (!p.done) return false; const v = p.toRoom(p.onHead(0, -0.9, 0.1).toArray()), o = play.place.isle.position; out.set(v[0] + o.x, v[1] + o.y, v[2] + o.z); return true; });
    this.add('cat', 0.17, (out) => { out.set(3.16, 0.64, -2.68); return true; }); this.add('scope', 0.17, (out) => { const o = play.place.isle.position; out.set(2.42 + o.x, 0.78 + o.y, -2.3 + o.z); return true; });
    this.add('kite', 0.21, (out) => { const k = play.small.kite; if (!k.visible) return false; out.set(0, 0.75, 0).applyMatrix4(k.matrixWorld); return true; });
    LAMPS.forEach(([x, y, z], n) => this.add(`lamp${n}`, 0.13, (out) => { out.set(x, y, z); return true; }));
  }
  tick(sec) { const s = this.play.sky; if (s) { this.things.get('sun').r = s.sun.r * 0.8; this.things.get('earth').r = s.earth.r * 0.75; this.things.get('moon').r = Math.max(0.07, s.moon.r * 0.85); } super.tick(sec); }
  /** What a touch adds to the sky: how far the Earth turns on and the Moon goes on (whole turns, forward), and how near its way is drawn (`close`). */
  sky() {
    const o = { turn: 0, push: 0, close: 0, home: 0, flare: 0, wide: 0, own: 0, halo: 0, hop: 0 }; const far = (t, long) => smooth(t / long);
    this.of('earth', (n, t) => { o.turn += TAU * far(t, 3.9); if (n) o.home = Math.max(o.home, hold(t, 0.3, 3, 0.9)); }); const { now, plan } = this.play, go = (n, t) => { /* in the end of step 9 the Earth is about to go up: the Moon only hops */ if (now?.i === 8 && now.t - t > plan.steps[8].length - 1.3) return; o.push += TAU * far(t - 0.05, 3.9); o.close = Math.max(o.close, hold(t, 0.35, 3.3, 0.7)); if (n) { o.halo = Math.max(o.halo, hold(t, 0.25, 3, 0.9)); } };
    this.of('moon', (n, t) => { go(n, t); o.hop = Math.max(o.hop, hold(t, 0.12, n ? 2.4 : 1.2, 1.2)); o.kind = n; o.t = t; }); this.of('real', (n, t) => { if (n) { o.halo = Math.max(o.halo, hold(t, 0.2, 2.2, 1.2)); o.beat = 0.5 + 0.5 * Math.cos(t * 7); } else go(1, t); });
    this.of('sun', (n, t) => { if (n) o.wide = Math.max(o.wide, hold(t, 0.35, 1.8, 1.6)); else { o.flare = Math.max(o.flare, hold(t, 0.55, 1.9, 1.5)); o.own = Math.floor((this.things.get('sun').times + 1) / 2); } }); return o;
  }
  /** Lay the answers of the two people on what they do. */
  answer(all) {
    for (const w of ['tara', 'nana']) this.of(w, (n, t) => {
      const a = all[w], p = this.play.P[w], k = hold(t, 0.28, 1.9, 0.6), soon = hold(t, 0.14, 1.9, 0.5), arm = (i, how) => { if (!a.spun) a.arms[i].push([k, how]); }, more = (name, v) => { a.face[name] = Math.max(a.face[name] ?? 0, v); }; more('smile', 1.2 * soon); a.look = { mixed: [a.look, 'child', a.spun > 0.4 ? 0 : soon] };
      if (w === 'tara') { if (n === 0) { arm(1, HAATH.wave(p, 1, t)); more('laugh', 0.7 * soon); } else { for (const i of [0, 1]) arm(i, HAATH.up(p, i)); more('laugh', soon); a.sink += 0.035 * k * (0.5 - 0.5 * Math.cos(t * 9)); a.roll += 0.08 * Math.sin(t * 6) * k; } }
      else if (n === 0) { for (const i of [0, 1]) arm(i, HAATH.namaste(p, i)); a.lean += 0.1 * k; more('glad', hold(t - 0.6, 0.15, 0.45, 0.2) * (t > 0.6 ? 1 : 0)); } else { arm(1, HAATH.heart(p, 1)); more('laugh', 0.9 * soon); a.lean += 0.02 * Math.sin(t * 13) * k; a.roll += 0.06 * k; }
    });
    return all;
  }
  /** How the cat, the telescope, the kite and the lamps answer. */
  things_() {
    const o = { cat: [0, 0, 0, 0], scope: [0, 0], kite: [0, 0], lamps: [0, 0, 0, 0, 0] }; this.of('cat', (n, t) => { const k = hold(t, 0.16, 2.2, 0.8); o.cat[0] += k; if (n) o.cat[2] += hold(t, 0.35, 1.3, 0.7); else o.cat[1] += 0.3 * Math.sin(t * 5) * k; o.cat[3] += Math.sin(t * 7) * k; });
    this.of('scope', (n, t) => { if (n) o.scope[0] += 0.7 * swing(t, 0.5, 0.7); else { o.scope[1] += -0.42 * hold(t, 0.4, 1.8, 1.0); o.scope[0] += 0.35 * hold(t, 0.5, 1.8, 1.0); } }); this.of('kite', (n, t) => { if (n) o.kite[0] += 0.6 * swing(t, 1.6, 1.0); else o.kite[1] += TAU * smooth(t / 1.5); }); LAMPS.forEach((_, i) => this.of(`lamp${i}`, (n, t) => { o.lamps[i] += hold(t, 0.12, n ? 2.3 : 1.2, 0.9) * (n ? 0.55 + 0.45 * Math.sin(t * 11) : 0.8); })); return o;
  }
}
