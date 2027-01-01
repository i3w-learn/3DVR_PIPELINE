/**
 * Light on the pond (jalrani.js): the great ring of light in which the queen dances
 * while the music plays, and the small clay lamps that come floating by on leaves in
 * the evening. Each is made only when it is first needed.
 */
import { sprites, picture, softDot } from './finish-kit.js';
import { RING } from './jalrani-queen.js';
import { FRONT, LEVEL, TAU, U, after, clamp01, during, mix, quiet, smooth, some, waved } from './jalrani-stuff.js';

/** Where the lamps come to rest (x, z), and how large each is. The first is the great one, near the middle, that the child is asked to touch; the queen's leap goes behind it. */
export const LAMPS = [[0.2, -1.58, 2.3], [-1.16, -2.4, 1.25], [-0.52, -2.75, 1.2], [-1.72, -1.72, 1.25]];
/** Where each comes from. */
const DRIFT = [[0.3, -1.25], [-1.5, -0.3], [-0.9, -0.9], [-1.2, -0.2]];

/* ------------------------------------------------------- the ring of light -- */

function ring() {
  // Soft rays that fall into the water round her, and where they come in a faint line. (The ring itself is made of sparks and bubbles: `circling` in jalrani-spray.js.)
  const at = [], uv = [], index = [], n = 56, put = (rows, of) => { const b = at.length / 3; for (let j = 0; j < rows.length; j += 1) for (let i = 0; i <= n; i += 1) { const a = (i / n) * TAU, p = of(a, rows[j]); at.push(...p.slice(0, 3)); uv.push(i / n, p[3]); } for (let j = 0; j < rows.length - 1; j += 1) for (let i = 0; i < n; i += 1) { const p = b + j * (n + 1) + i, q = p + n + 1; index.push(p, p + 1, q, q, p + 1, q + 1); } };
  put([0, 1], (a, v) => [Math.sin(a), -0.66 * v, Math.cos(a) * 0.72, v]); put([0, 1, 2], (a, v) => { const r = 0.9 + 0.1 * v; return [Math.sin(a) * r, 0.012, Math.cos(a) * 0.72 * r, 2 + v * 0.5]; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  const u = { beat: U.beat, much: { value: 0 }, turn: { value: 0 } }, m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vOn; varying float vFace; void main() { vOn = uv; vec4 q = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelViewMatrix) * vec3(position.x * 0.72, 0.0, position.z / 0.72)); vFace = abs(dot(n, normalize(q.xyz))); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `precision highp float; varying vec2 vOn; varying float vFace; uniform float beat; uniform float much; uniform float turn;
void main() { float a = vOn.x * 6.28318, k; if (vOn.y < 1.5) { float rays = 0.55 + 0.25 * sin(a * 9.0 + turn * 2.0) + 0.2 * sin(a * 23.0 - turn * 3.1); k = pow(1.0 - vOn.y, 1.4) * rays * 0.024 * smoothstep(0.12, 0.85, vFace); } else { float v = vOn.y - 2.0; k = exp(-pow((v - 0.5) / 0.26, 2.0)) * (0.5 + 0.5 * pow(0.5 + 0.5 * sin(a * 2.0 - turn * 2.4), 2.0)) * 0.3; }
  gl_FragColor = vec4(vec3(1.0, 0.82, 0.42) * k * much, 1.0);
  #include <colorspace_fragment>
}` });
  const mesh = quiet(new THREE.Mesh(g, m)); mesh.position.set(RING[0], LEVEL, RING[1]); mesh.renderOrder = 5; mesh.frustumCulled = false; mesh.scale.set(RING[2] + 0.26, 1, RING[2] + 0.26); return mesh;
}

/* --------------------------------------------------------------- the lamps -- */

/** A small bowl of burnt clay with a lip that is pinched for the wick, oil in it, and the leaf it stands on. */
function lamp() {
  const at = [], color = [], index = [], c = new THREE.Color(), n = 18, put = (rows, tone) => { const b = at.length / 3; rows.forEach(([r, y, pinch = 0], j) => { for (let i = 0; i <= n; i += 1) { const a = (i / n) * TAU, lip = pinch * Math.exp(-(((a > Math.PI ? a - TAU : a) / 0.5) ** 2)); at.push(Math.sin(a) * r * (1 - 0.3 * lip), y + 0.004 * lip, Math.cos(a) * r * (1 + 0.42 * lip)); c.set(tone(j, a)); color.push(c.r, c.g, c.b); } }); for (let j = 0; j < rows.length - 1; j += 1) for (let i = 0; i < n; i += 1) { const p = b + j * (n + 1) + i, q = p + n + 1; index.push(p, p + 1, q, q, p + 1, q + 1); } };
  put([[0.02, 0], [0.036, 0.006], [0.054, 0.03, 0.6], [0.056, 0.037, 1], [0.05, 0.036, 1], [0.042, 0.026, 0.6], [0.0, 0.025]], (j) => ['#8a3f22', '#a4502c', '#c26a3c', '#d9854f', '#b85f34', '#e0a540', '#f2c860'][j]);
  put([[0.0, -0.006], [0.09, -0.003], [0.138, 0.005], [0.143, 0.01]], (j) => ['#7fa050', '#4f7f35', '#5d8f3c', '#86ab58'][j]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); g.setIndex(index); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIn;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vIn = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vIn;').replace('#include <opaque_fragment>', '  { float r = length(vIn.xz); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.55, 0.2) * (0.9 * exp(-r * 26.0) + 0.18 * exp(-r * 9.0)); }\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'jalrani-lamp';
  const mesh = quiet(new THREE.InstancedMesh(g, m, LAMPS.length)); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return mesh;
}
/** A flame: the shape of a drop, soft at its edge. */
const flame = () => picture(64, (x, y) => { const v = (y + 1) / 2, w = 0.62 * Math.sin(Math.PI * Math.min(1, v ** 0.62)) * (1 - 0.35 * v), d = Math.abs(x) / Math.max(0.02, w); return [1, 1, 1, clamp01((1 - smooth((d - 0.4) / 0.6)) * (v < 0.05 ? v / 0.05 : 1))]; });

export class Light {
  constructor(set) { this.set = set; this.o = new THREE.Object3D(); this.at = LAMPS.map(() => [0, -9, 0]); }
  /** Everything at once, unseen: before the lesson begins. */
  make() { this.makeRing(); this.makeLamps(); }
  makeRing() { if (this.ring) return; this.ring = ring(); this.ring.visible = false; this.set.add(this.ring); }
  makeLamps() { if (this.bowls) return; this.bowls = lamp(); this.fire = sprites(LAMPS.length * 3 + 2, flame(), { order: 6, glow: 0.5 }); this.halo = sprites(LAMPS.length * 3 + 2, softDot(48), { order: 5, glow: 1 }); for (const o of [this.bowls, this.fire.mesh, this.halo.mesh]) { o.visible = false; this.set.add(o); } }
  /** `much` 0 to 1. */
  circle(much, clock) { if (much <= 0.004) { if (this.ring) this.ring.visible = false; return; } this.makeRing(); this.ring.visible = true; const u = this.ring.material.uniforms; u.much.value = much; u.turn.value = clock % 1000; }
  /** `come` 0 to 1: how far they have floated in; `touched(n)`: the last touch of lamp n, or nothing: its flame leaps up, or it turns about itself. */
  lamps(come, clock, gold, touched) {
    if (come <= 0.004) { if (this.bowls) for (const o of [this.bowls, this.fire.mesh, this.halo.mesh]) o.visible = false; this.at.forEach((p) => { p[1] = -9; }); U.flame.value.w = 0; return; }
    this.makeLamps();
    for (const o of [this.bowls, this.fire.mesh, this.halo.mesh]) o.visible = true; this.fire.begin(); this.halo.begin(); const { o } = this;
    LAMPS.forEach(([x0, z0, big], n) => {
      const k = smooth(clamp01(come * 1.25 - n * 0.05)), x = x0 + DRIFT[n][0] * (1 - k) + 0.02 * Math.sin(clock * 0.31 + n * 2), z = z0 + DRIFT[n][1] * (1 - k), y = LEVEL + waved(x, z) + 0.006, s = clamp01(come * 4 - n * 0.2) * big, hot = touched(n), up = hot ? during(hot.s, 0, 1.8, 0.3) * (hot.kind === 'turns' ? 0.4 : 1) : 0, spun = hot?.kind === 'turns' ? TAU * smooth(hot.s / 1.7) : 0; o.position.set(x, y, z); o.rotation.set(0.02 * Math.sin(clock * 1.3 + n), n * 1.3 + 0.35 + 0.12 * Math.sin(clock * 0.2 + n) + spun, 0.02 * Math.cos(clock * 1.1 + n * 2)); o.scale.setScalar(Math.max(0.0001, s)); o.updateMatrix(); this.bowls.setMatrixAt(n, o.matrix); this.at[n] = [x, y + 0.06 * big, z];
      const flick = 1 + 0.1 * Math.sin(clock * 11 + n * 3) + 0.07 * Math.sin(clock * 17.3 + n), f = flick * s, high = 0.088 * f * (1 + 0.75 * up), sway = 0.006 * s * Math.sin(clock * 5.1 + n * 1.7), yaw = o.rotation.y, fx = x + Math.sin(yaw) * 0.05 * s, fz = z + Math.cos(yaw) * 0.05 * s, foot = y + 0.034 * s, w = 0.044 * f * (1 + 0.35 * up), lean = 0.08 * Math.sin(clock * 6 + n), glow = mix(0.35, 1, gold), wide = f / big ** 0.3;
      this.fire.add(fx + sway, foot + high * 0.46, fz + 0.006, w, high, '#ff7d14', 0.92, lean); this.fire.add(fx + sway * 0.85, foot + high * 0.39, fz + 0.009, w * 0.76, high * 0.78, '#ffc23c', 0.95, lean); this.fire.add(fx + sway * 0.6, foot + high * 0.29, fz + 0.012, w * 0.46, high * 0.52, '#fff6d2', 1, lean);
      this.halo.add(fx, y + 0.07 * s, fz + 0.01, 0.52 * wide * (1 + 0.6 * up), 0.52 * wide * (1 + 0.6 * up), '#ff9a2e', (n ? 0.4 : 0.26) * glow); this.halo.add(fx, y + 0.07 * s, fz + 0.014, 0.19 * wide, 0.19 * wide, '#ffc766', (n ? 0.45 : 0.2) * glow); this.halo.add(fx, y - 0.02 - 0.03 * up, fz + 0.12, 0.13 * wide, 0.03, '#ffb75a', 0.5 * glow);
      if (!n) U.flame.value.set(fx, foot + high * 0.5, fz + 0.05, (0.5 + 0.5 * flick) * clamp01(s) * glow * (0.85 + 0.6 * up));
    }); this.bowls.instanceMatrix.needsUpdate = true; this.fire.end(); this.halo.end();
  }
  remove() { this.fire?.dispose(); this.halo?.dispose(); this.bowls?.dispose(); }
}
export { FRONT, after, some };
