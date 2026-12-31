/**
 * Feathers and fur: how the hen, the duck, the cat and the dog of "The Little Red Hen" are made.
 *
 * Each of them is ONE mesh on joints. Under it lies a smooth body drawn along a spine (`loft`);
 * on that lie hundreds of single feathers or tufts (`blade`), row over row like tiles, each of a
 * few triangles that go with the joint they grow from. So a neck can turn, a wing can close round
 * the handle of a hoe, and the feathers slide over each other as real ones do.
 *
 * What a feather looks like is worked out in the material and not in a picture, so it stays sharp
 * close by: a blade of the body is a small patch of soft round feathers, one row over the next, each
 * with a frayed outline, fine barbs, a lighter lace along its edge and the dark under the feather above; and over it a sheen that turns as she turns. The
 * same material draws beak, scaly legs, wet eyes, lids, comb, checked cloth and fur (`KIND`): one
 * draw call.
 *
 * SHADOW. Only the body, the legs and the great feathers throw one (`core`): they come first in the
 * list of triangles, and the shadow's picture draws no more than those.
 *
 * Registers nothing. (The way of building goes back to the crow of "The Thirsty Crow".)
 */
import { SOLID, V, clamp, clamp01, mix, smooth } from './fasal-stuff.js';

export const KIND = { skin: 0, feather: 1, beak: 2, scale: 3, eye: 4, lid: 5, fur: 6, comb: 7, quill: 8, fine: 9, glint: 10, hackle: 11, cloth: 12, coat: 13, nose: 14 };

/** At which places along a blade it has a row of corners. Its outline is cut by the material. */
const ROWS = { short: [0, 0.5, 1], long: [0, 0.3, 0.65, 1], finger: [0, 0.2, 0.36, 0.5, 0.64, 0.8, 1], tuft: [0, 1] };

/** A smooth line through a list of numbers' lists, at place `s` counted in entries. */
export function along(list, s) {
  const n = list.length - 1, c = Math.min(Math.max(s, 0), n), i = Math.min(n - 1, Math.floor(c)), t = c - i, [a, b, d, e] = [-1, 0, 1, 2].map((o) => list[Math.max(0, Math.min(n, i + o))]);
  return b.map((_, q) => 0.5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t ** 3));
}

/**
 * A round body along a spine in the plane x = 0. `list`: stations [y, z, half its width, its height over the spine, under it].
 * `at(s, a)`: the point of its skin at station `s` and angle `a` (0 is the left side, a quarter turn is up), with the way out (`n`)
 * and the way along (`t`). `shift` moves it aside.
 */
export function spine(list, shift = 0) {
  const mid = (s) => along(list, s), way = (s) => { const a = mid(s - 0.04), b = mid(s + 0.04), y = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(y, z) || 1; return [y / l, z / l]; };
  const point = (s, a, off = 0) => { const [y, z, w, up, low] = mid(s), [ty, tz] = way(s), h = Math.sin(a) > 0 ? up : low, x = Math.cos(a) * (w + off), k = Math.sin(a) * (h + off); return V(x + shift, y + tz * k, z - ty * k); };
  return {
    list, mid, point,
    at(s, a) { const e = 0.02, p = point(s, a), t = point(s + e, a).sub(point(s - e, a)).normalize(), r = point(s, a + e).sub(point(s, a - e)).normalize(), n = r.clone().cross(t).normalize(), c = mid(s); if (n.dot(p.clone().sub(V(shift, c[0], c[1]))) < 0) n.negate(); return { p, n, t, round: r }; },
    girth(s) { const [, , w, up, low] = mid(s); return Math.PI * (w + (up + low) / 2); },
  };
}

const C = new THREE.Color();
export class Skin {
  constructor() { this.group = new THREE.Group(); this.joints = []; this.rest = []; for (const k of ['at', 'normal', 'paint', 'own', 'more', 'which', 'weight', 'index', 'core']) this[k] = []; this.seed = 0; this.casts = false; }
  get size() { return this.at.length / 3; }
  /** All that `make` builds throws a shadow. */
  solid(make) { this.casts = true; make(); this.casts = false; }
  tri(...list) { (this.casts ? this.core : this.index).push(...list); }
  /** A joint at a place of the figure as it was first set up. Before anything is posed no joint is turned. */
  joint(parent, [x, y, z]) { const o = new THREE.Object3D(), n = this.joints.length, up = parent === null ? null : this.rest[parent]; o.position.set(x, y, z); if (up) { o.position.sub(up); this.joints[parent].add(o); } else this.group.add(o); this.joints.push(o); this.rest.push(V(x, y, z)); return n; }
  /** One corner. `bones`: [[joint, share], …]. `sheen`: 0 to 1 the first gleam, 1 to 2 the second; `long`: how far it can be ruffled. */
  corner(p, n, color, kind, u, v, bones, sheen = 0, long = 0, seed = 0) { this.at.push(p.x, p.y, p.z); this.normal.push(n.x, n.y, n.z); C.set(color); this.paint.push(C.r, C.g, C.b); this.own.push(kind, u, v, seed); this.more.push(sheen, long); for (let i = 0; i < 4; i += 1) { this.which.push(bones[i]?.[0] ?? 0); this.weight.push(bones[i]?.[1] ?? 0); } return this.size - 1; }

  /**
   * One feather or tuft. It grows at `p` along `dir`, its upper side looks along `up`; `bones` may be a function of the place along it.
   * `lean`: the narrow side of a flight feather (-1 or 1); `bend`: how far its tip bends down; `cup`: how round it is across.
   */
  blade({ p, dir, up, long, wide, color, tip = color, rows = 'short', kind = KIND.feather, bones, sheen = 0, lean = 0, bend = 0.12, cup = 0.5, ruffle = 0, seed = null }) {
    const d = dir.clone().normalize(), n = up.clone().addScaledVector(d, -up.dot(d)).normalize(), side = d.clone().cross(n), q = V(), m = V(), own = seed ?? ((this.seed += 0.381966) % 1), c = new THREE.Color(color), e = new THREE.Color(tip), half = wide / 2; let was = null;
    for (const v of ROWS[rows]) {
      const hue = C.copy(c).lerp(e, v).getHex(), b = typeof bones === 'function' ? bones(v) : bones; q.copy(p).addScaledVector(d, long * v).addScaledVector(n, -bend * long * v * v); m.copy(n).addScaledVector(d, bend * 2 * v);
      const now = [-1, 1].map((u) => this.corner(q.clone().addScaledVector(side, u * half * (1 + 0.36 * lean * u)).addScaledVector(n, -cup * 0.24 * half), m.clone().addScaledVector(side, u * cup).normalize(), hue, kind, u, v, b, sheen, ruffle * v, own));
      if (was) this.tri(was[0], was[1], now[0], now[0], was[1], now[1]); was = now;
    }
  }
  /** Any shape of three.js. `m`: where it goes; `uv`: (its corner, u, v) to [u, v]. */
  shape(g, m, color, kind, bones, { sheen = 0, uv = null, paint = null } = {}) {
    if (m) g.applyMatrix4(m); const p = g.getAttribute('position'), n = g.getAttribute('normal'), t = g.getAttribute('uv'), first = this.size, a = V(), b = V();
    for (let i = 0; i < p.count; i += 1) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(n, i); const [u, v] = uv ? uv(a, t.getX(i), t.getY(i)) : [t?.getX(i) ?? 0, t?.getY(i) ?? 0]; this.corner(a, b, paint ? paint(a, t?.getX(i), t?.getY(i)) : color, kind, u, v, typeof bones === 'function' ? bones(a, t?.getX(i), t?.getY(i)) : bones, sheen); }
    const flip = m && m.determinant() < 0, x = g.index ? g.index.array : [...Array(p.count).keys()]; for (let i = 0; i < x.length; i += 3) this.tri(first + x[i], first + x[i + (flip ? 2 : 1)], first + x[i + (flip ? 1 : 2)]); g.dispose();
  }
  /** The smooth body under the feathers. */
  loft(body, { from = 0, to = body.list.length - 1, rows = 14, across = 14, color, bones, kind = KIND.skin, sheen = 0, inset = 0 }) {
    const first = this.size; let far = 0, was = null; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= across; j += 1) { const s = mix(from, to, i / rows), a = (j / across) * Math.PI * 2, { p, n } = body.at(s, a), m = body.mid(s); if (!j) { if (was) far += Math.hypot(m[0] - was[0], m[1] - was[1]); was = m; } this.corner(p.addScaledVector(n, -inset), n, typeof color === 'function' ? color(s, a) : color, kind, kind === KIND.coat ? (j / across) * body.girth(s) : j / across, kind === KIND.coat ? far : i / rows, bones(s, a), sheen); }
    for (let i = 0; i < rows; i += 1) for (let j = 0; j < across; j += 1) { const a = first + i * (across + 1) + j, b = a + across + 1; this.tri(a, a + 1, b, b, a + 1, b + 1); }
  }
  /** A tube through points, each [x, y, z, radius]; `bones(k)`, k from 0 to 1 along it. */
  tube(list, { across = 7, color, kind = KIND.skin, bones, sheen = 0, flat = 1, lead: first_ = [1, 0, 0.01] }) {
    const pts = list.map(([x, y, z]) => V(x, y, z)), first = this.size, n = pts.length - 1, side = V(), up = V(), t = V(), q = V(); let lead = V(...first_), far = 0;
    pts.forEach((p, i) => { t.copy(pts[Math.min(n, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); side.copy(lead).addScaledVector(t, -lead.dot(t)).normalize(); lead = side.clone(); up.crossVectors(t, side); if (i) far += p.distanceTo(pts[i - 1]); for (let j = 0; j <= across; j += 1) { const a = (j / across) * Math.PI * 2; q.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a) * flat); this.corner(p.clone().addScaledVector(q, list[i][3]), q.clone().normalize(), typeof color === 'function' ? color(i / n, a) : color, kind, j / across, far, bones(i / n), sheen); } });
    for (let i = 0; i < n; i += 1) for (let j = 0; j < across; j += 1) { const a = first + i * (across + 1) + j, b = a + across + 1; this.tri(a, a + 1, b, b, a + 1, b + 1); }
  }
  /** A sheet of `rows` by `cols`: `fn(i, j)`, both 0 to 1, gives { p, n, color, u, v, bones }. */
  cloth(rows, cols, fn, kind = KIND.cloth) {
    const first = this.size; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { const c = fn(i / rows, j / cols); this.corner(c.p, c.n, c.color ?? '#ffffff', kind, c.u, c.v, c.bones); }
    for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = first + i * (cols + 1) + j, b = a + cols + 1; this.tri(a, a + 1, b, b, a + 1, b + 1); }
  }
  /** Rows of blades over a body, each row half a blade aside from the last. `gap(s)`: metres from row to row and side by side; `make(s, a, row, where)`: what a blade looks like, or nothing. `toward`: which way they lie along the spine. */
  cover(body, { from, to, gap, make, toward = -1 }) {
    let s = from, row = 0; const way = Math.sign(to - from); while ((to - s) * way > 0) {
      const [down, wide] = gap(s), many = Math.max(5, Math.round(body.girth(s) / wide));
      for (let j = 0; j < many; j += 1) {
        const a = ((j + (row % 2) * 0.5 + 0.16 * (((j * 0.618 + row * 0.37) % 1) - 0.5)) / many) * Math.PI * 2, spot = body.at(s, a), how = make(s, a, row, spot); if (!how) continue;
        const { p, n, t } = spot, lift = how.lift ?? 0.16, d = t.clone().multiplyScalar(toward * Math.cos(lift)).addScaledVector(n, Math.sin(lift)), up = n.clone().multiplyScalar(Math.cos(lift)).addScaledVector(t, -toward * Math.sin(lift)); if (how.turn) d.addScaledVector(n.clone().cross(t), how.turn).normalize(); if (how.fall) d.y -= how.fall; this.blade({ ...how, p: p.addScaledVector(n, how.off ?? 0), dir: d, up });
      }
      row += 1; const a = body.mid(s), b = body.mid(s + 0.05 * way), l = Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.05 || 0.1; s += (way * down) / l;
    }
  }
  /** All of it as one mesh on its joints. */
  finish(material) {
    const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', this.at, 3], ['normal', this.normal, 3], ['color', this.paint, 3], ['own', this.own, 4], ['more', this.more, 2], ['skinWeight', this.weight, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.which, 4)); const all = this.core.concat(this.index), core = this.core.length; g.setIndex(this.size > 65535 ? new THREE.Uint32BufferAttribute(all, 1) : new THREE.Uint16BufferAttribute(all, 1));
    this.group.updateMatrixWorld(true); const mesh = this.mesh = new THREE.SkinnedMesh(g, material); mesh.frustumCulled = false; mesh.userData.castShadow = true; mesh.userData.receiveShadow = true; mesh.onBeforeShadow = () => g.setDrawRange(0, core); mesh.onAfterShadow = () => g.setDrawRange(0, Infinity); this.group.add(mesh); mesh.bind(this.skeleton = new THREE.Skeleton(this.joints, this.rest.map((r) => new THREE.Matrix4().makeTranslation(-r.x, -r.y, -r.z))), new THREE.Matrix4());
    this.triangles = all.length / 3; this.shadow = core / 3; for (const k of ['at', 'normal', 'paint', 'own', 'more', 'which', 'weight', 'index', 'core']) this[k] = null; return mesh;
  }
}

/* ------------------------------------------------------------------- eyes -- */

const _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _e = new THREE.Euler();
/** An eye on `head`: the ball that looks about, two lights in it that stay, a rosy rim, two lids, and the line of a glad eye. `o`: 1 for the left, -1 for the right; `out`, `up`: where it looks at rest. */
export function eyeOf(S, head, { at: [x, y, z], r, out, up }, o, { iris = '#f0700a', lid, rim, line = '#2a0d06', wide = 1, fine = true }) {
  const at = [o * x, y, z], half = Math.PI * 0.6, look = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-up, o * out, 0, 'YXZ')), put = (g) => g.applyMatrix4(look), spot = new THREE.Matrix4().makeTranslation(...at), e = { o, out: new THREE.Quaternion().setFromRotationMatrix(look), ball: S.joint(head, at), lid: S.joint(head, at), low: S.joint(head, at), smile: S.joint(head, at) };
  S.shape(put(new THREE.SphereGeometry(r, fine ? 18 : 14, fine ? 8 : 6, 0, Math.PI * 2, 0, half).rotateX(Math.PI / 2)), spot, iris, KIND.eye, [[e.ball, 1]], { uv: (p, u, v) => [u, ((1 - v) * half) / (1.12 * wide)] });
  // One clear light, and a small one across from it: they stay where they are when it looks about.
  for (const [a, b, size] of [[-0.24 * o - 0.12, 0.36, 0.225], [0.3 * o, -0.26, 0.09]]) S.shape(put(new THREE.CircleGeometry(size * r, fine ? 14 : 10).translate(0, 0, r * 1.012).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-b, a, 0, 'YXZ')))), spot, '#ffffff', KIND.glint, [[head, 1]]);
  S.shape(put(new THREE.TorusGeometry(r * 0.96, r * 0.15, fine ? 5 : 4, fine ? 20 : 15).translate(0, 0, r * 0.3)), spot, rim, KIND.comb, [[head, 1]]);
  { const list = Array.from({ length: 11 }, (_, i) => { const k = i / 5 - 1, a = k * 0.95, b = 0.3 - 0.66 * k * k, q = r * 1.1, p = V(Math.sin(a) * Math.cos(b) * q, Math.sin(b) * q, Math.cos(a) * Math.cos(b) * q).applyMatrix4(look); return [at[0] + p.x, at[1] + p.y, at[2] + p.z, r * 0.125 * Math.sqrt(1 - 0.86 * k * k)]; }); S.tube(list, { across: fine ? 5 : 4, color: line, bones: () => [[e.smile, 1]], kind: KIND.skin }); }
  for (const [joint, top, q] of [[e.lid, 1, 1.07], [e.low, -1, 1.045]]) { const g = new THREE.SphereGeometry(r * q, fine ? 16 : 13, fine ? 6 : 5, 0, Math.PI * 2, 0, Math.PI / 2); if (top < 0) g.rotateX(Math.PI); S.shape(put(g), spot, lid, KIND.lid, [[joint, 1]], { uv: (p, u, v) => [u, top > 0 ? 1 - v : 0.5] }); }
  return e;
}
/** How an eye is at this moment. Open: the lids far apart (`sleepy` lets the upper one down). Glad: they meet high, under a line like a hill. Blink: they meet low. Sad: the upper one comes down a little at the outer side. */
export function lids(J, e, { blink = 0, glad = 0, sad = 0, sleepy = 0, eyeX = 0, eyeY = 0 }, open = 1.24) {
  J[e.ball].rotation.set(-clamp(eyeY, -0.4, 0.4), clamp(eyeX, -0.5, 0.5), 0); const shut = clamp01(blink), g = clamp01(glad) * (1 - shut), top = mix(mix(open - 0.34 * sad - 0.7 * sleepy, 0.24, g), -0.3, shut), low = mix(mix(-1.02, 0.44, g), -0.34, shut); J[e.low].scale.setScalar(1 + 0.05 * g);
  J[e.smile].scale.setScalar(g > 0.55 ? smooth((g - 0.55) / 0.35) : 0.0001); for (const [n, a, r] of [[e.lid, top, sad * 0.34 * -e.o], [e.low, low, 0]]) { _q.setFromEuler(_e.set(-a, 0, r, 'ZXY')); J[n].quaternion.copy(e.out).multiply(_q).multiply(_r.copy(e.out).invert()); }
}

/* ------------------------------------------------------------------ limbs -- */

const _d = V(), _p = V(), _E = V(), _x = V(), _y = V(), _z = V(), _m = new THREE.Matrix4(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
/** Turned so that what hung down (-y) runs along `down`, and its front looks as nearly as can be along `front`. */
const hung = (down, front, out) => { _y.copy(down).negate().normalize(); _z.copy(front).addScaledVector(_y, -front.dot(_y)).normalize(); _x.crossVectors(_y, _z); return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); };
/** A leg of two parts that was built hanging down. `from`, `to`: where it begins and where its foot is; `pole`: to which side it bends; `front`: which side of it is its front when it bends so (1 or -1); `parent`: how what carries it is turned; `sole`: how the foot stands. All in the space of the figure. */
export function limb(J, [a, b, c], from, to, L1, L2, pole, front, parent, sole) {
  _d.subVectors(to, from); const far = clamp(_d.length(), Math.abs(L1 - L2) + 0.03, L1 + L2 - 0.002); _d.normalize(); _p.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_p.lengthSq() < 1e-6) _p.set(0, 0, 1); _p.normalize(); const along_ = (L1 * L1 - L2 * L2 + far * far) / (2 * far), h = Math.sqrt(Math.max(0, L1 * L1 - along_ * along_)); _E.copy(from).addScaledVector(_d, along_).addScaledVector(_p, h);
  const f = _p.clone().multiplyScalar(front), end = from.clone().addScaledVector(_d, far); hung(_E.clone().sub(from), f, _qa); hung(end.clone().sub(_E), f, _qb); J[a].quaternion.copy(parent).invert().multiply(_qa); J[b].quaternion.copy(_qa).invert().multiply(_qb); J[c].quaternion.copy(_qb).invert().multiply(sole); return end;
}

/**
 * The one material of feathers, fur, beak, legs, eyes, lids and cloth. Give each figure its own, for `ruffle` is its own.
 * `gleam`: the two colours its sheen turns between, and a second pair for the tail; `deep`: how dark a feather is where the next lies over it.
 */
export function plumage({ gleam = ['#ff7a2a', '#ffd070'], tail = ['#0c7a5a', '#5a2a9a'], deep = 0.5 } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.FrontSide, alphaToCoverage: true, ...SOLID }), hue = (c) => ({ value: new THREE.Color(c) }), uniforms = m.userData.uniforms = { ruffle: { value: 0 }, shiver: { value: 0 }, dust: { value: 0 }, wet: { value: 0 }, gleamA: hue(gleam[0]), gleamB: hue(gleam[1]), tailA: hue(tail[0]), tailB: hue(tail[1]), deep: { value: deep } };
  m.userData.leafFinished = true;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 own; attribute vec2 more; varying vec4 vOwn; varying float vSheen; varying vec3 vRest; uniform float ruffle; uniform float shiver;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = own; vSheen = more.x; vRest = position; transformed += objectNormal * more.y * (ruffle + shiver * sin(own.w * 40.0 + position.y * 30.0));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vOwn; varying float vSheen; varying vec3 vRest; uniform float dust; uniform float wet; uniform float deep; uniform vec3 gleamA; uniform vec3 gleamB; uniform vec3 tailA; uniform vec3 tailB; float glossy; float wetEye; int kind;
float grain(vec3 p) { return fract(sin(dot(floor(p), vec3(12.99, 78.23, 37.7))) * 43758.5); }
float vein(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = fract(sin(dot(i, vec2(12.99, 78.23))) * 43758.5), b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(12.99, 78.23))) * 43758.5), c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(12.99, 78.23))) * 43758.5), d = fract(sin(dot(i + 1.0, vec2(12.99, 78.23))) * 43758.5); return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float u = vOwn.y, v = vOwn.z, own = vOwn.w, across = abs(u); kind = int(vOwn.x + 0.5); glossy = 0.62; wetEye = 0.0;
if (kind == 1 || kind == 11) {
  // A blade of the body is a small patch of plumage: feathers in rows, the upper ones over the lower ones, round on the breast, long and narrow on the neck.
  bool slim = kind == 11; float cols = slim ? 2.0 : 2.0, best = -1.0, dim = 1.0, id = 0.0; vec2 at = vec2(0.0); const int R = 3; float rows0 = slim ? 2.0 : 3.0;
  for (int q = 0; q < R; q += 1) { float r = float(q); if (r > rows0 - 0.5 || best > 0.0) break; float x = u + 1.0, off = mod(r + floor(own * 2.0), 2.0), hold = -9.0;
    for (int n = 0; n <= 1; n += 1) { if (off > 0.5 && n > 0) break; float k = float(n), mid0 = off > 0.5 ? 1.0 : 0.54 + 0.92 * k, i = fract(sin((k * 3.17 + r * 7.31 + own * 53.0) * 12.9898) * 43758.5), tip = (r + 0.92 + 0.3 * (i - 0.5)) / rows0, long_ = (slim ? 1.25 : 1.7) / rows0, vv = (v - tip + long_) / long_; if (vv < 0.0 || vv > 1.06) continue; float uu = (x - mid0 - 0.16 * (i - 0.5)) / (slim ? 0.5 : 0.62); uu += 0.1 * (i - 0.5) * vv;
      float half_ = slim ? mix(0.8, 1.0, smoothstep(0.0, 0.3, vv)) * pow(max(0.0, 1.0 - pow(min(1.0, vv), 2.4)), 0.7) : sqrt(max(0.0, 1.0 - pow(max(0.0, (min(1.0, vv) - 0.3) / 0.7), 2.1))); float e = half_ - abs(uu); if (r < 0.5 && v < 0.35) e = max(e, 0.5);
      float away = fwidth(v) * 14.0, soft = clamp(1.3 - away, 0.0, 1.0); e += (0.26 * (vein(vec2(uu * 8.0 + i * 40.0, vv * 5.0 + i * 9.0)) - 0.5) + 0.1 * (vein(vec2(uu * 23.0 + i * 70.0, vv * 7.0)) - 0.5)) * smoothstep(0.35, 0.9, vv) * soft;
      if (e > hold) { hold = e; if (e > 0.0) { at = vec2(uu, vv); id = i; } } }
    if (hold > 0.0) best = hold; else dim = min(dim, smoothstep(-0.05, 0.75, -hold)); }
  float edge = max(fwidth(best), 0.06) * 1.5; diffuseColor.a = clamp(best / edge + 0.5, 0.0, 1.0); if (best < 0.0 || abs(u) > 0.985 || diffuseColor.a < 0.12) discard;
  float barb = vein(vec2(at.x * 9.0 + id * 31.0, at.y * 2.4 - abs(at.x) * 1.4 + id * 17.0)), fine = vein(vec2(at.x * 26.0 + id * 11.0, at.y * 4.0 - abs(at.x) * 3.0)), lace = smoothstep(0.5, 0.0, best) * smoothstep(0.45, 0.9, at.y), quill = smoothstep(0.12, 0.0, abs(at.x)) * (1.0 - at.y);
  vec3 c = diffuseColor.rgb * (slim ? vec3(0.86, 0.72, 0.6) : vec3(0.62, 0.48, 0.44)) * mix(0.8, 1.2, id) * mix(mix(deep, 1.0, 0.25), 1.0, smoothstep(0.1, 0.85, at.y)) * mix(0.62, 1.0, dim) * (0.86 + 0.2 * barb + 0.12 * fine);
  if (slim) { c = mix(c, c * vec3(0.42, 0.26, 0.2), 0.55 * smoothstep(0.42, 0.08, abs(at.x)) * smoothstep(0.05, 0.4, at.y) * smoothstep(1.0, 0.6, at.y)); c += c * 0.45 * lace; glossy = 0.4; } else { c += c * vec3(0.5, 0.36, 0.24) * lace + c * 0.12 * quill; glossy = 0.5; }
  diffuseColor.rgb = c;
} else if (kind == 8 || kind == 9) {
  // The outline: a round tip, a pointed one on the neck; the barbs part a little at the end.
  float half_, e; half_ = kind == 8 ? mix(0.55, 1.0, smoothstep(0.0, 0.3, v)) * sqrt(max(0.0, 1.0 - pow(max(0.0, (v - 0.62) / 0.38), 2.6))) : mix(0.72, 1.0, smoothstep(0.0, 0.45, v)) * (kind == 9 ? pow(max(0.0, 1.0 - pow(max(0.0, (v - 0.3) / 0.7), 1.9)), 0.8) : sqrt(max(0.0, 1.0 - pow(max(0.0, (v - 0.42) / 0.58), 2.3))));
  float many = kind == 8 ? 58.0 : kind == 9 ? 9.0 : 21.0, line = v * many - across * (kind == 8 ? 3.4 : 2.4) + own * 7.0, fine = clamp(1.5 - fwidth(line) * 1.7, 0.0, 1.0), barb = mix(0.5, 0.5 + 0.5 * sin(line * 6.283), fine); half_ *= smoothstep(-0.03, 0.14, v); e = half_ - across; e += ((kind == 8 ? 0.026 : kind == 9 ? 0.13 : 0.03) * (barb - 0.5) + 0.07 * sin(line * 0.9 + own * 40.0) * sin(line * 0.37 + own * 9.0)) * smoothstep(0.35, 1.0, v) * fine;
  diffuseColor.a = clamp(e / max(fwidth(e), 0.0001) + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.12) discard;
  float quill = smoothstep(0.07 + fwidth(u), 0.0, across) * (1.0 - v * 0.7), lace = smoothstep(0.42, 0.06, e) * smoothstep(0.2, 0.6, v), under = smoothstep(kind == 8 ? -0.2 : 0.02, kind == 8 ? 0.35 : 0.62, v), down = vein(vec2(u * 9.0 + own * 60.0 + v * 1.5, v * 2.2 + own * 17.0)); vec3 c = diffuseColor.rgb * vec3(0.68, 0.55, 0.5) * (kind == 8 ? 1.0 : 0.88 + 0.26 * down);
  if (kind == 9) { c *= mix(0.62 + 0.45 * deep, 1.0, under) * (0.97 + 0.06 * barb) * (0.9 + 0.2 * own); glossy = 0.6; }
  else { c *= mix(deep, 1.0, under) * (kind == 8 ? 0.94 + 0.12 * barb : 0.985 + 0.03 * barb) * (0.86 + 0.28 * own); c += c * ((kind == 8 ? 0.35 : 0.26) * lace * under + 0.35 * quill); glossy = kind == 8 ? 0.44 : 0.5; glossy += (kind == 8 ? 0.1 : 0.03) * (barb - 0.5); }
  diffuseColor.rgb = c;
} else if (kind == 2) {
  float s = vein(vec2(u * 26.0, v * 60.0)); diffuseColor.rgb *= 0.86 + 0.2 * s; glossy = 0.3 + 0.12 * s;
} else if (kind == 3) {
  float ring = fract(v * 40.0), edge = smoothstep(0.0, 0.2, ring) * smoothstep(1.0, 0.75, ring); diffuseColor.rgb *= 0.62 + 0.46 * edge; glossy = 0.45;
} else if (kind == 4) {
  // The eye: v runs from the middle (0) out. Its iris has the colour of the paint, lighter below, with fine rays.
  float w = max(fwidth(v), 0.004), ray = 0.86 + 0.22 * sin(u * 6.283 * 31.0) * sin(u * 6.283 * 7.0 + 1.0); vec3 iris = diffuseColor.rgb * mix(0.62, 1.25, smoothstep(0.46, 0.8, v)) * ray, white = vec3(0.2, 0.09, 0.035); iris *= mix(1.0, 0.25, smoothstep(0.78, 0.9, v));
  vec3 c = mix(vec3(0.004, 0.003, 0.003), iris, smoothstep(0.5 - w, 0.5 + w, v)); c = mix(c, white, smoothstep(0.9 - w, 0.9 + w, v)); diffuseColor.rgb = c; glossy = 0.07; wetEye = 1.0;
} else if (kind == 5) { float lash = smoothstep(0.9, 0.93, v), fold = vein(vec2(u * 60.0, v * 22.0)); diffuseColor.rgb *= mix(0.8 + 0.25 * fold, 0.05, lash); glossy = 0.6;
} else if (kind == 6) {
  // A tuft: strands of unlike length, thinner to the tip.
  float n = 5.0, x = (u + 1.0) * 0.5 * n + 0.35 * sin(v * 3.0 + own * 20.0) * v, strand = floor(x), r = fract(sin(strand * 12.7 + own * 91.0) * 437.5), f = abs(fract(x) - 0.5) * 2.0, thick = 1.05 - pow(v / (0.55 + 0.45 * r), 1.7), e = thick - f; if (strand < 0.0 || strand > n - 0.5) e = -1.0;
  diffuseColor.a = clamp(e / max(fwidth(e), 0.0001) + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.12) discard; diffuseColor.rgb *= (0.6 + 0.5 * smoothstep(0.0, 0.75, v)) * (0.84 + 0.3 * r) * (0.9 + 0.18 * own); glossy = 0.8;
} else if (kind == 13) {
  // The coat under the tufts: short hair that lies along the body. u, v are metres.
  float fade = clamp(1.6 - fwidth(u * 90.0) * 1.2, 0.0, 1.0), a = vein(vec2(u * 190.0, v * 24.0)), b = vein(vec2(u * 90.0 + 3.0 * a, v * 13.0)), h = mix(0.5, a * 0.6 + b * 0.4, fade); diffuseColor.rgb *= 0.72 + 0.5 * h; glossy = 0.8;
} else if (kind == 7) { float s = vein(vRest.zy * 95.0 + vRest.x * 40.0), p = vein(vRest.yz * 28.0); diffuseColor.rgb *= 0.76 + 0.2 * s + 0.12 * p; glossy = 0.62 + 0.14 * s;
} else if (kind == 14) { float s = vein(vRest.xy * 170.0); diffuseColor.rgb *= 0.8 + 0.3 * s; glossy = 0.22 + 0.12 * s;
} else if (kind == 12) {
  // Cotton with a check, white threads across blue ones.
  vec2 q = vec2(u, v) * 34.0, w = fwidth(q) + 0.0001, s = abs(fract(q) - 0.5) * 2.0; vec2 k = smoothstep(vec2(0.5) - w, vec2(0.5) + w, s); vec3 c = mix(vec3(0.03, 0.09, 0.34), vec3(0.86, 0.87, 0.84), (k.x + k.y) * 0.5); vec2 t = q * 9.0; float weave = 0.5 + 0.5 * sin(t.x * 6.283) * sin(t.y * 6.283) * clamp(1.4 - fwidth(t.x) * 1.4, 0.0, 1.0); diffuseColor.rgb *= c * (0.86 + 0.2 * weave); glossy = 0.86; }
if (dust > 0.0) { /* flour: on the tip of the beak, and one dab on the breast */ float f = vein(vRest.xy * 60.0 + vRest.z * 41.0), dab = 0.0; if (kind == 2) dab = smoothstep(0.492, 0.51, vRest.z + 0.012 * (f - 0.5)); else if (kind == 1 || kind == 8 || kind == 9 || kind == 11) dab = 0.85 * smoothstep(0.105, 0.045, length((vRest - vec3(0.09, 0.7, 0.36)) * vec3(1.0, 1.0, 0.55)) + 0.035 * (f - 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.82, 0.74), dust * dab); }
glossy = mix(glossy, 0.2, wet * step(0.5, vOwn.x) * (1.0 - wetEye));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(glossy, 0.05, 1.0);')
      .replace('#include <opaque_fragment>', `{
  vec3 look = normalize(vViewPosition), sun = directionalLights[0].direction, mid = normalize(sun + look); float nh = clamp(dot(normal, mid), 0.0, 1.0), nv = clamp(dot(normal, look), 0.0, 1.0);
  float lit = dot(reflectedLight.directDiffuse, vec3(0.333)) / max(0.004, dot(diffuseColor.rgb, vec3(0.333))), sky = 0.5 + 0.5 * normalize((vec4(normal, 0.0) * viewMatrix).xyz).y; bool soft = kind == 1 || kind == 8 || kind == 9 || kind == 11 || kind == 6 || kind == 13;
  if (soft) outgoingLight -= reflectedLight.indirectSpecular * 0.7 + reflectedLight.directSpecular * 0.6;
  if (vSheen > 0.01) {
    float much = vSheen > 1.0 ? vSheen - 1.0 : vSheen, turn = nh * 1.1 + 0.5 * (vOwn.w - 0.5) + 0.3 * nv; vec3 hue = vSheen > 1.0 ? mix(tailB, tailA, smoothstep(0.7, 1.15, turn)) : mix(gleamA, gleamB, smoothstep(0.75, 1.3, turn));
    outgoingLight += much * hue * (pow(nh, 7.0) * min(lit, 1.4) * 0.3 + 0.03 * sky * sky + 0.05 * pow(1.0 - nv, 2.5) * sky);
  }
  outgoingLight += diffuseColor.rgb * pow(1.0 - nv, 3.0) * min(1.0, lit) * (1.0 - wetEye) * (soft ? 0.5 : 0.2);
  // Thin red skin lets some light through.
  if (kind == 7) outgoingLight = outgoingLight * 0.9 + diffuseColor.rgb * vec3(1.0, 0.2, 0.12) * 0.1 * (0.4 + sky);
  if (kind == 10) outgoingLight = vec3(1.5, 1.46, 1.4);
  if (wetEye > 0.5) outgoingLight = outgoingLight * 0.92 + diffuseColor.rgb * 0.35 * smoothstep(0.2, -0.6, normal.y);
}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'fasal-plumage'; return m;
}
