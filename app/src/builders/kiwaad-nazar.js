/**
 * FROM WHERE THE CHILD SEES each step of "Birds and their nests" (kiwaad.js). The eye never moves: the place comes to it. On a flat screen the picture is taken with a longer lens (`zoom`),
 * as one films people, and the sky line lies at `sky` (how far down the picture, 0 to 1); it goes along with somebody who runs or walks. A headset has its own lenses: there the
 * place only stands nearer, and nothing glides. Between two steps there is a short dark blink. The camera is put back when the lesson is left. Registers nothing.
 */
import { clamp01, smooth } from './kiwaad-stuff.js';

export const EYE = [0, 1.12, 0], BLINK = 0.2;
const narrow = (camera) => Math.min(1, camera.aspect / (16 / 9));
/** How dark it is: 1 at the very change of two steps, `left` seconds before the end of the step and `t` after its beginning. */
export const dark = (i, t, left, last) => Math.max(i > 0 ? 1 - smooth((t - 0.02) / BLINK) : 0, i < last && left > -0.3 ? smooth((BLINK - left) / BLINK) : 0);
export class Nazar {
  constructor(root) { const m = this.lid = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(0.05, 0.035, 0.02, k); }', transparent: true, depthTest: false, depthWrite: false })); m.renderOrder = 1000; m.frustumCulled = false; m.userData = { castShadow: false, receiveShadow: false }; m.castShadow = m.receiveShadow = false; m.visible = false; root.add(m); }
  /** `v`: { at: [x, y, z] of the eye in the place, zoom, sky }. Gives where the set stands and what the flat picture is like. */
  at(v, lens, camera, much) {
    this.lid.visible = much > 0.004; this.lid.material.uniforms.k.value = clamp01(much); const [x, y, z] = v.at, k = camera ? narrow(camera) : 1;
    if (camera && !lens) { this.camera = camera; const W = 1280, H = 720, off = (0.5 - v.sky) * H, { view } = camera, zoom = v.zoom * k; this.was ??= { zoom: camera.zoom }; if (camera.zoom !== zoom || !view?.enabled || view.offsetY !== off) { camera.zoom = zoom; const { aspect } = camera; camera.setViewOffset(W, H, 0, off, W, H); /* the picture keeps the form of its window */ camera.aspect = aspect; camera.updateProjectionMatrix(); } } else this.#back();
    return { set: [EYE[0] - x, EYE[1] - y, EYE[2] - z], seen: { tall: 2 * Math.tan(((camera?.fov ?? 80) * Math.PI) / 360) / (v.zoom * (lens ? 1 : k)), aspect: camera?.aspect ?? 16 / 9, sky: v.sky, k } };
  }
  #back() { const c = this.camera; if (!c || !this.was) return; c.zoom = this.was.zoom; c.clearViewOffset(); this.camera = this.was = null; }
  remove() { this.#back(); this.lid.geometry.dispose(); this.lid.material.dispose(); this.lid.removeFromParent(); }
}
