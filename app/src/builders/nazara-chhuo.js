/**
 * What answers when a child touches it in "Land and water forms" (nazara.js), and how: a first and a second answer for the two people, the birds, the pot, every form of the land and every thing that lives there.
 *
 * Each has a plain ball nobody sees, the size a small child can aim at; the ray of a hand, the mouse, a finger or a long look meets it (`.clickable`, as everywhere in the app). What is far away has its ball where it is SEEN,
 * also when the picture has come nearer. A touch is only written down: which thing, how often, how long ago. The answer is laid on top of what is going on anyway, from nothing back to nothing, so no touch can leave the land
 * wrong, and Back and Next need to know nothing of it. The time of an answer is the real one: also in a pause a bird nods. Registers nothing.
 */
import { HAATH } from './nazara-haath.js';
import { FORMS } from './nazara-duniya.js';
import { clamp01, smooth } from './nazara-stuff.js';

/** An answer is over after this many seconds. Where the middle of each form is in the land, and how many degrees wide its ball. */
const OVER = 4.2, AT = { mountain: [-250, 900, -4000, 12], hill: [940, 200, -980, 9], plain: [-140, 20, -560, 7], desert: [1300, 40, 60, 10], river: [90, 20, -1400, 4], lake: [150, 0, -478, 8], sea: [-560, 0, 60, 9], island: [-690, 24, -372, 6], ocean: [-7000, 0, -900, 7] };
/** Up within `rise`, there until `till`, and away within `fall`; and a swing that dies away. */
const hold = (t, rise, till, fall) => (t < 0 ? 0 : smooth(clamp01(t / rise)) * (1 - smooth(clamp01((t - till) / fall)))), swing = (t, fast, die) => Math.sin(t * fast * Math.PI * 2) * Math.exp(-t * die) * (1 - smooth(clamp01((t - OVER + 0.8) / 0.8)));

export class Chhuo {
  /** `play`: the component: its people `P`, its land, its things. */
  constructor(el, play) {
    this.el = el; this.play = play; this.now = 0; this.things = new Map(); const S = () => play.state, near = (n, r, at) => this.add(n, () => r, (out) => { const w = S() && S().dark < 0.5 && at(S()); if (!w) return false; out.set(...w); play.folk.localToWorld(out); return true; });
    for (const who of ['chutki', 'nana']) near(who, who === 'nana' ? 0.24 : 0.2, () => { const p = play.P[who]; return p.group.visible && p.headTo ? p.toRoom(p.onHead(0, -0.9, 0.1)) : null; });
    near('tota', 0.17, (s) => (s.birds?.tota ? s.birds.tota.map((v, i) => v + [0, 0.1, 0][i]) : null)); near('kabutar', 0.16, (s) => (s.birds?.kabutar ? s.birds.kabutar.map((v, i) => v + [0, 0.14, 0][i]) : null)); near('pot', 0.19, () => play.saaman.about(play.saaman.pot.position.toArray()).map((v, i) => v + [0, 0.16, 0][i])); near('basket', 0.19, () => play.saaman.about(play.saaman.basket.position.toArray()).map((v, i) => v + [0, 0.14, 0][i]));
    for (const n of ['camel', 'ox', 'boat', 'sail', 'tower', 'ship', 'whale', 'eagle']) this.add(n, () => this.size(n), (out) => { if (!S() || S().dark > 0.5) return false; const a = play.life.at[n]; if (!a) return false; if (a.far) return play.seen(a.at, out); play.life.all[n].hold.getWorldPosition(out); out.y += a.high * 0.55; return true; });
    for (const f of FORMS) this.add(f, () => 12 * Math.tan((AT[f][3] * Math.PI) / 180) * Math.min(1.5, play.state?.zoom[0] ?? 1) / play.wide(), (out) => { if (!S() || S().dark > 0.5 || (S().air && f !== 'lake')) return false; return play.seen(play.world.place(...AT[f]).at, out, 12); });
  }
  size(n) { const a = this.play.life.at[n]; if (!a) return 0.1; return a.far ? Math.max(0.42, ((a.r * 11) / 45) * (this.play.state?.zoom[0] ?? 1)) : Math.max(0.6, a.r * 0.55); }
  /** `where(out)`: the middle of the thing in the room, or false while it is not there to be touched; `r()`: how wide the ball. */
  add(name, r, where) {
    const el = document.createElement('a-entity'), over = new Set(), thing = { name, r, where, el, over, warm: 0, times: 0, list: [], here: false, at: new THREE.Vector3() }; el.setAttribute('geometry', { primitive: 'sphere', radius: 1, segmentsWidth: 10, segmentsHeight: 6 }); el.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); el.classList.add('clickable'); el.dataset.touch = name;
    const only = () => { const mesh = el.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const { raycast } = mesh; mesh.raycast = (ray, hits) => { if (thing.here) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = mesh.receiveShadow = mesh.visible = false; };
    el.addEventListener('object3dset', only); el.addEventListener('loaded', only); el.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); el.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0)); el.addEventListener('click', () => { if (thing.here) this.touched(thing); }); this.el.appendChild(el); this.things.set(name, thing);
  }
  touched(thing) { const last = thing.list.at(-1); /* a hand that trembles is one touch */ if (last && this.now - last.at < 0.35) return; thing.list.push({ n: thing.times % 2, at: this.now }); thing.times += 1; }
  /** A new step: the first touch gives the first answer again. */
  fresh() { for (const t of this.things.values()) { t.times = 0; t.list.length = 0; t.over.clear(); } }
  /** Once a frame: the balls go with their things; the light of a pointer that rests comes and goes softly. */
  tick(sec) { this.now += sec; for (const t of this.things.values()) { t.here = t.where(t.at) !== false; if (t.here) { t.el.object3D.position.copy(t.at); t.wide = t.r(); t.el.object3D.scale.setScalar(t.wide); } const to = t.here && t.over.size ? 1 : 0; t.warm += (to - t.warm) * (1 - Math.exp(-sec * 7)); if (t.list.length && this.now - t.list[0].at > OVER) t.list.shift(); } }
  of(name, each) { for (const { n, at } of this.things.get(name)?.list ?? []) { const t = this.now - at; if (t > 0 && t < OVER) each(n, t); } }
  /** Lay all answers on the state `s` of the story. */
  answer(s) {
    const T = s.touch = { nod: 0, turn: 0, pot: 0, basket: 0, rock: 0, sail: 0, hop: 0, lit: {}, flap: {}, jump: -1, blow: -1, camel: 0 }, least = (o, k, v) => { o[k] = Math.max(o[k] ?? 0, v); };
    for (const who of ['chutki', 'nana']) { const a = s.all[who], F = a.face, busy = [0, 1].map((i) => Math.max(0, ...a.arms[i].map(([k]) => k))), arm = (i, k, how) => a.arms[i].push([k * (1 - clamp01(busy[i] * 4)), how]); this.of(who, (n, t) => {
      const k = hold(t, 0.3, 1.9, 0.6), soon = hold(t, 0.16, 1.8, 0.5); least(F, 'smile', soon); a.gaze = { mixed: [a.gaze, 'child', smooth(soon)] };
      if (who === 'chutki') { if (n === 0) { arm(1, k, (p) => HAATH.wave(p, 1, t)); least(F, 'laugh', 0.8 * soon); a.roll += 0.09 * Math.sin(t * 6) * k; } else { least(F, 'laugh', soon); least(F, 'glad', hold(t - 0.5, 0.12, 0.5, 0.2)); a.sink += 0.045 * k * (0.5 - 0.5 * Math.cos(t * 10)); for (const i of [0, 1]) arm(i, k, (p) => HAATH.up(p, i)); } }
      else if (n === 0) { arm(1, k, (p) => HAATH.wave(p, 1, t, { fast: 1.3 })); least(F, 'laugh', 0.6 * soon); a.nod += 0.1 * k * Math.sin(t * 7); } else { arm(1, k, (p) => HAATH.heart(p, 1)); least(F, 'laugh', 0.8 * soon); least(F, 'glad', hold(t - 0.6, 0.12, 0.5, 0.2)); a.bow += 0.12 * k; } }); }
    for (const b of ['tota', 'kabutar']) this.of(b, (n, t) => { const k = hold(t, 0.1, 1.3, 0.5); T.flap[b] = Math.max(T.flap[b] ?? 0, n ? k : 0.01); T[b] = { bow: (n ? 0 : 0.5 * k * Math.abs(Math.sin(t * 7))), up: n ? 0.16 * k * Math.abs(Math.sin(t * 5)) : 0.03 * k * Math.abs(Math.sin(t * 9)), turn: n ? Math.PI * 2 * smooth(clamp01((t - 0.1) / 1.1)) : 0, q: t }; });
    this.of('pot', (n, t) => { T.pot += (n ? 0.22 : 0.13) * swing(t, n ? 2.2 : 1.6, 1.3); }); this.of('basket', (n, t) => { T.basket += (n ? 0.2 : 0.12) * swing(t, n ? 2.6 : 1.9, 1.4); });
    const light = (name, n, t) => { T.lit[name] = Math.max(T.lit[name] ?? 0, hold(t, 0.1, 1.2, 0.6)); void n; }; for (const w of ['camel', 'ox', 'boat', 'sail', 'tower', 'ship', 'whale', 'eagle']) this.of(w, (n, t) => light(w, n, t)); this.of('boat', (n, t) => { T.rock += (n ? 1 : 0.5) * swing(t, n ? 1.2 : 0.8, 0.9); }); this.of('sail', (n, t) => { T.sail += (n ? 1 : 0.5) * swing(t, n ? 1.1 : 0.7, 0.9); if (n && t < 2.2) T.jump = t / 2.2; }); this.of('camel', (n, t) => { T.camel = Math.max(T.camel, hold(t, 0.2, 1.4, 0.6) * (n ? 1 : 0.5)); }); this.of('ox', (n, t) => { T.nod = Math.max(T.nod, hold(t, 0.2, 1.2, 0.6) * (n ? 1 : 0.6)); }); this.of('tower', (n, t) => { T.beam = Math.max(T.beam ?? 0, hold(t, 0.2, n ? 3 : 1.6, 0.8)); }); this.of('eagle', (n, t) => { T.hop = Math.max(T.hop, hold(t, 0.4, n ? 1.8 : 0.9, 0.8) * (n ? 1 : 0.5)); }); this.of('whale', (n, t) => { if (t < 4) T.blow = 0.1 + t / 7; });
    /* a form lights up; the second time it also does what it can */ FORMS.forEach((f, q) => this.of(f, (n, t) => { const k = hold(t, 0.12, 1.3, 0.8); s.lit[q] = Math.max(s.lit[q], (n ? 0.45 : 0.8) * k); if (!n) return; if (f === 'mountain') { s.glit = Math.max(s.glit, k); if (s.i !== 1) s.fall = t + 0.05; } if (f === 'hill') s.tops[1] = Math.max(s.tops[1], k); if (f === 'plain') s.wave = Math.max(s.wave, 0.35 + 1.1 * k); if (f === 'desert') s.blow = Math.max(s.blow, 1.6 * k); if (f === 'river') s.run = Math.min(1.06, (t / 2.6) * 1.06) * (t < 3.4 ? 1 : 1); if (f === 'lake' || f === 'island') { const o = f === 'lake' ? 2 : 0; s.loop[o] = clamp01(t / 1.8) * 1.06; s.loop[o + 1] = hold(t, 0.1, 2.6, 0.8); } if (f === 'sea' || f === 'ocean') s.swell = Math.max(s.swell, 1.6 * k); }));
    return s;
  }
  remove() { for (const t of this.things.values()) t.el.remove(); this.things.clear(); }
}
