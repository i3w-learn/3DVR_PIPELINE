/**
 * The small sounds of "My toys" (pitara.js) when a child touches a thing: made here out of a few soft tones, from where the thing stands, and always quieter
 * than the voice. None of them sounds by itself. Registers nothing.
 */
/** Each sound: notes of [second it begins, pitch, pitch at its end, how long, how loud, kind of tone]. `hiss`: [begins, how long, how loud, pitch of the hiss]. */
const SOUNDS = {
  ball: { notes: [[0.40, 210, 92, 0.13, 0.9, 'sine'], [0.74, 200, 88, 0.11, 0.55, 'sine'], [0.98, 190, 86, 0.09, 0.3, 'sine']] }, ball2: { notes: [[0.02, 150, 330, 0.18, 0.4, 'sine'], [0.72, 210, 90, 0.15, 1, 'sine'], [1.12, 200, 88, 0.11, 0.5, 'sine']] },
  top: { notes: [[0.05, 150, 292, 0.7, 0.16, 'triangle'], [0.75, 292, 270, 1.3, 0.14, 'triangle']] }, train: { notes: [[0.02, 440, 446, 0.20, 0.30, 'triangle'], [0.02, 554, 560, 0.20, 0.22, 'triangle'], [0.32, 440, 436, 0.36, 0.30, 'triangle'], [0.32, 554, 548, 0.36, 0.22, 'triangle']] },
  car: { notes: [[0.02, 392, 392, 0.10, 0.26, 'triangle'], [0.02, 494, 494, 0.10, 0.20, 'triangle'], [0.20, 392, 392, 0.14, 0.26, 'triangle'], [0.20, 494, 494, 0.14, 0.20, 'triangle']] }, car2: { notes: Array.from({ length: 12 }, (_, i) => [0.02 + i * 0.055, 1250 - i * 34, 900, 0.022, 0.20, 'sine']) },
  block: { notes: [[0.27, 880, 620, 0.055, 0.7, 'sine'], [0.34, 780, 560, 0.05, 0.6, 'sine'], [0.42, 930, 660, 0.05, 0.5, 'sine'], [0.50, 1010, 720, 0.045, 0.4, 'sine']] }, block2: { notes: [[0.72, 1010, 640, 0.06, 0.8, 'sine'], [0.82, 900, 610, 0.04, 0.3, 'sine']] },
  teddy: { notes: [[0.04, 520, 760, 0.10, 0.22, 'sine'], [0.15, 760, 600, 0.12, 0.20, 'sine']] }, doll: { notes: [[0.02, 1047, 1046, 0.5, 0.26, 'sine'], [0.18, 1319, 1318, 0.5, 0.24, 'sine'], [0.34, 1568, 1567, 0.7, 0.24, 'sine']] },
  drum: { notes: [[0.0, 138, 74, 0.34, 1, 'sine'], [0.0, 260, 120, 0.09, 0.4, 'triangle']] }, drum2: { notes: [0, 0.20, 0.40].flatMap((q) => [[q, 138, 74, 0.26, 1, 'sine'], [q, 260, 120, 0.08, 0.4, 'triangle']]) },
  balloon: { notes: [[0.0, 250, 196, 0.10, 0.5, 'sine']] }, kite: { hiss: [[0.02, 0.09, 0.30, 900], [0.14, 0.09, 0.26, 1000], [0.26, 0.09, 0.24, 850], [0.38, 0.10, 0.20, 950], [0.52, 0.12, 0.14, 800]] }, lid: { notes: [[0.10, 260, 170, 0.07, 0.8, 'sine'], [0.26, 250, 165, 0.06, 0.45, 'sine']] }, lamp: { notes: [[0.0, 1900, 1200, 0.02, 0.4, 'sine']] }, birds: { notes: [[0.02, 1760, 1758, 0.6, 0.13, 'sine'], [0.20, 2093, 2090, 0.7, 0.12, 'sine'], [0.44, 1976, 1974, 0.7, 0.10, 'sine']] },
};
export class Dhwani {
  constructor(el) { this.el = el; this.now = new Set(); }
  volume() { return Number(document.querySelector('#voice')?.components?.sound?.data?.volume ?? 1); }
  /** Play one, from the place `at` in the world. */
  play(name, at) {
    const s = SOUNDS[name]; if (!s) return; try {
      const a = THREE.AudioContext.getContext(); if (a.state !== 'running') return; const out = a.createGain(), pan = a.createPanner(), ear = this.el.sceneEl.audioListener, t0 = a.currentTime + 0.01; let ends = 0; out.gain.value = 0.17 * this.volume(); pan.panningModel = 'HRTF'; pan.refDistance = 2.4; pan.positionX.value = at.x; pan.positionY.value = at.y; pan.positionZ.value = at.z; out.connect(pan); pan.connect(ear?.getInput?.() ?? a.destination);
      const shape = (g, from, long, loud) => { g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(loud, from + Math.min(0.012, long * 0.3)); g.gain.exponentialRampToValueAtTime(0.0008, from + long * 1.6); g.connect(out); ends = Math.max(ends, from + long * 1.6 - t0); };
      for (const [q, f0, f1, long, loud, kind] of s.notes ?? []) { const o = a.createOscillator(), g = a.createGain(), from = t0 + q; o.type = kind; o.frequency.setValueAtTime(f0, from); o.frequency.exponentialRampToValueAtTime(f1, from + long); shape(g, from, long, loud); o.connect(g); o.start(from); o.stop(from + long * 1.7); }
      for (const [q, long, loud, pitch] of s.hiss ?? []) { const N = Math.ceil(a.sampleRate * long * 1.7), b = a.createBuffer(1, N, a.sampleRate), d = b.getChannelData(0), o = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), from = t0 + q; for (let i = 0; i < N; i += 1) d[i] = Math.random() * 2 - 1; o.buffer = b; f.type = 'bandpass'; f.frequency.value = pitch; f.Q.value = 0.8; shape(g, from, long, loud); o.connect(f); f.connect(g); o.start(from); }
      const one = { out, pan }; this.now.add(one); one.wait = setTimeout(() => this.end(one), (ends + 0.3) * 1000);
    } catch { /* A device that cannot make the sound still shows what the thing does. */ }
  }
  end(one) { clearTimeout(one.wait); one.out.disconnect(); one.pan.disconnect(); this.now.delete(one); }
  remove() { for (const one of [...this.now]) this.end(one); }
}
