/**
 * "Patterns" as the morning before Diwali in the courtyard of an old haveli: every step of math-nur-patterns, written by
 * tools/build/patterns.js.
 *
 * A girl and her small brother lay rows for the festival on a long stone bench with six round hollows. Everything is a sum of
 * the step's own second (lesson-seconds.js), so that Back, Next and Pause are always right; only the answers to a touch go by
 * their own.
 *
 *   rangoli-katar.js    where every thing of a row is     rangoli-natak.js   what the two children do, and the myna (-maina)
 *   rangoli-chauki.js   the bench with its hollows        rangoli-ladki.js   the children (-chehra, -aankh, -baal, -tan, -chaal)
 *   rangoli-cheez.js    the things (-maal: their skin)    rangoli-khel.js    the child lays the last thing
 *   rangoli-aangan.js   the courtyard (-patthar: stone)   rangoli-chhuo.js   what answers to a touch
 *   rangoli-deepak.js   lamps, garlands, floor picture    rangoli-word.js    the big words
 *   rangoli-roshni.js   the light of the day              rangoli-stuff.js   small sums
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { softDot, sprites } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { Aangan } from './rangoli-aangan.js';
import { BENCH, Chauki, NEAR, PLACES, SHELF } from './rangoli-chauki.js';
import { Parda } from './rangoli-parda.js';
import { Cheez, WICK } from './rangoli-cheez.js';
import { Chhuo } from './rangoli-chhuo.js';
import { Deepak } from './rangoli-deepak.js';
import { BACK, KINDS, LARGER, beadAt, coming, first, going, late, lifter, lights, overWall, string, xOf } from './rangoli-katar.js';
import { Kinara, grown } from './rangoli-kinara.js';
import { Khilone } from './rangoli-khilona.js';
import { Mala } from './rangoli-mala.js';
import { RangoliKhel } from './rangoli-khel.js';
import { Ladki } from './rangoli-ladki.js';
import { letMaalGo } from './rangoli-maal.js';
import { Maina } from './rangoli-maina.js';
import { thief } from './rangoli-chor.js';
import { acts, bird } from './rangoli-natak.js';
import { LIT, letKindsGo } from './rangoli-patthar.js';
import { Light, dayAt } from './rangoli-roshni.js';
import { Words } from './rangoli-word.js';
import { U, V, after, allHere, clamp01, during, mix, smooth, some, track } from './rangoli-stuff.js';

/** The child's eyes in the room; and where they are in the courtyard, on a flat screen and in a headset: [aside, up, before the row]. */
const EYE = [0, 1.25, 0], HIGH = 1.25;
/** For each step: how far the eyes are before the row, and how far they have gone round it (an angle: more is to the right). On a flat screen near, so that the row fills it; in a headset so far that the row lies within thirty degrees to each side, and never round. */
const SEAT = [[1.1, 0], [1.1, 0], [1.2, -0.04], [1.19, 0.04], [1.16, -0.035], [1.16, 0.035], [1.16, 0], [1.3, 0]], LENS = 1.78;
/** The middle of the big word and of the bubble: [x, y, z, size]. */
const WORD = [0, 2.845, -2.5, 1], WORD_LENS = [0, 2.84, -2.5, 0.92], ASKS = [0, 2.0, -2.32, 1.06];
/** The hour of the day at the beginning of each step (rangoli-roshni.js). */
const DAY = [0, 0.25, 1, 1.3, 1.5, 1.62, 1.74, 1.84, 2];

AFRAME.registerComponent('rangolichowk', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set);
    this.light = new Light(set); this.yard = new Aangan(set); this.bench = new Chauki(set); this.parda = new Parda(set); this.deepak = new Deepak(set); this.cheez = new Cheez(set); this.toys = new Khilone(set); this.mala = new Mala(set); this.kinara = new Kinara(set); this.girl = new Ladki(set); this.boy = new Ladki(set, { boy: true }); this.bird = new Maina(set); this.words = new Words(root, this.plan.steps); this.game = new RangoliKhel({ el: this.el, root }); this.game.set = set; this.shine = sprites(150, softDot(96), { order: 5, glow: 0.7 }); root.add(this.shine.mesh); this.eye = V(); this.turned = V(); this.kids = [0, 1.21, 0]; this.el.setObject3D('play', root); this.touch = new Chhuo(this.el, this);
  },
  getReady(how) { return getReady(this, how, () => allHere() && this.girl.done && this.boy.done && Boolean(this.words.done)); },
  remove() {
    this.gone = true; this.touch.remove(); this.game.remove(); for (const o of [this.light, this.yard, this.girl, this.boy, this.bird, this.words, this.toys, this.mala]) o.remove(); this.shine.dispose(); this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const u of Object.values(m.uniforms ?? {})) if (u.value?.isTexture) u.value.dispose(); m.dispose(); } }); letKindsGo(); letMaalGo(); this.el.removeObject3D('play');
  },
  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** The seconds of the words of step `i` in the language that is heard. */
  said(i) { const l = this.lang ?? 'en', w = this.plan.steps[i].words, out = {}; for (const n in w) out[n] = w[n][l] ?? w[n].en; return out; },
  /** The second from which it is the child's turn: after the line, and after the joy over the answer. */
  turn(i, w) { const s = this.plan.steps[i]; return s.ask ? Math.max(w.end + 0.55, s.ask.open === 1 ? w.answer + late(s.row.at(-1)) + 1.4 : 0) : Infinity; },
  view(i, t) { const lens = this.el.sceneEl.renderer?.xr?.isPresenting, [near, round] = SEAT[i], /* a window that is less wide needs a step back, so that the ends of the row stay in it */ wide = this.el.sceneEl.camera?.aspect ?? 1.78, far = Math.max(near, near * 1.66 / Math.max(0.6, wide)), more = i === 0 ? track(t, [[0.3, 0.16], [4.5, 0]]) : 0; return lens ? [LENS + more, 0] : [far + more, round]; },
  /** The things of the row of step `i` at second `t`, one for each place; what is not there is null. `game`: how its last things are played. */
  row(i, t, w, long, game, yours) {
    const step = this.plan.steps[i], out = [null, null, null, null, null, null]; if (!step?.row) return out; const many = step.row.length, open = step.ask?.open ?? 0, voice = open === 1, joy = voice ? w.answer + late(step.row[many - 1]) + 0.12 : Infinity, up2 = this.raised(i, t, long, game); step.row.forEach((kind, n) => {
      const K = KINDS[kind], mine = n >= many - open, a = mine ? (voice ? w.answer + late(kind) : Infinity) : w[`n${n + 1}`], laid = mine ? game.filled?.(n - many + open) ?? Infinity : Infinity; let p = mine && (t >= yours || !voice) ? null : coming(kind, n, t, a, Boolean(lifter(kind, n)), mine), glow = p ? 0.55 * lights(p.u) : 0, up = 0;
      if (mine && voice && K.thief && t < a) { const s = this.steals(i, t, w, yours)?.held; p = s ? { ...coming(kind, n, 60, 30), at: s, u: t - a } : null; glow = 0; } if (mine && t >= laid) { const u = t - laid; p = coming(kind, n, 60, 30); p.at = [...p.at]; p.at[1] += u < 0.24 ? 0.05 * 4 * (u / 0.24) * (1 - u / 0.24) : 0; glow = 0.8 * lights(u); } if (!p) return;
      /* the light that asks goes along; the wave of joy */ for (const [from, much] of [[joy, 0.6], [game.laid + 0.25, 1]]) { const u = t - from - 0.1 * n; if (u > 0 && from < Infinity) { const k = u / 0.4; up += (k < 1 ? 0.085 * 4 * k * (1 - k) : 0) * much * (K.pile || K.grow || K.shape === 'pot' ? 0.45 : 1); glow = Math.max(glow, 0.75 * much * lights(u)); } } glow = Math.max(glow, 0.55 * this.asking(t, w, yours, p.at[0], i));
      if (K.bead && up2 > 0) { p = { ...p, at: string(mix(p.f ?? beadAt(n), 0.10 + 0.80 * ((many - 1 - n) / (many - 1)), up2), up2), size: K.size * mix(1, 0.86, up2) }; } p = { ...p, at: [p.at[0], p.at[1] + up, p.at[2]] };
      if (i < this.plan.steps.length - 1) p = going(p, clamp01((t - (long - 1.25) - 0.05 * n) / 0.62), kind); if (p) out[n] = { ...p, kind, glow }; }); return out;
  },
  /** The myna who has hidden what comes next, in the step where she does (rangoli-chor.js). */
  steals(i, t, w, yours) { const { row, ask } = this.plan.steps[i], kind = row?.at(-1); return KINDS[kind]?.thief && ask.open === 1 ? thief(t, kind, w, yours, this.plan.steps[i].length, this.game.slot(ask.cards.indexOf(kind), kind)) : null; },
  /** How far the garland of the last step is held up, 0 to 1. */
  raised(i, t, long, game) { return i === this.plan.steps.length - 1 ? smooth((t - game.laid - 0.9) / 1.4) : 0; },
  /** Where the thing that is asked for belongs. */
  gap(i) { const { row, ask } = this.plan.steps[i], n = row ? row.length - ask.open + Math.min(ask.open - 1, this.game.rights.length) : 0; return row ? xOf(row[n], n) : 9; },
  /** The light that goes along the row while it is asked what comes next: how strong it is at `x` (or where it is, without `x`). */
  asking(t, w, yours, x, i) { const end = this.plan.steps[i]?.row ? this.gap(i) : PLACES[5]; for (const from of [w.ask, yours + 0.75]) { const k = (t - from + 0.1) / 1.0; if (k > 0 && k < 1.25) { const at = mix(PLACES[0] - 0.4, end, Math.min(1, k)), much = smooth(k * 8) * (1 - smooth((k - 1) / 0.25)); return x === undefined ? { at, much } : much * Math.exp(-(((x - at) / 0.2) ** 2)); } } return x === undefined ? { at: -9, much: 0 } : 0; },

  tick(time, delta) { this.draw(Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, stepSeconds(), Math.min(0.1, Math.max(0, delta ?? 16) / 1000)); },
  /** Everything as it is at second `t` of step `i` (from 0). */
  draw(i, t, dt) {
    const { plan, set, touch, game, cheez } = this, clock = this.starts[i] + t, step = plan.steps[i], long = step.length, lens = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting);
    if (this.now && this.now.i !== i) { this.last = { ...this.now, laid: game.laid, eye: [...this.eyeAt], bird: this.birdAt, long: plan.steps[this.now.i].length }; touch.fresh(); } this.now = { i, t }; const lang = this.lang = this.spoken(), w = this.said(i), yours = this.turn(i, w), own = this.view(i, t), l = this.last, from = this.eyeAt = l && t < 1.2 ? own.map((v, q) => mix(l.eye[q], v, smooth(t / 1.2))) : own, round = from[1], eye = [from[0] * Math.sin(round), HIGH, BENCH.z + from[0] * Math.cos(round)];
    set.rotation.y = -round; set.position.set(...EYE).sub(this.turned.set(...eye).applyAxisAngle(set.up, -round)); set.updateMatrixWorld(true); this.kids = [eye[0], eye[1] - 0.04, eye[2]]; U.beat.value = clock; touch.tick(dt); game.far = lens; this.bench.near.visible = lens; this.bench.carved.visible = !lens; SHELF.y = lens ? NEAR.y : BENCH.low; SHELF.z = lens ? NEAR.z : BENCH.lowZ; game.see(i + 1, step, t, yours, lang); game.carried = this.steals(i, t, w, yours)?.held ?? null; const nextW = i + 1 < plan.steps.length ? this.said(i + 1) : null, next = nextW && { step: plan.steps[i + 1], w: nextW };
    const D = this.day ?? mix(DAY[i], DAY[i + 1], i === 7 ? smooth((t - 2) / 8) : smooth((t - (long - 4)) / 4)), day = dayAt(D); this.light.show(day, this.el.sceneEl.object3D);
    /* the row, and what of the next one is already on its way; a step that was left early lets its things go */ const row = this.row(i, t, w, long, game, yours), soon = next ? this.row(i + 1, t - long, nextW, 99, { laid: Infinity }, Infinity) : [], old = l && l.i !== i && t < 0.7 && l.t < l.long - 0.3 ? this.row(l.i, l.t, this.said(l.i), l.long, { laid: l.laid }, this.turn(l.i, this.said(l.i))).map((p, n) => p && going({ ...p, glow: 0 }, clamp01((t - 0.03 * n) / 0.5), p.kind)) : [];
    const o = touch.others(); this.deepak.slides(i, t, long); this.deepak.jumps(o.left, o.right); this.shown = row.map((p) => p && { at: p.at, up: KINDS[p.kind].round ? 0 : KINDS[p.kind].tall * (KINDS[p.kind].grow ? 0.7 : 0.45), tall: KINDS[p.kind].tall }); cheez.begin(); this.toys.begin(); const draw = (p, add = null) => { if (!p) return; this.drawn?.push(p); const K = KINDS[p.kind], aside = Math.atan2(p.at[0] - eye[0], eye[2] - p.at[2]), way = [p.at[0] - eye[0], K.round ? p.at[1] - eye[1] : 0, p.at[2] - eye[2]], far = Math.hypot(...way), thin = lens ? null : [way.map((v) => v / far), [-Math.sin(round), 0, -Math.cos(round)]], q = p.press ?? 0, more = this.larger(p.kind, p.at[2]), s = p.size * more, at = [p.at[0], p.at[1] + (add?.up ?? 0) + (K.round ? (more - 1) * K.lift * p.size : 0), p.at[2]], facing = K.shape === 'bear' ? -0.85 * aside : 0, turn = facing && !p.turn?.isQuaternion ? [p.turn[0], p.turn[1] + facing + (add?.spin ?? 0), p.turn[2]] : add?.spin && !p.turn?.isQuaternion ? [p.turn[0], p.turn[1] + add.spin, p.turn[2]] : add?.spin ? p.turn.clone().premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), add.spin)) : p.turn; (cheez.all[K.shape] ? cheez : this.toys).put(K.shape, { at, turn, size: q ? [s * (1 + 0.45 * q), s * (1 - q), s * (1 + 0.45 * q)] : s, glow: Math.max(p.glow ?? 0, add?.glow ?? 0), thin, pile: K.pile, tops: p.tops, roll: p.roll }); };
    row.forEach((p, n) => draw(p, p && touch.thing(n, row))); for (const p of [...soon, ...old]) draw(p); for (const p of game.things(t, dt)) draw(p); for (const c of game.cups ?? []) this.toys.put('cup', c); this.first = i === 0 || (i === 1 && l?.i === 0 && t < 0.9 && l.t < l.long - 1) ? this.front(i === 0 ? t : 99, i === 0 ? long - 1.5 : 99 - t, w) : i === 7 ? this.finale(t, game) : []; for (const p of this.first) draw(p); this.dishes(i, t, long); cheez.end(); this.toys.end(); this.mala.show(i === 7 ? smooth(t / 1.1) : 0, this.raised(i, t, long, game));
    const s = this.state = acts(i, t, { big: lens ? 1.3 : 1, w, step, next, long, kids: this.kids, game, raised: this.raised(i, t, long, game), yours, clock }); touch.people(s); Object.assign(s.girl, this.girlPlay); Object.assign(s.boy, this.boyPlay); { /* from before the wall nobody sees legs behind it */ const cam = this.el.sceneEl.camera, p = this.seen ??= V(); if (cam) set.worldToLocal(cam.getWorldPosition(p)); const half = !this.whole && Boolean(cam) && p.z > -1.2 && p.y < 2.2; this.girl.body.shorten(half); this.boy.body.shorten(half); } this.girl.pose(s.girl, clock, dt); this.boy.pose(s.boy, clock + 1.7, dt); const joy = t > game.laid ? t - game.laid : t > (w.answer ?? 99) + 1.1 ? t - w.answer - 1.1 : 0, b = bird(t, clock, Math.max(o.bird, joy > 0 && joy < 3 ? joy : 0)); b.fly = Math.max(b.fly, o.fly); b.hop += 0.35 * o.fly; { const s = this.steals(i, t, w, yours); if (s) { b.at = s.at; b.turn = s.turn; b.fly = Math.max(b.fly, s.fly); if (s.look) b.look = s.look; } } /* a step that was left early: she flies to where she belongs */ if (l?.bird && l.i !== i && t < 0.8 && Math.hypot(...l.bird.map((v, q) => v - b.at[q])) > 0.3) { const k = smooth(t / 0.8), up = Math.sin(Math.PI * k); b.at = l.bird.map((v, q) => mix(v, b.at[q], k) + (q === 1 ? 0.25 * up : 0)); b.fly = Math.max(b.fly, up); } this.birdAt = b.at; this.bird.pose(b);
    this.lights(i, t, w, long, clock, day, yours, o); const at = lens ? WORD_LENS : WORD, first = i === 0 ? w.pattern : step.ask?.open === 1 ? w.n1 : 0.4; this.words.show(i, first - 0.1, t, i < plan.steps.length - 1 ? after(t, long - (i ? 1.3 : 1.55), 0.24) : 0, at, clock, step.then ? (t < yours ? w.answer + late(step.row.at(-1)) : game.laid) : Infinity); this.parda.show(i, long - t, lens); { const u = t - game.laid - 0.4; this.kinara.show(grown(i, t, game.laid), u > 0 && u < 1.8 ? [mix(-2.2, 2.2, u / 1.8), 0.9] : i === 7 && t > 1.0 && t < 2.8 ? [mix(-2.2, 2.2, (t - 1.0) / 1.8), 0.9] : [-9, 0], i === 1 ? smooth((t - long + 1.7) / 1.6) : i === 2 ? 1 - smooth((t - long + 1.4) / 1.3) : 0, 1, lens); } game.talk(t, ASKS.map((v, q) => (q === 2 ? v - BENCH.z - from[0] : q === 3 && step.then && !lens ? v * 0.9 : v)), set.localToWorld(this.girl.headIn()));
  },
  /** With a headset on a thing is larger the nearer it is to its place in the row. */
  larger(kind, z) { return this.game.far ? 1 + ((LARGER[kind] ?? 1) - 1) * smooth(1.15 - Math.abs(z - BENCH.z) / 0.3) : 1; },
  /** The row of the first step: lamp, flower, lamp, flower. Each lights at its turn, and once more, and again. */
  front(t, off) { return Array.from({ length: 6 }, (_, n) => { const kind = n % 2 ? 'flower' : 'lamp', p = first(kind, n, t, off); return p && { ...p, kind, n, glow: 0.3 * this.round(t, n) }; }).filter(Boolean); },
  /** When the garland hangs, six little lamps come over the wall and stand under it, one after the other, burning. */
  finale(t, game) { return Array.from({ length: 6 }, (_, n) => { const at = game.laid + 1.95 + 0.19 * n, p = coming('lamp', n, t, at); return p && { ...p, at: [p.at[0], p.at[1], p.at[2] + 0.1 * clamp01((t - at + 0.5) / 0.5)], size: p.size * 0.66, kind: 'lamp', n, lit: at + 0.1, glow: 0.4 * lights(p.u) }; }).filter(Boolean); },
  /** How strongly thing `n` of the first row is lit: the light goes along the row when the word is said, and round again. */
  round(t, n) { const w = this.said(0); let k = 0; for (const [from, step] of [[w.pattern, 0.17], [w.rolls, 0.16], [w.again, 0.12], [w.again + 0.85, 0.12]]) k = Math.max(k, lights(t - from - step * n)); return k; },
  /** Under fruit stand dishes of brass, and flowers grow out of cups: they hop into the hollows one after the other at the end of the step before, and away at the end of their own. */
  dishes(i, t, long) {
    const own = (n) => { const k = KINDS[this.plan.steps[n]?.row?.[0]]; return k?.dish ? 'dish' : k?.grow ? 'cup' : null; }, put = (what, come, go) => PLACES.forEach((x, n) => { const a = clamp01((come - 0.09 * n) / 0.42), b = clamp01((go - 0.06 * (5 - n)) / 0.42); if (a <= 0 || b >= 1) return; const k = a - b; if (k > 0) (what === 'dish' ? this.cheez : this.toys).put(what, { at: overWall([x * (Math.abs(x) > 0.5 && Math.abs(x) < 1 ? 0.66 : 1), 0.95, BACK.far], [x, BENCH.top - (what === 'dish' ? 0.004 : 0.016), BENCH.z], k, 0.04), size: (what === 'dish' ? 0.95 : 1) * this.larger(what, BENCH.z), turn: [-0.35 * Math.sin(Math.PI * k), 0, 0] }); });
    const is = own(i), next = own(i + 1); if (is) put(is, i ? 9 + t : 9, t - (long - 0.95)); if (next) put(next, t - (long - 1.0), 0);
  },
  /** The light that goes round in step 1, "again and again"; the hollow that waits; the flames. */
  lights(i, t, w, long, clock, day, yours, o) {
    const S = this.shine, eye = this.eye.set(...EYE), run = LIT.run.value, tiles = LIT.tiles.value; S.begin(); run.set(-99, 0.85, 0); tiles.set(-99, 0.75, 0); let wave = null;
    if (i === 0) { const p = w.pattern, goes = (from, over) => { const k = (t - from) / over; return k > 0 && k < 1 ? mix(-6.2, 6.2, k) : null; }, a = goes(p - 0.1, 1.7) ?? goes(w.again + 0.25, 1.7), b = goes(w.rolls - 0.2, 1.8) ?? goes(w.again + 1.0, 1.9); if (a !== null) run.set(a, 0.9, 1.15); if (b !== null) tiles.set(b, 0.9, 1.2); const lit = Math.max(0, t - w.again + 0.3) * 13; wave = (f, n) => Math.exp(-(((n % 14) - (lit % 20)) ** 2) / 5) * (t > w.again - 0.3 ? 1 : 0); }
    /* "patterns are everywhere": a light runs along the arches, along the tiles, and along the powder */ if (i === 7) { const k = (t - 0.35) / 1.9, q = (t - 0.7) / 1.9; if (k > 0 && k < 1) run.set(mix(-6.2, 6.2, k), 0.9, 1.3); if (q > 0 && q < 1) tiles.set(mix(-6.2, 6.2, q), 0.9, 1.3); } if (o.run !== null) run.set(o.run, 0.9, 1.1); if (o.lampAt !== null) { const was = wave; wave = (f, n) => Math.max(was?.(f, n) ?? 0, Math.exp(-((n - o.lampAt) ** 2) / 4)); } this.deepak.show(S, eye, clock, Math.max(day.lamp, o.lamps), wave); this.deepak.powder.mesh.rotation.y = o.turn ?? 0; this.deepak.powder.mesh.material.color.setScalar(1 + 0.5 * o.powder);
    /* the empty place breathes while it is asked for */ const T = this.game, step = this.plan.steps[i], q = step.row ? Math.max(step.ask.open === 1 ? during(t, w.ask + 0.35, w.answer - 0.05, 0.4, 0.2) : 0, during(t, yours + 0.75, Math.min(T.laid, long), 0.5, 0.2)) : 0, gap = step.row ? this.gap(i) : 9, breath = q * (0.78 + 0.22 * Math.sin(t * 4.2)), g = this.asking(t, w, yours, undefined, i); this.bench.show(gap, breath, g.at, g.much); if (q > 0.01) { /* a soft light over the ground, and dust that rises in it */ const x = gap, put = (dx, y, dz, w, h, hue, k) => { const p = this.set.localToWorld(V(x + dx, BENCH.top + y, BENCH.z + dz)); S.add(p.x, p.y, p.z, w, h, hue, k); }; put(0, 0.10, -0.06, 0.46, 0.42, '#ffa62e', 0.30 * breath); put(0, 0.02, 0.02, 0.40, 0.16, '#ffd27a', 0.42 * breath); for (let n = 0; n < 16; n += 1) { const u = (clock * (0.20 + 0.02 * Math.floor(5 * some(n, 1))) + some(n, 2)) % 1, a = some(n, 3) * 6.28 + 0.8 * u, r = 0.03 + 0.11 * some(n, 4), size = 0.016 + 0.014 * some(n, 5); put(Math.sin(a) * r, 0.02 + 0.36 * u, 0.02 + Math.cos(a) * r * 0.5, size, size, '#ffcf6a', q * 0.95 * smooth(u * 6) * (1 - smooth((u - 0.55) / 0.45))); } } for (const p of this.first) { if (p.kind !== 'lamp') continue; const k = clamp01((t - (p.lit ?? (i ? -9 : w.pattern) + 0.17 * p.n - 0.05)) / 0.25) * Math.min(1, p.size * 1.15), f = 1 + 0.06 * Math.sin(clock * 9.7 + p.n * 2), b = 0.8 + 0.5 * p.glow, at = V(...WICK.map((v, q) => p.at[q] + v * p.size * this.larger('lamp', p.at[2]))); if (k < 0.02) continue; const r = this.set.localToWorld(at); S.add(r.x, r.y + 0.03 * k, r.z, 0.045 * k, 0.10 * k * f, '#fff3c4', 1); S.add(r.x, r.y + 0.035 * k, r.z - 0.01, 0.12 * k, 0.19 * k * f, '#ffb23c', 0.75); S.add(r.x, r.y + 0.03, r.z - 0.02, 0.5, 0.5, '#ff9a2c', 0.22 * k * b); }
    S.end();
  },
});
