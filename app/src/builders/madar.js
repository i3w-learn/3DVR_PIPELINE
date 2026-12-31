/**
 * "How a butterfly grows": one milkweed bush by a garden pond, seen as a macro lens sees it, and one small life on it.
 *
 * The far world is calm and out of focus; the small animal is near, large and sharp. When something happens the bush comes near and grows, and goes back after
 * it; the child's own view never moves. A girl of five lies in the grass, looks through a magnifying glass, and never lets the animal out of her eyes.
 *
 *   madar-natak.js  what is done when            madar-patta.js  the bush and its bitten leaf     madar-anda.js   the egg
 *   madar-illi.js   the caterpillar              madar-kosh.js   the pupa                         madar-titli.js  the butterfly, madar-udaan.js how it flies
 *   madar-jagah.js  far world, grass, dew, hour  madar-ladki.js  the girl (madar-chehra.js face, -aankh.js eyes, -baal.js hair, -tan.js arms and dress)
 *   madar-chakra.js the ring of the four ages    madar-khel.js   the game with the cards       madar-phool.js  the branch whose flowers open
 *   madar-peeche.js what is behind the child     madar-leti.js   her skirt and lower legs, as she lies
 *   madar-touch.js  what was touched             madar-shabd.js  the words                        madar-stuff.js  small sums
 *
 * Written by tools/build/butterflycycle.js, which also says how each step's word is written and when it is said.
 */
import { softDot, sprites } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { Anda } from './madar-anda.js';
import { Chakra, RING } from './madar-chakra.js';
import { Illi } from './madar-illi.js';
import { Jagah, Os } from './madar-jagah.js';
import { LifeKhel } from './madar-khel.js';
import { Kosh } from './madar-kosh.js';
import { Ladki } from './madar-ladki.js';
import { EGG, eaten, front, natak } from './madar-natak.js';
import { HANG, P, Patta, face } from './madar-patta.js';
import { Peeche } from './madar-peeche.js';
import { MANY as FLOWERS, Phool } from './madar-phool.js';
import { Words } from './madar-shabd.js';
import { U, V, clamp01, mix, smooth, some } from './madar-stuff.js';
import { Titli } from './madar-titli.js';
import { Touch, hold, swing } from './madar-touch.js';
import { BEATS, flutter } from './madar-udaan.js';

/** Where the girl lies and how large she is; where the word stands: its left edge, its top, how deep, how large. */
const HER = { at: [-2.05, 1.18, -3.45], size: 0.60, yaw: 1.12, lens: { at: [-2.02, 1.042, -3.45], size: 0.53 } }, WORD = [-2.52, 2.92, -2.4, 1.0], WORD_LENS = [-1.62, 2.72, -2.4, 0.80], BIG = 1.70, CHILD = V(0.1, 1.35, 0);
/** Where drops of dew lie on the big leaf: [u, v, radius]. */
const DEW = [[0.35, 0.30, 0.022], [0.42, -0.35, 0.016], [0.55, 0.05, 0.019], [0.62, -0.5, 0.013], [0.25, -0.2, 0.015], [0.70, 0.48, 0.012], [0.772, 0.80, 0.0075], [0.708, 0.93, 0.0042], [0.755, 0.70, 0.0055], [0.715, 0.72, 0.0032], [0.782, 0.92, 0.0036], [0.48, 0.62, 0.012]];

AFRAME.registerComponent('madar', {
  schema: { plan: { type: 'string', default: '' } },
  init() {
    this.plan = JSON.parse(this.data.plan); this.starts = this.plan.steps.reduce((l, s) => [...l, l.at(-1) + s.length], [0]); const root = this.root = new THREE.Group(); this.place = new Jagah(root); const bush = this.bush = new THREE.Group(); root.add(bush); this.leaf = new Patta(bush); this.egg = new Anda(bush); this.cat = new Illi(bush); this.pupa = new Kosh(bush); this.air = new THREE.Group(); root.add(this.air); this.fly = new Titli(this.air, { size: BIG }); this.dew = new Os(root, this.place); this.girl = new Ladki(root, { size: HER.size, ground: -HER.at[1] / HER.size }); this.girl.group.position.set(...HER.at); this.girl.group.rotation.y = HER.yaw; this.words = new Words(root, this.plan.steps);
    this.ring = new Chakra(root, this.leaf.leaves.material); this.behind = new Peeche(root); this.flowers = new Phool(root); this.game = new LifeKhel({ el: this.el, root }); this.spun = 0; this.shine = sprites(70, softDot(96), { order: 6, glow: 0.6 }); root.add(this.shine.mesh); this.egg.group.position.copy(EGG.at); this.egg.group.quaternion.copy(EGG.q); this.egg.group.scale.setScalar(EGG.high); this.pupa.group.position.copy(HANG); this.pupa.group.scale.setScalar(0.33); this.extra = 0; this.gaze = V(...HER.at); this.el.setObject3D('play', root); this.touches();
  },
  getReady(how) { return getReady(this, how, () => this.girl.done && this.words.done && Boolean(this.place.far.userData.ready) && Boolean(this.place.blades.userData.ready) && Boolean(this.game.map.userData.ready)); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },

  headset() { return Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); },

  /** What can be touched. Each thing answers in two ways (`answers`). */
  touches() {
    const T = this.touch = new Touch(this.el), in_ = (p, out) => { out.copy(p); this.bush.localToWorld(out); }; const s = () => this.now?.s, eats = () => this.plan.steps[this.now?.i ?? 0].act === 'eats' || this.plan.steps[this.now?.i ?? 0].act === 'grows';
    T.add('leaf', 0.34, (o) => { if (!s()) return false; in_(P(0.45, -0.1), o); if (this.bush.scale.x > 6) o.set(-0.55, 0.62, -1.75); else if (eats()) o.set(1.0, 0.97, -1.95); return Math.abs(o.x) < 1.9 && o.y > 0.3 && o.y < 2; });
    T.add('caterpillar', 0.36, (o) => { if (!s()?.cat.seen || s().ring || (this.plan.steps[this.now.i].act === 'hatches' && this.now.t < this.now.s.at?.peeps)) return false; in_(this.cat.mid.clone().lerp(this.cat.head, 0.5), o); return true; });
    T.add('egg', 0.42, (o) => { if (!s()?.egg.seen || this.bush.scale.x < 8 || s().cat.seen) return false; in_(EGG.at, o); o.y += 0.5; return true; }); T.add('pupa', 0.42, (o) => { if (!s()?.pupa.seen || s().ring || s().pupa.empty > 0.3) return false; in_(V(HANG.x, HANG.y - 0.17, HANG.z), o); return true; });
    T.add('butterfly', 0.42, (o) => { if (!s()?.fly.seen) return false; this.fly.group.getWorldPosition(o); return Math.abs(o.x) < 1.6 && o.y < 2.4 && o.z < -0.9; }); T.add('girl', 0.72, (o) => { this.girl.group.getWorldPosition(o); o.y -= 0.1; return true; }); T.add('ring', 0.62, (o) => { if (!s()?.ring || s().ring.k < 0.9) return false; o.set(...(this.headset() ? RING.lens : RING.at)); o.z += 0.1; return true; }); T.add('grass', 0.5, (o) => { o.set(1.75, 0.62, -2.5); return true; });
    T.things.get('ring').el.addEventListener('click', () => { if (T.things.get('ring').here && (!this.turnedAt || T.now - this.turnedAt > 0.35)) { this.turnedAt = T.now; this.spin = (this.spin ?? 0) + 0.25; } });
    for (const n of ['leaf', 'caterpillar']) T.things.get(n).el.addEventListener('click', () => { if (this.now && eats() && T.things.get(n).here && this.extra < 5) this.bitesAt = T.now; if (this.now && eats()) this.wants = Math.min(5, (this.wants ?? 0) + 1); });
  },

  tick(time, delta) {
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t = stepSeconds(), sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000), clock = this.starts[i] + t, lang = this.spoken(); if (this.now && this.now.i !== i) { this.last = { i: this.now.i, t: this.now.t }; this.touch.fresh(); this.wants = 0; this.extra = 0; this.spin = 0; this.spun = 0; } this.touch.tick(sec); const want = this.wants ?? 0; if (this.extra < want) this.extra = Math.min(want, this.extra + sec * 2.2);
    this.spun += ((this.spin ?? 0) - this.spun) * (1 - Math.exp(-sec * 3.2)); U.beat.value = clock; const own = this.game.see(i + 1, this.plan.steps[i], t, lang), s = natak(this.plan, i, t, lang, this.extra); this.answers(s, own); this.now = { i, t, lang, s, clock }; this.shows(s, t, clock, sec); const before = this.plan.steps.slice(0, i).reduce((n, q) => n + (q.games?.length ?? 0), 0), lens = this.headset(); this.flowers.show(Array.from({ length: FLOWERS }, (_, n) => this.game.flower(n, before)), clock, lens); this.behind.show(clock); this.game.show(own, sec, (n) => this.flowers.at(n, lens)); this.writes(i, t, clock);
  },

  /** While a card is to be chosen she looks at the cards; she is glad about the right one, and shakes her head a little at one that does not fit. */
  answers(s, t) {
    const m = this.game.mood(t), g = s.girl, f = g.face ??= {}; if (m.ask > 0.001) { s.cards = { to: m.to ?? this.game.at(1 + Math.round(Math.sin(t * 1.1))), k: m.ask * (m.to ? 1 : clamp01(0.7 + 0.8 * Math.sin(t * 0.9))) }; for (const n of ['glad', 'laugh', 'oh', 'wide']) f[n] = (f[n] ?? 0) * (1 - m.ask); f.browUp = Math.max(f.browUp ?? 0, 0.45 * m.ask); }
    if (m.no > 0.001) { g.turn = (g.turn ?? 0) + 0.10 * m.no * Math.sin(t * 11); f.browUp = 0.5; } if (m.glad > 0.001) { const own = t - this.game.right; f.glad = Math.max(f.glad ?? 0, clamp01(m.glad * 1.4 - 0.2) * smooth((own - 0.4) / 0.3)); f.laugh = Math.max(f.laugh ?? 0, 0.7 * m.glad); g.roll = (g.roll ?? 0) + 0.05 * m.glad * Math.sin(own * 7); }
    if (s.ring && this.game.playing) { const i = [1, 2][this.game.which - 4] ?? 0; s.ring.lit[i] = Math.max(s.ring.lit[i], m.glad); }
  },
  /** The whole picture for one state of the play. */
  shows(s, t, clock) {
    const T = this.touch, { pose } = s, b = this.bush, near = clamp01(Math.log(pose.k) / 3.4), puffs = { leaf: 0, egg: 0, lit: 0, open: 0, hop: 0, glad: 0, wave: 0, curl: 0, look: 0 };
    T.of('leaf', (n, a) => { puffs.leaf += (n ? 0.05 : 0.09) * swing(a, n ? 1.9 : 1.2, 1.3); }); T.of('egg', (n, a) => { if (n) puffs.lit += 0.35 * hold(a, 0.15, 0.9, 0.8); else puffs.egg += 0.10 * swing(a, 2.4, 2); }); T.of('pupa', (n, a) => { puffs.lit += (n ? 0.45 : 0.7) * hold(a, 0.15, 1.6, 0.9); if (n) puffs.leaf += 0.05 * swing(a, 1.6, 1.4); }); T.of('butterfly', (n, a) => { if (n) puffs.open += 5 * hold(a, 0.1, 1.2, 0.6); else puffs.hop += Math.sin(Math.PI * clamp01(a / 0.9)); }); T.of('caterpillar', (n, a) => { if (n) puffs.curl += hold(a, 0.12, 0.7, 0.5); else puffs.look += hold(a, 0.12, 1.1, 0.5); }); T.of('girl', (n, a) => { if (n) puffs.wave += hold(a, 0.2, 1.6, 0.5); else puffs.glad += hold(a, 0.12, 1.3, 0.4); }); let wind = 1; T.of('grass', (n, a) => { wind += (n ? 2.5 : 4) * hold(a, 0.2, 1.4, 1.4); });
    U.wind.value = wind;
    // The bush: this place of it there, so large, so turned; it breathes in the wind, the less the nearer one is.
    const sway = (0.006 * Math.sin(clock * 0.9) + 0.004 * Math.sin(clock * 2.1 + 1)) * wind * (1 - near) + puffs.leaf * (1 - 0.7 * near), Q = this.Q ??= new THREE.Quaternion(), E = this.E ??= new THREE.Euler(); const lens = this.headset(), stands = (g, o0) => { let o = o0; if (lens && o0.T.z) { const [k, x, y] = o0.l; o = { ...o0, k: o0.k * k, T: V(o0.T.x + x, o0.T.y + y, o0.T.z) }; } g.quaternion.copy(Q.setFromEuler(E.set(sway * 0.5, 0, sway))).multiply(o.q); g.scale.setScalar(o.k); g.position.copy(o.p).multiplyScalar(-o.k).applyQuaternion(g.quaternion).add(o.T); g.updateMatrixWorld(true); }; stands(b, pose); stands(this.air, s.fly.pose ?? pose);
    const bites = this.bitesOf(s.bites); this.leaf.bitten(bites, front(s.bites)); this.leaf.wood.visible = this.leaf.twig.visible = this.leaf.tip.visible = this.leaf.others.visible = pose.k < 12; this.leaf.twig.position.z = this.leaf.tip.position.z = s.twig; this.leaf.twig.position.y = this.leaf.tip.position.y = s.high;
    const H = this.place.mixed(...s.hours); this.place.hour(H, { face: 0.46, calm: V(pose.T.x, pose.T.y - 1.25, pose.T.z), much: 0.55 + 0.35 * near, sky: s.sky ?? {} });
    // The foot of the stem stands in the earth wherever the bush is.
    { const a = b.localToWorld(V(1.03, -0.95, -0.06)), c = b.localToWorld(V(1.02, -0.2, -0.05)), q = clamp01(a.y / Math.max(0.01, a.y - c.y)); void q; const k = (0 - a.y) / (c.y - a.y || 1); this.place.foot.value.set(mix(a.x, c.x, k), mix(a.z, c.z, k)); }
    // In the ring the four leave the bush and stand on leaves of their own.
    const R = s.ring; this.ring.show(R ? { ...R, turn: R.turn + this.spun } : {}, clock, lens); const home = R ? this.ring.group : b; if (this.egg.group.parent !== home) { home.add(this.egg.group, this.cat.mesh, this.pupa.group); (R ? this.ring.group : this.air).add(this.fly.group); this.egg.group.scale.setScalar(EGG.high); this.pupa.group.position.copy(HANG); this.pupa.group.scale.setScalar(0.33); }
    // The four ages.
    this.egg.group.visible = Boolean(s.egg.seen); if (s.egg.seen) { this.egg.show({ ...s.egg, warm: (s.egg.warm ?? 0) + puffs.lit * 0.5 }); this.egg.group.quaternion.copy(EGG.q).multiply(Q.setFromEuler(E.set(0, 0, puffs.egg))); this.egg.group.position.copy(EGG.at); this.egg.group.scale.setScalar(EGG.high * (s.egg.size ?? 1)); }
    this.cat.mesh.visible = Boolean(s.cat.seen); if (s.cat.seen && !R) { const c = s.cat; this.cat.show({ ...c, shut: Math.max(c.shut ?? 0, Math.exp(-(((((clock * 0.31) % 1) - 0.5) / 0.022) ** 2)), puffs.curl * 0.9), head: [(c.head?.[0] ?? 0) + 0.9 * puffs.look, (c.head?.[1] ?? 0) + 0.6 * puffs.curl, 0.25 * puffs.look * Math.sin(clock * 6)], sway: (c.sway ?? 0) + puffs.look * 3 * Math.sin(clock * 9) }); }
    this.pupa.group.visible = Boolean(s.pupa.seen); if (s.pupa.seen) { this.pupa.show({ ...s.pupa, lit: (s.pupa.lit ?? 0) + puffs.lit }); this.pupa.group.rotation.set(0, 0.25, 0.012 * Math.sin(clock * 1.3) + puffs.leaf * 0.8 + 0.07 * (s.pupa.stir ?? 0)); this.pupa.group.rotation.y += 0.10 * (s.pupa.stir ?? 0); }
    const F = this.fly, f = s.fly; F.group.visible = Boolean(f.seen); if (f.seen) { const at = [...(f.at ?? [0, 0, 0])]; if (f.finger > 0 && this.finger) for (let q = 0; q < 3; q += 1) at[q] = mix(at[q], this.finger.getComponent(q), f.finger); at[1] += (f.cling ? 0.01 : 0.10) * puffs.hop; if (lens && f.finger !== undefined) at[0] += 0.42 * (1 - f.finger) * (1 - clamp01((at[0] + 1.6) / 1.6)); let w = f.wings; if (f.air === undefined || (f.air < 0.01 && !w)) w = null; if (!w) { const o = f.open ?? 0, tr = f.tries ?? 0, rests = f.cling ? mix(mix(1.38, 0.60, smooth(f.turned ?? 1)), 0.30, smooth(f.fill ?? 1)) : 1.42, still = (x) => mix(mix(rests, (f.cling ? 0.45 : 0.75) + 0.40 * Math.sin(x * 2.0), o), 0.45 + 0.75 * Math.sin(x * 9), tr * 0.8), list = Array.from({ length: 6 }, (_, q) => still(clock - 0.04 * q)); w = { fore: list, hind: list, puff: 0.2, sweep: 0 }; } if (puffs.open + puffs.hop > 0.01) { const g = flutter(clock * BEATS, 1, 0), k = clamp01(puffs.open / 5 * 0.7 + puffs.hop) * (f.cling ? 0.35 : 1); w = { ...w, fore: w.fore.map((v, q) => mix(v, g.fore[q], k)), hind: w.hind.map((v, q) => mix(v, g.hind[q], k)) }; } F.wings(w.fore, w.hind, { sweep: w.sweep ?? 0, puff: w.puff ?? 0, fill: f.fill ?? 1 }); F.bend(f.bend ?? 0, f.plump ?? 0); F.group.scale.setScalar(BIG * (f.size ?? 1)); const l = f.lift ?? 0.075; if (!R) F.stands([at[0], at[1] + (f.cling ? 0 : l), at[2]], f.yaw, f.pitch, f.roll); }
    if (R) this.living(R, clock, puffs);
    // Dew, on the leaf where it is not eaten.
    b.visible = !(R && R.k > 0.98); b.updateMatrixWorld(true); const wet = s.dew ?? 0; this.drops = []; this.dew.mesh.visible = wet > 0.01 || Boolean(s.drops?.length); if (wet <= 0.01 && s.drops?.length) this.dew.set(s.drops.map(([x, y, z, r]) => [b.localToWorld(V(x, y, z)), V(0, 1, 0), r * pose.k]), H.from); if (wet > 0.01) this.dew.set(this.drops = DEW.filter(([u, v]) => !bites.some(([x, y, r]) => { const p = P(u, v), q = P(x / 1.9, 0); void q; return p.distanceTo(P(x / 1.9, y / 0.4)) < r + 0.05; })).map(([u, v, r]) => [b.localToWorld(P(u, v)), face(u, v).applyQuaternion(b.quaternion), r * pose.k * smooth(wet)]).concat((s.drops ?? []).map(([x, y, z, r]) => [b.localToWorld(V(x, y, z)), V(0, 1, 0), r * pose.k])), H.from);
    // The girl looks where it happens.
    const focus = s.fly.seen && pose.k < 6 ? F.group.getWorldPosition(V()) : s.cat.seen ? b.localToWorld(this.cat.head.clone()) : s.pupa.seen ? b.localToWorld(V(HANG.x, HANG.y - 0.15, HANG.z)) : pose.T.clone(); if (s.look === 'child') focus.lerp(CHILD, 1 - (s.lookK ?? 0)); if (s.cards) focus.lerp(V(...s.cards.to), s.cards.k); { const h = lens ? HER.lens : HER; this.girl.group.position.set(...h.at); this.girl.group.scale.setScalar(h.size); } const g = s.girl; if (this.girl.face.done && !this.unshaded) { this.unshaded = true; this.girl.group.traverse((q) => { q.castShadow = false; if (q.isMesh) q.userData.castShadow = false; }); } this.girl.show({ ...g, gaze: focus, wave: Math.max(g.wave ?? 0, clamp01(puffs.wave)), face: { ...g.face, glad: Math.max(g.face?.glad ?? 0, clamp01(puffs.glad)), laugh: Math.max(g.face?.laugh ?? 0, 0.7 * clamp01(puffs.glad)) } }, clock);
    if (this.girl.body.done) this.finger = this.girl.body.tip(0, 1, 0.045, 0.05).applyMatrix4(this.girl.group.matrixWorld);
    // A breath of light where a pointer rests, and a few motes of pollen in the sun.
    const L = this.shine, v = V(), eye = this.eye ??= V(); this.el.sceneEl.camera?.getWorldPosition(eye); L.begin(); for (const [x, y, z, w, k] of this.ring.lights) L.add(x, y, z, w, w, '#ffd98c', k); if (s.egg.gleam > 0.01) { b.localToWorld(v.copy(EGG.at)); const w = 0.34 + 0.08 * Math.sin(clock * 3); L.add(v.x, v.y + 0.04, v.z + 0.05, w, w, '#fff0c4', 0.75 * s.egg.gleam); } if (wet > 0.01) for (const [n, [p, up, r]] of (this.drops ?? []).entries()) { if (p.y < 0.15) continue; const w = Math.min(0.16, r * (5.5 + 2.5 * Math.sin(clock * (1.3 + some(n, 4)) + n * 2.1))) * (1 - 0.6 * H.night); v.copy(p).addScaledVector(up, r * 1.25).lerp(eye, 0.01); L.add(v.x - r * 0.25, v.y + r * 0.15, v.z, w, w, '#fff4dc', 0.6 * wet * (0.35 + 0.65 * Math.max(0, Math.sin(clock * (0.9 + some(n, 5)) + n * 1.7)) ** 2)); } for (const th of T.things.values()) if (th.warm > 0.02 && th.here) { v.copy(th.at).lerp(eye, 0.05); L.add(v.x, v.y, v.z, th.r * 2.4, th.r * 2.4, '#ffe9b0', 0.16 * th.warm); } for (let i = 0; i < 12; i += 1) { const x = mix(-1.8, 2.2, some(i, 1)) + 0.12 * Math.sin(clock * 0.4 + i), y = 0.7 + ((some(i, 2) + clock * 0.02 * (0.5 + some(i, 3))) % 1) * 1.5, w = 0.016 + 0.014 * some(i, 5); L.add(x, y, -3.0 - 0.8 * some(i, 4), w, w, '#ffedbe', 0.30 * (0.5 + 0.5 * Math.sin(clock * 0.8 + i * 2)) * (1 - H.night)); } L.end();
  },
  /** Egg, caterpillar, pupa and butterfly in the ring: each comes at its word, and lives. */
  living(R, clock, puffs) {
    const p = this.ring.spots, size = (i) => Math.max(0.001, R.k * smooth(R.grown[i])) * (1 + 0.14 * smooth(R.lit[i])), Y = V(0, 1, 0);
    this.egg.group.position.copy(p[0]).add(V(0, -0.165, 0.02)); this.egg.group.quaternion.setFromEuler(new THREE.Euler(0.12, 0.3, puffs.egg * 0.6)); this.egg.group.scale.setScalar(0.40 * size(0));
    const c = p[1], k = size(1), long = 0.58, wavy = (q) => V(c.x + (0.5 - q) * long * k, c.y - 0.03 + 0.030 * k * Math.max(0, Math.sin(q * 5.5 - clock * 2.6)) * smooth(q * 4) + 0.05 * k * smooth((q - 0.8) / 0.2) * (0.6 + 0.4 * Math.sin(clock * 1.6)), c.z + 0.05); this.cat.show({ line: wavy, back: () => Y, r: 0.066 * k, age: 1, sway: clock * 2, crawl: clock * 0.41, moving: 0.5, puff: 0.3, head: [0.4 * Math.sin(clock * 1.1), 0.1, 0], shut: Math.exp(-(((((clock * 0.31) % 1) - 0.5) / 0.022) ** 2)) });
    this.pupa.group.position.copy(p[2]).add(V(0, 0.19, 0.03)); this.pupa.group.rotation.set(0, 0.25, 0.05 * Math.sin(clock * 1.7)); this.pupa.group.scale.setScalar(0.46 * size(2));
    const f = this.fly.group; f.scale.setScalar(0.95 * size(3)); this.fly.stands([p[3].x + 0.02, p[3].y - 0.055 + 0.075 * 0.6, p[3].z + 0.06], -0.95, 0.55, 0);
  },
  bitesOf(n) { return n > 0.001 ? eaten(n) : []; },
  writes(i, t, clock) { const W = this.words, at = this.headset() ? WORD_LENS : WORD, when = this.now.s.word ?? 0, g = this.plan.steps[i].games?.[0]; W.begin(); W.say(i, Math.max(0.02, when - 0.06), t, g ? smooth((t - g.from - g.yours - 0.1) / 0.5) : this.now.s.wordOff ?? 0, at, clock); },
  remove() { this.gone = true; this.touch.remove(); for (const p of [this.game, this.ring, this.flowers, this.behind, this.leaf, this.egg, this.cat, this.pupa, this.fly, this.dew, this.girl, this.words, this.place]) p.remove(); this.shine.dispose(); this.el.removeObject3D('play'); },
});
