/**
 * The village lane of Hathi Raja (gajraj.js), in the last golden hour: sand with the tracks of cart wheels between low
 * clay walls, gulmohar trees in flower far to both sides, neem, strings of marigolds at gate, door and eaves, fields,
 * palms and a temple far off. The house at its end is in gajraj-ghar.js.
 *
 * GROUND is one flat sheet. What lies where (sand of the lane, trodden earth, grass, ruts, shade at the foot of walls)
 * is worked out once as a picture of numbers (`mask`); the grain comes from the project's photographs.
 * TREES are cards of leaves round a trunk, lit as the round crown they make. MARIGOLDS are cards that always look at us.
 * Everything that moves is a function of the lesson's own time.
 */
import { picture, softDot, softShadow, sprites } from './finish-kit.js';
import { groundMap } from '../scene/ground-material.js';
import { dome, forgetNoise } from './manghar-sky.js';
import { TAU, clamp01, mix, smooth, some } from './sawan-stuff.js';
import { tube } from './gajraj-saaj.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const quiet = (m, takes = false) => { m.userData.castShadow = false; m.userData.receiveShadow = takes; return m; };
const loaded = []; export const picturesOf = (name, { colour = true, repeat = false } = {}) => { const t = new THREE.TextureLoader().load(`assets/textures/${name}`); if (colour) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; loaded.push(t); return t; };
export const SUN = V(-0.60, 0.46, 0.66).normalize();
/** The middle of the lane, from behind the left wall round the bend to where we stand. */
const line = new THREE.CatmullRomCurve3([[-12, -8.9], [-7, -8.75], [-4.2, -8.6], [-2.5, -8.05], [-1.45, -6.9], [-0.95, -5.5], [-0.6, -4.0], [-0.1, -2.2], [0.4, 0], [0.8, 3]].map(([x, z]) => V(x, 0, z)), false, 'centripetal');
/** The walls: along each a row of corners, how high, how thick. */
const WALLS = [{ at: [[-4.6, 1.2], [-4.3, -1.2], [-4.1, -2.8], [-4.05, -3.9]], high: 0.92, deep: 0.30 }, { at: [[1.55, -8.4], [0.7, -9.3], [-0.6, -10.15], [-2.6, -10.55], [-6.0, -10.75], [-11, -10.9]], high: 1.12, deep: 0.30 }, { at: [[6.2, -3.2], [7.4, -2.2], [8.8, -0.2]], high: 0.95, deep: 0.3 }];

const FROM = [-11, -13], SPAN = 18;
/** Red: sand of the lane; green: how far from its middle, with the side; blue: light; alpha: grass. */
const CELLS = 256;
function mask(N = CELLS) {
  const half = THREE.DataUtils.toHalfFloat, data = new Uint16Array(N * N * 4), way = line.getSpacedPoints(70), near = (x, z) => { let best = 99, side = 0; for (let i = 0; i < way.length - 1; i += 1) { const a = way[i], b = way[i + 1], ux = b.x - a.x, uz = b.z - a.z, l = ux * ux + uz * uz, t = clamp01(((x - a.x) * ux + (z - a.z) * uz) / l), dx = x - a.x - ux * t, dz = z - a.z - uz * t, d = dx * dx + dz * dz; if (d < best) { best = d; side = Math.sign(ux * dz - uz * dx); } } return [Math.sqrt(best), side]; };
  const legs = WALLS.map((w) => new THREE.CatmullRomCurve3(w.at.map(([x, z]) => V(x, 0, z)), false, 'centripetal').getSpacedPoints(26)), wallAt = (x, z) => { let best = 99; for (const w of legs) for (const p of w) best = Math.min(best, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(best); };
  const n = (x, z, k) => { const i = Math.floor(x), j = Math.floor(z), a = smooth(x - i), b = smooth(z - j), v = (p, q) => some(i + p + (j + q) * 57, k); return mix(mix(v(0, 0), v(1, 0), a), mix(v(0, 1), v(1, 1), a), b); };
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const x = FROM[0] + ((i + 0.5) / N) * SPAN, z = FROM[1] + ((j + 0.5) / N) * SPAN, [d, s] = near(x, z), w = 0.35 * (n(x * 2.1, z * 2.1, 3) - 0.5) + 0.16 * (n(x * 6, z * 6, 5) - 0.5), k = (j * N + i) * 4, yard = 1 - smooth((Math.hypot((x - 1.7) / 3.3, (z + 4.1) / 2.3) - 0.85) / 0.35), road = 1 - smooth((d + w - 1.15) / 0.5);
    const wall = wallAt(x, z);
    // Long soft shadows of trees that stand outside the picture lie over the lane; dark at the foot of the walls, darker on the side away from the sun.
    const tree = 0.42 * smooth((n(x * 0.55 + z * 0.18 + 9, z * 0.9, 11) - 0.52) * 5) * (0.55 + 0.45 * n(x * 3.4, z * 3.4, 13)) * (1 - 0.75 * Math.exp(-(((x + 0.2) / 2.0) ** 2 + ((z + 3.9) / 1.6) ** 2))), foot = Math.exp(-(((wall - 0.15) / 0.30) ** 2)) * 0.55;
    data[k] = half(clamp01(Math.max(road, 0.62 * yard))); data[k + 1] = half(d * (s || 1)); data[k + 2] = half(clamp01(1 - Math.max(tree, foot))); data[k + 3] = half(clamp01((1 - road) * (1 - yard) * (0.55 + 0.9 * (n(x * 1.6, z * 1.6, 19) - 0.3)) + 0.5 * Math.exp(-(((wall - 0.24) / 0.12) ** 2)) * n(x * 4, z * 4, 23)));
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; loaded.push(t); return t;
}

function ground() {
  const m = new THREE.MeshStandardMaterial({ map: groundMap('sand_color.jpg', 1, THREE.SRGBColorSpace), normalMap: groundMap('sand_normal.jpg', 1), roughness: 1, metalness: 0 }), u = { mask: { value: mask() }, earth: { value: groundMap('earth_color.jpg', 1, THREE.SRGBColorSpace) }, grass: { value: groundMap('grass_color.jpg', 1, THREE.SRGBColorSpace) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLand;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLand; uniform sampler2D mask; uniform sampler2D earth; uniform sampler2D grass; vec4 lie; float farOff;')
      .replace('#include <map_fragment>', `
  lie = texture2D(mask, (vLand - vec2(${FROM[0].toFixed(1)}, ${FROM[1].toFixed(1)})) / ${SPAN.toFixed(1)}); vec2 off = abs(vLand - vec2(${(FROM[0] + SPAN / 2).toFixed(1)}, ${(FROM[1] + SPAN / 2).toFixed(1)})) / ${(SPAN / 2).toFixed(1)}; farOff = smoothstep(0.86, 1.0, max(off.x, off.y)); lie = mix(lie, vec4(0.0, 9.0, 1.0, 0.85), farOff);
  vec3 sand = texture2D(map, vLand * 0.62).rgb, sand2 = texture2D(map, vLand.yx * 0.17 + 0.3).rgb, clay = texture2D(earth, vLand * 0.55).rgb, green = texture2D(grass, vLand * 0.75).rgb; float gl = dot(green, vec3(0.3, 0.59, 0.11)), cl = dot(clay, vec3(0.33)), sl = dot(sand, vec3(0.33));
  vec3 lane = vec3(0.66, 0.445, 0.255) * (0.50 + 0.98 * sl) * (0.86 + 0.28 * dot(sand2, vec3(0.33))), trod = vec3(0.62, 0.40, 0.235) * (0.50 + 1.5 * cl), turf = mix(vec3(0.36, 0.36, 0.10), vec3(0.72, 0.60, 0.22), smoothstep(0.15, 0.6, gl + 0.4 * (sl - 0.5))) * (0.35 + 1.7 * gl);
  float edge = smoothstep(0.30, 0.62, lie.r + 0.5 * (cl - 0.35)); vec3 c = mix(trod, lane, edge); c = mix(c, turf, smoothstep(0.34, 0.60, lie.a + 0.55 * (gl - 0.35)));
  float off0 = abs(lie.g) + 0.05 * (sl - 0.5) + 0.03 * (dot(sand2, vec3(0.33)) - 0.5), worn = smoothstep(0.25, 0.60, dot(texture2D(map, vLand * 0.09 + 0.7).rgb, vec3(0.33)) + 0.12), rut = exp(-pow((off0 - 0.62) / 0.060, 2.0)) * worn, rim = (exp(-pow((off0 - 0.485) / 0.045, 2.0)) + exp(-pow((off0 - 0.755) / 0.045, 2.0))) * worn; c *= 1.0 - 0.42 * rut + 0.13 * rim; c *= mix(vec3(0.46, 0.44, 0.52), vec3(1.0), lie.b); diffuseColor.rgb *= c;`)
      .replace('#include <normal_fragment_maps>', `{ vec2 px = vec2(${(1 / CELLS).toFixed(6)}, 0.0), at = (vLand - vec2(${FROM[0].toFixed(1)}, ${FROM[1].toFixed(1)})) / ${SPAN.toFixed(1)}; float s = lie.g, o = abs(s) - 0.62, slope = sign(s) * (-2.0 * o / 0.0036 * exp(-o * o / 0.0036) * -0.024 + -2.0 * (o + 0.135) / 0.0020 * exp(-pow(o + 0.135, 2.0) / 0.0020) * 0.006 + -2.0 * (o - 0.135) / 0.0020 * exp(-pow(o - 0.135, 2.0) / 0.0020) * 0.006); vec2 way = vec2(texture2D(mask, at + px).g - texture2D(mask, at - px).g, texture2D(mask, at + px.yx).g - texture2D(mask, at - px.yx).g) / ${(2 * 18 / 256).toFixed(5)}; vec2 g = texture2D(normalMap, vLand * 0.62).rg * 2.0 - 1.0;
  float calm = smoothstep(9.0, 2.0, length(vViewPosition)), dip = slope * (1.0 - farOff) * smoothstep(12.0, 5.0, length(vViewPosition)); vec3 lean = normalize(vec3(-way.x * dip + g.x * 0.40 * calm, 1.0, -way.y * dip - g.y * 0.40 * calm)); normal = normalize((viewMatrix * vec4(lean, 0.0)).xyz); }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.05; reflectedLight.indirectSpecular *= 0.05;');
  }; m.customProgramCacheKey = () => 'gajraj-lane';
  const xs = [-40, -9, -3, 0, 3, 9, 40], zs = [-42, -12, -6, -2.5, 0, 14], at = [], uv = [], n = [], list = []; for (const z of zs) for (const x of xs) { at.push(x, 0, z); uv.push(x, z); n.push(0, 1, 0); } for (let j = 0; j < zs.length - 1; j += 1) for (let i = 0; i < xs.length - 1; i += 1) { const a = j * xs.length + i, b = a + xs.length; list.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(list); return quiet(new THREE.Mesh(g, m), true);
}

/** Clay walls, thick and round on top, a little uneven as hands leave them; what is painted on them comes from the picture. */
function walls() {
  const at = [], nor = [], uv = [], col = [], list = [];
  for (const w of WALLS) {
    const c = new THREE.CatmullRomCurve3(w.at.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), long = c.getLength(), n = Math.round(long / 0.42), prof = [[1.16, 0], [1.01, 0.2], [0.90, 0.86], [0.70, 0.965], [0.22, 1.01], [-0.30, 1.005], [-0.80, 0.93], [-1.0, 0.2], [-1.16, 0]], first = at.length / 3, m = prof.length;
    for (let i = 0; i <= n; i += 1) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), nx = -t.z, nz = t.x, s = (i / n) * long, high = w.high * (1 + 0.035 * Math.sin(s * 1.3 + w.high * 20) + 0.02 * Math.sin(s * 3.7)), fat = w.deep / 2 * (1 + 0.07 * Math.sin(s * 2.1)); prof.forEach(([o, y], j) => { const k = 1 + 0.03 * Math.sin(s * 5 + y * 9); at.push(p.x + nx * o * fat * k, y * high, p.z + nz * o * fat * k); nor.push(0, 1, 0); uv.push(s / 2, 0.02 + 0.96 * Math.min(1, y * high)); const dark = mix(0.55, 1, smooth(y / 0.35)); col.push(dark, dark * 0.98, dark * 0.96); }); }
    for (let i = 0; i < n; i += 1) for (let j = 0; j < m - 1; j += 1) { const a = first + i * m + j, b = a + m; list.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(list); g.computeVertexNormals(); void nor; return quiet(new THREE.Mesh(g, clayStuff(picturesOf('gajraj_wall.webp', { repeat: true }), 0.5)), true);
}
/** Painted clay: the picture gives the colour, the plaster photograph how it leans. */
export function clayStuff(map, scale = 0.5) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap: groundMap('plaster_normal.jpg', 1), normalScale: new THREE.Vector2(0.9, 0.9), vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `{ vec2 at = vNormalMapUv * vec2(${(2 * scale).toFixed(2)}, ${scale.toFixed(2)}) * 1.6; vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(at), s1 = dFdy(at); vec3 a1 = cross(q1, normal), a0 = cross(normal, q0), T = a1 * s0.x + a0 * s1.x, B = a1 * s0.y + a0 * s1.y; float big = max(dot(T, T), dot(B, B)), k = big == 0.0 ? 0.0 : inversesqrt(big); vec2 lean = (texture2D(normalMap, at).rg * 2.0 - 1.0) * 0.9; normal = normalize(normal + (T * k * lean.x + B * k * lean.y) * faceDirection); }`).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.06; reflectedLight.indirectSpecular *= 0.06;'); }; m.customProgramCacheKey = () => `gajraj-clay-${scale}`; return m;
}

/* --------------------------------------------------- leaves and flowers -- */

/** Cards of leaves: each has its place, its size, how it is turned, which of the four pictures, how it is lit. */
export function leaves(list, u) {
  const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv')); const put = (k, n) => g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => l[k])), n)); put('spot', 4); put('turn', 4); put('face', 4); g.instanceCount = list.length;
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { map: { value: picturesOf('gajraj_leaves.webp') }, wind: u.wind, clock: u.clock, sun: { value: SUN }, haze: { value: new THREE.Color('#f3cf9f') } },
    vertexShader: `attribute vec4 spot; attribute vec4 turn; attribute vec4 face; uniform float wind; uniform float clock; varying vec2 vUv; varying vec3 vN; varying float vTone; varying float vFar; varying vec3 vAt;
vec3 spin(vec3 p, vec4 q) { return p + 2.0 * cross(q.xyz, cross(q.xyz, p) + q.w * p); }
void main() { float tile = floor(face.w), sx = mod(tile, 2.0), sy = floor(tile / 2.0); vUv = vec2((uv.x + sx) * 0.5, (uv.y + 1.0 - sy) * 0.5); vTone = fract(face.w) * 1.6 + 0.35; vec3 p = spin(position * spot.w, turn); float f = clock * 1.1 + spot.x * 1.7 + spot.z * 2.3; vec3 w = spot.xyz + p; w += (0.012 + 0.05 * wind) * vec3(sin(f), 0.5 * sin(f * 1.3 + 1.0), 0.6 * cos(f * 0.8)) * (0.4 + position.y + 0.5); vec4 e = modelMatrix * vec4(w, 1.0); vAt = e.xyz; vec4 v = viewMatrix * e; vFar = -v.z; vN = normalize(face.xyz * 1.6 + spin(vec3(0.0, 0.0, 1.0), turn) * 0.35); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `precision highp float; uniform sampler2D map; uniform vec3 sun; uniform vec3 haze; varying vec2 vUv; varying vec3 vN; varying float vTone; varying float vFar; varying vec3 vAt;
void main() { vec4 t = texture2D(map, vUv); float a = clamp((t.a - 0.42) / max(fwidth(t.a), 0.02) + 0.5, 0.0, 1.0); if (a < 0.02) discard; vec3 n = normalize(vN); float d = dot(n, sun), lit = smoothstep(-0.35, 0.95, d), through = pow(clamp(dot(normalize(vAt - cameraPosition), sun) * 0.5 + 0.5, 0.0, 1.0), 2.0);
  float red = smoothstep(0.05, 0.35, t.r - t.g); vec3 leaf = mix(t.rgb * vec3(0.80, 0.74, 0.62), t.rgb * vec3(0.80, 0.40, 0.34), red); vec3 c = leaf * vTone * (mix(vec3(0.20, 0.22, 0.34), vec3(0.42, 0.44, 0.50), 0.5 + 0.5 * n.y) * 0.9 + vec3(2.1, 1.52, 0.86) * lit * 0.95 + vec3(1.0, 0.8, 0.25) * through * 0.22); c = mix(c, haze, clamp((vFar - 8.0) * 0.016 + smoothstep(12.0, 16.0, vFar) * 0.34, 0.0, 0.62)); gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const mesh = quiet(new THREE.Mesh(g, m)); mesh.frustumCulled = false; mesh.renderOrder = 1; return mesh;
}
const Q = new THREE.Quaternion(), QZ = new THREE.Quaternion(), Z = V(0, 0, 1);
/** One card that looks away from `from`. */
const card = (p, from, size, tile, tone, i, loose = 0.7) => { const out = p.clone().sub(from).normalize(), aim = out.clone().add(V((some(i, 31) - 0.5) * loose, (some(i, 32) - 0.35) * loose, (some(i, 33) - 0.2) * loose + 0.25)).normalize(); Q.setFromUnitVectors(Z, aim).multiply(QZ.setFromAxisAngle(Z, some(i, 34) * TAU)); return { spot: [p.x, p.y, p.z, size], turn: [Q.x, Q.y, Q.z, Q.w], face: [out.x, out.y, out.z, tile + 0.999 * clamp01(tone)] }; };
/** A crown like an umbrella: round on top, open below. `kinds`: the pictures it takes, by turns. */
function crown(list, c, [rx, ry, rz], count, size, kinds, seed) { for (let i = 0; i < count; i += 1) { const a = some(i, seed) * TAU, h = 1 - 1.25 * some(i, seed + 1), r = Math.sqrt(Math.max(0, 1 - h * h)), k = 0.72 + 0.32 * some(i, seed + 2) ** 0.6, lump = 1 + 0.16 * Math.sin(a * 5 + h * 4 + seed), p = V(c.x + Math.cos(a) * r * rx * k * lump, c.y + h * ry * k * lump, c.z + Math.sin(a) * r * rz * k * lump); list.push(card(p, V(c.x, c.y - ry * 0.5, c.z), size * (0.75 + 0.5 * some(i, seed + 3)), kinds[i % kinds.length], 0.30 + 0.30 * some(i, seed + 4) + 0.25 * h, i + seed * 7)); } }

/** A gulmohar from far: a closed round crown, flat below, green in its shade and all in flower on top. Its cards look at us, so none is seen as a line. */
function bloom(list, c, [rx, ry, rz], count, size, seed) {
  for (let i = 0; i < count; i += 1) {
    const under = i % 5 === 0, a = some(i, seed) * TAU, h = under ? -0.12 - 0.25 * some(i, seed + 1) : 1 - 1.25 * some(i, seed + 1), r = Math.sqrt(Math.max(0, 1 - h * h)), k = under ? 0.9 * Math.sqrt(some(i, seed + 2)) : 0.62 + 0.30 * some(i, seed + 2) ** 0.5, lump = 1 + 0.07 * Math.sin(a * 4 + h * 5 + seed), x = Math.cos(a) * r * k * lump, y = under ? h : Math.max(-0.36, h * k * lump), z = Math.sin(a) * r * k * lump, l = card(V(c.x + x * rx, c.y + y * ry, c.z + z * rz), V(c.x, c.y - ry * 0.6, c.z), size * (0.8 + 0.4 * some(i, seed + 3)), y > 0.12 + 0.35 * (some(i, seed + 5) - 0.5) ? 2 : 3, under ? 0.02 + 0.10 * some(i, seed + 4) : 0.24 + 0.22 * some(i, seed + 4) + 0.34 * y, i + seed * 7, 0.4);
    Q.set(...l.turn); const out = V(0, 0, 1).applyQuaternion(Q), aim = V(out.x * 0.55, out.y * 0.55 - 0.1, 1).normalize(); Q.setFromUnitVectors(Z, aim).multiply(QZ.setFromAxisAngle(Z, some(i, seed + 6) * TAU)); l.turn = [Q.x, Q.y, Q.z, Q.w]; list.push(l);
  }
}

/** Marigolds: cards that always look at us, one for each flower. */
class Genda {
  constructor(root, most) {
    const base = new THREE.PlaneGeometry(1, 1), g = this.g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv')); this.spot = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage); this.hue = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('spot', this.spot); g.setAttribute('hue', this.hue); g.instanceCount = 0; this.most = most;
    this.mesh = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ alphaToCoverage: true, uniforms: { map: { value: picturesOf('gajraj_genda.webp') } }, vertexShader: 'attribute vec4 spot; attribute vec4 hue; varying vec2 vUv; varying vec4 vHue; void main() { float leaf = step(spot.w, 0.0), big = abs(spot.w); vUv = vec2((uv.x + leaf) * 0.5, uv.y); vHue = hue; vec4 v = modelViewMatrix * vec4(spot.xyz, 1.0); float c = cos(hue.w), s = sin(hue.w); vec2 p = position.xy * big - vec2(0.0, leaf * big * 0.36); v.xy += vec2(p.x * c - p.y * s, p.x * s + p.y * c); v.z += big * mix(0.35, 0.12, leaf); gl_Position = projectionMatrix * v; }', fragmentShader: `precision highp float; uniform sampler2D map; varying vec2 vUv; varying vec4 vHue; void main() { vec4 t = texture2D(map, vUv); float a = clamp((t.a - 0.45) / max(fwidth(t.a), 0.02) + 0.5, 0.0, 1.0); if (a < 0.02) discard; vec2 q = vec2(fract(vUv.x * 2.0), vUv.y) * 2.0 - 1.0; float lit = 0.80 + 0.42 * clamp(-q.x * 0.5 + q.y * 0.6, -1.0, 1.0); gl_FragColor = vec4(t.rgb * vHue.rgb * lit * 1.55, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }))); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; root.add(this.mesh); this.n = 0;
  }
  begin() { this.n = 0; }
  add(x, y, z, size, i, light = 1) { if (this.n >= this.most) return; const k = this.n * 4, warm = i % 7 < 4; this.spot.array.set([x, y, z, size], k); this.hue.array.set([light * (warm ? 1 : 1.12), light * (warm ? 0.70 : 1.12), light * (warm ? 0.55 : 1.0), some(i, 41) * 1.2 - 0.6], k); this.n += 1; }
  /** Two mango leaves that hang under a flower. */
  leaf(x, y, z, size, i, light = 1) { if (this.n >= this.most) return; const k = this.n * 4; this.spot.array.set([x, y, z, -size], k); this.hue.array.set([light, light, light, (some(i, 43) - 0.5) * 0.5], k); this.n += 1; }
  end() { this.g.instanceCount = this.n; this.spot.needsUpdate = this.hue.needsUpdate = true; }
}

/** The gate of the yard: two bamboo posts at the way to the door, and between them one deep string of marigolds. */
export const GATE = { a: V(1.62, 2.50, -5.35), b: V(3.72, 2.50, -4.55), deep: 0.44, wide: 0.105 };
/** Under the eave of the neighbour's hut, where it looks to us. */
const HUT = [[V(-4.75, 1.80, -3.66), V(-3.55, 1.80, -3.62), 0.20], [V(-3.55, 1.80, -3.62), V(-2.46, 1.80, -3.72), 0.20]];
/** A place on the string of the gate, 0 to 1. */
export const onGate = (t) => [mix(GATE.a.x, GATE.b.x, t), mix(GATE.a.y, GATE.b.y, t) - GATE.deep * 4 * t * (1 - t), mix(GATE.a.z, GATE.b.z, t)];
/** The welcome garland that lies ready on the table: so many flowers. */
export const LOOP = 25;

export class Gali {
  /** `eaves`: along the edge of the roof and over the door: from, to, how deep the string of marigolds hangs. */
  constructor(far, set, eaves = []) {
    this.eaves = [...eaves, ...HUT.map(([a, b, deep]) => [[a.x, a.y, a.z], [b.x, b.y, b.z], deep])]; this.far = far; this.set = set; this.u = { wind: { value: 0.3 }, clock: { value: 0 } };
    // The sky of the last hour, and what stands at its edge.
    this.sky = dome(); this.sky.uniforms.sun.value.set(-0.9, 0.17, -0.45).normalize(); this.sky.uniforms.cover.value = 0.58; this.sky.uniforms.dark.value = 0.04; this.sky.uniforms.glow.value = 0.80; this.sky.uniforms.air.value.set('#ffd7a2'); this.sky.mesh.geometry.dispose(); this.sky.mesh.geometry = new THREE.SphereGeometry(75, 20, 12); far.add(this.sky.mesh);
    const strip = quiet(new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 34 * TAU / 16, 60, 1, true), new THREE.MeshBasicMaterial({ map: picturesOf('gajraj_far.webp', { repeat: true }), side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, toneMapped: false }))); strip.material.map.repeat.set(-2, 1); strip.material.map.wrapT = THREE.ClampToEdgeWrapping; strip.material.map.offset.x = 0.335; strip.position.y = 34 * TAU / 32 - 1.9; strip.renderOrder = -9; far.add(strip);
    set.add(ground(), walls()); this.trees(set); this.genda = new Genda(set, 330); this.air(set);
  }

  trees(set) {
    const list = [], bark = [], limb = (pts, r0, r1, seed, links = 6, sides = 7) => bark.push(tube(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))).getPoints(links), (k) => mix(r0, r1, k ** 0.8) * (1 + 0.08 * Math.sin(k * 23 + seed)) * (k < 0.1 ? 1.35 - 3.5 * k : 1), sides));
    // Gulmohar in flower, far behind both houses and pale in the haze: behind his head and his crown there is only sky.
    // The one on the right stands higher than the roof, so that its trunk and its branches are seen under the round crown.
    const G = [[[-11.4, -14.6], [3.6, 1.5, 2.6], 4.9, 150, 0.86, 6], [[11.1, -12.0], [2.85, 1.20, 1.5], 6.84, 380, 0.66, 7]]; for (const [[x, z], r, y, n, size, s] of G) { bloom(list, V(x, y, z), r, n, size, s * 10); const fork = y - r[1] * 0.42 - 0.62; limb([[x + 0.25, 0, z], [x + 0.10, fork * 0.55, z], [x, fork, z]], 0.27, 0.18, s, 5, 7); for (let i = 0; i < 5; i += 1) { const a = (i / 5) * TAU + s; limb([[x, fork - 0.15, z], [x + Math.cos(a) * r[0] * 0.24, fork + 0.42, z + Math.sin(a) * r[2] * 0.2], [x + Math.cos(a) * r[0] * 0.58, y - r[1] * 0.12, z + Math.sin(a) * r[2] * 0.4]], 0.12, 0.05, i, 4, 5); } }
    // Neem: one behind the left wall, one at our right.
    crown(list, V(-6.3, 4.3, -5.0), [2.3, 1.7, 2.2], 140, 0.95, [0, 1], 91); limb([[-6.1, 0, -5.0], [-6.2, 1.6, -5.0], [-6.3, 3.4, -5.0]], 0.22, 0.12, 3); crown(list, V(-9.6, 4.6, -9.0), [2.6, 1.8, 2.3], 80, 1.3, [1, 0], 95);
    crown(list, V(5.7, 4.7, -2.4), [2.4, 1.6, 2.2], 130, 0.98, [0, 1], 93); limb([[5.5, 0, -2.1], [5.6, 1.8, -2.2], [5.5, 3.6, -2.6]], 0.24, 0.15, 4);
    this.leafMesh = leaves(list, this.u); set.add(this.leafMesh);
    const total = bark.reduce((n, g) => n + g.getAttribute('position').count, 0), pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2), idx = []; let at = 0; for (const g of bark) { pos.set(g.getAttribute('position').array, at * 3); nor.set(g.getAttribute('normal').array, at * 3); const t = g.getAttribute('uv').array; for (let i = 0; i < t.length; i += 2) { uv[at * 2 + i] = t[i] * 1.5; uv[at * 2 + i + 1] = t[i + 1] * 3; } for (const i of g.index.array) idx.push(i + at); at += g.getAttribute('position').count; g.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); set.add(quiet(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: picturesOf('mangotree_bark.jpg', { repeat: true }), roughness: 1, color: '#d9b9a0' })), false));
  }

  /** Petals that fall, petals that lie, and dust that hangs in the light. */
  air(set) {
    const petal = picture(64, (x, y) => { const r = Math.hypot(x * 1.5, y * 0.96 + 0.05 * Math.cos(x * 9)); return [1, 1, 1, clamp01((0.92 - r) * 9)]; }); this.petal = petal; this.lying = sprites(176, petal, { flat: true, order: 1 }); this.falling = sprites(76, petal, { order: 6 }); this.dot = softDot(64); this.motes = sprites(46, this.dot, { order: 7, glow: 0.7 }); this.soft = softShadow(128); this.puffs = sprites(140, this.dot, { order: 5 });
    for (const s of [this.lying, this.falling, this.motes, this.puffs]) { quiet(s.mesh); s.mesh.frustumCulled = false; set.add(s.mesh); }
    const c = new THREE.Color(); this.lying.begin(); for (let i = 0; i < 176; i += 1) { const a = some(i, 71), x = mix(-3.0, 3.4, a), z = i < 130 ? mix(-9.6, -2.3, some(i, 72)) : mix(-2.3, -0.4, some(i, 72)), s = 0.035 + 0.03 * some(i, 73); c.set(['#d8321a', '#f0562a', '#b3200f', '#ff7d3c'][i % 4]).multiplyScalar(0.62 + 0.4 * some(i, 74)); this.lying.add(x, 0.006 + i * 0.00002, z, s, s * 1.5, c, 0.94, some(i, 75) * TAU); } this.lying.end();
  }

  /**
   * `w`: wind 0 to 1; `shake`: how much a heavy foot shakes the strings (0 to 1). `loop(k)`: where flower `k` of the
   * welcome garland is; `lit`: how warm a pointer makes the string of the gate; `sway(t)`: how a hand has set it swinging.
   */
  tick(clock, w, shake, loop = null, { lit = 0, falls = [], sway = null } = {}) {
    this.u.clock.value = clock; this.u.wind.value = w; this.sky.uniforms.flow.value = clock * 0.6; const g = this.genda, c = this.c ??= new THREE.Color(); g.begin(); let id = 0;
    const string = (a, b, deep, wide, i, light, push = null) => {
      const long = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) + deep * deep * 2.2, n = Math.round(long / (wide * 0.80)); for (let k = 0; k <= n; k += 1) { const t = k / n, hang = 4 * t * (1 - t), s = (0.012 + 0.05 * w) * Math.sin(clock * 1.35 + i * 1.7) + shake * 0.02 * Math.sin(clock * 21 + k * 0.6), [px, py, pz] = push?.(t) ?? [0, 0, 0], x = mix(a[0], b[0], t) + 0.3 * s * hang + px, y = mix(a[1], b[1], t) - deep * hang + shake * 0.012 * Math.sin(clock * 24 + t * 9) + py, z = mix(a[2], b[2], t) + s * hang + pz;
        if (k % 4 === 2) g.leaf(x, y - wide * 0.18, z, wide * 1.75, id, 0.92 * light); g.add(x, y, z, wide * (0.92 + 0.2 * some(id, 47)), id, light); id += 1; }
    };
    string(GATE.a.toArray(), GATE.b.toArray(), GATE.deep, GATE.wide, 0, 1 + 0.42 * lit, sway); for (const [i, [a, b, deep]] of this.eaves.entries()) string(a, b, deep, 0.092, i + 1, 0.92);
    // Where a string is tied to a post a bunch of flowers sits.
    for (const p of [GATE.a, GATE.b]) for (let k = 0; k < 6; k += 1) { const a = k * 2.4, r = 0.05 * Math.sqrt(k); if (k < 3) g.leaf(p.x + Math.cos(a) * 0.07, p.y - 0.02, p.z + 0.02, 0.20, id, 0.95); g.add(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, p.z + 0.05, 0.115, id, 1); id += 1; }
    if (loop) for (let k = 0; k < LOOP; k += 1) { const [x, y, z, big = 0.088] = loop(k); if (k % 5 === 2) g.leaf(x, y - 0.012, z, big * 1.5, id, 1); g.add(x, y, z, big, k + 3, 1.04); id += 1; }
    g.end();
    this.falling.begin(); for (let i = 0; i < 16; i += 1) { const T = 7 + 5 * some(i, 81), q = ((clock / T + some(i, 82)) % 1 + 1) % 1, x = mix(-3.2, 3.2, some(i, 83)) + 0.35 * Math.sin(clock * 0.9 + i) + 0.6 * w * q, z = mix(-8.5, -2.9, some(i, 84)), y = 4.2 * (1 - q) + 0.02; c.set(i % 3 ? '#ea4522' : '#ff8a48'); const a = Math.min(1, q * 8) * Math.min(1, (1 - q) * 12); this.falling.add(x, y, z, 0.055 * (0.35 + 0.65 * Math.abs(Math.sin(clock * 1.8 + i * 2))), 0.062, c, a, clock * 1.3 + i); }
    // Petals shaken out of the strings by a hand: they fly up a little and sail down.
    for (const { a: age, n, odd, k: own = 1 } of falls) for (let i = 0; i < (odd ? 22 : 30); i += 1) { const s = i + n * 40, h = onGate(some(s, 112)), from = 0.12 * some(s, 111) + (odd ? 0 : 0.05 * (i % 7)), u = age - from; if (u <= 0) continue; const y = h[1] - 0.52 * u - 0.10 * Math.sin(u * 3 + i) - 0.25 * u * u; if (y < 0.05) continue; c.set(['#ff9a1f', '#ffc02e', '#f27a18'][i % 3]); this.falling.add(h[0] + (some(s, 113) - 0.5) * (0.3 + 0.7 * Math.min(1, u)) + 0.10 * Math.sin(u * 4 + i), y, h[2] + 0.12 + 0.5 * some(s, 114) * Math.min(1, u), 0.055 * (0.35 + 0.65 * Math.abs(Math.sin(u * 5 + i * 2))), 0.065, c, own * clamp01(u * 8) * (1 - smooth((age - 2.1) / 0.7)), u * 3 + i); } this.falling.end();
    this.motes.begin(); for (let i = 0; i < 46; i += 1) { const x = mix(-3.4, 3.4, some(i, 91)) + 0.25 * Math.sin(clock * 0.21 + i), y = 0.3 + 2.6 * some(i, 92) + 0.12 * Math.sin(clock * 0.33 + i * 2), z = mix(-6.5, -2.0, some(i, 93)), a = 0.28 * (0.5 + 0.5 * Math.sin(clock * 0.7 + i * 1.9)); c.set('#ffe0a6'); this.motes.add(x, y, z, 0.016 + 0.014 * some(i, 94), 0.016 + 0.014 * some(i, 94), c, a, 0); } this.motes.end();
  }

  /** A soft breath of air with dust in it: `puff` { age, from, to }. Goes in between the puffs of dust (after `begin`). */
  breathe(puff) { if (!puff || puff.age <= 0 || puff.age >= 1.2) return; const { c } = this; for (let i = 0; i < 22; i += 1) { const e = 1 - Math.exp(-puff.age * (2.6 + 1.6 * some(i, 101))), a = some(i, 102) * TAU, r = (0.03 + 0.30 * e) * Math.sqrt(some(i, 103)), big = (0.05 + 0.22 * e) * (0.7 + 0.6 * some(i, 104)); c.set('#fff2dc'); this.puffs.add(mix(puff.from[0], puff.to[0], e) + Math.cos(a) * r, mix(puff.from[1], puff.to[1], e) + Math.sin(a) * r * 0.8, mix(puff.from[2], puff.to[2], e) + 0.1, big, big, c, 0.15 * (1 - smooth(puff.age / 1.2)) * clamp01(puff.age * 14), a); } }

  /** Water that jumps out of the pot: `p` the middle of its mouth, `age` seconds, `big` how much. */
  splash(p, age, big, seed) { const { c } = this; for (let i = 0; i < 9 + 9 * big; i += 1) { const a = some(i, seed + 121) * TAU, u = age - 0.05 * some(i, 122), v = (1.45 + 0.70 * big) * (0.6 + 0.4 * some(i, seed + 123)), r = (0.10 + 0.24 * some(i, 124)) * (0.8 + 0.4 * big), y = p[1] + v * u - 2.5 * u * u; if (u <= 0 || y < 0.03) continue; const s = (0.050 + 0.045 * some(i, 125)) * (1 - 0.3 * u); c.set(i % 3 ? '#cfe9f4' : '#ffffff'); this.puffs.add(p[0] + Math.cos(a) * r * u * 1.6, y, p[2] + Math.sin(a) * r * u * 1.6, s, s * 1.5, c, 0.95, 0); } }

  remove() { forgetNoise(); for (const t of loaded.splice(0)) t.dispose(); for (const s of [this.lying, this.falling, this.motes, this.puffs]) s.dispose(); for (const t of [this.petal, this.dot, this.soft]) t.dispose(); }
}
