/**
 * "बंदर मामा पहन पजामा", at a feast in a mango orchard when the day goes down. The song is sung; every act goes by the
 * second its word is sung (the plan comes from tools/build/kavitabandar.js, the seconds from tools/build/bandar-times.json
 * and from the clips themselves).
 *
 * The place: amrai-jagah.js (what is far, light, dust), amrai-zameen.js (the orchard floor), amrai-ped.js (trees), amrai-diye.js (lamps, garlands),
 * amrai-dawat.js (the feast). Bandar Mama: amrai-mama.js (body, fur, bones), amrai-mukh.js (face), amrai-kapde.js
 * (clothes), amrai-chaal.js and amrai-naach.js (what he does). The children: amrai-bachche.js and amrai-saathi.js, the
 * squirrel: amrai-gilhari.js. What goes from hand to hand: amrai-cheez.js. The words: amrai-shabd.js, touch: amrai-chhuo.js, the
 * cards: amrai-khel.js.
 *
 * FLOW. It is one piece, like a small film. Everything is a sum of the second of the step, and for the first second of a
 * step it is mixed out of the last step going on. NEAR. The child never moves: for a close moment the whole orchard
 * glides nearer (`near`) and a little to the side (`aside`), slowly and softly.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { letGo, studioLight } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { feel, settle, trail } from './jadu-folk.js';
import { letPeopleGo } from './manghar-skin.js';
import { after, BENCH, blend, Clearing, during, farHere, G, Glow, letFarGo, mix, smooth, onTable, some, TABLE } from './amrai-jagah.js';
import { floor, grass, STONES, stones } from './amrai-zameen.js';
import { Trees } from './amrai-ped.js';
import { Garlands, Lamps } from './amrai-diye.js';
import { Feast } from './amrai-dawat.js';
import { Words } from './amrai-shabd.js';
import { Touch } from './amrai-chhuo.js';
import { BYE, Naach, parade, partAt, rounds } from './amrai-naach.js';
import { Saathi } from './amrai-saathi.js';
import { Cheez } from './amrai-cheez.js';
import { AmraiKhel } from './amrai-khel.js';
import { Gilhari } from './amrai-gilhari.js';

/** How long a new step's view is mixed out of the last one's. */
const FLOW = 1.4;
/** The light from behind that gives them warm rims. */
const RIM = 1.5;

/** The light the lamps throw on what is round them: the great lantern before the trunk, the string of paper lanterns, the lantern over the guests. [colour, how strong, how far, where]. */
const LAMPS = [['#ffb060', 1.9, 3.6, [-1.55, 2.02, -1.55]], ['#ffab5c', 0.60, 2.4, [0.30, 1.95, -1.20]], ['#ffb566', 1.6, 3.4, [1.85, 2.20, -2.05]]];
/** Where a word stands that needs another place than the rest: [x, y, size, how far]. How far: 1 is where all words hang; less is nearer to the child, just as big to the eye, so that it stays beside the head it belongs to when the child leans. */
const WORDS = { hello: [0.62, 2.41, 0.87], pajama: [0.57, 2.50], dawat: [0.58, 2.49], show: [0.89, 2.60, 0.84], rasgulla: [0.90, 2.725, 0.70, 0.72], hot: [1.085, 2.572, 0.87], bye: [0.61, 2.62, 0.80], lines: [0.935, 2.605, 0.915, 0.76], danced: [0.935, 2.600, 0.83, 0.80] };
/** Between the paper lanterns above and the hair of the friends below there are always at least 14 points free on a screen 1280 wide. For that a word goes along while the clearing still moves: how much higher it stands at second `t` of its step. */
const COMES = { hot: (t) => 0.26 * (1 - after(t, 0, 1.6)) + 0.075 * after(t, 4.2, 1.2) };
/** The same for the eight lines of the song: [to the side, higher, higher at its beginning, more at its end]; first acted, then danced. */
const ACTED = [[0, 0.008, -0.105], [0, 0], [0, -0.03], [0, 0], [0.058, 0.055], [0, 0.045], [0.010, -0.095, 0.115], [0, -0.100, -0.100, 0.075]], DANCED = [[0, -0.045], [0, 0], [0, -0.036], [0, 0], [0, 0], [0, -0.005], [0, -0.005], [0, -0.005]];

AFRAME.registerComponent('amrai', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 6.2; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); const root = new THREE.Group(), set = new THREE.Group(); root.add(set); Object.assign(this, { root, set });
    this.glow = new Glow(this.el); this.light = studioLight(root, { color: '#ff9a4a', strong: RIM, from: [1.4, 2.5, -6.4], to: [0.1, 1.0, -1.8] }); for (const [color, strong, far, at] of LAMPS) { const l = new THREE.PointLight(color, strong, far, 2); l.position.set(...at); set.add(l); } this.place0 = new Clearing(set); set.add(floor(this.place0.u), grass(this.place0.u), stones()); this.trees = new Trees(set); this.lamps = new Lamps(set); this.garlands = new Garlands(set); this.feast = new Feast(set); this.words = new Words(set, this.plan.steps); this.mama = new Naach(set, this.plan); this.kids = new Saathi(set); this.cheez = new Cheez(set); this.gilhari = new Gilhari(set);
    const touch = this.touch = new Touch(this.el); for (const [what, w, h] of [['mama', 0.52, 0.86], ['boy', 0.34, 0.56], ['girl', 0.34, 0.60], ['gilhari', 0.20, 0.26], ['bowl', 0.34, 0.26], ['lamp0', 0.26, 0.46], ['lamp1', 0.26, 0.46], ['thali', 0.36, 0.16]]) touch.add(what, w, h);
    this.world = { lang: 'hi', clock: (i, t) => this.starts[i] + t, sec: (v) => this.sec(v), origin: (n) => this.origin(n), face: [0, 1.3, -1.4], touch: (what, i, t) => touch.of(what, i, t), won: (i, t) => this.khel.won0(i, t) }; this.khel = new AmraiKhel({ el: this.el, root, plan: this.plan });
    this.el.setObject3D('play', root);
  },
  /** The heavy first pictures are made in the dark, before the step begins (get-ready.js). */
  /** In the dark the words are drawn too, so that nothing has to be made when they first come. */
  getReady(how) { this.dark = 1; return getReady(this, how, () => Boolean(this.glow.made) && this.words.all.size > 0 && this.dark > 3).finally(() => { this.dark = 0; }); },
  remove() {
    this.gone = true; this.touch.remove(); this.khel.remove(); this.glow.remove(); this.words.remove(); this.place0.dispose(); this.lamps.dispose(); this.garlands.dispose(); this.feast.dispose(); this.mama.dispose(); this.kids.remove(); this.cheez.dispose(); letPeopleGo(); this.gilhari.remove(); this.light.remove();
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) m?.dispose?.(); }); letFarGo(); letGo(); this.el.removeObject3D('play');
  },
  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'hi'; },
  /** A second that is another in each language. */
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.hi ?? 0; },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** A set of numbers of step `i` at second `t`, mixed out of the last step going on while the new one begins. */
  flow(i, t, of) { const b = t < FLOW ? this.origin(i) : null; return b ? blend(of(b.i, b.t + t), of(i, t), smooth(t / FLOW)) : of(i, t); },

  tick(time, delta) {
    const number = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = number - 1, t = stepSeconds(), clock = this.starts[i] + t, { set, world, touch } = this;
    if (farHere() && this.glow.make()) this.glow.keep();
    if (this.now && this.now.i !== i) this.last = this.now; world.lang = this.spoken(); this.now = { i, t }; touch.see(i, t); this.khel.see(number, this.plan.steps[i], t, world.lang); this.light.tick();
    const [near, aside, up = 0] = this.view(i, t), L = this.look, lens = this.el.sceneEl.renderer.xr.isPresenting; /* In a headset the clearing never goes up or down, and comes near by half only. */ set.position.set(lens ? aside * 0.6 : aside, lens ? 0 : up, lens ? near * 0.5 : near); if (L) set.position.set(L[0], L[1], L[2]); set.updateMatrixWorld(true);
    const dusk = 0, heavy = this.mama.heavy(this.plan.steps[i], t); world.now = clock; world.heavy = heavy; world.child = [-set.position.x, 1.24 - set.position.y, 0.22 - set.position.z]; world.room = (p) => [p[0] + set.position.x, p[1] + set.position.y, p[2] + set.position.z]; this.place0.show(clock, dusk); this.trees.show(clock, { heavy, wind: 0.3, dusk }); const of = (what) => touch.of(what, i, t); this.lamps.show(clock, { heavy, dusk, lit: this.khel.lanternsLit(t), touched: { lamp0: of('lamp0'), lamp1: of('lamp1') }, warm: { lamp0: touch.glow('lamp0'), lamp1: touch.glow('lamp1') } }); this.garlands.show(clock, { dusk });
    let pose = null; if (this.mama.here) { pose = this.pose0 = this.his(i, t); this.mama.wear(pose, world); world.face = this.mama.faceAt(); if (this.cheez.held) world.ball = this.cheez.held.toArray(); if (this.cheez.dish.visible) world.dish = this.cheez.dish.position.toArray(); }
    this.feast.show(clock, { dark: this.dark, since: this.since(i, t), taken: this.taken(i, t), nudge: of('bowl'), glow: touch.glow('bowl'), plate: of('thali'), shine: touch.glow('thali'), smell: pose?.smell > 0.01 ? { to: this.mama.noseAt(), k: pose.smell } : null });
    this.guests(i, t, clock, Math.min(0.05, (delta ?? 16) / 1000)); this.things(i, t, clock, pose); this.squirrel(i, t, clock, of('gilhari')); this.hold(i, t, clock, delta);
    this.shades(); this.game(t, delta); this.write(i, t, clock); if (this.dark) { for (const p of this.words.all.values()) { p.mesh.visible = true; p.mesh.scale.setScalar(0.01); } if (this.words.all.size) this.dark += 1; }
  },
  /** How long ago the cloth was whisked off the feast: before its word it lies over it. */
  since(i, t) { const n = this.plan.steps.findIndex((s) => s.act === 'dawat'), step = this.plan.steps[i];
    // In the whole song it flies back over the dishes first, and is whisked off again at its word.
    if (step.act === 'all') return t < 1.0 ? 9 : t < 2.1 ? 1.2 - 1.25 * ((t - 1.0) / 1.1) : t - step.lines[1].from - 0.13;
    return i < n ? -1 : i > n ? 9 : t - this.plan.steps[n].lines[0].words[0][0] - 0.13; },
  /** The children; what hangs on them (plaits, skirt) comes a little after them. */
  guests(i, t, clock, sec) {
    const { kids, world } = this, spot = (who) => { const b = who.group.position, p = who.hips.position; return { x: b.x + p.x, y: b.y + p.y, z: b.z + p.z, turn: 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w) + who.body.rotation.y + who.head.rotation.y * 0.7 }; };
    kids.act(this.plan, i, Math.max(0, t - 0.13), world); const was = kids.both.map(spot); kids.act(this.plan, i, t, world);
    kids.both.forEach((who, n) => { const now = spot(who), a = was[n], yaw = 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w), c = Math.cos(yaw), s = Math.sin(yaw), dx = a.x - now.x, dz = a.z - now.z, turn = Math.atan2(Math.sin(a.turn - now.turn), Math.cos(a.turn - now.turn)); trail(who, { x: c * dx - s * dz, y: a.y - now.y, z: s * dx + c * dz, turn }, clock); settle(who); feel(who, sec, clock); who.skinOf.sync(); });
  },
  /** How many rasgullas are gone from the top of the bowl. */
  taken(i, t) {
    const { steps } = this.plan, step = steps[i], one = steps.findIndex((s) => s.act === 'rasgulla'), from = (l) => l.words[5][0] - 0.12; if (i < one) return 0; if (i === one) return t > from(step.lines[0]) ? 1 : 0;
    if (step.act === 'all') return t < 2.0 ? 1 : t > step.lines[10].words[1][0] + 0.05 ? 2 : t > from(step.lines[4]) ? 1 : 0; return step.act === 'bye' ? 2 : 1;
  },
  /** The things in their hands, steam and breath, leaves and petals. */
  things(i, t, clock, pose) {
    const { mama, kids, world, plan } = this, step = plan.steps[i]; if (!pose) return; const cap = kids.capOn(); world.boyTop = cap.at; world.boyTilt = cap.tilt; world.boyTurn = cap.turn; let falls = -1, showers = -1; const up = (s, q) => q - s.lines[0].words[2][0] - 0.1;
    if (step.act === 'hot') falls = up(step, t); else if (step.act === 'all') { const r = rounds(plan, step), last = r.acts[5]; if (t > step.at.chord - 0.05) showers = t - step.at.chord; else if (t > last.from) falls = up(plan.steps[last.n], t - last.shift); else falls = t - r.up; } if (world.won(i, t) >= 0) showers = world.won(i, t);
    this.cheez.show(pose, { mama: mama.mama, kids, has: kids.has, step, t, clock, child: world.child, falls, showers, face: world.face });
  },
  /** The squirrel: on the table, half a second ahead of every joke; in the parade she comes last, and then, when all turn round, first. */
  squirrel(i, t, clock, q) {
    const { plan } = this, step = plan.steps[i]; if (step.act !== 'all') { this.gilhari.show(step, t, clock, q, this.joke(step)); return; }
    const r = rounds(plan, step), a = partAt(plan, step, t), [m0, m1] = r.parade, k = smooth((t - m0 + 0.85) / 0.6) * (1 - smooth((t - m1 - 0.25) / 0.6)), p = parade(plan, step, t, 3), s = a ? plan.steps[a.n] : step; this.gilhari.show(s, a ? t - a.shift : t, clock, q, a ? this.joke(s) : step.at.chord - 1, { k, at: [p.x, G + 0.002, p.z + 0.02], turn: mix(-0.5, p.along, p.on), steps: p.steps });
  },
  /** When the joke of a step is: the squirrel is half a second ahead of it. */
  joke(step) { const w = step.lines?.[0]?.words; return step.act === 'show' ? w[2][0] - 0.45 : step.act === 'rasgulla' ? w[8][0] - 0.5 : step.act === 'hot' ? w[2][0] - 0.5 : step.act === 'hello' ? 4.6 : step.act === 'pajama' ? 5.4 : step.act === 'dawat' ? w[2][0] + 1.9 : step.act === 'kurta' ? 4.4 : 3; },
  /** Where the child can touch, and what glows a little under its finger. */
  hold(i, t, clock, delta) {
    const { touch, set, mama, kids, lamps } = this, s = set.position, put = (what, p, wide, tall) => { if (p) touch.put(what, p[0] + s.x, p[1] + s.y, p[2] + s.z + 0.12, true, wide, tall); }; if (mama.here) { const at = mama.middle(); put('mama', at, mama.wide, mama.tall); } [0, 1].forEach((w) => { const p = kids.eyesOf(w, new THREE.Vector3()).sub(s); put(w ? 'girl' : 'boy', [p.x, p.y - 0.18, p.z]); }); put('gilhari', this.gilhari.now); const [x, y, z] = onTable(-0.02, 0.09, 0.075); put('bowl', [x, y, z]); const [a, b, c] = onTable(-0.375, 0.05, 0.04); put('thali', [a, b, c]); for (const l of lamps.hung) if (l.big) put(`lamp${l.i}`, l.now);
    touch.warm(Math.min(0.05, (delta ?? 16) / 1000), clock); mama.mama.u.glow.value = touch.glow('mama'); mama.clothes?.glow(...[0, 1, 2, 3].map(() => touch.glow('mama') * 0.8)); [0, 1].forEach((w) => { kids.warmth[w].value = touch.glow(w ? 'girl' : 'boy'); });
  },
  /** What Bandar Mama does now, mixed out of the last step. */
  his(i, t) { const P = this.pose ?? this.mama.poseOf(i, t, this.world), long = 0.45, b = t < long && !this.pose ? this.origin(i) : null; { const c = this.world.now, n = Math.floor(c / 3.7), at = n * 3.7 + 0.6 + 2.2 * some(n, 3), s = c - at; this.world.blink = s > 0 && s < 0.16 ? Math.sin((Math.PI * s) / 0.16) : 0; } return b ? blend(this.mama.poseOf(b.i, b.t + t, this.world), P, smooth(t / long)) : P; },
  /** Where the orchard stands: [nearer, to the side, higher: only on a flat screen, so that feet and table stand above the line of text]. */
  view(i, t) { return this.flow(i, t, (n, at) => { const step = this.plan.steps[n], v = this.place(step, at), k = this.khel.room(step, at, this.world.lang); return k ? [v[0] - 0.10 * k, v[1] - 0.05 * k, v[2] + 0.10 * k] : v; }); },
  /** The cards, and the bubble of who asks: the girl. */
  game(t, delta) { const [wide, down, small] = this.lens(true), p = this.kids.eyesOf(1, new THREE.Vector3()), { set, khel } = this, bye = this.plan.steps[khel.number - 1].act; khel.show(t, Math.min(0.05, (delta ?? 16) / 1000), { from: { x: p.x, y: p.y + 0.2, z: p.z }, at: { x: (bye === 'hot' ? 0.93 : bye === 'rasgulla' ? 0.84 : bye === 'show' ? 0.80 : 0.70) * wide, y: (bye === 'all' ? 2.22 : bye === 'rasgulla' ? 2.46 : bye === 'hot' ? 2.37 : 2.28) - down, z: -2.42, size: 1.16 * small, px: 150, most: 2 }, off: set.position, dark: this.dark }); },
  place(step, t) {
    switch (step.act) {
      case 'hello': return [mix(0.06, 0.12, after(t, 0.4, 5)), -0.04, 0.03];
      case 'pajama': return [mix(0.12, 0.22, after(t, 0, 2.0)), -0.06, mix(0.03, 0.16, after(t, 0, 0.6))];
      case 'dawat': return [0.22, mix(-0.04, -0.10, after(t, 0, 2.6)), 0.16];
      case 'kurta': return [0.22, -0.10, 0.16];
      case 'show': return [0.22, -0.10, 0.16];
      case 'rasgulla': return [mix(0.22, 0.46, after(t, 0.1, 2.4)), mix(-0.10, -0.36, after(t, 0.1, 2.0)), mix(0.16, 0.20, after(t, 0.1, 2.0))];
      case 'hot': return [mix(mix(0.46, 0.14, after(t, 0, 1.6)), 0.34, after(t, 5.2, 2.4)), mix(-0.36, -0.13, after(t, 0, 1.6)), mix(mix(0.20, 0.06, after(t, 0, 1.6)), 0.21, after(t, 3.7, 1.7))];
      case 'all': { const r = rounds(this.plan, step), list = [[-9, () => [0.12, -0.04, mix(0.24, 0.06, after(t, 1.3, 1.0))]], ...r.acts.map((a) => [a.from, () => { const [near, aside, up] = this.place(this.plan.steps[a.n], t - a.shift); return [near, aside, up + (a.n === 1 ? 0.09 : 0)]; }]), [r.parade[0] - 0.8, () => [0.12, 0.02, 0.10]], [r.dance, () => [0.13, -0.12, 0.135]]]; let n = 0; while (n < list.length - 1 && t >= list[n + 1][0]) n += 1; return n ? blend(list[n - 1][1](), list[n][1](), smooth((t - list[n][0]) / 1.2)) : list[0][1](); }
      case 'bye': { const up = after(t, this.sec(step.at.bye) + 5.9, 1.6); return [mix(0.24, 0.08, up), mix(-0.12, 0.02, up), mix(0.16, 0.02, up)]; }
      default: return [0.22, -0.10, 0.16];
    }
  },
  /** What stands on the earth darkens it. */
  shades() { const u = this.place0.under, c = '#0c0605'; u.begin(); u.add(TABLE.x, 0.566, TABLE.z, 1.9, 1.1, c, 0.75, 0); u.add(TABLE.x, 0.567, TABLE.z, 1.5, 0.8, c, 0.6, 0); u.add(-2.52, 0.566, -2.95, 1.5, 1.3, c, 0.8, 0); u.add(3.02, 0.566, -4.1, 1.5, 1.3, c, 0.8, 0); u.add(BENCH.x, 0.566, BENCH.z, 1.3, 0.8, c, 0.6, 0.62); for (const [x, z, r] of STONES) u.add(x, 0.566, z, r * 3.6, r * 2.6, c, 0.75, 0); u.end();
    // And the low sun behind them lays their shadows long before their feet: his (none while he hangs in the air), the boy's and the girl's.
    const f = this.place0.u.folk.value, P = this.pose0; if (P) { const high = P.pivot[1] - (P.sink ?? 0) - G; f[0].set(P.pivot[0], P.pivot[2] + 0.02, 0.21, 1 - smooth((high - 0.75) / 0.5)); } this.kids.both.forEach((who, n) => { const b = who.group.position, h = who.hips.position; f[n + 1].set(b.x + h.x * 0.5, b.z + 0.02, 0.15, 1); }); },
  /** When the sentence of the game comes up: there the great word was. */
  asked(step) { return step.act === 'bye' ? this.sec(step.at.bye) + BYE.lands + 1.1 : this.sec(step.yours) || 99; },
  /** The round lens of a headset sees less at the top and at the sides than the flat screen: there all words stand nearer to the middle and a little smaller. */
  lens(bubble = false) { return !this.el.sceneEl.renderer.xr.isPresenting ? [1, 0, 1] : bubble ? [0.84, 0.25, 0.84] : [0.97, 0.10, 0.80]; },
  /** The word in the evening air. It stays where it is however near the orchard has come. */
  write(i, t, clock) {
    const { words, set, plan } = this, [wide, down, small] = this.lens(), at = (p) => { const f = p?.[3] ?? 1; return [(p?.[0] ?? 0.68) * wide * f - set.position.x, mix(1.26, (p?.[1] ?? 2.465) - down, f) - set.position.y, mix(0.22, -2.45, f) - set.position.z, (p?.[2] ?? 1) * small * f]; }; words.begin();
    const one = (n, now, gone) => { const step = plan.steps[n]; (step.written ?? []).forEach((l, k) => words.sing(l, now, at(((w, [x, y, first = y, last = 0]) => [w[0] + x, w[1] + mix(first, y, after(now, l.from - 0.2, 1.3)) + last * after(now, l.to - 1.3, 0.9), w[2], w[3]])(k < 8 ? WORDS.lines : WORDS.danced, (k < 8 ? ACTED : DANCED)[k % 8])), clock)); if (step.word) words.say(step.word, this.sec(step.wordAt), now, Math.max(gone, step.act === 'hot' ? after(now, 9.8, 0.3) : step.act === 'bye' ? after(now, this.sec(step.at.bye) + 5.65, 0.35) : step.game ? after(now, this.asked(step) - 0.3, 0.35) : 0), at(((w) => [w[0], w[1] + (COMES[step.act]?.(now) ?? 0), w[2], w[3]])(WORDS[step.act])), clock); step.words3?.forEach(([w, , from], k) => { const next = step.words3[k + 1]?.[2]; words.say(w, from, now, Math.max(gone, next ? after(now, next - 0.12, 0.14) : after(now, this.asked(step) - 0.3, 0.35)), at(), clock); }); };
    const b = this.origin(i); if (b && t < 0.4) one(b.i, b.t + t, after(t, 0, 0.35)); one(i, t, 0);
  },
});
void mix; void during;
