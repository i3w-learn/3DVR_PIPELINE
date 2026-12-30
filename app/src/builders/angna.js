/**
 * "चंदा मामा दूर के": the courtyard of an old village house on a night of full moon,
 * where the moon himself comes down to two children (tools/build/kavitachanda.js
 * writes the plan; everything here is a sum of the second of the step).
 *
 *   angna-stuff.js   small sums, the fires, the shared numbers
 *   angna-sky.js     sky, stars, clouds, the path of light     angna-neem.js   the tree
 *   angna-house.js   yard, walls, door, roof                   angna-things.js cot, lamps, brass, kitten; the kitchen
 *   angna-moon.js, angna-face.js, angna-mama.js   Chanda Mama; angna-acts.js: what he does
 *   angna-kids.js    Munna and his sister                      angna-word.js   the words in the sky
 *   angna-plot.js    when and where, from the broken cup on: angna-late.js and angna-kids-late.js do it, angna-cups.js has its things
 *   angna-khel.js    the game: six questions, six stars        angna-touch.js  what answers a touch, in every step
 *   angna-near.js    the marigolds that frame the picture, and leaves that fall
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { letGo, studioLight } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { feel, settle, trail } from './jadu-folk.js';
import { letPeopleGo } from './manghar-skin.js';
import { flight } from './angna-acts.js';
import { Chanda } from './angna-late.js';
import { ASIDE, Cups, HELD, LAND, LOW, STARS, breaks, falls, inHand, onCloud, rests, sinks, under } from './angna-cups.js';
import { AngnaKhel } from './angna-khel.js';
import { Leaves, Near } from './angna-near.js';
import { Touches, hops as hopping, on } from './angna-touch.js';
import { calls, cheers, drinks, goes, whole } from './angna-plot.js';
import { House, RANGOLI, forgetClay } from './angna-house.js';
import { Kinder } from './angna-kids-late.js';
import { Neem } from './angna-neem.js';
import { Path, Sky } from './angna-sky.js';
import { KITTEN, Kitchen, PAN, Yard } from './angna-things.js';
import { Words } from './angna-word.js';
import { TAU, after, clamp01, during, freshNoise, mix, smooth, three, U } from './angna-stuff.js';
import { place } from './terrain.js';

const FLOW = 1.3, SKY = 3.3;
/** How much nearer the yard comes, and how far it goes to the side, in each act. */
const VIEW = { hello: [0, 0.05], far: [0, 0], cook: [0.16, -0.16], thali: [0.2, -0.02], cup: [0.2, 0.08], broke: [0.24, 0.0, 0.42], upset: [0.42, 0.14], fresh: [0.22, 0.02], claps: [0.2, 0.02], cheer: [0.42, 0.2], milk: [0.3, 0.12], all: [0.2, -0.2, 0.25], night: [0.1, 0.08] }, REST = [0.1, 0];

AFRAME.registerComponent('angna', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 6.2; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); freshNoise();
    const root = new THREE.Group(), set = new THREE.Group(); root.add(set); Object.assign(this, { root, set }); this.light = studioLight(root, { color: '#ffd9a6', strong: 1.45, from: [-3.0, 2.6, 3.4] });
    /* he gives light himself: on the children's faces, on the plate, on his own silk */ this.shine = new THREE.PointLight('#fff0d2', 0, 4, 1.7); set.add(this.shine); this.sky = new Sky(root); this.house = new House(set); this.neem = new Neem(set); this.path = new Path(set); this.yard = new Yard(set); this.kitchen = new Kitchen(set); this.kids = new Kinder(set); this.mama = new Chanda(set, this.path); this.words = new Words(root, this.plan.steps); this.cups = new Cups(set, { kids: this.kids.both, mama: this.mama, kitten: this.yard.kitten, quilt: this.yard.quilt }); this.game = new AngnaKhel({ el: this.el, root }); this.touches = new Touches(this.game); this.near = new Near(root); this.leaves = new Leaves(set); this.asked = this.plan.steps.map((s, i) => this.plan.steps.slice(0, i).filter((q) => q.game?.right !== undefined).length);
    const head = (w) => { const who = this.kids.both[w], g = who.group.position; return [g.x, g.y + who.eyesHigh, g.z]; }; this.world = { clock: (i, t) => this.starts[i] + t, bars: (i, t) => { const s = this.plan.steps[i]; return (t - s.first) / s.bar; }, origin: (i) => this.origin(i), lang: 'en', sec: (v) => (typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0), shut: () => this.mama.shut ?? 0, head, skull: (w) => { const v = this.kids.both[w].skull.getWorldPosition(new THREE.Vector3()); return [v.x - set.position.x, v.y, v.z - set.position.z]; }, kid: (w) => { const a = head(0), b = head(1); return a.map((v, q) => mix(v, b[q], w)); }, mama: () => { const p = this.mama.turn.position, S = this.mama.turn.scale.x, f = this.mama.far; return [p.x, p.y + mix(0.74, 0.342, f) * S, p.z]; }, gets: () => this.kids.hold, cloud: () => this.small?.at, cup: () => this.kids.cup?.at, felt: (what, i, t) => this.touches.felt(what, i, t) };
    this.el.setObject3D('play', root);
  },
  /** Prints, shaders and textures are made in the dark, before the first word (get-ready.js). */
  getReady(how) { return getReady(this, how); },
  remove() {
    this.gone = true;
    for (const o of [this.touches, this.game, this.kids, this.light]) o.remove(); for (const o of [this.near, this.leaves, this.cups, this.mama, this.kitchen, this.yard, this.path, this.neem, this.sky]) o.dispose();
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const k of ['map', 'normalMap']) m?.[k]?.dispose?.(); m?.dispose?.(); } }); forgetClay(); letPeopleGo(); letGo(); this.el.removeObject3D('play');
  },
  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },

  tick(time, delta) {
    const number = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = number - 1, t = stepSeconds(), sec = Math.max(0, delta ?? 16) / 1000, clock = this.starts[i] + t, step = this.plan.steps[i], { set, kids, mama, world } = this;
    if (this.now && this.now.i !== i) this.last = this.now; world.lang = this.spoken(); this.game.see(number, step, t, world.lang); this.touches.see(i, t); const felt = (name) => this.touches.felt(name, i, t); this.now = { i, t, won: this.game.right }; this.light.tick(); U.beat.value = clock; U.wind.value = 0.35 + 0.25 * Math.sin(clock * 0.31) + 1.9 * on(felt('neem')?.odd ? felt('neem') : null, 2.4, 0.5);
    const [near, aside, up] = this.view(i, t); set.position.set(aside, 0, near); this.lift = up;
    mama.act(this.plan, i, t, world);
    const spot = (who) => { const b = who.group.position, p = who.hips.position; return { x: b.x + p.x, y: b.y + p.y, z: b.z + p.z, turn: 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w) + who.body.rotation.y + who.head.rotation.y * 0.7 }; };
    kids.act(this.plan, i, Math.max(0, t - 0.13), world); const was = kids.both.map(spot); kids.cup = null; kids.gulps = null; this.small = this.cloud(i, t, clock); kids.act(this.plan, i, t, world);
    kids.both.forEach((who, n) => { const now = spot(who), a = was[n], yaw = 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w), c = Math.cos(yaw), s = Math.sin(yaw), dx = a.x - now.x, dz = a.z - now.z; trail(who, { x: c * dx - s * dz, y: a.y - now.y, z: s * dx + c * dz, turn: Math.atan2(Math.sin(a.turn - now.turn), Math.cos(a.turn - now.turn)) }, clock); settle(who); feel(who, sec, clock); who.skinOf.sync(); });
    mama.finish(clock, { cloud: mama.cloud, dim: 1 - 0.5 * mama.far });
    // The cup goes from his hand into Munna's.
    const cook = mama.cook; if (kids.cup && step.act !== 'all') { const [x, y, z] = kids.cup.at; cook.cup = place(x, y - 0.05, z, { rx: -kids.cup.tilt, sx: HELD, sy: HELD, sz: HELD }); if (cook.inCup || (step.act === 'broke' && t < 0.9)) cook.puas.push({ at: [x, y + 0.066, z], size: 0.8 * (step.act === 'broke' ? 1 - after(t, 0.4, 0.4) : 1), puff: 1.3, done: 1.05, white: 0.25, tilt: 0.75, turn: 1 }); }
    this.things(step, i, t, clock, cook); this.kitchen.answer(cook, { pan: felt('pan'), plate: felt('plate') }); this.kitchen.show(clock, cook); this.yard.tick(clock, cook.glint, { lamp: felt('lamp'), niche: felt('niche') }); this.leaves.show(clock, felt('neem')); const smells = ['claps', 'milk', 'all'].includes(step.act) ? after(t, 1, 0.8) * (step.act === 'claps' ? 1 - after(t, step.length - 1.2, 0.8) : 1) : step.act === 'cook' ? after(t, 1.6, 0.7) : ['thali', 'cup'].includes(step.act) ? 1 - after(t, step.length - 1.5, 0.8) : 0; this.yard.kitten.show(clock, smells, step.act === 'cook' ? 0.7 : 0.4, felt('kitten'));
    // He shines himself: a pool of silver goes with him. His light on the sky stays where he was.
    const p = mama.turn.position, here = 1 - mama.far; { const S = mama.turn.scale.x, k = here * smooth((p.z + 9) / 6) * mix(0.2, 1, smooth((p.z + 3.8) / 1.4)) /* near a wall he would burn it white */, y = p.y + 0.72 * S; U.fires.value[3].set(p.x, y, p.z - 0.15, 1.45 * k); this.shine.position.set(p.x - 0.12, y - 0.02, p.z + 0.5); this.shine.intensity = 1.15 * k * (1 + 0.35 * mama.merry); } this.sky.tick(clock, mix(2.1, 0.5, here) * (1 + 0.35 * mama.merry)); this.path.show(...this.light0(step, t));
    this.yard.shades([[p.x, 0, p.z - 0.05, 1.5, 0.95, 0.62 * here * clamp01(1 - (p.y - 0.5) / 0.9), 0], ...(step.act === 'broke' ? under(t - breaks(step).crack) : step.act === 'upset' ? under(9) : [])]); this.write(i, t, clock); this.asks(i, t, sec); this.touchable(i, t, sec, clock); this.game.end(); set.position.y = this.lift; // last of all: everybody is placed as on flat ground
  },

  /** The small cloud with the new cups: where it is at second `t` of step `i`, or nothing. */
  cloud(i, t, clock) {
    const step = this.plan.steps[i], far = (from) => sinks(1 - clamp01((t - from) / 2.6), 0, 1, clock, LOW);
    if (step.act === 'fresh') { const C = calls(step); return t > C.comes ? sinks(t, C.comes, C.here, clock) : null; } if (step.act === 'claps') return rests(clock); if (step.act === 'cheer') { const a = rests(clock), b = rests(clock, ASIDE), k = after(t, 0.05, 1.7); return { ...a, at: a.at.map((v, q) => mix(v, b.at[q], k)) }; } if (step.act === 'milk') return rests(clock, ASIDE);
    if (step.act === 'all') { const A = whole(step), off = A.home + 1.0; if (t < 1.5) return sinks(1 - clamp01(t / 1.5), 0, 1, clock, ASIDE); if (t > off) return t < off + 2.6 ? far(off) : null; return t > A.comes ? sinks(t, A.comes, A.here, clock, LOW) : null; } return null;
  },
  /** Everything that comes after the small cup: where it all is at this second (angna-cups.js). */
  things(step, i, t, clock, cook) {
    const { kids, mama, game } = this, small = this.small, felt = (name) => this.touches.felt(name, i, t), s = { cups: [null, null, null], milk: [0, 0, 0], white: [0, 0, 0, 0], glints: [], sparks: [], flies: [], cloud: small }, act = step.act, hops = (n) => 0.05 * three((clock - 6.2) / 0.9 - n / 3, 0) , won = this.now.won; let count = null;
    if (act === 'broke') { const B = breaks(step); s.pieces = { t, crack: B.crack, f: felt('pieces') }; if (t >= B.slip && t < B.crack) { const f = falls(t, kids.hold, B.slip, B.crack); cook.cup = place(f.at[0], f.at[1], f.at[2], { rz: f.turn * 0.35, rx: f.turn, sx: f.size, sy: f.size, sz: f.size }).multiply(place(0, -0.053, 0)); } }
    if (act === 'upset') s.pieces = { t: 99, crack: 0, f: felt('pieces') }; if (act === 'fresh') s.pieces = { t: 50 + t, crack: 0, rise: 50.15 + calls(step).claps[0], f: felt('pieces') };
    if (small) for (let n = 0; n < 3; n += 1) { let hop = 0.006 * Math.sin(clock * 3.1 + n * 2.1), lean = 0.05 * Math.sin(clock * 2.6 + n * 1.9), big = 0; if (act === 'fresh') { const L = calls(step).here, r = won + 0.35 + n * 0.62; lean += 0.12 * Math.sin((t - L) * 13 + n * 2) * Math.exp(-Math.max(0, t - L) * 1.6) * (t > L ? 1 : 1); hop += 0.16 * Math.sin(Math.PI * clamp01((t - r) / 0.5)); big = during(t, r, step.length + 1, 0.25); if (big > 0.01) (count ??= []).push([n, big]); hop += 0.05 * Math.sin(Math.PI * clamp01((t - L - 1.0 - n * 0.5) / 0.4)); } if (act === 'claps') { hop += 2.2 * hops(n) * after(t, 0.3, 0.4); lean += 0.16 * Math.sin((clock / 0.9) * Math.PI + n) * after(t, 0.3, 0.4); } if (act === 'cheer') hop += hops(n) * after(t, cheers(step).laugh, 0.5); const f = felt(`cup${n}`), e = on(f, 1.7); if (f?.odd) hop += hopping(f.s, 0.2, 0.5); else if (f) lean += 0.42 * Math.sin(f.s * 12) * e; s.cups[n] = onCloud(small, n, { hop, lean, turn: 0.2 * Math.sin(clock * 0.8 + n) + (f?.odd ? TAU * smooth(f.s / 0.95) : 0) }); if (act === 'fresh' && t < calls(step).here + 0.8) s.glints.push([small.at[0] + (n - 1) * 0.27 * small.size, small.at[1] + 0.27 * small.size, small.at[2] + 0.1, 0.6 + 0.4 * Math.sin(clock * 7 + n * 2), 0.17]); }
    // Milk: into the hands, up, clink, to the mouths, and back on the cloud.
    if (['milk', 'all'].includes(act)) {
      const A = act === 'all' ? whole(step) : null, D = A ? { take: A.takes, back: A.home + 0.35, sip: A.sip, clink: A.clink } : { ...drinks(step), back: step.length - 1.2 }, held = [kids.gulps?.[1], kids.gulps?.[0], mama.cupAt && { at: mama.cupAt, tilt: mama.cupTilt }], full = A ? (t > A.comes ? after(t, A.L[8].from, 0.6) : 1 - after(t, 0.4, 0.8)) : after(t, 0.05, 0.5);
      for (let n = 0; n < 3; n += 1) { const k = clamp01((t - D.take - n * 0.05) / 0.62) * (1 - clamp01((t - D.back - n * 0.05) / 0.6)); if (k > 0 && held[n]?.at && (small || k >= 1)) s.cups[n] = inHand(held[n].at, held[n].tilt, { from: s.cups[n], k }); else if (k > 0 && held[n]?.at) s.cups[n] = inHand(held[n].at, held[n].tilt); s.milk[n] = full * (n > -1 ? 1 : 0); }
      const drunk = A ? t > A.sip + 0.55 && t < step.length : t > D.sip + 0.9, was = act === 'all' && t < 0.7 && this.last?.i === i - 1; s.white = [0, 1, 2, 3].map((n) => (drunk && (n < 3 || t > D.sip + 1.6)) || was ? 1 : 0); if (Math.abs(t - D.clink) < 0.5 && held[1]?.at) { const g = 1 - Math.abs(t - D.clink - 0.1) / 0.4; if (g > 0) s.glints.push([held[1].at[0] + 0.02, held[1].at[1] + 0.1, held[1].at[2] + 0.12, g, act === 'all' ? 0.16 : 0.2]); }
      // The cloud goes when its cups are taken, and comes for them again.
      if (small) { const here = 1 - after(t, D.take + 0.7, 0.8) * (1 - after(t, D.back - 1.4, 0.9)); if (here < 0.999 && t > D.take) small.size *= here; if (small.size < 0.03) s.cloud = null; }
    }
    // The cup in the last dance: lent, let go, caught.
    if (act === 'all') { const L = mama.lends; if (L) { const v = Math.max(0.001, HELD * 1.15 * L.big); cook.cup = place(L.at[0], L.at[1] - 0.05, L.at[2], { sx: v, sy: v, sz: v }); } if (kids.cup) { const { at: [x, y, z], turn = 0, big = 1 } = kids.cup, v = Math.max(0.001, HELD * 1.15 * big * (1 + 0.5 * (kids.flies ?? 0))); cook.cup = place(x, y, z, { rx: turn, rz: turn * 0.5, sx: v, sy: v, sz: v }).multiply(place(0, -0.045, 0)); const A = whole(step), g = during(t, A.catches - 0.08, A.catches + 0.9, 0.2); if (g > 0) s.glints.push([x + 0.09, y + 0.09, z + 0.1, g, 0.18]); } }
    if (act === 'night') s.cover = after(t, 0.25, 1.0); s.dim = ['far', 'hello'].includes(act) ? 0 : 1; s.lit = [0, 1, 2, 3, 4, 5].map((n) => game.burns(n, this.asked[i], t, won) * (1 - 0.8 * game.up(t))); s.touched = s.lit.map((_, n) => felt(`star${n}`));
    // The cups that are touched glitter, also in the hands; sparks fly off him when he laughs; the fireflies come out of the neem.
    s.cups.forEach((m, n) => { const f = felt(`cup${n}`); if (!m || !f) return; const p = new THREE.Vector3(-0.022, 0.085, 0.05).applyMatrix4(m), g = on(f, 1.3, 0.25); s.glints.push([p.x, p.y, p.z, g, (f.odd ? 0.13 : 0.2) * (0.8 + 0.2 * Math.sin(f.s * 15))]); s.sparks.push([f.s, [p.x, p.y, p.z], { many: 9, far: 0.24, size: 0.06, seed: f.n }]); });
    { const f = felt('redcup'); if (f && cook.cup) { const p = new THREE.Vector3(0.02, 0.09, 0.09).applyMatrix4(cook.cup); if (f.odd) for (const q of cook.puas) if (!q.in && Math.hypot(q.at[0] - p.x, q.at[2] - p.z) < 0.2) q.at = [q.at[0], q.at[1] + hopping(f.s, 0.12, 0.5), q.at[2]]; s.glints.push([p.x, p.y, p.z, on(f, 1.3, 0.25), f.odd ? 0.1 : 0.17]); if (!f.odd) s.sparks.push([f.s, [p.x, p.y, p.z], { many: 10, far: 0.26, size: 0.06, seed: f.n }]); } }
    { const f = felt('mama'), p = this.faceAt(), S = mama.turn.scale.x; if (f && !f.odd) for (const q of [0, 0.35, 0.7]) s.sparks.push([f.s - q, p, { many: 12, far: 0.62 * S, up: 0.12 * S, size: 0.085 * S, long: 1.3, seed: f.n * 9 + q * 20 }]); }
    { const f = felt('neem'); if (f && !f.odd) for (let q = 0; q < 12; q += 1) { const k = clamp01((f.s - q * 0.05) / 2.2), a = q * 2.4 + f.s * 1.6; if (k > 0) s.flies.push([mix(2.6, 1.0 + 3.2 * (q / 11), k) + 0.18 * Math.sin(a * 2), mix(3.4, 2.1 + 0.9 * Math.sin(q * 1.7), k) + 0.12 * Math.sin(a * 3), -3.2, during(f.s, q * 0.05, 2.55, 0.4)]); } }
    this.cups.show(clock, s); this.counted = count && small ? count.map(([n, k]) => [n, k, [small.at[0] + (n - 1) * 0.27, small.at[1] + 0.42, small.at[2] + 0.06]]) : null;
  },

  /** The path of light: how far it is let down, how strong. */
  light0(step, t) { if (step.act === 'night') { const N = goes(step, this.world.lang); return [smooth((t - N.bye) / 2.2), 1 - after(t, N.up - 0.2, 1.4)]; } if (step.act !== 'far') return [0, 0]; const F = flight(step); return [smooth((t - 0.25) / (F.go - 0.3)), 1 - after(t, F.land - 0.35, 0.95)]; },
  flow(i, t, of) { const b = t < FLOW ? this.origin(i) : null; if (!b) return of(i, t); const a = of(b.i, b.t + t), c = of(i, t), k = smooth(t / FLOW); return a.map((v, q) => mix(v, c[q], k)); },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /**
   * Where the yard stands before the child: [nearer, aside, up]. In a headset the same small way is gone slowly, and never up or
   * down. On a screen a bar with the words covers the ground, so there the eye goes down on its knees where something lies there:
   * at the breaking of the cup, which is seen from close by, and in the last dance.
   */
  view(i, t) {
    const soft = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting), at = (n, s) => { const step = this.plan.steps[n], [z, x, y = 0] = VIEW[step.act] ?? REST; if (step.act !== 'broke') return [z, x, y]; const B = breaks(step), k = during(s, B.slip - 0.25, B.crack + 2.3, soft ? 1.2 : 0.7), later = after(s, B.crack + 1.6, 0.8); return [mix(z, 0.36, k), mix(x, -0.14, k), mix(y * later, 0.52, k)]; };
    const b = this.origin(i), k = smooth(t / (soft ? 3 : 1.6)), a = b ? at(b.i, b.t + t) : at(i, t), c = at(i, t); return a.map((v, q) => (q === 2 && soft ? 0 : mix(v, c[q], k)));
  },
  /** The word in the sky over the roof; it stands still in the picture while the yard moves. */
  write(i, t, clock) {
    const { words, set } = this; words.begin(); const spot = (big) => [[...big].length > 7 ? -1.77 : -1.75, 1.26 + 1.86, 0.22 - SKY]; const one = (n, now, gone) => {
      const s = this.plan.steps[n]; if (s.act === 'all') { s.lines.forEach((l, j) => { const next = s.lines[j + 1]?.from ?? s.at.chord + 1.2, to = Math.min(next - 0.05, l.to + 1.4); if (now > l.from - 0.12 && now < to) words.line(j, l.said, l.great, l.from - 0.12, now, Math.max(gone, after(now, to - 0.2, 0.2)), [-1.38, 1.26 + 1.92, 0.22 - SKY], clock); }); return; }
      // When it is the child's turn the word makes room for the question.
      if (s.big) words.say(s.big, this.world.sec(s.wordAt), now, Math.max(gone, s.game?.right !== undefined ? after(now, this.world.sec(s.yours) - 0.3, 0.35) : 0), spot(s.big), clock);
    }; const b = this.origin(i); if (b && t < 0.4) one(b.i, b.t + t, after(t, 0, 0.35)); one(i, t, 0); for (const [n, k, [x, y, z]] of this.counted ?? []) words.count(n, k, [x + set.position.x, y, z + set.position.z]);
  },
  /** The middle of his face, in the set. */
  faceAt() { const v = this.mama.ball.getWorldPosition(new THREE.Vector3()).sub(this.set.position); return [v.x, v.y, v.z]; },
  /** What can be touched in this step, where it is in the room and how great (angna-touch.js). */
  touchable(i, t, sec, clock) {
    const { set, mama, kids, small, game } = this, X = set.position.x, Z = set.position.z, { act } = this.plan.steps[i], S = mama.turn.scale.x, at = {}, put = (name, [x, y, z], w, h, back) => { at[name] = [x + X, y + this.lift, z + Z, w, h, back]; }, f = this.faceAt(), of = (m) => new THREE.Vector3(0, 0.05, 0).applyMatrix4(m).toArray(), fresh = act === 'fresh' ? calls(this.plan.steps[i]) : null;
    if (mama.far > 0.5) put('mama', f, 0.7 * S, 0.7 * S, 0.2); else put('mama', [f[0], f[1] - 0.3 * S, f[2] + 0.2], 0.62 * S, 1.15 * S, 0.45); kids.both.forEach((who, w) => { const p = who.group.position; put(w ? 'didi' : 'munna', [p.x, p.y + who.eyesHigh - 0.2, p.z + 0.22], w ? 0.5 : 0.42, 0.86, 0.4); });
    put('kitten', [KITTEN[0], KITTEN[1] + 0.12, KITTEN[2] + 0.16], 0.36, 0.3, 0.3); const [lx, lz] = RANGOLI, [nx, ny, nz] = this.yard.wicks[5]; put('lamp', [lx, 0.55, lz + 0.12], 0.3, 0.62, 0.2); put('niche', [nx - 0.05, ny + 0.08, nz + 0.12], 0.42, 0.5, 0.1); put('pan', [PAN[0], PAN[1] + 0.02, PAN[2] + 0.2], 0.62, 0.42, 0.3); put('neem', [3.3, 3.5, -4.1], 3.6, 1.9, -0.9);
    const { cook } = mama; if (cook.thali) put('plate', of(cook.thali).map((v, q) => (q === 2 ? v + 0.14 : v)), 0.58, 0.42, 0.3); if (cook.cup && (act === 'cup' || act === 'all' || t < breaks(this.plan.steps[5]).crack)) put('redcup', of(cook.cup).map((v, q) => (q === 2 ? v + 0.1 : v)), 0.24, 0.24, 0.2);
    if ((act === 'broke' && t > breaks(this.plan.steps[i]).crack + 0.5) || act === 'upset' || (fresh && t < fresh.claps[0])) put('pieces', [LAND[0] + 0.02, 0.12, LAND[2] + 0.2], 0.75, 0.3, 0.25); this.cups.cups.forEach((m, n) => { if (m.visible) put(`cup${n}`, of(m.matrix).map((v, q) => (q === 2 ? v + 0.14 : v)), 0.24, 0.24, 0.22); }); void small;
    if (game.up(t) < 0.02) STARS.forEach(([x, y, z], n) => put(`star${n}`, [x, y, z + 0.25], 0.5, 0.5, 0.3)); this.touches.show(at, sec, clock);
  },
  /** The game: who asks (the two take turns; when Munna sulks, his sister), and where the bubble is, so that it never lies over a face. */
  asks(i, t, sec) {
    const { set, kids } = this, X = set.position.x, Z = set.position.z, step = this.plan.steps[i], w = [6, 7].includes(i) || i % 2 ? 1 : 0, at = step.act === 'night' ? { x: 0.5, y: 1.3, z: -1.5, size: 0.6 } : { x: -0.8, y: 1.98, z: -1.5, size: 0.6 }, g = kids.both[w].group.position, x = ((g.x + X) / Math.max(0.4, 0.22 - g.z - Z)) * (0.22 - at.z); this.game.show(t, sec, { from: { x: at.x + (x - at.x) / at.size, y: at.y, z: at.z }, at, off: Z, aside: X, touched: STARS.map((_, star) => ({ star, ...this.touches.felt(`star${star}`, i, t) })).find((f) => f.s < 0.3) });
  },
});
