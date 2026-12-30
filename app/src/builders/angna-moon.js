/**
 * Chanda Mama's head: a real moon, as big as a child's arms can hold.
 *
 * SHAPE. A ball. In front it is worked like clay, as Humpty's shell is
 * (kila-shell.js): hollows for the eyes, a good round nose, full cheeks, a chin
 * (`rise`: how far forward the face is at a place of it). Lids and lips
 * (angna-face.js) are pieces of this same surface.
 *
 * STUFF. The real moon: ivory ground with fine rough grain, and on it the large soft
 * grey seas, at the brow, the temples and the side of the cheek, as one knows them
 * from the sky; a few fine craters with a lit rim, and one young one low down with
 * bright rays (`moonMap`). The map is laid on from the front, so that no seam or
 * pole is ever seen. He is lit like a ball: warm ivory where the lamps reach him,
 * soft blue grey on the other side. The glow is round him, not in his face.
 */
import { clamp01, mix, smooth } from './angna-stuff.js';

/** Half as wide as it is, in metres; the middle of the ball is 0. */
export const MOON = 0.272;
export const round = (y) => Math.sqrt(Math.max(0, MOON * MOON - y * y));
const bump = (dx, dy, sx, sy) => Math.exp(-((dx / sx) ** 2) - ((dy / sy) ** 2));
/** The eyes: where; half as wide as they open, how far over and under the middle; the ball (three half-widths), and how far it is turned outwards. */
export const EYE = { x: 0.098, y: 0.046, w: 0.069, up: 0.055, low: 0.042, ball: [0.1, 0.092, 0.066], turn: 0.35 };
export const NOSE = -0.032, MOUTH = { y: -0.137, w: 0.08 }, LIP = -0.088;
/** What the face adds to the ball. */
export function carve(x, y) {
  const s = Math.abs(x); if (s > 0.23 || y > 0.2 || y < -0.24) return 0;
  return -0.0145 * bump(s - EYE.x, y - 0.05, 0.078, 0.064) + 0.0085 * bump(s - 0.09, y - 0.128, 0.07, 0.022)
    // An uncle's nose: a round tip, two soft wings, a bridge that runs up between the eyes.
    + 0.047 * bump(x, y - NOSE, 0.03, 0.0255) + 0.015 * bump(s - 0.031, y - NOSE + 0.007, 0.0135, 0.0135) + 0.0085 * bump(x, y - NOSE - 0.045, 0.017, 0.034)
    + 0.02 * bump(s - 0.142, y + 0.062, 0.046, 0.038) + 0.007 * bump(x, y + 0.125, 0.08, 0.036) + 0.0105 * bump(x, y + 0.202, 0.046, 0.022);
}
/** How far forward the face is at a place of it. */
export const rise = (x, y) => { const r = round(y); return Math.sqrt(Math.max(0, r * r - x * x)) + carve(x, y); };
/** The way the face looks at a place. */
export function lean(x, y, out) { const e = 0.003, dx = (rise(x + e, y) - rise(x - e, y)) / (2 * e), dy = (rise(x, y + e) - rise(x, y - e)) / (2 * e), l = Math.hypot(dx, dy, 1); return out.set(-dx / l, -dy / l, 1 / l); }

/* ---------------------------------------------------------------- craters -- */

/** The craters one can count: where on him (x, y), how wide. Few, fine, and none where he smiles. */
const GREAT = [[0.112, 0.196, 0.0125], [-0.03, 0.214, 0.016], [-0.2, 0.128, 0.0105], [0.218, 0.078, 0.013], [-0.232, -0.022, 0.012], [0.196, -0.142, 0.0115], [-0.158, -0.178, 0.014], [0.036, 0.247, 0.009], [-0.112, 0.222, 0.0075], [0.236, -0.02, 0.0075]];
/** The young one low on his cheek's side, whose bright dust lies in rays far round it. */
const RAYS = [0.094, -0.218, 0.0135];
/** The seas, as they lie on the moon one sees: the great round one on the brow, two beside it that run together, the wide one down his left temple, one at the side of the cheek, and a small oval by itself. [x, y, how wide, how long, turned, how dark]; the last ones lie behind. */
const SEAS = [[-0.36, 0.74, 0.27, 0.23, 0.3, 1], [0.24, 0.8, 0.19, 0.17, 0, 0.85], [0.56, 0.6, 0.25, 0.2, -0.7, 1], [-0.82, 0.36, 0.22, 0.4, 0.35, 0.92], [-0.77, -0.3, 0.17, 0.25, -0.35, 0.8], [0.84, 0.14, 0.1, 0.17, 0.1, 0.95], [0.72, -0.5, 0.15, 0.2, 0.5, 0.55]];
const N = 512;
/** From the picture (-1 to 1 both ways) to the way out of the ball: the front is its middle, the back its rim. */
const wayOf = (X, Y) => { const q = 4 * (X * X + Y * Y), k = 2 * Math.sqrt(Math.max(0, 1 - q / 4)); return [X * k, Y * k, 1 - q / 2]; };
/** Red and green: how the ground leans. Blue: how light it is. Alpha: how deep in a crater. */
export function moonMap() {
  const high = new Float32Array(N * N), deep = new Float32Array(N * N), pale = new Float32Array(N * N).fill(0.5), way = new Float32Array(N * N * 3), inside = new Uint8Array(N * N);
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const X = ((i + 0.5) / N) * 2 - 1, Y = ((j + 0.5) / N) * 2 - 1, k = j * N + i; if (X * X + Y * Y > 1) continue; inside[k] = 1; const w = wayOf(X, Y); way[k * 3] = w[0]; way[k * 3 + 1] = w[1]; way[k * 3 + 2] = w[2]; }
  const round0 = (dx, dy, dz, r, soft, bright) => {
    // `r`: how wide, seen from the middle of the ball.
    const k = Math.sqrt(2 / Math.max(0.12, 1 + dz)) / 2, cx = ((dx * k + 1) / 2) * N, cy = ((dy * k + 1) / 2) * N, box = Math.ceil(r * 1.7 * N * 0.5 * Math.max(k, 0.55 / Math.max(0.3, Math.sqrt((1 + dz) / 2)))) + 2, metre = r * MOON;
    for (let j = Math.max(0, Math.floor(cy - box)); j <= Math.min(N - 1, cy + box); j += 1) for (let i = Math.max(0, Math.floor(cx - box)); i <= Math.min(N - 1, cx + box); i += 1) {
      const q = j * N + i; if (!inside[q]) continue; const dot = way[q * 3] * dx + way[q * 3 + 1] * dy + way[q * 3 + 2] * dz, d = Math.sqrt(Math.max(0, 2 - 2 * dot)) / r; if (d > 1.7) continue;
      const wall = 1 - smooth((d - 0.42) / 0.58), rim = Math.exp(-(((d - 1.04) / 0.2) ** 2)); high[q] += metre * soft * (-0.26 * wall + 0.115 * rim); deep[q] = Math.max(deep[q], wall * Math.min(1, soft * 1.1)); pale[q] += bright * (0.2 * rim - 0.13 * wall);
    }
  };
  const soft = (x, y, z, f, own) => { const s = Math.sin; return 0.5 * s(x * f + 1.3 * s(y * f * 0.8 + own) + own) + 0.3 * s(y * f * 1.9 + 1.1 * s(z * f * 1.4) + own * 2) + 0.2 * s(z * f * 3.1 + s(x * f * 2.7) + own * 3); };
  const [rx, ry] = [RAYS[0] / MOON, RAYS[1] / MOON], rz = Math.sqrt(1 - rx * rx - ry * ry);
  for (let q = 0; q < N * N; q += 1) {
    if (!inside[q]) continue; const x = way[q * 3], y = way[q * 3 + 1], z = way[q * 3 + 2], rag = 0.2 * soft(x, y, z, 5.3, 1) + 0.12 * soft(x, y, z, 13, 4) + 0.06 * soft(x, y, z, 31, 2); let sea = 0;
    for (const [a, b, w, h, turn, dark] of SEAS) { const dx = x - a, dy = y - b, c = Math.cos(turn), n = Math.sin(turn), d = Math.hypot((dx * c + dy * n) / w, (dy * c - dx * n) / h); if (z > -0.15) sea = Math.max(sea, dark * (1 - smooth((d + rag - 0.72) / 0.42)) * (0.86 + 0.14 * soft(x, y, z, 9, 6))); }
    if (z < 0.1) sea = Math.max(sea, 0.8 * smooth((0.1 - z) / 0.3) * smooth(0.5 + 1.4 * soft(x, y, z, 2.6, 5)));
    // Highland and lowland; the rays.
    const far0 = Math.sqrt(Math.max(0, 2 - 2 * (x * rx + y * ry + z * rz))), turn = Math.atan2(y - ry, x - rx), ray = (0.5 + 0.5 * Math.sin(turn * 9 + 2.2 * Math.sin(turn * 4))) ** 3 * smooth((far0 - 0.045) / 0.05) * (1 - smooth((far0 - 0.12) / 0.5));
    pale[q] += -0.42 * sea + 0.07 * soft(x, y, z, 11, 2) * (1 - 0.5 * sea) + 0.2 * ray * (1 - 0.6 * sea) + 0.16 * (1 - smooth((far0 - 0.03) / 0.09)); high[q] += (0.0011 * soft(x, y, z, 19, 3) + 0.0006 * soft(x, y, z, 43, 7)) * (1 - 0.8 * sea);
  }
  for (const [x, y, r] of [...GREAT, RAYS]) { const z = Math.sqrt(Math.max(0, MOON * MOON - x * x - y * y)); round0(x / MOON, y / MOON, z / MOON, r / MOON, 0.85, 0.9); }
  const data = new Uint8Array(N * N * 4), at = (i, j) => high[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))];
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const q = j * N + i, x = ((at(i + 1, j) - at(i - 1, j)) * N) / 4 / 0.3, y = ((at(i, j + 1) - at(i, j - 1)) * N) / 4 / 0.3; data[q * 4] = 255 * clamp01(0.5 + 0.5 * x); data[q * 4 + 1] = 255 * clamp01(0.5 + 0.5 * y); data[q * 4 + 2] = 255 * clamp01(pale[q]); data[q * 4 + 3] = 255 * clamp01(deep[q]); }
  const map = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true; return map;
}

/* ---------------------------------------------------------- what it is of -- */

/** The numbers the moon goes by, shared by everything that is made of it. `far`: 1 while he is only the moon in the sky, without a face. */
export function moonNumbers(spots, fires) {
  return { fires, moonMap: { value: moonMap() }, spots, joy: { value: 0 }, blush: { value: 1 }, glow: { value: 0.42 }, full: { value: new THREE.Vector2() }, home: { value: new THREE.Vector3() }, far: { value: 0 }, slot: { value: new THREE.Vector4(MOUTH.w, MOUTH.y, 0, 0) }, slot2: { value: new THREE.Vector4() } };
}
/** The edges of the mouth, the same in the shader as in angna-face.js. */
const SLOT = `float mouthTop(float u) { return slot.y + slot.z * u * u - slot.z * 0.35 + slot.w * sqrt(max(0.0, 1.0 - u * u)) * (1.0 - 0.14 * exp(-(u / 0.17) * (u / 0.17))); }
float mouthFoot(float u) { return slot.y + slot.z * u * u - slot.z * 0.35 - slot2.x * sqrt(max(0.0, 1.0 - pow(abs(u), 2.4))); }`;

/**
 * The stuff of the moon. Each corner says in `own` what it is: a tint (three numbers) and a kind:
 * 0 the ball itself (it has the holes for eyes and mouth), from 1 on a piece laid on it: 1 none of the tint, 1.36 all of it, 1.46 and wet.
 */
export function moonStuff(u) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62, side: THREE.DoubleSide, shadowSide: THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 own; varying vec4 vOwn; varying vec3 vOn; varying vec3 vUp; varying vec3 vRoom; uniform vec2 full; uniform vec3 home;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = own; vOn = position; vUp = normal; { vec2 q = vec2(abs(position.x) - 0.152, position.y + 0.096) / vec2(0.056, 0.056); transformed += normal * (position.x < 0.0 ? full.x : full.y) * 0.062 * exp(-dot(q, q)) * step(0.0, position.z) * step(own.w, 0.5); } vRoom = (modelMatrix * vec4(transformed, 1.0)).xyz - home;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp float;
uniform mat3 normalMatrix; varying vec4 vOwn; varying vec3 vOn; varying vec3 vUp; varying vec3 vRoom; uniform vec4 fires[4]; uniform vec2 full; uniform sampler2D moonMap; uniform sampler2D spots; uniform float joy; uniform float blush; uniform float glow; uniform float far; uniform vec4 slot; uniform vec4 slot2;
${SLOT}
vec3 bend = vec3(0.0); float wetness = 0.0, pit = 0.0, front = 0.0;
float hump(vec2 d, vec2 s) { d /= s; return exp(-dot(d, d)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 p = vOn; bool bare = vOwn.a < 0.5;
  if (bare && p.z > 0.0 && slot2.x > 0.002) { float mu = p.x / slot.x; if (abs(mu) < 1.0 && p.y < mouthTop(mu) && p.y > mouthFoot(mu)) discard; }
  if (bare && p.z > 0.0) { vec2 o = vec2(abs(p.x) - ${EYE.x}, p.y - ${EYE.y}); o /= vec2(${(EYE.w * 1.02).toFixed(5)}, o.y > 0.0 ? ${(EYE.up * 1.2).toFixed(5)} : ${(EYE.low * 1.26).toFixed(5)}); if (dot(o, o) < 1.0) discard; }
  // The map of the moon, laid on from the front.
  vec3 d = normalize(p); float k = 0.70711 * inversesqrt(max(0.02, 1.0 + d.z)) ; vec4 c = texture2D(moonMap, d.xy * k * 0.5 + 0.5); float kk = -k / (2.0 * max(0.02, 1.0 + d.z));
  vec3 gx = vec3(k, 0.0, d.x * kk), gy = vec3(0.0, k, d.y * kk); vec2 g = (c.rg - 0.50196) * 2.0; bend = -(gx * g.x + gy * g.y) * ${(0.3 / MOON).toFixed(4)} * 1.25; pit = c.a;
  // Fine dust of the ground, from three sides.
  vec3 w = pow(abs(d), vec3(4.0)); w /= w.x + w.y + w.z; float dust = dot(vec3(texture2D(spots, p.zy * 2.9).g, texture2D(spots, p.xz * 2.9 + 0.3).g, texture2D(spots, p.xy * 2.9 + 0.7).g), w) - 0.5, fine = dot(vec3(texture2D(spots, p.zy * 8.1).b, texture2D(spots, p.xz * 8.1 + 0.3).b, texture2D(spots, p.xy * 8.1 + 0.7).b), w) - 0.5;
  float grit = dot(vec3(texture2D(spots, p.zy * 21.0).r, texture2D(spots, p.xz * 21.0 + 0.3).r, texture2D(spots, p.xy * 21.0 + 0.7).r), w) - 0.5;
  front = step(0.0, p.z) * (1.0 - smoothstep(0.1, 0.19, length((p.xy - vec2(0.0, -0.035)) * vec2(0.86, 1.0)))) * (1.0 - far);
  float light0 = c.b + 0.12 * dust + 0.11 * fine + 0.1 * grit; vec3 stone = mix(vec3(0.5, 0.53, 0.61), vec3(0.93, 0.85, 0.7), smoothstep(0.02, 0.5, light0)); stone = mix(stone, vec3(1.0, 0.955, 0.83), smoothstep(0.5, 0.86, light0) * 0.8);
  // Where he smiles the ground is warm; its grain stays.
  stone = mix(stone, vec3(0.93, 0.79, 0.6) * (1.0 + 0.24 * dust + 0.2 * fine + 0.14 * grit), 0.72 * front);
  float ck = hump(vec2(abs(p.x) - 0.15, p.y + 0.062 - 0.01 * joy), vec2(0.056, 0.045)), tip = hump(p.xy - vec2(0.0, ${NOSE.toFixed(4)}), vec2(0.03, 0.025)), here = step(0.0, p.z) * (1.0 - far); vec2 so = vec2(abs(p.x) - ${EYE.x}, p.y - ${(EYE.y + 0.006).toFixed(4)}); float rimEye = hump(so, vec2(0.092, 0.08)), over0 = hump(so - vec2(-0.004, 0.05), vec2(0.07, 0.022)), inner = hump(so - vec2(-0.066, 0.004), vec2(0.02, 0.036));
  stone = mix(stone, vec3(0.78, 0.235, 0.18), here * min(0.9, 0.8 * ck * blush * (0.85 + 0.25 * joy) + 0.36 * tip * blush));
  // The sockets lie in soft shade, most under the brow and beside the nose.
  stone *= mix(vec3(1.0), vec3(0.62, 0.5, 0.5), here * min(1.0, 0.42 * rimEye + 0.55 * over0 + 0.5 * inner));
  // Soft shade in the hollows: under the nose and beside it, under the lip, the folds of a smile, and the fine lines of somebody who has laughed much.
  float hollow = 0.5 * hump(vec2(p.x, p.y - ${(NOSE - 0.0275).toFixed(4)}), vec2(0.036, 0.009)) + 0.85 * hump(vec2(abs(p.x) - 0.045, p.y - ${(LIP - 0.021).toFixed(4)} - 0.5 * max(0.0, abs(p.x) - 0.06)), vec2(0.056, 0.0095)) + 0.2 * hump(vec2(p.x, p.y - slot.y + slot2.x + 0.022), vec2(0.03, 0.007));
  { vec2 q = vec2(abs(p.x) - slot.x * 1.09, p.y - slot.y - slot.z * 0.64); hollow += (0.3 + 0.3 * joy) * exp(-dot(q, q) / 0.00007); }
  { vec2 q = vec2(abs(p.x) - 0.176, p.y - 0.043); for (int i = 0; i < 3; i += 1) { float a = (float(i) - 1.0) * 0.42 - 0.05, l = q.x * cos(a) + q.y * sin(a), off = -q.x * sin(a) + q.y * cos(a) + 6.0 * l * l * (float(i) - 1.0); hollow += (0.1 + 0.24 * joy) * smoothstep(0.0, 0.006, l) * (1.0 - smoothstep(0.018, 0.031, l)) * exp(-off * off / 0.0000032); } }
  stone *= mix(vec3(1.0), vec3(0.5, 0.35, 0.33), clamp(hollow, 0.0, 0.95) * here);
  stone *= 1.0 - 0.24 * pit;
  if (!bare) { stone = mix(stone, vOwn.rgb, clamp((vOwn.a - 1.0) * 2.5, 0.0, 0.94)); wetness = smoothstep(1.36, 1.46, vOwn.a); bend *= 0.3; }
  diffuseColor.rgb = stone; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.72, 0.5, front), 0.26, wetness);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(normal + normalMatrix * bend * faceDirection * (1.0 - 0.85 * wetness) * (1.0 - 0.75 * front));\n  /* the light goes round a full cheek */ if (vOwn.a < 0.5 && vOn.z > 0.0) { vec2 q = vec2(abs(vOn.x) - 0.152, vOn.y + 0.096) / 0.056; vec2 g = q * exp(-dot(q, q)) * 2.0 * (vOn.x < 0.0 ? full.x : full.y); normal = normalize(normal + normalMatrix * vec3(g.x * sign(vOn.x), g.y, 0.0) * faceDirection); }')
      .replace('#include <opaque_fragment>', `{
  // He is a ball: warm ivory where the lamps of the house reach him, soft blue grey on the other side; a thin line of moonlight on his crown.
  vec3 key = normalize((viewMatrix * vec4(-0.8, 0.42, 0.43, 0.0)).xyz), back = normalize((viewMatrix * vec4(0.42, 0.62, -0.66, 0.0)).xyz); float kd = dot(normal, key), rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
  vec3 tone = mix(vec3(0.33, 0.38, 0.55), vec3(0.68, 0.655, 0.66), smoothstep(-0.55, 0.2, kd)); tone = mix(tone, vec3(0.88, 0.8, 0.66), smoothstep(0.0, 0.75, kd)); /* and light comes out of him, most where one looks straight in */ tone += vec3(1.0, 0.92, 0.75) * glow * (0.55 + 0.45 * clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0));
  // The stove and the lamps, when he is near them.
  vec3 fire = vec3(0.0), up0 = normalize((vec4(normal, 0.0) * viewMatrix).xyz); for (int i = 0; i < 3; i += 1) { vec3 to = fires[i].xyz + vec3(0.0, 0.12, 0.0) - vRoom; float l = length(to); fire += vec3(1.0, 0.44, 0.14) * fires[i].w * clamp(dot(up0, to / l) * 0.8 + 0.2, 0.0, 1.0) / (0.35 + 1.6 * l * l); }
  vec3 shone = diffuseColor.rgb * (tone * mix(1.0, 1.3, far) + fire * 0.9) + vec3(0.62, 0.75, 1.0) * rim * smoothstep(-0.1, 0.7, dot(normal, back)) * 0.5 * (1.0 - wetness);
  outgoingLight = shone + reflectedLight.directSpecular * mix(0.1, 1.0, wetness) + reflectedLight.indirectSpecular * wetness * 0.6;
}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'angna-moon'; return m;
}
/** Give a geometry its tint and kind. */
export function owned(g, tint = [1, 1, 1], kind = 0) { const n = g.getAttribute('position').count, list = new Float32Array(n * 4); for (let i = 0; i < n; i += 1) list.set([...tint, kind], i * 4); g.setAttribute('own', new THREE.BufferAttribute(list, 4)); return g; }

/** The ball with its face: many small corners in front, few behind. */
export function moonShape() {
  const phis = [], ys = []; for (let i = 0; i <= 54; i += 1) { const k = (i / 54) * 2 - 1, a = Math.abs(k); phis.push(Math.sign(k) * (a < 0.72 ? (a / 0.72) * 0.95 : mix(0.95, Math.PI, ((a - 0.72) / 0.28) ** 1.2))); }
  for (let i = 0; i <= 8; i += 1) ys.push(MOON * Math.cos((i / 8) * 0.86)); const top = ys.at(-1); for (let i = 1; i <= 36; i += 1) ys.push(mix(top, -0.215, i / 36)); for (let i = 1; i <= 5; i += 1) ys.push(-MOON * Math.cos(Math.acos(0.215 / MOON) * (1 - i / 5)));
  const at = [], index = [], n = phis.length; for (const y of ys) for (const phi of phis) { const r = round(y), x = Math.sin(phi) * r, z = Math.cos(phi) * r; at.push(x, y, z > 0 ? z + carve(x, y) * smooth(z / 0.06) : z); }
  for (let j = 0; j < ys.length - 1; j += 1) for (let i = 0; i < n - 1; i += 1) { const a = j * n + i, b = a + n; if (Math.max(at[a * 3 + 2], at[b * 3 + 2], at[a * 3 + 5], at[b * 3 + 5]) < -0.19) continue; /* the back of his head is never seen */ if (j) index.push(a, b, a + 1); if (j < ys.length - 2) index.push(b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals();
  const M = g.getAttribute('normal'), v = new THREE.Vector3(), w = new THREE.Vector3(); for (let j = 0; j < ys.length; j += 1) { const a = j * n, b = a + n - 1; v.fromBufferAttribute(M, a).add(w.fromBufferAttribute(M, b)).normalize(); M.setXYZ(a, v.x, v.y, v.z); M.setXYZ(b, v.x, v.y, v.z); } for (let i = 0; i < n; i += 1) { M.setXYZ(i, 0, 1, 0); M.setXYZ((ys.length - 1) * n + i, 0, -1, 0); }
  return owned(g);
}
