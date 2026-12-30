/**
 * What grows near by in the garden of "तितली रानी" (phulwari.js), as tall as the
 * child who sits in it: three kinds of flowers and no more (marigold, hibiscus, a
 * pale blue cosmos), their leaves, the twig over all, and the grass.
 *
 * All colours here are quiet: cream, pale gold, soft green. She is the strong one.
 *
 * LIGHT THROUGH THEM. Petals and leaves are thin: the low sun behind them comes
 * through, warm, and their veins show in it (`plantSkin`). How thin a corner is and
 * which veins it has it carries itself (`thin`: how much light; 0.5 petal, 1 leaf).
 *
 * A HEAD NODS. Each flower is a stem that stays and a head on it that sways in the
 * wind and gives way under her weight: `show(clock, nods)`, `nods[name]` 0 to 1.
 */
import { SHADE, TAU, U, clamp01, joined, mix, net, quiet, smooth, some } from './phulwari-stuff.js';
import { Meadow } from './phulwari-meadow.js';
import { hold, swing } from './phulwari-touch.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3();
const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }, to = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));

/**
 * `sheet`: textures/phulwari_sheet.webp, whose pictures lie on what grows. The second number of `thin` says which: 1 a leaf, 0.5 a broad petal, 0.6 a
 * narrow one, 0.18 bark, 0.24 bark with moss on what looks up, 0.1 stone, 0 none. A picture is grey round its middle and only makes the colour of the corner lighter and darker (bark and stone
 * have their own colour), and what is lighter in it stands up a little.
 */
export function plantSkin(sheet) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { sheet: { value: sheet } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 thin; varying vec2 vThin; varying vec2 vAt; varying vec3 vWay; varying vec3 vPlace;').replace('#include <fog_vertex>', '#include <fog_vertex>\n  vThin = thin; vAt = uv; vWay = inverseTransformDirection(transformedNormal, viewMatrix); vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vThin; varying vec2 vAt; varying vec3 vWay; varying vec3 vPlace; uniform vec3 sunTo; uniform vec3 sunHue; uniform vec3 airHue; uniform sampler2D sheet;
float dice1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cloud1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice1(i), dice1(i + vec2(1, 0)), f.x), mix(dice1(i + vec2(0, 1)), dice1(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float veins = 0.0, high = 0.0, leafy = step(0.8, vThin.y), petal = step(0.4, vThin.y) * (1.0 - leafy), slim = step(0.56, vThin.y) * petal, bark = step(0.15, vThin.y) * step(vThin.y, 0.3), rock = step(0.05, vThin.y) * step(vThin.y, 0.14), on = max(max(leafy, petal), max(bark, rock));
{ vec2 in1 = vec2(0.03 + 0.94 * vAt.x, 0.5 + 0.5 * (0.02 + 0.96 * vAt.y)); vec2 at = vec2((in1.x + petal + slim + 3.0 * bark) * 0.25, in1.y); at = mix(at, vec2(0.5 + 0.25 * in1.x, 0.01 + 0.48 * vAt.y), rock); vec3 t = texture2D(sheet, at).rgb; float g = dot(t, vec3(0.33, 0.5, 0.17));
  float a = abs(vAt.x - 0.5) * 2.0, spots = smoothstep(0.7, 0.86, cloud1(vAt * vec2(9.0, 15.0) + vPlace.xy * 0.7)), edge = smoothstep(0.86, 1.0, max(a, vAt.y)) * smoothstep(0.35, 0.8, cloud1(vec2(vAt.y * 9.0, vAt.x * 7.0) + 3.0));
  vec3 leaf1 = diffuseColor.rgb * mix(vec3(1.0), t * 2.0, 0.78), petal1 = diffuseColor.rgb * (1.0 + (g - 0.5) * mix(1.7, 0.75, slim)), own = pow(t, vec3(2.2));
  leaf1 = mix(leaf1, vec3(0.34, 0.26, 0.07), 0.22 * spots * step(0.2, vAt.y) + 0.42 * edge); petal1 = mix(petal1, petal1 * vec3(0.8, 0.62, 0.42), 0.6 * edge + 0.22 * spots * smoothstep(0.5, 0.9, vAt.y));
  high = g * on; veins = leafy * smoothstep(0.55, 0.72, g) + petal * smoothstep(0.48, 0.36, g) * 0.6; diffuseColor.rgb = mix(diffuseColor.rgb, leaf1, leafy); diffuseColor.rgb = mix(diffuseColor.rgb, petal1, petal); { float old = bark * step(0.21, vThin.y), damp = cloud1(vPlace.xz * 6.0 + vPlace.y * 4.0), moss1 = old * smoothstep(0.05, 0.5, vWay.y + 0.8 * (damp - 0.5)); vec3 wood = (own * vec3(1.5, 1.3, 0.95) + 0.03) * mix(1.0, diffuseColor.r, old), pad = mix(vec3(0.085, 0.15, 0.022), vec3(0.3, 0.4, 0.075), cloud1(vPlace.xz * 34.0 + vPlace.y * 21.0) * 0.6 + 0.4 * cloud1(vPlace.xz * 120.0)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(wood, pad, moss1), bark); } diffuseColor.rgb = mix(diffuseColor.rgb, own * diffuseColor.r * (0.5 + 0.55 * cloud1(vPlace.xy * 85.0 + vPlace.z * 40.0) + 0.25 * cloud1(vPlace.xz * 190.0)), rock); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection; vec2 dh = vec2(dFdx(high), dFdy(high)) * mix(mix(0.012, 0.004, slim), 0.03, rock + bark); vec3 bent = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2) * -1.0); normal = normalize(mix(normal, bent, on * 0.8)); }`)
      .replace('#include <opaque_fragment>', `{ vec3 n1 = normalize(vWay), V1 = normalize(cameraPosition - vPlace); if (dot(n1, V1) < 0.0) n1 = -n1; float back = max(0.0, -dot(n1, sunTo)), look = max(0.0, dot(-V1, sunTo)), rim = pow(1.0 - max(0.0, dot(n1, V1)), 3.0);
  outgoingLight += diffuseColor.rgb * sunHue * vThin.x * (0.46 * back + 0.95 * back * look * look + 0.05) * (1.0 - 0.5 * veins); outgoingLight += diffuseColor.rgb * airHue * 0.16 * rim; }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'phulwari-plant'; return m;
}

/** A stem through places, thick at its foot. */
function stem(line, r0, r1, { hue = '#6f8f45', top = '#93ab58', steps = 12, round = 7, kind = 0, slim = 1 } = {}) {
  const c = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p))), low = rgb(hue), high = rgb(top); return net(steps, round, (i, j) => { c.getPoint(i, V); c.getTangent(i, W); N.set(0.2, 0.1, 1).addScaledVector(W, -W.z - 0.2 * W.x - 0.1 * W.y).normalize(); B.crossVectors(W, N); const a = -j * TAU, r = mix(r1, r0, (1 - i) ** slim); return [V.x + (N.x * Math.cos(a) + B.x * Math.sin(a)) * r, V.y + (N.y * Math.cos(a) + B.y * Math.sin(a)) * r, V.z + (N.z * Math.cos(a) + B.z * Math.sin(a)) * r]; }, { tint: (i, j) => to(low, high, 0.3 + 0.7 * i).map((v) => v * (0.86 + 0.14 * Math.cos(j * TAU))), lets: () => [0.25, kind] });
}
/** Where things point: a matrix that puts +y of a leaf (or +z of a flower) that way. */
const put = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));
/** A leaf from the origin up +y, its upper side to +z: folded a little at its rib, bowing over at its end, its edge toothed or plain. */
function leaf(long, wide, { bow = 0.5, fold = 0.35, teeth = 0, deep = '#5f8a3c', pale = '#8fb256', twist = 0, seed = 0 } = {}) {
  const lo = rgb(deep), hi = rgb(pale); return net(12, 8, (i, j) => { const x = j * 2 - 1, w = wide * Math.max(0, Math.sin(Math.PI * i ** 0.78)) ** 0.82 * (1 - 0.25 * i ** 4) * (1 + teeth * (Math.abs((i * 9) % 1 - 0.5) - 0.25) * Math.abs(x) ** 3), a = bow * i * i * 1.6, y = long * (Math.sin(a + 0.001) / (a + 0.001)) * i, z = -long * i * Math.sin(a * 0.5) * 0.9, wave = 0.035 * long * Math.sin(i * 9 + seed + x) * x * x, t = twist * i; return [x * w * Math.cos(t), y, z + Math.abs(x) * w * fold + wave + x * w * Math.sin(t)]; }, { tint: (i, j) => to(lo, hi, 0.3 + 0.35 * i + 0.3 * Math.abs(j * 2 - 1) + 0.15 * (some(seed, 5) - 0.5)), lets: () => [0.85, 1] });
}

/* ------------------------------------------------------------ flowers -- */

/** Hibiscus: five wide thin petals laid over each other in a turn, a warm heart, and the long column with its pollen. It looks along +z. */
function hibiscus(R, { open = 1, own = 0, plain = false } = {}) {
  const parts = [], RIM = rgb('#f3cfae'), MID = rgb('#eeb296'), HEART = rgb('#8e1c3c'), rows = plain ? 9 : 12, across = plain ? 10 : 12;
  for (let p = 0; p < 5; p += 1) { const a0 = (p / 5) * TAU + own, c = Math.cos(a0), s = Math.sin(a0), odd = some(p, 11 + own); parts.push({ g: net(rows, across, (i, j) => {
    const x = j * 2 - 1, k = 0.05 + 0.95 * i, w = R * 0.6 * Math.sin(Math.min(1, k * 0.9) * Math.PI * 0.6) ** 1.3, end = 1 - 0.2 * Math.abs(x) ** 2.4 * smooth((k - 0.55) / 0.45), r = R * k * end * mix(0.62, 1, open), ruffle = 0.036 * R * smooth((k - 0.45) / 0.5) * (Math.sin(x * 5.2 + p * 2 + 7 * odd) + 0.6 * Math.sin(x * 11 + p)), cup = R * (mix(1.05, 0.52, open) * k ** 0.85 - mix(0.1, 0.4, open) * k ** 3.2), lap = 0.09 * R * x * k + ruffle, px = x * w * mix(0.72, 1, open), /* one corner of some petals has bent over, one edge has a small tear */ bent = odd > 0.45 ? smooth((k - 0.72) / 0.28) * smooth(((odd > 0.7 ? x : -x) - 0.2) / 0.8) : 0, tear = 0.09 * Math.exp(-(((x - 0.5 + odd) / 0.07) ** 2)) * smooth((k - 0.86) / 0.14); return [c * r * (1 - tear - 0.13 * bent) - s * px * (1 - 0.1 * bent), s * r * (1 - tear - 0.13 * bent) + c * px * (1 - 0.1 * bent), cup + lap - 0.12 * R * x * x * smooth(k) - 0.24 * R * bent];
  }, { tint: (i, j) => { const x = Math.abs(j * 2 - 1), ray = 0.12 * Math.sin((j * 2 - 1) * 16 + p); const under = smooth((-(j * 2 - 1) - 0.25) / 0.75) * (1 - 0.6 * i), rib = 1 - 0.07 * (0.5 + 0.5 * Math.cos((j * 2 - 1) * 15)) * (1 - i * 0.5); return to(to(HEART, MID, smooth((i - 0.13 + ray * i) / 0.24)), RIM, smooth((i - 0.4 + 0.25 * x) / 0.55)).map((v, q) => v * rib * (1 - [0.3, 0.42, 0.46][q] * under) * (1 - 0.12 * smooth((i - 0.86) / 0.14))); }, lets: (i) => [mix(0.4, 1.0, i), 0.5] }) }); }
  // The column, with its small stalks of pollen and five velvet tips.
  const G = rgb('#f6c94a'), P = rgb('#fbe6b4'), RED = rgb('#c8465a'), long = R * 0.95; parts.push({ g: net(8, 6, (i, j) => { const a = -j * TAU, r = R * 0.03 * (1 - 0.45 * i), bend = 0.12 * R * i * i; return [Math.cos(a) * r, Math.sin(a) * r + bend, R * 0.12 + long * i]; }, { tint: (i) => to(RED, P, smooth(i / 0.45)), lets: () => [0.5, 0] }) });
  for (let n = 0; n < 34; n += 1) { const k = 0.42 + 0.5 * (n / 34), a = n * 2.4, r = R * (0.075 + 0.03 * some(n, 12)), q = new THREE.IcosahedronGeometry(R * 0.019, 0), g = indexed(q); g.translate(Math.cos(a) * r, Math.sin(a) * r + 0.12 * R * k * k, R * 0.12 + long * k); parts.push({ g: tinted(g, G, 0.35) }); }
  for (let n = 0; n < 5; n += 1) { const a = (n / 5) * TAU, g = indexed(new THREE.IcosahedronGeometry(R * 0.027, 1)); g.translate(Math.cos(a) * R * 0.05, Math.sin(a) * R * 0.05 + 0.13 * R, R * 0.17 + long); parts.push({ g: tinted(g, RED, 0.3) }); }
  parts.push({ g: calyx(R * 0.2, R * 0.2, 5), m: put(0, 0, R * 0.06) }); return joined(parts);
}
const indexed = (g) => { if (!g.index) g.setIndex(Array.from({ length: g.getAttribute('position').count }, (_, i) => i)); return g; };
const tinted = (g, hue, light = 0) => { const n = g.getAttribute('position').count, c = new Float32Array(n * 3), t = new Float32Array(n * 2); for (let i = 0; i < n; i += 1) { c.set(hue, i * 3); t[i * 2] = light; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('thin', new THREE.BufferAttribute(t, 2)); return g; };
/** The green cup under a flower, opening to +z. */
const calyx = (r, deep, points) => { const lo = rgb('#5d7f38'), hi = rgb('#96b35c'); return net(5, 15, (i, j) => { const a = j * TAU, tip = 0.5 + 0.5 * Math.cos(a * points), k = i, R = r * Math.sin(Math.min(1, k * 1.15 + 0.05) * Math.PI * 0.52); return [Math.cos(a) * R, Math.sin(a) * R, -deep + deep * k * (0.8 + 0.5 * tip * k)]; }, { tint: (i) => to(lo, hi, i), lets: () => [0.4, 0] }); };
/** `plain`: a flower that stands farther off is made of fewer pieces. Marigold: ring in ring of small frilled petals, a whole ball of them; it is lit as one soft ball, each petal a little its own way. */
function marigold(R, plain = false) {
  const parts = [], EDGE = rgb('#f3b84a'), BASE = rgb('#b9621a'), O = new THREE.Vector3(), rings = [[17, 1.0, 1.5], [16, 0.97, 1.27], [15, 0.93, 1.06], [13, 0.88, 0.85], [11, 0.82, 0.65], [9, 0.76, 0.46], [6, 0.7, 0.28], [3, 0.66, 0.1]];
  rings.forEach(([n, far, lean], q) => { for (let p = 0; p < n; p += 1) { const id = p + q * 20, a0 = ((p + 0.5 * (q % 2) + 0.5 * (some(id, 13) - 0.5)) / n) * TAU, c = Math.cos(a0), s = Math.sin(a0), L = R * far * (0.94 + 0.12 * some(id, 18)), l1 = lean + 0.14 * (some(id, 14) - 0.5), w = R * (0.27 - 0.012 * q), odd = some(id, 15); const g = net(plain ? 2 : 3, 4, (i, j) => {
    const x = j * 2 - 1, k = 0.3 + 0.7 * i, a = l1 + 0.22 * (k - 0.6) * (q < 3 ? 1 : -0.5), r = Math.sin(a) * L * k, z = Math.cos(a) * L * k * 0.86, end = i > 0.99 ? 1 - 0.1 * Math.abs(Math.sin(x * 4.6 + p)) : 1, frill = R * 0.036 * i * Math.cos(x * 5 + p * 2) - R * 0.05 * x * x, px = x * w * (0.4 + 0.6 * Math.sin(Math.min(1, i * 0.85 + 0.12) * Math.PI * 0.6)); return [(c * (r * end + frill * Math.cos(a)) - s * px), (s * (r * end + frill * Math.cos(a)) + c * px), z * end - R * 0.2 - frill * Math.sin(a)]; }, { tint: (i, j) => { const x = Math.abs(j * 2 - 1); return to(BASE, EDGE, smooth((i - 0.1) / 0.75) * (0.8 + 0.2 * x) + 0.2 * (odd - 0.5)).map((v) => v * mix(0.5, 1, smooth(i / 0.8)) * (0.92 + 0.14 * odd)); }, lets: (i) => [0.7 * i, 0.6] });
    const P0 = g.getAttribute('position'), n0 = g.getAttribute('normal'); for (let i = 0; i < P0.count; i += 1) { O.set(P0.getX(i), P0.getY(i), P0.getZ(i) + R * 0.35).normalize(); V.fromBufferAttribute(n0, i); if (V.dot(O) < 0) V.negate(); V.multiplyScalar(0.42).addScaledVector(O, 0.72).normalize(); n0.setXYZ(i, V.x, V.y, V.z); } parts.push({ g }); } });
  parts.push({ g: calyx(R * 0.42, R * 0.62, 8), m: put(0, 0, -R * 0.12) }); return joined(parts);
}
/** Cosmos: eight pale blue petals with small teeth at their ends and a yellow eye of many grains. */
function cosmos(R, own = 0) {
  const parts = [], EDGE = rgb('#bccdf0'), BLUE = rgb('#7f9fdd'), G = rgb('#f3c23c'), D = rgb('#c9801c'); for (let p = 0; p < 8; p += 1) { const a0 = (p / 8) * TAU + own, c = Math.cos(a0), s = Math.sin(a0), up = 0.1 * (some(p, 16 + own) - 0.4); parts.push({ g: net(7, 6, (i, j) => { const x = j * 2 - 1, k = 0.12 + 0.88 * i, w = R * 0.3 * Math.sin(Math.min(1, k * 0.93) * Math.PI * 0.66) ** 0.9, tooth = 1 - 0.07 * smooth((i - 0.75) / 0.25) * (0.5 + 0.5 * Math.cos(x * 9.4 + Math.PI)), r = R * k * tooth, z = R * (0.24 * k - (0.2 - up) * k * k + 0.035 * Math.cos(x * 7) * k - 0.08 * x * x * k) + (p % 2) * 0.02 * R; return [c * r - s * x * w, s * r + c * x * w, z]; }, { tint: (i, j) => to(BLUE, EDGE, smooth((i - 0.1) / 0.75)).map((v) => v * (0.94 + 0.06 * Math.cos((j * 2 - 1) * 7))), lets: (i) => [0.35 + 0.6 * i, 0.6] }) }); }
  parts.push({ g: tinted(new THREE.SphereGeometry(R * 0.19, 12, 6), D, 0), m: new THREE.Matrix4().makeScale(1, 1, 0.55).setPosition(0, 0, R * 0.05) }); for (let n = 0; n < 46; n += 1) { const r = Math.sqrt((n + 0.5) / 46) * R * 0.185, a = n * 2.4, g = indexed(new THREE.OctahedronGeometry(R * 0.024, 0)); g.translate(Math.cos(a) * r, Math.sin(a) * r, R * 0.06 + R * 0.115 * Math.sqrt(Math.max(0, 1 - (r / (R * 0.2)) ** 2))); parts.push({ g: tinted(g, to(G, D, 0.6 * some(n, 17)), 0.2) }); } parts.push({ g: calyx(R * 0.13, R * 0.16, 8) }); return joined(parts);
}
/** A closed bud: petals wrapped round each other. */
function bud(R, hue, tip) { const A = rgb(hue), T1 = rgb(tip); return joined([{ g: net(9, 12, (i, j) => { const a = j * TAU + i * 1.6, r = R * Math.sin(Math.PI * Math.min(1, 0.08 + 0.9 * i)) ** 0.8 * (0.5 - 0.12 * i) * (1 + 0.09 * Math.cos(a * 3)); return [Math.cos(a) * r, Math.sin(a) * r, R * 1.3 * i]; }, { tint: (i, j) => to(A, T1, i).map((v) => v * (0.9 + 0.1 * Math.cos(j * TAU * 3 + i * 5))), lets: () => [0.6, 0.5] }) }, { g: calyx(R * 0.42, R * 0.1, 5), m: put(0, 0, R * 0.28) }]); }

/** The stone: a round lump with flat places, moss on what looks up. */
function stone() {
  const [x, y, z, w, h, d] = STONE, lump = (n) => 1 + 0.1 * Math.sin(n.x * 5.1 + 1.3) * Math.cos(n.z * 4.3 + n.y * 3) + 0.06 * Math.sin(n.y * 9 + n.x * 7) - 0.12 * smooth((n.y - 0.55) / 0.4), n = new THREE.Vector3(), g = net(12, 20, (i, j) => { const a = i * Math.PI * 0.72, b = -j * TAU; n.set(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)); const k = lump(n); return [x + n.x * w * k, y + n.y * h * k, z + n.z * d * k]; }, { tint: (i, j) => { const b = -j * TAU, v = mix(1, 0.42, smooth((i - 0.5) / 0.5)) * (0.94 + 0.06 * Math.sin(b * 3)); return [v, v, v]; }, lets: () => [0, 0.1], uv: (i, j) => { const a = i * Math.PI * 0.72, b = -j * TAU; return [0.5 + 0.47 * Math.sin(a) * Math.cos(b), 0.5 + 0.47 * Math.sin(a) * -Math.sin(b)]; } }); return g;
}
/** A low log the children sit on, lying across the way `turn` they look: old bark, moss on its back, and its sawn end with the rings of its years. */
function log([x, z, turn, long, r]) {
  const parts = [], lump = (u, a) => r * (1 + 0.07 * Math.sin(a * 3 + u * 5) + 0.05 * Math.sin(a * 7 - u * 9) + 0.04 * Math.sin(u * 13)), m = new THREE.Matrix4().makeRotationY(turn).setPosition(x, r * 0.62, z);
  parts.push({ g: net(9, 12, (i, j) => { const a = j * TAU, q = lump(i, a) * (i < 0.01 || i > 0.99 ? 0.96 : 1); return [(i - 0.5) * long, Math.cos(a) * q, Math.sin(a) * q]; }, { tint: (i, j) => { const v = mix(0.5, 1, smooth(0.5 + 0.6 * Math.cos(j * TAU))); return [v, v, v]; }, lets: () => [0, 0.24], uv: (i, j) => [j * 2 % 1.0001, i] }), m });
  for (const s of [-1, 1]) parts.push({ g: net(8, 12, (i, j) => { const a = s * j * TAU, q = lump(s > 0 ? 1 : 0, a) * 0.97 * i; return [s * (long / 2 + 0.004 - 0.012 * i * i), Math.cos(a) * q, Math.sin(a) * q]; }, { tint: (i) => to(rgb('#c99a5e'), rgb('#7d5630'), 0.2 + 0.5 * (Math.round(i * 8) % 2) + 0.4 * smooth((i - 0.8) / 0.2)), lets: () => [0.1, 0] }), m });
  return parts;
}
/** The leaf that stands near us in the corner (phulwari-meadow.js): its stem and its blade, from the foot at 0. */
export const cornerLeaf = () => [{ g: stem([[0, 0, 0], [0.05, 0.3, -0.02], [0.0, 0.58, -0.02], [-0.1, 0.7, 0.0]], 0.012, 0.007, { steps: 8 }) }, { g: leaf(0.44, 0.125, { bow: 0.5, fold: 0.26, teeth: 0.2, seed: 41, deep: '#5b8638', pale: '#8db052' }), m: put(-0.08, 0.69, 0.0, -0.62, -0.35, 1.2) }];

/* ----------------------------------------------------------- the garden -- */

/** Each flower: where its head is, how it is turned [up, round], what it is, how large, and its stem down to the ground. */
export const HEADS = {
  hibiscus: { at: [0.1, 0.66, -2.1], look: [-0.72, -0.05], kind: 'hibiscus', r: 0.4, own: 0.3, foot: [[0.62, -0.1, -2.72], [0.6, 0.22, -2.7], [0.36, 0.44, -2.42]] },
  second: { at: [2.98, 0.9, -2.55], look: [-0.45, -0.75], kind: 'hibiscus', plain: true, r: 0.36, own: 1.1, open: 0.7, foot: [[2.68, -0.1, -2.8], [2.83, 0.32, -2.95], [3.03, 0.64, -2.85]] },
  marigold: { at: [-0.66, 0.43, -1.98], look: [-0.95, 0.24], kind: 'marigold', r: 0.24, foot: [[-0.86, -0.1, -2.3], [-0.84, 0.14, -2.2], [-0.7, 0.3, -2.04]] },
  gold: { at: [-2.55, 0.72, -2.4], look: [-0.78, 0.6], kind: 'marigold', plain: true, r: 0.23, foot: [[-2.36, -0.1, -2.7], [-2.48, 0.3, -2.65], [-2.58, 0.57, -2.5]] },
  small: { at: [-1.82, 0.42, -1.95], look: [-0.85, 0.4], kind: 'marigold', plain: true, r: 0.17, foot: [[-1.75, -0.1, -2.14], [-1.8, 0.14, -2.1], [-1.84, 0.32, -2.0]] },
  blue: { at: [-3.2, 1.2, -2.7], look: [-0.4, 0.7], kind: 'cosmos', r: 0.29, own: 0.2, foot: [[-2.95, -0.1, -3.0], [-3.1, 0.45, -3.0], [-3.24, 0.95, -2.88]] },
  pale: { at: [0.78, 0.47, -2.0], look: [-0.8, -0.2], kind: 'cosmos', r: 0.23, own: 0.7, foot: [[0.92, -0.1, -2.24], [0.9, 0.16, -2.2], [0.82, 0.36, -2.08]] },
};
/** The old stone at the left with moss on it: the snail lives there. [x, y, z of its middle, half its width, height, depth]. */
export const STONE = [-1.3, 0.12, -1.95, 0.3, 0.27, 0.22];
const KIND = { hibiscus: (h) => hibiscus(h.r, h), marigold: (h) => marigold(h.r, h.plain), cosmos: (h) => cosmos(h.r, h.own) };
/** The logs of the boy and the girl: [x, z, turned, long, thick]. */
const LOGS = [[-2.95, -4.0, 0.54, 1.78, 0.2], [3.06, -4.05, -0.56, 1.82, 0.205]];
/** The tree at the right border of the picture, and its bough, that comes in from there over all. Its root is thick as an arm, its end thin as a straw. */
const TREE = [[5.95, -0.25, -4.15], [5.72, 0.35, -4.05], [5.62, 1.7, -3.95], [5.6, 3.3, -3.85], [5.78, 5.2, -3.9], [6.1, 7.6, -4.1]], ROOT = [5.5, 3.42, -3.7];
/** The leaves sit on it: [how far along it, up/down, round, roll, long, wide, how]. */
const BOUGH = [ROOT, [4.55, 3.36, -3.1], [3.45, 3.1, -2.5], [2.55, 2.92, -2.25], [1.75, 2.75, -2.1], [1.2, 2.6, -2.0], [0.87, 2.45, -1.94]];
const ON_BOUGH = [[0.86, 0.35, 0.1, 2.7, 0.46, 0.135, { bow: 0.5, seed: 3 }], [0.78, 0.2, 0.15, 0.75, 0.46, 0.135, { bow: 0.4, seed: 4 }], [0.7, 0.4, -0.15, 2.5, 0.52, 0.15, { bow: 0.55, seed: 5 }], [0.6, 0.2, 0.1, 0.6, 0.5, 0.15, { bow: 0.5, seed: 6 }], [0.52, 0.45, -0.1, 2.75, 0.56, 0.155, { bow: 0.6, seed: 7 }], [0.42, 0.2, 0.1, 0.7, 0.5, 0.15, { bow: 0.5, seed: 8 }]];
/** Leaves of the flowers: [flower, how far up its stem, up/down, round, roll, long, wide, how]. */
const ON_STEMS = [['hibiscus', 0.72, 0.5, 0.1, -1.5, 0.46, 0.17, { bow: 0.6, teeth: 0.4, seed: 9 }], ['hibiscus', 0.5, 0.6, -0.4, 0.9, 0.54, 0.19, { bow: 0.7, teeth: 0.4, seed: 10 }], ['hibiscus', 0.34, 0.8, -0.2, -0.7, 0.5, 0.18, { bow: 0.7, teeth: 0.4, seed: 11 }], ['second', 0.72, 0.4, -0.3, 0.9, 0.46, 0.17, { bow: 0.6, teeth: 0.4, seed: 12 }], ['second', 0.55, 0.5, -0.5, -1.0, 0.5, 0.18, { bow: 0.6, teeth: 0.4, seed: 13 }],
  ['marigold', 0.35, 0.7, 0.2, 0.9, 0.4, 0.075, { bow: 0.7, seed: 14 }], ['marigold', 0.55, 0.6, 0.1, -0.9, 0.36, 0.07, { bow: 0.7, seed: 15 }], ['gold', 0.4, 0.6, 0.3, 0.9, 0.38, 0.075, { bow: 0.7, seed: 16 }], ['gold', 0.6, 0.5, 0.3, -0.8, 0.36, 0.07, { bow: 0.7, seed: 17 }], ['small', 0.4, 0.8, 0.2, 0.8, 0.28, 0.06, { bow: 0.7, seed: 18 }], ['blue', 0.45, 0.5, 0.5, 0.8, 0.42, 0.06, { bow: 0.6, seed: 19 }], ['blue', 0.62, 0.4, 0.4, -0.7, 0.36, 0.055, { bow: 0.6, seed: 20 }], ['pale', 0.4, 0.7, 0, 0.9, 0.26, 0.045, { bow: 0.7, seed: 21 }]];
/** The five drops that rise in step 2 and become her crown: [the flower each lies on (none: a leaf of the twig), x, y, z in that flower, r]. */
const CROWN = [['marigold', -0.037, 0.03, 0.096, 0.022], ['pale', 0.045, -0.076, 0.022, 0.02], [null, 0.676, 2.414, -1.92, 0.022], ['hibiscus', -0.088, 0.123, 0.086, 0.022], ['hibiscus', 0.232, 0.046, 0.11, 0.02]];
/** The spider's thread: only its drops are seen, strung on two bows under the twig. */
function strung() { const list = []; for (const [a, b, low, n] of [[[1.87, 2.77, -2.12], [2.87, 2.95, -2.32], 0.22, 17], [[2.2, 2.62, -2.16], [2.77, 2.7, -2.28], 0.1, 9]]) for (let i = 1; i < n; i += 1) { const k = i / n; list.push([mix(a[0], b[0], k), mix(a[1], b[1], k) - low * 4 * k * (1 - k), mix(a[2], b[2], k), 0.0085 + 0.006 * some(i, 31 + n)]); } return list; }

/** These flowers can be drawn near, stem and leaves and all: to the child in step 7, to the noses of the two children. */
const DRAWN = ['hibiscus', 'gold', 'second'];

export class Garden {
  constructor(set, dew, sheet) {
    this.sheet = sheet; this.skin = plantSkin(sheet); const still = [], list = this.heads = {}, own = Object.fromEntries(DRAWN.map((n) => [n, []])); this.pull = Object.fromEntries(DRAWN.map((n) => [n, [0, 0, 0]])); for (const [name, h] of Object.entries(HEADS)) { const g = new THREE.Group(), m = quiet(new THREE.Mesh(KIND[h.kind](h), this.skin), true), foot = h.foot, neck = [h.at[0], h.at[1], h.at[2]]; m.userData.castShadow = true; g.position.set(...h.at); g.rotation.order = 'YXZ'; g.add(m); set.add(g); list[name] = { ...h, g, name }; const back = h.kind === 'marigold' ? 0.5 : h.kind === 'cosmos' ? 0.14 : 0.13, q = new THREE.Vector3(0, 0, -h.r * back).applyEuler(new THREE.Euler(h.look[0], h.look[1], 0, 'YXZ')); const line = [...foot, [neck[0] + q.x, neck[1] + q.y, neck[2] + q.z]]; (own[name] ?? still).push({ g: stem(line, h.kind === 'hibiscus' ? 0.03 : 0.018, 0.012) }); const c = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p))); for (const [of, u, rx, ry, rz, long, wide, how] of ON_STEMS) if (of === name) { const p = c.getPoint(u); (own[name] ?? still).push({ g: leaf(long, wide, how), m: put(p.x, p.y, p.z, rx, ry, rz) }); } }
    this.stems = Object.entries(own).map(([name, parts]) => { const m = quiet(new THREE.Mesh(joined(parts), this.skin), true); m.matrixAutoUpdate = false; set.add(m); return { name, m, low: list[name].foot[0][1], high: list[name].at[1] }; }); for (const l of LOGS) still.push(...log(l));
    // The tree at the border, and the bough over all that grows out of it; it hangs in one piece, turned round its root when somebody sits down on its end.
    still.push({ g: stem(TREE, 0.44, 0.24, { steps: 12, round: 14, kind: 0.24, hue: '#ffffff', top: '#ffffff' }) }); const over = [{ g: stem(BOUGH, 0.125, 0.009, { hue: '#6f5f3c', top: '#8a9150', steps: 26, kind: 0.18, slim: 2.1 }) }]; this.bough = new THREE.Group(); this.bough.position.set(...ROOT); set.add(this.bough); this.hang = new THREE.Group(); this.hang.position.set(...ROOT.map((v) => -v)); this.bough.add(this.hang); this.dip = 0; { const c = new THREE.CatmullRomCurve3(BOUGH.map((p) => new THREE.Vector3(...p))); for (const [u, rx, ry, rz, long, wide, how] of ON_BOUGH) { const p = c.getPoint(u); over.push({ g: leaf(long, wide, how), m: put(p.x, p.y, p.z, rx, ry, rz) }); } }
    this.twig = quiet(new THREE.Mesh(joined(over), this.skin), true); this.hang.add(this.twig);
    for (const [x, y, z, rx, ry, r] of [[3.06, 0.95, -2.7, -1.2, -0.3, 0.13], [-3.3, 0.7, -2.5, -1.3, 0.3, 0.1]]) { still.push({ g: x > 0 ? bud(r, '#c9736c', '#efbf9e') : bud(r, '#b9691c', '#efb040'), m: put(x, y, z, rx, ry) }); still.push({ g: stem(x > 0 ? [[2.74, -0.1, -2.9], [2.86, 0.4, -2.86], [x, y, z]] : [[-3.1, 0.0, -2.62], [-3.22, 0.4, -2.6], [x, y, z]], 0.014, 0.01, { steps: 8 }) }); }
    still.push({ g: stone() }); this.still = quiet(new THREE.Mesh(joined(still), this.skin), true); set.add(this.still); this.dew = dew; this.lay(); this.ground = this.earth(set);
    const [sx, sy, sz, sw, sh] = STONE; this.meadow = new Meadow(set, sheet, { windows: [...Object.values(HEADS).map((h) => [h.at[0], h.at[1] - h.r * 0.8, h.at[2], h.r]), [sx, sy + sh * 0.45, sz, sw * 0.9], [-2.66, 0.05, -3.5, 0.62], [2.78, 0.05, -3.55, 0.64]], stands: (x, z) => Math.hypot((x - sx) / (sw * 0.95), (z - sz) / 0.2) < 1 || Object.values(HEADS).some((h) => Math.hypot(x - h.at[0], z - h.at[2]) < h.r * 0.72) });
  }
  /** Dew: on every leaf some, on every flower some; they stay where they lie. */
  lay() { const { dew } = this, at = new THREE.Vector3(), up = new THREE.Vector3(); let last = new THREE.Vector3(9, 9, 9), k = 0; for (const { geometry } of [this.still, this.twig]) { if (geometry === this.twig.geometry) this.above = [dew.used, 0]; const p = geometry.getAttribute('position'), n = geometry.getAttribute('normal'), t = geometry.getAttribute('thin'); for (let i = 0; i < p.count; i += 7) { if (t.getY(i) < 0.9) continue; k += 1; at.fromBufferAttribute(p, i); up.fromBufferAttribute(n, i); if (up.y < 0) up.negate(); if (up.y < 0.25 || at.distanceTo(last) < 0.05 || some(k, 33) < 0.52) continue; last = at.clone(); const r = 0.007 + 0.013 * some(k, 34) ** 2; dew.put(at.x + up.x * r * 0.7, at.y + up.y * r * 0.7, at.z + up.z * r * 0.7, r); } }
    this.big = []; { const H = dew.spot.array; for (const [near, far] of [[[1.0, 2.2], 0.5], [[-2.9, 0.9], 0.6], [[1.9, 0.6], 0.6]]) { let best = -1; for (let i = 0; i < dew.used; i += 1) if (Math.hypot(H[i * 4] - near[0], H[i * 4 + 1] - near[1]) < far && !this.big.includes(i) && (best < 0 || H[i * 4 + 3] > H[best * 4 + 3])) best = i; if (best >= 0) { H[best * 4 + 3] = Math.max(0.02, H[best * 4 + 3]); this.big.push(best); } } }
    this.thread = [dew.used, 0]; for (const q of strung()) dew.put(...q); this.thread[1] = this.above[1] = dew.used; this.onHeads = []; for (const [name, spots] of Object.entries({ hibiscus: [[0.2, -0.24, 0.12, 0.017], [-0.27, -0.12, 0.12, 0.013], [0.05, 0.3, 0.12, 0.012], [-0.17, 0.2, 0.13, 0.009]], marigold: [[0.12, -0.13, 0.13, 0.013], [-0.14, -0.05, 0.13, 0.011]], pale: [[0.1, -0.06, 0.02, 0.01], [-0.12, -0.04, 0.02, 0.012]], second: [[-0.1, -0.2, 0.12, 0.014]], gold: [[0.05, -0.16, 0.1, 0.012]], blue: [[0.12, -0.12, 0.02, 0.011], [-0.05, -0.2, 0.02, 0.014]] })) for (const s of spots) this.onHeads.push([this.heads[name].g, s, name]); dew.keep(); }
  /** The ground under the grass: dark and soft, and it is lost in the mist long before one sees its end. */
  earth(set) { const g = new THREE.CircleGeometry(9, 40); g.rotateX(-Math.PI / 2); const mesh = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { mist: U.mist, shade: U.shade, sheet: { value: this.sheet } }, vertexShader: 'varying vec3 vW; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vW = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `precision highp float; ${SHADE} varying vec3 vW; uniform vec3 mist; uniform sampler2D sheet; float d1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float c1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(d1(i), d1(i + vec2(1, 0)), f.x), mix(d1(i + vec2(0, 1)), d1(i + vec2(1, 1)), f.x), f.y); }
void main() { float r = length(vW.xz - vec2(0.0, -2.0)), k = c1(vW.xz * 2.2) * 0.6 + c1(vW.xz * 6.0) * 0.4; vec2 e = abs(fract(vW.xz * 0.55) * 2.0 - 1.0); vec3 soil = pow(texture2D(sheet, vec2(0.76 + 0.23 * e.x, 0.01 + 0.48 * e.y)).rgb, vec3(2.2)); vec3 c = mix(${glsl('#46632c')}, ${glsl('#547636')}, k) * (0.4 + 2.6 * soil.g); float bare = smoothstep(0.62, 0.2, length((vW.xz - vec2(-0.85, -1.72)) * vec2(1.0, 1.7)) + 0.35 * (k - 0.5)); c = mix(c, soil * vec3(1.05, 0.86, 0.62), 0.85 * bare); c = mix(c, ${glsl('#7f994a')}, smoothstep(0.8, 3.6, r) * 0.85); c *= mix(vec3(1.0), vec3(0.5, 0.6, 0.62), shadeAt(vW.xz)); gl_FragColor = vec4(c, 1.0 - smoothstep(1.6, 5.6, r));
  #include <colorspace_fragment>
}` }))); mesh.position.y = 0.0; mesh.renderOrder = -7; set.add(mesh); return mesh; }

  /** The wind, and how far each head is pressed down. */
  show(clock, nods = {}, touch = null) {
    // The bough sways a little, and goes down under her when she sits on its end (`dip`: by how many metres there).
    this.tilt = 0.0035 * Math.sin(clock * 0.8) + 0.002 * Math.sin(clock * 1.9 + 1) + this.dip / (ROOT[0] - BOUGH.at(-1)[0]); this.bough.rotation.z = this.tilt; this.drops(touch);
    for (const { name, m, low, high } of this.stems) { const p = this.pull[name], e = m.matrix.elements; for (let c = 0; c < 3; c += 1) { e[4 + c] = p[c] / (high - low) + (c === 1 ? 1 : 0); e[12 + c] = (-p[c] * low) / (high - low); } m.matrixWorldNeedsUpdate = true; }
    for (const h of Object.values(this.heads)) { const s = h.at[0] * 1.7 + h.at[2], w = 0.028 * Math.sin(clock * 1.25 + s) + 0.014 * Math.sin(clock * 2.7 + s * 2), k = nods[h.name] ?? 0; let dip = 0, shake = 0; touch?.of(h.name, (n, t) => { if (n) shake += swing(t, 2.1, 1.5); else dip += (1 - Math.cos(t * 6.6)) * 0.5 * Math.exp(-t * 0.8) * (1 - smooth(clamp01((t - 2.6) / 0.9))); }); if (k > 0.4) { dip *= 0.3; shake *= 0.3; } h.g.rotation.set(h.look[0] + w * 0.7 + 0.2 * k + 0.42 * dip, h.look[1] + 0.02 * Math.sin(clock * 0.9 + s) + 0.2 * shake, w + 0.04 * k + 0.3 * shake); const [px, py, pz] = this.pull[h.name] ?? [0, 0, 0]; h.g.position.set(h.at[0] + px + w * 0.12 + 0.03 * shake, h.at[1] + py - 0.055 * k - 0.07 * dip, h.at[2] + pz + 0.02 * dip); }
    for (const [g, [x, y, z, r], name] of this.onHeads) { V.set(x, y, z); g.updateMatrix(); V.applyMatrix4(g.matrix); const p = [V.x, V.y, V.z, r, 0, 0]; touch?.of(name, (n, t, at) => { if (n) this.fall(p, t - 0.12 - 0.3 * some(x * 91 + y * 37, 71), at); }); this.dew.put(...p); }
  }
  /** Where drop `n` of the crown lies now: [x, y, z, r]; it goes with its flower. */
  rest(n) { const [on, x, y, z, r] = CROWN[n]; V.set(x, y, z); if (on) { const { g } = this.heads[on]; g.updateMatrix(); V.applyMatrix4(g.matrix); } return [V.x, V.y, V.z, r]; }
  /** A drop `p` = [x, y, z, r, long, bright] that is `t` seconds on its way: it rolls to the edge, falls, bursts in the grass, and slowly a new one gathers. */
  fall(p, t, own) {
    if (t <= 0) return; const roll = smooth(clamp01(t / 0.3)), side = Math.sign(p[0] || 1) * -0.05, low = 0.2, [x0, y0, z0, r0] = p, top = y0 - 0.05, time = Math.sqrt(Math.max(0.01, (top - low) / 4.0)), f = t - 0.3; p[0] += side * roll; p[1] -= 0.05 * roll; p[2] += 0.06 * roll;
    if (f <= 0) return; if (f < time) { p[1] = top - 4.0 * f * f; p[4] = 0.9 * f; p[5] = 0.25; return; }
    const s = f - time; if (s < 0.5) for (let i = 0; i < 6; i += 1) { const a = (i + some(own * 7, 72)) * 1.05, v = 0.32 + 0.2 * some(i + own, 73); this.dew.put(x0 + side + Math.cos(a) * v * s, low + (0.9 + 0.5 * some(i, 74)) * s - 2.9 * s * s, z0 + 0.06 + Math.sin(a) * v * s, r0 * 0.42 * (1 - s / 0.5), 0, 0.4); }
    const back = smooth(clamp01((s - 0.9) / 1.4)); p[0] = x0; p[1] = y0; p[2] = z0; p[3] = r0 * back; p[4] = p[5] = 0;
  }
  /** The dew that lies still: put back where it belongs, then moved by a touch: large drops on the leaves, and the spider's thread. */
  drops(touch) {
    const { dew } = this, A = dew.spot.array, M = dew.more.array, H = dew.home; A.set(H); M.fill(0, 0, dew.kept * 2); for (let i = this.above[0]; i < this.above[1]; i += 1) A[i * 4 + 1] -= (ROOT[0] - A[i * 4]) * this.tilt; if (!touch) return;
    this.big.forEach((i, q) => touch.of(`drop${q}`, (n, t, at) => { const o = i * 4, p = [A[o], A[o + 1], A[o + 2], A[o + 3], 0, 0]; if (n) { const k = hold(t, 0.12, 0.7, 0.8); p[3] *= 1 + 0.55 * k; p[4] = 0.4 * swing(t, 3, 2.2); p[5] = 1.1 * k; } else this.fall(p, t, at); A.set(p.slice(0, 4), o); M[i * 2] = p[4]; M[i * 2 + 1] = p[5]; }));
    const [a, b] = this.thread; touch.of('thread', (n, t, at) => { for (let i = a; i < b; i += 1) { const k = (i - a) / (b - a), o = i * 4; if (n && (i - a) % 4 === 1) { const p = [A[o], A[o + 1], A[o + 2], A[o + 3], 0, 0]; this.fall(p, t - k * 0.7, at + i); A.set(p.slice(0, 4), o); M[i * 2] = p[4]; M[i * 2 + 1] = p[5]; } const late = Math.max(0, t - k * 0.35); A[o + 1] += 0.055 * swing(late, 2.6, 1.7); A[o + 2] += 0.03 * swing(late, 1.9, 1.5); M[i * 2 + 1] += 1.6 * Math.exp(-(((t * 1.25 - k) / 0.09) ** 2)); } });
  }
  remove() { this.skin.dispose(); this.meadow.remove(); this.sheet.dispose(); }
}
function glsl(hex) { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; }
export { quiet };
