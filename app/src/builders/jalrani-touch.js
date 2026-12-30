/**
 * What answers a touch in "मछली जल की रानी है" (jalrani.js), in every step: the queen,
 * the two children, the frog, the small fish, the turtle, every lotus, the lamps of the
 * evening and the water itself.
 *
 * Each has two answers, one after the other. Which one it gives is settled in the
 * moment of the touch and kept with it, so the scene is still a sum of the lesson's
 * clock: a card that is won, Back or Next never makes anything jump, and a great moment
 * of the story is never spoiled (then the answer is a small one). What the pointer rests
 * on breathes in a soft light. Nobody has to touch anything.
 */
import { FLOWERS, YOUNG } from './jalrani-green.js';
import { LAMPS } from './jalrani-light.js';
import { FRONT, LEVEL, clamp } from './jalrani-stuff.js';

/** For a ray: how wide and high; then how many seconds the answer takes; the light behind it: wide, high, how far behind. */
const KINDS = { queen: [0.62, 0.46, 2.1, 1.15, 0.95, 0.4], boy: [0.6, 1.15, 1.7, 1.25, 1.5, 0.5], girl: [0.6, 1.15, 1.7, 1.25, 1.5, 0.5], frog: [0.32, 0.3, 1.2, 0.6, 0.55, 0.2], turtle: [0.46, 0.26, 2.0, 0.9, 0.6, 0.3], fish: [0.5, 0.3, 1.5, 0.8, 0.5, 0.2], flower: [0.32, 0.3, 3.3, 0.62, 0.56, 0.22], lamp: [0.4, 0.3, 1.8, 0.5, 0.42, 0.1], water: [12, 2.2, 0.55, 0.55, 0.09, 0] };
/** The lotus flowers that are near enough to be touched, and the small ones after them. */
const NEAR = 7;
/** Everything that can be touched. */
export const NAMES = ['queen', 'boy', 'girl', 'frog', 'turtle', 'fish', ...FLOWERS.slice(0, NEAR).map((_, n) => `flower${n}`), ...YOUNG.map((_, n) => `flower${FLOWERS.length + n}`), ...LAMPS.map((_, n) => `lamp${n}`), 'water'];
const EYE = new THREE.Vector3(0, 1.24, 0.22);
/** How long after a touch something of it can still be seen. */
const OVER = 3.4;

export class Touch {
  /** `target` makes a box for the ray (jalrani-khel.js); `judge(what, n, at)` says which answer it will be. */
  constructor(target, judge) {
    this.list = []; this.before = null; this.last = 0; this.number = 0; this.long = 0; this.judge = judge;
    this.things = NAMES.map((name) => { const kind = KINDS[name.replace(/\d+$/, '')], one = { name, kind, over: new Set(), warm: 0, at: null, big: name.startsWith('lamp') ? LAMPS[Number(name.slice(4))][2] ** 0.6 : 1 }; one.hit = target(() => this.open(one), (e) => this.pick(one, e), kind[0], kind[1], ['touch', name], one.over); return one; });
  }
  see(number, t, long) {
    if (number !== this.number) { this.before = { number: this.number, left: this.last, list: this.list }; this.list = []; } else if (t < this.last - 0.4) { this.list = []; this.before = null; } Object.assign(this, { number, last: t, long });
  }
  open(one) { if (!one.at || this.last < 0.35 || this.last > this.long - 0.3) return false; const p = this.of(one.name, this.last, this.number); return !p || p.s > one.kind[2]; }
  pick(one, e) { const at = this.last, n = this.list.filter((q) => q.what === one.name).length; this.list.push({ what: one.name, at, n, kind: this.judge(one.name, n, at), spot: one.name === 'water' ? this.spot(e?.detail?.cursorEl, e?.detail?.intersection?.point) : null }); }
  /** The last touch of a thing in step `number` before second `t`: { s: seconds since then, kind, at, n }, or nothing. */
  of(what, t, number = this.number) { const b = this.before, list = number === this.number ? this.list : number === b?.number ? b.list : null; if (list) for (let k = list.length - 1; k >= 0; k -= 1) { const q = list[k]; if (q.what === what && t >= q.at) return { ...q, s: t - q.at }; } return null; }
  /** The same, going on out of the step before. */
  still(what, t) { const b = this.before; return this.of(what, t) ?? (b && t < OVER ? this.of(what, b.left + t, b.number) : null); }
  /** All touches that can still be seen; `own`: of this step. */
  recent(t) { const b = this.before, now = this.list.map((q) => ({ ...q, s: t - q.at, own: true })), had = b && t < OVER ? b.list.map((q) => ({ ...q, s: b.left + t - q.at, own: false })) : []; return [...had, ...now].filter((q) => q.s >= 0 && q.s < OVER); }

  /** Where a ray meets the water, as the set counts [x, y, z]: on top of it, or in the clear side that is turned to the child. */
  spot(cursor, point) {
    const o = this.set ?? { x: 0, y: 0, z: 0 }, ray = cursor?.components?.raycaster?.raycaster?.ray?.origin, eye = ray ?? { x: 0, y: 1.24, z: 0.22 }, p = point ?? { x: -0.6, y: 0.7, z: -3.3 }, dx = p.x - eye.x, dy = p.y - eye.y, dz = Math.min(-0.01, p.z - eye.z); let k = dy < -0.001 ? (LEVEL + o.y - eye.y) / dy : Infinity, z = eye.z + dz * k - o.z, y = LEVEL;
    if (!(z < FRONT - 0.04 && z > -4.4)) { k = (-1.5 + o.z - eye.z) / dz; z = -1.5; y = clamp(eye.y + dy * k - o.y, 0.5, LEVEL); } const x = clamp(eye.x + dx * k - o.x, -3.4, 2.1); return [x, y, x > 0.15 ? Math.max(z, -1.68) : z];
  }

  /** Each frame. `places`: name to [x, y, z] in the room, for what is there; `set`: where the pond stands; `halo`: the soft lights. */
  show(t, dt, places, set, halo) {
    this.set = set; for (const one of this.things) {
      const { hit, kind, name } = one, p = one.at = places[name] ?? null, h = hit.object3D; if (h) { if (p) { h.position.set(p[0], p[1], p[2]); /* a lamp is the thing of the evening: its box is before those of its neighbours */ if (name.startsWith('lamp')) { h.position.sub(EYE).multiplyScalar(0.5).add(EYE); h.scale.setScalar(0.5 * one.big); } h.rotation.y = name === 'water' ? 0 : Math.atan2(-p[0], 0.22 - p[2]); } else h.position.set(0, -20, 0); }
      one.warm += ((p && one.over.size && this.open(one) ? 1 : 0) - one.warm) * Math.min(1, dt * 7); if (one.warm < 0.02 || !p) continue; let [x, y, z] = [p[0], p[1], p[2] - kind[5]]; if (name === 'water') { const cursor = [...one.over][0], q = cursor?.components?.raycaster?.getIntersection?.(hit)?.point; if (!q) continue; const s = this.spot(cursor, q); x = s[0] + set.x; y = LEVEL + 0.008 + set.y; z = s[2] + set.z; }
      const breath = one.warm * (0.78 + 0.22 * Math.sin(t * 3.1)); halo.add(x, y, z, kind[3] * one.big, kind[4] * one.big, '#ffe3a0', 0.5 * breath);
    }
  }
  /** Where a thing is now, in the room. */
  place(name) { return this.things.find((q) => q.name === name)?.at ?? null; }
  remove() { for (const one of this.things) one.hit.remove(); }
}
