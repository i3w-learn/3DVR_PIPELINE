/**
 * Who lives with the queen of the pond (jalrani.js): six small silver fish that keep
 * together and each have a mind of their own, and a frog on a lotus leaf who beats
 * time (the frog of "Rain Rain Go Away", sawan-props.js).
 *
 * The small ones have no memory either: where each is, is a sum of the second.
 */
import { Frog } from './sawan-props.js';
import { thin } from './bhedbaada-light.js';
import { B } from './jalrani-fish.js';
import { FROG_LEAF } from './jalrani-green.js';
import { LEVEL, TAU, U, after, clamp, clamp01, during, mix, quiet, smooth, some, wetted } from './jalrani-stuff.js';

/** The leaves the frog knows: [x, z, how high, how he is turned]. */
export const FROG_LEAVES = [FROG_LEAF, [-0.32, -2.9, 0.012, 0.3], [-2.28, -1.72, 0.03, 1.1]];
const MANY = 6, TONES = ['#9fc3d6', '#f0b64a', '#b9d3dc', '#e88b5a', '#a7c9c0', '#ecd07a'];
/** One small fish, 1 long, looking along +z: a slim body and thin fins. */
function small() {
  const at = [], uv = [], index = [], rows = 13, n = 8, prof = [[0, 0.004], [0.03, 0.045], [0.09, 0.09], [0.18, 0.13], [0.3, 0.155], [0.42, 0.155], [0.54, 0.135], [0.64, 0.105], [0.73, 0.072], [0.8, 0.046], [0.86, 0.034], [0.9, 0.034], [0.92, 0.03], [0.93, 0.002]];
  for (let j = 0; j <= rows; j += 1) { const [s, h] = prof[j]; for (let i = 0; i <= n; i += 1) { const a = (i / n) * TAU; at.push(Math.sin(a) * h * 0.52, Math.cos(a) * h + 0.008, 0.5 - s); uv.push(s, 0.5 + 0.5 * Math.cos(a)); } }
  for (let j = 0; j < rows; j += 1) for (let i = 0; i < n; i += 1) { const a = j * (n + 1) + i, b = a + n + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const fin = (pts) => { const b = at.length / 3; for (const [x, y, z] of pts) { at.push(x, y, z); uv.push(2 + (0.5 - z), 0.5); } for (let i = 1; i < pts.length - 1; i += 1) index.push(b, b + i, b + i + 1, b, b + i + 1, b + i); };
  fin([[0, 0.01, -0.36], [0, 0.13, -0.52], [0, 0.17, -0.6], [0, 0.03, -0.5], [0, -0.03, -0.5], [0, -0.15, -0.59], [0, -0.11, -0.51]]); fin([[0, 0.14, 0.14], [0, 0.25, 0.02], [0, 0.23, -0.08], [0, 0.11, -0.12]]); fin([[0, -0.11, -0.02], [0, -0.2, -0.1], [0, -0.17, -0.16], [0, -0.08, -0.16]]); for (const s of [-1, 1]) fin([[s * 0.075, -0.02, 0.2], [s * 0.17, -0.07, 0.1], [s * 0.15, -0.1, 0.06], [s * 0.075, -0.05, 0.14]]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}

export class Court {
  constructor(el, set, pads) {
    const g = small(), beats = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('beats', beats); this.beats = beats;
    const m = new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.25, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 beats; varying vec2 vOn; varying vec3 vIn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = uv; vIn = position; float back = max(0.0, 0.32 - position.z); transformed.x += beats.y * back * back * 0.55 * sin(beats.x - back * 4.5);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vOn; varying vec3 vIn;').replace('#include <color_fragment>', `#include <color_fragment>
  { float fin = step(1.5, vOn.x), up = vOn.y; vec3 c = mix(vec3(0.86, 0.88, 0.86), diffuseColor.rgb, smoothstep(0.25, 0.7, up)); c = mix(c, diffuseColor.rgb * 0.42, smoothstep(0.78, 1.0, up)); c = mix(c, vec3(0.95, 0.78, 0.4), 0.55 * exp(-pow((up - 0.55) / 0.07, 2.0))); float sc = 0.9 + 0.1 * sin(vOn.x * 150.0) * sin(up * 40.0 + vOn.x * 75.0); c *= sc; c = mix(c, diffuseColor.rgb * 1.1, fin); vec2 e = (vec2(0.5 - vIn.z, vIn.y) - vec2(0.105, 0.03)) / 0.034; float d = length(e); if (fin < 0.5) { c = mix(c, vec3(0.95, 0.9, 0.75), smoothstep(1.15, 1.0, d)); c = mix(c, vec3(0.01), smoothstep(0.72, 0.6, d)); c = mix(c, vec3(1.0), smoothstep(0.26, 0.16, length(e - vec2(-0.2, 0.28)))); } diffuseColor.rgb = c; }`);
    }; m.customProgramCacheKey = () => 'jalrani-small'; this.mesh = quiet(new THREE.InstancedMesh(g, wetted(m, 'small'), MANY)); this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const c = new THREE.Color(); TONES.forEach((t, i) => this.mesh.setColorAt(i, c.set(t))); set.add(this.mesh); this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ';
    this.frog = new Frog(el, set); this.pads = pads; this.frog.root.scale.setScalar(1.55);
  }

  /** Where small fish `n` is. `royal` knows the queen's ways. */
  at(n, i, t, clock, royal) {
    const step = royal.plan.steps[i], m = royal.marks(step), a = some(n, 1) * TAU, b = some(n, 2) * TAU, c = clock * (0.3 + 0.12 * some(n, 3)); let x = -1.35 + 0.75 * Math.sin(c + a * 0.35) + 0.22 * Math.sin(c * 2.3 + b), y = 0.72 + 0.1 * Math.sin(c * 1.7 + b) + 0.14 * (some(n, 4) - 0.5), z = -2.35 + 0.42 * Math.cos(c * 1.1 + a * 0.35) + 0.2 * (some(n, 5) - 0.5);
    // They come with her, bow to her, swim after her when she is proud, and are gone when she is.
    const q = royal.way(i, Math.max(0, t - 0.55 - 0.13 * n)), side = (n % 2 ? 1 : -1) * (0.1 + 0.05 * n), follow = [Math.min(0.02, q[0] - Math.sin(q[3]) * (0.72 + 0.1 * n) + Math.cos(q[3]) * side), clamp(q[1] - 0.08 + 0.16 * (some(n, 6) - 0.5), 0.5, 1.0), Math.min(-1.45, q[2] - Math.cos(q[3]) * (0.72 + 0.1 * n) - Math.sin(q[3]) * side)]; let e = 0;
    if (step.act === 'hello') e = 1 - after(t, m.feet - 1.4, 1.5); if (step.act === 'queen') e = 0.9 * during(t, m.proud + 0.3, m.proud + 4.0, 0.9);
    x = mix(x, follow[0], e); y = mix(y, follow[1], e); z = mix(z, follow[2], e);
    if (step.act === 'queen') { const k = during(t, 1.2, m.proud + 0.6, 0.7), s = n - 2.5; x = mix(x, -1.28 - 0.085 * Math.abs(s) + 0.02 * Math.sin(clock * 1.3 + n), k); y = mix(y, 0.76 - 0.082 * s + 0.01 * Math.sin(clock * 1.9 + n), k); z = mix(z, -1.62 - 0.05 * (n % 3), k); }
    if (step.act === 'fear') { const k = after(t, m.fear + 0.04 * n, 0.45) * (1 - after(t, m.W + 1.2 + 0.2 * n, 2.2)); x = mix(x, -2.5 - 0.22 * n, k); y = mix(y, 0.6 + 0.06 * n, k); z = mix(z, -2.7 - 0.12 * n, k); }
    // Out of the water? They stand under her and look up; and when she is back they swim round her for joy.
    if (step.act === 'out') { const k = after(t, m.lift + 0.1 * n, 0.8) * (1 - after(t, m.round + 1.0, 1.4)), a = clock * 1.9 + (n / MANY) * TAU, glad = after(t, m.back + 0.5, 0.8); x = mix(x, mix(0.92 + 0.13 * (n - 2.5), 1.05 + 0.46 * Math.sin(a), glad), k); y = mix(y, mix(0.78 + 0.05 * (n % 3), 0.76 + 0.17 * Math.cos(a), glad), k); z = mix(z, mix(-1.42 - 0.06 * (n % 2), -1.42 - 0.02 * Math.cos(a), glad), k); }
    if (step.act === 'home' || step.act === 'together' || step.act === 'bye') { // a garland of small fish round the queen
      const [qx, qy, qz] = this.queenAt(i, t, royal); let k = 0, wide = 0.52, high = 0.24, fast = 1.1; if (step.act === 'home') k = during(t, m.stay + 0.1 * n, step.length + 9, 1.4) * (1 - 0.9 * during(t, m.kiss - 0.5, m.kiss + 0.9, 0.4)); if (step.act === 'bye') { k = 0.9 * (1 - during(t, m.leap - 1.4, m.leap + 2.0, 0.5)); } if (step.act === 'together') { const L = step.lines, D = step.at.music[1], ring = during(t, D[0] - 0.1, D[1] + 0.2, 0.9); for (const l of L) if (l.act === 'queen' || l.act === 'out') k = Math.max(k, during(t, l.from - 0.4, l.to + 0.1, 0.8)); k = Math.max(k, ring); fast = TAU / (step.beat * 8); wide = mix(0.5, 0.72, ring); high = mix(0.24, 0.13, ring); }
      const a = clock * fast + (n / MANY) * TAU, deep = step.act === 'together' ? during(t, step.at.music[1][0] - 0.1, step.at.music[1][1] + 0.2, 0.9) : 0; x = mix(x, qx + wide * Math.sin(a), k); y = mix(y, clamp(qy - 0.05 + high * Math.cos(a), 0.52, 1.04), k); z = mix(z, Math.min(-1.36, qz - 0.06 - 0.12 * Math.abs(Math.cos(a)) + 0.4 * deep * Math.cos(a)), k);
      if (step.act === 'together') for (const l of step.lines) if (l.act === 'fear') { const g = after(t, l.key + 0.04 * n, 0.45) * (1 - after(t, l.key + 1.2 + 0.06 * n, 1.0)); x = mix(x, -2.3 - 0.2 * n, g); y = mix(y, 0.62 + 0.06 * n, g); z = mix(z, -2.5 - 0.12 * n, g); } }
    // Touched they burst apart and come together again; the next time all swim one loop.
    { const q = royal.touch?.('fish', t, step); if (q && q.s < 1.6) { const o = (n / MANY) * TAU + 0.4, out = 0.24 * during(q.s, 0, 1.5, 0.4), k = TAU * smooth(q.s / 1.5); if (q.kind === 'bursts') { x += out * Math.cos(o); y = clamp(y + 0.6 * out * Math.sin(o), 0.5, 1.04); } else { x += 0.15 * Math.sin(k); y = clamp(y + 0.1 * (1 - Math.cos(k)), 0.5, 1.05); } } }
    return [x, y, z];
  }
  /** The middle of the garland follows her softly: it does not leap with her. */
  queenAt(i, t, royal) { const p = [0, 0, 0]; for (const d of [-0.5, -0.25, 0, 0.25]) { const q = royal.way(i, clamp(t + d, 0, royal.plan.steps[i].length)); p[0] += q[0] / 4; p[1] += Math.min(0.88, q[1]) / 4; p[2] += q[2] / 4; } return p; }
  /** The frog's leaps in a step: [when he leaves, from which leaf, to which]. */
  hops(step) {
    if (step.act !== 'together') return []; if (this.jumps) return this.jumps; const D = step.at.music[1], two = step.beat * 2, way = [0, 1, 0, 2, 0, 1, 0, 2, 0], list = []; for (let k = 0; k < 8; k += 1) list.push([D[0] + k * two + 0.02, way[k], way[k + 1]]); for (const l of step.lines) if (l.act === 'water') list.push([l.key + 0.05, 0, 0]); list.push([step.at.chord + 0.1, 0, 0]); return (this.jumps = list.sort((a, b) => a[0] - b[0]));
  }
  /** Where the frog is at second `t`: { x, y, z, turn, air, dip }. */
  frogAt(step, t, royal, had) {
    const leaf = (k) => FROG_LEAVES[k], long = (step.beat ?? 0.42) * 1.35, hops = [...this.hops(step)], s = had?.kind === 'hops' ? had.s : -1; if (s >= 0 && s < 1.5 && !hops.some(([u]) => Math.abs(t - s - u) < 0.6)) hops.push([t - s, null, null]); let here = 0; for (const [u, , b] of hops) if (b !== null && t >= u + long) here = b; for (const [u, a0, b0] of hops) { const k = (t - u) / long; if (k <= 0 || k >= 1) continue; const a = leaf(a0 ?? here), b = leaf(b0 ?? here), far = Math.hypot(b[0] - a[0], b[1] - a[1]), way = far > 0.1 ? Math.atan2(b[0] - a[0], b[1] - a[1]) : a[3], turn = a[3] + Math.atan2(Math.sin(way - a[3]), Math.cos(way - a[3])) * Math.sin(Math.PI * Math.min(1, k * 1.15)) ** 0.7; return { x: mix(a[0], b[0], k), y: mix(a[2], b[2], k) + 4 * (0.16 + 0.12 * far) * k * (1 - k), z: mix(a[1], b[1], k), turn, air: k, dip: 0 }; }
    let dip = 1; for (const [u] of hops) { const d = t - u - long; if (d > 0 && d < 0.9) dip += 1.4 * Math.exp(-d * 5) * Math.cos(d * 13); } const l = leaf(here); return { x: l[0], y: l[2], z: l[1], turn: l[3], air: 0, dip, here };
  }
  show(i, t, clock, royal, last, over = 1.25) {
    const step = royal.plan.steps[i], m = royal.marks(step), k = last && t < over ? smooth(t / over) : 1, get = (n, s) => { const p = this.at(n, i, s, clock + s - t, royal); if (k >= 1) return p; const q = this.at(n, last.i, last.t + s, clock + s - t, royal); return p.map((v, c) => mix(q[c], v, k)); }, { o } = this;
    for (let n = 0; n < MANY; n += 1) {
      const a = get(n, t - 0.06), b = get(n, t + 0.06), p = get(n, t), v = b.map((q, c) => (q - a[c]) / 0.12), fast = Math.hypot(...v), bow = step.act === 'queen' ? during(t, m.crown + 0.55 + 0.06 * n, m.crown + 1.9 + 0.06 * n, 0.35) : 0, faces = step.act === 'queen' ? during(t, 1.5, m.proud + 0.4, 0.5) : 0, go = smooth(fast / 0.12); let yaw = Math.atan2(v[0], v[2]); yaw += Math.atan2(Math.sin(1.45 - yaw), Math.cos(1.45 - yaw)) * Math.max(faces, 1 - go) * (faces > 0 || go < 1 ? 1 : 0);
      o.position.set(...p); o.rotation.set(-clamp(Math.atan2(v[1], Math.max(0.12, Math.hypot(v[0], v[2]))), -0.6, 0.6) * (1 - faces) + 0.62 * bow, yaw, 0); o.scale.setScalar(0.17 + 0.05 * some(n, 9)); o.updateMatrix(); this.mesh.setMatrixAt(n, o.matrix); this.beats.setXY(n, clock * (9 + 3 * some(n, 8)) + n, 0.7 + Math.min(1.1, fast * 1.4));
    } { const p = [0, 0, 0]; for (let n = 0; n < MANY; n += 1) { const q = get(n, t); q.forEach((v, c) => { p[c] += v / MANY; }); } this.middle = p; } this.mesh.instanceMatrix.needsUpdate = true; this.beats.needsUpdate = true;
    // The frog on his leaf: his throat beats time; he bows when all bow, and ducks when she is frightened.
    const had = royal.still?.('frog', t), croaks = had?.kind === 'croaks' ? during(had.s, 0, 1.2, 0.2) : 0, F = this.frogAt(step, t, royal, had), y = LEVEL + F.y + 0.012 + 0.004 * Math.sin(U.beat.value * 1.4) * (F.air ? 0 : 1), beat = step.beat ?? 0.42, on = step.lines?.length ? during(t, step.lines[0].from - 0.2, step.lines.at(-1).to + 1, 0.3) : 0, tap = on * Math.max(0, Math.cos((t / beat) * Math.PI)) ** 6; let squat = 0.5 * tap; if (step.act === 'queen') squat = Math.max(squat, 1.9 * during(t, m.crown + 0.6, m.crown + 1.9, 0.3)); if (step.act === 'fear') squat = Math.max(squat, 2.2 * during(t, m.fear, m.fear + 2.6, 0.18));
    if (this.frog.mesh && !this.fewer) { this.fewer = true; thin(this.frog.mesh, 0.055); }
    if (step.act === 'out') squat = Math.max(squat, 1.6 * during(t, m.lift + 0.2, m.back + 0.8, 0.25)); squat += 0.9 * Math.max(0, F.dip - 1) + 1.1 * croaks * Math.abs(Math.sin((had?.s ?? 0) * 8)); this.sits = F; this.frog.show({ x: F.x, y, z: F.z, turn: F.turn + 0.12 * Math.sin(clock * 0.7) * (F.air ? 0 : 1), air: F.air, squat, sings: Math.max(croaks * (0.55 + 0.45 * Math.sin((had?.s ?? 0) * 16)), tap, Math.max(0, Math.sin(clock * 0.55)) ** 6 * Math.max(0, Math.sin(clock * 9))) }, clock);
  }
  remove() { this.frog.remove(); this.mesh.dispose(); }
}
export { B, clamp01 };
