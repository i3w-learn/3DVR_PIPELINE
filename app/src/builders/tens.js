/**
 * Tens, for the counting board in number land (see numberland.js).
 *
 * The board has ten boxes, and a thing in its own box is a ONE. Past ten that
 * is not enough: twenty-three is two tens and three ones, and nobody counts
 * the tens thing by thing. So a ten comes whole, as a tray of ten balls, and
 * stands in its own place on a rack over the board, with the count so far
 * written on it: 10, 20, 30. Two trays and three balls in the boxes are 23,
 * and that is the number hanging on the left, two digits in two colours.
 *
 *   tensrack     the rack on top of the board: ten places, each marked with
 *                its number in grey, so the empty rack is already a chart of
 *                ten to a hundred
 *   tenstray     one of those places filled: a tray of ten balls
 *   numbertile   a number on a coloured tile that stands in a box, for "21 to
 *                25" and for "where is 7? touch it"
 *   wordcard     a word on a small card: the Hindi name of a number
 *
 * All drawn here, from numbers, like the rest of number land.
 *
 * ## Why not the `glyph` card for the Hindi names
 *
 * A Hindi word with a matra is drawn by the browser on a picture 512 dots
 * high, and wider for every letter. One lesson counts from 51 to 100 and has
 * fifty such names: fifty of those pictures are more than a headset should be
 * asked to hold. `wordcard` draws the same word on a picture a sixteenth of
 * the size, which at the board's distance is still sharper than the screen.
 */

import { boardPlan, rackPlan } from './board-plan.js';
import { paint, picture, rounded, sheet, solid, write } from './drawn.js';
import { loadOutlines } from './letter3d.js';

/* ----------------------------------------------------------------- rack -- */

AFRAME.registerComponent('tensrack', {
  schema: {
    frame: { type: 'color', default: '#d6156f' },
    face: { type: 'color', default: '#7fbdf0' },
    slot: { type: 'color', default: '#fffbea' },
    mark: { type: 'color', default: '#aab6c4' },
  },

  async init() {
    const d = this.data;
    const plan = rackPlan(boardPlan());
    const { width, height, bottom, border, places, pitch } = plan;
    const mid = bottom + height / 2;
    const parts = [];
    const box = (w, h, dp, x, y, z, color) => parts.push({ w, h, d: dp, x, y, z, color });

    // The face, and a frame over the top and down the sides. It has no bottom
    // bar: it stands on the board's own frame, and the two read as one thing.
    box(width, height, 0.12, 0, mid, -0.06, d.face);
    box(width + border * 2, border * 0.7, 0.3, 0, bottom + height + border * 0.35, -0.03, d.frame);
    box(border, height, 0.3, -width / 2 - border / 2, mid, -0.03, d.frame);
    box(border, height, 0.3, width / 2 + border / 2, mid, -0.03, d.frame);

    const body = new THREE.Mesh(solid(parts), paint());
    body.castShadow = body.receiveShadow = true;
    const group = new THREE.Group();
    group.add(body);
    this.el.setObject3D('mesh', group);

    // The places: one picture, each place pale, with its number and ten dots.
    const font = await loadOutlines();
    if (!this.el.parentNode) return;
    const px = 220;
    const tall = Math.round(px * (height / pitch));
    const { canvas, ctx } = sheet(px * places, tall);
    ctx.fillStyle = d.face;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let n = 1; n <= places; n += 1) {
      const x = (n - 1) * px;
      ctx.fillStyle = d.slot;
      rounded(ctx, x + 13, 14, px - 26, tall - 28, 20);
      ctx.fill();
      ctx.fillStyle = d.mark;
      write(ctx, font, String(n * 10), x + px / 2, tall * 0.28, tall * 0.2);
      for (let i = 0; i < 10; i += 1) {
        ctx.beginPath();
        ctx.arc(x + px / 2 + ((i % 5) - 2) * px * 0.155, tall * (i < 5 ? 0.56 : 0.74), px * 0.05, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const map = picture(canvas);
    const places3d = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      // Lit a little from inside, as the backs of the board's boxes are.
      new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.42, roughness: 0.9, metalness: 0 }),
    );
    places3d.position.set(0, mid, 0.006);
    places3d.receiveShadow = true;
    group.add(places3d);
    this.el.emit('object3dset', { type: 'mesh' });
  },

  /** Never ringed: it is where the tens go, not one of them. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: 0.001, thickness: 0.01, opacity: 0 };
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------------- tray -- */

/**
 * One ten: a tray of ten balls, two rows of five as the board's own boxes
 * are, and over them the count so far (`n` tens: 10, 20, 30 …). The lesson
 * puts one in each place of the rack as the tens go by. Its middle is its
 * origin: the lesson places it at `rackPlan().place(n)`.
 */
AFRAME.registerComponent('tenstray', {
  schema: {
    n: { type: 'int', default: 1 },
    color: { type: 'color', default: '#1557d6' },
    ball: { type: 'color', default: '#bfd400' },
    bed: { type: 'color', default: '#fffbea' },
  },

  async init() {
    const d = this.data;
    const { width, height } = rackPlan(boardPlan()).tray;
    const group = new THREE.Group();
    this.el.setObject3D('mesh', group);

    // The ten balls, standing out of the tray: real round things, lit by the sun.
    const radius = Math.min(width / 11.2, height / 6.2);
    const step = radius * 2.14;
    const rows = [-height * 0.07, -height * 0.07 - step];
    const balls = [];
    for (let i = 0; i < 10; i += 1) {
      balls.push({
        geometry: new THREE.SphereGeometry(radius, 14, 10),
        x: ((i % 5) - 2) * step, y: rows[i < 5 ? 0 : 1], z: radius * 0.85, color: d.ball,
      });
    }
    const beads = new THREE.Mesh(solid(balls), paint());
    beads.castShadow = true;
    group.add(beads);
    for (const ball of balls) ball.geometry.dispose();

    // The tray itself: one picture, in the colour of the tens.
    const font = await loadOutlines();
    if (!this.el.parentNode) return;
    const w = 256;
    const h = Math.round(w * (height / width));
    const { canvas, ctx } = sheet(w, h);
    ctx.fillStyle = d.color;
    rounded(ctx, 2, 2, w - 4, h - 4, 22);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    write(ctx, font, String(d.n * 10), w / 2, h * 0.2, h * 0.23);
    // The bed the balls lie in.
    const bedTop = h / 2 - (rows[0] + radius * 1.35) * (h / height);
    const bedBottom = h / 2 - (rows[1] - radius * 1.35) * (h / height);
    ctx.fillStyle = d.bed;
    rounded(ctx, 12, bedTop, w - 24, bedBottom - bedTop, 16);
    ctx.fill();
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ map: picture(canvas), transparent: true }),
    );
    card.position.z = 0.004;
    group.add(card);
    this.card = card;
    this.el.emit('object3dset', { type: 'mesh' });
  },

  /** Ringed upright, facing the child: it hangs on a rack, and a hoop lying flat would cut through the board. */
  highlightAnchor() {
    const { width } = rackPlan(boardPlan()).tray;
    if (!this.anchor) {
      this.anchor = new THREE.Object3D();
      this.anchor.position.set(0, 0, 0.16);
      this.el.object3D.add(this.anchor);
    }
    return { object3D: this.anchor, radius: width * 0.7, thickness: 0.04, billboard: true };
  },

  remove() {
    this.card?.geometry.dispose();
    this.card?.material.map?.dispose();
    this.card?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------------- tile -- */

/**
 * A number on a coloured tile, standing on its foot. The lesson stands one in
 * a box of the board: 21 to 25 in the first five boxes, 26 to 30 in the next
 * five, so the tile's box is the number's ones; or four of them for the child
 * to pick the right one from.
 *
 * The digits are the outlines the solid numbers are made from, so the 7 on a
 * tile is the 7 hanging beside it.
 */
AFRAME.registerComponent('numbertile', {
  schema: {
    char: { type: 'string', default: '1' },
    width: { type: 'number', default: 0.8 },
    height: { type: 'number', default: 0.72 },
    color: { type: 'color', default: '#1557d6' },
    ink: { type: 'color', default: '#ffffff' },
  },

  async init() {
    const d = this.data;
    const thick = 0.07;
    const group = new THREE.Group();
    this.el.setObject3D('mesh', group);

    const slab = new THREE.Mesh(solid([{ w: d.width, h: d.height, d: thick, x: 0, y: d.height / 2, z: 0, color: d.color }]), paint());
    slab.castShadow = slab.receiveShadow = true;
    group.add(slab);

    const font = await loadOutlines();
    if (!this.el.parentNode) return;
    const w = 256;
    const h = Math.round(w * (d.height / d.width));
    const { canvas, ctx } = sheet(w, h);
    ctx.strokeStyle = d.ink;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 8;
    rounded(ctx, 10, 10, w - 20, h - 20, 18);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = d.ink;
    // As tall as the tile allows, and narrower for a number of three digits.
    const cap = Math.min(h * 0.52, (w * 0.8) / (String(d.char).length * 0.82));
    write(ctx, font, d.char, w / 2, h / 2, cap);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(d.width, d.height),
      new THREE.MeshBasicMaterial({ map: picture(canvas), transparent: true }),
    );
    face.position.set(0, d.height / 2, thick / 2 + 0.003);
    group.add(face);
    this.face = face;
    this.el.emit('object3dset', { type: 'mesh' });
  },

  /** Ringed upright, facing the child: it stands in a box, where a hoop lying flat would be cut by the ledge. */
  highlightAnchor() {
    if (!this.anchor) {
      this.anchor = new THREE.Object3D();
      this.anchor.position.set(0, this.data.height / 2, 0.12);
      this.el.object3D.add(this.anchor);
    }
    return { object3D: this.anchor, radius: Math.max(this.data.width, this.data.height) * 0.68, thickness: 0.06, billboard: true };
  },

  remove() {
    this.face?.geometry.dispose();
    this.face?.material.map?.dispose();
    this.face?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------------- card -- */

/** The Devanagari face, fetched once: a headset has none of its own and would draw empty boxes. */
const FACE = { family: 'GlyphDevanagari', url: 'lib/fonts/NotoSansDevanagari-Regular.ttf' };
let faceReady = null;

function loadFace() {
  faceReady ??= new FontFace(FACE.family, `url(${FACE.url})`)
    .load()
    .then((face) => { document.fonts.add(face); })
    .catch((error) => console.error(`[wordcard] could not load ${FACE.family} from ${FACE.url}`, error));
  return faceReady;
}

/**
 * A word on a small card, standing on its foot: the Hindi name of a number,
 * under its English name. It looks as a `glyph` card does, and is drawn the
 * same way (the browser shapes the word, so a matra lands on the right side
 * of its letter), on a far smaller picture.
 */
AFRAME.registerComponent('wordcard', {
  schema: {
    char: { type: 'string', default: 'एक' },
    height: { type: 'number', default: 0.34 },
    ink: { type: 'color', default: '#22303c' },
    card: { type: 'color', default: '#fff3b0' },
  },

  async init() {
    const d = this.data;
    const group = new THREE.Group();
    this.el.setObject3D('mesh', group);

    await loadFace();
    if (!this.el.parentNode) return;

    // Measure first: only the browser's shaper knows how wide the word comes out.
    const px = 128;
    const size = px * 0.64;
    const font = `${size}px "${FACE.family}", sans-serif`;
    const probe = sheet(8, 8).ctx;
    probe.font = font;
    const wide = Math.ceil(Math.max(px, probe.measureText(d.char).width + px * 0.62));
    const { canvas, ctx } = sheet(wide, px);
    ctx.fillStyle = d.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font;
    ctx.fillText(d.char, wide / 2, px * 0.5);

    const width = d.height * (wide / px);
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(width, d.height, 0.016),
      new THREE.MeshStandardMaterial({ color: d.card, roughness: 0.9, metalness: 0 }),
    );
    back.position.y = d.height / 2;
    back.castShadow = true;
    group.add(back);

    const word = new THREE.Mesh(
      new THREE.PlaneGeometry(width, d.height),
      new THREE.MeshBasicMaterial({ map: picture(canvas), transparent: true }),
    );
    word.position.set(0, d.height / 2, 0.014);
    group.add(word);
    this.back = back;
    this.word = word;
    this.el.emit('object3dset', { type: 'mesh' });
  },

  /** Never ringed: it is the name, not the thing named. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: 0.001, thickness: 0.01, opacity: 0 };
  },

  remove() {
    this.back?.geometry.dispose();
    this.back?.material.dispose();
    this.word?.geometry.dispose();
    this.word?.material.map?.dispose();
    this.word?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
