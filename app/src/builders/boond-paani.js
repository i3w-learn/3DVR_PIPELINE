/**
 * THE WATER of "Save water" (boond.js). Water has no colour of its own: it shows what is round it, turned over and bent. So the yard is drawn once from the
 * tap into a small picture all round (`Paani.look`), and everything wet reads it: the rope that falls from the tap, the drops it breaks into, the
 * skin of the water in the bucket, the film that runs over its side, the pool on the stones. The skin in the bucket has a true mirror besides, so a face that bends over it is there.
 *
 * Everything is a pure sum of the time: a drop is where its second says. Registers nothing.
 */
import { TAU, U, clamp01, numbers, quiet, smooth, some } from './boond-stuff.js';
import { V, joined } from './boond-karigar.js';

/** What all water shares: the yard all round as it looks from the tap (in the space of the set), where that was, the box of the yard, which way the set is turned, the sun. */
export const W = {
  world: { value: null }, from: { value: V(0.5, 0.95, -1.5) }, low: { value: V(-4.3, 0, -3.9) }, high: { value: V(4.3, 4.6, 3.6) }, toSet: { value: new THREE.Matrix4() }, sunTo: { value: V(-0.5, 0.75, 0.45) }, sunHue: { value: new THREE.Color(1, 0.95, 0.86) }, sunny: { value: 1 }, beat: U.beat, lumps: { value: null },
};
const lumps = () => { const n = 128, at = (i, j, m, own) => some(((i % m) + m) % m * 57 + (((j % m) + m) % m), own), wave = (u, v, m, own) => { const x = u * m, y = v * m, i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), k = (p, q) => at(i + p, j + q, m, own); return (k(0, 0) * (1 - a) + k(1, 0) * a) * (1 - b) + (k(0, 1) * (1 - a) + k(1, 1) * a) * b; }, all = (u, v, own) => 0.5 * wave(u, v, 6, own) + 0.3 * wave(u, v, 13, own + 1) + 0.2 * wave(u, v, 27, own + 2); return numbers(n, n, (u, v) => [all(u, v, 3), all(u, v, 8), all(u, v, 13), wave(u, v, 9, 17)], { repeat: true }); };

/** For every wet thing: `yard(place, way)` what is seen that way; `sunIn(way)` the sun in it. Places and ways are in the space of the set. */
export const LOOK = /* glsl */`
uniform samplerCube world; uniform vec3 from, low, high; uniform mat4 toSet; uniform vec3 sunTo, sunHue; uniform float sunny; uniform float beat; uniform sampler2D lumps;
vec3 yard(vec3 p, vec3 d) { vec3 a = (low - p) / d, b = (high - p) / d, f = max(a, b); float k = min(min(f.x, f.y), f.z); vec3 h = p + d * k - from; if (d.y > 0.0 && k == f.y) h = mix(h, d * 9.0, 0.6); return textureCube(world, h).rgb; }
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
/** Round clear drops: `add(place, size, [way it flies], how long)`; the longer the way, the longer the drop. */
export class Boonden {
  constructor(on, many = 90) {
    const g = new THREE.InstancedBufferGeometry(), ball = new THREE.IcosahedronGeometry(1, 1); g.setAttribute('position', ball.attributes.position); this.at = new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4); this.way = new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4); for (const a of [this.at, this.way]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('spot', this.at); g.setAttribute('way', this.way); g.instanceCount = 0; this.many = many; this.n = 0; this.u = share();
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, vertexShader: 'attribute vec4 spot, way; varying vec3 vAt, vUp; void main() { vec3 d = way.xyz, q = position * spot.w; float l = dot(position, d); q += d * l * spot.w * way.w - (position - d * l) * spot.w * way.w * 0.32; vUp = normalize(position - d * l * way.w * 0.5); vAt = spot.xyz + q; gl_Position = projectionMatrix * modelViewMatrix * vec4(vAt, 1.0); }', fragmentShader: `${LOOK}\n${CLEAR}\nvarying vec3 vAt, vUp; void main() { vec3 eye = (toSet * vec4(cameraPosition, 1.0)).xyz; vec3 c = clearBody(vAt, normalize(vUp), eye, 0.0); gl_FragColor = vec4(max(c, vec3(0.0)), 0.96); ${TONE} }` });
    this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; on.add(this.mesh);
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
  constructor(on, mirror) {
    const g = new THREE.CircleGeometry(1, 44); g.rotateX(-Math.PI / 2); this.u = share({ mid: { value: V() }, r: { value: 0.15 }, strike: { value: new THREE.Vector3(0, 0, 0) }, rings: { value: Array.from({ length: RINGS }, () => new THREE.Vector3(0, 0, 9)) }, shake: { value: 0.2 }, deep: { value: 0.2 }, mirror: mirror.u.map, mirrorTo: mirror.u.to, mirrorOn: { value: 0 }, foam: { value: 0 }, tint: { value: new THREE.Color('#7fb6b4') } }); this.look = mirror;
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: 'uniform vec3 mid; uniform float r; varying vec3 vAt; varying float vR; void main() { vR = length(position.xz); vAt = mid + vec3(position.x * r, 0.0012 * smoothstep(0.9, 1.0, vR), position.z * r); gl_Position = projectionMatrix * modelViewMatrix * vec4(vAt, 1.0); }',
      fragmentShader: /* glsl */`${LOOK}
uniform vec3 mid, strike; uniform vec3 rings[${RINGS}]; uniform float r, shake, deep, mirrorOn, foam; uniform sampler2D mirror; uniform mat4 mirrorTo; uniform vec3 tint; varying vec3 vAt; varying float vR;
vec2 wave(vec2 p) { vec2 s = vec2(0.0); { vec2 d = p - strike.xy; float l = length(d) + 1e-4, a = strike.z * exp(-l * 7.0) * smoothstep(0.0, 0.02, l); s += d / l * a * 0.5 * cos(l * 210.0 - beat * 38.0); s += d / l * a * 0.22 * cos(l * 123.0 - beat * 27.0 + 1.0); /* thrown back by the wall */ float e = r - length(p); s += normalize(p + 1e-4) * strike.z * 0.12 * cos(e * 170.0 - beat * 31.0) * exp(-e * 16.0); }
  for (int i = 0; i < ${RINGS}; i++) { vec2 d = p - rings[i].xy; float l = length(d) + 1e-4, q = rings[i].z; if (q < 2.5) { float w = (l - q * 0.19) / (0.012 + 0.012 * q); s += d / l * 0.55 * exp(-w * w) * -w * exp(-q * 1.7) * smoothstep(0.0, 0.05, q); } }
  vec2 a = texture2D(lumps, p * 1.7 + vec2(beat * 0.05, beat * 0.03)).rg - 0.5, b = texture2D(lumps, p * 3.1 - vec2(beat * 0.07, 0.0)).gb - 0.5; return s + (a + b) * shake * 0.35; }
void main() { vec3 eye = (toSet * vec4(cameraPosition, 1.0)).xyz, v = normalize(vAt - eye); vec2 s = wave(vAt.xz - mid.xz); vec3 n = normalize(vec3(-s.x * 0.32, 1.0, -s.y * 0.32)); float rim = smoothstep(0.93, 1.0, vR); n = normalize(n - vec3(normalize(vAt.xz - mid.xz + 1e-5), 0.0).xzy * rim * 0.7); float f = fresnel(-dot(v, n)); vec3 d = reflect(v, n); d.y = abs(d.y) + 0.02; vec3 up = yard(vAt, normalize(d));
  if (mirrorOn > 0.0) { vec4 q = mirrorTo * vec4(vAt + vec3(n.x, 0.0, n.z) * 0.10, 1.0); vec2 uv = q.xy / q.w * 0.5 + 0.5; vec2 e = min(uv, 1.0 - uv); up = mix(up, texture2D(mirror, uv).rgb, mirrorOn * smoothstep(0.0, 0.03, min(e.x, e.y))); }
  float slope = dot(s, normalize(sunTo.xz)); /* a mirror one can see, though water gives back little: the sky in it is brighter than the ground below */ float much = clamp(f * 1.6 + 0.26, 0.0, 1.0); vec3 body = tint * (0.30 + 0.22 * sunny) ; vec3 col = mix(body, up, much / (much + 0.16)); float a = clamp(much + 0.16 + 0.14 * smoothstep(0.0, 0.3, deep), 0.0, 1.0); col *= 1.0 - 0.45 * clamp(-slope * 1.6, 0.0, 1.0); col += sunHue * sunny * (0.26 * clamp(slope * 1.6, 0.0, 1.0)) + sunHue * 5.0 * sunIn(d, 600.0) + 0.12 * rim;
  if (foam > 0.0) { float b = texture2D(lumps, (vAt.xz - mid.xz) * 6.0 + beat * 0.02).r; float k = smoothstep(0.62 - 0.5 * foam, 0.70 - 0.5 * foam, b); col = mix(col, vec3(0.93, 0.95, 0.96) * (0.75 + 0.3 * texture2D(lumps, (vAt.xz) * 19.0).g), k); a = mix(a, 1.0, k); }
  gl_FragColor = vec4(max(col, vec3(0.0)), a); ${TONE} }` });
    this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; on.add(this.mesh); this.mesh.visible = false;
  }
  show({ at, r, strike = [0, 0, 0], rings = [], shake = 0.12, deep = 0.2, foam = 0, mirror = 0 }) { this.mesh.visible = true; const u = this.u; u.mid.value.set(...at); u.r.value = r; u.strike.value.set(...strike); u.shake.value = shake; u.deep.value = deep; u.foam.value = foam; u.mirrorOn.value = mirror; for (let i = 0; i < RINGS; i += 1) u.rings.value[i].set(...(rings[i] ?? [0, 0, 9])); }
  hide() { this.mesh.visible = false; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/** The true mirror: what stands over a level skin of water, drawn from under it. Both eyes read the one picture. */
export class Darpan {
  constructor(size = 384) { this.to = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, samples: 0 }); this.u = { map: { value: this.to.texture }, to: { value: new THREE.Matrix4() } }; this.eye = new THREE.PerspectiveCamera(60, 1, 0.02, 40); }
  /** `set`: the yard; `mid`, `r`: the round skin, in the set; `hide`: what is not drawn in it. */
  draw(renderer, scene, camera, set, mid, r, hide) {
    const e = this.v ??= V(), c = this.c ??= V(), p = this.p ??= V(), eye = this.eye; camera.getWorldPosition(e); c.set(...mid); set.localToWorld(c); p.set(e.x, 2 * c.y - e.y, e.z); eye.position.copy(p); eye.up.set(0, 0, -1); if (Math.abs(p.y - c.y) < 0.05) return; eye.up.set(0, 1, 0); eye.lookAt(c); const far = p.distanceTo(c); eye.fov = (2.5 * Math.atan(r * 1.25 / far) * 180) / Math.PI; eye.near = far * 0.6; eye.updateProjectionMatrix(); eye.updateMatrixWorld(true);
    /* nothing under the skin comes into the picture: the near side of what the eye sees is laid onto it */ const n = this.n ??= V(), plane = this.plane ??= new THREE.Plane(), q = this.q ??= new THREE.Vector4(), k = this.k ??= new THREE.Vector4(); n.set(0, 1, 0); plane.setFromNormalAndCoplanarPoint(n, c); plane.applyMatrix4(eye.matrixWorldInverse); k.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant - 0.004); const P = eye.projectionMatrix.elements; q.set((Math.sign(k.x) + P[8]) / P[0], (Math.sign(k.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); k.multiplyScalar(2 / k.dot(q)); P[2] = k.x; P[6] = k.y; P[10] = k.z + 1; P[14] = k.w; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    this.u.to.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).multiply(set.matrixWorld); const was = hide.map((m) => m.visible); hide.forEach((m) => { m.visible = false; }); const xr = renderer.xr.enabled, sh = renderer.shadowMap.autoUpdate, tm = renderer.toneMapping; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping; const old = renderer.getRenderTarget(); renderer.setRenderTarget(this.to); renderer.clear(); renderer.render(scene, eye); renderer.setRenderTarget(old); renderer.xr.enabled = xr; renderer.shadowMap.autoUpdate = sh; renderer.toneMapping = tm; hide.forEach((m, i) => { m.visible = was[i]; });
  }
  remove() { this.to.dispose(); }
}

/* --------------------------------------------------- what runs over the side -- */
/** Water that runs down the outside of a round thing in tongues and leaves it at its foot. `rows`: its outline [r, y] from the rim down, `show(much, at)`. */
export class Chadar {
  constructor(on, rows, n = 48) {
    const g = new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(r + 0.0035, y)), n); g.computeVertexNormals(); this.u = share({ much: { value: 0 }, mid: { value: V() }, top: { value: rows[0][1] } });
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'uniform vec3 mid; varying vec3 vAt, vUp; varying vec2 vUv; void main() { vUv = uv; vAt = position + mid; vUp = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(vAt, 1.0); }',
      fragmentShader: /* glsl */`${LOOK}\nuniform float much, top; uniform vec3 mid; varying vec3 vAt, vUp; varying vec2 vUv;
float thick(vec2 q) { float a = texture2D(lumps, vec2(q.x * 2.0, 0.37 + beat * 0.045 + q.y * 0.10)).r, b = texture2D(lumps, vec2(q.x * 5.0 + 0.1 * sin(q.y * 9.0), q.y * 0.55 - beat * 0.95)).g; return smoothstep(0.66 - 0.42 * much, 0.86 - 0.42 * much, a * 0.72 + b * 0.36); }
void main() { if (much < 0.01) discard; vec2 q = vec2(vUv.x, top - (vAt.y - mid.y)); float h = thick(q), e = 0.004, hx = thick(q + vec2(e, 0.0)) - h, hy = thick(q + vec2(0.0, 0.012)) - h; if (h < 0.02) discard; vec3 n0 = normalize(vUp), side = normalize(cross(vec3(0.0, 1.0, 0.0), n0)); if (n0.x * vAt.x < -9.0) n0 = -n0; vec3 out1 = normalize(vec3(vAt.x - mid.x, 0.06, vAt.z - mid.z)); vec3 n = normalize(out1 - side * hx * 1.6 + vec3(0.0, hy * 0.9, 0.0)); vec3 eye = (toSet * vec4(cameraPosition, 1.0)).xyz, v = normalize(vAt - eye); float f = fresnel(-dot(v, n)); vec3 up = yard(vAt, reflect(v, n)); float edge = clamp(abs(hx) * 5.0, 0.0, 1.0); vec3 col = up * (0.55 + f) + sunHue * (5.0 * sunIn(reflect(v, n), 160.0) + 0.45 * edge * sunny) + vec3(0.55, 0.72, 0.82) * 0.30 * edge; gl_FragColor = vec4(max(col, vec3(0.0)), clamp(0.34 * h + f + 0.55 * edge, 0.0, 0.94)); ${TONE} }` });
    this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; on.add(this.mesh); this.mesh.visible = false;
  }
  show(much, at) { this.mesh.visible = much > 0.01; this.u.much.value = much; this.u.mid.value.set(...at); }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/** Foam: many small round bubbles heaped on something; `spots`: [x, y, z, r]; `grown` 0 to 1. */
export class Jhaag {
  constructor(on, many = 240) {
    const g = new THREE.InstancedBufferGeometry(), b = new THREE.IcosahedronGeometry(1, 1); g.setAttribute('position', b.attributes.position); this.at = new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4); this.at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('spot', this.at); g.instanceCount = 0; this.many = many; this.n = 0; this.u = share();
    const m = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'attribute vec4 spot; varying vec3 vAt, vUp; varying float vOwn; void main() { vUp = position; vOwn = fract(spot.x * 91.7 + spot.z * 57.3); vAt = spot.xyz + position * spot.w; gl_Position = projectionMatrix * modelViewMatrix * vec4(vAt, 1.0); }', fragmentShader: `${LOOK}\nvarying vec3 vAt, vUp; varying float vOwn; void main() { vec3 n = normalize(vUp), eye = (toSet * vec4(cameraPosition, 1.0)).xyz, v = normalize(vAt - eye); float c = -dot(v, n), day = 0.5 + 0.5 * dot(n, sunTo); vec3 col = mix(vec3(0.50, 0.60, 0.70), vec3(0.97, 0.96, 0.93), smoothstep(0.1, 0.85, day * 0.75 + 0.25 * n.y + 0.12)); col *= 0.82 + 0.10 * vOwn; vec3 film = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + c * 1.3 + vOwn)); col = mix(col, col * (0.75 + 0.5 * film), 0.30 * pow(1.0 - clamp(c, 0.0, 1.0), 1.5)); col += yard(vAt, reflect(v, n)) * 0.16 + sunHue * 1.6 * sunIn(reflect(v, n), 90.0); gl_FragColor = vec4(max(col, vec3(0.0)), 1.0); ${TONE} }` });
    this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.frustumCulled = false; on.add(this.mesh);
  }
  begin() { this.n = 0; }
  add(x, y, z, r) { if (this.n < this.many && r > 0.0005) { this.at.setXYZW(this.n, x, y, z, r); this.n += 1; } }
  end() { this.mesh.geometry.instanceCount = this.n; this.at.needsUpdate = true; this.mesh.visible = this.n > 0; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
/** Bubbles that float: a thin film, all colours at the edge. */
export class Bulbule {
  constructor(on, many = 26) {
    const g = new THREE.InstancedBufferGeometry(), b = new THREE.IcosahedronGeometry(1, 3); g.setAttribute('position', b.attributes.position); this.at = new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4); this.at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('spot', this.at); g.instanceCount = 0; this.many = many; this.n = 0; this.u = share();
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 spot; uniform float beat; varying vec3 vAt, vUp; varying float vOwn; void main() { vOwn = fract(spot.w * 913.0); vec3 p = position * (1.0 + 0.03 * sin(beat * 5.0 + position.y * 3.0 + vOwn * 6.0)); vUp = position; vAt = spot.xyz + p * spot.w; gl_Position = projectionMatrix * modelViewMatrix * vec4(vAt, 1.0); }', fragmentShader: `${LOOK}\nvarying vec3 vAt, vUp; varying float vOwn; void main() { vec3 n = normalize(vUp), eye = (toSet * vec4(cameraPosition, 1.0)).xyz, v = normalize(vAt - eye); float c = clamp(-dot(v, n), 0.0, 1.0), f = 0.05 + 0.95 * pow(1.0 - c, 3.0), t = 1.1 + n.y * 0.8 + texture2D(lumps, n.xy * 0.4 + beat * 0.03 + vOwn).r * 1.4; vec3 film = 0.55 + 0.45 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + t * (1.2 - c * 0.5))); vec3 col = yard(vAt, reflect(v, n)) * (0.5 + 0.9 * film) + sunHue * 3.0 * (sunIn(reflect(v, n), 300.0) + 0.6 * sunIn(reflect(v, -reflect(n, vec3(0.0, 0.0, 1.0))), 300.0)); gl_FragColor = vec4(max(col, vec3(0.0)), clamp(f * 0.95 + 0.04, 0.0, 0.9)); ${TONE} }` });
    this.mesh = quiet(new THREE.Mesh(g, m)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; on.add(this.mesh);
  }
  begin() { this.n = 0; } add(x, y, z, r) { if (this.n < this.many && r > 0.001) { this.at.setXYZW(this.n, x, y, z, r); this.n += 1; } } end() { this.mesh.geometry.instanceCount = this.n; this.at.needsUpdate = true; this.mesh.visible = this.n > 0; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/** The yard drawn all round from one place, for all that shines. */
export class Paani {
  constructor() { this.to = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.eye = new THREE.CubeCamera(0.05, 60, this.to); W.world.value = this.to.texture; W.lumps.value = lumps(); }
  /** Draws it now; `hide`: what is not to be in it. */
  look(renderer, scene, set, hide) { const r = set.rotation.y, p = set.position.clone(); this.eye.position.copy(W.from.value).applyMatrix4(set.matrixWorld); if (!this.eye.parent) set.add(this.eye); this.eye.position.copy(W.from.value); this.eye.rotation.set(0, 0, 0); this.eye.updateMatrixWorld(true); const was = hide.map((m) => m.visible), xr = renderer.xr.enabled; hide.forEach((m) => { m.visible = false; }); renderer.xr.enabled = false; const s = renderer.shadowMap.autoUpdate; this.eye.update(renderer, scene); renderer.shadowMap.autoUpdate = s; renderer.xr.enabled = xr; hide.forEach((m, i) => { m.visible = was[i]; }); void r; void p; }
  remove() { this.to.dispose(); W.lumps.value?.dispose(); }
}
export { joined, clamp01 };
