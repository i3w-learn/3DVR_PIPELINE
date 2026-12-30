/**
 * Fewer triangles (Baa Baa Black Sheep), so that a headset can draw the whole yard.
 *
 * CLUSTER: corners that lie in the same small box become one of them; triangles that vanish by it are left out. No
 * corner is moved or changed, only the list of triangles is new, so skin weights, colours and leans stay true.
 * SHADOW: people cast theirs with such a plain copy, drawn only into the shadow map; the full shape casts none.
 */
const V = new THREE.Vector3();
/** The triangles of `geometry` (or of `list`), clustered in boxes: `cell(x, y, z)` gives the three sizes of the box there. */
export function clustered(position, list, cell) {
  const seen = new Map(), to = new Map(), out = []; for (const i of list) { if (to.has(i)) continue; V.fromBufferAttribute(position, i); const c = cell(V.x, V.y, V.z), k = `${Math.round(V.x / c[0])},${Math.round(V.y / c[1])},${Math.round(V.z / c[2])}`; if (!seen.has(k)) seen.set(k, i); to.set(i, seen.get(k)); }
  const had = new Set(); for (let t = 0; t < list.length; t += 3) { const a = to.get(list[t]), b = to.get(list[t + 1]), c = to.get(list[t + 2]); if (a === b || b === c || c === a) continue; const k = [a, b, c].sort((p, q) => p - q).join(); if (had.has(k)) continue; had.add(k); out.push(a, b, c); } return out;
}
const every = (g) => (g.index ? Array.from(g.index.array) : Array.from({ length: g.getAttribute('position').count }, (_, i) => i));

/** The mesh of a model drawn with fewer triangles: `part` is the box's size as a part of its height. */
export function thin(mesh, part) { const g = mesh.geometry, p = g.getAttribute('position'); g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()), c = Math.max(s.x, s.y, s.z) * part; g.setIndex(clustered(p, every(g), () => [c, c, c])); }

/** A person's shadow from a plain copy of what casts it. */
export function plainShadow(who, size = 0.055) {
  for (const m of who.skinOf.meshes.filter((q) => q.userData.castShadow)) {
    const from = m.geometry, g = new THREE.BufferGeometry(), arm = [size * 0.62, size, size * 0.62]; for (const k of ['position', 'skinIndex', 'skinWeight']) g.setAttribute(k, from.getAttribute(k)); g.setIndex(clustered(from.getAttribute('position'), every(from), () => arm)); g.setDrawRange(0, 0);
    const s = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.DoubleSide })); s.frustumCulled = false; s.userData.castShadow = s.castShadow = true; s.userData.receiveShadow = s.receiveShadow = false; s.onBeforeShadow = () => g.setDrawRange(0, Infinity); s.onAfterShadow = () => g.setDrawRange(0, 0);
    m.userData.castShadow = m.castShadow = false; m.parent.add(s); s.position.copy(m.position); s.quaternion.copy(m.quaternion); s.scale.copy(m.scale); s.bindMode = m.bindMode; s.bind(m.skeleton, m.bindMatrix); (who.shadows ??= []).push(s);
  }
}

/**
 * A person of fewer triangles: corners closer than `size` metres that look the same way, in the same paint and on the
 * same joint, become one. `spare(joint)` true: that piece stays as it is (a face that comes near).
 */
export function lighter(who, size, spare = () => false) {
  for (const set of who.skinOf.sets) {
    const g = set.out, p = g.getAttribute('position'), n = g.getAttribute('normal'), c = g.getAttribute('color'), m = g.getAttribute('made'), u = g.getAttribute('uv'), q = g.getAttribute('skinIndex'), out = []; let at = 0;
    for (const run of set.runs) {
      const list = Array.from(set.all.subarray(run.from, run.from + run.count)); let few = list;
      if (!spare(run.joint) && list.length > 60) {
        const seen = new Map(), to = new Map(), had = new Set(); few = [];
        for (const i of list) { if (to.has(i)) continue; const k = [p.getX(i) / size, p.getY(i) / size, p.getZ(i) / size, n.getX(i) * 1.1, n.getY(i) * 1.1, n.getZ(i) * 1.1, c.getX(i) * 3, c.getY(i) * 3, c.getZ(i) * 3, m.getX(i) * 4, q.getX(i)].map(Math.round).join(); if (!seen.has(k)) seen.set(k, i); to.set(i, seen.get(k)); }
        for (let t = 0; t < list.length; t += 3) { const a = to.get(list[t]), b = to.get(list[t + 1]), d = to.get(list[t + 2]); if (a === b || b === d || d === a) continue; const k = [a, b, d].sort((x, y) => x - y).join(); if (had.has(k)) continue; had.add(k); few.push(a, b, d); }
      }
      run.from = at; run.count = few.length; at += few.length; for (const i of few) out.push(i);
    }
    set.all = new set.all.constructor(out); set.last = '';
  }
  who.skinOf.sync();
}
/** Two such lists for one person, near and far: `level(who, n)` takes the one or the other. */
export function levels(who, makes) { const sets = who.skinOf.sets, keep = () => sets.map((s) => ({ all: s.all, runs: s.runs.map(({ from, count }) => [from, count]) })), put = (l) => sets.forEach((s, i) => { s.all = l[i].all; s.runs.forEach((r, j) => { [r.from, r.count] = l[i].runs[j]; }); s.last = ''; }); const full = keep(); who.lists = makes.map((make) => { put(full); make(); return keep(); }); who.level = -1; who.toLevel = (n) => { if (who.level === n) return; who.level = n; put(who.lists[n]); }; who.toLevel(0); who.skinOf.sync(); }
/** The shadow of a thing that stands still, from a plain copy. */
export function shadowOf(mesh, size) { const from = mesh.geometry, g = new THREE.BufferGeometry(); g.setAttribute('position', from.getAttribute('position')); g.setIndex(clustered(from.getAttribute('position'), every(from), () => [size, size, size])); g.setDrawRange(0, 0); const s = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.DoubleSide })); s.frustumCulled = false; s.userData.castShadow = s.castShadow = true; s.userData.receiveShadow = false; s.onBeforeShadow = () => g.setDrawRange(0, Infinity); s.onAfterShadow = () => g.setDrawRange(0, 0); mesh.userData.castShadow = mesh.castShadow = false; mesh.add(s); return mesh; }
