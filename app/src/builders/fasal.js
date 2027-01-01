/**
 * "The Little Red Hen": a small farm yard in Punjab at the edge of the great wheat field, a busy
 * red hen, her three lazy friends, and her own field in front of us that goes from bare earth to
 * shoots, to green, to gold, to stubble. (The plan comes from tools/build/storyhen.js, the seconds
 * from tools/build/hen-times.json and from the clips themselves.)
 *
 * The hen is in fasal-murgi.js, her feathers in fasal-plume.js. Cat and dog are in fasal-chaupaya.js,
 * the duck in fasal-battakh.js: soft bodies kneaded by tools/build/fasal-shapes.js, with bones, fur
 * and eyes from fasal-dhancha.js, and their ways to lie, sit and walk in fasal-dost.js. What all of
 * them do: fasal-karya.js (steps 1 to 6), fasal-phasal.js (7 to 13). The ground, her furrows and the
 * water: fasal-zameen.js. All that grows: fasal-gehu.js. House, oven, mill, pump, cot, tub and tools:
 * fasal-ghar.js. Sickle, sheaves, flour, bread, lamp and stars: fasal-roti.js. Sky, hours and trees:
 * fasal-aasman.js. Butterflies, worm, crumbs, drops: fasal-sang.js. Touch: fasal-chhua.js. The card
 * game: fasal-khel.js. Words: fasal-shabd.js. Small sums: fasal-stuff.js.
 *
 * FLOW. It is one piece, like a small film. Everything is a sum of the second of the step, and in
 * the first second of a step it is mixed out of the last step going on. So nothing jumps, a pause
 * holds all still, and Back, Next and a photograph always show the same.
 *
 * NEAR. The child never moves: the yard comes near when there is something to see, and goes back. In a
 * headset the yard stands still, and where the hen works in another place (steps 4, 7, 8, 10) it changes
 * its own place in one short dark blink at the start of the step.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { letGo, studioLight } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { Hen } from './fasal-murgi.js';
import { Beast } from './fasal-chaupaya.js';
import { Duck } from './fasal-battakh.js';
import { letBodiesGo } from './fasal-dhancha.js';
import { Ground } from './fasal-zameen.js';
import { Growth } from './fasal-gehu.js';
import { CANE, Grains, LIP, MOUTH, PLINTH, POTS, SPOUT, Yard, hoe } from './fasal-ghar.js';
import { HOURS, Sky, between } from './fasal-aasman.js';
import { Company } from './fasal-sang.js';
import { Touch, hold, swing } from './fasal-chhua.js';
import { Words } from './fasal-shabd.js';
import { HOURLY, SEEDS, Story, seed } from './fasal-karya.js';
import { LATER } from './fasal-phasal.js';
import { HenKhel, JUG } from './fasal-khel.js';
import { Bread, onTable } from './fasal-roti.js';
import { BED, SEAT, U, V, after, arc, bed, blend, clamp, clamp01, deck, freshNoise, land, mix, on, smooth, some, during } from './fasal-stuff.js';

Object.assign(Story.prototype, LATER);
/** Clods that hop when a row is touched: light enough to be seen before the dark earth. */
const HOPS = ['#a8733f', '#7c4f2c', '#c79a66'];
/** How long a new step is mixed out of the last one. */
const FLOW = 0.9;
/** Where the word stands: across, up, away, and how big; and in a headset, where the far left is cut off by the lens. */
const WORD = { hello: [-0.36, 3.2, -3.3, 0.92], plant: [-0.36, 3.36, -3.3, 1], bake: [-0.36, 3.5, -3.3, 0.92], thanks: [-0.62, 3.36, -3.3, 1], moral: [-0.36, 3.24, -3.3, 1] }, LENS = [-1.75, 3.05, -3.8, 0.72];
/** In a headset: how long it takes to grow dark, and light again (thousandths of a second); from how many metres on the yard changes its place only in the dark. */
const BLINK = 200, STEP = 0.3;
/** The grains on her palm: where they lie, seen from its middle. */
const HEAP = [[0, 0.01], [0.05, 0.018], [-0.05, 0.006], [0.026, 0.062], [-0.026, -0.036], [0.03, -0.034], [-0.03, 0.058]];

AFRAME.registerComponent('fasal', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); this.lang = 'en'; this.wishes = {};
    const root = this.root = new THREE.Group(), far = this.far = new THREE.Group(), set = this.set = new THREE.Group(); root.add(far, set); this.noise = freshNoise(); this.rim = studioLight(root, { color: '#ffe2b0', strong: 1.35, from: [4, 4.5, -7], to: [0, 0.8, -2.5] });
    this.ground = new Ground(set); this.growth = new Growth(set); this.sky = new Sky(far, set); this.yard = new Yard(set); this.grains = new Grains(set); this.sang = new Company(set); this.hen = new Hen(); this.cat = new Beast('cat'); this.dog = new Beast('dog'); this.duck = new Duck(); this.bread = new Bread(set, this.growth.sheet, this.cat, this.dog); this.hoe = hoe(); set.add(this.hen.group, this.cat.group, this.dog.group, this.duck.group, this.hoe);
    this.words = new Words(root, this.plan.steps); this.story = new Story(this.plan, (v) => this.sec(v), (i) => this.wishes[i]); this.game = new HenKhel({ el: this.el, root, set, plan: this.plan }); this.v = V(); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.el.setObject3D('play', root); this.touchable();
  },
  /** The heavy first pictures are made in the dark, before the step begins (get-ready.js). */
  getReady(how) { if (!this.game.cards.length) this.game.build(); return getReady(this, how, () => Boolean(this.words.ready && this.growth.sheet.image && this.growth.green.image)); },
  remove() {
    this.gone = true; this.touch.remove(); letBodiesGo(); for (const p of [this.game, this.words, this.bread, this.sang, this.yard, this.sky, this.growth, this.ground, this.hen, this.cat, this.dog, this.duck, this.rim]) p.remove(); this.noise.dispose();
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m?.map?.dispose?.(); m?.normalMap?.dispose?.(); m?.dispose?.(); } }); letGo(); this.el.removeObject3D('play');
  },
  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  sec(v) { return typeof v === 'number' ? v : v?.[this.lang] ?? v?.en ?? 0; },
  lens() { return Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** Step `i` at second `t`, mixed out of the last step going on while the new one begins. */
  scene(i, t) { const b = t < FLOW ? this.origin(i) : null, s = this.story.at(i, t); if (!b) return s; const a = this.story.at(b.i, Math.min(b.t + t, this.plan.steps[b.i].length + 1.2)); a.field = { ...a.field }; const k = smooth(t / FLOW); /* who goes to quite another place between two steps does it in a leap */ for (const n of ['hen', 'cat', 'dog', 'duck']) { const d = Math.hypot(s[n].x - a[n].x, s[n].z - a[n].z); if (d > 0.45) s[n] = { ...s[n], y: s[n].y + (n === 'hen' ? 0.28 : 0.42) * /* a long way is a high leap, over whoever sits there */ Math.min(n === 'hen' ? 1 : 1.8, d) * arc(k) / Math.max(0.12, k) }; } return { ...s, hen: blend(a.hen, s.hen, k), cat: blend(a.cat, s.cat, k), dog: blend(a.dog, s.dog, k), duck: blend(a.duck, s.duck, k), field: blend(a.field, s.field, k), hoe: blend(a.hoe, s.hoe, k), view: blend(a.view, s.view, k), /* a far place is not mixed: it comes in the dark */ seat: a.seat && Math.hypot(a.seat[0] - s.seat[0], a.seat[1] - s.seat[1]) > STEP ? s.seat : blend(a.seat, s.seat, k), place: s.seat, held: blend(a.held, s.held, k), gate: mix(a.gate, s.gate, k), hour: mix(a.hour, s.hour, k), palm: mix(a.palm, s.palm, k), great: mix(a.great, s.great, k), props: blend(a.props, s.props, k), fire: mix(a.fire, s.fire, k), smoke: mix(a.smoke, s.smoke, k), angle: s.angle + Math.atan2(Math.sin(a.angle - s.angle), Math.cos(a.angle - s.angle)) * (1 - k) }; },

  /** Where the yard stands in a headset: near ways are gone slowly; a far one is no way at all, it is another place after a short dark blink (`view-fade`, the app's own). */
  sits(s) {
    const to = s.place ?? s.seat, off = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); if (!this.rest) { this.rest = to; this.dark = null; } else if (this.dark) this.dark = to; else if (off(this.rest, to) <= STEP) this.rest = off(this.rest, s.seat) <= STEP ? s.seat : to; else {
      const fade = document.querySelector('[view-fade]')?.components?.['view-fade']; if (!fade) this.rest = to; else { this.dark = to; const own = this.blinkWas ??= fade.data.duration, back = () => { fade.data.duration = own; }; fade.data.duration = BLINK; fade.to(1).then(() => { if (this.gone) return null; this.rest = this.dark ?? this.rest; this.dark = null; /* the new place is there before the light is */ return new Promise((done) => { setTimeout(done, 60); }).then(() => fade.to(0)); }).then(back, back); } } return this.rest;
  },

  tick(time, delta) {
    const i = clamp(stepNumber(), 1, this.plan.steps.length) - 1, t = stepSeconds(), sec = Math.max(0, delta ?? 16) / 1000, clock = this.starts[i] + t, { set, touch } = this;
    if (this.now && this.now.i !== i) { this.last = this.now; touch.fresh(); delete this.wishes[i]; } else if (this.now && t < this.now.t - 0.4) delete this.wishes[i]; this.lang = this.spoken(); this.now = { i, t }; this.game.see(i + 1, t, this.lang); U.beat.value = clock; const step = this.plan.steps[i], P = this.probe; if (step.act !== 'sow' && step.act !== 'water' && step.act !== 'cut' && this.wishes[i]) delete this.wishes[i];
    const s = this.scene(i, t), back = this.scene(i, Math.max(0, t - 0.12)); if (P) for (const [k, v] of Object.entries(P)) if (s[k] !== undefined) s[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...s[k], ...v } : v;
    const soft = this.lens(), [near, aside, up] = s.view; this.aside = aside; { const at = soft ? this.sits(s) : null; if (!soft) this.rest = null; set.position.set(at ? at[1] : aside, at ? 0 : up, at ? at[0] : near); } if (P?.focus) this.focus(P.focus, s); set.updateMatrixWorld(); this.wants(step, i, t, s); touch.tick(sec); this.sang.begin(); this.grains.begin();
    { const n = clamp(Math.floor(s.hour), 0, HOURLY.length - 1), h = between(HOURLY[n], HOURLY[Math.min(n + 1, HOURLY.length - 1)], s.hour - n); this.sky.show(clock, h, this.rim.rim, s.rush ?? 0, s.veil ?? 0); this.light = clamp01((h.power - 0.6) / 1.7) * 0.85 + 0.15; this.rim.tick(); }
    this.s = s; this.cheers(s); this.friends(s, back, clock); this.star(s, back, clock); this.works(s, clock, t); this.kitchen(s, clock, t); this.seeds(s, step, t, clock); this.shades(s, clock); this.asks(s, t, sec, clock); this.sang.flutter(clock, touch, s.field.tall); this.sang.end(); this.grains.end(); this.write(i, t, clock);
  },
  /** The right answer: all who are awake are glad, she most. */
  cheers(s) { const q = this.game.cheer; if (q < 0) return; const k = during(q, 0.15, 2.2, 0.25); s.hen.glad = Math.max(s.hen.glad, k); s.hen.y += 0.15 * arc((q - 0.2) / 0.4) + 0.1 * arc((q - 0.66) / 0.34); s.hen.beak = Math.max(s.hen.beak, 0.6 * k * Math.max(0, Math.sin(q * 12))); ['cat', 'dog', 'duck'].forEach((n, i) => { if (s[n].sleep < 0.3) { s[n].glad = Math.max(s[n].glad, during(q, 0.4 + 0.15 * i, 2.2, 0.2)); if (n !== 'duck' || !s[n].loose) s[n].y += 0.1 * arc((q - 0.45 - 0.15 * i) / 0.36); } }); },
  /** Her question, the cards, and the ears in the jug. */
  asks(s, t, sec, clock) { const near = this.game.near = this.lens(), at = this.game.plate, h = this.hen.where('head', this.head ??= V()), fx = (h.x / Math.max(0.4, 0.22 - h.z)) * (0.22 - at.z); let rustle = null; this.touch.of('jug', (n, q) => { rustle = [n, q]; if (n) this.sang.crumbs(JUG[0], land(...JUG) + 1.0, JUG[1], q, { many: 16, high: 0.7, size: 0.03, color: ['#f0c860', '#fbe4a0'] }); }); this.game.show(t, sec, { from: { x: at.x + (fx - at.x) / at.size, y: at.y, z: at.z }, at, near, clock, rustle }); },
  /** For the picture scripts: looks at a spot of her from near by. */
  focus([fx, fy, fz, d, who = 'hen'], s) { const { x, y, z, yaw } = s[who], c = Math.cos(yaw), n = Math.sin(yaw); this.set.position.set(-(x + fx * c + fz * n), 1.26 - y - fy, 0.22 - d - (z - fx * n + fz * c)); },

  /** What a touch asks for in the steps where the child helps: a row wants its grain, the gate wants to be lifted. */
  wants(step, i, t, s) {
    const w = this.wishes[i] ??= {}, ask = (name, key, from, to) => { const l = this.touch.things.get(name).list.at(-1); if (l && this.touch.now - l.at < 0.1 && w[key] === undefined && t > from && t < to) w[key] = t + 0.45; };
    if (step.act === 'sow' && s.dig) for (const { r } of s.sows) ask(`row${r}`, `row${r}`, s.dig[2].at + 0.35, s.sows.find((q) => q.r === r).at - 0.5); if (step.act === 'cut' && s.cuts) { const n = s.cuts.findIndex((a) => a > t + 0.4), so = this.sec(step.at.so); if (n >= 0) { const l = this.touch.things.get('wheat').list.at(-1); if (l && this.touch.now - l.at < 0.1 && w[`cut${n}`] === undefined && t > so + 0.4) w[`cut${n}`] = t + 0.42; } } if (step.act === 'water' && w.gate === undefined && s.gate === 0) ask('gate', 'gate', 0, 9);
  },

  /** Winks of the eyes: now and then, each at its own time. */
  winks(clock, own) { const n = Math.floor(clock / 3.3 + own), a = clock / 3.3 + own - n, at = 0.2 + 0.6 * some(n, own + 81), k = (q) => arc((a - q) * 3.3 / 0.17); return clamp01(1.2 * Math.max(k(at), some(n, own + 82) > 0.7 ? k(at + 0.1) : 0)); },

  /** The hen: what the story says, and over it breath, winks, what hangs and swings, and her answers. */
  star(s, back, clock) {
    const p = s.hen, b = back.hen, { hen, touch } = this; p.blink = Math.max(p.blink, this.winks(clock, 1) * (1 - p.glad)); p.up += 0.006 * Math.sin(clock * 2.3); p.chest += 0.008 * Math.sin(clock * 2.3 + 0.5); p.turn += 0.03 * Math.sin(clock * 0.9); p.comb = clamp(3.2 * ((p.turn - b.turn) * 0.8 + (p.yaw - b.yaw) + (p.roll - b.roll)) + 2.4 * (p.nod - b.nod) + 3 * (p.y + p.up - b.y - b.up), -1, 1); p.scarf = clamp(4 * ((p.yaw - b.yaw) + (p.x - b.x) * 1.4) + 0.12 * Math.sin(clock * 1.7) + 2 * (p.y - b.y), -1, 1);
    touch.of('hen', (n, t) => { if (n) { const k = hold(t, 0.12, 0.9, 0.5), w = Math.sin(t * 15) * 0.5; p.tilt += 0.34 * k; p.long += 0.22 * k; p.scarf = mix(p.scarf, w, k); p.tail.fan += 1.1 * k; p.tail.side += 0.3 * k * Math.sin(t * 12); p.glad = Math.max(p.glad, hold(t, 0.12, 0.8, 0.2)); } else { const k = hold(t, 0.1, 0.55, 0.6); p.ruffle += 1.0 * k; p.shiver = 0.9 * hold(t, 0.1, 0.45, 0.5); p.y += 0.12 * arc((t - 0.05) / 0.36); p.beak = Math.max(p.beak, 0.7 * hold(t, 0.08, 0.35, 0.2)); p.comb = clamp(p.comb + swing(t, 4, 2.4), -1, 1); } });
    const c = Math.cos(p.yaw), n = Math.sin(p.yaw), local = ([x, y, z]) => [(x - p.x) * c - (z - p.z) * n, y - p.y, (x - p.x) * n + (z - p.z) * c], dir = ([x, y, z]) => [x * c - z * n, y, x * n + z * c], grasp = (at, axis, { along, aim, fan = 0.4, spread = 0.1 }, side) => { const d = V(...axis).normalize(), g = local(at); return { open: 1, grip: 1, spread, fan, out: 1, ...Hen.grasp([0, 1, 2].map((q) => g[q] + dir(d.toArray())[q] * along), dir(d.toArray()), aim, side) }; };
    if (s.grasp) { const [l, r] = s.held; if (r > 0) p.R = blend(p.R, grasp(s.hoe.at, s.hoe.up, s.grasp.R, -1), r); if (l > 0) p.L = blend(p.L, grasp(s.hoe.at, s.hoe.up, s.grasp.L, 1), l); }
    if (s.hold) for (const [n, side] of [['L', 1], ['R', -1]]) { const h = s.hold[n]; if (h) p[n] = blend(p[n], h.over ? /* from above */ grasp(s.hold.at, s.hold.axis.map((v) => -v), { ...h, along: -h.along }, side) : grasp(s.hold.at, s.hold.axis, h, side), h.k); }
    if (s.grip) { const k = s.pulls; p.L = blend(p.L, grasp(s.grip, [0, 0, 1], { along: -0.03, aim: [0.3, -0.75, 0.6] }, 1), k); p.R = blend(p.R, grasp(s.grip, [0, 0, 1], { along: 0.05, aim: [-0.3, -0.75, 0.6] }, -1), k); }
    hen.pose(p); { const m = this.m, a = s.hoe, y = V(...a.up).normalize(), z = V(...a.face); z.addScaledVector(y, -z.dot(y)).normalize(); this.hoe.quaternion.setFromRotationMatrix(m.makeBasis(V().crossVectors(y, z), y, z)); this.hoe.position.set(...a.at); this.hoe.visible = (a.size ?? 1) > 0.02; this.hoe.scale.setScalar(Math.max(0.02, a.size ?? 1)); }
  },

  /** The three friends, their breath, and their answers. */
  friends(s, back, clock) {
    const { touch } = this, { cat, dog, duck } = s; const asleep = cat.sleep; cat.breath = Math.sin(clock * 1.7) * (1 + 1.4 * asleep); dog.breath = Math.sin(clock * 1.5 + 1) * (1 + 1.4 * dog.sleep); cat.tail.beat = clock * 2.1; dog.tail.beat = clock * 7; cat.tail.wave += 0.35; dog.tail.wave += 0.08; cat.blink = Math.max(cat.blink, this.winks(clock, 2) * (1 - cat.glad) * (1 - cat.sleep)); dog.blink = Math.max(dog.blink, this.winks(clock, 3) * (1 - dog.glad) * (1 - dog.sleep)); duck.blink = Math.max(duck.blink, this.winks(clock, 4) * (1 - duck.glad)); cat.ears = [0.5 * swing(((clock * 0.31) % 1) * 3, 3, 5), 0.5 * swing(((clock * 0.23 + 0.4) % 1) * 4, 3, 5)].map((e, q) => e + (cat.ears[q] ?? 0)); duck.y += 0.012 * Math.sin(clock * 1.8); duck.roll += 0.02 * Math.sin(clock * 1.3);
    touch.of('cat', (n, t) => { const k = hold(t, 0.14, 1.1, 0.5); if (n) { cat.tail.up += 1.1 * k; cat.tail.wave += 1.6 * k; cat.tilt += 0.3 * k; cat.sleep *= 1 - hold(t, 0.14, 1.0, 0.25); cat.glad = Math.max(cat.glad, hold(t, 0.14, 1.0, 0.25)); cat.ears = cat.ears.map((e, q) => e + (q ? -1 : 1) * 0.8 * swing(t, 3, 1.2)); } else { cat.jaw = Math.max(cat.jaw, k); cat.neck -= 0.2 * k; cat.nod -= 0.12 * k; cat.sleep *= 1 - hold(t, 0.14, 1.0, 0.25); cat.glad = Math.max(cat.glad, hold(t, 0.16, 1.0, 0.25)); cat.arch -= 0.12 * k; cat.paws = cat.paws.map((q, i) => (i < 2 ? [q[0] * (1 + 0.3 * k), q[1] + 0.03 * k, q[2] + 0.08 * k, ...q.slice(3)] : q)); } });
    touch.of('dog', (n, t) => { const k = hold(t, 0.14, 1.3, 0.5); if (n) { dog.neck -= 0.24 * k; dog.jaw = Math.max(dog.jaw, 0.55 * k * (0.6 + 0.4 * Math.sin(t * 13))); dog.tilt += 0.32 * k; dog.glad *= 1 - k; dog.sleep *= 1 - k; dog.ears = [0.8 * k, 0.8 * k]; } else { dog.tail.wave += 2.4 * k; dog.tail.up += 0.35 * k; dog.flop = dog.flop.map((f) => f + 0.8 * swing(t, 3, 1)); dog.sleep *= 1 - hold(t, 0.14, 1.2, 0.25); dog.roll += 0.04 * swing(t, 4, 1); dog.glad = Math.max(dog.glad, hold(t, 0.14, 1.2, 0.25)); } });
    touch.of('duck', (n, t) => { const k = hold(t, 0.12, 0.95, 0.4), w = Math.sin(t * 17); if (n) { duck.tail.side += 0.7 * k * Math.sin(t * 22); duck.tail.up += 0.3 * k; duck.yaw += 0.12 * k * Math.sin(t * 11); duck.nod -= 0.1 * k; duck.ruffle += 0.8 * k; } else { duck.L = { ...duck.L, out: Math.max(duck.L.out, k), up: mix(duck.L.up, 0.45 + 0.5 * w, k) }; duck.R = { ...duck.R, out: Math.max(duck.R.out, k), up: mix(duck.R.up, 0.45 + 0.5 * w, k) }; duck.long += 0.4 * k; duck.beak = Math.max(duck.beak, 0.7 * k * Math.max(0, Math.sin(t * 13))); duck.y += 0.05 * k; } if (t < 1) this.sang.drops(duck.x + 0.2 * (n ? 1 : -1), duck.y + 0.22, duck.z + 0.1, t - 0.12, { many: 16, own: n * 31 }); });
    { /* who is far off wears a thinner coat: nobody sees it, and it is a third of the work */ const far = (p) => 0.22 - this.set.position.z - p.z; this.cat.body.coat(far(cat) < 2.35 ? 2 : 1); this.dog.body.coat(far(dog) < 1.9 ? 2 : 1); this.duck.body.coat(far(duck) < 1.3 ? 2 : 1); }
    this.cat.pose(cat); this.dog.pose(dog); this.duck.pose(duck); void back;
    // The water in the tub: rings from where she moves, a splash when she dives and when she comes up again.
    const r = this.yard.rings, own = (clock * 0.45) % 1; r[0].set(0.05, 0.02, own * 2.2, 0.25); r[1].set(0, 0, s.splash > 0 && s.splash < 3 ? s.splash : 9, 1); r[2].set(0.05, 0, s.surfaces > 0 && s.surfaces < 3 ? s.surfaces : 9, 0.8); touch.of('duck', (n, t) => { r[2].set(0.1 * (n ? 1 : -1), 0, t, 0.8); }); const [x, y, z] = on(SEAT.tub, 0.265); this.sang.drops(x, y, z, s.splash ?? -1, { many: 26, high: 1.5, own: 5 }); this.sang.drops(x, y, z, s.surfaces ?? -1, { many: 18, high: 1.1, own: 77 });
  },

  /** Field, gate, water, pump, mill, pots: what the story does to them, and what a touch does. */
  works(s, clock, t) {
    const { touch, sang, yard, growth, ground } = this, f = s.field; let lift = s.gate, surge = 0, pull = 0, turn = s.angle; const rock = [0, 0, 0], g0 = on(SEAT.gate);
    touch.of('gate', (n, q) => { const k = hold(q, 0.12, 0.7, 0.5); if (n) { lift += 0.42 * Math.abs(swing(q, 1.9, 1.3)); } else lift += (f.reach > 0.2 ? 0.3 : 0.16) * k; surge = Math.max(surge, k); sang.drops(g0[0] + 0.12, g0[1] + 0.03, g0[2], q - 0.08, { many: 16, way: [0.45, 0], high: 0.9, own: n * 13 }); });
    touch.of('pump', (n, q) => { const [x, y, z] = on(SEAT.pump); pull = Math.max(pull, n ? 0.6 * Math.abs(swing(q, 1.6, 1.1)) : hold(q, 0.28, 0.5, 0.6)); for (let k = 0; k < 26; k += 1) { const age = ((q * 1.6 + k / 26) % 1) * 0.42, born = q - age; if (born < (n ? 0.2 : 0.3) || born > (n ? 0.7 : 1.5)) continue; sang.bits.add(x - 0.112 + 0.015 * some(k, 5), y + 0.64 - 0.4 * age - 3.4 * age * age, z + 0.26 + 0.12 * age, 0.035, 0.05, k % 3 ? '#d6f0fb' : '#ffffff', 0.9); } if (q > 0.6) sang.drops(x - 0.1, y + 0.06, z + 0.3, (q - 0.6) % 0.5, { many: 8, high: 0.6, own: 9 + n }); });
    touch.of('mill', (n, q) => { turn += (n ? -1 : 1) * 2.4 * smooth(q / 1.3) * (1 - smooth((q - 2.4) / 1.1)); const [x, y, z] = on(SEAT.mill, PLINTH + 0.2); sang.puff(x, y, z + 0.2, q - 0.15, { r: 0.24, color: '#f2e6cf', strong: 0.35 }); });
    POTS.forEach(([x, z, r], k) => touch.of(`pot${k}`, (n, q) => { if (n) { rock[k] += 0.2 * swing(q, 3.6, 1.5); const y = this.yard.pots[k].position.y + r * 1.1; sang.drops(x, y, z, q - 0.06, { many: 14, high: 1.3, own: k * 7 }); } else rock[k] += 0.3 * swing(q, 1.8, 1.5); }));
    if (f.reach > 0.2 || t < 0) surge *= 1; yard.show({ turn, pull, lift, rock, fire: s.fire, light: this.light }); ground.show(f, U.sunTo.value, this.light); growth.show(f); U.great.value = s.great; U.age.value = 0;
    // Strokes of the hoe: crumbs fly along the furrow with its head, dust where the blade goes in.
    for (const { at, e, t: q } of s.dig ?? []) { void at; sang.crumbs(e[0] + 0.05, e[1] + 0.02, e[2], q, { many: 20, way: [0.7, 0], own: 3, size: 0.042 }); sang.puff(e[0] + 0.05, e[1], e[2] + 0.03, q, { r: 0.22 }); }
    f.rows.forEach((r, n) => { if (r.cut > 0.02 && r.cut < 0.98) { const p = bed(r.cut, BED.rows[n]); for (let k = 0; k < 5; k += 1) sang.crumbs(p[0] - 0.06 * k, p[1] + 0.02, p[2], 0.05 + 0.07 * k, { many: 4, way: [0.3, 0], own: Math.floor(r.cut * 22 - k) * 5, size: 0.034, high: 0.8 }); } });
    // The water arrives: its head carries drops.
    if (s.runs && f.reach > 0.02 && f.reach < 0.3) sang.drops(g0[0] + 0.1, g0[1] + 0.03, g0[2], f.reach * 1.6, { many: 14, way: [0.5, 0], high: 0.8 });
    // A row that is touched: its earth hops, what grows there gives way; the second time a worm looks out.
    for (let n = 0; n < 3; n += 1) touch.of(`row${n}`, (kind, q, at, aside) => { const v = BED.rows[n], u = clamp(0.5 + aside / (bed(1, v)[0] - bed(0, v)[0]), 0.08, 0.92), p = bed(u, v); if (kind) { sang.peep(p[0], p[1] + 0.02, p[2] + 0.02, hold(q, 0.22, 2.0, 0.5), q); sang.crumbs(p[0], p[1] + 0.02, p[2] + 0.02, q, { many: 12, own: 41, size: 0.045, color: HOPS }); } else for (let k = -3; k <= 3; k += 1) { const b = bed(clamp(u + 0.09 * k, 0.03, 0.97), v), late = q - 0.06 * Math.abs(k); sang.puff(b[0], b[1] - 0.01, b[2] + 0.04, late, { r: 0.15, color: '#d8b48a', strong: 0.42 }); sang.crumbs(b[0], b[1] + 0.02, b[2] + 0.02, late, { many: 7, own: k * 9 + 30, size: 0.05, high: 1.6, color: HOPS }); } });
    for (let n = 0; n < 4; n += 1) growth.bow(n, 0, -99, 0.4, 0); for (let n = 0; n < 3; n += 1) touch.of(`row${n}`, (kind, q, at, aside) => { const v = BED.rows[n], p = bed(0.5, v); growth.bow(n, p[0] + aside, p[2], 0.42 + 0.5 * clamp01(q), hold(q, 0.1, 0.7, 0.5)); });
    growth.wide(0); touch.of('great', (n, q, at, aside) => growth.wide(hold(q, 0.1, 1.5, 0.9), 3.6 + aside + (n ? -4 : 4) * q / 2.2));
    // The light of a pointer that rests.
    const glow = (name, x, y, z, r, k = 1) => sang.breath(x, y, z, r, touch.warm(name) * k, clock); for (const [name, o] of touch.things) if (o.warm > 0.01) { const p = o.at, e = set0(this.set.position); glow(name, p.x - e.x, p.y - e.y, p.z - e.z - (['hen', 'cat', 'dog', 'duck'].includes(name) ? 0.4 : -0.05), o.r * (name === 'hen' ? 1.3 : 1.15)); }
  },

  /** From the sickle to the bread: what the story does with it, what flies and steams about it, and what a touch does. */
  kitchen(s, clock, t) {
    const { sang, touch, bread, growth } = this, p = s.props, wisps = (x, y, z, k, { r = 0.1, high = 0.5, many = 7, color = '#fff6e6', strong = 0.3, own = 0 } = {}) => { if (k > 0.02) for (let i = 0; i < many; i += 1) { const a = (clock * 0.34 + i / many + own) % 1; sang.bits.add(x + r * Math.sin(i * 2.4 + own) * (0.5 + a) + 0.05 * Math.sin(clock * 1.7 + i * 2 + a * 5), y + high * a, z + 0.4 * r * Math.cos(i * 1.9), r * (0.8 + 1.5 * a), r * (1.0 + 2.2 * a), color, strong * k * Math.sin(Math.PI * a) ** 1.3); } };
    if (s.cuts) s.cuts.forEach((a, n) => { const q = t - a, x = p.sickle.at[0] + 0.3; sang.crumbs(x, 0.62, -2.72, q, { many: 18, way: [0.5, 0], high: 0.9, size: 0.024, own: n * 9, color: ['#e8bd5c', '#c99434', '#f6dc94'] }); const e = p.sheaf[n]; sang.crumbs(e.at[0], e.at[1] + 0.6, e.at[2] + 0.1, q - 1.0, { many: 12, high: 0.6, size: 0.022, own: n * 13, color: ['#e8bd5c', '#c99434'] }); });
    p.sheaf.forEach((e, k) => touch.of(`sheaf${k}`, (n, q) => { e.lean += (n ? 0.16 : 0.24) * swing(q, n ? 2.6 : 1.5, 1.4); if (n) e.at[1] += 0.16 * arc(q / 0.42); sang.crumbs(e.at[0], e.at[1] + 0.75, e.at[2] + 0.1, q, { many: n ? 22 : 12, high: n ? 1.1 : 0.5, size: 0.026, own: 5 + k, color: ['#f0c860', '#d79c36', '#fbe4a0'] }); }));
    touch.of('wheat', (n, q, at, aside) => { const x = -0.33 + clamp(aside, -0.7, 0.7); growth.bow(3, x + (n ? 0 : 1.7 * (q - 0.35)), -2.9, 0.85, (n ? 0.9 * Math.abs(swing(q, 1.4, 1.2)) : 0.75 * hold(q, 0.1, 0.7, 0.6))); sang.crumbs(x, 1.55, -2.65, q, { many: n ? 26 : 10, high: n ? 1.0 : 0.4, size: 0.026, own: n * 7, color: s.field.gold > 0.6 ? ['#f0c860', '#d79c36', '#fbe4a0'] : ['#cfe58a', '#9cc455'] }); });
    // Flour: it runs out all round under the stone, over the spout, and falls white into the basket.
    if (s.mills) { const [mx, my, mz] = on(SEAT.mill, PLINTH), k = after(t, s.mills[1], 0.6), l = Math.hypot(...SPOUT), [dx, dz] = SPOUT.map((v) => v / l), foot = on(CANE)[1] + 0.05 + 0.13 * p.flour; if (k > 0) {
      for (let i = 0; i < 20; i += 1) { const a = (clock * 1.5 + i / 20 * 7) % 1, c = i * 2.399 + 0.3 * Math.sin(clock * 3), r = 0.35 + 0.05 * a; sang.bits.add(mx + Math.cos(c) * r, my + 0.15 - 0.03 * a * a, mz + Math.sin(c) * r, 0.022, 0.03, '#fffaf0', 0.95 * k); }
      for (let i = 0; i < 46; i += 1) { const a = (clock * 1.7 + i / 46) % 1, w = 0.13 * (some(i, 7) - 0.5) * (1 - 0.35 * a), q = 0.4 + (LIP - 0.395) * Math.min(1, a * 2) + 0.08 * Math.max(0, a - 0.5) * 2, y = a < 0.5 ? my + 0.135 - 0.03 * a : mix(my + 0.12, foot, (2 * a - 1) ** 1.6); sang.bits.add(mx + dx * q - dz * w, y, mz + dz * q + dx * w + 0.01, 0.036, 0.044, '#fffcf5', k); }
      wisps(CANE[0], foot + 0.03, CANE[1] + 0.05, k, { r: 0.12, high: 0.34, many: 5, strong: 0.2, color: '#fffdf6' }); } if (s.shakes > 0 && s.shakes < 1.2) { const v = this.hen.where('head', this.v).sub(this.set.position); sang.puff(v.x, v.y - 0.12, v.z + 0.16, s.shakes, { r: 0.2, color: '#fffaf0', strong: 0.4 }); } }
    touch.of('mill', (n, q) => { if (s.mills && p.flour > 0.05) { const [x, y, z] = on(SEAT.mill, PLINTH + 0.15); sang.puff(x, y, z + 0.25, q, { r: 0.42, color: '#fffaf0', strong: 0.7 }); sang.crumbs(x, y + 0.06, z + 0.2, q, { many: 24, high: 0.8, size: 0.026, own: n * 5, color: ['#fffaf0', '#f3e8d2'] }); } }); touch.of('basket', (n, q) => { const b = bread.basket; b.rotation.z = (n ? 0.22 : -0.17) * swing(q, n ? 2.4 : 1.7, 1.6); sang.crumbs(b.position.x, b.position.y + 0.14, b.position.z, q, { many: n ? 10 : 20, high: n ? 0.7 : 1.05, size: 0.03, own: n * 17, color: p.flour > 0.3 ? ['#fffaf0', '#f3e8d2'] : ['#e9b03a', '#f6cb62', '#c98a24'] }); });
    // The bread steams; touched, it swells and settles.
    if (s.bread) { const [x, y, z] = s.bread.at; let hot = s.bread.hot; touch.of('bread', (n, q) => { const k = hold(q, 0.12, 0.45, 0.8); hot += 1.6 * k; if (n) { for (const e of p.parts) e.at[1] += 0.13 * arc(q / 0.4) + 0.05 * arc((q - 0.42) / 0.3); sang.crumbs(x, y + 0.14, z, q, { many: 12, high: 0.8, size: 0.026, color: ['#d59a4a', '#f3dcae', '#b06a24'] }); } else p.puff += 0.75 * k + 0.12 * swing(q, 2.4, 2); }); wisps(x, y + 0.16, z + 0.03, hot, { r: 0.075, high: 0.5, many: 9, strong: 0.32 }); }
    let fire = s.fire; touch.of('oven', (n, q) => { fire += 1.2 * hold(q, 0.1, 0.6, 0.9); /* sparks before the mouth, not behind its glow */ sang.crumbs(MOUTH[0] + 0.14, MOUTH[1] + 0.06, MOUTH[2] + 0.21, q, { many: n ? 44 : 26, way: [0.04, 0.12], high: n ? 1.3 : 1.1, size: 0.042, life: 0.9, own: n * 23, color: ['#ffe07a', '#ff7a1f', '#fff6c8'] }); }); if (s.smoke > 0.05) wisps(SEAT.oven[0], 2.2, SEAT.oven[1] - 0.2, s.smoke, { r: 0.13, high: 1.1, many: 8, strong: 0.2, color: '#d9d2cc', own: 0.3 });
    // The lamp's flame, and its round of light.
    let glow = clamp01(p.lamp) * clamp01(p.table); touch.of('lamp', (n, q) => { const k = hold(q, 0.1, 0.8, 0.8); glow *= 1 + (n ? 0.2 : 0.35) * k; if (n) sang.crumbs(...bread.flame, q, { many: 18, high: 1.0, size: 0.018, color: ['#ffe08a', '#ffb347'] }); }); if (glow > 0.02) { const [x, y, z] = bread.flame, w = 1 + 0.1 * Math.sin(clock * 9) + 0.06 * Math.sin(clock * 15); sang.glow.add(x, y + 0.02, z, 1.0 * glow * w, 1.0 * glow * w, '#ffb052', 0.55 * glow); sang.glow.add(x, y + 0.02 * w, z + 0.01, 0.06, 0.13 * w * glow, '#ffe9a8', 1); sang.glow.add(x, y, z + 0.012, 0.044, 0.085 * w * glow, '#ffffff', 1); }
    // Crumbs while they eat; the plates go on the duck's back; the broom sweeps.
    if (s.crumbs) s.crumbs.forEach((b, n) => s.plates.forEach(([x, z], k) => sang.crumbs(x, land(x, z) + 0.12, z, t - b - 0.05 * k, { many: 9, high: 0.55, size: 0.022, own: n * 7 + k, color: ['#d59a4a', '#f3dcae', '#b06a24'] })));
    if (s.stack) { const b = s.duck, c = Math.cos(b.yaw), n = Math.sin(b.yaw), back = [b.x - 0.1 * n * b.size, b.y + (0.46 + b.up) * b.size, b.z - 0.1 * c * b.size]; p.plates.forEach((e, i) => { const k = s.stack[i], q = smooth(k); e.at = [mix(e.at[0], back[0], q), mix(e.at[1], back[1] + 0.024 * i, q) + 0.4 * arc(k), mix(e.at[2], back[2], q)]; }); }
    if (s.sweeps > 0.1) { const b = s.cat, a = Math.sin(clock * 4.2); sang.puff(b.x - 0.2 + 0.3 * a, land(b.x, b.z), b.z + 0.42, ((clock * 1.35) % 1) * 0.9, { r: 0.16, strong: 0.22 * s.sweeps }); }
    // In the new field earth flies behind the dog, the cat rakes, and grain flies from her wing.
    if (s.digs > 0.1) for (let i = 0; i < 3; i += 1) sang.crumbs(s.dog.x - 0.2, s.dog.y + 0.03, s.dog.z + 0.22, ((clock * 1.4 + i / 3) % 1) * 0.8, { many: 5, way: [-0.3, 0.2], own: Math.floor(clock * 1.4 + i / 3) * 5 + i, size: 0.034, high: 0.7, color: HOPS }); if (s.rakes > 0.1) sang.crumbs(s.cat.x + 0.2, s.cat.y + 0.02, s.cat.z + 0.36, ((clock * 1.43) % 1) * 0.7, { many: 5, own: Math.floor(clock * 1.43) * 3, size: 0.03, high: 0.5, color: HOPS });
    bread.show(p, clock, { night: clamp01((s.hour - 6.35) / 0.6) * (s.hour <= 7.01 ? 1 : clamp01(8 - s.hour)), fire: Math.min(2.3, fire) });
  },

  /** The golden grains: in the earth, on her palm, on their way into the furrow. */
  seeds(s, step, t, clock) {
    const { grains, v, hen, touch } = this, inv = this.set.position, wrist = hen.skin.joints[hen.sides[1].hand], /* the spot (a, b) of her palm, `up` over it */ palm = (a, b, up) => { v.set(a, 0, 0.07 + b).applyMatrix4(wrist.matrixWorld).sub(inv); const e = wrist.matrixWorld.elements, k = e[5] < 0 ? -1 : 1; v.x += e[4] * k * up; v.y += e[5] * k * up; v.z += e[6] * k * up; return v; };
    if (step.act === 'grains') {
      this.grown = [s.found, s.lifts]; const lift = after(t, s.lifts, 0.4), spots = [[-0.12, 0, -2.13], [-0.02, 0, -2.0], [-0.21, 0, -2.0], [-0.11, 0, -1.9], [0.07, 0, -2.12], [-0.29, 0, -2.12], [0.1, 0, -1.93]]; spots.forEach(([x, , z], n) => { const at = s.found - 0.05 + n * 0.13, up = clamp01((t - at) / 0.32), k = clamp01((lift * 1.5 - n * 0.07)), y = land(x, z) + mix(-0.05, 0.022, smooth(up)) + 0.11 * arc(up); let gx = x, gy = y, gz = z; if (k > 0) { const h = palm(...HEAP[n], 0.034); gx = mix(x, h.x, smooth(k)); gy = mix(y, h.y, smooth(k)) + 0.12 * arc(k); gz = mix(z, h.z, smooth(k)); } let size = 0.042, turn = n * 2.3 + 0.4, tip = 0.15 * Math.sin(n); touch.of('grain', (q, l) => { const w = clamp01((l - n * 0.05) / 0.5); gy += (q ? 0.1 : 0.2) * arc(w); turn += (q ? 6.28 : 0) * smooth(w); size *= 1 + 0.25 * arc(w); }); if (up > 0) { grains.put(gx, gy, gz, size, turn, tip); const gleam = Math.max(arc((t - at - 0.1) / 0.6), 0.55 * Math.max(0, Math.sin(clock * 2.4 + n * 1.9)) ** 6); this.sang.breath(gx, gy, gz + 0.02, 0.075 + 0.035 * gleam, (0.1 + 0.42 * gleam) * (1 - 0.75 * k), clock); this.sang.crumbs(x, land(x, z), z, t - at, { many: 6, own: n * 11, size: 0.022, high: 0.7, life: 0.5 }); } }); return;
    }
    if (s.palm > 0.02) { const k = s.palm; HEAP.forEach(([a, b], n) => { const h = palm(a, b, 0.034); let y = h.y, turn = n * 2.3 + 0.4; touch.of('grain', (q, l) => { const w = clamp01((l - n * 0.05) / 0.5); y += (q ? 0.09 : 0.18) * arc(w); turn += 6.28 * smooth(w); }); grains.put(h.x, y, h.z, 0.042 * smooth(k * 6 - n * 0.6 + 1), turn, 0.15 * Math.sin(n)); }); }
    if (s.throws?.k > 0.5) { const q = (s.throws.swing - 0.36) / 0.75; if (q > 0 && q < 0.9) { palm(0, 0.03, 0.03); const a = [v.x, v.y, v.z], row = Math.floor(clock * 0.75) % 3; for (let n = 0; n < SEEDS; n += 1) { const e = seed(row, n), k = clamp01((q - 0.03 * n) / 0.5); if (k > 0) grains.put(mix(a[0], e[0], k), mix(a[1], e[1] + 0.012, k * k * 0.55 + k * 0.45) + 0.24 * arc(k), mix(a[2], e[2], k), 0.034 * (1 - smooth((q - 0.72) / 0.18)), n * 1.9 + k * 5, k * 4 * (1 - k)); } } }
    for (const { r, at } of s.sows ?? []) { const q = t - at; if (q < 0 || q > 2.4) continue; palm(0, 0.03, 0.03); const from = (this.throws ??= {}), key = `${r}`; if (q < 0.1 || !from[key]) from[key] = v.toArray(); for (let n = 0; n < SEEDS; n += 1) { const b = q - 0.02 - 0.045 * n, k = clamp01(b / (0.36 + 0.025 * n)); if (b < 0) continue; const e = seed(r, n), a = from[key], hop = b > 0.36 + 0.025 * n ? 0.05 * arc((b - 0.36 - 0.025 * n) / 0.2) : 0, down = smooth((q - 0.85 - 0.75 * (n / SEEDS) - 0.05) / 0.2); grains.put(mix(a[0], e[0], k), mix(a[1], e[1] + 0.012, k * k * 0.55 + k * 0.45) + 0.26 * arc(k) + hop - 0.06 * down, mix(a[2], e[2], k), 0.034 * (1 - down), n * 1.9 + k * 5, k * 4 * (1 - k)); } }
  },

  /** The soft dark under those that move, and under what is put down. */
  shades(s) { const { ground } = this, a = s.hen, lift = clamp01(1 - 2 * (a.y - land(a.x, a.z))); ground.under(0, a.x, a.z, 0.42, 0.62 * lift); ground.under(1, s.dog.x + 0.05, s.dog.z, 0.62, 0.6); [['cat', 0.5], ['duck', 0.34]].forEach(([n, r], i) => { const b = s[n], low = clamp01(1 - 2.2 * (b.y - land(b.x, b.z))); ground.under(2 + i, b.x, b.z, r, 0.55 * low); }); ground.under(4, ...[0, 2].map((q) => onTable()[q]), 0.5, 0.6 * s.props.table); s.props.sheaf.forEach((e, i) => ground.under(5 + i, e.at[0], e.at[2], 0.3, 0.55 * clamp01(e.size))); },

  /** All that answers a touch. */
  touchable() {
    const touch = this.touch = new Touch(this.el), at = (out, x, y, z) => out.set(x, y, z).add(this.set.position), body = (who, name, up, fwd = 0) => (out) => { who.where(name, out); out.y += up; out.z += fwd; return true; }, act = () => this.plan.steps[this.now?.i ?? 0].act;
    touch.add('hen', 0.36, body(this.hen, 'head', -0.06, 0.02)); for (const [n, r, up] of [['cat', 0.36, 0.28], ['dog', 0.4, 0.26], ['duck', 0.38, 0.34]]) touch.add(n, r, (out) => { const p = this.s?.[n]; if (!p) return false; this[n].where('head', out); const e = this.set.position; out.lerp((this.w ??= V()).set(p.x + e.x, p.y + up + e.y, p.z + e.z), 0.45); out.z += 0.1; return true; });
    touch.add('grain', 0.13, (out) => { const a = act(); const { t } = this.now, [found, lifts] = this.grown ?? [0, 0]; const lies = a === 'grains' && t > found && t < lifts, own = touch.things.get('grain'); /* wide on the ground, small on her palm */ own.long = lies ? [0.28, 0.18] : [0.1, 0.06]; own.r = lies ? 0.13 : 0.085; /* her face stays free to be touched */ if (lies) return at(out, -0.1, 0.2, -2.0); if (!['grains', 'plant'].includes(a) || (a === 'grains' && t < lifts + 0.3)) return false; const o = this.hen.skin.joints[this.hen.sides[1].hand]; o.getWorldPosition(out); out.y += 0.02; out.z += 0.1; return true; });
    BED.rows.forEach((v, r) => { const p = bed(0.5, v); touch.add(`row${r}`, 0.12, (out) => at(out, p[0], p[1] + 0.02, p[2]), [(bed(0.97, v)[0] - bed(0.03, v)[0]) / 2, 0.19]); }); touch.add('gate', 0.24, (out) => at(out, SEAT.gate[0], land(...SEAT.gate) + 0.26, SEAT.gate[1])); touch.add('pump', 0.4, (out) => at(out, SEAT.pump[0], land(...SEAT.pump) + 0.62, SEAT.pump[1])); touch.add('mill', 0.36, (out) => at(out, SEAT.mill[0], land(...SEAT.mill) + PLINTH + 0.24, SEAT.mill[1])); POTS.forEach(([x, z, r], k) => touch.add(`pot${k}`, r * 1.15, (out) => at(out, x, this.yard.pots[k].position.y + r * 0.6, z))); [0, 1, 2].forEach((k) => touch.add(`fly${k}`, 0.17, (out) => at(out, this.sang.at[k].x, this.sang.at[k].y, this.sang.at[k].z))); touch.add('wheat', 0.62, (out) => { const f = this.s?.field; return f && f.tall > 0.5 && f.laid < 0.9 ? at(out, -0.33 + 0.4 * Math.max(0, f.laid), 1.0, -2.85) : false; }, [0.72, 0.4]); const p = () => this.s?.props;
    touch.add('bread', 0.27, (out) => { const b = this.s?.bread; return b && p().parts[0].size > 0.5 && this.s.props.parts[1].size > 0.5 ? at(out, b.at[0], b.at[1] + 0.09, b.at[2] + 0.02) : false; }); touch.add('oven', 0.3, (out) => ((this.s?.fire ?? 0) > 0.3 ? at(out, MOUTH[0], MOUTH[1] + 0.14, MOUTH[2]) : false)); touch.add('lamp', 0.2, (out) => (p()?.lamp > 0.4 && p().table > 0.9 ? at(out, ...this.bread.flame) : false)); [0, 1, 2].forEach((k) => touch.add(`sheaf${k}`, 0.27, (out) => { const e = p()?.sheaf[k]; return e?.size > 0.9 ? at(out, e.at[0], e.at[1] + 0.62, e.at[2]) : false; })); touch.add('basket', 0.17, (out) => { if (!(p()?.basket > 0.9)) return false; const b = this.bread.basket.position; return at(out, b.x, b.y + 0.1, b.z); });
    touch.add('jug', 0.4, (out) => at(out, JUG[0], land(...JUG) + 0.45, JUG[1]));
    touch.add('great', 0.6, (out) => at(out, 3.6, 1.2, -11.5), [6, 1.2]);
  },

  /** The word, up in the sky over the house. */
  write(i, t, clock) {
    const { words } = this, soft = this.lens(), one = (n, now, gone) => { const step = this.plan.steps[n], home = soft ? LENS : WORD[step.act] ?? WORD.plant, /* the crown of the tree comes over when the yard moves to the left: the word gives way */ at = soft ? home : [home[0] + 0.95 * Math.min(0, this.aside + 0.25), ...home.slice(1)]; if (step.big) words.say(n, this.sec(step.at[step.key]) - 0.05, now, gone, at, clock); }; words.begin(); const b = this.origin(i); if (b && t < 0.4) one(b.i, b.t + t, after(t, 0, 0.35)); one(i, t, this.plan.steps[i].game ? after(t, this.sec(this.plan.steps[i].game.yours) - 0.35, 0.4) : 0);
  },
});
const set0 = (p) => p;
