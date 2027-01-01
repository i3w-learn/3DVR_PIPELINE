/**
 * Small pictures of the lesson's own things and blends ("Blends", kaanch.js), for the rack of nine in the last step: each is photographed once in the dark before the lesson begins, so
 * that eighteen things can stand there at the price of two sheets. What is kept is light, not screen colours, so a picture looks as the thing itself does. Registers nothing.
 */
import { quiet } from './kaanch-log.js';
import { AT } from './kaanch-ghar.js';
import { FRAME } from './kaanch-cheez.js';

const TILE = 288, COLS = 6, ROWS = 3;
/** How wide the picture of a blend is, in heights of a letter. */
export const PAIR = 1.66;

export class Tasveer {
  /** `things`: names as in FRAME; `pairs`: the two letters of each. Picture i is a thing, picture n + i its blend. */
  constructor(things, pairs) {
    this.things = things; this.pairs = pairs; this.k = 0; const half = { type: THREE.HalfFloatType, format: THREE.RGBAFormat }; this.one = new THREE.WebGLRenderTarget(TILE * 2, TILE * 2, { ...half, samples: 4 }); this.all = new THREE.WebGLRenderTarget(TILE * COLS, TILE * ROWS, { ...half, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.all.texture.anisotropy = 4; this.cam = new THREE.PerspectiveCamera(16, 1, 0.5, 9);
    this.copy = new THREE.Scene(); this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { map: { value: this.one.texture } }, toneMapped: false, blending: THREE.NoBlending, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vOn; void main() { vOn = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      /* a speck that is no number would spread over all the smaller pictures made from this one: it is left out */ fragmentShader: `uniform sampler2D map; varying vec2 vOn; void main() { ivec2 at = ivec2(vOn * ${(TILE * 2).toFixed(1)}); at -= at % 2; vec4 sum = vec4(0.0); float n = 0.0; for (int i = 0; i < 4; i++) { vec4 c = texelFetch(map, at + ivec2(i % 2, i / 2), 0); if (c.r >= 0.0 && c.r < 60.0 && c.g >= 0.0 && c.g < 60.0 && c.b >= 0.0 && c.b < 60.0 && c.a >= 0.0 && c.a < 1.01) { sum += c; n += 1.0; } } gl_FragColor = n > 0.0 ? sum / n : vec4(0.0); }` })); this.copy.add(this.sheet); this.flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  get done() { return this.k >= this.things.length * 2; }
  /** One picture more. `show(i)` puts thing or blend i, and nothing else, in its place and gives [middle, size]. */
  next(renderer, scene, hide, show) {
    const i = this.k, was = hide.map((o) => o.visible), keep = { back: scene.background, fog: scene.fog, xr: renderer.xr.enabled, to: renderer.getRenderTarget(), a: renderer.getClearAlpha(), auto: renderer.autoClear }; for (const o of hide) o.visible = false; scene.background = null; scene.fog = null; const [at, size] = show(i), far = size / 2 / Math.tan((8 * Math.PI) / 180), thing = i < this.things.length; this.cam.position.set(at.x, at.y + (thing ? 0.13 * far : 0), at.z + far); this.cam.lookAt(at); this.cam.updateMatrixWorld(true); renderer.xr.enabled = false; renderer.setClearAlpha(0); renderer.autoClear = true; renderer.setRenderTarget(this.one); renderer.render(scene, this.cam);
    const x = (i % COLS) * TILE, y = Math.floor(i / COLS) * TILE; this.all.viewport.set(x, y, TILE, TILE); renderer.autoClear = false; this.all.texture.generateMipmaps = i === this.things.length * 2 - 1; renderer.setRenderTarget(this.all); renderer.render(this.copy, this.flat); renderer.setRenderTarget(keep.to); renderer.autoClear = keep.auto; renderer.setClearAlpha(keep.a); renderer.xr.enabled = keep.xr; scene.background = keep.back; scene.fog = keep.fog; hide.forEach((o, q) => { o.visible = was[q]; }); this.k += 1; if (this.done) { this.one.dispose(); this.sheet.geometry.dispose(); this.sheet.material.dispose(); }
  }
  /** A sheet that carries pictures: `lay([{ i, x, y, z, size, roll, light }])`. */
  board(count, toned) {
    const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(count * 12), 3), T = new THREE.BufferAttribute(new Float32Array(count * 8), 2), C = new THREE.BufferAttribute(new Float32Array(count * 12), 3), I = []; for (let i = 0; i < count; i += 1) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); g.setAttribute('position', P); g.setAttribute('uv', T); g.setAttribute('color', C); g.setIndex(I);
    const s = new THREE.MeshBasicMaterial({ map: this.all.texture, vertexColors: true, transparent: true, depthWrite: false, toneMapped: toned, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), m = quiet(new THREE.Mesh(g, s)); m.frustumCulled = false; m.renderOrder = 4; m.visible = false;
    m.lay = (list) => { m.visible = list.length > 0; list.forEach(({ i, x, y, z, size, roll = 0, light = 1 }, n) => { const c = Math.cos(roll) * size / 2, d = Math.sin(roll) * size / 2, u = i % COLS, v = Math.floor(i / COLS), e = 0.004; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b], k) => { P.setXYZ(n * 4 + k, x + a * c - b * d, y + a * d + b * c, z); T.setXY(n * 4 + k, (u + (a > 0 ? 1 - e : e)) / COLS, (v + (b > 0 ? 1 - e : e)) / ROWS); C.setXYZ(n * 4 + k, light, light, light); }); }); P.needsUpdate = T.needsUpdate = C.needsUpdate = true; g.setDrawRange(0, list.length * 6); }; return m;
  }
  /** Where the camera looks for picture `i`, and how wide. */
  frame(i, space) { const n = this.things.length, [x, y, size] = i < n ? FRAME[this.things[i]] : [0, 0.5, PAIR]; return [space.localToWorld(new THREE.Vector3(x, AT.bench.y + y, AT.thing.z)), size]; }
  remove() { this.one.dispose(); this.all.dispose(); this.sheet.geometry.dispose(); this.sheet.material.dispose(); }
}
