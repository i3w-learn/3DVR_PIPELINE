/**
 * The low rumble of the start in "Counting back to zero" (sagartat.js), and soft tones when a child touches a thing: made here out of noise and a few
 * notes, always well below the voice. In a pause it is still. Registers nothing.
 */
const NOTES = { lamp: [[0, 660, 0.16], [0.09, 880, 0.22]], lamp2: [[0, 880, 0.12], [0.08, 660, 0.12], [0.16, 990, 0.2]], tap: [[0, 330, 0.12]], soft: [[0, 520, 0.12], [0.10, 700, 0.16]] };
export class Dhwani {
  constructor(el) { this.el = el; this.last = -1; }
  get loud() { return Number(document.querySelector('#voice')?.components?.sound?.data?.volume ?? 1); }
  get ear() { const a = THREE.AudioContext.getContext(); return a.state === 'running' ? { a, to: this.el.sceneEl.audioListener?.getInput?.() ?? a.destination } : null; }
  /** `power`: how strong the engine is; `far`: how far off; `clock`: the second of the lesson: while it stands still it is quiet. */
  engine(power, far, clock) { const runs = clock !== this.last; this.last = clock; const want = runs ? 0.11 * this.loud * power / (1 + 0.22 * far) : 0; if (!this.gain && want < 0.001) return; try { const e = this.ear; if (!e) return; if (!this.gain) { const n = e.a.sampleRate * 3, b = e.a.createBuffer(1, n, e.a.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i += 1) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.06; d[i] = v * 2.2 * Math.min(1, i / 4000, (n - i) / 4000); } const s = this.noise = e.a.createBufferSource(), f = e.a.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 240; this.gain = e.a.createGain(); this.gain.gain.value = 0; s.connect(f); f.connect(this.gain); this.gain.connect(e.to); s.start(); } this.gain.gain.setTargetAtTime(want, e.a.currentTime, 0.12); } catch { /* no sound: the picture is enough */ } }
  play(name) { const list = NOTES[name]; if (!list) return; try { const e = this.ear; if (!e) return; for (const [q, f, long] of list) { const o = e.a.createOscillator(), g = e.a.createGain(), t = e.a.currentTime + 0.01 + q; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.045 * this.loud, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0005, t + long * 1.8); o.connect(g); g.connect(e.to); o.start(t); o.stop(t + long * 2); } } catch { /* the same */ } }
  remove() { try { this.noise?.stop(); this.gain?.disconnect(); } catch { /* it had ended */ } }
}
