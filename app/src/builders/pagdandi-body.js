/**
 * The bodies of the animals of "The Hare and the Tortoise" (pagdandi.js): one skin
 * over a skeleton, read from the numbers in pagdandi-*-shape.js (kneaded by
 * tools/build/pagdandi-shapes.js), and what that skin is made of.
 *
 * FUR (`furStuff`). The skin is drawn once, and over it a few thin shells, each a
 * little further out and further along the lie of the hair; in every shell only the
 * hairs that are still that long are left, cut out of one small picture of hair
 * tips. So the outline is soft, light catches the tips, and the coat can ruffle.
 * Far off fewer shells are drawn (`near`).
 *
 * HIDE (`hideStuff`): the skin of the tortoise and the snail: scales and folds.
 *
 * EYES (`Eye`). A ball whose picture is worked out in the shader: a dark wet iris, lids
 * whose edge can be any curve. So a happy eye closes to an arc, a sleeping one to a
 * soft bow, and nothing ever stands half shut.
 *
 * No picture comes from a canvas, all from numbers (Safari). Registers nothing.
 */
import { clamp01, dots, mix, quiet, smooth, some } from './pagdandi-stuff.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** The numbers of a shape as a geometry with `layers` more shells round it (each corner of a shell says how far out it is, `lay`). */
export function read({ corners: n, faces, lo, size, bones, data }, layers = 0) {
  const raw = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)); let from = 0; const take = (Kind, count) => { const list = new Kind(raw.buffer.slice(from, from + count * Kind.BYTES_PER_ELEMENT)); from += list.byteLength; return list; };
  const pos = take(Uint16Array, n * 3), nor = take(Int8Array, n * 3), col = take(Uint8Array, n * 3), own = take(Uint8Array, n * 4), comb = take(Int8Array, n * 3), bi = take(Uint8Array, n * 4), bw = take(Uint8Array, n * 4), idx = take(Uint16Array, faces * 3), L = layers + 1, N = n * L;
  const position = new Float32Array(N * 3), normal = new Float32Array(N * 3), color = new Float32Array(N * 3), mine = new Float32Array(N * 4), lie = new Float32Array(N * 3), lay = new Float32Array(N), skinIndex = new Uint16Array(N * 4), skinWeight = new Float32Array(N * 4), index = new Uint32Array(idx.length * L);
  for (let l = 0; l < L; l += 1) { for (let i = 0; i < n; i += 1) { const v = l * n + i; for (let c = 0; c < 3; c += 1) { position[v * 3 + c] = lo[c] + (pos[i * 3 + c] / 65535) * size[c]; normal[v * 3 + c] = nor[i * 3 + c] / 127; color[v * 3 + c] = linear(col[i * 3 + c] / 255); lie[v * 3 + c] = comb[i * 3 + c] / 127; } for (let c = 0; c < 4; c += 1) { mine[v * 4 + c] = own[i * 4 + c] / 255; skinIndex[v * 4 + c] = bi[i * 4 + c]; skinWeight[v * 4 + c] = bw[i * 4 + c] / 255; } lay[v] = layers ? l / layers : 0; } for (let i = 0; i < idx.length; i += 1) index[l * idx.length + i] = idx[i] + l * n; }
  const g = new THREE.BufferGeometry(); for (const [k, list, s] of [['position', position, 3], ['normal', normal, 3], ['color', color, 3], ['own', mine, 4], ['lie', lie, 3], ['lay', lay, 1], ['skinIndex', skinIndex, 4], ['skinWeight', skinWeight, 4]]) g.setAttribute(k, new THREE.BufferAttribute(list, s)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.userData = { bones, one: idx.length, layers }; return g;
}

/** A stiff net packed by the same tool: with a picture (two numbers a corner) or colours (three). */
export function readShell({ corners: n, faces, wide, data }) {
  const raw = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer, a = new Int16Array(raw.slice(0, n * 6)), b = new Uint16Array(raw.slice(n * 6, n * (6 + wide * 2))), c = new Uint16Array(raw.slice(n * (6 + wide * 2))), g = new THREE.BufferGeometry(); void faces; g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(a, (v) => v / 1e4), 3)); g.setAttribute(wide === 2 ? 'uv' : 'color', new THREE.BufferAttribute(Float32Array.from(b, (v) => (wide === 2 ? v / 65535 : linear(v / 65535))), wide)); g.setIndex(new THREE.BufferAttribute(c, 1)); g.computeVertexNormals();
  // Corners at the same place (the seam) share their light.
  const p = g.getAttribute('position'), q = g.getAttribute('normal'), same = new Map(); for (let i = 0; i < n; i += 1) { const k = `${a[i * 3]},${a[i * 3 + 1]},${a[i * 3 + 2]}`; if (same.has(k)) same.get(k).push(i); else same.set(k, [i]); } for (const l of same.values()) if (l.length > 1) { const v = new THREE.Vector3(); for (const i of l) v.add(new THREE.Vector3().fromBufferAttribute(q, i)); v.normalize(); for (const i of l) q.setXYZ(i, v.x, v.y, v.z); } void p; return g;
}

/** A body on its bones: `joint.<name>` moves; `home.<name>` where each joint sits on the one above it when at rest. */
export class Body {
  constructor(shape, material, { layers = 0, casts = true } = {}) {
    const g = this.geometry = read(shape, layers), { bones, one } = g.userData, joint = this.joint = {}, home = this.home = {}, at = {}, list = bones.map(({ name, up, at: p }) => { const b = joint[name] = new THREE.Bone(); at[name] = p; b.position.fromArray(up ? p.map((v, c) => v - at[up][c]) : p); home[name] = b.position.clone(); if (up) joint[up].add(b); return b; });
    const root = this.group = new THREE.Group(), m = this.mesh = new THREE.SkinnedMesh(g, material); this.root = joint[bones[0].name]; root.add(this.root); root.updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(list); m.bind(this.skeleton, new THREE.Matrix4()); m.frustumCulled = false; root.add(m); this.at = at; this.one = one; this.layers = layers; quiet(m, true, casts);
    // Only the skin itself throws the shadow, not every shell of the coat.
    this.drawn = one * (layers + 1); if (layers && casts) { m.onBeforeShadow = () => g.setDrawRange(0, one); m.onAfterShadow = () => g.setDrawRange(0, this.drawn); }
  }
  /** How many shells are drawn: all near by, fewer far off. */
  near(k) { const l = Math.max(0, Math.min(this.layers, Math.round(k * this.layers))); this.drawn = this.one * (l + 1); this.geometry.setDrawRange(0, this.drawn); }
  /** A thing fixed to a bone, given where it is when the animal is at rest. */
  fix(name, thing, p) { thing.position.set(p[0] - this.at[name][0], p[1] - this.at[name][1], p[2] - this.at[name][2]); this.joint[name].add(thing); return thing; }
  /** All bones as they were made. */
  rest() { for (const [n, b] of Object.entries(this.joint)) { b.position.copy(this.home[n]); b.quaternion.identity(); b.scale.setScalar(1); } }
  remove() { this.geometry.dispose(); this.skeleton.dispose(); this.group.removeFromParent(); }
}

/* ----------------------------------------------------------------- hair -- */

let tips = null, hide = null;
/** The tips of hairs, seen from above: red how long the hair there is at that spot, green each hair's own tone, blue a finer grain. It repeats. */
let TIPS = null;
/** One picture of hair for coats and eyelids. */
const hairTips = () => (TIPS ??= hairPicture());
function hairPicture(N = 256, C = 40) {
  if (tips) return tips; const data = new Uint8Array(N * N * 4), wrap = (v) => ((v % C) + C) % C; for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const x = (i / N) * C, y = (j / N) * C, a = Math.floor(x), b = Math.floor(y); let best = 9, who = 0; for (let q = -1; q <= 1; q += 1) for (let p = -1; p <= 1; p += 1) { const n = wrap(b + q) * C + wrap(a + p), d = Math.hypot(a + p + 0.1 + 0.8 * some(n, 1) - x, b + q + 0.1 + 0.8 * some(n, 2) - y); if (d < best) { best = d; who = n; } } const k = (j * N + i) * 4; data[k] = 255 * clamp01((1.12 - best * 1.25) * (0.5 + 0.5 * some(who, 3))); data[k + 1] = 255 * some(who, 4); data[k + 2] = 255 * some(j * N + i, 5); data[k + 3] = 255; }
  tips = dots(data, N, N, { repeat: true }); return tips;
}
/** Scales: red how high, green the groove between two, blue each scale's own tone, alpha fine folds. It repeats. */
function scales(N = 256, C = 14) {
  if (hide) return hide; const data = new Uint8Array(N * N * 4), wrap = (v) => ((v % C) + C) % C; for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const x = (i / N) * C, y = (j / N) * C, a = Math.floor(x), b = Math.floor(y); let one = 9, two = 9, who = 0; for (let q = -1; q <= 1; q += 1) for (let p = -1; p <= 1; p += 1) { const n = wrap(b + q) * C + wrap(a + p), d = Math.hypot(a + p + 0.15 + 0.7 * some(n, 1) - x, b + q + 0.15 + 0.7 * some(n, 2) - y); if (d < one) { two = one; one = d; who = n; } else if (d < two) two = d; } const k = (j * N + i) * 4, edge = smooth((two - one) / 0.28); data[k] = 255 * edge * (0.55 + 0.45 * Math.sqrt(clamp01(1 - one))); data[k + 1] = 255 * edge; data[k + 2] = 255 * some(who, 4); data[k + 3] = 255 * clamp01(0.5 + 0.32 * Math.sin(y * Math.PI * 2 / C * 9 + 1.3 * Math.sin(x * Math.PI * 2 / C * 3)) + 0.18 * (some(j * N + i, 6) - 0.5)); }
  hide = dots(data, N, N, { repeat: true }); return hide;
}
export const letBodiesGo = () => { tips?.dispose(); hide?.dispose(); tips = hide = null; };

/** `long`: the longest hair, metres; `fine`: how many hairs to a metre (hundreds); `tick`: how dark the tips on the back are. */
export function furStuff({ long = 0.043, fine = 5.2, tick = 0.5, key = 'hare' } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, envMapIntensity: 0.5, alphaToCoverage: true }), u = m.userData.u = { tips: { value: hairTips() }, hairs: { value: long }, fine: { value: fine }, tick: { value: tick }, beat: { value: 0 }, ruffle: { value: 0.12 }, warm: { value: 0 }, doze: { value: 0 }, eyeAt: { value: new THREE.Vector3(0, 9, 0) }, lidOf: { value: new THREE.Color('#b98548') }, hush: { value: 0 }, filled: { value: 1 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lay; attribute vec4 own; attribute vec3 lie; uniform float hairs; uniform float beat; uniform float ruffle; uniform float hush; varying float vLay; varying vec4 vOwn; varying vec3 vSpot; varying vec3 vLie;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vLay = lay; vOwn = own; vSpot = position; vLie = lie;
  { float l = own.x * hairs, w = sin(beat * 2.1 + position.y * 7.0 + position.x * 5.0) + 0.6 * sin(beat * 3.7 - position.y * 11.0 + position.z * 9.0); vec3 side = cross(lie, normal);
    transformed += normal * l * (0.1 + 0.78 * lay) + (lie * (0.75 + 0.3 * ruffle * w) + side * 0.34 * ruffle * w) * l * lay * lay; }
  // Asleep: the two lips of the hare close on each other (their line is the one of tools/build/pagdandi-shapes.js).
  { float d = position.y - 0.957 - 4.2 * position.x * position.x, near = hush * step(0.05, position.z) * smoothstep(0.034, 0.012, abs(d)) * smoothstep(0.112, 0.094, abs(position.x)); transformed.y -= sign(d) * min(abs(d), 0.0066 + 0.009 * smoothstep(0.05, 0.078, abs(position.x))) * near; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tips; uniform float fine; uniform float tick; uniform float warm; uniform float doze; uniform vec3 eyeAt; uniform vec3 lidOf; uniform float hush; uniform float filled; varying float vLay; varying vec4 vOwn; varying vec3 vSpot; varying vec3 vLie; vec3 hairOf(vec2 p) { return texture2D(tips, p).rgb; }')
      .replace('#include <color_fragment>', `#include <color_fragment>
  // The pale ring round an open eye goes when the eye is shut.
  diffuseColor.rgb = mix(diffuseColor.rgb, lidOf, doze * smoothstep(0.09, 0.07, length(vec3(abs(vSpot.x), vSpot.yz) - eyeAt)));
  // A mouth that is shut is a soft line, not a dark hole.
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.095, 0.055), hush * step(0.05, vSpot.z) * smoothstep(0.0098, 0.0066, abs(vSpot.y - 0.957 - 4.2 * vSpot.x * vSpot.x)) * smoothstep(0.084, 0.066, abs(vSpot.x)));
  // Hair lies along the body, on the head from the nose backwards: the picture is drawn out that way.
  vec2 a = vSpot.xz * fine + vec2(vSpot.y * 0.9, vSpot.y * 0.6), b = vSpot.xy * fine * vec2(1.25, 1.25) + vec2(vSpot.z * 1.1, -vSpot.z * 0.7); float hd = smoothstep(0.35, 0.65, vOwn.w); vec3 h = mix(hairOf(a), hairOf(b), hd), broad = mix(hairOf(a * 0.21), hairOf(b * 0.21), hd); float hair = smoothstep(0.02, 0.12, vOwn.x);
  if (vLay > 0.001) { float over = h.r - 0.08 - vLay * 0.86, held = clamp(over / max(fwidth(over) * 1.4, 0.1) + 0.5, 0.0, 1.0) * smoothstep(0.02, 0.08, vOwn.x); if (held < 0.05) discard; diffuseColor.a = held; }
  { float up = vLay > 0.001 ? vLay : 0.35 * h.r, grey = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); vec3 c = diffuseColor.rgb;
    // Deep down the hair is dark, its tips have been in the sun; between them some black ones, as a wild hare has.
    float fair = smoothstep(0.32, 0.66, grey); c *= mix(vec3(1.0), vec3(1.07, 0.985, 0.86), fair); vec3 coat = c * mix(mix(mix(0.82, 0.58, smoothstep(0.2, 0.8, vOwn.x)), 0.88, fair), mix(1.24, 1.06, fair), smoothstep(0.0, 0.85, up)) * mix(mix(0.78, 0.96, fair), mix(1.2, 1.03, fair), h.g) * mix(0.9, 1.08, broad.r); coat = mix(coat, coat * vec3(0.34, 0.27, 0.22), tick * step(0.72, h.g) * smoothstep(0.35, 0.8, up) * smoothstep(0.62, 0.2, grey));
    diffuseColor.rgb = mix(c, coat, hair) * mix(0.32, 1.0, vOwn.y); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.86, 0.32, vOwn.z);')
      .replace('#include <normal_fragment_maps>', '{ vec2 l = vec2(dFdx(h.r), dFdy(h.r)); normal = normalize(normal - vec3(l, 0.0) * 0.9 * (1.0 - 0.75 * smoothstep(0.32, 0.66, dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)))) * hair * faceDirection); }')
      .replace('#include <opaque_fragment>', `{ // Light from behind comes through the outer hairs.
    float turned = pow(1.0 - clamp(dot(nonPerturbedNormal, normalize(vViewPosition)), 0.0, 1.0), 2.6); outgoingLight += turned * hair * (0.12 + 0.5 * vLay) * (reflectedLight.directDiffuse * 1.5 + reflectedLight.indirectDiffuse * 0.7) * vec3(1.1, 1.0, 0.86); outgoingLight += diffuseColor.rgb * warm * vec3(0.5, 0.4, 0.22) * (0.25 + turned);
    // Light goes round in a soft coat: no fold and no underside of a limb becomes a dark spot.
    float lum = dot(outgoingLight, vec3(0.3, 0.55, 0.15)) / max(0.02, dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15))); outgoingLight += diffuseColor.rgb * filled * hair * smoothstep(0.75, 0.1, lum); }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `pagdandi-fur-${key}`; return m;
}

/** Skin of a reptile or a snail: `size` how many scales to a metre, `deep` how strongly they stand out. */
export function hideStuff({ size = 4.4, deep = 1, shine = 0.62, key = 'hide' } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: shine, metalness: 0, envMapIntensity: 0.6 }), u = m.userData.u = { scales: { value: scales() }, size: { value: size }, deep: { value: deep }, warm: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 own; varying vec4 vOwn; varying vec3 vSpot; varying vec3 vWay;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vOwn = own; vSpot = position; vWay = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D scales; uniform float size; uniform float deep; uniform float warm; varying vec4 vOwn; varying vec3 vSpot; varying vec3 vWay; vec4 on(vec3 p) { vec3 w = pow(abs(normalize(vWay)), vec3(4.0)); w /= w.x + w.y + w.z; return texture2D(scales, p.zy) * w.x + texture2D(scales, p.xz) * w.y + texture2D(scales, p.xy) * w.z; } float gUp = 0.0;
float rise(vec3 p) { float b = on(p * size).r, s = on(p * size * 2.7 + 0.3).r, fold = 0.5 + 0.5 * sin(p.y * 150.0 - p.z * 120.0 + 2.4 * s + 3.0 * b); return mix(0.36 * s + 0.22 * fold * (1.0 - 0.7 * vOwn.w), b + 0.22 * s, vOwn.x); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  // own.x: how large the scales are here (0: none, only fine folds), own.y: how deep in a fold, own.z: wet.
  vec4 big = on(vSpot * size), small = on(vSpot * size * 2.7 + 0.3); gUp = rise(vSpot);
  diffuseColor.rgb *= mix(0.3, 1.0, vOwn.y) * mix(vec3(0.5, 0.46, 0.42), vec3(1.12, 1.1, 1.04), smoothstep(0.0, 0.7, mix(small.g * 0.6 + 0.4, big.g, vOwn.x))) * mix(0.84, 1.16, mix(small.b, big.b, vOwn.x));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.22, vOwn.z);')
      .replace('#include <normal_fragment_maps>', `{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), r1 = cross(q1, normal), r2 = cross(normal, q0); float det = dot(q0, r1) * faceDirection, far = smoothstep(0.5, 0.15, length(fwidth(vSpot)) * size * 14.0), a = rise(vSpot + dFdx(vSpot)) - gUp, b = rise(vSpot + dFdy(vSpot)) - gUp; normal = normalize(abs(det) * normal - sign(det) * (a * r1 + b * r2) * 0.0042 * deep * far * (1.0 - vOwn.z)); }`)
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * warm * vec3(0.5, 0.42, 0.26) * (0.3 + pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.0));\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `pagdandi-hide-${key}`; return m;
}

/* ----------------------------------------------------------------- eyes -- */

/**
 * One eye. `iris`, `rim`: its colours; `skin`: the lid. Set each frame: `look` [across, up], `lid` 0 open to 1 shut, `happy` 0 to 1 (how
 * a shut eye curves: 0 a sleeping bow, 1 a laughing arc), `wide` 0 to 1 astonished, `soft` how far the cheek lifts the lower lid.
 */
export class Eye {
  constructor(r, { iris = '#4a2a14', rim = '#1a0d07', skin = '#c79a5e', lash = '#1d120c', white = '#efe6d8', round = null, big = 0.8, side = 1 } = {}) {
    const c = (v) => ({ value: new THREE.Color(v) }), u = this.u = { look: { value: new THREE.Vector2() }, lid: { value: 0 }, happy: { value: 0 }, wide: { value: 0 }, soft: { value: 0 }, iris: c(iris), rim: c(rim), skin: c(skin), round: c(round ?? skin), tips: { value: hairTips() }, furry: { value: round ? 1 : 0 }, wide1: { value: r * 9 }, lash: c(lash), white: c(white), big: { value: big }, side: { value: side } };
    const g = new THREE.SphereGeometry(r, r < 0.03 ? 12 : 22, r < 0.03 ? 5 : 11, 0, Math.PI * 2, 0, Math.PI * 0.52).rotateX(Math.PI / 2), m = new THREE.MeshStandardMaterial({ roughness: 0.12, metalness: 0, envMapIntensity: 0.9 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vOn = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOn; uniform vec2 look; uniform float lid; uniform float happy; uniform float wide; uniform float soft; uniform vec3 iris; uniform vec3 rim; uniform vec3 skin; uniform vec3 round; uniform sampler2D tips; uniform float furry; uniform float wide1; uniform vec3 lash; uniform vec3 white; uniform float big; float gLid = 0.0;')
        .replace('#include <color_fragment>', `{ vec3 d = normalize(vOn); vec2 p = d.xy; float x = p.x, c = sqrt(max(0.0, 1.0 - x * x)), shut = mix(-0.04 - 0.3 * (1.0 - x * x), 0.34 - 0.62 * x * x, happy);
  float upper = mix(mix(0.9, 1.02, wide) * c, shut, lid), lower = mix(-mix(0.9, 1.0, wide) * c + 0.42 * soft * (1.0 - 0.4 * x * x), shut, lid), px = max(fwidth(p.y), 0.004), edge = min(upper - p.y, p.y - lower), open = clamp(edge / px + 0.5, 0.0, 1.0);
  vec2 q = p - look * 0.36; float r = length(q) / big, ang = atan(q.y, q.x), e = max(fwidth(r), 0.01);
  vec3 ball = white * mix(0.66, 1.0, smoothstep(1.0, 0.5, length(p))); vec3 ir = mix(iris, iris * 1.7 + vec3(0.04, 0.02, 0.0), smoothstep(-0.1, -0.85, q.y / big) * smoothstep(0.4, 0.75, r)); ir *= 0.86 + 0.2 * sin(ang * 23.0 + 3.0 * sin(ang * 7.0)) * smoothstep(0.4, 0.8, r); ir = mix(ir, rim, smoothstep(0.8, 0.98, r)); ir = mix(ir, vec3(0.004, 0.003, 0.003), 1.0 - smoothstep(0.43, 0.5, r)); ball = mix(ir, ball, smoothstep(1.0 - e, 1.0 + e, r));
  ball *= mix(0.42, 1.0, smoothstep(0.0, 0.3, upper - p.y));
  // Two lights that never leave a living eye.
  vec2 g1 = p - look * 0.16 - vec2(-0.26, 0.34), g2 = p - look * 0.3 - vec2(0.27, -0.3); ball += vec3(1.0, 0.98, 0.94) * (1.5 * smoothstep(0.17, 0.12, length(g1 * vec2(1.0, 0.86))) + 0.45 * smoothstep(0.09, 0.04, length(g2)));
  float line = smoothstep(mix(0.085, 0.078, lid) + px, mix(0.04, 0.03, lid), abs(edge)) * mix(0.8, 0.92, lid) * mix(1.0, smoothstep(0.92, 0.66, abs(p.x)), lid), hs = p.x * 42.0 * (1.0 + 0.35 * p.y) + 4.0 * sin(p.y * 7.0), hi = floor(hs), hf = fract(hs), h1 = fract(sin(hi * 12.9 + floor(p.y * 5.0 + 7.3 * fract(sin(hi * 7.1) * 91.7)) * 78.2) * 43758.5); vec3 cover = skin * mix(1.1, 0.96, smoothstep(-0.5, 0.9, p.y)) * mix(1.0, 0.72 + 0.5 * h1, 0.8 * smoothstep(0.0, 0.3, hf) * smoothstep(1.0, 0.7, hf)); /* fine hair on the lid; at its edge it is as pale as the ring round the eye */ if (furry > 0.5) { /* the same short coat as on the cheek: dark between the hairs, pale at their tips */ vec3 tip = texture2D(tips, p * wide1 * vec2(0.8, 0.62) + 0.37).rgb; float rough1 = smoothstep(0.1, 0.8, tip.r); cover = mix(skin, round, 0.8 * smoothstep(0.55, 0.98, length(p * vec2(1.0, 0.94)) + 0.22 * (tip.r - 0.5))) * mix(0.72, 1.08, rough1) * mix(0.9, 1.08, tip.g); cover *= mix(0.8, 1.0, smoothstep(0.0, 0.3, abs(edge))); } cover = mix(cover, lash, max(line, smoothstep(0.86, 0.99, length(p)) * mix(0.55, 0.0, lid))); gLid = 1.0 - open; diffuseColor.rgb = mix(cover, mix(ball, lash, line * 0.75 * step(p.y, upper) * smoothstep(-0.2, 0.3, p.y)), open); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 1.0, gLid);');
    }; m.customProgramCacheKey = () => 'pagdandi-eye'; this.mesh = quiet(new THREE.Mesh(g, m), false, false); this.mesh.frustumCulled = false;
  }
  set({ look = [0, 0], lid = 0, happy = 0, wide = 0, soft = 0 }) { const { u } = this; u.look.value.set(look[0], look[1]); u.lid.value = lid; this.mesh.scale.z = 1 - 0.2 * lid; u.happy.value = happy; u.wide.value = wide; u.soft.value = soft; }
}
export { V, mix };
