/**
 * The little star (Twinkle Twinkle): a soft five-pointed body with light in
 * it, and a face.
 *
 * BODY. The outline is a star whose points and hollows are rounded off; from
 * every place of it to the nearest edge is known, so it is as thick as a
 * cushion in the middle and thin at the rim. It is a source of LIGHT: a heart
 * of warm white behind the face, clear gold in the arms, a rich amber only deep
 * in each arm, and the thin rim the brightest of all, because there one looks
 * straight through it. A fine grain and tiny flakes move under the surface.
 * `flare` turns its light up.
 *
 * FACE. Domed eyes (the iris is drawn by the shader and looks where it is
 * told), lids that close over them, brows, warm cheeks, and a mouth of lips,
 * teeth and tongue that opens as the words are sung. Lids and lips belong to
 * the body: they lie on its surface (`rise`).
 *
 * ROUND IT. A glow in the air that has its own shape, a wide halo and soft rays,
 * all numbers and no canvas, and a trail of
 * fine gold dust, worked out from where it was a moment ago (`dust`), so a
 * photograph of any second is always the same.
 */
import { picture, softRays, sprites } from './finish-kit.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
const quiet = (mesh, order = 0) => { mesh.renderOrder = order; mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; return mesh; };

/* ------------------------------------------------------------ the shape -- */

/** The outline: a true star, five equal arms 72 degrees apart, slim and long, the hollows at half the way out, each corner a little rounded. (The face was made for a body of radius 1; the arms reach 1.13.) */
const LINE = (() => {
  const corner = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * TAU) / 10, r = i % 2 ? 0.545 : 1.2; return [Math.cos(a) * r, Math.sin(a) * r]; }), out = [];
  corner.forEach((c, i) => {
    const p = corner[(i + 9) % 10], n = corner[(i + 1) % 10], k = i % 2 ? 0.2 : 0.17, a = [mix(c[0], p[0], k), mix(c[1], p[1], k)], b = [mix(c[0], n[0], k), mix(c[1], n[1], k)];
    for (let s = 0; s < 14; s += 1) { const t = s / 13, q = 1 - t; out.push([q * q * a[0] + 2 * q * t * c[0] + t * t * b[0], q * q * a[1] + 2 * q * t * c[1] + t * t * b[1]]); }
  });
  return out;
})();
/**
 * How deep inside a place lies: its distance to each of the ten sides, taken
 * together softly, so that no crease runs along the middle of an arm.
 */
function inside(x, y) {
  let sum = 0;
  for (let g = 0; g < 10; g += 1) {
    let best = 9;
    for (let k = 0; k < 14; k += 1) { const i = g * 14 + 7 + k, [ax, ay] = LINE[i % LINE.length], [bx, by] = LINE[(i + 1) % LINE.length], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? clamp01(((x - ax) * dx + (y - ay) * dy) / l) : 0; best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t)); }
    if (best < 1e-5) return 0; sum += best ** -3;
  }
  return 1.25 * sum ** (-1 / 3);
}
const DEEP = 0.36;
/** How far forward the body is at a place of its face (its radius is 1). */
const swell = (d) => { const k = clamp01(d / 0.44); return DEEP * Math.sqrt(1 - (1 - k) ** 2.2); };
/** The same, read from a table made once: lids and lips ask for it a thousand times a frame. */
const N = 80, HALF = 0.5, DEPTH = Float32Array.from({ length: (N + 1) * (N + 1) }, (_, k) => inside(((k % (N + 1)) / N) * 2 * HALF - HALF, (Math.floor(k / (N + 1)) / N) * 2 * HALF - HALF)), HEIGHT = DEPTH.map(swell);
const rise = (x, y) => read(HEIGHT, x, y), depth = (x, y) => read(DEPTH, x, y);
function read(list, x, y) { const u = clamp(((x + HALF) / (2 * HALF)) * N, 0, N - 1e-4), v = clamp(((y + HALF) / (2 * HALF)) * N, 0, N - 1e-4), i = Math.floor(u), j = Math.floor(v), at = (a, b) => list[b * (N + 1) + a]; return mix(mix(at(i, j), at(i + 1, j), u - i), mix(at(i, j + 1), at(i + 1, j + 1), u - i), v - j); }

/** `few`: a small one, for the many little stars. */
function bodyShape(few = false) {
  const pick = few ? [0, 5, 8, 13] : [0, 2, 4, 6, 7, 9, 11, 13], line = LINE.filter((_, i) => pick.includes(i % 14)), around = line.length, at = [], thick = [], index = [], ends = [];
  for (const [side, rows] of few ? [[1, 3], [-1, 1]] : [[1, 12], [-1, 4]]) {
    const first = at.length / 3;
    for (let i = 0; i <= rows; i += 1) for (let j = 0; j < around; j += 1) { const k = Math.sin((i / rows) * Math.PI / 2), x = line[j][0] * k, y = line[j][1] * k, d = i === rows ? 0 : inside(x, y); at.push(x, y, side * swell(d) * (side > 0 ? 1 : 0.8)); thick.push(clamp01(d / 0.42)); }
    for (let i = 0; i < rows; i += 1) for (let j = 0; j < around; j += 1) { const a = first + i * around + j, b = first + i * around + (j + 1) % around, c = a + around, d = b + around; if (side < 0) index.push(...(i ? [a, b, c] : []), b, d, c); else index.push(...(i ? [a, c, b] : []), b, c, d); }
    ends.push(first + rows * around);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('thick', new THREE.Float32BufferAttribute(thick, 1)); g.setIndex(index); g.computeVertexNormals();
  // Where front and back meet the rim is round: both take one normal, straight outward.
  const n = g.getAttribute('normal'), v = new THREE.Vector3(), w = new THREE.Vector3(); for (let j = 0; j < around; j += 1) { const [a, b] = ends.map((e) => e + j); v.fromBufferAttribute(n, a).add(w.fromBufferAttribute(n, b)); v.z = 0; v.normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
}

/* ------------------------------------------------------------- the light -- */

const NOISE = `float h31(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
/** Its light. `lid`: the same stuff on a lid or a lip, with its own place on the body (`spot`). */
function glowStuff(uniforms) {
  return new THREE.ShaderMaterial({
    uniforms, fog: false, toneMapped: false,
    vertexShader: `attribute float thick; varying float vT; varying vec3 vP; varying vec3 vN; varying vec3 vE; varying vec3 vW;
void main() { vT = thick; vP = position; vec4 m = modelViewMatrix * vec4(position, 1.0); vE = -m.xyz; vN = normalMatrix * normal; vW = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `precision highp float; varying float vT; varying vec3 vP; varying vec3 vN; varying vec3 vE; varying vec3 vW; uniform float flare; uniform float clock; uniform float blush;
${NOISE}
void main() {
  vec3 n = normalize(vN), e = normalize(vE), w = normalize(vW), p = vP; float f = max(dot(n, e), 0.0), r = length(p.xy);
  // Veins that run slowly through it, and the grain.
  float bend = n3(p * 2.6 + vec3(0.0, 0.0, clock * 0.05)), vein = n3(p * vec3(4.5, 4.5, 3.0) + bend * 2.4 + 7.0), fine = n3(p * 34.0) * 0.6 + n3(p * 71.0) * 0.4, face = 1.0 - smoothstep(0.26, 0.6, length((p.xy + vec2(0.0, 0.02)) * vec2(1.0, 1.08)));
  float deep = smoothstep(0.12, 0.7, vT) * (1.0 - face); deep = clamp(deep + (vein - 0.5) * 0.3 * (1.0 - face), 0.0, 1.0);
  vec3 heart = vec3(1.0, 0.88, 0.54), gold = vec3(1.0, 0.56, 0.055), amber = vec3(0.98, 0.38, 0.018);
  vec3 c = mix(gold, amber, deep * 0.85);
  // The light inside sits behind the face and reaches out into the arms; each "twinkle" sends it to the tips.
  float lamp = exp(-r * r * mix(5.2, 2.6, flare)); c = mix(c, heart, lamp * (0.8 + 0.2 * flare)); c = mix(c, vec3(1.0, 0.74, 0.22), flare * 0.35);
  // Its form, hardly more than a breath of shade below: light has no dark side.
  float moon = dot(w, normalize(vec3(-0.35, 0.8, 0.5))); c *= mix(vec3(0.93, 0.84, 0.66), vec3(1.0), smoothstep(-0.75, 0.35, moon));
  // Seen edge-on one looks through thin stuff: the brightest place of it.
  float rim = pow(1.0 - f, 2.4); c = mix(c, vec3(1.0, 0.86, 0.46), clamp(rim * (0.8 + 0.2 * flare), 0.0, 1.0));
  c *= 1.0 + (fine - 0.5) * 0.09 * (1.0 - 0.7 * face);
  vec3 h = normalize(normalize(vec3(-0.45, 0.75, 0.75)) + e); float s = max(dot(n, h), 0.0); c += vec3(1.0, 0.95, 0.85) * (0.05 * pow(s, 9.0) + 0.16 * pow(s, 70.0));
  // Flakes: each looks its own way and lights up when that way is right.
  vec2 q = p.xy * 26.0, cell = floor(q); vec3 own = vec3(h31(vec3(cell, 1.0)), h31(vec3(cell, 2.0)), h31(vec3(cell, 3.0))); vec2 off = fract(q) - 0.5 - (own.xy - 0.5) * 0.6;
  float turn = sin(clock * (0.6 + own.z) + own.x * 40.0 + dot(p.xy, vec2(3.0, 5.0))), lit = pow(max(0.0, turn), 24.0) * smoothstep(0.16, 0.02, length(off)) * step(0.45, own.y) * (1.0 - face);
  c += vec3(1.0, 0.92, 0.7) * lit * (0.6 + 0.5 * flare);
  // Warm cheeks.
  vec2 ck = vec2(abs(p.x) - 0.29, p.y + 0.12); c = mix(c, vec3(1.0, 0.4, 0.2), blush * exp(-dot(ck, ck) / 0.0075) * step(0.0, p.z) * 0.55);
  // Bright, but never burnt out.
  c = clamp(c, 0.0, 1.0);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
}

/** A grain of light: a bright middle, a soft round, the faintest cross. */
const dustGrain = () => picture(64, (x, y) => { const r = Math.hypot(x, y), cross = Math.exp(-Math.abs(x * y) * 90) * Math.exp(-r * 4.5); return [1, 1, 1, clamp01(Math.exp(-r * r * 60) + 0.4 * Math.exp(-r * 6) + 0.35 * cross) * (1 - smooth((r - 0.7) / 0.28))]; });

/* -------------------------------------------------------------- the face -- */

const EYE = { x: 0.185, y: 0.075, r: 0.105 };
const eyeStuff = () => new THREE.ShaderMaterial({
  uniforms: { look: { value: new THREE.Vector2() }, wide: { value: 0 } }, fog: false, toneMapped: false,
  vertexShader: 'varying vec3 vP; varying vec3 vW;\nvoid main() { vP = normalize(position); vW = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `precision highp float; varying vec3 vP; varying vec3 vW; uniform vec2 look; uniform float wide;
void main() {
  vec3 p = normalize(vP), to = normalize(vec3(look.x * 0.42, look.y * 0.36, 1.0)); vec3 s = normalize(cross(vec3(0.0, 1.0, 0.0), to)), u = cross(to, s);
  vec2 q = vec2(dot(p, s), dot(p, u)); float r = length(q) / (0.66 - 0.05 * wide), a = atan(q.y, q.x), front = step(0.0, dot(p, to));
  r = mix(9.0, r, front);
  vec3 white = mix(vec3(1.0, 0.965, 0.9), vec3(0.86, 0.62, 0.42), smoothstep(0.62, 1.0, length(p.xy)));
  white *= mix(0.62, 1.0, smoothstep(0.75, 0.1, p.y));
  float ray = 0.5 + 0.5 * sin(a * 23.0 + sin(a * 7.0) * 2.0); vec3 iris = mix(vec3(0.42, 0.17, 0.045), vec3(0.1, 0.032, 0.012), smoothstep(0.55, 1.0, r)); iris *= 0.75 + 0.35 * ray * smoothstep(0.4, 0.75, r); iris += vec3(0.42, 0.2, 0.05) * smoothstep(0.5, -0.8, q.y / 0.6) * smoothstep(0.42, 0.7, r) * smoothstep(1.0, 0.7, r);
  vec3 c = mix(iris, white, smoothstep(0.93, 1.04, r)); c = mix(vec3(0.012, 0.006, 0.006), c, smoothstep(0.5 - 0.04 * wide, 0.58, r));
  // The wet light in it does not turn with the eye.
  vec3 g = normalize(vec3(-0.34, 0.42, 1.0)), g2 = normalize(vec3(0.34, -0.36, 1.0)); c = mix(c, vec3(1.0, 0.99, 0.95), smoothstep(0.215, 0.165, length(p - g))); c = mix(c, vec3(1.0, 0.9, 0.7), 0.75 * smoothstep(0.12, 0.07, length(p - g2)));
  c += vec3(0.1, 0.12, 0.2) * smoothstep(0.55, 0.95, p.y) * 0.5;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
});
/** Paint for lips, brows and the inside of the mouth: its own colour in a little light. */
const paintStuff = () => new THREE.ShaderMaterial({
  vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide,
  vertexShader: 'varying vec3 vC; varying vec3 vN; varying vec3 vE;\nvoid main() { vC = color; vec4 m = modelViewMatrix * vec4(position, 1.0); vE = -m.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * m; }',
  fragmentShader: `varying vec3 vC; varying vec3 vN; varying vec3 vE;
void main() { vec3 n = normalize(vN), e = normalize(vE); if (dot(n, e) < 0.0) n = -n; vec3 h = normalize(vec3(-0.35, 0.8, 0.9)); float s = max(dot(n, normalize(h + e)), 0.0);
  gl_FragColor = vec4(vC * (0.78 + 0.3 * dot(n, h)) + vec3(1.0, 0.85, 0.7) * 0.09 * pow(s, 26.0), 1.0);
  #include <colorspace_fragment>
}`,
});
/** A geometry whose corners are written anew each frame. */
function live(corners, index, colors = null) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(corners * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(index);
  if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return g;
}
const strip = (rows, cols, first = 0) => { const list = []; for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = first + i * (cols + 1) + j, b = a + cols + 1; list.push(a, b, a + 1, b, b + 1, a + 1); } return list; };

const LID = { rows: 5, cols: 14 }, MOUTH = 18;
/** How far the picture of its glow reaches, in parts of its radius. */
const REACH = 2.1;
/** The pictures round a star are the same for every star (the game shows four more): their dots are worked out once, and each star gets a picture of its own of them. */
const worked = new Map(), once = (name, draw) => { if (!worked.has(name)) worked.set(name, draw()); return worked.get(name).clone(); };
/** The glow follows its outline: strong at the rim, gone before the picture ends. */
const glowPicture = () => {
  const sides = LINE.map(([ax, ay], i) => { const [bx, by] = LINE[(i + 1) % LINE.length], dx = bx - ax, dy = by - ay; return [ax, ay, dx, dy, dx * dx + dy * dy]; });
  return picture(192, (x, y) => { const X = x * REACH, Y = y * REACH; let near = 81; for (const [ax, ay, dx, dy, l] of sides) { const t = l ? clamp01(((X - ax) * dx + (Y - ay) * dy) / l) : 0, p = X - ax - dx * t, q = Y - ay - dy * t; near = Math.min(near, p * p + q * q); } const d = Math.sqrt(near), r = Math.hypot(x, y); return [1, 1, 1, clamp01(0.16 * Math.exp(-d / 0.07) + 0.6 * Math.exp(-d / 0.3)) * (1 - smooth((r - 0.5) / 0.48))]; });
};
const haloPicture = () => picture(256, (x, y) => { const r = Math.hypot(x, y); return [1, 1, 1, clamp01(0.75 * Math.exp(-((r / 0.34) ** 2)) + 0.4 * Math.exp(-r * 3.2)) * (1 - smooth((r - 0.45) / 0.53))]; });
export class Star {
  constructor(root) {
    this.root = new THREE.Group(); this.lean = new THREE.Group(); this.root.add(this.lean); root.add(this.root);
    this.u = { flare: { value: 0 }, clock: { value: 0 }, blush: { value: 1 } }; this.stuff = glowStuff(this.u); this.paint = paintStuff();
    this.body = quiet(new THREE.Mesh(bodyShape(), this.stuff)); this.lean.add(this.body);
    // Eyes: balls a little flattened, sunk in the face.
    this.eyes = [-1, 1].map((s) => { const m = quiet(new THREE.Mesh(new THREE.SphereGeometry(EYE.r, 26, 18), eyeStuff())); m.position.set(s * EYE.x, EYE.y, rise(s * EYE.x, EYE.y) - 0.012); m.scale.set(0.96, 1.16, 0.55); m.rotation.y = s * 0.12; this.lean.add(m); return m; });
    // Lids: upper and lower of both eyes in one mesh; a dark line of lashes at their edges in another.
    const n = (LID.rows + 1) * (LID.cols + 1), index = []; for (let k = 0; k < 4; k += 1) index.push(...strip(LID.rows, LID.cols, k * n));
    this.lids = quiet(new THREE.Mesh(live(n * 4, index), this.stuff)); this.lids.geometry.setAttribute('thick', new THREE.BufferAttribute(new Float32Array(n * 4).fill(0.42), 1)); this.lids.material.side = THREE.DoubleSide; this.lean.add(this.lids);
    const m = LID.cols + 1, li = [], lc = []; for (let k = 0; k < 4; k += 1) { li.push(...strip(2, LID.cols, k * m * 3)); for (let i = 0; i < m * 3; i += 1) lc.push(...(k % 2 ? [0.3, 0.085, 0.02] : [0.11, 0.03, 0.012])); }
    this.lash = quiet(new THREE.Mesh(live(m * 12, li, lc), this.paint)); this.lean.add(this.lash);
    // Brows.
    const bi = [], bc = []; for (let k = 0; k < 2; k += 1) { bi.push(...strip(4, 12, k * 65)); for (let i = 0; i < 65; i += 1) bc.push(0.3, 0.085, 0.018); }
    this.brows = quiet(new THREE.Mesh(live(130, bi, bc), this.paint)); this.lean.add(this.brows);
    // The mouth: the dark inside with teeth and tongue, and a round lip all the way about it.
    const M = MOUTH + 1, inIndex = strip(7, MOUTH), inColor = []; for (const c of [[0.13, 0.022, 0.012], [0.16, 0.028, 0.015], [0.98, 0.93, 0.84], [0.98, 0.93, 0.84], [0.15, 0.024, 0.014], [0.13, 0.02, 0.012], [0.8, 0.2, 0.16], [0.72, 0.16, 0.13]]) for (let j = 0; j < M; j += 1) inColor.push(...c);
    this.within = quiet(new THREE.Mesh(live(M * 8, inIndex, inColor), this.paint)); this.lean.add(this.within);
    const ring = MOUTH * 2, S = 6, lipIndex = []; for (let i = 0; i < ring; i += 1) for (let j = 0; j < S; j += 1) { const a = i * S + j, b = ((i + 1) % ring) * S + j, c = i * S + (j + 1) % S, d = ((i + 1) % ring) * S + (j + 1) % S; lipIndex.push(a, b, c, b, d, c); }
    this.lips = quiet(new THREE.Mesh(live(ring * S, lipIndex, Array.from({ length: ring * S }, () => [0.7, 0.17, 0.045]).flat()), this.paint)); this.lean.add(this.lips); this.ring = ring;
    // Round it: halo, rays, dust.
    this.near = sprites(1, once('glow', glowPicture), { order: -1, glow: 0.8 });
    this.halo = sprites(3, once('halo', haloPicture), { order: -2, glow: 0.9 });
    this.rays = sprites(2, once('rays', () => softRays(10, 256)), { order: -1, glow: 1 }); this.dusts = sprites(150, once('dust', dustGrain), { order: 5, glow: 0.9 });
    root.add(this.halo.mesh, this.near.mesh, this.rays.mesh, this.dusts.mesh);
    this.table = new Map();
  }

  /**
   * Where it is and what it does:
   *   x y z size · roll (leaning to a side), yaw, nod · squash (0 round, + wide, - tall) · flare · dim
   *   look [x, y] · lids [left, right] 0 open to 1 shut · joy 0 to 1 (the lower lids come up) · brow up, tilt
   *   mouth { open, wide, up, round }
   */
  show(p, clock) {
    const { root, lean } = this; root.visible = p.size > 0.01; this.now = p;
    this.halo.begin(); this.rays.begin(); this.near.begin();
    if (root.visible) {
      root.position.set(p.x, p.y, p.z); root.scale.setScalar(p.size); lean.rotation.set(p.nod ?? 0, p.yaw ?? 0, p.roll ?? 0, 'ZYX'); const q = p.squash ?? 0; lean.scale.set(1 + q, 1 - q, 1 + q * 0.5);
      this.u.flare.value = p.flare; this.u.clock.value = clock; this.u.blush.value = 0.75 + 0.35 * (p.joy ?? 0);
      const f = p.flare, s = p.size, z = p.z - 0.12 * s, beat = 1 + 0.03 * Math.sin(clock * 2.1), edge = Math.max(1.4 * s, 2 * (p.y - 0.33)), fits = (w) => Math.min(w, edge);
      this.near.add(p.x, p.y, z, 2 * REACH * s * (1 + 0.1 * f), 2 * REACH * s * (1 + 0.1 * f), '#ffb03c', (0.5 + 0.26 * f) * beat, p.roll ?? 0);
      this.halo.add(p.x, p.y, z - 0.05, fits(s * (4.0 + 1.1 * f)), fits(s * (4.0 + 1.1 * f)), '#ff9d2e', (0.24 + 0.3 * f) * beat); this.rays.add(p.x, p.y, z - 0.02, fits(s * (4.4 + 1.5 * f)), fits(s * (4.4 + 1.5 * f)), '#ffd68a', 0.05 + 0.3 * f, clock * 0.05);
      this.facing(p, clock);
    }
    this.halo.end(); this.rays.end(); this.near.end();
  }

  facing(p) {
    const look = p.look ?? [0, 0], lids = p.lids ?? [0, 0], joy = p.joy ?? 0;
    this.eyes.forEach((e) => { e.material.uniforms.look.value.set(clamp(look[0], -1, 1), clamp(look[1], -1, 1)); e.material.uniforms.wide.value = p.wide ?? 0; });
    // Lids: pieces of a shell just over the ball; from the brow down to their edge, or from the cheek up.
    const at = this.lids.geometry.getAttribute('position'), thick = this.lids.geometry.getAttribute('thick'), la = this.lash.geometry.getAttribute('position'), { rows, cols } = LID; let i = 0, l = 0;
    [-1, 1].forEach((s, k) => {
      const ball = this.eyes[k], cx = ball.position.x, cy = ball.position.y, cz = ball.position.z, rx = EYE.r * 0.96, ry = EYE.r * 1.16, rz = EYE.r * 0.55, shut = clamp01(lids[k]);
      for (const up of [1, -1]) {
        // The edge, in parts of the eye's half height, in its middle and at its corners.
        const open = up > 0 ? 0.74 + 0.16 * (p.wide ?? 0) : -0.74, to = -0.3, happy = 0.12, mid = up > 0 ? mix(open, to, shut) : mix(open, mix(to, happy, 0), Math.max(shut, 0)) + (joy > 0 ? joy * 0.62 * (1 - shut) : 0);
        const edge = (u) => mid * Math.sqrt(Math.max(0, 1 - (u * 0.99) ** 2)) + (up > 0 ? -0.08 : 0.06) * u * u * (1 - shut * 0.4) + (up < 0 ? joy * 0.05 : 0);
        for (let a = 0; a <= rows; a += 1) for (let b = 0; b <= cols; b += 1) {
          const u = ((b / cols) * 2 - 1) * 1.05, rim = up * Math.sqrt(Math.max(0, 1.12 - u * u)), e = clamp(edge(clamp(u, -1, 1)), -1.06, 1.06), v = mix(rim, e, a / rows), z = Math.sqrt(Math.max(0, 1.16 - u * u - v * v)), X = cx + u * rx * 1.05, Y = cy + v * ry * 1.05, own = cz + z * rz * 1.06, skin = rise(X, Y);
          at.setXYZ(i, X, Y, a === 0 ? skin - 0.006 : Math.max(own, skin + 0.002)); thick.setX(i, clamp01(depth(X, Y) / 0.42)); i += 1;
        }
        // The line of lashes along that edge.
        for (let a = 0; a < 3; a += 1) for (let b = 0; b <= cols; b += 1) {
          const u = ((b / cols) * 2 - 1) * 1.0, e = edge(u), w = (up > 0 ? 0.105 : 0.04) * (1 - 0.6 * u ** 4) * (up > 0 ? 1 + 0.35 * s * u : 1), v = e + (up > 0 ? 1 : -1) * w * (a / 2 - 0.35), z = Math.sqrt(Math.max(0, 1.2 - u * u - v * v)), X = cx + u * rx * 1.05, Y = cy + v * ry * 1.05;
          la.setXYZ(l, X, Y, Math.max(cz + z * rz * 1.06, rise(X, Y)) + (a === 1 ? 0.007 : 0.003)); l += 1;
        }
      }
    });
    at.needsUpdate = la.needsUpdate = thick.needsUpdate = true; this.lids.geometry.computeVertexNormals();
    // A lid grows out of the face: at its root it is lit as the face is there.
    const n = this.lids.geometry.getAttribute('normal'), one = (rows + 1) * (cols + 1);
    for (let k = 0; k < n.count; k += 1) { const x = at.getX(k), y = at.getY(k), e = 0.01, sx = (rise(x - e, y) - rise(x + e, y)) / (2 * e), sy = (rise(x, y - e) - rise(x, y + e)) / (2 * e), l = Math.hypot(sx, sy, 1), m = smooth((Math.floor((k % one) / (cols + 1)) / rows) * 1.1 - 0.1) * 0.6, z = n.getZ(k) < 0 ? -1 : 1; n.setXYZ(k, mix(sx / l, n.getX(k) * z, m), mix(sy / l, n.getY(k) * z, m), mix(1 / l, n.getZ(k) * z, m)); } this.lash.geometry.computeVertexNormals();
    // Brows: soft bows, thick within.
    const ba = this.brows.geometry.getAttribute('position'); let b = 0;
    [-1, 1].forEach((s, k) => { const up = (p.brow ?? 0) * 0.07 + (k ? (p.brow1 ?? 0) : 0) * 0.06, tilt = p.tilt ?? 0; for (let a = 0; a <= 4; a += 1) for (let c = 0; c <= 12; c += 1) { const t = (c / 12) * 2 - 1, w = 0.017 * Math.sqrt(Math.max(0, 1 - t ** 4)) * (1 - 0.35 * s * t), X = s * EYE.x * 1.02 + t * 0.088, Y = EYE.y + 0.178 + up + 0.026 * (1 - t * t) - s * t * (0.012 + tilt * 0.05) + (a / 2 - 1) * w; ba.setXYZ(b, X, Y, rise(X, Y) + 0.002 + 0.014 * Math.sqrt(Math.max(0, 1 - (a / 2 - 1) ** 2)) * Math.sqrt(Math.max(0, 1 - t ** 4))); b += 1; } });
    ba.needsUpdate = true; this.brows.geometry.computeVertexNormals();
    this.mouthing(p.mouth ?? {});
  }

  mouthing({ open = 0, wide = 0, up = 0.6, round = 0 }) {
    const W = 0.118 * (1 + 0.28 * wide - 0.42 * round), y0 = -0.155, high = 0.012 + 0.03 * open + 0.02 * round * open, low = 0.012 + 0.125 * open, bend = 0.05 * up;
    const top = (u) => y0 + bend * u * u - bend * 0.35 + high * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.12 * Math.exp(-((u / 0.16) ** 2))), foot = (u) => y0 + bend * u * u - bend * 0.35 - low * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.4));
    const g = this.within.geometry.getAttribute('position'), rows = [0, 0.02, 0.03, 0.27, 0.28, 0.6, 0.64, 1], shown = open > 0.03; this.within.visible = shown; let i = 0;
    if (shown) { rows.forEach((v, r) => { for (let j = 0; j <= MOUTH; j += 1) { const u = (j / MOUTH) * 2 - 1, a = top(u), f = foot(u), deep = r > 1 && r < 4 ? -0.002 : r > 5 ? 0.0 : -0.012, y = r > 5 ? mix(a, f, mix(v, 1, 0.55 * u * u * (r === 6 ? 1 : 0))) : mix(a, f, v), X = u * W * 0.98; g.setXYZ(i, X, y, rise(X, y) + 0.008 + deep * 0.4); i += 1; } }); g.needsUpdate = true; this.within.geometry.computeVertexNormals(); }
    const lip = this.lips.geometry.getAttribute('position'), S = 6, n = this.ring; i = 0;
    for (let k = 0; k < n; k += 1) {
      const over = k <= MOUTH, u = over ? (k / MOUTH) * 2 - 1 : 1 - ((k - MOUTH) / MOUTH) * 2, end = Math.sqrt(Math.max(0, 1 - u * u)), X = u * W, y = over ? top(u) : foot(u), fat = (over ? 0.0125 : 0.0165) * (0.42 + 0.58 * end);
      for (let j = 0; j < S; j += 1) { const a = (j / S) * TAU, Y = y + Math.cos(a) * fat * (over ? 1 : -1), x = X + (Math.abs(u) > 0.98 ? Math.sign(u) * Math.cos(a) * fat * 0.5 : 0); lip.setXYZ(i, x, Y, rise(x, Y) + 0.006 + Math.sin(a) * fat * 0.95); i += 1; }
    }
    lip.needsUpdate = true; this.lips.geometry.computeVertexNormals();
  }

  /**
   * Fine gold dust along its way. `where(t)` gives { x, y, z, size } at any second; `t` now.
   * A grain is born every 1/45 s where the star then was, if it was moving, and sinks slowly.
   */
  dust(where, t, clock, more = 0) {
    this.dusts.begin(); const EVERY = 1 / 45, LIFE = 2.3, first = Math.floor(t / EVERY);
    for (let k = 0; k < LIFE / EVERY; k += 1) {
      const n = first - k, born = n * EVERY, age = t - born; if (born < 0) break;
      const a = where(born), b = where(Math.max(0, born - 0.06)), fast = clamp01(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) / 0.06 / 0.9) + more; if (fast < 0.06 || a.size < 0.05) continue;
      if (some(n, 1) > 0.35 + 0.65 * fast) continue;
      const turn = some(n, 2) * TAU, far = a.size * (0.25 + 0.65 * Math.sqrt(some(n, 3))), life = LIFE * (0.55 + 0.45 * some(n, 4)); if (age > life) continue;
      const k1 = age / life, x = a.x + Math.cos(turn) * far + 0.06 * Math.sin(age * 2 + n), y = a.y + Math.sin(turn) * far * 0.8 - 0.16 * age * age * 0.6 - 0.05 * age, size = (0.02 + 0.045 * some(n, 5) ** 2) * (1 + 0.5 * Math.sin(clock * 9 + n)) * Math.sin(Math.PI * Math.min(1, k1 * 1.1 + 0.12)) * 1.6;
      this.dusts.add(x, y, a.z - 0.35 * a.size, size, size, ['#ffd98a', '#ffc04d', '#fff0c8'][n % 3 < 0 ? 0 : n % 3], 0.95 * (1 - k1 * k1), n);
    }
    this.dusts.end();
  }

  remove() { for (const many of [this.halo, this.near, this.rays, this.dusts]) { many.mesh.removeFromParent(); many.dispose(); } }
}

/** Many small stars, one thing to draw: the picture in the sky, and the friends that answer. */
export class Littles {
  constructor(root, count = 20) {
    this.mesh = quiet(new THREE.InstancedMesh(bodyShape(true), new THREE.ShaderMaterial({
      fog: false, toneMapped: false,
      vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vE; varying float vF;\nvoid main() { vP = position; vF = instanceColor.x; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vE = -m.xyz; vN = normalMatrix * mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * m; }',
      fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec3 vE; varying float vF;
void main() { float f = max(dot(normalize(vN), normalize(vE)), 0.0), r = length(vP.xy); vec3 c = mix(vec3(1.0, 0.55, 0.06), vec3(1.0, 0.86, 0.5), exp(-r * r * mix(6.0, 1.6, vF)) * (0.7 + 0.3 * vF)); c = mix(c, vec3(1.0, 0.84, 0.44), 0.8 * pow(1.0 - f, 2.2));
  gl_FragColor = vec4(c * (0.86 + 0.14 * vF), 1.0);
  #include <colorspace_fragment>
}`,
    }), count));
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.count = count; this.many = 0;
    this.glow = sprites(count * 2, picture(96, (x, y) => { const r = Math.hypot(x, y); return [1, 1, 1, clamp01(0.55 * Math.exp(-r * r * 9) + 0.4 * Math.exp(-r * 4)) * (1 - smooth((r - 0.5) / 0.48))]; }), { order: 2, glow: 0.9 });
    root.add(this.mesh, this.glow.mesh); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3();
  }
  begin() { this.many = 0; this.glow.begin(); }
  add(x, y, z, size, flare = 0, turn = 0, lean = 0) {
    if (size < 0.003 || this.many >= this.count) return; const s = size * (1 + 0.22 * flare);
    this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(0, lean, turn)), this.s.setScalar(s)); this.mesh.setMatrixAt(this.many, this.m); this.mesh.instanceColor.setX(this.many, flare); this.many += 1;
    this.glow.add(x, y, z - 0.03, s * (4.6 + 2.4 * flare), s * (4.6 + 2.4 * flare), '#ffae42', 0.5 + 0.45 * flare);
  }
  end() { this.mesh.count = this.many; this.mesh.visible = this.many > 0; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; this.glow.end(); }
  remove() { this.glow.mesh.removeFromParent(); this.glow.dispose(); this.mesh.dispose(); }
}
