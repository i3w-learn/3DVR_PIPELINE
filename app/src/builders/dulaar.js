/**
 * "Pets and how we care for them": brother and sister, their five pets and the animal doctor, one day long. Every step of gk-lkg-pets-care, written by
 * tools/build/petscare.js. (dulaar: tender care.)
 *
 * Everything is a sum of the step's own second (lesson-seconds.js), so Back, Next and Pause are always right. Each step is a scene of its own: only who is
 * named is there, near and large; from one scene to the next the picture changes at once under a soft veil of the wall's own gold, which is never dark.
 *
 *   dulaar-acts.js    the scenes: who does what, word by word, and where the view stands     dulaar-khel.js   the small questions
 *   dulaar-janwar.js  dog, cat, rabbit, parrot (-body skin and fur, -pankh feathers, -rig joints, -chaal how they go)     dulaar-machhli.js  the goldfish
 *   dulaar-tan.js     the people (-chehra face, -aankh eyes, -baal hair, -haath hands, -qadam steps)     dulaar-saath.js  a child kneels, a hand strokes a coat
 *   dulaar-ghar.js    house and garden     dulaar-klinik.js  the doctor's room     dulaar-cheez.js  all that is held, poured, eaten and swept
 *   dulaar-things.js  fish bowl, board with tags     dulaar-word.js  the words
 *
 * THE SET MOVES, the child stands still: its floor is always under the child's feet. In a headset it changes only while the glass is dark for a blink before
 * the first word, so nobody ever feels carried.
 *
 * TOUCH. A pet that is touched leans in with closed eyes while its fur is stroked; touched again it calls or jumps. Children, doctor, bowl and board answer too
 * (phulwari-touch.js).
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { letGo, studioLight } from './finish-kit.js';
import { Touch } from './phulwari-touch.js';
import { iris } from './dulaar-aankh.js';
import { Acts, SIZE } from './dulaar-acts.js';
import { strands } from './dulaar-baal.js';
import { letBodiesGo } from './dulaar-body.js';
import { hop, hopping } from './dulaar-chaal.js';
import { Cheez, dressed } from './dulaar-cheez.js';
import { Ghar } from './dulaar-ghar.js';
import { HAATH, lay } from './dulaar-haath.js';
import { Janwar } from './dulaar-janwar.js';
import { SawaalKhel } from './dulaar-khel.js';
import { Klinik } from './dulaar-klinik.js';
import { Machhli } from './dulaar-machhli.js';
import { Coat, kneel, now, stroke } from './dulaar-saath.js';
import { HANDS, Vyakti } from './dulaar-tan.js';
import { Things } from './dulaar-things.js';
import { KIND, TAU, U, V, after, allHere, blend, clamp, clamp01, hold, letPicturesGo, letSpotsGo, mix, smooth, swing } from './dulaar-stuff.js';
import { Words } from './dulaar-word.js';

const EYE = [0, 1.26, 0.22], BLINK = 0.10, PETS = ['moti', 'billi', 'khargosh', 'tota'], KIDS = ['bhai', 'behen', 'daktar'], BALLS = { moti: 0.20, billi: 0.14, khargosh: 0.13, tota: 0.12, fish: 0.22, bhai: 0.17, behen: 0.16, daktar: 0.18, board: 0.22 }, FISH = 0.245;
/** Where a hand strokes each: a line over its coat, front to back: [x, z at the front, how long]. */
const BACKS = { moti: [0.02, 0.17, 0.36], billi: [0.008, 0.055, 0.17], khargosh: [0.008, 0.045, 0.13] };

AFRAME.registerComponent('dulaar', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; });
    const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set); this.light = studioLight(root, { color: '#ffdcae', strong: 1.0, from: [-3.4, 2.6, -4.4], to: [0, 0.7, -1.8] });
    this.ghar = new Ghar(set); this.klinik = new Klinik(set); this.cheez = new Cheez(set); this.things = new Things(set); this.words = new Words(root, this.plan.steps); this.acts = new Acts(this.plan); this.shared = { iris: iris(), hairs: strands(), sun: new THREE.Vector3(0.72, 0.44, 0.53) };
    this.A = Object.fromEntries(PETS.map((n) => [n, new Janwar(set, n)])); for (const n of PETS) this.A[n].size = SIZE[n]; this.swimmer = new Machhli(set); this.P = Object.fromEntries(KIDS.map((n) => [n, new Vyakti(set, n, this.shared)])); this.khel = new SawaalKhel({ el: this.el, root, game: this.plan.game });
    { const box = new THREE.Box3().setFromObject(this.swimmer.skin), long = box.getSize(V()); this.fishSize = FISH / Math.max(long.x, long.y, long.z); }
    this.touch = new Touch(this.el); this.spots = {}; for (const n of [...PETS, 'fish', ...KIDS, 'board']) this.touch.add(n, BALLS[n], (out) => { const p = this.spots[n]; return p ? out.copy(p) : false; });
    this.el.setObject3D('play', root);
  },
  /** All that is heavy happens in the dark before step 1 (get-ready.js). */
  getReady(how) {
    this.dark = true; Promise.all([...Object.values(this.A), ...Object.values(this.P)].map((a) => a.ready)).then(() => { if (this.gone) return; this.coats = {}; this.lines = {}; for (const [n, [x, z, l]] of Object.entries(BACKS)) { const c = this.coats[n] = new Coat(this.A[n]); this.lines[n] = c.line(16, (k) => [[x, 1.2, z - l * k], [0, -1, 0]], ['chest', 'waist', 'hips']); } this.dress = dressed(this.A.moti, this.coats.moti, this.cheez.stuff); this.here = true; }).catch((e) => { console.error('[dulaar]', e); this.here = true; });
    return getReady(this, how, () => this.here && this.khel.ready && allHere() && KIDS.every((n) => this.P[n].map.userData.ready && this.P[n].face.map.userData.ready && this.P[n].face.relief.userData.ready)).finally(() => { this.dark = false; });
  },
  remove() {
    this.gone = true; if (this.sunWas) { this.sun.color.copy(this.sunWas.color); this.sun.intensity = this.sunWas.strong; if (this.fill) { this.fill.color.copy(this.sunWas.sky); this.fill.groundColor.copy(this.sunWas.ground); } }
    for (const o of [this.touch, this.light, this.khel, this.swimmer, this.ghar, this.klinik, this.cheez, ...Object.values(this.A), ...Object.values(this.P), ...Object.values(this.coats ?? {})]) o.remove?.(); this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose?.(); m.dispose(); } }); this.shared.iris.dispose?.(); this.shared.hairs.dispose?.(); letBodiesGo(); letPicturesGo(); letSpotsGo(); letGo(); this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** A veil round the child's eyes, `k` thick: on a screen of soft gold, in the glasses a blink. */
  veiled(k, worn) {
    if (k < 0.01) { if (this.night) this.night.visible = false; return; } if (!this.night) { this.night = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); this.night.renderOrder = 999; this.night.frustumCulled = false; this.root.add(this.night); }
    this.night.visible = true; this.night.material.color.set(worn ? '#1a120c' : '#d39a5c'); this.night.material.opacity = k; this.root.worldToLocal(this.el.sceneEl.camera.getWorldPosition(this.night.position));
  },
  /** Tails, wind and water go by a clock that runs on from step to step: nothing that swings jumps. */
  runs(i, t, dt) { const own = this.starts[i] + t; if (this.ran && this.ran.i !== i) this.carry = this.ran.at + dt - own; const at = own + (this.carry ?? 0); this.ran = { i, at }; return at; },
  /** Where the caption begins on this screen, as a slope below the middle: the view keeps feet above it. */
  caption() { const c = this.el.sceneEl.camera, h = innerHeight, r = document.querySelector('#controls')?.getBoundingClientRect(), top = r?.height && r.top > h / 2 ? r.top : h; return c?.isPerspectiveCamera ? Math.max(0.35, Math.min(0.577, ((top - h / 2) / (h / 2)) * Math.tan(((c.fov / 2) * Math.PI) / 180))) : 0.577; },
  /** The light of the hour: gold and low in the evening, clear and even in the doctor's room. */
  hours({ hour, room, lamp }) {
    const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light'); if (!sun || !fill) return; if (sun !== this.sun) { this.sun = sun; this.fill = fill; this.sunWas = { color: sun.color.clone(), strong: sun.intensity, sky: fill.color.clone(), ground: fill.groundColor.clone() }; this.dusk = { sun: new THREE.Color('#ff8f3c'), sky: new THREE.Color('#b58fb0'), ground: new THREE.Color('#a8562c'), room: new THREE.Color('#ffe2b8'), warm: new THREE.Color('#e2d2b8') }; }
    const w = this.sunWas, d = this.dusk, e = smooth((hour - 0.45) / 0.55), inside = room === 'vet'; sun.color.copy(w.color).lerp(inside ? d.room : d.sun, inside ? 0.7 : e); sun.intensity = w.strong * (inside ? 0.74 : mix(1, 0.50, e)); fill.color.copy(w.sky).lerp(inside ? d.warm : d.sky, inside ? 0.6 : e); fill.groundColor.copy(w.ground).lerp(d.ground, inside ? 0 : e); KIND.value = inside ? 0.85 : mix(1, 0.92, e); void lamp;
  },

  tick(time, delta) {
    const number = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = number - 1, t = stepSeconds(), dt = Math.min(0.1, Math.max(0, delta ?? 16) / 1000), clock = this.runs(i, t, dt), { set, acts, touch, khel, cheez } = this, first = this.dark && t === 0;
    if (this.now && this.now.i !== i) { this.last = this.now; touch.fresh(); delete acts.won[i]; } else if (this.now && t < this.now.t - 0.4) delete acts.won[i]; this.now = { i, t }; const lang = acts.lang = this.spoken(); this.light.tick(); const worn = khel.worn = acts.worn = !!this.el.sceneEl.renderer?.xr?.isPresenting || !!this.asIfWorn;
    if ((this.since = (this.since ?? 9) + dt) > 0.4) { this.since = 0; this.barTo = this.caption(); this.barNow ??= this.barTo; } this.barNow += (this.barTo - this.barNow) * Math.min(1, dt * 5); if (this.dark) this.barNow = this.barTo; acts.bar = worn ? 0.43 : this.barNow; if (!worn) khel.up = 0; else if (this.upOf !== i) { this.upOf = i; khel.up = clamp(this.el.sceneEl.camera.getWorldPosition(V()).y - 1.2, -0.35, 0.6); }
    khel.see(i, this.plan.steps[i], t, lang, acts.ask(i), acts.self(i)); if (this.plan.steps[i].game && khel.right < Infinity) acts.won[i] = khel.right; acts.clock = clock;

    /* the scene, the view, the veil */
    const s = acts.scene(i, t, this.A), eye = this.look ?? s.view; let k = 1 - smooth((t - (worn ? 0.06 : 0.02)) / (worn ? 0.24 : 0.34)); if (first) k = 0; for (const c of acts.cuts(i)) { const q = t - c; if (q > -0.16 && q < 0.4) k = Math.max(k, q < 0 ? smooth((q + 0.16) / 0.15) : 1 - smooth((q - 0.02) / 0.30)); }
    this.veiled(k * (worn ? 1 : 0.58), worn); const size = EYE[1] / Math.max(0.12, eye[1]); set.scale.setScalar(size); set.position.set(EYE[0] - eye[0] * size, 0, EYE[2] - eye[2] * size); set.updateMatrixWorld(true); U.setAt.value.copy(set.position); U.setSize.value = size;
    const vet = s.room === 'vet'; this.ghar.seen(!vet); this.klinik.seen(vet); this.ghar.tick(clock, { hour: s.hour }); this.hours(s);

    /* the pets */
    const list = (n) => { const l = []; touch.of(n, (q, w) => l.push([q, w])); return l; };
    for (const n of PETS) { const a = this.A[n]; if (!a.built) continue; let p = s.pets[n]; a.space.visible = !!p; if (!p) { if (!first) continue; p = a.STAND; } if (a.u.pressTo) a.u.pressTo.value.w = 0; p = this.answers(n, p, list(n), a, eye); p.spot ??= null; const d = eye[2] - p.z, big = s.near === n; a.glow(0.6 * touch.warm(n)); a.show(p, { clock, far: first || big ? 0 : d < 1.6 ? 2 : 3 }); a.body.group.updateMatrixWorld(true); }
    this.swimmer.group.visible = !!s.fish || first; if (s.fish) { const f = s.fish, l = list('fish'); let turn = 0; for (const [q, w] of l) { if (q) { turn += TAU * smooth(w / 1.5); f.amp += 0.4 * hold(w, 0.1, 1.2, 0.5); } else { const c = hold(w, 0.25, 1.7, 0.6); f.z += 0.05 * c * (1 - (f.near ?? 0)); f.open = Math.max(f.open, 0.9 * c * Math.max(0, Math.sin(w * 9))); f.y += 0.012 * Math.sin(w * 7) * c; } } this.swimmer.pose({ ...f, yaw: f.yaw + turn, size: this.fishSize * (f.near ? 1 : 0.86), to: eye }); this.swimmer.sort(V(...eye).applyMatrix4(set.matrixWorld)); }
    if (this.dress) for (const q of ['L', 'R']) this.dress.paws[q].visible = first || (q === 'R' && s.wrap > 0.02); if (this.dress && s.wrap) { const g = this.dress.paws.R.geometry; g.setDrawRange(0, Math.floor((g.index.count * clamp01(s.wrap)) / 3) * 3); }

    /* the people */
    for (const n of KIDS) { const p = this.P[n], h = s.kids[n]; p.shown(!!h || first); if (h) h.group = Object.keys(s.pets).length > 2 ? (this.now.i === 0 ? 1 : 2) : 0; if (h && p.done) this.child(n, h, clock, list(n), eye); else if (first && p.done) { p.detail('near'); p.pose({}); } }

    /* what they hold, pour and eat */
    cheez.begin(); s.things?.(this.hands()); cheez.end(); if (s.lamp) cheez.lit(s.lamp * (0.94 + 0.06 * Math.sin(clock * 5.3) * Math.sin(clock * 3.1)), [0.9, 0.62, -1.18]); else cheez.lit(0); this.things.blow = s.bubbles ?? 0.35;
    const asked = this.plan.steps.map((w, q) => (w.game ? q : -1)).filter((q) => q >= 0), touched = list('board'); this.things.show(clock, { bowl: s.bowl, board: s.board, tags: asked.map((q) => (q < i ? 99 : q > i ? -1 : t - acts.asked(i) - 1.5)) }); for (const [q, w] of touched) this.things.tags.forEach((m, c) => { m.rotation.z += (q ? -0.5 : 0.5) * swing(w - 0.06 * c, 1.4, 1.2); });
    this.touchable(s); touch.tick(dt);

    const hook = this.things.hook(Math.max(0, asked.indexOf(i))); khel.show(t, dt, s.board ? this.things.easel.localToWorld(V(hook[0], hook[1] - 0.1, hook[2])) : set.localToWorld(V(0.8, 0.6, -1.7)));
    const { words } = this; words.begin(); words.worn = worn; words.top = worn ? 2.72 + (khel.up ?? 0) + (acts.act(i) === 'walk' ? 0.08 : 0) : undefined; /* over the trees */ words.say(i, acts.word(i), t, { gone: khel.here, clock });
    if (first) this.root.traverse((q) => { if (q !== this.root && q !== this.night) q.visible = true; });
  },
  act(i) { return this.plan.steps[i].act; },

  /** What a touch adds to a pet. First: a hand nobody sees goes through its fur, it leans in to the child and shuts its eyes; then: its own call or jump. */
  answers(n, p, l, a, eye) {
    for (const [again, s] of l) {
      const q = hold(s, 0.14, again ? 1.1 : 2.2, 0.5); p = { ...p, eyes: { ...p.eyes } }; p.smile = mix(p.smile, 1, q); p.flick += 0.6 * q;
      if (!again) { const d = Math.atan2(eye[0] - p.x, eye[2] - p.z) - p.yaw, side = Math.max(-0.5, Math.min(0.5, Math.atan2(Math.sin(d), Math.cos(d)))); p.roll -= 0.07 * q; p.neck = [p.neck[0] + 0.30 * side * q, p.neck[1] - 0.05 * q]; p.head = [p.head[0] + 0.30 * side * q, p.head[1] - 0.06 * q, p.head[2] + 0.24 * q]; p.eyes.happy = 1; p.eyes.lid = Math.max(p.eyes.lid, 0.96 * hold(s - 0.05, 0.16, 1.9, 0.4)); p.earL = [p.earL[0], p.earL[1] - 0.25 * q, p.earL[2]]; p.earR = [p.earR[0], p.earR[1] - 0.25 * q, p.earR[2]]; if (n === 'tota') { p.span = Math.max(p.span ?? 0, 0.22 * q); p.beat = 0.3 * Math.sin(s * 9); }
        const line = this.lines?.[n]; if (line) { const f = (s / 1.05) % 1, at = line[Math.min(line.length - 1, Math.floor(clamp01(0.08 + f * 0.95) * line.length))].at, end = line[line.length - 1].at, w = V(...end).sub(V(...line[0].at)).normalize(); a.u.press.value.set(at[0], at[1], at[2], 0.30 * Math.abs(end[2] - line[0].at[2]) + 0.02); a.u.pressTo.value.set(w.x, w.y, w.z, q * Math.sin(Math.PI * f) ** 0.5); } }
      else { p.jaw = Math.max(p.jaw, 0.8 * (hold(s, 0.10, 0.30, 0.15) + hold(s - 0.55, 0.10, 0.30, 0.2))); p.head = [p.head[0], p.head[1] - 0.16 * q, p.head[2]]; p.earL = [p.earL[0] + 0.3 * q, p.earL[1], p.earL[2]]; p.earR = [p.earR[0] + 0.3 * q, p.earR[1], p.earR[2]]; if (n === 'khargosh' && s < 0.62) { const h = hopping(p, a.home, (s / 0.62) * 0.000999, { long: 0.001, high: 0.08 }); p = blend(p, { ...h, y: p.y + 0.06 * Math.sin((Math.PI * s) / 0.62) }, Math.sin((Math.PI * s) / 0.62)); } if (n === 'tota') { if (s < 0.6) p = blend(p, hop(p, a.home, s / 0.6, 0.05), 1); p.span = Math.max(p.span ?? 0, 0.8 * q); p.beat = 0.8 * Math.sin(s * 15); } if (n === 'moti') p.tail = [p.tail[0], p.tail[1] + 0.4 * q * Math.sin(s * 17)]; }
    } return p;
  },

  /** One of the people for this moment: how they stand, where they look, what both hands do. */
  child(n, s, clock, l, eye) {
    const p = this.P[n], [x, y, z, yaw] = s.at, own = { bhai: 0, behen: 1.7, daktar: 3.1 }[n], breath = Math.sin(clock * 1.5 + own); let { laugh } = s, wave = 0, joy = 0; for (const [q, w] of l) { if (q) laugh = Math.max(laugh, hold(w, 0.15, 1.4, 0.5)); else { wave = Math.max(wave, hold(w, 0.18, 1.7, 0.5)); joy = Math.max(joy, hold(w, 0.18, 1.9, 0.5)); } }
    p.stands(x, y, z, yaw); let more = 0, aside = 0; p.detail(this.dark ? 'near' : s.group ? (n === 'behen' && s.group > 1 ? 'group' : 'hair') : eye[2] - z < 1.75 ? 'near' : 'far'); const h = p.info, look = blend(s.look ?? eye, eye, joy), low = s.pose === 'kneel', to = p.toOwn(look), top = h.headAt[1] - (low ? h.hip - mix(0.13, 0.26, s.up) : 0), aw = Math.atan2(to[0], Math.max(0.05, to[2] - 0.05)), up = Math.atan2(to[1] - top, Math.hypot(to[0], to[2])), hYaw = clamp(aw * 0.66, -0.75, 0.75), hUp = clamp(up * 0.62, -0.50, 0.25), shake = laugh * Math.sin(clock * 15 + own), lean0 = s.lean + 0.010 * breath - 0.03 * laugh;
    // Whose hand would not reach what it holds bends towards it, just so far.
    for (let turn = 0; turn < 4; turn += 1) { const lean = lean0 + more; if (turn && this.short < 0.002) break;
    const head = { yaw: hYaw * 0.8, pitch: -hUp + s.bow + 0.42 * s.nod - lean * 0.62 + 0.012 * shake, roll: 0.03 * Math.sin(clock * 0.6 + own) + 0.05 * laugh }, back = { yaw: s.turn + 0.18 * aw * (low ? 1 : 0.6) + aside, pitch: lean * (low ? 1 : 0.66) };
    if (low) p.pose({ ...kneel(p, 1, { up: s.up, lean, turn: back.yaw }), head, arms: null });
    else if (s.pose === 'walk') { const b = s.walk, w = 0.045 * b.swing; p.pose({ hips: { at: [0, h.hip - 0.018 - 0.012 * Math.abs(b.swing), 0], yaw: 0.9 * w, roll: 0.02 * Math.sin((b.beat ?? 0) * Math.PI) }, back: { yaw: back.yaw - 2.2 * w, pitch: back.pitch }, head, arms: null, legs: b.feet.map((f) => ({ at: p.toOwn([f.x, s.y0 + f.y + h.ankle, f.z]), toe: { yaw: f.yaw - b.yaw, pitch: f.pitch } })) }); }
    else p.pose({ hips: { at: [0.006 * Math.sin(clock * 0.7 + own), h.hip - 0.02 * lean, -0.10 * lean + 0.10 * more], pitch: lean * 0.34 }, back, head, arms: null });
    // At rest hands lie on the thighs of one who kneels and hang beside one who stands; from there each goes to what it does and comes back.
    const swings = s.pose === 'walk' ? s.walk.swing * s.walk.much : 0; for (const q of [0, 1]) { let arm = low ? this.lap(p, q) : p.hang(q, undefined, 0.05 + (q ? 1 : -1) * 0.13 * swings); arm.hand ??= HANDS.soft; arm.lift ??= 0; if (wave > 0 && q === (s.hands[1].some((o) => (o.k ?? 1) > 0.3) ? 0 : 1)) arm = this.between(arm, HAATH.wave(p, q, clock, { wide: 0.42, high: 0.34 }), smooth(wave)); for (const o of s.hands[q]) { const k = smooth(o.k ?? 1); if (k < 0.002) continue; arm = this.between(arm, this.does(p, q, o, clock), k); } p.reach(q, arm); (p.wish ??= [])[q] = arm; }
      this.short = 0; let gone = 0; for (const q of [0, 1]) { const much = Math.max(0, ...s.hands[q].map((o) => (o.fn || o.wave ? 0 : smooth(o.k ?? 1)))), miss = V(...p.wish[q].at).sub(p.arms[q].wrist), far = much * miss.length(); if (far > this.short) this.short = far; gone += much * miss.x; } if (s.pose === 'walk') break; more = clamp(more + 1.75 * this.short, 0, 0.72); aside = clamp(aside + 1.0 * gone, -0.45, 0.45); }
    const w = (clock + own * 1.3) % 3.7, blink = w < 0.16 ? Math.sin((w / 0.16) * Math.PI) : 0, e = clamp(aw - hYaw * 0.8, -0.42, 0.42), v = clamp(up - hUp, -0.26, 0.26), gl = Math.max(0, laugh - 0.45) * 0.6; p.feel({ smile: 1.42 * s.smile * (1 - 0.30 * laugh), laugh, glad: gl, shut: blink * (1 - gl), browUp: 0.35 * laugh + 0.6 * s.brow }, [[e, v], [e, v]]);
  },
  /** What one hand does, in the person's own space. */
  does(p, i, o, clock) {
    if (o.wave) return HAATH.wave(p, i, clock, { wide: 0.42, high: 0.34 }); if (o.fn === 'show') return HAATH.show(p, i, p.toOwn(o.to), 0.86); const own = (h) => ({ ...h, at: p.toOwn(h.at), along: p.wayToOwn(h.along), palm: p.wayToOwn(h.palm), elbow: h.elbow ?? [(i ? -1 : 1) * 0.75, -0.55, -0.40], lift: h.lift ?? 0 });
    if (o.stroke) { const { pet, s, ...how } = o.stroke, line = this.lines?.[pet]; return line ? own(stroke(p, this.A[pet], line, s, { hand: i, ...how }).arm) : p.hang(i); }
    if (o.lay) { const line = this.lines?.[o.lay.pet]; if (!line) return p.hang(i); const h = now(this.A[o.lay.pet], line[Math.round(o.lay.at * (line.length - 1))]), me = p.toRoom([0, 0.4, 0]); return own(lay(p, h.at, h.n, [h.at[0] - me[0], 0, h.at[2] - me[2]], { hand: HANDS.flat, gap: 0.004, reach: 0.40 })); }
    const H = p.info.hand, a = V(...o.along).normalize(), n = V(...o.palm); n.addScaledVector(a, -n.dot(a)).normalize(); return own({ at: [0, 1, 2].map((c) => o.grip[c] - a.getComponent(c) * 0.50 * H - n.getComponent(c) * 0.17 * H), along: a.toArray(), palm: n.toArray(), elbow: o.elbow, hand: o.hand });
  },
  /** A hand at rest on the thigh of one who kneels. */
  lap(p, q) { const g = q ? -1 : 1, k = p.legs[q].knee, h = p.legs[q].H.clone().sub(V(0, p.info.hip, 0)).applyMatrix4(p.hipsAt), m = h.lerp(k, 0.62), c = p.info.hand; return { at: [m.x + g * 0.012, m.y + (p.who === 'behen' ? 0.074 : 0.066), m.z - 0.30 * c], along: [-g * 0.22, -0.16, 1], palm: [0, -1, -0.12], elbow: [g * 0.9, -0.5, -0.5], hand: HANDS.soft }; },
  between(a, b, k) { return { at: blend(a.at, b.at, k), along: blend(a.along, b.along, k), palm: blend(a.palm, b.palm, k), elbow: blend(a.elbow, b.elbow ?? a.elbow, k), hand: blend(a.hand, b.hand ?? a.hand, k), lift: mix(a.lift ?? 0, b.lift ?? 0, k) }; },

  /** What a scene may ask when all stand where they are: where a hand, a mouth, a paw really is; and the things to put there. */
  hands() {
    return this.asks ??= (() => { const c = this.cheez, { A, P } = this, room = (p, v) => p.toRoom(v), D = V(), Y = V(0, 1, 0), M = V(), spot = (n, b, at) => A[n].spot(b, at).toArray(); return {
      put: (n, o) => c.put(n, o), away: (n) => { c.all[n].visible = false; }, hide: (n) => { c[n].visible = false; }, bitten: (k) => c.bitten(k), wiped: (k) => c.wiped(k), fall: (...a) => c.fall(...a), bit: (...a) => c.bit(...a), pour: (...a) => c.pour(...a), line: (...a) => c.line(...a), stirs: (k, [x, z]) => { c.wet.uniforms.stir.value = k; c.wet.uniforms.from.value.set(x, z); },
      fist: (n, i) => room(P[n], P[n].inHand(i, 0, 0.44, 0.07)), side: () => spot('moti', 'neck2', [-0.072, 0.492, 0.150]), grip: (n, i) => room(P[n], P[n].inHand(i, 0, 0.50, 0.17)), miss: (n, i) => 1000 * V(...P[n].wish[i].at).distanceTo(P[n].arms[i].wrist), along: (n, at, d) => { const g = c.put(n, { at }); g.quaternion.setFromUnitVectors(Y, D.set(...d).normalize()); }, point: (g, v) => { g.updateMatrixWorld(true); return this.set.worldToLocal(g.localToWorld(M.set(...v))).toArray(); },
      /** A sandal at each foot of one who walks. */
      shod: (n) => { const p = P[n]; for (const [i, k] of [[0, 'L'], [1, 'R']]) { const g = c.all[`shoe${k}`], m = this.footM ??= new THREE.Matrix4(); g.visible = true; m.copy(p.bones[p.legs[i].ids.foot].matrixWorld).premultiply(p.group.matrix); m.decompose(g.position, g.quaternion, g.scale); g.position.add(M.set(0, -p.info.ankle - 0.004, 0).applyQuaternion(g.quaternion)); g.scale.setScalar(p.info.foot / 0.166); } },
      coat: () => { const p = P.daktar, g = c.all.coat, m = this.footM ??= new THREE.Matrix4(); g.visible = p.done; if (p.done) m.copy(p.chestTo).premultiply(p.group.matrix).decompose(g.position, g.quaternion, g.scale); },
      mouth: (n) => spot(n, 'head', A[n].marks.lip), ring: () => { const q = this.dress?.ring; return q ? spot('moti', 'neck2', [q.x, q.y - 0.004, q.z]) : spot('moti', 'neck2', [0, 0.42, 0.22]); }, chest: (n) => { const l = this.chestOf ??= this.coats[n].ask([0.02, 0.33, 0.9], [0, 0, -1], ['chest', 'neck1']); return l ? now(A[n], l).at : spot(n, 'chest', [0, 0.32, 0.16]); }, paw: (n) => spot(n, 'shinFR', [-0.065, 0.10, 0.104]),
      onHead: (n, v) => room(P[n], P[n].onHead(...v)), onChest: (n, v) => room(P[n], P[n].onChest(...v)),
      /** The stethoscope: round the neck, from both ears down to one tube, and the disc in the hand or on the chest. */
      scope: (ears, neck, chest, disc, k) => { const p = P.daktar; this.tubes ??= [0, 1].map(() => { const m = c.tube.clone(); m.geometry = c.tube.geometry.clone(); m.frustumCulled = false; this.set.add(m); return m; }); const own = (m, a, b, slack, r, mid) => { const was = c.tube; c.tube = m; c.line('tube', a, b, slack, r, mid); c.tube = was; m.userData.on = true; }; void p; const join = [0, 1, 2].map((q) => mix(neck[0][q], neck[1][q], 0.5)); join[1] = chest[1] + 0.02; join[2] = chest[2] + 0.03; own(this.tubes[0], neck[0], join, 0, 0.0075, [neck[0][0] + 0.02, mix(neck[0][1], join[1], 0.5), join[2] + 0.035]); own(this.tubes[1], neck[1], join, 0, 0.0075, [neck[1][0] - 0.02, mix(neck[1][1], join[1], 0.5), join[2] + 0.035]); c.line('tube', join, [disc[0], disc[1], disc[2]], 0.03 * (1 - k) + 0.05 * k, 0.0075, k > 0.05 ? [mix(join[0], disc[0], 0.35), Math.min(join[1], disc[1] + 0.12), mix(join[2], disc[2], 0.6)] : [join[0], join[1] - 0.06, join[2] + 0.01]); void ears; c.put('disc', { at: k > 0.05 ? disc : [join[0], join[1] - 0.10, join[2] + 0.005], turn: k > 0.05 ? [2.0, 0.2, 0] : [Math.PI / 2, 0, 0], size: 1.5 }); if (k <= 0.05) c.line('tube', join, [join[0], join[1] - 0.10, join[2]], 0, 0.0075); },
    }; })();
  },

  /** Where the balls are that a touch meets. */
  touchable(s) {
    const { set, spots } = this, size = U.setSize.value, put = (n, v, r = BALLS[n]) => { spots[n] = v ? set.localToWorld(v) : null; this.touch.things.get(n).r = r * size; }; if (this.tubes) for (const m of this.tubes) { m.visible = !!m.userData.on; m.userData.on = false; }
    for (const n of PETS) { const a = this.A[n]; if (!s.pets[n] || !a.built) { put(n, null); continue; } const h = set.worldToLocal(a.body.joint.head.getWorldPosition(V())), c = set.worldToLocal(a.body.joint.chest.getWorldPosition(V())); put(n, h.lerp(c, 0.4)); } put('fish', s.fish ? V(...s.bowl) : null); for (const n of KIDS) { const p = this.P[n]; put(n, s.kids[n] && p.done ? V(...p.toRoom(V().setFromMatrixPosition(p.headTo))) : null); } put('board', s.board ? V(...s.board.at) : null);
  },
});

/** Nothing to see: it lets the lesson's own old sound (bark, meow, squawk) be heard at second `at` of its step, when the mouth opens. */
AFRAME.registerComponent('dulaar-call', {
  schema: { at: { default: 3 } }, init() { this.el.setObject3D('play', new THREE.Group()); },
  tick() { const s = stepSeconds() - this.data.at; if (s < 0) this.called = false; else if (!this.called) { this.called = true; if (s < 0.4 && this.el.object3D.visible) this.el.emit('performer-calls', { id: this.el.id }); } },
  remove() { this.el.removeObject3D('play'); },
});
