/**
 * What the last step of "Top, middle, bottom; before, after, between" (baramda.js) leaves out. There the house and the lake are seen together, from far back, so
 * more is drawn than anywhere else. Nothing that can be seen goes: only what lies behind the child's head (it is back before the head has turned there), the
 * shadows of the hulls and of the landing stage (water takes no shadow), and the fine turning of lanterns, drops and letters, which are a few dots high from there.
 * In all other steps everything is as it was built. Registers nothing.
 */
/** How much wider; and never more than 53 degrees up or down (`LOW`), a headset shows 48. */
const WIDE = 0.85, LOW = 0.75, SUN = new THREE.Vector3(-0.66, 0.54, 0.62), M = new THREE.Matrix4(), P = new THREE.Matrix4(), F = new THREE.Frustum();

export class Halka {
  /** `behind`: what may be left out while it is out of sight: a thing without a shadow by the box round it, a plant by its own points and those of its shadow on the floor (the sun stands at `SUN`). */
  constructor(set, behind) {
    this.set = set; const v = new THREE.Vector3(); set.updateMatrixWorld(true); const home = set.matrixWorld.clone().invert();
    this.behind = behind.map((o) => { const own = new THREE.Box3(), points = []; let casts = false; o.traverse((m) => { if (!m.isMesh) return; casts ||= m.castShadow; const q = m.geometry.getAttribute('position'); for (let i = 0; i < q.count; i += 1) { own.expandByPoint(v.fromBufferAttribute(q, i).applyMatrix4(m.matrixWorld).applyMatrix4(home)); if (i % 3) continue; points.push(v.clone()); points.push(v.clone().addScaledVector(SUN, -v.y / SUN.y)); } }); return [o, casts ? () => points.some((w) => F.containsPoint(w)) : () => F.intersectsBox(own)]; });
  }
  /** `far`: this is the last step. `camera`: the child's eyes; its picture is taken a good deal wider than it is, so that nothing comes late. */
  show(far, camera, { boats, deck, words, finer }) {
    if (far && camera) { P.copy(camera.projectionMatrix); const e = P.elements; const high = Math.max(WIDE, LOW / e[5]); for (const c of [0, 4, 8, 12]) { e[c] *= WIDE; e[c + 1] *= high; } F.setFromProjectionMatrix(M.copy(camera.matrixWorld).invert().premultiply(P).multiply(this.set.matrixWorld)); }
    for (const [o, seen] of this.behind) o.visible = !far || !camera || seen();
    const count = boats.length + words; if (this.far === far && this.count === count) return; this.far = far; this.count = count;
    deck.castShadow = !far; for (const b of boats) for (const m of b.body.children) if (m.isMesh && m.userData.castShadow) m.castShadow = !far; finer(far);
  }
}

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
/** Those sides of a heap of boards for which `keep(normal y, middle y)` holds, as a form of its own that shares its corners with the whole. */
function part(whole, keep) { const p = whole.getAttribute('position'), n = whole.index ? whole.index.count : p.count, at = (i) => (whole.index ? whole.index.getX(i) : i), out = [], g = new THREE.BufferGeometry(); for (let i = 0; i < n; i += 3) { const [x, y, z] = [at(i), at(i + 1), at(i + 2)]; A.fromBufferAttribute(p, x); B.fromBufferAttribute(p, y); C.fromBufferAttribute(p, z); const mid = (A.y + B.y + C.y) / 3; B.sub(A); C.sub(A); B.cross(C).normalize(); if (keep(B.y, mid)) out.push(x, y, z); } for (const [k, v] of Object.entries(whole.attributes)) g.setAttribute(k, v); g.setIndex(out); return g; }
/** Boards without the sides that nobody can ever see. */
export function without(m, hidden) { const g = part(m.geometry, (n, y) => !hidden(n, y)); m.geometry.dispose(); m.geometry = g; return m; }
/** The landing stage: seen from far away its underside is drawn for the mirror of the lake alone (no eye comes under it). `far(on)` changes over. */
export function twoSided(m, layer) { const under = (n) => n < -0.3, whole = m.geometry, top = part(whole, (n) => !under(n)), low = m.clone(); low.geometry = part(whole, under); low.layers.set(layer); low.castShadow = false; low.userData = { castShadow: false, receiveShadow: true }; low.visible = false; m.add(low); return { far: (on) => { m.geometry = on ? top : whole; low.visible = on; }, remove: () => [whole, top].forEach((g) => g.dispose()) }; }
