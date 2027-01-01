/**
 * "हाथी राजा कहाँ चले": a village lane in the last golden hour, and round its bend comes Hathi Raja, a young bull
 * elephant with painted brow, bells and a gold crown. A girl asks him where he is going and leads him home by his
 * trunk. The lines are sung; every act goes by the second its word is sung (the plan comes from
 * tools/build/kavitahathi.js, the seconds from hathi-times.json and the clips).
 *
 * The lane is in gajraj-gali.js, the houses in gajraj-ghar.js; he himself in -hathi (body, skin, eyes), -saaj (what he
 * wears), -chaal (how he moves) and -natak (what he does in each step); the children in -kids, the mynah in -maina, the
 * words in -word.
 *
 * THE VIEW. The child stands still and the lane comes a little nearer or goes back, slowly, never up or down (`seat`).
 * Only in a flat window it stands a little higher, so that no foot is behind the caption bar (`clear`).
 *
 * FLOW. Everything is a sum of the second of the step, and in the first second or so of a step it is mixed out of the
 * last step going on. So nothing jumps, a pause holds all still, and Back, Next and a photograph always show the same.
 */
import { letGo, picture, softShadow, sprites, studioLight } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { feel, settle, trail } from './jadu-folk.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { letPeopleGo } from './manghar-skin.js';
import { Chaal } from './gajraj-chaal.js';
import { Chhua, spun, warmed } from './gajraj-chhua.js';
import { Gali, LOOP } from './gajraj-gali.js';
import { EAVES, Ghar, POT, kuti, outOf } from './gajraj-ghar.js';
import { Gilhari } from './gajraj-gilhari.js';
import { Hathi } from './gajraj-hathi.js';
import { ALL, BYE, CREAK, steam, things } from './gajraj-katha.js';
import { GIFT, Khana, onTable } from './gajraj-khana.js';
import { GajrajKhel, WINS } from './gajraj-khel.js';
import { GIRL, LaneKids } from './gajraj-kids.js';
import { Kursi } from './gajraj-kursi.js';
import { Maina } from './gajraj-maina.js';
import { Raja } from './gajraj-natak.js';
import { wear } from './gajraj-saaj.js';
import { TAU, after, blend, clamp01, during, mix, nudge, smooth, some } from './gajraj-stuff.js';
import { Words } from './gajraj-word.js';

/** How long a new step is mixed out of the last one. */
const FLOW = 1.25;
/** How far from the eye the nearest foot of each step stands, in metres; how far below the eye the lower rim of the cards is, and how far away. */
const FEET = [2.50, 2.24, 2.24, 2.12, 2.12, 2.16, 2.30, 2.22, 2.46], RIM = { low: 0.949, far: 1.62 };
/** Where the lane stands before the child: from when to when it goes from one place to the next. */
const SEATS = { hello: [[0, 0, 0, -0.25], [4.5, 0, 0, -0.10], [9.5, 0.06, 0, 0.08]], march: [[0, 0.06, 0, 0.08], [3, 0, 0, 0.06], [7, -0.12, 0, 0.06]], swing: [[0, -0.12, 0, 0.06], [4.5, 0, 0, 0.06]], home: [[0, 0, 0, 0.06], [6.5, -0.30, 0, 0.10]], eat: [[0, -0.30, 0, 0.10], [3.4, -0.58, 0, 0.40]], sit: [[0, -0.58, 0, 0.40], [4.5, -0.14, 0, 0.20]], creak: [[0, -0.14, 0, 0.20], [3.0, 0, 0, 0.54]], together: [[0, 0, 0, 0.54], [5.5, 0.12, 0, 0.05]], bye: [[0, 0.12, 0, 0.05], [8, 0.10, 0, 0.02]] };
const SOFT = { hello: [0.02, 0, -0.12], march: [-0.05, 0, -0.10], swing: [0, 0, -0.10], home: [-0.20, 0, -0.10], eat: [-0.45, 0, 0.06], sit: [-0.08, 0, 0], creak: [0, 0, 0.16], together: [0.14, 0, -0.06], bye: [0.10, 0, -0.06] };
/** When, in beats of step 4, the mynah leaves his head, has the garland in her beak, lets it go over his crown, and sits again. */
const BRINGS = { leaves: 5.0, takes: 8.0, drops: 11.2, lands: 14.0 };
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Color();

AFRAME.registerComponent('gajraj', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.gone = false; this.plan = JSON.parse(this.data.plan); let from = 9.4; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; });
    const root = new THREE.Group(), far = new THREE.Group(), set = new THREE.Group(); root.add(far, set); Object.assign(this, { root, set });
    this.light = studioLight(root, { color: '#ffc27a', strong: 2.1, from: [3.6, 2.9, -8.4], to: [0, 1.1, -3.4] }); this.gali = new Gali(far, set, EAVES); this.ghar = new Ghar(set); kuti(set); this.raja = new Raja(this.plan); this.hathi = new Hathi(set, wear); this.kids = new LaneKids(set); this.maina = new Maina(set); this.khana = new Khana(set); this.kursi = new Kursi(set); this.gilhari = new Gilhari(set); this.words = new Words(root); this.game = new GajrajKhel({ el: this.el, root }); for (const s of this.plan.steps) { if (s.word) this.words.of(s); if (s.act === 'together') this.words.song(s.lines); }
    this.chhua = this.raja.chhua = new Chhua(this.el);
    this.hathi.ready.then((h) => { if (this.gone || !h.skeleton) return; this.chaal = new Chaal(h); this.warm = warmed([h.place, ...this.kids.both.map((w) => w.group), this.maina.group, this.ghar.things, this.khana.group, this.kursi.group, this.gilhari.group], this.chhua.u); });
    // Footprints, the dark under every foot, and the dust that flies up round it.
    // A footprint is a wide round pad with four nails in front, its rim soft, one side of it in the light.
    const print = this.print = picture(128, (x, y) => { const px = x / 0.80, py = (y + 0.10) / 0.80, a = Math.atan2(py, px), r = Math.hypot(px, py) * (1 + 0.025 * Math.sin(a * 5 + 1)), side = 0.66 - 0.26 * (x * 0.8 - y * 0.6), pad = (1 - smooth((r - 0.80) / 0.20)) * (0.62 + 0.38 * smooth((r - 0.45) / 0.35)); let nail = 0; for (const q of [-0.80, -0.27, 0.27, 0.80]) { const nx = Math.sin(q) * 0.82, ny = -0.10 + Math.cos(q) * 0.84, u = (x - nx) * Math.cos(q) - (y - ny) * Math.sin(q), v = (x - nx) * Math.sin(q) + (y - ny) * Math.cos(q); nail = Math.max(nail, 1 - smooth((Math.hypot(u / 0.155, v / 0.105) - 0.55) / 0.45)); } return [1, 1, 1, clamp01(Math.max(pad * side, nail * 0.85))]; }); this.prints = sprites(120, print, { flat: true, order: 1 }); this.soft = softShadow(128); this.unders = sprites(14, this.soft, { flat: true, order: 2 }); for (const s of [this.prints, this.unders]) { s.mesh.userData = { castShadow: false, receiveShadow: false }; s.mesh.frustumCulled = false; set.add(s.mesh); }
    this.world = { clock: (i, t) => this.starts[i] + t, origin: (i) => this.origin(i), lang: 'hi', eyes: () => this.eyes, chhua: this.chhua, since: (step, b) => this.raja.since(step, b) }; this.raja.won = (s) => this.won(s.number - 1); this.raja.asks = (s) => (s.game ? s.yours?.[this.world.lang] ?? s.yours?.en ?? Infinity : Infinity);
    this.eyes = { child: [0, 1.24, 0.22], girl: [0.8, 0.95, -2.5], boy: [-1.4, 0.8, -2.4], king: [-1, 1.6, -3], house: (() => { const [x, , z] = outOf(-0.57, 1.0, 0.4); return [x, 1.05, z]; })(), pot: [POT.x, POT.y, POT.z], tip: [0, 0.5, -2], leg: [0, 0.6, -3] };
    this.el.setObject3D('play', root);
  },

  /** All that is heavy happens in the dark before step 1 (get-ready.js); his body comes over the network, so it is waited for first. */
  async getReady(how) { await Promise.race([this.hathi.ready.catch(() => {}), new Promise((r) => { setTimeout(r, 6000); })]); if (this.gone) return undefined; return getReady(this, how, () => !!this.chaal); },

  remove() {
    this.gone = true; this.chhua.remove(); this.kids.remove(); this.hathi.remove(); this.maina.remove(); this.khana.remove(); this.kursi.remove(); this.gilhari.remove(); this.game.remove(); this.gali.remove(); this.light.remove(); for (const s of [this.prints, this.unders]) s.dispose(); this.print.dispose(); this.soft.dispose();
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const k of ['map', 'normalMap']) m?.[k]?.dispose?.(); m?.dispose?.(); } }); letPeopleGo(); letGo(); this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'hi'; },
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0; },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** A set of numbers of step `i` at second `t`, mixed out of the last step going on while the new one begins. */
  flow(i, t, of) { const b = t < FLOW ? this.origin(i) : null; return b ? blend(of(b.i, b.t + t), of(i, t), smooth(t / FLOW)) : of(i, t); },
  seat(i, t) { const keys = SEATS[this.plan.steps[i].act] ?? SEATS.stay; if (t <= keys[0][0] || keys.length === 1) return keys[0].slice(1); for (let n = 1; n < keys.length; n += 1) if (t < keys[n][0]) { const p = keys[n - 1], q = keys[n], k = smooth((t - p[0]) / (q[0] - p[0])); return [1, 2, 3].map((c) => mix(p[c], q[c], k)); } return keys.at(-1).slice(1); },

  /** The middle of the ring into which he lays his trunk, and which way is up in it: there the girl hangs in the dance. */
  ring(o) {
    const [p, q, r, h] = ['trunk9', 'trunk11', 'trunk13', 'trunk7'].map((n) => this.chaal.point(n, 0, 0, 0).sub(o)), a = p.clone().sub(r), b = q.clone().sub(r), n = a.clone().cross(b), nn = Math.max(1e-4, n.lengthSq()), at = b.clone().multiplyScalar(a.lengthSq()).sub(a.clone().multiplyScalar(b.lengthSq())).cross(n).divideScalar(2 * nn).clampLength(0, 0.4).add(r);
    return { at: at.toArray(), up: n.normalize().toArray(), holds: [q.toArray(), h.toArray()] };
  },
  /** The second at which the question of step `i` was answered; Infinity while it is not. */
  won(i) { return this.last && this.last.i === i && this.now?.i !== i ? this.last.won ?? Infinity : this.game.number === i + 1 ? this.game.right : Infinity; },

  /**
   * In a flat window the caption bar covers the lowest part, and in a low window more of it. There the whole lane stands as
   * much higher and further back as its nearest feet need, and the cards rise by their own share. In the headset there is
   * no bar, and nothing is lifted.
   */
  clear(i, worn, sec) {
    this.checked = (this.checked ?? 0) - sec; if (this.checked <= 0 || this.barOf !== i) { this.checked = 0.5; this.barOf = i; const bar = document.querySelector('#controls')?.getBoundingClientRect(), all = this.el.sceneEl.canvas?.clientHeight ?? 0; this.bar = bar && bar.height > 20 && bar.top > all * 0.4 && bar.top < all ? [bar.top, all] : null; }
    let rise = 0, cards = 0; if (this.bar && !worn) { const [top, all] = this.bar, one = all / 2 / Math.tan(((this.el.sceneEl.camera?.fov ?? 80) * Math.PI) / 360), q = (top - 7 - all / 2) / one; rise = Math.min(0.34, Math.max(0, (1.26 - q * FEET[i]) / (1 + 0.6 * q))); cards = Math.min(0.3, Math.max(0, RIM.low - ((top - 9 - all / 2) / one) * RIM.far)); }
    const k = this.risen === undefined ? 1 : Math.min(1, sec * 3); this.risen = mix(this.risen ?? 0, rise, k); this.game.rise = mix(this.game.rise ?? 0, cards, k); return this.risen;
  },

  tick(time, delta) { if (this.chaal) this.tickAt(Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), stepSeconds(), Math.max(0, delta ?? 16) / 1000); },
  /** The whole lane as it is at second `t` of step `number`. */
  tickAt(number, t, sec = 0) {
    const i = number - 1, clock = this.starts[i] + t, { sceneEl } = this.el, { set, kids, raja } = this, step = this.plan.steps[i];
    if (this.now && this.now.i !== i) this.last = this.now; this.world.lang = kids.lang = this.spoken(); this.game.see(number, step, t, this.world.lang); this.now = { i, t, won: this.game.right }; this.clockAt = clock; this.chhua.now(i, t); this.light.tick(); const from = this.origin(i);
    const worn = !!sceneEl.renderer?.xr?.isPresenting || this.asIfWorn; set.position.set(...(this.look ?? (worn ? this.flow(i, t, (n) => SOFT[this.plan.steps[n].act] ?? SOFT.stay) : this.flow(i, t, (n, at) => this.seat(n, at))))); if (!this.look) { const up = this.clear(i, worn, sec); set.position.y += up; set.position.z -= 0.6 * up; } set.updateMatrixWorld(); const o = set.position;
    // What each may look at: where the child is, where the others are.
    const E = this.eyes; E.child = [-o.x, 1.26 - o.y, 0.22 - o.z]; kids.both.forEach((who, w) => { const g = who.group.position; E[w === GIRL ? 'girl' : 'boy'] = [g.x, g.y + who.eyesHigh, g.z]; });
    // The meal, the chair and the squirrel: where they are now, so that every hand and the trunk can go there.
    const H = E.things = this.flow(i, t, (n, at) => { const s = this.plan.steps[n]; return things(s, (at - s.beat0) / s.beat, (this.won(n) - s.beat0) / s.beat, this.starts[n] + at); }); E.chair = [H.chair.at[0], 0.5, H.chair.at[1]];
    const p = raja.flow(i, t, clock, E, from, FLOW); p.look = [p.look[0] + o.x, p.look[1] + o.y, p.look[2] + o.z]; p.hold = [p.hold[0] + o.x, p.hold[1] + o.y, p.hold[2] + o.z, p.hold[3]]; this.chaal.pose(p); this.chaal.point('head', 0, 0.02, 0.42, A).sub(o); E.king = [A.x, A.y, A.z]; this.chaal.tip(A).sub(o); E.tip = [A.x, A.y, A.z]; E.ring = this.ring(o); this.chaal.point('trunk0', 0, 0, 0, A).sub(o); E.root = [A.x, A.y, A.z]; this.chaal.point('HR1', 0, 0, 0.12, A).sub(o); E.leg = [A.x, A.y, A.z];
    // Where the children were a moment ago, so that hair and cloth follow late; then now.
    const spot = (who) => { const b = who.group.position, h = who.hips.position; return { x: b.x + h.x, y: b.y + h.y, z: b.z + h.z, turn: 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w) + who.body.rotation.y + who.head.rotation.y * 0.7 }; };
    kids.act(this.plan, i, Math.max(0, t - 0.13), this.world); const was = kids.both.map(spot); kids.act(this.plan, i, t, this.world); kids.calmly(i, t);
    kids.both.forEach((who, n) => { const now = spot(who), a = was[n], yaw = 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w), c = Math.cos(yaw), s = Math.sin(yaw), dx = a.x - now.x, dz = a.z - now.z, turn = Math.atan2(Math.sin(a.turn - now.turn), Math.cos(a.turn - now.turn)); trail(who, { x: c * dx - s * dz, y: a.y - now.y, z: s * dx + c * dz, turn }, clock); settle(who); feel(who, sec, clock); }); for (const who of kids.both) who.skinOf.sync();
    this.stamped = raja.stamps(i, t, E, p.feet); let shake = raja.shakes(i, t); for (const f of this.stamped) shake = Math.min(1, shake + 0.9 * Math.exp(-(t - f.at) * 4.2) * clamp01((t - f.at) * 14)); this.bird(i, t, clock, step, shake); const C = this.chhua, dips = C.of('pot', i, t), swung = C.of('genda', i, t); this.ghar.tick(clock, Math.max(0.10 + 0.9 * shake, ...dips.map((q) => 1.25 * q.k * Math.exp(-q.a * 1.3) * clamp01(q.a * 12)))); this.gali.tick(clock, 0.3 + 0.2 * Math.sin(clock * 0.37), shake, this.welcome(i, t), { lit: C.genda ?? 0, falls: swung, sway: swung.length ? (q) => { let x = 0, y = 0, z = 0; for (const { a, odd, k } of swung) { const w = k * 0.34 * Math.exp(-a * 1.1) * Math.sin(a * 5.4 - (odd ? 0 : q * 2.6)) * clamp01(a * 7) * Math.sin(Math.PI * q); z += w; y += Math.abs(w) * 0.5; x += 0.25 * w; } return [x, y, z]; } : null }); this.props(i, t, clock, H); C.follow(this.chaal, kids, this.maina, POT, this.boxes(H), o); C.shine(sec, clock); kids.fluff(step.act === 'swing' ? kids.puffed ?? 0 : 0, clock); this.feet(i, t, clock, from);
    this.words.begin(); this.words.worn = worn; const b = t < 0.6 ? from : null; if (b && this.plan.steps[b.i].word) this.words.show(this.plan.steps[b.i], this.sec(this.plan.steps[b.i].wordAt), b.t + t, after(t, 0, 0.5), clock); if (step.word) this.words.show(step, this.sec(step.wordAt) - 0.08, t, 0, clock); if (step.act === 'together') this.words.sung(step.lines, t, 0, clock); this.asks(i, t, sec, H);
  },

  /** Food, chair and squirrel as they are now, with what they answer to a touch. */
  props(i, t, clock, H) {
    const C = this.chhua, [tx, ty, tz] = this.eyes.tip, palm = H.palm > 0.01 ? this.kids.palmOf(0, 1, A, 0.02, 0.45) : null, hand = palm && [palm.x, palm.y + 0.02, palm.z], step = this.plan.steps[i], won = this.won(i); let hop = 0, up = 0, tilt = 0; for (const q of C.of('food', i, t)) { const e = q.k * Math.exp(-q.a * 1.6) * clamp01(q.a * 9); if (H.cover[1] > 0.3) { up += 0.10 * e * Math.abs(Math.sin(q.a * 8)); tilt += 0.18 * e * Math.sin(q.a * 11); } else hop += e * (q.odd ? 1 : 0.6); }
    let sweet = 0; for (const q of C.of('thali', i, t)) sweet += q.k * Math.exp(-q.a * 1.2) * clamp01(q.a * 9);
    this.khana.pose({ cover: [H.cover[0], H.cover[1] + up, H.cover[2], H.cover[3], H.cover[4] + tilt], plate: H.plate, puff: H.puff, halwa: H.halwa, dish: H.dish, hop, puri: (n) => { const s = H.tip[n]; if (s > 0.01 && s >= H.left[n]) { const a = n * 2.4, r = n === 8 ? 0 : 0.045 + 0.022 * (n % 3); return [tx + Math.cos(a) * r, ty - 0.035 - (n === 8 ? 0 : 0.028 * (n % 3)), tz + Math.sin(a) * r, s]; } if (n === 8 && H.palm > 0.01 && H.palm >= H.left[8]) return [...hand, H.palm]; return H.left[n]; }, ladoo: (n) => (step.act === 'bye' ? this.last4(n, t) : this.game.ladoo(n, step, t, won, H.dish, this.set.position)), sweet });
    const c = H.chair, bend = [...c.bend]; let shake = 0, lift = 0; for (const q of C.of('chair', i, t)) { const e = q.k * Math.exp(-q.a * 2.6) * clamp01(q.a * 12); if (q.odd) shake += e * Math.sin(q.a * 24); else lift += 0.07 * q.k * Math.abs(Math.sin(q.a * 6.5)) * Math.exp(-q.a * 1.8); for (let n = 0; n < 4; n += 1) bend[n] = Math.min(1, bend[n] + 0.10 * e * (n % 2 ? 1 : 0.4)); } this.kursi.pose({ ...c, bend, side: c.side + 0.05 * shake, roll: c.roll + 0.02 * shake, hop: c.hop + lift });
    const s = { ...H.squirrel, clock }; for (const q of C.of('gilhari', i, t)) { const e = q.k * during(q.a, 0, 1.8, 0.2); s.nib *= 1 - e; s.flick = Math.max(s.flick, e); if (q.odd) { s.hop += q.k * 0.22 * Math.abs(Math.sin(q.a * 4.6)) * Math.exp(-q.a * 0.9); s.look = [0.3 * e, 0.3 * e]; } else { s.turn += spun(q, (a) => TAU * smooth(a / 1.3)); s.hop += q.k * 0.06 * Math.abs(Math.sin(q.a * 9)) * during(q.a, 0, 1.4, 0.2); } } this.gilhari.pose(s);
  },
  /** In the last step he takes the four ladoos with one curl of his trunk, and one after the other is gone. */
  last4(n, t) { const [x, y, z] = this.eyes.tip, a = (n / 3) * TAU, r = n === 3 ? 0 : 0.055, at = BYE.takes + 0.04 * n; if (t < at) return 1; return [x + Math.cos(a) * r, y - 0.05 - (n === 3 ? 0.05 : 0), z + Math.sin(a) * r, 1 - smooth((t - BYE.eats - 0.16 * n) / 0.22)]; },
  /** Where these can be touched, as the set counts: middle, wide, high, deep. */
  boxes(H) { const s = H.squirrel.at, p = onTable(0.09, 0.12, -0.06), c = H.chair, d = H.dish; return { gilhari: [s[0], s[1] + 0.17 + H.squirrel.hop, s[2], 0.26, 0.38, 0.26], food: [p[0], p[1], p[2], 0.58, 0.32, 0.36], chair: [c.at[0], 0.66, c.at[1], 1.30, 1.20, 1.05], thali: [d[0], d[1] + 0.07, d[2], 0.28, 0.24, 0.26] }; },
  /** The game: the girl asks; her bubble is between her head and the word. */
  asks(i, t, sec, H) {
    const step = this.plan.steps[i];
    const o = this.set.position, g = this.kids.both[GIRL], p = g.group.position, d = 0.22 - (p.z + o.z), Z = -1.72, far = 0.22 - Z, top = g.tall + 0.06, head = { x: ((p.x + o.x) / d) * far, y: 1.26 + ((p.y + top - 1.26) / d) * far, z: Z }, at = { x: Math.max(-1.36, Math.min(0.7, head.x - (step.act === 'eat' ? 0.40 : 0.16))), y: head.y + 0.07, z: Z, size: 0.70 }; this.game.asIfWorn = this.asIfWorn; this.game.show(t, sec, { from: { x: at.x + (head.x - at.x) / at.size, y: at.y, z: Z }, at, dish: [H.dish[0] + o.x, H.dish[1] + 0.06 + o.y, H.dish[2] + o.z] }); void WINS;
  },

  /**
   * The welcome garland: it lies ready on the table; in step 4 the mynah carries it up and lays it round his crown, and
   * there it stays. `flown` and `worn`, 0 to 1: how far it hangs from her beak, how far it lies on his brow.
   */
  welcome(i, t) {
    const home = this.plan.steps.findIndex((q) => q.act === 'home'), [flown, worn] = this.flow(i, t, (n, at) => { if (n !== home) return n > home ? [1, 1] : [0, 0]; const s = this.plan.steps[n], b = (at - s.beat0) / s.beat; return [after(b, BRINGS.takes, 0.9), after(b, BRINGS.drops, 1.9)]; }), o = this.set.position, G = this.gift ??= onTable(GIFT[0], 0.235, GIFT[1]), P = this.beak ?? G;
    return (k) => {
      const a = (k / LOOP) * TAU, ring = [G[0] + Math.cos(a) * 0.150, G[1] + 0.012 * Math.sin(a * 3), G[2] + Math.sin(a) * 0.115]; let p = ring;
      if (flown > 0) { const u = smooth(clamp01(flown * 1.7 - 0.7 * (0.5 - 0.5 * Math.cos(a)))), hang = [P[0] + 0.10 * Math.sin(a) + 0.02 * Math.sin(this.clockAt * 7 + a), P[1] - 0.20 * (1 - Math.cos(a)), P[2] + 0.02 * Math.cos(a)]; p = p.map((v, c) => mix(v, hang[c], u)); }
      if (worn > 0) { const L = this.lies ??= this.onHead(LOOP), m = L[k]; this.chaal.point('head', m[0], m[1], m[2], B).sub(o); const e = smooth(clamp01(worn * 1.5 - 0.5 * (0.5 - 0.5 * Math.cos(a)))); p = [mix(p[0], B.x, e), mix(p[1], B.y, e) + 0.10 * Math.sin(Math.PI * e), mix(p[2], B.z, e)]; }
      return [...p, mix(0.084, 0.098, worn)];
    };
  },
  /** Places for a string of flowers that lies on his brow, round the foot of the crown and low on both temples: on the skin itself, in the head's own directions. */
  onHead(count) {
    const p = this.hathi.skin.geometry.getAttribute('position'), h = this.hathi.head.bones.find((b) => b.name === 'head').at, mid = [0, h[1] + 0.20, h[2] + 0.04], list = []; for (let i = 0; i < p.count; i += 1) { const x = p.getX(i) - mid[0], y = p.getY(i) - mid[1], z = p.getZ(i) - mid[2], l = Math.hypot(x, y, z); if (l < 0.6 && y > 0) list.push([x / l, y / l, z / l, l]); }
    return Array.from({ length: count }, (_, n) => { const a = 0.35 + (n / count) * TAU, s = Math.sin(a), c = Math.cos(a), low = 0.86 + 0.20 * Math.abs(s) ** 1.5 - 0.06 * Math.max(0, c), d = [s * Math.sin(low), Math.cos(low), c * Math.sin(low)]; let sum = 0, all = 0; for (const [x, y, z, l] of list) { const near = x * d[0] + y * d[1] + z * d[2]; if (near > 0.985) { const w = (near - 0.985) ** 2; sum += w * l; all += w; } } const r = (all ? sum / all : 0.33) + 0.026; return [d[0] * r, mid[1] - h[1] + d[1] * r, mid[2] - h[2] + d[2] * r]; });
  },
  /** The soft puff out of his trunk into the little one's hair. */
  puff(step, t) { if (step.act !== 'swing') return null; const b = this.eyes.boy; return { age: t - step.at.puffs, from: this.eyes.tip, to: [b[0] - 0.10, b[1] + 0.34, b[2] - 0.10] }; },

  /** Dust from the chair: a little at every चर, a broad soft ring when it lies on the sand. */
  thuds(i, t) {
    const step = this.plan.steps[i], K = step.act === 'creak' ? CREAK : step.act === 'together' ? ALL : null; if (!K) return; const c = this.eyes.things.chair, s = Math.sin(c.at[2]), k = Math.cos(c.at[2]), place = (x, z) => [c.at[0] + x * k + z * s, c.at[1] - x * s + z * k], { puffs } = this.gali;
    const cloud = (at, x, z, much, n, seed, y0 = 0.05) => { const age = t - at, long = 1.0 + 0.8 * much; if (age < 0 || age > long) return; const e = 1 - Math.exp(-age * 3); for (let q = 0; q < n; q += 1) { const a = (q / n) * TAU + some(q, seed), r = (0.10 + 0.75 * much) * (0.35 + 0.75 * e), big = (0.10 + 0.30 * e) * (0.7 + 0.6 * some(q, seed + 2)) * (0.6 + 0.6 * much), [px, pz] = place(x + Math.cos(a) * r, z + Math.sin(a) * r * 0.8); C.set(q % 3 ? '#fae3bb' : '#e2b57c'); puffs.add(px, y0 + (0.05 + 0.28 * some(q, seed + 6)) * e, pz, big, big * 0.75, C, 0.55 * (1 - smooth(age / long)) * clamp01(age * 14), a); } };
    K.cries.forEach((b, n) => { const at = step.beat0 + b * step.beat; cloud(at, [0.66, 0.66, 0.68][n], [0.36, -0.30, 0.34][n], 0.16, 9, n * 5 + 1, 0.28); }); cloud(step.beat0 + K.lands * step.beat, 0.1, 0.5, 1, 22, 40); if (step.act === 'together') for (let n = 0; n < 6; n += 1) cloud(step.beat0 + (ALL.logs + (n + 0.5) * 1.4) * step.beat, n % 2 ? 0.65 : -0.55, n < 2 ? 0.36 : n < 4 ? -0.36 : 0.45, 0.10, 6, n * 7 + 60);
  },

  /** Dust at every footfall, prints in the sand, the dark under feet. */
  feet(i, t, clock, from) {
    const { raja, prints, unders, gali } = this, { puffs } = gali, falls = raja.falls(i, t, 99), had = from ? raja.falls(from.i, from.t, 99) : []; prints.begin(); const all = [...had.map((f) => ({ ...f, age: from.t + t - f.at })), ...falls.map((f) => ({ ...f, age: t - f.at }))].filter((f) => f.age > 0 && f.age < 11).slice(-40); all.forEach((f, n) => { const r = f.fore ? 0.62 : 0.56, dust = smooth((f.age - 2.5) / 8.5); prints.add(f.x, 0.008 + n * 0.00003, f.z, r, r, '#80502c', 0.46 * clamp01(f.age * 6) * (1 - dust), f.turn); }); prints.end();
    puffs.begin(); steam(this.eyes.things?.steam ?? 0, clock, (x, y, z, s, strong, turn) => puffs.add(x, y, z, s, s * 1.15, '#fffaf0', strong, turn)); this.thuds(i, t); gali.breathe(this.puff(this.plan.steps[i], t)); for (const q of this.chhua.of('pot', i, t)) if (q.k > 0.5) gali.splash([POT.x, POT.y, POT.z], q.a, q.odd ? 0.4 : 1, q.n); for (const q of this.chhua.of('trunk', i, t)) if (!q.odd && q.k > 0.9) { const e = this.eyes.tip; gali.breathe({ age: q.a - 0.55, from: e, to: [e[0] + 0.12, e[1] + 0.55, e[2] + 0.1] }); } for (const f of [...falls.slice(-6), ...(this.stamped ?? [])]) { const age = t - f.at; if (age < 0 || age > 1.5) continue; const n = 16, e = 1 - Math.exp(-age * 3.0); for (let k = 0; k < n; k += 1) { const a = (k / n) * TAU + some(k, f.land + 3), r = 0.16 + (0.30 + 0.26 * some(k, f.land)) * e, y = 0.05 + (0.10 + 0.30 * some(k, f.land + 9)) * e, big = (0.13 + 0.34 * e) * (0.7 + 0.6 * some(k, f.land + 5)), s = 0.62 * Math.sqrt(f.go) * (1 - smooth(age / 1.5)) * clamp01(age * 16); C.set(k % 3 ? '#fae3bb' : '#e2b57c'); puffs.add(f.x + Math.cos(a) * r, y, f.z + Math.sin(a) * r * 0.8, big, big * 0.7, C, s, a); } } puffs.end();
    unders.begin(); if (this.chaal) for (const n of ['FL2', 'FR2', 'HL2', 'HR2']) { this.chaal.point(n, 0, 0, 0.02, A).sub(this.set.position); const h = Math.max(0, A.y - 0.18); unders.add(A.x + 0.02, 0.012, A.z, 0.66 + h, 0.66 + h, '#4a2c16', 0.42 * clamp01(1 - h / 0.30), 0); } for (const who of this.kids.both) for (const leg of who.legs) { leg.userData.foot.updateWorldMatrix(true, false); A.setFromMatrixPosition(leg.userData.foot.matrixWorld).sub(this.set.position); const h = Math.max(0, A.y - who.ankle); unders.add(A.x, 0.013, A.z + 0.02, 0.17 + h, 0.22 + h, '#2a1508', 0.6 * clamp01(1 - h / 0.3), 0); } { const m = this.maina.group.position; if (m.y < 1) unders.add(POT.x, 0.011, POT.z, 0.62, 0.62, '#2a1508', 0.55, 0); else unders.add(POT.x, 0.011, POT.z, 0.62, 0.62, '#2a1508', 0.55, 0); } unders.end();
  },

  /**
   * She sits on the rim of the pot, hears him, and flies up on his head, beside the crown; there she does as he does. In
   * step 4 she fetches the welcome garland from the table.
   */
  bird(i, t, clock, step, shake) {
    const o = this.set.position, seat = this.chaal.point('head', -0.252, 0.545, 0.06, B).sub(o), head = 2 * Math.atan2(this.hathi.place.quaternion.y, this.hathi.place.quaternion.w), on = [seat.x, seat.y, seat.z], b = (t - step.beat0) / step.beat, S = step.act === 'swing' ? Math.sin(b * Math.PI / 2) * during(t, step.beat0, step.at.puffs - 0.5, 0.6) : 0, peep = (k) => (some(Math.floor(clock / 1.3), k) - 0.5), face = Math.atan2(-o.x - on[0], 0.22 - o.z - on[2]) + 0.42;
    let pose = { at: on, turn: face + 0.3 * S, look: [0.5 * peep(3) * smooth(((clock / 1.3) % 1) * 7) - 0.25 + 0.8 * S, 0.02 + 0.2 * peep(5), 0.5 * peep(7) + 0.35 * S], bob: nudge((clock % 1.76), 0.1, 0.4) + shake * 0.6, lean: 0.05 * S };
    if (step.act === 'hello') {
      const F = step.at.flies, k = clamp01((t - F) / 1.25), home = [POT.x + 0.09, POT.y + 0.012, POT.z + 0.06]; if (t < F + 1.25) {
        const up = after(t, 0.45, 0.25), start = nudge(t, 1.12, 0.6), e = smooth(k); pose = k <= 0 ? { at: home, turn: mix(0.5, -0.65, after(t, 1.0, 0.22)), look: [0.5 * Math.sin(t * 1.3) * (1 - up) - 0.35 * up, mix(-0.55, 0.45, up), 0.3 * nudge(t, 1.6, 1.0) - 0.2 * nudge(t, 0.5, 0.5)], bob: shake, hop: 0.05 * start, fly: 0.75 * start, beat: t * 9 } : { at: [mix(home[0], on[0], e), mix(home[1], on[1], e) + 0.55 * Math.sin(Math.PI * e), mix(home[2], on[2], e)], turn: mix(-0.65, face, e), fly: Math.min(1, k * 8, (1 - k) * 7), beat: t * 7.5, look: [0, 0.1, 0], lean: 0.25 * Math.sin(Math.PI * k) }; }
    }
    if (step.act === 'home' && b > BRINGS.leaves && b < BRINGS.lands) {
      const G = this.gift ??= onTable(GIFT[0], 0.235, GIFT[1]), over = [on[0] + 0.16, on[1] + 0.42, on[2] + 0.10], way = [[BRINGS.leaves, on, 0], [BRINGS.takes - 0.5, [G[0] - 0.02, G[1] + 0.04, G[2] - 0.13], 0.35], [BRINGS.takes + 0.7, [G[0] - 0.02, G[1] + 0.04, G[2] - 0.13], 0], [BRINGS.drops - 0.2, over, 0.25], [BRINGS.drops + 0.9, over, 0], [BRINGS.lands, on, 0.05]]; let n = 1; while (b > way[n][0]) n += 1; const [b0, p] = way[n - 1], [b1, q, arc] = way[n], k = clamp01((b - b0) / (b1 - b0)), e = smooth(k), still = Math.hypot(p[0] - q[0], p[2] - q[2]) < 0.001, dir = still ? (n < 4 ? 0.1 : face) : Math.atan2(q[0] - p[0], q[2] - p[2]), sits = n === 2;
      pose = { at: [mix(p[0], q[0], e), mix(p[1], q[1], e) + arc * Math.sin(Math.PI * e), mix(p[2], q[2], e)], turn: sits ? 0.1 : dir, fly: sits ? 0.15 * Math.abs(Math.sin(t * 9)) : Math.min(1, n === 1 || n === 3 ? k * 7 + 0.15 : 1, n === 1 || n === 5 ? (1 - k) * 6 + 0.05 : 1), beat: t * 7.5, look: [0, sits ? -0.9 * Math.sin(Math.PI * k) : -0.1, 0], lean: sits ? 0.45 * Math.sin(Math.PI * k) : 0.2 };
    }
    // The chair cries, and she starts; it goes down, and she flutters over him till he sits on the sand. At the goodbye she comes to the child once more, and then flies after him.
    const cries = step.act === 'creak' ? CREAK : step.act === 'together' && b < 60 ? ALL : null; if (cries) {
      for (const c of cries.cries) { const k = nudge(b, c + 0.02, 1.5); pose.hop = (pose.hop ?? 0) + 0.07 * k; pose.fly = Math.max(pose.fly ?? 0, 0.8 * k); pose.beat = t * 9; } const e = during(b, cries.folds + 0.8, cries.lands + 3.2, 1.5); if (e > 0) { pose.at = [on[0] + 0.20 * e, on[1] + (0.36 + 0.03 * Math.sin(t * 5)) * e, on[2] + 0.12 * e]; pose.fly = Math.max(pose.fly ?? 0, Math.min(1, e * 3)); pose.beat = t * 7.5; pose.turn = face; pose.look = [0, -0.35 * e, 0.12 * Math.sin(t * 4)]; pose.lean = 0; }
    }
    if (step.act === 'bye') {
      const from = BYE.goes + 1.5, to = [0.30, 2.34, -2.75], a = clamp01((t - from) / 1.3), z = clamp01((t - from - 3.4) / 1.7), k = smooth(a) * (1 - smooth(z)); if (k > 0) { const back = z > 0, dir = back ? Math.atan2(on[0] - to[0], on[2] - to[2]) : 0.10, own = smooth(back ? z * 5 : 0); pose = { at: on.map((v, n) => mix(v, to[n], k) + (n === 1 ? 0.10 * Math.sin(Math.PI * k) + 0.035 * Math.sin(t * 6) * k : 0)), turn: mix(face, 0.10, smooth(a * 2)) + Math.atan2(Math.sin(dir - 0.10), Math.cos(dir - 0.10)) * own * (1 - smooth((z - 0.8) * 5)), fly: Math.min(1, k * 7), beat: t * 7, look: [0, 0.10, 0.30 * Math.sin(t * 6) * k], lean: 0.10 * k }; }
    }
    // Touched: she spreads her wings and turns round once; the next time she flies a ring over his head.
    for (const q of this.chhua.of('maina', i, t)) { const { a, odd, k: own } = q, [x, y, z] = pose.at, e = own * during(a, 0, 1.8, 0.22); if (odd) { pose.turn += spun(q, (v) => TAU * smooth((v - 0.1) / 1.2)); pose.hop = (pose.hop ?? 0) + own * 0.10 * Math.abs(Math.sin(a * 5.2)) * during(a, 0, 1.3, 0.2); pose.fly = Math.max(pose.fly ?? 0, own * 0.85 * during(a, 0, 1.4, 0.2)); pose.beat = t * 8; } else { const k = smooth(a / 1.8) * TAU; pose.at = [x + own * 0.46 * Math.sin(k), y + own * 0.30 * Math.sin(Math.PI * clamp01(a / 1.8)), z + own * 0.40 * (1 - Math.cos(k))]; pose.turn += spun(q, (v) => TAU * smooth(v / 1.8)); pose.fly = Math.max(pose.fly ?? 0, e); pose.beat = t * 7.5; } pose.look = [0, 0.3, 0.3 * Math.sin(a * 6)]; }
    this.maina.pose(pose); const s = Math.sin(pose.turn), c = Math.cos(pose.turn), down = 0.10 - 0.09 * (pose.lean ?? 0); this.beak = [pose.at[0] + s * 0.17, pose.at[1] + down + (pose.hop ?? 0), pose.at[2] + c * 0.17];
  },
});
void nudge;
