/**
 * Humpty Dumpty, at a real old red fort on a golden morning. The song is sung;
 * every act goes by the second its word is sung (the plan comes from
 * tools/build/rhymehumpty.js, the seconds from tools/build/humpty-times.json and
 * from the clips themselves).
 *
 * Humpty: his shell is in kila-shell.js, his face in kila-face.js, body and
 * clothes in kila-humpty.js, what he does in kila-egg.js. The fort is in
 * kila-fort.js, its stone in kila-stone.js, the court with his wall and the straw
 * in kila-court.js, the two children in kila-kids.js, the words in kila-word.js.
 *
 * FLOW. It is one piece, like a small film. Everything is a sum of the second of
 * the step, and in the first second or so of a step it is mixed out of the last
 * step going on (`flow`). So nothing jumps, a pause holds all still, and Back,
 * Next and a photograph always show the same.
 *
 * NEAR. The child never moves: for a close moment the whole court glides nearer
 * (`near`) and a little to the side (`aside`), slowly and softly.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { feel, settle, trail } from './jadu-folk.js';
import { letGo, studioLight } from './finish-kit.js';
import { letPeopleGo } from './manghar-skin.js';
import { Egg, NEST, SEAT } from './kila-egg.js';
import { Fort, G } from './kila-fort.js';
import { Court, HEAP, STEPS, WALL } from './kila-court.js';
import { Friends } from './kila-kids.js';
import { Horses } from './kila-horses.js';
import { Men } from './kila-men.js';
import { Words } from './kila-word.js';
import { Cloth, clothAt, ringAt, songTimes } from './kila-song.js';
import { Dusk, LAMPS } from './kila-dusk.js';
import { DANCERS, KilaKhel } from './kila-khel.js';
import { forgetStone, freshNoise } from './kila-stone.js';
import { blend, clamp01, mix, smooth } from './sawan-stuff.js';
import { getReady } from './get-ready.js';

const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** The set stands so much further off than its numbers say; a close moment brings it nearer. */
const BACK = 0.25;
/** How long a new step is mixed out of the last one. */
const FLOW = 1.3;
/**
 * Where the child is while the court glides: how much nearer it has come, and how far to the side, at the end of each step's act. In a headset (SOFT)
 * the whole way of a step is less than half a metre, it takes three seconds, and the height never changes.
 */
const SOFT = { hello: [0.7, 0.35], wall: [0.75, 0.1], fall: [0.75, -0.3], horses: [0.6, -0.65], men: [0.6, -0.7], together: [0.6, -0.7], hug: [0.7, -0.7], all: [0.62, -0.7], bye: [0.7, 0.28] }, HOME = -0.2, LATE = 0.38;
/** Humpty's own height in the picture of the name: the words in the sky are always so far from the eye. */
const SKY = 3.3;

AFRAME.registerComponent('kila', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 6.2; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); freshNoise();
    const root = new THREE.Group(), far = new THREE.Group(), set = new THREE.Group(); root.add(far, set); Object.assign(this, { root, set });
    this.light = studioLight(root, { color: '#ffd9a0', strong: 1.5, from: [3.4, 3.4, -5.2] }); this.fort = new Fort(far, set); this.court = new Court(far, set); this.egg = new Egg(set); this.kids = new Friends(set); this.horses = new Horses(set, this.el); this.men = new Men(set); this.cloth = new Cloth(set); this.dusk = new Dusk(set, this.el); this.words = new Words(set, this.plan.steps); this.game = new KilaKhel({ el: this.el, root });
    const at = [0, 0, 0]; this.world = { clock: (i, t) => this.starts[i] + t, origin: (i) => this.origin(i), lang: 'en', length: (i) => this.plan.steps[i].length, breeze: () => 0.4, won: (i) => (this.last && this.last.i === i && this.now?.i !== i ? this.last.won ?? Infinity : this.game.number === i + 1 ? this.game.right : i > 0 && i < 7 ? 0 : Infinity), touch: (what, t) => this.game.since(what, t), runs: () => 0, shut: () => this.egg.shut ?? 0, egg: () => this.egg.at ?? at, roll: () => [this.egg.rollAt, this.egg.bandage.turn], tie: () => this.egg.tieAt, heads: [[1.3, 1.2, -2.4], [-1.3, 1.5, -1.9]] };
    this.el.setObject3D('play', root);
  },
  /** The heavy first pictures are made in the dark, before the step begins (get-ready.js). */
  getReady(how) { return getReady(this, how); },
  remove() { this.gone = true; 
    this.game.remove(); this.dusk.remove(); this.words.remove(); this.kids.remove(); this.horses.dispose(); this.men.remove(); this.egg.dispose(); this.court.remove(); this.light.remove();
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) m?.[k]?.dispose?.(); m?.dispose?.(); } }); forgetStone(); letPeopleGo(); letGo(); this.el.removeObject3D('play');
  },
  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },

  tick(time, delta) {
    const number = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = number - 1, t = stepSeconds(), sec = Math.max(0, delta ?? 16) / 1000, clock = this.starts[i] + t, { set, egg, kids, world } = this;
    // Where the lesson was when this step began: the new step grows out of that, also after Back and Next.
    if (this.now && this.now.i !== i) this.last = this.now; world.lang = this.spoken(); this.game.see(number, this.plan.steps[i], t, world.lang); this.now = { i, t, won: this.game.right }; this.light.tick();
    const [near, aside] = this.view(i, t); set.position.z = near - BACK; set.position.x = aside;
    this.horses.act(this.plan, i, t, world); this.calls(this.plan.steps[i], t);
    egg.act(this.plan, i, t, world); settle(egg); egg.finish(); egg.skinOf.sync();
    const spot = (who) => { const b = who.group.position, p = who.hips.position; return { x: b.x + p.x, y: b.y + p.y, z: b.z + p.z, turn: 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w) + who.body.rotation.y + who.head.rotation.y * 0.7 }; };
    kids.act(this.plan, i, Math.max(0, t - 0.13), world); const was = kids.both.map(spot); kids.act(this.plan, i, t, world);
    kids.both.forEach((who, n) => { const now = spot(who), a = was[n], yaw = 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w), c = Math.cos(yaw), s = Math.sin(yaw), dx = a.x - now.x, dz = a.z - now.z, turn = Math.atan2(Math.sin(a.turn - now.turn), Math.cos(a.turn - now.turn)); trail(who, { x: c * dx - s * dz, y: a.y - now.y, z: s * dx + c * dz, turn }, clock); settle(who); feel(who, sec, clock); who.skinOf.sync(); world.heads[n] = [who.group.position.x, who.group.position.y + who.eyesHigh, who.group.position.z]; });
    this.men.act(this.plan, i, t, world); if (this.men.seen) for (const who of this.men.both) { settle(who); feel(who, sec, clock); who.skinOf.sync(); }
    const own = egg.own, puffs = [...(egg.dusty ? [egg.dusty] : []), ...this.horses.dust(this.plan, i, t), ...this.stamps(i, t)], fall = this.plan.steps[i].act === 'fall' ? t - this.plan.steps[i].lines[0].words[5][0] : -1; egg.dusty = null;
    this.court.show(clock, { dent: [NEST[0], NEST[2] - 0.03, NEST[1] - 0.2, own.dent], wind: 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(clock * 0.31)), gold: this.gold(i, t), puffs, fly: fall, from: [HEAP.x, G + 0.6, HEAP.z] }); this.shades(); this.write(i, t, clock); this.dusks(i, t, clock); this.asks(i, t, sec);
  },

  /** The horse's own noise, once, at its own second; somebody who joins late has missed it. */
  calls(step, t) { const at = step.at?.neigh, late = at === undefined ? -1 : t - at; if (late < 0) { this.called = false; return; } if (this.called) return; this.called = true; if (late < 0.4) this.el.emit('performer-calls', { id: this.el.id }); },

  /** The dust of the stamp when the men stop. */
  stamps(i, t) { const step = this.plan.steps[i]; return step.act === 'men' ? this.men.both.map((who) => [who.group.position.x, G + 0.02, who.group.position.z + 0.12, t - step.at.stop - 0.3, 0.8]) : []; },

  /** A number (or a set of numbers) of step `i` at second `t`, mixed out of the last step going on while the new one begins. */
  flow(i, t, of) { const b = t < FLOW ? this.origin(i) : null; return b ? blend(of(b.i, b.t + t), of(i, t), smooth(t / FLOW)) : of(i, t); },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** A second that is another in each language. */
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0; },

  /** Where the court stands: [nearer, to the side]. */
  view(i, t) {
    const soft = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting), step = this.plan.steps[i]; if (!soft) return this.flow(i, t, (n, at) => [this.near(this.plan.steps[n], at), this.aside(this.plan.steps[n], at)]);
    const of = (n) => { const [near, side] = SOFT[this.plan.steps[n].act]; return [near, side]; }, b = this.origin(i), end = (n) => { const v = of(n); if (this.plan.steps[n].act === 'all') v[1] = HOME; return v; }, a = b ? end(b.i) : of(i), v = of(i), k = smooth(t / 3), out = [mix(a[0], v[0], k), mix(a[1], v[1], k)]; if (step.act === 'all') out[1] = mix(out[1], HOME, smooth((t - songTimes(step).leaves) / 4)); return out;
  },
  /** How much nearer the court comes, and how far to the side. */
  near(step, t) {
    if (step.act === 'all') { const S = songTimes(step); return 0.7 - 0.12 * after(t, 0.2, 2.5) + 0.1 * during(t, S.ring.a - 1.2, S.ring.b + 1.6, 2.4) + 0.02 * after(t, S.leaves, 5); } if (step.act === 'bye') return 0.6;
    if (step.act === 'hello') return 0.2 + 0.8 * after(t, 0.5, 2.5); if (step.act === 'wall') return 0.98 + 0.04 * after(t, 0.6, 1.7) - 0.28 * after(t, this.sec(step.yours) - 0.2, 1.8);
    if (step.act === 'fall') { const at = step.lines[0].words[5][0]; return 0.8 + 0.26 * after(t, 0, 1.0) + 0.1 * after(t, at + 1.0, 1.3) - 0.55 * after(t, this.sec(step.yours) - 0.4, 1.9); } if (step.act === 'horses') return 0.61 - 0.06 * after(t, 0.1, 2.2); if (step.act === 'together') return 0.55 + 0.13 * during(t, 0.2, this.sec(step.yours) + 1.2, 1.8); if (step.act === 'hug') { const h = this.sec(step.at.hug); return 0.55 + 0.5 * after(t, h - 1.9, 1.9) - 0.5 * after(t, this.sec(step.yours) - 0.6, 1.8); } return 0.55;
  },
  /** For the cards the court goes a little to the left: free ground for them. */
  aside(step, t) { const n = step.number; return this.side(step, t) - ([0, 0, 0, 0, 0, 0, 0, 0.32][n] ?? 0) * (n > 4 ? after(t, this.sec(step.yours) - 0.5, 1.8) : 0); },
  side(step, t) {
    if (step.act === 'all') { const S = songTimes(step), v = -1.04 + 0.09 * after(t, 0.2, 2.5) - 0.3 * during(t, S.ring.a - 1.2, S.ring.b + 1.6, 2.4); return mix(v, LATE, after(t, S.leaves, 5)); } if (step.act === 'bye') return mix(LATE, 0.85, after(t, 0, 3.0));
    if (step.act === 'hello') return 0.5; if (step.act === 'wall') return 0.5 - 0.3 * after(t, 0.4, 2.0); if (step.act === 'fall') { const at = step.lines[0].words[5][0]; return 0.2 - 0.42 * after(t, 0.3, 1.9) - 0.58 * after(t, at + 0.9, 1.4) - 0.66 * after(t, this.sec(step.yours) - 0.5, 1.9); }  if (step.act === 'together') return -1.06 + 0.04 * during(t, 0.2, this.sec(step.yours) + 1.2, 1.8); if (step.act === 'hug') { const h = this.sec(step.at.hug); return -1.06 + 0.12 * after(t, h - 1.9, 1.9) - 0.3 * after(t, this.sec(step.yours) - 0.6, 1.8); } return -1.06;
  },

  /** What stands on the ground darkens it. */
  shades() {
    const u = this.court.under, c = '#2a0f08', { egg, set } = this, A = this.v ??= new THREE.Vector3(), blot = (x, y, z, w, d, k, turn = 0) => u.add(x, y + 0.006, z, w, d, c, k, turn); u.begin();
    // The horses and the men stand on the ground too.
    if (this.men.seen) this.men.both.forEach((who) => { const g = who.group.position; blot(g.x, G, g.z, 0.52, 0.42, 0.6 * clamp01(1 - (g.y - G) / 0.4), -who.group.rotation.y); }); this.horses.all.forEach((h) => { if (!h.group.visible) return; const g = h.group; blot(g.position.x, G, g.position.z, 0.95, 2.3, 0.62, -g.rotation.y); for (const [a, b] of [[-0.16, 0.52], [0.16, 0.52], [-0.16, -0.62], [0.16, -0.62]]) { const c0 = Math.cos(g.rotation.y), s0 = Math.sin(g.rotation.y); blot(g.position.x + a * c0 + b * s0, G + 0.002, g.position.z - a * s0 + b * c0, 0.3, 0.34, 0.5); } });
    blot(-0.72, G, WALL.z + 0.02, 2.1, 0.9, 0.6); blot(-0.14, G, WALL.z + 0.03, 1.35, 0.86, 0.6); blot(HEAP.x, G, HEAP.z + 0.04, 1.75, 1.42, 0.62); for (const [x, z, w] of [[-3.75, -3.3, 0.66], [-3.2, -3.45, 0.7], [5.75, -4.6, 0.7], [5.5, -5.0, 0.6], [-3.3, -2.75, 0.5], [5.2, -4.3, 0.5]]) blot(x, G, z, w, w * 0.8, 0.75); blot(4.6, G, -5.3, 2.2, 1.2, 0.7);
    // Under Humpty: on a step, on the wall, or nothing where the straw takes him.
    const [x, y, z] = egg.at, under = x > WALL.x1 + 0.04 ? null : x > WALL.x0 ? WALL.top : STEPS.find((s) => Math.abs(s.x - x) < WALL.tread / 2)?.y ?? G; if (under !== null) { const up = Math.max(0, y - 0.3 - under), k = clamp01(1 - up / 0.55); blot(x, under, Math.min(z, WALL.z + 0.06), 0.36, 0.3, 0.6 * k); }
    this.kids.both.forEach((who) => { const g = who.group.position, f = g.y < G + 0.05 || g.x < STEPS[0].x - 0.2 || g.z < WALL.z - 0.25 ? G : Math.min(g.y, STEPS[0].y), up = clamp01(1 - (g.y - f) / 0.4); blot(g.x, f, g.z, 0.44, 0.34, 0.5 * up, -who.group.rotation.y); for (const leg of who.legs) { leg.userData.foot.updateWorldMatrix(true, false); A.setFromMatrixPosition(leg.userData.foot.matrixWorld); const high = Math.max(0, A.y - f - 0.06); blot(A.x - set.position.x, f + 0.004, A.z - set.position.z + 0.03, 0.15 + high * 0.5, 0.24 + high * 0.5, 0.7 * clamp01(1 - high / 0.5), -who.group.rotation.y); } }); u.end();
  },

  /** The word in the sky over the wall. It stays at its height however near the court has come. When it is the child's turn it makes room for the question. */
  write(i, t, clock) {
    const { words, set } = this, at = (rows) => [-1.72 - set.position.x, 1.26 + (rows > 1 ? 1.72 : 1.95), 0.22 - SKY - set.position.z]; words.begin();
    const one = (n, now, gone) => {
      const step = this.plan.steps[n]; if (step.act === 'all') { step.lines.forEach((l, j) => { const from = l.from - 0.1, next = step.lines[j + 1]?.from ?? l.to + 2.4, to = Math.min(next - 0.05, l.to + 1.6); if (now > from && now < to) words.line(j % 5, from, l.key, now, Math.max(gone, after(now, to - 0.22, 0.22)), [at(2)[0] - 0.3, at(2)[1], at(2)[2]], clock); }); return; }
      if (step.rows) words.say(step.rows, this.sec(step.wordAt), now, Math.max(gone, step.game ? after(now, this.sec(step.yours) - 0.3, 0.35) : 0), step.rows.some((r) => r.length > 5) ? [at(1)[0] - (['hello', 'bye'].includes(step.act) ? -0.12 : 0.34), at(step.rows.length)[1], at(1)[2]] : at(step.rows.length), clock);
    };
    const b = this.origin(i); if (b && t < 0.4) one(b.i, b.t + t, after(t, 0, 0.35)); one(i, t, 0);
  },

  /** 0 is morning, 1 is evening: it begins while they go to their last places. */
  gold(i, t) { return this.flow(i, t, (n, at) => { const step = this.plan.steps[n]; return step.act === 'all' ? 0.4 * after(at, songTimes(step).chord, 6) : step.act === 'bye' ? mix(0.4, 1, after(at, 0, 3.6)) : 0; }); },
  dusks(i, t, clock) {
    const { dusk, game, plan } = this, step = plan.steps[i], home = step.act === 'all' ? clamp01((t - songTimes(step).leaves - 3.2) / 0.8) : step.act === 'bye' ? 1 : 0, won = this.world.won(i); this.cloth.show(step.act === 'all' ? clothAt(step, t) : null);
    dusk.show(clock, { lit: LAMPS.map((_, n) => game.burns(n, i + 1, t, won)), gold: this.gold(i, t), home: i > 6 ? Math.max(0.001, home) : 0, rim: this.light.rim, touched: LAMPS.map((_, n) => { const s = i === 8 ? game.since(n, t) : -1; return s >= 0 ? during(s, 0, 2.4, 0.4) : 0; }) });
  },

  /** The game: who asks, and where the bubble is, so that it never lies over a face. The boy and the girl take turns. */
  asks(i, t, sec) {
    const { set, egg, kids, men, horses } = this, X = set.position.x, Z = set.position.z, step = this.plan.steps[i], w = i % 2 ? 0 : 1, at = { x: -0.76, y: 1.98, z: -1.5, size: 0.6 }, h = this.world.heads[w], x = ((h[0] + X) / Math.max(0.4, 0.22 - h[2] - Z)) * (0.22 - at.z), place = (o, y) => [o.x + X, y, o.z + Z];
    const where = step.act === 'all' ? DANCERS.map((n, q) => (q === 0 ? [egg.at[0] + X, egg.at[1] - 0.05, egg.at[2] + Z + 0.2] : q < 3 ? place(kids.both[q - 1].group.position, 0.75) : q < 6 ? place(men.both[q - 3].group.position, 0.9) : place(horses.all[q - 6].group.position, 1.1))) : []; this.game.show(t, sec, { from: { x: at.x + (x - at.x) / at.size, y: at.y, z: at.z }, at, off: Z, aside: X, where });
  },
});
