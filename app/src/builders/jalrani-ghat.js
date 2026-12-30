/**
 * Earth and stone of the pond (jalrani.js): the floor with its sand and the banks
 * with their grass (one piece of land that runs from under the water up into the
 * trees), the old steps, round stones on the floor, and the white pavilion on
 * the far bank.
 */
import { groundMap } from '../scene/ground-material.js';
import { shadowOf } from './bhedbaada-light.js';
import { forgetRock, masonry, rockStuff, stone } from './panghat-land.js';
import { cloudNoise } from './manghar-sky.js';
import { FRONT, GHAT, LEVEL, TAU, U, V, bed, clamp01, mix, quiet, smooth, some, wetted } from './jalrani-stuff.js';

/** Haze lies before what is far off (over the water; under it the water does that itself). */
export function hazed(m, key, much = 1) {
  const own = m.onBeforeCompile, name = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => { own?.call(m, s, r); s.uniforms.air = U.air; s.uniforms.sunHue ??= U.sunHue;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFar;').replace('#include <project_vertex>', '#include <project_vertex>\n  vFar = length(mvPosition.xyz);').replace('/*far*/', 'vFar = length(mvPosition.xyz);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFar; uniform vec3 air;').replace('#include <opaque_fragment>', `#include <opaque_fragment>\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, air * 0.86, clamp(1.0 - exp(-max(0.0, vFar - 6.0) * ${(0.034 * much).toFixed(4)}), 0.0, 0.8));`); };
  m.customProgramCacheKey = () => `${name ? name() : ''}-haze-${key}`; return m;
}

/* ----------------------------------------------------------------- the land -- */

const line = (from, to, near0, near1, fine, coarse) => { const l = []; for (let v = near0; v <= near1 + 1e-6; v += fine) l.push(v); let s = fine; for (let v = near1; v < to;) { s *= coarse; v += s; l.push(Math.min(v, to)); } s = fine; for (let v = near0; v > from;) { s *= coarse; v -= s; l.unshift(Math.max(v, from)); } return l; };
function land() {
  const xs = line(-22, 22, -3.4, 1.2, 0.31, 1.34), zs = line(-26, 3, -3.9, -1.0, 0.24, 1.3), at = [], uv = [], index = [], n = xs.length;
  for (const z of zs) for (const x of xs) { at.push(x, bed(x, z), z); uv.push(x, z); }
  for (let j = 0; j < zs.length - 1; j += 1) for (let i = 0; i < n - 1; i += 1) { const a = j * n + i, b = a + n; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial({ map: groundMap('sand_color.jpg', 1, THREE.SRGBColorSpace) });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { green: { value: groundMap('grass_color.jpg', 1, THREE.SRGBColorSpace) }, soil: { value: groundMap('earth_color.jpg', 1, THREE.SRGBColorSpace) }, spots: { value: cloudNoise() } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLand;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLand; uniform sampler2D green; uniform sampler2D soil; uniform sampler2D spots;').replace('#include <map_fragment>', `
  vec4 w = texture2D(spots, vLand.xz * 0.11), w2 = texture2D(spots, vLand.xz * 0.53); vec3 sand = texture2D(map, vMapUv * 0.85).rgb, fine = texture2D(map, vMapUv * 2.9 + 0.3).rgb, turf = texture2D(green, vMapUv * 0.55).rgb, mud = texture2D(soil, vMapUv * 0.7).rgb;
  sand = mix(sand, fine, 0.45) * vec3(1.02, 0.96, 0.8); float ribs = sin((vLand.z + 0.13 * sin(vLand.x * 3.1) + 0.08 * w2.r) * 34.0 + vLand.x * 5.0); sand *= 0.9 + 0.1 * ribs * smoothstep(0.35, 0.65, w.r); sand = mix(sand, mud * vec3(0.72, 0.8, 0.52), 0.6 * smoothstep(0.5, 0.75, w2.r * 0.6 + w.g * 0.5));
  float high = vLand.y - ${LEVEL.toFixed(2)} + 0.12 * (w2.r - 0.5); vec3 c = mix(sand, mud * 0.62, smoothstep(-0.1, 0.0, high)); c = mix(c, turf * mix(vec3(0.62, 0.78, 0.3), vec3(1.0, 0.95, 0.45), w.r), smoothstep(0.03, 0.14, high)); diffuseColor.rgb *= c;`);
  };
  m.customProgramCacheKey = () => 'jalrani-land'; const mesh = quiet(new THREE.Mesh(g, hazed(wetted(m, 'land'), 'land')), true); mesh.frustumCulled = false; return mesh;
}

/* ---------------------------------------------------------------- the steps -- */

/** Worn blocks, step by step; the lower ones stand in the water and are green there. */
function steps() {
  const list = [], { x0, x1, steps: rows } = GHAT, put = (x, y, z, turn = 0, tip = 0) => { const c = Math.cos(turn), s = Math.sin(turn); return (v) => { const X = v.x, Y = v.y + X * tip, Z = v.z; v.set(x + X * c + Z * s, y + Y, z - X * s + Z * c); }; }; let n = 3;
  rows.forEach(([front, top], i) => {
    // Out of the water: one thick worn block beside the other, as high as the step, round at every edge.
    if (i > 2) { const next = rows[i + 1]?.[0] ?? GHAT.back, low = rows[i - 1][1] - 0.04, h = top - low, deep = front - next + 0.16; let x = x0 - 0.05 + 0.09 * (i % 2); while (x < x1) { n += 1; const near = x < 2.9, w = near ? 0.5 + 0.34 * some(n, 1) : 0.9; list.push({ geometry: stone(w + 0.012, h, deep, n, { soft: 13, rough: 0.016, cuts: near ? [5, 3, 2] : [3, 2, 1], open: 'bd' }), put: put(x + w / 2, low + h / 2 + 0.01 * (some(n, 2) - 0.5), front - deep / 2 + 0.03 * (some(n, 3) - 0.5), 0.03 * (some(n, 4) - 0.5), 0.012 * (some(n, 5) - 0.5)), moss: 0.08 + 0.2 * some(n, 6), tone: n, joint: [x, w], ao: (v) => mix(0.6, 1, smooth((v.y - low - 0.03) / 0.07)) }); x += w; }
      list.push({ geometry: stone(x1 - x0 - 0.06, h - 0.02, 0.2, n + 50, { soft: 12, rough: 0.01, cuts: [6, 1, 1], open: 'bd' }), put: put((x0 + x1) / 2 + 0.05, low + h / 2 - 0.01, front - 0.16), moss: 0.62, tone: n, light: 0.55 }); return; }
    const next = rows[i + 1]?.[0] ?? GHAT.back, deep = front - next + 0.12, slab = 0.115, under = i ? rows[i - 1][1] - slab : top - 0.34, low = top < LEVEL ? 1 : 0; let x = x0 - 0.03 * (i % 2);
    while (x < x1) {
      n += 1; const near = x < 2.4, w = (near ? 0.46 + 0.36 * some(n, 1) : 1.1), high = top + 0.008 * (some(n, 2) - 0.5), moss = low ? 0.1 + 0.26 * some(n, 6) : 0.05 + 0.2 * some(n, 6), fine = !near ? [2, 1, 2] : i < 3 ? [5, 2, 3] : [4, 2, 1];
      // What is trodden is hollow in its middle and round at its front.
      const s = stone(w - 0.012, slab, deep, n, { soft: 13, rough: 0.012, cuts: fine, open: 'bd' }), turn = 0.018 * (some(n, 4) - 0.5); list.push({ geometry: s, put: put(x + w / 2, high - slab / 2, front - deep / 2 + 0.012 * (some(n, 3) - 0.5), turn, 0.01 * (some(n, 5) - 0.5)), moss, wet: low ? 0 : top < LEVEL + 0.1 ? 0.25 : 0, tone: n, ao: (v) => mix(0.72, 1, smooth((front - v.z) < 0.06 ? 1 : 1 - (v.z < next + 0.1 ? 1 : 0))) });
      x += w;
    }
    // Behind them nothing shows but stone.
    { const h = top - 0.03 - (under - 0.06); list.push({ geometry: stone(x1 - x0 - 0.1, h, 0.3, n + 50, { soft: 12, rough: 0.01, cuts: [6, 1, 1], open: 'bd' }), put: put((x0 + x1) / 2 + 0.05, under - 0.06 + h / 2, front - 0.35), moss: 0.2, tone: n, light: 0.6, ao: () => 0.7 }); }
    // The face under each slab stands a little back.
    x = x0 + 0.02; const h = top - slab - under; if (h > 0.03) while (x < x1) { n += 1; const near = x < 2.4, w = near ? 0.4 + 0.34 * some(n, 1) : 1.2; list.push({ geometry: stone(w - 0.014, h + 0.02, 0.24, n, { soft: 11, rough: 0.02, cuts: near ? [i < 3 ? 4 : 3, 2, 1] : [2, 1, 1], open: 'bd' }), put: put(x + w / 2, under + h / 2, front - 0.135), moss: low ? 0.36 : 0.2, wet: top < LEVEL + 0.1 ? 0.25 : 0, tone: n + 2, light: 0.86, ao: (v) => mix(0.55, 1, smooth((top - slab - v.y) / 0.09)) }); x += w; }
  });
  // The end of the flight, seen from the pond: rough courses, step by step.
  rows.forEach(([front, top], i) => { const next = rows[i + 1]?.[0] ?? GHAT.back; let y = top - 0.12; while (y > LEVEL - 0.92) { n += 1; const h = 0.17 + 0.05 * some(n, 1), d = front - next; list.push({ geometry: stone(0.2, h - 0.01, d - 0.012, n, { soft: 10, rough: 0.03, cuts: [1, 2, 2], open: 'd' }), put: put(x0 + 0.115 + 0.012 * some(n, 2), y - h / 2, front - 0.02 - d / 2), moss: y < LEVEL ? 0.4 : 0.2, wet: Math.abs(y - LEVEL) < 0.15 ? 0.5 : 0, tone: n, light: 0.9 }); y -= h; } });
  // An old round post at the corner of the seat, and stones on the floor.
  for (const [x, z, w, h, k] of [[-0.42, -1.72, 0.36, 0.2, 0.75], [-0.14, -1.5, 0.2, 0.12, 0.5], [-2.35, -2.0, 0.5, 0.3, 0.9], [-2.75, -1.62, 0.3, 0.17, 0.7], [-0.98, -1.76, 0.54, 0.38, 0.6], [-0.75, -2.5, 0.28, 0.16, 0.6], [0.62, -1.27, 0.17, 0.09, 0.4], [1.9, -1.27, 0.22, 0.11, 0.6], [2.6, -1.28, 0.3, 0.16, 0.8]]) { n += 1; list.push({ geometry: stone(w, h, w * 0.8, n, { soft: 2.5, rough: 0.13, cuts: [5, 3, 4] }), put: put(x, bed(x, z) + h * 0.32, z, n), moss: k * 0.6, tone: n }); }
  // On the bank: a few that nobody has ever moved.
  for (const [x, z, w, h] of [[-0.35, -4.1, 0.5, 0.34], [-4.4, -4.6, 0.8, 0.5], [-5.0, -5.3, 0.5, 0.3], [2.1, -8.6, 0.9, 0.5], [-1.2, -9.2, 0.7, 0.4]]) { n += 1; list.push({ geometry: stone(w, h, w * 0.8, n, { soft: 2.8, rough: 0.12, cuts: [4, 3, 3] }), put: put(x, Math.max(LEVEL - 0.02, bed(x, z)) + h * 0.24, z, n), moss: 0.6, wet: 0.2, tone: n }); }
  for (const l of list) l.count = l.geometry.getAttribute('position').count;
  const m = rockStuff(); m.color.set('#ffdfb4').multiplyScalar(1.5); m.shadowSide = THREE.FrontSide; const mesh = quiet(new THREE.Mesh(masonry(list), wetted(m, 'stone')), true); mesh.frustumCulled = false;
  // Moss sits in the joints and at the foot of a block; and what the water does not cover is as grey as what it does.
  { const g = mesh.geometry, p = g.getAttribute('position'), o = g.getAttribute('own'), c = g.getAttribute('color'); let at = 0; for (const { joint, count } of list) { for (let k = at; k < at + count; k += 1) { if (joint) { const side = Math.min(p.getX(k) - joint[0], joint[0] + joint[1] - p.getX(k)); o.setX(k, o.getX(k) + 0.42 * (1 - smooth(side / 0.07))); } if (p.getY(k) > LEVEL + 0.02) c.setXYZ(k, c.getX(k) * 0.74, c.getY(k) * 0.84, c.getZ(k) * 0.98); } at += count; } }
  return shadowOf(mesh, 0.15);
}

/** Small round stones strewn on the sand. */
function pebbles() {
  const g = new THREE.SphereGeometry(1, 6, 2, 0, TAU, 0, 1.75), many = 46, m = wetted(new THREE.MeshLambertMaterial(), 'pebble'), mesh = new THREE.InstancedMesh(g, m, many), o = new THREE.Object3D(), c = new THREE.Color(), tones = ['#b9a98d', '#8d8a80', '#d8c9aa', '#79746a', '#a98f72', '#c9c2b4'];
  for (let i = 0; i < many; i += 1) { const x = mix(-3.3, 3.2, some(i, 11)), z = mix(-1.26, -3.6, some(i, 12) ** 1.3), r = 0.012 + 0.03 * some(i, 13) ** 2; o.position.set(x, bed(x, z) + r * 0.25, z); o.rotation.set(0, some(i, 14) * 6, 0.3 * (some(i, 17) - 0.5)); o.scale.set(r * 1.3, r * 0.62, r); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.set(tones[i % 6]).multiplyScalar(0.7 + 0.3 * some(i, 15))); }
  mesh.frustumCulled = false; return quiet(mesh, true);
}

/** What lies on the sand close before the child: round stones, pond mussels and petals that fell from the lotus. (Nothing that lives in the sea.) */
function strewn() {
  const at = [], normal = [], color = [], c = new THREE.Color(), e = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
  /** One thing: its shape about its own foot, where it lies [x, z], how it is turned, and the colour of a spot of it. */
  const lay = (g, [x, z], turn, sunk, hue) => { const h = 0.02, slope = v.set(bed(x - h, z) - bed(x + h, z), 2 * h, bed(x, z - h) - bed(x, z + h)).normalize(); q.setFromUnitVectors(up, slope).multiply(new THREE.Quaternion().setFromAxisAngle(up, turn)); const p0 = g.getAttribute('position'), paint = []; for (let i = 0; i < p0.count; i += 1) { hue(p0.getX(i), p0.getY(i), p0.getZ(i), i); paint.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); g.applyMatrix4(e.compose(new THREE.Vector3(x, bed(x, z) - sunk, z), q, new THREE.Vector3(1, 1, 1))); const flat = g.index ? g.toNonIndexed() : g; at.push(...flat.getAttribute('position').array); normal.push(...flat.getAttribute('normal').array); color.push(...flat.getAttribute('color').array); };
  const tones = ['#b9a98d', '#93908a', '#d8c9aa', '#7f7a70', '#a98f72', '#c9c2b4'], stones = [[-0.98, -0.72, 0.07], [-0.86, -0.63, 0.04], [-1.12, -0.6, 0.045], [-0.5, -0.98, 0.036], [0.72, -0.6, 0.06], [0.84, -0.7, 0.034], [0.62, -0.5, 0.028], [1.25, -0.86, 0.085], [1.4, -0.75, 0.045], [0.2, -0.86, 0.03], [-1.55, -0.95, 0.08], [-1.7, -0.84, 0.042], [-0.3, -0.42, 0.032], [1.75, -1.0, 0.06]];
  stones.forEach(([x, z, r], i) => { const g = new THREE.SphereGeometry(r, r > 0.055 ? 9 : 7, r > 0.055 ? 4 : 3, 0, TAU, 0, 1.9), p = g.getAttribute('position'); for (let k = 0; k < p.count; k += 1) { const a = Math.atan2(p.getZ(k), p.getX(k)), w = 1 + 0.12 * Math.sin(a * 2 + i) + 0.07 * Math.sin(a * 3 + i * 2); p.setXYZ(k, p.getX(k) * 1.2 * w, p.getY(k) * 0.62, p.getZ(k) * w); } g.computeVertexNormals(); lay(g, [x, z], i * 1.7, -0.006, (px, py, pz, k) => c.set(tones[i % 6]).multiplyScalar((0.5 + 0.5 * smooth((py + r * 0.1) / (r * 0.4))) * (0.86 + 0.2 * some(k, i + 90)))); });
  // A mussel is a smooth bowl with a ring for each year; a petal the same, long, thin and pink. [x, z, how large, turn, how wide, how high, colours from its foot to its rim]
  const olive = ['#6d6540', '#8d8455', '#6a623e', '#a39a6c', '#7b7348'], pearl = ['#d9d2c4', '#f3ece0', '#e4dccf', '#f6efe6', '#b9ad8e'], pink = ['#fff3e2', '#fbd5dc', '#f6b4c6', '#f093b0', '#e97a9f'];
  [[-0.66, -0.55, 0.062, 0.5, 1.2, 0.5, olive], [0.98, -0.56, 0.052, -0.9, 1.2, 0.5, pearl], [-1.3, -0.82, 0.05, 1.6, 1.2, 0.5, olive], [0.42, -0.66, 0.062, 0.8, 0.52, 0.2, pink], [0.5, -0.76, 0.05, 2.6, 0.52, 0.24, pink], [-0.42, -0.72, 0.056, -1.0, 0.52, 0.2, pink], [-1.02, -0.44, 0.05, 0.2, 0.52, 0.22, pink]].forEach(([x, z, r, turn, wide, high, hues]) => {
    const n = hues === pink ? 6 : 8, m = hues === pink ? 3 : 4, pos = [], index = []; for (let j = 0; j <= m; j += 1) for (let i = 0; i <= n; i += 1) { const a = mix(-wide, wide, i / n), k = j / m, far = r * (0.08 + 1.5 * k) * (0.8 + 0.2 * Math.cos((a / wide) * 1.4)); pos.push(Math.sin(a) * far, r * high * Math.sin(Math.PI * Math.min(1, 0.18 + 0.82 * k)) * Math.cos((a / wide) * 1.35), Math.cos(a) * far - r * 0.7); }
    for (let j = 0; j < m; j += 1) for (let i = 0; i < n; i += 1) { const a = j * (n + 1) + i, b = a + n + 1; index.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); lay(g, [x, z], turn, -0.004, (px, py, pz, k) => c.set(hues[Math.floor(k / (n + 1))]).multiplyScalar(0.84 + 0.1 * Math.cos((k % (n + 1)) - n / 2)));
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); const mesh = quiet(new THREE.Mesh(g, wetted(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'strewn')), true); return mesh;
}

/* ------------------------------------------------------------ the pavilion -- */

/** A small white pavilion on four pillars, its foot in the pond, as a hundred villages have one. */
function pavilion() {
  const parts = [], c = new THREE.Color(), add = (g, x, y, z, hue = '#fff6e6', turn = 0) => { g.rotateY(turn); g.translate(x, y, z); const p = g.getAttribute('position'), n = g.getAttribute('normal'), paint = []; for (let i = 0; i < p.count; i += 1) { c.set(hue).multiplyScalar(0.72 + 0.2 * clamp01(p.getY(i) / 1.4) + 0.08 * n.getY(i)); paint.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); g.deleteAttribute('uv'); parts.push(g.index ? g.toNonIndexed() : g); };
  const box = (w, h, d, x, y, z, hue) => add(new THREE.BoxGeometry(w, h, d), x, y, z, hue), round = (pts, seg, x, y, z, hue) => add(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), x, y, z, hue);
  box(2.5, 0.5, 2.1, 0, 0.05, 0, '#e9dcc2'); box(2.2, 0.16, 1.85, 0, 0.36, 0); box(1.4, 0.14, 0.5, 0, 0.12, 1.2, '#e2d4b8'); box(1.7, 0.12, 0.5, 0, -0.02, 1.5, '#d8caae');
  for (const x of [-0.82, 0.82]) for (const z of [-0.66, 0.66]) round([[0.13, 0], [0.13, 0.12], [0.085, 0.16], [0.09, 0.6], [0.078, 1.12], [0.12, 1.18], [0.15, 1.28]], 10, x, 0.44, z);
  // Arches between the pillars.
  for (const [w, turn, x, z] of [[1.64, 0, 0, 0.66], [1.64, 0, 0, -0.66], [1.32, Math.PI / 2, 0.82, 0], [1.32, Math.PI / 2, -0.82, 0]]) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0.42); s.lineTo(w / 2, 0.42); s.lineTo(w / 2, 0); for (let i = 0; i <= 14; i += 1) { const a = i / 14, u = 1 - 2 * a; s.lineTo(u * (w / 2 - 0.09), 0.3 * (1 - Math.abs(u) ** 2.4) + 0.035 * Math.abs(Math.sin(a * Math.PI * 5))); } s.lineTo(-w / 2, 0); add(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }), x + (turn ? -0.05 : 0), 1.4, turn ? 0 : z - 0.05, '#fff6e6', 0); if (turn) { const g = parts.at(-1); g.translate(-(x - 0.05), 0, 0); g.rotateY(turn); g.translate(x, 0, 0); } }
  box(2.16, 0.09, 1.84, 0, 1.87, 0); box(1.86, 0.12, 1.56, 0, 1.97, 0); round([[0.86, 0], [0.9, 0.1], [0.88, 0.26], [0.76, 0.5], [0.52, 0.74], [0.24, 0.9], [0.09, 0.97], [0.1, 1.02], [0.03, 1.1], [0.07, 1.17], [0.001, 1.36]], 24, 0, 2.02, 0);
  for (const x of [-0.86, 0.86]) for (const z of [-0.7, 0.7]) round([[0.12, 0], [0.13, 0.08], [0.09, 0.2], [0.02, 0.28], [0.001, 0.4]], 8, x, 2.02, z);
  const at = [], normal = [], color = []; for (const g of parts) { at.push(...g.getAttribute('position').array); normal.push(...g.getAttribute('normal').array); color.push(...g.getAttribute('color').array); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  const mesh = quiet(new THREE.Mesh(g, hazed(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'house', 0.55))); mesh.position.set(-2.35, LEVEL + 0.02, -9.4); mesh.rotation.y = 0.3; mesh.scale.setScalar(0.82); return mesh;
}

export class Ghat {
  constructor(set) { this.land = land(); this.steps = steps(); this.pebbles = pebbles(); this.strewn = strewn(); this.house = pavilion(); set.add(this.land, this.steps, this.pebbles, this.strewn, this.house); this.drawn = [this.land, this.steps, this.house]; }
  remove() { this.pebbles.dispose(); forgetRock(); }
}
export { FRONT, TAU, V };
