/**
 * FEATHERS for the hen of the farm yard (mamta.js). Every feather is a small bent leaf of its own that grows out of her skin and lies
 * over the one behind it: long and narrow down the neck, small and round on the breast, broad on the back and the wing, long quills along the wing's
 * edge, a tent of dark plumes for a tail. It takes its colour and its bones from the skin where it grows, so it goes wherever the skin goes.
 *
 * One picture of a feather, made of numbers: how far it reaches (its rim is soft and split), its quill and its barbs, and how near one is to the rim.
 * They are one net and one drawing call. Registers nothing.
 */
import { COVER, V, clamp01, dots, mix, quiet, shape, smooth, soften, some } from './mamta-stuff.js';

/** [red: the shape, green: light and dark of quill and barbs, blue: 0 in the middle to 1 at the rim] */
function plume(W = 64, H = 128) {
  const d = new Uint8Array(W * H * 4); for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
    const x = ((i + 0.5) / W) * 2 - 1, y = (j + 0.5) / H, ax = Math.abs(x), barb = y * 26 - ax * 5.2, split = 0.055 * Math.sin(barb * 2.4 + 2 * Math.sin(y * 9)) + 0.035 * Math.sin(barb * 5.7 + 1), wide = 0.90 * Math.min(1, 0.45 + 1.5 * y) * (y > 0.60 ? Math.sqrt(Math.max(0, 1 - ((y - 0.60) / 0.375) ** 2)) : 1), in_ = (wide - ax) + split * smooth((ax - 0.25) / 0.4) - 0.02, o = (j * W + i) * 4;
    d[o] = 255 * clamp01(0.5 + in_ * 3.2); d[o + 1] = 255 * clamp01(0.50 + 0.16 * Math.sin(barb * 7.5) + 0.34 * smooth((0.07 - ax) / 0.05) * (1 - 0.6 * y)); d[o + 2] = 255 * smooth(1 - clamp01(in_ / 0.34)); d[o + 3] = 255;
  }
  return dots(d, W, H);
}
const KINDS = {
  /* long, wide, how near to each other, how far the tip stands off, the colour of its rim (times its own), how it shines */
  hackle: [0.050, 0.0150, 0.0085, 0.0035, [1.70, 1.45, 1.05], 0.9], breast: [0.030, 0.0270, 0.0135, 0.0040, [1.45, 1.40, 1.35], 0.35], flank: [0.036, 0.0270, 0.0150, 0.0045, [1.40, 1.30, 1.15], 0.45], back: [0.040, 0.0250, 0.0140, 0.0040, [1.55, 1.35, 1.05], 0.7], cover: [0.034, 0.0240, 0.0130, 0.0030, [1.60, 1.40, 1.15], 0.6], thigh: [0.026, 0.0210, 0.0125, 0.0035, [1.35, 1.25, 1.15], 0.3], rump: [0.046, 0.0250, 0.0130, 0.0060, [1.2, 1.1, 1.1], 0.8],
};
export function feathers(s, body) {
  const { lo, size, bones, marks } = s, n = s.corners, names = bones.map((b) => b.name), P = (i, o = V()) => o.set(...[0, 1, 2].map((c) => lo[c] + (s.pos[i * 3 + c] / 65535) * size[c])), lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), share = (i, re) => { let q = 0; for (let c = 0; c < 4; c += 1) if (re.test(names[s.bone[i * 4 + c]])) q += s.share[i * 4 + c] / 255; return q; };
  const out = { p: [], n: [], c: [], e: [], t: [], b: [], w: [], g: [], i: [] }, A = V(), B = V(), C = V(), N = V(), F = V(), S = V(), X = V();
  /** One feather: root, which way it points, which way is out, long, wide, how far its tip stands off, colour, rim, shine, bones. */
  const grow = (root, way, up, long, wide, off, hue, rim, shine, bi, bw, rows = 2, bow = 0.10) => { S.crossVectors(way, up).normalize(); const o = out.p.length / 3; for (let j = 0; j <= rows; j += 1) for (let q = 0; q < 3; q += 1) { const v = j / rows, u = q - 1; X.copy(root).addScaledVector(way, long * v).addScaledVector(S, (u * wide) / 2).addScaledVector(up, 0.0012 + off * v - bow * long * v * v - 0.16 * wide * u * u); out.p.push(X.x, X.y, X.z); C.copy(up).addScaledVector(S, u * 0.42).addScaledVector(way, 0.25 * (v - 0.3)).normalize(); out.n.push(C.x, C.y, C.z); out.c.push(...hue); out.e.push(...rim); out.t.push(q / 2, 0.02 + 0.96 * v); out.g.push(shine); out.b.push(...bi); out.w.push(...bw); } for (let j = 0; j < rows; j += 1) for (let q = 0; q < 2; q += 1) { const k = o + j * 3 + q; out.i.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); } };
  // Places on the skin, thrown at random and kept when no other is too near: always the same ones.
  const list = s.list, T = list.length / 3, area = new Float32Array(T); let all = 0; for (let t = 0; t < T; t += 1) { P(list[t * 3], A); P(list[t * 3 + 1], B); P(list[t * 3 + 2], F); all += B.sub(A).cross(F.sub(A)).length(); area[t] = all; }
  const kept = [], cell = 0.02, grid = new Map(), key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`; for (let k = 0; k < 9000; k += 1) {
    const at = some(k, 1) * all; let a = 0, b = T - 1; while (a < b) { const m = (a + b) >> 1; if (area[m] < at) a = m + 1; else b = m; } let u = some(k, 2), v = some(k, 3); if (u + v > 1) { u = 1 - u; v = 1 - v; } const [i, j, l] = [list[a * 3], list[a * 3 + 1], list[a * 3 + 2]], w = [1 - u - v, u, v], near = w[0] >= w[1] && w[0] >= w[2] ? i : w[1] >= w[2] ? j : l; if (share(near, /^(head|jaw|nose|comb|wattle|shinH|hoofH)/) > 0.45) continue;
    const p = P(i, A).multiplyScalar(w[0]).addScaledVector(P(j, B), w[1]).addScaledVector(P(l, F), w[2]).clone(); if (p.y < 0.118) continue; const g = [0, 1, 2].map((c) => (s.nor[i * 3 + c] * w[0] + s.nor[j * 3 + c] * w[1] + s.nor[l * 3 + c] * w[2]) / 127), neck = share(near, /^neck/), wing = share(near, /^wing/), tail = share(near, /^tail/), leg = share(near, /^(thigh|shank)/); N.set(...g).normalize(); if (wing > 0.45 && N.x * Math.sign(p.x) < 0.45) continue; /* only its outer side is feathered one by one */
    const kind = tail > 0.42 ? 'rump' : wing > 0.45 ? 'cover' : neck > 0.34 ? 'hackle' : leg > 0.55 ? 'thigh' : p.z > 0.052 && N.y < 0.55 ? 'breast' : N.y > 0.35 ? 'back' : 'flank', apart = KINDS[kind][2]; const [cx, cy, cz] = [p.x, p.y, p.z].map((q) => Math.floor(q / cell)); let free = true; for (let q = -1; q <= 1 && free; q += 1) for (let r = -1; r <= 1 && free; r += 1) for (let e = -1; e <= 1 && free; e += 1) for (const o of grid.get(`${cx + q},${cy + r},${cz + e}`) ?? []) if (o.distanceToSquared(p) < apart * apart) { free = false; break; } if (!free) continue;
    const c = key(p.x, p.y, p.z); if (!grid.has(c)) grid.set(c, []); grid.get(c).push(p); kept.push([p, N.clone(), near, kind, k]);
  }
  for (const [p, up, i, kind, k] of kept) { const [long, wide, , off, rim, shine] = KINDS[kind], tone = 0.86 + 0.28 * some(k, 5), hue = [0, 1, 2].map((c) => lin(s.col[i * 3 + c] / 255) * tone), thin = kind === 'hackle' ? mix(0.62, 1.1, smooth((marks.wing[0][1] + 0.08 - p.y) / 0.08)) : 1; F.set(...[0, 1, 2].map((c) => s.lie[i * 3 + c] / 127)); if (kind === 'rump') F.set(0.25 * Math.sign(p.x), 0.55, -1); if (kind === 'back' || kind === 'flank') F.set(0.10 * Math.sign(p.x), kind === 'back' ? 0.12 : -0.35, -1); if (kind === 'cover') F.set(0, -0.16, -1); if (kind === 'thigh') F.set(0, -1, -0.25); if (kind === 'breast') F.set(0, -1, -0.55); F.x += 0.16 * (some(k, 6) - 0.5); F.addScaledVector(up, -F.dot(up)).normalize(); grow(p, F, up, long * thin * (0.88 + 0.24 * some(k, 7)), wide * thin, off, hue, rim, shine, [...s.bone.subarray(i * 4, i * 4 + 4)], [...s.share.subarray(i * 4, i * 4 + 4)].map((q) => q / 255)); }
  // The quills of the wing: longer and longer towards its end, one under the other.
  const bone = (q) => names.indexOf(q), dark = [0.110, 0.030, 0.012], tar = [0.018, 0.013, 0.016]; for (const [n2, sd] of [['L', 1], ['R', -1]]) for (let q = 0; q < 13; q += 1) { const k = q / 12, line = marks.wing, f = mix(0.9, 3.6, k), a = Math.min(line.length - 2, Math.floor(f)), at = line[a].map((v, c) => mix(v, line[a + 1][c], f - a)), out_ = V(sd, 0.10, -0.12 * k).normalize(), way = V(-0.10 * sd * k, mix(-0.34, 0.10, k), -1).normalize(), far = smooth((k - 0.25) / 0.5); way.addScaledVector(out_, -way.dot(out_)).normalize(); grow(V(at[0] * sd, at[1] - at[3] * mix(0.55, 0.1, k), at[2]).addScaledVector(out_, 0.0035 - 0.0005 * q), way, out_, mix(0.066, 0.092, smooth(k * 1.4)) * (1 - 0.22 * smooth((k - 0.7) / 0.3)), 0.021, 0.001, k > 0.55 ? tar.map((v, c) => mix(dark[c], v, smooth((k - 0.55) / 0.3))) : dark, k > 0.55 ? [1.5, 1.3, 1.4] : [2.1, 1.8, 1.5], 0.7, [bone(`wing${n2}1`), bone(`wing${n2}2`), 0, 0], [1 - far, far, 0, 0], 3, 0.04); }
  // The tail: seven plumes on each side, steep in the middle and flatter outwards, leaning together like a tent.
  for (const sd of [1, -1]) for (let q = 0; q < 7; q += 1) { const k = q / 6, a = mix(1.20, 0.42, k), way = V(sd * (0.05 + 0.20 * k), Math.sin(a), -Math.cos(a)).normalize(), out_ = V(sd, 0.25 * (1 - k), 0.12).normalize(); out_.addScaledVector(way, -out_.dot(way)).normalize(); grow(V(sd * (0.004 + 0.012 * k), 0.292 - 0.022 * k, -0.134 - 0.006 * (1 - k)), way, out_, mix(0.118, 0.100, k), 0.040, 0.004 + 0.003 * (6 - q) * 0, tar.map((v) => v * (0.9 + 0.3 * some(q, 9))), [1.8, 1.9, 1.9], 1.6, [bone('tail1'), bone('tail2'), 0, 0], [0.4, 0.6, 0, 0], 3, 0.10); }
  const g = shape(out.p, out.n, out.i, { color: [out.c, 3], edge: [out.e, 3], uv: [out.t, 2], shine: [out.g, 1], skinWeight: [out.w, 4] }); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(out.b, 4));
  const map = plume(), u = body.mesh.material.userData.u, m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.62, side: THREE.DoubleSide, envMapIntensity: 0.55, ...COVER() }); m.userData.leafFinished = true;
  m.onBeforeCompile = (h) => {
    h.uniforms.warm = u.warm; h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 edge; attribute float shine; varying vec3 vEdge; varying float vShine;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vEdge = edge; vShine = shine;');
    h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEdge; varying float vShine; uniform float warm; vec3 gF;')
      .replace('#include <map_fragment>', 'gF = texture2D(map, vMapUv).rgb; { float a_ = clamp((gF.r - 0.5) / max(fwidth(gF.r), 0.06) + 0.5, 0.0, 1.0); if (a_ < 0.05) discard; diffuseColor.a = a_; }')
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb * mix(0.70, 1.36, gF.g) * mix(vec3(1.0), vEdge, gF.b * 0.75) * mix(0.52, 1.0, smoothstep(0.0, 0.42, vMapUv.y));')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(vNormal); if (dot(normal, normalize(vViewPosition)) < -0.15) normal = -normal; normal = normalize(normal + vec3((gF.g - 0.5) * 0.22));')
      .replace('#include <opaque_fragment>', `{ // A silky light on the curve of each feather; on the dark plumes it is green.
    vec3 v_ = normalize(vViewPosition); float k_ = pow(1.0 - clamp(abs(dot(normal, v_)), 0.0, 1.0), 2.2), dark_ = 1.0 - smoothstep(0.02, 0.10, dot(diffuseColor.rgb, vec3(0.33)));
    #if NUM_DIR_LIGHTS > 0
    { vec3 h_ = normalize(directionalLights[0].direction + v_); float s_ = pow(max(0.0, dot(normal, h_)), 14.0), sun_ = dot(reflectedLight.directDiffuse, vec3(0.33)) / max(0.02, dot(diffuseColor.rgb, vec3(0.33))); outgoingLight += vShine * s_ * sun_ * mix(diffuseColor.rgb * 0.75 + vec3(0.03, 0.02, 0.01), vec3(0.020, 0.075, 0.055), dark_); }
    #endif
    outgoingLight += k_ * (diffuseColor.rgb * 0.35 + dark_ * vec3(0.005, 0.022, 0.020)); outgoingLight += diffuseColor.rgb * warm * vec3(0.5, 0.42, 0.26) * 0.6; }
#include <opaque_fragment>`); soften(h);
  }; m.customProgramCacheKey = () => 'mamta-pankh';
  const mesh = quiet(new THREE.SkinnedMesh(g, m), true, true); mesh.frustumCulled = false; body.group.add(mesh); mesh.bind(body.skeleton, new THREE.Matrix4()); mesh.userData.count = out.p.length / (3 * 9); return mesh;
}
