/**
 * TOUCH: what the child can do in every step of "Aloo Kachaloo".
 *
 * Whoever or whatever is pointed at glows a little, as if it held its breath; when it
 * is touched it answers at once with a small act of its own, and the second time with
 * another. The story goes on all the while: an answer is laid over what somebody is
 * doing and is gone after a second and a half.
 *
 * What was touched, and when, is remembered with its step, so the scene is still a
 * sum of its second: a pause holds an answer still, and Back and Next leave none
 * behind. Nobody has to touch anything.
 */
export const LONG = 1.6;

export class Touch {
  constructor(el) { this.el = el; this.list = []; this.boxes = new Map(); this.warmth = {}; this.now = { i: 0, t: 0 }; }
  /** Something that can be touched: `w`, `h` how large it is to a ray. */
  add(what, w, h) {
    const box = document.createElement('a-entity'), over = new Set(), it = { what, box, over, on: false }; this.boxes.set(what, it); this.warmth[what] = 0;
    box.setAttribute('geometry', { primitive: 'box', width: w, height: h, depth: 0.04 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.touch = what;
    // Seen by the ray alone, and only while it can answer.
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const { raycast } = mesh; mesh.raycast = (ray, hits) => { if (it.on) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (it.on) this.touch(what); }); box.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box);
  }
  /** The second of the lesson. A step that begins (again) begins untouched. */
  see(i, t) { if (i !== this.now.i || t < this.now.t - 0.4) this.list = this.list.filter((p) => p.i !== i); this.now = { i, t }; }
  /** A second touch during an answer is kept, and answered as soon as that answer is over: nobody is ignored, and no arm jumps. */
  touch(what) { const { i, t } = this.now, before = this.list.filter((p) => p.what === what && p.i === i), last = before.at(-1); if (last && t < last.at + 0.35) return; this.list.push({ what, i, at: last ? Math.max(t, last.at + LONG) : t, n: before.length % 2 }); if (this.list.length > 24) this.list.shift(); }
  /** The answer that is on: { s: seconds since the touch, n: 0 the first, 1 the other }, or null. `part`: { i, real }, the second it is asked about. */
  of(what, { i, real }) { for (let k = this.list.length - 1; k >= 0; k -= 1) { const p = this.list[k]; if (p.what === what && p.i === i && real >= p.at && real < p.at + LONG) return { s: real - p.at, n: p.n }; } return null; }
  /** Where it is now, in the room; `on`: can it be touched; `wide`: narrower when somebody else looks out beside it. */
  put(what, x, y, z, on = true, wide = 1) { const it = this.boxes.get(what), o = it?.box.object3D; if (!o) return; it.on = on; if (!on) it.over.clear(); o.position.set(x, y, z); o.scale.x = wide; o.rotation.set(0, Math.atan2(-x, 0.22 - z), 0); }
  /** A breath of light on what is pointed at, 0 to 1. */
  warm(sec, clock) { for (const [what, it] of this.boxes) { const to = it.on && it.over.size ? 1 : 0; this.warmth[what] += (to - this.warmth[what]) * Math.min(1, sec * 8); } this.breath = 0.78 + 0.22 * Math.sin(clock * 4.2); return this; }
  glow(what) { const w = this.warmth[what] ?? 0; return w < 0.01 ? 0 : w * this.breath; }
  remove() { for (const { box } of this.boxes.values()) box.remove(); }
}
