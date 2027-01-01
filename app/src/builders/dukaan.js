/**
 * "Our money" as one small film in a corner shop on a warm morning: every step of math-lkg-indian-coins, written by tools/build/coins.js. (dukaan: shop.)
 *
 * The shutter goes up, a girl of five comes in with her purse; each coin and each note comes forward alone, large, at its own word; last she buys a lollipop.
 * Everything is a sum of the step's own second (lesson-seconds.js), so that Back, Next and Pause are always right; in the first moment of a step it is mixed out of
 * the last step going on.
 *
 *   dukaan-acts.js    what happens, word by word, and where the view stands     dukaan-log.js     the two people, from an act to bones
 *   dukaan-ghar.js    the shop     dukaan-gali.js   the lane outside     dukaan-dhoop.js  the morning sun     dukaan-dhatu.js  metal, wood, cloth, felt
 *   dukaan-sikka.js   the coins and how they roll, spin and fall     dukaan-note.js   the notes, thin paper     dukaan-cheez.js   jars, lollipops, scales, bell, purse
 *   dukaan-tan.js, -chehra.js, -aankh.js, -baal.js, -chaal.js   bodies, faces, eyes, hair, walking     dukaan-word.js   the names     dukaan-mod.js, -stuff.js   small sums
 *
 * The coins and notes are the ones of tools/build/rupees.js (assets/models/realcoin*.glb, realnote*.glb), as they are, true in size to each other.
 *
 * THE SET MOVES, the child stands still. On a screen it is as large as it is; in a headset it is larger, so that nothing is ever nearer than a metre, and it changes its
 * size only while the glass is dark for a blink.
 *
 * TOUCH. What is seen answers at once, with a small act of its own, and a second touch with another (phulwari-touch.js). An answer is laid over what goes on anyway,
 * from nothing back to nothing, so none can leave the story wrong.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { letGo } from './finish-kit.js';
import { Touch, hold, swing } from './phulwari-touch.js';
import { Acts, BLINK, COINS, NOTES } from './dukaan-acts.js';
import { Cheezen, HERS, HOME_IN, POT } from './dukaan-cheez.js';
import { Darpan, chhapai, dhatu, letSoilGo } from './dukaan-dhatu.js';
import { SUN } from './dukaan-dhoop.js';
import { Gali } from './dukaan-gali.js';
import { DukaanKhel } from './dukaan-khel.js';
import { Ghar, ON, RACK, Saaya, TOP } from './dukaan-ghar.js';
import { Log } from './dukaan-log.js';
import { six, sixOf, turnTo } from './dukaan-mod.js';
import { Notes } from './dukaan-note.js';
import { Sikke, foot } from './dukaan-sikka.js';
import { U, after, blend, mix, smooth } from './dukaan-stuff.js';
import { Words } from './dukaan-word.js';

const EYE = [0, 1.26, 0.22], FLOW = 0.8, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();

AFRAME.registerComponent('dukaan', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; });
    const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(), stuff = this.stuff = dhatu(), scene = this.el.sceneEl; root.add(set);
    this.gali = new Gali(set); this.ghar = new Ghar(set, stuff); this.cheez = new Cheezen(set, stuff); this.sikke = new Sikke(set, scene); this.notes = new Notes(set, scene); this.saaya = new Saaya(set, 20); this.log = new Log(set); this.words = new Words(root, this.plan.steps); this.acts = new Acts(this.plan); this.mirror = new Darpan(256); this.game = new DukaanKhel({ el: this.el, root, set, stuff, plan: this.plan, acts: this.acts, coins: this.sikke.all });
    this.touch = new Touch(this.el); this.spots = {}; for (const n of [...COINS.map((c) => `coin${c}`), ...NOTES.map((c) => `note${c}`), 'chacha', 'munni', 'lolly', 'scale', 'jars', 'bell', 'purse']) this.touch.add(n, 0.1, (o) => { const p = this.spots[n]; return p ? o.set(p[0], p[1], p[2]) : false; });
    this.el.setObject3D('play', root);
  },
  /** All that is heavy happens in the dark before step 1 (get-ready.js). */
  getReady(how) { this.dark = true; return getReady(this, how, () => this.still > 3).finally(() => { this.dark = false; }); },
  remove() {
    this.gone = true; for (const o of [this.touch, this.game, this.gali, this.ghar, this.cheez, this.sikke, this.notes, this.saaya, this.log, this.words, this.mirror]) o.remove?.();
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose(); } }); this.stuff.dispose(); if (this.sky) this.sky.light.intensity = this.sky.was; letSoilGo(); letGo(); for (const g of [U.glow, U.glow2]) g.value.setRGB(0, 0, 0); U.room.value = null; this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** Of a coin also how high its lowest point is: that is what is mixed between two steps, so that it never floats between two ways of standing. */
  level(s) { for (const c of Object.values(s.coins)) c.low = c.at[1] - foot(turnTo(this.turn4 ??= Q(), c.m), c.r).high; },
  /** A coin that is mixed out of two steps stands as high as its own turn asks. */
  lows(q) { for (const c of Object.values(q.coins)) if (c.r > 0 && c.low !== undefined) c.at[1] = c.low + foot(turnTo(this.turn4 ??= Q(), c.m), c.r).high; },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** Something of step `i` at second `t`, mixed out of the last step going on while the new one begins. */
  flow(i, t, of, over = FLOW) { const b = t < over ? this.origin(i) : null, z = of(i, t); if (!b || b.i === i) return z; return blend(of(b.i, b.t + t), z, smooth(t / over)); },
  /** The view in a headset is of another size and place only once the glass is dark. */
  glass(i, t, from) { const was = from && from.i !== i ? this.acts.view(from.i, from.t, true) : null; return was && t < BLINK ? was : this.acts.view(i, t, true); },
  /** A dark ball round the child's eyes, there only for the blink. */
  dimmed(k) {
    if (k < 0.01) { if (this.night) this.night.visible = false; return; } if (!this.night) { this.night = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: '#1a120c', side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); this.night.renderOrder = 999; this.night.frustumCulled = false; this.root.add(this.night); }
    this.night.visible = true; this.night.material.opacity = k; this.root.worldToLocal(this.el.sceneEl.camera.getWorldPosition(this.night.position));
  },
  /** Breath, flags and the lane go by a clock that runs on from step to step, also when a step was left early. */
  runs(i, t, dt) { const own = this.starts[i] + t; if (this.ran && this.ran.i !== i) this.carry = this.ran.at + dt - own; const at = own + (this.carry ?? 0); this.ran = { i, at }; return at; },
  /** The sun's shadow picture lies round what is seen, whatever the size of the set. */
  aim(size) { const light = document.querySelector('#sun')?.getObject3D('light'); if (!light?.shadow) return; const c = this.set.localToWorld(V(0.05, 1.0, -0.6)), r = 1.32 * size, cam = light.shadow.camera; light.position.copy(c).addScaledVector(SUN, 4); light.target.position.copy(c); light.target.updateMatrixWorld(); light.shadow.bias = -0.0004; light.shadow.normalBias = 0.005 * size; if (cam.right !== r) { cam.left = cam.bottom = -r; cam.right = cam.top = r; cam.near = 0.5; cam.far = 22; cam.updateProjectionMatrix(); } },
  /** The shop as metal and glass see it: taken twice (the second time metal is mirrored in metal), once everything is there. */
  reflect() { const { renderer, object3D } = this.el.sceneEl, all = [this.stuff, ...this.sikke.stuffs, ...this.cheez.stuffs], hide = [...Object.values(this.log.all).map((p) => p.group), ...this.words.all.map((w) => w.group), this.night].filter(Boolean); this.ghar.show({ open: 1 }); this.cheez.show({}); for (const g of Object.values(this.sikke.all)) g.visible = false; this.notes.hide(); for (let n = 0; n < 2; n += 1) { this.mirror.take(renderer, object3D, this.set, hide); for (const m of all) { m.envMap = this.mirror.map; m.needsUpdate = true; } } this.still = 0; },

  tick(time, delta) {
    const number = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = number - 1, t = stepSeconds(), dt = Math.min(0.1, Math.max(0, delta ?? 16) / 1000), clock = this.runs(i, t, dt), { set, acts, touch, log } = this;
    if (this.now && this.now.i !== i) { this.last = this.now; touch.fresh(); } this.now = { i, t }; acts.lang = this.spoken(); this.game.see(i, t, acts.lang); const from = this.origin(i), worn = this.worn = !!this.el.sceneEl.renderer?.xr?.isPresenting || !!this.asIfWorn;
    if (this.still === undefined && this.sikke.done && this.notes.done && this.gali.map.image && chhapai().userData.ready && log.here && log.pictures) this.reflect(); else if (this.still !== undefined) this.still += 1;

    const [ex, ey, ez, size] = this.look ?? (worn ? this.glass(i, t, from) : this.flow(i, t, (n, at) => acts.view(n, at, false), 1.6)); this.dimmed(worn && from ? (t < BLINK ? smooth(t / (BLINK * 0.8)) : 1 - smooth((t - BLINK - 0.06) / 0.34)) : 0); set.scale.setScalar(size); set.position.set(EYE[0] - ex * size, EYE[1] - ey * size, EYE[2] - ez * size); set.updateMatrixWorld(true); U.setAt.value.copy(set.position); U.setSize.value = size; U.beat.value = clock; this.aim(size);

    const q = this.q = this.flow(i, t, (n, at) => { const s = acts.scene(n, at); this.level(s); s.chacha = log.numbers('chacha', s.chacha); s.munni = log.numbers('munni', s.munni); /* a lollipop at her mouth is told on her head */ if (typeof s.lolly === 'function') s.lolly = log.all.munni.done ? s.lolly(log.all.munni) : null; return s; }); this.lows(q); this.lab?.(q, this); this.answers(q, t, clock); this.things(q, t, clock); log.all.chacha.weigh(worn, worn); log.all.munni.weigh(worn, worn); /* two eyes: the lighter bodies, the full faces */ if (q.chacha) log.wear('chacha', q.chacha, clock); if (q.munni) log.wear('munni', q.munni, clock); this.touchable(q); touch.tick(dt); { const he = log.all.chacha.headTo ? log.all.chacha.toRoom(log.all.chacha.onHead(0, 0.2, 0.6).toArray()) : [0.3, 1.5, -0.8]; this.game.show(q, t, dt, he); }

    /* the word: always at the same place in the room of the child, upper left */
    const { words } = this, cam = this.el.sceneEl.camera, left = Math.max(-2.05, 0.10 - 1.5 * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect), at = worn ? [-1.78, 3.16, -2.4, 0.80, 1.5] : [left, 2.46, -1.28, 1, -0.10 - left]; words.begin(); const old = t < 0.4 ? from : null; if (old && old.i !== i) this.named(old.i, old.t + t, after(t, 0, 0.28), at, clock); this.named(i, t, 0, at, clock);
  },
  /** The word of step `i`. When another coin or note is asked for, it goes, so that it is no false hint; and the word of what was asked for comes with the right answer. */
  named(i, t, gone, at, clock) {
    const { words, acts } = this, own = this.plan.steps[i].act; if (own === 'pay' || own === 'coin5' || own === 'coin10') at = [at[0], at[1], at[2], at[3], at[4] - (own === 'pay' ? 0.15 : 0.12)]; /* clear of his hair, clear of the coin */ const g = /^(coin|note)\d/.test(this.plan.steps[i].act) ? acts.game(i) : null; if (!g || t < g.E) { words.say(i, acts.word(i), t, gone, at, clock); return; } words.say(i, acts.word(i), t, Math.max(gone, smooth((t - g.E) / 0.35)), at, clock);
    const { cards, right } = this.plan.steps[i].game, n = this.plan.steps.findIndex((s) => s.act === cards[right]); if (n < i && t > g.W) words.say(n, g.W + 0.30, t, gone, at, clock);
  },

  /** After the mirror is taken: all money and every word goes to the graphics card at once, lying unseen in the closed counter, so that no step waits for it later. */
  ahead(q) {
    COINS.forEach((n, k) => { if (!(q.coins[n]?.r > 0)) q.coins[n] = { at: [-0.2 + 0.1 * k, 0.5, -0.3], m: [1, 0, 0, 0, 1, 0], r: 0.02 }; }); NOTES.forEach((n, k) => { if (!(q.notes[n]?.size > 0.02)) q.notes[n] = { at: [-0.2 + 0.2 * k, 0.35, -0.3], m: [1, 0, 0, 0, 1, 0], size: 1, how: { dir: 0, arch: 0, wave: [0, 1, 0], roll: 0, corner: [0, 0, 0, 0] } }; });
    const { renderer } = this.el.sceneEl; for (const w of this.words.all) for (const m of [w.n, w.a, w.b]) if (m && m.material.map.image.width > 2 && !m.userData.sent) { m.userData.sent = true; renderer.initTexture(m.material.map); }
  },

  /** Where everything is in this moment. */
  things(q, t, clock) {
    if (this.still < 4) this.ahead(q);
    const { ghar, sikke, notes, cheez, saaya } = this; ghar.show({ open: q.open, rack: q.rack }); this.gali.show(clock, q.open); U.wind.value = 1 + q.draught; { /* before the shutter is up the whole shop is dim */ const sky = document.querySelector('#sun-sky')?.getObject3D('light'), day = mix(0.74, 1, smooth((q.open - 0.70) / 0.30)); if (sky) { if (this.sky?.light !== sky) this.sky = { light: sky, was: sky.intensity }; sky.intensity = this.sky.was * day; } for (const m of [...this.log.stuffs, this.stuff, ...sikke.stuffs, ...cheez.stuffs, ...notes.stuffs]) m.envMapIntensity = (m.userData.env0 ??= m.envMapIntensity) * day; }
    const turn = this.turn ??= Q(); let n0 = 0; for (const n of COINS) { const c = q.coins[n]; sikke.put(n, { at: c.at, q: turnTo(turn, c.m) }, c.r); /* its shadow lies under the point where it touches; under all of it when it lies flat */ const face = V(0, 0, 1).applyQuaternion(turn), flat = Math.abs(face.y), base = c.at[2] > -0.6 && Math.abs(c.at[0]) < 0.47 ? ON : TOP, f = foot(turn, c.r), low = Math.max(0, c.at[1] - f.high - base), yaw = Math.atan2(face.x, face.z), in0 = 1 - 0.85 * smooth((flat - 0.55) / 0.45); saaya.put(n0, c.at[0] + f.x * in0, base, c.at[2] + f.z * in0, c.r * 1.03, c.r * mix(0.14, 1.03, flat), c.r > 0.001 ? 0.75 * (1 - smooth(low / 0.10)) : 0, yaw); n0 += 1; }
    for (const n of NOTES) { const o = q.notes[n]; if (o.size < 0.02) { notes.all[n].group.visible = false; saaya.put(n0, 0, 0, 0, 0, 0, 0); } else { notes.all[n].put({ at: o.at, q: turnTo(turn, o.m) }, o.size, o.how); const low = Math.max(0, o.at[1] - o.size * 0.033 - ON); saaya.put(n0, o.at[0], ON, o.at[2] + 0.01, o.size * 0.066, 0.045, 0.6 * (1 - smooth(low / 0.12))); } n0 += 1; }
    cheez.show({ tilt: 0.03 * Math.sin(clock * 0.8) + q.tilt, ring: 0.02 * Math.sin(clock * 1.1) * U.wind.value + q.ring, hops: q.hops ?? [0, 0, 0], jar: q.jar, lolly: q.lolly, tag: 0.03 * Math.sin(clock * 1.3) + q.tag, purse: q.purse, treats: q.treats, treat: q.treat }); const P = q.purse, J = q.jar, low = (y, k, by = 0.12) => k * (1 - smooth((y - TOP) / by)); saaya.put(n0, P.at[0], TOP, P.at[2], 0.062 * P.size, 0.062 * P.size, low(P.at[1] - (Math.abs(P.at[0]) < 0.45 ? 0.004 : 0), 0.65)); saaya.put(n0 + 1, J[0], Math.abs(J[0]) < 0.45 ? ON : TOP, J[2], 0.10 * J[3], 0.10 * J[3], low(J[1], 0.6)); saaya.put(n0 + 2, 1.28, TOP, -0.56, 0.085, 0.085, 0.65); saaya.put(n0 + 3, q.rack[0], TOP, q.rack[1], RACK.w * 0.58, 0.055, 0.5); saaya.put(n0 + 4, HERS[0], ON, HERS[2], POT.r * 1.7, POT.r * 1.7, 0.6);
    U.glow.value.setRGB(...q.glow); U.glow2.value.setRGB(...q.glow2);
  },

  /**
   * What is touched answers at once, with an act of its own; a second touch with another. Laid over what goes on anyway:
   * a coin hops and whirls · shows its other side and comes back; a note waves · rolls itself up and out; the two people laugh, his head sways as heads do here · are surprised;
   * scales swing; a sweet leaps out of its jar and in again; the bell rings; a lollipop hops; the purse jumps.
   */
  answers(q, t, clock) {
    const T = this.touch, pay = this.plan.steps[this.now.i].act === 'pay', busy = q.trays.length || (pay && t > this.acts.yours(this.now.i) - 0.5), turn = this.turn2 ??= Q(), add = this.turn3 ??= Q(), up = V(0, 1, 0), S = this.set.scale.x;
    for (const n of COINS) T.of(`coin${n}`, (kind, s) => {
      const c = q.coins[n]; if (!c || c.r < 0.01 || busy || (pay && n === 5)) return; turnTo(turn, c.m); const base = c.at[1] - foot(turn, c.r).high, small = c.r < 0.09, high = kind ? hold(s, 0.25, 1.35, 0.35) : 0; add.setFromAxisAngle(up, kind ? Math.PI * hold(s, 0.45, 1.05, 0.5) : Math.PI * 6 * smooth(s / 1.5) * (2 - smooth(s / 1.5)) * 1.0); turn.premultiply(add); const lift = small ? c.r * 2.3 * (kind ? high : hold(s, 0.22, 1.3, 0.35)) : 0.045 * Math.abs(Math.sin(s * 5)) * Math.exp(-s * 2); q.coins[n] = { at: [c.at[0], base + foot(turn, c.r).high + lift, c.at[2]], m: six(turn), r: c.r * (1 + (small ? 0.5 : 0.03) * hold(s, 0.2, 1.4, 0.35)) }; });
    for (const n of NOTES) T.of(`note${n}`, (kind, s) => { const o = q.notes[n]; if (!o || o.size < 0.5 || busy) return; const k = hold(s, 0.3, 1.7, 0.6), small = o.size < 3; o.at = [o.at[0], o.at[1] + (small ? 0.10 : 0.02) * k, o.at[2] + (small ? 0.05 : 0) * k]; o.size *= 1 + (small ? 0.5 : 0) * k; if (kind) o.how = { ...o.how, roll: Math.max(o.how.roll ?? 0, 0.86 * hold(s, 0.7, 1.2, 0.8)), arch: (o.how.arch ?? 0) * (1 - k) }; else { const w = o.how.wave ?? [0, 1, 0]; o.how = { ...o.how, wave: [w[0] + 0.095 * k, 1.35, w[2] - s * 1.25], corner: (o.how.corner ?? [0, 0, 0, 0]).map((v, a) => v + 0.5 * k * Math.sin(s * 9 + a * 1.6)) }; } });
    for (const w of ['chacha', 'munni']) T.of(w, (kind, s) => { const p = q[w]; if (!p) return; const k = hold(s, 0.12, 1.5, 0.5), he = w === 'chacha', shut = hold(s, 0.14, 0.44, 0.14); if (kind) { p.feel = blend(p.feel, { oh: 0.5, browUp: 0.85, smile: 0.5 }, hold(s, 0.12, 0.6, 0.3)); p.feel = blend(p.feel, { laugh: 0.45, smile: 0.9, browUp: 0.3 }, hold(s, 0.9, 2.2, 0.5)); p.head.pitch -= 0.14 * hold(s, 0.15, 0.6, 0.4); if (!he) p.hips.at[1] += 0.030 * Math.abs(Math.sin(s * 6)) * hold(s, 0.05, 0.9, 0.3); } else { p.feel = blend(p.feel, { laugh: 0.6, smile: 0.9, browUp: 0.25 }, k); p.feel = blend(p.feel, { laugh: 0.95, glad: 1, smile: 0.7, browUp: 0.2 }, shut * k); p.head.roll += (he ? 0.17 : 0.13) * Math.sin(s * (he ? 7.5 : 6)) * k; } });
    T.of('scale', (kind, s) => { q.tilt += (kind ? 0.26 : -0.26) * swing(s, 0.75, 0.9); }); T.of('bell', (kind, s) => { q.ring += (kind ? -0.65 : 0.65) * swing(s, 1.35, 0.8); });
    q.hops = [0, 0, 0]; T.of('jars', (kind, s) => { for (const [n, late] of kind ? [[0, 0], [1, 0.28], [2, 0.56]] : [[1, 0]]) q.hops[n] = Math.max(q.hops[n], Math.sin(Math.PI * Math.min(1, Math.max(0, (s - late) / 0.95)))); });
    T.of('lolly', (kind, s) => { const act = this.plan.steps[this.now.i].act; q.tag += (kind ? -0.5 : 0.5) * swing(s, 1.2, 0.9); if (!q.lolly && act !== 'thanks') { const k = Math.sin(Math.PI * Math.min(1, s / 1.1)), J = q.jar, z = J[3]; q.lolly = { at: [J[0] + HOME_IN.at[0] * z, J[1] + (HOME_IN.at[1] + 0.075 * k) * z, J[2] + (HOME_IN.at[2] + 0.01 * k) * z], m: sixOf(HOME_IN.turn[1] + (kind ? 1 : -1) * Math.PI * 2 * smooth(s / 1.1), HOME_IN.turn[0], HOME_IN.turn[2]), size: z }; } });
    T.of('purse', (kind, s) => { const P = q.purse, k = hold(s, 0.08, 0.9, 0.4), z = P.size; if (this.plan.steps[this.now.i].act === 'coins' && t < 4) return; P.at = [P.at[0], P.at[1] + 0.045 * z * Math.abs(Math.sin(s * 6.2)) * k, P.at[2]]; this.tilt ??= new THREE.Euler(); this.tilt.set(0, 0, (kind ? -0.14 : 0.14) * Math.sin(s * 12) * k); P.m = six(turnTo(turn, P.m).multiply(add.setFromEuler(this.tilt))); /* the money in its mouth goes with it */ if (z > 1.2) for (const o of [q.coins[5], q.coins[10], q.notes[100]]) o.at = [o.at[0] - 0.115 * z * this.tilt.z, o.at[1] + 0.045 * z * Math.abs(Math.sin(s * 6.2)) * k * (kind ? 1.25 : 1), o.at[2]]; const g = (s - 0.15) / 0.7; if (g > 0 && g < 1) q.glints.push([P.at[0], P.at[1] + 0.12 * z, P.at[2] + 0.02, 0.10 * z * Math.sin(Math.PI * g), g]); });
    /* a soft light where a pointer rests */ q.warm = []; for (const [n, spot] of Object.entries(this.spots)) { const k = T.warm(n); if (spot && k > 0.02) q.warm.push([spot[0], spot[1], spot[2] - 0.05 * S, T.things.get(n).r, k]); }
  },

  /** Where a touch finds each thing, in the room of the child. */
  touchable(q) {
    const S = this.set, at = (x, y, z) => { const v = S.localToWorld(V(x, y, z)); this.root.worldToLocal(v); return v.toArray(); }, size = S.scale.x, put = (n, p, r) => { this.spots[n] = p ? at(...p) : null; this.touch.things.get(n).r = r * size; }, head = (w) => { const m = this.log.all[w].headTo; return m ? this.log.all[w].toRoom(V().setFromMatrixPosition(m)) : null; };
    const act = this.plan.steps[this.now.i].act, pay = act === 'pay', busy = q.trays.length > 0 || (pay && this.now.t > this.acts.yours(this.now.i) - 0.5); for (const n of COINS) { const c = q.coins[n]; put(`coin${n}`, c.r > 0.01 && !busy && !(pay && n === 5) ? c.at : null, Math.max(0.035, c.r * 0.96)); } for (const n of NOTES) { const o = q.notes[n]; /* where several are one behind the other, each is touched at its free end */ const end = act === 'notes' || o.size < 3; put(`note${n}`, o.size > 0.5 && !busy ? (end ? o.at.map((v, a) => v + o.m[a] * o.size * 0.046) : o.at) : null, o.size * (act === 'notes' ? 0.026 : end ? 0.018 : 0.045)); } put('lolly', [q.jar[0], q.jar[1] + 0.2 * q.jar[3], q.jar[2]], 0.12 * q.jar[3]); put('scale', [1.155, 0.925, -0.55], 0.075); put('jars', [1.268, 1.43, -1.49], 0.24); put('bell', [-0.84, 1.44, -1.49], 0.12); put('purse', [q.purse.at[0], q.purse.at[1] + 0.05 * q.purse.size, q.purse.at[2]], 0.062 * q.purse.size); put('chacha', head('chacha'), 0.15); put('munni', head('munni'), 0.14);
  },
});
