/**
 * "The Thirsty Crow" as one small film in a village well yard in the heat of May: every step of
 * eng-lkg-story-thirsty-crow, written by tools/build/storycrow.js.
 *
 * Everything is a sum of the step's own second (lesson-seconds.js), so that Back, Next and Pause
 * are always right; in the first moment of a step it is mixed out of the last step going on.
 *
 *   dopahar-acts.js     what the crow and the squirrel do, word by word; where the view stands
 *   dopahar-crow.js     the crow: feathers, wings, face      dopahar-gilahri.js  the squirrel
 *   dopahar-plume.js    how feathers are made            dopahar-roan.js     how fur is made
 *   dopahar-pot.js      the pot, the water in it, the pebbles
 *   dopahar-yard.js     ground, wall, stone, tap, trough     dopahar-tree.js     tree and grass
 *   dopahar-far.js      sky, sun, fields, palms, the heat    dopahar-bits.js     dust, drop, leaf
 *   dopahar-kankar.js   the pebbles on their way, and how high the water stands
 *   dopahar-khel.js     what is asked: three cards, five shining pebbles
 *   dopahar-word.js     the words in the sky                 dopahar-touch.js    what answers a touch
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { letGo, studioLight } from './finish-kit.js';
import { forgetNoise } from './manghar-sky.js';
import { Acts } from './dopahar-acts.js';
import { Bits } from './dopahar-bits.js';
import { Crow, stand } from './dopahar-crow.js';
import { distance, shimmer, sky, thorn, thornShadow } from './dopahar-far.js';
import { Gilahri, sit } from './dopahar-gilahri.js';
import { forgetDown } from './dopahar-plume.js';
import { forgetFur } from './dopahar-roan.js';
import { Kankar } from './dopahar-kankar.js';
import { CrowKhel } from './dopahar-khel.js';
import { HEAP, Pot, TOP } from './dopahar-pot.js';
import { Evening } from './dopahar-shaam.js';
import { SEAT, U, after, blend, clamp01, during, freshNoise, mix, smooth, wave } from './dopahar-stuff.js';
import { Green, boughs } from './dopahar-tree.js';
import { Touches, on } from './dopahar-touch.js';
import { Words } from './dopahar-word.js';
import { ground, solids } from './dopahar-yard.js';

const FLOW = 1.1;
/** Only what is low throws a shadow: the boughs, whose leaves are light, would lie on the ground like sticks. */
const trunkShade = () => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('void main() {', 'void main() {\n  if (vHigh > 1.5) discard;'); }; m.customProgramCacheKey = () => 'dopahar-shade'; return m; };

AFRAME.registerComponent('dopahar', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 7.3; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); freshNoise();
    const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); this.sky = sky(); root.add(this.sky.mesh, set); this.light = studioLight(root, { color: '#ffd9a8', strong: 1.25, from: [-2.6, 1.9, 3.4], to: [0.4, 0.7, -1.8] });
    this.ground = ground(); this.solid = solids((h) => { boughs(h); thorn(h); }); this.solid.mesh.customDepthMaterial = trunkShade(); { const { mesh, low } = this.solid; mesh.onBeforeShadow = () => mesh.geometry.setDrawRange(0, low); mesh.onAfterShadow = () => mesh.geometry.setDrawRange(0, Infinity); } this.green = new Green(set); this.pot = new Pot(set); set.add(this.ground.mesh, this.solid.mesh, distance(), thornShadow(), shimmer());
    this.crow = new Crow(); this.gilahri = new Gilahri(); set.add(this.crow.group, this.gilahri.group); this.bits = new Bits(root, set); this.words = new Words(root, this.plan.steps); this.touches = new Touches(this.el); this.acts = new Acts(this.plan); this.kankar = new Kankar(this.acts, this.touches, this.pot); this.game = new CrowKhel({ el: this.el, root, set, steps: this.plan.steps }); this.evening = new Evening(set); this.el.setObject3D('play', root);
  },
  /** All that is heavy happens in the dark before step 1 (get-ready.js). */
  getReady(how) { this.dark = true; return getReady(this, how).finally(() => { this.dark = false; }); },
  remove() {
    this.gone = true; for (const o of [this.game, this.touches, this.ground, this.green, this.pot, this.crow, this.gilahri, this.light]) o.remove(); this.solid.material.userData.rock.dispose(); this.solid.mesh.customDepthMaterial.dispose();
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose(); } }); letGo(); forgetNoise(); forgetDown(); forgetFur(); this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** Something of step `i` at second `t`, mixed out of the last step going on while the new one begins. */
  flow(i, t, of) { const b = t < FLOW ? this.origin(i) : null; return b ? blend(of(b.i, b.t + t, true), of(i, t, false), smooth(t / FLOW)) : of(i, t, false); },

  tick(time, delta) {
    const number = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = number - 1, t = stepSeconds(), dt = Math.max(0, delta ?? 16) / 1000, clock = this.starts[i] + t, { sceneEl } = this.el, { set, acts, bits, touches, pot } = this, step = this.plan.steps[i];
    if (this.now && this.now.i !== i) this.last = this.now; this.now = { i, t }; acts.lang = this.spoken(); acts.soft = !!sceneEl.renderer?.xr?.isPresenting || !!this.asIfWorn; touches.see(i, t); this.game.asIfWorn = this.asIfWorn; this.game.see(number, step, t, acts.lang, this.hint(i, t)); this.light.tick(); U.beat.value = clock; const felt = (name) => touches.felt(name, i, t);
    const { soft } = acts; if (!soft) this.caption(dt); set.position.set(...(this.look ?? (soft ? this.flow(i, t, (n, at) => acts.softly(n, at)) : this.flow(i, t, (n, at) => acts.seat(n, at)))));
    const w = { clock, child: [-set.position.x, 1.24 - set.position.y, 0.22 - set.position.z], felt, game: this.game.felt, jobs: this.kankar.jobs(i) }, still = { ...w, felt: () => null, game: null, jobs: this.last && this.last.i !== i ? this.kankar.jobs(this.last.i, false) : [] }, crow = this.crowPose ? stand(this.crowPose) : this.flow(i, t, (n, at, old) => acts.crow(n, at, old ? still : w)); this.crow.pose(crow); this.gilahri.pose(this.gilahriPose ? sit(this.gilahriPose) : this.flow(i, t, (n, at, old) => acts.squirrel(n, at, old ? still : w)));

    /* what the yard does */
    bits.begin(); const at = (name) => acts.at(i, name), glow = this.things(i, t, clock, step, felt); U.wind.value = 0.3 + 0.22 * Math.sin(clock * 0.37) + 2.4 * on(felt('tree')?.odd ? felt('tree') : null, 2.2, 0.4);
    const hot = this.flow(i, t, (n, s) => this.heat(n, s)); this.sky.u.swell.value = hot; U.heat.value = 0.75 + 1.1 * hot;
    // The grass before the pot stands until the glint; so long there is nothing behind it.
    const aside = i > 3 ? 1 : i < 3 ? 0 : after(t, acts.at(i, 'saw') - 0.35, 0.8); this.green.part(aside); pot.group.visible = aside > 0 || this.dark;
    const head = this.crow.where('head', this.at_ ??= new THREE.Vector3()).sub(set.position), deep = smooth((1.1 - Math.hypot(head.x - SEAT.pot[0], head.z - SEAT.pot[2])) / 0.7) * smooth((1.75 - head.y) / 0.5), rock = felt('pot'), { kankar } = this; pot.level(this.flow(i, t, (n, s, old) => this.water(n, s, !old))); this.pebbles(i, t); this.plops(i, t); const rings = [...kankar.rings(i, t), ...this.dips(i, t)].slice(-4); pot.show({ rock: rock ? 0.075 * Math.sin(rock.s * 15) * Math.exp(-rock.s * 2.3) : 0, rings: rock && !rings.length ? [[0.1, 0.1, rock.s, 0.8], [-0.4, -0.2, rock.s - 0.25, 0.5]] : rings, echo: glow }); pot.group.position.y = SEAT.pot[1] + (rock && !rock.odd ? 0.09 * wave(rock.s / 0.36) : 0); this.crow.material.userData.uniforms.echo.value = 0.7 * deep;
    this.day(i, t, clock); this.touchable(i, t, dt, clock); this.gameOf(i, t, dt, clock, soft); bits.end();

    this.words.begin(); const b = t < 0.6 ? this.origin(i) : null; if (b) this.words.say(b.i, 0, b.t + t, this.plan.steps[b.i].game?.right !== undefined && b.t > (this.plan.steps[b.i].yours[acts.lang] ?? 0) ? 1 : after(t, 0, 0.5), acts.wordAt(b.i, soft), clock); const when = step.wordAt[acts.lang] ?? step.wordAt.en, asked = step.game?.right !== undefined ? after(t, this.game.yours - 0.3, 0.45) : 0, at_ = acts.wordAt(i, soft); if (step.act === 'up') at_[1] -= 0.42 * (1 - this.climbed(i, t)); this.words.say(i, when - 0.08, t, asked, at_, clock); void at;
    if (this.dark && t === 0) this.root.traverse((o) => { o.visible = true; }); // still behind the black: all is drawn once, so that nothing has its first time in the story
  },

  /** How high the water stands: by the pebbles that are in it, and a little less after every sip. */
  water(i, t, own) { const y = this.kankar.height(i, t, own), { act } = this.plan.steps[i]; if (y < TOP - 0.01 || act === 'up') return y; const sips = act === 'drink' ? this.acts.sips(i).reduce((s, at) => s + after(t, at, 0.5), 0) : 3; return y - 0.011 * sips; },
  /** How much of its way up the water has gone in step 8, 0 to 1. */
  climbed(i, t) { const from = this.kankar.height(i, 0), now = this.kankar.height(i, t); return smooth((now - from) / Math.max(0.01, TOP - from)); },
  /** Rings about his beak while he drinks, and about the squirrel's nose. */
  dips(i, t) { if (this.plan.steps[i].act !== 'drink') return []; return this.acts.sips(i).flatMap((s) => [[0.4, -0.25, t - s, 0.39], [-0.55, -0.2, t - s - 0.62, 0.3]]).filter(([, , s]) => s > 0 && s < 2.4); },
  /** All pebbles, each where it is now. */
  pebbles(i, t) { const { acts, kankar } = this, act = this.plan.steps[i].act, tip = this.crow.where('head', this.tip_ ??= new THREE.Vector3()); tip.set(0, -0.044, 0.445); this.crow.o.head.localToWorld(tip).sub(this.set.position); const r = act === 'up' ? acts.rolls(i) : null; kankar.lay(i, t, tip, r ? after(t, r.from + 0.25, r.to - r.from - 0.2) : 0); },
  /** Each pebble that falls in is heard once, at the moment it meets the water; none after a jump in time. */
  plops(i, t) { if (this.dark) return; const now = this.heard; if (!now || now.i !== i || t < now.t - 0.05) this.heard = { i, t, all: new Set() }; const { all } = this.heard; this.heard.t = t; for (const j of this.kankar.jobs(i)) if (!j.ready && t >= j.plop && !all.has(j.n)) { all.add(j.n); if (t - j.plop < 0.15) { const [x, z] = this.kankar.enters(j.n), o = this.set.position; this.game.plop(j.n, { x: SEAT.pot[0] + x + o.x, y: SEAT.pot[1] + this.pot.y + o.y, z: SEAT.pot[2] + z + o.z }); } } },
  /** The word to the child in steps 7 and 8, when the story has done its part: from when to when, or nothing. */
  hint(i, t) { const { acts, touches } = this, act = this.plan.steps[i].act; if (act !== 'plop' && act !== 'up') return null; const from = act === 'plop' ? acts.at(i, 'third') + 1.5 : acts.at(i, 'up3') + 0.9, touched = touches.i === i ? touches.list.find((p) => p.name === 'pebbles' && p.at > from - 3) : null, last = act === 'plop' ? this.plan.steps[i].length - 1.6 : (this.kankar.jobs(i).at(-1)?.pick ?? from + 3) - 0.2, to = Math.min(last, touched ? Math.max(touched.at + 0.3, from + 0.1) : Infinity); void t; return to > from + 0.6 ? { from, to } : null; },
  /** From the first cloud to the golden evening: sky, light, water. */
  day(i, t, clock) {
    const { acts } = this, [cloud, gold] = this.flow(i, t, (n, s) => { const { act } = this.plan.steps[n]; if (act === 'drink') return [after(s, acts.sips(n)[0] - 0.4, 3.4), 0.22 * after(s, acts.sips(n)[0], 4)]; if (act === 'happy') return [1, mix(0.22, 0.42, after(s, 0, 6))]; return act === 'never' ? [1, mix(0.42, 1, after(s, 0, 3.4))] : [0, 0]; });
    this.sky.u.cloud.value = cloud; this.sky.u.gold.value = gold; this.sky.u.sun.value.set(mix(0.74, 0.9, gold), mix(0.625, 0.27, gold), -1).normalize(); U.hour.value = gold; U.wind.value += 0.5 * cloud * (1 - 0.6 * gold); U.heat.value *= 1 - 0.8 * Math.max(cloud * 0.6, gold); this.pot.u.gold.value = gold; this.evening.show(gold, this.plan.steps[i].act === 'never' ? after(t, acts.at(i, 'never') - 0.2, 2.6) : 0, clock, this.light);
  },
  /** The game, the shining pebble he gives, and how the pebbles call. */
  gameOf(i, t, dt, clock, soft) {
    const { game, acts, bits, set } = this, act = this.plan.steps[i].act, hint = this.hint(i, t), o = set.position, wide = clamp01((0.56 - acts.bar) / 0.04) * 0.2; game.aside = wide; let gift = null;
    if (act === 'never') { const g = acts.gives(i), tip = this.tip_, held = t < g.lay, lie = [2.98, SEAT.ledge[1] + 0.05, -2.27]; if (t > g.pick - 0.02) { const k = after(t, g.pick - 0.02, 0.12), at = held ? [tip.x, tip.y - 0.02, tip.z] : lie, s = smooth((t - g.lay + 0.12) / 0.14); gift = { k: 1.15 * k, at: [mix(at[0], lie[0], held ? s : 1), mix(at[1], lie[1], held ? s : 1), mix(at[2], lie[2], held ? s : 1)] }; } }
    const at = soft ? { x: -0.7, y: 1.34, z: -1.0, size: 0.62 } : hint ? { x: -0.95 - wide * 0.85, y: 1.2 - wide * 0.15, z: -0.86, size: 0.56 + 0.6 * wide } : { x: -0.655 - wide, y: 1.655, z: -0.86, size: 0.7 }, head = this.at_; game.show(t, dt, { from: { x: hint ? 0.4 : head.x + o.x, y: head.y }, at, gift, clock });
    if (hint) { const k = during(t, hint.from, hint.to, 0.4) * (0.6 + 0.4 * Math.sin(clock * 3.4)); bits.halo.add(HEAP[0] + o.x, HEAP[1] + 0.09 + o.y, HEAP[2] + 0.12 + o.z, 0.72, 0.5, '#ffd98a', 0.75 * k); }
  },

  /** Where the caption begins on this screen, as a slope below the middle: the view keeps feet and pot above it (dopahar-acts.js, `seat`). */
  caption(dt) {
    if ((this.since = (this.since ?? 9) + dt) > 0.4 || !this.under) { this.since = 0; const c = this.el.sceneEl.camera, h = innerHeight, r = document.querySelector('#controls')?.getBoundingClientRect(), top = r?.height && r.top > h / 2 ? r.top : h; this.under = c ? Math.max(0.3, ((top - h / 2) / (h / 2)) * Math.tan(((c.fov / 2) * Math.PI) / 180)) : 0.566; this.acts.bar = this.first ? this.acts.bar : this.under; this.first = Boolean(c); }
    this.acts.bar += (this.under - this.acts.bar) * Math.min(1, dt * 5);
  },
  /** How far the sun has swelled. */
  heat(i, t) { const { acts } = this, act = this.plan.steps[i].act; if (act === 'hot') return after(t, acts.at(i, 'hot') - 0.1, 0.8) * (1 - 0.45 * after(t, acts.at(i, 'ground'), 1.5)); return act === 'hello' ? 0.12 : act === 'thirsty' ? 0.4 : 0.2; },

  /** Dust, drop, leaf and sparks, as the story and a touch call for them. Gives back how much the light in the pot flares. */
  things(i, t, clock, step, felt) {
    const { acts, bits } = this, act = step.act, top = (name, s, x, z) => [SEAT[name][0] + (x ?? 0), s, SEAT[name][2] + (z ?? 0)]; let glow = 0;
    if (act === 'hot') { const g = acts.at(i, 'ground'); bits.leafFalls(t, g + 0.45, acts.at(i, 'dry') + 0.05, [0.13, 0.575, -1.4]); for (const n of [0, 1]) bits.whirl(t - g - 0.1 - n * 1.5, [-3.5 + 0.9 * n, 0.02, -5.2 + 0.5 * n]); }
    if (act === 'thirsty') { const y = acts.way(i); bits.puff(t - y.off1, [SEAT.wall[0], SEAT.wall[1], SEAT.wall[2]], { many: 9, size: 0.12 }); bits.puff(t - y.tap, top('tap', SEAT.tap[1]), { many: 7, size: 0.09, wide: 0.2 }); bits.tapDrop(t, y.drop - 0.75, y.drop); bits.puff(t - y.trough, top('trough', 0.44, 0.06, -0.2), { many: 8, size: 0.1, wide: 0.2 }); bits.puff(t - y.peck, top('trough', 0.2, 0.06, 0), { many: 24, size: 0.32, wide: 0.5, high: 0.5, long: 1.9, strong: 0.95 }); bits.puff(t - y.stone, top('stone', SEAT.stone[1]), { many: 12, size: 0.15, wide: 0.4 }); }
    if (act === 'pot') { const saw = acts.at(i, 'saw'), { land } = acts.come(i), k = during(t, saw - 0.35, saw + 1.7, 0.3), b = 0.75 + 0.25 * Math.sin(t * 8); bits.glint([SEAT.pot[0] + 0.25, 1.01, SEAT.pot[2] + 0.12], k * b, 0.44, t * 0.35); bits.glint([SEAT.pot[0] + 0.19, 0.36, SEAT.pot[2] + 0.36], k * (1.6 - b), 0.34, -t * 0.3); bits.puff(t - land, [SEAT.pot[0], SEAT.pot[1] + 0.9, SEAT.pot[2]], { many: 8, size: 0.09, wide: 0.26, strong: 0.35 }); glow = 0.6 * k + 0.8 * during(t, land + 0.4, land + 3.2, 0.4); for (const [n, dx] of [[0, -0.12], [1, 0.1]]) bits.glint([SEAT.pot[0] + dx, 0.345, SEAT.pot[2] + 0.3], during(t, land + 0.6 + n * 0.5, land + 1.5 + n * 0.6, 0.25), 0.26, t); }
    if (act === 'low') { const l = acts.at(i, 'low'), b = acts.at(i, 'bottom'), r = acts.at(i, 'reach'); glow = 0.4 + 0.8 * during(t, l, b + 1.2, 0.4) + 0.5 * during(t, r, r + 1, 0.3); bits.glint([SEAT.pot[0] + mix(-0.2, 0.16, smooth((t - b) / 0.9)), 0.338, SEAT.pot[2] + 0.33], during(t, b - 0.1, b + 1.0, 0.25), 0.34, t); bits.puff(t - r - 0.45, [SEAT.pot[0] - 0.1, SEAT.pot[1] + 0.95, SEAT.pot[2]], { many: 8, size: 0.09, wide: 0.3, strong: 0.35 }); }
    // Plop: drops jump out of the water.
    for (const j of this.kankar.jobs(i)) { const [ex, ez] = this.kankar.enters(j.n), h = this.pot.y; bits.splash(t - j.plop, [SEAT.pot[0] + ex, SEAT.pot[1] + h, SEAT.pot[2] + ez], { many: 14, high: 1.2 + 0.9 * h, wide: 0.13 }); if (t > j.plop) glow = Math.max(glow, 0.7 * during(t, j.plop, j.plop + 0.8, 0.2)); }
    if (act === 'up') { const last = this.kankar.jobs(i).at(-1); if (last) { const s = t - last.plop; glow += 1.1 * during(s, 0.2, 3.5, 0.4); for (const [n, wait] of [0.2, 0.55, 0.9].entries()) bits.splash(s - wait, [SEAT.pot[0] + 0.08 * (n - 1), SEAT.pot[1] + 0.86, SEAT.pot[2] + 0.02], { many: 20, high: 1.9 - 0.2 * n, wide: 0.17, size: 0.04 }); for (const [n, dx, dy] of [[0, -0.18, 0.86], [1, 0.2, 0.8], [2, 0.0, 0.6]]) bits.glint([SEAT.pot[0] + dx, SEAT.pot[1] + dy, SEAT.pot[2] + 0.32], during(s, 0.3 + 0.3 * n, 1.5 + 0.3 * n, 0.3), 0.32, t); } }
    if (act === 'drink') { const [a, b, c] = acts.sips(i), topAt = acts.at(i, 'top'); glow += 0.5 + 0.8 * during(t, topAt - 0.3, topAt + 1.4, 0.3); for (const [n, dx, dy] of [[0, -0.16, 0.9], [1, 0.14, 0.88], [2, 0.02, 0.68]]) bits.glint([SEAT.pot[0] + dx, SEAT.pot[1] + dy, SEAT.pot[2] + 0.28], during(t, topAt - 0.3 + n * 0.25, topAt + 0.9 + n * 0.25, 0.25), 0.3, t); for (const at of [a, b, c]) bits.splash(t - at - 0.42, [SEAT.pot[0] + 0.12, SEAT.pot[1] + this.pot.y, SEAT.pot[2] - 0.08], { many: 7, high: 0.7, wide: 0.09, size: 0.026 }); }
    if (act === 'happy') { const h = acts.at(i, 'happy'), here = acts.here; bits.shake(t - h + 0.02, [here.x - 0.05, here.y + 0.85, here.z + 0.1]); const { from, to } = acts.round(i); bits.puff(t - from, [here.x, here.y, here.z], { many: 9, size: 0.1, wide: 0.26, strong: 0.4 }); bits.puff(t - to, [here.x, here.y, here.z], { many: 9, size: 0.1, wide: 0.26, strong: 0.4 }); }
    if (act === 'think') { const m = acts.thinks(i), here = acts.here; bits.puff(t - m.land, [here.x + acts.thinkAt, here.y, here.z], { many: 9, size: 0.1, wide: 0.24, strong: 0.45 }); for (const [n, dx, dz] of [[0, -0.05, 0.1], [1, 0.1, 0.02], [2, 0.0, 0.0]]) bits.glint([HEAP[0] + dx, HEAP[1] + 0.13 + 0.05 * n, HEAP[2] + dz + 0.08], during(t, m.see + 0.1 + n * 0.22, m.see + 1.3 + n * 0.22, 0.25), 0.3, t); }
    const f = { tap: felt('tap'), trough: felt('trough'), ground: felt('ground'), tree: felt('tree'), pot: felt('pot') };
    if (f.tap) { if (f.tap.odd) bits.tapDrop(f.tap.s, 0, 0.42); else for (const n of [0, 0.22, 0.4]) bits.puff(f.tap.s - n, [SEAT.tap[0], 0.6, SEAT.tap[2] + 0.3], { many: 9, size: 0.15, wide: 0.13, high: -0.12, long: 0.9, strong: 0.9, seed: n * 50 }); }
    if (f.trough) { bits.puff(f.trough.s, top('trough', 0.2), { many: 24, size: 0.26, wide: 0.42, high: 0.42, long: 1.6, strong: 0.95 }); if (!f.trough.odd) bits.whirl(f.trough.s * 1.2, top('trough', 0.2, -0.3)); }
    if (f.ground) { if (f.ground.odd) bits.puff(f.ground.s, this.dustAt, { many: 30, size: 0.36, wide: 0.62, high: 0.55, long: 1.9, strong: 0.95 }); else bits.whirl(f.ground.s, this.dustAt); }
    if (f.tree) bits.shed(f.tree.odd ? f.tree.s * 1.0 - 9 : f.tree.s, this.treeAt); if (f.pot) { glow += 0.8 * on(f.pot, 1.8, 0.3) * (f.pot.odd ? 0.5 : 1.6); if (!f.pot.odd) { bits.sparks(f.pot.s - 0.3, [SEAT.pot[0], 0.42, SEAT.pot[2] + 0.42]); bits.puff(f.pot.s - 0.34, [SEAT.pot[0], SEAT.pot[1], SEAT.pot[2] + 0.2], { many: 14, wide: 0.5, high: 0.1, size: 0.14 }); } } return glow;
  },

  /** What can be touched in this step, where it is in the room and how great. */
  touchable(i, t, dt, clock) {
    const { x, y, z } = this.set.position, act = this.plan.steps[i].act, at = {}, put = (name, [a, b, c], wide, high) => { at[name] = [a + x, b + y, c + z, wide, high]; }, c = this.crow.now, g = this.gilahri.now, early = act === 'hello' || act === 'hot';
    this.dustAt = early ? [-3.3, 0.02, -3.6] : act === 'thirsty' ? [-0.4, 0.02, -3.3] : [0.35, 0.02, -3.3]; const edge = act === 'thirsty' && t < this.acts.way(i).off3; this.treeAt = early || edge ? [3.7, 2.62, -3.1] : [4.6, 2.75, -3.05];
    const fwd = Math.sin(c.yaw) * 0.12, bend = Math.min(1, Math.max(0, c.pitch)); put('crow', [c.x + fwd * (1 + bend), c.y + mix(0.62, 0.5, bend), c.z + 0.1], 0.62, 1.05); put('squirrel', [g.x, g.y + 0.22, g.z + 0.08], 0.32, 0.46);
    if (act !== 'low') put('tap', [SEAT.tap[0], 0.72, SEAT.tap[2] + 0.22], 0.3, 0.66); if (act !== 'low') put('trough', [SEAT.trough[0], 0.3, SEAT.trough[2] + 0.2], 0.9, 0.36); put('ground', [this.dustAt[0], 0.14, this.dustAt[2]], 1.1, 0.4); put('tree', this.treeAt, early || edge ? 0.6 : 1.3, 1.0); if (i > 3 && i < 8) { const left = act === 'up' ? this.kankar.jobs(i).some((j) => t < j.pick - 0.4) : true; if (left) put('pebbles', [HEAP[0], HEAP[1] + 0.1, HEAP[2] + 0.16], 0.46, 0.3); } if (!early) put('pot', [SEAT.pot[0], 0.52, SEAT.pot[2] + 0.42], 0.72, 0.7);
    this.touches.show(at, dt, clock, this.bits.halo);
  },
});
