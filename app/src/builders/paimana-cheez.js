/**
 * What is measured in "Let us measure" (paimana.js; cheez: thing): the table of five spans, the mat of six feet, the plank of one metre with its ruler, the carpenter's bench, the long counter; and the prints
 * that stay where a hand or a foot has been. THE MEASURES ARE TRUE and come from the people: SPAN is how far it is from the tip of the girl's thumb to the tip of her little finger when her hand lies open
 * (measured on her own skin), HIS span is a third of the table, FOOT is the length of her foot. Registers nothing.
 */
import { clamp01, mix, numbers, quiet, shady, smooth } from './paimana-stuff.js';
import { Pile, at, beam, box, cut, lathe, rod } from './paimana-karigar.js';

/** How much larger than they were made the hands and the feet are. */
export const HANDS_BIG = 1.05, FEET_BIG = 1.12;
/** A hand that lies open, measured on the skin, for a hand of its own size: turned by `turn` so that thumb tip and little finger tip are on one line; from the wrist: the two tips, how far they are before it, how deep the palm is. */
const LIES = { minu: { thumb: -0.05909, little: 0.07450, fore: 0.04363, deep: 0.0258, turn: 0.4146, far: 0.1056 }, nana: { thumb: -0.08716, little: 0.10974, fore: 0.06631, deep: 0.0370, turn: 0.4091, far: 0.1563 } };
export const SPAN = (LIES.minu.little - LIES.minu.thumb) * HANDS_BIG, LONG = 5 * SPAN, HIS = LONG / 3, HIS_BIG = HIS / (LIES.nana.little - LIES.nana.thumb);
const BIG = { minu: HANDS_BIG, nana: HIS_BIG };
/** Where the wrist is when the thumb's tip lies at (x, y, z), and how the hand lies then; the left hand, palm down, the fingers to the child. */
export const lying = (who, x, y, z, up = 0) => { const l = LIES[who], k = BIG[who]; return { at: [x - l.thumb * k, y + l.deep * k + up, z - l.fore * k], along: [Math.sin(l.turn), 0, Math.cos(l.turn)], palm: [0, -1, 0] }; };
/** The same with the right hand: its little finger's tip lies at x. */
export const lyingR = (who, x, y, z, up = 0) => { const l = LIES[who], k = BIG[who]; return { at: [x + l.little * k, y + l.deep * k + up, z - l.fore * k], along: [-Math.sin(l.turn), 0, Math.cos(l.turn)], palm: [0, -1, 0] }; };
/** Her foot: how far the heel is behind the ankle, the toes before it, how high the ankle. */
export const FOOT = { heel: 0.04390 * FEET_BIG, toe: 0.11485 * FEET_BIG, high: 0.0430 * FEET_BIG, long: 0.15875 * FEET_BIG }, MATLONG = 6 * FOOT.long;

/** Where all stands. */
export const TABLE = { x: -3, top: 0.52, z: -0.90, deep: 0.36 }, MAT = { x: 0, z: -1.72, stage: 0.34, top: 0.348, deep: 0.42, walk: -1.76 }, BENCH = { x: 0.1, z: -3.55, top: 0.60, tilt: 0.70 }, COUNTER = { x: 3.70, z: -1.34, top: 0.52, wide: 2.94, deep: 0.56, plank: 3.10, balance: 3.78, jug: 4.40 };
/** How far back the jug stands. */
export const JUGZ = COUNTER.z - 0.17;
/** The plank on its two wedges: its middle, leaned to the child. */
export const PLANK = { wide: 0.17, thick: 0.026 };

const own = (key, set, code, head = '') => { const m = new THREE.MeshStandardMaterial(set); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHere; varying vec3 vSide;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHere = position; vSide = normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vHere; varying vec3 vSide; float h1(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float cl(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }\n${head}`).replace('#include <color_fragment>', `#include <color_fragment>\n${code}`); }; m.customProgramCacheKey = () => `paimana-${key}`; return m; };

/** How thick paint or light lies at (x, y) for a shape of capsules: [x0, y0, r0, x1, y1, r1]: below 0 inside. */
const capsules = (list) => (x, y) => { let d = 9; for (const [x0, y0, r0, x1, y1, r1] of list) { const ax = x1 - x0, ay = y1 - y0, k = clamp01(((x - x0) * ax + (y - y0) * ay) / (ax * ax + ay * ay + 1e-9)), q = Math.hypot(x - x0 - ax * k, y - y0 - ay * k) - mix(r0, r1, k); if (q < d) d = q; } return d; };
/** The hand as it lies: joints measured on her (thumb, first … little), from the wrist, and the tips. */
const JOINTS = [[[-0.0085, 0.0129], [-0.0293, 0.0228], [-0.0434, 0.034], [-0.0531, 0.0418]], [[0.0047, 0.0552], [0.0038, 0.0744], [0.0035, 0.089], [0.0034, 0.0985]], [[0.0169, 0.0527], [0.0238, 0.0725], [0.0291, 0.0875], [0.0330, 0.0985]], [[0.0268, 0.0455], [0.0402, 0.0595], [0.0503, 0.0702], [0.0575, 0.0782]], [[0.0344, 0.0355], [0.0492, 0.0385], [0.0603, 0.0409], [0.0690, 0.0432]]];
const HANDSHAPE = capsules([...JOINTS.flatMap((f, k) => [0, 1, 2].map((i) => [...f[i], [0.0095, 0.0080, 0.0068][i], ...f[i + 1], [0.0080, 0.0068, 0.0056][i]])), ...JOINTS.slice(1).map((f) => [0.004, 0.014, 0.013, f[0][0], f[0][1], 0.0105]), [0.002, 0.016, 0.014, 0.018, 0.040, 0.014]]);
/** A bare foot, 1 long, the heel at 0: a left one. */
const FOOTSHAPE = (() => { const sole = capsules([[0, 0.135, 0.115, 0.035, 0.36, 0.085], [0.035, 0.36, 0.085, 0.02, 0.66, 0.135], [-0.045, 0.70, 0.105, 0.07, 0.66, 0.095]]), toes = capsules([[-0.105, 0.90, 0.060, -0.103, 0.93, 0.060], [-0.005, 0.925, 0.040, -0.005, 0.94, 0.038], [0.068, 0.895, 0.036, 0.068, 0.905, 0.034], [0.128, 0.85, 0.033, 0.128, 0.86, 0.031], [0.178, 0.79, 0.030, 0.178, 0.80, 0.028]]); return (x, y) => Math.min(sole(x, y), toes(x, y)); })();

/** The prints that stay. */
class Prints {
  constructor(on) {
    const hand = numbers(256, 208, (u, v) => { const x = -0.085 + 0.185 * u, y = -0.020 + 0.150 * v, d = HANDSHAPE(x, y); return [1, 1, 1, 0.92 * smooth(0.5 - d / 0.0018) * (0.72 + 0.28 * smooth(1 + d / 0.006)) + 0.28 * (1 - smooth(0.5 - d / 0.0018)) * Math.exp(-Math.max(0, d) / 0.0060)]; }, { srgb: true });
    const foot = numbers(128, 256, (u, v) => { const d = FOOTSHAPE((u - 0.5) * 0.56, -0.06 + 1.12 * v); return [1, 1, 1, 1.0 * smooth(0.5 - d / 0.016) + 0.24 * (1 - smooth(0.5 - d / 0.016)) * Math.exp(-Math.max(0, d) / 0.05)]; }, { srgb: true });
    this.maps = [hand, foot]; const sheet = (map, hue, w, h, x, y) => { const g = new THREE.PlaneGeometry(w, h); g.translate(x, y, 0); g.rotateX(Math.PI / 2); const m = quiet(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, color: hue, emissive: hue, emissiveIntensity: 0.18, roughness: 0.8, transparent: true, depthWrite: false, side: THREE.DoubleSide })), true); m.visible = false; m.renderOrder = 1; on.add(m); return m; };
    /* +y of the sheet lies towards the child */ const handOf = (who, hue) => { const k = BIG[who] * (who === 'nana' ? 1.4740 : 1); return sheet(hand, hue, 0.185 * k, 0.150 * k, (-0.085 + 0.0925) * k, (-0.020 + 0.075) * k); };
    this.hers = [0, 1, 2, 3, 4].map((i) => handOf('minu', i % 2 ? '#2b8f96' : '#d8432f')); this.his = [0, 1, 2].map((i) => handOf('nana', i % 2 ? '#7a4fa0' : '#2e62a8'));
    const L = TABLE.x - LONG / 2; this.hers.forEach((m, i) => { const w = lying('minu', L + i * SPAN, TABLE.top, 0); m.position.set(w.at[0], TABLE.top + 0.0012, HAND_Z.minu - LIES.minu.fore * BIG.minu); }); this.his.forEach((m, i) => { const w = lyingR('nana', L + i * HIS, TABLE.top, 0); m.scale.x = -1; m.position.set(w.at[0], TABLE.top + 0.0009, HAND_Z.nana - LIES.nana.fore * BIG.nana); });
    /* feet go to the right (+x) */ this.feet = [0, 1, 2, 3, 4, 5].map((i) => { const k = FOOT.long, m = sheet(foot, i % 2 ? '#0f7f88' : '#d1301c', 0.56 * k, 1.12 * k, 0, (-0.06 + 0.56) * k); m.rotation.y = Math.PI / 2; m.scale.x = i % 2 ? 1 : -1; m.position.set(MAT.x - MATLONG / 2 + i * k, MAT.top + 0.0015, MAT.walk); return m; });
  }
  /** Lists of how strongly each is seen. */
  show({ hers = [], his = [], feet = [], lit = {} }) { for (const [all, k, n] of [[this.hers, hers, 'hers'], [this.his, his, 'his'], [this.feet, feet, 'feet']]) all.forEach((m, i) => { const a = k[i] ?? 0; m.visible = a > 0.01; m.material.opacity = Math.min(1, a); m.material.emissiveIntensity = 0.18 + 0.75 * (lit[n]?.[i] ?? 0); }); }
  remove() { for (const m of this.maps) m.dispose(); }
}
/** On which line the finger tips of a span lie: near the front edge of the table. */
export const HAND_Z = { minu: TABLE.z + TABLE.deep / 2 - 0.075, nana: TABLE.z + TABLE.deep / 2 - 0.100 };

/** The ruler's own picture: a mark at each centimetre, a longer one at five, numbers at the tens; 0 at its left end, 100 at its right. */
function scale() {
  const W = 4096, H = 288, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), X = (cm) => (cm / 100) * W; g.fillStyle = '#d8aa3e'; g.fillRect(0, 0, W, H); g.fillStyle = '#c8952a'; g.fillRect(0, H - 22, W, 22); g.fillStyle = '#5a2c14'; for (let i = 0; i <= 100; i += 1) { const ten = i % 10 === 0, five = i % 5 === 0, w = ten ? 11 : five ? 8 : 5, x = Math.min(W - w, Math.max(0, X(i) - w / 2)); g.fillRect(x, 0, w, ten ? 104 : five ? 78 : 50); }
  g.fillStyle = '#7d1414'; g.font = '800 126px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif'; g.textBaseline = 'alphabetic'; for (let i = 0; i <= 100; i += 20) { g.textAlign = i === 0 ? 'left' : i === 100 ? 'right' : 'center'; g.fillText(String(i), i === 0 ? 10 : i === 100 ? W - 10 : X(i), 228); } const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16; return map;
}

export class Cheez {
  constructor(set, stuff) {
    this.set = set; this.stuff = stuff; this.group = new THREE.Group(); set.add(this.group); this.table(); this.mat(); this.bench(); this.counter(); this.plankAndRuler(); this.prints = new Prints(set);
  }
  /** Painted in a calm yellow, so that a brown hand is seen on it; exactly five spans long. */
  table() {
    const P = new Pile({ wood: 0.6 }), { x, top, z, deep } = TABLE; P.add('paint', beam(LONG, 0.030, deep, 0.0035), at(x, top - 0.015, z), '#e6c377'); P.add('paint', beam(LONG - 0.03, 0.094, 0.022, 0.003), at(x, top - 0.077, z + deep / 2 - 0.016), '#2f6f86'); P.add('wood', beam(LONG - 0.05, 0.088, 0.022, 0.003), at(x, top - 0.078, z - deep / 2 + 0.020), '#b5762f', { along: 'x' }); for (const s of [-1, 1]) { P.add('wood', beam(0.022, 0.088, deep - 0.05, 0.003), at(x + s * (LONG / 2 - 0.036), top - 0.078, z), '#b5762f', { along: 'z' }); for (const q of [-1, 1]) P.add('wood', lathe([[0.016, 0], [0.020, 0.03], [0.014, 0.06], [0.021, 0.20], [0.024, 0.30], [0.018, 0.33], [0.024, 0.36], [0.024, top - 0.034]], 14), at(x + s * (LONG / 2 - 0.036), 0, z + q * (deep / 2 - 0.036)), '#b5762f', { along: 'y' }); } P.build(this.group, this.stuff);
  }
  /** Woven of rush: bands of natural straw, one red and one green band at each side; exactly six feet long. */
  mat() {
    const m = own('mat', { roughness: 0.95, color: '#ffffff' }, `{ vec2 p = vHere.xz; float e = abs(p.y) / ${(MAT.deep / 2).toFixed(4)}, a = p.x / 0.0127, b = p.y / 0.0105, over = step(0.5, fract((floor(a) + floor(b)) * 0.5)); vec2 f = fract(vec2(a, b)); float h = mix(sin(3.1416 * f.y), sin(3.1416 * f.x), over), far = 1.0 - smoothstep(0.35, 1.0, max(fwidth(a), fwidth(b))); vec3 c = mix(vec3(0.60, 0.40, 0.17), vec3(0.67, 0.47, 0.22), h1(vec2(floor(b), 3.0))); c = mix(c, vec3(0.43, 0.070, 0.045), smoothstep(0.70, 0.71, e) * smoothstep(0.84, 0.83, e)); c = mix(c, vec3(0.055, 0.22, 0.16), smoothstep(0.86, 0.87, e)); diffuseColor.rgb = c * (0.90 + 0.14 * cl(p * 9.0)) * mix(0.86, 0.66 + 0.40 * h, far); }`);
    this.own = [m]; this.mat = shady(new THREE.Mesh(beam(MATLONG, 0.008, MAT.deep, 0.002), m), false, true); this.mat.position.set(MAT.x, MAT.top - 0.004, MAT.z); this.group.add(this.mat);
    /* a low stage of planks, so that the mat is not far below the child's eyes */ const P = new Pile({ wood: 0.9 }), T = MAT.stage, a = -0.98, b = 1.62, front = MAT.z + MAT.deep / 2 + 0.055; for (let i = 0; i < 6; i += 1) P.add('wood', beam(b - a, 0.030, 0.226, 0.004), at((a + b) / 2, T - 0.015, front - 0.113 - i * 0.229), ['#b98250', '#b07a49', '#bd8856'][i % 3], { along: 'x' }); P.add('paint', beam(b - a - 0.05, T - 0.03, 0.03, 0.006), at((a + b) / 2, (T - 0.03) / 2, front - 0.035), '#2f6f86'); for (const x of [a + 0.03, b - 0.03]) P.add('wood', beam(0.03, T - 0.03, 1.30, 0.006), at(x, (T - 0.03) / 2, front - 0.70), '#99633a', { along: 'z' }); P.build(this.group, this.stuff);
  }
  /** The carpenter's bench: thick, worn, a vice at its left end, curls of wood, a plane; on it two wedges on which a plank lies leaned to the child. */
  bench() {
    const P = new Pile({ wood: 0.8 }), { x, z, top } = BENCH; for (const q of [-1, 0, 1]) P.add('wood', beam(1.9, 0.07, 0.196, 0.008), at(x, top - 0.035, z + q * 0.20), ['#a9713f', '#b57c48', '#a06a3a'][q + 1], { along: 'x' }); for (const s of [-1, 1]) for (const q of [-1, 1]) P.add('wood', beam(0.10, top - 0.07, 0.10, 0.012), at(x + s * 0.80, (top - 0.07) / 2, z + q * 0.22), '#8c5a32', { along: 'y' }); P.add('wood', beam(1.6, 0.10, 0.05, 0.01), at(x, 0.20, z + 0.22), '#8c5a32', { along: 'x' }); P.add('wood', beam(1.72, 0.10, 0.04, 0.008), at(x, top - 0.12, z + 0.26), '#99632f', { along: 'x' });
    const curl = (a, b, c, r, n, t) => { const q = []; for (let i = 0; i <= 18; i += 1) { const k = i / 18, w = k * n * 6.283; q.push([a + Math.cos(w) * r * (1 - 0.5 * k), b + r + Math.sin(w) * r * (1 - 0.5 * k), c + 0.05 * k]); } P.add('plain', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q.map((v) => new THREE.Vector3(...v))), 40, 0.004, 4), at(0, 0, 0), t); }; [[-0.84, 0.10, 0.030], [-0.72, 0.17, 0.022], [0.92, 0.16, 0.028]].forEach(([a, c, r], i) => curl(x + a, top, z + c, r, 1.6 + 0.3 * i, i % 2 ? '#e0b87a' : '#d6a766'));
    { const a = x + 0.80, b = z - 0.02; P.add('wood', beam(0.22, 0.05, 0.065, 0.010), at(a, top + 0.025, b), '#7e4426', { along: 'x' }); P.add('wood', rod([[a - 0.05, top + 0.05, b], [a - 0.075, top + 0.10, b], [a - 0.045, top + 0.125, b]], 0.014, { n: 8 }), null, '#a85a2c'); P.add('metal', beam(0.008, 0.07, 0.045, 0.002), at(a + 0.012, top + 0.07, b, 0, 0, 0.5), '#b9b4a8'); P.add('wood', lathe([[0.001, 0], [0.013, 0], [0.018, 0.016], [0.013, 0.032], [0.001, 0.034]], 12), at(a + 0.075, top + 0.05, b), '#a85a2c'); } P.build(this.group, this.stuff); const g = new Pile({ wood: 0.8 }); g.build(this.group, this.stuff);
    const w = new Pile({ wood: 0.8 }); this.wedges = new THREE.Group(); this.group.add(this.wedges); const s = new THREE.Shape(), C = Math.cos(BENCH.tilt) * PLANK.wide, S = Math.sin(BENCH.tilt) * PLANK.wide; s.moveTo(0, 0); s.lineTo(C + 0.03, 0); s.lineTo(C + 0.03, 0.02); s.lineTo(C, 0.012); s.lineTo(0, S + 0.012); s.lineTo(0, 0); for (const e of [-0.34, 0.34]) w.add('wood', cut(s, 0.05, 0.003), at(e + 0.025, 0, 0, 0, -Math.PI / 2, 0), '#8a5430', { along: 'x' }); w.build(this.wedges, this.stuff);
  }
  /** The long counter of the stall: on it lies what the questions are about. Its front is a cloth with a broad hem. */
  counter() {
    const P = new Pile({ wood: 0.8 }), { x, z, top, wide, deep } = COUNTER; P.add('wood', beam(wide, 0.036, deep, 0.005), at(x, top - 0.018, z), '#c9924e', { along: 'x' }); { const h = top - 0.05, q = new THREE.PlaneGeometry(wide - 0.04, h, 90, 4), p = q.attributes.position; for (let i = 0; i < p.count; i += 1) p.setZ(i, 0.008 * Math.sin(p.getX(i) * 34) * (0.5 - p.getY(i) / h)); q.computeVertexNormals(); P.add('cloth', q, at(x, h / 2, z + deep / 2 - 0.016), '#8f2f33'); P.add('cloth', beam(wide - 0.03, 0.022, 0.006, 0.002), at(x, top - 0.050, z + deep / 2 - 0.008), '#d9a53a'); } for (const s of [-1, 1]) { P.add('cloth', box(0.01, top - 0.05, deep - 0.04), at(x + s * (wide / 2 - 0.02), (top - 0.05) / 2, z), '#8f2f33'); } P.build(this.group, this.stuff);
  }
  plankAndRuler() {
    const P = new Pile({ wood: 0.9 }); this.plank = new THREE.Group(); this.group.add(this.plank); P.add('wood', beam(1.0, PLANK.thick, PLANK.wide, 0.003), at(0, -PLANK.thick / 2, 0), '#d8a262', { along: 'x' }); P.build(this.plank, this.stuff); this.rulerMap = scale(); const g = new THREE.BoxGeometry(1.0, 0.006, 0.070), uv = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < uv.count; i += 1) if (n.getY(i) < 0.5) uv.setXY(i, 0.5, 0.02);
    const m = this.rulerStuff = own('ruler', { map: this.rulerMap, roughness: 0.42 }, '{ float k = smoothstep(run + 0.006, run - 0.010, vHere.x + 0.5) * on, head = exp(-pow((vHere.x + 0.5 - run) / 0.012, 2.0)) * on; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.10, 1.02, 0.86), k); glow = vec3(1.0, 0.62, 0.16) * (0.9 * head * step(run, 0.999) + 0.03 * k); }', 'uniform float run; uniform float on; vec3 glow;'); this.ruled = { run: { value: 0 }, on: { value: 0 } }; const was = m.onBeforeCompile; m.onBeforeCompile = (s) => { was(s); Object.assign(s.uniforms, this.ruled); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow;'); }; this.ruler = shady(new THREE.Mesh(g, m), true, true); this.group.add(this.ruler);
  }
  /** The plank's place: 'bench' (leaned) or 'counter' (leaned a little); the ruler over it: `lift` metres off, `side` metres to the right, `turn`. Gives the matrix of the plank's top. */
  lay(where, { lift = 0, side = 0, turn = 0, ruler = true, run = 0, on = 0 } = {}) {
    const b = where === 'bench', p = this.plank, tilt = b ? BENCH.tilt : 0.52, C = Math.cos(tilt), S = Math.sin(tilt); this.wedges.visible = true; const foot = b ? [BENCH.x, BENCH.top + 0.016, BENCH.z + 0.235] : [COUNTER.plank, COUNTER.top + 0.016, COUNTER.z + 0.20]; this.wedges.position.set(foot[0], foot[1] - 0.016, foot[2] - Math.cos(BENCH.tilt) * PLANK.wide - 0.002); this.wedges.scale.y = b ? 1 : 0.76; p.rotation.set(tilt, 0, 0); const n = [0, C, S], mid = [foot[0], foot[1] + (S * PLANK.wide) / 2 + n[1] * PLANK.thick, foot[2] - (C * PLANK.wide) / 2 + n[2] * PLANK.thick]; p.position.set(...mid);
    const r = this.ruler; r.visible = ruler; r.rotation.set(tilt, 0, turn, 'XYZ'); const o = 0.0032 + lift; r.position.set(mid[0] + side, mid[1] + n[1] * o + S * 0.030 * -1 * -1 * 0, mid[2] + n[2] * o); /* it lies along the lower half, its marks up to the plank's middle */ r.position.y -= S * 0.040; r.position.z += C * 0.040; this.ruled.run.value = run; this.ruled.on.value = on; return { mid, n, down: [0, -S, C] };
  }
  get ready() { return true; }
  remove() { this.prints.remove(); this.rulerMap.dispose(); this.rulerStuff.dispose(); for (const m of this.own) m.dispose(); }
}
