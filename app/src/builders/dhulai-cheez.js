/**
 * THE THINGS of "Sort by colour" (dhulai.js) that are hard: the enamel tubs with their water, the bucket, the ball, the mug, the pegs on the line, the small cart. Each
 * stands on 0 in its own space and is one mesh of its colour (and one of bare wood or wire). Registers nothing.
 */
import { TAU, clamp01, mix, shady, some } from './dhulai-stuff.js';
import { Pile, V, at, ball, beam, joined, lathe, rod } from './dhulai-karigar.js';
import { RANG, enamel, linear, rang } from './dhulai-rang.js';
import { Satah } from './dhulai-paani.js';

/** The same numbers as in tools/build/dhulai-kapda.js, where the cloth falls over this rim. */
export const TUB = { R: 0.258, foot: 0.205, high: 0.315, rim: 0.016, water: 0.205, r: (y) => mix(0.205, 0.258, clamp01(y / 0.315)) };
const plain = (g) => { const o = g.index ? g.toNonIndexed() : g; if (!o.attributes.uv) o.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(o.attributes.position.count * 2), 2)); return o; };
/** Several shapes, one mesh. */
const one = (list, stuff, casts = true) => shady(new THREE.Mesh(joined(list.map(([g, m]) => { const o = plain(g); if (m) o.applyMatrix4(m); return o; })), stuff), casts);
const bare = () => rang(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, envMapIntensity: 0.7 }), 'bare');

export class Tub {
  constructor(on, colour) {
    this.colour = colour; const C = RANG[colour], T = TUB, g = this.group = new THREE.Group(); on.add(g); this.stuff = enamel(C.main, { red: [[-0.9, 0.322, 0.007], [0.55, 0.030, 0.006]], blue: [[0.75, 0.322, 0.006]], yellow: [[-0.62, 0.026, 0.007], [2.6, 0.32, 0.008]], green: [[-0.8, 0.322, 0.006]] }[colour], { inside: C.light }); const roll = []; for (let i = 0; i <= 7; i += 1) { const a = -Math.PI * 0.55 + (i / 7) * Math.PI * 1.75; roll.push([T.R + T.rim * Math.cos(a), T.high + T.rim * Math.sin(a)]); }
    const out = lathe([[0, 0.012], [0.17, 0.012], [T.foot - 0.012, 0.008], [T.foot - 0.004, 0], [T.foot + 0.004, 0.004], [T.foot + 0.004, 0.022], [T.r(0.03), 0.03], [T.r(0.115), 0.115], [T.r(0.12) + 0.006, 0.124], [T.r(0.13) + 0.006, 0.134], [T.r(0.145), 0.144], [T.r(0.22), 0.22], [T.r(0.29) - 0.001, 0.29], ...roll, [T.R - 0.012, T.high - 0.012], [T.foot - 0.012, 0.03], [0, 0.02]], 28);
    const loop = (a) => [rod([[-0.055, -0.004, 0.0], [-0.055, 0.003, 0.018], [-0.040, -0.012, 0.036], [0, -0.018, 0.042], [0.040, -0.012, 0.036], [0.055, 0.003, 0.018], [0.055, -0.004, 0.0]], 0.0075, { n: 6, steps: 12 }), at(Math.sin(a) * (T.r(0.255) - 0.002), 0.252, Math.cos(a) * (T.r(0.255) - 0.002), 0, a)]; this.mesh = one([[out], loop(-Math.PI / 2 - 0.30), loop(Math.PI / 2 + 0.75)], this.stuff, false); g.add(this.mesh); { /* its shadow is that of a plain round vessel */ const s = new THREE.CylinderGeometry(T.R + T.rim, T.foot, T.high + T.rim, 22, 1, true); s.translate(0, (T.high + T.rim) / 2, 0); this.dark = shady(new THREE.Mesh(s, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })), true, false); s.setDrawRange(0, 0); this.dark.onBeforeShadow = () => s.setDrawRange(0, Infinity); this.dark.onAfterShadow = () => s.setDrawRange(0, 0); g.add(this.dark); }
    this.water = new Satah(on); const c = linear(C.light); this.tint = [c.r * 0.55 + 0.04, c.g * 0.55 + 0.05, c.b * 0.55 + 0.06]; this.at = [0, 0, 0];
  }
  /** `at` where it stands, `tilt` how it rocks, `rings` [[x, z, age], …] from its middle, `foam` 0 to 1. */
  show({ at: p, rock = [0, 0], rings = [], shake = 0.12, foam = 0.3, glow = 0, water = true, cover = 0 }) { this.group.visible = true; this.at = p; this.group.position.set(...p); this.group.rotation.set(rock[0], 0, rock[1]); this.stuff.userData.own.glow.value = glow; this.stuff.userData.own.cover.value = cover; if (water) this.water.show({ at: [p[0], p[1] + TUB.water, p[2]], r: TUB.r(TUB.water) - 0.0125, rings, shake, deep: 0.25, foam, tint: this.tint }); else this.water.hide(); }
  hide() { this.group.visible = false; this.water.hide(); }
  remove() { this.mesh.geometry.dispose(); this.dark.geometry.dispose(); this.dark.material.dispose(); this.stuff.dispose(); this.water.remove(); }
}

/** Something stiff that is carried by a matrix. */
class Cheez { constructor(on) { this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; this.group.visible = false; on.add(this.group); this.bin = []; } put(m) { this.group.visible = true; this.group.matrix.copy(m); this.group.matrixWorldNeedsUpdate = true; } add(m) { this.group.add(m); this.bin.push(m.geometry, m.material); return m; } hide() { this.group.visible = false; } glow(k) { for (const b of this.bin) if (b.userData?.own) b.userData.own.glow.value = k; } wet(k) { for (const b of this.bin) if (b.userData?.own) b.userData.own.wetness.value = k; } remove() { for (const b of this.bin) b.dispose(); } }

/** A bucket of enamelled iron, 30 cm, with a bail of wire and a grip of wood. `mid`: half its height, about which it rolls. */
export const BALTI = { R: 0.152, foot: 0.108, high: 0.30, mid: 0.15 };
export class Balti extends Cheez {
  constructor(on, colour = 'blue') {
    super(on); const C = RANG[colour], { R, foot, high } = BALTI, r = (y) => mix(foot, R, clamp01(y / high)), roll = []; for (let i = 0; i <= 8; i += 1) { const a = -Math.PI * 0.55 + (i / 8) * Math.PI * 1.75; roll.push([R + 0.008 * Math.cos(a), high + 0.008 * Math.sin(a)]); } const rib = (y) => [[r(y - 0.012), y - 0.012], [r(y) + 0.0045, y - 0.004], [r(y) + 0.0045, y + 0.004], [r(y + 0.012), y + 0.012]];
    const body = lathe([[0, 0.014], [foot - 0.012, 0.014], [foot - 0.007, 0], [foot + 0.003, 0], [foot + 0.004, 0.016], [r(0.03), 0.03], ...rib(0.085), ...rib(0.215), [r(0.28), 0.28], ...roll, [R - 0.007, high - 0.008], [r(0.1) - 0.006, 0.1], [foot - 0.004, 0.024], [0, 0.022]], 30), ear = (s) => [beam(0.012, 0.05, 0.044, 0.005), at(s * (R + 0.001), high - 0.026, 0)]; this.stuff = enamel(C.main, [[-0.55, high + 0.003, 0.005], [0.7, 0.012, 0.004]], { inside: C.light }); this.add(one([[body], ear(1), ear(-1)], this.stuff));
    this.bail = new THREE.Group(); this.bail.position.y = high - 0.018; const w = R + 0.012, P = new Pile(), arc = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (i / 12); return [Math.cos(a) * w, Math.sin(a) * w * 1.0, 0]; }); P.add('bare', rod([[w - 0.016, 0, 0], ...arc, [-w + 0.016, 0, 0]], 0.0048, { n: 7, steps: 40 }), null, '#8d8880'); P.add('bare', rod([[-0.052, w - 0.005, 0], [-0.03, w + 0.001, 0], [0, w + 0.003, 0], [0.03, w + 0.001, 0], [0.052, w - 0.005, 0]], (k) => 0.0125 + 0.0025 * Math.sin(Math.PI * k), { n: 10, steps: 12 }), null, '#b89470'); const b = bare(), m = P.build(this.bail, { bare: b }).bare; this.bin.push(m.geometry, b); this.group.add(this.bail);
  }
  /** `lean`: how far the bail has fallen to one side (0 upright). */
  show(m, lean = 0) { this.put(m); this.bail.rotation.x = lean; }
}
/** A rubber ball, 24 cm, of eight soft panels. */
export const GEND = 0.12;
export class Gend extends Cheez {
  constructor(on, colour = 'red') { super(on); const C = RANG[colour]; const m = rang(new THREE.MeshStandardMaterial({ color: linear(C.main), roughness: 0.34, envMapIntensity: 0.45 }), 'gend', { uniforms: { light1: { value: linear(C.light) }, deep1: { value: linear(C.deep) } }, head: 'uniform vec3 light1, deep1;', colour: '{ /* four light panels, four deep ones, a cap at each end; soft where they meet */ vec3 n = normalize(vOwn); float a = atan(n.x, n.z), w = sin(a * 4.0) * length(n.xz), e = fwidth(w) + 0.03; diffuseColor.rgb = mix(deep1 * 1.12, light1, smoothstep(-e, e, w)); float c = abs(n.y); diffuseColor.rgb = mix(diffuseColor.rgb, diffuse, smoothstep(0.90 - fwidth(c), 0.90 + fwidth(c), c)); diffuseColor.rgb *= 0.96 + 0.06 * texture2D(lumps, vOwn.xy * 5.0).r; }' }); this.add(shady(new THREE.Mesh(new THREE.SphereGeometry(GEND, 30, 16), m))); m.shadowSide = THREE.FrontSide; /* so that its shadow begins where it touches the stone */ }
}
/** An enamel mug, 14 cm, with a broad handle. */
export const MAG = { R: 0.070, high: 0.135 };
export class Mag extends Cheez {
  constructor(on, colour = 'green') { super(on); const C = RANG[colour], { R, high } = MAG, roll = []; for (let i = 0; i <= 8; i += 1) { const a = -Math.PI * 0.55 + (i / 8) * Math.PI * 1.75; roll.push([R + 0.0045 * Math.cos(a), high + 0.0045 * Math.sin(a)]); } const body = lathe([[0, 0.006], [R - 0.012, 0.006], [R - 0.008, 0], [R - 0.003, 0.002], [R - 0.001, 0.012], [R, 0.03], [R, 0.1], [R, high - 0.004], ...roll, [R - 0.004, high - 0.006], [R - 0.005, 0.02], [R - 0.012, 0.012], [0, 0.011]], 28), hand = rod([[R - 0.004, high - 0.024, 0], [R + 0.022, high - 0.018, 0], [R + 0.047, high - 0.036, 0], [R + 0.050, high - 0.066, 0], [R + 0.034, 0.040, 0], [R - 0.003, 0.028, 0]], 0.0082, { n: 10, steps: 26 }); hand.applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 1.35)); this.add(one([[body], [hand]], enamel(C.main, [[-0.5, high + 0.001, 0.0032]], { inside: C.light }))); }
}
/** Wooden pegs on the line, and the cart that brings the green tub; plain wood. */
export class Lakdi {
  constructor(on, wood) { this.wood = wood; this.pegs = [0, 1].map(() => { const g = new THREE.Group(), P = new Pile({ wood: 1.5 }); for (const s of [-1, 1]) P.add('wood', beam(0.011, 0.062, 0.010, 0.003), at(s * 0.0002, 0.006, s * 0.0085, s * 0.10), '#e6d2b4', { along: 'y' }); P.add('wood', rod([[-0.008, 0.012, 0], [0.008, 0.012, 0]], 0.0075, { n: 7, steps: 1 }), null, '#a59a8c'); P.build(g, { wood }); on.add(g); g.visible = false; return g; });
    const c = this.cart = new THREE.Group(), P = new Pile({ wood: 1.5 }); on.add(c); c.visible = false; c.rotation.y = Math.PI / 2; for (let i = 0; i < 4; i += 1) P.add('wood', beam(0.46, 0.022, 0.108, 0.006), at(0, 0.139, -0.168 + i * 0.112), ['#d8c0a0', '#cbb292', '#dcc6a8', '#d0b898'][i], { along: 'x' }); for (const s of [-1, 1]) P.add('wood', beam(0.42, 0.035, 0.03, 0.006), at(0, 0.112, s * 0.14), '#b99c7c', { along: 'x' }); P.build(c, { wood }); this.wheels = [[-0.15, 0.2], [0.15, 0.2], [-0.15, -0.2], [0.15, -0.2]].map(([x, z]) => { const w = new THREE.Group(), Q = new Pile({ wood: 1.5 }); Q.add('wood', new THREE.CylinderGeometry(0.07, 0.07, 0.03, 20).rotateX(Math.PI / 2), null, '#c9ad8a'); Q.add('wood', new THREE.CylinderGeometry(0.022, 0.022, 0.044, 10).rotateX(Math.PI / 2), null, '#8f7760'); for (let i = 0; i < 4; i += 1) Q.add('wood', beam(0.016, 0.11, 0.036, 0.004), at(0, 0, 0, 0, 0, (i / 4) * Math.PI), '#a58a6c', { along: 'y' }); Q.build(w, { wood }); w.position.set(x, 0.07, z); c.add(w); return w; });
  }
  peg(i, p, turn, open = 0) { const g = this.pegs[i]; g.visible = Boolean(p); if (p) { g.position.set(...p); g.rotation.set(open * 0.5, turn, 0); } }
  rolls(p, far = 0) { this.cart.visible = Boolean(p); if (p) { this.cart.position.set(...p); for (const w of this.wheels) w.rotation.z = far / 0.07; } }
  remove() { for (const g of [...this.pegs, this.cart]) g.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); }
}
export { TAU, V, ball, some };
