/**
 * What mother cooks with in "My home" (gharaunda.js): the gas stove and its ring of blue flames, the pot, the board and the pin, the iron plate, the roti that
 * puffs up, and steam. (chulha: hearth.) The stove, the fire, the steam and the roti are those of the kitchen lesson, with the light of this house.
 *
 * `Lau`: the flames of one burner; they catch one after another round the ring, stand high or low, and bend outwards under a pot. `Bhaap`: a plume of steam on a
 * sheet that always faces the child. `Roti`: one closed skin, from a ball of dough to a balloon; the browning follows a picture of numbers
 * (tools/build/gharaunda-pictures.js). Registers nothing.
 */
import { BLACK, BRASS, CAST, GLOSS, IRON, LIT, MIRROR, PALE, PLAIN, SHEET, STEEL, TAWA, TEAK, WOOD, block, casts, dim, mesh, of, rod, set, sheet, spun } from './gharaunda-dhatu.js';
import { inHouse } from './gharaunda-dhoop.js';
import { TAU, U, clamp01, mix, patch, picture, quiet, shady, smooth, some } from './gharaunda-stuff.js';

const WHITE = of('#eee9dc', 0.4, 0, GLOSS), HOLE = of('#0a0908', 0.9, 0, PLAIN), RICE = of('#fbf5e8', 0.6, 0, PLAIN);
const thing = (name) => { const g = new THREE.Group(); g.name = `gharaunda-${name}`; return g; };
/** A soft line of points: each [r, y, open]. */
export const curve = (pts, n, own) => { const c = new THREE.CatmullRomCurve3(pts.map(([r, y, s = 1]) => new THREE.Vector3(r, y, s)), false, 'centripetal'); return Array.from({ length: n + 1 }, (_, i) => { const p = c.getPoint(i / n); return own ? [Math.max(0.0008, p.x), p.y, clamp01(p.z), own] : [Math.max(0.0008, p.x), p.y, clamp01(p.z)]; }); };

/* ------------------------------------------------------------------ the gas stove -- */
/** `big`: how much wider its burners are than those of a small stove. */
export const STOVE = { wide: 0.62, deep: 0.34, top: 0.083, rest: 0.140, big: 1.18, burners: [-0.165, 0.085], at: -0.012, knobs: [[0.266, -0.078], [0.266, 0.060]] };
export function makeStove(stuff) {
  const g = thing('stove'), P = [], { wide: w, deep: d, top, rest, burners, at } = STOVE, near = (x, z) => Math.min(...burners.map((b) => Math.hypot(x - b, z - at)));
  // The body: a steel tray with a rolled edge, a lower front with the knobs.
  P.push(set(dim(block(w, 0.05, d, 0.014, SHEET), (x, y) => 0.35 + 0.65 * clamp01((y + 0.03) / 0.03)), { at: [0, top - 0.029, 0] }));
  P.push(sheet(12, 24, (u, v) => { const x = mix(-w / 2 + 0.012, w / 2 - 0.012, v), z = mix(-d / 2 + 0.012, d / 2 - 0.012, u), r = near(x, z) / STOVE.big, e = Math.min(x + w / 2, w / 2 - x, z + d / 2, d / 2 - z) - 0.012; return [x, top - 0.0035 + 0.0035 * smooth(1 - e / 0.012) - 0.003 * smooth((0.1 - r) / 0.012), z, 0.55 + 0.45 * smooth((r - 0.03) / 0.09)]; }, STEEL, { flip: true, lay: (u, v, p) => [p[0], p[2]] }));
  P.push(set(block(w * 0.93, 0.036, 0.012, 0.005, of('#16181b', 0.12, 0, GLOSS)), { at: [0, top - 0.03, d / 2] })); for (const x of [-1, 1]) for (const z of [-1, 1]) P.push(set(spun([[0.012, 0, 0.3], [0.014, 0.004, 0.4], [0.013, 0.03, 0.3]], of('#151515', 0.8), { round: 12 }), { at: [x * (w / 2 - 0.045), 0, z * (d / 2 - 0.04)] }));
  for (const b of burners) {
    const N = [];
    // Bowl, brass burner with its holes, the black rest with five arms.
    N.push(spun([[0.072, top - 0.004, 0.55], [0.076, top + 0.001, 0.8], [0.081, top + 0.0025, 1], [0.086, top + 0.001, 0.9], [0.089, top - 0.003, 0.7]], BLACK, { round: 36 })); N.push(spun([[0.02, top - 0.004, 0.3], [0.036, top - 0.002, 0.35], [0.037, top + 0.004, 0.5], [0.029, top + 0.006, 0.5], [0.029, top + 0.006, 0.5], [0.031, top + 0.011, 0.7]], CAST, { round: 22 }));
    N.push(spun([[0.031, top + 0.0105, 0.6], [0.0335, top + 0.012, 0.8], [0.0335, top + 0.019, 0.95], [0.0315, top + 0.0215, 1], [0.022, top + 0.0225, 1], [0.0205, top + 0.0205, 0.8], [0.011, top + 0.0205, 0.8], [0.009, top + 0.0235, 1], [0.001, top + 0.0245, 1]], BRASS, { round: 26 }));
    for (let i = 0; i < 26; i += 1) { const a = (i / 26) * TAU; N.push(set(block(0.0026, 0.004, 0.0016, 0, HOLE), { at: [Math.sin(a) * 0.0334, top + 0.0155, Math.cos(a) * 0.0334], turn: [0, a, 0] })); }
    N.push(spun([[0.079, top + 0.013, 0.6], [0.084, top + 0.0135, 0.8], [0.0855, top + 0.017, 1], [0.083, top + 0.0195, 1], [0.079, top + 0.0195, 0.9], [0.0775, top + 0.0165, 0.6], [0.079, top + 0.013, 0.6]], CAST, { round: 32 }));
    for (let i = 0; i < 5; i += 1) { const a = (i / 5) * TAU + 0.3; N.push(set(rod([[0, top + 0.001, 0.088], [0, top + 0.016, 0.086], [0, rest - 0.012, 0.089], [0, rest - 0.0035, 0.083], [0, rest - 0.0035, 0.066], [0, rest - 0.0045, 0.044]], (k) => 0.0038 - 0.0008 * k, CAST, { round: 5, steps: 8, tension: 0.3 }), { turn: [0, a, 0] })); }
    P.push(set(N, { at: [b, 0, at], size: [STOVE.big, 1, STOVE.big] }));
  }
  const body = mesh(stuff, P); g.add(body);
  // Knobs: black, with a grip and a white mark, on the right end of its top, where nobody has to reach over a flame.
  const K = [spun([[0.0215, 0, 0.5], [0.022, 0.003, 0.9], [0.021, 0.005, 0.9], [0.021, 0.005, 0.8], [0.0185, 0.007, 0.9], [0.0175, 0.017, 1], [0.0155, 0.0195, 1], [0.001, 0.02, 1]], BLACK, { round: 20 }), set(block(0.0085, 0.013, 0.036, 0.004, BLACK, { grain: 2 }), { at: [0, 0.0235, 0] }), set(block(0.0022, 0.0015, 0.012, 0.0006, WHITE, { grain: 2 }), { at: [0, 0.0302, 0.0095] }), spun([[0.0215, 0, 0.6], [0.0245, 0.0005, 0.9], [0.0245, 0.002, 1], [0.0215, 0.0025, 1]], MIRROR, { round: 20 })];
  g.knobs = STOVE.knobs.map(([x, z]) => { const m = mesh(stuff, K); m.position.set(x, top - 0.0025, z); m.scale.setScalar(1.12); g.add(m); return m; }); g.body = body; casts(g, set(block(w - 0.01, 0.045, d - 0.01, 0, SHEET), { at: [0, top - 0.03, 0] }), burners.map((b) => set(spun([[0.094, top + 0.014], [0.098, top + 0.018]], CAST, { round: 16 }), { at: [b, 0, at] })), STOVE.knobs.map(([x, z]) => set(block(0.03, 0.026, 0.03, 0, BLACK), { at: [x, top + 0.013, z] }))); return g;
}

/* ------------------------------------------------------------------ rolling board and rolling pin -- */
export const BOARD = { r: 0.134, top: 0.034 };
export function makeBoard(stuff) { const g = thing('board'), { r, top } = BOARD; g.add(mesh(stuff, spun([[0.001, top - 0.016, 0.3], [r - 0.012, top - 0.016, 0.35], [r - 0.004, top - 0.013, 0.6], [r - 0.0005, top - 0.008, 0.9], [r, top - 0.004, 1], [r - 0.003, top - 0.0006, 1], [r - 0.006, top, 1]], PALE, { round: 64 }), sheet(3, 64, (u, v) => { const a = v * TAU, q = u * (r - 0.006); return [-Math.sin(a) * q, top, -Math.cos(a) * q, 1]; }, PALE, { flip: false, lay: (u, v, p) => [p[0], p[2]] }), [0, 1, 2].map((i) => set(spun([[0.011, 0, 0.3], [0.014, 0.003, 0.5], [0.015, 0.009, 0.5], [0.012, 0.018, 0.4]], TEAK, { round: 14 }), { at: [Math.sin((i * TAU) / 3) * r * 0.66, 0, Math.cos((i * TAU) / 3) * r * 0.66] })))); casts(g, spun([[0.001, top - 0.016], [r - 0.004, top - 0.014], [r - 0.004, top - 0.003], [0.001, top - 0.003]], PALE, { round: 18 })); return g; }
/** Lies along x, its middle at the origin. */
export const PIN = { long: 0.36, r: 0.0205 };
export function makePin(stuff) {
  const g = thing('pin'), R = PIN.r, H = PIN.long / 2, line = [[0.001, -H, 0.9], [0.006, -H + 0.0006, 1], [0.0098, -H + 0.004, 1], [0.0108, -H + 0.011, 1], [0.0092, -H + 0.019, 0.9], [0.0066, -H + 0.024, 0.75], [0.0078, -H + 0.032, 1], [0.0102, -H + 0.047, 1], [0.0096, -H + 0.062, 1], [0.0068, -H + 0.071, 0.7], [0.0088, -H + 0.0745, 0.9], [0.0145, -H + 0.0775, 1], [0.0178, -H + 0.083, 1], [0.0195, -H + 0.1, 1], [R, -H + 0.14, 1], [R + 0.0004, 0, 1]], all = [...line, ...line.slice(0, -1).reverse().map(([r, y, s]) => [r, -y, s])];
  // The grain runs along it, not round it: lay and comb are turned.
  const parts = spun(all, of('#a8692f', 0.42, 0, WOOD), { round: 22 }).map((n) => { const uv = n.uv.slice(), comb = n.comb.slice(); for (let i = 0; i < uv.length; i += 2) { const a = uv[i]; uv[i] = uv[i + 1] + 0.31; uv[i + 1] = a * 0.7; } for (let i = 0; i < comb.length; i += 3) comb.set([0, 1, 0], i); return { ...n, uv, comb }; }); g.turning = mesh(stuff, set(parts, { turn: [0, 0, Math.PI / 2] })); g.add(g.turning); casts(g.turning ?? g, set(spun([[0.007, -H], [0.009, -H + 0.07], [0.0185, -H + 0.09], [0.0185, H - 0.09], [0.009, H - 0.07], [0.007, H]], TEAK, { round: 10 }), { turn: [0, 0, Math.PI / 2] })); return g;
}

/* ------------------------------------------------------------------ the tawa -- */
/** Iron, a little hollow; its handle points to +x. The place of the roti is `TAWA_IN.y` above its foot. */
export const TAWA_IN = { r: 0.15, y: 0.0046, hollow: 0.0125 };
export const tawaAt = (r) => TAWA_IN.y + TAWA_IN.hollow * (r / TAWA_IN.r) ** 2.6;
export function makeTawa(stuff) {
  const g = thing('tawa'), R = TAWA_IN.r, up = Array.from({ length: 9 }, (_, i) => { const r = Math.max(0.0008, (i / 8) * R); return [r, tawaAt(r), 0.75 + 0.25 * (r / R)]; }), under = up.map(([r, y]) => [r, y - 0.0046 + (r > R * 0.98 ? 0.001 : 0), 0.45]);
  g.add(mesh(stuff, spun([...under, [R + 0.0016, tawaAt(R) - 0.0022, 0.8], [R + 0.0012, tawaAt(R) + 0.0002, 1], ...up.slice().reverse()], TAWA, { round: 52 }),
    // A flat iron strap, riveted, with a wooden grip at its end and a ring to hang it by.
    set(block(0.024, 0.0026, 0.022, 0.001, CAST), { at: [R + 0.001, tawaAt(R) + 0.001, 0], turn: [0, 0, 0.2] }), rod([[R - 0.004, tawaAt(R) + 0.0005, 0], [R + 0.03, 0.022, 0], [R + 0.075, 0.034, 0], [R + 0.09, 0.0365, 0]], 0.0042, CAST, { round: 8, steps: 12, flat: 2.2 }), rod([[R + 0.074, 0.034, 0], [R + 0.11, 0.0405, 0], [R + 0.158, 0.0475, 0], [R + 0.196, 0.051, 0]], (k) => 0.0083 + 0.0036 * Math.sin(Math.PI * clamp01(0.1 + 0.8 * k)) - 0.004 * smooth((k - 0.94) / 0.06), TEAK, { round: 11, steps: 11, flat: 1.25 }), set(spun([[0.0062, -0.0012, 0.8], [0.0078, 0, 1], [0.0062, 0.0012, 0.8], [0.0046, 0, 0.7], [0.0062, -0.0012, 0.8]], STEEL, { round: 16 }), { at: [R + 0.203, 0.0518, 0], turn: [Math.PI / 2, 0, 0] }), [-0.006, 0.006].map((z) => set(spun([[0.0028, 0, 0.8], [0.0026, 0.0012, 1], [0.001, 0.0018, 1]], STEEL, { round: 10 }), { at: [R - 0.004, tawaAt(R) + 0.0024, z] })))); casts(g, spun([[0.001, 0.001], [R * 0.7, 0.004], [R - 0.002, tawaAt(R) - 0.003]], TAWA, { round: 20 }), rod([[R, tawaAt(R), 0], [R + 0.09, 0.0365, 0], [R + 0.196, 0.051, 0]], 0.008, TEAK, { round: 5, steps: 3 })); return g;
}

/* ------------------------------------------------------------------ the pot -- */
/** A wide pot of steel with a rim to lift it by; rice boils in it. */
export const PATILA = { r: 0.118, tall: 0.128 };
export function makePatila(stuff) {
  const g = thing('patila'), { r, tall: h } = PATILA; g.add(mesh(stuff, spun([[0.001, 0.0005, 0.3], [r - 0.02, 0.0005, 0.35], ...curve([[r - 0.013, 0.002, 0.5], [r - 0.003, 0.012, 0.8], [r, 0.03, 1], [r, h - 0.012, 1]], 8), [r + 0.012, h - 0.003, 1], [r + 0.0135, h, 1], [r + 0.012, h + 0.0015, 1], [r - 0.002, h - 0.006, 0.9], [r - 0.003, h - 0.03, 0.6], [r - 0.003, 0.02, 0.3]], STEEL, { round: 44 }), spun([[r + 0.0004, h * 0.60, 0.7], [r + 0.0018, h * 0.615, 1], [r + 0.0018, h * 0.635, 1], [r + 0.0004, h * 0.65, 0.8]], MIRROR, { round: 44 }), sheet(8, 40, (u, v) => { const a = v * TAU, q = u * (r - 0.0035); return [-Math.sin(a) * q, h - 0.024 + 0.0035 * Math.sin(a * 5 + u * 9) * u * (1 - u) * 2 + 0.003 * Math.cos(u * 23 + a * 3) * (1 - u), -Math.cos(a) * q, 0.62 + 0.38 * smooth((1 - u) / 0.3)]; }, RICE))); casts(g, spun([[0.001, 0.002], [r - 0.004, 0.006], [r - 0.003, h - 0.002]], STEEL, { round: 14 })); return g;
}

/* ------------------------------------------------------------------ fire and steam -- */
const HOLES = 26, OVER = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
export class Lau {
  /** `at`: the place of the burner on its stove. */
  constructor(on, at) {
    const N = 7, g = new THREE.InstancedBufferGeometry(), p = [], list = []; for (let i = 0; i <= N; i += 1) p.push(-1, i / N, 0, 1, i / N, 0); for (let i = 0; i < N; i += 1) list.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(list); const way = new Float32Array(HOLES * 2 * 4);
    for (let i = 0; i < HOLES * 2; i += 1) { const k = i % HOLES, small = i >= HOLES; way.set([((k + (small ? 0.5 : 0)) / HOLES) * TAU, some(i, 3), small ? 0.5 : 0.85 + 0.3 * some(i, 5), Math.min(k, HOLES - k) / (HOLES / 2)], i * 4); } g.setAttribute('way', new THREE.InstancedBufferAttribute(way, 4)); g.instanceCount = HOLES * 2;
    this.u = { beat: U.beat, lit: { value: 0 }, high: { value: 1 }, pot: { value: 0 }, turn: { value: 0 } };
    this.mesh = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ ...OVER, side: THREE.DoubleSide, uniforms: this.u, vertexShader: /* glsl */ `attribute vec4 way; uniform float beat, lit, high, pot; varying vec2 at; varying float on, own, tip;
      float wob(float a) { return sin(a) * 0.6 + sin(a * 2.3 + 1.0) * 0.4; }
      void main() {
        float k = position.y, a = way.x, here = smoothstep(way.w * 0.9, way.w * 0.9 + 0.1, lit); on = here; own = way.y; at = vec2(position.x, k); vec3 out0 = vec3(sin(a), 0.0, cos(a)), side0 = vec3(cos(a), 0.0, -sin(a));
        float fl = 0.5 + 0.5 * wob(beat * (9.0 + 5.0 * way.y) + way.y * 40.0), slow = 0.5 + 0.5 * wob(beat * 2.1 + a * 3.0), tall = mix(0.013, 0.060, high) * way.z * (0.80 + 0.20 * fl + 0.12 * slow) * here; tip = smoothstep(0.80, 1.0, fl) * smoothstep(0.35, 0.85, slow) * step(0.8, way.z);
        // Out of the hole, then up; under a pot it bends out again.
        float bend = mix(0.010, 0.016, high), lay = pot * smoothstep(0.35, 1.0, k * high) * 0.052; vec3 p = out0 * (0.0332 + bend * (1.0 - exp(-k * 3.0)) + lay) + vec3(0.0, ${(STOVE.top + 0.0152).toFixed(4)} + tall * (k - 0.10 * (1.0 - exp(-k * 5.0))) * (1.0 - 0.25 * pot * k), 0.0);
        p.y = mix(p.y, min(p.y, ${(STOVE.rest - 0.007).toFixed(4)}), pot); p += side0 * 0.0016 * k * wob(beat * 7.0 + way.y * 30.0 + k * 3.0) + out0 * 0.0012 * k * wob(beat * 6.0 + way.y * 17.0);
        vec4 q = modelViewMatrix * vec4(p, 1.0); vec3 axis = normalize((modelViewMatrix * vec4(out0 * 0.25 * (1.0 - k) + vec3(0.0, 1.0, 0.0), 0.0)).xyz), across = normalize(cross(axis, normalize(q.xyz))); float size = length(modelMatrix[1].xyz); q.xyz += across * position.x * 0.0078 * size * mix(0.75, 1.1, way.z) * mix(0.7, 1.0, high);
        gl_Position = projectionMatrix * q; }`,
    fragmentShader: /* glsl */ `varying vec2 at; varying float on, own, tip; uniform float high;
      void main() { if (on < 0.01) discard; float k = at.y, x = abs(at.x); float body = 0.92 * pow(max(k * 1.35 + 0.08, 0.001), 0.45) * pow(max(1.0 - k, 0.0), 0.72); float d = body - x, skin = smoothstep(0.0, 0.16, d); float edge = skin * (1.0 - 0.55 * smoothstep(0.08, 0.42, d));
        float ck = k / 0.52, cone = 0.62 * pow(max(ck * 1.2 + 0.1, 0.001), 0.4) * pow(max(1.0 - ck, 0.0), 0.7), cd = cone - x, inner = smoothstep(0.0, 0.14, cd), rim = inner * (1.0 - 0.6 * smoothstep(0.06, 0.3, cd));
        vec3 blue = mix(vec3(0.02, 0.13, 1.0), vec3(0.10, 0.12, 0.95), k), c = blue * mix(0.55 * skin, edge, 0.6) * 1.2 * (1.0 - 0.35 * k) + vec3(0.06, 0.46, 1.35) * rim * 0.95; float a = 0.86 * skin * (1.0 - 0.45 * k) + 0.1 * inner;
        float t = smoothstep(0.55, 0.9, k) * skin * tip; c += vec3(1.5, 0.72, 0.16) * t * 0.8; a += 0.12 * t; float foot = smoothstep(0.0, 0.06, k); gl_FragColor = vec4(c, min(a, 0.95)) * on * foot;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }))); this.mesh.frustumCulled = false; this.mesh.position.set(at, 0, STOVE.at); this.mesh.scale.set(STOVE.big, 1, STOVE.big); this.mesh.renderOrder = 6; on.add(this.mesh);
  }
  /** `lit`: how far round the ring it has caught (0 to 1); `high`: 0 low, 1 full; `pot`: something stands over it. */
  show(lit, high = 1, pot = 0) { this.u.lit.value = lit; this.u.high.value = high; this.u.pot.value = pot; this.mesh.visible = lit > 0.001; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/** Numbers that repeat: two kinds of cloud, for steam and mist. */
let clouds = null, users = 0;
function cloudMap() {
  if (clouds) return clouds; const S = 128, cell = (n, own) => { const v = Array.from({ length: n * n }, (_, i) => some(i + own * 97, own + 1)); return (x, y) => { const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y), f = (k) => k * k * k * (k * (k * 6 - 15) + 10), a = f(X - i), b = f(Y - j), g = (p, q) => v[(((q % n) + n) % n) * n + (((p % n) + n) % n)]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; }; }, L = [4, 8, 16, 32].map((n, i) => [cell(n, i), cell(n, i + 7)]), data = new Uint8Array(S * S * 4);
  for (let j = 0, o = 0; j < S; j += 1) for (let i = 0; i < S; i += 1, o += 4) { const x = (i + 0.5) / S, y = (j + 0.5) / S, s = (w) => L.reduce((a, l, q) => a + l[w](x, y) * [0.5, 0.27, 0.15, 0.08][q], 0); data[o] = s(0) * 255; data[o + 1] = s(1) * 255; data[o + 2] = (0.6 * L[2][0](y, x) + 0.4 * L[3][1](y, x)) * 255; data[o + 3] = 255; }
  clouds = new THREE.DataTexture(data, S, S, THREE.RGBAFormat); clouds.wrapS = clouds.wrapT = THREE.RepeatWrapping; clouds.magFilter = THREE.LinearFilter; clouds.minFilter = THREE.LinearMipmapLinearFilter; clouds.generateMipmaps = true; clouds.needsUpdate = true; return clouds;
}
export class Bhaap {
  /** `wide`, `tall`: metres of the sheet; its lower middle is the mouth. `down`: it falls. */
  constructor(on, { wide = 0.24, tall = 0.36, mouth = 0.18, speed = 1, down = false } = {}) {
    users += 1; this.u = { map: { value: cloudMap() }, beat: { value: 0 }, much: { value: 0 }, jet: { value: 0 }, grown: { value: 1 }, mouth: { value: mouth }, shape: { value: new THREE.Vector2(wide, tall) }, lean: { value: 0 }, own: { value: some(users, 2) * 9 }, tint: { value: new THREE.Color(down ? '#dcebf2' : '#fff4e2') } }; this.speed = speed; this.down = down; const g = new THREE.PlaneGeometry(1, 1, 6, 12); g.translate(0, 0.5, 0);
    this.mesh = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ ...OVER, side: THREE.DoubleSide, uniforms: this.u, vertexShader: /* glsl */ `uniform vec2 shape; uniform float lean; varying vec2 at; varying float side;
      void main() { at = vec2(position.x * 2.0, position.y); vec4 foot = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 up = modelMatrix[1].xyz, to = cameraPosition - foot.xyz; to -= normalize(up) * dot(to, normalize(up)); vec3 right = normalize(cross(up, to)) * length(up); side = dot(right, vec3(-0.8, 0.0, 0.4)); vec3 p = foot.xyz + right * (position.x * shape.x + lean * position.y * position.y) + up * position.y * shape.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: /* glsl */ `uniform sampler2D map; uniform float beat, much, jet, mouth, own, grown; uniform vec2 shape; uniform vec3 tint; varying vec2 at; varying float side;
      void main() { if (much < 0.004) discard; float k = at.y, x = at.x; float r = shape.x / shape.y; float t = beat;
        vec2 p = vec2(x * 0.5 * r, k); vec2 w1 = texture2D(map, p * vec2(1.5, 0.9) + vec2(own, own * 0.3 - t * 0.34)).rg - 0.5; x += (0.55 * w1.x + 0.25 * sin(k * 7.0 - t * 2.1 + own * 9.0) * 0.5) * k * mix(1.2, 0.35, jet); vec2 q = p * vec2(1.9, 0.85) + w1 * 0.30 + vec2(own * 1.7, -t * mix(0.52, 2.2, jet)); vec2 w2 = texture2D(map, q * 1.9 + 0.3).rg - 0.5; float n = texture2D(map, q + w2 * 0.2).r, fine = texture2D(map, q * 2.7 - vec2(0.0, t * 0.5)).b;
        float open = mix(mouth + (1.0 - mouth) * pow(k, 0.72) * 0.8, 0.07 + 0.62 * pow(k, 1.1), jet), edge = 1.0 - smoothstep(0.25, 1.0, abs(x) / open); float dens = mix(smoothstep(0.24, 0.86, n * 0.92 + fine * 0.10), 0.45 + 0.75 * smoothstep(0.3, 0.7, n * 0.75 + fine * 0.3), jet * (1.0 - 0.6 * k));
        float life = smoothstep(0.0, mix(0.10, 0.02, jet), k) * (1.0 - smoothstep(mix(0.35, 0.5, jet), 1.0, k)) * smoothstep(grown + 0.02, grown - 0.18, k); float a = clamp(dens * edge * edge * life * much, 0.0, 0.92); a *= smoothstep(1.0, 0.8, abs(at.x));
        float lit = clamp(0.76 + 0.24 * (-x * sign(side)) + 0.35 * (n - 0.5), 0.0, 1.15); vec3 c = tint * lit; /* where the cloud ends towards the sun it glows */ float rimE = smoothstep(0.10, 0.45, abs(x) / open) * smoothstep(1.0, 0.55, abs(x) / open) * smoothstep(-0.2, 0.7, -x * sign(side)); c += vec3(0.42, 0.24, 0.08) * rimE * ${down ? '0.0' : '1.0'}; gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb *= a; }` }))); if (down) this.mesh.rotation.z = Math.PI; this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; on.add(this.mesh);
  }
  /** `much`: how thick (0 to 1), `jet`: 1 a sharp thin breath, `grown`: how far up it has come, `t`: its own clock. */
  show(t, much, { jet = 0, grown = 1.2, lean = 0 } = {}) { this.u.beat.value = t * this.speed; this.u.much.value = much; this.u.jet.value = jet; this.u.grown.value = grown; this.u.lean.value = lean; this.mesh.visible = much > 0.004; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); users -= 1; if (!users) { clouds?.dispose(); clouds = null; } }
}

/* ------------------------------------------------------------------ the roti -- */
let numbersOf = null, rotis = 0;
export class Roti {
  constructor(on, { rings = 22, round = 56, own = 0 } = {}) {
    rotis += 1; numbersOf ??= picture('gharaunda_roti.webp', { raw: true }); const g = new THREE.BufferGeometry(), at = [], list = [], all = rings * 2; for (let i = 0; i <= all; i += 1) for (let j = 0; j <= round; j += 1) { const k = i / all, up = k < 0.5, d = up ? k * 2 : (1 - k) * 2; at.push(Math.sin((d * Math.PI) / 2) ** 0.9, (j / round) * TAU, up ? 1 : -1); } for (let i = 0; i < all; i += 1) for (let j = 0; j < round; j += 1) { const a = i * (round + 1) + j, b = a + round + 1; list.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(at.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(list);
    const u = this.u = { form: { value: new THREE.Vector4(0.028, 0.028, 1, own) }, puff: { value: 0 }, blister: { value: 0 }, cook: { value: 0 }, under: { value: 0 }, pin: { value: new THREE.Vector4(0, 1, 0, 0.0205) }, fold: { value: 0 }, spots: { value: numbersOf }, stir: { value: 0 }, beat: U.beat };
    const m = this.stuff = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.86, metalness: 0 });
    const SHAPE = /* glsl */ `uniform vec4 form, pin; uniform float puff, blister, fold, stir, beat; uniform sampler2D spots;
vec2 lay(float d, float a) { return vec2(sin(a), cos(a)) * d; }
vec3 skin(float d, float a, float s) {
  float uneven = 1.0 + (1.0 - form.z) * (0.028 * sin(a * 2.0 + form.w * 5.0) + 0.018 * sin(a * 3.0 + 1.0 + form.w) + 0.007 * sin(a * 7.0 + form.w * 3.0)); vec2 q = lay(d, a); vec4 N = texture2D(spots, q * 0.5 + 0.5); float n = mix(7.0, 2.0, form.z), fall = pow(max(1.0 - pow(min(d, 1.0), n), 0.0), 1.0 / n), R = form.x * uneven * (1.0 - 0.055 * puff), h = form.y; vec3 p = vec3(q.x * R, h + s * h * fall, q.y * R);
  float dome = pow(max(1.0 - pow(min(d, 1.0), 2.3), 0.0), 0.62), swell = (0.92 + 0.10 * sin(q.x * 3.0 + form.w) * cos(q.y * 2.4) + 0.12 * (N.g - 0.3) * (1.0 - 0.6 * puff)); float full = 0.54 * form.x; float lift = puff * full * 0.44 * smoothstep(0.25, 1.0, d);
  if (s > 0.0) p.y += max(puff * full * dome * swell, blister * 0.012 * N.g * smoothstep(1.0, 0.8, d)) + lift; else p.y += lift + blister * 0.0012 * smoothstep(0.6, 1.0, d);
  p.y -= fold * (p.x * p.x * 0.7 + p.z * p.z) / max(form.x, 0.01) * 0.55; p.y += puff * 0.0012 * sin(beat * 9.0 + d * 5.0) * stir * dome;
  // Under the pin: a dent across, and a soft roll of dough before it.
  float c = cos(pin.z), sn = sin(pin.z), along = p.x * sn + p.z * c - pin.x, D = abs(along), rp = pin.w; float low = D < rp ? pin.y - sqrt(max(rp * rp - D * D, 0.0)) : 1.0; p.y = min(p.y, max(low, 0.0006)); return p; }`;
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = patch(s.vertexShader, [['#include <common>', `#include <common>\n${SHAPE}\nvarying vec2 vLay; varying float vSide, vD;`],
      ['#include <beginnormal_vertex>', 'vec3 P0 = skin(position.x, position.y, position.z); float e1 = 0.016, dd = position.x > 0.5 ? -e1 : e1; vec3 A = skin(max(position.x + dd, 0.001), position.y, position.z) - P0, B = skin(max(position.x, 0.02), position.y + 0.05, position.z) - skin(max(position.x, 0.02), position.y - 0.05, position.z); vec3 objectNormal = position.x > 0.985 ? vec3(sin(position.y), 0.25 * position.z, cos(position.y)) : cross(A, B) * sign(dd) * position.z; objectNormal = length(objectNormal) > 1e-12 ? normalize(objectNormal) : vec3(0.0, position.z, 0.0); if (dot(objectNormal, vec3(0.0, position.z, 0.0)) < 0.0 && position.x < 0.9) objectNormal = -objectNormal;'],
      ['#include <begin_vertex>', 'vec3 transformed = P0; vLay = lay(mix(position.x, asin(min(position.x, 1.0)) * 0.6366, 0.62 * puff), position.y); vSide = position.z; vD = position.x;']]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>\nvarying vec2 vLay; varying float vSide, vD; uniform sampler2D spots; uniform float cook, under, puff; uniform vec4 form;
vec3 bend(vec3 N, float h, float face) { vec3 p = -vViewPosition, sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1) * face; vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize((abs(det) + 1e-12) * N - g); }`],
        ['#include <color_fragment>', /* glsl */ `#include <color_fragment>
vec2 L = vSide > 0.0 ? vLay : vec2(-vLay.x, vLay.y).yx; float cs = cos(form.w * 2.3), sn = sin(form.w * 2.3); L = mat2(cs, sn, -sn, cs) * L; vec4 S = texture2D(spots, L * 0.485 + 0.5), F = texture2D(spots, L * 1.7 + 0.21); float K = vSide > 0.0 ? cook : under;
vec3 raw = vec3(0.60, 0.44, 0.255), done = vec3(0.64, 0.465, 0.26); vec3 c = mix(raw, done, smoothstep(0.0, 0.5, K)); c *= 0.94 + 0.12 * F.r; c = mix(c, vec3(0.74, 0.66, 0.52), 0.32 * smoothstep(0.45, 0.8, F.g) * (1.0 - form.z)); // flour
float brown = smoothstep(1.0 - 0.72 * K, 1.18 - 0.5 * K, S.r + 0.25 * K * S.g), tan0 = smoothstep(0.9 - 0.65 * K, 1.5 - 0.7 * K, S.r + 0.2 * S.g); c = mix(c, vec3(0.50, 0.28, 0.10), 0.55 * tan0 * step(0.02, K)); c = mix(c, vec3(0.26, 0.105, 0.03), 0.88 * brown * step(0.02, K)); c = mix(c, vec3(0.085, 0.036, 0.016), 0.8 * smoothstep(0.55, 1.0, K) * S.b); diffuseColor.rgb = c; float relief = 0.0011 * S.g * K + 0.00035 * F.g - 0.0006 * brown;`],
        ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = bend(normal, relief, faceDirection);'],
        // Light goes a little way into dough, and through the skin of a full roti.
        ['#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\nvec3 sunIn = directionalLights[0].color * sunHere(vAt, inverseTransformDirection(directionalLights[0].direction, viewMatrix)); float wrap = clamp(0.5 - 0.5 * dot(normal, directionalLights[0].direction), 0.0, 1.0); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.72, 0.40) * sunIn * (0.05 + 0.10 * puff) * wrap;\n#endif'], ['#include <opaque_fragment>', 'if (!(dot(outgoingLight, vec3(1.0)) < 400.0)) outgoingLight = diffuseColor.rgb;\n#include <opaque_fragment>'],
      ]); }; m.customProgramCacheKey = () => 'gharaunda-roti'; inHouse(m, { flame: true });
    this.mesh = shady(new THREE.Mesh(g, m), false, true); this.mesh.frustumCulled = false; this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); this.mesh.customDepthMaterial.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = patch(s.vertexShader, [['#include <common>', `#include <common>\n${SHAPE}`], ['#include <begin_vertex>', 'vec3 transformed = skin(position.x, position.y, position.z);']]); }; on.add(this.mesh);
  }
  /** `k` 0 a ball, 1 rolled out to `wide`: the dough stays as much as it was. */
  rolled(k, wide = 0.108, ball = 0.0285) { const V = (4 / 3) * ball ** 3, r = ball + (wide - ball) * k, round = Math.max(0, 1 - k * 3.2) ** 1.2, half = V / (r * r) / (4 / 3 + (2 - 4 / 3) * (1 - round)); this.u.form.value.set(r, Math.min(ball, half), round, this.u.form.value.w); return { r, tall: 2 * Math.min(ball, half) }; }
  /** The pin over it: how far from the middle, how high its axis, turned by. */
  pin(away, y, turn = 0) { this.u.pin.value.set(away, y, turn, 0.0205); }
  /** `k`: how far its edges hang down while it lies over a hand. */
  hang(k) { this.u.fold.value = k; }
  noPin() { this.u.pin.value.y = 1; }
  heat({ puff = 0, blister = 0, cook = 0, under = cook, stir = 0 }) { const u = this.u; u.puff.value = puff; u.blister.value = blister; u.cook.value = cook; u.under.value = under; u.stir.value = stir; }
  remove() { this.mesh.geometry.dispose(); this.stuff.dispose(); this.mesh.customDepthMaterial.dispose(); rotis -= 1; if (!rotis) { numbersOf?.dispose(); numbersOf = null; } }
}
