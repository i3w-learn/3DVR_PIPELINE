/**
 * "Let us measure" as one small film: a corner of a village market in the morning. Every step of math-ukg-measurement, written by tools/build/measurement.js. (paimana: a measure.)
 *
 * A girl and her grandfather, the carpenter, measure what is there, and everything is true: five of her spans fill the table, three of his fill the same table, six of her feet fill the mat, the plank is the
 * ruler's hundred, four apples are as heavy as the melon, four cups fill the jug to its mark.
 *
 *   paimana-natak.js  what happens, word by word     paimana-bazaar.js  the market all round     paimana-cheez.js  table, mat, plank and ruler, bench, counter, prints
 *   paimana-taraazu.js  the balance and the fruit     paimana-paani.js  jug, cups, water     paimana-log.js, -tan.js, -chehra.js, -aankh.js, -baal.js  the two people
 *   paimana-word.js  what is written     paimana-khel.js  the questions     paimana-chhuo.js, -jawab.js  touch     paimana-stuff.js, -karigar.js  small sums, carpentry
 *
 * THE SET MOVES, the child stands still. On a flat screen the camera looks straight ahead and its lens is shifted (`lens`), as a photographer takes a house. In a headset nothing of that is used: there the
 * eyes are the child's own, and the set stands so far off that nothing is nearer than a metre.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { letGo } from './finish-kit.js';
import { Bazaar } from './paimana-bazaar.js';
import { BENCH, COUNTER, Cheez, FEET_BIG, HANDS_BIG, HIS_BIG, MAT, TABLE } from './paimana-cheez.js';
import { CHILD, Log } from './paimana-log.js';
import { Pile, at, lathe } from './paimana-karigar.js';
import { CHUTE, F, Natak, VIEW, X, Y, Z } from './paimana-natak.js';
import { Paani, R, levelOf } from './paimana-paani.js';
import { Taraazu, Waage } from './paimana-taraazu.js';
import { SUN, U, blend, letLeavesGo, mix, quiet, shady, smooth } from './paimana-stuff.js';
import { Jawab, shots } from './paimana-jawab.js';
import { Khel } from './paimana-khel.js';
import { Likha } from './paimana-word.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), WHO = ['minu', 'nana'];
/** In a headset: where the eyes are in the set, [x, z], and how much larger the set is there: so large that a girl of six is as tall as one. The floor of the set is always the floor of the child. */
const WORN = { wide: [3.50, 0.12, 1.25], mez: [-2.9, 0.12, 1.3], chatai: [0.05, 0.07, 1.2], bench: [0.10, -2.14, 1.35], taul: [3.80, -0.14, 1.45], jug: [4.34, -0.18, 1.5] };
/** In a headset the word and its Hindi stand over the heads, so far off (metres) and at these slopes from the eyes. */
const SKY = { far: 1.75, left: -0.23, word: 0.474, hindi: 0.334, tall: 0.096 };
/** Where the middle of what the sun must draw sharp is, and how far round it. */
const ROOM = { wide: [3.5, 0.75, -1.4, 1.5], mez: [-2.85, 0.55, -1.15, 1.0], chatai: [0.15, 0.8, -1.95, 1.3], bench: [0.05, 0.8, -3.75, 1.15], taul: [3.8, 0.85, -1.5, 1.1], jug: [4.3, 0.8, -1.5, 1.05] };

AFRAME.registerComponent('paimana', {
  schema: { plan: { type: 'string', default: '' } },
  init() {
    this.plan = JSON.parse(this.data.plan); this.eyeY = this.plan.eye; let from = 5; this.starts = this.plan.steps.map((s) => { const a = from; from += s.length; return a; }); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set);
    this.place = new Bazaar(set); this.things = new Cheez(set, this.place.stuff); this.scales = new Taraazu(set); this.scales.stands(COUNTER.balance, COUNTER.top, COUNTER.z); this.swing = new Waage(); this.water = new Paani(set); this.log = new Log(set); this.log.all.minu.hands = HANDS_BIG; this.log.all.minu.feet = FEET_BIG; this.log.all.nana.hands = HIS_BIG; this.natak = new Natak(this.plan, this.log.all); this.natak.spot = (p) => this.scales.inPan(1, p); this.words = new Likha(set, this.plan.words); this.small(); this.game = new Khel({ el: this.el, set }); this.answers = new Jawab(this); this.touch = this.answers.touch;
    this.el.setObject3D('play', root);
  },
  /** The chute of bamboo, the carpenter's stool. */
  small() {
    const P = new Pile({ wood: 0.5 }), long = Math.hypot(CHUTE.high[0] - CHUTE.low[0], CHUTE.high[1] - CHUTE.low[1]), c = this.chute = new THREE.Group(); const g = new THREE.CylinderGeometry(0.052, 0.052, long + 0.05, 20, 1, true, -Math.PI * 0.36, Math.PI * 0.72); const inner = new THREE.CylinderGeometry(0.0475, 0.0475, long + 0.05, 20, 1, true, -Math.PI * 0.36, Math.PI * 0.72); for (const q of [g, inner]) { q.rotateZ(-Math.PI / 2); q.rotateX(Math.PI / 2); q.translate(long / 2, 0.052, 0); } { const n = inner.attributes.normal; for (let i = 0; i < n.count; i += 1) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); const ix = inner.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } P.add('paint', g, null, '#c9a04c'); P.add('paint', inner, null, '#e8ca82'); P.build(c, this.place.stuff); this.set.add(c); c.visible = false;
    const S = new Pile({ wood: 0.5 }), s = this.stool = new THREE.Group(); S.add('wood', lathe([[0.001, 0.215], [0.16, 0.215], [0.168, 0.224], [0.168, 0.240], [0.16, 0.250], [0.001, 0.252]], 26), null, '#a5683a', { along: 'x' }); for (let i = 0; i < 4; i += 1) { const a = 0.785 + i * 1.571; S.add('wood', lathe([[0.014, 0], [0.019, 0.03], [0.015, 0.10], [0.020, 0.22]], 10), at(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12), '#8a5230', { along: 'y' }); } S.add('wood', new THREE.BoxGeometry(0.44, 0.022, 0.20), at(0, 0.492, 0.235), '#d8a262', { along: 'x' }); S.build(s, this.place.stuff); this.set.add(s); s.visible = false;
  },
  getReady(how) { return getReady(this, how, () => this.log.here && this.log.pictures && this.place.done && this.words.done && (this.game?.ready ?? true)); },
  remove() {
    this.gone = true; this.lens(null); for (const o of [this.answers, this.game, this.log, this.words, this.things, this.scales, this.water, this.place]) o?.remove(); this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) m.dispose(); }); letLeavesGo(); letGo(); this.el.removeObject3D('play');
  },
  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** Seconds that run on over the steps, for breath, wind and water. */
  runs(i, t, dt) { const own = this.starts[i] + t; if (this.ran && this.ran.i !== i) this.carry = this.ran.at + dt - own; const a = own + (this.carry ?? 0); this.ran = { i, at: a }; return a; },
  /** The lens of the flat picture: a metre one metre away is as wide in every window; `line`: where the horizon lies in a picture 1280 wide, told from the caption bar. Nothing: as it was. */
  lens(line) {
    const cam = this.el.sceneEl.camera; if (!cam) return; if (line === null) { if (this.was) { cam.fov = this.was.fov; cam.view = this.was.view; cam.updateProjectionMatrix(); this.was = null; } return; } this.was ??= { fov: cam.fov, view: cam.view }; const w = window.innerWidth, h = window.innerHeight, k = w / 1280, fov = (Math.atan(h / 2 / (F * k)) * 360) / Math.PI, bar = h - 140, a = bar + (line - 580) * k, off = (h / 2 - a) / h, key = `${fov.toFixed(4)} ${off.toFixed(5)}`; if (this.lensKey === key && cam.view && Math.abs(cam.fov - fov) < 1e-3) return; this.lensKey = key; cam.fov = fov; cam.view = { enabled: true, fullWidth: 1, fullHeight: 1, offsetX: 0, offsetY: off, width: 1, height: 1 }; cam.updateProjectionMatrix();
  },
  /** The first pictures are drawn in the dark: in them all there is all round is drawn too, so that nothing is left to do when a child turns its head for the first time. */
  warm() {
    const inHeadset = !!this.el.sceneEl.renderer?.xr?.isPresenting; if (this.warmFor !== inHeadset && this.game.photos) { this.warmFor = inHeadset; this.warmLeft = 3; this.loose ??= []; this.root.traverse((o) => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; this.loose.push(o); } }); return; }
    if (this.loose?.length && --this.warmLeft <= 0) { for (const o of this.loose) o.frustumCulled = true; this.loose = []; }
  },
  /** The sun goes with the place, and so does the room its shadows are drawn in. */
  lights(part) {
    const sun = document.querySelector('#sun')?.getObject3D('light'); if (!sun?.shadow) return; const [x, y, z, far] = ROOM[part], c = this.set.localToWorld(V(x, y, z)), r = far * this.set.scale.x; sun.position.copy(c).addScaledVector(SUN, 6); sun.target.position.copy(c); if (!sun.target.parent) this.el.sceneEl.object3D.add(sun.target); sun.target.updateMatrixWorld(); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.006; const cam = sun.shadow.camera; if (cam.right !== r) { cam.left = cam.bottom = -r; cam.right = cam.top = r; cam.near = 0.5; cam.far = 14; cam.updateProjectionMatrix(); }
  },
  /** A short half-dark when the view goes to another place, in the pause between two words. */
  veil(i, t) {
    const n = this.plan.steps.length, L = this.plan.steps[i].length, N = this.natak, mid = this.plan.steps[i].act === 'ruler' ? N.change(i) : null, k = (this.worn ? 1 : 0.38) * Math.max(i > 0 && N.cuts(i - 1, i) ? 1 - smooth((t - (this.worn ? 0.10 : 0.03)) / 0.22) : 0, i < n - 1 && N.cuts(i, i + 1) ? smooth((t - L + 0.20) / 0.17) : 0, mid !== null ? smooth((t - mid + 0.19) / 0.16) * (1 - smooth((t - mid - 0.04) / 0.20)) : 0);
    if (k > 0 && !this.lid) { this.lid = quiet(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(0.05, 0.035, 0.02, k); }', transparent: true, depthTest: false, depthWrite: false }))); this.lid.frustumCulled = false; this.lid.renderOrder = 99; this.root.add(this.lid); } if (this.lid) { this.lid.visible = k > 0.002; this.lid.material.uniforms.k.value = k; }
  },

  tick(time, delta) {
    const n = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = n - 1, t = stepSeconds(), dt = Math.min(0.1, Math.max(0, delta ?? 16) / 1000), clock = this.runs(i, t, dt), { set, natak: N, log } = this, s = this.plan.steps[i], worn = this.worn = !!this.el.sceneEl.renderer?.xr?.isPresenting || !!this.asIfWorn;
    if (this.now && (this.now.i !== i || t < this.now.t - 0.4)) { if (this.now.i !== i) this.last = this.now; else this.last = null; N.fresh(); this.answers.fresh(); } this.now = { i, t }; N.lang = this.spoken(); U.beat.value = clock; this.water.tick(clock); this.game?.see(n, s, t, N.lang);
    if (!this.game.photos && log.here && log.pictures && this.place.done && this.el.sceneEl.renderer) { for (const w of WHO) log.all[w].weigh(false, false, false); this.game.take(this.el.sceneEl.renderer, this.el.sceneEl.object3D, shots(this), set.scale.x); }
    this.warm();
    /* where the set stands */ const part = N.part(i, t), v = VIEW[part], eye = this.look ?? (worn ? [WORN[part][0], this.eyeY / WORN[part][2], WORN[part][1], WORN[part][2]] : [v.x, v.eye, v.z, 1]), big = eye[3] ?? 1, turn = this.turned ?? 0, C = Math.cos(turn), S = Math.sin(turn); set.scale.setScalar(big); set.rotation.y = turn; set.position.set(-(eye[0] * C + eye[2] * S) * big, this.eyeY - eye[1] * big, -(-eye[0] * S + eye[2] * C) * big); set.updateMatrixWorld(true); if (worn) { if (this.was) this.lens(null); } else this.lens(this.line ?? v.line); this.lights(part); this.veil(i, t); [CHILD[0], CHILD[1], CHILD[2]] = [eye[0], eye[1], eye[2]];

    /* the moment; over its first instants what the step before was still doing, if the place is the same */ const q = N.scene(i, t), b = t < 0.45 && this.last && !N.cuts(this.last.i, i) && Math.abs(this.last.i - i) === 1 ? this.last : null, was = b ? N.scene(b.i, b.t) : null; this.q = q; this.answers.lay(q, t);
    for (const w of WHO) { const p = log.all[w]; p.shown(!!q[w]); if (!q[w] || !p.done) continue; let m = log.numbers(w, q[w]); if (was?.[w]) m = blend(log.numbers(w, was[w]), m, smooth(t / 0.45)); if (this.setFeel) m.feel = { ...this.setFeel }; log.wear(w, m, clock); p.weigh(worn || part === 'wide', worn || part === 'wide', part === 'wide'); }
    this.stool.visible = !!q.nana?.stool; if (this.stool.visible) { this.stool.position.set(q.nana.stand[0], q.nana.stand[1], q.nana.stand[2]); this.stool.rotation.y = q.nana.stand[3]; }
    /* things */ this.things.prints.show(q.prints); this.things.lay(q.plank.where, q.plank); if (q.plank.away) this.things.plank.visible = this.things.ruler.visible = this.things.wedges.visible = false; else this.things.plank.visible = true; this.scales.group.visible = part !== 'jug'; this.water.group.visible = part === 'jug' || part === 'wide'; if (q.load) { const W = this.swing.at(t, q.load.f, q.load.push, `${i} ${q.load.key}`); this.scales.pose(W.th + (q.tip ?? 0), W.p); } this.fruit(q); this.chute.visible = q.chute > 0.02; if (q.chuteAt && this.chute.visible) { this.chute.position.set(...q.chuteAt.low); this.chute.rotation.z = Math.atan2(q.chuteAt.along[1], q.chuteAt.along[0]); }
    this.water.fill(q.jug.cups, q.jug.stir, q.jug.lit); const lips = q.cups.map((c, k) => this.water.cup(k, c ?? { at: null })); [0, 1].forEach((j) => { const o = q.jets[j]; if (!o) { this.water.jet(j); return; } const d = q.cups[o.k].way, l = lips[o.k]; this.water.jet(j, { from: l, to: [COUNTER.jug + d * 0.004 + (j ? 0.012 : -0.012), COUNTER.top + levelOf(q.jug.cups), l[2]], head: o.head, tail: o.tail }); }); void R;
    /* what is written stands in the room: the word upper left, the numbers on one line under what is counted */ const put = (px, py, d, tall, more) => ({ at: [X(part, px, d), Y(part, py, d), Z(part, d)], tall: (tall * d) / F, ...more }), list = [], D = part === 'wide' ? 2.6 : part === 'chatai' ? 1.7 : 1.25, key = s.word, up = s.act === 'ruler' ? 1 : smooth((t - 0.05) / 0.3); const far = SKY.far / big, air = (x, y, d) => [eye[0] + x * d, eye[1] + y * d, eye[2] - d]; /* in a headset the question takes the word's place for so long */ const room = worn && s.rounds ? 1 - smooth((t - s.long + 0.30) / 0.35) : 1; if (worn) list.push({ key: `w${key}`, k: up * room, at: air(SKY.left, SKY.word, far), tall: SKY.tall * far }, { key: `v${key}`, k: up * room, at: air(SKY.left, SKY.hindi, far), tall: SKY.tall * 0.92 * far }); else list.push({ key: `w${key}`, most: ((part === 'wide' ? 262 : 300) * D) / F, k: up, ...put(64, 92, D, 52) }, { key: `v${key}`, k: up, ...put(66, 178, D, 48) }); const quietly = 1 - smooth((t - s.long + 0.35) / 0.35) * (s.rounds ? 1 : 0); for (const o of q.numbers) list.push({ key: `n${o.n}`, k: o.k * quietly, middle: true, ...(worn ? { at: o.stand, tall: (o.tall / 54) * (part === 'chatai' ? 0.145 : part === 'mez' ? 0.080 : 0.105) } : put(o.px, o.py, D * 0.9, o.tall)) }); this.words.say(list); this.game.show(t, dt, part, worn ? { air, d: 1.3 / big } : null); this.answers.shine(q); this.answers.tick(dt);
  },
  fruit(q) {
    const B = this.scales, put = Taraazu.put, inPan = (o, rest) => (o.pan !== undefined ? { ...o, at: B.inPan(o.pan, o.spot ?? rest).map((v, n) => v + (n === 1 ? o.up ?? 0 : 0)) } : o), lean = (o, a) => { if (o.pan !== undefined) a[2] += B.pans[o.pan].rotation.z; return a; };
    { const o = q.melon && inPan(q.melon, MELONREST); put(B.melon, o?.at, o && lean(o, [...o.turn])); } q.apples.forEach((a, n) => { const o = a && inPan(a); put(B.apples[n], o?.at, o && lean(o, [...o.turn])); }); { const o = q.feather && inPan(q.feather, FEATHERREST); put(B.feather, o?.at, o && lean(o, [...o.turn])); }
  },
});
import { inMelon as MELONREST, onDish as FEATHERREST } from './paimana-taraazu.js';
void mix; void shady; void BENCH; void MAT; void TABLE;
