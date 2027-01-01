/**
 * What answers when a child touches it in "Many kinds of houses" (basera.js), and how: a first and a second answer for everybody and everything.
 *
 * Every thing that answers has a plain ball nobody sees, the size a small child can aim at; the ray of a hand, the mouse, a finger or a long look meets it. A touch is only
 * written down: which thing, how often, how long ago. The answer is laid on top of what is going on anyway, from nothing back to nothing, so no touch can leave a world wrong,
 * and Back and Next need to know nothing of it. The time of an answer is the real one: also in a pause a lamp is lit. (chhuo: touch!)
 */
import { HAATH } from './basera-haath.js';
import { BOAT, IGLOO } from './basera-jheel.js';
import { balcony } from './basera-shahar.js';
import { clamp01, mix, smooth } from './basera-stuff.js';
import { BOW } from './basera-van.js';

/** An answer is over after this many seconds. */
const OVER = 4.2;

class Touch {
  constructor(el) { this.el = el; this.now = 0; this.things = new Map(); }
  /** `where(out)`: the middle of the thing in the room, or false while it is not there to be touched; `r`: how wide the ball. */
  add(name, r, where) {
    const el = document.createElement('a-entity'), over = new Set(), thing = { name, r, where, el, over, warm: 0, times: 0, list: [], here: false, at: new THREE.Vector3() };
    el.setAttribute('geometry', { primitive: 'sphere', radius: 1, segmentsWidth: 10, segmentsHeight: 6 }); el.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); el.classList.add('clickable'); el.dataset.touch = name;
    const only = () => { const mesh = el.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (thing.here) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = mesh.receiveShadow = false; mesh.visible = false; };
    el.addEventListener('object3dset', only); el.addEventListener('loaded', only); el.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); el.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0)); el.addEventListener('click', () => { if (thing.here) this.touched(thing); });
    this.el.appendChild(el); this.things.set(name, thing); return thing;
  }
  touched(thing) { const last = thing.list.at(-1); /* a hand that trembles is one touch */ if (last && this.now - last.at < 0.35) return; thing.list.push({ n: thing.times % 2, at: this.now }); thing.times += 1; }
  /** A new step: nothing is left of the last one, the first touch gives the first answer again. */
  fresh() { for (const t of this.things.values()) { t.times = 0; t.list = []; } }
  /** Once a frame: the balls go with their things; the light of a pointer that rests comes and goes softly. */
  tick(sec) { this.now += sec; for (const t of this.things.values()) { t.here = t.where(t.at) !== false; if (t.here) t.el.object3D.position.copy(t.at); t.el.object3D.scale.setScalar(t.r); const to = t.here && t.over.size ? 1 : 0; t.warm += (to - t.warm) * (1 - Math.exp(-sec * 7)); if (t.list.length && this.now - t.list[0].at > OVER) t.list.shift(); } }
  /** The answers a thing is giving: `each(n, t)`: n 0 the first kind, 1 the second; t the seconds since the touch, `back` seconds ago. */
  of(name, each, back = 0) { for (const { n, at } of this.things.get(name)?.list ?? []) { const t = this.now - at - back; if (t > 0 && t < OVER) each(n, t, at); } }
  warm(name) { const t = this.things.get(name); return t ? t.warm : 0; }
  remove() { for (const t of this.things.values()) t.el.remove(); this.things.clear(); }
}

/** Up within `rise`, there until `till`, and away within `fall`. */
const hold = (t, rise, till, fall) => smooth(clamp01(t / rise)) * (1 - smooth(clamp01((t - till) / fall)));
/** A swing that dies away: begins at once, `fast` in turns a second. */
const swing = (t, fast, die) => Math.sin(t * fast * Math.PI * 2) * Math.exp(-t * die) * (1 - smooth(clamp01((t - OVER + 0.8) / 0.8)));

const KIDS = ['guddi', 'bablu'], WHO = ['guddi', 'bablu', 'amma', 'kaka', 'dadi', 'dada', 'nanuk'];
/** The house of a world as a ball: [middle, how wide]. */
const HOUSE = { gaon: [[1.6, 1.7, -4.4], 1.35], gali: [[1.5, 1.8, -4.6], 1.35], jheel: [[2.4, 1.2, -4.6], 1.5], barf: [[1.5, 1.5, -4.2], 1.35], registan: [[1.6, 1.7, -4.6], 1.4], nadi: [[2.0, 2.6, -6.2], 1.4], van: [[1.5, 3.1, -4.6], 1.2] };
export class Chhuo extends Touch {
  /** `play`: the component: its people `P`, the group `folk` in which they stand, the step it is in (`now`), its `state`. */
  constructor(el, play) {
    super(el); this.play = play; const world = () => play.state?.world, step = () => play.now?.i ?? -1;
    for (const who of WHO) this.add(who, KIDS.includes(who) ? 0.26 : 0.3, (out) => { const p = play.P[who], s = play.state?.all[who]; if (!s?.here || !p.group.visible || !p.headTo) return false; out.copy(p.onHead(0, -0.4, 0.2)).applyMatrix4(p.group.matrix); play.folk.localToWorld(out); return true; });
    /* while cards are up nothing behind them may take a touch */ const asks = () => { const G = play.game; return G.playing && G.last > G.yours && G.last < G.right + 2.4; }, thing = (n, r, at) => this.add(n, r, (out) => { const v = play.state && (n === 'lantern' || !asks()) ? at() : null; if (!v) return false; out.set(...v); play.folk.localToWorld(out); return true; });
    thing('lantern', 0.15, () => play.lantern.light().toArray().map((v, q) => v - play.folk.position.getComponent(q)));
    this.add('house', 1, (out) => { const H = step() > 0 ? HOUSE[world()] : null; if (!H || asks() || play.state.build < 1 || play.state.build === -20) return false; this.things.get('house').r = H[1]; out.set(...H[0]); play.folk.localToWorld(out); return true; });
    thing('wall', 0.36, () => (world() === 'gali' && play.state.things.wall?.at[1] > -0.3 ? [0.98, 0.6, -2.0] : null)); for (const f of [0, 1, 2]) thing(`floor${f}`, 0.85, () => { if (world() !== 'shahar') return null; const [x, y, z] = balcony(f, 0); return [x, y + 0.85, z]; });
    thing('swing', 0.6, () => (world() === 'shahar' ? play.duniya.swing.position.toArray().map((v, q) => (q === 1 ? 1.0 : v)) : null)); thing('shikara', 0.8, () => (world() === 'jheel' ? [-4.0, 0.3, -6.2] : null)); thing('camel', 0.75, () => { const c = play.state.camel; return world() === 'registan' && c && c.x < 5.5 ? [c.x, 1.3, c.z] : null; });
    thing('duck', 0.3, () => { const d = play.state.duck; return world() === 'nadi' && d ? [d.x, play.duniya.water(play.state) + 0.15, d.z] : null; }); thing('pole', 0.36, () => { const p = play.state.things.pole; return world() === 'nadi' && p ? [p.at[0], 0.9, p.at[2]] : null; }); thing('basket', 0.4, () => { const b = play.state.things.basket; return world() === 'van' && b ? [b.at[0], b.at[1] + 0.3, b.at[2]] : null; });
    for (let i = 0; i < 8; i += 1) thing(`small${i}`, 0.62, () => { if (world() === 'raat') { const p = play.duniya.eight[i].position; return [p.x, p.y + 0.6, p.z + 0.3]; } if (step() === 0 && play.state.parade > 0.8) { const [x, y, z] = BOW[i], o = play.duniya.parade.position; return [x, y + 0.35 + o.y, z + o.z]; } return null; });
  }
  /** Lay all answers on the state `s` of the story. */
  answer(s) {
    const { P } = this.play, T = s.things, sum = (name, f) => { this.of(name, (n, t) => f(n, t, hold(t, 0.2, 1.9, 0.7))); };
    for (const who of WHO) { const a = s.all[who]; if (!a?.here) continue; const F = a.face, i = who === 'guddi' ? 1 : KIDS.includes(who) || (who === 'dada' && s.world === 'jheel') /* his other hand is behind the post */ ? 0 : 1, more = (n, v) => { F[n] = Math.max(F[n] ?? 0, v); }; sum(who, (n, t, k) => { const g = a.gaze; a.gaze = { mixed: [g?.mixed ? g.mixed[g.mixed[2] > 0.5 ? 1 : 0] : g, 'child', k] }; more('laugh', 0.8 * k); if (n === 0) { a.arms[i].push([k, (p) => HAATH.wave(p, i, t)]); a.roll += 0.08 * Math.sin(t * 5) * k; } else if (KIDS.includes(who)) { a.arms[i].push([k, (p) => HAATH.thumb(p, i)]); a.sink += 0.045 * k * (0.5 - 0.5 * Math.cos(t * 10)); more('glad', k * (t > 0.4 ? 0.9 : 0)); } else { for (const j of [0, 1]) a.arms[j].push([k, (p) => HAATH.namaste(p, j)]); a.bow += 0.16 * k; more('glad', t > 0.5 ? 0.8 * k : 0); } }); }
    s.extra = 0; s.swinging = 0; sum('lantern', (n, t, k) => { const white = s.world === 'barf' ? 0.35 : 1; /* snow throws all of it back */ s.glow += (n ? 0.5 + 0.5 * Math.sin(t * 9) : 0.9) * k * white; s.lamp += k * white; if (n) s.swinging += 0.5 * swing(t, 0.9, 0.8); });
    sum('house', (n, t, k) => { s.extra = Math.max(s.extra, k * (n ? 0.45 : 1)); const w = s.world;
      if (w === 'gaon') { if (!n) s.smoke = Math.max(s.smoke, k); else if (t < 0.75 && !T.bundle) { const q = smooth(clamp01(t / 0.75)); T.bundle = { at: [mix(-0.4, 1.3, q), mix(1.6, 3.2, q) + 0.7 * Math.sin(Math.PI * q), mix(-2.2, -4.6, q)], ry: q * 3, k: 0.9 }; } s.wind += n ? 0 : k; }
      if (w === 'gali') s.door = Math.max(s.door ?? 0, k); if (w === 'jheel') { if (n) s.wind += 2.5 * k; else { s.rock = Math.max(s.rock ?? 0, 1.3 * k); s.rings = t; } }
      if (w === 'barf' && n && t < 0.8 && s.build > 5) T.block = { at: [mix(1.5, 1.35, t / 0.8), 0.6 + 2.4 * smooth(t / 0.8) + 0.8 * Math.sin((Math.PI * t) / 0.8), mix(-2.2, -4.3, t / 0.8)], ry: t * 2, k: 0.9 * (1 - smooth((t - 0.62) / 0.18)) }; if (w === 'registan') { s.wind += (n ? 1 : 4) * k; s.flap = (s.flap ?? 0) + (n ? 0.07 * Math.sin(t * 7) * k : 0.03 * k); } if (w === 'nadi' && n) s.splash = t; if (w === 'van') { s.wind += 2.5 * k; s.leaves = n ? t : s.leaves; } });
    if (T.wall) sum('wall', (n, t) => { const y = 0.98 + 0.05; if (n === 0) { const q = Math.min(1, t / 0.4); T.more = { at: [0.72, mix(1.9, y, q * q) + 0.05 * Math.abs(Math.sin(Math.max(0, t - 0.4) * 9)) * Math.exp(-5 * Math.max(0, t - 0.4)), -2.1], ry: 0, k: t < 2.8 ? Math.min(1, t * 8) : 1 - smooth((t - 2.8) / 0.4) }; } else { T.wall = { ...T.wall, rz: 0.02 * swing(t, 5, 4) }; if (T.brick && s.build > 4) T.brick = { ...T.brick, at: [T.brick.at[0], T.brick.at[1] + 0.12 * Math.abs(Math.sin(t * 7)) * Math.exp(-t * 2.2), T.brick.at[2]] }; } });
    s.lit = [0, 0, 0]; if (s.apart) for (const f of [0, 1, 2]) sum(`floor${f}`, (n, t, k) => { s.lit[f] = Math.max(s.lit[f], k * (n ? 0.5 + 0.5 * Math.sin(t * 8) ** 2 : 1)); if (n === 1) s.apart = s.apart.map((v, q) => (q >= f ? v + 0.14 * Math.sin(Math.PI * clamp01((t - 0.05 * (q - f)) / 0.45)) : v)); });
    s.swung = 0; sum('swing', (n, t) => { s.swung += (n ? 0.75 : 0.45) * swing(t, 0.45, 0.5); }); s.bobbing = 0; sum('shikara', (n, t) => { s.bobbing += (n ? -1 : 1) * swing(t, 0.8, 0.9); }); sum('camel', (n, t, k) => { if (!s.camel) return; s.camel = { ...s.camel, ...(n ? { chews: k } : { bows: k }) }; });
    sum('duck', (n, t) => { if (!s.duck) return; if (n) s.duck = { ...s.duck, yaw: s.duck.yaw + 6.2832 * smooth(t / 1.2) }; else s.duck = { ...s.duck, up: 0.22 * Math.abs(Math.sin(t * 6)) * Math.exp(-t * 1.6) }; }); sum('pole', (n, t, k) => { if (!T.pole) return; s.splash = t; if (n) T.pole = { ...T.pole, rz: 0.04 * swing(t, 3, 2) }; void k; }); sum('basket', (n, t) => { if (!T.basket) return; T.basket = { ...T.basket, at: [T.basket.at[0], T.basket.at[1] + (n ? 0.24 * Math.abs(Math.sin(t * 4)) * Math.exp(-t * 1.1) : 0), T.basket.at[2]], ry: T.basket.ry + (n ? 6.28 * smooth(t / 1.6) : 0), rz: n ? 0 : 0.35 * swing(t, 0.9, 0.9) }; });
    s.small = Array.from({ length: 8 }, () => [0, 0]); for (let i = 0; i < 8; i += 1) sum(`small${i}`, (n, t, k) => { s.small[i][0] = Math.max(s.small[i][0], k); s.small[i][1] += n ? 0.18 * swing(t, 1.6, 1.4) : 0.3 * Math.abs(Math.sin(t * 5)) * Math.exp(-t * 1.5); s.small[i][2] = n; }); void BOAT; void IGLOO; return s;
  }
}
