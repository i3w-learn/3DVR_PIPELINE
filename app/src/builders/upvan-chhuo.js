/**
 * What answers when a child touches it in "Picture talk: the park" (upvan.js), and how: a first and a second answer for everybody and everything. An answer is laid
 * on top of what is going on anyway, from nothing back to nothing; the voice goes on. The balls that a ray meets are in upvan-sparsh.js. (chhuo: touch!)
 */
import { HAATH } from './upvan-haath.js';
import { WHO } from './upvan-log.js';
import { BED, CART, FOUNTAIN, SEESAW, SLIDE } from './upvan-naksha.js';
import { Touch, hold } from './upvan-sparsh.js';
import { clamp01, smooth } from './upvan-stuff.js';

const FREE = { guddi: [], monu: [], golu: [], gauri: [], kaka: [0], aman: [0], didi: [1], mali: [0], tara: [1], veer: [] };
export class Chhuo extends Touch {
  constructor(el, play) {
    super(el); this.play = play; this.eye = play.eyeAt ??= new THREE.Vector3(0, 1.15, 0); const room = (out, at) => { if (!at) return false; out.set(...at); play.here.localToWorld(out); return play.ahead(out); };
    for (const who of WHO) this.add(who, 0.22, (out) => { const p = play.P[who]; if (!p.done || !p.group.visible || !p.headTo) return false; out.copy(p.onHead(0, -0.5, 0.2)).applyMatrix4(p.group.matrix); play.here.localToWorld(out); return true; });
    this.add('moti', 0.24, (out) => { const a = play.A.moti; if (!a.built || !a.space.visible) return false; out.copy(a.spot('chest', [0, 0.40, 0.08])); play.here.localToWorld(out); return true; });
    this.add('fountain', 0.55, (out) => room(out, [FOUNTAIN.at[0], 1.0, FOUNTAIN.at[2] + 0.9])); this.add('kite', 0.5, (out) => room(out, play.state?.props.kite)); this.add('cart', 0.30, (out) => room(out, [CART.at[0], 0.62, CART.at[2] + 0.3])); this.add('slide', 0.26, (out) => room(out, [SLIDE.at[0] - 0.9, 0.62, SLIDE.at[2] + 0.45])); this.add('seesaw', 0.22, (out) => room(out, [SEESAW.at[0], 0.42, SEESAW.at[2] + 0.1])); this.add('flowers', 0.26, (out) => room(out, [BED.at[0] - 0.1, 0.16, BED.at[2] + 0.1])); this.add('balloons', 0.34, (out) => play.balloons.visible && room(out, [6.1, 1.75, -9.5])); this.add('birds', 0.35, (out) => ![5, 6].includes(play.now?.i) && room(out, play.birdsAt));
  }
  answer(s) {
    const { props: o } = s, { P } = this.play, die = (t, fast, slow) => Math.sin(t * fast) * Math.exp(-t * slow);
    for (const who of WHO) { const a = s.all[who], p = P[who]; if (!p.done) continue; const F = a.face, free = FREE[who]; this.of(who, (n, t) => { const k = hold(t, 0.2, 1.9, 0.6), soon = hold(t, 0.14, 1.7, 0.5); a.gaze = { mixed: [a.gaze?.mixed ? a.gaze.mixed[a.gaze.mixed[2] > 0.5 ? 1 : 0] : a.gaze, 'child', smooth(soon)] }; F.laugh = Math.max(F.laugh, 0.85 * soon); if (n === 0) { for (const i of free) a.arms[i].push([k, HAATH.wave(p, i, t)]); a.roll += 0.10 * Math.sin(t * 5) * k; } else { a.nod += 0.16 * k * Math.max(0, Math.sin(t * 5)); F.glad = Math.max(F.glad, 0.9 * hold(t, 0.3, 1.0, 0.3)); } }); }
    if (s.dog) this.of('moti', (n, t) => { const k = hold(t, 0.14, 1.7, 0.5), p = s.dog; if (n === 0) { const b = Math.abs(Math.sin(t * 7)) * hold(t, 0.05, 1.0, 0.3); p.jaw = Math.max(p.jaw, 0.75 * b); p.neck = [p.neck[0], p.neck[1] - 0.22 * k]; p.head = [p.head[0], p.head[1] - 0.15 * k - 0.1 * b, p.head[2]]; } else { p.head = [p.head[0], p.head[1], p.head[2] + 0.34 * k * Math.sin(t * 4)]; p.earL = [p.earL[0] + 0.4 * k, 0, 0]; p.earR = [p.earR[0] + 0.4 * k, 0, 0]; p.tail = [p.tail[0] + 0.3 * k, p.tail[1] * (1 + k)]; } });
    this.of('fountain', (n, t) => { o.jet = Math.max(o.jet, (n ? 1.35 : 1.1) * hold(t, 0.5, 1.6, 1.2)); if (n) o.jet += 0.2 * die(t, 9, 1); }); this.of('kite', (n, t) => { const k = hold(t, 0.3, 1.6, 1.0); if (n) o.spin = 6.2832 * smooth(clamp01(t / 1.6)); else o.kite = [o.kite[0], o.kite[1] + 0.45 * k, o.kite[2]]; }); this.of('birds', (n, t) => { o.fly = { k: hold(t, 0.9, 2.6, 1.3), t, n }; }); /* things that stand fast answer with light and with those who play on them */ const spots = o.spots = [];
    this.of('cart', (n, t) => { if (n) o.rocks = 0.035 * die(t, 16, 2.2) * hold(t, 0.1, 1.6, 0.6); else o.hops = 0.06 * Math.abs(Math.sin(t * 7)) * Math.exp(-t * 1.6) * hold(t, 0.05, 1.8, 0.5); const k = hold(t, 0.3, 1.5, 0.6); s.all.kaka.nod += 0.12 * k * Math.max(0, Math.sin(t * 5)); s.all.kaka.face.laugh = Math.max(s.all.kaka.face.laugh, 0.8 * k); spots.push([CART.at[0], 1.0, CART.at[2] + 0.5, 0.9, 0.5 * k]); });
    this.of('slide', (n, t) => { const k = clamp01(t / 1.3), e = smooth(k), far = n ? 1 - e : e; spots.push([SLIDE.at[0] - 0.1 - 1.7 * far, 1.10 - 0.85 * far, SLIDE.at[2] + 0.25, 0.5, 0.8 * hold(t, 0.12, 1.2, 0.5)]); const a = s.all.monu; a.face.laugh = Math.max(a.face.laugh, 0.85 * hold(t, 0.2, 1.8, 0.6)); });
    this.of('seesaw', (n, t) => { const k = hold(t, 0.25, 1.7, 0.6); for (const [who, q] of [['golu', 1], ['gauri', -1]]) { const a = s.all[who]; a.face.laugh = Math.max(a.face.laugh, 0.9 * k); if (n) a.roll += 0.14 * q * k * Math.sin(t * 5); else a.nod += 0.15 * k * Math.max(0, Math.sin(t * 5)); } spots.push([SEESAW.at[0], 0.7, SEESAW.at[2] + 0.3, n ? 1.1 : 0.6, 0.45 * k]); });
    this.of('flowers', (n, t) => { if (n) spots.push([BED.at[0], 0.3, BED.at[2] + 0.3, 0.8, 0.6 * hold(t, 0.2, 1.4, 0.8)]); o.lift = (o.lift ?? 1) * (1 + (n ? 0.16 : 0.30) * die(t, n ? 5 : 9, 1.5) * hold(t, 0.05, 2.2, 0.6)); });
    this.of('balloons', (n, t) => { o.float = n ? [0, 0.22 * hold(t, 0.6, 1.6, 1.2), 0] : [0.9 * die(t, 6, 1.1) * hold(t, 0.05, 2.6, 0.8), 0, 0]; }); return s;
  }
}
