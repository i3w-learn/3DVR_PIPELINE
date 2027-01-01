/**
 * FROM WHERE THE CHILD SEES each step of "Counting back to zero" (sagartat.js). The eye never moves: the place comes to it. On a flat screen it glides,
 * softly and less than half a metre; to the mango tree and back it changes in a dark blink (`view-fade`) between two steps. In a headset nothing slides:
 * the place stands still and changes only in such a blink. Registers nothing.
 */
import { EYE, SIZE, mix, smooth } from './sagartat-stuff.js';

export const GROVE = [-6.6, -2.2]; const far = (i) => i >= 8 && i <= 10;
/** For each step: where in the place the eye is: across, up, ahead. */
const FLAT = [[0.06, 0.93, 0.02], [0.06, 0.93, 0], [0, 0.93, 0], [0, 0.93, 0], [0, 0.93, 0], [0.03, 0.93, -0.04], [0.06, 0.93, -0.02], [0.10, 0.93, -0.04], [GROVE[0] + 0.04, 0.88, GROVE[1] + 1.28], [GROVE[0] + 0.04, 0.88, GROVE[1] + 1.26], [GROVE[0] + 0.42, 1.00, GROVE[1] + 0.86], [-0.06, 0.93, 0]].map(([x, y, z]) => [-x * SIZE, EYE[1] - y * SIZE, -z * SIZE]);
/** The same in a headset: [across, ahead]; the ground stays under the feet. */
const NEAR = [0.12, 0.30], LENS = FLAT.map((_, i) => (far(i) ? [GROVE[0], GROVE[1] + 1.38] : i === 0 ? [0.35, 0.02] : NEAR)).map(([x, z]) => [-x * SIZE, -z * SIZE]);
const GLIDE = 2.0, DARK = 225;
export class Nazar {
  constructor() { this.rest = null; this.held = null; }
  /** In a blink: `go` is done while it is dark. */
  blink(go) { const fade = document.querySelector('[view-fade]')?.components?.['view-fade']; if (!fade) { go(); return; } const own = this.was ??= fade.data.duration, back = () => { fade.data.duration = own; }; fade.data.duration = DARK; fade.to(1).then(() => { if (this.gone) return null; go(); return fade.to(0); }).then(back, back); }
  at(i, t, lens, dark) {
    if (this.held) return this.held; const place = far(i) ? 1 : 0; if (this.place === undefined || dark || this.lens !== lens || (this.place !== place && this.next === undefined && t > 0.6)) { /* a jump into the middle of a step: nothing dark lies over a word */ this.place = place; this.shown = i; this.lens = lens; this.next = undefined; } else if (this.place !== place && this.next === undefined) { this.next = place; this.blink(() => { this.place = this.next; this.next = undefined; }); }
    /* until it is dark the old place is still seen, with its own last view */ this.here = this.place === place; const n = this.here ? i : this.last ?? i; if (this.here) this.last = i; if (lens) { const [x, z] = LENS[n]; return [x, 0, z]; } const was = n && far(n) === far(n - 1) ? FLAT[n - 1] : FLAT[n], k = this.here ? smooth(t / GLIDE) : 1; return FLAT[n].map((v, c) => mix(was[c], v, k));
  }
  remove() { this.gone = true; }
}
