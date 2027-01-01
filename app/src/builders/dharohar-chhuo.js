/**
 * What answers when a child touches it in "Monuments of India" (dharohar.js): a first and a second answer for everybody and everything; the voice goes on. (chhuo: touch!)
 *
 * The balls a ray meets and what was touched when are those of dharohar-touch.js. An answer is laid on top of what is going on anyway, from nothing back to nothing. Registers nothing.
 */
import { WHO } from './dharohar-acts.js';
import { HAATH } from './dharohar-haath.js';
import { VIEWS, seen } from './dharohar-nazar.js';
import { mix } from './dharohar-stuff.js';
import { Touch, hold } from './dharohar-touch.js';

/** Each building as something to touch: the ball stands on the line of sight, seven metres before the eyes, as wide as the building looks. */
const HOUSE = { taj: [0, 24, 0, 24], minar: [0, 30, 0, 14], dwar: [0, 20, 0, 17], minara: [0, 26, 0, 22], tat: [0, 11, 0, 13] };
export class Chhuo extends Touch {
  constructor(el, play) {
    super(el); this.play = play; const place = () => play.view?.place, room = (v, out) => { out.set(...v); play.here.localToWorld(out); return true; };
    for (const who of WHO) this.add(who, 0.23, (out) => { const p = play.P[who]; if (!p.done || !p.group.visible || !p.headTo) return false; out.copy(p.onHead(0, -0.5, 0.2)).applyMatrix4(p.group.matrix); play.here.localToWorld(out); return true; });
    this.add('building', 1, (out) => { const h = HOUSE[place()]; if (!h || !play.eyeAt) return false; room(h, out); const far = out.distanceTo(play.eyeAt); out.sub(play.eyeAt).multiplyScalar(7 / far).add(play.eyeAt); this.things.get('building').r = (h[3] * 7) / far; return true; });
    const thing = (n, r, where, at) => this.add(n, r, (out) => { if (!play.state || !where.includes(place())) return false; const v = at(); return v ? room(v, out) : false; });
    thing('pool', 0.42, ['taj'], () => [0.75, -0.2, play.eyeOwn[2] - 2.35]); thing('kite', 0.8, ['minar'], () => play.state.props.kite?.at); thing('hat', 0.26, ['minar'], () => { const h = play.goods.hat; return h?.visible && (play.state.props.hat?.fall ?? 0) > 0.98 ? [h.position.x, h.position.y + 0.05, h.position.z] : null; }); thing('birds', 0.55, ['minar', 'tat', 'minara'], () => { const f = play.flock(); return [f[0], f[2] + 0.2, f[1]]; }); thing('stone', 0.3, ['dwar'], () => { const [x, z] = seen(VIEWS[3], 2.12, 0.34), [u, w] = play.shift(VIEWS[3], play.worn()); return [x + u, 0.25, z + w]; }); thing('bangles', 0.55, ['minara'], () => { const [x, z] = seen(VIEWS[4], 3.7, -3.9), [u, w] = play.shift(VIEWS[4], play.worn()); return [x + u, 0.9, z + w]; });
    for (const k of [0, 1, 2]) thing(`boat${k}`, 2.2, ['tat'], () => { const b = play.state.props.boats?.[k]; return b ? [b.x, -1.2, b.z] : null; }); for (const k of [0, 1, 2, 3, 4]) { this.add(`photo${k}`, 0.17, (out) => { if (place() !== 'safar' || !play.goods.album.visible) return false; play.goods.photoAt(k, out); return true; }); thing(`small${k}`, 0.2, ['ghar'], () => play.sillAt?.(k)); } thing('bin', 0.24, ['ghar'], () => { const b = play.state.props.bin; return b ? [b.at[0], 0.3, b.at[1]] : null; });
  }
  /** Lay all answers on the state `s` of the story. */
  answer(s) {
    const { props: o } = s, { P } = this.play, step = s.i, up = (key, v) => { o[key] = Math.max(o[key] ?? 0, v); };
    WHO.forEach((who, j) => { const a = s.all[who], p = P[who]; if (!p.done) return; const F = a.face, side = j ? 0 : 0, more = (n, v) => { F[n] = Math.max(F[n] ?? 0, v); }; this.of(who, (n, t) => { const k = hold(t, 0.16, 1.7, 0.6); F.oh *= 1 - k; a.gaze = { mixed: [a.gaze, 'child', k] }; more('laugh', k); if (step === 3) F.laugh = Math.min(F.laugh, 0.45); if (n) { a.roll += 0.16 * k * Math.sin(t * 7); more('glad', hold(t, 0.2, 1.1, 0.3)); a.arms[side].push([k, HAATH.wave(p, side, t)], [0, HAATH.wave(p, side, t)]); } else { a.sink += 0.05 * k * Math.abs(Math.sin(t * 6.5)); a.arms[side].push([k, HAATH.thumb(p, side)]); } }); });
    this.of('building', (n, t) => { up('gleam', hold(t, 0.12, 1.5, 0.9)); o.gleamAt = n ? 1 - Math.min(1, t / 1.7) : Math.min(1, t / 1.7); });
    this.of('pool', (n, t) => { o.drop = { at: [n ? 0.2 : 0.95, this.play.eyeOwn[2] - (n ? 3.1 : 2.3)], age: t + 0.02, amp: Math.exp(-t * 0.6) * hold(t, 0.03, 3.4, 0.7) * (n ? 1.3 : 1) }; });
    this.of('kite', (n, t) => { if (!o.kite) return; const k = hold(t, 0.15, 1.6, 0.8); o.kite.lean = (o.kite.lean ?? 0) + (n ? 6.283 * Math.min(1, t / 1.2) : 0.7 * k * Math.sin(t * 6)); o.kite.at = [o.kite.at[0], o.kite.at[1] + (n ? -0.5 : -0.9) * k, o.kite.at[2]]; });
    this.of('birds', (n, t) => { const k = hold(t, 0.5, 2.4, 1.2); o.birds = mix(o.birds ?? 0, (o.birds ?? 0) > 0.5 && n ? 0.35 : 1, k); o.flown = (o.flown ?? 0) + (n ? 1 : 0) * k; }); this.of('hat', (n, t) => { if (!o.hat) return; const k = hold(t, 0.08, n ? 1.2 : 0.8, 0.3); o.hat.hop = (n ? 0.22 : 0.14) * k * Math.abs(Math.sin(t * 6)); o.hat.spin = n ? 6.283 * Math.min(1, t / 1.1) : 0; }); this.of('stone', (n, t) => { up('petals', hold(t, 0.15, 1.8, 0.8)); o.petalKind = n; }); this.of('bangles', (n, t) => { up(n ? 'jingle' : 'lampUp', hold(t, 0.12, 1.4, 0.8)); });
    for (const k of [0, 1, 2]) this.of(`boat${k}`, (n, t) => { const b = o.boats?.[k]; if (!b) return; const q = hold(t, 0.15, 2, 0.9); if (n) b.rock = q; else b.shine = Math.max(b.shine ?? 0, 1.6 * q); }); for (const k of [0, 1, 2, 3, 4]) { this.of(`photo${k}`, (n, t) => { if (!o.album) return; const q = hold(t, 0.14, 1.2, 0.5); o.album.shine[k] = Math.max(o.album.shine[k], (n ? 1.7 : 1.3) * q); o.album.wake[k] = Math.max(o.album.wake[k], q); }); this.of(`small${k}`, (n, t) => { if (o.glow) o.glow[k] = Math.max(o.glow[k], (n ? 1.6 : 1) * hold(t, 0.12, 1.4, 0.6)); }); } this.of('bin', (n, t) => { if (o.bin) { const q = hold(t, 0.1, 0.8, 0.4); o.bin.hop += (n ? 0.12 : 0.05) * q * Math.abs(Math.sin(t * 9)); } }); return s;
  }
}
