/**
 * "Our five senses": grandmother's garden wakes the senses of a small girl, one after the other.
 *
 * She sits on a wide jhoola behind a low table, in the soft light of the morning. In step 1 she opens her eyes, waves and shows five fingers, and
 * five lights come to rest on her: eyes, ears, nose, mouth, hand. Then each sense has its own wonder: a butterfly for the eyes, a bird for the ears,
 * a rose, a mango, a teddy. For each the view goes nearer and a soft light rests on the part that is named.
 *
 *   indriya-chehra.js  her face         indriya-aankh.js  her eyes       indriya-jeebh.js  her tongue     indriya-baal.js   her hair
 *   indriya-tan.js     arms and dress   indriya-place.js  the veranda    indriya-titli.js  the butterfly  indriya-chidiya.js  the bird
 *   indriya-gulab.js   the roses        indriya-aam.js    the mango      indriya-bhalu.js the teddy       indriya-cheez.js  what she holds and wears
 *   indriya-acts.js    what is done when                  indriya-chhuo.js  what a touch does             indriya-khel.js   the game with the cards
 *   indriya-word.js    the names
 *
 * Everything is a pure sum of the lesson's clock (lesson-seconds.js), so every headset sees the same; only the answers to a touch go by their own.
 * The plan (words, times, order) is written by tools/build/fivesenses.js: change the lesson there.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { softDot, sprites, studioLight } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { Aankhen } from './indriya-aankh.js';
import { blink, drift, stateAt } from './indriya-acts.js';
import { Baal } from './indriya-baal.js';
import { Chehra } from './indriya-chehra.js';
import { Cheez } from './indriya-cheez.js';
import { Chhuo, swing } from './indriya-chhuo.js';
import { Chidiya } from './indriya-chidiya.js';
import { Jeebh } from './indriya-jeebh.js';
import { SenseKhel } from './indriya-khel.js';
import { AT, Place } from './indriya-place.js';
import { SUN, TAU, U, after, blend, clamp, clamp01, mix, smooth, some } from './indriya-stuff.js';
import { Tan } from './indriya-tan.js';
import { Titli } from './indriya-titli.js';
import { Words } from './indriya-word.js';

/** Where she sits, how large she is, and how far she leans to the children. */
const HER = { at: [0.42, 2.0, -2.4], size: 0.71, bow: 0.08 }, NECK = [0, -0.74, -0.2], WAIST = [0, -2.3, -0.25];
/** Where the name of the sense stands: its left edge, its top, how deep, how large; and the same in a headset, nearer to the middle. */
const WORD = [-1.8, 2.72, -2.4, 0.96], WORD_LENS = [-1.56, 2.5, -2.4, 0.78];
/** When the beak opens in the song (seconds of sparrow.mp3 at which it is loud). */
const CHIRPS = [0.42, 0.52, 0.82, 0.96, 1.07, 1.16, 1.29, 1.41, 1.51, 1.62, 1.75, 1.84], SONG = 4.6;

AFRAME.registerComponent('indriya', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); this.starts = this.plan.steps.reduce((l, s) => [...l, l.at(-1) + s.length], [0]); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set);
    this.light = studioLight(root, { color: '#eef1ff', strong: 0.95, from: [SUN.x * 8, SUN.y * 8, SUN.z * 8], to: [0.3, 1.8, -2.4] }); this.place = new Place(root, set);
    const girl = this.girl = new THREE.Group(); girl.position.set(...HER.at); girl.scale.setScalar(HER.size); girl.rotation.x = HER.bow; set.add(girl); const head = this.head = new THREE.Group(); head.matrixAutoUpdate = false; girl.add(head);
    this.face = new Chehra(head); this.eyes = new Aankhen(head); this.body = new Tan(girl); this.tongue = new Jeebh(head, this.body.skin); this.hair = new Baal(head); this.titli = new Titli(set); this.titli.group.scale.setScalar(0.43); this.bird = new Chidiya(set, this.place.stuff); this.bird.group.scale.setScalar(1.7); this.eyes.wearMirror(this.titli.small()); this.words = new Words(root, this.plan.steps); this.cheez = new Cheez(this); this.game = new SenseKhel({ el: this.el, root, stuff: this.place.stuff }); for (const f of this.game.flowers) root.add(f);
    this.shine = sprites(110, softDot(96), { order: 6, glow: 0.75 }); root.add(this.shine.mesh); this.headAt = new THREE.Matrix4(); this.chestAt = new THREE.Matrix4(); this.titliAt = [0, 0, 0]; this.lit = false; this.el.setObject3D('play', root); this.touch = new Chhuo(this.el, this); this.last = null;
  },
  getReady(how) { return getReady(this, how, () => this.face.done && this.hair.done && this.body.done && this.words.done && Boolean(this.place.farMap.userData.ready) && Boolean(this.face.map.userData.ready) && Boolean(this.place.nearMap.userData.ready) && Boolean(this.place.clothMap.userData.ready) && Boolean(this.game.map.userData.ready)); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** Which step was before step `i`, and its second when it was left (`last`, set in the very tick in which the step changes): by itself that is its end. */
  origin(i) { return this.last ? this.last : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },

  tick(time, delta) {
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t = stepSeconds(), sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000), clock = this.starts[i] + t; if (this.now && this.now.i !== i) { this.last = { i: this.now.i, t: this.now.t, s: this.now.own }; this.touch.fresh(); }
    const lang = this.spoken(), from = this.origin(i), was = this.now; this.light.tick(); this.touch.tick(sec); U.beat.value = clock; this.game.see(i + 1, this.plan.steps[i], t, lang); this.sec = sec; /* the clock runs on by itself, nobody has jumped */ this.flows = Boolean(was?.s) && (was.i === i ? Math.abs(t - was.t) < 0.3 : t < 0.3); const s = this.plays(stateAt(this.plan, i, t, lang, from), t), own = blend(s, s, 1); /* before any touch: a touch goes on into the next step by itself */ this.touch.answer(s); this.now = { i, t, s, own, clock, lang }; this.lit = true;
    const before = stateAt(this.plan, i, Math.max(0, t - 0.16), lang, from), swung = { turn: clamp((s.turn - before.turn) * 1.1, -0.25, 0.25), roll: clamp((s.roll - before.roll) * 1.4, -0.2, 0.2) }; for (const n of ['plaitL', 'plaitR']) this.touch.of(n, (q, a) => { swung[n] = (swung[n] ?? 0) + 0.3 * swing(a, 1.5, 1.4); });
    this.set.position.set(s.aside, 0, s.near); this.set.updateMatrixWorld(); U.wind.value = s.wind; this.pose(s, clock, swung); this.wonders(s, t, clock); this.cheez.show(s, t, clock, sec, this.touch); this.things(s, clock); this.lights(s, clock); this.cheez.wear(this.game, i, t); this.game.show(t, sec, (n) => this.cheez.neck(n)); this.writes(i, t, clock, from); if (was) this.song(i, was, t);
  },

  /** What the question does to her: she looks at the cards and at the children; after the right one she laughs and the light lies on that part again; at one that does not fit she shakes her head a little. */
  plays(s, t) {
    const m = this.game.mood(t), F = s.face; if (this.game.playing) s.aside += 0.12 * smooth((t - this.game.yours) / 0.9); /* she makes room for the cards */ if (m.ask > 0.001) { const [x, y, z] = m.to ?? this.game.at(1), look = m.to ? 1 : 0.5 + 0.5 * Math.sin(t * 1.3 - 1); s.gaze = s.gaze.map((v, q) => mix(v, [x, y, z][q], m.ask * smooth(look * 1.6 - 0.3))); for (const n of ['glad', 'laugh', 'shut']) F[n] *= 1 - m.ask; F.smile = mix(F.smile, 0.7, m.ask); F.browUp = Math.max(F.browUp, 0.45 * m.ask); s.roll += 0.05 * m.ask * Math.sin(t * 0.9); for (const n of ['titli', 'bird']) s.follow[n] *= 1 - m.ask; }
    if (m.no > 0.001) { s.turn += 0.12 * m.no * Math.sin(t * 11); F.browUp = Math.max(F.browUp, 0.5 * m.no); } if (m.glad > 0.001) { const step = this.plan.steps[this.game.number - 1], part = { eyes: 'eyes', ears: 'ears', nose: 'nose', tongue: 'mouth', skin: 'hand', all: 'nose' }[step.act], own = t - this.game.right; if (part) s.lights[part] = Math.max(s.lights[part], m.glad * 0.9); if (part === 'hand') s.lights.side = 1; F.glad = Math.max(F.glad, clamp01(m.glad * 1.4 - 0.2) * (own > 0.5 ? 1 : 0) * smooth((own - 0.5) / 0.25)); F.laugh = Math.max(F.laugh, 0.75 * m.glad); F.wide = Math.max(F.wide, 0.7 * m.glad * (1 - smooth((own - 0.3) / 0.3))); s.roll += 0.06 * m.glad * Math.sin(own * 7); s.off = [s.off[0], s.off[1] + 0.03 * m.glad * Math.abs(Math.sin(own * 7)), s.off[2]]; } return s;
  },
  /** Head, chest, arms, face, eyes, tongue and hair. */
  pose(s, clock, swung) {
    const M = new THREE.Matrix4(), E = new THREE.Euler(), about = (out, p, off, x, y, z) => out.makeTranslation(p[0] + off[0], p[1] + off[1], p[2] + off[2]).multiply(M.makeRotationFromEuler(E.set(x, y, z, 'YXZ'))).multiply(M.makeTranslation(-p[0], -p[1], -p[2])), breath = Math.sin(clock * 1.55);
    about(this.chestAt, WAIST, [0, 0.008 * breath, 0], s.bow + 0.006 * breath, s.turn * 0.14, s.lean + s.roll * 0.12); this.flies(s, clock); this.eyesOn(s, clock, (nod, turn) => { const h = about(new THREE.Matrix4(), NECK, s.off, s.tilt + nod + 0.012 * drift(clock, 1), s.turn * 0.86 + turn + 0.022 * drift(clock * 0.8, 2), s.roll * 0.88 + 0.014 * drift(clock * 0.9, 3)); this.headAt.multiplyMatrices(this.chestAt, h); }); this.head.matrix.copy(this.headAt); this.head.matrixWorldNeedsUpdate = true; this.girl.updateMatrixWorld(true);
    // The arms; a hand that belongs to her head goes with it.
    this.body.hold(this.headAt, this.chestAt); const v = new THREE.Vector3(), N = new THREE.Matrix3().setFromMatrix4(this.headAt); const tell = (a, i, by = null) => { const k = a.head ?? 0, to = (p, dir) => { if (k < 0.001) return p; v.set(...p); if (dir) v.applyMatrix3(N); else v.applyMatrix4(this.headAt); return p.map((q, j) => mix(q, v.getComponent(j), k)); }, b = 0.006 * Math.sin(clock * 1.55 + 0.6 + i); const at = to([a.at[0], a.at[1] + b, a.at[2]]); if (by) { at[0] += by.x; at[1] += by.y; at[2] += by.z; } this.body.reach(i, { ...a, at, along: to(a.along, true), palm: to(a.palm, true) }); }; [s.left, s.right].forEach((a, i) => tell(a, i)); const again = (i, by) => { tell(i ? s.right : s.left, i, by); }; this.cheez.fit(s, again); this.cheez.rests(s, again);
    this.flies(s, clock);
    const f = { ...s.face }, quick = (x) => smooth((clamp01(x) - 0.28) / 0.44); /* lids do not stay half way: they pass it as quickly as in a blink */ f.glad = quick(f.glad); f.shut = quick(f.shut); f.shut = Math.max(f.shut, blink(clock, this.now?.t ?? 0) * (1 - Math.max(f.glad, f.shut))) * (1 - f.glad); /* who looks down lets the lids sink */ f.shut = Math.max(f.shut, 0.2 * clamp01((-(this.look[0][1] + this.look[1][1]) / 2 - 0.02) / 0.2) * (1 - f.glad)); const open = clamp01(f.laugh + f.oh + f.tongue), over = Math.max(1, f.laugh + f.oh + f.tongue); for (const n of ['laugh', 'oh', 'tongue']) f[n] /= over; f.smile *= 1 - open; this.face.show(f);
    this.eyes.look(...this.look);
    const shut = Math.max(f.shut, f.glad), up = 0.143 + 0.024 * f.wide - 0.21 * shut, low = -0.092 + 0.05 * f.glad; this.eyes.lids(up, up, low, low); const T = s.tongue; this.tongue.show({ out: T.out, side: T.side, lift: T.lift, low: 0.158 * f.laugh + 0.15 * f.oh + 0.12 * f.tongue, seen: open, round: f.oh / Math.max(0.001, f.laugh + f.oh + f.tongue) }, this.face.head?.mouth.z ?? 0.76);
    const m = new THREE.Matrix4().copy(this.headAt).invert().multiply(this.chestAt).multiply(about(new THREE.Matrix4(), NECK, [0, 0, 0], 0, -swung.turn, -swung.roll - 0.5 * ((swung.plaitL ?? 0) + (swung.plaitR ?? 0)) + 0.008 * Math.sin(clock * 1.3))); this.hair.follow(m); this.hair.tuck(s.tuck, 0, 0.012 * Math.sin(clock * 1.7) - swung.turn * 0.4);
    // What is right before her is seen in her eyes.
    if (s.mirror > 0.01) { const e = v.set(0, 0, 0.6).applyMatrix4(this.headAt).applyMatrix4(this.girl.matrixWorld).clone(), p = this.set.localToWorld(new THREE.Vector3(...this.titliAt)).sub(e).normalize(); this.eyes.mirror(p, s.mirror); } else this.eyes.mirror(null, 0);
  },
  /** Both eyes on one point. The irises stay in the middle of the eyes: what lies farther to the side her head turns to, together with them (`s.stay`: so far it does not). */
  eyesOn(s, clock, head) {
    const v = new THREE.Vector3(), to = new THREE.Vector3(...s.gaze), her = s.follow.titli, bird = s.follow.bird, G = this.girl.matrix, M = new THREE.Matrix4(), p = new THREE.Vector3(), free = 1 - (s.stay ?? 0); if (her > 0.001) to.lerp(v.set(...this.titliAt), her); if (bird > 0.001) to.lerp(v.set(s.bird.at[0], s.bird.at[1] + 0.3, s.bird.at[2]), bird);
    { /* what she looks at never goes through her own head: it passes before her face */ const x = to.x - HER.at[0], z = to.z - HER.at[2], near = Math.sqrt(Math.max(0, 0.81 - x * x)); if (z < near) to.z = HER.at[2] + near; }
    const see = () => { p.copy(to).applyMatrix4(M.multiplyMatrices(G, this.headAt).invert()); return [0.332, -0.332].map((x) => { const a = p.x - x, c = Math.max(0.4, p.z - 0.52); return [Math.atan2(a, c), Math.atan2(p.y, Math.hypot(a, c))]; }); }, soft = (x, m) => m * Math.tanh(x / m); head(0, 0); let [l, r] = see(); const side = (l[0] + r[0]) / 2, high = (l[1] + r[1]) / 2, aim = [(side - soft(side, 0.27)) * free, -(high - soft(high, 0.2)) * free * 0.8]; /* the eyes go first, the head comes a moment later */ this.neck = this.neck && this.flows ? this.neck.map((v, q) => v + (aim[q] - v) * (1 - Math.exp(-this.sec * 9))) : aim; const [turn, nod] = this.neck;
    if (Math.abs(turn) + Math.abs(nod) > 0.002) { head(clamp(nod, -0.3, 0.3), clamp(turn, -0.75, 0.75)); [l, r] = see(); } const mid = (l[0] + r[0]) / 2, lift = (l[1] + r[1]) / 2, apart = clamp((r[0] - l[0]) / 2, -0.03, 0.16), x = soft(mid, 0.33) + 0.006 * drift(clock * 3.1, 7), y = soft(lift, 0.26) + 0.004 * drift(clock * 2.7, 9); this.look = [[x - apart, y], [x + apart, y]];
  },
  /** Where the butterfly is: on its way, or on the tip of her first finger. */
  flies(s, clock) {
    const T = s.titli; if (!T.seen || !this.body.done) return; const p = [...T.at], free = 1 - T.rest; p[0] += 0.05 * free * Math.sin(clock * 5.3); p[1] += 0.06 * free * Math.sin(clock * 7.1 + 1); if (T.tip > 0) { const q = this.body.tip(0, 1, 0.05, 0.035).applyMatrix4(this.girl.matrix); p[0] = mix(p[0], q.x, T.tip); p[1] = mix(p[1], q.y + 0.03, T.tip); p[2] = mix(p[2], q.z + 0.035, T.tip); } if (T.free) for (let k = 0; k < 3; k += 1) p[k] += T.free[k]; this.titliAt = p;
  },
  wonders(s, t, clock) {
    const T = s.titli, g = this.titli.group; g.visible = T.seen > 0.01; if (g.visible) { const flap = (c) => mix(0.35 + 0.95 * Math.sin(c * TAU * 4.6), 0.62 - 0.5 * Math.cos(c * 1.9), smooth(T.rest)); g.position.set(...this.titliAt); g.rotation.set(mix(-0.35, -0.28, T.rest), T.turn + (T.whirl ?? 0) * 0.35, 0.2 * (1 - T.rest) * Math.sin(clock * 2.7) + 0.22 * T.rest); this.titli.spread(clamp(flap(clock), -0.5, 1.4), clamp(flap(clock - 0.045), -0.6, 1.4)); }
    const B = s.bird, b = this.bird; b.group.visible = B.seen > 0.01; if (b.group.visible) { let open = B.chirp ?? 0; const now = t - SONG; if (B.sing > 0) for (const c of CHIRPS) open = Math.max(open, B.sing * Math.max(0, 1 - Math.abs(now - c) / 0.06)); b.group.position.set(B.at[0], B.at[1] + (B.hop ?? 0), B.at[2]); b.group.rotation.y = B.turn + (B.spin ?? 0); b.show({ fly: B.fly, beat: clock, open, turn: 0.25 * drift(clock * 1.6, 5) * (1 - B.sing), lift: 0.42 * B.sing + 0.06 * drift(clock * 2, 8), roll: 0.12 * drift(clock * 1.1, 4), puff: B.sing * (0.6 + 0.8 * open), tail: 0.1 * open }); }
  },
  /** Bell and bowl: their own answers. A piece of the mango hops out of the bowl and falls back in, and drops of juice with it. */
  things(s, clock) {
    const { ring } = this.place, T = this.touch; let a = 0.02 * Math.sin(clock * 1.1), n = 0; T.of('bell', (q, t) => { a += (q ? 0.55 : 0.32) * swing(t, 0.95, 0.75); n += q ? 1.4 * swing(t, 0.5, 1.2) : 0; }); ring.position.set(AT.bell[0] + 1.85 * Math.sin(a) * 0.35, AT.bell[1] + 0.12 * a * a, AT.bell[2]); ring.rotation.set(0, n, a); const { dish, piece } = this.place; let tip = -0.05 * s.dip, up = 0; piece.visible = false; T.of('mango', (q, t) => { tip += (q ? 0.09 : 0.13) * swing(t, 2.6, 2.4); up += 0.05 * Math.sin(Math.PI * clamp01(t / 0.3)); if (q && t < 0.95) { const k = clamp01(t / 0.95); piece.visible = true; piece.position.set(AT.bowl[0] + 0.02, AT.bowl[1] + 0.2 + 4 * 0.42 * k * (1 - k), AT.bowl[2] + 0.02); piece.rotation.set(k * 9, k * 5, 0); piece.scale.setScalar(1.35); } }); dish.position.set(AT.bowl[0], AT.bowl[1] + up, AT.bowl[2]); dish.rotation.set(0, 0, tip);
  },
  /** The warm light that lies on what is named (it is in the skin itself: `warm` in indriya-chehra.js), a soft shine round it, and the breath of light where a pointer rests. */
  lights(s, clock) {
    const L = this.shine, v = new THREE.Vector3(), eye = this.eyeAt ??= new THREE.Vector3(), S = s.lights, beat = 0.88 + 0.12 * Math.sin(clock * 2.6), come = (k) => k * (beat + 0.7 * Math.sin(Math.PI * clamp01(k))); this.el.sceneEl.camera.getWorldPosition(eye);
    /* on closed lids, and on a nose that is yellow with pollen, less of it is enough */ const shut = 1 - 0.75 * clamp01(s.face.glad), dusty = 1 - 0.55 * s.pollen; U.warm.value.set(come(S.eyes) * shut, come(S.ears), come(S.nose) * dusty, come(S.mouth)).multiplyScalar(0.28); const side = S.side > 0.5 ? 1 : 0; if (this.body.done) { const h = this.body.inHand(side, 0, 0.12, 0); U.warmHand.value.set(h.x, h.y, h.z, 0.34 * come(S.hand)); U.warmWide.value = 0.62 + 0.9 * (S.arm ?? 0); }
    // The shine is drawn a little before the part, on the line from the eye that looks to the part, so it lies on it from every seat.
    const put = (x, y, z, wide, k, at = this.headAt) => { if (k < 0.01) return; v.set(x, y, z).applyMatrix4(at).applyMatrix4(this.girl.matrixWorld).lerp(eye, 0.07); L.add(v.x, v.y, v.z, wide, wide, '#ffbe4a', 0.3 * come(k)); }; L.begin(); for (const x of [1, -1]) { put(0.96 * x, -0.08, -0.08, 0.46, S.ears); } put(0, -0.26, 0.9, 0.36, S.nose * dusty); put(0, -0.55, 0.8, 0.4, S.mouth); if (this.body.done) { const h = this.body.inHand(side, 0, 0.2, 0); put(h.x, h.y, h.z, 0.6, S.hand, new THREE.Matrix4()); }
    // What belongs to a sense shines from behind as it is named; the scent of the rose drifts to her nose; juice sprinkles from a mango that is touched.
    { const W = (p) => this.set.localToWorld(v.set(...p)).lerp(eye, -0.05), at = { titli: this.titliAt, bird: [s.bird.at[0], s.bird.at[1] + 0.2, s.bird.at[2]], rose: this.cheez.roseAt ?? AT.rose, mango: [AT.bowl[0], AT.bowl[1] + 0.16, AT.bowl[2]], teddy: [s.teddy.at[0], s.teddy.at[1] + 0.38, s.teddy.at[2]] }, wide = { titli: 0.85, bird: 0.9, rose: 0.95, mango: 1.15, teddy: 1.25 }; for (const n of Object.keys(at)) if (s.glows[n] > 0.01) { W(at[n]); L.add(v.x, v.y, v.z, wide[n], wide[n], '#ffd070', 0.62 * s.glows[n]); }
      if (s.scent > 0.01 && this.cheez.roseAt) { const from = this.set.localToWorld(new THREE.Vector3(...this.cheez.roseAt)), to = new THREE.Vector3(0, -0.36, 0.94).applyMatrix4(this.headAt).applyMatrix4(this.girl.matrixWorld); for (let i = 0; i < 16; i += 1) { const k = (clock * 0.75 + some(i, 11)) % 1, a = i * 2.4 + clock * 1.3, r = 0.13 * (1 - k); v.lerpVectors(from, to, k); L.add(v.x + Math.cos(a) * r, v.y + 0.06 * Math.sin(k * Math.PI) + Math.sin(a) * r * 0.5, v.z + 0.1, 0.026, 0.026, i % 3 ? '#ffc94a' : '#ff9ab0', 0.95 * s.scent * Math.sin(Math.PI * k)); } }
      this.touch.of('mango', (q, t) => { for (let i = 0; i < (q ? 12 : 7); i += 1) { const k = t / (0.7 + 0.3 * some(i, 14)); if (k <= 0 || k >= 1) continue; const a = i * 2.4, r = (0.16 + 0.2 * some(i, 12)) * k; W([AT.bowl[0] + Math.cos(a) * r, AT.bowl[1] + 0.24 + 1.5 * (0.2 + 0.14 * some(i, 13)) * k * (1 - k) * 2 - 0.12 * k, AT.bowl[2] + 0.1 + Math.sin(a) * r * 0.5]); v.lerp(eye, 0.05); L.add(v.x, v.y, v.z, 0.034, 0.04, '#ffa51e', 1 - k * k); } }); }
    for (const th of this.touch.things.values()) { let k = 0.2 * th.warm; const l = th.list.at(-1); if (l) k = Math.max(k, 0.36 * Math.max(0, 1 - (this.touch.now - l.at) / 0.5)); if (k > 0.01 && th.here) { v.copy(th.at).lerp(eye, 0.06); L.add(v.x, v.y, v.z, th.r * 2.5, th.r * 2.5, '#ffe9a8', k); } } this.dust(L, clock); this.dew(L, clock); L.end();
  },
  /** Dew on the hedge and the tall bush: small lights on the leaves that wake and go out as they move. */
  dew(L, clock) { for (let i = 0; i < 16; i += 1) { const left = i % 2, x = left ? mix(-4.6, -2.7, some(i, 31)) : mix(2.5, 4.3, some(i, 31)), y = mix(0.55, 1.35, some(i, 32)), k = Math.max(0, Math.sin(clock * (0.7 + 0.6 * some(i, 33)) + i * 1.9)) ** 6, w = 0.028 + 0.022 * some(i, 34); L.add(x, y, -4.28, w, w, '#fff6d0', 0.85 * k); } },
  /** Motes of dust: they drift down inside the one beam of the sun behind her, and are seen nowhere else. */
  dust(L, clock) { const B = this.place.ray; for (let i = 0; i < 24; i += 1) { const k = (some(i, 4) + clock * (0.012 + 0.014 * some(i, 1))) % 1, off = 0.62 * (some(i, 3) - 0.5) + 0.05 * drift(clock * 0.3, i), p = B.at(k, off), w = 0.013 + 0.013 * some(i, 6); L.add(p[0], p[1], p[2] + 0.03 + 0.12 * some(i, 5), w, w, '#ffe3a0', 0.8 * Math.sin(Math.PI * k) * (1 - 2.2 * off * off) * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(clock * 0.9 + i * 2.4)))); } },
  writes(i, t, clock, from) {
    const lens = this.el.sceneEl.renderer?.xr?.isPresenting, base = lens ? WORD_LENS : WORD, /* a long word is a little smaller, so that it never reaches her face */ at = (n) => { const w = this.words.all[n].a.scale.x || 1, two = this.plan.steps[n].word.includes('\n'); const most = (base[3] / 0.96) * (two ? 1.32 : 1.42) / w, own = base[3] * (two ? 1 : 1.22); /* two rows stand clear of the flowers on the rope of the swing */ return [base[0] - (two ? (n ? 0.01 : -0.08) : own > most ? 0.13 : 0), base[1], base[2], Math.min(own, most)]; }, W = this.words, when = (n) => { const step = this.plan.steps[n], v = step.at?.[step.act === 'hello' ? 'five' : step.act === 'all' ? 'these' : 'name']; return typeof v === 'number' ? v : v?.[this.now.lang] ?? v?.en ?? 0; }; W.begin(); const asked = (n) => { const y = this.plan.steps[n].yours; return this.plan.steps[n].game ? y?.[this.now.lang] ?? y?.en ?? Infinity : Infinity; }; if (from && t < 0.5 && from.i !== i && from.t >= when(from.i) && from.t < asked(from.i)) W.say(from.i, when(from.i), from.t, smooth(t / 0.4), at(from.i), clock); const E = this.game.playing ? this.game.yours : Infinity; if (t < E + 0.6) W.say(i, Math.max(0.35, when(i) - 0.08), t, smooth((t - E - 0.1) / 0.45), at(i), clock);
  },
  /** The bird is heard at the same second of step 3 as it always was. */
  song(i, was, t) {
    const step = this.plan.steps[i]; if (step.act === 'ears' && was.i === i && was.t < SONG && t >= SONG && t - was.t < 0.4) { this.hush(); this.sound('sparrow', 0.85); } else if (this.sings && was.i !== i) this.hush();
  },
  sound(name, loud) { if (this.sings && !this.sings.ended) return; const s = this.sings = new Audio(`assets/sfx/${name}.mp3`); s.volume = clamp01(loud * Number(document.querySelector('#voice')?.components?.sound?.data?.volume ?? 1)); s.play().catch(() => {}); },
  hush() { this.sings?.pause(); this.sings = null; },
  remove() { this.gone = true; this.hush(); this.touch.remove(); this.game.remove(); this.cheez.remove(); for (const p of [this.face, this.eyes, this.tongue, this.body, this.hair, this.titli, this.bird, this.words, this.place, this.light]) p.remove(); this.shine.dispose(); this.el.removeObject3D('play'); },
});
void after;
