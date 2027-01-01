/**
 * Light versions of the toys (pitara.js), so that a headset can draw all of them at once. One net holds three lists of triangles on the same corners: NEAR, all
 * of it, for the toy that is played with; FAR, where corners that lie close together, look the same way and have the same colour are one; and SHADE, coarser
 * still, which is drawn only into the shadow. No corner is moved, so whatever bends or colours the corners goes on as before.
 */
import { clustered } from './bhedbaada-light.js';
import { PRINT } from './pitara-maal.js';

/** Fewer triangles that still look the same: `cell` metres wide boxes. */
function alike(g, list, cell) {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), more = [['color', 3, 3], ['trait', 4, 2], ['shade', 1, 1.2]].map(([name, size, much]) => [g.getAttribute(name), size, much]).filter(([a]) => a), kind = g.getAttribute('trait'), lie = g.getAttribute('grain'), seen = new Map(), to = new Map(), had = new Set(), out = [];
  for (const i of list) { if (to.has(i)) continue; const k = [p.getX(i) / cell, p.getY(i) / cell, p.getZ(i) / cell, n.getX(i) * 0.95, n.getY(i) * 0.95, n.getZ(i) * 0.95]; for (const [a, size, much] of more) for (let c = 0; c < size; c += 1) k.push(a.getComponent(i, c) * much); /* a picture must not be drawn together where its two ends meet */ if (lie && kind?.getW(i) === PRINT) k.push(lie.getX(i) * 5, lie.getY(i) * 5); const key = k.map(Math.round).join(); if (!seen.has(key)) seen.set(key, i); to.set(i, seen.get(key)); }
  for (let t = 0; t < list.length; t += 3) { const a = to.get(list[t]), b = to.get(list[t + 1]), c = to.get(list[t + 2]); if (a === b || b === c || c === a) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (had.has(k)) continue; had.add(k); out.push(a, b, c); } return out;
}
/** Give a net its three lists. `far` and `shade`: how large the boxes are, in its own measure; 0: no such list. */
export function threefold(mesh, far, shade) {
  const g = mesh.geometry, p = g.getAttribute('position'), all = g.index ? Array.from(g.index.array) : Array.from({ length: p.count }, (_, i) => i), few = far ? alike(g, all, far) : all, dim = shade && mesh.userData.castShadow ? clustered(p, all, () => [shade, shade, shade]) : null, own = mesh.userData;
  own.near = [0, all.length]; own.far = far ? [all.length, few.length] : own.near; const from = all.length + (far ? few.length : 0); own.range = own.near; g.setIndex([...all, ...(far ? few : []), ...(dim ?? [])]); g.setDrawRange(...own.range);
  if (dim) { mesh.onBeforeShadow = () => g.setDrawRange(from, dim.length); mesh.onAfterShadow = () => g.setDrawRange(...own.range); } return mesh;
}
export const allThreefold = (group, far, shade) => { group.traverse((o) => { if (o.isMesh && !o.userData.near) threefold(o, far, shade); }); return group; };
/** Which list is drawn. */
export const level = (group, far) => { if (!group || group.userData.isFar === far) return; group.userData.isFar = far; group.traverse((o) => { const own = o.userData; if (!own.near) return; own.range = far ? own.far : own.near; o.geometry.setDrawRange(...own.range); }); };
/** For what always stands far off: only the light list is kept. */
export function lightened(mesh, cell) { const g = mesh.geometry; g.setIndex(alike(g, Array.from(g.index.array), cell)); return mesh; }
/** A coarser shadow for a body on bones that has its own lists (mamta-body.js): one more list behind them. */
export function dimmer(mesh, cell, from, count) { const g = mesh.geometry, all = Array.from(g.index.array), dim = clustered(g.getAttribute('position'), all.slice(from, from + count), () => [cell, cell, cell]), at = all.length; for (const i of dim) all.push(i); const { start, count: n } = g.drawRange; g.setIndex(all); g.setDrawRange(start, n); mesh.onBeforeShadow = () => g.setDrawRange(at, dim.length); }
