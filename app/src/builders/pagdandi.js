/**
 * "The Hare and the Tortoise": a race along a sandy path at the edge of a wood, always
 * seen from the side, the start on the left, the finish on the right. Every act lies on the second its
 * word is spoken, in each language (the plan comes from tools/build/storyharetortoise.js, the
 * seconds from tools/build/hare-times.json).
 *
 * The place is in pagdandi-place.js and its parts (-land path, brook and stones, -green grass, tree and wood,
 * -things ribbon, bridge, garland, bed and flowers, -far sky, hills, butterflies). The three animals are kneaded
 * by tools/build/pagdandi-shapes.js (their numbers in -hare-shape, -tortoise-shape, -snail-shape), get skin,
 * fur and eyes in -body, and move in -hare, -tort and -snail (-rig). What they do is in -acts (steps 1 to 5) and
 * -late (6 to 10), how they answer a touch in -answer and -touch, the written word in -word.
 *
 * THE VIEW. The child stands still; the whole set comes to him, slowly, so that what the
 * line speaks of is always near: `seat` says where it is at any second of any step.
 *
 * FLOW. It is one piece, like a small film. Everything is a sum of the second of
 * the step, and in the first second or so of a step it is mixed out of the last
 * step going on (`flow`). So nothing jumps, a pause holds all still, and Back,
 * Next and a photograph always show the same.
 */
import { groundMap } from '../scene/ground-material.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { letGo, picture, sprites, studioLight } from './finish-kit.js';
import { DRAWN } from './manghar-probe.js';
import { DROPS } from './panghat-land.js';
import { C, over } from './pagdandi-acts.js';
import { hareAnswers, snailAnswers, tortAnswers } from './pagdandi-answer.js';
import { letBodiesGo } from './pagdandi-body.js';
import { TREAD } from './pagdandi-green.js';
import { Hare } from './pagdandi-hare.js';
import { CROWD, Friends, answers } from './pagdandi-friends.js';
import { PathKhel } from './pagdandi-khel.js';
import { BRIDGE, G, START, WATER, land } from './pagdandi-land.js';
import { acts, asker, racing, steadily } from './pagdandi-late.js';
import { HUNG, Party } from './pagdandi-party.js';
import { Place } from './pagdandi-place.js';
import { blinks } from './pagdandi-rig.js';
import { Snail } from './pagdandi-snail.js';
import { FLOWERS, POSTS, petalShape } from './pagdandi-things.js';
import { Tort } from './pagdandi-tort.js';
import { Touch, hold, swing } from './pagdandi-touch.js';
import { Words } from './pagdandi-word.js';
import { after, blend, clamp01, during, mix, smooth, some, track } from './pagdandi-stuff.js';

/** How long a new step is mixed out of the last one; the child's eye; where the upper left corner of the word is, before the child. */
const FLOW = 1.2, EYE = [0, 1.26, 0.22], WORD = [-3.3, 3.88, -3.2], WORN = [-2.5, 3.26, -3.0]; // where the word stands: on a flat screen, in a headset
/** Where the set stands in a headset, one place for each step: nothing nearer than a metre, never up or down. */
const SOFT = { hello: [-C, 0, 1.05], fast: [-C, 0, 1.0], slow: [-C - 0.7, 0, 1.05], go: [1.35, 0, 0.35], nap: [-0.92, 0, 2.1], steady: [-1.7, 0, 0.7], finish: [-5.6, 0, 0.8], late: [-3.9, 0, 0.35], winner: [-5.15, 0, 0.9], moral: [-4.45, 0, 0.85] };
/** The steps whose answer hangs a flower into the garland, in turn. */
const ASK = ['fast', 'slow', 'nap', 'finish', 'moral'];
/** How far the day has gone in each step: 0 a clear morning after rain, 1 a bright day, 2 a golden evening. */
const HOUR = { hello: [0, 0.06], fast: [0.06, 0.14], slow: [0.14, 0.26], go: [0.26, 0.36], nap: [0.36, 0.6], steady: [0.6, 0.9], finish: [0.9, 1.2], late: [1.2, 1.6], winner: [1.6, 1.95], moral: [1.95, 2] };
/** Each butterfly has its own flowers and stays with them. */
const HOMES = [[3, 4], [5, 6], [10, 11], [12, 13], [14, 15]];
/** Where the middle of a small mesh is, in the room of the set. */
const set0 = (mesh, space, out) => space.worldToLocal(mesh.getWorldPosition(out));

AFRAME.registerComponent('pagdandi', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 3.7; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; });
    const root = new THREE.Group(), far = new THREE.Group(), set = new THREE.Group(); root.add(far, set); Object.assign(this, { root, set }); this.light = studioLight(root, { color: '#fff0cf', strong: 1.6, from: [4.2, 3.4, -5.4], to: [0, 0.6, -2.4] });
    this.place = new Place(far, set); this.hare = new Hare(set); this.tort = new Tort(set, groundMap('pagdandi_shell.webp', 1, THREE.SRGBColorSpace)); this.snail = new Snail(set); this.snail.body.group.scale.setScalar(1.9); this.words = new Words(root, this.plan.steps); this.friends = new Friends(set); this.party = new Party(set); this.game = new PathKhel({ el: this.el, root });
    this.print = sprites(40, picture(96, (x, y) => { const pad = 1 - smooth((Math.hypot(x / 0.62, (y + 0.12) / 0.62) - 0.72) / 0.34); let claw = 0; for (const [a, b] of [[-0.46, 0.5], [-0.24, 0.68], [0, 0.74], [0.24, 0.68], [0.46, 0.5]]) claw = Math.max(claw, 1 - smooth((Math.hypot(x - a, (y - b) * 0.8) - 0.05) / 0.09)); return [1, 1, 1, Math.max(0.85 * pad, claw)]; }), { flat: true, order: 1 }); set.add(this.print.mesh);
    const petal = this.petal = new THREE.Mesh(petalShape(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })); petal.userData = { castShadow: false, receiveShadow: false }; /* its shadow would be a dark spot on his face */ petal.visible = false; set.add(petal);
    this.v = new THREE.Vector3(); this.u = new THREE.Vector3(); this.dustHue = new THREE.Color(); this.sat = []; this.gone = false; this.lang = 'en'; this.push = this.cheer = 0; this.touchable(); this.el.setObject3D('play', root);
  },
  /** Shaders are built and the first pictures drawn in the dark, before the first word (get-ready.js). */
  getReady(how) { if (!this.game.cards.length) this.game.build(); return getReady(this, how, () => this.words.all.every((w) => w.a.userData.drawn && w.b.userData.drawn)); },
  remove() {
    this.gone = true; this.touch.remove(); this.game.remove(); this.friends.remove(); this.party.remove(); this.place.remove(); this.hare.remove(); this.tort.remove(); this.snail.remove(); this.print.dispose(); this.light.remove();
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const k of ['map', 'normalMap']) m?.[k]?.dispose?.(); m?.dispose?.(); } }); letBodiesGo(); letGo(); this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** The spoken seconds of step `i` in the language of the class. */
  at(i) { const { at } = this.plan.steps[i]; return at[this.lang] ?? at.en; },
  /** A number (or a set of numbers) of step `i` at second `t`, mixed out of the last step going on while the new one begins. */
  flow(i, t, of) { const b = t < FLOW ? this.origin(i) : null; return b ? blend(of(b.i, b.t + t), of(i, t), smooth(t / FLOW)) : of(i, t); },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** When it is the child's turn in step `i`, and when its question was answered: a step that is left keeps its own second, one that nobody played was answered by itself. */
  yours(i) { const y = this.plan.steps[i].yours; return y ? y[this.lang] ?? y.en : Infinity; },
  won(i) { const s = this.plan.steps[i]; if (!s?.yours) return Infinity; if (this.now?.i !== i) return this.last?.i === i ? this.last.won ?? s.length - 4.5 : s.length - 4.5; return this.game.number === i + 1 ? this.game.right : Infinity; },
  /** What everybody does at second `t` of step `i`. */
  acted(i, t) {
    const step = this.plan.steps[i], o = this.set.position, won = this.won(i), all = acts[step.act](t, { at: this.at(i), length: step.length, child: [EYE[0] - o.x, EYE[1] - o.y, EYE[2] - o.z], push: this.push, cheer: this.cheer, won });
    if (step.act === 'nap') all.crowd = { squirrel0: asker(t, this.yours(i) - 1.7, { jaw: 0.5 * during(t, this.yours(i) + 0.2, this.yours(i) + 1.6, 0.1) * (0.5 + 0.5 * Math.sin(t * 15)), glad: 0.8 * during(t, won + 0.3, won + 2, 0.3) }) };
    // The one who was the right answer is glad of it.
    const who = { fast: 'hare', slow: 'tort', finish: 'tort' }[step.act], joy = who ? during(t, won + 0.35, won + 2.1, 0.28) : 0; if (joy > 0) { const p = all[who] = over(all[who], { smile: 1, jaw: 0.45, eyes: { lid: 1, happy: 1, soft: 0.4 } }, joy), q = Math.sin((t - won - 0.35) * 8) * joy; if (who === 'hare') { p.earL = [p.earL[0] - 0.2 * joy, p.earL[1] + 0.22 * Math.abs(q), p.earL[2]]; p.earR = [p.earR[0] - 0.2 * joy, p.earR[1] + 0.22 * Math.abs(q), p.earR[2]]; p.y += 0.07 * Math.abs(q); } else p.neck = [p.neck[0], p.neck[1] + 0.35 * joy + 0.25 * q]; }
    return all;
  },
  /** How far the child's cheering carries the tortoise in steps 6 and 7, and how glad the public is of it. */
  cheers(act) { this.push = this.cheer = 0; const going = act === 'steady' || act === 'finish'; for (const name of ['tort', 'path']) this.touch.of(name, (n, q) => { if (going) this.push += 0.12 * smooth(q / 0.8) * (1 - smooth((q - 1.0) / 2.4)); this.cheer = Math.max(this.cheer, hold(q, 0.12, 1.1, 0.5)); }); this.push = Math.min(0.3, this.push); return going; },
  /** All three at once: poses are mixed as numbers, what flies and falls belongs to its own step. */
  three(i, t) { const now = this.acted(i, t), b = t < FLOW ? this.origin(i) : null; if (!b) return now; const old = this.acted(b.i, b.t + t), k = smooth(t / FLOW), two = (n) => blend(old[n], now[n], k); const crowd = {}; for (const n of Object.keys(CROWD)) { const a = old.crowd?.[n], b2 = now.crowd?.[n]; if (a && b2 && Math.hypot(a.x - b2.x, a.z - b2.z) < 1) crowd[n] = blend(a, b2, k); else if (b2 ?? a) crowd[n] = b2 ?? a; } return { ...now, crowd, hare: two('hare'), tort: two('tort'), snail: Math.abs(old.snail.x - now.snail.x) > 1.2 ? now.snail : two('snail'), raked: mix(old.raked ?? 0, now.raked ?? 0, k), petal: mix(old.petal ?? 0, now.petal ?? 0, k) }; },

  tick(time, delta) {
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t = stepSeconds(), sec = Math.max(0, delta ?? 16) / 1000, clock = this.starts[i] + t, scene = this.el.sceneEl.object3D, { set, place, touch } = this, { renderer } = this.el.sceneEl;
    if (this.now && this.now.i !== i) { this.last = this.now; touch.fresh(); } this.now = { i, t }; this.lang = this.spoken(); this.game.see(i + 1, this.plan.steps[i], t, this.lang); this.now.won = this.game.right; const going = this.cheers(this.plan.steps[i].act); this.light.tick();
    const soft = !!renderer?.xr?.isPresenting || this.asIfWorn; this.game.asIfWorn = this.asIfWorn; if (!soft) this.soft = false; set.position.set(...(this.look ?? (soft ? this.resting(i) : null) ?? this.flow(i, t, (n, at) => this.seat(n, at)))); set.updateMatrixWorld();
    // The three, now and a moment ago (so that ears are left behind).
    const all = this.three(i, t), was = this.three(i, Math.max(0, t - 0.1)), { hare: h, tort: k, snail: s } = all, o = set.position, to = (p) => this.v.set(p[0] + o.x, p[1] + o.y, p[2] + o.z), fwd = Math.hypot(h.x - was.hare.x, h.z - was.hare.z) / 0.1, up = (h.y + h.hip - was.hare.y - was.hare.hip) / 0.1;
    hareAnswers(h, touch); tortAnswers(k, touch, going); snailAnswers(s, touch); for (const n of Object.keys(CROWD)) answers(n, all.crowd?.[n], touch, { hold }); touch.tick(Math.min(sec, 0.1));
    this.hare.show(h, { lid: h.sleep > 0.4 ? 0 : blinks(clock, 1), clock, lag: [h.run * 0.03 * Math.min(4, fwd) + 0.12 * up, 0.12 * up], spot: to(h.look) }); this.tort.show(k, { lid: blinks(clock, 2), clock, spot: to(k.look) }); this.snail.show(s, { lid: blinks(clock, 3), clock, spot: to(s.look) }); this.friends.show(all.crowd, { clock, lid: (n) => blinks(clock, 4 + Object.keys(CROWD).indexOf(n)), spot: to, warm: (n) => touch.warm(n), near: soft ? 0.5 : 1 });
    // Who stands far outside the picture need not be drawn.
    for (const [who, p] of [[this.hare, h], [this.tort, k], [this.snail, s]]) who.space.visible = Math.abs(p.x + o.x) < 1.35 * Math.max(0.3, 0.22 - p.z - o.z) + 0.9;
    this.pace = fwd / 2.5; this.hare.u.ruffle.value = 0.12 + Math.min(0.5, fwd * 0.12); this.hare.u.warm.value = 0.5 * touch.warm('hare'); this.tort.skin.warm.value = this.tort.horn.warm.value = 0.5 * touch.warm('tort'); this.snail.skin.warm.value = 0.6 * touch.warm('snail'); { const d = Math.hypot(h.x + o.x, h.z + o.z - 0.22); this.hare.body.near(soft ? 0.4 : d < 2.5 ? 1 : d < 3.2 ? 0.8 : 0.6); } place.green.thin(soft ? (i < 6 ? 0.56 : i < 8 ? 0.42 : 0.3) : 1); place.things.near(-o.x);
    this.things(all, i, t, clock); this.air(all, t, clock);
    const [a, b] = HOUR[this.plan.steps[i].act]; place.show(clock, this.day ?? mix(a, b, clamp01(t / this.plan.steps[i].length)), { sun: document.querySelector('#sun')?.getObject3D('light'), fill: document.querySelector('#sun-sky')?.getObject3D('light'), rim: this.light.rim, scene, renderer, seconds: sec, lit: () => scene.traverse((q) => { if (q.isLight) q.layers.enable(DRAWN); }) }); this.write(i, t, clock); this.turn(i, t, sec); this.feast(all, i, t, clock);
  },
  /** The question, the cards, the flower that flies. */
  turn(i, t, sec) {
    const { set, game } = this, { act } = this.plan.steps[i], worn = this.soft, at = { x: worn ? -0.8 : act === 'moral' ? -0.52 : act === 'finish' ? -1.17 : -1.06, y: worn || act !== 'moral' ? 1.86 : 2.0, z: -1.5, size: worn ? 0.98 : 0.86, right: worn ? 9 : act === 'finish' ? -0.71 : act === 'moral' ? 0.055 : 9 }, who = { fast: this.tort, slow: this.hare, moral: this.tort }[act], h = this.u; let from = null;
    if (who) who.spot('head', h).add(set.position); else if (act === 'nap') h.copy(this.friends.all.squirrel0.head).add(set.position); else if (act === 'finish') h.copy(this.friends.all.mynah.head).add(set.position); if (who || act === 'nap' || act === 'finish') from = { x: at.x + ((h.x / Math.max(0.4, 0.22 - h.z)) * (0.22 - at.z) - at.x) / at.size, y: at.y, z: at.z };
    game.show(t, sec, { from, at, set: set.position, flower: ASK.indexOf(act), home: act === 'finish' || act === 'moral' });
  },
  /** The garland round his neck, the flowers of the child, the one the hare gives, petals. */
  feast(all, i, t, clock) {
    const { party, touch, game, set, u, v } = this, { act } = this.plan.steps[i], own = ASK.indexOf(act), before = ASK.filter((a) => this.plan.steps.findIndex((s) => s.act === a) < i).length, won = this.won(i), fly = game.flying; party.near(-set.position.x, this.soft);
    const a = this.tort.spot('neck1', u, 0, 0.0, 0.0).clone(), b = this.tort.spot('neck3', u).clone(); this.beak ??= new THREE.Vector3(); if (all.beak) this.beak.fromArray(all.beak); party.crown(all.ring ?? 0, this.beak, a, b, 0.1 * Math.sin(clock * 1.3), i > 4);
    // The flower he brings: it falls from the garland, lies on the path, is in his paw, and then in the garland of the winner.
    let gift = null; if (all.gift) { const { k, to, fall = 9 } = all.gift, lie = v.set(mix(5.66, 5.06, smooth((clamp01(fall / 1.1) - 0.62) / 0.38)), mix(1.75, land(5.06, -2.86) + 0.035, clamp01(fall / 1.1) ** 1.6), -2.86).clone(), hand = this.hare.spot('pawR', u, 0, -0.02, 0.05).clone(); hand.y += 0.05; hand.z += 0.05; const neck = a.clone().lerp(b, 0.42); neck.x += 0.03; neck.y -= 0.07; neck.z += 0.17; gift = { at: lie.lerp(hand, k).lerp(neck, to), size: 0.19 * clamp01(fall * 4), tip: mix(-1.25 * clamp01(fall), 0, k), turn: (1 - k) * Math.min(1, fall) * 2 }; }
    if (fly) { v.fromArray(fly.at).sub(set.position); party.spots[fly.n].copy(v); }
    party.hung(clock, (n) => (n === own ? (fly?.n === n ? 0 : game.has(n, own, t, won)) : n < before ? 1 : 0), (n) => { let w = 0; touch.of(`bloom${n}`, (kind, q) => { w += (kind ? 0.9 : 0.55) * swing(q, kind ? 2.2 : 1.5, 1.2); }); return w; }, gift, act === 'moral' ? after(t, won + 1.7, 1) : 0); if (fly) { party.put(fly.n, v, fly.size, fly.turn); party.flowers.instanceMatrix.needsUpdate = true; } const [st, long] = all.shower ?? [-1, 0]; party.shower(st, long, 5.7, -2.7, clock);
  },

  /** Ribbon, bed, flowers, butterflies, the brook. */
  things(all, i, t, clock) {
    const { place, touch } = this, { ribbon, bed, tall } = place.things; let shake = 0, open = 0; touch.of('ribbon', (n, q) => { if (n) open = Math.max(open, hold(q, 0.22, 0.75, 0.45)); else shake = Math.max(shake, hold(q, 0.08, 0.7, 0.8)); }); ribbon.show(all.drawn ?? (i < 3 ? 0 : 1), i < 3 ? -1 : all.gone ?? 60, clock, shake, open); bed.show(all.raked ?? 0, all.stir ?? 0, clock);
    tall.show(clock, (n) => { let a = 0, b = 0; touch.of(`flower${n}`, (kind, q) => { if (kind) b += 0.5 * hold(q, 0.16, 0.5, 0.9) + 0.12 * swing(q, 2, 1.4); else a += 0.42 * swing(q, 1.6, 1.3); }); return [a, b]; });
    // Butterflies go from flower to flower; touched, they fly up in a round (and can be touched again where they sat).
    for (let n = 0; n < 5; n += 1) {
      const home = HOMES[n], k = clock / (7.5 + n) + n * 0.37, leg = Math.floor(k), f = k - leg, pick = (m) => tall.heads[home[m % home.length]], a = pick(leg), b = pick(leg + 1), go = smooth((f - 0.45) / 0.5), sits = f < 0.45 || f > 0.96;
      let x = mix(a.x, b.x, go), y = mix(a.y, b.y, go) + 0.035 + 0.26 * Math.sin(Math.PI * go) + (sits ? 0 : 0.03 * Math.sin(clock * 9 + n)), z = mix(a.z, b.z, go) + 0.05 + 0.25 * Math.sin(Math.PI * go), open = sits ? 0.5 + 0.42 * Math.sin(clock * 1.7 + n) : 0.35 + 0.95 * Math.sin(clock * 21 + n * 2), yaw = 0.5 * Math.sin(clock * 0.4 + n * 2) + (sits ? 0 : 0.5 * Math.sin(Math.PI * go) * Math.sign(b.x - a.x || 1)); (this.sat[n] ??= new THREE.Vector3()).set(x, y + 0.04, z + 0.1);
      touch.of(`fly${n}`, (kind, q) => { const e = hold(q, 0.3, 1.9, 1.1); y += 0.5 * e; x += 0.24 * Math.sin(q * 5) * e * (kind ? -1 : 1); z += 0.2 * Math.cos(q * 5) * e; open = mix(open, 0.35 + 0.95 * Math.sin(clock * 24), Math.min(1, e * 3)); yaw += q * 5 * e; }); place.fly.put(n, [x, y, z, yaw, 0.72, open, -0.35]);
    } place.fly.done();
    DROPS.value.forEach((d) => d.set(0, 0, -99, 0)); touch.of('brook', (n, q) => { for (let m = 0; m < 3; m += 1) if (q > m * 0.22) DROPS.value[m + n * 3].set(BRIDGE.x + 0.15 * (m - 1), -1.75 + 0.2 * m, (clock % 1000) - (q - m * 0.22), 1.2); });
    // The petal over his nose goes up and down with his breath.
    const p = this.petal, k = all.petal ?? 0; p.visible = k > 0.01 && all.hare.sleep > 0.3; if (p.visible) { const u = set0(this.hare.nose, this.hare.space, this.u), b = 0.5 + 0.5 * Math.sin(t * 1.75 - 1.9); let puff = 0; touch.of('hare', (n, q) => { if (!n) puff += 0.13 * hold(q, 0.35, 0.9, 1.4); }); p.position.set(u.x - 0.02 - 0.7 * puff + 0.02 * Math.sin(clock * 0.9), u.y + mix(0.9, 0.055 + 0.09 * b + puff, smooth(k)), u.z + 0.05); p.rotation.set(0.4 + 0.5 * Math.sin(clock * 1.3), clock * 0.7, 0.4 * Math.sin(clock * 1.75)); p.scale.setScalar(0.1); }
  },
  /** Dust that feet throw up, prints in the sand, the dark under feet, what flies when something is touched. */
  air(all, t, clock) {
    const { place, print, touch } = this, { soft, under } = place, dust = this.dustHue.set('#f6e8cc'), { heads } = place.things.tall; if (place.now?.sun) dust.lerp(place.now.sun, 0.25); soft.begin(); print.begin(); under.begin();
    for (const r of all.dust ?? []) for (const [x, z, at, much] of r.dust()) { const q = t - at; if (q < 0 || q > 1.5) continue; for (let n = 0; n < 6; n += 1) { const a = some(n, at * 7), l = q / (1 + 0.5 * a), w = 0.18 + 0.62 * Math.sqrt(l) * (0.6 + 0.6 * some(n, 3)); if (l < 1) soft.add(x - r.way * (0.12 + 0.5 * a * Math.sqrt(q)) + 0.05 * (some(n, 9) - 0.5), land(x, z) + 0.04 + (0.12 + 0.3 * some(n, 5)) * Math.sqrt(l), z + 0.12 * (some(n, 6) - 0.5) + 0.04, w, w * 0.8, dust, 0.95 * mix(0.7, 1, much) * (1 - l) ** 1.15, a * 6); } }
    for (const r of all.prints ?? []) for (const [x, z, at, side] of r.prints()) { const q = t - at; if (q < 0 || Math.abs(x - BRIDGE.x) < BRIDGE.half + 0.1) continue; print.add(x, land(x, z) + 0.006, z, 0.17, 0.19, '#3d2712', 0.8 * smooth(q / 0.1), -Math.PI / 2 + 0.12 * side); if (q < 0.9) for (let n = 0; n < 3; n += 1) { const l = q / 0.9; soft.add(x + 0.09 * (n - 1) * (1 + l), land(x, z) + 0.02 + 0.05 * l, z + 0.06, 0.09 + 0.16 * l, 0.06 + 0.1 * l, dust, 0.4 * (1 - l), n); } }
    const spot = (who, name, y0, wide, long) => { const p = who.spot(name, this.u), g = land(p.x, p.z), high = Math.max(0, p.y - y0 - g); if (Math.abs(p.x - BRIDGE.x) > BRIDGE.half + 0.1) under.add(p.x, g + 0.009, p.z, wide * (1 + high), long * (1 + high), '#1c1206', 0.62 * clamp01(1 - high / 0.35), 0); };
    if (all.hare.sleep < 0.5) for (const n of ['footL', 'footR']) spot(this.hare, n, 0.075, 0.26, 0.17); for (const n of ['handL', 'handR', 'footL', 'footR']) spot(this.tort, n, 0.058, 0.26, 0.19); for (const p of Object.values(all.crowd ?? {})) if (p && p.y - land(p.x, p.z) < 0.05) under.add(p.x, land(p.x, p.z) + 0.009, p.z, 0.42 * (1 + p.hop), 0.3 * (1 + p.hop), '#1c1206', 0.5 * clamp01(1 - p.hop / 0.4), 0); else if (p && p.z < -4.3 && p.x > 5) under.add(p.x, p.y + 0.012, p.z + 0.02, 0.36, 0.26, '#1c1206', 0.6 * clamp01(1 - p.hop / 0.3), 0);
    // It is a long way for a tortoise: a drop flies off his brow now and then.
    if (all.brow) { const [q0, from, to = 99] = all.brow, h = this.tort.spot('head', this.v, 0, 0.09, 0.02); for (let n = 0; n < 9; n += 1) { const q = q0 - from - n * 1.7; if (q < 0 || q > 0.8 || q0 > to) continue; for (const e of [-1, 1]) soft.add(h.x - 0.05 - 0.14 * q + 0.03 * e, h.y + 0.02 + 0.34 * q - 0.75 * q * q, h.z + 0.09 * e, 0.042, 0.055, '#d8f0ff', 0.95 * smooth(q / 0.1) * (1 - smooth((q - 0.5) / 0.3)), 0.4 * e); } } { const { x, z } = all.tort; if (Math.abs(x - BRIDGE.x) > 1) under.add(x, land(x, z) + 0.008, z, 1.05, 0.66, '#1c1206', 0.4, 0); } if (all.hare.run < 0.5 && all.hare.sleep < 0.5) under.add(all.hare.x, land(all.hare.x, all.hare.z) + 0.008, all.hare.z, 0.5, 0.36, '#1c1206', 0.36, 0); for (const [x, z] of POSTS) under.add(x + 0.03, land(x, z) + 0.009, z, 0.2, 0.14, '#1c1206', 0.45, 0); under.end(); print.end();
    FLOWERS.forEach((f, n) => { const p = heads[n], w = touch.warm(`flower${n}`); if (w > 0.02) soft.add(p.x, p.y, p.z - 0.05, f[2] * 0.9, f[2] * 0.9, '#ffe7a0', 0.55 * w, 0); touch.of(`flower${n}`, (kind, q) => { for (let m = 0; m < 9; m += 1) { const l = q / (1 + 0.6 * some(m, 2)), a = m * 2.4; if (l < 1) soft.add(p.x + Math.cos(a) * 0.26 * Math.sqrt(l), p.y + 0.05 + 0.2 * Math.sqrt(l) - 0.3 * l * l, p.z + 0.1, 0.03, 0.03, kind ? '#e8f6ff' : '#ffd23c', 0.95 * (1 - l), 0); } }); }); soft.end();
    TREAD.value.forEach((v, n) => { const p = n < 2 ? this.hare.spot(n ? 'footR' : 'footL', this.u) : this.tort.spot(['handL', 'handR', 'footL', 'footR'][n - 2], this.u), g = land(p.x, p.z); v.set(p.x, g, p.z, clamp01(1 - Math.max(0, p.y - g - 0.08) / 0.14)); });
  },

  /** All that answers a touch. */
  touchable() {
    const touch = this.touch = new Touch(this.el), { place } = this, thing = (name, r, where) => touch.add(name, r, (out) => { where(out); out.add(this.set.position); return Math.abs(out.x) < 1.35 * (0.6 - out.z) && out.z < -0.5; });
    thing('hare', 0.36, (out) => { this.hare.spot('chest', out).y += 0.06; const t = this.touch.things.get('hare'), way = Math.sin(this.hare.body.group.rotation.y), v = this.pace ?? 0; t.r = 0.36 + 0.24 * Math.min(1, v); out.x += 0.3 * way * Math.min(1, v); }); /* larger while he runs: a small hand is late */
    thing('tort', 0.4, (out) => { this.tort.spot('body', out).add(this.u.set(0.16 * Math.sin(this.tort.body.group.rotation.y), 0.12, 0.1)); }); thing('path', 0.3, (out) => { const a = this.plan.steps[this.now?.i ?? 0].act; if (a !== 'steady' && a !== 'finish') { out.set(0, 0, 9); return; } this.tort.spot('body', out).add(this.u.set(1.05, 0, 0.1)); });
    for (const n of Object.keys(CROWD)) thing(n, 0.24, (out) => { const f = this.friends.all[n]; if (f.space.visible) { out.copy(f.head); out.y -= 0.05; } else out.set(0, 0, 9); }); HUNG.forEach((p, n) => thing(`bloom${n}`, 0.15, (out) => { if (this.party.log.visible) out.copy(this.party.spots[n]); else out.set(0, 0, 9); }));
    thing('snail', 0.28, (out) => { this.snail.spot('neck', out).y += 0.12; });
    FLOWERS.forEach((f, n) => thing(`flower${n}`, 0.17, (out) => out.copy(place.things.tall.heads[n]))); for (let n = 0; n < 5; n += 1) thing(`fly${n}`, 0.16, (out) => { if (this.sat[n]) out.copy(this.sat[n]); });
    thing('brook', 0.42, (out) => out.set(BRIDGE.x + 0.05, WATER, -1.75)); thing('ribbon', 0.26, (out) => { if ((this.now?.i ?? 0) < 3) out.set(START + 0.16, G + 0.42, -3.06); else out.set(POSTS[0][0], G + 0.36, POSTS[0][1]); });
  },

  /** In a headset the land stands still within a step, and goes to its next place while it is dark between two steps (`view-fade`, the app's own blink). */
  resting(i) {
    const to = SOFT[this.plan.steps[i].act]; if (!this.rest || !this.soft) { this.rest = to; this.soft = true; return to; } if (this.rest === to || this.dark === to) return this.rest;
    const fade = document.querySelector('[view-fade]')?.components?.['view-fade']; if (!fade) { this.rest = to; return to; } this.dark = to; fade.to(1).then(() => { if (this.gone) return null; this.rest = this.dark ?? to; this.dark = null; return fade.to(0); }); return this.rest;
  },
  /** Where the set is: how much it has come to the side, up and near. */
  seat(i, t) {
    const { act, length } = this.plan.steps[i], a = this.at(i);
    if (act === 'hello') return track(t, [[0, [-C, 0.4, 1.26]], [a.hare - 0.5, [-C, 0.44, 1.44]]]);
    if (act === 'fast') return track(t, [[0, [-C, 0.44, 1.44]], [a.run - 0.3, [-C, 0.32, 1.18]], [a.laugh - 0.3, [-C, 0.32, 1.18]], [a.slow, [-C - 0.2, 0.44, 1.44]], [this.yours(i) - 0.4, [-C - 0.2, 0.44, 1.44]], [this.yours(i) + 0.8, [-C - 0.78, 0.42, 1.06]]]);
    if (act === 'slow') { const [b0, b1, b2] = a.beats, foot = [-C + 0.54, 0.58, 1.87]; return track(t, [[0, [-C - 0.1, 0.44, 1.44]], [b0 - 0.1, [-C + 0.56, 0.55, 1.78]], [b1, foot], [b2 + 0.25, foot], [a.race - 0.4, [-C - 0.34, 0.45, 1.46]], [a.raceEnd + 1.6, [-C - 0.4, 0.45, 1.46]], [13.6, [3.62, 0.45, 1.4]]]); }
    if (act === 'go') return track(t, [[0, [3.45, 0.45, 1.46]], [a.flaps[0] + 0.3, [3.38, 0.45, 1.56]], [a.go + 0.05, [3.33, 0.45, 1.56]], [a.go + 1.0, [2.5, 0.38, 1.36]], [a.go + 2.0, [1.82, 0.3, 1.02]], [9.5, [1.74, 0.3, 1.0]]]);
    if (act === 'nap') return track(t, [[0, [1.74, 0.3, 1.0]], [a.far - 0.35, [1.74, 0.3, 1.0]], [a.nap - 0.35, [-0.8, 0.36, 1.6]], [a.nap + 0.4, [-0.8, 0.28, 1.6]], [a.lay, [-0.74, 0.06, 2.6]], [a.asleep + 0.9, [-0.62, 0.14, 3.26]], [this.yours(i) - 1.5, [-0.62, 0.16, 3.3]], [this.yours(i), [-0.98, 0.08, 3.02]]]);
    if (act === 'steady') { const P = a.past, w = steadily(a, length); return [-w.x(t) + track(t, [[0, -1.4], [P - 0.6, -0.3], [P + 2, -0.2], [length, 0.12]]), 0.24, 1.04]; }
    if (act === 'finish') { const T = a.reach, back = [-5.98, 0.34, 1.12], Y = this.yours(i); /* the sleeper is whole in the picture or not at all */ return track(t, [[0, [-4.26, 0.24, 1.04]], [T - 0.75, [-5.46, 0.47, 1.58]], [T + 0.22, [-5.52, 0.47, 1.58]], [T + 0.95, back], [Y - 0.3, back], [Y + 0.8, [-6.15, 0.32, 0.98]], [length - 2.3, [-6.15, 0.32, 0.98]], [length - 0.1, [-0.85, -0.18, 2.3]]]); }
    if (act === 'late') { const { w } = racing(a), go = after(t, w.from - 0.1, 0.8), x = w.x(t), end = after(t, a.late - 0.7, 1.1); return [mix(-0.85, -x - mix(0.35, 0.5, end), go), mix(-0.18, 0.34, go), mix(mix(2.3, 1.4, go), 1.12, end)]; }
    if (act === 'winner') return track(t, [[0, [-5.54, 0.34, 1.12]], [a.won, [-5.66, 0.38, 1.24]], [a.cheer - 0.3, [-5.6, 0.38, 1.24]], [a.cheer + 0.5, [-5.28, 0.3, 1.12]], [a.cheer + 1.8, [-5.2, 0.3, 1.12]], [a.cheer + 3, [-4.86, 0.35, 1.2]]]);
    return track(t, [[0, [-4.84, 0.32, 1.18]], [1.6, [-4.68, 0.28, 1.16]], [8.2, [-3.96, 0.27, 1.08]], [this.yours(i) + 0.8, [-4.7, 0.32, 1.0]]]);
  },
  /** How much sunlit mist is needed behind the word: more where the crown of the old tree hangs there. */
  leafy(i, t) { const of = (n) => ({ steady: 1, finish: 0.95, late: 0.95, winner: 0.6, moral: 0.6 }[this.plan.steps[n].act] ?? 0.35); return this.flow(i, t, of); },
  /** The word in the sky: it comes on the word that is said, and stays; what the last step left goes up and away. */
  write(i, t, clock) { const { words } = this, where = this.soft ? WORN : WORD; words.begin(clock, this.leafy(i, t)); const b = t < 0.6 ? this.origin(i) : null; if (b) words.say(b.i, this.at(b.i).word, b.t + t, Math.max(after(t, 0, 0.5), after(b.t + t, this.yours(b.i) - 0.35, 0.4)), where, clock); words.say(i, Math.max(0.1, this.at(i).word), t, after(t, this.yours(i) - 0.35, 0.4), where, clock); },
});
