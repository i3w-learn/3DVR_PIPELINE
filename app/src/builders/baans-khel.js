/**
 * The child builds a number in "Tens and ones" (baans.js): after 13, 25 and 47 a new number stands on the wall (14, 23, 32) and the tray is empty. A touch on the left basket sends a
 * bundle into the TENS, one on the right basket a stick into the ONES; the boards always show how many lie there. One too many: the boy smiles and gives it back. When both are
 * right everybody claps and a lantern on the shelf is lit. Nobody has to play: after a while the boy lays the next piece himself, and the number is always done before the step ends.
 *
 * ONE thing is remembered: what was chosen in this step, and at which second. It is forgotten when the step changes or begins again; all the rest is a sum of the second and those
 * choices, so a pause holds the game and a step gone back to starts again. Each device plays for itself. (khel: a game.) Registers nothing.
 */
import { clamp01, some } from './baans-stuff.js';
import { glowStar, sprites } from './finish-kit.js';

/** Seconds: until pieces can be chosen; how long one flies, when the boy brings it; how long one too many lies, and goes back; how long he waits; from one of his own to the next. */
const OPEN = 1.3, FLY = 0.55, BRING = 1.1, LIES = 0.8, HOME = 0.7, WAIT = 5, NEXT = 1.3;
/** So long before the end all is built, at the latest; in the last moments the loose sticks go back to their basket. */
const JOY = 4.0; export const TIDY = 0.85, CLEAR = 0.85, KINDS = ['tens', 'ones'];
const FIRE = ['#ffb03a', '#ffd76a', '#ff9a5a', '#ffe9a8'];

export class Khel {
  constructor({ el, root }) { this.el = el; this.number = 0; this.last = 0; this.picks = []; this.cards = []; this.sounds = []; this.fire = sprites(110, glowStar(), { glow: 0.3, order: 12 }); root.add(this.fire.mesh); this.playing = false; }
  /** Look at the clock, before anybody is moved. */
  see(number, step, t) {
    if (number !== this.number || t < this.last - 0.4) { this.picks = []; this.rang = false; this.hush(); } const g = step.game ?? null; Object.assign(this, { number, step, last: t, playing: Boolean(g), long: step.length }); if (!g) return; this.yours = g.yours; this.build = g.build; this.need = { tens: Math.floor(g.build / 10), ones: g.build % 10 };
    for (let k = 0; k < 20; k += 1) { const left = this.left('tens') + this.left('ones'); if (!left) break; const was = this.picks.at(-1), own = was?.alone, stop = this.long - JOY - BRING - (left - 1) * NEXT, at = Math.min(Math.max(stop, was ? was.at + 0.3 : 0), was ? was.at + (own ? NEXT : was.back ? WAIT + 1 : WAIT) : g.yours + OPEN + WAIT); if (t < at) break; this.picks.push({ what: this.left('tens') ? 'tens' : 'ones', at, alone: true, back: false }); }
  }
  /** How many of a kind are still to be chosen. */
  left(what) { return !this.playing ? 0 : this.need[what] - this.picks.filter((p) => p.what === what && !p.back).length; }
  open(what) { const t = this.last; if (!this.playing || t < this.yours + OPEN || this.won < Infinity || t > this.long - JOY - 0.3) return false; const was = this.picks.filter((p) => p.what === what).at(-1); return !was || t > was.at + (was.back ? FLY + LIES + HOME : was.alone ? 0.5 : 0.16); }
  choose(what) { if (!this.open(what)) return false; this.picks.push({ what, at: this.last, alone: false, back: this.left(what) <= 0 }); return true; }
  /** Every piece of a kind that was chosen: its place in the row, when it sets out, lies, and (one too many) leaves and is back in the basket. */
  pieces(what) { let n = 0; return this.picks.filter((p) => p.what === what).map((p) => { const land = p.at + (p.alone ? BRING : FLY), q = { ...p, i: n, land, leave: p.back ? land + LIES : Infinity, home: p.back ? land + LIES + HOME : Infinity }; if (!p.back) n += 1; return q; }); }
  count(what, t) { return this.pieces(what).filter((p) => t >= p.land && t < p.leave).length; }
  /** The second at which the number is there. */
  get won() { if (!this.playing || this.left('tens') > 0 || this.left('ones') > 0) return Infinity; return Math.max(...KINDS.flatMap((k) => this.pieces(k).filter((p) => !p.back).map((p) => p.land))); }
  get right() { return this.won; }
  /** The last piece that was one too many and has begun to lie there. */
  over(t) { return KINDS.flatMap((k) => this.pieces(k)).filter((p) => p.back && t >= p.land - 0.05 && t < p.home + 0.4).at(-1) ?? null; }

  show(t, figure, lamp, more = null) {
    this.fire.begin(); const W = this.playing ? this.won : Infinity; if (t > W) { const mine = this.picks.some((p) => !p.alone); /* only at the lantern: beside the figures sparks would read as specks */ this.burst(t - W - 0.95, lamp, mine ? 34 : 20, 0.24); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(figure, mine); } } more?.(); this.fire.end();
  }
  /** Sparkles that fly out from one place, drift up a little, and go out. */
  burst(t, [x, y, z], many, size, hues = FIRE) { if (t <= 0 || t > 2.1) return; for (let i = 0; i < many; i += 1) { const k = t / (1.25 + 0.75 * some(i, 1)); if (k >= 1) continue; const v = 1 - (2 * (i + 0.5)) / many, a = i * 2.399963, q = Math.sqrt(1 - v * v), far = (0.55 + 0.8 * some(i, 2)) * size * (1 - (1 - k) ** 3), s = (0.1 + 0.1 * some(i, 3)) * size * Math.min(1, k * 9) * (1 - 0.45 * k); this.fire.add(x + Math.cos(a) * q * far * 1.25, y + v * far + 0.2 * k * k, z + Math.sin(a) * q * far * 0.4, s, s, hues[i % hues.length], (1 - k) ** 1.1 * (0.75 + 0.25 * Math.sin(t * 17 + i * 2)), t * (some(i, 4) - 0.5) * 3); } }
  /** Five soft bells going up, made here. */
  chime([x, y, z], big) {
    try { const sound = THREE.AudioContext.getContext(); if (sound.state !== 'running') return; const out = sound.createGain(), pan = sound.createPanner(), ear = this.el.sceneEl.audioListener, volume = Number(document.querySelector('#voice')?.components?.sound?.data?.volume ?? 1); out.gain.value = 0.16 * volume * (big ? 1 : 0.7); pan.panningModel = 'HRTF'; pan.refDistance = 2; pan.positionX.value = x; pan.positionY.value = y; pan.positionZ.value = z; out.connect(pan); pan.connect(ear?.getInput?.() ?? sound.destination);
      [523.25, 659.25, 783.99, 1046.5, 1318.5].slice(0, big ? 5 : 4).forEach((note, i) => [[1, 1], [2.76, 0.22]].forEach(([over, loud]) => { const bell = sound.createOscillator(), g = sound.createGain(), from = sound.currentTime + 0.02 + i * 0.1; bell.frequency.value = note * over; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(loud, from + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, from + 1.1); bell.connect(g); g.connect(out); bell.start(from); bell.stop(from + 1.15); this.sounds.push(bell); })); this.pan = pan;
    } catch { /* A device that cannot make the sound still has the light. */ }
  }
  hush() { for (const s of this.sounds) try { s.stop(); } catch { /* it had ended */ } this.sounds = []; this.pan?.disconnect(); this.pan = null; }
  remove() { this.hush(); this.fire.mesh.removeFromParent(); this.fire.dispose(); }
}
void clamp01;
