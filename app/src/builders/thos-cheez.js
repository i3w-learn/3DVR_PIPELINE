/**
 * The real things of "3D shapes" (thos.js): a dice, a gift box with a bow, a ball, a drum and a party hat, each exactly as large as its block.
 *
 * Each is ONE net with one stuff, which knows by `kind` what it is made of: resin with hollow dots, printed paper, satin ribbon, rubber, lacquered wood, skin,
 * rope, foil. The dots of the dice: what lies opposite adds up to seven. Registers nothing.
 */
import { CUT, E, FORM, GRAIN, block, coneNet, cutIs, cylinderNet, sphereNet, turnedNet, woodNoise } from './thos-lakdi.js';
import { TAU, V, softWhite, clamp01, mix, rgb, smooth, soften, solid, spotted } from './thos-stuff.js';

export const STUFF = { resin: 1, paper: 2, satin: 3, rubber: 4, lacquer: 5, skin: 6, rope: 7, foil: 8, hat: 9, plain: 10, icing: 11, flame: 12, dough: 13, brick: 14, peel: 15, wafer: 16 };
/** What the faces of the dice show: +x -x, +y -y, +z -z. */
export const PIPS = [3, 4, 5, 2, 1, 6];

/** Puts many small nets into one. */
export class Ganth {
  P = []; N = []; F = []; W = []; C = []; K = []; I = [];
  /** `g`: a net; `m`: where it goes. */
  add(g, kind, hue = '#ffffff', m = null) {
    const o = this.P.length / 3, p = g.getAttribute('position'), n = g.getAttribute('normal'), f = g.getAttribute('face'), w = g.getAttribute('spotAt') ?? g.getAttribute('uv'), c = typeof hue === 'string' ? rgb(hue) : hue, a = V(), nm = m ? new THREE.Matrix3().getNormalMatrix(m) : null;
    for (let i = 0; i < p.count; i += 1) { a.fromBufferAttribute(p, i); if (m) a.applyMatrix4(m); this.P.push(a.x, a.y, a.z); a.fromBufferAttribute(n, i); if (nm) a.applyMatrix3(nm).normalize(); this.N.push(a.x, a.y, a.z); this.F.push(f ? f.getX(i) : 0); this.W.push(w ? w.getX(i) : 0, w ? w.getY(i) : 0); this.C.push(...c); this.K.push(STUFF[kind]); }
    const I = g.index; for (let i = 0; i < I.count; i += 1) this.I.push(o + I.getX(i)); g.dispose(); return this;
  }
  /** A band of cloth along a line: `line(k)` gives [place, across, out of the face], `wide` metres; it has two sides and a little body. */
  band(line, wide, n, kind, hue, across = 6) {
    const o = this.P.length / 3, c = rgb(hue); for (let i = 0; i <= n; i += 1) { const k = i / n, [p, a, u] = line(k), w = typeof wide === 'function' ? wide(k) : wide; for (let j = 0; j <= across; j += 1) { const q = (j / across) * 2 - 1, d = 0.07 * w * (1 - q * q); this.P.push(p[0] + a[0] * q * w / 2 + u[0] * d, p[1] + a[1] * q * w / 2 + u[1] * d, p[2] + a[2] * q * w / 2 + u[2] * d); this.N.push(0, 0, 0); this.F.push(0); this.W.push(q, k); this.C.push(...c); this.K.push(STUFF[kind]); } }
    const from = this.I.length; for (let i = 0; i < n; i += 1) for (let j = 0; j < across; j += 1) { const k = o + i * (across + 1) + j, l = k + across + 1; this.I.push(k, k + 1, l, k + 1, l + 1, l); }
    const N = this.N, A = V(), B = V(), D = V(), at = (i, v) => v.set(this.P[i * 3], this.P[i * 3 + 1], this.P[i * 3 + 2]); for (let i = from; i < this.I.length; i += 3) { const t = [this.I[i], this.I[i + 1], this.I[i + 2]]; at(t[0], A); at(t[1], B).sub(A); at(t[2], D).sub(A); B.cross(D); for (const q of t) { N[q * 3] += B.x; N[q * 3 + 1] += B.y; N[q * 3 + 2] += B.z; } }
    for (let i = o; i < this.P.length / 3; i += 1) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l; } return this;
  }
  done() { const g = new THREE.BufferGeometry(); for (const [n, l, k] of [['position', this.P, 3], ['normal', this.N, 3], ['face', this.F, 1], ['spotAt', this.W, 2], ['color', this.C, 3], ['kind', this.K, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, k)); g.setIndex(this.I); return g; }
}

/** The stuff of all real things. */
export function asliStuff() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, envMapIntensity: 0.75, side: THREE.DoubleSide }), u = m.userData.u = { wood3: { value: woodNoise() }, spots: { value: spotted() }, pips: { value: PIPS }, glow: { value: 0 }, ...cutIs() };
  m.onBeforeCompile = (s) => { softWhite(s);
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float face; attribute float kind; attribute vec2 spotAt; varying vec3 vOwn; varying vec3 vOut; varying vec2 vSpot; flat varying int vFace; flat varying int vKind;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vOwn = position; vOut = normal; vSpot = spotAt; vFace = int(face + 0.5); vKind = int(kind + 0.5);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GRAIN}\n${CUT.vary}\nuniform sampler2D spots; uniform float pips[6]; uniform float glow; varying vec3 vOwn; varying vec3 vOut; varying vec2 vSpot; flat varying int vFace; flat varying int vKind; float gRough = 0.5; float gHigh = 0.0; vec2 gTilt = vec2(0.0); float gSoft = 0.0; vec3 gOwn = vec3(0.0);
vec3 panelOf(float i) { return i < 0.5 ? vec3(0.72, 0.045, 0.035) : i < 1.5 ? vec3(0.74, 0.66, 0.50) : i < 2.5 ? vec3(0.055, 0.22, 0.62) : i < 3.5 ? vec3(0.86, 0.47, 0.035) : i < 4.5 ? vec3(0.74, 0.66, 0.50) : vec3(0.12, 0.42, 0.11); }
float dotAt(vec2 p, vec2 a, float r, inout vec2 tilt) { vec2 q = p - a; float d = length(q), w = fwidth(p.x) + fwidth(p.y) + 0.0004, k = 1.0 - smoothstep(r - w, r + w * 0.3, d); tilt += q / r * k; return k; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { ${CUT.test}
  vec3 c = diffuseColor.rgb, big = texture2D(spots, vOwn.xy * 1.7 + vOwn.z * 0.9).rgb, fine = texture2D(spots, vOwn.xy * 9.0 + vOwn.z * 7.0).rgb;
  if (vKind == 1) { float n = pips[vFace], k = 0.0, a = 0.066, r = n < 1.5 ? 0.034 : 0.0225; vec2 p = vSpot; if (n == 1.0 || n == 3.0 || n == 5.0) k += dotAt(p, vec2(0.0), r, gTilt); if (n > 1.5) k += dotAt(p, vec2(-a, a), r, gTilt) + dotAt(p, vec2(a, -a), r, gTilt); if (n > 3.5) k += dotAt(p, vec2(a, a), r, gTilt) + dotAt(p, vec2(-a, -a), r, gTilt); if (n > 5.5) k += dotAt(p, vec2(-a, 0.0), r, gTilt) + dotAt(p, vec2(a, 0.0), r, gTilt);
    c *= mix(0.95, 1.03, big.r); c = mix(c, vec3(0.040, 0.020, 0.030), k); gRough = mix(0.26, 0.34, k); gSoft = 1.0 - k; }
  else if (vKind == 2) { vec2 p = vSpot / 0.060 + vec2(0.5); float w = fwidth(p.x) + fwidth(p.y), row = floor(p.y); p.x += 0.5 * mod(row, 2.0); vec2 q = (fract(p) - 0.5); float d = length(q), k = 1.0 - smoothstep(0.21 - w, 0.21 + w, d); c = mix(c, vec3(0.78, 0.66, 0.44), k); c *= mix(0.92, 1.05, big.g); gHigh = (big.g * 0.0022 + fine.r * 0.0004);
    if (vFace < 2) { /* the paper is folded over the two ends */ vec2 e = vSpot; float l = abs(abs(e.x) - (0.130 - abs(e.y)) ) ; float side = smoothstep(0.0, 0.010, l); c *= mix(0.72, 1.0, side) * (abs(e.x) > 0.130 - abs(e.y) ? 0.93 : 1.0); } gRough = 0.42; }
  else if (vKind == 3) { float t = 0.5 + 0.5 * sin(vSpot.x * 90.0); c *= mix(0.93, 1.05, t) * (1.0 - 0.22 * smoothstep(0.80, 0.96, abs(vSpot.x))); gRough = 0.36; }
  else if (vKind == 4) { float a = atan(vOwn.x, vOwn.z) / 6.2831853 * 6.0 + 0.5, i = mod(floor(a), 6.0), f = abs(fract(a) - 0.5), up = abs(vOwn.y) / ${FORM.sphere.toFixed(4)}, flatr = max(0.02, sqrt(max(0.0, 1.0 - up * up))); float next_ = mod(i + (fract(a) > 0.5 ? 1.0 : -1.0) + 6.0, 6.0), edge_ = (0.5 - f) * flatr * 0.9, wide_ = 1.4 * (fwidth(vOwn.x) + fwidth(vOwn.y) + fwidth(vOwn.z)) / 0.145 * 0.5 + 0.0005; c = mix(panelOf(i), panelOf(next_), 0.5 * (1.0 - smoothstep(0.0, wide_, edge_)));
    float seam = (0.5 - f) * flatr * 0.9, cap = smoothstep(0.972, 0.975, up); c = mix(c, vec3(0.78, 0.70, 0.54), cap); float soft_ = 0.0065 + 1.5 * min(0.02, fwidth(vOwn.x) + fwidth(vOwn.y) + fwidth(vOwn.z)), line = (1.0 - smoothstep(0.0, soft_, seam)) * 0.0065 / soft_; line = max(line * (1.0 - cap), 1.0 - smoothstep(0.002, 0.006, abs(up - 0.974))); gHigh = -0.0022 * line + fine.b * 0.00018; c *= 1.0 - 0.5 * line; c *= mix(0.94, 1.04, big.r); gRough = mix(0.30, 0.44, fine.r); }
  else if (vKind == 5) { vec3 g = grainAt(vec3(vOwn.y, atan(vOwn.x, vOwn.z) * 0.112, 0.0), vec2(0.0, -0.12), 52.0); c = mix(c * 1.20, c * 0.48, clamp(0.60 * g.x + 0.4 * (g.y - 0.4), 0.0, 1.0)) * mix(0.86, 1.1, big.r); gRough = 0.30; gHigh = g.x * 0.0002; }
  else if (vKind == 6) { float d = length(vSpot); c *= mix(0.84, 1.06, big.r) * mix(0.92, 1.05, fine.g); c = mix(c, c * vec3(0.66, 0.55, 0.44), 0.55 * (1.0 - smoothstep(0.018, 0.075, d + 0.03 * (big.g - 0.5)))); c *= 1.0 - 0.28 * smoothstep(0.085, 0.108, d); gRough = 0.62; gHigh = fine.g * 0.0006; }
  else if (vKind == 7) { float t = fract(vSpot.y * 1.0 + vSpot.x); c *= mix(0.62, 1.12, sin(t * 3.14159)); gRough = 0.9; gHigh = 0.0012 * sin(t * 3.14159); }
  else if (vKind == 8) { c *= mix(0.80, 1.16, fine.b); gRough = 0.26; gHigh = fine.b * 0.0008; }
  else if (vKind == 9) { float a = atan(vOwn.x, vOwn.z) / 6.2831853, h = vOwn.y / ${FORM.cone[1].toFixed(3)} + 0.5, t = a * 2.0 + h * 2.3, f = fract(t), w = fwidth(h) * 2.4 + 0.004 / max(0.03, 1.0 - h); f = abs(f - 0.5); c = mix(c, vec3(0.70, 0.050, 0.060), smoothstep(0.25 + w, 0.25 - w, f)); c = mix(c, vec3(0.80, 0.70, 0.50), smoothstep(0.045 + w, 0.045 - w, abs(f - 0.27))); c *= mix(0.94, 1.04, big.g); if (!gl_FrontFacing) c = vec3(0.50, 0.42, 0.32); gRough = 0.40; gHigh = fine.r * 0.0003; }
  else if (vKind == 11) { c *= mix(0.94, 1.04, big.g); gRough = 0.46; gSoft = 1.0; gHigh = big.g * 0.001; }
  else if (vKind == 14) { float a = texture2D(spots, vSpot * 11.0 + 0.3).b, b = texture2D(spots, vSpot * 3.1).g; c *= mix(0.68, 1.20, a) * mix(0.82, 1.12, b); gRough = 0.94; gHigh = a * 0.0028 + b * 0.002; }
  else if (vKind == 15) { float a = texture2D(spots, vec2(atan(vOwn.x, vOwn.z) * 2.2, vOwn.y * 19.0)).b; c *= mix(0.88, 1.06, a) * mix(0.94, 1.04, big.r); gRough = 0.40; gHigh = a * 0.0016; }
  else if (vKind == 16) { float a = atan(vOwn.x, vOwn.z) * 2.2282, h = vOwn.y * 34.0, u = abs(fract(a + h * 0.5) - 0.5), v = abs(fract(a - h * 0.5) - 0.5), g = max(smoothstep(0.40, 0.47, u), smoothstep(0.40, 0.47, v)); c *= mix(0.72, 1.12, g) * mix(0.84, 1.1, big.g); gRough = 0.8; gHigh = g * 0.0016; }
  else if (vKind == 13) { c *= mix(0.84, 1.10, big.r) * mix(0.90, 1.08, fine.g); gRough = 0.86; gHigh = fine.g * 0.0009 + big.g * 0.002; }
  diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', `{ vec3 a_ = dFdx(-vViewPosition), b_ = dFdy(-vViewPosition), r1 = cross(b_, normal), r2 = cross(normal, a_); float det = dot(a_, r1); vec3 grad = sign(det) * (dFdx(gHigh) * r1 + dFdy(gHigh) * r2); normal = normalize(abs(det) * normal - grad);
  if (gTilt != vec2(0.0)) { vec2 sx = dFdx(vSpot), sy = dFdy(vSpot); float d_ = sx.x * sy.y - sx.y * sy.x; vec3 Tx = (a_ * sy.y - b_ * sx.y) / d_, Ty = (b_ * sx.x - a_ * sy.x) / d_; normal = normalize(normal - 0.75 * (gTilt.x * normalize(Tx) + gTilt.y * normalize(Ty))); } }`)
      .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * (glow * 0.35 + gSoft * 0.05); if (vKind == 12) outgoingLight = diffuseColor.rgb * 1.3; { float cut_ = cut.y * ((cutTurn * vOwn).y - cut.x); ${CUT.glow} } outgoingLight = outgoingLight / (1.0 + max(vec3(0.0), outgoingLight - 0.60) * 0.62);\n#include <opaque_fragment>`); soften(s);
  }; m.customProgramCacheKey = () => 'thos-asli'; return m;
}

const M = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? V(s, s, s) : V(...s));
/** A round rope along a line of places. */
export function rope(G, line, r, kind, hue, { sides = 5, twist = 40 } = {}) {
  const at = line.map((p) => V(...p)), P = [], N = [], F = [], W = [], I = []; let run = 0; const way = at.map((p, i) => at[Math.min(at.length - 1, i + 1)].clone().sub(at[Math.max(0, i - 1)]).normalize()); let S = V(0.31, 0.2, 0.93).cross(way[0]).normalize(); at.forEach((p, i) => { if (i) run += p.distanceTo(at[i - 1]); S.addScaledVector(way[i], -S.dot(way[i])).normalize(); const R = V().crossVectors(way[i], S), q = typeof r === 'function' ? r(i / (at.length - 1)) : r; for (let j = 0; j <= sides; j += 1) { const a = (j / sides) * TAU, n = S.clone().multiplyScalar(Math.cos(a)).addScaledVector(R, Math.sin(a)); P.push(p.x + n.x * q, p.y + n.y * q, p.z + n.z * q); N.push(n.x, n.y, n.z); F.push(0); W.push(j / sides, run * twist); } });
  for (let i = 0; i < at.length - 1; i += 1) for (let j = 0; j < sides; j += 1) { const k = i * (sides + 1) + j, l = k + sides + 1; I.push(k, l, k + 1, k + 1, l, l + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('face', new THREE.Float32BufferAttribute(F, 1)); g.setAttribute('spotAt', new THREE.Float32BufferAttribute(W, 2)); g.setIndex(I); return G.add(g, kind, hue);
}

const MAKE = {
  cube: (G) => G.add(block(E, E, E, 0.026, 5), 'resin', '#e6d9bd'),
  cuboid: (G) => {
    const [w, h, d] = FORM.cuboid, R = '#e9a81f', t = 0.0026, b = 0.052; G.add(block(w, h, d, 0.006, 2), 'paper', '#c22a58');
    G.add(block(b, h + 2 * t, d + 2 * t, 0.006, 2), 'satin', R); G.add(block(w + 2 * t, h + 2 * t, b, 0.006, 2), 'satin', R);
    // The bow: two full loops, a knot and two ends that lie over the lid.
    const y = h / 2 + 0.004, loop = (turn, L, lean, up, wide) => G.band((k) => { const a = (k - 0.5) * TAU, q = 0.5 + 0.5 * Math.cos(a), x = L * q * (1 - 0.10 * q), z0 = 0.30 * L * Math.sin(a) * Math.sqrt(Math.max(0, q)) * 1.15, X = x * Math.cos(lean) - z0 * Math.sin(lean), Y = x * Math.sin(lean) + z0 * Math.cos(lean), c = Math.cos(turn), n = Math.sin(turn); return [[X * c, y + up + Math.max(0.002, Y), X * n], [-n, 0, c], [0, 0, 0]]; }, (k) => wide * (0.45 + 0.55 * Math.sin(Math.PI * k) ** 0.8), 26, 'satin', R, 6);
    for (let i = 0; i < 6; i += 1) loop(i * TAU / 6 + 0.26, 0.120, 0.22, 0.006, 0.062); for (let i = 0; i < 5; i += 1) loop(i * TAU / 5 + 0.6, 0.096, 0.72, 0.016, 0.054); for (let i = 0; i < 3; i += 1) loop(i * TAU / 3 + 0.1, 0.070, 1.20, 0.022, 0.046);
    for (const t of [0.55, 2.5]) G.band((k) => { const L = 0.185 * k; return [[Math.cos(t) * L, y + 0.006 + 0.010 * Math.sin(k * 6) ** 2, Math.sin(t) * L], [-Math.sin(t), 0, Math.cos(t)], [0, 1, 0]]; }, () => 0.040, 14, 'satin', R, 4);
    const knot = new THREE.SphereGeometry(1, 20, 14); G.add(knot, 'satin', R, M(0, y + 0.050, 0, 0, 0.15, 0, [0.020, 0.020, 0.020])); return G;
  },
  sphere: (G) => G.add(sphereNet(FORM.sphere, 64, 40), 'rubber', '#ffffff'),
  cylinder: (G) => {
    const [R, L] = FORM.cylinder, h = L / 2, rim = (y, r, q, kind, hue) => { const g = new THREE.TorusGeometry(r, q, 6, 44); G.add(g, kind, hue, M(0, y, 0, Math.PI / 2)); }; G.add(cylinderNet(R - 0.008, L - 0.016, 0.004, 60), 'lacquer', '#a3261a');
    for (const s of [-1, 1]) { const q = [[0.0001, s * h, 0, s, 0], [R * 0.5, s * h, 0, s, 0], [R - 0.005, s * h, 0, s, 0], [R - 0.0015, s * (h - 0.0015), 0.7, 0.7 * s, 0], [R, s * (h - 0.006), 1, 0, 0], [R, s * (h - 0.022), 1, 0, 0], [R - 0.007, s * (h - 0.024), 0.3, -s, 0]]; G.add(turnedNet(s > 0 ? q.slice().reverse() : q, 60), 'skin', '#d8b886'); rim(s * (h - 0.016), R - 0.0005, 0.0058, 'rope', '#c99b5a'); rim(s * (h - 0.030), R - 0.004, 0.0044, 'foil', '#c8932e'); }
    const n = 12, line = []; for (let i = 0; i <= n * 2; i += 1) { const a = (i / (n * 2)) * TAU, up = i % 2 ? 1 : -1; for (let k = 0; k < 4; k += 1) { if (i === n * 2 && k) break; const b = a + (k / 4) * (TAU / (n * 2)), y = mix(up, -up, k / 4) * (h - 0.018), r = R - 0.001 + (k ? -0.0025 : 0.002); line.push([Math.sin(b) * r, y, Math.cos(b) * r]); } } rope(G, line, 0.0042, 'rope', '#ead9b2', { sides: 6, twist: 60 });
    return G;
  },
  cone: (G) => { const [R, L] = FORM.cone, n = 40, t = Math.atan2(R, L), rows = Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [mix(R, 0.0022, k), mix(-L / 2, L / 2 - 0.003, k), Math.cos(t), Math.sin(t), 0]; }); rows.push([0.0012, L / 2 - 0.0008, 0.5, 1, 0], [0.0001, L / 2, 0, 1, 0]); G.add(turnedNet(rows, 72), 'hat', '#e9a21c'); G.add(turnedNet([[R + 0.0012, -L / 2 - 0.0005, 1, 0, 0], [R + 0.0016, -L / 2 + 0.002, 1, 0.3, 0], [mix(R, 0, 0.085) + 0.0016, -L / 2 + 0.085 * L, Math.cos(t), Math.sin(t), 0], [mix(R, 0, 0.09), -L / 2 + 0.088 * L, 0.2, 1, 0]], 72), 'foil', '#d99b28'); return G; },
};
/** What is asked about: a brick, an orange, a tin and an ice cream, and the dice once more. */
const ASKED = {
  brick: (G) => G.add(block(0.44, 0.19, 0.21, 0.010, 3), 'brick', '#a8452a'),
  orange: (G) => { const R = 0.135, g = sphereNet(R, 48, 30); G.add(g, 'peel', '#e5760c'); G.add(turnedNet([[0.016, R - 0.004, 1, 0, 0], [0.013, R + 0.004, 0.6, 1, 0], [0.0001, R + 0.005, 0, 1, 0]], 12), 'plain', '#4b6a24'); for (const a of [0.4, 2.2]) G.band((k) => { const L = 0.085 * k; return [[Math.cos(a) * L, R + 0.006 + 0.020 * Math.sin(k * 2.4), Math.sin(a) * L], [-Math.sin(a), 0, Math.cos(a)], [0, 1, 0]]; }, (k) => 0.046 * Math.sin(Math.PI * Math.min(1, k * 0.96 + 0.04)) ** 0.7, 12, 'plain', '#3f7a2a', 4); return G; },
  tin: (G) => { const R = 0.10, h = 0.125; G.add(cylinderNet(R, h * 2, 0.005, 56), 'foil', '#a9adb0'); G.add(turnedNet([[R + 0.0012, -h + 0.022, 1, 0, 0], [R + 0.0012, h - 0.022, 1, 0, 0]], 56), 'plain', '#2a7a58'); G.add(turnedNet([[R + 0.002, -0.046, 1, 0, 0], [R + 0.002, 0.046, 1, 0, 0]], 56), 'plain', '#e3b23c'); for (const y of [-h + 0.006, h - 0.006, -h + 0.020, h - 0.020]) G.add(new THREE.TorusGeometry(R, 0.0032, 5, 44), 'foil', '#b9bcbe', M(0, y, 0, Math.PI / 2)); G.add(new THREE.TorusGeometry(R * 0.78, 0.0022, 6, 48), 'foil', '#9fa3a6', M(0, h, 0, Math.PI / 2)); return G; },
  ice: (G) => { const R = 0.085, L = 0.24; G.add(turnedNet([[0.0001, -0.16, 0, -1, 0], [0.006, -0.157, 1, -0.35, 0], [R, -0.16 + L, 1, -0.35, 0], [R + 0.006, -0.16 + L + 0.004, 1, 0.3, 0], [R - 0.006, -0.16 + L + 0.006, 0, 1, 0]], 48), 'wafer', '#cf8c3f'); const ball = (r, x, y, z, hue) => G.add(new THREE.SphereGeometry(r, 28, 20), 'icing', hue, M(x, y, z, 0, 0, 0, [1, 0.92, 1])); G.add(turnedNet([[0.020, -0.160, -1, 0, 0], [0.070, -0.160, 0, -1, 0], [0.070, -0.150, 1, 0, 0], [0.046, -0.085, 1, 0.3, 0], [0.040, -0.080, 0, 1, 0], [0.030, -0.082, -1, 0, 0]], 40), 'lacquer', '#8a5a33'); ball(0.090, 0, 0.128, 0, '#d9657f'); ball(0.072, 0.008, 0.222, 0, '#e6d2a4'); G.add(new THREE.SphereGeometry(0.019, 16, 12), 'plain', '#a5141f', M(0.010, 0.300, 0)); return G; },
};
/** One real thing: a mesh whose middle is its own 0, as its block's. */
export function asli(kind) { const m = solid(new THREE.Mesh((MAKE[kind] ?? ASKED[kind])(new Ganth()).done(), asliStuff())); m.name = `asli-${kind}`; m.userData.kind = kind; m.userData.u = m.material.userData.u; return m; }
export { M as placed };
void clamp01; void smooth; void E;
