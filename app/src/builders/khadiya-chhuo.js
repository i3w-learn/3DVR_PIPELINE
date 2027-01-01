/**
 * What answers when a child touches it in "Things in our classroom" (khadiya.js), and how: a first and a second answer for everybody and everything.
 *
 * On the blackboard a touch draws: first a laughing sun appears in chalk, then a fish; the duster wipes them away. The bell rings, the fan runs and stops, pages turn. An answer is laid on top of
 * what is going on anyway, from nothing back to nothing; only the drawings stay, until they are wiped or the lesson goes back. (chhuo: touch!) Registers nothing.
 */
import { BAG } from './khadiya-cheez.js';
import { HAATH } from './khadiya-haath.js';
import { BELL, BENCH, BIN, BOARD, CLOCK, DESK, FAN, ROOM, SEAT } from './khadiya-kamra.js';
import { WHO } from './khadiya-natak.js';
import { ABC } from './khadiya-nazar.js';
import { clamp01, smooth } from './khadiya-stuff.js';

/** An answer is over after this many seconds. */
const OVER = 4.2;
const hold = (t, rise, till, fall) => smooth(clamp01(t / rise)) * (1 - smooth(clamp01((t - till) / fall))), die = (t, fast, slow) => Math.sin(t * fast) * Math.exp(-t * slow) * (1 - smooth((t - 3.4) / 0.8));

export class Chhuo {
  constructor(el, play) {
    this.el = el; this.play = play; this.now = 0; this.things = new Map(); this.chalked = { sun: Infinity, fish: Infinity, wipe: Infinity }; this.fanAt = null; const room = (out, v, name) => { out.set(...v); play.world(out, name === 'pendulum' ? 'clock' : name); return true; }, size = () => play.view?.now?.big ?? 1, step = () => play.now?.i ?? -1, far = () => size() < 1.5;
    for (const who of WHO) this.add(who, 0.13, (out) => { const p = play.P[who]; return p.done && p.headTo && p.group.visible && play.state?.all[who].here && !play.state.all[who].headless && far() ? room(out, p.toRoom(p.onHead(0, 0, 0.1)), who) : false; });
    const thing = (name, r, when, at) => this.add(name, r, (out) => { const v = play.state && when(step()) ? (typeof at === 'function' ? at() : at) : null; return v ? room(out, v, name) : false; }), P = () => play.state.props, near = (i) => i === 2 || i === 3;
    thing('board', 0.34, (i) => i === 1 || i === 0 || i === 13, () => [BOARD.at[0] + (step() === 1 ? -0.72 : 0.42), BOARD.at[1] + 0.05, BOARD.at[2]]); ['A', 'B', 'C'].forEach((n, k) => thing(`letter${n}`, 0.075, near, [ABC[0] + (k - 1) * 0.17, ABC[1], BOARD.at[2]])); thing('chalk', 0.08, (i) => i === 1 || i === 2, () => { const c = P().chalk; return c && [c.at[0] + 0.035, c.at[1] - 0.02, c.at[2] + 0.12]; }); thing('duster', 0.07, () => true, () => { const d = play.placed.duster; return d ? [d[0], d[1], d[2] + 0.02] : null; });
    thing('desk', 0.15, (i) => i === 4 || i === 0 || i === 13, () => [DESK.at[0] + 0.02, DESK.at[1] - 0.12, DESK.at[2] + 0.2]); thing('bench', 0.2, (i) => i === 5 || i === 6, [BENCH.at[0] - 0.42, SEAT, BENCH.at[2] + 0.1]); thing('bag', 0.15, (i) => i === 6 || i === 0 || i === 13, () => { const g = play.placed.bag; return g ? [g[0], g[1] + BAG.h / 2, g[2] + 0.06] : null; });
    thing('book', 0.10, (i) => i === 7, () => P().book?.at); for (const n of [0, 1, 2]) thing(`book${n}`, 0.09, (i) => i === 4 || (i === 6 && n === 0), () => play.placed[`book${n}`]); thing('pencil', 0.05, (i) => i === 8, () => P().pencil && P().pencil.at.map((v, q) => v + P().pencil.axis[q] * 0.08)); thing('eraser', 0.035, (i) => i === 9, () => play.placed.eraser); thing('paper', 0.05, (i) => i === 8 || i === 9, () => { const a = play.placed.paper; return a && [a[0] - 0.075, a[1], a[2] - 0.055]; });
    thing('clock', 0.21, (i) => i === 10 || i === 0 || i === 13, CLOCK.at); thing('pendulum', 0.07, (i) => i === 10, [CLOCK.at[0], CLOCK.at[1] - 0.32, CLOCK.at[2] + 0.04]); thing('bin', 0.17, (i) => i === 11 || i === 0 || i === 13, () => { const b = play.placed.bin; return b ? [b[0], b[1] + 0.2, b[2]] : null; }); thing('fan', 0.28, (i) => i === 12 || i === 0 || i === 13, [FAN.at[0], FAN.high, FAN.at[2]]); thing('bell', 0.3, () => far(), BELL); thing('birds', 0.3, () => far(), [1.2, 2.78, -2.3]); thing('window', 0.5, () => far(), [ROOM.left, 1.75, -2.25]);
  }
  /** `where(out)`: the middle of the thing in the world, or false while it is not there to be touched; `r`: how wide the ball nobody sees, in metres of the room. */
  add(name, r, where) {
    const el = document.createElement('a-entity'), over = new Set(), thing = { name, r, where, el, lies: ['book', 'pencil', 'eraser', 'paper'].includes(name), over, warm: 0, times: 0, list: [], here: false, at: new THREE.Vector3() }; el.setAttribute('geometry', { primitive: 'sphere', radius: 1, segmentsWidth: 10, segmentsHeight: 6 }); el.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); el.classList.add('clickable'); el.dataset.touch = name;
    const only = () => { const mesh = el.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (thing.here) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = mesh.receiveShadow = false; mesh.visible = false; };
    el.addEventListener('object3dset', only); el.addEventListener('loaded', only); el.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); el.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0)); el.addEventListener('click', () => { if (thing.here) this.touched(thing); }); this.el.appendChild(el); this.things.set(name, thing); return thing;
  }
  touched(thing) { const last = thing.list.at(-1); /* a hand that trembles is one touch */ if (last && this.now - last.at < 0.35) return; const n = thing.times % 2; thing.list.push({ n, at: this.now }); thing.times += 1; const D = this.chalked; if (thing.name === 'board') { if (D.wipe < Infinity) D.sun = D.fish = D.wipe = Infinity; if (n) D.fish = this.now; else if (D.sun < Infinity && D.fish < Infinity) D.wipe = this.now; else D.sun = this.now; } if (thing.name === 'duster' && (D.sun < Infinity || D.fish < Infinity)) D.wipe = this.now; }
  /** A new step: the first touch gives the first answer again. */
  fresh(back) { for (const t of this.things.values()) t.times = 0; if (back) this.chalked = { sun: Infinity, fish: Infinity, wipe: Infinity }; }
  /** Once a frame: the balls go with their things; the light of a pointer that rests comes and goes softly. */
  tick(sec) { this.now += sec; const big = this.play.view?.now?.big ?? 1; for (const t of this.things.values()) { t.here = t.where(t.at) !== false; /* never smaller than about four degrees from where the child is */ t.wide = Math.max(t.r * big * (t.lies && this.play.sloped() ? this.play.slope.on.scale.x : 1), t.here ? 0.036 * t.at.distanceTo(this.play.eyeAt) : 0); if (t.here && this.behind(t)) t.here = false; if (t.here) t.el.object3D.position.copy(t.at); t.el.object3D.scale.setScalar(t.wide); const to = t.here && t.over.size ? 1 : 0; t.warm += (to - t.warm) * (1 - Math.exp(-sec * 7)); if (t.list.length && this.now - t.list[0].at > OVER) t.list.shift(); } }
  /** Is the thing behind a card that can be chosen? Then the card answers, not the thing. */
  behind(t) {
    const { game: G, eyeAt } = this.play; if (!G.playing) return false; const A = this.a1 ??= new THREE.Vector3(), B = this.a2 ??= new THREE.Vector3();
    return G.cards.some((c) => { if (!c.group.visible || !G.open(c.i)) return false; c.hit.object3D.getWorldPosition(A).sub(eyeAt); const far = B.copy(t.at).sub(eyeAt).length(); return A.angleTo(B) < Math.atan((0.42 * G.where.size) / A.length()) + Math.asin(Math.min(1, t.wide / far)); });
  }
  of(name, each) { for (const { n, at } of this.things.get(name)?.list ?? []) { const t = this.now - at; if (t > 0 && t < OVER) each(n, t); } }
  /** The drawings on the board: how much is drawn and wiped of each. */
  drawings() { const D = this.chalked, wiped = clamp01((this.now - D.wipe) / 1.1), one = (at) => ({ drawn: at < Infinity ? clamp01((this.now - at + 0.12) / 2.2) : 0, wiped, clear: this.now - D.wipe > 6 ? 0 : 1 }); return { sun: one(D.sun), fish: one(D.fish) }; }
  /** Lay all answers on the state `s` of the play. */
  answer(s) {
    const { props: o } = s, { P } = this.play; o.nudge = {}; const nudge = (name, hop, turn = 0, big = 1) => { o.nudge[name] = { hop, turn, big }; };
    for (const who of WHO) { const a = s.all[who], p = P[who]; if (!a.here || !p.done) continue; const F = a.face, i = who === 'didi' ? 0 : who === 'ladka' ? 1 : 0; this.of(who, (n, t) => { const k = hold(t, 0.14, 1.7, 0.6), to = a.gaze?.mixed ? a.gaze.mixed[a.gaze.mixed[2] > 0.5 ? 1 : 0] : a.gaze; a.gaze = { mixed: [to, 'child', smooth(k)] }; F.beam = Math.max(F.beam, 0.95 * k); if (n === 0) { a.arms[i].push([k, HAATH.wave(p, i, t)]); a.roll += 0.08 * Math.sin(t * 5) * k; } else { if (who === 'didi') for (const j of [0, 1]) a.arms[j].push([k, HAATH.namaste(p, j)]); else a.arms[i].push([k, HAATH.thumb(p, i)]); F.glad = Math.max(F.glad, hold(Math.max(0, t - 0.3), 0.12, 0.5, 0.2)); a.nod += 0.1 * k * Math.sin(t * 7); } }); }
    for (const n of ['chalk', 'duster', 'bag', 'bin', 'pencil', 'eraser', 'book0', 'book1', 'book2']) this.of(n, (kind, t) => nudge(n, (['bag', 'bin'].includes(n) ? 0.05 : 0.018) * Math.abs(die(t, kind ? 9 : 7, 1.5)), kind ? Math.PI * 2 * smooth(t / 1.0) * (['bag', 'bin', 'book0', 'book1', 'book2'].includes(n) ? 1 : 0) : 0.10 * die(t, 11, 1.5)));
    for (const n of ['chalk', 'duster']) this.of(n, (kind, t) => { const at = n === 'chalk' ? o.chalk?.at : this.play.placed.duster; if (at && t < 1.6) o.puff = { at, t, much: kind ? 1.6 : 1 }; }); ['A', 'B', 'C'].forEach((c, k) => this.of(`letter${c}`, (n, t) => { o.touchGlow = [k, hold(t, 0.1, n ? 1.6 : 0.7, 0.6) * (n ? 0.7 + 0.3 * Math.cos(t * 9) : 1)]; }));
    this.of('bell', (n, t) => { o.bell += (n ? 0.7 : 0.45) * die(t, 7, 0.7); }); this.of('birds', (n, t) => { o.wind = Math.max(o.wind, (n ? 1 : 0.5) * hold(t, 0.2, 2, 1.4)); }); this.of('fan', (n, t) => { const h = hold(t, 0.5, 2.6, 1.4); if (n) o.fan.look += 0.5 * Math.sin(t * 1.8) * h; else { o.fan.a += 15 * (t - Math.min(t, 0.4) * 0.5) * (t < 2.6 ? 1 : 1) * 0.9; o.fan.fast = Math.max(o.fan.fast, 0.7 * h); } });
    this.of('clock', (n, t) => { o.swingMore = (n ? 1.0 : 0.5) * hold(t, 0.1, 2.4, 1); o.light.clock = Math.max(o.light.clock ?? 0, hold(t, 0.1, 0.8, 0.5)); }); this.of('pendulum', (n, t) => { o.swingMore = (n ? 1.6 : 1) * hold(t, 0.1, 2.4, 1); }); if (o.book) this.of('book', (n, t) => { const h = hold(t, 0.5, 2.2, 0.9); if (n) o.book.turn = o.book.open > 0.9 ? Math.abs(o.book.turn - h) : o.book.turn; else o.book.loose = 0.5 * die(t, 9, 1.3); }); this.of('bag', (n, t) => { if (n) o.flap = Math.max(o.flap, hold(t, 0.3, 1.6, 0.6)); });
    for (const n of ['desk', 'bench', 'board', 'window']) this.of(n, (k, t) => { o.light[n] = Math.max(o.light[n] ?? 0, hold(t, 0.1, k ? 1.4 : 0.6, 0.5)); }); return s;
  }
  remove() { for (const t of this.things.values()) t.el.remove(); this.things.clear(); }
}
