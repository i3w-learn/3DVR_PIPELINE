/**
 * The two words of each pair in "Rhyming words" (tukbandi.js), one right under the other so that their equal ends stand in one column: what is different in
 * blue, what is the same in red. Solid letters with a broad cream edge, as in all finished lessons. One place for the whole lesson. Registers nothing.
 */
import { loadOutlines } from './letter3d.js';
import { clamp01, mix, smooth } from './tukbandi-stuff.js';

const SAME = '#cf2f1a', OWN = '#1d4f91', CREAM = '#f4e9d0', LIT = '#ff8a12', GAP = 0.06, ROW = 1.50;
/** `x`: the right edge of the column from the child's eyes; `y`: the foot of the lower word; `cap`: how tall a letter is; `most`: how wide the wider word may be. */
const FLAT = { x: 0.46, y: 1.27, z: -3.2, cap: 0.445, most: 2.3 }, LENS = { x: 0.275, y: 0.81, z: -2.2, cap: 0.3025, most: 1.58 };
const pop = (t, from, over) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : 1 + 2.0 * (k - 1) ** 3 + 1.0 * (k - 1) ** 2; };
/** Letters `from` to `to` of `text` as one body and its edge; x 0 is the right end of the whole word, a capital is 1 high. */
function solid(font, text, from, to) {
  const s = 1 / font.unitsPerEm, size = 1 / 0.714, all = [...text], wide = all.reduce((w, c) => w + font.glyphs[c].advance * s + GAP, -GAP), shapes = []; let pen = -wide, left = 0, right = 0;
  all.forEach((char, i) => { const glyph = font.glyphs[char], at = pen, x = (v) => v * s + at; if (i === from) left = pen; if (i >= from && i < to) { const path = new THREE.ShapePath(); for (const c of glyph.commands) { if (c[0] === 'M') path.moveTo(x(c[1]), -c[2] * s); else if (c[0] === 'L') path.lineTo(x(c[1]), -c[2] * s); else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s); else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s, x(c[5]), -c[6] * s); } shapes.push(...path.toShapes(false)); right = pen + glyph.advance * s; } pen += glyph.advance * s + GAP; });
  const mid = (left + right) / 2, set = (g, z) => { g.translate(-mid, -0.357, z); g.scale(size, size, size); g.clearGroups(); return g; }, body = set(new THREE.ExtrudeGeometry(shapes, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.02, bevelSegments: 1, curveSegments: 3 }), 0), edge = set(new THREE.ExtrudeGeometry(shapes, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.1, bevelSegments: 1, curveSegments: 3 }), 0.04);
  const p = body.getAttribute('position'), n = body.getAttribute('normal'), tone = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 1) { const k = clamp01(p.getY(i) + 0.5), f = smooth((n.getZ(i) - 0.2) / 0.7), v = mix(0.2 + 0.2 * (0.5 + 0.5 * n.getY(i)), 0.86 + 0.2 * k, f); tone.set([v, v, v], i * 3); } body.setAttribute('color', new THREE.BufferAttribute(tone, 3)); for (const g of [body, edge]) { const N = g.getAttribute('normal'), ix = []; for (let i = 0; i < N.count; i += 3) if (N.getZ(i) > (g === edge ? 0.5 : -0.3)) ix.push(i, i + 1, i + 2); g.setIndex(ix); }
  return { body, edge, x: mid * size, wide: wide * size };
}
const still = (m, order) => { m.userData.castShadow = m.userData.receiveShadow = false; m.renderOrder = order; return m; };
export class Shabd {
  /** `list`: for each step { a, b, cut: [letters before the same end] } or nothing. */
  constructor(root, list) {
    this.group = new THREE.Group(); root.add(this.group); const ink = (color) => new THREE.MeshBasicMaterial({ color, vertexColors: true, fog: false, toneMapped: false, transparent: true }); this.same = ink(SAME); this.own = ink(OWN); this.cream = new THREE.MeshBasicMaterial({ color: CREAM, fog: false, toneMapped: false, transparent: true }); this.hot = new THREE.Color(LIT); this.cold = new THREE.Color(SAME); this.all = []; this.made = [];
    loadOutlines().then((font) => { if (this.gone) return; this.all = list.map((w) => { if (!w) return null; const g = new THREE.Group(); g.visible = false; this.group.add(g); const rows = [w.a, w.b].map((text, r) => { const row = new THREE.Group(), T = text.toUpperCase(); row.position.y = (1 - r) * ROW; g.add(row); const parts = [[0, w.cut[r], this.own], [w.cut[r], T.length, this.same]].map(([a, b, m]) => { const s = solid(font, T, a, b), part = new THREE.Group(); this.made.push(s); part.position.set(s.x, 0.5, 0); part.add(still(new THREE.Mesh(s.edge, this.cream), 19), still(new THREE.Mesh(s.body, m), 20)); row.add(part); return { part, x: s.x }; }); return { row, parts, wide: solid0(font, T) }; }); return { g, rows, wide: Math.max(...rows.map((r) => r.wide)) }; }); this.done = true; });
  }
  /** The words of step `i`: `k`: [how much of the upper, the lower is there]; `say`: how much each is being said; `rhyme`: seconds since both ends ring (less than nothing: not yet); `gone` 0 to 1. */
  show(i, { from, t, say, rhyme, gone, poke = [], side = 0 }, clock, eye, lens) { this.now = null;
    this.all.forEach((w, n) => { if (w) w.g.visible = n === i && gone < 0.98; }); const w = this.all[i]; if (!w?.g.visible) return; const P0 = lens ? LENS : FLAT, P = side ? { ...P0, x: P0.x + side * (lens ? 1 : 0.6) } : P0, cap = Math.min(P.cap, P.most / w.wide); w.g.position.set(eye[0] + P.x, eye[1] + P.y + 0.15 * gone, eye[2] + P.z); w.g.rotation.y = 0; w.g.scale.setScalar(cap * (1 - 0.3 * gone)); this.now = { x: eye[0] + P.x, y: eye[1] + P.y, z: eye[2] + P.z, cap, wide: w.wide, up: w.rows.map((r, n) => pop(t, from[n], 0.4) > 0.5) }; const ring = rhyme > 0 ? Math.sin(rhyme * 9.5) * Math.exp(-rhyme * 1.1) : 0, lit = rhyme > 0 ? smooth(rhyme / 0.12) * (1 - smooth((rhyme - 1.7) / 0.6)) : 0; this.same.color.copy(this.cold).lerp(this.hot, lit);
    w.rows.forEach((r, n) => { const k = pop(t, from[n], 0.4); r.row.visible = k > 0.01; r.row.scale.setScalar(Math.max(0.001, k * (1 + 0.07 * say[n]))); r.parts[1].part.rotation.z = -0.13 * ring; r.parts[1].part.scale.setScalar(1 + 0.10 * lit); r.parts[1].part.position.y = 0.5 + 0.10 * Math.abs(ring); const a = poke[n]; r.row.position.y = (1 - n) * ROW + 3 * (a?.hop ?? 0); if (a) { r.parts[1].part.rotation.z -= 0.5 * a.turn; r.parts[1].part.scale.multiplyScalar(1 + 0.15 * a.k); } }); for (const m of [this.same, this.own, this.cream]) m.opacity = 1 - gone;
  }
  /** Where the two words can be touched: [x, y, z, r] of each that is there. */
  places() { const q = this.now; return q ? [0, 1].map((n) => (q.up[n] ? [q.x - 0.42 * q.wide * q.cap, q.y + ((1 - n) * ROW + 0.5) * q.cap, q.z, 0.30] : null)) : null; }
  remove() { this.gone = true; for (const m of this.made) { m.body.dispose(); m.edge.dispose(); } for (const m of [this.same, this.own, this.cream]) m.dispose(); this.group.removeFromParent(); }
}
const solid0 = (font, T) => ([...T].reduce((w, c) => w + font.glyphs[c].advance / font.unitsPerEm + GAP, -GAP)) / 0.714;
