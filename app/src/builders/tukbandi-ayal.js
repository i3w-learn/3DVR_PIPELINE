/**
 * MANES, TAILS, FORELOCK AND BEARD of the five racers (tukbandi-janwar.js): long hair that flies. Each tress is a narrow ribbon rooted in the skin;
 * where it goes is a sum of the clock, of how fast its owner runs and of how it stands, so a pause and a photograph hold it still.
 * One net for each animal, one call. Registers nothing.
 */
import { hairTips } from './tukbandi-khaal.js';
import { COVER, TAU, mix, quiet, rgb, smooth, soften, some } from './tukbandi-hisaab.js';

const A = new THREE.Vector3(), D = new THREE.Vector3(), O = new THREE.Vector3(), P = new THREE.Vector3(), X = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Matrix4(), I4 = new THREE.Matrix4(), R = new THREE.Matrix3();
export function hairStuff() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.6, ...COVER() }), u = m.userData.u = { tips: { value: hairTips() }, warm: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tress; varying vec3 vTress;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vTress = tress;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTress; uniform sampler2D tips; uniform float warm;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  float edge_ = 1.0 - abs(vTress.x), k_ = vTress.y; vec3 h_ = texture2D(tips, vec2(vTress.x * 0.055 + vTress.z * 7.3, k_ * 0.10 + vTress.z)).rgb, f_ = texture2D(tips, vec2(vTress.x * 0.10 + vTress.z * 3.1, k_ * 0.16 + 0.4)).rgb;
  { float thin = mix(1.4, 0.10, smoothstep(0.45, 1.0, k_)), over = edge_ * thin + 0.55 * h_.r - 0.34 - 0.36 * k_ * k_, held = clamp(over / max(fwidth(over) * 1.2, 0.06) + 0.5, 0.0, 1.0); if (held < 0.05) discard; diffuseColor.a = held; }
  diffuseColor.rgb *= mix(0.66, 1.20, h_.r) * mix(0.86, 1.14, f_.g) * mix(0.72, 1.0, smoothstep(0.0, 0.25, k_));`)
      .replace('#include <opaque_fragment>', `{ float t_ = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0); outgoingLight += diffuseColor.rgb * t_ * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * 0.9; outgoingLight += diffuseColor.rgb * warm * vec3(0.5, 0.42, 0.26); }\n#include <opaque_fragment>`); soften(s);
  }; m.customProgramCacheKey = () => 'tukbandi-hair'; return m;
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

/** The tresses of the kid: a tuft between its horns and longer hairs down its neck and along its back, which the wind lifts. `m`: the marks of its shape. */
export function tresses(m) {
  const out = [], hue = ['#6f4526', '#b98552'], crest = [[0, 0.850, 0.300, 'head'], [0, 0.775, 0.262, 'neck2'], [0, 0.700, 0.200, 'neck1'], [0, 0.645, 0.110, 'chest'], [0, 0.632, -0.05, 'waist'], [0, 0.636, -0.22, 'hips']];
  for (let i = 0; i < 16; i += 1) { const a = some(i, 1) * TAU, r = 0.030 * Math.sqrt(some(i, 2)); out.push({ bone: 'head', at: [r * Math.cos(a), m.poll[1] - 0.006, m.poll[2] + 0.02 + r * Math.sin(a)], out: [0.5 * Math.cos(a), 0.7, 0.75], face: [Math.cos(a) - 0.3, 0.3, 1], long: 0.055 + 0.025 * some(i, 3), wide: 0.010, hue, fall: 0.55, stand: 0.5, fly: 0.6, wave: 0.16, late: i % 3 }); }
  for (let i = 0; i < 26; i += 1) { const u = (i + 0.5 * some(i, 4)) / 26 * 4.9 + 0.05, q = Math.floor(u), [x, y, z] = [0, 1, 2].map((c) => mix(crest[q][c], crest[q + 1][c], u - q)), side = i % 2 ? 1 : -1; out.push({ bone: crest[u - q < 0.5 ? q : q + 1][3], at: [x + side * 0.012 * some(i, 5), y - 0.006, z], out: [side * 0.5, 0.75, -0.6], face: [side, 0.5, 0], long: 0.040 + 0.018 * some(i, 6), wide: 0.010, hue: q < 3 ? hue : ['#d8c7a6', '#fbf1dc'], fall: 0.5, stand: 0.5, fly: 0.55, wave: 0.16, late: i % 4 }); }
  return out;
}
