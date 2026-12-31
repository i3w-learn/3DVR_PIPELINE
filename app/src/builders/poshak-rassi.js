/**
 * The clothes line of "Our clothes" (poshak.js).
 *
 * Two ropes. The FRONT one stands near the child, between two bamboo poles just outside the picture: here each piece is shown big at its name, and here hangs
 * the word, printed on a piece of cream cloth that rolls down from the rope. The BACK one runs from the tree to the post of the veranda: washing day.
 *
 *   high(x)                         how high the front rope is there
 *   hang(piece, x, how)             a `Kapda` on the front rope, its middle at x; how: { k: how large, sway, side, turn, z }; pegs hold it
 *   pin(x, y, z, roll, hue)         one peg; `begin()` first and `end()` last each frame
 *   says(i, down, clock, lens)      the word of step i, `down` from 0 (rolled up) to 1
 *   shift(y, z)                     the whole line pulled up, and kept where it is while the view goes in
 */
import { heap, put, snowStuff, together } from './poshak-aangan.js';
import { TAU, U, clamp01, mix, numbers, quiet, shady, smooth, some } from './poshak-stuff.js';

export const LINE = { z: -0.8, end: 1.42, post: -0.66, low: 1.11, high: 1.15 }, BACK = { a: [-1.86, 1.52, -2.52], b: [1.31, 1.56, -2.94], sag: 0.05 };
/** The cloth with the word: its middle, how wide, how tall. */
export const BANNER = { x: -0.585, lens: -0.386, wide: 0.55, tall: 0.31 };
const LATIN = '800 $px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif', HINDI = '$px "JaduHindi", sans-serif', V = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
let face = null; const letters = () => (face ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[poshak] could not load the Hindi letters', e)));

/** It hangs a little lower to the right, where mother stands beside what she shows: it goes past her shoulders and not across her face. */
export const high = (x) => mix(LINE.low, LINE.high, clamp01((x / LINE.end) ** 2)) - 0.066 * (x + 0.5) * clamp01(1.6 - Math.abs(x));
export const behind = (k) => [mix(BACK.a[0], BACK.b[0], k), mix(BACK.a[1], BACK.b[1], k) - BACK.sag * 4 * k * (1 - k), mix(BACK.a[2], BACK.b[2], k)];

/** One half of a peg, seen from its side, and the wire that holds the two together. */
function pegShape() {
  const half = new THREE.Shape([[0.0012, 0.004], [0.0012, -0.018], [0.0052, -0.03], [0.0078, -0.03], [0.0074, 0.002], [0.0088, 0.026], [0.0056, 0.028], [0.0022, 0.012]].map(([x, y]) => new THREE.Vector2(x, y))), list = []; for (const s of [0, Math.PI]) { const g = new THREE.ExtrudeGeometry(half, { depth: 0.0092, bevelEnabled: false }); g.translate(0, 0, -0.0046); g.rotateY(Math.PI / 2 + s); list.push({ g }); } const w = new THREE.TorusGeometry(0.0042, 0.0014, 4, 6); w.translate(0, 0.001, 0.0076); list.push({ g: w, hue: '#8c8f94' }); return together(list);
}

export class Rassi {
  /** `words`: [{ word, small, hue }] of the steps. */
  constructor(set, words) {
    this.set = set; this.words = words; this.things = []; this.own = []; const keep = (o) => { this.things.push(o); set.add(o); return o; };
    const twist = numbers(32, 32, (u, v) => { const k = 0.5 + 0.5 * Math.sin((u * 1 + v * 2) * TAU), l = 0.52 + 0.42 * k ** 0.7; return [l, l * 0.93, l * 0.8, 1]; }, { srgb: true, repeat: true }); this.own.push(twist); const cord = this.cord = new THREE.MeshStandardMaterial({ map: twist, color: '#f3e6cb', roughness: 0.95 }); this.own.push(cord);
    const rope = (f, n, r, long) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => V.clone().set(...f(i / n)))), n * 2, r, 6), uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i += 1) uv.setX(i, uv.getX(i) * long * 34); return shady(new THREE.Mesh(g, cord), true, false); };
    this.front = keep(rope((k) => { const x = mix(-LINE.end, LINE.end, k); return [x, high(x), LINE.z + 0.14 * Math.max(0, Math.abs(x) - 1.1) / 0.32]; }, 24, 0.0052, 2.8)); this.rear = keep(rope(behind, 16, 0.006, 3.2));
    // In winter a little snow lies on the rope, with gaps.
    { const parts = []; for (let i = 0, x = -LINE.end + 0.06; x < LINE.end - 0.2; i += 1) { const l = 0.11 + 0.2 * some(i, 81); parts.push([[x, LINE.z], [x + l, LINE.z], i]); x += l + 0.03 + 0.09 * some(i, 82); } const g = heap(parts, { high: 0.019, wide: 0.0095, n: 6, rough: 1.4 }), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) p.setY(i, p.getY(i) + high(p.getX(i)) + 0.001); this.white = snowStuff(); this.own.push(this.white); this.frost = keep(shady(new THREE.Mesh(g, this.white), false)); this.frost.visible = false; }
    // The two poles of bamboo with their little wheels.
    const list = []; for (const s of [-1, 1]) { const line = []; for (let i = 0; i <= 15; i += 1) { const y = (i / 15) * 1.5, knot = Math.exp(-((((y + 0.12) % 0.31) - 0.155) ** 2) / 0.00018); line.push(new THREE.Vector2(0.024 - 0.004 * (y / 1.5) + 0.004 * knot, y)); } line.push(new THREE.Vector2(0, 1.5)); list.push({ g: new THREE.LatheGeometry(line, 7), m: put(s * LINE.end, 0, LINE.post - 0.012, 0, 0.02), hue: '#c79a4e', shade: (x, y) => 0.84 + 0.2 * Math.sin(y * 20) ** 2 }); const w = new THREE.TorusGeometry(0.034, 0.012, 5, 12); list.push({ g: w, m: put(s * LINE.end, LINE.high + 0.14, LINE.post + 0.018), hue: '#a4432f' }); }
    this.pole = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }); this.own.push(this.pole); this.poles = keep(shady(new THREE.Mesh(together(list), this.pole), true, true)); this.y = this.z = 0;
    // Pegs.
    this.wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }); this.own.push(this.wood); this.pegs = keep(shady(new THREE.InstancedMesh(pegShape(), this.wood, 40), false, false)); this.pegs.frustumCulled = false; this.hue = new THREE.Color(); for (let i = 0; i < 40; i += 1) this.pegs.setColorAt(i, this.hue.set('#fff'));
    this.washing(keep); this.banner(keep); this.used = 0;
  }

  /** What dries on the rope behind: towels, a sheet, small things; they swing by themselves. */
  washing(keep) {
    const at = [], uv = [], color = [], own = [], index = [], c = new THREE.Color(); for (const [n, [k0, k1, long, hue, band]] of [[0.07, 0.17, 0.4, '#f6efe0', '#d8433a'], [0.2, 0.27, 0.34, '#8fc9d8', '#ffffff'], [0.655, 0.72, 0.42, '#f3b63a', '#c23a2b'], [0.75, 0.88, 0.56, '#f3ead6', '#2f7f7c'], [0.905, 0.955, 0.3, '#e88aa5', '#fff3e0']].entries()) { const C = 8, R = 7, from = at.length / 3; for (let j = 0; j <= R; j += 1) for (let i = 0; i <= C; i += 1) { const u = i / C, k = mix(k0, k1, u), p = behind(k), v = j / R; at.push(p[0], p[1] - v * long, p[2] + 0.012 * Math.sin(u * 13 + n) * (0.3 + v)); uv.push(u, v); own.push(n * 1.7 + 0.4, v * long); c.set((v > 0.76 && v < 0.84) || (v > 0.88 && v < 0.93) ? band : hue); color.push(c.r, c.g, c.b); if (i < C && j < R) { const o = from + j * (C + 1) + i; index.push(o, o + C + 1, o + 1, o + 1, o + C + 1, o + C + 2); } } }
    const g = new THREE.BufferGeometry(); for (const [n, l, k] of [['position', at, 3], ['uv', uv, 2], ['color', color, 3], ['own', own, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, k)); g.setIndex(index); g.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { beat: U.beat, wind: U.wind }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 own; uniform float beat; uniform float wind;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += own.y * (0.12 * sin(beat * 1.3 + own.x) + 0.1 * sin(beat * 2.1 + own.x * 2.0 + position.x * 5.0)) * (0.5 + wind);'); }; m.customProgramCacheKey = () => 'poshak-washing'; this.own.push(m); this.dries = keep(shady(new THREE.Mesh(g, m), true, true));
  }

  /** The cloth with the word. */
  banner(keep) {
    const C = 16, R = 18, at = new Float32Array((C + 1) * (R + 1) * 3), uv = [], index = []; for (let j = 0; j <= R; j += 1) for (let i = 0; i <= C; i += 1) { uv.push(i / C, 1 - j / R); if (i < C && j < R) { const o = j * (C + 1) + i; index.push(o, o + C + 1, o + 1, o + 1, o + C + 1, o + C + 2); } } const g = this.sheet = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(at.length), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); this.grid = [C, R];
    this.canvas = document.createElement('canvas'); this.canvas.width = 1024; this.canvas.height = Math.round((1024 * BANNER.tall) / BANNER.wide); const map = this.map = new THREE.CanvasTexture(this.canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = this.cloth = new THREE.MeshStandardMaterial({ map, roughness: 0.96, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.13, color: '#d6d2ca', envMapIntensity: 0.4 }); this.own.push(map, m);
    this.label = keep(shady(new THREE.Mesh(g, m), true, false)); this.label.frustumCulled = false; this.written = null; this.ready = letters().then(() => { this.here = true; this.written = null; });
  }
  /** Prints the word of step `i` on the cloth: cream, a border as if from a wooden block, English large, Hindi under it. */
  print(i) {
    if (this.written === i || !this.here) return; this.written = i; const { word, small, hue } = this.words[i], W = this.canvas.width, H = this.canvas.height, c = this.canvas.getContext('2d'); c.fillStyle = '#fdf3dc'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(190,150,90,0.07)'; for (let y = 0; y < H; y += 6) c.fillRect(0, y, W, 2); for (let x = 0; x < W; x += 6) c.fillRect(x, 0, 2, H);
    const e = 44; c.fillStyle = hue; c.globalAlpha = 0.85; for (const y of [H - 26, H - 72]) c.fillRect(22, y, W - 44, 5); for (let x = 40; x < W - 40; x += e) { c.beginPath(); c.moveTo(x, H - 31); c.lineTo(x + e / 2, H - 62); c.lineTo(x + e, H - 31); c.fill(); } c.fillStyle = '#e9a21c'; for (let x = 40; x < W - 20; x += e) { c.beginPath(); c.arc(x, H - 54, 6.5, 0, TAU); c.fill(); } c.globalAlpha = 1;
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; let S = 232; const fit = () => { c.font = LATIN.replace('$', S); return c.measureText(word).width; }; while (fit() > W - 84 && S > 90) S -= 4; const y = 60 + 0.72 * Math.max(S, 190) + 8; c.fillStyle = hue; c.fillText(word, W / 2, y); const big = 142; c.font = HINDI.replace('$', big); c.fillStyle = '#4a2211'; c.strokeStyle = '#4a2211'; c.lineWidth = 3.5; c.strokeText(small, W / 2, y + big * 1.12); c.fillText(small, W / 2, y + big * 1.12); this.map.needsUpdate = true;
  }
  /** How the word of step `i` hangs: `down` 0 rolled up under the rope, 1 all of it; `lens`: a fifth smaller and nearer to the middle for a headset; `swing`: how far it swings about the rope. */
  says(i, down, clock, lens = false, swing = 0) {
    const k = clamp01(down), o = this.label; if (i !== null) this.print(i); const seen = this.here && i !== null; o.visible = Boolean(seen) && k > 0.004; this.shown = { k: seen ? k : 0, x: lens ? BANNER.lens : BANNER.x, wide: BANNER.wide * (lens ? 0.8 : 1), tall: BANNER.tall * (lens ? 0.8 : 1) }; if (!seen) return; { const c = Math.cos(swing), s = Math.sin(swing), y = LINE.low, z = LINE.z; o.rotation.x = swing; o.position.set(0, this.y + y - (y * c - z * s), this.z + z - (y * s + z * c)); } const [C, R] = this.grid, { wide, tall, x: x0 } = this.shown, L = tall * (0.06 + 0.94 * k), p = this.sheet.getAttribute('position'), r0 = 0.0135, calm = 0.35 + 0.65 * k;
    for (let j = 0; j <= R; j += 1) { const s = (j / R) * tall; for (let c = 0; c <= C; c += 1) { const u = c / C, x = x0 + (u - 0.5) * wide, sag = 0.007 * Math.sin(Math.PI * ((u * 2) % 1)) * (1 - s / tall), hang = Math.min(s, L), q = hang / tall; let y = high(x) - 0.004 - sag - hang, z = LINE.z + 0.006 + calm * (0.0075 * q * Math.sin(u * 5.4 + clock * 0.9) + 0.007 * Math.sin(u * 11 + 1.4) * (0.35 + 0.65 * q) + 0.02 * q * q * Math.sin(clock * 0.75)); if (s > L) { const a = (s - L) / r0, r = r0 * (1 - 0.012 * a); y -= Math.sin(a) * r; z += r - Math.cos(a) * r; } p.setXYZ(j * (C + 1) + c, x, y, z); } } p.needsUpdate = true; this.sheet.computeVertexNormals(); this.sheet.getAttribute('normal').needsUpdate = true; for (const s of [-0.5, 0, 0.5]) { const x = x0 + s * (wide - 0.03); this.pin(x, high(x) + 0.004 + this.y, LINE.z + 0.004 + this.z, 0.04 * s, '#d9b27a'); }
  }

  begin() { this.used = 0; }
  shift(y, z) { this.y = y; this.z = z; for (const o of [this.front, this.frost]) o.position.set(0, y, z); this.poles.position.z = z; }
  pin(x, y, z, roll = 0, hue = '#d9b27a', turn = 0, k = 1) { if (this.used >= 40) return; this.pegs.setMatrixAt(this.used, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, turn, roll)), new THREE.Vector3(k, k, k))); this.pegs.setColorAt(this.used, this.hue.set(hue)); this.used += 1; }
  end() { this.pegs.count = this.used; this.pegs.visible = this.used > 0; this.pegs.instanceMatrix.needsUpdate = true; this.pegs.instanceColor.needsUpdate = true; }

  /** The rope's place for a piece of cloth: a matrix in the set. `on`: 'front' at x, or 'back' at k from 0 to 1. */
  place(on, at, { k = 1, turn = 0, y = 0, z = 0 } = {}) { const p = on === 'back' ? behind(at) : [at, high(at) + this.y, LINE.z + this.z]; return N.compose(V.set(p[0], p[1] + y, p[2] + z), Q.setFromEuler(E.set(0, turn, 0)), new THREE.Vector3(k, k, k)).clone(); }
  /** Pegs for a piece at the matrix `m`, `k` large. */
  pegsOf(piece, m, hue) { const l = piece.head?.pegs ?? []; for (const [x, y] of l) { if (x === null) continue; V.set(x, (y ?? 0), 0).applyMatrix4(m); this.pin(V.x, V.y + 0.004, V.z + 0.002, 0.05 * Math.sin(x * 90), hue, 0, 1.12); } }
  remove() { for (const o of this.things) { o.removeFromParent(); o.geometry.dispose(); o.dispose?.(); } for (const m of this.own) m.dispose(); }
}
void quiet; void smooth; void some; void U;
