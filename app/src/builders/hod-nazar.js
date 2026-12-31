/**
 * FROM WHERE THE CHILD SEES each step of "First, second, third: the race" (hod.js). The eye never moves: the place comes to it, and it changes only once a step, in a dark
 * blink between two steps, never while a word is spoken. While a step goes on nothing slides, on a flat screen or in a headset.
 *
 * A race is read from far off and straight from the side. So on a flat screen the picture is taken with a longer lens (`zoom`), and the sky line lies higher (`sky`: how far down the
 * picture, 0 to 1). A headset has its own lenses: there the place only comes nearer. Both are put back when the lesson is left. Registers nothing.
 */
import { HIGH } from './hod-daud.js';
import { smooth } from './hod-stuff.js';

/**
 * `at`: the eye in the place, across and ahead; `eye`: how high it is over the track (else as high as the place says); `lens`, `lensEye`: the same in a headset.
 * `fan`: on a flat screen the start is first seen from the front right, this many degrees round `about`, so that all five are seen side by side; as they set off the view glides to the pure side.
 */
export const VIEWS = [
  { place: 'end', at: [0, 0], zoom: 1.60, sky: 0.415, lens: [0, 0] },
  { place: 'run', at: [0, 0], zoom: 1.75, sky: 0.226, lens: [0, -0.3], fan: 25, about: [-0.75, -5.9] },
  { place: 'end', at: [0, 0], zoom: 1.75, sky: 0.420, lens: [0, -1.0] },
  { place: 'end', at: [0, 0], zoom: 1.70, sky: 0.430, lens: [0, -1.3] },
  { place: 'end', at: [0, 0], zoom: 1.75, sky: 0.420, lens: [0, -1.0] },
  { place: 'end', at: [0, 0], zoom: 1.75, sky: 0.420, lens: [0, -1.0] },
  { place: 'end', at: [-0.55, 0], eye: 0.70, zoom: 2.20, sky: 0.445, lens: [-0.55, -1.2], lensEye: 0.95 },
  { place: 'end', at: [1.5, 0], eye: 0.75, zoom: 2.00, sky: 0.488, lens: [1.5, -1.3], lensEye: 1.0 },
  { place: 'end', at: [1.6, 0], zoom: 1.55, sky: 0.455, lens: [1.6, -0.2] },
];
/** While something is asked: more sky, for the cards; the gate with its ribbons at the left, all who are in side by side. The last is for the stand of five steps. */
export const ASKING = { place: 'end', at: [1.6, 0], zoom: 1.45, sky: 0.56, lens: [1.6, -0.2] }, ASKING9 = { place: 'end', at: [1.6, 0], zoom: 1.10, sky: 0.57, lens: [1.6, -0.2] };
/** A window less wide than 16 to 9 shows as much from left to right, and more above and below. */
const narrow = (camera) => Math.min(1, camera.aspect / (16 / 9));
export const FLOOR = 1.12, BLINK = 0.24;
/** How dark it is: 1 at the very change of two steps, `left` seconds before the end of the step and `t` after its beginning. */
export const dark = (i, t, left, last) => Math.max(i > 0 ? 1 - smooth((t - 0.03) / BLINK) : 0, i < last ? smooth((BLINK - left) / BLINK) : 0);

export class Nazar {
  constructor(root) { const m = this.lid = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ color: '#120b07', side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); m.renderOrder = 1000; m.frustumCulled = false; m.userData = { castShadow: false, receiveShadow: false }; m.castShadow = m.receiveShadow = false; m.visible = false; root.add(m); this.root = root; }
  /** Gives where the set stands, and what the flat picture is like: how tall it is in tangents, and where its sky line lies. */
  /** `asks`: a question is up; `turn` 1 to 0: how far the view still stands to the front right. */
  at(i, lens, camera, much, { asks = false, turn = 0 } = {}) {
    const v = this.held ?? (asks ? (i === 8 ? ASKING9 : ASKING) : VIEWS[i]), [x, z] = lens ? v.lens : v.at, high = (lens ? v.lensEye : v.eye) ?? HIGH[v.place]; this.round(camera, lens || !v.fan ? 0 : v.fan * turn * Math.PI / 180, v); this.lid.visible = much > 0.004; this.lid.material.opacity = much; if (camera) { camera.getWorldPosition(this.lid.position); this.root.worldToLocal(this.lid.position); }
    if (camera && !lens) { this.camera = camera; const W = 1280, H = 720, off = (0.5 - v.sky) * H, view = camera.view, zoom = v.zoom * narrow(camera); this.was ??= { zoom: camera.zoom }; if (camera.zoom !== zoom || !view?.enabled || view.offsetY !== off) { camera.zoom = zoom; const { aspect } = camera; camera.setViewOffset(W, H, 0, off, W, H); /* the picture keeps the form of its window */ camera.aspect = aspect; camera.updateProjectionMatrix(); } } else this.#back();
    const tall = 2 * Math.tan(((camera?.fov ?? 80) * Math.PI) / 360) / (v.zoom * (lens || !camera ? 1 : narrow(camera))); return { set: [-x, FLOOR - high, -z], seen: { tall, aspect: camera?.aspect ?? 16 / 9, sky: v.sky, k: camera ? narrow(camera) : 1 }, place: v.place };
  }
  /** The eye goes round a point of the place, `a` radians to the right, and looks at it as before. `turned`: the same for what stands before the eye (the words). */
  round(camera, a, v) { this.turned.identity(); if (!camera) return; if (a > 1e-5) { const [px, pz] = v.about, x = px - v.at[0], z = pz - v.at[1], c = Math.cos(a), s = Math.sin(a); this.turned.makeRotationY(a).setPosition(x - (x * c + z * s), 0, z - (z * c - x * s)); } if (a > 1e-5 || this.gone_) { camera.position.setFromMatrixPosition(this.turned); camera.rotation.set(0, a > 1e-5 ? a : 0, 0); camera.updateMatrixWorld(true); this.gone_ = a > 1e-5; this.cam = camera; } }
  turned = new THREE.Matrix4();
  #back() { const c = this.camera; if (!c || !this.was) return; c.zoom = this.was.zoom; c.clearViewOffset(); this.camera = this.was = null; }
  remove() { if (this.cam) this.round(this.cam, 0, null); this.#back(); this.lid.geometry.dispose(); this.lid.material.dispose(); this.lid.removeFromParent(); }
}
