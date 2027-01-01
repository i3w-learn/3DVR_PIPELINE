/**
 * "3D shapes" (math-ukg-3d-shapes): the birthday of a girl of six, with her little brother and their puppy, at a long table on the verandah. Five heavy wooden
 * blocks come before the child's eyes, one a step. Written by tools/build/solidshapes.js. (thos: solid.)
 *
 * Everything is a sum of the step's own second (lesson-seconds.js), so Back, Next and Pause are always right.
 *
 *   thos-acts.js      the scenes: what is shown, who does what, where the view stands      thos-bhautik.js  how each shape rolls, slides, tips and bounces
 *   thos-lakdi.js     the blocks and their wood       thos-cheez.js   the real things      thos-maidan.js   plank, dough, bubble, cake, the rain of small shapes
 *   thos-tan.js       the children (-chehra face, -aankh eyes, -baal hair, -haath hands)   thos-janwar.js   the puppy (-body, -rig, -chaal)
 *   thos-ghar.js      verandah and garden             thos-khel.js    the small questions  thos-word.js     the words      thos-touch.js  what can be touched
 *
 * THE SET MOVES, the child stands still: its floor is always under the child's feet. Within a step the view changes its place at most once, in a pause of the voice,
 * under a thin veil.
 *
 * TOUCH. A block really rolls, tips or slides as its form lets it, and comes back to its place; touched again it does the other thing. Children and puppy answer too.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { letGo, studioLight } from './finish-kit.js';
import { Touch } from './thos-touch.js';
import { iris } from './thos-aankh.js';
import { Acts, PUP, REAL, STAND, STOOL } from './thos-acts.js';
import { strands } from './thos-baal.js';
import { letBodiesGo } from './thos-body.js';
import { as, sit } from './thos-chaal.js';
import { asli } from './thos-cheez.js';
import { Ghar, TABLE } from './thos-ghar.js';
import { HAATH } from './thos-haath.js';
import { Janwar } from './thos-janwar.js';
import { SawaalKhel } from './thos-khel.js';
import { FORM, HALF, KINDS, calm, letNetsGo, letWoodGo, thos } from './thos-lakdi.js';
import { Maidan } from './thos-maidan.js';
import { HANDS, Vyakti } from './thos-tan.js';
import { KIND, TAU, U, V, allHere, blend, clamp, clamp01, hold, letPicturesGo, letSpotsGo, mix, smooth, swing } from './thos-stuff.js';
import { Words } from './thos-word.js';

const EYE = [0, 1.26, 0.22], KIDS = ['meena', 'raju'], ASKED = ['brick', 'orange', 'tin', 'ice'], BLOCKS = ['cube', 'cube2', 'cuboid', 'sphere', 'cylinder', 'cone'], THINGS = [...Object.values(REAL), ...ASKED], AXIS = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const KIND_OF = { cube2: 'cube', dice: 'cube', gift: 'cuboid', ball: 'sphere', drum: 'cylinder', hat: 'cone', brick: 'cuboid', orange: 'sphere', tin: 'cylinder', ice: 'cone' }, form = (n) => KIND_OF[n] ?? n, BALL = { cube: 0.17, cuboid: 0.20, sphere: 0.16, cylinder: 0.16, cone: 0.16 };

AFRAME.registerComponent('thos', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set);
    this.light = studioLight(root, { color: '#ffdcae', strong: 0.8, from: [-3.4, 2.6, -4.4], to: [0, 0.7, -1.8] }); this.ghar = new Ghar(set); this.maidan = new Maidan(set);  this.words = new Words(root, this.plan.steps); this.acts = new Acts(this.plan); this.shared = { iris: iris(), hairs: strands(), sun: new THREE.Vector3(0.72, 0.44, 0.53) };
    this.M = {}; for (const n of BLOCKS) { const m = this.M[n] = thos(form(n)); set.add(m); } for (const n of THINGS) { const m = this.M[n] = asli(Object.keys(REAL).find((k) => REAL[k] === n) ?? n); set.add(m); } for (const m of Object.values(this.M)) m.visible = false;
    this.P = Object.fromEntries(KIDS.map((n) => [n, new Vyakti(set, n, this.shared)])); this.pup = new Janwar(set, 'pilla'); this.pup.size = PUP; this.khel = new SawaalKhel({ el: this.el, root, game: this.plan.game });
    this.touch = new Touch(this.el); this.spots = {}; for (const n of [...BLOCKS, ...THINGS, ...KIDS, 'pup', 'lamp0', 'lamp1', 'plank', 'cake']) this.touch.add(n, 0.2, (out) => { const p = this.spots[n]; return p ? out.copy(p) : false; }); this.el.setObject3D('play', root);
  },
  /** All that is heavy happens in the dark before step 1 (get-ready.js): one part a picture, so that no frame has to carry everything. */
  getReady(how) {
    this.dark = true; this.warm = 0; Promise.all([this.pup.ready, ...KIDS.map((n) => this.P[n].ready)]).catch((e) => console.error('[thos]', e)).then(() => { this.here = true; });
    return getReady(this, how, () => this.here && this.khel.ready && allHere() && KIDS.every((n) => this.P[n].map.userData.ready && this.P[n].face.map.userData.ready && this.P[n].face.relief.userData.ready)).finally(() => { this.dark = false; });
  },
  remove() { this.gone = true; for (const o of [this.touch, this.light, this.khel, this.ghar, this.pup, ...Object.values(this.P)]) o.remove?.(); this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose?.(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); }); this.shared.iris.dispose?.(); this.shared.hairs.dispose?.(); letBodiesGo(); letPicturesGo(); letSpotsGo(); letNetsGo(); letWoodGo(); letGo(); this.el.removeObject3D('play'); },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** A thin veil round the child's eyes, `k` thick: on a screen a soft warm one, in the glasses a blink. */
  veiled(k, worn) {
    if (k < 0.01) { if (this.night) this.night.visible = false; return; } if (!this.night) { this.night = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); this.night.renderOrder = 999; this.night.frustumCulled = false; this.root.add(this.night); }
    this.night.visible = true; this.night.material.color.set(worn ? '#1a120c' : '#8a7a5c'); this.night.material.opacity = k; this.root.worldToLocal(this.el.sceneEl.camera.getWorldPosition(this.night.position));
  },
  /** Tail, wind and leaves go by a clock that runs on from step to step: nothing that swings jumps. */
  runs(i, t, dt) { const own = this.starts[i] + t; if (this.ran && this.ran.i !== i) this.carry = this.ran.at + dt - own; const at = own + (this.carry ?? 0); this.ran = { i, at }; return at; },

  tick(time, delta) {
    const number = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = number - 1, t = stepSeconds(), dt = Math.min(0.1, Math.max(0, delta ?? 16) / 1000), clock = this.runs(i, t, dt), { set, acts, touch, khel, maidan } = this, first = this.dark && t === 0;
    this.back(); if (this.now && this.now.i !== i) touch.fresh(); this.now = { i, t }; const lang = acts.lang = this.spoken(), worn = khel.worn = acts.worn = !!this.el.sceneEl.renderer?.xr?.isPresenting || !!this.asIfWorn; this.light.tick(); if (!worn) khel.up = 0; else if (this.upOf !== i) { this.upOf = i; khel.up = clamp(this.el.sceneEl.camera.getWorldPosition(V()).y - 1.2, -0.35, 0.6); }
    khel.see(i, this.plan.steps[i], t, lang, acts.ask(i), acts.alone(i)); acts.won = this.plan.steps[i].game && khel.right < Infinity ? khel.right : undefined; if (t < 0.3) acts.burstAt = undefined;

    /* the scene, the view, the veil */
    const s = acts.scene(i, t), eye = this.look ?? (worn ? s.worn : s.view); let k = 1 - smooth((t - 0.04) / (worn ? 0.24 : 0.30)); if (first) k = 0; for (const c of acts.cuts(i)) { const q = t - c; if (q > -0.16 && q < 0.3) k = Math.max(k, q < 0 ? smooth((q + 0.15) / 0.14) : 1 - smooth((q - 0.02) / 0.17)); } this.veiled(k * (worn ? 1 : 0.38), worn);
    const size = EYE[1] / eye[1]; set.scale.setScalar(size); set.position.set(EYE[0] - eye[0] * size, 0, EYE[2] - eye[2] * size); set.updateMatrixWorld(true); U.setAt.value.copy(set.position); U.setSize.value = size; this.ghar.tick(clock); KIND.value = 1;

    /* the shapes */
    const list = (n) => { const l = []; touch.of(n, (q, w) => l.push([q, w])); return l; }; for (const [n, m] of Object.entries(this.M)) { const o = s.blocks[n]; m.visible = !!o; if (o) this.shape(n, m, o, list(n)); } maidan.begin(); s.maidan?.(maidan); this.grounds(s); this.answers(list, clock);

    /* the children and the puppy */
    for (const n of KIDS) { const p = this.P[n]; p.shown(true); if (p.done) this.child(n, s.kids[n], clock, list(n), eye); } this.puppy(s.pup, clock, list('pup'), eye, first);
    this.touchable(s); touch.tick(dt); khel.show(t, dt, set.localToWorld(V(0, TABLE.top + 0.2, -1.2))); const { words } = this; words.begin(); words.worn = worn; words.top = worn ? 2.72 + (khel.up ?? 0) : undefined; words.say(i, acts.at(i).word, t, { gone: khel.here, clock });
    if (first) this.first();
  },
  /** In the dark every thing is drawn once, a few a picture, so that no picture has to carry all of it. What was seen before is seen again afterwards (`back`). */
  first() { const n = this.warm++ % 6; let q = 0; this.was = []; this.set.traverse((o) => { if (!o.isMesh && !o.isGroup) return; this.was.push([o, o.visible]); o.visible = o.isMesh ? q++ % 6 === n : true; }); },
  back() { if (this.was) for (const [o, on] of this.was) o.visible = on; this.was = null; },

  /** One block or thing where the scene has it, and what a touch adds: it goes as its form lets it, and comes back. */
  shape(n, m, o, l) {
    const kind = form(n), u = m.userData.u; m.position.set(...o.at); m.quaternion.copy(o.q); m.scale.setScalar(Math.max(0.001, o.size ?? 1)); if (o.squash) { const w = V(0, 1, 0).applyQuaternion(m.quaternion.clone().invert()); m.scale.set(...[w.x, w.y, w.z].map((c) => 1 + 0.06 * o.squash - 0.20 * o.squash * c * c)); } let more = 0;
    for (const [again, w] of l) { if (o.size < 0.9) continue; const e = this.goes(kind, again, w, m.position.y - TABLE.top < HALF[kind] + 0.035); m.position.add(V(...e.at)); if (e.q) m.quaternion.premultiply(e.q); more = Math.max(more, hold(w, 0.1, 0.5, 0.6)); }
    if (BLOCKS.includes(n)) { calm(m); if (o.lit) o.lit.forEach((v, f) => { u.lit.value[f] = v; }); if (o.seen) { o.seen.forEach((v, f) => { u.seen.value[f] = v; u.num.value[f] = o.num[f]; u.spin.value[f] = o.spin[f]; }); } u.whole.value = Math.max(o.whole ?? 0, 0.5 * more, 0.35 * this.touch.warm(n)); } else { u.cut.value.set(0, 0, 0); u.glow.value = Math.max(0.5 * more, 0.35 * this.touch.warm(n)); }
    m.castShadow = m.userData.castShadow = !(o.cut && o.cut[1] < 0); if (o.cut) { u.cut.value.set(o.cut[0], o.cut[1], 1); u.cutTurn.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(m.quaternion)); }
  },
  /** The soft dark under all that stands on the table or hangs low over it. */
  grounds(s) {
    const M = this.maidan, top = TABLE.top, on = (x, z) => Math.abs(x) < TABLE.w - 0.02 && Math.abs(z - TABLE.z) < TABLE.d; for (const [n, m] of Object.entries(this.M)) { const o = s.blocks[n]; if (!o || (o.cut && o.cut[1] < 0)) continue; const kind = form(n), { x, y, z } = m.position, h = Math.max(0, y - top - HALF[kind] * 0.96); if (!on(x, z)) continue; const e = new THREE.Euler().setFromQuaternion(m.quaternion, 'YXZ'), k = m.scale.x * (1 + 1.2 * h), long = kind === 'cuboid' ? 0.33 : kind === 'sphere' ? 0.115 : kind === 'cylinder' ? 0.155 : 0.18; M.under(x, top, z, long * k, (kind === 'cuboid' ? 0.19 : long) * k, 0.85 * Math.max(0, 1 - h / 0.34) ** 1.5 * (o.size ?? 1), kind === 'cuboid' || kind === 'cube' ? e.y : 0); }
    for (const d of M.dough) if (d.visible) M.under(d.position.x, top, d.position.z, 0.21, 0.20, 0.8); for (const l of M.legs) if (l.visible) M.under(l.position.x, top, l.position.z, 0.075, 0.19, 0.75); if (M.cake.visible) M.under(M.cake.position.x, top, M.cake.position.z, 0.17, 0.13, 0.8); for (const [x, z, r] of this.ghar.feet) M.under(x, 0.002, z, r, r, 0.7);
    M.under(s.pup.at[0], 0.012, s.pup.at[1], 0.30, 0.30, 0.7); KIDS.forEach((n, i) => { const [x, y, z] = s.kids[n].at; M.stands(i, x, y, z); M.under(x, 0.012, z, 0.26, 0.24, 0.75); }); M.closed();
  },
  /** Lanterns, plank and cake answer a touch too, each in two ways. */
  answers(list, clock) {
    this.ghar.lamps.forEach((m, i) => { let a = 0.025 * Math.sin(clock * 0.9 + i * 2), spin = 0; for (const [again, w] of list(`lamp${i}`)) { if (again) spin += TAU * smooth(w / 2.4); else a += 0.42 * swing(w, 0.75, 0.9); } m.rotation.set(0, spin, a); });
    const M = this.maidan; for (const [again, w] of list('plank')) { for (const m of [M.plank, ...M.legs]) { if (again) m.position.y += 0.018 * Math.abs(swing(w, 1.6, 2.2)); else m.position.x += 0.014 * swing(w, 3.2, 2.2); } M.plank.material.userData.u.whole.value = 0.8 * hold(w, 0.1, 0.5, 0.6); } if (!list('plank').length) M.plank.material.userData.u.whole.value = 0.35 * this.touch.warm('plank');
    M.cake.rotation.set(0, 0, 0); for (const [again, w] of list('cake')) { if (again) M.cake.rotation.y += TAU * smooth(w / 2.2); else M.cake.rotation.z += 0.07 * swing(w, 1.6, 1.6); }
  },
  /** What a push does to each form. First: it goes the way it can go best; then: the other way it can. `on`: it stands on the table, else it is in the air. */
  goes(kind, again, t, on) {
    const there = smooth(t / 0.9) * (1 - smooth((t - 1.5) / 1.3)), way = 0.17 * there, r = FORM.sphere, { x, y, z } = AXIS, spin = (axis, a) => new THREE.Quaternion().setFromAxisAngle(axis, a); if (!on) return again ? { at: [0, 0.05 * hold(t, 0.2, 0.5, 0.5), 0], q: spin(x, TAU * smooth(t / 1.9)) } : { at: [0, 0, 0], q: spin(y, TAU * smooth(t / 1.9)) };
    if (kind === 'sphere') { if (!again) return { at: [way, 0, 0], q: spin(z, -way / r) }; const q = t / 0.42, hop = [0.10, 0.06, 0.03][Math.floor(q)] ?? 0, f = q % 1; return { at: [0, hop * 4 * f * (1 - f), 0] }; }
    if (kind === 'cylinder' || kind === 'cone') { if (!again) return { at: [0, 0, 0], q: spin(y, TAU * smooth(t / 1.7)) }; const a = 0.20 * swing(t, 1.1, 1.3), w = kind === 'cone' ? FORM.cone[0] : FORM.cylinder[0], h = HALF[kind], s = Math.sign(a) || 1, c = Math.cos(a), n = Math.sin(a); return { at: [s * w - (s * w * c - h * n), (s * w * n) - h * (1 - c), 0].map((v, k) => (k === 0 ? v : k === 1 ? Math.abs(w * Math.sin(Math.abs(a))) - h * (1 - c) : 0)), q: spin(z, -a) }; }
    if (!again) return { at: [way * 0.8, 0, 0] }; const a = 0.30 * hold(t, 0.35, 0.5, 0.22), h = kind === 'cuboid' ? FORM.cuboid[0] / 2 : HALF.cube, v = HALF.cube, c = Math.cos(a), n = Math.sin(a); return { at: [h - h * c + v * n, h * n + v * c - v, 0], q: spin(z, -a) };
  },

  /** One of the children for this moment: how they stand, where they look, what both hands do. */
  child(n, s, clock, l, eye) {
    const p = this.P[n], [x, y, z, yaw] = s.at, own = { raju: 0, meena: 1.7 }[n], breath = Math.sin(clock * 1.5 + own); let { laugh } = s, wave = 0, joy = 0; for (const [q, w] of l) { if (q) { laugh = Math.max(laugh, hold(w, 0.15, 1.4, 0.5)); joy = Math.max(joy, hold(w, 0.15, 1.4, 0.5)); } else { wave = Math.max(wave, hold(w, 0.15, 1.7, 0.5)); joy = Math.max(joy, hold(w, 0.15, 1.9, 0.5)); } }
    p.stands(x, y, z, yaw); let more = 0, aside = 0; p.detail(eye[2] - z < 1.3 && !this.acts.worn ? 'near' : this.acts.worn && this.acts.s?.view[1] > 0.93 ? 'group' : 'hair'); const h = p.info, look = blend(s.look ?? eye, eye, joy), to = p.toOwn(look), top = h.headAt[1], aw = Math.atan2(to[0], Math.max(0.05, to[2] - 0.05)), up = Math.atan2(to[1] - top, Math.hypot(to[0], to[2])), hYaw = clamp(aw * 0.62, -0.75, 0.75), hUp = clamp(up * 0.50, -0.36, 0.25), shake = laugh * Math.sin(clock * 15 + own), lean0 = s.lean + 0.010 * breath - 0.03 * laugh;
    for (let round = 0; round < 4; round += 1) { const lean = lean0 + more; if (round && this.short < 0.002) break; const head = { yaw: hYaw * 0.8, pitch: -hUp + s.bow + 0.42 * s.nod - lean * 0.62 + 0.012 * shake, roll: 0.03 * Math.sin(clock * 0.6 + own) + 0.05 * laugh + 0.06 * s.brow * (n === 'raju' ? 1 : -1) };
      p.pose({ hips: { at: [0.006 * Math.sin(clock * 0.7 + own), h.hip - 0.02 * lean + 0.010 * laugh * Math.abs(Math.sin(clock * 6 + own)), -0.10 * lean + 0.10 * more], pitch: lean * 0.34 }, back: { yaw: s.turn + 0.18 * aw * 0.6 + aside, pitch: lean * 0.66 }, head, arms: null });
      for (const q of [0, 1]) { let arm = p.hang(q); arm.hand ??= HANDS.soft; arm.lift ??= 0; for (const o of s.hands[q]) { const k = smooth(o.k ?? 1); if (k < 0.002) continue; arm = this.between(arm, this.does(p, q, o, clock), k); } if (wave > 0 && q === (n === 'meena' ? 1 : 0)) arm = this.between(arm, HAATH.wave(p, q, clock, { wide: 0.52, high: 0.20 }), smooth(wave)); p.reach(q, arm); (p.wish ??= [])[q] = arm; }
      this.short = 0; let gone = 0; for (const q of [0, 1]) { const much = Math.max(0, ...s.hands[q].map((o) => (o.fn || o.wave ? 0 : smooth(o.k ?? 1)))), miss = V(...p.wish[q].at).sub(p.arms[q].wrist), far = much * miss.length(); if (far > this.short) this.short = far; gone += much * miss.x; } more = clamp(more + 1.75 * this.short, 0, 0.62); aside = clamp(aside + gone, -0.45, 0.45); }
    const w = (clock + own * 1.3) % 3.7, blink = w < 0.16 ? Math.sin((w / 0.16) * Math.PI) : 0, e = clamp(aw - hYaw * 0.8, -0.42, 0.42), v = clamp(up - hUp, -0.24, 0.26), gl = Math.max(0, laugh - 0.55) * 0.5 * (0.5 + 0.5 * Math.sin(clock * 2.1 + own)); p.feel({ smile: 1.42 * s.smile * (1 - 0.30 * laugh) * (1 - (s.blow ?? 0)), laugh: laugh * (1 - (s.blow ?? 0)), oo: s.blow ?? 0, round: s.blow ?? 0, glad: gl, shut: blink * (1 - gl), browUp: 0.35 * laugh + 0.6 * s.brow }, [[e, v], [e, v]]);
  },
  /** What one hand does, in the child's own space. */
  does(p, i, o, clock) {
    const e = i ? -1 : 1, L = p.info.up + p.info.fore, S = p.info.arms[i].shoulder; if (o.wave) return HAATH.wave(p, i, clock, { wide: 0.52, high: 0.20 }); if (o.fn === 'clap') return HAATH.clap(p, i, o.s, 2.0); if (o.fn === 'joy') { const j = Math.sin(clock * 9 + i); return { ...HAATH.wide(p, i), at: [S[0] + e * 0.42 * L, S[1] + (0.12 + 0.05 * j) * L, S[2] + 0.5 * L], along: [e * 0.25, 1, 0.25], palm: [-e * 0.5, 0, 0.9], hand: HANDS.open }; }
    if (o.fn === 'drum') { const q = Math.max(0, Math.sin(clock * 11 + i * Math.PI)); return { at: [S[0] + e * 0.02, S[1] - (0.34 - 0.20 * q) * L, S[2] + 0.80 * L], along: [-e * 0.2, 0.12 + 0.4 * q, 1], palm: [0, -1, 0.1], elbow: [e, -0.6, -0.2], hand: HANDS.flat, lift: 0 }; }
    if (o.fn === 'point') { const a = HAATH.show(p, i, p.toOwn(o.to), 0.72); return { ...a, hand: HANDS.point, palm: [-e * 0.6, -0.7, 0] }; }
    const own = (h) => ({ ...h, at: p.toOwn(h.at), along: p.wayToOwn(h.along), palm: p.wayToOwn(h.palm), elbow: h.elbow ?? [e * 0.75, -0.55, -0.40], lift: h.lift ?? 0 }), H = p.info.hand, a = V(...o.along).normalize(), n = V(...o.palm); n.addScaledVector(a, -n.dot(a)).normalize(); return own({ at: [0, 1, 2].map((c) => o.grip[c] - a.getComponent(c) * 0.50 * H - n.getComponent(c) * 0.085 * H), along: a.toArray(), palm: n.toArray(), elbow: o.elbow, hand: HANDS[o.hand] ?? HANDS.flat });
  },
  between(a, b, k) { return { at: blend(a.at, b.at, k), along: blend(a.along, b.along, k), palm: blend(a.palm, b.palm, k), elbow: blend(a.elbow, b.elbow ?? a.elbow, k), hand: blend(a.hand, b.hand ?? a.hand, k), lift: mix(a.lift ?? 0, b.lift ?? 0, k) }; },

  /** The puppy sits on its stool at the end of the table and follows with its head what the shapes do. */
  puppy(s, clock, l, eye, first) {
    const a = this.pup; if (!a.built) return; const [x, z, yaw] = s.at; this.maidan.stoolAt(x, z, s.up); let glad = s.glad, jaw = s.jaw, tilt = s.tilt, { hop } = s, to = s.look ?? eye; for (const [q, w] of l) { const k = hold(w, 0.12, 1.5, 0.5); to = blend(to, eye, k); if (q) { jaw = Math.max(jaw, hold(w, 0.08, 0.25, 0.15) + hold(w - 0.5, 0.08, 0.25, 0.15)); hop = Math.max(hop, hold(w, 0.1, 0.3, 0.3)); } else { tilt = 0.34 * k; glad = 1; } }
    let p = sit(as(a.STAND, {}), a.home, 1, 0.048, 0.62); const SEAT = STOOL + s.up, head = [x + Math.sin(yaw) * 0.2, SEAT + 0.36, z + Math.cos(yaw) * 0.2], dx = to[0] - head[0], dz = to[2] - head[2], side = clamp(Math.atan2(dx, dz) - yaw, -0.9, 0.9), down = clamp(-Math.atan2(to[1] - head[1], Math.hypot(dx, dz)), -0.35, 0.4);
    p = as(p, { x, y: SEAT + 0.03 * hop, z, yaw, wag: 1, flick: 0.2, neck: [p.neck[0] + side * 0.44, p.neck[1] - 0.06 + down * 0.34], head: [side * 0.54, -0.06 + down * 0.62, tilt], smile: 0.6 + 0.4 * glad, jaw: Math.min(1, 0.30 * jaw + 0.06 * jaw * Math.sin(clock * 9)), tongue: jaw > 0.45 ? 0.55 * smooth((jaw - 0.45) / 0.3) : 0, curl: -0.3, eyes: { lid: 0, happy: 0.9, wide: 0.15, soft: 0.1, sad: 0, wet: 0.2 }, earL: [0.25 * s.tilt + 0.3 * hop, 0, 0], earR: [-0.25 * s.tilt + 0.3 * hop, 0, 0], tail: [p.tail[0] + 0.9, 0.5 * glad * Math.sin(clock * 13)] }); a.show(p, { clock, far: first ? 0 : this.acts.worn ? (this.now.i === 6 ? 3 : 2) : 1 });
  },

  /** Where the balls are that a touch meets. */
  touchable(s) {
    const { set, spots } = this, size = U.setSize.value, put = (n, v, r) => { spots[n] = v ? set.localToWorld(v) : null; this.touch.things.get(n).r = r * size; }; for (const [n, m] of Object.entries(this.M)) put(n, s.blocks[n] && !(s.blocks[n].cut && s.blocks[n].cut[1] < 0) && (s.blocks[n].size ?? 1) > 0.5 ? m.position.clone() : null, BALL[form(n)]);
    this.ghar.lamps.forEach((m, i) => put(`lamp${i}`, V(m.position.x, m.position.y + m.userData.low, m.position.z), 0.19)); { const m = this.maidan; put('plank', m.plank.visible ? m.plank.position.clone() : null, 0.13); put('cake', m.cake.visible ? m.cake.position.clone().setY(m.cake.position.y + 0.09) : null, 0.19); }
    for (const n of KIDS) { const p = this.P[n]; put(n, p.done ? V(...p.toRoom(V().setFromMatrixPosition(p.headTo))) : null, 0.15); } const d = this.pup; put('pup', d.built ? set.worldToLocal(d.body.joint.head.getWorldPosition(V())) : null, 0.16);
  },
});
void clamp01; void KINDS;
