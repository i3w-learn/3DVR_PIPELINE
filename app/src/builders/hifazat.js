/**
 * "Safe at home": a boy of five with a hero's cape, his kitten, Mummy and Papa, in their own flat. In every room is one thing that is hot, sharp or live; he
 * stops, takes the kitten into his arms, and shows the safe way.
 *
 *   hifazat-ghar.js   the flat (hifazat-dher.js: shapes and stuff)   hifazat-acts.js   who does what, and when     hifazat-natak.js  records become bones
 *   hifazat-tan.js    a body, its bones and hands                    hifazat-chehra.js a face                      hifazat-aankh.js  eyes    hifazat-baal.js  hair
 *   hifazat-haath.js  what hands do                                  hifazat-billi.js  the kitten                  hifazat-chaal.js  how they walk
 *   hifazat-cheez.js  iron, socket, knife, cape …                    hifazat-bhaap.js  steam and small lights      hifazat-word.js   the big words
 *   hifazat-ang.js    small helpers of the acts     hifazat-aage.js  the acts of steps 5 to 9    hifazat-saaman.js their things     hifazat-kamre.js  the six rooms
 *   hifazat-paani.js  the water on the floor of step 8
 *   hifazat-khel.js   the questions with cards      hifazat-chhuo.js what a touch does
 *
 * Everything is a pure sum of the lesson's clock (lesson-seconds.js), but the answers to a touch, which go by their own. The plan (words, times) is written by tools/build/homesafety.js: change the lesson there.
 *
 * From one room to the next the picture goes dark for a blink (0.45 s in all, over the change of the step), and the place changes only while it is dark; on a
 * flat screen the new room then glides in a hand's breadth, with a headset on it stands still.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { LENS, ROOM, SEAT, glide } from './hifazat-acts.js';
import { BOX } from './hifazat-dher.js';
import { softDot, sprites } from './finish-kit.js';
import { Chhuo } from './hifazat-chhuo.js';
import { AT, PITCH } from './hifazat-ghar.js';
import { SurakshaKhel } from './hifazat-khel.js';
import { Natak } from './hifazat-natak.js';
import { Shabd } from './hifazat-word.js';
import { clamp01, quiet, smooth } from './hifazat-stuff.js';

/** The child's eyes in the room (start.position of the stage). */
const EYE = [0, 1.25, 0];
/** Half of the blink between two rooms, in seconds. */
const DARK = 0.225;
/** How deep the word stands before the eyes. */
const DEEP = -1.9;

AFRAME.registerComponent('hifazat', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 4; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set); this.natak = new Natak(set); this.words = new Shabd(root, this.plan.steps);
    this.lid = quiet(new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 10), new THREE.MeshBasicMaterial({ color: '#0b0705', side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false }))); this.lid.renderOrder = 60; this.lid.visible = false; this.lid.frustumCulled = false; root.add(this.lid); this.game = new SurakshaKhel({ el: this.el, root, zone: () => this.zone() }); this.breath = sprites(24, softDot(96), { order: 8, glow: 0.75 }); root.add(this.breath.mesh); this.touch = new Chhuo(this.el, this); this.el.setObject3D('play', root);
  },
  /** All that is heavy happens in the dark before step 1 (get-ready.js). */
  getReady(how) { return getReady(this, how, () => this.natak.all && this.warm() && Boolean(this.words.done) && Boolean(this.game.map.userData.ready)); },
  /** The mirror of the puddle is taken once in the dark, so that its shaders are there in step 8. */
  warm() { if (!this.warmed) { this.warmed = true; this.natak.reflect(this.el.sceneEl); } return true; },
  remove() { this.gone = true; this.touch.remove(); this.game.remove(); this.breath.mesh.geometry.dispose(); this.breath.mesh.material.uniforms.map.value.dispose(); this.breath.mesh.material.dispose(); this.natak.remove(); this.words.remove(); this.lid.geometry.dispose(); this.lid.material.dispose(); this.el.removeObject3D('play'); },
  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** The seconds of the words of step `i` in the language that is heard. */
  said(i) { const l = this.lang ?? 'en', w = this.plan.steps[i].words, out = {}; for (const n in w) out[n] = w[n][l] ?? w[n].en; return out; },
  /** Is a headset on? */
  wears() { return Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); },
  /** Where the child's eyes are in the flat at second `t` of step `i`. */
  eye(i, t) { const x = ROOM[i] * PITCH; if (this.wears()) { const [a, b, c] = LENS[i]; return [x + a, b, c]; } const [a, b, c] = SEAT[i], [from, to, dx, dz] = glide(i, this.said(i)), k = 1 - smooth((t - from) / (to - from)); return [x + a - dx * k, b, c + dz * k]; },
  /** Where the question and its cards stand: at the top left, where the word was; with a headset on nearer to the middle. */
  zone() { if (this.wears()) return { left: -1.36, wide: 1.20, top: 2.03, deep: -1.7 }; const camera = this.el.sceneEl.camera, half = Math.tan(((camera?.fov ?? 80) * Math.PI) / 360) * -DEEP, side = half * Math.min(camera?.aspect ?? 1.46, 1.9); return { left: -side + 0.07, wide: Math.min(1.98, side * 0.86), top: EYE[1] + half - 0.05, deep: DEEP }; },
  /** What a question does to the people: they wait for the child, are glad with it, or say no with the head; then what a touch adds. */
  adds(s, i, t, w) { const m = this.game.mood(t); for (const [n, a] of Object.entries(s.who)) { const own = n.length * 0.17, F = a.face; if (m.ask > 0.01) { F.browUp = Math.max(F.browUp, 0.45 * m.ask); a.roll += 0.05 * m.ask * Math.sin(t * 1.1 + own * 9); } a.turn += 0.13 * m.no * Math.sin(t * 9 + own); if (m.glad > 0.01) { const q = t - this.game.right - own; F.laugh = Math.max(F.laugh, 0.65 * m.glad); F.glad = Math.max(F.glad, q > 0.35 && q < 0.85 ? 1 : 0); a.roll += 0.05 * m.glad * Math.sin(q * 6.5); } } if (m.glad > 0.01 && i >= 1) s.props.lit[i - 1] = Math.max(s.props.lit[i - 1], m.glad); this.touch.answer(s, i, t, w); },
  /** The breath of light where a pointer rests or a hand has touched. */
  breathes() { const L = this.breath, eye = this.el.sceneEl.camera.getWorldPosition(this.from ??= new THREE.Vector3()), v = this.lies ??= new THREE.Vector3(); L.begin(); for (const th of this.touch.things.values()) { let k = 0.2 * th.warm; const l = th.list.at(-1); if (l) k = Math.max(k, 0.34 * Math.max(0, 1 - (this.touch.now - l.at) / 0.5)); if (k > 0.01 && th.here) { this.root.worldToLocal(v.copy(th.at).lerp(eye, 0.12)); L.add(v.x, v.y, v.z, th.r * 3, th.r * 3, '#ffe6a8', k); } } L.end(); },
  /** Where the word of step `i` stands: [its left end, its middle, how deep, how large]. On a flat screen at the left edge of the picture, before the calm frieze under the ceiling; with a headset on well inside what a lens shows. */
  sign(i, eye) {
    const camera = this.el.sceneEl.camera, [wide, high] = this.words.size(i); /* in the craft room: right of the corner, on the back wall */ const corner = i === 4 ? ((-BOX.half - (eye[0] - ROOM[i] * PITCH)) * -DEEP) / (eye[2] - BOX.back) + 0.06 : -9; if (this.wears()) { /* large, in the middle, before the plain ceiling: over the heads and the stars; beside the switches it stands on the wall */ if (i === 2) { const s = Math.min(0.80, 1.06 / wide); return [-1.38, 2.16 - (high * s) / 2, DEEP, s]; } const s = Math.min(1.05, 2.15 / wide); return [(-wide * s) / 2, 2.62 - (high * s) / 2, DEEP, s]; }
    const half = Math.tan(((camera?.fov ?? 80) * Math.PI) / 360) * -DEEP, s = Math.min(i === 4 ? 0.72 : i === 8 || i === 0 ? 0.88 : 1, 1.9 / wide), far = eye[2] - BOX.back, y = ((BOX.frieze + BOX.high) / 2 - eye[1]) * (-DEEP / Math.max(0.5, far)), edge = -half * Math.min(camera?.aspect ?? 1.46, 1.9) + 0.07; /* on the balcony: before the blind of reeds */ if (i === 6) { const k = -DEEP / (eye[2] - AT.rail); return [Math.max(edge, (AT.blind[0] + 0.05 - (eye[0] - ROOM[i] * PITCH)) * k), EYE[1] + Math.min(half - 0.07 - (high * s) / 2, (AT.blind[2] + 0.12 - eye[1]) * k + (high * s) / 2), DEEP, s]; } /* beside the switches: on the wall, below the frieze */ if (i === 2) return [edge + 0.09, EYE[1] + Math.min(half - 0.07, (BOX.frieze - 0.13 - eye[1]) * (-DEEP / Math.max(0.5, far))) - (high * s) / 2, DEEP, s]; return [Math.max(edge, corner), EYE[1] + Math.min(half - 0.07 - (high * s) / 2, y), DEEP, s];
  },
  tick(time, delta) {
    const { plan, set, natak } = this, i = Math.min(Math.max(stepNumber(), 1), plan.steps.length) - 1, t = stepSeconds(), clock = this.starts[i] + t, step = plan.steps[i], long = step.length; this.lang = this.spoken(); const w = this.said(i); if (this.now && this.now.i !== i) { this.last = this.now.i; this.touch.fresh(); } this.now = { i, t }; const sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000);
    const eye = this.eyeAt = this.look ?? this.eye(i, t); set.position.set(EYE[0] - eye[0], EYE[1] - eye[1], EYE[2] - eye[2]); set.updateMatrixWorld(true); this.touch.tick(sec); this.game.see(i + 1, step, t, this.lang); this.state = natak.show(i, t, { w, long, clock, child: this.child(eye), lens: this.wears(), change: (s) => this.adds(s, i, t, w) }); this.game.show(i, t, sec); if (i === 7) natak.reflect(this.el.sceneEl); this.breathes(); const room = 1 - this.game.mood(t).away, place = this.sign(i, eye);
    this.words.show(i, w[step.at] - 0.08, t, place, clock, room);
    const dark = Math.max(i > 0 || this.last !== undefined ? 1 - smooth((t - 0.03) / DARK) : 0, i < plan.steps.length - 1 ? smooth((t - long + DARK) / (DARK - 0.02)) : 0); this.lid.visible = dark > 0.004; this.lid.material.opacity = clamp01(dark); if (this.lid.visible) this.lid.position.copy(this.root.worldToLocal(this.el.sceneEl.camera.getWorldPosition(this.at ??= new THREE.Vector3())));
  },
  /** Where somebody looks who looks at the child: with a headset on, at the child's true place. */
  child(eye) { if (!this.wears()) return eye; const v = this.el.sceneEl.camera.getWorldPosition(this.see ??= new THREE.Vector3()); return this.set.worldToLocal(v).toArray(); },
});
