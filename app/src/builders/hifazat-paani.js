/**
 * The water on the floor in step 8 of "Safe at home" (hifazat.js): what a mop leaves behind on polished tiles. A thin pool without a rim, tongues along the
 * stroke of the mop, small pools and drops beside it, and tiles that are still dark and wet a hand's breadth round it.
 *
 * It is one flat piece laid on the tiles, made of the same stuff as they are (houseStuff in hifazat-dher.js), so that where it is dry nobody sees it. A small
 * field of numbers says for each place how far it is to the edge of the water and how wet the tile is. Under the water the tiles go on, darker and a little
 * shifted; over them lies the mirror: weak where one looks down, strong at the far side.
 *
 * In the mirror stand the wall, the door and the lamp (worked out in the shader) and the boy, Papa with his mop and the kitten: these three are drawn, with
 * their light nets, into three small pictures, each from the front, and the water shows them upside down, longer than they are, softer the higher they
 * reach, and always trembling. The pictures are taken anew for every second picture of the lesson. Registers nothing.
 */
import { BOX, DAY, houseStuff } from './hifazat-dher.js';
import { AT } from './hifazat-ghar.js';
import { clamp01, mix, patch, quiet, smooth, some } from './hifazat-stuff.js';

/** The piece of floor it lies on: from x, z; how wide, how deep; how fine the field is. */
const X0 = -1.28, Z0 = -2.86, WIDE = 2.84, DEEP = 1.36, NX = 568, NZ = 272;
/** One small picture: its side in points; the three stand side by side. `wide`, `high`: how much of the room it holds, in metres. */
const SIDE = 256, WHO = [{ n: 'papa', wide: 1.30, high: 1.80 }, { n: 'beta', wide: 1.30, high: 1.24 }, { n: 'cat', wide: 0.62, high: 0.46 }], MIRROR = 4;
/** The mirror image is as long as the thing is high, over this; that of the room is longer, so that the door goes through the whole pool. */
const STEEP = 1.62;
const f3 = (v) => v.toFixed(3), len = Math.hypot;

/** How far from an egg (x, z, half its width, half its depth), from a tongue (from, to, how thick at each end). Below 0: inside. */
const egg = (x, z, [cx, cz, a, b]) => { const u = (x - cx) / a, v = (z - cz) / b, k = len(u, v), g = len(u / a, v / b); return k < 1e-4 ? -Math.min(a, b) : (k * (k - 1)) / g; };
const tongue = (x, z, [x0, z0, x1, z1, r0, r1]) => { const dx = x1 - x0, dz = z1 - z0, k = clamp01(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz)); return len(x - x0 - dx * k, z - z0 - dz * k) - mix(r0, r1, k); };
const melt = (a, b, k) => { const h = clamp01(0.5 + (0.5 * (b - a)) / k); return mix(b, a, h) - k * h * (1 - h); };
const wave = (x, z, f, n) => Math.sin(x * f + 2.1 * Math.sin(z * f * 0.7 + n)) * Math.sin(z * f * 1.3 + 1.7 * Math.sin(x * f * 0.6 + n * 2));

/** The pool: wide in the middle, thin behind it where the boy walks, and drawn out to the right by the mop. */
const POOL = [[0.02, -2.14, 0.50, 0.24], [-0.38, -2.20, 0.26, 0.17], [0.36, -2.09, 0.28, 0.13], [-0.32, -2.45, 0.30, 0.12], [0.16, -2.53, 0.27, 0.125], [0.24, -2.02, 0.26, 0.115]];
const TONGUES = [[0.42, -2.20, 0.74, -2.27, 0.070, 0.030], [0.74, -2.27, 0.92, -2.38, 0.030, 0.008], [0.52, -2.04, 0.88, -2.06, 0.052, 0.024], [0.88, -2.06, 1.16, -2.18, 0.024, 0.006], [0.26, -2.44, 0.56, -2.47, 0.052, 0.012], [-0.54, -2.12, -0.86, -2.02, 0.050, 0.010], [-0.12, -1.96, -0.30, -1.85, 0.060, 0.014]];
const BESIDE = [[1.02, -1.95, 0.080, 0.050], [1.10, -1.97, 0.050, 0.032], [-0.90, -2.26, 0.062, 0.036], [-0.70, -1.90, 0.052, 0.034], [0.70, -1.90, 0.032, 0.022]], DROPS = Array.from({ length: 24 }, (_, i) => { const a = i * 2.4 + some(i, 71), far = 1.12 + 0.55 * some(i, 72), r = 0.007 + 0.011 * some(i, 73) ** 2; return [0.06 + 0.76 * far * Math.cos(a), -2.18 + 0.34 * far * Math.sin(a), r * 1.15, r]; });
/** What the mop drew over the tiles, only a film: arcs about one place. */
const FILMS = [0, 1, 2, 3].map((i) => ({ r: 0.42 + 0.135 * i, a0: -0.95 + 0.12 * i, a1: 0.72 - 0.10 * i }));

/** How far it is from (x, z) to the edge of the water, in metres; below 0 in the water. `damp`: of the pool alone, round which the tiles are wet. */
const edgeAt = (x, z, damp = false) => { let d = 9; for (const e of POOL) d = melt(d, egg(x, z, e), 0.07); for (const e of TONGUES) d = melt(d, tongue(x, z, e), 0.045); d += 0.009 * wave(x, z, 19, 1) + 0.0035 * wave(x, z, 52, 4); if (damp) return d; for (const e of BESIDE) d = Math.min(d, egg(x, z, e) + 0.007 * wave(x, z, 31, 2)); for (const e of DROPS) if (Math.abs(x - e[0]) < 0.2 && Math.abs(z - e[1]) < 0.2) d = Math.min(d, egg(x, z, e)); return d; };
const filmAt = (x, z) => { let k = 0; const dx = x - AT.puddle[0] - 0.60, dz = (AT.puddle[1] - 0.18 - z) / 0.62, r = len(dx, dz), a = Math.atan2(dz, dx); for (const f of FILMS) { const u = (a - f.a0) / (f.a1 - f.a0); if (u <= 0 || u >= 1) continue; const wide = 0.052 * Math.sin(Math.PI * clamp01(0.06 + 0.9 * u)) ** 0.6; k = Math.max(k, smooth((wide - Math.abs(r - f.r)) / 0.020) * Math.sin(Math.PI * u) ** 0.5 * (0.72 + 0.28 * Math.sin((r - f.r) * 420 + 3 * f.r))); } return k; };

export class Paani {
  /** `on`: the group of the play; `floor`: the picture of the tiles. */
  constructor(on, floor) {
    this.on = on; const half = THREE.DataUtils.toHalfFloat, field = new Uint16Array(NX * NZ * 2); this.far = new Float32Array(NX * NZ);
    for (let j = 0; j < NZ; j += 1) for (let i = 0; i < NX; i += 1) { const x = X0 + ((i + 0.5) / NX) * WIDE, z = Z0 + ((j + 0.5) / NZ) * DEEP, d = edgeAt(x, z), q = j * NX + i; this.far[q] = d; field[q * 2] = half(d); field[q * 2 + 1] = half(Math.max(1 - smooth((edgeAt(x, z, true) + 0.035 * wave(x, z, 14, 6)) / 0.135), 0.32 * (1 - smooth(d / 0.022)), 0.85 * filmAt(x, z))); }
    const T = this.field = new THREE.DataTexture(field, NX, NZ, THREE.RGFormat, THREE.HalfFloatType); T.minFilter = T.magFilter = THREE.LinearFilter; T.needsUpdate = true;
    this.crowd = new THREE.WebGLRenderTarget(SIDE * 3, SIDE, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.LinearSRGBColorSpace }); this.lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.05, 4); this.lens.layers.set(MIRROR); this.turn = 0;
    this.u = { field: { value: T }, crowd: { value: this.crowd.texture }, cell: { value: WHO.map(() => new THREE.Vector4(0, 0, 0, 1)) }, facing: { value: WHO.map(() => new THREE.Vector2(0, -1)) }, rings: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, lampOn: { value: new THREE.Vector3(...AT.lamp) }, gate: DAY.gate };
    const m = this.stuff = houseStuff({ map: floor, rough: 0.16, room: 1, env: 0.8, glaze: 0.6, mirror: 0.42 }), first = m.onBeforeCompile; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4;
    m.onBeforeCompile = (s) => { first(s); Object.assign(s.uniforms, this.u); s.fragmentShader = patch(s.fragmentShader, WATER); }; m.customProgramCacheKey = () => 'hifazat-water';
    const g = this.shape = new THREE.PlaneGeometry(WIDE, DEEP); g.rotateX(-Math.PI / 2); g.translate(X0 + WIDE / 2, 0, Z0 + DEEP / 2); { const p = g.attributes.position, uv = g.attributes.uv, n = p.count; for (let i = 0; i < n; i += 1) { p.setY(i, 0.0012); uv.setXY(i, p.getX(i) / 1.5, p.getZ(i) / 1.5); } g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('open', new THREE.Float32BufferAttribute(new Float32Array(n).fill(1), 1)); }
    this.mesh = quiet(new THREE.Mesh(g, m), true); this.mesh.name = 'hifazat-water'; on.add(this.mesh);
  }
  /** How far it is to the edge of the water; below 0 in the water. */
  deep(x, z) { const i = Math.floor(((x - X0) / WIDE) * NX), j = Math.floor(((z - Z0) / DEEP) * NZ); return i < 0 || j < 0 || i >= NX || j >= NZ ? 1 : this.far[j * NX + i]; }
  /** `rings`: [[x, z, age 0 to 1, how strong], …]. */
  show(rings) { this.u.rings.value.forEach((v, i) => { const r = rings[i]; if (r) v.set(r[0], r[1], r[2], r[3] ?? 1); else v.set(0, 0, 1, 0); }); }
  /** The three small pictures. `play`: hifazat-natak.js, with everybody in their places. */
  draw(scene, play) {
    this.turn += 1; if (this.drawn && this.turn % 2) return; const { renderer } = scene, all = scene.object3D, eye = play.child, state = play.state, things = play.more, L = this.lens;
    if (!this.marked) { this.marked = true; const mark = (o) => o.traverse((c) => c.layers.enable(MIRROR)); mark(play.P.papa.group); mark(play.P.beta.group); mark(play.cat.group); mark(things.names.mop); mark(things.strands.mesh); all.traverse((o) => { if (o.isLight) o.layers.enable(MIRROR); }); }
    const spot = (n) => { if (n === 'cat') return state.cat && !state.cat.hold ? state.cat.at : null; const w = state.who[n]?.way; return w ? [w.x, 0, w.z] : null; }, first = !this.drawn, fur = play.cat.cat.body, bare = play.cat.cat.u.bare, was = { target: renderer.getRenderTarget(), xr: renderer.xr.enabled, shadow: renderer.shadowMap.autoUpdate, clear: renderer.autoClear, ground: all.background, alpha: renderer.getClearAlpha(), hue: renderer.getClearColor(new THREE.Color()), nets: ['papa', 'beta'].map((n) => play.P[n].net), fur: fur.range, bare: bare?.value }, groups = { papa: [play.P.papa.group, things.names.mop, things.strands.mesh], beta: [play.P.beta.group], cat: [play.cat.group] }, seen = new Map(); for (const g of Object.values(groups).flat()) seen.set(g, g.visible);
    try {
      play.P.papa.detail('small'); play.P.beta.detail('far'); fur.far(true); if (bare) bare.value = 0; all.background = null; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0, 0); renderer.autoClear = false; const V = this.crowd.viewport; V.set(0, 0, SIDE * 3, SIDE); renderer.setRenderTarget(this.crowd); renderer.clear();
      WHO.forEach(({ n, wide, high }, i) => {
        const at = spot(n) ?? (first ? [0, 0, -2.4] : null), c = this.u.cell.value[i], f = this.u.facing.value[i]; c.w = high; c.z = at ? wide / 2 : 0; if (!at) return; c.x = at[0]; c.y = at[2]; f.set(at[0] - eye[0], at[2] - eye[2]).normalize();
        for (const [k, list] of Object.entries(groups)) for (const g of list) g.visible = k === n; L.left = -wide / 2; L.right = wide / 2; L.bottom = -0.02 * high; L.top = 0.98 * high; L.updateProjectionMatrix(); L.position.set(at[0] - f.x * 2, 0, at[2] - f.y * 2); play.play.localToWorld(L.position); L.quaternion.setFromAxisAngle(UP, Math.atan2(-f.x, -f.y)); L.updateMatrixWorld(true);
        V.set(i * SIDE, 0, SIDE, SIDE); renderer.setRenderTarget(this.crowd); renderer.render(all, L);
      }); this.drawn = true;
    } finally {
      for (const [g, on] of seen) g.visible = on; play.P.papa.detail(was.nets[0]); play.P.beta.detail(was.nets[1]); fur.range = was.fur; fur.geometry.setDrawRange(...was.fur); if (bare) bare.value = was.bare; all.background = was.ground; renderer.setClearColor(was.hue, was.alpha); renderer.autoClear = was.clear; renderer.xr.enabled = was.xr; renderer.shadowMap.autoUpdate = was.shadow; this.crowd.viewport.set(0, 0, SIDE * 3, SIDE); renderer.setRenderTarget(was.target);
    }
  }
  remove() { this.field.dispose(); this.crowd.dispose(); this.shape.dispose(); this.stuff.dispose(); this.mesh.removeFromParent(); }
}
const UP = new THREE.Vector3(0, 1, 0);

const WATER = [
  ['vec3 mirrored(vec3 p, vec3 d) {', `uniform sampler2D field; uniform sampler2D crowd; uniform vec4 cell[3]; uniform vec2 facing[3]; uniform vec4 rings[8]; uniform vec3 lampOn; uniform vec4 gate;
vec2 fieldAt(vec2 p) { return texture2D(field, (p - vec2(${f3(X0)}, ${f3(Z0)})) / vec2(${f3(WIDE)}, ${f3(DEEP)})).rg; }
/* how the water leans at \`p\` (two slow swells and the rings), and in z the light and shade of the rings */
vec3 leans(vec2 p) { vec3 s = vec3(0.012 * sin(p.x * 17.0 + beat * 1.3 + 1.7 * sin(p.y * 11.0 - beat * 0.7)), 0.012 * sin(p.y * 23.0 - beat * 1.1 + 1.5 * sin(p.x * 13.0)), 0.0);
  for (int i = 0; i < 8; i++) { vec4 r = rings[i]; if (r.w <= 0.0) continue; vec2 v = p - r.xy; float l = length(v), out1 = 0.012 + 0.26 * r.z * (1.0 - 0.3 * r.z), w = 0.010 + 0.014 * r.z, x = (l - out1) / w, y = (l - out1 + 0.040 + 0.02 * r.z) / w, h = -x * exp(-x * x) - 0.6 * y * exp(-y * y); h *= r.w * (1.0 - r.z) * (1.0 - r.z) * smoothstep(0.0, 0.05, r.z); s.xy += 0.42 * h * v / max(l, 0.001); s.z += h * (0.6 - 0.4 * v.y / max(l, 0.001)); } return s; }
/* what stands in the water at \`p\`, seen along \`to\` (level, of length 1); \`rise\`: how high one metre farther */
vec3 imaged(vec2 p, vec2 to, float rise) {
  float tb = (${f3(BOX.back)} - p.y) / min(to.y, -0.02), sx = to.x < 0.0 ? -1.0 : 1.0, tx = (sx * ${f3(BOX.half)} - p.x) / (sx * max(abs(to.x), 0.001)), t = min(tb, tx), y = rise * 0.64 * t, x = p.x + to.x * t, e = 0.016 + 0.045 * y;
  vec3 c = mix(wallLow, wallMid, smoothstep(${f3(BOX.band)} - e, ${f3(BOX.band)} + e, y)); c = mix(c, wallTop, smoothstep(${f3(BOX.frieze)} - e, ${f3(BOX.frieze)} + e, y)) * vec3(0.34, 0.44, 0.74);
  if (tb < tx && gate.y > gate.x) { float m = 0.5 * (gate.x + gate.y), hw = 0.5 * (gate.y - gate.x), a = abs(x - m); c = mix(c, vec3(0.26, 0.115, 0.045), smoothstep(e, -e, max(a - hw - 0.075, y - gate.z - 0.075))); vec3 g = mix(vec3(0.020, 0.130, 0.095), vec3(0.045, 0.235, 0.165), smoothstep(0.31 * hw + e, 0.31 * hw - e, abs(a - 0.5 * hw)) * smoothstep(0.40 + 2.0 * e, 0.40 - 2.0 * e, abs(fract(y / (gate.z / 3.0)) - 0.5))); g *= mix(0.45, 1.0, smoothstep(0.0, 0.03 + e, a)); c = mix(c, g, smoothstep(e, -e, max(a - hw, y - gate.z))); }
  { vec2 l = lampOn.xz - p; float k = max(0.0, dot(l, to)), s = abs(l.x * to.y - l.y * to.x), h = rise * 0.77 * k; float body = smoothstep(0.135 + 0.05 * h, 0.075 - 0.02 * h, s) * smoothstep(0.30, 0.52, h) * smoothstep(1.45, 0.85, h); c += lampHue * (1.15 * body + 0.42 * exp(-s * s * 16.0) * smoothstep(0.1, 0.7, h) * smoothstep(2.0, 0.9, h)); }
  for (int i = 0; i < 3; i++) { vec4 q = cell[i]; if (q.z <= 0.0) continue; vec2 f = facing[i]; float k = dot(q.xy - p, f) / max(dot(to, f), 0.05); if (k < 0.0) continue; vec2 h = p + to * k - q.xy; float u = (-h.x * f.y + h.y * f.x) / (2.0 * q.z) + 0.5, v = rise * k / q.w + 0.02; if (u < 0.03 || u > 0.97 || v > 0.985) continue; vec4 a = textureLod(crowd, vec2((u + float(i)) / 3.0, v), 0.5 + 1.9 * rise * k); c = c * (1.0 - clamp(a.a, 0.0, 1.0)) + a.rgb; }
  return c; }
vec3 mirrored(vec3 p, vec3 d) {`],
  ['#include <map_fragment>', `vec2 spotIn = vIn.xz; vec2 fd = fieldAt(spotIn); float aa = max(fwidth(fd.x), 0.0012), inside = smoothstep(aa * 0.6, -aa * 0.6, fd.x); vec3 lean = leans(spotIn); vec3 lookTo = normalize(vIn - vEye);
  { /* the tiles under the water stand a little nearer to the eye than they are, and tremble with it */ vec2 moved = vMapUv + inside * (normalize(lookTo.xz) * 0.012 * smoothstep(0.0, -0.05, fd.x) + lean.xy * 0.10) / 1.5; diffuseColor *= texture2D(map, moved); }`],
  ['outgoingLight += diffuseColor.rgb * glow;', 'outgoingLight += diffuseColor.rgb * glow; vec3 bed = outgoingLight;'],
  ['#include <opaque_fragment>', `{ vec2 to = normalize(lookTo.xz); float down = -lookTo.y, much = clamp(0.30 + 1.05 * (1.0 - down) * (1.0 - down), 0.0, 0.90);
  vec2 g = vec2(fieldAt(spotIn + vec2(0.006, 0.0)).x - fieldAt(spotIn - vec2(0.006, 0.0)).x, fieldAt(spotIn + vec2(0.0, 0.006)).x - fieldAt(spotIn - vec2(0.0, 0.006)).x); g /= max(length(g), 0.0001);
  float brim = smoothstep(-0.016, 0.0, fd.x); vec2 tilt = lean.xy + g * brim * 0.10; vec2 way = normalize(to + tilt * vec2(1.6, 0.8)); float rise = ${f3(STEEP)} * (1.0 + 2.2 * dot(tilt, to));
  /* beside the water: dark, wet tiles with a dull shine */
  float damp = fd.y * (1.0 - inside); outgoingLight = mix(outgoingLight, bed * vec3(0.47, 0.47, 0.49) + 0.16 * imaged(spotIn, to, rise), damp);
  if (inside > 0.0) { vec3 under = bed * mix(vec3(0.60, 0.63, 0.67), vec3(0.38, 0.42, 0.47), smoothstep(-0.004, -0.055, fd.x)); vec3 seen = imaged(spotIn, way, rise); float strong = much * mix(0.40, 1.0, smoothstep(-0.004, -0.045, fd.x)); vec3 w = mix(under, seen, strong) * (1.0 + 0.75 * lean.z) + vec3(0.16, 0.16, 0.14) * max(lean.z, 0.0);
    /* the light of lamp and door on the rounded edge, only where it looks towards them, and broken */ vec2 l = normalize(lampOn.xz - spotIn); float wide = max(0.0030, aa * 0.75), at = (fd.x + 0.004 + wide) / wide, broken = smoothstep(-0.25, 0.55, sin(spotIn.x * 41.0 + 2.0 * sin(spotIn.y * 57.0)) * sin(spotIn.y * 37.0 + 1.3) + 0.35 * sin(spotIn.x * 13.0)); w += (lampHue * 0.95 * pow(max(0.0, dot(g, l)), 3.0) + vec3(0.10, 0.22, 0.17) * pow(max(0.0, -g.y), 4.0)) * exp(-at * at) * broken;
    outgoingLight = mix(outgoingLight, w, inside); }
  /* where water and tile meet: a hair of shade */ { float q = fd.x / max(0.0022, aa * 0.7); outgoingLight *= 1.0 - 0.34 * exp(-q * q); } }
#include <opaque_fragment>`],
];
