/**
 * "Top, middle, bottom; before, after, between": the verandah of a wooden house at a lake, just after rain. A shoe shelf with three boards: the cat takes the
 * top one, Chiku puts his chappals on the middle one and his shoes on the bottom one. Then three boats at the landing stage: 4, 5, 6.
 *
 * FLOW. Everything is a sum of the second of the step (baramda-kahani.js), and in the first second of a step it is mixed out of the last step going on, except
 * where the place itself changes behind a pale veil. So nothing jumps, a pause holds all still, and Back, Next and a photograph always show the same.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { Bachche } from './baramda-bachcha.js';
import { Billi } from './baramda-billi.js';
import { Place, STAGE, WALL } from './baramda-ghar.js';
import { Pair } from './baramda-joote.js';
import { ACTS, CUT, HOME, Kahani, SIZE, blend2 } from './baramda-kahani.js';
import { BaramdaKhel, LAMPS } from './baramda-khel.js';
import { Halka } from './baramda-halka.js';
import { Light } from './baramda-light.js';
import { Boats, ROW } from './baramda-naav.js';
import { EYE, Nazar, Veil, veil } from './baramda-nazar.js';
import { Lake, WATER } from './baramda-paani.js';
import { PLACES, Words } from './baramda-shabd.js';
import { Shelf } from './baramda-taak.js';
import { Touch, hold, swing } from './baramda-touch.js';
import { GLINT, stuffsGo } from './baramda-dher.js';
import { HANDS } from './baramda-tan.js';
import { U, V, after, allHere, clamp01, letPicturesGo, mix, smooth, some } from './baramda-stuff.js';

const FLOW = 1.0;
/** Where the open lake can be touched. */
const LAKE = [[ROW.x - 0.88, ROW.z + 0.10], [ROW.x + 0.86, ROW.z + 0.42]];
AFRAME.registerComponent('baramda', {
  schema: { plan: { type: 'string', default: '' } },
  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); this.lang = 'en'; const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set); this.eye = V(0, EYE, 0);
    this.lake = new Lake(set); this.light = new Light(root); this.place = new Place(set); this.shelf = new Shelf(set); this.boats = new Boats(set); this.pairs = { chappals: new Pair(set, 'chappals'), shoes: new Pair(set, 'shoes') }; for (const p of Object.values(this.pairs)) p.group.scale.setScalar(1);
    this.kids = new Bachche(set); this.cat = new Billi(set); this.words = new Words(set); this.story = new Kahani(this.plan, () => this.kids.P.chiku, this.cat); this.story.finger = HANDS.point; this.view = new Nazar(); this.veil = new Veil(root); this.game = new BaramdaKhel({ el: this.el, root, set, plan: this.plan }); const { place } = this; this.halka = new Halka(set, [place.back, place.plants, place.side, place.end]); this.drops(); this.fingers(); this.el.setObject3D('play', root);
  },
  getReady(how) { this.dark = true; return getReady(this, how, () => this.lake.ready && this.kids.loaded && this.cat.built && this.words.ready && this.boats.ready && allHere()).finally(() => { this.dark = false; }); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** Which step it is and which second of it. */
  moment() { return { i: Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t: stepSeconds() }; },
  tick(time, delta) {
    const { sceneEl } = this.el, lens = Boolean(sceneEl.renderer?.xr?.isPresenting), lang = this.lang = this.spoken(), sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000), { set, story, kids, cat, touch } = this; let { i, t } = this.moment(); if (this.now && this.now.i !== i) touch.fresh(); this.now = { i, t };
    set.position.set(...this.view.at(i, t, lens, this.dark)); set.updateMatrixWorld(true); const seen = Nazar.of(i, t); if (seen !== i) { t = this.plan.steps[seen].length + t; i = seen; }
    this.veil.show(veil(this.now.i, this.now.t)); const clock = this.starts[i] + t, gone = seen !== this.now.i, tale = this.tale = (this.game.see(this.now.i, this.now.t, lang, lens), story.tell(i, t, lang, gone ? BaramdaKhel.done(this.plan.steps[i]) : this.game.story)), was = i > 0 && !CUT[i] && t < FLOW ? story.tell(i - 1, this.plan.steps[i - 1].length + t, lang, BaramdaKhel.done(this.plan.steps[i - 1])) : null, k = was ? smooth(t / (FLOW * 0.9)) : 1; touch.tick(sec); this.answers(tale, t, clock);
    U.beat.value = GLINT.beat.value = clock; U.setAt.value.copy(set.position); U.setSize.value = 1; const near = tale.shelf, child = [-set.position.x, EYE - set.position.y, -set.position.z];
    this.light.show((this.mid ??= V()).set(...(near ? [i === 9 ? -1.6 : 0.2, 0.5, i === 9 ? -0.6 : 0] : [ROW.x + 0.5, 0.2, ROW.z + 0.4])).add(set.position), near && i !== 9 ? 2.1 : i === 9 ? 5.2 : 3.2);
    // The boy, and the shoes: where they are, his hands go.
    let left = null; if (was) { kids.stage({ chiku: was.boy }, clock, child); left = kids.was; } kids.stage({ chiku: tale.boy }, clock, child, left && { how: left, k }); for (const kind of ['chappals', 'shoes']) this.pairs[kind].each.forEach((m, n) => { const a = tale[kind][n], b = was?.[kind][n], d = n ? this.slip : (this.slip = this.slips(kind, tale, was, k)); m.position.set(...(b ? a.at.map((v, q) => mix(b.at[q], v, k)) : a.at)); m.position.add(d); m.quaternion.copy(b ? b.turn.clone().slerp(a.turn, k) : a.turn); m.scale.setScalar(SIZE); });
    if (cat.built && tale.cat) { let p = was?.cat ? blend2(was.cat, tale.cat, k) : tale.cat; const to = this.spot(p.lookTo, child); if (to) p = cat.looks(p, to, p.lookMuch ?? 1); cat.show(p, clock); }
    this.shelf.show(tale.lit.map((v, n) => (was ? mix(was.lit[n], v, k) : v))); [0, 1, 2].forEach((n) => { const b = tale.boats[n], a = was?.boats[n]; this.boats.show(n, clock, a ? { ahead: mix(a.ahead, b.ahead, k), rock: mix(a.rock, b.rock, k), lit: mix(a.lit, b.lit, k) } : b); }); for (const b of this.boats.all) b.group.visible = tale.seen;
    PLACES.forEach((_, n) => { const a = tale.words[n], b = was?.words[n]; if (a) this.words.show(n, t, b ? -9 : a.from, b ? mix(b.gone ?? 0, a.gone ?? 0, k) : a.gone ?? 0, a.beat, _.boat === undefined ? 0 : tale.boats[_.boat].ahead, i === 9 && _.boat !== undefined ? 1.15 : 1); else if (b) this.words.show(n, t + 99, 0, after(t, 0, 0.35), 0); else this.words.show(n, 0, 1); });
    this.lake.begin(clock); for (const r of tale.rings) this.lake.ring(...r); for (const r of this.more.rings) this.lake.ring(...r); this.roof(clock); this.halka.show(i === 9, sceneEl.camera, { boats: this.boats.all, deck: this.place.deck, words: this.words.all.length, finer: (far) => { this.place.stage.far(far); this.game.lampsFrom(far); this.words.from(far); this.beads.geometry = this.beadsAre[far ? 1 : 0]; } }); if (sceneEl.renderer) this.lake.draw(sceneEl.renderer, sceneEl.object3D, lens ? sceneEl.camera.getWorldPosition(this.eye) : this.eye.set(0, EYE, 0), [ROW.x, ROW.z], tale.seen);
    this.game.show(this.now.t, sec, touch, clock); this.rings(i, tale);
  },
  /** The bell of the boat that is the answer: when its number is said, and when its card is found. */
  rings(i, tale) { const n = [, , , , , , 0, 2, 1][i]; if (n === undefined || !tale.game) return; const at = this.boats.all[n]?.group.position; if (!at) return; for (const s of [tale.T.ans[0], tale.game[0].won + 0.9]) if (this.game.passes(s)) this.game.bell(at.clone().add(this.set.position), [784, 988, 880][n]); },
  /** A pair that he holds hangs from his fingers: how far his hand is from where it was meant to be, so far the pair goes with it. */
  slips(kind, tale, was, k) {
    const out = (this.slipV ??= V()).set(0, 0, 0), firm = was ? mix(was.held[kind], tale.held[kind], k) : tale.held[kind], P = this.kids.P.chiku; if (firm < 0.01) return out; const goal = (s) => { const l = s.boy.arms[1].filter(([w]) => w > 0.9).map(([, how]) => how).filter((how) => how.holds === kind); return l.length ? l.at(-1)().at : null; }, a = goal(tale), b = was ? goal(was) : null; if (!a && !b) return out; const g = a && b ? a.map((v, q) => mix(b[q], v, k)) : a ?? b; P.group.updateMatrixWorld(true); const w = P.toRoom(P.arms[1].wrist); return out.set(w[0] - g[0], w[1] - g[1], w[2] - g[2]).multiplyScalar(firm).clampLength(0, 0.09);
  },
  /** What the cat looks at: 'child', a place, or on the way from one to the other. */
  spot(g, child) { if (!g) return null; if (g === 'child') return child; if (g.mixed) { const [a, b, k] = g.mixed, u = this.spot(a, child), w = this.spot(b, child); return u.map((v, q) => mix(v, w[q], k)); } return g; },
  /** Drops hang at the edge of the roof, let go, and make a ring in the lake or a small splash on the stage. */
  drops() { this.beadsAre = [[8, 6], [6, 4]].map(([a, b]) => new THREE.SphereGeometry(1, a, b).scale(1, 1.35, 1)); this.beads = new THREE.InstancedMesh(this.beadsAre[0], new THREE.MeshPhysicalMaterial({ color: '#dbe9f2', roughness: 0.05, metalness: 0, envMapIntensity: 2.2, transparent: true, opacity: 0.75, fog: false }), 26); this.beads.frustumCulled = false; this.beads.userData = { castShadow: false, receiveShadow: false }; this.set.add(this.beads); },
  roof(clock) { const M = this.M4 ??= new THREE.Matrix4(), x = WALL.left - 0.75, y0 = WALL.high + 0.03; for (let n = 0; n < 26; n += 1) { const z = -0.38 + n * 0.158, T = 3.2 + 3.4 * some(n, 5), w = clock / T + some(n, 6), a = (w - Math.floor(w)), hang = 0.62; let y = y0 - 0.012 * smooth(a / hang), r = 0.0095 * smooth(a / hang); if (a > hang) { const e = (a - hang) * T; y -= 4.9 * e * e; if (y < -0.004) { r = 0; } } M.makeScale(r || 1e-6, r || 1e-6, r || 1e-6).setPosition(x, y, z); this.beads.setMatrixAt(n, M); } this.beads.instanceMatrix.needsUpdate = true; void STAGE; },
  /** What can be touched, each with a ball nobody sees; a first touch and a second have two answers. */
  fingers() {
    const touch = this.touch = new Touch(this.el), at = (out, x, y, z) => out.set(x, y, z).add(this.set.position), T = () => this.tale; touch.add('cat', 0.21, (out) => { const p = this.cat.now; if (!p || !T()?.shelf) return false; at(out, p.x, p.y + 0.24, p.z + 0.04); }); touch.add('boy', 0.17, (out) => { const w = T()?.boy.way; if (!w) return false; at(out, w.x, 0.88 - 0.8 * T().boy.sink, w.z); });
    for (const kind of ['chappals', 'shoes']) touch.add(kind, 0.12, (out) => { const p = T()?.[kind]; if (!p || !T().shelf) return false; at(out, ...[0, 1, 2].map((q) => (p[0].at[q] + p[1].at[q]) / 2 + (q === 1 ? 0.05 : 0))); }); touch.add('umbrella', 0.22, (out) => { if (!T()?.shelf) return false; at(out, 2.14, 0.62, WALL.z + 0.20); }); touch.add('pot', 0.19, (out) => { if (!T()?.shelf) return false; at(out, 2.24, 0.18, WALL.z + 0.62); }); [0, 1, 2].forEach((n) => touch.add(`boat${n}`, 0.42, (out) => { if (!T()?.seen) return false; const p = this.boats.all[n]?.group.position; if (!p) return false; at(out, p.x, WATER + 0.72, p.z); }));
    LAMPS.forEach(([x, y, z], n) => touch.add(`lamp${n}`, 0.065, (out) => { if (!T()?.seen || T().shelf) return false; at(out, x, y + 0.05, z); })); LAKE.forEach(([x, z], n) => touch.add(`lake${n}`, 0.22, (out) => { if (!T()?.seen || T().shelf) return false; at(out, x, WATER, z); })); touch.add('shelf', 0.13, (out) => { if (!T()?.shelf) return false; at(out, 0, 0.36, -0.30); });
  },
  /** The answers are added to what goes on anyway. No answer moves a thing to another board or a boat out of its row. */
  answers(tale, t, clock) {
    const { touch } = this, T_ = this.now.i, more = this.more = { rings: [] }; touch.of('cat', (n, a) => { const k = hold(a, 0.12, 1.8, 0.8), c = tale.cat; if (!c) return; if (n) { c.tail = [c.tail[0] + 1.4 * k, c.tail[1] + 0.5 * k * Math.sin(a * 7)]; c.head = [c.head[0], c.head[1] - 0.10 * k, c.head[2] + 0.34 * k * Math.sin(a * 6)]; if (c.feet && T_ > 1) { c.feet = c.feet.map((f) => [...f]); c.feet[0][1] += 0.075 * k * (0.6 + 0.4 * Math.sin(a * 11)); c.feet[0][2] += 0.03 * k; } } else { c.eyes = { ...c.eyes, happy: Math.max(c.eyes.happy, k), lid: Math.max(c.eyes.lid ?? 0, 0.96 * hold(a - 0.1, 0.12, 0.30, 0.16) * (a > 0.1 ? 1 : 0)) }; c.head = [c.head[0], c.head[1] - 0.16 * k, c.head[2] + 0.30 * k]; c.smile = 1; } }); touch.of('boy', (n, a) => { const k = hold(a, 0.12, 1.9, 0.8), s = tale.boy; s.face.laugh = Math.max(s.face.laugh, 0.9 * k); s.gaze = { mixed: [s.gaze, 'child', k] }; if (n) s.roll += 0.12 * k * Math.sin(a * 7); else s.nod -= 0.10 * k * Math.sin(a * 9); });
    for (const kind of ['chappals', 'shoes']) touch.of(kind, (n, a) => this.dance(kind, tale, n, a, t));
    touch.of('shelf', (n, a) => [0, 1, 2].forEach((b) => { const at = 0.05 + 0.32 * (n ? 2 - b : b); tale.lit[b] = Math.max(tale.lit[b], hold(a - at, 0.12, 0.45, 0.4) * (a > at ? 1 : 0)); }));
    this.game.fish.visible = false; LAKE.forEach(([x, z], q) => touch.of(`lake${q}`, (n, a) => { more.rings.push([x, z, a, 1.0]); if (!n) { more.rings.push([x, z, a - 0.35, 0.8]); return; } const k = a / 0.95; if (k < 1) { const f = this.game.fish, up = 4 * k * (1 - k); f.visible = true; f.position.set(x - 0.26 + 0.52 * k, WATER - 0.05 + 0.40 * up, z + 0.1); f.rotation.set(0, Math.PI / 2, 0); f.rotateX(-(1 - 2 * k) * 1.0); f.scale.setScalar(1.5); } more.rings.push([x + 0.26, z + 0.1, a - 0.92, 1.0]); }));
    let shake = 0; touch.of('umbrella', (n, a) => { shake += swing(a, n ? 2.6 : 1.4, 1.6) * 0.10; }); this.place.sticks.forEach((b, q) => { b.rotation.z = [0.13, -0.14][q] + shake * (q ? -1 : 1); }); let tip = 0, spin = 0; touch.of('pot', (n, a) => { if (n) spin += Math.PI * 2 * smooth(a / 1.6); else tip += swing(a, 1.5, 1.7) * 0.10; }); this.place.pot.rotation.set(0, spin, tip);
    [0, 1, 2].forEach((n) => touch.of(`boat${n}`, (q, a, at) => { const b = tale.boats[n], p = this.boats.all[n]?.group.position; b.rock += swing(a, 0.8, 0.9) * (q ? 0.6 : 1.0); if (q) b.ahead += 0.16 * Math.sin(Math.PI * clamp01(a / 2.4)); if (a < 0.1 && this.belled !== at) { this.belled = at; if (p) this.game.bell(p.clone().add(this.set.position), [784, 880, 988][n] * (q ? 1.5 : 1)); } b.lit = Math.max(b.lit, 0.6 * hold(a, 0.12, 0.8, 0.8)); if (p) more.rings.push([p.x, p.z + 0.2, a, 0.9]); })); void ACTS; void clock; void t;
  },
  /**
   * A pair that is touched. In his hand it swings and its own board lights up. On the floor it flies to its own board, stands there a while, and comes back to be fetched; or
   * it dances. On its board it dances; or it turns a somersault and lands where it stood. So no touch ever puts a pair on a wrong board.
   */
  dance(kind, tale, n, a, t) {
    const board = HOME[kind], where = tale.where[kind], glow = 0.9 * hold(a, 0.12, 2.2, 0.8), word = tale.words[board]; tale.lit[board] = Math.max(tale.lit[board], glow); if (word) word.beat = Math.max(word.beat ?? 0, hold(a, 0.12, 0.7, 0.4)); const each = tale[kind], turn = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
    if (where === 'hand') { const mid = [0, 1, 2].map((q) => (each[0].at[q] + each[1].at[q]) / 2), k = swing(a, n ? 2.4 : 1.3, 1.5) * 0.22; tale[kind] = each.map((s) => { const q = turn(0, n ? k : 0, n ? 0 : k), v = V(...s.at.map((w, c) => w - mid[c])).applyQuaternion(q); return { at: [mid[0] + v.x, mid[1] + v.y, mid[2] + v.z], turn: q.multiply(s.turn) }; }); return; }
    if (where === 'floor' && !n && !(tale.boy.way && this.now.i === 2 && t > 1.5)) { const home = this.story.both(this.story.onShelf(kind)), k = smooth(clamp01(a / 0.95)) * (1 - smooth(clamp01((a - 2.9) / 0.95))), arc = 4 * k * (1 - k); tale[kind] = each.map((s, q) => ({ at: s.at.map((v, c) => mix(v, home[q].at[c], k) + arc * [0, 0.62, 0.50][c]), turn: s.turn.clone().slerp(home[q].turn, k) })); return; }
    if (n) { const k = clamp01(a / 0.8), up = 4 * k * (1 - k), mid = [0, 1, 2].map((q) => (each[0].at[q] + each[1].at[q]) / 2), q = turn(-Math.PI * 2 * smooth(k), 0, 0); tale[kind] = each.map((s) => { const v = V(...s.at.map((w, c) => w - mid[c])).applyQuaternion(q); return { at: [mid[0] + v.x, mid[1] + v.y + 0.10 * up, mid[2] + v.z + 0.30 * up], turn: q.clone().multiply(s.turn) }; }); return; }
    tale[kind] = each.map((s, q) => { let h = 0; for (let b = 0; b < 3; b += 1) h += Math.sin(Math.PI * clamp01((a - 0.30 * b - 0.15 * q) / 0.28)); return { ...s, at: [s.at[0], s.at[1] + 0.030 * h, s.at[2]] }; });
  },
  remove() { this.gone = true; this.view.remove(); this.veil.remove(); this.touch.remove(); this.game.remove(); this.beadsAre.forEach((g) => g.dispose()); this.beads.material.dispose(); this.beads.dispose?.(); for (const p of [this.words, this.cat, this.kids, this.pairs.chappals, this.pairs.shoes, this.boats, this.shelf, this.place, this.light, this.lake]) p.remove(); stuffsGo(); letPicturesGo(); this.el.removeObject3D('play'); },
});
