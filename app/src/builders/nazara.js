/**
 * "Land and water forms": a girl of five and her grandfather stand with the child on an old bastion, high on a hill, and look at the land and the water all round, from a cool morning to a golden evening.
 *
 *   nazara-duniya.js  the sky and all the far land and water     nazara-burj.js     the bastion        nazara-saaman.js  what lies and lives on it     nazara-dhoop.js  the light
 *   nazara-paas.js    a ploughed strip and a dune near by        nazara-jeev.js     oxen, camel, boats, ships, whale, eagle                            nazara-natak.js  who does what, and when
 *   nazara-tan.js     a body, its bones and hands                nazara-chehra.js   a face             nazara-aankh.js   eyes                           nazara-baal.js   hair
 *   nazara-haath.js   what hands do                              nazara-chaal.js    how they walk      nazara-shabd.js   the names                      nazara-khel.js   the questions
 *   nazara-chhuo.js   what a touch does
 *
 * Everything is a pure sum of the lesson's clock (lesson-seconds.js), so every headset sees the same; only what a child chose or touched is its own. On a flat screen the view turns to each form and comes nearer to it. In a
 * headset the view never moves: in the dark between two steps the land is turned round the fort, so that the form lies before the child. The plan (words, times, order) is written by tools/build/landforms.js: change the
 * lesson there. Shapes and pictures: tools/build/nazara-*.js.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { softDot, sprites } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { iris } from './nazara-aankh.js';
import { strands } from './nazara-baal.js';
import { Burj, ROUND } from './nazara-burj.js';
import { Chhuo } from './nazara-chhuo.js';
import { Dhoop } from './nazara-dhoop.js';
import { Duniya, NEARER } from './nazara-duniya.js';
import { HAATH } from './nazara-haath.js';
import { Jeev } from './nazara-jeev.js';
import { Khel } from './nazara-khel.js';
import { Natak, WHO } from './nazara-natak.js';
import { Paas } from './nazara-paas.js';
import { Saaman } from './nazara-saaman.js';
import { Shabd } from './nazara-shabd.js';
import { HANDS, Vyakti } from './nazara-tan.js';
import { U, after, blend, clamp, clamp01, drift, mix, quiet, smooth, some, spots } from './nazara-stuff.js';

/** The floor of the bastion lies this much higher than the floor of the room: feet are seen over the words of the teacher's bar. */
const LIFT = 0.6, RAD = Math.PI / 180;

AFRAME.registerComponent('nazara', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); this.starts = this.plan.steps.reduce((l, s) => [...l, l.at(-1) + s.length], [0]); const root = this.root = new THREE.Group(), turn = this.turning = new THREE.Group(), folk = this.folk = new THREE.Group(), near = this.near = new THREE.Group(); root.add(turn); turn.add(folk); folk.add(near); folk.position.y = LIFT; this.world = new Duniya(turn); this.fort = new Burj(folk); this.light = new Dhoop(root); this.paas = new Paas(near);
    this.shared = { iris: iris(), hairs: strands(), sun: new THREE.Vector3(-0.4, 0.6, 0.7).normalize() }; this.P = Object.fromEntries(WHO.map((who) => [who, new Vyakti(folk, who, this.shared)])); for (const p of Object.values(this.P)) p.shown(false);
    this.life = new Jeev(this.el, this.world.group, near, (...a) => this.world.place(...a)); this.saaman = new Saaman(this.el, folk, this.P); this.words = new Shabd(root, this.plan.steps); this.el.setObject3D('play', root);
    this.dust = spots(sprites(40, softDot(64), { order: 2 })); this.glow = spots(sprites(24, softDot(96), { order: 6, glow: 0.75 })); root.add(this.dust.mesh, this.glow.mesh); this.spray = spots(sprites(60, softDot(64), { order: -3 })); { const m = this.spray.mesh.material; m.uniforms.zoom = U.zoom; m.vertexShader = m.vertexShader.replace('attribute vec4 spot;', 'uniform vec3 zoom; attribute vec4 spot;').replace(/}\s*$/, `${NEARER} }`); m.depthTest = false; } root.add(this.spray.mesh);
    this.game = new Khel({ el: this.el, root, column: () => this.column() }); this.touch = new Chhuo(this.el, this);
    this.under = quiet(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDot(64), color: '#1c0f08', transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false }), 8)); this.under.frustumCulled = false; this.under.renderOrder = 1; folk.add(this.under);
    this.lid = quiet(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(0.03, 0.022, 0.016, k); }', transparent: true, depthTest: false, depthWrite: false }))); this.lid.frustumCulled = false; this.lid.renderOrder = 99; root.add(this.lid);
    Promise.all(Object.values(this.P).map((p) => p.ready)).then(() => { if (this.gone) return; this.natak = new Natak(this.plan, this.P); this.warm(); }); for (const q of [this.life, this.saaman]) q.ready.then(() => this.warm());
  },
  /** The programs of the graphics card are begun early, side by side, while pictures are still on their way: then nobody waits for them. What is seen only later is shown to the card now. */
  warm() { const { sceneEl } = this.el, r = sceneEl.renderer; if (this.gone || !r || !sceneEl.camera) return; this.light.show(sceneEl.object3D, 0, 0, 1); const hid = []; this.root.traverse((o) => { if (!o.visible) { hid.push(o); o.visible = true; } }); r.compile(this.root, sceneEl.camera, sceneEl.object3D); this.root.traverse((o) => { if (!o.isMesh) return; for (const m of [o.material].flat()) for (const v of Object.values(m)) if (v?.isTexture && v.image && (v.image.width ?? 0) > 2) r.initTexture(v); }); for (const o of hid) o.visible = false; },
  getReady(how) { return getReady(this, how, () => Boolean(this.natak) && this.world.done && this.fort.done && Boolean(this.life.done && this.saaman.done) && this.words.done && Boolean(this.game.map.userData.ready) && WHO.every((n) => this.P[n].map.userData.ready && this.P[n].face.map.userData.ready && this.P[n].face.relief.userData.ready)); },
  worn() { return Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** From where to where the calm side of the picture goes, where the cards stand. */
  column() { const two = this.game?.many === 2; if (this.worn()) return two ? [-1.62, -0.3] : [-1.62, 0.34]; const half = 0.839 * 1.9 * (this.el.sceneEl.camera?.aspect ?? 1.78); return [-half + 0.1, two ? -half + 1.95 : 0.42]; },
  wide() { return U.wide.value; },
  /** Where a thing of the far land (`at`, round the eye) is seen, also when the picture has come nearer: a place in the room `deep` metres away. */
  seen(at, out, deep = 11) { const cam = this.el.sceneEl.camera, z = U.zoom.value, e = cam.projectionMatrix.elements; out.set(...at); this.world.group.localToWorld(out); cam.worldToLocal(out); if (out.z > -1) return false; const D = -out.z, x = (out.x / D) * z.x + z.y / e[0], y = (out.y / D) * z.x + z.z / e[5]; if (!this.worn() && (Math.abs(x * e[0]) > 1.15 || Math.abs(y * e[5]) > 1.15)) return false; out.set(x, y, -1).multiplyScalar(deep / Math.hypot(x, y, 1)); cam.localToWorld(out); return true; },

  tick(time, delta) {
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t = stepSeconds(), clock = this.starts[i] + t, lang = this.spoken(), worn = this.worn(), sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000); U.beat.value = clock; if (!this.natak) return; if (this.now && this.now.i !== i) this.touch.fresh(); this.now = { i, t, lang }; this.game.see(i + 1, this.plan.steps[i], t, lang); this.touch.tick(sec);
    const s = this.state = this.touch.answer(this.plays(this.natak.at(i, t, lang, worn), t)), yaw = s.yaw * RAD, spin = s.spin * RAD, eye = this.eyeAt ??= new THREE.Vector3(); this.turning.rotation.y = yaw; this.folk.position.y = worn ? 0 : LIFT; this.near.rotation.y = spin; this.turning.updateMatrixWorld(true); this.el.sceneEl.camera.getWorldPosition(eye); U.wide.value = s.wide; this.world.from(s.air, worn); this.world.tick(this.turning.worldToLocal(eye.clone()), spin); this.world.group.updateMatrixWorld(true);
    U.zoom.value.set(...s.zoom); U.lit.value.set(s.lit); U.run.value = s.run; U.fall.value = s.fall; U.glit.value = s.glit; U.wave.value = s.wave; U.mist.value = s.mist; U.gold.value = s.gold; U.cool.value = s.cool; U.swell.value = s.swell; U.open.value = s.i === 9 ? 1 : 0; U.blow.value = s.blow; U.tops.value.set(...s.tops); U.loop.value.set(...s.loop);
    const side = smooth((-s.yaw - s.spin - 8) / 45); this.light.show(this.el.sceneEl.object3D, yaw + spin, s.gold, 1.15 + 1.7 * side); U.folk.value = 1.24 + 0.63 * side + (s.i === 3 || s.i === 4 ? 0.24 : 0); this.shared.sun.copy(this.light.to).setZ(Math.abs(this.light.to.z)).normalize(); this.saaman.lies(s.base, { pot: s.touch.pot, basket: s.touch.basket }); this.perches(s, clock); this.dust.begin(); this.spray.begin(); this.glow.begin(); this.lives(s, t, clock); this.stage(s, t, clock); this.saaman.wears(); this.holds(s); this.presses(s); this.shines(eye); this.dust.end(); this.spray.end(); this.glow.end(); this.game.show(t, sec); this.writes(i, t, clock, lang, worn); this.lid.visible = s.dark > 0.004; this.lid.material.uniforms.k.value = s.dark;
  },
  /** While something is asked the two look at the cards and at the child, and are glad. */
  plays(s, t) { const m = this.game.mood(t); if (!m) return s; for (const who of WHO) { const a = s.all[who], on = m.to ? this.folk.worldToLocal(this.v0 ??= new THREE.Vector3().set(...m.to)).toArray() : null; this.v0 = null; if (on) a.gaze = { mixed: [a.gaze, on, 0.9 * m.ask] }; a.face.laugh = Math.max(a.face.laugh, 0.85 * m.glad); a.face.browUp = Math.max(a.face.browUp, 0.45 * m.ask); a.roll += 0.07 * m.ask * (who === 'nana' ? -1 : 1); a.turn += 0.12 * m.no * Math.sin(t * 13); if (who === 'chutki') { if (s.tube?.who === 'chutki') a.arms[1].push([m.glad, (p) => HAATH.up(p, 1)]); else for (const j of [0, 1]) a.arms[j].push([m.glad, (p) => HAATH.clap(p, j, t, 1.9)]); } else a.arms[1].push([m.glad, (p) => HAATH.thumb(p, 1)]); } return s; },
  /** A parrot and a pigeon sit on the wall, where this step looks. */
  perches(s, clock) { const at = (az, more) => { const a = (s.base + az) * RAD; return [Math.sin(a) * (ROUND + 0.14), 0.115 + more, -Math.cos(a) * (ROUND + 0.14)]; }, a = -s.base * RAD, T = s.touch; s.birds = { tota: at(s.i === 3 ? 49 : 6, 0), kabutar: at(-47, 0) }; const look = Math.floor(clock / 2.3), turn = mix(some(look, 3), some(look + 1, 3), smooth((clock / 2.3 - look - 0.8) / 0.2)) - 0.5; { const q = T.tota, p = at(s.i === 3 ? 49 : 6, q?.up ?? 0); this.saaman.sits('tota', p, a + 0.5 + 0.5 * turn + (q?.turn ?? 0), 0.42, T.flap.tota > 0.05 ? 1.2 + 0.7 * ((clock * 2.4) % 1) : 0.05, 0.12 * Math.sin(clock * 1.1) + (q?.bow ?? 0) * 0.5); } { const q = T.kabutar, p = at(-47 + 0.8 * Math.sin(clock * 0.4), q?.up ?? 0); this.saaman.sits('kabutar', p, a + 1.1 + 0.4 * turn + (q?.turn ?? 0), 0.3, clock * 0.9 + (q?.q ?? 0)); } },
  /** What moves in the land: near by and far off. */
  lives(s, t, clock) {
    const L = this.life, T = s.touch, i = s.i, lit = T.lit, v = this.w0 ??= new THREE.Vector3(), near = (at, size, hue) => { v.set(...at); this.near.localToWorld(v); this.root.worldToLocal(v); this.dust.add([v.x, v.y, v.z], size, hue); }, away = (x, y, z, size, hue) => { const w = this.world.place(x, y, z); v.set(...w.at); this.world.group.localToWorld(v); this.root.worldToLocal(v); this.spray.add([v.x, v.y, v.z], [size[0] * w.size, size[1] * w.size], hue); }; L.begin(); this.paas.begin();
    if (i !== 6 || !s.air) { if (i !== 9) L.tower(clock, Math.max(s.beam ?? 0, T.beam ?? 0), Math.max(s.litHouse ?? 0, lit.tower ?? 0)); } if ([0, 1, 3, 5, 6, 10].includes(i)) L.lake(clock, Math.max(s.litBoat ?? 0, lit.boat ?? 0), T.rock); if ([0, 5, 7, 8, 10].includes(i)) L.sea(t, clock, { lit: Math.max(s.litBoat ?? 0, lit.sail ?? 0), jump: T.jump, rock: T.sail, fish: i === 7 || T.jump >= 0 });
    if (i === 1) L.eagle(s.eagle, clock, T.hop); if (i === 3) this.paas.khet(s.plough, L, { nod: T.nod, lit: [lit.ox ?? 0, lit.ox ?? 0] }); if (i === 4) { const k = s.camel; this.paas.ret(k.from + k.gone, k.gone, L, { kneel: T.camel, lit: lit.camel ?? 0 }); this.paas.dust(near, 1, clock); }
    if (i === 9 || i === 10) { L.ocean(t, clock, { ship: s.ship ?? 0.5, horn: Math.max(s.litShip ?? 0, lit.ship ?? 0), blow: T.blow, all: i === 9 }); const b = L.spout; if (b && b.q > 0 && b.q < 1) for (let n = 0; n < 22; n += 1) { const q = b.q - 0.25 * some(n, 1); if (q > 0) away(b.at[0] + 14 * (some(n, 2) - 0.5) * q * 2, b.at[1] + 78 * q * (1 - 0.35 * q) * (0.5 + 0.6 * some(n, 3)), b.at[2], [11 + 24 * q, 14 + 26 * q], [0.82, 0.90, 0.94, 0.6 * (1 - q)]); } if (L.spout) for (let n = 0; n < 12; n += 1) { const a = n * 0.52; away(b.at[0] + 78 * Math.cos(a) * Math.sin(b.az) + 20 * Math.sin(a), 1, b.at[2] + 78 * Math.cos(a) * Math.cos(b.az), [34, 9], [0.80, 0.88, 0.90, 0.35]); } }
  },
  child() { const v = this.eyes ??= new THREE.Vector3(); this.el.sceneEl.camera.getWorldPosition(v); return this.folk.worldToLocal(v).toArray(); },
  /** A place somebody looks at: 'child', 'fruit', a place, or somebody's face; or one going over into another. */
  spot(g, child) { if (g && g.mixed) { const [a, b, k] = g.mixed, u = this.spot(a, child), w = this.spot(b, child); return u.map((v, q) => mix(v, w[q], k)); } if (g === 'child' || !g) return child; if (Array.isArray(g)) return g; const p = this.P[g.who]; return p?.headTo ? p.toRoom(p.onHead(0, 0, 0.4)) : child; },

  /** Everybody stands as they should: first bodies and heads, then the hands. */
  stage({ all, props }, t, clock) {
    const child = this.child();
    for (const n of WHO) {
      const s = all[n], p = this.P[n], h = p.info, w = s.way, fly = s.fly; p.shown(s.here); p.detail('near'); const base =  [w.x, w.air, w.z, w.yaw]; p.stands(...base);
      const feet = w.feet.map((f, j) => { const [x, y, z] = p.toOwn([f.x, f.y, f.z]), turn = f.yaw - base[3]; return { at: [x, h.ankle + y + Math.max(0, Math.sin(f.pitch)) * h.foot * 0.62 + Math.max(0, Math.sin(-f.pitch)) * h.foot * 0.2, z], toe: { yaw: Math.atan2(Math.sin(turn), Math.cos(turn)), pitch: f.pitch }, knee: [Math.sin(turn) * 0.5 + (j ? -0.08 : 0.08), 0, 1] }; }), long = h.hip - h.ankle, breath = Math.sin(clock * 1.5 + n.length), walk = w.much; let hip = h.hip - s.sink; if (fly) hip = fly.y + fly.seat; else for (const f of feet) { const d = Math.hypot(f.at[0] - Math.sign(f.at[0]) * h.hx, f.at[2]); hip = Math.min(hip, f.at[1] + Math.sqrt(Math.max(0.01, (long * 0.996) ** 2 - d * d))); }
      const how = { hips: { at: [0.012 * w.swing, hip, 0], yaw: s.swivel - 0.12 * w.swing, pitch: s.lean + 0.03 * walk, roll: s.side + 0.02 * w.swing }, back: { yaw: s.twist + 0.2 * w.swing, pitch: s.bow + 0.01 * breath, roll: s.tilt - 0.02 * w.swing }, head: { yaw: s.turn, pitch: s.nod, roll: s.roll }, legs: s.legs ?? feet, arms: false };
      const f = { ...s.face }; f.shut = Math.max(f.shut, this.blink(clock, n)); for (const e of ['glad', 'shut']) f[e] = smooth((clamp01(f[e]) - 0.28) / 0.44); f.shut *= 1 - f.glad; /* a mouth is closed or clearly open, never a small dark hole */ f.laugh = smooth((f.laugh - 0.2) / 0.3) * Math.max(0.62, f.laugh); f.oh = smooth((f.oh - 0.2) / 0.3) * Math.max(0.55, f.oh); const open = f.laugh + f.oh + f.kiss; if (open > 1) for (const e of ['laugh', 'oh', 'kiss']) f[e] /= open; f.smile *= 1 - Math.min(1, open);
      if (n === 'chutki') p.lays(fly ? 1 : 0, fly ? hip + 0.02 : h.hip); p.pose(how); this.looks(p, s, child, clock, f);
    }
    for (const n of WHO) { const s = all[n], p = this.P[n]; for (const i of [0, 1]) { let a = this.rests(p, i, s.way, clock); for (const [much, how] of s.arms[i]) if (much > 0.002) { const h = typeof how === 'function' ? how(p) : how; if (h) a = blend(a, this.own(p, i, h), smooth(clamp01(much))); } p.reach(i, a); } } void t; void props;
  },
  /** An arm that has nothing to do hangs, a little bent, and swings with the steps. */
  rests(p, i, w, clock) { const a = p.hang(i), s = i ? -1 : 1, sw = -s * w.swing * 0.5 * (p.info.up + p.info.fore); return { ...a, at: [a.at[0], a.at[1] + 0.25 * Math.abs(sw) + 0.003 * Math.sin(clock * 1.5), a.at[2] + sw], along: [a.along[0], a.along[1], a.along[2] + sw * 1.6], lift: 0, hand: HANDS.soft }; },
  /** How a gesture lies in this person's own space. */
  own(p, i, how) { const { room, own, ...a } = how; a.lift ??= 0; a.elbow ??= p.chestWay(i ? -0.8 : 0.8, -0.8, -0.2); if (own) return a; if (room) return { ...a, at: p.toOwn(a.at), along: p.wayToOwn(a.along), palm: p.wayToOwn(a.palm) }; return { ...a, at: p.onChest(...a.at).toArray(), along: p.chestWay(...a.along), palm: p.chestWay(...a.palm), elbow: p.chestWay(...a.elbow) }; },
  /** Both eyes on one point; what lies farther to the side the head turns to. */
  looks(p, s, child, clock, face) {
    const to = p.toOwn(this.spot(s.gaze, child)), own = p.who.charCodeAt(1), M = this.M ??= new THREE.Matrix4(), v = this.v ??= new THREE.Vector3(), E = p.face.head.eye, see = () => { v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); return [E.at[0], -E.at[0]].map((x) => { const c = Math.max(0.6, v.z - E.at[2]); return [Math.atan2(v.x - x, c), Math.atan2(v.y - E.at[1], Math.hypot(v.x - x, c))]; }); }, soft = (x, m) => m * Math.tanh(x / m); v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); const yaw = Math.atan2(v.x, v.z), up = Math.atan2(v.y, Math.hypot(v.x, v.z)), front = 1 - smooth((Math.abs(yaw) - 1.9) / 0.9), turn = front * clamp((yaw - soft(yaw, 0.2)) * s.follow, -1.15, 1.15), nod = clamp(-(up - soft(up, 0.14)) * s.follow * (up < 0 ? s.stoop : 1), -0.5, 0.55); p.nod({ yaw: s.turn + turn + 0.012 * drift(clock * 0.8, own), pitch: s.nod + nod + 0.01 * drift(clock, own + 1), roll: s.roll });
    const [l, r] = see(), mid = (l[0] + r[0]) / 2, high = (l[1] + r[1]) / 2, apart = clamp((r[0] - l[0]) / 2, -0.02, 0.13), x = front * soft(mid, 0.34) + 0.005 * drift(clock * 3.1, own), y = soft(high, 0.24) + 0.003 * drift(clock * 2.7, own + 2); p.feel(face, [[x - apart, y], [x + apart, y]], 0);
  },
  blink(clock, who) { const own = who.length * 1.3 + who.charCodeAt(0) * 0.37, beat = 3.1 + 0.9 * some(who.charCodeAt(1), 5), n = Math.floor((clock + own) / beat), q = (clock + own) - n * beat - 0.8 * some(n, 9); return q < 0 || q > 0.24 ? 0 : q < 0.08 ? smooth(q / 0.08) : 1 - smooth((q - 0.1) / 0.14); },

  /** The telescope: in his hand, its wide end up and away from him; at the eye of one who looks through it, held with both hands; else in the basket. */
  holds(s) {
    const u = s.tube, p = u ? this.P[u.who] : null; if (!p?.headTo) { this.saaman.tube(null); return; } const V = (a) => new THREE.Vector3(...a), rest = { at: p.toRoom(p.inHand(0, 0.02, 0.5, 0.26)), way: p.wayToRoom(p.chestWay(0.38, 0.86, 0.34)) }; let out = rest;
    if (u.k > 0.002) { const E = p.face.head.eye.at, eye = p.toRoom(p.onHead(-Math.abs(E[0]), E[1], E[2] + 0.34)), way = V(u.aim).sub(V(eye)).normalize(), at = V(eye).addScaledVector(way, 0.245), k = smooth(u.k); out = { at: V(rest.at).lerp(at, k).toArray(), way: V(rest.way).lerp(way, k).toArray() }; for (const j of [0, 1]) { const spot = V(eye).addScaledVector(way, j ? 0.13 : 0.27).toArray(), how = HAATH.tube(p, j, spot, way.toArray()), was = this.own(p, j, j ? { ...this.rests(p, j, s.all[u.who].way, 0), own: true } : HAATH.carry(p, 0, 1)); p.reach(j, blend(was, this.own(p, j, how), k)); } } this.saaman.tube(out);
  },
  presses(s) { const m = this.under, M = this.pressed ??= new THREE.Matrix4(), v = this.scaled ??= new THREE.Vector3(); let n = 0; for (const who of WHO) { const long = this.P[who].info.foot; for (const w of s.all[who].way.feet) { const k = Math.max(1e-3, clamp01(1 - w.y * 7)); M.makeRotationY(w.yaw).scale(v.set(long * k, 1, long * 1.75 * k)).setPosition(w.x + Math.sin(w.yaw) * long * 0.18, 0.006 + n * 0.0006, w.z + Math.cos(w.yaw) * long * 0.18); m.setMatrixAt(n, M); n += 1; } } m.instanceMatrix.needsUpdate = true; },
  /** A breath of light where a pointer rests or a hand has touched. */
  shines(eye) { const v = this.v1 ??= new THREE.Vector3(); for (const th of this.touch.things.values()) { let k = 0.2 * th.warm; const l = th.list.at(-1); if (l) k = Math.max(k, 0.34 * Math.max(0, 1 - (this.touch.now - l.at) / 0.5)); if (k > 0.01 && th.here) { v.copy(th.at).lerp(eye, 0.12); this.root.worldToLocal(v); this.glow.add([v.x, v.y, v.z], [th.wide * 2.6, th.wide * 2.6], [1, 0.9, 0.62, k]); } } },
  writes(i, t, clock, lang, worn) { const a = this.el.sceneEl.camera?.aspect ?? 1.78, half = 0.839 * 2 * a, W = this.words, S = this.plan.steps[i], at = this.natak.words(i, lang), from = at.name ?? at.land ?? at.saysLand, wide = Math.min(3, half + 0.4), to = worn ? [-0.36, 2.9, -2.2, 2.5, 1.1] : [-half + 0.24, 2.72, -2, wide, 1.17]; W.begin(); if (t < 190) W.say(i, Math.max(0.35, from - 0.06), t, smooth((t - (S.length - 0.35)) / 0.2), to, clock, !worn); },
  remove() { this.gone = true; this.touch.remove(); this.game.remove(); this.light.remove(); for (const p of Object.values(this.P)) p.remove(); this.life.remove(); this.paas.remove(); this.saaman.remove(); this.world.remove(); this.fort.remove(); this.words.remove(); for (const q of [this.dust, this.spray, this.glow]) { q.mesh.geometry.dispose(); q.mesh.material.uniforms.map.value.dispose(); q.mesh.material.dispose(); } this.under.geometry.dispose(); this.under.material.map.dispose(); this.under.material.dispose(); this.under.dispose(); this.lid.geometry.dispose(); this.lid.material.dispose(); this.shared.iris.dispose(); this.shared.hairs.dispose(); this.el.removeObject3D('play'); },
});
void after;
