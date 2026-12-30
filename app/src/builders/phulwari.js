/**
 * "तितली रानी, बड़ी सयानी": a flower garden in the early morning, seen from the
 * height of a flower, and in it a living butterfly. The song is sung; every act goes
 * by the second its word is sung (the plan comes from tools/build/kavitatitli.js,
 * the seconds from tools/build/titli-times.json and from the clips themselves).
 *
 * Titli Rani: her wings are in phulwari-wings.js, her body and face in
 * phulwari-titli.js, how she flies and what she does in phulwari-flight.js and
 * phulwari-acts.js. The bee and the snail are in phulwari-friends.js, what they do in
 * phulwari-play.js; the game with the cards is phulwari-khel.js; the buds on the twig and
 * the dozen friends of the last step are in phulwari-swarm.js. What
 * grows is in phulwari-plants.js, the far soft picture, light, dust and dew in
 * phulwari-air.js, the two children in phulwari-kids.js, the words in
 * phulwari-word.js. Small sums and the shared light: phulwari-stuff.js.
 *
 * FLOW. It is one piece, like a small film. Everything is a sum of the second of the
 * step, and in the first second of a step it is mixed out of the last step going on.
 * So nothing jumps, a pause holds all still, and Back, Next and a photograph always
 * show the same.
 *
 * NEAR. The child never moves: she comes near when there is something to see, and
 * goes back when it is over.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { feel, settle, trail } from './jadu-folk.js';
import { letGo, studioLight } from './finish-kit.js';
import { letPeopleGo } from './manghar-skin.js';
import { getReady } from './get-ready.js';
import { Air } from './phulwari-air.js';
import { Garden, cornerLeaf } from './phulwari-plants.js';
import { Near, picture } from './phulwari-meadow.js';
import { Flight, GIVE, HAND, HIS_HAND, SEAT, cleverTimes } from './phulwari-flight.js';
import { BY, byeTimes, nectarTimes, flowerTimes, twigDip } from './phulwari-acts.js';
import { Friends } from './phulwari-play.js';
import { ASKS, PhulKhel } from './phulwari-khel.js';
import { BUDS, Blossoms, MANY, Plume, Swarm } from './phulwari-swarm.js';
import { Kids } from './phulwari-kids.js';
import { JEWEL_COUNT, Titli, jewelSize } from './phulwari-titli.js';
import { Touch, hold, swing } from './phulwari-touch.js';
import { Words } from './phulwari-word.js';
import { SUN, U, after, blend, clamp01, mix, numbers, smooth, some, track, way } from './phulwari-stuff.js';

/** How long a new step is mixed out of the last one. */
const FLOW = 1.0;
/** Where the child's eyes are. */
const EYE = new THREE.Vector3(0, 1.26, 0.22);
/** The palm under her feet when she sits at a place. */
const under = ([x, y, z]) => [x, y - 0.1, z + 0.06];
/** Where the hibiscus is drawn to when it comes near us with her; and the two flowers the children draw to their own noses. */
const BRING = [-0.08, 0.35, 0.66], DRAW = { gold: [0.16, 0.13, -0.34], second: [-0.42, -0.01, -0.4] };
/** The free air she comes to when one points at it: six wide places behind everything (across, up). */
const AIR = [-1.75, 0, 1.75].flatMap((x) => [[x, 1.75], [x, 3.3]]);

AFRAME.registerComponent('phulwari', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; });
    const root = new THREE.Group(), far = new THREE.Group(), set = new THREE.Group(); root.add(far, set); Object.assign(this, { root, set });
    this.light = studioLight(root, { color: '#ffdf9e', strong: 2.6, from: [SUN.x * 8, SUN.y * 8 + 1, SUN.z * 8 - 2], to: [0, 1.2, -2.6] });
    // The colours that fall through her wings on the two faces: a light of its own with a picture before it, cells of blue and orange between dark veins. It is always there and mostly dark.
    this.pane = numbers(128, 64, (u, v) => { const a = u * 13 + 0.7 * Math.sin(v * 9), b = v * 6 + 0.6 * Math.sin(u * 17), i = Math.floor(a), j = Math.floor(b), x = Math.abs(a - i - 0.5) * 2, y = Math.abs(b - j - 0.5) * 2, k = (1 - smooth((Math.max(x, y) - 0.15) / 0.8)), warm = some(i * 7 + j * 13, 97) < 0.55; return warm ? [k, 0.42 * k, 0.06 * k, 1] : /* a breath of blue: more of it makes warm skin grey */ [0.1 * k, 0.2 * k, 0.4 * k, 1]; }); this.colours = new THREE.SpotLight('#ffffff', 0, 0, 0.78, 0.5, 0); this.colours.map = this.pane; this.colours.position.set(0, 2.1, 0.6); this.colours.target.position.set(0, 1.45, -3.5); set.add(this.colours, this.colours.target);
    this.world = { clock: (i, t) => this.starts[i] + t, origin: (i) => this.origin(i), lang: 'en', set, eye: [0, 1.26, 0.22], hands: [under(HIS_HAND), under(HAND)], titli: (i, t) => { const [x, y, z] = this.flight.raw(i, t).at; return [x, y + 0.1, z]; }, bring: (i, t) => this.brings(this.plan.steps[i], t), face: (w) => this.kids.eyesOf(w), flower: (n) => this.garden.heads[n].at, head: (n) => this.garden.heads[n].g.position.toArray(), called: (i) => (this.asked?.i === i ? this.asked.at : cleverTimes(this.plan.steps[i], 0).itself), feather: (t) => this.sinks(t).p, palm: (t) => this.palmAt(t), sight: null };
    this.air = new Air(far, set); this.sheet = picture('phulwari_sheet.webp', true); this.garden = new Garden(set, this.air.dew, this.sheet); this.near = new Near(root, this.garden.skin, cornerLeaf); this.titli = new Titli(set); this.flight = new Flight(this.plan, this.world); this.kids = new Kids(set); this.words = new Words(root, this.plan.steps); if (this.plan.verse) this.words.verses(this.plan.verse); this.friends = new Friends(set, this.world); this.buds = new Blossoms(this.garden.hang, this.garden.skin); this.swarm = new Swarm(set); this.plume = new Plume(set); this.game = new PhulKhel({ el: this.el, root }); this.lure = { p: [0, 1.6, -2.2], k: 0, v: [0, 0, 0], yaw: 0 }; this.v = new THREE.Vector3(); this.el.setObject3D('play', root); this.touchable();
  },
  /** The heavy first pictures are made in the dark, before the step begins (get-ready.js). */
  getReady(how) { return getReady(this, how, () => [this.sheet, this.air.map, this.garden.meadow.map].every((m) => m.userData.ready) && this.game.ready && this.words.all.every((w) => !w || (w.a.userData.drawn && w.b.userData.drawn))); },
  remove() {
    this.gone = true; this.touch.remove(); this.game.remove(); this.friends.remove(); this.swarm.remove(); this.kids.remove(); this.titli.remove(); this.air.remove(); this.garden.remove(); this.light.remove(); this.pane.dispose(); this.colours.dispose();
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m?.map?.dispose?.(); m?.dispose?.(); } }); letPeopleGo(); letGo(); this.el.removeObject3D('play');
  },
  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0; },

  tick(time, delta) {
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t = stepSeconds(), sec = Math.max(0, delta ?? 16) / 1000, clock = this.starts[i] + t, { set, kids, world, titli, air } = this;
    // Where the lesson was when this step began: the new step grows out of that, also after Back and Next.
    if (this.now && this.now.i !== i) { this.last = this.now; this.touch.fresh(); } world.lang = this.spoken(); const step = this.plan.steps[i], { game } = this; if (this.now && (this.now.i !== i || t < this.now.t - 0.4) && this.asked?.i === i) this.asked = null; game.see(i + 1, step, t, world.lang); this.now = { i, t, won: game.right }; world.sight = game.sight; world.won = game.playing ? { i, at: game.right } : null; this.light.tick(); U.beat.value = clock;
    const [near, aside, down] = this.view(i, t); set.position.set(aside, down, near); set.updateMatrixWorld();
    this.touch.tick(sec); this.calls(step, i, t, sec); const s = this.flight.now(i, t); this.flight.answer(s, this.touch, clock); if (game.playing) this.flight.played(s, t - game.right, t - game.wrong, clock); this.flight.lead(s, this.lure, clock); this.she = s; titli.show(s, clock); this.shine(s, clock); air.show(clock, mix(0.45, 1, s.sunny)); air.dew.begin(); this.draws(i, t); this.garden.show(clock, this.nods(s, clock), this.touch); this.touched(clock); this.gold(i, t, s, clock); this.friends.show(this.plan, i, t, clock, this.touch); this.opens(i, t, clock); const bye = step.act === 'bye' ? byeTimes(step, this.sec(step.at.bye)) : null; this.swarm.show(bye, t, clock, this.touch); this.shade(s); this.crown(i, t, s, clock); this.great(clock); { const o = set.position; air.breath(0.44 - o.x, 2.3 - o.y, -2.5 - o.z, 2.6, 1.6 * (s.through ?? 0), clock); } air.dew.end(); air.end();
    const spot = (who) => { const b = who.group.position, p = who.hips.position; return { x: b.x + p.x, y: b.y + p.y, z: b.z + p.z, turn: who.group.rotation.y + who.body.rotation.y + who.head.rotation.y * 0.7 }; };
    kids.back = 0.13; kids.act(this.plan, i, Math.max(0, t - 0.13), world); kids.back = 0; const was = kids.both.map(spot); kids.act(this.plan, i, t, world);
    kids.both.forEach((who, n) => { const now = spot(who), a = was[n], turn = Math.atan2(Math.sin(a.turn - now.turn), Math.cos(a.turn - now.turn)); trail(who, { x: a.x - now.x, y: a.y - now.y, z: a.z - now.z, turn }, clock); settle(who); feel(who, sec, clock); who.skinOf.sync(); });
    this.write(i, t, clock); const lens = this.el.sceneEl.renderer?.xr?.isPresenting; game.show(t, sec, { at: { x: 0, y: lens ? 2.14 : 2.17, z: -2.0, size: lens ? 0.74 : 0.8 }, off: set.position });
  },

  /** All that answers a touch: every flower, she herself, the two children, the bee, the snail, three large drops of dew and the spider's thread; in step 3 the girl's open hand, in step 8 the free air, in step 9 the buds and every one of the friends. */
  touchable() {
    const touch = this.world.touch = this.touch = new Touch(this.el), { set, garden, air, kids } = this, home = air.dew.home, at = (out, x, y, z) => out.set(x, y, z).add(set.position);
    for (const [name, h] of Object.entries(garden.heads)) touch.add(name, Math.max(0.2, h.r * 0.95), (out) => at(out, h.g.position.x, h.g.position.y, h.g.position.z));
    garden.big.forEach((i, q) => touch.add(`drop${q}`, 0.1, (out) => /* a little nearer than it is: what lies behind it must not take the touch */ at(out, home[i * 4], home[i * 4 + 1], home[i * 4 + 2]).lerp(EYE, 0.35))); touch.add('thread', 0.34, (out) => at(out, 2.4, 2.64, -2.2)); touch.add('great', 0.1, (out) => { this.near.spot(out); return true; });
    ['boy', 'girl'].forEach((name, w) => touch.add(name, 0.52, (out) => { const p = kids.eyesOf(w); return at(out, p[0], p[1] - 0.12, p[2] - 0.35); }));
    const act = () => this.plan.steps[this.now?.i ?? 0].act; touch.add('bee', 0.21, (out) => { const b = this.friends.b; return b ? at(out, b.at[0], b.at[1], b.at[2]) : false; }); touch.add('snail', 0.24, (out) => { const q = this.friends.s; return q ? at(out, q.at[0] + 0.06, q.at[1] + 0.15, q.at[2] + 0.05) : false; });
    touch.add('hand', 0.24, (out) => (act() === 'clever' && !(this.she && Math.hypot(this.she.at[0] - HAND[0], this.she.at[1] - HAND[1]) < 0.3) ? at(out, HAND[0] - 0.04, HAND[1] - 0.06, HAND[2] + 0.1) : false)); BUDS.forEach(([x, y, z], n) => touch.add(`bud${n}`, 0.13, (out) => at(out, x, y, z + 0.06)));
    for (let n = 0; n < MANY; n += 1) touch.add(`friend${n}`, 0.24, (out) => { const p = this.swarm.at[n]; return this.swarm.here && p.y > 0.6 && p.z > -7 ? at(out, p.x, p.y, p.z) : false; });
    AIR.forEach(([x, y], n) => touch.add(`air${n}`, 0.95, (out) => (this.free ? (out.set(x, y, -4.8), true) : false)));
    const her = touch.add('titli', 0.3, (out) => { const s = this.she; if (!s) return false; her.r = Math.max(0.2, 0.21 * s.size); at(out, s.at[0], s.at[1] + 0.02 * s.size, s.at[2]); return true; });
  },
  /**
   * What the child asks of her. Step 3: a pointer that rests a moment on the girl's open hand (or a touch of it) calls her there. Step 8, when the song is
   * over: she flies to whatever one points at, and stays a little.
   */
  calls(step, i, t, sec) {
    const { touch, lure, set, garden } = this, hand = touch.things.get('hand'); if (step.act === 'clever') { const { turn, itself } = cleverTimes(step, this.sec(step.clip)); this.rests = hand.over.size ? (this.rests ?? 0) + sec : 0; if (!this.asked && t > turn && t < itself && (this.rests > 0.5 || hand.list.some((l) => touch.now - l.at < 0.3))) this.asked = { i, at: t + 0.05 }; }
    this.free = step.act === 'all' && t > step.at.chord + 4.6; let to = null; if (this.free) for (const g of touch.things.values()) { const hit = g.over.size > 0 || touch.now - (g.list.at(-1)?.at ?? -9) < 2.6; if (!hit || !g.here || g.name === 'titli') continue; const o = set.position, h = garden.heads[g.name], p = [g.at.x - o.x, g.at.y - o.y, g.at.z - o.z]; to = h ? [p[0], p[1] + h.r + 0.24, p[2] + 0.12] : g.name === 'boy' ? BY.boy : g.name === 'girl' ? BY.girl : /^air/.test(g.name) ? [0, 1, 2].map((n) => mix([EYE.x, EYE.y, EYE.z][n], p[n], 0.53)) : [p[0] * 0.92, p[1] + 0.26, p[2] + 0.1]; if (h || !/^air/.test(g.name)) break; }
    if (to && lure.k < 0.02) { const at = this.she?.at; if (at) lure.p = [...at]; lure.v = [0, 0, 0]; } if (to) lure.till = touch.now + 1.6; const on = this.free && touch.now < (lure.till ?? -1) ? 1 : 0; lure.k += (on - lure.k) * (1 - Math.exp(-sec * (on ? 5 : 1.8))); if (to) lure.to = to; if (lure.to && lure.k > 0.01) for (let n = 0; n < 3; n += 1) { const pull = 11 * (lure.to[n] - lure.p[n]) - 5.6 * lure.v[n], d = Math.min(sec, 0.05); lure.v[n] += pull * d; lure.p[n] += lure.v[n] * d; }
  },
  /** How far the four buds are open: one more with each question that is answered. */
  opens(i, t, clock) { const { steps } = this.plan, won = (n) => (n === this.now.i ? this.game.right : this.last?.i === n ? this.last.won : Infinity), open = this.flow(i, t, (n, at) => ASKS.map((_, q) => this.game.opened(q, steps, n, at, won(n)))), warm = BUDS.map((_, q) => this.touch.warm(`bud${q}`)); BUDS.forEach(([x, y, z], q) => { this.air.breath(x, y, z + 0.08, 0.5, warm[q] * 0.8, clock); this.touch.of(`bud${q}`, (n, l, at) => { if (open[q] > 0.6) { this.air.pollen(x, y, z + 0.04, 0.13, l, at); open[q] -= 0.45 * hold(l, 0.3, 0.8, 0.9); } else open[q] += 0.3 * hold(l, 0.25, 0.9, 0.7); }); }); this.buds.show(open, clock, warm); },
  /** Where the girl's open palm is in the last step: under Titli Rani, under the feather, and at last held out to us. */
  palmAt(t) { const step = this.plan.steps.at(-1), T = byeTimes(step, this.sec(step.at.bye)), k = after(t, T.gives, 1.5), from = under(HAND); return from.map((v, n) => mix(v, GIVE[n], k) + (n === 1 ? 0.07 * Math.sin(Math.PI * k) : 0)); },
  /** The gold feather in the last step: out of the light it sails down in long slow swings, and lies on the girl's palm. `p`: the foot of its quill, `to`: where its tip points. */
  sinks(t) {
    const step = this.plan.steps.at(-1), T = byeTimes(step, this.sec(step.at.bye)), k = clamp01((t - T.feather) / (T.lies - T.feather)), [x, y, z] = this.palmAt(t), a = k * 13.5, wide = 0.5 * (1 - k) ** 0.6 * smooth(k * 6), rock = Math.cos(a) * (1 - smooth((k - 0.8) / 0.2)), lies = smooth((k - 0.8) / 0.2), e = 1 - (1 - k) ** 1.25;
    return { p: [mix(0.75, x, smooth(k)) + wide * Math.sin(a), mix(2.95, y + 0.035, e) - 0.1 * wide * Math.cos(2 * a), mix(-3.7, z, smooth(k * 1.2))], to: [mix(-0.35 - 0.75 * rock, -0.86, lies), mix(0.75, 0.6, lies), mix(0.3 * Math.sin(a), 0.08, lies)], turn: 0.55 * Math.sin(a * 0.5 + 1) * (1 - lies), k };
  },
  /** What is drawn near: the hibiscus with her, in the steps of the flower and of the nectar; and the flower of each child while it smells at it. */
  brings(step, t) {
    let k = 0; if (step.act === 'nectar') { const T = nectarTimes(step); k = track(t, [[0.1, 0], [1.7, 1], [T.turn - 0.05, 1], [T.turn + 1.0, 0]]); } if (step.act === 'flower') { const T = flowerTimes(step, this.plan.beat), h = T.lands[2][1]; k = track(t, [[h - 0.35, 0], [h + 1.0, 1], [T.all + 0.4, 1], [T.all + 1.75, 0]]); } return BRING.map((v) => v * k);
  },
  draws(i, t) {
    const { pull } = this.garden, now = this.flow(i, t, (n, at) => { const step = this.plan.steps[n], k = [0, 1].map((w) => (step.act === 'nectar' ? this.kids.sniffs(step, at, w) : 0)); return { hibiscus: this.brings(step, at), gold: DRAW.gold.map((v) => v * k[0]), second: DRAW.second.map((v) => v * k[1]) }; }); Object.assign(pull, now);
    const step = this.plan.steps[i], T = step.act === 'bye' ? byeTimes(step, this.sec(step.at.bye)) : null; this.garden.dip = T ? twigDip(t, [T.rest, T.rise + 0.95]) : 0;
  },
  /** All that is of gold dust: pollen where she lands, the drop that rises in her tongue, the ribbon she draws in the music, the feather at the end. */
  gold(i, t, s, clock) {
    const { air, garden, titli, v } = this, act = this.flight.act(i), step = this.plan.steps[i]; for (const [n, [name, at]] of (act.puffs ?? []).entries()) { const p = garden.heads[name].g.position, r = garden.heads[name].r; if (t > at && t < at + 3) air.pollen(p.x, p.y + r * 0.2, p.z, r, t - at, n * 3.1); }
    if (s.drop > 0 && s.drop < 1 && s.tongue > 0.6) { titli.tongue(smooth(s.drop), v, this.set); const k = smooth(clamp01(s.drop / 0.12)) * (1 - smooth(clamp01((s.drop - 0.88) / 0.12))), r = 0.056 * s.size; air.dust.add(v.x, v.y, v.z + 0.02, r * 3.4, r * 3.4, '#ffb52a', 0.5 * k); for (const [q, hue] of [[1.25, '#d97a00'], [1.0, '#ffa61a'], [0.7, '#ffc84a']]) air.gold.add(v.x, v.y, v.z + 0.022, r * q, r * q, hue, k); air.gold.add(v.x - r * 0.12, v.y + r * 0.14, v.z + 0.024, r * 0.4, r * 0.4, '#fffbe8', k); }
    if (act.ribbon) { const [a, b] = act.ribbon, many = 230, life = 4.8, gap = 0.0208; if (t > a && t < b + life) for (let n = 0; n < many; n += 1) { const born = Math.ceil((t - life - a) / gap + n) * gap + a; if (born < a || born > Math.min(b, t)) continue; const age = t - born, p = way(born, act.path), k = smooth(clamp01(age / 0.15)) * (1 - smooth(clamp01((age - 2.6) / (life - 2.6)))); if (k < 0.02) continue; for (const m of [0, 1]) { const own = Math.round((born - a) / gap) * 2 + m, q = 0.016 + 0.045 * clamp01(age / 2.5), w = own % 9 ? 0.042 + 0.035 * some(own, 91) : 0.17; air.gold.add(p[0] + (some(own, 92) - 0.5) * q * 2 + 0.02 * Math.sin(clock * 1.7 + own), p[1] - 0.07 + (some(own, 93) - 0.5) * q * 2 - 0.02 * age, p[2] - 0.03 + (some(own, 94) - 0.5) * q, w, w, own % 3 ? '#f59a08' : '#ffd23e', k * (own % 9 ? 0.78 + 0.22 * Math.sin(clock * 6 + own * 2.3) : 0.3)); } } }
    const T = step.act === 'bye' ? byeTimes(step, this.sec(step.at.bye)) : null, { plume } = this; plume.mesh.visible = false; if (T && t > T.feather) {
      // Her present: the feather itself, a glow behind it, gold that falls from it as it sails, and in the hand small stars round it.
      const f = this.sinks(t), much = after(t, T.feather, 0.7), here = after(t, T.gives, 1.4), o = this.set.position; plume.show(f.p, f.to, 0.95 + 0.2 * here, much, clock, [EYE.x - o.x, EYE.y - o.y, EYE.z - o.z], f.turn, here); plume.at(0.5, v); const beat = 1 + 0.12 * Math.sin(clock * 2.1); air.dust.add(v.x, v.y, v.z - 0.14, 1.9 * beat, 1.9 * beat, '#ffb02a', (0.34 + 0.2 * here) * much);
      for (let n = 0; n < 70; n += 1) { const life = 1.6 + some(n, 301), born = Math.floor((t - T.feather + some(n, 302) * life) / life) * life - some(n, 302) * life + T.feather, age = t - born; if (born < T.feather || born > T.gives + 0.4) continue; const q = this.sinks(born), k = age / life, a = some(n + born, 303) * 0.9; air.gold.add(q.p[0] + q.to[0] * a * 0.55 + 0.05 * Math.sin(age * 3 + n), q.p[1] + q.to[1] * a * 0.55 - 0.16 * age, q.p[2] + 0.02, 0.05, 0.05, n % 3 ? '#ffb01e' : '#fff0b0', 0.9 * smooth(k * 6) * (1 - smooth((k - 0.4) / 0.6)) * much); }
      for (let n = 0; n < 16; n += 1) { const k = (clock * 0.32 + some(n, 311)) % 1, a = n * 2.4 + clock * 0.35, r = 0.2 + 0.22 * some(n, 312); air.gold.add(v.x + Math.cos(a) * r, v.y + Math.sin(a) * r * 0.8 + 0.18 * k, v.z + 0.03, 0.042, 0.042, n % 2 ? '#fff3c0' : '#ffc02c', here * Math.sin(Math.PI * k) ** 2); }
    }
  },
  /** Her colours wander over the faces as the light goes over her wing; and in the near view the sun stands behind her. */
  shine(s, clock) { const { colours } = this; colours.intensity = 2.2 * s.glow; colours.target.position.set(0.5 * Math.sin(clock * 0.9), 1.45 + 0.25 * Math.sin(clock * 0.63), -3.5); },
  /** The great drop on the leaf in the corner: touched, it rolls down and falls; again, and it swells and all the garden stands in it. */
  great(clock) {
    const { near, touch, garden, air } = this; near.show(clock, touch); const p0 = near.spot(this.v), r = near.drop.r, o = this.set.position, p = [p0.x - o.x, p0.y - o.y, p0.z - o.z, r, 0, 0.1]; touch.of('great', (n, t, at) => { if (n) { const k = hold(t, 0.15, 1.0, 0.9); p[3] *= 1 + 0.5 * k; p[4] = 0.35 * swing(t, 2.6, 2.0); p[5] += 0.6 * k; } else garden.fall(p, t, at); }); air.dew.put(...p); air.breath(p[0], p[1], p[2] - 0.04, 0.34, touch.warm('great') * 1.4, clock);
  },
  /** Where the shadows lie: under the children, under the flowers near us, and a small one that goes with her. */
  shade(s) {
    const { x, z } = this.set.position, to = U.shade.value, H = this.garden.heads; [[-2.95, -3.95, 0.72, 1.9], [3.06, -4.0, 0.76, 1.9], ...['hibiscus', 'marigold', 'gold', 'pale', 'second'].map((n) => { const h = H[n]; return [h.at[0] - 0.05, h.at[2] - 0.1, h.r * 1.1, h.r * 2.6]; }), [s.at[0] - 0.12, s.at[2] + 0.2, 0.34 * s.size, 0.62 * s.size]].forEach(([a, b, r, l], i) => to[i].set(a + x, b + z, r, l));
  },
  /** The light of a resting pointer, and the pollen of a flower that was touched. */
  touched(clock) {
    const { touch, air, garden, kids } = this; for (const h of Object.values(garden.heads)) { const p = h.g.position; /* well before the petals, so that none of them cuts the light */ const n = this.v.set(EYE.x - this.set.position.x, EYE.y - this.set.position.y, EYE.z - this.set.position.z).sub(p).setLength(h.r * 1.2).add(p); air.breath(n.x, n.y, n.z, h.r * 2.9, touch.warm(h.name) * 0.6, clock); touch.of(h.name, (n, t, at) => { if (!n) air.pollen(p.x, p.y + h.r * 0.2, p.z, h.r, t, at); }); }
    const H = air.dew.home; garden.big.forEach((i, q) => air.breath(H[i * 4], H[i * 4 + 1], H[i * 4 + 2] + 0.05, 0.3, touch.warm(`drop${q}`) * 1.5, clock)); air.breath(2.4, 2.64, -2.1, 1.2, touch.warm('thread'), clock); for (const [name, p, r] of [['bee', this.friends.b?.at, 0.7], ['snail', this.friends.s?.at, 0.9]]) if (p) air.breath(p[0], p[1] + (name === 'snail' ? 0.12 : 0), p[2] - 0.12, r, touch.warm(name) * 1.2, clock); { const k = this.plan.steps[this.now.i].act === 'clever' ? touch.warm('hand') : 0; air.breath(HAND[0] - 0.04, HAND[1] - 0.06, HAND[2] + 0.12, 0.6, k * 1.3, clock); } ['boy', 'girl'].forEach((name, w) => { const p = kids.eyesOf(w); /* behind the head: a light round it, never on the face */ const { x, y, z } = this.set.position, far = (v, from) => v + (v - from) * 0.24; air.breath(far(p[0], EYE.x - x), far(p[1] - 0.05, EYE.y - y), far(p[2], EYE.z - z), 2.9, touch.warm(name) * 1.5, clock); });
  },

  /** A number (or a list of them) of step `i`, mixed out of the last step going on while the new one begins. */
  flow(i, t, of) { const b = t < FLOW ? this.origin(i) : null; return b ? blend(of(b.i, b.t + t), of(i, t), smooth(t / FLOW)) : of(i, t); },
  /**
   * How much nearer the garden has come, how far to the side, how far down. In a headset it moves less than half a metre in a step, slowly, and never
   * up or down: there she herself comes near, that is enough.
   */
  view(i, t) {
    const soft = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting), v = this.flow(i, t, (n, at) => this.frame(this.plan.steps[n], at)); return soft ? [v[0] * 0.35, v[1] * 0.3, 0] : v;
  },
  frame(step, t) {
    // Nearer to the two children, and both of them whole in the picture.
    if (step.act === 'nectar') { const T = nectarTimes(step), k = track(t, [[0, 0], [1.9, 1], [T.turn - 0.1, 1], [T.turn + 1.9, 0]]); return [0.36 * k, 0, 0.04 * k]; }
    if (step.act === 'flower') { const T = flowerTimes(step, this.plan.beat), [m, p, h] = T.lands.map((l) => l[1]); return [track(t, [[0, 0], [h, 0.34], [T.all + 0.3, 0.34], [T.all + 1.9, 0]]), track(t, [[0, 0], [m, 0.12], [p, -0.12], [h, 0]]), 0]; }
    // The end: nearer to the girl and to what she holds out to us.
    if (step.act === 'bye') { const T = byeTimes(step, this.sec(step.at.bye)), k = track(t, [[T.lies - 1.6, 0], [T.gives + 1.6, 1]]); return [0.55 * k, -0.34 * k, 0.03 * k]; }
    if (step.act !== 'clever') return [0, 0, 0]; const { lands, his } = cleverTimes(step, this.sec(step.clip)); return [track(t, [[0, 0.24], [lands - 0.5, 0.26], [lands + 1.4, 0.32], [his - 1.9, 0.32], [his, 0.28], [his + 1.8, 0.3], [his + 3.4, 0.32]]), 0.04, -0.06];
  },
  /** A flower gives way when she sits down on it, and swings a little after. */
  nods(s) { const out = {}; for (const [name, p] of Object.entries(SEAT)) { const [a, b, c] = this.garden.pull[name] ?? [0, 0, 0], near = clamp01(1 - (Math.hypot(s.at[0] - p[0] - a, s.at[1] - p[1] - b, s.at[2] - p[2] - c) - 0.03) / 0.22); out[name] = smooth(near) * s.legs; } out.hibiscus += 1.1 * (s.bob ?? 0); return out; },

  /** The dew that becomes her crown: five drops rise from leaf and flower, each its own way round her, and hang themselves into the gold. */
  crown(i, t, s) {
    const { dew } = this.air, step = this.plan.steps[i], queen = step.act === 'queen' ? step.lines[0].words : null, sits = queen ? queen[3][0] + 0.1 : 0; for (let n = 0; n < JEWEL_COUNT; n += 1) {
      const [x, y, z, r] = this.garden.rest(n), big = jewelSize(n) * s.size; let k = i > 1 ? 1 : 0; if (queen) k = clamp01((t - (sits - 1.15 + n * 0.05)) / 1.1); if (i === 1 && !queen) k = 0;
      if (k <= 0) { dew.put(x, y, z, r); continue; } const to = this.titli.jewel(n, this.v, this.set); if (k >= 1) { dew.put(to.x, to.y, to.z, big, 0.25, 0.12); continue; }
      const e = smooth(k), a = n * 1.26 + 4.2 * (1 - e), far = 0.34 * Math.sin(Math.PI * e); dew.put(mix(x, to.x, e) + Math.cos(a) * far, mix(y, to.y, e) + 0.3 * Math.sin(Math.PI * e), mix(z, to.z, e) + Math.sin(a) * far * 0.6, mix(r, big, e) * (1 + 0.5 * Math.sin(Math.PI * e)), 0.3 * Math.sin(Math.PI * e), 0.25 * Math.sin(Math.PI * e));
    }
  },

  /** The word, up on the left where nothing grows. It goes when it is the child's turn. */
  write(i, t, clock) {
    // Through a headset the far left is cut off by the lens: there the word stands nearer to the middle and is a little smaller.
    const { words } = this, lens = this.el.sceneEl.renderer?.xr?.isPresenting, at = lens ? [-2.96, 3.34, -3.3, 0.62] : [-4.0, 3.3, -3.3, 0.9]; words.begin(); const one = (n, now, gone0) => { const step = this.plan.steps[n], gone = Math.max(gone0, step.game ? after(now, this.sec(step.yours) - 0.35, 0.35) : 0); if (step.act === 'all' && this.plan.verse) step.lines.forEach((l, q) => { const next = step.lines[q + 1]?.from ?? 99, end = Math.min(l.to + 0.5, next - 0.12); if (now > l.from - 0.1 && now < end + 0.3) words.line(l.act, l.from - 0.08, now, Math.max(gone0, after(now, end - 0.2, 0.3)), lens ? /* two lines: a little smaller */ [at[0] + 0.08, at[1] - 0.06, at[2], 0.53] : at, clock); }); if (step.word) words.say(n, this.sec(step.wordAt), now, gone, step.act === 'clever' ? [at[0], at[1] + 0.06, at[2], lens ? 0.56 : at[3]] : lens && step.act === 'wings' ? [at[0] - 0.03, at[1] + 0.07, at[2], 0.54] : lens && step.act === 'hello' ? /* two words: smaller, or her wing would reach them */ [at[0] - 0.05, at[1] + 0.02, at[2], 0.52] : at, clock); }; const b = this.origin(i); if (b && t < 0.4) one(b.i, b.t + t, after(t, 0, 0.35)); one(i, t, 0);
  },
});
