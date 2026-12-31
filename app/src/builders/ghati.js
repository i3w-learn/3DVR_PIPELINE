/**
 * "गिनती 1 से 20" as the morning of a small bee in a flower valley: every step of hin-lkg-ginti-1-20, written by tools/build/ginti.js.
 *
 * Everything is a sum of the step's own second (lesson-seconds.js), so Back, Next and Pause are always right, and so is the count.
 *
 *   ghati-natak.js   what happens in each step, and the count     ghati-phool.js    the twenty flowers (ghati-pankhuri.js: one petal)
 *   ghati-dhara.js   the slope, its stones, grass and brook       ghati-asman.js    sky, mountains, mist and light
 *   ghati-madhu.js   the bee                                      ghati-gudiya.js   the girl
 *   ghati-ank.js     the big figure and its name                  ghati-jagah.js    what makes the four places: fall, rainbow, near deodar, rays
 *   ghati-titli.js   the butterflies                              ghati-saman.js    her basket, petals that fall, small figures
 *   ghati-chhuo.js   what answers to a touch                      ghati-khel.js     the questions with three plates
 *   ghati-stuff.js   small sums
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { softDot, sprites } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { Ank } from './ghati-ank.js';
import { Asman, Light } from './ghati-asman.js';
import { Chhuo } from './ghati-chhuo.js';
import { Dhara } from './ghati-dhara.js';
import { Gudiya } from './ghati-gudiya.js';
import { Jagah } from './ghati-jagah.js';
import { ARRIVES, GhatiKhel } from './ghati-khel.js';
import { Madhu } from './ghati-madhu.js';
import { TURN, stateAt } from './ghati-natak.js';
import { Phool } from './ghati-phool.js';
import { Saman } from './ghati-saman.js';
import { Titli } from './ghati-titli.js';
import { U, V, allHere, clamp01, mix, smooth, some } from './ghati-stuff.js';

/** The child's eyes in the room. */
const EYE = [0, 1.25, 0];
/** Where the figure stands, seen from there: [aside, up, before one], and how tall it is. */
const PLACE = { flat: [-1.93, 0.87, -1.7, 0.50], lens: [-1.27, 0.72, -1.80, 0.34] };

AFRAME.registerComponent('ghati', {
  schema: { plan: { type: 'string', default: '' } },
  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set);
    this.sky = new Asman(root, set); this.land = new Dhara(set, this.sky.noise); this.jagah = new Jagah(set, this.sky.noise, this.land.air); this.titli = new Titli(set); this.light = new Light(set); this.phool = new Phool(set); this.bee = new Madhu(set); this.girl = new Gudiya(set); this.ank = new Ank(root, this.plan.steps.slice(1, 21).map((s) => s.name)); this.saman = new Saman(set); this.game = new GhatiKhel({ el: this.el, root }); { let n = 0; this.asked = this.plan.steps.map((s) => { const was = n; n += s.ask ? 1 : 0; return was; }); } this.motes = sprites(150, softDot(64), { order: 6, glow: 0.55 }); root.add(this.motes.mesh);
    this.drop = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({ color: '#e8f6ff', roughness: 0.05, transparent: true, opacity: 0.72, clearcoat: 1, envMapIntensity: 1.8 })); this.drop.visible = false; set.add(this.drop);
    this.dark = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); this.dark.renderOrder = 999; this.dark.visible = false; this.dark.frustumCulled = false; root.add(this.dark); set.matrixAutoUpdate = false; this.v = V(); this.el.setObject3D('play', root); this.touch = new Chhuo(this.el, this);
  },
  /** All that is heavy happens in the dark before step 1 (get-ready.js). */
  getReady(how) { return getReady(this, how, () => allHere() && this.girl.done && Boolean(this.ank.done) && Boolean(this.game.ready)); },
  remove() { this.gone = true; this.hush(); this.touch.remove(); this.game.remove(); for (const o of [this.saman, this.sky, this.land, this.jagah, this.titli, this.light, this.phool, this.bee, this.girl, this.ank]) o.remove(); this.motes.dispose(); this.drop.geometry.dispose(); this.drop.material.dispose(); this.dark.geometry.dispose(); this.dark.material.dispose(); this.game.bubble.map.dispose(); this.root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); for (const m of [o.material].flat()) m.dispose(); } }); this.el.removeObject3D('play'); },
  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  said(i) { const w = this.plan.steps[i].words ?? {}, out = {}; for (const n in w) out[n] = w[n][this.lang] ?? w[n].en; return out; },
  /** The set is put so that the eye of the act is the eye in the room. */
  stand({ eye, yaw = 0, pitch = 0 }) { const m = this.set.matrix, a = this.m4 ??= new THREE.Matrix4(); m.makeTranslation(...EYE).multiply(a.makeRotationX(-pitch)).multiply(a.makeRotationY(-yaw)).multiply(a.makeTranslation(-eye[0], -eye[1], -eye[2])); this.set.matrixWorldNeedsUpdate = true; this.set.updateMatrixWorld(true); },
  tick(time, delta) {
    const { plan, phool, touch, game } = this, i = Math.min(Math.max(stepNumber(), 1), plan.steps.length) - 1, t = Math.min(stepSeconds(), plan.steps[i].length + 30), dt = Math.min(0.1, Math.max(0, delta ?? 16) / 1000), clock = this.starts[i] + t, step = plan.steps[i], lens = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting) || this.asLens; this.lang = this.spoken(); if (!game.ready && this.ank.done) game.make(this.ank);
    if (this.now && this.now.i !== i) touch.fresh(); this.now = { i, t }; const w = this.said(i), T = this.word = w.number ?? 1, yours = step.ask ? T + TURN[step.n] : Infinity, early = t + touch.ahead(i, t, T); touch.tick(dt); game.see(i + 1, step, t, yours, this.lang); const right = step.ask ? game.right : Infinity, wrong = step.ask ? game.wrong : Infinity;
    const s = this.state = stateAt(i, Math.min(early, step.length - 0.001), { T, w, long: step.length, clock, lens, yours, right, wrong }), a = this.answers = touch.answer(s), given = this.asked[i]; s.girl.wreath = given + (right < Infinity ? smooth((t - right - ARRIVES) / 0.5) : 0); const view = this.look ?? s.view; if (this.look) s.view = view; this.stand(view); U.beat.value = clock; U.dawn.value = this.dawn ?? s.dawn; U.wind.value = s.wind + a.wind; const mid = view.mid ?? [view.eye[0] + 0.25, view.eye[1] - 0.05, view.eye[2] - 1.35];
    this.sky.show(this.day ?? s.day); this.land.show(this.day ?? s.day); this.jagah.show(i === 21 ? 3 : s.place, this.day ?? s.day, s.ray, a.ray, a.spray); this.titli.pose(s.titli); this.light.show(this.day ?? s.day, s.place, mid, view.eye, this.el.sceneEl.object3D);
    s.heads.forEach((h, q) => { const f = phool.flowers[q], a = s.flowers[q]; f.root.set(...h.root); f.head.set(...h.at); f.look.set(...h.look); f.roll = h.roll; f.size = h.size; f.lean = h.lean; f.open = a.open; f.glow = a.glow; f.dew = a.dew; f.turn = h.turn; }); phool.show(s.hero);
    if (s.bee.seated) this.perch(s.bee); this.bee.pose(this.beePlay ? { ...s.bee, ...this.beePlay } : s.bee, clock); this.girl.pose(this.girlPlay ? { ...s.girl, ...this.girlPlay } : s.girl, clock, dt);
    const at = lens ? PLACE.lens : PLACE.flat, g = s.figure, place = [at[0], EYE[1] + at[1], at[2]]; this.ank.show(g.n, g.k * (1 - (g.away ?? 0)), place, at[3], lens ? EYE : null, null, !lens, lens ? 2 : 1.5);
    if (a.figure && g.n && this.ank.done) { const o = this.ank.all[g.n - 1], { n, t: q } = a.figure, on = 1 - smooth((q - 0.9) / 0.5); if (n) o.rotateZ(0.16 * on * Math.sin(q * 11)); else o.position.y += 0.055 * on * Math.abs(Math.sin(q * 6.5)); o.updateMatrixWorld(true); }
    { const { eye } = view, G = s.girl.at; this.saman.show({ r: Math.min(3, s.place), fill: given + (right < Infinity ? 1 : 0), come: right < Infinity ? clamp01((t - right - 0.5) / 1.2) : 1, tip: a.tip, hop: a.hop, rain: s.rain, clock }, s.heads, [G[0], G[1] + 0.37, G[2] + 0.02]); this.saman.small(a.small.slice(-3).map(({ n, q, k }) => { const h = s.heads[q], far = Math.hypot(...h.at.map((v, d) => v - eye[d])), more = Math.min(1.5, Math.max(1, far / 1.3)); return { n, k: k * more, at: [h.at[0], h.at[1] - h.size - 0.015 - 0.075 * more, h.at[2] + 0.12] }; }), this.ank.all, 0.150, eye); }
    const headAt = this.girl.done ? this.set.localToWorld(this.girl.headIn(this.v).clone()) : this.v.set(1, 1.2, -1.5); this.crown ??= V(); this.crown.copy(headAt); this.crown.y += 0.10; game.show(t, dt, headAt, this.crown, lens); this.jump(s.drop, s.bee); this.air(s, t, clock); this.dark.visible = (s.view.blink ?? 0) > 0.001; if (this.dark.visible) { this.dark.material.opacity = smooth(s.view.blink * 1.3); this.dark.position.setFromMatrixPosition(this.el.sceneEl.camera.matrixWorld); }
    this.test?.(this);
  },
  /** A touch may have a small sound of its own. */
  sound(name, loud) { this.hush(); const s = this.sings = new Audio(`assets/sfx/${name}.mp3`); s.volume = clamp01(loud * Number(document.querySelector('#voice')?.components?.sound?.data?.volume ?? 1)); s.play().catch(() => {}); clearTimeout(this.stop); this.stop = setTimeout(() => this.hush(), 1300); },
  hush() { clearTimeout(this.stop); this.sings?.pause(); this.sings = null; },
  /** The bee stands on the flower: six feet on its petals. */
  perch(b) {
    const { n, side } = b.seated, f = this.phool.flowers[n], hold = (x, y) => this.phool.touch(n, x, y), at = [0.40 * side, 0.62], mid = hold(...at); if (!mid) return; const up = V().copy(f.look).normalize(); const off = b.size * (0.62 - 0.06 * (b.lie ?? 0)); b.at = [mid.x + up.x * off, mid.y + up.y * off + b.size * 0.10, mid.z + up.z * off]; b.feet = [[-0.10, 0.10], [0.10, 0.10], [-0.13, 0.0], [0.13, 0.0], [-0.11, -0.12], [0.11, -0.12]].map(([x, y]) => hold(at[0] + x * 1.1, at[1] + y * 1.1));
  },
  /** The dewdrop that jumps onto the bee's nose, and breaks into five small ones. */
  jump(d, bee) {
    const o = this.drop, turn = bee.turn, nose = [bee.at[0] + Math.sin(turn) * bee.size * 1.15, bee.at[1] + bee.size * 0.42, bee.at[2] + Math.cos(turn) * bee.size * 1.15]; this.wet = null; o.visible = Boolean(d) && d.after < 0; if (!d) return; if (d.after < 0) { const r = 0.017 * d.up * (1 + 0.25 * Math.sin(Math.PI * d.k)); o.scale.set(r * (1 - 0.15 * Math.sin(Math.PI * d.k)), r * (1 + 0.25 * Math.sin(Math.PI * d.k)), r); for (let a = 0; a < 3; a += 1) o.position.setComponent(a, mix(d.from[a], nose[a], d.k) + (a === 1 ? 0.20 * Math.sin(Math.PI * d.k) : 0)); o.matrixWorldNeedsUpdate = true; } else this.wet = { at: nose, a: d.after };
  },
  /** Pollen of the flower that opens: golden, only before the flower itself and the grass; drops of dew that fly; nothing small ever stands before the sky. */
  air(s, t, clock) {
    const L = this.motes, v = this.v, M = this.set.matrixWorld, put = (x, y, z, wide, hue, k) => { if (k < 0.01) return; v.set(x, y, z).applyMatrix4(M); L.add(v.x, v.y, v.z, wide, wide, hue, k); }; L.begin(); const p = s.pollen; if (p) { const a = t - p.from, far = 0.86 * p.wide; if (a > 0 && a < 3.0) for (let q = 0; q < p.n; q += 1) { const turn = q * 2.39996, out = far * (0.25 + 0.75 * some(q, 301)) * (1 - Math.exp(-a * 3.4)), k = clamp01(a / 0.08) * (1 - smooth((a - 0.7 - 1.0 * some(q, 302)) / 0.7)); put(p.at[0] + Math.cos(turn) * out + 0.012 * Math.sin(clock * 2 + q), p.at[1] + Math.sin(turn) * out - 0.06 * a * a * (0.4 + some(q, 303)), p.at[2] + 0.12 + 0.16 * some(q, 304) * (1 - Math.exp(-a * 2.5)), 0.011 + 0.013 * some(q, 305), q % 3 ? '#ffb928' : '#ffd977', 0.95 * k); } }
    if (s.dew && s.dew.a > 0 && s.dew.a < 1.3) for (let q = 0; q < 26; q += 1) { const w = q * 2.39996, a = Math.max(0, s.dew.a - 0.45 * some(q, 331)), v0 = 0.35 + 0.35 * some(q, 332); if (a > 0) put(s.dew.at[0] + Math.cos(w) * (0.6 * s.dew.wide + v0 * a), s.dew.at[1] + Math.sin(w) * (0.6 * s.dew.wide + v0 * a) - 1.7 * a * a, s.dew.at[2] + 0.12 + 0.1 * a, 0.018 + 0.012 * some(q, 333), '#cfeaff', 0.9 * (1 - smooth(a / 0.75))); }
    // Water that was touched: drops jump; and a soft light on what a pointer rests on, or a finger has just touched.
    for (const { at, t: a, big } of this.answers.splash) for (let q = 0; q < (big ? 24 : 14); q += 1) { const w = q * 2.39996, v0 = (big ? 0.42 : 0.28) * (0.5 + 0.5 * some(q, 341)), up = (big ? 1.15 : 0.80) * (0.6 + 0.4 * some(q, 342)); put(at[0] + Math.cos(w) * v0 * a, at[1] + up * a - 2.1 * a * a, at[2] + Math.sin(w) * v0 * a, 0.020 + 0.012 * some(q, 343), '#dff3ff', 0.9 * (1 - smooth((a - 0.25) / 0.40))); }
    for (const th of this.touch.things.values()) { if (!th.here || /^f\d|bud|figure/.test(th.name)) continue; const l = th.list.at(-1), k = Math.max(0.24 * th.warm, l ? 0.32 * Math.max(0, 1 - (this.touch.now - l.at) / 0.5) : 0); if (k > 0.01) { v.copy(th.at).lerp(this.from ??= V(...EYE), 0.08); L.add(v.x, v.y, v.z, th.r * 2.6, th.r * 2.6, '#ffe2a0', k); } }
    if (this.wet) { const { at, a } = this.wet; for (let q = 0; q < 7; q += 1) { const w = q * 0.9 + 0.3, v0 = 0.22 + 0.12 * some(q, 321); put(at[0] + Math.cos(w) * v0 * a * 1.3, at[1] + (0.42 + 0.2 * some(q, 322)) * a - 1.5 * a * a, at[2] + 0.03 + Math.sin(w) * v0 * a * 0.5, 0.022, '#dff3ff', 1 - smooth(a / 0.7)); } } L.end();
  },
});
