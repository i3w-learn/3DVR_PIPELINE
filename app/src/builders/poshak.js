/**
 * "Our clothes": washing day in a courtyard with one big tree, through summer, winter and rain.
 *
 * Each piece of clothing hangs big on the line first and is named; then the wind takes it, a child stands in a swirl of petals, wears it, and does what
 * it is for. The name is printed on a cloth on the same line. After five of the pieces the child is asked which clothes fit.
 *
 *   poshak-aangan.js  the courtyard     poshak-mausam.js  light, snow, rain, petals    poshak-rassi.js   the line, pegs, the cloth with the word
 *   poshak-log.js     the people        poshak-kapda.js   a piece of clothing          poshak-cheez.js   ball, lamps, bags, umbrella …
 *   poshak-chehra.js, poshak-aankh.js, poshak-baal.js     face, eyes, hair             poshak-acts.js    what is done when
 *   poshak-khel.js    the cards         poshak-touch.js   what answers a touch
 *
 * Everything is a pure sum of the lesson's clock (lesson-seconds.js), so every headset sees the same; only what this child chose or touched is remembered.
 * The plan (words, times, order, questions) is written by tools/build/clothes.js: change the lesson there. All is laid out in real metres and stands `K`
 * times as large.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { softDot, sprites, studioLight } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { gripOf, namaste, settle, wave } from './jadu-folk.js';
import { BELL, DOWN, END, FLAKE, HEAP, LAND, OWNER, SHOWN, SNOWMAN, SUN, WORN, ballAt, changes, cloud, feast, flight, hoist, line, near, petals, placeOf, pose, season, sips, splashes, sweetAt, times, wears, word, wordOf } from './poshak-acts.js';
import { AT, Aangan, S } from './poshak-aangan.js';
import { letHairGo } from './poshak-baal.js';
import { Cheez } from './poshak-cheez.js';
import { Kapda, letWeavesGo } from './poshak-kapda.js';
import { CARD, PoshakKhel } from './poshak-khel.js';
import { Insaan, done, headTo } from './poshak-log.js';
import { Mausam, between } from './poshak-mausam.js';
import { BANNER, LINE, Rassi, high } from './poshak-rassi.js';
import { TAU, U, blend, clamp, clamp01, during, mix, pop, ramp, smooth, some } from './poshak-stuff.js';
import { Touch, hold, swing } from './poshak-touch.js';

const K = 1.65, NAMES = ['boy', 'girl', 'ma'], V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Quaternion(), E = new THREE.Euler();
/** What each of them puts on in this lesson. */
const CLOTHES = { boy: ['summer', 'tee', 'kurta', 'school', 'light', 'wool', 'winter', 'rain'], girl: ['lemon', 'frock', 'schoolgirl', 'lightgirl', 'woolgirl', 'wintergirl', 'raingirl'], ma: ['kameez', 'saree', 'shawl'] };
/** The steps with a question; each right answer leaves a flag on the line, over the word. */
const ASKS = [3, 5, 6, 8, 10];
/** How high a piece comes down on a child from the line (its upper edge). */
const HIGH = { cap: 1.07, capG: 1.07, mitten: 0.62, mittenG: 0.62, shorts: 0.55, skirt: 0.55 };
/** What the puddles show: the colour of head, coat, legs and arms in each outfit. */
const HUES = { rain: ['#fec412', '#fdc311', '#3b78a6', '#fdc311'], raingirl: ['#f0566f', '#ee566e', '#45a681', '#ee566e'], light: ['#7a4a30', '#9cc8c8', '#a8744f', '#a8744f'], lightgirl: ['#7a4a30', '#d8dc98', '#a8744f', '#a8744f'], wintergirl: ['#b8872f', '#b8872f', '#8f4559', '#b8872f'] };
const linear = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, WET = Object.fromEntries(Object.entries(HUES).map(([n, l]) => [n, l.map(linear)]));

AFRAME.registerComponent('poshak', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); this.starts = this.plan.steps.reduce((l, s) => [...l, l.at(-1) + s.length], [0]); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); set.scale.setScalar(K); root.add(set); S.eye.value.set(0, 1.26, 0.22);
    this.light = studioLight(root, { color: '#fff2d8', strong: 1, from: [4.4, 3.6, -6.6], to: [0, 1, -2], lift: 0.02 }); this.place = new Aangan(set); this.weather = new Mausam(set); this.rope = new Rassi(set, this.plan.steps.map((s) => ({ word: s.word, small: s.small, hue: s.hue }))); this.cheez = new Cheez(set);
    this.folk = { boy: new Insaan('boy', CLOTHES.boy), girl: new Insaan('girl', CLOTHES.girl), ma: new Insaan('mother', CLOTHES.ma) }; for (const n of NAMES) set.add(this.folk[n].group);
    this.silk = new Kapda('silk'); this.silk.ready.then(() => { if (!this.gone && this.silk.done) { this.silk.hang(set); this.silk.show(false); } });
    this.shine = sprites(90, softDot(64), { order: 6, glow: 0.8 }); set.add(this.shine.mesh); for (const n of ['basket', 'bucket', 'bell', 'ball']) this.cheez.show(n); this.cheez.of.basket.position.set(0.98, 0, -2.3); this.cheez.of.bell.position.set(...BELL); this.steps(); this.el.setObject3D('play', root); this.last = this.now = this.asked = null; this.G = 0; this.L = 0.2; this.hung = {};
    this.game = new PoshakKhel({ el: this.el, root }); this.touch = new Touch(this.el); this.touchable();
  },
  allHere() { return this.place.done && NAMES.every((n) => this.folk[n].done) && this.silk.done && this.rope.here && this.game.ready; },
  getReady(how) { return getReady(this, how, () => this.allHere()); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** Is the picture in a headset? There the ground stays where the floor of the room is, the view does not move, and the word hangs nearer to the middle. */
  worn() { return Boolean(this.el.sceneEl.renderer?.xr?.isPresenting) || Boolean(this.asIfWorn); },

  /** The dark goes away with the pictures that are drawn, a tenth of a second at most for each: on a slow machine, or when the clock jumps, it would lie over the first seconds. So it is gone 0.4 s after the step began, by whichever clock is first: the lesson's, the room's, or, when the lesson is held, at once. */
  lift(t, delta) {
    if (this.lit) return; const f = this.veil ??= document.querySelector('[view-fade]')?.components?.['view-fade']; if (!f) { this.lit = true; return; } if (f.target !== 0) return; const now = performance.now(); this.lifts ??= now; const held = t === this.liftT; this.liftT = t;
    if (t > 0.4 || now - this.lifts > 400 || held) for (let n = 0; n < 9 && f.opacity > 0; n += 1) f.tick(now, 100); void delta; this.lit = f.opacity <= 0;
  },
  tick(time, delta) {
    const n = this.plan.steps.length, i = clamp(stepNumber(), 1, n) - 1, t = stepSeconds(), clock = this.starts[i] + t, lang = this.spoken(), sec = Math.min(0.1, (delta || 0) / 1000), { game, touch } = this; if (this.now && this.now.i !== i) { this.last = this.now; touch.fresh(); } if (this.asked && (this.asked.i !== i || t < this.asked.t - 0.4)) this.asked = null;
    game.see(i + 1, this.plan.steps[i], t, lang); this.lift(t, delta); const T = this.when(i, lang), lens = this.lens = this.worn(); this.now = { i, t, T, lang, clock }; void time; U.beat.value = clock; this.light.tick(); this.view(i, t, T); this.season(i, t, T, clock); this.rope.begin(); this.people(i, t, T, clock); this.washing(i, t, T, clock); this.things(i, t, T, clock);
    let sway = 0, down = word(i, t, T); touch.of('word', (k, s) => { if (k) down *= 1 - 0.8 * hold(s, 0.35, 0.4, 0.5); else sway += 0.4 * swing(s, 0.9, 1.2); }); this.rope.says(down > 0.003 ? (t < 0.3 && this.last ? (i === 7 || i === 9 ? i : this.last.i) : wordOf(i, t)) : null, down, clock, lens, sway); this.rope.end(); touch.tick(sec); this.cards(i, t, sec);
  },
  /** The moments of step `i`; a touch may have brought a thing earlier, and a card may be chosen. */
  when(i, lang) {
    const T = times(this.plan, i, lang), { asked, game } = this; if (asked && T.fetch) T.fetch = clamp(asked.t + 0.03, T.c1 + 0.1, T.fetch); if (game.playing) { T.won = game.right; T.miss = game.wrong; const s = game.sight; if (s) T.sight = [s[0] / K, (s[1] - this.L) / K, (s[2] - this.G) / K]; } return T;
  },

  /* ------------------------------------------------------------- the view -- */
  /** On a screen the floor lies a little higher, so that all feet stand over the bar with the words, and after a change the courtyard comes nearer: whoever wears the new piece fills three fifths of the free height. The line stays where it is. */
  view(i, t, T) {
    const H = this.el.sceneEl.canvas?.clientHeight || 908, f = 0.6065 * H, L = this.L = this.lens ? 0 : clamp(0.2 + (908 - H) * 0.0005, 0.12, 0.3), most = clamp(2.464 - (f * (1.26 - L)) / Math.max(120, H / 2 - 182), 0, 0.44), B = this.last, was = B ? [near(B.i, B.t, B.T), hoist(B.i, B.t, B.T)] : i ? ((T0) => [near(i - 1, T0.len, T0), hoist(i - 1, T0.len, T0)])(times(this.plan, i - 1, this.now.lang)) : [0, 1];
    const G = this.G = this.lens ? /* in a headset nothing moves by itself: it stands near from the start */ 0.25 : most * mix(was[0], near(i, t, T), smooth(t / 1.1)), up = 0.1 * mix(was[1], hoist(i, t, T), smooth(t / 0.5)); this.set.position.set(0, L, G); this.set.updateMatrixWorld(true); this.rope.shift(up, -G / K); this.up = up;
  },

  /* ------------------------------------------------------------ the light -- */
  season(i, t, T, clock) {
    const B = this.last; let w = season(i, t, T); if (B && t < 1.2) w = { ...between(season(B.i, B.t, B.T), w, smooth(t / 1.2)), zones: mix(season(B.i, B.t, B.T).zones ?? 0, w.zones ?? 0, smooth(t / 1.2)) }; this.sun ??= document.querySelector('#sun')?.getObject3D('light'); this.sky ??= document.querySelector('#sun-sky')?.getObject3D('light');
    let gust = i === 0 ? 0.6 * Math.max(0, Math.sin(Math.PI * clamp01((t - T.name + 0.3) / 2.4))) : 0, rays = 0, pour = 0, dip = [0, 0]; for (const c of changes(i, T)) if (c.fly.length && c.petals) gust = Math.max(gust, 0.9 * Math.max(0, Math.sin(Math.PI * clamp01((t - c.at + 0.5) / 1.6)))); let blow = w.blow ?? 0;
    this.touch.of('tree', (k, s) => { gust = Math.max(gust, 1.5 * hold(s, 0.15, 0.9, 1.4)); if (k && !(blow > 0) && w.ground.leaf > 0.5) blow = 0.03 + 0.95 * clamp01(s / 3.3); }); this.touch.of('sun', (k, s) => { rays += (k ? -0.16 : 0.3) * hold(s, 0.2, 0.5, 0.7) + 0.05 * swing(s, 1.6, 1.2); }); this.touch.of('cloud', (k, s) => { dip[0] += 0.9 * swing(s, 1.3, 1.2); dip[1] -= (k ? 1.1 : 0.2) * hold(s, 0.3, 0.7, 0.8); pour = Math.max(pour, hold(s, 0.2, 1.6, 0.8)); });
    const wet = pour > 0 && (i === 8 || i === 9) ? { ...w, raining: Math.max(w.raining ?? 0, 0.5 * pour) } : w; if (i === 11) { /* the snow round her feet, the puddle round mother's */ this.set.localToWorld(V.set(0.23, 0, -1.6)); S.whiteAt.value.set(V.x, V.z, 0.42 * K); this.set.localToWorld(V.set(0.9, 0, -1.72)); S.poolAt.value.set(V.x, V.z, 0.4 * K); const u9 = this.cheez.of.umbrella; if (u9) S.dry.value.set(u9.position.x, u9.position.y, u9.position.z, 0.44); } this.place.season(w.ground, w.zones ?? 0); const over = B && t < 1.2 ? mix(cloud(B.i, B.t, B.T), cloud(i, t, T), smooth(t / 1.2)) : cloud(i, t, T);
    this.weather.set_({ ...wet, blow, wind: w.wind + gust }, { sun: this.sun, sky: this.sky, rim: this.light.rim, scene: this.el.sceneEl.object3D, over }); this.weather.clouds.position.set(dip[0], dip[1], 0); this.aim(w.sun.at); this.feast = feast(i, t, T); this.air = w; this.rope.frost.visible = w.ground.snow > 0.3 && !(w.zones > 0.3); this.rope.frost.scale.y = 1;
    const big = i === 6 ? ramp(T.sun - 0.35, T.sun + 1.0, t) * (1 - ramp(T.turns - 0.1, T.turns + 1.3, t)) : 0; this.weather.sunAt(...SUN, 6.5 * big * (1 + 0.03 * Math.sin(clock * 2.1) + rays));
  },

  /** The sun stands where the season wants it: its place is the element's; the light's own place is the middle of the box of its shadows and stays. What the stage had is put back at the end. */
  aim(at) {
    const el = document.querySelector('#sun'), { sun, sky } = this; if (!el || !sun) return; const m = sun.target.position; sun.position.copy(m); this.before ??= { at: el.object3D.position.clone(), sun: [sun.color.clone(), sun.intensity], sky: sky && [sky.color.clone(), sky.groundColor.clone(), sky.intensity], env: this.el.sceneEl.object3D.environmentIntensity }; el.object3D.position.set(at[0] * 2, at[1] * 2, at[2] * 2);
  },
  giveBack() { const b = this.before, el = document.querySelector('#sun'); if (!b || !el) return; el.object3D.position.copy(b.at); this.sun.color.copy(b.sun[0]); [, this.sun.intensity] = b.sun; if (b.sky) { this.sky.color.copy(b.sky[0]); this.sky.groundColor.copy(b.sky[1]); [, , this.sky.intensity] = b.sky; } this.el.sceneEl.object3D.environmentIntensity = b.env; },

  /* ----------------------------------------------------------- the people -- */
  /** What somebody has on now. Went the lesson on before a change was over, or back, then a short swirl of petals lies over the change (`swaps`): no clothes ever jump. */
  dressed(n, i, t, T) {
    const now = wears(n, i, t, T), B = this.last; if (!B || t > 1.3) return now; const was = B[n] ?? wears(n, B.i, B.t, B.T), base = i ? WORN[n][i - 1] : wears(n, i, 0, T); if (was === base) return now; if (changes(i, T).some((c) => c.who === n && c.at < 0.5)) return now === base ? was : now; this.swaps.push({ who: n, k: clamp01(t / 1.15) }); return t < 0.5 ? was : now;
  },
  people(i, t, T, clock) {
    const lang = this.now.lang, from = i ? this.last ?? { i: i - 1, t: this.plan.steps[i - 1].length, T: times(this.plan, i - 1, lang) } : this.last, before = from && t < 0.75 ? from : null, all = {}, was = {}, near2 = from && from.i === i - 1, ends = {}; if (from && i) for (const n of NAMES) { const p = near2 ? placeOf(n, from.i, from.t, from.T) : null; ends[n] = p ? [p.x, p.z, p.turn % TAU] : [...END[n][i - 1]]; if (Math.abs(ends[n][2]) > Math.PI) ends[n][2] -= Math.sign(ends[n][2]) * TAU; }
    for (const n of NAMES) { all[n] = { place: placeOf(n, i, t, T, ends[n] ?? null) }; was[n] = placeOf(n, i, t - 0.13, T, ends[n] ?? null); } /* in a headset mother, who is tall, stands a step farther back beside a piece */ if (this.lens) for (const p of [all.ma.place, was.ma]) { const w = smooth(clamp01((p.z + 1.78) / 0.5)) * smooth(clamp01((p.x - 0.38) / 0.3)); p.z -= 0.24 * w; p.x -= 0.1 * w; } const old = {}; if (before) for (const n of NAMES) old[n] = { place: placeOf(n, before.i, before.t, before.T) }; this.all = all; this.swaps = [];
    for (const n of NAMES) {
      const who = this.folk[n]; if (!who.done) continue; this.now[n] = this.dressed(n, i, t, T); who.dress(this.now[n]); const p = all[n].place; let kept = null; if (before) { this.stand(who, old[n].place); const o = pose(n, who, before.i, before.t, before.T, clock, old[n].place, old); this.sees(who, o); kept = keep(who, o); }
      this.stand(who, p); const o = pose(n, who, i, t, T, clock, p, all); this.answers(n, who, o); this.sees(who, o); if (kept) goOn(who, o, kept, smooth(t / 0.75)); who.look = o.look; settle(who); who.group.updateMatrixWorld(true);
      const q = was[n], c = Math.cos(p.turn), s = Math.sin(p.turn), dx = p.x - q.x, dz = p.z - q.z; done(who, clock, { x: dx * c - dz * s, y: p.y - q.y, z: dx * s + dz * c, turn: clamp(p.turn - q.turn, -0.6, 0.6) }, p.spin);
    }
    const round = [...petals(i, t, T), ...this.swaps]; for (let j = 0; j < 3; j += 1) { const r = round[j], p = r ? all[r.who].place : null; this.weather.change(j, p ? [p.x, p.y, p.z] : [0, 0, 0], r?.k ?? 0, r?.who === 'ma' ? 1.5 : 1); }
  },
  /** Who is touched hops and laughs; the second time they wave. */
  answers(n, who, o) {
    this.touch.of(n, (k, s) => { const a = hold(s, 0.14, 1.2, 0.5); if (n === 'ma') { if (k) wave(who, 1, s, hold(s, 0.3, 1.7, 0.45)); else namaste(who, hold(s, 0.32, 1.5, 0.5), hold(s, 0.5, 1.2, 0.5)); } else if (k) wave(who, n === 'boy' ? 0 : 1, s, hold(s, 0.28, 1.7, 0.45)); else who.group.position.y += 0.085 * Math.max(0, Math.sin(Math.PI * Math.min(2, s / 0.36))) * (s < 0.36 ? 1 : 0) + (s > 0.4 && s < 0.76 ? 0.05 * Math.sin((Math.PI * (s - 0.4)) / 0.36) : 0); o.look.laugh = Math.max(o.look.laugh ?? 0, (n === 'ma' ? 0.55 : 0.9) * a); if (a > 0.3) o.see = [0, 0.8, 0.13, 0.6]; });
  },
  stand(who, p) { who.group.position.set(p.x, p.y, p.z); who.group.rotation.set(0, p.turn, 0); },
  sees(who, o) { const [x, y, z, much] = o.see; who.gaze = [0, 0]; V.set(x, y, z); this.set.localToWorld(V); headTo(who, V.x, V.y, V.z, much, 1); },

  /* ---------------------------------------------------------- the washing -- */
  /** The pieces on the line are the same that are worn: they hang there, and fly from it to who puts them on. */
  piece(n) { const [name, piece, outfit] = OWNER[n], who = this.folk[name]; return who.done ? (outfit ? who.piecesOf(outfit) : Object.values(who.pieces)).find((q) => q.name === piece) : null; },
  washing(i, t, T, clock) {
    const { lens, rope, touch } = this, l = line(i, t, T, clock, lens), extra = new Set(), B = this.last, hung = this.hung = {}; this.silk.show(false);
    // What still hung there when the step was left slides away.
    if (B && t < 0.7) for (const h of line(B.i, B.t, B.T, B.clock, lens)) { if (l.some((q) => q.n === h.n) || flight(h.n, B.i, B.t, B.T)) continue; const u = t / 0.7, e = u * u * (3 - 2 * u); l.push({ ...h, x: h.x + 2.0 * e, b: h.b - 0.35 * Math.sin(Math.PI * u) }); }
    for (const n of NAMES) if (this.folk[n].done) for (const p of Object.values(this.folk[n].pieces)) p.off = 0;
    for (const h of l) {
      const silk = h.n === 'silk', F = flight(h.n, i, t, T), u0 = F?.u ?? 0, who = silk ? null : this.folk[OWNER[h.n][0]], p = silk ? this.silk : this.piece(h.n); if (!p?.mesh) continue; const at = rope.place('front', h.x, { k: h.k, y: h.y ?? 0, z: h.z ?? 0 }), body = F ? this.all[F.c.who].place : null; let sway = 0, fold = 0; touch.of(h.n, (k, s) => { if (k) fold = Math.max(fold, hold(s, 0.32, 0.55, 0.5)); else sway += 0.6 * swing(s, 0.95, 1.1); }); if (h.y && !silk) touch.of(OWNER[h.n][0] === 'boy' ? 'shirt' : 'shirtG', (k, s) => { if (!k) sway += 0.6 * swing(s, 0.95, 1.1); });
      if (u0 <= 0) { M.copy(at); hung[h.n] = [h.x, high(h.x) + rope.y + (h.y ?? 0) - 0.42 * Math.min(0.62, p.long) * h.k, LINE.z + rope.z + 0.05, Math.max(0.1, Math.min(0.2, 0.36 * p.long * h.k))]; } else { /* from the line to who puts it on: up, round, and down over the shoulders */ const u = smooth(clamp01(u0 / 0.56)), ma = F.c.who === 'ma', small = h.n.startsWith('mitten') ? 0.4 : 1, top = ma ? 1.32 : HIGH[h.n] ?? 0.8; at.decompose(P, Q, Z); V.set(body.x, top + body.y, body.z + (small < 1 ? 0.18 : 0)); if (small < 1) { /* mittens: straight down beside the head, then from the side into the hands */ const h0 = this.inSet(gripOf(who, 0, new THREE.Vector3(), 0.02)), h1 = this.inSet(gripOf(who, 1, new THREE.Vector3(), 0.02)); V.copy(h0).add(h1).multiplyScalar(0.5); V.y += 0.09; const down = smooth(clamp01(u0 / 0.34)), over = smooth(clamp01((u0 - 0.24) / 0.32)); W.set(mix(P.x, V.x, over), mix(P.y, V.y, down), mix(P.z, V.z + 0.03, over)); } else { W.lerpVectors(P, V, u); W.y += 0.2 * Math.sin(Math.PI * u); W.x += 0.1 * Math.sin(TAU * u); } Q.setFromAxisAngle(V.set(0, 1, 0), 0.9 * small * Math.sin(Math.PI * u) + body.turn * u); const k = mix(h.k, ma ? 0.62 : 1, u); M.compose(W, Q, Z.set(k, k, k)); }
      const swings = [h.a * (1 + u0 * 1.5) + sway, h.b, h.x * 3 + h.n.length]; if (silk) { p.show(u0 < 0.66); p.own.u.free.value.y = smooth(clamp01((t - T.c0 + 0.62) / 0.5)); p.own.u.line.value.copy(M); p.own.u.fade.value = 1 - ramp(0.5, 0.66, u0); p.own.u.fold.value = fold * 0.6; p.sway(...swings); if (u0 <= 0) rope.pegsOf(p, M, '#d9a24a'); continue; }
      const worn = who.worn.includes(p), off = 1 - ramp(0.5, DOWN, u0); if (off <= 0) { if (!worn && u0 < 0.9) extra.add(p); continue; } if (worn && u0 <= 0) continue; p.off = off; p.own.u.fold.value = fold; who.group.updateMatrix(); p.own.u.line.value.multiplyMatrices(N.copy(who.group.matrix).invert(), M); p.sway(...swings); extra.add(p); if (u0 <= 0 && !h.y) rope.pegsOf(p, M, ['#d9a24a', '#c8563c', '#4b8f8c'][h.n.length % 3]);
    }
    for (const n of NAMES) { const who = this.folk[n]; if (!who.done) continue; const worn = new Set(who.worn); for (const p of Object.values(who.pieces)) { p.show(worn.has(p) || extra.has(p)); p.thin(i === 11 && !worn.has(p)); } }
  },

  /* ----------------------------------------------------------- the things -- */
  /** Where a place in the room is in the set. */
  inSet(v) { return this.set.worldToLocal(v); },
  /** Puts a thing at place, turn and size between two matrices in the set. */
  carry(o, a, b, u, high2 = 0) { a.decompose(P, Q, Z); b.decompose(X, Y, W); o.position.lerpVectors(P, X, u); o.position.y += high2 * Math.sin(Math.PI * u); o.quaternion.slerpQuaternions(Q, Y, u); o.scale.lerpVectors(Z, W, u); },
  things(i, t, T, clock) {
    const C = this.cheez, L = this.shine, { touch, lens, rope, folk, set } = this, all = NAMES.every((n) => folk[n].done), side = (x) => (lens ? x * 0.84 + 0.05 : x), k84 = lens ? 0.84 : 1, B = this.last; L.begin();
    { // The ball: in the game of step 2, before and after it on the ground.
      const at = (j, s, TJ) => (j === 1 ? ballAt(s, TJ) : j === 0 ? [0.25, 0.088, -1.17, 0] : [-1.26, 0.088, -1.5, -3]), b = [...at(i, t, T)], ball = C.of.ball; if (t < 0.8 && (B || i)) { const e = B ? at(B.i, B.t, B.T) : at(i - 1, this.plan.steps[i - 1].length, times(this.plan, i - 1, this.now.lang)), k = 1 - (1 - t / 0.8) ** 2; for (let q = 0; q < 4; q += 1) b[q] = mix(e[q], b[q], k); } let y = 0, spin = 0; touch.of('ball', (k, s) => { if (k) spin += 9 * (1 - Math.exp(-s * 1.8)) * (1 - ramp(2.4, 3.3, s)); y += 0.32 * Math.abs(Math.sin((Math.PI * s) / 0.62)) * Math.exp(-s * 1.25) * (s < 2.48 ? 1 : 0); }); ball.position.set(b[0], b[1] + y, b[2]); ball.rotation.set(0, spin, b[3]);
    }
    /* in step 12 mother stands before the basket */ C.show('basket', i !== 11 || t < 0.5); { const b = C.of.bucket; let a = 0, y = 0; touch.of('bucket', (k, s) => { a += 0.22 * swing(s, 1.7, 1.6); if (k) y += 0.12 * Math.max(0, Math.sin(Math.PI * Math.min(1, s / 0.4))); }); b.position.set(-1.78, y, -1.72); b.rotation.set(0, 0.7, a); }
    { // The bell: mother pulls its cord.
      const b = C.of.bell; let a = i === 5 && t > T.bell ? 0.42 * Math.sin((t - T.bell) * TAU * 2) * Math.exp(-Math.max(0, t - T.bell - 1.1) * 1.7) : 0, down = 0; touch.of('bell', (k, s) => { a += (k ? 0.6 : 0.4) * swing(s, k ? 2.6 : 2, 1.3); down = Math.max(down, hold(s, 0.08, 0.1, 0.25)); }); if (i === 5) for (const q of [0, 0.5, 1.0]) down = Math.max(down, Math.sin(Math.PI * clamp01((t - T.bell - q) / 0.3))); b.rotation.set(0, 0, a); C.pull.position.y = -0.05 * down; C.pull.rotation.z = -a * 0.7;
      const rang = i === 5 ? [0, 0.5, 1.0].filter((q) => t > T.bell + q).length : 0; if (i === 5 && rang > (this.rang ?? 0) && t < T.bell + 1.3) this.game.ding([BELL[0] * K, BELL[1] * K, BELL[2] * K]); this.rang = rang;
    }
    // The festival.
    const f = this.feast ?? 0, on = f > 0.004; let flare = 0, sparks = -1; touch.of('lamps', (k, s) => { flare = Math.max(flare, hold(s, 0.14, 0.7, 0.8)); if (k) sparks = s; }); for (const n of ['lamps', 'flowers', 'rangoli']) C.show(n, on); if (on) { const g = C.of.flowers, k = smooth(clamp01(f * 1.3)); g.scale.set(1, Math.max(0.02, k), 1); g.position.y = (1 - k) * (AT.floor + 1.612); const r = C.of.rangoli, q = 0.74 * smooth(clamp01(f * 1.2)); r.position.set(-0.92, 0.004, -2.06); r.scale.set(q, 1, q); r.rotation.y = (1 - q) * 1.6; for (const [j, [x, y, z, w]] of C.lampsAt.entries()) { const lit = smooth(clamp01(f * 3.3 - 0.8 - j * 0.1)), beat = (0.85 + 0.12 * Math.sin(clock * 9 + j * 2) + 0.08 * Math.sin(clock * 17 + j * 5)) * (1 + 0.75 * flare), a = 0.017 * w, up = 0.062 * w * lit * beat; if (lit < 0.01) continue; L.add(x, y + up * 0.42, z, a * 8 * (1 + flare * 0.5), a * 8 * (1 + flare * 0.5), '#ff8a1e', 0.5 * lit * beat); L.add(x + 0.002 * Math.sin(clock * 7 + j), y + up * 0.45, z + 0.004, a * 1.25, up * 1.25, '#ffb02e', 0.95 * lit); L.add(x, y + up * 0.34, z + 0.006, a * 0.62, up * 0.7, '#fff3c4', lit); } if (sparks >= 0 && sparks < 1.6) for (let j = 0; j < 16; j += 1) { const a = j * 2.4, u = sparks / 1.6; L.add(-0.92 + Math.cos(a) * 0.4 * u, 0.1 + (0.35 + 0.5 * some(j, 5)) * u, -2.06 + Math.sin(a) * 0.3 * u, 0.035, 0.035, '#ffcf5a', 1 - u); } }
    { const s = i === 3 ? sweetAt(t, T) : null, A = C.show('sweet', Boolean(s) && s.k > 0.02); if (s && all) { const at = (who, j) => { const h = who.arms[j].hand; h.updateWorldMatrix(true, false); return h.localToWorld(new THREE.Vector3(who.arms[j].s * -0.004, -who.palm * 0.62, who.palm * 0.14 + 0.0245)); }; const a = at(folk.boy, 1), d = at(folk.girl, 0); a.lerp(d, smooth(s.over)); this.inSet(a); A.position.copy(a); A.scale.setScalar(Math.max(0.01, s.k)); } }
    // Bags and bottles go with the uniform.
    for (const [n, bag, bottle, outfit] of [['boy', 'bagBoy', 'bottleBoy', 'school'], ['girl', 'bagGirl', 'bottleGirl', 'schoolgirl']]) { /* home from school: in step 7 the bags come off at once */ const off = i === 6 ? ramp(0.3, 0.85, t) : 0, yes = this.now[n] === outfit && off < 0.99; for (const q of [bag, bottle]) { const o = C.show(q, yes); if (!yes) continue; folk[n].body.updateWorldMatrix(true, false); M.copy(set.matrixWorld).invert().multiply(folk[n].body.matrixWorld); M.decompose(o.position, o.quaternion, o.scale); if (off > 0) { const k = 1 - 0.75 * off; o.scale.multiplyScalar(k); o.position.y += (q === bag ? 0.02 : 0.1) * off; o.position.z -= (q === bag ? 0.05 : 0.22) * off; } } }
    if (all) { this.summer(i, t, T, clock, side, k84); this.winter(i, t, T, clock); this.rain(i, t, T, clock, side, k84); }
    { // The flags of the questions that are answered.
      let a = 0, y = 0; touch.of('flags', (k, s) => { if (k) y += 0.05 * Math.max(0, Math.sin(Math.PI * Math.min(1, s / 0.35))); else a += 0.7 * swing(s, 1.4, 1.2); }); for (const [n, step] of ASKS.entries()) { const k = i > step ? 1 : i === step ? this.game.flagged(t) : 0, o = C.show(`flag${n}`, k > 0.01), [x, h, z] = this.flagAt(n); if (k <= 0.01) continue; o.position.set(x, h + y * (1 + 0.3 * Math.sin(n * 2)), z); o.rotation.set(0, 0.22 * Math.sin(clock * 1.9 + n * 1.3) + a, 0.03 * Math.sin(clock * 1.4 + n)); o.scale.setScalar(Math.max(0.01, 1.25 * k84 * pop(k, 0, 1))); }
    }
    // A pointer that rests on something lays a soft light behind it.
    for (const q of touch.things.values()) { if (q.warm < 0.02 || !q.here) continue; W.copy(q.at); this.inSet(W); const w = (q.r / K) * 3.1; L.add(W.x, W.y, W.z - 0.1, w, w, '#ffd98a', 0.42 * q.warm); } L.end();
  },
  /** Where flag `n` sits on the line: over the word. */
  flagAt(n) { const b = this.lens ? BANNER.lens : BANNER.x, x = b + (n - 2) * 0.112 * (this.lens ? 0.8 : 1); return [x, high(x) + this.rope.y + 0.004, LINE.z + this.rope.z]; },

  /** Summer: the white hat comes from the line to his head, and stays there till the first cold wind of the next step takes it away; the cup goes from mother's hand to the girl's mouth. */
  summer(i, t, T, clock, side, k84) {
    const C = this.cheez, { folk, set, rope, touch } = this, hat = C.show('hat', i === 6 || i === 7 || i === 11), cup = C.show('cup', i === 6), hangs = (x, k) => N.compose(P.set(x, high(x) + rope.y - 0.165 * k, LINE.z + rope.z + 0.03), Q.setFromEuler(E.set(1.12, 0, 0.05 * Math.sin(clock * 1.2))), Z.set(k, k, k)).clone(); let a = 0; touch.of('hat', (k, s) => { a += 0.5 * swing(s, 1.1, 1.2); });
    if (i === 11) { const come2 = 1 - ramp(0.45, 1.1, t), x = side(SHOWN[0] + 0.08) + 1.8 * come2, m = hangs(x, 0.5 * k84); m.decompose(hat.position, hat.quaternion, hat.scale); hat.rotation.z += a; this.hung.hat = [x, hat.position.y, LINE.z + rope.z + 0.05, 0.09]; }
    if (i === 7) { const gone = ramp(0.1, 1.5, t), from = this.last?.i === 6 ? this.hatAt : null; hat.visible = Boolean(from) && gone < 0.999; if (hat.visible) { hat.position.copy(from[0]); hat.quaternion.copy(from[1]); hat.scale.setScalar(from[2]); hat.position.x += 2.7 * gone ** 1.4; hat.position.y += 0.75 * Math.sin(gone * 2.2) + 0.2 * gone; hat.position.z -= 0.9 * gone; hat.rotateZ(-5 * gone); hat.rotateX(2.4 * gone); } }
    if (i === 6) {
      /* it comes when the clothes have left the line, next to the word, and goes on down to his head */ const from = T.c1 - 0.15, x = side(-0.13), fall = 1.15 * (1 - ramp(from, from + 0.65, t)), u = ramp(T.fetch, T.fetch + 0.75, t); hat.visible = t > from; const m = hangs(x, 0.82 * k84); /* from above, out of the leaves: along the line it would pass mother's face */ m.elements[13] += fall; const head = folk.boy.head; head.updateWorldMatrix(true, false); const on = M.copy(set.matrixWorld).invert().multiply(head.matrixWorld).multiply(N.compose(P.set(0, 0.196, -0.008), Q.setFromEuler(E.set(-0.14, 0, 0.05)), Z.set(1.1, 1.1, 1.1))).clone(); this.carry(hat, m, on, u, 0.16); if (u <= 0) hat.rotation.z += a; else hat.rotateZ(0.35 * a * u); if (hat.visible) this.hung.hat = [hat.position.x, hat.position.y + 0.04 * u, hat.position.z + mix(0.05, 0.12, u), mix(0.16, 0.09, u)]; this.hatAt = hat.visible ? [hat.position.clone(), hat.quaternion.clone(), hat.scale.x] : null;
      const ma = this.inSet(gripOf(folk.ma, 1, new THREE.Vector3(), 0.03)), girl = this.inSet(gripOf(folk.girl, 1, new THREE.Vector3(), 0.026)), [take, drink] = sips(t, T), store = V.set(1.6, AT.floor + 0.52, -2.62), away = Math.max(1 - ramp(0.25, 0.85, t), ramp(T.yours + 0.25, T.yours + 0.75, t)); cup.position.copy(ma).lerp(girl, smooth(take)); cup.position.y -= 0.042; cup.position.lerp(store, away); cup.rotation.set(-1.05 * drink, 0, 0); if (drink > 0) { cup.position.y += 0.022 * drink; }
    }
  },

  /** Winter: the first flake on her nose, breath in the cold air, a snowman that comes rolling, footprints. */
  winter(i, t, T, clock) {
    const C = this.cheez, w = this.weather, { folk, touch } = this, L = this.shine; let flake = 0; if (i === 7) { const f = FLAKE(T), u = clamp01((t - f + 1.7) / 1.7), g = this.inSet(folk.girl.skull.localToWorld(V.set(0, -0.2, 1.2))), up = 1 - u; flake = (u > 0 ? smooth(u * 6) : 0) * (1 - ramp(f + 0.85, f + 1.15, t)); w.flake(g.x + up * (0.12 * Math.sin(up * 7) + 0.1), g.y + up * 0.95, g.z + 0.012 + up * 0.12, flake * mix(0.032, 0.052, smooth(up * 3))); } else w.flake(0, 0, 0, 0);
    const cold = this.air.cold * (this.air.zones ? 0 : 1); for (const [q, n] of NAMES.entries()) { const who = folk[n], c = (clock * 0.4 + q * 0.37) % 1, k = cold > 0.4 && c < 0.62 ? c / 0.62 : 0; if (k > 0) { const m = this.inSet(who.skull.localToWorld(V.set(0, -0.58, 1.12))); w.puff(q, [m.x, m.y, m.z], q ? -0.5 : 0.5, k); } else w.puff(q, [0, 0, 0], 0, 0); }
    const s0 = SNOWMAN(T), man = C.show('snowman', i === 8 && t > s0), low = ramp(s0, s0 + 1.1, t); if (man.visible) { let a = 0, y = 0, turn = 0; touch.of('snowman', (k, s) => { if (k) turn += TAU * ramp(0, 0.9, s); else { a += 0.16 * swing(s, 1.8, 1.5); y += 0.1 * Math.max(0, Math.sin(Math.PI * Math.min(1, s / 0.36))); } }); C.snowman(low, clamp01((t - s0 - 1.1) / 1.2), ramp(T.turns + 0.1, T.len - 0.75, t)); if (t > T.len - 0.8) man.visible = false; man.position.set(mix(0.42, HEAP[0], low), y, mix(-2.6, HEAP[2], low)); man.rotation.set(0, -0.35 * low + turn, a); }
    const marks = this.marks; marks.visible = i === 8; if (i === 8) { const list = this.prints(T); let n = 0; for (const [at, x, z, turn, s] of list) { if (t < at || n >= 60) continue; M.compose(P.set(x + 0.052 * s * Math.cos(turn), 0.006, z - 0.052 * s * Math.sin(turn)), Q.setFromAxisAngle(V.set(0, 1, 0), turn), Z.set(0.085, 1, 0.17)); marks.setMatrixAt(n, M); n += 1; } marks.count = n; marks.instanceMatrix.needsUpdate = true; marks.material.opacity = 0.5 * (1 - ramp(T.turns + 0.2, T.turns + 1.7, t)); }
    // Snow that is touched flies up in a soft cloud.
    touch.of('snow', (k, s) => { if (s < 1.5) for (let j = 0; j < (k ? 26 : 16); j += 1) { const a = j * 2.4, v = 0.3 + 0.7 * some(j, 3), u = s / 1.5; L.add(-1.1 + Math.cos(a) * v * (k ? 0.9 : 0.55) * u ** 0.6, 0.98 + 1.1 * v * s - 1.5 * s * s * 0.6, -4.35 + 0.4 * u, 0.13 * (1 - 0.4 * u), 0.13 * (1 - 0.4 * u), '#f2f6ff', 0.9 * (1 - u)); } });
  },
  /** Soft marks of shoes in the snow, along the ways that the children go. */
  steps() { const g = new THREE.PlaneGeometry(1, 1), m = new THREE.MeshBasicMaterial({ map: softDot(64), color: '#7f93b8', transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, blending: THREE.NormalBlending }); g.rotateX(-Math.PI / 2); this.marks = new THREE.InstancedMesh(g, m, 60); this.marks.frustumCulled = false; this.marks.visible = false; this.marks.userData.castShadow = this.marks.userData.receiveShadow = false; this.marks.renderOrder = 1; this.set.add(this.marks); },
  prints(T) { const key = `${T.c0}|${T.fetch}|${T.yours}`; if (this.printed?.key === key) return this.printed.list; const list = []; for (const n of ['boy', 'girl']) { let far = 0, foot = 1, was = null; for (let t = 0; t < T.yours + 0.6; t += 0.03) { const p = placeOf(n, 8, t, T); if (was) far += Math.hypot(p.x - was.x, p.z - was.z); if (far > 0.17) { far = 0; list.push([t + 0.06, p.x, p.z, p.leg ? Math.atan2(p.leg.dx, p.leg.dz) : p.turn, foot]); foot = -foot; } was = p; } } list.sort((a, b) => a[0] - b[0]); this.printed = { key, list }; return list; },

  /** Rain: the umbrella hangs on the line, opens at its word and comes to the girl's hand; feet splash in the puddle; the puddle shows them. */
  rain(i, t, T, clock, side, k84) {
    const C = this.cheez, { folk, rope, touch, set } = this, o = C.show('umbrella', i === 10 || i === 11); let spin = 0, shut = 0, a = 0; touch.of('umbrella', (k, s) => { if (k) shut = Math.max(shut, hold(s, 0.3, 0.45, 0.45)); else { spin += TAU * ramp(0, 1.1, s); a += 0.2 * swing(s, 1.2, 1.4); } });
    if (o.visible) {
      const last = i === 11, open = last ? 1 : ramp(T.umbrella - 0.12, T.umbrella + 0.5, t), from = last ? 1.5 : 0.2, x = side(0.36) + 1.8 * (1 - ramp(from, from + 0.65, t)), k = 0.66 * k84, u = last ? 0 : ramp(T.fetch, T.fetch + 0.7, t), hangs = N.compose(P.set(x, high(x) + rope.y - 0.205 * k, LINE.z + rope.z + 0.03), Q.setFromEuler(E.set(0.1 * open, 0, 0.04 * Math.sin(clock * 1.3))), Z.set(k, k, k)).clone(), hand = this.inSet(gripOf(folk.girl, 1, new THREE.Vector3(), 0.012)), held = N.compose(P.set(hand.x, hand.y + 0.35, hand.z - 0.005), Q.setFromEuler(E.set(-0.05, 0, 0.09)), Z.set(1, 1, 1)).clone();
      C.spread(Math.max(0, open * (1 - 0.7 * shut))); this.carry(o, hangs, held, u, 0.12); if (last) { /* on mother's shoulder */ const g = this.inSet(gripOf(folk.ma, 1, new THREE.Vector3(), 0.012)); o.quaternion.setFromEuler(E.set(-0.62, 0, -0.3)); o.scale.setScalar(1.12 * smooth(clamp01((t - 0.25) / 0.6))); o.position.set(0, 0.36 * o.scale.y, 0).applyQuaternion(o.quaternion).add(g); } o.rotateY(spin + 0.15); if (last) this.hung.umbrella = [o.position.x + 0.1, o.position.y + 0.1, o.position.z, 0.2]; else if (u <= 0) { o.rotation.z += a; this.hung.umbrella = [x, o.position.y - 0.02, LINE.z + rope.z + 0.05, 0.17]; } else this.hung.umbrella = [o.position.x, o.position.y + 0.08, o.position.z, 0.2];
    }
    let hit = null; if (i === 10) for (const [at, n] of splashes(T)) { const s = t - at - LAND; if (s > 0 && s < 0.75) { const p = this.all[n].place; hit = [p.x, p.z + 0.03, s]; } } touch.of('puddle', (k, s) => { if (s < 0.75) hit = [k ? -0.32 : 0.14, k ? -1.5 : -1.2, s + 0.001]; }); this.weather.splashAt(...(hit ?? [0, 0, 0]));
    // The mirror.
    const pool = this.air.ground.pool, yes = pool > 0.3 && !this.air.zones; S.men.value = yes ? clamp01((pool - 0.3) * 3) : 0; if (!yes) { S.brolly.value.w = 0; return; } let n = 0; for (const name of ['boy', 'girl']) { const spot = this.all[name].place; if (spot.y > 0.03) { for (let q = 0; q < 6 && n < 12; q += 1) { S.menA.value[n].set(0, -9, 0, 0.001); S.menB.value[n].set(0, -9, 0, 0); n += 1; } continue; } const who = folk[name], hue = WET[this.now[name]] ?? WET.light, put = (p, q, r, h) => { const A = S.menA.value[n], B = S.menB.value[n]; p.getWorldPosition(V); q.getWorldPosition(W); A.set(V.x / K, V.y / K, V.z / K, r); B.set(W.x / K, W.y / K, W.z / K, 0); S.menHue.value[n].set(...h); n += 1; return [A, B]; }; { const [A, B] = put(who.skull, who.skull, who.R * 1.08, hue[0]); B.y += 0.012; A.y -= 0.004; } put(who.head, who.hips, 0.105, hue[1]); for (const l of who.legs) put(l, l.userData.foot, 0.042, hue[2]); for (const l of who.arms) put(l.shoulder, l.hand, 0.032, hue[3]); }
    if (i === 10 && t > T.fetch + 0.5) { o.getWorldPosition(V); S.brolly.value.set(V.x / K, V.y / K, V.z / K, 0.4); } else S.brolly.value.w = 0; void set;
  },

  /* ------------------------------------------------------ cards and touch -- */
  cards(i, t, sec) {
    const { game, lens, G, L, rope } = this, n = ASKS.indexOf(i), xs = lens ? [-0.09, 0.205, 0.5] : [-0.09, 0.275, 0.64], room = (x, y, z) => [x * K, y * K + L, z * K + G], row = xs.map((x) => room(x, high(x) + rope.y, LINE.z + rope.z + 0.012)); game.show(t, sec, { row, size: lens ? 0.82 : 0.92, at: lens ? { x: -0.95, y: 1.16, z: -2.0, size: 0.76, tail: -0.35 } : { x: -1.32, y: 1.07, z: -2.0, size: 0.98, tail: -0.75 }, flag: n >= 0 ? room(...this.flagAt(n)) : null }); void CARD;
  },
  /** Everything that answers a touch: on the line, in the yard, in the sky, and the three of them. */
  touchable() {
    const { touch } = this, at = (out, x, y, z) => { out.set(x, y, z); this.set.localToWorld(out); return true; }, step = () => this.now?.i ?? 0, asks = () => { const q = this.now; if (q) this.asked ??= { i: q.i, t: q.t }; }, hangs = (n, then) => { const thing = touch.add(n, 0.2, (out) => { const h = this.hung[n]; if (!h || this.game.cards.some((c) => c.group.visible)) return false; thing.r = h[3] * K; return at(out, h[0], h[1], h[2]); }, then); };
    for (const n of [...Object.keys(OWNER), 'silk', 'hat', 'umbrella']) hangs(n, ['hat', 'mitten', 'mittenG', 'umbrella'].includes(n) ? () => { const q = this.now; if (q && [6, 8, 10].includes(q.i) && q.t < q.T.fetch) asks(); } : null);
    touch.add('word', 0.2 * K, (out) => { const s = this.rope.shown; return s && s.k > 0.6 ? at(out, s.x, 1.11 + this.rope.y - s.tall * 0.5, LINE.z + this.rope.z + 0.02) : false; }); touch.add('flags', 0.1 * K, (out) => { const n = ASKS.filter((q) => q < step()).length; if (!n) return false; const [x, y, z] = this.flagAt((n - 1) / 2); /* on the line from the eye to them, a little before the word's own place */ const e = this.inSet(this.el.sceneEl.camera.getWorldPosition(new THREE.Vector3())), d = e.sub(P.set(x, y + 0.065, z)).setLength(0.13); return at(out, x + d.x, y + 0.065 + d.y, z + d.z); });
    for (const n of NAMES) touch.add(n, (n === 'ma' ? 0.24 : 0.2) * K, (out) => { const p = this.all?.[n]?.place; return p ? at(out, p.x, p.y + (n === 'ma' ? 1.25 : 0.78), p.z + 0.05) : false; });
    touch.add('ball', 0.15 * K, (out) => { const p = this.cheez.of.ball.position; return at(out, p.x, p.y, p.z + 0.03); }); touch.add('bucket', 0.16 * K, (out) => at(out, -1.78, 0.13, -1.7)); touch.add('bell', 0.13 * K, (out) => at(out, BELL[0], BELL[1] - 0.06, BELL[2]), () => this.game.ding([BELL[0] * K, BELL[1] * K, BELL[2] * K]));
    touch.add('tree', 0.26 * K, (out) => at(out, -2.02, 0.62, -2.2)); touch.add('lamps', 0.3 * K, (out) => (this.feast > 0.5 ? at(out, -0.92, 0.12, -2.0) : false)); touch.add('sun', 1.6 * K, (out) => (step() === 6 && this.weather.disc.visible ? at(out, ...SUN) : false)); touch.add('cloud', 3.0 * K, (out) => (this.weather.u.over.value > 0.6 ? at(out, 0.5, 9.4, -18.5) : false));
    touch.add('snow', 0.3 * K, (out) => (this.air?.ground.snow > 0.6 && !this.air.zones ? at(out, -1.1, 0.92, -4.3) : false)); touch.add('snowman', 0.24 * K, (out) => (this.cheez.of.snowman.visible ? at(out, HEAP[0], 0.26, HEAP[2] + 0.05) : false)); touch.add('puddle', 0.2 * K, (out) => (this.air?.ground.pool > 0.6 ? at(out, 0.18, 0.02, -1.12) : false));
  },

  remove() { this.gone = true; this.giveBack(); this.touch.remove(); this.game.remove(); for (const n of NAMES) this.folk[n].remove(); this.silk.remove(); this.rope.remove(); this.cheez.remove(); this.weather.remove(); this.place.remove(); this.light.remove(); this.shine.dispose(); this.marks.geometry.dispose(); this.marks.material.map.dispose(); this.marks.material.dispose(); this.marks.dispose(); S.men.value = 0; S.zones.value = 0; letWeavesGo(); letHairGo(); this.el.removeObject3D('play'); },
});

/** The pose of the last step's end, kept; and the way from it into this step's own. */
function keep(who, o) { return { hips: [who.hips.position.clone(), who.hips.quaternion.clone()], body: who.body.quaternion.clone(), head: who.head.quaternion.clone(), arms: who.arms.map((a) => [a.shoulder.quaternion.clone(), a.elbow.quaternion.clone(), a.hand.quaternion.clone(), a.digits.map((d) => [d.root.rotation.x, d.root.rotation.y, d.root.rotation.z, d.mid.rotation.x])]), look: o.look, gaze: [...who.gaze] }; }
function goOn(who, o, k, u) {
  who.hips.position.lerpVectors(k.hips[0], P.copy(who.hips.position), u); who.hips.quaternion.slerpQuaternions(k.hips[1], Q.copy(who.hips.quaternion), u); who.body.quaternion.slerpQuaternions(k.body, Q.copy(who.body.quaternion), u); who.head.quaternion.slerpQuaternions(k.head, Q.copy(who.head.quaternion), u);
  who.arms.forEach((a, i) => { const [s, e, h, d] = k.arms[i]; a.shoulder.quaternion.slerpQuaternions(s, Q.copy(a.shoulder.quaternion), u); a.elbow.quaternion.slerpQuaternions(e, Q.copy(a.elbow.quaternion), u); a.hand.quaternion.slerpQuaternions(h, Q.copy(a.hand.quaternion), u); a.digits.forEach((f, j) => { const w = d[j]; f.root.rotation.set(mix(w[0], f.root.rotation.x, u), mix(w[1], f.root.rotation.y, u), mix(w[2], f.root.rotation.z, u)); f.mid.rotation.x = mix(w[3], f.mid.rotation.x, u); }); });
  o.look = blend(k.look, o.look, u); who.gaze = [mix(k.gaze[0], who.gaze[0], u), mix(k.gaze[1], who.gaze[1], u)];
}
void during;
