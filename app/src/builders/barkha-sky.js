/**
 * All that is far in "Sunny day and rainy day" (barkha.js): the air with the sun, small fair clouds, the great cloud of the
 * rain that comes up over the hills, stands over us and goes again, the hills and the plain, and the rainbow.
 *
 * THE GREAT CLOUD has two parts that belong together. Its underside lies on a plane high over the land (barkha_deck.webp, the
 * numbers in barkha-stuff.js, `coverAt`); at its edge stand its towers (barkha_clouds.webp), as real things out there: as the
 * edge comes nearer they climb and grow, for the one reason that they are nearer. The same edge draws the shadow over the
 * land, and from it hangs the rain: behind it the hills go pale and are gone, one after the other.
 *
 * THE RAINBOW is where physics puts it: a round of 42 degrees about the point over against the sun, red outside.
 *
 * All of it is drawn twice: for the eyes, and into a small flat picture (`mirror`) that the water looks into.
 * Registers nothing.
 */
import { FAR_BACK, FAR_VIEW } from './barkha-path.js';
import { FEET, TAU, U, WEATHER, WEATHERS, bandsOf, dots, mix, picture, quiet, some } from './barkha-stuff.js';

const RAD = Math.PI / 180, R = 90;
/** What part of the round the water's picture holds: degrees to each side, and down and up. */
export const MIRROR = { side: 100, low: -3, high: 70, W: 1024, H: 512 };
export const PLACED = `uniform float flatly;
vec4 placed(vec3 dir) { if (flatly < 0.5) return projectionMatrix * modelViewMatrix * vec4(dir * ${R.toFixed(1)}, 1.0); float az = atan(dir.x, -dir.z), el = atan(dir.y / max(1e-4, length(dir.xz))); return vec4(az / ${(MIRROR.side * RAD).toFixed(5)}, ((el - ${(MIRROR.low * RAD).toFixed(5)}) / ${((MIRROR.high - MIRROR.low) * RAD).toFixed(5)}) * 2.0 - 1.0, 0.0, 1.0); }`;
const END = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0 * (1.0 - flatly);`;
/** The fair clouds: degrees to the side and up, how wide, which of the four, how fast. */
const HEAPS = [[-46, 17, 30, 0, 0.10], [-24, 11, 17, 2, 0.06], [3, 13.5, 20, 1, 0.07], [14, 26, 30, 3, 0.10], [-70, 26, 34, 1, 0.10], [-6, 8.2, 10, 3, 0.03], [68, 15, 26, 2, 0.08], [-33, 7.8, 9, 1, 0.03], [100, 20, 30, 0, 0.09], [150, 17, 28, 3, 0.09], [-120, 20, 32, 2, 0.09], [-165, 14, 24, 1, 0.08]];
/** The towers at the edge of the great cloud: how far behind its edge, how far along it, how wide (metres), which of the two, turned round or not. The furthest first. */
const TOWERS = [[2600, -2500, 2700, 1, 1], [2550, 1300, 3000, 0, 0], [2300, -500, 2700, 0, 1], [2000, 3000, 2700, 1, 0], [1700, -3900, 2300, 0, 0], [1500, 500, 2500, 1, 1], [1350, -1500, 2300, 1, 0], [1150, 1950, 2400, 0, 1], [950, -2900, 1900, 0, 1], [800, -550, 1850, 1, 0], [640, 1000, 1700, 0, 0], [560, 3900, 2100, 1, 1], [470, -1900, 1500, 1, 1], [400, 250, 1450, 0, 1], [320, 2700, 1700, 1, 1], [260, -1050, 1250, 0, 0], [200, 1500, 1150, 1, 0], [140, -2500, 1000, 0, 1]];

export class Sky {
  constructor(parent, eye) {
    this.group = new THREE.Group(); this.group.position.set(...eye); parent.add(this.group); this.meshes = []; this.u = { flatly: { value: 0 }, sunDisc: { value: 1 }, swell: { value: 0 }, heaps: { value: 1 }, dark: { value: 0.6 }, bow: { value: 0 }, bowTo: { value: 1 }, bowGlow: { value: 0 }, tall: { value: 1 }, great: { value: 0 }, veil: { value: 0 } }; for (const k of [...WEATHERS, 'sunHue', 'under']) this.u[k] = U[k];
    const deck = this.deck = picture('barkha_deck.webp', { repeat: true, srgb: false }); U.deck.value = deck; this.dome(); this.land(); this.bow(); this.fair(); this.towers(); this.shower(); this.rays();
    this.mirror = new THREE.WebGLRenderTarget(MIRROR.W, MIRROR.H, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, colorSpace: THREE.LinearSRGBColorSpace }); this.mirror.texture.anisotropy = 4; U.mirror.value = this.mirror.texture;
    this.glass = new THREE.Scene(); this.glass.matrixWorldAutoUpdate = false; for (const m of [...this.meshes].sort((a, b) => a.renderOrder - b.renderOrder)) { const twin = new THREE.Mesh(m.geometry, m.material); twin.frustumCulled = false; twin.renderOrder = m.renderOrder; twin.userData.of = m; this.glass.add(twin); } this.still = new THREE.Camera(); this.turn = 0;
    bandsOf('barkha_shape.webp', 4, [0, 1, 2, 3]).then(({ data, W, H }) => { if (this.gone) return; this.shape = dots(data, W, H); this.landStuff.uniforms.shape.value = this.shape; this.ready = true; }).catch((e) => { console.error('[barkha] the land did not load', e); this.ready = true; });
  }
  put(mesh, order) { quiet(mesh); mesh.frustumCulled = false; mesh.renderOrder = order; this.group.add(mesh); this.meshes.push(mesh); return mesh; }
  /** `soft`: its edges are thin; still it is drawn before all that is near, so it does not count as see-through. */
  paint(vertexShader, fragmentShader, more = {}, soft = true) { const m = new THREE.ShaderMaterial({ uniforms: { ...this.u, ...more }, vertexShader, fragmentShader, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide }); if (soft) { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; } return m; }

  dome() {
    const g = new THREE.SphereGeometry(1, 36, 16), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const j = i % 37, k = Math.floor(i / 37), az = mix(-Math.PI, Math.PI, j / 36), el = mix(-1, 1, 1 - k / 16) * Math.PI * 0.5; p.setXYZ(i, Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); }
    this.put(new THREE.Mesh(g, this.paint(`varying vec3 look; ${PLACED} void main() { look = position; gl_Position = placed(position); }`, `varying vec3 look; uniform float flatly, sunDisc, swell, dark, great; uniform vec3 sunHue, under; ${WEATHER}
void main() { vec3 d = normalize(look), c = airAt(d); float a = acos(clamp(dot(d, sunTo), -1.0, 1.0)), k = a / mix(0.050, 0.108, great), h = length(d.xz);
  // The sun: a white heart, a wide warm glow, rays that go round slowly.
  { vec3 side = normalize(cross(sunTo, vec3(0.0, 1.0, 0.0))), over = cross(side, sunTo); float turn = atan(dot(d, over), dot(d, side)), rays = textureLod(deck, vec2(turn * 0.318309, beat * 0.004), 2.0).a * textureLod(deck, vec2(turn * 0.795775 + 0.3, 0.5 - beat * 0.006), 2.0).a;
    c += mix(vec3(1.0, 0.80, 0.46), vec3(1.0, 0.58, 0.16), great) * sunDisc * (1.9 * exp(-k * mix(0.9, 1.5, great)) + mix(0.42, 0.30, great) * exp(-k * mix(0.26, 0.5, great)) + (0.5 + 1.1 * swell) * smoothstep(0.12, 0.42, rays) * exp(-k * 0.20) * smoothstep(0.9, 2.4, k) * 0.36 * (1.0 - great)) * (1.0 + 0.8 * swell * (1.0 - 0.8 * great)); float disc = 1.0 - smoothstep(mix(0.80, 0.93, great), mix(1.12, 1.03, great), k); c = mix(c, mix(vec3(1.0, 0.90, 0.60) * 7.5, vec3(1.0, 0.80, 0.30) * mix(2.1, 6.0, smoothstep(0.95, 0.35, k)), great), disc * sunDisc); }
  if (d.y > 0.004) { float far = ${FEET.toFixed(1)} / d.y * h; vec2 p = d.xz / h * far; float cov = coverAt(p);
    if (cov > 0.003) { vec4 A = texture2D(deck, p / 5200.0 + drift), B = texture2D(deck, p / 1900.0 + drift * 2.3 + 0.2); float thin = 0.60 * A.r + 0.40 * B.r; vec2 lean = (A.gb - 0.5) * 1.3 + (B.gb - 0.5) * 0.7;
      // Its lumps are lit a little from there where the cloud ends and the sky is bright; near its edge the sun comes through it.
      float lit = 0.5 + 0.9 * dot(lean, front.xy * -sign(front.z + 1200.0)); vec3 u = under * (0.26 + 1.10 * thin * thin + 0.40 * lit) * mix(1.12, 0.94, dark); float thick = smoothstep(0.0, 1.0, cov), s = max(dot(d, sunTo), 0.0); u += sunHue * (1.0 - thick) * (0.10 + 0.42 * pow(s, 5.0)) + sunHue * vec3(0.9, 0.82, 0.66) * 0.10 * pow(s, 14.0) * thin;
      float gone = exp(-far / 26000.0); u = mix(airAt(normalize(vec3(d.x, 0.06, d.z))) * 0.8, u, gone); c = mix(c, u, smoothstep(0.0, 0.75, cov)); } }
  // What hangs from it.
  { vec2 f = d.xz / max(h, 1e-4); float most = d.y > 0.002 ? min(${FEET.toFixed(1)} / d.y * h, 20000.0) : 20000.0, path = rainPath(f, most), az = atan(d.x, -d.z), thread = (0.40 + 0.75 * textureLod(deck, vec2(az * 1.9 + d.y * 0.35 + beat * 0.0022, d.y * 0.6), 1.0).r) * mix(0.30 + 1.75 * smoothstep(0.34, 0.66, textureLod(deck, vec2(az * 0.46 + d.y * 0.10 + beat * 0.0012, 0.37), 2.0).r), 1.12, smoothstep(0.0012, 0.0019, rainFar)); c = mix(c, rainHue, 1.0 - exp(-path * rainFar * thread)); }
  gl_FragColor = vec4(c, 1.0); ${END} }`, {}, false)), -60);
  }

  land() {
    const N = 144, M = 2, p = [], uv = [], index = []; for (let i = 0; i <= N; i += 1) for (let j = 0; j <= M; j += 1) { const a = mix(-180, 180, i / N), b = Math.abs(a) <= 90 ? a : Math.sign(a) * (180 - Math.abs(a)), el = mix(FAR_VIEW.low, FAR_VIEW.high, j / M) * RAD; p.push(Math.sin(a * RAD) * Math.cos(el), Math.sin(el), -Math.cos(a * RAD) * Math.cos(el)); uv.push((b + 90) / 180, j / M); if (i < N && j < M) { const o = i * (M + 1) + j; index.push(o, o + M + 1, o + 1, o + 1, o + M + 1, o + M + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); this.paper = picture('barkha_land.webp');
    this.landStuff = this.paint(`varying vec3 look; varying vec2 at; ${PLACED} void main() { look = position; at = uv; gl_Position = placed(position); }`, `varying vec3 look; varying vec2 at; uniform float flatly; uniform sampler2D paper, shape; uniform vec3 sunHue, lightTo; ${WEATHER}
void main() { vec4 own = texture2D(paper, at); if (own.a < 0.01) discard; vec4 A = texture2D(shape, at); vec3 d = normalize(look); vec2 f = normalize(d.xz); /* at the edge of a tree the nearer of two counts */ vec2 px = vec2(1.1 / 3072.0, 0.0); float F = min(A.a, min(texture2D(shape, at + px).a, texture2D(shape, at - px).a)), far = ${FAR_BACK};
  vec3 side = vec3(-f.y, 0.0, f.x), hither = vec3(-f.x, 0.0, -f.y), n = vec3(A.rg * 2.0 - 1.0, 0.0); if (abs(atan(d.x, -d.z)) > 1.5708) n.x = -n.x; n.z = sqrt(max(0.0, 1.0 - dot(n.xy, n.xy))); n = normalize(n); vec3 l = vec3(dot(lightTo, side), lightTo.y, dot(lightTo, hither));
  float seen = sunAt(f * (868.0 + far)), sun = max(0.0, dot(n, l)) + 0.10 * max(0.0, -l.z) * A.b; vec3 c = own.rgb * (sunHue * 0.62 * sun * seen + skyHue * A.b * (0.62 + 0.38 * n.y) * 0.92);
  vec3 clear = exp(-far / haze * vec3(0.75, 1.0, 1.4)); c = c * clear + airAt(normalize(vec3(d.x, max(d.y, 0.0) * 0.5 + 0.03, d.z))) * 0.94 * (1.0 - clear);
  float az = atan(d.x, -d.z), thread = (0.40 + 0.75 * textureLod(deck, vec2(az * 1.9 + d.y * 0.35 + beat * 0.0022, d.y * 0.6), 1.0).r) * mix(0.30 + 1.75 * smoothstep(0.34, 0.66, textureLod(deck, vec2(az * 0.46 + d.y * 0.10 + beat * 0.0012, 0.37), 2.0).r), 1.12, smoothstep(0.0012, 0.0019, rainFar)); c = mix(c, rainHue, 1.0 - exp(-rainPath(f, far) * rainFar * thread));
  gl_FragColor = vec4(c, own.a); ${END} }`, { paper: { value: this.paper }, shape: { value: null }, sunHue: U.sunHue, lightTo: U.lightTo }); this.put(new THREE.Mesh(g, this.landStuff), -56);
  }

  /** The bow. Its middle is over against the sun, under the land; so only its upper part is seen, wide and calm. */
  bow() {
    const N = 96, at = [], index = []; for (let i = 0; i <= N; i += 1) for (const r of [37, 54.5]) at.push(i / N, r, 0); for (let i = 0; i < N; i += 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index);
    this.bowMesh = this.put(new THREE.Mesh(g, this.paint(`varying vec2 at; varying vec3 look; uniform vec3 sunTo; ${PLACED} void main() { vec3 m = -sunTo, s = normalize(cross(m, vec3(0.0, 1.0, 0.0))), o = cross(s, m); float a = (0.5 - position.x) * 3.6, r = position.y * ${RAD.toFixed(7)}; at = position.xy; look = normalize(m * cos(r) + (s * -sin(a) + o * cos(a)) * sin(r)); gl_Position = placed(look); }`, `varying vec2 at; varying vec3 look; uniform float flatly, bow, bowTo, bowGlow; ${WEATHER}
vec3 hue(float k) { vec3 c = mix(vec3(0.50, 0.10, 0.86), vec3(0.20, 0.22, 1.0), smoothstep(0.0, 0.18, k)); c = mix(c, vec3(0.02, 0.50, 1.0), smoothstep(0.16, 0.34, k)); c = mix(c, vec3(0.04, 0.80, 0.22), smoothstep(0.32, 0.50, k)); c = mix(c, vec3(1.0, 0.86, 0.04), smoothstep(0.50, 0.67, k)); c = mix(c, vec3(1.0, 0.36, 0.01), smoothstep(0.67, 0.82, k)); return mix(c, vec3(0.98, 0.03, 0.03), smoothstep(0.82, 0.97, k)); }
void main() { float r = at.y, drawn = smoothstep(at.x - 0.05, at.x + 0.05, bowTo * 1.1 - 0.05), k = (r - 39.4) / 3.3, first = smoothstep(-0.38, 0.26, k) * smoothstep(1.34, 0.86, k), k2 = (53.6 - r) / 3.8, second = smoothstep(-0.25, 0.35, k2) * smoothstep(1.25, 0.7, k2) * 0.10;
  float mist = 0.72 + 0.5 * textureLod(deck, look.xz * 0.35 + beat * 0.0006, 2.0).r, high = 0.25 * smoothstep(-0.01, 0.03, look.y) + 0.75 * smoothstep(0.02, 0.15, look.y), much = bow * drawn * mist * high * (1.0 + 0.6 * bowGlow); vec3 c = hue(clamp(k, 0.0, 1.0)) * first + hue(clamp(k2, 0.0, 1.0)) * second; /* within the bow the rain is a little brighter */ float inside = smoothstep(39.9, 38.9, r) * smoothstep(37.0, 38.9, r) * 0.018;
  float a = clamp(first * 0.40 + second * 0.30, 0.0, 1.0) * much; /* mixed as the eye sees it, already in the numbers of the screen: soft, light, never neon */ vec3 tint = mix(vec3(0.86), sqrt(c / max(first + second, 0.001)), 0.70); gl_FragColor = vec4((tint * a + inside * much) * 1.0, a * 0.80); }`)), -55); const m = this.bowMesh.material; m.blendSrc = THREE.OneFactor; m.toneMapped = false;
  }

  /** A shower far off on the right while the sun shines here: a grey cloud, and under it a veil of rain with light in it, before the hills. */
  shower() {
    const p = [], index = [], N = 24, M = 8; for (let i = 0; i <= N; i += 1) for (let j = 0; j <= M; j += 1) { const a = mix(10, 66, i / N) * RAD, e = mix(-0.6, 25, j / M) * RAD; p.push(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); if (i < N && j < M) { const o = i * (M + 1) + j; index.push(o, o + M + 1, o + 1, o + 1, o + M + 1, o + M + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index);
    this.showerMesh = this.put(new THREE.Mesh(g, this.paint(`varying vec3 look; ${PLACED} void main() { look = position; gl_Position = placed(position); }`, `varying vec3 look; uniform float flatly, veil; ${WEATHER}
void main() { vec3 d = normalize(look); float az = atan(d.x, -d.z), up = d.y, lean = az - 0.34 * up; vec4 A = textureLod(deck, vec2(az * 0.60 + beat * 0.0006, up * 1.5 + 0.13), 0.0), B = textureLod(deck, vec2(az * 1.7 - beat * 0.0005, up * 3.6), 0.0); float lump = 0.55 * A.r + 0.45 * B.r;
  /* the cloud */ float mid = (az - 0.66) / 0.34, body = (1.0 - smoothstep(0.62, 1.0, sqrt(mid * mid + pow((up - 0.235) / 0.105, 2.0)) + 0.75 * (0.5 - lump))); vec3 cloud = mix(vec3(0.27, 0.32, 0.41), vec3(0.60, 0.65, 0.72), smoothstep(0.35, 0.72, lump) * smoothstep(0.14, 0.32, up));
  /* the rain under it */ float wide = smoothstep(0.34, 0.50, lean) * smoothstep(0.98, 0.80, lean), high = smoothstep(0.23, 0.16, up), fine = textureLod(deck, vec2(lean * 2.6 + beat * 0.0018, up * 0.30), 0.0).r, folds = textureLod(deck, vec2(lean * 0.62 + 0.2 + beat * 0.0008, 0.61), 2.0).r, rainy = wide * high * clamp(0.86 + 1.2 * (folds - 0.42) + 1.1 * (fine - 0.5), 0.0, 1.0) * smoothstep(-0.012, 0.012, up); vec3 fall = mix(vec3(0.30, 0.35, 0.42), vec3(0.17, 0.21, 0.28), smoothstep(0.0, 0.17, up)) * (0.60 + 0.8 * fine) + vec3(0.34, 0.27, 0.15) * exp(-pow((lean - 0.56 - 0.02 * fine) / 0.045, 2.0)) * smoothstep(0.20, 0.05, up);
  float a = 1.0 - (1.0 - body * 0.96) * (1.0 - rainy * 0.94); vec3 c = mix(fall, cloud, clamp(body * 1.3, 0.0, 1.0)); gl_FragColor = vec4(c, a * veil); ${END} }`)), -54.5);
  }
  /** The rays of the great sun: they stand before the leaves of the banana plant, and behind the children. */
  rays() {
    const g = new THREE.PlaneGeometry(1, 1), m = this.raysStuff = new THREE.ShaderMaterial({ uniforms: { ...this.u }, transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, vertexShader: 'varying vec2 at; uniform vec3 sunTo; void main() { at = position.xy * 2.0; vec3 s = normalize(cross(sunTo, vec3(0.0, 1.0, 0.0))), o = cross(s, sunTo); vec4 w = modelMatrix * vec4(sunTo * 4.6 + (s * position.x + o * position.y) * 9.0, 1.0); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec2 at; uniform float great, swell, sunDisc; ${WEATHER} void main() { float r = length(at), a = atan(at.y, at.x) / 6.2831853 + 0.5; float n = 0.0; for (int i = 0; i < 2; i++) { float b = a + float(i) * 0.5; vec2 c = vec2(cos(b * 6.2831853), sin(b * 6.2831853)) * (i == 0 ? 0.21 : 0.33); n += textureLod(deck, c + (i == 0 ? 0.5 : 0.15) + beat * vec2(0.0016, -0.0011) * (i == 0 ? 1.0 : -1.4), 1.0).r; } float beam = smoothstep(0.92, 1.28, n), k = great * sunDisc * (0.75 + 0.45 * swell); float glow = 0.26 * exp(-r * 10.0) + 0.07 * exp(-r * 3.0), v = (glow + beam * 0.62 * exp(-r * 3.0) * smoothstep(0.03, 0.12, r)) * smoothstep(1.0, 0.55, r) * k; vec3 c = vec3(1.0, 0.70, 0.26) * v; gl_FragColor = vec4(c + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0 * step(0.004, v), 1.0); }` }); m.toneMapped = false;
    const mesh = this.raysMesh = quiet(new THREE.Mesh(g, m)); mesh.frustumCulled = false; mesh.renderOrder = 6; this.group.add(mesh);
  }
  cards(list, spot) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('spot', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(spot)), 4)); g.setAttribute('kind', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((q, i) => [q[3], q[4], some(i, 31), some(i, 32)])), 4)); g.instanceCount = list.length; return g; }
  /** Light through a cloud, by what each of its six sides lets through (tools/build/barkha-clouds.js). */
  through() { return `uniform sampler2D cloudA, cloudB; uniform vec3 sunHue; varying vec2 cell; varying vec3 look, side, hither; varying float much;
vec3 lightIn(vec3 L, vec3 a, vec3 b) { vec3 l = vec3(dot(L, normalize(side)), L.y, dot(L, normalize(hither))), p = max(l, 0.0), n = max(-l, 0.0); p *= p; n *= n; return vec3(a.r * p.x + a.g * n.x + a.b * p.y + b.r * n.y + b.g * p.z + b.b * n.z); }`; }
  fair() {
    this.maps = { cloudA: { value: picture('barkha_clouds.webp', { srgb: false }) }, cloudB: { value: picture('barkha_cloudlight.webp', { srgb: false }) } };
    this.put(new THREE.Mesh(this.cards(HEAPS, ([a, e, w]) => [a * RAD, e * RAD, w * RAD, 0]), this.paint(`attribute vec4 spot, kind; varying vec2 cell; varying vec3 look, side, hither; varying float much; uniform float beat, heaps; ${PLACED}
void main() { float az0 = spot.x + kind.y * ${RAD.toFixed(6)} * beat, flip = kind.z > 0.5 ? -1.0 : 1.0; much = smoothstep(kind.w * 0.5, kind.w * 0.5 + 0.45, heaps); vec2 p = vec2(position.x, position.y * 0.5 - 0.06) * spot.z * (0.8 + 0.2 * much); float az = az0; vec3 mid = vec3(sin(az) * cos(spot.y), sin(spot.y), -cos(az) * cos(spot.y)); look = normalize(mid + vec3(cos(az), 0.0, sin(az)) * p.x * flip + vec3(0.0, 1.0, 0.0) * p.y / cos(spot.y)); side = vec3(cos(az), 0.0, sin(az)) * flip; hither = vec3(-sin(az), 0.0, cos(az)); cell = vec2((kind.x + position.x + 0.5) * 0.25, 1.0 - (1.0 - position.y) * 0.2); gl_Position = much < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : placed(look); }`, `uniform float flatly, swell; ${WEATHER} ${this.through()}
void main() { vec4 a = texture2D(cloudA, cell); vec3 b = texture2D(cloudB, cell).rgb; if (a.a < 0.004) discard; vec3 d = normalize(look), air = airAt(d); float near = pow(max(dot(d, sunTo), 0.0), 9.0), open = 0.46 * a.b + 0.3 * b.g + 0.24 * b.r; vec3 c = sunHue * 0.62 * lightIn(sunTo, a.rgb, b) * (1.0 + 1.1 * near) * (1.0 + 0.3 * swell) + skyHue * (0.26 + 0.62 * open); c = mix(air, c, 0.30 + 0.70 * exp(-0.05 / max(0.02, d.y))); gl_FragColor = vec4(c, a.a * much); ${END} }`, this.maps)), -58);
  }
  towers() {
    this.put(new THREE.Mesh(this.cards(TOWERS, (q) => [q[0], q[1], q[2], 0]), this.paint(`attribute vec4 spot, kind; varying vec2 cell; varying vec3 look, side, hither; varying float much, foot; uniform float tall; uniform vec4 front; ${PLACED}
void main() { vec2 along = vec2(-front.y, front.x), at = front.xy * max(front.z + spot.x, 300.0) + along * spot.y; float far = length(at), flip = kind.y > 0.5 ? -1.0 : 1.0, off = front.z + spot.x; vec2 f = at / far, right = vec2(-f.y, f.x); much = smoothstep(500.0, 1700.0, off); float w = spot.z * tall; vec3 p = vec3(at.x + right.x * position.x * flip * w, ${(FEET * 0.93).toFixed(1)} + (position.y - 0.045) * w, at.y + right.y * position.x * flip * w); look = p; side = vec3(right.x, 0.0, right.y) * flip; hither = vec3(-f.x, 0.0, -f.y);
  cell = vec2((kind.x + position.x + 0.5) * 0.5, (position.y) * 0.8); gl_Position = much < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : placed(normalize(p)); }`, `uniform float flatly, dark; uniform vec3 under; ${WEATHER} ${this.through()}
void main() { vec4 a = texture2D(cloudA, cell); vec3 b = texture2D(cloudB, cell).rgb; if (a.a < 0.004) discard; vec3 d = normalize(look); float h = length(d.xz); vec2 f = d.xz / h; float k = dot(f, front.xy), brink = k > 0.02 ? ${FEET.toFixed(1)} * k / max(front.z, 200.0) : 0.0, e = d.y / h; float free = smoothstep(brink * 0.97, brink * 1.05 + 0.004, e); if (free < 0.01) discard;
  float open = 0.46 * a.b + 0.3 * b.g + 0.24 * b.r, near = pow(max(dot(d, sunTo), 0.0), 6.0); float low = smoothstep(brink + 0.40, brink, e); vec3 c = sunHue * 0.60 * lightIn(normalize(sunTo + vec3(0.0, 0.25, 0.0)), a.rgb, b) * (1.0 + 1.3 * near) * mix(1.0, 0.45, low * dark) + mix(skyHue * 0.9, under, 0.55 + 0.45 * low * dark) * (0.24 + 0.66 * open);
  float far = ${FEET.toFixed(1)} / max(e, 0.03); c = mix(airAt(normalize(vec3(d.x, 0.12, d.z))), c, exp(-far / (haze * 3.2))); gl_FragColor = vec4(c, a.a * much * free); ${END} }`, this.maps)), -57);
  }

  /** `M`: the weather; `o`: how much the light swells, how far the bow is drawn, how it glows under a finger. */
  show(M, { swell = 0, bowTo = 1, bowGlow = 0, great = 0, veil = 0 } = {}) { const { u } = this; u.great.value = great; u.veil.value = veil; this.showerMesh.visible = veil > 0.01; this.raysMesh.visible = great > 0.01; u.swell.value = swell; u.heaps.value = M.heaps; u.dark.value = M.dark; u.bow.value = M.bow; u.bowTo.value = bowTo; u.bowGlow.value = bowGlow; u.tall.value = mix(0.74, 1.0, Math.min(1, M.at)); u.sunDisc.value = M.seen; this.bowMesh.visible = M.bow > 0.01; }
  draw(renderer, all = false) {
    this.turn += 1; if (!this.ready || (!all && this.drawn && this.turn % 2)) return; const was = { target: renderer.getRenderTarget(), xr: renderer.xr.enabled, shadow: renderer.shadowMap.autoUpdate }; for (const m of this.glass.children) m.visible = m.userData.of.visible;
    this.u.flatly.value = 1; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(this.mirror); renderer.render(this.glass, this.still); renderer.setRenderTarget(was.target); renderer.xr.enabled = was.xr; renderer.shadowMap.autoUpdate = was.shadow; this.u.flatly.value = 0; this.drawn = true;
  }
  remove() { this.gone = true; for (const m of this.meshes) { m.geometry.dispose(); m.material.dispose(); } this.raysMesh.geometry.dispose(); this.raysStuff.dispose(); this.shape?.dispose(); this.mirror.dispose(); this.group.removeFromParent(); }
}
void TAU;
