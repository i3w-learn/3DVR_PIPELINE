/**
 * "Jack and Jill": two children, an old pail, a green hill with a well on its
 * top, above an Indian village. The lines are sung; every act goes by the second
 * its word is sung (the plan comes from tools/build/rhymejackjill.js, the seconds
 * from tools/build/jackjill-times.json and the clips themselves).
 *
 * The place is in panghat-place.js and its parts (-stuff the shape of the land, -land
 * ground, stones and water, -green grass, tree and hay, -well, -far sky, valley and
 * village); the pail, the crown and water that flies in panghat-pail.js; the two
 * children in panghat-kids.js, how they walk in panghat-walk.js and what they do in
 * panghat-acts.js.
 *
 * THE VIEW. The child stands still; the whole set comes to him, slowly, so that
 * the two are always near: `seat` says where it is at any second of any step.
 *
 * FLOW. It is one piece, like a small film. Everything is a sum of the second of
 * the step, and in the first second or so of a step it is mixed out of the last
 * step going on (`flow`). So nothing jumps, a pause holds all still, and Back,
 * Next and a photograph always show the same.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { loadOutlines } from './letter3d.js';
import { feel, settle, trail } from './jadu-folk.js';
import { letGo, softDot, sprites, studioLight } from './finish-kit.js';
import { DRAWN } from './manghar-probe.js';
import { letPeopleGo } from './manghar-skin.js';
import { HOOK, TIED } from './panghat-acts.js';
import { Dancers, POUR, THROW } from './panghat-dance.js';
import { BackHair } from './panghat-hair.js';
import { LINES } from './panghat-fall.js';
import { TREAD } from './panghat-green.js';
import { DROPS } from './panghat-land.js';
import { RED, flatWord, lineWord, solidWord } from './bhedbaada-words.js';
import { ARC, Arc, Butterfly, Straw } from './panghat-flight.js';
import { HillKhel } from './panghat-khel.js';
import { HANGS, Pail, Spray, crown } from './panghat-pail.js';
import { Hill } from './panghat-place.js';
import { LEVEL, RIM } from './panghat-well.js';
import { TOP, WELL, blend, clamp01, land, mix, rise, smooth, some } from './panghat-stuff.js';

const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const act7 = (step) => step.act === 'together';
/** How long a new step is mixed out of the last one. */
const FLOW = 1.3;
/** Where the set is, as seen from the child: at the hill's foot, on the way up, looking up at the top, at the well, close to its water. */
const SEATS = { foot: [0, 0, 0], path: [-0.55, -0.34, 1.55], brow: [-0.6, -0.62, 2.62], well: [-0.86, -2.0, 4.05], water: [-0.92, -1.98, 4.4], edge: [0.95, -0.62, 1.75], fall: [1.3, -0.12, 1.0], hay: [1.72, -0.14, 1.26], up: [1.78, -0.1, 0.74], dance: [1.15, -0.06, 0.4], climb: [0.2, -0.35, 1.7], bye: [0.95, -0.1, 0.6] };
/** Where it stands in a headset, one place for each step. */
const SOFT = (() => { const fall = [1.35, -0.12, 0.6], play = [1.0, -0.06, 0.1]; return { hello: [0, 0, -0.35], hill: [-0.64, -0.62, 2.1], water: [-0.86, -2.0, 3.7], fell: fall, tumble: fall, fine: fall, together: play, bye: play }; })();
/** The word stands in the sky, always at the same place before the child. */
const WORD = { x: -1.72, y: 3.03, z: -3.4, cap: 0.5, mid: 0.4, small: 0.34, hindi: 0.27 };

/** Of a solid letter only what can be seen: its front and sides, and of the pale edge only the front. */
const front = (m) => { m.traverse((o) => { if (!o.isMesh) return; const g = o.geometry, p = g.getAttribute('position'), n = g.index ? g.index.count : p.count, at = (i) => (g.index ? g.index.getX(i) : i), out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)).sub(a); c.fromBufferAttribute(p, at(i + 2)).sub(a); b.cross(c); const l = b.length(); if (l > 1e-12 && b.z / l > (o === m ? -0.2 : 0.3)) out.push(at(i), at(i + 1), at(i + 2)); } g.setIndex(out); }); return m; };

AFRAME.registerComponent('panghat', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 9.4; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; });
    const root = new THREE.Group(), far = new THREE.Group(), set = new THREE.Group(); root.add(far, set); Object.assign(this, { root, set });
    this.light = studioLight(root, { color: '#ffdfae', strong: 1.6, from: [4.2, 3.4, -5.4], to: [0, 0.6, -2.4] }); this.hill = new Hill(far, set); this.kids = new Dancers(set); this.behind = new BackHair(this.kids.both); this.kids.plan = this.plan; this.pail = new Pail(set, this.hill.probe.uniforms); this.spray = new Spray(set); this.arc = new Arc(set, this.hill.probe.uniforms); this.straw = new Straw(set); this.butterfly = new Butterfly(set); this.crown = crown(); set.add(this.crown.group);
    this.kind = new THREE.PointLight('#ffd2a0', 0, 3.6, 1.2); this.kind.castShadow = false; set.add(this.kind); this.under = sprites(12, softDot(), { flat: true, order: 1 }); set.add(this.under.mesh);
    this.game = new HillKhel({ el: this.el, root, parts: { kids: this.kids, hill: this.hill, pail: this.pail } });
    this.world = { won: (i) => (this.now?.i === i ? this.game.right : this.last?.i === i ? this.last.won : Infinity), touches: () => this.game.touches, clock: (i, t) => this.starts[i] + t, origin: (i) => this.origin(i), lang: 'en', length: (i) => this.plan.steps[i].length }; this.words = new Map(); this.gone = false;
    loadOutlines().then((font) => {
      if (this.gone) return;
      for (const { rows, hindi } of this.plan.steps) {
        if (!rows) continue; const key = rows.join(' '); if (this.words.has(key)) continue; const g = new THREE.Group(), cap = key.length > 8 ? WORD.small : key.length > 5 ? WORD.mid : WORD.cap; g.visible = false;
        g.userData.parts = rows.map((r, i) => { const m = front(solidWord(font, r, RED, cap)); m.position.y = (rows.length - 1 - i) * cap * 1.3; g.add(m); return m; }); const hi = flatWord(hindi, WORD.hindi); hi.position.set(0, -0.31, 0.03); g.add(hi); g.userData.more = hi; root.add(g); this.words.set(key, g);
      }
    });
    this.el.setObject3D('play', root);
  },

  /** Prints, shaders and the game's small pictures are made in the dark, before the first word (get-ready.js). */
  getReady(how) { return getReady(this, how, () => this.game.done); },

  remove() {
    this.gone = true; this.game.remove(); this.kids.remove(); this.spray.remove(); this.arc.remove(); this.straw.remove(); this.under.mesh.removeFromParent(); this.under.dispose(); this.kind.dispose(); this.hill.remove(); this.light.remove();
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) m?.[k]?.dispose?.(); m?.dispose?.(); } });
    letPeopleGo(); letGo(); this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },

  tick(time, delta) {
    const number = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = number - 1, t = stepSeconds(), sec = Math.max(0, delta ?? 16) / 1000, clock = this.starts[i] + t, scene = this.el.sceneEl.object3D, { set, hill, kids } = this;
    // Where the lesson was when this step began: the new step grows out of that, also after Back and Next.
    if (this.now && this.now.i !== i) this.last = this.now; this.world.lang = kids.lang = this.spoken(); kids.world = this.world; this.light.tick(); this.game.see(number, this.plan.steps[i], t, this.world.lang); this.now = { i, t, won: this.game.right }; if (this.el.sceneEl.renderer) this.game.portraits(scene, this.el.sceneEl.renderer);
    const soft = !!this.el.sceneEl.renderer?.xr?.isPresenting || this.asIfWorn; if (!soft) this.soft = false; set.position.set(...(this.look ?? (soft ? this.resting(i) : null) ?? this.flow(i, t, (n, at) => this.seat(this.plan.steps[n], at)))); set.updateMatrixWorld();
    // Where the children were a moment ago, so that hair and cloth follow late; then now.
    const spot = (who) => { const b = who.group.position, p = who.hips.position; return { x: b.x + p.x, y: b.y + p.y, z: b.z + p.z, turn: 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w) + who.body.rotation.y + who.head.rotation.y * 0.7 }; };
    kids.act(this.plan, i, Math.max(0, t - 0.13), this.world); const was = kids.both.map(spot); kids.act(this.plan, i, t, this.world);
    kids.both.forEach((who, n) => { const now = spot(who), a = was[n], yaw = 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w), c = Math.cos(yaw), s = Math.sin(yaw), dx = a.x - now.x, dz = a.z - now.z, turn = Math.atan2(Math.sin(a.turn - now.turn), Math.cos(a.turn - now.turn)); trail(who, { x: c * dx - s * dz, y: a.y - now.y, z: s * dx + c * dz, turn }, clock); settle(who); feel(who, sec, clock); }); kids.cloth(); for (const who of kids.both) who.skinOf.sync();
    this.things(this.plan.steps[i], t, clock);
    { const u = act7(this.plan.steps[i]) ? kids.tunes() : null; this.behind.show(!!u && ((t > u.ring[0] - 0.1 && t < u.ring[1] + 0.2) || (t > u.tumble - 0.1 && t < u.tumble + 0.8) || (t > u.chord - 1.1 && t < u.chord - 0.2))); }
    hill.show(clock, this.day ?? this.flow(i, t, (n, at) => this.hour(this.plan.steps[n], at)), { sun: document.querySelector('#sun')?.getObject3D('light'), fill: document.querySelector('#sun-sky')?.getObject3D('light'), rim: this.light.rim, scene, renderer: this.el.sceneEl.renderer, seconds: sec, lit: () => scene.traverse((o) => { if (o.isLight) o.layers.enable(DRAWN); }) });
    const o1 = set.position, [p0, p1] = kids.both.map((who) => who.group.position); this.kind.color.copy(hill.now.sun); this.kind.position.set((p0.x + p1.x) / 2 + 0.35, (p0.y + p1.y) / 2 + 1.25, (p0.z + p1.z) / 2 + 1.35); this.kind.intensity = 1.1 - 0.55 * smooth((o1.z - 2.4) / 1.4); this.write(i, t, clock); this.turns(i, t, sec, clock);
  },

  /** The pail, the rope, the crown; the water they throw; the grass under the feet. */
  things(step, t, clock) {
    const { kids, pail, hill, spray } = this, p = kids.props, A = this.at ??= new THREE.Vector3(), b = clock % 1000, m = kids.marks(), to = [p.pail.x, p.pail.y, p.pail.z], lerp = (from, k) => { for (let c = 0; c < 3; c += 1) to[c] = mix(to[c], from[c], k); };
    if (p.pail.jack > 0) { kids.palmOf(0, 0, A); lerp([A.x, A.y, A.z], p.pail.jack); } if (p.pail.her > 0) { kids.palmOf(1, 0, A); lerp([A.x, A.y, A.z], p.pail.her); } if (p.pail.two > 0 && kids.grip) lerp(kids.grip, p.pail.two);
    const him = kids.both[0].group, turn = 2 * Math.atan2(him.quaternion.y, him.quaternion.w), inHand = clamp01(p.pail.jack) * (1 - clamp01(p.pail.two)), yaw = mix(p.pail.yaw, turn + Math.PI / 2 - 0.3, inHand); pail.show({ at: to, yaw: p.pail.two > 0 ? mix(yaw, 0.02, p.pail.two) : yaw, swing: mix(p.pail.swing, 0, inHand), roll: mix(p.pail.roll, p.pail.swing, inHand), full: p.pail.full });
    // The rope: over the wheel, on one side to the pail, on the other into Jack's hands or tied to the post.
    const e = p.end.pail, end = [mix(HOOK[0] + 0.01 * Math.sin(b * 1.3), to[0], e), mix(p.end.y, to[1], e), mix(HOOK[2], to[2], e)], k = clamp01(p.haul.jack), grips = kids.grips, tied = [[...TIED], [TIED[0] - 0.02, TIED[1] - 0.12, TIED[2] + 0.05], [TIED[0] - 0.02, TOP + 0.3, TIED[2] + 0.06], [TIED[0] - 0.03, TOP + 0.02, TIED[2] + 0.1], [TIED[0] + 0.1, TOP + 0.014, TIED[2] + 0.24]]; hill.well.rope(end, grips && k > 0 ? tied.map((q, n) => q.map((v, c) => mix(v, grips[n][c], k))) : tied, p.haul.run * 0.85); hill.well.turn(p.haul.run * 6.4);
    kids.halves().forEach((o, n) => { const h = this.crown.halves[n]; h.position.copy(o.p); h.quaternion.copy(o.q); h.scale.setScalar(o.wide); });

    /* Water that flies. */
    spray.begin(); const drops = DROPS.value; drops.forEach((d) => d.set(0, 0, -99, 0)); const ring = (n, x, z, when, hard) => { const s = t - when; if (s >= 0 && s < 3.2) drops[n].set(x, z, b - s, hard); };
    const mouth = pail.mouth(this.lip ??= new THREE.Vector3()), foot = [to[0], to[1] - HANGS + 0.01, to[2]], over = [mouth.x, mouth.y, mouth.z];
    if (step.act === 'hill') { const s = t - m.falls; spray.burst(s, [HOOK[0], LEVEL + 0.02, HOOK[2]], { many: 90, out: 0.75, up: 3.0, floor: LEVEL, own: 2, sheet: 0.34, round: 0.12 }); spray.burst(s - 0.35, [HOOK[0], LEVEL + 0.02, HOOK[2]], { many: 26, out: 0.4, up: 2.0, floor: LEVEL, own: 5, sheet: 0 }); ring(0, HOOK[0], HOOK[2], m.falls, 1.4); ring(1, HOOK[0] + 0.05, HOOK[2], m.falls + 0.4, 1); ring(2, HOOK[0] + 0.12, HOOK[2] + 0.1, m.falls + 1.0, 0.7); }
    if (step.act === 'water') {
      const [l] = step.lines, wet = l.words[5][0], s = t - wet, up = p.pail.y - HANGS > LEVEL ? 1 : 0, out = l.words[3][0] - 0.35; spray.burst(t - out, [HOOK[0], LEVEL + 0.02, HOOK[2]], { many: 46, out: 0.5, up: 2.0, floor: LEVEL, own: 7, sheet: 0.2 }); ring(0, HOOK[0], HOOK[2], out, 1.3);
      // On WATER the full pail stops with a jerk, and the water leaps out of it: slowly enough to see it shine.
      spray.burst(s, over, { many: 380, out: 2.5, up: 3.5, floor: LEVEL, own: 1, sheet: 0.6, slow: 0.66, size: 1.7, round: 0.12, drift: [0, 0.15, 0.2] }); spray.burst(s - 0.42, over, { many: 230, out: 2.1, up: 3.0, floor: LEVEL, own: 9, sheet: 0.4, slow: 0.7, size: 1.5, round: 0.12, drift: [-0.25, 0, 0.15] }); spray.burst(s - 0.95, over, { many: 150, out: 1.8, up: 2.5, floor: LEVEL, own: 11, sheet: 0.24, slow: 0.75, size: 1.1, round: 0.12, drift: [0.25, 0, 0.15] });
      spray.runs(b, foot, 0.075, up * (0.85 * during(t, out + 0.05, wet + 2.0, 0.3) + 0.25) * (1 - p.pail.jill) * (1 - after(t, m.rim, 0.4)), LEVEL); for (const [n, at, x, z] of [[1, wet + 0.75, 0.12, 0.1], [2, wet + 1.0, -0.2, 0.05], [3, wet + 1.35, 0.05, -0.15], [4, wet + 1.7, 0.2, -0.05], [5, wet + 2.2, -0.08, 0.2]]) ring(n, WELL.x + x, WELL.z + z, at, 0.9);
      for (let n = 0; n < 22; n += 1) { const at = 0.55 + 0.9 * some(n, 51), k = after(s, at, 0.12) * (1 - 0.45 * after(s, 9, 8)); if (k <= 0.01) continue; const a = n * 2.4 + some(n, 52), r = 0.56 + 0.17 * some(n, 53), w = 0.05 + 0.1 * some(n, 54); spray.wet.add(WELL.x + Math.sin(a) * r, RIM + 0.014, WELL.z + Math.cos(a) * r, w * (1 + 0.5 * after(s, at, 2)), w * 0.8, '#0d1210', 0.62 * k, n); }
      if (t > m.rim + 0.5) { const f = (t - m.rim - 0.9) / 0.9; if (f > 0) spray.runs(b, [to[0] + 0.05, to[1] - 0.12, to[2] + 0.04], 0.05, 0.35 * during(t, m.rim + 0.9, (step.means?.[this.world.lang]?.[1] ?? m.rim + 2) + 0.4, 0.3), to[1] - 0.2, 8); }
    }
    // He falls: the pail lets go of its water, and it flies in one great arc; the hay flies too.
    { const { straw } = this; straw.begin(); const fell = step.act === 'fell' ? t - step.lines[0].words[1][0] + 0.02 : -1, pours = step.act === 'bye' ? t - THROW : -1; this.arc.show(pours > 0 ? pours : fell, spray, b, pours > 0 ? POUR : undefined); if (pours > 0) { const { to } = POUR; spray.burst(pours - 1.02, [to.x, to.y, to.z + 0.1], { many: 120, out: 0.7, up: 1.6, floor: 0.9, own: 4, sheet: 0.2, slow: 0.75, round: 0.2 }); spray.runs(b, [to.x, to.y - 0.25, to.z + 0.1], 0.24, 0.9 * during(pours, 1.05, 3.6, 0.5), 0.95); spray.glints(b, Array.from({ length: 14 }, (_, n) => [to.x + 0.5 * (some(n, 91) - 0.5), to.y - 0.45 + 0.6 * some(n, 92), to.z + 0.26]), after(pours, 1.05, 0.4), 0.15); } if (step.act === 'together') { const u = kids.tunes(); spray.burst(t - u.wet, over, { many: 300, out: 1.35, up: 3.7, floor: 0.4, own: 1, sheet: 0.4, slow: 0.7, size: 1.15, round: 0.1 }); spray.burst(t - u.wet - 0.4, over, { many: 170, out: 1.1, up: 3.0, floor: 0.4, own: 9, sheet: 0.2, slow: 0.75, round: 0.1 }); const w2 = t - u.wet2, well = [WELL.x, LEVEL + 0.4, WELL.z]; spray.burst(w2, well, { many: 420, out: 1.9, up: 6.6, floor: LEVEL, own: 2, sheet: 1.0, slow: 0.7, size: 2.3, round: 0.3 }); spray.burst(w2 - 0.4, well, { many: 260, out: 1.6, up: 5.6, floor: LEVEL, own: 6, sheet: 0.8, slow: 0.74, size: 2.1, round: 0.25 }); for (const [n, d] of [[1, 0], [2, 0.6], [3, 1.1]]) ring(n, WELL.x, WELL.z, u.wet2 + d, 1.4); } if (fell > 0) spray.burst(fell - ARC.long, [ARC.to.x, ARC.to.y, ARC.to.z], { many: 70, out: 0.7, up: 1.5, floor: 0.5, own: 3, sheet: 0, slow: 0.7 });
      kids.lands().forEach(([w, s, thrown], n) => { const g = kids.both[w].group.position; if (thrown) { straw.burst(s, [LINES[w].to[0], g.y + 0.62, LINES[w].to[1] + 0.22], 60, 0.75, 23 + n); return; } straw.burst(s, [LINES[w].to[0], g.y + 0.12, LINES[w].to[1] + 0.05], 95, 1, 3 + n); straw.burst(s - 0.12, [LINES[w].to[0], g.y + 0.1, LINES[w].to[1] + 0.25], 40, 0.7, 13 + n); }); kids.straws(straw); straw.end(); this.butterfly.show(p.fly, b); }
    // Wet and bright: the pail, the rim, the well's own water.
    const wetPail = p.pail.full * during(p.pail.y - HANGS, LEVEL - 0.05, 99, 0.2); spray.glints(b, [[to[0] - 0.07, to[1] - 0.16, to[2] + 0.12], [to[0] + 0.08, to[1] - 0.24, to[2] + 0.1], [to[0] - 0.03, to[1] - 0.13, to[2] + 0.13]], 0.9 * wetPail, 0.13); if (this.set.position.z > 2) spray.glints(b + 5, Array.from({ length: 12 }, (_, n) => { const a = some(n, 61) * 6.283, r = 0.42 * Math.sqrt(some(n, 62)); return [WELL.x + Math.cos(a) * r, LEVEL + 0.015, WELL.z + Math.sin(a) * r]; }), 0.85, 0.085); spray.end();

    /* Feet: the grass gives way, the ground is dark under them. */
    const u = this.under; u.begin(); kids.both.forEach((who, w) => who.legs.forEach((leg, n) => { leg.userData.foot.updateWorldMatrix(true, false); A.setFromMatrixPosition(leg.userData.foot.matrixWorld).sub(this.set.position); const g = rise(A.x, A.z), high = Math.max(0, A.y - who.ankle - g); TREAD.value[w * 2 + n].set(A.x, land(A.x, A.z), A.z, clamp01(1 - high / 0.14)); u.add(A.x, g + 0.012, A.z + 0.02, 0.17 + high * 0.5, 0.22 + high * 0.5, '#120d06', 0.6 * clamp01(1 - high / 0.4), -who.group.rotation.y); })); if (this.set.position.z > 2 && p.pail.jack < 0.5 && Math.abs(to[1] - HANGS - RIM) < 0.3) u.add(to[0], RIM + 0.012, to[2], 0.32, 0.28, '#120d06', 0.6 * clamp01(1 - (to[1] - HANGS - RIM) / 0.3)); u.end();
  },

  /** The game: who asks, where the bubble is so that it lies over no face, and the flowers of the little tree. */
  turns(i, t, sec, clock) {
    const step = this.plan.steps[i], { act } = step, { kids, hill } = this, o = this.set.position, heads = kids.both.map((w, n) => ({ x: w.group.position.x + o.x, y: w.group.position.y + w.eyesHigh - kids.low[n] + o.y, z: w.group.position.z + o.z })), young = hill.green.young, y = young.group.position;
    const who = act === 'fell' ? 0 : 1, tree = { x: y.x + o.x, y: y.y + o.y, z: y.z + o.z }, at = { hill: { x: 0.98, y: 1.5 }, water: { x: 0.98, y: 1.5 }, fell: { x: -0.2, y: 1.26 }, tumble: { x: 0.18, y: 1.34 }, fine: { x: 0.48, y: 1.4 }, together: { x: 0.98, y: 1.04, up: true }, bye: { x: 0.98, y: 1.0, up: true } }[act] ?? { x: 0.8, y: 1.5 }, z = -1.3, h = act === 'bye' ? tree : heads[who], x = (h.x / (0.22 - h.z)) * (0.22 - z);
    this.game.show(t, sec, { from: { x: at.x + (x - at.x) / 0.6, y: at.y, z }, at: { ...at, z, size: 0.6 }, heads, tree, won: Math.min(5, Math.max(0, i - 1)), clock, pail: act === 'together' ? this.pail.mouth(this.brim ??= new THREE.Vector3()).add(o) : null });
    // One flower for every right answer; all of them are open in the evening.
    const open = [0, 1, 2, 3, 4].map((n) => (i > n + 1 ? 1 : i === n + 1 ? after(t, this.game.right + 1.3, 1.1) : 0)), touch = act === 'bye' ? this.game.touches.at(-1) : null; young.bloom(open, clock, Math.max(kids.waters?.(t) ?? 0, touch ? Math.exp(-(t - touch.at) * 1.6) : 0));
  },

  /** In "all together" each line is written where the words stand, what it is about in red. */
  sung(i, t, clock) {
    const step = this.plan.steps[i]; for (const m of this.lines ?? []) m.visible = false; if (step.act !== 'together') return; const rows = [['Jack and Jill', 'went up the hill,'], ['To fetch', 'a pail of water.'], ['Jack fell down', 'and broke his crown,'], ['And Jill came', 'tumbling after.']], keys = [['hill'], ['water'], ['fell'], ['tumbling']];
    this.lines ??= rows.map((r, n) => { const m = lineWord(r, keys[n], 0.3); this.root.add(m); return m; }); step.lines.forEach((l, n) => { const next = step.lines[n + 1]?.from ?? 1e9, k = during(t, l.from - 0.12, Math.min(next - 0.06, l.to + 0.8), 0.16); if (k <= 0.01) return; const m = this.lines[n % 4], [w, h] = m.userData.size, q = Math.min(1, 3.3 / w) * (0.94 + 0.06 * k); m.visible = true; m.material.opacity = k; m.position.set(WORD.x, WORD.y + 0.02 + 0.012 * Math.sin(clock * 0.9), WORD.z); m.scale.set(w * q, h * q, 1); });
  },

  /** A number (or a set of numbers) of step `i` at second `t`, mixed out of the last step going on while the new one begins. */
  flow(i, t, of) { const b = t < FLOW ? this.origin(i) : null; return b ? blend(of(b.i, b.t + t), of(i, t), smooth(t / FLOW)) : of(i, t); },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** A second that is another in each language. */
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0; },

  /** How far the day has gone: 0 the first sun, 1 a clear day, 2 a golden evening. */
  hour(step, t) { const k = clamp01(t / step.length); return { hello: 0.12 * k, hill: mix(0.12, 0.5, k), water: mix(0.5, 0.85, k), fell: mix(0.85, 1, k), tumble: 1, fine: mix(1, 1.15, k), together: mix(1.15, 1.55, k), bye: mix(1.55, 2, after(t, 0, 4)) }[step.act]; },

  /**
   * In a headset long glides make children dizzy: there the land stands still within a step, and goes to its next place while it is dark
   * between two steps (`view-fade`, the app's own blink). Each step has one seat from which all of it is seen.
   */
  resting(i) {
    const to = SOFT[this.plan.steps[i].act]; if (!this.rest || !this.soft) { this.rest = to; this.soft = true; return to; } if (this.rest === to || this.dark === to) return this.rest;
    const fade = document.querySelector('[view-fade]')?.components?.['view-fade']; if (!fade) { this.rest = to; return to; } this.dark = to; fade.to(1).then(() => { if (this.gone) return null; this.rest = this.dark ?? to; this.dark = null; return fade.to(0); }); return this.rest;
  },
  /** Where the set is: how much it has come to the side, down and near. */
  seat(step, t) {
    const m = this.kids.marks(), S = SEATS; if (step.act === 'hello') return blend(S.foot, S.path, after(t, m.go - 0.2, 2.9)); if (step.act === 'hill') return blend(blend(S.path, S.brow, after(t, 0.3, 3.1)), S.well, after(t, m.well - 0.3, 3.4));
    if (step.act === 'water') return blend(blend(S.well, S.water, during(t, 0.2, m.rim + 3.4, 1.5)), S.edge, after(t, step.length - 3.9, 3.8));
    if (step.act === 'fell') { const W = step.lines[0].words; return blend(blend(S.edge, S.fall, after(t, W[1][0] - 0.1, 2.0)), S.hay, after(t, W[6][0] + 0.9, 2.6)); }
    if (step.act === 'tumble') { const W = step.lines[0].words; return blend(blend(S.hay, S.fall, after(t, 0, 1.2)), S.hay, after(t, W[4][0] + 0.9, 2.6)); }
    if (step.act === 'fine') return blend(S.hay, S.up, after(t, 0, 1.8));
    if (step.act === 'together') { const u = this.kids.tunes(); return blend(blend(blend(blend(blend(blend(S.up, S.dance, after(t, 0, 2.4)), S.climb, after(t, u.ring[1] - 0.1, 2.6)), S.edge, after(t, u.hill2 + 0.5, 2.8)), S.fall, after(t, u.slip + 0.2, 2.0)), S.hay, after(t, u.land2 + 0.4, 2.4)), S.dance, after(t, u.out - 0.1, 2.4)); }
    if (step.act === 'bye') return blend(S.dance, S.bye, after(t, 0.4, 3.2)); return S.up;
  },

  /** The word in the sky: it pops up on the word that is said, and stays; what the last step left goes up and away. */
  write(i, t, clock) {
    for (const w of this.words.values()) w.visible = false;
    const say = (rows, from, at, gone) => {
      const w = rows && this.words.get(rows.join(' ')), k = 1 - gone; if (!w || k <= 0.01 || at < from) return; w.visible = true; w.position.set(WORD.x, WORD.y + 0.012 * Math.sin(clock * 0.9) + 0.15 * gone, WORD.z); w.scale.setScalar(k);
      const { parts, more } = w.userData; parts.forEach((q, n) => { const s = pop(at, from + n * 0.25, 0.45); q.visible = s > 0.01; q.scale.setScalar(Math.max(0.001, s)); }); const s = after(at, from + parts.length * 0.2 + 0.15, 0.35); more.visible = s > 0.01; more.material.opacity = s * k;
    };
    this.sung(i, t, clock); const one = (n, at, gone) => { const step = this.plan.steps[n]; if (step.act === 'together') return; if (step.rows) { say(step.rows, this.sec(step.wordAt), at, gone); return; } const L = step.lines ?? [], k = L.findLastIndex((l) => at > l.key), l = L[k]; if (l) say(this.plan.steps.find((s) => s.act === l.act)?.rows, l.key, at, Math.max(gone, after(at, Math.min(L[k + 1]?.key ?? 99, l.to + 2.2) - 0.35, 0.3))); };
    const b = t < 0.6 ? this.origin(i) : null; if (b) one(b.i, b.t + t, after(t, 0, 0.55)); one(i, t, 0);
  },
});
