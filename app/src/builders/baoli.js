/**
 * "Simple sentences": a line of words in stone that comes true. Every step of eng-ukg-simple-sentences, written by tools/build/sentences.js. (baoli: a step well.)
 *
 * Everything is a sum of the step's own second (lesson-seconds.js), so Back, Next and Pause are always right. Place and view never move; who acts in a step is
 * there, near and large, and from step to step all change at once under a soft veil of light.
 *
 *   baoli-acts.js    who does what, word by word     baoli-akshar.js  the letters, the gold capital and the red stop     baoli-ghar.js  the step well
 *   baoli-aasman.js  sky, sun and light of the day     baoli-janwar.js  cat, parakeet, camel (-body skin and fur, -pankh feathers, -rig joints, -chaal how they go)
 *   baoli-rang.js    marigolds, bougainvillea, pots, kite, parasol and hand fan     baoli-khel.js  the small question after each sentence
 *   baoli-tan.js     the children (-chehra face, -aankh eyes, -baal hair, -haath hands, -qadam steps)     baoli-touch.js  what can be touched
 *
 * THE CHILD ENDS THE SENTENCE: after the second reading the red stone lies on the low wall. A touch sends it up to its place, and the sentence comes true once more.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { letGo } from './finish-kit.js';
import { Touch } from './baoli-touch.js';
import { iris } from './baoli-aankh.js';
import { Aasman } from './baoli-aasman.js';
import { Acts, SIZE, TALL } from './baoli-acts.js';
import { LINE, Print } from './baoli-akshar.js';
import { strands } from './baoli-baal.js';
import { letBodiesGo } from './baoli-body.js';
import { Ghar, PLACE } from './baoli-ghar.js';
import { HAATH } from './baoli-haath.js';
import { Janwar } from './baoli-janwar.js';
import { BaoliKhel } from './baoli-khel.js';
import { POTS, Rang } from './baoli-rang.js';
import { HANDS, Vyakti } from './baoli-tan.js';
import { U, V, allHere, blend, clamp, clamp01, hold, letPicturesGo, letSpotsGo, mix, picture, quiet, rgb, shape, smooth } from './baoli-stuff.js';

const PETS = ['billi', 'tota', 'oont'], KIDS = ['rani', 'gopi', 'bittu'], BALLS = { billi: 0.24, tota: 0.18, oont: 0.34, rani: 0.20, gopi: 0.20, bittu: 0.20, stone: 0.17, ball: 0.17, brass: 0.34, clay: 0.34, pani: 0.55, word0: 0.3, word1: 0.3, word2: 0.3, word3: 0.3 };
/** Where the stone waits for the child, and how large the two stand alone in step 3. */
const WAIT = [0.52, PLACE.wall, PLACE.wallZ + 0.02], BIG = 0.53, STONE = 0.155;

AFRAME.registerComponent('baoli', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); const root = this.root = new THREE.Group(), map = picture('baoli_stone.webp', { repeat: true });
    this.ghar = new Ghar(root); this.rang = new Rang(root); this.sky = new Aasman(root); this.print = new Print(root, this.plan.lines, map); this.acts = new Acts(this.plan); this.shared = { iris: iris(), hairs: strands(), sun: V(-0.5, 0.44, 0.7).normalize() };
    this.A = Object.fromEntries(PETS.map((n) => [n, new Janwar(root, n)])); for (const n of PETS) this.A[n].size = SIZE[n]; this.P = Object.fromEntries(KIDS.map((n) => [n, new Vyakti(root, n, this.shared)])); for (const n of KIDS) this.P[n].group.scale.setScalar(TALL[n]);
    this.capital = Print.alone('T', BIG, map); this.capital.position.x = 0; this.single = new THREE.Group(); this.single.add(this.capital); this.capital.position.x = -this.capital.userData.wide / 2; root.add(this.single); this.stone = this.print.stop.clone(); root.add(this.stone); this.ball = ballOf(); root.add(this.ball);
    this.touch = new Touch(this.el); this.game = new BaoliKhel({ el: this.el, root }); this.spots = {}; for (const n of Object.keys(BALLS)) this.touch.add(n, BALLS[n], (out) => { const p = this.spots[n]; return p ? out.copy(p) : false; }); this.el.setObject3D('play', root);
  },
  /** All that is heavy happens in the dark before step 1 (get-ready.js). */
  getReady(how) { this.dark = true; Promise.all([...Object.values(this.A), ...Object.values(this.P)].map((a) => a.ready)).catch((e) => console.error('[baoli]', e)).finally(() => { this.here = true; }); return getReady(this, how, () => this.here && (this.rounds ?? 0) >= PETS.length + KIDS.length + 1 && allHere() && this.game.pics.userData.ready !== false && KIDS.every((n) => this.P[n].map.userData.ready && this.P[n].face.map.userData.ready && this.P[n].face.relief.userData.ready)).finally(() => { this.dark = false; }); },
  remove() {
    this.gone = true; for (const o of [this.touch, this.game, this.sky, this.print, ...Object.values(this.A), ...Object.values(this.P)]) o.remove?.(); this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose?.(); m.dispose(); } }); this.shared.iris.dispose?.(); this.shared.hairs.dispose?.(); letBodiesGo(); letPicturesGo(); letSpotsGo(); letGo(); this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** A veil round the child's eyes, `k` thick: on a screen of soft gold, in the glasses a blink. */
  veiled(k, worn) {
    if (k < 0.01) { if (this.night) this.night.visible = false; return; } if (!this.night) { this.night = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); this.night.renderOrder = 999; this.night.frustumCulled = false; this.root.add(this.night); }
    this.night.visible = true; this.night.material.color.set(worn ? '#1a120c' : '#e0b27a'); this.night.material.opacity = k; this.root.worldToLocal(this.el.sceneEl.camera.getWorldPosition(this.night.position));
  },
  /** Tails, wind and water go by a clock that runs on from step to step: nothing that swings jumps. */
  runs(i, t, dt) { const own = this.starts[i] + t; if (this.ran && this.ran.i !== i) this.carry = this.ran.at + dt - own; const at = own + (this.carry ?? 0); this.ran = { i, at }; return at; },

  tick(time, delta) {
    const number = clamp(stepNumber(), 1, this.plan.steps.length), i = number - 1, t = stepSeconds(), dt = Math.min(0.1, Math.max(0, delta ?? 16) / 1000), clock = this.runs(i, t, dt), { acts, touch, plan } = this, first = this.dark && t === 0;
    if (this.now && this.now.i !== i) { touch.fresh(); delete acts.put[i]; } else if (this.now && t < this.now.t - 0.4) delete acts.put[i]; this.now = { i, t }; acts.lang = this.spoken(); const worn = !!this.el.sceneEl.renderer?.xr?.isPresenting || !!this.asIfWorn, eye = [0, 1.26, 0.22];
    const list = (n) => { const l = []; touch.of(n, (q, w) => l.push([q, w])); return l; }; if (acts.waits(i, t) && list('stone').some(([, w]) => w < 0.5)) acts.put[i] = t;
    const quiz = plan.steps[i].game ? acts.times(i).quiz : 1e6; this.game.see(number, plan.steps[i], t, quiz, acts.lang); acts.win = this.game.playing && t > quiz ? this.game.right : Infinity; 
    const s = acts.scene(i, t, this.A), rock = {}; for (const n of ['brass', 'clay']) for (const [again, w] of list(n)) rock[n] = (rock[n] ?? 0) + (again ? -1.5 : 1) * Math.sin(w * 9) * Math.exp(-w * 1.5); let wet = [99, 0]; for (const [again, w] of list('pani')) if (w < wet[0]) wet = [w, again]; this.ghar.ripple(wet[1] ? -1.1 : 0.6, wet[1] ? -4.4 : -5.0, wet[0]); this.rang.tick(clock, { shade: s.shade, rock, all: first }); let k = 1 - smooth((t - (worn ? 0.04 : 0.02)) / (worn ? 0.24 : 0.30)); if (first) k = 0; this.veiled(k * (worn ? 1 : 0.55), worn); this.ghar.tick(clock, this.el.sceneEl.camera.getWorldDirection(this.ahead ??= V()), first); this.sky.show(...s.hour, this.el.sceneEl.object3D, { disc: s.disc, rise: s.rise });

    for (const n of PETS) { const a = this.A[n]; if (!a.built) continue; let p = s.pets[n]; a.space.visible = !!p; if (!p) { if (!first) continue; p = a.STAND; } p = this.answers(n, p, list(n)); p.spot ??= p.look === 'stone' ? null : eye; a.glow(0.6 * touch.warm(n)); a.show(p, { clock, far: first || number !== 9 ? 0 : 2 }); a.body.group.updateMatrixWorld(true); }
    for (const n of KIDS) { const p = this.P[n], h = s.people[n]; p.shown(!!h || first); if (h && p.done) this.child(n, h, clock, list(n), eye, Object.keys(s.people).length); else if (first && p.done) { p.detail('near'); p.pose({}); } }

    { /* the hand fan goes with the hand that holds it */ const g = s.people.gopi, p = this.P.gopi; this.rang.fan.visible = (!!g?.fan || g?.fan === 0) && p.done; if (this.rang.fan.visible) { const at = p.toRoom(p.grip(0)), w = Math.sin(clock * 9.5 - 0.5) * g.fan; this.rang.fan.position.set(...at); this.rang.fan.scale.setScalar(1.25); this.rang.fan.rotation.set(-0.12 + 0.30 * w, g.at[3] - 0.30, mix(0.5, -0.10, g.fan)); } }
    /* the print, the stone, the two that stand alone, the ball */
    const line = s.print, L = this.print.lines[line.line]; line.words.forEach((w, q) => { for (const [again, a] of list(`word${q}`)) { w.lit = Math.max(w.lit ?? 0, 0.85 * hold(a, 0.06, again ? 1.1 : 0.7, 0.4)); w.hop = Math.max(w.hop ?? 0, Math.abs(Math.sin(Math.PI * clamp01(a / (again ? 0.7 : 0.38)) * (again ? 2 : 1)))); } }); if (line.beam) { const { word, k: q } = line.beam; const [a] = this.print.span(line.line, Math.max(0, word)), b = word < 0 ? L.wide - 0.1 : this.print.span(line.line, word)[1]; line.beam = { x0: a, x1: b, k: q }; }
    const st = line.stop, waits = st?.wait !== undefined ? st : null; if (waits) line.stop = null; this.print.show(line); this.place(this.stone, waits, L, s.alone?.stone); for (const [again, a] of list('stone')) { this.stone.position.y += (again ? 0.20 : 0.11) * Math.abs(Math.sin(Math.PI * clamp01(a / 0.7) * (again ? 1 : 2))); this.stone.rotation.z += again ? smooth(a / 0.7) * Math.PI * 2 : 0; } this.stone.visible = !!waits || s.alone?.stone.k > 0.02 || first; const one = s.alone?.cap; this.single.visible = !!one || first;
    if (one) { const from = V(L.group.position.x + 0.30, LINE.y, LINE.z + 0.1), to = V(...one.at), q = one.k; this.single.position.lerpVectors(from, to, q); this.single.position.y += 0.1 * Math.sin(Math.PI * q); this.single.scale.setScalar(mix(LINE.size / BIG, 1, q) * (1 + 0.05 * one.ring)); this.single.rotation.z = 0.05 * one.ring; this.single.visible = q > 0.001; this.capital.material.userData.u.lit.value = 0.35 * Math.abs(one.ring); this.single.rotation.y = 0.16 * q; }
    this.ball.visible = !!s.ball || first; if (s.ball) { const b = s.ball; for (const [again, a] of list('ball')) { b.spin += (again ? -1 : 1) * 1.4 * smooth(a / 0.9); b.at = [b.at[0], b.at[1] + 0.06 * Math.abs(Math.sin(a * 7)) * Math.exp(-a * 2), b.at[2]]; } this.ball.position.set(...b.at); this.ball.rotation.set(0.5, 0.3, -b.spin * 2.2); this.ball.scale.set(1 + 0.12 * (b.flat ?? 0), 1 - 0.2 * (b.flat ?? 0), 1 + 0.12 * (b.flat ?? 0)); }

    const { spots } = this; for (const n of PETS) { const a = this.A[n]; spots[n] = s.pets[n] && a.built ? a.body.joint.head.getWorldPosition(V()).lerp(a.body.joint.chest.getWorldPosition(V()), 0.4) : null; } for (const n of KIDS) { const p = this.P[n]; spots[n] = s.people[n] && p.done ? this.root.localToWorld(V(...p.toRoom(V().setFromMatrixPosition(p.headTo)))) : null; } spots.stone = (waits && waits.wait > 0.5) || s.alone ? this.stone.getWorldPosition(V()) : null; spots.ball = s.ball ? this.ball.getWorldPosition(V()) : null; for (const n of ['brass', 'clay']) spots[n] = this.root.localToWorld(V(POTS[n][0], PLACE.floor + 0.34, POTS[n][1])); spots.pani = this.root.localToWorld(V(0.5, PLACE.water, -5.2)); for (let q = 0; q < 4; q += 1) { const w = L?.parts[q], up = line.words[q]?.up ?? 0; spots[`word${q}`] = w && up > 0.6 ? this.root.localToWorld(V(L.group.position.x + w.x + w.wide / 2, LINE.y + 0.28, LINE.z)) : null; } touch.tick(dt);
    this.game.show(t, dt);
    this.ghar.group.visible = true; if (!first) { /* who stands outside what the child sees is not drawn */ const turn = Math.atan2(this.ahead.x, -this.ahead.z), out = (x, z, wide) => { let d = Math.atan2(x, 0.3 - z) - turn; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); return d > wide; }; for (const n of PETS) { const p = s.pets[n]; if (p && out(p.x, p.z, n === 'oont' ? 1.5 : 1.2)) this.A[n].space.visible = false; } for (const n of KIDS) { const h = s.people[n]; if (h && out(h.at[0], h.at[2], 1.2)) this.P[n].shown(false); } }
    if (first) { /* in the dark everything is drawn once, one part in each picture, so that no single picture is heavy */ this.root.traverse((q) => { if (q !== this.root && q !== this.night) q.visible = true; }); const parts = [this.ghar.group, ...KIDS.map((n) => this.P[n].group), ...PETS.map((n) => this.A[n].space)], turn = this.here ? (this.rounds = (this.rounds ?? -1) + 1) % parts.length : 0; parts.forEach((q, k) => { q.visible = k === turn; }); for (const n of KIDS) this.P[n].light = undefined; for (const n of PETS) this.A[n].level = undefined; }
  },
  /** The red stone away from its line: on its way down to the wall, lying there, or going back; or alone and big. */
  place(g, w, L, big) {
    if (!w && !big) return; const r0 = this.print.stopR; if (big) { const from = V(L.stop[0], LINE.y + L.stop[1], LINE.z + 0.1), q = big.k, r = mix(r0, STONE, q); g.position.lerpVectors(from, V(big.at[0], big.at[1] + r, big.at[2]), q); g.position.y += 0.25 * Math.sin(Math.PI * q) + big.hop; g.scale.set(r, r, r); g.rotation.z = big.roll; return; }
    const from = V(L.stop[0], LINE.y + L.stop[1], LINE.z + L.stop[2]), k = w.wait, r = r0 * mix(1, 1.25, k); g.position.lerpVectors(from, V(w.x ?? WAIT[0], WAIT[1] + r, WAIT[2]), k); g.position.y += w.bow * 0.6 + w.hop; g.scale.set(r, r * (1 - 0.2 * w.flat), r); g.rotation.z = -w.roll;
  },

  /** What a touch adds to an animal: first it leans in to the child and shuts its eyes, then it gives a start of joy. */
  answers(n, p, l) { for (const [again, s] of l) { const q = hold(s, 0.14, again ? 0.9 : 1.9, 0.5); p = { ...p, eyes: { ...p.eyes } }; p.smile = mix(p.smile, 1, q); if (!again) { p.head = [p.head[0], p.head[1] - 0.08 * q, p.head[2] + 0.28 * q]; p.eyes.happy = 1; p.eyes.lid = Math.max(p.eyes.lid, 0.96 * hold(s - 0.05, 0.16, 1.5, 0.4)); if (n === 'tota') { p.span = Math.max(p.span ?? 0, 0.3 * q); p.beat = 0.3 * Math.sin(s * 9); } } else { p.y += 0.10 * Math.sin(Math.PI * clamp01(s / 0.45)) * (n === 'oont' ? 0 : 1); p.jaw = Math.max(p.jaw, 0.8 * hold(s, 0.1, 0.4, 0.2)); p.head = [p.head[0], p.head[1] - 0.18 * q, p.head[2]]; if (n === 'tota') { p.span = Math.max(p.span ?? 0, 0.9 * q); p.beat = 0.8 * Math.sin(s * 15); } } } return p; },

  /** One of the children for this moment: how they stand, where they look, what both hands do. */
  child(n, s, clock, l, eye, many) {
    const p = this.P[n], [x, y, z, yaw] = s.at, own = { gopi: 0, rani: 1.7, bittu: 3.1 }[n], breath = Math.sin(clock * 1.5 + own), run = s.pose === 'run'; let { laugh } = s, wave = 0, joy = 0; for (const [q, w] of l) { if (q) laugh = Math.max(laugh, hold(w, 0.15, 1.4, 0.5)); else { wave = Math.max(wave, hold(w, 0.18, 1.7, 0.5)); joy = Math.max(joy, hold(w, 0.18, 1.9, 0.5)); } } const jumps = l.reduce((m, [q, w]) => (q ? Math.max(m, 0.09 * Math.abs(Math.sin(Math.PI * clamp01(w / 0.9) * 2))) : m), 0), won = this.acts.win < Infinity && many < 3 ? this.now.t - this.acts.win : -1, glee = won > 0.1 ? hold(won - 0.1, 0.2, 1.9, 0.5) : 0; laugh = Math.max(laugh, glee);
    p.stands(x, y + jumps * (run ? 0 : 1) + (run ? 0 : 0.10 * glee * Math.abs(Math.sin(won * 6.2))), z, yaw); const lean_ = many > 2 && !this.dark; if (p.light !== (lean_ ? this.now.i : -1)) { p.light = lean_ ? this.now.i : -1; p.net = ''; p.detail('near'); if (lean_) { p.hair.detail('far'); p.eyes.detail('far'); } } /* three in the picture: lighter clothes, hair and eyes */ const h = p.info, look = blend(s.look ?? eye, eye, joy), to = p.toOwn(look), top = h.headAt[1], aw = clamp(Math.atan2(to[0], Math.max(0.05, to[2] - 0.05)), -1.5, 1.5), up = Math.atan2(to[1] - top, Math.hypot(to[0], to[2])), hYaw = clamp(aw * 0.66, -0.75, 0.75), hUp = clamp(up * 0.62, -0.50, 0.32), shake = laugh * Math.sin(clock * 15 + own), lean = s.lean + 0.010 * breath - 0.03 * laugh;
    const head = { yaw: hYaw * 0.8, pitch: -hUp + s.bow - lean * 0.62 + 0.012 * shake, roll: 0.03 * Math.sin(clock * 0.6 + own) + 0.05 * laugh };
    if (run) { const g = running(p, s.far / TALL[n], s.amount ?? 1), see = clamp(Math.sin(Math.atan2(to[0], to[2])) * 0.95, -0.85, 0.85); p.pose({ ...g, head: { yaw: see, pitch: -0.06 - 0.03 * Math.sin(g.beat * 2), roll: 0 }, arms: null }); for (const q of [0, 1]) p.reach(q, this.between({ hand: HANDS.soft, lift: 0, ...p.hang(q, undefined, 0.05) }, g.hands[q], s.amount ?? 1)); }
    else {
      p.pose({ hips: { at: [0.010 * Math.sin(clock * 0.7 + own), h.hip - (s.crouch ?? 0) - 0.02 * lean - 0.006 * (1 + Math.sin(clock * 1.9 + own)) * laugh, -0.10 * lean], pitch: lean * 0.34, roll: 0.02 * Math.sin(clock * 0.7 + own) }, back: { yaw: s.turn + 0.11 * aw, pitch: lean * 0.66 }, head, arms: null });
      void 0; for (const q of [0, 1]) { let arm = p.hang(q, undefined, 0.05); arm.hand ??= HANDS.soft; arm.lift ??= 0; for (const o of s.hands[q]) { const k = smooth(clamp01(o.k ?? 1)); if (k > 0.002) arm = this.between(arm, this.does(p, q, o, clock), k); } if (s.holds && s.holds.k > 0.002) arm = this.between(arm, this.holds(p, q, s.holds.ball), smooth(s.holds.k)); if (glee > 0 && !s.fan) arm = this.between(arm, HAATH.clap(p, q, clock), smooth(glee)); if (wave > 0 && q === (s.hands[1].some((o) => (o.k ?? 1) > 0.3) ? 0 : 1)) arm = this.between(arm, HAATH.wave(p, q, clock, { wide: 0.42, high: 0.34 }), smooth(wave)); p.reach(q, arm); }
    }
    laugh = laugh < 0.2 ? 0 : smooth((laugh - 0.2) / 0.2) * Math.max(0.62, laugh); /* a mouth is shut or it laughs: nothing half */
    const w = (clock + own * 1.3) % 3.7, blink = w < 0.16 ? Math.sin((w / 0.16) * Math.PI) : 0, e = clamp(aw - hYaw * 0.8, -0.42, 0.42), v = clamp(up - hUp, -0.26, 0.26), gl = Math.max(0, laugh - 0.45) * 0.6; p.feel({ smile: 1.42 * s.smile * (1 - 0.30 * laugh), laugh, glad: gl, shut: blink * (1 - gl), browUp: 0.35 * laugh + 0.6 * s.brow, oh: 0.55 * (s.puff ?? 0), puff: 0.9 * (s.puff ?? 0) }, [[e, v], [e, v]]);
  },
  /** What one hand does, in the child's own space. */
  does(p, i, o, clock) {
    if (o.wave) return HAATH.wave(p, i, clock, { wide: 0.42, high: 0.34 }); if (o.fn === 'heart') return HAATH.heart(p, i); if (o.fn === 'point') { const a = HAATH.show(p, i, p.toOwn(o.to), 0.90); return { ...a, hand: HANDS.point, palm: [-(i ? -1 : 1) * 0.55, -0.7, 0.1] }; }
    if (o.fn === 'brow') return HAATH.touch(p, i, [(i ? -1 : 1) * (0.30 + 0.22 * Math.sin(clock * 3.2)), 0.52, 0.94], [-(i ? -1 : 1) * 0.85, 0.35, -0.2], [0, -0.1, -1], HANDS.flat, 0.66);
    const g = i ? -1 : 1, { arms, up, fore } = p.info, S = arms[i].shoulder, R = up + fore;
    /* the hand fan beside the cheek, its leaf towards the face; `much` 0: it is held still, low */ if (o.fn === 'fan') { const m = o.much ?? 1, w = Math.sin(clock * 9.5) * m; return { at: [S[0] + g * mix(0.20, 0.46, m) * R, S[1] + mix(-0.42, -0.10, m) * R + 0.02 * R * w, S[2] + mix(0.42, 0.50, m) * R + 0.05 * R * w], along: [-g * 0.72, 0.30, 0.55], palm: [-g * 0.5, -0.1, -0.85], elbow: [g * 0.8, -1, -0.1], hand: HANDS.hold }; }
    if (o.fn === 'clap') return HAATH.clap(p, i, clock, 2.1);
    /* both hands held out to catch */ if (o.fn === 'ready') return { at: [S[0] * 0.95, S[1] - 0.26 * R, S[2] + 0.74 * R], along: [-g * 0.06, 0.34, 1], palm: [-g * 0.75, 0.65, 0.1], elbow: [g * 0.6, -1, -0.2], hand: HANDS.open };
    /* arms bent, ready to run */ if (o.fn === 'set') return { at: [S[0] + g * 0.10 * R, S[1] - 0.52 * R + 0.10 * R * o.q, S[2] + (0.20 + 0.34 * o.q) * R], along: [-g * 0.1, 0.28 + 0.3 * o.q, 1], palm: [-g, 0, 0], elbow: [g * 0.3, -0.5, -1], hand: HANDS.fist };
    return p.hang(i);
  },
  /** Both hands round the ball, one on each side. */
  holds(p, i, ball) { const b = p.toOwn(ball), s = i ? -1 : 1, r = 0.135 / TALL[p.who], H = p.info.hand; return { at: [b[0] + s * (r + 0.16 * H), b[1] - 0.25 * r, b[2] - 0.55 * H], along: [-s * 0.10, 0.20, 1], palm: [-s, 0.12, 0.05], elbow: [s * 0.7, -1, -0.2], hand: HANDS.cup }; },
  between(a, b, k) { return { at: blend(a.at, b.at, k), along: blend(a.along, b.along, k), palm: blend(a.palm, b.palm, k), elbow: blend(a.elbow, b.elbow ?? a.elbow, k), hand: blend(a.hand, b.hand ?? a.hand, k), lift: mix(a.lift ?? 0, b.lift ?? 0, k) }; },
});

/**
 * A child runs, seen from the side: one foot strikes and stays on its spot while the body goes over it, pushes off from the toes, folds up behind, and the knee drives
 * forward; twice in a round both feet are in the air. Elbows bent, each arm with the other leg. `far`: the way gone in the child's own metres.
 */
function running(p, far, much = 1) {
  const h = p.info, LONG = 1.42, D = 0.34, f = far / LONG, TAU_ = Math.PI * 2, leg = (q) => { const u = ((q % 1) + 1) % 1, reach = (LONG * D) / 2; if (u < D) { const k = u / D; return [reach - LONG * u - 0.02, h.ankle + 0.05 * smooth((k - 0.55) / 0.45), 0.65 * smooth((k - 0.5) / 0.5) - 0.16 * (1 - smooth(k / 0.25))]; } const k = (u - D) / (1 - D), e = smooth(k), back = Math.sin(Math.PI * clamp01(k / 0.72)), z = mix(-reach - 0.02, reach - 0.02, e) + 0.13 * Math.sin(Math.PI * clamp01((k - 0.38) / 0.62)) - 0.10 * Math.sin(Math.PI * clamp01(k / 0.42)); return [z, h.ankle + 0.05 * (1 - smooth(k / 0.3)) + 0.275 * back ** 1.2 * (1 - 0.35 * smooth((k - 0.5) / 0.4)), mix(0.65, -0.16, smooth((k - 0.35) / 0.6)) + 0.75 * Math.sin(Math.PI * clamp01(k / 0.6))]; };
  const a = leg(f), b = leg(f + 0.5), c = Math.cos(f * TAU_ - 0.5), air = Math.abs(Math.sin((f - D / 2) * TAU_)) ** 1.3, x = h.hx * 0.72;
  const hand = (i, k) => { const s = i ? -1 : 1, S = h.arms[i].shoulder, q = 0.5 + 0.5 * k; return { at: [S[0] + s * mix(0.055, -0.02, q), S[1] - mix(0.190, 0.060, q), S[2] + mix(-0.110, 0.205, q)], along: [-s * mix(0.0, 0.42, q), mix(-0.25, 0.72, q), mix(0.95, 0.62, q)], palm: [-s, 0, 0], elbow: [s * 0.28, -0.45, -1], hand: HANDS.fist, own: true }; };
  const lift = (0.040 * air - 0.030) * much, rest = [0, h.ankle, 0], m = (v) => v.map((q, k) => mix(rest[k], q, much)); a.splice(0, 3, ...m(a)); b.splice(0, 3, ...m(b)); return { beat: f * TAU_, hips: { at: [0, h.hip + lift, 0], yaw: -0.16 * c * much, pitch: 0.14 * much }, back: { yaw: 0.30 * c * much, pitch: 0.16 * much }, legs: [{ at: [x, a[1] + Math.max(0, lift) * 0.0, a[0]], toe: { pitch: a[2], yaw: 0.05 } }, { at: [-x, b[1], b[0]], toe: { pitch: b[2], yaw: -0.05 } }], hands: [hand(0, -c), hand(1, c)] };
}
/** The ball: eight sewn pieces of cloth, marigold, cream and blue. */
function ballOf() {
  const P = [], N = [], C = [], I = [], hues = ['#f0a12c', '#f6e9cb', '#2f62a8', '#f6e9cb'].map(rgb), n = 32, m = 16, R = 0.135; for (let j = 0; j <= m; j += 1) for (let i = 0; i < n; i += 1) for (const e of [0, 1]) { const a = ((i + e) / n) * Math.PI * 2, b = (j / m) * Math.PI, seam = Math.min(1, Math.abs(((((i + e) / 4) % 1) + 1) % 1 - (e && (i + e) % 4 === 0 ? 1 : 0)) * 4 + 0.55), r = R * (((i + e) % 4) === 0 ? 0.982 : 1), q = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; P.push(...q.map((v) => v * r)); N.push(...q); C.push(...hues[Math.floor(i / 4) % 4].map((v) => v * (0.8 + 0.2 * seam))); } const at = (j, i, e) => (j * n + i) * 2 + e; for (let j = 0; j < m; j += 1) for (let i = 0; i < n; i += 1) I.push(at(j, i, 0), at(j, i, 1), at(j + 1, i, 0), at(j, i, 1), at(j + 1, i, 1), at(j + 1, i, 0));
  return quiet(new THREE.Mesh(shape(P, N, I, { color: [C, 3] }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, envMapIntensity: 0.5 })), true, true);
}
void U;
