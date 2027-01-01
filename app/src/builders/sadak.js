/**
 * "Safe on the road": a girl, her grandfather and a street dog at a crossing in a
 * calm small-town street after a morning rain. The plan comes from
 * tools/build/roadsafety.js, the second of every spoken word from
 * tools/build/road-times.json.
 *
 * The street is in sadak-street.js and its parts, the two people in sadak-folk.js,
 * what they do in sadak-acts.js.
 *
 * THE VIEW. The child stands still on the footpath; the whole set comes to him, slowly,
 * so that what a step teaches is near: `seat` says where it is at any second.
 *
 * FLOW. It is one piece, like a small film. Everything is a sum of the second of the
 * step, and in the first second or so of a step it is mixed out of the last step going
 * on. So nothing jumps, a pause holds all still, and Back, Next and a photograph always
 * show the same.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { loadOutlines } from './letter3d.js';
import { feel, settle, trail } from './jadu-folk.js';
import { letGo, studioLight } from './finish-kit.js';
import { letPeopleGo } from './manghar-skin.js';
import { RED, flatWord, solidWord } from './bhedbaada-words.js';
import { Folk } from './sadak-folk.js';
import { follow } from './sadak-hair.js';
import { CROSSING, CUT, HOPS, LAST, goes, hopsAt, looking, play, ways } from './sadak-acts.js';
import { Town, letTownGo } from './sadak-town.js';
import { Life } from './sadak-life.js';
import { Mirror, WET, grounds, letWetGo } from './sadak-wet.js';
import { HUES, Lights, lampAt } from './sadak-lamp.js';
import { Vehicle } from './sadak-cars.js';
import { Cycle, Riders, ridingSeat } from './sadak-ride.js';
import { NAMES, Traffic, dirOf } from './sadak-traffic.js';
import { Dog } from './sadak-dog.js';
import { blinks, letDogGo } from './sadak-dog-body.js';
import { JOINS, dogAt } from './sadak-dog-acts.js';
import { Answers } from './sadak-touch.js';
import { FLIGHT, FLY, Lanterns, RoadKhel } from './sadak-khel.js';
import { hold } from './phulwari-touch.js';
import { LANE, LOW, NEAR, U, after, blend, clamp01, directed, dripping, during, mix, pop, smooth } from './sadak-stuff.js';

/** How long a new step is mixed out of the last one. */
const FLOW = 1.3;
/** In these steps a new picture begins, as in a film: the old one goes dark, and the new one is there before half a second is over. */
const CUTS = ['look', 'footpath', 'helmet', 'safe'];
/** The colour of a word that names a lamp, and of the thin edge round it. */
const HUE = { red: ['#dc1f14'], amber: ['#ffab0a', '#4a2508'], green: ['#12963a'] };
/** The word stands in the sky, always at the same place before the child. */
const WORD = { x: -1.72, y: 3.05, z: -3.4, cap: 0.5, mid: 0.42, small: 0.36, hindi: 0.27 };

/** How long the picture takes to go dark, and to come back, when the child is put in another place in a headset (milliseconds). */
const BLINK = 250;
/** Where the street stands in a headset when they have crossed: the two near and, in step 8, a little to the right at once, so that the cards have their room and nothing need move again. */
const AT_GATE = { hands: [2.27, 0, 4.8], safe: [1.05, 0, 5.2] };

/** The view goes after them: softly off, evenly, softly to rest. */
const glide = (k) => { const q = clamp01(k); return 0.6 * smooth(q) + 0.4 * q; };

/** Of a solid letter only what can be seen: its front and sides, and of the pale edge only the front. */
const front = (m) => { m.traverse((o) => { if (!o.isMesh) return; const g = o.geometry, p = g.getAttribute('position'), n = g.index ? g.index.count : p.count, at = (i) => (g.index ? g.index.getX(i) : i), out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)).sub(a); c.fromBufferAttribute(p, at(i + 2)).sub(a); b.cross(c); const l = b.length(); if (l > 1e-12 && b.z / l > (o === m ? -0.2 : 0.3)) out.push(at(i), at(i + 1), at(i + 2)); } g.setIndex(out); }); return m; };

AFRAME.registerComponent('sadak', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 9.4; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; });
    const root = new THREE.Group(), set = new THREE.Group(); root.add(set); Object.assign(this, { root, set }); this.light = studioLight(root, { color: '#ffcf96', strong: 2.1, from: [-4.6, 3.4, -5.6], to: [0, 0.7, -2.4] }); /* the warm rim of the low sun */
    this.folk = new Folk(set); this.paths = new Map(); this.words = new Map(); this.gone = false;
    this.town = new Town(set); this.life = new Life(set); this.floor = grounds(); set.add(this.floor.road, this.floor.near, this.floor.far); this.mirror = new Mirror();
    this.folk.both.forEach((who, w) => this.mirror.add(who.group, w ? [0.95, 1.7, 0.6] : [0.95, 1.32, 0.6], true));
    this.lights = new Lights(set); this.vehicles = Object.fromEntries(NAMES.map((n) => { const v = n === 'cycle' ? new Cycle(set) : new Vehicle(set, n), { long, wide, high } = v.kind; this.mirror.add(v.group, [long + 0.3, high + 0.16, 2, 0, 0, wide * 0.42]); return [n, v]; })); this.dog = new Dog(set); this.mirror.add(this.dog.body.group, [1.3, 0.95, 0.8], true);
    this.riders = new Riders(set); this.mirror.add(this.riders.group, [1.9, 1.3, 0.6]); this.traffic = new Traffic(this.plan, (n, name) => this.sec(this.plan.steps[n].at?.[name])); this.extra = 0; this.answers = new Answers(this); this.lanterns = new Lanterns(set); this.khel = new RoadKhel({ el: this.el, root }); this.games = this.plan.steps.flatMap((s, n) => (s.game ? [n] : []));
    this.world = { play, joins: JOINS, dog: [1.1, 0.5, -1.7], way: (w) => this.waysOf(this.world.lang)[w], clock: (i, t) => this.starts[i] + t, origin: (i) => this.root_(i), won: (i) => this.won(i), lang: 'en', touches: [] };
    loadOutlines().then((font) => {
      if (this.gone) return;
      for (const { word: [text, hindi], hue } of this.plan.steps) {
        if (this.words.has(text)) continue; const rows = text.split('\n'), long = Math.max(...rows.map((r) => r.length)), cap = long > 8 || (long > 7 && rows.length > 1) ? WORD.small : long > 5 || rows.length > 1 ? WORD.mid : WORD.cap, g = new THREE.Group(); g.visible = false;
        g.userData.parts = rows.map((r, i) => { const m = front(solidWord(font, r, HUE[hue]?.[0] ?? RED, cap)); if (HUE[hue]?.[1]) m.children[0].material.color.set(HUE[hue][1]); directed(m.geometry); m.position.y = (rows.length - 1 - i) * cap * 1.3; g.add(m); return m; }); const hi = flatWord(hindi, WORD.hindi); hi.position.set(0, -0.31, 0.03); g.add(hi); g.userData.more = hi; root.add(g); this.words.set(text, g);
      }
    });
    this.lampLight = new THREE.PointLight('#ff2010', 0, 5.5, 1.7); set.add(this.lampLight); this.dim = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), new THREE.MeshBasicMaterial({ color: '#0d0a08', side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); this.dim.renderOrder = 60; this.dim.frustumCulled = false; this.dim.visible = false; this.dim.userData = { castShadow: false, receiveShadow: false }; root.add(this.dim);
    set.traverse((o) => { if (o.isMesh) directed(o.geometry); }); this.el.setObject3D('play', root);
  },
  /** Prints, shaders and small pictures are made in the dark, before the first word (get-ready.js). */
  getReady(how) { if (!this.khel.cards.length) this.khel.build(); this.dark_ = true; return getReady(this, how, () => this.khel.ready && this.words.size > 0).finally(() => { this.dark_ = false; }); },
  remove() {
    this.gone = true; this.folk.remove(); this.riders.remove(); this.light.remove(); this.town.remove(); this.life.remove(); this.mirror.remove(); this.lights.remove(); this.dog.remove(); this.answers.remove(); this.khel.remove(); this.lanterns.dispose(); Object.values(this.vehicles).forEach((v) => v.remove());
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) m?.[k]?.dispose?.(); m?.dispose?.(); } });
    letPeopleGo(); letTownGo(); letWetGo(); letDogGo(); letGo(); this.el.removeObject3D('play');
  },
  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },

  tick(time, delta) {
    const number = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = number - 1, t = stepSeconds(), sec = Math.max(0, delta ?? 16) / 1000, { set, folk } = this;
    // Where the lesson was when this step began: the new step grows out of that, also after Back and Next. A step that begins again begins from its own beginning.
    const lang = this.spoken(), again = this.now?.i === i && t < this.now.t - 0.05, other = this.now && this.now.i !== i, before = this.now?.t ?? 0; if (other) this.last = { ...this.now, won: this.won(this.now.i), calm: this.traffic.calm() }; if (again) this.last = null; this.still = other ? 0 : (this.still ?? 0) + sec; this.world.lang = lang; this.khel.see(i + 1, this.plan.steps[i], t, lang); this.now = { i, t };
    // A cut: for a moment still the old picture, while it goes dark; then the new one.
    const from = this.origin(i), cut = this.cut = !!from && this.jumps(i, from), old = cut && t < CUT, on = this.on = old ? { i: from.i, t: from.t + t } : { i, t }, dark = cut && t < 0.6 ? smooth(t / (CUT - 0.05)) * (1 - smooth((t - CUT - 0.02) / 0.2)) : 0, clock = this.starts[on.i] + on.t, step = this.plan.steps[on.i];
    this.light.tick(); this.life.tick(clock); U.beat.value = clock % 1000; dripping(clock); { const { dim } = this; dim.visible = dark > 0.003; dim.material.opacity = dark; if (dim.visible) { this.el.sceneEl.camera?.getWorldPosition(dim.position); this.root.worldToLocal(dim.position); } }
    if (this.at_ === undefined || on.i !== this.at_ || again || lang !== this.traffic.lang) { const flows = other && !cut && this.last.i === i - 1; this.at_ = on.i; this.extra = 0; this.answers.fresh(); this.traffic.enters(on.i, lang, flows); } else if (t === before && this.traffic.presses.length && t < 60) this.extra += sec; /* the lesson stands still, but the button was pressed: the street goes on */
    const soft = !!this.el.sceneEl.renderer?.xr?.isPresenting || this.asIfWorn; if (!soft) this.soft = false; set.position.set(...(this.look ?? (soft ? this.resting(on.i, on.t, cut && !old && t < 0.4) : null) ?? this.flow(on.i, on.t, (n, at) => this.seat(n, at)))); set.updateMatrixWorld(); this.answers.tick(sec); const rides = step.act === 'helmet'; folk.both.forEach((who) => { who.group.visible = !rides; }); folk.stick.visible = this.dog.space.visible = this.dog.body.group.visible = !rides;
    // The street: the light, who drives and who stands.
    const street = this.traffic.at(this.clock()), cars = this.cars = {}, { glow, lit } = street, swell = this.swell(on.i, on.t); for (const n of NAMES) {
      const c = street.cars[n], v = this.vehicles[n], d = dirOf(c), rev = this.revs(on.i, on.t, n), cc = cars[n] = { ...c, dir: d, z: LANE[c.lane], y: LOW, lamp: 0, blink: 0, roll: 0, look: -d * c.look * 1.3, brake: clamp01(c.brake), shake: c.away ? 0 : (0.0011 + 0.0042 * rev) * Math.sin(clock * 52 + d) }; cc.nod -= 0.012 * rev; cc.lamp = 0.7 * rev; v.group.visible = !c.away; if (c.away) continue; if (this.plan.steps[on.i].act === 'look') this.winks(n, cc, on.t); this.answers.car(n, cc); v.show(cc); const [tx, ty, tz] = v.spot('tail'), q = NAMES.indexOf(n), a = WET.lampAt.value[2 + q], h = WET.lampHue.value[2 + q]; a.set(tx, ty, tz, 0.07); h.set(1, 0.06, 0.03).multiplyScalar(1.5 * cc.brake);
      WET.under.value[q]?.set(cc.x, cc.z, v.kind.long / 2, v.kind.wide / 2);
    } NAMES.forEach((n, q) => { if (cars[n].away) { WET.lampHue.value[2 + q].set(0, 0, 0); WET.under.value[q]?.set(0, 50, 1, 1); } }); glow[lit] *= 1 + swell; this.lights.show(glow, this.answers.push(street.calls)); this.lit = lit; { const L = this.lampLight, p = lampAt(lit, 0.42); L.position.set(...p); L.color.setRGB(...HUES[lit]); L.intensity = glow[lit] * (0.22 + 0.5 * swell) * [1, 0.8, 0.45][lit]; /* on the road and the leaves; skin stays warm brown, above all in the green */ } this.ground(on.i, on.t);
    // The scooter and its two riders have step 10 for themselves.
    if (this.riders.visible !== rides) this.riders.showAll(rides); this.town.turn(this.el.sceneEl.camera, !!this.el.sceneEl.renderer?.xr?.isPresenting); this.town.near.visible = this.town.boughs.visible = !rides; /* the tree of the footpath stands between us and the scooter */ if (rides) { const [wink, side] = this.answers.scooter(); this.riders.act(step, on.t, clock, sec, { sec: (v) => this.sec(v), won: this.won(on.i), off: set.position, touches: this.answers.riding(), warm: this.answers.warm('scooter'), wink, side }); }
    // The dog.
    const eye = [-set.position.x, 1.26 - set.position.y, 0.22 - set.position.z], dogWorld = { sec: (v) => this.sec(v), clock, eye, lamp: lampAt(lit), auto: [Math.max(-4, Math.min(4, cars.auto.x)), 0, LANE.near], girl: this.between ?? [-0.9, 0.95, -2.1] }; let pose = this.flow(on.i, on.t, (n, at) => dogAt(this.plan.steps[n], at, { ...dogWorld, won: this.won(n) })); pose = this.answers.dog(pose, eye); this.dog.show(pose, { lid: blinks(clock, 3), clock }); this.world.dog = [pose.x, 0.5, pose.z]; this.world.touches = this.answers.people();
    // Where they were a moment ago, so that hair and cloth follow late; then now.
    const spot = (who) => { const b = who.group.position, p = who.hips.position; return { x: b.x + p.x, y: b.y + p.y, z: b.z + p.z, turn: 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w) + who.body.rotation.y + who.head.rotation.y * 0.7 }; };
    if (!rides) {
    folk.act(this.plan, on.i, Math.max(cut && !old ? CUT : 0, on.t - 0.13), this.world); const was = folk.both.map(spot); folk.act(this.plan, on.i, on.t, this.world); { const [g, o] = folk.both.map((who) => who.group.position), f = ['look', 'hands', 'footpath', 'safe'].includes(step.act); this.between = f ? [g.x, g.y + 1.0, g.z] : [(g.x + o.x) / 2 - 0.18, 0.95, (g.z + o.z) / 2 + 0.1]; }
    folk.both.forEach((who, n) => { const now = spot(who), a = was[n], yaw = 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w), c = Math.cos(yaw), s = Math.sin(yaw), dx = a.x - now.x, dz = a.z - now.z, turn = Math.atan2(Math.sin(a.turn - now.turn), Math.cos(a.turn - now.turn)); trail(who, { x: c * dx - s * dz, y: a.y - now.y, z: s * dx + c * dz, turn }, clock); settle(who); feel(who, sec, clock); if (who.whiskers) follow(who); who.skinOf.sync(); });
    }
    const lamps = (n) => this.lantern(n, i, t); const more = (n) => this.answers.lantern(n); this.lanterns.show(clock, lamps, more); this.answers.draw(clock, this.vehicles, cars, (add) => { this.lanterns.glow(clock, lamps, add, more); this.aside(on, add); this.buckle(on, add); }); this.khel.asIfWorn = this.asIfWorn; this.khel.show(t, sec, { lamp: this.games.indexOf(i), set: set.position, at: soft ? { x: -0.66, y: 1.4, z: -1.75, size: 0.74 } : { x: -0.98, y: 1.2, z: -1.06, size: 0.62 } }); this.write(i, t, clock); this.mirror.tick(set, this.el.sceneEl.object3D, this.el.sceneEl.renderer);
  },

  /** A number (or a set of numbers) of step `i` at second `t`, mixed out of the last step going on while the new one begins. */
  flow(i, t, of) { const b = t < FLOW ? this.root_(i) : null; return b ? blend(of(b.i, b.t + t), of(i, t), smooth(t / FLOW)) : of(i, t); },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** What step `i` grows out of: nothing, when it begins with a cut. */
  root_(i) { const b = this.origin(i); return b && this.jumps(i, b) ? null : b; },
  /** Does step `i` begin with a cut? Always where a new picture begins; and wherever somebody would have to be in another place at once (Next pressed early, or Back). */
  jumps(i, from) {
    if (this.plan.steps[i].act === 'hands' && from.calm === false) return true; /* Next pressed while a car still rolled: nobody steps onto the road then; the step begins with its own picture, where all stand */
    const steps = this.plan.steps; if (CUTS.includes(steps[i].act) || steps[from.i].act === 'helmet') return true; const key = `${i}|${from.i}|${from.t.toFixed(1)}|${this.world.lang}`; if (this.jump?.key === key) return this.jump.is;
    const eye = [0, 0, 0.22], is = this.waysOf(this.world.lang).some((w) => { const a = w.at(this.starts[from.i] + from.t, eye), b = w.at(this.starts[i], eye); return Math.hypot(a.x - b.x, a.z - b.z) > 0.45; }); this.jump = { key, is }; return is;
  },
  /** The ways of the two, in the language that is heard: they step off on its own word. */
  waysOf(lang) { if (!this.paths.has(lang)) this.paths.set(lang, ways(this.folk.both, this.starts, this.plan.steps, (v) => (typeof v === 'number' ? v : v?.[lang] ?? v?.en ?? 0))); return this.paths.get(lang); },
  /** The second at which the right card of step `i` was found (never, while the question stands). */
  won(i) { return this.now?.i === i ? this.khel?.right ?? Infinity : this.last?.i === i ? this.last.won ?? Infinity : this.plan.steps[i].game ? this.plan.steps[i].length - 4.5 : Infinity; },
  /** How bright lantern `n` of the gate is: it begins to glow when the spark of its own question arrives, and stays. */
  lantern(n, i, t) { const own = this.games[n]; if (own === undefined || i < own) return 0; const l = this.last; if (i > own) return i === own + 1 && l?.i === own && t < 2 ? Math.max(smooth(t / 1.2), smooth((l.t + t - (l.won ?? 0) - FLY - FLIGHT + 0.1) / 0.6)) : 1; return smooth((t - this.won(own) - FLY - FLIGHT + 0.1) / 0.6); },
  /** What the ground itself shows: stripes that shine one after the other, sun spots that answer a foot. */
  ground(i, t) {
    const { act, at, length } = this.plan.steps[i], W = WET.walk.value, s = this.won(i); let front = -9, k = 0, all = 0; const wave = (from, over = 1.9) => { const q = (t - from) / over; if (q > -0.2 && q < 1.25) { front = -1 + 9 * q; k = 1; } };
    if (act === 'zebra') { wave(this.sec(at.zebra) - 0.1, 2.1); wave(this.sec(at.again) - 0.6, 1.8); wave(s + 0.4, 1.9); all = 0.1 * during(t, this.sec(at.zebra), length, 0.6); } else if (act === 'look') all = 0.3 * after(t, this.sec(at.right2) + 0.2, 0.6); else if (act === 'hands') { const g = this.folk.both[0].group.position.z; front = (NEAR - 0.1 - g) / 0.565; k = 0.5 * during(t, this.sec(at.walk), this.sec(at.walk) + CROSSING, 0.5); all = 0.3 * (1 - after(t, this.sec(at.walk), 0.8)); } { const own = this.answers.stripes(); if (own) [front, k] = own; } W.set(front, k, all);
    const hop = act === 'footpath', begins = hop ? hopsAt((v) => this.sec(v), at) : 0; WET.hop.value = hop ? 1 : 0; for (let n = 0; n <= HOPS.n; n += 1) { const q = WET.spots.value[n], down = begins + (n - 1) * HOPS.every + HOPS.over; q.set(HOPS.from - HOPS.long * n, HOPS.z + 0.03, 0.225, hop && n ? 1.2 * after(t, down - 0.03, 0.07) * (1 - 0.75 * after(t, down + 0.1, 0.9)) + this.answers.spot(n) : hop ? this.answers.spot(n) : 0); }
  },
  /** A second that is another in each language. */
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0; },
  /** The second of the street: the lesson's own, and what went by while the lesson stood still. */
  clock() { return (this.on?.t ?? this.now?.t ?? 0) + this.extra; },
  /** On its word a lamp swells: `red`, `yellow`, `green` of step 2, and the one lamp of steps 3 to 5. */
  swell(i, t) { const { act, at } = this.plan.steps[i], one = (n) => { const s = this.sec(at[n]); return after(t, s - 0.02, 0.12) * (1 - after(t, s + 0.45, 0.7)); }; return act === 'light' ? Math.max(one('red'), one('yellow'), one('green'), 0.4 * one('light')) : act === 'stop' ? Math.max(one('red'), 0.7 * one('stop')) : act === 'ready' ? one('yellow') : act === 'go' ? one('green') : 0; },
  /** Yellow: the engines hum. How much each does at this moment. */
  /** Step 7: whoever waits on the side they look at says so: the auto on the right winks, then the bus on the left. */
  winks(n, c, t) { const { at } = this.plan.steps[6], l = t - (n === 'auto' ? this.sec(at.right1) : n === 'bus' ? this.sec(at.left) : Infinity) - 0.12; if (!(l > 0 && l < 1.3)) return; const k = during(l, 0.02, 0.95, 0.12); c.lamp = Math.max(c.lamp, k * (0.5 + 0.5 * Math.sign(Math.sin(l * 13)))); c.nod += 0.014 * Math.sin(l * 11) * k; c.y += 0.014 * Math.abs(Math.sin(l * 8)) * k; },
  /** And a soft warm light lies on that side of the road. */
  /** The strap closes under his chin: a small glint there, and a soft click (made, not played from a file). */
  buckle(on, add) {
    if (this.plan.steps[on.i].act !== 'helmet' || !this.riders.visible) { this.shut = null; return; } const c = this.riders.click, l = on.t - c; if (this.shut?.i === on.i && this.shut.t < c && l >= 0 && l < 0.25) this.answers.play([[1180, 0], [1760, 0.055]], 0.03, 0.05, 'triangle'); this.shut = { i: on.i, t: on.t };
    if (l < -0.02 || l > 0.75) return; const p = this.riders.buckle(), k = hold(l + 0.02, 0.07, 0.12, 0.5); add(p.x, p.y, p.z + 0.03, 0.12 + 0.16 * k, 0.12 + 0.16 * k, '#ffe9b0', 0.95 * k);
  },
  aside(on, add) { const step = this.plan.steps[on.i]; if (step.act !== 'look') return; const q = looking((v) => this.sec(v), step, on.t); if (q > 0.02) add(1.55, 0.3, -3.0, 3.0, 1.9, '#ffdf9a', 0.42 * q); else if (q < -0.02) add(-3.1, 0.35, -4.9, 4.0, 2.4, '#ffdf9a', -0.42 * q); },
  revs(i, t, n) { const { act, at } = this.plan.steps[i]; if (act !== 'ready' || n === 'cycle') return 0; /* a bicycle has no engine */ const s = this.sec(at.ready) + { auto: 0, car: 0.25, bus: 0.5 }[n]; return Math.max(during(t, s - 0.1, s + 0.75, 0.2), 0.75 * during(t, s + 0.95, s + 1.6, 0.2), 0.3 * after(t, s, 0.3)); },
  /** While a question stands all goes a little to the right: the cards stand at the left, before nobody. */
  asks(n, t) { const { yours } = this.plan.steps[n]; if (!yours) return 0; const e = this.sec(yours); return after(t, e - 0.35, 1.05) * (1 - after(t, this.won(n) + 2.95, 1.1)); /* back to the middle only when the plate with the answer has gone: it would lie on a face */ },
  /** Where the set is on a flat screen: how much it has come to the side, up and near. */
  seat(n, t) {
    const step = this.plan.steps[n], { act, at, length } = step, s = (v) => this.sec(v), ask = this.asks(n, t), more = { stop: [0.85, 0, 0], go: [0.85, 0, 0], zebra: [1.6, -0.05, 0], hands: [1.25, 0, -0.1], helmet: [0.5, 0, 0] }[act] ?? [0, 0, 0], side = [1.15, 0.2, 0.62], behind = [1.1, 0.2, 0.72], over = [1.1, 0.12, 5.15]; let p = [0, 0, 0];
    if (act === 'light') { const k = after(t, 0.1, 1.5) * (1 - after(t, s(at.green) + 1.2, 1.6)); p = [-0.06 * k, -0.12 * k, 1.3 * k]; } else if (act === 'stop') p = [-0.12, 0, 0.05]; else if (act === 'ready') p = [-0.08, 0.09, 0.3]; else if (act === 'go') p = blend([-0.12, 0, 0.04], side, after(t, length - 3.0, 2.8)); else if (act === 'zebra') p = side; else if (act === 'look') p = behind;
    else if (act === 'hands') p = blend(behind, over, glide((t - s(at.walk) - 0.1) / (CROSSING + 0.5))); else if (act === 'safe') p = blend(behind, over, glide((t - goes((v) => this.sec(v), at)) / (LAST + 0.6))); else if (act === 'footpath') { const h = hopsAt((v) => this.sec(v), at); p = [mix(mix(-1.8, -1.25, smooth(t / 2.6)), 0.84, smooth((t - h + 0.3) / 4.0)), 0.15, -0.5]; } else if (act === 'helmet') p = ridingSeat(step, t, s);
    return p.map((v, k) => v + ask * more[k]);
  },

  /**
   * In a headset the street never slides under one's feet: it stands still and changes its place in the dark, between two steps or where those one
   * looks at have gone too far away (`view-fade`, the app's own blink); the ground stays at the height of the feet. `now`: it is dark already.
   */
  resting(n, t, now) {
    const to = this.place(n, t), same = (a, b) => a && a.every((v, k) => v === b[k]); if (!this.rest || !this.soft || now) { this.rest = to; this.soft = true; this.dark = null; return to; } if (same(this.rest, to) || same(this.dark, to)) return this.rest;
    const fade = document.querySelector('[view-fade]')?.components?.['view-fade']; if (!fade) { this.rest = to; return to; } this.dark = to; const own = this.blinkWas ??= fade.data.duration, back = () => { fade.data.duration = own; }; fade.data.duration = BLINK; fade.to(1).then(() => { if (this.gone) return null; this.rest = this.dark ?? this.rest; this.dark = null; return fade.to(0); }).then(back, back); return this.rest;
  },
  /** Where the street stands in a headset, step by step: whoever is taught straight ahead and near, never nearer than 1.2 metres. */
  place(n, t) {
    // While something is asked the street stands a little further off and to the right, so that neither plate nor cards lie on anybody; it stays so to the end of the step.
    const p = this.stand(n, t), { yours, act } = this.plan.steps[n]; if (!yours || t < this.sec(yours) - 0.45) return p; const q = { stop: [1.0, 0, -0.4], go: [1.0, 0, -0.4], zebra: [1.2, 0, -0.35], helmet: [0.5, 0, -0.25] }[act] ?? [0, 0, 0]; return p.map((v, k) => +(v + q[k]).toFixed(3));
  },
  stand(n, t) {
    const { act, at } = this.plan.steps[n], s = (v) => this.sec(v), over = (go, long, there) => (t < go + long ? [0.95, 0, 0.85] : there); /* while they walk the child stands still and looks after them; when they have arrived there is one short dark moment, and it stands before them */
    switch (act) { case 'hello': return [0.4, 0, 0.72]; case 'light': return [0.1, 0, 0.9]; case 'zebra': return [1.5, 0, 0.95]; case 'look': return [0.95, 0, 0.85]; case 'hands': return over(s(at.walk) - 0.12, CROSSING, AT_GATE.hands); case 'safe': return over(goes(s, at), LAST, AT_GATE.safe); case 'footpath': return t < hopsAt(s, at) - 0.35 ? [-1.4, 0, 0.3] : [0.25, 0, 0.3]; case 'helmet': return [-4.05, 0, 2.05]; default: return [0.1, 0, 0.75]; }
  },

  /** Over the street, at the gate, the word stands in the middle, where the sky is free. 0 on this side, 1 on the other. */
  afar(n, t) { const { act, at } = this.plan.steps[n]; return act === 'hands' ? glide((t - this.sec(at.walk) - 0.1) / (CROSSING + 0.5)) * (1 - 0.0) : act === 'safe' ? glide((t - goes((v) => this.sec(v), at)) / (LAST + 0.6)) : 0; },

  /** The word in the sky: it pops up on the word that is said, and stays; what the last step left goes up and away. */
  write(i, t, clock) {
    for (const w of this.words.values()) w.visible = false;
    const one = (n, at, gone) => {
      const step = this.plan.steps[n], w = this.words.get(step.word[0]), k = 1 - gone, from = this.sec(step.wordAt); if (!w || k <= 0.01 || at < from) return; w.visible = true; const worn = this.soft ? 0.8 : 1; const far = this.afar(n, at), one_ = { stop: 0, ready: 0, go: 0, light: 0.06, zebra: 0.21, footpath: 0.42, helmet: 0.4 }[step.act] ?? (w.userData.parts.length === 1 ? 0.3 : 0) /* how much higher than its place, so that the sky round it is free */, x = (WORD.x + 1.06 * far + (step.act === 'hands' && !this.soft ? 1.17 * this.asks(n, at) : 0) /* it stays over the gate when the street makes room for the cards */ + (step.act === 'helmet' ? 3.25 : 0)) /* step 10: over the free sky at the right, no leaves behind it */ * (this.soft ? 0.84 : 1), y = WORD.y + (this.soft ? (step.act === 'safe' ? 0.26 * far : 0) - 0.1 /* over the lamps of the gate */ : one_ + 0.35 * far) + 0.012 * Math.sin(clock * 0.9) + 0.15 * gone, q = 0.6; /* six tenths of the way there, and so much smaller: the same picture, but nothing of the street can stand before it */ w.position.set(x * q, 1.26 + (y - 1.26) * q, 0.22 + (WORD.z - 0.22) * q); w.scale.setScalar(k * worn * q); /* smaller and nearer to the middle where the rim of a lens would cut it */
      const { parts, more } = w.userData; parts.forEach((q, m) => { const s = pop(at, from + m * 0.22, 0.45); q.visible = s > 0.01; q.scale.setScalar(Math.max(0.001, s)); }); const s = after(at, from + parts.length * 0.2 + 0.15, 0.35); more.visible = s > 0.01; more.material.opacity = s * k;
    };
    const b = t < 0.6 ? this.origin(i) : null, left = Math.max(t, this.still ?? 0); /* also while the lesson is held: the old word does not stay under the new line */ if (b) one(b.i, b.t + t, after(left, 0, 0.55)); one(i, t, 0);
  },
});
export { clamp01 };
