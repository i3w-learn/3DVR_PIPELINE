/**
 * What answers in "Number names 1 to 20" (chhapai.js) when a child touches it: each thing in two ways, the second time in another.
 *
 * Every thing has a plain ball nobody sees; the ray of a hand, the mouse, a finger or a long look meets it (`.clickable`, as everywhere in the app). A touch is only written down here:
 * which thing, how often, how long ago. The answer is added to what the thing is doing anyway, from nothing back to nothing, so no touch can leave the workshop wrong, and none ever
 * changes a letter, a figure or how many things there are. The time of an answer is the real one, not the lesson's. Registers nothing.
 */
import { AT } from './chhapai-ghar.js';
import { HAATH } from './chhapai-haath.js';
import { WHEEL } from './chhapai-press.js';
import { SHOWN, onRope } from './chhapai-kaagaz.js';
import { cellOf, kindOf, placeOf } from './chhapai-cheez.js';
import { WINDOW } from './chhapai-dher.js';
import { TAU, clamp01, during, mix, smooth } from './chhapai-log.js';

/** An answer is over after this many seconds. */
const OVER = 4.2;
const hold = (t, rise, till, fall) => smooth(clamp01(t / rise)) * (1 - smooth(clamp01((t - till) / fall)));
const swing = (t, fast, die) => Math.sin(t * fast * TAU) * Math.exp(-t * die) * (1 - smooth(clamp01((t - OVER + 0.8) / 0.8)));

export class Chhuo {
  constructor(el, play) {
    this.el = el; this.play = play; this.now = 0; this.things = new Map(); const s = () => play.state, add = (name, r, at) => this.#add(name, r, at);
    for (let j = 0; j < 9; j += 1) add(`letter${j}`, 0.15, () => { const w = s().word, a = w?.at?.[j]; if (!w || !(play.now.t > a + 0.05) || (w.down ?? 1) < 0.99 || w.play?.(j)?.sink > 0.01) return null; return play.akshar.place(w.word, w.n, j); });
    add('figure', 0.22, () => { const f = s().figures.at(-1); return f && f.k > 0.8 ? [f.x, f.y + 0.24, f.z + 0.1] : null; });
    for (let q = 0; q < 20; q += 1) add(`thing${q}`, 0.1, () => { const o = s().things; if (q >= o.n || (s().rack ?? 1) < 0.9 || !(o.each(q).k > 0.9)) return null; const p = placeOf(o.n, q); this.things.get(`thing${q}`).r = cellOf(o.n)[0] * 0.46; return [p[0], p[1], p[2] + 0.07]; });
    for (let q = 1; q <= 20; q += 1) add(`sheet${q}`, 0.16, () => { if (!(s().sheet.near > 0.98)) return null; const o = onRope(q, 1); return [o.x, o.y - o.wide * 0.375, o.z]; });
    add('billi', 0.17, () => [AT.perch.x + 0.02, AT.perch.y + 0.17, AT.perch.z + 0.04]); add('wheel', 0.15, () => (s().sheet.near > 0.1 || play.game?.shown ? null : [WHEEL.x + 0.12, WHEEL.y - 0.13, WHEEL.z + 0.12])); add('roller', 0.09, () => (s().sheet.near > 0.1 || play.game?.shown ? null : [1.33, AT.bench.y + 0.07, -1.80]));
    add('lamp', 0.17, () => (s().sheet.near > 0.1 ? null : [1.60, 2.84, -2.75])); add('window', 0.3, () => [WINDOW.x + 0.05, 2.25, WINDOW.z[0] + 0.14]); add('rope', 0.2, () => { const n = s().sheet.hung; if (s().sheet.near > 0.02 || n < 1) return null; const o = onRope(n, 0); return [o.x, o.y - 0.12, o.z + 0.02]; });
    add('made', 0.24, () => (s().sheet.made?.k > 0.97 ? [SHOWN.x, SHOWN.y, SHOWN.z + 0.05] : null));
    for (const who of ['munna', 'bua']) { add(who, 0.17, () => { const p = play.P[who]; return p.headTo ? p.toRoom(p.onHead(0, -0.1, 0.4)) : null; }); add(`${who}2`, 0.2, () => { const a = s()[who]; return [a.x, a.y + (who === 'bua' ? 1.0 : 0.56), a.z + 0.08]; }); }
  }
  /** `at()`: the middle of the thing, in the set, or null while it is not there to be touched; `r`: how wide the ball. */
  #add(name, r, at) {
    const el = document.createElement('a-entity'), over = new Set(), thing = { name, r, el, over, warm: 0, times: 0, list: [], here: false, at: new THREE.Vector3(), place: at };
    el.setAttribute('geometry', { primitive: 'sphere', radius: 1, segmentsWidth: 10, segmentsHeight: 6 }); el.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); el.classList.add('clickable'); el.dataset.touch = name;
    const only = () => { const mesh = el.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (thing.here) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = mesh.receiveShadow = false; mesh.userData.castShadow = mesh.userData.receiveShadow = false; mesh.visible = false; };
    el.addEventListener('object3dset', only); el.addEventListener('loaded', only); el.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); el.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0)); el.addEventListener('click', () => { if (thing.here) this.#touched(thing); }); this.el.appendChild(el); this.things.set(name, thing);
  }
  #touched(thing) {
    const last = thing.list.at(-1); /* a hand that trembles is one touch */ if (last && this.now - last.at < 0.35) return; thing.list.push({ n: thing.times % 2, at: this.now }); thing.times += 1;
    const { name } = thing, { sound } = this.play, n = this.play.state?.things.n ?? 0; if (name.startsWith('letter')) sound.play('tok'); else if (name.startsWith('thing') && kindOf(n) === 'ghanti') sound.play('bell', Number(name.slice(5))); else if (name === 'billi') sound.play('meow'); else if (name === 'wheel') sound.play('thud'); else sound.play('soft');
  }
  /** A new step: the first touch gives the first answer again. */
  fresh() { for (const t of this.things.values()) { t.times = 0; t.list = []; } }
  /** Once a frame: the balls go with their things. */
  tick(sec) { this.now += sec; const { play } = this, on = Boolean(play.now && play.state); for (const t of this.things.values()) { const p = on ? t.place() : null; t.here = Boolean(p); if (p) { t.at.set(p[0], p[1], p[2]); play.set.localToWorld(t.at); t.el.object3D.position.copy(t.at); } t.el.object3D.scale.setScalar(t.r); t.warm += ((t.here && t.over.size ? 1 : 0) - t.warm) * (1 - Math.exp(-sec * 7)); if (t.list.length && this.now - t.list[0].at > OVER) t.list.shift(); } }
  /** The answers a thing is giving: `each(n, t)`: n 0 the first kind, 1 the second; t the seconds since the touch. */
  of(name, each) { for (const { n, at } of this.things.get(name)?.list ?? []) { const t = this.now - at; if (t >= 0 && t < OVER) each(n, t); } }
  busy(name) { const t = this.things.get(name); return Boolean(t && (t.list.length || t.warm > 0.01)); }

  /** Lay all answers on the state `s` of this moment. */
  answer(s, P) {
    const F = s.figures.at(-1), T = s.things;
    /* letters: a hop and a puff of dust; or it leans to both sides and shines */
    if (s.word && [...s.word.word].some((_, j) => this.busy(`letter${j}`))) { const was = s.word.play; s.word.play = (j) => { const o = { ...(was?.(j) ?? {}) }, name = `letter${j}`; o.lit = Math.max(o.lit ?? 0, 0.3 * (this.things.get(name)?.warm ?? 0)); this.of(name, (n, t) => { if (n) { o.tilt = (o.tilt ?? 0) + 0.16 * swing(t, 1.5, 1.8); o.lit = Math.max(o.lit, 0.9 * hold(t, 0.1, 0.9, 0.4)); } else { const up = 0.42; o.hop = (o.hop ?? 0) + (t < up ? 0.09 * Math.sin((Math.PI * t) / up) : 0.02 * Math.max(0, swing(t - up, 3, 9))); o.lit = Math.max(o.lit, 0.7 * hold(t, 0.1, 0.5, 0.3)); if (t > up) o.puff = t - up; } }); return o; }; }
    /* the figure: its things count themselves with light; or it nods and they hop in turn */
    if (F) { F.lit = Math.max(F.lit ?? 0, 0.35 * this.things.get('figure').warm); this.of('figure', (n, t) => { F.lit = Math.max(F.lit, 0.6 * hold(t, 0.12, 0.6, 0.4)); if (n) F.lean = 0.10 * swing(t, 1.4, 2); else F.fat = 1 + 0.05 * swing(t, 3, 4); if (!T.n) return; const was = T.each, step = Math.min(0.32, 2.6 / T.n); T.each = (i) => { const o = { ...was(i) }, k = during(t, 0.15 + i * step, 0.15 + i * step + Math.max(0.36, step * 1.3), 0.12); o.lit = Math.max(o.lit ?? 0, 0.95 * k); if (n) o.hop = (o.hop ?? 0) + 0.025 * k; return o; }; }); }
    /* what is counted: it hops and shines; or it swings; a flame leaps up */
    for (let q = 0; q < T.n; q += 1) if (this.busy(`thing${q}`)) { const was = T.each, name = `thing${q}`; T.each = (i) => { const o = was(i); if (i !== q) return o; const a = { ...o, lit: Math.max(o.lit ?? 0, 0.3 * this.things.get(name).warm) }; this.of(name, (n, t) => { a.lit = Math.max(a.lit, 0.8 * hold(t, 0.08, 0.5, 0.4)); if (a.flame) a.flame *= 1 + 0.55 * hold(t, 0.1, 0.5, 0.5); const bell = kindOf(T.n) === 'ghanti'; if (n || bell) a.turn = (a.turn ?? 0) + (bell ? 0.45 : 0.22) * swing(t, 2.2, 1.7); if (!n) a.hop = (a.hop ?? 0) + 0.028 * Math.max(0, Math.sin(Math.PI * clamp01(t / 0.36))); }); return a; }; }
    { const w = s.sheet, lit = w.lit, hop = w.hop, wave = w.wave; w.lit = (n) => { let k = lit?.(n) ?? 0; const name = `sheet${n}`; k = Math.max(k, 0.4 * this.things.get(name).warm); this.of(name, (q, t) => { k = Math.max(k, 0.9 * hold(t, 0.1, 0.8, 0.5)); }); return k; }; w.hop = (n) => { let k = hop?.(n) ?? 0; this.of(`sheet${n}`, (q, t) => { if (!q) k += 0.03 * Math.max(0, Math.sin(Math.PI * clamp01(t / 0.4))); }); return k; }; w.wave = (n) => { let k = wave?.(n) ?? 1; this.of(`sheet${n}`, (q, t) => { k += (q ? 3 : 1) * hold(t, 0.15, 1.3, 0.8); }); this.of('rope', (q, t) => { k += (q ? 3.2 * hold(t - 0.05 * (w.hung - n), 0.2, 0.8, 0.8) : 2 * hold(t, 0.2, 1.3, 0.8)); }); return k; };
      this.of('made', (n, t) => { w.flap = (w.flap ?? 0) + (n ? 0 : 1.4 * hold(t, 0.15, 1.0, 0.7)); w.glow = Math.max(w.glow ?? 0, 0.7 * hold(t, 0.1, 0.8, 0.5)); w.lean = (w.lean ?? 0) + (n ? 0.12 * swing(t, 1.2, 1.8) : 0); }); }
    this.of('billi', (n, t) => { if (n) { s.cat.purr = Math.max(s.cat.purr ?? 0, hold(t, 0.3, 1.8, 0.5)); s.cat.sway = 0.18 * swing(t, 0.8, 0.8); } else { s.cat.meow = Math.max(s.cat.meow ?? 0, hold(t, 0.12, 0.6, 0.2)); s.cat.look = 'child'; } });
    this.of('wheel', (n, t) => { if (n) s.press.turn += TAU * smooth(clamp01(t / 1.8)); else s.press.turn += 0.7 * swing(t, 0.9, 1.6); }); this.of('roller', (n, t) => { s.roll = 1; if (n) s.rollHop = 0.05 * Math.max(0, Math.sin(Math.PI * clamp01(t / 0.4))); s.rolled = mix(s.rolled ?? 0, 0.5 - 0.5 * Math.cos(clamp01(t / 1.8) * TAU * (n ? 1 : 2)), hold(t, 0.02, 1.8, 0.1)); });
    s.lampSwing = 0; s.lampGlow = 0.25 * this.things.get('lamp').warm; this.of('lamp', (n, t) => { if (n) s.lampGlow = Math.max(s.lampGlow, hold(t, 0.12, 2.4, 0.8)); else s.lampSwing += 0.32 * swing(t, 0.75, 0.9); }); s.gust = 0; s.shine = 0; this.of('window', (n, t) => { if (n) s.gust += hold(t, 0.3, 2.2, 1.2); else s.shine += hold(t, 0.3, 1.8, 1.0); });
    /* the two of them: face and body are two places, so they have four answers between them */
    for (const who of ['munna', 'bua']) for (const part of ['', '2']) this.of(`${who}${part}`, (n, t) => { const a = s[who], p = P[who], k = hold(t, 0.22, 2.0, 0.5), kind = (part ? 2 : 0) + n; a.gaze = { mixed: [a.gaze, 'child', k] }; a.face.laugh = Math.max(a.face.laugh, (kind === 1 ? 0.5 : 0.85) * k); a.face.oh *= 1 - k; a.face.glad = Math.max(a.face.glad, 0.55 * hold(t - 0.3, 0.14, 0.6, 0.25)); const put = (i, how) => a.arms[i].push([k, how]); if (kind === 0) { put(1, HAATH.wave(p, 1, t, who === 'bua' ? { wide: 0.5, high: 0.16 } : {})); a.roll += 0.07 * k * Math.sin(t * 5); } else if (kind === 1) for (const i of [0, 1]) put(i, HAATH.namaste(p, i)); else if (kind === 2) for (const i of [0, 1]) put(i, HAATH.clap(p, i, t)); else { put(1, HAATH.thumb(p, 1)); if (who === 'munna') a.hopY = (a.hopY ?? 0) + 0.05 * Math.max(0, Math.sin(Math.PI * clamp01((t - 0.2) / 0.4))); } });
  }
  remove() { for (const t of this.things.values()) t.el.remove(); this.things.clear(); }
}
