/**
 * The courtyard of the haveli in "Patterns" (rangoli.js), and every part of it is a true pattern: arch, pillar, arch, pillar;
 * a light tile, a dark tile; bracket after bracket under the eave; lotus, diamond, lotus, diamond over the arches; a screen of
 * stars. Behind (z -7.6) an arcade of five arches, at the left a low wing with a row of lamp niches, at the right a high wing
 * whose stone screen throws the sun on the wall behind; the gate is behind the child. Registers nothing.
 */
import { CELL, LIFT, LIT, Pile, ROOM, WING, along, archLine, at, cut, kindsOf, bloom, lathe, lattice, lotus, slab, sunlit } from './rangoli-patthar.js';
import { TAU, clamp, clamp01, mix, patch, picture, quiet, ramp, shady, smooth, some } from './rangoli-stuff.js';

/** How large the courtyard is: its half width, the front of the arcade behind, the gate. */
export const YARD = { wide: 5.2, back: -7.6, gate: 4.6, plinth: 0.3 };
/** Where the ground before the bench ends and the terrace begins. */
const EDGE = -2.95;
const BAY = 2.08, OPEN = 1.6, DEEP = 0.34, FOOT = 1.62, TOP = 2.62, HEAD = 3.18, LEFT = 3.3;
const SAND = '#c27a58', SAND2 = '#b0644a', ROSE = '#9a4a38', LIME = '#d69a76', CREAM = '#e8c196', BLUE = '#4d6f9d', MADDER = '#b4513c', OCHRE = '#e6a53e', DOOR = '#4f86a0';
/** Where the diyas burn: [x, y, z] of each flame, filled as the niches are made. */
export const FLAMES = { niche: [], ledge: [], hang: [] };

/** How much sky a spot sees: less inside the arcade, under the eave, at the foot of a wall. */
function dark(x, y, z, nx, ny, nz) {
  let k = 1; const in0 = YARD.back - z; if (in0 > 0.02 && y < HEAD + 0.1) k *= mix(1, 0.4, smooth(in0 / 1.5)); if (in0 > -0.02 && y > 2.6 && y < 3.9) k *= 1 - 0.3 * Math.exp(-(((y - 3.42) / 0.28) ** 2)); k *= 1 - 0.32 * Math.exp(-Math.max(0, y - YARD.plinth) * 5) * (Math.abs(ny) < 0.5 ? 1 : 0.4); if (ny < -0.5) k *= 0.62; if (Math.abs(x) > YARD.wide + 0.03 && y < 3.1 && z < WING.open) k *= mix(1, 0.42, smooth((Math.abs(x) - YARD.wide) / 0.8)); void nx; void nz; return k;
}
/** A wall of one bay with an arch in it: from the left edge at x 0, seen from before; the front of it is at z 0, it goes back. */
function bay(pile, m, w, { open = OPEN, foot = FOOT, top = TOP, high = HEAD, deep = DEEP, base = 0, cusps = 7, face = SAND, trim = CREAM, fine = 3, plain = false } = {}) {
  const line = archLine(open, foot, top, cusps, 0.055, fine), s = new THREE.Shape(); s.moveTo(-w / 2, base); s.lineTo(-open / 2, base); for (const [x, y] of line) s.lineTo(x, y); s.lineTo(open / 2, base); s.lineTo(w / 2, base); s.lineTo(w / 2, high); s.lineTo(-w / 2, high); s.closePath(); const M = (q) => m.clone().multiply(q);
  pile.add('stone', cut(s, deep, 0.014, 1), M(at(0, 0, -deep)), face, { flat: true });
  /* a round moulding follows the arch, a flat band outside it */ pile.add('stone', along(line, (plain ? [[0.012, 0.0], [0.03, 0.03], [0.07, 0]] : [[0.012, 0.0], [0.034, 0.036], [0.058, 0.004], [0.078, 0.018], [0.112, 0.018], [0.118, 0]])), M(at()), trim);
  if (!plain) for (const x of [-1, 1]) pile.add('stone', lotus(0.125, 8, 0.03), M(at(x * (open / 2 - 0.12), top - 0.05, 0.004)), trim);
}
/** A pillar with a lotus foot, twelve ribs and a lotus head. */
function pillar(pile, m, high, r = 0.115, hue = SAND2, far = false) {
  const M = (q) => m.clone().multiply(q), b = 0.2; pile.add('stone', slab(r * 3.1, 0.12, r * 3.1, 0.014), M(at(0, 0.06, 0)), CREAM);
  pile.add('stone', lathe([[r * 1.45, 0.12], [r * 1.5, 0.16], [r * 1.32, 0.2], [r * 1.02, 0.24], [r * 1.18, 0.265], [r * 1.18, 0.285], [r * 0.98, b + 0.11]], far ? 8 : 12), M(at()), CREAM); pile.add('stone', lathe([[r * 0.98, b + 0.11], [r, 0.5], [r * 0.93, high - 0.34], [r * 0.9, high - 0.3]], far ? 12 : 24, { ribs: 12, deep: 0.13, from: 0.03, to: 0.97 }), M(at()), hue);
  pile.add('stone', lathe([[r * 0.9, high - 0.3], [r * 1.12, high - 0.285], [r * 1.12, high - 0.262], [r * 0.95, high - 0.25], [r * 1.0, high - 0.2], [r * 1.35, high - 0.13], [r * 1.62, high - 0.1], [r * 1.62, high - 0.09]], far ? 8 : 16, { ribs: 8, deep: 0.12, from: 0.5, to: 1.1 }), M(at()), CREAM); pile.add('stone', slab(r * 3.5, 0.09, r * 3.5, 0.014), M(at(0, high - 0.045, 0)), CREAM);
}
/** A band of a wall with a row of painted figures on it, one after the other: lotus, diamond, lotus, diamond. */
function frieze(pile, m, w, y, high = 0.26, step = 0.26) {
  const M = (q) => m.clone().multiply(q), n = Math.max(3, Math.round(w / step) | 1), d = w / n; pile.add('lime', slab(w, high, 0.03, 0.006), M(at(0, y, 0.006)), CREAM); for (const e of [-1, 1]) pile.add('stone', slab(w, 0.032, 0.062, 0.012), M(at(0, y + e * (high / 2 + 0.012), 0.016)), ROSE);
  for (let i = 0; i < n; i += 1) { const x = -w / 2 + (i + 0.5) * d; if (i % 2) { const s = new THREE.Shape(), a = 0.062; s.moveTo(-a * 0.8, 0); s.lineTo(0, -a); s.lineTo(a * 0.8, 0); s.lineTo(0, a); s.closePath(); pile.add('plain', cut(s, 0.014, 0.003, 1), M(at(x, y, 0.02)), BLUE); } else pile.add('plain', bloom(0.09, 6), M(at(x, y, 0.02)), MADDER); }
}
/** The eave: brackets in a row, a sloping stone on them, over it a parapet with a row of round merlons. */
function eave(pile, m, w, y, { step = 0.52, out = 0.42, merlons = true, tall = 0.34 } = {}) {
  const M = (q) => m.clone().multiply(q), n = Math.round(w / step), d = w / n, s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(out * 0.8, 0); s.quadraticCurveTo(out * 0.82, -0.09, out * 0.62, -0.1); s.quadraticCurveTo(out * 0.42, -0.1, out * 0.36, -0.2); s.quadraticCurveTo(out * 0.3, -0.27, out * 0.12, -0.28); s.lineTo(0, -0.38); s.closePath();
  for (let i = 0; i <= n; i += 1) pile.add('stone', cut(s, 0.1, 0.01, 2), M(at(-w / 2 + i * d + 0.05, y, 0, 0, -Math.PI / 2)), SAND2);
  pile.add('stone', slab(w + 0.1, 0.05, out + 0.16, 0.016), M(at(0, y + 0.03, out / 2 + 0.02, 0.2)), CREAM); pile.add('stone', slab(w, 0.09, 0.14, 0.02), M(at(0, y + 0.13, 0.03)), SAND);
  if (!merlons) return; const k = Math.round(w / 0.36), e = w / k, q = new THREE.Shape(); { const a = e * 0.4; q.moveTo(-a, 0); q.lineTo(-a, tall * 0.4); q.bezierCurveTo(-a * 1.02, tall * 0.72, -a * 0.35, tall * 0.8, 0, tall); q.bezierCurveTo(a * 0.35, tall * 0.8, a * 1.02, tall * 0.72, a, tall * 0.4); q.lineTo(a, 0); q.closePath(); }
  pile.add('lime', slab(w, 0.2, 0.12, 0.012), M(at(0, y + 0.27, 0.0)), LIME); for (let i = 0; i < k; i += 1) pile.add('stone', cut(q, 0.09, 0, 2), M(at(-w / 2 + (i + 0.5) * e, y + 0.365, -0.045)), i % 2 ? CREAM : SAND);
}
/** A small niche for a lamp: a cusped frame, a dark hollow, a ledge. */
function niche(pile, m, y) {
  const M = (q) => m.clone().multiply(q), line = archLine(0.3, y + 0.2, y + 0.4, 5, 0.018, 4), full = [[-0.15, y], ...line, [0.15, y]]; pile.add('stone', along(full, [[-0.004, -0.13], [0, 0.002], [0.012, 0.02], [0.04, 0.02], [0.052, 0]]), M(at()), CREAM); const s = new THREE.Shape(); full.forEach(([x, q], i) => (i ? s.lineTo(x, q) : s.moveTo(x, q))); s.closePath(); pile.add('lime', new THREE.ShapeGeometry(s, 2), M(at(0, 0, -0.12)), '#b98a5c'); pile.add('stone', slab(0.44, 0.045, 0.2, 0.014), M(at(0, y - 0.02, 0.0)), SAND2);
}
/** The floor, tile by tile: light, dark, light, dark; each a little different, worn round at the edges, and a light can run over them. */
function floor(set) {
  const S = 0.65, map = picture('rangoli_stone.webp'), normalMap = picture('rangoli_stone_n.webp', { raw: true }), m = new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.55, metalness: 0, envMapIntensity: 0.55 });
  sunlit(m, { name: 'floor', more: (shader) => { shader.uniforms.uTiles = LIT.tiles; shader.fragmentShader = patch(shader.fragmentShader, [['#include <common>', '#include <common>\nuniform vec3 uTiles; float gap, high; vec2 tile;'], ['#include <map_fragment>', `#include <map_fragment>
  { vec2 q = vPlace.xz / ${S.toFixed(2)}; tile = floor(q); vec2 f = abs(fract(q) - 0.5); float odd = mod(tile.x + tile.y, 2.0), r = fract(sin(dot(tile, vec2(12.99, 78.23))) * 43758.5); float w = fwidth(q.x) + fwidth(q.y);
    vec3 pale = mix(vec3(0.86, 0.70, 0.49), vec3(0.93, 0.79, 0.59), r), deep = mix(vec3(0.40, 0.165, 0.095), vec3(0.47, 0.205, 0.12), r); float e = 0.5 - max(f.x, f.y); gap = 1.0 - smoothstep(0.006, 0.014 + w, e); high = smoothstep(0.0, 0.05, e); diffuseColor.rgb *= mix(pale, deep, odd) * mix(0.82, 1.0, high); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.20, 0.13), gap * 0.75);
    float near = exp(-pow((tile.x * ${S.toFixed(2)} - uTiles.x) / uTiles.y, 2.0)) * uTiles.z * (1.0 - 0.72 * odd); high = near; }`], ['#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * uHue * high * 0.9;\n#include <opaque_fragment>']]); } });
  const g = new THREE.PlaneGeometry(YARD.wide * 2 + 0.2, YARD.gate - EDGE, 1, 1).rotateX(-Math.PI / 2); g.translate(0, 0, (YARD.gate + EDGE) / 2); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / 1.3, p.getZ(i) / 1.3); const mesh = shady(new THREE.Mesh(g, m), false, true); set.add(mesh); return mesh;
}

export class Aangan {
  constructor(set) {
    this.group = new THREE.Group(); this.high = new THREE.Group(); this.high.position.y = LIFT; set.add(this.group, this.high); for (const l of Object.values(FLAMES)) l.length = 0; this.floor = floor(this.group); const P = new Pile(dark), B = YARD.back, W = YARD.wide, up = YARD.plinth;
    /* the arcade behind */ for (let i = -2; i <= 2; i += 1) { bay(P, at(i * BAY, 0, B), BAY, { base: up }); }
    for (let i = 0; i <= 5; i += 1) { const x = (i - 2.5) * BAY; pillar(P, at(clamp(x, -W + 0.12, W - 0.12), up, B + 0.09), FOOT + 0.62 - up + 0.36, 0.115, SAND2, true); }
    frieze(P, at(0, 0, B), BAY * 5, HEAD - 0.16 + 0.28); P.add('lime', slab(BAY * 5, 0.6, 0.3, 0.01), at(0, HEAD + 0.29, B - 0.16), LIME); eave(P, at(0, 0, B), BAY * 5, HEAD + 0.56);
    P.add('stone', slab(W * 2, up, 0.7, 0.03), at(0, up / 2, B + 0.12), SAND, { flat: true }); P.add('stone', slab(W * 2, up / 2, 0.4, 0.024), at(0, up / 4, B + 0.6), SAND2, { flat: true }); P.add('stone', new THREE.PlaneGeometry(W * 2, 1.6).rotateX(-Math.PI / 2), at(0, up + 0.002, B - 0.8), SAND2, { flat: true });
    /* what is in the shade of the arcade: a wall of lime with doors, a door and a window by turns */ P.add('lime', new THREE.PlaneGeometry(W * 2, HEAD), at(0, up + HEAD / 2, B - 1.6), '#f2cf9e', { flat: true }); P.add('lime', new THREE.PlaneGeometry(W * 2, 1.7).rotateX(Math.PI / 2), at(0, HEAD - 0.02, B - 0.8), '#c89a6a'); for (const e of [-1, 1]) P.add('lime', new THREE.PlaneGeometry(1.7, HEAD), at(e * W, up + HEAD / 2, B - 0.85, 0, -e * Math.PI / 2), '#e8bd88', { flat: true }); for (let i = -2; i <= 2; i += 1) this.door(P, at(i * BAY, up, B - 1.58), i % 2 === 0);
    this.left(P); this.right(P); P.add('stone', new THREE.PlaneGeometry(W * 2, EDGE - B).rotateX(-Math.PI / 2), at(0, 0.002, (EDGE + B) / 2), SAND2, { flat: true }); this.group.updateMatrixWorld(true); this.meshes = P.build(this.high, { room: ROOM.map(([x, y, z]) => [x, y - LIFT, z]) }); this.terrace(); /* what is behind the child is in four parts of its own, none of them drawn while nobody looks there */ this.behind = [0, 1, 2, 3].map((q) => { const Q = new Pile(dark); this.gate(Q, q); return Q.build(this.group); }); this.far();
  }
  /** The front of the terrace: a wall of stone with a row of lotus and lozenge, a rim, and at each side steps that lead up. */
  terrace() {
    const P = new Pile(dark), W = YARD.wide, z = EDGE; P.add('stone', slab(W * 2, LIFT, 0.3, 0.02), at(0, LIFT / 2, z - 0.15), SAND, { flat: true }); P.add('stone', slab(W * 2, 0.08, 0.42, 0.03), at(0, LIFT - 0.03, z - 0.12), CREAM); frieze(P, at(0, 0, z + 0.02), W * 2, LIFT - 0.32, 0.26, 0.42);
    for (const e of [-1, 1]) for (let k = 0; k < 6; k += 1) P.add('stone', slab(1.3, LIFT - 0.2 * (k + 1), 0.3, 0.02), at(e * 3.9, (LIFT - 0.2 * (k + 1)) / 2, z + 0.15 + 0.28 * k), k % 2 ? CREAM : SAND2, { flat: true }); this.front = P.build(this.group);
  }
  /** A door of blue wood with brass studs, or a window with a shutter: which of the two is a pattern too. */
  door(P, m, door) {
    const M = (q) => m.clone().multiply(q), w = door ? 0.86 : 0.7, y0 = door ? 0 : 0.75, h = door ? 1.75 : 1.0, line = archLine(w, y0 + h * 0.74, y0 + h, 5, 0.03, 3), full = [[-w / 2, y0], ...line, [w / 2, y0]]; const s = new THREE.Shape(); full.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); P.add('plain', new THREE.ShapeGeometry(s, 1), M(at(0, 0, 0.02)), DOOR); P.add('stone', along(full, [[-0.004, 0], [0, 0.05], [0.09, 0.05], [0.1, 0]]), M(at()), CREAM);
    for (const x of [-1, 1]) for (let k = 0; k < (door ? 4 : 2); k += 1) P.add('plain', slab(w * 0.34, door ? 0.3 : 0.32, 0.03, 0.012), M(at(x * w * 0.235, y0 + 0.24 + k * 0.38, 0.03)), '#66a0b8'); P.add('plain', slab(0.04, h * 0.86, 0.045, 0.01), M(at(0, y0 + h * 0.43, 0.035)), '#3f6f87');
  }
  /** The low wing at the left: a wall of lime with a row of lamp niches in it, a painted band, the eave. The sun is on it all morning. */
  left(P) {
    const W = YARD.wide, B = YARD.back, F = WING.open + 0.35, long = F - B, mid = (F + B) / 2, m = at(-W, 0, mid, 0, Math.PI / 2), M = (q) => m.clone().multiply(q); { const s = new THREE.Shape(); s.moveTo(-long / 2, 0); s.lineTo(long / 2, 0); s.lineTo(long / 2, LEFT); s.lineTo(-long / 2, LEFT); s.closePath(); for (let i = 0; i < 6; i += 1) { const h = new THREE.Path(), x0 = -long / 2 + ((i + 0.5) * long) / 6; [[-0.15, 1.32], ...archLine(0.3, 1.52, 1.72, 5, 0.018, 4), [0.15, 1.32]].reverse().forEach(([x, y], k) => (k ? h.lineTo(x0 + x, y) : h.moveTo(x0 + x, y))); h.closePath(); s.holes.push(h); } P.add('lime', cut(s, 0.3, 0.01, 1), M(at(0, 0, -0.3)), LIME, { flat: true }); } P.add('stone', slab(long + 0.04, 0.42, 0.42, 0.03), M(at(0, 0.21, -0.12)), SAND, { flat: true }); P.add('stone', slab(long, 0.05, 0.5, 0.016), M(at(0, 0.44, -0.12)), CREAM);
    const n = 6, d = long / n; for (let i = 0; i < n; i += 1) { const x = -long / 2 + (i + 0.5) * d; niche(P, M(at(x, 0, 0.004)), 1.32); const p = new THREE.Vector3(x, 1.32 + 0.075, 0.03).applyMatrix4(m); FLAMES.niche.push([p.x, p.y, p.z]); } frieze(P, m, long, 2.35, 0.24, 0.3); eave(P, m, long, LEFT - 0.32);
    P.add('stone', slab(0.36, LEFT + 0.1, 0.42, 0.03), at(-W - 0.1, LEFT / 2 + 0.05, F), SAND, { flat: true }); pillar(P, at(-W + 0.2, 0, F + 0.02), LEFT - 0.35, 0.13); P.add('stone', lathe([[0.0, 0.42], [0.02, 0.4], [0.05, 0.33], [0.11, 0.26], [0.14, 0.18], [0.12, 0.1], [0.06, 0.07], [0.1, 0.05], [0.12, 0]].reverse(), 14), at(-W - 0.08, LEFT + 0.1, F), CREAM);
  }
  /** The high wing at the right: arches below, a wall of lime, and high up the screens of stars. */
  right(P) {
    const W = YARD.wide, B = YARD.back, F = WING.open, long = F - B, mid = (F + B) / 2, m = at(W, 0, mid, 0, -Math.PI / 2), M = (q) => m.clone().multiply(q), n = 2, d = long / n; for (let i = 0; i < n; i += 1) bay(P, M(at(-long / 2 + (i + 0.5) * d, 0, 0)), d, { base: 0.3, open: 1.7, face: SAND }); P.add('stone', slab(long, 0.3, 0.6, 0.03), M(at(0, 0.15, 0.02)), SAND2, { flat: true }); for (let i = 0; i <= n; i += 1) pillar(P, M(at(-long / 2 + i * d + (i === 0 ? 0.12 : i === n ? -0.12 : 0), 0.3, 0.1)), 2.3, 0.12, SAND2, true);
    P.add('lime', new THREE.PlaneGeometry(long, 3), M(at(0, 1.6, -1.3)), '#e9bf8c', { flat: true }); P.add('lime', slab(0.1, 3.1, 1.3, 0.01), M(at(-long / 2 - 0.02, 1.55, -0.7)), LIME, { flat: true });
    /* the wall over them, with the two screens let into it */ const s = new THREE.Shape(), z0 = WING.screens.map(([a, b]) => [a - mid, b - mid]); s.moveTo(-long / 2, HEAD); s.lineTo(long / 2, HEAD); s.lineTo(long / 2, WING.high - 0.4); s.lineTo(-long / 2, WING.high - 0.4); s.closePath(); for (const [i, [a, b]] of z0.entries()) { const [, , c, e] = WING.screens[i], h = new THREE.Path(); h.moveTo(-b, c); h.lineTo(-b, e); h.lineTo(-a, e); h.lineTo(-a, c); h.closePath(); s.holes.push(h); }
    /* seen from the courtyard, the left end of this wall is the one near the child: so z runs the other way */ const N = at(W, 0, mid, 0, -Math.PI / 2, 0); P.add('lime', cut(flip(s), 0.26, 0.012, 1), N.clone().multiply(at(0, 0, -0.26)), LIME, { flat: true });
    for (const [i, [a, b]] of z0.entries()) { const [, , c, e] = WING.screens[i], w = b - a, h = e - c, x = (a + b) / 2; P.add('jaali', new THREE.PlaneGeometry(w, h), N.clone().multiply(at(a + w / 2, c + h / 2, -0.08)), '#d99a70', { flat: true }); const f = [[a, c], [a, e], [b, e], [b, c]]; P.add('stone', along(f, [[0, -0.08], [0.0, 0.03], [0.05, 0.05], [0.1, 0.03], [0.11, 0]], { closed: true }), N, CREAM); P.add('stone', slab(w + 0.4, 0.09, 0.34, 0.02), N.clone().multiply(at(x, c - 0.1, 0.08)), CREAM); for (const e2 of [-1, 0, 1]) P.add('stone', slab(0.12, 0.2, 0.24, 0.03), N.clone().multiply(at(x + e2 * w * 0.4, c - 0.24, 0.08)), SAND2); }
    frieze(P, m, long, HEAD - 0.02, 0.22, 0.28); eave(P, m, long, WING.high - 0.42, { tall: 0.3 }); P.add('stone', slab(0.42, WING.high, 0.4, 0.03), at(W + 0.1, WING.high / 2, F), SAND, { flat: true });
  }
  /** Behind the child: the gate of the house, and walls that close the courtyard. */
  gate(P, part) {
    const side = part % 2 ? 1 : -1; if (part > 1) { this.close(P, side); return; } const W = YARD.wide, G = YARD.gate, m = at(0, 0, G, 0, Math.PI), M = (q) => m.clone().multiply(q); const inside = { base: 0 }; for (const i of side < 0 ? [-1, 0] : [1]) bay(P, M(at(i * 3.4, 0, 0)), 3.4, i ? { open: 1.9, foot: 1.6, top: 2.6, high: 3.3, ...inside } : { open: 2.3, foot: 2.0, top: 3.2, high: 4.0, ...inside }); for (const i of [0.5, 1.5]) pillar(P, M(at(side * i * 3.4, 0, 0.1)), 2.5, 0.14); const h = M(at((side * W) / 2, 0, 0)); frieze(P, h, W, 3.42, 0.24, 0.34); eave(P, h, W, 4.0);
    for (const x of side < 0 ? [-1, 0] : [1]) { const w = x ? 1.9 : 2.3; P.add('plain', slab(w, x ? 2.6 : 3.2, 0.08, 0.01), M(at(x * 3.4, x ? 1.3 : 1.6, -0.4)), x ? '#4a7f98' : '#7a4a2a'); for (let k = 0; k < 4; k += 1) for (const e of [-1, 1]) P.add('plain', slab(w * 0.4, 0.42, 0.05, 0.02), M(at(x * 3.4 + e * w * 0.24, 0.4 + k * 0.56, -0.35)), x ? '#66a0b8' : '#94603a'); }
  }
  /** The low wall at one side between the wings and the gate. */
  close(P, e) {
    { const W = YARD.wide, G = YARD.gate, n = at(e * W, 0, (WING.open + G) / 2, 0, -e * Math.PI / 2), long = G - WING.open - 0.4, N = (q) => n.clone().multiply(q); P.add('lime', slab(long, 1.5, 0.26, 0.02), N(at(0, 0.75, -0.13)), LIME, { flat: true }); P.add('stone', slab(long, 0.1, 0.4, 0.03), N(at(0, 1.54, -0.13)), CREAM); P.add('stone', slab(long, 0.3, 0.36, 0.03), N(at(0, 0.15, -0.1)), SAND, { flat: true }); const k = Math.round(long / 0.7); for (let i = 0; i < k; i += 1) P.add('plain', bloom(0.15, 8, 0.02), N(at(-long / 2 + ((i + 0.5) * long) / k, 0.95, 0.004)), i % 2 ? BLUE : MADDER); }
  }
  /** Over the roofs behind: two domed pavilions and the tops of trees, pale in the morning air. */
  far() {
    const P = new Pile(); for (const [x, z, k] of [[-6.6, -10.6, 1.12], [6.9, -10.9, 1.1]]) { const m = at(x, 3.3, z, 0, 0.2, 0, k), M = (q) => m.clone().multiply(q); P.add('stone', slab(2.1, 0.34, 2.1, 0.03), M(at(0, 0.17, 0)), CREAM); for (const a of [-1, 1]) for (const b of [-1, 1]) P.add('stone', lathe([[0.1, 0], [0.09, 0.1], [0.07, 0.16], [0.065, 1.0], [0.12, 1.1]], 8), M(at(a * 0.72, 0.34, b * 0.72)), SAND); for (let i = 0; i < 2; i += 1) bay(P, M(at(0, 0.34, 0.8 - i * 1.55)), 1.6, { open: 1.28, foot: 0.62, top: 1.0, high: 1.18, deep: 0.1, base: 0.6, cusps: 5, fine: 2, plain: true }); P.add('stone', slab(2.2, 0.07, 2.2, 0.02), M(at(0, 1.56, 0)), CREAM); P.add('stone', lathe([[0.86, 1.6], [0.9, 1.72], [0.88, 1.95], [0.74, 2.2], [0.5, 2.42], [0.22, 2.56], [0.1, 2.62], [0.13, 2.68], [0.08, 2.74], [0.03, 2.8], [0.035, 2.9], [0.004, 3.05]], 20, { ribs: 20, deep: 0.05, from: 0.02, to: 0.65 }), M(at()), '#f3cf9f'); }
    this.roofs = P.build(this.high, { takes: false, room: ROOM.map(([x, y, z]) => [x, y - LIFT, z]) });
  }
  remove() { const m = this.floor.material; m.map?.dispose(); m.normalMap?.dispose(); }
}
/** A shape seen from behind: left is right. */
function flip(s) { const turn = (p) => p.getPoints(1).map((q) => new THREE.Vector2(-q.x, q.y)).reverse(), out = new THREE.Shape(turn(s)); for (const h of s.holes) out.holes.push(new THREE.Path(turn(h))); return out; }
export { clamp01, quiet, ramp, some, kindsOf };
