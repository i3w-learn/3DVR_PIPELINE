/**
 * "Many kinds of houses": a girl and a boy carry a lantern made of a snail's shell from world to world and look for the house in which it may shine.
 *
 *   basera-jagah.js   the worlds: sky, ground, water, light      basera-saaman.js  what houses are made of, and how the parts come
 *   basera-gaon.js    the village and the hut                    basera-laltain.js the lantern
 *   basera-natak.js   who does what, and when                    basera-chaal.js   how they walk      basera-haath.js  what hands do
 *   basera-tan.js     a body, its bones, hands and clothes       basera-chehra.js  a face   basera-aankh.js  eyes   basera-baal.js  hair
 *   basera-khel.js    the questions                              basera-chhuo.js   what a touch does
 *   basera-word.js    the names                                  basera-ped.js     trees          basera-namoona.js  the stuff near, in people's hands
 *
 * Everything is a pure sum of the lesson's clock (lesson-seconds.js), so every headset sees the same; only what a child chose or touched is its own. The plan (words, times) is
 * written by tools/build/housetypes.js: change the lesson there.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { softDot, sprites } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { Chhuo } from './basera-chhuo.js';
import { iris } from './basera-aankh.js';
import { strands } from './basera-baal.js';
import { HAATH } from './basera-haath.js';
import { Duniya } from './basera-duniya.js';
import { Jagah, PLACES } from './basera-jagah.js';
import { Khel } from './basera-khel.js';
import { Laltain } from './basera-laltain.js';
import { KIDS, Natak, WORLD } from './basera-natak.js';
import { BUILD, LAMP, WAVES, letStuffGo, mapsReady } from './basera-saaman.js';
import { U, after, blend, clamp, clamp01, drift, during, mix, quiet, smooth, some, spots } from './basera-stuff.js';
import { HANDS, Vyakti } from './basera-tan.js';
import { Shabd } from './basera-word.js';

/** The eye of the flat picture stands 0.2 m over the place the plan is told from. */
const BIG = { guddi: 1.2, bablu: 1.32 }, LIFT = 0.2, WHO = ['guddi', 'bablu', 'amma', 'kaka', 'dadi', 'dada', 'nanuk'];

AFRAME.registerComponent('basera', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); this.starts = this.plan.steps.reduce((l, s) => [...l, l.at(-1) + s.length], [0]); const root = this.root = new THREE.Group(), folk = this.folk = new THREE.Group(); this.place = new Jagah(folk); root.add(folk); this.duniya = new Duniya(folk);
    this.shared = { iris: iris(), hairs: strands(), sun: new THREE.Vector3(-0.4, 0.6, 0.7).normalize() }; this.P = Object.fromEntries(WHO.map((who) => [who, new Vyakti(folk, who, this.shared)])); for (const p of Object.values(this.P)) p.shown(false); for (const n of KIDS) this.P[n].big = BIG[n];
    this.lantern = new Laltain(folk); this.words = new Shabd(root, this.plan.steps); this.shine = spots(sprites(60, softDot(96), { order: 6, glow: 0.75 })); root.add(this.shine.mesh); this.haze = spots(sprites(40, softDot(96), { order: 5, glow: 0 })); root.add(this.haze.mesh); this.el.setObject3D('play', root);
    this.under = quiet(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDot(64), color: '#140d08', transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false }), 8)); this.under.frustumCulled = false; this.under.renderOrder = 1; folk.add(this.under); this.game = new Khel({ el: this.el, root, column: () => { /* where the cards stand: beside the door of the igloo and beside most of the poles */ const [a, b] = this.worn() ? [-0.2, 1.72] : this.natak?.wide > 1.62 ? [0.2, 2.1] : [0.15, 1.9], narrow = b === 1.9, more = { 5: this.worn() ? 0.25 : narrow ? 0.3 : 0.52, 7: this.worn() ? 0.15 : 0.24 }[this.now?.i] ?? 0; return [a + more, b + more, narrow ? 0.66 : 0.8]; } }); this.touch = new Chhuo(this.el, this); this.asked = this.plan.steps.flatMap((s, i) => (s.game ? [i] : []));
    this.lid = quiet(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, hue: { value: new THREE.Vector3(0.05, 0.035, 0.02) } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float k; uniform vec3 hue; void main() { gl_FragColor = vec4(hue, k); }', transparent: true, depthTest: false, depthWrite: false }))); this.lid.frustumCulled = false; this.lid.renderOrder = 99; root.add(this.lid);
    this.place.keep([WORLD[0]]); Promise.all(Object.values(this.P).map((p) => p.ready)).then(() => { if (!this.gone) this.natak = new Natak(this.plan, this.P); });
  },
  getReady(how) { return getReady(this, how, () => Boolean(this.natak) && this.place.ready(WORLD[0]) && mapsReady() && this.words.done && this.duniya.done && Boolean(this.game.map.userData.ready) && WHO.every((n) => this.P[n].map.userData.ready && this.P[n].face.map.userData.ready && this.P[n].face.relief.userData.ready)); },
  worn() { return Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },

  tick(time, delta) {
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t = stepSeconds(), clock = this.starts[i] + t, lang = this.spoken(); U.beat.value = WAVES.beat.value = clock; this.place.renderer = this.el.sceneEl.renderer; if (!this.natak) return; const sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000);
    if (!this.now || this.now.i !== i) this.place.keep([WORLD[i], WORLD[Math.min(9, i + 1)]]); this.natak.worn = this.worn(); this.natak.wide = this.worn() ? 1.78 : this.el.sceneEl.camera?.aspect ?? 1.78; if (this.now && this.now.i !== i) this.touch.fresh(); this.game.see(i + 1, this.plan.steps[i], t, lang); this.now = { i, t, lang }; this.touch.tick(sec); const s = this.state = this.touch.answer(this.plays(this.natak.at(i, t, lang), t)), [x, y, z] = s.view, view = this.worn() ? [x, 0, Math.max(-0.5, z * 0.5)] : [x, y, z]; U.wind.value = WAVES.wind.value = s.wind; this.root.rotation.y = this.worn() && i === 4 ? 0.155 : 0; /* through the lens the long houseboat is turned towards the middle, to its far end */ this.folk.position.set(-view[0], LIFT - view[1], -view[2]); this.root.updateMatrixWorld(true);
    const p = PLACES[s.world]; this.place.stand(s.world, this.duniya.water(s)); this.place.shine(s.world, this.el.sceneEl.object3D); U.folk.value = p.folk; this.shared.sun.set(p.from.x, p.from.y, Math.abs(p.from.z) + 0.3).normalize(); BUILD.value = s.build; this.duniya.show(s, clock, t, this.child(), this.worn(), this.natak.wide < 1.62);
    this.stage(s, t, clock); this.presses(s); this.lamp(s, t, clock); this.lights(s, t, clock); this.writes(i, t, clock, lang); this.lantern.windows(this.asked.map((n) => (n < i ? 1 : n === i ? this.game.lights(t) : 0))); this.game.show(t, sec, this.at3 ? [this.at3[0] + this.folk.position.x, this.at3[1] + this.folk.position.y, this.at3[2] + this.folk.position.z] : null); this.lid.visible = s.dark > 0.004; this.lid.material.uniforms.k.value = 0.4 * s.dark;
  },
  /** What the people do about a question: they look at the cards, he thinks, both are glad; she lifts the lantern when a window lights. */
  plays(s, t) {
    const G = this.game, m = G.mood(t); if (!m) return s; const mid = [...G.at(1)], to = this.folk.worldToLocal(this.root.localToWorld(new THREE.Vector3(...(m.to ?? mid)))).toArray(), W = G.right, turn = Math.floor(t / 1.7) % 3; for (const n of WHO) { const a = s.all[n]; if (!a?.here) continue; const F = a.face, kid = KIDS.includes(n), by = kid ? 0 : 0.5; a.gaze = { mixed: [turn === 2 && !m.to ? to : 'child', kid && turn < 2 ? to : 'child', m.ask] }; F.oh *= 1 - m.ask; F.laugh = Math.max(F.laugh * (1 - m.ask * 0.7), 0.85 * m.glad); F.browUp = Math.max(F.browUp, 0.5 * m.ask); if (m.no) a.turn += m.no * 0.15 * Math.sin((t - G.wrong) * 9 + by); a.roll += 0.05 * m.ask * Math.sin(t * 1.1 + by * 4); if (m.glad) a.sink += 0.045 * m.glad * (kid ? 1 : 0.4) * (0.5 - 0.5 * Math.cos((t - W) * 10 + by)); }
    const { guddi: g, bablu: b } = s.all; b.arms[0].push([m.ask * (1 - m.glad) * 0.98, (p) => ({ ...HAATH.show(p, 0, p.toOwn(to), 0.86), own: true })]); b.arms[1].push([m.ask * (1 - m.glad), HAATH.chin(this.P.bablu, 1, t * 0.5)]); for (const j of [0, 1]) b.arms[j].push([m.glad, (p) => HAATH.up(p, j)]); const lift = W < Infinity ? during(t, W + 0.5, W + 3.2, 0.4) : 0; g.arms[0].push([lift, (p) => HAATH.lamp(p, 0, 0.45)]); s.glow = mix(s.glow, 1.15, lift); s.lamp += lift; for (const n of ['amma', 'kaka', 'nanuk', 'dada']) if (s.all[n]?.here && n !== 'dada') s.all[n].arms[1].push([m.glad, (p) => HAATH.thumb(p, 1)]); return s;
  },
  child() { const v = this.eyes ??= new THREE.Vector3(); this.el.sceneEl.camera.getWorldPosition(v); return this.folk.worldToLocal(v).toArray(); },
  /** A place somebody looks at: 'child', a place, somebody's face, or one going over into another. */
  spot(g, child) { if (g && g.mixed) { const [a, b, k] = g.mixed, u = this.spot(a, child), w = this.spot(b, child); return u.map((v, q) => mix(v, w[q], k)); } if (g === 'child' || !g) return child; if (Array.isArray(g)) return g; const p = this.P[g.who]; return p?.headTo ? p.toRoom(p.onHead(0, 0, 0.4)) : child; },

  /** Everybody stands as they should: first bodies and heads, then the hands. */
  stage({ all, worn }, t, clock) {
    const child = this.child(), here = WHO.filter((n) => all[n]?.here); for (const n of WHO) this.P[n].shown(Boolean(all[n]?.here));
    for (const n of here) {
      const s = all[n], p = this.P[n], h = p.info, w = s.way, up = s.up ?? 0; p.detail(s.near); if (!KIDS.includes(n)) p.big = s.big ?? 1; p.wears(KIDS.includes(n) ? worn : s.worn ?? (n === 'nanuk' ? 'snow' : '')); const base = [w.x, w.air + up, w.z, w.yaw]; p.stands(...base);
      const feet = w.feet.map((f, j) => { const [x, y, z] = p.toOwn([f.x, f.y + up, f.z]), turn = f.yaw - base[3]; return { at: [x, h.ankle + y + Math.max(0, Math.sin(f.pitch)) * h.foot * 0.62 + Math.max(0, Math.sin(-f.pitch)) * h.foot * 0.2, z], toe: { yaw: Math.atan2(Math.sin(turn), Math.cos(turn)), pitch: f.pitch }, knee: [Math.sin(turn) * 0.5 + (j ? -0.08 : 0.08), 0, 1] }; }), long = h.hip - h.ankle, breath = Math.sin(clock * 1.5 + n.length), walk = w.much; let hip = h.hip - s.sink; for (const f of feet) { const d = Math.hypot(f.at[0] - Math.sign(f.at[0]) * h.hx, f.at[2]); hip = Math.min(hip, f.at[1] + Math.sqrt(Math.max(0.01, (long * 0.996) ** 2 - d * d))); }
      const how = { hips: { at: [0.012 * w.swing, hip, 0], yaw: s.swivel - 0.12 * w.swing, pitch: s.lean + 0.03 * walk, roll: s.side + 0.02 * w.swing }, back: { yaw: s.twist + 0.2 * w.swing, pitch: s.bow + 0.01 * breath, roll: s.tilt - 0.02 * w.swing }, head: { yaw: s.turn, pitch: s.nod, roll: s.roll }, legs: s.legs ?? feet, arms: false };
      const f = { ...s.face }; f.shut = Math.max(f.shut, this.blink(clock, n)); for (const e of ['glad', 'shut']) f[e] = smooth((clamp01(f[e]) - 0.28) / 0.44); f.shut *= 1 - f.glad; const open = f.laugh + f.oh + f.kiss; if (open > 1) for (const e of ['laugh', 'oh', 'kiss']) f[e] /= open; f.smile *= 1 - Math.min(1, open); p.pose(how); this.looks(p, s, child, clock, f);
    }
    for (const n of here) { const s = all[n], p = this.P[n]; for (const i of [0, 1]) { let a = this.rests(p, i, s.way, clock); for (const [much, how] of s.arms[i]) if (much > 0.002) a = blend(a, this.own(p, i, typeof how === 'function' ? how(p) : how), smooth(clamp01(much))); p.reach(i, a); } } void t;
  },
  rests(p, i, w, clock) { const a = p.hang(i), s = i ? -1 : 1, sw = -s * w.swing * 0.5 * (p.info.up + p.info.fore); return { ...a, at: [a.at[0], a.at[1] + 0.25 * Math.abs(sw) + 0.003 * Math.sin(clock * 1.5), a.at[2] + sw], along: [a.along[0], a.along[1], a.along[2] + sw * 1.6], lift: 0, hand: HANDS.soft }; },
  own(p, i, how) { const { room, own, ...a } = how; a.lift ??= 0; a.elbow ??= p.chestWay(i ? -0.8 : 0.8, -0.8, -0.2); if (own) return a; if (room) return { ...a, at: p.toOwn(a.at), along: p.wayToOwn(a.along), palm: p.wayToOwn(a.palm) }; return { ...a, at: p.onChest(...a.at).toArray(), along: p.chestWay(...a.along), palm: p.chestWay(...a.palm), elbow: p.chestWay(...a.elbow) }; },
  /** Both eyes on one point; what lies farther to the side the head turns to. */
  looks(p, s, child, clock, face) {
    const to = p.toOwn(this.spot(s.gaze, child)), own = p.who.charCodeAt(1), M = this.M ??= new THREE.Matrix4(), v = this.v ??= new THREE.Vector3(), E = p.face.head.eye, see = () => { v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); return [E.at[0], -E.at[0]].map((x) => { const c = Math.max(0.6, v.z - E.at[2]); return [Math.atan2(v.x - x, c), Math.atan2(v.y - E.at[1], Math.hypot(v.x - x, c))]; }); }, soft = (x, m) => m * Math.tanh(x / m); v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); const yaw = Math.atan2(v.x, v.z), up = Math.atan2(v.y, Math.hypot(v.x, v.z)), front = 1 - smooth((Math.abs(yaw) - 2.6) / 0.5), turn = front * clamp((yaw - soft(yaw, 0.2)) * s.follow, -0.8, 0.8), nod = clamp(-(up - soft(up, 0.14)) * s.follow, -0.5, 0.55); p.nod({ yaw: s.turn + turn + 0.012 * drift(clock * 0.8, own), pitch: s.nod + nod + 0.01 * drift(clock, own + 1), roll: s.roll });
    const [l, r] = see(), mid = (l[0] + r[0]) / 2, high = (l[1] + r[1]) / 2, apart = clamp((r[0] - l[0]) / 2, -0.02, 0.13), x = front * soft(mid, 0.34) + 0.005 * drift(clock * 3.1, own), y = soft(high, 0.24) + 0.003 * drift(clock * 2.7, own + 2); p.feel(face, [[x - apart, y], [x + apart, y]], 0);
  },
  blink(clock, who) { const own = who.length * 1.3 + who.charCodeAt(0) * 0.37, beat = 3.1 + 0.9 * some(who.charCodeAt(1), 5), n = Math.floor((clock + own) / beat), q = (clock + own) - n * beat - 0.8 * some(n, 9); return q < 0 || q > 0.24 ? 0 : q < 0.08 ? smooth(q / 0.08) : 1 - smooth((q - 0.1) / 0.14); },
  presses(s) { const m = this.under, M = this.pressed ??= new THREE.Matrix4(), V = new THREE.Vector3(); let n = 0; for (const who of WHO) { const f = s.all[who]; if (!f?.here || n > 6) continue; const long = this.P[who].info.foot; for (const w of f.way.feet) { const k = Math.max(1e-4, clamp01(1 - w.y * 7)); M.makeRotationY(w.yaw).scale(V.set(long * k, 1, long * 1.75 * k)).setPosition(w.x + Math.sin(w.yaw) * long * 0.18, (f.up ?? 0) + 0.008 + n * 0.0006, w.z + Math.cos(w.yaw) * long * 0.18); m.setMatrixAt(n, M); n += 1; } } m.count = n; m.instanceMatrix.needsUpdate = true; },
  /** The lantern hangs from her hand and lights what is near. */
  lamp(s, t, clock) { const p = this.P[s.holds], i = 0; if (!p.arms) return; const g = p.toRoom(p.inHand(i, 0.02, 0.42, 0.1)), w = s.all[s.holds].way; this.lantern.show([g[0], g[1] - 0.012, g[2]], w.yaw - 0.35 + 0.1 * Math.sin(clock * 0.9), 0.06 * Math.sin(clock * 1.9) + 0.12 * w.swing + (s.swinging ?? 0), s.glow * (0.96 + 0.04 * Math.sin(clock * 7.3) * Math.sin(clock * 3.1))); this.lantern.group.updateMatrixWorld(true); LAMP.lampAt.value.copy(this.lantern.light()); LAMP.lampMuch.value = s.lamp * s.glow; LAMP.lampFar.value = 1.7 + 0.8 * s.lamp; void t; },
  /** Small lights and soft smoke. */
  lights(s, t, clock) {
    const L = this.shine, H = this.haze, v = this.lie ??= new THREE.Vector3(); L.begin(); H.begin(); const o = this.folk.position, put = (S, p, r, c) => { v.set(...p).add(o); S.add([v.x, v.y, v.z], Array.isArray(r) ? r : [r, r], c); }; LAMP.lampAt.value.toArray(this.at3 ??= [0, 0, 0]); L.add(this.at3, [0.62 * s.glow, 0.62 * s.glow], [1, 0.72, 0.36, 0.42 * s.glow]); L.add(this.at3, [1.7 * s.glow, 1.7 * s.glow], [1, 0.62, 0.28, 0.13 * s.glow]); this.duniya.airs(s, t, clock, { put, L, H }); if (this.now.i === 8 && this.calm) { /* under the big tree the word stands before a calm deep shade, so that no leaf runs into its letters */ const [x, y, z, w, h] = this.calm; for (const [k, q] of [[1.8, 0.66], [1.35, 0.66]]) H.add([x, y + 0.02, z - 0.3], [w * k * 1.15, h * k * 1.12], [0.035, 0.07, 0.03, q]); } /* the lantern shines on the child at "you" */ const u = s.onUs ?? 0; if (u > 0) { const [x, y, z] = this.at3; for (let k = 0; k < 7; k += 1) { const q = (k + (clock * 0.55) % 1) / 7; put(L, [mix(x, 0.1, q), mix(y, 0.95, q), mix(z, -0.95, q)], 0.35 + 1.5 * q, [1, 0.76, 0.42, 0.12 * u * during(q, 0, 1, 0.15, 0.35)]); } put(L, [x, y, z + 0.05], 2.2, [1, 0.72, 0.36, 0.22 * u]); } /* a breath of light where a pointer rests or a hand has touched */ for (const th of this.touch.things.values()) { let k = 0.16 * th.warm; const l = th.list.at(-1); if (l) k = Math.max(k, 0.3 * Math.max(0, 1 - (this.touch.now - l.at) / 0.5)); if (k > 0.01 && th.here) { this.root.worldToLocal(v.copy(th.at).lerp(this.eyes, 0.1)); L.add([v.x, v.y, v.z], [th.r * 2.6, th.r * 2.6], [1, 0.88, 0.6, k]); } } void after; L.end(); H.end(); void during; void HAATH;
  },
  writes(i, t, clock, lang) { const worn = this.worn(), a = this.el.sceneEl.camera?.aspect ?? 1.78, half = 0.839 * 2 * a, W = this.words, S = this.plan.steps[i], from = i === 0 || i === 9 ? this.natak.when(i, 'many', lang) : this.natak.when(i, 'name', lang), wide = Math.min(1.75, half * 0.62), at = worn ? [i === 4 ? -0.94 : -1.14, i === 4 ? 2.3 : 2.44, -2, 1.1, 0.95] : [-half + 0.16 + wide / 2, 2.8, -2, wide, 1.45]; this.calm = at; W.begin(); W.say(i, Math.max(0.35, from - 0.06), t, smooth((t - (S.length - 0.35)) / 0.2), at, clock); },
  remove() { this.gone = true; this.touch.remove(); this.game.remove(); this.place.remove(); this.duniya.remove(); this.lantern.remove(); for (const p of Object.values(this.P)) p.remove(); this.words.remove(); for (const s of [this.shine, this.haze]) { s.mesh.geometry.dispose(); s.mesh.material.uniforms.map.value.dispose(); s.mesh.material.dispose(); } this.under.geometry.dispose(); this.under.material.map.dispose(); this.under.material.dispose(); this.under.dispose(); this.lid.geometry.dispose(); this.lid.material.dispose(); this.shared.iris.dispose(); this.shared.hairs.dispose(); letStuffGo(); this.el.removeObject3D('play'); },
});
