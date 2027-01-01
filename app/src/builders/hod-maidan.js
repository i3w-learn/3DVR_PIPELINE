/**
 * THE GROUND of "First, second, third: the race" (hod.js): a bank that rises gently away from the child, and on it five trodden lanes of bare earth, each a little higher than the
 * one before it, so that nobody hides another; between them narrow strips of grass with flowers; behind the last one a rope with small flags and a field of mustard. For the finish
 * the lanes have run together into one broad track.
 *
 * In the run the ground goes by under the runners: `roll` metres. Nothing is moved for that: the picture on the ground, the plants and the posts are counted on in the shader. The
 * bank on which the child stands never moves. Registers nothing.
 */
import { HIGH, LANES } from './hod-daud.js';
import { leafStuff, plant } from './hod-ped.js';
import { AIR, Heap, TAU, U, V, mix, mix3, picture, quiet, rgb, smooth, soften, some, shape } from './hod-stuff.js';

export const FIELD = { run: 1.80, end: 0.58 };
/** How high the child's own bank is: at its foot in the run, close to the track at the finish. The feet stand on it. */
export const BANK = { run: HIGH.run - 1.12, end: HIGH.end - 1.12 };
/** The grass strips: where the middle of each lies, how high the ground is behind it, and half of how wide it rises. */
const STEPS = { run: [[-4.28, LANES.bakri.y, 0.30], [-5.34, LANES.gadha.y, 0.32], [-6.60, LANES.ghoda.y, 0.42], [-8.08, LANES.oont.y, 0.50], [-9.95, FIELD.run, 0.40]], end: [[-6.20, 0.34, 0.40], [-9.9, FIELD.end, 0.5]] };
export function high(z, which = 'run') { let y = 0, was = 0; for (const [at, to, w] of STEPS[which]) { y += (to - was) * smooth((at + w - z) / (2 * w)); was = to; } return y; }
/** 1 where grass grows; the shader makes the edge ragged. */
const grassy = (z, which) => { let g = smooth((z + 2.98) / 0.30); for (const [at, , w] of STEPS[which]) g = Math.max(g, 1 - smooth((Math.abs(z - at + 0.06) - 0.02) / 0.30)); return Math.max(g, smooth((STEPS[which].at(-1)[0] + 0.1 - z) / 0.3), which === 'end' ? smooth((STEPS.end[0][0] - z) / 0.3) : 0); };

export const R = { roll: { value: 0 }, line: { value: 0 } };
const FAR = (from, thick) => `{ vec3 far_ = vSet - vEyeSet; float d_ = length(far_), k_ = 1.0 - exp(-max(0.0, d_ - ${from.toFixed(1)}) * ${thick.toFixed(4)}); vec3 a_ = airAt(vec3(far_.x, max(0.02 * d_, far_.y), far_.z) / d_); outgoingLight = mix(outgoingLight, a_ * 0.92, clamp(k_, 0.0, 0.92)); }\n#include <opaque_fragment>`;
const PLACE = '#include <project_vertex>\n  { vec4 at_ = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n  at_ = instanceMatrix * at_;\n#endif\n  vSet = ((modelMatrix * at_).xyz - setAt) / setSize; vEyeSet = (cameraPosition - setAt) / setSize; }', VARY = '#include <common>\nuniform vec3 setAt; uniform float setSize; uniform float beat; uniform float wind; uniform float roll; varying vec3 vSet; varying vec3 vEyeSet;';

function earth(still) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0 }), mitti = picture('hod_mitti.webp', { repeat: true, srgb: false }), lawn = picture('grass_color.jpg', { repeat: true }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, R, { mitti: { value: mitti }, lawn: { value: lawn } }); s.vertexShader = s.vertexShader.replace('#include <common>', VARY).replace('#include <project_vertex>', PLACE);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D mitti, lawn; uniform float roll; uniform float line; varying vec3 vSet; varying vec3 vEyeSet; vec2 lean_ = vec2(0.0); const float STRIP[4] = float[4](${STEPS.run.slice(0, 4).map(([z]) => (z + 0.06).toFixed(2)).join(', ')}); const float WIDE[4] = float[4](0.02, 0.10, 0.04, 0.16); ${AIR}`)
      .replace('#include <color_fragment>', `{ vec2 w = vec2(vSet.x${still ? '' : ' + roll'}, vSet.z); vec4 A = texture2D(mitti, w / vec2(2.1, 1.9)), B = texture2D(mitti, w.yx / 6.7 + 0.37); float wide = texture2D(mitti, w / 23.0 + 0.11).r, e_ = 1.0 - vColor.r, far = smoothstep(11.0, 26.0, -vSet.z);
  // The strips of grass between the lanes: here broad, there narrow, bent, and trodden through where hooves have crossed.
  if (vColor.b > 0.5) { float g_ = max(smoothstep(-2.98, -2.68, vSet.z), smoothstep(-9.7, -10.0, vSet.z)); for (int i = 0; i < 4; i++) { float n_ = float(i) * 1.7, x_ = w.x, a_ = sin(x_ * 0.83 + n_ * 2.1) * 0.5 + sin(x_ * 1.91 + n_ * 3.7) * 0.3 + sin(x_ * 0.37 + n_) * 0.4, b_ = sin(x_ * 0.61 + n_ * 1.3) * 0.5 + sin(x_ * 1.37 + n_ * 4.1) * 0.4 + sin(x_ * 2.9 + n_ * 2.6) * 0.25; g_ = max(g_, 1.0 - smoothstep(0.0, 0.36, abs(vSet.z - STRIP[i] + a_ * 0.13) - (WIDE[i] + b_ * 0.20))); } e_ = 1.0 - g_; } vec3 G = texture2D(lawn, w / 0.95).rgb; float tuft = texture2D(lawn, w / 3.7 + 0.2).g;
  // Ragged edges: here grass has crept into the lane, there feet have worn it off.
  float patch_ = texture2D(mitti, vec2(w.x / 9.0, w.y / 3.1) + 0.13).r - 0.5, ragged = (A.a - 0.5) * 0.6 + (B.r - 0.5) * 1.6 + (tuft - 0.4) * 0.8 + patch_ * 4.6 * (1.0 - far); float bare = smoothstep(0.30, 0.56, e_ + ragged * 0.62);
  // Trodden earth: warm brown, paler where most feet have gone, redder at its sides.
  vec3 e = mix(vec3(0.150, 0.071, 0.030), vec3(0.355, 0.205, 0.098), clamp(0.46 + (A.r - 0.5) * 1.35 + (B.r - 0.5) * 1.2 + 0.22 * (e_ - 0.6), 0.0, 1.0)); e *= mix(vec3(0.92, 0.88, 0.84), vec3(1.08, 1.06, 1.02), smoothstep(0.3, 0.7, wide)); e *= 0.72 + 0.56 * A.a;
  // Grass after the rains: olive, its tips yellow.
  float tip = clamp(G.g * 2.0 - 0.12 + (wide - 0.5) * 1.2, 0.0, 1.0); vec3 g = mix(vec3(0.052, 0.082, 0.013), vec3(0.215, 0.192, 0.038), tip) * (0.60 + 1.5 * G.g); g = mix(g, e * 0.8, 0.35 * smoothstep(0.52, 0.72, B.r)); 
  // Far out only the fields are seen: green, stubble gold, mustard yellow.
  float strip = texture2D(mitti, vec2(w.x / 160.0, w.y / 38.0) + 0.3).r; vec3 fields = mix(vec3(0.060, 0.098, 0.016), vec3(0.200, 0.150, 0.035), smoothstep(0.44, 0.58, strip)); fields = mix(fields, vec3(0.330, 0.235, 0.020), smoothstep(0.55, 0.62, texture2D(mitti, vec2(w.x / 120.0, w.y / 30.0) + 0.7).r)); g = mix(g, fields * (0.8 + 0.4 * B.a), far);
  diffuseColor.rgb = mix(g, e, bare); lean_ = ((A.gb - 0.5) * 1.5 + (B.gb - 0.5) * 0.5) * mix(0.35, 1.0, bare) * (1.0 - far);
  // Chalk across the lanes where the race begins and ends. Feet have rubbed at it.
  float across = smoothstep(0.075, 0.050, abs(w.x - line + 0.03 * (B.r - 0.5))) * mix(0.55, 1.0, smoothstep(0.25, 0.65, e_)) * step(-9.8, w.y) * step(w.y, -3.2); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.58, 0.50), 0.88 * across * smoothstep(0.30, 0.52, A.a + 0.25 * bare)); }`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(inverseTransformDirection(normal, viewMatrix) + vec3(-lean_.x, 0.0, -lean_.y) * 0.85), 0.0)).xyz);')
      .replace('#include <opaque_fragment>', FAR(15, 0.013)); soften(s);
  }; m.customProgramCacheKey = () => `hod-earth-${still}`; return m;
}

/** Things that stand along the track and go by with it: their place is counted round and round in the shader. `over`: how long the round is. */
export function goingBy(m, key, over, { from = 15, thick = 0.013, sway = 0 } = {}) {
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, R); s.vertexShader = s.vertexShader.replace('#include <common>', VARY).replace('#include <begin_vertex>', `#include <begin_vertex>\n${sway ? `  { float w_ = position.y * position.y * ${sway.toFixed(2)}; transformed.x += w_ * (sin(beat * 2.1 + instanceMatrix[3].x * 1.7 + instanceMatrix[3].z) - 0.6) * wind; }` : ''}`)
    .replace('#include <project_vertex>', `#ifdef USE_INSTANCING\n  float round_ = floor((instanceMatrix[3].x - roll) / ${over.toFixed(1)} + 0.5) * ${over.toFixed(1)};\n  vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0); mvPosition.x -= roll + round_;\n#else\n  vec4 mvPosition = vec4(transformed, 1.0);\n#endif\n  vSet = ((modelMatrix * mvPosition).xyz - setAt) / setSize; vEyeSet = (cameraPosition - setAt) / setSize; mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`).replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n#if defined(USE_SHADOWMAP) && defined(USE_INSTANCING)\nworldPosition.x -= roll + round_;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vSet; varying vec3 vEyeSet; ${AIR}`).replace('#include <opaque_fragment>', FAR(from, thick)); soften(s); }; m.customProgramCacheKey = () => `hod-by-${key}`; return m;
}

export class Maidan {
  constructor(set) {
    this.set = set; const mat = this.mat = earth(false), rest = this.rest = earth(true); this.ground = {}; this.things = [];
    for (const which of ['run', 'end']) {
      const zs = [-1.2, -2.1, -2.6, -2.8, -2.98, -3.1, -3.3]; for (const [at, , w] of STEPS[which]) for (const k of [1.9, 1.35, 1, 0.66, 0.33, 0, -0.33, -0.66, -1, -1.35, -1.9]) zs.push(at + k * w); zs.push(-11.4, -12.6, -14.5, -18, -24, -34, -50, -80, -130); if (which === 'end') zs.push(-5, -4); zs.sort((a, b) => b - a); const xs = []; for (let i = -14; i <= 14; i += 1) xs.push(Math.sign(i) * (Math.abs(i) * 1.1 + (Math.abs(i) / 14) ** 4 * 110)); const P = [], C = [], I = []; zs.forEach((z, j) => xs.forEach((x, i) => { P.push(x, high(z, which), z); C.push(grassy(z, which), some(i * 7 + j, 3), which === 'run' ? 1 : 0); if (i < xs.length - 1 && j < zs.length - 1) { const k = j * xs.length + i, l = k + xs.length; I.push(k, k + 1, l, k + 1, l + 1, l); } }));
      const g = new THREE.Mesh(shape(P, null, I, { color: [C, 3] }), mat); quiet(g, true, false); g.frustumCulled = false; set.add(g); this.ground[which] = g;
    }
    { // The bank of the child, and the field behind it: they never move.
      const P = [], C = [], I = [], rs = [0, 0.7, 1.2, 1.6, 2.0, 2.4, 3.2, 5, 9, 16, 30, 60, 130], n = 40; rs.forEach((r, j) => { for (let i = 0; i <= n; i += 1) { const a = i / n * TAU, x = Math.cos(a) * r * (r < 3 ? 1.25 : 1), z = Math.sin(a) * r; let y = (1 - smooth((r - 0.95) / 1.25)); if (z < -2.2) y = -0.6; P.push(x, y, z); C.push(1, 0.35 + 0.5 * some(i + j * 41, 4), 0); if (i < n && j < rs.length - 1) { const k = j * (n + 1) + i, l = k + n + 1; I.push(k, k + 1, l, k + 1, l + 1, l); } } }); const g = shape(P, null, I, { color: [C, 3] }); this.bank = quiet(new THREE.Mesh(g, rest), true, false); set.add(this.bank);
    }
    this.tufts(); this.fence(); this.show('run');
  }
  /** Grass and small flowers on the strips and at the foot of the child's bank; the field of mustard behind the rope. One picture, one call. */
  tufts() {
    const names = ['grass', 'dry', 'white', 'pink', 'mustard', 'green'], at = { grass: [0, 0.75, 0.25, 0.25], dry: [0.25, 0.75, 0.25, 0.25], white: [0.5, 0.75, 0.25, 0.25], pink: [0.75, 0.75, 0.25, 0.25], mustard: [0, 0, 0.5, 0.25], green: [0.5, 0, 0.5, 0.25] }; void names; this.by = {}; const over = 36;
    for (const which of ['run', 'end']) {
      const list = [], add = (name, x, z, tall, wide, light) => list.push({ cell: at[name], x, y: high(z, which) - 0.02, z, tall, wide, light }), kind = (i, own) => { const k = some(i, own); return k < 0.66 ? 'grass' : k < 0.72 ? 'dry' : k < 0.85 ? 'white' : 'pink'; };
      STEPS[which].forEach(([z, , w], q) => { const n = which === 'run' ? 104 : 80; for (let i = 0; i < n; i += 1) { const g = Math.floor(i / 3) * 3, x = (g + 1.2 + 2.6 * (some(i, 33 + q) - 0.5) + 2 * some(g, 34 + q)) / n * over - over / 2, name = kind(i, 41 + q), l = (name === 'grass' ? 0.19 : 0.23) * (0.75 + 0.55 * some(i, 51 + q)); add(name, x, z - w * 0.30 + (some(i, 42 + q) - 0.5) * w * 1.3, l, l * 1.25, 0.80 + 0.4 * some(i, 61 + q)); } });
      /* a few in the trodden earth itself */ if (which === 'run') for (let i = 0; i < 46; i += 1) { const l = 0.09 + 0.08 * some(i, 91), lane = [-3.5, -4.8, -5.95, -7.3, -8.95][i % 5]; add(some(i, 92) < 0.7 ? 'grass' : 'dry', (i + some(i, 93)) / 46 * over - over / 2, lane + (some(i, 94) - 0.5) * 0.7, l, l * 1.6, 0.85 + 0.3 * some(i, 95)); }
      for (let i = 0; i < 60; i += 1) { const l = 0.13 + 0.10 * some(i, 73); add(kind(i, 75), (i + some(i, 72)) / 60 * over - over / 2, -2.86 + 0.20 * some(i, 71), l, l * 1.2, 0.85 + 0.3 * some(i, 74)); }
      for (let i = 0; i < 66; i += 1) { const row = i % 3, z = STEPS[which].at(-1)[0] - 0.75 - 0.75 * row; add(some(i, 81) < 0.78 ? 'mustard' : 'green', (Math.floor(i / 3) + 0.33 * row + 0.3 * some(i, 82)) / 22 * over - over / 2, z, 0.62 + 0.20 * some(i, 83), 2.0, 0.82 + 0.3 * some(i, 84)); }
      const g = plant('grass', 1), T = g.getAttribute('uv'); for (let i = 0; i < T.count; i += 1) T.setXY(i, i % 2, (i >> 1) % 2); g.setAttribute('cell', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((o) => o.cell)), 4));
      const stuff = leafStuff('by', { from: 15, thick: 0.013, vertex: (s) => { s.uniforms.roll = R.roll; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cell; uniform float roll;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n#ifdef USE_SHADOWMAP\nworldPosition.x -= roll + round_;\n#endif').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = cell.xy + (uv * 0.985 + 0.0075) * cell.zw;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x += position.y * position.y * 0.16 * (sin(beat * 2.1 + instanceMatrix[3].x * 1.7 + instanceMatrix[3].z) - 0.4) * wind;'); const a = s.vertexShader.indexOf('#include <project_vertex>'), b = s.vertexShader.indexOf('vEyeSet = (cameraPosition - setAt) / setSize; }', a) + 'vEyeSet = (cameraPosition - setAt) / setSize; }'.length; s.vertexShader = `${s.vertexShader.slice(0, a)}float round_ = floor((instanceMatrix[3].x - roll) / ${over.toFixed(1)} + 0.5) * ${over.toFixed(1)}; vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0); mvPosition.x -= roll + round_; vSet = ((modelMatrix * mvPosition).xyz - setAt) / setSize; vEyeSet = (cameraPosition - setAt) / setSize; mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;${s.vertexShader.slice(b)}`; } });
      const m = new THREE.InstancedMesh(g, stuff, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), c = new THREE.Color(); list.forEach((o, i) => { M.compose(V(o.x, o.y, o.z), Q.setFromEuler(E.set(0, (some(i, 31) - 0.5) * (o.wide > 1 ? 0.3 : 1.2), 0)), V(o.wide, o.tall, o.wide)); m.setMatrixAt(i, M); m.setColorAt(i, c.setRGB(o.light * (1 + 0.12 * (some(i, 32) - 0.3)), o.light, o.light * 0.92)); }); m.frustumCulled = false; quiet(m, true, false); this.set.add(m); this.things.push(m); this.by[which] = [m];
    }
  }
  /** A low rope on short posts with small coloured flags, behind the last lane. */
  fence() {
    const h = new Heap(), wood = [rgb('#7a5232'), rgb('#a97a4c')], span = 2.2; h.tube([[0, 0, 0, 0.034], [0, 0.30, 0, 0.031], [0, 0.62, 0, 0.030], [0, 0.64, 0, 0.004]], 6, (u, v) => mix3(wood[0], wood[1], v)); const sag = (k) => 0.56 - 0.15 * 4 * k * (1 - k); { const line = []; for (let i = 0; i <= 8; i += 1) line.push([i / 8 * span, sag(i / 8), 0, 0.009]); h.tube(line, 3, rgb('#cdb282')); } ['#c8483c', '#e8a93a', '#3f8a8c', '#e9dcc0', '#d8784a', '#6f8f4a'].forEach((c, i) => { const x = (i + 0.5) / 6 * span, y = sag(x / span), hue = rgb(c), o = h.size; h.P.push(x - 0.085, y, 0.004, x + 0.085, y, 0.004, x, y - 0.19, 0.03); h.N.push(0, 0.1, 1, 0, 0.1, 1, 0, 0.1, 1); h.C.push(...hue, ...hue, ...hue); h.T.push(0, 0, 0, 0, 0, 0); h.I.push(o, o + 2, o + 1); });
    const g = h.done(); for (const which of ['run', 'end']) { const n = 15, m = new THREE.InstancedMesh(g, goingBy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), 'fence', n * span), n), M = new THREE.Matrix4(), z = which === 'run' ? -9.95 : -9.9; for (let i = 0; i < n; i += 1) m.setMatrixAt(i, M.makeTranslation((i - 7) * span, high(z, which) - 0.03, z)); m.frustumCulled = false; quiet(m, true, false); this.set.add(m); this.things.push(m); this.by[which].push(m); }
  }
  /** `bank`: in a headset [where the child stands, how high its bank is there]. */
  show(which, bank) { this.bank.position.x = bank ? bank[0] : 0; this.bank.scale.y = bank ? bank[1] : BANK[which]; if (this.which === which) return; this.which = which; for (const w of ['run', 'end']) { this.ground[w].visible = w === which; this.by[w].forEach((m) => { m.visible = w === which; }); } }
  remove() { for (const m of [...this.things, ...Object.values(this.ground), this.bank]) { m.geometry.dispose(); m.material.dispose(); m.dispose?.(); m.removeFromParent(); } }
}
