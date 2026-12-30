/**
 * Ways through the yard (Baa Baa Black Sheep): where somebody is at a second of the film.
 *
 * A way is a list: first where they stand, then the walks, each { from, to, by, at }: from when to when (on the
 * film's clock), past which places, and where they stand after it, { x, z, yaw }. Between two walks they stand. Whoever
 * walks turns to where they are going, takes whole steps, and turns to face their place at the end. The land's own
 * height is `rise`; the veranda is a step up.
 */
import { stride } from './jadu-folk.js';
import { rise } from './bhedbaada-place.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const veer = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
/** Even walking that begins and ends softly: `a` is how much of the time that takes. */
const glide = (k, a) => { const v = 1 / (1 - a); return k < a ? (v * k * k) / (2 * a) : k > 1 - a ? 1 - (v * (1 - k) ** 2) / (2 * a) : v * (k - a / 2); };
/** How high one stands there: on the land, or up on the veranda. */
export const footing = (x, z) => rise(x, z) + 0.26 * smooth((-2.62 - x) / 0.26) * smooth((-3.28 - z) / 0.1);

export class Way {
  constructor(list) {
    let was = list[0]; this.first = list[0]; this.walks = list.slice(1).map((w) => {
      const points = [was, ...(w.by ?? []).map(([x, z]) => ({ x, z })), w.at].map((p) => new THREE.Vector3(p.x, 0, p.z)), curve = new THREE.CatmullRomCurve3(points, false, 'centripetal'), one = { ...w, start: was, curve, far: curve.getLength() }; was = w.at; return one;
    });
  }
  /** { x, y, z, yaw, walk: null or { gone, far, heading } } at `clock`. */
  at(clock) {
    let w = null; for (const one of this.walks) if (clock >= one.from) w = one; if (!w) return this.stand(this.first);
    if (clock >= w.to || w.far < 0.02) { if (w.far < 0.02 && clock < w.to) return { ...this.stand(w.at), yaw: veer(w.start.yaw, w.at.yaw, smooth((clock - w.from) / (w.to - w.from))) }; return this.stand(w.at); }
    const long = w.to - w.from, k = (clock - w.from) / long, e = glide(k, Math.min(0.3, 0.45 / long)), p = w.curve.getPointAt(clamp01(e)), d = w.curve.getTangentAt(clamp01(e)), heading = Math.atan2(d.x, d.z), turn = Math.min(0.45, long * 0.3);
    let yaw = veer(w.start.yaw, heading, smooth((clock - w.from + 0.12) / turn)); yaw = veer(yaw, w.at.yaw, smooth((clock - (w.to - turn)) / turn)); return { x: p.x, y: footing(p.x, p.z), z: p.z, yaw, walk: { gone: w.far * e, far: w.far, heading } };
  }
  /** 1 while they stand, softly 0 while they walk: for what the arms do. */
  still(clock) { let k = 1; for (const w of this.walks) if (w.far > 0.02) k = Math.min(k, Math.max(1 - smooth((clock - w.from + 0.4) / 0.4), smooth((clock - w.to + 0.05) / 0.45))); return k; }
  stand(p) { return { x: p.x, y: footing(p.x, p.z), z: p.z, yaw: p.yaw, walk: null }; }
}
/** Put somebody there, walking or standing. */
export function goAlong(who, p) { who.group.position.set(p.x, p.y, p.z); who.group.rotation.set(0, p.yaw, 0); if (p.walk) stride(who, p.walk.gone, p.walk.far, Math.sin(p.walk.heading - p.yaw), Math.cos(p.walk.heading - p.yaw), 1); return Boolean(p.walk); }
