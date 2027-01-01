/**
 * Feathers and fur: how the birds of "Birds and their nests" are made (after the kingfisher of "Action words").
 *
 * Each of them is ONE mesh on joints. Under it lies a smooth body drawn along a spine (`loft`);
 * on that lie hundreds of single feathers or tufts (`blade`), row over row like tiles, each a
 * few triangles that go with the joint they grow from. So the neck can turn, a wing can fold
 * and open, and the feathers slide over each other as real ones do.
 *
 * From a few steps away a bird is not scaly: his coat is one soft surface with a run in it. So
 * the small feathers are not cut out one by one; they lie as a relief on the smooth body
 * (`down`, a tile that is worked out once: rounded tips, fine strands, nothing drawn round them),
 * and only where the body ends against the sky do real tufts with frayed tips stand off it. The
 * big feathers of wing and tail are single ones, each with a quiet shaft. On black lies the sheen
 * of a crow: violet, blue and green, by the angle he is seen from. The same material draws beak,
 * scaly legs, wet eyes, lids, tongue and fur (`KIND`): one draw call.
 *
 * Registers nothing.
 */
import { U, V, clamp01, mix, smooth, some } from './tinka-stuff2.js';

export const KIND = { skin: 0, feather: 1, beak: 2, scale: 3, eye: 4, lid: 5, fur: 6, mouth: 7, quill: 8, fine: 9, glint: 10, coat: 11, smile: 12, hair: 13 };

/** How wide a blade is at each of its rows, from its foot (0) to its tip (1). */
const SHAPES = {
  contour: [[0, 0.62], [0.5, 1], [0.84, 0.72], [1, 0]],
  soft: [[0, 0.8], [0.55, 1], [1, 0.86]],
  cover: [[0, 0.75], [0.5, 1], [0.82, 0.9], [0.95, 0.56], [1, 0]],
  flight: [[0, 0.3], [0.14, 0.8], [0.42, 1], [0.68, 1], [0.86, 0.84], [0.955, 0.52], [1, 0]],
  tail: [[0, 0.4], [0.2, 0.75], [0.55, 0.95], [0.82, 1], [0.94, 0.78], [1, 0]],
  tuft: [[0, 0.8], [0.45, 1], [1, 0.34]],
};

/** A smooth line through a list of numbers' lists, at place `s` counted in entries. */
export function along(list, s) {
  const n = list.length - 1, c = Math.min(Math.max(s, 0), n), i = Math.min(n - 1, Math.floor(c)), t = c - i, [a, b, d, e] = [-1, 0, 1, 2].map((o) => list[Math.max(0, Math.min(n, i + o))]);
  return b.map((_, q) => 0.5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t ** 3));
}

/**
 * A round body along a spine in the plane x = 0. `list`: stations [y, z, half its width, its height
 * over the spine, under the spine]. `at(s, a)`: the point of its skin at station `s` and angle `a`
 * (0 is his left side, a quarter turn is up), with the way out (`n`) and the way along (`t`).
 */
export function spine(list) {
  const mid = (s) => along(list, s), way = (s) => { const a = mid(s - 0.04), b = mid(s + 0.04), y = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(y, z) || 1; return [y / l, z / l]; };
  const point = (s, a, off = 0) => { const [y, z, w, up, low] = mid(s), [ty, tz] = way(s), h = Math.sin(a) > 0 ? up : low, x = Math.cos(a) * (w + off), k = Math.sin(a) * (h + off); return V(x, y + tz * k, z - ty * k); };
  return {
    list, mid, point,
    at(s, a) { const e = 0.02, p = point(s, a), t = point(s + e, a).sub(point(s - e, a)).normalize(), r = point(s, a + e).sub(point(s, a - e)).normalize(), n = r.clone().cross(t).normalize(), c = mid(s); if (n.dot(p.clone().sub(V(0, c[0], c[1]))) < 0) n.negate(); return { p, n, t, round: r }; },
    girth(s) { const [, , w, up, low] = mid(s); return Math.PI * (w + (up + low) / 2); },
  };
}

const C = new THREE.Color();
export class Skin {
  constructor() { this.group = new THREE.Group(); this.joints = []; this.rest = []; for (const k of ['at', 'normal', 'paint', 'own', 'more', 'which', 'weight', 'index']) this[k] = []; this.seed = 0; }
  get size() { return this.at.length / 3; }
  /** A joint at a place of the figure as it was first set up. Before anything is posed no joint is turned. */
  joint(parent, [x, y, z]) { const o = new THREE.Object3D(), n = this.joints.length, up = parent === null ? null : this.rest[parent]; o.position.set(x, y, z); if (up) { o.position.sub(up); this.joints[parent].add(o); } else this.group.add(o); this.joints.push(o); this.rest.push(V(x, y, z)); return n; }
  /** One corner. `bones`: [[joint, share], …]. `sheen`: how much it shines like a crow; `long`: how far it can be ruffled. */
  corner(p, n, color, kind, u, v, bones, sheen = 0, long = 0, seed = 0) { this.at.push(p.x, p.y, p.z); this.normal.push(n.x, n.y, n.z); C.set(color); this.paint.push(C.r, C.g, C.b); this.own.push(kind, u, v, seed); this.more.push(sheen, long); for (let i = 0; i < 4; i += 1) { this.which.push(bones[i]?.[0] ?? 0); this.weight.push(bones[i]?.[1] ?? 0); } return this.size - 1; }

  /**
   * One feather or tuft. It grows at `p` along `dir`, its upper side looks along `up`.
   * `round`: the way out of the body under it; then it takes the light as the body does, and only its frayed tip is seen.
   * `lean`: the narrow side of a flight feather (-1 or 1); `bend`: how far its tip bends down; `cup`: how round it is across.
   */
  blade({ p, dir, up, long, wide, color, tip = color, shape = 'contour', kind = KIND.feather, bones, sheen = 0, lean = 0, bend = 0.12, cup = 0.5, ruffle = 0, seed = null, round = null }) {
    const d = dir.clone().normalize(), n = up.clone().addScaledVector(d, -up.dot(d)).normalize(), side = d.clone().cross(n), rows = this.light ? SHAPES[shape].filter((_, i, l) => i === 0 || i === l.length - 1 || i === l.length >> 1) : SHAPES[shape], first = this.size, q = V(), m = V(), own = seed ?? ((this.seed += 0.381966) % 1), c = new THREE.Color(color), e = new THREE.Color(tip); let was = null;
    for (const [v, w] of rows) {
      const half = (wide / 2) * w, hue = C.copy(c).lerp(e, v).getHex(); q.copy(p).addScaledVector(d, long * v).addScaledVector(n, -bend * long * v * v); m.copy(n).addScaledVector(d, bend * 2 * v); const now = [];
      if (w > 0) for (const u of [-1, 1]) { const x = u * half * (1 + 0.42 * lean * u * (v > 0.1 ? 1 : 0)); now.push(this.corner(q.clone().addScaledVector(side, x).addScaledVector(n, -cup * 0.24 * half), round ? round.clone().addScaledVector(side, u * cup * 0.3).normalize() : m.clone().addScaledVector(side, u * cup).normalize(), hue, kind, u, v, bones, sheen, ruffle * v, own)); }
      else now.push(this.corner(q, m.clone().normalize(), hue, kind, 0, v, bones, sheen, ruffle * v, own));
      if (was) { if (now.length === 2) this.index.push(was[0], was[1], now[0], now[0], was[1], now[1]); else this.index.push(was[0], was[1], now[0]); } was = now;
    } void first;
  }
  /** Any shape of three.js. `m`: where it goes; `uv`: (its corner, u, v) to [u, v]. */
  shape(g, m, color, kind, bones, { sheen = 0, uv = null, paint = null, flat = false } = {}) {
    if (flat) g = g.toNonIndexed(); if (m) g.applyMatrix4(m); if (flat) g.computeVertexNormals(); const p = g.getAttribute('position'), n = g.getAttribute('normal'), t = g.getAttribute('uv'), first = this.size, a = V(), b = V();
    for (let i = 0; i < p.count; i += 1) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(n, i); const [u, v] = uv ? uv(a, t.getX(i), t.getY(i)) : [t?.getX(i) ?? 0, t?.getY(i) ?? 0]; this.corner(a, b, paint ? paint(a, t?.getX(i), t?.getY(i)) : color, kind, u, v, typeof bones === 'function' ? bones(a) : bones, sheen); }
    if (g.index) for (let i = 0; i < g.index.count; i += 1) this.index.push(first + g.index.getX(i)); else for (let i = 0; i < p.count; i += 1) this.index.push(first + i); g.dispose();
  }
  /** The smooth body under the feathers. */
  loft(body, { from = 0, to = body.list.length - 1, rows = 14, across = 14, color, bones, kind = KIND.skin, sheen = 0, inset = 0, tiles = 0, ruffle = 0 }) {
    // `tiles`: how often the tile of small feathers goes round the body; along it, it is as long as it is wide.
    const first = this.size; let far = 0, was = null; for (let i = 0; i <= rows; i += 1) { const s = mix(from, to, i / rows), c = body.mid(s); if (was) far += tiles ? (Math.hypot(c[0] - was[0], c[1] - was[1]) * tiles) / Math.max(0.05, body.girth(s)) : 0; was = c;
      for (let j = 0; j <= across; j += 1) { const a = (j / across) * Math.PI * 2, { p, n } = body.at(s, a); this.corner(p.addScaledVector(n, typeof inset === 'function' ? -inset(s, a) : -inset), n, typeof color === 'function' ? color(s, a) : color, kind, tiles ? (j / across) * tiles : j / across, tiles ? far : i / rows, bones(s), typeof sheen === 'function' ? sheen(s, a) : sheen, ruffle); } }
    for (let i = 0; i < rows; i += 1) for (let j = 0; j < across; j += 1) { const a = first + i * (across + 1) + j, b = a + across + 1; this.index.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  /** A tube through points, each [x, y, z, radius]; `bones(k)`, k from 0 to 1 along it. `tiles`: tiles of the coat round it, each `tile` metres long. */
  tube(list, { across = 7, color, kind = KIND.skin, bones, sheen = 0, flat = 1, tiles = 0, tile = 0.05 }) {
    if (this.light) across = 3;
    const pts = list.map(([x, y, z]) => V(x, y, z)), first = this.size, n = pts.length - 1, side = V(), up = V(), t = V(), q = V(); let lead = V(1, 0, 0.01); let far = 0;
    pts.forEach((p, i) => { t.copy(pts[Math.min(n, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); side.copy(lead).addScaledVector(t, -lead.dot(t)).normalize(); lead = side.clone(); up.crossVectors(t, side); if (i) far += p.distanceTo(pts[i - 1]); for (let j = 0; j <= across; j += 1) { const a = (j / across) * Math.PI * 2; q.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a) * flat); this.corner(p.clone().addScaledVector(q, list[i][3]), q.clone().normalize(), typeof color === 'function' ? color(i / n) : color, kind, (j / across) * (tiles || 1), tiles ? far / tile : far, bones(i / n), sheen); } });
    for (let i = 0; i < n; i += 1) for (let j = 0; j < across; j += 1) { const a = first + i * (across + 1) + j, b = a + across + 1; this.index.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  /** Rows of blades over a body, each row half a blade aside from the last. `gap(s)`: metres from row to row and side by side; `make(s, a, i)`: what a blade looks like, or nothing. */
  cover(body, { from, to, step, gap, make, toward = -1 }) {
    let s = from, row = 0; const dirTo = Math.sign(to - from); while ((to - s) * dirTo > 0) { const [down, wide] = gap(s), many = Math.max(5, Math.round(body.girth(s) / wide)); for (let j = 0; j < many; j += 1) { const a = ((j + (row % 2) * 0.5 + 0.16 * (((j * 0.618 + row * 0.37) % 1) - 0.5)) / many) * Math.PI * 2, how = make(s, a, row); if (!how) continue; const { p, n, t } = body.at(s, a), lift = how.lift ?? 0.16, d = t.clone().multiplyScalar(toward * Math.cos(lift)).addScaledVector(n, Math.sin(lift)), up = n.clone().multiplyScalar(Math.cos(lift)).addScaledVector(t, -toward * Math.sin(lift)); if (how.turn) d.addScaledVector(n.clone().cross(t), how.turn).normalize(); this.blade({ ...how, p: p.addScaledVector(n, how.off ?? 0), dir: d, up }); }
      row += 1; const a = body.mid(s), b = body.mid(s + 0.05 * dirTo), l = Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.05 || 0.1; s += (dirTo * down) / l; } void step;
  }
  /** All of it as one mesh on its joints. */
  finish(material) {
    const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', this.at, 3], ['normal', this.normal, 3], ['color', this.paint, 3], ['own', this.own, 4], ['more', this.more, 2], ['skinWeight', this.weight, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.which, 4)); g.setIndex(this.size > 65535 ? new THREE.Uint32BufferAttribute(this.index, 1) : new THREE.Uint16BufferAttribute(this.index, 1));
    this.group.updateMatrixWorld(true); const mesh = this.mesh = new THREE.SkinnedMesh(g, material); mesh.frustumCulled = false; mesh.userData.castShadow = true; mesh.userData.receiveShadow = true; this.group.add(mesh); mesh.bind(this.skeleton = new THREE.Skeleton(this.joints, this.rest.map((r) => new THREE.Matrix4().makeTranslation(-r.x, -r.y, -r.z))), new THREE.Matrix4());
    this.triangles = this.index.length / 3; for (const k of ['at', 'normal', 'paint', 'own', 'more', 'which', 'weight', 'index']) this[k] = null; return mesh;
  }
}

/* ------------------------------------------------- the small feathers -- */

let tile = null;
/**
 * A tile of small soft feathers that repeats on all sides, tips down. Red and green: how the surface leans;
 * blue: light and dark; alpha: strands, long ones and short ones side by side.
 */
function down(N = 384, cols = 7, rows = 9) {
  if (tile) return tile; const high = new Float32Array(N * N), dark = new Float32Array(N * N), hair = new Float32Array(N * N), wrap = (i, n) => ((i % n) + n) % n, id = (i, j) => wrap(j, rows) * cols + wrap(i, cols);
  const line = (x, k) => { const i = Math.floor(x), f = smooth(x - i); return mix(some(i, k), some(i + 1, k), f); }, F = Array.from({ length: cols * rows }, (_, n) => ({ dx: (some(n, 91) - 0.5) * 0.5, dy: (some(n, 92) - 0.5) * 0.55, w: 0.8 + 0.28 * some(n, 93), l: 2.35 + 0.7 * some(n, 94), t: (some(n, 95) - 0.5) * 0.36, k: n }));
  for (let y = 0, at = 0; y < N; y += 1) for (let x = 0; x < N; x += 1, at += 1) {
    const X = (x / N) * cols, Y = (y / N) * rows, J = Math.floor(Y); let h = 0, d = 0.5, hr = 0.5;
    // From the feather that lies on top to those under it: the first that reaches here is seen; near its end the next one shows through.
    let left = 1; h = 0; d = 0; hr = 0; for (let r = 3; r >= -1 && left > 0.02; r -= 1) { const j = J + r, I = Math.floor(X - 0.5 * wrap(j, 2)); for (let c = -1; c <= 1 && left > 0.02; c += 1) { const f = F[id(I + c, j)], u0 = X - (I + c + 0.5 * wrap(j, 2) + 0.5 + f.dx), v0 = j + 0.5 + f.dy - Y; if (v0 < 0 || v0 > f.l) continue; const v = v0 / f.l, u = (u0 - f.t * v0) / f.w, fan = u / (0.35 + 0.75 * v), strand = 0.6 * line(fan * 9 + 40, f.k) + 0.4 * line(fan * 21 + 90 + v * 1.5, f.k + 50), end = Math.sqrt(Math.max(0, 1 - (u / 0.86) ** 2)) * (0.8 + 0.2 * strand), on = smooth((end - v) / 0.16) * smooth((0.9 - Math.abs(u)) / 0.2); if (on <= 0) continue;
      h += left * on * (0.55 * (1 - u * u) + 0.55 * strand * (0.4 + 0.6 * v) + 0.25 * v); d += left * on * (0.33 + 0.3 * v + 0.42 * (strand - 0.5) * (0.35 + 0.65 * v) - 0.1 * u * u); hr += left * on * strand; left *= 1 - on; } } high[at] = h + left * 0.3; dark[at] = d + left * 0.25; hair[at] = hr + left * 0.5;
  }
  const data = new Uint8Array(N * N * 4), H = (x, y) => high[wrap(y, N) * N + wrap(x, N)], byte = (v) => 255 * clamp01(v); for (let y = 0, at = 0; y < N; y += 1) for (let x = 0; x < N; x += 1, at += 1) { data[at * 4] = byte(0.5 - (H(x + 1, y) - H(x - 1, y)) * 1.5); data[at * 4 + 1] = byte(0.5 - (H(x, y + 1) - H(x, y - 1)) * 1.5); data[at * 4 + 2] = byte(dark[at]); data[at * 4 + 3] = byte(hair[at]); }
  tile = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.magFilter = THREE.LinearFilter; tile.minFilter = THREE.LinearMipmapLinearFilter; tile.generateMipmaps = true; tile.anisotropy = 4; tile.needsUpdate = true; return tile;
}
/** The tile is made anew for the next lesson that needs it. */
export const forgetDown = () => { tile?.dispose(); tile = null; };

/** The one material of feathers, fur, beak, legs, eyes and lids. Give each figure its own, for `ruffle` is its own. */
export function plumage(K = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.FrontSide, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendEquation: THREE.AddEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }) /* the picture itself stays whole: a half clear feather must not let the page behind the canvas through */, uniforms = m.userData.uniforms = { ruffle: { value: 0 }, shiver: { value: 0 }, wet: { value: 0 }, echo: { value: 0 }, glad: { value: 0 }, spots: U.spots, beat: U.beat, plume: { value: down() }, edgeHue: { value: new THREE.Color(K.edge ?? '#3a4050') }, edgeK: { value: K.edgeK ?? 1 }, bandHue: { value: new THREE.Color(K.bandHue ?? '#141210') }, streakHue: { value: new THREE.Color(K.streakHue ?? '#241509') }, sheenA: { value: new THREE.Color(K.sheen?.[0] ?? '#8e59c5') }, sheenB: { value: new THREE.Color(K.sheen?.[1] ?? '#4b73d8') }, sheenC: { value: new THREE.Color(K.sheen?.[2] ?? '#308da2') }, irisA: { value: new THREE.Color(K.eye?.dark ?? '#3f2919') }, irisB: { value: new THREE.Color(K.eye?.iris ?? '#6a4526') } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 own; attribute vec2 more; varying vec4 vOwn; varying float vSheen; varying vec3 vRest; uniform float ruffle; uniform float shiver;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = own; vSheen = more.x; vRest = position; transformed += objectNormal * more.y * (ruffle + shiver * sin(own.w * 40.0 + position.y * 30.0));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vOwn; varying float vSheen; varying vec3 vRest; uniform float wet; uniform vec3 edgeHue, bandHue, streakHue, sheenA, sheenB, sheenC, irisA, irisB; uniform float edgeK; uniform float echo, glad; uniform sampler2D spots, plume; uniform float beat; float glossy; float wetEye; float shaft_; vec2 relief;
float grain(vec3 p) { return fract(sin(dot(floor(p), vec3(12.99, 78.23, 37.7))) * 43758.5); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float u = vOwn.y, v = vOwn.z, own = vOwn.w, across = abs(u); int kind = int(vOwn.x + 0.5); glossy = 0.62; wetEye = 0.0; shaft_ = 0.0; relief = vec2(0.0); float black = clamp(vSheen, 0.0, 1.0);
if (kind == 11) { // The coat: small feathers as a relief, two sizes over each other so that no pattern is seen.
  vec4 a = texture2D(plume, vec2(u, v)), b = texture2D(plume, vec2(u * 2.0 + 0.31, v * 1.93 + 0.17)); float slow = texture2D(spots, vRest.zy * 0.8 + vRest.xx * 0.5).g;
  relief = (a.rg - 0.5) * 1.15 + (b.rg - 0.5) * 0.55; diffuseColor.rgb *= 1.0 + mix(0.62, 0.9, black) * (a.b - 0.5) + 0.34 * (b.b - 0.5) + 0.22 * (slow - 0.5); glossy = mix(0.74, 0.46, black);
  if (vSheen < -0.02) { // streaked: every small feather has a dark middle and a pale rim, softly, in rows that do not run in line
    float s_ = clamp(-vSheen, 0.0, 1.0); vec2 g0 = own > 0.001 ? vec2(u * 4.6, own * 3.4) : vec2(u * 3.3, -v * 2.1); float row = floor(g0.y), best = 0.0, rim_ = 0.0, seen_ = 0.0; for (int k = 0; k < 2; k += 1) { float line = row - float(k), f = fract(g0.x + 0.5 * mod(line, 2.0) + 0.23 * sin(line * 7.3)) - 0.5, tip_ = 1.0 + 0.75 * sqrt(max(0.0, 1.0 - 3.6 * f * f)) + 0.35 * (a.a - 0.5), at_ = g0.y - line, far = tip_ - at_; if (far > 0.0) { best = smoothstep(0.30, 0.08, abs(f) + 0.10 * (b.a - 0.5)) * smoothstep(0.08, 0.42, far); rim_ = smoothstep(0.30, 0.02, far) + 0.6 * smoothstep(0.30, 0.48, abs(f)); } }
    diffuseColor.rgb = mix(diffuseColor.rgb, streakHue, 0.86 * s_ * best); diffuseColor.rgb = mix(diffuseColor.rgb, edgeHue, 0.42 * s_ * clamp(rim_, 0.0, 1.0) * edgeK * (0.5 + a.a)); }
  if (own > 0.4) { float end = 0.86 + 0.34 * (a.a - 0.4) - own; diffuseColor.a = clamp(end / max(fwidth(end) * 1.6, 0.05) + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.06) discard; } // the sleeve of the wing ends in strands
  if (black > 0.24 && own > 0.001) { // On the shoulder of the wing: rows of small round feathers, each with a fine light edge.
    float row = own * 3.6, side = u * 4.6, best = 0.0, tone_ = 0.9; for (int k = 0; k < 2; k += 1) { float line = floor(row) - float(k), f = fract(side + 0.5 * mod(line, 2.0) + 0.5) - 0.5, tip_ = 0.95 + 0.8 * sqrt(max(0.0, 1.0 - 4.0 * f * f)) + 0.16 * (a.a - 0.5), far = tip_ - (row - line); if (far > 0.0) { tone_ = 0.80 + 0.34 * smoothstep(0.9, 0.0, far); best = smoothstep(0.20, 0.0, far) * smoothstep(0.52, 0.30, abs(f)); } } diffuseColor.rgb *= tone_; diffuseColor.rgb += vec3(0.030, 0.037, 0.058) * best * (0.4 + 0.9 * a.a) * smoothstep(0.05, 0.25, own); }
} else if (kind == 1) { // A tuft at the edge of the coat: strands, some longer, some shorter.
  vec4 a = texture2D(plume, vec2(u * 0.075 + own * 3.7, own * 5.3 + v * 0.03)), b = texture2D(plume, vec2(u * 0.17 + own * 7.1, own * 2.9 + v * 0.05)); float strand = 0.62 * a.a + 0.38 * b.a, end = sqrt(max(0.0, 1.0 - across * across * 0.94)) * (0.62 + 0.62 * strand) - v; diffuseColor.a = clamp(end / max(fwidth(end) * 1.6, 0.05) + 0.5, 0.0, 1.0) * smoothstep(0.0, 0.38, v); if (vOwn.w < 1.0) diffuseColor.a *= smoothstep(0.74, 0.5, abs(dot(normalize(vNormal), normalize(vViewPosition)))); if (diffuseColor.a < 0.06) discard; // looked at from straight above it is one with the coat
  diffuseColor.rgb *= 0.92 + 0.2 * (strand - 0.4) * smoothstep(0.1, 0.8, v) + 0.05 * (own - 0.5); glossy = mix(0.76, 0.5, black);
} else if (kind == 8) { // A big feather: soft from edge to edge, one quiet shaft, darker where the next one lies over it. The bands of a roller's wing and tail: which one is told by two times the whole part of its seed.
  float sort_ = floor(own * 0.5 + 0.001); own = mod(own, 2.0); { float w_ = 0.05 + 0.05 * across, deep_ = sort_ < 0.5 ? 0.0 : sort_ < 1.5 ? smoothstep(0.60 - w_, 0.60 + w_, v) : sort_ < 2.5 ? smoothstep(0.52 - w_, 0.52 + w_, v) : sort_ < 3.5 ? 0.0 : smoothstep(0.70 - w_, 0.70 + w_, v); diffuseColor.rgb = mix(diffuseColor.rgb, bandHue, deep_ * 0.94); }
  float strand = texture2D(plume, vec2(v * 1.6 - across * 0.16 + own, across * 0.05 + own * 3.0)).a, shaft = smoothstep(0.085, 0.0, across - fwidth(u) * 0.5) * (1.0 - 0.75 * v), under = smoothstep(0.0, 0.7, v); shaft_ = shaft;
  diffuseColor.rgb *= mix(0.8, 1.0, under) * (0.92 + 0.13 * strand) * (0.97 + 0.06 * own) * (1.0 + 0.4 * shaft); diffuseColor.rgb *= 1.0 + 0.16 * smoothstep(0.35, 1.0, across) * under; diffuseColor.rgb = mix(diffuseColor.rgb, edgeHue, edgeK * 0.8 * max(smoothstep(0.62, 0.97, across) * smoothstep(0.08, 0.4, v), smoothstep(0.90, 0.99, v)) * (0.6 + 0.5 * strand)); glossy = 0.44 + 0.08 * strand;
} else if (kind == 9) { // Close and fine as velvet: ring, brow and bristles.
  float strand = texture2D(plume, vec2(u * 0.12 + own * 3.1, own * 7.7 + v * 0.04)).a, end = (1.0 - 0.55 * across * across) * (0.66 + 0.5 * strand) - v; diffuseColor.a = clamp(end / max(fwidth(end) * 1.6, 0.05) + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.06) discard; diffuseColor.rgb *= 0.82 + 0.36 * strand; glossy = 0.6;
} else if (kind == 2) {
  float s = texture2D(spots, vec2(u * 2.0, v * 1.4)).g, long_ = texture2D(plume, vec2(u * 0.7, v * 0.06)).a; diffuseColor.rgb *= 0.86 + 0.16 * s + 0.14 * long_; diffuseColor.rgb += vec3(0.016, 0.015, 0.016) * smoothstep(0.6, 1.0, v); glossy = 0.56 + 0.10 * s;
} else if (kind == 3) {
  float ring = fract(v * 42.0), edge = smoothstep(0.0, 0.22, ring) * smoothstep(1.0, 0.74, ring); diffuseColor.rgb *= 0.74 + 0.32 * edge; glossy = 0.5;
} else if (kind == 4) {
  // The eye: v runs from the middle (0) out. A warm brown ring round a dark pupil, lighter below, where the light that came in at the top arrives.
  float ray = texture2D(plume, vec2(u * 3.0, v * 0.12)).a, low = smoothstep(0.55, -0.75, normalize(vNormal).y); vec3 iris = mix(irisA, irisB, low) * (0.72 + 0.5 * ray) * mix(0.62, 1.12, smoothstep(0.31, 0.52, v)); iris *= 1.0 - 0.86 * smoothstep(0.70, 0.88, v);
  diffuseColor.rgb = mix(vec3(0.004, 0.003, 0.003), iris, smoothstep(0.33, 0.37, v)); diffuseColor.rgb *= 1.0 - 0.94 * smoothstep(0.7, 0.96, glad); glossy = 0.08; wetEye = 1.0;
} else if (kind == 5) { // A lid: small feathers in the colour of the head, and along its edge a soft grey-blue.
  vec4 a = texture2D(plume, vec2(v * 0.8 + 0.2, u * 2.6)), b = texture2D(plume, vec2(v * 1.7, u * 5.3)); diffuseColor.rgb *= 0.98 + 1.0 * (a.b - 0.5) + 0.5 * (b.b - 0.5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.072, 0.084, 0.116) * (0.85 + 0.3 * a.a), smoothstep(0.86, 0.98, v) * own * 0.25 * (1.0 - glad)); glossy = 0.62;
} else if (kind == 6) {
  // A tuft: strands of unlike length.
  float strand = floor((u + 1.0) * 3.0), r = fract(sin(strand * 12.7 + own * 91.0) * 437.5), f = fract((u + 1.0) * 3.0); if (v > 0.5 + 0.5 * r || (v > 0.55 && abs(f - 0.5) > 0.62 - 0.5 * (v - 0.45))) discard;
  diffuseColor.rgb *= (0.62 + 0.5 * smoothstep(0.0, 0.7, v)) * (0.8 + 0.4 * r) * (0.88 + 0.2 * own); glossy = 0.85;
} else if (kind == 7) { diffuseColor.rgb *= 0.9 + 0.1 * sin(v * 60.0); glossy = 0.22;
} else if (kind == 12) { // The glad lid: feathers as on the head round it, and in it one soft bow, thin and pointed at both ends. The two halves come together from above and below.
  if (glad < 0.01) discard; float w = sqrt(max(0.0, 1.0 - u * u / 0.62)), round_ = 1.3 * sqrt(max(0.0, 1.0 - u * u / mix(1.9, 0.62, sqrt(glad)))), mid = 0.27 - 0.66 * u * u, half_ = 0.075 * w, lo = mix(-round_, mid - half_, glad), hi = mix(round_, mid + half_, glad), s = max(fwidth(v), 0.028), open_ = smoothstep(lo - s, lo + s, v) * smoothstep(hi + s, hi - s, v) * mix(1.0, smoothstep(0.0, 0.55, w), smoothstep(0.7, 1.0, glad));
  vec4 a = texture2D(plume, vec2(v, u) * own + 0.37), b = texture2D(plume, vec2(v, u) * own * 2.0 + 0.11); relief = (a.rg - 0.5) * 1.15 + (b.rg - 0.5) * 0.55; diffuseColor.rgb *= 1.0 + 0.66 * (a.b - 0.5) + 0.34 * (b.b - 0.5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.004, 0.004, 0.005), open_); diffuseColor.a = 1.0 - open_ * (1.0 - smoothstep(0.86, 1.0, glad)); diffuseColor.a *= smoothstep(1.085, 0.99, length(vec2(u, v))); if (diffuseColor.a < 0.06) discard; glossy = 0.7;
} else if (kind == 13) { // A spray of single fine hairs, each with its own length, pointed, with light in its end.
  float x = (u * 0.5 + 0.5) * 15.0 + 0.5 * sin(v * 2.6 + own * 40.0) * v, cell = floor(x), r = fract(sin(cell * 12.9898 + own * 78.233) * 43758.5453), q = fract(sin(cell * 39.3 + own * 11.1) * 24634.63), long_ = (0.42 + 0.58 * r) * (1.0 - 0.35 * across * across), thin = 0.44 * (1.0 - smoothstep(0.35, 1.0, v / long_)), f = abs(fract(x) - 0.5), w = max(fwidth(x), 0.001); float line = clamp((thin - f) / w + 0.5, 0.0, 1.0), far = smoothstep(0.45, 1.1, w); diffuseColor.a = mix(line, 1.4 * thin, far) * smoothstep(0.0, 0.25, v) * step(v, long_); if (diffuseColor.a < 0.08) discard; diffuseColor.rgb *= (0.74 + 0.42 * q) * (0.86 + 0.3 * v); glossy = 0.75;
} else if (kind == 10) diffuseColor.a = smoothstep(0.5, 0.36, length(vOwn.yz - 0.5));
glossy = mix(glossy, 0.2, wet * step(0.5, vOwn.x) * (1.0 - wetEye));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(glossy, 0.05, 1.0);')
      .replace('#include <normal_fragment_maps>', `if (kind == 11 || kind == 12) { vec3 eye_ = -vViewPosition, q0 = dFdx(eye_), q1 = dFdy(eye_); vec2 s0 = dFdx(vOwn.yz), s1 = dFdy(vOwn.yz); vec3 c1 = cross(q1, normal), c0 = cross(normal, q0), T = c1 * s0.x + c0 * s1.x, B = c1 * s0.y + c0 * s1.y; float most = max(dot(T, T), dot(B, B)), k = most == 0.0 ? 0.0 : inversesqrt(most); normal = normalize(normal + (T * relief.x + B * relief.y) * k * mix(0.75, 0.55, clamp(vSheen, 0.0, 1.0)) * (gl_FrontFacing ? 1.0 : -1.0)); }`)
      .replace('#include <opaque_fragment>', `{
  vec3 look = normalize(vViewPosition), sun = directionalLights[0].direction, half_ = normalize(sun + look); float nh = clamp(dot(normal, half_), 0.0, 1.0), nv = clamp(dot(normal, look), 0.0, 1.0);
  float lit = dot(reflectedLight.directDiffuse, vec3(0.333)) / max(0.004, dot(diffuseColor.rgb, vec3(0.333))), sky = 0.5 + 0.5 * normalize((vec4(normal, 0.0) * viewMatrix).xyz).y;
  int kind_ = int(vOwn.x + 0.5); bool plumed = kind_ == 1 || kind_ == 8 || kind_ == 9 || kind_ == 11 || kind_ == 6 || kind_ == 5 || kind_ == 12 || kind_ == 13; if (plumed) outgoingLight -= reflectedLight.indirectSpecular * 0.62 + reflectedLight.directSpecular * 0.8; if (kind_ == 0) outgoingLight -= (reflectedLight.indirectSpecular + reflectedLight.directSpecular) * 0.92; if (kind_ == 2) outgoingLight -= reflectedLight.indirectSpecular * 0.45 + reflectedLight.directSpecular * 0.72; // horn, not lacquer: no white ridge
  if (kind_ == 8) outgoingLight += vec3(0.046, 0.042, 0.046) * smoothstep(0.05, -0.3, dot(normalize(vNormal), look)) * (0.35 + 0.65 * sky) * (0.6 + 0.6 * smoothstep(0.1, 0.7, vOwn.z)); // from below the big feathers are greyer
  if (kind_ == 8) outgoingLight += vec3(0.050, 0.040, 0.040) * clamp(-dot(normal, sun) * 1.3, 0.0, 1.0) * (1.0 - 0.7 * shaft_) * smoothstep(0.1, 0.5, vOwn.z); // the sun comes through the open feathers
  if (vSheen > 0.01) { // Violet where one looks along him, then blue, then green where he faces the light.
    float turn = nv * 0.85 + nh * 0.55 + 0.35 * (texture2D(spots, vRest.zy * 0.55 + vRest.xx * 0.35).r - 0.5); vec3 hue = mix(sheenA, sheenB, smoothstep(0.45, 0.85, turn)); hue = mix(hue, sheenC, 0.85 * smoothstep(1.0, 1.35, turn));
    outgoingLight += 0.8 * vSheen * hue * (pow(nh, 9.0) * min(lit, 1.4) * 0.2 + 0.016 * sky * sky + 0.012 + 0.075 * pow(1.0 - nv, 2.2) * sky) * (kind_ == 8 ? 0.7 : 0.86);
  }
  if (plumed) outgoingLight += diffuseColor.rgb * pow(1.0 - nv, 2.4) * (0.25 + min(1.0, lit)) * (kind_ == 5 || kind_ == 12 ? 0.15 : kind_ == 9 ? 0.3 : kind_ == 13 ? 1.1 : 0.55); // soft light round the edge, as on all that is downy
  if (echo > 0.01) { // The water throws its light up on him: a net that moves, on all that looks down.
    float low = smoothstep(0.35, -0.5, (vec4(normal, 0.0) * viewMatrix).y) * smoothstep(0.35, 0.75, vRest.y); vec4 a = texture2D(spots, vRest.xy * 0.9 + vec2(beat * 0.03, vRest.z)), b = texture2D(spots, vRest.zy * 0.8 - vec2(beat * 0.024, vRest.x)); float net = pow(1.0 - clamp((abs(a.g - 0.5) + abs(b.g - 0.5)) * 1.8, 0.0, 1.0), 4.0); outgoingLight += vec3(0.12, 0.26, 0.31) * low * echo * (0.05 + 0.8 * net); }
  if (vOwn.x > 9.5 && vOwn.x < 10.5) outgoingLight = mix(vec3(0.02, 0.014, 0.010), vec3(1.25, 1.22, 1.18), smoothstep(0.5, 0.12, length(vOwn.yz - 0.5)));
  if (wetEye > 0.5) outgoingLight *= 1.0 - 0.9 * smoothstep(0.7, 0.96, glad); if (wetEye > 0.5) outgoingLight += (1.0 - glad) * diffuseColor.rgb * 0.42 * smoothstep(0.35, -0.75, normal.y) + (1.0 - glad) * vec3(0.05, 0.075, 0.11) * smoothstep(0.35, 0.95, normal.y); // glows from inside below; the sky lies along its top
}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'tinka-plumage'; return m;
}

/**
 * One eye on a head: the ball that looks about, a big and a small light that stay where they are,
 * a thin dark rim, an upper and a lower lid, and over all of it the glad lid. `soft`: how much
 * of the grey-blue edge a lid has; `grain`: how many tiles of small feathers go on a metre of its lid. `o`: 1 for his left, -1 for his right.
 */
export function eye(S, head, o, { at: [x, y, z], r, out, up, lid, rim, soft = 1, grain = 6.4, fine: fine0 = 1 }) {
  const at = [o * x, y, z], half = Math.PI * 0.62, look = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-up, o * out, 0, 'YXZ')), put = (g) => g.applyMatrix4(look), spot = new THREE.Matrix4().makeTranslation(...at), fine = fine0;
  const e = { at, look, r, o, ball: S.joint(head, at), lid: S.joint(head, at), low: S.joint(head, at), rim: S.joint(head, at), light: S.joint(head, at), out: new THREE.Quaternion().setFromRotationMatrix(look) };
  S.shape(put(new THREE.SphereGeometry(r, Math.round(22 * fine), Math.round(10 * fine), 0, Math.PI * 2, 0, half).rotateX(Math.PI / 2)), spot, '#ffffff', KIND.eye, [[e.ball, 1]], { uv: (p, u, v) => [u, ((1 - v) * half) / 1.32] });
  for (const [a, b, size] of [[-0.24 * o, 0.3, 0.165 * r], [0.24 * o, -0.27, 0.075 * r]]) S.shape(put(new THREE.CircleGeometry(size, 14).translate(0, 0, r * 1.012).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-b, a, 0, 'YXZ')))), spot, '#ffffff', KIND.glint, [[e.light, 1]]);
  S.shape(put(new THREE.TorusGeometry(r * 0.96, r * 0.12, 6, Math.round(26 * fine)).translate(0, 0, r * 0.3)), spot, rim, KIND.mouth, [[e.rim, 1]]);
  for (const [joint, side, k] of [[e.lid, 1, 1.05], [e.low, -1, 1.03]]) { const g = new THREE.SphereGeometry(r * k, Math.round(20 * fine), Math.round(8 * fine), 0, Math.PI * 2, 0, Math.PI / 2); if (side < 0) g.rotateX(Math.PI); const from = S.size; S.shape(put(g), spot, lid, KIND.lid, [[joint, 1]], { uv: (p, u, v) => [u, 1 - v] }); const flat = V(0, 0, Math.cos(0.45)).transformDirection(look), q = V(); for (let i = from; i < S.size; i += 1) { S.own[i * 4 + 3] = side < 0 ? soft : 0; q.fromArray(S.normal, i * 3).multiplyScalar(side < 0 ? 0.42 : 0.25).addScaledVector(flat, 0.7).normalize().toArray(S.normal, i * 3); } } // a lid takes the light almost as the cheek beside it
  // The glad lid lies over the whole eye and is not there while he is not glad (see `KIND.smile`).
  const back = look.clone().invert(), q_ = V(), from = S.size; S.shape(put(new THREE.SphereGeometry(r * 1.09, Math.round(18 * fine), 5, 0, Math.PI * 2, 0, 1.32).rotateX(Math.PI / 2)), spot, lid, KIND.smile, [[head, 1]], { uv: (p) => { q_.copy(p).sub(V(...at)).applyMatrix4(back); return [q_.x / r, q_.y / r]; } }); const ahead = V(0, 0, 1).transformDirection(look); for (let i = from; i < S.size; i += 1) { S.own[i * 4 + 3] = grain * r; q_.fromArray(S.normal, i * 3).multiplyScalar(0.45).addScaledVector(ahead, 0.6).normalize().toArray(S.normal, i * 3); }
  return e;
}
const _x = V(1, 0, 0), _z = V(0, 0, 1), _p = new THREE.Quaternion(), _s = new THREE.Quaternion(), _t = new THREE.Quaternion();
/**
 * Where an eye looks and how its lids stand. `glad`: the two lids close to one thin dark bow (drawn by
 * the material, by its own `glad`). `lid`: the upper lid a little lower (1 is half shut; never stay there);
 * `slant`: the outer end of the upper lid sinks (sorrow). Gives back how glad it is.
 */
export function gaze(J, e, { eyeX = 0, eyeY = 0, blink = 0, glad = 0, lid = 0, slant = 0 }) {
  J[e.ball].rotation.set(-Math.min(0.4, Math.max(-0.4, eyeY)), Math.min(0.5, Math.max(-0.5, eyeX)), 0, 'YXZ'); J[e.ball].quaternion.premultiply(e.out).multiply(_s.copy(e.out).invert()); const shut = clamp01(blink), g = clamp01(glad) * (1 - shut), top = mix(mix(0.72 - lid * 0.85, 0.72, g), -0.12, shut), low = mix(-1.04, -0.16, shut); J[e.light].scale.setScalar(Math.max(0.001, 1 - smooth((g - 0.35) * 2.2))); J[e.rim].scale.setScalar(1 - 0.2 * smooth(g * 1.6));
  for (const [n, a, k] of [[e.lid, top, 1], [e.low, low, 0]]) J[n].quaternion.copy(e.out).multiply(_t.setFromAxisAngle(_z, -e.o * slant * 0.42 * k * (1 - g))).multiply(_p.setFromAxisAngle(_x, -a)).multiply(_s.copy(e.out).invert()); return g;
}
export { clamp01 };
