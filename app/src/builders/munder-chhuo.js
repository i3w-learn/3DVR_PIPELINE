/**
 * What answers when a child touches it in "Anusvar and Chandrabindu" (munder.js), and how: a first and a second answer for everybody and everything.
 *
 * Every thing that answers has a plain ball nobody sees, the size a small child can aim at; the ray of a hand, the mouse, a finger or a long look meets it. A touch is only
 * written down: which thing, how often, how long ago. The answer is laid on top of what is going on anyway, from nothing back to nothing. The one touch that changes the play is
 * the one on the mark, its lamp or the word while the mark still waits: then it flies at once. (chhuo: touch!)
 */
import { HAATH } from './munder-haath.js';
import { HOME, ROW } from './munder-diye.js';
import { clamp01, smooth } from './munder-stuff.js';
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
  tick(sec, eye = null) { this.now += sec; for (const t of this.things.values()) { t.here = t.where(t.at) !== false; /* the ray of a headset's controller ends after 40 m: there the ball of a farther thing stands at 30 m in the same line of sight, and as much smaller (`eye`: where the eyes are, only in a headset) */ let r = t.r; if (t.here && eye) { const d = t.at.distanceTo(eye); if (d > 30) { t.at.sub(eye).multiplyScalar(30 / d).add(eye); r *= 30 / d; } } if (t.here) t.el.object3D.position.copy(t.at); t.el.object3D.scale.setScalar(r); const to = t.here && t.over.size ? 1 : 0; t.warm += (to - t.warm) * (1 - Math.exp(-sec * 7)); if (t.list.length && this.now - t.list[0].at > OVER) t.list.shift(); } }
  /** The answers a thing is giving: `each(n, t)`: n 0 the first kind, 1 the second; t the seconds since the touch, `back` seconds ago. */
  of(name, each, back = 0) { for (const { n, at } of this.things.get(name)?.list ?? []) { const t = this.now - at - back; if (t > 0 && t < OVER) each(n, t, at); } }
  warm(name) { const t = this.things.get(name); return t ? t.warm : 0; }
  remove() { for (const t of this.things.values()) t.el.remove(); this.things.clear(); }
}

/** Up within `rise`, there until `till`, and away within `fall`. */
const hold = (t, rise, till, fall) => smooth(clamp01(t / rise)) * (1 - smooth(clamp01((t - till) / fall)));
/** A swing that dies away: begins at once, `fast` in turns a second. */
const swing = (t, fast, die) => Math.sin(t * fast * Math.PI * 2) * Math.exp(-t * die) * (1 - smooth(clamp01((t - OVER + 0.8) / 0.8)));

export class Chhuo extends Touch {
  /** `play`: the component: its people `P`, the group `folk` in which they stand, its `state`. */
  constructor(el, play) {
    super(el); this.play = play; for (const who of Object.keys(play.P)) this.add(who, who === 'guddi' ? 0.26 : 0.3, (out) => { const p = play.P[who]; if (!play.state?.all[who].here || !p.group.visible || !p.headTo) return false; out.copy(p.onHead(0, -0.6, 0.2)).applyMatrix4(p.group.matrix); /* what the mother holds before the face has its own ball: hers goes down to the skirt */ if (who === 'maa' && ['shankh', 'pankha', 'baansuri'].includes(play.state.thing?.kind)) out.y -= 0.62; play.folk.localToWorld(out); return true; });
    const asks = () => play.game.playing, thing = (n, r, at) => this.add(n, r, (out) => { const v = play.state ? at(this.things.get(n)) : null; if (!v) return false; out.set(...v); play.folk.localToWorld(out); return true; });
    thing('mark', 0.22, () => (asks() ? null : play.markAt ?? null)); thing('word', 0.62, (me) => { const w = play.state.word; if (!w || asks() || w.gone > 0.5) return null; const [x, y, , em] = play.wordAt; me.r = 0.42 * em; return [x, y + 0.3 * em, play.wordAt[2]]; }); thing('thing', 0.55, (me) => { const q = play.thingAt; if (!q || asks()) return null; me.r = q[3]; return q.slice(0, 3); }); for (let k = 0; k < 6; k += 1) thing(`pic${k}`, 0.36, () => { const c = play.state.cloths; if (!c || c.here < 0.9 || asks()) return null; const q = play.kapde.spot(k > 2 ? 1 : 0, k % 3, play.worn()); this.things.get(`pic${k}`).r = 0.40 * q[3]; return q.slice(0, 3); }); ROW.forEach(([x, y, z], i) => thing(`lamp${i}`, 0.17, () => [x, y + 0.08, z]));
  }
  touched(thing) { const n = thing.list.length; super.touched(thing); if (thing.list.length > n && (thing.name === 'mark' || thing.name === 'word')) this.play.sends(); }
  /** Lay all answers on the state `s` of the story. */
  answer(s) {
    for (const who of Object.keys(this.play.P)) { const a = s.all[who]; if (!a.here) continue; this.of(who, (n, t) => { const k = hold(t, 0.22, 1.9, 0.6), soon = hold(t, 0.14, 1.7, 0.5), i = who === 'guddi' ? 1 : 0; a.gaze = { mixed: [a.gaze?.mixed ? a.gaze.mixed[a.gaze.mixed[2] > 0.5 ? 1 : 0] : a.gaze, 'child', smooth(soon)] }; a.face.laugh = Math.max(a.face.laugh, 0.8 * soon); if (!n) { a.arms[i].push([k, (p) => HAATH.wave(p, i, t)]); a.roll += 0.08 * Math.sin(t * 5) * k; } else { for (const j of [0, 1]) a.arms[j].push([k, (p) => HAATH.namaste(p, j)]); a.bow += 0.14 * k; a.face.glad = Math.max(a.face.glad, t > 0.35 ? hold(t - 0.35, 0.12, 0.5, 0.2) : 0); } }); }
    s.much = 0; s.muchN = 0; this.of('thing', (n, t) => { s.much = Math.max(s.much, hold(t, 0.12, n ? 1.9 : 1.2, 0.7)); s.muchN = n; }); s.glint = 0; this.of('word', (n, t) => { if (t < 1.5) s.glint = { x: -1.3 + 2.8 * (t / 1.5) * 1, k: hold(t, 0.1, 1.1, 0.4), n }; }); s.poke = 0; this.of('mark', (n, t) => { s.poke = (n ? 1.5 : 1) * Math.sin(Math.min(1, t / 0.7) * Math.PI) * Math.abs(Math.cos(t * (n ? 9 : 5))); }); s.lampOn = ROW.map((_, i) => { let k = 0; this.of(`lamp${i}`, (n, t) => { k = Math.max(k, hold(t, 0.15, n ? 3 : 1.6, 0.8) * (n ? 0.8 + 0.2 * Math.sin(t * 12) : 1)); }); return k; }); return s;
  }
}
void swing; void HOME; void clamp01;
