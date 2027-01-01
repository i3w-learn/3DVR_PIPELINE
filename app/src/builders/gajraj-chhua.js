/**
 * Touch (gajraj.js): in every step a child may touch Hathi Raja, the two children, the mynah, the squirrel, the water
 * pot and the strings of marigolds, and where they are the food, the chair and the plate of ladoos: by ray, by finger, by
 * mouse or by looking long. Each answers with a small act of its own, and the second time with another.
 *
 * Here is only who was touched and when, on the clock of the step (`of`), the boxes that a ray meets, and the breath of
 * warm light that lies on a thing while a pointer rests on it (`warmed`). The acts themselves are where the figure
 * moves. So a pause holds an answer still; where a step ends in the middle of an answer, it eases back within `EASE`
 * seconds; Back and Next begin clean. Nobody has to touch anything: the story never waits for it.
 */
import { SIZE } from './gajraj-chaal.js';
import { GATE, onGate } from './gajraj-gali.js';
import { clamp01, smooth } from './gajraj-stuff.js';

/** How long each answers, in seconds. */
export const LONG = { trunk: 2.6, earL: 1.6, earR: 1.6, face: 2.0, bell: 2.2, footL: 1.7, footR: 1.7, back: 2.0, maina: 1.9, girl: 2.1, boy: 2.1, pot: 2.0, genda: 2.8, gilhari: 1.9, food: 1.7, chair: 1.5, thali: 3.0 };
/** The same thing rests so long after a touch; then the next touch begins its next answer, and the one going on is gone after `BLEND` seconds; his heavy trunk takes longer. */
const REST = 0.35, BLEND = 0.35, SLOW = { trunk: 0.75 };
/** An answer that was going on when its step ended is gone after so many seconds. */
const EASE = 0.3;
/** The children's skin and hair are light enough: on them the warm light is only half. */
const SOFT = { girl: 0.45, boy: 0.45 };
/** How far the warm light reaches round the middle of each, in metres. */
const GLOW = { trunk: 0.70, earL: 0.62, earR: 0.62, face: 0.62, bell: 0.30, footL: 0.46, footR: 0.46, back: 1.15, maina: 0.28, girl: 0.75, boy: 0.65, pot: 0.42, genda: 0, gilhari: 0.30, food: 0.50, chair: 0.85, thali: 0.42 };
const A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion();

/** A turn round (`angle(a)`, from 0 to a full circle) that is broken off goes back, or on to the full circle, whichever is nearer. */
export const spun = (q, angle) => { const full = Math.PI * 2, now = angle(q.a); return q.k >= 1 ? now : angle(Math.min(q.a, q.cut)) < Math.PI ? now * q.k : full + (now - full) * q.k; };

export class Chhua {
  constructor(el) {
    this.el = el; this.list = []; /* how much the story holds his trunk just now (gajraj-natak.js) */ this.held = 0; this.i = 0; this.t = 0; this.level = 0; this.over = new Map(Object.keys(LONG).map((n) => [n, new Set()])); this.u = { touchAt: { value: new THREE.Vector4(0, -9, 0, 1) }, touchWarm: { value: 0 } };
    this.boxes = {}; for (const [box, name] of [['trunkA', 'trunk'], ['trunkB', 'trunk'], ['trunkC', 'trunk'], ...Object.keys(LONG).filter((n) => n !== 'trunk').map((n) => [n, n])]) this.boxes[box] = this.target(name, box);
  }
  /** A box nobody sees that the ray meets. */
  target(name, box) {
    const el = document.createElement('a-entity'), over = this.over.get(name), who = (e) => e.detail?.cursorEl ?? 0; el.setAttribute('geometry', { primitive: 'box', width: 1, height: 1, depth: 1 }); el.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); el.classList.add('clickable'); el.dataset.touch = box;
    const hide = () => { const m = el.getObject3D('mesh'); if (m) { m.visible = false; m.castShadow = false; m.receiveShadow = false; } }; el.addEventListener('object3dset', hide); el.addEventListener('loaded', hide);
    el.addEventListener('click', () => this.touch(name)); el.addEventListener('mouseenter', (e) => over.add(who(e))); el.addEventListener('mouseleave', (e) => over.delete(who(e))); this.el.appendChild(el); return el;
  }
  touch(name) { const own = this.list.filter((q) => q.name === name && q.i === this.i), last = own.at(-1); if (last && this.t - last.at < REST) return; this.list.push({ name, i: this.i, at: this.t, n: own.length + 1, held: this.held ?? 0, sings: !!this.sings }); }
  /** A new moment: what belongs to another visit of this step, or to a second not reached yet, is forgotten. */
  now(i, t) { if (i !== this.i) { this.old = { i: this.i, t: this.t }; this.list = this.list.filter((q) => q.i === this.i && q.i !== i && this.t - q.at < LONG[q.name]); } else if (t < this.t - 0.05) this.list = this.list.filter((q) => q.i === i && q.at <= t); this.i = i; this.t = t; }
  /**
   * The answers of `name` that go on at second `t` of step `i`: `a` seconds old, the first, third … `odd`, and how much of
   * it is still there (`k`). One that began in the step just left goes on in both and eases back within `EASE` seconds;
   * one that was touched again gives way to the next, which begins at rest, so nothing jumps. `whole`: as if nothing had
   * come after it. `cut`: how old it was when it began to go.
   */
  of(name, i, t, whole = false) {
    const out = [], { old } = this, ease = 1 - smooth(this.t / EASE), mine = this.list.filter((q) => q.name === name);
    for (const q of mine) { const next = mine.find((o) => o.i === q.i && o.n === q.n + 1), own = q.i === i, late = !own && old && q.i === old.i && i === this.i, a = own ? t - q.at : late ? old.t - q.at + t : -1, since = next ? a - (next.at - q.at) : -1, stays = own && i === this.i ? 1 : ease, k = stays * (whole ? 1 : 1 - smooth(since / (SLOW[name] ?? BLEND))); if (a >= 0 && a < LONG[name] && k > 0) out.push({ a, at: t - a, n: q.n, odd: q.n % 2 === 1, k, held: q.held, sings: q.sings, cut: k >= 1 ? Infinity : since > 0 ? next.at - q.at : old.t - q.at, until: next ? next.at - q.at : Infinity }); }
    return out;
  }

  put(box, p, w, h, d, turn = null) { const o = this.boxes[box].object3D; o.position.copy(p); o.scale.set(w, h, d); if (turn) o.quaternion.copy(turn); }
  /** Each frame the boxes go where the things are. `more`: { name: [x, y, z, wide, high, deep] } for what is not there in every step. */
  follow(chaal, kids, maina, pot, more, off) {
    const at = (bone, x, y, z) => chaal.point(bone, x, y, z, A), between = (box, a, b, wide) => { chaal.point(a, 0, 0, 0, A); chaal.point(b, 0, 0, 0, B); const long = A.distanceTo(B), o = this.boxes[box].object3D; o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(UP, B.sub(A).normalize()); o.scale.set(wide, long + 0.12, wide); };
    between('trunkA', 'trunk1', 'trunk7', 0.38); between('trunkB', 'trunk7', 'trunk10', 0.32); between('trunkC', 'trunk10', 'finger', 0.30); this.put('earL', at('earL1', 0, -0.06, 0), 0.56, 0.84, 0.50); this.put('earR', at('earR1', 0, -0.06, 0), 0.56, 0.84, 0.50); this.put('face', at('head', 0, 0.15, 0.12), 0.62, 0.62, 0.52); this.put('bell', at('bell', 0, -0.07, 0), 0.30, 0.32, 0.30); this.put('footL', at('FL2', 0, 0.08, 0.03), 0.54, 0.50, 0.58); this.put('footR', at('FR2', 0, 0.08, 0.03), 0.54, 0.50, 0.58); this.put('back', at('spine', 0, -0.12, -0.18), 1.56 * SIZE, 0.95 * SIZE, 1.22 * SIZE, chaal.hathi.place.quaternion);
    this.put('maina', A.copy(maina.group.position).add(off).add(B.set(0, 0.14, 0.20)), 0.32, 0.34, 0.50); for (const [w, n] of ['boy', 'girl'].entries()) { const who = kids.both[w], g = who.group.position; this.put(n, A.set(g.x + who.hips.position.x, g.y + who.tall * 0.52, g.z).add(off), 0.46, who.tall * 1.04, 0.36); } this.put('pot', A.set(pot.x, 0.25, pot.z).add(off), 0.52, 0.56, 0.52); const mid = onGate(0.5), wide = Math.hypot(GATE.b.x - GATE.a.x, GATE.b.z - GATE.a.z); Q.setFromAxisAngle(UP, -Math.atan2(GATE.b.z - GATE.a.z, GATE.b.x - GATE.a.x)); this.put('genda', A.set(mid[0], mid[1] + 0.18, mid[2]).add(off), wide + 0.2, 0.75, 0.3, Q);
    for (const n of ['gilhari', 'food', 'chair', 'thali']) { const m = more[n]; if (m) this.put(n, A.set(m[0], m[1], m[2]).add(off), m[3], m[4], m[5]); else this.put(n, A.set(0, -30, 0), 0.01, 0.01, 0.01); }
  }
  /** The warm light comes and goes softly, and breathes while the pointer rests. */
  shine(sec, clock) {
    const name = [...this.over].find(([, s]) => s.size)?.[0] ?? null; if (name && name !== this.lit && this.level > 0.05) this.level = Math.max(0, this.level - sec * 7); else { if (name) this.lit = name; this.level = clamp01(this.level + (name ? sec * 5 : -sec * 3)); }
    const u = this.u; if (!this.lit) return; const o = this.boxes[this.lit === 'trunk' ? 'trunkB' : this.lit].object3D.position; u.touchAt.value.set(o.x, o.y, o.z, GLOW[this.lit] || 1); u.touchWarm.value = GLOW[this.lit] ? (SOFT[this.lit] ?? 1) * this.level * (0.80 + 0.20 * Math.sin(clock * 3.6)) : 0; this.genda = this.lit === 'genda' ? this.level * (0.80 + 0.20 * Math.sin(clock * 3.6)) : 0;
  }
  remove() { this.over.clear(); this.list = []; for (const b of Object.values(this.boxes)) if (b.parentNode) b.remove(); }
}

/** Everything under `roots` can take the warm light: the same stuff, with one more light in it. */
export function warmed(roots, u) {
  const done = new Map(); for (const root of roots) root.traverse((o) => {
    if (!o.isMesh || !o.material?.isMeshStandardMaterial) return; const m0 = o.material; if (!done.has(m0)) {
      const m = m0.clone(); m.onBeforeCompile = (s, r) => { m0.onBeforeCompile(s, r); Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 touchAt; uniform float touchWarm;').replace('#include <opaque_fragment>', '  { float far = distance(-vViewPosition, (viewMatrix * vec4(touchAt.xyz, 1.0)).xyz), warm = touchWarm * (1.0 - smoothstep(touchAt.w * 0.35, touchAt.w, far)), edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); outgoingLight = outgoingLight * (1.0 + warm * vec3(0.36, 0.20, 0.02)) + vec3(1.0, 0.62, 0.22) * warm * (0.035 + 0.60 * edge * edge * edge); }\n#include <opaque_fragment>'); };
      m.customProgramCacheKey = () => `${m0.customProgramCacheKey()}-touch`; m.userData.from = m0; done.set(m0, m);
    } o.material = done.get(m0);
  }); return [...done.values()];
}
