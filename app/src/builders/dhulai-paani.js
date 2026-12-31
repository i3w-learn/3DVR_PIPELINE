/**
 * THE WATER of "Sort by colour" (dhulai.js). Water has no colour of its own: it shows what is round it, turned over and bent. So the yard is drawn once from the
 * tubs into a small picture all round (`Paani.look`), and everything wet reads it: the rope that falls from the tap, the drops it breaks into, the
 * skin of the water in the bucket, the film that runs over its side, the pool on the stones.
 *
 * Everything is a pure sum of the time: a drop is where its second says. Registers nothing.
 */
import { TAU, U, clamp01, numbers, quiet, smooth, some } from './dhulai-stuff.js';
import { V, joined } from './dhulai-karigar.js';

/** What all water shares: the yard all round as it looks from the tap (in the space of the set), where that was, the box of the yard, which way the set is turned, the sun. */
export const W = {
  world: { value: null }, from: { value: V(0.3, 1.0, -1.3) }, low: { value: V(-4.3, 0, -3.9) }, high: { value: V(4.3, 4.6, 3.6) }, toSet: { value: new THREE.Matrix4() }, sunTo: { value: V(-0.5, 0.75, 0.45) }, sunHue: { value: new THREE.Color(1, 0.95, 0.86) }, sunny: { value: 1 }, beat: U.beat, lumps: { value: null },
};
const lumps = () => { const n = 128, at = (i, j, m, own) => some(((i % m) + m) % m * 57 + (((j % m) + m) % m), own), wave = (u, v, m, own) => { const x = u * m, y = v * m, i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), k = (p, q) => at(i + p, j + q, m, own); return (k(0, 0) * (1 - a) + k(1, 0) * a) * (1 - b) + (k(0, 1) * (1 - a) + k(1, 1) * a) * b; }, all = (u, v, own) => 0.5 * wave(u, v, 6, own) + 0.3 * wave(u, v, 13, own + 1) + 0.2 * wave(u, v, 27, own + 2); return numbers(n, n, (u, v) => [all(u, v, 3), all(u, v, 8), all(u, v, 13), wave(u, v, 9, 17)], { repeat: true }); };

/** For every wet thing: `yard(place, way)` what is seen that way; `sunIn(way)` the sun in it. Places and ways are in the space of the set. */
export const LOOK = /* glsl */`
uniform samplerCube world; uniform vec3 from, low, high; uniform mat4 toSet; uniform vec3 sunTo, sunHue; uniform float sunny; uniform float beat; uniform sampler2D lumps;
vec3 yard(vec3 p, vec3 d) { vec3 a = (low - p) / d, b = (high - p) / d, f = max(a, b); float k = min(min(f.x, f.y), f.z); vec3 h = p + d * k - from; if (d.y > 0.0 && k == f.y) h = mix(h, d * 9.0, 0.6); return textureCube(world, h).rgb; }
vec3 yardSoft(vec3 p, vec3 d) { vec3 a = (low - p) / d, b = (high - p) / d, f = max(a, b); float k = min(min(f.x, f.y), f.z); return textureCube(world, p + d * k - from, 2.6).rgb; }
float sunIn(vec3 d, float sharp) { return pow(max(dot(d, sunTo), 0.0), sharp) * sunny; }
float fresnel(float c) { return 0.02 + 0.98 * pow(1.0 - clamp(c, 0.0, 1.0), 5.0); }`;
const share = (more = {}) => ({ ...W, ...more }), TONE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

/** A clear round body: what is behind it stands on its head in it, its edge is dark, the sky lies on its top. `body` sets `n` (its own way up, in the set), `p`, `soft` (how much of it is there). */
const CLEAR = /* glsl */`
vec3 clearBody(vec3 p, vec3 n, vec3 eye, float thin) { vec3 v = normalize(p - eye); float c = clamp(-dot(v, n), 0.0, 1.0); vec3 in1 = refract(v, n, 0.75), n2 = normalize(n + in1 * 2.0 * max(-dot(in1, n), 0.0)), out1 = refract(in1, -n2, 1.33); if (dot(out1, out1) < 0.1) out1 = in1; vec3 seen = yard(p, out1), up = yard(p, reflect(v, n)); float f = fresnel(c); vec3 col = mix(seen * vec3(0.93, 0.98, 1.0), up, f); col *= mix(1.0, 0.42, smoothstep(0.55, 0.12, c) * (1.0 - smoothstep(0.12, 0.0, c)));
  /* the light the body gathers on the side away from the sun */ col += sunHue * sunny * 0.55 * pow(max(dot(n, -sunTo) * 0.5 + 0.5, 0.0), 5.0) * c; col += sunHue * (6.0 * sunIn(reflect(v, n), 420.0) + 0.5 * sunIn(reflect(v, n), 30.0)); return col; }`;

/* ------------------------------------------------------------------ the rope -- */
/**
 * What falls from a tap: a smooth rope at the mouth that grows thinner as it falls faster, trembles, and breaks into beads.
 * `show({ from, floor, open, seen, calm })`: the mouth, how high the thing it falls on lies, how far the tap is open (0 to 1), from which and to which part of the fall there is water.
 */
export class Dhaar {
  constructor(on, { rows = 110, round = 14 } = {}) {
    const at = [], index = []; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= round; j += 1) at.push(i / rows, (j / round) * TAU, 0); for (let i = 0; i < rows; i += 1) for (let j = 0; j < round; j += 1) { const a = i * (round + 1) + j, b = a + round + 1; index.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index);
    this.u = share({ mouth: { value: V() }, throwOut: { value: V() }, fall: { value: 0.4 }, wide: { value: 0.012 }, part: { value: new THREE.Vector2(0, 1) }, breaks: { value: 0.5 } });
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: true, vertexShader: /* glsl */`
uniform vec3 mouth, throwOut; uniform float fall, wide, beat, breaks; uniform vec2 part; varying vec3 vAt, vUp; varying float vK, vR;
float girth(float k) { float y = k * fall, t = sqrt(max(y, 0.0) * 2.0 / 9.8), v0 = 0.62, thin = sqrt(v0 / sqrt(v0 * v0 + 19.6 * y)); float grown = smoothstep(0.12, breaks + 0.35, k), a = grown * grown * 1.25; float s = y * 150.0 / (1.0 + 2.1 * k) - beat * 57.0; float w = sin(s) * 0.62 + 0.38 * sin(s * 0.57 + 1.3 + beat * 3.0); return wide * thin * max(1.0 + a * w + 0.05 * sin(y * 90.0 - beat * 40.0) * (1.0 - grown), 0.0) * smoothstep(part.x - 0.02, part.x + 0.01, k) * smoothstep(part.y + 0.02, part.y - 0.01, k); }
void main() { float k = position.x, a = position.y, r = girth(k), e = 0.006, dr = (girth(k + e) - girth(k - e)) / (2.0 * e * max(fall, 0.02)); float y = k * fall, t = sqrt(y * 2.0 / 9.8); vec3 mid = mouth + throwOut * t - vec3(0.0, y, 0.0); mid.xz += vec2(sin(beat * 31.0 - k * 19.0), cos(beat * 27.0 - k * 23.0)) * 0.0022 * k * smoothstep(0.1, 0.8, k); float flat1 = 1.0 + 0.16 * sin(k * 26.0 - beat * 9.0) * (1.0 - smoothstep(0.2, 0.6, k)); vec3 o = vec3(cos(a) * flat1, 0.0, sin(a) / flat1); vec3 p = mid + o * r; vUp = normalize(vec3(o.x, clamp(dr, -2.5, 2.5), o.z)); vAt = p; vK = k; vR = r; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `${LOOK}\n${CLEAR}\nvarying vec3 vAt, vUp; varying float vK, vR;\nvoid main() { if (vR < 0.0006) discard; vec3 eye = (toSet * vec4(cameraPosition, 1.0)).xyz, n = normalize(vUp); vec3 w = texture2D(lumps, vec2(atan(n.x, n.z) * 0.32, vAt.y * 2.2 + beat * 1.9)).rgb - 0.5; n = normalize(n + vec3(w.x, w.y * 0.7, w.z) * 0.5); vec3 c = clearBody(vAt, n, eye, 0.25); gl_FragColor = vec4(max(c, vec3(0.0)), 0.93); ${TONE} }` });
    this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; on.add(this.mesh); this.mesh.visible = false;
  }
  show({ from, floor, open = 1, part = [0, 1], out = [0, 0, 0] }) { const on = open > 0.02 && part[1] > part[0]; this.mesh.visible = on; if (!on) return; const u = this.u; u.mouth.value.set(...from); u.throwOut.value.set(...out); u.fall.value = Math.max(0.02, from[1] - floor); u.wide.value = 0.0045 + 0.0115 * Math.sqrt(open); u.breaks.value = 0.15 + 0.42 * open; u.part.value.set(...part); }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/* ----------------------------------------------------------------- the drops -- */
/** Round things so small that a flat card turned to the eye is enough: the fragment knows how the ball is curved. `long`: they are drawn out along their way. */
const CARD = /* glsl */`
vec3 eyeIn() { return (toSet * vec4(cameraPosition, 1.0)).xyz; }`;
const card = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
/** Round clear drops: `add(place, size, [way it flies], how long)`; the longer the way, the longer the drop. */
export class Boonden {
  constructor(on, many = 90) {
    const g = card(); this.at = new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4); this.way = new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4); for (const a of [this.at, this.way]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('spot', this.at); g.setAttribute('way', this.way); g.instanceCount = 0; this.many = many; this.n = 0; this.u = share();
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 spot, way; uniform mat4 toSet; varying vec3 vMid, vA, vB, vC; varying vec2 vQ; ${CARD} void main() { vec3 c = normalize(eyeIn() - spot.xyz), d = way.xyz - c * dot(way.xyz, c); float l = length(d); d = l > 0.05 ? d / l : normalize(vec3(0.0, 1.0, 0.0) - c * c.y); vec3 s = normalize(cross(d, c)); float k = way.w * min(l * 1.2, 1.0); vA = s; vB = d; vC = c; vMid = spot.xyz; vQ = position.xy; vec3 p = spot.xyz + (s * position.x * (1.0 - 0.32 * k) + d * position.y * (1.0 + 1.5 * k)) * spot.w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `${LOOK}\n${CLEAR}\nvarying vec3 vMid, vA, vB, vC; varying vec2 vQ; void main() { vec2 q = vQ; q.x /= mix(1.0, 0.62, smoothstep(0.2, -1.0, q.y)); float r = dot(q, q); if (r > 1.0) discard; float w = sqrt(1.0 - r); vec3 n = normalize(vA * q.x + vB * q.y + vC * w), eye = (toSet * vec4(cameraPosition, 1.0)).xyz; vec3 c = clearBody(vMid, n, eye, 0.0); /* the edge gathers the light of the sky below and is dark above; a small window of light */ float up = n.y * 0.5 + 0.5; c += sunHue * 0.55 * smoothstep(0.55, 0.95, r) * smoothstep(0.55, 0.0, up); vec2 g = q - vec2(-0.34, 0.36); c += vec3(2.2) * smoothstep(0.20, 0.08, length(g)); c *= 1.15; float a = mix(0.50, 0.98, smoothstep(0.25, 0.85, r)) + smoothstep(0.24, 0.08, length(g)); gl_FragColor = vec4(max(c, vec3(0.0)), min(a, 1.0) * smoothstep(1.0, 0.9, r)); ${TONE} }` });
    this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; on.add(this.mesh);
  }
  begin() { this.n = 0; }
  add([x, y, z], r, [a, b, c] = [0, 1, 0], long = 0) { if (this.n >= this.many || r < 0.0004) return; const l = Math.hypot(a, b, c) || 1; this.at.setXYZW(this.n, x, y, z, r); this.way.setXYZW(this.n, a / l, b / l, c / l, long); this.n += 1; }
  end() { this.mesh.geometry.instanceCount = this.n; this.at.needsUpdate = this.way.needsUpdate = true; this.mesh.visible = this.n > 0; }
  /** What is thrown up where water strikes: small drops on arcs. `t`: the clock; `much`: 0 to 1. */
  splash([x, y, z], t, much, { wide = 0.09, high = 0.11, many = 22, size = 0.0052, beats = 3.4, own = 0 } = {}) {
    for (let i = 0; i < many * much; i += 1) { const life = 0.75 + 0.6 * some(i, own + 1), q = t * beats / life + some(i, own + 2) * 7, k = q - Math.floor(q), n = Math.floor(q), a = TAU * some(i * 13 + n, own + 3), v = 0.35 + 0.65 * some(i * 7 + n, own + 4), h = high * (0.35 + 0.65 * some(i * 5 + n, own + 5)), r = wide * v * k, vy = 4 * h * (1 - 2 * k); this.add([x + Math.cos(a) * r, y + 4 * h * k * (1 - k), z + Math.sin(a) * r], size * (0.45 + 0.75 * some(i + n, own + 6)) * smooth(k / 0.1) * smooth((1 - k) / 0.12) * (0.6 + 0.4 * much), [Math.cos(a) * wide * v, vy, Math.sin(a) * wide * v], Math.min(0.55, Math.abs(vy) * 0.9)); }
  }
  /** One drop that struck at `from`: a crown of small ones, once. */
  crown([x, y, z], q, { wide = 0.05, high = 0.06, many = 9, size = 0.004, own = 0, last = 0.32 } = {}) { const k = q / last; if (k <= 0 || k >= 1) return; for (let i = 0; i < many; i += 1) { const a = TAU * ((i + 0.5 * some(i, own)) / many), v = 0.6 + 0.4 * some(i, own + 1), h = high * (0.6 + 0.4 * some(i, own + 2)); this.add([x + Math.cos(a) * wide * v * k, y + 4 * h * k * (1 - k), z + Math.sin(a) * wide * v * k], size * (1 - 0.6 * k), [Math.cos(a), 2 * (1 - 2 * k), Math.sin(a)], 0.3); } }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/* ------------------------------------------------------------ the skin of it -- */
const RINGS = 4;
/** The round skin of standing water. `show({ at, r, strike: [x, z, much], rings: [[x, z, age], …], shake, clear })`. Below it the thing it stands in is seen, a little green and nearer than it is. */
export class Satah {
  constructor(on, { square = false } = {}) {
    const g = square ? new THREE.PlaneGeometry(2, 2) : new THREE.CircleGeometry(1, 36); g.rotateX(-Math.PI / 2); this.u = share({ mid: { value: V() }, r: { value: 0.15 }, ext: { value: new THREE.Vector2(1, 1) }, box: { value: square ? 1 : 0 }, strike: { value: new THREE.Vector3(0, 0, 0) }, rings: { value: Array.from({ length: RINGS }, () => new THREE.Vector3(0, 0, 9)) }, shake: { value: 0.2 }, deep: { value: 0.2 }, foam: { value: 0 }, tint: { value: new THREE.Color('#7fb6b4') } });
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: 'uniform vec3 mid; uniform float r; uniform vec2 ext; varying vec3 vAt; varying float vR; void main() { vR = length(position.xz); vAt = mid + vec3(position.x * r * ext.x, 0.0, position.z * r * ext.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(vAt, 1.0); }',
      fragmentShader: /* glsl */`${LOOK}
uniform vec3 mid, strike; uniform vec3 rings[${RINGS}]; uniform float r, shake, deep, foam, box; uniform vec2 ext; uniform vec3 tint; varying vec3 vAt; varying float vR;
vec2 wave(vec2 p) { vec2 s = vec2(0.0); { vec2 d = p - strike.xy; float l = length(d) + 1e-4, a = strike.z * exp(-l * 7.0) * smoothstep(0.0, 0.02, l); s += d / l * a * 0.5 * cos(l * 210.0 - beat * 38.0); s += d / l * a * 0.22 * cos(l * 123.0 - beat * 27.0 + 1.0); /* thrown back by the wall */ if (box < 0.5) { float e = r - length(p); s += normalize(p + 1e-4) * strike.z * 0.12 * cos(e * 170.0 - beat * 31.0) * exp(-e * 16.0); } }
  for (int i = 0; i < ${RINGS}; i++) { vec2 d = p - rings[i].xy; float l = length(d) + 1e-4, q = rings[i].z; if (q < 2.5) { float w = (l - q * 0.19) / (0.012 + 0.012 * q); s += d / l * 0.55 * exp(-w * w) * -w * exp(-q * 1.7) * smoothstep(0.0, 0.05, q); } }
  vec2 a = texture2D(lumps, p * 1.7 + vec2(beat * 0.05, beat * 0.03)).rg - 0.5, b = texture2D(lumps, p * 3.1 - vec2(beat * 0.07, 0.0)).gb - 0.5; return s + (a + b) * shake * 0.35; }
void main() { vec3 eye = (toSet * vec4(cameraPosition, 1.0)).xyz, v = normalize(vAt - eye); vec2 s = wave(vAt.xz - mid.xz); vec3 n = normalize(vec3(-s.x * 0.32, 1.0, -s.y * 0.32)); vec2 q0 = abs(vAt.xz - mid.xz) / (r * ext); float rim = box > 0.5 ? smoothstep(0.97, 1.0, max(q0.x, q0.y)) : smoothstep(0.93, 1.0, vR); n = normalize(n - vec3(normalize(vAt.xz - mid.xz + 1e-5), 0.0).xzy * rim * 0.7); float f = fresnel(-dot(v, n)); vec3 d = reflect(v, n); d.y = abs(d.y) + 0.02; vec3 up = yard(vAt, normalize(d));
  float slope = dot(s, normalize(sunTo.xz)); /* a mirror one can see, though water gives back little: the sky in it is brighter than the ground below */ float much = clamp(f * 1.6 + 0.26, 0.0, 1.0); vec3 body = tint * (0.30 + 0.22 * sunny) ; vec3 col = mix(body, up, much / (much + 0.16)); float a = clamp(much + 0.16 + 0.14 * smoothstep(0.0, 0.3, deep), 0.0, 1.0); col *= 1.0 - 0.45 * clamp(-slope * 1.6, 0.0, 1.0); col += sunHue * sunny * (0.26 * clamp(slope * 1.6, 0.0, 1.0)) + sunHue * 5.0 * sunIn(d, 600.0) + 0.12 * rim;
  if (foam > 0.0) { float b = texture2D(lumps, (vAt.xz - mid.xz) * 6.0 + beat * 0.02).r; float k = smoothstep(0.62 - 0.5 * foam, 0.70 - 0.5 * foam, b); col = mix(col, vec3(0.93, 0.95, 0.96) * (0.75 + 0.3 * texture2D(lumps, (vAt.xz) * 19.0).g), k); a = mix(a, 1.0, k); }
  gl_FragColor = vec4(max(col, vec3(0.0)), a); ${TONE} }` });
    this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; on.add(this.mesh); this.mesh.visible = false;
  }
  show({ at, r, strike = [0, 0, 0], rings = [], shake = 0.12, deep = 0.2, foam = 0, ext = null, tint = null }) { this.mesh.visible = true; const u = this.u; u.mid.value.set(...at); u.r.value = r; u.strike.value.set(...strike); u.shake.value = shake; u.deep.value = deep; u.foam.value = foam; if (ext) u.ext.value.set(...ext); if (tint) u.tint.value.setRGB(...tint); for (let i = 0; i < RINGS; i += 1) u.rings.value[i].set(...(rings[i] ?? [0, 0, 9])); }
  hide() { this.mesh.visible = false; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/**
 * The crown: where something falls into water a thin wall of clear water stands up all round, opens like a flower, draws itself out into points with a bright edge, tears and falls.
 * `show(place, q, much)`: q seconds after the stroke.
 */
export class Taaj {
  constructor(on) {
    const A = 65, B = 7, at = [], index = []; for (let j = 0; j <= B; j += 1) for (let i = 0; i <= A; i += 1) at.push(i / A, j / B, 0); for (let j = 0; j < B; j += 1) for (let i = 0; i < A; i += 1) { const a = j * (A + 1) + i, b = a + A + 1; index.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); this.u = share({ mid: { value: V() }, q: { value: 0 }, much: { value: 1 }, own: { value: 0 } });
    const SHAPE = /* glsl */`uniform vec3 mid; uniform float q, much, own;
vec3 crown(float a, float v) { float k = q / 0.78, up = 4.0 * k * (1.0 - k), h = 0.68 * much * max(up, 0.0), y = h * v * 1.06, r = 0.095 + 0.16 * sqrt(clamp(k, 0.0, 1.0)) * much + (0.05 + 0.12 * k) * v * v * much * (1.0 + 0.16 * sin(a * 31.4 + own)) + 0.006 * sin(a * 56.5 + own) * v; float w = a * 6.2832; return mid + vec3(sin(w) * r * (sin(w) > 0.0 ? 0.72 : 1.0), y, cos(w) * r); }`;
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `${SHAPE} varying vec3 vAt, vUp; varying float vV, vA; void main() { float a = position.x, v = position.y, e = 0.004; vec3 p = crown(a, v), t1 = crown(a + e, v) - crown(a - e, v), t2 = crown(a, v + 0.03) - crown(a, v - 0.03); vUp = normalize(cross(t2, t1) + vec3(0.0, 1e-5, 0.0)); vAt = p; vV = v; vA = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `${LOOK} uniform float q, much, own; varying vec3 vAt, vUp; varying float vV, vA;
/* how far inside the water a point is, in metres: eleven fingers, wide at the foot, each with a round drop at its end */
float inside(float tall, float wide) { float w = vA * 11.0 + 0.24 * sin(vA * 12.566 + own), id = mod(floor(w), 11.0), x = (fract(w) - 0.5) * wide, y = vV * tall, own1 = fract(sin(id * 12.99 + own * 3.1) * 437.5), tip = tall * (0.60 + 0.34 * own1), foot = tall * 0.34, s = clamp((y - foot) / (tip - foot), 0.0, 1.0); x += 0.10 * wide * (own1 - 0.5) * s; float arm = min(wide * 0.5 * pow(1.0 - s, 1.7) + 0.0125 * (1.0 - 0.35 * s) + 0.003 * sin(s * 14.0 - q * 20.0) - abs(x), tip - y), bead = 0.021 + 0.009 * fract(own1 * 7.0) - length(vec2(x, y - tip)); return max(y < foot ? 0.05 : arm, bead); }
void main() { float ku = q / 0.78, tall = max(0.72 * much * 4.0 * ku * (1.0 - ku), 0.02), in1 = inside(tall, 0.5712 * (0.17 + 0.20 * sqrt(ku) * much)); if (in1 < 0.0) discard; vec3 eye = (toSet * vec4(cameraPosition, 1.0)).xyz, v = normalize(vAt - eye), n = normalize(vUp); if (dot(n, v) > 0.0) n = -n; vec4 l = texture2D(lumps, vec2(vA * 3.0 + own, vV * 0.35 - q * 0.9)), l2 = texture2D(lumps, vec2(vA * 9.0, vV * 0.8 - q * 1.7)); n = normalize(n + vec3(l.r - 0.5, l2.g - 0.5, l.b - 0.5) * 0.9); float c = clamp(-dot(v, n), 0.0, 1.0), f = fresnel(c), k = q / 0.78; /* it tears from above as it falls */ float hole = l.g * 0.6 + l2.r * 0.4; if (hole < smoothstep(0.45, 1.05, k) * (0.35 + 0.75 * vV)) discard; vec3 seen = yard(vAt, normalize(v + (n - v * dot(n, v)) * 0.35)), up = yard(vAt, reflect(v, n)); float edge = smoothstep(0.0095, 0.0015, in1), rib = smoothstep(0.60, 0.74, l2.g) * 0.45, torn = smoothstep(0.10, 0.0, hole - smoothstep(0.45, 1.05, k) * (0.35 + 0.75 * vV)); vec3 col = mix(seen * vec3(0.86, 0.96, 1.0), up * 1.2, clamp(f * 1.5 + 0.12, 0.0, 1.0)); col += vec3(0.80, 0.86, 0.90) * (0.75 * edge + 0.38 * rib + 0.55 * torn * step(0.45, k)) + sunHue * (5.0 * sunIn(reflect(v, n), 90.0) + 0.7 * pow(max(dot(v, sunTo), 0.0), 3.0)); float a = clamp(0.36 + 0.75 * f + 0.62 * edge + 0.42 * rib + 0.5 * torn * step(0.45, k), 0.0, 0.96) * smoothstep(0.0, 0.08, vV + 0.03) * smoothstep(0.0, 0.05, q); gl_FragColor = vec4(max(col, vec3(0.0)), a); ${TONE} }` });
    this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.visible = false; on.add(this.mesh);
  }
  show(p, q, much, own = 0) { const on = q > 0 && q < 0.78; this.mesh.visible = on; if (!on) return; this.u.mid.value.set(...p); this.u.q.value = q; this.u.much.value = much; this.u.own.value = own; }
  hide() { this.mesh.visible = false; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/** Foam is bubbles on bubbles: small ones white and close, large ones a clear skin in which all colours swim, with a window of light. One ball each, on a card (CARD); it knows its own depth, so they press into each other. */
const FOAM = {
  vertexShader: `attribute vec4 spot; uniform mat4 toSet; uniform float beat; uniform vec3 mid; uniform vec4 press; varying vec3 vMid, vA, vB, vC; varying vec2 vQ; varying float vR, vOwn; ${CARD}
void main() { vec3 p = spot.xyz; float r = spot.w; vOwn = fract(spot.x * 91.7 + spot.z * 57.3 + spot.y * 23.1);
#ifdef HEAP
  /* press: x how far something lies over the near rim, y how much a hard thing stands in the middle, z how high the foam stands, w how far the wreath on the rim has grown */
  float wreath = step(0.236, length(p.xz)); float near = smoothstep(0.02, 0.12, p.z) * smoothstep(0.24, 0.17, abs(p.x)), in1 = smoothstep(0.135, 0.095, length(p.xz - vec2(0.0, -0.09))); if (wreath > 0.5) r *= smoothstep(0.0, 1.0, press.w * 2.2 - vOwn * 1.1) * (1.0 - press.x * smoothstep(1.02, 0.86, abs(atan(p.x, p.z)))); else { p.y = 0.205 + (p.y - 0.205) * press.z * (1.0 - 0.9 * near * press.x); r *= (1.0 - near * press.x) * (1.0 - in1 * press.y); }
  r *= 1.0 + 0.07 * sin(beat * 0.9 + vOwn * 40.0); p.y += 0.002 * sin(beat * 1.3 + vOwn * 25.0); /* now and then one bursts and grows again */ float life = fract(beat * 0.11 * (0.6 + vOwn) + vOwn * 7.0); r *= mix(1.0, smoothstep(0.0, 0.25, life) * (1.0 - smoothstep(0.985, 0.99, life)), smoothstep(0.013, 0.02, spot.w)); p += mid;
#endif
  vec3 c = normalize(eyeIn() - p), s = normalize(cross(vec3(0.0, 1.0, 0.0), c)), d = cross(c, s); vA = s; vB = d; vC = c; vMid = p; vR = r; vQ = position.xy; gl_Position = r < 0.0008 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * modelViewMatrix * vec4(p + (s * position.x + d * position.y) * r, 1.0); }`,
  fragmentShader: `${LOOK} uniform mat4 projectionMatrix, modelViewMatrix; varying vec3 vMid, vA, vB, vC; varying vec2 vQ; varying float vR, vOwn; void main() { float r2 = dot(vQ, vQ); if (r2 > 1.0) discard; float w = sqrt(1.0 - r2); vec3 n = vA * vQ.x + vB * vQ.y + vC * w, p = vMid + n * vR, v = -vC; vec4 cp = projectionMatrix * modelViewMatrix * vec4(p, 1.0); gl_FragDepth = clamp(cp.z / cp.w * 0.5 + 0.5, 0.0, 1.0);
  float big = smoothstep(0.0125, 0.020, vR), day = clamp(dot(n, sunTo) * 0.6 + 0.4, 0.0, 1.0), rim = pow(r2, 2.2); vec3 white = mix(vec3(0.46, 0.52, 0.62), vec3(1.0, 0.94, 0.84), smoothstep(0.0, 0.8, day * 0.75 + 0.30 * n.y + 0.05)) * (0.80 + 0.14 * vOwn); white *= 1.0 - 0.35 * smoothstep(0.75, 1.0, r2);
  vec3 film = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + 1.9 * r2 + vOwn * 1.7 + 0.5 * vQ.y + beat * 0.05)), clear1 = mix(vec3(0.46, 0.53, 0.60), vec3(0.72, 0.74, 0.74), n.y * 0.5 + 0.5) * mix(vec3(1.0), 0.45 + 1.0 * film, 0.35 + 0.5 * rim); clear1 = mix(clear1, vec3(0.95) * (0.55 + 0.7 * film), 0.75 * rim);
  vec3 col = mix(white * mix(vec3(1.0), 0.75 + 0.5 * film, 0.22), clear1, big); vec2 g = vQ - vec2(-0.38, 0.40); col += vec3(1.1) * smoothstep(0.26, 0.10, length(g * vec2(1.0, 1.3))) * mix(0.35, 1.0, big) + vec3(0.35) * big * smoothstep(0.16, 0.05, length(vQ - vec2(0.42, -0.46))); gl_FragColor = vec4(clamp(col, vec3(0.0), vec3(1.5)), 1.0); ${TONE} }`,
};
/** Single flakes of foam that fly: `add(x, y, z, r)`. */
export class Jhaag {
  constructor(on, many = 80) {
    const g = card(); this.at = new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4); this.at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('spot', this.at); g.instanceCount = 0; this.many = many; this.n = 0;
    this.mesh = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: share({ mid: { value: V() }, press: { value: new THREE.Vector4() } }), ...FOAM }))); this.mesh.frustumCulled = false; on.add(this.mesh);
  }
  begin() { this.n = 0; }
  add(x, y, z, r) { if (this.n < this.many && r > 0.0005) { this.at.setXYZW(this.n, x, y, z, r); this.n += 1; } }
  end() { this.mesh.geometry.instanceCount = this.n; this.at.needsUpdate = true; this.mesh.visible = this.n > 0; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
/** The heap in a tub, higher than its rim, and the wreath that lies on the rim when all is done. `show(place, { cloth, hard, high, wreath })`. */
export class Dher {
  constructor(on, own = 0) {
    const l = [], wave = (x, z) => 0.5 + 0.5 * Math.sin(x * 19 + own * 2.1) * Math.cos(z * 17 + own * 1.3 + x * 6); for (let i = 0; i < 400; i += 1) { const a = i * 2.39996 + own, r = 0.222 * Math.sqrt((i + 0.5) / 400), x = Math.sin(a) * r, z = Math.cos(a) * r, k = r / 0.222, h = 0.205 + (0.118 * (1 - k ** 3) * (0.62 + 0.38 * wave(x, z)) + 0.035 * (z < 0 ? -z / 0.22 : 0) + 0.016), u = some(i, own + 3), size = u > 0.93 ? 0.022 + 0.014 * some(i, own + 4) : u > 0.70 ? 0.0125 + 0.007 * some(i, own + 4) : 0.0075 + 0.0045 * some(i, own + 4); l.push(x + 0.006 * (some(i, own + 5) - 0.5), h + 0.012 * (some(i, own + 6) - 0.4), z, size); }
    for (let i = 0; i < 150; i += 1) { const a = (i / 150) * TAU + 0.05 * some(i, own + 7), lump = 0.5 + 0.5 * Math.sin(a * 9 + own), u = some(i, own + 8), size = (u > 0.88 ? 0.024 : u > 0.5 ? 0.015 : 0.0095) * (0.8 + 0.4 * some(i, own + 9)), off = (some(i, own + 10) - 0.5) * 0.034; l.push(Math.sin(a) * (0.262 + off), 0.334 + size * 0.45 + 0.022 * lump * some(i, own + 11), Math.cos(a) * (0.262 + off), size); }
    const g = card(); g.setAttribute('spot', new THREE.InstancedBufferAttribute(Float32Array.from(l), 4)); g.instanceCount = l.length / 4; this.all = l.length / 4; this.u = share({ mid: { value: V() }, press: { value: new THREE.Vector4(0, 0, 1, 0) } }); this.mesh = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, defines: { HEAP: '' }, ...FOAM }))); this.mesh.frustumCulled = false; on.add(this.mesh);
  }
  show(p, { cloth = 0, hard = 0, high = 1, wreath = 0 }) { this.mesh.visible = true; this.u.mid.value.set(...p); this.u.press.value.set(cloth, hard, high, wreath); this.mesh.geometry.instanceCount = wreath > 0 ? this.all : this.all - 150; }
  hide() { this.mesh.visible = false; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
/** Bubbles that float: a thin film, all colours at the edge. */
export class Bulbule {
  constructor(on, many = 26) {
    const g = new THREE.InstancedBufferGeometry(), b = new THREE.IcosahedronGeometry(1, 2); g.setAttribute('position', b.attributes.position); this.at = new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4); this.at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('spot', this.at); g.instanceCount = 0; this.many = many; this.n = 0; this.u = share();
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 spot; uniform float beat; varying vec3 vAt, vUp; varying float vOwn; void main() { vOwn = fract(spot.w * 913.0); vec3 p = position * (1.0 + 0.03 * sin(beat * 5.0 + position.y * 3.0 + vOwn * 6.0)); vUp = position; vAt = spot.xyz + p * spot.w; gl_Position = projectionMatrix * modelViewMatrix * vec4(vAt, 1.0); }', fragmentShader: `${LOOK}\nvarying vec3 vAt, vUp; varying float vOwn; void main() { vec3 n = normalize(vUp), eye = (toSet * vec4(cameraPosition, 1.0)).xyz, v = normalize(vAt - eye); float c = clamp(-dot(v, n), 0.0, 1.0), f = 0.05 + 0.95 * pow(1.0 - c, 3.0), t = 1.1 + n.y * 0.8 + texture2D(lumps, n.xy * 0.4 + beat * 0.03 + vOwn).r * 1.4; vec3 film = 0.55 + 0.45 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + t * (1.2 - c * 0.5))); vec3 col = yard(vAt, reflect(v, n)) * (0.5 + 0.9 * film) + sunHue * 3.0 * (sunIn(reflect(v, n), 300.0) + 0.6 * sunIn(reflect(v, -reflect(n, vec3(0.0, 0.0, 1.0))), 300.0)); gl_FragColor = vec4(max(col, vec3(0.0)), clamp(f * 0.95 + 0.04, 0.0, 0.9)); ${TONE} }` });
    this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; on.add(this.mesh);
  }
  begin() { this.n = 0; } add(x, y, z, r) { if (this.n < this.many && r > 0.001) { this.at.setXYZW(this.n, x, y, z, r); this.n += 1; } } end() { this.mesh.geometry.instanceCount = this.n; this.at.needsUpdate = true; this.mesh.visible = this.n > 0; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/** The yard drawn all round from one place, for all that shines. */
export class Paani {
  constructor() { this.to = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.eye = new THREE.CubeCamera(0.05, 60, this.to); W.world.value = this.to.texture; W.lumps.value = lumps(); }
  /** Draws one of its six sides, so that no picture is a heavy one; true when all are there. `hide`: what is not to be in it. */
  look(renderer, scene, set, hide) {
    const eye = this.eye, side = this.side ??= 0, sides = this.sides ??= eye.children.filter((c) => c.isCamera); if (!eye.parent) set.add(eye); if (eye.coordinateSystem !== renderer.coordinateSystem) { eye.coordinateSystem = renderer.coordinateSystem; eye.updateCoordinateSystem(); } eye.position.copy(W.from.value); eye.rotation.set(0, 0, 0); eye.updateMatrixWorld(true);
    const was = hide.map((m) => m.visible), xr = renderer.xr.enabled, s = renderer.shadowMap.autoUpdate, to = renderer.getRenderTarget(), old = W.world.value; hide.forEach((m) => { m.visible = false; }); renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; W.world.value = null; this.to.texture.generateMipmaps = side === 5; renderer.setRenderTarget(this.to, side); renderer.render(scene, sides[side]); renderer.setRenderTarget(to); W.world.value = old; renderer.shadowMap.autoUpdate = s; renderer.xr.enabled = xr; hide.forEach((m, i) => { m.visible = was[i]; }); this.to.texture.needsPMREMUpdate = true; this.side += 1; return this.side > 5;
  }
  remove() { this.to.dispose(); W.lumps.value?.dispose(); }
}
export { joined, clamp01 };
