/**
 * "Animals and their babies" as one small film in an Indian farm yard, at the first sun after a night's light rain: every step of
 * evs-lkg-animal-babies, written by tools/build/youngones.js. (mamta: a mother's love.)
 *
 * Everything is a sum of the step's own second (lesson-seconds.js) and of the second at which the child has answered, so that Back, Next and
 * Pause are always right; in the first moment of a step it is mixed out of the last step going on.
 *
 *   mamta-acts.js     what happens, word by word, and where the view stands     mamta-khel.js    the game: "Whose baby is this?"
 *   mamta-janwar.js   the ten animals   mamta-body.js skin, hair, eyes   mamta-oon.js wool   mamta-pankh.js feathers   mamta-rig.js joints
 *   mamta-chaal.js    how they stand and go                                     mamta-jawab.js   how they answer a touch
 *   mamta-place.js    earth, water, air, far land, wall, neem, flowers          mamta-ghar.js    house and shed
 *   mamta-things.js   straw, bucket, basket, leaf, bell, sparrow                mamta-word.js the words   mamta-stuff.js small sums
 *
 * THE SET MOVES, the child stands still: the yard is laid so that its ground is always the floor under the child's feet. On a screen it comes nearer for the
 * small ones; in a headset it changes its size only while the glass is dark for a blink (`dim`), so nobody ever feels carried.
 *
 * TOUCH. Whoever and whatever is seen answers (phulwari-touch.js): at once, with a small act of its own, a second touch with another. An answer is
 * laid over what goes on anyway, softly, from nothing back to nothing, so none can leave the story wrong. While the question stands, the baby's real
 * mother may be touched instead of her card.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { letGo, studioLight } from './finish-kit.js';
import { Touch } from './phulwari-touch.js';
import { Acts, BLINK, PAIRS } from './mamta-acts.js';
import { letBodiesGo } from './mamta-body.js';
import { Ghar } from './mamta-ghar.js';
import { Janwar } from './mamta-janwar.js';
import { Ease, answer } from './mamta-jawab.js';
import { MaaKhel } from './mamta-khel.js';
import { DRIPS, FLOWERS, HOMES, PUDDLES, Place } from './mamta-place.js';
import { Bits, Things, bellOn, tuftOn } from './mamta-things.js';
import { TAU, U, V, after, allHere, blend, clamp01, hold, letPicturesGo, mix, rgb, smooth, swing } from './mamta-stuff.js';
import { Words } from './mamta-word.js';

const EYE = [0, 1.26, 0.22], FLOW = 1.15;
/** Who lives here: the file of each, its head's height and reach ahead, where a touch finds it (ahead, up from how the hips stand, how wide), and how the water mirrors it (body: height, size, colour; head: size, colour). */
const WHO = {
  cow: { file: 'gai', head: [1.06, 0.95], ball: [0.35, 0.95, 0.44], glass: [0.92, 0.36, '#cbb08a', 0.17, '#b89a72'] }, calf: { file: 'bachhda', head: [0.80, 0.50], ball: [0.12, 0.58, 0.29], glass: [0.62, 0.20, '#c08a50', 0.11, '#c69660'] },
  ewe: { file: 'bhed', head: [0.72, 0.50], ball: [0.12, 0.50, 0.28], glass: [0.52, 0.25, '#e2d6bd', 0.10, '#d6c5a6'] }, lamb: { file: 'memna', head: [0.42, 0.25], ball: [0.05, 0.28, 0.18], glass: [0.29, 0.13, '#eee6d2', 0.07, '#eadfc8'] },
  dog: { file: 'kutta', head: [0.56, 0.42], ball: [0.10, 0.40, 0.24], glass: [0.42, 0.15, '#b98850', 0.09, '#c39a66'] }, puppy: { file: 'pilla', head: [0.22, 0.15], ball: [0.04, 0.14, 0.125], glass: [0.14, 0.08, '#c89a62', 0.06, '#d2ac78'] },
  cat: { file: 'billi', head: [0.28, 0.24], ball: [0.05, 0.21, 0.155], glass: [0.21, 0.10, '#a08a6c', 0.06, '#aa957a'] }, kitten: { file: 'billota', head: [0.13, 0.10], ball: [0.02, 0.09, 0.095], glass: [0.09, 0.05, '#b09a7c', 0.04, '#b9a68a'] },
  hen: { file: 'murgi', head: [0.38, 0.12], ball: [0.0, 0.23, 0.148], glass: [0.21, 0.11, '#8f4f28', 0.05, '#b0402c'] }, chick: { file: 'chuza', head: [0.09, 0.03], ball: [0, 0.055, 0.065], glass: [0.05, 0.035, '#f0c648', 0.025, '#f2cc52'] },
}, NAMES = Object.keys(WHO), HIDES = { heap: 'lamb', shed: 'calf', bucket: 'puppy', basket: 'kitten', leaf: 'chick' }, THINGS = ['heap', 'shed', 'bucket', 'basket', 'leaf', 'flowers', 'flowersL', 'bird', 'door', 'puddle', 'puddleL'], BALLS = { heap: 0.34, shed: 0.34, bucket: 0.19, basket: 0.24, leaf: 0.18, flowers: 0.2, flowersL: 0.2, bird: 0.085, door: 0.45, puddle: 0.24, puddleL: 0.24 };
/** A child points at a face: each has a ball of its own (how wide), which tells the same touch as the body's. */
const FACES = { cow: 0.21, calf: 0.16, ewe: 0.15, lamb: 0.105, dog: 0.095, puppy: 0.068, cat: 0.058, kitten: 0.048, hen: 0.05, chick: 0.03 }, face = (n) => `${n} face`;
const HUES = Object.fromEntries(NAMES.map((n) => [n, [rgb(WHO[n].glass[2]), rgb(WHO[n].glass[4])]])), WATER = { puddle: 1, puddleL: 0 };

AFRAME.registerComponent('mamta', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; });
    const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set); this.light = studioLight(root, { color: '#ffd7a0', strong: 1.1, from: [2.8, 2.2, -4.2], to: [0, 0.8, -1.8] });
    this.place = new Place(root, set); this.ghar = new Ghar(set); this.stuff = new Things(set); this.bits = new Bits(set); this.words = new Words(root, this.plan.steps); this.acts = new Acts(this.plan); this.ease = new Ease(); this.rings = []; this.feet = {}; this.herd = Object.fromEntries(NAMES.map((n) => [n, new Janwar(set, WHO[n].file)])); this.khel = new MaaKhel({ el: this.el, root, game: this.plan.game });
    const dress = (n, f) => this.herd[n].ready.then((a) => { if (!this.gone) f(a); }); dress('cow', (a) => bellOn(a, { at: [0, 1.17, 0.74], way: [0, 0.55, 0.83], size: 0.058, bone: 'neck1', hang: -0.11 })); dress('calf', (a) => bellOn(a, { at: [0, 0.745, 0.42], way: [0, 0.55, 0.83], size: 0.032, bone: 'neck2', hang: -0.045 })); dress('lamb', tuftOn);
    this.touch = new Touch(this.el); this.spots = {}; for (const name of [...NAMES, ...THINGS, ...NAMES.map(face)]) this.touch.add(name, 0.3, (out) => { const p = this.spots[name]; return p ? out.set(p[0], p[1], p[2]) : false; }); for (const n of NAMES) { const body = this.touch.things.get(n), its = this.touch.things.get(face(n)); its.list = body.list; Object.defineProperty(its, 'times', { get: () => body.times, set: (v) => { body.times = v; } }); }
    this.el.setObject3D('play', root);
  },
  /** All that is heavy happens in the dark before step 1 (get-ready.js). */
  getReady(how) { this.dark = true; Promise.all(Object.values(this.herd).map((a) => a.ready)).then(() => { this.here = true; }, (e) => { console.error('[mamta]', e); this.here = true; }); return getReady(this, how, () => this.here && this.khel.ready && allHere()).finally(() => { this.dark = false; }); },
  remove() {
    this.gone = true; for (const o of [this.touch, this.light, this.bits, this.khel, ...Object.values(this.herd)]) o.remove?.(); this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose(); } }); letBodiesGo(); letPicturesGo(); letGo(); this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** Something of step `i` at second `t`, mixed out of the last step going on while the new one begins. `cut`: who would have to cross the yard for it is in its new place at once. */
  flow(i, t, of, over = FLOW, cut = false) { const b = t < over ? this.origin(i) : null, z = of(i, t); if (!b || b.i === i) return z; if (this.acts.near) return t < BLINK ? of(b.i, b.t + t) : z; /* in a headset all is in its new place behind the dark of the blink */ const a = of(b.i, b.t + t); return cut && Math.hypot(a.x - z.x, a.z - z.z) > 0.4 ? z : blend(a, z, smooth(t / over)); },
  /** The view in a headset: of another size only once the glass is dark; of the same size it glides. */
  glass(i, t, from) { const { acts } = this, was = from && from.i !== i ? acts.view(from.i, from.t, true) : null; return was && t < BLINK ? was : acts.view(i, t, true); },
  /** A dark ball round the child's eyes, there only for the blink. */
  dimmed(k) {
    if (k < 0.01) { if (this.night) this.night.visible = false; return; } if (!this.night) { this.night = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: '#1a120c', side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); this.night.renderOrder = 999; this.night.frustumCulled = false; this.root.add(this.night); }
    this.night.visible = true; this.night.material.opacity = k; this.root.worldToLocal(this.el.sceneEl.camera.getWorldPosition(this.night.position));
  },
  /** Tails, wind and dust go by a clock that runs on from step to step, also when a step was left early: nothing that swings jumps. */
  runs(i, t, dt) { const own = this.starts[i] + t; if (this.ran && this.ran.i !== i) this.carry = this.ran.at + dt - own; const at = own + (this.carry ?? 0); this.ran = { i, at }; return at; },
  /** Where the caption begins on this screen, as a slope below the middle: the view keeps feet above it. */
  caption() { const c = this.el.sceneEl.camera, h = innerHeight, r = document.querySelector('#controls')?.getBoundingClientRect(), top = r?.height && r.top > h / 2 ? r.top : h; return c?.isPerspectiveCamera ? Math.max(0.35, Math.min(0.577, ((top - h / 2) / (h / 2)) * Math.tan(((c.fov / 2) * Math.PI) / 180))) : 0.577; },

  tick(time, delta) {
    const number = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = number - 1, t = stepSeconds(), dt = Math.min(0.1, Math.max(0, delta ?? 16) / 1000), clock = this.runs(i, t, dt), { set, acts, bits, touch, herd, khel } = this, act = this.plan.steps[i].act;
    if (this.now && this.now.i !== i) { this.last = this.now; acts.enters(i, this.now); touch.fresh(); } else if (this.now && t < this.now.t - 0.4) acts.enters(i, this.last ?? { i: i - 1, t: 0 }); this.now = { i, t }; const lang = acts.lang = this.spoken(), from = this.origin(i), early = this.last && from === this.last && this.last.t < this.plan.steps[this.last.i].length - 0.4; // the step before was left by Next or Back
    this.light.tick?.(); const worn = khel.worn = !!this.el.sceneEl.renderer?.xr?.isPresenting || !!this.asIfWorn; acts.near = worn ? 1 : 0; khel.sign = worn ? acts.sign(i) : null; { /* words and cards hang by the height of the child's own eyes, looked at once when a step begins, so that nothing goes along with the head */ if (!worn) this.upTo = this.up = undefined; else { if (this.upTo === undefined || this.upOf !== i) { this.upOf = i; this.upTo = Math.max(-0.35, Math.min(0.6, this.el.sceneEl.camera.getWorldPosition(V()).y - 1.2)); } this.up = (this.up ?? this.upTo) + (this.upTo - (this.up ?? this.upTo)) * Math.min(1, dt * 1.5); } khel.up = this.up ?? 0; } if ((this.since = (this.since ?? 9) + dt) > 0.4) { this.since = 0; this.barTo = this.caption(); this.barNow ??= this.barTo; } this.barNow += (this.barTo - this.barNow) * Math.min(1, dt * 5); if (this.dark) this.barNow = this.barTo; acts.bar = this.barNow;

    /* the game: what the child has chosen, a card or the mother herself */
    khel.see(i, this.plan.steps[i], t, lang, i >= 2 && i % 2 === 0 ? acts.ask(i) : 1e6, i >= 2 && i % 2 === 0 ? acts.self(i) : 1e6); if (i >= 2 && i % 2 === 0) { const l = touch.things.get(PAIRS[i / 2 - 1][0]).list.at(-1)?.at; if (l !== undefined && l !== this.heard) { this.heard = l; if (khel.asking) khel.choose(this.plan.steps[i].game.right); } } if (khel.right < Infinity) acts.won[i] = khel.right;

    const eye = this.look ?? (worn ? this.glass(i, t, from) : this.flow(i, t, (n, at) => acts.view(n, at, false))), size = EYE[1] / eye[1]; this.dimmed(worn ? acts.dim(i, t, from && acts.view(from.i, from.t, true)) : 0); set.scale.setScalar(size); set.position.set(EYE[0] - eye[0] * size, 0, EYE[2] - eye[2] * size); set.updateMatrixWorld(true); U.setAt.value.copy(set.position); U.setSize.value = size; U.beat.value = clock;
    const answers = (name) => { const l = []; touch.of(name, (n, s) => l.push([n, s])); return l; }, first = this.dark && t === 0; bits.begin();

    /* the animals */
    const poses = {}, w = { child: eye }; for (const n of NAMES) { const p = this.poses?.[n], [y, ahead] = WHO[n].head; w[n] = p ? [p.x + Math.sin(p.yaw) * ahead, y + p.y + p.hip[0], p.z + Math.cos(p.yaw) * ahead] : null; }
    for (const [k, pair] of PAIRS.entries()) for (const n of pair) {
      const a = herd[n]; if (!a.built) continue; const baby = n === pair[1], own = 2 * k + (baby ? 2 : 1), hide = Object.keys(HIDES).find((h) => HIDES[h] === n), call = baby && i < own ? Math.max(0, ...answers(hide).map(([q, s]) => hold(s, hide === 'leaf' ? 0.75 : 0.28, q ? 2.6 : 1.6, 0.5))) : 0, W = { ...w, S: a.STAND, H: a.home, call };
      let p = this.pose?.[n] ?? this.flow(i, t, (m, at) => acts[n](m, at, W), early ? 0.9 : i === own ? 0.25 : 0.6, early), list = answers(n); if (i === 10) { const s = t - acts.finale - 2.2 - k * 0.72; if (s > 0 && s < 3) list = [...list, [baby ? 1 : 0, s - (baby ? 0.25 : 0)]]; } // at the end each family says something once more
      p = this.ease.follow(n, p, answer(n, p, list, a, acts.calm(n, i, t)), dt); poses[n] = p; const far = eye[2] - p.z, hero = i === own || (!baby && i === own + 1), level = first ? 0 : far > (baby && i < own ? 2.9 : 4.6) ? (acts.near ? 2 : 3) /* (without its shell of hair it is lighter still: a headset draws all of it twice) */ : hero ? (acts.near && n === 'chick' && i === 10 && t > acts.finale ? 1 : 0) : far > 1.7 || (baby && i < own) ? 2 : 1; /* a hero has its fur; who rests or hides has less, the farther the less */ a.u.warm.value = 0.6 * Math.max(touch.warm(n), touch.warm(face(n))); if (a.pearls) a.pearls.visible = first || !acts.near || far < 4; /* nobody sees a bead so far off */ a.space.visible = first || baby || acts.seen(n, i, t); if (a.space.visible) a.show(p, { clock, far: level });
    }
    this.poses = poses; this.yard(i, t, clock, act, answers, poses, w); this.water(i, clock, poses, answers); bits.end(); this.touchable(i, t, act, poses); touch.tick(dt);
    khel.show(t, dt, set.localToWorld(V(HOMES[Math.max(0, i / 2 - 1) | 0][0], 0.24, HOMES[Math.max(0, i / 2 - 1) | 0][1])));

    /* the words: beside a baby's word its mother's stays; while the question stands the air belongs to the cards */
    const { words } = this; words.begin(); { const was = worn && t < BLINK ? this.origin(i) : null, [left, top] = acts.sign(was ? was.i : i); words.left = left; words.top = worn ? top + (this.up ?? 0) : undefined; words.worn = worn; } const mate = (n) => (this.plan.steps[n]?.by ?? null), old = t < 0.55 ? this.origin(i) : null, away = khel.here; if (old && old.i !== i && mate(i) !== old.i) { const g = worn && t >= BLINK ? 1 : after(t, 0, 0.4), m = mate(old.i); words.say(old.i, acts.word(old.i), old.t + t, { gone: g, by: m, clock }); if (m !== null) words.say(m, -9, 1, { gone: g, lit: 0, clock }); } { const m = mate(i), at = acts.word(i); if (m !== null && !(worn && t < BLINK)) words.say(m, -9, 1, { gone: away, lit: Math.max(1 - after(t, Math.min(0.2, at - 0.4), 0.5), after(t, khel.right + 1.4, 0.6)), clock }); words.say(i, at, t, { gone: away, by: m, clock }); }
    if (first) this.root.traverse((o) => { if (o !== this.root) o.visible = true; }); // still behind the black: all is drawn once, so that nothing has its first time in the story
  },

  /** Where somebody who runs puts his feet down in this step: [second, x, z], worked out once. */
  steps(i, act, w) {
    const c = i >= 2 && i % 2 === 0 ? this.acts.meet(i) : 0, W = c ? this.acts.answered(i) : 0, key = `${i}|${W}|${this.acts.lang}|${this.acts.near}`; if (this.trod?.key === key) return this.trod.list;
    const at = { calf: [0.6, 1.0, 1.4, 1.8, c, W + 0.74, W + 1.1, W + 1.45, W + 1.8], lamb: [1.0, (1 + c) / 2, c, c + 4.2, W + 0.68, W + 1.25], puppy: [0.98, 1.72, 2.2, c, W + 0.5, W + 0.9, W + 1.25], kitten: [0.88, 1.35, c + 0.04], dog: [1.8, 2.2, 2.6] }[act] ?? [], a = this.herd[act], list = a?.built ? at.map((s) => { const p = this.acts[act](i, s, { ...w, S: a.STAND, H: a.home }); return [s, p.x, p.z]; }) : []; this.trod = { key: a?.built ? key : '', list }; return list;
  },

  /** Straw, bucket, basket, leaf, bird, flowers: what the step lets them do, and what a touch adds. */
  yard(i, t, clock, act, answers, poses, w) {
    const { acts, bits, stuff, touch, place, khel } = this, { heap: HEAP, bucket: BUCKET, basket: BASKET, leaf: LEAF, shed: SHED } = acts.spots(i), was = acts.near && t < BLINK ? this.origin(i) : null, n = this.flow(i, t, (k, at) => { const v = acts.things(k, at); return { ...v, bird: undefined, wisp: undefined, grain: undefined }; }, 0.4), top = [HEAP[0], 0.42, HEAP[1] + 0.05]; n.at = acts.spots(was ? was.i : i); n.bird = acts.bird(i, t); n.wisp = acts.wisp(i, t); n.grain = i >= 9; const own = (k) => i < 2 * k + 2; // who hides there is still hidden
    if (act === 'wake') for (const [k, at] of [[0, [HEAP[0] + 0.24, 0.42, HEAP[1] + 0.2]], [1, acts.near ? [SHED[0], 0.98, SHED[1] + 0.25] : [-2.5, 0.98, -2.7]], [2, [BUCKET[0], 0.44, BUCKET[1]]], [3, [BASKET[0], 0.40, BASKET[1] + 0.2]], [4, [LEAF[0] + 0.1, 0.14, LEAF[1] + 0.1]]]) { const c = acts.at(i, 'every'), first = [0.35, c, acts.at(i, 'baby'), acts.at(i, 'see'), acts.at(i, 'see') + 0.9][k]; bits.sparks(t - first - 0.1, at, { many: 8, wide: k === 1 ? 0.24 : 0.17, size: 0.042, seed: k * 5 }); }
    for (const [k, s] of answers('heap')) { const q = hold(s, 0.08, 1.0, 0.5); n.heap += 1.5 * q * Math.sin(s * 19); n.heapLean += 1.4 * swing(s, 2.6, 1.6); bits.straws(s, top, { many: k ? 34 : 14, high: k ? 2.1 : 1.35, wide: k ? 0.95 : 0.5, seed: k * 40 }); }
    for (const [k, s] of answers('bucket')) { n.bucket += (k ? 0.75 : 0.45) * swing(s, 2.3, 1.7); bits.sparks(s, [BUCKET[0] - 0.12, 0.24, BUCKET[1] + 0.16], { many: 5, wide: 0.11, long: 0.8, size: 0.04 }); }
    for (const [k, s] of answers('basket')) { n.basket += (k ? 1.7 : 1.2) * swing(s, 2.8, 1.8); if (k) bits.straws(s, [BASKET[0], 0.26, BASKET[1]], { many: 8, high: 1.0, wide: 0.3, seed: 130 }); }
    for (const [k, s] of answers('leaf')) { n.leaf = mix(n.leaf, 0.85, hold(s, 0.25, own(4) ? 2.2 : 0.9, 0.5)); n.rustle = Math.max(n.rustle, hold(s, 0.1, 0.5, 0.3)); bits.sparks(s, [LEAF[0] + 0.05, 0.22, LEAF[1] + 0.12], { many: k ? 9 : 5, wide: 0.13, long: 1.0, size: 0.032, seed: 60 }); } // drops of the night fly off
    for (const [k, s] of answers('shed')) bits.straws(s, [-2.10, 0.25, -2.55], { many: k ? 18 : 8, high: 1.1, wide: 0.4, seed: 90 });
    for (const [k, s] of answers('bird')) { if (k) { const f = clamp01((s - 0.05) / 2.2), e = smooth(f), a = e * TAU; if (f > 0 && f < 1) { const o = n.bird.at; n.bird = { at: [o[0] + 0.75 * Math.sin(a), o[1] + 0.55 * Math.sin(f * Math.PI), o[2] - 0.55 + 0.55 * Math.cos(a)], yaw: a + Math.PI / 2, bow: 0, flap: smooth(f * 12) * (1 - smooth((f - 0.93) / 0.07)) }; } } else n.bird = { ...n.bird, at: [n.bird.at[0], n.bird.at[1] + 0.055 * Math.abs(Math.sin(s * 7.5)) * hold(s, 0.05, 1.1, 0.2), n.bird.at[2]], bow: (n.bird.bow ?? 0) + 0.7 * swing(s, 1.9, 1.3), flap: 0.5 * hold(s, 0.06, 0.5, 0.25) }; }
    const nods = [], bloom = (name, f, seed) => { for (const [k, s] of answers(name)) { nods.push([f[0], f[1], 1.0 * swing(s, 1.35, 1.1)]); if (k) bits.fall(s, [f[0], 0.30, f[1] + 0.06], { many: 14, wide: 0.24, seed }); } }; bloom('flowers', FLOWERS[0], 3); bloom('flowersL', FLOWERS[1], 23); for (const [k, s] of answers('door')) { nods.push([2.28, -3.38, 0.5 * swing(s, 1.1, 0.9)]); bits.fall(s, [2.28, 1.55, -3.3], { many: k ? 26 : 9, wide: 0.4, high: 0.05, seed: 61, size: 0.034, long: 3.0 }); }

    /* dust and straw under the feet of those who run */
    const big = { calf: 0.09, lamb: 0.07, puppy: 0.05, kitten: 0.035, dog: 0.05 }[act] ?? 0.05; for (const [q, [s, x, z]] of this.steps(i, act, w).entries()) bits.puff(t - s, [x, 0.01, z], { many: 7, size: big, wide: big * 1.7, high: big * 0.7, strong: 0.34, seed: q * 9 });
    if (act === 'lamb') bits.straws(t - 0.42, [HEAP[0] + 0.25, 0.32, HEAP[1] + 0.15], { many: 44, high: 2.2, wide: 0.95, seed: 200, long: 1.9 }); if (act === 'calf') bits.straws(t - 0.5, [-2.2, 0.25, -2.75], { many: 16, high: 1.2, wide: 0.5, seed: 240 }); if (act === 'kitten') bits.straws(t - 0.4, [BASKET[0] - 0.1, 0.25, BASKET[1] + 0.1], { many: 9, high: 1.0, wide: 0.35, seed: 280 });
    for (const m of ['calf', 'lamb', 'puppy', 'kitten']) if (!acts.calm(m, i, t)) for (const [k, s] of answers(m)) { const p = poses[m], b = { calf: 0.08, lamb: 0.07, puppy: 0.04, kitten: 0.03 }[m]; if (p) for (const at of k ? (m === 'lamb' ? [0.52, 1.16] : []) : [m === 'calf' ? 0.72 : 0.5]) bits.puff(s - at, [p.x, 0.01, p.z], { many: 9, size: b, wide: b * 2.4, high: b * 0.6, strong: 0.36, seed: 31 }); }

    /* the flowers of the families, and at the end a light over each */
    const open = HOMES.map((h, k) => acts.bloom(k, i, t)); if (open.some((k, q) => k !== this.open?.[q])) { this.open = open; place.open(open); } for (const [k, [x, z, s]] of HOMES.entries()) { if (i === 10) { const at = t - acts.finale - 2.0 - k * 0.72, [lx, lz, w] = acts.last(k); bits.sparks(at, [lx, 0.42 * w + 0.1, lz + 0.1], { many: 16, wide: 0.5 * w, long: 2.0, size: 0.05, seed: k * 7 }); bits.halo([lx, 0.36 * w, lz - 0.15], 1.6 * w, 1.5 * hold(at, 0.35, 0.8, 0.7)); } if (i === 2 * k + 2) bits.fall(t - acts.answered(i) - 1.7, [x, 0.34, z + 0.05], { many: 12, wide: 0.24 * s, seed: 300 + k }); }
    stuff.show(clock, n); place.show(clock, nods); for (const name of THINGS) { const k = touch.warm(name), s = this.spots[name]; if (k > 0.01 && s) { const q = this.set.worldToLocal(V(s[0], s[1], s[2])); bits.halo([q.x, q.y, q.z + 0.06], BALLS[name] * 2.6, k); } }
  },

  /** Water on the ground: who stands near is mirrored; a hoof, a finger and the last drops of the night draw rings. */
  water(i, clock, poses, answers) {
    const { ring, who, hue_ } = this.place.water, { bits, touch, rings } = this, now = touch.now, own = PAIRS[Math.max(0, Math.ceil(i / 2) - 1)]; let q = 0;
    for (const n of [...own, ...NAMES.filter((m) => !own.includes(m))]) { const p = poses[n], [y, r, , rh] = WHO[n].glass; if (q >= 9 || !p || !this.herd[n].space.visible || p.z < -3.2) continue; const [hy, ahead] = WHO[n].head; who.value[q].set(p.x, p.y + p.hip[0] + y, p.z, r); hue_.value[q].fromArray(HUES[n][0]); q += 1; who.value[q].set(p.x + Math.sin(p.yaw + p.neck[0]) * ahead, p.y + p.hip[0] + hy - 0.4 * ahead * Math.max(0, p.neck[1]), p.z + Math.cos(p.yaw + p.neck[0]) * ahead, rh); hue_.value[q].fromArray(HUES[n][1]); q += 1; } for (; q < 10; q += 1) who.value[q].w = 0;
    const inside = (x, z) => PUDDLES.some(([a, b, w, d]) => ((x - a) / w) ** 2 + ((z - b) / d) ** 2 < 0.9), drop = (x, z, k, at = now) => { rings.push({ x, z, k, at }); if (rings.length > 24) rings.shift(); };
    for (const n of NAMES) { const p = poses[n]; if (!p) continue; const c = Math.cos(p.yaw), s = Math.sin(p.yaw), was = this.feet[n] ?? []; this.feet[n] = p.feet.map(([x, y, z], f) => { const h = y + p.y, up = h > 0.012 ? true : h < 0.005 ? false : (was[f] ?? false); if (was[f] && !up) { const X = p.x + x * c + z * s, Z = p.z - x * s + z * c; if (inside(X, Z)) drop(X, Z, Math.min(1, WHO[n].ball[2] * 2.6)); } return up; }); }
    for (const name of ['puddle', 'puddleL']) { const [x, z, a, b] = PUDDLES[WATER[name]]; for (const [k, s] of answers(name)) { const at = now - s, id = `${name}${at}`; if (!this.wet?.includes(id)) { this.wet = [...(this.wet ?? []).slice(-9), id]; drop(x, z, 1.2, at); if (k) { drop(x - a * 0.4, z + b * 0.2, 0.9, at + 0.18); drop(x + a * 0.35, z - b * 0.2, 0.9, at + 0.34); } } bits.puff(s, [x, 0.012, z], { many: k ? 14 : 7, size: 0.022, wide: k ? 0.24 : 0.15, high: k ? 0.26 : 0.15, long: 0.7, strong: 0.8, hue: '#eef6f4', seed: 77 }); } }
    const falls = []; for (const [x, z, h, every, off] of DRIPS) { const s = (clock + off) % every, down = Math.sqrt(h / 4.9); if (s < down) { const y = h - 4.9 * s * s; bits.soft.add(x, y, z, 0.013, 0.013 + 0.018 * Math.min(1, s * 2), '#f2fbff', 0.95, 0); } else { const e = s - down; if (inside(x, z)) falls.push([x, z, e, 0.75]); bits.puff(e, [x, 0.008, z], { many: 5, size: 0.014, wide: 0.06, high: 0.07, long: 0.35, strong: 0.7, hue: '#eef6f4', seed: Math.round(x * 50) }); } }
    const all = [...rings.map((r) => [r.x, r.z, now - r.at, r.k]).filter((r) => r[2] >= 0 && r[2] < 3), ...falls].sort((a, b) => a[2] - b[2]); ring.value.forEach((v, k) => { const r = all[k]; if (r) v.set(...r); else v.w = 0; });
  },

  /** What can be touched now, and where it is in the room: only what is seen, and what is nearer has its ball before what is behind. */
  touchable(i, t, act, poses) {
    const { set, spots, acts, herd, touch } = this, { heap: HEAP, bucket: BUCKET, basket: BASKET, leaf: LEAF, shed: SHED } = acts.spots(i), cam = this.el.sceneEl.camera, worn = this.el.sceneEl.renderer?.xr?.isPresenting, size = U.setSize.value, put = (name, at, r, near = 0) => { if (!at) { spots[name] = null; return; } const q = set.localToWorld(V(...at)); if (near && cam) { const e = cam.getWorldPosition(V()).sub(q), far = e.length(); q.addScaledVector(e.normalize(), Math.min(near * size, 0.30 * far)); } /* the small ones that sit behind a large one come a little nearer on the same line of sight */ if (cam && !worn) { const s = q.clone().project(cam); if (s.z > 1 || Math.abs(s.x) > 1.0 || s.y > 1.0 || s.y < -0.68) { spots[name] = null; return; } } spots[name] = [q.x, q.y, q.z]; touch.things.get(name).r = r * size; };
    // Whose face is behind one of the two in front is not to be touched through them.
    const eye = cam ? set.worldToLocal(cam.getWorldPosition(V())) : V(0, 1, 1), own = PAIRS[Math.max(0, Math.ceil(i / 2) - 1)], middle = (j) => set.worldToLocal(j.getWorldPosition(V())), flat = (q) => { const z = Math.max(0.05, eye.z - q.z); return [(q.x - eye.x) / z, (q.y - eye.y) / z, z]; }, front = own.filter((n) => poses[n] && herd[n].space.visible).flatMap((n) => { const j = herd[n].body.joint; return [j.hips, j.chest, j.neck1, j.head].filter(Boolean).map((o) => [n, ...flat(middle(o)), FACES[n]]); });
    for (const [k, pair] of PAIRS.entries()) for (const n of pair) { const p = poses[n], baby = n === pair[1], [d, y, r] = WHO[n].ball; if (!p || !herd[n].space.visible || (baby && i < 2 * k + 2)) { put(n, null); put(face(n), null); continue; }
      const { head, jaw } = herd[n].body.joint, h = middle(head).lerp(middle(jaw ?? head), 0.5), [u, v, z] = flat(h), hid = front.some(([m, a, b, c, w]) => m !== n && c < z - 0.12 && Math.hypot(a - u, b - v) < (w * 0.9) / c); put(face(n), [h.x, h.y, h.z], FACES[n], hid ? 0 : own.includes(n) ? (baby ? 0.14 : 0.10) : 0.95); if (acts.calm(n, i, t) || n === 'chick') { const j = herd[n].body.joint, q = set.worldToLocal(j.head.getWorldPosition(V())), c = set.worldToLocal((j.chest ?? j.hips).getWorldPosition(V())); put(n, [mix(c.x, q.x, 0.6), mix(c.y, q.y, 0.6), mix(c.z, q.z, 0.6) + r * 0.3], r * 0.9, baby ? 0.95 : 0); } else put(n, [p.x + Math.sin(p.yaw) * d, p.y * 0.4 + p.hip[0] + y, p.z + Math.cos(p.yaw) * d], r); }
    const here = (k) => i < 2 * k + 2; put('heap', [HEAP[0] + 0.05, here(1) ? 0.30 : 0.20, HEAP[1] + 0.05], BALLS.heap); put('shed', here(0) ? acts.near ? [SHED[0], 0.70, SHED[1]] : [-2.62, 0.78, -2.9] : [-2.7, 0.62, -3.1], BALLS.shed); put('bucket', [BUCKET[0], here(2) ? 0.27 : 0.17, BUCKET[1]], here(2) ? 0.24 : BALLS.bucket); put('basket', [BASKET[0], here(3) ? 0.25 : 0.17, BASKET[1]], BALLS.basket); put('leaf', [LEAF[0] + 0.05, 0.10, LEAF[1] + 0.02], BALLS.leaf); put('flowers', [FLOWERS[0][0] + 0.06, here(2) ? 0.46 : 0.30, FLOWERS[0][1]], here(2) ? 0.12 : 0.15, 0.62); put('flowersL', [FLOWERS[1][0], 0.2, FLOWERS[1][1]], BALLS.flowersL); const b = this.stuff.bird.position; put('bird', [b.x, b.y + 0.05, b.z], BALLS.bird, 0.5); put('door', [2.28, 1.05, -3.45], BALLS.door); for (const n of ['puddle', 'puddleL']) { const [x, z] = PUDDLES[WATER[n]]; put(n, [x, 0.02, z], BALLS[n]); }
    void act; // a ball that would lie behind somebody nearer is not in the way: the ray takes the nearest
  },
});
