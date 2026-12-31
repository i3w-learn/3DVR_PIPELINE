/**
 * What answers when a child touches it in "Naming words" (dhalaan.js), and how: a first and a second answer for everybody and everything.
 *
 * The balls that a ray meets, and what was touched when, are those of phulwari-touch.js. An answer is laid on top of what is going on anyway, from nothing back
 * to nothing; the voice goes on. (chhuo: touch!)
 */
import { BELL, inside, slope } from './dhalaan-jagah.js';
import { BALL } from './dhalaan-cheez.js';
import { HAATH } from './dhalaan-haath.js';
import { WHO } from './dhalaan-log.js';
import { clamp01, smooth } from './dhalaan-stuff.js';
import { Touch, hold } from './phulwari-touch.js';

export class Chhuo extends Touch {
  /** `play`: the component: people `P`, animals `A`, the group `here` in which they stand, the step it is in (`now`). */
  constructor(el, play) {
    super(el); this.play = play; const step = () => play.now?.i ?? -1, room = (out, at) => { if (!at) return false; out.set(...at); play.here.localToWorld(out); return true; };
    for (const who of WHO) this.add(who, who === 'gauri' ? 0.22 : 0.26, (out) => { const p = play.P[who], s = play.state?.all[who]; if (!p.done || !s?.here || !s.near || !p.group.visible || !p.headTo) return false; out.copy(p.onHead(0, -0.5, 0.2)).applyMatrix4(p.group.matrix); play.here.localToWorld(out); return true; });
    this.add('gai', 0.42, (out) => { const a = play.A.gai; if (!a.built || !a.space.visible) return false; out.copy(a.spot('chest', [0, 1.0, 0.35])); play.here.localToWorld(out); return true; }); this.add('moti', 0.24, (out) => { const a = play.A.moti; if (!a.built || !a.space.visible) return false; out.copy(a.spot('chest', [0, 0.40, 0.12])); play.here.localToWorld(out); return true; });
    this.add('ball', 0.24, (out) => room(out, play.state?.props.ball?.at)); this.add('bag', 0.28, (out) => { const b = play.state?.props.bag; return b ? room(out, [b.at[0], b.at[1] + 0.24, b.at[2]]) : false; });
    this.add('bell', 0.5, (out) => ([0, 1, 3, 5, 9].includes(step()) ? room(out, inside('school', [BELL[0], BELL[1] - 0.1, BELL[2]])) : false)); this.add('school', 1.0, (out) => (step() === 5 ? room(out, inside('school', [1.9, 1.3, 1.0])) : false)); this.add('gate', 0.7, (out) => (step() === 7 || step() === 8 ? room(out, inside('park', [0, step() === 8 ? 2.95 : 1.2, 0.1])) : false)); this.add('slide', 0.42, (out) => (step() === 6 ? room(out, inside('park', slope(0.25))) : false)); this.add('clinic', 0.55, (out) => (step() === 2 || step() === 4 ? room(out, inside('clinic', [1.75, 1.45, 0.6])) : false));
    for (let k = 0; k < 4; k += 1) this.add(`page${k}`, 0.24, (out) => { const p = play.album?.pages[k]?.page; if (!p || !play.album.group.visible) return false; p.getWorldPosition(out); return true; });
  }
  answer(s) {
    const { props: o } = s, { P } = this.play, die = (t, fast, slow) => Math.sin(t * fast) * Math.exp(-t * slow);
    for (const who of WHO) { const a = s.all[who], p = P[who]; if (!a.here || !p.done) continue; const F = a.face, more = (n, v) => { F[n] = Math.max(F[n] ?? 0, v); }; this.of(who, (n, t) => { const k = hold(t, 0.2, 1.9, 0.6), soon = hold(t, 0.14, 1.7, 0.5); a.gaze = { mixed: [a.gaze?.mixed ? a.gaze.mixed[a.gaze.mixed[2] > 0.5 ? 1 : 0] : a.gaze, 'child', smooth(soon)] }; more('laugh', 0.8 * soon); if (n === 0) { a.arms[who === 'gauri' ? 0 : 1].push([k, HAATH.wave(p, who === 'gauri' ? 0 : 1, t)]); a.roll += 0.08 * Math.sin(t * 5) * k; } else { for (const i of [0, 1]) a.arms[i].push([k, HAATH.namaste(p, i)]); a.nod += 0.14 * k * Math.max(0, Math.sin(t * 5)); more('glad', t > 0.4 ? hold(t - 0.4, 0.12, 0.45, 0.2) : 0); } }); }
    if (s.beasts.gai) this.of('gai', (n, t) => { const k = hold(t, 0.18, 1.9, 0.6), p = s.beasts.gai; o.ding = Math.max(o.ding ?? 0, 2 * k); if (n) { p.jaw = Math.max(p.jaw, 0.6 * hold(t, 0.2, 1.1, 0.4)); p.head = [p.head[0], p.head[1] - 0.30 * k, p.head[2]]; } else { p.head = [p.head[0], p.head[1] + 0.22 * k * Math.sin(t * 8), p.head[2] + 0.1 * k]; } p.earL = [p.earL[0] + 0.35 * k, p.earL[1], p.earL[2]]; p.earR = [p.earR[0] + 0.35 * k, p.earR[1], p.earR[2]]; });
    if (s.beasts.moti) this.of('moti', (n, t) => { const k = hold(t, 0.14, 1.7, 0.5), p = s.beasts.moti; if (n) { p.y += 0.09 * Math.abs(die(t, 9, 1.6)); p.shake = Math.max(p.shake, 0.6 * k); } else { p.head = [p.head[0], p.head[1] - 0.1 * k, p.head[2] + 0.34 * k * Math.sin(t * 4)]; p.earL = [p.earL[0] + 0.4 * k, 0, 0]; p.earR = [p.earR[0] + 0.4 * k, 0, 0]; } });
    if (o.ball) this.of('ball', (n, t) => { const y = (n ? 0.42 : 0.20) * Math.abs(die(t, 7, 1.7)); o.ball.at = [o.ball.at[0], o.ball.at[1] + y, o.ball.at[2]]; o.ball.roll += (n ? 6.28 : 3.14) * smooth(clamp01(t / 1.4)) * 2; void BALL; });
    if (o.bag) this.of('bag', (n, t) => { if (n) o.bag.yaw += 0.35 * die(t, 11, 2); else { o.bag.at = [o.bag.at[0], o.bag.at[1] + 0.07 * Math.abs(die(t, 8, 2)), o.bag.at[2]]; o.bag.out = Math.max(o.bag.out, 1.6 * hold(t, 0.2, 1.4, 0.5)); } });
    /* the slide: first the boy throws up his arms, then all three wave */ this.of('slide', (n, t) => { const k = hold(t, 0.14, 1.7, 0.5); for (const who of n ? ['monu', 'gauri'] : ['monu']) { const a = s.all[who]; if (!a.here || !P[who].done) continue; a.face.laugh = Math.max(a.face.laugh ?? 0, 0.85 * k); for (const i of n ? [1] : [0, 1]) a.arms[i].push([k, n ? HAATH.wave(P[who], i, t) : HAATH.up(P[who], i)]); } });
    this.of('bell', (n, t) => { o.bell = Math.max(o.bell ?? 0, hold(t, 0.1, n ? 2.8 : 1.6, 0.9)); }); this.of('school', (n, t) => { if (n) o.door = 1 - 0.9 * hold(t, 0.4, 1.2, 0.8); else o.lamps[1] = Math.max(o.lamps[1], 0.5 + 1.3 * hold(t, 0.12, 1.8, 0.7)); }); this.of('gate', (n, t) => { if (n) o.swing = 0.7 * Math.sin(t * 4.2) * hold(t, 0.3, 3, 0.9) + (o.swing ?? 0) * (1 - hold(t, 0.3, 3, 0.9)); else o.gate = (o.gate ?? 0) - 0.3 * Math.abs(die(t, 7, 1.2)); }); this.of('clinic', (n, t) => { o.lamps[2] = Math.max(o.lamps[2], 0.4 + (n ? 0.6 + 0.6 * Math.sin(t * 9) : 1.2) * hold(t, 0.1, 1.9, 0.7)); });
    return s;
  }
  /** What a touch on the album adds: how far page `k` stands out, and its two pictures hop. */
  page(k) { let lit = 0; const hop = [0, 0]; this.of(`page${k}`, (n, t) => { lit = Math.max(lit, hold(t, 0.14, 1.5, 0.5)); for (const q of [0, 1]) hop[q] = Math.max(hop[q], n ? Math.abs(Math.sin(Math.min(1, clamp01((t - q * 0.2) / 1.3)) * Math.PI * 2)) : Math.sin(clamp01(t / 0.7) * Math.PI)); }); return { lit, hop }; }
}
