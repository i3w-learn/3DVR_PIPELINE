/**
 * The three round ones of "Sun, moon and earth" (antriksh.js): the Sun, the Earth and the Moon.
 *
 * Light is not painted on. Each of the Earth and the Moon is given one thing only: the way from itself to the Sun (`sunAt` less its own place, worked out in
 * every picture by `antriksh.js` from where they really stand). Day and night, the shape of the lit Moon, the glint on the sea and the towns that light up all
 * follow from it, so they are right wherever anything stands and however it is turned.
 *
 * All three glow by numbers for each point of the ray from the eye (how near it passes by the middle), so a rim or a halo is right for each eye and from
 * every side. Pictures: tools/build/antriksh-pictures.js. Registers nothing.
 */
import { clamp01, picture, quiet, smooth, some } from './antriksh-stuff.js';

const OUT = '\n#include <colorspace_fragment>\ngl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 200.0;\n}';
/** Bright things grow softly full, and never burnt. */
const FULL = 'vec3 full(vec3 c) { return 1.0 - exp(-c * 1.35); }';
/**
 * A flat screen with a wide view pulls a ball near its edge into an egg. `seen` puts each point where it would be if the eye looked straight at the middle of the
 * ball, and moves that round picture to the ball's place: so it is a circle everywhere. In a headset (`even` 0) nothing is changed: there the lens does this.
 */
export const EVEN = { value: 1 };
export const SEEN = `uniform vec3 mid; uniform float even; vec4 seen(vec3 w) { vec4 v = viewMatrix * vec4(w, 1.0), g = projectionMatrix * v; if (even < 0.5) return g; vec3 c = (viewMatrix * vec4(mid, 1.0)).xyz, d = normalize(c); float s = -d.z; if (s < 0.3) return g; vec3 a = cross(d, vec3(0.0, 0.0, -1.0)); float n = dot(a, v.xyz) / (1.0 + s); vec3 t = v.xyz * s + cross(a, v.xyz) + a * n; vec4 q = projectionMatrix * vec4(t, 1.0), m = projectionMatrix * vec4(c, 1.0); return vec4((q.xy / q.w / s + m.xy / m.w) * g.w, g.zw); }`;
const BALL = `varying vec3 vN; varying vec3 vP; varying vec2 vU; ${SEEN} void main() { vN = normalize(position); vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = seen(vP); }`;
/** Where the ray from the eye passes the middle most closely: `b` in radii, `q` the way there from the middle. */
/** A halo is seen against the sky; where the ray ends on the light wall of the terrace it would only bleach it. */
const SKYWARD = 'float over = cameraPosition.y + ray.y * (2.66 + cameraPosition.z) / max(0.05, -ray.z); a *= smoothstep(0.42, 0.7, over);';
const NEAREST = 'vec3 ray = normalize(vP - cameraPosition), to = mid - cameraPosition; vec3 q = ray * dot(to, ray) - to; float b = length(q) / size; q = normalize(q);';

const shell = (rows, cols) => new THREE.SphereGeometry(1, cols, rows);

export class Gole {
  constructor(root) {
    this.root = root; this.maps = Object.fromEntries(['day', 'clouds', 'lights', 'moon', 'moonlean', 'fire'].map((n) => [n, picture(`antriksh_${n}.webp`, { raw: ['clouds', 'lights', 'moonlean', 'fire'].includes(n), repeat: n === 'fire' })])); for (const n of ['day', 'clouds', 'lights', 'moon', 'moonlean']) this.maps[n].wrapS = THREE.RepeatWrapping; for (const n of ['day', 'moon', 'moonlean']) this.maps[n].anisotropy = 16;
    this.earth = this.#earth(); this.moon = this.#moon(); this.sun = this.#sun();
  }
  get done() { return Object.values(this.maps).every((m) => m.userData.ready); }

  #earth() {
    const M = this.maps, u = this.eu = { day: { value: M.day }, clouds: { value: M.clouds }, lights: { value: M.lights }, sunAt: { value: new THREE.Vector3(-3, 0, 0) }, mid: { value: new THREE.Vector3() }, even: EVEN, size: { value: 1 }, drift: { value: 0 }, home: { value: 0 }, spark: { value: 0 }, towns: { value: 1 }, turn: { value: new THREE.Matrix3() }, k: { value: 1 }, cover: { value: 1 }, beat: { value: 0 } };
    const g = new THREE.Group(), ball = quiet(new THREE.Mesh(shell(44, 72), new THREE.ShaderMaterial({ uniforms: u, vertexShader: BALL, transparent: false, fragmentShader: `
uniform sampler2D day, clouds, lights; uniform vec3 sunAt, mid; uniform float drift, home, spark, towns, k, cover, beat; uniform mat3 turn; varying vec3 vN; varying vec3 vP; varying vec2 vU; ${FULL}
void main() {
  vec3 o = normalize(vN), N = normalize(turn * o), L = normalize(sunAt - mid), V = normalize(cameraPosition - vP);
  vec3 east = normalize(vec3(o.z, 0.0, -o.x) + 1e-5), north = cross(o, east); float flat_ = max(0.12, length(o.xz));
  vec3 l = L * turn, v = V * turn; float nl = dot(N, L), nv = max(0.0, dot(N, V));
  // Clouds float a little over the ground: seen from the side they stand before what lies behind them, and their shadow falls away from the Sun.
  vec2 way = vec2(dot(v, east) / flat_, dot(v, north)) / (0.35 + nv), sh = vec2(dot(l, east) / flat_, dot(l, north)) / (0.45 + max(0.0, nl)); vec2 c0 = vU + vec2(-drift, 0.0), unit = vec2(0.15915, 0.3183);
  float cloud = texture2D(clouds, c0 - way * unit * 0.009, -0.4).r * cover, shade = texture2D(clouds, c0 + sh * unit * 0.012, 0.8).r * cover;
  float lon = (vU.x - 0.5) * 360.0, lat = (vU.y - 0.5) * 180.0; vec2 d = vec2((lon - 79.2) / (8.2 + 2.2 * smoothstep(14.0, 24.0, lat)), (lat - 21.5) / 10.0); float over = 1.0 - 0.8 * exp(-dot(d, d) * 0.34); cloud *= over; shade *= over; // a clear day over India
  vec3 land = texture2D(day, vU, -0.5).rgb; float wet = smoothstep(0.02, 0.12, land.b - land.r) * (1.0 - smoothstep(0.35, 0.6, land.r));
  float sun = smoothstep(-0.07, 0.72, nl) * 1.2, dusk = exp(-pow((nl - 0.04) / 0.12, 2.0)); vec3 warm = mix(vec3(1.0, 0.74, 0.52), vec3(1.0, 0.975, 0.93), smoothstep(0.0, 0.3, nl));
  vec3 lit = land * 2.05 * sun * warm * (1.0 - 0.55 * shade * (1.0 - cloud));
  // The sea throws the Sun back: a broad soft shine and a small bright heart in it.
  vec3 H = normalize(L + V); float h = max(0.0, dot(N, H)), rough = 0.75 + 0.5 * texture2D(clouds, vU * vec2(9.0, 7.0), 0.5).r; lit += wet * (1.0 - cloud) * step(0.0, nl) * (vec3(1.0, 0.88, 0.66) * pow(h, 190.0) * 1.7 * rough + vec3(0.8, 0.84, 0.86) * pow(h, 22.0) * 0.34) * smoothstep(0.0, 0.2, nl);
  float thick = texture2D(clouds, c0 - way * unit * 0.009 + sh * unit * 0.006, 0.0).r * cover; lit = mix(lit, vec3(0.98, 0.985, 1.0) * (0.1 + 1.75 * sun * warm) * (1.0 - 0.3 * thick * thick) * step(-0.2, nl) * smoothstep(-0.12, 0.2, nl), cloud * 0.94);
  // Our home: a warm light that lies over the land and has no edge.
  float here = exp(-pow(dot(d, d), 1.35)) * (1.0 - wet) * home; lit = mix(lit, lit * vec3(1.6, 1.12, 0.5) + vec3(0.62, 0.27, 0.03), here * (0.84 + 0.08 * sin(beat * 2.4)));
  // One warm light where we live: a small bright heart in a soft glow.
  float p2 = dot(d, d); lit += spark * (vec3(1.0, 0.62, 0.2) * (exp(-p2 * 9.0) * 0.9 + exp(-p2 * 160.0) * 2.4) + vec3(1.0, 0.5, 0.14) * exp(-pow((sqrt(p2) - fract(beat * 0.45) * 1.1) / 0.09, 2.0)) * 0.4 * (1.0 - fract(beat * 0.45)));
  // Night: the towns, warm, under thin cloud; and the blue of the night, so that the round stays seen.
  float night = smoothstep(0.1, -0.14, nl), town = texture2D(lights, vU, -0.3).r, near = texture2D(lights, vU, 1.6).r; vec3 dark = land * vec3(0.03, 0.045, 0.085) + vec3(0.0015, 0.004, 0.013) + cloud * vec3(0.005, 0.008, 0.017); dark += towns * (1.0 - 0.6 * cloud) * (vec3(1.0, 0.66, 0.28) * town * 2.3 + vec3(1.0, 0.45, 0.12) * near * 0.35); vec3 c = lit + dark * night;
  // Air: thin and blue at the rim, on the side of the Sun; red and gold where day goes over into night.
  float rim = pow(1.0 - nv, 2.6), air = smoothstep(-0.22, 0.45, nl); c = mix(c, vec3(0.2, 0.47, 0.98) * 1.05 * air, clamp(rim * 0.82 + 0.05, 0.0, 0.9) * air); c += vec3(0.95, 0.36, 0.1) * dusk * (0.014 + 0.24 * rim) ; c += vec3(0.03, 0.07, 0.2) * rim * rim * (1.0 - air) * 0.55;
  gl_FragColor = vec4(full(c) * k, 1.0);${OUT}` })));
    const air = quiet(new THREE.Mesh(shell(16, 28), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: BALL, fragmentShader: `
uniform vec3 mid, sunAt; uniform float size, k; varying vec3 vN; varying vec3 vP; varying vec2 vU;
void main() { ${NEAREST} float s = dot(q, normalize(sunAt - mid)), lit = smoothstep(-0.35, 0.6, s), far = max(0.0, b - 0.985); float a = exp(-far * 52.0) * 0.72 + exp(-far * 17.0) * 0.12; a *= 1.0 - smoothstep(0.1, 0.24, far); ${SKYWARD} vec3 c = mix(vec3(0.05, 0.12, 0.34) * 0.22, vec3(0.22, 0.52, 1.0), lit); c = mix(c, vec3(1.0, 0.5, 0.24), 0.3 * exp(-pow((s + 0.05) / 0.22, 2.0))); gl_FragColor = vec4(c * a * k, 1.0);${OUT}` })));
    air.scale.setScalar(1.27); air.renderOrder = 3; g.add(ball, air); this.root.add(g); return { group: g, ball, air };
  }

  #moon() {
    const M = this.maps, u = this.mu = { map: { value: M.moon }, lean: { value: M.moonlean }, sunAt: { value: new THREE.Vector3() }, mid: { value: new THREE.Vector3() }, even: EVEN, size: { value: 1 }, turn: { value: new THREE.Matrix3() }, k: { value: 1 }, dim: { value: 0.05 }, glow: { value: 1 } }; this.moonStuff = this.#moonStuff(u);
    const g = new THREE.Group(), ball = quiet(new THREE.Mesh(shell(36, 60), this.moonStuff.ball)), air = quiet(new THREE.Mesh(shell(14, 24), this.moonStuff.air)); air.scale.setScalar(1.6); air.renderOrder = 3; g.add(ball, air); this.root.add(g); return { group: g, ball, air };
  }
  #moonStuff(uniforms) {
    return { ball: new THREE.ShaderMaterial({ uniforms, vertexShader: BALL, fragmentShader: `
uniform sampler2D map, lean; uniform vec3 sunAt, mid; uniform mat3 turn; uniform float k, dim; varying vec3 vN; varying vec3 vP; varying vec2 vU; ${FULL}
void main() {
  vec3 o = normalize(vN), east = normalize(vec3(o.z, 0.0, -o.x) + 1e-5), north = cross(o, east); vec2 s = (texture2D(lean, vU, -0.4).rg - 0.5) * 2.0; s *= smoothstep(1.0, 0.86, abs(o.y));
  vec3 L = normalize(sunAt - mid), N = normalize(turn * o), n = normalize(turn * (o - (east * s.x + north * s.y) * 0.9)); float nl = dot(N, L), own = dot(n, L), nv = max(0.0, dot(N, normalize(cameraPosition - vP)));
  // Dust throws light back evenly: a full moon is as bright at its rim as in the middle. Near the edge of the night the hills are seen most.
  float base = smoothstep(-0.03, 0.42, nl), lit = base * (0.86 + 0.14 * nl) + (own - nl) * 0.95 * smoothstep(-0.06, 0.12, nl); vec3 dust = texture2D(map, vU, -0.5).rgb;
  vec3 c = dust * vec3(1.0, 0.965, 0.9) * max(0.0, lit) * 1.75 + dust * vec3(0.5, 0.68, 1.0) * dim * (0.55 + 0.45 * nv); gl_FragColor = vec4(full(c) * k, 1.0);${OUT}` }),
    air: new THREE.ShaderMaterial({ uniforms, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: BALL, fragmentShader: `
uniform vec3 mid, sunAt; uniform float size, k, glow; varying vec3 vN; varying vec3 vP; varying vec2 vU;
void main() { ${NEAREST} vec3 L = normalize(sunAt - mid); float front = dot(L, normalize(cameraPosition - mid)), lit = smoothstep(-0.5, 0.9, dot(q, L) + front), full_ = 0.5 + 0.5 * front, far = max(0.0, b - 0.99); float a = (exp(-far * 17.0) * 0.17 + exp(-far * 5.5) * 0.055) * lit * (0.25 + 0.75 * full_) * (1.0 - smoothstep(0.3, 0.58, far)); ${SKYWARD} gl_FragColor = vec4(vec3(0.62, 0.74, 1.0) * a * k * glow, 1.0);${OUT}` }) };
  }
  /** One more Moon that is lit from where it is told (over the roofs, on a card). `uniforms.sunAt` and `mid` are its own. */
  another(cols = 60) { const u = Object.fromEntries(Object.entries(this.mu).map(([n, v]) => [n, n === 'even' ? v : { value: v.value?.isTexture ? v.value : v.value?.clone ? v.value.clone() : v.value }])), stuff = this.#moonStuff(u), g = new THREE.Group(), ball = quiet(new THREE.Mesh(shell(Math.round(cols * 0.6), cols), stuff.ball)), air = quiet(new THREE.Mesh(shell(14, 24), stuff.air)); air.scale.setScalar(1.6); air.renderOrder = 3; g.add(ball, air); return { group: g, ball, air, u }; }

  #sun() {
    const M = this.maps, u = this.su = { fire: { value: M.fire }, mid: { value: new THREE.Vector3() }, even: EVEN, size: { value: 1 }, turn: { value: new THREE.Matrix3() }, k: { value: 1 }, beat: { value: 0 }, up: { value: 0 }, wide: { value: 1 } };
    const FIRE = `uniform sampler2D fire; uniform float beat; vec3 on(vec3 p, float n, vec2 go, float soft) { vec3 w = pow(abs(p), vec3(5.0)); w /= w.x + w.y + w.z; return texture2D(fire, p.zy * n + go, soft).rgb * w.x + texture2D(fire, p.xz * n + go.yx, soft).rgb * w.y + texture2D(fire, p.xy * n + go, soft).rgb * w.z; } vec3 on(vec3 p, float n, vec2 go) { return on(p, n, go, 0.0); }`;
    const ball = quiet(new THREE.Mesh(shell(40, 64), new THREE.ShaderMaterial({ uniforms: u, vertexShader: BALL, fragmentShader: `
${FIRE} uniform float k, up; uniform mat3 turn; varying vec3 vN; varying vec3 vP; varying vec2 vU;
void main() {
  vec3 o = normalize(vN), N = normalize(turn * o), V = normalize(cameraPosition - vP); float mu = max(0.0, dot(N, V)), s = beat * 0.011;
  // Two skins that boil past each other; big slow clouds bend them, so that nothing is seen to repeat.
  vec3 far = on(o, 0.33, vec2(s * 0.5, -s * 0.3)); float e1 = on(o.yzx, 0.47, vec2(-s * 0.4, s * 0.6)).b, e2 = on(o.zxy, 0.39, vec2(s * 0.5, s * 0.2)).b; vec3 p = o + 0.16 * (vec3(far.b, e1, e2) - 0.5);
  const mat3 A = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6); vec3 a = on(p, 0.71, vec2(s, s * 0.6), 1.3), b = on(A * p, 1.23, vec2(-s * 0.9, s * 1.1), 1.0), c = on(A * p.yzx, 0.44, vec2(-s * 0.7, s), 2.4);
  // Warm all over: soft bright grains, brighter streams between them, and an edge a little deeper in colour. Nothing dark, and no line anywhere.
  float grain = a.r * 0.6 + b.r * 0.4, stream = c.g * 0.65 + on(p.zxy, 0.6, vec2(s * 0.8, -s), 2.4).g * 0.35, heat = 0.04 + 0.34 * (grain - 0.35) + 0.32 * stream + 0.12 * (far.b - 0.5) + 0.62 * pow(mu, 0.75);
  vec3 col = mix(vec3(0.86, 0.17, 0.008), vec3(1.0, 0.36, 0.018), smoothstep(0.1, 0.42, heat)); col = mix(col, vec3(1.0, 0.55, 0.06), smoothstep(0.36, 0.68, heat)); col = mix(col, vec3(1.0, 0.76, 0.22), smoothstep(0.62, 0.98, heat)); col = mix(col, vec3(1.0, 0.88, 0.5), smoothstep(0.95, 1.4, heat));
  col += vec3(0.6, 0.2, 0.02) * pow(1.0 - mu, 4.0) * 0.5; gl_FragColor = vec4(min(col, vec3(1.0)) * k, 1.0);${OUT}` })));
    this.rise = [0, 0, 0, 0, 0]; const HOW = [[0.5, 0.46, 0.36], [2.75, 0.4, 0.3], [-0.62, 0.32, 0.22], [3.75, 0.34, 0.22], [1.72, 0.36, 0.2]].map((h) => new THREE.Vector3(...h));
    const crown = quiet(new THREE.Mesh(shell(20, 32), new THREE.ShaderMaterial({ uniforms: { ...u, rise: { value: this.rise }, how: { value: HOW } }, side: THREE.BackSide, transparent: true, depthWrite: false, premultipliedAlpha: true, vertexShader: BALL, fragmentShader: `
${FIRE} uniform vec3 mid, how[5]; uniform float size, k, wide, rise[5]; varying vec3 vN; varying vec3 vP; varying vec2 vU;
// A loop of fire is a bow of glowing gas: broad and soft, of a few streams that melt into each other, thin where it is high, and it flows along itself.
float bow(float ang, float b, vec3 h, float r, float n, float s) {
  if (r < 0.01) return 0.0; float w = ang - h.x; w = mod(w + 3.14159, 6.28318) - 3.14159; vec2 p = vec2(w / (h.y * (0.72 + 0.28 * r)), (b - 0.95) / (h.z * r + 0.03)); if (dot(p, p) > 3.2) return 0.0;
  p.x += 0.3 * p.y * sin(n * 2.1 + 0.6); float e = length(p), along = atan(p.y, p.x) / 3.14159; vec3 f = texture2D(fire, vec2(along * 0.3 - s * 2.4 + n * 0.23, e * 0.2 + n * 0.37), 1.5).rgb; e += 0.3 * (f.b - 0.5);
  // The streams: grains drawn out long along the bow.
  float g = texture2D(fire, vec2(along * 0.1 - s * 3.0 + n * 0.41, e * 0.15 - n * 0.19), 3.0).r, h_ = texture2D(fire, vec2(along * 0.17 - s * 4.6 + n * 0.77, e * 0.24 + n * 0.13), 2.6).r, thread = smoothstep(0.2, 0.75, g * 0.55 + h_ * 0.5);
  float a = exp(-pow((e - 0.74) / 0.27, 2.0)) * (0.35 + 1.25 * thread) + exp(-e * e * 2.6) * 0.22; return a * smoothstep(0.0, 0.35, r) * exp(-max(0.0, p.y - 0.35) * 0.8);
}
void main() { ${NEAREST} float far = max(0.0, b - 0.985), s = beat * 0.02; vec3 f = on(q, 0.45, vec2(s, -s)), g = on(q * (1.0 - far * 0.35), 0.8, vec2(-s * 1.4, s)); float beam = 0.62 + 0.5 * f.b + 0.3 * (g.b - 0.5), lick = max(0.0, 1.0 - far / (0.07 + 0.13 * g.b * f.b));
  float a = (exp(-far * (5.2 / wide)) * 0.62 + exp(-far * 2.3) * 0.2) * beam; a = min(0.94, a + lick * lick * 0.3) * (1.0 - smoothstep(0.4, 1.18, far));
  vec3 d = normalize(to), x = normalize(cross(d, vec3(0.0, 1.0, 0.0))), y = cross(x, d); float ang = atan(dot(q, y), dot(q, x)), gas = 0.0; for (int i = 0; i < 5; i += 1) gas += bow(ang, b, how[i], rise[i], float(i), s); gas = 1.0 - exp(-gas * 1.1);
  vec3 ring = mix(vec3(1.0, 0.5, 0.09), vec3(0.9, 0.17, 0.035), smoothstep(0.0, 0.34, far)), fire_ = mix(vec3(0.95, 0.15, 0.012), vec3(1.0, 0.62, 0.13), gas * gas * exp(-far * 1.3) + 0.12); float all = 1.0 - (1.0 - a) * (1.0 - gas * 0.95); vec3 c = mix(ring, fire_, clamp(gas * 0.95 / max(all, 1e-3), 0.0, 1.0)); a = all * k; ${SKYWARD} gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
  gl_FragColor.rgb *= gl_FragColor.a; gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 200.0 * gl_FragColor.a;
}` })));
    crown.scale.setScalar(2.2); crown.renderOrder = 3; const g = new THREE.Group(); g.add(ball, crown); this.root.add(g); return { group: g, ball, crown };
  }
  /** Put all three where they stand now. `s`: { sun: { at, r, k, wide }, earth: { at, r, spin, k, home, towns, cover, tilt, spark, pitch: the whole of it leaned towards the child }, moon: { at, r, k, turn, dim } } in places of `root`. */
  show(s, clock) {
    const { sun: a, earth: e, moon: m } = s, v = this.v ??= new THREE.Vector3(), q = this.q ??= new THREE.Quaternion(), world = new THREE.Vector3(...a.at); this.root.updateWorldMatrix(true, false); this.root.localToWorld(world);
    const set = (one, u, at, r, k) => { const { group } = one; /* a small ball needs fewer corners to be round */ one.full ??= one.ball.geometry; one.ball.geometry = r / Math.max(0.1, Math.hypot(at[0], at[1] - 1.02, at[2])) < 0.175 ? (this.low ??= shell(20, 36)) : one.full; group.visible = k > 0.003 && r > 0.001; group.position.set(...at); group.scale.setScalar(r); group.updateWorldMatrix(false, true); u.mid.value.setFromMatrixPosition(group.matrixWorld); u.size.value = r; u.k.value = k; if (u.sunAt) u.sunAt.value.copy(world); };
    const axis = (one, u, x) => { one.ball.quaternion.copy(x); one.group.updateWorldMatrix(false, true); u.turn.value.setFromMatrix4((this.mm ??= new THREE.Matrix4()).makeRotationFromQuaternion(one.ball.getWorldQuaternion(this.qq ??= new THREE.Quaternion()))); };
    set(this.sun, this.su, a.at, a.r, a.k); axis(this.sun, this.su, q.setFromEuler(new THREE.Euler(0.12, clock * 0.022, 0))); this.su.beat.value = clock; this.su.wide.value = a.wide ?? 1; for (let i = 0; i < 5; i += 1) this.rise[i] = a.rise?.[i] ?? 0;
    set(this.earth, this.eu, e.at, e.r, e.k); const lean = new THREE.Quaternion().setFromAxisAngle(v.set(...(e.leanTo ?? [0, 0, -1])).normalize(), e.tilt ?? 0.409); axis(this.earth, this.eu, q.setFromAxisAngle(v.set(0, 1, 0), e.spin).premultiply(lean).premultiply(new THREE.Quaternion().setFromAxisAngle(v.set(1, 0, 0), e.pitch ?? 0))); this.eu.home.value = e.home ?? 0; this.eu.spark.value = e.spark ?? 0; this.eu.towns.value = e.towns ?? 1; this.eu.cover.value = e.cover ?? 1; this.eu.drift.value = 0.07 + clock * 0.0004; this.eu.beat.value = clock;
    set(this.moon, this.mu, m.at, m.r, m.k); axis(this.moon, this.mu, q.setFromEuler(new THREE.Euler(0, m.turn ?? 0, 0))); this.mu.dim.value = m.dim ?? 0.05;
  }
  /** What the Sun does by itself: small loops come and go all the time; `burst` (0 to 1): the big ones. */
  static rises(clock, burst = 0, own = 0) { return [0, 1, 2, 3, 4].map((n) => { const long = 7 + 2.3 * n, x = clock / long + some(n, 3), k = x - Math.floor(x); return clamp01(0.62 * smooth(k / 0.35) * (1 - smooth((k - 0.55) / 0.4)) + burst * (n === own % 5 ? 1.15 : 0.8) * (0.75 + 0.25 * some(n, 7))); }); }
  remove() { this.low?.dispose(); for (const n of ['sun', 'earth', 'moon']) this[n].full?.dispose(); this.root.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); for (const m of Object.values(this.maps)) m.dispose(); }
}
