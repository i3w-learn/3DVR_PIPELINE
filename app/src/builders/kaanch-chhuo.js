/**
 * What answers in "Blends" (kaanch.js) when a child touches it: each thing in two ways, the second time in another.
 *
 * Every thing has a plain ball nobody sees; the ray of a hand, the mouse, a finger or a long look meets it (`.clickable`, as everywhere in the app). A touch is only written down here:
 * which thing, how often, how long ago. The time of an answer is the real one, not the lesson's. Registers nothing.
 */
import { LAMPS } from './kaanch-dher.js';
import { AT } from './kaanch-ghar.js';
import { clamp01, smooth } from './kaanch-log.js';

const OVER = 4.2;
export const hold = (t, rise, till, fall) => smooth(clamp01(t / rise)) * (1 - smooth(clamp01((t - till) / fall)));
export const swing = (t, fast, die) => (t <= 0 ? 0 : Math.sin(t * fast * Math.PI * 2) * Math.exp(-t * die) * (1 - smooth(clamp01((t - OVER + 0.8) / 0.8))));

export class Chhuo {
  constructor(el, play) {
    this.el = el; this.play = play; this.now = 0; this.things = new Map(); const s = () => play.state, add = (name, r, at) => this.#add(name, r, at);
    for (const i of [0, 1]) add(`letter${i}`, 0.3, () => { const p = s().glass?.parts; if (!p?.length || p[0].clear) return null; const two = p[0].ch.length > 1, m = two ? p[0] : p[i], h = play.sheesha.head; if (!m || m.size < 0.15) return null; const x = two ? m.x + (i ? h.pairs[m.ch].x + 0.3 : 0.3) * m.size : m.x + 0.32 * m.size; this.things.get(`letter${i}`).r = Math.max(0.11, 0.3 * m.size); return [x, m.y + 0.5 * m.size, m.z + 0.12 * m.size]; });
    add('thing', 0.24, () => { const c = s().thing; return c && c.q > 0.25 ? play.cheez.where(c.id) : null; });
    for (const who of ['munna', 'nani']) { add(who, 0.17, () => { const p = play.P[who]; return p.headTo ? p.toRoom(p.onHead(0, -0.1, 0.4)) : null; }); add(`${who}2`, 0.2, () => { const a = s()[who]; return a ? [a.x, a.y + (who === 'nani' ? 1.0 : 0.56), a.z + 0.08] : null; }); }
    for (const i of [0, 1, 2, 3]) add(`rest${i}`, 0.11, () => { const m = s().glass?.parts.find((p) => p.clear && p.index === i); return m && m.size > 0.25 ? [m.x + 0.32 * m.size, m.y + 0.5 * m.size, m.z + 0.1] : null; });
    for (const i of [0, 1]) add(`extra${i}`, 0.16, () => { const m = this.more?.[i]; return m && m.size > 0.1 ? [m.x + 0.3 * m.size * Math.cos(m.turn ?? 0), m.y + 0.55 * m.size, m.z + 0.05] : null; });
    for (let i = 0; i < 9; i += 1) add(`cell${i}`, 0.27, () => { const p = s().rack ? play.rack.places[i] : null; return p ? [p[0], p[1] + 0.27, p[2] + 0.05] : null; });
    for (const i of [0, 1]) add(`lamp${i}`, 0.24, () => [LAMPS[i][0], LAMPS[i][1] + 0.06, LAMPS[i][2]]);
    add('fire', 0.42, () => [AT.fire.x + 0.18, 0.95, AT.fire.z + 0.7]);
  }
  /** `at()`: the middle of the thing, in the set, or null while it is not there to be touched; `r`: how wide the ball. */
  #add(name, r, at) {
    const el = document.createElement('a-entity'), over = new Set(), thing = { name, r, el, over, warm: 0, times: 0, list: [], here: false, at: new THREE.Vector3(), place: at };
    el.setAttribute('geometry', { primitive: 'sphere', radius: 1, segmentsWidth: 10, segmentsHeight: 6 }); el.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); el.classList.add('clickable'); el.dataset.touch = name;
    const only = () => { const mesh = el.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (thing.here) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = mesh.receiveShadow = false; mesh.userData.castShadow = mesh.userData.receiveShadow = false; mesh.visible = false; };
    el.addEventListener('object3dset', only); el.addEventListener('loaded', only); el.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); el.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0)); el.addEventListener('click', (e) => this.aim(e, () => { if (thing.here) this.#touched(thing); })); this.el.appendChild(el); this.things.set(name, thing);
  }
  /**
   * A click is given by the browser to what the ray met a moment before; a finger that comes down somewhere else at once would wake the wrong thing. So the ray is cast again, from where
   * it points now, and the nearest thing on it has the touch. `own`: what to do when the ray cannot be known.
   */
  aim(e, own) {
    const c = e?.detail?.cursorEl?.components?.raycaster; if (!c) { own(); return; } const ray = this.ray ??= new THREE.Raycaster(), d = c.data; if (d.useWorldCoordinates) ray.set(this.from ??= new THREE.Vector3(), this.way ??= new THREE.Vector3()), ray.ray.origin.copy(d.origin), ray.ray.direction.copy(d.direction).normalize(); else ray.ray.copy(c.raycaster.ray); ray.far = 60;
    let best = null, near = Infinity; const meet = (el, act) => { const m = el.getObject3D('mesh'); if (!m) return; el.object3D.updateMatrixWorld(true); const h = ray.intersectObject(m, false)[0]; if (h && h.distance < near) { near = h.distance; best = act; } }; for (const t of this.things.values()) if (t.here) meet(t.el, () => this.#touched(t)); for (const k of this.play.game.cards) if (this.play.game.open(k.i)) meet(k.hit, () => this.play.game.choose(k.i)); (best ?? own)();
  }
  #touched(thing) { const last = thing.list.at(-1); /* a hand that trembles is one touch */ if (last && this.now - last.at < 0.35) return; thing.list.push({ n: thing.times % 2, at: this.now }); thing.times += 1; this.play.sound.play(/^(letter|rest|extra|cell)/.test(thing.name) ? 'ting' : 'soft'); }
  /** Letters that stand with the thing on the bench (S and N round the snake, T and R on the wagons). */
  extras(list) { this.more = list; list?.forEach((m, i) => this.of(`extra${i}`, (n, t) => { m.glow += 0.9 * hold(t, 0.08, 0.5, 0.5); if (n) m.turn = (m.turn ?? 0) + 0.3 * swing(t, 1.6, 2); else m.y += 0.10 * m.size * Math.max(0, Math.sin(Math.PI * clamp01(t / 0.36))); })); }
  /** A new step: the first touch gives the first answer again. */
  fresh() { for (const t of this.things.values()) { t.times = 0; t.list = []; } }
  /** Once a frame: the balls go with their things. */
  tick(sec) { this.now += sec; const { play } = this, on = Boolean(play.now && play.state); for (const t of this.things.values()) { const p = on ? t.place() : null; t.here = Boolean(p); if (p) { t.at.set(p[0], p[1], p[2]); play.set.localToWorld(t.at); t.el.object3D.position.copy(t.at); } t.el.object3D.scale.setScalar(t.r); t.warm += ((t.here && t.over.size ? 1 : 0) - t.warm) * (1 - Math.exp(-sec * 7)); if (t.list.length && this.now - t.list[0].at > OVER) t.list.shift(); } }
  /** The answers a thing is giving: `each(n, t)`: n 0 the first kind, 1 the second; t the seconds since the touch. */
  of(name, each) { for (const { n, at } of this.things.get(name)?.list ?? []) { const t = this.now - at; if (t >= 0 && t < OVER) each(n, t); } }
  /** Lay all answers on the state `s` of this moment. */
  answer(s) {
    s.room = {}; for (const id of ['lamp0', 'lamp1', 'fire']) this.of(id, (n, t) => { s.room[id] = Math.max(s.room[id] ?? 0, hold(t, 0.10, 1.0, 0.8) * (n ? 0.55 + 0.45 * Math.cos(t * 11) : 1)); }); this.play.rack.touch = []; for (let i = 0; i < 9; i += 1) this.of(`cell${i}`, (n, t) => { this.play.rack.touch[i] = { n, t }; });
    const g = s.glass?.parts; if (g) for (const m of g) if (m.clear) this.of(`rest${m.index}`, (n, t) => { m.glow += 0.9 * hold(t, 0.08, 0.5, 0.5); if (n) m.turn = (m.turn ?? 0) + 0.2 * swing(t, 1.6, 2); else m.y += 0.10 * m.size * Math.max(0, Math.sin(Math.PI * clamp01(t / 0.36))); }); if (g?.length && !g[0].clear) for (const i of [0, 1]) { const m = g[0].ch.length > 1 ? g[0] : g[i], key = i ? 'glowB' : 'glow', two = g[0].ch.length > 1; if (!m) continue; const more = (k) => { if (two && i) m.glowB = (m.glowB ?? m.glow) + k; else m[two ? key : 'glow'] += k; }; more(0.3 * this.things.get(`letter${i}`).warm); this.of(`letter${i}`, (n, t) => { more(0.9 * hold(t, 0.08, 0.5, 0.5)); if (two && t < 0.6) m.beam = [i ? 1.7 - 2 * t / 0.6 : -0.25 + 2 * t / 0.6, 0.15, Math.sin((Math.PI * t) / 0.6)]; if (n) m.turn = (m.turn ?? 0) + 0.16 * swing(t, 1.6, 2); else m.y += 0.07 * m.size * Math.max(0, Math.sin(Math.PI * clamp01(t / 0.36))); }); }
    if (s.thing) this.of('thing', (n, t) => { s.thing.touch = { n, t }; });
    for (const who of ['munna', 'nani']) { const p = s[who]; if (!p) continue; this.of(who, (n, t) => { const k = hold(t, 0.12, 1.1, 0.5); p.face.laugh = Math.max(p.face.laugh, 0.9 * k); p.face.glad = Math.max(p.face.glad, n ? 0 : 0.9 * hold(t, 0.12, 0.6, 0.3)); if (n) p.roll += 0.12 * k; else p.nod += 0.08 * swing(t, 1.6, 1.6); }); this.of(`${who}2`, (n, t) => { const k = hold(t, 0.15, 1.0, 0.4); p.face.laugh = Math.max(p.face.laugh, 0.7 * k); if (n) p.twist += 0.14 * swing(t, 1.2, 1.4); else p.hopY = (p.hopY ?? 0) + (who === 'munna' ? 0.05 : 0.0) * Math.max(0, Math.sin(Math.PI * clamp01((t - 0.05) / 0.4))); p.bow += who === 'nani' ? 0.05 * k : 0; }); }
  }
  remove() { for (const t of this.things.values()) t.el.remove(); this.things.clear(); }
}
