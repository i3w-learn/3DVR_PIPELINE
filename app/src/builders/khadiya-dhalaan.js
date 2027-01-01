/**
 * The sloping board of "Things in our classroom" (khadiya.js): on it lie book, paper, pencil and eraser, large, as on the slope of an old school desk. (dhalaan: slope.)
 *
 * The room stays upright and its floor level; only this board leans towards the child. `on` is a space of its own: what is put there by the places of the girl's desk (round SHEET, in metres of
 * the room, as khadiya-natak.js tells them) lies on the slope, BIG times as large, and is seen with the eyes of the one who writes. Registers nothing.
 */
import { SHEET } from './khadiya-nazar.js';
import { Dher, OAK } from './khadiya-saaman.js';

/** The front edge of the table it stands on, how long and wide the board is, how much larger all lies on it. */
export const SLOPE = { at: [0.10, 0.51, -0.96], long: 0.80, wide: 1.36, big: 3.2 };
const WOOD = '#a4703f', DARK = '#6f4526';

export class Dhalaan {
  constructor(here, stuff) {
    const G = this.G = new THREE.Group(), [x, y, z] = SLOPE.at, { long: L, wide: W, big } = SLOPE, t = new Dher().of(OAK); G.name = 'khadiya-dhalaan'; G.visible = false; here.add(G);
    t.box([W + 0.06, 0.036, 0.66], [x, y - 0.040, z - 0.30], DARK, { edge: 0.01, scale: 0.7 }); for (const s of [-1, 1]) { const X = x + s * (W / 2 - 0.05); for (const q of [-0.02, -0.58]) t.box([0.055, y - 0.058, 0.055], [X, (y - 0.058) / 2, z + q], DARK, { edge: 0.008, low: 0.6 }); t.box([0.04, 0.05, 0.52], [X, 0.12, z - 0.30], DARK, { edge: 0.007, low: 0.8 }); } t.box([W - 0.1, 0.10, 0.022], [x, y - 0.10, z - 0.005], '#b27c48', { edge: 0.006, scale: 0.7 }); G.add(this.table = t.mesh(stuff));
    const b = new Dher().of(OAK); b.box([W, 0.030, L], [0, -0.015, -L / 2], WOOD, { edge: 0.011, scale: 0.42 }); b.box([W, 0.044, 0.026], [0, -0.006, 0.012], DARK, { edge: 0.008, scale: 0.7 }); const B = this.board = new THREE.Group(); B.position.set(x, y, z); B.add(b.mesh(stuff)); G.add(B);
    const p = new Dher().of(OAK); for (const s of [-1, 1]) p.box([0.05, 1, 0.05], [s * (W / 2 - 0.14), 0.5, 0], DARK, { edge: 0.008 }); this.props = p.mesh(stuff); G.add(this.props); const on = this.on = new THREE.Group(); on.scale.setScalar(big / 1); const turn = new THREE.Group(); turn.rotation.y = Math.PI; turn.position.set(0, 0, -L * 0.5); B.add(turn); turn.add(on); on.position.set(-SHEET[0], -SHEET[1], -SHEET[2]).multiplyScalar(big); this.lean(0.8);
  }
  /** `slope`: how steep the board stands, in radians; `up`: how much higher the table is; `big`: how much larger all lies on it. */
  lean(slope, up = 0, big = SLOPE.big) { const key = `${slope}|${up}|${big}`; if (this.key === key) return; this.key = key; const [x, y0, z] = SLOPE.at, y = y0 + up, far = SLOPE.long * 0.82, h = far * Math.sin(slope) - 0.03; this.table.scale.y = y / y0; this.board.position.y = y; this.on.scale.setScalar(big); this.on.position.set(-SHEET[0], -SHEET[1], -SHEET[2]).multiplyScalar(big); this.board.rotation.x = slope; this.props.position.set(x, y - 0.03, z - far * Math.cos(slope)); this.props.scale.y = h; }
  show(on) { this.G.visible = on; }
  remove() { this.G.traverse((m) => m.geometry?.dispose()); this.G.removeFromParent(); }
}
