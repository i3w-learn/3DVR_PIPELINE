/**
 * The bodies of "Aloo Kachaloo": a real potato (and a real aubergine) that has a
 * face.
 *
 * SHAPE (`Shape`). A lumpy round thing: a height, a width, how pointed, how it
 * leans over, and a list of lumps and dents, no two sides alike. In front it is
 * worked like clay for the face: soft hollows for the eyes, a button of a nose,
 * cheeks, a chin. `rise(x, y)` says how far forward it is at a place of the face,
 * `lean` which way it looks there; the lids and lips of chauka-face.js are pieces
 * of this same surface.
 *
 * STUFF (`skinStuff`). A photograph of a potato's skin (textures/chauka_skin.webp,
 * made by tools/build/chauka-skin.js), laid on from three sides, with its pores
 * and flakes as real small hollows (chauka_pores.webp). Over it what is each
 * one's own: warm cheeks, dry earth on the back, the dents where a potato
 * sprouts. Light sinks a little into it where it ends, and glows at the rim.
 */
import { clamp01, mix, smooth } from './sawan-stuff.js';

const bump = (dx, dy, sx, sy) => Math.exp(-((dx / sx) ** 2) - ((dy / sy) ** 2));

export class Shape {
  /**
   * `a` half as high, `b` half as wide, `deep` how deep against its width, `k` how pointed above, `full` how full (2 is an egg), `bend` how far it leans over;
   * `lumps`: [round it, height -1 to 1, how wide, how high]; `face`: where all is, in metres: eye { x, y, w, up, low, ball, turn }, nose { y, w, out }, mouth { y, w }, cheek { x, y, out }, `chin`.
   */
  constructor({ a, b, deep = 0.94, k = 0.1, full = 2.1, bend = 0, waist = null, lumps = [], face }) {
    Object.assign(this, { a, b, deep, k, full, bend, waist, face }); this.lumps = lumps.map(([f, t, wide, high]) => { const c = Math.sqrt(Math.max(0, 1 - t * t)); return [Math.sin(f) * c, t, Math.cos(f) * c, 2 / (wide * wide), high]; }); this.table();
  }
  round(y) { const t = Math.max(-1, Math.min(1, y / this.a)); let r = this.b * (1 - Math.abs(t) ** this.full) ** (1 / this.full) * (1 - this.k * t); if (this.waist) r *= 1 - this.waist[1] * smooth((t - this.waist[0]) / (1 - this.waist[0])); return r; }
  swell(f, y) { const t = Math.max(-1, Math.min(1, y / this.a)), c = Math.sqrt(1 - t * t), x = Math.sin(f) * c, z = Math.cos(f) * c; let s = 1; for (const [a, b, d, w, h] of this.lumps) { const q = (1 - (a * x + b * t + d * z)) * w; if (q < 7) s += h * Math.exp(-q); } return s; }
  over(y) { const t = y / this.a; return this.bend * (t * t - 0.3); }
  /** What the face adds. */
  carve(x, y) {
    const { eye: E, nose: N, mouth: M, cheek: C, chin } = this.face, s = Math.abs(x), q = E.w / 0.051; if (s > E.x * 2.5 || y > E.y + 0.16 * q || y < M.y - 0.13 * q) return 0;
    return -0.0105 * q * bump(s - E.x, y - E.y + 0.017 * q, 0.06 * q, 0.052 * q) + 0.0036 * q * bump(s - E.x, y - E.y - 0.054 * q, 0.06 * q, 0.022 * q) + N.out * bump(x, y - N.y, N.w, N.w * 0.88) + N.out * 0.17 * bump(x, y - N.y - N.w * 1.1, N.w * 0.85, N.w * 1.1)
      + C.out * bump(s - C.x, y - C.y, 0.044 * q, 0.034 * q) + 0.005 * q * bump(x, y - M.y, M.w, 0.032 * q) + 0.004 * q * bump(x, y - chin, 0.04 * q, 0.02 * q);
  }
  front(x, y) { const X = x - this.over(y), r = this.round(y); let f = Math.asin(Math.max(-1, Math.min(1, X / Math.max(1e-4, r)))), R = r; for (let i = 0; i < 3; i += 1) { R = r * this.swell(f, y); f = Math.asin(Math.max(-1, Math.min(1, X / Math.max(1e-4, R)))); } return Math.cos(f) * R * this.deep + this.carve(x, y); }
  /** Worked out once, on a fine net: how far forward, and which way it looks. */
  table() {
    const N = this.N = 112, W = this.W = this.b * 0.93, H = this.H = this.a * 0.95, z = this.z = new Float32Array(N * N), n = this.n = new Float32Array(N * N * 2), e = 0.0025; for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const x = mix(-W, W, i / (N - 1)), y = mix(-H, H, j / (N - 1)), k = j * N + i; z[k] = this.front(x, y); n[k * 2] = Math.max(-4, Math.min(4, (this.front(x + e, y) - this.front(x - e, y)) / (2 * e))); n[k * 2 + 1] = Math.max(-4, Math.min(4, (this.front(x, y + e) - this.front(x, y - e)) / (2 * e))); }
  }
  spot(x, y) { const { N, W, H } = this, u = clamp01((x + W) / (2 * W)) * (N - 1), v = clamp01((y + H) / (2 * H)) * (N - 1), i = Math.min(N - 2, Math.floor(u)), j = Math.min(N - 2, Math.floor(v)); this.p = u - i; this.q = v - j; return j * N + i; }
  rise(x, y) { const k = this.spot(x, y), { p, q, N, z } = this; return (z[k] * (1 - p) + z[k + 1] * p) * (1 - q) + (z[k + N] * (1 - p) + z[k + N + 1] * p) * q; }
  lean(x, y, out) { const k = this.spot(x, y), { p, q, N, n } = this, at = (c) => (n[k * 2 + c] * (1 - p) + n[k * 2 + 2 + c] * p) * (1 - q) + (n[(k + N) * 2 + c] * (1 - p) + n[(k + N) * 2 + 2 + c] * p) * q, dx = at(0), dy = at(1), l = Math.hypot(dx, dy, 1); return out.set(-dx / l, -dy / l, 1 / l); }
  /** A place of the bare body: `f` round it (0 is the front), and `off` over it. */
  on(f, y, off = 0, out = new THREE.Vector3()) {
    const at = (g, h, o) => { const c = Math.max(-this.a, Math.min(this.a, h)), R = this.round(c) * this.swell(g, c); return o.set(Math.sin(g) * R + this.over(c), c, Math.cos(g) * R * this.deep); }; at(f, y, out); if (!off) return out;
    const e = 0.004, A = at(f + e / this.b, y, T1).sub(at(f - e / this.b, y, T2)), B = at(f, Math.min(this.a, y + e), T3).sub(at(f, Math.max(-this.a, y - e), T4)); A.cross(B).normalize(); return out.addScaledVector(A, off);
  }

  /** The whole body as a net: many small corners in front, few behind. `foot`: where it ends below. */
  body({ cols = 64, rows = 42, foot = -0.9998 } = {}) {
    const fs = [], ys = [], top = 8; for (let i = 0; i <= cols; i += 1) { const k = (i / cols) * 2 - 1, a = Math.abs(k); fs.push(Math.sign(k) * (a < 0.68 ? (a / 0.68) * 0.95 : mix(0.95, Math.PI, ((a - 0.68) / 0.32) ** 1.2))); }
    for (let i = 0; i <= top; i += 1) ys.push(this.a * Math.cos((i / top) * 0.9)); const y1 = ys.at(-1), low = -this.a * 0.72, end = 7; for (let i = 1; i <= rows - top - end; i += 1) ys.push(mix(y1, low, i / (rows - top - end))); const c0 = Math.acos(-0.72), c1 = Math.acos(foot); for (let i = 1; i <= end; i += 1) ys.push(this.a * Math.cos(mix(c0, c1, i / end)));
    const at = [], index = [], n = fs.length, P = new THREE.Vector3(); for (const y of ys) for (const f of fs) { this.on(f, y, 0, P); if (P.z > 0) P.z += this.carve(P.x, P.y); at.push(P.x, P.y, P.z); }
    for (let j = 0; j < ys.length - 1; j += 1) for (let i = 0; i < n - 1; i += 1) { const a = j * n + i, b = a + n; if (j) index.push(a, b, a + 1); index.push(b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals();
    const N = g.getAttribute('normal'), v = new THREE.Vector3(), w = new THREE.Vector3(); for (let j = 0; j < ys.length; j += 1) { const a = j * n, b = a + n - 1; v.fromBufferAttribute(N, a).add(w.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } v.set(0, 0, 0); for (let i = 0; i < n; i += 1) v.add(w.fromBufferAttribute(N, n + i)); v.normalize(); for (let i = 0; i < n; i += 1) N.setXYZ(i, v.x, v.y, v.z); return owned(g);
  }
  /** A plain small one inside it, which throws its shadow. */
  core(k = 0.93) { const at = [], index = [], P = new THREE.Vector3(), R = 9, C = 14; for (let j = 0; j <= R; j += 1) for (let i = 0; i <= C; i += 1) { this.on((i / C) * Math.PI * 2, this.a * Math.cos((j / R) * Math.PI) * 0.999, 0, P); at.push(P.x * k, P.y * k, P.z * k); } for (let j = 0; j < R; j += 1) for (let i = 0; i < C; i += 1) { const a = j * (C + 1) + i, b = a + C + 1; index.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals(); const m = new THREE.Mesh(g, SHADE); m.userData = { castShadow: true, receiveShadow: false }; return m; }
}
const T1 = new THREE.Vector3(), T2 = new THREE.Vector3(), T3 = new THREE.Vector3(), T4 = new THREE.Vector3();
/** Seen by the sun only: it writes nothing into the picture. */
const SHADE = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

/** Give a geometry its tint and kind: 0 the body itself (with the holes for eyes and mouth); from 1 on a piece laid on it: 1 none of the tint, 1.36 all of it, 1.46 and wet. */
export function owned(g, tint = [1, 1, 1], kind = 0) { const n = g.getAttribute('position').count, list = new Float32Array(n * 4); for (let i = 0; i < n; i += 1) list.set([...tint, kind], i * 4); g.setAttribute('own', new THREE.BufferAttribute(list, 4)); return g; }

/** The photographs of the skin, once for all who wear it. */
let photos = null;
export function skinPhotos() {
  if (photos) return photos; const load = (file, color) => { const t = new THREE.TextureLoader().load(`assets/textures/${file}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; };
  photos = { skin: load('chauka_skin.webp', true), pores: load('chauka_pores.webp', false) }; return photos;
}
export const skinsHere = () => Boolean(photos?.skin.image && photos?.pores.image);
export function letSkinsGo() { photos?.skin.dispose(); photos?.pores.dispose(); photos = null; }

/** The numbers one body goes by. */
export function bodyNumbers(shape, { tile = 1.9, tint = [1, 1, 1], buds = [], dirt = 0, belt = [0, 0.001, 0], limb = 0, dimple = 0 } = {}) {
  const { eye: E, nose: N, cheek: C, mouth: M } = shape.face, { skin, pores } = skinPhotos();
  return {
    skin: { value: skin }, pores: { value: pores }, tile: { value: tile }, tint: { value: new THREE.Color(...tint) }, limb: { value: limb }, dirt: { value: dirt }, belt: { value: new THREE.Vector3(...belt) }, dimple: { value: dimple },
    eye: { value: new THREE.Vector4(E.x, E.y, E.w, E.up) }, eye2: { value: new THREE.Vector3(E.low, C.x, C.y) }, nose: { value: new THREE.Vector3(N.y, N.w, M.w) }, size: { value: new THREE.Vector2(shape.a, shape.b) }, buds: { value: Array.from({ length: 5 }, (_, i) => new THREE.Vector4(...(buds[i] ?? [9, 9, 9, 0.01]))) },
    slot: { value: new THREE.Vector4() }, slot2: { value: new THREE.Vector4() }, joy: { value: 0 }, blush: { value: 1 }, glow: { value: 0 },
  };
}
/** The edges of the mouth, the same in the shader as in chauka-face.js: `slot` = half width, height, bend, how high over it; `slot2` = how low under it, how crooked, how far its lower lip is drawn up. */
export const SLOT = `float mouthTop(float u) { return slot.y + slot2.y * u + slot.z * u * u - slot.z * 0.35 + slot.w * sqrt(max(0.0, 1.0 - u * u)) * (1.0 - 0.14 * exp(-(u / 0.17) * (u / 0.17))); }
float mouthFoot(float u) { return slot.y + slot2.y * u + slot2.z * (1.0 - u * u) + slot.z * u * u - slot.z * 0.35 - slot2.x * sqrt(max(0.0, 1.0 - pow(abs(u), 2.4))); }`;

const HEAD = `#include <common>
precision highp float;
uniform mat3 normalMatrix; varying vec4 vOwn; varying vec3 vOn; varying vec3 vUp; uniform sampler2D skin; uniform sampler2D pores; uniform float tile; uniform vec3 tint; uniform float limb; uniform float dirt; uniform vec3 belt; uniform float dimple;
uniform vec4 eye; uniform vec3 eye2; uniform vec3 nose; uniform vec2 size; uniform vec4 buds[5]; uniform vec4 slot; uniform vec4 slot2; uniform float joy; uniform float blush; uniform float glow;
${SLOT}
vec3 bend = vec3(0.0); float wetness = 0.0, dusty = 0.0, still0 = 0.0, shut0 = 1.0;
float hump(vec2 d, vec2 s) { d /= s; return exp(-dot(d, d)); }`;
const HOLES = `vec3 p = vOn; bool bare = vOwn.a < 0.5 && limb < 0.5;
  if (bare && p.z > 0.0 && slot2.x > 0.0016) { float mu = p.x / slot.x; if (abs(mu) < 1.0 && p.y < mouthTop(mu) && p.y > mouthFoot(mu)) discard; }
  if (bare && p.z > 0.0) { vec2 o = vec2(abs(p.x) - eye.x, p.y - eye.y); o /= vec2(eye.z * 1.02, o.y > 0.0 ? eye.w * 1.2 : eye2.x * 1.26); if (dot(o, o) < 1.0) discard; }`;
/** Shade in the hollows of the face, and the pit of a dimple. */
const CLAY = `float front = step(0.0, p.z) * (1.0 - limb), hollow = 0.32 * hump(vec2(p.x, p.y - nose.x + nose.y * 1.1), vec2(nose.y * 1.1, nose.y * 0.36));
  { vec2 pit = vec2(abs(p.x) - slot.x * 1.07, p.y - slot.y - slot.z * 0.64); hollow += (0.3 + 0.25 * joy) * exp(-dot(pit, pit) / 0.00006); vec2 dm = vec2(p.x + (nose.z + 0.042), p.y - slot.y - 0.012 - 0.01 * joy) / vec2(0.0105, 0.0135); float dk = exp(-dot(dm, dm)) * dimple * (0.3 + 0.7 * joy) * front; hollow += 0.55 * dk; bend.xy += dm * dk * 0.75; }`;
const LIGHT = `{
  vec3 fall = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse; float light = min(1.4, dot(fall, vec3(0.333)) / max(0.05, dot(diffuseColor.rgb, vec3(0.333)))), away = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
  outgoingLight += RIM * away * (0.05 + 0.3 * light) * shut0;
#if NUM_DIR_LIGHTS > 0
  float sun = dot(normal, directionalLights[0].direction); outgoingLight += diffuseColor.rgb * directionalLights[0].color * 0.3183 * SINKS * smoothstep(-0.75, 0.1, sun) * (1.0 - smoothstep(0.0, 0.75, sun)) * shut0;
#endif
  outgoingLight += vec3(1.0, 0.72, 0.4) * 0.12 * glow * diffuseColor.rgb;
}
#include <opaque_fragment>`;
const wired = (m, u, key, body, rough, rim, sinks) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 own; varying vec4 vOwn; varying vec3 vOn; varying vec3 vUp; uniform float limb; uniform float joy; uniform vec3 eye2; uniform vec4 eye;')
      // A smile lifts the cheeks, and all that lies on them with them.
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = own; vOn = position; vUp = normal; if (limb < 0.5 && position.z > 0.0) { vec2 ck = vec2(abs(position.x) - eye2.y * 0.98, position.y - eye2.z - 0.006) / (eye.z * vec2(0.82, 0.62)); float up = exp(-dot(ck, ck)) * joy * eye.z; transformed.z += 0.2 * up; transformed.y += 0.09 * up; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', HEAD).replace('#include <color_fragment>', `#include <color_fragment>\n  { ${HOLES}\n${body} }`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = ${rough};`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(normal + normalMatrix * bend * faceDirection * (1.0 - 0.8 * wetness));')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n  reflectedLight.indirectDiffuse *= shut0; reflectedLight.indirectSpecular *= shut0;')
      .replace('#include <opaque_fragment>', LIGHT.replace('RIM', rim).replace('SINKS', sinks));
  };
  m.customProgramCacheKey = () => key; return m;
};

/** A potato's skin. */
export function skinStuff(u) {
  return wired(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, side: THREE.DoubleSide, shadowSide: THREE.FrontSide }), u, 'chauka-skin', `
  // The photograph, laid on from the three sides.
  vec3 w = pow(abs(normalize(vUp)), vec3(4.0)); w /= w.x + w.y + w.z; vec3 q = p * tile; vec2 qx = q.zy + 0.13, qy = q.xz + 0.37, qz = q.xy + 0.71;
  vec3 c = texture2D(skin, qx).rgb * w.x + texture2D(skin, qy).rgb * w.y + texture2D(skin, qz).rgb * w.z, a = texture2D(pores, qx).rgb - vec3(0.5, 0.5, 0.62), b = texture2D(pores, qy).rgb - vec3(0.5, 0.5, 0.62), d = texture2D(pores, qz).rgb - vec3(0.5, 0.5, 0.62);
  float hole = a.b * w.x + b.b * w.y + d.b * w.z, broad = texture2D(pores, q.xy * 0.21 + q.z * 0.13).b + texture2D(skin, q.xy * 0.13 + q.z * 0.07).g * 1.6 - 1.05;
  // Round eyes and mouth the skin is finer, as a child's is.
  still0 = bare || vOwn.a >= 0.5 ? step(0.0, p.z) * max(max(hump(vec2(abs(p.x) - eye.x, p.y - eye.y), eye.zz * 1.7), hump(vec2(p.x, p.y - slot.y), vec2(nose.z * 1.6, eye.z * 0.95))), hump(vec2(abs(p.x) - eye2.y, p.y - eye2.z), eye.zz)) : 0.0; still0 = mix(still0, 0.5, limb);
  bend = (vec3(0.0, a.g, a.r) * w.x + vec3(b.r, 0.0, b.g) * w.y + vec3(d.rg, 0.0) * w.z) * mix(1.5, 0.55, still0);
  c = mix(c, vec3(0.45, 0.262, 0.1), 0.5 * still0) * tint; c *= 1.0 + 0.45 * hole * (1.0 - 0.5 * still0); c = mix(c, c * vec3(0.86, 0.7, 0.5), smoothstep(-0.1, 0.35, broad) * 0.55 * (1.0 - still0)); c = mix(c, c * vec3(1.1, 1.08, 1.0), still0);
  ${CLAY}
  // Warm cheeks, a warm tip of the nose, and the soft red round the lids.
  float ck = hump(vec2(abs(p.x) - eye2.y, p.y - eye2.z - 0.006 * joy), eye.zz * vec2(0.8, 0.62)), tip = hump(vec2(p.x, p.y - nose.x), nose.yy * 1.15); c = mix(c, vec3(0.72, 0.215, 0.11), front * (0.52 * ck * blush * (0.75 + 0.4 * joy) + 0.2 * tip)); c = mix(c, vec3(0.42, 0.2, 0.09), 0.3 * front * hump(vec2(abs(p.x) - eye.x, p.y - eye.y), eye.zz * 1.2));
  // Dents where it will sprout, each with a small brow over it.
  for (int i = 0; i < 5; i += 1) { vec3 o = p - buds[i].xyz; float r = length(o) / buds[i].w; if (r < 2.0 && limb < 0.5) { float in0 = exp(-r * r * 3.2), line = exp(-pow((o.y / buds[i].w - 0.42 + 0.5 * pow(length(o.xz) / buds[i].w, 2.0)) / 0.16, 2.0)) * smoothstep(1.3, 0.6, r); c *= mix(vec3(1.0), vec3(0.46, 0.34, 0.27), clamp(0.75 * in0 + 0.55 * line, 0.0, 0.95)); bend.y += line * 0.9; } }
  // Dry earth on his back and in the hollows.
  { float back = smoothstep(0.35, -0.8, p.z / size.y) + 0.55 * smoothstep(0.55, 0.98, p.y / size.x) + 0.4 * smoothstep(0.6, 1.02, abs(p.x) / size.y), clod = smoothstep(0.32, 0.75, back * 0.7 + 1.3 * broad - 1.4 * hole - 0.25); dusty = clod * dirt * (1.0 - limb) * (1.0 - still0); c = mix(c, vec3(0.155, 0.088, 0.047) * (1.0 + 0.8 * hole + 0.5 * broad), 0.78 * dusty); }
  c *= mix(vec3(1.0), vec3(0.66, 0.42, 0.32), clamp(hollow, 0.0, 0.9) * front);
  // In the shade of what it wears, and of the ground.
  shut0 = 1.0 - (1.0 - limb) * (belt.z * exp(-pow((p.y - belt.x) / belt.y, 2.0)) + 0.4 * smoothstep(-0.55, -1.0, p.y / size.x)); c *= mix(vec3(0.62, 0.5, 0.42), vec3(1.0), shut0);
  if (!bare) { c = mix(c, vOwn.rgb, clamp((vOwn.a - 1.0) * 2.5, 0.0, 0.92)); wetness = smoothstep(1.36, 1.46, vOwn.a); }
  diffuseColor.rgb = c;`, 'mix(mix(0.66, 0.5, still0) + 0.3 * dusty, 0.24, wetness)', 'vec3(1.0, 0.7, 0.36) * (1.0 - 0.6 * dusty)', 'vec3(0.42, 0.21, 0.09)');
}
export { HEAD, wired, CLAY };
