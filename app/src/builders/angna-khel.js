/**
 * The game of "चंदा मामा दूर के": "Light the stars".
 *
 * After six of the lines one of the children asks one small thing, and three round cards
 * rise in one straight row, each with a picture and a word, so a child who cannot read can
 * play. The right one sends a spark into the neem, and there one more star shines among
 * the leaves: six questions, six stars. All six twinkle over the good night. What answers a
 * touch besides, in every step, is in angna-touch.js.
 *
 * It is the game of the fort lamps (kila-khel.js) in another place: how a card is chosen,
 * what is remembered, the bubble, the spark and the bells come from there. Nobody has to
 * play: the right card lights by itself. The pictures are photographs of the lesson's own
 * things and of real models (textures/angna_cards.jpg, taken by tools/build/angna-cards.js).
 * Every sentence comes from GAME in tools/build/kavitachanda.js.
 */
import { Khel } from './jadukhel.js';
import { KilaKhel } from './kila-khel.js';
import { STARS } from './angna-cups.js';
import { goes, whole } from './angna-plot.js';
import { after, during } from './angna-stuff.js';

/** The row on a screen: high on the right, before the crown of the neem, where nobody ever is. In a headset: low and near, just under the hands of who sits, and tipped to the eyes. */
const ROW = { side: 0.985, x: 0.43, y: 2.115, z: -1.42 }, NEAR = { side: 0.02, x: 0.355, y: 0.69, z: -0.86, size: 0.92, lean: -0.46 }, FLY = 0.4, FLIGHT = 1.2;
const A = new THREE.Vector3(), B = new THREE.Vector3();

export class AngnaKhel extends Khel {
  constructor({ el, root }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false;
    const map = this.map = new THREE.TextureLoader().load('assets/textures/angna_cards.jpg'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; this.faceOn = new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false });
  }
  see(number, step, t, lang) { this.nth = step.nth ?? -1; super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); this.dances = step.act === 'all'; this.nights = step.act === 'night'; }
  /** How far star `i` shines: those of the questions before do; this step's when the spark has come. `asked`: how many questions there were before this step. */
  burns(i, asked, t, won) { return i < asked ? 1 : i > asked || this.nth < 0 ? 0 : after(t, won + FLY + FLIGHT - 0.06, 0.5); }
  at(i) { if (this.near) return [NEAR.side + (i - 1) * NEAR.x, NEAR.y, NEAR.z + 0.05 * Math.abs(i - 1)]; return [ROW.side + (i - 1) * ROW.x, ROW.y, ROW.z]; }
  get front() { return this.near; }
  size() { return this.near ? NEAR.size : 1.04; }

  show(t, dt, { from, at, off, aside = 0, touched = null }) {
    this.near = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; if (this.playing && !this.cards.length) this.build(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, from, from, at);
    const star = (i) => B.set(STARS[i][0] + aside, STARS[i][1], STARS[i][2] + off + 0.1);
    if (t > W) {
      const big = !this.won?.alone, [cx, cy, cz] = this.at(this.step.game.right); A.set(cx, cy + 0.05, cz + 0.08); this.burst(t - W - 0.05, A, big ? 60 : 44, 0.5); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); }
      if (this.nth >= 0) { const k = (t - W - FLY) / FLIGHT; star(this.nth); this.spark(k, A, B); if (k > 0.95) this.burst(t - W - FLY - FLIGHT, B, 40, 1.2); }
    }
    // A star of the good night that is touched rings softly, as those rang that were won.
    if (touched && this.nights && touched.s < 0.3 && this.rung !== `${touched.star} ${touched.n}`) { this.rung = `${touched.star} ${touched.n}`; this.chime(star(touched.star), false); }
  }
  /** As at the fort; only in a headset each card looks at the eyes of who sits there. */
  card(card, t, dt) {
    KilaKhel.prototype.card.call(this, card, t, dt); if (!this.near) return; const { group, hit } = card, p = group.position, turn = Math.atan2(-p.x, 0.22 - p.z); group.rotation.order = 'YXZ'; group.rotation.set(NEAR.lean, turn, group.rotation.z); if (hit.object3D) { hit.object3D.rotation.set(NEAR.lean, turn, 0); hit.object3D.scale.setScalar(NEAR.size); }
  }
  /** How far the row of cards is up: behind it the stars of the neem keep back. */
  up(t) { return this.playing && !this.near ? during(t, this.yours + 0.5, this.right + 0.9, 0.4) : 0; }
  line(t) {
    const E = this.yours, game = this.game; if (!game) return null; if (this.dances) { const { ring } = whole(this.step); return { text: game.ask, from: 0.5, to: ring[0] + 0.9 }; } if (this.nights) return { text: game.ask, from: Math.max(E, goes(this.step, this.lang).up) + 0.15, to: this.long - 0.2 }; return KilaKhel.prototype.line.call(this, t);
  }
  /** The last of a frame: the touches (angna-touch.js) have put their light to the others. */
  end() { this.fire.end(); this.halo.end(); }
  remove() { super.remove(); this.faceOn.dispose(); this.map.dispose(); }
}
/** How a card is made, chosen and touched, and how a spark flies, is the same as at the fort. */
for (const n of ['build', 'target', 'spark']) AngnaKhel.prototype[n] = KilaKhel.prototype[n];
