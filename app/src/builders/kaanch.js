/**
 * "Blends": two glass letters melt into one. In a glassblower's workshop in the evening a boy of six and his old grandmother, the glassblower, stand at the long bench. Two thick
 * letters of coloured glass glow as each is named, glide together at the sound of their blend and grow into one piece; it goes up onto the beam and is the beginning of its word, and
 * the thing itself comes out of the light.
 *
 *   kaanch-sheesha.js  the glass, the coloured light it throws, the picture of the room it shows     kaanch-akshar.js  letters and words, when what melts
 *   kaanch-ghar.js     the workshop, and where things stand                                          kaanch-cheez.js, -kekda.js, -mendhak.js, -saanp.js  the things
 *   kaanch-acts.js     who does what, and when                                                       kaanch-chhuo.js   what a touch does
 *   kaanch-tan.js, -chehra.js, -aankh.js, -baal.js, -haath.js    people                              kaanch-dhwani.js  small sounds
 *   kaanch-khel.js     the five rounds of cards                                                       kaanch-almari.js, -tasveer.js  the rack of nine at the end
 *   kaanch-phal.js, -rail.js  more things: grapes, plate, stone; the train
 *   kaanch-chashma.js the goggles; kaanch-log.js, -stuff.js, -dher.js  small sums, light and shapes
 *
 * Everything is a pure sum of the lesson's clock (lesson-seconds.js), so every headset sees the same; only the answers to a touch go by their own. The plan (words, times) is written by
 * tools/build/blends.js: change the lesson there. Shapes and pictures: tools/build/kaanch-*.js.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { softDot, sprites, studioLight } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { iris } from './kaanch-aankh.js';
import { Almari } from './kaanch-almari.js';
import { Kahani } from './kaanch-acts.js';
import { Akshar } from './kaanch-akshar.js';
import { strands } from './kaanch-baal.js';
import { Cheez } from './kaanch-cheez.js';
import { Chhuo } from './kaanch-chhuo.js';
import { goggles } from './kaanch-chashma.js';
import { Dhwani } from './kaanch-dhwani.js';
import { AT, Ghar } from './kaanch-ghar.js';
import { Khel } from './kaanch-khel.js';
import { HUE, Sheesha, kamra } from './kaanch-sheesha.js';
import { HANDS, Vyakti } from './kaanch-tan.js';
import { Tasveer } from './kaanch-tasveer.js';
import { U, blend, clamp, clamp01, drift, mix, quiet, smooth, some, spots } from './kaanch-log.js';

const WHO = ['munna', 'nani'], SOFT = HANDS.soft;

/** One object of the lesson that only lends its name to a sound (the frog, the train, the hands that clap): the show itself draws it. All it draws is a small brass nail inside the bench, its place in the room. */
AFRAME.registerComponent('kaanchpart', { schema: {}, init() { const m = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 4), new THREE.MeshStandardMaterial({ color: '#d9a04a', roughness: 0.3, metalness: 0.9 })); m.position.set(0, -0.29, 0.5); this.el.setObject3D('mesh', quiet(m)); }, remove() { const m = this.el.getObject3D('mesh'); m?.geometry.dispose(); m?.material.dispose(); this.el.removeObject3D('mesh'); } });

AFRAME.registerComponent('kaanch', {
  schema: { plan: { type: 'string', default: '' } },
  init() {
    this.plan = JSON.parse(this.data.plan); this.starts = this.plan.long.reduce((l, s) => [...l, l.at(-1) + s], [0]); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set);
    this.light = studioLight(root, { color: '#ffd2a0', strong: 1.0, from: [2.6, 3.0, -4.4], to: [0, 1, -1.6] }); this.room = new Ghar(set); this.sheesha = new Sheesha(); this.akshar = new Akshar(set, this.sheesha, this.plan.words); this.cheez = new Cheez(set, this.room.stuffs);
    this.shared = { iris: iris(), hairs: strands(), sun: new THREE.Vector3(-0.5, 0.6, 0.6).normalize() }; this.P = Object.fromEntries(WHO.map((who) => [who, new Vyakti(set, who, this.shared)])); this.sound = new Dhwani(this.el); this.story = new Kahani(this.plan, this.akshar); this.touch = new Chhuo(this.el, this); this.game = new Khel({ el: this.el, on: set, akshar: this.akshar, stuffs: this.room.stuffs, rounds: this.plan.rounds, says: this.plan.says, sound: this.sound }); this.game.touch = this.touch; const pairs = this.plan.words.map((w) => w.slice(0, 2)); this.photos = new Tasveer(this.plan.things, pairs); this.rack = new Almari(set, this.room.stuffs, this.photos, pairs); this.story.places = this.rack.places; this.dotMap = softDot(96); this.glow = spots(sprites(8, this.dotMap, { order: 5, glow: 0.9 })); set.add(this.glow.mesh); this.el.setObject3D('play', root);
  },
  getReady(how) { return getReady(this, how, () => this.room.done && this.akshar.done && this.akshar.all && this.worn_ && this.sheesha.room.value && this.photos.done && this.cheez.done && WHO.every((n) => this.P[n].done && this.P[n].map.userData.ready && this.P[n].face.map.userData.ready && this.P[n].face.relief.userData.ready)); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** Both people stand nearer to the middle: in a headset, and in a window that is not wide. */
  close() { return this.worn() || (this.el.sceneEl.camera?.aspect ?? 2) < 1.65; },
  worn() { return Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); },
  /** What is drawn in the scene and is not ours (the dark that hides a change of scene, balls for touching): it must not be in a picture. */
  strangers() { const out = [], look = (o) => { for (const c of o.children) if (c !== this.root) { if (c.isMesh || c.isSprite || c.isLine || c.isPoints) out.push(c); look(c); } }; look(this.el.sceneEl.object3D); return out; },
  /** One more small picture for the rack: one thing or one blend alone in the dark. */
  portrait() { const r = this.el.sceneEl.renderer, n = this.plan.things.length; if (!r) return; this.set.visible = true; this.photos.next(r, this.el.sceneEl.object3D, [...this.strangers(), this.room.group, this.glow.mesh, this.akshar.ring, this.game.root, this.rack.group, ...WHO.map((w) => this.P[w].group)], (i) => { const p = this.photos.pairs[i - n], f = this.photos.frame(i, this.set); this.cheez.show(i < n ? { id: this.photos.things[i], q: 6, act: 99, croak: 99, horn: 99, still: true } : null, 0); this.akshar.show(p ? [{ big: 0, parts: [{ key: p, ch: p, x: -this.akshar.of.head.pairs[p].wide / 2, y: AT.bench.y, z: AT.thing.z, size: 1, melt: 1, glow: 0.34, glowB: 0.34, beam: [0, 1, 0] }] }] : [], 0); this.set.updateMatrixWorld(true); return f; }); },
  /** The picture of the room for the glass, once: when walls and people's light are there. */
  photograph() { const r = this.el.sceneEl.renderer; if (this.box || !r || !this.room.done) return; if (!this.photo) { this.set.updateMatrixWorld(true); const at = this.set.localToWorld(new THREE.Vector3(0, 1.3, AT.letters.z)); this.photo = kamra(r, this.el.sceneEl.object3D, at, [...this.strangers(), this.game.root, this.rack.group, this.akshar.group, this.cheez.group, this.glow.mesh, ...WHO.map((n) => this.P[n].group)]); } if (this.photo.next()) { this.box = this.photo.box; this.sheesha.room.value = this.box.texture; this.sheesha.heart.value.set(0, 1.3, AT.letters.z); } },

  tick(time, delta) {
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.long.length) - 1, t = stepSeconds(), clock = this.starts[i] + t, lang = this.spoken(), sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000); this.light.tick(); U.beat.value = clock; this.set.position.set(0, 0, this.worn() ? 0.0 : 0.30); this.set.updateMatrixWorld(true); this.sheesha.shift.value = this.set.position.z; const P = this.P; if (!WHO.every((n) => P[n].done) || !this.akshar.done) { this.room.show(clock, this.set.position); return; }
    /* what is made only once is made in the dark before the lesson, one thing to a frame; the frame of the photograph draws nothing else */ this.set.visible = true; if (!this.akshar.all) this.akshar.ready(); else if (!this.worn_) this.worn_ = goggles(P.nani, this.room.stuffs); else if (!this.box) { this.photograph(); this.set.visible = false; } else if (!this.photos.done) { if (this.cheez.done) this.portrait(); this.set.visible = false; } else this.rack.hang(); if (this.now && (this.now.i !== i || t < this.now.t - 0.5)) { this.touch.fresh(); } const was = this.now; this.now = { i, t, lang }; this.story.worn = this.close(); const s = this.story.at(i, t, lang, clock, P); this.game.see(i, t, s.K, this.plan.long[i]); this.game.lay(s, t, P, this.story); this.state = s; this.touch.tick(sec); this.touch.answer(s, P); this.calls(i, t, was); const real = this.rack.show(i === 10 ? t : null, s.rack, clock); if (real) { s.thing = real.thing; s.place = real.place; } this.game.show(t, sec, clock, lang, P.nani.headTo ? P.nani.toRoom(P.nani.onHead(0, 0.9, 0)) : [1.8, 1.6, -1.78], this.worn());
    this.cheez.show(s.thing, clock, s.place ?? s.thing?.place); this.touch.extras(this.cheez.extra); this.akshar.show([s.glass, ...[this.cheez.extra, this.game.parts].filter(Boolean).map((parts) => ({ parts, big: 0 }))].filter(Boolean), clock); const g = s.glass; if (s.ring && g) this.akshar.rings(s.ring.q, [g.x0 + g.pair.x * g.size, g.mid[1], g.mid[2]], g.size * (s.ring.big ? 1.1 : 1.3)); else this.akshar.ring.visible = false;
    { const c = this.c ??= [new THREE.Color(), new THREE.Color()], { pair, k, at } = s.shine ?? { pair: 'BL', k: 0, at: [0, 1.3, -1.86] }; c[0].set(HUE[pair[0]]).lerp(c[1].set(HUE[pair[1]]), 0.5); this.room.show(clock, this.set.position, { shine: [c[0].r * 1.2, c[0].g * 1.2, c[0].b * 1.2, k], at, worn: this.close(), touch: s.room }); const f = this.glow; f.begin(); if (g && k > 0.12 && g.big > 0.05) for (const p of g.parts) if (!p.clear) { c[0].set(HUE[p.ch[0]]); f.add([p.x + 0.35 * p.size, p.y + 0.5 * p.size, p.z - 0.22], [1.9 * p.size, 1.9 * p.size], [c[0].r, c[0].g, c[0].b, 0.10 * Math.min(1.4, p.glow)]); if (p.ch[1]) { c[1].set(HUE[p.ch[1]]); f.add([p.x + (g.pair.x + 0.3) * p.size, p.y + 0.5 * p.size, p.z - 0.22], [1.9 * p.size, 1.9 * p.size], [c[1].r, c[1].g, c[1].b, 0.10 * Math.min(1.4, p.glow)]); } }
      const q = s.burst; if (q > 0 && q < 0.8 && this.cheez.has(s.thing?.id)) { const w = 1 - q / 0.8; f.add([0, AT.bench.y + 0.36, AT.thing.z - 0.12], [1.9 * (0.5 + 0.6 * smooth(q / 0.4)), 1.5 * (0.5 + 0.6 * smooth(q / 0.4))], [1, 0.82, 0.5, 0.55 * w * w * smooth(q / 0.08)]); } f.end(); }
    this.stage(s, t, clock);
  },
  /** The frog croaks, the train's horn sounds, hands clap: at the seconds they always did. */
  calls(i, t, was) { if (!was || was.i !== i || t <= was.t || t - was.t > 0.4) return; for (const [id, at] of Object.entries(this.plan.calls[i] ?? {})) { const a = typeof at === 'number' ? at : at[this.now.lang] ?? at.en; if (was.t < a && t >= a) this.el.emit('performer-calls', { id }); } const K = this.state.K; if (i === 10) K.T.slice(0, 9).forEach((a, n) => { if (was.t < a && t >= a) this.sound.play('bell', n); }); else if (K) { if (was.t < K.b1 && t >= K.b1) this.sound.play('join'); } },
  child() { const v = this.eyes ??= new THREE.Vector3(); this.el.sceneEl.camera.getWorldPosition(v); return this.set.worldToLocal(v).toArray(); },
  spotOf(g, child) { if (g?.mixed) { const [a, b, k] = g.mixed, u = this.spotOf(a, child), w = this.spotOf(b, child); return u.map((v, q) => mix(v, w[q], k)); } if (g === 'child' || !g) return child; if (Array.isArray(g)) return g; const p = this.P[g.who]; return p?.headTo ? p.toRoom(p.onHead(0, 0, 0.4)) : [0, 1.2, -2]; },

  /** Both stand as they should: first bodies and heads, then the hands. */
  stage(s, t, clock) {
    const child = this.child(); for (const n of WHO) {
      const a = s[n], p = this.P[n], h = p.info; p.detail(this.worn() ? 'hair' : 'near'); p.stands(a.x, a.y + (a.hopY ?? 0), a.z, a.yaw); const breath = Math.sin(clock * 1.5 + n.length), shift = 0.012 * Math.sin(clock * 0.55 + n.length * 2), air = clamp01((a.hopY ?? 0) / 0.05), legs = [1, -1].map((q) => ({ at: [q * (h.hx + 0.012), h.ankle + 0.02 * air, q > 0 ? 0.015 : -0.01], toe: { yaw: q * 0.2, pitch: 0.55 * air }, knee: [q * 0.12, 0, 1] }));
      p.pose({ hips: { at: [shift, h.hip - a.sink - 0.004, 0], yaw: a.swivel, pitch: a.lean, roll: a.side + shift * 0.6 }, back: { yaw: a.twist, pitch: a.bow + 0.012 * breath, roll: a.tilt - shift * 0.9 }, head: { yaw: a.turn, pitch: a.nod, roll: a.roll }, legs, arms: false }); const f = { ...a.face }; f.shut = Math.max(f.shut, this.blink(clock, n)); for (const e of ['glad', 'shut']) f[e] = smooth((clamp01(f[e]) - 0.28) / 0.44); f.shut *= 1 - f.glad; const open = f.laugh + f.oh + f.kiss; if (open > 1) for (const e of ['laugh', 'oh', 'kiss']) f[e] /= open; f.smile *= 1 - 0.8 * Math.min(1, open); this.looks(p, a, child, clock, f);
    }
    for (const n of WHO) { const a = s[n], p = this.P[n]; for (const i of [0, 1]) { let arm = this.rests(p, i, clock); for (const [k, how] of a.arms[i]) if (k > 0.002) arm = blend(arm, this.own(p, i, typeof how === 'function' ? how() : how), clamp01(k)); p.reach(i, arm); } }
  },
  rests(p, i, clock) { const a = p.hang(i); return { ...a, at: [a.at[0] + (i ? -1 : 1) * 0.035, a.at[1] + 0.02 + 0.003 * Math.sin(clock * 1.5), a.at[2] + 0.02], lift: 0, hand: SOFT }; },
  own(p, i, how) { const { room, own, ...a } = how; a.lift ??= 0; a.elbow ??= p.chestWay(i ? -0.8 : 0.8, -0.8, -0.2); if (own) return a; if (room) return { ...a, at: p.toOwn(a.at), along: p.wayToOwn(a.along), palm: p.wayToOwn(a.palm), elbow: p.wayToOwn(a.elbow) }; return { ...a, at: p.onChest(...a.at).toArray(), along: p.chestWay(...a.along), palm: p.chestWay(...a.palm), elbow: p.chestWay(...a.elbow) }; },
  /** Both eyes on one point; what lies farther to the side the head turns to. */
  looks(p, s, child, clock, face) {
    const to = p.toOwn(this.spotOf(s.gaze, child)), own = p.who.charCodeAt(1), M = this.M ??= new THREE.Matrix4(), v = this.v ??= new THREE.Vector3(), E = p.face.head.eye, see = () => { v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); return [E.at[0], -E.at[0]].map((x) => { const c = Math.max(0.6, v.z - E.at[2]); return [Math.atan2(v.x - x, c), Math.atan2(v.y - E.at[1], Math.hypot(v.x - x, c))]; }); }, soft = (x, m) => m * Math.tanh(x / m); v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); const yaw = Math.atan2(v.x, v.z), up = Math.atan2(v.y, Math.hypot(v.x, v.z)), turn = clamp((yaw - soft(yaw, 0.2)) * s.follow, -1.1, 1.1), nod = clamp(-(up - soft(up, 0.14)) * s.follow, -0.5, 0.42); p.nod({ yaw: s.turn + turn + 0.012 * drift(clock * 0.8, own), pitch: s.nod + nod + 0.01 * drift(clock, own + 1), roll: s.roll });
    const [l, r] = see(), mid = (l[0] + r[0]) / 2, high = (l[1] + r[1]) / 2, apart = clamp((r[0] - l[0]) / 2, -0.02, 0.13), x = soft(mid, 0.34) + 0.005 * drift(clock * 3.1, own), y = soft(high, 0.24) + 0.003 * drift(clock * 2.7, own + 2); p.feel(face, [[x - apart, y], [x + apart, y]], 0);
  },
  blink(clock, who) { const own = who.length * 1.3 + who.charCodeAt(0) * 0.37, beat = 3.1 + 0.9 * some(who.charCodeAt(1), 5), n = Math.floor((clock + own) / beat), at = (clock + own) - n * beat - 0.8 * some(n, 9); return at < 0 || at > 0.24 ? 0 : at < 0.08 ? smooth(at / 0.08) : 1 - smooth((at - 0.1) / 0.14); },
  remove() { this.gone = true; this.worn_?.traverse((m) => m.geometry?.dispose()); this.touch.remove(); for (const p of Object.values(this.P)) p.remove(); for (const x of [this.game, this.rack, this.photos, this.cheez, this.akshar, this.sheesha, this.room, this.light]) x.remove(); this.glow.mesh.geometry.dispose(); this.glow.mesh.material.dispose(); this.dotMap.dispose(); this.photo?.box.dispose(); this.shared.iris.dispose(); this.shared.hairs.dispose(); this.el.removeObject3D('play'); },
});
