/**
 * "This and that" as one small film: an early morning on a shore. Every step of eng-ukg-this-that, written by tools/build/thisthat.js. (kinara: shore.)
 *
 * What is near has a hand lying on it; what is far is out over the water, and a finger points there. THIS and THESE stand large and warm at one place near us, THAT and THOSE blue at one place far out.
 *
 *   kinara-acts.js  what happens, word by word     kinara-tat.js  sand and sea     kinara-aasman.js  sky and light     kinara-naav.js  the boats     kinara-patthar.js  the stone, the bucket
 *   kinara-kekda.js  the crab     kinara-seep.js  the shells     kinara-door.js  lighthouse, ships, gulls     kinara-gaon.js  palms and village behind     kinara-shabd.js  the words
 *   kinara-log.js, -tan.js, -chehra.js, -aankh.js, -baal.js, -masti.js  the two children     kinara-chhuo.js, -jawab.js  touch     kinara-khel.js  the questions     kinara-dher.js, -stuff.js  what all is made with
 *
 * THE SET MOVES, the child stands still. On a flat screen the camera looks straight ahead and its lens is shifted (`lens`), so that nothing leans; twice the view goes nearer, in a short dimming between two
 * words. In a headset nothing of that is used: there the eyes stay at one place, and nothing is nearer than a metre.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { Aasman } from './kinara-aasman.js';
import { Acts, PLACE, VIEW, WORN } from './kinara-acts.js';
import { Touch } from './kinara-chhuo.js';
import { S, V } from './kinara-dher.js';
import { Door } from './kinara-door.js';
import { Gaon } from './kinara-gaon.js';
import { answer, listen, pail } from './kinara-jawab.js';
import { Khel } from './kinara-khel.js';
import { Kekda } from './kinara-kekda.js';
import { CHILD, Log } from './kinara-log.js';
import { BERTH, Naav } from './kinara-naav.js';
import { Patthar, SLAB } from './kinara-patthar.js';
import { Seep } from './kinara-seep.js';
import { Shabd } from './kinara-shabd.js';
import { U, blend, quiet, smooth } from './kinara-stuff.js';
import { Tat } from './kinara-tat.js';

const WHO = ['mahi', 'bittu'];
AFRAME.registerComponent('kinara', {
  schema: { plan: { type: 'string', default: '' } },
  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set);
    this.sky = new Aasman(root); this.tat = new Tat(set); this.naav = new Naav(set); this.stone = new Patthar(set, this.tat.sandStuff); this.crab = new Kekda(set); this.seep = new Seep(set); this.door = new Door(set); this.gaon = new Gaon(set); this.log = new Log(set); this.words = new Shabd(set, this.plan.tongue); this.acts = new Acts(this.plan); this.touch = new Touch(this.el); listen(this); this.game = new Khel(this.el, set, this.plan); this.el.setObject3D('play', root);
  },
  getReady(how) { return getReady(this, how, () => this.log.here && this.log.pictures && this.tat.done && this.stone.done && this.words.done && this.game.done); },
  remove() { this.gone = true; this.lens(null); for (const o of [this.touch, this.sky, this.tat, this.naav, this.stone, this.crab, this.seep, this.door, this.gaon, this.log, this.words, this.game]) o.remove(); if (this.lid) { this.lid.geometry.dispose(); this.lid.material.dispose(); } this.el.removeObject3D('play'); },
  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  runs(i, t, dt) { const own = this.starts[i] + t; if (this.ran && this.ran.i !== i) this.carry = this.ran.at + dt - own; const at = own + (this.carry ?? 0); this.ran = { i, at }; return at; },
  /** The lens of the flat picture: `F` pixels for a metre one metre off and the horizon at `line`, both in a picture 1280 wide, told from the caption bar. Nothing: as it was. */
  lens(view) {
    const cam = this.el.sceneEl?.camera; if (!cam) return; if (!view) { if (this.was) { cam.fov = this.was.fov; cam.view = this.was.view; cam.updateProjectionMatrix(); this.was = null; } return; } this.was ??= { fov: cam.fov, view: cam.view }; const w = window.innerWidth, h = window.innerHeight, k = w / 1280, fov = (Math.atan(h / 2 / (view.F * k)) * 360) / Math.PI, at = h - 140 + (view.line - 580) * k, off = (h / 2 - at) / h, key = `${fov.toFixed(4)} ${off.toFixed(5)}`; if (this.lensKey === key && cam.view && Math.abs(cam.fov - fov) < 1e-3) return; this.lensKey = key; cam.fov = fov; cam.view = { enabled: true, fullWidth: 1, fullHeight: 1, offsetX: 0, offsetY: off, width: 1, height: 1 }; cam.updateProjectionMatrix();
  },
  /** A short half-dark when the view goes to another place, in the pause between two voices. */
  veil(i, t) { const n = this.plan.steps.length, L = this.plan.steps[i].length, moved = (a, b) => this.acts.cuts(a, b), k = (this.worn ? 1 : 0.62) * Math.max(i > 0 && moved(i - 1, i) ? 1 - smooth((t - 0.02) / 0.20) : 0, i < n - 1 && moved(i, i + 1) ? smooth((t - L + 0.20) / 0.17) : 0); if (k > 0 && !this.lid) { this.lid = quiet(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(0.03, 0.05, 0.08, k); }', transparent: true, depthTest: false, depthWrite: false }))); this.lid.frustumCulled = false; this.lid.renderOrder = 99; this.root.add(this.lid); } if (this.lid) { this.lid.visible = k > 0.002; this.lid.material.uniforms.k.value = k; } },

  tick(time, delta) {
    const n = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = n - 1, t = stepSeconds(), dt = Math.min(0.1, Math.max(0, delta ?? 16) / 1000), clock = this.runs(i, t, dt), { set, acts, log } = this, scene = this.el.sceneEl, worn = this.worn = acts.worn = !!scene.renderer?.xr?.isPresenting || !!this.asIfWorn;
    if (this.now && this.now.i !== i) { this.last = this.now; this.last.right = this.game.right; this.touch.fresh(); } this.now = { i, t }; acts.lang = this.spoken(); this.words.speak(acts.lang); U.beat.value = S.beat.value = clock; this.sky.mirror(scene.renderer, scene.object3D);
    /* where the set stands */ const view = VIEW[acts.view(i)], eye = this.look ?? (worn ? WORN[acts.seat(i)] : view.at), c0 = Math.cos(this.turned ?? 0), s0 = Math.sin(this.turned ?? 0); set.rotation.y = this.turned ?? 0; set.position.set(-(eye[0] * c0 + eye[2] * s0), this.plan.eye - eye[1], -(-eye[0] * s0 + eye[2] * c0)); set.updateMatrixWorld(true); S.sunTo.value.copy(this.SUN ??= S.sunTo.value.clone()).applyAxisAngle(V(0, 1, 0), this.turned ?? 0); if (worn) { if (this.was) this.lens(null); } else this.lens(this.zoom ?? view); this.veil(i, t); [CHILD[0], CHILD[1], CHILD[2]] = eye;
    this.sky.show(set.localToWorld(V(0.10, 0.35, -4.1)).toArray(), 2.35, scene.object3D);

    /* the moment, and over its first instants what the step before was still doing, if it was left early */ const q = acts.scene(i, t, log.all, clock, this.game.answered(i, t)), b = t < 0.4 && this.last && !acts.cuts(this.last.i, i) && Math.abs(this.last.i - i) === 1 ? this.last : null, was = b ? acts.scene(b.i, b.t + t, log.all, clock, b.right) : null; this.q = q; answer(this, q);
    for (const w of WHO) { const p = log.all[w]; p.shown(!!q[w]); if (!q[w] || !p.done) continue; let m = log.numbers(w, q[w]); if (was?.[w]) m = blend(log.numbers(w, was[w]), m, smooth(t / 0.4)); if (this.setFeel) m.feel = { ...this.setFeel }; log.wear(w, m, clock); p.weigh(worn, worn, false); }
    if (q.hat && log.all.bittu.done) { /* the bucket upside down on his head goes with it */ const p = log.all.bittu, k = q.hat.k, at = p.toRoom(p.onHead(0, 2.10 + 0.5 * (1 - k), -0.12).toArray()), Q = new THREE.Quaternion(); p.headTo.decompose(V(), Q, V()); Q.premultiply(p.group.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI - 0.06)); q.pail = { at, q: Q, bow: -1.9 }; }
    pail(this, q.pail); this.stone.pails(q.pail); this.stone.ripple(q.ripple, clock); S.surge.value = q.surge; S.spark.value = q.spark; S.gRock.value = q.rock; this.gaon.peck(clock, q.hens); this.crab.group.visible = !!q.crab; if (q.crab) this.crab.pose(q.crab, clock); this.seep.show(q.shells); const nb = this.naav.near; this.boat0 ??= { p: nb.position.clone(), q: nb.quaternion.clone() }; nb.position.copy(this.boat0.p).y += q.boatHop; nb.quaternion.copy(this.boat0.q).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), q.boatRock)); this.naav.show(q.sail.at, 2.45 + (q.sailTurn ?? 0), clock, q.sailUp); this.door.show(q, clock); this.door.sail(this.naav.far); for (const k of ['boat', 'crab', 'shells', 'sail', 'light', 'ships']) S[`g${k[0].toUpperCase()}${k.slice(1)}`].value = q.lit[k];
    this.tat.under([[q.mahi?.stand[0] ?? 0, q.mahi?.stand[2] ?? 0, 0.24, 0.42], [q.bittu?.stand[0] ?? 0, q.bittu?.stand[2] ?? 0, 0.21, 0.42], [BERTH.at[0] + 0.75, BERTH.at[2] + 0.70, 0.62, 0.50], [BERTH.at[0] - 0.1, BERTH.at[2] - 0.08, 0.80, 0.50], [SLAB.x - 0.42, SLAB.z, 0.48, 0.45], [SLAB.x + 0.42, SLAB.z, 0.48, 0.45]]);
    /* the words: always at the same two places of the picture; in a headset at the same two places of the shore */ const V0 = worn ? { at: WORN[acts.seat(i)], F: 1000, line: 237, close: acts.view(i) !== 'wide' } : this.zoom ? VIEW.wide : view; this.game.show(t, acts.lang, V0, worn); this.words.say(q.words.map((w) => { const far = w.key === 'that' || w.key === 'those', P = far ? PLACE.far : PLACE.near, d = P.d, x = worn ? (far ? 1112 : V0.close ? 330 : 268) : P.x, y = worn ? (far ? -84 : V0.close ? 6 : -62) : P.y; return { ...w, at: [V0.at[0] + ((x - 640) * d) / V0.F, V0.at[1] - ((y - V0.line) * d) / V0.F, V0.at[2] - d], tall: (P.tall * (worn ? (far ? 2.1 : 1.5) : 1) * d) / V0.F }; }), worn ? eye : null);
    const cam = scene.camera; if (cam) { const way = V().setFromMatrixColumn(cam.matrixWorld, 2).negate().applyAxisAngle(V(0, 1, 0), -(this.turned ?? 0)); this.gaon.seen(!this.warm || way.z > -0.42, !this.warm || way.z > -0.72); this.warm = true; } this.touch.tick(dt, worn ? this.plan.eye : null);
  },
});
