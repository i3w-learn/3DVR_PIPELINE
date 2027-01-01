/**
 * The toys of "My toys" that air is part of (pitara.js): the rubber ball, the balloon with the sun in it, the paper kite; and `Dori`, a cord that hangs and
 * swings: the balloon's string, the kite's line, the cord of the top. True metres.
 */
import { CLOTH, Form, LAC, WOOD, YARN, lac, turned } from './pitara-maal.js';
import { TAU, U, V, clamp01, mix, patch, quiet, shady, smooth, sunlit, tint } from './pitara-stuff.js';

const group = (on) => { const g = new THREE.Group(); on?.add(g); return g; };

/* ------------------------------------------------------------- the ball -- */

export const BALL = 0.130;
export class Gend {
  constructor(on) {
    this.group = group(on); this.press = group(this.group); const g = new THREE.SphereGeometry(BALL, 40, 26), m = this.stuff = new THREE.MeshStandardMaterial({ roughness: 0.34, metalness: 0, envMapIntensity: 1 });
    m.onBeforeCompile = (s) => {
      s.uniforms.grainMap = U.grain; s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nvarying vec3 vAt;'], ['#include <begin_vertex>', `#include <begin_vertex>\nvAt = position / ${BALL.toFixed(3)};`]]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>
varying vec3 vAt; uniform sampler2D grainMap;
vec3 dented(vec3 n, float h) { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); return normalize(max(abs(d), 1e-12) * n - sign(d) * (dFdx(h) * r1 + dFdy(h) * r2)); }`],
        ['#include <color_fragment>', `#include <color_fragment>
/* six fields of coloured rubber, a raised seam between each two, a cap with a star at both ends */
vec3 q = normalize(vAt); float a = atan(q.x, q.z) / 6.28318 * 6.0 + 0.5, k = floor(a), f = abs(fract(a) - 0.5) * 2.0, side = sqrt(max(0.0, 1.0 - q.y * q.y)), seam = (1.0 - f) * side, wide = fwidth(seam) + 1e-4; float w = mod(k + 6.0, 3.0);
vec3 hue = w < 0.5 ? vec3(0.60, 0.012, 0.016) : w < 1.5 ? vec3(0.86, 0.42, 0.018) : vec3(0.012, 0.115, 0.42);
float line = 1.0 - smoothstep(0.050 - wide, 0.050 + wide, seam), cap = acos(clamp(abs(q.y), 0.0, 1.0)), cw = fwidth(cap) + 1e-4, inCap = 1.0 - smoothstep(0.400 - cw, 0.400 + cw, cap);
float t = atan(q.x, q.z), s5 = abs(mod(t / 6.28318 * 5.0, 1.0) - 0.5) * 2.0, star = 0.130 + 0.165 * s5, inStar = 1.0 - smoothstep(star - cw, star + cw, cap), rim = smoothstep(0.375 - cw, 0.375 + cw, cap) * inCap;
vec3 cream = vec3(0.80, 0.70, 0.48); hue = mix(hue, cream, line); hue = mix(hue, mix(cream, vec3(0.60, 0.012, 0.016), max(inStar, rim)), inCap); diffuseColor.rgb = hue;
vec2 m1 = vec2(a * 0.5, q.y * 1.4); float rub = texture2D(grainMap, m1).g, fine = texture2D(grainMap, m1 * 5.0).b; diffuseColor.rgb *= 0.86 + 0.24 * rub; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.33, 0.24), 0.10 * smoothstep(0.55, 0.85, rub));
float dent = 0.0042 * (1.0 - smoothstep(0.018, 0.075, seam)) * (1.0 - inCap) + 0.0036 * (smoothstep(0.330, 0.375, cap) * (1.0 - smoothstep(0.400, 0.445, cap))) + 0.0013 * fine;`],
        ['#include <roughnessmap_fragment>', 'float roughnessFactor = roughness + 0.22 * (rub - 0.42) + 0.10 * (fine - 0.5);'], ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = dented(normal, dent);'],
        ['#include <opaque_fragment>', '{ float up = max(0.0, (vRoom.y - roomAt.y) * roomAt.w); vec3 wn = inverseTransformDirection(normal, viewMatrix); outgoingLight *= 1.0 - 0.66 * exp(-up * 15.0) * clamp(0.6 - 0.6 * wn.y, 0.0, 1.0); }\n#include <opaque_fragment>']]); sunlit(s);
    }; m.customProgramCacheKey = () => 'pitara-ball'; this.ball = shady(new THREE.Mesh(g, m)); this.press.add(this.ball);
  }
  /** `at`: its middle when it is round; `press`: how far it is pressed flat (0 to 0.4) against the ground, or drawn long (below 0); `turn`: a quaternion or [x, y, z]. */
  show(at, press = 0, turn = [0, 0, 0]) { const y = 1 - press, w = 1 / Math.sqrt(y); this.group.position.set(at[0], at[1] - BALL * (1 - y) * (press > 0 ? 1 : 0), at[2]); this.press.scale.set(w, y, w); if (turn.isQuaternion) this.ball.quaternion.copy(turn); else this.ball.rotation.set(...turn); }
  remove() { this.ball.geometry.dispose(); this.stuff.dispose(); }
}

/* ---------------------------------------------------------- the balloon -- */

export const BALLOON = { tall: 0.390, wide: 0.150 };
export class Gubbara {
  /** Its 0 is the knot, where the string is tied; it stands over it. */
  constructor(on, stuff) {
    this.group = group(on); const H = BALLOON.tall, R = BALLOON.wide, prof = turned([[0.0060, 0.000], [0.0085, 0.008], [0.0170, 0.020], [0.0420, 0.048], [0.0900, 0.102], [0.1330, 0.175], [R, 0.248], [0.1390, 0.318], [0.1000, 0.368], [0.0500, 0.3875], [0, H]], 4), f = new Form(0.75); f.lathe(prof, { across: 40 }); const g = f.geometry();
    const m = this.stuff = new THREE.MeshStandardMaterial({ color: '#c80a12', roughness: 0.10, metalness: 0, transparent: true, side: THREE.DoubleSide, envMapIntensity: 1.25, depthWrite: false });
    m.onBeforeCompile = (s) => {
      s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nvarying float vHigh;'], ['#include <begin_vertex>', `#include <begin_vertex>\nvHigh = position.y / ${H.toFixed(3)};`]]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying float vHigh;'], ['#include <opaque_fragment>', `
{ float face = clamp(abs(dot(normal, geometryViewDir)), 0.0, 1.0), thick = 1.0 / (0.16 + face), neck = smoothstep(0.24, 0.02, vHigh), crown = smoothstep(0.90, 1.0, vHigh); vec3 skin = diffuseColor.rgb;
/* the sun goes through both skins and glows inside: strongest on the side away from it */
#if NUM_DIR_LIGHTS > 0
vec3 L = directionalLights[0].direction; float in1 = clamp(0.35 - 0.65 * dot(normal, L), 0.0, 1.0) + 0.35 * clamp(dot(normal, L), 0.0, 1.0); outgoingLight = reflectedLight.directSpecular * 0.8 + reflectedLight.indirectSpecular * 1.35 + reflectedLight.indirectDiffuse * 1.30 + reflectedLight.directDiffuse * 0.30 + (skin * vec3(1.0, 0.75, 0.75)) * directionalLights[0].color * sunny(vRoom) * RECIPROCAL_PI * in1 * 0.55;
#endif
float spec = max(0.0, min(outgoingLight.g, outgoingLight.b) * 1.2 - 0.08); diffuseColor.a = clamp(0.66 + 0.16 * thick * 0.5 + 0.34 * neck + 0.25 * crown + spec, 0.0, 0.97); outgoingLight *= mix(1.0, 0.72, clamp((thick - 1.6) * 0.3, 0.0, 1.0)); }
#include <opaque_fragment>`]]); sunlit(s);
    }; m.customProgramCacheKey = () => 'pitara-balloon'; this.skin = shady(new THREE.Mesh(g, m), false, false); this.skin.renderOrder = 3; this.group.add(this.skin);
    // The knot, with the string tied round it.
    const k = new Form(0.75), red = tint('#a8140f'); k.lathe(turned([[0.0165, -0.0160], [0.0135, -0.0120], [0.0060, -0.0060], [0.0052, -0.0020], [0.0095, 0.0050]], 2), { across: 14, trait: [0.3, 0, 0], color: red }); k.bar(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU; return [Math.sin(a) * 0.0068, -0.0045, Math.cos(a) * 0.0068]; }), 0.0024, { ring: true, rows: 14, across: 5, kind: YARN, color: tint('#fbf3df'), trait: [0.9, 0, 0] }); this.knot = k.mesh(stuff, false); this.group.add(this.knot);
  }
  remove() { this.skin.geometry.dispose(); this.stuff.dispose(); }
}

/* ------------------------------------------------------------- the kite -- */

export const KITE = { half: 0.285, up: 0.262, down: 0.300 };
/** A patang: thin paper pasted together from coloured pieces, a straight bamboo and a bent one behind it, a small tail of paper. 0 is where the line is tied; it looks along +z, up is +y. */
export class Patang {
  constructor(on, stuff) {
    this.group = group(on); this.u = { gust: { value: 0 } }; const { half: W, up: T, down: B } = KITE, N = 18, P = [], UV = [], I = [], belly = (x, y) => -0.030 * (1 - Math.min(1, (Math.abs(x) / W) ** 1.6)) * (1 - Math.min(1, Math.abs(y) / T)) + 0.055 * (Math.abs(x) / W) ** 2 * -1;
    // Rows from the upper tip to the lower one; the edges are drawn in a little by their thread.
    for (let i = 0; i <= N; i += 1) { const k = i / N, y = mix(T, -B, k), q = y > 0 ? 1 - y / T : 1 + y / B, w = W * q * (1 + 0.10 * Math.sin(Math.PI * q) * (y > 0 ? 1 : -0.35)); for (let j = 0; j <= N; j += 1) { const x = mix(-w, w, j / N); P.push(x, y, belly(x, y)); UV.push(x / W, y / T); } } for (let i = 0; i < N; i += 1) for (let j = 0; j < N; j += 1) { const a = i * (N + 1) + j, b = a + 1, c = a + N + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const tail = P.length / 3; for (const [x, y] of [[0, -B + 0.035], [-0.062, -B - 0.075], [0.062, -B - 0.075]]) { P.push(x, y, -0.052); UV.push(x / W, y / T); } P[tail * 3 + 2] = -0.004; I.push(tail, tail + 1, tail + 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
    const m = this.stuff = new THREE.MeshStandardMaterial({ roughness: 0.62, side: THREE.DoubleSide, envMapIntensity: 0.7 }); m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { grainMap: U.grain, beat: U.beat, gust: this.u.gust }); s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nvarying vec2 vOn; uniform float beat; uniform float gust;'], ['#include <begin_vertex>', `#include <begin_vertex>
vOn = uv; { float a = abs(uv.x), low = smoothstep(-0.9, -1.35, uv.y); transformed.z += gust * (0.010 * sin(beat * 31.0 + uv.y * 7.0) * a * a + 0.034 * low * sin(beat * 23.0 + uv.x * 6.0 + uv.y * 3.0)) - gust * 0.018 * a * a; }`]]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>
varying vec2 vOn; uniform sampler2D grainMap; float cut(float d) { float w = fwidth(d) + 1e-5; return smoothstep(-w, w, d); }
vec3 dented(vec3 n, float h) { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); return normalize(max(abs(d), 1e-12) * n - sign(d) * (dFdx(h) * r1 + dFdy(h) * r2)); }`], ['#include <color_fragment>', `#include <color_fragment>
{ vec2 q = vOn; float a = abs(q.x), d = a + abs(q.y) * (q.y > 0.0 ? 1.0 : 0.873); vec3 pink = vec3(0.80, 0.020, 0.150), gold = vec3(0.95, 0.52, 0.02), green = vec3(0.02, 0.36, 0.16), blue = vec3(0.015, 0.14, 0.52);
vec3 c = mix(gold, pink, cut(q.y)); /* below two green corners, a blue heart in the middle with a gold sun in it */ c = mix(c, green, cut(-q.y - 0.02) * cut(a * 1.25 + q.y * 0.35 - 0.16)); c = mix(c, blue, cut(0.42 - d)); c = mix(c, gold, cut(0.205 - length(q * vec2(1.0, 0.92)))); c = mix(c, blue, cut(-q.y - 1.02));
/* pasted seams lie double, and are darker */ float seam = min(min(abs(q.y) + 0.9 * step(d, 0.42), abs(d - 0.42)), 9.0); c *= 1.0 - 0.30 * (1.0 - cut(seam - 0.016)); c *= 1.0 - 0.28 * cut(d - 0.955) * step(-1.02, q.y); diffuseColor.rgb = c; }
float fib = texture2D(grainMap, vOn * vec2(0.55, 0.4) + 0.2).b, fold = texture2D(grainMap, vOn.yx * vec2(0.17, 0.11) + 0.4).g; diffuseColor.rgb *= (0.91 + 0.18 * fib) * (0.86 + 0.28 * fold); float dent = 0.012 * fold + 0.0006 * fib;`], ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = dented(normal, dent);'], ['#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS > 0
{ float back = clamp(-dot(normal, directionalLights[0].direction), 0.0, 1.0); outgoingLight += diffuseColor.rgb * vec3(1.05, 1.15, 1.1) * directionalLights[0].color * sunny(vRoom) * RECIPROCAL_PI * 0.42 * back * (0.75 + 0.5 * fib); }
#endif
outgoingLight *= 0.66;
#include <opaque_fragment>`]]); sunlit(s);
    }; m.customProgramCacheKey = () => 'pitara-kite'; this.paper = shady(new THREE.Mesh(g, m), true, true); this.group.add(this.paper);
    const f = new Form(0.75), cane = tint('#e6c07e'), how = { kind: WOOD, trait: [0.4, 0, 0], color: cane, on: (u, v) => [u * 0.2, v * 0.8] }; f.bar([[0, T, -0.006], [0, 0.1, -0.034], [0, -0.1, -0.034], [0, -B, -0.006]], 0.0044, { ...how, rows: 12, across: 6 }); f.bar([[-W, 0, -0.058], [-W * 0.72, T * 0.40, -0.040], [-W * 0.36, T * 0.68, -0.026], [0, T * 0.775, -0.020], [W * 0.36, T * 0.68, -0.026], [W * 0.72, T * 0.40, -0.040], [W, 0, -0.058]], 0.0034, { ...how, rows: 24, across: 6 });
    // The bridle: a cord from two places of the straight cane through the paper to the knot of the line.
    f.bar([[0, T * 0.5, -0.024], [0, T * 0.26, 0.040], [0, 0.0, 0.074]], 0.0013, { rows: 6, across: 4, kind: YARN, color: tint('#fff6e2'), trait: [0.9, 0, 0] }); f.bar([[0, -B * 0.55, -0.022], [0, -B * 0.28, 0.034], [0, 0.0, 0.074]], 0.0013, { rows: 6, across: 4, kind: YARN, color: tint('#fff6e2'), trait: [0.9, 0, 0] }); this.canes = f.mesh(stuff); this.group.add(this.canes);
  }
  remove() { this.paper.geometry.dispose(); this.stuff.dispose(); }
}
/** The spool a kite's line is wound on: a round bobbin with a stick through it; its 0 is its middle, the stick lies along x. */
export function firki(on, stuff) {
  const f = new Form(0.75), Q = Math.PI / 2; f.at(f.put(0, 0, 0, [0, 0, Q]), () => { f.lathe(turned([[0, -0.120], [0.0075, -0.118], [0.0085, -0.100], [0.0068, -0.060]], 2), { across: 12, kind: LAC, trait: [0.18, 0, 0], color: lac('red'), tall: 5 }); f.lathe(turned([[0.0068, 0.060], [0.0085, 0.100], [0.0075, 0.118], [0, 0.120]], 2), { across: 12, kind: LAC, trait: [0.18, 0, 0], color: lac('red'), tall: 5 }); for (const s of [-1, 1]) f.lathe([[0, s * 0.052 - 0.005], [0.036, s * 0.052 - 0.005], ...turned([[0.040, s * 0.052 - 0.003], [0.040, s * 0.052 + 0.003]], 1), [0.036, s * 0.052 + 0.005], [0, s * 0.052 + 0.005]], { across: 28, kind: LAC, trait: [0.18, 0, 0], tall: 5, color: (u, v, p) => (Math.hypot(p[0], p[2]) > 0.030 ? lac('yellow') : lac('green')) }); f.lathe(turned([[0.024, -0.046], [0.029, -0.030], [0.030, 0], [0.029, 0.030], [0.024, 0.046]], 3), { across: 28, kind: YARN, trait: [0.8, 0, 0], color: tint('#f06a9a'), on: (u, v, p) => [u, p[1] / 0.0034] }); }); const m = f.mesh(stuff); on.add(m); return m;
}

/* -------------------------------------------------------------- cords -- */

const A = V(), B = V(), N = V(), M = V(), T = V();
/** A cord laid along points anew in each picture. `long`: how many points; `wide`: half as thick as it is. */
export class Dori {
  constructor(on, stuff, { long = 24, wide = 0.0018, color = '#f6ecd4', across = 5, pitch = 0.010 } = {}) {
    this.long = long; this.wide = wide; this.across = across; const n = long * (across + 1), g = this.g = new THREE.BufferGeometry(), c = tint(color), I = []; for (let i = 0; i < long - 1; i += 1) for (let j = 0; j < across; j += 1) { const a = i * (across + 1) + j, b = a + 1, d = a + across + 1, e = d + 1; I.push(a, b, e, a, e, d); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => c[i % 3]), 3)); g.setAttribute('trait', new THREE.BufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => [0.9, 0, 0, YARN][i % 4]), 4)); g.setAttribute('grain', new THREE.BufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I); this.pitch = pitch; this.mesh = shady(new THREE.Mesh(g, stuff), true, false); this.mesh.frustumCulled = false; this.mesh.visible = false; on.add(this.mesh);
  }
  hide() { this.mesh.visible = false; }
  /** `at(k)` gives [x, y, z] for k from 0 to 1. `thick`: once or more its own thickness. */
  lay(at, thick = 1) {
    const { long, across, wide } = this, p = this.g.getAttribute('position'), n = this.g.getAttribute('normal'), w = this.g.getAttribute('grain'); let s = 0; const P = Array.from({ length: long }, (_, i) => at(i / (long - 1))); N.set(0.3, 0.2, 1);
    for (let i = 0; i < long; i += 1) { A.set(...P[Math.max(0, i - 1)]); B.set(...P[Math.min(long - 1, i + 1)]); T.subVectors(B, A); if (T.lengthSq() < 1e-12) T.set(0, 1, 0); T.normalize(); N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-6) N.set(T.y, -T.x, 0.01); N.normalize(); M.crossVectors(T, N); if (i) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); for (let j = 0; j <= across; j += 1) { const a = (j / across) * TAU, c = Math.cos(a), q = Math.sin(a), k = i * (across + 1) + j, x = N.x * c + M.x * q, y = N.y * c + M.y * q, z = N.z * c + M.z * q, r = wide * thick; p.setXYZ(k, P[i][0] + x * r, P[i][1] + y * r, P[i][2] + z * r); n.setXYZ(k, x, y, z); w.setXY(k, (j / across) * 2, s / this.pitch); } }
    p.needsUpdate = n.needsUpdate = w.needsUpdate = true; this.mesh.visible = true;
  }
  remove() { this.g.dispose(); }
}
/** Between two places a cord hangs through by `sag` metres, and swings by `side` [x, z]. */
export const slack = (a, b, sag, side = [0, 0]) => (k) => { const w = 4 * k * (1 - k); return [mix(a[0], b[0], k) + side[0] * w, mix(a[1], b[1], k) - sag * w, mix(a[2], b[2], k) + side[1] * w]; };
void CLOTH; void quiet; void clamp01; void smooth;
