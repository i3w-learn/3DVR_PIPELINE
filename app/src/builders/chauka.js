/**
 * "आलू कचालू बेटा कहाँ गए थे", in a real kitchen on a late afternoon, at the height
 * of its worktop. The song is sung; every act goes by the second its word is sung
 * (the plan comes from tools/build/kavitaaloo.js, the seconds from
 * tools/build/aloo-times.json and from the clips themselves).
 *
 * The kitchen is in chauka-place.js; potatoes and aubergines as living things in
 * chauka-spud.js (shape, skin), chauka-face.js and chauka-body.js; the brinjals in
 * chauka-baingan.js, basket, pot and jar in chauka-tokri.js, what mirrors the
 * window in chauka-gloss.js; what everybody does in chauka-acts.js; the words in
 * chauka-word.js; the game of the cards in chauka-khel.js.
 *
 * FLOW. It is one piece, like a small film. Everything is a sum of the second of
 * the step, and for the first second of a step it is mixed out of the last step
 * going on. NEAR. The child never moves: for a close moment the whole kitchen
 * glides nearer (`near`) and a little to the side (`aside`), slowly and softly.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { settle } from './jadu-folk.js';
import { letGo, picture, sprites, studioLight } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { blend, clamp01, mix, smooth, some } from './sawan-stuff.js';
import { EYE, Glow, Kitchen, letRoomGo, roomHere, TOP } from './chauka-place.js';
import { letSkinsGo, skinsHere } from './chauka-spud.js';
import { letHairGo } from './chauka-baal.js';
import { Soft } from './chauka-kapda.js';
import { BASKET, JAR, POT, Things } from './chauka-tokri.js';
import { Aloo, blow, drawn, FRONT, landing, Mummy, rocking, SLOT, Three } from './chauka-acts.js';
import { after, during, ring, sceneAt } from './chauka-song.js';
import { Words } from './chauka-word.js';
import { ChaukaKhel } from './chauka-khel.js';
import { Touch } from './chauka-chhuo.js';
import { BOARD, LAID, Near, Sparrow, warmStuff } from './chauka-paas.js';

/** How long a new step's view is mixed out of the last one's. */
const FLOW = 1.4;
/** In a headset: how much nearer the kitchen has come, and how far to the side, at the end of each step's way. Less than half a metre a step, three seconds long, never up or down. */
const SOFT = { hello: [0.3, -0.06], where: [0.1, -0.41], sleep: [0.45, -0.05], kick: [0.12, 0.05], hug: [0.14, 0], all: [0.12, 0.05], bye: [0.4, 0.1] };
/** The light from behind that gives them warm rims. */
const RIM = 0.36;
/** A tear is clear: one sees through it, its edge is a little darker, the window stands in it as a spot of light, and low down it gathers the light. */
const TEAR = `uniform sampler2D map; varying vec2 vUv; varying vec4 vTint;
void main() { vec2 p = (vUv - 0.5) * 2.0; float h = (p.y + 0.25) / 0.72, w = 0.62 * sqrt(max(0.0, 1.0 - h * h)) * (h > 0.0 ? 1.0 - 0.55 * h : 1.0), d = w - abs(p.x), in0 = smoothstep(0.0, 0.07, d) * step(abs(h), 1.0), edge = smoothstep(0.3, 0.02, d);
  float hi = exp(-dot((p - vec2(-0.2, -0.08)) / vec2(0.12, 0.2), (p - vec2(-0.2, -0.08)) / vec2(0.12, 0.2))), low = exp(-dot((p - vec2(0.12, -0.62)) / vec2(0.36, 0.2), (p - vec2(0.12, -0.62)) / vec2(0.36, 0.2)));
  vec3 c = mix(vec3(0.72, 0.86, 1.0), vec3(0.24, 0.36, 0.52), edge * 0.75) + vec3(0.5, 0.45, 0.36) * low; c = mix(c, vec3(1.0), hi); gl_FragColor = vec4(c, vTint.a * in0 * clamp(0.3 + 0.32 * edge + 0.45 * low + hi, 0.0, 1.0)); }`;
/** How far from the eye the words hang. */
const WALL = 3.2;

AFRAME.registerComponent('chauka', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 6.2; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); const root = new THREE.Group(), set = new THREE.Group(); root.add(set); Object.assign(this, { root, set });
    this.glow = new Glow(this.el); this.light = studioLight(root, { color: '#ffd7a0', strong: RIM, from: [2.6, 3.0, -5.4] }); this.kitchen = new Kitchen(set); this.things = new Things(set, warmStuff); this.near = new Near(set); this.bird = new Sparrow(set); this.aloo = new Aloo(set); this.mummy = new Mummy(set); this.three = new Three(set); this.soft = new Soft(set); this.words = new Words(set, this.plan.steps); this.game = new ChaukaKhel({ el: this.el, root, mummy: this.mummy });
    this.drops = sprites(24, picture(8, () => [1, 1, 1, 1]), { order: 6 }); this.drops.mesh.material.fragmentShader = TEAR; set.add(this.drops.mesh);
    const touch = this.touch = new Touch(this.el); for (const [what, w, h] of [['aloo', 0.44, 0.72], ['sprout', 0.22, 0.2], ['mummy', 0.74, 1.05], ['brinjal0', 0.3, 0.42], ['brinjal1', 0.28, 0.42], ['brinjal2', 0.32, 0.42], ['pot', 0.48, 0.44], ['jar', 0.48, 0.6], ['board', 0.62, 0.24], ['leaves', 0.8, 0.26], ['bird', 0.42, 0.62]]) touch.add(what, w, h);
    this.world = { touch, clock: (i, t) => this.starts[i] + t, origin: (i) => this.origin(i), lang: 'hi', shake: [0, 0], won: (part) => this.won(part), eye: [0, EYE[1], EYE[2]], corner: (k) => { const [x, y, z] = this.things.corner(k); return [x, y, z]; }, };
    this.el.setObject3D('play', root);
  },
  /** The heavy first pictures are made in the dark, before the step begins (get-ready.js). */
  getReady(how) { return getReady(this, how, () => Boolean(this.glow.made) && this.words.all.size > 0); },
  remove() {
    this.gone = true; this.game.remove(); this.touch.remove(); this.near.dispose(); this.bird.dispose(); this.glow.remove(); this.words.remove(); this.aloo.dispose(); this.mummy.dispose(); this.three.dispose(); this.things.dispose(); this.kitchen.remove(); this.soft.dispose(); this.drops.dispose(); this.light.remove();
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) m?.dispose?.(); }); letRoomGo(); letSkinsGo(); letHairGo(); letGo(); this.el.removeObject3D('play');
  },
  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'hi'; },
  /** A second that is another in each language. */
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.hi ?? 0; },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** A set of numbers of step `i` at second `t`, mixed out of the last step going on while the new one begins. */
  flow(i, t, of) { const b = t < FLOW ? this.origin(i) : null; return b ? blend(of(b.i, b.t + t), of(i, t), smooth(t / FLOW)) : of(i, t); },

  /** Seconds since the right card of that step, or -1: he answers it as if he had been touched. */
  won({ i, real, again }) { const at = again ? Infinity : i === this.now?.i ? this.game.right : this.last?.i === i ? this.last.won ?? Infinity : Infinity; return real >= at ? real - at : -1; },

  tick(time, delta) {
    const number = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = number - 1, t = stepSeconds(), clock = this.starts[i] + t, { set, aloo, mummy, three, things, kitchen, world, plan } = this;
    if (!skinsHere() || !roomHere()) { /* the photographs are on their way */ } else if (this.glow.make()) this.glow.keep();
    if (this.now && this.now.i !== i) this.last = this.now; world.lang = this.spoken(); this.game.see(number, plan.steps[i], t, world.lang); this.now = { i, t, won: this.game.right }; this.touch.see(i, t); this.light.tick();
    const [near, aside, up = 0] = this.view(i, t); set.position.set(aside, up, near); world.eye = [EYE[0] - aside, EYE[1] - up, EYE[2] - near]; set.updateMatrixWorld(true);
    // Somebody is in the basket: it trembles before he comes out.
    const step = plan.steps[i], s = step.act === 'hello' ? during(t, 0.28, 0.75, 0.12) + 0.8 * during(t, 0.92, 1.3, 0.12) + 0.5 * during(t, 2.85, 3.15, 0.1) : step.act === 'where' ? 0.6 * during(t, 0.62, 1.0, 0.1) : 0; world.shake = [0.007 * s * Math.sin(t * 41), 0.016 * s * Math.sin(t * 33)];
    // He is thrown out: it rocks from side to side and comes to rest.
    { const { now } = sceneAt(plan, i, t, world.origin); if (now.act === 'kick') { const b = rocking(now.step, now.t); world.shake = b[2] ? b : world.shake; } }
    this.answers(i, t, clock);
    mummy.act(plan, i, t, world); aloo.act(plan, i, t, world); three.act(plan, i, t, world); mummy.embrace(aloo, t); for (const who of [aloo, mummy]) { settle(who); who.finish(clock); }
    { this.near.lay(...mummy.dough(step.act, t, LAID)); }
    const [low, gold] = this.flow(i, t, (n, at) => this.evening(plan.steps[n], at)); this.light.rim.intensity = RIM * (1 + 1.5 * gold); kitchen.show(clock, { puffs: this.puffs(i, t), low, gold }); this.soft.show(this, i, t); this.shades(); this.weep(clock); this.write(i, t, clock); this.reach(delta, clock); this.game.show(t, Math.min(0.1, (delta ?? 16) / 1000), clock);
  },

  /** Pot, jar, pin, leaves and sparrow: what they do by themselves, and what when they are touched. */
  answers(i, t, clock) {
    const { touch, things, near, bird, mummy } = this, step = this.plan.steps[i], own = step.act === 'where', part = { i, real: t }, of = (what) => touch.of(what, part) ?? { s: -1, n: 0 }, pot = of('pot'), jar = of('jar'), board = of('board'), leaf = of('leaves'), b = of('bird'), lid = own ? mummy.lid(t) : [0, 0, 0], hop = (s, at, long, high) => { const k = clamp01((s - at) / long); return 4 * high * k * (1 - k); };
    // The lid hops, and rattles where it lies; the second time it hops twice.
    if (jar.s >= 0) { const s = jar.s, up = hop(s, 0, 0.42, 0.2) + (jar.n ? hop(s, 0.42, 0.34, 0.12) : 0), at = jar.n ? 0.76 : 0.42; lid[0] += up; lid[1] += 0.9 * up * (jar.n ? -1 : 1) + ring(s, at, 0.14, 30, 5); }
    // The brass lid trembles over the steam now and then; touched, it hops and rings. In the music of the great song the two lids play the drum: brass, clay, brass, clay; on the last chord both fly up.
    const breath = Math.max(0, Math.sin(clock * 0.8)) ** 12, cover = [0.004 * breath * Math.abs(Math.sin(clock * 31)), 0.02 * breath * Math.sin(clock * 27)]; if (pot.s >= 0) { const s = pot.s, up = hop(s, 0, 0.44, 0.24) + (pot.n ? hop(s, 0.44, 0.34, 0.13) : 0), at = pot.n ? 0.78 : 0.44; cover[0] += up; cover[1] += 1.1 * up * (pot.n ? -1 : 1) + ring(s, at, 0.13, 32, 5); }
    if (step.act === 'all') { const drum = (from, to) => { if (t < from - 0.02 || t > to) return; const q = (t - from) / step.beat, n = Math.floor(q + 0.02), k = q - n, up = 4 * 0.075 * clamp01(k / 0.8) * (1 - clamp01(k / 0.8)), on = n % 2 ? lid : cover; on[0] += up; on[1] += (n % 4 < 2 ? 1 : -1) * 1.5 * up; }; drum(step.first, step.lines[0].from - 0.2); drum(step.lines[3].to + 0.5, step.lines[4].from - 0.2); for (const l of [lid, cover]) { const s = t - step.chord; if (s > 0) { l[0] += hop(s, 0, 0.5, 0.2); l[1] += ring(s, 0.5, 0.13, 30, 5); } } }
    things.show({ shake: this.world.shake, cover, lid, lift: own ? mummy.clothUp(t) : 0, pot: pot.s < 0 ? [0, 0] : [ring(pot.s, 0, 0.2, 13, 2.3), pot.n ? Math.PI * 2 * smooth(pot.s / 1.3) : 0] });
    near.show(clock, { roll: board.s < 0 ? 0 : (board.n ? -0.17 : 0.13) * Math.sin(board.s * 6.2) * Math.exp(-board.s * 1.3) * smooth((1.6 - board.s) / 0.4), more: pot.s < 0 ? 0 : during(pot.s, 0, 1.6, 0.3), leaf: leaf.s < 0 ? 0 : ring(leaf.s, 0, leaf.n ? -1.3 : 1.1, 12, 2.4) });
    // The sparrow sees everything first: it turns and flutters a moment before. At the kick it flies up to the window sill and stays there, where nobody stands before it.
    const w = step.lines?.[0].words, first = { hello: [0.12, 2.7], where: [3.6, 9.4], sleep: [1.2], kick: [w?.[2]?.[0] - 0.35], hug: [w?.[4]?.[0]], bye: [2.2] }[step.act] ?? [], jump = first.reduce((m, at) => Math.max(m, during(t, at, at + 0.55, 0.16)), 0), k = b.s < 0 ? 0 : during(b.s, 0, 1.6, 0.25), round = b.n && b.s >= 0 ? Math.sin(Math.PI * clamp01(b.s / 1.5)) : 0; const seat = (n) => (['where', 'sleep'].includes(this.plan.steps[n].act) ? 1 : 0), from = this.origin(i), off = step.act === 'kick' ? w[2][0] + 0.2 : 0.25, perch = from || off > 1 ? mix(from ? seat(from.i) : 1, seat(i), clamp01((t - off) / 1.5)) : seat(i); bird.show(clock, { perch, hop: Math.max(jump * Math.abs(Math.sin(t * 11)), b.n ? 0 : k * Math.abs(Math.sin(b.s * 9))), flap: Math.max(jump, b.n ? smooth(round * 4) : 0.8 * k), look: Math.max(k, during(t, 5, 8, 0.4)), turn: -0.35 * k, lift: [0.5 * round, 0.42 * round, 0.35 * Math.sin(2 * Math.PI * clamp01(b.s / 1.5)) * (b.n ? 1 : 0)] });
  },
  /** What can be touched is where it is seen: a pane in front of it, on the line of sight (`ahead` metres nearer); what is pointed at glows. */
  reach(delta, clock) {
    const { touch, set, aloo, mummy, three, things, near, bird } = this, X = set.position.x, Y = set.position.y, Z = set.position.z, V = this.v ??= new THREE.Vector3(), eye = this.el.sceneEl.renderer?.xr?.isPresenting ? 0 : EYE[2], put = (what, x, y, z, ahead, on = true, wide = 1) => { const f = ahead / (eye - Z - z); touch.put(what, x + X - (x + X) * f, y + Y + (EYE[1] - y - Y) * f, z + Z + ahead, on, wide); }, close = Math.hypot(mummy.at[0] - aloo.at[0], mummy.at[2] - aloo.at[2]) < 0.85 && aloo.at[0] < -0.5; touch.warm(Math.min(0.1, (delta ?? 16) / 1000), clock);
    const inside = aloo.state === 'hidden', [x, y, z] = aloo.at; put('aloo', x, y - 0.02, z, 0.24, !inside && aloo.state !== 'busy'); aloo.crown.updateWorldMatrix(true, false); aloo.crown.localToWorld(V.set(0, inside ? 0.02 : 0.08, 0.03)); put('sprout', V.x - X, V.y - Y, V.z - Z, inside ? 0.45 : 0.3, aloo.state !== 'busy'); if (inside) put('aloo', x, TOP + 0.36, z, 0.42);
    const [mx, my, mz] = mummy.at; put('mummy', mx + (close ? 0.02 : 0), my - (close ? 0.13 : 0.08), mz, close ? 0.2 : 0.36, true, close ? 0.62 : 1); three.all.forEach((b, n) => put(`brinjal${n}`, b.turn.position.x, b.turn.position.y + 0.12, b.turn.position.z, 0.2)); put('pot', POT.x, TOP + 0.22, POT.z, 0.25); put('jar', JAR.x, TOP + 0.3, JAR.z, 0.25); put('board', BOARD.x, TOP + 0.06, BOARD.z, 0.2); /* what is seen of them */ put('leaves', Math.max(-1.5, Math.min(-1.3, 0.25 - X - 1.22 * (1.68 - Z))), TOP + 0.06, -1.5, 0.04); put('bird', bird.root.position.x, bird.root.position.y + 0.2, bird.root.position.z, 0.2);
    aloo.u.glow.value = touch.glow('aloo'); aloo.sprout.mesh.material.emissive.setRGB(0.07, 0.13, 0.015).multiplyScalar(touch.glow('sprout')); mummy.u.glow.value = touch.glow('mummy'); three.all.forEach((b, n) => { b.u.glow.value = 5 * touch.glow(`brinjal${n}`); }); things.glow(touch.glow('jar'), touch.glow('pot')); near.glow(touch.glow('board'), touch.glow('leaves')); bird.stuff.emissiveIntensity = 0.3 * touch.glow('bird');
  },


  /** [0 the late sun to 1 the evening, 0 to 1: the gold of the hug]. */
  evening(step, t) { return step.act === 'sleep' ? [0.32 * after(t, 0.3, 1.6), 0] : step.act === 'bye' ? [0.85 * after(t, 0.3, 5), 0] : step.act === 'hug' ? [0, after(t, step.lines[0].words[2][0] - 0.4, 1.8)] : [0, 0]; },
  /** Flour dust: where somebody lands, where she claps the roti, and the little breath of the brinjal that whistles. [x, z, seconds since, how much, height, how wide]. */
  puffs(i, t) {
    const step = this.plan.steps[i], w = step.lines?.[0].words, list = []; if (step.act === 'hello') { list.push([FRONT[0], FRONT[1], t - 3.56, 0.9]); for (let k = 0, n = Math.floor(t / 0.44); k < 4; k += 1) if (n - k >= 0 && (n - k) % 2 === 0) { const [x, y, z] = this.near.at ?? [1.4, 0.9, -1.8]; list.push([x, z, t - (n - k) * 0.44, 0.42, y + 0.03, 0.05]); } }
    const kicked = (w0, t0, again) => { const B = blow({ lines: [{ words: w0 }] }); list.push([...landing(again), t0 - B.land - 0.02, again ? 1.1 : 1.25], [SLOT[0] + 0.2, SLOT[1] + 0.34, t0 - B.hit, 1.25, TOP + 0.42, 0.13]); }; if (step.act === 'kick') kicked(w, t, false); if (step.act === 'where') list.push([JAR.x, JAR.z, t - 9.75, 0.35, TOP + JAR.lid]); if (step.act === 'all') for (const l of step.lines) if (l.act === 'kick') kicked(l.words, t, true);
    if (['hello', 'where', 'sleep'].includes(step.act)) { const b = this.three.all[1], n = Math.floor(t / 2.64 - 5 / 6), at = (n + 5 / 6) * 2.64 + 0.15; list.push([b.turn.position.x + 0.05, b.turn.position.z + 0.27, t - at, 0.2, b.turn.position.y - 0.08, 0.015]); } return list;
  },
  /** Tears: they well up at the lower lids, run down his cheeks and drop. */
  weep(clock) {
    const { drops, aloo, set } = this, k = aloo.own.tears; drops.begin(); if (k > 0.02) { const E = aloo.shape.face.eye, V = this.v ??= new THREE.Vector3(); aloo.spud.updateWorldMatrix(true, false); for (let n = 0; n < 6; n += 1) for (const s of [-1, 1]) { const life = 1.5, q = (clock / life + n / 6 + (s > 0 ? 0.07 : 0)) % 1, run = smooth(clamp01((q - 0.12) / 0.6)), x = s * (E.x + 0.012 + 0.028 * run + 0.006 * Math.sin(n * 2)), y = E.y - E.low * 1.05 - 0.13 * run - 0.25 * Math.max(0, q - 0.75), size = 0.03 * smooth(q / 0.14) * (1 - smooth((q - 0.86) / 0.14)) * (0.8 + 0.4 * some(n, 3)); V.set(x, y, aloo.shape.rise(x, Math.max(-0.2, y)) + 0.012); aloo.spud.localToWorld(V).sub(set.position); drops.add(V.x, V.y, V.z, size * 0.95, size * 1.5, '#e8f5ff', 0.95 * k); } } drops.end();
  },

  /** Where the kitchen stands: [nearer, to the side, higher: only on a flat screen, so that feet and basket stand above the line of text]. */
  view(i, t) {
    if (!this.el.sceneEl.renderer?.xr?.isPresenting) { const over = this.plan.steps[i].act === 'kick' ? 0.8 : FLOW, b = t < over ? this.origin(i) : null, own = this.place(this.plan.steps[i], t); return b ? blend(this.place(this.plan.steps[b.i], b.t + t), own, smooth(t / over)) : own; }
    const b = this.origin(i), v = SOFT[this.plan.steps[i].act], a = b ? SOFT[this.plan.steps[b.i].act] : v, k = smooth(t / 3); return [mix(a[0], v[0], k), mix(a[1], v[1], k), 0];
  },
  place(step, t) {
    switch (step.act) {
      // It begins near: the basket and she fill half the height. When he climbs out there is room for him.
      case 'hello': return [0.74 - 0.38 * after(t, 0.9, 2.6), -0.1 - 0.04 * after(t, 2.9, 1.8), 0.19 - 0.16 * after(t, 0.9, 2.6)];
      case 'where': return [0.34 + 0.02 * after(t, 3.9, 1.5), -0.16 - 0.52 * after(t, 5.7, 2.4) + 0.14 * after(t, 9.8, 1.2), 0.04];
      case 'sleep': return [0.36 + 0.2 * after(t, 0.2, 2.4), 0.06 + 0.1 * after(t, 0.2, 2.4), 0.05 + 0.06 * after(t, 0.2, 2.4)];
      // Near, so that one sees who does it; with his flight back again.
      case 'kick': { const k = after(t, blow(step).fly, 0.8); return [mix(1.12, 0.14, k) + 0.06 * after(t, 3, 3), mix(0.09, -0.1, k), mix(0.32, 0.155, k)]; }
      case 'hug': return [0.16 + 0.14 * after(t, 0.4, 2.4), -0.1 + 0.4 * after(t, 0.1, 2.4), 0.1 + 0.05 * after(t, 0.4, 2.4)];
      case 'all': return [-0.04, 0.02, 0.13];
      default: return [0.3 + 0.26 * after(t, 0.6, 3), 0.1 + 0.06 * after(t, 0.6, 3), 0.1];
    }
  },

  /** What stands on the worktop darkens it. */
  shades() {
    const u = this.kitchen.under, c = '#120906', blot = (x, z, w, d, k, turn = 0) => u.add(x, TOP + 0.004, z, w, d, c, k, turn); u.begin(); blot(BASKET.x + 0.05, BASKET.z + 0.02, 1.9, 1.2, 0.75); blot(BASKET.x, BASKET.z, 1.55, 0.98, 0.7); blot(POT.x + 0.03, POT.z, 0.62, 0.56, 0.7); blot(POT.x, POT.z, 0.36, 0.34, 0.8); blot(JAR.x + 0.03, JAR.z, 0.66, 0.6, 0.7); blot(JAR.x, JAR.z, 0.4, 0.38, 0.8); blot(BOARD.x, BOARD.z, 0.8, 0.72, 0.8); blot(-1.52, -1.5, 0.75, 0.5, 0.55);
    for (const who of [this.aloo, this.mummy]) { const [x, y, z] = who.at, her = who === this.mummy, inside = !her && Math.abs(x - SLOT[0]) < 0.5 && z < -1.75, up = Math.max(0, y - who.shape.a - TOP - 0.02 - (her ? 0.16 : 0.12)), k = clamp01(1 - up / 0.5); if (inside) continue; blot(x + 0.03, z + 0.02, her ? 0.98 : 0.74, her ? 0.84 : 0.62, 0.7 * k); blot(x, z + 0.02, her ? 0.7 : 0.42, her ? 0.6 : 0.36, 0.6 * k); if (!her) for (const leg of who.legs) { const V = this.v ??= new THREE.Vector3(); leg.userData.foot.updateWorldMatrix(true, false); V.setFromMatrixPosition(leg.userData.foot.matrixWorld).sub(this.set.position); const high = Math.max(0, V.y - TOP - 0.04); blot(V.x, V.z + 0.03, 0.15, 0.2, 0.75 * clamp01(1 - high / 0.3)); } } u.end();
  },

  /** The word on the wall, over the quiet part of it. It stays where it is however near the kitchen has come. */
  write(i, t, clock) {
    const { words, set, plan } = this, at = (p) => [(p?.[0] ?? -0.42) - set.position.x, EYE[1] + (p?.[1] ?? 1.62) - set.position.y, EYE[2] - WALL - set.position.z]; words.begin();
    const one = (n, now, gone) => { const step = plan.steps[n]; if (step.act === 'all') { step.lines.forEach((l, j) => { const next = step.lines[j + 1]?.from ?? l.to + 2.4, to = Math.min(next - 0.08, l.to + 1.6); if (now > l.from - 0.1 && now < to) words.line(j % 4, l.from - 0.1, l.key, now, Math.max(gone, after(now, to - 0.22, 0.22)), at([-0.5, 1.8]), clock); }); return; } if (step.word) words.say(step.word, this.sec(step.wordAt), now, step.game?.hi.yes ? Math.max(gone, after(now, this.sec(step.yours) - 0.3, 0.35)) : gone, at(step.wordPlace), clock); };
    const b = this.origin(i); if (b && t < 0.4) one(b.i, b.t + t, after(t, 0, 0.35)); one(i, t, 0);
  },
});
export { sceneAt };
