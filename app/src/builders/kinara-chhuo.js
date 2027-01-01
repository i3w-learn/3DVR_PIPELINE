/**
 * What can be touched in "This and that" (kinara.js), and what has been.
 *
 * Every thing that answers has a plain ball nobody sees, the size a small child can aim
 * at; the ray of a hand, the mouse, a finger or a long look meets it (`.clickable`, as
 * everywhere in the app). A touch is only written down here: which thing, how often,
 * how long ago. The thing itself plays its answer out of that and adds it to what it is
 * doing anyway, from nothing back to nothing, so no touch can leave the shore wrong, and
 * Back and Next need to know nothing of it. A first touch and a second have two answers.
 *
 * The time of an answer is the real one, not the lesson's: also in a pause a flower nods.
 */
import { clamp01, smooth } from './kinara-stuff.js';

/** An answer is over after this many seconds. */
export const OVER = 4.2;

export class Touch {
  constructor(el) { this.el = el; this.now = 0; this.things = new Map(); }
  /** `where(out)`: the middle of the thing in the room, or false while it is not there to be touched; `r`: how wide the ball. */
  add(name, r, where) {
    const el = document.createElement('a-entity'), over = new Set(), thing = { name, r, where, el, over, warm: 0, times: 0, list: [], here: false, at: new THREE.Vector3() };
    el.setAttribute('geometry', { primitive: 'sphere', radius: 1, segmentsWidth: 10, segmentsHeight: 6 }); el.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); el.classList.add('clickable'); el.dataset.touch = name;
    const only = () => { const mesh = el.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (thing.here) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = mesh.receiveShadow = false; mesh.visible = false; };
    el.addEventListener('object3dset', only); el.addEventListener('loaded', only); el.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); el.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0)); el.addEventListener('click', () => { if (thing.here) this.touched(thing); });
    this.el.appendChild(el); this.things.set(name, thing); return thing;
  }
  touched(thing) { const last = thing.list.at(-1); /* a hand that trembles is one touch */ if (last && this.now - last.at < 0.35) return; thing.list.push({ n: thing.times % 2, at: this.now }); thing.times += 1; this.onTouch?.(thing.name); }
  /** A new step: the first touch gives the first answer again. */
  fresh() { for (const t of this.things.values()) t.times = 0; }
  /** Once a frame: the balls go with their things; the light of a pointer that rests comes and goes softly. */
  tick(sec, eye = null) { this.now += sec; for (const t of this.things.values()) { t.here = t.where(t.at) !== false; /* the ray of a headset's controller ends after 40 m: there the ball of a farther thing stands at 30 m in the same line of sight, and as much smaller (`eye`: how high the eyes are) */ let r = t.r; if (t.here && eye !== null) { const d = Math.hypot(t.at.x, t.at.y - eye, t.at.z); if (d > 30) { t.at.y -= eye; t.at.multiplyScalar(30 / d).y += eye; r *= 30 / d; } } if (t.here) t.el.object3D.position.copy(t.at); t.el.object3D.scale.setScalar(r); const to = t.here && t.over.size ? 1 : 0; t.warm += (to - t.warm) * (1 - Math.exp(-sec * 7)); if (t.list.length && this.now - t.list[0].at > OVER) t.list.shift(); } }
  /** The answers a thing is giving: `each(n, t)`: n 0 the first kind, 1 the second; t the seconds since the touch, `back` seconds ago. */
  of(name, each, back = 0) { for (const { n, at } of this.things.get(name)?.list ?? []) { const t = this.now - at - back; if (t > 0 && t < OVER) each(n, t, at); } }
  warm(name) { const t = this.things.get(name); return t ? t.warm : 0; }
  remove() { for (const t of this.things.values()) t.el.remove(); this.things.clear(); }
}

/** Up within `rise`, there until `till`, and away within `fall`. */
export const hold = (t, rise, till, fall) => smooth(clamp01(t / rise)) * (1 - smooth(clamp01((t - till) / fall)));
/** A swing that dies away: begins at once, `fast` in turns a second. */
export const swing = (t, fast, die) => Math.sin(t * fast * Math.PI * 2) * Math.exp(-t * die) * (1 - smooth(clamp01((t - OVER + 0.8) / 0.8)));
