/**
 * The hair of Aloo's mother: parted in the middle and combed back into a round bun, and
 * a string of jasmine (a gajra) round the bun, whose end hangs down at her side. No hair
 * runs alone over her skin: a single dark line there looks like a crack.
 *
 * Every hair has a way: it starts at the parting or at the hairline, goes to the side and
 * back, and ends under the bun. The net of the hair is made of such ways, and its picture
 * is drawn along them, so the comb is seen everywhere. Where they start they stand close
 * and let the skin through for a finger's breadth; no edge is seen. The light of the low
 * sun runs across the hairs as it does on real hair (`SHINE`).
 */
import { place } from './terrain.js';
import { clamp01, mix, smooth, some, TAU } from './sawan-stuff.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Fine hairs side by side: how light each is (r), how late it starts (g), how its shine is shifted (b). Made of numbers. */
let threads = null;
function threadsOf() {
  if (threads) return threads; const W = 512, H = 32, data = new Uint8Array(W * H * 4), line = (n, seed) => Array.from({ length: n }, (_, i) => some(i, seed)), at = (list, x) => { const n = list.length, i = Math.floor(x), f = x - i, a = list[((i % n) + n) % n], b = list[(((i + 1) % n) + n) % n]; return mix(a, b, f * f * (3 - 2 * f)); }, fine = line(256, 71), mid = line(96, 72), broad = line(20, 73), late = line(256, 74), shift = line(64, 75);
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const u = x / W, sway = 0.6 * Math.sin((y / H) * TAU), k = (y * W + x) * 4; data[k] = 255 * clamp01(0.5 * at(fine, u * 256 + sway) + 0.32 * at(mid, u * 96 + sway * 0.5) + 0.3 * at(broad, u * 20) - 0.06); data[k + 1] = 255 * at(late, u * 256 + sway); data[k + 2] = 255 * (0.6 * at(shift, u * 64) + 0.4 * at(fine, u * 256)); data[k + 3] = 255; }
  threads = new THREE.DataTexture(data, W, H); threads.wrapS = threads.wrapT = THREE.RepeatWrapping; threads.magFilter = THREE.LinearFilter; threads.minFilter = THREE.LinearMipmapLinearFilter; threads.generateMipmaps = true; threads.anisotropy = 8; threads.needsUpdate = true; return threads;
}
/** Two soft bands of light across the hairs, one pale and one brown (never white: a white streak reads as grey hair), each hair's a little shifted. */
const SHINE = `{ vec3 w = normalize(vWay), v = normalize(vViewPosition), n = normalize(vNormal); vec3 T = normalize(w + n * (0.34 * thread.b - 0.12)); vec3 shine = vec3(0.0);
#if NUM_DIR_LIGHTS > 0
  vec3 l = directionalLights[0].direction, h = normalize(l + v); float s = sqrt(max(0.0, 1.0 - pow(dot(T, h), 2.0))), on = smoothstep(-0.25, 0.6, dot(n, l)); shine += directionalLights[0].color * on * (vec3(1.0, 0.68, 0.42) * 0.024 * pow(s, 90.0) + vec3(0.5, 0.25, 0.1) * 0.05 * pow(s, 18.0));
#endif
  vec3 up = normalize((viewMatrix * vec4(0.25, 0.9, 0.35, 0.0)).xyz + v); float s2 = sqrt(max(0.0, 1.0 - pow(dot(T, up), 2.0))); shine += vec3(0.9, 0.74, 0.58) * 0.02 * pow(s2, 60.0) + vec3(0.42, 0.21, 0.1) * 0.028 * pow(s2, 9.0);
  // The common shine of a smooth thing is taken away: near the edge it draws white stripes.
  outgoingLight += shine * (0.35 + 1.1 * thread.r) + vec3(1.0, 0.72, 0.4) * 0.02 * glow - 0.92 * (reflectedLight.directSpecular + reflectedLight.indirectSpecular); }
#include <opaque_fragment>`;
function hairStuff(glow) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62, transparent: true, side: THREE.DoubleSide }); m.envMapIntensity = 0.3;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { threads: { value: threadsOf() }, glow }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 way; attribute vec2 hair; varying vec3 vWay; varying vec3 vHair;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWay = normalMatrix * way.xyz; vHair = vec3(hair, way.w);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWay; varying vec3 vHair; uniform sampler2D threads; uniform float glow; vec3 thread;')
      .replace('#include <color_fragment>', `thread = texture2D(threads, vec2(vHair.x, vHair.y * 0.7)).rgb; float root = vHair.y / 0.085, first = smoothstep(0.0, 1.0, root * 1.25 - 0.25 * thread.g);
  float cover = mix(1.0, first, vHair.z); if (cover < 0.02) discard; diffuseColor.a = cover; vec3 dark = vec3(0.0065, 0.0036, 0.0028), brown = vec3(0.05, 0.021, 0.0095); diffuseColor.rgb = mix(dark, brown, thread.r * thread.r) * (0.7 + 0.5 * thread.b);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(normal + normalize(cross(normal, normalize(vWay))) * (thread.r - 0.45) * 0.7);').replace('#include <opaque_fragment>', SHINE);
  }; m.customProgramCacheKey = () => 'chauka-hair'; return m;
}

/** Her hair on `shape`. Gives { mesh, flowers: parts of white jasmine, seats: where a flower more can be put, dispose }. */
export function hairOf(shape, glow) {
  const at = [], way = [], hair = [], index = [], P = V(), Q = V(), A = V(), B = V(), a = shape.a;
  const on = (d, off, out = V()) => shape.on(Math.atan2(d.x, d.z), a * Math.max(-0.999, Math.min(0.999, d.y)), off, out), dir = (f, t) => { const c = Math.sqrt(Math.max(0, 1 - t * t)); return V(Math.sin(f) * c, t, Math.cos(f) * c); }, slerp = (p, q, k) => { const w = Math.acos(Math.max(-1, Math.min(1, p.dot(q)))), s = Math.sin(w) || 1; return p.clone().multiplyScalar(Math.sin((1 - k) * w) / s).addScaledVector(q, Math.sin(k * w) / s).normalize(); };
  /** A net of hairs: `line(j)` gives the places of hair j, all of one count. `soft`: 1 where they grow out of the skin. */
  const comb = (cols, line, strands, soft, flip) => { const first = at.length / 3, lines = Array.from({ length: cols + 1 }, (_, j) => line(j)), n = lines[0].length; lines.forEach((l, j) => l.forEach((p, i) => { at.push(p.x, p.y, p.z); P.copy(l[Math.min(n - 1, i + 1)]).sub(l[Math.max(0, i - 1)]).normalize(); way.push(P.x, P.y, P.z, typeof soft === 'function' ? soft(j / cols) : soft); hair.push((j / cols) * strands, i / (n - 1)); })); for (let j = 0; j < cols; j += 1) for (let i = 0; i < n - 1; i += 1) { const q = first + j * n + i, r = q + n; if (flip) index.push(q, q + 1, r, r, q + 1, r + 1); else index.push(q, r, q + 1, r, r + 1, q + 1); } };
  // Where the bun sits, and the way round it.
  const C = V(0, 0.89, -0.45).normalize(), F = V(0, 1, 0).addScaledVector(C, -C.y).normalize(), R = V(1, 0, 0), front = dir(0, 0.815), ringed = (g, q) => C.clone().multiplyScalar(Math.cos(q)).addScaledVector(F, Math.cos(g) * Math.sin(q)).addScaledVector(R, Math.sin(g) * Math.sin(q)).normalize();
  const edge = new THREE.CatmullRomCurve3([[0, 0.815], [0.3, 0.812], [0.62, 0.765], [0.86, 0.66], [1.0, 0.52], [1.12, 0.395], [1.32, 0.35], [1.75, 0.3], [2.4, 0.2], [3.21, 0.14]].map(([f, t]) => V(f, t, 0)));
  const ROWS = 12, COLS = 42, PART = 0.3; for (const s of [-1, 1]) comb(COLS, (j) => {
    const c = j / COLS, parting = c < PART, e = parting ? 0 : (c - PART) / (1 - PART), from = parting ? slerp(C, front, mix(0.24, 1, c / PART)) : (() => { edge.getPoint(e, Q); return dir(s * Q.x, Q.y); })(); if (parting || e < 0.05) from.x += s * 0.006 * (1 - e / 0.05 * (parting ? 0 : 1)); from.normalize();
    const to = ringed(s * mix(0.1, Math.PI, clamp01(c * 1.02) ** 0.9), 0.115), side = 0.42 * (1 - smooth(e / 0.42)) * (parting ? mix(0.35, 1, c / PART) : 1), over = slerp(from, to, 0.5).addScaledVector(R, s * side).normalize(), high = parting ? mix(0.04, 0.048, c / PART) : mix(0.044, 0.02, smooth(e / 0.4));
    return Array.from({ length: ROWS + 1 }, (_, i) => { const k = (i / ROWS) ** 1.35, d = slerp(slerp(from, over, k), slerp(over, to, k), k), rise = 1 - (1 - smooth(k / (parting ? 0.22 : 0.4))) ** 1.8, wave = 0.0022 * Math.sin(c * 58 + 1.5 * k) + 0.0016 * Math.sin(c * 131 + 2.3 * k); return on(d, 0.0016 + (high * rise * (1 - 0.35 * k * k) + wave * smooth(k / 0.2))); });
  }, 1.9, (c) => smooth((c - PART + 0.02) / 0.07), s > 0);
  // The bun: hair wound round and round, three thick locks that follow one another.
  const seat = on(C, 0.012), up = V(0, 0.95, -0.3).normalize(), turn = new THREE.Matrix4().compose(seat.clone().addScaledVector(up, 0.062), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), up), V(1, 1, 1)); bun(comb, turn);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('way', new THREE.Float32BufferAttribute(way, 4)); g.setAttribute('hair', new THREE.Float32BufferAttribute(hair, 2)); g.setIndex(index); g.computeVertexNormals(); const mesh = new THREE.Mesh(g, hairStuff(glow)); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 1;
  // The jasmine: small white stars and closed buds threaded close together round the bun; the end of the string hangs down behind her left temple.
  const flowers = [], paint = (i) => (i % 7 === 3 ? '#eef0cf' : '#fffaf0'), star = (m, big, i) => flowers.push({ geometry: starOf(big, some(i, 36)), matrix: m, color: paint(i), kind: 'fine', shade: [0.72, 1.06] }), bud = (m, big, i) => flowers.push({ geometry: new THREE.SphereGeometry(big, 5, 3).scale(0.62, 1.3, 0.62), matrix: m, color: paint(i), kind: 'fine', shade: [0.74, 1.05] }), aim = (p, d, spin) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), spin)), V(1, 1, 1));
  const round = (g, r, h) => V(Math.sin(g) * r, h, Math.cos(g) * r).applyMatrix4(turn), out = (g, tilt) => V(Math.sin(g) * Math.cos(tilt), Math.sin(tilt), Math.cos(g) * Math.cos(tilt)).transformDirection(turn); const N = 26; for (let i = 0; i < N; i += 1) [[0.03, 0.85, 0.108], [0.006, 0.25, 0.119], [-0.018, -0.3, 0.113]].forEach(([h, tilt, r], n) => { const g = ((i + n * 0.5) / N) * TAU, k = i * 3 + n; if (n && Math.cos(g) < -0.55) return; const m = aim(round(g, r + 0.004 * some(k, 31), h + 0.005 * (some(k, 37) - 0.5)), out(g + 0.5 * (some(k, 32) - 0.5), tilt + 0.5 * (some(k, 33) - 0.5)), k * 1.7); if (some(k, 38) > 0.34) star(m, 0.0205 + 0.004 * some(k, 34), k); else bud(m, 0.0145, k); });
  const line = new THREE.CatmullRomCurve3([[1.7, 0.95, 0.075], [1.5, 0.82, 0.06], [1.38, 0.62, 0.045], [1.33, 0.42, 0.036], [1.34, 0.2, 0.03]].map(([f, t, o]) => shape.on(f, a * t, o, V()))), M = 19; for (let i = 0; i < M; i += 1) for (const s of [-1, 1]) { line.getPoint(clamp01((i + 0.25 * s) / (M - 1)), A); line.getTangent(clamp01(i / (M - 1)), B); const k = i * 2 + (s > 0 ? 1 : 0), d = V(A.x, 0.2 * A.y, A.z).normalize().multiplyScalar(0.8).addScaledVector(B, 0.5 * (some(k, 41) - 0.35)).addScaledVector(V(0, 0, 1), 0.75 * s).normalize(), m = aim(A.clone().addScaledVector(d, 0.007), d, k * 1.3), end = mix(1, 0.72, i / (M - 1)); if (some(k, 42) > 0.4) star(m, 0.0195 * end, k); else bud(m, 0.0142 * end, k); }
  // Four places in front of the jasmine, for the flowers that are won.
  const seats = [-0.9, -0.31, 0.31, 0.9].map((g) => aim(round(g, 0.132, 0.022), out(g, 0.42), 0)); return { mesh, flowers, seats };
}
/** The bun: the hairs wind from its foot to its middle above, in five thick locks that follow one another. */
function bun(comb, turn) {
  const rows = 11, cols = 50; comb(cols, (j) => Array.from({ length: rows + 1 }, (_, i) => { const k = i / rows, u = (j / cols) * 5, lock = Math.abs(Math.sin(Math.PI * u)) ** 0.55, q = mix(-0.75, 1.53, k), az = (j / cols) * TAU + 2.5 * k + 0.5 * k * k, r = 0.106 * (0.875 + 0.125 * lock * smooth(k / 0.1) * (1 - 0.8 * smooth((k - 0.86) / 0.14))) + 0.0014 * Math.sin(j * 2.1 + 2 * k); return V(Math.sin(az) * Math.cos(q) * r, Math.sin(q) * r * 0.92, Math.cos(az) * Math.cos(q) * r).applyMatrix4(turn); }), 2, 0, true);
}
/** One jasmine flower: five or six narrow petals that bend back from its middle; it looks up. */
function starOf(big, seed) {
  const n = seed > 0.5 ? 6 : 5, at = [0, big * 0.12, 0], index = []; for (let i = 0; i < n; i += 1) { const g = (i / n) * TAU, put = (r, w, y) => { at.push(Math.sin(g) * r + Math.cos(g) * w, y, Math.cos(g) * r - Math.sin(g) * w); }, f = 1 + i * 4; put(big * 0.52, -big * 0.3, big * 0.3); put(big * 0.52, big * 0.3, big * 0.3); put(big * 0.55, 0, big * 0.2); put(big * 1.02, 0, big * (0.12 + 0.2 * some(i, seed * 9))); index.push(0, f, f + 2, 0, f + 2, f + 1, f, f + 3, f + 2, f + 2, f + 3, f + 1); }
  const flat = new THREE.BufferGeometry(); flat.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); flat.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((at.length / 3) * 2), 2)); flat.setIndex(index.flatMap((_, i) => (i % 3 ? [] : [index[i], index[i + 2], index[i + 1]]))); flat.computeVertexNormals(); return flat;
}
export function letHairGo() { threads?.dispose(); threads = null; }
