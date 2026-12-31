/**
 * "My home": Meena shows her house. Its whole front opens like a cupboard, and in each of its four rooms somebody of her family is at home.
 *
 *   gharaunda-makaan.js  the house and how it opens   gharaunda-kamre.js   the four rooms          gharaunda-bagiya.js  garden, lane, neighbours
 *   gharaunda-chulha.js  stove, fire, pot and roti    gharaunda-roshni.js  sky and hours           gharaunda-dhoop.js   the light in the rooms
 *   gharaunda-dhatu.js   steel, clay, wood, cloth     gharaunda-rang.js    painted tiles           gharaunda-acts.js    who does what, and when
 *   gharaunda-tan.js     a body, bones and hands      gharaunda-chehra.js, -aankh.js, -baal.js     face, eyes, hair     gharaunda-haath.js  gestures
 *   gharaunda-word.js    the names of the rooms       gharaunda-khel.js    the cards               gharaunda-chhuo.js   what a touch does
 *
 * Everything is a pure sum of the lesson's clock (lesson-seconds.js), so every headset sees the same; only the answers to a touch go by their own.
 * The plan (words, times, order) is written by tools/build/myhome.js: change the lesson there. (gharaunda: the small house children build of clay.)
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { softDot, sprites } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { iris } from './gharaunda-aankh.js';
import { BABY_Z, Kahani, PAD, WHO, cushionAt } from './gharaunda-acts.js';
import { strands } from './gharaunda-baal.js';
import { Bagiya } from './gharaunda-bagiya.js';
import { Chhuo } from './gharaunda-chhuo.js';
import { BOARD, PATILA, STOVE, TAWA_IN } from './gharaunda-chulha.js';
import { dhatu } from './gharaunda-dhatu.js';
import { HOUSE, inHouse } from './gharaunda-dhoop.js';
import { HAATH } from './gharaunda-haath.js';
import { Kamre, PLACE, WINDOWS } from './gharaunda-kamre.js';
import { GharKhel } from './gharaunda-khel.js';
import { Makaan } from './gharaunda-makaan.js';
import { motifs, tiles } from './gharaunda-rang.js';
import { Saaman, THINGS } from './gharaunda-saaman.js';
import { Aakash, HOURS, Roshni } from './gharaunda-roshni.js';
import { Vyakti } from './gharaunda-tan.js';
import { Shabd } from './gharaunda-word.js';
import { U, after, blend, clamp, clamp01, drift, mix, quiet, smooth, some, spots } from './gharaunda-stuff.js';

const [F0, F1] = HOUSE.floor, EYE = 1.15, mirror = (h) => ({ ...h, to: [-h.to[0], h.to[1], h.to[2]] });
/**
 * For each step: which rooms are drawn, whether the child stands in one, the hour; `flat` and `worn`: where the child's eyes are, on a flat screen and in a headset;
 * `word` and `cards`: where they stand before the child ([x, top, z, how wide, how large], [x, y, z, how wide]); `air`: the light from all sides in the room; `key`: the
 * soft light from the child's side ([x, y, z, how strong]); `round`: what the shadows are thrown round, and how wide.
 */
const VIEWS = [
  { inside: null, hour: HOURS.morning, flat: [0, 1.4, 0.9], worn: [0, 1.4, 0.9], word: [0, 2.7, -1.9, 1.05, 0.72], wornWord: [0, 2.74, -1.9, 1.05, 0.72], air: [0.72, 0.68, 0.62], round: [0, 1.4, -5.0], wide: 5.6 },
  { inside: 'kitchen', hour: HOURS.day, flat: [-1.76, F0 + 1.1, -7.26], worn: [-1.8, F0 + 1.16, -6.8], near: [-1.8, F0 + 1.07, -7.42], word: [-0.92, 2.64, -1.9, 1.05, 0.9], cards: [-1.05, 1.68, -1.9, 1.86], wornCards: [-0.82, 1.5, -1.9, 1.86], air: [0.62, 0.55, 0.45], key: [-1.0, F0 + 1.75, -7.0, 1.15], round: [-1.65, F0 + 0.9, -8.3], wide: 1.5 },
  { inside: 'bedroom', hour: HOURS.evening, moon: [0.9, 0.42], flat: [-1.9, F1 + 0.99, -8.42], wornMoon: [0.66, 0.22], worn: [-2.08, F1 + 1.14, -7.89], word: [-1.25, 2.42, -1.9, 1.1, 0.9], cards: [-1.05, 1.95, -1.9, 1.86], wornCards: [-0.82, 1.62, -1.9, 1.86], front: [-1.3, F1 + 1.3, -7.2, 0.9], air: [0.5, 0.48, 0.66], key: [-1.0, F1 + 1.6, -7.8, 0.42], round: [-1.65, F1 + 0.8, -9.1], wide: 1.5 },
  { inside: 'bathroom', hour: mirror(HOURS.day), flat: [1.44, F1 + 0.66, -7.7], worn: [1.36, F1 + 0.9, -7.38], wornWord: [-0.66, 2.52, -1.9, 1.1, 0.8], word: [-0.74, 2.62, -1.9, 1.1, 0.86], cards: [-1.05, 1.8, -1.9, 1.86], wornCards: [-0.82, 1.6, -1.9, 1.86], air: [0.72, 0.76, 0.76], key: [2.2, F1 + 1.6, -7.2, 1.1], round: [1.65, F1 + 0.6, -8.6], wide: 1.5 },
  { inside: 'sitting', hour: mirror(HOURS.day), flat: [1.52, F0 + 0.6, -8.5], worn: [1.38, F0 + 0.6, -8.08], word: [-1.25, 2.44, -1.9, 1.1, 0.9], wornWord: [-1.12, 2.36, -1.9, 1.1, 0.85], cards: [-1.05, 1.95, -1.9, 1.86], wornCards: [-0.82, 1.62, -1.9, 1.86], front: [1.4, F0 + 1.3, -7.2, 0.9], air: [0.62, 0.6, 0.5], key: [2.2, F0 + 1.6, -7.8, 1.0], round: [1.65, F0 + 0.8, -8.9], wide: 1.5 },
  { inside: null, hour: HOURS.dusk, flat: [0, 1.36, 1.2], worn: [0, 1.36, 1.3], word: [0, 2.68, -1.9, 1.2, 0.68], wornWord: [0, 2.72, -1.9, 1.1, 0.66], cards: [-1.05, 1.86, -1.9, 1.86], wornCards: [-0.82, 1.68, -1.9, 1.86], front: [-1.5, 2.2, 3.0, 1.2], air: [0.5, 0.46, 0.5], round: [0, 1.2, -5.0], wide: 5.0 },
];
const WINDOW_GLOW = [[-1.75, 1.0, 2.3, 1.9], [2.15, 1.0, 1.9, 1.9], [-1.72, 3.2, 2.3, 1.9], [1.75, 3.45, 1.6, 1.6]];
const HANDS_SOFT = [[0, 0.16, 0.14, 0.1], [0.02, 0.22, 0.3, 0.16], [0, 0.28, 0.34, 0.18], [0, 0.32, 0.36, 0.2], [-0.03, 0.34, 0.36, 0.2]];

AFRAME.registerComponent('gharaunda', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); this.starts = this.plan.steps.reduce((l, s) => [...l, l.at(-1) + s.length], [0]); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set);
    this.maps = [U.tiles.value = tiles(), motifs()]; this.stuff = dhatu(); this.both = dhatu({ side: THREE.DoubleSide }); this.paint = inHouse(new THREE.MeshStandardMaterial({ map: this.maps[1], transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: 0.4 }));
    this.sky = new Aakash(root); this.light = new Roshni(set); this.house = new Makaan(set, this.stuff, this.paint); this.garden = new Bagiya(set, this.stuff, this.paint, { at: this.house.pots, on: this.house.halves[0].children[0] }); this.garden.hang(this.both); this.rooms = new Kamre(set, this.stuff, this.both); this.things = new Saaman(set, this.stuff, this.both); this.lamps = [0, 0, 0, 0];
    this.shared = { iris: iris(), hairs: strands(), sun: new THREE.Vector3(...HOURS.morning.to) }; this.P = Object.fromEntries(WHO.map((who) => [who, new Vyakti(set, who, this.shared)])); for (const p of Object.values(this.P)) p.shown(false);
    this.words = new Shabd(root, this.plan.steps); this.game = new GharKhel({ el: this.el, root, place: () => { const worn = this.el.sceneEl.renderer?.xr?.isPresenting, V = this.view, [x, y, z, wide] = (worn ? V?.wornCards : V?.cards) ?? [-1.2, 1.4, -1.9, 1.2]; return { at: [x, y, z], wide }; } }); this.shine = spots(sprites(12, softDot(96), { order: 6, glow: 0.75 })); root.add(this.shine.mesh);
    this.lid = quiet(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(0.05, 0.025, 0.015, k); }', transparent: true, depthTest: false, depthWrite: false }))); this.lid.frustumCulled = false; this.lid.renderOrder = 99; this.lid.visible = false; root.add(this.lid);
    this.was = {}; this.el.setObject3D('play', root); this.touch = new Chhuo(this.el, this); Promise.all(Object.values(this.P).map((p) => p.ready)).then(() => { if (!this.gone) { this.story = new Kahani(this.plan, this.P); this.rooms.rooms.bathroom.bath.tufted(this.P.raju, this.stuff); } });
  },
  getReady(how) { return getReady(this, how, () => Boolean(this.story) && this.words.done && Boolean(this.game.map.userData.ready) && this.maps.every((m) => m.userData.ready) && this.sky.sheets.every((m) => m.userData.ready) && WHO.every((n) => this.P[n].map.userData.ready && this.P[n].face.map.userData.ready && this.P[n].face.relief.userData.ready)); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },

  tick(time, delta) {
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t = stepSeconds(), clock = this.starts[i] + t, lang = this.spoken(), V = this.view = VIEWS[i], worn = this.el.sceneEl.renderer?.xr?.isPresenting, sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000); U.beat.value = clock; if (this.now && this.now.i !== i) { this.touch.fresh(); this.sent = null; }
    /* where the child stands; the way to another room is made in a blink */ const at = this.peek?.at ?? (worn ? V.worn : V.near ? V.flat.map((v, j) => mix(v, V.near[j], smooth(t / 3.4))) : V.flat); this.set.position.set(-at[0], EYE - at[1], -at[2]); this.root.rotation.y = this.peek?.turn ?? 0; this.root.updateMatrixWorld(true); this.set.getWorldPosition(U.setAt.value); const L = this.plan.steps[i].length, dark = this.peek ? 0 : Math.max(/* the voice may already speak: never more than a shadow here */ i > 0 ? 0.36 * (1 - smooth(t / 0.3)) : 0, smooth((t - L + 0.2) / 0.2) * (i < 5 ? 1 : 0)); this.lid.visible = dark > 0.002; this.lid.material.uniforms.k.value = dark;
    this.touch.tick(sec); this.game.see(i + 1, this.plan.steps[i], t, lang); const s = this.story ? (this.state = this.touch.answer(this.plays(this.story.at(i, t, lang), t))) : { all: null, props: { opens: [0, 0], door: 0, lit: [0, 0, 0, 0] } }; U.wind.value = 1 + 2.2 * (s.props.leaf ?? 0); if (this.peek?.empty && s.all) for (const n of WHO) s.all[n].here = false; if (this.peek?.opens !== undefined) { s.props.opens = [this.peek.opens, this.peek.opens]; s.props.door = this.peek.opens > 0 ? 1 : 0; } if (this.peek?.lit) s.props.lit = this.peek.lit; this.place(V, s.props, clock, t); if (!s.all) return; this.stage(s, clock); this.game.show(t, sec); this.lights(clock); this.writes(i, t, clock, lang); this.now = { i, t, lang };
  },
  /** The house, its rooms, the light, and what moves in them. */
  place(V, o, clock, t) {
    const inside = V.inside, { house, rooms, garden } = this; house.opens(...o.opens); house.door(o.door); house.within(Boolean(inside), Math.min(...o.opens) > 0.93); rooms.show(inside); garden.near.visible = !inside; garden.sways(clock, o.swing ?? 0); garden.group.visible = inside !== 'bedroom'; /* only stars in her window */ this.sky.u.moon.value.set(...((this.el.sceneEl.renderer?.xr?.isPresenting ? V.wornMoon : V.moon) ?? [0.566, 0.308]), 0); this.sky.show(V.hour, this.el.sceneEl.camera.getWorldPosition(this.eyeAt ??= new THREE.Vector3())); this.light.show(V.hour, this.el.sceneEl.object3D, V.round, V.wide); this.shared.sun.set(...V.hour.to);
    U.lit.value.set(...o.lit); U.indoors.value = inside ? (inside.startsWith('b') ? 2 : 1) : 0; U.air.value.set(...V.air); U.key.value.set(...(V.key ?? [0, 0, 0, 0])); U.front.value.set(...(V.front ?? [0, 0, 0, 0])); const w = inside && WINDOWS[inside]; if (w) { U.win.value.set(...w.z, ...w.y); U.winX.value = w.x; } else { U.win.value.set(1, 1, 1, 1); }
    const K = rooms.rooms.kitchen; if (K.group.visible) { const [sx, sy, sz] = PLACE.stove, [bx, by, bz] = PLACE.board, T = PLACE.counter.top, f = o.flame ?? 1; K.fires[0].show(1, 0.75, 1); K.fires[1].show(1, f, 1); U.fire.value.set(sx + STOVE.burners[1], sy + STOVE.top + 0.028, sz + STOVE.at + 0.03, 0.35 + 0.5 * f + 0.05 * Math.sin(clock * 23)); K.stove.knobs[0].rotation.y = -1.45 * (o.turn ?? 1); K.stove.knobs[1].rotation.y = -1.1; K.roti.mesh.position.set(sx + STOVE.burners[1], T + STOVE.rest + TAWA_IN.y + 0.0006, sz + STOVE.at); K.roti.rolled(1, 0.103); K.roti.noPin(); K.roti.heat({ puff: o.puff, blister: o.blister, cook: o.cook, under: 0.6, stir: 1 });
      K.dough.mesh.position.set(bx, by + BOARD.top + 0.0004, bz); K.dough.rolled(o.dough, 0.1); K.dough.heat({}); if (o.pin) { const [x, y, z, turn, spin] = o.pin; K.pin.position.set(x, y, z); K.pin.rotation.set(0, turn, 0); K.pin.turning.rotation.x = spin; K.dough.pin(z - bz, y - by - BOARD.top, turn); } else K.dough.noPin(); const m = o.steam ?? 1; K.steam[0].mesh.position.set(sx + STOVE.burners[0], T + STOVE.rest + PATILA.tall - 0.02, sz + STOVE.at); K.steam[0].show(clock, Math.min(1, 0.72 * m), { grown: 1.2, lean: 0.03 }); K.steam[1].mesh.position.set(sx + STOVE.burners[1], T + STOVE.rest + 0.03, sz + STOVE.at); K.steam[1].show(clock + 3, 0.34 * clamp01((o.blister ?? 0)), {}); } else U.fire.value.w = 0;
    const B = rooms.rooms.bedroom; if (B.group.visible) { B.quilt.morphTargetInfluences[0] = Math.min(1, (o.lies ?? 0) * 1.7); B.quilt.visible = Boolean(o.bed) && !this.peek?.empty; B.flat.visible = !B.quilt.visible; B.draws(o.curtain ?? 0); const l = o.lit[2]; B.shade.material.color.setRGB(0.42 + 0.58 * clamp01(l), 0.33 + 0.36 * clamp01(l), 0.24 + 0.12 * clamp01(l)); } const S = rooms.rooms.bathroom; const bath = o.bath; if (S.group.visible && bath) { const m = o.mug; S.mug.position.set(...m.at); S.mug.rotation.set(0, 0.2, -m.tilt); const lip = [m.at[0] + Math.sin(m.tilt) * 0.092 + Math.cos(m.tilt) * 0.036, m.at[1] + Math.cos(m.tilt) * 0.092 - Math.sin(m.tilt) * 0.036, m.at[2]]; this.wet = { ...bath, bubbles: (bath.bubbles ?? 1) * (0.75 + (bath.fizz ?? 0)), pour: bath.pour ? { ...bath.pour, from: lip } : null, clock }; } else this.wet = null; const Z = rooms.rooms.sitting; if (Z.group.visible && o.cushion) { const [x, y, z] = cushionAt(o.cushion), [sx, , sz] = PLACE.sofa, a = smooth(clamp01(o.cushion.up / 0.42)); Z.cushion.position.set(sx + x, F0 + PAD + y, sz + BABY_Z + z); Z.cushion.rotation.set(mix(-0.35, -0.08, a), mix(0.35, 0, a), 0); } this.things.group.visible = !inside && Boolean(o.things); if (o.things) this.things.show(o.things); void t;
  },
  /** What the question does to them: they look at the child and at the cards, and laugh after the right one. */
  plays(s, t) { const m = this.game.mood(t), i = s.i, R = this.game.playing ? this.game.right : Infinity; if (i > 0 && i < 5 && t > R) this.lamps[[0, 0, 2, 3, 1][i]] = 1;
    /* the evening: windows that were answered are bright at once, the others one after the other; what goes home lights its room once more */ if (s.props.things) { const L = this.plan.steps[5].length; if (!(t >= (this.sentAt ?? 0))) this.sent = null; this.sentAt = t; this.sent ??= [Infinity, Infinity, Infinity]; /* the pillow goes when the cards have gone; pot and towel when a child touches them, else by themselves */ THINGS.forEach((h, j) => { const from = j ? Math.min(this.sent[j], L - 5 + j) : R + 1.75; s.props.things[j].k = clamp01((t - from) / 1.15); if (j && t < from && t > R + 2.9) s.props.things[j].hop = 0.07 * Math.abs(Math.sin((t - R - 2.9) * 3.4 + j * 1.2)); }); s.props.lit = this.lamps.map((v, j) => { const k = THINGS.findIndex((h) => h.lamp === j), there = k < 0 ? 0 : after(s.props.things[k].k, 0.86, 0.14); return Math.max(v, after(t, 2.6 + 0.55 * j, 0.3)) * 1.35 + 0.8 * there * (1 - after(s.props.things[Math.max(0, k)].k, 1.1, 1)); }); } if (!this.game.playing || t < this.game.yours) return s; for (const n of WHO) { const a = s.all[n]; if (!a.here || !a.near) continue; if (m.to) a.gaze = { mixed: ['child', this.set.worldToLocal(new THREE.Vector3(...m.to)).toArray(), m.ask] }; a.face.browUp = Math.max(a.face.browUp, 0.4 * m.ask); a.roll += 0.04 * m.ask * Math.sin(t * 1.1); if (m.no > 0.001) a.turn += 0.12 * m.no * Math.sin(t * 11); m.glad *= 1 - (s.props.lies ?? 0); m.ask *= 1 - (s.props.lies ?? 0); if (m.glad > 0.001) { const q = t - this.game.right; a.face.laugh = Math.max(a.face.laugh, 0.8 * m.glad); a.face.glad = Math.max(a.face.glad, q > 0.45 && q < 1.0 ? 1 : 0); a.roll += 0.06 * m.glad * Math.sin(q * 7); if (n !== 'mother' && i !== 3) { const j = i === 4 ? 0 : 1; a.arms[j].push([m.glad, HAATH.wave(this.P[n], j, t)]); } } } return s; },
  /** The breath of light where a pointer rests or a hand has touched. */
  lights() { const L = this.shine, v = this.lie ??= new THREE.Vector3(); L.begin(); for (const th of this.touch.things.values()) { let k = 0.2 * th.warm; const l = th.list.at(-1); if (l) k = Math.max(k, 0.36 * Math.max(0, 1 - (this.touch.now - l.at) / 0.5)); if (k > 0.01 && th.here) { v.copy(th.at).lerp(this.eyeAt, 0.12); L.add([v.x, v.y, v.z], [th.r * 3, th.r * 3], [1, 0.9, 0.66, k]); } } if (this.now?.i === 5) /* the light of a window lies in the evening air before it */ WINDOW_GLOW.forEach(([x, y, w, h], j) => { const k = 0.34 * clamp01(U.lit.value.getComponent(j)), o = this.set.position; if (k > 0.01) L.add([o.x + x, o.y + y, o.z - 6.3], [w, h], [1, 0.66, 0.28, k]); }); L.end(); },

  /** Where the child's eyes are, in the metres of the house. */
  child() { const v = this.eyes ??= new THREE.Vector3(); this.el.sceneEl.camera.getWorldPosition(v); return this.set.worldToLocal(v).toArray(); },
  /** A place somebody looks at: 'child', a place, or somebody's face. */
  spot(g, child) { if (g === 'child') return child; if (Array.isArray(g)) return g; const p = this.P[g.who]; return p?.headTo && p.group.visible ? p.toRoom(p.onHead(0, 0, 0.4)) : child; },
  spotOf(g, child) { if (g && g.mixed) { const [a, b, k] = g.mixed, u = this.spot(a, child), w = this.spot(b, child); return u.map((v, q) => mix(v, w[q], k)); } return this.spot(g, child); },
  /** The arm of `who` held out to a place in the room. */
  toward(who, i, to, far) { const p = this.P[who]; return { ...HAATH.show(p, i, p.toOwn(to), far), own: true }; },

  /** Everybody stands, sits or lies as they should: first bodies and heads, then the hands. */
  stage({ all }, clock) {
    const child = this.child(), list = WHO.filter((n) => all[n].here && this.P[n].done); for (const n of WHO) this.P[n].shown(list.includes(n)); if (!list.includes('raju')) { const b = this.rooms.rooms.bathroom.bath; b.foam.visible = b.stream.visible = false; }
    for (const n of list) {
      const s = all[n], p = this.P[n], h = p.info, w = s.way, far = Math.hypot(w.x - child[0], w.z - child[2]); p.detail(s.near ? 'near' : far > (this.now?.i === 5 ? 2.6 : 5.5) ? 'small' : 'far'); p.stands(w.x, w.y, w.z, w.yaw); const breath = Math.sin(clock * 1.5 + some(n.length, 2) * 6), sit = n === 'baby' ? s.seat : 0, long = h.hip - h.ankle;
      const feet = w.feet.map((f, j) => { const [x, y, z] = p.toOwn([f.x, f.y, f.z]), turn = f.yaw - w.yaw; return { at: [x, h.ankle + y, z], toe: { yaw: turn, pitch: f.pitch }, knee: [Math.sin(turn) * 0.5 + (j ? -0.08 : 0.08), 0, 1] }; }); let hip = h.hip - s.sink; for (const f of feet) hip = Math.min(hip, f.at[1] + Math.sqrt(Math.max(0.01, (long * 0.996) ** 2 - (f.at[0] - Math.sign(f.at[0]) * h.hx) ** 2)));
      const at = s.perch ? s.perch.at : sit ? [0, 0.508 - s.sink, -0.17] : [0, hip, 0], legs = s.perch ? s.perch.legs : sit ? [1, -1].map((x) => ({ at: [x * 0.043, 0.485, 0.05], toe: { yaw: x * 0.3, pitch: -0.5 }, knee: [x * 0.12, 1, 0.2] })) : feet;
      p.pose({ hips: { at, yaw: s.swivel, pitch: s.lean, roll: s.side }, back: { yaw: s.twist, pitch: s.bow + 0.01 * breath, roll: s.tilt }, head: { yaw: s.turn, pitch: s.nod, roll: s.roll }, legs, arms: false }); const f = { ...s.face }; f.shut = Math.max(f.shut, this.blink(clock, n)); for (const e of ['glad', 'shut']) f[e] = smooth((clamp01(f[e]) - 0.28) / 0.44); f.shut *= 1 - f.glad; { const open = f.laugh + f.oh + f.kiss; if (open > 1) for (const e of ['laugh', 'oh', 'kiss']) f[e] /= open; f.smile *= 1 - Math.min(1, open); } if (n === 'meena' || n === 'dadi') p.lays(0); if (n === 'rani') p.lays(s.lap ?? 0, 0.505); this.looks(p, s, child, clock, f);
    }
    for (const n of list) { const s = all[n], p = this.P[n]; for (const i of [0, 1]) { let a = this.rests(p, i, clock); for (const [much, how] of s.arms[i]) if (much > 0.002) a = blend(a, this.own(p, i, typeof how === 'function' ? how(this) : how), clamp01(much)); p.reach(i, a); } if (n === 'raju') { p.vest(s.way.y > F1 - 0.1); if (this.wet) this.rooms.rooms.bathroom.bath.show(p, this.wet); else { const m = this.rooms.rooms.bathroom.bath.tufts; if (m) m.visible = false; } } }
  },
  /** An arm that has nothing to do hangs, a little bent. */
  rests(p, i, clock) { const a = p.hang(i); return { ...a, at: [a.at[0], a.at[1] + 0.003 * Math.sin(clock * 1.5), a.at[2]], lift: 0, hand: HANDS_SOFT }; },
  /** How a gesture lies in this person's own space. */
  own(p, i, how) { const { room, own, ...a } = how; a.lift ??= 0; a.elbow ??= p.chestWay(i ? -0.8 : 0.8, -0.8, -0.2); if (own) return a; if (room) return { ...a, at: p.toOwn(a.at), along: p.wayToOwn(a.along), palm: p.wayToOwn(a.palm), elbow: a.elbow }; return { ...a, at: p.onChest(...a.at).toArray(), along: p.chestWay(...a.along), palm: p.chestWay(...a.palm), elbow: p.chestWay(...a.elbow) }; },
  /** Both eyes on one point; what lies farther to the side the head turns to. */
  looks(p, s, child, clock, face) {
    const to = p.toOwn(this.spotOf(s.gaze, child)), own = p.who.charCodeAt(1), M = this.M ??= new THREE.Matrix4(), v = this.v ??= new THREE.Vector3(), E = p.face.head.eye, see = () => { v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); return [E.at[0], -E.at[0]].map((x) => { const c = Math.max(0.6, v.z - E.at[2]); return [Math.atan2(v.x - x, c), Math.atan2(v.y - E.at[1], Math.hypot(v.x - x, c))]; }); }, soft = (x, m) => m * Math.tanh(x / m); v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); const yaw = Math.atan2(v.x, v.z), up = Math.atan2(v.y, Math.hypot(v.x, v.z)), front = 1 - smooth((Math.abs(yaw) - 2.3) / 0.7), turn = front * clamp((yaw - soft(yaw, 0.2)) * s.follow, -1.15, 1.15), nod = clamp(-(up - soft(up, 0.14)) * s.follow * (up < 0 ? s.stoop : 1), -0.5, 0.55); p.nod({ yaw: s.turn + turn + 0.012 * drift(clock * 0.8, own), pitch: s.nod + nod + 0.01 * drift(clock, own + 1), roll: s.roll });
    const [l, r] = see(), mid = (l[0] + r[0]) / 2, high = (l[1] + r[1]) / 2, apart = clamp((r[0] - l[0]) / 2, -0.02, 0.13), x = front * soft(mid, 0.34) + 0.005 * drift(clock * 3.1, own), y = soft(high, 0.24) + 0.003 * drift(clock * 2.7, own + 2); p.feel(face, [[x - apart, y], [x + apart, y]], 0);
  },
  blink(clock, who) { const own = who.length * 1.3 + who.charCodeAt(0) * 0.37, beat = 3.1 + 0.9 * some(who.charCodeAt(1), 5), n = Math.floor((clock + own) / beat), at = (clock + own) - n * beat - 0.8 * some(n, 9); return at < 0 || at > 0.24 ? 0 : at < 0.08 ? smooth(at / 0.08) : 1 - smooth((at - 0.1) / 0.14); },
  writes(i, t, clock, lang) { const worn = this.el.sceneEl.renderer?.xr?.isPresenting, W = this.words, Q = this.story.asks(i, lang), name = this.story.when(i, 'name', lang); W.begin(); if (!this.peek?.empty && t < Q + 0.6) W.say(i, Math.max(0.4, name - 0.06), t, after(t, Q, 0.45), worn ? this.view.wornWord ?? [this.view.word[0], Math.min(2.3, this.view.word[1]), ...this.view.word.slice(2)] : this.view.word, clock); },
  remove() { this.gone = true; this.touch.remove(); this.game.remove(); this.shine.mesh.geometry.dispose(); this.shine.mesh.material.uniforms.map.value.dispose(); this.shine.mesh.material.dispose(); this.lid.geometry.dispose(); this.lid.material.dispose(); for (const p of Object.values(this.P)) p.remove(); this.rooms.remove(); this.things.remove(); this.house.remove(); this.garden.remove(); this.light.remove(); this.sky.remove(); this.words.remove(); for (const m of [this.stuff, this.both, this.paint, ...this.maps, this.shared.iris, this.shared.hairs]) m.dispose(); this.el.removeObject3D('play'); },
});
