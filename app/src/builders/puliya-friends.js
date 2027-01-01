/**
 * The small friends at the stream of "The Greedy Dog" (puliya.js): a kingfisher on the post of the bridge, a frog on a
 * stone, a snail, and two fish in the clear water. They live by themselves, watch the dog, and answer when they are touched.
 *
 * Bird, frog and snail are kneaded like the dog (puliya-bird-shape.js and so on). All is a sum of the clock and of the
 * touches given. Registers nothing.
 */
import { BIRD } from './puliya-bird-shape.js';
import { FROG } from './puliya-frog-shape.js';
import { SNAIL } from './puliya-snail-shape.js';
import { Body, Eye, furStuff } from './puliya-body.js';
import { LEVEL, RIPPLES, WET, WETHEAD, twin } from './puliya-water.js';
import { ground, inside } from './puliya-place.js';
import { TAU, U, V, clamp01, hold, mix, mix3, rgb, shape, smooth, solid, some } from './puliya-stuff.js';
import { blinks } from './puliya-rig.js';

const turnTo = (from, to, k) => { let d = ((to - from + Math.PI) % TAU + TAU) % TAU - Math.PI; if (d < -Math.PI) d += TAU; return from + d * k; };

/** The kingfisher. */
export class Bird {
  constructor(set) {
    this.body = new Body(BIRD, furStuff({ long: 0.006, fine: 22, key: 'bird' }), { layers: 1 }); this.space = new THREE.Group(); this.space.add(this.body.group); set.add(this.space); this.space.scale.setScalar(1.12); this.eyes = BIRD.marks.eyes.map((e, i) => { const side = i ? -1 : 1, eye = new Eye(BIRD.marks.eye, { fine: 0.55, side, iris: '#3b1c0e', rim: '#120806', white: '#2a1711', skin: '#6a3520', big: 1.05 }); this.body.fix('head', eye.mesh, e); eye.mesh.rotation.set(-0.05, 1.05 * side, 0, 'YXZ'); return eye; });
    { // In the water he is shown without his outer down.
      const g = this.body.mesh.geometry, plain = this.plain = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) plain.setAttribute(k, a); plain.setIndex(new THREE.BufferAttribute(g.index.array.slice(0, this.body.one), 1)); this.twins = [twin(this.body.mesh, furStuff({ u: this.body.mesh.material.userData.u, key: 'bird2' }), { strong: 0.8, lift: 0.2, geometry: plain })]; } this.at = V();
  }
  /** `look`: the place in the set he watches; `perch`: { from, to, k }: the posts he sits on or flies between; `flight`: null, or seconds since he took wing (gone and back in 3.2 s); `flap` 0 to 1; `bow` 0 to 1. */
  show(clock, look, { perch, flight = null, wide = 1, flap = 0, bow = 0, hop = 0 } = {}) {
    const { body, space } = this, j = body.joint; body.rest(); const { from, to: next } = perch, way = from[0] === next[0] && from[2] === next[2] ? 1 : perch.k, side = mix(from[0], next[0], smooth(way)); let x = side, y = mix(from[1], next[1], way), z = mix(from[2], next[2], way), yaw = mix(from[0] > 0 && !perch.face ? -0.8 : 0.8, perch.face ?? (next[0] > 0 ? -0.8 : 0.8), smooth(way)), pitch = 0, roll = 0, air = 0;
    if (way > 0 && way < 1) { air = smooth(way / 0.12) * (1 - smooth((way - 0.86) / 0.14)); y += 0.2 * Math.sin(Math.PI * way); z -= 0.3 * Math.sin(Math.PI * way); yaw = mix(yaw, next[0] > from[0] ? 1.5 : -1.5, air); pitch = 0.8 * air; }
    if (flight !== null && flight > 0 && flight < 3.2) { // Off the post, down, low over the water behind the bridge, and back up: never before a face and never as high as a word.
      const k = smooth(flight / 3.2), a = k * TAU, over = (x > 0 ? 1 : -1) * wide; /* always out over the water; `wide`: how far; under 0 the other way, over the bank, where cards stand before the water */ air = smooth(flight / 0.25) * (1 - smooth((flight - 2.85) / 0.35)); const far = 0.5 - 0.5 * Math.cos(a), low = Math.sin(Math.PI * k) ** 0.6, post = z < 0; x += -0.8 * over * far; z += post ? -0.4 * far - 0.14 * Math.sin(a) * air : 0.2 * Math.sin(a) * air; y = mix(y, post ? 0.1 + 0.03 * Math.sin(a * 3) : y + 0.2, low); yaw = turnTo(yaw, Math.atan2(-Math.sin(a) * 0.8 * over, post ? -0.4 * Math.sin(a) - 0.28 * Math.cos(a) : 0.4 * Math.cos(a)), air); roll = 0.5 * Math.sin(a) * air; pitch = 0.85 * air; }
    this.air = air; y += 0.05 * hop; space.position.set(x, y, z); space.rotation.set(0, yaw, 0); j.body.rotation.set(pitch + 0.25 * bow, 0, roll); this.at.set(x, y + 0.1, z);
    // Quick turns of the head, held between them, as birds do.
    const n = Math.floor(clock / 1.7), k = smooth((clock / 1.7 - n) / 0.12), glance = (q) => (some(q, 11) < 0.55 ? 0 : (some(q, 12) - 0.5) * 1.6), to = turnTo(0, Math.atan2(look.x - x, look.z - z) - yaw, 1); j.head.rotation.set(0.1 + 0.3 * bow + 0.2 * clamp01((y + 0.15 - look.y) / 0.9) - pitch * 0.8, Math.max(-1.5, Math.min(1.5, to * 0.8 + mix(glance(n - 1), glance(n), k))), 0.12 * mix(glance(n - 1), glance(n), k), 'YXZ');
    const beat = Math.sin(clock * TAU * 7), out = Math.max(air, flap); for (const [w, s] of [[j.wingL, 1], [j.wingR, -1]]) { w.rotation.set(0.5 * out, 0, s * out * (1.75 + 0.75 * beat), 'ZXY'); w.scale.set(1 + 0.2 * out, 1 + 0.7 * out, 1 + 0.5 * out); } j.tail.rotation.x = 0.1 * Math.sin(clock * 0.9) + 0.25 * Math.max(0, Math.sin(clock * 1.3)) ** 20 - 0.5 * air; j.jaw.rotation.x = 0.35 * flap * (0.5 + 0.5 * Math.sin(clock * 21)); j.body.scale.y = 1 + 0.012 * Math.sin(clock * 2.7);
    const shut = blinks(clock, 5); for (const e of this.eyes) { e.u.lid.value = shut; e.u.look.value.set(0, 0); }
  }
  remove() { this.twins.forEach((t) => t.material.dispose()); this.eyes.forEach((e) => e.remove()); this.body.mesh.material.dispose(); this.body.remove(); }
}

/** Where he sits, on the planks. */
export const FROGSEAT = [0.6, 0.05, 0.135];
export class Frog {
  constructor(set) { this.body = new Body(FROG, furStuff({ long: 0, key: 'frog' })); this.space = new THREE.Group(); this.space.add(this.body.group); set.add(this.space); this.space.scale.setScalar(1.05); this.eyes = FROG.marks.eyes.map((e, i) => { const side = i ? -1 : 1, eye = new Eye(FROG.marks.eye, { fine: 0.7, side, iris: '#c98a16', rim: '#3a2408', white: '#c9a23c', skin: '#6fa03e', big: 0.98 }); this.body.fix('head', eye.mesh, e); eye.mesh.rotation.set(-0.12, 0.62 * side, 0, 'YXZ'); return eye; }); this.at = V(); this.seat = [...FROGSEAT]; }
  /** `leap`: null or seconds since he jumped into the water (back on his stone after 3.6 s); `hop` seconds since a small hop. Gives back the rings he makes: [x, z, how long ago, how strong]. */
  show(clock, seat, { leap = null, hop = null, puff = 0 } = {}) {
    const { body, space } = this, j = body.joint, rings = []; body.rest(); let [x, y, z] = seat, pitch = 0, legs = 0, yaw = -0.62, there = true;
    if (hop !== null && hop > 0 && hop < 0.55) { const k = hop / 0.55; y += 0.09 * Math.sin(Math.PI * k); legs = Math.sin(Math.PI * k); pitch = -0.35 * Math.cos(Math.PI * k) * legs; }
    if (leap !== null && leap > 0 && leap < 3.6) { const to = [seat[0] - 0.03, LEVEL - 0.12, seat[2] + 0.36]; if (leap < 0.62) { const k = leap / 0.62; x = mix(x, to[0], k); z = mix(z, to[2], k); y = mix(y, to[1], k * k) + 0.2 * Math.sin(Math.PI * k); legs = Math.sin(Math.PI * Math.min(1, k * 1.2)); pitch = mix(-0.5, 0.75, k); yaw = mix(yaw, 0.1, smooth(k * 3)); } else if (leap < 2.7) there = false; else { const k = smooth((leap - 2.7) / 0.5), a = 1 - clamp01((leap - 2.7) / 0.5); y = mix(seat[1] - 0.12, seat[1], k) + 0.1 * Math.sin(Math.PI * (1 - a)); z = mix(seat[2] + 0.13, seat[2], k); legs = 0.7 * Math.sin(Math.PI * (1 - a)); yaw = mix(-2.9, yaw, k); } if (leap > 0.56) rings.push([to[0], to[2], leap - 0.56, 0.75]); }
    space.visible = there; space.position.set(x, y, z); space.rotation.set(pitch, yaw, 0, 'YXZ'); this.at.set(x, y + 0.04, z);
    for (const [n, s] of [['L', 1], ['R', -1]]) { j[`thigh${n}`].rotation.set(0.9 * legs, -1.7 * legs * s, 0, 'YXZ'); j[`shank${n}`].rotation.set(0, 2.3 * legs * s, 0); j[`foot${n}`].rotation.set(0.5 * legs, -1.5 * legs * s, 0); j[`arm${n}`].rotation.set(0.9 * legs, 0, 0.3 * legs * s); }
    const breath = 0.5 + 0.5 * Math.sin(clock * 6.3), big = puff; j.throat.scale.set(1 + 0.12 * breath + 0.7 * big, 1 + 0.18 * breath + 0.9 * big, 1 + 0.1 * breath + 0.6 * big); j.throat.position.y -= 0.004 * big; j.head.rotation.set(0, 0.25 * Math.sin(clock * 0.31), 0); const shut = Math.max(blinks(clock, 8), hold((clock % 7.7) - 5, 0.12, 0.25, 0.12)); for (const e of this.eyes) { e.u.lid.value = shut; e.u.look.value.set(0.25 * Math.sin(clock * 0.41), 0.1); } return rings;
  }
  remove() { this.eyes.forEach((e) => e.remove()); this.body.mesh.material.dispose(); this.body.remove(); }
}

/** The snail, on the planks near home. */
export const SNAILSEAT = [0.93, 0.037, 0.12];
export class Snail {
  constructor(set) { this.body = new Body(SNAIL, furStuff({ long: 0, key: 'frog' })); this.space = new THREE.Group(); this.space.add(this.body.group); set.add(this.space); this.space.scale.setScalar(1.25); this.at = V(); }
  /** `shy` 0 to 1: drawn into his house; `tall` 0 to 1: stretched up to look. */
  show(clock, seat, { shy = 0, tall = 0 } = {}) { const { space, body } = this, j = body.joint; body.rest(); const slow = 0.02 * Math.sin(clock * 0.07); space.position.set(seat[0] + slow, seat[1], seat[2]); space.rotation.set(0, -0.85, 0); this.at.set(seat[0] + slow, seat[1] + 0.045, seat[2]); const k = 1 - 0.75 * shy; j.head.scale.set(k, k, k); j.head.position.z = body.home.head.z * (1 - 0.9 * shy); j.head.position.y += 0.012 * tall; j.head.rotation.x = -0.65 * tall + 0.08 * Math.sin(clock * 0.8); j.shell.rotation.x = 0.03 * Math.sin(clock * 0.9) - 0.12 * tall; j.shell.position.y -= 0.004 * shy; for (const [n, s] of [['hornL', 1], ['hornR', -1]]) { j[n].rotation.set(0.25 * Math.sin(clock * 1.1 + s), 0, -0.25 * s * (0.5 + 0.5 * Math.sin(clock * 0.7 + s * 2))); j[n].scale.setScalar(1 - 0.85 * shy + 0.25 * tall); } }
  remove() { this.body.mesh.material.dispose(); this.body.remove(); }
}

/** A small fish, 11 cm long, looking along +z: gold on the back, a red fin. */
function fishShape(back, side, fin) {
  const P = [], C = [], I = [], B = [], n = 12, m = 8, b = rgb(back), s1 = rgb(side), f = rgb(fin), belly = rgb('#fff6df'), high = (k) => 0.019 * Math.sin(Math.PI * clamp01(k * 0.93 + 0.05) ** 0.72) ** 0.85 + 0.0025; for (let i = 0; i <= n; i += 1) for (let j = 0; j <= m; j += 1) { const k = i / n, a = (j / m) * TAU, h = high(k), up = Math.cos(a); P.push(Math.sin(a) * h * 0.52, up * h, 0.055 - 0.092 * k); const scale = 0.9 + 0.16 * Math.sin(k * 60) * Math.sin(a * 9); C.push(...mix3(mix3(s1, b, smooth(up * 1.6)), belly, smooth(-up * 1.7 - 0.3)).map((v) => v * scale)); B.push(k); if (i < n && j < m) { const q = i * (m + 1) + j; I.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } }
  const card = (list, bend) => { const at = P.length / 3; for (const [y, z, v] of list) { P.push(0, y, z); C.push(...f.map((q) => q * v)); B.push(bend ?? clamp01((0.055 - z) / 0.092)); } for (let i = 1; i < list.length - 1; i += 1) I.push(at, at + i, at + i + 1); }; card([[0, -0.034, 1], [0.024, -0.062, 1.3], [0.01, -0.052, 0.8], [0, -0.05, 0.7], [-0.01, -0.052, 0.8], [-0.022, -0.06, 1.3]]); card([[0.017, 0.018, 1], [0.032, 0.0, 1.25], [0.024, -0.016, 1], [0.012, -0.018, 0.8]]); card([[-0.013, 0.0, 1], [-0.026, -0.014, 1.2], [-0.011, -0.016, 0.8]]);
  for (const s of [-1, 1]) { const at = P.length / 3; for (let j = 0; j <= 8; j += 1) { const a = (j / 8) * TAU, r = j === 0 ? 0 : 0.0042; void r; P.push(s * 0.0083, 0.0035 + Math.sin(a) * 0.0042, 0.0385 + Math.cos(a) * 0.0042); C.push(0.01, 0.008, 0.008); B.push(0.1); } for (let j = 1; j < 7; j += 1) I.push(...(s > 0 ? [at, at + j + 1, at + j] : [at, at + j, at + j + 1])); const c = P.length / 3; for (const [y, z] of [[0.0058, 0.0392], [0.0058, 0.0412], [0.0042, 0.0406]]) { P.push(s * 0.0087, y, z); C.push(2, 2, 2); B.push(0.1); } I.push(...(s > 0 ? [c, c + 2, c + 1] : [c, c + 1, c + 2])); }
  return shape(P, null, I, { color: [C, 3], bend: [B, 1] });
}
export class Fish {
  constructor(set) {
    this.all = [['#d8862a', '#f2b84e', '#d2452a'], ['#4d7f8e', '#a9ccc6', '#e08a3a']].map(([b, s, f], n) => { const u = { swim: { value: 0 }, wag: { value: 1 } }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, side: THREE.DoubleSide, envMapIntensity: 0.6 }); m.onBeforeCompile = (q) => { Object.assign(q.uniforms, u, { rings: U.rings, beat: U.beat, setAt: U.setAt, setSize: U.setSize, level: U.level, calm: U.calm, dusk: U.dusk }); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform float swim; uniform float wag; attribute float bend; varying vec3 vWorld;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed.x += 0.016 * wag * bend * bend * sin(swim - bend * 2.6);').replace('#include <project_vertex>', '#include <project_vertex>\n  vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>\n${RIPPLES}\n${WETHEAD}`).replace('#include <opaque_fragment>', `{ vec3 c = outgoingLight; ${WET} outgoingLight = c; }\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'puliya-fish'; const mesh = solid(new THREE.Mesh(fishShape(b, s, f), m)); mesh.scale.setScalar(n ? 1.15 : 1.3); set.add(mesh); return { mesh, u, n, at: V() }; });
  }
  /** `home` [x, z] where they play; `dart`: seconds since they were frightened, `come`: 0 to 1 how near they are drawn to `to`. */
  show(clock, home, { darts = [], calls = [] } = {}) {
    const way = (n, c) => { const a = c * (n ? 0.31 : -0.27) + n * 2.6, r = 0.3 + 0.1 * Math.sin(c * 0.23 + n); let x = home[0] + Math.cos(a) * r * 1.25 + 0.05 * Math.sin(c * 0.9 + n * 2), z = home[1] + Math.sin(a) * r * 0.62; for (const [to, come] of calls) { const b = c * 1.1 + n * Math.PI; x = mix(x, to[0] + Math.cos(b) * 0.13, come); z = mix(z, to[1] + Math.sin(b) * 0.1, come); } if (darts.length) { const k = Math.max(...darts.map((s) => { const d = Math.max(0, s + (c - clock)); return smooth(d / 0.5) * (1 - smooth((d - 1.6) / 2)); })); x += (n ? 0.5 : -0.45) * k; z += (n ? -0.3 : -0.2) * k; } return [x, z]; };
    for (const { mesh, u, n, at } of this.all) { const [x, z] = way(n, clock), [x2, z2] = way(n, clock + 0.12), fast = Math.hypot(x2 - x, z2 - z) / 0.12, y = Math.max(ground(x, z) + 0.045, LEVEL - 0.13 + 0.025 * Math.sin(clock * 0.6 + n * 2)); at.set(x, y, z); mesh.position.copy(at); mesh.rotation.set(0, Math.atan2(x2 - x, z2 - z), 0.08 * Math.sin(clock * 1.3 + n)); u.swim.value = clock * 8 + 3 * smooth(fast) * Math.sin(clock * 0.5); u.wag.value = 0.65 + Math.min(1.1, fast * 1.6); mesh.visible = inside(x, z) > 0.05; }
  }
}
