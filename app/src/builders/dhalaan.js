/**
 * "Naming words": a girl walks to school through her hill town a little after sunrise and gathers eight names in her picture album.
 *
 *   dhalaan-basti.js   the square: school, clinic, park   dhalaan-roshni.js  sky, mountains, mist, light      dhalaan-imarat.js  the walls' stuff, the mason
 *   dhalaan-ped.js     trees, grass, flowers              dhalaan-saaj.js    pots, lamps, railings, bell      dhalaan-likha.js   what is written over doors
 *   dhalaan-nazar.js   how the child turns                dhalaan-album.js   the album with its four signs    dhalaan-cheez.js   ball, bag, book, teddy, bell
 *   dhalaan-acts.js    who does what, and when            dhalaan-chhuo.js   what a touch does                dhalaan-khel.js    the questions
 *   dhalaan-tan.js, -chehra.js, -aankh.js, -baal.js, -haath.js, -chaal.js, -log.js, -dhoop.js  people         dhalaan-word.js    the names
 *   dhalaan-janwar.js, -badan.js, -haddi.js, -gati.js, -lom.js  cow and dog
 *
 * Everything is a pure sum of the lesson's clock (lesson-seconds.js), so every headset sees the same; only the answers to a touch go by their own.
 * The plan (words, times, questions) is written by tools/build/namingwords.js: change the lesson there. (dhalaan: a slope.)
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { softDot, sprites } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { iris } from './dhalaan-aankh.js';
import { DOG, Kahani, WHO, kneel } from './dhalaan-acts.js';
import { peck, strut } from './dhalaan-gati.js';
import { Album, KIN } from './dhalaan-album.js';
import { strands } from './dhalaan-baal.js';
import { Basti } from './dhalaan-basti.js';
import { Cheezen } from './dhalaan-cheez.js';
import { Chhuo } from './dhalaan-chhuo.js';
import { HAATH } from './dhalaan-haath.js';
import { letGo } from './dhalaan-imarat.js';
import { Janwar } from './dhalaan-janwar.js';
import { DhalaanKhel } from './dhalaan-khel.js';
import { U as FUR } from './dhalaan-lom.js';
import { EARLY, HIGH, NEARER, VIEWS, seen, viewAt } from './dhalaan-nazar.js';
import { BELL, SWING, inside } from './dhalaan-jagah.js';
import { Khula } from './dhalaan-khula.js';
import { Parda } from './dhalaan-subah.js';
import { Aakash, HOURS, Roshni } from './dhalaan-roshni.js';
import { Vyakti } from './dhalaan-tan.js';
import { Shabd } from './dhalaan-word.js';
import { U, after, blend, clamp, clamp01, drift, during, mix, quiet, smooth, some, spots } from './dhalaan-stuff.js';

const EYE = 1.15, HANDS_SOFT = [[0, 0.16, 0.14, 0.1], [0.02, 0.22, 0.3, 0.16], [0, 0.28, 0.34, 0.18], [0, 0.32, 0.36, 0.2], [-0.03, 0.34, 0.36, 0.2]];
/** Before the child, in the metres of the seat: the word [x, top, z, how wide, how large], the row of cards [x, y, z, how wide]. */
const WORD = { flat: [0.22, 2.71, -1.95, 2.1, 0.9], worn: [0.12, 2.50, -1.95, 1.8, 0.80] }, CARDS = { flat: [0.08, 2.12, -1.7, 1.98], worn: [0.08, 2.06, -1.7, 1.75] };
/** How long a picture is on its way, and how long after the name it starts. */
const LATE = 0.12, FLIGHT = 2.5;

/** Is the lesson showing this thing now? */
const showing = (el) => { for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false; return true; };

AFRAME.registerComponent('dhalaan', {
  schema: { plan: { type: 'string', default: '' }, /** Not the place at all: an empty thing that calls for its own sound at this second of its step. */ call: { type: 'number', default: -1 } },

  init() {
    if (this.data.call >= 0) return; this.plan = JSON.parse(this.data.plan); this.starts = this.plan.steps.reduce((l, s) => [...l, l.at(-1) + s.length], [0]); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set); this.sky = new Aakash(root); this.light = new Roshni(set); this.place = new Basti(set); const here = this.here = new THREE.Group(); here.name = 'dhalaan-here'; set.add(here); this.v3 = new THREE.Vector3();
    this.shared = { iris: iris(), hairs: strands(), sun: new THREE.Vector3(...HOURS.subah.to) }; this.P = Object.fromEntries(WHO.map((who) => [who, new Vyakti(here, who, this.shared)])); for (const p of Object.values(this.P)) p.shown(false); this.A = { gai: new Janwar(here, 'gai'), moti: new Janwar(here, 'moti') }; this.hens = [9, 12].map((own) => new Janwar(here, 'murgi', own)); this.veil = new Parda(root); this.A.moti.size = DOG; this.things = new Cheezen(here, this.place.stuff); this.album = new Album(root, this.place.stuff, this.plan.names);
    this.words = new Shabd(root, this.plan.steps); this.game = new DhalaanKhel({ el: this.el, root, place: () => { const how = this.worn() ? 'worn' : 'flat', [x, y, z, wide] = VIEWS[this.now?.i ?? 0].cards?.[how] ?? CARDS[how]; return { at: [x, y, z], wide }; } }); this.loose = this.game.free = new Khula(this); this.shine = spots(sprites(24, softDot(96), { order: 6, glow: 0.75 })); root.add(this.shine.mesh);
    this.el.setObject3D('play', root); this.touch = new Chhuo(this.el, this); this.loose.wire(this.touch); Promise.all([...Object.values(this.P), ...Object.values(this.A), ...this.hens].map((p) => p.ready)).then(() => { if (!this.gone) this.story = new Kahani(this.plan, this.P, this.A); });
  },
  getReady(how) { if (this.data.call >= 0) return Promise.resolve(); return getReady(this, how, () => Boolean(this.story) && this.place.done && this.words.done && this.album.pics.userData.ready && this.sky.hills.userData.ready && this.sky.sheets.every((m) => m.userData.ready) && WHO.every((n) => this.P[n].map.userData.ready && this.P[n].face.map.userData.ready && this.P[n].face.relief.userData.ready)); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  worn() { return Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); },
  /** The noise's own caller: once, at its second, and not for somebody who comes to the step late. */
  calls() { const late = stepSeconds() - this.data.call; if (!showing(this.el) || late < 0) { this.called = false; return; } if (this.called) return; this.called = true; if (late < 0.4) this.el.emit('performer-calls', { id: this.el.id }); },

  /** The first picture of the last step is already there at the end of the step before: which step is seen, at which second of it, and how thick the mist is before that. */
  early(i, t) { if (i !== this.plan.steps.length - 2) return [i, t, 0]; const S = this.plan.steps[i], u = t - S.length / (S.length > 100 ? 1000 : 1); return u > -EARLY ? [i + 1, u, 0] : [i, t, smooth((u + EARLY + 0.22) / 0.2)]; },
  tick(time, delta) {
    if (this.data.call >= 0) { this.calls(); return; }
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t = stepSeconds(), [I, T, haze] = this.early(i, t), clock = this.clock = this.starts[i] + t, lang = this.spoken(), k = this.peek, worn = this.worn(), sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000); U.beat.value = FUR.beat.value = clock; if (this.now && this.now.i !== i) this.touch.fresh(); this.game.see(i + 1, this.plan.steps[i], t, lang); this.touch.tick(sec);
    const V = this.view = viewAt(I, T, worn, I === 0), at = k?.at ?? [V.x, HIGH[worn ? 'worn' : 'flat'], V.z], turn = k?.turn ?? V.turn, c = Math.cos(turn), n = Math.sin(turn), [px, , pz] = at; this.set.rotation.y = turn; this.set.position.set(-(px * c + pz * n), EYE - at[1], px * n - pz * c); this.root.updateMatrixWorld(true); this.set.getWorldPosition(U.setAt.value); FUR.setAt.value.copy(U.setAt.value);
    const h = HOURS.subah, s = this.story ? (this.state = this.touch.answer(this.plays((this.story.glad = this.loose.glad ?? 0, this.story.worn = worn, this.story.at(I, T, lang)), t))) : null, o = s?.props ?? {}, eye = this.el.sceneEl.camera.getWorldPosition(this.eyeAt ??= new THREE.Vector3()), mid = seen(I, 3.4, 0); this.veil.show(k ? 0 : Math.max(V.veil, haze), h); U.sunTo.value.set(...h.to).applyAxisAngle(this.up ??= new THREE.Vector3(0, 1, 0), turn); this.sky.show(h, eye); this.sky.turn(turn, h); this.shared.sun.set(...h.to); this.place.show(h, o.lamps ?? [0.3, 0.3, 0.3, 0], o, clock); this.light.show(h, this.el.sceneEl.object3D, [mid[0], 1.2, mid[1]], k?.wide ?? 6.2);
    U.front.value.set(eye.x - 0.9 - U.setAt.value.x, eye.y + 0.75 - U.setAt.value.y, eye.z + 0.6 - U.setAt.value.z, h.front ?? 0.75); if (!s) return; if (k?.empty) { for (const w of WHO) s.all[w].here = false; s.beasts = {}; for (const q of ['ball', 'bag', 'teddy', 'book', 'grass']) o[q] = null; } for (const w of k?.hide ?? []) if (s.all[w]) s.all[w].here = false; else s.beasts[w] = null; this.stage(s, clock, worn); this.pecking(clock, k); this.game.show(t, sec); this.loose.show(i, t, lang, worn, sec); this.pages(I, T, o, lang, worn, clock); this.lights(I, T, lang); this.writes(I, T, clock, lang, worn); this.now = { i, t, lang };
  },
  /** What the question does to those who are there: they look at the child and at the cards, and laugh after the right one. */
  plays(s, t) { const G = this.game, m = G.mood(t); if (!G.playing || t < G.yours) return s; for (const n of WHO) { const a = s.all[n]; if (!a.here || !a.near) continue; if (m.to) a.gaze = { mixed: ['child', this.here.worldToLocal(new THREE.Vector3(...m.to)).toArray(), m.ask] }; a.face.browUp = Math.max(a.face.browUp, 0.4 * m.ask); a.roll += 0.04 * m.ask * Math.sin(t * 1.1); if (m.no > 0.001) a.turn += 0.12 * m.no * Math.sin(t * 11); if (m.glad > 0.001) { const q = t - G.right; a.face.laugh = Math.max(a.face.laugh, 0.8 * m.glad); a.face.glad = Math.max(a.face.glad, q > 0.45 && q < 1.0 ? 1 : 0); a.nod += 0.12 * m.glad * Math.max(0, Math.sin(q * 6)); if (n === 'gauri' && !s.props.teddy) a.arms[0].push([m.glad, HAATH.thumb(this.P[n], 0)]); } } if (m.glad > 0.001 && s.beasts.moti) { const p = s.beasts.moti, q = t - G.right; p.head = [p.head[0], p.head[1] + 0.22 * m.glad * Math.sin(q * 8), p.head[2]]; } if (m.glad > 0.001 && s.props.ball && s.i === 8) s.props.ball.at = [s.props.ball.at[0], s.props.ball.at[1] + 0.22 * Math.abs(Math.sin((t - G.right) * 5)) * m.glad, s.props.ball.at[2]]; return s; },

  /** The album: which page shines, which pictures are in it, which one is just flying in. */
  pages(i, t, o, lang, worn, clock) {
    this.loose.lang = lang; const S = this.plan.steps[i], W = (n) => S.at[lang]?.[n] ?? S.at.en[n], G = this.game, big = i === 0 || i === 9, lit = [0, 0, 0, 0], full = [0, 0, 0, 0, 0, 0, 0, 0], hop = [0, 0, 0, 0, 0, 0, 0, 0]; let fly = -1, k = 0;
    if (i === 0) { ['people', 'animals', 'places', 'things'].forEach((n, q) => { lit[q] = during(t, W(n) - 0.08, W(n) + 0.95, 0.16, 0.3); }); }
    else if (i === 9) { const each = W('each'); for (let j = 0; j < 8; j += 1) { full[j] = 1; const e = each[j]; hop[j] = during(t, e - 0.08, e + 0.62, 0.14, 0.26); lit[j >> 1] = Math.max(lit[j >> 1], 0.55 * during(t, e - 0.08, e + 0.72, 0.14, 0.26)); } const e = W('end'); for (let j = 0; j < 8; j += 1) hop[j] = Math.max(hop[j], 0.5 * Math.sin(Math.PI * clamp01((t - e - 0.05 * j) / 0.6))); }
    else { const j = i - 1, N = W('name'), F = N + LATE; for (let q = 0; q < j; q += 1) full[q] = 1; full[j] = after(t, F + FLIGHT - 0.06, 0.12); hop[j] = 0.8 * Math.sin(Math.PI * clamp01((t - F - FLIGHT) / 0.6)); fly = j; k = (t - F) / FLIGHT; lit[j >> 1] = Math.max(during(t, W('kind') - 0.1, N + 0.7, 0.2, 0.5), during(t, F + FLIGHT * 0.7, F + FLIGHT + 1.1, 0.3, 0.5)); if (G.playing && t > G.right) { const q = t - G.right, all = S.asks ?? [j]; lit[j >> 1] = Math.max(lit[j >> 1], during(q, 0.35, 3.0, 0.25, 0.5)); for (const a of all) hop[a] = Math.max(hop[a], 0.9 * Math.abs(Math.sin(Math.PI * clamp01((q - 0.5) / 1.3) * 2))); } }
    for (let q = 0; q < 4; q += 1) { const a = this.touch.page(q); lit[q] = Math.max(lit[q], a.lit); for (const n of [0, 1]) hop[q * 2 + n] = Math.max(hop[q * 2 + n], a.hop[n]); }
    /* from the middle to its side, and back at the end */ const to = VIEWS[i].album, from = i ? VIEWS[i - 1].album : to, m = i === 9 ? 1 : i ? smooth((t - (worn ? 0.2 : 0.1)) / (worn ? 0.01 : 1.2)) : 1, lands = i > 0 && i < 9 ? this.plan.steps[i].at[lang]?.name ?? this.plan.steps[i].at.en.name : 1e6, near = during(t, lands + LATE + FLIGHT * 0.45, lands + LATE + FLIGHT + 1.0, 0.8, 0.9), by = VIEWS[i].near ?? NEARER, p = to.at.map((v, q) => mix(mix(from.at[q], v, m), by.at[q], near)), size = mix(mix(from.size, to.size, m), by.size, near), w = worn ? [i === 5 || i === 6 ? 0.92 : 0.86, 0.90] : [1, 1]; void big; this.loose.pages(i, t, full, hop, lit);
    this.album.show({ on: !this.peek?.empty && !this.peek?.bare, at: [p[0] * w[0], p[1], p[2]], size: size * w[1], open: i === 0 ? after(t, 0.15, 1.1) : 1, lit, full, hop, lang, yaw: 0.16, sway: 0.004 * Math.sin(clock * 0.9) }); this.album.flies(this.peek?.empty || this.peek?.bare ? -1 : fly, this.air(i, worn), k, worn ? 0.30 : 0.42); this.flight = { fly, k };
  },
  /** The breath of light where a pointer rests or a hand has touched. */
  lights(i, t, lang) { const L = this.shine, v = this.lie ??= new THREE.Vector3(); L.begin(); if (i > 0 && i < 9 && !this.peek?.bare && !this.peek?.empty) { /* a small flash round the one who is named */ const q = t - this.story.when(i, 'name', lang) - 0.05, k = q > 0 && q < 0.75 ? smooth(q / 0.12) * (1 - smooth((q - 0.16) / 0.55)) : 0, n = k > 0.01 ? this.named(i) : null; if (n) { v.set(...n[0]); this.here.localToWorld(v); const far = v.distanceTo(this.eyeAt), r = n[1] * (0.75 + 0.9 * clamp01(q / 0.7)); v.lerp(this.eyeAt, -0.3 / far); L.add([v.x, v.y, v.z], [r * 2.6, r * 2.6], [1, 0.86, 0.5, 0.75 * k]); } } for (const th of this.touch.things.values()) { let k = 0.2 * th.warm; const l = th.list.at(-1); if (l) k = Math.max(k, 0.36 * Math.max(0, 1 - (this.touch.now - l.at) / 0.5)); if (k > 0.01 && th.here) { v.copy(th.at).lerp(this.eyeAt, 0.12); L.add([v.x, v.y, v.z], [th.r * 3, th.r * 3], [1, 0.9, 0.66, k]); } } L.end(); },

  /** What is named in step `i`: the middle of it in the metres of the place, and how large it is. */
  named(i) { const s = this.state, o = s.props, one = { 1: () => [[s.all.teacher.way.x, 1.0, s.all.teacher.way.z], 0.8], 2: () => [[s.all.daktar.way.x, 1.0, s.all.daktar.way.z], 0.8], 3: () => [[s.beasts.gai.x, 0.95, s.beasts.gai.z], 0.95], 4: () => [[s.beasts.moti.x, 0.42, s.beasts.moti.z], 0.6], 5: () => [inside('school', [BELL[0], 2.6, BELL[2]]), 2.0], 6: () => [inside('park', [SWING[0], 1.0, SWING[2]]), 1.3], 7: () => [[o.bag.at[0], o.bag.at[1] + 0.26, o.bag.at[2]], 0.5], 8: () => [o.ball.at, 0.5] }[i]; return one ? one() : null; },
  /** Where the picture of step `i` hangs before it flies: free air beside the one who is named. */
  air(i, worn) { const [x, y] = VIEWS[i].air ?? [0.9, 1.7]; return worn ? [x * 0.72, y + 0.10, -1.7] : [x, y, -1.6]; },
  /** Two hens far off, that look for grains between the stones all morning. */
  pecking(clock, peek) { this.hens.forEach((a, n) => { a.space.visible = Boolean(a.built) && !peek?.empty; if (!a.space.visible) return; const [cx, cz, r, own] = [[0.72, -5.75, 0.38, 0], [2.85, -5.5, 0.34, 9]][n], T = clock + own, turn = 5.2, k = Math.floor(T / turn), u = T - k * turn, spot = (q) => [cx + r * Math.cos(some(q, 3 + n) * 6.3), cz + r * Math.sin(some(q, 7 + n) * 6.3)], A = spot(k), B = spot(k + 1), Z = spot(k - 1), yaw0 = Math.atan2(A[0] - Z[0], A[1] - Z[1]), yaw1 = Math.atan2(B[0] - A[0], B[1] - A[1]), far = Math.hypot(B[0] - A[0], B[1] - A[1]), g = smooth((u - 3.4) / 1.8), turned = yaw0 + Math.atan2(Math.sin(yaw1 - yaw0), Math.cos(yaw1 - yaw0)) * smooth((u - 2.5) / 0.9), base = { ...a.STAND, x: mix(A[0], B[0], g), z: mix(A[1], B[1], g), yaw: turned }, pick = during(u, 0.35, 0.85, 0.16, 0.2) + during(u, 1.0, 1.5, 0.16, 0.2) + during(u, 1.75, 2.1, 0.14, 0.2); const p = u > 3.4 ? strut(base, a.home, far * g) : peck(base, clamp01(pick)); a.size = 1.25; a.show(p, { clock: clock + own, far: 2 }); }); },

  /** Places on the animals and things that hands and eyes go to. */
  muzzle() { return this.A.gai.spot('head', [0, 0.99, 1.33]).toArray(); }, brow() { return this.A.gai.spot('head', [0, 1.20, 1.25]).toArray(); }, paw() { return this.A.moti.spot('hoofFR', [-0.065, 0.0, 0.085]).toArray(); },
  toys() { const T = this.things.teddy; T.updateMatrixWorld(true); return this.here.worldToLocal(T.localToWorld(new THREE.Vector3(0, 0.082, 0.062))).toArray(); },
  /** Where the child's eyes are, in the metres of the place. */
  child() { const v = this.eyes ??= new THREE.Vector3(); this.el.sceneEl.camera.getWorldPosition(v); return this.here.worldToLocal(v).toArray(); },
  spot(g, child) { if (g === 'child') return child; if (Array.isArray(g)) return g; if (g === 'album') return this.here.worldToLocal(this.album.group.getWorldPosition(new THREE.Vector3())).toArray(); if (g === 'cow') return this.A.gai.built ? this.A.gai.spot('head', [0.05, 1.25, 1.1]).toArray() : child; if (g === 'dog') return this.A.moti.built ? this.A.moti.spot('head', [0, 0.54, 0.3]).toArray() : child; if (g === 'teddy') return this.toys(); if (g === 'ball' || g === 'bag') { const b = this.state?.props[g]; return b ? [b.at[0], b.at[1] + (g === 'bag' ? 0.35 : 0), b.at[2]] : child; } const p = this.P[g.who]; return p?.headTo && p.group.visible ? p.toRoom(p.onHead(0, 0, 0.4)) : child; },
  spotOf(g, child) { if (g && g.mixed) { const [a, b, k] = g.mixed, u = this.spotOf(a, child), w = this.spotOf(b, child); return u.map((v, q) => mix(v, w[q], k)); } return this.spot(g, child); },
  /** The arm of `who` held out to a place of the square. */
  toward(who, i, to, far) { const p = this.P[who]; return { ...HAATH.show(p, i, p.toOwn(to), far), own: true }; },

  /** Everybody stands as they should: first the animals, then bodies and heads, then the hands, then what the hands hold. */
  stage({ all, props, beasts }, clock, worn) {
    const child = this.child(); for (const n of ['gai', 'moti']) { const a = this.A[n], p = beasts[n]; a.space.visible = Boolean(p) && Boolean(a.built); if (!a.space.visible) continue; p.spot = child; a.glow(0.5 * this.touch.warm(n)); const far = Math.hypot(p.x - child[0], p.z - child[2]); a.show(p, { clock, far: far < 3.7 ? (worn ? 1 : 0) : 2 }); a.body.group.updateMatrixWorld(true); }
    const list = WHO.filter((n) => all[n].here && this.P[n].done); for (const n of WHO) this.P[n].shown(list.includes(n));
    for (const n of list) {
      const s = all[n], p = this.P[n], h = p.info, w = s.way, far = Math.hypot(w.x - child[0], w.z - child[2]); if (s.kneel && s.kneel.k > 0.001) s.perch = kneel(h, s.kneel.k, s.kneel); p.detail(s.near && far < (worn ? 3.3 : 3.4) ? 'near' : far > 5.2 ? 'small' : 'far'); p.lays(s.lay ?? 0, 0.16); p.stands(w.x, w.y, w.z, w.yaw, s.pitch ?? 0); p.sways = s.sways ?? 0.12 * (w.much ?? 0) * Math.sin(clock * 9); const breath = Math.sin(clock * 1.5 + some(n.length, 2) * 6), long = h.hip - h.ankle;
      const feet = w.feet.map((f, j) => { const [x, y, z] = p.toOwn([f.x, f.y, f.z]), turn = f.yaw - w.yaw; return { at: [x, h.ankle + y, z], toe: { yaw: turn, pitch: f.pitch }, knee: [Math.sin(turn) * 0.5 + (j ? -0.08 : 0.08), 0, 1] }; }); let hip = h.hip - s.sink; for (const f of feet) hip = Math.min(hip, f.at[1] + Math.sqrt(Math.max(0.01, (long * 0.996) ** 2 - (f.at[0] - Math.sign(f.at[0]) * h.hx) ** 2 - (f.at[2]) ** 2)));
      p.pose({ hips: { at: s.perch ? s.perch.at : [0, hip, 0], yaw: s.swivel, pitch: s.lean, roll: s.side }, back: { yaw: s.twist, pitch: s.bow + 0.01 * breath, roll: s.tilt }, head: { yaw: s.turn, pitch: s.nod, roll: s.roll }, legs: s.perch ? s.perch.legs : feet, arms: false }); const f = { ...s.face }; f.shut = Math.max(f.shut, this.blink(clock, n)); for (const e of ['glad', 'shut']) f[e] = smooth((clamp01(f[e]) - 0.28) / 0.44); f.shut *= 1 - f.glad; { const open = f.laugh + f.oh + f.kiss; if (open > 1) for (const e of ['laugh', 'oh', 'kiss']) f[e] /= open; f.smile *= 1 - Math.min(1, open); } this.looks(p, s, child, clock, f);
    }
    this.things.show({ ...props, disc: null, grass: null, book: null }, this, list); for (const n of list) { const s = all[n], p = this.P[n]; for (const i of [0, 1]) { let a = this.rests(p, i, clock); for (const [much, how] of s.arms[i]) if (much > 0.002) a = blend(a, this.own(p, i, typeof how === 'function' ? how(this) : how), clamp01(much)); p.reach(i, a); } }
    if (props.disc && this.P.daktar.done) props.disc.at = this.P.daktar.toRoom(this.P.daktar.grip(1)); this.things.show(props, this, list);
  },
  /** An arm that has nothing to do hangs, a little bent. */
  rests(p, i, clock) { const a = p.hang(i); return { ...a, at: [a.at[0], a.at[1] + 0.003 * Math.sin(clock * 1.5), a.at[2]], lift: 0, hand: HANDS_SOFT }; },
  /** How a gesture lies in this person's own space. */
  own(p, i, how) { const { room, own, ...a } = how; a.lift ??= 0; if (own || room) a.elbow ??= p.chestWay(i ? -0.8 : 0.8, -0.8, -0.2); if (own) return a; if (room) return { ...a, at: p.toOwn(a.at), along: p.wayToOwn(a.along), palm: p.wayToOwn(a.palm), elbow: a.elbow }; a.elbow ??= [i ? -0.8 : 0.8, -0.8, -0.2]; return { ...a, at: p.onChest(...a.at).toArray(), along: p.chestWay(...a.along), palm: p.chestWay(...a.palm), elbow: p.chestWay(...a.elbow) }; },
  /** Both eyes on one point; what lies farther to the side the head turns to. */
  looks(p, s, child, clock, face) {
    const to = p.toOwn(this.spotOf(s.gaze, child)), own = p.who.charCodeAt(1), M = this.M ??= new THREE.Matrix4(), v = this.v ??= new THREE.Vector3(), E = p.face.head.eye, see = () => { v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); return [E.at[0], -E.at[0]].map((x) => { const c = Math.max(0.6, v.z - E.at[2]); return [Math.atan2(v.x - x, c), Math.atan2(v.y - E.at[1], Math.hypot(v.x - x, c))]; }); }, soft = (x, m) => m * Math.tanh(x / m); v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); const yaw = Math.atan2(v.x, v.z), up = Math.atan2(v.y, Math.hypot(v.x, v.z)), front = 1 - smooth((Math.abs(yaw) - 2.3) / 0.7), turn = front * clamp((yaw - soft(yaw, 0.2)) * s.follow, -1.15, 1.15), nod = clamp(-(up - soft(up, 0.14)) * s.follow * (up < 0 ? s.stoop : 1), -0.5, 0.55); p.nod({ yaw: s.turn + turn + 0.012 * drift(clock * 0.8, own), pitch: s.nod + nod + 0.01 * drift(clock, own + 1), roll: s.roll });
    const [l, r] = see(), mid = (l[0] + r[0]) / 2, high = (l[1] + r[1]) / 2, apart = clamp((r[0] - l[0]) / 2, -0.02, 0.13), x = front * soft(mid, 0.34) + 0.005 * drift(clock * 3.1, own), y = soft(high, 0.24) + 0.003 * drift(clock * 2.7, own + 2); p.feel(face, [[x - apart, y], [x + apart, y]], 0);
  },
  blink(clock, who) { const own = who.length * 1.3 + who.charCodeAt(0) * 0.37, beat = 3.1 + 0.9 * some(who.charCodeAt(1), 5), n = Math.floor((clock + own) / beat), at = (clock + own) - n * beat - 0.8 * some(n, 9); return at < 0 || at > 0.24 ? 0 : at < 0.08 ? smooth(at / 0.08) : 1 - smooth((at - 0.1) / 0.14); },
  /** Where the name stands: always the same place in the free sky, but where the roof of the school is there. */
  wordAt(i, worn) { const [x, y, z, wide, size] = WORD[worn ? 'worn' : 'flat'], own = VIEWS[i].word; return [own ? own[worn ? 1 : 0] : x, y, z, wide, size]; },
  writes(i, t, clock, lang, worn) { const W = this.words, Q = i === 9 ? this.plan.steps[9].loose.from - 0.5 : this.story.asks(i, lang), name = this.story.when(i, 'name', lang); W.begin(); if (i === 9 && !this.peek?.empty && !this.peek?.bare) { const e = this.plan.steps[9].at[lang]?.each ?? this.plan.steps[9].at.en.each, j = e.findLastIndex((v) => t >= v - 0.06); if (j >= 0 && t < name - 0.1) W.say(j + 1, e[j] - 0.06, t, 0, WORD[worn ? 'worn' : 'flat'], clock, 0.22); } if (!this.peek?.empty && !this.peek?.bare && t < Q + 0.6) W.say(i, Math.max(0.4, name - 0.06), t, after(t, Q, 0.45), this.wordAt(i, worn), clock); },
  remove() { this.gone = true; if (this.data.call >= 0) return; this.touch.remove(); this.loose.remove(); this.veil.remove(); for (const a of this.hens) a.remove(); this.game.remove(); this.shine.mesh.geometry.dispose(); this.shine.mesh.material.uniforms.map.value.dispose(); this.shine.mesh.material.dispose(); this.things.remove(); this.album.remove(); for (const p of Object.values(this.P)) p.remove(); for (const a of Object.values(this.A)) a.remove(); letGo(this.here); this.place.remove(); this.light.remove(); this.sky.remove(); this.words.remove(); for (const m of [this.shared.iris, this.shared.hairs]) m.dispose(); void KIN; void quiet; this.el.removeObject3D('play'); },
});
