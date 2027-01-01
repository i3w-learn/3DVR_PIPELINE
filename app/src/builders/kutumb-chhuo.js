/**
 * What answers when a child touches it in "My family" (kutumb.js), and how: a first and a second answer for everybody and everything.
 *
 * The balls that a ray meets, and what was touched when, are those of phulwari-touch.js. An answer is laid on top of what somebody is doing anyway, from
 * nothing back to nothing; the voice goes on. Hands that hold somebody or something stay there: then only the face answers.
 */
import { WHO } from './kutumb-acts.js';
import { ROOM } from './kutumb-ghar.js';
import { HAATH } from './kutumb-haath.js';
import { clamp01, smooth } from './kutumb-stuff.js';
import { Touch, hold, swing } from './phulwari-touch.js';

const BALL = { dadi: 0.17, baby: 0.17, meena: 0.22, raju: 0.21, rani: 0.23 };
/** How long the plane flies when it is touched, and how long the cushion hides the baby. */
const ROUND = 2.6, PEEK = [0.35, 1.25, 1.75];

export class Chhuo extends Touch {
  /** `play`: the component: its people `P`, its room, the group `set`. */
  constructor(el, play) {
    super(el); this.play = play; for (const who of WHO) this.add(who, BALL[who] ?? 0.27, (out) => { const p = play.P[who], s = play.state?.all[who]; if (!p.done || !s?.here || !p.group.visible) return false; /* the middle between face and heart; of Rani behind the sofa only the head looks out */ const late = play.now?.i > 6; out.copy(p.onHead(0, who === 'rani' && late ? -0.3 : -1.0, 0.1)).applyMatrix4(p.group.matrix); if (late) out.x += who === 'rani' ? 0.05 : who === 'dadi' ? -0.05 : 0; /* grandmother sits before her: each answers where one sees them */ play.set.localToWorld(out); return true; });
    const thing = (n, r, at) => this.add(n, r, (out) => { if (!play.state) return false; const w = typeof at === 'function' ? at() : at; if (!w) return false; out.set(...w); play.set.localToWorld(out); return true; });
    thing('lamp', 0.24, [2.32, 1.74, ROOM.back + 0.25]); thing('swing', 0.4, [ROOM.swing[0], ROOM.swing[1] + 0.12, ROOM.swing[2]]); thing('frame', 0.42, ROOM.frame); thing('tulsi', 0.36, [ROOM.tulsi[0], 1.05, ROOM.tulsi[2]]); thing('cat', 0.2, [ROOM.chest + 0.17, 0.58, -3.3]); thing('plane', 0.13, () => { const w = play.cheez.plane; if (!w.visible) return null; const v = w.position.clone(); if (play.state.props.plane.fly === null) { /* before his hand and his lap */ const c = play.child(); v.lerp(new THREE.Vector3(...c), 0.24 / v.distanceTo(new THREE.Vector3(...c))); } return v.toArray(); }); thing('yours', 0.34, () => (play.state.props.yours > 0.5 ? play.waits() : null));
  }
  /** Lay all answers on the state `s` of the story. */
  answer(s) {
    const { props } = s;
    for (const who of WHO) { const a = s.all[who], p = this.play.P[who]; if (!a.here || !p.done) continue; const F = a.face, more = (n, v) => { F[n] = Math.max(F[n] ?? 0, v); }, /* a hand that lies on something may leave it for an answer; one that holds or gives may not */ free = (i) => (this.play.story.busy(who, i, s) ? 0 : 1), arm = (i, k, how) => { a.arms[i].push([k * free(i), how]); };
      this.of(who, (n, t) => {
        const k = hold(t, 0.3, 1.9, 0.6), soon = hold(t, 0.16, 1.7, 0.5), glad = (at) => { if (t > at) more('glad', hold(t - at, 0.12, 0.5, 0.2)); }; more('smile', 1.0 * soon); a.gaze = { mixed: [a.gaze?.mixed ? a.gaze.mixed[2] > 0.5 ? a.gaze.mixed[1] : a.gaze.mixed[0] : a.gaze, 'child', a.gaze === 'child' ? 1 : smooth(soon)] };
        if (who === 'meena') { if (n === 0) { arm(1, k, HAATH.wave(p, 1, t, a.fly?.sits > 0.5 ? { wide: 0.04, high: 0.66 } /* over Raju's head, not before it */ : {})); more('laugh', 0.6 * soon); } else { a.sink += 0.05 * k * (0.5 - 0.5 * Math.cos(t * 9)); more('laugh', soon); glad(0.4); a.roll += 0.1 * Math.sin(t * 6) * k; } }
        else if (who === 'mother') { if (n === 0) { arm(1, k, HAATH.heart(p, 1)); more('laugh', 0.4 * soon); glad(0.6); a.roll += 0.08 * k; } else { arm(1, k, HAATH.wide(p, 1)); more('laugh', 0.6 * soon); a.bow += 0.06 * k; } }
        else if (who === 'father') { if (n === 0) { more('puff', soon * (0.5 + 0.5 * Math.sin(t * 17))); F.kiss = Math.max(F.kiss, 0.5 * soon * (0.5 - 0.5 * Math.sin(t * 17))); more('browUp', 0.8 * soon); a.roll += 0.05 * Math.sin(t * 8.5) * soon; } else { arm(1, k, HAATH.thumb(p, 1)); arm(0, k, HAATH.thumb(p, 0)); more('laugh', 0.6 * soon); } }
        else if (who === 'dadi') { if (n === 0) { arm(0, k, HAATH.namaste(p, 0)); arm(1, k, HAATH.namaste(p, 1)); a.bow += 0.12 * k; glad(0.6); } else { arm(1, k, { ...HAATH.wave(p, 1, 0, { wide: 0.1, high: 0.25 }) }); more('laugh', 0.5 * soon); a.roll += 0.06 * Math.sin(t * 4) * k; } }
        else if (who === 'dada') { if (n === 0) { arm(1, k, HAATH.brim(p, 1)); props.glasses = Math.max(props.glasses, hold(t, 0.4, 1.5, 0.35)); more('browUp', 0.9 * soon); a.nod += 0.1 * k; } else { more('laugh', soon); glad(0.5); a.sink += 0.02 * k * (0.5 - 0.5 * Math.cos(t * 15)); a.bow += -0.08 * k; } }
        else if (who === 'raju') { if (n === 0 && props.plane.fly === null) { props.plane.fly = t > 0.12 && t < ROUND ? (t - 0.12) / (ROUND - 0.12) : null; props.plane.lap = (props.plane.lap ?? 0) * (1 - hold(t, 0.12, ROUND - 0.3, 0.3)); arm(1, hold(t, 0.14, ROUND - 0.1, 0.5), HAATH.high(p, 1, -0.07)); more('laugh', 0.7 * soon); } else { a.roll += 0.12 * Math.sin(t * 7) * k; a.sink += 0.03 * k * (0.5 - 0.5 * Math.cos(t * 14)); a.side += 0.05 * Math.sin(t * 7) * k; arm(0, k, HAATH.up(p, 0)); more('laugh', soon); glad(0.7); } }
        else if (who === 'rani') { if (n === 0) { /* once round herself, if she stands; the plait flies */ const turn = Math.PI * 2 * smooth(clamp01((t - 0.1) / 1.3)); if (this.play.story.stands(who, s)) a.spin = (a.spin ?? 0) + turn; arm(0, hold(t, 0.2, 1.2, 0.4), HAATH.wide(p, 0)); arm(1, hold(t, 0.2, 1.2, 0.4), HAATH.wide(p, 1)); more('laugh', 0.6 * soon); } else { arm(1, k, HAATH.wave(p, 1, t)); more('laugh', 0.7 * soon); } }
        else if (n === 0) { more('laugh', soon); glad(0.25); a.roll += 0.1 * Math.sin(t * 9) * k; a.sink -= 0.012 * k * (0.5 - 0.5 * Math.cos(t * 16)); } else if (props.cushion > 0.98) { /* peekaboo: the cushion comes up before him and falls again */ const q = smooth(clamp01(t / PEEK[0])) * (1 - smooth(clamp01((t - PEEK[1]) / (PEEK[2] - PEEK[1])))); props.cushion = 1 - q; more('laugh', 0.9 * hold(t - 1.2, 0.2, 1.6, 0.5) * (t > 1.2 ? 1 : 0)); for (const j of [0, 1]) a.arms[j].push([t > 1.2 ? hold(t - 1.2, 0.25, 0.9, 0.4) : 0, HAATH.up(p, j)]); } else { more('laugh', soon); }
      }); }
    this.of('plane', (n, t) => { if (props.plane.fly !== null) return; if (n === 0) { if (t > 0.05 && t < ROUND) { props.plane.fly = (t - 0.05) / (ROUND - 0.05); s.all.raju.arms[1].push([hold(t, 0.14, ROUND - 0.1, 0.5), HAATH.high(this.play.P.raju, 1, -0.07)]); s.all.raju.face.laugh = Math.max(s.all.raju.face.laugh, 0.7 * hold(t, 0.2, 2, 0.5)); } } else props.plane.wag = 0.9 * swing(t, 2.2, 1.2); });
    this.of('cat', (n, t) => { const k = hold(t, 0.18, 2.6, 0.8); if (n === 0) props.cat = Math.max(props.cat ?? 0, k); else { props.cat = Math.max(props.cat ?? 0, k); props.stretch = Math.max(props.stretch ?? 0, hold(t, 0.4, 1.5, 0.7)); } });
    props.swing = 0; this.of('swing', (n, t) => { props.swing += (n ? 0.42 : 0.26) * swing(t, 0.62, 0.7); }); this.of('lamp', (n, t) => { props.lamp += (n ? 0.9 : 0.5) * hold(t, 0.12, 1.8, 0.8) * (n ? 0.7 + 0.3 * Math.sin(t * 9) : 1); }); this.of('frame', (n, t) => { props.frame = Math.max(props.frame, hold(t, 0.14, n ? 2.4 : 1.5, 0.7)); if (n) props.frame *= 0.75 + 0.25 * Math.cos(t * 8); }); props.leaf = 0; this.of('tulsi', (n, t) => { props.leaf += (n ? 1.6 : 1) * hold(t, 0.12, 1.4, 1.1); }); props.wave = 0; this.of('yours', (n, t) => { props.wave += (n ? -1 : 1) * swing(t, 0.9, 1.1); }); return s;
  }
}
