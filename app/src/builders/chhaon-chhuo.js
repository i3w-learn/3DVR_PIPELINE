/**
 * What answers when a child touches it in "Trees around us" (chhaon.js), and how: a first and a second answer for the two people, the squirrel, every tree and
 * every thing of a step.
 *
 * Each has a plain ball nobody sees, the size a small child can aim at; the ray of a hand, the mouse, a finger or a long look meets it (`.clickable`, as
 * everywhere in the app). A touch is only written down: which thing, how often, how long ago. The answer is laid on top of what is going on anyway, from nothing
 * back to nothing, so no touch can leave the village wrong, and Back and Next need to know nothing of it. The time of an answer is the real one: also in a
 * pause a flower nods. Hands that hold something keep it: then face and body answer. Registers nothing.
 */
import { HAATH } from './chhaon-haath.js';
import { KINDS } from './chhaon-gaon.js';
import { NESTS } from './chhaon-chidiya.js';
import { HOLE, POST } from './chhaon-saaz.js';
import { clamp01, mix, smooth } from './chhaon-stuff.js';

/** An answer is over after this many seconds. */
const OVER = 4.2, CROWN = { mango: [3.9, 2.4], neem: [4.2, 2.2], banyan: [4, 3.4], coconut: [8, 1.8], banana: [2.7, 1.5], peepal: [4.4, 2.6] };
/** Up within `rise`, there until `till`, and away within `fall`; and a swing that dies away. */
const hold = (t, rise, till, fall) => (t < 0 ? 0 : smooth(clamp01(t / rise)) * (1 - smooth(clamp01((t - till) / fall)))), swing = (t, fast, die) => Math.sin(t * fast * Math.PI * 2) * Math.exp(-t * die) * (1 - smooth(clamp01((t - OVER + 0.8) / 0.8)));

export class Chhuo {
  /** `play`: the component: its people `P`, its place, its things. */
  constructor(el, play) {
    this.el = el; this.play = play; this.now = 0; this.things = new Map(); const S = () => play.state, folk = (n, r, at) => this.add(n, r, (out) => { const w = S() && at(S()); if (!w) return false; out.set(...w).add(play.folk.position); return true; });
    for (const who of ['chutki', 'nana']) folk(who, who === 'nana' ? 0.26 : 0.21, () => { const p = play.P[who]; return p.group.visible && p.headTo ? p.toRoom(p.onHead(0, -0.9, 0.1)) : null; }); folk('squirrel', 0.17, (s) => (s.squirrel ? [s.squirrel.at[0], s.squirrel.at[1] + 0.13, s.squirrel.at[2]] : null));
    for (const k of KINDS) this.add(k, CROWN[k][1], (out) => { if (!S() || S().dark > 0.5) return false; const w = play.place.onTree(k, [0, CROWN[k][0], 0]); if (w[2] > -4 || Math.abs(w[0] / w[2]) > 1.35) return false; out.set(...w); return true; });
    this.add('pond', 1.5, (out) => { if (!S() || S().dark > 0.5) return false; const w = play.place.pond(); if (w[2] > -4.5 || Math.abs(w[0] / w[2]) > 1.2) return false; out.set(...w); return true; });
    folk('bough', 0.24, (s) => (s.props.aam ? [0.95, 1.62, -2.3] : s.props.neem ? [0.66, 2.0, -2.25] : null)); folk('root', 0.2, (s) => { const R = s.props.swing; return R ? [R.at[0] - Math.sin(R.yaw) * Math.sin(R.angle) * 1.6 + 0.2, 1.62, R.at[2] - Math.cos(R.yaw) * Math.sin(R.angle) * 1.6] : null; });
    folk('nut', 0.15, (s) => (s.props.nut ? play.saaz.nut.position.toArray().map((v, i) => v + [0, 0.09, 0][i]) : null)); folk('post', 0.14, (s) => (s.props.nut ? [POST[0], 1.2, POST[2]] : null)); folk('bunch', 0.24, (s) => (s.props.kela ? [1.36, 1.44, -2.42] : null)); folk('leaf', 0.24, (s) => (s.props.leaf ? play.saaz.leaf.position.toArray().map((v, i) => v + [mix(0.2, -0.55, s.props.leaf.k), mix(0.35, 0.05, s.props.leaf.k), 0][i]) : null)); folk('basket', 0.17, (s) => (s.props.basket ? [0.14, 0.09, -2.12] : null));
    folk('nest', 0.22, (s) => (s.props.nest ? [NESTS[0][0], NESTS[0][1] + 0.04, NESTS[0][2]] : null)); folk('father', 0.2, (s) => (s.props.nest ? [NESTS[1][0], NESTS[1][1] + 0.08, NESTS[1][2]] : null)); folk('plant', 0.17, (s) => (s.props.podha ? (s.props.podha.hand > 0.5 ? play.saaz.podha.position.toArray().map((v, i) => v + [0, 0.3, 0][i]) : [HOLE[0], 0.36, HOLE[2]]) : null)); folk('can', 0.16, (s) => (s.props.can ? play.saaz.jhari.position.toArray().map((v, i) => v + [0, 0.1, 0][i]) : null));
    for (let i = 0; i < 5; i += 1) folk(`flower${i + 1}`, 0.1, (s) => { const F = s.props.flowers?.[i]; return F && F.k > 0.6 ? [F.at[0], F.at[1] + 0.17 * (F.big ?? 1), F.at[2]] : null; });
  }
  /** `where(out)`: the middle of the thing in the room, or false while it is not there to be touched; `r`: how wide the ball. */
  add(name, r, where) {
    const el = document.createElement('a-entity'), over = new Set(), thing = { name, r, where, el, over, warm: 0, times: 0, list: [], here: false, at: new THREE.Vector3() }; el.setAttribute('geometry', { primitive: 'sphere', radius: 1, segmentsWidth: 10, segmentsHeight: 6 }); el.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); el.classList.add('clickable'); el.dataset.touch = name;
    const only = () => { const mesh = el.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const { raycast } = mesh; mesh.raycast = (ray, hits) => { if (thing.here) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = mesh.receiveShadow = mesh.visible = false; };
    el.addEventListener('object3dset', only); el.addEventListener('loaded', only); el.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); el.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0)); el.addEventListener('click', () => { if (thing.here) this.touched(thing); }); this.el.appendChild(el); this.things.set(name, thing);
  }
  touched(thing) { const last = thing.list.at(-1); /* a hand that trembles is one touch */ if (last && this.now - last.at < 0.35) return; thing.list.push({ n: thing.times % 2, at: this.now }); thing.times += 1; }
  /** A new step: the first touch gives the first answer again. */
  fresh() { for (const t of this.things.values()) { t.times = 0; t.list.length = 0; t.over.clear(); } }
  /** Once a frame: the balls go with their things; the light of a pointer that rests comes and goes softly. */
  tick(sec) { this.now += sec; for (const t of this.things.values()) { t.here = t.where(t.at) !== false; if (t.here) t.el.object3D.position.copy(t.at); t.el.object3D.scale.setScalar(t.r); const to = t.here && t.over.size ? 1 : 0; t.warm += (to - t.warm) * (1 - Math.exp(-sec * 7)); if (t.list.length && this.now - t.list[0].at > OVER) t.list.shift(); } }
  /** The answers a thing is giving: `each(n, t)`: n 0 the first kind, 1 the second; t the seconds since the touch. */
  of(name, each) { for (const { n, at } of this.things.get(name)?.list ?? []) { const t = this.now - at; if (t > 0 && t < OVER) each(n, t); } }
  /** What the story must know before it is told: a push of the swing, water asked for once more. */
  before() { let push = 0, has = 0, pour = 0; this.of('root', (n, t) => { push += (n ? 0.11 : 0.07) * swing(t, 0.33, 0.45); }); for (const w of ['can', 'plant']) this.of(w, (n, t) => { if (w === 'plant' && n) return; has = Math.max(has, hold(t, 0.35, 2.5, 0.5)); pour = Math.max(pour, hold(t - 0.45, 0.2, 1.7, 0.3)); }); return { push, has, pour }; }
  /** Lay all answers on the state `s` of the story. */
  answer(s) {
    const { props } = s; s.trees = {}; s.sparks = []; const least = (o, k, v) => { o[k] = Math.max(o[k] ?? 0, v); };
    for (const who of ['chutki', 'nana']) { const a = s.all[who], F = a.face, busy = [0, 1].map((i) => Math.max(0, ...a.arms[i].map(([k]) => k))), arm = (i, k, how) => a.arms[i].push([k * (1 - clamp01(busy[i] * 4)), how]); this.of(who, (n, t) => {
      const k = hold(t, 0.3, 1.9, 0.6), soon = hold(t, 0.16, 1.8, 0.5); least(F, 'smile', soon); a.gaze = { mixed: [a.gaze, 'child', smooth(soon)] };
      if (who === 'chutki') { if (n === 0) { arm(1, k, (p) => HAATH.wave(p, 1, t)); least(F, 'laugh', 0.65 * soon); a.roll += 0.09 * Math.sin(t * 6) * k; } else { least(F, 'laugh', soon); least(F, 'glad', hold(t - 0.5, 0.12, 0.5, 0.2)); if (!a.fly) a.sink += 0.045 * k * (0.5 - 0.5 * Math.cos(t * 10)); a.roll -= 0.08 * k; for (const i of [0, 1]) arm(i, k, (p) => HAATH.up(p, i)); } }
      else if (n === 0) { arm(1, k, (p) => HAATH.wave(p, 1, t, { fast: 1.3 })); least(F, 'laugh', 0.45 * soon); a.nod += 0.1 * k * Math.sin(t * 7); } else { arm(1, k, (p) => HAATH.heart(p, 1)); least(F, 'laugh', 0.7 * soon); least(F, 'glad', hold(t - 0.6, 0.12, 0.5, 0.2)); a.bow += 0.12 * k; } }); }
    const q = s.squirrel; if (q) this.of('squirrel', (n, t) => { const k = hold(t, 0.18, 1.9, 0.5); if (n === 0) { q.hi = Math.max(q.hi ?? 0, k * (q.run ? 0 : 1)); q.nib *= 1 - k; q.nut *= k > 0.5 ? 0 : 1; q.flick = Math.max(q.flick ?? 0, k); } else { q.hop += 0.09 * Math.abs(Math.sin(t * 6.5)) * k * (q.run ? 0.3 : 1); q.flick = Math.max(q.flick ?? 0, k); if (!q.run) q.turn += Math.PI * 2 * smooth(clamp01((t - 0.15) / 1.1)); } });
    for (const w of KINDS) this.of(w, (n, t) => { const k = hold(t, 0.12, 1.3, 1.1); s.trees[w] = Math.max(s.trees[w] ?? 0, (n ? 0.5 : 1) * k); if (n) s.sparks.push([w, t]); }); this.of('pond', (n, t) => s.sparks.push([n ? 'pond2' : 'pond', t]));
    this.of('bough', (n, t) => { const k = hold(t, 0.1, n ? 0.7 : 0.45, 0.7); if (props.aam) least(props.aam, 'shake', (n ? 1.1 : 0.65) * k); if (props.neem) { least(props.neem, 'shake', (n ? 0.5 : 1) * k); if (n) least(props.neem, 'pull', 0.8 * hold(t, 0.25, 0.7, 0.4)); } });
    if (props.nut) { this.of('nut', (n, t) => { props.nut.jig = (props.nut.jig ?? 0) + (n ? 0.5 : 0.3) * swing(t, n ? 2.6 : 1.8, 1.4); if (n) least(s.all.chutki.face, 'laugh', 0.6 * hold(t, 0.2, 1.4, 0.5)); }); this.of('post', (n, t) => { props.nut.twang = (props.nut.twang ?? 0) + (n ? 1 : 0.6) * swing(t, n ? 4 : 2.5, 1.2); }); }
    if (props.kela) this.of('bunch', (n, t) => least(props.kela, 'shake', (n ? 1.3 : 0.7) * hold(t, 0.1, n ? 0.9 : 0.5, 0.8))); if (props.leaf) this.of('leaf', (n, t) => { props.leaf.flap = (props.leaf.flap ?? 0) + (n ? 0.3 : 0.16) * swing(t, n ? 2.2 : 1.3, 1.1); }); if (props.basket) this.of('basket', (n, t) => { least(props.basket, 'shake', 1.3 * hold(t, 0.08, 0.4, 0.5)); if (n) least(props.basket, 'hop', Math.abs(Math.sin(t * 7)) * hold(t, 0.1, 0.8, 0.3)); });
    const N = props.nest; if (N) { this.of('nest', (n, t) => { const k = hold(t, 0.12, 1.9, 0.5); N.gape = N.gape.map((v, i) => Math.max(v, k * (0.55 + 0.45 * Math.sin(t * 13 + i * 2)))); N.hop = N.hop.map((v, i) => Math.max(v, (n ? 1 : 0.5) * k * Math.abs(Math.sin(t * 8 + i * 1.3)))); if (n) N.shake = Math.max(N.shake, 0.7 * k); }); this.of('father', (n, t) => { const k = hold(t, 0.12, 1.8, 0.5); N.father.open = Math.max(N.father.open, k * Math.max(0, Math.sin(t * 14))); if (n) N.father.turn += Math.PI * 2 * smooth(clamp01((t - 0.1) / 1)); else N.father.look = [0.5 * Math.sin(t * 6) * k, 0.2 * k]; }); }
    if (props.podha) this.of('plant', (n, t) => { least(props.podha, 'shake', (n ? 0.5 : 0.9) * hold(t, 0.1, 0.7, 0.8)); if (n) least(props.podha, 'joy', hold(t, 0.35, 1.6, 0.8)); }); if (props.can) this.of('can', (n, t) => { props.can.jig = (props.can.jig ?? 0) + 0.2 * swing(t, n ? 3.4 : 2.4, 2); });
    props.flowers?.forEach((F, i) => this.of(`flower${i + 1}`, (n, t) => { F.wag = Math.max(F.wag ?? 0, hold(t, 0.1, 1.1, 0.7)); if (n) F.big = (F.big ?? 1) * (1 + 0.3 * hold(t, 0.2, 1.2, 0.5)); })); return s;
  }
  remove() { for (const t of this.things.values()) t.el.remove(); this.things.clear(); }
}
