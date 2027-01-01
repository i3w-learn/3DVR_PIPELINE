/**
 * "My family": Meena shows her family, one after the other, in the sitting room of her home, in the last warm sun of the day.
 *
 *   kutumb-ghar.js   the room and the court       kutumb-acts.js   who does what, and when      kutumb-chaal.js  how they walk
 *   kutumb-tan.js    a body, its bones and hands  kutumb-chehra.js a face                       kutumb-aankh.js  eyes     kutumb-baal.js  hair
 *   kutumb-haath.js  what hands do                kutumb-cheez.js  what they hold and give      kutumb-word.js   the names
 *   kutumb-khel.js   the game with the cards      kutumb-chhuo.js  what a touch does
 *
 * Everything is a pure sum of the lesson's clock (lesson-seconds.js), so every headset sees the same; only the answers to a touch go by their own.
 * The plan (words, times, order) is written by tools/build/myfamily.js: change the lesson there. Shapes and pictures: tools/build/kutumb-make.js.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { softDot, sprites, studioLight } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { iris } from './kutumb-aankh.js';
import { Kahani, WHO } from './kutumb-acts.js';
import { strands } from './kutumb-baal.js';
import { Cheez } from './kutumb-cheez.js';
import { Chhuo } from './kutumb-chhuo.js';
import { Ghar, SUN } from './kutumb-ghar.js';
import { HAATH } from './kutumb-haath.js';
import { ParivarKhel } from './kutumb-khel.js';
import { Vyakti } from './kutumb-tan.js';
import { Shabd } from './kutumb-word.js';
import { U, blend, clamp, clamp01, drift, mix, quiet, smooth, some, spots, track } from './kutumb-stuff.js';

/** The calm column at the left where names, cards and the frame that waits stand, in metres before the child: from where to where, and how deep. On a flat screen it begins at the edge of the picture. */
const DEEP = -1.9, column = (camera, worn) => { if (worn) return [-1.4, -0.46]; const half = Math.tan(((camera?.fov ?? 80) * Math.PI) / 360) * (-0.6 - DEEP) * (camera?.aspect ?? 1.6); return [Math.max(-1.86, -0.945 * half), -0.64]; };

AFRAME.registerComponent('kutumb', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); this.starts = this.plan.steps.reduce((l, s) => [...l, l.at(-1) + s.length], [0]); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set);
    this.light = studioLight(root, { color: '#ffe2bd', strong: 1.15, from: [4.6, 2.9, -5.2], to: [0.3, 0.9, -1.6] }); this.room = new Ghar(set); this.shared = { iris: iris(), hairs: strands(), sun: new THREE.Vector3(...SUN) }; this.P = Object.fromEntries(WHO.map((who) => [who, new Vyakti(set, who, this.shared)])); for (const p of Object.values(this.P)) p.shown(false);
    this.words = new Shabd(root, this.plan.steps); this.cheez = new Cheez(set, this.room); this.was = {}; this.game = new ParivarKhel({ el: this.el, root, set, plan: this.plan, column: () => this.column() }); this.shine = spots(sprites(24, softDot(96), { order: 6, glow: 0.75 })); root.add(this.shine.mesh); this.el.setObject3D('play', root); this.touch = new Chhuo(this.el, this); Promise.all(Object.values(this.P).map((p) => p.ready)).then(() => { if (!this.gone) this.story = new Kahani(this.plan, this.P); });
  },
  getReady(how) { return getReady(this, how, () => Boolean(this.story) && this.room.done && this.words.done && Boolean(this.game.map.userData.ready) && WHO.every((n) => this.P[n].map.userData.ready && this.P[n].face.map.userData.ready && this.P[n].face.relief.userData.ready)); },
  column() { const s = this.el.sceneEl; return column(s.camera, s.renderer?.xr?.isPresenting); },
  /** Where the second frame waits, in the room. */
  waits() { const [a, b] = this.column(); const s = this.set.position; return [(a + b) / 2 - s.x, 1.0 - s.y, DEEP - s.z]; },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },

  tick(time, delta) {
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t = stepSeconds(), clock = this.starts[i] + t, lang = this.spoken(), { set } = this; this.light.tick(); U.beat.value = clock; U.wind.value = 1 + 2.2 * (this.state?.props.leaf ?? 0); const sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000); this.touch.tick(sec); this.game.see(i + 1, this.plan.steps[i], t, lang); if (!this.story) return; if (this.now && this.now.i !== i) this.touch.fresh();
    /* a step that was left before its end: from how they stood then, softly over into the new one */
    if (this.now && this.now.i !== i) { const own = this.plan.steps[this.now.i].length; this.from = this.now.i === i - 1 && Math.abs(own - this.now.t) < 0.25 && t < 0.3 ? null : { how: this.was, t }; if (this.from) this.slide = { from: set.position.toArray(), t }; } if (this.from && t > this.from.t + 0.5) this.from = null; if (this.slide && t > this.slide.t + 1.2) this.slide = null;
    const s = this.state = this.plays(this.story.at(i, t, lang), t, i); this.moves(s, t); this.touch.answer(s); this.stage(s, t, clock); this.cheez.show(this, s, t, clock); this.room.show(clock, { feet: this.feet(s), glow: s.props.lamp, frame: s.props.frame, swing: s.props.swing, shift: set.position.toArray() }); this.game.show(i, t, sec, set, s.props); this.lights(s, clock); this.writes(i, t, clock, lang); this.now = { i, t, lang };
  },

  /** The set comes nearer or goes back: in a headset only the little way of `glide`, on a flat screen to where the small ones are seen well. After a jump it slides there; where that would be more than half a metre the eye closes for a moment. */
  moves(s, t) {
    const to = this.el.sceneEl.renderer?.xr?.isPresenting ? [0, 0, s.glide] : [s.view[0], s.view[1], s.view[2] - /* a narrow window: grandmother stays inside it */ clamp((1.72 - (this.el.sceneEl.camera?.aspect ?? 1.78)) * 0.4, 0, 0.4) * smooth((s.view[2] - 0.42) / 0.21) - /* and Rani, whole */ clamp((1.72 - (this.el.sceneEl.camera?.aspect ?? 1.78)) * 0.58, 0, 0.27) * smooth((s.view[2] - 0.14) / 0.28)], w = this.slide; if (w && w.far === undefined) w.far = Math.hypot(...to.map((v, j) => v - w.from[j])) > 0.5; const k = w ? smooth((t - w.t) / 1.2) : 1; this.set.position.set(...(w && !w.far ? to.map((v, j) => mix(w.from[j], v, k)) : to));
    const dark = w?.far ? 1 - smooth((t - w.t - 0.06) / 0.34) : 0; if (dark > 0 && !this.lid) { this.lid = quiet(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(0.05, 0.025, 0.015, k); }', transparent: true, depthTest: false, depthWrite: false }))); this.lid.frustumCulled = false; this.lid.renderOrder = 99; this.root.add(this.lid); } if (this.lid) { this.lid.visible = dark > 0.002; this.lid.material.uniforms.k.value = dark; }
  },
  /** What the question does to them: they look at the child and at the cards; after the right one they laugh; at one that does not fit the named one shakes the head a little. */
  plays(s, t, i) {
    const m = this.game.mood(t); if (i === 8 && this.game.playing) { /* found: up he comes from behind the sofa */ const d = s.all.dada, k = smooth((t - this.game.right - 0.1) / 0.5); d.sink *= 1 - k; d.hides *= 1 - k; } if (!this.game.playing || t < this.game.yours) return s; for (const n of WHO) { const a = s.all[n]; if (!a.here) continue; const F = a.face, own = n.length * 0.13; if (m.to && a.near) a.gaze = { mixed: ['child', this.set.worldToLocal(new THREE.Vector3(...m.to)).toArray(), m.ask] }; F.browUp = Math.max(F.browUp, 0.4 * m.ask); if (a.near) a.roll += 0.05 * m.ask * Math.sin(t * 1.1 + own * 9); if (m.no > 0.001 && a.near) a.turn += 0.12 * m.no * Math.sin(t * 11); if (m.glad > 0.001) { const q = t - this.game.right - own; F.laugh = Math.max(F.laugh, 0.8 * m.glad); F.glad = Math.max(F.glad, q > 0.45 && q < 1.0 ? 1 : 0); a.roll += 0.06 * m.glad * Math.sin(q * 7); if (n === 'dada' && i === 8) a.arms.forEach((l, j) => l.push([m.glad, HAATH.up(this.P.dada, j)])); if (n === 'meena') { a.sink += 0.03 * m.glad * (0.5 - 0.5 * Math.cos(q * 10)); for (const i of [0, 1]) a.arms[i].push([m.glad, HAATH.up(this.P.meena, i)]); } } } return s;
  },
  /** The breath of light where a pointer rests or a hand has touched. */
  lights({ all, props }, clock) { const L = this.shine, eye = this.eyeAt ??= new THREE.Vector3(), v = this.lie ??= new THREE.Vector3(); this.el.sceneEl.camera.getWorldPosition(eye); L.begin(); for (const th of this.touch.things.values()) { let k = 0.2 * th.warm; const l = th.list.at(-1); if (l) k = Math.max(k, 0.36 * Math.max(0, 1 - (this.touch.now - l.at) / 0.5)); if (k > 0.01 && th.here) { v.copy(th.at).lerp(eye, 0.12); L.add([v.x, v.y, v.z], [th.r * 3, th.r * 3], [1, 0.9, 0.66, k]); } }
    /* the light that goes over them, one by one: it lies behind the head */ for (const [who, k] of props.glow) { const p = this.P[who]; if (!all[who].here || !p.done) continue; v.set(...p.toRoom(p.onHead(0, 0, -0.4))); this.set.localToWorld(v); const r = p.face.head.size * 7.5; L.add([v.x, v.y, v.z], [r, r], [1, 0.82, 0.45, 0.45 * k]); } if (props.flash > 0.01) { v.set(0.6, 1.2, -1.3); L.add([v.x, v.y, v.z], [5, 4], [1, 0.95, 0.85, 0.13 * props.flash]); } if (props.yours > 0.01) { const [x, y, z] = this.waits(), q = props.yours * (0.85 + 0.15 * Math.sin(clock * 2.2)); const s = this.set.position; L.add([x + s.x, y + s.y, z + s.z - 0.06], [1.75, 1.55], [1, 0.78, 0.4, 0.5 * q]); } L.end(); },

  /** Where the child's eyes are, in the room. */
  child() { const v = this.eyes ??= new THREE.Vector3(); this.el.sceneEl.camera.getWorldPosition(v); return this.set.worldToLocal(v).toArray(); },
  /** A place somebody looks at: 'child', a place, or somebody's face. */
  spot(g, child) { if (g === 'child') return child; if (Array.isArray(g)) return g; const p = this.P[g.who], w = this.at?.[g.who]; return p?.headTo && p.group.visible ? p.toRoom(p.onHead(0, 0, 0.4)) : w ? [w[0], w[1] + 1.2, w[2]] : [0, 1.2, -2]; },
  /** The arm of `who` held out to a place in the room. */
  toward(who, i, to, far) { const p = this.P[who]; return { ...HAATH.show(p, i, p.toOwn(to), far), own: true }; },

  /** Everybody stands as they should: first bodies and heads, then the hands, which may lie on somebody else. */
  stage({ all, only }, t, clock) {
    const child = this.child(), old = this.from, k = old ? smooth((t - old.t) / 0.5) : 1, now = {}; this.at = Object.fromEntries(WHO.map((n) => { const s = all[n], w = s.fly ?? s.way; return [n, [w.x, (w.y ?? 0) - s.sink, w.z]]; })); const list = WHO.filter((n) => all[n].here && this.P[n].done); /* the full net is for Meena and for one more: the one who is named, or whoever is nearest while they change places */ { let best = null, least = 99; for (const n of list) if (n !== 'meena' && !(n === 'dadi' && all.dadi.seat > 0.02) /* only her lighter net can sit */) { const w = this.at[n], off = Math.hypot(w[0] - child[0], w[2] - child[2]); if (!all[n].near && (only || off > 2.3)) continue; const d = off - (all[n].near ? 0.9 : 0) - (n === this.close ? 0.15 : 0); if (d < least) { least = d; best = n; } } this.close = best; } for (const n of WHO) this.P[n].shown(list.includes(n));
    for (const n of list) {
      const s = all[n], p = this.P[n], h = p.info, w = s.way, fly = s.fly, q = fly ? smooth(fly.k) : 0; { const off = Math.hypot(this.at[n][0] - child[0], this.at[n][2] - child[2]); p.detail(n === 'meena' || n === this.close ? 'near' : off > (p.net === 'small' ? 1.8 : 1.95) && all[n].way.z < -2.45 ? 'small' : 'far'); } const from = k < 1 ? old.how[n] : null, at = fly ? [fly.x, fly.y, fly.z, fly.yaw] : [w.x, w.y + w.air, w.z, w.yaw]; if (from) { const turn = Math.atan2(Math.sin(at[3] - from.at[3]), Math.cos(at[3] - from.at[3])); for (let j = 0; j < 3; j += 1) at[j] = mix(from.at[j], at[j], k); at[3] = from.at[3] + turn * k; } p.stands(...at); const spun = s.spin ? at[3] + s.spin : null;
      // Feet stay where they were put down; the hips go as low as the legs ask.
      const feet = w.feet.map((f) => { const [x, y, z] = p.toOwn([f.x, f.y, f.z]), turn = f.yaw - at[3]; return { at: [x, h.ankle + y + Math.max(0, Math.sin(f.pitch)) * h.foot * 0.62 + Math.max(0, Math.sin(-f.pitch)) * h.foot * 0.2, z], toe: { yaw: Math.atan2(Math.sin(turn), Math.cos(turn)), pitch: f.pitch }, knee: [Math.sin(turn) * 0.5 + (f.x === w.feet[0].x ? 0.08 : -0.08), 0, 1] }; }), long = h.hip - h.ankle, sit = s.seat, breath = Math.sin(clock * 1.5 + some(n.length, 2) * 6); let hip = h.hip - s.sink; if (!fly && sit < 0.02) for (const f of feet) { const d = Math.hypot(f.at[0] - Math.sign(f.at[0]) * h.hx, f.at[2]), most = f.at[1] + Math.sqrt(Math.max(0.01, (long * 0.996) ** 2 - d * d)); hip = Math.min(hip, most); }
      if (spun !== null) { /* once round: everything goes with the body, on the toes */ at[3] = spun; p.stands(...at); const up = Math.sin(Math.PI * clamp01((s.spin % 6.2832) / 6.2832)); for (const [j, f] of feet.entries()) { f.toe.pitch += 0.5 * up; f.at[1] += 0.03 * up + 0.05 * up * Math.max(0, Math.sin(s.spin * 2 + j * Math.PI)); } }
      const S = n === 'baby' ? { at: [0, 0.52 - s.sink, -0.17], back: -0.02 } : { at: [0, 0.53, -0.42] /* SEAT in tools/build/kutumb-lap.js */, back: 0 }, legs = s.legs ?? (sit > 0 && n === 'baby' ? [1, -1].map((x) => ({ at: [x * 0.058, 0.5, 0.05] /* on the seat, not in it */, toe: { yaw: x * 0.3, pitch: -0.5 }, knee: [x * 0.3, 1, 0.2] })) : feet), walk = w.much;
      const how = { hips: { at: [0.012 * w.swing, mix(hip, S.at[1], sit), mix(0, S.at[2], sit)], yaw: s.swivel - 0.12 * w.swing, pitch: s.lean + 0.03 * walk, roll: s.side + 0.02 * w.swing }, back: { yaw: s.twist + 0.2 * w.swing, pitch: s.bow + 0.01 * breath + 0.18 * Math.sin(Math.PI * clamp01(sit)), roll: s.tilt - 0.02 * w.swing }, head: { yaw: s.turn, pitch: s.nod, roll: s.roll }, legs, arms: false }; if (fly && !s.legs) how.legs = undefined;
      const f = { ...s.face }; f.shut = Math.max(f.shut, this.blink(clock, n)); for (const e of ['glad', 'shut']) f[e] = smooth((clamp01(f[e]) - 0.28) / 0.44); f.shut *= 1 - f.glad; { const open = f.laugh + f.oh + f.kiss; if (open > 1) for (const e of ['laugh', 'oh', 'kiss']) f[e] /= open; f.smile *= 1 - Math.min(1, open); } if (s.wink) f.shut = s.wink.map((q) => Math.max(f.shut, smooth((q - 0.1) / 0.7) * (1 - f.glad))); if (n === 'meena') p.lays(s.fly?.sits ?? 0); if (n === 'dadi') p.lays(smooth((sit - 0.12) / 0.8), 0.45); now[n] = { at, how, face: f }; if (from) { const b = blend({ hips: from.how.hips, back: from.how.back, head: from.how.head, legs: from.how.legs }, { hips: how.hips, back: how.back, head: how.head, legs: how.legs }, k); Object.assign(how, b); f.glad = k < 0.5 ? 0 : f.glad; } p.pose(how); this.looks(p, s, child, clock, now[n]); void q;
    }
    // The hands: Meena's last, she lays them on others.
    for (const n of [...list.filter((x) => x !== 'meena'), 'meena']) { const s = all[n], p = this.P[n], w = s.way, from = k < 1 ? old.how[n] : null; now[n].arms = [0, 1].map((i) => { let a = this.rests(p, i, w, clock); for (const [much, how] of s.arms[i]) if (much > 0.002) a = blend(a, this.own(p, i, typeof how === 'function' ? how(this) : how), clamp01(much)); if (from?.arms) a = blend(from.arms[i], a, k); p.reach(i, a); return a; }); }
    this.was = now;
  },
  /** An arm that has nothing to do hangs, a little bent, and swings with the steps. */
  rests(p, i, w, clock) { const a = p.hang(i), s = i ? -1 : 1, sw = -s * w.swing * 0.5 * (p.info.up + p.info.fore); return { ...a, at: [a.at[0], a.at[1] + 0.25 * Math.abs(sw) + 0.003 * Math.sin(clock * 1.5), a.at[2] + sw], along: [a.along[0], a.along[1], a.along[2] + sw * 1.6], lift: 0, hand: HANDS_SOFT }; },
  /** How a gesture lies in this person's own space. */
  own(p, i, how) { const { room, own, ...a } = how; a.lift ??= 0; a.elbow ??= p.chestWay(i ? -0.8 : 0.8, -0.8, -0.2); if (own) return a; if (room) return { ...a, at: p.toOwn(a.at), along: p.wayToOwn(a.along), palm: p.wayToOwn(a.palm), elbow: a.elbow }; return { ...a, at: p.onChest(...a.at).toArray(), along: p.chestWay(...a.along), palm: p.chestWay(...a.palm), elbow: p.chestWay(...a.elbow) }; },
  /** Both eyes on one point; what lies farther to the side the head turns to. */
  looks(p, s, child, clock, now) {
    const to = p.toOwn(this.spotOf(s.gaze, child)), own = p.who.charCodeAt(1), M = this.M ??= new THREE.Matrix4(), v = this.v ??= new THREE.Vector3(), E = p.face.head.eye, see = () => { v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); return [E.at[0], -E.at[0]].map((x) => { const c = Math.max(0.6, v.z - E.at[2]); return [Math.atan2(v.x - x, c), Math.atan2(v.y - E.at[1], Math.hypot(v.x - x, c))]; }); }, soft = (x, m) => m * Math.tanh(x / m); v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); const yaw = Math.atan2(v.x, v.z), up = Math.atan2(v.y, Math.hypot(v.x, v.z)), /* nobody looks behind their own back: the head stays before the body then */ front = 1 - smooth((Math.abs(yaw) - 1.9) / 0.9), turn = front * clamp((yaw - soft(yaw, 0.2)) * s.follow, -1.15, 1.15), nod = clamp(-(up - soft(up, 0.14)) * s.follow * (up < 0 ? s.stoop : 1), -0.5, 0.55); p.nod({ yaw: s.turn + turn + 0.012 * drift(clock * 0.8, own), pitch: s.nod + nod + 0.01 * drift(clock, own + 1), roll: s.roll });
    const [l, r] = see(), mid = (l[0] + r[0]) / 2, high = (l[1] + r[1]) / 2, apart = clamp((r[0] - l[0]) / 2, -0.02, 0.13), x = front * soft(mid, 0.34) + 0.005 * drift(clock * 3.1, own), y = soft(high, 0.24) + 0.003 * drift(clock * 2.7, own + 2); p.feel(now.face, [[x - apart, y], [x + apart, y]], 0); now.head = [turn, nod];
  },
  spotOf(g, child) { if (g && g.mixed) { const [a, b, k] = g.mixed, u = this.spot(a, child), w = this.spot(b, child); return u.map((v, q) => mix(v, w[q], k)); } return this.spot(g, child); },
  blink(clock, who) { const own = who.length * 1.3 + who.charCodeAt(0) * 0.37, beat = 3.1 + 0.9 * some(who.charCodeAt(1), 5), n = Math.floor((clock + own) / beat), at = (clock + own) - n * beat - 0.8 * some(n, 9); return at < 0 || at > 0.24 ? 0 : at < 0.08 ? smooth(at / 0.08) : 1 - smooth((at - 0.1) / 0.14); },
  feet({ all }) { return WHO.filter((n) => all[n].here && !(all[n].seat > 0.5) && !(all[n].fly?.sits > 0.3)).map((n) => { const s = all[n], w = s.fly ?? s.way, h = this.P[n].info?.tall ?? 1, up = clamp01(1 - (s.fly?.y ?? 0) / 0.5); return [w.x + 0.03, w.z - 0.02, (n === 'mother' || n === 'dadi' ? 0.62 : 0.5) * (0.55 + 0.35 * h), 0.42 * (0.55 + 0.35 * h), 0.62 * up]; }); },
  writes(i, t, clock, lang) { const worn = this.el.sceneEl.renderer?.xr?.isPresenting, [a, b] = this.column(), near = smooth(this.set.position.z / 0.4), at = worn ? [-1.27, 2.2, DEEP, 0.88] /* the calm wall over the door */ : [(a + b) / 2 - 0.045 * near, track(this.set.position.y, [[0, 1.89], [0.12, 1.992], [0.28, 2.055], [0.32, 2.078]]) /* free wall all round: between the beams and the door */, DEEP, b - a - 0.09 * near /* free wall before the frames */, /* the door stands high in the nearest view */ 0.93 - 0.22 * smooth((this.set.position.y - 0.12) / 0.15) * smooth((this.set.position.z - 0.2) / 0.14)], W = this.words; W.begin(); const Q = this.story.asks(i, lang), name = this.story.when(i, i === 0 ? 'family' : 'name', lang); if (i > 0 && t < 0.45 && !this.from && this.story.asks(i - 1, lang) > 1e5) W.say(i - 1, -9, t, smooth(t / 0.35), at, clock); if (t < Q + 0.6) W.say(i, Math.max(0.4, name - 0.06), t, smooth((t - Q) / 0.45), at, clock); },
  remove() { this.gone = true; this.touch.remove(); this.game.remove(); this.shine.mesh.geometry.dispose(); this.shine.mesh.material.uniforms.map.value.dispose(); this.shine.mesh.material.dispose(); this.lid?.geometry.dispose(); this.lid?.material.dispose(); for (const p of Object.values(this.P)) p.remove(); this.room.remove(); this.cheez.remove(); this.words.remove(); this.light.remove(); this.shared.iris.dispose(); this.shared.hairs.dispose(); this.el.removeObject3D('play'); },
});
const HANDS_SOFT = [[0, 0.16, 0.14, 0.1], [0.02, 0.22, 0.3, 0.16], [0, 0.28, 0.34, 0.18], [0, 0.32, 0.36, 0.2], [-0.03, 0.34, 0.36, 0.2]];
