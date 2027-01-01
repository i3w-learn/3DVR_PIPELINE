/**
 * The finish: what turns plain coloured shapes into toys you want to touch.
 *
 * A plain module. It registers nothing, so it needs no line in index.js; a
 * lesson's builder imports what it wants. First used by the magic words
 * lesson (jadushabd.js, jadu-folk.js): read those two for working examples.
 *
 * NO PICTURE HERE COMES FROM A CANVAS. A soft gradient painted on a 2D canvas
 * and handed to WebGL arrives in Safari with random colours in its half-clear
 * pixels (a ring of pink, blue and yellow specks round every glow). Every
 * picture below is worked out as numbers and handed over as a DataTexture,
 * which arrives exactly as it was made in every browser.
 *
 * ## 1. Soft pictures (rounds of light, glows, shadows, rays)
 *
 *   picture(size, fn)     any picture: `fn(x, y)` with x, y from -1 to 1 gives
 *                         [r, g, b, a], each 0 to 1. White unless you say so.
 *   softRound(edge)       a white round, solid out to `edge`, then fading.
 *   softShadow()          a dark oval that fades out, for under feet and things.
 *   softRays(count)       wide soft rays from the middle, for behind the set.
 *   glowStar()            a star of four points with a soft light round it.
 *   softDot()             one speck of dust.
 *
 * ## 2. Surfaces (cloth, skin, hair, wood, steel, clay, plastic...)
 *
 *   as(kind, ...parts)    say what parts are made of. A part is what
 *                         terrain.js's mergeParts takes: { geometry, matrix,
 *                         color, shade }. Kinds are the keys of KINDS.
 *   finished(parts, how)  one mesh of them all: one draw call, whatever they
 *                         are made of. `how`: { casts, takes, shades }.
 *   toyMaterial()         the ONE material all of it shares.
 *
 *   Every kind has a roughness, a metalness, a soft bright edge (`fuzz`, the
 *   light that cloth and skin catch at the outline), and a small repeating
 *   surface made in code (bumps, grain, uneven shine). They are carried on the
 *   corners of the mesh, so a girl's skin, hair, frock, shoes and eyes are one
 *   mesh with one material.
 *
 * ## 3. Shapes
 *
 *   turned(profile, how)  a shape turned on a wheel from [radius, y, fold]
 *                         points: skirts with folds, shirts, pots, stands.
 *                         `phi`, `span`, `from`, `to`, `off` cut a patch out of
 *                         the same skin: a pocket, a belt, a hem, an apron.
 *   softBox(w, h, d, r)   a box with rounded edges that catch the light.
 *
 * ## 4. A jointed figure as one mesh
 *
 *   fuse(group, how)      takes a group of joints (Object3D in Object3D) with
 *                         `finished` meshes on them, standing at its first
 *                         pose, and makes it at most two draw calls and one
 *                         shadow. Afterwards move the joints as before; a
 *                         joint with `visible = false` vanishes with all it
 *                         carries. `shades` are balls [x, y, z, r] that darken
 *                         what is close to them (a chin over a neck). A mesh
 *                         with `userData.limb = { joint, y, soft }` bends: below
 *                         `y` it goes with that joint, softly within `soft`, so
 *                         an arm or a leg is one skin with no seam. Call
 *                         `.sync()` each frame, once everything is shown or hidden.
 *
 * ## 5. Many small flat things
 *
 *   sprites(count, map)   stars, dust, soft shadows: one draw call for all.
 *                         `begin()`, then `add(...)` each one, then `end()`.
 *
 * ## 6. The place
 *
 *   page(how)             the page of one colour, a little deeper at the top
 *                         and the sides, lighter behind the stand.
 *   studioLight(root, how)  the cool rim light from behind, and a softer edge
 *                         on the sun's shadow. Call `.remove()` in `remove`.
 *
 * In the stage file: sky intensity about 0.6, a low flat fill (about 0.2), a
 * warm sun, `shadow.contact` 0 (the shared contact shadow is a canvas
 * gradient), a small `shadow.extent`.
 *
 * A builder that uses any of this calls `letGo()` in its `remove`.
 */

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const ease = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };

/* ------------------------------------------------------- soft pictures -- */

/** A number from 0 to 1 that is always the same for the same place. */
const speck = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };

/** A picture as numbers. `fn(x, y)`, each from -1 to 1 (y up), gives [r, g, b, a]. A hair of noise hides the steps in a long fade. */
export function picture(size, fn) {
  const data = new Uint8Array(size * size * 4);
  for (let j = 0, at = 0; j < size; j += 1) {
    for (let i = 0; i < size; i += 1, at += 4) {
      const [r, g, b, a] = fn(((i + 0.5) / size) * 2 - 1, ((j + 0.5) / size) * 2 - 1);
      const loose = a > 0.002 && a < 0.998 ? speck(i, j) - 0.5 : 0;
      data[at] = Math.round(clamp01(r) * 255); data[at + 1] = Math.round(clamp01(g) * 255); data[at + 2] = Math.round(clamp01(b) * 255);
      data[at + 3] = Math.max(0, Math.min(255, Math.round(a * 255 + loose)));
    }
  }
  const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true; map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}
export const softRound = (edge = 0.8, size = 512) => picture(size, (x, y) => [1, 1, 1, 1 - ease(edge, 0.995, Math.hypot(x, y))]);
export const softShadow = (size = 128) => picture(size, (x, y) => [1, 1, 1, (1 - ease(0.05, 0.98, Math.hypot(x, y))) ** 1.35]);
export const softDot = (size = 64) => picture(size, (x, y) => [1, 1, 1, (1 - ease(0, 0.96, Math.hypot(x, y))) ** 1.6]);
/** Uneven on purpose: rays all of one width look like a wheel. */
export const softRays = (count = 6, size = 512) => picture(size, (x, y) => {
  const r = Math.hypot(x, y), a = Math.atan2(y, x);
  let k = 0;
  for (let i = 0; i < count; i += 1) {
    const mid = ((i + 0.3 * Math.sin(i * 2.4)) / count) * TAU, wide = 0.17 + 0.07 * Math.sin(i * 1.7);
    k += (0.7 + 0.3 * Math.cos(i * 3.1)) * Math.exp(-((Math.atan2(Math.sin(a - mid), Math.cos(a - mid)) / wide) ** 2));
  }
  return [1, 1, 1, Math.min(1, k) * ease(0.1, 0.4, r) * (1 - ease(0.35, 0.99, r))];
});
export const glowStar = (size = 128) => picture(size, (x, y) => {
  const r = Math.hypot(x, y), s = (Math.abs(x) ** 0.62 + Math.abs(y) ** 0.62) ** (1 / 0.62);
  const star = 1 - ease(0.8, 0.94, s), glow = 0.5 * (1 - ease(0, 0.98, r)) ** 1.7;
  return [1, 1, 1, Math.max(star, glow)];
});

/* ------------------------------------------------------------ surfaces -- */

/**
 * What things are made of.
 *   layer   which small surface (see `surfaces`)     tile   how many metres one repeat of it covers
 *   rough, metal                                     fuzz   the soft bright edge, 0 to 1
 *   bump    how deep the surface is                  grain  how much it changes the colour
 */
export const KINDS = {
  cloth: { layer: 0, tile: 0.17, rough: 0.9, metal: 0, fuzz: 0.34, bump: 0.7, grain: 0.3 },
  fine: { layer: 0, tile: 0.13, rough: 0.84, metal: 0, fuzz: 0.34, bump: 0.55, grain: 0.22 },
  silk: { layer: 0, tile: 0.12, rough: 0.46, metal: 0, fuzz: 0.42, bump: 0.4, grain: 0.14 },
  // The .2 on a layer says "light sinks into this": see WRAP in the material.
  skin: { layer: 1.2, tile: 0.16, rough: 0.58, metal: 0, fuzz: 0.12, bump: 0.05, grain: 0.03 },
  lip: { layer: 1.2, tile: 0.16, rough: 0.34, metal: 0, fuzz: 0.1, bump: 0.05, grain: 0.03 },
  hair: { layer: 2, tile: 0.12, rough: 0.42, metal: 0, fuzz: 0.12, bump: 0.6, grain: 0.75 },
  wood: { layer: 3, tile: 0.22, rough: 0.55, metal: 0, fuzz: 0, bump: 0.5, grain: 0.95 },
  sugar: { layer: 4, tile: 0.09, rough: 0.42, metal: 0, fuzz: 0.25, bump: 0.6, grain: 0.35 },
  clay: { layer: 5, tile: 0.3, rough: 0.78, metal: 0, fuzz: 0.1, bump: 0.5, grain: 0.6 },
  painted: { layer: 3, tile: 0.4, rough: 0.42, metal: 0, fuzz: 0.04, bump: 0.3, grain: 0.16 },
  satin: { layer: 1, tile: 0.4, rough: 0.44, metal: 0, fuzz: 0.06, bump: 0.06, grain: 0.05 },
  plastic: { layer: 1, tile: 0.4, rough: 0.2, metal: 0, fuzz: 0.05, bump: 0.02, grain: 0 },
  steel: { layer: 6, tile: 0.2, rough: 0.34, metal: 0.72, fuzz: 0, bump: 0.1, grain: 0.08 },
  brass: { layer: 6, tile: 0.2, rough: 0.3, metal: 1, fuzz: 0, bump: 0.1, grain: 0.1 },
  eye: { layer: 1, tile: 0.4, rough: 0.12, metal: 0, fuzz: 0, bump: 0, grain: 0 },
  plain: { layer: 1, tile: 0.4, rough: 0.7, metal: 0, fuzz: 0.1, bump: 0, grain: 0 },
};

const SIZE = 256;
/** Soft noise that meets itself at the edges: `n` lumps across the tile (`m` up it). */
function noise(n, m, seed) {
  const g = new Float32Array(n * m);
  for (let i = 0; i < g.length; i += 1) g[i] = speck(i % n + seed * 17.3, Math.floor(i / n) + seed * 5.7);
  return (u, v) => {
    const x = u * n, y = v * m, i = Math.floor(x), j = Math.floor(y), fx = ease(0, 1, x - i), fy = ease(0, 1, y - j);
    const at = (a, b) => g[((a % n) + n) % n + (((b % m) + m) % m) * n];
    return (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy;
  };
}
/** Heights, 0 to 1, of each small surface; `deep` is how steep they are read. */
function reliefs() {
  const a = noise(8, 8, 1), b = noise(24, 24, 2), c = noise(72, 72, 3), long = noise(26, 3, 4), hair = noise(70, 4, 5), rings = noise(5, 2, 6), dots = noise(38, 38, 7), brush = noise(4, 120, 8);
  const THREADS = 44, crease = noise(6, 3, 9), crease2 = noise(11, 5, 10);
  return [
    // Woven cotton: fine threads going over and under each other, in a cloth that is a little creased from being worn.
    { deep: 5, at: (u, v) => {
      const x = u * THREADS + 0.3 * (a(u, v) - 0.5), y = v * THREADS + 0.3 * (a(v, u) - 0.5), over = (Math.floor(x) + Math.floor(y)) % 2 === 0;
      const fx = Math.abs(((x % 1) + 1) % 1 - 0.5) * 2, fy = Math.abs(((y % 1) + 1) % 1 - 0.5) * 2;
      const across = over ? fx : fy, along = over ? fy : fx;
      const w = u + 0.05 * a(u, v);
      return 0.2 * Math.sqrt(Math.max(0, 1 - across * across)) * (0.62 + 0.38 * Math.cos((along * Math.PI) / 2)) + 0.8 * crease(w, v) + 0.3 * crease2(w, v) + 0.06 * b(u, v);
    } },
    // Skin and other smooth things: very fine, very low.
    { deep: 5, at: (u, v) => 0.4 * a(u, v) + 0.35 * b(u, v) + 0.25 * c(u, v) },
    // Hair: strands that run up the tile, thick locks and thin ones.
    { deep: 9, at: (u, v) => { const w = u + 0.012 * Math.sin(v * TAU); return 0.5 * (0.5 + 0.5 * Math.sin(w * TAU * 11 + 1.4 * Math.sin(w * TAU * 3))) + 0.5 * hair(w, v); } },
    // Wood: long grain with a few wide rings.
    { deep: 4, at: (u, v) => { const w = u + 0.06 * rings(u, v); return 0.45 * (0.5 + 0.5 * Math.sin(w * TAU * 7)) + 0.4 * long(w, v) + 0.15 * c(u, v); } },
    // Sugar: small round grains.
    { deep: 8, at: (u, v) => { const d = dots(u, v); return 0.7 * ease(0.35, 0.8, d) + 0.3 * c(u, v); } },
    // Clay: lumps from the hand, and dark specks.
    { deep: 5, at: (u, v) => 0.62 * a(u, v) + 0.38 * b(u, v) - 0.45 * ease(0.78, 0.92, dots(u, v)) + 0.1 },
    // Brushed metal.
    { deep: 3, at: (u, v) => brush(u, v) },
  ];
}
let small = null;
/** All the small surfaces, one picture deep behind the other: red and green how it leans, blue its height, alpha how rough. */
export function surfaces() {
  if (small) return small;
  const kinds = reliefs(), data = new Uint8Array(SIZE * SIZE * 4 * kinds.length), h = new Float32Array(SIZE * SIZE);
  kinds.forEach(({ at, deep }, layer) => {
    let sum = 0;
    for (let j = 0; j < SIZE; j += 1) for (let i = 0; i < SIZE; i += 1) { const v = at(i / SIZE, j / SIZE); h[j * SIZE + i] = v; sum += v; }
    const mean = sum / h.length, base = layer * SIZE * SIZE * 4;
    for (let j = 0; j < SIZE; j += 1) {
      for (let i = 0; i < SIZE; i += 1) {
        const l = h[j * SIZE + ((i + SIZE - 1) % SIZE)], r = h[j * SIZE + ((i + 1) % SIZE)], d = h[((j + SIZE - 1) % SIZE) * SIZE + i], u = h[((j + 1) % SIZE) * SIZE + i];
        const x = (l - r) * deep, y = (d - u) * deep, s = 1 / Math.hypot(x, y, 1), k = base + (j * SIZE + i) * 4, v = h[j * SIZE + i];
        data[k] = Math.round((x * s * 0.5 + 0.5) * 255); data[k + 1] = Math.round((y * s * 0.5 + 0.5) * 255);
        // Height is kept round its own middle, so a surface never makes a thing darker over all.
        data[k + 2] = Math.round(clamp01(0.5 + (v - mean) * (layer ? 0.8 : 0.3)) * 255); data[k + 3] = Math.round(clamp01(0.5 - (v - mean) * (layer ? 0.6 : 0.25)) * 255);
      }
    }
  });
  small = new THREE.DataArrayTexture(data, SIZE, SIZE, kinds.length);
  small.format = THREE.RGBAFormat; small.type = THREE.UnsignedByteType;
  small.wrapS = small.wrapT = THREE.RepeatWrapping;
  small.magFilter = THREE.LinearFilter; small.minFilter = THREE.LinearMipmapLinearFilter;
  small.generateMipmaps = true; small.anisotropy = 8; small.needsUpdate = true;
  return small;
}

/* -------------------------------------------------------------- prints -- */

const drawn = new Map();
let inks = null;
/**
 * Name small coloured pictures that can lie on a part: a flower print, checks,
 * a woven border, the iris of an eye. `{ name: (u, v) => [r, g, b, a] }`, each 0
 * to 1, u and v from 0 to 1 and meeting themselves at the edges; colours as
 * seen on the screen. A part wears one with `print: { of: name, w, h }` (how many
 * metres one repeat is wide and high; `own: true` uses the shape's own picture
 * places as they are).
 */
export function prints(list) { for (const [name, fn] of Object.entries(list)) if (!drawn.has(name)) drawn.set(name, { layer: drawn.size + 1, fn, worn: false, dots: null }); }
const INK = 256;
/**
 * One print as dots. Working one out takes a good while (a face, a tenth of a
 * second on a slow machine), and this file knows the prints of every lesson:
 * so only those that somebody WEARS are worked out, each once, and kept.
 */
function dotsOf(print) {
  if (print.dots) return print.dots;
  const { fn } = print, N = INK, dots = print.dots = new Uint8Array(N * N * 4), c = new THREE.Color();
  for (let j = 0, at = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, at += 4) {
    const [r, g, b, a] = fn((i + 0.5) / N, (j + 0.5) / N);
    // Kept as the square root of the light, which the material squares again.
    deepen(c.setRGB(r, g, b, THREE.SRGBColorSpace));
    dots[at] = Math.round(Math.sqrt(clamp01(c.r)) * 255); dots[at + 1] = Math.round(Math.sqrt(clamp01(c.g)) * 255); dots[at + 2] = Math.round(Math.sqrt(clamp01(c.b)) * 255); dots[at + 3] = Math.round(clamp01(a) * 255);
  }
  return dots;
}
/** Somebody wears this print: which layer of the sheet it is. One put on after the sheet was made is added to it. */
function wear(name) {
  const print = drawn.get(name);
  if (!print.worn) { print.worn = true; if (inks) { inks.image.data.set(dotsOf(print), print.layer * INK * INK * 4); inks.needsUpdate = true; } }
  return print.layer;
}
function inkSheet() {
  if (inks) return inks;
  const N = INK, data = new Uint8Array(N * N * 4 * (drawn.size + 1));
  for (const print of drawn.values()) if (print.worn) data.set(dotsOf(print), print.layer * N * N * 4);
  inks = new THREE.DataArrayTexture(data, N, N, drawn.size + 1);
  inks.format = THREE.RGBAFormat; inks.type = THREE.UnsignedByteType; inks.wrapS = inks.wrapT = THREE.RepeatWrapping;
  inks.magFilter = THREE.LinearFilter; inks.minFilter = THREE.LinearMipmapLinearFilter; inks.generateMipmaps = true; inks.anisotropy = 8; inks.needsUpdate = true;
  return inks;
}
/** Work out, a piece at a time, what the first picture of the lesson needs from here (see get-ready.js). Each `next()` is one piece. */
export function* pieces() {
  for (const print of drawn.values()) if (print.worn && !print.dots) { dotsOf(print); yield; }
  surfaces(); yield;
  inkSheet();
}

let toy = null;
/** The one material. A standard one (cheaper in a headset than a physical one) that reads what each corner of the mesh is made of. */
export function toyMaterial() {
  if (toy) return toy;
  toy = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: THREE.DoubleSide, shadowSide: THREE.FrontSide });
  toy.onBeforeCompile = (shader) => {
    shader.uniforms.small = { value: surfaces() }; shader.uniforms.inks = { value: inkSheet() };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 made;\nattribute vec2 worn;\nattribute vec4 ink;\nvarying vec4 vInk;\nvarying vec4 vMade;\nvarying vec2 vWorn;\nvarying vec2 vSmall;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMade = made; vInk = ink; vWorn = worn; vSmall = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray small; uniform sampler2DArray inks; varying vec4 vInk;
varying vec4 vMade; varying vec2 vWorn; varying vec2 vSmall;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec4 worked = texture(inks, vec3(vInk.xy, floor(vInk.z + 0.5)));
diffuseColor.rgb = mix(diffuseColor.rgb, worked.rgb * worked.rgb * vInk.w, worked.a);
vec4 fleck = texture(small, vec3(vSmall, floor(vMade.x + 0.5)));
diffuseColor.rgb *= max(0.0, 1.0 + (fleck.b - 0.5) * 2.0 * vWorn.y);
// At the rim of a triangle a dark colour can come out a little below nothing; its square root further down is then no number, and the dot is black.
diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.0));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vMade.y * (0.8 + 0.4 * fleck.a), 0.06, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMade.z;')
      .replace('#include <normal_fragment_maps>', `{
  vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);
  vec2 s0 = dFdx(vSmall), s1 = dFdy(vSmall);
  vec3 a1 = cross(q1, normal), a0 = cross(normal, q0);
  vec3 T = a1 * s0.x + a0 * s1.x, B = a1 * s0.y + a0 * s1.y;
  float big = max(dot(T, T), dot(B, B)), k = big == 0.0 ? 0.0 : inversesqrt(big);
  vec2 lean = (fleck.rg * 2.0 - 1.0) * vWorn.x;
  normal = normalize(normal + (T * k * lean.x + B * k * lean.y) * faceDirection);
}`)
      .replace('#include <opaque_fragment>', `{
  // The bright edge of cloth and skin: a paler tint of the thing's own colour, as strong as the light that falls there.
  float turnedAway = pow(1.0 - clamp(dot(nonPerturbedNormal, geometryViewDir), 0.0, 1.0), 2.6);
  vec3 fall = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
  float light = dot(fall, vec3(0.333)) / max(0.05, dot(diffuseColor.rgb, vec3(0.333)));
  outgoingLight += vMade.w * turnedAway * sqrt(diffuseColor.rgb) * min(1.2, light) * 0.55;
#if NUM_DIR_LIGHTS > 0
  // WRAP: where the sun's light ends on skin it does not stop: it sinks in and comes out warm.
  if (abs(vMade.x - floor(vMade.x + 0.5)) > 0.1) {
    float sun = dot(normal, directionalLights[0].direction);
    outgoingLight += diffuseColor.rgb * directionalLights[0].color * 0.3183 * vec3(0.34, 0.15, 0.11) * smoothstep(-0.6, 0.15, sun) * (1.0 - smoothstep(0.0, 0.7, sun));
  }
#endif
}
#include <opaque_fragment>`);
  };
  toy.customProgramCacheKey = () => 'finish-kit-toy';
  return toy;
}

/** Give back what all of this shares. It is made again if another lesson asks. */
export function letGo() {
  small?.dispose(); toy?.dispose(); inks?.dispose();
  small = null; toy = null; inks = null;
}

/* -------------------------------------------------------- parts to mesh -- */

/** Say what parts are made of. */
export const as = (kind, ...parts) => parts.flat().map((part) => ({ ...part, kind: part.kind ?? kind }));

/** How big a shape is along its own two picture directions, in metres. */
function spread(g) {
  const p = g.parameters ?? {}, own = g.userData.spread;
  if (own) return own;
  switch (g.type) {
    case 'SphereGeometry': return [p.radius * (p.phiLength ?? TAU), p.radius * (p.thetaLength ?? Math.PI)];
    case 'CylinderGeometry': case 'ConeGeometry': return [Math.max(p.radiusTop ?? 0, p.radiusBottom ?? p.radius) * (p.thetaLength ?? TAU), p.height];
    case 'CapsuleGeometry': return [p.radius * TAU, p.length + Math.PI * p.radius];
    case 'TorusGeometry': return [p.radius * p.arc, p.tube * TAU];
    case 'BoxGeometry': return [Math.max(p.width, p.depth), p.height];
    default: return [0.2, 0.2];
  }
}
/** Darken the corners that are close to a ball and look towards it. */
function closeness(px, py, pz, nx, ny, nz, balls) {
  let light = 1;
  for (const [x, y, z, r, much = 0.75] of balls) {
    const dx = x - px, dy = y - py, dz = z - pz, d = Math.hypot(dx, dy, dz);
    if (d < r * 0.9) continue;
    const facing = (nx * dx + ny * dy + nz * dz) / d;
    if (facing > 0) light *= 1 - much * Math.min(1, facing * 1.15) * Math.min(1, (r / d) ** 2);
  }
  return Math.max(0.35, light);
}

/**
 * The film curve (ACES) pales strong colours and lifts dark ones. So paint is
 * put on a little deeper and stronger than it is asked for, and comes out on
 * the screen as the colour that was meant.
 */
function deepen(c, light = 0.88, strong = 1.22) {
  const grey = 0.21 * c.r + 0.72 * c.g + 0.07 * c.b;
  for (const k of ['r', 'g', 'b']) c[k] = Math.max(0.002, (grey + (c[k] - grey) * strong) * light);
  return c;
}

/** One geometry of many parts, each corner carrying its colour and what it is made of. */
export function gather(parts, shades = null) {
  let corners = 0, faces = 0;
  const ready = parts.map((part) => {
    const g = part.geometry;
    if (!g.index) { const list = new Uint32Array(g.getAttribute('position').count); for (let i = 0; i < list.length; i += 1) list[i] = i; g.setIndex(new THREE.BufferAttribute(list, 1)); }
    corners += g.getAttribute('position').count; faces += g.index.count;
    return part;
  });
  const position = new Float32Array(corners * 3), normal = new Float32Array(corners * 3), color = new Float32Array(corners * 3), uv = new Float32Array(corners * 2), made = new Float32Array(corners * 4), worn = new Float32Array(corners * 2), ink = new Float32Array(corners * 4);
  const index = corners > 65535 ? new Uint32Array(faces) : new Uint16Array(faces);
  const tone = new THREE.Color();
  let at = 0, f = 0;
  for (const { geometry: g, matrix, color: paint, shade = [1, 1], kind = 'plain', cross = false, print = null } of ready) {
    const k = KINDS[kind], p = g.getAttribute('position'), t = g.getAttribute('uv'), [across, up] = spread(g);
    g.computeBoundingBox();
    const low = g.boundingBox.min.y, tall = Math.max(1e-6, g.boundingBox.max.y - low);
    const heights = Float32Array.from({ length: p.count }, (_, i) => (p.getY(i) - low) / tall);
    if (matrix) g.applyMatrix4(matrix);
    const n = g.getAttribute('normal');
    // Whole repeats all the way round, so the surface meets itself.
    const tu = Math.max(1, Math.round((cross ? up : across) / k.tile)), tv = (cross ? across : up) / k.tile;
    const layer = print ? wear(print.of) : 0, pu = !print || print.own ? 1 : Math.max(1, Math.round(across / print.w)), pv = !print || print.own ? 1 : print.h ? up / print.h : 1;
    tone.set(paint); if (kind === 'skin' || kind === 'lip') deepen(tone, 1.0, 1.0); else deepen(tone);
    for (let i = 0; i < p.count; i += 1) {
      const j = at + i, x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      let dark = shade[0] + (shade[1] - shade[0]) * heights[i];
      if (shades) dark *= closeness(x, y, z, n.getX(i), n.getY(i), n.getZ(i), shades);
      position[j * 3] = x; position[j * 3 + 1] = y; position[j * 3 + 2] = z;
      normal[j * 3] = n.getX(i); normal[j * 3 + 1] = n.getY(i); normal[j * 3 + 2] = n.getZ(i);
      color[j * 3] = tone.r * dark; color[j * 3 + 1] = tone.g * dark; color[j * 3 + 2] = tone.b * dark;
      const u = t ? t.getX(i) : 0, v = t ? t.getY(i) : 0;
      uv[j * 2] = (cross ? v : u) * tu; uv[j * 2 + 1] = (cross ? u : v) * tv;
      made[j * 4] = k.layer; made[j * 4 + 1] = k.rough; made[j * 4 + 2] = k.metal; made[j * 4 + 3] = k.fuzz;
      ink[j * 4] = u * pu; ink[j * 4 + 1] = v * pv; ink[j * 4 + 2] = layer; ink[j * 4 + 3] = dark;
      worn[j * 2] = k.bump; worn[j * 2 + 1] = k.grain;
    }
    for (let i = 0; i < g.index.count; i += 1) index[f + i] = g.index.getX(i) + at;
    at += p.count; f += g.index.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  for (const [key, list, size] of [['position', position, 3], ['normal', normal, 3], ['color', color, 3], ['uv', uv, 2], ['made', made, 4], ['worn', worn, 2], ['ink', ink, 4]]) out.setAttribute(key, new THREE.BufferAttribute(list, size));
  out.setIndex(new THREE.BufferAttribute(index, 1));
  out.computeBoundingSphere();
  return out;
}

/** One mesh of many parts. */
export function finished(parts, { casts = true, takes = true, shades = null } = {}) {
  const mesh = new THREE.Mesh(gather(parts, shades), toyMaterial());
  mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes;
  return mesh;
}

/* -------------------------------------------------------------- shapes -- */

/** A smooth line through [r, y, fold] points: `rows` points along it. */
export function smoothLine(points, rows) {
  const n = points.length - 1, out = [];
  for (let i = 0; i <= rows; i += 1) {
    const s = (i / rows) * n, k = Math.min(n - 1, Math.floor(s)), t = s - k;
    const [a, b, c, d] = [-1, 0, 1, 2].map((o) => points[Math.max(0, Math.min(n, k + o))]);
    out.push([0, 1, 2].map((q) => {
      const [p0, p1, p2, p3] = [a, b, c, d].map((p) => p[q] ?? 0);
      return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3);
    }));
  }
  return out;
}
/**
 * A shape turned on a wheel. `profile`: [radius, y, fold] from the top down.
 * `folds` is how many folds go round, and each point's `fold` how deep they
 * are there (0.05 is a soft skirt). To cut a patch: `from`, `to` (heights),
 * `phi` (its middle, 0 is the front), `span` (how far round), `off` (how far
 * it lies over the skin).
 */
export function turned(profile, { across = 40, rows = 14, folds = 9, phi = 0, span = TAU, from = null, to = null, off = 0 } = {}) {
  let line = smoothLine(profile, from === null ? rows : 60);
  if (from !== null) {
    const at = (y) => { for (let i = 0; i < line.length - 1; i += 1) { const [a, b] = [line[i], line[i + 1]]; if ((a[1] >= y && b[1] <= y)) { const k = (a[1] - y) / Math.max(1e-9, a[1] - b[1]); return [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * k); } } return line[y > line[0][1] ? 0 : line.length - 1]; };
    line = Array.from({ length: rows + 1 }, (_, i) => at(from + ((to - from) * i) / rows));
  }
  const whole = span > TAU - 1e-6, position = [], uv = [], index = [];
  let long = 0, wide = 0;
  line.forEach(([r, y, fold], i) => {
    if (i) long += Math.hypot(r - line[i - 1][0], y - line[i - 1][1]);
    wide = Math.max(wide, r);
    for (let j = 0; j <= across; j += 1) {
      const a = phi - span / 2 + (span * j) / across, R = Math.max(0, r * (1 + (fold ?? 0) * Math.cos(folds * a)) + off);
      position.push(Math.sin(a) * R, y, Math.cos(a) * R); uv.push(j / across, long);
    }
  });
  for (let i = 1; i < uv.length; i += 2) uv[i] = 1 - uv[i] / long;
  for (let i = 0; i < line.length - 1; i += 1) for (let j = 0; j < across; j += 1) { const a = i * (across + 1) + j, b = a + across + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index); g.computeVertexNormals();
  if (whole) {
    const n = g.getAttribute('normal'), v = new THREE.Vector3(), w = new THREE.Vector3();
    for (let i = 0; i < line.length; i += 1) { const a = i * (across + 1), b = a + across; v.fromBufferAttribute(n, a).add(w.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  }
  g.userData.spread = [wide * span, long];
  return g;
}

/** A box with rounded edges, its middle at the origin. */
export function softBox(w, h, d, r = 0.01, steps = 2) {
  const n = steps * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.getAttribute('position'), m = g.getAttribute('normal'), half = 0.5 / n, v = new THREE.Vector3();
  const R = Math.min(r, w / 2, h / 2, d / 2);
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i);
    const s = [Math.sign(v.x), Math.sign(v.y), Math.sign(v.z)];
    v.set(v.x - s[0] * half, v.y - s[1] * half, v.z - s[2] * half).normalize();
    p.setXYZ(i, s[0] * (w / 2 - R) + v.x * R, s[1] * (h / 2 - R) + v.y * R, s[2] * (d / 2 - R) + v.z * R);
    m.setXYZ(i, v.x, v.y, v.z);
  }
  g.userData.spread = [Math.max(w, d), h];
  return g;
}

/* ------------------------------------------------------ a jointed figure -- */

/**
 * Make one mesh of a figure. Its joints keep their places in the group and are
 * moved as before; the skin follows. Give the group standing at the origin in
 * its first pose. Gives { meshes, sync, dispose }.
 */
export function fuse(group, { shades = null } = {}) {
  group.updateMatrixWorld(true);
  const home = new THREE.Matrix4().copy(group.matrixWorld).invert(), joints = [], piles = { true: [], false: [] }, old = [];
  const numberOf = (joint) => { const i = joints.indexOf(joint); if (i >= 0) return i; joints.push(joint); return joints.length - 1; };
  group.traverse((o) => { if (o.isMesh) old.push(o); });
  for (const mesh of old) {
    const bone = numberOf(mesh.parent);
    // How much of each corner of a limb goes with the lower joint: measured before it leaves its own place.
    let share = null;
    if (mesh.userData.limb) { const { y, soft } = mesh.userData.limb, p = mesh.geometry.getAttribute('position'); share = Float32Array.from({ length: p.count }, (_, i) => ease(y + soft, y - soft, p.getY(i))); }
    mesh.geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(home, mesh.matrixWorld));
    const limb = mesh.userData.limb;
    // A soft piece (a mouth, a cheek) is pulled by up to three joints: `userData.pull = { joints, share }`, three shares a corner
    // (`other`: { joint, when(corner) } takes the first one's place there).
    const pull = mesh.userData.pull;
    piles[mesh.userData.castShadow !== false].push({ g: mesh.geometry, bone, limb: limb && { bone: numberOf(limb.joint), share }, pull: pull && { bones: pull.joints.map(numberOf), share: pull.share, other: pull.other && { bone: numberOf(pull.other.joint), when: Array.from({ length: mesh.geometry.getAttribute('position').count }, (_, i) => pull.other.when(i)) } } });
  }
  const inverses = joints.map((j) => new THREE.Matrix4().multiplyMatrices(home, j.matrixWorld).invert());
  for (const mesh of old) mesh.removeFromParent();
  const skeleton = new THREE.Skeleton(joints, inverses);
  const sets = [];
  const meshes = Object.entries(piles).filter(([, pile]) => pile.length).map(([casts, pile]) => {
    const total = pile.reduce((n, { g }) => n + g.getAttribute('position').count, 0), out = new THREE.BufferGeometry();
    for (const [key, size] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2], ['made', 4], ['worn', 2], ['ink', 4]]) {
      const list = new Float32Array(total * size); let at = 0;
      for (const { g } of pile) { list.set(g.getAttribute(key).array, at); at += g.getAttribute(key).array.length; }
      out.setAttribute(key, new THREE.BufferAttribute(list, size));
    }
    const which = new Uint8Array(total * 4), weight = new Float32Array(total * 4), index = [], runs = [];
    let at = 0;
    for (const { g, bone, limb, pull } of pile) {
      const n = g.getAttribute('position').count;
      for (let i = 0; i < n; i += 1) { which[(at + i) * 4] = bone; const k = limb ? limb.share[i] : 0; weight[(at + i) * 4] = 1 - k; if (limb) { which[(at + i) * 4 + 1] = limb.bone; weight[(at + i) * 4 + 1] = k; }
        if (pull) { let left = 1; pull.bones.forEach((b, q) => { const w = pull.share[i * 3 + q]; which[(at + i) * 4 + 1 + q] = q === 0 && pull.other?.when[i] ? pull.other.bone : b; weight[(at + i) * 4 + 1 + q] = w; left -= w; }); weight[(at + i) * 4] = Math.max(0, left); } }
      runs.push({ joint: joints[bone], from: index.length, count: g.index.count });
      for (let i = 0; i < g.index.count; i += 1) index.push(g.index.getX(i) + at);
      at += n; g.dispose();
    }
    out.setAttribute('skinIndex', new THREE.BufferAttribute(which, 4)); out.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
    const all = total > 65535 ? new Uint32Array(index) : new Uint16Array(index);
    out.setIndex(new THREE.BufferAttribute(all.slice(), 1).setUsage(THREE.DynamicDrawUsage));
    if (shades) {
      const p = out.getAttribute('position'), n = out.getAttribute('normal'), c = out.getAttribute('color'), q = out.getAttribute('ink');
      for (let i = 0; i < p.count; i += 1) { const k = closeness(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), shades); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); q.setW(i, q.getW(i) * k); }
    }
    const mesh = new THREE.SkinnedMesh(out, toyMaterial());
    mesh.frustumCulled = false;
    mesh.userData.castShadow = casts === 'true'; mesh.userData.receiveShadow = true;
    group.add(mesh);
    mesh.updateMatrixWorld(true);
    mesh.bind(skeleton, new THREE.Matrix4());
    sets.push({ out, all, runs, last: '' });
    return mesh;
  });
  const seen = (joint) => { for (let o = joint; o && o !== group; o = o.parent) if (!o.visible) return false; return true; };
  /** Leave out of the drawing whatever hangs on a hidden joint: closed eyes, a mouth not worn, a hand not shown cost nothing. */
  const sync = () => {
    for (const set of sets) {
      const shown = set.runs.map((run) => seen(run.joint)), now = shown.map(Number).join('');
      if (now === set.last) continue;
      set.last = now;
      const list = set.out.index.array; let at = 0;
      set.runs.forEach(({ from, count }, i) => { if (shown[i]) { list.set(set.all.subarray(from, from + count), at); at += count; } });
      set.out.index.needsUpdate = true; set.out.setDrawRange(0, at);
    }
  };
  sync();
  // `sets`: the lists of triangles themselves, for somebody who wants to thin them out (none does unless asked).
  return { meshes, skeleton, sets, sizes: () => sets.flatMap(({ runs }) => runs.map(({ joint, count }) => [joint, count / 3])), sync, dispose() { for (const m of meshes) { m.geometry.dispose(); m.removeFromParent(); } skeleton.dispose(); } };
}

/* ------------------------------------------------------- small flat things -- */

/**
 * Many small flat pictures in one draw call. `flat` lays them on the ground
 * (soft shadows); otherwise they stand facing +z (stars, dust). `glow` adds
 * their light to what is behind them: 1 only adds, and less also covers it a
 * little, so that gold stays gold in front of a bright sky.
 */
export function sprites(count, map, { flat = false, order = 2, glow = 0 } = {}) {
  const base = new THREE.PlaneGeometry(1, 1);
  if (flat) base.rotateX(-Math.PI / 2);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv'));
  const spot = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4), size = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2), tint = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
  for (const a of [spot, size, tint]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('spot', spot); g.setAttribute('size', size); g.setAttribute('tint', tint);
  g.instanceCount = 0;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { map: { value: map } }, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
    ...(glow && { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }),
    vertexShader: `attribute vec4 spot; attribute vec2 size; attribute vec4 tint; varying vec2 vUv; varying vec4 vTint;
void main() { vUv = uv; vTint = tint; vec3 p = position; float c = cos(spot.w), s = sin(spot.w);
  ${flat ? 'p.xz *= size; p.xz = mat2(c, -s, s, c) * p.xz;' : 'p.xy *= size; p.xy = mat2(c, s, -s, c) * p.xy;'}
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p + spot.xyz, 1.0); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vTint;
void main() { gl_FragColor = vec4(vTint.rgb, vTint.a * texture2D(map, vUv).a);
  #include <colorspace_fragment>${glow ? `
  gl_FragColor.rgb *= gl_FragColor.a; gl_FragColor.a *= ${(1 - glow).toFixed(2)};` : ''}
}`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = order;
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  const color = new THREE.Color();
  let used = 0;
  return {
    mesh, count,
    begin() { used = 0; },
    /** One picture: where, how wide and how tall, its colour, how strong, turned how far. */
    add(x, y, z, w, h, paint, strong = 1, turn = 0) {
      if (used >= count || strong <= 0.003 || w <= 0.002) return;
      color.set(paint);
      spot.setXYZW(used, x, y, z, turn); size.setXY(used, w, h); tint.setXYZW(used, color.r, color.g, color.b, strong);
      used += 1;
    },
    end() { g.instanceCount = used; spot.needsUpdate = true; size.needsUpdate = true; tint.needsUpdate = true; },
    dispose() { g.dispose(); base.dispose(); mesh.material.dispose(); map.dispose(); },
  };
}

/* ------------------------------------------------------------ the place -- */

/** The page: one colour all round, `deep` at the top and far to the sides, `light` straight ahead behind the stand. It goes inside the studio's own wall and hides it. */
export function page({ color, deep, light, radius = 40, tall = 1.25 }) {
  const g = new THREE.SphereGeometry(radius, 32, 20), p = g.getAttribute('position'), list = new Float32Array(p.count * 3);
  const mid = new THREE.Color(color), low = new THREE.Color(deep), pale = new THREE.Color(light), c = new THREE.Color(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i).normalize();
    const away = Math.acos(Math.max(-1, Math.min(1, -v.z * 0.98 + v.y * 0.17)));
    c.copy(pale).lerp(mid, ease(0.1, 0.72, away)).lerp(low, 0.9 * ease(0.6, 1.5, away));
    list.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(list, 3));
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false, dithering: true }));
  // Drawn just after the studio's wall, which it covers.
  mesh.position.y = tall; mesh.renderOrder = -9; mesh.frustumCulled = false;
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  return mesh;
}

/**
 * The light of a photo studio, on top of the stage's own warm sun: a cool rim
 * light from behind, which draws a bright edge on hair and shoulders. It also
 * sets how the sun's shadow meets the things that throw it. `remove` puts the
 * sun back exactly as it was.
 */
export function studioLight(root, { color = '#cfc0ff', strong = 2, from = [4.4, 2.6, -5.6], to = [0, 1, -2], bias = -0.0004, lift = 0.018 } = {}) {
  const rim = new THREE.DirectionalLight(color, strong);
  rim.position.set(...from); rim.target.position.set(...to);
  root.add(rim, rim.target);
  let sun = null, was = null;
  return {
    rim,
    /** Call each frame: the sun is made a moment after the set is. */
    tick() {
      const light = document.querySelector('#sun')?.getObject3D('light');
      if (!light?.shadow) return;
      if (light !== sun) { sun = light; was = { bias: light.shadow.bias, lift: light.shadow.normalBias }; }
      light.shadow.bias = bias; light.shadow.normalBias = lift;
    },
    remove() {
      root.remove(rim, rim.target); rim.dispose();
      if (sun) { sun.shadow.bias = was.bias; sun.shadow.normalBias = was.lift; }
    },
  };
}
