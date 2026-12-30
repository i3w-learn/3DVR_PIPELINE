/**
 * The kitchen of "Aloo Kachaloo" on a late afternoon, at the height of its worktop.
 *
 * What is far is a photograph (textures/chauka_room.webp) that
 * tools/build/chauka-room.js takes of a kitchen that is only numbers: lime wash,
 * a shelf with brass and clay, a string of chillies, a tulsi in the window and
 * its shadow on the wall. It is laid on the walls themselves, so that near and
 * far stand right when a head moves.
 *
 * What is near is real: the stone of the worktop with the very light of that
 * photograph on it (chauka_glow.webp: colour, the light of the room; alpha, where
 * the sun comes in), a film of flour in one corner, the beams and the dust. And
 * the photograph lights everybody too: `Glow` makes of it what shines in brass, in
 * eyes and on aubergines.
 */
import { clamp01, mix, smooth, some } from './sawan-stuff.js';
import { picture, softShadow, sprites } from './finish-kit.js';

/** The worktop, the wall behind it, the wall with the window, the ceiling; and the place from which the photograph was taken. */
export const TOP = 0.56, BACK = -4.4, LEFT = -3.3, FRONT = -0.55, RIGHT = 6.65, EYE = [0, 1.26, 0.22];
/** Towards the sun. */
export const SUN = new THREE.Vector3(-0.755, 0.355, 0.552).normalize();

let room = null, glow = null, stone = null;
const load = (file, color, repeat) => { const t = new THREE.TextureLoader().load(`assets/textures/${file}`); if (color) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
export function photographs() { if (!room) { room = load('chauka_room.webp', true); room.generateMipmaps = false; room.minFilter = THREE.LinearFilter; room.wrapS = THREE.RepeatWrapping; glow = load('chauka_glow.webp', false); glow.generateMipmaps = false; glow.minFilter = THREE.LinearFilter; stone = load('chauka_stone.webp', false, true); } return { room, glow, stone }; }
export const roomHere = () => Boolean(room?.image && glow?.image && stone?.image);
export function letRoomGo() { for (const t of [room, glow, stone]) t?.dispose(); room = glow = stone = null; }

/** Where in the photograph one looks along `d`: it is finer in the middle, so its way across is bent. */
export const LOOKUP = `uniform sampler2D room;
vec2 roomAt(vec3 d) { float lon = atan(d.x, -d.z), h = lon / 3.4557519, k = sqrt(h * h + 0.0202854), u = sign(h + k) * pow(abs(h + k), 0.33333333) + sign(h - k) * pow(abs(h - k), 0.33333333); return vec2(u * 0.5 + 0.5, asin(clamp(normalize(d).y, -1.0, 1.0)) / 3.14159265 + 0.5); }
/** Back from what is seen to the light it was. */
vec3 unfilm(vec3 y) { y = min(y, vec3(0.985)); return (-0.59 * y + 0.03 - sqrt(max(vec3(0.0), -1.0127 * y * y + 1.3702 * y + 0.0009))) / (2.0 * (2.43 * y - 2.51)) * 0.6; }`;

/** The light of the kitchen for all that shines: the stage's own sky gives way to it while the lesson is here. */
export class Glow {
  constructor(el) { this.scene = el.sceneEl; this.made = null; }
  /** Once the photograph is here; true when done. */
  make() {
    if (this.made) return true; const { renderer, object3D } = this.scene; if (!renderer || !roomHere() || !object3D.environment) return false;
    const made = kitchenLight(renderer); this.made = made; this.old = object3D.environment; object3D.environment = made.texture; this.much = object3D.environmentIntensity; return true;
  }
  /** Somebody else (another sky that came late) must not take its place. */
  keep() { const { object3D } = this.scene; if (this.made && object3D.environment !== this.made.texture) { this.old = object3D.environment; object3D.environment = this.made.texture; } }
  remove() { if (this.made) { const { object3D } = this.scene; if (object3D.environment === this.made.texture) object3D.environment = this.old; this.made.dispose(); this.made = null; } }
}
export function kitchenLight(renderer) {
  const flat = new THREE.WebGLRenderTarget(512, 256, { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, depthBuffer: false }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const m = new THREE.ShaderMaterial({ uniforms: { room: { value: photographs().room } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    // Three's own way round: u 0 to 1 is atan(z, x).
    fragmentShader: `precision highp float; varying vec2 vAt; ${LOOKUP}
void main() { float a = (vAt.x - 0.5) * 6.2831853, b = (vAt.y - 0.5) * 3.14159265; vec3 d = vec3(cos(a) * cos(b), sin(b), sin(a) * cos(b)); vec3 c = vec3(0.0); for (int i = 0; i < 9; i += 1) c += unfilm(texture2D(room, roomAt(d) + (vec2(float(i % 3), float(i / 3)) - 1.0) * vec2(0.0012, 0.0024)).rgb); c /= 9.0; c *= 1.0 + 2.2 * smoothstep(1.6, 3.4, max(c.r, max(c.g, c.b))); gl_FragColor = vec4(c, 1.0); }` });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); const was = renderer.getRenderTarget(), xr = renderer.xr.enabled; renderer.xr.enabled = false; renderer.setRenderTarget(flat); renderer.render(scene, cam); renderer.setRenderTarget(was); flat.texture.mapping = THREE.EquirectangularReflectionMapping;
  const p = new THREE.PMREMGenerator(renderer), out = p.fromEquirectangular(flat.texture); p.dispose(); flat.dispose(); m.dispose(); renderer.xr.enabled = xr; return out;
}

/** The walls, each corner where it is in the room. */
function walls() {
  const X0 = LEFT, X1 = 9.2, Y0 = TOP - 0.02, Y1 = 6.7, Z0 = BACK, Z1 = 9, at = [], index = [], quad = (a, b, c, d) => { const n = at.length / 3; at.push(...a, ...b, ...c, ...d); index.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  const over = 0.03; // Each wall runs a little past the corner: where two edges only meet, a hair of light comes through.
  quad([X0 - over, -5, Z0], [X1 + over, -5, Z0], [X1 + over, Y1, Z0], [X0 - over, Y1, Z0]); quad([X0, -5, Z1], [X0, -5, Z0 - over], [X0, Y1, Z0 - over], [X0, Y1, Z1]); quad([X1, -5, Z0], [X1, -5, Z1], [X1, Y1, Z1], [X1, Y1, Z0]); quad([X1, -5, Z1], [X0, -5, Z1], [X0, Y1, Z1], [X1, Y1, Z1]); quad([X0, Y1, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [X0, Y1, Z1]); quad([X0, -5, Z1], [X1, -5, Z1], [X1, -5, FRONT], [X0, -5, FRONT]); quad([X0, -5, FRONT], [X1, -5, FRONT], [X1, Y0, FRONT], [X0, Y0, FRONT]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); return g;
}

export class Kitchen {
  constructor(root) {
    const { room, glow, stone } = photographs(), eye = { value: new THREE.Vector3(...EYE) }; this.u = { room: { value: room }, glow: { value: glow }, stone: { value: stone }, eye, clock: { value: 0 }, low: { value: 0 }, gold: { value: 0 }, sunlit: { value: 1 } };
    // Far.
    this.walls = new THREE.Mesh(walls(), new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.DoubleSide, fog: false, toneMapped: false, vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `precision highp float; varying vec3 vAt; uniform vec3 eye; uniform float low; uniform float gold; uniform float clock; ${LOOKUP}
void main() { vec3 at = vAt;
  // A little wind in the window: the tulsi stirs, and its shadow on the wall with it.
  float w = sin(clock * 1.3) * 0.6 + sin(clock * 2.1 + 1.0) * 0.4; if (vAt.z < -4.39) { float k = smoothstep(-2.75, -2.45, vAt.x) * smoothstep(-1.15, -1.4, vAt.x) * smoothstep(0.62, 1.7, vAt.y) * smoothstep(2.75, 2.2, vAt.y); at.x += 0.045 * k * (w + 0.35 * sin(clock * 3.1 + vAt.y * 9.0)); at.y += 0.012 * k * sin(clock * 2.7 + vAt.x * 12.0); }
  if (vAt.x < -3.29) { float k = smoothstep(1.7, 2.7, vAt.y) * smoothstep(3.6, 3.1, vAt.y) * smoothstep(-3.5, -3.2, vAt.z) * smoothstep(-2.0, -2.3, vAt.z); at.z += 0.03 * k * (w + 0.4 * sin(clock * 3.3 + vAt.y * 7.0)); }
  vec3 c = texture2D(room, roomAt(at - eye)).rgb; c *= mix(vec3(1.0), vec3(0.86, 0.66, 0.5), low) * mix(vec3(1.0), vec3(1.05, 0.95, 0.78), gold); gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` })); this.walls.renderOrder = -5; this.walls.frustumCulled = false; this.walls.userData = { castShadow: false, receiveShadow: false }; root.add(this.walls);
    // The worktop: one sheet of stone, its light read from the photograph's own.
    const top = new THREE.PlaneGeometry(RIGHT - LEFT, FRONT - BACK, 1, 1); top.rotateX(-Math.PI / 2); top.translate((LEFT + RIGHT) / 2, TOP, (BACK + FRONT) / 2); const m = this.stuff = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }); const u = this.u;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp float; varying vec3 vAt; uniform sampler2D glow; uniform sampler2D stone; uniform vec3 eye; uniform float low; uniform float gold; uniform float sunlit; ${LOOKUP} vec4 lit0; float flour = 0.0, rub = 0.5;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 q = vAt.xz; lit0 = texture2D(glow, vec2((q.x - ${LEFT.toFixed(2)}) / ${(RIGHT - LEFT).toFixed(2)}, (q.y - ${BACK.toFixed(2)}) / ${(FRONT - BACK).toFixed(2)})); lit0.rgb *= lit0.rgb * 3.0; lit0.a = clamp(lit0.a * 2.008 - 1.004, 0.0, 1.0);
    vec4 a = texture2D(stone, q * 0.86), b = texture2D(stone, q.yx * 0.173 + 0.31), e = texture2D(stone, q * 0.86, 4.0); vec3 c = mix(e.rgb * e.rgb, a.rgb * a.rgb, 0.42); c *= 0.8 + 0.4 * smoothstep(0.02, 0.2, b.g * b.g); rub = a.a * 0.75 + b.a * 0.25;
    // A thin film of flour in one corner, wiped once with a hand: thick in patches, single grains at its edge.
    vec2 f = (q - vec2(1.72, -1.62)) / vec2(1.25, 0.62); float far = length(f + 0.35 * (vec2(b.r, a.g) - 0.35)), wipe = smoothstep(0.05, 0.16, abs(length(q - vec2(1.1, -0.35)) - 1.28 + 0.05 * sin(q.x * 9.0))) * 0.75 + 0.25; vec4 g = texture2D(stone, q * 1.31 + 0.2); flour = smoothstep(1.05, 0.1, far) * wipe * (0.35 + 1.3 * smoothstep(0.3, 0.75, a.a + 0.6 * (b.a - 0.5))) ; flour = clamp(flour * 0.62, 0.0, 0.8) + 0.5 * smoothstep(0.78, 0.9, g.a) * smoothstep(1.5, 0.5, far);
    diffuseColor.rgb = mix(c, vec3(0.8, 0.76, 0.68), clamp(flour, 0.0, 0.86)); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.3 + 0.42 * rub, 0.95, clamp(flour * 1.4, 0.0, 1.0));')
        // The sun only where it comes in; the room's light as it was measured.
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  reflectedLight.directDiffuse *= lit0.a * sunlit; reflectedLight.directSpecular *= lit0.a * sunlit * (1.0 - clamp(flour, 0.0, 1.0)); reflectedLight.indirectDiffuse = lit0.rgb * diffuseColor.rgb * mix(vec3(1.0), vec3(0.8, 0.62, 0.5), low) * mix(vec3(1.0), vec3(1.08, 0.96, 0.78), gold);`)
        .replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
  { vec3 far0 = texture2D(room, roomAt(vAt - eye)).rgb * mix(vec3(1.0), vec3(0.86, 0.66, 0.5), low) * mix(vec3(1.0), vec3(1.05, 0.95, 0.78), gold); float k = max(smoothstep(-3.3, -4.15, vAt.z), max(smoothstep(-2.75, -3.2, vAt.x), smoothstep(4.6, 6.2, vAt.x))); gl_FragColor.rgb = mix(gl_FragColor.rgb, far0, k); }`);
    }; m.customProgramCacheKey = () => 'chauka-stone';
    this.top = new THREE.Mesh(top, m); this.top.userData = { castShadow: false, receiveShadow: true }; root.add(this.top);
    // What stands on it darkens it.
    this.under = sprites(48, softShadow(), { flat: true, order: 1 }); root.add(this.under.mesh);
    // Beams: sheets of light from the window's openings, each a plane through the sun.
    const at = [], uv = [], many = [], index = [], beam = (z, y0, y1, long, much, seed) => { const n = at.length / 3, d = SUN.clone().multiplyScalar(-long), a = [LEFT + 0.05, y0, z], b = [LEFT + 0.05, y1, z]; for (let i = 0; i <= 1; i += 1) for (const [k, p] of [[0, a], [1, b]]) { at.push(p[0] + d.x * i, p[1] + d.y * i, p[2] + d.z * i); uv.push(i, k); many.push(much, seed); } index.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); };
    for (const [z, m] of [[-3.55, 0.5], [-3.2, 0.8], [-2.8, 0.75], [-2.55, 0.5]]) beam(z, 1.25, 5.6, 2.3 - (z + 2.4) * -0.55, m * 0.8, z); for (const [z, m] of [[-0.9, 0.7], [-0.6, 0.9], [-0.3, 1], [0.0, 0.9], [0.32, 0.7]]) beam(z, 1.2, 6.2, 6.2, m, z);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('much', new THREE.Float32BufferAttribute(many, 2)); g.setIndex(index);
    this.beams = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, vertexShader: 'attribute vec2 much; varying vec2 vUv; varying vec2 vMuch; void main() { vUv = uv; vMuch = much; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `precision highp float; varying vec2 vUv; varying vec2 vMuch; uniform float clock; uniform float low; uniform float gold; float h(float n) { return fract(sin(n * 127.1 + vMuch.y * 31.7) * 43758.5453); } float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h(i), h(i + 1.0), f); }
void main() { float v = vUv.y, a = smoothstep(0.0, 0.22, v) * smoothstep(1.0, 0.7, v) * (1.0 - vUv.x) * (1.0 - vUv.x) * smoothstep(0.0, 0.05, vUv.x) * (0.45 + 0.55 * n1(v * 7.0 + 0.06 * clock)) * (0.75 + 0.25 * n1(vUv.x * 5.0 - 0.09 * clock + v * 2.0)) * vMuch.x; vec3 c = mix(vec3(1.0, 0.74, 0.42), vec3(1.0, 0.5, 0.22), low) * a * 0.075 * (1.0 - 0.45 * low + 0.9 * gold); gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.rgb = c * 1.9; }` })); this.beams.renderOrder = 3; this.beams.frustumCulled = false; this.beams.userData = { castShadow: false, receiveShadow: false }; root.add(this.beams);
    // Flour dust in the light, and what a soft landing throws up.
    this.dust = sprites(150, picture(48, (x, y) => { const r = Math.hypot(x, y); return [1, 1, 1, clamp01(1 - r) ** 2.2]; }), { order: 4, glow: 0.8 }); root.add(this.dust.mesh);
  }
  /** `puffs`: [x, z, seconds since, how strong, height, how wide it begins]. `low`: 0 late sun, 1 evening; `gold`: 0 to 1, warmer. */
  show(clock, { puffs = [], low = 0, gold = 0 } = {}) {
    this.u.clock.value = clock; this.u.low.value = low; this.u.gold.value = gold; const d = this.dust; d.begin();
    for (let i = 0; i < 64; i += 1) { const life = 13 + 9 * some(i, 1), t = (clock / life + some(i, 2)) % 1, x = mix(-2.6, 2.4, some(i, 3)) + 0.35 * t + 0.06 * Math.sin(clock * 0.4 + i), y = TOP + 0.15 + 1.7 * some(i, 4) - 0.28 * t + 0.05 * Math.sin(clock * 0.31 + i * 2), z = mix(-3.6, -1.75, some(i, 5)) - 0.2 * t, k = Math.sin(Math.PI * t) * (0.5 + 0.5 * Math.sin(clock * (0.5 + some(i, 6)) + i * 3)) ** 2, s = 0.008 + 0.012 * some(i, 7); d.add(x, y, z, s, s, '#ffdca6', 0.75 * k); }
    for (const [x, z, t, much = 1, y = TOP, wide = 0.16] of puffs) { if (t < 0 || t > 2.2) continue; for (let i = 0; i < 26; i += 1) { const a = (i / 26) * Math.PI * 2 + some(i, 21), go = (0.18 + 0.36 * some(i, 22)) * much * (1 - Math.exp(-t * (2.4 + some(i, 23)))), s = (0.09 + 0.17 * some(i, 24)) * (0.45 + 0.8 * Math.min(1, t * 1.3)) * (0.6 + 0.4 * much), k = (1 - smooth(t / (1.3 + 0.9 * some(i, 25)))) * smooth(t / 0.06); d.add(x + Math.cos(a) * (wide + go), y + 0.03 + (0.05 + 0.16 * some(i, 26)) * much * Math.sin(Math.min(1.6, t * 1.6)) - 0.02 * t, z + Math.sin(a) * (wide * 0.75 + go * 0.75), s, s * 0.75, '#fff0d6', 0.2 * k * much, some(i, 27) * 6); } }
    d.end();
  }
  remove() { this.under.dispose(); this.dust.dispose(); }
}
