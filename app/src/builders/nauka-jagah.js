/**
 * The six places on the river of "Three-letter words" (nauka.js): lotus bay, salt pans, duck pond, sand bank, honey tree, palace shore. One is seen at a time.
 *
 * Every place has the same bones, so that letters and words can always be read: open deep water before the child, a low far shore, and behind the hanging word
 * calm wooded hills in the air of the hour (nauka-pahad.js). Before it, with light between them, a wood of crowns, single trees with leaves and trunks at the sides,
 * and mist on the water. `HIGH[place](x, z)` is the height of the ground. Trees: assets/textures/nauka_van.webp (tools/build/nauka-van.js). Registers nothing.
 */
import { L } from './nauka-gagan.js';
import { hills } from './nauka-pahad.js';
import { GHAT, GRASS, arcOf, block, freed, ghat, ground, heap, leafy, made, mound, near, rake, salty, stony, strew, tile, tufts, wave, wetted } from './nauka-tat.js';
import { TAU, mix, quiet, ramp, shady, smooth, some } from './nauka-stuff.js';

const C = (h) => new THREE.Color(h), VAN = 'nauka_van.webp', WALL = 640 / 1536;
/* ------------------------------------------------------------------------------------------------- the lie of the land -- */
/** Where the far shore runs: z for each x. Before the letters the water is wide; at the sides the banks come nearer. */
const open = (x, far, side, l = -1.8, r = 5.2) => mix(mix(side, far, ramp(l - 2.4, l + 0.6, x)), side, ramp(r, r + 3.0, x));
const SHORE = [
  (x) => (x > 6 ? open(x, -11.6, -11.6) - (x - 6) ** 2 * 0.7 : open(x, -11.6, -7.6)) - 0.35 * wave(x),
  (x) => -15.0 - 0.5 * wave(x, 2),
  (x) => open(x, -11.0, -6.8, -2.6, 4.4) - 0.40 * wave(x, 4),
  (x) => open(x, -11.4, -6.2, -3.4, 4.2) - 0.45 * wave(x, 7),
  (x) => open(x, -11.2, -5.4, -4.0, 3.0) - 0.40 * wave(x, 9),
  (x) => -8.9 - 0.15 * wave(x, 1),
];
const BUNDS = { z: [-9.0, -12.2], x: [-9.6, -4.9, 6.6, 12.0] };
const both = (x, z, bank) => (z > -1.6 ? Math.max(near(x, z), -0.6) : mix(bank, near(x, z), ramp(-3.2, -1.6, z) * ramp(4.0, 5.2, Math.abs(x)) + ramp(-2.2, -1.6, z) * (1 - ramp(4.0, 5.2, Math.abs(x)))));
const plain = (n, { deep = 0.95, steep = 0.40, most = 1.5 } = {}) => (x, z) => { const s = SHORE[n](x) - z; return both(x, z, s > 0 ? Math.min(most, 0.05 + steep * s ** 0.85 + 0.08 * wave(x * 1.3 + z, 3) * smooth(s)) : -deep * smooth(-s / 2.4) - 0.04 * wave(x + z, 1)); };
export const HIGH = [
  plain(0),
  /* the salt pans: flat, shallow, low walls of mud between them */
  (x, z) => { const s = SHORE[1](x) - z, bell = (d, w) => Math.exp(-((d / w) ** 4)); if (s > 0) return Math.min(1.5, 0.10 + 0.40 * s ** 0.85); const top = Math.max(...BUNDS.z.map((v) => bell(z - v - 0.12 * wave(x * 0.8, 4), 0.42)), z < -8.8 ? Math.max(...BUNDS.x.map((v) => bell(x - v - 0.1 * wave(z, 6), 0.45))) : 0), deep = z > -8.6 ? -0.52 : -0.16; return both(x, z, mix(deep, 0.13, top)); },
  plain(2),
  /* the sand bank: before the far shore a long low back of sand lies in the river */ ((shore) => (x, z) => { const ax = 1.2, az = -5.2, bx = 8.0, bz = -10.2, k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))), d = Math.hypot(x - ax - (bx - ax) * k, z - az - (bz - az) * k) + 0.10 * wave(x * 1.4 + z, 2); return Math.max(shore(x, z), mix(-0.95, 0.15 + 0.03 * wave(x * 2 + z, 5), 1 - ramp(0.75, 1.75, d))); })(plain(3, { steep: 0.20, most: 0.9 })), plain(4), plain(5, { steep: 0.9, most: 0.42 }),
].map((high) => (x, z) => { /* far behind the woods the land rises, so that no water is seen under them */ const h = high(x, z); return h > 0.1 && z < -20 ? h + 1.5 * ramp(-20, -36, z) : h; });

/* ------------------------------------------------------------------------------------------------- woods -- */
/** Trees on flat pieces. `tone`, `mist`: how far a corner has gone into the calm colour of the distance. */
function van(map) {
  const m = new THREE.ShaderMaterial({ uniforms: { map: { value: map }, nTo: L.to, nSun: L.sun, nAir: L.air, nHaze: L.haze, clock: L.clock }, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false, vertexShader: /* glsl */ `attribute vec3 hue, tone; attribute vec4 how; varying vec2 vAt; varying vec3 vHue, vTone; varying vec4 vHow; varying float vFar, vHigh; uniform float clock;
void main() { vAt = uv; vHue = hue; vTone = tone; vHow = how; vec4 w = modelMatrix * vec4(position, 1.0); w.x += how.w * sin(clock * 0.7 + w.x * 0.4 + w.y * 0.9); vHigh = w.y; vec4 v = viewMatrix * w; vFar = length(v.xyz); gl_Position = projectionMatrix * v; }`, fragmentShader: /* glsl */ `uniform sampler2D map; uniform vec3 nTo, nSun, nAir, nHaze; varying vec2 vAt; varying vec3 vHue, vTone; varying vec4 vHow; varying float vFar, vHigh;
void main() { vec4 t = texture2D(map, vAt); if (t.a * vHow.y < 0.02) discard; vec3 c = t.rgb * vHue; c *= nAir * (0.45 + 0.35 * vHow.z) + nSun * (0.42 + 0.40 * vHow.z); /* the calm tone of the distance, and white air at the foot */ c = mix(c, vTone * (0.92 + 0.35 * (t.g - 0.35)), vHow.x); c = mix(c, nHaze, 1.0 - exp(-max(0.0, vFar - 9.0) * 0.004)); gl_FragColor = vec4(c, t.a * vHow.y);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); return m;
}
const pile = () => ({ p: [], uv: [], hue: [], tone: [], how: [], i: [] });
const shaped = (o) => { const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', o.p, 3], ['uv', o.uv, 2], ['hue', o.hue, 3], ['tone', o.tone, 3], ['how', o.how, 4]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(o.i); return g; };
/**
 * A wood along a line [x, z]: `foot`, `tall`: how high it stands and where, metres; `wide`: how many metres the picture is wide; `tone`, `mist` [foot, top]: how
 * far it lies in the calm colour; `end` how many posts it takes to fade in and out.
 */
function wood(o, line, { foot = 0.3, tall, wide, hue = '#ffffff', tone = '#000000', mist = [0, 0], from = 0, seed = 1, end = [0, 0], low = 0.4, shape = null }) {
  const c = C(hue), d = C(tone), f = o.p.length / 3; let run = from; line.forEach(([x, z], i) => { if (i) run += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]); const E = Math.min(1, end[0] ? i / end[0] : 1, end[1] ? (line.length - 1 - i) / end[1] : 1), T = tall * mix(low, 1, smooth(E)) * (shape ? shape(i / (line.length - 1)) : 1) * (shape ? 0.96 + 0.05 * wave(i * 0.9, seed) : 0.92 + 0.16 * some(i, seed)), g = 0.94 + 0.12 * some(i, seed + 4); for (const k of [0, 1]) { o.p.push(x, foot - 0.2 + T * k, z); o.uv.push(run / wide, k * (WALL - 0.004)); o.hue.push(c.r * g, c.g * g, c.b * g); o.tone.push(d.r, d.g, d.b); o.how.push(mix(mist[0], mist[1], k), smooth(E * 1.5), k, 0); } if (i) { const q = f + (i - 1) * 2; o.i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }); return o;
}
/** Single trees: [x, z, height, which of the four, turned round?, foot]. They look to the child. */
function trees(o, list, { hue = '#ffffff', tone = '#000000', mist = [0, 0] } = {}) { const c = C(hue), d = C(tone); for (const [x, z, tall, n, flip = 0, foot = 0.4] of list) { const l = Math.hypot(x, z), rx = -z / l, rz = x / l, w = (tall * 512) / 896 / 2, f = o.p.length / 3, a = n / 4 + 0.002, b = (n + 1) / 4 - 0.002, g = 0.9 + 0.2 * some(x * 3 + z, 2); for (const [s, k] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { o.p.push(x + rx * w * s, foot - 0.06 + tall * k, z + rz * w * s); o.uv.push((s < 0) !== Boolean(flip) ? a : b, mix(WALL + 0.004, 0.999, k)); o.hue.push(c.r * g, c.g * g, c.b * g); o.tone.push(d.r, d.g, d.b); o.how.push(mix(mist[0], mist[1], k), 1, 0.35 + 0.65 * k, 0.035 * k); } o.i.push(f, f + 1, f + 2, f, f + 2, f + 3); } return o; }
const bow = (r, a0, a1, n) => arcOf(r, a0, a1, n);
/** Mist over the water: long soft veils. [x, y, z, width, height, how thick] */
function mists(list, hue) { const p = [], uv = [], k = [], idx = []; for (const [x, y, z, w, h, d] of list) { const f = p.length / 3; for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(x + (a * w) / 2, y + h * b, z); uv.push((a + 1) / 2, b); k.push(d, x); } idx.push(f, f + 1, f + 2, f, f + 2, f + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('thick', new THREE.Float32BufferAttribute(k, 2)); g.setIndex(idx);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { hue: { value: C(hue) }, clock: L.clock }, vertexShader: 'attribute vec2 thick; varying vec2 vAt, vK; void main() { vAt = uv; vK = thick; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 vAt, vK; uniform vec3 hue; uniform float clock; void main() { float x = vAt.x * 9.0 + vK.y, wob = 0.5 + 0.22 * sin(x + clock * 0.05) + 0.16 * sin(x * 2.3 - clock * 0.07) + 0.10 * sin(x * 4.1 + clock * 0.04); float up = smoothstep(0.0, 0.16, vAt.y) * smoothstep(1.0, 0.1, vAt.y / max(0.35, wob)); float s = smoothstep(0.0, 0.22, vAt.x) * smoothstep(1.0, 0.78, vAt.x); gl_FragColor = vec4(hue, up * s * vK.x);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); }

/** Five white herons that cross the bay with slow wings: one shape, all moved by the clock. */
function herons() { const p = [], k = [], hue = [], idx = [], c = new THREE.Color(), put = (x, y, z, flap, n, h) => { p.push(x, y, z); k.push(flap, n); c.set(h); hue.push(c.r, c.g, c.b); return p.length / 3 - 1; }; for (let n = 0; n < 5; n += 1) { const ring = (z, y, r, h) => { const f = p.length / 3; for (let i = 0; i < 7; i += 1) { const a = (i / 7) * TAU; put(Math.cos(a) * r, y + Math.sin(a) * r, z, 0, n, h); } return f; }; const rows = [[-0.62, 0.0, 0.004, '#4a4038'], [-0.36, 0.0, 0.018, '#5a4c40'], [-0.30, 0.0, 0.03, '#dfe3e2'], [-0.10, 0.0, 0.085, '#e8ebe8'], [0.12, 0.01, 0.085, '#f0f0ea'], [0.28, 0.05, 0.040, '#e8ebe8'], [0.38, 0.10, 0.034, '#eceeea'], [0.45, 0.10, 0.042, '#f2f2ec'], [0.52, 0.09, 0.020, '#d99a30'], [0.68, 0.07, 0.003, '#c8851c']].map((r) => ring(...r)); rows.slice(1).forEach((b, q) => { const a = rows[q]; for (let i = 0; i < 7; i += 1) { const j = (i + 1) % 7; idx.push(a + i, b + i, a + j, a + j, b + i, b + j); } }); for (const s of [-1, 1]) { const w = [[0.05, 0.16, -0.16], [0.35, 0.22, -0.16], [0.62, 0.16, -0.18], [0.86, 0.02, -0.14]].map(([x, z0, z1], q) => [put(s * x, 0.03, z0, s * x, n, '#f2f2ec'), put(s * x, 0.03, z1, s * x, n, q > 1 ? '#c2cbd2' : '#dde2e4')]); for (let q = 0; q < 3; q += 1) idx.push(w[q][0], w[q][1], w[q + 1][0], w[q + 1][0], w[q][1], w[q + 1][1]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('flap', new THREE.Float32BufferAttribute(k, 2)); g.setAttribute('hue', new THREE.Float32BufferAttribute(hue, 3)); g.setIndex(idx); return new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: { clock: L.clock, nAir: L.air, nSun: L.sun }, vertexShader: `attribute vec2 flap; attribute vec3 hue; uniform float clock; varying vec3 vHue; varying float vUp; void main() { float n = flap.y, a = abs(flap.x), beat = sin(clock * 5.2 + n * 1.9), lift = beat * 0.62; vec3 q = position; if (a > 0.0) { float o = max(0.0, a - 0.38), i = min(a, 0.38); q.x = sign(flap.x) * (i * cos(lift) + o * cos(lift * 0.4 - 0.12)); q.y += i * sin(lift) + o * sin(lift * 0.4 - 0.12); } q.y += 0.03 * -beat; vHue = hue; vUp = 0.86 + 0.14 * beat * step(0.01, a); q *= 0.95;
  /* they fly from right to left, in a loose line */ q = vec3(q.x * 0.35 - q.z * 0.94, q.y, q.x * 0.94 + q.z * 0.35); float go = clock - 5.0; q += vec3(13.5 - go * 1.75 + n * 1.25 - step(2.5, n) * 2.2, 3.35 + 0.42 * mod(n * 1.7, 2.0) + 0.10 * sin(clock * 0.8 + n), -13.0 - 0.9 * mod(n, 3.0)); gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0); }`, fragmentShader: `varying vec3 vHue; varying float vUp; uniform vec3 nAir, nSun; void main() { gl_FragColor = vec4(vHue * (nAir * 0.55 + nSun * 0.42) * vUp, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); }

/* ------------------------------------------------------------------------------------------------- the places -- */
/** Reeds and grass: at the far shore only where no letter stands before it; beside the steps; behind the child. */
const BUSY = (x, z) => { const r = x / -z; return r > -0.10 && r < 0.68; };
function grasses(n, high, { hues, side = '#b4cc8c', many = 60, tall = [0.55, 1.15], ears = 0.55, reach = [-10, 11] }) {
  const W = SHORE[n]; return tufts([...strew(many, 11 + n, (a, b, c, d) => { const x = mix(reach[0], reach[1], a), z = W(x) + mix(0.40, -0.9, b); if (BUSY(x, z)) return null; return { x, y: Math.max(-0.25, high(x, z)) - 0.03, z, tall: mix(tall[0], tall[1], c), wide: mix(0.6, 1.0, d), turn: a * 9, tip: 0.1, part: d > 1 - ears ? GRASS.ears : GRASS.thick, hue: hues[Math.floor(c * hues.length)] }; }), ...strew(26, 21 + n, (a, b, c, d) => { const s = a > 0.5 ? 1 : -1, x = (s < 0 ? GHAT.x0 : GHAT.x1) + s * mix(0.35, 3.6, b), z = mix(-1.6, 1.4, c), y = high(x, z); if (y < -0.35) return null; return { x, y: y - 0.04, z, tall: mix(0.45, 1.0, d), wide: mix(0.55, 0.95, a), turn: b * 9, tip: 0.1, part: d > 0.6 ? GRASS.ears : a > 0.3 ? GRASS.thick : GRASS.fern, hue: side }; }), ...strew(22, 31 + n, (a, b, c, d) => { const x = mix(-10, 10, a), z = mix(2.5, 9.5, b); if (x > GHAT.x0 - 0.4 && x < GHAT.x1 + 0.4 && z < 6.4) return null; return { x, y: high(x, z) - 0.03, z, tall: mix(0.3, 0.7, c), wide: mix(0.5, 0.8, d), turn: a * 9, part: [GRASS.fern, GRASS.thick, GRASS.gold, GRASS.pink][Math.floor(d * 4)], hue: '#c4d89c' }; })]);
}
/** Behind the child, the same in every place but for its light. */
function behind(o, hue, tone, mist = 0.15) { wood(o, bow(24, 74, 286, 26), { foot: 0.9, tall: 6.4, wide: 24, hue, tone, mist: [mist + 0.2, mist], seed: 5, end: [2, 2] }); trees(o, [[13.5, 3.5, 6.6, 1, 0, 1.1], [10.5, 9.5, 6.0, 0, 1, 1.1], [3.4, 14.5, 6.6, 2, 0, 1.1], [-6.4, 12.8, 6.4, 0, 0, 1.1], [-11.5, 7.4, 5.6, 3, 1, 1.1], [-13.0, 1.6, 7.0, 1, 1, 1.1]], { hue, tone, mist: [mist * 0.8, mist * 0.5] }); return o; }
const low = (n, x0, x1, m, back) => Array.from({ length: m + 1 }, (_, i) => { const x = mix(x0, x1, i / m); return [x, SHORE[n](x) - back]; });
const earth = (sand, grassy = [0.10, 0.24], under = 0.8) => (c, x, y) => { const g = smooth((y - grassy[0]) / grassy[1]); c.setRGB(g, sand + 0.3 * (1 - g), y < 0 ? under : 0.95); };

const BUILD = [
  /* 0  the lotus bay, sunrise */ (add, high) => {
    add('land', ground(high, earth(0.25)), { hue: '#7fa840' }); add('hill', hills(0), { far: 1 });
    const o = pile(); behind(o, '#cfd6a8', '#8fa07a'); wood(o, [[-24, 4], [-23, -4], [-20, -11], ...low(0, -14, 8, 14, 4.4)], { foot: 0.7, tall: 4.4, wide: 21, hue: '#dcec9c', tone: '#9fc08c', mist: [0.55, 0.18], seed: 3, end: [1, 3] }); add('wood', shaped(o), { van: 1, order: -64 });
    add('mist', mists([[-6, 0.0, -11.2, 26, 1.5, 0.55], [10, 0.0, -15.5, 26, 1.8, 0.6], [2, 0, -10.6, 22, 0.8, 0.35]], '#f4e6cf'), { mist: 1 });
    const t = trees(pile(), [[-13.5, -10.2, 7.4, 0, 0, 0.8], [-8.6, -10.8, 6.2, 2, 0, 0.6], [-15.5, -4.0, 7.0, 1, 1, 0.8], [8.6, -12.6, 5.6, 3, 0, 0.1], [12.8, -13.0, 7.8, 1, 0, 0.3], [16, -9.5, 8.0, 0, 1, 0.6]], { hue: '#fff4b0', tone: '#9fc08c', mist: [0.18, 0.02] }); wood(t, [[-12, -7.4], [-10.6, -8.6], [-9, -9.4], [-7.4, -9.4], [-5.8, -9.4], [-4.4, -10.0]], { foot: 0.45, tall: 1.6, wide: 9, hue: '#e8f0a0', tone: '#8fb070', mist: [0.1, 0], seed: 21, end: [1, 2] }); add('trees', shaped(t), { van: 1, order: -60 });
    { const b = herons(); b.frustumCulled = false; add('herons', b, { mist: 1 }); }
    add('reeds', grasses(0, high, { hues: ['#8fb27c', '#7fa36c', '#a0b878'], many: 54 }), { grass: 1, hue: '#5f8a3c' }); add('ghat', ghat(), { stone: 1, hue: '#b79a78' });
  },
  /* 1  the salt pans, a bright morning */ (add, high) => {
    add('land', ground(high, (c, x, y, z) => { const grass = smooth((y - 0.34) / 0.3), pan = z < -8.4 && z > -15 && y < 0.02; c.setRGB(grass, pan ? 0.9 : 0.34 + 0.3 * (1 - grass) * smooth(0.5 + y), y < 0 ? (pan ? 1.0 : 0.62) : 0.9); }), { hue: '#a08a66' });
    add('hill', hills(1), { far: 1 }); const o = pile(); behind(o, '#d4dcb0', '#8fa58c'); wood(o, [[-30, 4], [-29, -8], [-24, -16], ...low(1, -18, 20, 18, 3.4), [27, -14], [30, -4]], { foot: 0.5, tall: 3.4, wide: 18, hue: '#d4ecb4', tone: '#8fc0ac', mist: [0.50, 0.22], seed: 23 }); add('wood', shaped(o), { van: 1, order: -64 });
    add('trees', shaped(trees(pile(), [[-14.5, -13.0, 6.4, 3, 0, 0.3], [-17.5, -8, 7.4, 0, 0, 0.5], [15.5, -14.6, 7.0, 2, 0, 0.3], [18.5, -10, 7.4, 3, 1, 0.4]], { hue: '#f6fcc0', tone: '#8fc0ac', mist: [0.18, 0.04] })), { van: 1, order: -60 });
    /* salt in small hills on the walls, white with blue shade; none behind the letters */ const s = heap(); [[-9.0, -9.05, 0.95, 0.72], [-7.2, -9.1, 0.80, 0.60], [-5.4, -9.0, 0.92, 0.70], [7.4, -9.1, 1.0, 0.76], [9.1, -9.0, 0.85, 0.62], [10.9, -9.1, 0.95, 0.7], [-9.6, -12.3, 0.95, 0.7], [-7.4, -12.2, 0.9, 0.66], [10.2, -12.3, 1.0, 0.74], [12.6, -12.2, 0.9, 0.66]].forEach(([x, z, r, h], i) => mound(s, [x, high(x, z) - 0.03, z], r, h, i)); add('salt', new THREE.Mesh(made(s), salty('salthill')), { hue: '#97a5b0', shade: 1 });
    /* a wooden rake stands in the last hill, a second at the other side */ const w = heap(); rake(w, [-6.3, 0.16, -8.75], 0.25, 0.22); rake(w, [8.3, 0.16, -8.75], -0.3, -0.15); add('rakes', new THREE.Mesh(made(w), wetted(new THREE.MeshStandardMaterial({ vertexColors: true, color: '#9a6a3e', roughness: 0.8 }), 'rake')), { hue: '#7a5230', shade: 1 });
    add('reeds', grasses(1, high, { hues: ['#8aa884', '#9ab48c'], many: 30, reach: [-14, 16] }), { grass: 1, hue: '#5f8a3c' }); add('ghat', ghat(), { stone: 1, hue: '#b79a78' });
  },
  /* 2  the duck pond, noon: all green, tall reeds */ (add, high) => {
    add('land', ground(high, earth(0.10, [0.06, 0.20], 0.7)), { hue: '#5f8a34' }); add('hill', hills(2), { far: 1 });
    const o = pile(); behind(o, '#d0e0a4', '#7fa36c'); wood(o, [[-22, 6], [-21, -4], [-17, -10], ...low(2, -12, 14, 16, 3.0), [19, -10], [21, -2]], { foot: 0.6, tall: 3.6, wide: 18, hue: '#dcf4a0', tone: '#86c074', mist: [0.36, 0.08], seed: 33 }); add('wood', shaped(o), { van: 1, order: -64 });
    add('trees', shaped(trees(pile(), [[-11.4, -9.6, 7.2, 3, 1, 0.5], [-14.4, -4.6, 7.0, 0, 0, 0.7], [10.4, -9.6, 7.0, 0, 1, 0.5], [13.8, -5.0, 6.6, 3, 0, 0.7]], { hue: '#f0f2b8' })), { van: 1, order: -60 });
    const W = SHORE[2], reed = tufts(strew(74, 77, (a, b, c, d) => { const s = a > 0.5, x = s ? mix(4.6, 8.4, b) : mix(-8.6, -3.9, b), z = W(x) + mix(1.5, -0.7, c); if (BUSY(x, z)) return null; return { x, y: Math.max(-0.35, high(x, z)) - 0.04, z, tall: mix(1.2, 2.1, d), wide: mix(0.8, 1.2, a), turn: b * 9, tip: 0.08, part: c > 0.45 ? GRASS.ears : GRASS.thick, hue: ['#a4c46c', '#8fb45c', '#b8c878'][Math.floor(d * 3)] }; })); add('tall', reed, { grass: 1, hue: '#6f9a3c' }); add('reeds', grasses(2, high, { hues: ['#9cc070', '#88b05c'], many: 34 }), { grass: 1, hue: '#5f8a3c' }); add('ghat', ghat(), { stone: 1, hue: '#b79a78' });
  },
  /* 3  the sand bank, a warm afternoon */ (add, high) => {
    add('land', ground(high, (c, x, y, z) => { const g = smooth((y - 0.62) / 0.2) * (z < -3 ? 1 : 0) + (z > -3 ? smooth((y - 0.10) / 0.24) : 0); c.setRGB(g, 0.95 - 0.5 * g, y < 0 ? 0.75 : 1.08); }), { hue: '#c4a06a' }); add('hill', hills(3), { far: 1 });
    const o = pile(); behind(o, '#e6dc9c', '#a09a64'); wood(o, [[-26, 4], [-25, -6], [-20, -13], ...low(3, -15, 17, 17, 5.4), [23, -11], [25, -2]], { foot: 0.8, tall: 2.8, wide: 16, hue: '#f4ec94', tone: '#c4c074', mist: [0.38, 0.12], seed: 43 }); add('wood', shaped(o), { van: 1, order: -64 });
    add('trees', shaped(trees(pile(), [[-12.0, -10.4, 6.6, 3, 0, 0.8], [-15.0, -5.4, 7.4, 2, 0, 0.8], [11.5, -10.6, 6.4, 3, 1, 0.8], [15, -6, 7.2, 1, 0, 0.8]], { hue: '#fffab0', tone: '#c4c074', mist: [0.12, 0.05] })), { van: 1, order: -60 });
    /* round stones on the sand */ const s = heap(); [[-6.4, -6.9, 0.42], [-5.7, -7.3, 0.28], [-7.3, -7.6, 0.5], [6.6, -6.5, 0.45], [7.5, -6.9, 0.32], [8.4, -7.6, 0.55]].forEach(([x, z, r], i) => block(s, [x, high(x, z) + r * 0.22, z], [r * 1.6, r * 0.9, r * 1.2], { turn: Math.PI + i, r: r * 0.24, seed: i, tone: 0.95 })); add('stones', made(s), { stone: 1, wet: 1, hue: '#9a8468' });
    add('reeds', grasses(3, high, { hues: ['#c0b46c', '#a8a860'], many: 26, side: '#ccc484', tall: [0.4, 0.8] }), { grass: 1, hue: '#8a8a3c' }); add('ghat', ghat(), { stone: 1, hue: '#b79a78' });
  },
  /* 4  the honey tree, late gold */ (add, high) => {
    add('land', ground(high, earth(0.22, [0.06, 0.2])), { hue: '#93a838' }); add('hill', hills(4), { far: 1 });
    const o = pile(); behind(o, '#f0d890', '#a89a54'); wood(o, [[-22, 6], [-21, -4], [-17, -10], ...low(4, -12, 14, 16, 3.4), [19, -9], [21, -1]], { foot: 0.6, tall: 3.4, wide: 18, hue: '#fbe884', tone: '#ccb850', mist: [0.34, 0.10], seed: 53 }); add('wood', shaped(o), { van: 1, order: -64 });
    add('trees', shaped(trees(pile(), [[-10.8, -9.4, 7.0, 0, 0, 0.6], [-13.8, -4.6, 7.0, 1, 0, 0.7], [12.4, -7.6, 7.2, 1, 1, 0.8]], { hue: '#fff09c' })), { van: 1, order: -60 });
    const list = strew(60, 97, (a, b, c, d) => { const s = a > 0.4, x = s ? mix(3.8, 9, b) : mix(-9, -4.4, b), z = SHORE[4](x) + mix(0.1, -1.6, c); if (BUSY(x, z)) return null; return { x, y: high(x, z) - 0.03, z, tall: mix(0.4, 0.8, d), wide: mix(0.5, 0.8, a), turn: b * 9, part: [GRASS.gold, GRASS.white, GRASS.pink, GRASS.fern][Math.floor(d * 4)], hue: '#ffe8b0' }; }); add('flowers', tufts(list), { grass: 1, hue: '#b8963c' }); add('reeds', grasses(4, high, { hues: ['#c4b860', '#a8ac58'], many: 26, side: '#d4c47c' }), { grass: 1, hue: '#8a8a3c' }); add('ghat', ghat(), { stone: 1, hue: '#b79a78' });
  },
  /* 5  the palace shore, dusk */ (add, high) => {
    add('land', ground(high, earth(0.4, [0.2, 0.2])), { hue: '#6a5a5c' }); add('hill', hills(5), { far: 1 }); const o = pile(); behind(o, '#8f86a4', '#4a4468', 0.35); wood(o, bow(30, -66, 70, 26), { foot: -1.6, tall: 8.4, wide: 26, hue: '#7d7aa0', tone: '#3c3a64', mist: [0.86, 0.72], seed: 63, end: [1, 1] }); add('wood', shaped(o), { van: 1, order: -64 });
    add('trees', shaped(trees(pile(), [[-10.5, -11.0, 7.0, 0, 0, 0.3], [-13.5, -6.4, 7.4, 1, 0, 0.4], [11.6, -11.4, 7.0, 2, 0, 0.3], [14.0, -6.4, 7.4, 0, 1, 0.4]], { hue: '#9a90b0', tone: '#34335a', mist: [0.5, 0.42] })), { van: 1, order: -60 }); add('mist', mists([[-9, 0, -10.2, 16, 1.0, 0.35], [11, 0, -10.6, 16, 1.0, 0.35]], '#c89aa4'), { mist: 1 });
    add('reeds', grasses(5, high, { hues: ['#8f94a0', '#7f8894'], many: 0, side: '#9a94a4' }), { grass: 1, hue: '#5a5a6c' }); add('ghat', ghat(), { stone: 1, hue: '#8a7480' });
  },
];
let users = 0;
/** One place: `group`, and its parts for the mirror (`mirror(paani)`). */
export class Jagah {
  constructor(on, place) {
    users += 1; for (const f of ['sand_color.jpg', 'earth_color.jpg', 'grass_color.jpg', 'panghat_stone.webp', VAN]) tile(f); this.group = new THREE.Group(); this.group.name = `place${place}`; on.add(this.group); this.parts = []; const high = this.high = HIGH[place];
    const far = van(tile(VAN)), grass = leafy(tile('panghat_grass.webp'), 'grass', { cut: 0.4, sway: 0.03 }), stone = stony(); this.stuffs = [far, grass, stone];
    BUILD[place]((name, what, look) => { let mesh = what; if (look.shade) shady(what); else if (look.far) what.renderOrder = -68; else if (look.mist) { quiet(what); what.renderOrder = name === 'herons' ? 0 : -58; } else if (!what.isMesh) mesh = look.van ? quiet(new THREE.Mesh(what, far)) : look.grass ? quiet(new THREE.Mesh(what, grass)) : shady(new THREE.Mesh(what, stone), false); mesh.name = name; if (look.van) { mesh.renderOrder = look.order; mesh.frustumCulled = false; } this.group.add(mesh); this.parts.push({ mesh, look }); }, high);
  }
  mirror(paani) { for (const { mesh, look } of this.parts) if (!(look.stone && !look.wet)) paani.twin(mesh, look.van || look.grass || look.mist || look.far ? { own: mesh.material } : { hue: look.hue }); }
  shown(on) { this.group.visible = on; }
  remove() { users -= 1; for (const { mesh } of this.parts) { mesh.geometry.dispose(); mesh.material.dispose(); } this.stuffs.forEach((m) => m.dispose()); if (!users) freed(); this.group.removeFromParent(); }
}
void TAU;
