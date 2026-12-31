/**
 * FROM WHERE THE CHILD SEES each step of "Sunny day and rainy day" (barkha.js). The eye never moves: the whole place comes to it.
 *
 * On a flat screen the place glides, slowly and softly, as a step begins, until the eye is where the step wants it: low over the water when
 * the boat sails, level with the frog on the wall.
 *
 * In a headset the ground stays where the feet are and nothing ever slides: the place stands still, and changes once, in a dark blink of
 * less than half a second (`view-fade`, the app's own), between two steps. Registers nothing.
 */
import { EYE, SIZE, mix, smooth } from './barkha-stuff.js';

/** For each step: moments [second or word, and where in the place the eye is then: across, up, ahead]; it glides there GLIDE seconds long. */
const FLAT = [
  [[0, 0.12, 0.50, -0.90]],
  [[0, -0.02, 0.78, -0.42]],
  [[0, -0.12, 0.66, -1.31]],
  [[0, -1.08, 0.85, -0.97]],
  [[0, -0.76, 0.80, -0.04]],
  [[0, 1.55, 0.38, -1.84]],
  [[0, 1.46, 0.72, -1.36]],
  [[0, 1.52, 0.62, -1.64]],
  [[0, 1.42, 0.42, -1.36], [5.5, 1.38, 0.40, -1.16]],
  [[0, 0.51, 0.565, -1.585]],
  [[0, 1.20, 0.60, -1.30]],
  [[0, 1.54, 0.50, -1.20]],
].map((keys) => keys.map(([s, x, y, z]) => [s, -x * SIZE, EYE[1] - y * SIZE, -z * SIZE]));
/** The same in a headset: [right, nearer]. Nothing comes nearer than a metre. */
const DRY = [0.35, 0.80], LINE_ = [1.50, 0.80], WET = [-1.25, 1.80], LENS = [DRY, DRY, DRY, LINE_, LINE_, WET, WET, WET, [-1.42, 1.25], [-0.30, 1.50], [-1.20, 1.55], [-1.20, 1.55]];
/** On a flat screen, when a card was right: so far back, so that one sees the small boat come on the water behind the line of the words. In the numbers of the set. */
const BACK = { 6: 0.50, 9: 0.45, 10: 0.45 };
const GLIDE = 1.9, DARK = 225;

export class Nazar {
  constructor(when) { this.when = when; this.rest = null; this.soft = false; this.held = null; }
  /** Where the place stands on a flat screen in second `t` of step `i`. */
  flat(i, t, won) {
    /* it sets out from where it was when the last step ended, also when that one was left early */ if (this.was_ && this.was_.i !== i) { this.start = this.was_.i === i - 1 ? { i, p: this.was_.p } : null; } const keys = FLAT[i]; let now = i ? (this.start?.i === i ? this.start.p : FLAT[i - 1].at(-1).slice(1)) : keys[0].slice(1); if (i) for (const key of keys) { const k = smooth((t - key[0]) / (i === 9 ? 1.25 : GLIDE)); now = now.map((v, c) => mix(v, key[c + 1], k)); }
    const p = [...now]; if (BACK[i]) p[2] -= BACK[i] * SIZE * smooth((t - won(i) - 0.3) / 1.6); this.was_ = { i, p }; return [...p];
  }
  /** Where it stands in a headset. `dark`: it is dark already (the prints are being made). */
  lens(i, dark, t = 0) {
    /* in the fifth step both have run off to the puddle before the cards come: there the place changes, and not at the first word of the next step */ const to = i === 4 && t > 8.7 ? WET : LENS[i], same = (a) => a && a[0] === to[0] && a[1] === to[1]; if (!this.rest || !this.soft || dark) { this.rest = to; this.soft = true; this.next = null; } else if (!same(this.rest) && !same(this.next)) {
      const fade = document.querySelector('[view-fade]')?.components?.['view-fade']; if (!fade) this.rest = to; else { this.next = to; const own = this.was ??= fade.data.duration, back = () => { fade.data.duration = own; }; fade.data.duration = DARK; fade.to(1).then(() => { if (this.gone) return null; this.rest = this.next ?? this.rest; this.next = null; return fade.to(0); }).then(back, back); }
    }
    return [this.rest[0], 0, this.rest[1]];
  }
  at(i, t, lens, dark, won = () => Infinity) { if (this.held) return this.held; if (lens) return this.lens(i, dark, t); this.soft = false; return this.flat(i, t, won); }
  remove() { this.gone = true; }
}
