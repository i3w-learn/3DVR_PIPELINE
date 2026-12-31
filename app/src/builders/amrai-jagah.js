/**
 * The mango orchard of "Bandar Mama" when the day goes down.
 *
 * What is far is a picture all round (textures/amrai_baag.webp, made out of numbers by tools/build/amrai-baag.js): the
 * last light between old trunks, all of it out of focus. The same picture lights everybody (`duskLight`): it stands in
 * brass, in wet eyes and in syrup. What is near is real: the floor of the orchard (amrai-zameen.js), which runs softly
 * into the picture, and the dust that floats in the light.
 *
 * A plain module. Trees are in amrai-ped.js, lamps and garlands in amrai-diye.js, the table in amrai-dawat.js.
 */
import { picture, softShadow, sprites } from './finish-kit.js';

export const TAU = Math.PI * 2;
export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before `at`, 1 when `long` seconds have gone by, softly. */
export const after = (t, at, long = 0.3) => smooth((t - at) / long);
/** 1 from `a` to `b`, with soft ends. */
export const during = (t, a, b, soft = 0.2) => smooth((t - a) / soft) * (1 - smooth((t - b + soft) / soft));
/** A bounce that dies away: 1 at `at`. */
export const ring = (t, at, much = 1, fast = 12, damp = 4) => (t < at ? 0 : much * Math.sin((t - at) * fast) * Math.exp(-(t - at) * damp));
/** A hop from `at`, `long` seconds in the air: 0 to 1 to 0. */
export const hop = (t, at, long) => { const k = clamp01((t - at) / long); return 4 * k * (1 - k); };
/** A number from 0 to 1 that is always the same for the same two. */
export const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
export const blend = (a, b, k) => (typeof b === 'number' ? mix(a ?? b, b, k) : Array.isArray(b) ? b.map((v, i) => blend(a?.[i], v, k)) : Object.fromEntries(Object.keys(b).map((n) => [n, blend(a?.[n], b[n], k)])));

/** The ground everybody stands on, and the eye that the picture was taken from. */
export const G = 0.56, EYE = [0, 1.26, 0.22];
/** Where he plays under the bough and, from the third step on, before the table; the table: its middle, half its length, half its depth, how high over the ground; and the bench on which the children sit, turned to the table and to him. */
export const TREE = { x: -0.66, z: -1.46 }, SPOT = { x: -0.37, z: -1.66 }, TABLE = { x: 0.40, z: -2.29, long: 0.57, deep: 0.30, high: 0.31, turn: 0.05 }, BENCH = { x: 1.36, z: -2.05, long: 0.50, deep: 0.15, high: 0.32, turn: -0.62 };
/** Under the table, behind the cloth, lie his cap and his shoes until their word comes: nothing is seen before the song names it. */
export const HID = { cap: [0.06, G + 0.05, -2.14], shoes: [[0.11, G, -2.25, 0.3], [0.01, G, -2.23, 0.1]] };
/** The round of flower petals before the table: its middle, and half its width. */
export const RANGOLI = { x: 0.44, z: -1.53, r: 0.30 };
/** A place on the table, in the room: `x` along it, `y` over its cloth, `z` towards the child. */
export const onTable = (x, y = 0, z = 0) => { const c = Math.cos(TABLE.turn), s = Math.sin(TABLE.turn); return [TABLE.x + x * c + z * s, G + TABLE.high + y, TABLE.z - x * s + z * c]; };
/** When, in the first step, he let himself fall: just before it begins, so the first picture has him in it, swinging. */
export const FALL = -0.80;
/** Towards the sun, which is nearly down: behind them, a little to the right. */
export const SUN = new THREE.Vector3(Math.sin(0.122), 0.09, -Math.cos(0.122)).normalize();

let baag = null;
export function farPicture() { if (!baag) { baag = new THREE.TextureLoader().load('assets/textures/amrai_baag.webp'); baag.colorSpace = THREE.SRGBColorSpace; baag.generateMipmaps = false; baag.minFilter = THREE.LinearFilter; baag.wrapS = THREE.RepeatWrapping; } return baag; }
export const farHere = () => Boolean(baag?.image);
export function letFarGo() { baag?.dispose(); baag = null; }

/** Where in the picture one looks along `d`; and back from what is seen to the light it was. */
export const LOOKUP = `uniform sampler2D baag;
vec2 baagAt(vec3 d) { d = normalize(d); return vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.14159265 + 0.5); }
vec3 unfilm(vec3 y) { y = min(y, vec3(0.985)); return (-0.59 * y + 0.03 - sqrt(max(vec3(0.0), -1.0127 * y * y + 1.3702 * y + 0.0009))) / (2.0 * (2.43 * y - 2.51)) * 0.6; }`;

/** The haze of the evening over the ground, by where one looks: gold towards the sun, a clear lilac at the sides, green (never brown) between the two; and how thick it is: before the sun it glows, to the sides one sees through it. As it is seen. */
export const AIR = `vec3 air(vec3 d) { float a = abs(atan(d.x, -d.z) - 0.12), e = exp(-a * a / 0.26); return mix(vec3(0.215, 0.195, 0.330), vec3(0.72, 0.38, 0.115), e) + vec3(-0.085, 0.075, -0.045) * 4.0 * e * (1.0 - e); }
float thick(vec3 d) { float a = abs(atan(d.x, -d.z) - 0.12); return mix(0.12, 0.62, exp(-a * a / 0.26)); }`;

/** The light of the orchard for all that shines: the stage's own sky gives way to it while the lesson is here. */
export class Glow {
  constructor(el) { this.scene = el.sceneEl; this.made = null; }
  make() {
    if (this.made) return true; const { renderer, object3D } = this.scene; if (!renderer || !farHere() || !object3D.environment) return false;
    this.made = duskLight(renderer); this.old = object3D.environment; object3D.environment = this.made.texture; return true;
  }
  /** Another sky that came late must not take its place. */
  keep() { const { object3D } = this.scene; if (this.made && object3D.environment !== this.made.texture) { this.old = object3D.environment; object3D.environment = this.made.texture; } }
  remove() { if (this.made) { const { object3D } = this.scene; if (object3D.environment === this.made.texture) object3D.environment = this.old; this.made.dispose(); this.made = null; } }
}
/** The picture as light. The brass lamps that hang over the clearing are not in it, so they are added: warm and large, from the left and from above. */
function duskLight(renderer) {
  const flat = new THREE.WebGLRenderTarget(512, 256, { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, depthBuffer: false }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const m = new THREE.ShaderMaterial({ uniforms: { baag: { value: farPicture() } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    // Three's own way round: u 0 to 1 is atan(z, x).
    fragmentShader: `precision highp float; varying vec2 vAt; ${LOOKUP}
float spot(vec3 d, vec3 at, float wide) { return exp(-(1.0 - dot(d, normalize(at))) / wide); }
void main() { float a = (vAt.x - 0.5) * 6.2831853, b = (vAt.y - 0.5) * 3.14159265; vec3 d = vec3(cos(a) * cos(b), sin(b), sin(a) * cos(b)), c = vec3(0.0); for (int i = 0; i < 9; i += 1) c += unfilm(texture2D(baag, baagAt(d) + (vec2(float(i % 3), float(i / 3)) - 1.0) * vec2(0.0012, 0.0024)).rgb); c /= 9.0;
  c *= 1.0 + 3.0 * smoothstep(0.7, 1.6, max(c.r, max(c.g, c.b))); c *= 1.30;
  c += vec3(1.0, 0.62, 0.27) * (6.5 * spot(d, vec3(-0.75, 0.62, 0.55), 0.035) + 3.2 * spot(d, vec3(0.7, 0.55, 0.7), 0.05) + 0.85 * spot(d, vec3(-0.2, 0.45, 1.0), 0.5)); gl_FragColor = vec4(c, 1.0); }` });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); const was = renderer.getRenderTarget(), xr = renderer.xr.enabled; renderer.xr.enabled = false; renderer.setRenderTarget(flat); renderer.render(scene, cam); renderer.setRenderTarget(was); flat.texture.mapping = THREE.EquirectangularReflectionMapping;
  const p = new THREE.PMREMGenerator(renderer), out = p.fromEquirectangular(flat.texture); p.dispose(); flat.dispose(); m.dispose(); renderer.xr.enabled = xr; return out;
}

/** Where the day stands: how far it has gone down (0 to 1). What is far, what is near and the lamps go by the same number. */
const DUSK = 'mix(vec3(1.0), vec3(0.52, 0.46, 0.62), dusk)';

export class Clearing {
  constructor(root) {
    const u = this.u = { baag: { value: farPicture() }, eye: { value: new THREE.Vector3(...EYE) }, dusk: { value: 0 }, clock: { value: 0 } };
    this.far = new THREE.Mesh(new THREE.SphereGeometry(30, 28, 14), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false, vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `precision highp float; varying vec3 vAt; uniform float dusk; ${LOOKUP} ${AIR}
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() { vec3 c = texture2D(baag, baagAt(vAt)).rgb * ${DUSK}, d = normalize(vAt); c = mix(c, air(d), thick(d) * (1.0 - smoothstep(-0.03, 0.12, d.y))); gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (h(gl_FragCoord.xy) - 0.5) / 255.0; }` }));
    this.far.position.set(...EYE); this.far.renderOrder = -10; this.far.frustumCulled = false; this.far.userData = { castShadow: false, receiveShadow: false }; root.add(this.far);
    this.under = sprites(56, softShadow(), { flat: true, order: 1 }); root.add(this.under.mesh);
    this.dust = sprites(90, picture(48, (x, y) => [1, 1, 1, clamp01(1 - Math.hypot(x, y)) ** 2.2]), { order: 4, glow: 0.85 }); root.add(this.dust.mesh);
  }

  /** `dusk` 0 to 1. The dust is the lesson's clock's; it floats low in the light, soft and large, never as white points before the sky. */
  show(clock, dusk = 0) {
    this.u.clock.value = clock; this.u.dusk.value = dusk; const d = this.dust; d.begin();
    for (let i = 0; i < 74; i += 1) { const life = 14 + 10 * some(i, 1), t = (clock / life + some(i, 2)) % 1, x = mix(-2.6, 3.0, some(i, 3)) + 0.3 * t + 0.07 * Math.sin(clock * 0.35 + i), y = G + 0.10 + 0.85 * some(i, 4) + 0.18 * t + 0.05 * Math.sin(clock * 0.3 + i * 2), z = mix(-4.4, -1.5, some(i, 5)), k = Math.sin(Math.PI * t) * (0.5 + 0.5 * Math.sin(clock * (0.4 + some(i, 6)) + i * 3)) ** 2, s = 0.018 + 0.022 * some(i, 7) * (z < -3 ? 1.6 : 1); d.add(x, y, z, s, s, '#ffb866', 0.30 * k * smooth((G + 1.10 - y) / 0.35)); }
    for (let i = 0; i < 14; i += 1) { const s = i % 2 ? 1 : -1, r = 2.9 + 2.2 * some(i, 31), a = s * (0.66 + 0.36 * some(i, 32)) + 0.05 * Math.sin(clock * 0.31 + i * 1.7), k = smooth((Math.sin(clock * (0.9 + 0.5 * some(i, 33)) + i * 2.4) - 0.05) / 0.6), q = 0.026 + 0.014 * some(i, 34); d.add(Math.sin(a) * r, G + 0.30 + 0.80 * some(i, 35) + 0.07 * Math.sin(clock * 0.53 + i), 0.22 - Math.cos(a) * r, q, q, '#e6f07a', 0.95 * k); }
    d.end();
  }
  dispose() { this.under.dispose(); this.dust.dispose(); }
}
