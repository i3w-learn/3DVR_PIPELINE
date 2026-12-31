/**
 * "The Greedy Dog" as one small film at a clear stream in a hill village, late in the afternoon: every step of
 * eng-lkg-story-greedy-dog, written by tools/build/storydog.js.
 *
 * Everything is a sum of the step's own second (lesson-seconds.js), so that Back, Next and Pause are always right; in the
 * first moment of a step it is mixed out of the last step going on.
 *
 *   puliya-acts.js      what happens, word by word, and where the view stands
 *   puliya-dog.js       the dog: how he stands and goes, his face     puliya-body.js  fur and eyes   puliya-rig.js  joints
 *   puliya-water.js     the water, its ripples, and the mirror picture
 *   puliya-place.js     banks, bridge, stones, green, the far valley   puliya-house.js  home
 *   puliya-friends.js   kingfisher, frog, snail, fish                  puliya-things.js bone, pot, leaf, earth, dust
 *   puliya-splash.js    the great splash, his bowl, the evening        puliya-khel.js   the game: five water lilies
 *   puliya-word.js      the words                                      puliya-stuff.js  small sums
 *
 * TOUCH. In every step dog, water and friends answer (phulwari-touch.js): at once, with a small act of their own, a second
 * touch with another. An answer is laid over what goes on anyway, so none can leave the story wrong.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { letGo, studioLight } from './finish-kit.js';
import { Touch, hold, swing } from './phulwari-touch.js';
import { Acts, BED, BOWL, CRUMB, DIG, FALL, LEAF, LIP, POT, SPOT, layActs, leafFlight, wet } from './puliya-acts.js';
import { letBodiesGo } from './puliya-body.js';
import { Dog } from './puliya-dog.js';
import { Bird, FROGSEAT, Fish, Frog, SNAILSEAT, Snail } from './puliya-friends.js';
import { House } from './puliya-house.js';
import { BEHIND, FRONT, Lilies, StreamKhel } from './puliya-khel.js';
import { NEAR, relay } from './puliya-near.js';
import { LONG, PERCH, Place, REEDS, ROCKS, ground, inside, rock } from './puliya-place.js';
import { blinks } from './puliya-rig.js';
import { Bowl, Evening, Splash, bubbles, spray } from './puliya-splash.js';
import { Bits, Bone, Leaf, Pot, Soil } from './puliya-things.js';
import { LEVEL, Water, setRings, shown } from './puliya-water.js';
import { Words } from './puliya-word.js';
import { TAU, U, V, after, allHere, blend, clamp01, during, letPicturesGo, mix, smooth, some } from './puliya-stuff.js';

/** Waves that follow a touch on the water: how much later, how strong. */
const WAVES = [[0.12, 1.0], [0.5, 0.95], [0.9, 0.75], [1.35, 0.5]];
/** The leaf's second answer: it stands up on its stalk and spins like a top, then lies down again as it lay. */
const leafTop = (t, [x, y, z], [, lying]) => { const k = hold(t, 0.22, 1.7, 0.6), turn = TAU * 3 * smooth(t / 2.3); return [[x + 0.05 * k * Math.sin(turn * 0.5), y + 0.1 * k + 0.02 * k * Math.abs(Math.sin(t * 5)), z + 0.03 * k * Math.sin(turn)], [mix(lying[0], Math.PI / 2, k), lying[1] + turn, mix(lying[2], 0, k)]]; };
const FLOW = 1.15, SIZE = 1.6, EYE = [0, 1.26, 0.22];

/** In these acts he lies at the edge, low over the water. */
const LOW = new Set(['look', 'greedy', 'splash', 'down']);

AFRAME.registerComponent('puliya', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; });
    const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set); this.light = studioLight(root, { color: '#ffc27a', strong: 2.0, from: [2.8, 2.0, -4.2], to: [0, 0.8, -1.8] });
    this.place = new Place(root, set); layActs(false); relay(LAID, false); this.laid = false; this.house = new House(set); this.water = new Water(set, (x, z) => LEVEL - ground(x, z)); this.dog = new Dog(set); this.dog.mirror(); this.bone = new Bone(set); this.pot = new Pot(set); this.leaf = new Leaf(set); this.soil = new Soil(set); this.bits = new Bits(set); this.splash = new Splash(set); this.bowl = new Bowl(set); this.evening = new Evening(this.light); this.lilies = new Lilies(set); this.game = new StreamKhel({ el: this.el, root }); this.asks = this.plan.steps.map((q, n) => (q.game ? n : -1)).filter((n) => n >= 0); this.bird = new Bird(set); this.frog = new Frog(set); this.snail = new Snail(set); this.fish = new Fish(set); this.words = new Words(root, this.plan.steps); this.acts = new Acts(this.plan);
    this.touch = new Touch(this.el); this.spots = {}; for (const [name, r] of [['dog', 0.42], ['water', 0.42], ['bird', 0.2], ['frog', 0.17], ['snail', 0.15], ['fish', 0.24], ['reeds', 0.32], ['pot', 0.24], ['leaf', 0.21], ['earth', 0.27], ['bone', 0.15], ['house', 1.1], ['bowl', 0.24], ['lily', 0.2], ['stones', 0.1]]) this.touch.add(name, r, (out) => { const p = this.spots[name]; return p ? out.set(...p) : false; });
    this.wetTouch(); this.stoneTouch(); this.boneTouch(); this.el.setObject3D('play', root);
  },
  /** The water is no ball but the whole surface: a ring begins where the finger was. */
  wetTouch() {
    const thing = this.touch.things.get('water'), under = ['fish', 'bone', 'lily'].map((n) => this.touch.things.get(n)), { set } = this, q = V(), flat = () => { const mesh = thing.el.getObject3D('mesh'); if (!mesh || mesh.userData.flat) return; mesh.userData.flat = true; mesh.raycast = ({ ray: line, far }, hits) => { const { origin, direction } = line; if (!thing.here || direction.y > -0.02) return; const k = (U.level.value - origin.y) / direction.y; if (k < 0 || k > far) return; /* a fish, the bone or a lily under the finger is meant, not the water over it */ if (under.some((u) => u.here && Math.sqrt(line.distanceSqToPoint(u.at)) < u.r)) return; /* nor a stone that stands in it */ if (ROCKS.some((e) => { set.localToWorld(q.copy(e.at)); const r = e.r * SIZE; return q.clone().sub(origin).dot(direction) < k + r && line.distanceSqToPoint(q) < (0.62 * r) ** 2; })) return; const point = origin.clone().addScaledVector(direction, k); set.worldToLocal(q.copy(point)); if (inside(q.x, q.z) > 0.02 && q.z > -2.6 && q.z < 2.2) hits.push({ distance: k, point, object: mesh }); }; };
    for (const n of ['object3dset', 'loaded']) thing.el.addEventListener(n, flat); this.wetAt = (point) => { set.worldToLocal(q.copy(point)); return [q.x, q.z]; };
    thing.el.addEventListener('click', (e) => { const last = thing.list.at(-1), point = e.detail?.intersection?.point; if (last) last.spot ??= point ? this.wetAt(point) : [...this.waterAt]; }); this.wetSpot = (at) => thing.list.find((l) => l.at === at)?.spot ?? this.waterAt;
    /** Where a pointer rests on the water. */
    this.wetRest = () => { for (const c of thing.over) { const p = c?.components?.raycaster?.getIntersection?.(thing.el)?.point; if (p) return this.wetAt(p); } return this.waterAt; };
  },
  /** The bone lies in the earth he digs: who points at the bone means the bone. */
  boneTouch() { const { el } = this.touch.things.get('earth'), bone = this.touch.things.get('bone'), first = () => { const mesh = el.getObject3D('mesh'); if (!mesh || mesh.userData.first) return; mesh.userData.first = true; const own = mesh.raycast; mesh.raycast = (ray, hits) => { if (!(bone.here && Math.sqrt(ray.ray.distanceSqToPoint(bone.at)) < bone.r * 1.2)) own.call(mesh, ray, hits); }; }; for (const n of ['object3dset', 'loaded']) el.addEventListener(n, first); },
  /** While a question stands its cards come first: a ray that meets a card meets nothing else, also not the water before it. */
  cardsFirst() { for (const { el } of this.touch.things.values()) { const mesh = el.getObject3D('mesh'); if (!mesh || mesh.userData.cards) continue; mesh.userData.cards = true; const own = mesh.raycast; mesh.raycast = (ray, hits) => { if (!this.game.under(ray.ray)) own.call(mesh, ray, hits); }; } },
  /** Every large stone answers, the one that was touched. */
  stoneTouch() {
    const thing = this.touch.things.get('stones'), { set } = this, q = V(), flat = () => { const mesh = thing.el.getObject3D('mesh'); if (!mesh || mesh.userData.flat) return; mesh.userData.flat = true; mesh.raycast = ({ ray: line, far }, hits) => { if (!thing.here) return; ROCKS.forEach((e, n) => { set.localToWorld(q.copy(e.at)); const r = e.r * SIZE * 0.9, along = q.clone().sub(line.origin).dot(line.direction); if (along <= 0 || along > far || Math.sqrt(line.distanceSqToPoint(q)) > r) return; const distance = along - r * 0.6; hits.push({ distance, point: line.at(distance, V()), object: mesh, stone: n }); }); }; };
    for (const n of ['object3dset', 'loaded']) thing.el.addEventListener(n, flat); const of = (hit) => hit?.stone ?? (hit?.point ? ROCKS.map((e, n) => [set.localToWorld(q.copy(e.at)).distanceTo(hit.point), n]).sort((a, b) => a[0] - b[0])[0][1] : 0);
    thing.el.addEventListener('click', (e) => { const last = thing.list.at(-1); if (last) last.stone ??= of(e.detail?.intersection); }); this.stoneOf = (at) => thing.list.find((l) => l.at === at)?.stone ?? 0; this.stoneRest = () => { for (const c of thing.over) { const hit = c?.components?.raycaster?.getIntersection?.(thing.el); if (hit) return of(hit); } return null; };
  },
  /** All that is heavy happens in the dark before step 1 (get-ready.js). */
  getReady(how) { this.dark = true; if (!this.game.cards.length) this.game.build(); return getReady(this, how, allHere).finally(() => { this.dark = false; }); },
  remove() {
    this.gone = true; for (const o of [this.evening, this.game, this.touch, this.dog, this.bird, this.frog, this.snail, this.light, this.words]) o.remove?.(); this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose(); } }); letBodiesGo(); letPicturesGo(); letGo(); this.el.removeObject3D('play');
  },

  /** On a screen the banks lie wide apart, in a headset near together (puliya-near.js). */
  lay(on) { this.laid = on; this.place.lay(on); this.water.lay(on); layActs(on); relay(LAID, on); this.houseAt ??= this.house.group.position.x; this.house.group.position.x = this.houseAt - (on ? 0.9 : 0); },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** Something of step `i` at second `t`, mixed out of the last step going on while the new one begins. */
  flow(i, t, of, over = FLOW) { const b = t < over ? this.origin(i) : null; return b ? blend(of(b.i, b.t + t), of(i, t), smooth(t / over)) : of(i, t); },
  /** Where the caption begins on this screen, as a slope below the middle: the view keeps feet and faces above it. */
  caption() { const c = this.el.sceneEl.camera, h = innerHeight, r = document.querySelector('#controls')?.getBoundingClientRect(), top = r?.height && r.top > h / 2 ? r.top : h; return c?.isPerspectiveCamera ? Math.max(0.35, Math.min(0.577, ((top - h / 2) / (h / 2)) * Math.tan(((c.fov / 2) * Math.PI) / 180))) : 0.577; },

  tick(time, delta) {
    const number = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = number - 1, t = stepSeconds(), dt = Math.min(0.1, Math.max(0, delta ?? 16) / 1000), clock = this.starts[i] + t, { sceneEl } = this.el, { set, acts, bits, touch, dog, spots } = this, act = this.plan.steps[i].act;
    if (this.now && this.now.i !== i) { this.last = this.now; touch.fresh(); } this.now = { i, t }; acts.lang = this.spoken(); const { game } = this; game.asIfWorn = this.asIfWorn; game.see(number, this.plan.steps[i], t, acts.lang); const stands = this.stands = game.stands(t); if (game.playing) this.cardsFirst(); this.light.tick?.(); touch.tick(dt);
    const worn = !!sceneEl.renderer?.xr?.isPresenting || this.asIfWorn; if ((this.since = (this.since ?? 9) + dt) > 0.4) { this.since = 0; const bar = this.caption(); this.barTo = bar; this.barNow ??= bar; } this.barNow += (this.barTo - this.barNow) * Math.min(1, dt * 5); if (this.dark) this.barNow = this.barTo; acts.bar = worn ? 0.577 : this.barNow; if (worn !== this.laid) this.lay(worn);
    // In a headset words and questions go with the height of the child's eyes, as they are when a step begins.
    if (!worn) this.rise = 0; else if (this.riseOf !== i) { this.riseOf = i; const { xr } = sceneEl.renderer, eyeY = (xr?.isPresenting ? xr.getCamera() : sceneEl.camera).matrixWorld.elements[13]; this.rise = Math.max(-0.3, Math.min(0.45, eyeY - 1.2)); }
    const eye = this.look ?? this.flow(i, t, (n, at) => acts.view(n, at, worn), worn ? 2.6 : FLOW); this.eyeAt = eye; set.scale.setScalar(SIZE); set.position.set(EYE[0] - eye[0] * SIZE, EYE[1] - eye[1] * SIZE, EYE[2] - eye[2] * SIZE); set.updateMatrixWorld(true);
    U.setAt.value.copy(set.position); U.setSize.value = SIZE; U.level.value = set.position.y + LEVEL * SIZE; U.beat.value = clock; { const s = act === 'splash' ? t - acts.at(i, 'splash') : -1; U.burst.value.set(FALL[0], FALL[1], s >= 0 && s < 8 ? s : -1, 30); } this.evening.show(this.dark ? 0 : this.flow(i, t, (n, at) => acts.evening(n, at), 0.9)); U.wind.value = 0.6 + 0.35 * Math.sin(clock * 0.37) + 0.2 * Math.sin(clock * 0.91);
    const w = { child: eye, clock }, answers = (name) => { const l = []; touch.of(name, (n, s, at) => l.push([n, s, at])); return l; }, rings = [];

    /* the dog */
    let p = this.pose ? { ...this.pose } : this.flow(i, t, (n, at) => acts.dog(n, at, w), 0.5); this.low = LOW.has(act); if (game.playing && this.low) { const q = t - game.yours; p = acts.up(p, during(t, game.yours + 0.1, game.right + 2.4, 0.5) * (1 - 0.9 * during(q, 3.0, 4.5, 0.4)), w, 0.12); } this.glad(p, t - game.right); p = this.answer(p, answers('dog'), answers('bone'), act === 'bone' ? answers('earth') : []); dog.u.warm.value = 0.55 * touch.warm('dog'); dog.show(p, { clock, lid: p.eyes.lid > 0.1 ? 0 : blinks(clock, 1) * (1 - clamp01(p.open)), child: eye }); this.p = p;
    /* the bone, the pot, the leaf, the earth */
    const shaken = answers('bone').reduce((s, [n, a]) => s + (n ? 0.5 * swing(a, 4, 2.4) : 0), 0), b = acts.boneAt(i, t); if (b && b.mouth === 0 && act === 'bone') for (const [n, a] of answers('bone')) { /* still in the earth: it rocks, and the second time it jumps a little */ b.turn = [b.turn[0], b.turn[1] + 0.3 * swing(a, 2.4, 2), b.turn[2] + 0.35 * swing(a, 2.4, 2)]; b.at = [b.at[0], b.at[1] + (n ? 0.09 : 0.025) * Math.max(0, Math.sin(Math.PI * clamp01(a / 0.36))), b.at[2]]; } this.bone.show(dog, b && { ...b, swing: (b.swing ?? 0) + shaken }); this.bone.seems(acts.seems(i, t)); { const over = wet; const here = worn && this.low ? 1 - stands : 1; /* in a headset the cards lie on the water before him: his picture goes while they are there */ for (const m of dog.twins) shown(m, over(p.x) * here); shown(this.bone.twin, over(this.bone.at.x)); } for (const m of this.bird.twins) shown(m, act === 'moral' ? 0 : act === 'sad' ? 1 - after(t, acts.at(i, 'walked') + 0.6, 0.3) : this.low ? 1 - stands : 1); bits.begin(); this.things(i, t, clock, act, answers, p, rings);
    /* the friends */
    this.friends(i, t, clock, act, answers, rings, p);
    // Now and then a fish touches the water from below: a small ring, always at the same seconds.
    { const n = Math.floor(clock / 5.3), age = clock - n * 5.3 - 1; if (age > 0) rings.push([-0.5 + 1.1 * some(n, 91), -0.7 - 0.9 * some(n, 92), age, 0.3]); } for (const [n, a, at] of answers('water')) { const s = this.wetSpot(at); rings.push([s[0], s[1], a, n ? 1.15 : 0.95]); for (const [later, much] of WAVES) { const back = LOW.has(act); rings.push([back ? mix(s[0], this.p.x + 0.3, 0.7) : s[0], back ? 0.42 : s[1], a - later, much]); } /* waves come back from the posts, softer and softer: the other dog wobbles for two seconds, then he is whole again */ if (n) { rings.push([s[0] + 0.12, s[1] + 0.08, a - 0.22, 0.7]); bits.drops(a, s, { many: 16, high: 1.15, wide: 0.4, size: 0.013 }); } else bits.drops(a, s, { many: 6, high: 0.75, wide: 0.22, size: 0.01 }); }
    // Stones: one that is touched rocks; the second time it hops and plops back.
    { const moved = new Map(); for (const [n, a, at] of answers('stones')) { const e = this.stoneOf(at), was = moved.get(e) ?? [0, 0], up = n ? 0.07 * Math.max(0, Math.sin(Math.PI * clamp01(a / 0.42))) : 0; moved.set(e, [was[0] + 0.16 * swing(n ? a - 0.4 : a, 2.6, 2.4), was[1] + up]); const { x, z } = ROCKS[e], side = x > 0.04 * z ? -1 : 1, spot = [x + side * ROCKS[e].r * 0.8, z]; if (Math.abs(x) < 1.5) { rings.push([...spot, a - (n ? 0.4 : 0.05), n ? 0.9 : 0.55]); if (n) bits.drops(a - 0.4, spot, { many: 12, high: 0.85, wide: 0.28, size: 0.011 }); } bits.puff(a - (n ? 0.4 : 0), [x, ROCKS[e].at.y - ROCKS[e].r * 0.3, z + ROCKS[e].r * 0.5], { many: 5, size: 0.05, wide: ROCKS[e].r, high: 0.04, strong: 0.3 }); } for (const e of this.rocked ?? []) if (!moved.has(e)) rock(e, 0, 0); for (const [e, [tilt, lift]] of moved) rock(e, tilt, lift); this.rocked = [...moved.keys()]; const e = touch.warm('stones') > 0.01 ? this.stoneRest() ?? this.warmStone : null; if (e !== null && e !== undefined) { this.warmStone = e; const q = ROCKS[e].at; bits.halo([q.x, q.y + 0.02, q.z + 0.05], 0.4, touch.warm('stones')); } }
    // The lilies: those that were won stay open.
    { const own = this.asks.indexOf(i), before = this.asks.filter((n) => n < i).length, sway = (n) => answers('lily').reduce((s, [q, a]) => s + (q ? 1.4 : 0.8) * swing(a - 0.05 * (n % 5), q ? 2.0 : 1.4, 1.2), 0); this.lilies.show(clock, (n) => (own >= 0 ? game.has(n, own, t) : n < before ? 1 : 0), U.dusk.value, bits, sway); }
    if (worn && this.low && game.playing) for (const [later, much] of [[-0.1, 1.4], [0.15, 1.1], [0.45, 0.8]]) rings.push([-0.1, 0.62, t - game.yours - later, much]);
    setRings(rings); this.planks(p); bits.end(); this.touchable(i, t, act, p, answers);
    /* the words */
    this.words.begin(); this.words.worn = worn; this.words.rise = this.rise; const old = t < 0.55 ? this.origin(i) : null; if (old && old.i !== i) this.words.say(old.i, acts.word(old.i), old.t + t, after(t, 0, 0.45), clock); this.words.say(i, acts.word(i), t, game.speaks(t), clock);
    { const own = this.asks.indexOf(i), n = Math.max(0, own), [x, z] = (this.low ? FRONT : BEHIND)[n], goal = set.localToWorld((this.goal ??= V()).set(x, LEVEL + 0.05, z)); game.lift = act === 'down' ? 0.1 : this.low ? 0.045 : 0; game.aside = worn ? 0 : act === 'down' ? -0.11 : act === 'moral' ? -0.1 : act === 'splash' ? -0.07 : 0; game.show(t, dt, { at: worn ? { x: act === 'moral' ? -0.98 : 0.98, y: 2.44 + this.rise, z: -2.2, size: 1.05 } : PLATE, goal, bar: acts.bar }); }
    if (this.dark && t === 0) this.root.traverse((o) => { if (o !== this.root) o.visible = true; }); // still behind the black: all is drawn once, so that nothing has its first time in the story
  },

  /** The right card: he is glad with the child, `s` seconds ago; when he is sad only his ears and his tail tell it. */
  glad(p, s) { if (!(s > 0) || s > 2.2) return; const k = hold(s, 0.14, 1.3, 0.6), act = this.plan.steps[this.now.i].act, much = this.low ? 0.45 : 1; p.wag = Math.max(p.wag, k * mix(0.5, 1, much)); p.quick = Math.max(p.quick, 0.7 * k); p.earL = blend(p.earL, [0, 0, -1.4], k); p.earR = blend(p.earR, [0, 0.02, 0], k); p.tail = blend(p.tail, [1.0, 1.4, 0], k * (this.low ? 0.6 : 1)); p.smile = mix(p.smile, 0.8, k * much); p.brow = blend(p.brow, [0.4, 0.5], k); if (!this.low && act !== 'bone') p.eyes = { ...p.eyes, happy: 1, lid: Math.max(p.eyes.lid, 0.95 * hold(s - 0.1, 0.12, 0.8, 0.25)) }; },
  /** What a touch adds to the dog. On him: he tilts his head and pricks his ears; the second time he laughs and his whole back half wags. */
  answer(p, dog, bone, earth) {
    for (const [n, s] of dog) if (n) { const k = hold(s, 0.12, 1.3, 0.5); p.eyes = { ...p.eyes, happy: 1, lid: Math.max(p.eyes.lid, k), soft: Math.max(p.eyes.soft, 0.4 * k) }; p.quick += 0.8 * k; p.side += 0.12 * Math.sin(s * TAU * 3) * k; p.smile = mix(p.smile, 1, k); p.y += (this.low ? 0.006 : 0.022) * Math.abs(Math.sin(s * Math.PI * 2.6)) * k; p.squash += 0.2 * k * (1 - Math.abs(Math.sin(s * Math.PI * 2.6))); { const w = (this.low ? 0.4 : 1) * swing(s, 2.6, 1.2); p.lag = [p.lag[0] - 0.3 * w, p.lag[1], p.lag[2] + 0.5 * w]; } } else { const k = hold(s, 0.18, 1.5, 0.5), nod = 0.05 * swing(s, 1.6, 1.4); p.head = [p.head[0], p.head[1] + nod, p.head[2] + (this.low ? -0.36 : 0.42) * k]; p.earL = [p.earL[0], p.earL[1], mix(p.earL[2], -1.5, k)]; p.earR = blend(p.earR, [0, 0.03, 0], k); p.eyes = { ...p.eyes, wide: Math.max(p.eyes.wide, 0.6 * k) }; p.brow = [Math.max(p.brow[0], 0.5 * k), Math.max(p.brow[1], 0.5 * k)]; p.wag += 0.5 * k; }
    for (const [n, s] of bone) { const k = hold(s, 0.12, 0.9, 0.4); p.head = [p.head[0] + (n ? 0.16 * swing(s, 3.2, 2) : 0), p.head[1] - (n ? 0 : 0.12 * k), p.head[2]]; p.brow = [p.brow[0], Math.max(p.brow[1], 0.6 * k)]; p.quick += 0.4 * k; p.lag = [p.lag[0], p.lag[1] + (n ? 0.5 * swing(s, 3.2, 2) : 0), p.lag[2]]; }
    // On the earth: one paw digs once more, or both.
    for (const [n, s] of earth) { const k = hold(s, 0.12, 0.75, 0.3), low = p.y < 0.03 ? k : 0; p.paws = p.paws.map((q, l) => { if (l > 1 || (l === 1 && !n)) return q; const f = (s * 3 + l * 0.5) % 1, back = f < 0.5 ? smooth(f * 2) : 1 - smooth(f * 2 - 1), to = [q[0], f < 0.5 ? 0.0 : 0.07 * Math.sin((f - 0.5) * TAU), mix(0.27, 0.14, back), 0.5 * (1 - back)]; return blend(q, to, low); }); p.head = [p.head[0], p.head[1] + 0.12 * low, p.head[2]]; }
    return p;
  },

  things(i, t, clock, act, answers, p, rings) {
    const { acts, bits, soil, pot, leaf, touch } = this, c = (n) => acts.at(i, n), y0 = ground(...DIG);
    // Dust: under the tail that beats the planks, under running feet, where he lands.
    if (act === 'hello') { const s = c('story'); for (let n = 0; n < 9; n += 1) { const at = s + n / 2.3; bits.puff(t - at, [SPOT.sit[0] - 0.3, 0.06, -0.17], { many: 6, size: 0.05, wide: 0.12, high: 0.07, long: 0.8, strong: 0.42, seed: n * 9 }); } bits.puff(t - 2.1, [SPOT.sit[0] - 0.08, 0.06, -0.02], { many: 9, size: 0.06, wide: 0.2, high: 0.05, strong: 0.4 }); }
    if (act === 'hungry') { for (let n = 0; n < 6; n += 1) bits.puff(t - 0.75 - n * 0.17, [SPOT.bank[0] + 0.65 * (1 - clamp01(n / 5)), 0.01, 0.05], { many: 5, size: 0.07, wide: 0.1, high: 0.06, long: 0.9, strong: 0.45, seed: n * 7 }); bits.puff(t - c('here') - 0.05, [POT[0] + 0.05, 0.02, POT[1]], { many: 8, size: 0.05, wide: 0.12, high: 0.05, strong: 0.45 }); bits.puff(t - c('there') - 0.2, [LEAF[0], 0.02, LEAF[1]], { many: 9, size: 0.06, wide: 0.16, high: 0.08, strong: 0.5, way: [0.3, -0.05] }); }
    soil.begin(); const digs = answers('earth'); if (act === 'bone') {
      const f = c('found'), b = c('bone'), h = c('happy'), back = 0.98 + Math.PI; soil.dug(DIG[0], DIG[1], back, 0.25 + 0.6 * clamp01(t / f) + 0.15 * after(t, b, 0.4)); for (let n = -3; n < 18; n += 1) { const at = (n + 0.42) / 6; if (at < f) { soil.fly(t - at, [DIG[0], y0 + 0.02, DIG[1]], back + 0.35 * (n % 2 ? 1 : -1), 11, n * 5 + 50, { high: 1.12, fast: 2.3 }); if (n % 2) bits.puff(t - at, [DIG[0] - 0.05, y0 + 0.02, DIG[1] - 0.04], { many: 5, size: 0.07, wide: 0.16, high: 0.14, long: 0.8, strong: 0.38, seed: n + 60, hue: '#b98f63' }); } }
      soil.fly(t - b + 0.28, [DIG[0] + 0.05, y0 + 0.02, DIG[1]], 1.7, 18, 300, { high: 1.2, fast: 1.3 }); bits.sparks(t - b - 0.05, [DIG[0], y0 + 0.13, DIG[1] + 0.03], { many: 11, wide: 0.17, size: 0.05 }); const g = during(t, b + 0.15, b + 1.15, 0.3); bits.gleam([DIG[0] + mix(-0.07, 0.08, clamp01((t - b - 0.15) / 1)), y0 + 0.1, DIG[1] + 0.06], g * Math.sin(Math.PI * clamp01((t - b - 0.1) / 1.1)), 0.09); for (let n = 0; n < 7; n += 1) bits.puff(t - h - 0.32 - n / 2.15, [p.x, 0.01, p.z + 0.02], { many: 8, size: 0.06, wide: 0.24, high: 0.05, long: 0.8, strong: 0.45, seed: n * 11 });
    } else if (act === 'bridge') soil.dug(DIG[0], DIG[1], 0.98 + Math.PI, 1 - after(t, 0, 0.1) * 0);
    for (const [n, s] of digs) { const m = n ? 4 : 2; for (let q = 0; q < m; q += 1) soil.fly(s - 0.05 - q * 0.15, [DIG[0], y0 + 0.02, DIG[1]], 0.98 + Math.PI + 0.5 * (q % 2 ? 1 : -1), n ? 12 : 9, 400 + q * 7, { high: n ? 1.35 : 1.1, fast: n ? 2.3 : 1.7 }); bits.puff(s, [DIG[0], y0 + 0.02, DIG[1]], { many: n ? 14 : 8, size: 0.08, wide: 0.2, high: 0.12, strong: 0.45, hue: '#b98f63' }); } soil.end();
    // In the mouth the bone gleams when it is touched, and when he sees the other one's.
    const at = this.bone.at, shine = answers('bone').reduce((s, [, a]) => Math.max(s, Math.sin(Math.PI * clamp01(a / 0.9))), 0), saw = act === 'look' ? Math.sin(Math.PI * clamp01((t - c('bone')) / 1.1)) : 0; if (this.bone.mesh.visible && at) { const k = shine; bits.gleam([at.x + 0.09, at.y + 0.02, at.z + 0.05], k, 0.07); if (saw > 0.01) { const { x: ex, y: ey, z: ez } = this.set.worldToLocal(this.el.sceneEl.camera.getWorldPosition(this.o2 ??= V())), my = 2 * LEVEL - at.y, q = (ey - LEVEL) / (ey - my); bits.gleam([mix(ex, at.x + 0.09, q), LEVEL + 0.006, mix(ez, at.z + 0.03, q)], saw * 0.7, 0.035); } }
    // The bark, the splash, the bone that sinks.
    if (act === 'greedy') { const a = c('want'), z = c('too') - 0.12, f = t - z; for (const n of [0.12, 0.62, 1.15]) if (a + n < c('too') + 0.2) rings.push([-0.17, 0.33, t - a - n, 0.6]); rings.push([0.2, 0.5, t - c('bigger') + 0.2, 0.5]); if (f > -0.5 && f < 0.32) { const k = smooth((f + 0.5) / 0.5), y = LIP[1] - (f > 0 ? 1.4 * f * f : 0.006 * k); if (y > LEVEL) { bits.soft.add(LIP[0], y, LIP[2], 0.017 * k, 0.026 * k, '#e4f5fb', 0.95, 0); bits.gold.add(LIP[0] - 0.003, y + 0.004, LIP[2] + 0.003, 0.008 * k, 0.008 * k, '#ffffff', 0.9, 0); } } rings.push([LIP[0], LIP[2], f - 0.27, 0.85], [LIP[0], LIP[2], f - 0.52, 0.5]); }
    const s = act === 'splash' ? t - c('splash') : -1; this.splash.show(s, FALL, 1.1); if (s >= 0) { spray(bits, s, FALL, 1.1); for (const [later, much] of BREAK) rings.push([FALL[0], FALL[1], s - later, much]); for (const [n, x0, z0] of [[0.75, 0.02, 0.5], [1.05, -0.12, 0.46], [1.3, 0.12, 0.55]]) { rings.push([x0, z0, s - n, 0.45]); } for (let n = 0; n < 5; n += 1) bubbles(bits, s - 0.3 - n * 0.5, this.bone.at, 6, n * 7 + 3); }
    if (act === 'down') { for (const n of ['down1', 'down2', 'down3']) { const a = acts.boneAt(i, c(n) + 0.2).at; bubbles(bits, t - c(n) - 0.05, a, 8, n.length + n.charCodeAt(4)); } rings.push([-0.17, 0.33, t - c('reflection') - 0.86, 0.5], [-0.17, 0.33, t - c('reflection') - 1.15, 0.35]); const land = c('down3') + 0.42, y = ground(...BED); for (const q of [0, 1]) bits.puff(t - land - 0.06 * q, [BED[0], y + 0.012, BED[1]], { many: 12, size: 0.085, wide: 0.17 + 0.05 * q, high: 0.05, long: 1.7, strong: 0.55, seed: 500 + q * 13, hue: '#c9d2a0' }); }
    for (const [n, a] of answers('bone')) if (act === 'down' || act === 'sad') { bubbles(bits, a, [this.bone.at.x, this.bone.at.y + 0.02, this.bone.at.z], n ? 16 : 8, n * 9 + 70); if (n) bits.puff(a, [BED[0], ground(...BED) + 0.012, BED[1]], { many: 10, size: 0.07, wide: 0.16, high: 0.05, long: 1.3, strong: 0.5, hue: '#c9d2a0' }); }
    // At home: his bowl, one roti, a piece of it for the bird.
    { const home = act === 'moral' || act === 'sad', push = answers('bowl').reduce((q, [n, a]) => q + (n ? 0.22 : 0.12) * swing(a, 2.2, 1.6), 0); this.bowl.show(home ? [BOWL[0], ground(BOWL[0], BOWL[2]), BOWL[2]] : null, act === 'moral' ? acts.crumb(i, t) : home ? acts.crumb(this.plan.steps.length - 1, 0) : null, { tip: push }); for (const [n, a] of answers('bowl')) bits.sparks(a, [BOWL[0], 0.12, BOWL[2]], { many: n ? 12 : 7, wide: 0.16, size: 0.04, long: 1.2 }); if (act === 'moral') { const j = acts.shares(i) + 1.4; for (let n = 0; n < 9; n += 1) bits.puff(t - j - n / 2.1, [p.x - 0.12, 0.02, p.z - 0.3], { many: 6, size: 0.06, wide: 0.13, high: 0.07, long: 0.8, strong: 0.4, seed: n * 9 }); } }
    // Pot and leaf.
    const rolled = answers('pot').reduce((s, [n, a]) => s + (n ? 0.55 * swing(a, 0.75, 1.0) : 0.3 * swing(a, 1.5, 1.4)), 0); pot.show(POT[0], POT[1], POT[2], acts.potRoll(i, t) + rolled); pot.group.visible = this.dark || Math.abs(POT[0] - this.eyeAt[0]) < 1.6 * (this.eyeAt[2] - POT[1]); /* not where nobody can see it */ for (const [n, a] of answers('pot')) bits.puff(a, [POT[0], 0.02, POT[1] + 0.05], { many: n ? 12 : 7, size: 0.06, wide: 0.17, high: 0.06, strong: 0.45 });
    const lies = acts.leafAt(i, t), up = answers('leaf').at(-1), rest = [LEAF[0], ground(...LEAF) + 0.012, LEAF[1]], way = lies && up && up[1] < 2.6 ? (up[0] ? leafTop(up[1], rest, leafFlight(9, rest, true)) : leafFlight(up[1], rest, true)) : lies; leaf.show(...(way ?? [[0, 0, 0], [0, 0, 0]]), Boolean(way));
    this.house.show(clock, (act === 'bridge' ? 0.5 * during(t, c('home') - 0.1, c('home') + 1.6, 0.4) : 0) + answers('house').reduce((s, [n, a]) => s + 0.7 * hold(a, 0.15, n ? 1.6 : 0.8, 0.6) * (n ? 0.6 + 0.4 * Math.sin(a * 9) : 1), 0)); for (const [name, size] of [['bird', 0.42], ['frog', 0.3], ['snail', 0.26], ['fish', 0.34], ['pot', 0.5], ['leaf', 0.32], ['earth', 0.5], ['bone', 0.32], ['reeds', 0.7]]) { const k = touch.warm(name), s = this.spots[name]; if (k > 0.01 && s) { const q = this.set.worldToLocal(V(...s)); bits.halo([q.x, q.y, q.z + 0.02], size, k); } }
    { const k = touch.warm('water'); if (k > 0.01) { const [x, z] = this.wetRest(); bits.halo([x, LEVEL + 0.02, z], 0.5, k); } }
  },

  friends(i, t, clock, act, answers, rings, p) {
    const { bird, frog, snail, fish, bits, place, acts } = this, f = [p.x + 0.35 * Math.sin(p.yaw), p.y + 0.6, p.z + 0.35 * Math.cos(p.yaw)], look = V(...f), side = (n) => { const a = this.plan.steps[n].act; return /hello|hungry|bone/.test(a) ? 'lane' : a === 'bridge' ? 'middle' : 'home'; }, from = this.origin(i), k = from && t < 1.9 ? clamp01((t - 0.15) / 1.7) : 1, a0 = PERCH[side(from ? from.i : i)], a1 = PERCH[side(i)];
    let flap = 0, bow = 0, hop = 0, flight = null; for (const [n, s] of answers('bird')) { if (n) flight = s; else { flap = Math.max(flap, hold(s, 0.12, 0.75, 0.25)); bow += 0.8 * swing(s, 1.4, 1.5); hop = Math.max(hop, Math.abs(Math.sin(s * Math.PI * 2.4)) * hold(s, 0.05, 0.7, 0.2)); } } let perch = { from: a0, to: a1, k: a0 === a1 ? 1 : k }; if (act === 'moral') { const s = acts.shares(i) + 0.75, down = [CRUMB[0] - 0.11, ground(CRUMB[0] - 0.11, CRUMB[2]) + 0.0, CRUMB[2] + 0.01], q = clamp01((t - s) / 0.95); perch = t < s ? { from: PERCH.stone, to: PERCH.gate, k: clamp01((t - 0.75) / 0.95), face: -0.8 } : { from: PERCH.gate, to: down, k: q, face: 1.2 }; const peck = t - s - 1.1; if (peck > 0) bow += 1.5 * Math.max(0, Math.sin(peck * TAU * 1.25)) ** 2 * (Math.floor(peck * 1.25) % 4 < 2 ? 1 : 0); } if (act === 'sad') { const s = c9(this) + 0.7; perch = { from: PERCH.home, to: PERCH.stone, k: clamp01((t - s) / 1.2), face: -0.5 }; } bird.show(clock, look, { perch, flap, bow, hop, flight, wide: act === 'hungry' || act === 'bone' ? -0.35 : act === 'sad' ? 0.5 : 1 }); this.touch.things.get('bird').r = bird.air > 0.05 ? 0.36 : 0.23; /* on the wing he is easier to catch */ if (flight !== null) bits.drops(flight - 1.5, [0.85, -0.05], { many: 5, high: 0.5, wide: 0.15, size: 0.008 });
    const seat = FROGSEAT; let leap = null, jump = null, puff = Math.max(0, Math.sin(clock * 0.55)) ** 12 * 0.7; for (const [n, s] of answers('frog')) { if (n) leap = s; else { jump = s; puff = Math.max(puff, hold(s - 0.6, 0.15, 0.9, 0.3)); } } for (const r of frog.show(clock, seat, { leap, hop: jump, puff })) { rings.push(r); bits.drops(r[2], [r[0], r[1]], { many: 9, high: 0.8, wide: 0.25, size: 0.01 }); }
    let shy = 0, tall = 0; for (const [n, s] of answers('snail')) { if (n) tall = Math.max(tall, hold(s, 0.35, 2.2, 0.6)); else shy = Math.max(shy, hold(s, 0.14, 1.3, 0.9)); } snail.show(clock, SNAILSEAT, { shy, tall });
    const home = this.flow(i, t, (n, at) => (/hello|bridge/.test(this.plan.steps[n].act) ? [0.3, -0.8] : this.plan.steps[n].act === 'look' ? [0.66, 0.34] : this.plan.steps[n].act === 'splash' ? [-0.1, -0.7] : this.plan.steps[n].act === 'down' ? blend([0.75, -0.1], [0.62, 0.4], after(at, acts.at(n, 'down3') + 0.9, 2.2)) : [0.62, 0.4]), 2); if (this.low && this.game.playing) { const k3 = during(t, this.game.yours - 0.6, this.game.right + 2, 1.6); home[0] = mix(home[0], 0.1, k3); home[1] = mix(home[1], -0.75, k3); } const darts = [], calls = []; for (const [n, s] of answers('fish')) { if (!n) darts.push(s); else rings.push([this.fish.all[0].at.x, this.fish.all[0].at.z, s - 0.1, 0.6]); if (n) bits.drops(s - 0.1, [this.fish.all[0].at.x, this.fish.all[0].at.z], { many: 8, high: 0.85, wide: 0.2, size: 0.01 }); } for (const [n, s, at] of answers('water')) { if (n) calls.push([this.wetSpot(at), hold(s - 0.4, 0.9, 2.4, 0.9)]); else darts.push(s); } fish.show(clock, home, { darts, calls });
    // Reeds bend when a hand goes through them; the second time their down flies off.
    const o = this.o ??= new THREE.Object3D(); REEDS.forEach(([x, z, s], n) => { let bend = 0; if (this.reed === n) for (const [q, a] of answers('reeds')) bend += (q ? 0.16 : 0.26) * swing(a, 1.1, 1.0); o.position.set(x, Math.max(ground(x, z), LEVEL - 0.1) - 0.01, z); o.rotation.set(bend * 0.3, n * 1.3, 0); o.rotateOnWorldAxis(FORE, -bend); o.scale.setScalar(s); o.updateMatrix(); place.reeds.setMatrixAt(n, o.matrix); }); place.reeds.instanceMatrix.needsUpdate = true; for (const [n, a] of answers('reeds')) if (n && this.reed !== undefined) { const [x, z, s] = REEDS[this.reed]; for (let q = 0; q < 14; q += 1) { const k2 = clamp01(a / (2.4 + some(q, 7))); if (k2 <= 0 || k2 >= 1) continue; bits.soft.add(x + 0.1 * (some(q, 1) - 0.5) + 0.7 * k2 * (0.4 + some(q, 2)), 0.72 * s + 0.35 * k2 * some(q, 3) + 0.03 * Math.sin(a * 4 + q), z + 0.1 * (some(q, 4) - 0.5) + 0.2 * k2, 0.016, 0.016, '#fff8ea', 0.95 * smooth(k2 * 8) * (1 - smooth((k2 - 0.7) / 0.3)), q); } }
  },

  /** Each plank gives a little under the paws that stand on it. */
  planks(p) {
    const { bridge } = this.place, feet = []; if (Math.abs(p.x) < LONG + 0.4) { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); for (const [x, y, z] of p.paws) feet.push([p.x + x * c + z * s, p.z + z * c - x * s, clamp01(1 - (y + Math.max(0, p.y - 0.06)) / 0.03)]); } bridge.show((n, x) => { let d = 0, tip = 0; for (const [fx, fz, w] of feet) { const k = smooth(1.35 - Math.abs(fx - x) / bridge.step) * w * (Math.abs(fz) < 0.32 ? 1 : 0); d += 0.0045 * k; tip += 0.05 * k * (fz / 0.24); } return [Math.min(0.012, d), Math.max(-0.05, Math.min(0.05, tip))]; });
  },

  /** What can be touched now, and where it is in the room: only what is seen. */
  touchable(i, t, act, p) {
    const { set, spots, frog, bird, snail, fish, acts } = this, cam = this.el.sceneEl.camera, put = (name, at) => { if (!at) { spots[name] = null; return; } const q = set.localToWorld(V(...at)); if (cam && !this.el.sceneEl.renderer?.xr?.isPresenting) { const n = q.clone().project(cam); if (n.z > 1 || Math.abs(n.x) > 1.02 || n.y > 1.02 || n.y < -0.72) { spots[name] = null; return; } } spots[name] = [q.x, q.y, q.z]; }, ahead = (d) => [p.x + Math.sin(p.yaw) * d, p.z + Math.cos(p.yaw) * d], c = (n) => acts.at(i, n);
    const [dx, dz] = ahead(0.08); put('dog', [dx, p.y + 0.42, dz]); this.waterAt = LOW.has(act) ? [0.1, 0.42] : act === 'bridge' ? [0.05, 0.62] : [0.12, 0.6]; { const q = set.localToWorld(V(this.waterAt[0], LEVEL - 0.05, this.waterAt[1])); spots.water = act === 'moral' ? null : [q.x, q.y, q.z]; } const arr = (v) => [v.x, v.y, v.z];
    put('bird', arr(bird.at)); put('frog', arr(frog.at)); put('snail', arr(snail.at)); put('fish', arr(fish.all[0].at)); put('pot', act === 'hungry' || act === 'bone' ? [POT[0], 0.11, POT[1]] : null); put('leaf', act === 'hungry' && t < c('there') - 0.2 ? [LEAF[0], 0.03, LEAF[1]] : null); put('earth', act === 'bone' ? [DIG[0], 0.03, DIG[1]] : null); put('bone', this.bone.mesh.visible && (act !== 'bone' || t > c('found') + 0.1) ? arr(this.bone.at) : null); put('house', act === 'bridge' || act === 'sad' || act === 'moral' ? [NEAR.on ? 3.7 : 4.6, 0.8, -4.1] : null); put('lily', this.low || act === 'sad' ? [0.74, LEVEL + 0.04, 0.7] : act === 'moral' || act === 'hungry' || act === 'bone' ? [0.22, LEVEL + 0.06, -1.42] : null); put('stones', [ROCKS[0].at.x, ROCKS[0].at.y, ROCKS[0].at.z]); spots.stones ??= [0, -5, -9]; put('bowl', act === 'moral' ? [BOWL[0], 0.07, BOWL[2]] : null);
    // The reeds that are nearest to the middle of the picture.
    const list = act === 'hungry' || act === 'bone' || act === 'look' ? [0] : act === 'hello' ? [2] : act === 'moral' || act === 'sad' ? [2] : [0, 2]; this.reed = list[0]; const [x, z, s] = REEDS[this.reed]; put('reeds', [x, 0.42 * s, z]);
  },
});
/** The snail and the lilies of the stream in a headset (puliya-near.js). */
const LAID = [[SNAILSEAT, [0.8, 0.022, 0.12]], ...[...FRONT, ...BEHIND].map((l) => [l, null, 1])];
/** When he begins to walk home. */
const c9 = (c) => c.acts.at(c.now.i, 'walked');
/** Where the question is written: in the calm air where the word stood. */
const PLATE = { x: 1.2, y: 2.5, z: -2.2, size: 1.22 };
/** The rings of the great splash: how much later, how strong. */
const BREAK = [[0, 1.9], [0.16, 1.7], [0.36, 1.5], [0.6, 1.25], [0.9, 1.0], [1.3, 0.8], [1.8, 0.6]];
const FORE = new THREE.Vector3(0, 0, 1);
