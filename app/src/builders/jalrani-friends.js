/**
 * Three small friends of the queen of the pond (jalrani.js): a slow turtle, a snail
 * who climbs a lotus stem, and two dragonflies. They come when she is at home (step
 * 6), and are made only then.
 *
 * Each is one mesh: the legs, the neck and the wings move in the shader, by numbers
 * at their corners. What they do is a sum of the second, as with all the others.
 */
import { FLOWERS } from './jalrani-green.js';
import { LEVEL, TAU, U, V, after, clamp, clamp01, during, mix, quiet, smooth, wetted } from './jalrani-stuff.js';

/** Corners, colours and what moves with what, put together piece by piece. */
class Clay {
  constructor() { this.at = []; this.color = []; this.limb = []; this.index = []; this.c = new THREE.Color(); }
  /** A skin of `rows` by `cols`: `at(u, v)` gives a place, `hue(u, v)` a colour; `limb`: [pivot x, y, z, which]. */
  skin(rows, cols, at, hue, limb = [0, 0, 0, 0], turned = false) { const b = this.at.length / 3; for (let j = 0; j <= rows; j += 1) for (let i = 0; i <= cols; i += 1) { const u = i / cols, v = j / rows; this.at.push(...at(u, v)); this.c.set(typeof hue === 'function' ? hue(u, v) : hue); this.color.push(this.c.r, this.c.g, this.c.b); this.limb.push(...limb); } for (let j = 0; j < rows; j += 1) for (let i = 0; i < cols; i += 1) { const p = b + j * (cols + 1) + i, q = p + cols + 1; this.index.push(...(turned ? [p, q, p + 1, p + 1, q, q + 1] : [p, p + 1, q, q, p + 1, q + 1])); } return this; }
  /** An egg shape about a middle. */
  egg(rows, cols, [x, y, z], [a, b, c], hue, limb) { return this.skin(rows, cols, (u, v) => { const w = u * TAU, h = v * Math.PI; return [x + a * Math.sin(h) * Math.sin(w), y + b * Math.cos(h), z + c * Math.sin(h) * Math.cos(w)]; }, hue, limb, true); }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.color, 3)); g.setAttribute('limb', new THREE.Float32BufferAttribute(this.limb, 4)); g.setIndex(this.index); g.computeVertexNormals(); return g; }
}
const TURN = 'vec3 about(vec3 p, vec3 o, vec3 a) { p -= o; float c = cos(a.x), s = sin(a.x); p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); c = cos(a.y); s = sin(a.y); p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); c = cos(a.z); s = sin(a.z); p = vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); return p + o; }';

/* --------------------------------------------------------------- the turtle -- */

/** 0.36 long, looking along +z. Limbs: 1 to 4 the legs, 5 the head. */
function turtle(u) {
  const c = new Clay(), green = '#6f7d3a', pale = '#c9bd72', dark = '#4c5a2a';
  c.egg(8, 9, [0, 0.012, 0.235], [0.047, 0.043, 0.056], (a, v) => (v > 0.62 ? pale : green), [0, 0.0, 0.13, 5]); c.skin(3, 7, (a, v) => { const w = a * TAU, r = mix(0.03, 0.036, Math.abs(v - 0.5) * 2); return [Math.sin(w) * r, mix(-0.004, 0.008, v) + Math.cos(w) * r * 0.9, mix(0.1, 0.215, v)]; }, (a) => (a > 0.3 && a < 0.7 ? pale : dark), [0, 0.0, 0.13, 5]);
  for (const s of [-1, 1]) { c.egg(5, 7, [s * 0.158, -0.022, 0.098], [0.075, 0.016, 0.036], (a, v) => (v > 0.6 ? pale : green), [s * 0.1, -0.02, 0.09, s < 0 ? 1 : 2]); c.egg(5, 7, [s * 0.125, -0.024, -0.125], [0.055, 0.014, 0.032], (a, v) => (v > 0.6 ? pale : dark), [s * 0.085, -0.02, -0.1, s < 0 ? 3 : 4]); }
  c.egg(3, 5, [0, -0.02, -0.185], [0.012, 0.009, 0.045], dark, [0, -0.02, -0.15, 0]);
  // The shell: a dome, a rim that turns up a little, a pale belly.
  c.skin(7, 16, (a, v) => { const w = a * TAU, h = v * Math.PI / 2; return [Math.sin(h) * Math.sin(w) * 0.125, Math.cos(h) * 0.092, Math.sin(h) * Math.cos(w) * 0.158 - 0.006]; }, '#ffffff', [0, 0, 0, 6], true);
  c.skin(3, 16, (a, v) => { const w = a * TAU, out = [0.96, 1.13, 1.1, 0.9][Math.round(v * 3)], y = [0.004, -0.004, -0.02, -0.03][Math.round(v * 3)]; return [Math.sin(w) * 0.125 * out, y + 0.004 * Math.cos(w * 9), Math.cos(w) * 0.158 * out - 0.006]; }, (a, v) => (v > 0.8 ? pale : '#8a7138'), [0, 0, 0, 0], true);
  c.skin(1, 12, (a, v) => { const w = a * TAU; return [Math.sin(w) * 0.115 * (1 - v), -0.03 - 0.012 * v, Math.cos(w) * 0.145 * (1 - v) - 0.006]; }, pale, [0, 0, 0, 0], true);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 limb; uniform vec4 rows; uniform vec4 head; varying vec3 vIn; varying float vLimb; ${TURN}\nvec3 moved(vec3 p) { if (limb.w > 4.5 && limb.w < 5.5) { p.z -= head.z * 0.1 * smoothstep(0.1, 0.2, p.z); p.xy *= 1.0 - 0.25 * head.z; return about(p, limb.xyz, vec3(-head.y, head.x, 0.0)); } if (limb.w > 0.5 && limb.w < 4.5) { float side = mod(limb.w, 2.0) > 0.5 ? -1.0 : 1.0, front = limb.w < 2.5 ? 1.0 : -1.0, a = sin(rows.x + (side > 0.0 ? 3.14 : 0.0) + (front > 0.0 ? 0.0 : 1.2)); p = about(p, limb.xyz, vec3(0.0, side * (0.25 + 0.55 * a * rows.y) * front, side * (-0.12 + 0.35 * cos(rows.x + (side > 0.0 ? 3.14 : 0.0)) * rows.y))); if (limb.w < 1.5) p = about(p, limb.xyz, vec3(0.0, 0.0, -rows.z)); } return p; }`).replace('#include <begin_vertex>', 'vec3 transformed = moved(position); vIn = position; vLimb = limb.w;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vIn; varying float vLimb; uniform vec4 head;').replace('#include <color_fragment>', `#include <color_fragment>
  if (vLimb > 5.5) { // the plates of the shell: each a flat field with a dark seam and growing rings
    vec2 p = vIn.xz / vec2(0.125, 0.158); float a = 9.0, b = 9.0; vec2 mid = vec2(0.0); for (int k = 0; k < 15; k += 1) { float f = float(k); vec2 q = k < 5 ? vec2(0.0, -0.86 + 0.43 * f) : vec2(k < 10 ? -0.66 : 0.66, -0.84 + 0.42 * mod(f, 5.0) + 0.0); q.x *= k < 5 ? 1.0 : 1.0 - 0.18 * abs(q.y); float d = length((p - q) * vec2(0.82, 1.0)); if (d < a) { b = a; a = d; mid = q; } else if (d < b) b = d; }
    float seam = smoothstep(0.05, 0.015, b - a), rings = 0.5 + 0.5 * sin(a * 46.0); vec3 field = mix(vec3(0.33, 0.16, 0.035), vec3(0.66, 0.4, 0.1), smoothstep(0.3, 0.02, a)); field *= 0.86 + 0.2 * rings; diffuseColor.rgb = mix(field, vec3(0.07, 0.035, 0.012), seam * 0.85); }
  else if (vLimb > 4.5) { vec3 h = vIn - vec3(0.0, 0.012, 0.235); vec2 e = vec2(h.z - 0.014, h.y - 0.014) / 0.0155; float d = length(e); if (abs(h.x) > 0.02) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.88, 0.7), smoothstep(1.12, 1.0, d)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012), smoothstep(0.84, 0.72, d)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), smoothstep(0.34, 0.22, length(e - vec2(0.18, 0.34)))); } float smile = h.y + 0.016 - 0.012 * smoothstep(0.02, 0.05, abs(h.x)) - 0.004 * smoothstep(0.03, 0.0, h.z); if (h.z > -0.004) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.06, 0.025), smoothstep(0.0032, 0.0014, abs(smile))); }
  else { float f = 0.5 + 0.5 * sin(vIn.x * 210.0) * sin(vIn.z * 190.0); diffuseColor.rgb *= 0.86 + 0.24 * f; }`);
  }; m.customProgramCacheKey = () => 'jalrani-turtle'; const mesh = quiet(new THREE.Mesh(c.done(), wetted(m, 'turtle')), true); mesh.frustumCulled = false; return mesh;
}

/* ---------------------------------------------------------------- the snail -- */

/** A garden snail, 1 long, its foot along the stem (+y is where it goes), its shell away from it (+z). */
function snail(u) {
  const c = new Clay(), rows = 26, turns = 2.4, A = '#5d3517', B = '#d9a55e'; const hue = (a, v) => (((a * 3) % 1) < 0.34 ? A : B);
  c.skin(rows, 7, (a, v) => { const w = v * TAU * turns, r = 0.032 * Math.exp(w * 0.142), fat = r * 0.66, b = a * TAU, R = r + fat * Math.cos(b); return [fat * 1.1 * Math.sin(b) + (1 - v) * 0.05, 0.02 + Math.cos(w + 2.1) * R, 0.25 + Math.sin(w + 2.1) * R]; }, hue, [0, 0, 0, 0]);
  const line = [[-0.5, 0.02], [-0.3, 0.05], [0, 0.07], [0.26, 0.075], [0.42, 0.12], [0.5, 0.2]]; c.skin(9, 7, (a, v) => { const q = v * 5, i = Math.min(4, Math.floor(q)), k = q - i, y = mix(line[i][0], line[i + 1][0], k), z = mix(line[i][1], line[i + 1][1], k), w = 0.02 + 0.075 * smooth(Math.min(1, v * 2.4)) * (v > 0.9 ? Math.sqrt(Math.max(0.02, 1 - ((v - 0.9) / 0.1) ** 2)) : 1), b = a * TAU; return [Math.cos(b) * w * 1.15, y, z + Math.sin(b) * w]; }, (a, v) => (v > 0.6 ? '#d8ac7c' : '#c08f60'), [0, 0, 0, 1], true);
  for (const s of [-1, 1]) { c.skin(2, 4, (a, v) => { const b = a * TAU, r = 0.014; return [s * (0.035 + 0.05 * v) + Math.cos(b) * r, 0.5 + 0.17 * v, 0.23 + 0.06 * v + Math.sin(b) * r]; }, '#c99a6b', [0, 0.45, 0.2, 2], true); c.egg(4, 5, [s * 0.088, 0.685, 0.295], [0.028, 0.028, 0.028], '#20130c', [0, 0.45, 0.2, 2]); }
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 limb; uniform float feels;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  if (limb.w > 1.5) { float k = clamp((position.y - 0.5) / 0.2, 0.0, 1.0); transformed.x += k * 0.03 * sin(feels * 1.7 + position.x * 9.0); transformed.y -= k * 0.05 * (0.5 + 0.5 * sin(feels * 0.9 + position.x * 20.0)); } else if (limb.w > 0.5) transformed.z += 0.008 * sin(feels * 4.0 - position.y * 16.0);'); }; m.customProgramCacheKey = () => 'jalrani-snail';
  const mesh = quiet(new THREE.Mesh(c.done(), m), true); mesh.frustumCulled = false; return mesh;
}

/* ---------------------------------------------------------- the dragonflies -- */

/** Two of them in one mesh, each 1 long, looking along +z; the wings are thin and clear. */
function flies() {
  const c = new Clay(); c.skin(7, 5, (a, v) => { const w = a * TAU, r = [0.012, 0.06, 0.068, 0.05, 0.026, 0.022, 0.026, 0.006][Math.round(v * 7)], z = [0.32, 0.27, 0.16, 0.05, -0.04, -0.3, -0.58, -0.66][Math.round(v * 7)]; return [Math.sin(w) * r, Math.cos(w) * r, z]; }, (a, v) => (v > 0.8 ? '#1b4a8f' : v > 0.35 ? '#2f86d8' : '#1c9a8f'), [0, 0, 0, 0]); for (const s of [-1, 1]) c.egg(4, 5, [s * 0.045, 0.02, 0.34], [0.05, 0.05, 0.05], '#8a2a1a', [0, 0, 0, 0]);
  for (const s of [-1, 1]) for (const [z, back] of [[0.17, 0.04], [0.06, -0.2]]) c.skin(1, 4, (a, v) => { const l = 0.62 * a, w = 0.075 * Math.sin(Math.PI * Math.min(0.97, 0.12 + 0.86 * a)); return [s * (0.03 + l), 0.05, z + back * a + (v - 0.5) * 2 * w]; }, '#dff4ff', [s * 0.03, 0.05, z, s]);
  const g = c.done(), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, side: THREE.DoubleSide, transparent: true, forceSinglePass: true, depthWrite: true }); m.onBeforeCompile = (s) => { s.uniforms.beat = U.beat; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 limb; uniform float beat; varying float vWing; varying float vOut;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWing = abs(limb.w); vOut = abs(position.x); if (vWing > 0.5) { float a = 0.42 * sin(beat * 47.0 + position.z * 9.0 + instanceMatrix[3].x * 20.0); transformed.y += abs(position.x) * a; }'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWing; varying float vOut;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  if (vWing > 0.5) { gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.95, 1.0, 1.0), 0.4); gl_FragColor.a = 0.42 + 0.3 * smoothstep(0.5, 0.62, vOut); }'); }; m.customProgramCacheKey = () => 'jalrani-fly';
  const mesh = quiet(new THREE.InstancedMesh(g, m, 2)); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return mesh;
}

const FROM = [-2.75, 0.7, -2.35, 1.2], REST = [-1.36, 0.62, -1.42, 0.95];
export class Friends {
  constructor(set) { this.set = set; this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ'; this.where = {}; }
  make() { if (this.turtle) return; this.u = { rows: { value: new THREE.Vector4() }, head: { value: new THREE.Vector4() }, feels: { value: 0 } }; this.turtle = turtle(this.u); this.snail = snail(this.u); this.flies = flies(); this.turtle.scale.setScalar(1.08); this.turtle.rotation.order = 'YXZ'; this.snail.scale.setScalar(0.105); for (const o of [this.turtle, this.snail, this.flies]) o.visible = false; this.set.add(this.turtle, this.snail, this.flies); }
  /** Where the turtle is, and what it does. */
  turtleAt(royal, i, t, clock) {
    const step = royal.plan.steps[i], m = royal.marks(step), p = { x: REST[0], y: REST[1] + 0.012 * Math.sin(clock * 0.9), z: REST[2], yaw: REST[3], pitch: 0, row: 0.45, wave: 0, hide: 0, look: 0.2 * Math.sin(clock * 0.43), nod: 0.1 * Math.sin(clock * 0.7) };
    if (step.act === 'home') { const k = smooth((t - m.stay + 0.6) / 4.4); p.x = mix(FROM[0], REST[0], k); p.y = mix(FROM[1], REST[1], k) + 0.012 * Math.sin(clock * 0.9); p.z = mix(FROM[2], REST[2], k); p.yaw = mix(FROM[3], REST[3], k); p.row = 0.45 + 0.75 * during(t, m.stay - 0.4, m.stay + 3.9, 0.6); p.nod += 0.4 * during(t, m.ring + 0.6, m.ring + 2.2, 0.4); }
    if (step.act === 'together') { const beat = (t - step.at.first) / step.beat, on = during(t, step.at.first, step.at.chord, 0.4); p.nod += 0.26 * on * Math.cos(beat * Math.PI); const D = step.at.music[1], d = during(t, D[0], D[1], 0.5); p.yaw += 0.55 * Math.sin((beat * Math.PI) / 4) * d; p.row = mix(p.row, 1.15, d); for (const l of step.lines) if (l.act === 'fear') p.hide = Math.max(p.hide, during(t, l.key, l.key + 1.7, 0.2)); p.wave = during(t, step.at.chord + 0.3, step.length + 9, 0.4); }
    if (step.act === 'bye') p.wave = during(t, m.bye, step.length + 9, 0.4) * (1 - 0.8 * during(t, m.leap - 0.3, m.leap + 1.6, 0.3)); { const q = royal.touch?.('turtle', t, step); if (q && q.s < 2) { if (q.kind === 'spins') { p.yaw += TAU * smooth(q.s / 1.8); p.row = 1.4; } else p.hide = Math.max(p.hide, during(q.s, 0, 1.95, 0.22)); } } p.wave *= 0.75 + 0.45 * Math.sin(clock * 7); return p;
  }
  show(i, t, clock, royal, last, over = 1.25) {
    const act = royal.plan.steps[i].act, here = i >= 5 || (last?.i >= 5 && t < over); if (!here) { if (this.turtle) for (const o of [this.turtle, this.snail, this.flies]) o.visible = false; return; } if (!this.turtle) this.make(); for (const o of [this.turtle, this.snail, this.flies]) o.visible = true;
    const step = i >= 5 ? i : last.i, second = i >= 5 ? t : last.t + t, m = royal.marks(royal.plan.steps[step]); let p = this.turtleAt(royal, step, second, clock); if (i >= 5 && last?.i >= 5 && t < over) { const q = this.turtleAt(royal, last.i, last.t + t, clock), k = smooth(t / over); p = Object.fromEntries(Object.keys(p).map((n) => [n, mix(q[n], p[n], k)])); } const gone = i < 5 ? smooth(t / over) : 0; p.x -= 1.4 * gone; p.z -= 0.8 * gone;
    const q = this.turtle; q.position.set(p.x, p.y, p.z); q.rotation.set(-p.pitch, p.yaw, 0.05 * Math.sin(clock * 1.3)); this.u.rows.value.set((clock * 2.6) % TAU, p.row, p.wave, 0); this.u.head.value.set(p.look, p.nod, p.hide, 0); this.where.turtle = [p.x, p.y, p.z];
    // The snail goes up its stem, a little each step.
    const f = FLOWERS[0], up = 0.05 + 0.02 * (step - 5) + 0.012 * clamp01(second / 20), lean = 0.012 * Math.sin(U.beat.value * 0.8 + f.x * 2.1 + f.z); this.snail.position.set(f.x + lean * 0.7 + 0.004, LEVEL + up, f.z + 0.012); this.snail.rotation.set(0, 0.95, 0); this.snail.scale.setScalar(0.105 * (1 - gone)); this.u.feels.value = clock % 1000;
    // Dragonflies stand in the air, dart, and stand again.
    const come = act === 'home' ? after(t, m.life - 0.6, 1.6) : 1 - gone, night = act === 'bye' ? 1 - after(t, 1.5, 2.5) : 1; for (let n = 0; n < 2; n += 1) { const T = 1.7 + 0.5 * n, a = clock / T + n * 0.4, j = Math.floor(a), k = smooth((a - j - 0.72) / 0.28), spot = (s) => [[-1.5, 1.72, -2.1], [-1.05, 1.88, -2.5], [-1.95, 1.8, -2.5], [-1.3, 1.62, -2.75], [-0.75, 1.72, -2.3]][(((s * 2 + n * 3) % 5) + 5) % 5], A = spot(j), B = spot(j + 1), x = mix(A[0], B[0], k), y = mix(A[1], B[1], k) + 0.018 * Math.sin(clock * 3.1 + n * 2), z = mix(A[2], B[2], k), way = Math.atan2(B[0] - A[0], B[2] - A[2]); this.o.position.set(mix(-3.4, x, come * night), y + 0.4 * (1 - come * night), z); this.o.rotation.set(0.25 * Math.sin(Math.PI * k), way + 0.35 * Math.sin(clock * 0.8 + n), 0); this.o.scale.setScalar(come * night > 0.02 ? 0.17 : 0.0001); this.o.updateMatrix(); this.flies.setMatrixAt(n, this.o.matrix); } this.flies.instanceMatrix.needsUpdate = true;
  }
  remove() { this.flies?.dispose(); }
}
export { V, clamp };
