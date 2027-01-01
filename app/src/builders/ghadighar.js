/**
 * "Hickory, dickory, dock": a real little mouse, a tall old pendulum clock and two children in the sitting hall of an old
 * Indian family house. The lines are sung; every act goes by the second its word is sung, and the pendulum by the beat of the song
 * (the plan comes from tools/build/rhymehickory.js, the seconds from tools/build/hickory-times.json and the clips themselves).
 *
 * The hall is in ghadighar-place.js, the clock in -clock.js, all wood in -wood.js, the mouse in -mouse.js, the cat in -cat.js, laddoos, stools
 * and the stroke of the bell in -things.js, the children and grandmother in -kids.js, the game in -khel.js.
 *
 * FLOW. It is one piece, like a small film: everything is a sum of the second of the step, and in the first second of a step it is mixed
 * out of the last step going on (`flow`). So nothing jumps, a pause holds all still, and Back, Next and a photograph always show the same.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { loadOutlines } from './letter3d.js';
import { feel, settle, trail } from './jadu-folk.js';
import { letGo, studioLight } from './finish-kit.js';
import { letPeopleGo } from './manghar-skin.js';
import { CATSEAT, F, HOLE, Hall, ROOM, SIDE, TABLE } from './ghadighar-place.js';
import { BASE, Clock, HOOD, STAR, TOP, TRUNK } from './ghadighar-clock.js';
import { Mouse, Trail } from './ghadighar-mouse.js';
import { Cat } from './ghadighar-cat.js';
import { LADDOO, Laddoo, Stroke, bowl, lunch } from './ghadighar-things.js';
import { Dadi, HallKids } from './ghadighar-kids.js';
import { HallKhel } from './ghadighar-khel.js';
import { onlySeen } from './ghadighar-wood.js';
import { RED, flatWord, lineWord, solidWord } from './bhedbaada-words.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const after = (t, from, over = 0.3) => smooth((t - from) / over), during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };

/** The set stands so much further off than its numbers say; a close moment brings it nearer. */
const BACK = 0.25, FLOW = 1.2, AT = { x: 0.82, z: ROOM.back + 0.29 }, FIVE_TO = 12 + 55 / 60;
/** The words are written on the free wall between the window and the clock. */
const WORD = { x: -0.42, y: 2.1, z: -2.72, hindi: 0.15 };
/** In the lines about the clock the view is on the clock: so much nearer, and so much to the side. While the cards are up it is a step back. */
const CLOCKVIEW = { near: 0.84, side: -0.17 }, GAMEVIEW = { near: 0.75, side: -0.21 };
/** Close to the mouse's hole, low over the floor, while it goes to bed. */
const HOLEVIEW = { near: 2.96, side: -HOLE.x, up: 0.8 };
/** In a headset the room goes a shorter way, slower, and the floor stays where it is: a long glide makes one dizzy. There one can lean in and look down. */
const HOLESOFT = { near: 0.9, side: -HOLE.x * 0.6, up: 0 };
/** Where the mouse sits on the rug, before the foot of the clock; where the bowl of laddoos is; the bell. */
const RUGSPOT = { x: 0.36, z: -2.26 }, BOWL = { x: AT.x + 0.29, z: AT.z + 0.1 }, BELL = [AT.x, F + TOP + 0.19, AT.z + 0.02];
/** Of a solid word only what the child can see is drawn: not its back. */
const front = (m) => { m.traverse((o) => { if (!o.isMesh) return; const g = o.geometry, p = g.getAttribute('position'), n = g.index ? g.index.count : p.count, at = (i) => (g.index ? g.index.getX(i) : i), out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)).sub(a); c.fromBufferAttribute(p, at(i + 2)).sub(a); b.cross(c); const l = b.length(); if (l > 1e-12 && b.z / l > -0.3 && !(o !== m && b.z / l < 0.3)) out.push(at(i), at(i + 1), at(i + 2)); } g.setIndex(out); }); return m; };

/** The second of "one" in step 4. */
const T8 = (c) => c.starts[7], S0 = (c) => c.plan.steps[3].words[3][1];

AFRAME.registerComponent('ghadighar', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 4; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; });
    const root = new THREE.Group(), set = new THREE.Group(); root.add(set); Object.assign(this, { root, set }); this.gone = false; const T = (n, t) => this.starts[n - 1] + t, E = (n, back) => this.starts[n - 1] + this.plan.steps[n - 1].length - back; Object.assign(this, { T, E });
    this.light = studioLight(root, { color: '#ffe6c4', strong: 1, from: [3.6, 3.2, -6.2] }); this.hall = new Hall(set); this.clock = new Clock(set).at(AT.x, AT.z); this.clock.group.position.y = F; this.clock.trim(); this.mouse = new Mouse(set, { cell: 0.0152, lays: 6 }); this.way = this.mouseWay(); this.mouse.ground = (p, now) => this.under(p, now); this.kids = new HallKids(set, this.plan, T, E); this.dadi = new Dadi(set, this.plan, T, E);
    this.cat = new Cat(set); this.cat.group.position.set(CATSEAT.x, F + CATSEAT.h + 0.026, CATSEAT.z); this.cat.group.rotation.y = -0.35; this.cat.trim(); this.stroke = new Stroke(set); this.plate = lunch(); const jar = bowl(); jar.position.set(BOWL.x, F + TOP, BOWL.z); jar.traverse((m) => { if (m.isMesh) onlySeen(m, jar.matrix.makeTranslation(BOWL.x, F + TOP, BOWL.z)); }); set.add(jar, this.plate); this.laddoo = new Laddoo(set, this.laddooWay()); this.game = new HallKhel({ el: this.el, root });
    this.world = { clock: (i, t) => this.starts[i] + t, lang: () => this.spoken(), won: (i) => (this.now?.i === i ? this.game.right < Infinity || !this.game.pats ? this.game.right : this.game.touched('clock') : this.last?.i === i ? this.last.won : Infinity), touched: (what) => this.game.touched(what), cards: () => this.game.at, dock: () => this.plan.steps[5].words[2][1], who: () => (this.dadi.who.group.visible ? this.dadi.who.group.position : null), little: () => ({ x: 0, y: 0, z: 0 }), origin: (i) => this.origin(i), head: (i, t) => this.headOf(this.starts[i] + t), wool: () => null, swing: (clock) => this.swing(clock) };
    this.words = new Map(); loadOutlines().then((font) => {
      if (this.gone) return; for (const { rows, hindi, cap = 0.26 } of this.plan.steps) { const key = rows?.join(' '); if (!key || this.words.has(key)) continue; const g = new THREE.Group(), row = cap * 1.36, parts = rows.map((r, i) => { const m = front(solidWord(font, r, RED, cap)); m.position.y = (rows.length - 1 - i) * row; g.add(m); return m; }), hi = flatWord(hindi, WORD.hindi); hi.position.set(0, -0.2, 0.03); g.add(hi); g.userData = { parts, more: [hi] }; g.visible = false; set.add(g); this.words.set(key, g); }
    });
    this.el.setObject3D('play', root);
  },

  /** Prints, shaders and the game's small pictures are made in the dark, before the first word (get-ready.js). */
  getReady(how) { return getReady(this, how, () => this.game.done); },
  remove() {
    this.gone = true; this.game.remove(); this.cat.remove(); this.stroke.remove(); this.laddoo.remove(); this.dadi.remove(); this.kids.remove(); this.mouse.remove(); this.clock.remove(); this.hall.remove(); this.light.remove();
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) m?.[k]?.dispose?.(); m?.dispose?.(); } });
    letPeopleGo(); letGo(); this.el.removeObject3D('play');
  },
  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },

  tick(time, delta) {
    const number = clamp(stepNumber(), 1, this.plan.steps.length), i = number - 1, step = this.plan.steps[i], t = stepSeconds(), sec = Math.max(0, delta ?? 16) / 1000, clock = this.starts[i] + t, scene = this.el.sceneEl.object3D;
    this.game.portraits(scene, this.el.sceneEl.renderer, this);
    if (this.now && this.now.i !== i) this.last = this.now; const lang = this.spoken(); this.game.see(number, step, t, lang); this.lang = lang; this.now = { i, t, won: this.game.pats ? this.game.touched('clock') : this.game.right }; this.light.tick();
    const view = (what) => this.flow(i, t, (n, at) => this.view(this.plan.steps[n], at)[what]); this.set.position.z = view('near') - BACK; this.set.position.x = view('side'); this.set.position.y = view('up') || 0; this.game.at = [3, 4, 5].includes(number) ? -0.69 : -0.42;
    this.suns ??= { sun: null, fill: null }; this.suns.sun ??= document.querySelector('#sun')?.getObject3D('light'); this.suns.fill ??= document.querySelector('#sun-sky')?.getObject3D('light');
    const eve = this.T(8, 2.9); this.hall.show(clock, this.flow(i, t, (n, at) => { const [a, b] = this.plan.steps[n].day; return mix(a, b, clamp01(at / this.plan.steps[n].length)); }), { ...this.suns, rim: this.light.rim, scene, lamp: 0.02 + 1.2 * after(clock, eve, 0.8) }); this.hall.night(clock - T8(this), after(clock - T8(this), this.plan.steps[7].at.warm, 0.8));
    // The bell: at one o'clock, and in the song at each "one".
    const { T } = this, ones = this.ones ??= [T(4, this.plan.steps[3].words[3][1]), ...this.kids.song(this.plan.steps[6]).filter((l) => l.line === 2).map((l) => T(7, l.words[3][1]))]; let hit = ones[0]; for (const o of ones) if (clock >= o - 0.35) hit = o; const struck = clock - hit, g = this.game, st = g.stars(t), wake = g.right < Infinity ? pop(t, g.right + 1.72, 0.4) : 0, awake = [0, 1, 2, 3, 4].map((n) => (n < st.won ? 1 : n === st.won ? wake : 0));
    this.clock.show({ hours: this.hours(clock), swing: this.swing(clock), struck, clock, shiver: struck > 0 ? Math.exp(-struck * 4.5) : 0, one: after(clock, ones[0], 0.15) * (1 - after(clock, T(5, 0.4), 0.8)) + (i === 6 ? during(clock, hit, hit + 2, 0.2) : 0), awake });
    const z = this.set.position.z, x = this.set.position.x, f = this.clock.flyer, k = st.k, own = AT.x + (Math.min(4, st.won) - 2) * 0.158; f.visible = k > 0 && k < 0.97; if (f.visible) { const e = smooth(k), a = [st.from[0] - x, st.from[1], st.from[2] - z], b = [own, F + STAR.y, AT.z + STAR.z + 0.02]; f.position.set(mix(a[0], b[0], e), mix(a[1], b[1], e) + 0.34 * Math.sin(Math.PI * e), mix(a[2], b[2], e) + 0.2 * Math.sin(Math.PI * e)); f.scale.setScalar(mix(2.0, 1.12, e)); f.rotation.set(0, 0, 9 * (1 - e)); }
    const touch = g.pats ? g.touched('clock') : Infinity; this.stroke.show(clock, struck, BELL, t - touch, (c) => { const a = 0.15 * this.swing(c); return [AT.x + Math.sin(a) * 0.635, F + 1.285 - Math.cos(a) * 0.635, AT.z + 0.2]; }, awake.map((q, n) => [AT.x + (n - 2) * 0.158, F + STAR.y, AT.z + STAR.z, q]));

    this.little(step, i, t, clock); this.puss(i, t, clock); const spot = (w) => { const b = w.group.position, h = w.hips.position; return { x: b.x + h.x, y: b.y + h.y, z: b.z + h.z, turn: 2 * Math.atan2(w.group.quaternion.y, w.group.quaternion.w) + w.body.rotation.y + w.head.rotation.y * 0.7 }; };
    for (const crew of [this.dadi, this.kids]) {
      crew.act(this.plan, i, Math.max(0, t - 0.13), this.world); const was = crew.both.map(spot); crew.act(this.plan, i, t, this.world);
      crew.both.forEach((w, n) => { if (!w.group.visible) return; const now = spot(w), a = was[n], yaw = 2 * Math.atan2(w.group.quaternion.y, w.group.quaternion.w), c = Math.cos(yaw), q = Math.sin(yaw), dx = a.x - now.x, dz = a.z - now.z, turn = Math.atan2(Math.sin(a.turn - now.turn), Math.cos(a.turn - now.turn)), far = Math.hypot(dx, dz) > 0.6 ? 0 : 1; trail(w, { x: (c * dx - q * dz) * far, y: (a.y - now.y) * far, z: (q * dx + c * dz) * far, turn: turn * far }, clock); settle(w); feel(w, sec, clock); w.skinOf.sync(); });
    }
    this.lunch(clock); this.shades(clock); this.write(i, t, clock); this.asks(t, sec, own);
  },

  flow(i, t, of) { const b = t < FLOW ? this.origin(i) : null; return b ? mix(of(b.i, b.t + t), of(i, t), smooth(t / FLOW)) : of(i, t); },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** How much nearer the whole set comes, and how far to the side: slowly, always. */
  view(step, t) {
    const n = step.number, w = step.words, turn = step.yours?.[this.lang] ?? step.yours?.en ?? 99, asks = step.game?.cards ? after(t, turn - 0.5, 2.0) : 0, V = (near, side) => ({ up: 0, near: mix(near, GAMEVIEW.near, asks), side: mix(side, n === 2 || n === 6 ? 0 : GAMEVIEW.side, asks) });
    if (n === 1) return V(mix(0.45, 0.92, after(t, step.at.home - 0.2, 2.0)), 0); if (n === 2) return V(0.92, 0); if (n === 3) { const k = after(t, w[1][1] - 0.1, 2.0); return V(mix(0.92, CLOCKVIEW.near, k), CLOCKVIEW.side * k); }
    if (n === 4) return V(CLOCKVIEW.near, CLOCKVIEW.side); if (n === 5) { const k = after(t, w[2][1], 1.7); return V(mix(CLOCKVIEW.near, 0.8, k), mix(CLOCKVIEW.side, GAMEVIEW.side, k)); } if (n === 6) return V(0.92, 0); if (n === 7) return { near: 0.45, side: 0, up: 0 };
    // Good night: down to the little hole, past the table; and slowly out again. First to the side, then near: so nothing comes close to the eyes.
    const { hole, out } = step.at, soft = !!this.el.sceneEl.renderer?.xr?.isPresenting, H = soft ? HOLESOFT : HOLEVIEW, k = soft ? after(t, hole - 1.4, 3.0) * (1 - after(t, out, 3.0)) : after(t, hole - 0.8, 2.2) * (1 - after(t, out, 2.0)), s = soft ? k : after(t, hole - 1.5, 2.0) * (1 - after(t, out + 0.5, 1.9)); return { near: mix(0.45, H.near, k), side: H.side * s, up: H.up * k };
  },

  /** The pendulum, -1 left to 1 right: it is at an end of its swing on every beat of the line that is sung, and between the lines it runs on evenly. */
  swing(clock) {
    this.beats ??= (() => { const out = []; this.plan.steps.forEach((s, i) => { if (s.beat) out.push([this.starts[i], this.starts[i] + (s.first % (2 * s.beat)), s.beat]); }); return out; })(); const B = this.beats; let k = 0; while (k + 1 < B.length && clock >= B[k + 1][0]) k += 1; const phase = (n) => ((clock - B[n][1]) / B[n][2]) * Math.PI; let p = phase(k);
    // From one line to the next the swing slips softly into the new count.
    if (k > 0 && clock < B[k][0] + 1.2) { const was = phase(k - 1), d = Math.atan2(Math.sin(p - was), Math.cos(p - was)); p = was + d * smooth((clock - B[k][0] + 0.6) / 1.2); } else if (k + 1 < B.length && clock > B[k + 1][0] - 0.6) { const next = phase(k + 1), d = Math.atan2(Math.sin(next - p), Math.cos(next - p)); p += d * smooth((clock - B[k + 1][0] + 0.6) / 1.2); } return -Math.cos(p);
  },
  /** What the clock shows: five to one, creeping; on "struck" the long hand goes, and on "one" it is one. */
  hours(clock) { const { T, plan } = this, [, , struck, one] = plan.steps[3].words, k = clamp01((clock - T(4, struck[1])) / (one[1] - struck[1])), a = 13 - (13 - FIVE_TO) * (1 - (1 - Math.cos(Math.PI * k)) / 2); if (clock < T(7, 0)) return a; return mix(13, 18, smooth((clock - T(7, plan.steps[6].first)) / (plan.steps[6].lastChord - plan.steps[6].first))); },

  /* ---- the mouse ---- */

  /** All its ways, on the film's clock. */
  mouseWay() {
    const { T, plan } = this, { nose, out, home } = plan.steps[0].at, W = (n) => plan.steps[n - 1].words, one = W(4)[3][1], X = AT.x, Z = AT.z, front = [0, 0, 1], y = (h) => F + h, tab = [TABLE.x, TABLE.y, TABLE.z], { hole, bed } = plan.steps[7].at, inBed = { p: [HOLE.x, F + 0.03, ROOM.back - 0.145], yaw: Math.PI }, flat = (x, z) => ({ p: [x, F + 0.014, z] });
    // Up the left edge of the front, where all of it is seen: from the ledge of the foot by the turned column, the moulding, the column of the hood and the cornice to the crown.
    const cx = X - TRUNK.w / 2 + 0.05, hx = X - HOOD.w / 2 + 0.07, b = Z + BASE.d / 2, c = Z + TRUNK.d / 2 + 0.034, h = Z + HOOD.d / 2 + 0.05, foot = { p: [cx, y(BASE.h - 0.1), b + 0.014], n: front, f: [0, 1, 0] }, wood = [
      { p: [cx, y(BASE.h + 0.05), c + 0.055], n: [0, 0.4, 1] }, { p: [cx, y(TRUNK.y + 0.2), c], n: front }, { p: [cx, y(TRUNK.y + TRUNK.h - 0.09), c], n: front }, { p: [cx - 0.02, y(HOOD.y), Z + 0.335], n: [0, -0.3, 1] }, { p: [hx, y(HOOD.y + 0.14), h + 0.01], n: [0, 0.2, 1] }, { p: [hx, y(HOOD.y + HOOD.h - 0.1), h], n: front }, { p: [hx, y(TOP - 0.03), Z + 0.33], n: [0, 0.25, 1] }, { p: [X - 0.31, y(TOP), Z + 0.19], n: [0, 1, 0.15] }];
    const crown = { p: [X - 0.29, y(TOP), Z + 0.12], yaw: -0.12, sit: 1 }, table = { p: tab, yaw: 0, sit: 1 }, away = Math.atan2(cx - TABLE.x, b - TABLE.z), ground = { p: [cx - 0.03, F, b + 0.2], yaw: -0.3 }, rug = { ...flat(RUGSPOT.x, RUGSPOT.z), yaw: -0.05, sit: 1 };
    /** One line: off the table on "ran", onto the clock, up it, on the crown on "clock". `at`: the step; `w`: the six words. */
    const up = (n, w) => [{ from: T(n, w[1][1] + 0.08), to: T(n, w[1][1] + 0.4), how: 'turn', at: { ...table, sit: 0, yaw: away } }, { from: T(n, w[2][1]), to: T(n, w[2][1] + 0.4), how: 'leap', high: 0.3, at: foot }, { from: T(n, w[3][1] + 0.02), to: T(n, w[5][1] + 0.72), by: wood, at: { ...crown, sit: 0, yaw: Math.PI * 0.9 } }, { from: T(n, w[5][1] + 0.76), to: T(n, w[5][1] + 1.06), how: 'turn', at: crown }];
    const fright = (n, at) => ({ from: T(n, at), to: T(n, at + 0.46), how: 'leap', high: 0.17, at: crown }), down = (n, w) => [{ from: T(n, w[1][1]), to: T(n, w[1][1] + 0.34), how: 'turn', at: { ...crown, sit: 0, yaw: 0 } }, { from: T(n, w[2][1] - 0.03), to: T(n, w[3][2] - 0.02), by: [...wood].reverse().concat([{ p: foot.p, n: front }]), at: ground }], hop = (n, at) => [{ from: T(n, at), to: T(n, at + 0.46), how: 'leap', high: 0.42, at: { ...table, sit: 0 } }, { from: T(n, at + 0.5), to: T(n, at + 0.78), how: 'turn', at: table }];
    const S = this.plan.steps[6], lines = [0, 1].map((v) => { let at = v * 20; return [3, 6, 4, 4, 3].map((l) => S.words.slice(at, (at += l))); }), end = S.lastChord;
    return new Trail([
      { p: [HOLE.x + 0.27, F, ROOM.back - 0.26], yaw: -1.2 }, { from: T(1, nose - 0.35), to: T(1, nose + 0.25), at: { p: [HOLE.x, F, ROOM.back - 0.045], yaw: 0 } },
      { from: T(1, out), to: T(1, out + 0.38), at: { ...flat(-0.36, -2.26), yaw: 0.15, sit: 1 } }, { from: T(1, home - 0.72), to: T(1, home - 0.36), by: [flat(-0.2, -1.9)], at: { ...flat(0.03, -1.52), yaw: 0.1 } }, { from: T(1, home - 0.24), to: T(1, home + 0.16), how: 'leap', high: 0.24, at: { ...table, sit: 0 } }, { from: T(1, home + 0.3), to: T(1, home + 0.6), how: 'turn', at: table },
      ...up(3, W(3)), fright(4, one), ...down(5, W(5)), { from: T(5, W(5)[3][2] + 0.04), to: T(5, W(5)[3][2] + 0.4), at: rug },
      ...hop(6, 0.12), ...lines.flatMap(([, u, o, d, k]) => [...up(7, u), fright(7, o[3][1]), ...down(7, d), ...hop(7, k[0][1] + 0.05)]),
      ...up(7, [null, ['', end - 3.1], ['', end - 2.72], ['', end - 2.32], null, ['', end - 1.75]]), fright(7, end - 0.02),
      ...down(8, [null, ['', 0.35], ['', 0.75], ['', 0, 1.75]]), { from: T(8, 1.8), to: T(8, hole - 0.1), by: [flat(0.1, -2.3), flat(-0.4, -2.5)], at: { p: [HOLE.x + 0.01, F, ROOM.back + 0.1], yaw: Math.PI } }, { from: T(8, hole), to: T(8, hole + 0.4), how: 'turn', at: { p: [HOLE.x, F, ROOM.back + 0.06], yaw: 0.06, sit: 1 } },
      { from: T(8, bed), to: T(8, bed + 0.3), how: 'turn', at: { p: [HOLE.x, F, ROOM.back + 0.06], yaw: Math.PI, sit: 0 } }, { from: T(8, bed + 0.32), to: T(8, bed + 0.8), by: [{ p: [HOLE.x, F + 0.045, ROOM.back - 0.07] }], at: inBed }, { from: T(8, bed + 0.86), to: T(8, bed + 1.25), how: 'turn', at: { ...inBed, yaw: 0, sit: 1 } },
    ].sort((a, b2) => (a.from ?? -1) - (b2.from ?? -1)));
  },
  /** How many times larger than in its own hole it is: it grows on its way up, so that it is seen up there. Always slowly, and only while it runs or in a long quiet. */
  large(clock) { const { T, plan } = this, w = (n) => plan.steps[n - 1].words, keys = this.sizes ??= [[T(3, w(3)[2][1]), T(3, w(3)[5][1] + 0.72), 1.65], [T(5, w(5)[2][1]), T(5, w(5)[3][2]), 1.5], [T(6, 0.12), T(6, 0.6), 1.15], [T(7, 0.3), T(7, 3.3), 1.7], [T(8, 0.75), T(8, plan.steps[7].at.hole), 1], [T(8, plan.steps[7].at.bed + 0.1), T(8, plan.steps[7].at.bed + 0.8), 0.8]]; let s = 1; for (const [a, b, to] of keys) s = mix(s, to, smooth((clock - a) / (b - a))); return s; },
  /** Where its head is at a moment. */
  headOf(clock) { const s = this.way.at(clock), q = this.large(clock), u = mix(0.12, 0.2, s.sit) * q, f = mix(0.1, 0.03, s.sit) * q; return { x: s.p.x + s.n.x * u + s.f.x * f, y: s.p.y + s.n.y * u + s.f.y * f, z: s.p.z + s.n.z * u + s.f.z * f }; },
  /** Between its hands, before its breast. */
  held(clock) { const g = this.mouse.group, a = this.heldAt ??= new THREE.Vector3(); void clock; a.set(0, 0.128, 0.098).multiplyScalar(this.mouse.size ?? 1).applyQuaternion(g.quaternion).add(g.position); return a.toArray(); },
  /** The way of the laddoo: out of the bowl at the stroke, along the crown into its hands; down after it; and eaten. */
  laddooWay() {
    const { T, E, plan } = this, one = T(4, plan.steps[3].words[3][1]), w = plan.steps[4].words, top = F + TOP + LADDOO, rug = F + 0.014 + LADDOO, held = (c) => this.held(c), land = T(5, w[3][2]), at8 = plan.steps[7].at;
    return [[-99, [BOWL.x, F + TOP + 0.158, BOWL.z]], [one + 0.22, [AT.x + 0.16, top, AT.z + 0.205], 0.09, 0.42], [one + 0.64, [AT.x - 0.13, top, AT.z + 0.2], 0, 0.8], [one + 1.5, held, 0.05, 0.35], [T(5, w[1][1]) + 0.02, [AT.x - 0.1, top, AT.z + 0.26], 0.02, 0.36], [T(5, w[2][1]) + 0.02, [AT.x - 0.02, rug, AT.z + 0.68], 'fall', 0.95], [land + 0.12, [RUGSPOT.x + 0.2, rug, RUGSPOT.z + 0.13], 0, 0.7], [land + 0.95, held, 0.04, 0.3],
      [T(6, 0.9), held, 0, 1.6, 0.85], [T(6, 2.6), held, 0, 3, 0.62], [E(6, 6), held, 0, 4, 0.4], [E(6, 0.9), held, 0, 0.6, 0.0], [T(8, 0.2), held, 0, 0.3, 0.32], [T(8, at8.hole + 1.2), held, 0, 1.3, 0]];
  },
  /** How high what lies under its tail is, as the mouse sees it: the table, the crown of the clock, or the floor. */
  under(p, now) { if (now.air > 0) return null; if (now.n.y < 0.75) return 0; const q = this.mouse.size ?? 1, a = this.tailAt ??= new THREE.Vector3(); a.copy(p).multiplyScalar(q).applyQuaternion(this.mouse.group.quaternion).add(this.mouse.group.position); const y = this.mouse.group.position.y, high = y > F + TOP - 0.1 ? (Math.abs(a.x - AT.x) < BASE.w / 2 + 0.09 && a.z < AT.z + 0.25 ? F + TOP : F) : y > TABLE.y - 0.05 ? (Math.hypot(a.x - TABLE.x, a.z - TABLE.z) < TABLE.r ? TABLE.y : F) : F + (Math.abs(a.z + 1.62) < 0.86 ? 0.014 : 0); return (high - y) / q; },

  little(step, i, t, clock) {
    const m = this.mouse, { T, E } = this, act = step.act, end = step.length, turn = step.yours?.[this.lang] ?? step.yours?.en ?? end; m.rest(); m.grow(this.large(clock)); m.lays(step.number > 6 || (step.number > 2 && step.number < 7) || t > turn ? 4 : 5);
    // In the long music it dances on the table, in the last bars on the crown: round and round.
    const S = this.plan.steps[6], F0 = S.first, B = S.beat, [d0, d1] = S.music[1].map((q) => T(7, F0 + q * B)), spins = [[d0 + 0.8, d0 + 2.4], [d0 + 3.2, d0 + 4.8], [T(7, S.lastChord - 0.62), T(7, S.lastChord - 0.06)]]; m.spin = (c) => spins.reduce((s, [a, b]) => s + Math.PI * 2 * smooth((c - a) / (b - a)), 0) % (Math.PI * 2);
    m.stand(this.way, clock); const w = m.want, off = this.set.position.z, side = this.set.position.x, lift = this.set.position.y, still = this.way.still(clock), child = (e = 1) => m.look(-side, 1.2 - lift, 0.22 - off, e), { nose, out, home } = this.plan.steps[0].at, s = this.swing(clock); w.wide = 0.25; w.sniff = 0.35; w.joy = 0.3; w.ear = [0.3 * Math.sin(clock * 1.3), 0.3 * Math.sin(clock * 1.1 + 1)];
    const hello = (e, q = 0) => { if (e <= 0) return; const v = Math.sin(t * 9.5); m.hand(q, 0.082, 0.176, 0.045, [0.28 + 0.35 * v, 1, 0.1], [0, 0, 1], { much: e, curl: 0, fan: 0.2 }); w.open = Math.max(w.open, 0.75 * e); w.tall = Math.max(w.tall, 0.6 * e); }, wide = (e) => { for (const q of [0, 1]) m.hand(q, 0.09, 0.165, 0.045, [0.65, 0.9, 0.2], [0, 0, 1], { much: e, curl: 0, fan: 0.25 }); }, dance = (e) => { w.side += 1.0 * s * e; w.roll += 0.2 * s * e; w.tail = Math.max(w.tail, e); }, claps = (e) => { const beat = Math.abs(((clock - T(7, F0)) / B) % 1 - 0.5) * 2, gap = 0.004 + 0.035 * (1 - beat); for (const q of [0, 1]) m.hand(q, gap, 0.125, 0.085, [-0.1, 0.8, 0.6], [-1, 0, 0.1], { much: e, curl: 0, fan: 0.1 }); }, holds = (e, one = false) => { for (const q of one ? [1] : [0, 1]) m.hand(q, 0.027, 0.122, 0.086, [-0.35, 0.35, 0.9], [-1, 0.1, 0], { much: e, curl: 0.2, fan: 0.12 }); };
    const eats = during(clock, T(5, this.plan.steps[4].words[3][2] + 1.5), T(6, 0.1), 0.2) + during(clock, T(6, 1.0), E(6, 0.9), 0.3), has = during(clock, T(4, S0(this) + 1.6), T(5, this.plan.steps[4].words[1][1] + 0.1), 0.25) + during(clock, T(5, this.plan.steps[4].words[3][2] + 1.05), E(6, 0.5), 0.25);
    if (act === 'hello') {
      w.sniff = during(t, nose, out, 0.2) + during(t, out + 0.4, home - 0.8, 0.2) + 0.25; if (t < out) { w.gx = 0.5 * Math.sin((t - nose) * 2.3) * after(t, nose + 0.4, 0.4); w.gy = 0.15; } else child(t < home - 0.7 ? 0.9 : 1); const hi = during(t, home + 0.75, home + 3.0, 0.3); hello(hi); w.joy = mix(w.joy, 0.7, after(t, home + 0.5)); w.roll = 0.12 * Math.sin((t - home) * 3) * hi; w.wide = 0.4;
    }
    if (act === 'tick') {
      const [a, b, c] = step.words; dance(after(t, 0.05, 0.4)); w.joy = 0.6; child(); w.gx += 0.18 * s; w.ear = [0.8 * s, 0.8 * s]; const clap = during(t, c[1] - 0.3, c[1] + 1.25, 0.24), gap = 0.004 + 0.04 * smooth(Math.min(Math.abs(t - c[1] - 0.06), Math.abs(t - c[1] - 0.86)) / 0.22); for (const q of [0, 1]) m.hand(q, gap, 0.125, 0.085, [-0.1, 0.8, 0.6], [-1, 0, 0.1], { much: clap, curl: 0, fan: 0.1 }); w.open = [a, b, c].some(([, p, q]) => t > p && t < q) ? 0.55 + 0.35 * Math.sin(t * 13) : 0;
    }
    if (act === 'up') { const [, mouse, , up, , clk] = step.words, top = clk[1] + 1.05; child(1 - after(t, up[1] - 0.3, 0.2) * (1 - after(t, top - 0.2, 0.3))); w.wide = 1 - after(t, mouse[1] + 0.3, 0.3) * 0.7; w.joy = after(t, top, 0.3) * 0.7; hello(Math.max(during(t, top + 0.1, turn - 0.3, 0.3), during(t, turn + 3, turn + 4.6, 0.3))); w.roll = 0.1 * Math.sin(t * 3) * after(t, top); }
    // ONE: its fur stands up, its eyes grow, it leaps; then comes a laddoo rolling, right into its hands.
    if (act === 'one') { const hit = step.words[3][1], j = during(t, hit - 0.02, hit + 0.8, 0.1); child(1 - 0.8 * during(t, hit + 0.55, hit + 1.7, 0.25)); w.gx = mix(w.gx, 0.95, during(t, hit + 0.55, hit + 1.6, 0.2)); w.gy = mix(w.gy, -0.25, during(t, hit + 0.6, hit + 1.7, 0.2)); w.wide = Math.max(0.3, j); w.flat = j; w.open = 0.9 * j; wide(j); w.joy = 0.7 * after(t, hit + 1.7, 0.4); w.sniff += 0.6 * during(t, hit + 1.6, turn + 2, 0.3); if (t < hit) { w.side = 0.6 * s; w.ear = [0.8, 0.8]; } }
    if (act === 'down') { const land = step.words[3][2]; child(still * after(t, land + 0.35)); w.joy = 0.7; w.gx = mix(w.gx, 0.7, during(t, land + 0.4, land + 1.0, 0.15)); w.gy = mix(w.gy, -0.45, during(t, land + 0.4, land + 1.0, 0.15)); }
    if (act === 'tock') { const [, , c] = step.words; child(still); dance(during(t, 0.7, c[1] + 0.9, 0.3)); w.joy = 0.8; const see = this.world.who(), look = during(t, c[1] + 1.0, c[1] + 2.4, 0.3); if (see && look > 0) m.look(see.x, see.y + 1.4, see.z, look); w.wide = Math.max(w.wide, look); }
    if (eats > 0) { const nib = Math.sin(clock * 21); w.bend = 0.16 * eats; w.wide = Math.max(w.wide, 0.85 * eats); w.gy = mix(w.gy, w.gy - 0.06, eats); w.open = Math.max(w.open, 0.3 * eats * (0.5 + 0.5 * nib)); w.sniff = 0.5; }
    if (act === 'whole') {
      child(still); w.joy = 0.8; dance(still * 0.8); hello(during(t, 0.6, F0 - 0.2, 0.3)); claps(Math.max(during(t, F0, F0 + 4 * B, 0.3), during(clock, d0 + 2.4, d0 + 3.3, 0.25), during(clock, d0 + 4.8, d1, 0.3)) * still); wide(Math.max(during(clock, d0 + 0.6, d0 + 2.5, 0.25), during(clock, d0 + 3.1, d0 + 4.9, 0.25)));
      for (const l of this.kids.song(step)) { if (l.words.some(([, p, q]) => t > p && t < q) && still > 0.5) w.open = 0.5 + 0.35 * Math.sin(t * 13); if (l.line === 2) { const j = during(t, l.words[3][1] - 0.02, l.words[3][1] + 0.7, 0.1); w.wide = Math.max(w.wide, j); w.flat = j; w.open = Math.max(w.open, 0.9 * j); wide(j); } }
      const pose = during(t, S.lastChord - 0.7, S.lastChord + 3.4, 0.2); if (pose > 0) { wide(pose); w.open = 0.9 * pose; w.tall = pose; w.side *= 1 - pose; w.roll *= 1 - pose; } hello(during(t, S.lastChord + 3.4, end + 2, 0.3)); const hit = t - this.game.touched('mouse'); if (hit > 0 && hit < 1.6) { hello(during(hit, 0, 1.6, 0.2)); m.group.position.y += 0.1 * Math.max(0, Math.sin(hit * 7)) * during(hit, 0, 0.9, 0.05); }
    }
    if (act === 'bye') { const { hole, bed, warm } = step.at; child(still); w.joy = 0.7; holds(during(t, 0.4, hole + 2.5, 0.3) * still, true); hello(during(t, hole + 0.4, bed - 0.05, 0.3)); w.tall *= 0.5; w.roll = 0.1 * Math.sin(t * 3) * during(t, hole + 0.5, bed, 0.3);
      // In its bed it takes the hem of the blanket in both hands and pulls it up to its chin; its eyes fall shut, and it sleeps.
      const pull = after(t, warm, 0.8), e = during(t, warm - 0.3, end + 2, 0.28); for (const q of [0, 1]) m.hand(q, 0.05, mix(0.05, 0.115, pull), 0.092, [-0.2, 0.25, 1], [0, -1, 0.1], { much: e, curl: 0.7, fan: 0.05 }); w.lids = after(t, warm + 0.85, 0.4); w.roll += 0.12 * after(t, warm + 0.9, 0.8); w.sniff *= 1 - 0.8 * after(t, warm + 0.9, 0.6); }
    if (has > 0) holds(has * Math.max(still, 0.0)); m.settle(); this.laddoo.show(clock, eats * still, this.held(clock), i === 5 ? TABLE.y : F);
  },
  turnOf(step) { return step.yours?.[this.lang] ?? step.yours?.en ?? step.length; },

  /** The cat: asleep, but for one eye now and then; the bell and grandmother's step wake it a little; in the song its tail beats time. */
  puss(i, t, clock) {
    const { T, E } = this, one = this.ones?.[0] ?? 1e9, seen = this.plan.steps[1].words[2][1], peep = Math.max(during(clock, T(2, seen + 0.2), T(2, seen + 1.7), 0.3), 0.7 * during((clock * 0.083) % 1, 0.4, 0.5, 0.03)), call = this.game.touched('cat'), hit = t - call, lift = Math.max(during(clock, one + 0.12, one + 3.4, 0.35), during(clock, T(6, 1.0), T(6, 5.4), 0.6), during(clock, T(7, 3.4), T(7, this.plan.steps[6].lastChord + 3.6), 0.8) * 0.9, hit > 0 && hit < 2.4 ? during(hit, 0, 2.4, 0.3) : 0), song = i === 6 ? during(clock, T(7, 3.4), E(7, 1), 0.6) : 0, beat = 0.5 - 0.5 * Math.cos(((clock - T(7, this.plan.steps[6].first)) / this.plan.steps[6].beat) * Math.PI * 2);
    this.cat.show({ clock, lift, wake: [Math.max(peep, lift * (0.75 + 0.25 * song)), lift * 0.75], turn: clock > T(6, 1) && clock < T(6, 5) ? 0.35 : clock < one + 4 ? -0.75 : -0.2, beat: 0.2 * lift + song * beat * 0.85, joy: song });
  },
  /** Grandmother's plate: on her two hands, then on the small stool. */
  lunch(clock) {
    const d = this.dadi, p = this.plate, who = d.who; p.visible = who.group.visible; if (!p.visible) return; const put = this.E(6, 2.4), k = smooth((clock - put) / 0.55), a = this.plateAt ??= new THREE.Vector3(); who.body.updateWorldMatrix(true, false); who.body.localToWorld(a.set(0.01, who.torso * 0.56 + 0.028, who.front + 0.2)).sub(this.set.position); p.position.set(mix(a.x, SIDE.x, k), mix(a.y, F + SIDE.h, k) + 0.03 * Math.sin(Math.PI * k), mix(a.z, SIDE.z, k)); p.rotation.set(0.05 * (1 - k), 0.4, 0);
  },
  /** The game: its cards, its bubble, and what can be touched. */
  asks(t, sec, own) {
    const { x, z } = this.set.position, friends = {}, put = (name, p, up, wide, tall, near = 0.2) => { friends[name] = [p.x + x, p.y + up, p.z + z + near, wide, tall]; }; put('girl', this.kids.both[0].group.position, 0.62, 0.5, 1.2); put('boy', this.kids.both[1].group.position, 0.62, 0.5, 1.2); if (this.dadi.who.group.visible) put('dadi', this.dadi.who.group.position, 0.95, 0.55, 1.4); const q = this.mouse.size ?? 1; put('mouse', this.mouse.group.position, 0.13 * q, 0.24 * q, 0.3 * q, 0.15); put('cat', this.cat.group.position, 0.1, 0.5, 0.32, 0.15); put('clock', { x: AT.x, y: F, z: AT.z }, 1.2, 0.86, 2.3, 0.35); this.game.show(t, sec, { friends, to: [own + x, F + STAR.y, AT.z + STAR.z + z + 0.05] });
  },

  /** What stands on the ground darkens it. */
  shades(clock) {
    const u = this.hall.under, c = '#1d0e08', A = this.foot ??= new THREE.Vector3(), z = this.set.position.z, q = this.hall.seat; u.begin();
    for (const [x, zz, w, d, a] of [[AT.x, AT.z, 1.0, 0.72, 0.85], [AT.x, AT.z + 0.14, 0.86, 0.3, 0.6], [q.x, q.z, q.w * 1.12, q.d * 1.25, 0.6], [TABLE.x, TABLE.z, 0.36, 0.36, 0.5], [2.86, -2.55, 0.42, 0.42, 0.6], [-2.95, -2.72, 0.5, 0.5, 0.6], [CATSEAT.x, CATSEAT.z, 0.68, 0.68, 0.75], [SIDE.x, SIDE.z, 0.3, 0.3, 0.6], [3.0, -0.2, 0.52, 0.52, 0.6]]) u.add(x, F + 0.016, zz, w, d, c, a);
    const X0 = this.set.position.x; [...this.kids.both, this.dadi.who].forEach((who, n) => { if (!who.group.visible || who.group.position.z < ROOM.back) return; who.group.updateWorldMatrix(true, true); for (const leg of who.legs) { leg.userData.foot.getWorldPosition(A); const high = Math.max(0, A.y - F - who.ankle); u.add(A.x - X0, F + 0.02, A.z - z + 0.03, 0.17 * (1 + high * 2), 0.24 * (1 + high * 2), c, 0.7 * Math.max(0, 1 - high / 0.24), who.group.rotation.y); } const e = n < 2 ? this.kids.down(n, clock) : 0, p = who.group.position; if (e > 0.1) u.add(p.x, F + 0.019, p.z + 0.06, 0.52, 0.6, c, 0.65 * e, who.group.rotation.y); });
    const s = this.mouse.now; if (s.n.y > 0.9) { const base = s.p.y > F + TOP - 0.05 ? F + TOP : s.p.y > TABLE.y - 0.02 && Math.hypot(s.p.x - TABLE.x, s.p.z - TABLE.z) < TABLE.r ? TABLE.y : F + 0.014, up = Math.max(0, s.p.y - base), a = Math.atan2(s.f.x, s.f.z), q = this.mouse.size ?? 1; u.add(s.p.x, base + 0.004, s.p.z, 0.17 * q * (1 + up), mix(0.27, 0.19, s.sit) * q * (1 + up), c, 0.75 * Math.max(0, 1 - up * 3), a); } const l = this.laddoo.mesh; if (l.visible && l.position.y < F + 0.12) u.add(l.position.x, F + 0.017, l.position.z + 0.01, 0.085, 0.075, c, 0.7); u.end();
  },

  /** The word of the step on the wall. */
  write(i, t, clock) {
    for (const w of this.words.values()) w.visible = false; const lang = this.spoken(), at = (s) => s.wordAt?.[lang] ?? s.wordAt?.en ?? s.wordAt ?? 0.3;
    const say = (s, t, left) => { const gone = s.game?.cards ? Math.max(left, after(t, this.turnOf(s) - 0.6, 0.5)) : left, w = this.words.get(s.rows?.join(' ')), k = 1 - gone, from = at(s); if (!w || t < from || k <= 0.01) return; w.visible = true; w.position.set(WORD.x, WORD.y + 0.01 * Math.sin(clock * 0.9) + 0.12 * gone, WORD.z); w.scale.setScalar(k); w.userData.parts.forEach((m, n) => m.scale.setScalar(Math.max(0.001, pop(t, from + n * (s.apart ?? 0.45), 0.45)))); w.userData.more.forEach((m) => { m.material.opacity = after(t, from + 0.55 * w.userData.parts.length, 0.35) * k; }); };
    const b = this.origin(i); if (b && t < 0.4) say(this.plan.steps[b.i], b.t + t, after(t, 0, 0.35)); say(this.plan.steps[i], t, 0); this.singing(i, t, clock);
  },
  /** The whole song, line by line, written on the wall: what the line is about is red. */
  singing(i, t, clock) {
    const step = this.plan.steps[i]; for (const l of this.lines ?? []) l.visible = false; if (step.act !== 'whole') return; this.lines ??= step.written.map(({ rows, key }) => { const m = lineWord(rows, key, 0.2); this.set.add(m); return m; });
    for (const l of this.kids.song(step)) { const k = during(t, l.from - 0.12, l.to + (l.line === 4 ? 0.9 : 0.12), 0.2); if (k <= 0.01) continue; const m = this.lines[l.line]; m.visible = true; m.material.opacity = k; m.position.set(-0.66, 2.42 + 0.01 * Math.sin(clock), WORD.z + 0.05); if (m.userData.size) { const q = Math.min(1, 1.45 / m.userData.size[0]) * (0.92 + 0.08 * k); m.scale.set(m.userData.size[0] * q, m.userData.size[1] * q, 1); } }
  },
});
