/**
 * The small sounds of the workshop in "Number names 1 to 20" (chhapai.js): wood on wood when a letter lands, a brass bell, the soft thud of the press, a chime. Made here out of a few
 * notes, always well below the voice, and only once the page may sound at all. Registers nothing.
 */
const NOTES = {
  tok: [[0, 410, 0.05, 0.5], [0, 890, 0.03, 0.25]], thud: [[0, 92, 0.16, 1], [0.01, 140, 0.1, 0.5]], chime: [[0, 523, 0.5, 0.7], [0.1, 659, 0.5, 0.7], [0.2, 784, 0.5, 0.7], [0.3, 1047, 0.8, 0.8]], soft: [[0, 392, 0.14, 0.5]],
  meow: [[0, 620, 0.1, 0.35], [0.08, 780, 0.16, 0.4], [0.22, 560, 0.18, 0.3]],
};
export class Dhwani {
  constructor(el) { this.el = el; }
  get loud() { return Number(document.querySelector('#voice')?.components?.sound?.data?.volume ?? 1); }
  /** `name` of NOTES, or `bell` with its number: each bell a little higher than the one before. */
  play(name, n = 0) {
    const list = name === 'bell' ? [[0, 880 * 2 ** (n / 12), 0.9, 0.55], [0, 2430 * 2 ** (n / 12), 0.5, 0.18]] : NOTES[name]; if (!list) return;
    try { const a = THREE.AudioContext.getContext(); if (a.state !== 'running') return; const to = this.el.sceneEl.audioListener?.getInput?.() ?? a.destination; for (const [q, f, long, loud] of list) { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + 0.005 + q; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 * loud * this.loud, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0004, t + long * 1.6); o.connect(g); g.connect(to); o.start(t); o.stop(t + long * 1.8); } } catch { /* no sound: the picture is enough */ }
  }
}
