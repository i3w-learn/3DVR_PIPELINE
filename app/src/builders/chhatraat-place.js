/**
 * The flat roof of the girl's home at night (Twinkle Twinkle): where families
 * sleep in summer. A worn lime floor, a low parapet with a round worn top, her
 * charpai with a folded quilt, a water pot, a lantern, plants in clay pots, a
 * brass bowl of water; and beyond the parapet the crowns of real trees, roofs
 * of the village with warm windows, the hills, and mist in the low places.
 *
 * LIME. One stuff for floor and parapet: the photo of plaster, read at two
 * sizes so that no tile is seen to repeat, and over it a sheet of numbers of
 * our own (`wornSheet`): how the surface leans where the trowel went over it
 * and where it is trodden, small pits, and where it is stained. No line runs
 * through it anywhere: a long dark line reads as a crack.
 *
 * The bowl's water mirrors the star itself: the look that bounces off the small
 * waves is followed to where the star is (`water`).
 *
 * The pot, the plants and the lantern are scanned or modelled from real ones
 * (app/assets/models, see library.json for who made them).
 */
import { as, finished as made, picture, softBox, softDot, softShadow, sprites, turned } from './finish-kit.js';
import { groundMap } from '../scene/ground-material.js';
import { net } from './jadu-face.js';
import { place, rod } from './terrain.js';
import { grove } from './manghar-trees.js';
import { forgetNoise, hills, lumps } from './manghar-sky.js';
import { BED } from './manghar-things.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
const quiet = (mesh, takes = false) => { mesh.userData.castShadow = false; mesh.userData.receiveShadow = takes; return mesh; };

/** The roof's floor, how far it goes, how high the parapet stands on it; the ground of the village far below. */
export const F = 0.3, ROOF = { x: 4.3, back: -4.15, front: 1.4 }, WALL = 0.66, GROUND = -3.3;
/** Cloth, wood and clay without a shine: the moon would draw thin white lines along their edges. */
let dullStuff = null;
function dull(mesh) {
  if (!dullStuff) { const kit = mesh.material; dullStuff = kit.clone(); dullStuff.onBeforeCompile = (s, r) => { kit.onBeforeCompile(s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.06; reflectedLight.indirectSpecular *= 0.06;'); }; dullStuff.customProgramCacheKey = () => 'chhatraat-dull'; }
  mesh.material = dullStuff; return mesh;
}
/** Where things stand on it: the middle of each. */
export const BEDS = [[-1.22, -2.74], [0.47, -2.74]], BOWL_AT = [2.12, -1.95], LAMP_AT = [-2.32, -2.12];

/** Worn lime as numbers: red and green how it leans, blue stains, alpha small pits. It repeats without a seam. */
function wornSheet(N = 512) {
  const h = new Float32Array(N * N), pit = new Float32Array(N * N), stain = new Float32Array(N * N), n1 = lumps(3, 5), n2 = lumps(8, 13), n3 = lumps(21, 47), n4 = lumps(33, 120), where = lumps(51, 7), hand = lumps(61, 9);
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const u = i / N, v = j / N, k = j * N + i, dot = smooth((n4(u, v) - 0.8) / 0.1) * smooth((where(u, v) - 0.45) / 0.25);
    // The trowel: long soft lifts, crosswise in places, with no edge.
    pit[k] = dot; h[k] = 0.8 * n1(u, v) + 0.22 * n2(u, v) + 0.1 * n3(u, v) + 0.045 * n4(u, v) + 0.13 * hand(u, (v * 5) % 1) + 0.08 * hand((u * 4) % 1, v) - 0.05 * dot;
    stain[k] = clamp01(0.55 * n1(v, u) + 0.35 * n2(v, u) + 0.2 * n3(u, v));
  }
  const data = new Uint8Array(N * N * 4), at = (i, j) => h[((j + N) % N) * N + ((i + N) % N)];
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const x = (at(i - 1, j) - at(i + 1, j)) * 10, y = (at(i, j - 1) - at(i, j + 1)) * 10, s = 1 / Math.hypot(x, y, 1), k = j * N + i;
    data[k * 4] = 255 * (x * s * 0.5 + 0.5); data[k * 4 + 1] = 255 * (y * s * 0.5 + 0.5); data[k * 4 + 2] = 255 * stain[k]; data[k * 4 + 3] = 255 * pit[k];
  }
  const map = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true;
  return map;
}

/** Old lime plaster. Corners carry their place on it in metres and how dark they lie. */
function limeStuff() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: groundMap('plaster_color.jpg', 1, THREE.SRGBColorSpace), roughness: 0.93, metalness: 0 });
  m.userData.worn = wornSheet();
  m.onBeforeCompile = (s) => {
    s.uniforms.worn = { value: m.userData.worn };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D worn;')
      .replace('#include <map_fragment>', `vec2 at = vMapUv; vec4 one = texture2D(worn, at * 0.41), two = texture2D(worn, at.yx * 0.97 + 0.37);
  vec3 lime = texture2D(map, at * 0.55).rgb * 0.5 + texture2D(map, at.yx * 1.37 + 0.2).rgb * 0.5;
  float dirt = smoothstep(0.35, 0.85, one.b * 0.72 + two.b * 0.35), grey = dot(lime, vec3(0.33));
  lime = mix(vec3(grey), lime, 0.5) * vec3(1.06, 0.98, 0.88);
  lime *= mix(vec3(1.08), vec3(0.6, 0.55, 0.52), dirt); lime = mix(lime, lime * vec3(0.88, 0.94, 0.84), smoothstep(0.5, 0.75, two.b) * 0.7);
  diffuseColor.rgb *= lime * (1.0 - 0.22 * texture2D(worn, at * 2.3).a);`)
      .replace('#include <normal_fragment_maps>', `{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(at), s1 = dFdy(at); vec3 a1 = cross(q1, normal), a0 = cross(normal, q0), T = a1 * s0.x + a0 * s1.x, B = a1 * s0.y + a0 * s1.y;
  float big = max(dot(T, T), dot(B, B)), k = big == 0.0 ? 0.0 : inversesqrt(big); vec2 lean = (one.rg * 2.0 - 1.0) * 0.5 + (two.gr * 2.0 - 1.0) * 0.28;
  normal = normalize(normal + (T * k * lean.x + B * k * lean.y) * faceDirection); }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.12; reflectedLight.indirectSpecular *= 0.12;');
  };
  m.customProgramCacheKey = () => 'chhatraat-lime';
  return m;
}

function sheetOf(at, uv, paint, index, stuff) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); g.setIndex(index); g.computeVertexNormals();
  return quiet(new THREE.Mesh(g, stuff), true);
}

/** The floor: it dips a little towards the middle, and lies dark along the parapet. */
function floor(stuff) {
  const at = [], uv = [], paint = [], index = [], C = 26, R = 20;
  for (let j = 0; j <= R; j += 1) for (let i = 0; i <= C; i += 1) {
    const x = mix(-ROOF.x, ROOF.x, i / C), z = mix(ROOF.back, ROOF.front, j / R), wall = Math.min(ROOF.x - Math.abs(x), z - ROOF.back), dark = mix(0.5, 1, smooth(wall / 0.5));
    at.push(x, F, z); uv.push(x / 2.2, -z / 2.2); paint.push(dark * 0.31, dark * 0.3, dark * 0.295);
  }
  for (let j = 0; j < R; j += 1) for (let i = 0; i < C; i += 1) { const a = j * (C + 1) + i, b = a + C + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  return sheetOf(at, uv, paint, index, stuff);
}

/** The parapet, along the back and both sides: thick, its top rounded by hand and by rain, no line of it quite straight. */
function parapet(stuff) {
  const at = [], uv = [], paint = [], index = [], W = 0.15, wave = lumps(91, 24, 3), small = lumps(95, 90, 5);
  // Across it: up the inner face, over the top, down the outer.
  const across = [[W, 0], [W, 0.12], [W * 0.985, WALL * 0.55], [W * 0.97, WALL - 0.16]]; for (let i = 0; i <= 8; i += 1) { const a = (i / 8) * Math.PI; across.push([W * 1.04 * Math.cos(a), WALL - 0.12 + 0.12 * Math.sin(a) ** 0.8]); } across.push([-W, WALL - 0.3], [-W, -0.5]);
  const run = (from, to, steps, seed) => {
    const first = at.length / 3, dx = to[0] - from[0], dz = to[1] - from[1], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, n = across.length;
    for (let i = 0; i <= steps; i += 1) {
      const k = i / steps, u = (seed + k * l) / 22, x = from[0] + dx * k, z = from[1] + dz * k; let round = 0;
      across.forEach(([o, y], j) => {
        const worn = smooth((y - WALL * 0.45) / 0.3), off = o * (1 + worn * 0.13 * (wave(u, 0.2) - 0.5) + 0.05 * (small(u, 0.3) - 0.5)), up = y - worn * (0.055 * wave(u, 0.7) + 0.02 * small(u, 0.8));
        if (j) round += Math.hypot(o - across[j - 1][0], y - across[j - 1][1]);
        const dark = mix(0.5, 1, smooth(y / 0.4)) * (o < -W * 0.9 ? 0.6 : 1);
        at.push(x + nx * off, F + up, z + nz * off); uv.push((k * l + seed) / 2.2, round / 2.2); paint.push(dark * 0.46, dark * 0.445, dark * 0.43);
      });
    }
    for (let i = 0; i < steps; i += 1) for (let j = 0; j < n - 1; j += 1) { const a = first + i * n + j, b = a + n; index.push(a, b, a + 1, b, b + 1, a + 1); }
  };
  run([-ROOF.x, ROOF.back], [ROOF.x, ROOF.back], 60, 0); run([-ROOF.x, ROOF.front], [-ROOF.x, ROOF.back], 18, 9.3); run([ROOF.x, ROOF.back], [ROOF.x, ROOF.front], 18, 15.1);
  return sheetOf(at, uv, paint, index, stuff);
}

/**
 * A slope of half-round clay tiles, row over row: `P(x, y, z)` puts a place of
 * the house in the room, `wide` is half the roof, `low` and `high` are [y, z] of
 * its two edges. Each tile has its own tone, a few have slipped or lie askew.
 */
function tiles(to, P, wide, low, high, { across, rows, steps }) {
  const cols = Math.round((2 * wide) / across), n = cols * steps + 1, dy = high[0] - low[0], dz = high[1] - low[1], l = Math.hypot(dy, dz), ny = -dz / l, nz = dy / l, first = to.at.length / 3, c = new THREE.Color();
  for (let r = 0; r < rows; r += 1) for (const e of [0, 1]) for (let i = 0; i < n; i += 1) {
    const u = i / steps, col = Math.min(cols - 1, Math.floor(u)), f = u - col, own = some(col + 3, r + wide), slip = own > 0.93 ? 0.35 : own < 0.06 ? -0.2 : 0, k = (r + e * 1.15 - slip * (1 - e)) / rows, up = across * 0.36 * Math.abs(Math.sin(Math.PI * f)) + (e ? 0 : 0.05) + (own > 0.86 ? 0.02 : 0), v = P(-wide + (2 * wide * u) / cols, low[0] + dy * k + ny * up, low[1] + dz * k + nz * up);
    c.set(['#7a4334', '#6b3a30', '#86503c', '#5d352e', '#754a3c'][Math.floor(some(col, r) * 5)]).multiplyScalar((0.62 + 0.4 * own) * (e ? 0.5 : 1) * mix(0.42, 1, Math.sin(Math.PI * clamp01(f)) ** 0.6)); to.at.push(v.x, v.y, v.z); to.paint.push(c.r, c.g, c.b);
  }
  for (let r = 0; r < rows * 2 - 1; r += 1) for (let i = 0; i < n - 1; i += 1) { const a = first + r * n + i, b = a + n; to.index.push(a, a + 1, b, b, a + 1, b + 1); }
}

/** Houses of the village: plain walls, clay tiles or a flat roof, a few windows with a lamp in them. All of them one mesh and one of windows. */
function village(stuff) {
  const g = new THREE.Group(), at = [], uv = [], paint = [], index = [], c = new THREE.Color(), lit = [], roofs = { at: [], uv: [], paint: [], index: [] };
  const quad = (p, color, tile = 2.2, to = null) => { const { at, uv, paint, index } = to ?? walls, b = at.length / 3, w = p[0].distanceTo(p[1]), h = p[1].distanceTo(p[2]); c.set(color); p.forEach((v, i) => { const low = i < 2 ? 0.7 : 1; at.push(v.x, v.y, v.z); uv.push((i === 0 || i === 3 ? 0 : w) / tile, (i < 2 ? 0 : h) / tile); paint.push(c.r * low, c.g * low, c.b * low); }); index.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const walls = { at, uv, paint, index }, V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const [x, z, w, d, h, ry, wall, roof, windows] of [
    [-2.6, -15.5, 5.0, 4, 4.05, 0.22, '#c9b8a6', 'tile', [[-1.3, 3.2], [0.9, 3.2]]], [3.4, -17, 4.4, 4, 4.15, -0.2, '#b3a48f', 'tile', [[-1.2, 3.4], [1.1, 3.4]]], [-9.4, -20, 5.2, 4, 4.5, 0.4, '#b7a58f', 'tile', [[0.9, 3.5]]], [8.9, -21, 5.6, 4, 4.4, -0.3, '#c2ab98', 'tile', [[-1.4, 3.4], [0.6, 3.4]]], [0.4, -25, 6, 4, 5.1, 0.08, '#a8a29d', 'tile', [[1.6, 4.0]]], [-5.6, -27, 5, 4, 5.3, 0.1, '#b3a08d', 'flat', [[-1, 4.2]]], [14.2, -26, 6, 4, 5.1, -0.4, '#a99784', 'flat', [[-1.2, 4.1]]],
  ]) {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, GROUND, z), P = (a, b, e) => V(a, b, e).applyMatrix4(m), X = w / 2, Z = d / 2;
    quad([P(-X, 0, Z), P(X, 0, Z), P(X, h, Z), P(-X, h, Z)], wall); quad([P(X, 0, Z), P(X, 0, -Z), P(X, h, -Z), P(X, h, Z)], wall); quad([P(-X, 0, -Z), P(-X, 0, Z), P(-X, h, Z), P(-X, h, -Z)], wall);
    if (roof === 'tile') { const o = 0.4, r = 1.35; tiles(roofs, P, X + o, [h - 0.16, Z + o], [h + r, 0], z > -16 ? { across: 0.3, rows: 9, steps: 3 } : { across: 0.42, rows: 7, steps: 3 }); quad([P(X, h, Z), P(X, h, -Z), P(X, h + r, 0), P(X, h + r, 0)], wall); quad([P(-X, h, -Z), P(-X, h, Z), P(-X, h + r, 0), P(-X, h + r, 0)], wall); } else quad([P(-X - 0.1, h - 0.1, Z + 0.1), P(X + 0.1, h - 0.1, Z + 0.1), P(X + 0.1, h + 0.5, Z + 0.1), P(-X - 0.1, h + 0.5, Z + 0.1)], wall);
    for (const [a, b] of windows) lit.push({ at: P(a, b, Z + 0.03), ry });
  }
  g.add(sheetOf(at, uv, paint, index, stuff));
  const clay = new THREE.BufferGeometry(); for (const [k, n] of [['at', 3], ['paint', 3]]) clay.setAttribute(k === 'at' ? 'position' : 'color', new THREE.Float32BufferAttribute(roofs[k], n)); clay.setIndex(roofs.index); clay.computeVertexNormals();
  g.add(quiet(new THREE.Mesh(clay, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))));
  // A window: warm light, brighter where the lamp is, behind two shutters' edges and four bars.
  const pane = picture(96, (x, y) => { const X = Math.abs(x) / 0.72, Yy = Math.abs(y) / 0.9, inside = X < 1 && Yy < 1, frame = X > 0.86 || Yy > 0.9 || Math.abs(x) < 0.045 || Math.abs(y - 0.25) < 0.04, bar = Math.abs(((x * 5.5 + 50) % 1) - 0.5) > 0.44, lamp = Math.exp(-((x - 0.2) ** 2 + (y + 0.1) ** 2) * 2.2), k = 0.5 + 0.5 * lamp; return inside ? (frame ? [0.2, 0.1, 0.06, 1] : bar ? [0.55 * k, 0.28 * k, 0.1 * k, 1] : [k, 0.72 * k, 0.32 * k + 0.12 * lamp, 1]) : [0.1, 0.06, 0.05, 0]; });
  const panes = quiet(new THREE.InstancedMesh(new THREE.PlaneGeometry(1.0, 1.05), new THREE.MeshBasicMaterial({ map: pane, transparent: true, fog: false, toneMapped: false }), lit.length)), m = new THREE.Matrix4();
  lit.forEach(({ at: p, ry }, i) => panes.setMatrixAt(i, m.makeRotationY(ry).setPosition(p.x, p.y, p.z))); panes.frustumCulled = false; panes.renderOrder = 1; g.add(panes);
  g.userData.lit = lit.map((l) => l.at); return g;
}

/** A lantern to carry: a brass foot that holds the oil, four wires, a glass, a hood with a ring. */
function lantern() {
  const b = '#c89a48', parts = [
    ...as('steel', { geometry: turned([[0.001, 0.075], [0.03, 0.074], [0.062, 0.062], [0.075, 0.04], [0.074, 0.018], [0.082, 0.008], [0.082, 0], [0.001, 0]], { across: 18, rows: 12 }), color: b, shade: [0.7, 1] }, { geometry: turned([[0.012, 0.325], [0.02, 0.322], [0.03, 0.3], [0.034, 0.285], [0.06, 0.268], [0.066, 0.255], [0.05, 0.25], [0.001, 0.25]], { across: 18, rows: 12 }), color: b }, { geometry: turned([[0.04, 0.09], [0.046, 0.085], [0.04, 0.074], [0.03, 0.07]], { across: 18, rows: 6 }), color: b }),
    ...as('steel', ...[-1, 1].map((s) => rod([s * 0.07, 0.03, 0], [s * 0.076, 0.27, 0], 0.0055, b, 7)), { geometry: new THREE.TorusGeometry(0.076, 0.004, 6, 26, Math.PI), matrix: place(0, 0.27, 0), color: b }, { geometry: new THREE.TorusGeometry(0.046, 0.003, 5, 18), matrix: place(0, 0.17, 0, { rx: Math.PI / 2 }), color: b }),
  ];
  const g = new THREE.Group(), glass = quiet(new THREE.Mesh(turned([[0.032, 0.252], [0.036, 0.235], [0.05, 0.19], [0.054, 0.16], [0.048, 0.12], [0.038, 0.09]], { across: 20, rows: 10 }), new THREE.ShaderMaterial({
    uniforms: { lamp: { value: 1 } }, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.FrontSide,
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vE;\nvoid main() { vP = position; vec4 m = modelViewMatrix * vec4(position, 1.0); vE = -m.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec3 vE; uniform float lamp;
void main() { float f = abs(dot(normalize(vN), normalize(vE))), y = (vP.y - 0.135) / 0.05, wide = 0.42 * (1.0 - 0.55 * clamp(y, 0.0, 1.0)), side = sqrt(max(0.0, 1.0 - f * f));
  float up = clamp((vP.y - 0.11) / 0.09, 0.0, 1.0), slim = 0.34 * sin(3.14159 * pow(up, 0.62)) + 0.001, flame = (1.0 - smoothstep(slim * 0.55, slim, side)) * step(0.001, up) * step(up, 0.999), warm = 0.16 + 0.5 * f * f * exp(-abs(y) * 0.6);
  vec3 c = mix(vec3(1.0, 0.46, 0.1) * warm * 1.5, mix(vec3(1.0, 0.62, 0.16), vec3(1.0, 0.95, 0.72), 1.0 - smoothstep(0.0, slim * 0.6, side)), flame) * lamp; float glass = pow(1.0 - f, 3.0);
  gl_FragColor = vec4(c + vec3(0.5, 0.42, 0.34) * glass * 0.25, clamp(max(flame, warm) * lamp + glass * 0.5, 0.0, 1.0));
  #include <colorspace_fragment>
}`,
  })));
  glass.renderOrder = 3; g.add(made(parts), glass); g.userData.glass = glass; return g;
}

/** A water pot of fired clay: a pale worn rim, a belly dark with damp, fine rings from the wheel. `worn` is the sheet of the lime. */
function waterPot(worn) {
  const g = turned([[0.07, 0.37], [0.082, 0.405], [0.104, 0.43], [0.118, 0.44], [0.128, 0.434], [0.122, 0.42], [0.096, 0.4], [0.09, 0.385], [0.108, 0.366], [0.17, 0.332], [0.222, 0.27], [0.244, 0.2], [0.232, 0.13], [0.185, 0.06], [0.11, 0.012], [0.001, 0]], { across: 32, rows: 30 });
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, envMapIntensity: 0.4, side: THREE.DoubleSide, shadowSide: THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.worn = { value: worn }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPot = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPot; uniform sampler2D worn;').replace('#include <map_fragment>', `float y = vPot.y / 0.44, a = atan(vPot.x, vPot.z); vec4 one = texture2D(worn, vPot.xy * 1.7 + vPot.z), two = texture2D(worn, vec2(vPot.z - vPot.x, vPot.y) * 3.1 + 0.3);
  float ring = sin(vPot.y * 520.0 + 2.0 * two.b) * 0.5 + sin(vPot.y * 231.0 + 1.0) * 0.5;
  vec3 clay = mix(vec3(0.3, 0.135, 0.08), vec3(0.5, 0.27, 0.17), smoothstep(0.25, 0.8, one.b * 0.6 + two.b * 0.4)); float damp = smoothstep(0.62, 0.42, y + 0.22 * (one.b - 0.5) + 0.05 * sin(a * 3.0));
  clay = mix(clay, clay * vec3(0.52, 0.46, 0.46), damp); clay = mix(clay, vec3(0.62, 0.42, 0.31), smoothstep(0.93, 0.99, y + 0.03 * (two.b - 0.5)) * 0.85); clay = mix(clay, vec3(0.6, 0.5, 0.42), 0.35 * smoothstep(0.7, 0.9, two.b) * (1.0 - damp)); clay *= mix(0.45, 1.0, smoothstep(0.0, 0.16, y)); diffuseColor.rgb *= clay * (1.0 + 0.05 * ring) * (1.0 - 0.3 * two.a);`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz) * 0.07 * cos(vPot.y * 520.0 + 2.0 * two.b) + vec3((one.rg - 0.5) * 0.35, 0.0));');
  };
  m.customProgramCacheKey = () => 'chhatraat-pot'; const mesh = new THREE.Mesh(g, m); mesh.userData.castShadow = true; mesh.userData.receiveShadow = true; return mesh;
}
/** A charpai for the night: turned legs, rails, a mattress and a pillow at its -x end. Its woven bands are hidden, so it has none. */
function cot(pillow) {
  const { long: L, wide: W, top: T } = BED, parts = [], leg = [[0.03, T + 0.06], [0.042, T + 0.05], [0.042, T - 0.05], [0.028, T - 0.08], [0.036, T * 0.45], [0.022, T * 0.3], [0.034, 0.03], [0.026, 0]];
  for (const x of [-1, 1]) for (const z of [-1, 1]) parts.push(...as('wood', { geometry: turned(leg, { across: 9, rows: 11 }), matrix: place((x * L) / 2, 0, (z * W) / 2), color: '#84492b', shade: [0.7, 1.02] }));
  for (const z of [-1, 1]) parts.push(...as('wood', rod([-L / 2, T - 0.03, (z * W) / 2], [L / 2, T - 0.03, (z * W) / 2], 0.026, '#925430', 7))); for (const x of [-1, 1]) parts.push(...as('wood', rod([(x * L) / 2, T - 0.03, -W / 2], [(x * L) / 2, T - 0.03, W / 2], 0.026, '#925430', 7)));
  parts.push(...as('cloth', { geometry: softBox(L - 0.1, 0.07, W - 0.06, 0.03), matrix: place(0, T + 0.02, 0), color: '#efe6d6', shade: [0.8, 1.03] }, { geometry: softBox(0.34, 0.1, W - 0.16, 0.05, 3), matrix: place(-L / 2 + 0.23, T + 0.085, 0, { rz: 0.07 }), color: pillow, shade: [0.8, 1.05] }));
  return dull(made(parts, { casts: false }));
}
/** Only the shadow of a bed: a few boxes that are never seen, so that the moon's light need not count every turn of its legs. */
function bedShade() {
  const g = new THREE.Group(), stuff = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); for (const [w, h, d, x, y, z] of [[BED.long + 0.04, 0.12, BED.wide + 0.04, 0, BED.top, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stuff); m.position.set(x, y, z); m.userData.castShadow = true; m.userData.receiveShadow = false; g.add(m); } return g;
}
/** The flame of a lamp: slim above, round below, as numbers. */
const flamePicture = () => picture(96, (x, y) => { const up = clamp01((y + 0.92) / 1.84), w = 0.62 * Math.sin(Math.PI * up ** 0.5) ** 0.9 * (1 - 0.35 * up) + 0.001; return [1, 1, 1, up <= 0 || up >= 1 ? 0 : 1 - smooth((Math.abs(x) / w - 0.35) / 0.65)]; });
/** The trees by night: the moon draws their tops and the side it stands on, cool and pale; the star warms what faces it; within it is dark. */
function nightLeaves(m, u, leaf) {
  const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    was(s, r); s.uniforms.lamp = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 lamp;').replace('#include <opaque_fragment>', `{ vec3 N = normalize(vNormal), moon = normalize((viewMatrix * vec4(-0.62, 0.72, 0.3, 0.0)).xyz), to = normalize((viewMatrix * vec4(lamp.xyz, 1.0)).xyz + vViewPosition);
  float l = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)), high = smoothstep(-0.15, 0.95, dot(N, moon)), warm = smoothstep(0.1, 1.0, dot(N, to)); l = min(pow(l, 1.15) * 1.5, 0.2);
  outgoingLight = l * (mix(vec3(0.025, 0.085, 0.085), vec3(0.24, 0.58, 0.6), high * high) + vec3(0.62, 0.5, 0.12) * warm * warm * lamp.w)${leaf ? ' + diffuseColor.rgb * vec3(0.06, 0.14, 0.1)' : ' * 0.8'}; }
#include <opaque_fragment>`);
  }; const key = m.customProgramCacheKey(); m.customProgramCacheKey = () => `chhatraat-night-${key}`;
}

/** A brass bowl, and the water in it that mirrors the star. */
function bowl() {
  const g = new THREE.Group(), R = 0.2, line = [[0.085, 0], [0.1, 0.004], [0.1, 0.016], [0.088, 0.024], [0.13, 0.04], [0.175, 0.075], [R, 0.12], [R + 0.012, 0.135], [R + 0.01, 0.14], [R - 0.004, 0.136], [R - 0.014, 0.118], [0.15, 0.06], [0.001, 0.03]];
  g.add(made(as('steel', { geometry: turned(line.slice().reverse(), { across: 30, rows: 14 }), color: '#d2a24e', shade: [0.62, 1] })));
  const uniforms = { star: { value: new THREE.Vector4(0, 0, 0, 0) }, flare: { value: 0 }, clock: { value: 0 }, ring: { value: 9 } };
  const water = quiet(new THREE.Mesh(new THREE.CircleGeometry(R - 0.012, 32).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms, fog: false, toneMapped: false,
    vertexShader: 'varying vec2 vAt; varying vec3 vP;\nvoid main() { vAt = position.xz; vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `precision highp float; varying vec2 vAt; varying vec3 vP; uniform vec4 star; uniform float flare; uniform float clock; uniform float ring;
float star5(vec2 p, float r, float rf) { const vec2 k1 = vec2(0.809016994375, -0.587785252292), k2 = vec2(-k1.x, k1.y); p.x = abs(p.x); p -= 2.0 * max(dot(k1, p), 0.0) * k1; p -= 2.0 * max(dot(k2, p), 0.0) * k2; p.x = abs(p.x); p.y -= r; vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0); float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r); return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y); }
void main() {
  float r = length(vAt) / ${(R - 0.012).toFixed(3)}, wave = 0.0; vec2 lean = vec2(0.0);
  // Three slow rings from the middle, and a small trembling.
  float s = sin(length(vAt) * 80.0 - clock * 2.4); lean += normalize(vAt + 1e-5) * s * 0.004 * smoothstep(0.0, 0.3, r) * (1.0 - r); lean += 0.0022 * vec2(sin(vAt.y * 60.0 + clock * 1.7), cos(vAt.x * 52.0 + clock * 1.3));
  // A "twinkle" touches the water: one ring goes out from the star in it and is gone.
  { vec2 to = vAt - star.xy; float far = length(to), wave = far - 0.03 - ring * 0.15, much = exp(-wave * wave * 2600.0) * exp(-ring * 1.7) * step(0.0, ring); lean += normalize(to + 1e-5) * much * 0.012 * cos(wave * 90.0); }
  vec3 e = normalize(vP - cameraPosition), n = normalize(vec3(lean.x, 1.0, lean.y)), b = reflect(e, n);
  float up = clamp(b.y, 0.0, 1.0); vec3 c = mix(vec3(0.09, 0.115, 0.32), vec3(0.03, 0.045, 0.2), up);
  // The star as the water sees it: a small one, that comes and goes sideways with the great one.
  vec2 q = vec2(vAt.x - star.x + lean.x * 1.6, -(vAt.y - star.y) * 0.62 + lean.y * 1.6) / star.z; q = mat2(cos(star.w), -sin(star.w), sin(star.w), cos(star.w)) * q;
  float d = star5(q, 1.0, 0.5) - 0.12, body = smoothstep(0.08, -0.08, d), halo = exp(-max(d, 0.0) * 2.6);
  c += vec3(1.0, 0.62, 0.2) * halo * (0.34 + 0.4 * flare); c = mix(c, mix(vec3(1.0, 0.66, 0.2), vec3(1.0, 0.9, 0.62), smoothstep(-0.05, -0.5, d)), body * 0.95);
  c = mix(c, vec3(0.32, 0.2, 0.08) * (1.0 + flare), smoothstep(0.86, 1.0, r) * 0.75);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  })));
  water.position.y = 0.116; water.renderOrder = 1; g.add(water); g.userData.uniforms = uniforms; return g;
}

/** The two quilts: the outside, the lining, the print. */
const QUILTS = [['#a5313f', '#e0b45c', 'flowers'], ['#2c5a8c', '#e8d3a0', 'dots']];
/** A quilt, folded at the foot of the bed: one thick cloth laid to and fro, so that its folds are seen at the front, block-printed. */
function foldedQuilt([top, under, print]) {
  const D = BED.wide - 0.12, W = 0.46, H = 0.05, line = [], LAYERS = 3;
  // The line of the cloth seen from its side, to and fro, with round turns.
  const inner = [];
  for (let l = 0; l < LAYERS; l += 1) { const out = l % 2 === 0, y = l * H + H / 2; for (let i = 0; i <= 6; i += 1) { const k = i / 6; inner.push([(out ? k - 0.5 : 0.5 - k) * (W - H), y + 0.004 * Math.sin(k * 9 + l * 2)]); } if (l < LAYERS - 1) for (let i = 1; i < 6; i += 1) { const a = -Math.PI / 2 + (i / 6) * Math.PI; inner.push([(out ? 1 : -1) * ((W - H) / 2 + Math.cos(a) * H / 2), y + H / 2 + Math.sin(a) * H / 2]); } }
  const lean = inner.map((p, i) => { const a = inner[Math.max(0, i - 1)], b = inner[Math.min(inner.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  let long = 0; const far = inner.map((p, i) => (long += i ? Math.hypot(p[0] - inner[i - 1][0], p[1] - inner[i - 1][1]) : 0));
  const COLS = 16, rows = inner.length - 1, sheet = (side) => net(rows, COLS, (i, j) => { const v = (j / COLS) * 2 - 1, end = 1 - Math.abs(v) ** 14, puff = H * 0.47 * (0.94 + 0.06 * Math.sin(far[i] * 42) * Math.sin(v * 22)) * Math.sqrt(Math.max(0, end)), w = v * D / 2 + 0.006 * Math.sin(far[i] * 9); return [inner[i][0] + side * lean[i][0] * puff + 0.007 * Math.sin(v * 5 + far[i] * 3), inner[i][1] + side * lean[i][1] * puff + 0.003 * Math.sin(v * 9), w]; }, { spread: [D, long], uv: (i, j) => [j / COLS, far[i] / long] });
  // The free ends are closed by a small round.
  const cap = (i, s) => net(5, COLS, (a, j) => { const t = (a / 5) * Math.PI - Math.PI / 2, v = (j / COLS) * 2 - 1, puff = H * 0.47 * Math.sqrt(Math.max(0, 1 - Math.abs(v) ** 14)); return [inner[i][0] + s * Math.cos(t) * puff + 0.007 * Math.sin(v * 5), inner[i][1] + Math.sin(t) * puff, v * D / 2]; }, { spread: [D, 0.08] });
  const how = { color: top, kind: 'cloth', shade: [0.55, 1.06], print: { of: print, w: 0.17, h: 0.17 } }, pipe = { color: under, kind: 'cloth', shade: [0.8, 1.05] };
  return dull(made([{ geometry: sheet(1), ...how }, { geometry: sheet(-1), ...how, color: under, print: null }, { geometry: cap(0, -1), ...pipe }, { geometry: cap(rows, inner[rows][0] > 0 ? 1 : -1), ...pipe }], { casts: false }));
}

/** Her quilt when it covers her: from the feet (x = 0) to the shoulder (x = -SHEET); it follows feet, knees, hip and shoulder, lies down before and behind her, and falls over the edge of the bed in folds that only swing outward. Its hem is turned back. */
export const SHEET = 0.97;
function cover([top, under, print]) {
  const L = SHEET, bumps = [[0.08, 0.17], [0.3, 0.17], [0.5, 0.26], [0.66, 0.35], [0.84, 0.41], [0.95, 0.4], [1, 0.37]];
  const high = (u) => { let i = 0; while (i < bumps.length - 2 && bumps[i + 1][0] < u) i += 1; return mix(bumps[i][1], bumps[i + 1][1], smooth((u - bumps[i][0]) / (bumps[i + 1][0] - bumps[i][0]))); };
  const at = (u, v, off = 0) => {
    const h = high(u) * smooth(u / 0.07 + 0.25), body = 0.03 + 0.03 * Math.sin(u * 5), wide = mix(0.13, 0.2, smooth((h - 0.15) / 0.2)), z0 = -0.36 + v * 0.86, z = Math.min(z0, 0.388 + 0.018 * (1 + Math.sin(u * 23)) * smooth((z0 - 0.37) / 0.1)), down = Math.max(0, z0 - 0.35);
    const over = Math.exp(-((Math.abs(z - body) / wide) ** 3)), pull = 0.012 * Math.sin((u * 1.4 + z * 0.9) * 21) * smooth((over - 0.02) / 0.2) * (1.1 - over) + 0.007 * Math.sin(u * 34 - z * 30) * (1 - over), swing = 0.012 * (1 + Math.sin(u * 31 + 1)) * smooth(down / 0.1), falls = smooth(down / 0.06);
    return [-u * L, 0.016 + h * over + pull * 1.6 - down * (0.92 + 0.12 * Math.sin(u * 9)) + off * mix(1, -0.25, falls), z + swing + off * mix(0.4, 1, falls)];
  };
  const main = net(28, 24, (i, j) => at(i / 28, j / 24), { spread: [0.8, 0.97] }), hem = net(4, 24, (i, j) => { const k = i / 4; return at(1 - 0.115 * k, j / 24, 0.012 + 0.014 * Math.sin(Math.PI * k)); }, { spread: [0.8, 0.1] });
  return dull(made([{ geometry: main, color: top, kind: 'cloth', shade: [0.55, 1.06], print: { of: print, w: 0.17, h: 0.17 } }, { geometry: hem, color: under, kind: 'cloth', shade: [0.7, 1.02] }]));
}

export class Roof {
  constructor(el, root, set) {
    this.el = el; this.set = set; this.lime = limeStuff();
    const far = this.far = new THREE.Group(); set.add(far);
    set.add(floor(this.lime), parapet(this.lime));
    this.trees = grove({ near: [[-7.9, -9.6, 0.94, 0.68], [8.3, -10.2, 0.98, -0.72]], far: [[-14, -17, 1.0, 0.5], [-5.6, -21.5, 0.82, 1.4], [6.4, -23, 0.86, 2.6], [-12, -26, 1.05, 2.1], [12.6, -17.5, 0.98, 0.9], [18.5, -22, 1.1, 1.2], [-20, -22, 1.1, 0.4], [1.2, -31, 1.0, 1.7], [10.5, -30, 1.0, 0.9]] });
    this.trees.root.position.y = GROUND; this.glow = { value: new THREE.Vector4(0, 1.6, -2.6, 0.5) }; for (const m of new Set(this.trees.root.children.map((o) => o.material))) nightLeaves(m, this.glow, m.userData.leafFinished === true);
    this.hills = hills(); this.hills.mesh.position.y = GROUND - 0.4; this.hills.mesh.scale.set(1, 0.82, 1);
    const h = this.hills.uniforms; h.light.value.set('#6478c8').multiplyScalar(0.5); h.shade.value.set('#2f3f86').multiplyScalar(1.05); h.air.value.set('#3a4a96'); h.thick.value = 0.62;
    this.walls = new THREE.MeshStandardMaterial({ vertexColors: true, map: groundMap('plaster_color.jpg', 1, THREE.SRGBColorSpace), normalMap: groundMap('plaster_normal.jpg', 1), roughness: 1, color: '#8a90a8', envMapIntensity: 0 });
    this.village = village(this.walls);
    far.add(this.hills.mesh, this.trees.root, this.village);
    this.mist = sprites(24, picture(128, (x, y) => { const r = Math.hypot(x, y); return [1, 1, 1, (1 - smooth(r / 0.98)) ** 1.4]; }), { order: 0 });
    this.warm = sprites(16, softDot(), { order: 2, glow: 1 }); far.add(this.mist.mesh); this.pool = sprites(2, softDot(128), { flat: true, order: 1, glow: 1 }); set.add(this.pool.mesh);
    // Two beds, head by head: his is turned round. The quilts lie folded at their feet.
    this.beds = BEDS.map(([x, z], i) => { const g = new THREE.Group(); g.position.set(x, F, z); g.rotation.y = i ? 0 : Math.PI; g.add(cot(i ? '#e9b25f' : '#8fc4d8'), bedShade()); set.add(g); return g; });
    this.quilts = QUILTS.map((q) => { const m = foldedQuilt(q); set.add(m); return m; }); this.covers = QUILTS.map((q, i) => { const m = cover(q); m.position.set(BEDS[i][0] + (i ? 0.62 : -0.62), F + BED.top + 0.055, BEDS[i][1]); m.visible = false; set.add(m); return m; });
    this.lamp = lantern(); this.lamp.position.set(LAMP_AT[0], F, LAMP_AT[1]); this.lamp.scale.setScalar(1.25);
    this.bowl = bowl(); this.bowl.position.set(BOWL_AT[0], F, BOWL_AT[1]);
    this.pot = waterPot(this.lime.userData.worn); this.pot.position.set(1.72, F, -3.35); this.flame = sprites(4, flamePicture(), { order: 4, glow: 0.7 }); set.add(this.pot, this.flame.mesh, this.lamp, this.bowl, this.warm.mesh);
    this.models = []; this.gone = false;
    this.fetch('realpottedplant', [[-2.95, -3.42, 0.92, 0.3], [2.62, -3.3, 0.8, 2.2]]); this.fetch('realsnakeplant', [[3.45, -3.1, 0.75, 0.5]]);
    this.under = sprites(60, softShadow(), { flat: true, order: 1 }); set.add(this.under.mesh);
  }

  /** A model of a real thing, standing in one or more places [x, z, height, turn]. */
  fetch(id, places, tint = null) {
    const loader = new THREE.GLTFLoader(), draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
    loader.load(`assets/models/${id}.glb`, ({ scene }) => {
      if (this.gone) return; this.models.push(scene);
      const box = new THREE.Box3().setFromObject(scene), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
      scene.traverse((o) => { if (o.isMesh) { o.userData.castShadow = true; o.userData.receiveShadow = true; o.castShadow = true; o.receiveShadow = true; for (const m of [o.material].flat()) { m.envMapIntensity = 0.6; if (tint) m.color.setRGB(...tint); if (m.metalness !== undefined && !m.metalnessMap) m.metalness = Math.min(m.metalness, 0.1); m.roughness = Math.max(m.roughness ?? 1, 0.7); } } });
      for (const [x, z, tall, turn] of places) { const g = new THREE.Group(), one = scene.clone(); one.position.set(-mid.x, -box.min.y, -mid.z); g.add(one); g.position.set(x, F, z); g.rotation.y = turn; g.scale.setScalar(tall / size.y); this.set.add(g); }
    }, undefined, (e) => console.error('[chhatraat] could not load', id, e));
  }

  /** How far child `i` has drawn the quilt up, 0 (folded at the feet) to 1; `lift`: the feet slide in under the folds. */
  draw(i, k, lift, clock) {
    const m = i ? 1 : -1, c = this.covers[i], q = this.quilts[i], [x, z] = BEDS[i], left = 1 - smooth(k * 1.5); c.visible = k > 0.06; c.scale.set(m * Math.max(0.02, k), mix(0.6, 1.07, smooth(k * 2.2)) + 0.012 * Math.sin(clock * 2 + i), 1);
    q.visible = left > 0.03; q.scale.set(m * mix(0.75, 1, left), Math.max(0.03, left), mix(0.96, 1, left)); q.position.set(x + m * (0.46 - 0.62 * k), F + BED.top + 0.052 + 0.15 * lift + 0.16 * k, z);
  }
  /** `star`: { x, y, z, size, turn, flare, ring (seconds since a twinkle), eye }, for the mirror of the bowl and the leaves; `lamp` how bright the lantern is. */
  show(clock, star, lamp = 1) {
    this.trees.u.beat.value = clock; this.trees.u.wind.value = 0.16;
    this.mist.begin(); for (let i = 0; i < 12; i += 1) { const z = -9 - 15 * some(i, 1), x = ((some(i, 2) * 40 + clock * 0.07 * (0.5 + some(i, 3))) % 40) - 20; this.mist.add(x, GROUND + 1.9 + 0.9 * some(i, 4), z, 15 + 9 * some(i, 5), 2.6 + 1.3 * some(i, 6), '#6f82cc', 0.17); }
    // And a little where the houses stand among the trees.
    for (let i = 0; i < 9; i += 1) this.mist.add(-13 + 3.3 * i + 0.5 * Math.sin(clock * 0.05 + i * 2), 0.42 + 0.35 * some(i, 7), -13.2 - 5 * some(i, 8), 7 + 3 * some(i, 9), 1.5 + 0.7 * some(i, 10), '#8d9ede', 0.24); this.mist.end();
    const flick = lamp * (0.94 + 0.04 * Math.sin(clock * 7.1) + 0.03 * Math.sin(clock * 11.7)); this.lamp.userData.glass.material.uniforms.lamp.value = flick;
    this.warm.begin(); const [lx, lz] = LAMP_AT; this.warm.add(lx, F + 0.2, lz - 0.1, 1.1, 1.1, '#ff9436', 0.26 * flick); this.warm.add(lx + 0.05, F + 0.2, lz + 0.08, 0.28, 0.32, '#ffb050', 0.35 * flick); const tip = 0.004 * Math.sin(clock * 6.3), tall = 1 + 0.07 * Math.sin(clock * 9.1);
    this.flame.begin(); this.flame.add(lx + 0.055 + tip, F + 0.208, lz + 0.072, 0.072 * Math.sqrt(lamp), 0.125 * tall * lamp, '#ff9a22', flick); this.flame.add(lx + 0.056 + tip * 0.6, F + 0.198, lz + 0.074, 0.042 * Math.sqrt(lamp), 0.085 * tall * lamp, '#fff0b8', flick); this.flame.end();
    this.pool.begin(); this.pool.add(lx, F + 0.012, lz, 2.6, 2.3, '#ff8a2c', 0.26 * flick); this.pool.add(lx, F + 0.014, lz, 1.1, 1.0, '#ff9c40', 0.16 * flick); this.pool.end();
    this.village.userData.lit.forEach((p) => this.warm.add(p.x, p.y, p.z + 0.2, 3.0, 2.8, '#ff9440', 0.2)); this.warm.end();
    // Where the star is seen in the water: the look that comes up from there meets it. A star that climbs comes nearer in the bowl, as in every pool.
    const w = this.bowl.userData.uniforms, R = 0.05, [bx, bz] = BOWL_AT, high = Math.max(0.2, star.y - F - 0.116), k = high / (high + star.eye[1]), px = star.x + (star.eye[0] - star.x) * k - bx, pz = star.z + (star.eye[2] - star.z) * k - bz, l = Math.hypot(px * 0.12, pz * 0.2) || 1, m = Math.min(1, R / l);
    w.clock.value = clock; w.flare.value = star.flare; w.ring.value = star.ring; w.star.value.set(px * 0.12 * m, pz * 0.2 * m, 0.066 * clamp(star.size / 0.68, 0.45, 1.1) * (star.seen ?? 1), star.turn); this.glow.value.set(star.x, star.y, star.z, 0.55 + 0.6 * star.flare);
  }

  remove() {
    this.gone = true; for (const many of [this.mist, this.warm, this.under, this.pool, this.flame]) { many.mesh.removeFromParent(); many.dispose(); }
    this.lime.userData.worn.dispose(); dullStuff?.dispose(); dullStuff = null; for (const k of ['map', 'woods']) this.hills.uniforms[k].value.dispose(); forgetNoise();
  }
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export { BED, flamePicture, lantern, waterPot };
