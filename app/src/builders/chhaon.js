/**
 * "Trees around us": a grandfather and a girl of five go down the lane of their village, round the pond, from tree to tree.
 *
 *   chhaon-gaon.js   the plan of the village      chhaon-jagah.js  the village itself       chhaon-dhoop.js  the light of the day
 *   chhaon-ped.js    the six trees and all bark   chhaon-roop.js   shapes of fruit          chhaon-cheez.js  what they hold and use
 *   chhaon-natak.js  who does what, and when      chhaon-chaal.js  how they walk            chhaon-haath.js  what hands do
 *   chhaon-tan.js    a body, its bones and hands  chhaon-chehra.js a face                   chhaon-aankh.js  eyes     chhaon-baal.js  hair
 *   chhaon-word.js   the names                    chhaon-gilhari.js the squirrel        chhaon-chidiya.js the nests and birds
 *   chhaon-saaz.js   coconut, banana, small tree  chhaon-khel.js   the questions          chhaon-chhuo.js  what a touch does
 *
 * Everything is a pure sum of the lesson's clock (lesson-seconds.js), so every headset sees the same; only what a child chose or touched is its own. The plan (words, times, order) is written by
 * tools/build/trees.js: change the lesson there. Shapes and pictures: tools/build/chhaon-*.js.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { softDot, sprites } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { iris } from './chhaon-aankh.js';
import { strands } from './chhaon-baal.js';
import { Cheez } from './chhaon-cheez.js';
import { Chhuo } from './chhaon-chhuo.js';
import { Ghonsla } from './chhaon-chidiya.js';
import { Dhoop } from './chhaon-dhoop.js';
import { KINDS } from './chhaon-gaon.js';
import { Gilhari } from './chhaon-gilhari.js';
import { Jagah } from './chhaon-jagah.js';
import { HAATH } from './chhaon-haath.js';
import { Khel } from './chhaon-khel.js';
import { Natak, WHO } from './chhaon-natak.js';
import { HOLE, Saaz } from './chhaon-saaz.js';
import { letGo } from './chhaon-ped.js';
import { HANDS, Vyakti } from './chhaon-tan.js';
import { Shabd } from './chhaon-word.js';
import { U, after, blend, clamp, clamp01, drift, during, mix, quiet, smooth, some, spots } from './chhaon-stuff.js';

/** The ground lies this much higher than the floor of the room: small feet are seen over the words of the teacher's bar. */
const LIFT = 0.2;
/** Which steps ask something: each right answer lets one flower open. Where the flowers stand by the people in those steps, and at last round the small tree. */
const ASKED = [1, 2, 4, 6, 7], PATCH = { 1: [0.24, -2.2], 2: [-0.06, -2.2], 4: [-0.14, -2.2], 6: [-0.06, -2.2] }, ROUND = [[0.36, -0.12], [0.2, -0.32], [-0.1, -0.36], [0.05, 0.27], [-0.3, 0.16]];
/** How far to the right the calm side goes in those steps, in metres. */
const CALM = { 1: 0.02, 2: -0.2, 4: -0.2, 6: -0.36, 7: -0.2 };

AFRAME.registerComponent('chhaon', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); this.starts = this.plan.steps.reduce((l, s) => [...l, l.at(-1) + s.length], [0]); const root = this.root = new THREE.Group(), folk = this.folk = new THREE.Group(); this.place = new Jagah(root); root.add(folk); this.light = new Dhoop(root);
    this.shared = { iris: iris(), hairs: strands(), sun: new THREE.Vector3(-0.4, 0.6, 0.7).normalize() }; this.P = Object.fromEntries(WHO.map((who) => [who, new Vyakti(folk, who, this.shared)])); for (const p of Object.values(this.P)) p.shown(false);
    this.words = new Shabd(root, this.plan.steps); this.squirrel = new Gilhari(folk); this.shine = spots(sprites(40, softDot(96), { order: 6, glow: 0.75 })); root.add(this.shine.mesh); this.el.setObject3D('play', root); this.game = new Khel({ el: this.el, root, column: () => this.column() }); this.touch = new Chhuo(this.el, this);
    /* a soft dark spot under each foot: they stand ON the ground */ this.under = quiet(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDot(64), color: '#1c1206', transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false }), 5)); this.under.frustumCulled = false; this.under.renderOrder = 1; folk.add(this.under);
    this.lid = quiet(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(0.02, 0.03, 0.012, k); }', transparent: true, depthTest: false, depthWrite: false }))); this.lid.frustumCulled = false; this.lid.renderOrder = 99; root.add(this.lid);
    this.place.trees.mango.ready.then(() => { if (this.gone) return; const h = this.place.trees.mango.head; const cells = Object.fromEntries(h.cells.map((c, i) => [c, h.sheet[i]])); this.cheez = new Cheez(folk, cells); this.saaz = new Saaz(folk, cells); this.nests = new Ghonsla(folk, cells); }); Promise.all(Object.values(this.P).map((p) => p.ready)).then(() => { if (this.gone) return; this.natak = new Natak(this.plan, this.P); this.warm(); }); this.place.trees.mango.ready.then(() => this.warm());
  },
  /** The programs of the graphics card are begun early, side by side, while pictures are still on their way: then nobody waits for them. */
  warm() { const { sceneEl } = this.el, r = sceneEl.renderer; if (this.gone || !r || !sceneEl.camera) return; this.light.show(this.light.mixed('morning'), sceneEl.object3D); r.compile(this.root, sceneEl.camera, sceneEl.object3D); },
  getReady(how) { return getReady(this, how, () => Boolean(this.natak && this.cheez) && this.place.done && this.words.done && Boolean(this.game.map.userData.ready) && WHO.every((n) => this.P[n].map.userData.ready && this.P[n].face.map.userData.ready && this.P[n].face.relief.userData.ready)); },
  worn() { return Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },

  /** From where to where the calm side of the picture goes, at the depth of the cards. */
  column() { const a = this.el.sceneEl.camera?.aspect ?? 1.78, to = CALM[this.now?.i] ?? -0.2; return this.worn() ? [Math.max(-1.78, to - 1.75), to] : [Math.max(-0.839 * 1.9 * a + 0.17, to - 2.34), to]; },
  /** The two people take part in the question: they look at the one a pointer is on, are glad with the child, and shake their heads kindly. The flowers so far stand by them. */
  plays(s, t, i) {
    const n = ASKED.indexOf(i), G = this.game, [k, open] = G.blooms(t), at = (q) => (i > 6 ? [HOLE[0] + ROUND[q][0], 0, HOLE[2] + ROUND[q][1]] : [PATCH[i][0] + [0, 0.13, 0.26, 0.06][q], 0, PATCH[i][1] + [0, -0.05, 0.02, 0.12][q]]); if (n >= 0 || i === 8) s.props.flowers = ROUND.map((_, q) => ({ at: at(q % (i > 6 ? 5 : 4)), k: i === 8 || (i === 7 && q < 4) ? 1 : q < n ? after(t, G.yours - 0.3 + q * 0.12, 0.6) : q === n ? k : 0, open: q === n ? open : 1, big: 1.25 }));
    const m = G.mood(t); if (!m) return s; for (const who of WHO) { const a = s.all[who], F = a.face, own = who === 'nana' ? 0.2 : 0; if (m.to) a.gaze = { mixed: ['child', this.folk.worldToLocal(new THREE.Vector3(...m.to)).toArray(), m.ask] }; F.laugh = Math.max(F.laugh, 0.8 * m.glad); F.browUp = Math.max(F.browUp, 0.45 * m.ask); a.turn += (m.no ? 0.16 * m.no * Math.sin((t - G.wrong) * 9 + own) : 0); a.roll += 0.05 * m.ask * Math.sin(t * 1.1 + own * 9); const free = (j) => 1 - clamp01(4 * Math.max(0, ...a.arms[j].map(([w]) => w))); if (who === 'chutki') { const w = [free(0), free(1)]; for (const j of [0, 1]) a.arms[j].push([m.glad * w[j], (p) => HAATH.up(p, j)]); if (!a.fly && m.glad) a.sink += 0.04 * m.glad * (0.5 - 0.5 * Math.cos((t - G.right) * 10)); } else a.arms[1].push([m.glad * free(1), (p) => HAATH.thumb(p, 1)]); } return s;
  },

  tick(time, delta) {
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t = stepSeconds(), clock = this.starts[i] + t, lang = this.spoken(); U.beat.value = clock; if (!this.natak || !this.cheez) return;
    if (this.now && this.now.i !== i) this.touch.fresh(); const sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000); this.game.see(i + 1, this.plan.steps[i], t, lang); this.now = { i, t, lang }; this.touch.tick(sec); this.natak.more = this.touch.before(); const s = this.state = this.touch.answer(this.plays(this.natak.at(i, t, lang), t, i)); U.wind.value = s.wind ?? 1; const [x, y, z] = s.view, view = this.worn() ? [x, 0, Math.max(-0.5, z * 0.5)] : [x, y, z]; this.place.stand(s.stand, [view[0], view[1] - LIFT, view[2]]); this.folk.position.set(-view[0], LIFT - view[1], -view[2]); this.folk.updateMatrixWorld(true);
    this.sunNow = this.light.mixed(s.hour[0], s.hour[1] ?? s.hour[0], s.hour[2] ?? 0); this.place.hour(this.sunNow); this.light.show(this.sunNow, this.el.sceneEl.object3D, { face: [0.85, 0.85, 0.85, s.stand === 'roof' ? 1.15 : 0.85, 0.95, 1.5, 2.6, 2.9, 2.7][i] }); this.shared.sun.set(this.sunNow.to.x, this.sunNow.to.y, Math.abs(this.sunNow.to.z)).normalize();
    const near = this.stage(s, t, clock); this.presses(s); this.cheez.show({ P: this.P, props: s.props, clock }); this.nests.show(s.props.nest ?? null, clock); this.saaz.show({ P: this.P, props: s.props, clock, crown: i === 4 ? this.crown() : null }); this.runs(s, t, clock); const most = s.lit ? Math.max(...KINDS.map((k) => s.lit[k])) : 0; KINDS.forEach((k, n) => { const G = s.glow, q = s.lit ? 0.7 * s.lit[k] : G ? during(t, G.from + n * G.each, G.from + n * G.each + 0.9, 0.2, 0.6) : 0; this.place.trees[k].lit(s.lit ? Math.round((0.5 * s.lit[k] - 0.2 * (most - s.lit[k])) * 40) / 40 : 0.35 * q); this.place.trees[k].stirred(0.5 * q + (k === this.hero(s) ? s.stir : 0) + 0.8 * (s.trees[k] ?? 0)); }); this.lights(s, t, clock); this.writes(i, t, clock, lang); { const F = s.props.flowers?.[ASKED.indexOf(i)]?.at; this.game.show(t, sec, F ? [F[0] + this.folk.position.x, F[1] + 0.24 + this.folk.position.y, F[2] + this.folk.position.z] : null); } this.lid.visible = s.dark > 0.004; this.lid.material.uniforms.k.value = s.dark; void near;
  },
  /** Where the rope is tied, under the leaves of the palm (the child's own space, as the step begins). */
  crown() { const p = this.place.onTree('coconut', [0, this.place.trees.coconut.head.tall * 0.86, 0]); return [p[0] - this.folk.position.x, p[1] - this.folk.position.y, p[2] - this.folk.position.z]; },
  hero(s) { return s.stand === 'roof' ? 'banyan' : s.stand; },

  child() { const v = this.eyes ??= new THREE.Vector3(); this.el.sceneEl.camera.getWorldPosition(v); return this.folk.worldToLocal(v).toArray(); },
  /** A place somebody looks at: 'child', 'fruit', a place, or somebody's face; or one going over into another. */
  spot(g, child) { if (g && g.mixed) { const [a, b, k] = g.mixed, u = this.spot(a, child), w = this.spot(b, child); return u.map((v, q) => mix(v, w[q], k)); } if (g === 'child' || !g) return child; if (g === 'nut') return this.saaz.nut.position.toArray(); if (g === 'phal') return this.saaz.phal.position.toArray(); if (g === 'fruit') { const c = this.P.chutki; return c.headTo ? c.toRoom(c.onChest(0, 0.66, 0.5)) : child; } if (Array.isArray(g)) return g; const p = this.P[g.who]; return p?.headTo ? p.toRoom(p.onHead(0, 0, 0.4)) : child; },

  /** Everybody stands as they should: first bodies and heads, then the hands. */
  stage({ all, props }, t, clock) {
    const child = this.child();
    for (const n of WHO) {
      const s = all[n], p = this.P[n], h = p.info, w = s.way, fly = s.fly; p.shown(s.here); p.detail('near'); const base = fly ? [fly.x, 0, fly.z, fly.yaw] : [w.x, w.air, w.z, w.yaw]; p.stands(...base);
      const feet = w.feet.map((f, j) => { const [x, y, z] = p.toOwn([f.x, f.y, f.z]), turn = f.yaw - base[3]; return { at: [x, h.ankle + y + Math.max(0, Math.sin(f.pitch)) * h.foot * 0.62 + Math.max(0, Math.sin(-f.pitch)) * h.foot * 0.2, z], toe: { yaw: Math.atan2(Math.sin(turn), Math.cos(turn)), pitch: f.pitch }, knee: [Math.sin(turn) * 0.5 + (j ? -0.08 : 0.08), 0, 1] }; }), long = h.hip - h.ankle, breath = Math.sin(clock * 1.5 + n.length), walk = w.much; let hip = h.hip - s.sink; if (fly) hip = fly.y + fly.seat; else for (const f of feet) { const d = Math.hypot(f.at[0] - Math.sign(f.at[0]) * h.hx, f.at[2]); hip = Math.min(hip, f.at[1] + Math.sqrt(Math.max(0.01, (long * 0.996) ** 2 - d * d))); }
      const how = { hips: { at: [0.012 * w.swing, hip, 0], yaw: s.swivel - 0.12 * w.swing, pitch: s.lean + 0.03 * walk, roll: s.side + 0.02 * w.swing }, back: { yaw: s.twist + 0.2 * w.swing, pitch: s.bow + 0.01 * breath, roll: s.tilt - 0.02 * w.swing }, head: { yaw: s.turn, pitch: s.nod, roll: s.roll }, legs: s.legs ?? feet, arms: false };
      const f = { ...s.face }; f.shut = Math.max(f.shut, this.blink(clock, n)); for (const e of ['glad', 'shut']) f[e] = smooth((clamp01(f[e]) - 0.28) / 0.44); f.shut *= 1 - f.glad; const open = f.laugh + f.oh + f.kiss; if (open > 1) for (const e of ['laugh', 'oh', 'kiss']) f[e] /= open; f.smile *= 1 - Math.min(1, open);
      if (n === 'chutki') p.lays(fly ? 1 : 0, fly ? hip + 0.02 : h.hip); p.pose(how); this.looks(p, s, child, clock, f);
    }
    for (const n of WHO) { const s = all[n], p = this.P[n]; for (const i of [0, 1]) { let a = this.rests(p, i, s.way, clock); for (const [much, how] of s.arms[i]) if (much > 0.002) a = blend(a, this.own(p, i, typeof how === 'function' ? how(p) : how), smooth(clamp01(much))); p.reach(i, a); } } void t; void props;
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

  presses(s) { const m = this.under, M = this.pressed ??= new THREE.Matrix4(), T = this.turned ??= new THREE.Matrix4(); let n = 0; const lay = (x, z, wide, long, yaw, k) => { M.makeRotationY(yaw).scale(new THREE.Vector3(Math.max(1e-4, wide * k), 1, Math.max(1e-4, long * k))).setPosition(x, 0.008 + n * 0.0006, z); m.setMatrixAt(n, M); n += 1; }; void T; for (const who of WHO) { const f = s.all[who], long = this.P[who].info.foot; for (const w of f.way.feet) lay(w.x + Math.sin(w.yaw) * long * 0.18, w.z + Math.cos(w.yaw) * long * 0.18, long * 1.0, long * 1.75, w.yaw, f.fly ? 0 : clamp01(1 - w.y * 7)); } const q = s.squirrel; lay(q ? q.at[0] : 0, q ? q.at[2] : 0, 0.2, 0.36, q ? q.turn : 0, q ? clamp01(1 - 4 * Math.max(0, q.at[1])) : 0); m.instanceMatrix.needsUpdate = true; },
  /** The squirrel runs in bursts, sits up and nibbles. */
  runs(s, t, clock) { const q = s.squirrel, g = this.squirrel; g.group.visible = Boolean(q); /* onto a shoulder in one long leap */ if (q?.perch?.k > 0) { const p = this.P[q.perch.who], J = p.info.arms[1].shoulder, [x, y, z] = p.toRoom([J[0] * 1.12, J[1] + 0.03, J[2] + 0.01]), k = q.perch.k; q.at = [mix(q.at[0], x, k), mix(q.at[1], y, k) + 0.42 * Math.sin(Math.PI * k), mix(q.at[2], z, k)]; } if (q) g.pose({ at: q.at, turn: q.turn, up: q.up, hop: q.hop, nib: q.nib, nut: q.nut, tail: q.up, clock, flick: q.flick ?? 0, big: q.big ?? 1.85, run: q.run, gait: q.gait ?? 0, hi: q.hi ?? 0, look: q.look ?? [0, 0] }); },
  /** Small lights: a drop of juice, clean teeth, the trees that are shown. */
  lights(s, t, clock) {
    const L = this.shine, v = this.lie ??= new THREE.Vector3(), eye = this.eyeAt ??= new THREE.Vector3(), put = (p, r, c) => { v.set(...p).add(this.folk.position); L.add([v.x, v.y, v.z], [r, r], c); }; this.el.sceneEl.camera.getWorldPosition(eye); L.begin(); if (s.twinkle) for (const [n, more] of [['chutki', 0], ['nana', 0.35]]) { const k = during(t, s.twinkle + more, s.twinkle + more + 0.7, 0.2, 0.4), p = this.P[n]; if (k > 0.01) put(p.toRoom(p.onHead(0.12, p.face.head.mouth.y + 0.03, 0.98)), 0.045 * k, [1, 1, 0.96, 0.9 * k]); }
    if (s.glow || s.lit) KINDS.forEach((k, n) => { const q = s.lit ? 1.5 * s.lit[k] : during(t, s.glow.from + n * s.glow.each - 0.1, s.glow.from + n * s.glow.each + 1.0, 0.25, 0.7); if (q < 0.01) return; const p = this.place.onTree(k, [0, k === 'coconut' ? 7 : k === 'banana' ? 2.2 : 3.6, 0]); v.set(...p); const r = k === 'banyan' ? 11 : 7.5; L.add([v.x, v.y, v.z], [r, r], [1, 0.88, 0.5, 0.1 * q]); });
    /* a breath of light where a pointer rests or a hand has touched; golden dust out of a tree, glints on the water */ for (const th of this.touch.things.values()) { let k = 0.2 * th.warm; const l = th.list.at(-1); if (l) k = Math.max(k, 0.34 * Math.max(0, 1 - (this.touch.now - l.at) / 0.5)); if (k > 0.01 && th.here) { v.copy(th.at).lerp(eye, 0.12); L.add([v.x, v.y, v.z], [th.r * 3, th.r * 3], [1, 0.9, 0.62, k]); } }
    s.sparks.forEach(([w, q]) => { const pond = w.startsWith('pond'), p = pond ? this.place.pond() : this.place.onTree(w, [0, w === 'coconut' ? 8 : w === 'banana' ? 2.8 : 4, 0]), n = 8, wide = pond ? 2.6 : w === 'banyan' ? 3.4 : 2.2; for (let i = 0; i < n; i += 1) { const a = i * 2.4 + 0.5, r = wide * Math.sqrt((i + 0.6) / n), k = during(q, i * 0.09, i * 0.09 + (w === 'pond2' ? 2.4 : 1.4), 0.2, 0.7) * (0.6 + 0.4 * Math.sin(q * 9 + i * 2)); v.set(p[0] + Math.cos(a) * r, p[1] + (pond ? 0.04 : 0.5 * Math.sin(a) * r - 0.5 * q), p[2] + (pond ? Math.sin(a) * r * (w === 'pond2' ? 1.2 : 0.7) : 0)).lerp(eye, pond ? 0 : 0.2); L.add([v.x, v.y, v.z], pond ? [0.5, 0.16] : [0.3, 0.3], [1, 0.93, 0.62, 0.85 * k]); } }); L.end(); void clock;
  },
  writes(i, t, clock, lang) { const worn = this.worn(), a = this.el.sceneEl.camera?.aspect ?? 1.78, half = 0.839 * 2 * a, W = this.words, S = this.plan.steps[i], from = this.natak.when(i, Object.keys(S.at)[i === 0 ? 1 : 0], lang), at = worn ? [-1.14, 2.44, -2, 1.1, 0.95] : [-half + 0.16 + Math.min(1.75, half * 0.62) / 2, 2.8, -2, Math.min(1.75, half * 0.62), 1.45]; W.begin(); if (t < 90) W.say(i, Math.max(0.35, from - 0.06), t, smooth((t - (i === 3 ? this.natak.dive - 0.4 : S.length - 0.35)) / 0.2), at, clock); },
  remove() { this.gone = true; this.touch.remove(); this.game.remove(); this.light.remove(); for (const p of Object.values(this.P)) p.remove(); this.place.remove(); this.cheez?.remove(); this.saaz?.remove(); this.nests?.remove(); this.squirrel.remove(); this.words.remove(); this.shine.mesh.geometry.dispose(); this.shine.mesh.material.uniforms.map.value.dispose(); this.shine.mesh.material.dispose(); this.under.geometry.dispose(); this.under.material.map.dispose(); this.under.material.dispose(); this.under.dispose(); this.lid.geometry.dispose(); this.lid.material.dispose(); this.shared.iris.dispose(); this.shared.hairs.dispose(); letGo(); this.el.removeObject3D('play'); },
});
