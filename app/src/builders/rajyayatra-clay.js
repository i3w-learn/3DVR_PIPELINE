/**
 * Soft toy animals, modelled the way clay is: a few balls and tapered rolls
 * pressed together until the joins are smooth, with bones inside.
 *
 * An animal put together from separate balls and tubes shows a seam at every
 * leg. Here the pieces (`lumps`) are melted into ONE skin: the space round
 * them is measured (how far is this point from the clay?), the skin is laid
 * where that is zero, and every point of the skin is tied to the bones of the
 * lumps it lies nearest to. So a leg swings, a neck stretches and a trunk
 * curls without a crack.
 *
 * Its colours are not painted on the points of the skin but worked out for
 * every dot of the picture, from where that dot was while the animal stood
 * still (`vRest`): a white muzzle has a clean edge and a tiger's stripes stay
 * sharp however near the child is, and they bend with him.
 *
 *   bones    name -> [parent, [x, y, z]], places while it stands still
 *   lumps    { a, b, r0, r1 } a roll, or { o, r: [x, y, z] } a ball; each
 *            with the `bone` it moves with and its colour `c`. `m: true`
 *            makes a second one on the other side; `*` in the bone's name is
 *            then L (+x) and R (-x)
 *   paints   { o, r: [x, y, z], c, soft } colour everything inside a ball;
 *            both sides alike
 *   pattern  lines of shader: may change `coat` (its colour) and `glow`
 *
 * It looks along +z and stands on y = 0. Used by rajyayatra-animals.js.
 * Registers nothing.
 */

import { mergeParts, place } from './terrain.js';

/* ------------------------------------------------------- how far is it -- */

const V = new THREE.Vector3();

/** How far (x, y, z) is from one lump: less than 0 is inside it. */
function lumpDistance(l, x, y, z) {
  if (l.b) {
    const px = x - l.a[0], py = y - l.a[1], pz = z - l.a[2];
    let k = (px * l.d[0] + py * l.d[1] + pz * l.d[2]) / l.dd;
    k = k < 0 ? 0 : k > 1 ? 1 : k;
    return Math.hypot(px - l.d[0] * k, py - l.d[1] * k, pz - l.d[2] * k) - (l.r0 + (l.r1 - l.r0) * k);
  }
  let px = x - l.o[0], py = y - l.o[1], pz = z - l.o[2];
  if (l.turn) { V.set(px, py, pz).applyQuaternion(l.turn); px = V.x; py = V.y; pz = V.z; }
  const [a, b, c] = l.r;
  const k0 = Math.hypot(px / a, py / b, pz / c);
  const k1 = Math.hypot(px / (a * a), py / (b * b), pz / (c * c));
  return k1 < 1e-6 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
}

/** How far a point is from the whole of the clay, the joins melted by each lump's `k`. */
function distance(lumps, x, y, z) {
  let d = 9;
  for (const l of lumps) {
    const e = lumpDistance(l, x, y, z);
    const h = Math.max(l.k - Math.abs(d - e), 0) / l.k;
    d = Math.min(d, e) - h * h * l.k * 0.25;
  }
  return d;
}

function readyLumps(list, melt) {
  const out = [];
  for (const one of list) {
    for (const s of one.m ? [1, -1] : [1]) {
      const l = { k: melt, ...one, bone: one.bone.replace('*', s > 0 ? 'L' : 'R') };
      const flip = (p) => [p[0] * s, p[1], p[2]];
      if (l.b) {
        l.a = flip(one.a); l.b = flip(one.b); l.r1 ??= l.r0;
        l.d = l.b.map((v, i) => v - l.a[i]);
        l.dd = l.d.reduce((sum, v) => sum + v * v, 0) || 1e-9;
      } else {
        l.o = flip(one.o);
        if (one.rx || one.ry || one.rz) l.turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(one.rx ?? 0, s * (one.ry ?? 0), s * (one.rz ?? 0))).invert();
      }
      out.push(l);
    }
  }
  return out;
}

/* ------------------------------------------------------------- the skin -- */

/** Lay a skin over the clay in little squares about `cell` wide. */
function skinOver(lumps, cell, boneIndex) {
  const low = [9, 9, 9], high = [-9, -9, -9];
  for (const l of lumps) {
    const reach = l.b ? Math.max(l.r0, l.r1) : Math.max(...l.r);
    for (const p of l.b ? [l.a, l.b] : [l.o]) for (let i = 0; i < 3; i += 1) { low[i] = Math.min(low[i], p[i] - reach); high[i] = Math.max(high[i], p[i] + reach); }
  }
  const BLOCK = 4;
  const n = [0, 1, 2].map((i) => Math.ceil((high[i] - low[i] + cell * 5) / cell / BLOCK) * BLOCK + 1);
  const from = low.map((v) => v - cell * 2.5);
  const [nx, ny, nz] = n;
  const field = new Float32Array(nx * ny * nz).fill(1);
  const at = (i, j, k) => i + nx * (j + ny * k);
  // Most of the box is nowhere near the skin: ask once for each block of it, and only look closer where it matters.
  const near = cell * BLOCK * 0.87 * 1.7 + 0.03;
  const seen = new Uint8Array(field.length);
  // Only the lumps close to a block can shape the skin there: `few` keeps them, block by block.
  const few = new Map(), blockOf = (i, j, k) => ((i / BLOCK) | 0) + 1000 * (((j / BLOCK) | 0) + 1000 * ((k / BLOCK) | 0));
  const reach = cell * BLOCK * 0.87 * 2 + 0.12;
  for (let c = 0; c < nz - 1; c += BLOCK) for (let b = 0; b < ny - 1; b += BLOCK) for (let a = 0; a < nx - 1; a += BLOCK) {
    const mid = distance(lumps, from[0] + (a + BLOCK / 2) * cell, from[1] + (b + BLOCK / 2) * cell, from[2] + (c + BLOCK / 2) * cell);
    const close = Math.abs(mid) < near;
    let some = lumps;
    if (close) {
      const X = from[0] + (a + BLOCK / 2) * cell, Y = from[1] + (b + BLOCK / 2) * cell, Z = from[2] + (c + BLOCK / 2) * cell;
      some = lumps.filter((l) => lumpDistance(l, X, Y, Z) < mid + reach);
      few.set(blockOf(a, b, c), some);
    }
    for (let k = c; k <= c + BLOCK; k += 1) for (let j = b; j <= b + BLOCK; j += 1) for (let i = a; i <= a + BLOCK; i += 1) {
      const q = at(i, j, k);
      if (seen[q]) continue;
      if (close) { field[q] = distance(some, from[0] + i * cell, from[1] + j * cell, from[2] + k * cell); seen[q] = 1; } else field[q] = mid;
    }
  }

  const position = [], index = [], home = [], made = new Int32Array(field.length).fill(-1);
  const CORNER = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k += 1) for (let j = 0; j < ny - 1; j += 1) for (let i = 0; i < nx - 1; i += 1) {
    const q = at(i, j, k);
    let inside = 0;
    for (const c of CORNER) if (field[q + c] < 0) inside += 1;
    if (inside === 0 || inside === 8) continue;
    let sx = 0, sy = 0, sz = 0, count = 0;
    for (const [a, b] of EDGE) {
      const fa = field[q + CORNER[a]], fb = field[q + CORNER[b]];
      if ((fa < 0) === (fb < 0)) continue;
      const t = fa / (fa - fb);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t;
      sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
      sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
      count += 1;
    }
    made[q] = position.length / 3;
    home.push(few.get(blockOf(i, j, k)) ?? lumps);
    position.push(from[0] + (i + sx / count) * cell, from[1] + (j + sy / count) * cell, from[2] + (k + sz / count) * cell);
  }
  const STEP = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k += 1) for (let j = 1; j < ny - 1; j += 1) for (let i = 1; i < nx - 1; i += 1) {
    const q = at(i, j, k);
    for (let axis = 0; axis < 3; axis += 1) {
      const inside = field[q] < 0;
      if (inside === field[q + STEP[axis]] < 0) continue;
      const u = STEP[(axis + 1) % 3], v = STEP[(axis + 2) % 3];
      const a = made[q - u - v], b = made[q - v], c = made[q], d = made[q - u];
      if (a < 0 || b < 0 || c < 0 || d < 0) continue;
      if (inside) index.push(a, b, c, a, c, d); else index.push(a, c, b, a, d, c);
    }
  }

  const count = position.length / 3;
  const normal = new Float32Array(count * 3), colour = new Float32Array(count * 3);
  const skinIndex = new Uint16Array(count * 4), skinWeight = new Float32Array(count * 4);
  const inks = new Map(lumps.map((l) => [l, new THREE.Color(l.c)]));
  const h = cell * 0.5;
  for (let i = 0; i < count; i += 1) {
    let x = position[i * 3], y = position[i * 3 + 1], z = position[i * 3 + 2];
    const some = home[i];
    let gx = 0, gy = 1, gz = 0;
    for (let pass = 0; pass < 2; pass += 1) {
      gx = distance(some, x + h, y, z) - distance(some, x - h, y, z);
      gy = distance(some, x, y + h, z) - distance(some, x, y - h, z);
      gz = distance(some, x, y, z + h) - distance(some, x, y, z - h);
      const long = Math.hypot(gx, gy, gz) || 1;
      gx /= long; gy /= long; gz /= long;
      if (pass) break;
      const d = Math.max(-cell, Math.min(cell, distance(some, x, y, z)));
      x -= gx * d; y -= gy * d; z -= gz * d;
    }
    position[i * 3] = x; position[i * 3 + 1] = y; position[i * 3 + 2] = z;
    normal.set([gx, gy, gz], i * 3);

    const weight = new Map();
    let r = 0, g = 0, b = 0, sum = 0;
    some.forEach((l) => {
      const d = lumpDistance(l, x, y, z), ink = inks.get(l);
      const pull = Math.exp(-d / 0.03);
      const bone = boneIndex[l.bone];
      weight.set(bone, Math.max(weight.get(bone) ?? 0, pull));
      const dye = Math.exp(-d / 0.008);
      r += ink.r * dye; g += ink.g * dye; b += ink.b * dye; sum += dye;
    });
    colour.set([r / sum, g / sum, b / sum], i * 3);
    const best = [...weight].sort((p, q) => q[1] - p[1]).slice(0, 4);
    const top = best[0][1];
    const kept = best.map(([bone, w]) => [bone, Math.max(0, w / top - 0.04)]);
    const all = kept.reduce((s, [, w]) => s + w, 0);
    kept.forEach(([bone, w], j) => { skinIndex[i * 4 + j] = bone; skinWeight[i * 4 + j] = w / all; });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
  g.setIndex(index);
  return g;
}

/* ------------------------------------------------------------ the paint -- */

const HELP = `
  float wpHash(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  vec3 wpHash3(vec3 p){ return vec3(wpHash(p), wpHash(p + 17.3), wpHash(p + 41.7)); }
  // The two nearest of a scatter of points, one in every unit box.
  vec2 wpCells(vec3 p){
    vec3 b = floor(p - .5); float one = 9., two = 9.;
    for (int k = 0; k < 2; k++) for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
      vec3 c = b + vec3(float(i), float(j), float(k));
      float d = distance(p, c + .5 + (wpHash3(c) - .5) * .7);
      if (d < one) { two = one; one = d; } else if (d < two) two = d;
    }
    return vec2(one, two);
  }`;

const glsl = (v) => (Number.isInteger(v) ? `${v}.0` : String(v));
const vec = (list) => `vec3(${list.map(glsl).join(',')})`;

function coatMaterial(name, paints, pattern) {
  const live = { uShow: { value: -9 }, uShowTwo: { value: -9 }, uFlash: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, toneMapped: false });
  const ink = (c) => vec(new THREE.Color(c).toArray().map((v) => +v.toFixed(4)));
  const daubs = paints.map(({ o, r, c, soft = 0.06 }) => `coat = mix(coat, ${ink(c)}, 1.0 - smoothstep(${glsl(1 - soft)}, ${glsl(1 + soft)}, length((side - ${vec(o)}) / ${vec(r)})));`).join('\n');
  const late = pattern?.late ? '' : daubs, after = pattern?.late ? daubs : '';
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, live);
    shader.vertexShader = `varying vec3 vRest;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position;');
    shader.fragmentShader = `varying vec3 vRest;\nuniform float uShow, uShowTwo, uFlash;\n${HELP}\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 coat = diffuseColor.rgb, glow = vec3(0.0), rest = vRest, side = vec3(abs(vRest.x), vRest.yz);
        ${late}
        ${pattern?.code ?? ''}
        ${after}
        diffuseColor.rgb = coat;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += glow;');
  };
  m.customProgramCacheKey = () => `rajyayatra-${name}`;
  return { material: m, live };
}
/** A colour as the shader wants it, for patterns. */
export const inkOf = (c) => vec(new THREE.Color(c).toArray().map((v) => +v.toFixed(4)));

/* ----------------------------------------------------------- one animal -- */

const solid = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, toneMapped: false, side: THREE.DoubleSide });
let toy = null, bright = null;
/** What horns, ears, noses are made of, and what eyes are made of. */
export const toyStuff = () => { toy ??= solid(); return toy; };
export const eyeStuff = () => { bright ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0, toneMapped: false }); return bright; };

export function piece(parts, stuff = toyStuff(), casts = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), stuff);
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = false;
  mesh.castShadow = casts;
  return mesh;
}
export const orb = (x, y, z, sx, sy, sz, color, turn = {}, shade = [0.9, 1.04], fine = 16) => ({ geometry: new THREE.SphereGeometry(1, fine, Math.round(fine * 0.75)), matrix: place(x, y, z, { sx, sy, sz, ...turn }), color, shade });

/** A bent roll through some points, thinner at its far end if asked. */
export function roll(points, r0, r1, color, shade = [0.92, 1.03], around = 8) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const along = Math.max(6, points.length * 4);
  const g = new THREE.TubeGeometry(curve, along, 1, around, false);
  const p = g.getAttribute('position'), c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= along; i += 1) {
    curve.getPointAt(i / along, c);
    const r = r0 + (r1 - r0) * (i / along);
    for (let j = 0; j <= around; j += 1) { const q = i * (around + 1) + j; v.fromBufferAttribute(p, q).sub(c).multiplyScalar(r).add(c); p.setXYZ(q, v.x, v.y, v.z); }
  }
  const ends = [[points[0], r0], [points[points.length - 1], r1]].map(([at, r]) => orb(...at, r, r, r, color, {}, shade, 8));
  return [{ geometry: g, color, shade }, ...ends];
}

const skins = new Map();
/** Put an animal together. Its bones are in `bones`, by name; pose them, never move `skin`. */
export function sculpt({ name, bones, lumps, paints = [], pattern = null, melt = 0.06, cell = 0.021 }) {
  const root = new THREE.Group(), made = {}, rest = {}, order = [], boneIndex = {};
  for (const [key, [parent, p]] of Object.entries(bones)) {
    const bone = new THREE.Bone();
    const base = parent ? rest[parent] : [0, 0, 0];
    bone.position.set(p[0] - base[0], p[1] - base[1], p[2] - base[2]);
    rest[key] = p; made[key] = bone; boneIndex[key] = order.length; order.push(bone);
    (parent ? made[parent] : root).add(bone);
    bone.userData.home = bone.position.clone();
  }
  const clay = readyLumps(lumps, melt);
  const { material, live } = coatMaterial(name, paints, pattern);
  // Two of a kind share one skin: only the bones are each one's own.
  if (!skins.has(name)) skins.set(name, skinOver(clay, cell, boneIndex));
  const skin = new THREE.SkinnedMesh(skins.get(name), material);
  skin.frustumCulled = false;
  skin.userData.castShadow = true;
  skin.userData.receiveShadow = true;
  skin.castShadow = skin.receiveShadow = true;
  root.add(skin);
  root.updateMatrixWorld(true);
  skin.bind(new THREE.Skeleton(order), new THREE.Matrix4());

  const pet = { name, root, skin, bones: made, rest, live, eyes: [], mouth: null };
  /** Fasten something made in the animal's own standing measures to one bone. */
  pet.fasten = (bone, thing) => { const p = rest[bone]; thing.position.x -= p[0]; thing.position.y -= p[1]; thing.position.z -= p[2]; made[bone].add(thing); return thing; };
  /** Go from `p` the way `way` until the skin is met: that place and the way the skin faces there. */
  pet.touch = (p, way) => {
    const d = new THREE.Vector3(...way).normalize(), at = new THREE.Vector3(...p);
    for (let i = 0; i < 90; i += 1) { const e = distance(clay, at.x, at.y, at.z); if (e < 0.0008) break; at.addScaledVector(d, Math.max(e * 0.7, 0.0008)); }
    const h = 0.006, f = (x, y, z) => distance(clay, at.x + x, at.y + y, at.z + z);
    const face = new THREE.Vector3(f(h, 0, 0) - f(-h, 0, 0), f(0, h, 0) - f(0, -h, 0), f(0, 0, h) - f(0, 0, -h)).normalize();
    return { at, face };
  };
  return pet;
}

/** Two bright eyes, met from in front of (or beside) the head; `out` turns them a little to the side. */
export function giveEyes(pet, bone, p, way, r, { iris = '#3b2010', white = 0.86, lash = false } = {}) {
  for (const s of [1, -1]) {
    const { at, face } = pet.touch([p[0] * s, p[1], p[2]], [way[0] * s, way[1], way[2]]);
    const eye = new THREE.Group(), ball = new THREE.Group();
    eye.position.copy(at).addScaledVector(face, -r * 0.12);
    eye.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), face);
    const parts = [
      orb(0, 0, 0, r, r * 1.12, r * 0.55, '#ffffff', {}, [1, 1], 20),
      orb(0, 0, r * 0.2, r * white, r * white * 1.12, r * 0.45, iris, {}, [0.75, 1.5], 20),
      orb(0, 0, r * 0.32, r * white * 0.66, r * white * 0.74, r * 0.38, '#120a08', {}, [1, 1], 16),
      orb(r * 0.26, r * 0.38, r * 0.62, r * 0.25, r * 0.28, r * 0.12, '#ffffff', {}, [1, 1], 10),
      orb(-r * 0.24, -r * 0.36, r * 0.62, r * 0.12, r * 0.13, r * 0.08, '#ffffff', {}, [1, 1], 8),
    ];
    ball.add(piece(parts, eyeStuff(), false));
    if (lash) ball.add(piece(roll([[-r * 0.95 * s, r * 0.62, r * 0.2], [0, r * 1.2, r * 0.32], [r * 1.05 * s, r * 0.75, r * 0.12]], r * 0.12, r * 0.12, '#2b1a12'), toyStuff(), false));
    // Shut, an eye is a small smile of a line.
    const shut = piece(roll([[-r * 0.8, r * 0.1, r * 0.42], [0, -r * 0.3, r * 0.52], [r * 0.8, r * 0.1, r * 0.42]], r * 0.13, r * 0.13, '#2b1a12'), toyStuff(), false);
    shut.visible = false;
    eye.add(ball, shut);
    pet.fasten(bone, eye);
    pet.eyes.push({ ball, shut });
  }
}

/** A line drawn on the skin: each point is let fall the way `way` until it meets it. */
export function drawLine(pet, bone, points, way, r, color) {
  const on = points.map((p) => { const { at, face } = pet.touch(p, typeof way === 'function' ? way(p) : way); at.addScaledVector(face, r * 0.3); return at.toArray(); });
  return pet.fasten(bone, piece(roll(on, r, r, color), toyStuff(), false));
}

/** The mouth: a smiling line, and an open mouth (dark, with a tongue) that grows out of it. */
export function giveMouth(pet, bone, smile, way, r, { open = [0.05, 0.05, 0.03], color = '#4a2418', drop = 0.6 } = {}) {
  const line = drawLine(pet, bone, smile, way, r, color);
  const mid = smile[Math.floor(smile.length / 2)];
  const { at, face } = pet.touch(mid, typeof way === 'function' ? way(mid) : way);
  const wide = new THREE.Group();
  wide.position.copy(at);
  wide.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, face.y * 0.5, face.z).normalize());
  wide.add(piece([
    orb(0, -open[1] * drop, 0, open[0], open[1], open[2], '#7a1f22', {}, [0.8, 1], 18),
    orb(0, -open[1] * (drop + 0.42), open[2] * 0.42, open[0] * 0.66, open[1] * 0.42, open[2] * 0.75, '#f2808c', {}, [0.95, 1.03], 14),
  ], toyStuff(), false));
  wide.visible = false;
  pet.fasten(bone, wide);
  pet.mouth = { line, wide };
}

/** Back to how it stood when it was made. */
export function stand(pet) {
  for (const bone of Object.values(pet.bones)) { bone.position.copy(bone.userData.home); bone.rotation.set(0, 0, 0); bone.scale.set(1, 1, 1); }
}
/** `k` 0 shut to 1 wide. */
export function openMouth(pet, k) {
  if (!pet.mouth) return;
  pet.mouth.wide.visible = k > 0.03;
  pet.mouth.wide.scale.set(0.55 + 0.45 * k, Math.max(0.01, k), 0.6 + 0.4 * k);
}
/** Eyes open or gently shut. */
export function eyes(pet, open) { for (const e of pet.eyes) { e.ball.visible = open; e.shut.visible = !open; } }
