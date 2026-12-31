/**
 * What answers when a child touches it in "Describing words" (vanbhoj.js), and how: a first and a second answer for everybody and every thing.
 *
 * Each has a plain ball nobody sees, the size a small child can aim at; the ray of a hand, the mouse, a finger or a long look meets it (`.clickable`). A touch is
 * only written down: which thing, how often, how long ago. The answer is laid on top of the story, from nothing back to nothing, so no touch can leave the
 * picnic wrong. The time of an answer is the real one: also in a pause the elephant calls. Registers nothing.
 */
import { HAATH } from './vanbhoj-haath.js';
import { shaped } from './vanbhoj-hathichaal.js';
import { clamp01, mix, smooth } from './vanbhoj-stuff.js';

const OVER = 4.2, hold = (t, rise, till, fall) => (t < 0 ? 0 : smooth(clamp01(t / rise)) * (1 - smooth(clamp01((t - till) / fall))));

export class Chhuo {
  /** `play`: the component. `play.lies(name)`: where a thing is, in the folk's own metres, or null. */
  constructor(el, play) {
    this.el = el; this.play = play; this.now = 0; this.things = new Map(); const R = { guddi: 0.14, nani: 0.24, hathi: 0.55, chuha: 0.09, jiraf: 0.5, apple: 0.11, lens: 0.11, basket: 0.16, cup: 0.13, kettle: 0.14, kulfi: 0.13, dabba: 0.2, takiya: 0.13, patthar: 0.18, tree: 1.0 };
    for (const [name, r] of Object.entries(R)) this.add(name, r, (out) => { const w = play.state && play.lies(name); if (!w) return false; out.set(...w).add(play.folk.position); return true; });
  }
  add(name, r, where) {
    const el = document.createElement('a-entity'), over = new Set(), thing = { name, r, where, el, over, warm: 0, times: 0, list: [], here: false, at: new THREE.Vector3() }; el.setAttribute('geometry', { primitive: 'sphere', radius: 1, segmentsWidth: 10, segmentsHeight: 6 }); el.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); el.classList.add('clickable'); el.dataset.touch = name;
    const only = () => { const mesh = el.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const { raycast } = mesh; mesh.raycast = (ray, hits) => { if (thing.here) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = mesh.receiveShadow = mesh.visible = false; };
    el.addEventListener('object3dset', only); el.addEventListener('loaded', only); el.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); el.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0)); el.addEventListener('click', () => { if (thing.here) this.touched(thing); }); this.el.appendChild(el); this.things.set(name, thing);
  }
  touched(thing) { const last = thing.list.at(-1); if (last && this.now - last.at < 0.35) return; thing.list.push({ n: thing.times % 2, at: this.now }); thing.times += 1; }
  fresh() { for (const t of this.things.values()) { t.times = 0; t.list.length = 0; t.over.clear(); } }
  tick(sec) { this.now += sec; for (const t of this.things.values()) { t.here = t.where(t.at) !== false; if (t.here) t.el.object3D.position.copy(t.at); t.el.object3D.scale.setScalar(t.r); const to = t.here && t.over.size ? 1 : 0; t.warm += (to - t.warm) * (1 - Math.exp(-sec * 7)); if (t.list.length && this.now - t.list[0].at > OVER) t.list.shift(); } }
  of(name, each) { for (const { n, at } of this.things.get(name)?.list ?? []) { const t = this.now - at; if (t > 0 && t < OVER) each(n, t); } }
  /** How long ago the hero of the step was touched, for the word to do its act once more. */
  again(name) { const l = this.things.get(name)?.list.at(-1); return l ? this.now - l.at : null; }
  /** Lay all answers on the state `s` of the story. */
  answer(s) {
    const least = (o, k, v) => { o[k] = Math.max(o[k] ?? 0, v); }; s.sparks = []; const jig = (p, v) => { p.jig = (p.jig ?? 0) + v; };
    for (const who of ['guddi', 'nani']) { const a = s.all[who], F = a.face, busy = [0, 1].map((i) => (who === 'nani' && a.arms[i].length === 1 && a.fly ? 0 : Math.max(0, ...a.arms[i].map(([k]) => k)))), arm = (i, k, how) => a.arms[i].push([k * (1 - clamp01(busy[i] * 4)), how]); this.of(who, (n, t) => {
      const k = hold(t, 0.3, 1.9, 0.6), soon = hold(t, 0.14, 1.8, 0.5); least(F, 'smile', soon * 1.4); a.gaze = { mixed: [a.gaze, 'child', smooth(soon)] }; if (n === 0) { arm(1, k, (p) => HAATH.wave(p, 1, t)); arm(0, k * clamp01(busy[1] * 4), (p) => HAATH.wave(p, 0, t)); least(F, 'laugh', 0.65 * soon); a.roll += 0.09 * Math.sin(t * 6) * k; } else { least(F, 'laugh', soon); least(F, 'glad', hold(t - 0.4, 0.12, 0.5, 0.2)); if (!a.fly) a.sink += 0.05 * k * (0.5 - 0.5 * Math.cos(t * 10)); a.nod += 0.12 * k * Math.sin(t * 8); for (const i of [0, 1]) arm(i, k, (p) => HAATH.clap(p, i, t)); } }); }
    const h = s.hathi; if (h) this.of('hathi', (n, t) => { const k = hold(t, 0.3, 1.8, 0.7), soon = hold(t, 0.14, 1.9, 0.6); h.ears = h.ears.map((v, i) => mix(v, 0.75 + 0.25 * Math.sin(t * 9 + i * 0.3), soon)); if (n === 0) { h.up = shaped([[h.up, 1 - k], [[0.3, 0.42, 0.56, 0.5, 0.2], k]]); if (h.hold) h.hold = [h.hold[0], h.hold[1], h.hold[2], h.hold[3] * (1 - k)]; h.jaw = mix(h.jaw ?? 0, 0.7, k); h.head = [h.head[0] - 0.12 * k, h.head[1], h.head[2]]; } else { h.head = [h.head[0] + 0.16 * Math.sin(t * 7) * k, h.head[1], h.head[2] + 0.1 * Math.sin(t * 3.5) * k]; h.joy = Math.max(h.joy ?? 0, soon); h.lids = [hold(t, 0.12, 0.5, 0.2), 0]; s.sparks.push(['hathi', t]); } });
    const j = s.jiraf; if (j) this.of('jiraf', (n, t) => { const k = hold(t, 0.25, 1.8, 0.7); if (n === 0) { j.head = [0.22 * Math.sin(t * 5) * k, 0.12 * Math.sin(t * 7) * k, 0.2 * Math.sin(t * 4) * k]; j.earL = [0.6 * k * Math.abs(Math.sin(t * 11)), 0.4 * k, 0]; j.earR = [0.6 * k * Math.abs(Math.sin(t * 11 + 1)), 0.4 * k, 0]; } else { j.tongue = Math.max(j.tongue ?? 0, 0.95 * k); j.curl = 0.8 * Math.sin(t * 7) * k; j.jaw = 0.4 * k; s.sparks.push(['jiraf', t]); } });
    const m = s.chuha; if (m) this.of('chuha', (n, t) => { const k = hold(t, 0.12, 1.7, 0.5); if (n === 0) { m.wave = Math.max(m.wave, k); m.joy = Math.max(m.joy, k); m.eats *= 1 - k; } else { m.hop = 0.03 * Math.abs(Math.sin(t * 9)) * k; m.spin = Math.PI * 2 * smooth(clamp01(t / 1.1)); m.joy = Math.max(m.joy, k); m.eats *= 1 - k; } });
    for (const [name, p] of Object.entries(s.props)) this.of(name, (n, t) => { const k = hold(t, 0.1, 1.3, 0.6); if (name === 'takiya') { p.press = Math.max(p.press ?? 0, hold(t, 0.14, 0.6, 1.5)); if (n) { p.dent = [0.12, 0.03]; jig(p, 0.22 * Math.sin(t * 7) * Math.exp(-t * 1.4)); s.sparks.push([name, t]); } } else if (name === 'patthar') { s.sparks.push([name, t, 1]); if (n) { const g = s.all.guddi; least(g.face, 'laugh', 0.8 * k); g.nod += 0.12 * k * Math.sin(t * 9); } } else if (name === 'cup') { s.steam = s.steam.map(([a, z, w, o]) => [a, [z[0] * (1 + 0.5 * k), z[1] * (1 + (n ? 0.9 : 0.5) * k)], Math.min(1, w * (1 + k)), o]); if (n) jig(p, 0.12 * Math.sin(t * 24) * Math.exp(-t * 3)); } else if (n === 0) jig(p, 0.4 * Math.sin(t * 9) * Math.exp(-t * 1.6)); else { p.big = 1 + 0.22 * k; s.sparks.push([name, t]); } });
    this.of('tree', (n, t) => { s.stir = Math.max(s.stir ?? 0, hold(t, 0.12, 1.3, 1)); if (n) s.sparks.push(['tree', t]); }); return s;
  }
  remove() { for (const t of this.things.values()) t.el.remove(); this.things.clear(); }
}
