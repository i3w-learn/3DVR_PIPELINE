/**
 * The pot: a hand-turned clay matka with a large piece broken out of its front wall, so that a
 * child sees the water in it; the water; and the pebbles.
 *
 * The broken edge is one line round a place (`reach`), written twice: here, for the ribbon of raw
 * clay along it, and in the material, which leaves the wall away inside it. In front of the gap
 * stands something like clear glass (`glass`): a long soft light lies on it, and that is why the
 * water does not run out. The water is clear: the pebbles keep their own colours in it, only deeper,
 * the back wall is seen through it, and a fine net of light (`NET`) wanders over both; along its top
 * runs a thin bright line; its round top mirrors the sky in slow rings (`mirror`). (Of whoever bends
 * over it a child would see nothing but the tip of a beak: the rest of his image lies behind the front
 * wall. So nobody is in it.) How high it stands goes by volume: every pebble adds the same share (`heightOf`), so it climbs
 * faster in the narrow neck.
 *
 * Registers nothing.
 */
import { SEAT, TAU, U, V, clamp01, mix, quiet, sheet, smooth, some, stone } from './dopahar-stuff.js';
import { HAZE } from './dopahar-yard.js';

/** The wall from outside: how wide it is at each height. The neck is so wide that a crow's head goes in. */
const OUT = [[0, 0.1], [0.012, 0.21], [0.05, 0.292], [0.12, 0.366], [0.22, 0.43], [0.32, 0.456], [0.42, 0.451], [0.52, 0.42], [0.6, 0.376], [0.665, 0.328], [0.712, 0.294], [0.75, 0.279], [0.79, 0.279], [0.825, 0.293], [0.85, 0.31]], WALL = 0.026, FLOOR = 0.04;
export const RIM = { y: 0.905, r: 0.304 };
const wide = (y) => { let i = 0; while (i < OUT.length - 2 && y > OUT[i + 1][0]) i += 1; const [a, r] = OUT[i], [b, s] = OUT[i + 1], k = clamp01((y - a) / (b - a)), p = OUT[Math.max(0, i - 1)][1], q = OUT[Math.min(OUT.length - 1, i + 2)][1]; return 0.5 * (2 * r + (s - p) * k + (2 * p - 5 * r + 4 * s - q) * k * k + (3 * r - p - 3 * s + q) * k ** 3); };
export const inner = (y) => Math.max(0.03, wide(Math.max(y, 0.02)) - WALL - 0.03 * smooth((0.1 - y) / 0.1));

/** The piece that is broken out: half as wide as `A` radians and half as high as `H`, round the middle `Y`; from the belly up to the ring of the neck. */
const A = 0.8, H = 0.335, Y = 0.432, SQUARE = 2.5, EDGE = [[3, 0.034, 1.1], [5, 0.03, 2.3], [8, 0.02, 0.4], [13, 0.013, 1.9], [21, 0.007, 0.7]];
const reach = (a) => (1 + EDGE.reduce((s, [n, k, o]) => s + k * Math.sin(a * n + o), 0)) / (Math.abs(Math.cos(a)) ** SQUARE + Math.abs(Math.sin(a)) ** SQUARE) ** (1 / SQUARE);

/** How much water and stones fill the pot up to a height, in units of its own; and back again. */
const FILL = (() => { const list = [0]; for (let i = 1; i <= 200; i += 1) list.push(list[i - 1] + (inner(FLOOR + (i / 200) * 0.86) ** 2 * Math.PI * 0.86) / 200); return list; })();
export const volumeAt = (y) => { const k = clamp01((y - FLOOR) / 0.86) * 200, i = Math.min(199, Math.floor(k)); return mix(FILL[i], FILL[i + 1], k - i); };
export const levelOf = (v) => { let i = 0; while (i < 199 && FILL[i + 1] < v) i += 1; return FLOOR + ((i + clamp01((v - FILL[i]) / (FILL[i + 1] - FILL[i]))) / 200) * 0.86; };
/** How high the water stands at first (a hand's breadth over the floor), and when the last pebble is in it. `PEBBLES`: how many there are. */
export const LOW = 0.2, TOP = 0.795, PEBBLES = 14;
/** How high it stands with `n` pebbles in it; `n` may lie between two whole numbers. */
export const heightOf = (n) => levelOf(mix(volumeAt(LOW), volumeAt(TOP), clamp01(n / PEBBLES)));
/** The net of light that moving water throws: fine bright threads that wander, 0 to about 1. */
const NET = `float net_(vec2 p, float t) { vec2 q = mod(p * 6.28318, 6.28318) - 250.0, i = q; float c = 1.0; for (int n = 0; n < 3; n += 1) { float k = t * (1.0 - 3.5 / float(n + 1)); i = q + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x)); c += 1.0 / length(vec2(q.x / (sin(i.x + k) * 200.0), q.y / (cos(i.y + k) * 200.0))); } c = 1.17 - pow(c / 3.0, 1.4); return clamp(pow(abs(c), 7.0), 0.0, 1.0); }`;

/** Where the pebbles lie at first: a heap on the old wall beside the pot. And where each comes to rest in the water, the first ones lowest. */
export const HEAP = [2.95, SEAT.ledge[1], -2.4], ROUND = 0.056;
const BEDS = [[0, 0, 0], [0.12, 0, 0.02], [-0.115, 0, 0.015], [0.01, 0, 0.11], [0.005, 0, -0.105], [0.125, 0, 0.125], [0.12, 0, -0.095], [-0.11, 0, -0.1], [-0.1, 0, 0.12], [0.05, 1, 0.045], [-0.055, 1, 0.05], [0.055, 1, -0.05], [0.8, 0, 0], [0.0, 2, 0.01]];
const BERTHS = [[0.05, 0.2, 0], [-0.13, 0.17, 0], [0.19, 0.1, 0], [-0.03, 0.06, 0], [-0.22, 0.03, 0], [0.12, -0.04, 0], [-0.12, -0.08, 0], [0.24, -0.06, 0], [0.0, 0.13, 1], [0.14, 0.06, 1], [-0.14, 0.05, 1], [0.03, -0.02, 1], [-0.05, 0.05, 2], [0.09, 0.04, 2]];

export class Pot {
  constructor(set) {
    const g = this.group = new THREE.Group(); g.position.set(...SEAT.pot); set.add(g); const u = this.u = { level: { value: LOW }, rings: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, -9, 0)) }, echo: { value: 0 }, day: { value: 1 }, gold: { value: 0 } };
    const rows = [...OUT.map(([y, r]) => [y, r]), [0.873, 0.323], [0.893, 0.325], [0.905, 0.313], [0.904, 0.298], [0.888, 0.286], [0.85, 0.277], [0.81, 0.254], [0.77, 0.252], [0.72, 0.264], [0.665, 0.3], [0.6, 0.349], [0.52, 0.393], [0.42, 0.424], [0.32, 0.43], [0.22, 0.403], [0.13, 0.34], [0.07, 0.256], [FLOOR + 0.004, 0.14], [FLOOR, 0]], first = [[-0.004, 0], ...rows], m = first.length - 1;
    const shell = sheet(m, 60, (s, t) => { const [y, r] = first[Math.round(s * m)], a = t * TAU + Math.PI / 2, out = 1 + 0.006 * Math.sin(a * 2 + 1) + 0.004 * Math.sin(a * 3 + y * 9); return [Math.cos(a) * r * out, y, Math.sin(a) * r * out]; }, true);
    const inside = new Float32Array(shell.getAttribute('position').count).map((_, i) => (Math.floor(i / 61) > 19 ? 1 : 0)); shell.setAttribute('part', new THREE.BufferAttribute(inside, 1)); this.clay = clay(u); g.add(this.shell = quiet(new THREE.Mesh(shell, this.clay), true, true));
    // Raw clay along the break, a little rough.
    const N = 150, rim = sheet(N, 3, (s, t) => { const a = s * TAU, k = reach(a), rough = 0.006 * Math.sin(a * 37) * Math.sin(t * 5 + a * 23), turn = A * k * Math.cos(a), y = Y + H * k * Math.sin(a), r = wide(y) + 0.001 - t * (WALL + 0.002), x = turn + (t > 0.2 && t < 0.8 ? rough / 0.4 : 0); return [Math.sin(x) * r, y + (t > 0.2 && t < 0.8 ? rough * 0.6 : 0), Math.cos(x) * r]; }); rim.setAttribute('part', new THREE.BufferAttribute(new Float32Array(rim.getAttribute('position').count).fill(2), 1)); g.add(quiet(new THREE.Mesh(rim, this.clay), true));
    // The clear front, from under the gap to over it, and the round top of the water.
    const front = sheet(16, 30, (s, t) => { const y = mix(0.06, 0.8, s), a = mix(-1.12, 1.12, t), w = inner(y) - 0.003; return [Math.sin(a) * w, y, Math.cos(a) * w]; }); this.body = quiet(new THREE.Mesh(front, glass(u))); this.body.renderOrder = 3; this.body.frustumCulled = false; this.top = quiet(new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), mirror(u))); this.top.renderOrder = 2; this.top.frustumCulled = false; g.add(this.top, this.body); this.level(LOW);
    this.pebbles(set);
  }
  /** The water stands at `y`. */
  level(y) { this.y = y; this.u.level.value = y; const w = inner(y) - 0.002; this.top.position.y = y; this.top.scale.set(w, 1, w); }

  pebbles(set) {
    const HUES = ['#b9a48c', '#8f8a86', '#c98f62', '#a59f97', '#d8c3a0', '#7f7770', '#b57a58', '#cbb9a2'], c = new THREE.Color(); this.beds = BEDS.map(([x, up, z], i) => { const s = 0.92 + 0.26 * some(i, 3); return { at: V(HEAP[0] + x, HEAP[1] + 0.036 * s + up * 0.064, HEAP[2] + z), turn: new THREE.Euler(some(i, 1) * 0.5 - 0.25, some(i, 2) * 6, some(i, 5) * 0.5 - 0.25), size: s }; });
    this.berths = BERTHS.map(([x, z, up], i) => ({ at: V(SEAT.pot[0] + x, SEAT.pot[1] + FLOOR + 0.04 + up * 0.066 + 0.1 * Math.max(0, Math.hypot(x, z) - 0.17) * (up ? 0 : 1), SEAT.pot[2] + z), turn: new THREE.Euler(some(i, 31) * 0.8 - 0.4, some(i, 32) * 6, some(i, 35) * 0.8 - 0.4), size: this.beds[i].size }));
    const m = new THREE.MeshStandardMaterial({ roughness: 0.62 }); this.stones = quiet(new THREE.InstancedMesh(stone(41, ROUND, { detail: 3, rough: 0.1, sy: 0.74, sx: 1.12 }), m, PEBBLES), true, true); this.stones.frustumCulled = false; BEDS.forEach((_, i) => this.stones.setColorAt(i, c.set(HUES[i % HUES.length])));
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { spots: U.spots, air: U.air, hour: U.hour, beat: U.beat, level: this.u.level }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSet; varying vec3 vIn; varying float vOwn;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvSet = position; vOwn = float(gl_InstanceID); vIn = (instanceMatrix * vec4(position, 1.0)).xyz - vec3(${SEAT.pot.map((v) => v.toFixed(3)).join(', ')});`); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vSet; varying vec3 vIn; varying float vOwn; uniform sampler2D spots; uniform vec3 air; uniform float hour; uniform float level; uniform float beat; float wet_;\n${NET}`).replace('#include <color_fragment>', `#include <color_fragment>
float vein = texture2D(spots, vSet.xz * 5.0 + vOwn * 0.37 + vSet.y * 3.0).g, fleck = texture2D(spots, vSet.xy * 21.0 + vOwn * 0.21).b; diffuseColor.rgb *= 0.72 + 0.5 * vein; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.25, 0.5 * smoothstep(0.55, 0.8, fleck));
wet_ = step(length(vIn.xz), 0.46) * smoothstep(0.004, -0.004, vIn.y - level); { vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.3, 0.55, 0.15)); diffuseColor.rgb = mix(c, max(mix(vec3(l), c, 1.75), 0.0) * vec3(0.50, 0.49, 0.48) * (0.60 + 0.8 * vein), wet_); } // wet: the same stone, deeper`).replace('#include <opaque_fragment>', `if (wet_ > 0.0) { float net = net_(vIn.xz * 2.6 + vIn.y * 0.8, beat * 0.55); outgoingLight = mix(outgoingLight, outgoingLight * 0.94 + diffuseColor.rgb * (0.12 + 1.9 * net) + vec3(0.03, 0.07, 0.07) * net, wet_); }\n${HAZE}\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'dopahar-pebble';
    this.lay(() => null); set.add(this.stones);
  }
  /** Where each pebble is: `of(i)` gives { at, turn, size } or nothing, and then it lies where it always lay. */
  lay(of) { const m = (this._m ??= new THREE.Matrix4()), q = (this._q ??= new THREE.Quaternion()), s = (this._s ??= V()); this.beds.forEach((bed, i) => { const now = of(i) ?? bed; this.stones.setMatrixAt(i, m.compose(now.at, q.setFromEuler(now.turn ?? bed.turn), s.setScalar(now.size ?? bed.size))); }); this.stones.instanceMatrix.needsUpdate = true; }

  /**
   * `rock`: how far the pot rocks after a touch (radians); `rings`: up to four, each [aside, forward, seconds since, strength], from the middle of the water in shares of its round.
   */
  show({ rock = 0, rings = [], echo = 0 } = {}) {
    const { u, group } = this; group.rotation.set(rock * 0.4, 0, rock); u.echo.value = echo; for (let i = 0; i < 4; i += 1) { const r = rings[i]; u.rings.value[i].set(r?.[0] ?? 0, r?.[1] ?? 0, r ? r[2] : -9, r?.[3] ?? 0); }
  }
  remove() { this.stones.dispose(); }
}

/** Fired clay with the marks of the hand, an old painted band, and dark where the water stands behind it. */
function clay(u) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u, { spots: U.spots, air: U.air, hour: U.hour, beat: U.beat });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float part; varying float vPart; varying vec3 vPot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = part; vPot = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vPart; varying vec3 vPot; uniform sampler2D spots; uniform vec3 air; uniform float hour; uniform float level; uniform float beat; uniform float echo; float damp_; float bump_;
${NET}
vec3 hex(float r, float g, float b) { return pow(vec3(r, g, b) / 255.0, vec3(2.2)); }`)
      .replace('#include <color_fragment>', `float turn = atan(vPot.x, vPot.z), y = vPot.y, dy = (y - ${Y}) / ${H}, dx = turn / ${A}, around = atan(dy, dx), reach_ = (1.0 ${EDGE.map(([n, k, o]) => `+ ${k.toFixed(3)} * sin(around * ${n.toFixed(1)} + ${o.toFixed(1)})`).join(' ')}) / pow(pow(abs(cos(around)), ${SQUARE.toFixed(1)}) + pow(abs(sin(around)), ${SQUARE.toFixed(1)}), ${(1 / SQUARE).toFixed(4)}), gap = length(vec2(dx, dy)) - reach_;
if (vPart < 1.5 && gap < 0.0) discard;
float even = atan(vPot.x, abs(vPot.z)); // the same from both sides, so that no seam runs down the back
vec2 at = vec2(even * 0.16, y); vec4 big = texture2D(spots, at * vec2(1.0, 0.9)), mid = texture2D(spots, at * vec2(4.0, 3.2) + 0.2), fine = texture2D(spots, at * vec2(14.0, 13.0)), line = texture2D(spots, vec2(even * 0.035, y * 9.0));
vec3 c = mix(hex(188.0, 96.0, 54.0), hex(222.0, 138.0, 84.0), 0.25 + 0.55 * big.r) * (0.80 + 0.26 * mid.g + 0.09 * line.g); c = mix(c, hex(120.0, 62.0, 42.0), 0.4 * smoothstep(0.62, 0.82, big.g * 0.7 + mid.r * 0.4)); bump_ = line.g * 0.0018 + line.b * 0.0006 + fine.g * 0.0012;
damp_ = 0.0;
if (vPart < 0.5) {
  // The painted band on the shoulder: two lines, and between them leaves and dots, worn by many hands.
  float worn = smoothstep(0.74, 0.5, mid.g * 0.6 + fine.b * 0.35), cell = turn * 11.0 / 3.14159, f = abs(fract(cell) - 0.5), h = (y - 0.655) / 0.032, zig = 1.0 - smoothstep(0.16, 0.24, abs(h * 0.5 + (f * 2.0 - 0.5) * 1.1)); float lines = max(1.0 - smoothstep(0.0028, 0.0042, abs(y - 0.612)), 1.0 - smoothstep(0.0028, 0.0042, abs(y - 0.698))); float dots = 1.0 - smoothstep(0.20, 0.27, length(vec2((fract(cell * 1.0 + 0.5) - 0.5) * 1.5, (y - 0.588) / 0.032)));
  c = mix(c, hex(246.0, 226.0, 188.0), 0.86 * worn * max(max(lines, zig * step(abs(h), 0.95)), dots * step(abs(y - 0.588), 0.012)) * smoothstep(0.02, 0.10, gap));
  // Water works through the clay: dark and cool as high as it stands, and a hand over it.
  float edge = level + 0.045 + 0.05 * (mid.r - 0.5) + 0.02 * (fine.g - 0.5); damp_ = smoothstep(edge + 0.03, edge - 0.03, y); c *= mix(1.0, 0.66, damp_); c = mix(c, hex(222.0, 178.0, 124.0), 0.5 * smoothstep(0.045, 0.0, y));
} else if (vPart < 1.5) { // Under water it is the same wall, wet and cooler, and a little more of the water's own colour the deeper it lies.
  float wet = smoothstep(level + 0.003, level - 0.003, y), deep = clamp((level - y) / 0.5, 0.0, 1.0); float l_ = dot(c, vec3(0.45, 0.4, 0.15)); c = mix(c * vec3(0.70, 0.64, 0.60), c * mix(vec3(0.30, 0.80, 0.98), vec3(0.15, 0.72, 0.98), deep) + vec3(0.0, 0.056, 0.092) * (0.80 + 0.65 * deep) * (0.6 + 0.8 * mid.g), wet); damp_ = smoothstep(level + 0.05, level, y) * 0.8; }
else { c = mix(hex(214.0, 122.0, 72.0), hex(240.0, 166.0, 112.0), mid.g) * (0.72 + 0.5 * fine.g); bump_ = fine.g * 0.006 + mid.g * 0.008; }
diffuseColor.rgb = c * 0.72;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.82, 0.5, damp_);')
      .replace('#include <normal_fragment_maps>', `{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1), hx = dFdx(bump_), hy = dFdy(bump_); vec3 grad = sign(det) * (hx * r1 + hy * r2); normal = normalize(abs(det) * normal - grad * 0.8); }`)
      .replace('#include <opaque_fragment>', `if (vPart > 0.5 && vPart < 1.5) { // Light that comes in through mouth and gap, and the net of light the water throws: soft on the wall over it, clear on the floor under it.
  float net = net_(vec2(vPot.x * 1.9, y * 1.7 + vPot.z * 1.5), beat * 0.5), over = smoothstep(level - 0.01, level + 0.02, y) * smoothstep(level + 0.36, level + 0.04, y), wet = smoothstep(level + 0.003, level - 0.003, y);
  outgoingLight += diffuseColor.rgb * (0.42 + 0.5 * smoothstep(0.55, 0.85, y)); outgoingLight += (diffuseColor.rgb * 1.5 + vec3(0.05, 0.09, 0.09)) * net * over * (0.30 + 0.45 * echo); outgoingLight += (diffuseColor.rgb * 1.6 + vec3(0.04, 0.12, 0.13)) * net * wet * (0.8 + 0.4 * echo); outgoingLight += vec3(0.42, 0.62, 0.66) * smoothstep(0.0055, 0.002, abs(y - level - 0.002)); }
${HAZE}\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'dopahar-clay'; return m;
}

const RINGS = `vec2 ripple(vec2 p) { vec2 lean = vec2(0.0); for (int i = 0; i < 4; i += 1) { vec4 r = rings[i]; if (r.z < 0.0) continue; vec2 d = p - r.xy; float l = length(d) + 1e-4, front = r.z * 0.85, w = exp(-pow((l - front) * 5.0, 2.0)) * exp(-r.z * 1.6) * r.w; lean += d / l * sin((l - front) * 30.0) * w; } return lean; }`;
/**
 * The round top of the water: the sky, deeper blue where one looks steeply, pale towards its edge,
 * and slow rings that tip it a little. From above one sees through it to the floor.
 */
function mirror(u) {
  return new THREE.ShaderMaterial({ uniforms: { ...u, beat: U.beat }, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec2 vAt; varying vec3 vEye; void main() { vAt = position.xz; vec4 w = modelMatrix * vec4(position, 1.0); vEye = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `precision highp float; varying vec2 vAt; varying vec3 vEye; uniform vec4 rings[4]; uniform float beat; uniform float day; uniform float gold; ${RINGS}
void main() { float r = length(vAt); vec2 rip = ripple(vAt), m0 = vAt - vec2(0.16, -0.10); float l0 = length(m0) + 1e-4, slow = sin(l0 * 17.0 - beat * 1.15) * smoothstep(0.0, 0.25, l0) * (1.0 - 0.5 * l0), c0 = max(0.03, normalize(vEye).y), f = 0.14 + 0.86 * pow(1.0 - c0, 2.6);
  float high = smoothstep(0.1, 0.8, c0 + 0.12 * vAt.y + 0.10 * slow + 0.5 * dot(rip, vec2(0.6, 0.8))); vec3 c = mix(mix(vec3(0.30, 0.68, 0.92), vec3(0.98, 0.76, 0.46), gold * 0.7), mix(vec3(0.03, 0.34, 0.62), vec3(0.45, 0.44, 0.44), gold * 0.5), high); c *= mix(0.72, 1.0, smoothstep(1.0, 0.55, r));
  float crest = clamp(length(rip) * 1.5, 0.0, 1.0), rim = smoothstep(0.972, 0.988, r);
  // Over each other: a breath of blue for the water under it, the mirror, the rings, and the thin bright line where it meets the clay.
  vec3 body = vec3(0.02, 0.44, 0.66); float al = 0.16, m = clamp(0.30 + f * 0.75, 0.0, 0.92); vec3 o = body * al * (1.0 - m) + c * m; al = m + al * (1.0 - m); float w = clamp(0.5 * crest + 0.10 * pow(0.5 + 0.5 * slow, 6.0) + 0.78 * rim, 0.0, 1.0); o = o * (1.0 - w) + vec3(0.92, 0.98, 1.0) * w; al = w + al * (1.0 - w);
  gl_FragColor = vec4(o / max(al, 0.001) * day, al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
}
/**
 * The clear front. Over the water only a long soft light lies on it. Under the line of the water it
 * is blue by how deep one looks, never so much that pebbles and clay are lost; bubbles go up in it
 * where a pebble fell, and the line rocks.
 */
function glass(u) {
  return new THREE.ShaderMaterial({ uniforms: { ...u, spots: U.spots, beat: U.beat }, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vAt; varying vec3 vN; varying vec3 vEye; void main() { vAt = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vEye = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `precision highp float; varying vec3 vAt; varying vec3 vN; varying vec3 vEye; uniform float level; uniform vec4 rings[4]; uniform sampler2D spots; uniform float beat; uniform float day; uniform float gold; uniform float echo;
float rnd(float n) { return fract(sin(n * 127.1) * 43758.5453); }
void main() { vec3 e = normalize(vEye), n = normalize(vN); float turn = atan(vAt.x, vAt.z), f = pow(1.0 - abs(dot(n, e)), 4.0), rock = 0.0; for (int i = 0; i < 4; i += 1) { vec4 r = rings[i]; if (r.z >= 0.0) rock += r.w * 0.016 * exp(-r.z * 2.4) * sin(turn * 7.0 - r.xy.x * 5.0 - r.z * 15.0); } rock += 0.0014 * sin(turn * 9.0 + beat * 1.7);
  float under = level + rock - vAt.y, in_ = smoothstep(-0.0015, 0.0015, under), px = max(fwidth(vAt.y), 0.0006);
  vec3 c = mix(vec3(0.05, 0.56, 0.72), vec3(0.012, 0.34, 0.54), smoothstep(0.0, 0.5, under)); float al = in_ * (0.09 + 0.09 * smoothstep(0.0, 0.45, under));
  // White over it, by how much of it covers what is behind.
  float line = in_ * smoothstep(0.0085 + px, 0.0035, under), soft = in_ * smoothstep(0.045, 0.0, under), bow = 0.10 * sin(vAt.y * 4.0 + 0.6), edge = smoothstep(0.075, 0.14, vAt.y) * smoothstep(0.775, 0.66, vAt.y);
  float shine = (smoothstep(0.085, 0.0, abs(turn + 0.50 - bow)) * 0.34 + smoothstep(0.022, 0.0, abs(turn + 0.365 - bow)) * 0.22 + smoothstep(0.05, 0.0, abs(turn - 0.56 + bow)) * 0.14) * edge * (1.0 - 0.8 * in_); float bub = 0.0;
  for (int i = 0; i < 4; i += 1) { vec4 r = rings[i]; if (r.z < 0.0 || r.z > 1.7 || r.w < 0.4) continue; for (int j = 0; j < 7; j += 1) { float k = float(j) + float(i) * 7.0 + floor(r.x * 50.0), s = r.z - 0.10 - 0.09 * float(j), size = 0.006 + 0.010 * rnd(k + 3.0), y = level - 0.24 * (0.5 + 0.6 * rnd(k)) * min(1.0, level * 2.2) + s * (0.16 + 0.12 * rnd(k + 5.0)); if (s < 0.0 || y > level - size) continue; vec2 d = vec2((turn - r.x * 0.7 - 0.30 * (rnd(k + 9.0) - 0.5) - 0.02 * sin(s * 11.0 + k)) * 0.42, vAt.y - y); float l = length(d) / size; bub = max(bub, (0.30 + 0.70 * smoothstep(0.55, 0.9, l)) * smoothstep(1.05, 0.92, l) * smoothstep(0.0, 0.08, s) + smoothstep(0.32, 0.18, length(d / size - vec2(-0.35, 0.4)))); } }
  float white = clamp(line * 0.92 + soft * 0.06 + shine + f * 0.12 + clamp(bub, 0.0, 1.0) * 0.72 * in_, 0.0, 0.96); vec3 lit = mix(vec3(0.90, 0.985, 1.0), vec3(1.0, 0.93, 0.78), gold * 0.6);
  vec3 o = c * al * (1.0 - white) + lit * white; al = white + al * (1.0 - white); if (al < 0.004) discard; gl_FragColor = vec4(o / al * day, al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
}
