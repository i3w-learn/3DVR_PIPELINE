/**
 * The long feathers and the two tail curls of the duck in "Rhyming words" (tukbandi-battakh.js): each is a narrow ribbon rooted in the skin;
 * where it goes is a sum of the clock and of how its owner moves, so a pause and a photograph hold it still. One net, one call. Registers nothing.
 */
import { hairTips } from './tukbandi-battakh-tan.js';
import { COVER, TAU, clamp01, mix, quiet, rgb, smooth, soften, some } from './tukbandi-battakh-stuff.js';

const A = new THREE.Vector3(), D = new THREE.Vector3(), O = new THREE.Vector3(), P = new THREE.Vector3(), X = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Matrix4(), I4 = new THREE.Matrix4(), R = new THREE.Matrix3();
export function hairStuff() {
  const m = new THREE.MeshStandardMaterial({ color: '#eceae6', vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.6, ...COVER() }), u = m.userData.u = { tips: { value: hairTips() }, warm: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tress; varying vec3 vTress;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vTress = tress;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTress; uniform sampler2D tips; uniform float warm;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  float edge_ = 1.0 - abs(vTress.x), k_ = vTress.y; vec3 h_ = texture2D(tips, vec2(vTress.x * 0.055 + vTress.z * 7.3, k_ * 0.10 + vTress.z)).rgb, f_ = texture2D(tips, vec2(vTress.x * 0.10 + vTress.z * 3.1, k_ * 0.16 + 0.4)).rgb;
  { float thin = mix(1.4, 0.10, smoothstep(0.45, 1.0, k_)), over = edge_ * thin + 0.55 * h_.r - 0.34 - 0.36 * k_ * k_, held = clamp(over / max(fwidth(over) * 1.2, 0.06) + 0.5, 0.0, 1.0); if (held < 0.05) discard; diffuseColor.a = held; }
  diffuseColor.rgb *= mix(0.66, 1.20, h_.r) * mix(0.86, 1.14, f_.g) * mix(0.72, 1.0, smoothstep(0.0, 0.25, k_));`)
      .replace('#include <opaque_fragment>', `{ float t_ = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0); outgoingLight += diffuseColor.rgb * t_ * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * 0.9; outgoingLight += diffuseColor.rgb * warm * vec3(0.5, 0.42, 0.26); }\n#include <opaque_fragment>`); soften(s);
  }; m.customProgramCacheKey = () => 'tukbandi-b-hair'; return m;
}

/**
 * `list`: tresses, each { bone, at, out (which way it leaves the skin), face (which way it shows), long, wide, hue [root, tip], fall, stand, fly, wave }. at, out, face as the animal was made.
 * `fall`: how soon its own weight takes it; `stand`: how stiff it is; `fly`: how much it goes with the wind of running.
 */
export class Ayal {
  constructor(body, list, parts = 7) {
    this.body = body; this.list = list; this.parts = parts; const n = list.length * (parts + 1) * 2, C = [], T = [], I = []; list.forEach((l, i) => { const a = rgb(l.hue[0]), b = rgb(l.hue[1]), tone = 0.86 + 0.28 * some(i, 41); for (let j = 0; j <= parts; j += 1) { const k = j / parts, c = a.map((v, q) => mix(v, b[q], smooth(k)) * tone); C.push(...c, ...c); T.push(-1, k, some(i, 42), 1, k, some(i, 42)); if (j < parts) { const o = (i * (parts + 1) + j) * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } });
    const g = this.geometry = new THREE.BufferGeometry(); for (const [name, data, size] of [['position', new Float32Array(n * 3), 3], ['normal', new Float32Array(n * 3), 3], ['color', new Float32Array(C), 3], ['tress', new Float32Array(T), 3]]) g.setAttribute(name, new THREE.BufferAttribute(data, size)); g.setIndex(I); g.getAttribute('position').setUsage(THREE.DynamicDrawUsage); g.getAttribute('normal').setUsage(THREE.DynamicDrawUsage);
    this.mesh = quiet(new THREE.Mesh(g, hairStuff()), true, false); this.material = this.mesh.material; this.mesh.frustumCulled = false; body.group.add(this.mesh);
    this.roots = list.map((l) => { const o = body.at[l.bone]; return { at: new THREE.Vector3(...l.at.map((v, c) => v - o[c])), out: new THREE.Vector3(...l.out).normalize(), face: new THREE.Vector3(...l.face).normalize() }; });
  }
  /** `wind`: 0 it stands to 1 it runs with all its might; `beat`: the phase of its stride (turns); `up`: how much the stride throws the hair up. */
  show(clock, wind = 0, beat = 0, up = 0) {
    const { body, list, roots, parts } = this, p = this.geometry.getAttribute('position'), n = this.geometry.getAttribute('normal'); I4.copy(body.group.matrixWorld).invert(); let last = null;
    list.forEach((l, i) => {
      if (l.bone !== last) { last = l.bone; M.multiplyMatrices(I4, body.joint[l.bone].matrixWorld); R.setFromMatrix4(M); }
      const r = roots[i], own = some(i, 43), seg = l.long * (0.88 + 0.24 * own) / parts, fly = l.fly * wind, bounce = up * Math.sin((beat - 0.05 * (l.late ?? 0)) * TAU); A.copy(r.at).applyMatrix4(M); O.copy(r.out).applyMatrix3(R).normalize(); N.copy(r.face).applyMatrix3(R).normalize(); D.copy(O);
      for (let j = 0; j <= parts; j += 1) {
        const k = j / parts, wave = l.wave * (0.35 + wind) * k; if (j) { const q = l.fall * (1 - fly * 0.72) / (0.25 + l.stand), t = clock * (2.2 + 5.5 * wind); if (l.feather) D.copy(O); D.x += (0.55 * wave * Math.sin(t + own * 5 - k * 4.4) + (l.feather ? 0 : 0.05 * (own - 0.5))); D.y += -q * 0.42 + fly * (0.10 + 0.30 * bounce) + 0.42 * wave * Math.sin(t * 1.17 + own * 6 - k * 5.0 + i * 0.21); D.z += -fly * (0.95 - 0.35 * k); if (l.curl) { const a = k * 5.6; D.set(O.x, Math.cos(a) * O.y - Math.sin(a) * O.z, Math.cos(a) * O.z + Math.sin(a) * O.y); } D.normalize(); if (l.stand > 1) D.lerp(O, 0.55).normalize(); A.addScaledVector(D, seg); }
        X.crossVectors(D, N); if (X.lengthSq() < 0.01) X.set(0, 0, 1); X.normalize(); const w = l.wide * (0.55 + 0.75 * Math.sin(Math.PI * Math.min(1, 0.22 + 0.60 * k))) * (1 - 0.55 * k * k), o = (i * (parts + 1) + j) * 2; P.crossVectors(X, D).normalize(); if (P.dot(N) < 0) P.negate();
        p.setXYZ(o, A.x - X.x * w, A.y - X.y * w, A.z - X.z * w); p.setXYZ(o + 1, A.x + X.x * w, A.y + X.y * w, A.z + X.z * w); n.setXYZ(o, P.x - X.x * 0.55, P.y - X.y * 0.55, P.z - X.z * 0.55); n.setXYZ(o + 1, P.x + X.x * 0.55, P.y + X.y * 0.55, P.z + X.z * 0.55);
      }
    });
    p.needsUpdate = true; n.needsUpdate = true;
  }
}

/** The tresses of each. `m`: the marks of its shape, `at`: its joints as made. */
export function tresses(name, m, at) {
  const out = [], line = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
  if (name === 'ghoda') {
    // The crest of the neck from the poll to the withers: [where, the bone it goes with]; most of it falls to its right side, where the child sees it.
    const crest = [[0, 1.772, 0.800, 'head'], [0, 1.742, 0.735, 'neck2'], [0, 1.680, 0.635, 'neck2'], [0, 1.575, 0.530, 'neck2'], [0, 1.480, 0.440, 'neck1'], [0, 1.400, 0.330, 'chest']], n = 72;
    for (let i = 0; i < n; i += 1) { const u = (i + 0.5 * some(i, 1)) / n * 4.96, q = Math.floor(u), [x, y, z] = line(crest[q].slice(0, 3), crest[q + 1].slice(0, 3), u - q), s = i % 5 === 4 ? 1 : -1, layer = some(i, 2); out.push({ bone: crest[u - q < 0.5 ? q : q + 1][3], at: [x + s * (0.006 + 0.012 * layer), y - 0.016, z], out: [s * 0.80, 0.42, -0.45 + 0.2 * layer], face: [s, 0.25, 0], long: 0.40 + 0.05 * Math.sin(u) + 0.10 * layer, wide: 0.027, hue: layer > 0.6 ? ['#8a5a2c', '#e2b878'] : ['#6b3f1c', '#c08a4c'], fall: 0.92, stand: 0.2, fly: 0.80, wave: 0.30, late: i % 7 }); }
    for (let i = 0; i < 9; i += 1) out.push({ bone: 'head', at: [0.022 * (i / 4 - 1), 1.798, 0.872], out: [0.28 * (i / 4 - 1), 0.55, 0.9], face: [0, 0.6, 1], long: 0.17 + 0.05 * some(i, 3), wide: 0.017, hue: ['#7a4a20', '#d2a062'], fall: 0.95, stand: 0.25, fly: 0.62, wave: 0.18, late: i });
    for (let i = 0; i < 44; i += 1) { const u = i / 44, b = u < 0.4 ? 1 : u < 0.75 ? 2 : 3, a = some(i, 4) * TAU, q = m.tail[b - 1], e = m.tail[b], c = line(q, e, some(i, 5)); out.push({ bone: `tail${b}`, at: [c[0] + 0.022 * Math.cos(a), c[1] + 0.012 * Math.sin(a), c[2] - 0.004], out: [0.30 * Math.cos(a), 0.10 + 0.25 * Math.sin(a), -1], face: [-0.8, 0.5, 0.2 * Math.sin(a)], long: 0.60 + 0.24 * some(i, 6), wide: 0.030, hue: some(i, 7) > 0.55 ? ['#8a5a2c', '#e6bf82'] : ['#633a1a', '#b88244'], fall: 0.70, stand: 0.25, fly: 0.86, wave: 0.24, late: i % 5 }); }
  }
  if (name === 'gadha') {
    const crest = [[0, 1.222, 0.602, 'head'], [0, 1.190, 0.530, 'neck2'], [0, 1.120, 0.440, 'neck2'], [0, 1.040, 0.350, 'neck1'], [0, 0.985, 0.260, 'chest']], n = 40;
    for (let i = 0; i < n; i += 1) { const u = (i + 0.4 * some(i, 1)) / n * 3.95, q = Math.floor(u), [x, y, z] = line(crest[q].slice(0, 3), crest[q + 1].slice(0, 3), u - q); out.push({ bone: crest[u - q < 0.5 ? q : q + 1][3], at: [x + 0.014 * (some(i, 2) - 0.5), y - 0.016, z], out: [0.4 * (some(i, 3) - 0.5), 0.85, -0.45], face: [-1, 0, 0], long: 0.070 + 0.018 * some(i, 4), wide: 0.017, hue: ['#2f2724', '#6d625b'], fall: 0.1, stand: 1.4, fly: 0.20, wave: 0.10, late: 0 }); }
    for (let i = 0; i < 18; i += 1) { const a = some(i, 5) * TAU, c = line(m.tail[4], m.tail[5], 0.2 + 0.7 * some(i, 6)); out.push({ bone: 'tail6', at: [c[0] + 0.010 * Math.cos(a), c[1], c[2] + 0.010 * Math.sin(a)], out: [0.30 * Math.cos(a), -1, 0.30 * Math.sin(a) - 0.1], face: [Math.cos(a) - 0.5, 0.2, Math.sin(a)], long: 0.17 + 0.07 * some(i, 7), wide: 0.015, hue: ['#3a312d', '#5d524b'], fall: 0.6, stand: 0.3, fly: 0.45, wave: 0.2, late: 0 }); }
  }
  if (name === 'oont') {
    for (let i = 0; i < 16; i += 1) { const a = i / 16 * TAU; out.push({ bone: 'head', at: [0.034 * Math.cos(a), m.poll[1] + 0.004, m.poll[2] + 0.030 * Math.sin(a)], out: [0.45 * Math.cos(a), 1, 0.35 * Math.sin(a) - 0.2], face: [Math.cos(a) - 0.4, 0.3, Math.sin(a)], long: 0.075 + 0.03 * some(i, 1), wide: 0.017, hue: ['#7f522b', '#b98450'], fall: 0.35, stand: 0.8, fly: 0.35, wave: 0.12, late: 0 }); }
    for (let i = 0; i < 22; i += 1) { const a = some(i, 2) * TAU, r = 0.055 * some(i, 3); out.push({ bone: 'waist', at: [r * Math.cos(a), 2.035 - r * 0.4, -0.10 + 1.2 * r * Math.sin(a)], out: [0.55 * Math.cos(a), 0.9, 0.4 * Math.sin(a) - 0.5], face: [Math.cos(a) - 0.5, 0.5, Math.sin(a)], long: 0.095 + 0.04 * some(i, 4), wide: 0.021, hue: ['#7a4d28', '#ae7a48'], fall: 0.4, stand: 0.7, fly: 0.35, wave: 0.12, late: 0 }); }
    for (let i = 0; i < 34; i += 1) { const u = i / 34, bone = u < 0.45 ? 'neck1' : 'neck2', c = u < 0.45 ? line([0, 1.205, 0.62], [0, 1.225, 0.93], u / 0.45) : line([0, 1.250, 0.985], [0, 1.560, 1.165], (u - 0.45) / 0.55), s = some(i, 5) - 0.5; out.push({ bone, at: [0.07 * s, c[1] + 0.02, c[2] - 0.01], out: [0.6 * s, -1, 0.15], face: [s > 0.2 ? 1 : -1, 0, 0.4], long: 0.13 + 0.06 * some(i, 6), wide: 0.022, hue: ['#80532c', '#b07e4c'], fall: 0.6, stand: 0.3, fly: 0.55, wave: 0.2, late: i % 4 }); }
    for (let i = 0; i < 18; i += 1) { const a = some(i, 7) * TAU, c = line(m.tail[4], m.tail[5], 0.2 + 0.7 * some(i, 8)); out.push({ bone: 'tail6', at: [c[0] + 0.010 * Math.cos(a), c[1], c[2] + 0.010 * Math.sin(a)], out: [0.30 * Math.cos(a), -1, 0.30 * Math.sin(a) - 0.1], face: [Math.cos(a) - 0.5, 0.2, Math.sin(a)], long: 0.20 + 0.07 * some(i, 9), wide: 0.017, hue: ['#5d3c22', '#94683d'], fall: 0.6, stand: 0.3, fly: 0.45, wave: 0.2, late: 0 }); }
  }
  if (name === 'bakri') for (let i = 0; i < 18; i += 1) { const a = i / 18 * TAU, r = 0.012; out.push({ bone: 'jaw', at: [r * Math.cos(a), m.chin[1] - 0.010, m.chin[2] - 0.006 + r * Math.sin(a)], out: [0.25 * Math.cos(a), -1, 0.20 * Math.sin(a) - 0.05], face: [Math.cos(a) - 0.3, 0, Math.sin(a) + 0.3], long: 0.085 + 0.030 * some(i, 1), wide: 0.0085, hue: ['#e8dcc6', '#fffaf0'], fall: 0.5, stand: 0.4, fly: 0.50, wave: 0.18, late: 0 }); } void at; void clamp01;
  if (name === 'battakh') for (let i = 0; i < 3; i += 1) out.push({ bone: 'tail2', at: [0.010 * (i - 1), 0.272, -0.222], out: [0.12 * (i - 1), 1, -0.45], face: [-1, 0, 0], long: 0.075, wide: 0.0095, hue: ['#f2ead9', '#fffdf6'], fall: 0, stand: 0.3, fly: 0, wave: 0.05, late: 0, curl: 1 });
  if (name === 'battakh') { // Her wings: feathers that lie over each other like tiles, from the shoulder to the long ones at the end.
    const path = [[0.080, 0.246, 0.098, 0.030, 0.018], [0.108, 0.226, 0.045, 0.054, 0.021], [0.113, 0.214, -0.035, 0.057, 0.020], [0.099, 0.226, -0.120, 0.040, 0.015]], cols = 6;
    for (const s of [1, -1]) for (let c = cols - 1; c >= 0; c -= 1) { const u = c / (cols - 1) * 2.96, q = Math.floor(u), [x, y, z, w, t] = line(path[q], path[q + 1], u - q), n = c === 0 ? 3 : c === cols - 1 ? 4 : 5; for (let i = 0; i < n; i += 1) { const v = (i + 0.5 * (c % 2)) / (n - 0.5) * 2 - 1, long = c < 2 ? 0.055 : c < 4 ? 0.082 : 0.108; out.push({ bone: z < 0.0 ? `wing${s > 0 ? 'L' : 'R'}2` : `wing${s > 0 ? 'L' : 'R'}1`, at: [s * (x + t * (0.62 - 0.30 * v * v) + 0.0035 * (cols - 1 - c) / cols + 0.0012 * i), y + v * w * 0.86, z + 0.010], out: [s * 0.045, 0.02 - 0.10 * v + 0.10 * (u / 3), -1], face: [s, 0.25 + 0.35 * v, 0], long, wide: 0.0150, hue: ['#efe6d6', '#fffefa'], fall: 0, stand: 2, fly: 0, wave: 0, late: 0, feather: 1 }); } }
  }
  return out;
}
