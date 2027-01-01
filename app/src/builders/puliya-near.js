/**
 * How the place of "The Greedy Dog" (puliya.js) lies in a headset.
 *
 * On a screen the view flies along with the dog. In a headset nobody may be carried about: the set glides less than half a
 * metre from one step to the next. So there the two banks are drawn together: the bridge is shorter, the lane and his home
 * lie nearer to its middle, and the dog is before the child in every step, as large as on the screen. Close before the child
 * the stream stays wide: a small bay, over which the answer cards stand.
 *
 * `moved` says where a spot of the set lies then, `back` the other way round; both do nothing to the ways of the story, which has
 * its own places for a headset (LAID in puliya-acts.js). Registers nothing.
 */
import { clamp01, smooth } from './puliya-stuff.js';

export const NEAR = { on: false };
/** Left and right: from where it is drawn together, up to where, and by how much. */
const LEFT = [-0.35, -1.5, 0.8], RIGHT = [0.6, 1.5, -0.7];
/** How much of it at a depth: all by the bridge, nothing far behind and nothing close before the child. */
const much = (z) => smooth((z + 3.2) / 1.6) * (1 - smooth((z - 0.35) / 0.4));
const side = (x) => (x < 0 ? LEFT : RIGHT);
export function moved(x, z) { const [a, b, d] = side(x); return x + d * much(z) * clamp01((x - a) / (b - a)); }
export function back(x, z) { const [a, b, d] = side(x), k = d * much(z), k2 = (x - a) / (b - a); if (k2 <= 0) return x; const q = a + (x - a) / (1 + k / (b - a)); return Math.abs(q) < Math.abs(b) ? q : x - k; }

/** The corners of a mesh, far and near. `where(x, y, z, i)`: the new x of corner i. */
export class Corners {
  constructor(geometry, where = (x, y, z) => moved(x, z), bent = false) { const at = geometry.getAttribute('position'), n = at.count; Object.assign(this, { geometry, at, bent, far: at.array.slice(), near: at.array.slice() }); for (let i = 0; i < n; i += 1) this.near[i * 3] = where(at.getX(i), at.getY(i), at.getZ(i), i); }
  lay(on) { this.at.array.set(on ? this.near : this.far); this.at.needsUpdate = true; if (this.bent) this.geometry.computeVertexNormals(); }
}
/** The same for many of one kind, each moved as a whole. */
export class Many {
  constructor(mesh, where = moved) { const a = mesh.instanceMatrix.array; this.mesh = mesh; this.far = a.slice(); this.near = a.slice(); for (let i = 0; i < mesh.count; i += 1) this.near[i * 16 + 12] = where(a[i * 16 + 12], a[i * 16 + 14]); }
  lay(on) { this.mesh.instanceMatrix.array.set(on ? this.near : this.far); this.mesh.instanceMatrix.needsUpdate = true; }
}
/** Lists of numbers that others read: `table` is [[list, what stands in it in a headset], …]; without a second one its x is moved. */
export function relay(table, on) { for (const row of table) { const [list, near, z = list.length > 2 ? 2 : 1] = row; const far = (row.far ??= list.slice()); list.splice(0, list.length, ...(on ? near ?? [moved(far[0], far[z]), ...far.slice(1)] : far)); } }
