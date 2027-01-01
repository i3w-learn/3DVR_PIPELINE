/**
 * Free play at the end of "Naming words" (dhalaan.js): three pictures have slipped out of the album and hang in the air; the child puts them back, first touching a
 * picture, then the page where it belongs. A page that does not fit only sways, and the picture waits. Nobody has to: after a while each flies home by itself.
 * What is written comes from tools/build/namingwords.js (`loose` of the last step). (khula: open, free.) Registers nothing.
 *
 * What is remembered is who was touched and at which second of the step; a pause holds it, and going back forgets it.
 */
import { photo, plate } from './dhalaan-album.js';
import { clamp01, during, mix, smooth } from './dhalaan-stuff.js';

/** Where the three hang [x, y, z], on a screen and in a headset, and how large. */
const ROW = { flat: { at: [[-0.42, 1.98, -1.7], [0.10, 2.01, -1.7], [0.62, 1.98, -1.7]], big: 2.15 }, worn: { at: [[0.16, 1.86, -1.75], [0.62, 1.92, -1.75], [1.08, 1.86, -1.75]], big: 1.85 } };
const OUT = 1.0, HOME = 1.0;

export class Khula {
  constructor(play) {
    this.play = play; const S = this.step = play.plan.steps.at(-1).loose, root = play.root; this.all = S.which.map((i, n) => { const m = plate(i, photo(play.album.pics, { depthTest: false })); m.material.userData.held.value = 0; m.renderOrder = 10; m.visible = false; root.add(m); return { i, n, m, at: [0, 0, 0] }; }); this.last = 0; this.reset();
  }
  /** What a ray meets: needs the touch, which is made after this. */
  wire(touch) { this.touch = touch; for (const p of this.all) touch.add(`loose${p.n}`, 0.24, (out) => { if (!this.open(p)) return false; out.set(...p.at); this.play.root.localToWorld(out); return true; }); this.seen = {}; }
  reset() { this.held = -1; this.said = null; for (const p of this.all) { p.home = Infinity; p.no = -9; p.up = -9; p.turns = -9; } this.rang = false; }
  open(p) { return this.on && this.now > this.step.from + OUT + 0.1 && this.now < p.home; }
  /** Was `name` touched since the last look? */
  news(name) { const th = this.touch?.things.get(name), at = th?.list.at(-1)?.at ?? -1, was = this.seen[name] ?? -1; this.seen[name] = at; return at > was + 1e-6; }
  show(i, t, lang, worn, sec) {
    const S = this.step, on = this.on = i === this.play.plan.steps.length - 1 && t >= S.from && !this.play.peek, G = this.play.game; void sec; if (!on || t < this.last - 0.3) this.reset(); this.last = this.now = t; G.extra = null; if (!on) { for (const p of this.all) p.m.visible = false; if (this.touch) for (const n of ['loose0', 'loose1', 'loose2', 'page0', 'page1', 'page2', 'page3']) this.news(n); return; }
    const W = S.says[lang] ?? S.says.en, how = ROW[worn ? 'worn' : 'flat'], album = this.play.album, size = album.group.scale.x;
    for (const p of this.all) if (this.news(`loose${p.n}`) && this.open(p)) { if (this.held === p.n) p.turns = t; else { this.held = p.n; p.up = t; } }
    for (let q = 0; q < 4; q += 1) if (this.news(`page${q}`) && this.held >= 0) { const p = this.all[this.held]; if (t < p.home) { if (p.i >> 1 === q) { p.home = t; this.held = -1; this.said = null; } else { p.no = t; this.said = { text: W.wrong, from: t, to: t + 2.2 }; } } }
    this.all.forEach((p, n) => { if (p.home === Infinity && t >= S.by[n]) { p.home = S.by[n]; if (this.held === n) this.held = -1; } });
    for (const p of this.all) {
      const from = album.home(p.i), out = smooth((t - S.from - 0.12 * p.n) / OUT), back = smooth((t - p.home) / HOME), to = how.at[p.n], k = out * (1 - back), up = this.held === p.n ? smooth((t - p.up) / 0.2) : 0, no = t - p.no, sway = no < 1.1 ? 0.30 * Math.sin(no * 13) * Math.exp(-no * 2.6) : 0, turn = t - p.turns, warm = this.touch?.warm(`loose${p.n}`) ?? 0; p.m.visible = t < p.home + HOME; if (!p.m.visible) continue;
      p.at = to.map((v, q) => mix(from[q], v, k) + (q === 1 ? 0.28 * Math.sin(Math.PI * k) * (k < 1 ? 1 : 0) + (0.012 * Math.sin(t * 1.5 + p.n * 2) - 0.01 * up) * k : 0)); p.m.position.set(p.at[0] + 0.05 * sway, p.at[1], p.at[2] + 0.04 * up * k); p.m.scale.setScalar(mix(size, how.big * (1 + 0.10 * up + 0.05 * warm + 0.02 * up * Math.sin(t * 5)), k)); p.m.rotation.set(0, turn > 0 && turn < 0.9 ? Math.PI * 2 * smooth(turn / 0.9) : 0, sway + 0.03 * Math.sin(t * 1.1 + p.n) * k);
    }
    const done = Math.max(...this.all.map((p) => p.home)) + HOME; if (t > done) { G.extra = { text: W.done, from: done, to: done + 3.2 }; } else if (this.said && t < this.said.to) G.extra = this.said; else G.extra = { text: this.held >= 0 ? W.page : W.ask, from: this.held >= 0 ? this.all[this.held].up : S.from + 0.3, to: Infinity };
    this.glad = t > done ? during(t, done, done + 3.6, 0.3, 0.6) : 0; this.place = [how.at[1][0], how.at[1][1] + 0.115 * how.big + 0.125, how.at[1][2]];
  }
  /** What it does to the album: which pictures are missing, which page is glad. */
  pages(i, t, full, hop, lit) { if (!this.on) return; for (const p of this.all) { full[p.i] = t < p.home + HOME - 0.04 ? 0 : 1; const q = t - p.home - HOME; hop[p.i] = Math.max(hop[p.i], 0.8 * Math.sin(Math.PI * clamp01(q / 0.6))); lit[p.i >> 1] = Math.max(lit[p.i >> 1], during(t, p.home, p.home + HOME + 1.0, 0.25, 0.5)); } }
  /** Sparkles where a picture has come home. */
  fires(G) { if (!this.on) return; for (const p of this.all) { const q = this.now - p.home - HOME; if (q > 0 && q < 2.1) { const [x, y, z] = this.play.album.home(p.i), A = new THREE.Vector3(x, y, z + 0.05); G.burst(q, A, 26, 0.26); if (q < 0.4 && p.rang !== p.home) { p.rang = p.home; G.chime(A, false); } } } }
  remove() { for (const p of this.all) { p.m.geometry.dispose(); p.m.material.dispose(); } }
}
