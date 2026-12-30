/**
 * The night over the roof (Twinkle Twinkle): the real sky with the Milky Way,
 * a few near stars that twinkle, the moon, and the Earth that rises.
 *
 * All of it is photographs (app/assets/planets). As they are they are nearly
 * black, so they are graded here: the photo is read twice, once soft (the
 * light of the Milky Way, without its grain) and once sharp (only what stands
 * out of the soft one: its stars), and both lie on a deep blue that grows
 * paler and warmer towards the village.
 *
 * The moon is a real phase: a ball lit from one side, its dark side melting into
 * the sky. A flat screen draws a ball away from its middle as an egg, so there
 * (never in a headset) it is drawn that much slimmer (`rounded`). The Earth turns India to the child, in the light; its clouds turn a
 * little faster, its night side is dark, and there is a thin blue air round it.
 *
 * Every soft picture is numbers (finish-kit.js); nothing comes from a canvas.
 */
import { picture, softDot, sprites } from './finish-kit.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** A star as an eye sees it: a point, its glow, and the faintest rays. */
const realStar = () => picture(128, (x, y) => { const r = Math.hypot(x, y), rays = Math.exp(-Math.abs(x * y) * 260) * Math.exp(-r * 5.5); return [1, 1, 1, clamp01(1.2 * Math.exp(-r * r * 170) + 0.34 * Math.exp(-r * 6.5) + 0.4 * rays) * (1 - smooth((r - 0.7) / 0.28))]; });
const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
const still = (mesh, order) => { mesh.renderOrder = order; mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; return mesh; };

const loader = new THREE.TextureLoader();
function photo(name) {
  const map = loader.load(`assets/planets/${name}.webp`);
  map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.anisotropy = 8;
  return map;
}

/** What part of the photo is straight ahead (0 to 1 across it): the bright arm of the Milky Way stands a little to the right. */
const AHEAD = 0.645;
const LOOK = 'varying vec3 vAt;\nvoid main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

function dome() {
  const uniforms = { map: { value: photo('milkyway') }, late: { value: 0 } };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(76, 24, 14), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false, vertexShader: LOOK,
    fragmentShader: `precision highp float; varying vec3 vAt; uniform sampler2D map; uniform float late;
void main() {
  vec3 d = normalize(vAt); float up = max(d.y, 0.0);
  vec2 at = vec2(atan(d.x, -d.z) / ${TAU.toFixed(6)} + ${AHEAD}, asin(clamp(d.y, -1.0, 1.0)) / 3.14159265 + 0.5);
  vec3 wide = textureLod(map, at, 3.0).rgb * 0.6 + textureLod(map, at, 2.0).rgb * 0.4, fine = textureLod(map, at, 0.0).rgb;
  // The deep blue of a clear night, a little lighter low down.
  vec3 sky = mix(vec3(0.011, 0.021, 0.115), vec3(0.0035, 0.0065, 0.05), smoothstep(0.0, 0.85, up));
  sky = mix(sky, vec3(0.04, 0.056, 0.185), pow(1.0 - up, 6.0));
  sky += vec3(0.17, 0.08, 0.035) * pow(1.0 - up, 13.0) * (0.75 + 0.25 * d.x);
  // The Milky Way: its own light and dark, its gold turned most of the way to blue and rose.
  float l = dot(wide, vec3(0.3, 0.5, 0.2)), low = smoothstep(0.02, 0.34, up);
  vec3 tint = mix(vec3(0.5, 0.7, 1.4), vec3(1.2, 0.95, 0.86), smoothstep(0.02, 0.2, l));
  vec3 way = mix(tint * l, wide, 0.3);
  sky += way * 2.3 / (1.0 + 3.2 * l) * low * mix(1.0, 0.75, late);
  // The stars of the photo: what is brighter than all round it.
  vec3 star = max(vec3(0.0), fine - wide * 1.35 - 0.006); sky += min(star * 5.0, vec3(0.9)) * low;
  // A hair of unevenness, or so soft a sky would show steps.
  sky += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 420.0;
  gl_FragColor = vec4(max(sky, vec3(0.0)), 1.0);
  #include <colorspace_fragment>
}`,
  }));
  mesh.position.y = 1.25;
  return { mesh: still(mesh, -20), uniforms };
}

/** A ball that wears a photo, lit from one side. */
function moonBall(size) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 36, 16), new THREE.ShaderMaterial({
    uniforms: { map: { value: photo('moon') }, sun: { value: new THREE.Vector3(7.2 - 1.6, -6.5 + 0.6, 12).normalize() } }, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; varying vec3 vN;\nvoid main() { vUv = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; varying vec3 vN; uniform sampler2D map; uniform vec3 sun;
void main() {
  vec3 c = texture2D(map, vUv + vec2(0.0, 0.0)).rgb; float lit = smoothstep(-0.12, 0.3, dot(normalize(vN), sun));
  c = pow(c, vec3(1.25)) * vec3(1.95, 1.85, 1.62) + 0.06;
  // The part without light is not there for the eye: the sky goes on, a trace paler (light from the Earth).
  gl_FragColor = vec4(mix(vec3(0.05, 0.065, 0.17), min(c, vec3(1.0)), smoothstep(0.0, 0.25, lit)), max(lit, 0.12));
  #include <colorspace_fragment>
}`,
  }));
  return still(mesh, -17);
}

/** How the light comes to the Earth: from the upper left, a good part from the child's side, so India is in the day. */
const DAY = new THREE.Vector3(-0.84, 0.42, 0.34).normalize();
function earthBall() {
  const root = new THREE.Group(), tip = new THREE.Group();
  const uniforms = { map: { value: photo('earth') }, clouds: { value: photo('earth-clouds') }, sun: { value: DAY }, blown: { value: 0 }, eye: { value: new THREE.Vector3() }, warm: { value: 0 } };
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 56, 36), new THREE.ShaderMaterial({
    uniforms, fog: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vP;\nvoid main() { vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `precision highp float; varying vec2 vUv; varying vec3 vN; varying vec3 vP; uniform sampler2D map; uniform sampler2D clouds; uniform vec3 sun; uniform float blown; uniform float warm;
void main() {
  vec3 n = normalize(vN), e = normalize(cameraPosition - vP); float s = dot(n, sun), face = max(dot(n, e), 0.0);
  vec3 c = texture2D(map, vUv).rgb; float sea = smoothstep(0.02, 0.09, c.b - max(c.r, c.g * 0.9));
  // The land's own colours a little stronger, the sea a clear blue.
  float grey = dot(c, vec3(0.3, 0.55, 0.15)); c = max(vec3(0.0), mix(vec3(grey), c, 1.35)) * 1.75; c = mix(c, c * vec3(0.5, 0.85, 0.85) + vec3(0.0, 0.014, 0.03), sea);
  vec2 q = vec2(vUv.x - blown, vUv.y); float cloud = texture2D(clouds, q).r, shade = texture2D(clouds, q + vec2(0.006, -0.006)).r;
  c *= 1.0 - 0.45 * smoothstep(0.25, 0.9, shade);
  c = mix(c, vec3(0.93, 0.95, 1.0), smoothstep(0.1, 0.75, cloud) * 0.9);
  float day = smoothstep(-0.14, 0.5, s);
  vec3 h = normalize(sun + e); c += vec3(1.0, 0.92, 0.75) * 0.22 * pow(max(dot(n, h), 0.0), 40.0) * sea * (1.0 - cloud);
  vec3 night = c * vec3(0.03, 0.045, 0.12) + vec3(0.004, 0.007, 0.03);
  c = mix(night, c * mix(vec3(1.0, 0.72, 0.5), vec3(1.0), smoothstep(0.0, 0.5, s)), day);
  // The air: thin and blue, thicker to the edge.
  float rim = pow(1.0 - face, 3.2); c = mix(c, vec3(0.32, 0.6, 1.0), 0.72 * rim * smoothstep(-0.25, 0.5, s));
  c += vec3(1.0, 0.62, 0.22) * warm * pow(max(n.y, 0.0), 2.0) * 0.22;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  }));
  tip.add(ball); root.add(tip);
  // The thin air outside the ball, brighter on the day side: a flat ring behind it.
  const air = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv;
void main() { float r = length(vUv) * 1.3, out1 = max(r - 0.985, 0.0), a = exp(-out1 * 24.0) * 0.8 + exp(-out1 * 7.0) * 0.22; a *= (1.0 - smoothstep(1.03, 1.27, r)) * smoothstep(-0.95, 0.75, dot(normalize(vUv + 1e-4), normalize(vec2(-0.62, 0.42))));
  gl_FragColor = vec4(vec3(0.22, 0.5, 1.0) * a, 1.0);
  #include <colorspace_fragment>
}`,
  }));
  still(ball, -12); still(air, -13); root.add(air);
  root.visible = false;
  return { root, tip, ball, air, uniforms };
}
/** How far the ball is turned so that India (77 degrees east, 21 north) looks at the child. */
const INDIA = Math.PI / 2 - TAU * 0.715, NORTH = 0.3;

/** Where the moon stands. */
/** For the cards of the game (chhatraat-khel.js): the same moon, Earth and stars. */
export { earthBall, INDIA, moonBall, NORTH, realStar };
export const MOON = new THREE.Vector3(-7.5, 8.5, -12);
const AHEAD_OF = new THREE.Vector3(), TO = new THREE.Vector3(), SIDE = new THREE.Vector3(), SPIN = new THREE.Matrix4(), SLIM = new THREE.Matrix4();
/** Draw a ball round on a flat screen: slimmer along the line from the middle of the picture, by as much as the picture stretches it. */
function rounded(ball, camera, flat) {
  ball.matrixAutoUpdate = false; SPIN.makeRotationFromEuler(ball.rotation); SLIM.identity();
  if (flat && camera) {
    camera.getWorldDirection(AHEAD_OF); camera.getWorldPosition(SIDE); TO.copy(ball.position).sub(SIDE).normalize(); const c = Math.max(0.4, TO.dot(AHEAD_OF)); SIDE.copy(AHEAD_OF).addScaledVector(TO, -c);
    if (SIDE.lengthSq() > 1e-6) { SIDE.normalize(); const k = c - 1, { x, y, z } = SIDE; SLIM.set(1 + k * x * x, k * x * y, k * x * z, 0, k * x * y, 1 + k * y * y, k * y * z, 0, k * x * z, k * y * z, 1 + k * z * z, 0, 0, 0, 0, 1); }
  }
  ball.matrix.copy(SLIM).multiply(SPIN).setPosition(ball.position);
}

export class NightSky {
  constructor(root) {
    this.dome = dome(); this.moon = moonBall(0.78); this.moon.position.copy(MOON); this.moon.rotation.set(0.1, -Math.PI / 2 - 0.35, 0.2);
    this.earth = earthBall();
    this.glow = sprites(4, picture(256, (x, y) => { const r = Math.hypot(x, y); return [1, 1, 1, clamp01(0.5 * Math.exp(-r * r * 26) + 0.42 * Math.exp(-r * 3.4)) * (1 - smooth((r - 0.55) / 0.43))]; }), { order: -18, glow: 1 });
    this.near = sprites(60, realStar(), { order: -16, glow: 1 });
    this.dots = sprites(130, softDot(), { order: -19, glow: 1 });
    root.add(this.dome.mesh, this.glow.mesh, this.moon, this.near.mesh, this.dots.mesh, this.earth.root); this.root = root;
  }

  /**
   * `clock` the lesson's seconds; `answer` how strongly the small stars answer the big one (0 to 1);
   * `earth`: null, or { x, y, z, size, spin, warm }.
   */
  show(clock, { answer = 0, earth = null, late = 0, camera = null, flat = false } = {}) {
    rounded(this.moon, camera, flat);
    this.dome.uniforms.late.value = late;
    this.glow.begin(); this.glow.add(MOON.x - 0.12, MOON.y + 0.04, MOON.z - 0.1, 7.6, 7.6, '#a9bcff', 0.42); this.glow.end();
    // Near stars: they breathe in size and in tint, each in its own time; none goes out.
    this.near.begin(); this.dots.begin();
    for (let i = 0; i < 40; i += 1) {
      const across = (some(i, 1) - 0.5) * 2.5, high = 0.16 + 0.95 * some(i, 2) ** 0.9, r = 60, own = 0.5 + 0.5 * Math.sin(clock * (0.5 + 0.7 * some(i, 3)) + i * 1.9), k = 0.78 + 0.22 * own + answer * 0.65 * Math.max(0, Math.sin(clock * 4.2 + i * 2.1));
      const size = (1.5 + 2.6 * some(i, 4) ** 3) * k; this.near.add(Math.sin(across) * Math.cos(high) * r, 1.25 + Math.sin(high) * r, -Math.cos(across) * Math.cos(high) * r, size, size, own > 0.5 ? ['#fff4dc', '#dfe8ff', '#ffe6c0'][i % 3] : ['#ffe9c4', '#c8d8ff', '#ffd9b0'][i % 3], Math.min(1, 0.55 + 0.4 * own + answer * 0.3));
    }
    for (let i = 0; i < 130; i += 1) { const across = (some(i, 6) - 0.5) * 3.0, high = 0.1 + 1.1 * some(i, 7), r = 62, size = 0.2 + 0.3 * some(i, 8); this.dots.add(Math.sin(across) * Math.cos(high) * r, 1.25 + Math.sin(high) * r, -Math.cos(across) * Math.cos(high) * r, size, size, '#e6ecff', 0.35 + 0.4 * some(i, 9)); }
    this.near.end(); this.dots.end();
    const e = this.earth; e.root.visible = Boolean(earth);
    if (earth) {
      e.root.position.set(earth.x, earth.y, earth.z); e.root.scale.setScalar(earth.size);
      e.root.rotation.y = Math.atan2(-earth.x, 0.2 - earth.z); e.root.rotation.x = 0; e.tip.rotation.x = NORTH; e.ball.rotation.y = INDIA + (earth.spin ?? 0);
      e.air.position.z = -0.12; e.uniforms.blown.value = clock * 0.0016; e.uniforms.warm.value = earth.warm ?? 0;
    }
  }

  remove() {
    for (const many of [this.glow, this.near, this.dots]) { many.mesh.removeFromParent(); many.dispose(); }
    this.dome.uniforms.map.value.dispose(); this.moon.material.uniforms.map.value.dispose(); this.earth.uniforms.map.value.dispose(); this.earth.uniforms.clouds.value.dispose();
  }
}
