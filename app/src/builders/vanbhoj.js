/**
 * "Describing words": a picnic at the edge of an open animal park. Guddi, six, and her grandmother see, touch and taste what nine words mean.
 *
 *   vanbhoj-gaon.js   the plan of the meadow      vanbhoj-jagah.js  the meadow itself         vanbhoj-dhoop.js  the light of the afternoon
 *   vanbhoj-ped.js    trees and all bark          vanbhoj-roop.js   shapes                    vanbhoj-cheez.js  what lies on the mat
 *   vanbhoj-natak.js  who does what, and when     vanbhoj-chaal.js  how people walk           vanbhoj-haath.js  what hands do
 *   vanbhoj-tan.js    a body, bones and hands     vanbhoj-chehra.js a face                    vanbhoj-aankh.js  eyes     vanbhoj-baal.js  hair
 *   vanbhoj-hathi.js  the elephant (-hathichaal)  vanbhoj-jiraf.js  the giraffe (-body, -rig, -khur)                     vanbhoj-chuha.js the mouse (-halka)
 *   vanbhoj-word.js   the words and their acts    vanbhoj-bhaap.js  steam and cold mist       vanbhoj-chhuo.js  what a touch does
 *
 * Everything is a pure sum of the lesson's clock (lesson-seconds.js), so every headset sees the same; only what a child touched is its own. The plan (words, times, order) is written by
 * tools/build/describingwords.js: change the lesson there. Shapes and pictures: tools/build/vanbhoj-*.js.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { softDot, sprites } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { iris } from './vanbhoj-aankh.js';
import { strands } from './vanbhoj-baal.js';
import { Bhaap } from './vanbhoj-bhaap.js';
import { Cheez } from './vanbhoj-cheez.js';
import { Chhuo } from './vanbhoj-chhuo.js';
import { Mouse, Trail } from './vanbhoj-chuha.js';
import { Dhoop } from './vanbhoj-dhoop.js';
import { STANDS, high } from './vanbhoj-gaon.js';
import { Hathi } from './vanbhoj-hathi.js';
import { Chaal } from './vanbhoj-hathichaal.js';
import { HAATH } from './vanbhoj-haath.js';
import { Jagah } from './vanbhoj-jagah.js';
import { Jiraf } from './vanbhoj-jiraf.js';
import { Khel } from './vanbhoj-khel.js';
import { Natak, WHO } from './vanbhoj-natak.js';
import { letGo } from './vanbhoj-ped.js';
import { HANDS, Vyakti } from './vanbhoj-tan.js';
import { Shabd, round } from './vanbhoj-word.js';
import { U, after, blend, clamp, clamp01, drift, during, mix, quiet, smooth, some, spots } from './vanbhoj-stuff.js';

/** The ground lies this much higher than the floor of the room: small feet are seen over the words of the teacher's bar. */
const LIFT = 0.2, HERO = [null, 'hathi', 'chuha', 'jiraf', 'apple', 'cup', 'kulfi', 'takiya', 'patthar', 'guddi', null];
/** After these steps something is asked; how far to the right the cards may go there (metres, where they stand); the flower of each answer stays. */
const ASKED = [2, 4, 6, 8], CALM = { 2: 0.02, 4: 0.02, 6: 0.0, 8: 0.0 }, BED = [[1.02, 0, -1.5], [1.17, 0, -1.56], [1.31, 0, -1.49], [0.9, 0, -1.42]];

AFRAME.registerComponent('vanbhoj', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); this.starts = this.plan.steps.reduce((l, s) => [...l, l.at(-1) + s.length], [0]); const root = this.root = new THREE.Group(), folk = this.folk = new THREE.Group(); this.place = new Jagah(root); root.add(folk); this.light = new Dhoop(root);
    this.shared = { iris: iris(), hairs: strands(), sun: new THREE.Vector3(-0.4, 0.6, 0.7).normalize() }; this.P = Object.fromEntries(WHO.map((who) => [who, new Vyakti(folk, who, this.shared)])); for (const p of Object.values(this.P)) p.shown(false);
    this.hathi = new Hathi(folk); this.hathiFar = new Hathi(folk, { far: true }); this.jiraf = new Jiraf(folk); this.mouse = new Mouse(folk, { cell: 0.016, lays: 5 }); this.mouse.group.visible = false; this.cheez = new Cheez(folk); this.bhaap = new Bhaap(folk); this.dust = sprites(24, softDot(64), { order: 4 }); folk.add(this.dust.mesh);
    { const g = new THREE.CylinderGeometry(0.0045, 0.0032, 1, 8, 1, true).translate(0, -0.5, 0); this.stream = quiet(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#8a4a1c', roughness: 0.15, transparent: true, opacity: 0.92 }))); this.stream.visible = false; folk.add(this.stream); }
    this.words = new Shabd(root, this.plan.steps); this.shine = spots(sprites(60, softDot(96), { order: 8, glow: 0.75 })); root.add(this.shine.mesh); this.el.setObject3D('play', root); this.game = new Khel({ el: this.el, root, column: () => this.column() }); this.touch = new Chhuo(this.el, this);
    /* a soft dark spot under each foot and thing: they stand ON the ground */ this.under = quiet(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDot(64), color: '#1c1206', transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false }), 22)); this.under.frustumCulled = false; this.under.renderOrder = 1; folk.add(this.under);
    this.lid = quiet(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(0.05, 0.03, 0.01, k); }', transparent: true, depthTest: false, depthWrite: false }))); this.lid.frustumCulled = false; this.lid.renderOrder = 99; root.add(this.lid);
    Promise.all([...Object.values(this.P).map((p) => p.ready), this.hathi.ready, this.hathiFar.ready, this.jiraf.ready]).then(() => { if (this.gone) return; this.chaal = new Chaal(this.hathi); this.chaalFar = new Chaal(this.hathiFar); this.natak = new Natak(this.plan, this.P); this.warm(); });
  },
  /** The programs of the graphics card are begun early, side by side, while pictures are still on their way: then nobody waits for them. */
  warm() { const { sceneEl } = this.el, r = sceneEl.renderer; if (this.gone || !r || !sceneEl.camera) return; this.light.show(this.light.mixed('hello'), sceneEl.object3D); r.compile(this.root, sceneEl.camera, sceneEl.object3D); },
  getReady(how) { return getReady(this, how, () => Boolean(this.natak) && this.place.done && this.words.done && Boolean(this.game.map.userData.ready) && WHO.every((n) => this.P[n].map.userData.ready && this.P[n].face.map.userData.ready && this.P[n].face.relief.userData.ready)); },
  worn() { return Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },

  /** From where to where the calm side of the picture goes, at the depth of the cards. */
  column() { const a = this.el.sceneEl.camera?.aspect ?? 1.78, to = CALM[this.now?.i] ?? -0.2; return this.worn() ? [Math.max(-1.78, to - 1.75), to] : [Math.max(-0.839 * 1.9 * a + 0.17, to - 2.34), to]; },
  /** The two take part in the question: they look at the card a pointer is on, are glad with the child, and shake their heads kindly. The flowers so far stand by the mat. */
  plays(s, t, i) {
    const n = ASKED.indexOf(i), G = this.game, [k, open] = G.blooms(t), before = ASKED.filter((q) => q < i).length; s.flowers = BED.map((at, q) => ({ at: i === 10 ? [-1.42 + 0.15 * q, 0, -2.05 - 0.1 * (q % 2)] : at, k: q < before ? 1 : q === n ? k : 0, open: q === n ? open : 1 }));
    const m = G.mood(t); if (!m) return s; for (const who of WHO) { const a = s.all[who], F = a.face, own = who === 'nani' ? 0.2 : 0; if (m.to) a.gaze = { mixed: ['child', this.folk.worldToLocal(new THREE.Vector3(...m.to)).toArray(), m.ask] }; F.laugh = Math.max(F.laugh, 0.8 * m.glad); F.browUp = Math.max(F.browUp, 0.45 * m.ask); a.turn += m.no ? 0.16 * m.no * Math.sin((t - G.wrong) * 9 + own) : 0; a.roll += 0.05 * m.ask * Math.sin(t * 1.1 + own * 9); if (who === 'nani') for (const j of [0, 1]) a.arms[j].push([m.glad, (p) => HAATH.clap(p, j, t)]); }
    /* the thing that was right does its act once more */ const g = m.glad; if (i === 2 && s.chuha) { s.chuha.hop = 0.03 * Math.abs(Math.sin(t * 9)) * g; s.chuha.joy = Math.max(s.chuha.joy, g); s.chuha.wave = Math.max(s.chuha.wave, g); s.chuha.eats *= 1 - g; } if (i === 4 && g > 0.01) { s.props.apple.big = 1 + 0.35 * g; s.shine = { at: 'apple', k: g }; } if (i === 6) s.steam = s.steam.map((q, e) => (e === 3 ? [q[0], [q[1][0] * (1 + 0.5 * g), q[1][1] * (1 + 0.7 * g)], q[2] * (1 + 0.3 * g), q[3]] : q)); return s;
  },

  tick(time, delta) {
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t = stepSeconds(), clock = this.starts[i] + t, lang = this.spoken(); U.beat.value = clock; if (!this.natak) return;
    if (this.now && this.now.i !== i) this.touch.fresh(); const sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000); this.game.see(i + 1, this.plan.steps[i], t, lang); this.now = { i, t, lang }; this.touch.tick(sec); const s = this.state = this.touch.answer(this.plays(this.natak.at(i, t, lang), t, i)), [x, y, z] = s.view, view = this.worn() ? [x, 0, /* the row of things at the end stands whole inside the lens */ i === 10 ? -0.1 : Math.max(-0.49, z * 0.5)] : [x, y, i === 10 ? /* the row fits a narrower window too */ Math.max(z, 0.72 * 1.78 / Math.min(1.78, this.el.sceneEl.camera?.aspect ?? 1.78) - 1.42) : z]; this.place.stand(s.stand, [view[0], view[1] - LIFT, view[2]]); this.folk.position.set(-view[0], LIFT - view[1], -view[2]); this.folk.updateMatrixWorld(true);
    this.sunNow = this.light.mixed(s.hour[0]); this.place.hour(this.sunNow); this.light.show(this.sunNow, this.el.sceneEl.object3D, { face: 0.85 }); this.shared.sun.set(this.sunNow.to.x, this.sunNow.to.y, Math.abs(this.sunNow.to.z)).normalize(); this.place.seb.stirred(0.8 * (s.stir ?? 0));
    this.stage(s, t, clock); for (const p of Object.values(s.props)) if (typeof p.at === 'function') p.at = p.at(this.P); this.beasts(s, t, clock); this.hangs(s); this.cheez.show(s.props); this.cheez.flowers(s.flowers, clock); this.vapour(s, t, clock); this.presses(s); this.lights(s, t, clock); this.writes(s, i, t, clock); { const F = BED[ASKED.indexOf(i)], o = this.folk.position; this.game.show(t, sec, F ? [F[0] + o.x, F[1] + 0.24 + o.y, F[2] + o.z] : null); } this.lid.visible = s.dark > 0.004; this.lid.material.uniforms.k.value = s.dark;
  },

  child() { const v = this.eyes ??= new THREE.Vector3(); this.el.sceneEl.camera.getWorldPosition(v); return this.folk.worldToLocal(v).toArray(); },
  /** How high the ground is at a place of the folk's. */
  ground(x, z, stand) { const s = STANDS[stand], c = Math.cos(s.yaw), q = Math.sin(s.yaw); return high(s.x + c * x + q * z, s.z - q * x + c * z) - high(s.x, s.z); },
  /** Where a thing or an animal is now, for a look or a touch; null: it is not there. */
  lies(name) {
    const s = this.state, P = this.P[name]; if (P) return P.headTo && P.group.visible ? P.toRoom(P.onHead(name === 'guddi' ? 0.7 : 0, name === 'guddi' ? 0.6 : -0.6, 0.1)) : null; const v = this.lie ??= new THREE.Vector3();
    if (name === 'hathi') { const h = s.hathi && (s.hathi.far ? this.hathiFar : this.hathi); if (!h?.bones?.head) return null; h.bones.head.getWorldPosition(v); return this.folk.worldToLocal(v).toArray(); } if (name === 'jiraf') return s.jiraf && this.jiraf.body ? this.muzzle ?? null : null;
    if (name === 'chuha') { if (!s.chuha) return null; const p = this.mouse.group.position; return [p.x, p.y + 0.07, p.z]; } if (name === 'tree') return s.stand === 'seb' ? this.canopy(s) : null; if (name === 'apple' && s.props.lens?.through) return null; /* it is in the glass: that answers */ const p = s.props[name]?.at; if (!Array.isArray(p)) return null; if (name === 'basket' && s.chuha && s.i === 9) return [p[0] + 0.13, p[1] + 0.2, p[2] + 0.02]; if (name === 'apple' && s.i === 0) return [p[0], p[1] + 0.05, p[2] + 0.12]; /* in front of the basket it lies in */ return [p[0], p[1] + ({ apple: -0.045, basket: 0.14, cup: 0.08, kettle: 0.1, takiya: 0.01, patthar: 0.12, dabba: 0.12 }[name] ?? 0), p[2]];
  },
  /** The apples in the tree: they hang from the lowest leaves on the side of the child. The places are looked for once. */
  hangs(s) {
    const F = this.cheez.fruit; F.count = s.fruit && this.hung ? this.hung.length : 0; if (!s.fruit) return; if (!this.hung) { const at = this.place.seb.tips?.(); if (!at?.length) return; const m = this.place.seb.group.matrixWorld, v = new THREE.Vector3(), P = at.map((p) => this.folk.worldToLocal(v.set(...p).applyMatrix4(m)).toArray()), taken = []; for (const p of P.sort((a, b) => a[1] - b[1])) { if (p[2] < -4.6 || p[1] < 1.35 || taken.length >= 11 || taken.some((q) => Math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.4) < 0.42)) continue; taken.push(p); } this.hung = taken; F.count = taken.length; }
    const M = this.hangM ??= new THREE.Matrix4(), q = this.hangQ ??= new THREE.Quaternion(), e = this.hangE ??= new THREE.Euler(), b = U.beat.value; this.hung.forEach((p, i) => { M.compose(new THREE.Vector3(p[0], p[1] + 0.02, p[2] + 0.06), q.setFromEuler(e.set(0.05 * Math.sin(b * 1.7 + i), i * 1.9, 0.08 * Math.sin(b * 1.3 + i * 2) + 0.25 * (s.stir ?? 0) * Math.sin(b * 13 + i))), new THREE.Vector3(1, 1, 1).multiplyScalar(1.45 + 0.25 * some(i, 5))); F.setMatrixAt(i, M); }); F.instanceMatrix.needsUpdate = true;
  },
  canopy() { const g = this.place.seb.group, v = new THREE.Vector3(0.7, 2.7, 0); g.localToWorld(v); return this.folk.worldToLocal(v).toArray(); },
  /** A place somebody looks at: 'child', a thing, a place, or somebody's face; or one going over into another. */
  spot(g, child) { if (g && g.mixed) { const [a, b, k] = g.mixed, u = this.spot(a, child), w = this.spot(b, child); return u.map((v, q) => mix(v, w[q], k)); } if (g === 'child' || !g) return child; if (Array.isArray(g)) return g; if (typeof g === 'string') { const at = this.lies(g); return at ?? child; } const p = this.P[g.who]; return p?.headTo ? p.toRoom(p.onHead(0, 0, 0.4)) : child; },

  /** Everybody stands as they should: first bodies and heads, then the hands. */
  stage({ all }, t, clock) {
    const child = this.child();
    for (const n of WHO) {
      const s = all[n], p = this.P[n], h = p.info, w = s.way, fly = s.fly; p.shown(s.here); p.detail(s.net); const base = fly ? [fly.x, 0, fly.z, fly.yaw] : [w.x, w.air, w.z, w.yaw]; p.stands(...base);
      const feet = w.feet.map((f, j) => { const [x, y, z] = p.toOwn([f.x, f.y, f.z]), turn = f.yaw - base[3]; return { at: [x, h.ankle + y + Math.max(0, Math.sin(f.pitch)) * h.foot * 0.62 + Math.max(0, Math.sin(-f.pitch)) * h.foot * 0.2, z], toe: { yaw: Math.atan2(Math.sin(turn), Math.cos(turn)), pitch: f.pitch }, knee: [Math.sin(turn) * 0.5 + (j ? -0.08 : 0.08), 0, 1] }; }), long = h.hip - h.ankle, breath = Math.sin(clock * 1.5 + n.length), walk = w.much; let hip = h.hip - s.sink; if (fly) hip = fly.y; else for (const f of feet) { const d = Math.hypot(f.at[0] - Math.sign(f.at[0]) * h.hx, f.at[2]); hip = Math.min(hip, f.at[1] + Math.sqrt(Math.max(0.01, (long * 0.996) ** 2 - d * d))); }
      const how = { hips: { at: [0.012 * w.swing, hip, fly?.back ?? 0], yaw: s.swivel - 0.12 * w.swing, pitch: s.lean + 0.03 * walk, roll: s.side + 0.02 * w.swing }, back: { yaw: s.twist + 0.2 * w.swing, pitch: s.bow + 0.01 * breath, roll: s.tilt - 0.02 * w.swing }, head: { yaw: s.turn, pitch: s.nod, roll: s.roll }, legs: s.legs ?? feet, arms: false };
      const f = { ...s.face }; f.shut = Math.max(f.shut, this.blink(clock, n)); for (const e of ['glad', 'shut']) f[e] = smooth((clamp01(f[e]) - 0.28) / 0.44); f.shut *= 1 - f.glad; const open = f.laugh + f.oh + f.kiss; if (open > 1) for (const e of ['laugh', 'oh', 'kiss']) f[e] /= open; f.smile *= 1 - Math.min(1, open);
      p.whirls(s.whirl ?? 0, s.swing ?? 0); p.lays(fly && !fly.stand ? 1 : 0, fly ? (n === 'nani' ? hip : hip + 0.02) : h.hip); p.pose(how); this.looks(p, s, child, clock, f);
    }
    for (const n of WHO) { const s = all[n], p = this.P[n]; for (const i of [0, 1]) { let a = this.rests(p, i, s.way, clock); for (const [much, how] of s.arms[i]) if (much > 0.002) a = blend(a, this.own(p, i, typeof how === 'function' ? how(p) : how), smooth(clamp01(much))); p.reach(i, a); } } void t;
  },
  rests(p, i, w, clock) { const a = p.hang(i), s = i ? -1 : 1, sw = -s * w.swing * 0.5 * (p.info.up + p.info.fore); return { ...a, at: [a.at[0], a.at[1] + 0.25 * Math.abs(sw) + 0.003 * Math.sin(clock * 1.5), a.at[2] + sw], along: [a.along[0], a.along[1], a.along[2] + sw * 1.6], lift: 0, hand: HANDS.soft }; },
  own(p, i, how) { const { room, own, ...a } = how; a.lift ??= 0; a.elbow ??= p.chestWay(i ? -0.8 : 0.8, -0.8, -0.2); if (own) return a; if (room) return { ...a, at: p.toOwn(a.at), along: p.wayToOwn(a.along), palm: p.wayToOwn(a.palm) }; return { ...a, at: p.onChest(...a.at).toArray(), along: p.chestWay(...a.along), palm: p.chestWay(...a.palm), elbow: p.chestWay(...a.elbow) }; },
  /** Both eyes on one point; what lies farther to the side the head turns to. */
  looks(p, s, child, clock, face) {
    const to = p.toOwn(this.spot(s.gaze, child)), own = p.who.charCodeAt(1), M = this.M ??= new THREE.Matrix4(), v = this.v ??= new THREE.Vector3(), E = p.face.head.eye, see = () => { v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); return [E.at[0], -E.at[0]].map((x) => { const c = Math.max(0.6, v.z - E.at[2]); return [Math.atan2(v.x - x, c), Math.atan2(v.y - E.at[1], Math.hypot(v.x - x, c))]; }); }, soft = (x, m) => m * Math.tanh(x / m); v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); const yaw = Math.atan2(v.x, v.z), up = Math.atan2(v.y, Math.hypot(v.x, v.z)), front = 1 - smooth((Math.abs(yaw) - 1.9) / 0.9), turn = front * clamp((yaw - soft(yaw, 0.2)) * s.follow, -1.15, 1.15), nod = clamp(-(up - soft(up, 0.14)) * s.follow * (up < 0 ? s.stoop : 1), -0.5, 0.55); p.nod({ yaw: s.turn + turn + 0.012 * drift(clock * 0.8, own), pitch: s.nod + nod + 0.01 * drift(clock, own + 1), roll: s.roll });
    const [l, r] = see(), mid = (l[0] + r[0]) / 2, tall = (l[1] + r[1]) / 2, apart = clamp((r[0] - l[0]) / 2, -0.02, 0.13), x = front * soft(mid, 0.34) + 0.005 * drift(clock * 3.1, own), y = soft(tall, 0.24) + 0.003 * drift(clock * 2.7, own + 2); p.feel(face, [[x - apart, y], [x + apart, y]], 0);
  },
  blink(clock, who) { const own = who.length * 1.3 + who.charCodeAt(0) * 0.37, beat = 3.1 + 0.9 * some(who.charCodeAt(1), 5), n = Math.floor((clock + own) / beat), q = (clock + own) - n * beat - 0.8 * some(n, 9); return q < 0 || q > 0.24 ? 0 : q < 0.08 ? smooth(q / 0.08) : 1 - smooth((q - 0.1) / 0.14); },

  /** The three animals. */
  beasts(s, t, clock) {
    const child = this.child(), world = (p) => this.folk.localToWorld(new THREE.Vector3(...p)).toArray(), h = s.hathi, far = Boolean(h?.far); this.hathi.place.visible = Boolean(h) && !far; this.hathiFar.place.visible = Boolean(h) && far;
    const m = s.chuha; this.mouse.group.visible = Boolean(m); if (m) { const M = this.mouse; if (typeof m.palm === 'function') m.palm = m.palm(this.P); const a = m.from, b = m.palm, k = m.k, trail = this.trail ??= new Trail([{ p: [0, 0, 0], yaw: 0, sit: 1 }]); M.grow(m.big); M.lays(m.lays ?? 5); M.rest(); trail.first.f = [Math.sin(-0.25), 0, Math.cos(-0.25)]; trail.first.p = [mix(a[0], b[0], k), mix(a[1], b[1], k) + 0.22 * Math.sin(Math.PI * k) + (m.hop ?? 0), mix(a[2], b[2], k)]; M.stand(trail, clock); M.want.coil = 1; if (m.spin) M.group.rotateY(m.spin); M.look(...(m.look ? this.spot({ who: m.look }, child) : child), 0.85); const w = M.want; w.joy = clamp01(m.joy); w.open = 0.5 * clamp01(m.joy); w.sniff = 1; w.tall = 0.3 * m.wave; for (const j of [0, 1]) M.hand(j, 0.012, 0.155 + 0.004 * Math.sin(t * 16), 0.075, [-0.3, 0.6, 0.4], [-0.8, 0, -0.5], { much: smooth(m.eats), curl: 0.5 }); if (m.wave > 0.01) M.hand(1, 0.055 + 0.012 * Math.sin(t * 12), 0.185, 0.05, [0.3 * Math.sin(t * 12), 1, 0.2], [0, 0, 1], { much: m.wave, curl: 0.05, fan: 0.3 }); M.settle(); if (m.eats > 0.3) s.props.akhrot = { at: this.folk.worldToLocal(M.group.localToWorld(new THREE.Vector3(0, 0.158, 0.088))).toArray(), size: 0.55 * m.big * smooth(m.eats) }; }
    if (h) { const c = far ? this.chaalFar : this.chaal; /* by the pond nobody sees his shadow */ if (this.hathiFar.shade) this.hathiFar.shade.castShadow = h.z > -8; h.y = this.ground(h.x, h.z, s.stand); const at = this.folk.position; h.look = world(this.spot(h.look, child)); if (h.hold) h.hold = [...world(h.hold.slice(0, 3)), h.hold[3]]; else delete h.hold; const eye = 1 - 0; void eye; void at; const blinks = this.blink(clock * 0.8, 'hathi'); h.lids = (h.lids ?? [0, 0]).map((v) => Math.max(v, blinks)); c.pose(h); }
    const j = s.jiraf; this.jiraf.space.visible = Boolean(j); { /* far away nobody sees the giraffe's shadow */ const casts = Boolean(j) && !j.far; if (this.jirafCasts !== casts) { this.jirafCasts = casts; this.jiraf.space.traverse((o) => { if (o.isMesh) { o.userData.casts ??= o.castShadow; o.castShadow = casts && o.userData.casts; } }); } } if (j && this.jiraf.built !== false) { j.y = this.ground(j.x, j.z, s.stand); const p = { ...this.jiraf.STAND, ...j, spot: this.spot(j.spot, child) }; this.jiraf.show(p, { clock, far: j.far ?? 0 }); const v = new THREE.Vector3(); this.jiraf.body.joint.head.getWorldPosition(v); this.muzzle = this.folk.worldToLocal(v).toArray(); if (s.props.tehni?.at === 'mouth') { this.jiraf.body.joint.nose.getWorldPosition(v); const q = this.folk.worldToLocal(v).toArray(); s.props.tehni.at = [q[0] - 0.02, q[1] - 0.05, q[2] + 0.06]; } }
  },
  /** Steam, cold mist, the stream of tea, the dust under the elephant's feet. */
  vapour(s, t, clock) { this.bhaap.begin(); for (const [at, size, much, how] of s.steam) { const p = typeof at === 'string' ? this.lies(at) : typeof at === 'function' ? at(this.P) : at; if (p) this.bhaap.puff(p, size, much, how); } const P = s.pour; this.stream.visible = Boolean(P && P.k > 0.05); if (this.stream.visible) { const a = P.from, b = P.to; this.stream.position.set(a[0], a[1], a[2]); this.stream.scale.set(P.k, Math.max(0.01, a[1] - b[1]), P.k); this.stream.rotation.set(0, 0, Math.atan2(b[0] - a[0], a[1] - b[1])); } const D = this.dust; D.begin(); s.dust.forEach((l, n) => { const k = clamp01(l.ago / 1.3); for (let e = 0; e < 4; e += 1) { const a = e * 1.57 + n, r = 0.24 + 0.3 * Math.sqrt(k); D.add(l.x + Math.cos(a) * r, 0.06 + 0.16 * k, l.z + 0.1 + Math.sin(a) * r * 0.6, 0.34 + 0.5 * k, 0.2 + 0.26 * k, '#c9a877', 0.3 * l.go * (1 - k) * smooth(l.ago / 0.08)); } }); for (const b of s.bits) D.add(b[0], b[1], b[2], b[3], b[3], b[4], b[5]); D.end(); void clock; },
  presses(s) { const m = this.under, M = this.pressed ??= new THREE.Matrix4(), V3 = this.big3 ??= new THREE.Vector3(); let n = 0; const lay = (x, z, wide, long, yaw, k, y = 0.01) => { if (n > 21) return; M.makeRotationY(yaw).scale(V3.set(Math.max(1e-4, wide * k), 1, Math.max(1e-4, long * k))).setPosition(x, y + n * 0.0004, z); m.setMatrixAt(n, M); n += 1; }; for (const who of WHO) { const f = s.all[who], long = this.P[who].info.foot; if (f.fly?.stand) lay(f.fly.x, f.fly.z, 0.34 * (1 - 2 * f.fly.air), 0.32 * (1 - 2 * f.fly.air), 0, 1, 0.028); else if (f.fly) lay(f.fly.x, f.fly.z - (who === 'guddi' ? 0.06 : 0), who === 'guddi' ? 0.42 : 0.4, 0.55, f.fly.yaw, 1, 0.028); else for (const w of f.way.feet) lay(w.x + Math.sin(w.yaw) * long * 0.18, w.z + Math.cos(w.yaw) * long * 0.18, long, long * 1.75, w.yaw, clamp01(1 - w.y * 7)); } const h = s.hathi; if (h) for (const f of h.feet) lay(f[0], f[1], 0.72, 0.72, 0, clamp01(1 - f[2] * 4), h.y + 0.012); for (const [name, r] of [['basket', 0.52], ['stool', 0.55], ['peti', 0.6], ['dabba', 0.55], ['takiya', s.i === 7 ? 0.8 : 0], ['patthar', s.i === 8 ? 0.95 : 0], ['patra', 0]]) { const p = s.props[name]; if (p) lay(p.at[0], p.at[2], r, r * (name === 'peti' ? 0.75 : 1), 0, 1, 0.026); } while (n < 22) lay(0, 0, 0, 0, 0, 0); m.instanceMatrix.needsUpdate = true; },
  /** Small lights: a breath where a pointer rests or a hand has touched, the glint on the apple, sparks of an answer, what goes round the word. */
  lights(s, t, clock) {
    const L = this.shine, v = this.lit ??= new THREE.Vector3(), eye = this.eyeAt ??= new THREE.Vector3(), put = (p, r, c) => { v.set(...p).add(this.folk.position); L.add([v.x, v.y, v.z], [r, r], c); }; this.el.sceneEl.camera.getWorldPosition(eye); L.begin();
    for (const th of this.touch.things.values()) { let k = 0.16 * th.warm; const l = th.list.at(-1); if (l) k = Math.max(k, 0.3 * Math.max(0, 1 - (this.touch.now - l.at) / 0.5)); if (k > 0.01 && th.here) { v.copy(th.at).lerp(eye, 0.12); L.add([v.x, v.y, v.z], [th.r * 3, th.r * 3], [1, 0.9, 0.62, k]); } }
    if (s.shine?.k > 0.01) { const p = this.lies(s.shine.at); if (p) put([p[0] - 0.026, p[1] + 0.03, p[2] + 0.055], 0.06 * s.shine.k, [1, 0.97, 0.9, 0.9 * s.shine.k]); }
    for (const [name, q, hard] of s.sparks) { const p = this.lies(name); if (!p) continue; const R = this.touch.things.get(name).r; for (let i = 0; i < 9; i += 1) { const a = i * 0.698, k = hard ? 1 - clamp01(q / 0.5) : during(q, i * 0.05, i * 0.05 + 1.2, 0.15, 0.6), r = R * (hard ? 0.7 + 1.1 * clamp01(q / 0.5) : 0.8 + 0.5 * q); put([p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r + (hard ? 0 : 0.12 * q), p[2] + 0.05], Math.min(0.12, 0.05 + R * 0.12), [1, 0.92, 0.6, 0.85 * k]); } }
    round(this.words.at, (p, z, c) => L.add(p, z, c), clock); L.end();
  },
  /** The word on the free sky to the left; it does its act when the voice says it, and once more when its thing is touched. */
  writes(s, i, t, clock) { const worn = this.worn(), a = this.el.sceneEl.camera?.aspect ?? 1.78, half = 0.839 * 2 * a, S = this.plan.steps[i], from = Math.max(0.3, s.word - 0.08), again = HERO[i] ? this.touch.again(HERO[i]) : null, act = again !== null && t > from + 1.5 ? again : t - from, at = worn ? (i === 1 ? [-1.5, 2.76, -2, 0.75] : i === 3 ? [-1.45, 2.86, -2, 1.15] : i === 9 ? [-1.36, 2.81, -2, 1.15] : i % 10 ? [-1.62, 2.5, -2, 1.15] : [-1.55, 2.7, -2, 1.75]) : [-half + 0.14, i === 5 ? 2.6 : 2.82, -2, Math.min(1.9, half * 0.64)]; this.words.begin(); const W = t < 90 ? this.words.say(i, from, t, Math.max(smooth((t - (S.length - 0.3)) / 0.2), /* in the lens the question stands where the word was */ worn && S.yours ? after(t, this.game.yours - 0.1, 0.4) : 0), at, clock, act) : null; if (W?.word === 'HOT') for (const [e, k] of [[-0.3, 0.8], [0.08, 1], [0.36, 0.75]]) { const p = this.folk.worldToLocal(new THREE.Vector3(W.x + e * W.w, W.y + W.h * 0.22, W.z + 0.03)).toArray(); this.bhaap.puff(p, [0.34, 0.5], 0.8 * k * W.k * after(W.e, 0.1, 0.6), { order: 6 }); } if (W?.word === 'COLD') { const p = this.folk.worldToLocal(new THREE.Vector3(W.x, W.y - W.h * 0.1, W.z + 0.03)).toArray(); this.bhaap.puff(p, [0.9, 0.36], 0.6 * W.k, { cold: 1, order: 6 }); } },
  remove() { this.gone = true; this.game.remove(); this.touch.remove(); this.light.remove(); for (const p of Object.values(this.P)) p.remove(); this.hathi.remove(); this.hathiFar.remove(); this.jiraf.remove(); this.mouse.remove(); this.place.remove(); this.cheez.remove(); this.bhaap.remove(); this.dust.dispose(); this.words.remove(); this.stream.geometry.dispose(); this.stream.material.dispose(); this.shine.dispose(); this.under.geometry.dispose(); this.under.material.map.dispose(); this.under.material.dispose(); this.under.dispose(); this.lid.geometry.dispose(); this.lid.material.dispose(); this.shared.iris.dispose(); this.shared.hairs.dispose(); letGo(); this.el.removeObject3D('play'); },
});
