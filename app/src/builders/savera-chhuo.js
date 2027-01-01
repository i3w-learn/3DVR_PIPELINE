/**
 * What answers when a child touches it in "Sight words" (savera.js), and how: a first and a second answer for everybody and everything.
 *
 * The balls that a ray meets, and what was touched when, are in savera-sparsh.js. An answer is laid on top of what is going on anyway, from nothing back to
 * nothing; the voice goes on. (chhuo: touch!)
 */
import { HAATH } from './savera-haath.js';
import { WHO } from './savera-log.js';
import { clamp01, smooth } from './savera-stuff.js';
import { Touch, hold } from './savera-sparsh.js';

export class Chhuo extends Touch {
  constructor(el, play) {
    super(el); this.play = play; const room = (out, at) => { if (!at) return false; out.set(...at); play.here.localToWorld(out); return true; };
    for (const who of WHO) this.add(who, 0.22, (out) => { const p = play.P[who], s = play.state?.all[who]; if (!p.done || !s?.here || !p.group.visible || !p.headTo) return false; out.copy(p.onHead(0, -0.5, 0.2)).applyMatrix4(p.group.matrix); play.here.localToWorld(out); return true; });
    for (const [n, h, r] of [['moti', 0.40, 0.24], ['billi', 0.22, 0.24]]) this.add(n, r, (out) => { const a = play.A[n]; if (!a.built || !a.space.visible) return false; if (play.state?.beasts[n]?.cut) out.copy(a.spot('head', a.body.at.head)); else out.copy(a.spot('chest', [0, h, 0.08])); play.here.localToWorld(out); return true; });
    for (const [n, r, up] of [['ball', 0.26, 0], ['bag', 0.19, 0.14], ['kite', 0.3, 0], ['plane', 0.2, 0], ['chalk', 0.17, 0.16]]) this.add(n, r, (out) => { const b = play.state?.props[n]; return b ? room(out, [b.at[0], b.at[1] + up, b.at[2]]) : false; });
    this.add('word', 0.34, (out) => { const b = play.bigAt; if (!b || play.bigK < 0.9) return false; out.set(...b); play.root.localToWorld(out); return true; });
  }
  answer(s) {
    const { props: o } = s, { P } = this.play, die = (t, fast, slow) => Math.sin(t * fast) * Math.exp(-t * slow);
    for (const who of WHO) { const a = s.all[who], p = P[who]; if (!a.here || !p.done) continue; const F = a.face, side = who === 'guddi' ? 1 : 0; this.of(who, (n, t) => { const k = hold(t, 0.2, 1.9, 0.6), soon = hold(t, 0.14, 1.7, 0.5); a.gaze = { mixed: [a.gaze?.mixed ? a.gaze.mixed[a.gaze.mixed[2] > 0.5 ? 1 : 0] : a.gaze, 'child', smooth(soon)] }; F.laugh = Math.max(F.laugh, 0.8 * soon); if (n === 0) { a.arms[side].push([k, HAATH.wave(p, side, t)]); a.roll += 0.08 * Math.sin(t * 5) * k; } else { for (const i of [0, 1]) a.arms[i].push([k, HAATH.namaste(p, i)]); a.nod += 0.14 * k * Math.max(0, Math.sin(t * 5)); } }); }
    if (s.beasts.moti) this.of('moti', (n, t) => { const k = hold(t, 0.14, 1.7, 0.5), p = s.beasts.moti; if (n) { p.y += 0.09 * Math.abs(die(t, 9, 1.6)); p.shake = Math.max(p.shake, 0.6 * k); } else { p.head = [p.head[0], p.head[1] - 0.1 * k, p.head[2] + 0.34 * k * Math.sin(t * 4)]; p.earL = [p.earL[0] + 0.4 * k, 0, 0]; p.earR = [p.earR[0] + 0.4 * k, 0, 0]; } });
    if (s.beasts.billi) this.of('billi', (n, t) => { const k = hold(t, 0.2, 1.7, 0.6), p = s.beasts.billi; if (n) { p.jaw = Math.max(p.jaw, 0.6 * hold(t, 0.2, 0.7, 0.4)); p.head = [p.head[0], p.head[1] - 0.2 * k, p.head[2]]; } else { p.eyes = { ...p.eyes, lid: Math.max(p.eyes.lid, 0.8 * hold(t, 0.3, 0.9, 0.3)) }; p.head = [p.head[0], p.head[1], p.head[2] + 0.28 * k]; } });
    for (const n of ['ball', 'bag', 'kite', 'plane', 'chalk']) if (o[n]) this.of(n, (m, t) => { const q = o[n]; if (n === 'chalk') q.lit = Math.max(q.lit, hold(t, 0.1, 1.2, 0.5)); if (m && n === 'chalk') q.roll = 0.12 * die(t, 11, 2); else if (m) q.roll = (q.roll ?? 0) + 6.283 * smooth(clamp01(t / 1.3)); else q.at = [q.at[0], q.at[1] + (n === 'ball' ? 0.3 : 0.12) * Math.abs(die(t, 7, 1.7)), q.at[2]]; });
    return s;
  }
  /** What a touch on the large word does to its letter `i` of `many`: it hops, or bows. */
  letter(i) { let up = 0, turn = 0; this.of('word', (n, t) => { const k = clamp01((t - i * 0.16) / 0.55); if (n) turn += 0.22 * Math.sin(k * Math.PI * 2) * (1 - k); else up += 0.12 * Math.sin(Math.PI * k); }); return { up, turn }; }
}
