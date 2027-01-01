/**
 * Fewer triangles for the mouse of "Rhyming words" (tukbandi-chuha.js), so that a headset can draw it beside an elephant.
 *
 * Corners that lie in the same small box become one of them; triangles that vanish by it are left out. No corner is moved or changed, only the list of
 * triangles is new, so skin weights, colours and leans stay true. After the same helper of "Baa Baa Black Sheep". Registers nothing.
 */
const V = new THREE.Vector3();
/** The triangles of `geometry` (or of `list`), clustered in boxes: `cell(x, y, z)` gives the three sizes of the box there. */
export function clustered(position, list, cell) {
  const seen = new Map(), to = new Map(), out = []; for (const i of list) { if (to.has(i)) continue; V.fromBufferAttribute(position, i); const c = cell(V.x, V.y, V.z), k = `${Math.round(V.x / c[0])},${Math.round(V.y / c[1])},${Math.round(V.z / c[2])}`; if (!seen.has(k)) seen.set(k, i); to.set(i, seen.get(k)); }
  const had = new Set(); for (let t = 0; t < list.length; t += 3) { const a = to.get(list[t]), b = to.get(list[t + 1]), c = to.get(list[t + 2]); if (a === b || b === c || c === a) continue; const k = [a, b, c].sort((p, q) => p - q).join(); if (had.has(k)) continue; had.add(k); out.push(a, b, c); } return out;
}
/** Two lists of triangles for one shape, the whole one and a clustered one for when it stands small: gives back a switch, `few` or not. */
export function twoNets(g, cell) {
  const n = g.getAttribute('position'), fine = g.index ?? new THREE.BufferAttribute(Uint32Array.from({ length: n.count }, (_, i) => i), 1), few = new THREE.BufferAttribute(Uint32Array.from(clustered(n, Array.from(fine.array), () => [cell, cell, cell])), 1);
  return (small) => { const want = small ? few : fine; if (g.index !== want) g.setIndex(want); };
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
