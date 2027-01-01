/**
 * The great model of a child's teeth in "Our teeth" (muskaan.js): twenty milk teeth of glazed porcelain in soft pink gums, on a stand of brass; it opens and shuts. (namoona: model.)
 *
 * Shapes: tools/build/muskaan-jabda.js (textures/muskaan_jabda.bin), in millimetres. Each jaw is one mesh; a corner knows to which tooth it belongs (`which`), so that single teeth
 * can light up, wear foam, be dull or gleam (`light`, `foam`, `dull`: twenty numbers each, upper jaw first, from their left back tooth round to their right one). The first milk tooth
 * on their left can wobble, fall and make room for the large new one (`milk`). Registers nothing.
 */
import { inHouse } from './muskaan-dhoop.js';
import { clamp01, lists, mix, patch, quiet, shady, smooth } from './muskaan-stuff.js';

/** Metres for one millimetre of the model, so that its arch is as wide as an open hand is long. */
export const MM = 0.0122;
/** How far its foot stands under its middle, in millimetres. */
export const FOOT_LOW = 27;
/** Which number a tooth has: jaw 'up' or 'low', side 1 (their left) or -1, `i` 0 the middle to 4 the last. */
export const numberOf = (jaw, m, i) => (jaw === 'up' ? 0 : 10) + (m > 0 ? 4 - i : 5 + i);
/** The incisors and the pointed ones; and the broad ones at the back. */
export const FRONT = [2, 3, 4, 5, 6, 7, 12, 13, 14, 15, 16, 17], BACK = [0, 1, 8, 9, 10, 11, 18, 19];
const HINGE = [0, 1.0, -41], REST_Y = 7.0;

function porcelain() {
  const u = { light: { value: new Float32Array(20) }, foam: { value: new Float32Array(20) }, dull: { value: new Float32Array(20) }, gleam: { value: new Float32Array(20) }, shade: { value: 0 }, beat: { value: 0 } }, m = new THREE.MeshStandardMaterial({ roughness: 0.2, metalness: 0, envMapIntensity: 0.9 }); m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute float which; attribute float open; uniform float foam[20]; varying float vFoam; varying float vWhich; varying float vOpen; varying vec3 vOwn;\nfloat puffs(vec3 p) { return 0.5 + 0.22 * sin(p.x * 1.3 + 1.0) * sin(p.y * 1.5) + 0.18 * sin(p.x * 2.3 + p.y * 1.9 + 2.0) + 0.10 * sin(p.z * 2.1 + p.x * 3.4); }'], ['#include <begin_vertex>', '#include <begin_vertex>\nvWhich = which; vOpen = open; vOwn = position; { int w = int(which + 0.5); vFoam = 0.0; if (w < 20) for (int i = 0; i < 20; i += 1) if (i == w) vFoam = foam[i]; float lie = vFoam * smoothstep(0.6, 3.4, position.y * (which < 9.5 ? -1.0 : 1.0)); transformed += normal * lie * (0.5 + 2.4 * puffs(position)); }']]);
    s.fragmentShader = patch(s.fragmentShader, [
      ['#include <common>', `#include <common>\nvarying float vWhich; varying float vOpen; varying vec3 vOwn; uniform float light[20]; varying float vFoam;
float puffs(vec3 p) { return 0.5 + 0.22 * sin(p.x * 1.3 + 1.0) * sin(p.y * 1.5) + 0.18 * sin(p.x * 2.3 + p.y * 1.9 + 2.0) + 0.10 * sin(p.z * 2.1 + p.x * 3.4); }
uniform float gleam[20]; uniform float dull[20]; uniform float shade;`],
      ['#include <color_fragment>', `int w = int(vWhich + 0.5); bool isTooth = w < 20; float lit = 0.0, dim = 0.0, film = 0.0; vec3 c;
if (isTooth) { for (int i = 0; i < 20; i += 1) if (i == w) { lit = light[i]; film = dull[i]; } dim = shade * (1.0 - lit); /* the edge that bites is a little clearer, the neck a little warmer */ float v = clamp(abs(vOwn.y) / 6.0, 0.0, 1.0); c = mix(vec3(0.86, 0.77, 0.63), vec3(0.90, 0.865, 0.79), smoothstep(0.0, 0.55, v)); c = mix(c, vec3(0.78, 0.60, 0.30), film * 0.88 * (0.62 + 0.38 * (1.0 - v))); }
else c = vec3(0.66, 0.20, 0.205) * mix(0.9, 1.08, smoothstep(-9.0, 1.0, vOwn.y)); if (!isTooth) dim = shade * 0.45; { float g = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(c, mix(c, vec3(g), 0.35) * vec3(0.46, 0.44, 0.50), dim); } c = mix(c, vec3(1.0, 0.80, 0.36), lit * 0.42); float cream = isTooth ? smoothstep(0.04, 0.4, vFoam) * smoothstep(0.2, 1.4, vOwn.y * (vWhich < 9.5 ? -1.0 : 1.0)) : 0.0; c = mix(c, vec3(0.74, 0.82, 0.86) * (0.70 + 0.42 * puffs(vOwn)), cream); diffuseColor.rgb = c; float shines = 0.0; if (isTooth) for (int i = 0; i < 20; i += 1) if (i == w) shines = gleam[i];`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = isTooth ? mix(mix(0.17, 0.5, film), 0.75, cream) : 0.34;'],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>
{ float o = max(vOpen, 0.0); vec3 deep = isTooth ? pow(vec3(o), vec3(0.75, 1.0, 1.25)) : pow(vec3(o), vec3(0.55, 1.05, 1.05)); reflectedLight.indirectDiffuse *= deep; reflectedLight.directDiffuse *= mix(vec3(0.62), vec3(1.0), deep); reflectedLight.indirectSpecular *= o * (isTooth ? 1.0 - 0.7 * film : 0.55); reflectedLight.directSpecular *= smoothstep(0.1, 0.7, o); reflectedLight.directSpecular /= 1.0 + reflectedLight.directSpecular / 0.7; }`],
      ['#include <opaque_fragment>', `{ float away = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0); vec3 fall = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse; outgoingLight += fall * 0.20 * pow(away, 2.5) * (isTooth ? vec3(1.0, 0.97, 0.9) : vec3(1.0, 0.75, 0.7)); outgoingLight += diffuseColor.rgb * lit * vec3(0.42, 0.34, 0.16) * mix(0.5, 1.0, vOpen); /* a clean tooth: a band of light runs over it once */ outgoingLight += shines * vec3(0.42, 0.42, 0.38) * exp(-pow((vOwn.x * 0.35 + abs(vOwn.y) - 9.0 * (1.0 - shines) ) / 1.5, 2.0)); }
#include <opaque_fragment>`],
    ]);
  }; m.customProgramCacheKey = () => 'muskaan-porcelain'; return inHouse(m, { person: 0.35 });
}

export class Namoona {
  constructor(on) {
    this.group = new THREE.Group(); this.group.name = 'muskaan-namoona'; on.add(this.group); this.inner = new THREE.Group(); this.inner.scale.setScalar(MM); this.group.add(this.inner); this.stuff = porcelain(); this.brass = new THREE.MeshStandardMaterial({ color: '#c08a35', roughness: 0.28, metalness: 0.95, envMapIntensity: 1.2 }); this.wood = null; this.jaws = {}; this.how = { open: 0, wobble: 0, fall: 0, new: 0, gap: 0 }; this.ready = lists('muskaan_jabda.bin').then((d) => { if (!this.gone) this.make(d); }).catch((e) => console.error('[muskaan] no model', e));
  }
  get light() { return this.stuff.userData.u.light.value; }
  get foam() { return this.stuff.userData.u.foam.value; }
  get dull() { return this.stuff.userData.u.dull.value; }
  get gleam() { return this.stuff.userData.u.gleam.value; }
  set shade(k) { this.stuff.userData.u.shade.value = k; }
  make({ head, lists: l }) {
    const k = head.far / 32767, all = (parts, flip) => {
      /* `parts`: [name, which, side, at, turn]; `flip`: the upper jaw grows downward */ const P = [], N = [], W = [], O = [], I = []; for (const [name, which, side, at, turn] of parts) { const p = l[`${name}:at`], n = l[`${name}:normal`], o = l[`${name}:open`], i0 = l[`${name}:index`], from = P.length / 3, c = Math.cos(turn), s = Math.sin(turn), sy = flip ? -1 : 1; for (let q = 0; q < p.length; q += 3) { const x = p[q] * k, y = p[q + 1] * k, z = p[q + 2] * k, a = n[q] / 127, b = n[q + 1] / 127, d = n[q + 2] / 127; P.push(side * (x * c + z * s + at[0]), sy * y, -x * s + z * c + at[1]); N.push(side * (a * c + d * s), sy * b, -a * s + d * c); W.push(which); O.push(o[q / 3]); } const turned = side * sy < 0; for (let q = 0; q < i0.length; q += 3) I.push(from + i0[q], from + i0[q + (turned ? 2 : 1)], from + i0[q + (turned ? 1 : 2)]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('which', new THREE.Float32BufferAttribute(W, 1)); g.setAttribute('open', new THREE.BufferAttribute(Uint8Array.from(O), 1, true)); g.setIndex(I); g.computeBoundingSphere(); return g; };
    const rowOf = (jaw, without = -1) => [1, -1].flatMap((m) => head.teeth.filter((t) => t.jaw === jaw).map((t) => [`${jaw}:${t.i}`, numberOf(jaw, m, t.i), m, t.at, t.turn])).filter((p) => p[1] !== without), mesh = (g, on, casts = true) => { const m = shady(new THREE.Mesh(g, this.stuff), casts, true); on.add(m); return m; };
    this.up = new THREE.Group(); this.low = new THREE.Group(); this.inner.add(this.up, this.low); this.up.position.set(0, 0, 0); const first = numberOf('up', 1, 0);
    mesh(all(rowOf('up', first), true), this.up, false); this.gumWhole = mesh(all([['up:gum', 20, 1, [0, 0], 0]], true), this.up); this.gumGap = mesh(all([['up:gap', 20, 1, [0, 0], 0]], true), this.up); this.gumGap.visible = false; mesh(all([...rowOf('low'), ['low:gum', 20, 1, [0, 0], 0]], false), this.low);
    const t = this.spot = head.teeth.find((q) => q.jaw === 'up' && q.i === 0); /* the tooth that falls and the new one, each about its own neck */ const one = (name) => { const g = all([[name, first, 1, [0, 0], 0]], true), m = mesh(g, this.up); m.rotation.order = 'YXZ'; return m; }; this.milk = one('falls'); this.fresh = one('new'); this.fresh.visible = false; for (const m of [this.milk, this.fresh]) { m.position.set(t.at[0], 0, t.at[1]); m.rotation.y = t.turn; }
    this.T = head.teeth; this.stand(); this.done = true; this.show(this.how);
  }
  /** Brass: a foot, a post, two arms with round ends that hold the jaws behind, and a plate under the lower one. */
  stand() {
    const parts = [], lathe = (line, x, y, z, turn) => { const g = new THREE.LatheGeometry(line.map((p) => new THREE.Vector2(p[0], p[1])), 28); if (turn) g.rotateZ(turn); g.translate(x, y, z); parts.push(g); }, tube = (pts, r, n = 20) => { parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 9)); }; const F = -FOOT_LOW;
    lathe([[0, 0], [20, 0], [20.6, 1.0], [19.4, 2.0], [14, 2.8], [7.5, 3.8], [4.4, 5.2], [3.8, 6.8], [5.0, 8.6], [5.4, 9.8], [0, 10.4]], 0, F, -14); lathe([[0, 0], [11, 0.4], [16, 2.2], [17, 3.4], [16.6, 4.2], [0, 3.6]], 0, F + 9.4, -14);
    const [, hy, hz] = HINGE; lathe([[0, -25], [2.7, -25], [3.1, -24.4], [2.4, -23.4], [1.9, -20], [1.9, 20], [2.4, 23.4], [3.1, 24.4], [2.7, 25], [0, 25]], 0, hy, hz, Math.PI / 2); for (const s of [1, -1]) tube([[s * 21, hy, hz], [s * 21.4, hy - 6, hz + 1.5], [s * 20.8, hy - 13, hz + 6], [s * 17, hy - 15.4, hz + 14]], 1.5);
    const join = (list) => { const g = new THREE.BufferGeometry(), P = [], N = [], I = []; for (const q of list) { const from = P.length / 3; P.push(...q.getAttribute('position').array); N.push(...q.getAttribute('normal').array); I.push(...Array.from(q.index.array, (i) => i + from)); q.dispose(); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; };
    const m = shady(new THREE.Mesh(join(parts), this.brass), true, true); m.position.y = 0; this.inner.add(m); this.foot = F; const up = []; for (const s of [1, -1]) up.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[s * 21, hy, hz], [s * 21.4, hy + 7, hz + 1], [s * 20.8, hy + 15, hz + 6], [s * 17, hy + 17.5, hz + 14]].map((p) => new THREE.Vector3(...p))), 20, 1.5, 9)); this.arms = shady(new THREE.Mesh(join(up), this.brass), true, true); this.inner.add(this.arms);
  }
  /** `open` 0 shut to 1 wide open; `wobble` turns the milk tooth; `fall` 0 to 1: how far it has come out (then the hand has it: hide it with `gone`); `new` 0 to 1: how far the new one has come. */
  show({ open = 0, wobble = 0, out = 0, gone = false, fresh = 0, slide = 0 }) {
    if (!this.done) return; const a = -open * 0.62, y = REST_Y - slide * 0.6, set = (g, up) => { /* turned about the hinge */ const [, hy, hz] = HINGE, c = Math.cos(a), s = Math.sin(a), dy = up - hy, dz = -hz; g.position.set(slide, hy + dy * c - dz * s, hz + dy * s + dz * c); g.rotation.x = a; }; set(this.up, y); set(this.arms, 0); this.low.position.set(0, -4.0, 0);
    const gap = gone || out > 0.35; this.gumWhole.visible = !gap; this.gumGap.visible = gap; this.milk.visible = !gone; this.milk.position.y = -out * 7; this.milk.position.z = this.spot.at[1] + out * 1.5; this.milk.rotation.z = wobble; this.milk.rotation.x = -Math.abs(wobble) * 0.4 + out * 0.3; this.fresh.visible = fresh > 0.01; this.fresh.position.y = mix(9.6, 0.4, smooth(clamp01(fresh))); this.fresh.position.z = this.spot.at[1] - 0.6; this.group.updateMatrixWorld(true);
  }
  /** Where a tooth is, in the world: the middle of its front face or of its biting side. */
  toothAt(jaw, m, i, v = new THREE.Vector3(), edge = 0.6) { const t = this.done && this.teethOf(jaw, i); if (!t) return v.set(0, 0, 0); const z = t.size[2] / 2; v.set(m * (Math.sin(t.turn) * z + t.at[0]), (jaw === 'up' ? -1 : 1) * t.size[1] * edge, Math.cos(t.turn) * z + t.at[1]); return (jaw === 'up' ? this.up : this.low).localToWorld(v); }
  teethOf(jaw, i) { this.T ??= null; return this.T?.find((t) => t.jaw === jaw && t.i === i); }
  remove() { this.gone = true; this.group.traverse((o) => o.geometry?.dispose()); this.stuff.dispose(); this.brass.dispose(); this.group.removeFromParent(); }
}
void quiet;
